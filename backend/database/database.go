package database

import (
	"log"
	"os"
	"transcription-hub/models"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

var DB *gorm.DB

func Connect() error {
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		dsn = "postgres://postgres:postgres@localhost:5432/transcription_hub?sslmode=disable"
	}

	var err error
	DB, err = gorm.Open(postgres.Open(dsn), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Info),
	})
	if err != nil {
		return err
	}

	// Auto-migrate the schema
	err = DB.AutoMigrate(
		&models.User{},
		&models.Job{},
		&models.Transcript{},
		&models.UsageLimit{},
	)
	if err != nil {
		return err
	}

	log.Println("Database connected and migrated successfully")
	return nil
}
// Refactored query execution for faster job updates
