import React, { useState } from 'react';
import { 
  BookOpen, 
  Users, 
  MessageSquare, 
  Download, 
  ExternalLink, 
  Search, 
  MapPin, 
  Clock, 
  Percent, 
  Phone, 
  GraduationCap, 
  CheckCircle2,
  FileSpreadsheet,
  Edit3,
  ArrowRightLeft,
  X,
  Share2,
  Link,
  MessageCircle,
  AlertCircle
} from 'lucide-react';
import { useToast } from '../../../core/notifications/ToastContext';

interface GroupData {
  id: string;
  name: string;
  code: string;
  courseTitle: string;
  branch: string;
  room: string;
  schedule: string;
  syllabusProgress: number; // e.g. 75%
  totalStudents: number;
  activeStudents: number;
  whatsappLink?: string;
  groupNotes?: string;
}

interface StudentRosterItem {
  id: string;
  code: string;
  name: string;
  avatarUrl: string;
  phone: string;
  guardianPhone: string;
  guardianRelation: string;
  attendanceRate: number;
  assignmentsScore: number;
  overallStatus: 'EXCELLENT' | 'GOOD' | 'AT_RISK';
}

interface TransferRecord {
  id: string;
  studentName: string;
  fromGroup: string;
  toGroup: string;
  reason: string;
  transferredAt: string;
}

export const TrainerGroupsRostersTab: React.FC = () => {
  const { showToast, celebrate, info } = useToast();

  const [selectedGroupId, setSelectedGroupId] = useState('GRP-101');
  const [searchTerm, setSearchTerm] = useState('');

  const [groups, setGroups] = useState<GroupData[]>([
    {
      id: 'GRP-101',
      name: 'مجموعة النخبة بايثون (A)',
      code: 'G-PY-101',
      courseTitle: 'البرمجة بلغة بايثون والذكاء الاصطناعي',
      branch: 'فرع القاهرة الرئيسي',
      room: 'معمل بدر 1 (الذكي)',
      schedule: 'السبت والإثنين (10:00 ص - 12:00 م)',
      syllabusProgress: 70,
      totalStudents: 18,
      activeStudents: 18,
      whatsappLink: 'https://chat.whatsapp.com/GPY101GroupLink',
      groupNotes: 'تنبيه: تحضير مشروعات بايثون والأجهزة الذكية قبل الموعد بـ 10 دقائق.'
    },
    {
      id: 'GRP-102',
      name: 'مجموعة الويب وتطبيقات React (B)',
      code: 'G-WEB-202',
      courseTitle: 'تطوير تطبيقات الويب Full-Stack',
      branch: 'فرع القاهرة الرئيسي',
      room: 'معمل البرمجيات (2)',
      schedule: 'الأحد والأربعاء (04:00 م - 06:00 م)',
      syllabusProgress: 45,
      totalStudents: 15,
      activeStudents: 14,
      whatsappLink: 'https://chat.whatsapp.com/GWEB202GroupLink',
      groupNotes: 'التطبيق العملي هذا الأسبوع على مكتبات Tailwind و React.'
    },
    {
      id: 'GRP-103',
      name: 'معمل الصوتيات والمصطلحات التقنية (C)',
      code: 'G-ENG-303',
      courseTitle: 'اللغة الإنجليزية والمصطلحات التقنية للبرمجة',
      branch: 'فرع الإسكندرية',
      room: 'معمل اللغات الذكي',
      schedule: 'الخميس (02:00 م - 05:00 م)',
      syllabusProgress: 90,
      totalStudents: 12,
      activeStudents: 12,
      whatsappLink: 'https://chat.whatsapp.com/GENG303GroupLink',
      groupNotes: 'تسليم تسجيلات النطق الصوتي عبر المنصة التفاعلية.'
    }
  ]);

  const [roster, setRoster] = useState<StudentRosterItem[]>([
    {
      id: 'st-1',
      code: 'ST-201',
      name: 'أحمد محمود العطار',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      phone: '201012345678',
      guardianPhone: '201098765432',
      guardianRelation: 'الأب (م. محمود العطار)',
      attendanceRate: 95,
      assignmentsScore: 98,
      overallStatus: 'EXCELLENT'
    },
    {
      id: 'st-2',
      code: 'ST-202',
      name: 'مرام محمد رمضان بخيت',
      avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
      phone: '201122334455',
      guardianPhone: '201155667788',
      guardianRelation: 'الأب (أ. محمد رمضان)',
      attendanceRate: 100,
      assignmentsScore: 94,
      overallStatus: 'EXCELLENT'
    },
    {
      id: 'st-3',
      code: 'ST-203',
      name: 'رفيف محمد رمضان بخيت',
      avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
      phone: '201233445566',
      guardianPhone: '201155667788',
      guardianRelation: 'الأب (أ. محمد رمضان)',
      attendanceRate: 100,
      assignmentsScore: 100,
      overallStatus: 'EXCELLENT'
    },
    {
      id: 'st-4',
      code: 'ST-204',
      name: 'لين محمد رمضان بخيت',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      phone: '201044556677',
      guardianPhone: '201155667788',
      guardianRelation: 'الأب (أ. محمد رمضان)',
      attendanceRate: 80,
      assignmentsScore: 82,
      overallStatus: 'GOOD'
    },
    {
      id: 'st-5',
      code: 'ST-205',
      name: 'نيروز محمد صلاح',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      phone: '201277889900',
      guardianPhone: '201011223344',
      guardianRelation: 'الأم (د. منى)',
      attendanceRate: 90,
      assignmentsScore: 88,
      overallStatus: 'GOOD'
    },
    {
      id: 'st-6',
      code: 'ST-206',
      name: 'ياسين أحمد حسين',
      avatarUrl: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80',
      phone: '201588990011',
      guardianPhone: '201299887766',
      guardianRelation: 'الأب (أ. أحمد حسين)',
      attendanceRate: 65,
      assignmentsScore: 60,
      overallStatus: 'AT_RISK'
    }
  ]);

  // Non-sovereign edit state
  const [isEditGroupModalOpen, setIsEditGroupModalOpen] = useState(false);
  const [editRoom, setEditRoom] = useState('');
  const [editWhatsapp, setEditWhatsapp] = useState('');
  const [editNotes, setEditNotes] = useState('');

  // Transfer Student state
  const [transferModalStudent, setTransferModalStudent] = useState<StudentRosterItem | null>(null);
  const [targetGroupId, setTargetGroupId] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const [transferHistory, setTransferHistory] = useState<TransferRecord[]>([]);

  const activeGroup = groups.find(g => g.id === selectedGroupId) || groups[0];

  const handleOpenEditModal = () => {
    setEditRoom(activeGroup.room);
    setEditWhatsapp(activeGroup.whatsappLink || '');
    setEditNotes(activeGroup.groupNotes || '');
    setIsEditGroupModalOpen(true);
  };

  const handleSaveGroupEdits = (e: React.FormEvent) => {
    e.preventDefault();
    setGroups(prev => prev.map(g => g.id === activeGroup.id ? {
      ...g,
      room: editRoom,
      whatsappLink: editWhatsapp,
      groupNotes: editNotes
    } : g));
    setIsEditGroupModalOpen(false);
    celebrate('🎉 تم تحديث البيانات غير السيادية للمجموعة بنجاح (القاعة، رابط الواتساب، الملاحظات)');
  };

  const handleConfirmTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferModalStudent || !targetGroupId) return;

    const targetGroup = groups.find(g => g.id === targetGroupId);
    if (!targetGroup) return;

    // Remove from active roster
    setRoster(prev => prev.filter(s => s.id !== transferModalStudent.id));

    // Update students count
    setGroups(prev => prev.map(g => {
      if (g.id === activeGroup.id) return { ...g, totalStudents: Math.max(0, g.totalStudents - 1) };
      if (g.id === targetGroupId) return { ...g, totalStudents: g.totalStudents + 1 };
      return g;
    }));

    // Record history
    const record: TransferRecord = {
      id: `TRF-${Date.now()}`,
      studentName: transferModalStudent.name,
      fromGroup: activeGroup.name,
      toGroup: targetGroup.name,
      reason: transferReason || 'طلب نقل وملاءمة مواعيد',
      transferredAt: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
    };
    setTransferHistory([record, ...transferHistory]);

    setTransferModalStudent(null);
    setTransferReason('');
    celebrate(`🚀 تم نقل الطالب (${transferModalStudent.name}) إلى (${targetGroup.name}) بنجاح!`);
  };

  const handleExportExcel = () => {
    const headers = 'الكود,اسم المتدرب,هاتف المتدرب,هاتف ولي الأمر,صلة القرابة,نسبة الحضور,درجة الواجبات,التقييم العام\n';
    const rows = roster.map(s => 
      `"${s.code}","${s.name}","${s.phone}","${s.guardianPhone}","${s.guardianRelation}","${s.attendanceRate}%","${s.assignmentsScore}%","${s.overallStatus}"`
    ).join('\n');

    const blob = new Blob(['\uFEFF' + headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `كشف_طلاب_${activeGroup.code}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    celebrate('📊 تم تصدير كشف الطلاب وسجلات الدرجات بتنسيق Excel / CSV بنجاح!');
  };

  const handleOpenWhatsApp = (phone: string, name: string, isGuardian: boolean) => {
    const text = isGuardian
      ? encodeURIComponent(`السلام عليكم ورحمة الله، تحياتنا من أكاديمية النجاح. نود طمأنة سيادتكم على المستوى المتميز للمتدرب (${name}) في مجموعة (${activeGroup.courseTitle}).`)
      : encodeURIComponent(`أهلاً بك يا بطل (${name})! نذكرك بمراجعة تكليفات معمل (${activeGroup.courseTitle}) على منصتك الذكية.`);
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank');
    info(`📱 فتح محادثة الواتساب مع ${isGuardian ? 'ولي الأمر' : 'المتدرب'}`);
  };

  const filteredRoster = roster.filter(s => 
    s.name.includes(searchTerm) || s.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Active Groups Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-400" />
            <span>المجموعات والدورات التدريبية المعتمدة للمدرب</span>
          </h3>
          <span className="text-xs text-slate-400">إجمالي المجموعات: {groups.length}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {groups.map(grp => {
            const isSelected = selectedGroupId === grp.id;
            return (
              <div
                key={grp.id}
                onClick={() => setSelectedGroupId(grp.id)}
                className={`p-5 rounded-3xl border transition-all cursor-pointer space-y-4 ${
                  isSelected
                    ? 'bg-slate-900 border-indigo-500 shadow-xl ring-2 ring-indigo-500/30'
                    : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900/90'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-lg bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 font-mono text-[10px] font-bold">
                    {grp.code}
                  </span>
                  <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    <span>{grp.totalStudents} متدرب</span>
                  </span>
                </div>

                <div>
                  <h4 className="text-sm font-black text-white">{grp.name}</h4>
                  <p className="text-xs text-indigo-300 mt-0.5">{grp.courseTitle}</p>
                </div>

                <div className="text-[11px] text-slate-400 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-500" />
                    <span>{grp.room} • {grp.branch}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    <span>{grp.schedule}</span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-1.5 pt-1 border-t border-slate-800">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">نسبة إنجاز المنهج:</span>
                    <strong className="text-emerald-400 font-mono">{grp.syllabusProgress}%</strong>
                  </div>
                  <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 rounded-full transition-all duration-500"
                      style={{ width: `${grp.syllabusProgress}%` }}
                    />
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Group Roster Header & Search & Actions */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-5 shadow-xl">
        
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded bg-indigo-950 text-indigo-400 border border-indigo-800 font-mono text-xs font-bold">
                {activeGroup.code}
              </span>
              <h4 className="text-base font-black text-white">{activeGroup.name}</h4>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                {activeGroup.room}
              </span>
            </div>
            
            {activeGroup.groupNotes && (
              <p className="text-xs text-amber-300/90 flex items-center gap-1.5 bg-amber-950/30 p-2 rounded-xl border border-amber-500/20 max-w-2xl">
                <AlertCircle size={14} className="shrink-0 text-amber-400" />
                <span>ملاحظات المعمل: {activeGroup.groupNotes}</span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {activeGroup.whatsappLink && (
              <a
                href={activeGroup.whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
              >
                <MessageCircle size={15} className="text-emerald-400" />
                <span>رابط جروب الواتساب المباشر 💬</span>
              </a>
            )}

            <button
              onClick={handleOpenEditModal}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Edit3 size={15} />
              <span>تعديل البيانات غير السيادية ✏️</span>
            </button>

            <button
              onClick={handleExportExcel}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-md shadow-indigo-600/20"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>تصدير Excel 📥</span>
            </button>
          </div>
        </div>

        {/* Transfer History Bar if exists */}
        {transferHistory.length > 0 && (
          <div className="bg-indigo-950/40 border border-indigo-500/30 rounded-2xl p-3 text-xs space-y-1">
            <span className="font-bold text-indigo-300 flex items-center gap-1.5">
              <ArrowRightLeft size={14} />
              <span>سجل نقل وتبديل الطلاب الأخير ({transferHistory.length}):</span>
            </span>
            <div className="flex items-center gap-3 overflow-x-auto text-[11px] text-slate-300 pt-1">
              {transferHistory.map(rec => (
                <span key={rec.id} className="bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800 shrink-0">
                  تم نقل <strong>{rec.studentName}</strong> من ({rec.fromGroup}) ⬅️ إلى ({rec.toGroup}) - {rec.reason}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ابحث باسم المتدرب أو الكود أو ولي الأمر..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Roster Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px] font-bold">
                <th className="pb-3 pr-2">المتدرب</th>
                <th className="pb-3">ولي الأمر</th>
                <th className="pb-3 text-center">نسبة الحضور</th>
                <th className="pb-3 text-center">درجة التكليفات</th>
                <th className="pb-3 text-center">الحالة الأكاديمية</th>
                <th className="pb-3 text-left pl-2">إجراءات المراسلة والنقل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredRoster.map(st => (
                <tr key={st.id} className="hover:bg-slate-800/40 transition-colors">
                  
                  {/* Student */}
                  <td className="py-3.5 pr-2">
                    <div className="flex items-center gap-3">
                      <img
                        src={st.avatarUrl}
                        alt={st.name}
                        className="w-9 h-9 rounded-xl object-cover border border-slate-700"
                      />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] font-bold text-indigo-400 bg-indigo-950 px-1.5 py-0.5 rounded">
                            {st.code}
                          </span>
                          <strong className="text-white text-xs">{st.name}</strong>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">{st.phone}</span>
                      </div>
                    </div>
                  </td>

                  {/* Guardian */}
                  <td className="py-3.5 text-slate-300">
                    <div className="text-xs font-medium">{st.guardianRelation}</div>
                    <span className="text-[10px] text-slate-500 font-mono">{st.guardianPhone}</span>
                  </td>

                  {/* Attendance */}
                  <td className="py-3.5 text-center font-mono font-bold">
                    <span className={`px-2 py-0.5 rounded-md ${
                      st.attendanceRate >= 90 ? 'text-emerald-400 bg-emerald-500/10' :
                      st.attendanceRate >= 75 ? 'text-amber-400 bg-amber-500/10' :
                      'text-rose-400 bg-rose-500/10'
                    }`}>
                      {st.attendanceRate}%
                    </span>
                  </td>

                  {/* Assignments */}
                  <td className="py-3.5 text-center font-mono font-bold">
                    <span className="text-indigo-300">{st.assignmentsScore}%</span>
                  </td>

                  {/* Status */}
                  <td className="py-3.5 text-center">
                    <span className={`px-2.5 py-1 rounded-xl text-[10px] font-bold border ${
                      st.overallStatus === 'EXCELLENT' ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' :
                      st.overallStatus === 'GOOD' ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30' :
                      'bg-rose-500/10 text-rose-300 border-rose-500/30 animate-pulse'
                    }`}>
                      {st.overallStatus === 'EXCELLENT' ? '⭐ متميز جداً' :
                       st.overallStatus === 'GOOD' ? '👍 جيد ومستقر' :
                       '⚠️ مهدد بالحرمان'}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 text-left pl-2">
                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      <button
                        onClick={() => handleOpenWhatsApp(st.phone, st.name, false)}
                        className="px-2.5 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/30 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all"
                        title="مراسلة المتدرب واتساب"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                        <span>المتدرب</span>
                      </button>

                      <button
                        onClick={() => handleOpenWhatsApp(st.guardianPhone, st.name, true)}
                        className="px-2.5 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/30 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all"
                        title="مراسلة ولي الأمر واتساب"
                      >
                        <Phone className="w-3.5 h-3.5 text-indigo-400" />
                        <span>ولي الأمر</span>
                      </button>

                      <button
                        onClick={() => {
                          setTransferModalStudent(st);
                          setTargetGroupId(groups.find(g => g.id !== activeGroup.id)?.id || '');
                        }}
                        className="px-2.5 py-1.5 bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 border border-amber-500/30 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all"
                        title="نقل الطالب إلى مجموعة أخرى"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5 text-amber-400" />
                        <span>نقل الطالب 🔄</span>
                      </button>
                    </div>
                  </td>

                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>

      {/* Modal 1: Non-sovereign edits modal */}
      {isEditGroupModalOpen && (
        <div className="fixed inset-0 z-[180] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSaveGroupEdits} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl animate-fadeIn">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-amber-400" />
                <span>تعديل البيانات غير السيادية للمجموعة</span>
              </h3>
              <button type="button" onClick={() => setIsEditGroupModalOpen(false)} className="text-slate-500 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">اسم القاعة / المعمل الدراسي</label>
              <input
                type="text"
                required
                value={editRoom}
                onChange={(e) => setEditRoom(e.target.value)}
                className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">رابط جروب الواتساب المباشر</label>
              <input
                type="url"
                value={editWhatsapp}
                onChange={(e) => setEditWhatsapp(e.target.value)}
                placeholder="https://chat.whatsapp.com/..."
                className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-mono focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">ملاحظات وتعليمات المجموعة</label>
              <textarea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="ملاحظات تفاعلية تظهر للطلاب في البوابة..."
                className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsEditGroupModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold cursor-pointer shadow-lg"
              >
                حفظ التعديلات
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 2: Student Transfer Modal */}
      {transferModalStudent && (
        <div className="fixed inset-0 z-[180] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleConfirmTransfer} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl animate-fadeIn">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5 text-amber-400" />
                <span>نقل وتبديل طالب بين المجموعات (Student Transfer)</span>
              </h3>
              <button type="button" onClick={() => setTransferModalStudent(null)} className="text-slate-500 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 flex items-center gap-3">
              <img src={transferModalStudent.avatarUrl} className="w-10 h-10 rounded-xl object-cover" />
              <div>
                <span className="text-xs font-bold text-white block">{transferModalStudent.name}</span>
                <span className="text-[10px] text-indigo-400 font-mono">الكود: {transferModalStudent.code} • المجموعة الحالية: {activeGroup.name}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">اختر المجموعة البديلة لنقل الطالب إليها <span className="text-rose-400">*</span></label>
              <select
                required
                value={targetGroupId}
                onChange={(e) => setTargetGroupId(e.target.value)}
                className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500"
              >
                <option value="">-- اختر المجموعة المستهدفة --</option>
                {groups.filter(g => g.id !== activeGroup.id).map(g => (
                  <option key={g.id} value={g.id}>{g.name} ({g.code}) - {g.schedule}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">سبب نقل الطالب وتسجيل الملاحظات الإدارية <span className="text-rose-400">*</span></label>
              <textarea
                required
                rows={3}
                value={transferReason}
                onChange={(e) => setTransferReason(e.target.value)}
                placeholder="مثال: تغير المواعيد الدراسية للطالب / بناءً على طلب ولي الأمر..."
                className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTransferModalStudent(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold cursor-pointer shadow-lg"
              >
                تأكيد نقل الطالب فوراً 🔄
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
