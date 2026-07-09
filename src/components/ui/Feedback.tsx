import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

// ---------------- ALERT COMPONENT ----------------
interface AlertProps {
  type?: 'success' | 'warning' | 'danger' | 'info';
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export const Alert: React.FC<AlertProps> = ({
  type = 'info',
  title,
  children,
  className = '',
}) => {
  const styles = {
    success: {
      bg: 'bg-success-bg border-success-border text-success-text',
      icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-success-text" />,
    },
    warning: {
      bg: 'bg-warning-bg border-warning-border text-warning-text',
      icon: <AlertTriangle className="h-5 w-5 shrink-0 text-warning-text" />,
    },
    danger: {
      bg: 'bg-danger-bg border-danger-border text-danger-text',
      icon: <AlertCircle className="h-5 w-5 shrink-0 text-danger-text" />,
    },
    info: {
      bg: 'bg-info-bg border-info-border text-info-text',
      icon: <Info className="h-5 w-5 shrink-0 text-info-text" />,
    },
  };

  return (
    <div className={`flex gap-3.5 p-4 border rounded-card ${styles[type].bg} ${className}`} role="alert">
      {styles[type].icon}
      <div className="flex flex-col gap-0.5 text-xs select-text">
        {title && <span className="font-bold text-slate-100 uppercase tracking-wider">{title}</span>}
        <div className="font-semibold leading-relaxed">{children}</div>
      </div>
    </div>
  );
};

// ---------------- SPINNER COMPONENT ----------------
interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const Spinner: React.FC<SpinnerProps> = ({ size = 'md', className = '' }) => {
  const sizes = {
    sm: 'h-4 w-4 border-2',
    md: 'h-8 w-8 border-3',
    lg: 'h-12 w-12 border-4',
  };

  return (
    <div className="flex items-center justify-center">
      <div
        className={`animate-spin rounded-full border-slate-800 border-t-primary ${sizes[size]} ${className}`}
        role="status"
      >
        <span className="sr-only">Loading...</span>
      </div>
    </div>
  );
};

// ---------------- SKELETON COMPONENT ----------------
interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'rect' | 'circle';
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '', variant = 'rect' }) => {
  const variantStyles = {
    text: 'h-4 w-full rounded',
    rect: 'h-12 w-full rounded-card',
    circle: 'h-12 w-12 rounded-full',
  };

  return (
    <div
      className={`animate-pulse bg-slate-850/60 ${variantStyles[variant]} ${className}`}
    />
  );
};
