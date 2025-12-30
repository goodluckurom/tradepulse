package alerts

import (
	"strings"
	"time"

	"github.com/google/uuid"
)

type alertService struct {
	repo AlertRepository
}

func NewAlertService(repo AlertRepository) AlertService {
	return &alertService{repo: repo}
}

func (s *alertService) CreateAlert(userID uuid.UUID, symbol string, targetPrice float64, condition ConditionType) (*Alert, error) {
	alert := &Alert{
		UserID:      userID,
		Symbol:      strings.ToUpper(symbol),
		TargetPrice: targetPrice,
		Condition:   condition,
		IsActive:    true,
		CreatedAt:   time.Now(),
	}
	return alert, s.repo.Create(alert)
}

func (s *alertService) GetUserAlerts(userID uuid.UUID) ([]Alert, error) {
	return s.repo.GetByUserID(userID)
}

func (s *alertService) DeleteAlert(id uuid.UUID, userID uuid.UUID) error {
	return s.repo.Delete(id, userID)
}

// CheckConditions evaluates all alerts for a given symbol against the current price.
// NOTE: for scale, we should cache active alerts in memory instead of fetching or filtering all.
// But for now, we assume we fetch relevant alerts efficiently.
func (s *alertService) CheckConditions(symbol string, currentPrice float64) ([]Alert, error) {
	// 1. Get all active alerts (In prod: query only for this symbol)
	// We'll rely on Repository to be optimized or use in-memory cache later.
	alerts, err := s.repo.GetAllActive()
	if err != nil {
		return nil, err
	}

	var triggered []Alert
	for _, alert := range alerts {
		if alert.Symbol != symbol {
			continue
		}

		isTriggered := false
		if alert.Condition == ConditionAbove && currentPrice >= alert.TargetPrice {
			isTriggered = true
		} else if alert.Condition == ConditionBelow && currentPrice <= alert.TargetPrice {
			isTriggered = true
		}

		if isTriggered {
			now := time.Now()
			alert.TriggeredAt = &now
			// In a real app, might want to deactivate it or throttle
			triggered = append(triggered, alert)
		}
	}
	
	return triggered, nil
}
