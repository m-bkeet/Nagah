import React from 'react';

export type StatusType = 'online' | 'offline' | 'warning' | 'busy' | 'locked' | 'neutral';

export interface StatusIndicatorProps {
  status: StatusType;
  label?: string;
  pulse?: boolean;
  className?: string;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  status,
  label,
  pulse = false,
  className = '',
}) => {
  const dotColor = {
    online: 'bg-emerald-500',
    offline: 'bg-slate-400',
    warning: 'bg-amber-500',
    busy: 'bg-violet-600',
    locked: 'bg-rose-500',
    neutral: 'bg-slate-400',
  }[status];

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className="relative flex h-2 w-2">
        {pulse && (
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${dotColor}`}
          />
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${dotColor}`} />
      </span>
      {label && <span className="text-xs font-medium text-slate-700 select-none">{label}</span>}
    </div>
  );
};
