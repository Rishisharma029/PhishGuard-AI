import React, { useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, Lock, LogIn } from 'lucide-react';
import { useAuthStore } from './authStore';
import type { UserRole } from './authStore';
import { Input, Select } from '@/components/ui/Inputs';
import { Button } from '@/components/ui/Button';
import toast from 'react-hot-toast';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['admin', 'officer', 'user'] as const),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, isLoading } = useAuthStore((state) => ({
    login: state.login,
    isLoading: state.isLoading,
  }));

  const {
    register: registerField,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      role: 'admin',
    },
  });

  // Handle demo bypass if redirect parameters are found
  useEffect(() => {
    if (searchParams.get('demo') === 'true') {
      setValue('email', 'alex.mercer@phishguard.ai');
      setValue('password', 'supersecure');
      setValue('role', 'admin');
    }
  }, [searchParams, setValue]);

  const onSubmit = async (data: LoginFormValues) => {
    try {
      await login(data.email, data.role);
      toast.success(`Welcome back, ${data.email.split('@')[0]}!`, {
        icon: '🔒',
        style: {
          background: '#111827',
          color: '#f8fafc',
          border: '1px solid #1e293b',
        },
      });
      navigate('/dashboard');
    } catch (err) {
      toast.error('Login failed. Please check credentials.');
    }
  };

  const fillDemo = (role: UserRole) => {
    setValue('email', `${role}@phishguard.ai`);
    setValue('password', 'password123');
    setValue('role', role);
  };

  return (
    <div className="flex flex-col gap-6 select-none">
      <div className="flex flex-col gap-1.5 text-center">
        <h2 className="text-xl font-black text-slate-100 tracking-tight">Access Secure Vault</h2>
        <p className="text-xs text-slate-400">Enter credentials or select a testing persona</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input
          label="Email Address"
          type="email"
          placeholder="officer@company.com"
          leftIcon={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          required
          {...registerField('email')}
        />

        <Input
          label="Password"
          type="password"
          placeholder="••••••••"
          leftIcon={<Lock className="h-4 w-4" />}
          error={errors.password?.message}
          required
          {...registerField('password')}
        />

        <Select
          label="Mock Testing Role"
          options={[
            { label: 'Administrator (All Access)', value: 'admin' },
            { label: 'Security Officer (Audit Operations)', value: 'officer' },
            { label: 'Guest User (Read Only)', value: 'user' },
          ]}
          error={errors.role?.message}
          {...registerField('role')}
        />

        <div className="flex justify-between items-center text-xs mt-1">
          <Link to="/forgot-password" className="text-slate-400 hover:text-slate-200 hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          className="w-full mt-2"
          isLoading={isLoading}
          leftIcon={<LogIn className="h-4 w-4" />}
        >
          Authenticate Session
        </Button>
      </form>

      {/* Persona Shortcuts for Testing */}
      <div className="flex flex-col gap-3 pt-4 border-t border-slate-800">
        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center">
          Quick Demo Bypass
        </span>
        <div className="flex gap-2 justify-center">
          <Button variant="outline" size="sm" className="text-[10px] py-1 px-2.5" onClick={() => fillDemo('admin')}>
            Admin
          </Button>
          <Button variant="outline" size="sm" className="text-[10px] py-1 px-2.5" onClick={() => fillDemo('officer')}>
            Officer
          </Button>
          <Button variant="outline" size="sm" className="text-[10px] py-1 px-2.5" onClick={() => fillDemo('user')}>
            Guest
          </Button>
        </div>
      </div>

      <div className="text-center text-xs text-slate-400 mt-2">
        Don't have an account?{' '}
        <Link to="/register" className="text-primary hover:text-blue-400 font-semibold hover:underline">
          Create Account
        </Link>
      </div>
    </div>
  );
};
