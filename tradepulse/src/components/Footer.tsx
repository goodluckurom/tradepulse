import React from 'react';
import { LogoIcon } from './Icons';

const Footer: React.FC = () => {
  return (
    <footer className="bg-void pt-20 pb-10 border-t border-cyan-500/10">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row justify-between items-center mb-16">
          <div className="flex flex-col items-center md:items-start space-y-4 mb-8 md:mb-0">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-cyan-950 rounded-lg border border-cyan-500/20">
                <LogoIcon className="w-6 h-6 text-cyan-400" />
              </div>
              <span className="text-2xl font-bold text-white tracking-tight">TradePulse</span>
            </div>
            <p className="text-sm text-slate-500 max-w-xs text-center md:text-left">
              Advanced terminal for the decentralized economy.
            </p>
          </div>
          
          <div className="flex space-x-8">
            {['Twitter', 'Discord', 'GitHub', 'Status'].map((item) => (
              <a key={item} href="#" className="text-slate-500 hover:text-cyan-400 transition-colors text-xs font-bold uppercase tracking-widest">
                {item}
              </a>
            ))}
          </div>
        </div>
        
        <div className="flex flex-col md:flex-row justify-between items-center pt-8 border-t border-cyan-500/10 text-slate-600 text-xs font-mono">
          <p>© 2024 TradePulse Technologies.</p>
          <div className="flex space-x-6 mt-4 md:mt-0">
            <a href="#" className="hover:text-cyan-400 transition-colors">PRIVACY</a>
            <a href="#" className="hover:text-cyan-400 transition-colors">TERMS</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;