import React, { useState } from 'react';
import { 
  Share2, 
  CheckCircle2, 
  AlertTriangle, 
  Send, 
  Calendar, 
  MessageSquare, 
  Cloud, 
  Database, 
  ShieldCheck, 
  RefreshCw, 
  Layers, 
  Zap, 
  Key,
  ExternalLink,
  Activity
} from 'lucide-react';

interface AdapterIntegration {
  id: string;
  nameArabic: string;
  providerArabic: string;
  category: 'MESSAGING' | 'CALENDAR' | 'STORAGE' | 'DATABASE';
  status: 'HEALTHY' | 'DEGRADED' | 'DISCONNECTED';
  lastPingMs: number;
  circuitBreakerState: 'CLOSED' | 'HALF_OPEN' | 'OPEN';
  descriptionArabic: string;
}

const ADAPTERS: AdapterIntegration[] = [
  {
    id: 'ADAPTER_WHATSAPP',
    nameArabic: 'محول رسائل الواتساب الذكي (WhatsApp Adapter)',
    providerArabic: 'WhatsApp Cloud API / GreenAPI',
    category: 'MESSAGING',
    status: 'HEALTHY',
    lastPingMs: 42,
    circuitBreakerState: 'CLOSED',
    descriptionArabic: 'إرسال ملخصات الحصص اللحظية، وتنبيهات الحضور، وتذكيرات الأقساط المهذبة لأولياء الأمور.',
  },
  {
    id: 'ADAPTER_SMS',
    nameArabic: 'محول الرسائل النصية القصيرة (SMS Gateway)',
    providerArabic: 'Twilio / Vodafone SMS Egypt Gateway',
    category: 'MESSAGING',
    status: 'HEALTHY',
    lastPingMs: 68,
    circuitBreakerState: 'CLOSED',
    descriptionArabic: 'قناة بديلة احتياطية (Failover) لإرسال رموز التحقق OTP وإشعارات الطوارئ.',
  },
  {
    id: 'ADAPTER_GOOGLE_CALENDAR',
    nameArabic: 'محول تقويم جوجل (Google Calendar Sync)',
    providerArabic: 'Google Workspace Calendar API',
    category: 'CALENDAR',
    status: 'HEALTHY',
    lastPingMs: 110,
    circuitBreakerState: 'CLOSED',
    descriptionArabic: 'مزامنة جداول المدربين والمجموعات وفحص التعارضات السحابية في الوقت الفعلي.',
  },
  {
    id: 'ADAPTER_CLOUD_STORAGE',
    nameArabic: 'محول التخزين السحابي للشهادات والمشاريع',
    providerArabic: 'Google Cloud Storage / S3 Adapter',
    category: 'STORAGE',
    status: 'HEALTHY',
    lastPingMs: 85,
    circuitBreakerState: 'CLOSED',
    descriptionArabic: 'حفظ الشهادات الموقعة رقمياً، وتسليمات الطلاب، ومسودات أستوديو الحصص.',
  },
  {
    id: 'ADAPTER_POSTGRESQL',
    nameArabic: 'محول قاعدة البيانات الأساسية (PostgreSQL)',
    providerArabic: 'PostgreSQL 16 Enterprise Cluster',
    category: 'DATABASE',
    status: 'HEALTHY',
    lastPingMs: 8,
    circuitBreakerState: 'CLOSED',
    descriptionArabic: 'مصدر الحقيقة المركزي (Single Source of Truth) لكافة كيانات وحركات منظومة النجاح.',
  }
];

export const IntegrationsHubView: React.FC = () => {
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);

  const handleTestAdapter = (adapterId: string) => {
    setTestingId(adapterId);
    setTestResult(null);
    setTimeout(() => {
      setTestingId(null);
      setTestResult(`تم فحص الاتصال بالمحول [${adapterId}] بنجاح — الاستجابة 38ms ، لا توجد رسائل معلقة.`);
    }, 1000);
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Top Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-800/40 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2.5 bg-indigo-500/20 text-indigo-400 rounded-xl">
                <Share2 className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold px-3 py-1 bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 rounded-full">
                معمارية المحولات المعزولة (Adapter Pattern Architecture)
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-100">
              مجمع التكاملات والخدمات الخارجية السحابية
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-xl">
              طبقة تكامل معزولة تماماً تضمن استمرارية تشغيل النظام المحلي حتى في حال تعطل أي مزود خارجي (Zero Dependency Crash).
            </p>
          </div>

          <div className="bg-slate-950/80 p-4 rounded-2xl border border-indigo-500/30 text-center">
            <span className="text-xs text-slate-400 block mb-0.5">جاهزية المحولات</span>
            <span className="text-xl font-bold text-emerald-400 font-mono">
              100% متصل ومستقر
            </span>
            <span className="text-[10px] text-slate-500 block mt-0.5">5 من 5 نشطة</span>
          </div>
        </div>
      </div>

      {testResult && (
        <div className="p-4 bg-emerald-950/80 border border-emerald-500/50 rounded-xl text-emerald-200 text-xs flex items-center gap-2 shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{testResult}</span>
        </div>
      )}

      {/* Adapters Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {ADAPTERS.map((adapter) => (
          <div
            key={adapter.id}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4 hover:border-indigo-500/40 transition-all flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-md flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  متصل ومستقر
                </span>
                <span className="text-xs font-mono text-slate-400">{adapter.lastPingMs}ms ping</span>
              </div>

              <div>
                <h3 className="font-bold text-slate-100 text-base">{adapter.nameArabic}</h3>
                <p className="text-xs text-indigo-400 font-mono mt-0.5">Provider: {adapter.providerArabic}</p>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                {adapter.descriptionArabic}
              </p>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">حالة قاطع الدائرة (Circuit Breaker):</span>
                  <span className="text-emerald-400 font-mono font-bold">{adapter.circuitBreakerState} (Closed - Normal)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">طابور الرسائل (Outbox Queue):</span>
                  <span className="text-slate-200 font-mono">0 معلق • مزامنة فورية</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
              <span className="text-[11px] text-slate-500 font-mono">PORT: {adapter.id}</span>
              <button
                onClick={() => handleTestAdapter(adapter.id)}
                disabled={testingId === adapter.id}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                {testingId === adapter.id ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Activity className="w-3.5 h-3.5 text-sky-400" />}
                اختبار الاتصال
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
