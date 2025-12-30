package alerts

import (
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type AlertRepository interface {
	Create(alert *Alert) error
	GetByUserID(userID uuid.UUID) ([]Alert, error)
	Delete(id uuid.UUID, userID uuid.UUID) error
	GetAllActive() ([]Alert, error) // Needed for loading rules on startup
}

type alertRepository struct {
	db *gorm.DB
}

func NewAlertRepository(db *gorm.DB) AlertRepository {
	return &alertRepository{db: db}
}

func (r *alertRepository) Create(alert *Alert) error {
	return r.db.Create(alert).Error
}

func (r *alertRepository) GetByUserID(userID uuid.UUID) ([]Alert, error) {
	var alerts []Alert
	err := r.db.Where("user_id = ?", userID).Find(&alerts).Error
	return alerts, err
}

func (r *alertRepository) Delete(id uuid.UUID, userID uuid.UUID) error {
	return r.db.Where("id = ? AND user_id = ?", id, userID).Delete(&Alert{}).Error
}

func (r *alertRepository) GetAllActive() ([]Alert, error) {
	var alerts []Alert
	err := r.db.Where("is_active = ?", true).Find(&alerts).Error
	return alerts, err
}
