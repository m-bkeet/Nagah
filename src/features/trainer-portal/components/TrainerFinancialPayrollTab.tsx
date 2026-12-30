import React, { useState } from 'react';
import { 
  DollarSign, 
  CreditCard, 
  FileText, 
  Printer, 
  TrendingUp, 
  CheckCircle2, 
  Clock, 
  Calendar, 
  AlertCircle, 
  ShieldCheck,
  Building2,
  Sparkles
} from 'lucide-react';
import { TrainerReceiptVoucherModal } from './TrainerReceiptVoucherModal';
import { useToast } from '../../../core/notifications/ToastContext';

interface TrainerFinancialPayrollTabProps {
  trainerName: string;
  trainerSpecialization: string;
}

interface DisbursementVoucherRecord {
  id: string;
  voucherNumber: string;
  date: string;
  amount: number;
  paymentMethod: string;
  deliveredSessions: number;
  calculationFormula: string;
  description: string;
  approvedBy: string;
}

export const TrainerFinancialPayrollTab: React.FC<TrainerFinancialPayrollTabProps> = ({
  trainerName,
  trainerSpecialization
}) => {
  const { showToast, celebrate } = useToast();

  const [selectedVoucherForModal, setSelectedVoucherForModal] = useState<DisbursementVoucherRecord | null>(null);
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);

  // Financial summary metrics
  const financialSummary = {
    modelName: 'بالحصة المعملية + نسبة إضافية للأداء (Hybrid Rate)',
    sessionRate: 350, // EGP per 2hr session
    totalDeliveredSessions: 24,
    grossEarnings: 8400,
    bonuses: 600, // For full attendance & Kahoot engagement
    deductions: 0,
    advancePayments: 2000,
    netPayableTotal: 7000,
    totalDisbursed: 5000,
    remainingBalance: 2000
  };

  // Vouchers History
  const [vouchers, setVouchers] = useState<DisbursementVoucherRecord[]>([
    {
      id: 'v-1',
      voucherNumber: 'VOUCH-2026-08-01',
      date: '2026-08-25',
      amount: 3000,
      paymentMethod: 'تحويل بنكي (CIB)',
      deliveredSessions: 10,
      calculationFormula: '10 حصص معملية × 300 ج.م',
      description: 'دفعة مستحقات دورة بايثون والذكاء الاصطناعي - النصف الأول من شهر أغسطس',
      approvedBy: 'أ. مصطفى الشريف (المدير المالي)'
    },
    {
      id: 'v-2',
      voucherNumber: 'VOUCH-2026-08-02',
      date: '2026-08-10',
      amount: 2000,
      paymentMethod: 'فودافون كاش (Vodafone Cash)',
      deliveredSessions: 6,
      calculationFormula: 'سلفة معتمدة تخصم من الرصيد الدوري',
      description: 'صرف سلفة مستحقات بناءً على طلب المحاضر المعتمد',
      approvedBy: 'د. نجاح (المشرف العام)'
    }
  ]);

  const handleOpenVoucher = (voucher: DisbursementVoucherRecord) => {
    setSelectedVoucherForModal(voucher);
    setIsVoucherModalOpen(true);
  };

  return (
    <div className="space-y-6">
      
      {/* Header & Financial Status Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-400" />
            <span>المركز المالي ومستحقات المحاضر (Trainer Financial & Payroll)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            كشف حساب مالي شفاف، تفصيل نظام الاحتساب، وسجل سندات الصرف المعتمدة
          </p>
        </div>

        <div className="flex items-center gap-2 bg-emerald-950/60 border border-emerald-800/80 px-4 py-2 rounded-2xl">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span className="text-xs text-emerald-300 font-bold">
            نظام الاحتساب المعتمد: {financialSummary.modelName}
          </span>
        </div>
      </div>

      {/* Financial Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        
        {/* Total Earned */}
        <div className="p-5 bg-slate-900/90 border border-slate-800 rounded-3xl space-y-1 shadow-md">
          <span className="text-[11px] text-slate-400 font-bold block">إجمالي المستحقات المكتسبة</span>
          <div className="text-xl sm:text-2xl font-black text-emerald-400 font-mono">
            {financialSummary.grossEarnings.toLocaleString()} <span className="text-xs font-sans">ج.م</span>
          </div>
          <span className="text-[10px] text-slate-500 block font-mono">{financialSummary.totalDeliveredSessions} حصة منفذة</span>
        </div>

        {/* Bonuses & Rewards */}
        <div className="p-5 bg-slate-900/90 border border-slate-800 rounded-3xl space-y-1 shadow-md">
          <span className="text-[11px] text-slate-400 font-bold block">مكافآت التميز ونقاط الأداء</span>
          <div className="text-xl sm:text-2xl font-black text-amber-400 font-mono">
            +{financialSummary.bonuses.toLocaleString()} <span className="text-xs font-sans">ج.م</span>
          </div>
          <span className="text-[10px] text-amber-500/80 block">حافز الالتزام وتقييم الطلاب</span>
        </div>

        {/* Disbursed Amount */}
        <div className="p-5 bg-slate-900/90 border border-slate-800 rounded-3xl space-y-1 shadow-md">
          <span className="text-[11px] text-slate-400 font-bold block">إجمالي المبالغ المنصرفة</span>
          <div className="text-xl sm:text-2xl font-black text-indigo-400 font-mono">
            {financialSummary.totalDisbursed.toLocaleString()} <span className="text-xs font-sans">ج.م</span>
          </div>
          <span className="text-[10px] text-indigo-400/80 block">2 دفعات محولة بنجاح</span>
        </div>

        {/* Remaining Balance */}
        <div className="p-5 bg-gradient-to-br from-emerald-950/80 to-slate-900 border-2 border-emerald-500/40 rounded-3xl space-y-1 shadow-xl">
          <span className="text-[11px] text-emerald-300 font-bold block">الرصيد المتبقي للصرف</span>
          <div className="text-xl sm:text-2xl font-black text-emerald-300 font-mono">
            {financialSummary.remainingBalance.toLocaleString()} <span className="text-xs font-sans">ج.م</span>
          </div>
          <span className="text-[10px] text-emerald-400 block font-bold">جاهز للتسوية الدورية 🟢</span>
        </div>

      </div>

      {/* Disbursements Ledger Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-400" />
            <h4 className="text-sm font-black text-white">سجل سندات الصرف والتحويلات المعتمدة (Disbursement Ledger)</h4>
          </div>
          <span className="text-xs text-slate-400">إجمالي السندات: {vouchers.length}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px] font-bold">
                <th className="pb-3 pr-2">رقم السند</th>
                <th className="pb-3">تاريخ الصرف</th>
                <th className="pb-3 text-center">المبلغ المنصرف</th>
                <th className="pb-3">طريقة التحويل</th>
                <th className="pb-3">البيان والشرح</th>
                <th className="pb-3 text-left pl-2">إجراءات السند</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {vouchers.map(vouch => (
                <tr key={vouch.id} className="hover:bg-slate-800/40 transition-colors">
                  
                  {/* Number */}
                  <td className="py-3.5 pr-2 font-mono font-bold text-amber-300">
                    {vouch.voucherNumber}
                  </td>

                  {/* Date */}
                  <td className="py-3.5 text-slate-300 font-mono text-[11px]">
                    {vouch.date}
                  </td>

                  {/* Amount */}
                  <td className="py-3.5 text-center font-mono font-black text-emerald-400 text-sm">
                    {vouch.amount.toLocaleString()} ج.م
                  </td>

                  {/* Method */}
                  <td className="py-3.5 text-slate-300">
                    <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-[10px] font-bold">
                      {vouch.paymentMethod}
                    </span>
                  </td>

                  {/* Description */}
                  <td className="py-3.5 text-slate-300 text-[11px] max-w-xs truncate">
                    {vouch.description}
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 text-left pl-2">
                    <button
                      onClick={() => handleOpenVoucher(vouch)}
                      className="px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/30 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-all ml-auto"
                    >
                      <Printer className="w-3.5 h-3.5 text-indigo-400" />
                      <span>معاينة وطباعة السند</span>
                    </button>
                  </td>

                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Voucher Print Modal */}
      {selectedVoucherForModal && (
        <TrainerReceiptVoucherModal
          isOpen={isVoucherModalOpen}
          onClose={() => setIsVoucherModalOpen(false)}
          voucher={{
            ...selectedVoucherForModal,
            trainerName,
            trainerSpecialization
          }}
        />
      )}

    </div>
  );
};
