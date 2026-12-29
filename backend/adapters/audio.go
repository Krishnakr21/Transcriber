package adapters

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"strconv"
	"strings"
	"time"

	"transcription-hub/apperr"
)

// MaxMinutes is the longest recording we send to paid transcription.
func MaxMinutes() float64 {
	if n, err := strconv.ParseFloat(os.Getenv("MAX_AUDIO_MINUTES"), 64); err == nil && n > 0 {
		return n
	}
	return 60
}

// CheckLength rejects recordings that are too long for paid transcription.
func CheckLength(seconds float64) error {
	if limit := MaxMinutes(); seconds > limit*60 {
		return apperr.New(fmt.Sprintf("This recording is too long. The limit for AI transcription is %.0f minutes.", limit))
	}
	return nil
}

// PrepareAudio turns any audio or video file into a small speech MP3 that every
// transcription service accepts.
func PrepareAudio(ctx context.Context, input string) (string, error) {
	ctx, cancel := context.WithTimeout(ctx, 5*time.Minute)
	defer cancel()

	// "file" only: a media file must not make ffmpeg open other addresses.
	out, err := exec.CommandContext(ctx, "ffprobe", "-v", "error", "-protocol_whitelist", "file",
		"-select_streams", "a:0", "-show_entries", "stream=codec_type", "-of", "csv=p=0", input).Output()
	if err != nil || !strings.Contains(string(out), "audio") {
		return "", apperr.Wrap("We couldn't find any sound in this file.", err)
	}

	output, err := newTempPath("speech", ".mp3")
	if err != nil {
		return "", err
	}
	limit := strconv.FormatFloat(MaxMinutes()*60+5, 'f', 0, 64)
	log, err := exec.CommandContext(ctx, "ffmpeg", "-v", "error", "-nostdin", "-protocol_whitelist", "file", "-i", input,
		"-map", "0:a:0", "-ac", "1", "-ar", "16000", "-b:a", "64k", "-t", limit, output).CombinedOutput()
	if err != nil {
		os.Remove(output)
		return "", apperr.Wrap("We couldn't read the sound in this file.", fmt.Errorf("ffmpeg: %w: %s", err, log))
	}

	// Measured after conversion: browser recordings do not store their length.
	out, err = exec.CommandContext(ctx, "ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", output).Output()
	seconds, parseErr := strconv.ParseFloat(strings.TrimSpace(string(out)), 64)
	if err != nil || parseErr != nil {
		os.Remove(output)
		return "", apperr.Wrap("We couldn't read the sound in this file.", err)
	}
	if err := CheckLength(seconds); err != nil {
		os.Remove(output)
		return "", err
	}
	return output, nil
}
