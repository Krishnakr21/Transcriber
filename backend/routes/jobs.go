package routes

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"os"
	"regexp"
	"strings"
	"time"
	"unicode"

	"transcription-hub/adapters"
	"transcription-hub/apperr"
	"transcription-hub/database"
	"transcription-hub/limits"
	"transcription-hub/models"
	"transcription-hub/processors"

	"github.com/gin-gonic/gin"
	"github.com/go-redis/redis/v8"
	"gorm.io/gorm"
)

const (
	Queue           = "transcription_jobs"
	genericErrorMsg = "Something went wrong on our side. Please try again."
)

var publicID = regexp.MustCompile(`^[0-9a-f]{32}$`)

type JobsHandler struct {
	redisClient   *redis.Client
	uploadAdapter *adapters.UploadAdapter
}

func NewJobsHandler(redisClient *redis.Client) *JobsHandler {
	return &JobsHandler{redisClient: redisClient, uploadAdapter: adapters.NewUploadAdapter()}
}

// JobMessage is what the API puts in the queue for the worker.
type JobMessage struct {
	JobID  uint   `json:"job_id"`
	Client string `json:"client"` // for the daily limit; kept only while the job waits
}

type createURLJobRequest struct {
	URL      string            `json:"url" binding:"required,max=2000"`
	ToolSlug string            `json:"tool_slug" binding:"required,max=100"`
	Options  models.JobOptions `json:"options"`
}

type createUploadJobRequest struct {
	ToolSlug string            `form:"tool_slug" binding:"required,max=100"`
	Options  models.JobOptions `form:"options"`
}

type jobResponse struct {
	JobID        string              `json:"job_id"`
	Status       models.JobStatus    `json:"status"`
	Title        string              `json:"title,omitempty"`
	ErrorMessage string              `json:"error_message,omitempty"`
	CreatedAt    time.Time           `json:"created_at"`
	CompletedAt  *time.Time          `json:"completed_at,omitempty"`
	Transcript   *transcriptResponse `json:"transcript,omitempty"`
	AudioReady   bool                `json:"audio_ready,omitempty"`
	// PartialMinutes says that only the first minutes of a long recording were used.
	PartialMinutes int `json:"partial_minutes,omitempty"`
}

type transcriptResponse struct {
	Text           string          `json:"text"`
	Segments       models.Segments `json:"segments"`
	Source         string          `json:"source"`
	Language       string          `json:"language,omitempty"`
	DiarizedText   *string         `json:"diarized_text,omitempty"`
	TranslatedText *string         `json:"translated_text,omitempty"`
	TranslatedLang *string         `json:"translated_lang,omitempty"`
	Summary        *string         `json:"summary,omitempty"`
}

func (h *JobsHandler) CreateURLJob(c *gin.Context) {
	var req createURLJobRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Please paste a link."})
		return
	}
	link, err := adapters.ParseLink(req.URL, req.ToolSlug)
	if err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}
	// YouTube's rules, and the rules of ad networks, do not allow this.
	if req.Options.Audio && link.Platform == adapters.PlatformYouTube {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Audio download isn't available for YouTube."})
		return
	}
	if err := limits.Take(c, h.redisClient, limits.Lookups(), c.ClientIP()); err != nil {
		fail(c, http.StatusTooManyRequests, err)
		return
	}
	h.enqueue(c, models.Job{SourceType: models.SourceTypeURL, SourceRef: link.URL, ToolSlug: req.ToolSlug, Options: req.Options})
}

func (h *JobsHandler) CreateUploadJob(c *gin.Context) {
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, adapters.MaxUploadBytes+(1<<20))
	var req createUploadJobRequest
	if err := c.ShouldBind(&req); err != nil {
		var tooBig *http.MaxBytesError
		if errors.As(err, &tooBig) {
			c.JSON(http.StatusRequestEntityTooLarge, gin.H{"error": "This file is too big. The limit is 25 MB."})
			return
		}
		c.JSON(http.StatusBadRequest, gin.H{"error": "Please choose a file."})
		return
	}
	file, err := c.FormFile("audio")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Please choose a file."})
		return
	}
	req.Options.Audio = false // only for links: the visitor already has the file
	path, err := h.uploadAdapter.Save(file)
	if err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}
	if err := limits.Take(c, h.redisClient, limits.Transcriptions(), c.ClientIP()); err != nil {
		os.Remove(path)
		fail(c, http.StatusTooManyRequests, err)
		return
	}
	if !h.enqueue(c, models.Job{SourceType: models.SourceTypeUpload, SourceRef: path, ToolSlug: req.ToolSlug, Options: req.Options}) {
		os.Remove(path)
	}
}

func (h *JobsHandler) enqueue(c *gin.Context, job models.Job) bool {
	job.PublicID = adapters.RandomID()
	job.Status = models.JobStatusPending
	if err := database.DB.Create(&job).Error; err != nil {
		fail(c, http.StatusInternalServerError, err)
		return false
	}
	msg, err := json.Marshal(JobMessage{JobID: job.ID, Client: c.ClientIP()})
	if err == nil {
		err = h.redisClient.LPush(c, Queue, msg).Err()
	}
	if err != nil {
		database.DB.Model(&job).Updates(models.Job{Status: models.JobStatusFailed, ErrorMessage: genericErrorMsg})
		fail(c, http.StatusInternalServerError, err)
		return false
	}
	c.JSON(http.StatusCreated, gin.H{"job_id": job.PublicID, "status": job.Status})
	return true
}

// findJob loads the job in the address, or answers with an error.
func findJob(c *gin.Context) (*models.Job, bool) {
	id := c.Param("job_id")
	if !publicID.MatchString(id) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Job not found"})
		return nil, false
	}
	var job models.Job
	if err := database.DB.Preload("Transcript").Where("public_id = ?", id).First(&job).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Job not found"})
			return nil, false
		}
		fail(c, http.StatusInternalServerError, err)
		return nil, false
	}
	return &job, true
}

// GetAudio sends the MP3 of an audio job, to play or (with ?download=1) to save.
func (h *JobsHandler) GetAudio(c *gin.Context) {
	job, ok := findJob(c)
	if !ok {
		return
	}
	path := adapters.MP3Path(job.PublicID)
	if job.Status != models.JobStatusCompleted || !fileExists(path) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Job not found"})
		return
	}
	if c.Query("download") == "" {
		c.File(path)
		return
	}
	c.FileAttachment(path, fileName(job.Title)+".mp3")
}

func fileExists(path string) bool {
	info, err := os.Stat(path)
	return err == nil && !info.IsDir()
}

// fileName keeps the letters and numbers of every language.
func fileName(title string) string {
	words := strings.FieldsFunc(title, func(r rune) bool {
		return !unicode.IsLetter(r) && !unicode.IsNumber(r) && !unicode.IsMark(r)
	})
	name := []rune(strings.Join(words, "-"))
	if len(name) > 60 {
		name = name[:60]
	}
	if len(name) == 0 {
		return "audio"
	}
	return string(name)
}

func (h *JobsHandler) GetJob(c *gin.Context) {
	job, ok := findJob(c)
	if !ok {
		return
	}

	response := jobResponse{
		JobID:        job.PublicID,
		Status:       job.Status,
		Title:        job.Title,
		ErrorMessage: job.ErrorMessage,
		CreatedAt:    job.CreatedAt,
		CompletedAt:  job.CompletedAt,
		AudioReady:   job.Options.Audio && job.Status == models.JobStatusCompleted && fileExists(adapters.MP3Path(job.PublicID)),

		PartialMinutes: job.PartialMinutes,
	}
	if t := job.Transcript; t != nil {
		response.Transcript = &transcriptResponse{
			Text:           t.Text,
			Segments:       t.Segments,
			Source:         t.Source,
			Language:       t.Language,
			DiarizedText:   t.DiarizedText,
			TranslatedText: t.TranslatedText,
			TranslatedLang: t.TranslatedLang,
			Summary:        t.Summary,
		}
	}
	c.JSON(http.StatusOK, response)
}

type aiTransformRequest struct {
	Text          string `json:"text" binding:"required"`
	TransformType string `json:"transform_type" binding:"required"`
	TargetLang    string `json:"target_lang"`
	Instruction   string `json:"instruction" binding:"max=1000"` // the question, or the visitor's own prompt
}

func (h *JobsHandler) TransformTranscript(c *gin.Context) {
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, processors.MaxTextBytes+10_000)
	var req aiTransformRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		var tooBig *http.MaxBytesError
		if errors.As(err, &tooBig) {
			c.JSON(http.StatusRequestEntityTooLarge, gin.H{"error": "This transcript is too long for the AI tools."})
			return
		}
		c.JSON(http.StatusBadRequest, gin.H{"error": "There is no text to work on."})
		return
	}
	if err := limits.Take(c, h.redisClient, limits.AIActions(), c.ClientIP()); err != nil {
		fail(c, http.StatusTooManyRequests, err)
		return
	}
	result, err := processors.Transform(c.Request.Context(), processors.Action{
		Type: req.TransformType, Text: req.Text, TargetLang: req.TargetLang, Instruction: req.Instruction,
	})
	if err != nil {
		fail(c, http.StatusBadGateway, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"transform_type": req.TransformType, "result": result})
}

// Health tells a monitor whether the API can reach its database and queue.
func (h *JobsHandler) Health(c *gin.Context) {
	ctx, cancel := context.WithTimeout(c, 3*time.Second)
	defer cancel()
	db, err := database.DB.DB()
	if err == nil {
		err = db.PingContext(ctx)
	}
	if err == nil {
		err = h.redisClient.Ping(ctx).Err()
	}
	if err != nil {
		log.Printf("Health check failed: %v", err)
		c.JSON(http.StatusServiceUnavailable, gin.H{"status": "error"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}

// fail logs the full error and sends the visitor a safe message. An error
// without a visitor message is our fault, whatever status the caller expected.
func fail(c *gin.Context, status int, err error) {
	message := apperr.Message(err, "")
	if message == "" {
		status, message = http.StatusInternalServerError, genericErrorMsg
	}
	if status >= 500 {
		log.Printf("%s %s: %v", c.Request.Method, c.FullPath(), err)
	}
	c.JSON(status, gin.H{"error": message})
}
