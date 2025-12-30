import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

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
];

interface DashboardHeaderProps {
  symbol?: string;
  price?: number;
  change24h?: number;
  onSymbolChange?: (symbol: string) => void;
}

const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  symbol = 'BTCUSDT',
  price = 0,
  change24h = 0,
  onSymbolChange,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isPositive = change24h >= 0;

  // Filter symbols based on search
  const filteredSymbols = ALL_SYMBOLS.filter(s =>
    s.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Handle symbol selection
  const handleSelectSymbol = (symbolStr: string) => {
    onSymbolChange?.(symbolStr);
    setSearchQuery('');
    setShowSearchDropdown(false);
    setSelectedIndex(0);
    inputRef.current?.blur();
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSearchDropdown || filteredSymbols.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => Math.min(prev + 1, filteredSymbols.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => Math.max(prev - 1, 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (filteredSymbols[selectedIndex]) {
          handleSelectSymbol(filteredSymbols[selectedIndex].symbol);
        }
        break;
      case 'Escape':
        setShowSearchDropdown(false);
        setSearchQuery('');
        inputRef.current?.blur();
        break;
    }
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Reset selected index when search changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery]);

  return (
    <header className="h-14 bg-[#0a0f1a] border-b border-white/5 flex items-center justify-between px-4">
      {/* Left: Symbol Info */}
      <div className="flex items-center gap-6">
        {/* Active Symbol */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-xs font-bold text-white">
            ₿
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-white">{symbol.replace('USDT', '')}</span>
              <span className="text-slate-500 text-sm">/USDT</span>
              <span className="px-1.5 py-0.5 bg-cyan-500/10 text-cyan-400 text-[10px] font-bold rounded">
                PERP
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-white font-mono font-bold">
                ${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className={`font-mono ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
                {isPositive ? '+' : ''}{change24h.toFixed(2)}%
              </span>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="hidden lg:flex items-center gap-4 text-xs">
          <div className="flex flex-col">
            <span className="text-slate-500">24h High</span>
            <span className="text-white font-mono">${(price * 1.02).toLocaleString()}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-slate-500">24h Low</span>
            <span className="text-white font-mono">${(price * 0.98).toLocaleString()}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-slate-500">24h Volume</span>
            <span className="text-white font-mono">$2.4B</span>
          </div>
        </div>
      </div>

      {/* Right: Search + User */}
      <div className="flex items-center gap-4">
        {/* Search with Dropdown */}
        <div ref={searchRef} className="relative hidden md:block">
          <input
            ref={inputRef}
            type="text"
            placeholder="Search markets..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowSearchDropdown(true);
            }}
            onFocus={() => setShowSearchDropdown(true)}
            onKeyDown={handleKeyDown}
            className="w-56 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20"
          />
          <svg
            className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>

          {/* Search Dropdown */}
          <AnimatePresence>
            {showSearchDropdown && searchQuery.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute top-full mt-1 left-0 right-0 bg-[#0b1221] border border-white/10 rounded-lg shadow-2xl overflow-hidden z-50 max-h-64 overflow-y-auto"
              >
                {filteredSymbols.length === 0 ? (
                  <div className="px-4 py-3 text-sm text-slate-500">No symbols found</div>
                ) : (
                  filteredSymbols.map((s, index) => (
                    <button
                      key={s.symbol}
                      onClick={() => handleSelectSymbol(s.symbol)}
                      className={`w-full px-3 py-2 flex items-center gap-3 text-left transition-colors ${
                        index === selectedIndex
                          ? 'bg-cyan-500/10 text-white'
                          : 'hover:bg-white/5 text-slate-300'
                      } ${s.symbol === symbol ? 'border-l-2 border-l-cyan-400' : ''}`}
                    >
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        s.symbol === 'BTCUSDT' ? 'bg-orange-500/20 text-orange-400' :
                        s.symbol === 'ETHUSDT' ? 'bg-purple-500/20 text-purple-400' :
                        'bg-slate-500/20 text-slate-400'
                      }`}>
                        {s.icon}
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-medium">{s.symbol.replace('USDT', '')}/USDT</div>
                        <div className="text-[10px] text-slate-500">{s.name}</div>
                      </div>
                      {s.symbol === symbol && (
                        <span className="text-[10px] text-cyan-400">Active</span>
                      )}
                    </button>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Notifications */}
        <button className="relative p-2 text-slate-400 hover:text-white transition-colors">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 01-3.46 0" />
          </svg>
          <span className="absolute top-1 right-1 w-2 h-2 bg-cyan-400 rounded-full"></span>
        </button>

        {/* User Menu */}
        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-white/5 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400 to-purple-500 flex items-center justify-center text-xs font-bold text-white">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <svg
              className={`w-4 h-4 text-slate-400 transition-transform ${showUserMenu ? 'rotate-180' : ''}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>

          {/* Dropdown */}
          <AnimatePresence>
            {showUserMenu && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-full mt-2 w-48 bg-[#0b1221] border border-white/10 rounded-lg shadow-xl overflow-hidden z-50"
              >
                <div className="p-3 border-b border-white/5">
                  <div className="text-sm font-medium text-white">{user?.name || 'User'}</div>
                  <div className="text-xs text-slate-500 truncate">{user?.email}</div>
                </div>
                <div className="py-1">
                  <button className="w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-white/5 hover:text-white flex items-center gap-2">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    Profile
                  </button>
                  <button 
                    onClick={() => navigate('/dashboard/settings')}
                    className="w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-white/5 hover:text-white flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z" />
                    </svg>
                    Settings
                  </button>
                </div>
                <div className="border-t border-white/5 py-1">
                  <button
                    onClick={handleLogout}
                    className="w-full px-3 py-2 text-left text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
                      <polyline points="16,17 21,12 16,7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    Logout
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
};

export default DashboardHeader;

