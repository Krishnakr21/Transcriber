package transcription

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"mime/multipart"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"time"

	"transcription-hub/apperr"
	"transcription-hub/models"
)

const assemblyAIBase = "https://api.assemblyai.com/v2"

var (
	errNoSpeech = apperr.New("We couldn't hear any speech in this recording.")
	httpClient  = &http.Client{Timeout: 5 * time.Minute}
)

// HostedEngine uses the chosen speech service first, then the others that have a key.
type HostedEngine struct {
	provider string
}

func NewHostedEngine(provider string) *HostedEngine {
	return &HostedEngine{provider: provider}
}

func (e *HostedEngine) Transcribe(ctx context.Context, audioPath string, opts Options) (Result, error) {
	services := map[string]struct {
		key string
		run func(ctx context.Context, key, audioPath string, opts Options) (Result, error)
	}{
		"assemblyai": {os.Getenv("ASSEMBLYAI_API_KEY"), transcribeAssemblyAI},
		"deepgram":   {os.Getenv("DEEPGRAM_API_KEY"), transcribeDeepgram},
		"openai":     {os.Getenv("OPENAI_API_KEY"), transcribeOpenAI},
	}

	order := []string{e.provider}
	for _, name := range []string{"assemblyai", "deepgram", "openai"} {
		if name != e.provider {
			order = append(order, name)
		}
	}

	var failures error
	for _, name := range order {
		service, known := services[name]
		if !known || service.key == "" {
			continue
		}
		result, err := service.run(ctx, service.key, audioPath, opts)
		if err == nil && strings.TrimSpace(result.Text) == "" {
			err = errNoSpeech
		}
		if err == nil {
			result.Source = name
			return result, nil
		}
		if errors.Is(err, errNoSpeech) || ctx.Err() != nil {
			return Result{}, err
		}
		log.Printf("Speech service %s failed: %v", name, err)
		failures = errors.Join(failures, fmt.Errorf("%s: %w", name, err))
	}
	if failures == nil {
		failures = errors.New("no speech service has an API key")
	}
	return Result{}, failures
}

func transcribeAssemblyAI(ctx context.Context, key, audioPath string, opts Options) (Result, error) {
	call := func(method, path, contentType string, body io.Reader, out interface{}) error {
		req, err := http.NewRequestWithContext(ctx, method, assemblyAIBase+path, body)
		if err != nil {
			return err
		}
		req.Header.Set("Authorization", key)
		if contentType != "" {
			req.Header.Set("Content-Type", contentType)
		}
		return doJSON(req, out)
	}

	audio, err := os.ReadFile(audioPath)
	if err != nil {
		return Result{}, err
	}
	var upload struct {
		URL string `json:"upload_url"`
	}
	if err := call("POST", "/upload", "application/octet-stream", bytes.NewReader(audio), &upload); err != nil {
		return Result{}, fmt.Errorf("upload: %w", err)
	}

	request := map[string]interface{}{
		"audio_url":      upload.URL,
		"speech_models":  []string{"assemblyai-stt-3-7"},
		"speaker_labels": opts.Diarize,
	}
	if opts.Language != "" {
		request["language_code"] = opts.Language
	} else {
		request["language_detection"] = true
	}
	body, err := json.Marshal(request)
	if err != nil {
		return Result{}, err
	}
	var job struct {
		ID       string `json:"id"`
		Status   string `json:"status"`
		Text     string `json:"text"`
		Language string `json:"language_code"`
		Error    string `json:"error"`
	}
	if err := call("POST", "/transcript", "application/json", bytes.NewReader(body), &job); err != nil {
		return Result{}, fmt.Errorf("start: %w", err)
	}

	for job.Status != "completed" {
		if job.Status == "error" {
			if strings.Contains(job.Error, "no spoken audio") {
				return Result{}, errNoSpeech
			}
			return Result{}, errors.New(job.Error)
		}
		select {
		case <-ctx.Done():
			return Result{}, ctx.Err()
		case <-time.After(3 * time.Second):
		}
		if err := call("GET", "/transcript/"+job.ID, "", nil, &job); err != nil {
			return Result{}, fmt.Errorf("check progress: %w", err)
		}
	}

	var lines struct {
		Sentences []struct {
			Text    string  `json:"text"`
			Start   float64 `json:"start"`
			End     float64 `json:"end"`
			Speaker string  `json:"speaker"`
		} `json:"sentences"`
	}
	if strings.TrimSpace(job.Text) != "" {
		if err := call("GET", "/transcript/"+job.ID+"/sentences", "", nil, &lines); err != nil {
			return Result{}, fmt.Errorf("get sentences: %w", err)
		}
	}
	result := Result{Text: job.Text, Language: job.Language}
	for _, s := range lines.Sentences {
		seg := models.Segment{Start: s.Start / 1000, End: s.End / 1000, Text: s.Text}
		if opts.Diarize && s.Speaker != "" {
			seg.Speaker = "Speaker " + s.Speaker
		}
		result.Segments = append(result.Segments, seg)
	}
	return result, nil
}

func transcribeDeepgram(ctx context.Context, key, audioPath string, opts Options) (Result, error) {
	audio, err := os.ReadFile(audioPath)
	if err != nil {
		return Result{}, err
	}
	query := url.Values{"model": {"nova-3"}, "language": {"multi"}, "smart_format": {"true"}, "utterances": {"true"}}
	if opts.Language != "" {
		query.Set("language", opts.Language)
	}
	if opts.Diarize {
		query.Set("diarize", "true")
	}
	req, err := http.NewRequestWithContext(ctx, "POST", "https://api.deepgram.com/v1/listen?"+query.Encode(), bytes.NewReader(audio))
	if err != nil {
		return Result{}, err
	}
	req.Header.Set("Authorization", "Token "+key)
	req.Header.Set("Content-Type", "application/octet-stream")

	var out struct {
		Results struct {
			Channels []struct {
				Alternatives []struct {
					Transcript string   `json:"transcript"`
					Languages  []string `json:"languages"`
				} `json:"alternatives"`
			} `json:"channels"`
			Utterances []struct {
				Start      float64 `json:"start"`
				End        float64 `json:"end"`
				Transcript string  `json:"transcript"`
				Speaker    *int    `json:"speaker"`
			} `json:"utterances"`
		} `json:"results"`
	}
	if err := doJSON(req, &out); err != nil {
		return Result{}, err
	}
	if len(out.Results.Channels) == 0 || len(out.Results.Channels[0].Alternatives) == 0 {
		return Result{}, errNoSpeech
	}
	best := out.Results.Channels[0].Alternatives[0]
	result := Result{Text: best.Transcript}
	if len(best.Languages) > 0 {
		result.Language = best.Languages[0]
	}
	for _, u := range out.Results.Utterances {
		seg := models.Segment{Start: u.Start, End: u.End, Text: u.Transcript}
		if opts.Diarize && u.Speaker != nil {
			seg.Speaker = "Speaker " + string(rune('A'+*u.Speaker%26))
		}
		result.Segments = append(result.Segments, seg)
	}
	return result, nil
}

// transcribeOpenAI is the last choice: its current model returns no times.
func transcribeOpenAI(ctx context.Context, key, audioPath string, opts Options) (Result, error) {
	file, err := os.Open(audioPath)
	if err != nil {
		return Result{}, err
	}
	defer file.Close()

	var body bytes.Buffer
	form := multipart.NewWriter(&body)
	if err := form.WriteField("model", "gpt-transcribe"); err != nil {
		return Result{}, err
	}
	if opts.Language != "" {
		if err := form.WriteField("language", opts.Language); err != nil {
			return Result{}, err
		}
	}
	part, err := form.CreateFormFile("file", filepath.Base(audioPath))
	if err != nil {
		return Result{}, err
	}
	if _, err := io.Copy(part, file); err != nil {
		return Result{}, err
	}
	if err := form.Close(); err != nil {
		return Result{}, err
	}

	req, err := http.NewRequestWithContext(ctx, "POST", "https://api.openai.com/v1/audio/transcriptions", &body)
	if err != nil {
		return Result{}, err
	}
	req.Header.Set("Authorization", "Bearer "+key)
	req.Header.Set("Content-Type", form.FormDataContentType())
	var out struct {
		Text string `json:"text"`
	}
	if err := doJSON(req, &out); err != nil {
		return Result{}, err
	}
	return Result{Text: out.Text}, nil
}

func doJSON(req *http.Request, out interface{}) error {
	resp, err := httpClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 2000))
		return fmt.Errorf("status %d: %s", resp.StatusCode, body)
	}
	return json.NewDecoder(resp.Body).Decode(out)
}
