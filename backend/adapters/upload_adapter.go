package adapters

import (
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"transcription-hub/apperr"
)

const MaxUploadBytes = 25 << 20

var tempDir = "/tmp/transcription_uploads" // a variable so that tests can use their own folder

// Go's type detection does not know many real audio files (Ogg voice notes, M4A,
// AAC, MP3 without tags), so the file name decides what is accepted, detection only
// blocks files that are clearly something else, and the worker checks the sound.
var allowedExtensions = map[string]bool{
	".mp3": true, ".wav": true, ".m4a": true, ".aac": true, ".ogg": true, ".oga": true,
	".opus": true, ".flac": true, ".amr": true, ".wma": true, ".mp4": true, ".mov": true,
	".m4v": true, ".webm": true, ".mkv": true, ".avi": true, ".3gp": true,
}

type UploadAdapter struct{}

func NewUploadAdapter() *UploadAdapter { return &UploadAdapter{} }

// Save checks an uploaded file and stores it under a random name.
func (a *UploadAdapter) Save(file *multipart.FileHeader) (string, error) {
	if file.Size > MaxUploadBytes {
		return "", apperr.New("This file is too big. The limit is 25 MB.")
	}
	ext := strings.ToLower(filepath.Ext(file.Filename))
	if !allowedExtensions[ext] {
		return "", apperr.New("Please upload an audio or video file, such as MP3, M4A, OGG, WAV or MP4.")
	}

	src, err := file.Open()
	if err != nil {
		return "", fmt.Errorf("open upload: %w", err)
	}
	defer src.Close()

	head := make([]byte, 512)
	n, err := io.ReadFull(src, head)
	if err != nil && err != io.ErrUnexpectedEOF {
		return "", apperr.New("This file is empty.")
	}
	kind := http.DetectContentType(head[:n])
	media := strings.HasPrefix(kind, "audio/") || strings.HasPrefix(kind, "video/")
	if !media && kind != "application/ogg" && kind != "application/octet-stream" {
		return "", apperr.New("This file doesn't contain audio or video.")
	}
	if _, err := src.Seek(0, io.SeekStart); err != nil {
		return "", fmt.Errorf("read upload: %w", err)
	}

	path, err := newTempPath("upload", ext)
	if err != nil {
		return "", err
	}
	dst, err := os.OpenFile(path, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0o644)
	if err != nil {
		return "", fmt.Errorf("save upload: %w", err)
	}
	_, err = io.Copy(dst, src)
	if closeErr := dst.Close(); err == nil {
		err = closeErr
	}
	if err != nil {
		os.Remove(path)
		return "", fmt.Errorf("save upload: %w", err)
	}
	return path, nil
}

// RandomID returns 32 random hex characters.
func RandomID() string {
	b := make([]byte, 16)
	rand.Read(b)
	return hex.EncodeToString(b)
}

// newTempPath returns an unused path, so two jobs can never share a file.
func newTempPath(prefix, ext string) (string, error) {
	if err := os.MkdirAll(tempDir, 0o755); err != nil {
		return "", fmt.Errorf("create temp folder: %w", err)
	}
	return filepath.Join(tempDir, prefix+"_"+RandomID()+ext), nil
}
