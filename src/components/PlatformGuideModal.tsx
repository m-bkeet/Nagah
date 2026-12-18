import React, { useMemo, useState, useEffect } from 'react';
import {
  BookOpen,
  Copy,
  Check,
  Printer,
  FileDown,
  X,
  ShieldCheck,
  ExternalLink
} from 'lucide-react';
import {
  GuideRole,
  PlatformLiveSnapshot,
  PLATFORM_GUIDE_VERSION,
  buildPlatformGuideCatalog,
  buildPrintableGuideHtml,
  printGuideAsPdf,
  downloadGuideHtmlFile
} from '../utils/platformGuideCatalog';

interface PlatformGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRole?: GuideRole;
  allowedRoles?: GuideRole[];
  liveSnapshot?: Partial<PlatformLiveSnapshot>;
}

const DEFAULT_ALLOWED_ROLES: GuideRole[] = ['student', 'parent', 'trainer', 'collector', 'catalog'];

export const PlatformGuideModal: React.FC<PlatformGuideModalProps> = ({
  isOpen,
  onClose,
  initialRole = 'student',
  allowedRoles = DEFAULT_ALLOWED_ROLES,
  liveSnapshot
}) => {
  const effectiveRoles = allowedRoles.length > 0 ? allowedRoles : DEFAULT_ALLOWED_ROLES;
  const [selectedRole, setSelectedRole] = useState<GuideRole>(
    effectiveRoles.includes(initialRole) ? initialRole : effectiveRoles[0]
  );
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedRole(effectiveRoles.includes(initialRole) ? initialRole : effectiveRoles[0]);
      setStatusNotice(null);
      setCopiedUrl(false);
    }
  }, [isOpen, initialRole, effectiveRoles.join(',')]);

  const catalog = useMemo(() => buildPlatformGuideCatalog(liveSnapshot), [liveSnapshot]);

  if (!isOpen) return null;

  const activeBook = catalog.books[selectedRole];
  const { snapshot, generatedDateLabel } = catalog;

  const handleCopyPortalLink = async () => {
    try {
      await navigator.clipboard.writeText(activeBook.portalPath);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setStatusNotice('يمكنك تحديد الرابط ونسخه مباشرة من المربع.');
    }
  };

  const handleExportPdf = (roleToExport: GuideRole) => {
    const html = buildPrintableGuideHtml(roleToExport, liveSnapshot, true);
    const ok = printGuideAsPdf(html);
    if (ok) {
      setStatusNotice('تم تجهيز نسخة PDF للطباعة والحفظ على جهازك (اختر حفظ بصيغة PDF من نافذة الطباعة).');
    } else {
      downloadGuideHtmlFile(`دليل_${roleToExport}_${PLATFORM_GUIDE_VERSION}.html`, html);
      setStatusNotice('تم تنزيل ملف الدليل المنسق بنجاح.');
    }
  };

  const handleDownloadOfflineHtml = (roleToExport: GuideRole) => {
    const html = buildPrintableGuideHtml(roleToExport, liveSnapshot, true);
    const filename =
      roleToExport === 'catalog'
        ? `كتالوج_المنصة_الشامل_${PLATFORM_GUIDE_VERSION}.html`
        : `كتيب_${roleToExport}_${PLATFORM_GUIDE_VERSION}.html`;
    downloadGuideHtmlFile(filename, html);
    setStatusNotice('تم تحميل ملف الكتيب للفتح أو المشاركة بدون إنترنت.');
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/75 backdrop-blur-sm"
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Top Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3 shrink-0 bg-slate-50/70 dark:bg-slate-900">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 truncate">
                {effectiveRoles.includes('catalog')
                  ? 'دليل الاستخدام وكتالوج المنصة التفاعلي'
                  : 'كتيب تعليمات الاستخدام'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {snapshot.centerName} · إصدار {PLATFORM_GUIDE_VERSION} · محدث تلقائياً بتاريخ {generatedDateLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
            aria-label="إغلاق الدليل"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Role Selector Tabs + PDF Export Actions */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 shrink-0 bg-white dark:bg-slate-900">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {effectiveRoles.map((roleKey) => {
              const book = catalog.books[roleKey];
              const active = selectedRole === roleKey;
              return (
                <button
                  key={roleKey}
                  type="button"
                  onClick={() => {
                    setSelectedRole(roleKey);
                    setStatusNotice(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-amber-500 dark:text-slate-950 dark:border-amber-500'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {book.tabLabel}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleDownloadOfflineHtml(selectedRole)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>حفظ ملف HTML</span>
            </button>

            <button
              type="button"
              onClick={() => handleExportPdf(selectedRole)}
              className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>
                {selectedRole === 'catalog' ? 'تصدير الكتالوج الشامل PDF' : 'تحميل هذا الكتيب PDF'}
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Guide Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5 custom-scrollbar">
          {statusNotice && (
            <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
              {statusNotice}
            </div>
          )}

          {/* Active Book Header Summary */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="text-[11px] font-bold text-amber-700 dark:text-amber-400">
                الفئة المستهدفة: {activeBook.audience}
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100">
                {activeBook.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {activeBook.subtitle}
              </p>
            </div>

            <div className="shrink-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 md:max-w-[290px] w-full space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-400">
                <span>{activeBook.portalLabel}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleCopyPortalLink}
                    className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[10px] font-bold hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedUrl ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedUrl ? 'تم النسخ' : 'نسخ الرابط'}</span>
                  </button>
                  <a
                    href={activeBook.portalPath}
                    className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    title="فتح البوابة"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
              <div className="text-[11px] font-mono text-slate-700 dark:text-slate-300 truncate" dir="ltr">
                {activeBook.portalPath}
              </div>
            </div>
          </div>

          {/* Credentials & Security Rule */}
          <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/20 p-3.5 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
              <strong className="font-black text-slate-900 dark:text-amber-300">طريقة تسجيل الدخول: </strong>
              {activeBook.credentialsRule}
            </div>
          </div>

          {/* Step-by-Step Workflow */}
          <div className="space-y-2.5">
            <h4 className="text-sm font-black text-slate-900 dark:text-slate-100">
              خطوات الاستخدام التفصيلية
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {activeBook.steps.map((step) => (
                <div
                  key={step.code}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/50 p-3.5 space-y-1.5"
                >
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-xs font-black text-amber-600 dark:text-amber-400 tabular-nums">
                      {step.code}.
                    </span>
                    <h5 className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100">
                      {step.title}
                    </h5>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {step.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Key Capabilities */}
          <div className="space-y-2.5">
            <h4 className="text-sm font-black text-slate-900 dark:text-slate-100">
              الخدمات والأدوات المتاحة داخل هذه البوابة
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {activeBook.capabilities.map((cap, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 p-3"
                >
                  <div className="text-xs font-black text-slate-900 dark:text-slate-100">{cap.title}</div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed tabular-nums">
                    {cap.summary}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Important Rules */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 p-4 space-y-2">
            <h4 className="text-xs font-black text-slate-900 dark:text-slate-100">
              قواعد وملاحظات تشغيلية هامة
            </h4>
            <ul className="space-y-1.5 list-disc pr-4 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {activeBook.rules.map((rule, idx) => (
                <li key={idx}>{rule}</li>
              ))}
            </ul>
          </div>

          {/* Full Catalog Link Directory */}
          {selectedRole === 'catalog' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-black text-slate-900 dark:text-slate-100">
                  فهرس جميع بوابات المنصة النشطة
                </h4>
                <button
                  type="button"
                  onClick={() => handleExportPdf('catalog')}
                  className="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  تصدير الكتالوج الشامل (يشمل كل الأدوار والفهرس) بصيغة PDF
                </button>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
                {catalog.portalLinks.map((item, idx) => (
                  <div key={idx} className="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-slate-100">{item.label}</span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-2">— {item.note}</span>
                    </div>
                    <a
                      href={item.url}
                      className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
                      dir="ltr"
                    >
                      {item.url}
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
