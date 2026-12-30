import React from 'react';
import { ShieldCheck, Download, CheckCircle2, FileText, Lock, Sparkles, Key } from 'lucide-react';
import { RESTORE_POINT_BENCHMARK_3 } from '../data/mockDeviceData';

export const RestorePointBenchmarkView: React.FC = () => {
  return (
    <div className="bg-[#0f172a] p-6 rounded-3xl border-2 border-emerald-500/40 shadow-2xl space-y-5 font-sans" dir="rtl">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-950 rounded-2xl border border-emerald-800 text-emerald-400">
            <ShieldCheck size={28} />
          </div>
          <div>
            <span className="bg-emerald-950 text-emerald-300 font-mono text-[10px] font-black px-2.5 py-0.5 rounded-full border border-emerald-800 inline-block mb-1">
              BENCHMARK RESTORE POINT #3 VALIDATED
            </span>
            <h2 className="text-lg font-black text-white">{RESTORE_POINT_BENCHMARK_3.title}</h2>
            <span className="text-xs text-slate-400 font-mono">{RESTORE_POINT_BENCHMARK_3.timestamp} • {RESTORE_POINT_BENCHMARK_3.creator}</span>
          </div>
        </div>

        <button
          onClick={() => alert(`تصدير توثيق نقطة الاستعادة رقم 3 Hash: ${RESTORE_POINT_BENCHMARK_3.hash}`)}
          className="py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-emerald-300 font-bold border border-slate-800 rounded-xl text-xs flex items-center gap-2 cursor-pointer shrink-0"
        >
          <Download size={16} />
          <span>تصدير ملف التوثيق (.json)</span>
        </button>
      </div>

      <p className="text-xs text-slate-300 leading-relaxed">
        {RESTORE_POINT_BENCHMARK_3.description}
      </p>

      {/* Payload Grid */}
      <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80 font-mono text-xs text-slate-300 space-y-2">
        <div className="flex justify-between border-b border-slate-900 pb-2">
          <span className="text-slate-400">كود التشفير الرقمي (Verification Hash):</span>
          <strong className="text-amber-300 font-bold select-all">{RESTORE_POINT_BENCHMARK_3.hash}</strong>
        </div>

        <div className="pt-2">
          <strong className="text-purple-300 block mb-1.5 font-sans font-bold text-xs">السياسات الأمنية المطبقة في هذا المرجع:</strong>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] font-sans">
            {RESTORE_POINT_BENCHMARK_3.configPayload.enforcedPolicies.map((pol: string, idx: number) => (
              <li key={idx} className="flex items-center gap-2 text-slate-300">
                <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                <span>{pol}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
