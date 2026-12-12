import React, { useState, useMemo, useRef } from 'react';
import {
  Wallet,
  Receipt,
  Search,
  Printer,
  Download,
  Share2,
  CheckCircle2,
  Calendar,
  CreditCard,
  Banknote,
  Smartphone,
  Landmark,
  FileSpreadsheet,
  X,
  Plus,
  RefreshCw,
  Filter,
  Users,
  TrendingUp,
  Check
} from 'lucide-react';
import { Trainer, Group, Course, Trainee, Payment, PaymentMethod } from '../../types';
import { captureElementToCanvas } from '../../utils/captureUtils';
import { getPublicBaseUrl } from '../../utils/urlHelper';
import { getEndOfTargetMonthIso } from '../../utils/paymentUtils';

const getTrainerAuthHeaders = (withJson = true): Record<string, string> => {
  const token =
    typeof window !== 'undefined'
      ? sessionStorage.getItem('nagah_trainer_portal_token') ||
        localStorage.getItem('nagah_trainer_portal_token') ||
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token')
      : null;
  return {
    ...(withJson ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

const getPaymentMethodLabel = (method?: string): string => {
  switch (method) {
    case 'vodafone_cash':
      return 'فودافون كاش';
    case 'instapay':
      return 'إنستاباي';
    case 'bank_transfer':
      return 'تحويل بنكي';
    case 'visa':
      return 'بطاقة / فيزا';
    case 'cash':
    default:
      return 'نقداً (كاش)';
  }
};

const ARABIC_MONTH_NAMES = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];

const getArabicMonthOptions = (): string[] => {
  const now = new Date();
  const list: string[] = [];
  for (let offset = -2; offset <= 4; offset++) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    list.push(`${ARABIC_MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`);
  }
  return Array.from(new Set(list));
};

const formatWhatsAppNumber = (rawPhone?: string): string => {
  const clean = String(rawPhone || '').replace(/\D/g, '');
  if (!clean) return '';
  if (clean.startsWith('01') && clean.length === 11) return '2' + clean;
  if (clean.startsWith('201') && clean.length === 12) return clean;
  return clean;
};

interface TrainerCollectModalProps {
  isOpen: boolean;
  onClose: () => void;
  trainer: Trainer;
  groups: Group[];
  courses: Course[];
  trainees: Trainee[];
  preselectedTrainee?: Trainee | null;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onCollected: (payment: Payment, updatedTrainee?: Trainee, openReceipt?: boolean) => void;
}

export const TrainerCollectSubscriptionModal: React.FC<TrainerCollectModalProps> = ({
  isOpen,
  onClose,
  trainer,
  groups,
  courses,
  trainees,
  preselectedTrainee,
  onShowToast,
  onCollected
}) => {
  const [studentSearch, setStudentSearch] = useState('');
  const [groupFilterId, setGroupFilterId] = useState<string>('all');
  const [selectedTraineeId, setSelectedTraineeId] = useState<string>(preselectedTrainee?.id || '');
  const [amount, setAmount] = useState<number>(200);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [targetMonth, setTargetMonth] = useState<string>(() => {
    const now = new Date();
    return `${ARABIC_MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`;
  });
  const [notes, setNotes] = useState<string>('');
  const [autoOpenReceipt, setAutoOpenReceipt] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const monthPresets = useMemo(() => getArabicMonthOptions(), []);
  const computedDueIso = useMemo(() => getEndOfTargetMonthIso(targetMonth), [targetMonth]);
  const computedDueReadable = useMemo(() => {
    const parts = computedDueIso.split('-');
    if (parts.length !== 3) return computedDueIso;
    return `${parseInt(parts[2], 10)}/${parseInt(parts[1], 10)}/${parts[0]}`;
  }, [computedDueIso]);

  const resolveSuggestedFee = (st?: Trainee | null): number => {
    if (!st) return 200;
    const course = courses.find(c => c.id === st.courseId || (st.courseName && c.name === st.courseName));
    const net = Number(st.netAmount ?? st.feeAmount ?? course?.price ?? course?.feeAmount ?? 200);
    return net > 0 ? net : 200;
  };

  React.useEffect(() => {
    if (!isOpen) return;
    if (preselectedTrainee) {
      setSelectedTraineeId(preselectedTrainee.id);
      setAmount(resolveSuggestedFee(preselectedTrainee));
      setGroupFilterId(preselectedTrainee.groupId || 'all');
    } else if (!selectedTraineeId && trainees.length > 0) {
      setSelectedTraineeId(trainees[0].id);
      setAmount(resolveSuggestedFee(trainees[0]));
    }
  }, [isOpen, preselectedTrainee]);

  const filteredCandidates = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return trainees.filter(t => {
      if (groupFilterId !== 'all' && t.groupId !== groupFilterId) return false;
      if (!q) return true;
      return (
        String(t.fullName || '').toLowerCase().includes(q) ||
        String(t.code || '').toLowerCase().includes(q) ||
        String(t.phone || '').includes(q)
      );
    });
  }, [trainees, groupFilterId, studentSearch]);

  const selectedTrainee = useMemo(
    () => trainees.find(t => t.id === selectedTraineeId) || null,
    [trainees, selectedTraineeId]
  );

  if (!isOpen) return null;

  const handleSelectStudent = (st: Trainee) => {
    setSelectedTraineeId(st.id);
    setAmount(resolveSuggestedFee(st));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrainee) {
      onShowToast('يرجى اختيار الطالب أولاً', 'error');
      return;
    }
    if (!amount || Number(amount) <= 0) {
      onShowToast('يرجى إدخال مبلغ صحيح أكبر من صفر', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/trainer-portal/collect-subscription', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify({
          trainerId: trainer.id,
          traineeId: selectedTrainee.id,
          amount: Number(amount),
          paymentMethod,
          targetMonth: targetMonth.trim(),
          nextDueDate: computedDueIso,
          notes: notes.trim()
        })
      });
      const data = await res.json();
      if (res.ok && data.success && data.payment) {
        onShowToast(data.message || 'تم تحصيل الاشتراك وإصدار الإيصال بنجاح ✅', 'success');
        setNotes('');
        onCollected(data.payment, data.trainee, autoOpenReceipt);
        onClose();
      } else {
        onShowToast(data.error || 'تعذر تسجيل التحصيل، يرجى المحاولة مجدداً', 'error');
      }
    } catch {
      onShowToast('تعذر الاتصال بالخادم أثناء حفظ التحصيل', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-md animate-fade-in" dir="rtl">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-5 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-white/15">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-sm sm:text-base">تحصيل اشتراك طالب وإصدار إيصال رسمي</h3>
              <p className="text-[11px] text-emerald-100">يتم تسجيل الدفعة بالخزينة المركزية وإصدار وصل معتمد برقم تحقق</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto custom-scrollbar text-xs">
          {/* Student Picker (if not locked or allows switching) */}
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="ابحث باسم الطالب أو الكود أو الموبايل..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pr-8 pl-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <select
                value={groupFilterId}
                onChange={(e) => setGroupFilterId(e.target.value)}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
              >
                <option value="all">كل المجموعات ({groups.length})</option>
                {groups.map(g => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">اختر الطالب المراد تحصيل الاشتراك منه *</label>
              <select
                value={selectedTraineeId}
                onChange={(e) => {
                  const found = trainees.find(t => t.id === e.target.value);
                  if (found) handleSelectStudent(found);
                  else setSelectedTraineeId(e.target.value);
                }}
                required
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="">-- اختر الطالب ({filteredCandidates.length} متاح) --</option>
                {filteredCandidates.map(st => (
                  <option key={st.id} value={st.id}>
                    {st.fullName} ({st.code || 'بدون كود'}) — {st.groupName || 'مجموعة'}
                  </option>
                ))}
              </select>
            </div>

            {selectedTrainee && (
              <div className="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-black text-slate-900 dark:text-white block">{selectedTrainee.fullName}</span>
                  <span className="text-[11px] text-slate-600 dark:text-slate-400">
                    الكود: <strong className="font-mono text-amber-700 dark:text-amber-300">{selectedTrainee.code || '-'}</strong>
                    {' • '}المجموعة: <strong>{selectedTrainee.groupName || '-'}</strong>
                  </span>
                </div>
                <div className="text-left">
                  {Array.isArray(selectedTrainee.paidMonths) && selectedTrainee.paidMonths.length > 0 ? (
                    <span className="text-[10px] font-bold px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300">
                      أشهر مسددة: {selectedTrainee.paidMonths.slice(-2).join('، ')}
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                      لم تُسجل أشهر مسددة بعد
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Amount & Target Month */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">المبلغ المحصل (ج.م) *</label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-base font-black font-mono text-emerald-700 dark:text-emerald-400 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">عن شهر / فترة *</label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  required
                  value={targetMonth}
                  onChange={(e) => setTargetMonth(e.target.value)}
                  placeholder="مثال: فبراير 2026 أو نوفمبر 2026"
                  className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
                <select
                  aria-label="اختيار شهر سريع"
                  value=""
                  onChange={(e) => {
                    if (e.target.value) setTargetMonth(e.target.value);
                  }}
                  className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-2 text-[11px] font-bold text-slate-800 dark:text-slate-200 focus:outline-none"
                >
                  <option value="">كل الشهور</option>
                  {[new Date().getFullYear(), new Date().getFullYear() + 1].map((yr) =>
                    ARABIC_MONTH_NAMES.map((mName) => (
                      <option key={`${mName}-${yr}`} value={`${mName} ${yr}`}>
                        {mName} {yr}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="flex flex-wrap gap-1 mt-1.5">
                {monthPresets.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTargetMonth(m)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                      targetMonth === m
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div className="mt-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/50 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                🟢 سيُسجل في الوصل: مسدد حتى {computedDueReadable} (آخر يوم في الشهر المختار)
              </div>
            </div>
          </div>

          {/* Payment Method Pills */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">طريقة التحصيل *</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'cash', label: 'نقداً (كاش)', icon: Banknote },
                { id: 'vodafone_cash', label: 'فودافون كاش', icon: Smartphone },
                { id: 'instapay', label: 'إنستاباي', icon: CreditCard },
                { id: 'bank_transfer', label: 'تحويل بنكي', icon: Landmark }
              ].map((m) => {
                const Icon = m.icon;
                const active = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id as PaymentMethod)}
                    className={`py-2 px-2.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20'
                        : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">ملاحظات على الإيصال (اختياري)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: دفع نقداً بعد المحاضرة أو دفعة مقدمة..."
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Open Receipt Immediately Toggle */}
          <label className="flex items-center gap-2 p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/30 cursor-pointer">
            <input
              type="checkbox"
              checked={autoOpenReceipt}
              onChange={(e) => setAutoOpenReceipt(e.target.checked)}
              className="w-4 h-4 rounded accent-emerald-600"
            />
            <span className="font-bold text-indigo-800 dark:text-indigo-200">
              فتح الإيصال الرسمي مباشرة بعد التحصيل للطباعة أو إرساله للطالب عبر واتساب 🧾
            </span>
          </label>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedTraineeId}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black shadow-lg shadow-emerald-600/25 flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>تأكيد التحصيل وإصدار الإيصال</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface TrainerCollectionCenterProps {
  trainer: Trainer;
  groups: Group[];
  courses: Course[];
  trainees: Trainee[];
  collectedPayments: Payment[];
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onRefreshData: () => void;
  onOpenReceipt: (payment: Payment) => void;
  onOpenCollectModal: (preselectedTrainee?: Trainee) => void;
}

export const TrainerCollectionCenter: React.FC<TrainerCollectionCenterProps> = ({
  trainer,
  groups,
  trainees,
  collectedPayments,
  onShowToast,
  onRefreshData,
  onOpenReceipt,
  onOpenCollectModal
}) => {
  const reportPrintableRef = useRef<HTMLDivElement>(null);
  const todayStr = new Date().toISOString().split('T')[0];

  const [periodFilter, setPeriodFilter] = useState<'today' | 'yesterday' | 'week' | 'month' | 'all' | 'custom'>('today');
  const [customFromDate, setCustomFromDate] = useState<string>(todayStr);
  const [customToDate, setCustomToDate] = useState<string>(todayStr);
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('all');
  const [selectedMethodFilter, setSelectedMethodFilter] = useState<string>('all');
  const [reportSearch, setReportSearch] = useState<string>('');
  const [isExportingPng, setIsExportingPng] = useState<boolean>(false);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);

  const dateBounds = useMemo(() => {
    const now = new Date();
    const tStr = now.toISOString().split('T')[0];
    if (periodFilter === 'today') return { from: tStr, to: tStr, label: `اليوم (${tStr})` };
    if (periodFilter === 'yesterday') {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      const yStr = y.toISOString().split('T')[0];
      return { from: yStr, to: yStr, label: `أمس (${yStr})` };
    }
    if (periodFilter === 'week') {
      const w = new Date(now);
      w.setDate(w.getDate() - 6);
      const wStr = w.toISOString().split('T')[0];
      return { from: wStr, to: tStr, label: `آخر 7 أيام (${wStr} إلى ${tStr})` };
    }
    if (periodFilter === 'month') {
      const mStr = tStr.slice(0, 7) + '-01';
      return { from: mStr, to: tStr, label: `هذا الشهر (${mStr} إلى ${tStr})` };
    }
    if (periodFilter === 'custom') {
      return { from: customFromDate, to: customToDate, label: `من ${customFromDate} إلى ${customToDate}` };
    }
    return { from: '', to: '', label: 'كامل السجل' };
  }, [periodFilter, customFromDate, customToDate]);

  const filteredPayments = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    return (collectedPayments || []).filter((p) => {
      if (dateBounds.from && String(p.date || '') < dateBounds.from) return false;
      if (dateBounds.to && String(p.date || '') > dateBounds.to) return false;
      if (selectedGroupFilter !== 'all' && p.groupId !== selectedGroupFilter) return false;
      if (selectedMethodFilter !== 'all' && p.paymentMethod !== selectedMethodFilter) return false;
      if (q) {
        const hit =
          String(p.traineeName || '').toLowerCase().includes(q) ||
          String(p.traineeCode || '').toLowerCase().includes(q) ||
          String(p.receiptNumber || '').toLowerCase().includes(q) ||
          String(p.targetMonth || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [collectedPayments, dateBounds, selectedGroupFilter, selectedMethodFilter, reportSearch]);

  const stats = useMemo(() => {
    const todayItems = (collectedPayments || []).filter(p => p.date === todayStr);
    const todayTotal = todayItems.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    const periodTotal = filteredPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const cashTotal = filteredPayments
      .filter(p => (p.paymentMethod || 'cash') === 'cash')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const electronicTotal = periodTotal - cashTotal;

    return {
      todayTotal,
      todayCount: todayItems.length,
      periodTotal,
      periodCount: filteredPayments.length,
      cashTotal,
      electronicTotal
    };
  }, [collectedPayments, filteredPayments, todayStr]);

  const buildReportShareText = () => {
    const lines = [
      `📊 *تقرير تحصيلات المدرب - مركز النجاح*`,
      `👨‍🏫 *المدرب:* ${trainer.name}`,
      `📅 *الفترة:* ${dateBounds.label}`,
      `━━━━━━━━━━━━━━━━━━━━`,
      `💰 *إجمالي التحصيل:* ${stats.periodTotal.toLocaleString('ar-EG')} ج.م (${stats.periodCount} إيصال)`,
      `💵 *نقداً (كاش باليد):* ${stats.cashTotal.toLocaleString('ar-EG')} ج.م`,
      `📱 *محافظ وإنستاباي/تحويل:* ${stats.electronicTotal.toLocaleString('ar-EG')} ج.م`,
      `━━━━━━━━━━━━━━━━━━━━`,
      `🧾 *تفاصيل الإيصالات:*`
    ];
    filteredPayments.slice(0, 30).forEach((p, idx) => {
      lines.push(
        `${idx + 1}. ${p.traineeName || 'طالب'} (${p.traineeCode || '-'}) — *${p.amount} ج.م* — ${getPaymentMethodLabel(p.paymentMethod)} — [${p.receiptNumber}]`
      );
    });
    if (filteredPayments.length > 30) {
      lines.push(`... وعدد ${filteredPayments.length - 30} إيصالات أخرى.`);
    }
    return lines.join('\n');
  };

  const handleCopyReportSummary = async () => {
    try {
      await navigator.clipboard.writeText(buildReportShareText());
      setCopiedSummary(true);
      onShowToast('تم نسخ ملخص تقرير التحصيل للحافظة 📋', 'success');
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      onShowToast('تعذر النسخ التلقائي', 'error');
    }
  };

  const handleDownloadReportImage = async () => {
    if (!reportPrintableRef.current) return;
    setIsExportingPng(true);
    try {
      const canvas = await captureElementToCanvas(reportPrintableRef.current, {
        scale: 2,
        backgroundColor: '#ffffff'
      });
      if (!canvas) {
        onShowToast('تعذر إنشاء صورة التقرير', 'error');
        return;
      }
      const link = document.createElement('a');
      link.download = `تقرير_تحصيل_${trainer.name}_${dateBounds.from || 'all'}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      onShowToast('تم تنزيل صورة تقرير التحصيل بنجاح 📸', 'success');
    } catch {
      onShowToast('حدث خطأ أثناء تصدير صورة التقرير', 'error');
    } finally {
      setIsExportingPng(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['رقم الإيصال', 'التاريخ', 'الوقت', 'اسم الطالب', 'الكود', 'المجموعة', 'الشهر', 'المبلغ', 'طريقة الدفع', 'ملاحظات'];
    const rows = filteredPayments.map(p => [
      p.receiptNumber || '',
      p.date || '',
      p.time || '',
      p.traineeName || '',
      p.traineeCode || '',
      p.groupName || '',
      p.targetMonth || '',
      String(p.amount || 0),
      getPaymentMethodLabel(p.paymentMethod),
      p.notes || ''
    ]);
    const csvContent =
      '\uFEFF' +
      [header, ...rows]
        .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `تحصيلات_${trainer.name}_${todayStr}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onShowToast('تم تصدير كشف التحصيلات ملف Excel (CSV) بنجاح 📊', 'success');
  };

  const buildStudentWhatsAppHref = (p: Payment): string => {
    const student = trainees.find(t => t.id === p.traineeId);
    const waNum = formatWhatsAppNumber(p.parentPhone || student?.parentPhone || p.traineePhone || student?.phone);
    const verifyUrl = `${getPublicBaseUrl()}/?verifyReceipt=${p.receiptNumber || p.id}&code=${p.traineeCode || ''}`;
    const msg = [
      `🏛️ *مركز النجاح للتدريب والتكنولوجيا*`,
      `🧾 *إيصال سداد اشتراك معتمد*`,
      `📌 رقم السند: *${p.receiptNumber}*`,
      `👤 الطالب: *${p.traineeName || student?.fullName || ''}* (${p.traineeCode || ''})`,
      `📅 عن فترة/شهر: *${p.targetMonth || '-'}*`,
      `💰 المبلغ المسدد: *${p.amount} ج.م* (${getPaymentMethodLabel(p.paymentMethod)})`,
      `✍️ تم التحصيل بواسطة: ${trainer.name}`,
      `📆 التاريخ: ${p.date}${p.time ? ` - ${p.time}` : ''}`,
      `🔍 رابط التحقق من الإيصال:\n${verifyUrl}`
    ].join('\n');
    return waNum
      ? `https://api.whatsapp.com/send?phone=${waNum}&text=${encodeURIComponent(msg)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
  };

  const whatsappReportHref = `https://api.whatsapp.com/send?text=${encodeURIComponent(buildReportShareText())}`;

  return (
    <div className="space-y-5">
      {/* Top Hero Collection Action Bar */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 rounded-3xl p-5 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Wallet className="w-6 h-6 text-amber-300" />
            <h3 className="text-base sm:text-lg font-black">تحصيل اشتراكات الطلاب وإصدار الإيصالات والتقارير</h3>
          </div>
          <p className="text-xs text-emerald-50/90 leading-relaxed">
            حصّل الاشتراك مباشرة من أي طالب بمجموعاتك، استخرج وصلاً رسمياً برقم تحقق وأرسله للطالب/ولي الأمر، وراجع تقريرك اليومي لإدارة المركز.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => onOpenCollectModal()}
            className="px-4 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm shadow-lg flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>تحصيل اشتراك وإصدار وصل 💰</span>
          </button>
          <button
            type="button"
            onClick={onRefreshData}
            className="p-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            title="تحديث سجل التحصيلات"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white/95 dark:bg-slate-900/90 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
            <span>تحصيل اليوم ({todayStr})</span>
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-emerald-700 dark:text-emerald-400 mt-1">
            {stats.todayTotal.toLocaleString('ar-EG')} ج.م
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
            {stats.todayCount} إيصال صادر اليوم
          </span>
        </div>

        <div className="bg-white/95 dark:bg-slate-900/90 border border-indigo-200 dark:border-indigo-500/30 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
            <span>إجمالي الفترة المحددة</span>
            <Receipt className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-indigo-700 dark:text-indigo-400 mt-1">
            {stats.periodTotal.toLocaleString('ar-EG')} ج.م
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
            عدد الإيصالات: {stats.periodCount}
          </span>
        </div>

        <div className="bg-white/95 dark:bg-slate-900/90 border border-amber-200 dark:border-amber-500/30 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
            <span>نقداً (كاش مع المدرب)</span>
            <Banknote className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-amber-700 dark:text-amber-400 mt-1">
            {stats.cashTotal.toLocaleString('ar-EG')} ج.م
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
            عهدة تسليم للخزينة
          </span>
        </div>

        <div className="bg-white/95 dark:bg-slate-900/90 border border-cyan-200 dark:border-cyan-500/30 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
            <span>محافظ وإنستاباي وبنكي</span>
            <Smartphone className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono text-cyan-700 dark:text-cyan-400 mt-1">
            {stats.electronicTotal.toLocaleString('ar-EG')} ج.م
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
            تحويلات إلكترونية موثقة
          </span>
        </div>
      </div>

      {/* Filters & Export Toolbar */}
      <div className="bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-black text-slate-700 dark:text-slate-200 flex items-center gap-1 ml-1">
              <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>فترة التقرير:</span>
            </span>
            {[
              { id: 'today', label: 'اليوم' },
              { id: 'yesterday', label: 'أمس' },
              { id: 'week', label: 'آخر 7 أيام' },
              { id: 'month', label: 'هذا الشهر' },
              { id: 'all', label: 'كامل السجل' },
              { id: 'custom', label: 'فترة مخصصة' }
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriodFilter(p.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  periodFilter === p.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Export / Share Report Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>طباعة التقرير</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadReportImage}
              disabled={isExportingPng}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExportingPng ? 'جاري الحفظ...' : 'حفظ كصورة PNG'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Excel</span>
            </button>
            <button
              type="button"
              onClick={handleCopyReportSummary}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Filter className="w-3.5 h-3.5" />}
              <span>{copiedSummary ? 'تم النسخ' : 'نسخ الملخص'}</span>
            </button>
            <a
              href={whatsappReportHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5 shadow-sm"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>إرسال التقرير واتساب 📲</span>
            </a>
          </div>
        </div>

        {/* Custom Date Range + Search / Group / Method Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          {periodFilter === 'custom' && (
            <>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">من تاريخ:</label>
                <input
                  type="date"
                  value={customFromDate}
                  onChange={(e) => setCustomFromDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 font-mono text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">إلى تاريخ:</label>
                <input
                  type="date"
                  value={customToDate}
                  onChange={(e) => setCustomToDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 font-mono text-slate-900 dark:text-white"
                />
              </div>
            </>
          )}

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
            <input
              type="text"
              value={reportSearch}
              onChange={(e) => setReportSearch(e.target.value)}
              placeholder="بحث باسم الطالب أو رقم الوصل..."
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pr-8 pl-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={selectedGroupFilter}
            onChange={(e) => setSelectedGroupFilter(e.target.value)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">كل المجموعات</option>
            {groups.map(g => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>

          <select
            value={selectedMethodFilter}
            onChange={(e) => setSelectedMethodFilter(e.target.value)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">كل طرق الدفع</option>
            <option value="cash">نقداً (كاش)</option>
            <option value="vodafone_cash">فودافون كاش</option>
            <option value="instapay">إنستاباي</option>
            <option value="bank_transfer">تحويل بنكي</option>
          </select>
        </div>

        {/* Printable Report Section */}
        <div ref={reportPrintableRef} className="bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h4 className="font-black text-sm text-slate-900 dark:text-white">
                كشف تحصيلات المدرب: {trainer.name}
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                الفترة: {dateBounds.label} • إجمالي الإيصالات: {stats.periodCount} • الإجمالي: {stats.periodTotal.toLocaleString('ar-EG')} ج.م
              </p>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-700">
                كاش: {stats.cashTotal.toLocaleString('ar-EG')} ج.م
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-cyan-50 dark:bg-cyan-950/50 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-700">
                إلكتروني: {stats.electronicTotal.toLocaleString('ar-EG')} ج.م
              </span>
            </div>
          </div>

          {filteredPayments.length === 0 ? (
            <div className="py-10 text-center text-slate-500 dark:text-slate-400 space-y-2">
              <Receipt className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600" />
              <p className="text-xs font-bold">لا توجد تحصيلات مسجلة في هذه الفترة حتى الآن.</p>
              <button
                type="button"
                onClick={() => onOpenCollectModal()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer print:hidden"
              >
                + ابدأ تحصيل أول اشتراك الآن
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-2.5">رقم الوصل</th>
                    <th className="p-2.5">الطالب</th>
                    <th className="p-2.5">المجموعة / الشهر</th>
                    <th className="p-2.5">التاريخ والوقت</th>
                    <th className="p-2.5">طريقة الدفع</th>
                    <th className="p-2.5">المبلغ</th>
                    <th className="p-2.5 text-center print:hidden">الوصل والمشاركة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                  {filteredPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/60 transition-colors">
                      <td className="p-2.5 font-mono font-bold text-amber-700 dark:text-amber-400 whitespace-nowrap">
                        {p.receiptNumber}
                      </td>
                      <td className="p-2.5">
                        <div className="font-bold text-slate-900 dark:text-white">{p.traineeName || 'طالب'}</div>
                        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">{p.traineeCode || '-'}</div>
                      </td>
                      <td className="p-2.5">
                        <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">{p.groupName || '-'}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">{p.targetMonth || '-'}</div>
                      </td>
                      <td className="p-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        <div>{p.date}</div>
                        {p.time && <div className="text-[10px] text-slate-400">{p.time}</div>}
                      </td>
                      <td className="p-2.5">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-bold">
                          {getPaymentMethodLabel(p.paymentMethod)}
                        </span>
                      </td>
                      <td className="p-2.5 font-mono font-black text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {p.amount} ج.م
                      </td>
                      <td className="p-2.5 text-center print:hidden">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenReceipt(p)}
                            className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            title="عرض وطباعة وحفظ الإيصال الرسمي"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            <span>الوصل</span>
                          </button>
                          <a
                            href={buildStudentWhatsAppHref(p)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-[11px] font-bold flex items-center gap-1"
                            title="إرسال الإيصال للطالب أو ولي الأمر عبر واتساب"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>واتساب</span>
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Quick Student Pick Grid for Instant 1-Click Collection */}
      <div className="bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm space-y-3 print:hidden">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h4 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>تحصيل سريع من طلاب مجموعاتك ({trainees.length} طالب)</span>
          </h4>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">اضغط "تحصيل" بجانب اسم الطالب لإصدار الوصل فوراً</span>
        </div>

        {trainees.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">لا يوجد طلاب مسجلون في مجموعاتك حالياً.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto custom-scrollbar pl-1">
            {trainees.map((st) => {
              const paidMonths = Array.isArray(st.paidMonths) ? st.paidMonths : [];
              return (
                <div
                  key={st.id}
                  className="p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-xs text-slate-900 dark:text-white truncate">{st.fullName}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                      <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{st.code || '-'}</span>
                      <span>•</span>
                      <span className="truncate">{st.groupName || '-'}</span>
                    </div>
                    {st.lastPaymentDate && (
                      <div className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                        آخر سداد: {st.lastPaymentDate} {paidMonths.length > 0 ? `(${paidMonths[paidMonths.length - 1]})` : ''}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenCollectModal(st)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black shrink-0 shadow-xs cursor-pointer"
                  >
                    تحصيل 💰
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
