import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import OrderBook from './OrderBook';
import RecentTrades from './RecentTrades';

type RightPanelTab = 'orderbook' | 'trades';

interface RightPanelProps {
  symbol: string;
  currentPrice: number;
  onTradeClick: () => void;
}

const RightPanel: React.FC<RightPanelProps> = ({ symbol, currentPrice, onTradeClick }) => {
  const [activeTab, setActiveTab] = useState<RightPanelTab>('orderbook');

  return (
    <div className="h-full flex flex-col bg-[#0b1221]/60 rounded-xl border border-white/5 overflow-hidden">
      {/* Tabs */}
      <div className="flex items-center border-b border-white/5">
        <button
          onClick={() => setActiveTab('orderbook')}
          className={`flex-1 py-2.5 text-xs font-medium transition-all relative ${
            activeTab === 'orderbook' ? 'text-white' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          Order Book
          {activeTab === 'orderbook' && (
            <motion.div layoutId="rightPanelTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-400" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('trades')}
          className={`flex-1 py-2.5 text-xs font-medium transition-all relative ${
            activeTab === 'trades' ? 'text-white' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          Trades
          {activeTab === 'trades' && (
            <motion.div layoutId="rightPanelTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-400" />
          )}
        </button>
      </div>

      {/* Current Price */}
      <div className="px-3 py-2 border-b border-white/5 bg-[#050911]/50">
        <div className="text-center">
          <span className="text-xs text-slate-500">{symbol}</span>
          <div className="text-lg font-bold font-mono text-white">
            ${currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          {activeTab === 'orderbook' ? (
            <motion.div
              key="orderbook"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="h-full"
            >
              <OrderBookCompact symbol={symbol} currentPrice={currentPrice} />
            </motion.div>
          ) : (
            <motion.div
              key="trades"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="h-full"
            >
              <TradesCompact symbol={symbol} currentPrice={currentPrice} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Trade Button */}
      <div className="p-3 border-t border-white/5">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onTradeClick}
          className="w-full py-3 bg-gradient-to-r from-cyan-500 to-cyan-400 text-[#050911] font-bold rounded-lg shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Trade {symbol.replace('USDT', '')}
        </motion.button>
      </div>
    </div>
  );
};

// Compact Order Book (no header, just data)
const OrderBookCompact: React.FC<{ symbol: string; currentPrice: number }> = ({ currentPrice }) => {
  const [asks, setAsks] = useState(() => generateOrders(currentPrice, true, 8));
  const [bids, setBids] = useState(() => generateOrders(currentPrice, false, 8));

  // Update periodically
  React.useEffect(() => {
    const interval = setInterval(() => {
      setAsks(prev => prev.map(entry => ({
        ...entry,
        size: Math.max(0.01, entry.size + (Math.random() - 0.5) * 0.1)
      })));
      setBids(prev => prev.map(entry => ({
        ...entry,
        size: Math.max(0.01, entry.size + (Math.random() - 0.5) * 0.1)
      })));
    }, 800);
    return () => clearInterval(interval);
  }, []);

  const maxTotal = Math.max(...asks.map(a => a.total), ...bids.map(b => b.total));

  return (
    <div className="h-full flex flex-col text-[11px]">
      {/* Header */}
      <div className="grid grid-cols-3 gap-1 px-2 py-1.5 text-slate-500 border-b border-white/5">
        <span>Price</span>
        <span className="text-right">Size</span>
        <span className="text-right">Total</span>
      </div>
      
      {/* Asks */}
      <div className="flex-1 overflow-hidden flex flex-col justify-end">
        {asks.slice().reverse().map((entry, i) => (
          <div key={`ask-${i}`} className="relative grid grid-cols-3 gap-1 px-2 py-0.5">
            <div className="absolute right-0 top-0 bottom-0 bg-red-500/10" style={{ width: `${(entry.total / maxTotal) * 100}%` }} />
            <span className="text-red-400 font-mono relative z-10">{entry.price.toFixed(2)}</span>
            <span className="text-slate-300 font-mono text-right relative z-10">{entry.size.toFixed(4)}</span>
            <span className="text-slate-500 font-mono text-right relative z-10">{entry.total.toFixed(3)}</span>
          </div>
        ))}
      </div>

      {/* Spread */}
      <div className="py-1.5 px-2 bg-white/5 text-center border-y border-white/5">
        <span className="text-white font-mono font-bold">${currentPrice.toFixed(2)}</span>
      </div>

      {/* Bids */}
      <div className="flex-1 overflow-hidden">
        {bids.map((entry, i) => (
          <div key={`bid-${i}`} className="relative grid grid-cols-3 gap-1 px-2 py-0.5">
            <div className="absolute right-0 top-0 bottom-0 bg-green-500/10" style={{ width: `${(entry.total / maxTotal) * 100}%` }} />
            <span className="text-green-400 font-mono relative z-10">{entry.price.toFixed(2)}</span>
            <span className="text-slate-300 font-mono text-right relative z-10">{entry.size.toFixed(4)}</span>
            <span className="text-slate-500 font-mono text-right relative z-10">{entry.total.toFixed(3)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// Compact Recent Trades
const TradesCompact: React.FC<{ symbol: string; currentPrice: number }> = ({ currentPrice }) => {
  const [trades, setTrades] = useState(() => 
    Array.from({ length: 20 }, (_, i) => ({
      id: `trade-${i}`,
      price: currentPrice + (Math.random() - 0.5) * 10,
      amount: Math.random() * 0.5 + 0.01,
      time: new Date(Date.now() - i * 2000),
      isBuy: Math.random() > 0.5,
    }))
  );

  // Simulate new trades
  React.useEffect(() => {
    const interval = setInterval(() => {
      setTrades(prev => [{
        id: Date.now().toString(),
        price: currentPrice + (Math.random() - 0.5) * 5,
        amount: Math.random() * 0.3 + 0.01,
        time: new Date(),
        isBuy: Math.random() > 0.5,
      }, ...prev.slice(0, 19)]);
    }, 1500);
    return () => clearInterval(interval);
  }, [currentPrice]);

  return (
    <div className="h-full flex flex-col text-[11px]">
      {/* Header */}
      <div className="grid grid-cols-3 gap-1 px-2 py-1.5 text-slate-500 border-b border-white/5">
        <span>Price</span>
        <span className="text-right">Amount</span>
        <span className="text-right">Time</span>
      </div>
      
      {/* Trades */}
      <div className="flex-1 overflow-y-auto">
        {trades.map((trade) => (
          <div key={trade.id} className="grid grid-cols-3 gap-1 px-2 py-0.5 hover:bg-white/5">
            <span className={`font-mono ${trade.isBuy ? 'text-green-400' : 'text-red-400'}`}>
              {trade.price.toFixed(2)}
            </span>
            <span className="text-slate-300 font-mono text-right">{trade.amount.toFixed(4)}</span>
            <span className="text-slate-500 text-right">
              {trade.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

// Helper function
function generateOrders(basePrice: number, isAsk: boolean, count: number) {
  let total = 0;
  return Array.from({ length: count }, (_, i) => {
    const spread = isAsk ? 0.5 + i * 1.2 : -(0.5 + i * 1.2);
    const price = basePrice + spread;
    const size = Math.random() * 1.5 + 0.1;
    total += size;
    return { price, size, total };
  });
}

export default RightPanel;
