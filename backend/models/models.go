package models

import (
	"time"
	"database/sql/driver"
	"encoding/json"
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
	JobStatusPending   JobStatus = "pending"
	JobStatusProcessing JobStatus = "processing"
	JobStatusCompleted JobStatus = "completed"
	JobStatusFailed    JobStatus = "failed"
)

type User struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	Email        string    `gorm:"uniqueIndex;not null" json:"email"`
	PasswordHash string    `gorm:"not null" json:"-"`
	Plan         Plan      `gorm:"default:free" json:"plan"`
	CreatedAt    time.Time `json:"created_at"`
}

type Job struct {
	ID           uint        `gorm:"primaryKey" json:"id"`
	UserID       *uint       `gorm:"index" json:"user_id,omitempty"`
	User         *User       `gorm:"foreignKey:UserID" json:"user,omitempty"`
	SourceType   SourceType  `gorm:"not null" json:"source_type"`
	SourceRef    string      `gorm:"not null" json:"source_ref"`
	ToolSlug     string      `gorm:"not null;index" json:"tool_slug"`
	Status       JobStatus   `gorm:"default:pending;index" json:"status"`
	ErrorMessage string      `json:"error_message,omitempty"`
	Options      JobOptions  `gorm:"type:jsonb" json:"options"`
	CreatedAt    time.Time   `json:"created_at"`
	CompletedAt  *time.Time  `json:"completed_at,omitempty"`
	Transcript   *Transcript `gorm:"foreignKey:JobID" json:"transcript,omitempty"`
}

type JobOptions struct {
	Diarize     bool   `json:"diarize"`
	TranslateTo string `json:"translate_to"`
	Summarize   bool   `json:"summarize"`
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
	ID             uint      `gorm:"primaryKey" json:"id"`
	JobID          uint      `gorm:"uniqueIndex;not null" json:"job_id"`
	Job            *Job      `gorm:"foreignKey:JobID" json:"job,omitempty"`
	Text           string    `gorm:"type:text" json:"text"`
	Language       string    `json:"language"`
	DiarizedText   *string   `gorm:"type:text" json:"diarized_text,omitempty"`
	TranslatedText *string   `gorm:"type:text" json:"translated_text,omitempty"`
	TranslatedLang *string   `json:"translated_lang,omitempty"`
	Summary        *string   `gorm:"type:text" json:"summary,omitempty"`
}

type UsageLimit struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	Identifier   string    `gorm:"not null;index" json:"identifier"`
	IdentifierType string   `gorm:"not null;index" json:"identifier_type"` // "ip" or "user_id"
	UsageDate    time.Time `gorm:"not null;index" json:"usage_date"`
	RequestCount int       `gorm:"default:0" json:"request_count"`
}
// Added helper method to serialize transcript segments
