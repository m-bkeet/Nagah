import React, { useState } from 'react';
import { 
  Award, 
  QrCode, 
  Printer, 
  Download, 
  Share2, 
  ShieldCheck, 
  CheckCircle2, 
  ExternalLink, 
  Sparkles, 
  Building2, 
  Copy, 
  Check, 
  Eye, 
  X,
  FileCheck
} from 'lucide-react';
import { VerifiedCertificateItem } from '../types/studentPortalTypes';
import { MOCK_VERIFIED_CERTIFICATES } from '../data/mockStudentPortalData';
import { useToast } from '../../../core/notifications/ToastContext';

interface CertificatesRepoSectionProps {
  studentName: string;
  studentCode: string;
}

export const CertificatesRepoSection: React.FC<CertificatesRepoSectionProps> = ({
  studentName,
  studentCode
}) => {
  const { showToast } = useToast();
  const [certificates, setCertificates] = useState<VerifiedCertificateItem[]>(MOCK_VERIFIED_CERTIFICATES);
  const [selectedCert, setSelectedCert] = useState<VerifiedCertificateItem | null>(null);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyVerifyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    showToast('🔗 تم نسخ رابط التحقق العام للشهادة بنجاح!', 'success');
    setTimeout(() => setCopied(false), 2500);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    showToast('📥 جاري تجهيز وتنزيل الشهادة المعتمدة بدقة عالية (HD PDF)!', 'success');
  };

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            <span>مستودع الشهادات الرقمية المعتمدة ونظام التحقق الموثق</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            شهادات إتمام معتمدة وموثقة برمز QR Code مشفر ورابط تحقق رسمي للجهات وأصحاب الأعمال
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs bg-slate-900 text-slate-300 px-3 py-1.5 rounded-xl border border-slate-800">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>الشهادات المكتسبة: <strong className="text-emerald-400 font-mono">{certificates.length}</strong></span>
        </div>
      </div>

      {/* Certificates Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {certificates.map((cert) => (
          <div 
            key={cert.id}
            className="bg-[#0f172a] border border-slate-800 hover:border-amber-500/40 rounded-3xl p-6 shadow-xl space-y-4 transition-all"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-[10px] font-mono font-bold text-amber-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                {cert.certificateCode}
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span>معتمدة وموثقة دولياً</span>
              </span>
            </div>

            <div>
              <h4 className="text-base font-black text-white">{cert.courseNameArabic}</h4>
              <p className="text-xs text-slate-400 mt-1">{cert.trackArabic}</p>
            </div>

            <div className="grid grid-cols-3 gap-2 bg-[#131c31] p-3 rounded-2xl border border-slate-800 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 block">الساعات المعتمدة</span>
                <strong className="text-white font-mono">{cert.hoursCount} ساعة</strong>
              </div>
              <div className="border-x border-slate-800 px-2">
                <span className="text-[10px] text-slate-400 block">التقدير العام</span>
                <strong className="text-amber-400 font-bold">{cert.gradeArabic}</strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">تاريخ الإصدار</span>
                <strong className="text-slate-200 text-[11px] block truncate">{cert.issueDateArabic}</strong>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setSelectedCert(cert)}
                className="py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>عرض وطباعة الشهادة</span>
              </button>

              <button
                onClick={() => {
                  setSelectedCert(cert);
                  setIsVerifyModalOpen(true);
                }}
                className="py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-indigo-400" />
                <span>رابط التحقق العام</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* High-Resolution Certificate Modal */}
      {selectedCert && !isVerifyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
          <div className="bg-[#0f172a] border border-slate-700 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95" dir="rtl">
            
            {/* Top Toolbar */}
            <div className="px-6 py-3 border-b border-slate-800 flex items-center justify-between bg-[#131c31]">
              <div className="flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-amber-400" />
                <span className="text-sm font-bold text-white">معاينة الشهادة الرسمية المعتمدة</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrint}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-amber-400" />
                  <span>طباعة الشهادة</span>
                </button>
                <button
                  onClick={handleDownloadPdf}
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow"
                >
                  <Download className="w-4 h-4" />
                  <span>تحميل PDF</span>
                </button>
                <button
                  onClick={() => setSelectedCert(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* High-Res Certificate Canvas */}
            <div className="p-6 bg-[#070b14]">
              <div 
                id="printable-certificate-canvas"
                className="relative rounded-2xl bg-gradient-to-br from-[#131a29] via-[#0d1320] to-[#070b14] border-4 border-amber-400/60 p-8 shadow-2xl text-center space-y-5 text-slate-100 overflow-hidden"
              >
                {/* Golden corner flourishes */}
                <div className="absolute top-2 left-2 w-8 h-8 border-t-2 border-l-2 border-amber-400 pointer-events-none" />
                <div className="absolute top-2 right-2 w-8 h-8 border-t-2 border-r-2 border-amber-400 pointer-events-none" />
                <div className="absolute bottom-2 left-2 w-8 h-8 border-b-2 border-l-2 border-amber-400 pointer-events-none" />
                <div className="absolute bottom-2 right-2 w-8 h-8 border-b-2 border-r-2 border-amber-400 pointer-events-none" />

                <div className="space-y-1">
                  <div className="text-xs font-black text-amber-300 tracking-widest uppercase">
                    مؤسسة النجاح للتدريب والاستشارات وتطوير المهارات
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono tracking-wider">
                    NAGAH CERTIFICATE OF COMPLETION & MASTERY
                  </div>
                </div>

                <div className="py-2">
                  <h2 className="text-2xl sm:text-3xl font-black text-white font-serif tracking-tight">
                    شهادة إتمام واجتياز دورة تدريبية
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">تشهد إدارة المركز بأن المتدرب /</p>
                  <h3 className="text-xl sm:text-2xl font-black text-amber-400 font-sans mt-1">
                    {selectedCert.studentNameArabic}
                  </h3>
                  <p className="text-xs text-slate-300 mt-2 max-w-lg mx-auto leading-relaxed">
                    قد أتم بنجاح متطلبات الدورة التدريبية المتخصصة في:
                  </p>
                  <h4 className="text-base sm:text-lg font-bold text-indigo-300 mt-1">
                    {selectedCert.courseNameArabic}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    بواقع <strong className="text-white font-mono">{selectedCert.hoursCount}</strong> ساعة تدريبية معتمدة وتقدير عام <strong className="text-amber-400">{selectedCert.gradeArabic}</strong>.
                  </p>
                </div>

                {/* Footer Signatures & QR */}
                <div className="pt-6 border-t border-slate-800 grid grid-cols-3 items-end text-xs">
                  <div className="text-right space-y-1">
                    <div className="text-[10px] text-slate-400">مدرب المسار الأكاديمي:</div>
                    <div className="font-bold text-white text-xs">{selectedCert.trainerNameArabic}</div>
                    <div className="text-[9px] text-slate-500 font-serif italic">Verified Instructor Signature</div>
                  </div>

                  <div className="flex flex-col items-center">
                    <div className="w-14 h-14 bg-white p-1 rounded-xl shadow flex items-center justify-center">
                      <QrCode className="w-12 h-12 text-slate-950" />
                    </div>
                    <span className="text-[9px] font-mono text-amber-400 mt-1">{selectedCert.certificateCode}</span>
                  </div>

                  <div className="text-left space-y-1">
                    <div className="text-[10px] text-slate-400">المدير العام والاعتماد:</div>
                    <div className="font-bold text-white text-xs">أ.د / رئيس مجلس الإدارة</div>
                    <div className="text-[9px] text-amber-400 font-serif italic">Official Academy Seal</div>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </div>
      )}

      {/* Public QR Verification Engine Modal */}
      {isVerifyModalOpen && selectedCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
          <div className="bg-[#0f172a] border border-slate-700 rounded-3xl w-full max-w-lg shadow-2xl p-6 space-y-5 animate-in zoom-in-95" dir="rtl">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">محرك التحقق العام من الشهادات (Public Verification)</h3>
              </div>
              <button
                onClick={() => setIsVerifyModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-[#131c31] border border-emerald-500/30 p-5 rounded-2xl space-y-4 text-center">
              <div className="w-24 h-24 mx-auto bg-white p-2 rounded-2xl shadow-xl flex items-center justify-center">
                <QrCode className="w-20 h-20 text-slate-950" />
              </div>

              <div>
                <span className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700 mb-1">
                  ✓ شهادة أصلية موثقة بسجلات النجاح
                </span>
                <h4 className="text-sm font-bold text-white">{selectedCert.courseNameArabic}</h4>
                <p className="text-xs text-slate-400 mt-0.5">الصادرة لـ: {selectedCert.studentNameArabic}</p>
              </div>

              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-right text-xs space-y-1 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-400">كود التحقق:</span>
                  <span className="text-amber-400 font-bold">{selectedCert.certificateCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">تاريخ الإصدار:</span>
                  <span className="text-slate-200">{selectedCert.issueDateArabic}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">البصمة الرقمية:</span>
                  <span className="text-emerald-400 text-[10px] truncate max-w-[200px]">{selectedCert.digitalHash}</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => handleCopyVerifyUrl(selectedCert.verificationUrl)}
                  className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow flex items-center justify-center gap-2 cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'تم نسخ الرابط العام!' : 'نسخ رابط التحقق المباشر للمشاركة'}</span>
                </button>
              </div>
            </div>

            <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 text-xs text-slate-400 flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>يمكن لأصحاب العمل والجامعات مسح هذا الرمز للتحقق الفوري من صحة الشهادة وسجل المتدرب دون الحاجة لتسجيل دخول.</span>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
