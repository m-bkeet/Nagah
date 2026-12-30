import React, { useState, useRef } from 'react';
import { useCenterProfile } from '../../../core/profile/CenterProfileContext';
import { 
  Award, 
  Printer, 
  Download, 
  Share2, 
  CheckCircle2, 
  X, 
  Sparkles, 
  Calendar, 
  Clock, 
  QrCode, 
  Building2, 
  User, 
  BookOpen, 
  FileText,
  MessageCircle,
  Plus,
  ShieldCheck,
  Search,
  ExternalLink
} from 'lucide-react';
import confetti from 'canvas-confetti';

export interface TrainerAttestation {
  id: string;
  serialNumber: string;
  trainerName: string;
  trainerCode: string;
  attestationType: 'COURSE_EXECUTION' | 'INTENSIVE_LECTURE' | 'WORKSHOP';
  titleArabic: string;
  accreditedHours: number;
  executionDate: string;
  branchName: string;
  labName: string;
  issuerName: string;
  issuerTitle: string;
  verificationUrl: string;
  notes?: string;
  createdAt: string;
}

interface TrainerAttestationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  trainerName?: string;
  trainerCode?: string;
  trainerTitle?: string;
}

export const TrainerAttestationsModal: React.FC<TrainerAttestationsModalProps> = ({
  isOpen,
  onClose,
  trainerName = 'د. محمد رمضان بخيت',
  trainerCode = 'TR-01',
  trainerTitle = 'دكتوراه واستشاري - مراجع خبير كبير تدريب دولي معتمد'
}) => {
  const { profileData } = useCenterProfile();
  const certificateRef = useRef<HTMLDivElement>(null);

  // Default initial attestation history
  const [attestations, setAttestations] = useState<TrainerAttestation[]>([
    {
      id: 'ATT-2026-001',
      serialNumber: 'NGH-TR-8849-2026',
      trainerName: trainerName,
      trainerCode: trainerCode,
      attestationType: 'COURSE_EXECUTION',
      titleArabic: 'دورة البرمجة بلغة بايثون والذكاء الاصطناعي التطبيقي',
      accreditedHours: 36,
      executionDate: '2026-08-15',
      branchName: 'فرع القاهرة الرئيسي',
      labName: 'معمل بدر 1 (الذكي)',
      issuerName: 'د. عماد حامد أبو النيل',
      issuerTitle: 'مدير عام الأكاديمية والتدريب',
      verificationUrl: 'https://nagah.edu/verify/NGH-TR-8849-2026',
      notes: 'تم تنفيذ الدورة بنجاح وفق المعايير الدولية والاعتماد الأكاديمي الشامل.',
      createdAt: '2026-08-16'
    },
    {
      id: 'ATT-2026-002',
      serialNumber: 'NGH-TR-9912-2026',
      trainerName: trainerName,
      trainerCode: trainerCode,
      attestationType: 'INTENSIVE_LECTURE',
      titleArabic: 'محاضرة اليوم الواحد المكثفة: هندسة الأوامر والذكاء الاصطناعي التوليدي',
      accreditedHours: 6,
      executionDate: '2026-08-20',
      branchName: 'فرع النجاح',
      labName: 'قاعة السيمينار الرئيسية',
      issuerName: 'د. عماد حامد أبو النيل',
      issuerTitle: 'مدير عام الأكاديمية والتدريب',
      verificationUrl: 'https://nagah.edu/verify/NGH-TR-9912-2026',
      notes: 'محاضرة حية مكثفة مع تطبيق عملي مباشر.',
      createdAt: '2026-08-21'
    }
  ]);

  const [activeAttestation, setActiveAttestation] = useState<TrainerAttestation>(attestations[0]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // New Form Fields
  const [formType, setFormType] = useState<'COURSE_EXECUTION' | 'INTENSIVE_LECTURE' | 'WORKSHOP'>('COURSE_EXECUTION');
  const [formTitle, setFormTitle] = useState('');
  const [formHours, setFormHours] = useState(24);
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);
  const [formBranch, setFormBranch] = useState('فرع القاهرة الرئيسي');
  const [formLab, setFormLab] = useState('معمل الذكاء الاصطناعي (1)');
  const [formNotes, setFormNotes] = useState('');

  if (!isOpen) return null;

  const handleCreateAttestation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const newSerial = `NGH-TR-${randomNum}-2026`;
    
    const newAttestation: TrainerAttestation = {
      id: `ATT-2026-${attestations.length + 1}`,
      serialNumber: newSerial,
      trainerName,
      trainerCode,
      attestationType: formType,
      titleArabic: formTitle,
      accreditedHours: formHours,
      executionDate: formDate,
      branchName: formBranch,
      labName: formLab,
      issuerName: 'د. عماد حامد أبو النيل',
      issuerTitle: 'مدير عام الأكاديمية والتدريب',
      verificationUrl: `https://nagah.edu/verify/${newSerial}`,
      notes: formNotes || 'إفادة رسمية صادرة معتمدة وموثقة إلكترونياً.',
      createdAt: new Date().toISOString().split('T')[0]
    };

    setAttestations([newAttestation, ...attestations]);
    setActiveAttestation(newAttestation);
    setIsFormOpen(false);
    setFormTitle('');
    setFormNotes('');
    confetti({ particleCount: 80, spread: 80, origin: { y: 0.6 } });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadAsImage = () => {
    // Generate simulated high-res image download or triggers browser print to PDF
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 850;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 12;
      ctx.strokeRect(30, 30, canvas.width - 60, canvas.height - 60);

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 38px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('أكاديمية النجاح الدولية للتدريب واللغات', canvas.width / 2, 110);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px Cairo, sans-serif';
      ctx.fillText('شهادة إفادة رسمية بتنفيذ دورة معتمدة', canvas.width / 2, 180);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '24px Cairo, sans-serif';
      ctx.fillText(`تشهد الإدارة العامة بأن السيد المدرب: ${activeAttestation.trainerName}`, canvas.width / 2, 280);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 28px Cairo, sans-serif';
      ctx.fillText(`قد أتم بنجاح تنفيذ: ${activeAttestation.titleArabic}`, canvas.width / 2, 360);

      ctx.fillStyle = '#ffffff';
      ctx.font = '22px Cairo, sans-serif';
      ctx.fillText(`بعدد ساعات معتمدة: (${activeAttestation.accreditedHours} ساعة) - بتاريخ: ${activeAttestation.executionDate}`, canvas.width / 2, 440);

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(`كود التوثيق الرقمي: ${activeAttestation.serialNumber}`, canvas.width / 2, 540);

      const link = document.createElement('a');
      link.download = `إفادة_${activeAttestation.trainerName}_${activeAttestation.serialNumber}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    }
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(
      `📜 *إفادة وشهادة رسمية بتنفيذ برنامج تدريبي*\n` +
      `الأكاديمية: أكاديمية النجاح للتدريب واللغات\n` +
      `المدرب: ${activeAttestation.trainerName} (${activeAttestation.trainerCode})\n` +
      `عنوان البرنامح/المحاضرة: ${activeAttestation.titleArabic}\n` +
      `الساعات المعتمدة: ${activeAttestation.accreditedHours} ساعة\n` +
      `تاريخ التنفيذ: ${activeAttestation.executionDate}\n` +
      `كود التوثيق الرقمي: ${activeAttestation.serialNumber}\n` +
      `رابط التحقق الإلكتروني: ${activeAttestation.verificationUrl}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const getAttestationTypeName = (type: string) => {
    switch (type) {
      case 'COURSE_EXECUTION': return 'شهادة تنفيذ دورة معتمدة';
      case 'INTENSIVE_LECTURE': return 'إفادة محاضرة اليوم الواحد المكثفة';
      case 'WORKSHOP': return 'إفادة ورشة عمل وتربية عملية';
      default: return 'شهادة إفادة معتمدة';
    }
  };

  const filteredAttestations = attestations.filter(a => 
    a.titleArabic.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.serialNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-[200] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto" dir="rtl">
      
      {/* Print Specific CSS */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-certificate, #printable-certificate * {
            visibility: visible;
          }
          #printable-certificate {
            position: absolute;
            left: 0;
            top: 0;
            width: 100vw;
            height: 100vh;
            margin: 0;
            padding: 20px;
            background: #0f172a !important;
            -webkit-print-color-adjust: exact;
          }
        }
      `}</style>

      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-6xl overflow-hidden shadow-2xl my-auto max-h-[92vh] flex flex-col">
        
        {/* Modal Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-950 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span>نظام إفادات وشهادات تنفيذ الدورات للمدربين</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono">
                  Trainer Attestations
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                إصدار وتوثيق الإفادات الرسمية للمدرب: <span className="text-amber-300 font-semibold">{trainerName}</span> ({trainerCode})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsFormOpen(!isFormOpen)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-900/40 transition-all cursor-pointer active:scale-95"
            >
              <Plus size={16} />
              <span>إصدار إفادة جديدة</span>
            </button>

            <button
              onClick={onClose}
              className="p-2.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Content - Two Columns */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Sidebar History List & Form */}
          <div className="lg:col-span-4 space-y-4">
            
            {/* New Attestation Form Drawer / Card */}
            {isFormOpen && (
              <form onSubmit={handleCreateAttestation} className="bg-slate-950/90 border border-amber-500/40 rounded-2xl p-4 space-y-3 animate-fadeIn shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                    <Sparkles size={14} />
                    <span>نموذج إصدار إفادة معتمدة</span>
                  </span>
                  <button type="button" onClick={() => setIsFormOpen(false)} className="text-slate-500 hover:text-white">
                    <X size={14} />
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">نوع الإفادة / الشهادة</label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as any)}
                    className="w-full p-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs focus:outline-none focus:border-amber-500"
                  >
                    <option value="COURSE_EXECUTION">🎓 شهادة تنفيذ دورة معتمدة</option>
                    <option value="INTENSIVE_LECTURE">⚡ إفادة محاضرة اليوم الواحد المكثفة</option>
                    <option value="WORKSHOP">🛠️ إفادة ورشة عمل وتربية عملية</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">عنوان الدورة / المحاضرة <span className="text-rose-400">*</span></label>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="مثال: دورة تطوير تطبيقات الويب والذكاء الاصطناعي"
                    className="w-full p-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">الساعات المعتمدة</label>
                    <input
                      type="number"
                      value={formHours}
                      onChange={(e) => setFormHours(Number(e.target.value))}
                      className="w-full p-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">تاريخ التنفيذ</label>
                    <input
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      className="w-full p-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">الفرع</label>
                    <input
                      type="text"
                      value={formBranch}
                      onChange={(e) => setFormBranch(e.target.value)}
                      className="w-full p-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">المعمل / القاعة</label>
                    <input
                      type="text"
                      value={formLab}
                      onChange={(e) => setFormLab(e.target.value)}
                      className="w-full p-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">ملاحظات واعتمادات إضافية</label>
                  <textarea
                    rows={2}
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    placeholder="ملاحظات اختيارية تظهر بأسفل الإفادة..."
                    className="w-full p-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs focus:outline-none focus:border-amber-500 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-950/50 cursor-pointer"
                >
                  <CheckCircle2 size={16} />
                  <span>اعتماد وإصدار الإفادة الآن</span>
                </button>
              </form>
            )}

            {/* Attestations History List */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <FileText size={15} className="text-indigo-400" />
                  <span>الإفادات والشهادات الصادرة ({attestations.length})</span>
                </span>
              </div>

              {/* Search */}
              <div className="relative">
                <Search size={14} className="absolute right-3 top-2.5 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث عن إفادة..."
                  className="w-full pr-8 pl-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Items List */}
              <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                {filteredAttestations.map((item) => {
                  const isSelected = activeAttestation.id === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setActiveAttestation(item)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                        isSelected 
                          ? 'bg-amber-500/10 border-amber-500/50 text-white shadow-md' 
                          : 'bg-slate-900/80 border-slate-800 hover:border-slate-700 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/60 border border-amber-500/30 text-amber-300 font-semibold">
                          {item.serialNumber}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">{item.executionDate}</span>
                      </div>

                      <h4 className="text-xs font-bold leading-snug line-clamp-2">
                        {item.titleArabic}
                      </h4>

                      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800/60">
                        <span>{getAttestationTypeName(item.attestationType)}</span>
                        <span className="font-mono text-amber-400 font-bold">{item.accreditedHours} ساعة</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: High-End Luxury Official Certificate Preview Canvas & Actions */}
          <div className="lg:col-span-8 space-y-4">
            
            {/* Quick Actions Bar */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-2 flex-wrap shadow-lg">
              <div className="text-xs font-bold text-slate-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>المعاينة الرسمية المباشرة للإفادة الرقمية</span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
                  title="طباعة مباشرة على ورق A4"
                >
                  <Printer size={15} />
                  <span>طباعة مباشرة 🖨️</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadAsImage}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-500/30 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
                  title="تنزيل الشهادة كصورة عالية الدقة PNG"
                >
                  <Download size={15} />
                  <span>تنزيل صورة عالية الدقة 📥</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-emerald-950/40"
                  title="مشاركة الإفادة عبر الواتساب"
                >
                  <MessageCircle size={15} />
                  <span>واتساب 💬</span>
                </button>
              </div>
            </div>

            {/* Luxury Gold Border Official Certificate Container */}
            <div className="p-2 sm:p-4 bg-slate-950 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden">
              <div 
                id="printable-certificate"
                ref={certificateRef}
                className="relative bg-gradient-to-b from-slate-900 via-[#0f172a] to-slate-950 border-4 border-amber-500/80 rounded-2xl p-6 sm:p-10 text-center space-y-6 shadow-2xl overflow-hidden"
              >
                {/* Background Watermark Pattern */}
                <div className="absolute inset-0 opacity-5 pointer-events-none flex items-center justify-center">
                  <Award className="w-96 h-96 text-amber-400" />
                </div>

                {/* Ornate Gold Corners */}
                <div className="absolute top-2 left-2 w-8 h-8 border-t-2 border-l-2 border-amber-400"></div>
                <div className="absolute top-2 right-2 w-8 h-8 border-t-2 border-r-2 border-amber-400"></div>
                <div className="absolute bottom-2 left-2 w-8 h-8 border-b-2 border-l-2 border-amber-400"></div>
                <div className="absolute bottom-2 right-2 w-8 h-8 border-b-2 border-r-2 border-amber-400"></div>

                {/* Top Header: Academy Title & Logo */}
                <div className="space-y-2 border-b border-amber-500/30 pb-5">
                  <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-amber-500/10 border border-amber-500/40 text-amber-300 text-xs font-bold font-mono">
                    <ShieldCheck size={14} />
                    <span>NAGAH INTERNATIONAL ACADEMY</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-amber-200 tracking-wide">
                    أكاديمية النجاح الدولية للتدريب واللغات
                  </h1>
                  <p className="text-xs text-slate-300 font-semibold">
                    جمهورية مصر العربية - وزارة التربية والتعليم والتعليم الفني - الاعتماد الأكاديمي الدولي
                  </p>
                </div>

                {/* Certificate Title Banner */}
                <div className="py-2 px-6 inline-block bg-gradient-to-r from-amber-500/20 via-amber-500/30 to-amber-500/20 border border-amber-500/60 rounded-2xl shadow-inner">
                  <h2 className="text-xl sm:text-2xl font-black text-amber-300 tracking-wider">
                    📜 {getAttestationTypeName(activeAttestation.attestationType)}
                  </h2>
                </div>

                {/* Certificate Body Paragraph */}
                <div className="space-y-4 max-w-3xl mx-auto text-slate-200 leading-relaxed text-sm sm:text-base">
                  <p className="text-slate-300">
                    تشهد الإدارة العامة للأكاديمية والاعتماد الأكاديمي بأن السيد المحاضر / والمدرب المعتمد:
                  </p>
                  
                  <div className="py-2.5 px-6 bg-slate-900/90 border border-amber-500/50 rounded-2xl inline-block shadow-lg">
                    <span className="text-xl sm:text-2xl font-black text-white">{activeAttestation.trainerName}</span>
                    <span className="text-xs font-mono text-amber-400 font-bold block mt-0.5">الكود المعتمد: ({activeAttestation.trainerCode})</span>
                  </div>

                  <p className="text-slate-300">
                    قد قام بتنفيذ وإنجاز البرنامج التدريبي المعتمد بعنوان:
                  </p>

                  <div className="py-3 px-6 bg-indigo-950/60 border border-indigo-500/40 rounded-2xl">
                    <h3 className="text-lg sm:text-xl font-bold text-cyan-300">{activeAttestation.titleArabic}</h3>
                    <div className="flex items-center justify-center gap-4 mt-2 text-xs text-slate-300 flex-wrap">
                      <span>الساعات المعتمدة: <strong className="text-amber-400 font-mono font-bold text-sm">{activeAttestation.accreditedHours} ساعة</strong></span>
                      <span>تاريخ التنفيذ: <strong className="text-white font-mono">{activeAttestation.executionDate}</strong></span>
                      <span>المقر: <strong className="text-white">{activeAttestation.branchName} ({activeAttestation.labName})</strong></span>
                    </div>
                  </div>

                  {activeAttestation.notes && (
                    <p className="text-xs text-slate-400 italic bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/80 max-w-xl mx-auto">
                      "{activeAttestation.notes}"
                    </p>
                  )}
                </div>

                {/* Certificate Footer: QR Code & Signatures */}
                <div className="pt-6 border-t border-amber-500/30 grid grid-cols-1 sm:grid-cols-3 gap-6 items-center">
                  
                  {/* Left: Verification QR */}
                  <div className="flex flex-col items-center sm:items-start text-right space-y-1">
                    <div className="p-2 bg-white rounded-xl shadow-lg border-2 border-amber-500/80 inline-block">
                      {/* Generates visual SVG QR */}
                      <svg className="w-16 h-16" viewBox="0 0 100 100">
                        <path d="M0,0 h30 v30 h-30 z M40,0 h20 v10 h-20 z M70,0 h30 v30 h-30 z M10,10 h10 v10 h-10 z M80,10 h10 v10 h-10 z M0,40 h10 v20 h-10 z M20,40 h30 v10 h-30 z M60,40 h40 v10 h-40 z M0,70 h30 v30 h-30 z M10,80 h10 v10 h-10 z M40,60 h20 v40 h-20 z M70,70 h20 v10 h-20 z M90,80 h10 v20 h-10 z" fill="#0f172a" />
                      </svg>
                    </div>
                    <span className="text-[10px] font-mono text-amber-400 font-bold">{activeAttestation.serialNumber}</span>
                    <span className="text-[9px] text-slate-400">التوثيق الرقمي والتحقق المباشر</span>
                  </div>

                  {/* Center: Official Seal */}
                  <div className="text-center space-y-1 relative">
                    <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-amber-400 to-amber-600 border-2 border-amber-200 flex items-center justify-center text-slate-950 font-black shadow-lg z-10 relative">
                      <Award size={32} />
                    </div>
                    <span className="text-[11px] font-bold text-amber-300 block">الختم الأكاديمي المعتمد</span>
                    <span className="text-[10px] text-slate-400 font-mono">NAGAH SEAL 2026</span>
                    {profileData.stampUrl && (
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 opacity-40 mix-blend-screen pointer-events-none z-0">
                        <img src={profileData.stampUrl} alt="Stamp" className="w-full h-full object-contain" />
                      </div>
                    )}
                  </div>

                  {/* Right: Signature */}
                  <div className="text-center sm:text-left space-y-1">
                    <span className="text-xs font-bold text-white block">{activeAttestation.issuerName}</span>
                    <span className="text-[11px] text-slate-400 block">{activeAttestation.issuerTitle}</span>
                    <div className="h-8 flex items-center justify-center sm:justify-start">
                      <span className="font-serif italic text-amber-400 font-bold text-sm tracking-widest border-b border-dashed border-amber-500/50 pb-0.5">
                        Emad Nile
                      </span>
                    </div>
                  </div>
                </div>

              </div>
            </div>

          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 shrink-0">
          <span>أكاديمية النجاح - جميع الشهادات معتمدة ومسجلة بالسجل الرقمي العام 2026</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold transition-all cursor-pointer"
          >
            إغلاق
          </button>
        </div>

      </div>
    </div>
  );
};
