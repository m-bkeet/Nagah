import React, { useState } from 'react';
import { 
  CreditCard, 
  DollarSign, 
  Receipt, 
  Printer, 
  Download, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  ShieldCheck, 
  Eye, 
  Sparkles,
  Building2,
  X,
  FileCheck2,
  QrCode
} from 'lucide-react';
import { MOCK_FINANCIAL_STATEMENT, MOCK_OFFICIAL_RECEIPTS } from '../data/mockStudentPortalData';
import { OfficialPaymentReceipt } from '../types/studentPortalTypes';
import { useToast } from '../../../core/notifications/ToastContext';
import { useCenterProfile } from '../../../core/profile/CenterProfileContext';

interface FinancialLedgerSectionProps {
  studentName: string;
  studentCode: string;
}

export const FinancialLedgerSection: React.FC<FinancialLedgerSectionProps> = ({
  studentName,
  studentCode
}) => {
  const { showToast } = useToast();
  const { profileData } = useCenterProfile();
  const [selectedReceipt, setSelectedReceipt] = useState<OfficialPaymentReceipt | null>(null);
  const data = MOCK_FINANCIAL_STATEMENT;

  const handlePrintReceipt = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    showToast('📥 تم تجهيز وتحميل إيصال القبض المالي المعتمد (PDF)!', 'success');
  };

  return (
    <div className="space-y-6">
      
      {/* Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-bold block">إجمالي رسوم الدورات</span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-2xl font-black font-mono text-white">{data.totalCoursesFeeEgp}</span>
              <span className="text-xs text-slate-400">ج.م</span>
            </div>
            {data.grantedDiscountsEgp > 0 && (
              <span className="text-[10px] text-amber-400 font-bold block mt-0.5">
                (خصم تميز: -{data.grantedDiscountsEgp} ج.م)
              </span>
            )}
          </div>
          <div className="p-3 rounded-2xl bg-indigo-950/60 border border-indigo-500/30 text-indigo-400">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-bold block">إجمالي المسدد حتى الآن</span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-2xl font-black font-mono text-emerald-400">{data.totalPaidEgp}</span>
              <span className="text-xs text-slate-400">ج.م</span>
            </div>
            <span className="text-[10px] text-emerald-400 font-bold block mt-0.5">
              نسبة السداد: {Math.round((data.totalPaidEgp / data.netTotalEgp) * 100)}%
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-950/60 border border-emerald-500/30 text-emerald-400">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-bold block">المتبقي للسداد</span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className={`text-2xl font-black font-mono ${data.remainingBalanceEgp > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                {data.remainingBalanceEgp}
              </span>
              <span className="text-xs text-slate-400">ج.م</span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              {data.remainingBalanceEgp === 0 ? 'خالص السداد بالكامل' : 'قسط أخير مستحق'}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-amber-950/60 border border-amber-500/30 text-amber-400">
            <CreditCard className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-bold block">موعد القسط القادم</span>
            <span className="text-sm font-black text-indigo-300 mt-1 block">{data.nextInstallmentDueDateArabic}</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">بقيمة: 800 ج.م</span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-900 border border-slate-700 text-slate-300">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Container: Installments Schedule & Receipts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Installment Plan Schedule (Col 2) */}
        <div className="lg:col-span-2 bg-[#0f172a] border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-amber-400" />
                <span>جدول الأقساط والدفعات المالية</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">تفاصيل خطة السداد وتواريخ الاستحقاق الرسمية</p>
            </div>

            <div className="text-xs text-slate-400 bg-slate-900 px-3 py-1 rounded-xl border border-slate-800">
              الخزينة المعتمدة
            </div>
          </div>

          <div className="space-y-3">
            {data.installments.map((inst) => (
              <div 
                key={inst.id}
                className="p-4 bg-[#131c31] border border-slate-800 hover:border-slate-700 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-slate-800 text-amber-400 text-xs font-mono font-bold flex items-center justify-center border border-slate-700">
                      {inst.installmentNumber}
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold text-white">{inst.titleArabic}</h4>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-slate-400 pr-8">
                    <span>تاريخ الاستحقاق: <strong className="text-slate-200">{inst.dueDateArabic}</strong></span>
                    {inst.paidAt && (
                      <>
                        <span>•</span>
                        <span className="text-emerald-400">تم السداد: {inst.paidAt} ({inst.paymentMethod})</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/80">
                  <div className="text-left sm:text-right">
                    <span className="text-base font-black font-mono text-white">{inst.amountEgp} ج.م</span>
                  </div>

                  <div>
                    {inst.status === 'PAID' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1 rounded-xl bg-emerald-950/80 text-emerald-300 border border-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>تم السداد</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1 rounded-xl bg-amber-950/80 text-amber-300 border border-amber-700">
                        <Clock className="w-3.5 h-3.5" />
                        <span>مستحق السداد</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Digital Official Receipts (Col 1) */}
        <div className="bg-[#0f172a] border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-400" />
              <span>إيصالات وسندات القبض الرقمية</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">سندات معتمدة ومختومة إلكترونياً</p>
          </div>

          <div className="space-y-3">
            {MOCK_OFFICIAL_RECEIPTS.map((rcp) => (
              <div 
                key={rcp.receiptNumber}
                className="p-4 bg-[#131c31] border border-slate-800 hover:border-emerald-500/40 rounded-2xl space-y-3 transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-amber-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                    {rcp.receiptNumber}
                  </span>
                  <span className="text-xs font-black font-mono text-emerald-400">
                    {rcp.amountPaidEgp} ج.م
                  </span>
                </div>

                <div className="text-xs text-slate-300 space-y-0.5">
                  <div className="font-bold text-white">{rcp.courseNameArabic}</div>
                  <div className="text-[11px] text-slate-400">{rcp.dateArabic} — {rcp.paymentMethodArabic}</div>
                </div>

                <button
                  onClick={() => setSelectedReceipt(rcp)}
                  className="w-full py-2 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>عرض السند والختم الرقمي</span>
                </button>
              </div>
            ))}
          </div>

          <div className="p-3 bg-slate-900/60 rounded-2xl border border-slate-800 text-[11px] text-slate-400 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>جميع السندات المالية الصادرة من نظام النجاح موثقة برقم قيد مالي وختم مشفر.</span>
          </div>
        </div>

      </div>

      {/* Official Receipt Modal / Voucher */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
          <div className="bg-[#0f172a] border border-slate-700 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden animate-in zoom-in-95" dir="rtl">
            
            {/* Modal Top Controls */}
            <div className="px-6 py-3.5 border-b border-slate-800 flex items-center justify-between bg-[#131c31]">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-emerald-400" />
                <span className="text-sm font-bold text-white">سند قبض مالي رسمي معتمد</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrintReceipt}
                  className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة</span>
                </button>
                <button
                  onClick={handleDownloadPdf}
                  className="p-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تحميل PDF</span>
                </button>
                <button
                  onClick={() => setSelectedReceipt(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Voucher Paper */}
            <div className="p-6 space-y-5 bg-[#0b101c]" id="printable-receipt-voucher">
              
              {/* Header */}
              <div className="flex items-center justify-between border-b-2 border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-indigo-600 flex items-center justify-center font-black text-sm text-slate-950 shadow-md">
                    N
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white">مؤسسة النجاح للتدريب والاستشارات</h3>
                    <p className="text-[10px] text-slate-400 font-mono">NAGAH TRAINING & CONSULTING ACADEMY</p>
                  </div>
                </div>

                <div className="text-left font-mono">
                  <div className="text-xs font-bold text-amber-400">رقم السند: {selectedReceipt.receiptNumber}</div>
                  <div className="text-[10px] text-slate-400">التاريخ: {selectedReceipt.dateArabic}</div>
                </div>
              </div>

              {/* Receipt Details Table */}
              <div className="bg-[#131c31] border border-slate-800 rounded-2xl p-4 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3 border-b border-slate-800 pb-2">
                  <div>
                    <span className="text-slate-400 text-[10px] block">وصلنا من المتدرب:</span>
                    <strong className="text-white text-sm">{selectedReceipt.studentNameArabic}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">الرقم الأكاديمي:</span>
                    <strong className="font-mono text-amber-400">{selectedReceipt.studentCode}</strong>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 border-b border-slate-800 pb-2">
                  <div>
                    <span className="text-slate-400 text-[10px] block">نظير سداد رسوم دورة:</span>
                    <strong className="text-indigo-300">{selectedReceipt.courseNameArabic}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">طريقة السداد:</span>
                    <strong className="text-slate-200">{selectedReceipt.paymentMethodArabic}</strong>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="bg-emerald-950/40 border border-emerald-500/40 p-2.5 rounded-xl">
                    <span className="text-emerald-400 text-[10px] font-bold block">المبلغ المقبوض:</span>
                    <span className="text-lg font-black font-mono text-emerald-300">{selectedReceipt.amountPaidEgp} ج.م</span>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl">
                    <span className="text-slate-400 text-[10px] font-bold block">الرصيد المتبقي:</span>
                    <span className="text-lg font-black font-mono text-amber-400">{selectedReceipt.remainingBalanceEgp} ج.م</span>
                  </div>
                </div>
              </div>

              {/* Bottom Official Seals & QR */}
              <div className="flex items-center justify-between border-t border-slate-800 pt-4 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 bg-white p-1 rounded-xl shadow flex items-center justify-center">
                    <QrCode className="w-14 h-14 text-slate-950" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-[10px] font-bold text-slate-300">الختم الرقمي المشفر</div>
                    <div className="text-[9px] font-mono text-slate-400">{selectedReceipt.digitalSealHash}</div>
                    <div className="text-[9px] text-emerald-400 font-bold">● معتمد ومسجل بالدفاتر المالية</div>
                  </div>
                </div>

                <div className="text-left space-y-1 relative">
                  <div className="text-[10px] text-slate-400">أمين الخزينة المعتمد:</div>
                  <div className="text-xs font-bold text-white">{selectedReceipt.treasuryOfficerArabic}</div>
                  <div className="text-[9px] text-amber-400 font-serif italic">Nagah Official Treasury Seal</div>
                  {profileData.stampUrl && (
                    <div className="absolute -top-4 left-4 opacity-50 pointer-events-none mix-blend-screen w-16 h-16">
                      <img src={profileData.stampUrl} alt="Stamp" className="w-full h-full object-contain" />
                    </div>
                  )}
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
};
