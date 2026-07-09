import React from 'react';
import { Card, CardBody } from './Card';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
    label?: string;
  };
  color?: 'primary' | 'success' | 'warning' | 'danger' | 'accent';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon,
  trend,
  color = 'primary',
}) => {
  const borderColors = {
    primary: 'border-l-primary',
    success: 'border-l-success',
    warning: 'border-l-warning',
    danger: 'border-l-danger',
    accent: 'border-l-accent',
  };

  const bgGradient = {
    primary: 'hover:bg-primary/5',
    success: 'hover:bg-success/5',
    warning: 'hover:bg-warning/5',
    danger: 'hover:bg-danger/5',
    accent: 'hover:bg-accent/5',
  };

  return (
    <Card className={`border-l-4 ${borderColors[color]} ${bgGradient[color]} transition-colors duration-300`}>
      <CardBody className="flex justify-between items-start gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{title}</span>
          <span className="text-2xl font-black text-slate-100 tracking-tight mt-1">{value}</span>
          
          {trend && (
            <div className="flex items-center gap-1.5 mt-2.5">
              <span
                className={`inline-flex items-center text-xs font-semibold px-1.5 py-0.5 rounded-md ${
                  trend.isPositive
                    ? 'text-success bg-success/10'
                    : 'text-danger bg-danger/10'
                }`}
              >
                {trend.isPositive ? (
                  <ArrowUpRight className="h-3.5 w-3.5 mr-0.5 shrink-0" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5 mr-0.5 shrink-0" />
                )}
                {trend.value}%
              </span>
              <span className="text-[10px] text-slate-400 font-medium">
                {trend.label || 'since last week'}
              </span>
            </div>
          )}
        </div>
        <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 text-slate-300 flex items-center justify-center shrink-0">
          {icon}
        </div>
      </CardBody>
    </Card>
  );
};
