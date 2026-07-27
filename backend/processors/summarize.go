package processors

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
)

type SummarizationProcessor struct {
	apiKey string
}

func NewSummarizationProcessor(apiKey string) *SummarizationProcessor {
	return &SummarizationProcessor{apiKey: apiKey}
}

func (p *SummarizationProcessor) Process(transcript string) (string, error) {
	if p.apiKey == "" {
		return "", fmt.Errorf("summarization API key not configured")
	}

	// Use OpenAI API for summarization
	reqBody, err := json.Marshal(map[string]interface{}{
		"model": "gpt-3.5-turbo",
		"messages": []map[string]string{
			{
				"role":    "system",
				"content": "Summarize the following transcript into bullet points. Return only the bullet points, no introduction or explanations.",
			},
			{
				"role":    "user",
				"content": transcript,
			},
		},
		"temperature": 0.5,
	})
	if err != nil {
		return "", fmt.Errorf("failed to marshal request: %w", err)
	}

	req, err := http.NewRequest("POST", "https://api.openai.com/v1/chat/completions", bytes.NewReader(reqBody))
	if err != nil {
		return "", fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("Authorization", "Bearer "+p.apiKey)
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return "", fmt.Errorf("failed to send request: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return "", fmt.Errorf("OpenAI API error: %s", string(body))
	}

	var result struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return "", fmt.Errorf("failed to parse response: %w", err)
	}

	if len(result.Choices) == 0 {
		return "", fmt.Errorf("no summarization results")
	}

	return result.Choices[0].Message.Content, nil
}
// Enhanced markdown bullet formatting for AI summary output
