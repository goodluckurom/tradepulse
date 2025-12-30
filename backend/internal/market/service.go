package market

import (
	"log"
	"sync"
	"trade-plus/internal/events"
)

type MarketServiceImpl struct {
	provider MarketProvider
	eventBus events.EventBus
	
	// Cache for latest candles (for REST API and new WS connections)
	latestCandles map[string]Candle
	mu            sync.RWMutex
}

func NewMarketService(provider MarketProvider, bus events.EventBus) *MarketServiceImpl {
	return &MarketServiceImpl{
		provider:      provider,
		eventBus:      bus,
		latestCandles: make(map[string]Candle),
	}
}

func (s *MarketServiceImpl) StreamMarketData(pairs []string) error {
	// If no pairs provided, try to auto-discover
	if len(pairs) == 0 {
		var err error
		pairs, err = s.provider.FetchTopPairs(50) // Default to top 50
		if err != nil {
			log.Printf("Failed to auto-discover pairs, falling back to default: %v", err)
			pairs = []string{"BTCUSDT", "ETHUSDT"}
		}
	}

	log.Printf("Starting market stream for %d pairs: %v", len(pairs), pairs)
	dataChan, err := s.provider.Connect(pairs)
	if err != nil {
		return err
	}

	// Start a goroutine to process incoming data
	go func() {
		for candle := range dataChan {
			// 1. Update Cache
			s.mu.Lock()
			s.latestCandles[candle.Symbol] = candle
			s.mu.Unlock()

			// 2. Publish to internal system (Alerts module will listen to this)
			s.eventBus.Publish(events.TopicMarketUpdate, candle)
		}
	}()

	return nil
}

func (s *MarketServiceImpl) GetLatestCandle(symbol string) (*Candle, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	
	if candle, ok := s.latestCandles[symbol]; ok {
		return &candle, nil
	}
	return nil, nil // Or specific error
}
