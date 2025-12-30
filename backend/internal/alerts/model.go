package alerts

import (
	"time"

	"github.com/google/uuid"
)

// ConditionType defines the logic for triggering an alert (e.g., "ABOVE", "BELOW")
type ConditionType string

const (
	ConditionAbove ConditionType = "ABOVE"
	ConditionBelow ConditionType = "BELOW"
)

// Alert represents a user-defined rule to monitor the market.
type Alert struct {
	ID        uuid.UUID     `json:"id" gorm:"type:uuid;default:gen_random_uuid();primaryKey"`
	UserID    uuid.UUID     `json:"user_id" gorm:"type:uuid;not null;index"`
	Symbol    string        `json:"symbol" gorm:"not null"` // e.g., "BTCUSDT"
	TargetPrice float64     `json:"target_price" gorm:"not null"`
	Condition ConditionType `json:"condition" gorm:"not null"`
	IsActive  bool          `json:"is_active" gorm:"default:true"`
	CreatedAt time.Time     `json:"created_at"`
	TriggeredAt *time.Time  `json:"triggered_at,omitempty"`
}

// AlertService defines the business logic for managing alerts.
type AlertService interface {
	CreateAlert(userID uuid.UUID, symbol string, targetPrice float64, condition ConditionType) (*Alert, error)
	GetUserAlerts(userID uuid.UUID) ([]Alert, error)
	DeleteAlert(id uuid.UUID, userID uuid.UUID) error
	
	// CheckConditions is called by the processor to evaluate alerts against real-time price
	CheckConditions(symbol string, currentPrice float64) ([]Alert, error)
}
