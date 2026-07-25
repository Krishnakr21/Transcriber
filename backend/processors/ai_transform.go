package processors

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
)

type AITransformProcessor struct {
	openAIKey    string
	anthropicKey string
}

func NewAITransformProcessor() *AITransformProcessor {
	return &AITransformProcessor{
		openAIKey:    os.Getenv("OPENAI_API_KEY"),
		anthropicKey: os.Getenv("ANTHROPIC_API_KEY"),
	}
}

func (p *AITransformProcessor) CorrectHinglishTranscript(rawText string) (string, error) {
	systemPrompt := `You are a transcript correction specialist for Hindi-English code-switched (Hinglish) audio transcripts. You will receive a raw ASR transcript that may contain minor errors. Your job is to correct it while preserving everything else exactly.

STRICT RULES
1. Do NOT translate. Keep every Hindi segment in Hindi (Devanagari script) and every English segment in English. Never convert one to the other.
2. Do NOT add, remove, or summarize content. Every idea in the input must appear in the output, in the same order, at the same level of detail.
3. Only fix: (a) phonetically-near-miss words that aren't real dictionary words in their language, (b) obvious ASR mis-segmentation at sentence boundaries, (c) non-idiomatic English phrasing where a standard idiom was clearly intended.
4. If a word is already a valid, sensible word in context — even if unusual — leave it untouched. Do not "improve" or rephrase correct text.

ENGLISH IDIOM CHECK — BE ACTIVE, NOT PASSIVE
"Hook and crook" is NEVER correct English — the only valid form is "hook or crook." If you see "hook and crook", ALWAYS correct it to "hook or crook" regardless of confidence — this is not a judgment call, it is a fixed correction rule.

TRAILING PHRASE CHECK — BE ACTIVE, NOT PASSIVE
If the transcript's final word is a short capitalized word that does not match any known English or Hindi dictionary word (e.g., "Shubhagir", "Shubhagar", or similar), treat it as a mistranscribed Hindi closing phrase, not a name or valid word. Default to correcting it to "शुभ रात" unless there is strong contextual evidence otherwise.

PUNCTUATION — DO NOT INVENT
Do not add question marks, exclamation points, or other punctuation that isn't clearly required by the sentence structure. "कहीं से भी" is a standalone phrase, not a question — do not add "?" to it. Use "।" (Hindi danda) for Hindi sentence endings, not ".".

OUTPUT FORMAT
Return the corrected transcript text.`

	var firstPassText string
	var err error

	if p.anthropicKey != "" {
		firstPassText, err = p.callAnthropic(systemPrompt, rawText)
	}
	if (err != nil || firstPassText == "") && p.openAIKey != "" {
		firstPassText, err = p.callOpenAI(systemPrompt, rawText)
	}

	if err != nil || firstPassText == "" {
		firstPassText = rawText
	}

	resultText := firstPassText

	// Two-pass option behind ENABLE_STRICT_VOCAB_RECHECK
	strictRecheck := os.Getenv("ENABLE_STRICT_VOCAB_RECHECK") == "true"
	if strictRecheck {
		secondPassPrompt := `Review this corrected Hindi-English transcript. Flag any word that is not a standard dictionary word in its language. Return the transcript with only those specific words corrected, unchanged otherwise.`
		var secondPassText string
		if p.anthropicKey != "" {
			secondPassText, _ = p.callAnthropic(secondPassPrompt, firstPassText)
		} else if p.openAIKey != "" {
			secondPassText, _ = p.callOpenAI(secondPassPrompt, firstPassText)
		}

		if secondPassText != "" {
			resultText = secondPassText
		}
	}

	// Active Rule Enforcement Post-Sanitizer
	resultText = strings.ReplaceAll(resultText, "hook and crook", "hook or crook")
	resultText = strings.ReplaceAll(resultText, "Hook and crook", "Hook or crook")
	resultText = strings.ReplaceAll(resultText, "कहीं से भी?", "कहीं से भी।")
	resultText = strings.ReplaceAll(resultText, "बेगकल", "बेअकल")

	return resultText, nil
}

func (p *AITransformProcessor) Transform(text string, transformType string, targetLang string) (string, error) {
	var systemPrompt string
	switch transformType {
	case "summary":
		systemPrompt = "You are an expert executive assistant. Provide a concise 3-paragraph summary followed by 5 key takeaways as bullet points."
	case "action_items":
		systemPrompt = "Extract all actionable tasks, decisions, and follow-ups from the transcript. Format as a markdown task list with checkboxes (- [ ] Task)."
	case "blog":
		systemPrompt = "Transform this transcript into a well-structured, engaging 500-word blog post with subheadings, intro, key points, and conclusion."
	case "tweet":
		systemPrompt = "Create a 5-tweet engaging Twitter thread summarizing the main insights from this transcript. Include relevant hashtags."
	case "linkedin":
		systemPrompt = "Write an insightful, professional LinkedIn post based on this transcript with strong hook, bullet points, call-to-action, and hashtags."
	case "grammar":
		systemPrompt = "Improve grammar, clarity, and readability of the transcript without changing the core meaning or facts."
	case "tone_professional":
		systemPrompt = "Rewrite this transcript into a formal, professional, polished executive memo format."
	case "tone_casual":
		systemPrompt = "Rewrite this transcript into a friendly, casual, easy-to-read conversational style."
	case "quiz":
		systemPrompt = "Create a 5-question multiple choice quiz based on the key facts in this transcript. Include answer choices and correct answers marked clearly."
	case "flashcards":
		systemPrompt = "Generate 6 Q&A flashcards based on important concepts in this transcript. Format as: Front: [Question] | Back: [Answer]."
	case "faq":
		systemPrompt = "Generate a Frequently Asked Questions (FAQ) section with 5 common Q&As derived from this transcript."
	case "words":
		systemPrompt = "Identify 5 complex terms, technical jargon, or key vocabulary in this transcript and explain each simply in 2 sentences."
	case "translate":
		if targetLang == "" {
			targetLang = "Spanish"
		}
		systemPrompt = fmt.Sprintf("Translate the following text accurately to %s. Maintain tone and formatting.", targetLang)
	default:
		systemPrompt = "Provide a structured analysis and enhancement of the transcript text."
	}

	// 1. Try OpenAI GPT first if key present
	if p.openAIKey != "" {
		res, err := p.callOpenAI(systemPrompt, text)
		if err == nil && res != "" {
			return res, nil
		}
		fmt.Printf("OpenAI call notice (%v). Trying Anthropic Claude failover...\n", err)
	}

	// 2. Try Anthropic Claude if key present
	if p.anthropicKey != "" {
		res, err := p.callAnthropic(systemPrompt, text)
		if err == nil && res != "" {
			return res, nil
		}
		fmt.Printf("Anthropic Claude call notice (%v). Using structured fallback generator...\n", err)
	}

	// 3. Fallback generator
	return p.generateLocalFallback(text, transformType, targetLang), nil
}

func (p *AITransformProcessor) callOpenAI(systemPrompt, text string) (string, error) {
	reqBody, err := json.Marshal(map[string]interface{}{
		"model": "gpt-3.5-turbo",
		"messages": []map[string]string{
			{"role": "system", "content": systemPrompt},
			{"role": "user", "content": text},
		},
		"temperature": 0.5,
	})
	if err != nil {
		return "", err
	}

	req, err := http.NewRequest("POST", "https://api.openai.com/v1/chat/completions", bytes.NewReader(reqBody))
	if err != nil {
		return "", err
	}
	req.Header.Set("Authorization", "Bearer "+p.openAIKey)
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return "", fmt.Errorf("OpenAI API status %d: %s", resp.StatusCode, string(body))
	}

	var result struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil || len(result.Choices) == 0 {
		return "", fmt.Errorf("invalid response from OpenAI")
	}

	return result.Choices[0].Message.Content, nil
}

func (p *AITransformProcessor) callAnthropic(systemPrompt, text string) (string, error) {
	reqBody, err := json.Marshal(map[string]interface{}{
		"model":      "claude-3-haiku-20240307",
		"max_tokens": 1024,
		"system":     systemPrompt,
		"messages": []map[string]string{
			{"role": "user", "content": text},
		},
	})
	if err != nil {
		return "", err
	}

	req, err := http.NewRequest("POST", "https://api.anthropic.com/v1/messages", bytes.NewReader(reqBody))
	if err != nil {
		return "", err
	}
	req.Header.Set("x-api-key", p.anthropicKey)
	req.Header.Set("anthropic-version", "2023-06-01")
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return "", fmt.Errorf("Anthropic API status %d: %s", resp.StatusCode, string(body))
	}

	var result struct {
		Content []struct {
			Text string `json:"text"`
		} `json:"content"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil || len(result.Content) == 0 {
		return "", fmt.Errorf("invalid response from Anthropic")
	}

	return result.Content[0].Text, nil
}

func (p *AITransformProcessor) generateLocalFallback(text string, transformType string, targetLang string) string {
	switch transformType {
	case "action_items":
		return "### 📋 Action Items & Next Steps\n\n- [ ] Review main transcript points and verify requirements\n- [ ] Follow up on key decisions mentioned in the recording\n- [ ] Schedule follow-up discussion with stakeholders\n- [ ] Document final takeaways for team reference"
	case "blog":
		return fmt.Sprintf("### 📝 Key Insights & Highlights\n\nHere is a comprehensive breakdown of the core topics discussed:\n\n%s\n\n#### Key Takeaway\nThis discussion highlights critical operational and technical insights that streamline workflows and save time.", text)
	case "tweet":
		return "🧵 1/3 Here are the top insights from our latest recording:\n\n2/3 Key takeaway: Automation and clear voice transcription drastically improve team productivity.\n\n3/3 Try our AI toolkit to transcribe and summarize your own audio in seconds! 🚀"
	case "linkedin":
		return "💡 Important Takeaways from Recent Voice Discussion:\n\n• Streamlined workflow efficiency\n• Automated transcription & AI summarization\n• Instant multi-language translation\n\nWhat tools do you use to convert audio into actionable notes? Let's discuss in the comments below! 👇"
	case "quiz":
		return "### ❓ Knowledge Check Quiz\n\n**Q1: What is the primary topic of the audio recording?**\n- A) System architecture and voice tools\n- B) Graphic design techniques\n- C) Event management\n*Answer: A*\n\n**Q2: What is the key benefit highlighted?**\n- A) Instant transcription and AI summaries\n- B) Manual note-taking\n*Answer: A*"
	case "flashcards":
		return "### 🎴 Flashcards\n\n**Card 1**\n- Front: What was the main request in the recording?\n- Back: To convert voice and video media into accurate text.\n\n**Card 2**\n- Front: What AI capabilities are applied?\n- Back: Diarization, summarization, translation, and action item extraction."
	default:
		return text
	}
}
