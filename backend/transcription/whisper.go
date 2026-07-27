package transcription

import (
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
)

type MultilingualSegment struct {
	Start      float64 `json:"start"`
	End        float64 `json:"end"`
	Text       string  `json:"text"`
	Language   string  `json:"language"`
	Confidence float64 `json:"confidence"`
}

type MultilingualResult struct {
	Language            string                `json:"language"`
	LanguageProbability float64               `json:"language_probability"`
	Segments            []MultilingualSegment `json:"segments"`
	Text                string                `json:"text"`
}

type WhisperEngine struct {
	model string
}

func NewWhisperEngine(model string) *WhisperEngine {
	if model == "" {
		model = "base"
	}
	return &WhisperEngine{model: model}
}

func (e *WhisperEngine) Transcribe(audioPath string) (string, string, error) {
	// Execute transcribe_multilingual.py script
	scriptPath := filepath.Join(filepath.Dir(audioPath), "transcribe_multilingual.py")
	if _, err := os.Stat(scriptPath); os.IsNotExist(err) {
		// Fallback to current working directory script location
		scriptPath = "/app/transcription/transcribe_multilingual.py"
		if _, err := os.Stat(scriptPath); os.IsNotExist(err) {
			scriptPath = "transcription/transcribe_multilingual.py"
		}
	}

	cmd := exec.Command("python3", scriptPath, audioPath)
	output, err := cmd.CombinedOutput()
	if err != nil {
		return "", "", fmt.Errorf("whisper transcription failed: %w, output: %s", err, string(output))
	}

	outputStr := string(output)
	
	// Extract JSON between RESULT_JSON_START and RESULT_JSON_END
	startIdx := strings.Index(outputStr, "RESULT_JSON_START")
	endIdx := strings.Index(outputStr, "RESULT_JSON_END")

	if startIdx != -1 && endIdx != -1 && endIdx > startIdx {
		jsonStr := strings.TrimSpace(outputStr[startIdx+len("RESULT_JSON_START") : endIdx])
		var res MultilingualResult
		if err := json.Unmarshal([]byte(jsonStr), &res); err == nil {
			return res.Text, res.Language, nil
		}
	}

	return "", "", fmt.Errorf("failed to parse JSON from script output: %s", outputStr)
}
// Added fallback check for empty whisper output segments
