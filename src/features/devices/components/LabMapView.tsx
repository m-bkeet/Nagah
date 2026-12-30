import React, { useState } from 'react';
import { 
  Laptop, 
  Monitor, 
  Tv, 
  UserCheck, 
  Clock, 
  Lock, 
  Unlock, 
  Eye, 
  Zap, 
  Building2, 
  ShieldCheck, 
  AlertTriangle,
  BookOpen,
  Share2,
  HardDrive
} from 'lucide-react';
import { LabDevice } from '../types/deviceTypes';

interface LabMapViewProps {
  devices: LabDevice[];
  selectedDeviceId: string;
  onSelectDevice: (deviceId: string) => void;
  onOpenCommandModal: (device: LabDevice) => void;
  onOpenMagnifier: (device: LabDevice) => void;
  selectedBranch: string;
  onSelectBranch: (branch: string) => void;
}

export const LabMapView: React.FC<LabMapViewProps> = ({
  devices,
  selectedDeviceId,
  onSelectDevice,
  onOpenCommandModal,
  onOpenMagnifier,
  selectedBranch,
  onSelectBranch
}) => {
  const [activeLabId, setActiveLabId] = useState<string>('LAB-A');

  // Filter devices by lab
  const labDevices = devices.filter((d) => {
    const matchesBranch = selectedBranch === 'ALL' || d.branchId === selectedBranch;
    const matchesLab = d.labId === activeLabId;
    return matchesBranch && matchesLab;
  });

  const selectedDevice = devices.find((d) => d.id === selectedDeviceId) || labDevices[0] || devices[0];

  return (
    <div className="space-y-4 font-sans" dir="rtl">
      {/* Top Selector Bar for Labs */}
      <div className="bg-[#0f172a] p-3 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl">
        <div className="flex items-center gap-2">
          <Building2 size={18} className="text-purple-400" />
          <span className="text-xs font-black text-white">تحديد معمل القاعة:</span>
          <div className="flex items-center gap-1.5">
            {[
              { id: 'LAB-A', label: 'معمل الأكواد الرئيسي (A) - فرع النجاح', count: devices.filter(d => d.labId === 'LAB-A').length },
              { id: 'LAB-BADR-1', label: 'معمل اللغات والبرمجة (1) - فرع بدر', count: devices.filter(d => d.labId === 'LAB-BADR-1').length },
            ].map((lab) => (
              <button
                key={lab.id}
                onClick={() => setActiveLabId(lab.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
                  activeLabId === lab.id
                    ? 'bg-purple-600 text-white font-black shadow-lg shadow-purple-950/50'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <span>{lab.label}</span>
                <span className="text-[10px] bg-slate-950/60 px-2 py-0.5 rounded-md font-mono">
                  {lab.count} أجهزة
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3 text-[11px] font-bold text-slate-400 flex-wrap">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> طالب متصل</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> يشارك الشاشة</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-purple-400" /> مقفل/في حصة</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-400" /> غير متصل/تحديث</span>
        </div>
      </div>

      {/* Main Grid Map & Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Visual Lab Seating Map Container */}
        <div className="lg:col-span-2 bg-[#0f172a] p-5 rounded-2xl border border-slate-800 shadow-2xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-black text-white flex items-center gap-2">
                <Laptop size={18} className="text-purple-400" />
                <span>الخريطة التفاعلية لمقاعد المعمل:</span>
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                اضغط على أي مقعد لمشاهدة بيانات الطالب، الحصة الحالية، واستدعاء أدوات التحكم
              </p>
            </div>

            {/* Trainer Desk Badge */}
            <div className="px-3 py-1.5 bg-indigo-950 border border-indigo-800 text-indigo-300 rounded-xl text-xs font-bold flex items-center gap-2">
              <Monitor size={14} />
              <span>منصة المدرب (Front Podium)</span>
            </div>
          </div>

          {/* Visual Seating Desk Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 p-4 bg-slate-950 rounded-2xl border border-slate-800/80 min-h-[320px]">
            {labDevices.map((dev) => {
              const isSelected = selectedDeviceId === dev.id;
              const isTrainer = dev.type === 'TRAINER_PC';
              const isProjector = dev.type === 'PROJECTOR';

              return (
                <div
                  key={dev.id}
                  onClick={() => onSelectDevice(dev.id)}
                  className={`relative p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between group ${
                    isSelected
                      ? 'bg-purple-950/80 border-purple-400 shadow-xl shadow-purple-950/60 ring-4 ring-purple-500/20 scale-102'
                      : isTrainer
                      ? 'bg-indigo-950/60 border-indigo-500/60'
                      : isProjector
                      ? 'bg-amber-950/60 border-amber-500/60'
                      : dev.status === 'ONLINE' || dev.status === 'BUSY'
                      ? 'bg-slate-900 border-slate-800 hover:border-emerald-500/60 hover:bg-slate-800/80'
                      : 'bg-slate-900/40 border-slate-800/60 opacity-60'
                  }`}
                >
                  {/* Status Indicator Pill */}
                  <div className="flex items-center justify-between text-[10px] font-mono mb-2">
                    <span className="font-black text-slate-300 bg-slate-950/80 px-2 py-0.5 rounded-md border border-slate-800">
                      #{dev.seatNumber < 10 ? `0${dev.seatNumber}` : dev.seatNumber}
                    </span>
                    <span className={`w-2.5 h-2.5 rounded-full ${
                      dev.status === 'ONLINE' || dev.status === 'BUSY'
                        ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse'
                        : 'bg-slate-600'
                    }`} />
                  </div>

                  {/* Icon & Student Info */}
                  <div className="space-y-1.5 text-center my-1">
                    <div className="w-10 h-10 mx-auto rounded-xl bg-slate-950 flex items-center justify-center text-purple-400 border border-slate-800 shadow-inner group-hover:scale-110 transition-transform">
                      {isTrainer && <Monitor size={20} className="text-indigo-400" />}
                      {isProjector && <Tv size={20} className="text-amber-400" />}
                      {dev.type === 'STUDENT_PC' && <Laptop size={20} className="text-purple-400" />}
                    </div>

                    <span className="font-extrabold text-xs text-white block truncate">
                      {dev.name}
                    </span>

                    {dev.currentStudent ? (
                      <div className="space-y-0.5">
                        <span className="inline-block px-1.5 py-0.5 bg-amber-950 text-amber-300 font-mono font-black text-[10px] rounded border border-amber-800">
                          {dev.currentStudent.studentCode}
                        </span>
                        <span className="text-[10px] text-slate-300 block truncate font-bold">
                          {dev.currentStudent.studentName}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-500 italic block">شاغر</span>
                    )}
                  </div>

                  {/* Seat Bottom IP Footer */}
                  <div className="pt-2 border-t border-slate-800/80 text-[9px] font-mono text-slate-500 text-center flex items-center justify-between">
                    <span>{dev.ipAddress}</span>
                    <span className="text-purple-400 font-bold">v{dev.specs.agentVersion}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Seat Detailed Inspector Card */}
        <div className="bg-[#0f172a] p-5 rounded-2xl border border-slate-800 shadow-2xl space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <span className="text-[10px] font-mono text-purple-400 font-bold block uppercase">
              تفاصيل المقعد المحدد (Seat Detail Inspector)
            </span>
            <h3 className="text-base font-black text-white">{selectedDevice.name}</h3>
            <span className="text-xs font-mono text-amber-400 block">{selectedDevice.id} • {selectedDevice.ipAddress}</span>
          </div>

          {/* Student Status Card */}
          {selectedDevice.currentStudent ? (
            <div className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                <span className="text-slate-400">الطالب الحالي:</span>
                <span className="font-mono font-black text-amber-300 bg-amber-950 px-2 py-0.5 rounded border border-amber-800">
                  {selectedDevice.currentStudent.studentCode}
                </span>
              </div>
              <div className="font-extrabold text-sm text-white">
                {selectedDevice.currentStudent.studentName}
              </div>

              <div className="space-y-1 text-[11px] text-slate-400 pt-1">
                <div className="flex justify-between">
                  <span>الدورة:</span>
                  <strong className="text-indigo-300">{selectedDevice.currentStudent.courseName}</strong>
                </div>
                <div className="flex justify-between">
                  <span>المدرب:</span>
                  <strong className="text-slate-200">{selectedDevice.currentStudent.trainerName}</strong>
                </div>
                <div className="flex justify-between">
                  <span>وقت الدخول:</span>
                  <strong className="text-emerald-400 font-mono">{selectedDevice.currentStudent.entryTime}</strong>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 text-center text-slate-500 text-xs">
              الجهاز متاح حالياً وفي حالة استعداد لاستقبال طالب جديد.
            </div>
          )}

          {/* Specs & Health Summary */}
          <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-slate-400">استهلاك المعالج:</span>
              <strong className="text-emerald-400">{selectedDevice.specs.cpuUsage}%</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">الذاكرة المؤقتة:</span>
              <strong className="text-purple-300">{selectedDevice.specs.ramUsageGb} / {selectedDevice.specs.ramTotalGb} GB</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">الملفات المؤقتة (Temp):</span>
              <strong className="text-amber-300">{selectedDevice.specs.tempFilesSizeMb} MB</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">اصدار الـ Agent:</span>
              <strong className="text-white">v{selectedDevice.specs.agentVersion}</strong>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="space-y-2 pt-2">
            <button
              onClick={() => onOpenMagnifier(selectedDevice)}
              className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-purple-300 border border-slate-800 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Eye size={16} />
              <span>فحص بالعدسة المكبرة (Magnifier)</span>
            </button>
            <button
              onClick={() => onOpenCommandModal(selectedDevice)}
              className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-lg shadow-purple-950/40 cursor-pointer"
            >
              <Zap size={16} />
              <span>فتح مركز الأوامر للجهاز</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
