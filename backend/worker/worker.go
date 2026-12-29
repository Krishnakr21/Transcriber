package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"math"
	"os"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"
	"unicode"

	"transcription-hub/adapters"
	"transcription-hub/apperr"
	"transcription-hub/config"
	"transcription-hub/database"
	"transcription-hub/limits"
	"transcription-hub/models"
	"transcription-hub/processors"
	"transcription-hub/routes"
	"transcription-hub/transcription"

	"github.com/go-redis/redis/v8"
)

const (
	jobTimeout      = 30 * time.Minute
	genericErrorMsg = "Something went wrong while making the transcript. Please try again."
)

var languageCode = regexp.MustCompile(`^[a-z]{2}$`)

type Worker struct {
	redisClient *redis.Client
	engine      transcription.TranscriptionEngine
	urlAdapter  *adapters.URLAdapter
}

func NewWorker() (*Worker, error) {
	rdb, err := config.NewRedis()
	if err != nil {
		return nil, err
	}
	var engine transcription.TranscriptionEngine
	switch name := os.Getenv("TRANSCRIPTION_ENGINE"); name {
	case "", "whisper":
		engine = transcription.NewWhisperEngine()
	case "assemblyai", "deepgram", "openai":
		engine = transcription.NewHostedEngine(name)
	default:
		return nil, fmt.Errorf("TRANSCRIPTION_ENGINE %q is not known", name)
	}
	return &Worker{redisClient: rdb, engine: engine, urlAdapter: adapters.NewURLAdapter()}, nil
}

// Start handles jobs until ctx ends. WORKER_CONCURRENCY jobs run at the same time,
// so one long recording does not make everybody else wait.
func (w *Worker) Start(ctx context.Context) error {
	if err := database.Connect(); err != nil {
		return fmt.Errorf("connect to database: %w", err)
	}
	if err := w.redisClient.Ping(ctx).Err(); err != nil {
		return fmt.Errorf("connect to Redis: %w", err)
	}

	count, err := strconv.Atoi(os.Getenv("WORKER_CONCURRENCY"))
	if err != nil || count < 1 {
		count = 3
	}
	log.Printf("Worker ready, running up to %d jobs at once", count)
	go cleanUp(ctx)
	var wg sync.WaitGroup
	for i := 0; i < count; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			w.loop(ctx)
		}()
	}
	wg.Wait()
	log.Println("Worker stopped")
	return nil
}

func cleanUp(ctx context.Context) {
	for ctx.Err() == nil {
		adapters.CleanTemp(time.Now())
		select {
		case <-ctx.Done():
		case <-time.After(10 * time.Minute):
		}
	}
}

func (w *Worker) loop(ctx context.Context) {
	for ctx.Err() == nil {
		result, err := w.redisClient.BRPop(ctx, 5*time.Second, routes.Queue).Result()
		if errors.Is(err, redis.Nil) || ctx.Err() != nil {
			continue
		}
		if err != nil {
			log.Printf("Error reading the queue: %v", err)
			time.Sleep(time.Second)
			continue
		}
		var msg routes.JobMessage
		if err := json.Unmarshal([]byte(result[1]), &msg); err != nil {
			log.Printf("Bad queue message: %v", err)
			continue
		}
		// A job that has started may finish after a stop signal.
		jobCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), jobTimeout)
		w.handle(jobCtx, msg)
		cancel()
	}
}

// handle runs one job and always leaves it completed or failed.
func (w *Worker) handle(ctx context.Context, msg routes.JobMessage) {
	started := time.Now()
	var job models.Job
	if err := database.DB.First(&job, msg.JobID).Error; err != nil {
		log.Printf("Job %d: not found: %v", msg.JobID, err)
		return
	}

	err := w.process(ctx, &job, msg.Client)
	if err != nil {
		log.Printf("Job %d failed: %v", job.ID, err)
		job.Status = models.JobStatusFailed
		job.ErrorMessage = apperr.Message(err, genericErrorMsg)
	} else {
		now := time.Now()
		job.Status = models.JobStatusCompleted
		job.CompletedAt = &now
		log.Printf("Job %d done in %.1fs", job.ID, time.Since(started).Seconds())
	}
	if err := saveProgress(&job); err != nil {
		log.Printf("Job %d: could not save status: %v", job.ID, err)
	}
}

func saveProgress(job *models.Job) error {
	return database.DB.Model(job).Select("Status", "Title", "ErrorMessage", "CompletedAt", "PartialMinutes").Updates(job).Error
}

func (w *Worker) process(ctx context.Context, job *models.Job, client string) error {
	job.Status = models.JobStatusProcessing
	if err := saveProgress(job); err != nil {
		return err
	}

	if job.Options.Audio {
		return w.saveAudio(ctx, job)
	}
	result, err := w.transcribe(ctx, job, client)
	if err != nil {
		return err
	}

	if os.Getenv("ENABLE_LLM_CORRECTION_PASS") == "true" && result.Source != "captions" && hasHindi(result.Text) && len(result.Segments) > 0 {
		if fixed, err := processors.CorrectHindi(ctx, result.Segments); err != nil {
			log.Printf("Job %d: Hindi correction skipped: %v", job.ID, err)
		} else {
			result.Segments, result.Text = fixed, fixed.Text()
		}
	}

	transcript := models.Transcript{
		JobID: job.ID, Text: result.Text, Segments: result.Segments, Source: result.Source, Language: result.Language,
	}
	if speakers := result.Segments.SpeakerText(); speakers != "" {
		transcript.DiarizedText = &speakers
	}
	// These are extras. If one fails, the visitor still gets the transcript.
	if job.Options.TranslateTo != "" {
		if translated, err := w.useAI(ctx, client, func() (string, error) {
			return processors.Translate(ctx, result.Text, job.Options.TranslateTo)
		}); err != nil {
			log.Printf("Job %d: translation failed: %v", job.ID, err)
		} else {
			transcript.TranslatedText, transcript.TranslatedLang = &translated, &job.Options.TranslateTo
		}
	}
	if job.Options.Summarize {
		if summary, err := w.useAI(ctx, client, func() (string, error) {
			return processors.Summarize(ctx, result.Text)
		}); err != nil {
			log.Printf("Job %d: summary failed: %v", job.ID, err)
		} else {
			transcript.Summary = &summary
		}
	}
	return database.DB.Create(&transcript).Error
}

// saveAudio keeps the sound of a video as an MP3 for the visitor to download.
func (w *Worker) saveAudio(ctx context.Context, job *models.Job) error {
	link, err := adapters.ParseLink(job.SourceRef, job.ToolSlug)
	if err != nil {
		return err
	}
	info, err := w.urlAdapter.Info(ctx, link)
	if err != nil {
		return err
	}
	job.Title = info.Title
	path, err := w.urlAdapter.Download(ctx, link, true)
	if err != nil {
		return err
	}
	defer os.Remove(path)
	audio, err := adapters.MakeMP3(ctx, path, job.PublicID)
	if err != nil {
		return err
	}
	if audio.Partial {
		job.PartialMinutes = int(audio.Minutes)
	}
	return nil
}

// useAI counts the action towards the daily AI limit before running it.
func (w *Worker) useAI(ctx context.Context, client string, action func() (string, error)) (string, error) {
	if err := limits.Take(ctx, w.redisClient, limits.AIActions(), client); err != nil {
		return "", err
	}
	return action()
}

func (w *Worker) transcribe(ctx context.Context, job *models.Job, client string) (transcription.Result, error) {
	path := job.SourceRef
	if job.SourceType == models.SourceTypeURL {
		link, err := adapters.ParseLink(job.SourceRef, job.ToolSlug)
		if err != nil {
			return transcription.Result{}, err
		}
		info, err := w.urlAdapter.Info(ctx, link)
		if err != nil {
			return transcription.Result{}, err
		}
		job.Title = info.Title

		// Captions are free, exact and fast. They don't say who is speaking.
		if !job.Options.Diarize {
			segments, language, err := w.urlAdapter.Captions(ctx, info)
			if err != nil {
				log.Printf("Job %d: captions failed, using AI instead: %v", job.ID, err)
			} else if len(segments) > 0 {
				return transcription.Result{Text: segments.Text(), Language: language, Segments: segments, Source: "captions"}, nil
			}
		}

		if err := limits.Take(ctx, w.redisClient, limits.Transcriptions(), client); err != nil {
			return transcription.Result{}, err
		}
		if path, err = w.urlAdapter.Download(ctx, link, false); err != nil {
			return transcription.Result{}, err
		}
	}
	defer os.Remove(path)

	audio, err := adapters.PrepareAudio(ctx, path)
	if err != nil {
		return transcription.Result{}, err
	}
	defer os.Remove(audio.Path)
	if err := limits.TakeMany(ctx, w.redisClient, limits.Minutes(), client, int64(math.Ceil(audio.Minutes))); err != nil {
		return transcription.Result{}, err
	}
	if audio.Partial {
		job.PartialMinutes = int(audio.Minutes)
	}
	language := job.Options.Language
	if !languageCode.MatchString(language) {
		language = ""
	}
	return w.engine.Transcribe(ctx, audio.Path, transcription.Options{Diarize: job.Options.Diarize, Language: language})
}

func hasHindi(text string) bool {
	return strings.ContainsFunc(text, func(r rune) bool { return unicode.Is(unicode.Devanagari, r) })
}
