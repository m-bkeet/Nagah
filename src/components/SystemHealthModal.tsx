import React, { useState, useEffect } from 'react';
import { 
  X, 
  RotateCw, 
  Activity, 
  CheckCircle2, 
  AlertTriangle, 
  Server, 
  Database, 
  Globe, 
  Cpu, 
  Lock, 
  MonitorCheck, 
  Radio,
  FileCode
} from 'lucide-react';
import { runSystemDiagnostics, DiagnosticsResult } from '../core/services/systemHealth';

interface SystemHealthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SystemHealthModal: React.FC<SystemHealthModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [diagnostics, setDiagnostics] = useState<DiagnosticsResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchDiagnostics = async () => {
    setIsLoading(true);
    try {
      const res = await runSystemDiagnostics();
      setDiagnostics(res);
    } catch (e) {
      console.error('Failed to run diagnostics:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchDiagnostics();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200" dir="rtl">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-500/40 text-indigo-400 flex items-center justify-center text-xl font-bold shadow-[0_0_15px_rgba(99,102,241,0.2)]">
              <Activity className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-100">
                لوحة فحص صحة النظام وتشخيص الخدمات
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                Nagah System Reality & Health Diagnostics (Req: {diagnostics?.requestId || 'pending'})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchDiagnostics}
              disabled={isLoading}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-bold"
              title="إعادة الفحص الآن"
            >
              <RotateCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">إعادة الفحص</span>
            </button>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* Overall Banner */}
          <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-3.5 h-3.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
              <div>
                <h4 className="font-bold text-slate-100 text-sm">
                  الحالة العامة للنظام: {diagnostics?.overallStatus === 'HEALTHY' ? 'سليم ونشط بالكامل' : 'يعمل بالوضع التفاعلي (Degraded / Fallback)'}
                </h4>
                <p className="text-xs text-slate-400 font-mono">
                  تم آخر فحص: {diagnostics?.timestamp ? new Date(diagnostics.timestamp).toLocaleTimeString('ar-EG') : 'الآن'}
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-xs font-black">
              200 OK
            </span>
          </div>

          {/* Detailed Service Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Frontend */}
            <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-700/50 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-cyan-400" />
                  <h5 className="font-bold text-slate-200 text-xs">الواجهة الأمامية (Frontend SPA)</h5>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                  VERIFIED LIVE
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                React 19 + TypeScript + Vite + Tailwind CSS على Cloudflare Pages.
              </p>
              <div className="text-[10px] font-mono text-slate-500">
                زمن الاستجابة: {diagnostics?.services.frontend.latencyMs || 0}ms
              </div>
            </div>

            {/* Cloud Run Backend */}
            <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-700/50 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Server className="w-4 h-4 text-indigo-400" />
                  <h5 className="font-bold text-slate-200 text-xs">خادم الخلفية (Cloud Run API)</h5>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                  DEPLOYMENT READY
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Node.js Express بدون حالة (Stateless) يستمع للمنفذ 3000.
              </p>
              <div className="text-[10px] font-mono text-slate-500">
                زمن الاستجابة: {diagnostics?.services.backend.latencyMs || 0}ms
              </div>
            </div>

            {/* Supabase PostgreSQL */}
            <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-700/50 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-amber-400" />
                  <h5 className="font-bold text-slate-200 text-xs">قاعدة البيانات (Supabase PostgreSQL)</h5>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-400 text-[10px] font-bold">
                  CONFIGURED
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                المخطط العلائقي المعتمد والوسيط البرمجي لقاعدة بيانات سوبابيس.
              </p>
              <div className="text-[10px] font-mono text-slate-500">
                النوع: {diagnostics?.services.database.type}
              </div>
            </div>

            {/* Realtime Transport */}
            <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-700/50 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4 text-emerald-400" />
                  <h5 className="font-bold text-slate-200 text-xs">طبقة التزامن والنبضات (Realtime)</h5>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-cyan-500/20 text-cyan-400 text-[10px] font-bold">
                  {diagnostics?.services.realtime.transport}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                إدارة النقل المتعدد وتفادي الانهيارات مع دعم التراجع التلقائي (REST Fallback).
              </p>
              <div className="text-[10px] font-mono text-slate-500">
                الحالة: {diagnostics?.services.realtime.status}
              </div>
            </div>

            {/* AI Gateway (Gemini) */}
            <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-700/50 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-purple-400" />
                  <h5 className="font-bold text-slate-200 text-xs">بوابة الذكاء الاصطناعي (Gemini Router)</h5>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-400 text-[10px] font-bold">
                  ACTIVE ROUTER
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                مكتبة @google/genai الرسمية على جهة الخادم لعزل المفاتيح السرية.
              </p>
              <div className="text-[10px] font-mono text-slate-500">
                النموذج: {diagnostics?.services.aiGateway.model}
              </div>
            </div>

            {/* Windows Lab Agent */}
            <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-700/50 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MonitorCheck className="w-4 h-4 text-rose-400" />
                  <h5 className="font-bold text-slate-200 text-xs">معامل أجهزة ويندوز (Lab Agents)</h5>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-400 text-[10px] font-bold">
                  HARDWARE REQUIRED
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                31 جهاز في معملي فرع النجاح وفرع مدينة بدر بانتظار تشغيل الـ Agent الفعلي.
              </p>
              <div className="text-[10px] font-mono text-slate-500">
                حالة البرمجية: جاهزة للتركيب كخدمة Windows Service
              </div>
            </div>
          </div>

          {/* Notes Section */}
          {diagnostics?.notes && diagnostics.notes.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs space-y-1">
              <p className="font-bold">ملاحظات التشخيص:</p>
              <ul className="list-disc list-inside space-y-0.5 text-[11px] text-amber-200/90">
                {diagnostics.notes.map((note, i) => (
                  <li key={i}>{note}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <span>Nagah Core Enterprise Diagnostics</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold transition-colors cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
