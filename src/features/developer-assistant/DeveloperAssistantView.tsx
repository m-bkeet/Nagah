import React, { useState } from 'react';
import { 
  Terminal, 
  Sparkles, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  Layers, 
  Code, 
  RefreshCw, 
  Play, 
  RotateCcw, 
  Save, 
  GitBranch,
  Cpu,
  ChevronRight
} from 'lucide-react';

export const DeveloperAssistantView: React.FC = () => {
  const [developerPrompt, setDeveloperPrompt] = useState('أضف فلترًا سريعًا حسب الفرع في شاشة تقارير الحضور وحفظ التفضيل محلياً');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<{
    status: 'APPROVED' | 'REQUIRES_CONFIRMATION' | 'BLOCKED';
    impactSummary: string;
    affectedModules: string[];
    domainViolations: string[];
    diffCode: string;
  } | null>({
    status: 'APPROVED',
    impactSummary: 'تعديل آمن على مستوى الـ UI State والتفضيلات دون لمس خادم PostgreSQL أو خرق عقود النطاق Domain Lock v3.',
    affectedModules: ['src/features/report-factory/ReportFactoryView.tsx', 'src/core/design-system/Tabs.tsx'],
    domainViolations: [],
    diffCode: `+ const [branchFilter, setBranchFilter] = useState<'ALL' | 'BRANCH_NAGAH' | 'BRANCH_BADR'>('ALL');\n+ // UI Preference persisted in localStorage with zero server mutations`
  });

  const [activeCheckTab, setActiveCheckTab] = useState<'ASSISTANT' | 'DOCTOR' | 'SNAPSHOTS'>('ASSISTANT');
  const [snapshotCount, setSnapshotCount] = useState(3);
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);

  const handleRunAnalysis = () => {
    if (!developerPrompt.trim()) return;
    setIsAnalyzing(true);
    setAppliedNotice(null);
    setTimeout(() => {
      setIsAnalyzing(false);
      if (developerPrompt.includes('قاعدة بيانات') || developerPrompt.includes('schema') || developerPrompt.includes('backend')) {
        setAnalysisResult({
          status: 'REQUIRES_CONFIRMATION',
          impactSummary: 'المقترح يتضمن تغييرات معمارية. تم تفعيل فحص الطبيب المعماري (Architecture Doctor) لضمان عدم ازدواجية المصادر.',
          affectedModules: ['src/types/database.ts', 'docs/architecture/ARCHITECTURE.md'],
          domainViolations: ['تنبيه: PostgreSQL هو مصدر الحقيقة الوحيد المعتمد'],
          diffCode: `// Architecture Guard Notice: Relational SOT Enforced.`
        });
      } else {
        setAnalysisResult({
          status: 'APPROVED',
          impactSummary: 'تم تحليل الأمر بنجاح. لا توجد أي مخالفات لضوابط التصميم أو الأمان.',
          affectedModules: ['src/features/dashboard/DashboardOverview.tsx'],
          domainViolations: [],
          diffCode: `+ // Applied visual token adjustment safely`
        });
      }
    }, 1000);
  };

  const handleApplyChange = () => {
    setAppliedNotice('تم تطبيق التعديل بنجاح بعد إنشاء نقطة استرجاع (Snapshot #04) وفحص خلو الشيفرة من الأخطاء.');
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 border border-indigo-800/40 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2.5 bg-indigo-500/100/20 text-indigo-400 rounded-xl">
                <Terminal className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold px-3 py-1 bg-indigo-500/100/10 text-indigo-300 border border-indigo-500/30 rounded-full">
                مساعد المطور الذكي وطبيب المعمارية (AI Developer Copilot & Architecture Doctor)
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-100">
              بيئة التطوير والتحكم المعماري بالذكاء الاصطناعي
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-xl">
              توجيه المنظومة بالأوامر اللغوية الطبيعية مع الفحص المعماري الصارم، وتوليد الفروقات (Diff Preview)، وحماية ميثاق النطاق Domain Lock v3.
            </p>
          </div>

          <div className="bg-slate-950/80 p-4 rounded-2xl border border-indigo-500/30 text-center">
            <span className="text-xs text-slate-400 block mb-0.5">حالة الطبيب المعماري</span>
            <span className="text-xl font-bold text-emerald-400 font-mono">
              100% HEALTHY
            </span>
            <span className="text-[10px] text-slate-500 block mt-0.5">0 Violations Detected</span>
          </div>
        </div>
      </div>

      {appliedNotice && (
        <div className="p-4 bg-emerald-950/80 border border-emerald-500/50 rounded-xl text-emerald-200 text-xs flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{appliedNotice}</span>
          </div>
          <span className="text-[10px] font-mono text-emerald-300 bg-emerald-900/60 px-2.5 py-1 rounded">
            Build Status: Green
          </span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-800 overflow-x-auto gap-2">
        <button
          onClick={() => setActiveCheckTab('ASSISTANT')}
          className={`px-5 py-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeCheckTab === 'ASSISTANT'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/100/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          المساعد البرمجي اللغوي (Natural Language Coder)
        </button>

        <button
          onClick={() => setActiveCheckTab('DOCTOR')}
          className={`px-5 py-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeCheckTab === 'DOCTOR'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/100/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          طبيب المعمارية وحارس النطاق (Architecture Doctor)
        </button>

        <button
          onClick={() => setActiveCheckTab('SNAPSHOTS')}
          className={`px-5 py-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeCheckTab === 'SNAPSHOTS'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/100/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <GitBranch className="w-4 h-4" />
          نقاط الاسترجاع والتراجع (Rollback Engine)
        </button>
      </div>

      {/* TAB 1: ASSISTANT */}
      {activeCheckTab === 'ASSISTANT' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Prompt Box */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
            <h3 className="font-bold text-slate-100 text-base flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" />
              أمر التطوير الطبيعي (Natural Language Prompt)
            </h3>

            <div className="space-y-2">
              <label className="text-xs text-slate-400 block">اكتب ما ترغب في تعديله أو إضافته في المنظومة:</label>
              <textarea
                value={developerPrompt}
                onChange={(e) => setDeveloperPrompt(e.target.value)}
                rows={3}
                className="w-full p-3.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500 leading-relaxed resize-none"
              />
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <span className="text-slate-500 self-center">أمثلة سريعة:</span>
              {[
                'أضف فلترًا سريعًا حسب الفرع',
                'اجعل الترتيب بالاسم افتراضيًا في لوحة الطلاب',
                'أضف زر تصدير PDF في بطاقة المتدرب'
              ].map((ex, i) => (
                <button
                  key={i}
                  onClick={() => setDeveloperPrompt(ex)}
                  className="px-2.5 py-1 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-lg border border-slate-800 text-[11px]"
                >
                  {ex}
                </button>
              ))}
            </div>

            <button
              onClick={handleRunAnalysis}
              disabled={isAnalyzing}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500/100 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-amber-300" />
                  <span>جاري تحليل الأثر وفحص ميثاق النطاق...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>تحليل الأثر وتوليد الفروقات (Analyze & Diff)</span>
                </>
              )}
            </button>
          </div>

          {/* Analysis & Diff Box */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-bold text-slate-300">نتيجة فحص الأمان المعماري</span>
                <span className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                  analysisResult?.status === 'APPROVED'
                    ? 'bg-emerald-500/100/20 text-emerald-400 border border-emerald-500/40'
                    : 'bg-amber-500/100/20 text-amber-400 border border-amber-500/40'
                }`}>
                  {analysisResult?.status === 'APPROVED' ? 'مصرح به (Safe To Apply)' : 'يتطلب مراجعة إضافية'}
                </span>
              </div>

              {analysisResult && (
                <div className="space-y-3 text-xs">
                  <p className="text-slate-300 leading-relaxed bg-slate-950 p-3 rounded-xl border border-slate-800">
                    {analysisResult.impactSummary}
                  </p>

                  <div>
                    <span className="text-slate-400 block font-semibold mb-1">الملفات المتأثرة:</span>
                    <div className="space-y-1 font-mono text-[11px] text-indigo-300">
                      {analysisResult.affectedModules.map((m, idx) => (
                        <div key={idx} className="bg-slate-950 px-2.5 py-1 rounded border border-slate-800/80">
                          {m}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-400 block font-semibold mb-1">معاينة الشيفرة (Diff Preview):</span>
                    <pre className="p-3 bg-slate-950 rounded-xl border border-slate-800 font-mono text-[11px] text-emerald-400 overflow-x-auto whitespace-pre-wrap">
                      {analysisResult.diffCode}
                    </pre>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
              <button
                onClick={handleApplyChange}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500/100 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/30"
              >
                <Save className="w-4 h-4" />
                تطبيق التعديل وحفظ نقطة الاسترجاع
              </button>

              <span className="text-[11px] text-slate-500">ميزة الحماية الذاتية</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DOCTOR */}
      {activeCheckTab === 'DOCTOR' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div>
            <h3 className="font-bold text-slate-100 text-base flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              تقرير الفحص الصحي الشامل للمنظومة (Architecture Health Diagnostic)
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              مراجعة دائمة لعقود التكامل وعزل الخدمات الخارجية ومصدر الحقيقة الواحد PostgreSQL.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                title: 'ميثاق النطاق (Domain Lock v3)',
                status: 'PASSED',
                desc: 'كل المكونات ملتزمة بالمخططات المعمارية المعتمدة وممنوع إنشاء هياكل عشوائية.'
              },
              {
                title: 'عزل الذكاء الاصطناعي (AI Backend Isolation)',
                status: 'PASSED',
                desc: 'مفاتيح API والمكالمات الحساسة تتم حصرياً عبر البروكسي الخلفي دون كشفها للمتصفح.'
              },
              {
                title: 'أمان المعمل المحلي (Local Edge Gateway Protocol)',
                status: 'PASSED',
                desc: 'معامل الحاسب تعمل بنظام Offline-First مع طابور مزامنة مشفر عند توفر الاتصال.'
              },
              {
                title: 'التصفير المالي المشفر (Immutable Financial Vault)',
                status: 'PASSED',
                desc: 'التصفير لا يحذف السجلات بل يغلق الفترة المالية برقم تدقيق وبصمة SHA256 غير قابلة للتعديل.'
              }
            ].map((check, idx) => (
              <div key={idx} className="p-5 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-100">{check.title}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/100/20 text-emerald-300 font-bold border border-emerald-500/30">
                    {check.status} ✓
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{check.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SNAPSHOTS */}
      {activeCheckTab === 'SNAPSHOTS' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-100 text-base">سجل نقاط الاسترجاع (Restore Points & Rollbacks)</h3>
              <p className="text-xs text-slate-400 mt-0.5">إمكانية العودة لأي حالة سابقة للمنظومة بنقرة واحدة</p>
            </div>
            <span className="text-xs font-mono text-indigo-400 bg-indigo-950 px-3 py-1 rounded-lg border border-indigo-500/30">
              {snapshotCount} Snapshots Stored
            </span>
          </div>

          <div className="space-y-3">
            {[
              { id: 'SNAP-03', title: 'توسعة مركز القيادة وأجهزة المعامل', timestamp: 'اليوم — 02:15 م', author: 'Super Admin', isCurrent: true },
              { id: 'SNAP-02', title: 'اعتماد شاشات ولي الأمر والطلاب والماليات', timestamp: 'اليوم — 11:30 ص', author: 'AI Architect' },
              { id: 'SNAP-01', title: 'تأسيس ميثاق النطاق الأساسي وتوليد التصاميم', timestamp: 'أمس — 09:00 م', author: 'System' }
            ].map((snap) => (
              <div key={snap.id} className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <GitBranch className="w-4 h-4 text-indigo-400" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-100">{snap.title}</span>
                      {snap.isCurrent && (
                        <span className="text-[10px] bg-emerald-500/100/20 text-emerald-300 px-2 py-0.5 rounded font-semibold">
                          الحالة الحالية
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500 font-mono">
                      {snap.id} • {snap.timestamp} • بواسطة {snap.author}
                    </span>
                  </div>
                </div>

                {!snap.isCurrent && (
                  <button
                    onClick={() => setAppliedNotice(`تم التراجع بنجاح إلى نقطة الاسترجاع [${snap.id}].`)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-semibold flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                    استرجاع هذه الحالة
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
