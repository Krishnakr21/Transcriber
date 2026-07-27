package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"os"
	"time"
	"transcription-hub/adapters"
	"transcription-hub/database"
	"transcription-hub/models"
	"transcription-hub/processors"
	"transcription-hub/transcription"

	"github.com/go-redis/redis/v8"
	"github.com/joho/godotenv"
)

type Worker struct {
	redisClient   *redis.Client
	transcription *transcription.TranscriptionService
	diarizer      *processors.DiarizationProcessor
	translator    *processors.TranslationProcessor
	summarizer    *processors.SummarizationProcessor
	urlAdapter    *adapters.URLAdapter
	uploadAdapter *adapters.UploadAdapter
}

type JobMessage struct {
	JobID uint `json:"job_id"`
}

func NewWorker() *Worker {
	// Load environment variables
	if err := godotenv.Load(); err != nil {
		log.Println("Warning: .env file not found")
	}

	// Initialize Redis
	redisURL := os.Getenv("REDIS_URL")
	if redisURL == "" {
		redisURL = "localhost:6379"
	}

	var opt *redis.Options
	var err error
	if len(redisURL) > 8 && (redisURL[:8] == "redis://" || (len(redisURL) > 9 && redisURL[:9] == "rediss://")) {
		opt, err = redis.ParseURL(redisURL)
		if err != nil {
			log.Fatalf("Failed to parse Redis URL: %v", err)
		}
	} else {
		opt = &redis.Options{
			Addr: redisURL,
		}
	}

	rdb := redis.NewClient(opt)

	// Initialize transcription service
	engine := getTranscriptionEngine()
	transcriptionService := transcription.NewTranscriptionService(engine)

	// Initialize processors
	openaiKey := os.Getenv("OPENAI_API_KEY")

	return &Worker{
		redisClient:   rdb,
		transcription: transcriptionService,
		diarizer:      processors.NewDiarizationProcessor(),
		translator:    processors.NewTranslationProcessor(openaiKey),
		summarizer:    processors.NewSummarizationProcessor(openaiKey),
		urlAdapter:    adapters.NewURLAdapter(),
		uploadAdapter: adapters.NewUploadAdapter(),
	}
}

func getTranscriptionEngine() transcription.TranscriptionEngine {
	engine := os.Getenv("TRANSCRIPTION_ENGINE")
	if engine == "" {
		engine = "whisper"
	}

	switch engine {
	case "whisper":
		modelSize := os.Getenv("WHISPER_MODEL_SIZE")
		return transcription.NewWhisperEngine(modelSize)
	case "deepgram":
		apiKey := os.Getenv("DEEPGRAM_API_KEY")
		return transcription.NewHostedEngine("deepgram", apiKey)
	case "assemblyai":
		apiKey := os.Getenv("ASSEMBLYAI_API_KEY")
		return transcription.NewHostedEngine("assemblyai", apiKey)
	case "openai":
		apiKey := os.Getenv("OPENAI_API_KEY")
		return transcription.NewHostedEngine("openai", apiKey)
	default:
		return transcription.NewWhisperEngine("large-v3")
	}
}

func (w *Worker) Start(ctx context.Context) error {
	log.Println("Starting worker...")

	// Connect to database
	log.Println("Connecting to database...")
	if err := database.Connect(); err != nil {
		return fmt.Errorf("failed to connect to database: %w", err)
	}
	log.Println("Database connected successfully")

	// Connect to Redis
	log.Println("Connecting to Redis...")
	if err := w.redisClient.Ping(ctx).Err(); err != nil {
		return fmt.Errorf("failed to connect to Redis: %w", err)
	}
	log.Println("Redis connected successfully")

	// Process jobs from Redis queue
	for {
		select {
		case <-ctx.Done():
			log.Println("Worker stopped")
			return nil
		default:
			result, err := w.redisClient.BRPop(ctx, 0, "transcription_jobs").Result()
			if err != nil {
				log.Printf("Error fetching job from queue: %v", err)
				time.Sleep(1 * time.Second)
				continue
			}

			if len(result) < 2 {
				log.Println("Invalid queue message format")
				continue
			}

			var jobMsg JobMessage
			if err := json.Unmarshal([]byte(result[1]), &jobMsg); err != nil {
				log.Printf("Error unmarshaling job message: %v", err)
				continue
			}

			log.Printf("Processing job %d", jobMsg.JobID)
			if err := w.ProcessJob(ctx, jobMsg.JobID); err != nil {
				log.Printf("Error processing job %d: %v", jobMsg.JobID, err)
			}
		}
	}
}

func (w *Worker) ProcessJob(ctx context.Context, jobID uint) error {
	envEngine := os.Getenv("TRANSCRIPTION_ENGINE")
	if envEngine == "" {
		envEngine = "whisper"
	}
	activeEngine := getTranscriptionEngine()
	log.Printf("Job %d: TRANSCRIPTION_ENGINE=%s, resolved engine=%T", jobID, envEngine, activeEngine)

	var audioPath string
	defer func() {
		if audioPath != "" {
			if err := transcription.CleanupAudioFile(audioPath); err != nil {
				log.Printf("Error cleaning up audio file: %v", err)
			}
		}
	}()

	// Fetch job from database
	var job models.Job
	if err := database.DB.Preload("Transcript").First(&job, jobID).Error; err != nil {
		return fmt.Errorf("failed to fetch job: %w", err)
	}

	// Update job status to processing
	job.Status = models.JobStatusProcessing
	if err := database.DB.Save(&job).Error; err != nil {
		return fmt.Errorf("failed to update job status: %w", err)
	}

	// Get audio file based on source type
	var err error
	switch job.SourceType {
	case models.SourceTypeURL:
		if err := w.urlAdapter.ValidatePlatform(job.SourceRef, job.ToolSlug); err != nil {
			return fmt.Errorf("platform validation failed: %w", err)
		}
		audioPath, err = w.urlAdapter.Download(job.SourceRef)
	case models.SourceTypeUpload:
		// For upload, source_ref is the file path (already saved by API)
		audioPath = job.SourceRef
		err = nil
	default:
		return fmt.Errorf("unknown source type: %s", job.SourceType)
	}

	if err != nil {
		job.Status = models.JobStatusFailed
		job.ErrorMessage = err.Error()
		database.DB.Save(&job)
		return fmt.Errorf("failed to get audio file: %w", err)
	}

	// Run transcription
	text, language, err := w.transcription.Transcribe(audioPath)
	if err != nil {
		job.Status = models.JobStatusFailed
		job.ErrorMessage = err.Error()
		database.DB.Save(&job)
		return fmt.Errorf("transcription failed: %w", err)
	}

	// LLM Accuracy Correction Pass (Claude API)
	if os.Getenv("ENABLE_LLM_CORRECTION_PASS") != "false" {
		aiProcessor := processors.NewAITransformProcessor()
		log.Printf("[Job %d] Running LLM Correction Pass (Claude API)...", job.ID)
		correctedText, corrErr := aiProcessor.CorrectHinglishTranscript(text)
		if corrErr == nil && correctedText != "" {
			log.Printf("[Job %d] LLM Correction Complete.\n  BEFORE: %s\n  AFTER:  %s", job.ID, text, correctedText)
			text = correctedText
		} else if corrErr != nil {
			log.Printf("[Job %d] LLM Correction Notice: %v", job.ID, corrErr)
		}
	}

	// Create transcript record
	transcript := &models.Transcript{
		JobID:    job.ID,
		Text:     text,
		Language: language,
	}

	// Run post-processors if requested
	if job.Options.Diarize {
		diarizedText, err := w.diarizer.Process(audioPath, text)
		if err != nil {
			log.Printf("Diarization failed for job %d: %v", job.ID, err)
		} else {
			transcript.DiarizedText = &diarizedText
		}
	}

	if job.Options.TranslateTo != "" {
		translatedText, err := w.translator.Process(text, job.Options.TranslateTo)
		if err != nil {
			log.Printf("Translation failed for job %d: %v", job.ID, err)
		} else {
			transcript.TranslatedText = &translatedText
			transcript.TranslatedLang = &job.Options.TranslateTo
		}
	}

	if job.Options.Summarize {
		summary, err := w.summarizer.Process(text)
		if err != nil {
			log.Printf("Summarization failed for job %d: %v", job.ID, err)
		} else {
			transcript.Summary = &summary
		}
	}

	// Save transcript
	if err := database.DB.Create(transcript).Error; err != nil {
		job.Status = models.JobStatusFailed
		job.ErrorMessage = err.Error()
		database.DB.Save(&job)
		return fmt.Errorf("failed to save transcript: %w", err)
	}

	// Update job status to completed
	now := time.Now()
	job.Status = models.JobStatusCompleted
	job.CompletedAt = &now
	if err := database.DB.Save(&job).Error; err != nil {
		return fmt.Errorf("failed to update job status: %w", err)
	}

	log.Printf("Job %d completed successfully", job.ID)
	return nil
}
// Added context cancellation check on worker termination
