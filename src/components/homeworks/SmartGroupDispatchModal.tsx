import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  X,
  Share2,
  Download,
  Copy,
  Users,
  Phone,
  Check,
  ExternalLink,
  MessageSquare,
  Calendar
} from 'lucide-react';
import { Group, Trainee } from '../../types';
import { captureElementToCanvas } from '../../utils/captureUtils';

export interface SmartGroupDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  description?: string;
  dueDate?: string;
  typeLabel: 'كأس النجاح' | 'تكليف وواجب' | 'مذكرة مراجعة' | 'خطة مراجعة';
  shareUrl?: string;
  groups: Group[];
  trainees: Trainee[];
  initialSelectedGroupIds?: string[];
  centerName?: string;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const normalizeEgyptPhoneForWhatsApp = (rawPhone?: string): string | null => {
  if (!rawPhone) return null;
  const digits = String(rawPhone).replace(/[^\d]/g, '');
  if (!digits) return null;
  if (digits.startsWith('0020')) return digits.slice(2);
  if (digits.startsWith('20') && digits.length >= 12) return digits;
  if (digits.startsWith('01') && digits.length === 11) return `2${digits}`;
  if (digits.startsWith('1') && digits.length === 10) return `20${digits}`;
  if (digits.length >= 10) return digits;
  return null;
};

export const SmartGroupDispatchModal: React.FC<SmartGroupDispatchModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  description,
  dueDate,
  typeLabel,
  shareUrl,
  groups,
  trainees,
  initialSelectedGroupIds = [],
  centerName = 'مركز النجاح للتدريب والاستشارات',
  onShowToast
}) => {
  const posterRef = useRef<HTMLDivElement | null>(null);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>(initialSelectedGroupIds);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [customNote, setCustomNote] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (initialSelectedGroupIds.length > 0) {
        setSelectedGroupIds(initialSelectedGroupIds);
      } else if (groups.length > 0) {
        setSelectedGroupIds([groups[0].id]);
      } else {
        setSelectedGroupIds([]);
      }
      setCustomNote('');
    }
  }, [isOpen, initialSelectedGroupIds, groups]);

  const selectedGroups = useMemo(
    () => groups.filter((g) => selectedGroupIds.includes(g.id)),
    [groups, selectedGroupIds]
  );

  const linkedStudents = useMemo(() => {
    if (selectedGroupIds.length === 0) return [];
    return trainees.filter(
      (t) => t.groupId && selectedGroupIds.includes(t.groupId) && t.status !== 'dropped'
    );
  }, [trainees, selectedGroupIds]);

  const parentsWithPhones = useMemo(() => {
    return linkedStudents
      .map((student) => {
        const waPhone = normalizeEgyptPhoneForWhatsApp(student.parentPhone || student.phone);
        const grp = groups.find((g) => g.id === student.groupId);
        return {
          student,
          groupName: grp?.name || student.groupName || '',
          displayPhone: student.parentPhone || student.phone || '',
          waPhone
        };
      })
      .filter((item) => Boolean(item.waPhone));
  }, [linkedStudents, groups]);

  const formattedDue = useMemo(() => {
    if (!dueDate) return '';
    try {
      return new Date(dueDate).toLocaleDateString('ar-EG', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dueDate;
    }
  }, [dueDate]);

  const announcementMessage = useMemo(() => {
    const groupNamesLine =
      selectedGroups.length > 0
        ? `المجموعات المشاركة: ${selectedGroups.map((g) => g.name).join(' · ')}`
        : 'مجموعات مركز النجاح';

    return [
      `${typeLabel} — ${centerName}`,
      `العنوان: ${title}`,
      subtitle ? `الصف / الدورة: ${subtitle}` : '',
      groupNamesLine,
      description ? `\nالتفاصيل:\n${description}` : '',
      customNote.trim() ? `\nملاحظة المدرب:\n${customNote.trim()}` : '',
      formattedDue ? `آخر موعد: ${formattedDue}` : '',
      shareUrl ? `\nرابط الدخول المباشر للطالب:\n${shareUrl}` : ''
    ]
      .filter(Boolean)
      .join('\n');
  }, [typeLabel, centerName, title, subtitle, selectedGroups, description, customNote, formattedDue, shareUrl]);

  if (!isOpen) return null;

  const toggleGroup = (groupId: string) => {
    setSelectedGroupIds((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId]
    );
  };

  const selectByGradePattern = (pattern: RegExp) => {
    const matched = groups
      .filter((g) => pattern.test(`${g.name} ${g.grade || ''}`))
      .map((g) => g.id);
    if (matched.length === 0) {
      onShowToast?.('لم يتم العثور على مجموعات مطابقة لهذا الصف', 'info');
      return;
    }
    setSelectedGroupIds(matched);
    onShowToast?.(`تم تحديد ${matched.length} مجموعة تلقائياً`, 'success');
  };

  const handleDownloadPoster = async () => {
    if (!posterRef.current) return;
    setIsExportingPng(true);
    try {
      const canvas = await captureElementToCanvas(posterRef.current, {
        scale: 2,
        backgroundColor: '#ffffff'
      });
      if (!canvas) {
        onShowToast?.('تعذر إنشاء صورة البوستر، يرجى المحاولة مرة أخرى', 'error');
        return;
      }
      const link = document.createElement('a');
      link.download = `${typeLabel}-${title.slice(0, 30).replace(/\s+/g, '-')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      onShowToast?.('تم تحميل بوستر الإعلان PNG بنجاح للمشاركة على الجروبات', 'success');
    } catch {
      onShowToast?.('حدث خطأ أثناء تصدير البوستر', 'error');
    } finally {
      setIsExportingPng(false);
    }
  };

  const handleCopyAnnouncement = () => {
    navigator.clipboard.writeText(announcementMessage);
    onShowToast?.('تم نسخ نص الإعلان والرابط بنجاح', 'success');
  };

  const handleCopyParentPhones = () => {
    const lines = parentsWithPhones.map(
      (p) => `${p.student.fullName} (${p.groupName}): ${p.displayPhone}`
    );
    if (lines.length === 0) {
      onShowToast?.('لا توجد أرقام أولياء أمور مسجلة لهذه المجموعات', 'info');
      return;
    }
    navigator.clipboard.writeText(lines.join('\n'));
    onShowToast?.(`تم نسخ ${lines.length} رقم لولي أمر بنجاح`, 'success');
  };

  const buildParentDirectMessage = (studentName: string, groupName: string) => {
    return [
      `ولي أمر الطالب/ة: ${studentName} (${groupName})`,
      `تحية طيبة من ${centerName}`,
      `${typeLabel}: ${title}`,
      description ? description : '',
      formattedDue ? `الموعد النهائي: ${formattedDue}` : '',
      shareUrl ? `رابط الدخول المباشر للطالب:\n${shareUrl}` : ''
    ]
      .filter(Boolean)
      .join('\n');
  };

  const genericWhatsAppHref = `https://api.whatsapp.com/send?text=${encodeURIComponent(announcementMessage)}`;

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-sm overflow-y-auto"
      dir="rtl"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <span>{typeLabel}</span>
              <span aria-hidden="true">·</span>
              <span>إرسال ذكي للمجموعات المرتبطة وأولياء الأمور</span>
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5 truncate max-w-xl">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-slate-200/80 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Right Column: Group Selection & Linked Parents */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. Target Groups */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>المجموعات المرتبطة المستهدفة ({selectedGroupIds.length})</span>
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => selectByGradePattern(/4|رابع|ict\s*4|grade\s*4/i)}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    كل مجموعات الصف الرابع
                  </button>
                  <button
                    type="button"
                    onClick={() => selectByGradePattern(/أولى إعدادي|اولى اعدادى|prep\s*1/i)}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    كل مجموعات أولى إعدادي
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedGroupIds(groups.map((g) => g.id))}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    تحديد الكل
                  </button>
                </div>
              </div>

              {groups.length === 0 ? (
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-500 text-center">
                  لا توجد مجموعات مسجلة حالياً.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                  {groups.map((g) => {
                    const isSelected = selectedGroupIds.includes(g.id);
                    const studentCount = trainees.filter(
                      (t) => t.groupId === g.id && t.status !== 'dropped'
                    ).length;
                    return (
                      <div
                        key={g.id}
                        className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition-colors ${
                          isSelected
                            ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-400 dark:border-amber-500/50'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleGroup(g.id)}
                          className="flex items-center gap-2 text-right flex-1 min-w-0 cursor-pointer"
                        >
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                              isSelected
                                ? 'bg-amber-500 border-amber-500 text-slate-950'
                                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3" />}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                              {g.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {studentCount} طالب
                            </div>
                          </div>
                        </button>

                        {g.whatsappGroupLink && (
                          <a
                            href={g.whatsappGroupLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 whitespace-nowrap"
                            title="فتح جروب الواتساب المرتبط بالمجموعة"
                          >
                            <span>جروب الواتساب</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Optional Note & Message Action Bar */}
            <div className="space-y-2.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                إضافة ملاحظة قصيرة للرسالة (اختياري)
              </label>
              <input
                type="text"
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder="مثال: أوائل المجموعات سيحصلون على شهادة تقدير ونقاط إضافية في كأس النجاح..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
              />
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={genericWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => navigator.clipboard.writeText(announcementMessage)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Share2 className="w-4 h-4" />
                  <span>إرسال الإعلان عبر واتساب</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyAnnouncement}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Copy className="w-4 h-4" />
                  <span>نسخ نص الإعلان والرابط</span>
                </button>
              </div>
            </div>

            {/* 3. Linked Parents Direct List */}
            <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 tabular-nums">
                  <Phone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>أولياء أمور المجموعات المختارة ({parentsWithPhones.length})</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyParentPhones}
                  className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                >
                  نسخ قائمة الأرقام
                </button>
              </div>

              {parentsWithPhones.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 text-center">
                  لا توجد أرقام هواتف مسجلة لأولياء أمور المجموعات المحددة.
                </div>
              ) : (
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800 max-h-56 overflow-y-auto">
                  {parentsWithPhones.map(({ student, groupName, displayPhone, waPhone }) => {
                    const directWa = `https://wa.me/${waPhone}?text=${encodeURIComponent(
                      buildParentDirectMessage(student.fullName, groupName)
                    )}`;
                    return (
                      <div
                        key={student.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white dark:bg-slate-900 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                            {student.fullName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 tabular-nums">
                            <span>{groupName}</span>
                            <span aria-hidden="true">·</span>
                            <span dir="ltr">{displayPhone}</span>
                          </div>
                        </div>
                        <a
                          href={directWa}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>إبلاغ ولي الأمر</span>
                        </a>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Left Column: Printable / Downloadable Share Poster Preview */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                معاينة بوستر المشاركة للواتساب
              </span>
              <button
                type="button"
                onClick={handleDownloadPoster}
                disabled={isExportingPng}
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isExportingPng ? 'جاري التصدير...' : 'تحميل البوستر PNG'}</span>
              </button>
            </div>

            {/* Capture Surface */}
            <div
              ref={posterRef}
              className="rounded-2xl border border-slate-200 bg-white text-slate-900 p-6 shadow-sm space-y-5"
              dir="rtl"
            >
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <div className="text-xs font-bold text-amber-700">{centerName}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">إشعار رسمي للمجموعات وأولياء الأمور</div>
                </div>
                <div className="text-xs font-black text-slate-800 bg-amber-100 px-3 py-1 rounded-lg border border-amber-300">
                  {typeLabel}
                </div>
              </div>

              <div className="space-y-2">
                {subtitle && (
                  <div className="text-xs font-semibold text-indigo-700">{subtitle}</div>
                )}
                <h4 className="text-xl font-black text-slate-900 leading-snug">{title}</h4>
                {description && (
                  <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                    {description}
                  </p>
                )}
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-semibold">المجموعات المشاركة:</span>
                  <span className="font-bold text-slate-900 text-left">
                    {selectedGroups.length > 0
                      ? selectedGroups.map((g) => g.name).join(' · ')
                      : 'جميع المجموعات'}
                  </span>
                </div>
                {formattedDue && (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 tabular-nums">
                    <span className="text-slate-500 font-semibold flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>الموعد المحدد:</span>
                    </span>
                    <span className="font-bold text-rose-700">{formattedDue}</span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 tabular-nums">
                  <span className="text-slate-500 font-semibold">عدد الطلاب المتابعين:</span>
                  <span className="font-bold text-slate-900">{linkedStudents.length} طالب</span>
                </div>
              </div>

              {shareUrl && (
                <div className="p-3 rounded-xl bg-slate-900 text-white text-[11px] space-y-1">
                  <div className="text-amber-300 font-bold">رابط الدخول المباشر للطالب:</div>
                  <div className="font-mono text-slate-200 break-all" dir="ltr">
                    {shareUrl}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
                <span>بإشراف د. محمد رمضان</span>
                <span>مع تمنياتنا بالتفوق الدائم</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
