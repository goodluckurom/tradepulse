package market

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"sort"
	"strings"
	"time"

	"github.com/gorilla/websocket"
)

const (
	BinanceBaseURL = "wss://stream.binance.com:9443/ws"
	BinanceRestURL = "https://api.binance.com/api/v3"
)

// binanceTicker24hr represents the 24hr ticker response
type binanceTicker24hr struct {
	Symbol      string `json:"symbol"`
	QuoteVolume string `json:"quoteVolume"`
}

// BinanceProvider implements MarketService to ingest data from Binance.
type BinanceProvider struct {
	conn       *websocket.Conn
	dataChan   chan Candle
	stopChan   chan struct{}
	pairs      []string
	reconnect  bool
}

// binanceKlineStream represents the JSON structure from Binance
type binanceKlineStream struct {
	Event  string `json:"e"` // Event type
	Time   int64  `json:"E"` // Event time
	Symbol string `json:"s"` // Symbol
	Kline  struct {
		StartTime int64  `json:"t"`
		CloseTime int64  `json:"T"`
		Symbol    string `json:"s"`
		Interval  string `json:"i"`
		Open      string `json:"o"`
		Close     string `json:"c"`
		High      string `json:"h"`
		Low       string `json:"l"`
		Volume    string `json:"v"`
		IsClosed  bool   `json:"x"`
	} `json:"k"`
}

func NewBinanceProvider() *BinanceProvider {
	return &BinanceProvider{
		dataChan:  make(chan Candle, 100), // Buffer to prevent blocking
		stopChan:  make(chan struct{}),
		reconnect: true,
	}
}

// FetchTopPairs gets the top N pairs by quote volume (liquidity) ending in USDT
func (p *BinanceProvider) FetchTopPairs(limit int) ([]string, error) {
	resp, err := http.Get(fmt.Sprintf("%s/ticker/24hr", BinanceRestURL))
	if err != nil {
		return nil, fmt.Errorf("failed to fetch tickers: %w", err)
	}
	defer resp.Body.Close()

	var tickers []binanceTicker24hr
	if err := json.NewDecoder(resp.Body).Decode(&tickers); err != nil {
		return nil, fmt.Errorf("failed to decode tickers: %w", err)
	}

	// Filter for USDT pairs only to keep it relevant
	var usdtPairs []binanceTicker24hr
	for _, t := range tickers {
		if strings.HasSuffix(t.Symbol, "USDT") {
			usdtPairs = append(usdtPairs, t)
		}
	}

	// Sort by Quote Volume (descending)
	sort.Slice(usdtPairs, func(i, j int) bool {
		return parseFloat(usdtPairs[i].QuoteVolume) > parseFloat(usdtPairs[j].QuoteVolume)
	})

	// Take top N
	if len(usdtPairs) < limit {
		limit = len(usdtPairs)
	}
	
	result := make([]string, limit)
	for i := 0; i < limit; i++ {
		result[i] = usdtPairs[i].Symbol
	}

	return result, nil
}

// Connect starts the WebSocket connection for the given pairs.
// couples: ["btcusdt", "ethusdt"]
func (p *BinanceProvider) Connect(pairs []string) (<-chan Candle, error) {
	p.pairs = pairs
	
	// Binance allows combining streams, but URL length can be an issue.
	// 50 pairs is usually fine. If more, we might need multiple connections (future optimization).
	streams := make([]string, len(pairs))
	for i, pair := range pairs {
		streams[i] = fmt.Sprintf("%s@kline_1m", strings.ToLower(pair))
	}
	url := fmt.Sprintf("%s/%s", BinanceBaseURL, strings.Join(streams, "/"))

	var err error
	
	// Custom dialer with Origin header for better compatibility
	dialer := websocket.Dialer{
		HandshakeTimeout: 10 * time.Second,
	}
	
	headers := http.Header{}
	headers.Set("Origin", "https://www.binance.com")
	
	p.conn, _, err = dialer.Dial(url, headers)
	if err != nil {
		return nil, fmt.Errorf("failed to connect to binance: %w", err)
	}

	log.Printf("Connected to Binance stream with %d pairs", len(pairs))

	// Start reading in a separate goroutine
	go p.readLoop()

	return p.dataChan, nil
}

func (p *BinanceProvider) readLoop() {
	defer func() {
		if p.conn != nil {
			p.conn.Close()
		}
	}()

	for {
		select {
		case <-p.stopChan:
			return
		default:
			_, message, err := p.conn.ReadMessage()
			if err != nil {
				log.Printf("Error reading from Binance: %v", err)
				if p.reconnect {
					log.Println("Attempting to reconnect in 5 seconds...")
					time.Sleep(5 * time.Second)
					if err := p.reconnectStream(); err != nil {
						log.Printf("Reconnection failed: %v", err)
					}
					continue
				}
				return
			}

			var stream binanceKlineStream
			if err := json.Unmarshal(message, &stream); err != nil {
				log.Printf("Error unmarshalling binance msg: %v", err)
				continue
			}

			// Convert to domain model using helper (we need standard float parsing)
			candle := p.mapToCandle(stream)
			p.dataChan <- candle
		}
	}
}

func (p *BinanceProvider) reconnectStream() error {
	// Simple reconnection logic: just call Connect again (but keep same channel)
	// In a real robust system, we'd handle channel continuity better.
	log.Println("Reconnecting...")
	_, err := p.Connect(p.pairs)
	return err
}

func (p *BinanceProvider) mapToCandle(b binanceKlineStream) Candle {
	// NOTE: In production, handle strconv errors. For speed, we assume Binance sends valid floats.
	// Importing "strconv" for float 	parsing
	return Candle{
		Symbol:   b.Symbol,
		Time:     time.UnixMilli(b.Kline.CloseTime), // Use CloseTime for the timestamp
		Open:     parseFloat(b.Kline.Open),
		High:     parseFloat(b.Kline.High),
		Low:      parseFloat(b.Kline.Low),
		Close:    parseFloat(b.Kline.Close),
		Volume:   parseFloat(b.Kline.Volume),
		IsClosed: b.Kline.IsClosed,
	}
}

// Helper to parse string to float64 silently
func parseFloat(s string) float64 {
	var f float64
	fmt.Sscanf(s, "%f", &f)
	return f
}
