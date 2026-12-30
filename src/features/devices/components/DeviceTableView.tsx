import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  Monitor, 
  Laptop, 
  Tv, 
  Printer, 
  Lock, 
  Unlock, 
  RefreshCw, 
  Trash2, 
  ShieldCheck, 
  AlertTriangle, 
  Eye, 
  Radio, 
  Building2, 
  MoreHorizontal,
  CheckCircle2,
  HardDrive,
  Cpu,
  Zap,
  Power
} from 'lucide-react';
import { LabDevice, DeviceStatus, DeviceHealth } from '../types/deviceTypes';

interface DeviceTableViewProps {
  devices: LabDevice[];
  selectedDeviceId: string;
  onSelectDevice: (deviceId: string) => void;
  onOpenCommandModal: (device: LabDevice) => void;
  onOpenMagnifier: (device: LabDevice) => void;
  selectedBranch: string;
  onSelectBranch: (branch: string) => void;
}

export const DeviceTableView: React.FC<DeviceTableViewProps> = ({
  devices,
  selectedDeviceId,
  onSelectDevice,
  onOpenCommandModal,
  onOpenMagnifier,
  selectedBranch,
  onSelectBranch
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [labFilter, setLabFilter] = useState<string>('ALL');

  // Filtered devices
  const filteredDevices = devices.filter((d) => {
    const matchesBranch = selectedBranch === 'ALL' || d.branchId === selectedBranch;
    const matchesLab = labFilter === 'ALL' || d.labId === labFilter;
    const matchesStatus = statusFilter === 'ALL' || d.status === statusFilter;
    const matchesSearch = searchQuery === '' || 
      d.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.computerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.ipAddress.includes(searchQuery) ||
      (d.currentStudent?.studentCode.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (d.currentStudent?.studentName.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesBranch && matchesLab && matchesStatus && matchesSearch;
  });

  const getStatusBadge = (status: DeviceStatus) => {
    switch (status) {
      case 'ONLINE':
        return <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> متصل (Online)</span>;
      case 'BUSY':
        return <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-950 text-amber-300 border border-amber-800 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" /> مشغول (In Session)</span>;
      case 'LOCKED':
        return <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-950 text-purple-300 border border-purple-800 flex items-center gap-1"><Lock size={10} /> مقفل (Locked)</span>;
      case 'NEEDS_UPDATE':
        return <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-950 text-rose-300 border border-rose-800 flex items-center gap-1"><AlertTriangle size={10} /> يحتاج تحديث</span>;
      case 'OFFLINE':
        return <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700">غير متصل (Offline)</span>;
      default:
        return <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-800 text-slate-300">{status}</span>;
    }
  };

  const getHealthBadge = (health: DeviceHealth) => {
    switch (health) {
      case 'HEALTHY':
        return <span className="text-[10px] font-bold text-emerald-400">سليم (Healthy)</span>;
      case 'WARNING':
        return <span className="text-[10px] font-bold text-amber-400">تنبيه (Warning)</span>;
      case 'CRITICAL':
        return <span className="text-[10px] font-bold text-rose-400">حرج (Critical)</span>;
    }
  };

  return (
    <div className="space-y-3 font-sans" dir="rtl">
      {/* Control Bar & Filters */}
      <div className="bg-[#0f172a] p-3 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-3 shadow-xl">
        {/* Search Field */}
        <div className="relative w-full md:w-80">
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث بالكود، اسم الجهاز، IP، الطالب..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-purple-500"
          />
        </div>

        {/* Dropdown Filters */}
        <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
          {/* Branch Filter */}
          <select
            value={selectedBranch}
            onChange={(e) => onSelectBranch(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500 font-bold"
          >
            <option value="ALL">جميع الفروع</option>
            <option value="BRANCH_NAGAH">فرع النجاح الرئيسي</option>
            <option value="BRANCH_BADR">فرع بدر</option>
          </select>

          {/* Lab Filter */}
          <select
            value={labFilter}
            onChange={(e) => setLabFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500 font-bold"
          >
            <option value="ALL">جميع المعامل</option>
            <option value="LAB-A">معمل الأكواد (A)</option>
            <option value="LAB-BADR-1">معمل بدر (1)</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500 font-bold"
          >
            <option value="ALL">جميع الحالات</option>
            <option value="ONLINE">متصل (Online)</option>
            <option value="BUSY">مشغول (Busy)</option>
            <option value="LOCKED">مقفل (Locked)</option>
            <option value="NEEDS_UPDATE">يحتاج تحديث</option>
            <option value="OFFLINE">غير متصل (Offline)</option>
          </select>
        </div>
      </div>

      {/* Information Dense Table Container */}
      <div className="bg-[#0f172a] rounded-2xl border border-slate-800 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs text-slate-300">
            <thead className="bg-slate-900/90 text-slate-400 font-bold text-[11px] border-b border-slate-800 uppercase tracking-wider">
              <tr>
                <th className="p-3">الجهاز & IP</th>
                <th className="p-3">المعمل & الفرع</th>
                <th className="p-3">الطالب الحالي</th>
                <th className="p-3">الحالة & التزامن</th>
                <th className="p-3">الحصة & المدرب</th>
                <th className="p-3">الـ Agent & الصحة</th>
                <th className="p-3">المواصفات (CPU/RAM)</th>
                <th className="p-3 text-center">لوحة الأوامر</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-medium">
              {filteredDevices.map((dev) => {
                const isSelected = selectedDeviceId === dev.id;
                return (
                  <tr
                    key={dev.id}
                    onClick={() => onSelectDevice(dev.id)}
                    className={`transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-purple-950/40 font-semibold border-r-4 border-r-purple-500'
                        : 'hover:bg-slate-900/50'
                    }`}
                  >
                    {/* Device & IP */}
                    <td className="p-3 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-slate-900 rounded-xl border border-slate-800 text-purple-400 shrink-0">
                          {dev.type === 'TRAINER_PC' && <Monitor size={16} className="text-indigo-400" />}
                          {dev.type === 'STUDENT_PC' && <Laptop size={16} className="text-purple-400" />}
                          {dev.type === 'PROJECTOR' && <Tv size={16} className="text-amber-400" />}
                          {dev.type === 'PRINTER' && <Printer size={16} className="text-slate-400" />}
                        </div>
                        <div>
                          <span className="font-extrabold text-white block truncate max-w-[170px]">
                            {dev.name}
                          </span>
                          <span className="font-mono text-[10px] text-amber-400/90 block">
                            {dev.id} • {dev.ipAddress}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Lab & Branch */}
                    <td className="p-3 whitespace-nowrap">
                      <span className="font-bold text-slate-200 block text-xs">{dev.labName}</span>
                      <span className="text-[10px] text-slate-500 block">{dev.branchName}</span>
                    </td>

                    {/* Current Student */}
                    <td className="p-3 whitespace-nowrap">
                      {dev.currentStudent ? (
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-black text-amber-300 bg-amber-950/80 px-1.5 py-0.5 rounded border border-amber-800 text-[10px]">
                              {dev.currentStudent.studentCode}
                            </span>
                            <span className="font-bold text-slate-200 truncate max-w-[140px]">
                              {dev.currentStudent.studentName}
                            </span>
                          </div>
                          <span className="text-[10px] text-emerald-400 font-mono block mt-0.5">
                            دخول: {dev.currentStudent.entryTime} (حاضر ✓)
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-500 italic text-[11px]">متاح / لا يوجد طالب</span>
                      )}
                    </td>

                    {/* Status & Last Seen */}
                    <td className="p-3 whitespace-nowrap">
                      <div>
                        {getStatusBadge(dev.status)}
                        <span className="text-[10px] text-slate-500 block font-mono mt-1">
                          آخر نبضة: {dev.lastSeen}
                        </span>
                      </div>
                    </td>

                    {/* Session & Trainer */}
                    <td className="p-3 whitespace-nowrap">
                      {dev.currentStudent ? (
                        <div>
                          <span className="font-bold text-indigo-300 block text-xs truncate max-w-[150px]">
                            {dev.currentStudent.courseName}
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            المدرب: {dev.currentStudent.trainerName}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-500 font-mono text-[11px]">—</span>
                      )}
                    </td>

                    {/* Agent & Health */}
                    <td className="p-3 whitespace-nowrap">
                      <span className="font-mono text-purple-300 font-bold block text-xs">
                        v{dev.specs.agentVersion}
                      </span>
                      {getHealthBadge(dev.health)}
                    </td>

                    {/* Specs (CPU / RAM / Temp) */}
                    <td className="p-3 whitespace-nowrap font-mono text-[11px]">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-400">CPU:</span>
                          <span className={`font-bold ${dev.specs.cpuUsage > 80 ? 'text-rose-400' : 'text-emerald-400'}`}>
                            {dev.specs.cpuUsage}%
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-400">RAM:</span>
                          <span className="text-slate-300">{dev.specs.ramUsageGb} / {dev.specs.ramTotalGb} GB</span>
                        </div>
                      </div>
                    </td>

                    {/* Quick Command Actions */}
                    <td className="p-3 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => onOpenMagnifier(dev)}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-purple-300 rounded-lg border border-slate-700 cursor-pointer"
                          title="العدسة المكبرة (Magnifier)"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          onClick={() => onOpenCommandModal(dev)}
                          className="px-2.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer shadow-md shadow-purple-950/40"
                        >
                          <Zap size={12} />
                          <span>أوامر</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
