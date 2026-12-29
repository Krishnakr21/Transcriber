package adapters

import (
	"os"
	"path/filepath"
	"testing"
	"time"
)

func TestCleanTemp(t *testing.T) {
	old := tempDir
	tempDir = t.TempDir()
	defer func() { tempDir = old }()

	now := time.Now()
	files := map[string]struct {
		age  time.Duration
		kept bool
	}{
		"audio_new.mp3":  {30 * time.Minute, true},
		"audio_old.mp3":  {61 * time.Minute, false},
		"upload_new.ogg": {90 * time.Minute, true}, // a job may still be using it
		"upload_old.ogg": {3 * time.Hour, false},
		"notes.txt":      {99 * time.Hour, true}, // not ours
	}
	for name, f := range files {
		path := filepath.Join(tempDir, name)
		if err := os.WriteFile(path, []byte("x"), 0o644); err != nil {
			t.Fatal(err)
		}
		if err := os.Chtimes(path, now.Add(-f.age), now.Add(-f.age)); err != nil {
			t.Fatal(err)
		}
	}
	CleanTemp(now)
	for name, f := range files {
		if _, err := os.Stat(filepath.Join(tempDir, name)); (err == nil) != f.kept {
			t.Errorf("%s: kept = %v, want %v", name, err == nil, f.kept)
		}
	}
}
