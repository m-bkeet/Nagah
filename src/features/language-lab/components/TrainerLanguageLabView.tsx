import React, { useState } from 'react';
import {
  Users,
  Sparkles,
  Award,
  BookOpen,
  Mic,
  Headphones,
  PenTool,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Plus,
  Send,
  BarChart3,
  BrainCircuit,
  Zap,
  ChevronRight,
  HelpCircle,
  FileText,
  Volume2,
  Code2,
  Radio,
  Layers,
  Filter,
  Check
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { LanguageLabCore, GroupLanguageAnalytics, LanguageActivityAssignment } from '../core/LanguageLabCore';
import { SkillType, CefrLevel } from '../LanguageLabView';
import { useLanguage } from '../../../core/i18n/LanguageContext';
import { useToast } from '../../../core/notifications/ToastContext';

interface TrainerLanguageLabViewProps {
  trainerCode?: string;
  trainerName?: string;
}

export const TrainerLanguageLabView: React.FC<TrainerLanguageLabViewProps> = ({
  trainerCode = 'T001',
  trainerName = 'م. عصام عبدالرحيم'
}) => {
  const { isRTL, dir } = useLanguage();
  const { celebrate, success } = useToast();
  const [selectedGroupCode, setSelectedGroupCode] = useState('G-AI-101');
  const [analytics, setAnalytics] = useState<GroupLanguageAnalytics>(() =>
    LanguageLabCore.getSampleGroupAnalytics(selectedGroupCode)
  );

  const [assignments, setAssignments] = useState<LanguageActivityAssignment[]>(() =>
    LanguageLabCore.getSampleAssignments()
  );

  const [activeTab, setActiveTab] = useState<
    'GROUP_ANALYTICS' | 'ACTIVITY_GENERATOR' | 'QUESTION_GENERATOR' | 'ASSIGNMENTS_QUEUE' | 'LIVE_STUDIO_DISPATCH'
  >('GROUP_ANALYTICS');

  // AI Activity Generator Form State
  const [generatorPrompt, setGeneratorPrompt] = useState(
    'أنشئ نشاط Speaking لطلاب B1 عن مقابلة عمل في مجال البرمجة والذكاء الاصطناعي'
  );
  const [isGeneratingActivity, setIsGeneratingActivity] = useState(false);
  const [generatedActivity, setGeneratedActivity] = useState<{
    title: string;
    targetSkill: SkillType;
    cefrLevel: CefrLevel;
    instruction: string;
    expectedErrors: string[];
    remedialAdvice: string;
  } | null>(null);

  // New Activity Assignment Form State
  const [newTitle, setNewTitle] = useState('');
  const [newSkill, setNewSkill] = useState<SkillType>('SPEAKING');
  const [newCefr, setNewCefr] = useState<CefrLevel>('B1');
  const [newDueDate, setNewDueDate] = useState('غداً 08:00 م');
  const [newXp, setNewXp] = useState(150);

  // Handle Generate Activity
  const handleGenerateActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!generatorPrompt.trim()) return;
    setIsGeneratingActivity(true);
    setTimeout(() => {
      setIsGeneratingActivity(false);
      setGeneratedActivity({
        title: 'نشاط التحدث: شرح التعامل مع الأخطاء Exceptions في بايثون',
        targetSkill: 'SPEAKING',
        cefrLevel: 'B1',
        instruction: 'قم بتسجيل فيديو مدته 90 ثانية تشرح فيه كيف يتعامل البرمجي مع try/except باللغة الإنجليزية.',
        expectedErrors: [
          'عدم نطق حرف t الساكن في Exception',
          'الارتباك بين Past Tense و Present Tense أثناء الشرح'
        ],
        remedialAdvice: 'أنصح الطلاب الضعفاء في النطق بمراجعة بطاقات الـ Vocab 5 دقائق قبل التسجيل.'
      });
      confetti({ particleCount: 30, spread: 50 });
    }, 1000);
  };

  // Handle Create & Assign
  const handleCreateAssignment = () => {
    if (!newTitle.trim()) return;
    const item: LanguageActivityAssignment = {
      id: `LA-${Math.floor(100 + Math.random() * 900)}`,
      title: newTitle,
      targetSkill: newSkill,
      cefrLevel: newCefr,
      groupCode: selectedGroupCode,
      dueDate: newDueDate,
      xpReward: newXp,
      instruction: 'نشاط مكلف من قبل المدرب عبر معمل اللغات.',
      assignedByTrainerName: trainerName,
      status: 'PENDING'
    };
    setAssignments(prev => [item, ...prev]);
    setNewTitle('');
    confetti({ particleCount: 25, spread: 40 });
  };

  return (
    <div className="space-y-5 font-sans text-slate-100" dir={dir}>
      {/* TOP TRAINER BANNER */}
      <div className="bg-gradient-to-r from-[#0f172a] via-[#132042] to-[#0f172a] p-4 sm:p-5 rounded-2xl border border-indigo-500/30 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 text-indigo-400 flex items-center justify-center font-bold">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-white">{trainerName}</h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
                مدرب معتمد • معمل اللغات
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              إدارة الأنشطة اللغوية للمجموعات، التوليد بالذكاء الاصطناعي، وتحليل أداء الطلاب
            </p>
          </div>
        </div>

        {/* Group Selector */}
        <div className="flex items-center gap-2 bg-slate-900 p-2 rounded-xl border border-slate-800 self-stretch sm:self-auto">
          <Filter className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="text-xs font-bold text-slate-400 shrink-0">المجموعة:</span>
          <select
            value={selectedGroupCode}
            onChange={e => setSelectedGroupCode(e.target.value)}
            className="bg-[#131b2f] border border-slate-700 text-xs font-bold text-white rounded-lg px-2.5 py-1 focus:outline-none"
          >
            <option value="G-AI-101">مجموعة السبت (الذكاء الاصطناعي G-101)</option>
            <option value="G-PY-202">مجموعة الأحد (بايثون المتقدم G-202)</option>
          </select>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar border-b border-slate-800">
        {[
          { id: 'GROUP_ANALYTICS', label: 'تحليل المجموعة والتقسيم الذكي', icon: BarChart3 },
          { id: 'ACTIVITY_GENERATOR', label: 'صانع الأنشطة (AI Activity)', icon: Sparkles },
          { id: 'QUESTION_GENERATOR', label: 'مولد الأسئلة الذكي', icon: BrainCircuit },
          { id: 'ASSIGNMENTS_QUEUE', label: 'التكليفات والواجبات', icon: FileText },
          { id: 'LIVE_STUDIO_DISPATCH', label: 'إرسال للحصة المباشرة', icon: Radio }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
                isActive
                  ? 'bg-amber-500 text-slate-950 font-black shadow-md'
                  : 'bg-[#131b2f] text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-slate-950' : 'text-amber-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* 1. GROUP ANALYTICS & AI TIERING */}
      {/* ========================================================================= */}
      {activeTab === 'GROUP_ANALYTICS' && (
        <div className="space-y-5">
          {/* Average Skill Scores Card */}
          <div className="bg-[#0b1329] border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
              <BarChart3 className="w-4 h-4 text-amber-400" />
              <span>متوسط مهارات المجموعة ({analytics.groupName})</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
              {[
                { label: 'التحدث', score: analytics.skillAverages.speaking, color: 'text-amber-400' },
                { label: 'الاستماع', score: analytics.skillAverages.listening, color: 'text-cyan-400' },
                { label: 'القراءة', score: analytics.skillAverages.reading, color: 'text-emerald-400' },
                { label: 'الكتابة', score: analytics.skillAverages.writing, color: 'text-purple-400' },
                { label: 'النطق', score: analytics.skillAverages.pronunciation, color: 'text-pink-400' }
              ].map((s, idx) => (
                <div key={idx} className="p-3 bg-[#131b2f] border border-slate-800 rounded-xl space-y-1">
                  <span className="text-[11px] text-slate-400 font-bold block">{s.label}</span>
                  <span className={`text-base font-black ${s.color}`}>{s.score}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* AI Group Analyzer Tier Categories */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Category 1: Needs Support */}
            <div className="bg-[#0b1329] border border-rose-500/30 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  <span>يحتاجون دعم علاجى ({analytics.tierDistribution.needsSupport.length})</span>
                </span>
                <span className="text-[10px] bg-rose-950 text-rose-300 px-2 py-0.5 rounded-full border border-rose-800">
                  Needs Support
                </span>
              </div>
              <div className="space-y-2">
                {analytics.tierDistribution.needsSupport.map((st, idx) => (
                  <div key={idx} className="p-2.5 bg-[#131b2f] border border-slate-800 rounded-xl text-xs space-y-1">
                    <span className="font-bold text-white block">{st.name} ({st.studentCode})</span>
                    <span className="text-slate-400 text-[11px] block">{st.reason}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Category 2: Advanced */}
            <div className="bg-[#0b1329] border border-emerald-500/30 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>متميزون ومتقدمون ({analytics.tierDistribution.advanced.length})</span>
                </span>
                <span className="text-[10px] bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-800">
                  Advanced
                </span>
              </div>
              <div className="space-y-2">
                {analytics.tierDistribution.advanced.map((st, idx) => (
                  <div key={idx} className="p-2.5 bg-[#131b2f] border border-slate-800 rounded-xl text-xs space-y-1">
                    <span className="font-bold text-white block">{st.name} ({st.studentCode})</span>
                    <span className="text-slate-400 text-[11px] block">{st.reason}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. AI ACTIVITY GENERATOR */}
      {/* ========================================================================= */}
      {activeTab === 'ACTIVITY_GENERATOR' && (
        <div className="bg-[#0b1329] border border-slate-800 rounded-2xl p-5 space-y-4 max-w-2xl mx-auto">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-extrabold text-white">صانع الأنشطة بالذكاء الاصطناعي (AI Activity Generator)</h3>
          </div>

          <form onSubmit={handleGenerateActivity} className="space-y-3">
            <label className="text-xs font-bold text-slate-300 block">اكتب وصف النشاط المطلوب للذكاء الاصطناعي:</label>
            <textarea
              rows={3}
              value={generatorPrompt}
              onChange={e => setGeneratorPrompt(e.target.value)}
              className="w-full bg-[#131b2f] border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              disabled={isGeneratingActivity}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-all cursor-pointer shadow-lg flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isGeneratingActivity ? 'جاري بناء النشاط والتوجيهات...' : 'توليد النشاط بالذكاء الاصطناعي'}</span>
            </button>
          </form>

          {generatedActivity && (
            <div className="p-4 bg-[#131b2f] border border-amber-500/40 rounded-xl space-y-3">
              <h4 className="text-xs font-bold text-amber-300">{generatedActivity.title}</h4>
              <p className="text-xs text-slate-200">{generatedActivity.instruction}</p>
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-slate-400 block">الأخطاء التوقعة عند الطلاب:</span>
                {generatedActivity.expectedErrors.map((err, idx) => (
                  <span key={idx} className="block text-xs text-rose-300">• {err}</span>
                ))}
              </div>
              <button
                onClick={() => {
                  setNewTitle(generatedActivity.title);
                  setActiveTab('ASSIGNMENTS_QUEUE');
                }}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                اعتماد وتكليف المجموعة بالنشاط
              </button>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. ASSIGNMENTS QUEUE */}
      {/* ========================================================================= */}
      {activeTab === 'ASSIGNMENTS_QUEUE' && (
        <div className="space-y-5">
          {/* Create Form */}
          <div className="bg-[#0b1329] border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
              <Plus className="w-4 h-4 text-amber-400" />
              <span>إضافة وتكليف نشاط لغوي جديد</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                placeholder="عنوان النشاط..."
                className="bg-[#131b2f] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              />
              <select
                value={newSkill}
                onChange={e => setNewSkill(e.target.value as any)}
                className="bg-[#131b2f] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              >
                <option value="SPEAKING">تحدث Speaking</option>
                <option value="LISTENING">استماع Listening</option>
                <option value="READING">قراءة Reading</option>
                <option value="WRITING">كتابة Writing</option>
                <option value="VOCABULARY">مصطلحات Vocab</option>
              </select>
              <button
                onClick={handleCreateAssignment}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl py-2 cursor-pointer shadow"
              >
                إرسال للطلاب
              </button>
            </div>
          </div>

          {/* List */}
          <div className="bg-[#0b1329] border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-white border-b border-slate-800 pb-2">التكليفات الحالية</h3>
            <div className="space-y-2">
              {assignments.map((item, idx) => (
                <div key={idx} className="p-3 bg-[#131b2f] border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-white block">{item.title}</span>
                    <span className="text-[11px] text-slate-400">موعد التسليم: {item.dueDate} • {item.xpReward} XP</span>
                  </div>
                  <span className="px-2.5 py-1 bg-amber-950 text-amber-300 rounded-full border border-amber-800 text-[10px] font-bold">
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. LIVE STUDIO DISPATCH */}
      {/* ========================================================================= */}
      {activeTab === 'LIVE_STUDIO_DISPATCH' && (
        <div className="bg-[#0b1329] border border-slate-800 rounded-2xl p-6 text-center space-y-4 max-w-xl mx-auto">
          <Radio className="w-10 h-10 text-amber-400 mx-auto animate-pulse" />
          <h3 className="text-base font-bold text-white">إرسال التحديات اللغوية المباشرة لـ Live Studio</h3>
          <p className="text-xs text-slate-300">
            يمكنك بث سؤال لغة تفاعلي أو مسابقة نطق سريعة مباشرة لشاشة الطلاب أثناء الحصة التفاعلية.
          </p>
          <button
            onClick={() => celebrate('تم إرسال التحدي اللغوي المباشر لشاشات الطلاب بنجاح! 🎙️⚡')}
            className="px-6 py-2.5 bg-amber-500 text-slate-950 font-bold text-xs rounded-xl cursor-pointer shadow-lg"
          >
            بث التحدي الآن للطلاب
          </button>
        </div>
      )}
    </div>
  );
};
