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

// migrationLock is any fixed number, the same in every copy of the app.
const migrationLock = 48213907

func Connect() error {
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		dsn = "postgres://postgres:postgres@localhost:5432/transcription_hub?sslmode=disable"
	}

	var err error
	DB, err = gorm.Open(postgres.Open(dsn), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Warn),
	})
	if err != nil {
		return err
	}

	// The API and the worker start together and both do this. The lock makes
	// them take turns: without it, one of them crashes on an empty database
	// because the other is creating the same table.
	err = DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Exec("SELECT pg_advisory_xact_lock(?)", migrationLock).Error; err != nil {
			return err
		}
		return tx.AutoMigrate(
			&models.User{},
			&models.Job{},
			&models.Transcript{},
		)
	})
	if err != nil {
		return err
	}

	log.Println("Database connected and migrated successfully")
	return nil
}
