package adapters

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"transcription-hub/apperr"
)

// MaxMinutes is how much of a recording we send to paid transcription. Anything
// after that is left out, and the visitor is told.
func MaxMinutes() float64 {
	if n, err := strconv.ParseFloat(os.Getenv("MAX_AUDIO_MINUTES"), 64); err == nil && n > 0 {
		return n
	}
	return 10
}

const (
	maxMP3Minutes = 15
	graceSeconds  = 5 // a recording this little over the limit counts as whole
)

// Audio is a prepared sound file. Minutes is how much sound it has, and Partial
// says that the recording was longer.
type Audio struct {
	Path    string
	Minutes float64
	Partial bool
}

// PrepareAudio turns any audio or video file into a small speech MP3 that every
// transcription service accepts.
func PrepareAudio(ctx context.Context, input string) (Audio, error) {
	output, err := newTempPath("speech", ".mp3")
	if err != nil {
		return Audio{}, err
	}
	return convert(ctx, input, output, MaxMinutes(), "-ac", "1", "-ar", "16000", "-b:a", "64k")
}

// MakeMP3 saves the sound of a video as the file the visitor downloads.
func MakeMP3(ctx context.Context, input, jobID string) (Audio, error) {
	if err := os.MkdirAll(tempDir, 0o755); err != nil {
		return Audio{}, fmt.Errorf("create temp folder: %w", err)
	}
	return convert(ctx, input, MP3Path(jobID), maxMP3Minutes, "-ar", "44100", "-b:a", "160k")
}

// MP3Path is where the download of a job is kept until CleanTemp deletes it.
func MP3Path(jobID string) string { return filepath.Join(tempDir, "audio_"+jobID+".mp3") }

func convert(ctx context.Context, input, output string, maxMinutes float64, format ...string) (Audio, error) {
	ctx, cancel := context.WithTimeout(ctx, 5*time.Minute)
	defer cancel()

	// "file" only: a media file must not make ffmpeg open other addresses.
	out, err := exec.CommandContext(ctx, "ffprobe", "-v", "error", "-protocol_whitelist", "file",
		"-select_streams", "a:0", "-show_entries", "stream=codec_type", "-of", "csv=p=0", input).Output()
	if err != nil || !strings.Contains(string(out), "audio") {
		return Audio{}, apperr.Wrap("We couldn't find any sound in this file.", err)
	}

	limit := maxMinutes*60 + graceSeconds
	args := []string{"-v", "error", "-nostdin", "-protocol_whitelist", "file", "-i", input, "-map", "0:a:0", "-map_metadata", "-1"}
	args = append(append(args, format...), "-t", strconv.FormatFloat(limit, 'f', 0, 64), output)
	if log, err := exec.CommandContext(ctx, "ffmpeg", args...).CombinedOutput(); err != nil {
		os.Remove(output)
		return Audio{}, apperr.Wrap("We couldn't read the sound in this file.", fmt.Errorf("ffmpeg: %w: %s", err, log))
	}

	// Measured after conversion: browser recordings do not store their length.
	out, err = exec.CommandContext(ctx, "ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", output).Output()
	seconds, parseErr := strconv.ParseFloat(strings.TrimSpace(string(out)), 64)
	if err != nil || parseErr != nil {
		os.Remove(output)
		return Audio{}, apperr.Wrap("We couldn't read the sound in this file.", err)
	}
	return Audio{Path: output, Minutes: seconds / 60, Partial: seconds >= limit-0.5}, nil
}

// CleanTemp deletes downloads after an hour, and anything else that a stopped
// worker left behind after two.
func CleanTemp(now time.Time) {
	files, _ := filepath.Glob(filepath.Join(tempDir, "*_*"))
	for _, path := range files {
		info, err := os.Stat(path)
		if err != nil || info.IsDir() {
			continue
		}
		keep := 2 * time.Hour
		if strings.HasPrefix(filepath.Base(path), "audio_") {
			keep = time.Hour
		}
		if now.Sub(info.ModTime()) > keep {
			os.Remove(path)
		}
	}
}
