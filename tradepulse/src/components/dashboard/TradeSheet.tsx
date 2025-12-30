import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

type OrderType = 'limit' | 'market' | 'stop';
type OrderSide = 'buy' | 'sell';

interface TradeSheetProps {
  isOpen: boolean;
  onClose: () => void;
  symbol: string;
  currentPrice: number;
}

const TradeSheet: React.FC<TradeSheetProps> = ({ isOpen, onClose, symbol, currentPrice }) => {
  const [orderType, setOrderType] = useState<OrderType>('limit');
  const [side, setSide] = useState<OrderSide>('buy');
  const [price, setPrice] = useState(currentPrice.toFixed(2));
  const [size, setSize] = useState('0.00');
  const [leverage] = useState(10);

  // Update price when currentPrice changes
  React.useEffect(() => {
    if (orderType !== 'market') {
      setPrice(currentPrice.toFixed(2));
    }
  }, [currentPrice, orderType]);

  const sizePercentages = [25, 50, 75, 100];
  const handleSizePercent = (percent: number) => {
    const mockBalance = 10000;
    const maxSize = mockBalance / currentPrice;
    setSize((maxSize * (percent / 100)).toFixed(4));
  };

  const total = parseFloat(price || '0') * parseFloat(size || '0');

  const handleSubmit = () => {
    console.log('Order submitted:', { symbol, orderType, side, price, size, total });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          />
          
          {/* Sheet */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-80 bg-[#0b1221] border-l border-white/10 shadow-2xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/5">
              <div>
                <h2 className="text-lg font-bold text-white">Place Order</h2>
                <div className="text-xs text-slate-500">{symbol}</div>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Buy/Sell Toggle */}
            <div className="p-4 border-b border-white/5">
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#050911] rounded-lg">
                <button
                  onClick={() => setSide('buy')}
                  className={`py-2.5 rounded-md font-bold text-sm transition-all ${
                    side === 'buy'
                      ? 'bg-green-500 text-white shadow-lg shadow-green-500/25'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Buy / Long
                </button>
                <button
                  onClick={() => setSide('sell')}
                  className={`py-2.5 rounded-md font-bold text-sm transition-all ${
                    side === 'sell'
                      ? 'bg-red-500 text-white shadow-lg shadow-red-500/25'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sell / Short
                </button>
              </div>
            </div>

            {/* Order Type Tabs */}
            <div className="px-4 py-3 border-b border-white/5">
              <div className="flex gap-1">
                {(['limit', 'market', 'stop'] as OrderType[]).map((type) => (
                  <button
                    key={type}
                    onClick={() => setOrderType(type)}
                    className={`flex-1 py-1.5 text-xs font-medium rounded transition-all capitalize ${
                      orderType === type
                        ? 'bg-white/10 text-white'
                        : 'text-slate-500 hover:text-white'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Form */}
            <div className="flex-1 p-4 space-y-4 overflow-y-auto">
              {/* Leverage */}
              <div className="flex items-center justify-between py-2 px-3 bg-[#050911] rounded-lg">
                <span className="text-xs text-slate-500">Leverage</span>
                <span className="text-sm font-bold text-cyan-400">{leverage}x</span>
              </div>

              {/* Price Input */}
              {orderType !== 'market' && (
                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-500 uppercase tracking-wide">Price (USDT)</label>
                  <div className="flex items-center bg-[#050911] border border-white/10 rounded-lg overflow-hidden">
                    <button
                      onClick={() => setPrice((parseFloat(price) - 1).toFixed(2))}
                      className="px-3 py-2.5 text-slate-400 hover:text-white hover:bg-white/5"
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
                      className="px-3 py-2.5 text-slate-400 hover:text-white hover:bg-white/5"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              {/* Size Input */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 uppercase tracking-wide">Size ({symbol.replace('USDT', '')})</label>
                <input
                  type="text"
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  className="w-full bg-[#050911] border border-white/10 rounded-lg px-4 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-cyan-500/50"
                />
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
              <div className="flex items-center justify-between py-3 border-t border-white/5">
                <span className="text-xs text-slate-500">Total</span>
                <span className="text-sm font-mono font-bold text-white">
                  ${total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT
                </span>
              </div>

              {/* Available */}
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Available</span>
                <span className="text-slate-300 font-mono">10,000.00 USDT</span>
              </div>
            </div>

            {/* Submit Button */}
            <div className="p-4 border-t border-white/5">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSubmit}
                className={`w-full py-3.5 rounded-lg font-bold text-sm shadow-lg ${
                  side === 'buy'
                    ? 'bg-gradient-to-r from-green-500 to-emerald-400 text-white shadow-green-500/25'
                    : 'bg-gradient-to-r from-red-500 to-rose-400 text-white shadow-red-500/25'
                }`}
              >
                {side === 'buy' ? 'Long' : 'Short'} {symbol.replace('USDT', '')}
              </motion.button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default TradeSheet;
