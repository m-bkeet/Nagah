import React from 'react';

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  badgeText?: string;
  badgeVariant?: 'primary' | 'accent' | 'success' | 'warning' | 'neutral';
  action?: React.ReactNode;
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  badgeText,
  badgeVariant = 'primary',
  action,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 mb-5 ${className}`}
    >
      <div className="space-y-0.5">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-extrabold tracking-tight text-white">{title}</h2>
          {badgeText && (
            <span
              className={`text-[11px] px-2.5 py-0.5 rounded-md font-bold ${
                badgeVariant === 'accent'
                  ? 'bg-amber-950/80 text-amber-300 border border-amber-800'
                  : badgeVariant === 'success'
                  ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800'
                  : badgeVariant === 'warning'
                  ? 'bg-amber-950/80 text-amber-300 border border-amber-800'
                  : 'bg-purple-950/80 text-purple-300 border border-purple-800'
              }`}
            >
              {badgeText}
            </span>
          )}
        </div>
        {subtitle && <p className="text-xs text-slate-400 max-w-2xl">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
    </div>
  );
};
