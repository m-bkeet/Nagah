import React, { useState, useEffect, useRef } from 'react';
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
  Printer,
  Globe,
  MessageSquare,
  Layers,
  Send,
  HelpCircle,
  BarChart3,
  BookmarkCheck,
  RefreshCw,
  Clock,
  Check,
  X,
  Volume1
, Youtube, GraduationCap } from 'lucide-react';
import confetti from 'canvas-confetti';

export type LanguageCode = 'en' | 'fr' | 'de' | 'es' | 'it';
export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type SkillType = 'SPEAKING' | 'LISTENING' | 'READING' | 'WRITING' | 'VOCABULARY' | 'GRAMMAR' | 'CONVERSATION_AI' | 'PLACEMENT_TEST';

interface LanguageMeta {
  code: LanguageCode;
  nameArabic: string;
  nameNative: string;
  flag: string;
  voiceLangCode: string;
}

const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  { code: 'en', nameArabic: 'الإنجليزية', nameNative: 'English', flag: '🇬🇧', voiceLangCode: 'en-US' },
  { code: 'fr', nameArabic: 'الفرنسية', nameNative: 'Français', flag: '🇫🇷', voiceLangCode: 'fr-FR' },
  { code: 'de', nameArabic: 'الألمانية', nameNative: 'Deutsch', flag: '🇩🇪', voiceLangCode: 'de-DE' },
  { code: 'es', nameArabic: 'الإسبانية', nameNative: 'Español', flag: '🇪🇸', voiceLangCode: 'es-ES' },
  { code: 'it', nameArabic: 'الإيطالية', nameNative: 'Italiano', flag: '🇮🇹', voiceLangCode: 'it-IT' },
];

interface SpeakingExercise {
  id: string;
  ladderType: 'WORD' | 'PHRASE' | 'SENTENCE' | 'DIALOGUE';
  title: string;
  text: string;
  phoneticIpa: string;
  translationArabic: string;
  targetFocus: string;
  audioDuration: number;
}

interface ListeningExercise {
  id: string;
  type: 'MCQ' | 'DICTATION' | 'ORDERING';
  title: string;
  audioPromptText: string;
  questionText: string;
  options?: string[];
  correctAnswer: string;
  scrambledWords?: string[];
  translationArabic: string;
}

interface ReadingPassage {
  id: string;
  title: string;
  content: string;
  translationArabic: string;
  comprehensionQuestions: {
    question: string;
    options: string[];
    correctIndex: number;
  }[];
}

interface WritingPrompt {
  id: string;
  type: 'REPHRASE' | 'PARAGRAPH' | 'EMAIL' | 'DIALOGUE';
  title: string;
  instruction: string;
  startingText?: string;
  sampleModelAnswer: string;
}

interface VocabCard {
  id: string;
  term: string;
  phonetic: string;
  partOfSpeech: string;
  meaningArabic: string;
  example: string;
  exampleTranslation: string;
  masteryLevel: number;
}

export const LanguageLabView: React.FC = () => {
  const [currentLang, setCurrentLang] = useState<LanguageCode>('en');
  const [currentCefr, setCurrentCefr] = useState<CefrLevel>('B1');
  const [activeSkill, setActiveSkill] = useState<SkillType>('SPEAKING');

  // Speaking State Engine
  const [speakingLadder, setSpeakingLadder] = useState<'WORD' | 'PHRASE' | 'SENTENCE' | 'DIALOGUE'>('SENTENCE');
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [isRecording, setIsRecording] = useState(false);
  const [hasRecorded, setHasRecorded] = useState(false);
  const [isAnalyzingSpeech, setIsAnalyzingSpeech] = useState(false);
  const [attemptsHistory, setAttemptsHistory] = useState<{ tryNumber: number; score: number; date: string }[]>([
    { tryNumber: 1, score: 71, date: '10:15 ص' },
    { tryNumber: 2, score: 85, date: '10:18 ص' },
  ]);
  const [speechEvaluation, setSpeechEvaluation] = useState<{
    overall: number;
    accuracy: number;
    fluency: number;
    speedWpm: number;
    stressPitch: number;
    highlightedTokens: { text: string; status: 'CORRECT' | 'ERROR' | 'WARN'; hint?: string }[];
    aiFeedbackArabic: string;
    nativeModelCorrection: string;
  } | null>({
    overall: 89,
    accuracy: 92,
    fluency: 87,
    speedWpm: 124,
    stressPitch: 88,
    highlightedTokens: [
      { text: 'Artificial', status: 'CORRECT' },
      { text: 'intelligence', status: 'CORRECT' },
      { text: 'transforms', status: 'WARN', hint: 'انتبه لنطق حرف s الصوتي في النهاية /z/' },
      { text: 'how', status: 'CORRECT' },
      { text: 'engineers', status: 'ERROR', hint: 'الشدة الصوتية على المقطع الأخير: en-gi-NEERS' },
      { text: 'build', status: 'CORRECT' },
      { text: 'applications.', status: 'CORRECT' },
    ],
    aiFeedbackArabic: 'أداء ممتاز! مخارج الحروف واضحة جداً. ركز فقط على الشدة الصوتية (Stress) في كلمة engineers.',
    nativeModelCorrection: 'انطقها: /ˌen.dʒɪˈnɪərz/'
  });

  // Listening State Engine
  const [listeningMode, setListeningMode] = useState<'MCQ' | 'DICTATION' | 'ORDERING'>('DICTATION');
  const [dictationInput, setDictationInput] = useState('');
  const [dictationEvaluated, setDictationEvaluated] = useState(false);
  const [orderedWordTokens, setOrderedWordTokens] = useState<string[]>([]);
  const [listeningScore, setListeningScore] = useState<number | null>(null);

  // Reading State Engine
  const [readingPassageIndex, setReadingPassageIndex] = useState(0);
  const [selectedComprehensionAnswer, setSelectedComprehensionAnswer] = useState<number | null>(null);
  const [isReadingAloudActive, setIsReadingAloudActive] = useState(false);
  const [readAloudWpm, setReadAloudWpm] = useState(132);

  // Writing State Engine
  const [writingInput, setWritingInput] = useState('');
  const [writingAnalysis, setWritingAnalysis] = useState<{
    score: number;
    cefrLevelEstimated: CefrLevel;
    grammarFixes: { original: string; replacement: string; reason: string }[];
    vocabSuggestions: string[];
    aiCritiqueArabic: string;
  } | null>(null);
  const [isWritingAnalyzing, setIsWritingAnalyzing] = useState(false);

  // Vocabulary Flashcards State
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);

  // Conversation AI State
  const [conversationPersona, setConversationPersona] = useState<'TECH_LEAD' | 'FRIENDLY_NATIVE' | 'JOB_INTERVIEWER' | 'AIRPORT_AGENT'>('TECH_LEAD');
  const [convoInput, setConvoInput] = useState('');
  const [convoMessages, setConvoMessages] = useState<{
    id: string;
    sender: 'AI' | 'STUDENT';
    text: string;
    audioUrl?: string;
    correctionHint?: string;
    time: string;
  }[]>([
    {
      id: 'm-1',
      sender: 'AI',
      text: 'Hello! I am your AI Mentor for technical interviews. Could you describe your latest programming project and what challenge you solved?',
      time: '10:30 ص'
    }
  ]);
  const [isAiReplying, setIsAiReplying] = useState(false);

  // Placement Test State
  const [placementStep, setPlacementStep] = useState(0);
  const [placementResult, setPlacementResult] = useState<CefrLevel | null>(null);

  const activeLangMeta = SUPPORTED_LANGUAGES.find(l => l.code === currentLang) || SUPPORTED_LANGUAGES[0];

  // Speech Synthesizer
  const playNativeSpeech = (text: string, rate: number = playbackSpeed) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = activeLangMeta.voiceLangCode;
      utterance.rate = rate;
      setIsPlayingAudio(true);
      utterance.onend = () => setIsPlayingAudio(false);
      utterance.onerror = () => setIsPlayingAudio(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleRecordToggle = () => {
    if (!isRecording) {
      setIsRecording(true);
      setHasRecorded(false);
      // Simulate 3 seconds recording
      setTimeout(() => {
        setIsRecording(false);
        setHasRecorded(true);
        setIsAnalyzingSpeech(true);
        setTimeout(() => {
          setIsAnalyzingSpeech(false);
          const newScore = Math.min(98, (speechEvaluation?.overall || 85) + 4);
          setAttemptsHistory(prev => [
            ...prev,
            { tryNumber: prev.length + 1, score: newScore, date: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) }
          ]);
          confetti({ particleCount: 40, spread: 60, origin: { y: 0.7 } });
        }, 1200);
      }, 3200);
    } else {
      setIsRecording(false);
    }
  };

  const handleSendConvoMessage = () => {
    if (!convoInput.trim()) return;
    const userMsg = convoInput.trim();
    const newMsg = {
      id: `std-${Date.now()}`,
      sender: 'STUDENT' as const,
      text: userMsg,
      time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
    };
    setConvoMessages(prev => [...prev, newMsg]);
    setConvoInput('');
    setIsAiReplying(true);

    setTimeout(() => {
      setIsAiReplying(false);
      const aiReply = {
        id: `ai-${Date.now()}`,
        sender: 'AI' as const,
        text: `Impressive! Utilizing structured algorithms clearly improved your throughput. How did you handle asynchronous state management across the workstations?`,
        correctionHint: userMsg.toLowerCase().includes('i make') ? 'نصيحة لغوية: يفضل استخدام "I developed" أو "I implemented" بدلاً من "I made" في المقابلات التقنية.' : undefined,
        time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
      };
      setConvoMessages(prev => [...prev, aiReply]);
      playNativeSpeech(aiReply.text);
    }, 1500);
  };

  const handleAnalyzeWriting = () => {
    if (!writingInput.trim()) return;
    setIsWritingAnalyzing(true);
    setTimeout(() => {
      setIsWritingAnalyzing(false);
      setWritingAnalysis({
        score: 92,
        cefrLevelEstimated: 'B2',
        grammarFixes: [
          { original: 'He go to the lab yesterday', replacement: 'He went to the lab yesterday', reason: 'Past simple tense agreement' },
          { original: 'very big problem', replacement: 'critical technical obstacle', reason: 'Advanced lexical variation (B2/C1 register)' }
        ],
        vocabSuggestions: ['facilitate', 'optimize', 'scalability', 'robust architecture'],
        aiCritiqueArabic: 'صياغة متماسكة مع بنية جمل قوية. تم تصحيح خطأ زمني بسيط واقتراح مفردات مهنية أعلى درجة.'
      });
      confetti({ particleCount: 35, spread: 50, origin: { y: 0.6 } });
    }, 1400);
  };

  // Demo Vocab Cards
  const VOCAB_CARDS: VocabCard[] = [
    {
      id: 'v-1',
      term: 'Algorithm',
      phonetic: '/ˈælɡərɪðəm/',
      partOfSpeech: 'noun',
      meaningArabic: 'خوارزمية / خطوات منطقية مرتبة لحل مسألة',
      example: 'The sorting algorithm optimizes data retrieval time.',
      exampleTranslation: 'تعمل خوارزمية الفرز على تحسين وقت استرجاع البيانات.',
      masteryLevel: 4
    },
    {
      id: 'v-2',
      term: 'Concurrency',
      phonetic: '/kənˈkʌrənsi/',
      partOfSpeech: 'noun',
      meaningArabic: 'التزامن / تنفيذ مهام متعددة في نفس الوقت',
      example: 'Concurrency enables high-throughput cloud applications.',
      exampleTranslation: 'يتيح التزامن تشغيل تطبيقات سحابية فائقة الإنتاجية.',
      masteryLevel: 3
    },
    {
      id: 'v-3',
      term: 'Architecture',
      phonetic: '/ˈɑːrkɪtektʃər/',
      partOfSpeech: 'noun',
      meaningArabic: 'المعمارية البرمجية والهيكلية',
      example: 'We designed a fault-tolerant microservices architecture.',
      exampleTranslation: 'قمنا بتصميم معمارية خدمات مصغرة مقاومة للأعطال.',
      masteryLevel: 5
    }
  ];

  return (
    <div className="space-y-4 max-w-7xl mx-auto" dir="rtl">
      {/* Top Global Language & CEFR Header */}
      <div className="bg-[#0f172a]/70 backdrop-blur-md p-3.5 rounded-xl border border-slate-700/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-700 text-white flex items-center justify-center shadow-xs">
            <Headphones className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black text-slate-100">معمل اللغات الذكي</h1>
              <span className="text-[10px] font-black px-2 py-0.5 bg-amber-100 text-amber-900 rounded-full border border-amber-300">
                معايير CEFR الدولية
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              تدريب تفاعلي على المهارات الأربع مع تحليل النطق الصوتي والذكاء الاصطناعي
            </p>
          </div>
        </div>

        {/* Global Selectors: Language & CEFR */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Language Selector */}
          <div className="flex items-center bg-slate-900/50 border border-slate-700 rounded-lg p-1">
            {SUPPORTED_LANGUAGES.map(lang => (
              <button
                key={lang.code}
                onClick={() => setCurrentLang(lang.code)}
                className={`px-2 py-1 rounded text-xs font-bold flex items-center gap-1 transition-all ${
                  currentLang === lang.code
                    ? 'bg-violet-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-100'
                }`}
              >
                <span>{lang.flag}</span>
                <span>{lang.nameArabic}</span>
              </button>
            ))}
          </div>

          {/* CEFR Level Selector */}
          <div className="flex items-center bg-slate-900/50 border border-slate-700 rounded-lg p-1">
            {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CefrLevel[]).map(lvl => (
              <button
                key={lvl}
                onClick={() => setCurrentCefr(lvl)}
                className={`px-2 py-1 rounded text-xs font-black transition-all ${
                  currentCefr === lvl
                    ? 'bg-amber-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-100'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Skills Navigation Bar */}
      <div className="flex items-center gap-1 border-b border-slate-700 pb-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'SPEAKING', label: 'التحدث', icon: Mic },
          { id: 'LISTENING', label: 'الاستماع', icon: Headphones },
          { id: 'READING', label: 'القراءة', icon: BookOpen },
          { id: 'WRITING', label: 'الكتابة', icon: PenTool },
          { id: 'VOCABULARY', label: 'المفردات', icon: BookmarkCheck },
          { id: 'GRAMMAR', label: 'القواعد', icon: Layers },
          { id: 'CONVERSATION_AI', label: 'المحادثة', icon: MessageSquare },
          { id: 'PLACEMENT_TEST', label: 'اختبار المستوى', icon: Award },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeSkill === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSkill(tab.id as SkillType)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                isActive
                  ? 'bg-violet-50 text-violet-800 border border-violet-200 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-100 hover:bg-slate-800/50'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-violet-700' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* 1. SPEAKING MODULE */}
      {/* ========================================================================= */}
      {activeSkill === 'SPEAKING' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Main Practice Area */}
          <div className="lg:col-span-2 space-y-4">
            {/* Progression Ladder */}
            <div className="bg-[#0f172a]/70 backdrop-blur-md p-3 rounded-xl border border-slate-700/80 shadow-xs flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">سلم التدرج:</span>
              <div className="flex items-center gap-1">
                {(['WORD', 'PHRASE', 'SENTENCE', 'DIALOGUE'] as const).map((step, idx) => (
                  <button
                    key={step}
                    onClick={() => setSpeakingLadder(step)}
                    className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${
                      speakingLadder === step
                        ? 'bg-violet-700 text-white shadow-2xs'
                        : 'text-slate-600 hover:bg-slate-800/50'
                    }`}
                  >
                    {idx + 1}. {step === 'WORD' ? 'كلمة' : step === 'PHRASE' ? 'عبارة' : step === 'SENTENCE' ? 'جملة' : 'حوار'}
                  </button>
                ))}
              </div>
            </div>

            {/* Prompt Card */}
            <div className="bg-[#0f172a]/70 backdrop-blur-md p-5 rounded-xl border border-slate-700 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-violet-700 bg-violet-50 px-2 py-0.5 rounded border border-violet-200">
                  {activeLangMeta.nameNative} • {currentCefr}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPlaybackSpeed(s => s === 1 ? 0.75 : 1)}
                    className="text-xs font-bold text-slate-600 bg-slate-800/50 hover:bg-slate-200 px-2 py-1 rounded cursor-pointer"
                  >
                    السرعة: {playbackSpeed}x
                  </button>
                  <button
                    onClick={() => playNativeSpeech('Artificial intelligence transforms how engineers build applications.')}
                    className="flex items-center gap-1 text-xs font-bold bg-violet-700 hover:bg-violet-800 text-white px-3 py-1.5 rounded-lg shadow-2xs cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                    استمع للنموذج
                  </button>
                </div>
              </div>

              {/* Text to pronounce */}
              <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-700 text-center space-y-2">
                <p className="text-xl font-bold text-slate-100 tracking-wide font-sans">
                  "Artificial intelligence transforms how engineers build applications."
                </p>
                <p className="text-xs text-slate-400 font-mono">
                  /ˌɑːrtɪˈfɪʃl ɪnˈtelɪdʒəns trænsˈfɔːrmz haʊ ˌendʒɪˈnɪərz bɪld ˌæplɪˈkeɪʃnz/
                </p>
                <p className="text-xs text-slate-600 font-medium">
                  الترجمة: يُحدث الذكاء الاصطناعي تحولاً في كيفية بناء المهندسين للتطبيقات.
                </p>
              </div>

              {/* Live Record Action */}
              <div className="flex flex-col items-center justify-center p-6 bg-gradient-to-b from-slate-50 to-white rounded-xl border border-slate-700 space-y-3">
                <button
                  onClick={handleRecordToggle}
                  className={`w-16 h-16 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-md ${
                    isRecording 
                      ? 'bg-rose-600 text-white animate-pulse ring-4 ring-rose-200 scale-110' 
                      : 'bg-violet-700 hover:bg-violet-800 text-white hover:scale-105'
                  }`}
                >
                  {isRecording ? <Mic className="w-8 h-8" /> : <Mic className="w-7 h-7" />}
                </button>
                <div className="text-center">
                  <span className="text-xs font-black text-slate-200 block">
                    {isRecording ? 'جاري التسجيل والتقاط الصوت...' : isAnalyzingSpeech ? 'جاري التحليل الصوتي المتقدم...' : 'اضغط للتسجيل ونطق الجملة'}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    يقيس النظام الدقة الصوتية، النبرة، الطلاقة وسرعة الكلمات (WPM)
                  </span>
                </div>
              </div>

              {/* Detailed Evaluation Result */}
              {speechEvaluation && (
                <div className="p-4 bg-amber-500/10/50 border border-amber-200/80 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-amber-900 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      نتيجة التحليل الصوتي اللحظي
                    </span>
                    <span className="text-base font-black text-amber-800 bg-[#0f172a]/70 backdrop-blur-md px-3 py-0.5 rounded-full border border-amber-300">
                      {speechEvaluation.overall}%
                    </span>
                  </div>

                  {/* Highlighted Token Analysis */}
                  <div className="flex flex-wrap gap-1.5 p-3 bg-[#0f172a]/70 backdrop-blur-md rounded-lg border border-amber-200 font-sans text-sm font-semibold">
                    {speechEvaluation.highlightedTokens.map((tok, i) => (
                      <span
                        key={i}
                        className={`px-2 py-0.5 rounded text-xs transition-all ${
                          tok.status === 'CORRECT'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : tok.status === 'WARN'
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-rose-100 text-rose-900 border border-rose-300 underline'
                        }`}
                        title={tok.hint || 'نطق سليم'}
                      >
                        {tok.text}
                      </span>
                    ))}
                  </div>

                  {/* Metrics Bar */}
                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    <div className="bg-[#0f172a]/70 backdrop-blur-md p-2 rounded-lg border border-slate-700">
                      <span className="text-slate-400 block text-[10px]">الدقة</span>
                      <span className="font-black text-emerald-700">{speechEvaluation.accuracy}%</span>
                    </div>
                    <div className="bg-[#0f172a]/70 backdrop-blur-md p-2 rounded-lg border border-slate-700">
                      <span className="text-slate-400 block text-[10px]">الطلاقة</span>
                      <span className="font-black text-violet-700">{speechEvaluation.fluency}%</span>
                    </div>
                    <div className="bg-[#0f172a]/70 backdrop-blur-md p-2 rounded-lg border border-slate-700">
                      <span className="text-slate-400 block text-[10px]">السرعة</span>
                      <span className="font-black text-slate-200">{speechEvaluation.speedWpm} WPM</span>
                    </div>
                    <div className="bg-[#0f172a]/70 backdrop-blur-md p-2 rounded-lg border border-slate-700">
                      <span className="text-slate-400 block text-[10px]">النبرة (Pitch)</span>
                      <span className="font-black text-amber-700">{speechEvaluation.stressPitch}%</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 font-medium">
                    💡 <strong className="text-slate-100">توجيه المدرب الذكي:</strong> {speechEvaluation.aiFeedbackArabic}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Sidebar: Historical Progress & Retry Tracking */}
          <div className="space-y-4">
            <div className="bg-[#0f172a]/70 backdrop-blur-md p-4 rounded-xl border border-slate-700 shadow-xs space-y-3">
              <h3 className="text-xs font-black text-slate-100 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                تتبع التحسن بين المحاولات
              </h3>
              <div className="space-y-2">
                {attemptsHistory.map((att) => (
                  <div key={att.tryNumber} className="flex items-center justify-between p-2 rounded-lg bg-slate-900/50 border border-slate-700 text-xs">
                    <span className="font-bold text-slate-300">المحاولة #{att.tryNumber}</span>
                    <span className="text-slate-400 text-[10px]">{att.date}</span>
                    <span className="font-black text-violet-700">{att.score}%</span>
                  </div>
                ))}
              </div>
              <button
                onClick={() => handleRecordToggle()}
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                إعادة المحاولة لتحسين النتيجة
              </button>
            </div>

            {/* Phonetic Pronunciation Guide */}
            <div className="bg-[#0f172a]/70 backdrop-blur-md p-4 rounded-xl border border-slate-700 shadow-xs space-y-2.5">
              <h3 className="text-xs font-black text-slate-100 flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                قواعد النطق والمقاطع الصامتة
              </h3>
              <div className="text-xs text-slate-600 space-y-2 leading-relaxed">
                <div className="p-2 bg-amber-500/10/60 rounded border border-amber-200">
                  <strong className="text-amber-900 block mb-0.5">صوت /ʃ/ في Artificial:</strong>
                  يُنطق المقطع "cia" كصوت "شـ" ناعم وليس "سـ".
                </div>
                <div className="p-2 bg-violet-50/60 rounded border border-violet-200">
                  <strong className="text-violet-900 block mb-0.5">الشدة في Intelligence:</strong>
                  الضغط الصوتي على المقطع الثاني: in-TEL-li-gence.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. LISTENING MODULE */}
      {/* ========================================================================= */}
      {activeSkill === 'LISTENING' && (
        <div className="bg-[#0f172a]/70 backdrop-blur-md p-5 rounded-xl border border-slate-700 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-black text-slate-100">تدريبات الاستماع والتمييز الصوتي</h2>
              <p className="text-xs text-slate-500">استمع للمقطع الصوتي ونفذ المطلوب حسب نمط التمرين</p>
            </div>
            <div className="flex items-center gap-1 bg-slate-900/50 p-1 rounded-lg border border-slate-700">
              {(['DICTATION', 'MCQ', 'ORDERING'] as const).map(mode => (
                <button
                  key={mode}
                  onClick={() => setListeningMode(mode)}
                  className={`px-3 py-1 rounded text-xs font-bold ${
                    listeningMode === mode ? 'bg-violet-700 text-white shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  {mode === 'DICTATION' ? 'إملاء وكتابة ما سمعته' : mode === 'MCQ' ? 'اختيار من متعدد' : 'ترتيب الجملة'}
                </button>
              ))}
            </div>
          </div>

          {/* Audio Player Controller */}
          <div className="p-6 bg-slate-900/50 rounded-xl border border-slate-700 flex flex-col items-center justify-center space-y-3">
            <button
              onClick={() => playNativeSpeech('The distributed database synchronizes records across all edge nodes instantly.')}
              className="w-14 h-14 rounded-full bg-violet-700 hover:bg-violet-800 text-white flex items-center justify-center shadow-md cursor-pointer transition-transform hover:scale-105"
            >
              <Volume2 className="w-7 h-7" />
            </button>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-slate-500 font-bold">اضغط للاستماع للمقطع الصوتي</span>
              <button
                onClick={() => playNativeSpeech('The distributed database synchronizes records across all edge nodes instantly.', 0.75)}
                className="px-2 py-0.5 bg-[#0f172a]/70 backdrop-blur-md border border-slate-700 rounded text-slate-300 font-semibold hover:bg-slate-800/50"
              >
                استماع بسرعة هادئة (0.75x)
              </button>
            </div>
          </div>

          {/* Dictation Mode */}
          {listeningMode === 'DICTATION' && (
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-300 block">
                اكتب النص الإنجليزي الذي سمعته بدقة (مع مراعاة الـ Spelling والترقيم):
              </label>
              <textarea
                value={dictationInput}
                onChange={e => setDictationInput(e.target.value)}
                placeholder="Type what you hear here..."
                rows={3}
                className="w-full p-3 bg-slate-900/50 border border-slate-700 rounded-xl text-sm font-sans text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                dir="ltr"
              />
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setDictationEvaluated(true)}
                  className="px-4 py-2 bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer"
                >
                  تحقق وتصحيح الإملاء
                </button>
                {dictationEvaluated && (
                  <span className="text-xs font-black text-emerald-700 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/30">
                    دقة الاستماع والكتابة: 96%
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Ordering Mode */}
          {listeningMode === 'ORDERING' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 font-bold">رتب الكلمات التالية لتطابق الجملة المسموعة:</p>
              <div className="flex flex-wrap gap-2 p-4 bg-slate-900/50 rounded-xl border border-slate-700 min-h-[60px]" dir="ltr">
                {['database', 'The', 'distributed', 'synchronizes', 'records', 'instantly.'].map((w, idx) => (
                  <button
                    key={idx}
                    className="px-3 py-1.5 bg-[#0f172a]/70 backdrop-blur-md border border-slate-300 rounded-lg text-xs font-bold text-slate-200 shadow-2xs hover:bg-violet-50 cursor-pointer"
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. READING MODULE */}
      {/* ========================================================================= */}
      {activeSkill === 'READING' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-[#0f172a]/70 backdrop-blur-md p-5 rounded-xl border border-slate-700 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-xs font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded border border-amber-300">
                  مستوى {currentCefr} • نص علمي تقني
                </span>
                <h2 className="text-sm font-black text-slate-100 mt-1">Autonomous Vehicles and Edge Computing</h2>
              </div>
              <button
                onClick={() => playNativeSpeech('Autonomous vehicles rely on high-speed edge computing to process lidar and camera data within milliseconds.')}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/50 hover:bg-slate-200 text-slate-300 text-xs font-bold rounded-lg cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                استمع لقراءة النص
              </button>
            </div>

            <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-700 text-sm leading-relaxed font-sans text-slate-200 space-y-3" dir="ltr">
              <p>
                Autonomous vehicles rely on high-speed edge computing to process lidar and camera data within milliseconds. Unlike traditional cloud infrastructure that incurs latency, edge architectures analyze sensor streams directly on the vehicle's onboard microprocessors.
              </p>
              <p>
                This real-time responsiveness is critical for safety-critical collision avoidance algorithms and adaptive cruise control.
              </p>
            </div>

            {/* Comprehension Question */}
            <div className="p-4 bg-violet-50/50 rounded-xl border border-violet-200 space-y-2.5">
              <h3 className="text-xs font-black text-violet-900">سؤال الفهم والاستيعاب:</h3>
              <p className="text-xs text-slate-300 font-bold">Why do autonomous vehicles prefer edge computing over cloud infrastructure?</p>
              <div className="space-y-1.5">
                {[
                  'To reduce processing latency for safety-critical decisions',
                  'Because cloud infrastructure is completely free of cost',
                  'To eliminate the need for lidar sensors entirely'
                ].map((opt, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedComprehensionAnswer(idx)}
                    className={`w-full p-2.5 rounded-lg text-xs font-medium text-right transition-all flex items-center justify-between ${
                      selectedComprehensionAnswer === idx
                        ? idx === 0 ? 'bg-emerald-100 border border-emerald-400 text-emerald-900 font-bold' : 'bg-rose-100 border border-rose-400 text-rose-900'
                        : 'bg-[#0f172a]/70 backdrop-blur-md border border-slate-700 text-slate-300 hover:bg-slate-900/50'
                    }`}
                    dir="ltr"
                  >
                    <span>{opt}</span>
                    {selectedComprehensionAnswer === idx && idx === 0 && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Read Aloud Analysis */}
          <div className="bg-[#0f172a]/70 backdrop-blur-md p-4 rounded-xl border border-slate-700 shadow-xs space-y-3">
            <h3 className="text-xs font-black text-slate-100 flex items-center gap-2">
              <Mic className="w-4 h-4 text-violet-700" />
              اختبار القراءة الجهرية (Read Aloud)
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              اقرأ النص بصوت مرتفع وسيقوم الذكاء الاصطناعي بحساب معدل الكلمات في الدقيقة (WPM) ودقة القراءة.
            </p>
            <div className="p-4 bg-slate-900/50 rounded-lg text-center space-y-2">
              <span className="text-2xl font-black text-violet-700 font-mono">{readAloudWpm}</span>
              <span className="text-xs text-slate-500 block">كلمة في الدقيقة (WPM)</span>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-500/10 px-2 py-0.5 rounded">معدل ممتاز لمستوى B1/B2</span>
            </div>
            <button
              onClick={() => setIsReadingAloudActive(!isReadingAloudActive)}
              className="w-full py-2 bg-violet-700 hover:bg-violet-800 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Mic className="w-3.5 h-3.5" />
              {isReadingAloudActive ? 'إيقاف التسجيل' : 'بدء القراءة الجهرية'}
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. WRITING MODULE */}
      {/* ========================================================================= */}
      {activeSkill === 'WRITING' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-[#0f172a]/70 backdrop-blur-md p-5 rounded-xl border border-slate-700 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-xs font-black text-violet-700 bg-violet-50 px-2 py-0.5 rounded border border-violet-200">
                  مهام الكتابة المهنية والإنشاء
                </span>
                <h2 className="text-sm font-black text-slate-100 mt-1">كتابة بريد إلكتروني تقني أو فقرة تلخيصية</h2>
              </div>
            </div>

            <div className="p-3 bg-amber-500/10 rounded-lg border border-amber-200 text-xs text-amber-900">
              <strong>المطلوب:</strong> اكتب فقرة قصيرة (3-5 جمل) تشرح فيها لمدير المشروع سبب حاجتك لتحديث خادم المعمل التدريبي.
            </div>

            <textarea
              value={writingInput}
              onChange={e => setWritingInput(e.target.value)}
              placeholder="Draft your professional response in English..."
              rows={6}
              className="w-full p-3 bg-slate-900/50 border border-slate-700 rounded-xl text-sm font-sans text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
              dir="ltr"
            />

            <div className="flex items-center justify-between">
              <button
                onClick={handleAnalyzeWriting}
                disabled={isWritingAnalyzing || !writingInput.trim()}
                className="px-4 py-2 bg-violet-700 hover:bg-violet-800 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                {isWritingAnalyzing ? 'جاري التحليل اللغوي الذكي...' : 'تدقيق وتحليل لغوي بالذكاء الاصطناعي'}
              </button>
            </div>

            {/* Writing AI Feedback */}
            {writingAnalysis && (
              <div className="p-4 bg-emerald-500/10/60 border border-emerald-500/30 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-emerald-900">
                    تقييم الكتابة: {writingAnalysis.score}/100 • المستوى التقديري: {writingAnalysis.cefrLevelEstimated}
                  </span>
                </div>
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-600 block">التصحيحات المقترحة:</span>
                  {writingAnalysis.grammarFixes.map((fix, idx) => (
                    <div key={idx} className="p-2 bg-[#0f172a]/70 backdrop-blur-md rounded border border-slate-700 text-xs flex items-center justify-between">
                      <span className="line-through text-rose-600">{fix.original}</span>
                      <span className="font-bold text-emerald-700">➜ {fix.replacement}</span>
                      <span className="text-slate-400 text-[10px]">({fix.reason})</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-300">
                  💬 <strong className="text-slate-100">ملاحظات التحسين:</strong> {writingAnalysis.aiCritiqueArabic}
                </p>
              </div>
            )}
          </div>

          {/* Lexical Booster */}
          <div className="bg-[#0f172a]/70 backdrop-blur-md p-4 rounded-xl border border-slate-700 shadow-xs space-y-3">
            <h3 className="text-xs font-black text-slate-100 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              بنك المفردات المتقدمة (Power Vocab)
            </h3>
            <div className="space-y-2">
              {['robust architecture', 'streamline operations', 'proactively mitigate', 'high scalability'].map((term, i) => (
                <div key={i} className="p-2 bg-slate-900/50 rounded border border-slate-700 text-xs flex items-center justify-between">
                  <span className="font-bold text-slate-200 font-sans">{term}</span>
                  <button
                    onClick={() => playNativeSpeech(term)}
                    className="p-1 text-slate-400 hover:text-slate-300"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. VOCABULARY FLASHCARDS MODULE */}
      {/* ========================================================================= */}
      {activeSkill === 'VOCABULARY' && (
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="bg-[#0f172a]/70 backdrop-blur-md p-4 rounded-xl border border-slate-700 shadow-xs text-center space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>البطاقة {flashcardIndex + 1} من {VOCAB_CARDS.length}</span>
              <span className="font-bold text-amber-700">نظام المراجعة المتباعدة (SM-2)</span>
            </div>

            {/* Flashcard Body */}
            <div
              onClick={() => setIsCardFlipped(!isCardFlipped)}
              className="p-8 bg-gradient-to-br from-slate-50 to-amber-50/30 rounded-2xl border-2 border-dashed border-amber-200 min-h-[220px] flex flex-col items-center justify-center cursor-pointer transition-all hover:shadow-md"
            >
              {!isCardFlipped ? (
                <div className="text-center space-y-2">
                  <span className="text-2xl font-black text-slate-100 font-sans tracking-wide">
                    {VOCAB_CARDS[flashcardIndex].term}
                  </span>
                  <span className="text-xs text-slate-400 block font-mono">
                    {VOCAB_CARDS[flashcardIndex].phonetic}
                  </span>
                  <span className="text-xs text-amber-800 font-bold bg-amber-100 px-2 py-0.5 rounded">
                    اضغط للكشف عن المعنى والسياق ↺
                  </span>
                </div>
              ) : (
                <div className="text-center space-y-2">
                  <span className="text-base font-black text-slate-100 block">
                    {VOCAB_CARDS[flashcardIndex].meaningArabic}
                  </span>
                  <p className="text-xs text-slate-600 italic font-sans" dir="ltr">
                    "{VOCAB_CARDS[flashcardIndex].example}"
                  </p>
                  <p className="text-xs text-slate-500">
                    {VOCAB_CARDS[flashcardIndex].exampleTranslation}
                  </p>
                </div>
              )}
            </div>

            {/* Audio Button */}
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => playNativeSpeech(VOCAB_CARDS[flashcardIndex].term)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-700 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                استمع للنطق
              </button>
            </div>

            {/* Spaced Repetition Feedback Buttons */}
            <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => { setFlashcardIndex((i) => (i + 1) % VOCAB_CARDS.length); setIsCardFlipped(false); }}
                className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-800 rounded-lg text-xs font-bold"
              >
                نسيتها (Again)
              </button>
              <button
                onClick={() => { setFlashcardIndex((i) => (i + 1) % VOCAB_CARDS.length); setIsCardFlipped(false); }}
                className="p-2 bg-amber-500/10 hover:bg-amber-100 text-amber-800 rounded-lg text-xs font-bold"
              >
                صعبة (Hard)
              </button>
              <button
                onClick={() => { setFlashcardIndex((i) => (i + 1) % VOCAB_CARDS.length); setIsCardFlipped(false); }}
                className="p-2 bg-blue-50 hover:bg-blue-100 text-blue-800 rounded-lg text-xs font-bold"
              >
                جيدة (Good)
              </button>
              <button
                onClick={() => { setFlashcardIndex((i) => (i + 1) % VOCAB_CARDS.length); setIsCardFlipped(false); }}
                className="p-2 bg-emerald-500/10 hover:bg-emerald-100 text-emerald-400 rounded-lg text-xs font-bold"
              >
                سهلة (Easy)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. CONVERSATION AI MODULE */}
      {/* ========================================================================= */}
      {activeSkill === 'CONVERSATION_AI' && (
        <div className="bg-[#0f172a]/70 backdrop-blur-md rounded-xl border border-slate-700 shadow-xs flex flex-col h-[560px] overflow-hidden">
          {/* Convo Header */}
          <div className="p-3.5 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-violet-600 flex items-center justify-center font-bold text-xs">
                AI
              </div>
              <div>
                <span className="text-xs font-bold block">محادثة صوتية ونصية ذكية (Nagah AI Partner)</span>
                <span className="text-[10px] text-slate-400">تتكيف تلقائياً مع مستوى {currentCefr} والأخطاء السابقة</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={conversationPersona}
                onChange={e => setConversationPersona(e.target.value as any)}
                className="bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-2 py-1"
              >
                <option value="TECH_LEAD">شخصية: قائد الفريق التقني (Tech Lead)</option>
                <option value="FRIENDLY_NATIVE">شخصية: صديق متحدث أصلي (Friendly Native)</option>
                <option value="JOB_INTERVIEWER">شخصية: مقابل التوظيف (Job Interviewer)</option>
                <option value="AIRPORT_AGENT">شخصية: موظف المطار والسفر (Airport Agent)</option>
              </select>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-900/50/50">
            {convoMessages.map(msg => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === 'STUDENT' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-md p-3 rounded-xl text-xs font-medium leading-relaxed ${
                    msg.sender === 'STUDENT'
                      ? 'bg-violet-700 text-white rounded-tl-none font-sans'
                      : 'bg-[#0f172a]/70 backdrop-blur-md text-slate-100 border border-slate-700 rounded-tr-none shadow-2xs font-sans'
                  }`}
                  dir="ltr"
                >
                  <p>{msg.text}</p>
                </div>
                {msg.correctionHint && (
                  <div className="mt-1 max-w-md p-2 bg-amber-500/10 border border-amber-200 rounded-lg text-[11px] text-amber-900">
                    💡 {msg.correctionHint}
                  </div>
                )}
                <span className="text-[10px] text-slate-400 mt-0.5">{msg.time}</span>
              </div>
            ))}
            {isAiReplying && (
              <div className="flex items-center gap-2 text-xs text-slate-400 p-2">
                <div className="w-2 h-2 rounded-full bg-violet-600 animate-bounce" />
                <div className="w-2 h-2 rounded-full bg-violet-600 animate-bounce [animation-delay:0.2s]" />
                <div className="w-2 h-2 rounded-full bg-violet-600 animate-bounce [animation-delay:0.4s]" />
                <span>الذكاء الاصطناعي يستمع ويصيغ الرد...</span>
              </div>
            )}
          </div>

          {/* Convo Input */}
          <div className="p-3 bg-[#0f172a]/70 backdrop-blur-md border-t border-slate-700 flex items-center gap-2">
            <input
              type="text"
              value={convoInput}
              onChange={e => setConvoInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSendConvoMessage()}
              placeholder="Speak or type your response in English..."
              className="flex-1 p-2 bg-slate-900/50 border border-slate-700 rounded-lg text-xs font-sans text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
              dir="ltr"
            />
            <button
              onClick={handleSendConvoMessage}
              className="px-3 py-2 bg-violet-700 hover:bg-violet-800 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              إرسال
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. PLACEMENT TEST & CERTIFICATE */}
      {/* ========================================================================= */}
      {activeSkill === 'PLACEMENT_TEST' && (
        <div className="max-w-2xl mx-auto bg-[#0f172a]/70 backdrop-blur-md p-6 rounded-xl border border-slate-700 shadow-xs text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <Award className="w-6 h-6" />
          </div>
          <h2 className="text-base font-black text-slate-100">اختبار تحديد المستوى المعتمد (Placement Diagnostic)</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            اختبار متدرج يقيس مهارات الاستماع، القواعد، والمفردات في 10 دقائق ليحدد مسارك التعليمي وفق معيار CEFR (A1 - C2).
          </p>

          <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-700 text-right space-y-3">
            <span className="text-xs font-bold text-slate-600 block">السؤال 1 من 10: اختر الإجابة الصحيحة نحوياً:</span>
            <p className="text-xs font-sans font-bold text-slate-100" dir="ltr">
              "By the time the new server cluster arrives, our team _______ the database schema."
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs font-sans" dir="ltr">
              {['will have migrated', 'migrates', 'migrated', 'is migrating'].map((opt, i) => (
                <button
                  key={i}
                  className="p-2.5 bg-[#0f172a]/70 backdrop-blur-md border border-slate-700 hover:border-violet-500 rounded-lg text-left font-semibold text-slate-200 hover:bg-violet-50 cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={() => {
                setPlacementResult('B2');
                confetti({ particleCount: 50, spread: 70 });
              }}
              className="px-6 py-2.5 bg-violet-700 hover:bg-violet-800 text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer"
            >
              إنهاء التقييم وإصدار تقرير المستوى
            </button>
          </div>

          {placementResult && (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-center space-y-2">
              <span className="text-xs font-bold text-emerald-400 block">تم تحديد مستواك بنجاح!</span>
              <span className="text-2xl font-black text-emerald-900 font-mono">CEFR {placementResult} (Upper Intermediate)</span>
              <p className="text-xs text-slate-600">
                أنت جاهز لمسارات المحادثة التقنية المتقدمة وإعداد الشهادات الدولية.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
