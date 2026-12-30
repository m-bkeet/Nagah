import React, { useState } from 'react';
import { 
  Smartphone, 
  Building2, 
  Lock, 
  Unlock, 
  Zap, 
  Send, 
  RefreshCw, 
  Power, 
  AlertTriangle, 
  CheckCircle2, 
  ShieldCheck,
  Radio,
  Eye
} from 'lucide-react';
import { LabDevice } from '../types/deviceTypes';

interface MobileCommandViewProps {
  devices: LabDevice[];
  onTriggerEmergencyLock: () => void;
  onOpenCommandModal: (device: LabDevice) => void;
}

export const MobileCommandView: React.FC<MobileCommandViewProps> = ({
  devices,
  onTriggerEmergencyLock,
  onOpenCommandModal
}) => {
  const [selectedBranch, setSelectedBranch] = useState<string>('BRANCH_NAGAH');

  const branchDevices = devices.filter((d) => d.branchId === selectedBranch);
  const onlineCount = branchDevices.filter((d) => d.status === 'ONLINE' || d.status === 'BUSY').length;
  const offlineCount = branchDevices.filter((d) => d.status === 'OFFLINE').length;
  const needsUpdateCount = branchDevices.filter((d) => d.status === 'NEEDS_UPDATE').length;

  return (
    <div className="space-y-4 font-sans max-w-md mx-auto" dir="rtl">
      {/* Top Banner */}
      <div className="bg-gradient-to-br from-purple-900 via-slate-900 to-slate-950 p-5 rounded-3xl border-2 border-purple-500/50 shadow-2xl space-y-4 text-right">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone size={20} className="text-purple-400" />
            <h2 className="text-sm font-black text-white">لوحة الموبايل التنفيذية (Mobile Director Command)</h2>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
        </div>

        {/* Branch Switcher Pill */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-2xl border border-slate-800">
          <button
            onClick={() => setSelectedBranch('BRANCH_NAGAH')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedBranch === 'BRANCH_NAGAH'
                ? 'bg-purple-600 text-white font-black shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            فرع النجاح الرئيسي
          </button>
          <button
            onClick={() => setSelectedBranch('BRANCH_BADR')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedBranch === 'BRANCH_BADR'
                ? 'bg-purple-600 text-white font-black shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            فرع بدر
          </button>
        </div>

        {/* Branch Quick Numbers */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
          <div className="p-2.5 bg-slate-950/80 rounded-2xl border border-slate-800">
            <span className="text-[10px] text-slate-400 block">المتصلة</span>
            <strong className="text-emerald-400 text-base font-mono font-black">{onlineCount}</strong>
          </div>
          <div className="p-2.5 bg-slate-950/80 rounded-2xl border border-slate-800">
            <span className="text-[10px] text-slate-400 block">غير متصلة</span>
            <strong className="text-slate-400 text-base font-mono font-black">{offlineCount}</strong>
          </div>
          <div className="p-2.5 bg-slate-950/80 rounded-2xl border border-slate-800">
            <span className="text-[10px] text-slate-400 block">تحديثات</span>
            <strong className="text-rose-400 text-base font-mono font-black">{needsUpdateCount}</strong>
          </div>
        </div>
      </div>

      {/* Emergency Action Buttons */}
      <div className="p-4 bg-[#0f172a] rounded-2xl border border-slate-800 shadow-xl space-y-3 text-right">
        <h3 className="text-xs font-black text-rose-400 flex items-center gap-1.5">
          <AlertTriangle size={16} />
          <span>أوامر الطوارئ السريعة بالفرع (1-Tap Emergency):</span>
        </h3>

        <button
          onClick={onTriggerEmergencyLock}
          className="w-full py-3.5 px-4 bg-gradient-to-r from-rose-600 via-rose-700 to-rose-800 hover:from-rose-500 hover:to-rose-600 text-white font-black rounded-2xl text-xs flex items-center justify-center gap-2 shadow-xl shadow-rose-950/50 cursor-pointer active:scale-95 transition-all"
        >
          <Lock size={18} />
          <span>قفل جميع أجهزة الفرع حالاً (Emergency Lock)</span>
        </button>
      </div>

      {/* Device List View */}
      <div className="space-y-2 text-right">
        <h3 className="text-xs font-black text-slate-300">أجهزة المعمل بالفرع:</h3>
        <div className="space-y-2">
          {branchDevices.map((dev) => (
            <div
              key={dev.id}
              onClick={() => onOpenCommandModal(dev)}
              className="p-3.5 bg-[#0f172a] hover:bg-slate-900 rounded-2xl border border-slate-800 flex items-center justify-between text-xs cursor-pointer transition-all active:scale-98"
            >
              <div>
                <span className="font-extrabold text-white block">{dev.name}</span>
                <span className="font-mono text-[10px] text-amber-300">{dev.id} • {dev.ipAddress}</span>
                {dev.currentStudent && (
                  <span className="text-[10px] text-emerald-400 block font-bold mt-0.5">
                    الطالب: {dev.currentStudent.studentCode} ({dev.currentStudent.studentName})
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  dev.status === 'ONLINE' || dev.status === 'BUSY'
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    : 'bg-slate-800 text-slate-400'
                }`}>
                  {dev.status}
                </span>
                <Zap size={16} className="text-purple-400" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
