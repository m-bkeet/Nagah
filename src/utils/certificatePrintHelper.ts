/**
 * Shared A4 Landscape Certificate Print Helper & 9 Distinct Certificate Design Palettes
 * Enforces exact A4 Landscape dimensions (297mm × 210mm) with 0 printer gaps
 * and genuinely distinct visual layouts, banners, frames, and corner ornaments.
 */

import {
  translateCourseToEnglish,
  translateTrainerToEnglish,
  translateHoursToEnglish,
  translateGradeToEnglish,
  transliterateArabicToEnglish
} from './certificateHelpers';
import { generateQrSvgDataUri } from './qrHelper';

const hasArabicChars = (s: unknown): boolean => /[\u0600-\u06FF]/.test(String(s || ''));

export type CertificateThemeId =
  | 'royal_gold'
  | 'sapphire_luxury'
  | 'emerald_prestige'
  | 'imperial_ruby'
  | 'andalusian_teal'
  | 'royal_amethyst'
  | 'rose_blossom'
  | 'platinum_pearl'
  | 'midnight_vip';

export type CertificateLayoutVariant =
  | 'royal_arch'
  | 'sapphire_banner'
  | 'emerald_pillar'
  | 'crimson_medallion'
  | 'andalusian_star'
  | 'amethyst_creative'
  | 'rose_blossom'
  | 'tech_grid'
  | 'vip_navy_frame';

export interface CertificateLightThemeSpec {
  id: CertificateThemeId;
  layoutVariant: CertificateLayoutVariant;
  name: string;
  shortLabel: string;
  shortDesc: string;
  cornerSymbol: string;
  paperBg: string;
  paperGradient: string;
  outerMatBg: string;
  outerBorder: string;
  innerBorder: string;
  bannerBg: string;
  bannerText: string;
  bannerSubText: string;
  rosetteColor: string;
  headerTitle: string;
  headerSub: string;
  titleText: string;
  titleSub: string;
  introText: string;
  nameColor: string;
  nameRule: string;
  metaText: string;
  metaStrong: string;
  praiseText: string;
  plaqueBg: string;
  plaqueBorder: string;
  plaqueText: string;
  cardBg: string;
  cardBorder: string;
  cardLabel: string;
  cardValue: string;
  footerBorder: string;
  footerLabel: string;
  footerSign: string;
  qrDarkHex: string;
  swatchPrimary: string;
  swatchSecondary: string;
}

export const CERTIFICATE_LIGHT_THEMES: Record<CertificateThemeId, CertificateLightThemeSpec> = {
  royal_gold: {
    id: 'royal_gold',
    layoutVariant: 'royal_arch',
    name: 'الملكي الذهبي بالتيجان (Royal Gold Arch)',
    shortLabel: 'ذهبي ملكي',
    shortDesc: 'تاج ذهبي وقوس كلاسيكي دافئ بزوايا مزخرفة',
    cornerSymbol: '❖',
    paperBg: '#fffdf7',
    paperGradient: 'linear-gradient(135deg, #fffdf5 0%, #ffffff 48%, #fef3c7 100%)',
    outerMatBg: '#fef3c7',
    outerBorder: '#b45309',
    innerBorder: '#d97706',
    bannerBg: 'linear-gradient(135deg, #b45309 0%, #d97706 50%, #f59e0b 100%)',
    bannerText: '#ffffff',
    bannerSubText: '#fef3c7',
    rosetteColor: '#b45309',
    headerTitle: '#78350f',
    headerSub: '#b45309',
    titleText: '#78350f',
    titleSub: '#b45309',
    introText: '#57534e',
    nameColor: '#1c1917',
    nameRule: '#d97706',
    metaText: '#57534e',
    metaStrong: '#78350f',
    praiseText: '#292524',
    plaqueBg: 'linear-gradient(90deg, #fef3c7 0%, #fde68a 50%, #fef3c7 100%)',
    plaqueBorder: '#b45309',
    plaqueText: '#78350f',
    cardBg: '#fffbeb',
    cardBorder: '#fcd34d',
    cardLabel: '#92400e',
    cardValue: '#1c1917',
    footerBorder: '#d97706',
    footerLabel: '#92400e',
    footerSign: '#1c1917',
    qrDarkHex: '#78350f',
    swatchPrimary: '#d97706',
    swatchSecondary: '#fef3c7'
  },
  sapphire_luxury: {
    id: 'sapphire_luxury',
    layoutVariant: 'sapphire_banner',
    name: 'الياقوتي بالشريط السماوي (Sapphire Sky Ribbon)',
    shortLabel: 'ياقوتي أزرق',
    shortDesc: 'شريط علوي أزرق ملكي عريض مع إطارات سماوية حديثة',
    cornerSymbol: '✦',
    paperBg: '#f8fbff',
    paperGradient: 'linear-gradient(180deg, #eff6ff 0%, #ffffff 40%, #e0f2fe 100%)',
    outerMatBg: '#dbeafe',
    outerBorder: '#1e3a8a',
    innerBorder: '#0284c7',
    bannerBg: 'linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 55%, #0284c7 100%)',
    bannerText: '#ffffff',
    bannerSubText: '#bae6fd',
    rosetteColor: '#0284c7',
    headerTitle: '#ffffff',
    headerSub: '#bae6fd',
    titleText: '#ffffff',
    titleSub: '#e0f2fe',
    introText: '#334155',
    nameColor: '#0f172a',
    nameRule: '#0284c7',
    metaText: '#475569',
    metaStrong: '#1e3a8a',
    praiseText: '#1e293b',
    plaqueBg: 'linear-gradient(90deg, #1e3a8a 0%, #2563eb 50%, #0284c7 100%)',
    plaqueBorder: '#1e3a8a',
    plaqueText: '#ffffff',
    cardBg: '#eff6ff',
    cardBorder: '#93c5fd',
    cardLabel: '#1d4ed8',
    cardValue: '#0f172a',
    footerBorder: '#0284c7',
    footerLabel: '#1e40af',
    footerSign: '#0f172a',
    qrDarkHex: '#1e3a8a',
    swatchPrimary: '#1d4ed8',
    swatchSecondary: '#0284c7'
  },
  emerald_prestige: {
    id: 'emerald_prestige',
    layoutVariant: 'emerald_pillar',
    name: 'الزمردي بالأعمدة المذهبة (Emerald Pillar)',
    shortLabel: 'زمردي أخضر',
    shortDesc: 'أعمدة جانبية خضراء زمردية وشعار تاج أنيق',
    cornerSymbol: '✽',
    paperBg: '#f6fcf9',
    paperGradient: 'linear-gradient(160deg, #ecfdf5 0%, #ffffff 55%, #d1fae5 100%)',
    outerMatBg: '#065f46',
    outerBorder: '#065f46',
    innerBorder: '#d97706',
    bannerBg: 'linear-gradient(180deg, #064e3b 0%, #047857 50%, #059669 100%)',
    bannerText: '#ffffff',
    bannerSubText: '#fde68a',
    rosetteColor: '#047857',
    headerTitle: '#064e3b',
    headerSub: '#b45309',
    titleText: '#064e3b',
    titleSub: '#b45309',
    introText: '#334155',
    nameColor: '#064e3b',
    nameRule: '#059669',
    metaText: '#475569',
    metaStrong: '#047857',
    praiseText: '#1e293b',
    plaqueBg: 'linear-gradient(90deg, #065f46 0%, #047857 50%, #065f46 100%)',
    plaqueBorder: '#d97706',
    plaqueText: '#fef3c7',
    cardBg: '#ecfdf5',
    cardBorder: '#6ee7b7',
    cardLabel: '#047857',
    cardValue: '#064e3b',
    footerBorder: '#059669',
    footerLabel: '#065f46',
    footerSign: '#064e3b',
    qrDarkHex: '#064e3b',
    swatchPrimary: '#059669',
    swatchSecondary: '#d97706'
  },
  imperial_ruby: {
    id: 'imperial_ruby',
    layoutVariant: 'crimson_medallion',
    name: 'العنابي الإمبراطوري (Crimson Medallion)',
    shortLabel: 'عنابي فخم',
    shortDesc: 'وسام مركزي وإطار قرمزي مع لمسات وردية وذهبية',
    cornerSymbol: '♦',
    paperBg: '#fff8f9',
    paperGradient: 'linear-gradient(135deg, #fff1f2 0%, #ffffff 55%, #ffe4e6 100%)',
    outerMatBg: '#ffe4e6',
    outerBorder: '#881337',
    innerBorder: '#e11d48',
    bannerBg: 'linear-gradient(135deg, #881337 0%, #be123c 55%, #e11d48 100%)',
    bannerText: '#ffffff',
    bannerSubText: '#fecdd3',
    rosetteColor: '#be123c',
    headerTitle: '#881337',
    headerSub: '#be123c',
    titleText: '#881337',
    titleSub: '#be123c',
    introText: '#3f3f46',
    nameColor: '#4c0519',
    nameRule: '#be123c',
    metaText: '#52525b',
    metaStrong: '#881337',
    praiseText: '#27272a',
    plaqueBg: 'linear-gradient(90deg, #881337 0%, #be123c 50%, #881337 100%)',
    plaqueBorder: '#f59e0b',
    plaqueText: '#fff1f2',
    cardBg: '#fff1f2',
    cardBorder: '#fda4af',
    cardLabel: '#be123c',
    cardValue: '#4c0519',
    footerBorder: '#be123c',
    footerLabel: '#881337',
    footerSign: '#4c0519',
    qrDarkHex: '#881337',
    swatchPrimary: '#be123c',
    swatchSecondary: '#ffe4e6'
  },
  andalusian_teal: {
    id: 'andalusian_teal',
    layoutVariant: 'andalusian_star',
    name: 'الأندلسي الفيروزي المزخرف (Andalusian Teal)',
    shortLabel: 'فيروزي أندلسي',
    shortDesc: 'نجوم هندسية أندلسية وزوايا فيروزية بلمسة نحاسية',
    cornerSymbol: '❋',
    paperBg: '#f4fbfa',
    paperGradient: 'linear-gradient(180deg, #f0fdfa 0%, #ffffff 55%, #ccfbf1 100%)',
    outerMatBg: '#ccfbf1',
    outerBorder: '#0f766e',
    innerBorder: '#d97706',
    bannerBg: 'linear-gradient(135deg, #115e59 0%, #0f766e 50%, #14b8a6 100%)',
    bannerText: '#ffffff',
    bannerSubText: '#fef3c7',
    rosetteColor: '#0f766e',
    headerTitle: '#134e4a',
    headerSub: '#b45309',
    titleText: '#115e59',
    titleSub: '#0d9488',
    introText: '#334155',
    nameColor: '#134e4a',
    nameRule: '#0d9488',
    metaText: '#475569',
    metaStrong: '#0f766e',
    praiseText: '#1e293b',
    plaqueBg: 'linear-gradient(90deg, #ccfbf1 0%, #99f6e4 50%, #ccfbf1 100%)',
    plaqueBorder: '#0f766e',
    plaqueText: '#115e59',
    cardBg: '#f0fdfa',
    cardBorder: '#5eead4',
    cardLabel: '#0f766e',
    cardValue: '#134e4a',
    footerBorder: '#0d9488',
    footerLabel: '#115e59',
    footerSign: '#134e4a',
    qrDarkHex: '#134e4a',
    swatchPrimary: '#0d9488',
    swatchSecondary: '#f59e0b'
  },
  royal_amethyst: {
    id: 'royal_amethyst',
    layoutVariant: 'amethyst_creative',
    name: 'البنفسجي الإبداعي للنجوم (Starlight Violet)',
    shortLabel: 'بنفسجي مبهج',
    shortDesc: 'تصميم شبابي حيوي بدرجات الموف والنجوم الذهبية',
    cornerSymbol: '★',
    paperBg: '#fdfaff',
    paperGradient: 'linear-gradient(135deg, #fdf4ff 0%, #ffffff 50%, #ede9fe 100%)',
    outerMatBg: '#ede9fe',
    outerBorder: '#6d28d9',
    innerBorder: '#c026d3',
    bannerBg: 'linear-gradient(135deg, #4c1d95 0%, #7c3aed 55%, #c026d3 100%)',
    bannerText: '#ffffff',
    bannerSubText: '#f5d0fe',
    rosetteColor: '#7c3aed',
    headerTitle: '#ffffff',
    headerSub: '#f5d0fe',
    titleText: '#ffffff',
    titleSub: '#fae8ff',
    introText: '#3b0764',
    nameColor: '#4c1d95',
    nameRule: '#7c3aed',
    metaText: '#5b21b6',
    metaStrong: '#4c1d95',
    praiseText: '#1f2937',
    plaqueBg: 'linear-gradient(90deg, #6d28d9 0%, #9333ea 50%, #c026d3 100%)',
    plaqueBorder: '#f59e0b',
    plaqueText: '#ffffff',
    cardBg: '#faf5ff',
    cardBorder: '#d8b4fe',
    cardLabel: '#7c3aed',
    cardValue: '#3b0764',
    footerBorder: '#7c3aed',
    footerLabel: '#6d28d9',
    footerSign: '#3b0764',
    qrDarkHex: '#4c1d95',
    swatchPrimary: '#7c3aed',
    swatchSecondary: '#c026d3'
  },
  rose_blossom: {
    id: 'rose_blossom',
    layoutVariant: 'rose_blossom',
    name: 'الوردي اللؤلؤي المزهر (Rose Pearl)',
    shortLabel: 'وردي لؤلؤي 🌸',
    shortDesc: 'تصميم مشرق ومبهج بدرجات الروز اللؤلؤي وإكليل الزهور الرقيقة',
    cornerSymbol: '✿',
    paperBg: '#fff8fb',
    paperGradient: 'linear-gradient(135deg, #fff1f5 0%, #ffffff 50%, #fce7f3 100%)',
    outerMatBg: '#fce7f3',
    outerBorder: '#db2777',
    innerBorder: '#f472b6',
    bannerBg: 'linear-gradient(135deg, #db2777 0%, #ec4899 55%, #f43f5e 100%)',
    bannerText: '#ffffff',
    bannerSubText: '#fce7f3',
    rosetteColor: '#db2777',
    headerTitle: '#9d174d',
    headerSub: '#db2777',
    titleText: '#9d174d',
    titleSub: '#ec4899',
    introText: '#831843',
    nameColor: '#500724',
    nameRule: '#ec4899',
    metaText: '#831843',
    metaStrong: '#9d174d',
    praiseText: '#4a044e',
    plaqueBg: 'linear-gradient(90deg, #fce7f3 0%, #fbcfe8 50%, #fce7f3 100%)',
    plaqueBorder: '#db2777',
    plaqueText: '#831843',
    cardBg: '#fff1f5',
    cardBorder: '#f9a8d4',
    cardLabel: '#be185d',
    cardValue: '#500724',
    footerBorder: '#ec4899',
    footerLabel: '#9d174d',
    footerSign: '#500724',
    qrDarkHex: '#9d174d',
    swatchPrimary: '#ec4899',
    swatchSecondary: '#fbcfe8'
  },
  platinum_pearl: {
    id: 'platinum_pearl',
    layoutVariant: 'tech_grid',
    name: 'التقني الحديث السماوي (Modern Tech Grid)',
    shortLabel: 'تكنولوجي سماوي',
    shortDesc: 'طابع هندسي وتقني حديث بالأردوازي والسماوي اللامع',
    cornerSymbol: '◈',
    paperBg: '#f8fafc',
    paperGradient: 'linear-gradient(135deg, #f8fafc 0%, #ffffff 55%, #e0f2fe 100%)',
    outerMatBg: '#0f172a',
    outerBorder: '#0f172a',
    innerBorder: '#06b6d4',
    bannerBg: 'linear-gradient(135deg, #0f172a 0%, #1e293b 65%, #0891b2 100%)',
    bannerText: '#ffffff',
    bannerSubText: '#67e8f9',
    rosetteColor: '#0891b2',
    headerTitle: '#ffffff',
    headerSub: '#67e8f9',
    titleText: '#ffffff',
    titleSub: '#a5f3fc',
    introText: '#334155',
    nameColor: '#0f172a',
    nameRule: '#06b6d4',
    metaText: '#475569',
    metaStrong: '#0e7490',
    praiseText: '#1e293b',
    plaqueBg: 'linear-gradient(90deg, #0f172a 0%, #155e75 50%, #0f172a 100%)',
    plaqueBorder: '#06b6d4',
    plaqueText: '#ecfeff',
    cardBg: '#f0f9ff',
    cardBorder: '#7dd3fc',
    cardLabel: '#0369a1',
    cardValue: '#0f172a',
    footerBorder: '#0891b2',
    footerLabel: '#0e7490',
    footerSign: '#0f172a',
    qrDarkHex: '#0f172a',
    swatchPrimary: '#0f172a',
    swatchSecondary: '#06b6d4'
  },
  midnight_vip: {
    id: 'midnight_vip',
    layoutVariant: 'vip_navy_frame',
    name: 'البرواز الكحلي والذهب الملكي (VIP Navy Frame)',
    shortLabel: 'كحلي مذهب VIP',
    shortDesc: 'برواز خارجي كحلي عريض مطعم بالذهب مع قلب عاجي مشرق',
    cornerSymbol: '♛',
    paperBg: '#fffdf8',
    paperGradient: 'linear-gradient(180deg, #ffffff 0%, #fefce8 100%)',
    outerMatBg: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)',
    outerBorder: '#d97706',
    innerBorder: '#1e293b',
    bannerBg: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
    bannerText: '#fbbf24',
    bannerSubText: '#e2e8f0',
    rosetteColor: '#b45309',
    headerTitle: '#0f172a',
    headerSub: '#b45309',
    titleText: '#fbbf24',
    titleSub: '#f8fafc',
    introText: '#334155',
    nameColor: '#0f172a',
    nameRule: '#d97706',
    metaText: '#475569',
    metaStrong: '#0f172a',
    praiseText: '#1e293b',
    plaqueBg: 'linear-gradient(90deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)',
    plaqueBorder: '#f59e0b',
    plaqueText: '#fcd34d',
    cardBg: '#fffbeb',
    cardBorder: '#fde68a',
    cardLabel: '#92400e',
    cardValue: '#0f172a',
    footerBorder: '#0f172a',
    footerLabel: '#334155',
    footerSign: '#0f172a',
    qrDarkHex: '#0f172a',
    swatchPrimary: '#0f172a',
    swatchSecondary: '#fbbf24'
  }
};

export function mapTemplateThemeToLightThemeId(themeOrTemplate?: string): CertificateThemeId {
  if (themeOrTemplate && themeOrTemplate in CERTIFICATE_LIGHT_THEMES) {
    return themeOrTemplate as CertificateThemeId;
  }
  switch (themeOrTemplate) {
    case 'royal_emerald':
      return 'emerald_prestige';
    case 'diamond_blue':
      return 'sapphire_luxury';
    case 'modern_tech':
      return 'platinum_pearl';
    case 'imperial_ruby':
      return 'imperial_ruby';
    case 'andalusian_teal':
      return 'andalusian_teal';
    case 'rose_blossom':
      return 'rose_blossom';
    case 'royal_amethyst':
      return 'royal_amethyst';
    case 'midnight_vip':
      return 'midnight_vip';
    case 'classic_gold':
    default:
      return 'royal_gold';
  }
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16)
  };
}

function mixHex(hex: string, targetHex: string, ratio: number): string {
  const a = hexToRgb(hex);
  const b = hexToRgb(targetHex);
  if (!a || !b) return hex;
  const r = Math.round(a.r * (1 - ratio) + b.r * ratio);
  const g = Math.round(a.g * (1 - ratio) + b.g * ratio);
  const bl = Math.round(a.b * (1 - ratio) + b.b * ratio);
  return `#${[r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function applyCustomThemeColor(
  baseTheme: CertificateLightThemeSpec,
  customHex?: string
): CertificateLightThemeSpec {
  if (!customHex || !hexToRgb(customHex)) return baseTheme;
  const rgb = hexToRgb(customHex)!;
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  const darkShade = mixHex(customHex, '#0f172a', 0.35);
  const deepShade = mixHex(customHex, '#0f172a', 0.55);
  const softTint = mixHex(customHex, '#ffffff', 0.9);
  const midTint = mixHex(customHex, '#ffffff', 0.78);
  const softBorder = mixHex(customHex, '#ffffff', 0.55);
  const isBannerDarkText = luminance > 0.68;
  const hasDarkBanner = ['sapphire_banner', 'amethyst_creative', 'tech_grid', 'emerald_pillar', 'crimson_medallion', 'vip_navy_frame'].includes(
    baseTheme.layoutVariant
  );

  return {
    ...baseTheme,
    paperGradient: `linear-gradient(135deg, ${softTint} 0%, #ffffff 52%, ${midTint} 100%)`,
    outerMatBg: baseTheme.layoutVariant === 'vip_navy_frame' ? `linear-gradient(135deg, ${deepShade} 0%, ${darkShade} 100%)` : midTint,
    outerBorder: darkShade,
    innerBorder: customHex,
    bannerBg: `linear-gradient(135deg, ${deepShade} 0%, ${customHex} 60%, ${darkShade} 100%)`,
    bannerText: isBannerDarkText ? '#0f172a' : '#ffffff',
    bannerSubText: isBannerDarkText ? '#334155' : softTint,
    rosetteColor: darkShade,
    headerTitle: hasDarkBanner && ['sapphire_banner', 'amethyst_creative', 'tech_grid'].includes(baseTheme.layoutVariant)
      ? (isBannerDarkText ? '#0f172a' : '#ffffff')
      : deepShade,
    headerSub: hasDarkBanner && ['sapphire_banner', 'amethyst_creative', 'tech_grid'].includes(baseTheme.layoutVariant)
      ? (isBannerDarkText ? '#334155' : softTint)
      : darkShade,
    titleText: hasDarkBanner ? (isBannerDarkText ? '#0f172a' : '#ffffff') : deepShade,
    titleSub: hasDarkBanner ? (isBannerDarkText ? '#334155' : softTint) : darkShade,
    nameColor: '#0f172a',
    nameRule: customHex,
    metaStrong: deepShade,
    plaqueBg: `linear-gradient(90deg, ${softTint} 0%, ${midTint} 50%, ${softTint} 100%)`,
    plaqueBorder: darkShade,
    plaqueText: deepShade,
    cardBg: softTint,
    cardBorder: softBorder,
    cardLabel: darkShade,
    cardValue: '#0f172a',
    footerBorder: customHex,
    footerLabel: darkShade,
    footerSign: '#0f172a',
    qrDarkHex: deepShade,
    swatchPrimary: customHex,
    swatchSecondary: midTint
  };
}

export function resolveLightCertificateTheme(
  themeId?: string,
  customAccentColor?: string
): CertificateLightThemeSpec {
  const resolvedId = mapTemplateThemeToLightThemeId(themeId);
  const base = CERTIFICATE_LIGHT_THEMES[resolvedId] || CERTIFICATE_LIGHT_THEMES.royal_gold;
  return customAccentColor ? applyCustomThemeColor(base, customAccentColor) : base;
}

export function printCertificateHtmlAsA4(
  elementHtml: string,
  title = 'طباعة شهادة - A4',
  dir: 'rtl' | 'ltr' = 'rtl'
): boolean {
  if (typeof document === 'undefined') return false;

  const printFrame = document.createElement('iframe');
  printFrame.style.position = 'fixed';
  printFrame.style.top = '-99999px';
  printFrame.style.left = '-99999px';
  printFrame.style.width = '297mm';
  printFrame.style.height = '210mm';
  printFrame.style.border = 'none';
  printFrame.style.visibility = 'hidden';
  document.body.appendChild(printFrame);

  const doc = printFrame.contentWindow?.document;
  if (!doc) {
    try {
      document.body.removeChild(printFrame);
    } catch {}
    window.print();
    return false;
  }

  const parentStyles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
    .map((el) => el.outerHTML)
    .join('\n');

  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html dir="${dir}" lang="${dir === 'ltr' ? 'en' : 'ar'}">
    <head>
      <meta charset="utf-8" />
      <title>${title.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Amiri:wght@400;700;900&family=Aref+Ruqaa:wght@400;700&family=Tajawal:wght@400;500;700;800;900&display=swap" rel="stylesheet">
      ${parentStyles}
      <style>
        @page {
          size: A4 landscape;
          margin: 0mm;
        }
        *, *::before, *::after {
          box-sizing: border-box !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          width: 297mm !important;
          height: 210mm !important;
          max-width: 297mm !important;
          max-height: 210mm !important;
          overflow: hidden !important;
          background: #ffffff !important;
          font-family: 'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif;
        }
        .a4-print-stage {
          width: 297mm !important;
          height: 210mm !important;
          max-width: 297mm !important;
          max-height: 210mm !important;
          margin: 0 !important;
          padding: 0 !important;
          display: flex !important;
          align-items: stretch !important;
          justify-content: stretch !important;
          overflow: hidden !important;
          background: #ffffff !important;
        }
        .a4-print-stage > .certificate-print-sheet,
        .a4-print-stage > .print-certificate-sheet,
        .a4-print-stage > .visual-a4-sheet {
          position: static !important;
          top: auto !important;
          left: auto !important;
          right: auto !important;
          width: 297mm !important;
          height: 210mm !important;
          max-width: 297mm !important;
          min-width: 297mm !important;
          max-height: 210mm !important;
          min-height: 210mm !important;
          margin: 0 !important;
          transform: none !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
          overflow: hidden !important;
        }
        .no-print {
          display: none !important;
        }
      </style>
    </head>
    <body>
      <div class="a4-print-stage">
        ${elementHtml}
      </div>
      <script>
        (function() {
          var printed = false;
          function triggerPrint() {
            if (printed) return;
            printed = true;
            try { window.focus(); } catch(e) {}
            try { window.print(); } catch(e) {}
            setTimeout(function() {
              try {
                if (window.frameElement && window.parent && window.parent.document && window.parent.document.body) {
                  window.parent.document.body.removeChild(window.frameElement);
                }
              } catch(e) {}
            }, 1500);
          }
          function waitForAssetsAndPrint() {
            var imgs = Array.prototype.slice.call(document.images || []);
            var imgPromises = imgs.map(function(img) {
              if (img.complete) return Promise.resolve();
              return new Promise(function(resolve) {
                img.addEventListener('load', resolve, { once: true });
                img.addEventListener('error', resolve, { once: true });
              });
            });
            var fontReady = (document.fonts && document.fonts.ready) ? document.fonts.ready.catch(function(){}) : Promise.resolve();
            Promise.race([
              Promise.all([fontReady].concat(imgPromises)),
              new Promise(function(resolve) { setTimeout(resolve, 1800); })
            ]).then(function() {
              setTimeout(triggerPrint, 120);
            });
          }
          if (document.readyState === 'complete') {
            waitForAssetsAndPrint();
          } else {
            window.addEventListener('load', waitForAssetsAndPrint, { once: true });
          }
        })();
      </script>
    </body>
    </html>
  `);
  doc.close();
  return true;
}

export interface PortalCertificatePrintInput {
  id?: string;
  title?: string;
  titleArabic?: string;
  certificateTitle?: string;
  certificateTitleEn?: string;
  language?: 'ar' | 'en' | string;
  isEnglish?: boolean;
  traineeName: string;
  traineeNameEn?: string;
  studentNameEn?: string;
  traineeCode?: string;
  courseName?: string;
  courseNameEn?: string;
  groupName?: string;
  grade?: string;
  gradeEn?: string;
  awardTitle?: string;
  customPraise?: string;
  customPraiseEn?: string;
  customMessage?: string;
  certificateText?: string;
  durationText?: string;
  durationTextEn?: string;
  lectureTitle?: string;
  gradeLabel?: string;
  percentage?: number | string;
  issueDate?: string;
  serialNumber?: string;
  certificateNumber?: string;
  trainerName?: string;
  trainerNameEn?: string;
  managerName?: string;
  logoUrl?: string;
  signatureImageUrl?: string;
  trainerSignatureUrl?: string;
  sealImageUrl?: string;
  centerName?: string;
  verifyUrl?: string;
  type?: string;
  certificateType?: string;
  templateTheme?: string;
  customAccentColor?: string;
  pointsEarned?: number;
  starsCount?: number;
  traineePhoto?: string;
}

const escapeHtml = (val: any) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function buildA4CertificateStandaloneHtml(cert: PortalCertificatePrintInput): string {
  const th = resolveLightCertificateTheme(cert.templateTheme, cert.customAccentColor);
  const isEn = Boolean(cert.isEnglish || cert.language === 'en');
  const isVipMat = th.layoutVariant === 'vip_navy_frame';
  const hasTopBanner = ['sapphire_banner', 'amethyst_creative', 'tech_grid'].includes(th.layoutVariant);
  const hasSidePillar = th.layoutVariant === 'emerald_pillar';

  const isAppreciation =
    cert.type === 'appreciation' ||
    cert.type === 'excellence' ||
    cert.type === 'honor' ||
    cert.certificateType === 'appreciation' ||
    String(cert.grade || '').includes('وسام');

  const certTitle = isEn
    ? cert.certificateTitleEn ||
      (cert.type === 'excellence' || String(cert.grade || '').includes('وسام')
        ? 'Medal of Excellence'
        : cert.type === 'achievement' || cert.certificateType === 'achievement'
        ? 'Certificate of Completion'
        : 'Certificate of Appreciation')
    : cert.certificateTitle ||
      cert.title ||
      cert.titleArabic ||
      (cert.type === 'excellence' || String(cert.grade || '').includes('وسام')
        ? 'وسام تميز وتفوق'
        : cert.type === 'appreciation' || cert.certificateType === 'appreciation'
        ? 'شهادة شكر وتقدير'
        : 'شهادة إتمام برنامج تدريبي');

  const resolvedSubEn =
    cert.type === 'excellence'
      ? 'HONORARY MEDAL OF EXCELLENCE'
      : cert.type === 'achievement' || cert.certificateType === 'achievement'
      ? 'CERTIFICATE OF COMPLETION'
      : 'CERTIFICATE OF APPRECIATION & EXCELLENCE';

  const customPraiseRaw =
    cert.customPraiseEn ||
    cert.customPraise ||
    cert.certificateText ||
    cert.customMessage ||
    '';
  const safeEnglishPraise =
    customPraiseRaw && !hasArabicChars(customPraiseRaw)
      ? customPraiseRaw
      : isAppreciation
      ? 'In recognition of outstanding performance, exceptional dedication, and successful evaluations.'
      : 'In recognition of successfully completing all training program requirements and practical assessments with distinction.';

  const certStatement = isEn
    ? safeEnglishPraise
    : customPraiseRaw
    ? customPraiseRaw
    : isAppreciation
    ? 'وذلك تقديراً لأدائه المتميز وتفوقه الاستثنائي واجتيازه التقييمات المقررة، متمنين له دوام التوفيق والنجاح.'
    : 'قد أتم/ت بنجاح متطلبات البرنامج التدريبي التخصصي واجتاز كافة التقييمات العملية بكفاءة.';

  const introLine = isEn
    ? cert.type === 'excellence'
      ? 'Nagah Training & Consulting Center proudly awards the Honorary Medal of Excellence to:'
      : isAppreciation
      ? 'Nagah Training & Consulting Center extends sincere appreciation to the distinguished trainee:'
      : 'Nagah Training & Consulting Center proudly certifies that the trainee:'
    : 'تتقدم إدارة مركز النجاح للتدريب والاستشارات بخالص الشكر والتقدير إلى المتدرب:';

  const resolvedTraineeNameDisplay = isEn
    ? (cert.traineeNameEn && !hasArabicChars(cert.traineeNameEn)
        ? cert.traineeNameEn
        : cert.studentNameEn && !hasArabicChars(cert.studentNameEn)
        ? cert.studentNameEn
        : hasArabicChars(cert.traineeName)
        ? transliterateArabicToEnglish(cert.traineeName)
        : cert.traineeName)
    : cert.traineeName;

  const resolvedCourseDisplay = isEn
    ? (cert.courseNameEn && !hasArabicChars(cert.courseNameEn)
        ? cert.courseNameEn
        : translateCourseToEnglish(cert.courseName || 'Information & Communication Technology (ICT)'))
    : (cert.courseName || 'البرنامج التدريبي المعتمد');

  const resolvedGroupDisplay = cert.groupName
    ? isEn && hasArabicChars(cert.groupName)
      ? transliterateArabicToEnglish(cert.groupName)
      : cert.groupName
    : '';

  const rawAwardVal = cert.awardTitle || cert.gradeLabel || cert.grade;
  const resolvedAwardDisplay = rawAwardVal
    ? isEn
      ? (cert.gradeEn && !hasArabicChars(cert.gradeEn)
          ? cert.gradeEn
          : hasArabicChars(rawAwardVal)
          ? translateGradeToEnglish(String(rawAwardVal))
          : String(rawAwardVal))
      : String(rawAwardVal)
    : '';

  const resolvedDetailsDisplay = isEn
    ? (cert.durationTextEn && !hasArabicChars(cert.durationTextEn)
        ? cert.durationTextEn
        : cert.lectureTitle && !hasArabicChars(cert.lectureTitle)
        ? cert.lectureTitle
        : cert.durationText
        ? translateHoursToEnglish(cert.durationText)
        : resolvedAwardDisplay || 'Academic Excellence & Distinction')
    : (cert.lectureTitle || cert.durationText || cert.grade || 'تفوق وتميز');

  const serial = cert.serialNumber || cert.certificateNumber || cert.id || 'NAGAH-CERT';
  const issueDate = cert.issueDate || new Date().toISOString().split('T')[0];
  const verifyHref =
    cert.verifyUrl ||
    (typeof window !== 'undefined'
      ? `${window.location.origin}/?verify=${encodeURIComponent(serial)}${cert.traineeCode ? `&code=${encodeURIComponent(cert.traineeCode)}` : ''}`
      : `https://nagah-center.com/verify?id=${encodeURIComponent(serial)}`);
  const qrImgSrc = generateQrSvgDataUri(verifyHref);
  const stars = Math.min(5, Math.max(3, Number(cert.starsCount) || 5));
  const pointsLabel = cert.pointsEarned
    ? isEn
      ? `+${cert.pointsEarned} Pts`
      : `+${cert.pointsEarned} نقطة تميز`
    : isEn
    ? 'Excellence'
    : 'امتياز وتفوق';

  const outerPadding = isVipMat ? '14px' : '12px';
  const outerBackground = isVipMat ? th.outerMatBg : '#ffffff';
  const isRoseBlossom = th.layoutVariant === 'rose_blossom';
  const titleFontFamily = isEn ? "'Georgia', 'Times New Roman', serif" : "'Amiri', 'Cairo', serif";
  const bodyFontFamily = isEn ? "'Georgia', 'Times New Roman', serif" : "'Cairo', 'Tajawal', sans-serif";
  const brandAlign = isEn ? 'left' : 'right';

  const headerHtml = hasTopBanner
    ? `
      <div style="position: relative; z-index: 2; background: ${th.bannerBg}; color: ${th.bannerText}; padding: 12px 26px; display: flex; align-items: center; justify-content: space-between; border-radius: ${th.layoutVariant === 'amethyst_creative' ? '14px 14px 28px 28px' : '4px'}; box-shadow: 0 4px 14px rgba(15,23,42,0.12);">
        <div style="text-align: ${brandAlign}; font-family: Georgia, serif; font-size: 11px; font-weight: 900; line-height: 1.35; color: ${th.bannerText};">
          <div>Nagah</div>
          <div>Training &amp; Consulting</div>
          <div style="color: ${th.bannerSubText};">Nagah-TC</div>
        </div>
        <div style="text-align: center; padding: 0 14px;">
          <h1 style="margin: 0; font-size: 31px; font-weight: 900; color: ${th.bannerText}; font-family: ${titleFontFamily}; line-height: 1.15;">${escapeHtml(certTitle)}</h1>
          <div style="font-size: 10px; letter-spacing: 2.8px; font-weight: 800; color: ${th.bannerSubText}; margin-top: 3px; font-family: monospace;">${resolvedSubEn}</div>
        </div>
        <img src="${escapeHtml(cert.logoUrl || '/icon-512.png')}" alt="${escapeHtml(isEn ? 'Nagah Training Center' : (cert.centerName || 'مركز النجاح'))}" onerror="this.src='/icon-512.png'" style="width: 60px; height: 60px; border-radius: 50%; object-fit: contain; background: #ffffff; padding: 4px; border: 3px solid ${th.bannerSubText};" />
      </div>
    `
    : `
      <div style="position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid ${th.innerBorder}; padding-bottom: 10px;">
        <div style="text-align: ${brandAlign}; font-family: Georgia, serif; font-size: 11px; font-weight: 900; line-height: 1.35; color: ${th.headerTitle};">
          <div>Nagah</div>
          <div>Training &amp; Consulting</div>
          <div style="color: ${th.headerSub};">Nagah-TC</div>
        </div>
        <div style="text-align: center; ${isVipMat ? `background: ${th.bannerBg}; padding: 8px 34px; border-radius: 999px; border: 2px solid #f59e0b;` : th.layoutVariant === 'crimson_medallion' ? `background: ${th.bannerBg}; padding: 8px 36px; border-radius: 8px; border: 2px solid #f59e0b;` : isRoseBlossom ? `background: linear-gradient(90deg, #fff1f5 0%, #fce7f3 50%, #fff1f5 100%); padding: 8px 36px; border-radius: 999px; border: 2px solid ${th.innerBorder};` : ''}">
          <h1 style="margin: 0; font-size: 31px; font-weight: 900; color: ${isVipMat || th.layoutVariant === 'crimson_medallion' ? th.bannerText : th.titleText}; font-family: ${titleFontFamily}; line-height: 1.15;">${isRoseBlossom ? `✿ ${escapeHtml(certTitle)} ✿` : escapeHtml(certTitle)}</h1>
          <div style="font-size: 10px; letter-spacing: 2.5px; font-weight: 800; color: ${isVipMat || th.layoutVariant === 'crimson_medallion' ? th.bannerSubText : th.titleSub}; margin-top: 2px; font-family: monospace;">${resolvedSubEn}</div>
        </div>
        <img src="${escapeHtml(cert.logoUrl || '/icon-512.png')}" alt="${escapeHtml(isEn ? 'Nagah Training Center' : (cert.centerName || 'مركز النجاح'))}" onerror="this.src='/icon-512.png'" style="width: 60px; height: 60px; border-radius: 50%; object-fit: contain; background: #ffffff; padding: 3px; border: 2px solid ${th.outerBorder};" />
      </div>
    `;

  const resolvedTrainerDisplay = isEn
    ? (cert.trainerNameEn && !hasArabicChars(cert.trainerNameEn)
        ? cert.trainerNameEn
        : cert.trainerName
        ? translateTrainerToEnglish(cert.trainerName)
        : 'Certified Instructor')
    : (cert.trainerName || 'المحاضر المشرف');

  const resolvedManagerDisplay = isEn
    ? (cert.managerName && !hasArabicChars(cert.managerName) ? cert.managerName : 'Dr. M. Ramadan Bkeet')
    : (cert.managerName || 'د. محمد رمضان بخيت');

  return `
    <div class="certificate-print-sheet" dir="${isEn ? 'ltr' : 'rtl'}" style="width: 297mm; height: 210mm; padding: ${outerPadding}; background: ${outerBackground}; box-sizing: border-box; position: relative; font-family: ${bodyFontFamily};">
      <div style="width: 100%; height: 100%; border: ${hasTopBanner ? `3px solid ${th.outerBorder}` : `6px double ${th.outerBorder}`}; border-radius: ${isRoseBlossom ? '18px' : '4px'}; background: ${th.paperGradient}; color: ${th.nameColor}; padding: ${hasSidePillar ? '18px 42px' : '20px 34px'}; display: flex; flex-direction: column; justify-content: space-between; text-align: center; position: relative; box-sizing: border-box; overflow: hidden;">
        ${hasSidePillar ? `
          <div style="position: absolute; top: 0; bottom: 0; right: 0; width: 16px; background: ${th.bannerBg}; border-left: 3px solid ${th.innerBorder};"></div>
          <div style="position: absolute; top: 0; bottom: 0; left: 0; width: 16px; background: ${th.bannerBg}; border-right: 3px solid ${th.innerBorder};"></div>
        ` : `<div style="position: absolute; inset: 10px; border: 1.5px solid ${th.innerBorder}; border-radius: ${isRoseBlossom ? '12px' : '2px'}; opacity: 0.55; pointer-events: none;"></div>`}

        <div style="position: absolute; top: 8px; right: ${hasSidePillar ? '24px' : '12px'}; font-size: 20px; color: ${th.rosetteColor};">${th.cornerSymbol}</div>
        <div style="position: absolute; top: 8px; left: ${hasSidePillar ? '24px' : '12px'}; font-size: 20px; color: ${th.rosetteColor};">${th.cornerSymbol}</div>
        <div style="position: absolute; bottom: 8px; right: ${hasSidePillar ? '24px' : '12px'}; font-size: 20px; color: ${th.rosetteColor};">${th.cornerSymbol}</div>
        <div style="position: absolute; bottom: 8px; left: ${hasSidePillar ? '24px' : '12px'}; font-size: 20px; color: ${th.rosetteColor};">${th.cornerSymbol}</div>

        ${headerHtml}

        <div style="position: relative; z-index: 2; flex: 1; display: flex; flex-direction: column; justify-content: space-evenly; align-items: center; padding: 6px 20px;">
          ${cert.traineePhoto ? `
            <div style="display: flex; align-items: center; justify-content: center; gap: 18px; width: 100%; max-width: 760px;">
              <div style="flex: 1; height: 1.5px; background: linear-gradient(${isEn ? 'to right' : 'to left'}, transparent, ${th.innerBorder}); opacity: 0.65;"></div>
              <div style="position: relative; width: 82px; height: 82px; border-radius: 50%; padding: 3px; background: linear-gradient(135deg, ${th.rosetteColor}, #f59e0b, ${th.innerBorder}); box-shadow: 0 6px 16px rgba(15,23,42,0.16); flex-shrink: 0;">
                <div style="width: 100%; height: 100%; border-radius: 50%; overflow: hidden; border: 2px solid #ffffff; background: #ffffff;">
                  <img src="${escapeHtml(cert.traineePhoto)}" alt="" style="width: 100%; height: 100%; object-fit: cover; object-position: center top;" onerror="this.parentElement.parentElement.parentElement.style.display='none'" />
                </div>
              </div>
              <div style="flex: 1; height: 1.5px; background: linear-gradient(${isEn ? 'to left' : 'to right'}, transparent, ${th.innerBorder}); opacity: 0.65;"></div>
            </div>
          ` : ''}
          <p style="margin: 0; font-size: ${cert.traineePhoto ? '14.5px' : '16px'}; font-weight: 800; color: ${th.introText};">${escapeHtml(introLine)}</p>
          <div>
            <div style="font-size: ${cert.traineePhoto ? (String(resolvedTraineeNameDisplay || '').length > 30 ? '27px' : '34px') : (String(resolvedTraineeNameDisplay || '').length > 32 ? '29px' : String(resolvedTraineeNameDisplay || '').length > 22 ? '34px' : '38px')}; font-weight: 900; font-family: ${titleFontFamily}; color: ${th.nameColor}; border-bottom: 3px solid ${th.nameRule}; display: inline-block; max-width: 96%; margin: 0 auto; padding: 2px 38px;">
              ${escapeHtml(resolvedTraineeNameDisplay)}
            </div>
            <div style="font-size: 12.5px; font-weight: 700; color: ${th.metaText}; margin-top: 5px;">
              ${cert.traineeCode ? `${isEn ? 'Trainee ID' : 'كود المتدرب'}: <strong style="color: ${th.metaStrong}; font-family: monospace;">${escapeHtml(cert.traineeCode)}</strong>` : ''}
              ${cert.traineeCode && resolvedGroupDisplay ? '&nbsp;&nbsp;|&nbsp;&nbsp;' : ''}
              ${resolvedGroupDisplay ? `${isEn ? 'Group' : 'المجموعة'}: <strong style="color: ${th.metaStrong};">${escapeHtml(resolvedGroupDisplay)}</strong>` : ''}
            </div>
          </div>
          <p style="margin: 0 auto; max-width: 820px; font-size: ${cert.traineePhoto ? '14px' : '15px'}; font-weight: 700; line-height: 1.65; color: ${th.praiseText}; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;">${escapeHtml(certStatement)}</p>
          ${resolvedAwardDisplay ? `
            <div style="margin: 0 auto; padding: 7px 36px; border: 2px solid ${th.plaqueBorder}; background: ${th.plaqueBg}; font-size: 16px; font-weight: 900; color: ${th.plaqueText}; display: inline-block; max-width: 840px; border-radius: ${th.layoutVariant === 'amethyst_creative' || isVipMat || isRoseBlossom ? '999px' : '6px'}; box-shadow: 0 3px 10px rgba(0,0,0,0.06);">
              ${isRoseBlossom ? '✿' : '★'} &nbsp; ${escapeHtml(resolvedAwardDisplay)} &nbsp; ${isRoseBlossom ? '✿' : '★'}
            </div>` : ''}
          <div style="margin: 0 auto; width: 100%; max-width: 860px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px;">
            <div style="padding: 7px 12px; border: 1.5px solid ${th.cardBorder}; background: ${th.cardBg}; border-radius: 10px;">
              <div style="font-size: 10.5px; color: ${th.cardLabel}; font-weight: 800;">${isEn ? 'Training Program' : 'الدورة التدريبية'}</div>
              <div style="font-size: 13.5px; color: ${th.cardValue}; font-weight: 900; margin-top: 2px;">${escapeHtml(resolvedCourseDisplay)}</div>
            </div>
            <div style="padding: 7px 12px; border: 1.5px solid ${th.cardBorder}; background: ${th.cardBg}; border-radius: 10px;">
              <div style="font-size: 10.5px; color: ${th.cardLabel}; font-weight: 800;">${isEn ? 'Assessment & Details' : 'التفاصيل والاستحقاق'}</div>
              <div style="font-size: 12.5px; color: ${th.cardValue}; font-weight: 900; margin-top: 2px;">${escapeHtml(resolvedDetailsDisplay)}</div>
            </div>
            <div style="padding: 7px 12px; border: 1.5px solid ${th.cardBorder}; background: ${th.cardBg}; border-radius: 10px;">
              <div style="font-size: 10.5px; color: ${th.cardLabel}; font-weight: 800;">${isEn ? 'Rating & Distinction' : 'التقييم والتميز'}</div>
              <div style="font-size: 13.5px; color: #f59e0b; font-weight: 900; margin-top: 2px;">${'★'.repeat(stars)} <span style="font-size: 11px; color: ${th.cardValue}; margin-${isEn ? 'left' : 'right'}: 4px;">${escapeHtml(pointsLabel)}</span></div>
            </div>
          </div>
        </div>

        <div style="position: relative; z-index: 2; display: grid; grid-template-columns: 1fr 1fr 1.2fr; align-items: end; padding-top: 9px; border-top: 2px solid ${th.footerBorder};">
          <div style="text-align: center;">
            <div style="font-size: 11px; color: ${th.footerLabel}; font-weight: 700;">${isEn ? 'Course Instructor' : 'المدرب المشرف'}</div>
            <div style="font-size: 13.5px; font-weight: 900; color: ${th.footerSign}; margin-top: 2px;">${escapeHtml(resolvedTrainerDisplay)}</div>
            ${cert.trainerSignatureUrl ? `<img src="${escapeHtml(cert.trainerSignatureUrl)}" style="height: 28px; margin: 3px auto 0; object-fit: contain; mix-blend-mode: multiply;" />` : '<div style="width: 110px; border-bottom: 1px solid #cbd5e1; margin: 14px auto 0;"></div>'}
          </div>
          <div style="display: flex; flex-direction: column; align-items: center; gap: 3px;">
            <img src="${qrImgSrc}" alt="QR" style="width: 56px; height: 56px; background: #fff; padding: 2px; border: 1.5px solid ${th.innerBorder}; border-radius: 6px;" />
            <div style="font-size: 10px; color: ${th.footerLabel}; font-weight: 700; font-family: monospace;">${escapeHtml(serial)} &bull; ${escapeHtml(issueDate)}</div>
          </div>
          <div style="display: flex; align-items: flex-end; justify-content: center; gap: 14px;">
            <div style="text-align: center;">
              <div style="font-size: 11px; color: ${th.footerLabel}; font-weight: 700;">${isEn ? 'Approved by' : 'يعتمد / مدير عام المركز'}</div>
              <div style="font-size: 13.5px; font-weight: 900; color: ${th.footerSign}; margin-top: 2px;">${escapeHtml(resolvedManagerDisplay)}</div>
              ${cert.signatureImageUrl ? `<img src="${escapeHtml(cert.signatureImageUrl)}" style="height: 28px; margin: 3px auto 0; object-fit: contain; mix-blend-mode: multiply;" />` : '<div style="width: 110px; border-bottom: 1px solid #cbd5e1; margin: 14px auto 0;"></div>'}
            </div>
            ${cert.sealImageUrl ? `
              <img src="${escapeHtml(cert.sealImageUrl)}" alt="Seal" style="width: 64px; height: 64px; object-fit: contain; mix-blend-mode: multiply;" />
            ` : `
              <div style="width: 64px; height: 64px; border-radius: 50%; border: 2px dashed ${th.rosetteColor}; display: flex; flex-direction: column; align-items: center; justify-content: center; background: rgba(255,255,255,0.85);">
                <span style="font-size: 18px; color: ${th.rosetteColor}; line-height: 1;">${th.cornerSymbol}</span>
                <span style="font-size: 8px; color: ${th.footerLabel}; font-weight: 900; margin-top: 2px;">${isEn ? 'VERIFIED' : 'معتمد'}</span>
              </div>
            `}
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Robust multi-page A4 PDF/Printer batch exporter:
 * Renders multiple certificates with clean page breaks so each certificate occupies
 * exactly one 297mm × 210mm A4 landscape page in a single unified print / PDF job!
 */
export function printBatchCertificatesAsA4Pdf(
  certificatesHtml: string[],
  title = 'طباعة شهادات الأوائل والناجحين - A4',
  dir: 'rtl' | 'ltr' = 'rtl'
): boolean {
  if (typeof document === 'undefined' || !certificatesHtml.length) return false;

  const printFrame = document.createElement('iframe');
  printFrame.style.position = 'fixed';
  printFrame.style.top = '-99999px';
  printFrame.style.left = '-99999px';
  printFrame.style.width = '297mm';
  printFrame.style.height = '210mm';
  printFrame.style.border = 'none';
  printFrame.style.visibility = 'hidden';
  document.body.appendChild(printFrame);

  const doc = printFrame.contentWindow?.document;
  if (!doc) {
    try {
      document.body.removeChild(printFrame);
    } catch {}
    window.print();
    return false;
  }

  const parentStyles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
    .map((el) => el.outerHTML)
    .join('\n');

  const pagesHtml = certificatesHtml.map((html, idx) => `
    <div class="a4-batch-page ${idx === certificatesHtml.length - 1 ? 'last-page' : ''}">
      ${html}
    </div>
  `).join('\n');

  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html dir="${dir}" lang="${dir === 'ltr' ? 'en' : 'ar'}">
    <head>
      <meta charset="utf-8" />
      <title>${title.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Amiri:wght@400;700;900&family=Aref+Ruqaa:wght@400;700&family=Tajawal:wght@400;500;700;800;900&display=swap" rel="stylesheet">
      ${parentStyles}
      <style>
        @page {
          size: A4 landscape;
          margin: 0mm;
        }
        *, *::before, *::after {
          box-sizing: border-box !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          font-family: 'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif;
        }
        .a4-batch-page {
          width: 297mm !important;
          height: 210mm !important;
          max-width: 297mm !important;
          max-height: 210mm !important;
          margin: 0 !important;
          padding: 0 !important;
          display: flex !important;
          align-items: stretch !important;
          justify-content: stretch !important;
          overflow: hidden !important;
          background: #ffffff !important;
          page-break-after: always !important;
          break-after: page !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }
        .a4-batch-page.last-page {
          page-break-after: auto !important;
          break-after: auto !important;
        }
        .a4-batch-page > .certificate-print-sheet,
        .a4-batch-page > .print-certificate-sheet,
        .a4-batch-page > .visual-a4-sheet {
          position: static !important;
          top: auto !important;
          left: auto !important;
          right: auto !important;
          width: 297mm !important;
          height: 210mm !important;
          max-width: 297mm !important;
          min-width: 297mm !important;
          max-height: 210mm !important;
          min-height: 210mm !important;
          margin: 0 !important;
          transform: none !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
          overflow: hidden !important;
        }
        .no-print {
          display: none !important;
        }
      </style>
    </head>
    <body>
      ${pagesHtml}
      <script>
        (function() {
          var printed = false;
          function triggerPrint() {
            if (printed) return;
            printed = true;
            try { window.focus(); } catch(e) {}
            try { window.print(); } catch(e) {}
            setTimeout(function() {
              try {
                if (window.frameElement && window.parent && window.parent.document && window.parent.document.body) {
                  window.parent.document.body.removeChild(window.frameElement);
                }
              } catch(e) {}
            }, 1500);
          }
          function waitForAssetsAndPrint() {
            var imgs = Array.prototype.slice.call(document.images || []);
            if (!imgs.length) {
              setTimeout(triggerPrint, 350);
              return;
            }
            var loaded = 0;
            var total = imgs.length;
            function doneOne() {
              loaded++;
              if (loaded >= total) setTimeout(triggerPrint, 250);
            }
            imgs.forEach(function(img) {
              if (img.complete) {
                doneOne();
              } else {
                img.addEventListener('load', doneOne);
                img.addEventListener('error', doneOne);
              }
            });
            setTimeout(triggerPrint, 2200);
          }
          if (document.readyState === 'complete') {
            waitForAssetsAndPrint();
          } else {
            window.addEventListener('load', waitForAssetsAndPrint);
          }
        })();
      </script>
    </body>
    </html>
  `);
  doc.close();
  return true;
}
