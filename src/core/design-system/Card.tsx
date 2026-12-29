import React from 'react';

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'elevated' | 'glass' | 'highlight';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  variant = 'default',
  padding = 'md',
}) => {
  const variantStyles = {
    default: 'bg-[#0f172a] border border-slate-800 text-slate-100 shadow-xl',
    elevated: 'bg-[#131c31] border border-slate-800 shadow-2xl text-slate-100',
    glass: 'bg-[#0f172a]/90 backdrop-blur-md border border-slate-800 text-slate-100 shadow-xl',
    highlight: 'bg-gradient-to-b from-[#131c31] to-[#0f172a] border border-purple-500/30 text-slate-100 shadow-xl',
  };

  const paddingStyles = {
    none: 'p-0',
    sm: 'p-3 sm:p-4',
    md: 'p-4 sm:p-5',
    lg: 'p-5 sm:p-6',
  };

  return (
    <div
      className={`rounded-2xl transition-all duration-150 ${variantStyles[variant]} ${paddingStyles[padding]} ${className}`}
    >
      {children}
    </div>
  );
};
