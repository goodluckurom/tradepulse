import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { wsService, type Candle } from '../services/websocket';
import Sidebar from '../components/dashboard/Sidebar';
import DashboardHeader from '../components/dashboard/DashboardHeader';

interface MarketItem {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  volume24h: string;
  high24h: number;
  low24h: number;
  icon: string;
}

const defaultMarkets: MarketItem[] = [
  { symbol: 'BTCUSDT', name: 'Bitcoin', price: 42000, change24h: 2.5, volume24h: '24.5B', high24h: 42800, low24h: 41200, icon: '₿' },
  { symbol: 'ETHUSDT', name: 'Ethereum', price: 2200, change24h: -1.2, volume24h: '12.3B', high24h: 2280, low24h: 2150, icon: 'Ξ' },
  { symbol: 'SOLUSDT', name: 'Solana', price: 95, change24h: 5.8, volume24h: '2.1B', high24h: 98, low24h: 89, icon: 'S' },
  { symbol: 'BNBUSDT', name: 'BNB', price: 320, change24h: 0.5, volume24h: '1.8B', high24h: 325, low24h: 315, icon: 'B' },
  { symbol: 'XRPUSDT', name: 'XRP', price: 0.62, change24h: -0.8, volume24h: '890M', high24h: 0.65, low24h: 0.60, icon: 'X' },
  { symbol: 'ADAUSDT', name: 'Cardano', price: 0.58, change24h: 3.2, volume24h: '450M', high24h: 0.60, low24h: 0.55, icon: 'A' },
  { symbol: 'DOGEUSDT', name: 'Dogecoin', price: 0.085, change24h: 1.5, volume24h: '320M', high24h: 0.088, low24h: 0.082, icon: 'D' },
  { symbol: 'DOTUSDT', name: 'Polkadot', price: 7.5, change24h: -2.1, volume24h: '180M', high24h: 7.8, low24h: 7.2, icon: 'P' },
  { symbol: 'AVAXUSDT', name: 'Avalanche', price: 38, change24h: 4.2, volume24h: '450M', high24h: 39.5, low24h: 36, icon: 'A' },
  { symbol: 'MATICUSDT', name: 'Polygon', price: 0.92, change24h: 2.8, volume24h: '280M', high24h: 0.95, low24h: 0.88, icon: 'M' },
];

type SortKey = 'symbol' | 'price' | 'change24h' | 'volume24h';
type SortDirection = 'asc' | 'desc';

const Markets: React.FC = () => {
  const [markets, setMarkets] = useState<MarketItem[]>(defaultMarkets);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('volume24h');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [filter, setFilter] = useState<'all' | 'gainers' | 'losers'>('all');

  // Subscribe to WebSocket for live prices
  useEffect(() => {
    const unsubscribe = wsService.subscribe((candle: Candle) => {
      setMarkets(prev =>
        prev.map(market =>
          market.symbol === candle.symbol
            ? { ...market, price: candle.close }
            : market
        )
      );
    });

    return () => unsubscribe();
  }, []);

  // Filter and sort
  const filteredMarkets = markets
    .filter(m => {
      const matchesSearch = 
        m.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.name.toLowerCase().includes(searchQuery.toLowerCase());
      
      if (!matchesSearch) return false;
      
      if (filter === 'gainers') return m.change24h > 0;
      if (filter === 'losers') return m.change24h < 0;
      return true;
    })
    .sort((a, b) => {
      let aVal: number | string = a[sortKey];
      let bVal: number | string = b[sortKey];
      
      if (sortKey === 'volume24h') {
        // Parse volume strings
        aVal = parseFloat(a.volume24h.replace(/[BM]/g, '')) * (a.volume24h.includes('B') ? 1000 : 1);
        bVal = parseFloat(b.volume24h.replace(/[BM]/g, '')) * (b.volume24h.includes('B') ? 1000 : 1);
      }
      
      if (sortDirection === 'asc') {
        return aVal > bVal ? 1 : -1;
      }
      return aVal < bVal ? 1 : -1;
    });

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDirection('desc');
    }
  };

  const SortIcon = ({ active, direction }: { active: boolean; direction: SortDirection }) => (
    <span className={`ml-1 ${active ? 'text-cyan-400' : 'text-slate-600'}`}>
      {direction === 'asc' ? '↑' : '↓'}
    </span>
  );

  return (
    <div className="h-screen w-full bg-[#050911] text-white flex overflow-hidden">
      <Sidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader symbol="Markets" price={0} change24h={0} />

        <div className="flex-1 p-6 overflow-auto">
          {/* Page Header */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white mb-2">Markets</h1>
            <p className="text-slate-400 text-sm">Explore and trade cryptocurrency pairs</p>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-4 mb-6">
            {/* Search */}
            <div className="relative flex-1 max-w-sm">
              <input
                type="text"
                placeholder="Search symbol or name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#0b1221] border border-white/10 rounded-lg px-4 py-2.5 pl-10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50"
              />
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
            </div>

            {/* Filter Tabs */}
            <div className="flex bg-[#0b1221] rounded-lg p-1">
              {(['all', 'gainers', 'losers'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all capitalize ${
                    filter === f
                      ? 'bg-cyan-500/20 text-cyan-400'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Markets Table */}
          <div className="bg-[#0b1221]/60 rounded-xl border border-white/5 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="text-xs text-slate-500 border-b border-white/5">
                  <th className="px-4 py-3 text-left font-medium">#</th>
                  <th 
                    className="px-4 py-3 text-left font-medium cursor-pointer hover:text-white"
                    onClick={() => handleSort('symbol')}
                  >
                    Name
                    <SortIcon active={sortKey === 'symbol'} direction={sortDirection} />
                  </th>
                  <th 
                    className="px-4 py-3 text-right font-medium cursor-pointer hover:text-white"
                    onClick={() => handleSort('price')}
                  >
                    Price
                    <SortIcon active={sortKey === 'price'} direction={sortDirection} />
                  </th>
                  <th 
                    className="px-4 py-3 text-right font-medium cursor-pointer hover:text-white"
                    onClick={() => handleSort('change24h')}
                  >
                    24h Change
                    <SortIcon active={sortKey === 'change24h'} direction={sortDirection} />
                  </th>
                  <th className="px-4 py-3 text-right font-medium">24h High</th>
                  <th className="px-4 py-3 text-right font-medium">24h Low</th>
                  <th 
                    className="px-4 py-3 text-right font-medium cursor-pointer hover:text-white"
                    onClick={() => handleSort('volume24h')}
                  >
                    24h Volume
                    <SortIcon active={sortKey === 'volume24h'} direction={sortDirection} />
                  </th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredMarkets.map((market, index) => (
                  <motion.tr
                    key={market.symbol}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.03 }}
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="px-4 py-4 text-slate-500 text-sm">{index + 1}</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                          market.symbol === 'BTCUSDT' ? 'bg-orange-500/20 text-orange-400' :
                          market.symbol === 'ETHUSDT' ? 'bg-purple-500/20 text-purple-400' :
                          market.symbol === 'SOLUSDT' ? 'bg-green-500/20 text-green-400' :
                          'bg-slate-500/20 text-slate-400'
                        }`}>
                          {market.icon}
                        </div>
                        <div>
                          <div className="font-medium text-white">{market.symbol.replace('USDT', '')}</div>
                          <div className="text-xs text-slate-500">{market.name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right font-mono text-white">
                      ${market.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className={`px-4 py-4 text-right font-mono ${market.change24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {market.change24h >= 0 ? '+' : ''}{market.change24h.toFixed(2)}%
                    </td>
                    <td className="px-4 py-4 text-right font-mono text-slate-300">
                      ${market.high24h.toLocaleString()}
                    </td>
                    <td className="px-4 py-4 text-right font-mono text-slate-300">
                      ${market.low24h.toLocaleString()}
                    </td>
                    <td className="px-4 py-4 text-right font-mono text-slate-300">
                      ${market.volume24h}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Link
                        to={`/dashboard?symbol=${market.symbol}`}
                        className="px-3 py-1.5 text-xs font-medium bg-cyan-500/20 text-cyan-400 rounded hover:bg-cyan-500/30 transition-colors"
                      >
                        Trade
                      </Link>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Markets;
