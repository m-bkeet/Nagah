import React, { createContext, useContext, useState, useEffect } from 'react';

export type AppearanceMode = 'light' | 'dark' | 'warm-ivory' | 'mystic' | 'turquoise' | 'rose' | 'gold' | 'royal-sovereign' | 'slate-gold-pro';
export type AccentColor = 'indigo' | 'emerald' | 'cyan' | 'amber' | 'rose' | 'violet' | 'rose-gold' | 'turquoise' | 'gold';
export type UiDensity = 'comfortable' | 'compact';
export type FontScale = 'normal' | 'large' | 'xlarge';
export type ThemePalettePreset = 
  | 'slate-gold-pro'
  | 'celestial-cyan-sky'
  | 'royal-sovereign'
  | 'slate-executive'
  | 'slate-platinum'
  | 'celestial-gold'
  | 'titanium-slate'
  | 'turquoise-light'
  | 'rose-light'
  | 'gold-light'
  | 'mystic-rose-gold'
  | 'turquoise-lagoon'
  | 'velvet-rose'
  | 'royal-gold'
  | 'warm-ivory'
  | 'royal-indigo'
  | 'emerald-nature'
  | 'dark-slate'
  | 'amber-gold';

export interface ThemeSettings {
  appearance: AppearanceMode;
  accent: AccentColor;
  preset: ThemePalettePreset;
  density: UiDensity;
  fontScale: FontScale;
  highContrast: boolean;
  reducedMotion: boolean;
  easyReadFont: boolean;
  visualAlerts: boolean;
  ttsSpeed: number;
}

interface ThemeContextType {
  settings: ThemeSettings;
  updateSettings: (partial: Partial<ThemeSettings>) => void;
  applyPreset: (preset: ThemePalettePreset) => void;
  resetSettings: () => void;
  speakText: (text: string) => void;
  stopSpeaking: () => void;
  isSpeaking: boolean;
}

const DEFAULT_SETTINGS: ThemeSettings = {
  appearance: 'dark',
  accent: 'amber',
  preset: 'slate-executive',
  density: 'comfortable',
  fontScale: 'normal',
  highContrast: false,
  reducedMotion: false,
  easyReadFont: false,
  visualAlerts: false,
  ttsSpeed: 1,
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const STORAGE_KEY = 'nagah_theme_accessibility_v3';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<ThemeSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.warn('Failed to load theme settings', e);
    }
    return DEFAULT_SETTINGS;
  });

  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (e) {
      console.warn('Failed to persist theme settings', e);
    }

    const root = document.documentElement;
    const body = document.body;
    
    let activeTheme: string = settings.preset || 'slate-executive';
    if (activeTheme === 'slate-executive' || activeTheme === 'celestial-cyan-sky' || activeTheme === 'royal-sovereign' || activeTheme === 'slate-gold-pro' || activeTheme === 'dark-slate' || settings.appearance === 'dark' || settings.appearance === 'slate-gold-pro') {
      root.classList.add('dark');
      body.classList.add('dark');
    } else {
      root.classList.remove('dark');
      body.classList.remove('dark');
    }

    root.setAttribute('data-theme', activeTheme);
    body.setAttribute('data-theme', activeTheme);

    // High Contrast
    if (settings.highContrast) {
      root.classList.add('high-contrast');
      body.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
      body.classList.remove('high-contrast');
    }

    // Font scaling and datasets
    root.dataset.fontScale = settings.fontScale;
    root.dataset.density = settings.density;
    root.dataset.accent = settings.accent;
    root.dataset.preset = settings.preset;

    body.dataset.fontScale = settings.fontScale;
    body.dataset.density = settings.density;
    body.dataset.accent = settings.accent;
    body.dataset.preset = settings.preset;
  }, [settings]);

  const updateSettings = (partial: Partial<ThemeSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  };

  const applyPreset = (preset: ThemePalettePreset) => {
    switch (preset) {
      case 'celestial-cyan-sky':
        setSettings((prev) => ({
          ...prev,
          preset: 'celestial-cyan-sky',
          appearance: 'slate-gold-pro',
          accent: 'cyan',
        }));
        break;
      case 'slate-platinum':
        setSettings((prev) => ({
          ...prev,
          preset: 'slate-platinum',
          appearance: 'slate-gold-pro',
          accent: 'amber',
        }));
        break;
      case 'slate-gold-pro':
        setSettings((prev) => ({
          ...prev,
          preset: 'slate-gold-pro',
          appearance: 'slate-gold-pro',
          accent: 'amber',
        }));
        break;
      case 'celestial-gold':
        setSettings((prev) => ({
          ...prev,
          preset: 'celestial-gold',
          appearance: 'slate-gold-pro',
          accent: 'cyan',
        }));
        break;
      case 'titanium-slate':
        setSettings((prev) => ({
          ...prev,
          preset: 'titanium-slate',
          appearance: 'slate-gold-pro',
          accent: 'indigo',
        }));
        break;
      case 'royal-sovereign':
        setSettings((prev) => ({
          ...prev,
          preset: 'royal-sovereign',
          appearance: 'royal-sovereign',
          accent: 'rose-gold',
        }));
        break;
      case 'turquoise-light':
        setSettings((prev) => ({
          ...prev,
          preset: 'turquoise-light',
          appearance: 'light',
          accent: 'turquoise',
        }));
        break;
      case 'rose-light':
        setSettings((prev) => ({
          ...prev,
          preset: 'rose-light',
          appearance: 'light',
          accent: 'rose',
        }));
        break;
      case 'gold-light':
        setSettings((prev) => ({
          ...prev,
          preset: 'gold-light',
          appearance: 'light',
          accent: 'gold',
        }));
        break;
      case 'slate-executive':
        setSettings((prev) => ({
          ...prev,
          preset: 'slate-executive',
          appearance: 'dark',
          accent: 'amber',
        }));
        break;
      case 'mystic-rose-gold':
        setSettings((prev) => ({
          ...prev,
          preset: 'mystic-rose-gold',
          appearance: 'mystic',
          accent: 'rose-gold',
        }));
        break;
      case 'turquoise-lagoon':
        setSettings((prev) => ({
          ...prev,
          preset: 'turquoise-lagoon',
          appearance: 'turquoise',
          accent: 'turquoise',
        }));
        break;
      case 'velvet-rose':
        setSettings((prev) => ({
          ...prev,
          preset: 'velvet-rose',
          appearance: 'rose',
          accent: 'rose',
        }));
        break;
      case 'royal-gold':
        setSettings((prev) => ({
          ...prev,
          preset: 'royal-gold',
          appearance: 'gold',
          accent: 'gold',
        }));
        break;
      case 'warm-ivory':
        setSettings((prev) => ({
          ...prev,
          preset: 'warm-ivory',
          appearance: 'warm-ivory',
          accent: 'amber',
        }));
        break;
      case 'royal-indigo':
        setSettings((prev) => ({
          ...prev,
          preset: 'royal-indigo',
          appearance: 'light',
          accent: 'indigo',
        }));
        break;
      case 'emerald-nature':
        setSettings((prev) => ({
          ...prev,
          preset: 'emerald-nature',
          appearance: 'light',
          accent: 'emerald',
        }));
        break;
      case 'dark-slate':
        setSettings((prev) => ({
          ...prev,
          preset: 'dark-slate',
          appearance: 'dark',
          accent: 'indigo',
        }));
        break;
      case 'amber-gold':
        setSettings((prev) => ({
          ...prev,
          preset: 'amber-gold',
          appearance: 'light',
          accent: 'amber',
        }));
        break;
    }
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
  };

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = settings.ttsSpeed;
    utterance.lang = 'ar-EG';
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        settings,
        updateSettings,
        applyPreset,
        resetSettings,
        speakText,
        stopSpeaking,
        isSpeaking,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
