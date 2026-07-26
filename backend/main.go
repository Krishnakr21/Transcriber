package main

import (
	"log"
	"os"
	"transcription-hub/database"
	"transcription-hub/routes"

	"github.com/gin-gonic/gin"
	"github.com/go-redis/redis/v8"
	"github.com/joho/godotenv"
)

func main() {
	// Load environment variables
	if err := godotenv.Load(); err != nil {
		log.Println("Warning: .env file not found")
	}

	// Connect to database
	if err := database.Connect(); err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	// Initialize Redis
	redisURL := os.Getenv("REDIS_URL")
	if redisURL == "" {
		redisURL = "localhost:6379"
	}

	var opt *redis.Options
	var err error
	if len(redisURL) > 8 && (redisURL[:8] == "redis://" || (len(redisURL) > 9 && redisURL[:9] == "rediss://")) {
		opt, err = redis.ParseURL(redisURL)
		if err != nil {
			log.Fatalf("Failed to parse Redis URL: %v", err)
		}
	} else {
		opt = &redis.Options{
			Addr: redisURL,
		}
	}

	rdb := redis.NewClient(opt)

	// Initialize Gin router
	router := gin.Default()

	// Use custom CORS middleware to allow cross-origin requests from the frontend browser
	router.Use(CORSMiddleware())

	// Initialize handlers
	jobsHandler := routes.NewJobsHandler(rdb)

	// Setup routes
	api := router.Group("/api")
	{
		jobs := api.Group("/jobs")
		{
			jobs.POST("/url", jobsHandler.CreateURLJob)
			jobs.POST("/upload", jobsHandler.CreateUploadJob)
			jobs.GET("/:job_id", jobsHandler.GetJob)
		}
		ai := api.Group("/ai")
		{
			ai.POST("/transform", jobsHandler.TransformTranscript)
		}
		health := api.Group("/health")
		{
			health.GET("/whisper", jobsHandler.GetWhisperHealth)
		}
	}

	// Start server
	port := os.Getenv("PORT")
	if port == "" {
		port = "8000"
	}

	log.Printf("Server starting on port %s", port)
	if err := router.Run(":" + port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

func CORSMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}

		c.Next()
	}
}
