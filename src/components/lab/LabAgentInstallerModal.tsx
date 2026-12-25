import React, { useEffect, useState } from 'react';
import {
  X,
  Download,
  ShieldCheck,
  Laptop,
  ExternalLink,
  CheckCircle2,
  KeyRound,
  AlertTriangle,
  GraduationCap,
  Shield,
  Presentation,
  Smartphone,
  Terminal,
  RefreshCw
} from 'lucide-react';
import type { DesktopReleaseManifestItem, OfficialDesktopAppKey } from '../AppDownloadPopupModal';

interface LabAgentInstallerModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAuthorizedAdmin: boolean;
}

const OFFICIAL_APPS_TABS: Array<{
  id: OfficialDesktopAppKey;
  label: string;
  shortcut: string;
  icon: React.FC<any>;
  badge: string;
  scopeDesc: string;
}> = [
  {
    id: 'nagah_lab',
    label: 'نجاح لاب (المعمل)',
    shortcut: 'نجاح لاب',
    icon: GraduationCap,
    badge: 'Student & Lab Kiosk',
    scopeDesc: 'مخصص لأجهزة المعامل والطلاب — يفتح بوابة المعمل والاختبارات والمناهج المعزولة مع ربط LAN و Offline Vault.'
  },
  {
    id: 'nagah_tr',
    label: 'نجاح TR (مدرب / محاسب)',
    shortcut: 'نجاح TR',
    icon: Presentation,
    badge: 'Trainer & Accountant',
    scopeDesc: 'تطبيق موحّد للمدرب والمحاسب بصلاحيات خادم صارمة: واجهة التدريب، أو واجهة التحصيل المالي، أو التبديل لمن يملك الدورين.'
  },
  {
    id: 'nagah',
    label: 'نجاح (الإدارة الكاملة)',
    shortcut: 'النجاح للتدريب والاستشارات',
    icon: Shield,
    badge: 'Director & Admin',
    scopeDesc: 'التطبيق الإداري الكامل للإدارة العليا ومديري الفروع — يحتوي على جميع الوحدات الإدارية والمالية ومعامل الفروع.'
  }
];

const formatBytes = (bytes?: number) => {
  if (!bytes || bytes <= 0) return 'يُحسب تلقائياً عند بناء GitHub Release';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDateAr = (iso?: string | null) => {
  if (!iso) return 'بانتظار نشر أول إصدار من GitHub Actions';
  try {
    return new Date(iso).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return String(iso).slice(0, 10);
  }
};

export const LabAgentInstallerModal: React.FC<LabAgentInstallerModalProps> = ({
  isOpen,
  onClose,
  isAuthorizedAdmin
}) => {
  const [appsMap, setAppsMap] = useState<Partial<Record<OfficialDesktopAppKey, DesktopReleaseManifestItem>>>({});
  const [selectedApp, setSelectedApp] = useState<OfficialDesktopAppKey>('nagah_lab');
  const [githubSynced, setGithubSynced] = useState<boolean>(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadManifest = (refresh = false) => {
    setLoading(true);
    setError('');
    fetch(`/api/lab-agents/manifest?app=all${refresh ? '&refresh=1' : ''}`)
      .then((r) => r.json())
      .then((data) => {
        if (data?.apps && typeof data.apps === 'object') {
          setAppsMap(data.apps);
          setGithubSynced(Boolean(data.githubSynced));
        } else {
          setError('تعذر قراءة بيان الإصدارات الحالية لتطبيقات سطح المكتب.');
        }
      })
      .catch(() => {
        setError('تعذر الاتصال بالخادم لجلب أحدث إصدارات تطبيقات سطح المكتب.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    if (!isOpen) return;
    loadManifest(false);
  }, [isOpen]);

  if (!isOpen) return null;

  const activeTabMeta = OFFICIAL_APPS_TABS.find((t) => t.id === selectedApp) || OFFICIAL_APPS_TABS[0];
  const manifest = appsMap[selectedApp] || null;
  const hasRealHash = Boolean(manifest?.sha256 && /^[a-f0-9]{64}$/i.test(manifest.sha256.trim()));
  const canDownloadExe = Boolean(manifest?.downloadAvailable && manifest?.downloadUrl);

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl" role="dialog" aria-modal="true">
      <div className="w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]">
        <div className="px-6 py-4 bg-gradient-to-l from-sky-50 via-white to-emerald-50/70 dark:from-indigo-900 dark:via-slate-900 dark:to-emerald-950 text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-white/10 border border-emerald-300/70 dark:border-white/15 flex items-center justify-center">
              <Laptop className="w-5 h-5 text-emerald-700 dark:text-emerald-300" />
            </div>
            <div>
              <h3 className="text-base font-black">تطبيقات سطح المكتب المعتمدة — 3 حزم Windows (.exe) + متصفح المحاسب</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-300">
                نجاح (الإدارة) · نجاح لاب (المعمل) · نجاح TR (المدرب والمحاسب الموحّد) + واجهة ويب متجاوبة للجوال
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadManifest(true)}
              disabled={loading}
              className="p-2 rounded-xl bg-white dark:bg-white/10 hover:bg-slate-100 dark:hover:bg-white/20 border border-slate-200 dark:border-white/15 text-slate-700 dark:text-white cursor-pointer"
              title="إعادة المزامنة والتحقق من الإصدارات"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white dark:bg-white/10 hover:bg-rose-50 dark:hover:bg-white/20 border border-slate-200 dark:border-white/15 text-slate-700 dark:text-white cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3 Official Desktop App Tabs */}
        <div className="px-6 pt-3 pb-2 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2.5 shrink-0">
          {OFFICIAL_APPS_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = selectedApp === tab.id;
            const item = appsMap[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedApp(tab.id)}
                className={`p-3 rounded-2xl border text-right transition-all cursor-pointer flex items-center gap-2.5 ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                }`}
              >
                <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-emerald-300' : 'text-indigo-500'}`} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-black truncate">{tab.label}</div>
                  <div className={`text-[10px] truncate ${active ? 'text-indigo-100' : 'text-slate-400'}`}>
                    {tab.badge} {item?.version ? `· v${item.version}` : ''}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          {!isAuthorizedAdmin && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 dark:text-amber-200 space-y-1">
                <p className="font-black">تنبيه صلاحيات الإدارة</p>
                <p>
                  اختصار الضغط الخماسي على الشعار يفتح نافذة التنزيل المباشر فقط ولا يمنح صلاحيات ربط الأجهزة. لتسجيل جهاز وإصدار Device Token ومفاتيح الفروع استخدم تبويب <strong>الفروع ← إدارة معامل الأجهزة</strong>.
                </p>
              </div>
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center text-sm font-bold text-slate-500">جارٍ التحقق من أحدث إصدارات تطبيقات سطح المكتب عبر GitHub Releases...</div>
          ) : error ? (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300">
              {error}
            </div>
          ) : manifest ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white">
                    {manifest.productAr || activeTabMeta.label} — اختصار سطح المكتب: «{manifest.shortcutName || activeTabMeta.shortcut}»
                  </h4>
                  <p className="text-[11px] text-slate-500">{activeTabMeta.scopeDesc}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-mono px-2.5 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                    {manifest.fileName}
                  </span>
                  <span
                    className={`text-[10px] font-black px-2 py-1 rounded-xl ${
                      githubSynced
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {githubSynced ? 'متزامن مع GitHub' : 'بيان محلي (لم يُنشر Release بعد)'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] text-slate-500 font-bold">الإصدار والتاريخ</div>
                  <div className="text-lg font-black text-indigo-700 dark:text-indigo-300 mt-0.5">
                    v{manifest.version}{' '}
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 mr-1">
                      {manifest.channel}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{formatDateAr(manifest.releasedAt)}</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] text-slate-500 font-bold">التوافق والحجم</div>
                  <div className="text-xs font-black text-slate-800 dark:text-slate-100 mt-1">Windows 10 / 11 (x64)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{formatBytes(manifest.sizeBytes)}</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] text-slate-500 font-bold">حالة التحقق والتوقيع</div>
                  <div className="text-xs font-black text-emerald-700 dark:text-emerald-300 mt-1 flex items-center gap-1">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>{manifest.signatureAlgorithm}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5 truncate">{manifest.signatureStatus}</div>
                </div>
              </div>

              {!canDownloadExe && (
                <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-black">ملف المثبّت (.exe) غير منشور في مستودع الإصدارات حتى الآن:</span>{' '}
                    يلزم تشغيل بناء الإصدارات التلقائي في السحابة بعد مزامنة المستودع ليتم توليد ملفات التثبيت الثلاثة وحساب بصمة الأمان SHA-256 تلقائياً.
                  </div>
                </div>
              )}

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                <div className="text-[11px] font-black text-slate-600 dark:text-slate-300">بصمة التحقق (SHA-256):</div>
                <div className="font-mono text-[11px] break-all text-slate-800 dark:text-emerald-300 select-all" dir="ltr">
                  {hasRealHash ? manifest.sha256 : 'PENDING_GITHUB_RELEASE — تُحسب تلقائياً أثناء بناء GitHub Release ولا تُولّد قيمة وهمية'}
                </div>
              </div>

              {Array.isArray(manifest.notesAr) && manifest.notesAr.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-black text-slate-800 dark:text-slate-200">مكونات هذا التطبيق:</div>
                  <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {manifest.notesAr.map((n, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{n}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Mobile Web Accountant Info + .bat vs Agent quick summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/60 space-y-1.5 text-xs">
                  <div className="font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4" />
                    <span>واجهة المحاسب المتجاوبة على الجوال (بدون تثبيت)</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    المحاسب يستخدم تطبيق <strong>نجاح TR</strong> على الحاسوب، كما يمكنه الدخول مباشرة من متصفح أي هاتف على الرابط <code>/trainer</code> أو <code>/accountant</code> بواجهة تحصيل مالي وإيصالات متجاوبة بالكامل دون تنزيل.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
                  <div className="font-black text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <Terminal className="w-4 h-4 text-indigo-500" />
                    <span>الفرق بين وكيل Windows (.exe) وملف التشغيل (.bat)</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong>ملف التشغيل السريع (.bat)</strong> يفتح بوابة المعمل المحلية مباشرة من المتصفح وينشئ اختصاراً سريعاً فقط، بينما تطبيق <strong>نجاح لاب (.exe)</strong> يوفر تحكم المعمل، القفل، التخزين المحلي، والفحص الذكي للشبكة المحلية والسحابة.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 space-y-2 text-xs text-slate-700 dark:text-slate-200">
                <div className="font-black text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4" />
                  <span>اختصار التنزيل المباشر داخل البوابات</span>
                </div>
                <p className="text-[11px]">
                  <strong>نجاح:</strong> 5 نقرات على الشعار داخل دخول الإدارة بعد فتح قفل PIN · <strong>نجاح لاب:</strong> 5 نقرات على الشعار في بوابة الطالب / المعمل بعد PIN · <strong>نجاح TR:</strong> 5 نقرات على الشعار في بوابة المدرب.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                {canDownloadExe ? (
                  <a
                    href={manifest.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-[200px] px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>تنزيل {activeTabMeta.label} ({manifest.fileName})</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="flex-1 min-w-[200px] px-4 py-2.5 rounded-2xl bg-slate-200 dark:bg-slate-800 text-slate-500 text-xs font-black flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <Download className="w-4 h-4" />
                    <span>بانتظار بناء الإصدار على GitHub Releases</span>
                  </button>
                )}
                <a
                  href={manifest.releasePageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-black flex items-center justify-center gap-2"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>صفحة GitHub Releases</span>
                </a>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
