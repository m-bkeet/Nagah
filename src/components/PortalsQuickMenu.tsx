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

  const [domainMode, setDomainMode] = useState<'platform' | 'vercel'>(() =>
    isLocalHostSession ? 'platform' : 'vercel'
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
      settings?.customDomain && !settings.customDomain.includes('nagah-ms.vercel.app')
        ? settings.customDomain.replace(/\/+$/, '')
        : '';
    if (typeof window !== 'undefined') {
      const resolved = getVercelBaseUrl();
      if (resolved && !resolved.includes('nagah-ms.vercel.app')) {
        return resolved;
      }
    }
    return settingsDomain || DEFAULT_VERCEL_URL;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setPlatformOrigin(resolveLanOrigin());
      const saved = localStorage.getItem('nagah_custom_vercel_url')?.trim();
      if (saved && saved.includes('nagah-ms.vercel.app')) {
        localStorage.removeItem('nagah_custom_vercel_url');
      }
      if (window.location.origin.includes('vercel.app') && !window.location.origin.includes('nagah-ms.vercel.app')) {
        setVercelDomain(window.location.origin.replace(/\/+$/, ''));
      } else if (settings?.customDomain && !settings.customDomain.includes('nagah-ms.vercel.app')) {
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
      title: 'بوابة المدربين والمحصلين (TR / ACC)',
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

  const getBaseForMode = (mode: 'platform' | 'vercel') =>
    (mode === 'vercel' ? vercelDomain : platformOrigin).replace(/\/+$/, '');

  const getFullUrl = (portal: PortalItem, mode: 'platform' | 'vercel') =>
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
      showToast('تعذر النسخ التلقائي', 'error');
    }
  };

  const handleCopyUrl = async (portal: PortalItem, specificMode?: 'platform' | 'vercel') => {
    const targetMode = specificMode || domainMode;
    const url = getFullUrl(portal, targetMode);
    const modeLabel = targetMode === 'vercel' ? 'Vercel' : 'السيرفر المباشر';
    await copyText(url, `${portal.id}-${targetMode}`, `تم نسخ رابط "${portal.title}" (${modeLabel}) بنجاح!`);
  };

  const handleOpenUrl = (portal: PortalItem, specificMode?: 'platform' | 'vercel') => {
    const url = getFullUrl(portal, specificMode || domainMode);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleShareWhatsApp = (portal: PortalItem) => {
    const url = getFullUrl(portal, domainMode);
    const centerName = settings?.centerName || 'مركز النجاح للتدريب والاستشارات';
    const message = encodeURIComponent(
      `🌟 *${centerName}*\n\n` +
      `📌 *${portal.title}*\n` +
      `${portal.subtitle}\n\n` +
      `🔗 *رابط الدخول المباشر:*\n${url}`
    );
    window.open(`https://api.whatsapp.com/send?text=${message}`, '_blank');
  };

  const handleCopyAllLinks = async () => {
    const centerName = settings?.centerName || 'مركز النجاح للتدريب والاستشارات';
    const modeTitle = domainMode === 'vercel' ? 'Vercel' : 'المنصة المباشرة';
    let text = `🌟 *دليل روابط وبوابات ${centerName} (${modeTitle})* 🌟\n\n`;
    portals.forEach((p, index) => {
      text += `${index + 1}️⃣ *${p.title}*\n`;
      text += `🔗 ${getFullUrl(p, domainMode)}\n\n`;
    });
    text += `✨ تم إعداد هذه الروابط لتسهيل الوصول المباشر لكافة بوابات المركز.`;
    await copyText(text, 'all-links', 'تم نسخ دليل جميع الروابط بالكامل بنجاح!');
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
    const batContent = [
      '@echo off',
      'title Nagah Lab Student Connector Setup',
      'echo ======================================================',
      'echo   Nagah Lab - Installing Student Connector...',
      'echo ======================================================',
      `set "KIOSK_URL=${kioskUrl}"`,
      `set "BASE_URL=${baseUrl}"`,
      'set "LAB_DATA_DIR=%LOCALAPPDATA%\\NagahLab"',
      'set "ICON_FILE=%LAB_DATA_DIR%\\nagah-lab.ico"',
      'set "PROFILE_DIR=%LAB_DATA_DIR%\\Profile"',
      'set "CONFIG_FILE=%LAB_DATA_DIR%\\launch.txt"',
      'set "LAUNCHER_EXE=%LAB_DATA_DIR%\\NagahLab.exe"',
      'set "LAUNCHER_CS=%LAB_DATA_DIR%\\NagahLab.cs"',
      'set "BROWSER_EXE="',
      'set "CSC_EXE="',
      'if not exist "%LAB_DATA_DIR%" mkdir "%LAB_DATA_DIR%" >nul 2>&1',
      'if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" set "BROWSER_EXE=%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe"',
      'if not defined BROWSER_EXE if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" set "BROWSER_EXE=%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe"',
      'if not defined BROWSER_EXE if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER_EXE=%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe"',
      'if not defined BROWSER_EXE if exist "%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER_EXE=%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe"',
      'if not defined BROWSER_EXE if exist "%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe" set "BROWSER_EXE=%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe"',
      'echo [1/4] Downloading circular Nagah icon...',
      'powershell -NoProfile -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; foreach ($u in @(\'/api/lab/icon.ico\', \'/nagah-logo-circle.ico\')) { try { Invoke-WebRequest -UseBasicParsing -Uri ($env:BASE_URL + $u) -OutFile $env:ICON_FILE -TimeoutSec 8; $b = [IO.File]::ReadAllBytes($env:ICON_FILE); if ($b.Length -gt 500 -and $b[0] -eq 0 -and $b[1] -eq 0 -and $b[2] -eq 1 -and $b[3] -eq 0) { exit 0 } else { Remove-Item -Force $env:ICON_FILE -ErrorAction SilentlyContinue } } catch { Remove-Item -Force $env:ICON_FILE -ErrorAction SilentlyContinue } }" >nul 2>&1',
      'if not defined BROWSER_EXE goto :FALLBACK_URL',
      'powershell -NoProfile -Command "[IO.File]::WriteAllLines($env:CONFIG_FILE, @($env:BROWSER_EXE, $env:KIOSK_URL, $env:PROFILE_DIR), (New-Object System.Text.UTF8Encoding($false)))" >nul 2>&1',
      'if exist "%WINDIR%\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe" set "CSC_EXE=%WINDIR%\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe"',
      'if not defined CSC_EXE if exist "%WINDIR%\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe" set "CSC_EXE=%WINDIR%\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe"',
      'if not defined CSC_EXE goto :SHORTCUT_BROWSER',
      'echo [2/4] Building standalone NagahLab.exe launcher...',
      '> "%LAUNCHER_CS%" echo using System;',
      '>> "%LAUNCHER_CS%" echo using System.IO;',
      '>> "%LAUNCHER_CS%" echo using System.Diagnostics;',
      '>> "%LAUNCHER_CS%" echo class NagahLabLauncher {',
      '>> "%LAUNCHER_CS%" echo   [STAThread] static void Main() {',
      '>> "%LAUNCHER_CS%" echo     string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "NagahLab");',
      '>> "%LAUNCHER_CS%" echo     string cfg = Path.Combine(dir, "launch.txt");',
      '>> "%LAUNCHER_CS%" echo     if (!File.Exists(cfg)) return;',
      '>> "%LAUNCHER_CS%" echo     string[] lines = File.ReadAllLines(cfg);',
      '>> "%LAUNCHER_CS%" echo     if (lines.Length ^< 3) return;',
      '>> "%LAUNCHER_CS%" echo     string b = lines[0].Trim().TrimStart((char)0xFEFF);',
      '>> "%LAUNCHER_CS%" echo     string u = lines[1].Trim().TrimStart((char)0xFEFF);',
      '>> "%LAUNCHER_CS%" echo     string d = lines[2].Trim().TrimStart((char)0xFEFF);',
      '>> "%LAUNCHER_CS%" echo     var p = new ProcessStartInfo(b, "--user-data-dir=\\"" + d + "\\" --app=\\"" + u + "\\" --start-maximized");',
      '>> "%LAUNCHER_CS%" echo     p.UseShellExecute = false;',
      '>> "%LAUNCHER_CS%" echo     Process.Start(p);',
      '>> "%LAUNCHER_CS%" echo   }',
      '>> "%LAUNCHER_CS%" echo }',
      'del /f /q "%LAUNCHER_EXE%" >nul 2>&1',
      'if exist "%ICON_FILE%" "%CSC_EXE%" /nologo /target:winexe /win32icon:"%ICON_FILE%" /out:"%LAUNCHER_EXE%" "%LAUNCHER_CS%" >nul 2>&1',
      'if not exist "%LAUNCHER_EXE%" "%CSC_EXE%" /nologo /target:winexe /out:"%LAUNCHER_EXE%" "%LAUNCHER_CS%" >nul 2>&1',
      'if not exist "%LAUNCHER_EXE%" goto :SHORTCUT_BROWSER',
      'echo [3/4] Creating Desktop and Start Menu shortcuts...',
      'powershell -NoProfile -Command "$name = (-join ([char[]](0x0645,0x0639,0x0645,0x0644,0x0020,0x0627,0x0644,0x0646,0x062C,0x0627,0x062D))) + \'.lnk\'; $ws = New-Object -ComObject WScript.Shell; foreach ($d in @([Environment]::GetFolderPath(\'Desktop\'), [Environment]::GetFolderPath(\'Programs\'))) { $s = $ws.CreateShortcut((Join-Path $d $name)); $s.TargetPath = $env:LAUNCHER_EXE; $s.WorkingDirectory = $env:LAB_DATA_DIR; $s.Description = \'Nagah Lab\'; if (Test-Path $env:ICON_FILE) { $s.IconLocation = ($env:ICON_FILE + \',0\') }; $s.Save() }" >nul 2>&1',
      'echo [4/4] Launching Nagah Lab...',
      'start "" "%LAUNCHER_EXE%"',
      'timeout /t 2 >nul 2>&1',
      'exit /b 0',
      ':SHORTCUT_BROWSER',
      'echo [3/4] Creating browser shortcut...',
      'powershell -NoProfile -Command "$name = (-join ([char[]](0x0645,0x0639,0x0645,0x0644,0x0020,0x0627,0x0644,0x0646,0x062C,0x0627,0x062D))) + \'.lnk\'; $ws = New-Object -ComObject WScript.Shell; foreach ($d in @([Environment]::GetFolderPath(\'Desktop\'), [Environment]::GetFolderPath(\'Programs\'))) { $s = $ws.CreateShortcut((Join-Path $d $name)); $s.TargetPath = $env:BROWSER_EXE; $s.Arguments = (\'--user-data-dir=\"\' + $env:PROFILE_DIR + \'\" --app=\"\' + $env:KIOSK_URL + \'\" --start-maximized\'); $s.Description = \'Nagah Lab\'; if (Test-Path $env:ICON_FILE) { $s.IconLocation = ($env:ICON_FILE + \',0\') }; $s.Save() }" >nul 2>&1',
      'echo [4/4] Launching Nagah Lab...',
      'start "" "%BROWSER_EXE%" --user-data-dir="%PROFILE_DIR%" --app="%KIOSK_URL%" --start-maximized',
      'timeout /t 2 >nul 2>&1',
      'exit /b 0',
      ':FALLBACK_URL',
      'echo Opening Nagah Lab in default browser...',
      'powershell -NoProfile -Command "$name = (-join ([char[]](0x0645,0x0639,0x0645,0x0644,0x0020,0x0627,0x0644,0x0646,0x062C,0x0627,0x062D))) + \'.url\'; $ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut((Join-Path ([Environment]::GetFolderPath(\'Desktop\')) $name)); $s.TargetPath = $env:KIOSK_URL; $s.Save()" >nul 2>&1',
      'start "" "%KIOSK_URL%"',
      'timeout /t 2 >nul 2>&1',
      'exit /b 0'
    ].join('\r\n');

    try {
      const blob = new Blob([batContent], { type: 'application/x-bat;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'Nagah-Lab-Student.bat';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      showToast('تم تنزيل ملف تثبيت معمل النجاح — شغّله ثم اضغط كليك يمين على اختصار «معمل النجاح» بسطح المكتب ← Pin to taskbar لتثبيته بأيقونة النجاح الدائرية!', 'success');
    } catch {
      window.open(`/api/download/lab-student-bat?url=${encodeURIComponent(kioskUrl)}`, '_blank');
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

      {/* Dedicated Standalone LAN Lab Portal Card — 100% Local Network (LAN) & Independently Installable */}
      <div className="px-3 pt-2.5 pb-2 bg-gradient-to-l from-emerald-50 via-teal-50/70 to-white dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900 border-b border-emerald-200/80 dark:border-emerald-800/50 shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img src="/icon-192.png?v=3" alt="معمل النجاح" className="w-7 h-7 rounded-full shadow-xs shrink-0" />
            <div className="min-w-0">
              <div className="text-[11.5px] font-black text-emerald-900 dark:text-emerald-200 truncate">
                بوابة معمل النجاح المستقلة (LAN محلي)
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
            onClick={() => copyText(standaloneLanLabUrl, 'lan-lab-url', 'تم نسخ رابط بوابة المعمل المحلية (LAN) — افتحه على متصفح أجهزة الطلاب وثبّته كتطبيق مستقل!')}
            className="py-1.5 px-2 rounded-lg bg-white hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-emerald-800 dark:text-emerald-200 border border-emerald-300/80 dark:border-emerald-700 text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer"
          >
            {copiedId === 'lan-lab-url' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            <span>{copiedId === 'lan-lab-url' ? 'تم النسخ' : 'نسخ LAN'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.open(standaloneLanLabUrl, '_blank', 'noopener,noreferrer')}
            className="py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer"
          >
            <ExternalLink className="w-3 h-3" />
            <span>فتح للتثبيت</span>
          </button>
          <button
            type="button"
            onClick={() => handleDownloadLabBat(true)}
            className="py-1.5 px-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer"
            title="تنزيل ملف تثبيت معمل النجاح على أجهزة الطلاب بربط LAN وأيقونة النجاح الدائرية"
          >
            <Download className="w-3 h-3" />
            <span>ملف التثبيت</span>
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
            <span>الشبكة المحلية (LAN)</span>
          </button>

          <button
            type="button"
            onClick={() => setDomainMode('vercel')}
            className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              domainMode === 'vercel'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm border border-slate-200/60 dark:border-slate-600'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span>رابط فيرسل (أونلاين)</span>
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
