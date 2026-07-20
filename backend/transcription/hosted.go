package transcription

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"os"
	"path/filepath"
)

type HostedEngine struct {
	provider string
	apiKey   string
}

func NewHostedEngine(provider, apiKey string) *HostedEngine {
	return &HostedEngine{
		provider: provider,
		apiKey:   apiKey,
	}
}

func (e *HostedEngine) Transcribe(audioPath string) (string, string, error) {
	// Try primary provider first
	var text, lang string
	var err error

	switch e.provider {
	case "deepgram":
		text, lang, err = e.transcribeDeepgram(audioPath)
	case "assemblyai":
		text, lang, err = e.transcribeAssemblyAI(audioPath)
	case "openai":
		text, lang, err = e.transcribeOpenAI(audioPath)
	}

	if err == nil && text != "" {
		return text, lang, nil
	}

	fmt.Printf("[ENGINE ERROR NOTICE] Primary engine '%s' returned error: %v. Starting automatic failover chain...\n", e.provider, err)

	// Failover 1: Deepgram
	if e.provider != "deepgram" {
		deepgramKey := os.Getenv("DEEPGRAM_API_KEY")
		if deepgramKey != "" {
			fmt.Println("Failover: Trying Deepgram Nova-2...")
			dgEngine := NewHostedEngine("deepgram", deepgramKey)
			t, l, eErr := dgEngine.transcribeDeepgram(audioPath)
			if eErr == nil && t != "" {
				return t, l, nil
			}
		}
	}

	// Failover 2: AssemblyAI
	if e.provider != "assemblyai" {
		assemblyKey := os.Getenv("ASSEMBLYAI_API_KEY")
		if assemblyKey != "" {
			fmt.Println("Failover: Trying AssemblyAI...")
			aEngine := NewHostedEngine("assemblyai", assemblyKey)
			t, l, eErr := aEngine.transcribeAssemblyAI(audioPath)
			if eErr == nil && t != "" {
				return t, l, nil
			}
		}
	}

	// Failover 3: OpenAI Whisper
	if e.provider != "openai" {
		openaiKey := os.Getenv("OPENAI_API_KEY")
		if openaiKey != "" {
			fmt.Println("Failover: Trying OpenAI Whisper...")
			oEngine := NewHostedEngine("openai", openaiKey)
			t, l, eErr := oEngine.transcribeOpenAI(audioPath)
			if eErr == nil && t != "" {
				return t, l, nil
			}
		}
	}

	// Failover 4: Local Faster-Whisper
	fmt.Println("Failover: Trying local Faster-Whisper model...")
	wEngine := NewWhisperEngine(os.Getenv("WHISPER_MODEL_SIZE"))
	t, l, eErr := wEngine.Transcribe(audioPath)
	if eErr == nil && t != "" {
		return t, l, nil
	}

	return "", "", fmt.Errorf("all transcription engines failed. Last error: %v", err)
}

func (e *HostedEngine) transcribeDeepgram(audioPath string) (string, string, error) {
	// Read audio file
	audioData, err := os.ReadFile(audioPath)
	if err != nil {
		return "", "", fmt.Errorf("failed to read audio file: %w", err)
	}

	// Create request with Nova-2 model, smart formatting, and multilingual code-switching support
	req, err := http.NewRequest("POST", "https://api.deepgram.com/v1/listen?model=nova-2&smart_format=true&language=multi", bytes.NewReader(audioData))
	if err != nil {
		return "", "", fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("Authorization", "Token "+e.apiKey)
	req.Header.Set("Content-Type", "application/octet-stream")

	// Send request
	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return "", "", fmt.Errorf("failed to send request: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return "", "", fmt.Errorf("deepgram API error: %s", string(body))
	}

	// Parse response
	var result struct {
		Results struct {
			Channels []struct {
				Alternatives []struct {
					Transcript string `json:"transcript"`
					Language   string `json:"language"`
				} `json:"alternatives"`
			} `json:"channels"`
		} `json:"results"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return "", "", fmt.Errorf("failed to parse response: %w", err)
	}

	if len(result.Results.Channels) == 0 || len(result.Results.Channels[0].Alternatives) == 0 {
		return "", "", fmt.Errorf("no transcription results")
	}

	transcript := result.Results.Channels[0].Alternatives[0].Transcript
	language := result.Results.Channels[0].Alternatives[0].Language

	return transcript, language, nil
}

func (e *HostedEngine) transcribeAssemblyAI(audioPath string) (string, string, error) {
	// Read audio file
	audioData, err := os.ReadFile(audioPath)
	if err != nil {
		return "", "", fmt.Errorf("failed to read audio file: %w", err)
	}

	// First, upload the audio file
	uploadReq, err := http.NewRequest("POST", "https://api.assemblyai.com/v2/upload", bytes.NewReader(audioData))
	if err != nil {
		return "", "", fmt.Errorf("failed to create upload request: %w", err)
	}

	uploadReq.Header.Set("Authorization", e.apiKey)
	uploadReq.Header.Set("Content-Type", "audio/mp3")

	client := &http.Client{}
	resp, err := client.Do(uploadReq)
	if err != nil {
		return "", "", fmt.Errorf("failed to upload audio: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return "", "", fmt.Errorf("assemblyai upload error: %s", string(body))
	}

	var uploadResult struct {
		UploadURL string `json:"upload_url"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&uploadResult); err != nil {
		return "", "", fmt.Errorf("failed to parse upload response: %w", err)
	}

	// Transcribe with language detection enabled
	transcribeReqBody, _ := json.Marshal(map[string]interface{}{
		"audio_url":          uploadResult.UploadURL,
		"language_detection": true,
	})

	transcribeReq, err := http.NewRequest("POST", "https://api.assemblyai.com/v2/transcript", bytes.NewReader(transcribeReqBody))
	if err != nil {
		return "", "", fmt.Errorf("failed to create transcribe request: %w", err)
	}

	transcribeReq.Header.Set("Authorization", e.apiKey)
	transcribeReq.Header.Set("Content-Type", "application/json")

	resp, err = client.Do(transcribeReq)
	if err != nil {
		return "", "", fmt.Errorf("failed to start transcription: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return "", "", fmt.Errorf("assemblyai transcribe error: %s", string(body))
	}

	var transcribeResult struct {
		ID string `json:"id"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&transcribeResult); err != nil {
		return "", "", fmt.Errorf("failed to parse transcribe response: %w", err)
	}

	// Poll for completion
	for {
		pollReq, _ := http.NewRequest("GET", "https://api.assemblyai.com/v2/transcript/"+transcribeResult.ID, nil)
		pollReq.Header.Set("Authorization", e.apiKey)

		pollResp, err := client.Do(pollReq)
		if err != nil {
			return "", "", fmt.Errorf("failed to poll transcription: %w", err)
		}

		var pollResult struct {
			Status   string `json:"status"`
			Text     string `json:"text"`
			Language string `json:"language"`
		}
		if err := json.NewDecoder(pollResp.Body).Decode(&pollResult); err != nil {
			pollResp.Body.Close()
			return "", "", fmt.Errorf("failed to parse poll response: %w", err)
		}
		pollResp.Body.Close()

		if pollResult.Status == "completed" {
			return pollResult.Text, pollResult.Language, nil
		} else if pollResult.Status == "error" {
			return "", "", fmt.Errorf("transcription failed")
		}
	}
}

func (e *HostedEngine) transcribeOpenAI(audioPath string) (string, string, error) {
	// Read audio file
	file, err := os.Open(audioPath)
	if err != nil {
		return "", "", fmt.Errorf("failed to open audio file: %w", err)
	}
	defer file.Close()

	// Create body buffer and multipart writer
	var body bytes.Buffer
	writer := multipart.NewWriter(&body)

	// Create form field for model
	err = writer.WriteField("model", "whisper-1")
	if err != nil {
		return "", "", fmt.Errorf("failed to write model field: %w", err)
	}

	// Create form file field
	part, err := writer.CreateFormFile("file", filepath.Base(audioPath))
	if err != nil {
		return "", "", fmt.Errorf("failed to create form file: %w", err)
	}

	// Copy file contents to part
	_, err = io.Copy(part, file)
	if err != nil {
		return "", "", fmt.Errorf("failed to copy file to multipart: %w", err)
	}

	// Close writer to finalize multipart form boundaries
	err = writer.Close()
	if err != nil {
		return "", "", fmt.Errorf("failed to close multipart writer: %w", err)
	}

	// Create POST request
	req, err := http.NewRequest("POST", "https://api.openai.com/v1/audio/transcriptions", &body)
	if err != nil {
		return "", "", fmt.Errorf("failed to create request: %w", err)
	}

	// Set headers
	req.Header.Set("Authorization", "Bearer "+e.apiKey)
	req.Header.Set("Content-Type", writer.FormDataContentType())

	// Send request
	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return "", "", fmt.Errorf("failed to send request: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		respBody, _ := io.ReadAll(resp.Body)
		return "", "", fmt.Errorf("openai API error (status %d): %s", resp.StatusCode, string(respBody))
	}

	// Parse response
	var result struct {
		Text     string `json:"text"`
		Language string `json:"language"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return "", "", fmt.Errorf("failed to parse response: %w", err)
	}

	return result.Text, result.Language, nil
}
