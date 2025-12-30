package market

import (
	"encoding/json"
	"net/http"
	"sync"
	"time"

	"trade-plus/internal/events"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true // Allow all origins for dev
	},
}

// MarketHandler handles WebSocket connections from the frontend.
type MarketHandler struct {
	service  MarketService
	eventBus events.EventBus
	
	// Connected clients
	clients map[*websocket.Conn]bool
	mu      sync.Mutex
}

func NewMarketHandler(service MarketService, bus events.EventBus) *MarketHandler {
	h := &MarketHandler{
		service:  service,
		eventBus: bus,
		clients:  make(map[*websocket.Conn]bool),
	}

	// Subscribe to market updates to broadcast to frontend
	bus.Subscribe(events.TopicMarketUpdate, h.broadcastToClients)
	
	return h
}

// HandleWebSocket upgrades the HTTP connection to a WebSocket.
func (h *MarketHandler) HandleWebSocket(c *gin.Context) {
	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		return
	}

	h.registerClient(conn)

	// Keep connection alive and handle disconnects
	go func() {
		defer h.unregisterClient(conn)
		for {
			// Read loop to detect disconnects (we don't expect messages from client yet)
			if _, _, err := conn.ReadMessage(); err != nil {
				break
			}
		}
	}()
}

func (h *MarketHandler) registerClient(conn *websocket.Conn) {
	h.mu.Lock()
	defer h.mu.Unlock()
	h.clients[conn] = true
}

func (h *MarketHandler) unregisterClient(conn *websocket.Conn) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if _, ok := h.clients[conn]; ok {
		delete(h.clients, conn)
		conn.Close()
	}
}

// broadcastToClients is called by the EventBus when a new candle arrives.
func (h *MarketHandler) broadcastToClients(data interface{}) {
	candle, ok := data.(Candle)
	if !ok {
		return
	}

	msg, _ := json.Marshal(candle)

	h.mu.Lock()
	defer h.mu.Unlock()

	for client := range h.clients {
		// Set write deadline to prevent slow clients from blocking
		client.SetWriteDeadline(time.Now().Add(10 * time.Second))
		err := client.WriteMessage(websocket.TextMessage, msg)
		if err != nil {
			client.Close()
			delete(h.clients, client)
		}
	}
}
