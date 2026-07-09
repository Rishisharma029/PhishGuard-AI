import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Mail, ArrowLeft } from 'lucide-react';
import { Input } from '@/components/ui/Inputs';
import { Button } from '@/components/ui/Button';
import toast from 'react-hot-toast';

export const VerifyEmailPage: React.FC = () => {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length < 4) {
      toast.error('Code must be at least 4 digits');
      return;
    }

    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsLoading(false);
    toast.success('Email address verified successfully!', {
      style: {
        background: '#111827',
        color: '#f8fafc',
        border: '1px solid #1e293b',
      },
    });
    navigate('/dashboard');
  };

  return (
    <div className="flex flex-col gap-6 select-none">
      <div className="flex flex-col gap-1.5 text-center">
        <h2 className="text-xl font-black text-slate-100 tracking-tight">Verify Credentials</h2>
        <p className="text-xs text-slate-400">Enter verification code sent to your email</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Verification Code"
          type="text"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          placeholder="123456"
          leftIcon={<Mail className="h-4 w-4" />}
          required
        />

        <Button
          type="submit"
          className="w-full mt-2"
          isLoading={isLoading}
          leftIcon={<ShieldCheck className="h-4 w-4" />}
        >
          Confirm Code
        </Button>
      </form>

      <div className="text-center text-xs text-slate-400 mt-2">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-primary hover:text-blue-400 font-semibold hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
        </Link>
      </div>
    </div>
  );
};
