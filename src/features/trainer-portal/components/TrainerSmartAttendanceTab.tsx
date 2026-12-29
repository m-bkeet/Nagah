import React, { useState } from 'react';
import { 
  QrCode, 
  Camera, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  AlertCircle, 
  FileText, 
  Check, 
  X, 
  Users, 
  Volume2, 
  Search, 
  Sparkles,
  ChevronDown
} from 'lucide-react';
import { useToast } from '../../../core/notifications/ToastContext';

interface StudentAttendanceItem {
  id: string;
  code: string;
  name: string;
  avatarUrl: string;
  pcNumber: string;
  status: 'PRESENT' | 'LATE' | 'ABSENT' | 'EXCUSED';
  timeRecorded: string;
  notes?: string;
}

interface StudentExcuseItem {
  id: string;
  studentCode: string;
  studentName: string;
  sessionDate: string;
  reason: string;
  attachedDocName: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
}

export const TrainerSmartAttendanceTab: React.FC = () => {
  const { showToast, celebrate, success, info } = useToast();

  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannedCodeInput, setScannedCodeInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Initial attendance roster
  const [students, setStudents] = useState<StudentAttendanceItem[]>([
    {
      id: 'st-1',
      code: 'ST-201',
      name: 'أحمد محمود العطار',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      pcNumber: 'PC-01',
      status: 'PRESENT',
      timeRecorded: '10:00 ص'
    },
    {
      id: 'st-2',
      code: 'ST-202',
      name: 'مرام محمد رمضان بخيت',
      avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
      pcNumber: 'PC-02',
      status: 'PRESENT',
      timeRecorded: '10:02 ص'
    },
    {
      id: 'st-3',
      code: 'ST-203',
      name: 'رفيف محمد رمضان بخيت',
      avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
      pcNumber: 'PC-03',
      status: 'PRESENT',
      timeRecorded: '10:00 ص'
    },
    {
      id: 'st-4',
      code: 'ST-204',
      name: 'لين محمد رمضان بخيت',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      pcNumber: 'PC-04',
      status: 'LATE',
      timeRecorded: '10:18 ص'
    },
    {
      id: 'st-5',
      code: 'ST-205',
      name: 'نيروز محمد صلاح',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      pcNumber: 'PC-05',
      status: 'PRESENT',
      timeRecorded: '10:01 ص'
    },
    {
      id: 'st-6',
      code: 'ST-206',
      name: 'ياسين أحمد حسين',
      avatarUrl: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80',
      pcNumber: '-',
      status: 'EXCUSED',
      timeRecorded: '-'
    }
  ]);

  // Pending Excuses list
  const [excuses, setExcuses] = useState<StudentExcuseItem[]>([
    {
      id: 'exc-1',
      studentCode: 'ST-206',
      studentName: 'ياسين أحمد حسين',
      sessionDate: 'اليوم (حصة 10:00 ص)',
      reason: 'عذر طبي طارئ وإجراء كشف بالمستشفى',
      attachedDocName: 'Medical_Report_Yassin.pdf',
      status: 'PENDING'
    },
    {
      id: 'exc-2',
      studentCode: 'ST-208',
      studentName: 'سيف الدين خالد',
      sessionDate: 'حصة السبت الماضي',
      reason: 'تزامن موعد امتحان نصف العام بالمدرسة',
      attachedDocName: 'School_Schedule_Card.jpg',
      status: 'ACCEPTED'
    }
  ]);

  // Audio Beep generator
  const playBeep = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1046.5, ctx.currentTime); // C6 high beep
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch {}
  };

  const handleMarkAllPresent = () => {
    setStudents(prev => prev.map(s => ({
      ...s,
      status: 'PRESENT',
      timeRecorded: s.timeRecorded === '-' ? '10:00 ص' : s.timeRecorded
    })));
    celebrate('✅ تم تحضير وتأكيد حضور جميع طلاب المجموعة بنقرة واحدة!');
  };

  const handleSetStatus = (id: string, newStatus: StudentAttendanceItem['status']) => {
    setStudents(prev => prev.map(s => {
      if (s.id === id) {
        return {
          ...s,
          status: newStatus,
          timeRecorded: newStatus === 'ABSENT' || newStatus === 'EXCUSED' ? '-' : '10:05 ص'
        };
      }
      return s;
    }));
    success('تم تحديث حالة حضور الطالب بنجاح');
  };

  const handleProcessScan = (codeToScan: string) => {
    const found = students.find(s => s.code.toLowerCase() === codeToScan.toLowerCase().trim());
    if (found) {
      playBeep();
      setStudents(prev => prev.map(s => s.id === found.id ? { ...s, status: 'PRESENT', timeRecorded: 'الآن (مسح فوري)' } : s));
      celebrate(`🎯 تم رصد وتحضير الطالب (${found.name}) عبر الماسح الضوئي بنجاح!`);
      setScannedCodeInput('');
    } else {
      showToast('❌ لم يتم العثور على طالب بهذا الكود في المجموعة الحالية', 'error');
    }
  };

  const handleAcceptExcuse = (excuseId: string) => {
    setExcuses(prev => prev.map(e => e.id === excuseId ? { ...e, status: 'ACCEPTED' } : e));
    success('✓ تم قبول عذر الطالب وإشعار الإدارة وولي الأمر');
  };

  const handleRejectExcuse = (excuseId: string) => {
    setExcuses(prev => prev.map(e => e.id === excuseId ? { ...e, status: 'REJECTED' } : e));
    info('تم رفض العذر وسيتم احتساب الحصة غياب غير مبرر');
  };

  // Metrics
  const presentCount = students.filter(s => s.status === 'PRESENT').length;
  const lateCount = students.filter(s => s.status === 'LATE').length;
  const absentCount = students.filter(s => s.status === 'ABSENT').length;
  const excusedCount = students.filter(s => s.status === 'EXCUSED').length;
  const totalCount = students.length;
  const attendanceRate = Math.round(((presentCount + lateCount) / (totalCount || 1)) * 100);

  const filteredStudents = students.filter(s => 
    s.name.includes(searchTerm) || s.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Header & Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl">
          <span className="text-[11px] text-slate-400 block font-bold">نسبة الحضور</span>
          <span className="text-xl font-black text-emerald-400 font-mono">{attendanceRate}%</span>
        </div>
        <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl">
          <span className="text-[11px] text-slate-400 block font-bold">الحاضرون</span>
          <span className="text-xl font-black text-emerald-400 font-mono">{presentCount}</span>
        </div>
        <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl">
          <span className="text-[11px] text-slate-400 block font-bold">المتأخرون</span>
          <span className="text-xl font-black text-amber-400 font-mono">{lateCount}</span>
        </div>
        <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl">
          <span className="text-[11px] text-slate-400 block font-bold">الغياب</span>
          <span className="text-xl font-black text-rose-400 font-mono">{absentCount}</span>
        </div>
        <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl col-span-2 sm:col-span-1">
          <span className="text-[11px] text-slate-400 block font-bold">بعذر طبي</span>
          <span className="text-xl font-black text-indigo-400 font-mono">{excusedCount}</span>
        </div>
      </div>

      {/* Action Bar: Scanner Toggle & One-Click Mark All */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsScannerOpen(!isScannerOpen)}
            className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer shadow-md ${
              isScannerOpen
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white shadow-indigo-600/20'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>{isScannerOpen ? 'إغلاق الماسح الضوئي' : 'تشغيل ماسح الـ QR / الكروت 📸'}</span>
          </button>

          <button
            onClick={handleMarkAllPresent}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-md shadow-emerald-600/20 transition-all"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>تحديد كل الطلاب حاضرين ✓</span>
          </button>
        </div>

        {/* Search */}
        <div className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="بحث باسم الطالب أو الكود..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

      </div>

      {/* Live QR Scanner Simulation Panel */}
      {isScannerOpen && (
        <div className="bg-slate-900 border-2 border-indigo-500/50 rounded-3xl p-6 shadow-2xl space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs">
              <QrCode className="w-5 h-5 animate-pulse" />
              <span>الماسح الضوئي المباشر لكروت الطلاب (QR Code Live Engine)</span>
            </div>
            <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/30 font-bold">
              كاميرا المعمل جاهزة 🟢
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
            {/* Visual Viewfinder */}
            <div className="relative aspect-video bg-slate-950 rounded-2xl border-2 border-dashed border-indigo-500/40 flex flex-col items-center justify-center p-6 text-center space-y-3 overflow-hidden">
              <div className="w-24 h-24 rounded-2xl border-2 border-indigo-400 flex items-center justify-center relative animate-pulse">
                <div className="absolute inset-x-0 top-1/2 h-0.5 bg-rose-500 shadow-lg shadow-rose-500/50" />
                <QrCode className="w-12 h-12 text-indigo-300 opacity-60" />
              </div>
              <p className="text-xs text-slate-300 font-medium">
                وجّه كارت الطالب أو شاشة هاتفه نحو الكاميرا للتسجيل اللحظي مع صوت التنبيه
              </p>
            </div>

            {/* Manual Scan Input Option */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-300">أو أدخل كود الطالب يدوياً لتجربة المسح السريع:</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={scannedCodeInput}
                  onChange={(e) => setScannedCodeInput(e.target.value)}
                  placeholder="مثال: ST-201 أو ST-202"
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white font-mono uppercase focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => handleProcessScan(scannedCodeInput)}
                  className="px-4 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  مسح الكود ⚡
                </button>
              </div>

              <div className="flex gap-2 flex-wrap text-[11px] text-slate-400">
                <span>أكواد سريعة للتجربة:</span>
                {['ST-201', 'ST-202', 'ST-203', 'ST-204', 'ST-205'].map(c => (
                  <button
                    key={c}
                    onClick={() => handleProcessScan(c)}
                    className="font-mono text-amber-300 hover:underline bg-slate-950 px-2 py-0.5 rounded border border-slate-800"
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Attendance Roster Grid */}
      <div className="space-y-3">
        <h4 className="text-sm font-black text-white flex items-center justify-between">
          <span>قائمة رصد حضور المجموعة الحالية (معمل بايثون - 10:00 ص)</span>
          <span className="text-xs text-slate-400 font-normal">إجمالي الطلاب: {filteredStudents.length}</span>
        </h4>

        <div className="space-y-2.5">
          {filteredStudents.map(student => (
            <div
              key={student.id}
              className="p-4 bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md transition-all"
            >
              <div className="flex items-center gap-3.5">
                <img
                  src={student.avatarUrl}
                  alt={student.name}
                  className="w-11 h-11 rounded-xl object-cover border border-slate-700"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-900">
                      {student.code}
                    </span>
                    <h5 className="text-xs sm:text-sm font-bold text-white">{student.name}</h5>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                    <span>الجهاز: <strong className="text-amber-300 font-mono">{student.pcNumber}</strong></span>
                    <span>•</span>
                    <span>وقت الرصد: {student.timeRecorded}</span>
                  </div>
                </div>
              </div>

              {/* Status Action Buttons */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { key: 'PRESENT', label: 'حاضر ✓', color: 'bg-emerald-600 text-white shadow-emerald-600/30' },
                  { key: 'LATE', label: 'متأخر ⏱️', color: 'bg-amber-600 text-white shadow-amber-600/30' },
                  { key: 'ABSENT', label: 'غائب ✖', color: 'bg-rose-600 text-white shadow-rose-600/30' },
                  { key: 'EXCUSED', label: 'بعذر 📝', color: 'bg-slate-700 text-slate-100' }
                ].map(opt => {
                  const isCurrent = student.status === opt.key;
                  return (
                    <button
                      key={opt.key}
                      onClick={() => handleSetStatus(student.id, opt.key as any)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isCurrent
                          ? `${opt.color} shadow-sm font-black`
                          : 'bg-slate-950 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

            </div>
          ))}
        </div>
      </div>

      {/* PENDING EXCUSES REVIEW SECTION */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-400" />
            <h4 className="text-sm font-black text-white">مراجعة أعذار الطلاب المرفوعة إلكترونياً</h4>
          </div>
          <span className="text-xs text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-xl border border-amber-500/30 font-bold">
            {excuses.filter(e => e.status === 'PENDING').length} عذر بانتظار البت
          </span>
        </div>

        <div className="space-y-3">
          {excuses.map(exc => (
            <div 
              key={exc.id}
              className="p-4 bg-slate-950 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-900">
                    {exc.studentCode}
                  </span>
                  <h5 className="text-xs font-bold text-white">{exc.studentName}</h5>
                  <span className="text-[11px] text-slate-400">• {exc.sessionDate}</span>
                </div>
                <p className="text-xs text-slate-300">{exc.reason}</p>
                <div className="text-[10px] text-emerald-400 flex items-center gap-1 font-mono">
                  <FileText className="w-3 h-3" />
                  <span>المرفق: {exc.attachedDocName}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {exc.status === 'PENDING' ? (
                  <>
                    <button
                      onClick={() => handleAcceptExcuse(exc.id)}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer shadow-sm"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>قبول العذر</span>
                    </button>
                    <button
                      onClick={() => handleRejectExcuse(exc.id)}
                      className="px-3.5 py-1.5 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>رفض</span>
                    </button>
                  </>
                ) : (
                  <span className={`px-3 py-1 rounded-xl text-xs font-bold ${
                    exc.status === 'ACCEPTED'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  }`}>
                    {exc.status === 'ACCEPTED' ? 'تم قبول العذر ✓' : 'تم الرفض ✖'}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
