import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { wsService, type Candle } from '../../services/websocket';
import { 
  calculateRSI, calculateMACD, calculateEMA, calculateSMA, calculateBollingerBands,
  calculateStochastic, calculateADX, calculateOBV, calculateIchimoku, calculateSupertrend,
  calculateParabolicSAR, calculateATR, calculateCCI, calculateWilliamsR
} from '../../utils/indicators';

interface MainChartProps {
  symbol: string;
  onPriceUpdate?: (price: number) => void;
}

type IndicatorType = 
  | 'ema' | 'sma' | 'bollinger' | 'ichimoku' | 'supertrend' | 'sar' // Overlays
  | 'rsi' | 'macd' | 'stoch' | 'adx' | 'obv' | 'cci' | 'williams'; // Subplots

type DrawingMode = 'none' | 'line' | 'hline' | 'fib';

const TIMEFRAMES = [
  { label: '1m', minutes: 1 },
  { label: '5m', minutes: 5 },
  { label: '15m', minutes: 15 },
  { label: '1H', minutes: 60 },
  { label: '4H', minutes: 240 },
  { label: '1D', minutes: 1440 },
  { label: '1W', minutes: 10080 },
];

interface ChartLine {
  id: string;
  type: DrawingMode;
  y1: number;
  y2?: number;
  x1?: number; // Time (timestamp)
  x2?: number; // Time (timestamp)
  price1?: number; // Price
  price2?: number; // Price
}

const MainChart: React.FC<MainChartProps> = ({ symbol, onPriceUpdate }) => {
  const [data, setData] = useState<Candle[]>([]);
  const [activeCandle, setActiveCandle] = useState<Candle | null>(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState(TIMEFRAMES[2]); // Default 15m
  const [crosshair, setCrosshair] = useState<{ x: number; y: number } | null>(null);
  const [indicators, setIndicators] = useState<IndicatorType[]>(['ema']);
  const [drawingMode, setDrawingMode] = useState<DrawingMode>('none');
  const [drawings, setDrawings] = useState<ChartLine[]>([]);
  const [showIndicatorMenu, setShowIndicatorMenu] = useState(false);
  
  // Navigation State
  const [scrollOffset, setScrollOffset] = useState(0); // 0 = latest, >0 = past
  const [zoomLevel, setZoomLevel] = useState(60); // Number of candles visible
  const [isDragging, setIsDragging] = useState(false);
  const [lastMouseX, setLastMouseX] = useState<number | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; time: number } | null>(null); // For drawing

  const chartRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Chart dimensions config
  const margin = { top: 20, right: 60, bottom: 30, left: 0 };
  const SUBPLOT_HEIGHT = 100;
  const MIN_MAIN_HEIGHT = 300;

  // Toggle indicators
  const toggleIndicator = (ind: IndicatorType) => {
    setIndicators(prev =>
      prev.includes(ind) ? prev.filter(i => i !== ind) : [...prev, ind]
    );
  };

  // Generate mock data based on timeframe
  // Uses a seeded pseudo-random generator for consistent data per symbol
  const generateData = useCallback((sym: string, tfIdx: number) => {
    const now = Date.now();
    const basePrice = sym === 'BTCUSDT' ? 42000 : sym === 'ETHUSDT' ? 2200 : sym === 'SOLUSDT' ? 95 : 10;
    const baseVol = basePrice * 0.003; // 0.3% of price as base volatility
    const volatility = baseVol * Math.sqrt(tfIdx + 1);
    let price = basePrice;
    
    // Simple seeded random for consistent data per symbol
    let seed = sym.split('').reduce((a, c) => a + c.charCodeAt(0), 0) + tfIdx * 1000;
    const seededRandom = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    
    return Array.from({ length: 1500 }, (_, i) => {
      const tf = TIMEFRAMES[tfIdx];
      const time = new Date(now - (1500 - i) * tf.minutes * 60000).getTime();
      
      // Strong mean reversion to keep prices stable
      const drift = (basePrice - price) / basePrice; // How far from base (-1 to 1)
      const reversionBias = drift * 0.5; // 50% pull toward base
      const direction = (seededRandom() + reversionBias) > 0.5 ? 1 : -1;
      
      const bodySize = seededRandom() * volatility * 0.5 + volatility * 0.2;
      
      const open = price;
      let close = price + direction * bodySize;
      
      // Hard clamp to prevent extreme drift (stay within ±5% of base)
      const minBound = basePrice * 0.95;
      const maxBound = basePrice * 1.05;
      close = Math.max(minBound, Math.min(maxBound, close));
      
      // Wicks should extend beyond the body
      const wickUp = seededRandom() * volatility * 0.3;
      const wickDown = seededRandom() * volatility * 0.3;
      const high = Math.min(maxBound, Math.max(open, close) + wickUp);
      const low = Math.max(minBound, Math.min(open, close) - wickDown);
      
      const volume = seededRandom() * 1000 + 500;
      
      // Update price for next candle with reversion
      price = close + (basePrice - close) * 0.15;
      
      return { symbol: sym, time: new Date(time).toISOString(), open, close, high, low, volume, is_closed: true } as Candle;
    });
  }, []);

  // Load data when symbol or timeframe changes
  useEffect(() => {
    const tfIndex = TIMEFRAMES.indexOf(selectedTimeframe);
    const newData = generateData(symbol, tfIndex);
    setData(newData);
    setActiveCandle(newData[newData.length - 1]);
    onPriceUpdate?.(newData[newData.length - 1].close);
    setScrollOffset(0);
    setDrawings([]); 
  }, [symbol, selectedTimeframe, generateData, onPriceUpdate]);

  // Subscribe to WebSocket (live updates)
  useEffect(() => {
    const unsubscribe = wsService.subscribe((newCandle) => {
      if (newCandle.symbol !== symbol) return;

      setActiveCandle(newCandle);
      onPriceUpdate?.(newCandle.close);

      setData((prev) => {
        const last = prev[prev.length - 1];
        if (new Date(last.time).getTime() === new Date(newCandle.time).getTime()) {
           const updated = [...prev];
           updated[updated.length - 1] = newCandle;
           return updated;
        } else {
           return [...prev, newCandle];
        }
      });
    });
    return () => unsubscribe();
  }, [symbol, onPriceUpdate]);

  if (data.length === 0 || !activeCandle) return <div className="h-full flex items-center justify-center text-slate-500">Loading...</div>;

  // --- Calculations ---
  
  // Dimensions
  const containerWidth = containerRef.current?.clientWidth || 800;
  const containerHeight = (containerRef.current?.clientHeight || 500);
  
  // Dynamic Height Logic
  const activeSubplots = indicators.filter(i => ['rsi', 'macd', 'stoch', 'adx', 'obv', 'cci', 'williams'].includes(i));
  const mainHeight = Math.max(MIN_MAIN_HEIGHT, containerHeight - margin.top - margin.bottom - (activeSubplots.length * SUBPLOT_HEIGHT));
  const totalContentHeight = mainHeight + margin.top + margin.bottom + (activeSubplots.length * SUBPLOT_HEIGHT);
  
  const innerWidth = containerWidth - margin.left - margin.right;
  
  // Viewport Data Logic
  const endIndex = data.length - scrollOffset;
  const startIndex = Math.max(0, endIndex - zoomLevel);
  const visibleData = data.slice(startIndex, endIndex);
  
  const candleWidth = innerWidth / visibleData.length;

  // Price Scale
  let maxPrice = Math.max(...visibleData.map(d => d.high)) * 1.001;
  let minPrice = Math.min(...visibleData.map(d => d.low)) * 0.999;
  const priceRange = maxPrice - minPrice || 1;

  // Coordinate mappers
  const getX = (indexInView: number) => margin.left + indexInView * candleWidth;
  
  const getY = (price: number) => margin.top + mainHeight - ((price - minPrice) / priceRange) * mainHeight;
  
  const getSubplotY = (subplotIdx: number, val: number, min: number, max: number) => {
    const base = margin.top + mainHeight + (subplotIdx * SUBPLOT_HEIGHT);
    const range = max - min || 1;
    const normalized = (val - min) / range;
    return base + SUBPLOT_HEIGHT - 10 - (normalized * (SUBPLOT_HEIGHT - 20)); // Margin inside subplot
  };
  
  const getPriceFromY = (y: number) => {
    if (y > margin.top + mainHeight) return 0;
    const chartY = y - margin.top;
    const pct = 1 - chartY / mainHeight;
    return minPrice + pct * priceRange;
  };

  const getTimeFromX = (x: number) => {
    const idx = Math.floor((x - margin.left) / candleWidth);
    const dataIdx = startIndex + idx;
    return data[dataIdx] ? new Date(data[dataIdx].time).getTime() : 0;
  };

  const getXFromTime = (time: number) => {
     for (let i = 0; i < visibleData.length; i++) {
        const t = new Date(visibleData[i].time).getTime();
        if (Math.abs(t - time) < 3000000) return getX(i) + candleWidth/2; 
     }
     return -1000;
  };

  // --- Indicator Calculations (on FULL data, then sliced) ---
  const buffer = 100;
  const calcStart = Math.max(0, startIndex - buffer);
  const calcSlice = data.slice(calcStart, endIndex);
  const sliceOffset = startIndex - calcStart; 
  
  const closes = calcSlice.map(d => d.close);
  const highs = calcSlice.map(d => d.high);
  const lows = calcSlice.map(d => d.low);
  const volumes = calcSlice.map(d => d.volume);

  // Overlays
  const ema20 = indicators.includes('ema') ? calculateEMA(closes, 20) : [];
  const sma50 = indicators.includes('sma') ? calculateSMA(closes, 50) : [];
  const bollinger = indicators.includes('bollinger') ? calculateBollingerBands(closes) : null;
  const ichimoku = indicators.includes('ichimoku') ? calculateIchimoku(highs, lows, closes) : null;
  const supertrend = indicators.includes('supertrend') ? calculateSupertrend(highs, lows, closes) : null;
  const sar = indicators.includes('sar') ? calculateParabolicSAR(highs, lows, closes) : [];

  // Subplots
  const subplotsRenderData = activeSubplots.map((type) => {
    let values: any;
    let min = 0, max = 100;
    
    switch(type) {
      case 'rsi': 
        values = calculateRSI(closes); min = 0; max = 100; break;
      case 'stoch': 
        values = calculateStochastic(highs, lows, closes); min = 0; max = 100; break;
      case 'macd':
        values = calculateMACD(closes);
        const visVals = [...values.macd, ...values.signal, ...values.histogram].slice(sliceOffset);
        const absMax = Math.max(...visVals.map(Math.abs), 0.0001); 
        max = absMax; min = -absMax;
        break;
      case 'adx':
        values = calculateADX(highs, lows, closes); min = 0; max = 60; break;
      case 'cci':
        values = calculateCCI(highs, lows, closes); min = -250; max = 250; break;
      case 'obv':
        values = calculateOBV(closes, volumes); 
        const visOBV = values.slice(sliceOffset);
        min = Math.min(...visOBV); max = Math.max(...visOBV); break;
      case 'williams':
        values = calculateWilliamsR(highs, lows, closes); min = -100; max = 0; break;
    }
    return { type, values, min, max };
  });

  // --- Interaction Handlers ---
  const handleMouseDown = (e: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const scrollTop = e.currentTarget.scrollTop || containerRef.current?.scrollTop || 0;
    const y = e.clientY - rect.top + scrollTop;

    const time = getTimeFromX(x);
    const price = getPriceFromY(y);

    if (drawingMode !== 'none') {
        if (drawingMode === 'hline') {
            setDrawings(prev => [...prev, { id: Date.now().toString(), type: 'hline', y1: 0, price1: price }]);
            setDrawingMode('none');
        } else if (drawingMode === 'fib') {
            const id = Date.now().toString();
            setDrawings(prev => [...prev, { id, type: 'fib', y1: 0, x1: time, price1: price, x2: time, price2: price }]);
            setDragStart({ x: e.clientX, time }); 
        }
        return;
    }

    setIsDragging(true);
    setLastMouseX(e.clientX);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const scrollTop = containerRef.current?.scrollTop || 0;
    const y = e.clientY - rect.top + scrollTop;
    
    if (x >= margin.left && x <= margin.left + innerWidth) {
        setCrosshair({ x: x + margin.left, y });
    } else {
        setCrosshair(null);
    }

    if (isDragging && lastMouseX !== null && drawingMode === 'none') {
        const diff = lastMouseX - e.clientX;
        const candlesShift = Math.round(diff / (candleWidth || 10));
        if (candlesShift !== 0) {
            setScrollOffset(prev => Math.max(0, Math.min(data.length - zoomLevel, prev + candlesShift)));
            setLastMouseX(e.clientX);
        }
    }

    if (dragStart && drawingMode === 'fib') {
        const time = getTimeFromX(x);
        const price = getPriceFromY(y);
        setDrawings(prev => {
            const last = prev[prev.length - 1];
            if (last && last.type === 'fib') {
                return [...prev.slice(0, -1), { ...last, x2: time, price2: price }];
            }
            return prev;
        });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setLastMouseX(null);
    if (drawingMode === 'fib') {
        setDragStart(null);
        setDrawingMode('none');
    }
  };
  
  const handleWheel = (e: React.WheelEvent) => {
      e.stopPropagation(); 
      const delta = e.deltaY > 0 ? 1 : -1;
      const newZoom = Math.max(20, Math.min(500, zoomLevel + delta * 5));
      setZoomLevel(newZoom);
  };

  // Rendering Helper
  const getVisiblePoints = (dataArr: number[]) => {
      const sliced = dataArr.slice(sliceOffset);
      if (sliced.length === 0) return '';
      return sliced.map((val, i) => {
          if (val === undefined || val === null || isNaN(val)) return null;
          return `${getX(i) + candleWidth / 2},${getY(val)}`;
      }).filter(Boolean).join(' L ');
  };
  
  const getVisibleSubplotPoints = (dataArr: number[], idx: number, min: number, max: number) => {
      if (!Array.isArray(dataArr)) return '';
      const sliced = dataArr.slice(sliceOffset);
      if (sliced.length === 0) return '';
      return sliced.map((val, i) => {
          if (val === undefined || val === null || isNaN(val)) return null;
          return `${getX(i) + candleWidth / 2},${getSubplotY(idx, val, min, max)}`;
      }).filter(Boolean).join(' L ');
  };

  return (
    <div className="h-full flex flex-col bg-[#0b1221]/60 rounded-xl border border-white/5 overflow-hidden">
      <div className="flex-none flex items-center justify-between px-3 py-1.5 border-b border-white/5 bg-[#0b1221] z-30">
        <div className="flex items-center gap-0.5">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf.label}
              onClick={() => setSelectedTimeframe(tf)}
              className={`px-2 py-1 text-[10px] font-bold rounded transition-all ${
                tf.label === selectedTimeframe.label
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                  : 'text-slate-500 hover:text-white hover:bg-white/5'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <button 
              onClick={() => setShowIndicatorMenu(!showIndicatorMenu)}
              className="flex items-center gap-1.5 px-3 py-1 rounded bg-white/5 hover:bg-white/10 text-xs text-white border border-white/10"
            >
               Indicators
            </button>
            {showIndicatorMenu && (
              <div className="absolute top-full mt-2 right-0 w-48 bg-[#0f172a] border border-white/10 rounded-lg shadow-xl z-50 p-2 grid grid-cols-1 gap-1 max-h-80 overflow-y-auto">
                <div className="text-[10px] font-bold text-slate-500 px-2 mt-1">OVERLAYS</div>
                {['ema', 'sma', 'bollinger', 'ichimoku', 'supertrend', 'sar'].map(id => (
                  <button key={id} onClick={() => toggleIndicator(id as IndicatorType)} 
                    className={`text-left px-2 py-1.5 text-xs rounded ${indicators.includes(id as any) ? 'bg-cyan-500/20 text-cyan-400' : 'text-slate-300 hover:bg-white/5'}`}>
                    {id.toUpperCase()}
                  </button>
                ))}
                <div className="text-[10px] font-bold text-slate-500 px-2 mt-2">OSCILLATORS</div>
                {['rsi', 'macd', 'stoch', 'adx', 'obv', 'cci'].map(id => (
                  <button key={id} onClick={() => toggleIndicator(id as IndicatorType)} 
                    className={`text-left px-2 py-1.5 text-xs rounded ${indicators.includes(id as any) ? 'bg-purple-500/20 text-purple-400' : 'text-slate-300 hover:bg-white/5'}`}>
                    {id.toUpperCase()}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="h-4 w-px bg-white/10"></div>
          <button onClick={() => setDrawingMode(drawingMode === 'fib' ? 'none' : 'fib')} className={`p-1.5 rounded ${drawingMode === 'fib' ? 'bg-cyan-500/20 text-cyan-400' : 'text-slate-400 hover:text-white'}`}>Fib</button>
          <button onClick={() => setDrawings([])} className="p-1.5 text-slate-400 hover:text-red-400">Clear</button>
        </div>
      </div>

      <div className="flex-1 relative overflow-hidden" ref={containerRef}>
         <div 
            className="w-full h-full overflow-y-auto overflow-x-hidden relative scrollbar-thin scrollbar-thumb-white/10"
         >
           <div 
             className="relative w-full"
             style={{ height: totalContentHeight }}
             onMouseDown={handleMouseDown}
             onMouseMove={handleMouseMove}
             onMouseUp={handleMouseUp}
             onMouseLeave={() => { setIsDragging(false); setCrosshair(null); }}
             onWheel={handleWheel}
           >
              <svg className="absolute inset-0 w-full h-full block">
                 {/* Grid */}
                 {Array.from({ length: 8 }, (_, i) => minPrice + i * (priceRange / 7)).map((p, i) => (
                    <line key={i} x1="0" y1={getY(p)} x2={containerWidth} y2={getY(p)} stroke="#1e293b" strokeWidth="1" />
                 ))}

                 {/* Clouds */}
                 {ichimoku && ichimoku.senkouSpanA.slice(sliceOffset).map((val, i) => {
                     if (isNaN(val)) return null;
                     const nextI = i + 1;
                     const bVal = ichimoku.senkouSpanB[sliceOffset + i];
                     const nextA = ichimoku.senkouSpanA[sliceOffset + nextI] || val;
                     const nextB = ichimoku.senkouSpanB[sliceOffset + nextI] || bVal;
                     if (undefined === nextA) return null;
                     
                     return (
                         <polygon 
                            key={i}
                            points={`${getX(i)},${getY(val)} ${getX(nextI)},${getY(nextA)} ${getX(nextI)},${getY(nextB)} ${getX(i)},${getY(bVal)}`}
                            fill={val > bVal ? "rgba(34, 197, 94, 0.1)" : "rgba(239, 68, 68, 0.1)"}
                         />
                     )
                 })}

                 {/* Candles */}
                 {visibleData.map((c, i) => {
                    const x = getX(i);
                    const open = Number(c.open);
                    const close = Number(c.close);
                    const high = Number(c.high);
                    const low = Number(c.low);
                    
                    const isUp = close >= open;
                    const color = isUp ? '#10b981' : '#ef4444';
                    const h = Math.abs(getY(open) - getY(close));
                    return (
                      <g key={i}>
                        <line x1={x + candleWidth/2} y1={getY(high)} x2={x + candleWidth/2} y2={getY(low)} stroke={color} strokeWidth="1" />
                        <rect x={x + 1} y={Math.min(getY(open), getY(close))} width={Math.max(1, candleWidth - 2)} height={Math.max(1, h)} fill={color} />
                      </g>
                    );
                 })}

                 {/* Overlays */}
                 {indicators.includes('ema') && <path d={`M ${getVisiblePoints(ema20)}`} fill="none" stroke="#06b6d4" strokeWidth="1.5" />}
                 {indicators.includes('sma') && <path d={`M ${getVisiblePoints(sma50)}`} fill="none" stroke="#f59e0b" strokeWidth="1.5" />}
                 {supertrend && <path d={`M ${getVisiblePoints(supertrend.supertrend)}`} fill="none" stroke="#ef4444" strokeWidth="1.5" />}
                 {bollinger && (
                    <>
                      <path d={`M ${getVisiblePoints(bollinger.upper)}`} fill="none" stroke="#22d3ee" strokeWidth="1" strokeDasharray="3 3" />
                      <path d={`M ${getVisiblePoints(bollinger.lower)}`} fill="none" stroke="#22d3ee" strokeWidth="1" strokeDasharray="3 3" />
                      <path d={`M ${getVisiblePoints(bollinger.middle)}`} fill="none" stroke="#22d3ee" strokeWidth="1" />
                    </>
                 )}
                 {sar && sar.slice(sliceOffset).map((val, i) => {
                     if (isNaN(val)) return null;
                     return <circle key={i} cx={getX(i) + candleWidth/2} cy={getY(val)} r="1.5" fill="#f472b6" />
                 })}
                 {/* Drawings */}
                 {drawings.map(d => {
                   if (d.type === 'hline') {
                      return <line key={d.id} x1="0" y1={getY(d.price1!)} x2={containerWidth} y2={getY(d.price1!)} stroke="#8b5cf6" strokeDasharray="4 4" />;
                   }
                   if (d.type === 'fib') {
                      const x1 = getXFromTime(d.x1!);
                      const x2 = getXFromTime(d.x2!);
                      const y1 = getY(d.price1!);
                      const y2 = getY(d.price2!);
                      if (x1 === -1000 || x2 === -1000) return null;
                      const range = d.price1! - d.price2!;
                      const levels = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
                      
                      return (
                        <g key={d.id}>
                          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fff" strokeWidth="1" strokeDasharray="2 2" />
                          {levels.map(l => {
                            const ly = getY(d.price2! + range * l);
                            return <line key={l} x1={Math.min(x1, x2)} y1={ly} x2={Math.max(x1, x2)} y2={ly} stroke={`hsl(${l * 100}, 70%, 50%)`} opacity="0.5" />;
                          })}
                        </g>
                      );
                   }
                   return null;
                 })}

                 {/* Subplots */}
                 {activeSubplots.map((type, idx) => {
                    const dataObj = subplotsRenderData.find(s => s.type === type);
                    if (!dataObj) return null;
                    const { values, min, max } = dataObj;
                    const base = margin.top + mainHeight + (idx * SUBPLOT_HEIGHT);
                    
                    return (
                      <g key={type}>
                         <line x1="0" y1={base} x2={containerWidth} y2={base} stroke="#334155" />
                         <text x="5" y={base + 15} fill="#94a3b8" fontSize="10" fontWeight="bold">{type.toUpperCase()}</text>
                         
                         { type === 'macd' ? (
                             <>
                               {values.histogram.slice(sliceOffset).map((h: number, i: number) => {
                                  if (isNaN(h)) return null;
                                  const y = getSubplotY(idx, h, min, max);
                                  const zeroY = getSubplotY(idx, 0, min, max);
                                  return <line key={i} x1={getX(i) + candleWidth/2} y1={zeroY} x2={getX(i) + candleWidth/2} y2={y} stroke={h >= 0 ? '#22c55e' : '#ef4444'} strokeWidth="2" opacity="0.6"/>
                               })}
                               <path d={`M ${getVisibleSubplotPoints(values.macd, idx, min, max)}`} fill="none" stroke="#3b82f6" strokeWidth="1" />
                               <path d={`M ${getVisibleSubplotPoints(values.signal, idx, min, max)}`} fill="none" stroke="#f97316" strokeWidth="1" />
                             </>
                         ) : type === 'stoch' ? (
                             <>
                               <path d={`M ${getVisibleSubplotPoints(values.k, idx, 0, 100)}`} fill="none" stroke="#3b82f6" strokeWidth="1" />
                               <path d={`M ${getVisibleSubplotPoints(values.d, idx, 0, 100)}`} fill="none" stroke="#f97316" strokeWidth="1" />
                               <line x1="0" y1={getSubplotY(idx, 80, 0, 100)} x2={containerWidth} y2={getSubplotY(idx, 80, 0, 100)} stroke="#ffffff" opacity="0.2" strokeDasharray="2 2" />
                               <line x1="0" y1={getSubplotY(idx, 20, 0, 100)} x2={containerWidth} y2={getSubplotY(idx, 20, 0, 100)} stroke="#ffffff" opacity="0.2" strokeDasharray="2 2" />
                             </>
                         ) : type === 'adx' ? (
                             <>
                               <path d={`M ${getVisibleSubplotPoints(values.adx, idx, min, max)}`} fill="none" stroke="#eab308" strokeWidth="1.5" />
                               <path d={`M ${getVisibleSubplotPoints(values.plusDI, idx, min, max)}`} fill="none" stroke="#22c55e" strokeWidth="1" opacity="0.7" />
                               <path d={`M ${getVisibleSubplotPoints(values.minusDI, idx, min, max)}`} fill="none" stroke="#ef4444" strokeWidth="1" opacity="0.7" />
                             </>
                         ) : (
                             // Simple Single Line Oscillators
                             <>
                               <path d={`M ${getVisibleSubplotPoints(values, idx, min, max)}`} fill="none" stroke="#a855f7" strokeWidth="1.5" />
                               {type === 'rsi' && (
                                   <>
                                     <line x1="0" y1={getSubplotY(idx, 70, 0, 100)} x2={containerWidth} y2={getSubplotY(idx, 70, 0, 100)} stroke="#ef4444" opacity="0.3" strokeDasharray="3 3"/>
                                     <line x1="0" y1={getSubplotY(idx, 30, 0, 100)} x2={containerWidth} y2={getSubplotY(idx, 30, 0, 100)} stroke="#22c55e" opacity="0.3" strokeDasharray="3 3"/>
                                   </>
                               )}
                             </>
                         )}
                      </g>
                    )
                 })}
              </svg>
           </div>
         </div>
         
         <div className="absolute right-0 top-0 bottom-0 w-[60px] pointer-events-none border-l border-white/5 bg-[#0b1221]/80 text-[10px] text-slate-400 font-mono z-40">
           {activeCandle && (
             <div className={`absolute right-0 px-1 py-0.5 text-white font-bold ${activeCandle.close >= activeCandle.open ? 'bg-green-500' : 'bg-red-500'}`} 
                  style={{ top: Math.min(containerHeight, Math.max(0, getY(activeCandle.close) - (containerRef.current?.scrollTop || 0))) }}> 
                {activeCandle.close.toFixed(2)}
             </div>
           )}
         </div>

         <div className="absolute left-0 right-[60px] bottom-0 h-[20px] bg-[#0b1221] border-t border-white/5 text-[10px] text-slate-500 font-mono flex items-center overflow-hidden z-40">
             {visibleData.filter((_, i) => i % Math.ceil(zoomLevel/5) === 0).map((c, i) => {
                  const idx = visibleData.indexOf(c);
                  return (
                     <div key={i} className="absolute transform -translate-x-1/2" style={{ left: getX(idx) + candleWidth/2 }}>
                        {new Date(c.time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                     </div>
                  )
             })}
         </div>
         
         {crosshair && (
           <div className="absolute left-0 bottom-[20px] bg-slate-800 text-white text-[10px] px-2 py-1 z-50 pointer-events-none" style={{ left: crosshair.x }}>
              {new Date(visibleData[Math.min(visibleData.length-1, Math.max(0, Math.floor((crosshair.x - margin.left) / candleWidth)))].time).toLocaleTimeString()}
           </div>
         )}
      </div>
    </div>
  );
};

export default MainChart;
