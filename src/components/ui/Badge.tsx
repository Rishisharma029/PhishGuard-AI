import React from 'react';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'ghost';
  showDot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'secondary',
  showDot = false,
  className = '',
  ...props
}) => {
  const baseStyles = 'inline-flex items-center gap-1.5 px-3 py-0.5 rounded-badge text-[10px] font-black uppercase tracking-wider transition-all select-none border';
  
  const variants = {
    primary: 'bg-primary/15 text-blue-200 border-primary/30',
    secondary: 'bg-slate-800 text-slate-300 border-slate-700/50',
    accent: 'bg-accent/15 text-cyan-300 border-accent/30',
    success: 'bg-success-bg text-success-text border-success-border',
    warning: 'bg-warning-bg text-warning-text border-warning-border',
    danger: 'bg-danger-bg text-danger-text border-danger-border',
    info: 'bg-info-bg text-info-text border-info-border',
    ghost: 'bg-transparent text-slate-400 border-slate-800',
  };

  const dotColors = {
    primary: 'bg-primary',
    secondary: 'bg-slate-400',
    accent: 'bg-accent',
    success: 'bg-success-text',
    warning: 'bg-warning-text',
    danger: 'bg-danger-text',
    info: 'bg-info-text',
    ghost: 'bg-slate-600',
  };

  return (
    <span className={`${baseStyles} ${variants[variant]} ${className}`} {...props}>
      {showDot && <span className={`h-1.5 w-1.5 rounded-full ${dotColors[variant]} shrink-0`} />}
      {children}
    </span>
  );
};
