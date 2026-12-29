package main

import (
	"log"
	"net/http"
	"os"
	"slices"

	"transcription-hub/config"
	"transcription-hub/database"
	"transcription-hub/routes"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, using the environment as it is")
	}

	if err := database.Connect(); err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	rdb, err := config.NewRedis()
	if err != nil {
		log.Fatal(err)
	}

	router := gin.Default()

	// The daily limits count IP addresses. Only believe X-Forwarded-For when it
	// comes from our own proxy, or anyone could fake a new address each time.
	if err := router.SetTrustedProxies(config.List("TRUSTED_PROXIES")); err != nil {
		log.Fatalf("TRUSTED_PROXIES is not valid: %v", err)
	}
	router.Use(corsMiddleware(config.List("CORS_ORIGINS")))

	jobsHandler := routes.NewJobsHandler(rdb)
	api := router.Group("/api")
	api.POST("/jobs/url", jobsHandler.CreateURLJob)
	api.POST("/jobs/upload", jobsHandler.CreateUploadJob)
	api.GET("/jobs/:job_id", jobsHandler.GetJob)
	api.GET("/jobs/:job_id/audio", jobsHandler.GetAudio)
	api.POST("/ai/transform", jobsHandler.TransformTranscript)
	api.GET("/health", jobsHandler.Health)

	port := os.Getenv("PORT")
	if port == "" {
		port = "8000"
	}
	log.Printf("Server starting on port %s", port)
	if err := router.Run(":" + port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

// corsMiddleware lets only our own website call the API from a browser.
func corsMiddleware(origins []string) gin.HandlerFunc {
	if len(origins) == 0 {
		origins = []string{"http://localhost:3000", "http://localhost:3008"}
	}
	return func(c *gin.Context) {
		c.Header("Vary", "Origin")
		if origin := c.GetHeader("Origin"); slices.Contains(origins, origin) {
			c.Header("Access-Control-Allow-Origin", origin)
			c.Header("Access-Control-Allow-Headers", "Content-Type")
			c.Header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		}
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}
