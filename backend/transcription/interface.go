package transcription

import "os"

type TranscriptionEngine interface {
	Transcribe(audioPath string) (string, string, error)
}

type TranscriptionService struct {
	engine TranscriptionEngine
}

func NewTranscriptionService(engine TranscriptionEngine) *TranscriptionService {
	return &TranscriptionService{engine: engine}
}

func (s *TranscriptionService) Transcribe(audioPath string) (string, string, error) {
	text, language, err := s.engine.Transcribe(audioPath)
	if err != nil {
		return "", "", err
	}
	return text, language, nil
}

func CleanupAudioFile(audioPath string) error {
	if audioPath != "" {
		if err := os.Remove(audioPath); err != nil {
			return err
		}
	}
	return nil
}
