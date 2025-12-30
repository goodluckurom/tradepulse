import React, { useEffect, useRef } from 'react';
import { motion, useInView, useMotionValue, useSpring } from 'framer-motion';

// Component to handle number counting animation
const Counter = ({ value, prefix = "", suffix = "" }: { value: number, prefix?: string, suffix?: string }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(0);
  const springValue = useSpring(motionValue, { damping: 50, stiffness: 400 });
  const isInView = useInView(ref, { once: true, margin: "-50px" });

  useEffect(() => {
    if (isInView) {
      motionValue.set(value);
    }
  }, [motionValue, isInView, value]);

  useEffect(() => {
    springValue.on("change", (latest) => {
      if (ref.current) {
        const formatted = latest.toFixed(value % 1 === 0 ? 0 : 1); 
        ref.current.textContent = `${prefix}${formatted}${suffix}`;
      }
    });
  }, [springValue, value, prefix, suffix]);

  return <span ref={ref} />;
};

const Metrics: React.FC = () => {
  const metrics = [
    { label: "24h Volume", value: 42.8, prefix: "$", suffix: "B", sub: "+12%" },
    { label: "Execution Speed", value: 12, prefix: "< ", suffix: "ms", sub: "Global Avg" },
    { label: "Active Nodes", value: 8240, prefix: "", suffix: "", sub: "Worldwide" },
    { label: "Uptime", value: 99.9, prefix: "", suffix: "%", sub: "Guaranteed" },
  ];

  return (
    <div className="w-full bg-abyss/80 backdrop-blur-md border-b border-cyan-500/10 py-12 relative z-20">
      <div className="absolute inset-0 bg-cyber-grid opacity-10"></div>
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
        {metrics.map((m, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
            className="text-center relative p-4 rounded-xl hover:bg-white/5 transition-colors group cursor-default"
          >
            {/* Divider */}
            {i !== 0 && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-px h-8 bg-cyan-500/20 hidden md:block"></div>}
            
            <div className="flex items-center justify-center space-x-2 mb-2">
               <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse"></div>
               <div className="text-[10px] font-bold text-cyan-500 uppercase tracking-widest">{m.label}</div>
            </div>
            <div className="text-3xl font-mono font-bold text-white mb-1 tracking-tighter group-hover:text-cyan-400 transition-colors">
               <Counter value={m.value} prefix={m.prefix} suffix={m.suffix} />
            </div>
            <div className="text-xs text-slate-500 font-mono group-hover:text-white transition-colors">{m.sub}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default Metrics;