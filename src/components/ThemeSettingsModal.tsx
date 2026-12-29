import React from 'react';
import {
  X,
  Palette,
  Sun,
  Moon,
  Sparkles,
  LayoutGrid,
  Maximize2,
  Check,
  RotateCcw,
  Sliders,
  Feather,
  Eye
} from 'lucide-react';
import { useTheme, AppearanceMode, AccentColor, ThemePalettePreset } from '../core/theme/ThemeContext';
import { useLanguage } from '../core/i18n/LanguageContext';

interface ThemeSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ThemeSettingsModal: React.FC<ThemeSettingsModalProps> = ({ isOpen, onClose }) => {
  const { settings, updateSettings, applyPreset, resetSettings } = useTheme();
  const { t, isRTL } = useLanguage();

  if (!isOpen) return null;

  const presets: {
    id: ThemePalettePreset;
    nameArabic: string;
    nameEnglish: string;
    descArabic: string;
    colors: string[];
    isDark?: boolean;
    isFeatured?: boolean;
  }[] = [
    {
      id: 'slate-executive',
      nameArabic: '💎 الهوية السيادية المتوسطة الفاخرة (Sovereign Velvet Slate - الافتراضي)',
      nameEnglish: 'Sovereign Velvet Slate (Default)',
      descArabic: 'التصميم المتوسط الحصري الموحد: تدرج رمادي نوردي سيادي هادئ وأنيق جداً مع بطاقات مخملية متناسقة 100% ولمسات الذهب الكهرماني والنيلي المعتمد.',
      colors: ['#1B2434', '#233045', '#F59E0B', '#6366F1'],
      isDark: true,
      isFeatured: true,
    },
    {
      id: 'celestial-cyan-sky',
      nameArabic: '🌌 السماوي الرمادي المريح (Celestial Slate Sky)',
      nameEnglish: 'Celestial Slate Sky',
      descArabic: 'خلفية سماوية رمادية مهدئة للعين متوسطة ومريحة جداً بدون أي سواد، تجمع بين أزرق السماء المكتوم والسيان.',
      colors: ['#2A3B50', '#38BDF8', '#0EA5E9', '#384C66'],
      isDark: true,
      isFeatured: true,
    },
    {
      id: 'royal-sovereign',
      nameArabic: '👑 الكحلي والذهب الملكي (Royal Sovereign Prestige)',
      nameEnglish: 'Royal Sovereign Navy & Gold',
      descArabic: 'نمط كحلي متوازن ومستوحى من ألوان اللوجو الرسمي (كحلي عميق، أرجواني، وذهب ساطع).',
      colors: ['#121829', '#4F46E5', '#F59E0B', '#1B233A'],
      isDark: true,
      isFeatured: true,
    },
    {
      id: 'slate-gold-pro',
      nameArabic: '🎖️ الرصاصي الداكن والذهب (Original Charcoal & Gold)',
      nameEnglish: 'Original Charcoal & Gold',
      descArabic: 'خلفية رصاصية عميقة مع أسطح رمادية فاخرة ولمسات ذهبية وسماوية متوهجة.',
      colors: ['#070B14', '#F59E0B', '#06B6D4', '#1E293B'],
      isDark: true,
      isFeatured: true,
    },
  ];

  const accents: { id: AccentColor; nameArabic: string; bgClass: string }[] = [
    { id: 'turquoise', nameArabic: 'التركواز الساحر (Turquoise)', bgClass: 'bg-teal-500' },
    { id: 'rose', nameArabic: 'الوردي المميز (Rose)', bgClass: 'bg-rose-600' },
    { id: 'gold', nameArabic: 'الذهب الإمبراطوري (Imperial Gold)', bgClass: 'bg-amber-500' },
    { id: 'rose-gold', nameArabic: 'الروز والذهب الساحر (Rose & Gold)', bgClass: 'bg-gradient-to-r from-rose-500 to-amber-400' },
    { id: 'amber', nameArabic: 'الكهرماني (Amber)', bgClass: 'bg-amber-600' },
    { id: 'indigo', nameArabic: 'النيلي المعتمد (Indigo)', bgClass: 'bg-indigo-600' },
    { id: 'emerald', nameArabic: 'الزمردي (Emerald)', bgClass: 'bg-emerald-600' },
    { id: 'cyan', nameArabic: 'السيان التكنولوجي (Cyan)', bgClass: 'bg-cyan-600' },
    { id: 'violet', nameArabic: 'البنفسجي الملكي (Violet)', bgClass: 'bg-violet-600' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-700">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                {isRTL ? 'نظام الألوان وتخصيص المظهر' : 'Color System & Theme Designer'}
              </h3>
              <p className="text-xs text-slate-500">
                {isRTL ? 'اختر نمط الألوان المفضل لديك وجرّبه فوراً بضغطة زر واحدة' : 'Choose and test full color schemes instantly with 1-click'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Preset Palettes */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>{isRTL ? 'أنظمة الألوان الجاهزة (Color Themes & Presets)' : 'Preset Themes'}</span>
            </label>
            <span className="text-[11px] text-indigo-700 font-semibold bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
              {isRTL ? 'تطبيق فوري وتلقائي' : 'Instant Live Apply'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {presets.map((preset) => {
              const isSelected = settings.preset === preset.id;
              return (
                <button
                  key={preset.id}
                  onClick={() => applyPreset(preset.id)}
                  className={`p-3 rounded-xl border text-right transition-all cursor-pointer flex flex-col justify-between gap-2 text-xs relative ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-500/20 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/80 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 w-full">
                    <div>
                      <div className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                        <span>{isRTL ? preset.nameArabic : preset.nameEnglish}</span>
                        {preset.isFeatured && (
                          <span className="text-[10px] bg-gradient-to-r from-rose-500 to-amber-500 text-white font-bold px-1.5 py-0.5 rounded-full shadow-2xs">
                            {isRTL ? '✨ سحري وجديد' : '✨ Magical New'}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {preset.descArabic}
                      </p>
                    </div>
                    {isSelected && (
                      <span className="p-1 bg-indigo-600 text-white rounded-full shrink-0">
                        <Check size={12} />
                      </span>
                    )}
                  </div>

                  {/* Color Palette Swatches Preview */}
                  <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100/80">
                    <span className="text-[10px] text-slate-400 font-medium">{isRTL ? 'الألوان:' : 'Palette:'}</span>
                    <div className="flex items-center gap-1">
                      {preset.colors.map((c, i) => (
                        <span
                          key={i}
                          className="w-4 h-4 rounded-full border border-slate-300/80 shadow-2xs"
                          style={{ backgroundColor: c }}
                          title={c}
                        />
                      ))}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Accent Color Customizer */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-indigo-600" />
            <span>{isRTL ? 'لون التركيز والأزرار (Accent Color)' : 'Accent Color'}</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {accents.map((acc) => {
              const isSelected = settings.accent === acc.id;
              return (
                <button
                  key={acc.id}
                  onClick={() => updateSettings({ accent: acc.id })}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/50 text-slate-900 font-bold shadow-2xs'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-3.5 h-3.5 rounded-full ${acc.bgClass} shadow-2xs`} />
                    <span className="text-[11px]">{acc.nameArabic}</span>
                  </div>
                  {isSelected && <Check size={13} className="text-indigo-700" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* UI Density & Contrast */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
              <LayoutGrid size={13} />
              <span>{isRTL ? 'كثافة الشاشة (UI Density)' : 'UI Density'}</span>
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => updateSettings({ density: 'comfortable' })}
                className={`py-1.5 px-2 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  settings.density === 'comfortable'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-bold'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Maximize2 size={13} /> {isRTL ? 'مريح' : 'Comfortable'}
              </button>
              <button
                onClick={() => updateSettings({ density: 'compact' })}
                className={`py-1.5 px-2 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  settings.density === 'compact'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-bold'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <LayoutGrid size={13} /> {isRTL ? 'مدمج' : 'Compact'}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
              <Eye size={13} />
              <span>{isRTL ? 'التباين والوضوح (High Contrast)' : 'High Contrast'}</span>
            </label>
            <button
              onClick={() => updateSettings({ highContrast: !settings.highContrast })}
              className={`w-full py-1.5 px-3 rounded-lg border text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                settings.highContrast
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-bold'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>{isRTL ? 'تباين فائق للحدود والنصوص' : 'High Contrast Borders'}</span>
              <span className={`w-2 h-2 rounded-full ${settings.highContrast ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            </button>
          </div>
        </div>

        {/* Action Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <button
            onClick={resetSettings}
            className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 transition-colors cursor-pointer"
          >
            <RotateCcw size={13} />
            <span>{isRTL ? 'استعادة النمط الافتراضي' : 'Reset to Default'}</span>
          </button>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            {isRTL ? 'إغلاق وحفظ الإعدادات' : 'Close & Apply'}
          </button>
        </div>
      </div>
    </div>
  );
};
