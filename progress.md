# TradePulse Progress Tracking

- [ ] **Phase 1: Feature Modules Foundation**
    - [ ] **Market Module**: Define `Candle`, `MarketService` interface in `internal/market`
    - [ ] **Alerts Module**: Define `Alert`, `AlertService` interface in `internal/alerts`
    - [ ] **Event Bus**: Implement `internal/events` for module communication
- [ ] **Phase 2: Market Data Feature**
    - [ ] **Binance Integration**: Implement ingestion in `internal/market/provider_binance.go`
    - [ ] **WebSocket Handler**: Create `internal/market/handler.go` for frontend streaming
- [ ] **Phase 3: Alerts Feature**
    - [ ] **Alerts CRUD**: Implement `Repository` and `Handler` in `internal/alerts`
    - [ ] **Processing Engine**: Implement rule evaluation logic in `internal/alerts/processor.go`
    - [ ] **Wiring**: Connect Market events to Alert processor in `main.go`
- [ ] **Phase 4: "Supercharged" Frontend**
    - [ ] **Landing Page**: High-performance Hero + Live BG Chart
    - [ ] **Dashboard**: Protected Trading View
    - [ ] **WebSocket Service**: Handle anonymous vs authenticated streams
- [ ] **Phase 5: Production Readiness**
    - [ ] **Integration**: End-to-End Data Flow Verification
    - [ ] **Resilience**: Auto-reconnect & Error Handling
