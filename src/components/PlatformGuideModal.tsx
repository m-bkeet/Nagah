import React, { useMemo, useState, useEffect } from 'react';
import { normalizeSecretDigits } from '../utils/normalizeDigits';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Copy,
  Check,
  Printer,
  FileDown,
  X,
  ShieldCheck,
  ExternalLink,
  KeyRound,
  Edit3,
  Save,
  Plus,
  Trash2,
  RefreshCw
} from 'lucide-react';
import {
  GuideRole,
  PlatformLiveSnapshot,
  CustomGuideItem,
  PLATFORM_GUIDE_VERSION,
  buildPlatformGuideCatalog,
  buildPrintableGuideHtml,
  printGuideAsPdf,
  downloadGuideHtmlFile
} from '../utils/platformGuideCatalog';
import { getStaffAuthHeaders } from '../utils/authHeaders';

interface PlatformGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRole?: GuideRole;
  allowedRoles?: GuideRole[];
  liveSnapshot?: Partial<PlatformLiveSnapshot>;
  canEditAdminGuide?: boolean;
  onSavedSettings?: () => void;
}

const DEFAULT_ALLOWED_ROLES: GuideRole[] = ['student', 'parent', 'trainer', 'collector', 'catalog'];

export const PlatformGuideModal: React.FC<PlatformGuideModalProps> = ({
  isOpen,
  onClose,
  initialRole = 'student',
  allowedRoles = DEFAULT_ALLOWED_ROLES,
  liveSnapshot,
  canEditAdminGuide = false,
  onSavedSettings
}) => {
  const effectiveRoles = allowedRoles.length > 0 ? allowedRoles : DEFAULT_ALLOWED_ROLES;
  const [selectedRole, setSelectedRole] = useState<GuideRole>(
    effectiveRoles.includes(initialRole) ? initialRole : effectiveRoles[0]
  );
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<number | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [includeSecretsInPdf, setIncludeSecretsInPdf] = useState<boolean>(true);

  // Admin inline editor state
  const [isEditingGuide, setIsEditingGuide] = useState(false);
  const [isSavingGuide, setIsSavingGuide] = useState(false);
  const [editAdminPasscode, setEditAdminPasscode] = useState('2026');
  const [editTrainerPasscode, setEditTrainerPasscode] = useState('1234');
  const [editLabPasscode, setEditLabPasscode] = useState('7777');
  const [editHomeTapCount, setEditHomeTapCount] = useState(5);
  const [editLabTapCount, setEditLabTapCount] = useState(7);
  const [editCustomTitle, setEditCustomTitle] = useState('');
  const [editCustomNotes, setEditCustomNotes] = useState('');
  const [editCustomItems, setEditCustomItems] = useState<CustomGuideItem[]>([]);
  const [localOverrides, setLocalOverrides] = useState<Partial<PlatformLiveSnapshot> | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedRole(effectiveRoles.includes(initialRole) ? initialRole : effectiveRoles[0]);
      setStatusNotice(null);
      setCopiedUrl(false);
      setIsEditingGuide(false);
      setLocalOverrides(null);
      setEditAdminPasscode(liveSnapshot?.adminPasscode || '2026');
      setEditTrainerPasscode(liveSnapshot?.trainerPasscode || '1234');
      setEditLabPasscode(liveSnapshot?.labPasscode || '7777');
      setEditHomeTapCount(Math.max(3, Math.min(15, Number(liveSnapshot?.homeSecretTapCount || 5))));
      setEditLabTapCount(Math.max(3, Math.min(15, Number(liveSnapshot?.labSetupTapCount || 7))));
      setEditCustomTitle(liveSnapshot?.customGuideTitle || '');
      setEditCustomNotes(liveSnapshot?.customGuideNotes || '');
      setEditCustomItems(Array.isArray(liveSnapshot?.customGuideItems) ? liveSnapshot.customGuideItems : []);
    }
  }, [isOpen, initialRole, effectiveRoles.join(',')]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const effectiveSnapshot = useMemo<Partial<PlatformLiveSnapshot>>(
    () => ({
      ...(liveSnapshot || {}),
      ...(localOverrides || {}),
      includeAdminSecrets: Boolean(canEditAdminGuide || liveSnapshot?.includeAdminSecrets)
    }),
    [liveSnapshot, localOverrides, canEditAdminGuide]
  );

  const catalog = useMemo(() => buildPlatformGuideCatalog(effectiveSnapshot), [effectiveSnapshot]);

  if (!isOpen || typeof document === 'undefined') return null;

  const activeBook = catalog.books[selectedRole];
  const { snapshot, generatedDateLabel, adminSecrets } = catalog;

  const handleCopyPortalLink = async () => {
    try {
      await navigator.clipboard.writeText(activeBook.portalPath);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setStatusNotice('يمكنك تحديد الرابط ونسخه مباشرة من المربع.');
    }
  };

  const handleCopySecretCode = async (code: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeIdx(idx);
      setTimeout(() => setCopiedCodeIdx(null), 1600);
    } catch {}
  };

  const handleExportPdf = (roleToExport: GuideRole) => {
    const exportSnap: Partial<PlatformLiveSnapshot> = {
      ...effectiveSnapshot,
      includeAdminSecrets: roleToExport === 'catalog' && Boolean(canEditAdminGuide || liveSnapshot?.includeAdminSecrets) && includeSecretsInPdf
    };
    const html = buildPrintableGuideHtml(roleToExport, exportSnap, true);
    const ok = printGuideAsPdf(html);
    if (ok) {
      setStatusNotice('تم تجهيز نسخة PDF للطباعة والحفظ على جهازك (اختر حفظ بصيغة PDF من نافذة الطباعة).');
    } else {
      downloadGuideHtmlFile(`دليل_${roleToExport}_${PLATFORM_GUIDE_VERSION}.html`, html);
      setStatusNotice('تم تنزيل ملف الدليل المنسق بنجاح.');
    }
  };

  const handleDownloadOfflineHtml = (roleToExport: GuideRole) => {
    const exportSnap: Partial<PlatformLiveSnapshot> = {
      ...effectiveSnapshot,
      includeAdminSecrets: roleToExport === 'catalog' && Boolean(canEditAdminGuide || liveSnapshot?.includeAdminSecrets) && includeSecretsInPdf
    };
    const html = buildPrintableGuideHtml(roleToExport, exportSnap, true);
    const filename =
      roleToExport === 'catalog'
        ? `كتالوج_المنصة_الشامل_${PLATFORM_GUIDE_VERSION}.html`
        : `كتيب_${roleToExport}_${PLATFORM_GUIDE_VERSION}.html`;
    downloadGuideHtmlFile(filename, html);
    setStatusNotice('تم تحميل ملف الكتيب للفتح أو المشاركة بدون إنترنت.');
  };

  const handleAddCustomItem = () => {
    setEditCustomItems((prev) => [
      ...prev,
      { id: `guide-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, title: '', code: '', detail: '' }
    ]);
  };

  const handleUpdateCustomItem = (id: string, field: 'title' | 'code' | 'detail', value: string) => {
    setEditCustomItems((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
  };

  const handleRemoveCustomItem = (id: string) => {
    setEditCustomItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handleSaveAdminGuide = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAdminPin = normalizeSecretDigits(editAdminPasscode) || '2026';
    const cleanTrainerPin = normalizeSecretDigits(editTrainerPasscode) || '1234';
    const cleanLabPin = normalizeSecretDigits(editLabPasscode) || '7777';
    const cleanHomeTaps = Math.max(3, Math.min(15, Number(editHomeTapCount) || 5));
    const cleanLabTaps = Math.max(3, Math.min(15, Number(editLabTapCount) || 7));
    const cleanItems = editCustomItems
      .map((it) => ({
        id: it.id,
        title: it.title.trim(),
        code: (it.code || '').trim(),
        detail: it.detail.trim()
      }))
      .filter((it) => it.title || it.detail);

    setIsSavingGuide(true);
    try {
      const payload = {
        adminPasscode: cleanAdminPin,
        trainerPasscode: cleanTrainerPin,
        labPasscode: cleanLabPin,
        homeSecretTapCount: cleanHomeTaps,
        labSetupTapCount: cleanLabTaps,
        customGuideTitle: editCustomTitle.trim(),
        customGuideNotes: editCustomNotes.trim(),
        customGuideItems: cleanItems
      };
      const resp = await fetch('/api/settings', {
        method: 'PUT',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify(payload)
      });
      if (!resp.ok) {
        const errJson = await resp.json().catch(() => null);
        setStatusNotice(errJson?.error || 'تعذر حفظ التعديلات، تأكد من صلاحيات الإدارة.');
        return;
      }
      setLocalOverrides(payload);
      setIsEditingGuide(false);
      setStatusNotice('تم حفظ تعديلات الدليل والأكواد السرية وتطبيقها فوراً على المنصة والمعمل ✓');
      onSavedSettings?.();
    } catch {
      setStatusNotice('تعذر الاتصال بالسيرفر لحفظ التعديلات.');
    } finally {
      setIsSavingGuide(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[240] flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/75 backdrop-blur-sm"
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
            className="px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-black flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            aria-label="إغلاق الدليل"
          >
            <X className="w-4 h-4" />
            <span>إغلاق</span>
          </button>
        </div>

        {/* Role Selector Tabs + Admin Edit + PDF Export Actions */}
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
                    setIsEditingGuide(false);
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

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {canEditAdminGuide && selectedRole === 'catalog' && (
              <button
                type="button"
                onClick={() => {
                  setIsEditingGuide((v) => !v);
                  setStatusNotice(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  isEditingGuide
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{isEditingGuide ? 'العودة للعرض' : 'تعديل الدليل والأكواد'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleDownloadOfflineHtml(selectedRole)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>HTML</span>
            </button>

            <button
              type="button"
              onClick={() => handleExportPdf(selectedRole)}
              className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>
                {selectedRole === 'catalog' ? 'تصدير الكتالوج PDF' : 'تحميل الكتيب PDF'}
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

          {/* Admin Inline Editor for Secret Codes, Tap Counts & Custom Guide */}
          {canEditAdminGuide && selectedRole === 'catalog' && isEditingGuide && (
            <form
              onSubmit={handleSaveAdminGuide}
              className="rounded-2xl border-2 border-indigo-300 dark:border-indigo-700 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 sm:p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span>تخصيص الأكواد السرية والمفاتيح ومحتوى الدليل</span>
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                    أي تعديل هنا يُحفظ مباشرة في إعدادات المنصة ويُطبّق فوراً على البوابة السرية والمعمل والدليل المطبوع.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-black text-amber-800 dark:text-amber-300 mb-1">
                    شفرة الإدارة الموحدة (والمعمل/الكمبيوتر)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={editAdminPasscode}
                    onChange={(e) => setEditAdminPasscode(e.target.value)}
                    placeholder="2026"
                    className="w-full rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-600/50 px-3 py-2 text-xs font-mono font-black text-center text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black text-indigo-800 dark:text-indigo-300 mb-1">
                    الرقم السري لبوابة المدربين (ثابت للمدربين)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={editTrainerPasscode}
                    onChange={(e) => setEditTrainerPasscode(e.target.value)}
                    placeholder="1234"
                    className="w-full rounded-xl bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-600/50 px-3 py-2 text-xs font-mono font-black text-center text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black text-sky-800 dark:text-sky-300 mb-1">
                    رمز فتح المعمل السري (من الرئيسية)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={editLabPasscode}
                    onChange={(e) => setEditLabPasscode(e.target.value)}
                    placeholder="7777"
                    className="w-full rounded-xl bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-600/50 px-3 py-2 text-xs font-mono font-black text-center text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    عدد النقرات السرية على شعار الصفحة الرئيسية (افتراضي 5)
                  </label>
                  <input
                    type="number"
                    min={3}
                    max={15}
                    value={editHomeTapCount}
                    onChange={(e) => setEditHomeTapCount(Number(e.target.value))}
                    className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    عدد النقرات السرية على شعار المعمل للتثبيت (افتراضي 7)
                  </label>
                  <input
                    type="number"
                    min={3}
                    max={15}
                    value={editLabTapCount}
                    onChange={(e) => setEditLabTapCount(Number(e.target.value))}
                    className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-indigo-200/70 dark:border-indigo-800/50">
                <label className="block text-xs font-black text-slate-800 dark:text-slate-200">
                  تخصيص قسم إضافي في الدليل (يظهر هنا وفي PDF):
                </label>
                <input
                  type="text"
                  value={editCustomTitle}
                  onChange={(e) => setEditCustomTitle(e.target.value)}
                  placeholder="عنوان القسم المخصص (مثال: تعليمات التشغيل الداخلية للسنتر)"
                  className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                />
                <textarea
                  rows={3}
                  value={editCustomNotes}
                  onChange={(e) => setEditCustomNotes(e.target.value)}
                  placeholder="اكتب أي تعليمات، قواعد، أو ملاحظات خاصة بك لتظهر في الدليل..."
                  className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-800 dark:text-slate-200">
                    بنود أو أكواد مخصصة إضافية ({editCustomItems.length}):
                  </span>
                  <button
                    type="button"
                    onClick={handleAddCustomItem}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة بند</span>
                  </button>
                </div>
                {editCustomItems.map((ci) => (
                  <div
                    key={ci.id}
                    className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                  >
                    <input
                      type="text"
                      value={ci.title}
                      onChange={(e) => handleUpdateCustomItem(ci.id, 'title', e.target.value)}
                      placeholder="عنوان البند"
                      className="sm:col-span-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={ci.code || ''}
                      onChange={(e) => handleUpdateCustomItem(ci.id, 'code', e.target.value)}
                      placeholder="الكود / الرقم"
                      className="sm:col-span-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 dark:text-white"
                    />
                    <input
                      type="text"
                      value={ci.detail}
                      onChange={(e) => handleUpdateCustomItem(ci.id, 'detail', e.target.value)}
                      placeholder="الشرح والتفاصيل"
                      className="sm:col-span-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomItem(ci.id)}
                      className="sm:col-span-1 p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                      title="حذف البند"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditingGuide(false)}
                  className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSavingGuide}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  {isSavingGuide ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  <span>حفظ وتطبيق التعديلات</span>
                </button>
              </div>
            </form>
          )}

          {/* Admin-Only Secret Codes & Shortcuts Table */}
          {selectedRole === 'catalog' && adminSecrets.length > 0 && (
            <div className="rounded-2xl border-2 border-amber-300/90 dark:border-amber-600/50 bg-gradient-to-br from-amber-50/90 via-white to-indigo-50/40 dark:from-amber-950/25 dark:via-slate-900 dark:to-indigo-950/20 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <div>
                    <h4 className="text-sm font-black text-slate-900 dark:text-white">
                      الأكواد السرية، النقرات، واختصارات التحكم (خاص بالإدارة)
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      لا يظهر هذا القسم للطلاب أو أولياء الأمور أو الجمهور — ويمكنك تعديل أي كود أو عدد نقرات من زر «تعديل الدليل والأكواد».
                    </p>
                  </div>
                </div>
                {canEditAdminGuide && (
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeSecretsInPdf}
                      onChange={(e) => setIncludeSecretsInPdf(e.target.checked)}
                      className="w-3.5 h-3.5 accent-amber-500"
                    />
                    <span>تضمين الأكواد في PDF</span>
                  </label>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {adminSecrets.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-amber-200/80 dark:border-slate-700 bg-white dark:bg-slate-950/70 p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-900 dark:text-white">{item.label}</span>
                      <button
                        type="button"
                        onClick={() => handleCopySecretCode(item.code, idx)}
                        className="px-2 py-0.5 rounded-lg bg-amber-100 hover:bg-amber-200 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 font-mono text-[11px] font-black flex items-center gap-1 shrink-0 cursor-pointer"
                        dir="ltr"
                        title="نسخ الكود"
                      >
                        <span>{item.code}</span>
                        {copiedCodeIdx === idx ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 opacity-70" />}
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Admin Custom Guide Notes & Items */}
          {selectedRole === 'catalog' && (snapshot.customGuideNotes || snapshot.customGuideItems.length > 0) && (
            <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 space-y-2.5">
              <h4 className="text-sm font-black text-indigo-950 dark:text-indigo-200">
                {snapshot.customGuideTitle || 'تعليمات وملاحظات إضافية من الإدارة'}
              </h4>
              {snapshot.customGuideNotes && (
                <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                  {snapshot.customGuideNotes}
                </p>
              )}
              {snapshot.customGuideItems.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {snapshot.customGuideItems.map((ci) => (
                    <div key={ci.id} className="rounded-xl border border-indigo-200/70 dark:border-slate-700 bg-white dark:bg-slate-900 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-slate-900 dark:text-white">{ci.title}</span>
                        {ci.code && (
                          <span className="px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-300 font-mono text-[11px] font-bold" dir="ltr">
                            {ci.code}
                          </span>
                        )}
                      </div>
                      {ci.detail && <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">{ci.detail}</p>}
                    </div>
                  ))}
                </div>
              )}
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
    </div>,
    document.body
  );
};
