import React from 'react';

interface RiskGaugeProps {
  score: number; // 0 to 100
  size?: number;
}

export const RiskGauge: React.FC<RiskGaugeProps> = ({ score, size = 180 }) => {
  const radius = size * 0.4;
  const strokeWidth = size * 0.08;
  const circumference = 2 * Math.PI * radius;
  
  // Semicircle calculations: we want to only show 3/4 of the circle (270 degrees)
  const angleRange = 275;
  const strokeDashoffset = circumference - (score / 100) * (circumference * (angleRange / 360));
  const activeCircumference = circumference * (angleRange / 360);

// Status mapping
  const getStatus = (val: number) => {
    if (val < 20) return { label: 'SAFE', color: 'text-success-text', border: 'stroke-success', bg: 'bg-success-bg/30' };
    if (val < 40) return { label: 'LOW', color: 'text-info-text', border: 'stroke-info', bg: 'bg-info-bg/30' };
    if (val < 60) return { label: 'MEDIUM', color: 'text-warning-text', border: 'stroke-warning', bg: 'bg-warning-bg/30' };
    if (val < 80) return { label: 'HIGH', color: 'text-danger-text', border: 'stroke-danger', bg: 'bg-danger-bg/30' };
    return { label: 'CRITICAL', color: 'text-red-400', border: 'stroke-red-600', bg: 'bg-red-950/40' };
  };

  const status = getStatus(score);

  return (
    <div className="flex flex-col items-center justify-center select-none glass-panel p-8 rounded-dialog border border-slate-800/60 shadow-soft w-[240px] h-[240px] transition-all duration-300">
      <div className="relative" style={{ width: size, height: size }}>
        {/* SVG Circle Gauge */}
        <svg
          width={size}
          height={size}
          className="transform -rotate-225" // Rotates to center the 270 degree arc
        >
          {/* Background Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#1e293b" // slate-800
            strokeWidth={strokeWidth}
            strokeDasharray={`${activeCircumference} ${circumference}`}
            strokeLinecap="round"
          />
          {/* Active Color Fill */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            className={`${status.border} transition-all duration-1000 ease-out`}
            strokeWidth={strokeWidth}
            strokeDasharray={`${activeCircumference} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>

        {/* Central Text Metrics */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-black text-slate-100 tracking-tight">{score}</span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Threat Score</span>
          <span className={`text-[9px] font-black tracking-widest px-3 py-1 rounded-badge mt-2.5 ${status.color} ${status.bg} border border-current/25`}>
            {status.label}
          </span>
        </div>
      </div>
    </div>
  );
};
