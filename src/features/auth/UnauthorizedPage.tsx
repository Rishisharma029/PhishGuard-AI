import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export const UnauthorizedPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-bg-base flex flex-col items-center justify-center p-6 text-center select-none relative overflow-hidden">
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-danger/10 blur-[120px] pointer-events-none" />

      <div className="glass-panel max-w-md w-full p-8 rounded-3xl border-slate-800 flex flex-col items-center gap-5 relative z-10">
        <div className="p-4 bg-danger/10 text-danger border border-danger/20 rounded-full flex items-center justify-center animate-bounce">
          <Lock className="h-8 w-8" />
        </div>
        <h1 className="text-xl font-black text-slate-100 tracking-tight">Access Restricted</h1>
        <p className="text-xs text-slate-400 leading-relaxed">
          Your account role lacks sufficient privileges to access the administrator console. Contact the IT Sec Ops administrator for permission elevations.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/dashboard')}
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          className="mt-2"
        >
          Return to Dashboard
        </Button>
      </div>
    </div>
  );
};
