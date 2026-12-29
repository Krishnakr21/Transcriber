package routes

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"os"
	"regexp"
	"time"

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

func (h *JobsHandler) GetJob(c *gin.Context) {
	id := c.Param("job_id")
	if !publicID.MatchString(id) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Job not found"})
		return
	}
	var job models.Job
	if err := database.DB.Preload("Transcript").Where("public_id = ?", id).First(&job).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Job not found"})
			return
		}
		fail(c, http.StatusInternalServerError, err)
		return
	}

	response := jobResponse{
		JobID:        job.PublicID,
		Status:       job.Status,
		Title:        job.Title,
		ErrorMessage: job.ErrorMessage,
		CreatedAt:    job.CreatedAt,
		CompletedAt:  job.CompletedAt,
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
	result, err := processors.Transform(c.Request.Context(), req.Text, req.TransformType, req.TargetLang)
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
