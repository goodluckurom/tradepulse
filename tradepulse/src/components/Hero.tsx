import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ArrowRightIcon, ChevronRightIcon, 
  CrosshairIcon, TrendIcon, TextIcon, SettingsIcon, TrashIcon,
  ActivityIcon
} from './Icons';

// --- Types & Helpers for Chart ---
// --- Types & Helpers for Chart ---
import { wsService, type Candle } from '../services/websocket';

// Helper to accumulate candles or create new ones based on "is_closed" flag
// For this visualizer, we just append ticks to the active candle until it closes
// But since the backend sends 1m candles, we might receive updates for the SAME minute multiple times (if it's a tick stream)
// OR the backend (Mock) sends "IsClosed: true" every second. 
// The Mock provider sends IsClosed: true every second with a new time. So we treat them as sequence.

// --- Scramble Text Component ---
const ScrambleText = ({ text }: { text: string }) => {
  const [display, setDisplay] = useState(text);
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()";

  useEffect(() => {
    let iteration = 0;
    const interval = setInterval(() => {
      setDisplay(
        text.split("").map((letter, index) => {
          if (index < iteration) return text[index];
          return chars[Math.floor(Math.random() * chars.length)];
        }).join("")
      );
      if (iteration >= text.length) clearInterval(interval);
      iteration += 1 / 3;
    }, 40);
    return () => clearInterval(interval);
  }, [text]);

  return <span>{display}</span>;
};

const Hero: React.FC = () => {
  // Chart Data State
  const [data, setData] = useState<Candle[]>([]);
  const [activeCandle, setActiveCandle] = useState<Candle | null>(null);
  const [trades, setTrades] = useState<{price: string, amount: string, time: string, isBuy: boolean}[]>([]);
  
  // Trades Simulation (Frontend Only for visual flair, since backend only sends Candles)
  // We infer trades from price movement
  useEffect(() => {
     if (!activeCandle) return;
     
     // Randomly generate a "trade" based on the last update
     if (Math.random() > 0.5) {
         setTrades(prev => [
            {
               price: activeCandle.close.toFixed(2),
               amount: (Math.random() * 1.5).toFixed(4),
               time: new Date().toLocaleTimeString('en-US', {hour12: false}),
               isBuy: Math.random() > 0.5 // We don't have direction in single candle update easily without prev state
            },
            ...prev.slice(0, 15)
         ]);
     }
  }, [activeCandle]);

  // Connect to WebSocket
  useEffect(() => {
      // Subscribe to "BTCUSDT" updates specifically for the hero chart
      const unsubscribe = wsService.subscribe((newCandle) => {
          if (newCandle.symbol !== "BTCUSDT") return; // Filter for Hero Chart
          
          setActiveCandle(newCandle);
          
          // Add to history (limit to 100)
          setData(prev => {
              const updated = [...prev, newCandle];
              // Limit to 60 candles for better visibility
              if (updated.length > 60) return updated.slice(updated.length - 60);
              return updated;
          });
      });

      return () => unsubscribe();
  }, []);

  // Pre-fill some data if empty so chart isn't blank on load
  useEffect(() => {
      if (data.length === 0) {
          const now = Date.now();
          let basePrice = 42000;
          const filler = Array.from({length: 40}, (_, i) => {
              // Create realistic OHLC with proper variation
              const volatility = 50 + Math.random() * 100;
              const trend = Math.sin(i / 5) * 30; // Gentle wave pattern
              const open = basePrice + trend;
              const close = open + (Math.random() - 0.5) * volatility;
              const high = Math.max(open, close) + Math.random() * 30;
              const low = Math.min(open, close) - Math.random() * 30;
              basePrice += (Math.random() - 0.5) * 20; // Slight drift
              return {
                  symbol: "BTCUSDT",
                  time: new Date(now - (40 - i) * 1000).toISOString(),
                  open,
                  close,
                  high,
                  low,
                  volume: 50 + Math.random() * 100,
                  is_closed: true
              } as Candle;
          });
          setData(filler);
          setActiveCandle(filler[filler.length-1]);
      }
  }, []);

  // Crosshair State
  const [crosshair, setCrosshair] = useState<{x: number, y: number} | null>(null);
  const chartRef = useRef<HTMLDivElement>(null);

  // Dimensions & Margins for Axes
  const containerHeight = 450;
  const containerWidth = 900;
  const margin = { top: 10, right: 60, bottom: 24, left: 0 };
  const chartWidth = containerWidth - margin.left - margin.right;
  const chartHeight = containerHeight - margin.top - margin.bottom;

  if (!activeCandle) return <div className="min-h-screen flex items-center justify-center text-cyan-500">Initializing Core...</div>;

  // Scales Calculation
  const allCandles = [...data];
  // Protect against flat line (min == max)
  let maxPrice = Math.max(...allCandles.map(d => d.high)) * 1.002;
  let minPrice = Math.min(...allCandles.map(d => d.low)) * 0.998;
  if (maxPrice === minPrice) { maxPrice += 10; minPrice -= 10; }
  
  const priceRange = maxPrice - minPrice;
  
  // X Coordinate (Index based)
  const candleWidth = chartWidth / (allCandles.length || 1);
  const getX = (index: number) => margin.left + index * candleWidth;
  
  // Y Coordinate (Price based)
  const getY = (price: number) => margin.top + chartHeight - ((price - minPrice) / priceRange) * chartHeight;

  // Grid Generation
  const priceStep = priceRange / 8;
  const gridPrices = Array.from({length: 9}, (_, i) => minPrice + i * priceStep);
  
  const timeStep = Math.floor(allCandles.length / 6) || 1;
  const gridTimeIndices = allCandles.map((_, i) => i).filter(i => i % timeStep === 0 && i < allCandles.length - 1);
  
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!chartRef.current) return;
    // ... logic remains same ...
    const rect = chartRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Constrain to chart area
    if (x >= margin.left && x <= margin.left + chartWidth && y >= margin.top && y <= margin.top + chartHeight) {
       setCrosshair({ x, y });
    } else {
       setCrosshair(null);
    }
  };

  const getPriceFromY = (y: number) => {
     const chartY = y - margin.top;
     const pct = 1 - (chartY / chartHeight);
     return (minPrice + (pct * priceRange));
  };

  const getTimeFromX = (x: number) => {
     const chartX = x - margin.left;
     const idx = Math.floor(chartX / candleWidth);
     const candle = allCandles[idx] || allCandles[allCandles.length - 1];
     return new Date(candle.time);
  };

  // Order Book Mock
  const asks = Array.from({length: 12}, (_, i) => ({ price: (activeCandle.close + 2 + i * 1.5).toFixed(2), size: (Math.random() * 1.5).toFixed(3), total: (Math.random() * 5).toFixed(3) })).reverse();
  const bids = Array.from({length: 12}, (_, i) => ({ price: (activeCandle.close - 2 - i * 1.5).toFixed(2), size: (Math.random() * 1.5).toFixed(3), total: (Math.random() * 5).toFixed(3) }));

  return (
    <section className="relative min-h-screen pt-36 pb-20 flex flex-col items-center justify-center overflow-hidden">
      
      {/* Nebula Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full pointer-events-none mix-blend-screen animate-pulse z-0"></div>
      
      <div className="container relative z-20 px-4 md:px-6 mx-auto">
        
        {/* --- Text Content --- */}
        <div className="text-center max-w-5xl mx-auto mb-16 relative">
          
          <motion.div 
            initial={{ opacity: 0, y: 10 }} 
            animate={{ opacity: 1, y: 0 }} 
            className="inline-flex items-center space-x-2 border border-cyan-500/30 bg-cyan-950/40 rounded-full px-4 py-1.5 mb-8 backdrop-blur-md shadow-[0_0_15px_rgba(6,182,212,0.3)]"
          >
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_10px_#22d3ee]"></span>
            <span className="text-xs font-mono text-cyan-300 tracking-widest uppercase font-bold">Institutional Access Live</span>
          </motion.div>

          <h1 className="text-6xl md:text-8xl font-bold tracking-tight text-white mb-8 leading-none">
            <span className="block text-slate-300 text-3xl md:text-4xl mb-4 font-light tracking-wide">The Future of Trading is</span>
            <span className="animate-text-shimmer text-shimmer text-glow font-black tracking-tight filter drop-shadow-2xl">
              <ScrambleText text="INSTANTANEOUS" />
            </span>
          </h1>
          
          <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto mb-12 leading-relaxed font-light">
            Zero-latency execution. Deep liquidity aggregation. 
            <span className="text-cyan-400 font-medium"> The velocity terminal</span> designed for the algorithmic era.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <Link to="/register" className="group px-8 py-4 bg-cyan-500 hover:bg-cyan-400 text-void font-bold rounded-lg shadow-[0_0_30px_rgba(6,182,212,0.4)] hover:shadow-[0_0_50px_rgba(6,182,212,0.6)] transition-all flex items-center space-x-3 text-sm uppercase tracking-wider relative overflow-hidden">
               <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500"></div>
               <span>Launch Terminal</span>
               <ArrowRightIcon className="w-4 h-4" />
            </Link>
            <Link to="/login" className="px-8 py-4 border border-cyan-500/30 hover:bg-cyan-500/10 text-cyan-400 font-mono text-sm rounded-lg transition-all backdrop-blur-sm">
               Sign In
            </Link>
          </div>
        </div>

        {/* --- The Real Terminal UI --- */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 40 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="relative w-full max-w-[1400px] mx-auto perspective-1000"
        >
          {/* Main Glass Container */}
          <div className="glass-card rounded-xl overflow-hidden border border-cyan-500/20 shadow-[0_0_60px_-15px_rgba(6,182,212,0.15)] flex flex-col md:flex-row h-[750px] relative z-20 group bg-[#020408] terminal-glow">
             
             {/* Scanline Effect */}
             <div className="absolute inset-0 pointer-events-none overflow-hidden z-50">
                <div className="absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent animate-[scan_6s_linear_infinite]"></div>
             </div>
             
             {/* CRT Vignette */}
             <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_50%,rgba(0,0,0,0.3)_100%)] z-40"></div>
            
            {/* 1. Left Drawing Toolbar (TradingView style) */}
            <div className="w-12 border-r border-white/5 flex flex-col items-center py-4 space-y-4 bg-[#0b1221] hidden md:flex z-30">
               {[CrosshairIcon, TrendIcon, TextIcon, SettingsIcon, TrashIcon].map((Icon, i) => (
                  <div key={i} className={`p-2 rounded-lg transition-colors cursor-pointer group/tool relative ${i===0 ? 'text-cyan-400 bg-white/5' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
                     <Icon className="w-5 h-5"/>
                  </div>
               ))}
            </div>

            {/* 2. Main Chart Area */}
            <div className="flex-1 flex flex-col bg-[#050911] relative overflow-hidden">

               {/* Enhanced Header Bar */}
               <div className="border-b border-white/5 bg-[#0b1221] relative z-20">
                  {/* Row 1: Symbol & Connection */}
                  <div className="h-11 flex items-center justify-between px-4 border-b border-white/10">
                     <div className="flex items-center space-x-4">
                        {/* Symbol Selector */}
                        <div className="flex items-center space-x-2 cursor-pointer hover:bg-white/5 px-2 py-1.5 rounded transition-colors group">
                           <div className="w-6 h-6 bg-gradient-to-br from-orange-400 to-orange-600 rounded-full flex items-center justify-center text-[9px] font-black text-white shadow-lg shadow-orange-500/20">₿</div>
                           <div className="flex flex-col">
                              <div className="flex items-center gap-1.5">
                                 <span className="font-bold text-white text-sm tracking-tight">BTCUSDT</span>
                                 <span className="text-[9px] bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 px-1 rounded font-bold">PERP</span>
                              </div>
                              <span className="text-[10px] text-slate-500">Bitcoin / TetherUS</span>
                           </div>
                           <ChevronRightIcon className="w-3 h-3 text-slate-500 rotate-90 group-hover:text-white transition-colors" />
                        </div>
                        
                        {/* Divider */}
                        <div className="w-px h-6 bg-white/10"></div>
                        
                        {/* Live Price with Change */}
                        <div className="flex items-center space-x-3">
                           <div className="flex flex-col">
                              <span className={`font-mono font-bold text-lg tracking-tight ${activeCandle.close >= activeCandle.open ? 'text-green-400' : 'text-red-400'}`}>
                                 {activeCandle.close.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono">
                                 ≈ ${activeCandle.close.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                           </div>
                           <div className={`flex items-center gap-1 px-2 py-1 rounded ${activeCandle.close >= activeCandle.open ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                              <ArrowRightIcon className={`w-3 h-3 ${activeCandle.close >= activeCandle.open ? '-rotate-45' : 'rotate-45'}`} />
                              <span className="text-xs font-bold font-mono">
                                 {activeCandle.close >= activeCandle.open ? '+' : ''}{((activeCandle.close - activeCandle.open) / activeCandle.open * 100).toFixed(2)}%
                              </span>
                           </div>
                        </div>
                     </div>
                     
                     {/* Right Side: Connection Status */}
                     <div className="flex items-center space-x-3">
                        <div className="text-[10px] text-slate-500 font-mono hidden lg:block">
                           Latency: <span className="text-green-400">12ms</span>
                        </div>
                        <div className="text-xs text-green-400 flex items-center gap-2 px-3 py-1.5 bg-green-500/10 rounded-full border border-green-500/20">
                           <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>
                           <span className="font-medium">Live</span>
                        </div>
                     </div>
                  </div>
                  
                  {/* Row 2: OHLC Stats & Timeframes */}
                  <div className="h-9 flex items-center justify-between px-4">
                     {/* OHLC Data */}
                     <div className="flex items-center space-x-4 text-[11px] font-mono">
                        <div className="flex items-center gap-1.5">
                           <span className="text-slate-500">O</span>
                           <span className="text-slate-300">{activeCandle.open.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                           <span className="text-slate-500">H</span>
                           <span className="text-green-400">{activeCandle.high.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                           <span className="text-slate-500">L</span>
                           <span className="text-red-400">{activeCandle.low.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                           <span className="text-slate-500">C</span>
                           <span className={activeCandle.close >= activeCandle.open ? 'text-green-400' : 'text-red-400'}>
                              {activeCandle.close.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                           </span>
                        </div>
                        <div className="w-px h-4 bg-white/10 mx-2"></div>
                        <div className="flex items-center gap-1.5">
                           <span className="text-slate-500">24h Vol</span>
                           <span className="text-cyan-400">$2.41B</span>
                        </div>
                     </div>
                     
                     {/* Timeframe Pills */}
                     <div className="flex items-center space-x-1">
                        {['1m', '5m', '15m', '1H', '4H', '1D', '1W'].map((tf, i) => (
                           <button 
                              key={tf}
                              className={`px-2.5 py-1 text-[10px] font-bold rounded transition-all ${
                                 tf === '15m' 
                                    ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 shadow-[0_0_10px_rgba(6,182,212,0.15)]' 
                                    : 'text-slate-500 hover:text-white hover:bg-white/5'
                              }`}
                           >
                              {tf}
                           </button>
                        ))}
                        <div className="w-px h-4 bg-white/10 mx-1"></div>
                        <button className="flex items-center gap-1 px-2 py-1 text-[10px] text-slate-400 hover:text-white hover:bg-white/5 rounded transition-colors">
                           <ActivityIcon className="w-3 h-3" />
                           <span className="hidden xl:inline">Indicators</span>
                        </button>
                     </div>
                  </div>
               </div>

               {/* Chart Canvas */}
               <div 
                  className="flex-1 relative cursor-crosshair select-none"
                  onMouseMove={handleMouseMove}
                  onMouseLeave={() => setCrosshair(null)}
                  ref={chartRef}
               >
                  
                  {/* Grid Lines */}
                  <div className="absolute inset-0 pointer-events-none">
                      {/* Horizontal Price Lines */}
                      {gridPrices.map((p, i) => (
                          <div 
                            key={i} 
                            className="absolute left-0 right-0 border-t border-slate-800/40" 
                            style={{ top: getY(p), right: margin.right }}
                          ></div>
                      ))}
                      {/* Vertical Time Lines */}
                      {gridTimeIndices.map((idx, i) => (
                          <div 
                            key={i} 
                            className="absolute top-0 bottom-0 border-l border-slate-800/40" 
                            style={{ left: getX(idx), bottom: margin.bottom }}
                          ></div>
                      ))}
                  </div>

                  {/* SVG Chart */}
                  <svg className="absolute inset-0 w-full h-full overflow-visible z-10" preserveAspectRatio="none">
                     
                     {/* Candles */}
                     {allCandles.map((c, i) => {
                        const x = getX(i);
                        const isUp = c.close >= c.open;
                        const color = isUp ? '#10b981' : '#ef4444';
                        const candleW = candleWidth * 0.7;
                        
                        return (
                           <g key={i}>
                              {/* Wick */}
                              <line 
                                 x1={x + candleWidth/2} y1={getY(c.high)} 
                                 x2={x + candleWidth/2} y2={getY(c.low)} 
                                 stroke={color} strokeWidth="1" 
                              />
                              {/* Body - ensure minimum height of 3px for visibility */}
                              <rect 
                                 x={x + (candleWidth - candleW)/2} y={Math.min(getY(c.open), getY(c.close)) - (Math.abs(getY(c.open) - getY(c.close)) < 3 ? 1.5 : 0)} 
                                 width={candleW} 
                                 height={Math.max(3, Math.abs(getY(c.open) - getY(c.close)))} 
                                 fill={color}
                                 rx="1"
                              />
                              {/* Volume (Subtle at bottom) */}
                              <rect 
                                 x={x + (candleWidth - candleW)/2} y={chartHeight + margin.top - (c.volume / 100) * 40} 
                                 width={candleW} 
                                 height={(c.volume / 100) * 40} 
                                 fill={color}
                                 opacity="0.15"
                              />
                           </g>
                        );
                     })}

                     {/* EMA Line */}
                     <path 
                        d={`M ${allCandles.map((c, i) => `${getX(i) + candleWidth/2},${getY(c.close - (Math.sin(i)*100))}`).join(' L ')}`}
                        fill="none"
                        stroke="#0ea5e9"
                        strokeWidth="1.5"
                        opacity="0.8"
                     />
                     
                     {/* Current Price Line */}
                     <line 
                        x1={0} y1={getY(activeCandle.close)} 
                        x2={chartWidth + margin.left} y2={getY(activeCandle.close)} 
                        stroke={activeCandle.close >= activeCandle.open ? '#10b981' : '#ef4444'} 
                        strokeWidth="1" 
                        strokeDasharray="3 3" 
                        opacity="0.8"
                     />
                  </svg>
                  
                  {/* Y-Axis (Price) */}
                  <div 
                    className="absolute top-0 right-0 bottom-0 bg-[#0b1221] border-l border-white/5 flex flex-col text-[10px] text-slate-500 font-mono select-none z-20"
                    style={{ width: margin.right, paddingBottom: margin.bottom }}
                  >
                     {gridPrices.map((p, i) => (
                        <div key={i} className="absolute right-1 transform -translate-y-1/2" style={{ top: getY(p) }}>
                           {p.toFixed(1)}
                        </div>
                     ))}
                     
                     {/* Live Price Badge */}
                     <div 
                        className={`absolute left-0 right-0 px-1 py-0.5 text-white font-bold text-[10px] transform -translate-y-1/2 z-30 flex items-center justify-center
                          ${activeCandle.close >= activeCandle.open ? 'bg-green-500' : 'bg-red-500'}
                        `}
                        style={{ top: getY(activeCandle.close) }}
                     >
                        {activeCandle.close.toFixed(1)}
                     </div>
                  </div>

                     {/* X-Axis (Time) */}
                  <div 
                    className="absolute bottom-0 left-0 right-0 bg-[#0b1221] border-t border-white/5 flex text-[10px] text-slate-500 font-mono select-none z-20"
                    style={{ height: margin.bottom, marginRight: margin.right }}
                  >
                     {gridTimeIndices.map((idx, i) => (
                        <div key={i} className="absolute top-1 transform -translate-x-1/2" style={{ left: getX(idx) + candleWidth/2 }}>
                           {new Date(allCandles[idx].time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </div>
                     ))}
                  </div>

                  {/* Crosshair Overlay */}
                  {crosshair && (
                     <div className="absolute inset-0 pointer-events-none z-40">
                        {/* Vertical Line */}
                        <div className="absolute top-0 bottom-0 border-l border-dashed border-white/40" style={{ left: crosshair.x, paddingBottom: margin.bottom }}></div>
                        {/* Horizontal Line */}
                        <div className="absolute left-0 right-0 border-t border-dashed border-white/40" style={{ top: crosshair.y, paddingRight: margin.right }}></div>
                        
                        {/* Axis Labels for Crosshair */}
                        <div 
                           className="absolute right-0 bg-slate-700 text-white text-[10px] px-1.5 py-0.5 font-mono rounded-l-sm"
                           style={{ top: crosshair.y - 10, width: margin.right }}
                        >
                           {getPriceFromY(crosshair.y).toFixed(2)}
                        </div>
                        <div 
                           className="absolute bottom-0 bg-slate-700 text-white text-[10px] px-1.5 py-0.5 font-mono rounded-t-sm transform -translate-x-1/2"
                           style={{ left: crosshair.x }}
                        >
                           {getTimeFromX(crosshair.x).toLocaleTimeString()}
                        </div>
                     </div>
                  )}

               </div>
               
               {/* Bottom Toolbar: Tabs */}
               <div className="h-9 border-t border-white/5 flex items-center px-2 space-x-1 bg-[#0b1221] z-20">
                  {['Positions', 'Orders', 'History', 'Assets'].map((tab, i) => (
                     <button key={tab} className={`px-4 h-full text-[11px] font-medium transition-colors border-t-2 ${i === 0 ? 'border-cyan-500 text-cyan-400 bg-cyan-500/5' : 'border-transparent text-slate-500 hover:text-white'}`}>
                        {tab} {i === 0 && "(2)"}
                     </button>
                  ))}
               </div>
               
               {/* Position Row */}
               <div className="h-28 bg-[#0b1221] p-3 border-t border-white/5">
                  <div className="grid grid-cols-6 gap-4 text-[10px] font-medium text-slate-500 mb-2 uppercase tracking-wide">
                     <span>Symbol</span>
                     <span>Size</span>
                     <span>Entry Price</span>
                     <span>Mark Price</span>
                     <span>Liq. Price</span>
                     <span className="text-right">PNL (ROE%)</span>
                  </div>
                  <div className="grid grid-cols-6 gap-4 text-xs font-mono text-white items-center hover:bg-white/5 p-1.5 rounded transition-colors cursor-pointer border-l-2 border-green-500 bg-green-500/5">
                     <span className="font-bold text-green-400">BTCUSDT <span className="text-[9px] bg-green-500/20 px-1 rounded ml-1 text-green-400">LONG</span></span>
                     <span>0.520 BTC</span>
                     <span>41,842.50</span>
                     <span>{activeCandle.close.toFixed(2)}</span>
                     <span className="text-orange-400">38,200.00</span>
                     <div className="text-right">
                        <span className="text-green-400 font-bold">+$124.50 (12.4%)</span>
                     </div>
                  </div>
               </div>
            </div>

            {/* 3. Right Panel: Order Book & Trades - ENHANCED */}
            <div className="w-80 border-l border-white/5 flex flex-col bg-[#0b1221] hidden xl:flex relative z-30">
               
               {/* Order Book Section */}
               <div className="flex-1 flex flex-col min-h-0">
                  {/* Header */}
                  <div className="h-9 flex items-center justify-between px-3 border-b border-white/5 bg-[#080d15]">
                     <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">Order Book</span>
                        <span className="text-[9px] text-slate-500 font-mono">BTCUSDT</span>
                     </div>
                     <div className="flex items-center gap-1">
                        <button className="p-1 hover:bg-white/5 rounded text-slate-500 hover:text-white transition-colors">
                           <svg className="w-3 h-3" viewBox="0 0 12 12" fill="currentColor">
                              <rect x="1" y="1" width="4" height="10" opacity="0.5"/>
                              <rect x="7" y="1" width="4" height="10"/>
                           </svg>
                        </button>
                        <div className="text-[9px] text-slate-500 font-mono bg-white/5 px-1.5 py-0.5 rounded">
                           0.10
                        </div>
                     </div>
                  </div>
                  
                  {/* Column Headers */}
                  <div className="flex justify-between text-[9px] text-slate-500 font-mono px-3 py-1.5 border-b border-white/5 bg-[#080d15]">
                     <span>Price (USDT)</span>
                     <span>Size (BTC)</span>
                     <span className="w-14 text-right">Total</span>
                  </div>
                  
                  {/* Asks (Sells) */}
                  <div className="flex-1 overflow-hidden relative">
                     <div className="absolute inset-0 flex flex-col justify-end">
                        {asks.map((order, i) => {
                           const depthPercent = 20 + Math.random() * 60;
                           return (
                              <div key={i} className="flex justify-between items-center px-3 py-[2px] text-[10px] font-mono hover:bg-red-500/10 cursor-pointer relative group transition-colors">
                                 {/* Depth Bar */}
                                 <div 
                                    className="absolute top-0 right-0 bottom-0 bg-gradient-to-l from-red-500/20 to-red-500/5 transition-all duration-500" 
                                    style={{ width: `${depthPercent}%` }}
                                 ></div>
                                 <span className="text-red-400 relative z-10 font-medium">{order.price}</span>
                                 <span className="text-slate-400 relative z-10">{order.size}</span>
                                 <span className="text-slate-500 relative z-10 w-14 text-right">{order.total}</span>
                              </div>
                           );
                        })}
                     </div>
                  </div>
                  
                  {/* Spread Row - Center Price with Glow */}
                  <div className="h-10 border-y border-white/10 flex items-center justify-between px-3 bg-gradient-to-r from-[#080d15] via-[#0b1221] to-[#080d15] relative overflow-hidden">
                     {/* Breathing Glow Effect */}
                     <div className="absolute inset-0 bg-gradient-to-r from-transparent via-cyan-500/5 to-transparent animate-shimmer"></div>
                     
                     <div className="flex items-center gap-2 relative z-10">
                        <span className={`text-lg font-mono font-bold ${activeCandle.close >= activeCandle.open ? 'text-green-400' : 'text-red-400'} drop-shadow-[0_0_8px_rgba(34,197,94,0.5)]`}>
                           {activeCandle.close.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                        <ArrowRightIcon className={`w-4 h-4 ${activeCandle.close >= activeCandle.open ? 'text-green-400 -rotate-45' : 'text-red-400 rotate-45'}`} />
                     </div>
                     
                     <div className="flex flex-col items-end text-[9px] font-mono relative z-10">
                        <span className="text-slate-400">Spread</span>
                        <span className="text-yellow-400">0.02 (0.00%)</span>
                     </div>
                  </div>
                  
                  {/* Bids (Buys) */}
                  <div className="flex-1 overflow-hidden relative">
                     <div className="absolute inset-0 flex flex-col">
                        {bids.map((order, i) => {
                           const depthPercent = 20 + Math.random() * 60;
                           return (
                              <div key={i} className="flex justify-between items-center px-3 py-[2px] text-[10px] font-mono hover:bg-green-500/10 cursor-pointer relative group transition-colors">
                                 {/* Depth Bar */}
                                 <div 
                                    className="absolute top-0 right-0 bottom-0 bg-gradient-to-l from-green-500/20 to-green-500/5 transition-all duration-500" 
                                    style={{ width: `${depthPercent}%` }}
                                 ></div>
                                 <span className="text-green-400 relative z-10 font-medium">{order.price}</span>
                                 <span className="text-slate-400 relative z-10">{order.size}</span>
                                 <span className="text-slate-500 relative z-10 w-14 text-right">{order.total}</span>
                              </div>
                           );
                        })}
                     </div>
                  </div>
               </div>

               {/* Recent Trades Section - ENHANCED */}
               <div className="h-48 flex flex-col border-t border-white/10">
                  <div className="h-9 flex items-center justify-between px-3 border-b border-white/5 bg-[#080d15]">
                     <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">Recent Trades</span>
                     <span className="text-[9px] text-cyan-400 font-mono">{trades.length} trades</span>
                  </div>
                  <div className="flex justify-between text-[9px] text-slate-500 font-mono px-3 py-1 border-b border-white/5 bg-[#080d15]">
                     <span>Price</span>
                     <span>Amount</span>
                     <span>Time</span>
                  </div>
                  <div className="flex-1 overflow-hidden relative">
                     <div className="absolute inset-0 px-3 py-0.5 space-y-0 overflow-y-auto custom-scroll">
                        {trades.map((t, i) => (
                           <motion.div 
                              initial={{ opacity: 0, x: 15, backgroundColor: t.isBuy ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)' }}
                              animate={{ opacity: 1, x: 0, backgroundColor: 'transparent' }}
                              transition={{ duration: 0.3 }}
                              key={i + t.time} 
                              className="flex justify-between text-[10px] font-mono py-0.5 hover:bg-white/5 rounded px-0.5"
                           >
                              <span className={`font-medium ${t.isBuy ? 'text-green-400' : 'text-red-400'}`}>{t.price}</span>
                              <span className="text-slate-300">{t.amount}</span>
                              <span className="text-slate-500">{t.time}</span>
                           </motion.div>
                        ))}
                     </div>
                  </div>
               </div>

               {/* Order Entry Panel - ENHANCED */}
               <div className="border-t border-white/10 bg-[#080d15]">
                  {/* Tabs */}
                  <div className="flex border-b border-white/5">
                     {['Limit', 'Market', 'Stop'].map((tab, i) => (
                        <button 
                           key={tab}
                           className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-wide transition-colors ${
                              i === 0 
                                 ? 'text-cyan-400 border-b-2 border-cyan-500 bg-cyan-500/5' 
                                 : 'text-slate-500 hover:text-white'
                           }`}
                        >
                           {tab}
                        </button>
                     ))}
                  </div>
                  
                  {/* Order Form */}
                  <div className="p-3 space-y-3">
                     {/* Price Input */}
                     <div className="space-y-1">
                        <label className="text-[9px] text-slate-500 uppercase tracking-wide">Price (USDT)</label>
                        <div className="flex items-center bg-[#0b1221] border border-white/10 rounded overflow-hidden focus-within:border-cyan-500/50 transition-colors">
                           <button className="px-2 py-1.5 text-slate-400 hover:text-white hover:bg-white/5 transition-colors">−</button>
                           <input 
                              type="text" 
                              value={activeCandle.close.toFixed(2)} 
                              readOnly
                              className="flex-1 bg-transparent text-center text-sm font-mono text-white outline-none py-1.5"
                           />
                           <button className="px-2 py-1.5 text-slate-400 hover:text-white hover:bg-white/5 transition-colors">+</button>
                        </div>
                     </div>
                     
                     {/* Size Input */}
                     <div className="space-y-1">
                        <div className="flex justify-between">
                           <label className="text-[9px] text-slate-500 uppercase tracking-wide">Size (BTC)</label>
                           <span className="text-[9px] text-slate-400 font-mono">Avbl: 0.00 USDT</span>
                        </div>
                        <div className="flex items-center bg-[#0b1221] border border-white/10 rounded overflow-hidden focus-within:border-cyan-500/50 transition-colors">
                           <input 
                              type="text" 
                              placeholder="0.00"
                              className="flex-1 bg-transparent text-sm font-mono text-white outline-none py-1.5 px-3"
                           />
                           <span className="text-[10px] text-slate-500 pr-2">BTC</span>
                        </div>
                        {/* Size Slider */}
                        <div className="flex gap-1 pt-1">
                           {[25, 50, 75, 100].map(pct => (
                              <button key={pct} className="flex-1 py-1 text-[9px] text-slate-500 bg-white/5 hover:bg-cyan-500/20 hover:text-cyan-400 rounded transition-colors">
                                 {pct}%
                              </button>
                           ))}
                        </div>
                     </div>
                     
                     {/* Leverage Badge */}
                     <div className="flex items-center justify-between py-1">
                        <span className="text-[9px] text-slate-500 uppercase">Leverage</span>
                        <div className="flex items-center gap-1">
                           <button className="px-2 py-0.5 text-[10px] font-bold text-yellow-400 bg-yellow-500/10 border border-yellow-500/30 rounded hover:bg-yellow-500/20 transition-colors">
                              10x
                           </button>
                           <span className="text-[9px] text-slate-500">Cross</span>
                        </div>
                     </div>
                     
                     {/* Buy/Sell Buttons */}
                     <div className="flex gap-2 pt-1">
                        <button className="flex-1 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 text-white py-2.5 rounded text-xs font-bold transition-all shadow-lg shadow-green-900/30 hover:shadow-green-900/50">
                           Buy / Long
                        </button>
                        <button className="flex-1 bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 text-white py-2.5 rounded text-xs font-bold transition-all shadow-lg shadow-red-900/30 hover:shadow-red-900/50">
                           Sell / Short
                        </button>
                     </div>
                  </div>
               </div>

            </div>

          </div>
          
          {/* Reflection */}
          <div className="absolute top-full left-4 right-4 h-24 bg-gradient-to-b from-cyan-500/10 to-transparent blur-3xl opacity-50 rounded-b-xl pointer-events-none transform scale-y-[-1]"></div>

        </motion.div>
      </div>
    </section>
  );
};

export default Hero;