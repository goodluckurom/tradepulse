import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { wsService, type Candle } from '../../services/websocket';

const WATCHLIST_KEY = 'tradepulse_watchlist';

// All available trading pairs
const ALL_SYMBOLS = [
  { symbol: 'BTCUSDT', name: 'Bitcoin', icon: '₿' },
  { symbol: 'ETHUSDT', name: 'Ethereum', icon: 'Ξ' },
  { symbol: 'SOLUSDT', name: 'Solana', icon: 'S' },
  { symbol: 'BNBUSDT', name: 'BNB', icon: 'B' },
  { symbol: 'XRPUSDT', name: 'XRP', icon: 'X' },
  { symbol: 'ADAUSDT', name: 'Cardano', icon: 'A' },
  { symbol: 'DOGEUSDT', name: 'Dogecoin', icon: 'D' },
  { symbol: 'DOTUSDT', name: 'Polkadot', icon: 'P' },
  { symbol: 'MATICUSDT', name: 'Polygon', icon: 'M' },
  { symbol: 'AVAXUSDT', name: 'Avalanche', icon: 'A' },
  { symbol: 'LINKUSDT', name: 'Chainlink', icon: 'L' },
  { symbol: 'LTCUSDT', name: 'Litecoin', icon: 'Ł' },
  { symbol: 'UNIUSDT', name: 'Uniswap', icon: 'U' },
  { symbol: 'ATOMUSDT', name: 'Cosmos', icon: '⚛' },
  { symbol: 'NEARUSDT', name: 'NEAR', icon: 'N' },
  { symbol: 'ARBUSDT', name: 'Arbitrum', icon: 'A' },
  { symbol: 'OPUSDT', name: 'Optimism', icon: 'O' },
  { symbol: 'INJUSDT', name: 'Injective', icon: 'I' },
  { symbol: 'APTUSDT', name: 'Aptos', icon: 'A' },
  { symbol: 'SUIUSDT', name: 'Sui', icon: 'S' },
];

interface WatchlistItem {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  icon: string;
}

interface WatchlistProps {
  activeSymbol: string;
  onSymbolChange: (symbol: string) => void;
}

// Default watchlist symbols
const DEFAULT_WATCHLIST = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT'];

const Watchlist: React.FC<WatchlistProps> = ({ activeSymbol, onSymbolChange }) => {
  const [watchlistSymbols, setWatchlistSymbols] = useState<string[]>(() => {
    const stored = localStorage.getItem(WATCHLIST_KEY);
    return stored ? JSON.parse(stored) : DEFAULT_WATCHLIST;
  });
  const [prices, setPrices] = useState<Record<string, { price: number; change24h: number }>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [addModalSearch, setAddModalSearch] = useState('');

  // Persist watchlist to localStorage
  useEffect(() => {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlistSymbols));
  }, [watchlistSymbols]);

  // Subscribe to price updates
  useEffect(() => {
    const unsubscribe = wsService.subscribe((candle: Candle) => {
      setPrices(prev => ({
        ...prev,
        [candle.symbol]: {
          price: candle.close,
          change24h: prev[candle.symbol]?.change24h ?? (Math.random() - 0.5) * 10
        }
      }));
    });

    return () => unsubscribe();
  }, []);

  // Build watchlist items with prices
  const watchlistItems: WatchlistItem[] = watchlistSymbols.map(sym => {
    const symbolInfo = ALL_SYMBOLS.find(s => s.symbol === sym);
    return {
      symbol: sym,
      name: symbolInfo?.name || sym.replace('USDT', ''),
      icon: symbolInfo?.icon || sym.charAt(0),
      price: prices[sym]?.price || 0,
      change24h: prices[sym]?.change24h || 0,
    };
  });

  const filteredWatchlist = watchlistItems.filter(item =>
    item.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Add symbol to watchlist
  const addToWatchlist = (symbol: string) => {
    if (!watchlistSymbols.includes(symbol)) {
      setWatchlistSymbols(prev => [...prev, symbol]);
    }
    setShowAddModal(false);
    setAddModalSearch('');
  };

  // Remove symbol from watchlist
  const removeFromWatchlist = (symbol: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setWatchlistSymbols(prev => prev.filter(s => s !== symbol));
  };

  // Symbols available to add
  const availableToAdd = ALL_SYMBOLS.filter(
    s => !watchlistSymbols.includes(s.symbol) &&
    (s.symbol.toLowerCase().includes(addModalSearch.toLowerCase()) ||
     s.name.toLowerCase().includes(addModalSearch.toLowerCase()))
  );

  return (
    <>
      <div className="h-full flex flex-col bg-[#0b1221]/60 rounded-xl border border-white/5 overflow-hidden">
        {/* Header */}
        <div className="p-3 border-b border-white/5">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              Watchlist
              <span className="text-[10px] text-slate-500 font-normal">({watchlistSymbols.length})</span>
            </h3>
            <button 
              onClick={() => setShowAddModal(true)}
              className="p-1 text-slate-400 hover:text-cyan-400 hover:bg-cyan-400/10 rounded transition-all"
              title="Add symbol"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>
          </div>
          
          {/* Search */}
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/30"
          />
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {filteredWatchlist.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-slate-500">
              <span className="text-xs">No items in watchlist</span>
              <button 
                onClick={() => setShowAddModal(true)}
                className="mt-2 text-[10px] text-cyan-400 hover:underline"
              >
                + Add symbols
              </button>
            </div>
          ) : (
            filteredWatchlist.map((item, index) => (
              <motion.div
                key={item.symbol}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.03 }}
                onClick={() => onSymbolChange(item.symbol)}
                className={`group relative px-2 py-2 flex items-center gap-2 hover:bg-white/5 transition-all cursor-pointer border-l-2 ${
                  activeSymbol === item.symbol
                    ? 'bg-cyan-500/5 border-l-cyan-400'
                    : 'border-l-transparent'
                }`}
              >
                {/* Icon */}
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${
                  item.symbol === 'BTCUSDT' ? 'bg-orange-500/20 text-orange-400' :
                  item.symbol === 'ETHUSDT' ? 'bg-purple-500/20 text-purple-400' :
                  item.symbol === 'SOLUSDT' ? 'bg-green-500/20 text-green-400' :
                  'bg-slate-500/20 text-slate-400'
                }`}>
                  {item.icon}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-medium text-white truncate">{item.symbol.replace('USDT', '')}</div>
                  <div className="text-[9px] text-slate-500 truncate">{item.name}</div>
                </div>

                {/* Price */}
                <div className="text-right flex-shrink-0">
                  <div className="text-[11px] font-mono text-white">
                    ${item.price > 0 ? item.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'}
                  </div>
                  <div className={`text-[9px] font-mono ${item.change24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {item.change24h >= 0 ? '+' : ''}{item.change24h.toFixed(2)}%
                  </div>
                </div>

                {/* Remove button (hover) */}
                <button
                  onClick={(e) => removeFromWatchlist(item.symbol, e)}
                  className="absolute right-1 top-1 p-0.5 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded opacity-0 group-hover:opacity-100 transition-all"
                  title="Remove from watchlist"
                >
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Add Symbol Modal */}
      <AnimatePresence>
        {showAddModal && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            />
            
            {/* Modal */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 bg-[#0b1221] border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-white/5">
                <h3 className="text-sm font-semibold text-white">Add to Watchlist</h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-1 text-slate-400 hover:text-white hover:bg-white/5 rounded transition-colors"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>

              {/* Search */}
              <div className="p-3 border-b border-white/5">
                <input
                  type="text"
                  placeholder="Search symbols..."
                  value={addModalSearch}
                  onChange={(e) => setAddModalSearch(e.target.value)}
                  autoFocus
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/30"
                />
              </div>

              {/* Symbol List */}
              <div className="max-h-64 overflow-y-auto">
                {availableToAdd.length === 0 ? (
                  <div className="px-4 py-6 text-center text-slate-500 text-sm">
                    {addModalSearch ? 'No matching symbols' : 'All symbols added'}
                  </div>
                ) : (
                  availableToAdd.map((s) => (
                    <button
                      key={s.symbol}
                      onClick={() => addToWatchlist(s.symbol)}
                      className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-white/5 transition-colors text-left"
                    >
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                        s.symbol === 'BTCUSDT' ? 'bg-orange-500/20 text-orange-400' :
                        s.symbol === 'ETHUSDT' ? 'bg-purple-500/20 text-purple-400' :
                        'bg-slate-500/20 text-slate-400'
                      }`}>
                        {s.icon}
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-medium text-white">{s.symbol.replace('USDT', '')}/USDT</div>
                        <div className="text-xs text-slate-500">{s.name}</div>
                      </div>
                      <svg className="w-4 h-4 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default Watchlist;

