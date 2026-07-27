package routes

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"strconv"
	"time"
	"transcription-hub/adapters"
	"transcription-hub/database"
	"transcription-hub/models"
	"transcription-hub/processors"

	"github.com/gin-gonic/gin"
	"github.com/go-redis/redis/v8"
	"gorm.io/gorm"
)

type JobsHandler struct {
	redisClient   *redis.Client
	uploadAdapter *adapters.UploadAdapter
}

func NewJobsHandler(redisClient *redis.Client) *JobsHandler {
	return &JobsHandler{
		redisClient:   redisClient,
		uploadAdapter: adapters.NewUploadAdapter(),
	}
}

type CreateURLJobRequest struct {
	URL      string            `json:"url" binding:"required"`
	ToolSlug string            `json:"tool_slug" binding:"required"`
	Options  models.JobOptions `json:"options"`
}

type CreateUploadJobRequest struct {
	ToolSlug string            `form:"tool_slug" binding:"required"`
	Options  models.JobOptions `form:"options"`
}

type JobResponse struct {
	JobID   uint   `json:"job_id"`
	Status  string `json:"status"`
	Message string `json:"message,omitempty"`
}

type JobDetailResponse struct {
	JobID        uint                `json:"job_id"`
	Status       string              `json:"status"`
	ErrorMessage string              `json:"error_message,omitempty"`
	CreatedAt    time.Time           `json:"created_at"`
	CompletedAt  *time.Time          `json:"completed_at,omitempty"`
	Transcript   *TranscriptResponse `json:"transcript,omitempty"`
}

type TranscriptResponse struct {
	Text           string  `json:"text,omitempty"`
	Language       string  `json:"language,omitempty"`
	DiarizedText   *string `json:"diarized_text,omitempty"`
	TranslatedText *string `json:"translated_text,omitempty"`
	TranslatedLang *string `json:"translated_lang,omitempty"`
	Summary        *string `json:"summary,omitempty"`
}

func (h *JobsHandler) CreateURLJob(c *gin.Context) {
	var req CreateURLJobRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Get client IP for rate limiting
	clientIP := c.ClientIP()

	// Check rate limit
	if err := h.checkRateLimit(clientIP); err != nil {
		c.JSON(http.StatusTooManyRequests, gin.H{"error": err.Error()})
		return
	}

	// Validate URL platform
	urlAdapter := adapters.NewURLAdapter()
	if err := urlAdapter.ValidatePlatform(req.URL, req.ToolSlug); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Create job
	job := models.Job{
		SourceType: models.SourceTypeURL,
		SourceRef:  req.URL,
		ToolSlug:   req.ToolSlug,
		Status:     models.JobStatusPending,
		Options:    req.Options,
	}

	if err := database.DB.Create(&job).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create job"})
		return
	}

	// Enqueue job
	jobMsg := map[string]interface{}{"job_id": job.ID}
	msgBytes, _ := json.Marshal(jobMsg)
	if err := h.redisClient.LPush(context.Background(), "transcription_jobs", msgBytes).Err(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to enqueue job"})
		return
	}

	c.JSON(http.StatusCreated, JobResponse{
		JobID:  job.ID,
		Status: "pending",
	})
}

func (h *JobsHandler) CreateUploadJob(c *gin.Context) {
	var req CreateUploadJobRequest
	if err := c.ShouldBind(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Get client IP for rate limiting
	clientIP := c.ClientIP()

	
	// Check rate limit
	if err := h.checkRateLimit(clientIP); err != nil {
		c.JSON(http.StatusTooManyRequests, gin.H{"error": err.Error()})
		return
	}

	// Get uploaded file
	file, err := c.FormFile("audio")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No audio file provided"})
		return
	}

	// Save file using upload adapter
	audioPath, err := h.uploadAdapter.Save(file, req.ToolSlug)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Create job
	job := models.Job{
		SourceType: models.SourceTypeUpload,
		SourceRef:  audioPath,
		ToolSlug:   req.ToolSlug,
		Status:     models.JobStatusPending,
		Options:    req.Options,
	}

	if err := database.DB.Create(&job).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create job"})
		return
	}

	// Enqueue job
	jobMsg := map[string]interface{}{"job_id": job.ID}
	msgBytes, _ := json.Marshal(jobMsg)
	if err := h.redisClient.LPush(context.Background(), "transcription_jobs", msgBytes).Err(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to enqueue job"})
		return
	}

	c.JSON(http.StatusCreated, JobResponse{
		JobID:  job.ID,
		Status: "pending",
	})
}

func (h *JobsHandler) GetJob(c *gin.Context) {
	jobID := c.Param("job_id")
	id, err := strconv.ParseUint(jobID, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid job ID"})
		return
	}

	var job models.Job
	if err := database.DB.Preload("Transcript").First(&job, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Job not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch job"})
		return
	}

	response := JobDetailResponse{
		JobID:        job.ID,
		Status:       string(job.Status),
		ErrorMessage: job.ErrorMessage,
		CreatedAt:    job.CreatedAt,
		CompletedAt:  job.CompletedAt,
	}

	if job.Transcript != nil {
		response.Transcript = &TranscriptResponse{
			Text:           job.Transcript.Text,
			Language:       job.Transcript.Language,
			DiarizedText:   job.Transcript.DiarizedText,
			TranslatedText: job.Transcript.TranslatedText,
			TranslatedLang: job.Transcript.TranslatedLang,
			Summary:        job.Transcript.Summary,
		}
	}

	c.JSON(http.StatusOK, response)
}

func (h *JobsHandler) checkRateLimit(identifier string) error {
	today := time.Now().Format("2006-01-02")

	var usageLimit models.UsageLimit
	err := database.DB.Where("identifier = ? AND identifier_type = ? AND usage_date = ?",
		identifier, "ip", today).First(&usageLimit).Error

	if err == gorm.ErrRecordNotFound {
		// First request today
		usageLimit = models.UsageLimit{
			Identifier:     identifier,
			IdentifierType: "ip",
			UsageDate:      time.Now(),
			RequestCount:   1,
		}
		return database.DB.Create(&usageLimit).Error
	}

	if err != nil {
		return err
	}

	// Check limit
	freeLimit := 5 // Default from env
	if usageLimit.RequestCount >= freeLimit {
		return fmt.Errorf("daily limit exceeded")
	}

	// Increment count
	usageLimit.RequestCount++
	return database.DB.Save(&usageLimit).Error
}

type AITransformRequest struct {
	Text          string `json:"text" binding:"required"`
	TransformType string `json:"transform_type" binding:"required"`
	TargetLang    string `json:"target_lang"`
}

func (h *JobsHandler) TransformTranscript(c *gin.Context) {
	var req AITransformRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	processor := processors.NewAITransformProcessor()
	result, err := processor.Transform(req.Text, req.TransformType, req.TargetLang)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"transform_type": req.TransformType,
		"result":         result,
	})
}

func (h *JobsHandler) GetWhisperHealth(c *gin.Context) {
	engine := os.Getenv("TRANSCRIPTION_ENGINE")
	if engine == "" {
		engine = "whisper"
	}

	modelSize := os.Getenv("WHISPER_MODEL_SIZE")
	if modelSize == "" {
		modelSize = "large-v3"
	}

	cpuFallback := os.Getenv("WHISPER_CPU_FALLBACK_MODEL")
	if cpuFallback == "" {
		cpuFallback = "small"
	}

	device := os.Getenv("WHISPER_DEVICE")
	if device == "" {
		device = "cpu"
	}

	computeType := os.Getenv("WHISPER_COMPUTE_TYPE")
	if computeType == "" {
		computeType = "int8"
	}

	c.JSON(http.StatusOK, gin.H{
		"status":                     "ok",
		"engine":                     engine,
		"whisper_model_size":         modelSize,
		"whisper_cpu_fallback_model": cpuFallback,
		"whisper_device":             device,
		"whisper_compute_type":       computeType,
		"whisper_force_compute_type": os.Getenv("WHISPER_FORCE_COMPUTE_TYPE") == "true",
	})
}

// Structured standard JSON error responses
