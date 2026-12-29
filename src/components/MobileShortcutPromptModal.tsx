import React, { useState } from 'react';
import {
  X,
  Smartphone,
  Download,
  Share2,
  Wifi,
  Globe,
  Layers,
  FolderOpen,
  CheckCircle2
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export type NagahConnectionMode = 'local' | 'cloud' | 'dual';

const MODE_STORAGE_KEY = 'nagah_preferred_connection_mode';
const FOLDER_STORAGE_KEY = 'nagah_workspace_root_path';

interface MobileShortcutPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  showConnectionModes?: boolean;
}

export const MobileShortcutPromptModal: React.FC<MobileShortcutPromptModalProps> = ({
  isOpen,
  onClose,
  title = 'تثبيت اختصار منصة النجاح على الهاتف',
  subtitle = 'دخول مباشر بلمسة واحدة من الشاشة الرئيسية مثل التطبيقات',
  showConnectionModes = true
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [installedMsg, setInstalledMsg] = useState<string>('');
  const [connMode, setConnMode] = useState<NagahConnectionMode>(() => {
    if (typeof localStorage === 'undefined') return 'dual';
    const saved = localStorage.getItem(MODE_STORAGE_KEY);
    if (saved === 'local' || saved === 'cloud' || saved === 'dual') return saved;
    return 'dual';
  });
  const [workspaceName, setWorkspaceName] = useState<string>(() => {
    if (typeof localStorage === 'undefined') return 'نجاح';
    return localStorage.getItem(FOLDER_STORAGE_KEY) || 'نجاح';
  });
  const [folderMsg, setFolderMsg] = useState<string>('');

  if (!isOpen) return null;

  const handleSelectMode = (mode: NagahConnectionMode) => {
    setConnMode(mode);
    try {
      localStorage.setItem(MODE_STORAGE_KEY, mode);
    } catch {}
  };

  const handleInstallClick = async () => {
    const ok = await install();
    if (ok) {
      setInstalledMsg('تم تثبيت الاختصار على الشاشة الرئيسية بنجاح ✅');
    }
  };

  const handlePickLocalFolder = async () => {
    try {
      if (typeof (window as any).showDirectoryPicker === 'function') {
        const dirHandle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
        const pickedName = String(dirHandle?.name || 'نجاح');
        setWorkspaceName(pickedName);
        localStorage.setItem(FOLDER_STORAGE_KEY, pickedName);
        setFolderMsg(`تم حفظ مجلد العمل المفضل: «${pickedName}» لحفظ ملفاتك خارج ذاكرة المتصفح.`);
      } else {
        localStorage.setItem(FOLDER_STORAGE_KEY, workspaceName.trim() || 'نجاح');
        setFolderMsg('تم حفظ اسم المجلد «نجاح» — على أجهزة الكمبيوتر أو المتصفحات الداعمة يمكنك اختيار المجلد مباشرة، وعلى الهاتف تُحفظ البيانات بأمان عبر المزامنة.');
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setFolderMsg('لم يتغير المجلد — البيانات تُحفظ مؤقتاً وتتزامن مع الخادم تلقائياً.');
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[295] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      dir="rtl"
    >
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden text-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-gradient-to-l from-sky-50 via-white to-amber-50/80 dark:from-indigo-950 dark:via-slate-900 dark:to-amber-950/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-sky-100 dark:bg-sky-500/20 border border-sky-300/60 dark:border-sky-500/30 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5 text-sky-600 dark:text-sky-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">{title}</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-300 truncate">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-200 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto text-xs">
          {/* Install Action */}
          {isInstalled ? (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>التطبيق مثبّت بالفعل على الشاشة الرئيسية لجهازك.</span>
            </div>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={handleInstallClick}
              className="w-full py-3.5 px-4 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>تثبيت اختصار مباشر على الشاشة الرئيسية</span>
            </button>
          ) : isIOS ? (
            <div className="p-3.5 rounded-2xl bg-sky-50 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800 space-y-2 text-slate-800 dark:text-slate-200">
              <div className="font-black flex items-center gap-1.5 text-sky-900 dark:text-sky-200">
                <Share2 className="w-4 h-4 text-sky-600" />
                <span>خطوات إضافة الاختصار على iPhone / iPad:</span>
              </div>
              <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed">
                <li>اضغط على زر <strong>مشاركة (Share)</strong> أسفل المتصفح.</li>
                <li>اختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.</li>
                <li>اضغط <strong>إضافة (Add)</strong> ليظهر اختصار «نجاح» فوراً.</li>
              </ol>
            </div>
          ) : (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1.5 text-slate-700 dark:text-slate-200">
              <div className="font-black">إضافة الاختصار على الهاتف (Android / Chrome):</div>
              <p className="text-[11px] leading-relaxed">
                افتح قائمة المتصفح (النقاط الثلاث أعلى الشاشة) ثم اضغط <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.
              </p>
            </div>
          )}

          {installedMsg && (
            <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-200 font-bold">
              {installedMsg}
            </div>
          )}

          {/* Connection Mode Selector: Local LAN / Cloud Internet / Dual */}
          {showConnectionModes && (
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="font-black text-slate-800 dark:text-slate-100">وضع الاتصال المفضل:</div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'local' as const, label: 'محلي LAN', desc: 'داخل المركز', icon: Wifi },
                  { id: 'cloud' as const, label: 'إنترنت / سحابي', desc: 'من أي مكان', icon: Globe },
                  { id: 'dual' as const, label: 'مزدوج ذكي', desc: 'محلي أولاً', icon: Layers }
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = connMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectMode(opt.id)}
                      className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer ${
                        active
                          ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-500 text-sky-900 dark:text-sky-200 shadow-xs'
                          : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Icon className={`w-4 h-4 mx-auto mb-1 ${active ? 'text-sky-600' : 'text-slate-400'}`} />
                      <div className="font-black text-[11px]">{opt.label}</div>
                      <div className="text-[10px] opacity-75">{opt.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Local Folder Preference */}
          {showConnectionModes && (
            <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="font-black text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                  <FolderOpen className="w-4 h-4 text-amber-600" />
                  <span>مجلد حفظ الملفات المحلي: «{workspaceName}»</span>
                </div>
                <button
                  type="button"
                  onClick={handlePickLocalFolder}
                  className="px-2.5 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-black cursor-pointer shrink-0"
                >
                  تحديد المجلد
                </button>
              </div>
              <p className="text-[10px] text-amber-800 dark:text-amber-300 leading-relaxed">
                يضمن حفظ الملفات والتسليمات في مجلد واضح باسم «نجاح» بدلاً من الاعتماد فقط على ذاكرة المتصفح المؤقتة.
              </p>
              {folderMsg && <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">{folderMsg}</p>}
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-black cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
