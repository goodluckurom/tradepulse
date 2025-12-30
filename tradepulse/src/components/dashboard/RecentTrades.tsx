import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { wsService, type Candle } from '../../services/websocket';

interface Trade {
  id: string;
  price: number;
  amount: number;
  time: Date;
  isBuy: boolean;
}

interface RecentTradesProps {
  symbol: string;
  currentPrice: number;
}

const RecentTrades: React.FC<RecentTradesProps> = ({ symbol, currentPrice }) => {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [lastPrice, setLastPrice] = useState(currentPrice);
  const containerRef = useRef<HTMLDivElement>(null);

  // Generate trades from price movements
  useEffect(() => {
    const unsubscribe = wsService.subscribe((candle: Candle) => {
      if (candle.symbol !== symbol) return;

      // Generate a trade based on the candle
      const isBuy = candle.close > lastPrice;
      const newTrade: Trade = {
        id: Date.now().toString(),
        price: candle.close,
        amount: Math.random() * 2 + 0.01,
        time: new Date(),
        isBuy,
      };

      setTrades(prev => {
        const updated = [newTrade, ...prev];
        return updated.slice(0, 50); // Keep last 50 trades
      });

      setLastPrice(candle.close);
    });

    return () => unsubscribe();
  }, [symbol, lastPrice]);

  // Initialize with some fake trades
  useEffect(() => {
    if (trades.length === 0) {
      const initialTrades: Trade[] = Array.from({ length: 15 }, (_, i) => ({
        id: `init-${i}`,
        price: currentPrice + (Math.random() - 0.5) * 20,
        amount: Math.random() * 2 + 0.01,
        time: new Date(Date.now() - i * 1000),
        isBuy: Math.random() > 0.5,
      }));
      setTrades(initialTrades);
    }
  }, [currentPrice, trades.length]);

  return (
    <div className="h-full flex flex-col bg-[#0b1221]/60 rounded-xl border border-white/5 overflow-hidden">
      {/* Header */}
      <div className="p-3 border-b border-white/5 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <svg className="w-4 h-4 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="23,6 13.5,15.5 8.5,10.5 1,18" />
            <polyline points="17,6 23,6 23,12" />
          </svg>
          Recent Trades
        </h3>
        <span className="text-[10px] text-slate-500">{symbol}</span>
      </div>

      {/* Column Headers */}
      <div className="grid grid-cols-3 gap-2 px-3 py-2 text-[10px] text-slate-500 border-b border-white/5">
        <span>Price (USDT)</span>
        <span className="text-right">Amount</span>
        <span className="text-right">Time</span>
      </div>

      {/* Trades List */}
      <div ref={containerRef} className="flex-1 overflow-y-auto">
        <AnimatePresence>
          {trades.map((trade) => (
            <motion.div
              key={trade.id}
              initial={{ opacity: 0, x: -20, backgroundColor: trade.isBuy ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)' }}
              animate={{ opacity: 1, x: 0, backgroundColor: 'transparent' }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-3 gap-2 px-3 py-1.5 text-[11px] hover:bg-white/5"
            >
              <span className={`font-mono ${trade.isBuy ? 'text-green-400' : 'text-red-400'}`}>
                {trade.price.toFixed(2)}
              </span>
              <span className="text-white font-mono text-right">
                {trade.amount.toFixed(4)}
              </span>
              <span className="text-slate-500 text-right">
                {trade.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default RecentTrades;
