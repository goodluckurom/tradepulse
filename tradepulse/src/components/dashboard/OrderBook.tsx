import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface OrderBookEntry {
  price: number;
  size: number;
  total: number;
}

interface OrderBookProps {
  symbol: string;
  currentPrice: number;
  onPriceClick?: (price: number) => void;
}

const OrderBook: React.FC<OrderBookProps> = ({ symbol, currentPrice, onPriceClick }) => {
  const [asks, setAsks] = useState<OrderBookEntry[]>([]);
  const [bids, setBids] = useState<OrderBookEntry[]>([]);

  // Generate mock order book data based on current price
  useEffect(() => {
    if (!currentPrice) return;

    const generateOrders = (basePrice: number, isAsk: boolean, count: number): OrderBookEntry[] => {
      let total = 0;
      return Array.from({ length: count }, (_, i) => {
        const spread = isAsk ? 0.5 + i * 1.5 : -(0.5 + i * 1.5);
        const price = basePrice + spread;
        const size = Math.random() * 2;
        total += size;
        return { price, size, total };
      });
    };

    setAsks(generateOrders(currentPrice, true, 10).reverse());
    setBids(generateOrders(currentPrice, false, 10));
  }, [currentPrice]);

  // Update periodically for animation effect
  useEffect(() => {
    const interval = setInterval(() => {
      if (!currentPrice) return;
      
      setAsks(prev => prev.map(entry => ({
        ...entry,
        size: Math.max(0.01, entry.size + (Math.random() - 0.5) * 0.2)
      })));
      setBids(prev => prev.map(entry => ({
        ...entry,
        size: Math.max(0.01, entry.size + (Math.random() - 0.5) * 0.2)
      })));
    }, 500);

    return () => clearInterval(interval);
  }, [currentPrice]);

  const maxTotal = Math.max(
    ...asks.map(a => a.total),
    ...bids.map(b => b.total)
  );

  const spread = asks.length && bids.length 
    ? (asks[asks.length - 1].price - bids[0].price).toFixed(2)
    : '0.00';

  return (
    <div className="h-full flex flex-col bg-[#0b1221]/60 rounded-xl border border-white/5 overflow-hidden">
      {/* Header */}
      <div className="p-3 border-b border-white/5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Order Book</h3>
          <span className="text-[10px] text-slate-500">{symbol}</span>
        </div>
      </div>

      {/* Column Headers */}
      <div className="grid grid-cols-3 gap-2 px-3 py-2 text-[10px] text-slate-500 border-b border-white/5">
        <span>Price (USDT)</span>
        <span className="text-right">Size (BTC)</span>
        <span className="text-right">Total</span>
      </div>

      {/* Asks (Sell orders) */}
      <div className="flex-1 overflow-hidden">
        <div className="h-1/2 overflow-y-auto flex flex-col justify-end">
          {asks.map((entry, i) => (
            <motion.div
              key={`ask-${i}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="relative grid grid-cols-3 gap-2 px-3 py-1 text-[11px] cursor-pointer hover:bg-white/5"
              onClick={() => onPriceClick?.(entry.price)}
            >
              {/* Depth bar */}
              <div
                className="absolute right-0 top-0 bottom-0 bg-red-500/10"
                style={{ width: `${(entry.total / maxTotal) * 100}%` }}
              />
              <span className="text-red-400 font-mono relative z-10">
                {entry.price.toFixed(2)}
              </span>
              <span className="text-slate-300 font-mono text-right relative z-10">
                {entry.size.toFixed(4)}
              </span>
              <span className="text-slate-500 font-mono text-right relative z-10">
                {entry.total.toFixed(3)}
              </span>
            </motion.div>
          ))}
        </div>

        {/* Spread Indicator */}
        <div className="py-2 px-3 bg-white/5 border-y border-white/5 flex items-center justify-center gap-2">
          <span className="text-lg font-bold text-white font-mono">
            {currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
          <span className="text-[10px] text-slate-500">
            Spread: <span className="text-cyan-400">${spread}</span>
          </span>
        </div>

        {/* Bids (Buy orders) */}
        <div className="h-1/2 overflow-y-auto">
          {bids.map((entry, i) => (
            <motion.div
              key={`bid-${i}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="relative grid grid-cols-3 gap-2 px-3 py-1 text-[11px] cursor-pointer hover:bg-white/5"
              onClick={() => onPriceClick?.(entry.price)}
            >
              {/* Depth bar */}
              <div
                className="absolute right-0 top-0 bottom-0 bg-green-500/10"
                style={{ width: `${(entry.total / maxTotal) * 100}%` }}
              />
              <span className="text-green-400 font-mono relative z-10">
                {entry.price.toFixed(2)}
              </span>
              <span className="text-slate-300 font-mono text-right relative z-10">
                {entry.size.toFixed(4)}
              </span>
              <span className="text-slate-500 font-mono text-right relative z-10">
                {entry.total.toFixed(3)}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default OrderBook;
