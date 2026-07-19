package adapters

import (
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"os"
	"path/filepath"
	"strings"
)

type UploadAdapter struct {
	MaxFileSize  int64
	AllowedTypes []string
}

func NewUploadAdapter() *UploadAdapter {
	return &UploadAdapter{
		MaxFileSize:  25 * 1024 * 1024, // 25MB
		AllowedTypes: []string{"audio/mpeg", "audio/wav", "audio/mp4", "audio/ogg", "audio/x-m4a", "audio/aac", "video/mp4", "video/quicktime"},
	}
}

func (a *UploadAdapter) Save(file *multipart.FileHeader, toolSlug string) (string, error) {
	// Validate file size
	if file.Size > a.MaxFileSize {
		return "", fmt.Errorf("file size exceeds maximum allowed size of 25MB")
	}

	// Open the file
	src, err := file.Open()
	if err != nil {
		return "", fmt.Errorf("failed to open uploaded file: %w", err)
	}
	defer src.Close()

	// Validate file type by reading first 512 bytes
	buffer := make([]byte, 512)
	_, err = src.Read(buffer)
	if err != nil && err != io.EOF {
		return "", fmt.Errorf("failed to read file header: %w", err)
	}

	// Reset file pointer
	_, err = src.Seek(0, 0)
	if err != nil {
		return "", fmt.Errorf("failed to reset file pointer: %w", err)
	}

	// Detect content type
	contentType := http.DetectContentType(buffer)
	if !a.isAllowedType(contentType) {
		return "", fmt.Errorf("invalid file type: %s", contentType)
	}

	// Create temp directory
	tempDir := "/tmp/transcription_uploads"
	if err := os.MkdirAll(tempDir, 0755); err != nil {
		return "", fmt.Errorf("failed to create temp directory: %w", err)
	}

	// Generate unique filename
	ext := filepath.Ext(file.Filename)
	if ext == "" {
		ext = ".mp3" // Default extension
	}
	filename := fmt.Sprintf("upload_%d%s", os.Getpid(), ext)
	outputPath := filepath.Join(tempDir, filename)

	// Create destination file
	dst, err := os.Create(outputPath)
	if err != nil {
		return "", fmt.Errorf("failed to create destination file: %w", err)
	}
	defer dst.Close()

	// Copy file content
	if _, err := io.Copy(dst, src); err != nil {
		return "", fmt.Errorf("failed to save uploaded file: %w", err)
	}

	return outputPath, nil
}

func (a *UploadAdapter) isAllowedType(contentType string) bool {
	for _, allowed := range a.AllowedTypes {
		if strings.HasPrefix(contentType, strings.Split(allowed, "/")[0]) {
			return true
		}
	}
	return false
}
