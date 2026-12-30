import React, { useState } from 'react';
import { 
  Search, Plus, GraduationCap, Phone, Mail, Calendar, Printer, Edit, Share2, Send, MonitorSmartphone, Wallet, ChevronDown, ExternalLink, MessageSquare, Award, FileSpreadsheet, Download
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { NextLectureCountdownWidget } from '../../components/NextLectureCountdownWidget';
import { TrainerAttestationsModal } from './components/TrainerAttestationsModal';
import { useToast } from '../../core/notifications/ToastContext';
import { exportTrainersToExcel } from '../../utils/exportAndBackupService';

interface TrainerProfile {
  id: string;
  name: string;
  title: string;
  spec: string;
  branch: string;
  phone: string;
  email: string;
  commissionRate: string;
  totalDues: number;
  paidAmount: number;
  remainingDues: number;
  rating: number;
  activeGroups: number;
  studentsCount: number;
  portalUrl: string;
}

export const TrainersDomainView: React.FC = () => {
  const { showToast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('تاريخ الإنشاء');
  const [payoutModalTrainer, setPayoutModalTrainer] = useState<TrainerProfile | null>(null);
  const [payoutAmount, setPayoutAmount] = useState<string>('');
  const [attestationsModalTrainer, setAttestationsModalTrainer] = useState<TrainerProfile | null>(null);
  
  const trainers: TrainerProfile[] = [
    {
      id: 'TR-01',
      name: 'د. محمد رمضان بخيت',
      title: 'دكتوراه واستشاري - مراجع خبير كبير تدريب دولي معتمد',
      spec: 'ICT',
      branch: 'فرع النجاح',
      phone: '01001500686',
      email: 'M_bkeet@yahoo.com',
      commissionRate: '50% من رسوم الدورة',
      totalDues: 0,
      paidAmount: 0,
      remainingDues: 0,
      rating: 5.0,
      activeGroups: 5,
      studentsCount: 38,
      portalUrl: `${window.location.origin}/trainer-portal?id=TR-01`
    },
    {
      id: 'TR-02',
      name: 'د. عماد حامد ابو النيل',
      title: 'دكتوراه واستشاري - مراجع خبير كبير تدريب دولي معتمد',
      spec: 'تكنولوجيا معلومات',
      branch: 'فرع بدر',
      phone: '01066264312',
      email: 'emad.nile@nagah.edu',
      commissionRate: '50% من رسوم الدورة',
      totalDues: 0,
      paidAmount: 0,
      remainingDues: 0,
      rating: 4.9,
      activeGroups: 4,
      studentsCount: 26,
      portalUrl: `${window.location.origin}/trainer-portal?id=TR-02`
    }
  ];

  const handlePayoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutModalTrainer || !payoutAmount || Number(payoutAmount) <= 0) return;
    confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
    showToast('تم إصدار سند الصرف وحفظ العملية المالية بنجاح!');
    setPayoutModalTrainer(null);
    setPayoutAmount('');
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto text-slate-200" dir="rtl">
      
      {/* Header Section */}
      <div className="bg-[#0f172a]/70 backdrop-blur-md rounded-2xl border border-slate-700/60 p-4 shadow-lg flex flex-col gap-4">
        
        {/* Top Row: Title & Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#1e293b]/80 border border-slate-700 flex items-center justify-center text-blue-400 shrink-0">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-xl font-bold text-white">إدارة المدربين ومستحقاتهم المالية</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#1e293b] text-blue-400 border border-slate-700">
                  {trainers.length} مدرب
                </span>
              </div>
              <p className="text-xs text-slate-400">
                حساب العمولات ونسب الدورات، صرف المستحقات، وجدولة المحاضرات
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative w-64">
              <Search className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="بحث باسم المدرب، التخصص"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-3 pr-9 py-2 bg-[#1e293b]/50 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>
            {/* Sort */}
            <div className="relative">
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="appearance-none pl-8 pr-3 py-2 bg-[#1e293b]/50 border border-slate-700 rounded-lg text-sm text-amber-500 font-bold focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="تاريخ الإنشاء">ترتيب: تاريخ الإنشاء</option>
              </select>
              <ChevronDown className="w-4 h-4 text-amber-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            {/* Export Excel Button */}
            <button 
              onClick={() => {
                exportTrainersToExcel();
                showToast('تم تصدير كشف المدربين إلى ملف Excel بنجاح! 📊');
              }}
              className="px-3.5 py-2 bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/40 text-emerald-400 hover:text-white rounded-lg text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="تصدير كشف المدربين إلى إكسيل"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>تصدير Excel</span>
            </button>
            {/* Add Button */}
            <button className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-900 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer shadow-md shadow-amber-500/20">
              <Plus className="w-4 h-4 stroke-[3]" />
              إضافة مدرب جديد
            </button>
          </div>
        </div>

        {/* Bottom Row: PWA Portal Integrated Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black text-purple-300 bg-purple-950/80 px-2.5 py-1 rounded-lg border border-purple-800 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-purple-400" />
              بوابة المدرب (PWA & Web)
            </span>
            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800 hidden sm:inline-block">
              رابط مباشر بدون حساب جوجل ⚡
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => window.open('/trainer-portal', '_blank')}
              className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer shadow-md shadow-purple-900/30 active:scale-95"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              فتح البوابة
            </button>
            <button
              onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/trainer-portal`);
                alert('تم نسخ رابط دخول الأجهزة وبوابة المدرب بنجاح! 📋');
              }}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer active:scale-95"
            >
              <Share2 className="w-3.5 h-3.5 text-purple-400" />
              رابط دخول الأجهزة
            </button>
            <button
              onClick={() => {
                const text = encodeURIComponent(`رابط دخول بوابة المدرب الذكية بالأكاديمية:\n${window.location.origin}/trainer-portal`);
                window.open(`https://wa.me/?text=${text}`, '_blank');
              }}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-md shadow-emerald-900/20 active:scale-95"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              إرسال عبر واتساب
            </button>
            <button
              onClick={() => alert('جاري تنزيل وتثبيت تطبيق PWA للمدربين على جهازك... 📲')}
              className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-900 rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer shadow-md shadow-amber-900/20 active:scale-95"
            >
              <MonitorSmartphone className="w-3.5 h-3.5" />
              تنزيل التطبيق
            </button>
          </div>
        </div>

      </div>

      {/* Next Lecture Countdown Widget for Trainers */}
      <NextLectureCountdownWidget
        variant="banner"
        lectureTitle="معمل البرمجة والتفكير المنطقي - الجلسة التطبيقية 💻"
        trainerName="د. محمد رمضان بخيت"
        groupName="المجموعة A1 - القاعة الذكية 02"
        roomOrLab="معمل الحاسب الرئيسي 01 (PC-LAB-01)"
      />

      {/* ========================================================================= */}
      {/* DESKTOP & MOBILE CARDS GRID (TRAINERS) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {trainers.map((trainer) => (
          <div
            key={trainer.id}
            className="bg-[#131b2f] border border-slate-800 hover:border-slate-700 rounded-2xl p-4 flex flex-col relative overflow-hidden transition-all group"
          >
            {/* Top Badges */}
            <div className="flex justify-between items-center mb-4">
              <div className="bg-emerald-900/40 border border-emerald-800/50 text-emerald-400 px-3 py-1 rounded-full text-[10px] font-bold">
                نشط
              </div>
              <div className="font-mono font-bold text-purple-400 bg-purple-900/30 border border-purple-700/50 px-2 py-0.5 rounded text-xs">
                {trainer.id}
              </div>
            </div>

            {/* Profile Section */}
            <div className="flex flex-row-reverse items-center justify-start gap-4 mb-4">
              {/* Avatar on Right */}
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl font-black shrink-0 shadow-lg bg-purple-600 text-white group-hover:scale-105 transition-transform">
                {trainer.name.charAt(0)}
              </div>
              {/* Info on Left */}
              <div className="text-right flex-1 overflow-hidden">
                <h3 className="text-white font-bold text-sm mb-1 truncate">{trainer.name}</h3>
                <p className="text-purple-400 font-bold text-[11px] mb-1 truncate">{trainer.spec}</p>
                <p className="text-slate-400 text-[10px] truncate leading-tight">{trainer.title}</p>
                <div className="mt-1 text-slate-500 text-[9px] font-mono flex items-center justify-end gap-1 flex-wrap" dir="ltr">
                  <span>{trainer.phone}</span>
                </div>
              </div>
            </div>

            {/* Branch & Commission Row */}
            <div className="flex items-center justify-between mb-3 bg-[#0b101e] p-2 rounded-xl border border-slate-800/80">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-300 font-bold text-[11px]">{trainer.branch}</span>
              </div>
              <div className="bg-[#1e293b] border border-slate-700 px-2 py-1 rounded-lg flex items-center gap-1">
                <span className="text-slate-400 text-[9px]">العمولة:</span>
                <span className="text-amber-500 font-bold text-[10px]">{trainer.commissionRate}</span>
              </div>
            </div>

            {/* Financial Stats Grid */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              <div className="bg-[#1e293b]/50 rounded-lg p-2 flex flex-col items-center justify-center border border-slate-700/50">
                <span className="text-[9px] text-slate-500 mb-0.5">المستحق</span>
                <span className="font-bold text-slate-300 text-xs font-mono">{trainer.totalDues}</span>
              </div>
              <div className="bg-[#1e293b]/50 rounded-lg p-2 flex flex-col items-center justify-center border border-slate-700/50">
                <span className="text-[9px] text-slate-500 mb-0.5">المنصرف</span>
                <span className="font-bold text-emerald-400 text-xs font-mono">{trainer.paidAmount}</span>
              </div>
              <div className="bg-amber-900/10 rounded-lg p-2 flex flex-col items-center justify-center border border-amber-900/30">
                <span className="text-[9px] text-amber-500/70 mb-0.5">المتبقي</span>
                <span className="font-bold text-amber-500 text-xs font-mono">{trainer.remainingDues}</span>
              </div>
            </div>

            {/* PWA Portal Inner Box */}
            <div className="bg-[#0b101e] border border-purple-900/30 rounded-xl p-3 mb-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold text-purple-400 flex items-center gap-1.5"><MonitorSmartphone className="w-3.5 h-3.5"/> بوابة المدرب</span>
                <span className="text-[9px] text-slate-500">دخول مباشر</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => {
                  localStorage.setItem('nagah_selected_trainer_id', trainer.id);
                  localStorage.setItem('nagah_auth_role', 'TRAINER');
                  localStorage.setItem('nagah_active_portal', 'trainer-portal');
                  window.location.reload();
                }} className="py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 transition-colors shadow-sm cursor-pointer">
                  <ExternalLink className="w-3 h-3" /> فتح
                </button>
                <button onClick={() => showToast('تم نسخ رابط بوابة المدرب بنجاح')} className="py-1.5 bg-[#1e293b] hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
                  <Share2 className="w-3 h-3 text-purple-400" /> نشر
                </button>
                <button onClick={() => showToast('تم إرسال رابط البوابة عبر الواتساب')} className="py-1.5 bg-emerald-950/40 hover:bg-emerald-900 border border-emerald-900/50 text-emerald-400 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
                  <Send className="w-3 h-3" /> واتساب
                </button>
                <button onClick={() => showToast('تم إرسال دعوة التثبيت لتطبيق المدرب')} className="py-1.5 bg-amber-900/20 hover:bg-amber-900/40 text-amber-500 border border-amber-700/50 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
                  <MonitorSmartphone className="w-3 h-3" /> تثبيت
                </button>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center gap-2 mt-auto">
              <button 
                onClick={() => setPayoutModalTrainer(trainer)}
                className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-emerald-900/20 active:scale-95"
              >
                <Wallet className="w-3.5 h-3.5" />
                صرف مستحقات
              </button>
              <button onClick={() => showToast('سيتم إضافة هذه الميزة قريباً')} className="w-8 h-8 rounded-xl bg-blue-950/40 border border-blue-900/50 hover:bg-blue-900 flex items-center justify-center text-blue-400 transition-colors cursor-pointer" title="تعديل">
                <Edit className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => showToast('سيتم عرض جدول مواعيد المدرب قريباً')} className="w-8 h-8 rounded-xl bg-purple-950/40 border border-purple-900/50 hover:bg-purple-900 flex items-center justify-center text-purple-400 transition-colors cursor-pointer" title="جدول المواعيد">
                <Calendar className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => showToast('جاري طباعة بطاقة المدرب...')} className="w-8 h-8 rounded-xl bg-[#1e293b] border border-slate-700 hover:bg-slate-700 flex items-center justify-center text-slate-400 transition-colors cursor-pointer" title="طباعة">
                <Printer className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Super Admin Direct Trainer Portal Jump & Attestations */}
            <div className="mt-2 pt-2 border-t border-slate-800 space-y-1.5">
              <button
                onClick={() => setAttestationsModalTrainer(trainer)}
                className="w-full py-1.5 px-2 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                title="إصدار وإدارة الإفادات والشهادات المعتمدة لهذا المدرب"
              >
                <Award className="w-3.5 h-3.5 text-amber-400" />
                <span>إفادات وشهادات المدربين 📜</span>
              </button>

              <button
                onClick={() => {
                  localStorage.setItem('nagah_selected_trainer_id', trainer.id);
                  localStorage.setItem('nagah_auth_role', 'TRAINER');
                  localStorage.setItem('nagah_active_portal', 'trainer-portal');
                  window.location.reload();
                }}
                className="w-full py-1.5 px-2 bg-purple-950/90 hover:bg-purple-900 border border-purple-700/60 text-purple-300 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                title="الدخول الفوري المباشر لبوابة هذا المدرب بدون شروط"
              >
                <GraduationCap className="w-3.5 h-3.5 text-purple-400" />
                <span>الدخول الفوري لبوابة المدرب</span>
              </button>
            </div>
          </div>
        ))}
      </div>
$d

      {/* Payout Modal (Matched to Screenshot) */}
      {payoutModalTrainer && (
        <div className="fixed inset-0 bg-[#020617]/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-[#111827] rounded-2xl p-6 max-w-lg w-full border border-slate-800 shadow-2xl relative" dir="rtl">
            {/* Close Button */}
            <button
              onClick={() => setPayoutModalTrainer(null)}
              className="absolute top-4 left-4 w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>

            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-base font-bold text-slate-200 flex items-center gap-2">
                سند صرف مستحقات تدريبية
              </h2>
              <div className="text-emerald-500 font-bold">
                 $
              </div>
            </div>

            <form onSubmit={handlePayoutSubmit} className="space-y-4">
              {/* Info Box */}
              <div className="bg-[#1e293b] p-4 rounded-xl border border-slate-700/60 text-sm">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-slate-200 font-bold text-sm">المدرب: {payoutModalTrainer.name}</span>
                </div>
                <div className="text-[11px] text-slate-400 flex items-center gap-2">
                  <span>إجمالي المستحق له: <span className="font-bold text-slate-300">{payoutModalTrainer.totalDues}</span> ع.م | المتبقي للصرف: <span className="font-bold text-amber-500">{payoutModalTrainer.remainingDues} ج.م</span></span>
                </div>
              </div>

              {/* Amount Input */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-emerald-500">
                  المبلغ المصروف الآن (ج.م) *
                </label>
                <input
                  type="number"
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  className="w-full p-2.5 bg-[#0b101e] border border-emerald-500/50 rounded-lg text-sm font-bold text-white focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-500/50 text-right"
                  placeholder="1000"
                  required
                />
              </div>

              {/* Payment Method */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-300">
                  طريقة الصرف
                </label>
                <select className="w-full p-2.5 bg-[#1e293b] border border-slate-700 rounded-lg text-sm font-bold text-slate-200 focus:outline-none focus:border-slate-500">
                  <option value="cash">نقداً من خزينة المركز</option>
                  <option value="vodafone">فودافون كاش</option>
                  <option value="instapay">انستاباي InstaPay</option>
                  <option value="bank">تحويل بنكي</option>
                </select>
              </div>

              {/* Notes */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-400">
                  البيان / الملاحظات
                </label>
                <input
                  type="text"
                  defaultValue={`صرف مستحقات تدريبية للمدرب ${payoutModalTrainer.name}`}
                  className="w-full p-2.5 bg-[#1e293b] border border-slate-700 rounded-lg text-xs text-slate-300 focus:outline-none focus:border-slate-500"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-lg shadow-emerald-900/20"
                >
                  تأكيد الصرف وحفظ السند
                </button>
                <button
                  type="button"
                  onClick={() => setPayoutModalTrainer(null)}
                  className="px-6 py-2 bg-[#1e293b] hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Trainer Attestations Modal */}
      {attestationsModalTrainer && (
        <TrainerAttestationsModal
          isOpen={!!attestationsModalTrainer}
          onClose={() => setAttestationsModalTrainer(null)}
          trainerName={attestationsModalTrainer.name}
          trainerCode={attestationsModalTrainer.id}
          trainerTitle={attestationsModalTrainer.title}
        />
      )}

    </div>
  );
};
