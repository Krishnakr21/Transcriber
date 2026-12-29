package models

import (
	"database/sql/driver"
	"encoding/json"
	"strings"
	"time"
)

type Plan string

const (
	PlanFree  Plan = "free"
	PlanPro   Plan = "pro"
	PlanElite Plan = "elite"
)

type SourceType string

const (
	SourceTypeURL    SourceType = "url"
	SourceTypeUpload SourceType = "upload"
)

type JobStatus string

const (
	JobStatusPending    JobStatus = "pending"
	JobStatusProcessing JobStatus = "processing"
	JobStatusCompleted  JobStatus = "completed"
	JobStatusFailed     JobStatus = "failed"
)

type User struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	Email        string    `gorm:"uniqueIndex;not null" json:"email"`
	PasswordHash string    `gorm:"not null" json:"-"`
	Plan         Plan      `gorm:"default:free" json:"plan"`
	CreatedAt    time.Time `json:"created_at"`
}

type Job struct {
	ID           uint       `gorm:"primaryKey" json:"id"`
	PublicID     string     `gorm:"size:32;uniqueIndex" json:"public_id"` // random, so nobody can guess another visitor's job
	UserID       *uint      `gorm:"index" json:"user_id,omitempty"`
	User         *User      `gorm:"foreignKey:UserID" json:"user,omitempty"`
	SourceType   SourceType `gorm:"not null" json:"source_type"`
	SourceRef    string     `gorm:"not null" json:"source_ref"`
	ToolSlug     string     `gorm:"not null;index" json:"tool_slug"`
	Title        string     `json:"title,omitempty"`
	Status       JobStatus  `gorm:"default:pending;index" json:"status"`
	ErrorMessage string     `json:"error_message,omitempty"`
	// PartialMinutes is set when only the first minutes of a long recording were used.
	PartialMinutes int         `json:"partial_minutes,omitempty"`
	Options        JobOptions  `gorm:"type:jsonb" json:"options"`
	CreatedAt      time.Time   `json:"created_at"`
	CompletedAt    *time.Time  `json:"completed_at,omitempty"`
	Transcript     *Transcript `gorm:"foreignKey:JobID" json:"transcript,omitempty"`
}

type JobOptions struct {
	Diarize     bool   `json:"diarize"`
	TranslateTo string `json:"translate_to"`
	Summarize   bool   `json:"summarize"`
	Language    string `json:"language,omitempty"` // spoken language, such as "hi"; empty means find it
	Audio       bool   `json:"audio,omitempty"`    // save the sound as MP3 instead of writing the text
}

func (j *JobOptions) Scan(value interface{}) error {
	bytes, ok := value.([]byte)
	if !ok {
		return nil
	}
	return json.Unmarshal(bytes, j)
}

func (j JobOptions) Value() (driver.Value, error) {
	return json.Marshal(j)
}

type Transcript struct {
	ID             uint     `gorm:"primaryKey" json:"id"`
	JobID          uint     `gorm:"uniqueIndex;not null" json:"job_id"`
	Job            *Job     `gorm:"foreignKey:JobID" json:"job,omitempty"`
	Text           string   `gorm:"type:text" json:"text"`
	Segments       Segments `gorm:"type:jsonb" json:"segments,omitempty"`
	Source         string   `json:"source"` // "captions" or the speech service used
	Language       string   `json:"language"`
	DiarizedText   *string  `gorm:"type:text" json:"diarized_text,omitempty"`
	TranslatedText *string  `gorm:"type:text" json:"translated_text,omitempty"`
	TranslatedLang *string  `json:"translated_lang,omitempty"`
	Summary        *string  `gorm:"type:text" json:"summary,omitempty"`
}

// Segment is one timed line of a transcript. Times are in seconds.
type Segment struct {
	Start   float64 `json:"start"`
	End     float64 `json:"end"`
	Speaker string  `json:"speaker,omitempty"`
	Text    string  `json:"text"`
}

type Segments []Segment

func (s *Segments) Scan(value interface{}) error {
	bytes, ok := value.([]byte)
	if !ok {
		return nil
	}
	return json.Unmarshal(bytes, s)
}

func (s Segments) Value() (driver.Value, error) {
	if s == nil {
		return nil, nil
	}
	return json.Marshal(s)
}

// Text joins all lines into plain text.
func (s Segments) Text() string {
	lines := make([]string, len(s))
	for i, seg := range s {
		lines[i] = seg.Text
	}
	return strings.Join(lines, " ")
}

// SpeakerText joins the lines with a label at each change of speaker. It is
// empty when the speakers are not known.
func (s Segments) SpeakerText() string {
	var b strings.Builder
	last := ""
	for _, seg := range s {
		if seg.Speaker == "" {
			return ""
		}
		if seg.Speaker != last {
			if last != "" {
				b.WriteString("\n")
			}
			b.WriteString(seg.Speaker + ":")
			last = seg.Speaker
		}
		b.WriteString(" " + seg.Text)
	}
	return b.String()
}
