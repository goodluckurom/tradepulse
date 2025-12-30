import React, { useState } from 'react';
import { motion } from 'framer-motion';

type OrderType = 'limit' | 'market' | 'stop';
type OrderSide = 'buy' | 'sell';

interface TradePanelProps {
  symbol: string;
  currentPrice: number;
  onPriceSet?: (price: number) => void;
}

const TradePanel: React.FC<TradePanelProps> = ({ symbol, currentPrice }) => {
  const [orderType, setOrderType] = useState<OrderType>('limit');
  const [side, setSide] = useState<OrderSide>('buy');
  const [price, setPrice] = useState(currentPrice.toString());
  const [size, setSize] = useState('0.00');
  const [leverage, setLeverage] = useState(10);

  // Update price when currentPrice changes
  React.useEffect(() => {
    if (orderType !== 'market') {
      setPrice(currentPrice.toFixed(2));
    }
  }, [currentPrice, orderType]);

  const sizePercentages = [25, 50, 75, 100];

  const handleSizePercent = (percent: number) => {
    // Mock calculation - would use actual balance in real app
    const mockBalance = 10000;
    const maxSize = mockBalance / currentPrice;
    setSize((maxSize * (percent / 100)).toFixed(4));
  };

  const total = parseFloat(price || '0') * parseFloat(size || '0');

  return (
    <div className="h-full flex flex-col bg-[#0b1221]/60 rounded-xl border border-white/5 overflow-hidden">
      {/* Header */}
      <div className="p-3 border-b border-white/5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Place Order</h3>
          <div className="flex items-center gap-1.5 bg-cyan-500/10 px-2 py-0.5 rounded">
            <span className="text-[10px] font-bold text-cyan-400">{leverage}x</span>
          </div>
        </div>
      </div>

      {/* Order Type Tabs */}
      <div className="grid grid-cols-3 gap-1 p-3 border-b border-white/5">
        {(['limit', 'market', 'stop'] as OrderType[]).map((type) => (
          <button
            key={type}
            onClick={() => setOrderType(type)}
            className={`py-1.5 text-[11px] font-medium rounded transition-all capitalize ${
              orderType === type
                ? 'bg-white/10 text-white'
                : 'text-slate-500 hover:text-white'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      {/* Form */}
      <div className="flex-1 p-3 space-y-3 overflow-y-auto">
        {/* Price Input (not for market orders) */}
        {orderType !== 'market' && (
          <div className="space-y-1.5">
            <label className="text-[10px] text-slate-500 uppercase tracking-wide">Price (USDT)</label>
            <div className="flex items-center bg-[#050911] border border-white/10 rounded-lg overflow-hidden">
              <button
                onClick={() => setPrice((parseFloat(price) - 1).toFixed(2))}
                className="px-3 py-2 text-slate-400 hover:text-white hover:bg-white/5"
              >
                −
              </button>
              <input
                type="text"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="flex-1 bg-transparent text-center text-white font-mono text-sm focus:outline-none"
              />
              <button
                onClick={() => setPrice((parseFloat(price) + 1).toFixed(2))}
                className="px-3 py-2 text-slate-400 hover:text-white hover:bg-white/5"
              >
                +
              </button>
            </div>
          </div>
        )}

        {/* Size Input */}
        <div className="space-y-1.5">
          <label className="text-[10px] text-slate-500 uppercase tracking-wide">Size (BTC)</label>
          <input
            type="text"
            value={size}
            onChange={(e) => setSize(e.target.value)}
            className="w-full bg-[#050911] border border-white/10 rounded-lg px-4 py-2 text-white font-mono text-sm focus:outline-none focus:border-cyan-500/50"
          />
          {/* Percentage buttons */}
          <div className="grid grid-cols-4 gap-1">
            {sizePercentages.map((pct) => (
              <button
                key={pct}
                onClick={() => handleSizePercent(pct)}
                className="py-1 text-[10px] text-slate-400 bg-white/5 hover:bg-white/10 rounded transition-colors"
              >
                {pct}%
              </button>
            ))}
          </div>
        </div>

        {/* Total */}
        <div className="flex items-center justify-between py-2 border-t border-white/5">
          <span className="text-xs text-slate-500">Total</span>
          <span className="text-sm font-mono text-white">
            ${total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT
          </span>
        </div>

        {/* Available Balance */}
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-500">Available</span>
          <span className="text-slate-300 font-mono">10,000.00 USDT</span>
        </div>
      </div>

      {/* Buy/Sell Buttons */}
      <div className="p-3 border-t border-white/5 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setSide('buy')}
            className={`py-3 rounded-lg font-bold text-sm transition-all ${
              side === 'buy'
                ? 'bg-gradient-to-r from-green-500 to-emerald-400 text-white shadow-lg shadow-green-500/25'
                : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
            }`}
          >
            Buy / Long
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setSide('sell')}
            className={`py-3 rounded-lg font-bold text-sm transition-all ${
              side === 'sell'
                ? 'bg-gradient-to-r from-red-500 to-rose-400 text-white shadow-lg shadow-red-500/25'
                : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
            }`}
          >
            Sell / Short
          </motion.button>
        </div>

        {/* Place Order Button */}
        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className={`w-full py-3 rounded-lg font-bold text-sm ${
            side === 'buy'
              ? 'bg-gradient-to-r from-green-500 to-emerald-400 text-white shadow-lg shadow-green-500/25'
              : 'bg-gradient-to-r from-red-500 to-rose-400 text-white shadow-lg shadow-red-500/25'
          }`}
        >
          {side === 'buy' ? 'Long' : 'Short'} {symbol.replace('USDT', '')}
        </motion.button>
      </div>
    </div>
  );
};

export default TradePanel;
