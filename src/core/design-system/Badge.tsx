import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral' | 'accent';
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  className = '',
}) => {
  const variantStyles = {
    primary: 'bg-purple-950/80 text-purple-300 border border-purple-800',
    accent: 'bg-amber-950/80 text-amber-300 border border-amber-800',
    success: 'bg-emerald-950/80 text-emerald-300 border border-emerald-800',
    warning: 'bg-amber-950/80 text-amber-300 border border-amber-800',
    danger: 'bg-rose-950/80 text-rose-300 border border-rose-800',
    neutral: 'bg-slate-800 text-slate-200 border border-slate-700',
  };

  const sizeStyles = {
    sm: 'px-2 py-0.5 text-[11px] font-medium',
    md: 'px-2.5 py-1 text-xs font-semibold',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg whitespace-nowrap transition-colors ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {children}
    </span>
  );
};
