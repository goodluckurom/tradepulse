package utils

import (
	"sync"
	"time"
)

type RateLimiter interface {
	Allow(key string, limit int, window time.Duration) bool
}

type LocalRateLimiter struct {
	mu    sync.Mutex
	store map[string][]time.Time
}

func NewLocalRateLimiter() RateLimiter {
	return &LocalRateLimiter{
		store: make(map[string][]time.Time),
	}
}

func (l *LocalRateLimiter) Allow(key string, limit int, window time.Duration) bool {
	l.mu.Lock()
	defer l.mu.Unlock()

	now := time.Now()
	timestamps := l.store[key]

	// Remove timestamps outside the current window
	var validTimestamps []time.Time
	for _, ts := range timestamps {
		if now.Sub(ts) <= window {
			validTimestamps = append(validTimestamps, ts)
		}
	}

	// Check if we've reached the limit
	if len(validTimestamps) >= limit {
		return false
	}

	// Add the current request timestamp
	validTimestamps = append(validTimestamps, now)
	l.store[key] = validTimestamps

	return true
}