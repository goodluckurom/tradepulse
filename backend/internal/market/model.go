package market

import "time"

// Candle represents a single OHLCV data point for a crypto asset.
// We use simple JSON tags to make it easy to serialize for the frontend.
type Candle struct {
	Symbol    string    `json:"symbol"`
	Time      time.Time `json:"time"`
	Open      float64   `json:"open"`
	High      float64   `json:"high"`
	Low       float64   `json:"low"`
	Close     float64   `json:"close"`
	Volume    float64   `json:"volume"`
	IsClosed  bool      `json:"is_closed"` // True if the candle period is finished
}

// MarketProvider defines the interface for data ingestion sources.
type MarketProvider interface {
	Connect(pairs []string) (<-chan Candle, error)
	FetchTopPairs(limit int) ([]string, error)
}

// MarketService defines the operations available on the market module
type MarketService interface {
	StreamMarketData(pairs []string) error
	GetLatestCandle(symbol string) (*Candle, error)
}
