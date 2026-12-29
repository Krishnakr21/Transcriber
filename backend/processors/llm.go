package processors

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"transcription-hub/apperr"
)

const maxOutputTokens = 16000

// MaxTextBytes limits what one AI action can cost.
const MaxTextBytes = 400_000

var errTooLong = apperr.New("This transcript is too long for the AI tools.")

var llmClient = &http.Client{Timeout: 3 * time.Minute}

// complete sends one request to OpenAI, or to Claude when OpenAI fails or has no
// key. It never returns an answer that was cut off.
func complete(ctx context.Context, system, text string) (string, error) {
	if len(text) > MaxTextBytes {
		return "", errTooLong
	}
	providers := []struct {
		name, key string
		call      func(ctx context.Context, key, system, text string) (string, error)
	}{
		{"openai", os.Getenv("OPENAI_API_KEY"), callOpenAI},
		{"anthropic", os.Getenv("ANTHROPIC_API_KEY"), callAnthropic},
	}

	var failures error
	for _, p := range providers {
		if p.key == "" {
			continue
		}
		answer, err := p.call(ctx, p.key, system, text)
		if err == nil && strings.TrimSpace(answer) == "" {
			err = errors.New("empty answer")
		}
		if err == nil {
			return strings.TrimSpace(answer), nil
		}
		log.Printf("AI service %s failed: %v", p.name, err)
		failures = errors.Join(failures, fmt.Errorf("%s: %w", p.name, err))
	}
	if failures == nil {
		failures = errors.New("no AI service has an API key")
	}
	return "", apperr.Wrap("The AI service isn't available right now. Please try again later.", failures)
}

func callOpenAI(ctx context.Context, key, system, text string) (string, error) {
	var out struct {
		Choices []struct {
			FinishReason string `json:"finish_reason"`
			Message      struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}
	err := postJSON(ctx, envOr("OPENAI_BASE_URL", "https://api.openai.com/v1")+"/chat/completions",
		map[string]string{"Authorization": "Bearer " + key},
		map[string]interface{}{
			"model":                 envOr("OPENAI_MODEL", "gpt-6-luna"),
			"max_completion_tokens": maxOutputTokens,
			"messages": []map[string]string{
				{"role": "system", "content": system},
				{"role": "user", "content": text},
			},
		}, &out)
	if err != nil {
		return "", err
	}
	if len(out.Choices) == 0 {
		return "", errors.New("no choices in answer")
	}
	if reason := out.Choices[0].FinishReason; reason != "stop" {
		return "", fmt.Errorf("answer not finished: %s", reason)
	}
	return out.Choices[0].Message.Content, nil
}

func callAnthropic(ctx context.Context, key, system, text string) (string, error) {
	var out struct {
		StopReason string `json:"stop_reason"`
		Content    []struct {
			Type string `json:"type"`
			Text string `json:"text"`
		} `json:"content"`
	}
	err := postJSON(ctx, envOr("ANTHROPIC_BASE_URL", "https://api.anthropic.com")+"/v1/messages",
		map[string]string{"x-api-key": key, "anthropic-version": "2023-06-01"},
		map[string]interface{}{
			"model":         envOr("ANTHROPIC_MODEL", "claude-haiku-5-5"),
			"max_tokens":    maxOutputTokens,
			"output_config": map[string]string{"effort": "low"},
			"system":        system,
			"messages":      []map[string]string{{"role": "user", "content": text}},
		}, &out)
	if err != nil {
		return "", err
	}
	if out.StopReason != "end_turn" {
		return "", fmt.Errorf("answer not finished: %s", out.StopReason)
	}
	var answer strings.Builder
	for _, block := range out.Content {
		if block.Type == "text" { // the first block can be the model's thinking
			answer.WriteString(block.Text)
		}
	}
	return answer.String(), nil
}

func postJSON(ctx context.Context, url string, headers map[string]string, body, out interface{}) error {
	data, err := json.Marshal(body)
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, "POST", url, bytes.NewReader(data))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	resp, err := llmClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		detail, _ := io.ReadAll(io.LimitReader(resp.Body, 2000))
		return fmt.Errorf("status %d: %s", resp.StatusCode, detail)
	}
	return json.NewDecoder(resp.Body).Decode(out)
}

func envOr(name, fallback string) string {
	if v := os.Getenv(name); v != "" {
		return v
	}
	return fallback
}
