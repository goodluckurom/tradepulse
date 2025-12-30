package market

import (
	"log"
	"math/rand"
	"time"
)

// MockProvider generates fake market data for development when offline.
type MockProvider struct {
	stopChan chan struct{}
}

func NewMockProvider() *MockProvider {
	return &MockProvider{
		stopChan: make(chan struct{}),
	}
}

func (p *MockProvider) FetchTopPairs(limit int) ([]string, error) {
	// Return a static list of popular pairs for mock mode
	return []string{
		"BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT", "XRPUSDT", 
		"ADAUSDT", "DOGEUSDT", "AVAXUSDT", "DOTUSDT", "MATICUSDT",
	}, nil
}

func (p *MockProvider) Connect(pairs []string) (<-chan Candle, error) {
	dataChan := make(chan Candle, 100)
	
	log.Println("⚡ STARTING MOCK MARKET DATA STREAM (Offline Mode) ⚡")
	log.Printf("Simulating %d pairs...", len(pairs))

	go func() {
		// Initialize prices and bases
		prices := make(map[string]float64)
		bases := make(map[string]float64)
		for _, pair := range pairs {
			base := 10.0
			if pair == "BTCUSDT" { base = 42000.0 }
			if pair == "ETHUSDT" { base = 2200.0 }
			if pair == "SOLUSDT" { base = 95.0 }
			if pair == "BNBUSDT" { base = 600.0 }
			if pair == "XRPUSDT" { base = 0.62 }
			if pair == "ADAUSDT" { base = 0.45 }
			if pair == "DOGEUSDT" { base = 0.08 }
			prices[pair] = base
			bases[pair] = base
		}

		ticker := time.NewTicker(1 * time.Second) // Fast updates for dev excitement
		defer ticker.Stop()

		for {
			select {
			case <-p.stopChan:
				close(dataChan)
				return
			case <-ticker.C:
				for _, pair := range pairs {
					base := bases[pair]
					volatility := base * 0.002 // 0.2% of price
					
					// Random walk with mean reversion
					change := (rand.Float64() - 0.5) * volatility
					newPrice := prices[pair] + change
					
					// Strong mean reversion: 10% pull toward base each tick
					reversion := (base - newPrice) * 0.1
					newPrice = newPrice + reversion
					
					// Hard clamp to stay within ±3% of base
					minBound := base * 0.97
					maxBound := base * 1.03
					if newPrice < minBound { newPrice = minBound }
					if newPrice > maxBound { newPrice = maxBound }
					
					prices[pair] = newPrice

					candle := Candle{
						Symbol:   pair,
						Time:     time.Now(),
						Open:     prices[pair] + (rand.Float64()-0.5)*volatility,
						Close:    newPrice,
						High:     newPrice + rand.Float64()*volatility + volatility*0.5,
						Low:      newPrice - rand.Float64()*volatility - volatility*0.5,
						Volume:   50 + rand.Float64()*200,
						IsClosed: true,
					}
					
					dataChan <- candle
				}
			}
		}
	}()

	return dataChan, nil
}
