import React, { useState, useEffect } from 'react';
import {
  Headphones,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Award,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  PenTool,
  BrainCircuit,
  TrendingUp,
  Zap,
  ChevronRight,
  Globe,
  MessageSquare,
  BarChart3,
  RefreshCw,
  Clock,
  Check,
  X,
  GraduationCap,
  Trophy,
  Flame,
  Target,
  FileSpreadsheet,
  Send,
  HelpCircle,
  Layers,
  Code2,
  Cpu,
  Terminal,
  Activity,
  ArrowRight,
  Sparkle,
  Eye
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { LanguageCode, CefrLevel, SkillType } from '../LanguageLabView';
import { LanguageLabCore, StudentLanguageProfile } from '../core/LanguageLabCore';
import { useLanguage } from '../../../core/i18n/LanguageContext';

export interface StudentLanguageLabViewProps {
  studentCode?: string;
  studentName?: string;
  hasFullAccess?: boolean;
}

export const StudentLanguageLabView: React.FC<StudentLanguageLabViewProps> = ({
  studentCode = 'A001',
  studentName = 'أحمد محمود العطار',
  hasFullAccess = false,
}) => {
  const { isRTL, dir } = useLanguage();
  const [profile, setProfile] = useState<StudentLanguageProfile>(() =>
    LanguageLabCore.getSampleStudentProfile(studentCode)
  );

  const [activeTab, setActiveTab] = useState<
    | 'DASHBOARD'
    | 'PLACEMENT'
    | 'SPEAKING'
    | 'CONVERSATION'
    | 'LISTENING'
    | 'READING'
    | 'WRITING'
    | 'VOCABULARY'
    | 'TECHNICAL_ENGLISH'
  >('DASHBOARD');

  // Placement Test State
  const [placementStep, setPlacementStep] = useState(0);
  const [placementAnswers, setPlacementAnswers] = useState<number[]>([]);
  const [placementResult, setPlacementResult] = useState<CefrLevel | null>(null);

  // Speaking Ladder State
  const [speakingLadder, setSpeakingLadder] = useState<'WORD' | 'PHRASE' | 'SENTENCE' | 'DIALOGUE'>('SENTENCE');
  const [isRecording, setIsRecording] = useState(false);
  const [hasRecorded, setHasRecorded] = useState(false);
  const [isAnalyzingSpeech, setIsAnalyzingSpeech] = useState(false);
  const [speechResult, setSpeechResult] = useState<{
    accuracy: number;
    fluency: number;
    pronunciation: number;
    stress: number;
    intonation: number;
    feedback: string;
  } | null>(null);

  // AI Conversation Scenarios
  const [selectedScenario, setSelectedScenario] = useState<
    'JOB_INTERVIEW' | 'CODING_INTERVIEW' | 'PROJECT_PITCH' | 'CLIENT_CALL' | 'DAILY' | 'TRAVEL'
  >('CODING_INTERVIEW');

  const [convoMessages, setConvoMessages] = useState<
    { sender: 'AI' | 'STUDENT'; text: string; time: string; feedback?: string }[]
  >([
    {
      sender: 'AI',
      text: 'Hello Ahmed! Welcome to your AI Technical Interview Practice. Could you explain the difference between a list and a dictionary in Python?',
      time: '10:30 ص'
    }
  ]);
  const [convoInput, setConvoInput] = useState('');

  // Vocabulary Flashcards State
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [activeLeitnerBox, setActiveLeitnerBox] = useState<number>(1);

  // Writing Lab State
  const [writingInput, setWritingInput] = useState('');
  const [isAnalyzingWriting, setIsAnalyzingWriting] = useState(false);
  const [writingAnalysis, setWritingAnalysis] = useState<{
    score: number;
    grammarScore: number;
    vocabularyScore: number;
    clarityScore: number;
    feedback: string;
    corrections: { original: string; suggestion: string; reason: string }[];
  } | null>(null);

  // Sample Placement Questions
  const placementQuestions = [
    {
      q: 'Select the correct Python statement:',
      options: ['if x = 5:', 'if x == 5:', 'if x equals 5:', 'if (x is 5) then'],
      correct: 1
    },
    {
      q: 'Choose the correct word: "The developer _____ fixed the bug yesterday."',
      options: ['has', 'successfully', 'is', 'will'],
      correct: 1
    },
    {
      q: 'What is the synonym for "Algorithm"?',
      options: ['Database', 'Step-by-step procedure', 'Hardware component', 'Loop counter'],
      correct: 1
    }
  ];

  // Sample Vocab Deck (Technical & CEFR B1/B2)
  const vocabDeck = [
    {
      term: 'Algorithm',
      phonetic: '/ˈæl.ɡə.rɪ.ðəm/',
      arabic: 'خوارزمية - مجموعة خطوات منطقية لحل مشكلة',
      example: 'The AI algorithm processes millions of data points per second.',
      box: 1
    },
    {
      term: 'Recursion',
      phonetic: '/rɪˈkɜː.ʒən/',
      arabic: 'الاستدعاء الذاتي - استدعاء الدالة لنفسها داخل الكود',
      example: 'Recursion is frequently used in tree traversal and sorting.',
      box: 1
    },
    {
      term: 'Inheritance',
      phonetic: '/ɪnˈher.ɪ.təns/',
      arabic: 'الوراثة في البرمجة الكائنية OOP',
      example: 'Class Child inherits attributes from Class Parent.',
      box: 2
    },
    {
      term: 'Asynchronous',
      phonetic: '/eɪˈsɪŋ.krə.nəs/',
      arabic: 'غير متزامن - تنفيذ العمليات دون إيقاف الخيط الرئيسي',
      example: 'Use async and await keywords for non-blocking I/O operations.',
      box: 3
    }
  ];

  // Handle Recording Simulation
  const handleStartRecord = () => {
    setIsRecording(true);
    setHasRecorded(false);
    setSpeechResult(null);
    setTimeout(() => {
      setIsRecording(false);
      setHasRecorded(true);
      setIsAnalyzingSpeech(true);
      setTimeout(() => {
        setIsAnalyzingSpeech(false);
        setSpeechResult({
          accuracy: 94,
          fluency: 88,
          pronunciation: 91,
          stress: 86,
          intonation: 90,
          feedback: 'ممتاز جداً! مخارج الحروف واضحة. نطق مصطلح Python و Algorithm دقيق بدون أي تردد.'
        });
        confetti({ particleCount: 30, spread: 50 });
      }, 1200);
    }, 2500);
  };

  // Handle Send AI Conversation Message
  const handleSendConvo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!convoInput.trim()) return;
    const txt = convoInput.trim();
    const now = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });

    setConvoMessages(prev => [...prev, { sender: 'STUDENT', text: txt, time: now }]);
    setConvoInput('');

    setTimeout(() => {
      setConvoMessages(prev => [
        ...prev,
        {
          sender: 'AI',
          text: 'Great answer! Lists are ordered and mutable, while dictionaries store key-value pairs. Can you give a quick code snippet example?',
          time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
          feedback: 'تنويه لغوي لطيف: استخدمت زمن الماضي بشكل صحيح وصياغة الكلمات التقنية كانت متناسقة.'
        }
      ]);
    }, 800);
  };

  // Handle Writing Analysis
  const handleAnalyzeWriting = () => {
    if (!writingInput.trim()) return;
    setIsAnalyzingWriting(true);
    setTimeout(() => {
      setIsAnalyzingWriting(false);
      setWritingAnalysis({
        score: 87,
        grammarScore: 89,
        vocabularyScore: 92,
        clarityScore: 82,
        feedback: 'موضوع مكتوب بشكل ممتاز بأسلوب برمجي منظم. لاحظ ملاحظات التصحيح التعليمية أدناه لتطوير الأسلوب.',
        corrections: [
          {
            original: 'i creates a python function for calculate total',
            suggestion: 'I created a Python function to calculate the total',
            reason: 'استخدم زمن الماضي Created وتصحيح حرف الجر to calculate مع تكبير حرف I.'
          }
        ]
      });
      confetti({ particleCount: 25, spread: 40 });
    }, 1000);
  };

  return (
    <div className="space-y-5 font-sans text-slate-100 relative" dir={dir}>
      {!hasFullAccess && (
        <div className="absolute inset-0 z-50 rounded-2xl bg-slate-950/60 backdrop-blur-[3px] flex items-center justify-center p-4 border border-indigo-500/20 shadow-[inset_0_0_100px_rgba(0,0,0,0.8)]">
          <div className="bg-slate-900 border-2 border-indigo-500/30 p-8 rounded-3xl max-w-lg text-center shadow-2xl relative overflow-hidden">
            <div className="absolute -top-10 -left-10 w-40 h-40 bg-indigo-500/20 blur-[50px] rounded-full pointer-events-none" />
            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-amber-500/10 blur-[50px] rounded-full pointer-events-none" />
            
            <div className="w-20 h-20 bg-indigo-500/10 rounded-full flex items-center justify-center mx-auto mb-5 border border-indigo-500/20">
              <Eye className="w-10 h-10 text-indigo-400" />
            </div>
            
            <h2 className="text-2xl font-black text-white mb-2">وضع المعاينة والربط المباشر</h2>
            <p className="text-sm text-slate-300 leading-relaxed font-semibold mb-6">
              معمل اللغات الذكي مقفل حالياً كدعاية للمسارات اللغوية. 
              <br/><br/>
              لا يفتح المعمل وتُتاح الخصائص التفاعلية للذكاء الاصطناعي إلا لكود الطالب المُسجل رسمياً على دورة لغات متخصصة وسدد رسوم المعمل بالكامل.
            </p>
            
            <div className="flex gap-3 justify-center">
              <button disabled className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-colors cursor-not-allowed opacity-75 shadow-lg">
                التسجيل بالمسار اللغوي
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOP COMPACT PROFILE & STREAK BANNER */}
      <div className="bg-gradient-to-r from-[#0b1329] via-[#0f1d3a] to-[#0b1329] p-4 sm:p-5 rounded-2xl border border-indigo-500/30 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="relative">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border-2 border-amber-500/40 text-amber-400 flex items-center justify-center font-black text-xl shadow-inner">
              {profile.cefrLevel}
            </div>
            <span className="absolute -bottom-1 -right-1 bg-emerald-500 text-slate-950 text-[9px] font-black px-1.5 py-0.5 rounded-full border border-slate-900">
              نشط
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-white">{studentName}</h2>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800">
                مستوى CEFR: {profile.cefrLevel} (متوسط متقدم)
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              مساحتك الشخصية في معمل اللغات الذكي • التدريب اليومي والمصطلحات التقنية
            </p>
          </div>
        </div>

        {/* Gamification Stats Quick Row */}
        <div className="flex items-center gap-2.5 flex-wrap self-stretch md:self-auto justify-between md:justify-end">
          <div className="bg-slate-900/80 border border-slate-800 px-3 py-1.5 rounded-xl flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-500" />
            <div>
              <span className="block text-[10px] text-slate-400 font-bold">الحماس اليومي</span>
              <span className="text-xs font-black text-amber-400">{profile.streakDays} أيام متتالية</span>
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 px-3 py-1.5 rounded-xl flex items-center gap-2">
            <Trophy className="w-4 h-4 text-purple-400" />
            <div>
              <span className="block text-[10px] text-slate-400 font-bold">نقاط XP</span>
              <span className="text-xs font-black text-purple-300">{profile.xpPoints} XP</span>
            </div>
          </div>

          <button
            onClick={() => setActiveTab('PLACEMENT')}
            className="px-3.5 py-2 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>إعادة التقييم التشخيصي</span>
          </button>
        </div>
      </div>

      {/* LAB NAVIGATION TABS */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar border-b border-slate-800/80">
        {[
          { id: 'DASHBOARD', label: 'لوحة تقدمي والمدرب الذكي', icon: LayoutDashboardIcon },
          { id: 'SPEAKING', label: 'معمل التحدث (Speaking Ladder)', icon: Mic },
          { id: 'CONVERSATION', label: 'المحادثة الذكية (AI Scenarios)', icon: MessageSquare },
          { id: 'TECHNICAL_ENGLISH', label: 'إنجليزية البرمجة والذكاء', icon: Code2 },
          { id: 'VOCABULARY', label: 'البطاقات والتكرار المتباعد', icon: Layers },
          { id: 'LISTENING', label: 'معمل الاستماع (Listening)', icon: Headphones },
          { id: 'READING', label: 'معمل القراءة (Reading)', icon: BookOpen },
          { id: 'WRITING', label: 'معمل الكتابة (Writing)', icon: PenTool }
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
      {/* 1. DASHBOARD & AI LEARNING COACH */}
      {/* ========================================================================= */}
      {activeTab === 'DASHBOARD' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Main Progress & Radar Scores */}
          <div className="lg:col-span-2 space-y-5">
            {/* Skill Radar / Progress Bar Cards */}
            <div className="bg-[#0b1329] border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-amber-400" />
                  <h3 className="text-sm font-extrabold text-white">مؤشرات المهارات اللغوية السبع</h3>
                </div>
                <span className="text-xs text-slate-400 font-bold">تحديث تلقائي مستمر</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { name: 'التحدث (Speaking)', score: profile.skillScores.speaking, icon: Mic, color: 'text-amber-400' },
                  { name: 'الاستماع (Listening)', score: profile.skillScores.listening, icon: Headphones, color: 'text-cyan-400' },
                  { name: 'القراءة (Reading)', score: profile.skillScores.reading, icon: BookOpen, color: 'text-emerald-400' },
                  { name: 'الكتابة (Writing)', score: profile.skillScores.writing, icon: PenTool, color: 'text-purple-400' },
                  { name: 'النطق (Pronunciation)', score: profile.skillScores.pronunciation, icon: Volume2, color: 'text-indigo-400' },
                  { name: 'المصطلحات (Vocab)', score: profile.skillScores.vocabulary, icon: Layers, color: 'text-pink-400' }
                ].map((s, idx) => {
                  const SIcon = s.icon;
                  return (
                    <div key={idx} className="p-3 bg-[#131b2f] border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <SIcon className={`w-4 h-4 ${s.color}`} />
                        <span className="text-xs font-black text-white">{s.score}%</span>
                      </div>
                      <span className="block text-[11px] font-bold text-slate-300 truncate">{s.name}</span>
                      <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-amber-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${s.score}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Daily & Weekly Challenges Card */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-[#0b1329] border border-amber-500/30 rounded-2xl p-4 space-y-3 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Target className="w-5 h-5 text-amber-400" />
                    <h4 className="text-xs font-bold text-white">تحدي اليوم (Daily Task)</h4>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">
                    +50 XP
                  </span>
                </div>
                <p className="text-xs text-slate-300 font-semibold">
                  تسجيل نطق 3 مصطلحات في مجالات البرمجة (Recursion, Function, Inheritance)
                </p>
                <button
                  onClick={() => setActiveTab('TECHNICAL_ENGLISH')}
                  className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl transition-all cursor-pointer"
                >
                  بدء التحدي الآن
                </button>
              </div>

              <div className="bg-[#0b1329] border border-purple-500/30 rounded-2xl p-4 space-y-3 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-purple-400" />
                    <h4 className="text-xs font-bold text-white">التحدي الأسبوعي (Weekly)</h4>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300">
                    +200 XP
                  </span>
                </div>
                <p className="text-xs text-slate-300 font-semibold">
                  إجراء محادثة كاملة مع الذكاء الاصطناعي حول مقابلة عمل برمجية بتقدير أسرع من B1
                </p>
                <button
                  onClick={() => setActiveTab('CONVERSATION')}
                  className="w-full py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                >
                  دخول المحادثة الذكية
                </button>
              </div>
            </div>
          </div>

          {/* AI Learning Coach Assistant Panel */}
          <div className="bg-gradient-to-b from-[#0e172e] to-[#0b1329] border border-cyan-500/30 rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 border border-cyan-500/40">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-white">المدرب الشخصي الذكي (AI Coach)</h3>
                <span className="text-[10px] text-cyan-300 font-semibold">توصيات مخصصة لتقدمك</span>
              </div>
            </div>

            <div className="p-3 bg-[#131b2f] border border-slate-800 rounded-xl space-y-2">
              <span className="text-xs font-bold text-amber-400 block">💡 ماذا تتدرب اليوم؟</span>
              <p className="text-xs text-slate-300 leading-relaxed">
                "أهلاً أحمد! بناءً على تحليل أسلوبك في الكتابة الأخير، لاحظت أن مهارة الكتابة (Writing 78%) والـ Grammar بحاجة لدعم بسيط في زمن الماضي البسيط. أنصحك بإنهاء تدريب كتابة وصف الكود اليوم."
              </p>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-300 block">النقاط الأكثر احتياجاً للتحسين:</span>
              {profile.weakPoints.map((pt, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs text-amber-300/90 bg-amber-950/30 border border-amber-900/40 p-2 rounded-lg">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{pt}</span>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <button
                onClick={() => setActiveTab('WRITING')}
                className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-cyan-900/40"
              >
                <span>الانتقال للتمرين الموصى به</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. PLACEMENT DIAGNOSTIC */}
      {/* ========================================================================= */}
      {activeTab === 'PLACEMENT' && (
        <div className="bg-[#0b1329] border border-slate-800 rounded-2xl p-6 space-y-5 max-w-2xl mx-auto">
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">الاختبار التشخيصي لتحديد المستوى (Placement Diagnostic)</h3>
              <p className="text-xs text-slate-400">حدد مستواك الدقيق في الإنجليزية وفق الإطار الأوروبي CEFR</p>
            </div>
          </div>

          {placementStep < placementQuestions.length ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
                <span>السؤال {placementStep + 1} من {placementQuestions.length}</span>
                <span>المستوى الحالي: {profile.cefrLevel}</span>
              </div>

              <div className="p-4 bg-[#131b2f] border border-slate-800 rounded-xl font-mono text-sm text-amber-300">
                {placementQuestions[placementStep].q}
              </div>

              <div className="space-y-2">
                {placementQuestions[placementStep].options.map((opt, oIdx) => (
                  <button
                    key={oIdx}
                    onClick={() => {
                      setPlacementAnswers(prev => [...prev, oIdx]);
                      if (placementStep + 1 >= placementQuestions.length) {
                        setPlacementResult('B2');
                      }
                      setPlacementStep(prev => prev + 1);
                    }}
                    className="w-full text-right p-3 bg-slate-900 hover:bg-indigo-950 hover:border-indigo-500/60 border border-slate-800 rounded-xl text-xs font-bold text-slate-200 transition-all cursor-pointer flex items-center justify-between"
                  >
                    <span>{opt}</span>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto text-2xl font-black">
                B2
              </div>
              <h4 className="text-base font-black text-white">تهانينا! مستواك المقدر: CEFR B2 (متقدم)</h4>
              <p className="text-xs text-slate-300 max-w-md mx-auto">
                تم تحديث ملفك الشخصي في معمل اللغات بنجاح. تم فتح تمارين المحادثة البرمجية المتقدمة لك!
              </p>
              <button
                onClick={() => {
                  setProfile(prev => ({ ...prev, cefrLevel: 'B2' }));
                  setActiveTab('DASHBOARD');
                }}
                className="px-6 py-2.5 bg-amber-500 text-slate-950 font-bold text-xs rounded-xl shadow-lg cursor-pointer"
              >
                العودة للوحة الرئيسية
              </button>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. SPEAKING LAB */}
      {/* ========================================================================= */}
      {activeTab === 'SPEAKING' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4">
            {/* Ladder Selector */}
            <div className="flex items-center justify-between bg-[#0b1329] border border-slate-800 p-2 rounded-xl">
              <span className="text-xs font-bold text-slate-400 px-2">تدرج الصعوبة:</span>
              <div className="flex items-center gap-1">
                {[
                  { id: 'WORD', label: 'كلمة' },
                  { id: 'PHRASE', label: 'عبارة' },
                  { id: 'SENTENCE', label: 'جملة كاملة' },
                  { id: 'DIALOGUE', label: 'حوار' }
                ].map(item => (
                  <button
                    key={item.id}
                    onClick={() => setSpeakingLadder(item.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      speakingLadder === item.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Speaking Card Prompt */}
            <div className="bg-[#0b1329] border border-slate-800 rounded-2xl p-6 text-center space-y-5">
              <span className="inline-block text-[10px] font-bold px-3 py-1 bg-indigo-950 text-indigo-300 rounded-full border border-indigo-800">
                مستوى {profile.cefrLevel} • {speakingLadder}
              </span>

              <div className="space-y-2">
                <h3 className="text-xl sm:text-2xl font-black text-amber-300 dir-ltr font-mono">
                  "Artificial intelligence transforms how engineers build applications."
                </h3>
                <p className="text-xs text-slate-400">
                  /ˌɑː.tɪˈfɪʃ.əl ɪnˈtel.ɪ.dʒəns trænˈsfɔːmz haʊ ˌen.dʒɪˈnɪəz bɪld ˌæp.lɪˈkeɪ.ʃənz/
                </p>
                <p className="text-xs text-slate-300 font-bold">
                  الترجمة: الذكاء الاصطناعي يحدث تحولاً حذرياً في كيفية بناء المهندسين للتطبيقات.
                </p>
              </div>

              {/* Recorder Action */}
              <div className="pt-3 flex items-center justify-center gap-3">
                <button
                  onClick={handleStartRecord}
                  disabled={isRecording || isAnalyzingSpeech}
                  className={`px-6 py-3 rounded-2xl font-black text-xs flex items-center gap-2 transition-all cursor-pointer shadow-xl ${
                    isRecording
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  <Mic className="w-5 h-5" />
                  <span>{isRecording ? 'جاري التسجيل...' : 'اضغط للتحدث والتحليل'}</span>
                </button>
              </div>

              {isAnalyzingSpeech && (
                <div className="text-xs text-cyan-400 font-bold flex items-center justify-center gap-2 animate-pulse">
                  <Sparkles className="w-4 h-4" />
                  <span>جاري تحليل الصوت بالذكاء الاصطناعي (Accuracy, Fluency, Pronunciation)...</span>
                </div>
              )}

              {speechResult && (
                <div className="bg-[#131b2f] border border-emerald-500/40 p-4 rounded-xl text-right space-y-3 animate-in fade-in">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold text-emerald-400">نتيجة التحليل الصوتي الذكي</span>
                    <span className="text-xs font-black text-amber-400">{speechResult.accuracy}% دقة</span>
                  </div>
                  <p className="text-xs text-slate-200">{speechResult.feedback}</p>
                  <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                    <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
                      <span className="text-slate-400 block">الطلاقة Fluency</span>
                      <span className="text-xs font-bold text-cyan-400">{speechResult.fluency}%</span>
                    </div>
                    <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
                      <span className="text-slate-400 block">النطق Pronunciation</span>
                      <span className="text-xs font-bold text-emerald-400">{speechResult.pronunciation}%</span>
                    </div>
                    <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
                      <span className="text-slate-400 block">الشدة Stress</span>
                      <span className="text-xs font-bold text-amber-400">{speechResult.stress}%</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#0b1329] border border-slate-800 rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
              <Clock className="w-4 h-4 text-amber-400" />
              <span>سجل المحاولات السابقة</span>
            </h4>
            <div className="space-y-2">
              <div className="p-2.5 bg-[#131b2f] border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                <span>المحاولة 1 (اليوم 10:15 ص)</span>
                <span className="font-bold text-amber-400">85%</span>
              </div>
              <div className="p-2.5 bg-[#131b2f] border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                <span>المحاولة 2 (اليوم 10:22 ص)</span>
                <span className="font-bold text-emerald-400">94%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. AI CONVERSATION SCENARIOS */}
      {/* ========================================================================= */}
      {activeTab === 'CONVERSATION' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Scenario Picker */}
          <div className="bg-[#0b1329] border border-slate-800 rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-white border-b border-slate-800 pb-2">اختر سيناريو المحادثة</h4>
            <div className="space-y-2">
              {[
                { id: 'CODING_INTERVIEW', name: 'مقابلة عمل برمجة (Python Interview)' },
                { id: 'PROJECT_PITCH', name: 'عرض مشروع ختامي (Presentation Pitch)' },
                { id: 'JOB_INTERVIEW', name: 'مقابلة عمل عامة' },
                { id: 'CLIENT_CALL', name: 'محادثة مع عميل تقني' },
                { id: 'TRAVEL', name: 'مواقف السفر والمطار' },
                { id: 'DAILY', name: 'محادثة يومية بسيطة' }
              ].map(sc => (
                <button
                  key={sc.id}
                  onClick={() => setSelectedScenario(sc.id as any)}
                  className={`w-full text-right p-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    selectedScenario === sc.id
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                      : 'bg-[#131b2f] text-slate-400 border-slate-800'
                  }`}
                >
                  {sc.name}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Window */}
          <div className="lg:col-span-2 bg-[#0b1329] border border-slate-800 rounded-2xl p-4 flex flex-col h-[450px]">
            <div className="flex-1 overflow-y-auto space-y-3 p-2 no-scrollbar">
              {convoMessages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${m.sender === 'STUDENT' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] p-3 rounded-2xl text-xs space-y-1 ${
                      m.sender === 'STUDENT'
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'bg-[#131b2f] text-slate-200 border border-slate-800'
                    }`}
                  >
                    <p className="dir-ltr font-sans">{m.text}</p>
                    <span className="block text-[9px] opacity-70 text-left">{m.time}</span>
                  </div>
                  {m.feedback && (
                    <span className="text-[10px] text-cyan-300 bg-cyan-950/40 p-1.5 rounded-lg border border-cyan-900/40 mt-1 max-w-[85%]">
                      💡 {m.feedback}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <form onSubmit={handleSendConvo} className="flex items-center gap-2 pt-3 border-t border-slate-800">
              <input
                type="text"
                value={convoInput}
                onChange={e => setConvoInput(e.target.value)}
                placeholder="اكتب إجابتك بالإنجليزية هنا..."
                className="flex-1 bg-[#131b2f] border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 dir-ltr"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-amber-500 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1 cursor-pointer"
              >
                <span>إرسال</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. TECHNICAL ENGLISH */}
      {/* ========================================================================= */}
      {activeTab === 'TECHNICAL_ENGLISH' && (
        <div className="bg-[#0b1329] border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Code2 className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-extrabold text-white">إنجليزية البرمجة والذكاء الاصطناعي (Technical English)</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                title: 'مصطلحات بايثون (Python Terminology)',
                terms: ['Function', 'Variable', 'Dictionary', 'Loop', 'Tuple', 'Exception Handling']
              },
              {
                title: 'مصطلحات الذكاء الاصطناعي (AI & Machine Learning)',
                terms: ['Neural Network', 'Model Training', 'Supervised Learning', 'Prompt Engineering', 'Epoch']
              }
            ].map((cat, idx) => (
              <div key={idx} className="p-4 bg-[#131b2f] border border-slate-800 rounded-xl space-y-3">
                <h4 className="text-xs font-bold text-amber-300">{cat.title}</h4>
                <div className="flex flex-wrap gap-2">
                  {cat.terms.map((t, tIdx) => (
                    <span
                      key={tIdx}
                      className="px-2.5 py-1 bg-slate-900 border border-slate-700 text-slate-200 text-xs font-mono rounded-lg hover:border-amber-500 transition-colors cursor-pointer"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. VOCABULARY SPACED REPETITION */}
      {/* ========================================================================= */}
      {activeTab === 'VOCABULARY' && (
        <div className="bg-[#0b1329] border border-slate-800 rounded-2xl p-6 space-y-5 max-w-xl mx-auto text-center">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="text-xs font-bold text-slate-400">نظام Leitner للبطاقات التكرارية</span>
            <span className="text-xs font-bold text-amber-400">البطاقة {flashcardIndex + 1} من {vocabDeck.length}</span>
          </div>

          <div
            onClick={() => setIsCardFlipped(!isCardFlipped)}
            className="p-8 bg-gradient-to-b from-[#131b2f] to-[#0f172a] border-2 border-amber-500/40 rounded-3xl cursor-pointer min-h-[200px] flex flex-col items-center justify-center space-y-3 shadow-2xl transition-all transform active:scale-98"
          >
            {!isCardFlipped ? (
              <>
                <h3 className="text-2xl font-black text-amber-300 font-mono dir-ltr">{vocabDeck[flashcardIndex].term}</h3>
                <span className="text-xs text-slate-400">{vocabDeck[flashcardIndex].phonetic}</span>
                <span className="text-[10px] text-cyan-400 font-bold bg-cyan-950 px-2 py-0.5 rounded-full border border-cyan-800">
                  اضغط للقلب ورؤية المعنى
                </span>
              </>
            ) : (
              <>
                <p className="text-sm font-bold text-emerald-300">{vocabDeck[flashcardIndex].arabic}</p>
                <p className="text-xs text-slate-300 dir-ltr font-mono italic">"{vocabDeck[flashcardIndex].example}"</p>
              </>
            )}
          </div>

          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={() => {
                setIsCardFlipped(false);
                setFlashcardIndex(prev => (prev + 1) % vocabDeck.length);
              }}
              className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer"
            >
              التالي
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. WRITING LAB */}
      {/* ========================================================================= */}
      {activeTab === 'WRITING' && (
        <div className="bg-[#0b1329] border border-slate-800 rounded-2xl p-5 space-y-4 max-w-2xl mx-auto">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <PenTool className="w-5 h-5 text-purple-400" />
            <h3 className="text-sm font-extrabold text-white">معمل الكتابة والإنشاء (Writing Lab)</h3>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 block">اكتب مقالاً قصيرًا أو وصفًا لكودك بالإنجليزية:</label>
            <textarea
              rows={4}
              value={writingInput}
              onChange={e => setWritingInput(e.target.value)}
              placeholder="Write your explanation or essay here in English..."
              className="w-full bg-[#131b2f] border border-slate-700 rounded-xl p-3 text-xs text-white dir-ltr font-mono focus:outline-none focus:border-purple-500"
            />
          </div>

          <button
            onClick={handleAnalyzeWriting}
            disabled={isAnalyzingWriting || !writingInput.trim()}
            className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isAnalyzingWriting ? 'جاري التحليل والتحقق من القواعد...' : 'تحليل الكتابة بالذكاء الاصطناعي'}</span>
          </button>

          {writingAnalysis && (
            <div className="p-4 bg-[#131b2f] border border-purple-500/40 rounded-xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-bold text-purple-300">نتيجة التقييم التعليمي</span>
                <span className="text-xs font-black text-amber-400">{writingAnalysis.score}%</span>
              </div>
              <p className="text-xs text-slate-200">{writingAnalysis.feedback}</p>
              {writingAnalysis.corrections.map((c, idx) => (
                <div key={idx} className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 text-xs space-y-1">
                  <span className="block text-rose-400 line-through dir-ltr">{c.original}</span>
                  <span className="block text-emerald-400 font-bold dir-ltr">{c.suggestion}</span>
                  <span className="block text-slate-400 text-[11px]">{c.reason}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 8. LISTENING & READING LAB FALLBACKS */}
      {/* ========================================================================= */}
      {(activeTab === 'LISTENING' || activeTab === 'READING') && (
        <div className="bg-[#0b1329] border border-slate-800 rounded-2xl p-8 text-center space-y-4">
          <Headphones className="w-10 h-10 text-amber-400 mx-auto" />
          <h3 className="text-base font-bold text-white">تمارين معمل الاستماع والقراءة</h3>
          <p className="text-xs text-slate-300 max-w-md mx-auto">
            يمكنك الوصول إلى نصوص الاستماع والإملاء المباشر مع التحقق من السرعة WPM وحل أسئلة الفهم القرائي.
          </p>
          <button
            onClick={() => setActiveTab('SPEAKING')}
            className="px-5 py-2 bg-amber-500 text-slate-950 font-bold text-xs rounded-xl shadow cursor-pointer"
          >
            الانتقال لتمارين التحدث المتاحة
          </button>
        </div>
      )}
    </div>
  );
};

function LayoutDashboardIcon(props: any) {
  return <BarChart3 {...props} />;
}
