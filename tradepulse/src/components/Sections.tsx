import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LockIcon, ArrowRightIcon } from './Icons';

export const SecuritySection: React.FC = () => {
  return (
    <section className="py-32 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-16 items-center relative z-10">
        
        <motion.div 
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
        >
          <div className="inline-flex items-center space-x-2 bg-cyan-500/10 border border-cyan-500/20 rounded-full px-4 py-1.5 mb-6 shadow-[0_0_10px_rgba(34,211,238,0.1)]">
             <LockIcon className="w-3 h-3 text-cyan-400" />
             <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">Military Grade Encryption</span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6 leading-tight">
            Fortress <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-white">Architecture</span>
          </h2>
          <p className="text-slate-400 text-lg leading-relaxed mb-8">
            Built on a zero-trust model. Your API keys are encrypted using hardware security modules (HSM) and never leave our secure enclave.
          </p>
          <ul className="space-y-4">
             {['SOC 2 Type II Certified', 'AES-256 Encryption', 'Real-time Threat Detection'].map((item, i) => (
               <li key={i} className="flex items-center space-x-3 text-slate-300 group">
                  <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full group-hover:scale-150 transition-transform shadow-[0_0_5px_#22d3ee]"></div>
                  <span className="group-hover:text-cyan-300 transition-colors">{item}</span>
               </li>
             ))}
          </ul>
        </motion.div>

        <motion.div 
           initial={{ opacity: 0, scale: 0.9 }}
           whileInView={{ opacity: 1, scale: 1 }}
           viewport={{ once: true }}
           className="relative flex justify-center"
        >
          {/* Animated Glows */}
          <div className="absolute inset-0 bg-cyan-500/20 blur-[100px] rounded-full animate-pulse-fast"></div>
          
          {/* 3D Lock Visual */}
          <div className="relative z-10 w-72 h-72 border border-cyan-500/30 bg-abyss/40 backdrop-blur-xl rounded-2xl flex items-center justify-center shadow-[0_0_40px_-10px_rgba(34,211,238,0.3)] group overflow-hidden">
             
             {/* Scanline */}
             <div className="absolute top-0 w-full h-1 bg-cyan-400/50 shadow-[0_0_15px_#22d3ee] animate-scan opacity-50"></div>
             
             <LockIcon className="w-24 h-24 text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.5)] transform group-hover:scale-110 transition-transform duration-500" />
             
             {/* Tech Corners */}
             <div className="absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-cyan-500"></div>
             <div className="absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-cyan-500"></div>
             <div className="absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-cyan-500"></div>
             <div className="absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-cyan-500"></div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export const CTASection: React.FC = () => {
  return (
    <section className="py-32 px-6 relative overflow-hidden border-t border-cyan-500/10">
      
      {/* Dynamic Background */}
      <div className="absolute inset-0 bg-cyber-grid opacity-20"></div>
      <div className="absolute inset-0 bg-gradient-to-b from-void via-void/90 to-cyan-900/20"></div>

      <div className="max-w-4xl mx-auto text-center relative z-10 glass-card p-16 rounded-3xl border-t border-cyan-500/20 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.5)]">
        <h2 className="text-5xl md:text-6xl font-bold text-white mb-6 tracking-tight">Initialize Sequence</h2>
        <p className="text-xl text-slate-400 mb-10 max-w-2xl mx-auto">
          Join the elite. Access the next generation trading terminal. <br/>
          <span className="text-cyan-400 font-mono text-sm mt-2 block">SYSTEM_STATUS: READY</span>
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link 
            to="/register" 
            className="px-10 py-4 bg-cyan-500 hover:bg-cyan-400 text-void font-bold rounded-lg transition-all shadow-[0_0_20px_rgba(6,182,212,0.4)] hover:shadow-[0_0_30px_rgba(6,182,212,0.6)] uppercase tracking-widest text-xs flex items-center justify-center whitespace-nowrap group"
          >
            <span>Create Account</span>
            <ArrowRightIcon className="w-4 h-4 ml-2 transform group-hover:translate-x-1 transition-transform"/>
          </Link>
          <Link 
            to="/login" 
            className="px-10 py-4 border border-cyan-500/30 hover:bg-cyan-500/10 text-cyan-400 font-mono text-sm rounded-lg transition-all backdrop-blur-sm"
          >
            Sign In
          </Link>
        </div>
      </div>
    </section>
  );
};
