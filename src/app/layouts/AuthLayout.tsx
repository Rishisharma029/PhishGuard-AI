import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

export const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-bg-base relative flex items-center justify-center p-4 overflow-hidden select-none">
      {/* Visual background glows */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-accent/5 blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md flex flex-col gap-6 relative z-10">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <Link to="/" className="inline-flex items-center gap-2 px-3 py-2 bg-slate-900 border border-slate-800 rounded-2xl hover:border-slate-700 transition-colors">
            <ShieldAlert className="h-6 w-6 text-accent" />
            <span className="text-sm font-black text-slate-100 tracking-wider">PHISHGUARD AI</span>
          </Link>
        </div>

        {/* Content Panel */}
        <div className="glass-panel rounded-3xl p-8 shadow-2xl border-slate-800/60">
          <Outlet />
        </div>
      </div>
    </div>
  );
};
