package events

import (
	"sync"
)

// EventType is a string identifier for different kinds of system events.
// Using constants prevents typos in topic names.
type EventType string

const (
	TopicMarketUpdate EventType = "market.update" // Payload: market.Candle
	TopicAlertTriggered EventType = "alert.triggered" // Payload: alerts.Alert
)

// EventBus defines the interface for our pub/sub system.
type EventBus interface {
	Publish(topic EventType, data interface{})
	Subscribe(topic EventType, handler func(data interface{}))
}

// MemoryEventBus is a simple in-memory implementation of EventBus.
// It uses a map of topics to handlers and a mutex for thread safety.
type MemoryEventBus struct {
	handlers map[EventType][]func(interface{})
	lock     sync.RWMutex
}

func NewMemoryEventBus() *MemoryEventBus {
	return &MemoryEventBus{
		handlers: make(map[EventType][]func(interface{})),
	}
}

// Publish broadcasts an event to all subscribers of the topic.
// Note: This implementation is synchronous for simplicity. 
// For high throughput, we might want to make this async (goroutines).
func (b *MemoryEventBus) Publish(topic EventType, data interface{}) {
	b.lock.RLock()
	defer b.lock.RUnlock()

	if funcs, found := b.handlers[topic]; found {
		for _, f := range funcs {
			// Run each handler in a separate goroutine to prevent blocking the publisher
			go f(data)
		}
	}
}

// Subscribe adds a handler function to a topic.
func (b *MemoryEventBus) Subscribe(topic EventType, handler func(interface{})) {
	b.lock.Lock()
	defer b.lock.Unlock()

	b.handlers[topic] = append(b.handlers[topic], handler)
}
