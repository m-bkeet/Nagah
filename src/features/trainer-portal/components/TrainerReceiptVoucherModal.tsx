import React from 'react';
import { X, Printer, Download, CheckCircle2, ShieldCheck, FileText, Stamp } from 'lucide-react';
import { useToast } from '../../../core/notifications/ToastContext';
import { useCenterProfile } from '../../../core/profile/CenterProfileContext';

interface TrainerReceiptVoucherModalProps {
  isOpen: boolean;
  onClose: () => void;
  voucher: {
    id: string;
    voucherNumber: string;
    date: string;
    trainerName: string;
    trainerSpecialization: string;
    amount: number;
    deliveredSessions: number;
    calculationFormula: string;
    paymentMethod: string;
    description: string;
    approvedBy: string;
  } | null;
}

export const TrainerReceiptVoucherModal: React.FC<TrainerReceiptVoucherModalProps> = ({
  isOpen,
  onClose,
  voucher
}) => {
  const { showToast } = useToast();
  const { profileData } = useCenterProfile();

  if (!isOpen || !voucher) return null;

  const handlePrint = () => {
    window.print();
    showToast('🖨️ تم إرسال سند الصرف المعتمد لأمر الطباعة الرسمي.', 'success');
  };

  return (
    <div className="fixed inset-0 z-[160] overflow-y-auto bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-in zoom-in-95 text-slate-100">
        
        {/* Modal Controls */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <FileText className="w-4 h-4 text-emerald-400" />
            <span>سند صرف مستحقات محاضر رسمي (Payment Disbursement Voucher)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة السند</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Official Printable Voucher Content */}
        <div id="printable-voucher" className="bg-slate-950 border-2 border-emerald-500/40 rounded-2xl p-6 space-y-6 text-right">
          
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <div className="text-sm font-black text-emerald-400">أكاديمية النجاح للتدريب وتكنولوجيا المعلومات</div>
              <div className="text-[11px] text-slate-400">الإدارة المالية والمحاسبية • المقر الرئيسي</div>
            </div>
            <div className="text-left font-mono">
              <span className="text-[10px] text-slate-400 block">رقم السند:</span>
              <strong className="text-xs text-amber-400 font-bold">{voucher.voucherNumber}</strong>
              <span className="text-[10px] text-slate-400 block mt-0.5">{voucher.date}</span>
            </div>
          </div>

          {/* Body Info */}
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-400 block">يُصرف للسيد المدرب / المحاضر:</span>
              <strong className="text-white text-sm block">{voucher.trainerName}</strong>
              <span className="text-[10px] text-indigo-400 block">{voucher.trainerSpecialization}</span>
            </div>

            <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-400 block">المبلغ المنصرف بالأرقام:</span>
              <strong className="text-emerald-400 text-lg font-black font-mono block">
                {voucher.amount.toLocaleString()} ج.م
              </strong>
              <span className="text-[10px] text-slate-400 block">طريقة التحويل: {voucher.paymentMethod}</span>
            </div>
          </div>

          {/* Details Table */}
          <div className="bg-slate-900/60 rounded-xl border border-slate-800 p-4 space-y-2 text-xs">
            <div className="flex justify-between border-b border-slate-800 pb-1.5 text-slate-400 text-[11px]">
              <span>البيان والشرح:</span>
              <span className="text-white font-medium">{voucher.description}</span>
            </div>
            <div className="flex justify-between border-b border-slate-800 pb-1.5 text-slate-400 text-[11px]">
              <span>نظام الاحتساب المعتمد:</span>
              <span className="text-amber-300 font-bold">{voucher.calculationFormula}</span>
            </div>
            <div className="flex justify-between text-slate-400 text-[11px]">
              <span>عدد الساعات / الحصص المنفذة:</span>
              <span className="text-white font-mono font-bold">{voucher.deliveredSessions} حصة معملية</span>
            </div>
          </div>

          {/* Signatures & Seal */}
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-800 text-center text-xs">
            <div className="space-y-2">
              <span className="text-[10px] text-slate-400 block">المستلم (المدرب):</span>
              <span className="font-bold text-slate-200 block text-[11px]">{voucher.trainerName}</span>
              <span className="text-[9px] text-emerald-400">توقيع رقمي موثق ✓</span>
            </div>

            <div className="space-y-2">
              <span className="text-[10px] text-slate-400 block">الإدارة المالية:</span>
              <span className="font-bold text-slate-200 block text-[11px]">أ. مصطفى الشريف</span>
              <span className="text-[9px] text-emerald-400">تم الاعتماد والتحويل ✓</span>
            </div>

            <div className="space-y-1 flex flex-col items-center justify-center relative">
              <div className="w-12 h-12 rounded-full border-2 border-dashed border-emerald-500/40 flex items-center justify-center text-emerald-400 text-[9px] font-bold rotate-[-12deg] z-10 relative">
                ختم الإدارة
              </div>
              {profileData.stampUrl && (
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 opacity-40 mix-blend-screen pointer-events-none z-0">
                  <img src={profileData.stampUrl} alt="Stamp" className="w-full h-full object-contain" />
                </div>
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
