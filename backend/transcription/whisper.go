package transcription

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"strings"

	"transcription-hub/models"
)

// WhisperEngine runs Whisper on this computer. It cannot tell speakers apart.
type WhisperEngine struct{}

func NewWhisperEngine() *WhisperEngine { return &WhisperEngine{} }

func (e *WhisperEngine) Transcribe(ctx context.Context, audioPath string, _ Options) (Result, error) {
	script := "/app/transcription/transcribe_multilingual.py"
	if _, err := os.Stat(script); err != nil {
		script = "transcription/transcribe_multilingual.py"
	}

	output, err := exec.CommandContext(ctx, "python3", script, audioPath).CombinedOutput()
	if err != nil {
		return Result{}, fmt.Errorf("whisper: %w: %s", err, output)
	}

	_, rest, found := strings.Cut(string(output), "RESULT_JSON_START")
	body, _, ended := strings.Cut(rest, "RESULT_JSON_END")
	if !found || !ended {
		return Result{}, errors.New("whisper: no result in script output")
	}
	var parsed struct {
		Language string          `json:"language"`
		Text     string          `json:"text"`
		Segments models.Segments `json:"segments"`
	}
	if err := json.Unmarshal([]byte(body), &parsed); err != nil {
		return Result{}, fmt.Errorf("whisper: read result: %w", err)
	}
	if strings.TrimSpace(parsed.Text) == "" {
		return Result{}, errNoSpeech
	}
	return Result{Text: parsed.Text, Language: parsed.Language, Segments: parsed.Segments, Source: "whisper"}, nil
}
