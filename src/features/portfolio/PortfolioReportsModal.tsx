// ============================================================================
// Nagah Domain: Portfolio Reports & Verification Audit Modal
// Phase 9 Architecture - Al-Nagah Training & Consulting
// ============================================================================

import React, { useState } from 'react';
import { 
  FileSpreadsheet, 
  Printer, 
  Download, 
  X, 
  Award, 
  Trophy, 
  UserCheck, 
  ShieldCheck, 
  Calendar,
  Layers,
  CheckCircle2
} from 'lucide-react';
import { usePortfolioStore } from '../../core/portfolio/PortfolioContext';

interface PortfolioReportsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PortfolioReportsModal: React.FC<PortfolioReportsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { achievements, branches, top3Entries, auditLogs } = usePortfolioStore();

  const [activeReportTab, setActiveReportTab] = useState<'SUMMARY' | 'TOP3' | 'AUDIT'>('SUMMARY');

  if (!isOpen) return null;

  const handlePrintCurrentView = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <FileSpreadsheet size={18} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">مركز تقارير الإنجازات والتدقيق الرقمي</h3>
              <p className="text-xs text-slate-400">تقارير التميز، منصة Top 3، وسجل الرقابة الأكاديمية (Audit Logs)</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrintCurrentView}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer border border-slate-700"
            >
              <Printer size={13} />
              <span>طباعة التقرير</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="px-6 pt-4 border-b border-slate-800 bg-slate-950/50 flex items-center gap-2">
          <button
            onClick={() => setActiveReportTab('SUMMARY')}
            className={`pb-3 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeReportTab === 'SUMMARY'
                ? 'border-amber-400 text-amber-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Award size={14} />
            <span>ملخص الإنجازات والمشروعات</span>
          </button>

          <button
            onClick={() => setActiveReportTab('TOP3')}
            className={`pb-3 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeReportTab === 'TOP3'
                ? 'border-amber-400 text-amber-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trophy size={14} />
            <span>كشف متصدري التميز (Top 3 Roster)</span>
          </button>

          <button
            onClick={() => setActiveReportTab('AUDIT')}
            className={`pb-3 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeReportTab === 'AUDIT'
                ? 'border-amber-400 text-amber-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck size={14} />
            <span>سجل التدقيق والحوكمة (Audit Trail)</span>
          </button>
        </div>

        {/* Report Content */}
        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {activeReportTab === 'SUMMARY' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
                  <span className="text-xs text-slate-400 block">إجمالي المشروعات الموثقة</span>
                  <span className="text-2xl font-black text-amber-400 mt-1 block">{achievements.length}</span>
                </div>
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
                  <span className="text-xs text-slate-400 block">المشروعات المعتمدة المنشورة</span>
                  <span className="text-2xl font-black text-emerald-400 mt-1 block">
                    {achievements.filter(a => a.status === 'APPROVED').length}
                  </span>
                </div>
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
                  <span className="text-xs text-slate-400 block">الفروع المغطاة بالتوثيق</span>
                  <span className="text-2xl font-black text-purple-400 mt-1 block">{branches.length}</span>
                </div>
              </div>

              <div className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-900 border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="p-3">#</th>
                      <th className="p-3">المشروع / النشاط</th>
                      <th className="p-3">الطالب / الكود</th>
                      <th className="p-3">المجموعة / الفرع</th>
                      <th className="p-3">النوع</th>
                      <th className="p-3">الحالة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-200">
                    {achievements.map((a, i) => (
                      <tr key={a.id} className="hover:bg-slate-900/40">
                        <td className="p-3 font-mono text-slate-500">{i + 1}</td>
                        <td className="p-3 font-bold text-white">{a.title}</td>
                        <td className="p-3">
                          {a.studentName ? (
                            <span>{a.studentName} (<strong className="font-mono text-amber-400">{a.studentCode}</strong>)</span>
                          ) : '—'}
                        </td>
                        <td className="p-3 text-slate-300">{a.branchName}</td>
                        <td className="p-3 font-mono text-[11px] text-purple-300">{a.type}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            a.status === 'APPROVED' ? 'bg-emerald-950 text-emerald-300' : 'bg-amber-950 text-amber-300'
                          }`}>
                            {a.status === 'APPROVED' ? 'معتمد' : 'مراجعة'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeReportTab === 'TOP3' && (
            <div className="space-y-4">
              <div className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-900 border-b border-slate-800 text-slate-400 font-bold">
                    <tr>
                      <th className="p-3">المركز</th>
                      <th className="p-3">اسم الطالب المتفوق</th>
                      <th className="p-3">كود الطالب</th>
                      <th className="p-3">المشروع المعتمد</th>
                      <th className="p-3">المجموعة / الفرع</th>
                      <th className="p-3">النقاط</th>
                      <th className="p-3">المدرب المعتمد</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-200">
                    {top3Entries.map(e => (
                      <tr key={e.id} className="hover:bg-slate-900/40">
                        <td className="p-3 font-bold">
                          <span className={`px-2 py-0.5 rounded text-xs font-black ${
                            e.rank === 1 ? 'bg-amber-500 text-slate-950' : e.rank === 2 ? 'bg-slate-400 text-slate-950' : 'bg-amber-800 text-white'
                          }`}>
                            المركز {e.rank}
                          </span>
                        </td>
                        <td className="p-3 font-bold text-white">{e.studentName}</td>
                        <td className="p-3 font-mono font-bold text-amber-400">{e.studentCode}</td>
                        <td className="p-3 text-slate-300">{e.achievementTitle}</td>
                        <td className="p-3 text-slate-400">{e.branchName}</td>
                        <td className="p-3 font-mono font-bold text-emerald-400">+{e.pointsAwarded}</td>
                        <td className="p-3 text-slate-300">{e.awardedByTrainerName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeReportTab === 'AUDIT' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                سجل المراقبة والعمليات الأمنية المعتمدة لحفظ سلامة المحتوى وحماية البيانات:
              </p>
              <div className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden font-mono text-xs">
                <table className="w-full text-right">
                  <thead className="bg-slate-900 border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="p-3">الوقت والتاريخ</th>
                      <th className="p-3">العملية (Action)</th>
                      <th className="p-3">الكيان والهدف</th>
                      <th className="p-3">المشغل المسؤول</th>
                      <th className="p-3">تفاصيل التدقيق</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-300">
                    {auditLogs.map(log => (
                      <tr key={log.id} className="hover:bg-slate-900/40">
                        <td className="p-3 text-[11px] text-slate-500">{new Date(log.timestamp).toLocaleString('ar-EG')}</td>
                        <td className="p-3 text-amber-400 font-bold">{log.action}</td>
                        <td className="p-3 text-slate-200">{log.entity} ({log.entityId})</td>
                        <td className="p-3 text-purple-400">{log.user} ({log.role})</td>
                        <td className="p-3 text-[11px] text-slate-400">{log.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
