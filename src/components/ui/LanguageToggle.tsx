import React from 'react';
import { Globe, Languages } from 'lucide-react';
import { useLanguage } from '../../core/i18n/LanguageContext';
import { Tooltip } from './Tooltip';

interface LanguageToggleProps {
  variant?: 'pill' | 'compact' | 'icon' | 'badge';
  className?: string;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({
  variant = 'icon',
  className = '',
}) => {
  const { language, toggleLanguage } = useLanguage();

  const isArabic = language === 'ar';
  const targetTooltip = isArabic ? 'Switch to English' : 'التبديل إلى العربية';

  return (
    <Tooltip content={targetTooltip}>
      <button
        onClick={toggleLanguage}
        aria-label={targetTooltip}
        className={`relative inline-flex items-center justify-center w-8 h-8 rounded-xl border border-slate-700/80 bg-slate-800/80 hover:bg-slate-700 text-amber-400 hover:text-amber-300 transition-all duration-150 cursor-pointer shadow-xs active:scale-95 group ${className}`}
      >
        <Globe className="w-4 h-4 text-amber-400 group-hover:rotate-12 transition-transform duration-200" />
        <span className="absolute -bottom-1 -left-1 px-1 py-0.2 text-[8px] font-mono font-black rounded bg-slate-900 border border-slate-700 text-slate-300 pointer-events-none uppercase">
          {isArabic ? 'EN' : 'ع'}
        </span>
      </button>
    </Tooltip>
  );
};

