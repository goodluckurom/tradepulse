import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import Ticker from '../components/Ticker';
import Metrics from '../components/Metrics';
import { SecuritySection, CTASection } from '../components/Sections';
import Footer from '../components/Footer';
import Features from '../components/Features';
import StarField from '../components/Starfields';

export default function Landing() {
  return (
    <div className="min-h-screen font-sans bg-obsidian text-slate-200 selection:bg-cyan-500/30 selection:text-cyan-200 overflow-x-hidden relative">
      {/* Global Backgrounds */}
      <div className="fixed inset-0 z-0">
        <StarField />
        <div className="absolute inset-0 bg-cyber-grid opacity-20 pointer-events-none transform perspective-1000 rotateX(60deg) scale(2) translate-y-1/2"></div>
      </div>

      <Navbar />
      <main className="relative z-10">
        <Hero />
        <Ticker isDark={true} />
        <Metrics />
        <Features />
        <SecuritySection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}

