package market

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strings"
	"time"

	"github.com/gorilla/websocket"
)

const (
	CoinCapWSURL   = "wss://ws.coincap.io/prices?assets="
	CoinCapRestURL = "https://api.coincap.io/v2/assets"
)

// CoinCapProvider connects to CoinCap's free WebSocket API.
// No API key required. Simple price streaming.
type CoinCapProvider struct {
	conn     *websocket.Conn
	stopChan chan struct{}
}

func NewCoinCapProvider() *CoinCapProvider {
	return &CoinCapProvider{
		stopChan: make(chan struct{}),
	}
}

// coinCapAsset represents the REST API response structure
type coinCapAsset struct {
	ID       string `json:"id"`
	Symbol   string `json:"symbol"`
	PriceUsd string `json:"priceUsd"`
}

type coinCapAssetsResponse struct {
	Data []coinCapAsset `json:"data"`
}

// symbolToCoinCapID maps trading symbols to CoinCap asset IDs
var symbolToCoinCapID = map[string]string{
	"BTCUSDT":   "bitcoin",
	"ETHUSDT":   "ethereum",
	"SOLUSDT":   "solana",
	"BNBUSDT":   "binance-coin",
	"XRPUSDT":   "xrp",
	"ADAUSDT":   "cardano",
	"DOGEUSDT":  "dogecoin",
	"AVAXUSDT":  "avalanche",
	"DOTUSDT":   "polkadot",
	"MATICUSDT": "polygon",
	"LINKUSDT":  "chainlink",
	"ATOMUSDT":  "cosmos",
	"LTCUSDT":   "litecoin",
	"UNIUSDT":   "uniswap",
	"SHIBUSDT":  "shiba-inu",
}

// coinCapIDToSymbol is the reverse mapping
var coinCapIDToSymbol = map[string]string{}

func init() {
	// Build reverse mapping
	for symbol, id := range symbolToCoinCapID {
		coinCapIDToSymbol[id] = symbol
	}
}

// FetchTopPairs returns the top trading pairs by market cap from CoinCap
func (p *CoinCapProvider) FetchTopPairs(limit int) ([]string, error) {
	resp, err := http.Get(fmt.Sprintf("%s?limit=%d", CoinCapRestURL, limit))
	if err != nil {
		return nil, fmt.Errorf("failed to fetch CoinCap assets: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("CoinCap API returned status %d", resp.StatusCode)
	}

	var result coinCapAssetsResponse
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, fmt.Errorf("failed to decode CoinCap response: %w", err)
	}

	// Convert to our trading pair format (add USDT suffix)
	pairs := make([]string, 0, len(result.Data))
	for _, asset := range result.Data {
		symbol := strings.ToUpper(asset.Symbol) + "USDT"
		pairs = append(pairs, symbol)
		
		// Update our mappings dynamically
		if _, exists := symbolToCoinCapID[symbol]; !exists {
			symbolToCoinCapID[symbol] = asset.ID
			coinCapIDToSymbol[asset.ID] = symbol
		}
	}

	return pairs, nil
}

// Connect establishes a WebSocket connection to CoinCap
func (p *CoinCapProvider) Connect(pairs []string) (<-chan Candle, error) {
	// Convert pairs to CoinCap asset IDs
	assetIDs := make([]string, 0, len(pairs))
	for _, pair := range pairs {
		if id, ok := symbolToCoinCapID[pair]; ok {
			assetIDs = append(assetIDs, id)
		}
	}

	if len(assetIDs) == 0 {
		return nil, fmt.Errorf("no valid assets to subscribe")
	}

	// Build WebSocket URL with assets parameter
	url := CoinCapWSURL + strings.Join(assetIDs, ",")
	log.Printf("Connecting to CoinCap WebSocket: %s", url)

	// Custom dialer with Origin header (required by some WebSocket servers)
	dialer := websocket.Dialer{
		HandshakeTimeout: 10 * time.Second,
	}
	
	headers := http.Header{}
	headers.Set("Origin", "https://coincap.io")
	
	conn, _, err := dialer.Dial(url, headers)
	if err != nil {
		return nil, fmt.Errorf("failed to connect to CoinCap: %w", err)
	}
	p.conn = conn

	dataChan := make(chan Candle, 100)

	go func() {
		defer close(dataChan)
		defer conn.Close()

		// Track last prices for OHLC calculation
		lastPrices := make(map[string]float64)

		for {
			select {
			case <-p.stopChan:
				return
			default:
				// Read message
				_, message, err := conn.ReadMessage()
				if err != nil {
					log.Printf("CoinCap WebSocket read error: %v", err)
					return
				}

				// CoinCap sends: {"bitcoin":"42150.23","ethereum":"2205.50"...}
				var prices map[string]string
				if err := json.Unmarshal(message, &prices); err != nil {
					log.Printf("Failed to parse CoinCap message: %v", err)
					continue
				}

				// Convert to Candle format
				for assetID, priceStr := range prices {
					symbol, ok := coinCapIDToSymbol[assetID]
					if !ok {
						continue
					}

					var price float64
					fmt.Sscanf(priceStr, "%f", &price)

					// Get last price for OHLC calculation
					lastPrice, exists := lastPrices[symbol]
					if !exists {
						lastPrice = price
					}

					candle := Candle{
						Symbol:   symbol,
						Time:     time.Now(),
						Open:     lastPrice,
						High:     max(price, lastPrice),
						Low:      min(price, lastPrice),
						Close:    price,
						Volume:   0, // CoinCap doesn't provide volume in WS
						IsClosed: true,
					}

					lastPrices[symbol] = price
					dataChan <- candle
				}
			}
		}
	}()

	log.Println("✅ Connected to CoinCap WebSocket")
	return dataChan, nil
}

func max(a, b float64) float64 {
	if a > b {
		return a
	}
	return b
}

func min(a, b float64) float64 {
	if a < b {
		return a
	}
	return b
}
