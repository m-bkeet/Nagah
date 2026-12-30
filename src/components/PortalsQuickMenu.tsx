import React, { useState, useRef, useEffect } from 'react';
import {
  Monitor,
  GraduationCap,
  Users,
  UserCheck,
  FileSpreadsheet,
  BookmarkCheck,
  Sparkles,
  Laptop,
  Home,
  Copy,
  Check,
  ExternalLink,
  Globe,
  Zap,
  Layers,
  X,
  Send,
  Download
} from 'lucide-react';
import { useCenter } from '../context/CenterContext';
import {
  DEFAULT_VERCEL_URL,
  LIVE_LAB_SERVER_URL,
  getLiveLabServerUrl,
  getVercelBaseUrl
} from '../utils/urlHelper';
import { buildNagahLabStudentBat } from '../utils/labBatGenerator';

interface PortalsQuickMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

interface PortalItem {
  id: string;
  title: string;
  subtitle: string;
  queryPath: string;
  icon: React.ElementType;
  lightBadgeColor: string;
  darkBadgeColor: string;
}

export const PortalsQuickMenu: React.FC<PortalsQuickMenuProps> = ({ isOpen, onClose }) => {
  const { showToast, settings, serverIp } = useCenter();
  const menuRef = useRef<HTMLDivElement>(null);

  const isPrivateLanIp = (ip?: string) =>
    Boolean(ip && /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip.trim()));

  const isLocalHostSession =
    typeof window !== 'undefined' &&
    (/^(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(window.location.hostname || '') ||
      Boolean((window as any).nagahDesktop));

  const [domainMode, setDomainMode] = useState<'platform' | 'Cloud'>(() =>
    isLocalHostSession ? 'platform' : 'Cloud'
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const resolveLanOrigin = (): string => {
    if (typeof window !== 'undefined') {
      const port = window.location.port || '3000';
      if (isPrivateLanIp(serverIp)) {
        return `http://${serverIp.trim()}:${port}`;
      }
      if (isPrivateLanIp(window.location.hostname)) {
        return window.location.origin.replace(/\/+$/, '');
      }
      if (/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)) {
        return window.location.origin.replace(/\/+$/, '');
      }
      return getLiveLabServerUrl().replace(/\/+$/, '') || LIVE_LAB_SERVER_URL;
    }
    return LIVE_LAB_SERVER_URL;
  };

  const [platformOrigin, setPlatformOrigin] = useState<string>(() => resolveLanOrigin());

  const [vercelDomain, setVercelDomain] = useState<string>(() => {
    const settingsDomain =
      settings?.customDomain && !settings.customDomain.includes('nagah-ms.Cloud.app')
        ? settings.customDomain.replace(/\/+$/, '')
        : '';
    if (typeof window !== 'undefined') {
      const resolved = getVercelBaseUrl();
      if (resolved && !resolved.includes('nagah-ms.Cloud.app')) {
        return resolved;
      }
    }
    return settingsDomain || DEFAULT_VERCEL_URL;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setPlatformOrigin(resolveLanOrigin());
      const saved = localStorage.getItem('nagah_custom_vercel_url')?.trim();
      if (saved && saved.includes('nagah-ms.Cloud.app')) {
        localStorage.removeItem('nagah_custom_vercel_url');
      }
      if (window.location.origin.includes('Cloud.app') && !window.location.origin.includes('nagah-ms.Cloud.app')) {
        setVercelDomain(window.location.origin.replace(/\/+$/, ''));
      } else if (settings?.customDomain && !settings.customDomain.includes('nagah-ms.Cloud.app')) {
        setVercelDomain(settings.customDomain.replace(/\/+$/, ''));
      } else {
        setVercelDomain(getVercelBaseUrl());
      }
    }
  }, [settings?.customDomain, serverIp]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const portals: PortalItem[] = [
    {
      id: 'lab_device',
      title: 'Ø¨ÙˆØ§Ø¨Ø© Ø£Ø¬Ù‡Ø²Ø© Ø§Ù„Ù…Ø¹Ù…Ù„ (Ø§Ù„ÙƒØ´Ùƒ Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠ)',
      subtitle: 'Ø¯Ø®ÙˆÙ„ Ø§Ù„Ø·Ù„Ø§Ø¨ Ø£Ø«Ù†Ø§Ø¡ Ø§Ù„Ø­ØµØ© ÙˆØ§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø§Ù„Ù…Ø¨Ø§Ø´Ø±',
      queryPath: '/?view=kiosk',
      icon: Monitor,
      lightBadgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      darkBadgeColor: 'dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800'
    },
    {
      id: 'interactive_exam',
      title: 'Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ø§Ù„Ø£ÙˆÙ†Ù„Ø§ÙŠÙ† Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠØ©',
      subtitle: 'Ù…Ù†ØµØ© Ø£Ø¯Ø§Ø¡ Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†Ø§Øª ÙˆØ§Ù„ØªØµØ­ÙŠØ­ Ø§Ù„ÙÙˆØ±ÙŠ',
      queryPath: '/?view=interactive-exam',
      icon: Sparkles,
      lightBadgeColor: 'bg-cyan-50 text-cyan-700 border-cyan-200',
      darkBadgeColor: 'dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800'
    },
    {
      id: 'student_portal',
      title: 'Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ù…ØªØ¯Ø±Ø¨ÙŠÙ† ÙˆØ§Ù„Ø·Ù„Ø§Ø¨',
      subtitle: 'Ø§Ù„Ø¯Ø±Ø¬Ø§ØªØŒ Ø§Ù„Ø´Ù‡Ø§Ø¯Ø§Øª Ø§Ù„Ø±Ø³Ù…ÙŠØ© ÙˆØ§Ù„ÙˆØ§Ø¬Ø¨Ø§Øª',
      queryPath: '/?view=student_portal',
      icon: GraduationCap,
      lightBadgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      darkBadgeColor: 'dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
    },
    {
      id: 'parent_portal',
      title: 'Ø¨ÙˆØ§Ø¨Ø© Ø£ÙˆÙ„ÙŠØ§Ø¡ Ø§Ù„Ø£Ù…ÙˆØ±',
      subtitle: 'Ù…ØªØ§Ø¨Ø¹Ø© Ø­Ø¶ÙˆØ± Ø§Ù„Ø£Ø¨Ù†Ø§Ø¡ ÙˆØ§Ù„Ù†ØªØ§Ø¦Ø¬ ÙˆØ§Ù„ØªÙ‚Ø§Ø±ÙŠØ±',
      queryPath: '/?view=parent_portal',
      icon: Users,
      lightBadgeColor: 'bg-teal-50 text-teal-700 border-teal-200',
      darkBadgeColor: 'dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800'
    },
    {
      id: 'trainer_portal',
      title: 'Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ù…Ø¯Ø±Ø¨ÙŠÙ† ÙˆØ§Ù„Ù…Ø­Ø§Ø³Ø¨ÙŠÙ† (TR / ACC)',
      subtitle: 'Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ø¬Ù„Ø³Ø§Øª ÙˆØ§Ù„Ø­Ø¶ÙˆØ± ÙˆØ§Ù„ØªØ­ØµÙŠÙ„ Ø§Ù„Ù…Ø§Ù„ÙŠ',
      queryPath: '/?view=trainer_portal',
      icon: UserCheck,
      lightBadgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
      darkBadgeColor: 'dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
    },
    {
      id: 'student_registration',
      title: 'Ø§Ø³ØªÙ…Ø§Ø±Ø© ØªØ³Ø¬ÙŠÙ„ Ù…ØªØ¯Ø±Ø¨ Ø¬Ø¯ÙŠØ¯',
      subtitle: 'Ø§Ù„Ø±Ø§Ø¨Ø· Ø§Ù„Ù…Ø¨Ø§Ø´Ø± Ù„ØªÙ‚Ø¯ÙŠÙ… ÙˆØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø·Ù„Ø§Ø¨',
      queryPath: '/?view=register',
      icon: FileSpreadsheet,
      lightBadgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
      darkBadgeColor: 'dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800'
    },
    {
      id: 'trainer_registration',
      title: 'Ø§Ø³ØªÙ…Ø§Ø±Ø© Ø§Ù†Ø¶Ù…Ø§Ù… ÙˆØªÙˆØ¸ÙŠÙ Ø§Ù„Ù…Ø¯Ø±Ø¨ÙŠÙ†',
      subtitle: 'Ø±Ø§Ø¨Ø· ØªÙ‚Ø¯ÙŠÙ… Ø§Ù„Ù…Ø¯Ø±Ø¨ÙŠÙ† Ø§Ù„Ø¬Ø¯Ø¯ Ù„Ù„Ù…Ø±ÙƒØ²',
      queryPath: '/?view=register-trainer',
      icon: BookmarkCheck,
      lightBadgeColor: 'bg-pink-50 text-pink-700 border-pink-200',
      darkBadgeColor: 'dark:bg-pink-950/50 dark:text-pink-300 dark:border-pink-800'
    },
    {
      id: 'public_home',
      title: 'Ø§Ù„ØµÙØ­Ø© Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ© (Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ)',
      subtitle: 'Ø§Ù„ÙˆØ§Ø¬Ù‡Ø© Ø§Ù„Ø¹Ø§Ù…Ø© ÙˆÙ„ÙˆØ­Ø© Ø§Ù„Ø´Ø±Ù ÙˆØ¥Ø¹Ù„Ø§Ù†Ø§Øª Ø§Ù„Ù…Ø±ÙƒØ²',
      queryPath: '/?view=public_home',
      icon: Home,
      lightBadgeColor: 'bg-sky-50 text-sky-700 border-sky-200',
      darkBadgeColor: 'dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800'
    },
    {
      id: 'admin_login',
      title: 'Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© ÙˆØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„',
      subtitle: 'Ø§Ù„Ø¯Ø®ÙˆÙ„ Ù„Ù„ÙˆØ­Ø© Ø§Ù„ØªØ­ÙƒÙ… ÙˆØ§Ù„Ù…ÙˆØ¸ÙÙŠÙ†',
      queryPath: '/?view=login',
      icon: Laptop,
      lightBadgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
      darkBadgeColor: 'dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
    }
  ];

  const getBaseForMode = (mode: 'platform' | 'Cloud') =>
    (mode === 'Cloud' ? vercelDomain : platformOrigin).replace(/\/+$/, '');

  const getFullUrl = (portal: PortalItem, mode: 'platform' | 'Cloud') =>
    `${getBaseForMode(mode)}${portal.queryPath}`;

  const copyText = async (text: string, key: string, toastMsg: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedId(key);
      showToast(toastMsg, 'success');
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      showToast('ØªØ¹Ø°Ø± Ø§Ù„Ù†Ø³Ø® Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ', 'error');
    }
  };

  const handleCopyUrl = async (portal: PortalItem, specificMode?: 'platform' | 'Cloud') => {
    const targetMode = specificMode || domainMode;
    const url = getFullUrl(portal, targetMode);
    const modeLabel = targetMode === 'Cloud' ? 'Cloud' : 'Ø§Ù„Ø³ÙŠØ±ÙØ± Ø§Ù„Ù…Ø¨Ø§Ø´Ø±';
    await copyText(url, `${portal.id}-${targetMode}`, `ØªÙ… Ù†Ø³Ø® Ø±Ø§Ø¨Ø· "${portal.title}" (${modeLabel}) Ø¨Ù†Ø¬Ø§Ø­!`);
  };

  const handleOpenUrl = (portal: PortalItem, specificMode?: 'platform' | 'Cloud') => {
    const url = getFullUrl(portal, specificMode || domainMode);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleShareWhatsApp = (portal: PortalItem) => {
    const url = getFullUrl(portal, domainMode);
    const centerName = settings?.centerName || 'Ù…Ø±ÙƒØ² Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª';
    const message = encodeURIComponent(
      `ðŸŒŸ *${centerName}*\n\n` +
      `ðŸ“Œ *${portal.title}*\n` +
      `${portal.subtitle}\n\n` +
      `ðŸ”— *Ø±Ø§Ø¨Ø· Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„Ù…Ø¨Ø§Ø´Ø±:*\n${url}`
    );
    window.open(`https://api.whatsapp.com/send?text=${message}`, '_blank');
  };

  const handleCopyAllLinks = async () => {
    const centerName = settings?.centerName || 'Ù…Ø±ÙƒØ² Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª';
    const modeTitle = domainMode === 'Cloud' ? 'Cloud' : 'Ø§Ù„Ù…Ù†ØµØ© Ø§Ù„Ù…Ø¨Ø§Ø´Ø±Ø©';
    let text = `ðŸŒŸ *Ø¯Ù„ÙŠÙ„ Ø±ÙˆØ§Ø¨Ø· ÙˆØ¨ÙˆØ§Ø¨Ø§Øª ${centerName} (${modeTitle})* ðŸŒŸ\n\n`;
    portals.forEach((p, index) => {
      text += `${index + 1}ï¸âƒ£ *${p.title}*\n`;
      text += `ðŸ”— ${getFullUrl(p, domainMode)}\n\n`;
    });
    text += `âœ¨ ØªÙ… Ø¥Ø¹Ø¯Ø§Ø¯ Ù‡Ø°Ù‡ Ø§Ù„Ø±ÙˆØ§Ø¨Ø· Ù„ØªØ³Ù‡ÙŠÙ„ Ø§Ù„ÙˆØµÙˆÙ„ Ø§Ù„Ù…Ø¨Ø§Ø´Ø± Ù„ÙƒØ§ÙØ© Ø¨ÙˆØ§Ø¨Ø§Øª Ø§Ù„Ù…Ø±ÙƒØ².`;
    await copyText(text, 'all-links', 'ØªÙ… Ù†Ø³Ø® Ø¯Ù„ÙŠÙ„ Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø±ÙˆØ§Ø¨Ø· Ø¨Ø§Ù„ÙƒØ§Ù…Ù„ Ø¨Ù†Ø¬Ø§Ø­!');
  };

  const standaloneLanLabBase = (isPrivateLanIp(serverIp)
    ? `http://${serverIp.trim()}:${typeof window !== 'undefined' && window.location.port ? window.location.port : '3000'}`
    : platformOrigin
  ).replace(/\/$/, '');
  const standaloneLanLabUrl = `${standaloneLanLabBase}/lab`;

  const handleDownloadLabBat = (forceLan = true) => {
    const baseUrl = (forceLan && (isLocalHostSession || isPrivateLanIp(serverIp))
      ? standaloneLanLabBase
      : getBaseForMode(domainMode)
    ).replace(/\/$/, '');
    const kioskUrl = `${baseUrl}/lab`;
    const batContent = buildNagahLabStudentBat(kioskUrl, baseUrl);

    try {
      const blob = new Blob([batContent], { type: 'application/octet-stream' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'Nagah-Lab-Student.bat';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      showToast('ØªÙ… ØªÙ†Ø²ÙŠÙ„ Ù…Ù„Ù ØªØ«Ø¨ÙŠØª Ù…Ø¹Ù…Ù„ Ø§Ù„Ù†Ø¬Ø§Ø­ â€” Ø´ØºÙ‘Ù„Ù‡ Ù…Ù† Ù…Ø¬Ù„Ø¯ Ø§Ù„ØªÙ†Ø²ÙŠÙ„Ø§Øª Ù…Ø¨Ø§Ø´Ø±Ø© (ÙˆÙ„Ø§ ØªØ±Ø³Ù„Ù‡ Ø¹Ø¨Ø± ÙˆØ§ØªØ³Ø§Ø¨ Ø­ØªÙ‰ Ù„Ø§ ÙŠØ­Ø¬Ø¨Ù‡).', 'success');
    } catch {
      const link = document.createElement('a');
      link.href = `/api/download/lab-student-bat?url=${encodeURIComponent(kioskUrl)}`;
      link.download = 'Nagah-Lab-Student.bat';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div
      ref={menuRef}
      className="absolute top-full left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-0 mt-2 w-[345px] sm:w-[440px] max-w-[92vw] max-h-[84vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl shadow-slate-500/15 dark:shadow-black/60 z-[100] overflow-hidden animate-in fade-in zoom-in-95 duration-150 font-sans text-right"
      dir="rtl"
    >
      {/* Header Bar */}
      <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-none">
              Ø±ÙˆØ§Ø¨Ø· ÙˆØ¨ÙˆØ§Ø¨Ø§Øª Ø§Ù„Ù…Ø±ÙƒØ²
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate max-w-[260px]" dir="ltr">
              {getBaseForMode(domainMode).replace(/^https?:\/\//, '')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer"
          title="Ø¥ØºÙ„Ø§Ù‚"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Dedicated Standalone LAN Lab Portal Card â€” 100% Local Network (LAN) & Independently Installable */}
      <div className="px-3 pt-2.5 pb-2 bg-gradient-to-l from-emerald-50 via-teal-50/70 to-white dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900 border-b border-emerald-200/80 dark:border-emerald-800/50 shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img src="/icon-192.png?v=3" alt="Ù…Ø¹Ù…Ù„ Ø§Ù„Ù†Ø¬Ø§Ø­" className="w-7 h-7 rounded-full shadow-xs shrink-0" />
            <div className="min-w-0">
              <div className="text-[11.5px] font-black text-emerald-900 dark:text-emerald-200 truncate">
                Ø¨ÙˆØ§Ø¨Ø© Ù…Ø¹Ù…Ù„ Ø§Ù„Ù†Ø¬Ø§Ø­ Ø§Ù„Ù…Ø³ØªÙ‚Ù„Ø© (LAN Ù…Ø­Ù„ÙŠ)
              </div>
              <div className="text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-400 truncate" dir="ltr">
                {standaloneLanLabUrl}
              </div>
            </div>
          </div>
          <span className="px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[9px] font-black shrink-0">
            LAN
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => copyText(standaloneLanLabUrl, 'lan-lab-url', 'ØªÙ… Ù†Ø³Ø® Ø±Ø§Ø¨Ø· Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ù…Ø¹Ù…Ù„ Ø§Ù„Ù…Ø­Ù„ÙŠØ© (LAN) â€” Ø§ÙØªØ­Ù‡ Ø¹Ù„Ù‰ Ù…ØªØµÙØ­ Ø£Ø¬Ù‡Ø²Ø© Ø§Ù„Ø·Ù„Ø§Ø¨ ÙˆØ«Ø¨Ù‘ØªÙ‡ ÙƒØªØ·Ø¨ÙŠÙ‚ Ù…Ø³ØªÙ‚Ù„!')}
            className="py-1.5 px-2 rounded-lg bg-white hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-emerald-800 dark:text-emerald-200 border border-emerald-300/80 dark:border-emerald-700 text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer"
          >
            {copiedId === 'lan-lab-url' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            <span>{copiedId === 'lan-lab-url' ? 'ØªÙ… Ø§Ù„Ù†Ø³Ø®' : 'Ù†Ø³Ø® LAN'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.open(standaloneLanLabUrl, '_blank', 'noopener,noreferrer')}
            className="py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer"
          >
            <ExternalLink className="w-3 h-3" />
            <span>ÙØªØ­ Ù„Ù„ØªØ«Ø¨ÙŠØª</span>
          </button>
          <button
            type="button"
            onClick={() => handleDownloadLabBat(true)}
            className="py-1.5 px-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer"
            title="ØªÙ†Ø²ÙŠÙ„ Ù…Ù„Ù ØªØ«Ø¨ÙŠØª Ù…Ø¹Ù…Ù„ Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¹Ù„Ù‰ Ø£Ø¬Ù‡Ø²Ø© Ø§Ù„Ø·Ù„Ø§Ø¨ Ø¨Ø±Ø¨Ø· LAN ÙˆØ£ÙŠÙ‚ÙˆÙ†Ø© Ø§Ù„Ù†Ø¬Ø§Ø­ Ø§Ù„Ø¯Ø§Ø¦Ø±ÙŠØ©"
          >
            <Download className="w-3 h-3" />
            <span>Ù…Ù„Ù Ø§Ù„ØªØ«Ø¨ÙŠØª</span>
          </button>
        </div>
      </div>

      {/* Domain Switcher */}
      <div className="px-3 pt-2 pb-2 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800/80 shrink-0">
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/90 rounded-xl border border-slate-200/80 dark:border-slate-700/60">
          <button
            type="button"
            onClick={() => setDomainMode('platform')}
            className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              domainMode === 'platform'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm border border-slate-200/60 dark:border-slate-600'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>Ø§Ù„Ø´Ø¨ÙƒØ© Ø§Ù„Ù…Ø­Ù„ÙŠØ© (LAN)</span>
          </button>

          <button
            type="button"
            onClick={() => setDomainMode('Cloud')}
            className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              domainMode === 'Cloud'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm border border-slate-200/60 dark:border-slate-600'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span>Ø±Ø§Ø¨Ø· ÙÙŠØ±Ø³Ù„ (Ø£ÙˆÙ†Ù„Ø§ÙŠÙ†)</span>
          </button>
        </div>
      </div>

      {/* Portals List */}
      <div className="px-2.5 py-2 space-y-1.5 overflow-y-auto flex-1 min-h-0 custom-scrollbar">
        {portals.map((portal) => {
          const Icon = portal.icon;
          const isCopied = copiedId === `${portal.id}-${domainMode}`;

          return (
            <div
              key={portal.id}
              className="p-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 hover:bg-slate-100/80 dark:bg-slate-800/40 dark:hover:bg-slate-800/80 transition-all flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${portal.lightBadgeColor} ${portal.darkBadgeColor}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    {portal.title}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate font-mono text-right" dir="ltr">
                    {portal.queryPath}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyUrl(portal)}
                  className={`px-2 py-1 rounded-lg text-[10.5px] font-bold flex items-center gap-1 border transition-all cursor-pointer ${
                    isCopied
                      ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm'
                      : 'bg-white hover:bg-indigo-50 text-indigo-600 border-slate-200 hover:border-indigo-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-indigo-300 dark:border-slate-700'
                  }`}
                  title="Ù†Ø³Ø® Ø§Ù„Ø±Ø§Ø¨Ø· Ø¨Ù†Ù‚Ø±Ø© ÙˆØ§Ø­Ø¯Ø©"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3 h-3 text-white" />
                      <span>ØªÙ…</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Ù†Ø³Ø®</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenUrl(portal)}
                  className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:text-indigo-300 dark:hover:bg-slate-700 border border-transparent hover:border-indigo-200 dark:hover:border-slate-600 transition-all cursor-pointer"
                  title="ÙØªØ­ ÙÙŠ ØªØ¨ÙˆÙŠØ¨ Ø¬Ø¯ÙŠØ¯"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleShareWhatsApp(portal)}
                  className="p-1 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:text-emerald-300 dark:hover:bg-slate-700 border border-transparent hover:border-emerald-200 dark:hover:border-slate-600 transition-all cursor-pointer"
                  title="Ù…Ø´Ø§Ø±ÙƒØ© Ø¹Ø¨Ø± ÙˆØ§ØªØ³Ø§Ø¨"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Compact DNS Tip */}
      <div className="px-3 py-1.5 bg-amber-500/10 border-t border-amber-500/20 text-[10px] text-amber-800 dark:text-amber-300 flex items-center gap-1.5 shrink-0">
        <span className="shrink-0">ðŸ’¡</span>
        <span className="leading-snug">
          Ù„Ùˆ Ø¸Ù‡Ø± Ø®Ø·Ø£ <span className="font-mono font-bold">DNS_PROBE</span> Ø¹Ù„Ù‰ Ø¨Ø§Ù‚Ø§Øª Ø§Ù„Ù…ÙˆØ¨Ø§ÙŠÙ„ØŒ Ø§Ø³ØªØ®Ø¯Ù… Wi-Fi Ø£Ùˆ ÙØ¹Ù‘Ù„ Secure DNS ÙÙŠ Chrome.
        </span>
      </div>

      {/* Footer Actions */}
      <div className="p-2.5 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 shrink-0 space-y-1.5">
        <button
          type="button"
          onClick={() => handleDownloadLabBat(true)}
          className="w-full py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-sm"
          title="Ù†Ø²Ù‘Ù„ Ø§Ù„Ù…Ù„Ù Ø§Ù„ØµØºÙŠØ± ÙˆØ¶Ø¹Ù‡ Ø¹Ù„Ù‰ Ø£Ø¬Ù‡Ø²Ø© Ø§Ù„Ø·Ù„Ø§Ø¨ Ù„ÙØªØ­ Ø§Ù„Ù…Ø¹Ù…Ù„ Ø¹Ø¨Ø± Ø§Ù„Ø´Ø¨ÙƒØ© Ø§Ù„Ù…Ø­Ù„ÙŠØ© LAN Ø¨Ø£ÙŠÙ‚ÙˆÙ†Ø© Ø§Ù„Ù†Ø¬Ø§Ø­ Ø§Ù„Ø¯Ø§Ø¦Ø±ÙŠØ©"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>ØªÙ†Ø²ÙŠÙ„ Ù…Ù„Ù ØªØ«Ø¨ÙŠØª Ù…Ø¹Ù…Ù„ LAN Ù„Ù„Ø·Ù„Ø§Ø¨ (Nagah-Lab-Student.bat)</span>
        </button>

        <button
          type="button"
          onClick={handleCopyAllLinks}
          className={`w-full py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
            copiedId === 'all-links'
              ? 'bg-emerald-500 text-white border-emerald-600'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-700 shadow-sm'
          }`}
        >
          {copiedId === 'all-links' ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>ØªÙ… Ù†Ø³Ø® Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø±ÙˆØ§Ø¨Ø·!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Ù†Ø³Ø® Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø±ÙˆØ§Ø¨Ø· ÙƒØ±Ø³Ø§Ù„Ø© Ø¬Ø§Ù‡Ø²Ø©</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
