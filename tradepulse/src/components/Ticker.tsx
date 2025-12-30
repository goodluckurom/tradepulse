import React from 'react';
import { MOCK_TICKER_DATA } from '../utils/constants';

const Ticker: React.FC<{isDark?: boolean}> = () => {
  // Triple the data to create a smooth infinite scroll illusion without gaps
  const tickerItems = [...MOCK_TICKER_DATA, ...MOCK_TICKER_DATA, ...MOCK_TICKER_DATA];

  return (
    <div className="w-full bg-void border-y border-cyan-500/20 py-3 relative z-30 overflow-hidden">
      
      {/* Fade Gradients for sides */}
      <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-void via-void/80 to-transparent z-10"></div>
      <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-void via-void/80 to-transparent z-10"></div>
      
      {/* Sliding Container */}
      <div className="flex w-max animate-scroll-left hover:[animation-play-state:paused]">
        {tickerItems.map((item, index) => (
          <div 
            key={`${item.symbol}-${index}`} 
            className="flex items-center space-x-4 px-8 border-r border-cyan-500/10 group cursor-pointer hover:bg-cyan-500/5 transition-colors"
          >
            <span className="font-bold text-slate-300 font-sans text-sm tracking-wider group-hover:text-white">{item.symbol}</span>
            <span className="text-cyan-400 font-mono font-medium text-sm text-glow">{item.price}</span>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${item.isUp ? 'bg-cyan-500/10 text-cyan-300' : 'bg-red-500/10 text-red-400'}`}>
              {item.change}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Ticker;