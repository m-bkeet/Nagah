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
  Download,
  Wrench,
  HelpCircle
} from 'lucide-react';
import { useCenter } from '../context/CenterContext';
import {
  DEFAULT_CLOUD_URL,
  getCloudBaseUrl
} from '../utils/urlHelper';
import {
  getPlatformLinkSettings,
  isLocalOrPrivateUrl,
  isRetiredCloudHost
} from '../config/platformLinks';
import { buildNagahLabStudentBat } from '../utils/labBatGenerator';
import { buildNagahLanNetworkFixBat } from '../utils/lanNetworkFixBatGenerator';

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
  const [hoveredToolHint, setHoveredToolHint] = useState<string | null>(null);

  const resolveLanOrigin = (): string => {
    const savedLinks = getPlatformLinkSettings();
    const configuredLan = (savedLinks.lanBaseUrl || savedLinks.localBaseUrl || '').replace(/\/+$/, '');
    const primaryIp = String(settings?.primaryCenterIp || '').trim();
    const isStalePlaceholderIp = (ip?: string) =>
      Boolean(ip && /^192\.168\.1\.(2|10)$/i.test(ip.trim()));
    if (typeof window !== 'undefined') {
      const port = window.location.port || '3000';
      if (isPrivateLanIp(serverIp)) {
        return `http://${serverIp.trim()}:${port}`;
      }
      if (isPrivateLanIp(window.location.hostname)) {
        return window.location.origin.replace(/\/+$/, '');
      }
      if (isPrivateLanIp(primaryIp) && !isStalePlaceholderIp(primaryIp)) {
        return `http://${primaryIp}:3000`;
      }
      if (
        configuredLan &&
        !/127\.0\.0\.1|localhost|192\.168\.1\.(2|10)(?::3000)?$/i.test(configuredLan)
      ) {
        return configuredLan;
      }
      if (isLocalHostSession) {
        return window.location.origin.replace(/\/+$/, '');
      }
      return 'http://localhost:3000';
    }
    return configuredLan || 'http://localhost:3000';
  };

  const resolveSafeCloudOrigin = (): string => {
    const savedLinks = getPlatformLinkSettings();
    if (savedLinks.cloudBaseUrl && !isLocalOrPrivateUrl(savedLinks.cloudBaseUrl) && !isRetiredCloudHost(savedLinks.cloudBaseUrl)) {
      return savedLinks.cloudBaseUrl.replace(/\/+$/, '');
    }
    const settingsDomain =
      settings?.customDomain && !isLocalOrPrivateUrl(settings.customDomain) && !isRetiredCloudHost(settings.customDomain)
        ? settings.customDomain.replace(/\/+$/, '')
        : '';
    if (settingsDomain) return settingsDomain;
    return getCloudBaseUrl() || DEFAULT_CLOUD_URL;
  };

  const [platformOrigin, setPlatformOrigin] = useState<string>(() => resolveLanOrigin());
  const [cloudDomain, setCloudDomain] = useState<string>(() => resolveSafeCloudOrigin());

  useEffect(() => {
    const syncDomains = () => {
      setPlatformOrigin(resolveLanOrigin());
      setCloudDomain(resolveSafeCloudOrigin());
    };
    syncDomains();
    if (typeof window !== 'undefined') {
      window.addEventListener('nagah-links-updated', syncDomains);
      return () => window.removeEventListener('nagah-links-updated', syncDomains);
    }
  }, [settings?.customDomain, settings?.primaryCenterIp, serverIp]);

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
      title: 'بوابة أجهزة المعمل (الكشك)',
      subtitle: 'دخول الطلاب أثناء الحصة والاختبار',
      queryPath: '/?view=kiosk',
      icon: Monitor,
      lightBadgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      darkBadgeColor: 'dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800'
    },
    {
      id: 'interactive_exam',
      title: 'بوابة الاختبارات الأونلاين',
      subtitle: 'أداء الامتحانات والتصحيح الفوري',
      queryPath: '/?view=interactive-exam',
      icon: Sparkles,
      lightBadgeColor: 'bg-cyan-50 text-cyan-700 border-cyan-200',
      darkBadgeColor: 'dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800'
    },
    {
      id: 'student_portal',
      title: 'بوابة المتدربين والطلاب',
      subtitle: 'الدرجات والشهادات والواجبات',
      queryPath: '/?view=student_portal',
      icon: GraduationCap,
      lightBadgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      darkBadgeColor: 'dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
    },
    {
      id: 'parent_portal',
      title: 'بوابة أولياء الأمور',
      subtitle: 'متابعة الحضور والنتائج والتقارير',
      queryPath: '/?view=parent_portal',
      icon: Users,
      lightBadgeColor: 'bg-teal-50 text-teal-700 border-teal-200',
      darkBadgeColor: 'dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800'
    },
    {
      id: 'trainer_portal',
      title: 'بوابة المدربين والمحاسبين',
      subtitle: 'إدارة الجلسات والحضور والتحصيل',
      queryPath: '/?view=trainer_portal',
      icon: UserCheck,
      lightBadgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
      darkBadgeColor: 'dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
    },
    {
      id: 'student_registration',
      title: 'استمارة تسجيل متدرب جديد',
      subtitle: 'الرابط المباشر لتسجيل الطلاب',
      queryPath: '/?view=register',
      icon: FileSpreadsheet,
      lightBadgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
      darkBadgeColor: 'dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800'
    },
    {
      id: 'trainer_registration',
      title: 'استمارة انضمام المدربين',
      subtitle: 'رابط تقديم المدربين الجدد',
      queryPath: '/?view=register-trainer',
      icon: BookmarkCheck,
      lightBadgeColor: 'bg-pink-50 text-pink-700 border-pink-200',
      darkBadgeColor: 'dark:bg-pink-950/50 dark:text-pink-300 dark:border-pink-800'
    },
    {
      id: 'public_home',
      title: 'الصفحة الرئيسية (النجاح بوك)',
      subtitle: 'لوحة الشرف وإعلانات المركز',
      queryPath: '/?view=public_home',
      icon: Home,
      lightBadgeColor: 'bg-sky-50 text-sky-700 border-sky-200',
      darkBadgeColor: 'dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800'
    },
    {
      id: 'admin_login',
      title: 'بوابة الإدارة وتسجيل الدخول',
      subtitle: 'الدخول للوحة التحكم والموظفين',
      queryPath: '/?view=login',
      icon: Laptop,
      lightBadgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
      darkBadgeColor: 'dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
    }
  ];

  const isExternalSharePortal = (portalId: string) =>
    ['parent_portal', 'student_portal', 'interactive_exam', 'student_registration', 'trainer_registration', 'public_home'].includes(portalId);

  const getBaseForMode = (mode: 'platform' | 'Cloud', forceCloud = false) =>
    (forceCloud || mode === 'Cloud' ? cloudDomain : platformOrigin).replace(/\/+$/, '');

  const getFullUrl = (portal: PortalItem, mode: 'platform' | 'Cloud', forceExternalCloud = false) => {
    const mustUseCloud = forceExternalCloud || mode === 'Cloud';
    const base = getBaseForMode(mode, mustUseCloud);
    if (forceExternalCloud && isLocalOrPrivateUrl(base)) {
      return `${cloudDomain.replace(/\/+$/, '')}${portal.queryPath}`;
    }
    return `${base}${portal.queryPath}`;
  };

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
      showToast('تعذر النسخ التلقائي', 'error');
    }
  };

  const handleCopyUrl = async (portal: PortalItem, specificMode?: 'platform' | 'Cloud') => {
    const targetMode = specificMode || (isExternalSharePortal(portal.id) ? 'Cloud' : domainMode);
    const url = getFullUrl(portal, targetMode, isExternalSharePortal(portal.id) && targetMode === 'Cloud');
    const modeLabel = targetMode === 'Cloud' ? 'وضع السحابة' : 'الوضع المحلي';
    await copyText(url, `${portal.id}-${targetMode}`, `تم نسخ رابط "${portal.title}" (${modeLabel}) بنجاح!`);
  };

  const handleOpenUrl = (portal: PortalItem, specificMode?: 'platform' | 'Cloud') => {
    const url = getFullUrl(portal, specificMode || domainMode);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleShareWhatsApp = (portal: PortalItem) => {
    const url = getFullUrl(portal, 'Cloud', true);
    const centerName = settings?.centerName || 'مركز النجاح للتدريب والاستشارات';
    const message = encodeURIComponent(
      `🌟 *${centerName}*\n\n` +
      `📌 *${portal.title}*\n` +
      `${portal.subtitle}\n\n` +
      `🔗 *رابط الدخول المباشر:*\n${url}`
    );
    const a = document.createElement('a');
    a.href = `https://api.whatsapp.com/send?text=${message}`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopyAllLinks = async () => {
    const centerName = settings?.centerName || 'مركز النجاح للتدريب والاستشارات';
    let text = `🌟 *دليل روابط وبوابات ${centerName} (وضع السحابة)* 🌟\n\n`;
    portals.forEach((p, index) => {
      text += `${index + 1}️⃣ *${p.title}*\n`;
      text += `🔗 ${getFullUrl(p, 'Cloud', true)}\n\n`;
    });
    text += `✨ تم إعداد هذه الروابط لتسهيل الوصول المباشر لكافة بوابات المركز.`;
    await copyText(text, 'all-links', 'تم نسخ دليل جميع الروابط بالكامل بنجاح!');
  };

  const hasLiveLanTarget =
    isPrivateLanIp(serverIp) ||
    isPrivateLanIp(settings?.primaryCenterIp) ||
    (typeof window !== 'undefined' && isPrivateLanIp(window.location.hostname)) ||
    isLocalHostSession;

  const standaloneLanLabBase = (isPrivateLanIp(serverIp)
    ? `http://${serverIp.trim()}:${typeof window !== 'undefined' && window.location.port ? window.location.port : '3000'}`
    : platformOrigin
  ).replace(/\/$/, '');

  const activeLabCardBase =
    domainMode === 'Cloud'
      ? cloudDomain.replace(/\/+$/, '')
      : standaloneLanLabBase;
  const activeLabCardUrl = `${activeLabCardBase}/lab`;

  const handleDownloadLabBat = (forceSmartDual = true) => {
    const lanHintBase = hasLiveLanTarget ? standaloneLanLabBase : '';
    const cloudBase = cloudDomain.replace(/\/+$/, '') || DEFAULT_CLOUD_URL;
    const primaryBase = (forceSmartDual && lanHintBase ? lanHintBase : cloudBase).replace(/\/+$/, '');
    const kioskUrl = `${primaryBase}/lab`;
    const batContent = buildNagahLabStudentBat(kioskUrl, primaryBase, cloudBase);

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
      showToast('تم تنزيل اختصار معمل الطلاب الذكي (Nagah-Lab-Student.bat) بنجاح!', 'success');
    } catch {
      const link = document.createElement('a');
      link.href = `/api/download/lab-student-bat?url=${encodeURIComponent(kioskUrl)}`;
      link.download = 'Nagah-Lab-Student.bat';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleDownloadLanFixBat = () => {
    const batContent = buildNagahLanNetworkFixBat(3000);
    try {
      const blob = new Blob([batContent], { type: 'application/octet-stream' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'Nagah-LAN-Network-Fix.bat';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      showToast('تم تنزيل أداة تهيئة الشبكة المحلية (Nagah-LAN-Network-Fix.bat) بنجاح!', 'success');
    } catch {
      const link = document.createElement('a');
      link.href = '/api/download/lan-network-fix-bat';
      link.download = 'Nagah-LAN-Network-Fix.bat';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleDownloadInstallerBat = () => {
    const link = document.createElement('a');
    link.href = '/api/download/installer-bat';
    link.download = 'Install-Nagah-MS.bat';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('تم تنزيل اختصار المنصة السريع للمدرب/الإدارة (Install-Nagah-MS.bat)!', 'success');
  };

  return (
    <div
      ref={menuRef}
      className="fixed sm:absolute top-14 sm:top-full left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-0 sm:mt-2 w-[94vw] sm:w-[396px] max-h-[80vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl shadow-slate-500/20 dark:shadow-black/60 z-[100] overflow-hidden animate-in fade-in zoom-in-95 duration-150 font-sans text-right"
      dir="rtl"
    >
      {/* Compact Header + Inline Mode Toggle */}
      <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Layers className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-black text-slate-800 dark:text-slate-100 leading-none">
              روابط وبوابات المركز
            </h3>
            <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 truncate max-w-[160px]" dir="ltr">
              {getBaseForMode(domainMode).replace(/^https?:\/\//, '')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center p-0.5 bg-slate-200/70 dark:bg-slate-700/70 rounded-lg border border-slate-300/60 dark:border-slate-600/50">
            <button
              type="button"
              onClick={() => setDomainMode('platform')}
              title="استخدام روابط الشبكة المحلية (LAN)"
              className={`px-2 py-1 rounded-md text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                domainMode === 'platform'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Zap className="w-3 h-3 text-amber-500" />
              <span>محلي</span>
            </button>
            <button
              type="button"
              onClick={() => setDomainMode('Cloud')}
              title="استخدام روابط السحابة العامة (Cloudflare)"
              className={`px-2 py-1 rounded-md text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                domainMode === 'Cloud'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Globe className="w-3 h-3 text-indigo-500" />
              <span>سحابة</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
            title="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Slim 1-Row Quick Lab Card */}
      <div className="px-3 py-1.5 bg-gradient-to-l from-emerald-50/90 to-white dark:from-emerald-950/35 dark:to-slate-900 border-b border-emerald-200/70 dark:border-emerald-800/40 shrink-0 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <img src="/icon-192.png?v=3" alt="معمل النجاح" className="w-6 h-6 rounded-full shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-black text-emerald-900 dark:text-emerald-200 truncate">
                {domainMode === 'Cloud' ? 'بوابة المعمل (سحابة)' : 'بوابة المعمل (محلي)'}
              </span>
            </div>
            <div className="text-[9.5px] font-mono text-emerald-700 dark:text-emerald-400 truncate text-right" dir="ltr">
              {activeLabCardUrl}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => copyText(activeLabCardUrl, 'lan-lab-url', `تم نسخ رابط بوابة المعمل بنجاح!`)}
            onMouseEnter={() => setHoveredToolHint('نسخ رابط بوابة المعمل مباشرة للحافظة')}
            onMouseLeave={() => setHoveredToolHint(null)}
            className="w-7 h-7 rounded-lg bg-white hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-emerald-700 dark:text-emerald-300 border border-emerald-300/80 dark:border-emerald-700 flex items-center justify-center cursor-pointer transition-colors"
            title="نسخ رابط المعمل"
          >
            {copiedId === 'lan-lab-url' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              if (domainMode === 'platform' && !isLocalHostSession) {
                showToast('لفتح المعمل محلياً شغّل السيرفر المحلي على جهاز المدرب.', 'info');
              }
              window.open(activeLabCardUrl, '_blank', 'noopener,noreferrer');
            }}
            onMouseEnter={() => setHoveredToolHint('فتح بوابة المعمل في تبويب جديد')}
            onMouseLeave={() => setHoveredToolHint(null)}
            className="w-7 h-7 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center cursor-pointer transition-colors"
            title="فتح المعمل"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Scrollable Portals List — Guaranteed Spacious Visibility */}
      <div className="px-2.5 py-2 space-y-1 overflow-y-auto flex-1 min-h-[260px] max-h-[420px] custom-scrollbar">
        {portals.map((portal) => {
          const Icon = portal.icon;
          const isCopied = copiedId === `${portal.id}-${domainMode}` || copiedId === `${portal.id}-Cloud`;

          return (
            <div
              key={portal.id}
              className="group px-2 py-1.5 rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/50 hover:bg-indigo-50/50 dark:bg-slate-800/35 dark:hover:bg-slate-800/80 transition-colors flex items-center justify-between gap-2"
            >
              <button
                type="button"
                onClick={() => handleOpenUrl(portal)}
                className="flex items-center gap-2 min-w-0 flex-1 text-right cursor-pointer"
                title={`فتح ${portal.title}`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${portal.lightBadgeColor} ${portal.darkBadgeColor}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11.5px] font-bold text-slate-800 dark:text-slate-100 truncate">
                    {portal.title}
                  </div>
                  <div className="text-[9.5px] text-slate-500 dark:text-slate-400 truncate">
                    {portal.subtitle}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyUrl(portal)}
                  className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                    isCopied
                      ? 'bg-emerald-500 text-white'
                      : 'text-slate-500 hover:text-indigo-600 hover:bg-indigo-100/70 dark:text-slate-400 dark:hover:text-indigo-300 dark:hover:bg-slate-700'
                  }`}
                  title="نسخ الرابط"
                >
                  {isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenUrl(portal)}
                  className="w-6 h-6 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-100/70 dark:hover:text-indigo-300 dark:hover:bg-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                  title="فتح في تبويب جديد"
                >
                  <ExternalLink className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => handleShareWhatsApp(portal)}
                  className="w-6 h-6 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-emerald-100/70 dark:hover:text-emerald-300 dark:hover:bg-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                  title="مشاركة عبر واتساب"
                >
                  <Send className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Hover Description Strip (Only Visible When Hovering Compact Tool Buttons) */}
      {hoveredToolHint && (
        <div className="px-3 py-1 bg-slate-800 dark:bg-slate-950 text-white text-[10px] font-bold text-center truncate shrink-0 animate-in fade-in duration-100">
          {hoveredToolHint}
        </div>
      )}

      {/* Ultra-Compact Single-Row Tools Footer (Zero Clutter — Full Info on Hover) */}
      <div className="px-2.5 py-2 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 shrink-0 flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 flex-1">
          <button
            type="button"
            onClick={() => handleDownloadLabBat(true)}
            onMouseEnter={() => setHoveredToolHint('تنزيل اختصار معمل الطلاب الذكي (Nagah-Lab-Student.bat — 20KB)')}
            onMouseLeave={() => setHoveredToolHint(null)}
            title="تنزيل اختصار معمل الطلاب الذكي (Nagah-Lab-Student.bat)"
            className="flex-1 h-8 px-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer transition-colors"
          >
            <Download className="w-3 h-3 shrink-0" />
            <span>الطلاب</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadInstallerBat}
            onMouseEnter={() => setHoveredToolHint('تنزيل اختصار المنصة الخفيف للمدرب والإدارة (Install-Nagah-MS.bat)')}
            onMouseLeave={() => setHoveredToolHint(null)}
            title="تنزيل اختصار المنصة السريع للمدرب/الإدارة (Install-Nagah-MS.bat)"
            className="flex-1 h-8 px-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer transition-colors"
          >
            <Download className="w-3 h-3 shrink-0" />
            <span>المدرب</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadLanFixBat}
            onMouseEnter={() => setHoveredToolHint('إصلاح الشبكة المحلية وفتح منفذ 3000 لاكتشاف أجهزة المعمل (LAN Fix)')}
            onMouseLeave={() => setHoveredToolHint(null)}
            title="إصلاح الشبكة المحلية واكتشاف الأجهزة (Nagah-LAN-Network-Fix.bat)"
            className="flex-1 h-8 px-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer transition-colors"
          >
            <Wrench className="w-3 h-3 shrink-0" />
            <span>الشبكة</span>
          </button>

          <button
            type="button"
            onClick={handleCopyAllLinks}
            onMouseEnter={() => setHoveredToolHint('نسخ دليل جميع الروابط السحابية كرسالة جاهزة للمشاركة')}
            onMouseLeave={() => setHoveredToolHint(null)}
            title="نسخ جميع الروابط كرسالة جاهزة"
            className={`flex-1 h-8 px-1.5 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer transition-colors ${
              copiedId === 'all-links'
                ? 'bg-emerald-500 text-white'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white'
            }`}
          >
            {copiedId === 'all-links' ? <Check className="w-3 h-3 shrink-0" /> : <Copy className="w-3 h-3 shrink-0" />}
            <span>{copiedId === 'all-links' ? 'تم' : 'الكل'}</span>
          </button>
        </div>

        <button
          type="button"
          onMouseEnter={() => setHoveredToolHint('ملاحظة: لو ظهر DNS_PROBE على باقات الموبايل استخدم Wi-Fi أو فعّل Secure DNS في Chrome')}
          onMouseLeave={() => setHoveredToolHint(null)}
          onClick={() => showToast('لو ظهر خطأ DNS_PROBE على الموبايل: استخدم Wi-Fi أو فعّل Secure DNS في إعدادات Chrome.', 'info')}
          title="مساعدة الاتصال على الموبايل (DNS_PROBE)"
          className="w-7 h-8 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
