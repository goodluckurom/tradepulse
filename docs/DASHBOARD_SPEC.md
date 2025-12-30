# TradePulse Dashboard - Feature Specification

> **Status**: Pending (Auth required first)

---

## Overview

The Dashboard is the authenticated user's main interface for trading, monitoring positions, and managing alerts.

---

## Layout Structure

```
┌─────────────────────────────────────────────────────────────┐
│  Header (Logo, Search, Notifications, User Menu)            │
├────────┬────────────────────────────────────────────────────┤
│        │                                                    │
│  Side  │              Main Content Area                     │
│  bar   │   ┌──────────────────┬──────────────┐             │
│        │   │   Main Chart     │  Order Book  │             │
│  - Home│   │   (TradingView)  │              │             │
│  - Mkts│   │                  │              │             │
│  - Alrts│  ├──────────────────┴──────────────┤             │
│  - Stngs│  │  Positions / Orders / History   │             │
│        │   └─────────────────────────────────┘             │
└────────┴────────────────────────────────────────────────────┘
```

---

## Core Panels

### 1. Watchlist Panel
- User's favorite trading pairs
- Live price updates via WebSocket
- Sparkline mini-charts
- Quick actions: Add/Remove, View Chart

### 2. Main Chart
- Full TradingView-style candlestick chart
- Multiple timeframes (1m, 5m, 15m, 1H, 4H, 1D)
- Drawing tools (line, fib, text)
- Technical indicators overlay
- Crosshair with OHLC tooltip

### 3. Order Book
- Real-time bid/ask depth
- Depth visualization bars
- Spread indicator
- Click-to-fill price

### 4. Trade Panel
- Limit / Market / Stop order types
- Price input with +/- controls
- Size input with % buttons (25/50/75/100)
- Leverage selector
- Buy/Sell buttons with confirmation

### 5. Positions Panel
- Open positions with live PnL
- Entry price, Mark price, Liq. price
- TP/SL indicators
- Close position button

### 6. Alert Manager
- List of user's alerts
- Create new alert modal
- Edit/Delete actions
- Alert status (Active/Triggered)
- Sound/Push notification toggle

---

## Files to Create

```
tradepulse/src/
├── pages/
│   └── Dashboard.tsx
├── components/dashboard/
│   ├── Sidebar.tsx
│   ├── DashboardHeader.tsx
│   ├── Watchlist.tsx
│   ├── MainChart.tsx
│   ├── OrderBook.tsx
│   ├── TradePanel.tsx
│   ├── PositionsPanel.tsx
│   ├── AlertManager.tsx
│   └── AlertModal.tsx
├── context/
│   └── AuthContext.tsx
├── hooks/
│   ├── useAlerts.ts
│   ├── usePositions.ts
│   └── useWatchlist.ts
└── services/
    └── api.ts (authenticated API calls)
```

---

## API Endpoints Required

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/user` | Get current user |
| GET | `/api/alerts` | List user's alerts |
| POST | `/api/alerts` | Create new alert |
| PUT | `/api/alerts/:id` | Update alert |
| DELETE | `/api/alerts/:id` | Delete alert |
| GET | `/api/watchlist` | Get user's watchlist |
| POST | `/api/watchlist` | Add pair to watchlist |

---

## Prerequisites

- [ ] **Authentication system** (Login/Register)
- [ ] **AuthContext** for frontend state
- [ ] **Protected routes** with JWT validation
- [ ] **User model** in database

---

## Notes

- Reuse Hero terminal components where possible
- WebSocket already handles multi-symbol streaming
- Alert backend already exists, needs frontend integration
