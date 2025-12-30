package market

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"time"

	"github.com/gorilla/websocket"
)

const (
	KrakenWSURL   = "wss://ws.kraken.com/v2"
	KrakenRestURL = "https://api.kraken.com/0/public"
)

// KrakenProvider connects to Kraken's public WebSocket API.
// No API key required for public market data.
type KrakenProvider struct {
	conn     *websocket.Conn
	stopChan chan struct{}
}

func NewKrakenProvider() *KrakenProvider {
	return &KrakenProvider{
		stopChan: make(chan struct{}),
	}
}

// krakenTickerResponse represents the REST API ticker response
type krakenTickerResult struct {
	A []string `json:"a"` // Ask [price, wholeLotVolume, lotVolume]
	B []string `json:"b"` // Bid
	C []string `json:"c"` // Last trade closed [price, lotVolume]
	V []string `json:"v"` // Volume [today, last24h]
	P []string `json:"p"` // VWAP
	T []int    `json:"t"` // Number of trades
	L []string `json:"l"` // Low [today, last24h]
	H []string `json:"h"` // High [today, last24h]
	O string   `json:"o"` // Today's opening price
}

type krakenTickerAPIResponse struct {
	Error  []string                      `json:"error"`
	Result map[string]krakenTickerResult `json:"result"`
}

// Kraken uses XBT instead of BTC, and different pair formats
var krakenPairMap = map[string]string{
	"BTCUSDT":   "XBT/USDT",
	"ETHUSDT":   "ETH/USDT",
	"SOLUSDT":   "SOL/USDT",
	"XRPUSDT":   "XRP/USDT",
	"ADAUSDT":   "ADA/USDT",
	"DOGEUSDT":  "DOGE/USDT",
	"DOTUSDT":   "DOT/USDT",
	"LINKUSDT":  "LINK/USDT",
	"ATOMUSDT":  "ATOM/USDT",
	"LTCUSDT":   "LTC/USDT",
	"UNIUSDT":   "UNI/USDT",
	"AVAXUSDT":  "AVAX/USDT",
	"MATICUSDT": "MATIC/USDT",
}

// Reverse mapping
var krakenToSymbol = map[string]string{}

func init() {
	for symbol, krakenPair := range krakenPairMap {
		krakenToSymbol[krakenPair] = symbol
	}
}

// FetchTopPairs returns available Kraken pairs (simplified - returns our known pairs)
func (p *KrakenProvider) FetchTopPairs(limit int) ([]string, error) {
	// Simple connectivity check - hit Kraken's time endpoint
	resp, err := http.Get(KrakenRestURL + "/Time")
	if err != nil {
		return nil, fmt.Errorf("failed to connect to Kraken: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("Kraken API returned status %d", resp.StatusCode)
	}

	// Return our known pairs
	pairs := make([]string, 0, len(krakenPairMap))
	for symbol := range krakenPairMap {
		pairs = append(pairs, symbol)
		if len(pairs) >= limit {
			break
		}
	}

	return pairs, nil
}

// Connect establishes a WebSocket connection to Kraken
func (p *KrakenProvider) Connect(pairs []string) (<-chan Candle, error) {
	// Convert pairs to Kraken format
	krakenPairs := make([]string, 0, len(pairs))
	for _, pair := range pairs {
		if krakenPair, ok := krakenPairMap[pair]; ok {
			krakenPairs = append(krakenPairs, krakenPair)
		}
	}

	if len(krakenPairs) == 0 {
		return nil, fmt.Errorf("no valid Kraken pairs to subscribe")
	}

	log.Printf("Connecting to Kraken WebSocket: %s", KrakenWSURL)

	// Custom dialer with Origin header
	dialer := websocket.Dialer{
		HandshakeTimeout: 10 * time.Second,
	}
	
	headers := http.Header{}
	headers.Set("Origin", "https://kraken.com")
	
	conn, _, err := dialer.Dial(KrakenWSURL, headers)
	if err != nil {
		return nil, fmt.Errorf("failed to connect to Kraken: %w", err)
	}
	p.conn = conn

	// Subscribe to ticker channel
	subscribeMsg := map[string]interface{}{
		"method": "subscribe",
		"params": map[string]interface{}{
			"channel": "ticker",
			"symbol":  krakenPairs,
		},
	}

	if err := conn.WriteJSON(subscribeMsg); err != nil {
		conn.Close()
		return nil, fmt.Errorf("failed to subscribe to Kraken ticker: %w", err)
	}

	dataChan := make(chan Candle, 100)

	go func() {
		defer close(dataChan)
		defer conn.Close()

		lastPrices := make(map[string]float64)

		for {
			select {
			case <-p.stopChan:
				return
			default:
				_, message, err := conn.ReadMessage()
				if err != nil {
					log.Printf("Kraken WebSocket read error: %v", err)
					return
				}

				// Parse Kraken's response
				var response map[string]interface{}
				if err := json.Unmarshal(message, &response); err != nil {
					continue
				}

				// Check if it's a ticker update (channel: "ticker")
				channel, ok := response["channel"].(string)
				if !ok || channel != "ticker" {
					continue
				}

				// Get data array
				dataArr, ok := response["data"].([]interface{})
				if !ok || len(dataArr) == 0 {
					continue
				}

				for _, item := range dataArr {
					tickerData, ok := item.(map[string]interface{})
					if !ok {
						continue
					}

					// Extract symbol and last price
					krakenSymbol, _ := tickerData["symbol"].(string)
					symbol, ok := krakenToSymbol[krakenSymbol]
					if !ok {
						continue
					}

					last, _ := tickerData["last"].(float64)
					if last == 0 {
						continue
					}

					// Get OHLC data if available
					high, _ := tickerData["high"].(float64)
					low, _ := tickerData["low"].(float64)
					volume, _ := tickerData["volume"].(float64)

					lastPrice, exists := lastPrices[symbol]
					if !exists {
						lastPrice = last
					}

					candle := Candle{
						Symbol:   symbol,
						Time:     time.Now(),
						Open:     lastPrice,
						High:     max(high, last),
						Low:      min(low, last),
						Close:    last,
						Volume:   volume,
						IsClosed: true,
					}

					lastPrices[symbol] = last
					dataChan <- candle
				}
			}
		}
	}()

	log.Println("✅ Connected to Kraken WebSocket")
	return dataChan, nil
}
