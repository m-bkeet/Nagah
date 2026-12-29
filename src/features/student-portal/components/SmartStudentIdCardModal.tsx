import React, { useState } from 'react';
import { 
  X, 
  QrCode, 
  Printer, 
  Copy, 
  Check, 
  ShieldCheck, 
  Wifi, 
  Sparkles, 
  Building2, 
  UserCheck, 
  CreditCard,
  ScanLine,
  Share2
} from 'lucide-react';
import { useToast } from '../../../core/notifications/ToastContext';
import { useLanguage } from '../../../core/i18n/LanguageContext';

interface SmartStudentIdCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: {
    studentCode: string;
    nameArabic: string;
    avatarUrl: string;
    level: number;
    courseNameArabic: string;
    groupNameArabic: string;
    branchNameArabic?: string;
  };
}

export const SmartStudentIdCardModal: React.FC<SmartStudentIdCardModalProps> = ({
  isOpen,
  onClose,
  student
}) => {
  const { showToast, celebrate } = useToast();
  const { dir, isRTL } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [isScanningSimulated, setIsScanningSimulated] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(student.studentCode);
    setCopied(true);
    showToast('📋 تم نسخ الكود الأكاديمي للطالب بنجاح!', 'success');
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSimulateKioskScan = () => {
    setIsScanningSimulated(true);
    setScanResult(null);
    setTimeout(() => {
      setIsScanningSimulated(false);
      setScanResult('APPROVED');
      celebrate('✅ تم التحقق السريع من الهوية وتسجيل الدخول لمعمل الحاسب بنجاح! 🚀');
    }, 1400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto" dir={dir}>
      <div className="bg-[#0f172a] border border-slate-700/80 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-[#131c31]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">بطاقة الهوية الرقمية الذكية (Smart ID)</h3>
              <p className="text-xs text-slate-400">المرور الذكي والدخول للبوابات والمعامل والاختبارات</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Smart Card Canvas */}
        <div className="p-6 space-y-6">
          
          <div 
            id="smart-student-id-canvas"
            className="relative rounded-2xl bg-gradient-to-br from-[#1a233a] via-[#101827] to-[#0b0f19] border-2 border-amber-400/40 p-6 shadow-[0_15px_40px_rgba(0,0,0,0.6)] overflow-hidden text-slate-100 select-none"
          >
            {/* Background Hologram watermark effect */}
            <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full bg-indigo-500/10 blur-2xl pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 w-44 h-44 rounded-full bg-amber-500/10 blur-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px] opacity-10 pointer-events-none" />

            {/* Top Brand Banner */}
            <div className="flex items-center justify-between border-b border-slate-700/60 pb-3.5 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-amber-500 to-indigo-600 flex items-center justify-center font-black text-xs text-slate-950 shadow-md">
                  N
                </div>
                <div>
                  <div className="text-xs font-black text-amber-300 tracking-wider">مؤسسة النجاح للتدريب واللغات</div>
                  <div className="text-[10px] text-slate-400 font-mono">NAGAH SMART TRAINEE CARD</div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-500/40">
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                <span>عضوية نشطة معتمدة</span>
              </div>
            </div>

            {/* Card Body */}
            <div className="grid grid-cols-3 gap-4 items-center">
              {/* Photo & Level */}
              <div className="col-span-1 flex flex-col items-center text-center">
                <div className="relative">
                  <img
                    src={student.avatarUrl}
                    alt={student.nameArabic}
                    className="w-20 h-20 rounded-2xl object-cover border-2 border-amber-400/80 shadow-xl bg-slate-900"
                  />
                  <div className="absolute -bottom-2 -right-1 bg-indigo-600 text-white text-[9px] font-black px-2 py-0.5 rounded-md border border-indigo-400 shadow">
                    Lvl {student.level}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1 text-[11px] font-mono text-amber-300 font-bold bg-slate-900/80 px-2 py-0.5 rounded-md border border-slate-700">
                  <Wifi className="w-3 h-3 text-emerald-400 rotate-90" />
                  <span>NFC 13.56M</span>
                </div>
              </div>

              {/* Trainee Details */}
              <div className="col-span-2 space-y-2">
                <div>
                  <span className="text-[10px] text-slate-400 block">اسم المتدرب / Trainee Name</span>
                  <h4 className="text-sm sm:text-base font-black text-white">{student.nameArabic}</h4>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block">الرقم الأكاديمي</span>
                    <span className="font-mono font-black text-amber-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800 inline-block">
                      {student.studentCode}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">المقر / الفرع</span>
                    <span className="font-bold text-slate-200 text-[11px] truncate block">
                      {student.branchNameArabic || 'فرع النجاح الرئيسي'}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 block">المسار الأكاديمي المقيد به</span>
                  <span className="text-xs font-bold text-indigo-300 line-clamp-1">
                    {student.courseNameArabic}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom QR & Barcode Section */}
            <div className="mt-5 pt-4 border-t border-slate-700/60 flex items-center justify-between bg-slate-950/40 p-3 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 bg-white p-1 rounded-xl shadow-md flex items-center justify-center">
                  <QrCode className="w-12 h-12 text-slate-950" />
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-300">رمز المرور السريع الذكي</div>
                  <div className="text-[9px] text-slate-400">امسح عند مدخل الفرع أو المعمل</div>
                  <div className="text-[10px] font-mono text-amber-400 font-bold mt-0.5">AUTH#{student.studentCode}-NAGAH</div>
                </div>
              </div>

              {/* Barcode Mock Visual */}
              <div className="text-left font-mono">
                <div className="flex gap-[2px] items-end h-7">
                  {[4, 8, 2, 6, 8, 3, 5, 8, 2, 7, 4, 8, 3, 6, 2, 7, 8, 4].map((h, i) => (
                    <div 
                      key={i} 
                      className={`w-[2px] bg-slate-300 rounded-xs`} 
                      style={{ height: `${h * 3.5}px` }} 
                    />
                  ))}
                </div>
                <div className="text-[9px] text-slate-400 text-center tracking-widest mt-0.5">
                  *{student.studentCode}*
                </div>
              </div>
            </div>

          </div>

          {/* Test Scan Simulator */}
          <div className="bg-[#131c31] border border-slate-800 p-4 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ScanLine className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-white">اختبار ماسح البوابة والمعامل الذكية:</span>
              </div>

              <button
                onClick={handleSimulateKioskScan}
                disabled={isScanningSimulated}
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isScanningSimulated ? 'جاري المسح...' : 'تجربة المسح السريع الآن'}</span>
              </button>
            </div>

            {scanResult === 'APPROVED' && (
              <div className="p-3 bg-emerald-950/80 border border-emerald-500/50 rounded-xl text-xs text-emerald-200 flex items-center gap-2 animate-in fade-in">
                <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>تم قبول الهوية: مرحباً بك {student.nameArabic} في معمل الحاسب 07! تم تسجيل الحضور تلقائياً.</span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
            <button
              onClick={() => window.print()}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow transition-colors"
            >
              <Printer className="w-4 h-4 text-amber-400" />
              <span>طباعة البطاقة</span>
            </button>

            <button
              onClick={handleCopyCode}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-indigo-400" />}
              <span>{copied ? 'تم النسخ' : 'نسخ الكود'}</span>
            </button>

            <button
              onClick={() => {
                showToast('📤 تم تجهيز رابط التحقق من الهوية للمشاركة!', 'info');
              }}
              className="col-span-2 sm:col-span-1 px-3 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shadow transition-all"
            >
              <Share2 className="w-4 h-4" />
              <span>مشاركة البطاقة</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
