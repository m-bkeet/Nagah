import React, { useState } from 'react';
import { Search, ShieldCheck, FileText, CheckCircle2, XCircle, Clock, UserCheck } from 'lucide-react';
import { AuditLogEntry } from '../types/deviceTypes';

interface DeviceAuditLogViewProps {
  logs: AuditLogEntry[];
}

export const DeviceAuditLogView: React.FC<DeviceAuditLogViewProps> = ({ logs }) => {
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredLogs = logs.filter((log) => {
    return (
      log.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.deviceId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.details.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div className="space-y-4 font-sans" dir="rtl">
      {/* Header & Search */}
      <div className="bg-[#0f172a] p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl">
        <div className="flex items-center gap-2">
          <FileText size={18} className="text-purple-400" />
          <h2 className="text-xs font-black text-white">سجل التدقيق الأمني والأوامر (Immutable Audit Logs)</h2>
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث بالمستخدم، الجهاز، أو نص الأمر..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
          />
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-[#0f172a] rounded-2xl border border-slate-800 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs text-slate-300">
            <thead className="bg-slate-900 text-slate-400 font-bold text-[11px] uppercase border-b border-slate-800">
              <tr>
                <th className="p-3">التوقيت</th>
                <th className="p-3">المستخدم & الدور</th>
                <th className="p-3">الجهاز & المعمل</th>
                <th className="p-3">الإجراء / الأمر</th>
                <th className="p-3">التفاصيل والتأكيد</th>
                <th className="p-3">عنوان IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 font-medium">
              {filteredLogs.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-900/50">
                  <td className="p-3 whitespace-nowrap font-mono text-[11px] text-slate-400">
                    {entry.timestamp}
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <span className="font-bold text-white block">{entry.userName}</span>
                    <span className="text-[10px] text-purple-300 font-mono">{entry.userRole}</span>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <span className="font-mono text-amber-300 font-bold block">{entry.deviceId}</span>
                    <span className="text-[10px] text-slate-500">{entry.deviceLab}</span>
                  </td>
                  <td className="p-3 whitespace-nowrap font-bold text-indigo-300">
                    {entry.action}
                  </td>
                  <td className="p-3 max-w-xs text-slate-300 truncate">
                    {entry.details}
                  </td>
                  <td className="p-3 whitespace-nowrap font-mono text-[11px] text-emerald-400">
                    {entry.ipAddress}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
