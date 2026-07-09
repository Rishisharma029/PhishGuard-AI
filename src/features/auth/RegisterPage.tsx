import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Mail, Lock, ShieldCheck } from 'lucide-react';
import { useAuthStore } from './authStore';
import { Input, Checkbox } from '@/components/ui/Inputs';
import { Button } from '@/components/ui/Button';
import toast from 'react-hot-toast';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  agree: z.boolean().refine((val) => val === true, {
    message: 'You must accept the terms of service',
  }),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { register: registerUser, isLoading } = useAuthStore();

  const {
    register: registerField,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      agree: true,
    },
  });

  const onSubmit = async (data: RegisterFormValues) => {
    try {
      await registerUser(data.name, data.email);
      toast.success('Account created successfully!', {
        icon: '👋',
        style: {
          background: '#111827',
          color: '#f8fafc',
          border: '1px solid #1e293b',
        },
      });
      navigate('/dashboard');
    } catch (err) {
      toast.error('Registration failed.');
    }
  };

  return (
    <div className="flex flex-col gap-6 select-none">
      <div className="flex flex-col gap-1.5 text-center">
        <h2 className="text-xl font-black text-slate-100 tracking-tight">Create Portal Account</h2>
        <p className="text-xs text-slate-400">Join PhishGuard Threat Analysis Network</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input
          label="Full Name"
          type="text"
          placeholder="Jane Doe"
          leftIcon={<User className="h-4 w-4" />}
          error={errors.name?.message}
          required
          {...registerField('name')}
        />

        <Input
          label="Email Address"
          type="email"
          placeholder="jane.doe@company.com"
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

        <Checkbox
          label="I agree to audit policy & guidelines"
          error={errors.agree?.message}
          required
          {...registerField('agree')}
        />

        <Button
          type="submit"
          className="w-full mt-2"
          isLoading={isLoading}
          leftIcon={<ShieldCheck className="h-4 w-4" />}
        >
          Initialize Account
        </Button>
      </form>

      <div className="text-center text-xs text-slate-400 mt-2">
        Already have an account?{' '}
        <Link to="/login" className="text-primary hover:text-blue-400 font-semibold hover:underline">
          Sign In
        </Link>
      </div>
    </div>
  );
};
