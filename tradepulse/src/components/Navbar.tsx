import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { LogoIcon } from './Icons';
import { NAV_ITEMS } from '../utils/constants';

const Navbar: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? 'py-4 bg-void/80 backdrop-blur-md border-b border-cyan-500/10' : 'py-8 bg-transparent'}`}>
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between">
          
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-3 group cursor-pointer">
            <div className="relative">
              <div className="absolute inset-0 bg-cyan-500 blur-lg opacity-20 group-hover:opacity-40 transition-opacity"></div>
              <LogoIcon className="w-8 h-8 text-cyan-400 relative z-10" />
            </div>
            <span className="text-xl font-bold font-sans tracking-tight text-white">
              TradePulse
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center space-x-10">
            {NAV_ITEMS.map((item) => (
              <a 
                key={item.label} 
                href={item.href}
                className="text-xs font-medium text-slate-400 hover:text-cyan-400 transition-colors uppercase tracking-widest"
              >
                {item.label}
              </a>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-4">
            <Link 
              to="/login" 
              className="text-slate-400 hover:text-white text-sm font-medium transition-colors hidden sm:block"
            >
              Log In
            </Link>
            <Link 
              to="/register" 
              className="bg-cyan-500/10 border border-cyan-500/50 hover:bg-cyan-500 hover:text-void text-cyan-400 px-6 py-2.5 rounded text-xs font-bold uppercase tracking-wider transition-all duration-300 shadow-[0_0_15px_rgba(6,182,212,0.1)] hover:shadow-[0_0_20px_rgba(6,182,212,0.4)]"
            >
              Get Started
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
