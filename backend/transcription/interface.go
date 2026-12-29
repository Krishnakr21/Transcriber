package transcription

import (
	"context"

	"transcription-hub/models"
)

type Options struct {
	Diarize bool // tell the speakers apart, where the service can
}

type Result struct {
	Text     string
	Language string
	Segments models.Segments
	Source   string
}

type TranscriptionEngine interface {
	Transcribe(ctx context.Context, audioPath string, opts Options) (Result, error)
}
