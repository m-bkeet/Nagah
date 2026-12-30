import React from 'react';
import { 
  Users, 
  Laptop, 
  CheckCircle2, 
  AlertTriangle, 
  Send, 
  Cast, 
  Award, 
  BookOpen, 
  Clock, 
  Radio, 
  Play, 
  Sparkles,
  Eye
} from 'lucide-react';
import { LabDevice } from '../types/deviceTypes';

interface TrainerSessionMonitorViewProps {
  devices: LabDevice[];
  onOpenCommandModal: (device: LabDevice) => void;
  onOpenMagnifier: (device: LabDevice) => void;
  onTriggerActionNotice: (msg: string) => void;
}

export const TrainerSessionMonitorView: React.FC<TrainerSessionMonitorViewProps> = ({
  devices,
  onOpenCommandModal,
  onOpenMagnifier,
  onTriggerActionNotice
}) => {
  const sessionDevices = devices.filter((d) => d.labId === 'LAB-A');
  const presentStudents = sessionDevices.filter((d) => d.currentStudent && d.currentStudent.attendanceStatus === 'PRESENT');
  const onlineDevices = sessionDevices.filter((d) => d.status === 'ONLINE' || d.status === 'BUSY');

  return (
    <div className="space-y-5 font-sans" dir="rtl">
      {/* Session Top Status Metric Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#0f172a] p-4 rounded-2xl border border-slate-800 shadow-xl space-y-1">
          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
            <Users size={14} className="text-purple-400" />
            <span>حضور الطلاب بالحصة:</span>
          </span>
          <div className="text-xl font-black font-mono text-white">
            {presentStudents.length} / 12 <span className="text-xs text-emerald-400 font-sans font-bold">(حاضر ✓)</span>
          </div>
        </div>

        <div className="bg-[#0f172a] p-4 rounded-2xl border border-slate-800 shadow-xl space-y-1">
          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
            <Laptop size={14} className="text-emerald-400" />
            <span>الأجهزة المتصلة المباشرة:</span>
          </span>
          <div className="text-xl font-black font-mono text-emerald-400">
            {onlineDevices.length} <span className="text-xs text-slate-400 font-sans font-bold">Online Agent</span>
          </div>
        </div>

        <div className="bg-[#0f172a] p-4 rounded-2xl border border-slate-800 shadow-xl space-y-1">
          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
            <Award size={14} className="text-amber-400" />
            <span>مستوى إنجاز التحديات:</span>
          </span>
          <div className="text-xl font-black font-mono text-amber-300">
            85% <span className="text-xs text-slate-400 font-sans font-bold">(14 تسليم)</span>
          </div>
        </div>

        <div className="bg-[#0f172a] p-4 rounded-2xl border border-slate-800 shadow-xl space-y-1">
          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
            <Clock size={14} className="text-indigo-400" />
            <span>الوقت المتبقي للحصة:</span>
          </span>
          <div className="text-xl font-black font-mono text-indigo-300">
            24:15 <span className="text-xs text-slate-400 font-sans font-bold">دقيقة</span>
          </div>
        </div>
      </div>

      {/* Trainer Direct Studio Controls */}
      <div className="bg-[#0f172a] p-5 rounded-2xl border border-slate-800 shadow-xl space-y-3 text-right">
        <h3 className="text-xs font-black text-white flex items-center gap-2">
          <Cast size={16} className="text-purple-400" />
          <span>أدوات المدرب التفاعلية للبث المباشر (Live Studio Integration):</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <button
            onClick={() => onTriggerActionNotice('📺 تم بدء بث شاشة المدرب على جميع أجهزة الطلاب في معمل A')}
            className="p-3 bg-purple-600 hover:bg-purple-500 text-white font-black rounded-xl shadow-lg shadow-purple-950/40 flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            <Cast size={16} />
            <span>بث شاشة المدرب لجميع أجهزة الطلاب</span>
          </button>

          <button
            onClick={() => onTriggerActionNotice('📝 تم إرسال تحدي البرمجة بلغة Python تلقائياً لأجهزة المعمل')}
            className="p-3 bg-slate-900 hover:bg-slate-800 text-amber-300 font-bold border border-slate-800 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send size={16} />
            <span>إرسال تحدي البرمجة لأجهزة المعمل</span>
          </button>

          <button
            onClick={() => onTriggerActionNotice('🔗 تم فتح رابط بيئة العمل VS Code Web لدى جميع الطلاب')}
            className="p-3 bg-slate-900 hover:bg-slate-800 text-emerald-300 font-bold border border-slate-800 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play size={16} />
            <span>فتح رابط التمارين على أجهزة الطلاب</span>
          </button>
        </div>
      </div>

      {/* Active Students & Screen Monitor */}
      <div className="bg-[#0f172a] p-5 rounded-2xl border border-slate-800 shadow-xl space-y-4">
        <h3 className="text-xs font-black text-white">شاشات وأداء الطلاب المشاركين بالحصة:</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {sessionDevices.map((dev) => (
            <div key={dev.id} className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                <span className="font-extrabold text-white">{dev.name}</span>
                <span className="font-mono text-purple-300 font-bold text-[10px]">{dev.id}</span>
              </div>

              {dev.currentStudent ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-black text-amber-300 text-[10px] bg-amber-950 px-1.5 py-0.5 rounded border border-amber-800">
                      {dev.currentStudent.studentCode}
                    </span>
                    <span className="font-bold text-slate-200">{dev.currentStudent.studentName}</span>
                  </div>
                  <p className="text-[10px] text-slate-400">وقت الوصول: {dev.currentStudent.entryTime}</p>
                </div>
              ) : (
                <span className="text-slate-500 italic text-[11px] block py-1">شاغر</span>
              )}

              <div className="pt-2 flex items-center justify-between border-t border-slate-900">
                <button
                  onClick={() => onOpenMagnifier(dev)}
                  className="p-1.5 bg-slate-900 hover:bg-slate-800 text-purple-300 rounded-lg border border-slate-800 cursor-pointer text-[10px] font-bold flex items-center gap-1"
                >
                  <Eye size={12} /> معاينة
                </button>
                <button
                  onClick={() => onOpenCommandModal(dev)}
                  className="px-2.5 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                >
                  تحكم
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
