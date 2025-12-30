package database

import (
	"fmt"
	"time"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"

	"trade-plus/internal/alerts"
	"trade-plus/internal/auth"
)

type DBConfig struct {
	Host     string
	Port     string
	User     string
	Password string
	DBName   string
	SSLMode  string
}

func NewDB(config DBConfig) (*gorm.DB, error) {
	fmt.Println(config)
	dsn := fmt.Sprintf(
		"host=%s user=%s password=%s dbname=%s port=%s sslmode=%s",
		config.Host, config.User, config.Password, config.DBName, config.Port, config.SSLMode,
	)

	

	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
	})
	if err != nil {
		return nil, fmt.Errorf("failed to connect to database: %w", err)
	}

	// Get generic database object sql.DB to use its functions
	sqlDB, err := db.DB()
	if err != nil {
		return nil, fmt.Errorf("failed to get generic database object: %w", err)
	}

	// Set connection pool settings
	sqlDB.SetMaxIdleConns(10)
	sqlDB.SetMaxOpenConns(100)
	sqlDB.SetConnMaxLifetime(time.Hour)

	// Call function to enable UUID extension and create trigger
	err = enableUUIDExtension(db)
	if err != nil {
		return nil, fmt.Errorf("failed to enable uuid extension and create trigger: %w", err)
	}

	return db, nil
}

func AutoMigrate(db *gorm.DB) error {
	// Add all your models here
	if err := db.AutoMigrate(&auth.User{}, &alerts.Alert{}); err != nil {
		return fmt.Errorf("failed to auto-migrate: %w", err)
	}
	return nil
}

// enableUUIDExtension enables the uuid-ossp extension and sets up a trigger to auto-generate UUIDs for 'id' fields
func enableUUIDExtension(db *gorm.DB) error {
	// Enable uuid-ossp extension if it's not already enabled
	err := db.Exec("CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\"").Error
	if err != nil {
		return fmt.Errorf("failed to create uuid-ossp extension: %w", err)
	}

	// Create function to generate UUID if id is NULL
	err = db.Exec(`
		CREATE OR REPLACE FUNCTION generate_uuid() 
		RETURNS TRIGGER AS $$
		BEGIN
			IF NEW.id IS NULL THEN
				NEW.id := uuid_generate_v4();
			END IF;
			RETURN NEW;
		END;
		$$ LANGUAGE plpgsql;
	`).Error
	if err != nil {
		return fmt.Errorf("failed to create generate_uuid function: %w", err)
	}

	// Retrieve all table names and generate trigger for each one
	var tableNames []string
	err = db.Raw("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'").Scan(&tableNames).Error
	if err != nil {
		return fmt.Errorf("failed to get table names: %w", err)
	}

	for _, table := range tableNames {
		// Check if the trigger already exists for the table
		var count int64
		err = db.Raw(`
			SELECT COUNT(*) 
			FROM pg_trigger 
			WHERE tgname = 'set_uuid_trigger' AND tgrelid = (SELECT oid FROM pg_class WHERE relname = ?)
		`, table).Scan(&count).Error
		if err != nil {
			return fmt.Errorf("failed to check for existing trigger for table %s: %w", table, err)
		}

		if count == 0 {
			// If the trigger doesn't exist, create it
			triggerSQL := fmt.Sprintf(`
				CREATE TRIGGER set_uuid_trigger
				BEFORE INSERT ON %s
				FOR EACH ROW EXECUTE FUNCTION generate_uuid();
			`, table)

			err = db.Exec(triggerSQL).Error
			if err != nil {
				return fmt.Errorf("failed to create UUID trigger for table %s: %w", table, err)
			}
		}
	}

	return nil
}


