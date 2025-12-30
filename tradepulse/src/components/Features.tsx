import React from 'react';
import { motion } from 'framer-motion';
import { ZapIcon, ShieldIcon, CpuIcon, GlobeIcon } from './Icons';

const Features: React.FC = () => {
  return (
    <section id="platform" className="py-32 relative overflow-hidden">
      
      {/* Background Gradients */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-purple-900/20 blur-[100px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-cyan-900/20 blur-[100px] rounded-full pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <motion.h2 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-xs font-bold text-cyan-500 uppercase tracking-widest mb-4"
          >
            System Architecture
          </motion.h2>
          <motion.h3 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-4xl md:text-5xl font-bold text-white mb-6"
          >
            Engineered for <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">Dominance</span>
          </motion.h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Card 1 */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="md:col-span-2 p-8 rounded-2xl glass-card relative overflow-hidden group hover:border-cyan-500/30 transition-all duration-500"
          >
             {/* Holographic Gradient on Hover */}
             <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
             
             <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl group-hover:bg-cyan-500/20 transition-all"></div>
             <div className="relative z-10">
                <div className="w-12 h-12 bg-cyan-900/30 border border-cyan-500/30 rounded-lg flex items-center justify-center text-cyan-400 mb-6 shadow-[0_0_15px_rgba(6,182,212,0.2)] group-hover:scale-110 transition-transform">
                   <ZapIcon className="w-6 h-6" />
                </div>
                <h4 className="text-2xl font-bold text-white mb-4">Direct Binary Stream</h4>
                <p className="text-slate-400 leading-relaxed max-w-lg">
                   We bypass standard REST APIs. Our Go-based ingestion engine connects directly to exchange WebSocket feeds, parsing binary payloads in nanoseconds.
                </p>
             </div>
          </motion.div>

          {/* Card 2 */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="p-8 rounded-2xl glass-card relative overflow-hidden group hover:border-cyan-500/30 transition-all duration-500"
          >
             <div className="w-12 h-12 bg-cyan-900/30 border border-cyan-500/30 rounded-lg flex items-center justify-center text-cyan-400 mb-6 shadow-[0_0_15px_rgba(6,182,212,0.2)] group-hover:scale-110 transition-transform">
                <ShieldIcon className="w-6 h-6" />
             </div>
             <h4 className="text-xl font-bold text-white mb-3">Air-Gapped Core</h4>
             <p className="text-slate-400 text-sm leading-relaxed">
                Execution logic is isolated from the internet in secure memory enclaves.
             </p>
          </motion.div>

          {/* Card 3 */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="p-8 rounded-2xl glass-card relative overflow-hidden group hover:border-cyan-500/30 transition-all duration-500"
          >
             <div className="w-12 h-12 bg-cyan-900/30 border border-cyan-500/30 rounded-lg flex items-center justify-center text-cyan-400 mb-6 shadow-[0_0_15px_rgba(6,182,212,0.2)] group-hover:scale-110 transition-transform">
                <CpuIcon className="w-6 h-6" />
             </div>
             <h4 className="text-xl font-bold text-white mb-3">Smart Routing</h4>
             <p className="text-slate-400 text-sm leading-relaxed">
                Automatic order splitting across multiple liquidity venues.
             </p>
          </motion.div>

           {/* Card 4 */}
           <motion.div 
             initial={{ opacity: 0, y: 20 }}
             whileInView={{ opacity: 1, y: 0 }}
             viewport={{ once: true }}
             transition={{ delay: 0.3 }}
             className="md:col-span-2 p-8 rounded-2xl glass-card relative overflow-hidden group flex items-center justify-between hover:border-cyan-500/30 transition-all duration-500"
           >
              <div className="relative z-10 max-w-md">
                 <div className="w-12 h-12 bg-cyan-900/30 border border-cyan-500/30 rounded-lg flex items-center justify-center text-cyan-400 mb-6 shadow-[0_0_15px_rgba(6,182,212,0.2)] group-hover:scale-110 transition-transform">
                    <GlobeIcon className="w-6 h-6" />
                 </div>
                 <h4 className="text-2xl font-bold text-white mb-3">Global Edge Network</h4>
                 <p className="text-slate-400">
                    24 Points of Presence worldwide ensure your connection is always local.
                 </p>
              </div>
              
              {/* Decorative Map Grid */}
              <div className="absolute right-0 top-0 bottom-0 w-1/2 opacity-20 hidden md:block">
                 <div className="w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-cyan-500/20 to-transparent"></div>
                 <div className="absolute inset-0 bg-cyber-grid"></div>
              </div>
           </motion.div>
           
        </div>
      </div>
    </section>
  );
};

export default Features;