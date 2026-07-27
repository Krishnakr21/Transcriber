package adapters

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
)

type URLAdapter struct{}

func NewURLAdapter() *URLAdapter {
	return &URLAdapter{}
}

func (a *URLAdapter) Download(url string) (string, error) {
	// Create temp directory for downloads
	tempDir := "/tmp/transcription_uploads"
	if err := os.MkdirAll(tempDir, 0755); err != nil {
		return "", fmt.Errorf("failed to create temp directory: %w", err)
	}

	// Generate unique filename
	filename := fmt.Sprintf("audio_%d.mp3", os.Getpid())
	outputPath := filepath.Join(tempDir, filename)

	// Use yt-dlp to download audio
	cmd := exec.Command("yt-dlp", 
		"-x",                          // Extract audio
		"--audio-format", "mp3",       // Convert to MP3
		"--audio-quality", "0",        // Best quality
		"-o", outputPath,              // Output file
		url,
	)

	output, err := cmd.CombinedOutput()
	if err != nil {
		return "", fmt.Errorf("yt-dlp failed: %w, output: %s", err, string(output))
	}

	// yt-dlp might add extension, check if file exists
	if _, err := os.Stat(outputPath); os.IsNotExist(err) {
		// Try with .mp3 extension added by yt-dlp
		outputPath = outputPath + ".mp3"
		if _, err := os.Stat(outputPath); os.IsNotExist(err) {
			return "", fmt.Errorf("downloaded file not found at %s", outputPath)
		}
	}

	return outputPath, nil
}

func (a *URLAdapter) ValidatePlatform(url, toolSlug string) error {
	domain := extractDomain(url)
	
	switch toolSlug {
	case "instagram-reel", "instagram-reel-to-text", "transcribe-instagram-video", "instagram-audio-download":
		if !strings.Contains(domain, "instagram.com") {
			return fmt.Errorf("invalid platform for instagram tool: expected instagram.com, got %s", domain)
		}
	case "transcribe-youtube-video":
		if !strings.Contains(domain, "youtube.com") && !strings.Contains(domain, "youtu.be") {
			return fmt.Errorf("invalid platform for youtube tool: expected youtube.com or youtu.be, got %s", domain)
		}
	case "whatsapp-voice", "whatsapp-voice-to-text":
		// WhatsApp doesn't have public URLs, this might be for forwarded files
		// Allow any URL for flexibility
	case "voice-memo", "voice-memo-transcribe":
		// Allow any URL for voice memos
	case "record-lecture":
		// Allow any URL for lecture recordings
	default:
		// Allow any URL for custom tools
	}
	
	return nil
}

func extractDomain(url string) string {
	parts := strings.Split(url, "://")
	if len(parts) < 2 {
		return url
	}
	domain := parts[1]
	domain = strings.Split(domain, "/")[0]
	return domain
}
// Validated protocol schemas for url adapter
