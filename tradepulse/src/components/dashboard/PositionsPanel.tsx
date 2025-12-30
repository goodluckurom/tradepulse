import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const POSITIONS_COLLAPSED_KEY = 'tradepulse_positions_collapsed';

type TabType = 'positions' | 'orders' | 'history';

interface Position {
  id: string;
  symbol: string;
  side: 'long' | 'short';
  size: number;
  entryPrice: number;
  markPrice: number;
  pnl: number;
  pnlPercent: number;
  leverage: number;
  liquidationPrice: number;
}

const mockPositions: Position[] = [
  {
    id: '1',
    symbol: 'BTCUSDT',
    side: 'long',
    size: 0.5,
    entryPrice: 41500,
    markPrice: 42100,
    pnl: 300,
    pnlPercent: 1.45,
    leverage: 10,
    liquidationPrice: 38000,
  },
  {
    id: '2',
    symbol: 'ETHUSDT',
    side: 'short',
    size: 2.0,
    entryPrice: 2250,
    markPrice: 2200,
    pnl: 100,
    pnlPercent: 2.22,
    leverage: 5,
    liquidationPrice: 2800,
  },
];

const PositionsPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('positions');
  const [positions] = useState<Position[]>(mockPositions);
  
  // Collapsible state with localStorage
  const [collapsed, setCollapsed] = useState(() => {
    const stored = localStorage.getItem(POSITIONS_COLLAPSED_KEY);
    return stored !== null ? stored === 'true' : true; // Default collapsed
  });

  useEffect(() => {
    localStorage.setItem(POSITIONS_COLLAPSED_KEY, String(collapsed));
  }, [collapsed]);

  const tabs: { id: TabType; label: string; count?: number }[] = [
    { id: 'positions', label: 'Positions', count: positions.length },
    { id: 'orders', label: 'Open Orders', count: 0 },
    { id: 'history', label: 'Trade History' },
  ];

  // Calculate total PnL
  const totalPnl = positions.reduce((sum, p) => sum + p.pnl, 0);

  return (
    <motion.div 
      animate={{ height: collapsed ? 40 : 'auto' }}
      transition={{ duration: 0.2 }}
      className="bg-[#0b1221]/60 rounded-xl border border-white/5 overflow-hidden"
    >
      {/* Collapsible Header Bar */}
      <button 
        onClick={() => setCollapsed(!collapsed)}
        className="w-full h-10 flex items-center justify-between px-4 hover:bg-white/5 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-4">
          {/* Toggle Icon */}
          <motion.svg 
            animate={{ rotate: collapsed ? 0 : 180 }}
            className="w-4 h-4 text-slate-500"
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2"
          >
            <polyline points="6 9 12 15 18 9" />
          </motion.svg>
          
          {/* Tab-like indicators in collapsed mode */}
          {tabs.map((tab) => (
            <span 
              key={tab.id}
              className={`text-xs font-medium ${
                activeTab === tab.id ? 'text-white' : 'text-slate-500'
              }`}
            >
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className="ml-1 text-[10px] bg-cyan-500/20 text-cyan-400 px-1.5 py-0.5 rounded-full">
                  {tab.count}
                </span>
              )}
            </span>
          ))}
        </div>

        {/* Total PnL in collapsed mode */}
        <div className={`text-sm font-mono font-bold ${totalPnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
          {totalPnl >= 0 ? '+' : ''}${totalPnl.toFixed(2)}
        </div>
      </button>

      {/* Expandable Content */}
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* Tabs Row */}
            <div className="flex items-center gap-4 px-4 py-2 border-t border-b border-white/5">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveTab(tab.id);
                  }}
                  className={`relative text-sm font-medium transition-colors ${
                    activeTab === tab.id ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {tab.label}
                  {tab.count !== undefined && tab.count > 0 && (
                    <span className="ml-1.5 text-[10px] bg-cyan-500/20 text-cyan-400 px-1.5 py-0.5 rounded-full">
                      {tab.count}
                    </span>
                  )}
                  {activeTab === tab.id && (
                    <motion.div
                      layoutId="positionsTab"
                      className="absolute -bottom-2 left-0 right-0 h-0.5 bg-cyan-400"
                    />
                  )}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="max-h-40 overflow-auto">
              <AnimatePresence mode="wait">
                {activeTab === 'positions' && (
                  <motion.div
                    key="positions"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    {positions.length === 0 ? (
                      <div className="flex items-center justify-center py-6 text-slate-500 text-sm">
                        No open positions
                      </div>
                    ) : (
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-slate-500 text-left border-b border-white/5">
                            <th className="px-4 py-2 font-medium">Symbol</th>
                            <th className="px-4 py-2 font-medium">Size</th>
                            <th className="px-4 py-2 font-medium">Entry Price</th>
                            <th className="px-4 py-2 font-medium">Mark Price</th>
                            <th className="px-4 py-2 font-medium">PnL (ROE%)</th>
                            <th className="px-4 py-2 font-medium">Liq. Price</th>
                            <th className="px-4 py-2 font-medium"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {positions.map((position) => (
                            <tr key={position.id} className="border-b border-white/5 hover:bg-white/5">
                              <td className="px-4 py-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-white">{position.symbol}</span>
                                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                                    position.side === 'long' 
                                      ? 'bg-green-500/20 text-green-400'
                                      : 'bg-red-500/20 text-red-400'
                                  }`}>
                                    {position.side.toUpperCase()} {position.leverage}x
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-2 font-mono text-white">
                                {position.size} {position.symbol.replace('USDT', '')}
                              </td>
                              <td className="px-4 py-2 font-mono text-slate-300">
                                ${position.entryPrice.toLocaleString()}
                              </td>
                              <td className="px-4 py-2 font-mono text-white">
                                ${position.markPrice.toLocaleString()}
                              </td>
                              <td className={`px-4 py-2 font-mono ${position.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                {position.pnl >= 0 ? '+' : ''}${position.pnl.toFixed(2)}
                                <span className="text-[10px] opacity-70 ml-1">
                                  ({position.pnlPercent >= 0 ? '+' : ''}{position.pnlPercent.toFixed(2)}%)
                                </span>
                              </td>
                              <td className="px-4 py-2 font-mono text-orange-400">
                                ${position.liquidationPrice.toLocaleString()}
                              </td>
                              <td className="px-4 py-2">
                                <button className="px-2 py-1 text-[10px] bg-slate-500/20 text-slate-300 hover:bg-red-500/20 hover:text-red-400 rounded transition-colors">
                                  Close
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </motion.div>
                )}

                {activeTab === 'orders' && (
                  <motion.div
                    key="orders"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center justify-center py-6 text-slate-500 text-sm"
                  >
                    No open orders
                  </motion.div>
                )}

                {activeTab === 'history' && (
                  <motion.div
                    key="history"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center justify-center py-6 text-slate-500 text-sm"
                  >
                    No trade history
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default PositionsPanel;

