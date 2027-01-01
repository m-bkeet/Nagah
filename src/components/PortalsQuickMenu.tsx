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
  DEFAULT_CLOUD_URL,
  LIVE_LAB_SERVER_URL,
  getLiveLabServerUrl,
  getCloudBaseUrl
} from '../utils/urlHelper';
import {
  getPlatformLinkSettings,
  isLocalOrPrivateUrl,
  isRetiredCloudHost
} from '../config/platformLinks';
import { buildNagahLabStudentBat } from '../utils/labBatGenerator';
import { buildNagahLanNetworkFixBat } from '../utils/lanNetworkFixBatGenerator';
import { Wrench } from 'lucide-react';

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
      title: 'بوابة أجهزة المعمل (الكشك التفاعلي)',
      subtitle: 'دخول الطلاب أثناء الحصة والاختبار المباشر',
      queryPath: '/?view=kiosk',
      icon: Monitor,
      lightBadgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      darkBadgeColor: 'dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800'
    },
    {
      id: 'interactive_exam',
      title: 'بوابة الاختبارات الأونلاين التفاعلية',
      subtitle: 'منصة أداء الامتحانات والتصحيح الفوري',
      queryPath: '/?view=interactive-exam',
      icon: Sparkles,
      lightBadgeColor: 'bg-cyan-50 text-cyan-700 border-cyan-200',
      darkBadgeColor: 'dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800'
    },
    {
      id: 'student_portal',
      title: 'بوابة المتدربين والطلاب',
      subtitle: 'الدرجات، الشهادات الرسمية والواجبات',
      queryPath: '/?view=student_portal',
      icon: GraduationCap,
      lightBadgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      darkBadgeColor: 'dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
    },
    {
      id: 'parent_portal',
      title: 'بوابة أولياء الأمور',
      subtitle: 'متابعة حضور الأبناء والنتائج والتقارير',
      queryPath: '/?view=parent_portal',
      icon: Users,
      lightBadgeColor: 'bg-teal-50 text-teal-700 border-teal-200',
      darkBadgeColor: 'dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800'
    },
    {
      id: 'trainer_portal',
      title: 'بوابة المدربين والمحاسبين (TR / ACC)',
      subtitle: 'إدارة الجلسات والحضور والتحصيل المالي',
      queryPath: '/?view=trainer_portal',
      icon: UserCheck,
      lightBadgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
      darkBadgeColor: 'dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
    },
    {
      id: 'student_registration',
      title: 'استمارة تسجيل متدرب جديد',
      subtitle: 'الرابط المباشر لتقديم وتسجيل الطلاب',
      queryPath: '/?view=register',
      icon: FileSpreadsheet,
      lightBadgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
      darkBadgeColor: 'dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800'
    },
    {
      id: 'trainer_registration',
      title: 'استمارة انضمام وتوظيف المدربين',
      subtitle: 'رابط تقديم المدربين الجدد للمركز',
      queryPath: '/?view=register-trainer',
      icon: BookmarkCheck,
      lightBadgeColor: 'bg-pink-50 text-pink-700 border-pink-200',
      darkBadgeColor: 'dark:bg-pink-950/50 dark:text-pink-300 dark:border-pink-800'
    },
    {
      id: 'public_home',
      title: 'الصفحة الرئيسية (النجاح بوك)',
      subtitle: 'الواجهة العامة ولوحة الشرف وإعلانات المركز',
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
    const mustUseCloud = forceExternalCloud || (mode === 'Cloud');
    const base = getBaseForMode(mode, mustUseCloud);
    // Guarantee external portals never leak 127.0.0.1 / localhost / 192.168.x.x on external sharing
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
    // External WhatsApp sharing ALWAYS uses public Cloud URL (never 127.0.0.1 / localhost / 192.168.x.x)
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
      showToast('تم تنزيل مثبّت اختصار Nagah Lab الذكي (يعمل محلياً فور تشغيل السيرفر ويتحول تلقائياً للسحابة لو جهاز المدرب مغلق، مع تحكم مباشر من زر المعمل الأحمر) — شغّله مرة واحدة ثم يمكنك حذفه بأمان!', 'success');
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
      showToast('تم تنزيل أداة تهيئة وإصلاح الشبكة المحلية (Nagah-LAN-Network-Fix.bat) — شغّلها على جهاز المدرب وأجهزة الطلاب ليتم اكتشاف المعمل تلقائياً بدون عوائق!', 'success');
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
    showToast('تم بدء تنزيل اختصار المنصة الكامل بملء الشاشة (Install-Nagah-MS.bat) — خفيف وسريع ويفتح المتصفح كبرنامج مستقل بدون ملفات EXE ثقيلة!', 'success');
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
              روابط وبوابات المركز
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
          title="إغلاق"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Dedicated Lab Portal Card — Adapts cleanly to Local LAN or Cloud + Smart Auto-Discover Shortcut */}
      <div className="px-3 pt-2.5 pb-2 bg-gradient-to-l from-emerald-50 via-teal-50/70 to-white dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900 border-b border-emerald-200/80 dark:border-emerald-800/50 shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img src="/icon-192.png?v=3" alt="معمل النجاح" className="w-7 h-7 rounded-full shadow-xs shrink-0" />
            <div className="min-w-0">
              <div className="text-[11.5px] font-black text-emerald-900 dark:text-emerald-200 truncate">
                {domainMode === 'Cloud' ? 'بوابة المعمل السحابية (Cloud)' : 'بوابة معمل النجاح المحلية (LAN)'}
              </div>
              <div className="text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-400 truncate" dir="ltr">
                {activeLabCardUrl}
              </div>
            </div>
          </div>
          <span className="px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[9px] font-black shrink-0">
            {domainMode === 'Cloud' ? 'CLOUD' : 'LAN'}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => copyText(activeLabCardUrl, 'lan-lab-url', `تم نسخ رابط بوابة المعمل (${domainMode === 'Cloud' ? 'وضع السحابة' : 'الوضع المحلي'}) بنجاح!`)}
            className="py-1.5 px-2 rounded-lg bg-white hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-emerald-800 dark:text-emerald-200 border border-emerald-300/80 dark:border-emerald-700 text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer"
          >
            {copiedId === 'lan-lab-url' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            <span>{copiedId === 'lan-lab-url' ? 'تم النسخ' : 'نسخ الرابط'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (domainMode === 'platform' && !isLocalHostSession) {
                showToast('جارٍ فتح المعمل المحلي — تأكد من تشغيل تطبيق النجاح لسطح المكتب أو السيرفر المحلي على جهاز المدرب.', 'info');
              }
              window.open(activeLabCardUrl, '_blank', 'noopener,noreferrer');
            }}
            className="py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer"
          >
            <ExternalLink className="w-3 h-3" />
            <span>فتح المعمل</span>
          </button>
          <button
            type="button"
            onClick={() => handleDownloadLabBat(true)}
            className="py-1.5 px-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer"
            title="تنزيل مثبّت اختصار المعمل المحلي الذكي — يكتشف IP معمل النجاح أو مركز بدر تلقائياً ولا يحوّل الطلاب للسحابة"
          >
            <Download className="w-3 h-3" />
            <span>اختصار ذكي</span>
          </button>
        </div>
        {domainMode === 'platform' && !isLocalHostSession && (
          <div className="px-2 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 text-[10px] font-bold text-amber-900 dark:text-amber-200 leading-relaxed">
            لفتح المعمل محلياً: شغّل تطبيق النجاح لسطح المكتب (أو السيرفر المحلي) على جهاز المدرب، وعلى أجهزة الطلاب استخدم زر «اختصار ذكي» للاكتشاف التلقائي في معمل النجاح ومركز بدر.
          </div>
        )}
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
            <span>الوضع المحلي</span>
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
            <span>وضع السحابة</span>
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
                  title="نسخ الرابط بنقرة واحدة"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3 h-3 text-white" />
                      <span>تم</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>نسخ</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenUrl(portal)}
                  className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:text-indigo-300 dark:hover:bg-slate-700 border border-transparent hover:border-indigo-200 dark:hover:border-slate-600 transition-all cursor-pointer"
                  title="فتح في تبويب جديد"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleShareWhatsApp(portal)}
                  className="p-1 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:text-emerald-300 dark:hover:bg-slate-700 border border-transparent hover:border-emerald-200 dark:hover:border-slate-600 transition-all cursor-pointer"
                  title="مشاركة عبر واتساب"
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
        <span className="shrink-0">💡</span>
        <span className="leading-snug">
          لو ظهر خطأ <span className="font-mono font-bold">DNS_PROBE</span> على باقات الموبايل، استخدم Wi-Fi أو فعّل Secure DNS في Chrome.
        </span>
      </div>

      {/* Footer Actions */}
      <div className="p-2.5 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 shrink-0 space-y-1.5">
        <button
          type="button"
          onClick={() => handleDownloadLabBat(true)}
          className="w-full py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-sm"
          title="نزّل الملف الصغير وضعه على أجهزة الطلاب لفتح المعمل عبر الشبكة المحلية LAN بأيقونة النجاح الدائرية"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>تنزيل ملف تثبيت معمل LAN للطلاب (Nagah-Lab-Student.bat)</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadInstallerBat}
          className="w-full py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer bg-sky-600 hover:bg-sky-700 text-white border-sky-700 shadow-sm"
          title="اختصار خفيف يثبت أيقونة منصة النجاح على سطح المكتب بملء الشاشة للمدرب/الإدارة (بديل سريع وخفيف لتطبيق الديسكتوب)"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>تنزيل اختصار المنصة السريع للمدرب/الإدارة (Install-Nagah-MS.bat)</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadLanFixBat}
          className="w-full py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer bg-amber-500 hover:bg-amber-600 text-slate-950 border-amber-600 shadow-sm"
          title="يضبط الشبكة كـ Private ويفتح المنفذ 3000 ويفعّل اكتشاف الأجهزة تلقائياً على جهاز المدرب وأجهزة الطلاب بعد موافقة ويندوز"
        >
          <Wrench className="w-3.5 h-3.5 shrink-0" />
          <span>تهيئة وإصلاح الشبكة المحلية واكتشاف الأجهزة (LAN Fix)</span>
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
              <span>تم نسخ جميع الروابط!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>نسخ جميع الروابط كرسالة جاهزة</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
