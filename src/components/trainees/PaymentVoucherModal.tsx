import React, { useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, CheckCircle2, CreditCard, Loader2, X } from 'lucide-react';
import { PaymentMethod, Trainee } from '../../types';
import {
  getVodafoneCashUssdCode,
  executeVodafoneCashPayment,
  executeInstaPayPayment,
  getDynamicMonthOptions,
  getTraineeMonthlyLedger,
  getEndOfTargetMonthIso,
  formatYearMonthName
} from '../../utils/paymentUtils';

interface PaymentVoucherModalProps {
  isOpen: boolean;
  trainee: Trainee | null;
  paymentAmount: number;
  setPaymentAmount: (val: number) => void;
  paymentMethod: PaymentMethod;
  setPaymentMethod: (method: PaymentMethod) => void;
  paymentNotes: string;
  setPaymentNotes: (notes: string) => void;
  selectedMonthKeys: string[];
  setSelectedMonthKeys: (keys: string[]) => void;
  isSubmitting: boolean;
  settings: any;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const PaymentVoucherModal: React.FC<PaymentVoucherModalProps> = ({
  isOpen,
  trainee,
  paymentAmount,
  setPaymentAmount,
  paymentMethod,
  setPaymentMethod,
  paymentNotes,
  setPaymentNotes,
  selectedMonthKeys,
  setSelectedMonthKeys,
  isSubmitting,
  settings,
  onClose,
  onSubmit
}) => {
  const ledger = useMemo(() => {
    if (!trainee) return null;
    return getTraineeMonthlyLedger(trainee);
  }, [trainee]);

  const monthOptions = useMemo(() => {
    const baseStart = ledger?.startMonthKey || '2026-09';
    return getDynamicMonthOptions(baseStart, 4);
  }, [ledger?.startMonthKey]);

  const computedEndDueDate = useMemo(() => {
    if (!selectedMonthKeys || selectedMonthKeys.length === 0) return '';
    const labels = selectedMonthKeys.map(formatYearMonthName);
    return getEndOfTargetMonthIso(labels[labels.length - 1], labels);
  }, [selectedMonthKeys]);

  if (!isOpen || !trainee || typeof document === 'undefined') return null;

  const monthlyNet = ledger?.monthlyNet || Math.max(0, (Number(trainee.feeAmount) || 200) - (Number(trainee.discountAmount) || 0));
  const firstMonthAmount = ledger?.firstMonthAmount ?? monthlyNet;
  const startMonthKey = ledger?.startMonthKey;
  const paidSet = new Set(ledger?.paidMonthKeys || []);
  const unpaidKeys = ledger?.unpaidMonthKeys || [];

  const sumKeysAmount = (keys: string[]) =>
    keys.reduce((sum, k) => sum + (k === startMonthKey ? firstMonthAmount : monthlyNet), 0);

  const toggleMonth = (key: string) => {
    const exists = selectedMonthKeys.includes(key);
    const next = exists
      ? selectedMonthKeys.filter((k) => k !== key)
      : [...selectedMonthKeys, key].sort();
    setSelectedMonthKeys(next);
    if (next.length > 0 && monthlyNet > 0) {
      setPaymentAmount(sumKeysAmount(next));
    }
  };

  const selectAllArrears = () => {
    if (unpaidKeys.length === 0) return;
    setSelectedMonthKeys([...unpaidKeys]);
    if (monthlyNet > 0) {
      setPaymentAmount(sumKeysAmount(unpaidKeys));
    }
  };

  const formatDisplayDate = (iso: string) => {
    const parts = iso.split('-');
    if (parts.length !== 3) return iso;
    return `${Number(parts[2])}/${Number(parts[1])}/${parts[0]}`;
  };

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto" dir="rtl">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full my-auto max-h-[90vh] p-6 text-slate-900 dark:text-slate-100 modal-dialog-box animate-in fade-in zoom-in-95 overflow-y-auto custom-scrollbar">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <CreditCard className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">تسجيل سند قبض واستلام دفعة</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 text-xs">
          <div className="bg-slate-50 dark:bg-slate-800/80 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-1.5">
            <p className="text-slate-600 dark:text-slate-400">
              المتدرب: <span className="font-bold text-slate-900 dark:text-slate-100">{trainee.fullName}</span>
            </p>
            <p className="text-slate-600 dark:text-slate-400">
              كود: <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{trainee.code}</span> | القسط الشهري:{' '}
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{monthlyNet} ج.م</span> | المتأخرات المستحقة:{' '}
              <span className="font-mono font-bold text-rose-600 dark:text-rose-400">{ledger?.totalArrears ?? trainee.remainingAmount ?? 0} ج.م</span>
            </p>
            {(ledger?.firstMonthProration?.isProrated || ledger?.stoppedDate) && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {ledger?.firstMonthProration?.isProrated && (
                  <span className="px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-700/50 text-[10px] font-bold">
                    📅 الشهر الأول ({formatYearMonthName(startMonthKey || '')}): {ledger.firstMonthProration.labelAr}
                  </span>
                )}
                {ledger?.stoppedDate && (
                  <span className="px-2 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-700/50 text-[10px] font-bold">
                    ⏸️ متوقف من {ledger.stoppedDate} (آخر شهر محسوب: {ledger.stopCutoffMonthKey ? formatYearMonthName(ledger.stopCutoffMonthKey) : '—'})
                  </span>
                )}
              </div>
            )}
            {unpaidKeys.length > 0 && (
              <div className="pt-1 flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                  شهور غير مسددة ({unpaidKeys.length}): {unpaidKeys.map(formatYearMonthName).join(' + ')}
                </span>
                {unpaidKeys.length > 1 && (
                  <button
                    type="button"
                    onClick={selectAllArrears}
                    className="px-2 py-1 rounded-lg bg-rose-600 text-white font-bold text-[10px] hover:bg-rose-500 transition-colors"
                  >
                    تحديد جميع المتأخرات ({sumKeysAmount(unpaidKeys)} ج.م)
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Multi-Month Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-amber-500" />
                <span>اختر الشهر أو الشهور المسددة *</span>
              </label>
              <span className="text-[10px] text-slate-500">يمكن تحديد أكثر من شهر معاً</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {monthOptions.map((opt) => {
                const isPicked = selectedMonthKeys.includes(opt.key);
                const isAlreadyPaid = paidSet.has(opt.key);
                const isOverdue = unpaidKeys.includes(opt.key);
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => toggleMonth(opt.key)}
                    className={`px-2 py-2 rounded-xl border text-[11px] font-bold transition-all flex items-center justify-between gap-1 ${
                      isPicked
                        ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                        : isAlreadyPaid
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/60'
                        : isOverdue
                        ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700/60'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isAlreadyPaid && !isPicked && <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-500" />}
                    {isPicked && <CheckCircle2 className="w-3 h-3 shrink-0 text-white" />}
                  </button>
                );
              })}
            </div>
            {computedEndDueDate && (
              <div className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-700/50 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
                <span>سيظهر في الإيصال:</span>
                <span>مسدد حتى {formatDisplayDate(computedEndDueDate)}</span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-emerald-600 dark:text-emerald-400 font-bold mb-1">المبلغ المستلم (ج.م) *</label>
            <input
              type="number"
              required
              min={1}
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(Number(e.target.value))}
              className="w-full bg-white dark:bg-slate-800 border-2 border-emerald-500 rounded-xl px-3 py-2 text-emerald-700 dark:text-emerald-300 font-mono font-bold text-base focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">طريقة الاستلام *</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-semibold"
            >
              <option value="cash">نقداً (خزينة المركز)</option>
              <option value="vodafone_cash">فودافون كاش (محفظة المركز)</option>
              <option value="instapay">انستاباي InstaPay</option>
              <option value="bank_transfer">تحويل بنكي</option>
              <option value="visa">فيزا / بطاقة دفع</option>
            </select>

            {paymentMethod === 'vodafone_cash' && (
              <div className="mt-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/30 space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-rose-700 dark:text-rose-300 font-bold">
                  <span>دفع مباشر عبر فودافون كاش</span>
                  <span className="font-mono text-[11px]">{settings?.vodafoneCash || '01001500686'}</span>
                </div>
                <p className="text-[10px] text-slate-600 dark:text-slate-400">
                  كود الدفع: <code className="font-mono font-bold text-amber-600 dark:text-amber-400 dir-ltr inline-block">{getVodafoneCashUssdCode(settings?.vodafoneCash || '01001500686', paymentAmount)}</code>
                </p>
                <button
                  type="button"
                  onClick={() => executeVodafoneCashPayment(settings?.vodafoneCash || '01001500686', paymentAmount)}
                  className="w-full py-1.5 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-1 transition-all shadow-sm"
                >
                  📞 فتح كود الدفع على الهاتف فوراً
                </button>
              </div>
            )}

            {paymentMethod === 'instapay' && (
              <div className="mt-2.5 p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-500/30 space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-indigo-700 dark:text-indigo-300 font-bold">
                  <span>دفع مباشر عبر InstaPay</span>
                  <span className="font-mono text-[11px]">{settings?.instapay || 'm_bkeet@instapay'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => executeInstaPayPayment(settings?.instapay || 'm_bkeet@instapay', paymentAmount, trainee?.fullName)}
                  className="w-full py-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1 transition-all shadow-sm"
                >
                  ⚡ نسخ العنوان وفتح تطبيق InstaPay فوراً
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">ملاحظات السند</label>
            <input
              type="text"
              placeholder="مثال: سداد اشتراك شهري أو متأخرات"
              value={paymentNotes}
              onChange={(e) => setPaymentNotes(e.target.value)}
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-semibold disabled:opacity-50 transition-colors"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSubmitting || selectedMonthKeys.length === 0}
              className={`px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg flex items-center gap-2 transition-all ${(isSubmitting || selectedMonthKeys.length === 0) ? 'opacity-60 cursor-not-allowed' : ''}`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>جاري الحفظ...</span>
                </>
              ) : (
                <span>حفظ السند وطباعة الإيصال</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
