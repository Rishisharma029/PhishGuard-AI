import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ShieldAlert, Cpu, BarChart3, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-bg-base relative overflow-hidden select-none flex flex-col justify-between">
      {/* Visual background ambient lights */}
      <div className="absolute top-[-25%] left-[-15%] w-[60%] h-[60%] rounded-full bg-primary/10 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-15%] w-[60%] h-[60%] rounded-full bg-accent/5 blur-[130px] pointer-events-none" />

      {/* Header Navbar */}
      <header className="container mx-auto px-6 h-20 flex items-center justify-between z-10 shrink-0">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-6 w-6 text-accent" />
          <span className="text-sm font-black text-slate-100 tracking-wider">PHISHGUARD AI</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/login">
            <Button variant="ghost" size="sm">Sign In</Button>
          </Link>
          <Link to="/register">
            <Button variant="accent" size="sm">Get Started</Button>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-6 py-12 md:py-24 grow flex flex-col items-center justify-center gap-12 z-10">
        <div className="text-center flex flex-col items-center gap-5 max-w-3xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold text-accent bg-accent/10 border border-accent/20 tracking-widest uppercase">
            <Cpu className="h-3 w-3" /> Next-Gen Neural Classifiers
          </span>
          <h1 className="text-4xl md:text-6xl font-black text-slate-100 tracking-tight leading-none">
            Detect and Block <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Phishing Threats</span> in Real Time
          </h1>
          <p className="text-slate-400 text-sm md:text-base max-w-xl leading-relaxed mt-2">
            Empower your security teams with advanced deep learning models that evaluate website layouts, domains, and certificates for threat evasion signatures.
          </p>
          <div className="flex flex-wrap gap-4 justify-center mt-4">
            <Link to="/login">
              <Button size="lg" rightIcon={<ArrowRight className="h-4.5 w-4.5" />}>
                Launch Dashboard
              </Button>
            </Link>
            <Link to="/login?demo=true">
              <Button size="lg" variant="outline">
                Explore Demo Scans
              </Button>
            </Link>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl mt-8">
          <div className="glass-panel p-6 rounded-2xl flex flex-col gap-3">
            <div className="p-2.5 bg-primary/10 text-primary border border-primary/20 rounded-xl w-fit">
              <Cpu className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-200">AI Explanations</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Provides detailed breakdown analysis of lexical, structural, and image similarity features flagged by deep neural networks.
            </p>
          </div>

          <div className="glass-panel p-6 rounded-2xl flex flex-col gap-3">
            <div className="p-2.5 bg-accent/10 text-accent border border-accent/20 rounded-xl w-fit">
              <BarChart3 className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-200">Real-time Metrics</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Monitor phishing outbreaks, targeted brand campaigns, and suspicious registrar surges from an intuitive center.
            </p>
          </div>

          <div className="glass-panel p-6 rounded-2xl flex flex-col gap-3">
            <div className="p-2.5 bg-success/10 text-success border border-success/20 rounded-xl w-fit">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-200">System Governance</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Edit whitelists/blacklists, monitor classifier accuracy latency, inspect audit trails, and manage security officer permissions.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="h-16 border-t border-slate-800/80 flex items-center justify-center text-center px-6 shrink-0 z-10 bg-slate-900/10">
        <span className="text-[10px] text-slate-500 font-semibold tracking-wider">
          © 2026 PHISHGUARD AI INC. ENTERPRISE THREAT INTELLIGENCE PORTAL.
        </span>
      </footer>
    </div>
  );
};
