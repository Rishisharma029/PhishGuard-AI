import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, HelpCircle, ArrowLeft } from 'lucide-react';
import { Input } from '@/components/ui/Inputs';
import { Button } from '@/components/ui/Button';
import toast from 'react-hot-toast';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    setIsLoading(false);
    setSubmitted(true);
    toast.success('Recovery link dispatched to ' + email, {
      style: {
        background: '#111827',
        color: '#f8fafc',
        border: '1px solid #1e293b',
      },
    });
  };

  return (
    <div className="flex flex-col gap-6 select-none">
      <div className="flex flex-col gap-1.5 text-center">
        <h2 className="text-xl font-black text-slate-100 tracking-tight">Recover Account</h2>
        <p className="text-xs text-slate-400">Request password resetting link</p>
      </div>

      {!submitted ? (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="Registered Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="officer@company.com"
            leftIcon={<Mail className="h-4 w-4" />}
            required
          />

          <Button
            type="submit"
            className="w-full mt-2"
            isLoading={isLoading}
            leftIcon={<HelpCircle className="h-4 w-4" />}
          >
            Email Recovery Link
          </Button>
        </form>
      ) : (
        <div className="flex flex-col gap-4 text-center">
          <div className="p-4 bg-primary/10 border border-primary/20 text-primary rounded-2xl text-xs leading-relaxed">
            A password recovery link has been dispatched to <strong className="text-slate-100">{email}</strong>. Please check your inbox and spam folders.
          </div>
          <Button variant="outline" size="sm" onClick={() => setSubmitted(false)} className="mt-2">
            Resend Email
          </Button>
        </div>
      )}

      <div className="text-center text-xs text-slate-400 mt-2">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-primary hover:text-blue-400 font-semibold hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
        </Link>
      </div>
    </div>
  );
};
