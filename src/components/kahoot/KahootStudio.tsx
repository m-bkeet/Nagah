import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Play,
  Sparkles,
  Users,
  Award,
  Clock,
  CheckCircle2,
  Volume2,
  VolumeX,
  RotateCcw,
  Flame,
  Zap,
  Trophy,
  BookOpen,
  Copy,
  BarChart2,
  Bot,
  Star,
  Search,
  Upload,
  Lock,
  Unlock,
  Languages,
  Wifi,
  WifiOff,
  FileText,
  FastForward,
  X,
  Check,
  Medal,
  Crown,
  Crosshair,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Expand,
  Shrink,
  Info,
  Save,
  Trash2,
  FolderOpen,
  UserX,
  SlidersHorizontal,
  ChevronDown,
  Send
} from 'lucide-react';
import { Group, Course, Trainee } from '../../types';
import { api } from '../../services/api';
import { NagahCupLeaderboardPanel } from './NagahCupLeaderboardPanel';
import { SendTargetedQuizModal, TargetedQuizSendPayload } from './SendTargetedQuizModal';
import { NagahHootSummaryCard, NagahHootQuestionStatItem } from './NagahHootSummaryCard';
import { getAvatarMeta } from './NagahHootPlayerArena';
import { NagahHootAvatar } from './NagahHootAvatar';
import {
  buildAllCurriculumKahootDecks,
  KAHOOT_GRADE_FILTER_OPTIONS,
  KahootCurriculumGradeKey,
  KahootLibraryDeck,
  KahootQuestionItem,
  KahootGamePackage
} from '../../data/kahootCurriculumPacks';
import {
  computeRecommendedQuestionTime,
  switchQuestionTypeNonDestructively,
  NagahHootQuestionType
} from '../../utils/nagahHootHelpers';
import { connectLabWebSocket, LabWsConnection } from '../../utils/labRealtimeClient';
import {
  listLocalCourseFiles,
  getLocalCourseFile,
  detectCurriculumGradeKey,
  LocalCourseFileMeta
} from '../../utils/labCourseLibrary';
import { extractPdfPageRange } from '../../utils/pdfPageRangeExtractor';

export type { KahootQuestionItem, KahootGamePackage };

export type NagahHootAssistLevel = 'training' | 'exam_open' | 'exam_strict';
export type NagahHootGameMode = 'accuracy' | 'balanced' | 'speed' | 'teams' | 'mastery' | 'trainer_paced' | 'millionaire';

interface NagahHootPhaseDurations {
  readQuestion: number;
  readOptions: number;
  answer: number;
  reveal: number;
  allAnsweredGraceSec?: number;
}

interface TeamStandingRow {
  teamName: string;
  totalScore: number;
  playersCount: number;
  correctCount: number;
}

const GAME_MODE_OPTIONS: Array<{ id: NagahHootGameMode; label: string; hint: string }> = [
  { id: 'accuracy', label: 'دقة', hint: 'الأولوية لصحة الإجابة' },
  { id: 'balanced', label: 'متوازن', hint: 'توازن بين الدقة والسرعة' },
  { id: 'speed', label: 'سرعة', hint: 'مكافأة أكبر للأسرع' },
  { id: 'teams', label: 'فرق', hint: 'ترتيب جماعي للمجموعات' },
  { id: 'mastery', label: 'إتقان', hint: 'تراكم سلاسل الإجابة الصحيحة' },
  { id: 'millionaire', label: 'من سيربح النجاح', hint: 'سلم جوائز تصاعدي، محطات أمان كل 3 أسئلة، و3 وسائل مساعدة' },
  { id: 'trainer_paced', label: 'يدوي', hint: 'الانتقال بإدارة المدرب فقط' }
];

const HIGHLIGHT_SWATCHES = ['#fde047', '#38bdf8', '#4ade80', '#fb7185'];

export interface NagahHootSessionContext {
  gradeKey?: string;
  gradeLabel?: string;
  track?: 'languages' | 'arabic';
  courseId?: string;
  courseName?: string;
  groupId?: string;
  groupName?: string;
  branchId?: string;
}

interface KahootStudioProps {
  initialTopic?: string;
  initialQuestions?: KahootQuestionItem[];
  trainerName?: string;
  groups?: Group[];
  courses?: Course[];
  trainees?: Trainee[];
  connectedLabStudents?: Array<{ studentCode: string; studentName: string; latencyMs?: number; wsOnline?: boolean }>;
  sessionContext?: NagahHootSessionContext;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onAwardPoints?: (traineeId: string, points: number, reason: string) => void;
  embeddedMode?: boolean;
  initialBookFile?: { id: string; fileName: string; fileUrl?: string } | null;
  onMinimize?: () => void;
  onRoomStatusChange?: (info: { active: boolean; label: string }) => void;
  onClose?: () => void;
}

interface LivePlayer {
  id: string;
  nickname: string;
  avatar: string;
  hat?: string;
  useRealPhoto?: boolean;
  realName?: string;
  realPhotoUrl?: string;
  traineeId?: string;
  traineeCode?: string;
  groupId?: string;
  groupName?: string;
  score: number;
  streak: number;
  maxStreak?: number;
  correctCount: number;
  answeredCount: number;
  accuracyPct?: number;
  avgResponseMs?: number;
  rankDelta?: number;
  lastAnswerIndex?: number;
  lastEarnedPoints?: number;
  lastAnswerCorrect?: boolean;
  lastAnswerPartial?: boolean;
  starsEarned?: number;
  isBot?: boolean;
  latencyMs?: number;
  wsOnline?: boolean;
}

interface SpecialAwardItem {
  key: string;
  title: string;
  emoji: string;
  playerId: string;
  nickname: string;
  avatar?: string;
  detail: string;
}

interface CupStandingRow {
  groupId: string;
  groupName: string;
  courseName: string;
  grade?: string;
  matchesPlayed: number;
  totalPoints: number;
  avgPct: number;
  bestTopPlayer?: string;
  rank: number;
  totalCenterGroups: number;
}

// ----------------------------------------------------
// Web Audio Synthesizer for NagahHoot Live Sound FX
// ----------------------------------------------------
class NagahHootAudio {
  private ctx: AudioContext | null = null;
  private lobbyInterval: any = null;
  private isMuted = false;

  private initCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted) this.stopLobbyMusic();
  }

  public playTick(urgent = false) {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(urgent ? 980 : 720, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(420, this.ctx.currentTime + 0.05);
      gain.gain.setValueAtTime(urgent ? 0.14 : 0.08, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.06);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.06);
    } catch {}
  }

  public playCorrect() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;
    try {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, this.ctx!.currentTime + idx * 0.07);
        gain.gain.setValueAtTime(0.18, this.ctx!.currentTime + idx * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx!.currentTime + idx * 0.07 + 0.22);
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(this.ctx!.currentTime + idx * 0.07);
        osc.stop(this.ctx!.currentTime + idx * 0.07 + 0.22);
      });
    } catch {}
  }

  public playFanfare() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;
    try {
      [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, this.ctx!.currentTime + idx * 0.1);
        gain.gain.setValueAtTime(0.22, this.ctx!.currentTime + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx!.currentTime + idx * 0.1 + 0.35);
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(this.ctx!.currentTime + idx * 0.1);
        osc.stop(this.ctx!.currentTime + idx * 0.1 + 0.35);
      });
    } catch {}
  }

  public startLobbyMusic() {
    if (this.isMuted || this.lobbyInterval) return;
    this.initCtx();
    if (!this.ctx) return;
    let step = 0;
    const notes = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 261.63, 196.0];
    this.lobbyInterval = setInterval(() => {
      try {
        if (!this.ctx || this.isMuted) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[step % notes.length], this.ctx.currentTime);
        gain.gain.setValueAtTime(0.045, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.2);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.2);
        step++;
      } catch {}
    }, 340);
  }

  public stopLobbyMusic() {
    if (this.lobbyInterval) {
      clearInterval(this.lobbyInterval);
      this.lobbyInterval = null;
    }
  }
}

const kahootAudio = new NagahHootAudio();

const BUILTIN_KAHOOT_LIBRARY: KahootLibraryDeck[] = [
  {
    id: 'lib-kahoot-ai',
    gradeKey: 'general',
    deckKind: 'general',
    title: 'تحدي الذكاء الاصطناعي والتكنولوجيا الحديثة 🤖',
    description: 'تحدي مباشر يغطي مفاهيم الذكاء الاصطناعي والبرمجة',
    subject: 'تكنولوجيا المعلومات والبرمجة',
    grade: 'الصف الرابع والخامس الابتدائي',
    coverEmoji: '🤖',
    timeLimitDefault: 20,
    questions: [
      {
        id: 'q-ai-1',
        type: 'mcq',
        question: 'ما هو المكون المسؤول عن معالجة الرسوميات ونماذج الذكاء الاصطناعي بسرعة عالية؟',
        questionAr: 'ما هو المكون المسؤول عن معالجة الرسوميات ونماذج الذكاء الاصطناعي بسرعة عالية؟',
        questionEn: 'Which component is responsible for processing graphics and AI models at high speed?',
        options: ['معالج الرسوميات (GPU)', 'القرص الصلب (HDD)', 'الطابعة (Printer)', 'السماعات (Speakers)'],
        correctIndex: 0,
        timeLimit: 20,
        pointsType: 'normal',
        explanation: 'معالج الرسوميات GPU مصمم خصيصاً للعمليات الرسومية المتوازية ونماذج الذكاء الاصطناعي.',
        emojiOrTheme: '🎨'
      },
      {
        id: 'q-ai-2',
        type: 'true_false',
        question: 'يمكن لنماذج الذكاء الاصطناعي المساعدة في كتابة الكود البرمجي واكتشاف الأخطاء.',
        questionAr: 'يمكن لنماذج الذكاء الاصطناعي المساعدة في كتابة الكود البرمجي واكتشاف الأخطاء.',
        questionEn: 'AI models can assist programmers in writing code and detecting errors.',
        options: ['صواب ✅', 'خطأ ❌'],
        correctIndex: 0,
        timeLimit: 15,
        pointsType: 'normal',
        explanation: 'أدوات الذكاء الاصطناعي تساعد المبرمجين في كتابة الكود ومراجعته.',
        emojiOrTheme: '💡'
      },
      {
        id: 'q-ai-3',
        type: 'mcq',
        question: 'ما المفهوم الذي يجعل الآلة تتعلم من البيانات والأمثلة دون برمجة كل قاعدة يدوياً؟',
        questionAr: 'ما المفهوم الذي يجعل الآلة تتعلم من البيانات والأمثلة دون برمجة كل قاعدة يدوياً؟',
        questionEn: 'What concept enables machines to learn from data and examples without explicit rules?',
        options: ['تعلم الآلة (Machine Learning)', 'الطباعة السريعة', 'التصفح العادي', 'إعادة التشغيل'],
        correctIndex: 0,
        timeLimit: 20,
        pointsType: 'normal',
        explanation: 'تعلم الآلة Machine Learning هو الفرع الأساسي الذي يعلّم الأنظمة من البيانات.',
        emojiOrTheme: '🧠'
      },
      {
        id: 'q-ai-4',
        type: 'mcq',
        question: 'أي من التالي يُعد مثالاً على الحوسبة السحابية (Cloud Computing)؟',
        questionAr: 'أي من التالي يُعد مثالاً على الحوسبة السحابية (Cloud Computing)؟',
        questionEn: 'Which of the following is an example of Cloud Computing?',
        options: ['Google Drive و OneDrive', 'لوحة المفاتيح السلكية', 'كابل الشاشة HDMI', 'القرص المرن القديم'],
        correctIndex: 0,
        timeLimit: 20,
        pointsType: 'normal',
        explanation: 'تتيح الحوسبة السحابية حفظ الملفات وتشغيل التطبيقات عبر الإنترنت من أي جهاز.',
        emojiOrTheme: '☁️'
      },
      {
        id: 'q-ai-5',
        type: 'true_false',
        question: 'يُعد تفعيل التحقق بخطوتين (2FA) من أهم وسائل حماية الحسابات الرقمية.',
        questionAr: 'يُعد تفعيل التحقق بخطوتين (2FA) من أهم وسائل حماية الحسابات الرقمية.',
        questionEn: 'Enabling Two-Factor Authentication (2FA) is one of the strongest ways to protect digital accounts.',
        options: ['صواب ✅', 'خطأ ❌'],
        correctIndex: 0,
        timeLimit: 15,
        pointsType: 'normal',
        explanation: 'التحقق بخطوتين يضيف طبقة أمان ثانية بجانب كلمة المرور لمنع الاختراق.',
        emojiOrTheme: '🔐'
      },
      {
        id: 'q-ai-6',
        type: 'mcq',
        question: 'أي بروتوكول يضمن تشفير الاتصال وحماية البيانات بين المتصفح والموقع الإلكتروني؟',
        questionAr: 'أي بروتوكول يضمن تشفير الاتصال وحماية البيانات بين المتصفح والموقع الإلكتروني؟',
        questionEn: 'Which protocol encrypts and secures communication between the browser and a website?',
        options: ['HTTPS', 'HTTP', 'USB', 'BMP'],
        correctIndex: 0,
        timeLimit: 20,
        pointsType: 'normal',
        explanation: 'بروتوكول HTTPS يستخدم التشفير لحماية كلمات المرور والبيانات أثناء الإرسال.',
        emojiOrTheme: '🛡️'
      },
      {
        id: 'q-ai-7',
        type: 'mcq',
        question: 'في لغة بايثون (Python)، ما الدالة المستخدمة لطباعة النصوص والنتائج على الشاشة؟',
        questionAr: 'في لغة بايثون (Python)، ما الدالة المستخدمة لطباعة النصوص والنتائج على الشاشة؟',
        questionEn: 'In Python, which built-in function is used to display text and results on the screen?',
        options: ['print()', 'sleep()', 'paint()', 'close()'],
        correctIndex: 0,
        timeLimit: 20,
        pointsType: 'normal',
        explanation: 'تُستخدم الدالة print() في بايثون لعرض المخرجات والنصوص على الشاشة.',
        emojiOrTheme: '🐍'
      },
      {
        id: 'q-ai-8',
        type: 'true_false',
        question: 'تُستخدم ذاكرة الوصول العشوائي (RAM) للاحتفاظ المؤقت بالبيانات أثناء تشغيل البرامج.',
        questionAr: 'تُستخدم ذاكرة الوصول العشوائي (RAM) للاحتفاظ المؤقت بالبيانات أثناء تشغيل البرامج.',
        questionEn: 'Random Access Memory (RAM) is used to temporarily store data while programs are running.',
        options: ['صواب ✅', 'خطأ ❌'],
        correctIndex: 0,
        timeLimit: 15,
        pointsType: 'normal',
        explanation: 'ذاكرة RAM سريعة ومؤقتة وتحتفظ بالبيانات النشطة فقط أثناء تشغيل الجهاز.',
        emojiOrTheme: '⚡'
      },
      {
        id: 'q-ai-9',
        type: 'mcq',
        question: 'ماذا نسمي الخطوات المنطقية المرتبة لحل مشكلة معينة قبل كتابة الكود البرمجي؟',
        questionAr: 'ماذا نسمي الخطوات المنطقية المرتبة لحل مشكلة معينة قبل كتابة الكود البرمجي؟',
        questionEn: 'What do we call ordered logical steps used to solve a problem before coding?',
        options: ['الخوارزمية (Algorithm)', 'النسخ الاحتياطي', 'تنسيق الخطوط', 'حذف الملفات'],
        correctIndex: 0,
        timeLimit: 20,
        pointsType: 'double',
        explanation: 'الخوارزمية هي سلسلة خطوات واضحة ومحددة تؤدي إلى حل المشكلة بكفاءة.',
        emojiOrTheme: '🧩'
      },
      {
        id: 'q-ai-10',
        type: 'mcq',
        question: 'ما الهدف الأساسي من اختبار التطبيق على حالات مختلفة قبل نشره؟',
        questionAr: 'ما الهدف الأساسي من اختبار التطبيق على حالات مختلفة قبل نشره؟',
        questionEn: 'What is the main goal of testing an application across edge cases before release?',
        options: ['اكتشاف الأخطاء وإصلاحها وضمان الجودة', 'إبطاء سرعة المعالج', 'حذف قاعدة البيانات', 'إيقاف شبكة المعمل'],
        correctIndex: 0,
        timeLimit: 20,
        pointsType: 'double',
        explanation: 'الاختبار المبكر يضمن استقرار التطبيق وعمله بدقة لجميع المستخدمين.',
        emojiOrTheme: '🏆'
      }
    ]
  }
];

function inferGradeKey(raw: string): KahootCurriculumGradeKey {
  const detected = detectCurriculumGradeKey(raw).gradeKey;
  if (['grade4', 'grade5', 'grade6', 'prep1', 'prep2', 'prep3', 'sec1', 'sec2'].includes(detected)) {
    return detected as KahootCurriculumGradeKey;
  }
  return 'grade4';
}

function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return (
    sessionStorage.getItem('nagah_trainer_portal_token') ||
    localStorage.getItem('nagah_trainer_portal_token') ||
    sessionStorage.getItem('success_v7_token') ||
    localStorage.getItem('success_v7_token') ||
    sessionStorage.getItem('token') ||
    localStorage.getItem('token')
  );
}

export const KahootStudio: React.FC<KahootStudioProps> = ({
  initialTopic,
  initialQuestions,
  trainerName = 'المدرب المشرف',
  groups = [],
  courses = [],
  trainees = [],
  connectedLabStudents = [],
  sessionContext,
  onShowToast,
  onAwardPoints,
  embeddedMode = false,
  initialBookFile = null,
  onMinimize,
  onRoomStatusChange,
  onClose
}) => {
  const allLibraryDecks = useMemo<KahootLibraryDeck[]>(
    () => [...buildAllCurriculumKahootDecks(), ...BUILTIN_KAHOOT_LIBRARY],
    []
  );

  // Auto-detect Grade + Track from sessionContext (Group / Course / Grade)
  const detectedTrack: 'languages' | 'arabic' = useMemo(() => {
    if (sessionContext?.track) return sessionContext.track;
    const text = `${sessionContext?.courseName || ''} ${sessionContext?.groupName || ''} ${initialTopic || ''}`;
    if (/-a\b|عربي|منهج\s*عربي|arabic/i.test(text)) return 'arabic';
    return 'languages';
  }, [sessionContext?.track, sessionContext?.courseName, sessionContext?.groupName, initialTopic]);

  const detectedGradeKey: KahootCurriculumGradeKey = useMemo(() => {
    if (sessionContext?.gradeKey && ['grade4', 'grade5', 'grade6', 'prep1', 'prep2', 'prep3', 'sec1', 'sec2'].includes(sessionContext.gradeKey)) {
      return sessionContext.gradeKey as KahootCurriculumGradeKey;
    }
    return inferGradeKey(`${sessionContext?.courseName || ''} ${sessionContext?.groupName || ''} ${initialTopic || ''}`);
  }, [sessionContext?.gradeKey, sessionContext?.courseName, sessionContext?.groupName, initialTopic]);

  const [activeTab, setActiveTab] = useState<'live_host' | 'ai_creator' | 'library' | 'challenge' | 'reports' | 'nagah_cup'>('live_host');
  const [sourcePanelOpen, setSourcePanelOpen] = useState<boolean>(false);
  const [sourceMode, setSourceMode] = useState<'curriculum' | 'pdf'>('curriculum');
  const [showSettingsMenu, setShowSettingsMenu] = useState<boolean>(false);
  const settingsMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showSettingsMenu) return;
    const onOutside = (ev: MouseEvent) => {
      if (settingsMenuRef.current && !settingsMenuRef.current.contains(ev.target as Node)) {
        setShowSettingsMenu(false);
      }
    };
    const onEsc = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setShowSettingsMenu(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [showSettingsMenu]);

  // Quick Curriculum Selection State
  const [selectedGradeKey, setSelectedGradeKey] = useState<KahootCurriculumGradeKey>(detectedGradeKey);
  const [selectedTrack, setSelectedTrack] = useState<'languages' | 'arabic'>(detectedTrack);
  const [selectedLessonIds, setSelectedLessonIds] = useState<string[]>([]);
  const [selectWholeCurriculum, setSelectWholeCurriculum] = useState<boolean>(true);
  const [quickQuestionCount, setQuickQuestionCount] = useState<number>(10);
  const [useAutoTime, setUseAutoTime] = useState<boolean>(true);
  const [customTimeSeconds, setCustomTimeSeconds] = useState<number>(20);

  // Library Filters
  const [libGradeFilter, setLibGradeFilter] = useState<'all' | KahootCurriculumGradeKey>(detectedGradeKey);
  const [libKindFilter, setLibKindFilter] = useState<'all' | 'lesson' | 'full_term'>('all');
  const [libSearch, setLibSearch] = useState<string>('');

  // Book Page Range AI Extractor State
  const [localBooks, setLocalBooks] = useState<LocalCourseFileMeta[]>([]);
  const [pushedGroupFiles, setPushedGroupFiles] = useState<Array<{ id: string; fileName: string; fileUrl?: string; timestamp?: number }>>([]);
  const [selectedLocalBookId, setSelectedLocalBookId] = useState<string>('');
  const [uploadedBookFile, setUploadedBookFile] = useState<File | null>(null);
  const [pageFrom, setPageFrom] = useState<number>(1);
  const [pageTo, setPageTo] = useState<number>(6);
  const [bookTopicNote, setBookTopicNote] = useState<string>(initialTopic || '');
  const [bookQuestionCount, setBookQuestionCount] = useState<number>(10);
  const [isGeneratingFromBook, setIsGeneratingFromBook] = useState<boolean>(false);

  // Nagah Cup multi-group assignment state (existing secondary tab)
  const [cupTitle, setCupTitle] = useState<string>(`كأس النجاح — ${sessionContext?.courseName || 'تحدي المجموعات'}`);
  const [cupCourseId, setCupCourseId] = useState<string>(sessionContext?.courseId || courses[0]?.id || '');
  const [cupDurationDays, setCupDurationDays] = useState<number>(3);
  const [cupSelectedGroupIds, setCupSelectedGroupIds] = useState<string[]>(() => groups.map((g) => g.id));
  const [isLaunchingCup, setIsLaunchingCup] = useState<boolean>(false);

  // Active Game Package
  const [activeGame, setActiveGame] = useState<KahootGamePackage>(() => {
    if (initialQuestions && initialQuestions.length > 0) {
      return {
        id: `nh-init-${Date.now()}`,
        title: initialTopic ? `نجاح هوت: ${initialTopic}` : 'تحدي نجاح هوت المباشر',
        description: 'مسابقة تفاعلية مباشرة في القاعة',
        subject: sessionContext?.courseName || 'تكنولوجيا المعلومات والبرمجة',
        grade: sessionContext?.gradeLabel || 'الصف الحالي',
        coverEmoji: '⚡',
        timeLimitDefault: 20,
        questions: initialQuestions
      };
    }
    const matchingFullTerm = allLibraryDecks.find((d) => d.gradeKey === detectedGradeKey && d.deckKind === 'full_term');
    return matchingFullTerm || BUILTIN_KAHOOT_LIBRARY[0];
  });

  const [showPreviewModal, setShowPreviewModal] = useState<boolean>(false);
  const [draftQuestions, setDraftQuestions] = useState<KahootQuestionItem[]>([]);
  const [savedQuizzes, setSavedQuizzes] = useState<Array<KahootGamePackage & { updatedAt?: string }>>([]);
  const [showSavedQuizzesMenu, setShowSavedQuizzesMenu] = useState<boolean>(false);
  const [isSavingQuiz, setIsSavingQuiz] = useState<boolean>(false);

  const getQuizAuthHeaders = (): Record<string, string> => {
    const token =
      sessionStorage.getItem('success_v7_token') ||
      localStorage.getItem('success_v7_token') ||
      sessionStorage.getItem('nagah_trainer_portal_token') ||
      localStorage.getItem('nagah_trainer_portal_token') ||
      '';
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
  };

  const fetchSavedQuizzes = async () => {
    try {
      const res = await fetch('/api/nagahhoot/quizzes', { headers: getQuizAuthHeaders() });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data?.quizzes)) {
        setSavedQuizzes(data.quizzes);
      }
    } catch {}
  };

  useEffect(() => {
    fetchSavedQuizzes();
  }, []);

  const handleSaveQuizPermanently = async (pkg: KahootGamePackage) => {
    if (!pkg || !Array.isArray(pkg.questions) || pkg.questions.length === 0) {
      onShowToast('أضف سؤالاً واحداً على الأقل قبل الحفظ الدائم', 'error');
      return;
    }
    setIsSavingQuiz(true);
    try {
      const res = await fetch('/api/nagahhoot/quizzes', {
        method: 'POST',
        headers: getQuizAuthHeaders(),
        body: JSON.stringify({
          id: pkg.id,
          title: pkg.title,
          description: pkg.description,
          subject: pkg.subject,
          grade: pkg.grade,
          coverEmoji: pkg.coverEmoji,
          timeLimitDefault: pkg.timeLimitDefault,
          questions: pkg.questions,
          createdBy: trainerName || 'المدرب'
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'تعذر حفظ المسابقة');
      await fetchSavedQuizzes();
      onShowToast(`تم حفظ المسابقة "${pkg.title}" بشكل دائم (${pkg.questions.length} سؤال)`, 'success');
    } catch (err: any) {
      onShowToast(err?.message || 'فشل الحفظ الدائم للمسابقة', 'error');
    } finally {
      setIsSavingQuiz(false);
    }
  };

  const handleDeleteSavedQuiz = async (quizId: string) => {
    try {
      const res = await fetch(`/api/nagahhoot/quizzes/${encodeURIComponent(quizId)}`, {
        method: 'DELETE',
        headers: getQuizAuthHeaders()
      });
      if (res.ok) {
        setSavedQuizzes((prev) => prev.filter((q) => q.id !== quizId));
        onShowToast('تم حذف المسابقة من المكتبة المحفوظة', 'info');
      }
    } catch {}
  };

  // Authoritative Server Room State (Zero-Quota LAN WebSocket)
  const wsConnRef = useRef<LabWsConnection | null>(null);
  const lastNhAppliedRef = useRef<{ roomId: string; updatedAt: number }>({ roomId: '', updatedAt: 0 });
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [wsLatencyMs, setWsLatencyMs] = useState<number | null>(null);
  const [wsConnectedStudents, setWsConnectedStudents] = useState<
    Array<{ studentCode: string; studentName: string; latencyMs?: number; wsOnline?: boolean }>
  >([]);
  const [roomActiveOnServer, setRoomActiveOnServer] = useState<boolean>(false);
  const roomActiveRef = useRef<boolean>(false);
  roomActiveRef.current = roomActiveOnServer;
  const branchIdRef = useRef<string>(sessionContext?.branchId || 'global');
  branchIdRef.current = sessionContext?.branchId || 'global';
  const [gamePin, setGamePin] = useState<string>('849 201');
  const [hostStage, setHostStage] = useState<'lobby' | 'get_ready' | 'read_question' | 'read_options' | 'question' | 'reveal_answer' | 'leaderboard' | 'podium'>('lobby');
  const onRoomStatusChangeRef = useRef(onRoomStatusChange);
  onRoomStatusChangeRef.current = onRoomStatusChange;
  useEffect(() => {
    onRoomStatusChangeRef.current?.({
      active: Boolean(roomActiveOnServer),
      label: roomActiveOnServer
        ? `نجاح هوت: ${activeGame?.title || 'مسابقة نشطة'} (${joinedPlayers.length} طالب)`
        : ''
    });
  }, [roomActiveOnServer, hostStage, joinedPlayers.length]);
  const [assistLevel, setAssistLevel] = useState<NagahHootAssistLevel>('exam_open');
  const [gameMode, setGameMode] = useState<NagahHootGameMode>('trainer_paced');
  const [phasedModeEnabled, setPhasedModeEnabled] = useState<boolean>(true);
  const [phaseDurations, setPhaseDurations] = useState<NagahHootPhaseDurations>({
    readQuestion: 4,
    readOptions: 0,
    answer: 30,
    reveal: 4,
    allAnsweredGraceSec: 3
  });
  const [maxStarsPerMatch, setMaxStarsPerMatch] = useState<number>(10);
  const studioRootRef = useRef<HTMLDivElement | null>(null);
  const [isExpandedWorkspace, setIsExpandedWorkspace] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [reduceMotion, setReduceMotion] = useState<boolean>(false);
  const [trainerVoiceCue, setTrainerVoiceCue] = useState<boolean>(false);
  const [teamStandings, setTeamStandings] = useState<TeamStandingRow[]>([]);
  const [questionStats, setQuestionStats] = useState<Record<string, NagahHootQuestionStatItem>>({});
  const [missedQuestions, setMissedQuestions] = useState<NagahHootQuestionStatItem[]>([]);
  const [masteryRoundCount, setMasteryRoundCount] = useState<number>(0);
  const [highlightedWordIndices, setHighlightedWordIndices] = useState<number[]>([]);
  const [answerKeyColor, setAnswerKeyColor] = useState<string>('#fde047');
  const [laserMode, setLaserMode] = useState<boolean>(false);
  const [hostLaserPos, setHostLaserPos] = useState<{ x: number; y: number } | null>(null);
  const lastLaserSendRef = useRef<number>(0);
  const [autoAdvance, setAutoAdvance] = useState<boolean>(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [timerSeconds, setTimerSeconds] = useState<number>(30);
  const [joinedPlayers, setJoinedPlayers] = useState<LivePlayer[]>([]);
  const [responsesCount, setResponsesCount] = useState<number>(0);
  const [answeredPlayerIds, setAnsweredPlayerIds] = useState<string[]>([]);
  const [answerBreakdown, setAnswerBreakdown] = useState<number[]>([0, 0, 0, 0]);
  const [endedEarly, setEndedEarly] = useState<boolean>(false);
  const [questionsPlayed, setQuestionsPlayed] = useState<number>(0);
  const [currentMaxDurationSec, setCurrentMaxDurationSec] = useState<number>(30);
  const [easiestQuestion, setEasiestQuestion] = useState<NagahHootQuestionStatItem | null>(null);
  const [lessonAnalytics, setLessonAnalytics] = useState<any[]>([]);
  const [unlinkedQuestionCount, setUnlinkedQuestionCount] = useState<number>(0);
  const [suspiciousActivity, setSuspiciousActivity] = useState<Array<{ id: string; playerId: string; playerName: string; reason: string; severity: 'low' | 'medium' | 'high'; questionIndex: number; reactionMs?: number; timestamp: number; reviewed?: boolean }>>([]);
  // Item 8: pick a specific student and send them a targeted quiz
  const [targetQuizPlayer, setTargetQuizPlayer] = useState<{ id?: string; nickname?: string; traineeCode?: string } | null>(null);
  const [isSendingTargetQuiz, setIsSendingTargetQuiz] = useState<boolean>(false);
  const [specialAwards, setSpecialAwards] = useState<SpecialAwardItem[]>([]);
  const [liveReactions, setLiveReactions] = useState<Array<{ id: string; emoji: string; fromName: string }>>([]);
  const [cupStandings, setCupStandings] = useState<CupStandingRow[]>([]);
  const [activeGroupCupRank, setActiveGroupCupRank] = useState<CupStandingRow | null>(null);

  const mergedConnectedLabStudents = useMemo(() => {
    const map = new Map<string, { studentCode: string; studentName: string; latencyMs?: number; wsOnline?: boolean }>();
    [...connectedLabStudents, ...wsConnectedStudents].forEach((s) => {
      const code = String(s?.studentCode || '').trim().toUpperCase();
      if (!code) return;
      const prev = map.get(code);
      map.set(code, {
        studentCode: code,
        studentName: s.studentName || prev?.studentName || code,
        latencyMs: typeof s.latencyMs === 'number' ? s.latencyMs : prev?.latencyMs,
        wsOnline: typeof s.wsOnline === 'boolean' ? s.wsOnline : prev?.wsOnline
      });
    });
    return Array.from(map.values());
  }, [connectedLabStudents, wsConnectedStudents]);

  // Host UI Toggles
  const [isAudioMuted, setIsAudioMuted] = useState<boolean>(false);
  const [showHostTranslation, setShowHostTranslation] = useState<boolean>(true);
  const [showReviewAnswers, setShowReviewAnswers] = useState<boolean>(false);
  const [showLiveScoresDuringQuestion, setShowLiveScoresDuringQuestion] = useState<boolean>(true);
  const [awardedRoundKey, setAwardedRoundKey] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState<boolean>(false);

  // Solo self-check fallback state
  const [soloCurrentIndex, setSoloCurrentIndex] = useState<number>(0);
  const [soloSelectedOption, setSoloSelectedOption] = useState<number | null>(null);
  const [soloShowAnswer, setSoloShowAnswer] = useState<boolean>(false);
  const [soloScore, setSoloScore] = useState<number>(0);

  const prevStageRef = useRef<string>('lobby');
  const currentQIndexRef = useRef<number>(0);
  const currentEpochRef = useRef<number>(0);
  const currentMasteryRef = useRef<number>(0);

  const kahootColors = [
    { bg: 'bg-rose-600 hover:bg-rose-500', text: 'text-white', shape: '▲', name: 'أحمر' },
    { bg: 'bg-blue-600 hover:bg-blue-500', text: 'text-white', shape: '◆', name: 'أزرق' },
    { bg: 'bg-amber-400 hover:bg-amber-300', text: 'text-slate-950', shape: '●', name: 'أصفر' },
    { bg: 'bg-emerald-600 hover:bg-emerald-500', text: 'text-white', shape: '■', name: 'أخضر' }
  ];

  // Load saved local grade books + already-uploaded group files automatically
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const files = await listLocalCourseFiles({
          courseId: sessionContext?.courseId,
          gradeKey: selectedGradeKey,
          matchText: `${sessionContext?.courseName || ''} ${sessionContext?.groupName || ''}`
        });
        const allFiles = files.length > 0 ? files : await listLocalCourseFiles();
        if (!active) return;
        const pdfOrImages = allFiles.filter((f) => f.fileType === 'pdf' || f.fileType === 'image');
        setLocalBooks(pdfOrImages);

        // Also fetch already-pushed group files from the lab server so trainers never have to re-upload
        const token = getAuthToken();
        const pfRes = await fetch('/api/agent/pushed-files', {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined
        }).catch(() => null);
        const pfJson = pfRes && pfRes.ok ? await pfRes.json().catch(() => null) : null;
        const remoteList: Array<{ id: string; fileName: string; fileUrl?: string; timestamp?: number }> = Array.isArray(pfJson?.files)
          ? pfJson.files.filter((f: any) => f?.id && f?.fileName)
          : [];
        if (!active) return;
        setPushedGroupFiles(remoteList);

        if (initialBookFile?.id) {
          setSourcePanelOpen(true);
          setActiveTab('live_host');
          const matchesLocal = pdfOrImages.find(
            (b) => b.id === initialBookFile.id || b.fileName.trim().toLowerCase() === initialBookFile.fileName.trim().toLowerCase()
          );
          if (matchesLocal) {
            setSelectedLocalBookId(matchesLocal.id);
          } else {
            const matchesRemote = remoteList.find(
              (r) => r.id === initialBookFile.id || r.fileName.trim().toLowerCase() === initialBookFile.fileName.trim().toLowerCase()
            );
            if (matchesRemote) {
              setSelectedLocalBookId(`pushed:${matchesRemote.id}`);
            } else {
              // Ensure the passed file appears even if list refresh was brief
              setPushedGroupFiles((prev) => [
                { id: initialBookFile.id, fileName: initialBookFile.fileName, fileUrl: initialBookFile.fileUrl },
                ...prev
              ]);
              setSelectedLocalBookId(`pushed:${initialBookFile.id}`);
            }
          }
          setBookTopicNote((prev) => prev || initialBookFile.fileName.replace(/\.(pdf|png|jpe?g|webp)$/i, ''));
        } else if (!selectedLocalBookId) {
          if (pdfOrImages.length > 0) {
            setSelectedLocalBookId(pdfOrImages[0].id);
          } else if (remoteList.length > 0) {
            setSelectedLocalBookId(`pushed:${remoteList[0].id}`);
          }
        }
      } catch {}
    })();
    return () => {
      active = false;
    };
  }, [selectedGradeKey, sessionContext?.courseId, sessionContext?.courseName, sessionContext?.groupName, initialBookFile?.id]);

  // NOTE: Never auto-close active Nagah Hoot rooms on tab switch, unmount, or pagehide — trainer explicitly ends via "إنهاء وإعلان النتيجة" or "إغلاق المسابقة".

  const applyServerState = (s: any) => {
    if (!s) return;
    const incomingRoomId = String(s.roomId || '');
    const incomingUpdatedAt = Number(s.updatedAt || 0);
    const incomingMastery = Number(s.masteryRoundCount ?? currentMasteryRef.current);
    const incomingEpoch = Number(s.questionEpoch ?? currentEpochRef.current);
    const incomingQIdx = Number(s.currentQuestionIndex ?? currentQIndexRef.current);
    const stageRank: Record<string, number> = {
      lobby: 0,
      get_ready: 1,
      read_question: 2,
      read_options: 3,
      question: 4,
      reveal_answer: 5,
      leaderboard: 6,
      podium: 7
    };
    if (
      s.isActive &&
      incomingRoomId &&
      incomingRoomId === lastNhAppliedRef.current.roomId
    ) {
      if (incomingUpdatedAt > 0 && incomingUpdatedAt < lastNhAppliedRef.current.updatedAt) {
        return;
      }
      if (incomingMastery < currentMasteryRef.current) return;
      if (incomingMastery === currentMasteryRef.current && incomingEpoch < currentEpochRef.current) return;
      if (
        incomingMastery === currentMasteryRef.current &&
        incomingEpoch === currentEpochRef.current &&
        incomingQIdx < currentQIndexRef.current
      ) {
        return;
      }
      if (
        incomingMastery === currentMasteryRef.current &&
        incomingEpoch === currentEpochRef.current &&
        incomingQIdx === currentQIndexRef.current &&
        (stageRank[String(s.stage || 'lobby')] ?? 0) < (stageRank[String(prevStageRef.current || 'lobby')] ?? 0)
      ) {
        return;
      }
    }
    if (s.isActive) {
      lastNhAppliedRef.current = {
        roomId: incomingRoomId || lastNhAppliedRef.current.roomId,
        updatedAt: Math.max(incomingUpdatedAt, lastNhAppliedRef.current.updatedAt)
      };
    } else if (
      s.closedByHost === true ||
      !lastNhAppliedRef.current.roomId ||
      (incomingUpdatedAt > 0 && incomingUpdatedAt >= lastNhAppliedRef.current.updatedAt)
    ) {
      lastNhAppliedRef.current = { roomId: '', updatedAt: Math.max(incomingUpdatedAt, lastNhAppliedRef.current.updatedAt) };
    } else {
      // Ignore cold/stale Lambda returning { isActive: false, updatedAt: 0 } while trainer room is live!
      return;
    }
    setRoomActiveOnServer(Boolean(s.isActive));
    if (!s.isActive) {
      prevStageRef.current = 'lobby';
      currentQIndexRef.current = 0;
      currentEpochRef.current = 0;
      currentMasteryRef.current = 0;
      setHostStage('lobby');
      setShowLiveScoresDuringQuestion(false);
      setJoinedPlayers([]);
      setResponsesCount(0);
      setAnswerBreakdown([0, 0, 0, 0]);
      setTeamStandings([]);
      setQuestionStats({});
      setMissedQuestions([]);
      setMasteryRoundCount(0);
      setEndedEarly(false);
      setQuestionsPlayed(0);
      setEasiestQuestion(null);
      setLessonAnalytics([]);
      setUnlinkedQuestionCount(0);
      setSuspiciousActivity([]);
      setSpecialAwards([]);
      setHighlightedWordIndices([]);
      setHostLaserPos(null);
      return;
    }
    if (Array.isArray(s.questions) && s.questions.length > 0) {
      setActiveGame((prev) => {
        const sameLen = prev.questions.length === s.questions.length;
        const sameIds =
          sameLen &&
          prev.questions.every((q, idx) => String(q.id || '') === String(s.questions[idx]?.id || ''));
        if (sameIds && (!s.title || prev.title === s.title)) {
          return prev;
        }
        return {
          ...prev,
          id: incomingRoomId || prev.id,
          title: s.title || prev.title,
          subject: s.subject || prev.subject,
          grade: s.grade || prev.grade,
          timeLimitDefault: Number(s.defaultTimeLimit || prev.timeLimitDefault || 20),
          questions: s.questions
        };
      });
    }
    if (s.pin) setGamePin(s.pin);
    if (s.stage) {
      if (s.stage !== prevStageRef.current) {
        if (s.stage === 'reveal_answer') kahootAudio.playCorrect();
        if (s.stage === 'podium') kahootAudio.playFanfare();
        if (s.stage === 'read_question' || s.stage === 'read_options' || s.stage === 'question' || s.stage === 'lobby') {
          setShowReviewAnswers(false);
        }
        if (s.stage === 'lobby' || s.stage === 'get_ready') {
          setAwardedRoundKey(null);
        }
        prevStageRef.current = s.stage;
      }
      setHostStage(s.stage);
    }
    if (s.assistLevel) setAssistLevel(s.assistLevel);
    if (s.gameMode) setGameMode(s.gameMode);
    if (typeof s.phasedModeEnabled === 'boolean') setPhasedModeEnabled(s.phasedModeEnabled);
    if (s.phaseDurations) setPhaseDurations(s.phaseDurations);
    if (typeof s.maxStarsPerMatch === 'number') setMaxStarsPerMatch(s.maxStarsPerMatch);
    if (typeof s.showLiveScoresDuringQuestion === 'boolean') setShowLiveScoresDuringQuestion(s.showLiveScoresDuringQuestion);
    if (Array.isArray(s.teamStandings)) setTeamStandings(s.teamStandings);
    if (s.questionStats && typeof s.questionStats === 'object') setQuestionStats(s.questionStats);
    if (Array.isArray(s.missedQuestions)) setMissedQuestions(s.missedQuestions);
    if (typeof s.masteryRoundCount === 'number') {
      currentMasteryRef.current = s.masteryRoundCount;
      setMasteryRoundCount(s.masteryRoundCount);
    }
    if (typeof s.endedEarly === 'boolean') setEndedEarly(s.endedEarly);
    if (typeof s.questionsPlayed === 'number') setQuestionsPlayed(s.questionsPlayed);
    if (typeof s.currentMaxDurationSec === 'number') setCurrentMaxDurationSec(s.currentMaxDurationSec);
    if (s.easiestQuestion !== undefined) setEasiestQuestion(s.easiestQuestion || null);
    if (Array.isArray(s.lessonAnalytics)) setLessonAnalytics(s.lessonAnalytics);
    if (typeof s.unlinkedQuestionCount === 'number') setUnlinkedQuestionCount(s.unlinkedQuestionCount);
    if (Array.isArray(s.suspiciousActivity)) setSuspiciousActivity(s.suspiciousActivity);
    if (Array.isArray(s.specialAwards)) setSpecialAwards(s.specialAwards);
    if (Array.isArray(s.highlightedWordIndices)) setHighlightedWordIndices(s.highlightedWordIndices);
    if (typeof s.answerKeyColor === 'string') setAnswerKeyColor(s.answerKeyColor);
    if (typeof s.autoAdvance === 'boolean') setAutoAdvance(s.autoAdvance);
    if (typeof s.currentQuestionIndex === 'number') {
      currentQIndexRef.current = s.currentQuestionIndex;
      setCurrentQuestionIndex(s.currentQuestionIndex);
    }
    if (typeof s.questionEpoch === 'number') {
      currentEpochRef.current = s.questionEpoch;
    }
    if (typeof s.timerSeconds === 'number') setTimerSeconds(s.timerSeconds);
    if (Array.isArray(s.players)) setJoinedPlayers(s.players);
    if (typeof s.responsesCount === 'number') setResponsesCount(s.responsesCount);
    if (Array.isArray(s.answeredPlayerIds)) setAnsweredPlayerIds(s.answeredPlayerIds);
    if (Array.isArray(s.answerBreakdown)) setAnswerBreakdown(s.answerBreakdown);
    if (Array.isArray(s.cupStandings)) setCupStandings(s.cupStandings);
    if (s.activeGroupCupRank !== undefined) setActiveGroupCupRank(s.activeGroupCupRank);
  };

  // Connect WebSocket to Server NagahHoot Room + Initial LAN HTTP Hydration
  useEffect(() => {
    const token = getAuthToken() || undefined;
    let cancelled = false;

    fetch('/api/nagahhoot/state?role=trainer', {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined
    })
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && json?.success && json?.state) {
          applyServerState(json.state);
        }
      })
      .catch(() => {});

    const conn = connectLabWebSocket({
      role: 'trainer',
      token,
      branchId: sessionContext?.branchId || 'global',
      onStatusChange: (connected) => setWsConnected(connected),
      onLatencyChange: (ms) => setWsLatencyMs(ms),
      onEvent: (event, data) => {
        if (event === 'lab:init') {
          if (data?.nagahhootState) applyServerState(data.nagahhootState);
          if (Array.isArray(data?.stats?.connectedStudents)) {
            setWsConnectedStudents(data.stats.connectedStudents);
          }
        } else if (event === 'lab:stats' && Array.isArray(data?.connectedStudents)) {
          setWsConnectedStudents(data.connectedStudents);
        } else if (event === 'nagahhoot:state') {
          applyServerState(data);
        } else if (event === 'nagahhoot:tick' && typeof data?.timerSeconds === 'number') {
          if (data.stage && data.stage !== prevStageRef.current) return;
          if (typeof data.questionIndex === 'number' && data.questionIndex !== currentQIndexRef.current) return;
          if (typeof data.questionEpoch === 'number' && data.questionEpoch !== currentEpochRef.current) return;
          setTimerSeconds(data.timerSeconds);
          if (data.timerSeconds <= 5 && data.timerSeconds > 0) {
            kahootAudio.playTick(true);
          }
        } else if (event === 'nagahhoot:reaction' && data?.emoji) {
          const item = {
            id: String(data.id || `${Date.now()}-${Math.random()}`),
            emoji: String(data.emoji),
            fromName: String(data.fromName || 'بطل النجاح')
          };
          setLiveReactions((prev) => [...prev.slice(-4), item]);
          setTimeout(() => {
            setLiveReactions((prev) => prev.filter((r) => r.id !== item.id));
          }, 2600);
        }
      }
    });

    wsConnRef.current = conn;
    return () => {
      cancelled = true;
      conn.close();
      wsConnRef.current = null;
    };
  }, [sessionContext?.branchId]);

  // Zero-Quota LAN HTTP fallback poll when room is active & WS temporarily disconnected
  useEffect(() => {
    if (!roomActiveOnServer || wsConnected) return;
    const token = getAuthToken();
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetch('/api/nagahhoot/state?role=trainer', {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined
      })
        .then((r) => r.json())
        .then((json) => {
          if (json?.success && json?.state) applyServerState(json.state);
        })
        .catch(() => {});
    }, 2000);
    return () => clearInterval(timer);
  }, [roomActiveOnServer, wsConnected]);

  const [lobbyMusicEnabled, setLobbyMusicEnabled] = useState<boolean>(false);

  useEffect(() => {
    kahootAudio.setMuted(isAudioMuted);
  }, [isAudioMuted]);

  useEffect(() => {
    if (hostStage === 'lobby' && roomActiveOnServer && !isAudioMuted && lobbyMusicEnabled) {
      kahootAudio.startLobbyMusic();
    } else {
      kahootAudio.stopLobbyMusic();
    }
    return () => kahootAudio.stopLobbyMusic();
  }, [hostStage, roomActiveOnServer, isAudioMuted, lobbyMusicEnabled]);

  const sendHostCommand = async (event: string, data?: any): Promise<boolean> => {
    const token = getAuthToken();
    try {
      const res = await fetch('/api/lab/nagahhoot/host', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          event,
          data: data || {},
          branchId: sessionContext?.branchId || 'global'
        })
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        if (json.state) applyServerState(json.state);
        if (json.cloudSynced === false) {
          const now = Date.now();
          const lastWarn = Number((window as any).__nagahLastNhCloudWarnAt || 0);
          if (now - lastWarn > 12000) {
            (window as any).__nagahLastNhCloudWarnAt = now;
            const reason = json.cloudQuota?.writeBlocked
              ? 'ضغط كوتا السحابة مؤقتاً'
              : 'تعذّر الحفظ في السحابة';
            onShowToast(
              `⚠️ تم تنفيذ الأمر محلياً لكن ${reason} — إذا لم يصل لأجهزة المتدربين على الإنترنت استخدم رابط الشبكة المحلية (LAN)`,
              'error'
            );
          }
        }
        return true;
      }
      if (wsConnRef.current?.isConnected() && wsConnRef.current.send(event, data)) {
        return true;
      }
      if (json?.error) {
        onShowToast(json.error, 'error');
      } else {
        onShowToast('تعذر إرسال الأمر لسيرفر المعمل المحلي — تأكد من تسجيل الدخول', 'error');
      }
      return false;
    } catch {
      if (wsConnRef.current?.isConnected() && wsConnRef.current.send(event, data)) {
        return true;
      }
      onShowToast('تعذر الاتصال بسيرفر المعمل المحلي', 'error');
      return false;
    }
  };

  // Open/Broadcast active deck onto LAN server (Zero-Quota HTTP + WS broadcast)
  const openRoomOnServer = async (pkg: KahootGamePackage, resetPlayers = true): Promise<boolean> => {
    const ok = await sendHostCommand('nagahhoot:host_open', {
      roomId: `${pkg.id || 'room'}-${Date.now()}`,
      pin: gamePin,
      title: pkg.title,
      subject: sessionContext?.courseName || pkg.subject,
      grade: sessionContext?.gradeLabel || pkg.grade,
      courseId: sessionContext?.courseId,
      courseName: sessionContext?.courseName,
      groupId: sessionContext?.groupId,
      groupName: sessionContext?.groupName,
      branchId: sessionContext?.branchId || 'global',
      track: selectedTrack,
      assistLevel,
      gameMode,
      phasedModeEnabled,
      phaseDurations: {
        ...phaseDurations,
        answer: useAutoTime
          ? Math.round(
              pkg.questions.reduce((sum, q) => sum + computeRecommendedQuestionTime(q as any), 0) /
                Math.max(1, pkg.questions.length)
            )
          : customTimeSeconds
      },
      autoAdvance,
      showLiveScoresDuringQuestion,
      autoPullConnected: true,
      extraStudents: mergedConnectedLabStudents,
      defaultTimeLimit: useAutoTime ? 20 : customTimeSeconds,
      resetPlayers,
      questions: pkg.questions.map((q) => ({
        ...q,
        timeLimit: useAutoTime ? computeRecommendedQuestionTime(q as any) : customTimeSeconds,
        timeLimitCustomized: !useAutoTime
      }))
    });
    if (ok) {
      setRoomActiveOnServer(true);
      setHostStage('lobby');
    }
    return ok;
  };

  const handleClearRoomPlayers = async () => {
    if (!roomActiveOnServer) {
      setJoinedPlayers([]);
      return;
    }
    const ok = await sendHostCommand('nagahhoot:clear_players');
    if (ok) {
      setJoinedPlayers([]);
      setResponsesCount(0);
      onShowToast('تم تصفير قائمة الطلاب في المسابقة بنجاح', 'info');
    }
  };

  const handleCancelAndCloseRoom = async () => {
    await sendHostCommand('nagahhoot:close');
    kahootAudio.stopLobbyMusic();
    setRoomActiveOnServer(false);
    setHostStage('lobby');
    setJoinedPlayers([]);
    setResponsesCount(0);
    prevStageRef.current = 'lobby';
    onShowToast('تم إلغاء وإغلاق المسابقة على جميع أجهزة الطلاب والعودة للشاشة الرئيسية', 'info');
  };

  const handlePullConnectedStudents = async () => {
    if (!roomActiveOnServer) {
      const ok = await openRoomOnServer(activeGame, true);
      if (ok) onShowToast('تم فتح الغرفة وبثّها تلقائياً لجميع الطلاب المتصلين!', 'success');
      return;
    }
    const ok = await sendHostCommand('nagahhoot:pull_connected_students', {
      branchId: sessionContext?.branchId || 'global',
      extraStudents: mergedConnectedLabStudents
    });
    if (ok) {
      onShowToast(`تم سحب جميع الطلاب المتصلين في المعمل (${mergedConnectedLabStudents.length}) للمسابقة!`, 'success');
    }
  };

  // Available lessons for selected grade
  const lessonsForSelectedGrade = useMemo(() => {
    return allLibraryDecks.filter((d) => d.gradeKey === selectedGradeKey && d.deckKind === 'lesson');
  }, [allLibraryDecks, selectedGradeKey]);

  const filteredLibraryDecks = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    return allLibraryDecks.filter((deck) => {
      if (libGradeFilter !== 'all' && deck.gradeKey !== libGradeFilter) return false;
      if (libKindFilter !== 'all' && deck.deckKind !== libKindFilter) return false;
      if (q) {
        const hay = `${deck.title} ${deck.description} ${deck.grade} ${deck.subject}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allLibraryDecks, libGradeFilter, libKindFilter, libSearch]);

  // Instant Zero-Cost Curriculum Quiz Assembly
  const handleBuildAndLaunchCurriculumQuiz = () => {
    const poolDecks = selectWholeCurriculum
      ? lessonsForSelectedGrade
      : lessonsForSelectedGrade.filter((d) => selectedLessonIds.includes(d.lessonId || d.id));

    const sourceDecks = poolDecks.length > 0 ? poolDecks : lessonsForSelectedGrade;
    const combinedQuestions = sourceDecks.flatMap((d) => d.questions);

    if (combinedQuestions.length === 0) {
      onShowToast('اختر درساً واحداً على الأقل أو فعّل المنهج كله', 'error');
      return;
    }

    // Balanced sampling across selected lessons
    const targetCount = Math.min(quickQuestionCount, combinedQuestions.length);
    const step = Math.max(1, Math.floor(combinedQuestions.length / targetCount));
    const sampled = combinedQuestions
      .filter((_, i) => i % step === 0)
      .slice(0, targetCount)
      .map((q, idx, arr) => ({
        ...q,
        timeLimit: useAutoTime ? computeRecommendedQuestionTime(q as any) : customTimeSeconds,
        timeLimitCustomized: !useAutoTime,
        pointsType: (idx >= arr.length - 2 ? 'double' : 'normal') as 'normal' | 'double'
      }));

    const gradeLabel =
      KAHOOT_GRADE_FILTER_OPTIONS.find((o) => o.key === selectedGradeKey)?.label || 'المنهج الدراسي';

    const pkg: KahootGamePackage = {
      id: `nh-curr-${Date.now()}`,
      title: selectWholeCurriculum
        ? `تحدي المنهج الشامل · ${gradeLabel}`
        : `تحدي الدروس المختارة (${sourceDecks.length}) · ${gradeLabel}`,
      description: `${sampled.length} سؤالاً تفاعلياً جاهزاً للعب المباشر`,
      subject: sessionContext?.courseName || 'تكنولوجيا المعلومات ICT',
      grade: gradeLabel,
      coverEmoji: '⚡',
      timeLimitDefault: useAutoTime ? 20 : customTimeSeconds,
      questions: sampled
    };

    setActiveGame(pkg);
    setActiveTab('live_host');
    setSourcePanelOpen(false);
    openRoomOnServer(pkg).then((ok) => {
      if (ok) onShowToast(`تم فتح غرفة نجاح هوت (${sampled.length} أسئلة) للطلاب الآن!`, 'success');
    });
  };

  // Extract PDF Page Range (from page X to Y) and Generate Bilingual Quiz
  const handleGenerateBookPageRangeQuiz = async () => {
    setIsGeneratingFromBook(true);
    try {
      let extractedText = '';
      let pageImages: string[] = [];

      if (uploadedBookFile) {
        if (uploadedBookFile.type === 'application/pdf' || uploadedBookFile.name.toLowerCase().endsWith('.pdf')) {
          const res = await extractPdfPageRange(uploadedBookFile, pageFrom, pageTo, { maxImages: 5 });
          extractedText = res.extractedText;
          pageImages = res.pageImages;
        } else if (uploadedBookFile.type.startsWith('image/')) {
          const dataUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.readAsDataURL(uploadedBookFile);
          });
          if (dataUrl) pageImages = [dataUrl];
        }
      } else if (selectedLocalBookId && selectedLocalBookId.startsWith('pushed:')) {
        const pushedId = selectedLocalBookId.slice('pushed:'.length);
        const pfMeta = pushedGroupFiles.find((f) => f.id === pushedId) || (initialBookFile?.id === pushedId ? initialBookFile : undefined);
        const blobUrl = pfMeta?.fileUrl || `/api/lab/pushed-file/${encodeURIComponent(pushedId)}`;
        const blobResp = await fetch(blobUrl);
        if (!blobResp.ok) {
          onShowToast('تعذر قراءة الملف المرفوع من السيرفر المحلي — تأكد أن الملف ما زال متاحاً', 'error');
          setIsGeneratingFromBook(false);
          return;
        }
        const blob = await blobResp.blob();
        const fileNameLower = String(pfMeta?.fileName || '').toLowerCase();
        if (blob.type === 'application/pdf' || fileNameLower.endsWith('.pdf')) {
          const res = await extractPdfPageRange(blob, pageFrom, pageTo, { maxImages: 5 });
          extractedText = res.extractedText;
          pageImages = res.pageImages;
        } else {
          const dataUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.readAsDataURL(blob);
          });
          if (dataUrl) pageImages = [dataUrl];
        }
      } else if (selectedLocalBookId) {
        const localRec = await getLocalCourseFile(selectedLocalBookId);
        if (localRec?.blob) {
          if (localRec.fileType === 'pdf' || localRec.fileName.toLowerCase().endsWith('.pdf')) {
            const res = await extractPdfPageRange(localRec.blob, pageFrom, pageTo, { maxImages: 5 });
            extractedText = res.extractedText;
            pageImages = res.pageImages;
          } else {
            const dataUrl = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result || ''));
              reader.readAsDataURL(localRec.blob);
            });
            if (dataUrl) pageImages = [dataUrl];
          }
        }
      }

      if (!extractedText && pageImages.length === 0 && !bookTopicNote.trim()) {
        onShowToast('اختر كتاباً محفوظاً أو ارفع ملف PDF / صورة أو اكتب موضوع الأسئلة', 'error');
        setIsGeneratingFromBook(false);
        return;
      }

      const token = getAuthToken();
      const gradeLabel =
        sessionContext?.gradeLabel ||
        KAHOOT_GRADE_FILTER_OPTIONS.find((o) => o.key === selectedGradeKey)?.label ||
        'الصف الدراسي';

      const resp = await fetch('/api/trainer/generate-nagahhoot-from-book', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          topic: bookTopicNote.trim(),
          grade: gradeLabel,
          subject: sessionContext?.courseName || 'تكنولوجيا المعلومات والاتصالات',
          track: selectedTrack,
          extractedText,
          pageImages,
          pageFrom,
          pageTo,
          questionCount: bookQuestionCount,
          defaultTimeLimit: useAutoTime ? 20 : customTimeSeconds
        })
      });

      const data = await resp.json();
      if (!data.success || !data.game) {
        onShowToast(data.error || 'تعذر توليد الأسئلة من الصفحات المحددة', 'error');
        return;
      }

      const pkg: KahootGamePackage = {
        ...data.game,
        questions: data.game.questions || []
      };

      setActiveGame(pkg);
      setActiveTab('live_host');
      setSourcePanelOpen(false);
      const ok = await openRoomOnServer(pkg);
      if (ok) {
        onShowToast(
          `تم تجهيز ${pkg.questions.length} سؤال من الصفحات (${pageFrom} - ${pageTo}) وفتح الغرفة للطلاب!`,
          'success'
        );
      }
    } catch (err: any) {
      onShowToast(err?.message || 'حدث خطأ أثناء قراءة صفحات الكتاب', 'error');
    } finally {
      setIsGeneratingFromBook(false);
    }
  };

  // Host Controls over Zero-Quota LAN HTTP + WebSocket Broadcast
  const handleStartLiveGame = async () => {
    if (!activeGame.questions || activeGame.questions.length === 0) {
      onShowToast('لا توجد أسئلة جاهزة! اختر من المنهج أو صفحات الكتاب أولاً.', 'error');
      return;
    }
    if (!roomActiveOnServer) {
      const opened = await openRoomOnServer(activeGame);
      if (!opened) return;
    }
    await sendHostCommand('nagahhoot:start');
  };

  const handleChangeAssistLevel = (level: NagahHootAssistLevel) => {
    setAssistLevel(level);
    sendHostCommand('nagahhoot:set_assist_level', { assistLevel: level });
    const labels: Record<NagahHootAssistLevel, string> = {
      training: 'وضع التدريب: الترجمة والشرح مفتوحان',
      exam_open: 'وضع الاختبار المفتوح: زر ترجمة وتوضيح متاح للطالب عند الطلب',
      exam_strict: 'وضع الاختبار الصارم: تم إغلاق الترجمة والشرح عند الطلاب 🔒'
    };
    onShowToast(labels[level], 'info');
  };

  const handleToggleAutoAdvance = () => {
    const next = !autoAdvance;
    setAutoAdvance(next);
    sendHostCommand('nagahhoot:set_auto_advance', { autoAdvance: next });
  };

  const handleToggleLiveScores = () => {
    const next = !showLiveScoresDuringQuestion;
    setShowLiveScoresDuringQuestion(next);
    sendHostCommand('nagahhoot:set_live_score_visibility', { showLiveScoresDuringQuestion: next });
    onShowToast(
      next
        ? 'تم إظهار النقاط مباشرة أثناء السؤال على الشاشة'
        : 'تم إخفاء نقاط السؤال الحالي أثناء الشرح ومشاركة الشاشة 🔒',
      'info'
    );
  };

  const handleKickPlayer = async (player: LivePlayer) => {
    const ok = await sendHostCommand('nagahhoot:kick_player', {
      playerId: player.id,
      traineeCode: player.traineeCode
    });
    if (ok) {
      onShowToast(`تم إخراج ${player.nickname} من القاعة بنجاح`, 'info');
    }
  };

  const handleSendTargetedQuiz = async (payload: TargetedQuizSendPayload): Promise<boolean> => {
    if (!targetQuizPlayer) return false;
    const targetCode = String(targetQuizPlayer.traineeCode || targetQuizPlayer.id || '').trim().toUpperCase();
    if (!targetCode) {
      onShowToast('لا يوجد كود طالب صالح لإرسال الاختبار', 'error');
      return false;
    }
    setIsSendingTargetQuiz(true);
    try {
      const ok = await sendHostCommand('nagahhoot:send_quiz_to_student', {
        studentCode: targetCode,
        studentName: targetQuizPlayer.nickname || targetCode,
        quizTitle: payload.quizTitle,
        questions: payload.questions,
        message: payload.message
      });
      if (!ok) {
        onShowToast('تعذر إرسال الاختبار المخصص — تأكد من أن القاعة مفتوحة على السيرفر', 'error');
        return false;
      }
      onShowToast(
        `تم إرسال اختبار مخصص (${payload.questions.length} سؤال) إلى ${targetQuizPlayer.nickname || targetCode} فقط`,
        'success'
      );
      return true;
    } finally {
      setIsSendingTargetQuiz(false);
    }
  };

  const handleChangeGameMode = (mode: NagahHootGameMode) => {
    setGameMode(mode);
    const nextAuto = mode === 'trainer_paced' ? false : autoAdvance;
    if (mode === 'trainer_paced') setAutoAdvance(false);
    sendHostCommand('nagahhoot:set_game_mode', { gameMode: mode, phasedModeEnabled, autoAdvance: nextAuto });
  };

  const handleSelectControlMode = (mode: 'manual' | 'auto') => {
    if (mode === 'manual') {
      setGameMode('trainer_paced');
      setAutoAdvance(false);
      sendHostCommand('nagahhoot:set_game_mode', {
        gameMode: 'trainer_paced',
        phasedModeEnabled,
        autoAdvance: false
      });
      onShowToast('تم تفعيل الوضع اليدوي: أنت من يكشف الإجابة وينقل للسؤال التالي بدون إغلاق تلقائي', 'info');
    } else {
      const nextMode: NagahHootGameMode = gameMode === 'trainer_paced' ? 'balanced' : gameMode;
      const safeAnswer = Math.max(20, phaseDurations.answer || 30);
      const safeGrace = Math.max(2, phaseDurations.allAnsweredGraceSec || 3);
      const nextDurations: NagahHootPhaseDurations = {
        ...phaseDurations,
        answer: safeAnswer,
        allAnsweredGraceSec: safeGrace
      };
      setGameMode(nextMode);
      setAutoAdvance(true);
      setPhaseDurations(nextDurations);
      sendHostCommand('nagahhoot:set_phase_durations', { phaseDurations: nextDurations });
      sendHostCommand('nagahhoot:set_game_mode', {
        gameMode: nextMode,
        phasedModeEnabled,
        autoAdvance: true
      });
      onShowToast(`تم تفعيل الوضع التلقائي (${safeAnswer}ث لكل سؤال مع انتقال تلقائي) ⚡`, 'success');
    }
  };

  const handleTogglePhasedMode = () => {
    const next = !phasedModeEnabled;
    setPhasedModeEnabled(next);
    sendHostCommand('nagahhoot:set_game_mode', { gameMode, phasedModeEnabled: next });
  };

  const handleUpdatePhaseDuration = (key: keyof NagahHootPhaseDurations, rawVal: number) => {
    const val =
      key === 'answer'
        ? Math.max(5, Math.min(180, rawVal || 30))
        : key === 'readOptions'
        ? Math.max(0, Math.min(60, Number.isFinite(rawVal) ? rawVal : 0))
        : key === 'allAnsweredGraceSec'
        ? Math.max(0, Math.min(10, Number.isFinite(rawVal) ? rawVal : 3))
        : key === 'reveal'
        ? Math.max(2, Math.min(60, rawVal || 4))
        : Math.max(1, Math.min(60, rawVal || 4));
    const next = { ...phaseDurations, [key]: val };
    setPhaseDurations(next);
    if (key === 'answer') {
      setCustomTimeSeconds(val);
      setUseAutoTime(false);
    }
    sendHostCommand('nagahhoot:set_phase_durations', { phaseDurations: next });
  };

  const handleApplySmartKahootFlow = (totalSeconds: number) => {
    const clampedTotal = Math.max(15, Math.min(120, Math.round(totalSeconds || 30)));
    const readQ = clampedTotal <= 15 ? 3 : 4;
    const answerSec = Math.max(10, clampedTotal - readQ);
    const nextDurations: NagahHootPhaseDurations = {
      readQuestion: readQ,
      readOptions: 0,
      answer: answerSec,
      reveal: 4,
      allAnsweredGraceSec: 3
    };
    const nextMode: NagahHootGameMode = gameMode === 'trainer_paced' ? 'balanced' : gameMode;
    setGameMode(nextMode);
    setAutoAdvance(true);
    setPhasedModeEnabled(true);
    setPhaseDurations(nextDurations);
    setCustomTimeSeconds(answerSec);
    setUseAutoTime(false);
    sendHostCommand('nagahhoot:set_phase_durations', { phaseDurations: nextDurations });
    sendHostCommand('nagahhoot:set_game_mode', { gameMode: nextMode, phasedModeEnabled: true, autoAdvance: true });
    onShowToast(
      `تم تفعيل الوضع التلقائي (${clampedTotal}ث): ${readQ}ث قراءة + ${answerSec}ث إجابة كاملة وانتقال تلقائي ⚡`,
      'success'
    );
  };

  const handleToggleWordHighlight = (wordIndex: number) => {
    sendHostCommand('nagahhoot:toggle_highlight', { wordIndex, color: answerKeyColor });
  };

  const handlePickHighlightColor = (color: string) => {
    setAnswerKeyColor(color);
    sendHostCommand('nagahhoot:toggle_highlight', { color });
  };

  const handleClearHighlights = () => {
    setHighlightedWordIndices([]);
    sendHostCommand('nagahhoot:toggle_highlight', { clear: true });
  };

  const handleLaserMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!laserMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setHostLaserPos({ x, y });
    const now = Date.now();
    if (now - lastLaserSendRef.current >= 50) {
      lastLaserSendRef.current = now;
      wsConnRef.current?.send('nagahhoot:laser', { pos: { x, y } });
    }
  };

  const handleLaserLeave = () => {
    if (!laserMode) return;
    setHostLaserPos(null);
    wsConnRef.current?.send('nagahhoot:laser', { pos: null });
  };

  const handleGenerateNewPin = () => {
    const randomPin = Math.floor(100000 + Math.random() * 900000)
      .toString()
      .replace(/(\d{3})(\d{3})/, '$1 $2');
    setGamePin(randomPin);
    if (roomActiveOnServer) {
      sendHostCommand('nagahhoot:update_pin', { pin: randomPin });
    }
  };

  const handleCopyArenaLink = () => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}/?view=nagahhoot`;
    navigator.clipboard?.writeText(url).then(() => {
      setLinkCopied(true);
      onShowToast('تم نسخ رابط ساحة الطلاب المباشر — أرسله على جروب المجموعة!', 'success');
      setTimeout(() => setLinkCopied(false), 2200);
    });
  };

  const handleAwardWinners = () => {
    const roundKey = `${activeGame.id || activeGame.title}::${gamePin}`;
    if (awardedRoundKey === roundKey) {
      onShowToast('تم منح نجوم هذه الجولة بالفعل! ★', 'info');
      return;
    }

    const sorted = [...joinedPlayers].sort((a, b) => b.score - a.score);
    const cap = Math.max(1, maxStarsPerMatch || 10);
    let awarded = 0;

    sorted.forEach((player, idx) => {
      const serverStars = typeof player.starsEarned === 'number' ? player.starsEarned : null;
      const fallbackStars = idx === 0 ? cap : idx === 1 ? Math.max(1, Math.round(cap * 0.7)) : idx === 2 ? Math.max(1, Math.round(cap * 0.5)) : 0;
      const pts = Math.min(cap, Math.max(0, serverStars !== null ? serverStars : fallbackStars));
      if (pts <= 0) return;

      const matchedTrainee =
        (player.traineeId && trainees.find((t) => t.id === player.traineeId)) ||
        (player.traineeCode &&
          trainees.find(
            (t) => String(t.code || '').toUpperCase() === String(player.traineeCode || '').toUpperCase()
          )) ||
        (player.realName && trainees.find((t) => (t.fullName || t.name) === player.realName));

      if (matchedTrainee && onAwardPoints) {
        onAwardPoints(
          matchedTrainee.id,
          pts,
          `المركز ${idx + 1} في نجاح هوت (${activeGame.title}) — ★ ${pts}/${cap}`
        );
        awarded++;
      }
    });

    if (awarded > 0) {
      setAwardedRoundKey(roundKey);
      onShowToast(`تم منح نجوم الإنجاز لـ ${awarded} طالب بحد أقصى ${cap} نجوم! ★`, 'success');
    } else {
      onShowToast('اللاعبون الحاليون غير مرتبطين بكود طالب مسجل في هذه المجموعة.', 'info');
    }
  };

  const currentQ = activeGame.questions[currentQuestionIndex];
  const isQuestionActiveStage = hostStage === 'read_question' || hostStage === 'read_options' || hostStage === 'question';
  const hideScoresNow = isQuestionActiveStage && !showLiveScoresDuringQuestion;
  const sortedPlayers = hideScoresNow ? [...joinedPlayers] : [...joinedPlayers].sort((a, b) => b.score - a.score);

  const renderPlayerAvatar = (p: LivePlayer, sizeClass = 'w-12 h-12') => {
    const meta = getAvatarMeta(p.avatar);
    return (
      <NagahHootAvatar
        avatar={p.avatar}
        hat={p.hat}
        photoUrl={p.realPhotoUrl}
        useRealPhoto={Boolean(p.useRealPhoto)}
        className={sizeClass}
        ringClassName={p.useRealPhoto && p.realPhotoUrl ? 'ring-2 ring-amber-400 shadow-md' : 'ring-2 ring-white/45 shadow-md'}
        title={meta.label}
      />
    );
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!trainerVoiceCue || isAudioMuted || hostStage !== 'question' || typeof window === 'undefined') return;
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance('ابدأوا الإجابة الآن');
      utter.lang = 'ar-EG';
      utter.rate = 1.08;
      window.speechSynthesis.speak(utter);
    } catch {}
  }, [hostStage, currentQuestionIndex, trainerVoiceCue, isAudioMuted]);

  const handleToggleRealFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        const target = document.documentElement;
        if (target && typeof target.requestFullscreen === 'function') {
          await target.requestFullscreen();
        } else {
          setIsExpandedWorkspace((v) => !v);
        }
      }
    } catch {
      setIsExpandedWorkspace((v) => !v);
      onShowToast('تم تفعيل وضع التوسيع الكامل داخل المنصة (مع إبقاء الشريط العلوي ظاهراً)', 'info');
    }
  };

  const getTextDirection = (text?: string): 'ltr' | 'auto' => {
    const s = String(text || '');
    const enCount = (s.match(/[A-Za-z]/g) || []).length;
    const arCount = (s.match(/[\u0600-\u06FF]/g) || []).length;
    return enCount > arCount ? 'ltr' : 'auto';
  };

  const isWideMode = isFullscreen || isExpandedWorkspace;

  const getQuestionSizeClass = (text?: string) => {
    const len = String(text || '').trim().length;
    if (isWideMode) {
      if (len <= 65) return 'text-xl sm:text-2xl lg:text-[26px] xl:text-3xl';
      if (len <= 130) return 'text-lg sm:text-xl lg:text-2xl';
      return 'text-base sm:text-lg lg:text-xl';
    }
    if (len <= 65) return 'text-lg sm:text-xl lg:text-2xl';
    if (len <= 130) return 'text-base sm:text-lg lg:text-xl';
    return 'text-sm sm:text-base lg:text-lg';
  };

  const getOptionSizeClass = (text?: string) => {
    const len = String(text || '').trim().length;
    if (isWideMode) {
      if (len <= 36) return 'text-base sm:text-lg lg:text-xl xl:text-2xl';
      if (len <= 85) return 'text-sm sm:text-base lg:text-lg xl:text-xl';
      return 'text-xs sm:text-sm lg:text-base';
    }
    if (len <= 36) return 'text-sm sm:text-base lg:text-lg';
    if (len <= 85) return 'text-xs sm:text-sm lg:text-base';
    return 'text-xs sm:text-sm';
  };

  const isImmersiveLiveFullscreen =
    isWideMode &&
    activeTab === 'live_host' &&
    hostStage !== 'lobby';

  const waitingCount = Math.max(0, joinedPlayers.length - responsesCount);

  return (
    <div
      ref={studioRootRef}
      data-no-autofit="true"
      className={`flex flex-col gap-1.5 bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-white ${
        isExpandedWorkspace && !isFullscreen
          ? 'fixed inset-0 z-[220] h-[100dvh] w-screen bg-slate-100 dark:bg-slate-950 p-1 sm:p-1.5 overflow-hidden'
          : isFullscreen
          ? 'h-[100dvh] w-screen bg-slate-100 dark:bg-slate-950 p-1 sm:p-1.5 overflow-hidden'
          : embeddedMode
          ? 'h-full min-h-0 w-full p-1 sm:p-1.5'
          : 'h-full min-h-0 w-full p-1 sm:p-1.5'
      }`}
      dir="rtl"
    >
      {/* Studio Header — Comfortable responsive wrapping layout */}
      <div className="relative z-30 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-3 py-2 sm:px-4 shadow-sm dark:shadow-lg text-slate-900 dark:text-white shrink-0">
        <div className="flex items-center justify-between gap-2 sm:gap-3 flex-wrap">
          {/* Zone 1: Brand + concise context */}
          <div className="flex items-center gap-2 min-w-0 shrink">
            <div className="w-8 h-8 rounded-xl overflow-hidden border border-amber-400/70 shrink-0 bg-indigo-50 dark:bg-indigo-950">
              <img
                src="/assets/nagahhoot/mascot_emblem.jpg"
                alt="NagahHoot"
                className="w-full h-full object-cover"
              />
            </div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white whitespace-nowrap shrink-0">نجاح هوت</h2>
            <span className="hidden lg:inline text-xs font-bold text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
              · {sessionContext?.groupName || 'القاعة'}
            </span>
            <span
              title={wsConnected ? `متصل (${wsLatencyMs ?? '--'}ms)` : 'جاري إعادة الاتصال بالمعمل'}
              className={`hidden sm:inline-flex items-center gap-1 text-[11px] font-mono font-bold tabular-nums shrink-0 whitespace-nowrap ${
                !wsConnected
                  ? 'text-amber-600 dark:text-amber-400'
                  : (wsLatencyMs ?? 0) <= 60
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : (wsLatencyMs ?? 0) <= 180
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {wsConnected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>{wsConnected ? (wsLatencyMs !== null ? `${wsLatencyMs}ms` : 'متصل') : 'إعادة ربط'}</span>
            </span>
            {roomActiveOnServer && (hostStage === 'read_question' || hostStage === 'read_options' || hostStage === 'question' || hostStage === 'reveal_answer') && (
              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`px-2.5 py-0.5 rounded-lg text-xs font-black tabular-nums border shrink-0 whitespace-nowrap ${
                    joinedPlayers.length > 0 && responsesCount >= joinedPlayers.length
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-400/50'
                  }`}
                  title="عدد الطلاب الذين أرسلوا إجابتهم على السؤال الحالي"
                >
                  أجابوا: {responsesCount}/{joinedPlayers.length}
                </span>
                {joinedPlayers.length > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-lg text-xs font-black tabular-nums border shrink-0 whitespace-nowrap ${
                      waitingCount > 0
                        ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700'
                        : 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700'
                    }`}
                  >
                    متبقي: {waitingCount}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Zone 2: Primary Segmented Tabs */}
          {!isImmersiveLiveFullscreen && (
            <nav className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl shrink-0">
              {[
                { id: 'live_host', label: `البث (${activeGame.questions.length})`, icon: Play },
                { id: 'library', label: 'البنك', icon: BookOpen },
                { id: 'challenge', label: 'معاينة', icon: Zap },
                { id: 'nagah_cup', label: 'الكأس', icon: Trophy }
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id as any)}
                    className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      activeTab === t.id
                        ? 'bg-white dark:bg-indigo-600 text-indigo-700 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {/* Zone 3: Direct Manual / Auto Toggle + Settings Dropdown + Essential Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Always-Visible 1-Click Mode Toggle: Manual (Trainer-Controlled) vs Auto (Timed) */}
            <div
              className="inline-flex items-center bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-0.5 rounded-xl shrink-0"
              role="group"
              aria-label="وضع تشغيل الأسئلة"
            >
              <button
                type="button"
                onClick={() => handleSelectControlMode('manual')}
                title="الوضع اليدوي: السؤال يبقى مفتوحاً حتى تضغط أنت على كشف الإجابة أو التالي"
                className={`px-2.5 py-1 rounded-lg text-xs font-black transition-colors cursor-pointer whitespace-nowrap ${
                  gameMode === 'trainer_paced'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                يدوي (تحكمي)
              </button>
              <button
                type="button"
                onClick={() => handleSelectControlMode('auto')}
                title="الوضع التلقائي: مؤقت تلقائي لكل سؤال وانتقال تلقائي بعد الإجابة"
                className={`px-2.5 py-1 rounded-lg text-xs font-black transition-colors cursor-pointer whitespace-nowrap ${
                  gameMode !== 'trainer_paced' && autoAdvance
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                تلقائي ({phaseDurations.answer}ث)
              </button>
            </div>

            {!isImmersiveLiveFullscreen && (
              <div className="relative" ref={settingsMenuRef}>
                <button
                  type="button"
                  onClick={() => setShowSettingsMenu((v) => !v)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    showSettingsMenu
                      ? 'bg-indigo-600 text-white border-indigo-500'
                      : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                  title="إعدادات الجولة، التوقيت، النمط، الرابط، ورمز الغرفة"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                  <span>إعدادات</span>
                  <span className="hidden xl:inline text-[11px] font-bold opacity-80 tabular-nums">
                    ({GAME_MODE_OPTIONS.find((m) => m.id === gameMode)?.label} · {phaseDurations.answer}ث)
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showSettingsMenu ? 'rotate-180' : ''}`} />
                </button>

                {showSettingsMenu && (
                  <div
                    dir="rtl"
                    className="fixed sm:absolute left-3 right-3 sm:right-auto sm:left-0 top-16 sm:top-full mt-0 sm:mt-2 sm:w-[360px] max-h-[75dvh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl p-3.5 z-[250] space-y-3 text-right text-slate-900 dark:text-white"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                      <span className="text-xs font-black text-slate-800 dark:text-slate-100">إعدادات الجولة والأدوات</span>
                      <button
                        type="button"
                        onClick={() => setShowSettingsMenu(false)}
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        aria-label="إغلاق القائمة"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Quick Room Tools */}
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          handleCopyArenaLink();
                        }}
                        className="px-2 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 border border-emerald-200 dark:border-emerald-500/35 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        {linkCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{linkCopied ? 'تم النسخ' : 'نسخ الرابط'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDraftQuestions(activeGame.questions.map((q) => ({ ...q, options: [...q.options] })));
                          setShowPreviewModal(true);
                          setShowSettingsMenu(false);
                        }}
                        className="px-2 py-2 rounded-xl bg-violet-50 dark:bg-violet-500/15 hover:bg-violet-100 dark:hover:bg-violet-500/25 border border-violet-200 dark:border-violet-500/35 text-violet-800 dark:text-violet-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>الأسئلة</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleGenerateNewPin}
                        title="تغيير رمز الغرفة"
                        className="px-2 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 border border-amber-200 dark:border-amber-500/35 text-amber-800 dark:text-amber-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3 shrink-0" />
                        <span className="font-mono tabular-nums">{gamePin}</span>
                      </button>
                    </div>

                    {/* Game Mode */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">نمط المسابقة</div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {GAME_MODE_OPTIONS.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            title={m.hint}
                            onClick={() => handleChangeGameMode(m.id)}
                            className={`px-2 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                              gameMode === m.id
                                ? 'bg-amber-500 text-slate-950 border-amber-400'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Assist Level */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">مستوى المساعدة للطلاب</div>
                      <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                        <button
                          type="button"
                          onClick={() => handleChangeAssistLevel('training')}
                          className={`px-2 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center justify-center gap-1 ${
                            assistLevel === 'training' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <Unlock className="w-3 h-3" />
                          <span>تدريب</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleChangeAssistLevel('exam_open')}
                          className={`px-2 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center justify-center gap-1 ${
                            assistLevel === 'exam_open' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <Languages className="w-3 h-3" />
                          <span>توضيح</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleChangeAssistLevel('exam_strict')}
                          className={`px-2 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center justify-center gap-1 ${
                            assistLevel === 'exam_strict' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <Lock className="w-3 h-3" />
                          <span>محظور</span>
                        </button>
                      </div>
                    </div>

                    {/* Quick Flow Presets */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">إعدادات سريعة والتدفق</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleApplySmartKahootFlow(20)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-500/35 cursor-pointer"
                        >
                          ⚡ كاهوت تلقائي 20ث
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplySmartKahootFlow(10)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-500/35 cursor-pointer"
                        >
                          سريع 10ث
                        </button>
                        <button
                          type="button"
                          onClick={handleToggleAutoAdvance}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border flex items-center justify-center gap-1 cursor-pointer ${
                            autoAdvance
                              ? 'bg-amber-500 text-slate-950 border-amber-400'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <FastForward className="w-3 h-3" />
                          <span>{autoAdvance ? 'انتقال تلقائي' : 'انتقال يدوي'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleToggleLiveScores}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border flex items-center justify-center gap-1 cursor-pointer ${
                            showLiveScoresDuringQuestion
                              ? 'bg-emerald-600 text-white border-emerald-500'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {showLiveScoresDuringQuestion ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          <span>{showLiveScoresDuringQuestion ? 'النقاط ظاهرة' : 'النقاط مخفية'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Timers */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">التوقيت (بالثواني)</span>
                        <button
                          type="button"
                          onClick={handleTogglePhasedMode}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold border cursor-pointer ${
                            phasedModeEnabled
                              ? 'bg-sky-600 text-white border-sky-500'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {phasedModeEnabled ? 'بمهلة قراءة' : 'مباشر'}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <label className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold">
                          <span>الإجابة</span>
                          <select
                            value={phaseDurations.answer}
                            onChange={(e) => handleUpdatePhaseDuration('answer', Number(e.target.value))}
                            className="bg-transparent text-amber-700 dark:text-amber-300 font-mono font-black outline-none cursor-pointer tabular-nums"
                          >
                            {[5, 7, 10, 15, 20, 25, 30, 45, 60, 90, 120].map((sec) => (
                              <option key={sec} value={sec} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">{sec}ث</option>
                            ))}
                          </select>
                        </label>
                        <label className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold">
                          <span>بعد الكل</span>
                          <select
                            value={phaseDurations.allAnsweredGraceSec ?? 0}
                            onChange={(e) => handleUpdatePhaseDuration('allAnsweredGraceSec' as any, Number(e.target.value))}
                            className="bg-transparent text-emerald-700 dark:text-emerald-300 font-mono font-black outline-none cursor-pointer tabular-nums"
                          >
                            <option value={0} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">فوري</option>
                            {[1, 2, 3, 4, 5, 6, 8, 10].map((sec) => (
                              <option key={sec} value={sec} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">{sec}ث</option>
                            ))}
                          </select>
                        </label>
                        {phasedModeEnabled && (
                          <>
                            <label className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold">
                              <span>قراءة</span>
                              <select
                                value={phaseDurations.readQuestion}
                                onChange={(e) => handleUpdatePhaseDuration('readQuestion', Number(e.target.value))}
                                className="bg-transparent text-sky-700 dark:text-sky-300 font-mono font-black outline-none cursor-pointer tabular-nums"
                              >
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20].map((sec) => (
                                  <option key={sec} value={sec} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">{sec}ث</option>
                                ))}
                              </select>
                            </label>
                            <label className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold">
                              <span>خيارات</span>
                              <select
                                value={phaseDurations.readOptions}
                                onChange={(e) => handleUpdatePhaseDuration('readOptions', Number(e.target.value))}
                                className="bg-transparent text-indigo-700 dark:text-indigo-300 font-mono font-black outline-none cursor-pointer"
                              >
                                <option value={0} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">مع السؤال</option>
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15].map((sec) => (
                                  <option key={sec} value={sec} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">{sec}ث</option>
                                ))}
                              </select>
                            </label>
                            <label className="col-span-2 flex items-center justify-between bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold">
                              <span>مدة كشف الإجابة</span>
                              <select
                                value={phaseDurations.reveal}
                                onChange={(e) => handleUpdatePhaseDuration('reveal', Number(e.target.value))}
                                className="bg-transparent text-amber-700 dark:text-amber-300 font-mono font-black outline-none cursor-pointer tabular-nums"
                              >
                                {[2, 3, 4, 5, 6, 8, 10, 15].map((sec) => (
                                  <option key={sec} value={sec} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">{sec}ث</option>
                                ))}
                              </select>
                            </label>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Accessibility & Audio Extras */}
                    <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setReduceMotion((v) => !v)}
                        className={`px-2 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                          reduceMotion
                            ? 'bg-teal-600 text-white border-teal-500'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {reduceMotion ? 'حركة هادئة ✓' : 'تخفيف الحركة'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTrainerVoiceCue((v) => !v)}
                        className={`px-2 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                          trainerVoiceCue
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {trainerVoiceCue ? 'نطق المدرب ✓' : 'نطق المدرب'}
                      </button>
                      {hostStage === 'lobby' && roomActiveOnServer && !isAudioMuted && (
                        <button
                          type="button"
                          onClick={() => setLobbyMusicEnabled((v) => !v)}
                          className={`col-span-2 px-2 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                            lobbyMusicEnabled
                              ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-500/40'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {lobbyMusicEnabled ? '🎵 موسيقى الانتظار: شغالة' : '🔇 موسيقى الانتظار: متوقفة'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setIsExpandedWorkspace((v) => !v);
                          setShowSettingsMenu(false);
                        }}
                        className="col-span-2 px-2 py-1.5 rounded-lg text-xs font-bold border bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {isExpandedWorkspace ? <Shrink className="w-3.5 h-3.5" /> : <Expand className="w-3.5 h-3.5" />}
                        <span>{isExpandedWorkspace ? 'تصغير مساحة العمل' : 'توسيع العرض داخل الصفحة'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsAudioMuted(!isAudioMuted)}
              title={isAudioMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
            >
              {isAudioMuted ? <VolumeX className="w-4 h-4 text-rose-500 dark:text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
            </button>

            {roomActiveOnServer && hostStage !== 'lobby' && hostStage !== 'podium' && (
              <button
                type="button"
                onClick={async () => {
                  const ok = await sendHostCommand('nagahhoot:finish_early');
                  if (ok) {
                    onShowToast('تم إنهاء المسابقة وحساب النتائج وإعلان الأبطال على منصة التتويج! 🏆', 'success');
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow whitespace-nowrap shrink-0"
                title="إنهاء المسابقة الآن وإعلان الدرجات والفائز على شاشات جميع الطلاب"
              >
                <Trophy className="w-4 h-4" />
                <span>إنهاء وإعلان الفائز</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleRealFullscreen}
              title={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة بالكامل'}
              className={`p-2 rounded-xl border cursor-pointer shrink-0 ${
                isFullscreen
                  ? 'bg-amber-500 border-amber-400 text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {onMinimize && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    if (document.fullscreenElement && document.exitFullscreen) {
                      await document.exitFullscreen();
                    }
                  } catch {}
                  setIsExpandedWorkspace(false);
                  onMinimize();
                }}
                className="px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-500/20 dark:hover:bg-amber-500/30 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-500/40 text-xs font-black flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                title="تصغير النافذة للتنقل بين التبويبات مع استمرار المسابقة مفتوحة"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>تصغير</span>
              </button>
            )}

            {roomActiveOnServer && (
              <button
                type="button"
                onClick={handleCancelAndCloseRoom}
                className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                title="إنهاء وإغلاق المسابقة نهائياً عند جميع الطلاب"
              >
                <X className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">إنهاء</span>
              </button>
            )}

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-600 text-slate-700 dark:text-slate-300 hover:text-white border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                title="إغلاق نافذة نجاح هوت"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* TAB 1: LIVE HOST STUDIO — Side-by-Side Laptop Split (Main Stage + Slim Students Sidebar) */}
      {activeTab === 'live_host' && (
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-1.5 overflow-hidden">
          {/* LEFT/MAIN STAGE */}
          <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 overflow-hidden">
            {/* Unified Single Question Source Selector (Lobby only) */}
            {hostStage === 'lobby' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden text-slate-900 dark:text-white shrink-0 shadow-sm">
                <div className="px-3 py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <label htmlFor="nh-source-select" className="text-xs font-black text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0">
                      مصدر الأسئلة:
                    </label>
                    <select
                      id="nh-source-select"
                      value={sourceMode}
                      onChange={(e) => {
                        setSourceMode(e.target.value as 'curriculum' | 'pdf');
                        setSourcePanelOpen(true);
                      }}
                      className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900 dark:text-white outline-none cursor-pointer"
                    >
                      <option value="curriculum" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">المنهج المعتمد</option>
                      <option value="pdf" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">كتاب / ملف PDF أو صورة</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSourcePanelOpen((p) => !p)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <span>{sourcePanelOpen ? 'إخفاء' : 'تخصيص'}</span>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${sourcePanelOpen ? 'rotate-180' : ''}`} />
                  </button>
                </div>

                {sourcePanelOpen && (
                  <div className="px-3 pb-3 pt-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 max-h-[42vh] overflow-y-auto">
                    {sourceMode === 'curriculum' ? (
                      <div className="space-y-2.5 text-xs">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">الصف</label>
                            <select
                              value={selectedGradeKey}
                              onChange={(e) => {
                                setSelectedGradeKey(e.target.value as KahootCurriculumGradeKey);
                                setSelectedLessonIds([]);
                              }}
                              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-slate-900 dark:text-white font-bold"
                            >
                              {KAHOOT_GRADE_FILTER_OPTIONS.filter((o) => o.key !== 'all' && o.key !== 'general').map((opt) => (
                                <option key={opt.key} value={opt.key} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">المسار / اللغة</label>
                            <select
                              value={selectedTrack}
                              onChange={(e) => setSelectedTrack(e.target.value as 'languages' | 'arabic')}
                              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-slate-900 dark:text-white font-bold"
                            >
                              <option value="languages" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">مدارس لغات (English)</option>
                              <option value="arabic" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">منهج عربي (-A)</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">عدد الأسئلة</label>
                            <select
                              value={quickQuestionCount}
                              onChange={(e) => setQuickQuestionCount(Number(e.target.value))}
                              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-slate-900 dark:text-white font-bold"
                            >
                              {[5, 8, 10, 12, 15, 20].map((n) => (
                                <option key={n} value={n} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                                  {n} أسئلة
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400">زمن السؤال</label>
                              <label className="flex items-center gap-1 text-[10px] text-emerald-700 dark:text-emerald-400 font-bold cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={useAutoTime}
                                  onChange={(e) => setUseAutoTime(e.target.checked)}
                                  className="accent-emerald-500"
                                />
                                <span>تلقائي</span>
                              </label>
                            </div>
                            {useAutoTime ? (
                              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-emerald-700 dark:text-emerald-300 font-bold text-center truncate">
                                افتراضي (20ث)
                              </div>
                            ) : (
                              <select
                                value={customTimeSeconds}
                                onChange={(e) => setCustomTimeSeconds(Number(e.target.value))}
                                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-slate-900 dark:text-white font-bold"
                              >
                                {[10, 15, 20, 30, 45].map((s) => (
                                  <option key={s} value={s} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                                    {s} ثانية
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-amber-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectWholeCurriculum}
                              onChange={(e) => setSelectWholeCurriculum(e.target.checked)}
                              className="accent-indigo-600 dark:accent-amber-400 w-4 h-4"
                            />
                            <span>كل دروس المنهج ({lessonsForSelectedGrade.length} دروس)</span>
                          </label>
                          <button
                            type="button"
                            onClick={handleBuildAndLaunchCurriculumQuiz}
                            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>تجهيز الأسئلة وفتح الغرفة</span>
                          </button>
                        </div>

                        {!selectWholeCurriculum && (
                          <div className="max-h-28 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2 grid grid-cols-1 sm:grid-cols-2 gap-1">
                            {lessonsForSelectedGrade.map((deck) => {
                              const lId = deck.lessonId || deck.id;
                              const checked = selectedLessonIds.includes(lId);
                              return (
                                <label
                                  key={deck.id}
                                  className="flex items-center justify-between gap-2 text-xs text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 px-2 py-1 rounded-lg cursor-pointer"
                                >
                                  <span className="flex items-center gap-2 truncate">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() =>
                                        setSelectedLessonIds((prev) =>
                                          checked ? prev.filter((x) => x !== lId) : [...prev, lId]
                                        )
                                      }
                                      className="accent-indigo-500"
                                    />
                                    <span className="truncate">{deck.title}</span>
                                  </span>
                                  <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                                    {deck.questions.length}س
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2.5 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                              اختيار ملف مرفوع مسبقاً
                            </label>
                            <select
                              value={selectedLocalBookId}
                              onChange={(e) => {
                                setSelectedLocalBookId(e.target.value);
                                setUploadedBookFile(null);
                              }}
                              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-slate-900 dark:text-white font-bold"
                            >
                              <option value="" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                                {localBooks.length > 0 || pushedGroupFiles.length > 0
                                  ? 'اختر ملفاً مرفوعاً مسبقاً...'
                                  : 'لا توجد ملفات مرفوعة حالياً'}
                              </option>
                              {pushedGroupFiles.length > 0 && (
                                <optgroup label="ملفات الجروب المرسلة للمعمل" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                                  {pushedGroupFiles.map((pf) => (
                                    <option key={`pushed-${pf.id}`} value={`pushed:${pf.id}`} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                                      📎 {pf.fileName}
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                              {localBooks.length > 0 && (
                                <optgroup label="كتب الصف المحفوظة محلياً" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                                  {localBooks.map((b) => (
                                    <option key={b.id} value={b.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                                      📘 {b.fileName}
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                              أو رفع PDF / صورة صفحة
                            </label>
                            <label className="w-full bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-slate-800 dark:text-slate-200 font-bold flex items-center gap-1.5 cursor-pointer truncate">
                              <Upload className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                              <span className="truncate">{uploadedBookFile ? uploadedBookFile.name : 'اختيار ملف PDF أو صورة'}</span>
                              <input
                                type="file"
                                accept="application/pdf,image/*"
                                onChange={(e) => setUploadedBookFile(e.target.files?.[0] || null)}
                                className="hidden"
                              />
                            </label>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">من صفحة</label>
                            <input
                              type="number"
                              min={1}
                              value={pageFrom}
                              onChange={(e) => setPageFrom(Math.max(1, Number(e.target.value) || 1))}
                              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-slate-900 dark:text-white font-mono text-center"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">إلى صفحة</label>
                            <input
                              type="number"
                              min={pageFrom}
                              value={pageTo}
                              onChange={(e) => setPageTo(Math.max(pageFrom, Number(e.target.value) || pageFrom))}
                              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-slate-900 dark:text-white font-mono text-center"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">عدد الأسئلة</label>
                            <select
                              value={bookQuestionCount}
                              onChange={(e) => setBookQuestionCount(Number(e.target.value))}
                              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-2 text-slate-900 dark:text-white font-bold"
                            >
                              {[5, 8, 10, 12, 15].map((n) => (
                                <option key={n} value={n} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                                  {n} أسئلة
                                </option>
                              ))}
                            </select>
                          </div>
                          <button
                            type="button"
                            disabled={isGeneratingFromBook}
                            onClick={handleGenerateBookPageRangeQuiz}
                            className="w-full py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                          >
                            <Sparkles className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {isGeneratingFromBook
                                ? 'جاري الاستخراج...'
                                : `استخراج ص ${pageFrom}-${pageTo}`}
                            </span>
                          </button>
                        </div>

                        <input
                          type="text"
                          value={bookTopicNote}
                          onChange={(e) => setBookTopicNote(e.target.value)}
                          placeholder="تركيز إضافي أو اسم الدرس (اختياري)..."
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

          {/* LIVE ARENA CARD — full-screen viewport-fit stage (zero clipping on 720p/768p laptops) */}
          <div className={`relative flex-1 min-h-0 ${hostStage === 'lobby' || hostStage === 'podium' ? 'overflow-y-auto' : 'overflow-hidden'} bg-white dark:bg-slate-950 border border-slate-200 dark:border-indigo-500/40 rounded-2xl p-2 sm:p-3 shadow-md dark:shadow-xl text-slate-900 dark:text-white flex flex-col`}>
            <img
              src={hostStage === 'podium' ? '/assets/nagahhoot/podium_stage.jpg' : '/assets/nagahhoot/studio_backdrop.jpg'}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none opacity-10 dark:opacity-100"
            />
            <div className={`absolute inset-0 pointer-events-none ${
              hostStage === 'podium'
                ? 'bg-gradient-to-b from-amber-50/80 via-white/80 to-slate-100/95 dark:from-slate-950/65 dark:via-indigo-950/55 dark:to-slate-950/90'
                : 'bg-gradient-to-b from-slate-50/85 via-white/85 to-slate-100/95 dark:from-slate-950/75 dark:via-indigo-950/70 dark:to-slate-950/90'
            }`} />
            <div className={`relative z-10 flex-1 ${hostStage === 'lobby' || hostStage === 'podium' ? 'min-h-full' : 'h-full min-h-0'} flex flex-col justify-between gap-1.5 sm:gap-2`}>
            {/* Item 12: lightweight side integrity alert (fixed overlay, never shifts the question) */}
            {suspiciousActivity.filter((a) => !a.reviewed).length > 0 && (
              <div className="fixed top-20 left-3 z-40 w-64 max-w-[85vw] p-2.5 rounded-2xl bg-amber-50/97 dark:bg-amber-950/95 border-2 border-amber-400 shadow-xl text-right space-y-1.5 backdrop-blur-sm">
                <div className="flex items-center justify-between gap-2 text-[11px] font-black text-amber-900 dark:text-amber-100">
                  <span>⚠️ تنبيه نزاهة ({suspiciousActivity.filter((a) => !a.reviewed).length}) — للمدرب فقط</span>
                </div>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {suspiciousActivity.filter((a) => !a.reviewed).slice(0, 4).map((al) => (
                    <div key={al.id} className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg bg-white/90 dark:bg-slate-950/70 border border-amber-200 dark:border-amber-700/50 text-[11px]">
                      <span className="text-amber-950 dark:text-amber-100 truncate">
                        <strong>{al.playerName}</strong> (س{al.questionIndex + 1}) · {al.reason}
                      </span>
                      <button
                        type="button"
                        onClick={() => sendHostCommand('nagahhoot:review_anomaly', { anomalyId: al.id })}
                        className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-black shrink-0 cursor-pointer"
                      >
                        تمت المراجعة
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {liveReactions.length > 0 && (
              <div className="pointer-events-none fixed top-20 left-6 z-40 flex flex-col gap-1.5 items-start">
                {liveReactions.map((r) => (
                  <div
                    key={r.id}
                    className="px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-amber-300/40 shadow-lg flex items-center gap-2 text-sm font-black text-white animate-bounce"
                  >
                    <span className="text-xl leading-none">{r.emoji}</span>
                    <span className="truncate max-w-[160px]">{r.fromName}</span>
                  </div>
                ))}
              </div>
            )}
            {/* LOBBY STAGE */}
            {hostStage === 'lobby' && (
              <div className="space-y-4 text-center my-auto w-full py-2">
                <div className="bg-white/95 dark:bg-gradient-to-b dark:from-indigo-950/90 dark:to-slate-950/95 border border-slate-200 dark:border-indigo-500/40 rounded-3xl p-5 sm:p-8 max-w-4xl mx-auto space-y-4 shadow-md dark:shadow-2xl">
                  <div className="text-sm sm:text-base font-bold text-indigo-700 dark:text-indigo-300">
                    {activeGame.title} · {activeGame.questions.length} أسئلة جاهزة
                  </div>
                  <div className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 dark:text-white leading-snug">
                    {roomActiveOnServer ? '✅ المسابقة تُبث الآن على شاشات الطلاب!' : 'اضغط لفتح المسابقة وإرسالها فوراً لكل طلاب المعمل'}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-300 font-bold">
                    بدون كود أو رقم سري — تظهر تلقائياً بشاشات المعمل وبوابة الطالب
                  </p>

                  <div className="flex items-center justify-center gap-2.5 flex-wrap pt-2">
                    {!roomActiveOnServer ? (
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await openRoomOnServer(activeGame);
                          if (ok) onShowToast('تم بث المسابقة لجميع أجهزة المعمل المتصلة الآن!', 'success');
                        }}
                        className="px-7 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm sm:text-base font-black cursor-pointer shadow-md"
                      >
                        إرسال وفتح الغرفة الآن
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleStartLiveGame}
                        className="px-7 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm sm:text-base rounded-2xl shadow-md flex items-center gap-2 cursor-pointer"
                      >
                        <Play className="w-5 h-5 fill-current" />
                        <span>بدء المسابقة الآن</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setDraftQuestions(activeGame.questions.map((q) => ({ ...q, options: [...q.options] })));
                        setShowPreviewModal(true);
                      }}
                      className="px-5 py-3 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-black cursor-pointer"
                    >
                      تعديل الأسئلة
                    </button>

                    <button
                      type="button"
                      disabled={isSavingQuiz}
                      onClick={() => handleSaveQuizPermanently(activeGame)}
                      className="px-4 py-3 rounded-2xl bg-amber-50 dark:bg-amber-500/20 hover:bg-amber-100 dark:hover:bg-amber-500/30 border border-amber-300 dark:border-amber-400/40 text-amber-800 dark:text-amber-200 text-sm font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      title="حفظ المسابقة بشكل دائم في مكتبة المركز لإعادة استخدامها لاحقاً"
                    >
                      <Save className="w-4 h-4" />
                      <span>{isSavingQuiz ? 'جاري الحفظ...' : 'حفظ دائم'}</span>
                    </button>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowSavedQuizzesMenu((prev) => !prev)}
                        className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-sm font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <FolderOpen className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                        <span>المحفوظة ({savedQuizzes.length})</span>
                      </button>

                      {showSavedQuizzesMenu && (
                        <div className="absolute left-0 mt-1.5 w-80 max-h-72 overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-2.5 z-50 text-right space-y-1">
                          <div className="text-xs font-black text-slate-500 dark:text-slate-400 px-2 py-1 border-b border-slate-200 dark:border-slate-800">
                            المسابقات المحفوظة بشكل دائم
                          </div>
                          {savedQuizzes.length === 0 ? (
                            <div className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                              لا توجد مسابقات محفوظة بعد — اضغط «حفظ دائم» لحفظ المسابقة الحالية.
                            </div>
                          ) : (
                            savedQuizzes.map((sq) => (
                              <div
                                key={sq.id}
                                className="flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveGame(sq);
                                    setShowSavedQuizzesMenu(false);
                                    onShowToast(`تم تحميل المسابقة المحفوظة: ${sq.title}`, 'success');
                                  }}
                                  className="text-right flex-1 min-w-0 cursor-pointer"
                                >
                                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{sq.title}</div>
                                  <div className="text-xs text-slate-500 dark:text-slate-400">
                                    {sq.questions?.length || 0} سؤال · {sq.grade || 'عام'}
                                  </div>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSavedQuiz(sq.id)}
                                  className="p-1.5 text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/20 rounded-lg cursor-pointer"
                                  title="حذف المسابقة المحفوظة"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>

                    {roomActiveOnServer && (
                      <button
                        type="button"
                        onClick={handleCancelAndCloseRoom}
                        className="px-4 py-3 bg-rose-600 hover:bg-rose-500 text-white font-black text-sm rounded-2xl shadow cursor-pointer"
                      >
                        إغلاق المسابقة
                      </button>
                    )}
                  </div>
                </div>

                {!roomActiveOnServer && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={handleStartLiveGame}
                      className="px-6 py-2.5 bg-slate-900 dark:bg-emerald-500 hover:bg-slate-800 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-black text-sm sm:text-base rounded-2xl shadow flex items-center gap-2 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>بدء المسابقة مباشرة</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {roomActiveOnServer && hostStage !== 'lobby' && !isImmersiveLiveFullscreen && (
              <div className="flex items-center justify-between gap-2 flex-wrap bg-slate-50 dark:bg-slate-950/85 border border-indigo-200 dark:border-indigo-500/30 px-4 py-1.5 rounded-2xl shrink-0">
                <span className="text-xs sm:text-sm font-black text-emerald-700 dark:text-emerald-300 flex items-center gap-2 tabular-nums">
                  <Wifi className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>بث مباشر جارٍ الآن ({joinedPlayers.length} لاعب)</span>
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  {hostStage !== 'podium' && (
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await sendHostCommand('nagahhoot:finish_early');
                        if (ok) {
                          onShowToast('تم إنهاء المسابقة وحساب النتائج وإعلان الأبطال على منصة التتويج! 🏆', 'success');
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer shadow"
                      title="إنهاء المسابقة الآن واحتساب النقاط والترتيب وعرض منصة التتويج"
                    >
                      <Trophy className="w-4 h-4" />
                      <span>إنهاء وإعلان النتيجة</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCancelAndCloseRoom}
                    className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    <span>إغلاق المسابقة</span>
                  </button>
                </div>
              </div>
            )}

            {/* GET READY STAGE */}
            {hostStage === 'get_ready' && (
              <div className="flex-1 flex flex-col items-center justify-center min-h-[320px] text-center space-y-5 my-auto">
                <div className="text-7xl sm:text-8xl animate-bounce">⚡</div>
                <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 dark:text-white">استعدوا للتحدي!</h2>
                <p className="text-lg sm:text-2xl text-indigo-700 dark:text-indigo-200 font-bold">السؤال الأول ينطلق الآن على جميع الأجهزة...</p>
                <button
                  type="button"
                  onClick={() => sendHostCommand('nagahhoot:next')}
                  className="px-9 py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-lg sm:text-xl shadow-xl cursor-pointer transition-transform active:scale-95"
                >
                  بدء السؤال فوراً ⚡
                </button>
              </div>
            )}

            {/* LIVE READ QUESTION / READ OPTIONS / QUESTION STAGE */}
            {(hostStage === 'read_question' || hostStage === 'read_options' || hostStage === 'question') && currentQ && (() => {
              const isReadQ = hostStage === 'read_question';
              const isUnifiedPreview = isReadQ && Number(phaseDurations.readOptions ?? 0) <= 0;
              const isReadQOnly = isReadQ && !isUnifiedPreview;
              const isReadOpts = hostStage === 'read_options' || isUnifiedPreview;
              const isGo = hostStage === 'question';
              const qWords = String(currentQ.question || '').split(/\s+/).filter(Boolean);
              const qDir = getTextDirection(currentQ.question);
              const timerPct = Math.max(0, Math.min(100, Math.round((timerSeconds / Math.max(1, currentMaxDurationSec)) * 100)));
              const answeredSet = new Set(answeredPlayerIds);
              const answeredPlayersList = joinedPlayers.filter((p) => answeredSet.has(p.id) || Boolean((p as any).answeredCurrent));
              const waitingCount = Math.max(0, joinedPlayers.length - answeredPlayersList.length);
              return (
                <div className="flex-1 min-h-0 flex flex-col justify-between gap-1.5 sm:gap-2 overflow-hidden">
                  <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shrink-0">
                  <div className="px-2.5 py-1 flex items-center justify-between gap-1.5 flex-wrap">
                    <div className="flex items-center gap-1 text-[11px] sm:text-xs font-bold flex-wrap">
                      <span className="bg-indigo-600 text-white px-2 py-0.5 rounded-lg tabular-nums font-black">
                        {currentQuestionIndex + 1}/{activeGame.questions.length}
                      </span>
                      <span className="bg-violet-50 dark:bg-violet-500/20 text-violet-800 dark:text-violet-200 border border-violet-300 dark:border-violet-400/40 px-2 py-0.5 rounded-lg font-black">
                        {currentQ.type === 'true_false'
                          ? 'صح/خطأ'
                          : currentQ.type === 'fill_blank' || currentQ.type === 'short_answer'
                          ? 'أكمل'
                          : currentQ.type === 'word_bank'
                          ? 'بنك كلمات'
                          : currentQ.type === 'matching'
                          ? 'توصيل'
                          : currentQ.type === 'ordering'
                          ? 'ترتيب'
                          : currentQ.type === 'puzzle'
                          ? 'لغز تسلسل'
                          : currentQ.type === 'poll'
                          ? 'استطلاع'
                          : 'اختيار'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg border font-black ${
                          isReadQ
                            ? 'bg-sky-50 dark:bg-sky-500/20 text-sky-800 dark:text-sky-200 border-sky-300 dark:border-sky-400/50'
                            : isReadOpts
                            ? 'bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-400/50'
                            : 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 border-emerald-500 dark:border-emerald-300'
                        }`}
                      >
                        {isReadQ ? 'قراءة' : isReadOpts ? 'خيارات' : 'مفتوح'}
                      </span>
                      {currentQ.pointsType === 'double' && (
                        <span className="bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 px-2 py-0.5 rounded-lg flex items-center gap-0.5 font-black">
                          <Star className="w-3.5 h-3.5 fill-amber-500 dark:fill-amber-400" />
                          <span>2x</span>
                        </span>
                      )}
                      {gameMode === 'millionaire' ? (() => {
                        const ladder: Array<{ stepNumber: number; prize: number; isSafeCheckpoint: boolean }> =
                          Array.isArray(roomState?.millionaireLadder) ? roomState.millionaireLadder : [];
                        const currRung = roomState?.currentMillionaireRung || ladder[currentQuestionIndex];
                        return (
                          <span className="px-2.5 py-0.5 rounded-lg border text-[11px] sm:text-xs font-black bg-gradient-to-l from-amber-500/20 to-indigo-500/20 text-amber-800 dark:text-amber-200 border-amber-400/60 flex items-center gap-1">
                            <span>🏆 من سيربح النجاح</span>
                            {currRung && (
                              <span className="font-mono">
                                · {Number(currRung.prize).toLocaleString()} {currRung.isSafeCheckpoint ? '🛡️' : ''}
                              </span>
                            )}
                          </span>
                        );
                      })() : (() => {
                        const isNoSpeed =
                          currentQ.useSpeed === false ||
                          (currentQ.useSpeed === undefined && (gameMode === 'accuracy' || gameMode === 'mastery'));
                        const isFullSpeed =
                          currentQ.useSpeed === true ||
                          (currentQ.useSpeed === undefined && gameMode === 'speed');
                        return (
                          <span
                            className={`px-2 py-0.5 rounded-lg border text-[11px] sm:text-xs font-black ${
                              isNoSpeed
                                ? 'bg-cyan-50 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-200 border-cyan-300 dark:border-cyan-400/40'
                                : isFullSpeed
                                ? 'bg-orange-50 dark:bg-orange-500/20 text-orange-800 dark:text-orange-200 border-orange-300 dark:border-orange-400/40'
                                : 'bg-indigo-50 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-200 border-indigo-300 dark:border-indigo-400/40'
                            }`}
                          >
                            {isNoSpeed ? '🎯 دقة' : isFullSpeed ? '⚡ سرعة' : '⚖️ متوازن'}
                          </span>
                        );
                      })()}
                      <button
                        type="button"
                        onClick={() => setShowHostTranslation((p) => !p)}
                        className={`px-2 py-0.5 rounded-lg border flex items-center gap-1 cursor-pointer font-black ${
                          showHostTranslation
                            ? 'bg-emerald-600 border-emerald-500 text-white'
                            : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Languages className="w-3.5 h-3.5" />
                        <span>{showHostTranslation ? 'إخفاء الترجمة' : 'ترجمة'}</span>
                      </button>

                      {/* Live Highlighter Swatches + Laser Toggle */}
                      <div className="inline-flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-1.5 py-0.5">
                        {HIGHLIGHT_SWATCHES.map((sw) => (
                          <button
                            key={sw}
                            type="button"
                            onClick={() => handlePickHighlightColor(sw)}
                            style={{ backgroundColor: sw }}
                            title="لون تظليل الكلمات"
                            className={`w-3.5 h-3.5 rounded-full cursor-pointer ${
                              answerKeyColor === sw ? 'ring-2 ring-slate-900 dark:ring-white scale-110' : 'opacity-75'
                            }`}
                          />
                        ))}
                        {highlightedWordIndices.length > 0 && (
                          <button
                            type="button"
                            onClick={handleClearHighlights}
                            className="text-[11px] font-black text-rose-600 dark:text-rose-300 px-1 cursor-pointer"
                            title="مسح التظليل"
                          >
                            مسح
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowReviewAnswers((v) => !v)}
                        className={`px-2 py-0.5 rounded-lg border flex items-center gap-1 cursor-pointer font-black ${
                          showReviewAnswers
                            ? 'bg-amber-500 border-amber-400 text-slate-950'
                            : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                        title="إظهار أو إخفاء الإجابة النموذجية ومراجعة الطلاب عن الشاشة"
                      >
                        {showReviewAnswers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{showReviewAnswers ? 'إخفاء' : 'الإجابة'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleToggleLiveScores}
                        className={`px-2 py-0.5 rounded-lg border flex items-center gap-1 cursor-pointer font-black ${
                          showLiveScoresDuringQuestion
                            ? 'bg-emerald-600 border-emerald-400 text-white'
                            : 'bg-amber-50 dark:bg-slate-900 border-amber-400/60 dark:border-amber-500/50 text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-slate-800'
                        }`}
                        title={
                          showLiveScoresDuringQuestion
                            ? 'النقاط ظاهرة أثناء السؤال — اضغط لإخفائها عند مشاركة الشاشة'
                            : 'النقاط مخفية أثناء السؤال حتى لا يظهر من أجاب صح — اضغط لإظهارها'
                        }
                      >
                        {showLiveScoresDuringQuestion ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{showLiveScoresDuringQuestion ? 'النقاط: ظاهرة' : 'النقاط: مخفية 🔒'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setLaserMode((prev) => {
                            const next = !prev;
                            if (!next) {
                              setHostLaserPos(null);
                              wsConnRef.current?.send('nagahhoot:laser', { pos: null });
                            }
                            return next;
                          });
                        }}
                        className={`px-2 py-0.5 rounded-lg border flex items-center gap-1 cursor-pointer font-black ${
                          laserMode
                            ? 'bg-rose-600 border-rose-300 text-white'
                            : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                        title="مؤشر ليزر مباشر يظهر على شاشات الطلاب"
                      >
                        <Crosshair className="w-3.5 h-3.5" />
                        <span>ليزر</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {gameMode === 'trainer_paced' ? (
                        <div
                          className="flex items-center gap-1 bg-indigo-50 dark:bg-indigo-950/90 px-2.5 py-0.5 rounded-lg border border-indigo-400/70 text-indigo-800 dark:text-indigo-200 font-black text-xs whitespace-nowrap"
                          title="الوضع اليدوي: لن ينغلق السؤال تلقائياً حتى تضغط كشف الإجابة أو التالي"
                        >
                          <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300 shrink-0" />
                          <span>مفتوح بتحكمك</span>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => sendHostCommand('nagahhoot:adjust_timer', { deltaSeconds: -5 })}
                            title="إنقاص 5 ثوانٍ من الوقت الحالي"
                            className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-rose-100 dark:hover:bg-rose-600/30 border border-slate-300 dark:border-slate-700 text-xs font-black text-rose-600 dark:text-rose-300 cursor-pointer tabular-nums"
                          >
                            -5ث
                          </button>
                          <div className="flex items-center gap-1 bg-white dark:bg-slate-950 px-2 py-0.5 rounded-lg border border-amber-400/70">
                            <Clock className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                            <span className="text-base sm:text-lg font-black text-amber-700 dark:text-amber-300 font-mono tabular-nums">{timerSeconds}s</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => sendHostCommand('nagahhoot:adjust_timer', { deltaSeconds: 10 })}
                            title="إضافة 10 ثوانٍ للوقت الحالي"
                            className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-emerald-100 dark:hover:bg-emerald-600/30 border border-slate-300 dark:border-slate-700 text-xs font-black text-emerald-700 dark:text-emerald-300 cursor-pointer tabular-nums"
                          >
                            +10ث
                          </button>
                        </>
                      )}
                      <div
                        className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border font-black tabular-nums ${
                          joinedPlayers.length > 0 && responsesCount >= joinedPlayers.length
                            ? 'bg-emerald-500 text-slate-950 border-emerald-200 shadow-sm'
                            : 'bg-indigo-100 dark:bg-indigo-950/90 text-indigo-900 dark:text-white border-indigo-300 dark:border-indigo-400/60'
                        }`}
                        title="عدد الطلاب الذين أجابوا على هذا السؤال حتى الآن"
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span className="text-xs">أجاب:</span>
                        <strong className="text-sm sm:text-base font-mono">{responsesCount}</strong>
                        <span className="opacity-75 text-xs">/ {joinedPlayers.length}</span>
                      </div>
                    </div>
                  </div>
                  <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-900">
                    <div
                      style={{ width: `${timerPct}%` }}
                      className={`h-full transition-all duration-500 ${
                        isGo && timerSeconds <= 5
                          ? 'bg-rose-500'
                          : isGo
                          ? 'bg-emerald-500 dark:bg-emerald-400'
                          : 'bg-amber-500 dark:bg-amber-400'
                      }`}
                    />
                  </div>
                  {/* Compact Single-Line Respondents Strip */}
                  {isGo && joinedPlayers.length > 0 && (
                    <div className="px-2.5 py-1 bg-slate-100 dark:bg-slate-900/95 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto">
                      <div className="flex items-center gap-1 shrink-0 text-[11px] font-black">
                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-400/50 tabular-nums">
                          ✓ أجاب ({answeredPlayersList.length})
                        </span>
                        {waitingCount > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 tabular-nums">
                            ⏳ متبقي ({waitingCount})
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 flex-nowrap">
                        {answeredPlayersList.length === 0 ? (
                          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                            بانتظار إجابات الطلاب...
                          </span>
                        ) : (
                          answeredPlayersList.map((ap) => (
                            <div
                              key={ap.id}
                              className="inline-flex items-center gap-1.5 pl-2 pr-1 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 border border-emerald-400/50 text-emerald-950 dark:text-white shrink-0"
                              title={`${ap.nickname} أرسل إجابته`}
                            >
                              {renderPlayerAvatar(ap, 'w-5 h-5')}
                              <span className="text-[11px] font-black max-w-[100px] truncate">{ap.nickname}</span>
                              <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                  </div>

                  {gameMode === 'millionaire' && Array.isArray(roomState?.millionaireLadder) && roomState.millionaireLadder.length > 0 && (
                    <div className="px-2.5 py-1.5 rounded-xl bg-gradient-to-l from-indigo-950 via-slate-900 to-amber-950/90 border border-amber-400/40 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
                      <span className="text-[11px] font-black text-amber-300 shrink-0 whitespace-nowrap">سلم الجوائز:</span>
                      {roomState.millionaireLadder.map((rung: { stepNumber: number; prize: number; isSafeCheckpoint: boolean }, rIdx: number) => {
                        const isCurr = rIdx === currentQuestionIndex;
                        const isPassed = rIdx < currentQuestionIndex;
                        return (
                          <span
                            key={rung.stepNumber}
                            className={`px-2 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-mono font-black whitespace-nowrap shrink-0 border ${
                              isCurr
                                ? 'bg-amber-400 text-slate-950 border-white shadow-xs scale-105'
                                : isPassed
                                ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                                : rung.isSafeCheckpoint
                                ? 'bg-indigo-500/30 text-amber-200 border-amber-400/50'
                                : 'bg-white/5 text-slate-300 border-white/10'
                            }`}
                            title={rung.isSafeCheckpoint ? `محطة أمان — سؤال ${rung.stepNumber}` : `سؤال ${rung.stepNumber}`}
                          >
                            {rung.isSafeCheckpoint ? '🛡️ ' : ''}{Number(rung.prize).toLocaleString()}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Interactive Question Prompt — Compact Laptop-Fit Card */}
                  <div
                    onMouseMove={handleLaserMove}
                    onMouseLeave={handleLaserLeave}
                    className={`relative overflow-hidden bg-white dark:bg-gradient-to-br dark:from-indigo-950 dark:to-slate-950 border-2 border-indigo-300 dark:border-indigo-500/50 px-3 py-2 sm:px-4 sm:py-2.5 rounded-2xl text-center space-y-1 shadow-sm dark:shadow-lg flex flex-col items-center justify-center shrink-0 ${
                      laserMode ? 'cursor-crosshair ring-2 ring-rose-500/60' : ''
                    }`}
                  >
                    {hostLaserPos && laserMode && (
                      <span
                        style={{ left: `${hostLaserPos.x}%`, top: `${hostLaserPos.y}%` }}
                        className="pointer-events-none absolute w-6 h-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500 shadow-[0_0_24px_8px_rgba(244,63,94,0.95)] ring-2 ring-white z-20"
                      />
                    )}
                    <h3
                      className={`block w-full text-center font-black text-slate-900 dark:text-white leading-snug tracking-normal ${getQuestionSizeClass(currentQ.question)}`}
                      dir={qDir}
                    >
                      {qWords.map((word, wIdx) => {
                        const isHl = highlightedWordIndices.includes(wIdx);
                        return (
                          <React.Fragment key={wIdx}>
                            {wIdx > 0 ? ' ' : ''}
                            <span
                              onClick={() => handleToggleWordHighlight(wIdx)}
                              title="اضغط لتمييز الكلمة بخط أسفلها للطلاب"
                              style={
                                isHl
                                  ? {
                                      color: answerKeyColor,
                                      textDecorationColor: answerKeyColor
                                    }
                                  : undefined
                              }
                              className={`inline cursor-pointer transition-colors ${
                                isHl ? 'underline decoration-4 underline-offset-4' : 'hover:text-amber-200'
                              }`}
                            >
                              {word}
                            </span>
                          </React.Fragment>
                        );
                      })}
                    </h3>
                    {/* Trainer-only Compact Hover Hint Pill */}
                    {(currentQ.hintAr || currentQ.explanationAr || currentQ.explanation || currentQ.sourceLabel) && (
                      <div className="group/hint relative inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-slate-900/90 border border-amber-300 dark:border-amber-400/40 text-[11px] font-bold text-amber-800 dark:text-amber-200 cursor-help">
                        <Info className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
                        <span>مساعدة المدرب</span>
                        <div className="pointer-events-none opacity-0 group-hover/hint:opacity-100 transition-opacity duration-150 absolute top-full mt-1.5 right-1/2 translate-x-1/2 w-80 sm:w-[26rem] z-30 bg-white dark:bg-slate-950 border border-amber-300 dark:border-amber-400/60 rounded-2xl p-3 text-right shadow-2xl space-y-1">
                          {currentQ.sourceLabel && (
                            <div className="text-xs font-bold text-sky-700 dark:text-sky-300">المصدر: {currentQ.sourceLabel}</div>
                          )}
                          {currentQ.questionAr && currentQ.questionAr !== currentQ.question && (
                            <div className="text-xs font-bold text-emerald-700 dark:text-emerald-200">الترجمة: {currentQ.questionAr}</div>
                          )}
                          {currentQ.hintAr && (
                            <div className="text-xs font-bold text-amber-700 dark:text-amber-200">تلميح: {currentQ.hintAr}</div>
                          )}
                          {(currentQ.explanationAr || currentQ.explanation) && (
                            <div className="text-xs text-slate-700 dark:text-slate-200">التوضيح: {currentQ.explanationAr || currentQ.explanation}</div>
                          )}
                        </div>
                      </div>
                    )}
                    {showHostTranslation && (currentQ.questionAr || currentQ.questionEn || currentQ.explanation) && (
                      <div className="w-full pt-1 border-t border-slate-200 dark:border-indigo-700/60 text-xs sm:text-sm text-emerald-700 dark:text-emerald-200 font-bold space-y-0.5">
                        {currentQ.questionAr && currentQ.questionAr !== currentQ.question && (
                          <div dir="rtl">{currentQ.questionAr}</div>
                        )}
                        {currentQ.questionEn && currentQ.questionEn !== currentQ.question && (
                          <div dir="ltr">{currentQ.questionEn}</div>
                        )}
                        {(currentQ.explanationAr || currentQ.explanation) && (
                          <div className="text-xs text-amber-700 dark:text-amber-200 leading-snug line-clamp-2">
                            💡 التوضيح: {currentQ.explanationAr || currentQ.explanation}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Options/Type preview — Stretches to Fill Full Remaining Screen */}
                  {isReadQOnly ? (
                    <div className="flex-1 flex items-center justify-center bg-sky-50 dark:bg-sky-950/55 border-2 border-sky-300 dark:border-sky-400/40 rounded-3xl p-6 text-center text-lg sm:text-2xl font-black text-sky-900 dark:text-sky-100">
                      مرحلة قراءة السؤال — عناصر الإجابة مخفية مؤقتاً عند الطلاب حتى ينتقل السؤال للمرحلة التالية.
                    </div>
                  ) : currentQ.type === 'fill_blank' || currentQ.type === 'short_answer' ? (
                    <div className={`flex-1 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950/85 border-2 border-indigo-200 dark:border-indigo-500/40 rounded-3xl p-6 text-center space-y-4 ${isReadOpts ? 'opacity-75' : ''}`}>
                      <div className="text-base sm:text-xl font-black text-indigo-800 dark:text-indigo-200">
                        {isReadOpts ? 'يكتب الطالب إجابته في المرحلة التالية 🔒' : 'يكتب الطلاب إجاباتهم النصية الآن — تصحيح مرن ذكي للهمزات والأرقام'}
                      </div>
                      {showReviewAnswers ? (
                        <div className="inline-flex items-center gap-3 px-6 py-3 rounded-2xl bg-emerald-50 dark:bg-slate-900 border-2 border-emerald-400 dark:border-emerald-500/50 text-lg sm:text-2xl font-black text-emerald-800 dark:text-emerald-300">
                          <span>الإجابة المقبولة:</span>
                          <span dir={getTextDirection(currentQ.acceptedAnswers?.[0] || currentQ.options?.[currentQ.correctIndex])} className="text-slate-900 dark:text-white">
                            {(currentQ.acceptedAnswers && currentQ.acceptedAnswers.length > 0
                              ? currentQ.acceptedAnswers
                              : [currentQ.options?.[currentQ.correctIndex] || '']
                            ).filter(Boolean).join(' / ') || '—'}
                          </span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowReviewAnswers(true)}
                          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm sm:text-base font-black text-amber-700 dark:text-amber-200 cursor-pointer shadow-sm"
                        >
                          <Eye className="w-5 h-5" />
                          <span>الإجابة مخفية لمنع الغش — اضغط للإظهار</span>
                        </button>
                      )}
                    </div>
                  ) : currentQ.type === 'matching' && Array.isArray(currentQ.pairs) && currentQ.pairs.length > 0 ? (
                    <div className={`flex-1 flex flex-col justify-center space-y-3 ${isReadOpts ? 'opacity-75' : ''}`}>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        {currentQ.pairs.map((pair, pIdx) => (
                          <div
                            key={pIdx}
                            className="bg-white dark:bg-slate-950/90 border-2 border-cyan-300 dark:border-cyan-500/40 px-5 py-4 rounded-2xl flex items-center justify-between gap-3 text-base sm:text-xl font-black shadow-sm"
                          >
                            <span className="text-slate-900 dark:text-white" dir={getTextDirection(pair.left)}>{pair.left}</span>
                            <span className="text-cyan-600 dark:text-cyan-400 shrink-0 text-2xl">↔</span>
                            <span className="text-amber-700 dark:text-amber-300" dir={getTextDirection(pair.right)}>{showReviewAnswers && !isReadOpts ? pair.right : '•••'}</span>
                          </div>
                        ))}
                      </div>
                      {!showReviewAnswers && (
                        <div className="text-center text-sm font-bold text-slate-600 dark:text-slate-300">
                          المطابقات الصحيحة مخفية لمنع الغش — استخدم زر «الإجابة» أعلاه عند المراجعة.
                        </div>
                      )}
                    </div>
                  ) : currentQ.type === 'word_bank' ? (
                    <div className={`flex-1 flex flex-col items-center justify-center bg-teal-50/60 dark:bg-slate-950/85 border-2 border-teal-300 dark:border-teal-500/40 rounded-3xl p-6 text-center space-y-4 ${isReadOpts ? 'opacity-75' : ''}`}>
                      <div className="text-base sm:text-xl font-black text-teal-800 dark:text-teal-200">
                        {isReadOpts ? 'سيسحب الطلاب الكلمات للفراغات في المرحلة التالية 🔒' : 'بنك الكلمات — يسحب الطلاب الكلمات المناسبة الآن'}
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        {(currentQ.wordBankWords || currentQ.wordBankAnswers || []).map((w, wIdx) => (
                          <span key={wIdx} className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border-2 border-teal-300 dark:border-teal-500/40 text-base sm:text-xl font-black text-slate-900 dark:text-white shadow-sm" dir={getTextDirection(w)}>
                            {w}
                          </span>
                        ))}
                      </div>
                      {showReviewAnswers && Array.isArray(currentQ.wordBankAnswers) && currentQ.wordBankAnswers.length > 0 && (
                        <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-400 dark:border-emerald-500/50 text-base sm:text-lg font-black text-emerald-800 dark:text-emerald-200">
                          <span>الترتيب الصحيح للفراغات:</span>
                          <span className="text-slate-900 dark:text-white">{currentQ.wordBankAnswers.join(' ← ')}</span>
                        </div>
                      )}
                    </div>
                  ) : (currentQ.type === 'ordering' || currentQ.type === 'puzzle') && Array.isArray(currentQ.orderItems) && currentQ.orderItems.length > 0 ? (
                    <div className={`flex-1 flex flex-col justify-center space-y-3 ${isReadOpts ? 'opacity-75' : ''}`}>
                      {showReviewAnswers ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                          {currentQ.orderItems.map((step, sIdx) => (
                            <div
                              key={sIdx}
                              className="bg-white dark:bg-slate-950/90 border-2 border-fuchsia-300 dark:border-fuchsia-500/40 p-4 rounded-2xl flex items-center gap-3 text-base sm:text-xl font-black shadow-sm"
                            >
                              <span className="w-10 h-10 rounded-xl bg-fuchsia-600 text-white flex items-center justify-center shrink-0 tabular-nums text-lg">
                                {sIdx + 1}
                              </span>
                              <span className="text-slate-900 dark:text-white" dir={getTextDirection(step)}>{step}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="bg-fuchsia-50/60 dark:bg-slate-950/85 border-2 border-fuchsia-300 dark:border-fuchsia-500/35 rounded-3xl p-6 text-center space-y-3">
                          <div className="text-lg sm:text-xl font-black text-fuchsia-800 dark:text-fuchsia-200">
                            {currentQ.type === 'puzzle' ? 'الطلاب يحلون لغز التسلسل الآن على أجهزتهم' : 'الطلاب يرتبون العناصر الآن على أجهزتهم'}
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowReviewAnswers(true)}
                            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm sm:text-base font-black text-amber-700 dark:text-amber-200 cursor-pointer shadow-sm"
                          >
                            <Eye className="w-5 h-5" />
                            <span>الترتيب الصحيح مخفي لمنع الغش — اضغط للإظهار</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className={`flex-1 min-h-0 overflow-y-auto pr-0.5 ${isReadOpts ? 'opacity-75' : ''}`}>
                      <div className="h-full grid grid-cols-1 sm:grid-cols-2 auto-rows-fr gap-2 sm:gap-2.5 content-stretch">
                      {currentQ.options.map((option, optIdx) => {
                        const color = kahootColors[optIdx % 4];
                        const isCorrectHighlight = showReviewAnswers && optIdx === currentQ.correctIndex;
                        const optDir = getTextDirection(option);
                        return (
                          <div
                            key={optIdx}
                            className={`${color.bg} ${color.text} px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl shadow-md border-x-2 border-t-2 border-b-[3px] border-b-black/35 flex items-center justify-between gap-2.5 min-h-[46px] overflow-hidden ${
                              isCorrectHighlight ? 'ring-4 ring-amber-200 border-amber-200' : 'border-white/25'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 w-full">
                              <span
                                className="w-8 h-8 sm:w-9 sm:h-9 text-base sm:text-lg rounded-lg bg-black/20 flex items-center justify-center font-black shrink-0"
                              >
                                {isReadOpts ? <Lock className="w-4 h-4" /> : isCorrectHighlight ? '✓' : color.shape}
                              </span>
                              <div className={`flex-1 min-w-0 ${optDir === 'ltr' ? 'text-left' : 'text-right'}`}>
                                <div
                                  className={`font-black leading-snug break-words ${getOptionSizeClass(option)}`}
                                  dir={optDir}
                                >
                                  {option}
                                </div>
                                {showHostTranslation && currentQ.optionsAr?.[optIdx] && currentQ.optionsAr[optIdx] !== option && (
                                  <div className="text-[11px] sm:text-xs font-bold opacity-95 mt-0.5 leading-tight" dir="rtl">{currentQ.optionsAr[optIdx]}</div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 flex-wrap shrink-0 pt-0.5">
                    <button
                      type="button"
                      disabled={currentQuestionIndex <= 0}
                      onClick={() => sendHostCommand('nagahhoot:prev')}
                      className="px-3.5 py-1.5 sm:px-4 sm:py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-900 dark:text-slate-100 font-black text-xs sm:text-sm rounded-xl flex items-center gap-1.5 cursor-pointer disabled:cursor-default"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>السؤال السابق</span>
                    </button>
                    {isReadQ || isReadOpts ? (
                      <button
                        type="button"
                        onClick={() => sendHostCommand('nagahhoot:next')}
                        className={`px-5 py-1.5 sm:px-6 sm:py-2 font-black text-xs sm:text-sm rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md ${
                          isReadQ
                            ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        }`}
                      >
                        <FastForward className="w-4 h-4 sm:w-5 sm:h-5" />
                        <span>{isReadQOnly ? 'عرض الاختيارات' : 'فتح الإجابة الآن'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => sendHostCommand('nagahhoot:reveal')}
                        className={`px-5 py-2 sm:px-7 sm:py-2.5 font-black text-sm sm:text-base rounded-xl flex items-center gap-2 cursor-pointer shadow-lg border-2 transition-colors ${
                          joinedPlayers.length > 0 && waitingCount > 0
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400'
                        }`}
                      >
                        <CheckCircle2 className="w-5 h-5" />
                        <span>
                          {joinedPlayers.length > 0 && waitingCount > 0
                            ? `كشف الإجابة (متبقي ${waitingCount})`
                            : joinedPlayers.length > 0
                            ? 'كشف الإجابة (اكتمل الجميع)'
                            : 'كشف الإجابة'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* ANSWER REVEAL STAGE — Compact Single-Screen Laptop Fit */}
            {hostStage === 'reveal_answer' && currentQ && (() => {
              const isTextType = currentQ.type === 'fill_blank' || currentQ.type === 'short_answer';
              const isWordBankType = currentQ.type === 'word_bank' && Array.isArray(currentQ.wordBankAnswers) && currentQ.wordBankAnswers.length > 0;
              const isMatchingType = currentQ.type === 'matching' && Array.isArray(currentQ.pairs) && currentQ.pairs.length > 0;
              const isOrderingType = (currentQ.type === 'ordering' || currentQ.type === 'puzzle') && Array.isArray(currentQ.orderItems) && currentQ.orderItems.length > 0;
              const isPollType = currentQ.type === 'poll';
              const isNonMcq = isTextType || isWordBankType || isMatchingType || isOrderingType;
              return (
              <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 text-center overflow-hidden">
                <div className="bg-white dark:bg-slate-950/95 border-2 border-emerald-500/60 p-2.5 sm:p-3.5 rounded-2xl space-y-1.5 shadow-md shrink-0">
                  {/* Question context during reveal */}
                  <div className="text-base sm:text-xl lg:text-2xl font-black text-slate-900 dark:text-white leading-snug" dir={getTextDirection(currentQ.question)}>
                    {currentQ.question}
                  </div>
                  {currentQ.questionAr && currentQ.questionAr !== currentQ.question && (
                    <div className="text-xs sm:text-sm font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-400/40 px-3 py-0.5 rounded-lg inline-block" dir="rtl">
                      {currentQ.questionAr}
                    </div>
                  )}

                  <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800/80">
                    <div className="text-xs sm:text-sm font-black text-emerald-700 dark:text-emerald-400 mb-0.5">
                      {isPollType ? '📊 نتائج استطلاع الرأي' : '✅ الإجابة الصحيحة'}
                    </div>
                    {isPollType ? (
                      <div className="text-sm font-bold text-sky-700 dark:text-sky-200">استطلاع تفاعلي بدون إجابة خاطئة — تم رصد جميع الآراء بالأسفل</div>
                    ) : isTextType ? (
                      <h3 className="text-xl sm:text-2xl lg:text-3xl font-black text-slate-900 dark:text-white" dir={getTextDirection(currentQ.acceptedAnswers?.[0] || currentQ.options?.[currentQ.correctIndex])}>
                        {(currentQ.acceptedAnswers && currentQ.acceptedAnswers.length > 0
                          ? currentQ.acceptedAnswers
                          : [currentQ.options?.[currentQ.correctIndex] || '']
                        ).filter(Boolean).join(' / ') || '—'}
                      </h3>
                    ) : isWordBankType ? (
                      <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-5xl mx-auto">
                        {currentQ.wordBankAnswers!.map((w, wIdx) => (
                          <span key={wIdx} className="bg-teal-50 dark:bg-teal-950/70 border border-teal-400 dark:border-teal-400/50 rounded-lg px-3 py-1 text-sm sm:text-base font-black text-teal-950 dark:text-white flex items-center gap-1.5">
                            <span className="text-teal-700 dark:text-teal-300 tabular-nums">({wIdx + 1})</span>
                            <span dir={getTextDirection(w)}>{w}</span>
                          </span>
                        ))}
                      </div>
                    ) : isMatchingType ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-w-5xl mx-auto text-right">
                        {currentQ.pairs!.map((pair, pIdx) => (
                          <div key={pIdx} className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-400 dark:border-emerald-500/40 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-black flex items-center justify-between gap-2">
                            <span className="text-slate-900 dark:text-white" dir={getTextDirection(pair.left)}>{pair.left}</span>
                            <span className="text-emerald-600 dark:text-emerald-400">↔</span>
                            <span className="text-amber-700 dark:text-amber-300" dir={getTextDirection(pair.right)}>{pair.right}</span>
                          </div>
                        ))}
                      </div>
                    ) : isOrderingType ? (
                      <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-5xl mx-auto">
                        {currentQ.orderItems!.map((step, sIdx) => (
                          <span key={sIdx} className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-400 dark:border-emerald-500/40 rounded-lg px-3 py-1 text-sm sm:text-base font-black text-emerald-950 dark:text-white flex items-center gap-1.5">
                            <span className="text-emerald-700 dark:text-emerald-400 tabular-nums">{sIdx + 1}.</span>
                            <span dir={getTextDirection(step)}>{step}</span>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        <h3 className="text-xl sm:text-2xl lg:text-3xl font-black text-emerald-700 dark:text-emerald-200 leading-tight" dir={getTextDirection(currentQ.options[currentQ.correctIndex])}>
                          {currentQ.options[currentQ.correctIndex]}
                        </h3>
                        {currentQ.optionsAr?.[currentQ.correctIndex] &&
                          currentQ.optionsAr[currentQ.correctIndex] !== currentQ.options[currentQ.correctIndex] && (
                            <p className="text-sm sm:text-base font-bold text-emerald-800 dark:text-emerald-300" dir="rtl">
                              {currentQ.optionsAr[currentQ.correctIndex]}
                            </p>
                          )}
                      </div>
                    )}
                  </div>
                  {(currentQ.explanationAr || currentQ.explanation) && (
                    <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 rounded-xl max-w-5xl mx-auto border border-emerald-400/40 leading-snug" dir="rtl">
                      💡 الشرح: {currentQ.explanationAr || currentQ.explanation}
                    </p>
                  )}
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto bg-white dark:bg-slate-950/85 border border-slate-200 dark:border-slate-800 p-2.5 sm:p-3.5 rounded-2xl flex flex-col justify-center space-y-2 shadow-sm">
                  <div className="flex items-center justify-between gap-2 flex-wrap px-0.5 shrink-0">
                    <span className="text-xs sm:text-sm font-black text-slate-800 dark:text-slate-200">إحصائية إجابات الطلاب</span>
                    <button
                      type="button"
                      onClick={() => setShowReviewAnswers((v) => !v)}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors ${
                        showReviewAnswers
                          ? 'bg-amber-500 border-amber-400 text-slate-950'
                          : 'bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      {showReviewAnswers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{showReviewAnswers ? 'إخفاء اختيارات الطلاب' : 'إظهار اختيارات الطلاب للمراجعة'}</span>
                    </button>
                  </div>
                  {isNonMcq ? (
                    <div className="grid grid-cols-2 gap-6 items-end h-32 pt-1 max-w-xl mx-auto w-full">
                      {[
                        { label: 'إجابة صحيحة ✓', count: answerBreakdown[0] || 0, bg: 'bg-emerald-500', isCorrect: true },
                        { label: 'تحتاج مراجعة ✕', count: answerBreakdown[1] || 0, bg: 'bg-rose-500', isCorrect: false }
                      ].map((bar, bIdx) => {
                        const pct = responsesCount > 0 ? Math.round((bar.count / responsesCount) * 100) : 8;
                        return (
                          <div key={bIdx} className="flex flex-col items-center gap-1.5 h-full justify-end">
                            <div className="text-lg font-black text-slate-900 dark:text-white tabular-nums">{bar.count}</div>
                            <div
                              style={{ height: `${Math.max(18, pct)}%` }}
                              className={`w-full rounded-t-xl ${bar.bg} relative flex items-center justify-center transition-all duration-500`}
                            >
                              {bar.isCorrect && <CheckCircle2 className="w-7 h-7 text-white drop-shadow" />}
                            </div>
                            <div className="text-xs sm:text-sm font-black text-slate-700 dark:text-slate-200">{bar.label}</div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className={`grid ${currentQ.options.length === 2 ? 'grid-cols-1 sm:grid-cols-2 max-w-4xl mx-auto w-full' : 'grid-cols-2 lg:grid-cols-4'} gap-2 sm:gap-3 text-right`}>
                      {currentQ.options.map((optText, idx) => {
                        const color = kahootColors[idx % 4];
                        const isCorrect = idx === currentQ.correctIndex;
                        const count = answerBreakdown[idx] || 0;
                        const pct = responsesCount > 0 ? Math.round((count / responsesCount) * 100) : 0;
                        const optAr = currentQ.optionsAr?.[idx];
                        const pickers = sortedPlayers.filter((p) => p.lastAnswerIndex === idx);
                        const optDir = getTextDirection(optText);
                        return (
                          <div
                            key={idx}
                            className={`rounded-xl p-2.5 sm:p-3 border-2 flex flex-col justify-between gap-2 transition-all ${
                              isCorrect
                                ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-500 dark:border-emerald-400 shadow-md shadow-emerald-500/15'
                                : 'bg-slate-50 dark:bg-slate-900/90 border-slate-200 dark:border-slate-800'
                            }`}
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-1.5">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-black ${color.bg} ${color.text}`}>
                                  <span>{color.shape}</span>
                                  <span>{isCorrect ? '✓ الصحيح' : color.name}</span>
                                </span>
                                <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white tabular-nums">
                                  {count} ({pct}%)
                                </span>
                              </div>
                              <div className={`text-sm sm:text-base lg:text-lg font-black text-slate-900 dark:text-white leading-snug break-words ${optDir === 'ltr' ? 'text-left' : 'text-right'}`} dir={optDir}>
                                {optText}
                              </div>
                              {optAr && optAr !== optText && (
                                <div className="text-xs font-bold text-amber-700 dark:text-amber-300 leading-snug" dir="rtl">
                                  {optAr}
                                </div>
                              )}
                            </div>

                            <div className="space-y-1">
                              <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  style={{ width: `${Math.max(count > 0 ? 12 : 0, pct)}%` }}
                                  className={`h-full rounded-full transition-all duration-500 ${isCorrect ? 'bg-emerald-500 dark:bg-emerald-400' : color.bg.split(' ')[0]}`}
                                />
                              </div>
                              {showReviewAnswers && pickers.length > 0 && (
                                <div className="flex flex-wrap gap-1 pt-0.5 max-h-14 overflow-y-auto">
                                  {pickers.slice(0, 6).map((pl) => (
                                    <span
                                      key={pl.id}
                                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                                        isCorrect ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200' : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-300'
                                      }`}
                                    >
                                      {pl.avatar} {pl.nickname}
                                    </span>
                                  ))}
                                  {pickers.length > 6 && (
                                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400">+{pickers.length - 6}</span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-center gap-2.5 flex-wrap shrink-0 pt-0.5">
                  <button
                    type="button"
                    onClick={() => sendHostCommand('nagahhoot:reopen_current')}
                    className="px-4 py-2 bg-amber-50 dark:bg-slate-800 hover:bg-amber-100 dark:hover:bg-slate-700 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-500/40 font-black text-xs sm:text-sm rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>إعادة فتح السؤال</span>
                  </button>
                  {currentQuestionIndex > 0 && (
                    <button
                      type="button"
                      onClick={() => sendHostCommand('nagahhoot:prev')}
                      className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-black text-xs sm:text-sm rounded-xl cursor-pointer"
                    >
                      السؤال السابق
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => sendHostCommand('nagahhoot:next')}
                    className="px-7 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-sm sm:text-base rounded-xl cursor-pointer shadow-lg"
                  >
                    {currentQuestionIndex >= activeGame.questions.length - 1
                      ? 'منصة التتويج النهائية 🏆'
                      : 'عرض لوحة المتصدرين'}
                  </button>
                </div>
              </div>
              );
            })()}

            {/* LEADERBOARD INTERMISSION STAGE — Pinned Header & Footer, Zero Top/Bottom Clipping */}
            {hostStage === 'leaderboard' && (
              <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-hidden py-0.5">
                <div className="text-center shrink-0">
                  <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center justify-center gap-2">
                    <Trophy className="w-6 h-6 text-amber-500 dark:text-amber-400" />
                    <span>ترتيب المتصدرين</span>
                  </h3>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 max-w-4xl w-full mx-auto px-1">
                  {sortedPlayers.slice(0, 10).map((player, rank) => (
                    <div
                      key={player.id}
                      className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl border-2 flex items-center justify-between shadow-xs ${
                        rank === 0
                          ? 'bg-amber-50 dark:bg-amber-500/20 border-amber-400 dark:border-amber-400/70 shadow-sm'
                          : 'bg-white dark:bg-slate-950/80 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg font-black text-xs sm:text-sm flex items-center justify-center tabular-nums shrink-0 ${
                            rank === 0 ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          #{rank + 1}
                        </span>
                        {renderPlayerAvatar(player, 'w-8 h-8 sm:w-9 sm:h-9 text-lg sm:text-xl')}
                        <div className="min-w-0">
                          <div className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                            <span className="truncate">{player.nickname}</span>
                            {typeof player.rankDelta === 'number' && player.rankDelta !== 0 && (
                              <span
                                className={`text-[10px] font-black px-1.5 py-0.5 rounded-md tabular-nums shrink-0 ${
                                  player.rankDelta > 0
                                    ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                                }`}
                              >
                                {player.rankDelta > 0 ? `▲+${player.rankDelta}` : `▼${Math.abs(player.rankDelta)}`}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2.5 text-[11px] font-bold tabular-nums">
                            {typeof player.accuracyPct === 'number' && player.answeredCount > 0 && (
                              <span className="text-emerald-700 dark:text-emerald-300">دقة {player.accuracyPct}%</span>
                            )}
                            {player.streak > 1 && (
                              <span className="text-amber-600 dark:text-amber-300 flex items-center gap-0.5">
                                <Flame className="w-3.5 h-3.5" />
                                <span>x{player.streak}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-lg sm:text-xl font-black text-amber-600 dark:text-amber-300 font-mono tabular-nums shrink-0">
                        {player.score}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-center gap-2.5 flex-wrap shrink-0 pt-0.5">
                  <button
                    type="button"
                    onClick={() => sendHostCommand('nagahhoot:prev')}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-black text-xs sm:text-sm rounded-xl cursor-pointer"
                  >
                    العودة للسؤال
                  </button>
                  <button
                    type="button"
                    onClick={() => sendHostCommand('nagahhoot:next')}
                    className="px-7 py-2 bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-black text-sm sm:text-base rounded-xl cursor-pointer shadow-lg"
                  >
                    {currentQuestionIndex < activeGame.questions.length - 1
                      ? 'السؤال التالي'
                      : 'منصة التتويج النهائية 🏆'}
                  </button>
                </div>
              </div>
            )}

            {/* DRAMATIC 3-STEP PODIUM + CENTER GROUP CUP RANK — bright high-contrast responsive card */}
            {hostStage === 'podium' && (
              <div className="relative space-y-4 sm:space-y-6 text-center my-auto py-4 px-2 sm:px-6 rounded-3xl border-2 border-amber-300 dark:border-amber-500/50 bg-gradient-to-b from-amber-50 via-white to-amber-100 dark:from-slate-900 dark:via-indigo-950 dark:to-slate-950 shadow-xl text-slate-900 dark:text-white overflow-hidden">
                <div className="pointer-events-none absolute inset-x-0 -top-4 h-64 overflow-hidden" aria-hidden="true">
                  {Array.from({ length: 28 }).map((_, i) => (
                    <span
                      key={i}
                      style={{
                        left: `${(i * 3.7) % 100}%`,
                        backgroundColor: ['#fbbf24', '#f43f5e', '#38bdf8', '#10b981', '#a78bfa', '#f97316'][i % 6],
                        animationDelay: `${(i % 9) * 0.22}s`,
                        animationDuration: `${2.3 + (i % 5) * 0.45}s`,
                        transform: `rotate(${(i * 37) % 360}deg)`
                      }}
                      className="absolute top-0 w-3 h-5 rounded-xs opacity-90 animate-bounce"
                    />
                  ))}
                </div>
                <div className="relative z-10 space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-400/40 text-xs sm:text-sm font-black text-amber-800 dark:text-amber-200">
                    {endedEarly
                      ? `إنهاء مبكر بواسطة المدرب · احتُسب ${questionsPlayed || activeGame.questions.length} من ${activeGame.questions.length} سؤالاً`
                      : 'ختام المسابقة الحية'}
                  </div>
                  <h3 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white">منصة تتويج الأبطال 🏆</h3>
                </div>

                <div className="grid grid-cols-3 items-end justify-center gap-2 sm:gap-6 pt-4 pb-2 max-w-2xl mx-auto">
                  {/* #2 Silver */}
                  {sortedPlayers[1] && (
                    <div className="flex flex-col items-center gap-1.5 min-w-0">
                      {renderPlayerAvatar(sortedPlayers[1], 'w-16 h-16 sm:w-24 sm:h-24')}
                      <div className="text-[11px] sm:text-base font-black text-slate-900 dark:text-white truncate max-w-full">
                        {sortedPlayers[1].nickname}
                      </div>
                      <div className="text-sm text-slate-700 dark:text-amber-300 font-mono font-black tabular-nums">
                        {sortedPlayers[1].score}
                      </div>
                      <div className="w-full bg-gradient-to-b from-slate-200 to-slate-400 dark:from-slate-700 dark:to-slate-800 border-2 border-slate-300 dark:border-slate-400 h-28 sm:h-32 rounded-t-2xl flex flex-col items-center justify-center font-black text-2xl sm:text-3xl text-slate-900 dark:text-white shadow-lg">
                        <span>2 🥈</span>
                      </div>
                    </div>
                  )}

                  {/* #1 Gold */}
                  {sortedPlayers[0] && (
                    <div className="flex flex-col items-center gap-1.5 min-w-0 -mt-4">
                      <Crown className="w-7 h-7 sm:w-10 sm:h-10 text-amber-500 animate-bounce" />
                      {renderPlayerAvatar(sortedPlayers[0], 'w-20 h-20 sm:w-28 sm:h-28')}
                      <div className="text-xs sm:text-xl font-black text-amber-800 dark:text-amber-300 truncate max-w-full">
                        {sortedPlayers[0].nickname}
                      </div>
                      <div className="text-sm sm:text-lg text-amber-700 dark:text-amber-400 font-mono font-black tabular-nums">
                        {sortedPlayers[0].score}
                      </div>
                      <div className="w-full bg-gradient-to-b from-amber-400 to-amber-600 border-2 border-amber-200 h-36 sm:h-44 rounded-t-2xl flex flex-col items-center justify-center font-black text-3xl sm:text-4xl text-slate-950 shadow-2xl">
                        <span>1 🥇</span>
                      </div>
                    </div>
                  )}

                  {/* #3 Bronze */}
                  {sortedPlayers[2] && (
                    <div className="flex flex-col items-center gap-1.5 min-w-0">
                      {renderPlayerAvatar(sortedPlayers[2], 'w-16 h-16 sm:w-24 sm:h-24')}
                      <div className="text-[11px] sm:text-base font-black text-slate-900 dark:text-amber-100 truncate max-w-full">
                        {sortedPlayers[2].nickname}
                      </div>
                      <div className="text-xs sm:text-sm text-amber-800 dark:text-amber-300 font-mono font-black tabular-nums">
                        {sortedPlayers[2].score}
                      </div>
                      <div className="w-full bg-gradient-to-b from-amber-200 to-amber-400 dark:from-amber-900/90 dark:to-amber-950 border-2 border-amber-400 dark:border-amber-600 h-20 sm:h-24 rounded-t-2xl flex flex-col items-center justify-center font-black text-2xl text-amber-950 dark:text-amber-100 shadow-lg">
                        <span>3 🥉</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Full Class Standings #4+ */}
                {sortedPlayers.length > 3 && (
                  <div className="bg-white/95 border-2 border-amber-200 rounded-2xl p-2.5 max-w-2xl mx-auto text-right max-h-40 overflow-y-auto space-y-1 shadow-sm">
                    <div className="text-[11px] font-black text-slate-600 px-1 pb-0.5">
                      الترتيب الكامل لبقية المشاركين ({sortedPlayers.length - 3})
                    </div>
                    {sortedPlayers.slice(3).map((p, idx) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-100 text-xs font-bold text-slate-800"
                      >
                        <span className="text-slate-800 truncate tabular-nums">
                          #{idx + 4} · {p.avatar} {p.nickname}
                        </span>
                        <span className="flex items-center gap-2 font-mono text-[11px] shrink-0 tabular-nums">
                          {typeof p.accuracyPct === 'number' && <span className="text-emerald-700">{p.accuracyPct}%</span>}
                          <span className="text-amber-800">{p.score} نقطة</span>
                          {typeof p.starsEarned === 'number' && <span className="text-amber-700">★{p.starsEarned}</span>}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Team Standings when Teams mode is active */}
                {gameMode === 'teams' && teamStandings.length > 0 && (
                  <div className="bg-white/95 border-2 border-sky-300 rounded-2xl p-4 max-w-2xl mx-auto text-right space-y-2 shadow-sm">
                    <div className="text-xs font-black text-sky-800">ترتيب الفرق في هذه الجولة</div>
                    {teamStandings.slice(0, 5).map((t, idx) => (
                      <div key={t.teamName} className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-100 text-xs font-bold text-slate-800">
                        <span className="text-slate-900">#{idx + 1} · {t.teamName} ({t.playersCount})</span>
                        <span className="font-mono text-amber-800 tabular-nums">{t.totalScore} نقطة</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Center-Wide Inter-Group Cup Rank Summary */}
                {activeGroupCupRank && (
                  <div className="bg-white/95 border-2 border-amber-300 rounded-2xl p-4 max-w-2xl mx-auto text-right space-y-3 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Medal className="w-5 h-5 text-amber-600" />
                        <span className="text-sm font-black text-slate-900">
                          ترتيب {activeGroupCupRank.groupName} في كأس المركز:
                        </span>
                      </div>
                      <span className="text-sm font-black text-amber-800 tabular-nums">
                        المركز #{activeGroupCupRank.rank} من {activeGroupCupRank.totalCenterGroups} مجموعة 🏆
                      </span>
                    </div>

                    {cupStandings.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-amber-200">
                        {cupStandings.slice(0, 5).map((gRow) => (
                          <div
                            key={gRow.groupId}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs ${
                              gRow.groupId === activeGroupCupRank.groupId
                                ? 'bg-amber-100 border border-amber-400 text-slate-900 font-black'
                                : 'bg-amber-50 border border-amber-100 text-slate-700 font-bold'
                            }`}
                          >
                            <span className="truncate">
                              #{gRow.rank} · {gRow.groupName} · {gRow.courseName}
                            </span>
                            <span className="font-mono tabular-nums text-amber-800 shrink-0">
                              {gRow.totalPoints} نقطة ({gRow.avgPct}%)
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Instant WhatsApp Post-Quiz Summary + Mastery Guard 2x Launcher */}
                <NagahHootSummaryCard
                  title={activeGame.title}
                  courseName={sessionContext?.courseName || activeGame.subject}
                  groupName={sessionContext?.groupName || activeGroupCupRank?.groupName}
                  players={joinedPlayers}
                  questionsCount={activeGame.questions.length}
                  questionsPlayed={questionsPlayed}
                  endedEarly={endedEarly}
                  questionStats={questionStats}
                  missedQuestions={missedQuestions}
                  easiestQuestion={easiestQuestion}
                  lessonAnalytics={lessonAnalytics}
                  unlinkedQuestionCount={unlinkedQuestionCount}
                  specialAwards={specialAwards}
                  activeGroupCupRank={activeGroupCupRank}
                  masteryRoundCount={masteryRoundCount}
                  onStartMasteryGuard={async () => {
                    const ok = await sendHostCommand('nagahhoot:start_mastery_guard');
                    if (ok) {
                      onShowToast('تم إطلاق جولة حارس الإتقان للأسئلة التي أخطأ فيها الطلاب (نقاط 2x)!', 'success');
                    } else {
                      onShowToast('لم يتم رصد أسئلة بأخطاء لإعادة تدريبها.', 'info');
                    }
                  }}
                  onShowToast={onShowToast}
                />

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={handleAwardWinners}
                    disabled={awardedRoundKey === `${activeGame.id || activeGame.title}::${gamePin}`}
                    className={`px-5 py-2 font-black text-xs rounded-xl flex items-center gap-2 cursor-pointer transition-all ${
                      awardedRoundKey === `${activeGame.id || activeGame.title}::${gamePin}`
                        ? 'bg-emerald-600 text-white opacity-95 cursor-default'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    }`}
                  >
                    <Award className="w-4 h-4" />
                    <span>
                      {awardedRoundKey === `${activeGame.id || activeGame.title}::${gamePin}`
                        ? 'تم منح النجوم للأبطال ✓'
                        : `منح النجوم للجميع (≤${maxStarsPerMatch})`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openRoomOnServer(activeGame, true)}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>جولة جديدة</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCancelAndCloseRoom}
                    className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    <span>إغلاق المسابقة</span>
                  </button>
                </div>
              </div>
            )}
            </div>
          </div>
          </div>

          {/* SLIM SIDEBAR: Day/Light & Dark Mode */}
          <aside className={`${isImmersiveLiveFullscreen ? 'hidden' : 'flex'} w-full lg:w-60 xl:w-64 shrink-0 bg-white dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 rounded-2xl p-2.5 flex-col gap-2 max-h-44 lg:max-h-full overflow-hidden text-slate-900 dark:text-white shadow-sm`}>
            <div className="flex items-center justify-between gap-1 pb-1.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-slate-800 dark:text-slate-100">
                <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>الطلاب ({joinedPlayers.length})</span>
              </div>
              <div className="flex items-center gap-1">
                {hostStage === 'lobby' && joinedPlayers.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearRoomPlayers}
                    title="تصفير قائمة الطلاب الحالية في الغرفة"
                    className="px-1.5 py-0.5 rounded-md bg-rose-50 dark:bg-rose-500/20 hover:bg-rose-100 dark:hover:bg-rose-500/30 text-rose-700 dark:text-rose-200 border border-rose-200 dark:border-rose-500/40 text-[10px] font-black cursor-pointer"
                  >
                    تصفير
                  </button>
                )}
                {mergedConnectedLabStudents.length > 0 && (
                  <button
                    type="button"
                    onClick={handlePullConnectedStudents}
                    title={`ضم جميع المتصلين في المعمل (${mergedConnectedLabStudents.length})`}
                    className="px-1.5 py-0.5 rounded-md bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-[10px] font-black cursor-pointer"
                  >
                    + الكل ({mergedConnectedLabStudents.length})
                  </button>
                )}
                {hostStage === 'lobby' && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!roomActiveOnServer) {
                        const ok = await openRoomOnServer(activeGame, true);
                        if (!ok) return;
                      }
                      await sendHostCommand('nagahhoot:add_demo_bots');
                    }}
                    title="إضافة شخصيات تجريبية"
                    className="p-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-amber-600 dark:text-amber-300 border border-slate-200 dark:border-slate-700 rounded-md cursor-pointer"
                  >
                    <Bot className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Joined Players Scroll List */}
            <div className="flex-1 min-h-0 overflow-y-auto space-y-1 pr-0.5">
              {joinedPlayers.length === 0 ? (
                <div className="py-4 text-center text-xs text-slate-500 dark:text-slate-400 space-y-1">
                  <div className="text-xl">🦁 🚀 🐼</div>
                  <p>بانتظار دخول الطلاب...</p>
                </div>
              ) : (
                sortedPlayers.map((player, rIdx) => {
                  const hasAnsweredNow = answeredPlayerIds.includes(player.id) || Boolean((player as any).answeredCurrent);
                  return (
                  <div
                    key={player.id}
                    className={`px-2 py-1.5 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                      isQuestionActiveStage && hasAnsweredNow
                        ? showLiveScoresDuringQuestion
                          ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-400/60'
                          : 'bg-sky-50 dark:bg-sky-500/15 border-sky-400/50'
                        : !hideScoresNow && rIdx === 0 && player.score > 0
                        ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-400/60'
                        : 'bg-slate-50 dark:bg-slate-950/80 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {renderPlayerAvatar(player, 'w-9 h-9')}
                      <div className="min-w-0">
                        <div className="text-xs font-black text-slate-900 dark:text-white truncate">{player.nickname}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate font-mono">
                          {player.traineeCode || (player.isBot ? 'تجريبي' : 'طالب')}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {isQuestionActiveStage ? (
                        <>
                          {hasAnsweredNow ? (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black flex items-center gap-0.5 ${
                                showLiveScoresDuringQuestion
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-sky-100 dark:bg-sky-500/25 text-sky-800 dark:text-sky-200 border border-sky-300 dark:border-sky-400/40'
                              }`}
                            >
                              <Check className="w-3 h-3" />
                              <span>أجاب</span>
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-bold">
                              يفكر...
                            </span>
                          )}
                          {showLiveScoresDuringQuestion && (
                            <span className="px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/15 border border-amber-300/60 dark:border-amber-400/30 text-[11px] font-mono font-black text-amber-800 dark:text-amber-300 tabular-nums">
                              {player.score || 0} ن
                            </span>
                          )}
                        </>
                      ) : (
                        <>
                          {!player.isBot && (() => {
                            const codeUpper = String(player.traineeCode || player.id || '').toUpperCase();
                            const matchedNet = mergedConnectedLabStudents.find((c) => c.studentCode === codeUpper);
                            const lat = typeof player.latencyMs === 'number' ? player.latencyMs : matchedNet?.latencyMs;
                            const online = typeof player.wsOnline === 'boolean' ? player.wsOnline : Boolean(matchedNet?.wsOnline);
                            if (typeof lat === 'number') {
                              const speedTone =
                                lat <= 60
                                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                                  : lat <= 180
                                  ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                                  : 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30';
                              return (
                                <span
                                  title={`سرعة الاتصال: ${lat}ms`}
                                  className={`px-1 py-0.5 rounded border text-[9px] font-mono tabular-nums ${speedTone}`}
                                >
                                  {lat}ms
                                </span>
                              );
                            }
                            if (online) {
                              return (
                                <span className="px-1 py-0.5 rounded border bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30 text-[9px] font-bold">
                                  متصل
                                </span>
                              );
                            }
                            return null;
                          })()}
                          {hostStage !== 'lobby' && (
                            <span className="px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/15 border border-amber-300/60 dark:border-amber-400/30 text-[11px] font-mono font-black text-amber-800 dark:text-amber-300 tabular-nums">
                              {player.score || 0} ن
                            </span>
                          )}
                        </>
                      )}
                      {!player.isBot && (
                        <button
                          type="button"
                          onClick={() =>
                            setTargetQuizPlayer({
                              id: player.id,
                              nickname: player.nickname,
                              traineeCode: player.traineeCode || player.id
                            })
                          }
                          title={`إرسال اختبار مخصص إلى ${player.nickname} فقط`}
                          className="p-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 hover:bg-indigo-600 text-indigo-600 dark:text-indigo-300 hover:text-white border border-indigo-200 dark:border-indigo-500/25 transition-colors cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleKickPlayer(player)}
                        title={`إخراج ${player.nickname} من القاعة`}
                        className="p-1 rounded-lg bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-600 text-rose-600 dark:text-rose-300 hover:text-white border border-rose-200 dark:border-rose-500/25 transition-colors cursor-pointer"
                      >
                        <UserX className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  );
                })
              )}
            </div>

            {/* Online in Lab waiting strip */}
            {hostStage === 'lobby' && mergedConnectedLabStudents.length > 0 && (
              <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 shrink-0 space-y-1">
                <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>متصلون بالمعمل ({mergedConnectedLabStudents.length})</span>
                </div>
                <div className="flex flex-wrap gap-1 max-h-14 overflow-y-auto">
                  {mergedConnectedLabStudents.map((st) => {
                    const alreadyIn = joinedPlayers.some(
                      (p) => String(p.traineeCode || p.id || '').toUpperCase() === st.studentCode
                    );
                    return (
                      <span
                        key={st.studentCode}
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold border truncate max-w-full ${
                          alreadyIn
                            ? 'bg-emerald-50 dark:bg-emerald-600/25 border-emerald-300 dark:border-emerald-500/60 text-emerald-800 dark:text-emerald-100'
                            : 'bg-slate-100 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="truncate">{alreadyIn ? '✓ ' : ''}{st.studentName}</span>
                        {typeof st.latencyMs === 'number' && (
                          <span
                            className={`font-mono tabular-nums ${
                              st.latencyMs <= 60 ? 'text-emerald-600 dark:text-emerald-300' : st.latencyMs <= 180 ? 'text-amber-600 dark:text-amber-300' : 'text-rose-600 dark:text-rose-300'
                            }`}
                          >
                            {st.latencyMs}ms
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setTargetQuizPlayer({
                              id: st.studentCode,
                              nickname: st.studentName,
                              traineeCode: st.studentCode
                            })
                          }
                          title={`إرسال اختبار مخصص إلى ${st.studentName} فقط`}
                          className="p-0.5 rounded bg-indigo-100 hover:bg-indigo-600 text-indigo-700 hover:text-white dark:bg-indigo-500/20 dark:text-indigo-200 transition-colors cursor-pointer shrink-0"
                        >
                          <Send className="w-2.5 h-2.5" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* TAB 2: LIBRARY */}
      {activeTab === 'library' && (
        <div className="flex-1 min-h-0 overflow-y-auto space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={libGradeFilter}
                onChange={(e) => setLibGradeFilter(e.target.value as 'all' | KahootCurriculumGradeKey)}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
              >
                {KAHOOT_GRADE_FILTER_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <div className="inline-flex bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-1">
                {(
                  [
                    { k: 'all', label: `الكل (${filteredLibraryDecks.length})` },
                    { k: 'lesson', label: 'كل درس' },
                    { k: 'full_term', label: 'المنهج كله' }
                  ] as const
                ).map((m) => (
                  <button
                    key={m.k}
                    type="button"
                    onClick={() => setLibKindFilter(m.k)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      libKindFilter === m.k ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={libSearch}
                onChange={(e) => setLibSearch(e.target.value)}
                placeholder="بحث باسم الدرس..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl pr-8 pl-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLibraryDecks.map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/70 p-4 rounded-2xl flex flex-col justify-between gap-3 text-slate-900 dark:text-white shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-amber-700 dark:text-amber-300 font-bold mb-1">
                    <span>{item.grade}</span>
                    <span className="tabular-nums">{item.questions.length} أسئلة</span>
                  </div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white">{item.title}</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{item.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveGame(item);
                    setActiveTab('live_host');
                    setSourcePanelOpen(false);
                    openRoomOnServer(item);
                    onShowToast(`تم فتح غرفة "${item.title}" للطلاب!`, 'success');
                  }}
                  className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>فتح الغرفة فوراً</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SOLO PREVIEW */}
      {activeTab === 'challenge' && (
        <div className="flex-1 min-h-0 overflow-y-auto w-full flex flex-col">
        <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-8 w-full flex flex-col justify-between gap-5 text-slate-900 dark:text-white shadow-sm">
          <div className="flex items-center justify-between text-lg sm:text-xl font-black border-b border-slate-200 dark:border-slate-800 pb-3">
            <span className="tabular-nums">
              سؤال {soloCurrentIndex + 1} من {activeGame.questions.length}
            </span>
            <span className="text-amber-600 dark:text-amber-300 font-mono tabular-nums text-2xl sm:text-3xl">النقاط: {soloScore}</span>
          </div>

          {activeGame.questions[soloCurrentIndex] && (
            <div className="flex-1 flex flex-col justify-between gap-5">
              <div className="bg-slate-50 dark:bg-slate-950 border-2 border-indigo-300 dark:border-indigo-500/40 p-6 sm:p-10 lg:p-12 rounded-3xl text-center flex items-center justify-center min-h-[22vh]">
                <h3 className={`font-black leading-snug w-full text-center text-slate-900 dark:text-white ${getQuestionSizeClass(activeGame.questions[soloCurrentIndex].question)}`} dir={getTextDirection(activeGame.questions[soloCurrentIndex].question)}>
                  {activeGame.questions[soloCurrentIndex].question}
                </h3>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 content-stretch">
                {activeGame.questions[soloCurrentIndex].options.map((opt, oIdx) => {
                  const color = kahootColors[oIdx % 4];
                  const isCorrect = oIdx === activeGame.questions[soloCurrentIndex].correctIndex;
                  const isSelected = soloSelectedOption === oIdx;
                  let style = `${color.bg} ${color.text}`;
                  if (soloShowAnswer) {
                    if (isCorrect) style = 'bg-emerald-600 text-white ring-4 ring-emerald-300';
                    else if (isSelected) style = 'bg-rose-700 text-white ring-4 ring-rose-300';
                  }
                  const optDir = getTextDirection(opt);
                  return (
                    <button
                      key={oIdx}
                      type="button"
                      disabled={soloShowAnswer}
                      onClick={() => {
                        setSoloSelectedOption(oIdx);
                        setSoloShowAnswer(true);
                        if (isCorrect) {
                          setSoloScore((p) => p + 1000);
                          kahootAudio.playCorrect();
                        }
                      }}
                      className={`p-4 sm:p-5 rounded-2xl font-black flex items-center justify-between gap-3 cursor-pointer min-h-[64px] sm:min-h-[84px] lg:min-h-[96px] border-b-[5px] border-black/30 overflow-hidden ${getOptionSizeClass(opt)} ${style}`}
                    >
                      <div className="flex items-center gap-3 min-w-0 w-full">
                        <span className="w-11 h-11 sm:w-13 sm:h-13 rounded-xl bg-black/20 flex items-center justify-center text-2xl sm:text-3xl shrink-0">
                          {color.shape}
                        </span>
                        <span className={`flex-1 break-words leading-snug ${optDir === 'ltr' ? 'text-left' : 'text-right'}`} dir={optDir}>{opt}</span>
                      </div>
                      {soloShowAnswer && isCorrect && <CheckCircle2 className="w-8 h-8 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {soloShowAnswer && (
                <button
                  type="button"
                  onClick={() => {
                    if (soloCurrentIndex < activeGame.questions.length - 1) {
                      setSoloCurrentIndex((p) => p + 1);
                      setSoloSelectedOption(null);
                      setSoloShowAnswer(false);
                    } else {
                      setSoloCurrentIndex(0);
                      setSoloSelectedOption(null);
                      setSoloShowAnswer(false);
                      setSoloScore(0);
                    }
                  }}
                  className="w-full py-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-lg sm:text-xl rounded-2xl cursor-pointer shadow-lg"
                >
                  {soloCurrentIndex < activeGame.questions.length - 1 ? 'السؤال التالي' : 'إعادة المعاينة'}
                </button>
              )}
            </div>
          )}
        </div>
        </div>
      )}

      {/* TAB 4: NAGAH CUP BETWEEN GROUPS */}
      {activeTab === 'nagah_cup' && (
        <div className="flex-1 min-h-0 overflow-y-auto space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 text-slate-900 dark:text-white shadow-sm">
            <h3 className="text-sm font-black flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500 dark:text-amber-400" />
              <span>نشر تحدي أسبوعي على كأس النجاح بين المجموعات ({activeGame.questions.length} سؤال)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">اسم البطولة</label>
                <input
                  type="text"
                  value={cupTitle}
                  onChange={(e) => setCupTitle(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">الدورة</label>
                <select
                  value={cupCourseId}
                  onChange={(e) => setCupCourseId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                >
                  <option value="" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">{courses[0]?.name || 'عام'}</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">مدة التحدي</label>
                <select
                  value={cupDurationDays}
                  onChange={(e) => setCupDurationDays(Number(e.target.value))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                >
                  <option value={2} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">يومان</option>
                  <option value={3} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">3 أيام</option>
                  <option value={7} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">أسبوع</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              disabled={isLaunchingCup || !cupTitle.trim()}
              onClick={async () => {
                setIsLaunchingCup(true);
                try {
                  const targetCourse = courses.find((c) => c.id === cupCourseId) || courses[0];
                  const targetNames = cupSelectedGroupIds
                    .map((gid) => groups.find((g) => g.id === gid)?.name)
                    .filter((n): n is string => Boolean(n));
                  const res = await api.createAssignment({
                    title: cupTitle.trim(),
                    description: `بطولة كأس النجاح لمدة ${cupDurationDays} أيام`,
                    courseId: targetCourse?.id || 'ict-cup',
                    courseName: targetCourse?.name || activeGame.subject,
                    groupId: cupSelectedGroupIds[0] || undefined,
                    groupName: targetNames.join(' · '),
                    targetGroupIds: cupSelectedGroupIds,
                    targetGroupNames: targetNames,
                    isCupCompetition: true,
                    cupTitle: cupTitle.trim(),
                    cupDurationDays,
                    gradeLevel: activeGame.grade,
                    totalMarks: 100,
                    dueDate: new Date(Date.now() + cupDurationDays * 86400000).toISOString(),
                    preventLateSubmission: true,
                    assignmentType: 'interactive_quiz',
                    quizGame: {
                      id: `cup-quiz-${Date.now()}`,
                      title: cupTitle.trim(),
                      description: activeGame.description,
                      subject: targetCourse?.name || activeGame.subject,
                      grade: activeGame.grade,
                      timeLimitDefault: activeGame.timeLimitDefault || 20,
                      questions: activeGame.questions
                    }
                  });
                  if (res.success) {
                    onShowToast('تم إطلاق بطولة كأس النجاح لبوابات الطلاب!', 'success');
                  }
                } catch (err: any) {
                  onShowToast(err?.message || 'فشل إطلاق البطولة', 'error');
                } finally {
                  setIsLaunchingCup(false);
                }
              }}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-60"
            >
              {isLaunchingCup ? 'جاري النشر...' : 'نشر بطولة كأس النجاح بين المجموعات'}
            </button>
          </div>

          <NagahCupLeaderboardPanel
            groups={groups}
            trainees={trainees}
            canAward={true}
            onShowToast={onShowToast}
          />
        </div>
      )}

      {/* Editable Questions Preview & Correction Modal */}
      {showPreviewModal && (
        <div
          className="fixed inset-0 z-[130] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3"
          onClick={() => setShowPreviewModal(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-5xl h-[90vh] flex flex-col shadow-2xl text-slate-900 dark:text-white overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                <h3 className="font-black text-sm">
                  استوديو معاينة وتعديل أسئلة المسابقة ({draftQuestions.length} سؤال)
                </h3>
                <span className="hidden sm:inline-block text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-600/40 px-2 py-0.5 rounded-md">
                  حفظ تلقائي لبيانات كل نوع عند التبديل
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDraftQuestions((prev) =>
                      prev.map((q) => ({
                        ...q,
                        timeLimit: computeRecommendedQuestionTime(q),
                        timeLimitCustomized: false
                      }))
                    );
                    onShowToast('تم ضبط الزمن الذكي المناسب لكل سؤال حسب نوعه وصعوبته', 'success');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-100 dark:bg-amber-500/20 hover:bg-amber-200 dark:hover:bg-amber-500/30 border border-amber-300 dark:border-amber-400/50 text-amber-800 dark:text-amber-200 text-xs font-bold cursor-pointer"
                  title="ضبط زمن مناسب تلقائياً لكل سؤال حسب نوعه وطوله"
                >
                  ⏱️ زمن ذكي للكل
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const newQ: KahootQuestionItem = {
                      id: `nh-custom-${Date.now()}`,
                      type: 'mcq',
                      question: 'اكتب نص السؤال الجديد هنا...',
                      options: ['الاختيار الأول', 'الاختيار الثاني', 'الاختيار الثالث', 'الاختيار الرابع'],
                      correctIndex: 0,
                      timeLimit: 20,
                      pointsType: 'normal',
                      explanation: ''
                    };
                    setDraftQuestions((prev) => [...prev, newQ]);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
                >
                  + إضافة سؤال
                </button>
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(false)}
                  className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 overflow-y-auto space-y-4 flex-1">
              {draftQuestions.map((q, idx) => {
                const recommendedSec = computeRecommendedQuestionTime(q);
                return (
                <div key={q.id || idx} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                      <span className="w-7 h-7 rounded-full bg-indigo-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        value={q.question}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftQuestions((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, question: val } : item))
                          );
                        }}
                        dir="auto"
                        className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:border-violet-400 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-white outline-none"
                        placeholder="نص السؤال..."
                      />
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                      <select
                        value={q.type || 'mcq'}
                        onChange={(e) => {
                          const nextType = e.target.value as NagahHootQuestionType;
                          setDraftQuestions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? switchQuestionTypeNonDestructively(item, nextType) : item
                            )
                          );
                        }}
                        className="bg-white dark:bg-slate-900 border border-violet-400 dark:border-violet-500/50 rounded-lg px-2 py-1 text-[11px] font-bold text-violet-800 dark:text-violet-200"
                      >
                        <option value="mcq" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">اختيار متعدد (MCQ)</option>
                        <option value="true_false" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">صح / خطأ</option>
                        <option value="fill_blank" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">أكمل الفراغ</option>
                        <option value="short_answer" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">إجابة قصيرة</option>
                        <option value="word_bank" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">بنك كلمات (سحب وإفلات)</option>
                        <option value="matching" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">توصيل أزواج</option>
                        <option value="ordering" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">ترتيب خطوات</option>
                        <option value="puzzle" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">لغز تسلسل</option>
                        <option value="poll" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">استطلاع رأي</option>
                      </select>

                      <select
                        value={q.timeLimit || recommendedSec}
                        onChange={(e) => {
                          const t = Number(e.target.value) || recommendedSec;
                          setDraftQuestions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, timeLimit: t, timeLimitCustomized: true } : item
                            )
                          );
                        }}
                        title={`الزمن المقترح لهذا النوع: ${recommendedSec} ثانية`}
                        className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 text-[11px] font-bold text-amber-700 dark:text-amber-300"
                      >
                        {Array.from(new Set([10, 15, 20, 25, 30, 40, 45, 60, 90, recommendedSec])).sort((a, b) => a - b).map((sec) => (
                          <option key={sec} value={sec} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                            {sec}ث {sec === recommendedSec ? '(مقترح)' : ''}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          setDraftQuestions((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, pointsType: item.pointsType === 'double' ? 'normal' : item.pointsType === 'normal' ? 'no_points' : 'double' }
                                : item
                            )
                          );
                        }}
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          q.pointsType === 'double'
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : q.pointsType === 'no_points'
                            ? 'bg-slate-800 text-slate-400 border-slate-600'
                            : 'bg-slate-900 text-slate-300 border-slate-700'
                        }`}
                        title="التبديل بين عادي / مضاعف 2x / بدون نقاط"
                      >
                        {q.pointsType === 'double' ? '2x' : q.pointsType === 'no_points' ? '0ن' : '1x'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setDraftQuestions((prev) =>
                            prev.map((item, i) => {
                              if (i !== idx) return item;
                              const nextSpeed = item.useSpeed === undefined ? false : item.useSpeed === false ? true : undefined;
                              return { ...item, useSpeed: nextSpeed };
                            })
                          );
                        }}
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer whitespace-nowrap ${
                          q.useSpeed === false
                            ? 'bg-cyan-600 text-white border-cyan-400'
                            : q.useSpeed === true
                            ? 'bg-orange-500 text-slate-950 border-orange-300'
                            : 'bg-slate-900 text-slate-300 border-slate-700'
                        }`}
                        title="التبديل بين احتساب السرعة أو الدقة فقط لهذا السؤال"
                      >
                        {q.useSpeed === false ? 'بدون سرعة' : q.useSpeed === true ? 'سرعة ⚡' : 'تلقائي'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setDraftQuestions((prev) => prev.filter((_, i) => i !== idx));
                        }}
                        className="px-2 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-800/60 text-[11px] font-bold cursor-pointer"
                        title="حذف هذا السؤال"
                      >
                        حذف
                      </button>
                    </div>
                  </div>

                  {/* Type-specific editor (non-destructive) */}
                  {q.type === 'fill_blank' || q.type === 'short_answer' ? (
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-bold text-emerald-300">
                        الإجابات المقبولة (افصل بين البدائل والمرادفات بفاصلة ، أو , — التصحيح محلي ومرن)
                      </label>
                      <input
                        type="text"
                        dir="auto"
                        value={(q.acceptedAnswers || []).join(' , ')}
                        onChange={(e) => {
                          const list = e.target.value.split(/[،,]/).map((s) => s.trim()).filter(Boolean);
                          setDraftQuestions((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, acceptedAnswers: list.length ? list : [e.target.value] } : item))
                          );
                        }}
                        placeholder="مثال: لوحة المفاتيح , keyboard"
                        className="w-full bg-emerald-950/30 border border-emerald-600/60 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
                      />
                    </div>
                  ) : q.type === 'word_bank' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-teal-950/20 border border-teal-600/40 rounded-xl p-3">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-teal-300">
                          الكلمات الصحيحة للفراغات بالترتيب (افصل بفاصلة ،)
                        </label>
                        <input
                          type="text"
                          dir="auto"
                          value={(q.wordBankAnswers || []).join(' , ')}
                          onChange={(e) => {
                            const answers = e.target.value.split(/[،,]/).map((s) => s.trim()).filter(Boolean);
                            setDraftQuestions((prev) =>
                              prev.map((item, i) => {
                                if (i !== idx) return item;
                                const existingPool = item.wordBankWords || [];
                                const mergedPool = Array.from(new Set([...answers, ...existingPool.filter((w) => w.trim())]));
                                return {
                                  ...item,
                                  wordBankAnswers: answers.length ? answers : [e.target.value],
                                  wordBankWords: mergedPool
                                };
                              })
                            );
                          }}
                          placeholder="مثال: المعالج , الذاكرة"
                          className="w-full bg-slate-900 border border-teal-600/60 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-amber-300">
                          جميع كلمات البنك (تشمل الصحيحة + المشتتات، افصل بفاصلة ،)
                        </label>
                        <input
                          type="text"
                          dir="auto"
                          value={(q.wordBankWords || []).join(' , ')}
                          onChange={(e) => {
                            const words = e.target.value.split(/[،,]/).map((s) => s.trim()).filter(Boolean);
                            setDraftQuestions((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, wordBankWords: words } : item))
                            );
                          }}
                          placeholder="مثال: المعالج , الذاكرة , الطابعة , الشاشة"
                          className="w-full bg-slate-900 border border-amber-500/40 rounded-lg px-2.5 py-1.5 text-xs font-bold text-amber-100 outline-none"
                        />
                      </div>
                    </div>
                  ) : q.type === 'matching' ? (
                    <div className="space-y-2">
                      {(q.pairs || []).map((pair, pIdx) => (
                        <div key={pIdx} className="grid grid-cols-[1fr_auto_1fr_auto] gap-2 items-center">
                          <input
                            type="text"
                            dir="auto"
                            value={pair.left}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftQuestions((prev) =>
                                prev.map((item, i) => {
                                  if (i !== idx) return item;
                                  const next = [...(item.pairs || [])];
                                  next[pIdx] = { ...next[pIdx], left: val };
                                  return { ...item, pairs: next };
                                })
                              );
                            }}
                            placeholder="العنصر"
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none"
                          />
                          <span className="text-cyan-400 text-xs font-black">↔</span>
                          <input
                            type="text"
                            dir="auto"
                            value={pair.right}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftQuestions((prev) =>
                                prev.map((item, i) => {
                                  if (i !== idx) return item;
                                  const next = [...(item.pairs || [])];
                                  next[pIdx] = { ...next[pIdx], right: val };
                                  return { ...item, pairs: next };
                                })
                              );
                            }}
                            placeholder="المطابق"
                            className="bg-slate-900 border border-cyan-700/60 rounded-lg px-2.5 py-1.5 text-xs text-amber-200 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setDraftQuestions((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, pairs: (item.pairs || []).filter((_, pi) => pi !== pIdx) }
                                    : item
                                )
                              );
                            }}
                            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-rose-600 text-rose-300 hover:text-white text-[10px] font-bold cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setDraftQuestions((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, pairs: [...(item.pairs || []), { left: '', right: '' }] }
                                : item
                            )
                          );
                        }}
                        className="px-3 py-1 rounded-lg bg-cyan-900/50 hover:bg-cyan-700 text-cyan-200 text-[11px] font-bold cursor-pointer"
                      >
                        + إضافة زوج
                      </button>
                    </div>
                  ) : q.type === 'ordering' || q.type === 'puzzle' ? (
                    <div className="space-y-2">
                      <div className="text-[11px] font-bold text-fuchsia-300">
                        {q.type === 'puzzle'
                          ? 'اكتب قطع اللغز بالترتيب الصحيح (ستُخلط تلقائياً للطلاب)'
                          : 'اكتب العناصر بالترتيب الصحيح (من الأول للأخير)'}
                      </div>
                      {(q.orderItems || []).map((step, sIdx) => (
                        <div key={sIdx} className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md bg-fuchsia-600 text-white text-[11px] font-black flex items-center justify-center shrink-0">
                            {sIdx + 1}
                          </span>
                          <input
                            type="text"
                            dir="auto"
                            value={step}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftQuestions((prev) =>
                                prev.map((item, i) => {
                                  if (i !== idx) return item;
                                  const next = [...(item.orderItems || [])];
                                  next[sIdx] = val;
                                  return { ...item, orderItems: next };
                                })
                              );
                            }}
                            placeholder={`الخطوة ${sIdx + 1}`}
                            className="flex-1 bg-slate-900 border border-fuchsia-700/50 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setDraftQuestions((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, orderItems: (item.orderItems || []).filter((_, si) => si !== sIdx) }
                                    : item
                                )
                              );
                            }}
                            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-rose-600 text-rose-300 hover:text-white text-[10px] font-bold cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setDraftQuestions((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, orderItems: [...(item.orderItems || []), ''] }
                                : item
                            )
                          );
                        }}
                        className="px-3 py-1 rounded-lg bg-fuchsia-900/50 hover:bg-fuchsia-700 text-fuchsia-200 text-[11px] font-bold cursor-pointer"
                      >
                        + إضافة خطوة
                      </button>
                    </div>
                  ) : (
                    /* MCQ, True/False & Poll Options */
                    <div className="space-y-2">
                      {q.type === 'poll' && (
                        <div className="text-[11px] font-bold text-sky-300">
                          استطلاع رأي — جميع الاختيارات مقبولة دون خصم أو خطأ
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oIdx) => {
                          const isCorrect = q.type !== 'poll' && oIdx === q.correctIndex;
                          return (
                            <div
                              key={oIdx}
                              className={`p-2 rounded-xl border flex items-center gap-2 ${
                                isCorrect
                                  ? 'bg-emerald-950/50 border-emerald-500'
                                  : 'bg-slate-900 border-slate-800'
                              }`}
                            >
                              <button
                                type="button"
                                disabled={q.type === 'poll'}
                                onClick={() => {
                                  setDraftQuestions((prev) =>
                                    prev.map((item, i) => (i === idx ? { ...item, correctIndex: oIdx } : item))
                                  );
                                }}
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 ${
                                  q.type === 'poll'
                                    ? 'bg-sky-700 text-white cursor-default'
                                    : isCorrect
                                    ? 'bg-emerald-500 text-slate-950 cursor-pointer'
                                    : 'bg-slate-800 text-slate-300 hover:bg-emerald-700 cursor-pointer'
                                }`}
                                title={q.type === 'poll' ? 'خيار استطلاع' : 'تعيين كإجابة صحيحة'}
                              >
                                {isCorrect ? '✓' : String.fromCharCode(65 + oIdx)}
                              </button>
                              <input
                                type="text"
                                value={opt}
                                dir="auto"
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setDraftQuestions((prev) =>
                                    prev.map((item, i) => {
                                      if (i !== idx) return item;
                                      const nextOpts = [...item.options];
                                      nextOpts[oIdx] = val;
                                      return { ...item, options: nextOpts };
                                    })
                                  );
                                }}
                                className="flex-1 bg-transparent text-xs font-semibold text-white outline-none min-w-0"
                                placeholder={`الاختيار ${oIdx + 1}`}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Bilingual translation, explanation, hint & source (all preserved on save) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={q.questionAr || ''}
                      dir="rtl"
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftQuestions((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, questionAr: val } : item))
                        );
                      }}
                      className="w-full bg-slate-900/70 border border-slate-800 focus:border-emerald-400 rounded-lg px-3 py-1.5 text-[11px] text-emerald-100 placeholder-slate-500 outline-none"
                      placeholder="🌐 الترجمة العربية للسؤال (اختياري للمدارس اللغات)..."
                    />
                    <input
                      type="text"
                      value={q.hintAr || ''}
                      dir="rtl"
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftQuestions((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, hintAr: val } : item))
                        );
                      }}
                      className="w-full bg-slate-900/70 border border-slate-800 focus:border-amber-400 rounded-lg px-3 py-1.5 text-[11px] text-amber-100 placeholder-slate-500 outline-none"
                      placeholder="🧭 تلميح / مساعدة للمدرب عند تمرير الماوس (لا تكشف الإجابة للطلاب)..."
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={q.explanation || ''}
                      dir="auto"
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftQuestions((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, explanation: val } : item))
                        );
                      }}
                      className="md:col-span-2 w-full bg-slate-900/70 border border-slate-800 focus:border-amber-400 rounded-lg px-3 py-1.5 text-[11px] text-slate-200 placeholder-slate-500 outline-none"
                      placeholder="💡 شرح / توضيح الإجابة الصحيحة (اختياري)..."
                    />
                    <input
                      type="text"
                      value={q.sourceLabel || ''}
                      dir="auto"
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftQuestions((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, sourceLabel: val } : item))
                        );
                      }}
                      className="w-full bg-slate-900/70 border border-slate-800 focus:border-sky-400 rounded-lg px-3 py-1.5 text-[11px] text-sky-200 placeholder-slate-500 outline-none"
                      placeholder="📚 المصدر / الوحدة / الدرس..."
                    />
                  </div>
                </div>
                );
              })}
              {draftQuestions.length === 0 && (
                <div className="py-10 text-center text-xs text-slate-400">
                  لا توجد أسئلة — اضغط "+ إضافة سؤال" بالأعلى!
                </div>
              )}
            </div>

            <div className="px-4 py-3 border-t border-slate-800 bg-slate-950 flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] text-slate-400">
                يدعم 9 أنواع غير مدمرة للبيانات (اختيار / صح وخطأ / أكمل / قصيرة / بنك كلمات / توصيل / ترتيب / لغز / استطلاع)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={draftQuestions.length === 0 || isSavingQuiz}
                  onClick={async () => {
                    const updatedPkg: KahootGamePackage = {
                      ...activeGame,
                      questions: draftQuestions
                    };
                    setActiveGame(updatedPkg);
                    if (roomActiveOnServer) {
                      sendHostCommand('nagahhoot:update_questions', {
                        questions: draftQuestions
                      });
                    }
                    await handleSaveQuizPermanently(updatedPkg);
                    setShowPreviewModal(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-50"
                >
                  حفظ دائم في المكتبة
                </button>
                <button
                  type="button"
                  disabled={draftQuestions.length === 0}
                  onClick={() => {
                    const updatedPkg: KahootGamePackage = {
                      ...activeGame,
                      questions: draftQuestions
                    };
                    setActiveGame(updatedPkg);
                    if (roomActiveOnServer) {
                      sendHostCommand('nagahhoot:update_questions', {
                        questions: draftQuestions
                      });
                    }
                    setShowPreviewModal(false);
                    onShowToast(`تم حفظ وتحديث (${draftQuestions.length}) سؤالاً بنجاح!`, 'success');
                  }}
                  className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-black text-xs cursor-pointer disabled:opacity-50"
                >
                  💾 حفظ التعديلات على المسابقة
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <SendTargetedQuizModal
        isOpen={Boolean(targetQuizPlayer)}
        player={targetQuizPlayer}
        activeGame={activeGame}
        savedQuizzes={savedQuizzes}
        isSending={isSendingTargetQuiz}
        onClose={() => setTargetQuizPlayer(null)}
        onSend={handleSendTargetedQuiz}
      />
    </div>
  );
};
