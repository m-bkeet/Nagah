import React from 'react';

interface Button3DProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'indigo' | 'amber' | 'neutral' | 'purple';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  children: React.ReactNode;
  className?: string;
}

export const Button3D: React.FC<Button3DProps> = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  children,
  className = '',
  ...props
}) => {
  // Using box-shadow for a much smoother and organic 3D press effect.
  // When active, the box-shadow is reduced and the button translates down.
  const baseClasses = "relative inline-flex items-center justify-center gap-2 font-bold transition-all duration-200 ease-out disabled:opacity-50 disabled:cursor-not-allowed hover:brightness-110 active:brightness-95";
  
  // Notice we use text-[color] for icon inheritance and precise shadow colors.
  const variants = {
    primary: "bg-[#2563eb] text-white rounded-xl shadow-[0_5px_0_#1e40af,0_10px_15px_-3px_rgba(37,99,235,0.3)] active:shadow-[0_0px_0_#1e40af,0_0px_0px_0px_rgba(37,99,235,0)] active:translate-y-[5px]",
    secondary: "bg-[#334155] text-slate-100 rounded-xl shadow-[0_5px_0_#0f172a,0_10px_15px_-3px_rgba(15,23,42,0.4)] active:shadow-[0_0px_0_#0f172a,0_0px_0px_0px_rgba(0,0,0,0)] active:translate-y-[5px]",
    neutral: "bg-[#1e293b] text-slate-300 rounded-xl shadow-[0_5px_0_#020617,0_10px_15px_-3px_rgba(2,6,23,0.5)] border border-slate-700/50 active:shadow-[0_0px_0_#020617,0_0px_0px_0px_rgba(0,0,0,0)] active:translate-y-[5px]",
    success: "bg-[#059669] text-white rounded-xl shadow-[0_5px_0_#064e3b,0_10px_15px_-3px_rgba(5,150,105,0.3)] active:shadow-[0_0px_0_#064e3b,0_0px_0px_0px_rgba(5,150,105,0)] active:translate-y-[5px]",
    danger: "bg-[#e11d48] text-white rounded-xl shadow-[0_5px_0_#881337,0_10px_15px_-3px_rgba(225,29,72,0.3)] active:shadow-[0_0px_0_#881337,0_0px_0px_0px_rgba(225,29,72,0)] active:translate-y-[5px]",
    indigo: "bg-[#4f46e5] text-white rounded-xl shadow-[0_5px_0_#312e81,0_10px_15px_-3px_rgba(79,70,229,0.3)] active:shadow-[0_0px_0_#312e81,0_0px_0px_0px_rgba(79,70,229,0)] active:translate-y-[5px]",
    purple: "bg-[#9333ea] text-white rounded-xl shadow-[0_5px_0_#581c87,0_10px_15px_-3px_rgba(147,51,234,0.3)] active:shadow-[0_0px_0_#581c87,0_0px_0px_0px_rgba(147,51,234,0)] active:translate-y-[5px]",
    amber: "bg-[#f59e0b] text-slate-950 rounded-xl shadow-[0_5px_0_#b45309,0_10px_15px_-3px_rgba(245,158,11,0.3)] active:shadow-[0_0px_0_#b45309,0_0px_0px_0px_rgba(245,158,11,0)] active:translate-y-[5px] font-black",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-[11px]",
    md: "px-4 py-2 text-xs",
    lg: "px-6 py-3 text-sm",
  };

  const widthClass = fullWidth ? "w-full" : "";

  return (
    <button 
      className={`${baseClasses} ${variants[variant]} ${sizes[size]} ${widthClass} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
