type Candle = {
    symbol: string;
    time: string; // ISO string from backend
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    is_closed: boolean;
};

type Subscriber = (candle: Candle) => void;

class WebSocketService {
    private url: string = 'ws://localhost:3000/market/ws';
    private ws: WebSocket | null = null;
    private subscribers: Subscriber[] = [];
    private reconnectInterval: number = 3000;

    constructor() {
        this.connect();
    }

    private connect() {
        this.ws = new WebSocket(this.url);

        this.ws.onopen = () => {
            console.log('✅ Connected to TradePulse Stream');
        };

        this.ws.onmessage = (event) => {
            try {
                const candle: Candle = JSON.parse(event.data);
                this.notify(candle);
            } catch (err) {
                console.error('Failed to parse candle:', err);
            }
        };

        this.ws.onclose = () => {
            console.log('❌ Disconnected. Reconnecting in 3s...');
            setTimeout(() => this.connect(), this.reconnectInterval);
        };

        this.ws.onerror = (err) => {
            console.error('WebSocket Error:', err);
            this.ws?.close();
        };
    }

    public subscribe(callback: Subscriber) {
        this.subscribers.push(callback);
        return () => {
            this.subscribers = this.subscribers.filter(sub => sub !== callback);
        };
    }

    private notify(candle: Candle) {
        this.subscribers.forEach(sub => sub(candle));
    }
}

export const wsService = new WebSocketService();
export type { Candle };
