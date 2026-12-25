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
  FolderOpen
} from 'lucide-react';
import { Group, Course, Trainee } from '../../types';
import { api } from '../../services/api';
import { NagahCupLeaderboardPanel } from './NagahCupLeaderboardPanel';
import { NagahHootSummaryCard, NagahHootQuestionStatItem } from './NagahHootSummaryCard';
import { getAvatarMeta } from './NagahHootPlayerArena';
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
export type NagahHootGameMode = 'accuracy' | 'balanced' | 'speed' | 'teams' | 'mastery' | 'trainer_paced';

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
        pointsType: 'double',
        explanation: 'تعلم الآلة Machine Learning هو الفرع الأساسي الذي يعلّم الأنظمة من البيانات.',
        emojiOrTheme: '🧠'
      }
    ]
  }
];

function inferGradeKey(raw: string): KahootCurriculumGradeKey {
  const detected = detectCurriculumGradeKey(raw).gradeKey;
  if (['grade4', 'grade5', 'grade6', 'prep1', 'prep3', 'sec2'].includes(detected)) {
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
    if (sessionContext?.gradeKey && ['grade4', 'grade5', 'grade6', 'prep1', 'prep3', 'sec2'].includes(sessionContext.gradeKey)) {
      return sessionContext.gradeKey as KahootCurriculumGradeKey;
    }
    return inferGradeKey(`${sessionContext?.courseName || ''} ${sessionContext?.groupName || ''} ${initialTopic || ''}`);
  }, [sessionContext?.gradeKey, sessionContext?.courseName, sessionContext?.groupName, initialTopic]);

  const [activeTab, setActiveTab] = useState<'live_host' | 'ai_creator' | 'library' | 'challenge' | 'reports' | 'nagah_cup'>('live_host');
  const [sourcePanelOpen, setSourcePanelOpen] = useState<boolean>(true);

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
  const [assistLevel, setAssistLevel] = useState<NagahHootAssistLevel>('exam_open');
  const [gameMode, setGameMode] = useState<NagahHootGameMode>('balanced');
  const [phasedModeEnabled, setPhasedModeEnabled] = useState<boolean>(true);
  const [phaseDurations, setPhaseDurations] = useState<NagahHootPhaseDurations>({
    readQuestion: 15,
    readOptions: 15,
    answer: 15,
    reveal: 15,
    allAnsweredGraceSec: 2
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
  const [timerSeconds, setTimerSeconds] = useState<number>(20);
  const [joinedPlayers, setJoinedPlayers] = useState<LivePlayer[]>([]);
  const [responsesCount, setResponsesCount] = useState<number>(0);
  const [answerBreakdown, setAnswerBreakdown] = useState<number[]>([0, 0, 0, 0]);
  const [endedEarly, setEndedEarly] = useState<boolean>(false);
  const [questionsPlayed, setQuestionsPlayed] = useState<number>(0);
  const [currentMaxDurationSec, setCurrentMaxDurationSec] = useState<number>(20);
  const [easiestQuestion, setEasiestQuestion] = useState<NagahHootQuestionStatItem | null>(null);
  const [lessonAnalytics, setLessonAnalytics] = useState<any[]>([]);
  const [unlinkedQuestionCount, setUnlinkedQuestionCount] = useState<number>(0);
  const [suspiciousActivity, setSuspiciousActivity] = useState<Array<{ id: string; playerId: string; playerName: string; reason: string; severity: 'low' | 'medium' | 'high'; questionIndex: number; reactionMs?: number; timestamp: number; reviewed?: boolean }>>([]);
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
    if (
      s.isActive &&
      incomingRoomId &&
      incomingRoomId === lastNhAppliedRef.current.roomId &&
      incomingUpdatedAt > 0 &&
      incomingUpdatedAt < lastNhAppliedRef.current.updatedAt
    ) {
      return;
    }
    if (s.isActive) {
      lastNhAppliedRef.current = {
        roomId: incomingRoomId || lastNhAppliedRef.current.roomId,
        updatedAt: Math.max(incomingUpdatedAt, lastNhAppliedRef.current.updatedAt)
      };
    } else if (incomingUpdatedAt === 0 || incomingUpdatedAt >= lastNhAppliedRef.current.updatedAt) {
      lastNhAppliedRef.current = { roomId: '', updatedAt: incomingUpdatedAt };
    }
    setRoomActiveOnServer(Boolean(s.isActive));
    if (!s.isActive) {
      prevStageRef.current = 'lobby';
      setHostStage('lobby');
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
    if (Array.isArray(s.teamStandings)) setTeamStandings(s.teamStandings);
    if (s.questionStats && typeof s.questionStats === 'object') setQuestionStats(s.questionStats);
    if (Array.isArray(s.missedQuestions)) setMissedQuestions(s.missedQuestions);
    if (typeof s.masteryRoundCount === 'number') setMasteryRoundCount(s.masteryRoundCount);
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
  const openRoomOnServer = async (pkg: KahootGamePackage, resetPlayers = false): Promise<boolean> => {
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
        answer: useAutoTime ? (phaseDurations.answer || 20) : customTimeSeconds
      },
      autoAdvance,
      autoPullConnected: true,
      extraStudents: mergedConnectedLabStudents,
      defaultTimeLimit: useAutoTime ? (phaseDurations.answer || 20) : customTimeSeconds,
      resetPlayers,
      questions: pkg.questions.map((q) => ({
        ...q,
        timeLimit: useAutoTime ? (q.type === 'true_false' ? 15 : 20) : customTimeSeconds
      }))
    });
    if (ok) {
      setRoomActiveOnServer(true);
      setHostStage('lobby');
    }
    return ok;
  };

  const handleCancelAndCloseRoom = async () => {
    try {
      wsConnRef.current?.send('nagahhoot:close', { branchId: sessionContext?.branchId || 'global' });
    } catch {}
    await sendHostCommand('nagahhoot:close');
    kahootAudio.stopLobbyMusic();
    setRoomActiveOnServer(false);
    setHostStage('lobby');
    setJoinedPlayers([]);
    setResponsesCount(0);
    prevStageRef.current = 'lobby';
    onShowToast('تم إلغاء وإغلاق المسابقة على جميع أجهزة الطلاب بنجاح', 'info');
  };

  const handlePullConnectedStudents = async () => {
    if (!roomActiveOnServer) {
      const ok = await openRoomOnServer(activeGame);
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
        timeLimit: useAutoTime ? (q.type === 'true_false' ? 15 : 20) : customTimeSeconds,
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

  const handleChangeGameMode = (mode: NagahHootGameMode) => {
    setGameMode(mode);
    sendHostCommand('nagahhoot:set_game_mode', { gameMode: mode, phasedModeEnabled });
  };

  const handleTogglePhasedMode = () => {
    const next = !phasedModeEnabled;
    setPhasedModeEnabled(next);
    sendHostCommand('nagahhoot:set_game_mode', { gameMode, phasedModeEnabled: next });
  };

  const handleUpdatePhaseDuration = (key: keyof NagahHootPhaseDurations, rawVal: number) => {
    const val = key === 'answer' ? Math.max(5, Math.min(180, rawVal || 15)) : Math.max(3, Math.min(60, rawVal || 15));
    const next = { ...phaseDurations, [key]: val };
    setPhaseDurations(next);
    if (key === 'answer') {
      setCustomTimeSeconds(val);
      setUseAutoTime(false);
    }
    sendHostCommand('nagahhoot:set_phase_durations', { phaseDurations: next });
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
  const sortedPlayers = [...joinedPlayers].sort((a, b) => b.score - a.score);

  const renderPlayerAvatar = (p: LivePlayer, sizeClass = 'w-11 h-11 text-2xl') => {
    const meta = getAvatarMeta(p.avatar);
    if (p.useRealPhoto && p.realPhotoUrl) {
      return (
        <div className={`relative ${sizeClass} shrink-0`}>
          <img
            src={p.realPhotoUrl}
            alt={p.nickname}
            className="w-full h-full rounded-full object-cover border-2 border-amber-400 shadow-md"
          />
          {p.hat && <span className="absolute -top-2.5 -right-1 text-base drop-shadow">{p.hat}</span>}
        </div>
      );
    }
    return (
      <div
        className={`relative ${sizeClass} rounded-full bg-gradient-to-br ${meta.bg} border-2 border-white/40 flex items-center justify-center shadow-md shrink-0`}
        title={meta.label}
      >
        <span>{p.avatar || '🚀'}</span>
        {p.hat && <span className="absolute -top-2.5 -right-1 text-base drop-shadow">{p.hat}</span>}
      </div>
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
        const target = studioRootRef.current || document.documentElement;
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

  return (
    <div
      ref={studioRootRef}
      className={`flex flex-col gap-1.5 ${
        isExpandedWorkspace && !isFullscreen
          ? 'fixed inset-x-0 bottom-0 top-14 z-30 bg-slate-950 p-2 sm:p-3 overflow-hidden'
          : isFullscreen
          ? 'h-screen w-screen bg-slate-950 p-2 sm:p-3 overflow-hidden'
          : embeddedMode
          ? 'h-full min-h-0'
          : 'h-full min-h-0 max-w-6xl mx-auto w-full'
      }`}
      dir="rtl"
    >
      {/* Ultra-Compact 2-Row Studio Header */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-xl px-2.5 py-1.5 shadow-lg text-white shrink-0 space-y-1">
        {/* Row 1: Brand + Tabs + Primary Actions */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg overflow-hidden border border-amber-400/80 shrink-0 bg-indigo-950">
              <img
                src="/assets/nagahhoot/mascot_emblem.jpg"
                alt="NagahHoot"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <h2 className="text-xs sm:text-sm font-black text-white whitespace-nowrap">نجاح هوت</h2>
              <span
                title={wsConnected ? `متصل شبكة محلية (${wsLatencyMs ?? '--'}ms)` : 'جاري الاتصال بالمعمل'}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold tabular-nums border shrink-0 whitespace-nowrap ${
                  !wsConnected
                    ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                    : (wsLatencyMs ?? 0) <= 60
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                    : (wsLatencyMs ?? 0) <= 180
                    ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                    : 'bg-rose-500/15 text-rose-300 border-rose-400/30'
                }`}
              >
                {wsConnected ? <Wifi className="w-2.5 h-2.5" /> : <WifiOff className="w-2.5 h-2.5" />}
                <span>{wsConnected ? (wsLatencyMs !== null ? `${wsLatencyMs}ms` : 'متصل') : 'إعادة ربط'}</span>
              </span>
              <span className="hidden md:inline text-[10px] text-slate-400 truncate max-w-[160px]">
                {sessionContext?.groupName || 'القاعة'} · {sessionContext?.courseName || activeGame.subject}
              </span>
              {roomActiveOnServer && (hostStage === 'read_question' || hostStage === 'read_options' || hostStage === 'question' || hostStage === 'reveal_answer') && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black tabular-nums border shrink-0 whitespace-nowrap ${
                    joinedPlayers.length > 0 && responsesCount >= joinedPlayers.length
                      ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                      : 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                  }`}
                  title="عدد الطلاب الذين أرسلوا إجابتهم على السؤال الحالي"
                >
                  أجابوا: {responsesCount}/{joinedPlayers.length}
                </span>
              )}
            </div>
          </div>

          {/* Inline Compact Tabs */}
          <div className="flex items-center gap-1 flex-wrap">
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
                  className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                    activeTab === t.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Compact Action Controls */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleCopyArenaLink}
              title="نسخ رابط الطلاب"
              className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black flex items-center gap-1 cursor-pointer"
            >
              {linkCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span className="hidden sm:inline">{linkCopied ? 'نُسخ' : 'رابط'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDraftQuestions(
                  activeGame.questions.map((q) => ({
                    ...q,
                    options: [...q.options]
                  }))
                );
                setShowPreviewModal(true);
              }}
              title="معاينة وتعديل الأسئلة"
              className="px-2 py-1 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[10px] font-black flex items-center gap-1 cursor-pointer"
            >
              <Search className="w-3 h-3" />
              <span className="hidden sm:inline">الأسئلة</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAudioMuted(!isAudioMuted)}
              title={isAudioMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
            >
              {isAudioMuted ? <VolumeX className="w-3 h-3 text-rose-400" /> : <Volume2 className="w-3 h-3 text-emerald-400" />}
            </button>

            {hostStage === 'lobby' && roomActiveOnServer && !isAudioMuted && (
              <button
                type="button"
                onClick={() => setLobbyMusicEnabled((v) => !v)}
                title={lobbyMusicEnabled ? 'إيقاف موسيقى الانتظار' : 'تشغيل موسيقى الانتظار'}
                className={`px-1.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
                  lobbyMusicEnabled
                    ? 'bg-emerald-600/30 border-emerald-400/50 text-emerald-200'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                {lobbyMusicEnabled ? '🎵 موسيقى' : '🔇 هادئ'}
              </button>
            )}

            <button
              type="button"
              onClick={handleGenerateNewPin}
              title="تغيير رمز الغرفة"
              className="px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5 text-amber-400" />
              <span className="tabular-nums font-mono text-amber-300">{gamePin}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsExpandedWorkspace((v) => !v)}
              title={isExpandedWorkspace ? 'تصغير مساحة العمل' : 'توسيع مساحة العمل (مع إبقاء شريط المنصة العلوي)'}
              className={`p-1 rounded-lg border cursor-pointer ${
                isExpandedWorkspace
                  ? 'bg-indigo-600 border-indigo-400 text-white'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
              }`}
            >
              {isExpandedWorkspace ? <Shrink className="w-3.5 h-3.5" /> : <Expand className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={handleToggleRealFullscreen}
              title={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة بالكامل'}
              className={`p-1 rounded-lg border cursor-pointer ${
                isFullscreen
                  ? 'bg-amber-500 border-amber-300 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
              }`}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>

            {roomActiveOnServer && (
              <button
                type="button"
                onClick={handleCancelAndCloseRoom}
                className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black flex items-center gap-1 cursor-pointer"
                title="إلغاء وإغلاق المسابقة عند جميع الطلاب"
              >
                <X className="w-3 h-3" />
                <span className="hidden md:inline">إنهاء</span>
              </button>
            )}

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white border border-slate-700 cursor-pointer"
                title="إغلاق نافذة نجاح هوت"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Compact Mode Chips + Assist + Phased Timing */}
        <div className="pt-1 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-1 text-[10px]">
          <div className="flex items-center gap-1 flex-wrap">
            {GAME_MODE_OPTIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                title={m.hint}
                onClick={() => handleChangeGameMode(m.id)}
                className={`px-2 py-0.5 rounded-md font-bold border cursor-pointer transition-colors ${
                  gameMode === m.id
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 flex-wrap">
            <div className="inline-flex bg-slate-950 border border-slate-800 rounded-md p-0.5 font-bold">
              <button
                type="button"
                onClick={() => handleChangeAssistLevel('training')}
                className={`px-1.5 py-0.5 rounded cursor-pointer flex items-center gap-0.5 ${
                  assistLevel === 'training' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="تدريب مفتوح: الترجمة والشرح متاحان"
              >
                <Unlock className="w-2.5 h-2.5" />
                <span>تدريب</span>
              </button>
              <button
                type="button"
                onClick={() => handleChangeAssistLevel('exam_open')}
                className={`px-1.5 py-0.5 rounded cursor-pointer flex items-center gap-0.5 ${
                  assistLevel === 'exam_open' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="زر توضيح متاح عند الحاجة"
              >
                <Languages className="w-2.5 h-2.5" />
                <span>توضيح</span>
              </button>
              <button
                type="button"
                onClick={() => handleChangeAssistLevel('exam_strict')}
                className={`px-1.5 py-0.5 rounded cursor-pointer flex items-center gap-0.5 ${
                  assistLevel === 'exam_strict' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="اختبار محظور بدون ترجمة أو توضيح"
              >
                <Lock className="w-2.5 h-2.5" />
                <span>محظور</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleToggleAutoAdvance}
              className={`px-1.5 py-0.5 rounded-md font-bold border flex items-center gap-0.5 cursor-pointer ${
                autoAdvance
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
              title={autoAdvance ? 'انتقال تلقائي' : 'انتقال يدوي'}
            >
              <FastForward className="w-2.5 h-2.5" />
              <span>{autoAdvance ? 'تلقائي' : 'يدوي'}</span>
            </button>

            <button
              type="button"
              onClick={handleTogglePhasedMode}
              className={`px-1.5 py-0.5 rounded-md font-bold border cursor-pointer ${
                phasedModeEnabled
                  ? 'bg-sky-600 text-white border-sky-400'
                  : 'bg-slate-950 text-slate-400 border-slate-800'
              }`}
              title="فصل قراءة السؤال عن الاختيارات ثم إشارة البدء"
            >
              {phasedModeEnabled ? 'مراحل' : 'مباشر'}
            </button>

            <label
              className="inline-flex items-center gap-1 bg-slate-950 border border-amber-500/40 rounded-md px-1.5 py-0.5 text-[10px] font-bold text-slate-200"
              title="وقت الإجابة الافتراضي لكل سؤال (بالثواني)"
            >
              <Clock className="w-2.5 h-2.5 text-amber-400 shrink-0" />
              <span>الوقت</span>
              <select
                value={phaseDurations.answer}
                onChange={(e) => handleUpdatePhaseDuration('answer', Number(e.target.value))}
                className="bg-transparent text-amber-300 font-mono font-black outline-none cursor-pointer tabular-nums"
              >
                {[10, 15, 20, 30, 45, 60, 90, 120].map((sec) => (
                  <option key={sec} value={sec} className="bg-slate-900 text-amber-300">
                    {sec}ث
                  </option>
                ))}
              </select>
            </label>

            {phasedModeEnabled && (
              <div className="hidden md:flex items-center gap-1 text-[10px] text-slate-300 font-bold">
                {(
                  [
                    { key: 'readQuestion', label: 'س' },
                    { key: 'readOptions', label: 'خ' },
                    { key: 'reveal', label: 'ك' }
                  ] as const
                ).map((item) => (
                  <label key={item.key} className="inline-flex items-center gap-0.5 bg-slate-950 border border-slate-800 rounded px-1 py-0.5">
                    <span>{item.label}</span>
                    <input
                      type="number"
                      min={3}
                      max={60}
                      value={phaseDurations[item.key]}
                      onChange={(e) => handleUpdatePhaseDuration(item.key, Number(e.target.value))}
                      className="w-7 bg-transparent text-amber-300 font-mono text-center outline-none tabular-nums"
                    />
                  </label>
                ))}
              </div>
            )}

            <label
              className="hidden sm:inline-flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-md px-1.5 py-0.5 text-[10px] font-bold text-slate-300"
              title="مهلة بعد إجابة جميع المتصلين قبل الإغلاق المبكر"
            >
              <span>مهلة</span>
              <select
                value={phaseDurations.allAnsweredGraceSec ?? 2}
                onChange={(e) => handleUpdatePhaseDuration('allAnsweredGraceSec' as any, Number(e.target.value))}
                className="bg-transparent text-emerald-300 font-mono font-black outline-none cursor-pointer tabular-nums"
              >
                {[0, 1, 2, 3, 5].map((sec) => (
                  <option key={sec} value={sec} className="bg-slate-900 text-emerald-300">
                    {sec}ث
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => setReduceMotion((v) => !v)}
              title="تخفيف الحركة والاحتفالات للجلسات الهادئة"
              className={`px-1.5 py-0.5 rounded-md font-bold border cursor-pointer ${
                reduceMotion
                  ? 'bg-teal-600 text-white border-teal-400'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              {reduceMotion ? 'حركة هادئة' : 'حركة'}
            </button>

            <button
              type="button"
              onClick={() => setTrainerVoiceCue((v) => !v)}
              title="إشارة صوتية ناطقة على جهاز المدرب فقط عند فتح الإجابة"
              className={`px-1.5 py-0.5 rounded-md font-bold border cursor-pointer ${
                trainerVoiceCue
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              {trainerVoiceCue ? 'نطق ✓' : 'نطق'}
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: LIVE HOST STUDIO — Side-by-Side Laptop Split (Main Stage + Slim Students Sidebar) */}
      {activeTab === 'live_host' && (
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-1.5 overflow-hidden">
          {/* LEFT/MAIN STAGE */}
          <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 overflow-hidden">
            {/* Compact Collapsible Source Chooser Drawer (Lobby only) */}
            {hostStage === 'lobby' && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden text-white shrink-0">
                <div className="px-2.5 py-1.5 bg-slate-950/70 border-b border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-black text-slate-200 truncate">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">مصدر الأسئلة (المنهج الجاهز أو كتاب PDF)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSourcePanelOpen((p) => !p)}
                    className="px-2 py-0.5 rounded-md bg-indigo-500/20 hover:bg-indigo-500/30 text-[10px] font-bold text-indigo-300 cursor-pointer shrink-0"
                  >
                    {sourcePanelOpen ? 'إخفاء' : 'تغيير المصدر'}
                  </button>
                </div>

                {sourcePanelOpen && (
                  <div className="p-2 grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[38vh] overflow-y-auto">
                    {/* Option A: Instant Curriculum Lesson Multi-Select OR Full Curriculum */}
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-1.5">
                        <h3 className="text-[11px] font-black text-white flex items-center gap-1">
                          <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                          <span>1) المنهج المعتمد</span>
                        </h3>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-0.5">الصف</label>
                          <select
                            value={selectedGradeKey}
                            onChange={(e) => {
                              setSelectedGradeKey(e.target.value as KahootCurriculumGradeKey);
                              setSelectedLessonIds([]);
                            }}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white font-bold text-[11px]"
                          >
                            {KAHOOT_GRADE_FILTER_OPTIONS.filter((o) => o.key !== 'all' && o.key !== 'general').map((opt) => (
                              <option key={opt.key} value={opt.key}>
                                {opt.label}
                              </option>
                            ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 mb-1">المسار / اللغة</label>
                        <select
                          value={selectedTrack}
                          onChange={(e) => setSelectedTrack(e.target.value as 'languages' | 'arabic')}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-bold"
                        >
                          <option value="languages">مدارس لغات (English)</option>
                          <option value="arabic">منهج عربي (-A)</option>
                        </select>
                      </div>
                    </div>

                    {/* Whole Curriculum Toggle or Specific Lessons Checkboxes */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-slate-400">نطاق الدروس</label>
                        <label className="flex items-center gap-1.5 text-xs font-black text-amber-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectWholeCurriculum}
                            onChange={(e) => setSelectWholeCurriculum(e.target.checked)}
                            className="accent-amber-400 w-4 h-4"
                          />
                          <span>المنهج / الترم كله ({lessonsForSelectedGrade.length} دروس)</span>
                        </label>
                      </div>

                      {!selectWholeCurriculum && (
                        <div className="max-h-28 overflow-y-auto bg-slate-900 border border-slate-800 rounded-xl p-2 space-y-1">
                          {lessonsForSelectedGrade.map((deck) => {
                            const lId = deck.lessonId || deck.id;
                            const checked = selectedLessonIds.includes(lId);
                            return (
                              <label
                                key={deck.id}
                                className="flex items-center justify-between gap-2 text-xs text-slate-200 hover:bg-slate-800/70 px-2 py-1 rounded-lg cursor-pointer"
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
                                <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                                  {deck.questions.length}س
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Question Count & Auto/Custom Timer */}
                    <div className="grid grid-cols-2 gap-2 text-xs items-end">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 mb-1">عدد الأسئلة</label>
                        <select
                          value={quickQuestionCount}
                          onChange={(e) => setQuickQuestionCount(Number(e.target.value))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-bold"
                        >
                          {[5, 8, 10, 12, 15, 20].map((n) => (
                            <option key={n} value={n}>
                              {n} أسئلة
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-bold text-slate-400">زمن السؤال</label>
                          <label className="flex items-center gap-1 text-[10px] text-emerald-400 font-bold cursor-pointer">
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
                          <div className="bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-2 text-emerald-300 font-bold text-center">
                            افتراضي (20ث / 15ث)
                          </div>
                        ) : (
                          <select
                            value={customTimeSeconds}
                            onChange={(e) => setCustomTimeSeconds(Number(e.target.value))}
                            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-bold"
                          >
                            {[10, 15, 20, 30, 45].map((s) => (
                              <option key={s} value={s}>
                                {s} ثانية
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleBuildAndLaunchCurriculumQuiz}
                      className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>تجهيز أسئلة المنهج وفتح الغرفة للطلاب</span>
                    </button>
                  </div>

                  {/* Option B: PDF / Book Page Range Generator (From Page X to Page Y) */}
                  <div className="bg-slate-950/80 border border-amber-500/30 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-amber-400" />
                        <span>2) من كتاب الصف PDF (تحديد الصفحات بالذكاء)</span>
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 mb-1">
                          من ملفات الجروب المرفوعة / كتب الصف
                        </label>
                        <select
                          value={selectedLocalBookId}
                          onChange={(e) => {
                            setSelectedLocalBookId(e.target.value);
                            setUploadedBookFile(null);
                          }}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-bold"
                        >
                          <option value="">
                            {localBooks.length > 0 || pushedGroupFiles.length > 0
                              ? 'اختر ملفاً مرفوعاً مسبقاً...'
                              : 'لا توجد ملفات مرفوعة حالياً'}
                          </option>
                          {pushedGroupFiles.length > 0 && (
                            <optgroup label="ملفات الجروب المرسلة للمعمل">
                              {pushedGroupFiles.map((pf) => (
                                <option key={`pushed-${pf.id}`} value={`pushed:${pf.id}`}>
                                  📎 {pf.fileName}
                                </option>
                              ))}
                            </optgroup>
                          )}
                          {localBooks.length > 0 && (
                            <optgroup label="كتب الصف المحفوظة محلياً">
                              {localBooks.map((b) => (
                                <option key={b.id} value={b.id}>
                                  📘 {b.fileName}
                                </option>
                              ))}
                            </optgroup>
                          )}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 mb-1">
                          أو رفع PDF / صورة صفحة
                        </label>
                        <label className="w-full bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-slate-200 font-bold flex items-center gap-1.5 cursor-pointer truncate">
                          <Upload className="w-3.5 h-3.5 text-amber-400 shrink-0" />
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

                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 mb-1">من صفحة</label>
                        <input
                          type="number"
                          min={1}
                          value={pageFrom}
                          onChange={(e) => setPageFrom(Math.max(1, Number(e.target.value) || 1))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-mono text-center"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 mb-1">إلى صفحة</label>
                        <input
                          type="number"
                          min={pageFrom}
                          value={pageTo}
                          onChange={(e) => setPageTo(Math.max(pageFrom, Number(e.target.value) || pageFrom))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-mono text-center"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 mb-1">عدد الأسئلة</label>
                        <select
                          value={bookQuestionCount}
                          onChange={(e) => setBookQuestionCount(Number(e.target.value))}
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2 py-2 text-white font-bold"
                        >
                          {[5, 8, 10, 12, 15].map((n) => (
                            <option key={n} value={n}>
                              {n} أسئلة
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <input
                        type="text"
                        value={bookTopicNote}
                        onChange={(e) => setBookTopicNote(e.target.value)}
                        placeholder="تركيز إضافي أو اسم الدرس (اختياري)..."
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={isGeneratingFromBook}
                      onClick={handleGenerateBookPageRangeQuiz}
                      className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {isGeneratingFromBook
                          ? `جاري قراءة ص ${pageFrom} - ${pageTo} وتوليد الأسئلة...`
                          : `استخراج ص ${pageFrom} إلى ص ${pageTo} وفتح الغرفة`}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* LIVE ARENA CARD (compact zero-scroll center stage) */}
          <div className="relative flex-1 min-h-0 overflow-y-auto border border-indigo-500/40 rounded-xl p-2 sm:p-2.5 shadow-xl text-white">
            <img
              src={hostStage === 'podium' ? '/assets/nagahhoot/podium_stage.jpg' : '/assets/nagahhoot/studio_backdrop.jpg'}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
            />
            <div className={`absolute inset-0 pointer-events-none ${
              hostStage === 'podium'
                ? 'bg-gradient-to-b from-slate-950/65 via-indigo-950/55 to-slate-950/90'
                : 'bg-gradient-to-b from-slate-950/75 via-indigo-950/70 to-slate-950/90'
            }`} />
            <div className="relative z-10 h-full flex flex-col justify-center">
            {suspiciousActivity.filter((a) => !a.reviewed).length > 0 && (
              <div className="mb-2 p-2.5 rounded-xl bg-amber-950/85 border border-amber-400/50 text-right space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-black text-amber-200">
                  <span>تنبيه نزاهة الجولة ({suspiciousActivity.filter((a) => !a.reviewed).length}) — للمدرب فقط (لم تُحذف النقاط تلقائياً)</span>
                </div>
                <div className="space-y-1 max-h-24 overflow-y-auto">
                  {suspiciousActivity.filter((a) => !a.reviewed).slice(0, 4).map((al) => (
                    <div key={al.id} className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-slate-950/80 text-[10px]">
                      <span className="text-white truncate">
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
              <div className="pointer-events-none fixed top-20 left-6 z-40 flex flex-col gap-1 items-start">
                {liveReactions.map((r) => (
                  <div
                    key={r.id}
                    className="px-2.5 py-1 rounded-full bg-slate-900/90 border border-amber-300/40 shadow-lg flex items-center gap-1.5 text-xs font-black text-white animate-bounce"
                  >
                    <span className="text-base leading-none">{r.emoji}</span>
                    <span className="truncate max-w-[140px]">{r.fromName}</span>
                  </div>
                ))}
              </div>
            )}
            {/* LOBBY STAGE (compact — students sit in the side panel!) */}
            {hostStage === 'lobby' && (
              <div className="space-y-2.5 text-center my-auto">
                <div className="bg-gradient-to-b from-indigo-950/90 to-slate-950/95 border border-indigo-700/50 rounded-xl p-3 max-w-xl mx-auto space-y-2">
                  <div className="text-[11px] font-bold text-indigo-300">
                    {activeGame.title} · {activeGame.questions.length} أسئلة جاهزة
                  </div>
                  <div className="text-sm sm:text-base font-black text-white">
                    {roomActiveOnServer ? '✅ المسابقة تُبث الآن على شاشات الطلاب!' : 'اضغط لفتح المسابقة وإرسالها فوراً لكل طلاب المعمل'}
                  </div>
                  <p className="text-[10px] text-slate-300">
                    بدون كود أو رقم سري — تظهر تلقائياً بشاشات المعمل وبوابة الطالب
                  </p>

                  <div className="flex items-center justify-center gap-1.5 flex-wrap pt-0.5">
                    {!roomActiveOnServer ? (
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await openRoomOnServer(activeGame);
                          if (ok) onShowToast('تم بث المسابقة لجميع أجهزة المعمل المتصلة الآن!', 'success');
                        }}
                        className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer shadow-lg"
                      >
                        إرسال وفتح الغرفة الآن
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleStartLiveGame}
                        className="px-5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl shadow-lg flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>بدء المسابقة الآن</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setDraftQuestions(activeGame.questions.map((q) => ({ ...q, options: [...q.options] })));
                        setShowPreviewModal(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-black cursor-pointer"
                    >
                      تعديل الأسئلة
                    </button>

                    <button
                      type="button"
                      disabled={isSavingQuiz}
                      onClick={() => handleSaveQuizPermanently(activeGame)}
                      className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-black flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      title="حفظ المسابقة بشكل دائم في مكتبة المركز لإعادة استخدامها لاحقاً"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{isSavingQuiz ? 'جاري الحفظ...' : 'حفظ دائم'}</span>
                    </button>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowSavedQuizzesMenu((prev) => !prev)}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-xs font-black flex items-center gap-1 cursor-pointer"
                      >
                        <FolderOpen className="w-3.5 h-3.5 text-sky-400" />
                        <span>المحفوظة ({savedQuizzes.length})</span>
                      </button>

                      {showSavedQuizzesMenu && (
                        <div className="absolute left-0 mt-1.5 w-72 max-h-64 overflow-y-auto rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-2 z-50 text-right space-y-1">
                          <div className="text-[10px] font-black text-slate-400 px-2 py-1 border-b border-slate-800">
                            المسابقات المحفوظة بشكل دائم
                          </div>
                          {savedQuizzes.length === 0 ? (
                            <div className="text-[11px] text-slate-400 py-4 text-center">
                              لا توجد مسابقات محفوظة بعد — اضغط «حفظ دائم» لحفظ المسابقة الحالية.
                            </div>
                          ) : (
                            savedQuizzes.map((sq) => (
                              <div
                                key={sq.id}
                                className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg hover:bg-slate-800"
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
                                  <div className="text-xs font-bold text-white truncate">{sq.title}</div>
                                  <div className="text-[10px] text-slate-400">
                                    {sq.questions?.length || 0} سؤال · {sq.grade || 'عام'}
                                  </div>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSavedQuiz(sq.id)}
                                  className="p-1 text-rose-400 hover:bg-rose-500/20 rounded cursor-pointer"
                                  title="حذف المسابقة المحفوظة"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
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
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-black text-xs rounded-xl shadow cursor-pointer"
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
                      className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl shadow-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>بدء المسابقة مباشرة</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {roomActiveOnServer && hostStage !== 'lobby' && (
              <div className="mb-2 flex items-center justify-between gap-2 flex-wrap bg-slate-950/85 border border-indigo-500/30 px-3 py-1.5 rounded-xl">
                <span className="text-[11px] font-black text-emerald-300 flex items-center gap-1.5 tabular-nums">
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  <span>بث مباشر جارٍ الآن ({joinedPlayers.length} لاعب)</span>
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {hostStage !== 'podium' && (
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await sendHostCommand('nagahhoot:finish_early');
                        if (ok) {
                          onShowToast('تم إنهاء المسابقة وحساب النتائج وإعلان الأبطال على منصة التتويج! 🏆', 'success');
                        }
                      }}
                      className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black flex items-center gap-1 cursor-pointer shadow"
                      title="إنهاء المسابقة الآن واحتساب النقاط والترتيب وعرض منصة التتويج"
                    >
                      <Trophy className="w-3 h-3" />
                      <span>إنهاء وإعلان النتيجة</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCancelAndCloseRoom}
                    className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    <span>إغلاق المسابقة</span>
                  </button>
                </div>
              </div>
            )}

            {/* GET READY STAGE */}
            {hostStage === 'get_ready' && (
              <div className="flex flex-col items-center justify-center min-h-[260px] text-center space-y-3">
                <div className="text-5xl animate-bounce">⚡</div>
                <h2 className="text-3xl font-black text-white">استعدوا للتحدي!</h2>
                <p className="text-sm text-indigo-300">السؤال الأول ينطلق الآن على جميع الأجهزة...</p>
                <button
                  type="button"
                  onClick={() => sendHostCommand('nagahhoot:next')}
                  className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-lg cursor-pointer transition-transform active:scale-95"
                >
                  بدء السؤال فوراً ⚡
                </button>
              </div>
            )}

            {/* LIVE READ QUESTION / READ OPTIONS / QUESTION STAGE */}
            {(hostStage === 'read_question' || hostStage === 'read_options' || hostStage === 'question') && currentQ && (() => {
              const isReadQ = hostStage === 'read_question';
              const isReadOpts = hostStage === 'read_options';
              const isGo = hostStage === 'question';
              const qWords = String(currentQ.question || '').split(/\s+/).filter(Boolean);
              const timerPct = Math.max(0, Math.min(100, Math.round((timerSeconds / Math.max(1, currentMaxDurationSec)) * 100)));
              return (
                <div className="space-y-2.5">
                  <div className="bg-slate-950/85 border border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-2 py-1.5 flex items-center justify-between gap-1.5 flex-wrap">
                    <div className="flex items-center gap-1 text-[10px] font-bold flex-wrap">
                      <span className="bg-indigo-600 text-white px-2 py-0.5 rounded-lg tabular-nums">
                        {currentQuestionIndex + 1}/{activeGame.questions.length}
                      </span>
                      <span className="bg-violet-500/20 text-violet-200 border border-violet-400/40 px-1.5 py-0.5 rounded-lg">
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
                        className={`px-1.5 py-0.5 rounded-lg border ${
                          isReadQ
                            ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                            : isReadOpts
                            ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                            : 'bg-emerald-500 text-slate-950 border-emerald-300'
                        }`}
                      >
                        {isReadQ ? 'قراءة' : isReadOpts ? 'خيارات' : 'مفتوح'}
                      </span>
                      {currentQ.pointsType === 'double' && (
                        <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.5 rounded-lg flex items-center gap-0.5">
                          <Star className="w-2.5 h-2.5 fill-amber-400" />
                          <span>2x</span>
                        </span>
                      )}
                      {(() => {
                        const isNoSpeed =
                          currentQ.useSpeed === false ||
                          (currentQ.useSpeed === undefined && (gameMode === 'accuracy' || gameMode === 'mastery'));
                        const isFullSpeed =
                          currentQ.useSpeed === true ||
                          (currentQ.useSpeed === undefined && gameMode === 'speed');
                        return (
                          <span
                            className={`px-1.5 py-0.5 rounded-lg border text-[10px] font-black ${
                              isNoSpeed
                                ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                                : isFullSpeed
                                ? 'bg-orange-500/20 text-orange-200 border-orange-400/40'
                                : 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40'
                            }`}
                          >
                            {isNoSpeed ? '🎯 دقة' : isFullSpeed ? '⚡ سرعة' : '⚖️ متوازن'}
                          </span>
                        );
                      })()}
                      <button
                        type="button"
                        onClick={() => setShowHostTranslation((p) => !p)}
                        className={`px-1.5 py-0.5 rounded-lg border flex items-center gap-0.5 cursor-pointer ${
                          showHostTranslation
                            ? 'bg-emerald-600 border-emerald-500 text-white'
                            : 'bg-slate-900 border-slate-700 text-slate-300'
                        }`}
                      >
                        <Languages className="w-3 h-3" />
                        <span>{showHostTranslation ? 'إخفاء' : 'ترجمة'}</span>
                      </button>

                      {/* Live Highlighter Swatches + Laser Toggle */}
                      <div className="inline-flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-lg px-1.5 py-0.5">
                        {HIGHLIGHT_SWATCHES.map((sw) => (
                          <button
                            key={sw}
                            type="button"
                            onClick={() => handlePickHighlightColor(sw)}
                            style={{ backgroundColor: sw }}
                            title="لون تظليل الكلمات"
                            className={`w-3 h-3 rounded-full cursor-pointer ${
                              answerKeyColor === sw ? 'ring-2 ring-white scale-110' : 'opacity-70'
                            }`}
                          />
                        ))}
                        {highlightedWordIndices.length > 0 && (
                          <button
                            type="button"
                            onClick={handleClearHighlights}
                            className="text-[9px] font-black text-rose-300 px-0.5 cursor-pointer"
                            title="مسح التظليل"
                          >
                            مسح
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowReviewAnswers((v) => !v)}
                        className={`px-1.5 py-0.5 rounded-lg border flex items-center gap-0.5 cursor-pointer ${
                          showReviewAnswers
                            ? 'bg-amber-500 border-amber-300 text-slate-950 font-black'
                            : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                        }`}
                        title="إظهار أو إخفاء الإجابة النموذجية ومراجعة الطلاب عن الشاشة"
                      >
                        {showReviewAnswers ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        <span>{showReviewAnswers ? 'إخفاء' : 'الإجابة'}</span>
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
                        className={`px-1.5 py-0.5 rounded-lg border flex items-center gap-0.5 cursor-pointer ${
                          laserMode
                            ? 'bg-rose-600 border-rose-300 text-white'
                            : 'bg-slate-900 border-slate-700 text-slate-300'
                        }`}
                        title="مؤشر ليزر مباشر يظهر على شاشات الطلاب"
                      >
                        <Crosshair className="w-3 h-3" />
                        <span>ليزر</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => sendHostCommand('nagahhoot:adjust_timer', { deltaSeconds: -5 })}
                        title="إنقاص 5 ثوانٍ من الوقت الحالي"
                        className="px-1.5 py-0.5 rounded-lg bg-slate-900 hover:bg-rose-600/30 border border-slate-700 text-[10px] font-black text-rose-300 cursor-pointer tabular-nums"
                      >
                        -5ث
                      </button>
                      <div className="flex items-center gap-1 bg-slate-900 px-2 py-0.5 rounded-lg border border-slate-700">
                        <Clock className="w-3 h-3 text-amber-400" />
                        <span className="text-sm font-black text-amber-300 font-mono tabular-nums">{timerSeconds}s</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => sendHostCommand('nagahhoot:adjust_timer', { deltaSeconds: 10 })}
                        title="إضافة 10 ثوانٍ للوقت الحالي"
                        className="px-1.5 py-0.5 rounded-lg bg-slate-900 hover:bg-emerald-600/30 border border-slate-700 text-[10px] font-black text-emerald-300 cursor-pointer tabular-nums"
                      >
                        +10ث
                      </button>
                      <span className="text-[10px] font-bold text-slate-300 tabular-nums mr-1">
                        <strong className="text-white">{responsesCount}</strong>/{joinedPlayers.length}
                      </span>
                    </div>
                  </div>
                  <div className="h-1 w-full bg-slate-900">
                    <div
                      style={{ width: `${timerPct}%` }}
                      className={`h-full transition-all duration-500 ${
                        isGo && timerSeconds <= 5
                          ? 'bg-rose-500'
                          : isGo
                          ? 'bg-emerald-400'
                          : 'bg-amber-400'
                      }`}
                    />
                  </div>
                  </div>

                  {/* Interactive Question Prompt (Click any word to highlight live for students) */}
                  <div
                    onMouseMove={handleLaserMove}
                    onMouseLeave={handleLaserLeave}
                    className={`relative overflow-hidden bg-gradient-to-br from-indigo-950 to-slate-950 border border-indigo-800/70 p-2.5 sm:p-3.5 rounded-xl text-center space-y-1 ${
                      laserMode ? 'cursor-crosshair ring-2 ring-rose-500/60' : ''
                    }`}
                  >
                    {hostLaserPos && laserMode && (
                      <span
                        style={{ left: `${hostLaserPos.x}%`, top: `${hostLaserPos.y}%` }}
                        className="pointer-events-none absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500 shadow-[0_0_16px_5px_rgba(244,63,94,0.85)] ring-2 ring-white z-20"
                      />
                    )}
                    <h3
                      className="text-sm sm:text-lg font-black text-white leading-snug flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5"
                      dir="auto"
                    >
                      {qWords.map((word, wIdx) => {
                        const isHl = highlightedWordIndices.includes(wIdx);
                        return (
                          <button
                            key={wIdx}
                            type="button"
                            onClick={() => handleToggleWordHighlight(wIdx)}
                            title="اضغط لتظليل الكلمة للطلاب"
                            style={isHl ? { backgroundColor: `${answerKeyColor}55`, boxShadow: `0 0 0 2px ${answerKeyColor}aa` } : undefined}
                            className={`px-1 rounded-lg transition-colors cursor-pointer ${
                              isHl ? '' : 'hover:bg-white/10'
                            }`}
                          >
                            {word}
                          </button>
                        );
                      })}
                    </h3>
                    {/* Trainer-only Hover Hint Pill (never sent to students in exam mode) */}
                    {(currentQ.hintAr || currentQ.explanationAr || currentQ.explanation || currentQ.sourceLabel) && (
                      <div className="group/hint relative inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-slate-900/90 border border-amber-400/40 text-[10px] font-bold text-amber-200 cursor-help">
                        <Info className="w-3 h-3 text-amber-300" />
                        <span>بطاقة مساعدة للمدرب (مرّر الماوس)</span>
                        <div className="pointer-events-none opacity-0 group-hover/hint:opacity-100 transition-opacity duration-150 absolute top-full mt-1.5 right-1/2 translate-x-1/2 w-72 sm:w-96 z-30 bg-slate-950 border border-amber-400/60 rounded-xl p-2.5 text-right shadow-2xl space-y-1">
                          {currentQ.sourceLabel && (
                            <div className="text-[10px] font-bold text-sky-300">المصدر: {currentQ.sourceLabel}</div>
                          )}
                          {currentQ.questionAr && currentQ.questionAr !== currentQ.question && (
                            <div className="text-[11px] font-bold text-emerald-200">الترجمة: {currentQ.questionAr}</div>
                          )}
                          {currentQ.hintAr && (
                            <div className="text-[11px] font-bold text-amber-200">تلميح: {currentQ.hintAr}</div>
                          )}
                          {(currentQ.explanationAr || currentQ.explanation) && (
                            <div className="text-[11px] text-slate-200">التوضيح: {currentQ.explanationAr || currentQ.explanation}</div>
                          )}
                        </div>
                      </div>
                    )}
                    {showHostTranslation && (currentQ.questionAr || currentQ.questionEn || currentQ.explanation) && (
                      <div className="mt-2 pt-2 border-t border-indigo-800/50 text-xs sm:text-sm text-emerald-200 space-y-0.5">
                        {currentQ.questionAr && currentQ.questionAr !== currentQ.question && (
                          <div>{currentQ.questionAr}</div>
                        )}
                        {currentQ.questionEn && currentQ.questionEn !== currentQ.question && (
                          <div dir="ltr">{currentQ.questionEn}</div>
                        )}
                        {(currentQ.explanationAr || currentQ.explanation) && (
                          <div className="text-xs text-amber-200">
                            💡 التوضيح: {currentQ.explanationAr || currentQ.explanation}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Options/Type preview hidden during read_question, locked preview during read_options, live during question */}
                  {isReadQ ? (
                    <div className="bg-sky-950/50 border border-sky-400/30 rounded-2xl p-3.5 text-center text-xs font-bold text-sky-200">
                      مرحلة قراءة السؤال — عناصر الإجابة مخفية مؤقتاً عند الطلاب حتى ينتقل السؤال للمرحلة التالية.
                    </div>
                  ) : currentQ.type === 'fill_blank' || currentQ.type === 'short_answer' ? (
                    <div className={`bg-slate-950/80 border border-indigo-500/40 rounded-2xl p-4 text-center space-y-2 ${isReadOpts ? 'opacity-75' : ''}`}>
                      <div className="text-xs font-bold text-indigo-300">
                        {isReadOpts ? 'يكتب الطالب إجابته في المرحلة التالية 🔒' : 'يكتب الطلاب إجاباتهم النصية الآن — تصحيح مرن ذكي للهمزات والأرقام'}
                      </div>
                      {showReviewAnswers ? (
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-slate-900 border border-emerald-500/50 text-xs font-bold text-emerald-300">
                          <span>الإجابة المقبولة:</span>
                          <span dir="auto" className="text-white">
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
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-amber-200 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>الإجابة مخفية لمنع الغش — اضغط للإظهار</span>
                        </button>
                      )}
                    </div>
                  ) : currentQ.type === 'matching' && Array.isArray(currentQ.pairs) && currentQ.pairs.length > 0 ? (
                    <div className={`space-y-2 ${isReadOpts ? 'opacity-75' : ''}`}>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {currentQ.pairs.map((pair, pIdx) => (
                          <div
                            key={pIdx}
                            className="bg-slate-950/85 border border-cyan-500/40 px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-xs font-black"
                          >
                            <span className="text-white" dir="auto">{pair.left}</span>
                            <span className="text-cyan-400 shrink-0">↔</span>
                            <span className="text-amber-300" dir="auto">{showReviewAnswers && !isReadOpts ? pair.right : '•••'}</span>
                          </div>
                        ))}
                      </div>
                      {!showReviewAnswers && (
                        <div className="text-center text-[11px] text-slate-300">
                          المطابقات الصحيحة مخفية لمنع الغش — استخدم زر «إظهار الإجابة» أعلاه عند المراجعة.
                        </div>
                      )}
                    </div>
                  ) : currentQ.type === 'word_bank' ? (
                    <div className={`bg-slate-950/85 border border-teal-500/40 rounded-2xl p-3.5 text-center space-y-2 ${isReadOpts ? 'opacity-75' : ''}`}>
                      <div className="text-xs font-bold text-teal-200">
                        {isReadOpts ? 'سيسحب الطلاب الكلمات للفراغات في المرحلة التالية 🔒' : 'بنك الكلمات — يسحب الطلاب الكلمات المناسبة الآن'}
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        {(currentQ.wordBankWords || currentQ.wordBankAnswers || []).map((w, wIdx) => (
                          <span key={wIdx} className="px-2.5 py-1 rounded-lg bg-slate-900 border border-teal-500/40 text-xs font-bold text-white" dir="auto">
                            {w}
                          </span>
                        ))}
                      </div>
                      {showReviewAnswers && Array.isArray(currentQ.wordBankAnswers) && currentQ.wordBankAnswers.length > 0 && (
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-xs font-bold text-emerald-200">
                          <span>الترتيب الصحيح للفراغات:</span>
                          <span className="text-white">{currentQ.wordBankAnswers.join(' ← ')}</span>
                        </div>
                      )}
                    </div>
                  ) : (currentQ.type === 'ordering' || currentQ.type === 'puzzle') && Array.isArray(currentQ.orderItems) && currentQ.orderItems.length > 0 ? (
                    <div className={`space-y-2 ${isReadOpts ? 'opacity-75' : ''}`}>
                      {showReviewAnswers ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {currentQ.orderItems.map((step, sIdx) => (
                            <div
                              key={sIdx}
                              className="bg-slate-950/85 border border-fuchsia-500/40 p-2.5 rounded-xl flex items-center gap-2 text-xs font-black"
                            >
                              <span className="w-6 h-6 rounded-lg bg-fuchsia-600 text-white flex items-center justify-center shrink-0 tabular-nums">
                                {sIdx + 1}
                              </span>
                              <span className="text-white" dir="auto">{step}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="bg-slate-950/80 border border-fuchsia-500/35 rounded-2xl p-4 text-center space-y-1.5">
                          <div className="text-xs font-bold text-fuchsia-200">
                            {currentQ.type === 'puzzle' ? 'الطلاب يحلون لغز التسلسل الآن على أجهزتهم' : 'الطلاب يرتبون العناصر الآن على أجهزتهم'}
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowReviewAnswers(true)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-amber-200 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>الترتيب الصحيح مخفي لمنع الغش — اضغط للإظهار</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className={`grid grid-cols-1 sm:grid-cols-2 gap-2 ${isReadOpts ? 'opacity-75' : ''}`}>
                      {currentQ.options.map((option, optIdx) => {
                        const color = kahootColors[optIdx % 4];
                        const isCorrectHighlight = showReviewAnswers && optIdx === currentQ.correctIndex;
                        return (
                          <div
                            key={optIdx}
                            className={`${color.bg} ${color.text} p-2 sm:p-2.5 rounded-xl shadow-md border-x border-t border-b-[4px] border-b-black/35 flex items-center justify-between gap-2 ${
                              isCorrectHighlight ? 'ring-3 ring-amber-200 border-amber-200' : 'border-white/25'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-7 h-7 rounded-lg bg-black/20 flex items-center justify-center text-sm font-black shrink-0">
                                {isReadOpts ? <Lock className="w-3.5 h-3.5" /> : isCorrectHighlight ? '✓' : color.shape}
                              </span>
                              <div className="text-right min-w-0">
                                <div className="text-xs sm:text-sm font-black leading-snug break-words" dir="auto">{option}</div>
                                {showHostTranslation && currentQ.optionsAr?.[optIdx] && currentQ.optionsAr[optIdx] !== option && (
                                  <div className="text-[10px] opacity-90">{currentQ.optionsAr[optIdx]}</div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <button
                      type="button"
                      disabled={currentQuestionIndex <= 0}
                      onClick={() => sendHostCommand('nagahhoot:prev')}
                      className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-black text-xs rounded-xl flex items-center gap-1 cursor-pointer disabled:cursor-default"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>السؤال السابق</span>
                    </button>
                    {isReadQ || isReadOpts ? (
                      <button
                        type="button"
                        onClick={() => sendHostCommand('nagahhoot:next')}
                        className={`px-6 py-2.5 font-black text-xs rounded-xl flex items-center gap-1.5 cursor-pointer ${
                          isReadQ
                            ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        }`}
                      >
                        <FastForward className="w-4 h-4" />
                        <span>{isReadQ ? 'عرض الاختيارات' : 'فتح الإجابة'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => sendHostCommand('nagahhoot:reveal')}
                        className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>كشف الإجابة</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* ANSWER REVEAL STAGE */}
            {hostStage === 'reveal_answer' && currentQ && (() => {
              const isTextType = currentQ.type === 'fill_blank' || currentQ.type === 'short_answer';
              const isWordBankType = currentQ.type === 'word_bank' && Array.isArray(currentQ.wordBankAnswers) && currentQ.wordBankAnswers.length > 0;
              const isMatchingType = currentQ.type === 'matching' && Array.isArray(currentQ.pairs) && currentQ.pairs.length > 0;
              const isOrderingType = (currentQ.type === 'ordering' || currentQ.type === 'puzzle') && Array.isArray(currentQ.orderItems) && currentQ.orderItems.length > 0;
              const isPollType = currentQ.type === 'poll';
              const isNonMcq = isTextType || isWordBankType || isMatchingType || isOrderingType;
              return (
              <div className="space-y-3 text-center">
                <div className="bg-slate-950 border border-emerald-700/60 p-3.5 rounded-2xl space-y-2">
                  {/* Question context during reveal */}
                  <div className="text-xs sm:text-sm font-black text-slate-200 leading-snug" dir="auto">
                    {currentQ.question}
                  </div>
                  {currentQ.questionAr && currentQ.questionAr !== currentQ.question && (
                    <div className="text-[11px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 rounded-lg inline-block" dir="rtl">
                      {currentQ.questionAr}
                    </div>
                  )}

                  <div className="pt-1 border-t border-slate-800/80">
                    <div className="text-[11px] font-bold text-emerald-400 mb-0.5">
                      {isPollType ? '📊 نتائج استطلاع الرأي' : '✅ الإجابة الصحيحة'}
                    </div>
                    {isPollType ? (
                      <div className="text-xs font-bold text-sky-200">استطلاع تفاعلي بدون إجابة خاطئة — تم رصد جميع الآراء بالأسفل</div>
                    ) : isTextType ? (
                      <h3 className="text-lg sm:text-xl font-black text-white" dir="auto">
                        {(currentQ.acceptedAnswers && currentQ.acceptedAnswers.length > 0
                          ? currentQ.acceptedAnswers
                          : [currentQ.options?.[currentQ.correctIndex] || '']
                        ).filter(Boolean).join(' / ') || '—'}
                      </h3>
                    ) : isWordBankType ? (
                      <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-3xl mx-auto">
                        {currentQ.wordBankAnswers!.map((w, wIdx) => (
                          <span key={wIdx} className="bg-teal-950/70 border border-teal-400/50 rounded-lg px-2.5 py-1 text-xs font-black text-white flex items-center gap-1">
                            <span className="text-teal-300 tabular-nums">({wIdx + 1})</span>
                            <span dir="auto">{w}</span>
                          </span>
                        ))}
                      </div>
                    ) : isMatchingType ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-w-2xl mx-auto text-right">
                        {currentQ.pairs!.map((pair, pIdx) => (
                          <div key={pIdx} className="bg-emerald-950/50 border border-emerald-500/40 rounded-lg px-2.5 py-1.5 text-xs font-bold flex items-center justify-between gap-2">
                            <span className="text-white" dir="auto">{pair.left}</span>
                            <span className="text-emerald-400">↔</span>
                            <span className="text-amber-300" dir="auto">{pair.right}</span>
                          </div>
                        ))}
                      </div>
                    ) : isOrderingType ? (
                      <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-3xl mx-auto">
                        {currentQ.orderItems!.map((step, sIdx) => (
                          <span key={sIdx} className="bg-emerald-950/60 border border-emerald-500/40 rounded-lg px-2.5 py-1 text-xs font-black text-white flex items-center gap-1">
                            <span className="text-emerald-400 tabular-nums">{sIdx + 1}.</span>
                            <span dir="auto">{step}</span>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        <h3 className="text-lg sm:text-xl font-black text-white" dir="auto">
                          {currentQ.options[currentQ.correctIndex]}
                        </h3>
                        {currentQ.optionsAr?.[currentQ.correctIndex] &&
                          currentQ.optionsAr[currentQ.correctIndex] !== currentQ.options[currentQ.correctIndex] && (
                            <p className="text-xs font-bold text-emerald-300" dir="rtl">
                              {currentQ.optionsAr[currentQ.correctIndex]}
                            </p>
                          )}
                      </div>
                    )}
                  </div>
                  {(currentQ.explanationAr || currentQ.explanation) && (
                    <p className="text-xs font-bold text-slate-100 bg-slate-900 px-3 py-2 rounded-xl max-w-2xl mx-auto border border-emerald-500/30" dir="rtl">
                      💡 الشرح: {currentQ.explanationAr || currentQ.explanation}
                    </p>
                  )}
                </div>

                <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-2xl space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap px-1">
                    <span className="text-[11px] font-bold text-slate-300">إحصائية إجابات الطلاب</span>
                    <button
                      type="button"
                      onClick={() => setShowReviewAnswers((v) => !v)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors ${
                        showReviewAnswers
                          ? 'bg-amber-500 border-amber-300 text-slate-950'
                          : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      {showReviewAnswers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{showReviewAnswers ? 'إخفاء اختيارات الطلاب' : 'إظهار اختيارات الطلاب للمراجعة'}</span>
                    </button>
                  </div>
                  {isNonMcq ? (
                    <div className="grid grid-cols-2 gap-6 items-end h-28 pt-1 max-w-md mx-auto">
                      {[
                        { label: 'إجابة صحيحة ✓', count: answerBreakdown[0] || 0, bg: 'bg-emerald-500', isCorrect: true },
                        { label: 'تحتاج مراجعة ✕', count: answerBreakdown[1] || 0, bg: 'bg-rose-500', isCorrect: false }
                      ].map((bar, bIdx) => {
                        const pct = responsesCount > 0 ? Math.round((bar.count / responsesCount) * 100) : 8;
                        return (
                          <div key={bIdx} className="flex flex-col items-center gap-1 h-full justify-end">
                            <div className="text-xs font-black text-white tabular-nums">{bar.count}</div>
                            <div
                              style={{ height: `${Math.max(14, pct)}%` }}
                              className={`w-full rounded-t-xl ${bar.bg} relative flex items-center justify-center transition-all duration-500`}
                            >
                              {bar.isCorrect && <CheckCircle2 className="w-5 h-5 text-white drop-shadow" />}
                            </div>
                            <div className="text-xs font-black text-slate-300">{bar.label}</div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className={`grid ${currentQ.options.length === 2 ? 'grid-cols-1 sm:grid-cols-2 max-w-2xl mx-auto' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'} gap-2.5 text-right`}>
                      {currentQ.options.map((optText, idx) => {
                        const color = kahootColors[idx % 4];
                        const isCorrect = idx === currentQ.correctIndex;
                        const count = answerBreakdown[idx] || 0;
                        const pct = responsesCount > 0 ? Math.round((count / responsesCount) * 100) : 0;
                        const optAr = currentQ.optionsAr?.[idx];
                        const pickers = sortedPlayers.filter((p) => p.lastAnswerIndex === idx);
                        return (
                          <div
                            key={idx}
                            className={`rounded-xl p-2.5 border-2 flex flex-col justify-between gap-1.5 transition-all ${
                              isCorrect
                                ? 'bg-emerald-950/60 border-emerald-400 shadow-lg shadow-emerald-500/15'
                                : 'bg-slate-900/90 border-slate-800'
                            }`}
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black ${color.bg} ${color.text}`}>
                                  <span>{color.shape}</span>
                                  <span>{isCorrect ? '✓ الصحيح' : color.name}</span>
                                </span>
                                <span className="text-xs font-black text-white tabular-nums">
                                  {count} ({pct}%)
                                </span>
                              </div>
                              <div className="text-xs sm:text-sm font-black text-white leading-snug break-words" dir="auto">
                                {optText}
                              </div>
                              {optAr && optAr !== optText && (
                                <div className="text-[11px] font-bold text-amber-300 leading-snug" dir="rtl">
                                  {optAr}
                                </div>
                              )}
                            </div>

                            <div className="space-y-1">
                              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  style={{ width: `${Math.max(count > 0 ? 12 : 0, pct)}%` }}
                                  className={`h-full rounded-full transition-all duration-500 ${isCorrect ? 'bg-emerald-400' : color.bg.split(' ')[0]}`}
                                />
                              </div>
                              {showReviewAnswers && pickers.length > 0 && (
                                <div className="flex flex-wrap gap-1 pt-0.5">
                                  {pickers.slice(0, 6).map((pl) => (
                                    <span
                                      key={pl.id}
                                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                                        isCorrect ? 'bg-emerald-500/20 text-emerald-200' : 'bg-slate-800 text-slate-300'
                                      }`}
                                    >
                                      {pl.avatar} {pl.nickname}
                                    </span>
                                  ))}
                                  {pickers.length > 6 && (
                                    <span className="text-[10px] font-bold text-slate-400">+{pickers.length - 6}</span>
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

                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => sendHostCommand('nagahhoot:reopen_current')}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-amber-200 border border-amber-500/40 font-black text-xs rounded-2xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>إعادة فتح السؤال</span>
                  </button>
                  {currentQuestionIndex > 0 && (
                    <button
                      type="button"
                      onClick={() => sendHostCommand('nagahhoot:prev')}
                      className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-black text-xs rounded-2xl cursor-pointer"
                    >
                      السؤال السابق
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => sendHostCommand('nagahhoot:next')}
                    className="px-7 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs sm:text-sm rounded-2xl cursor-pointer"
                  >
                    {currentQuestionIndex >= activeGame.questions.length - 1
                      ? 'منصة التتويج النهائية 🏆'
                      : 'عرض لوحة المتصدرين'}
                  </button>
                </div>
              </div>
              );
            })()}

            {/* LEADERBOARD INTERMISSION STAGE */}
            {hostStage === 'leaderboard' && (
              <div className="space-y-5">
                <div className="text-center">
                  <h3 className="text-2xl font-black text-white flex items-center justify-center gap-2">
                    <Trophy className="w-6 h-6 text-amber-400" />
                    <span>ترتيب المتصدرين</span>
                  </h3>
                </div>

                <div className="space-y-2.5 max-w-xl mx-auto">
                  {sortedPlayers.slice(0, 8).map((player, rank) => (
                    <div
                      key={player.id}
                      className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                        rank === 0
                          ? 'bg-amber-500/15 border-amber-500/60'
                          : 'bg-slate-950/70 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center tabular-nums ${
                            rank === 0 ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'
                          }`}
                        >
                          #{rank + 1}
                        </span>
                        {renderPlayerAvatar(player, 'w-10 h-10 text-xl')}
                        <div>
                          <div className="text-sm font-black text-white flex items-center gap-1.5">
                            <span>{player.nickname}</span>
                            {typeof player.rankDelta === 'number' && player.rankDelta !== 0 && (
                              <span
                                className={`text-[10px] font-black px-1.5 py-0.5 rounded tabular-nums ${
                                  player.rankDelta > 0
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-rose-500/20 text-rose-300'
                                }`}
                              >
                                {player.rankDelta > 0 ? `▲+${player.rankDelta}` : `▼${Math.abs(player.rankDelta)}`}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] font-bold tabular-nums">
                            {typeof player.accuracyPct === 'number' && player.answeredCount > 0 && (
                              <span className="text-emerald-300">دقة {player.accuracyPct}%</span>
                            )}
                            {player.streak > 1 && (
                              <span className="text-amber-300 flex items-center gap-0.5">
                                <Flame className="w-3 h-3" />
                                <span>x{player.streak}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-lg font-black text-amber-300 font-mono tabular-nums">
                        {player.score}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => sendHostCommand('nagahhoot:prev')}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-black text-xs rounded-2xl cursor-pointer"
                  >
                    العودة للسؤال
                  </button>
                  <button
                    type="button"
                    onClick={() => sendHostCommand('nagahhoot:next')}
                    className="px-8 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm rounded-2xl cursor-pointer"
                  >
                    {currentQuestionIndex < activeGame.questions.length - 1
                      ? 'السؤال التالي'
                      : 'منصة التتويج النهائية 🏆'}
                  </button>
                </div>
              </div>
            )}

            {/* DRAMATIC 3-STEP PODIUM + CENTER GROUP CUP RANK */}
            {hostStage === 'podium' && (
              <div className="relative space-y-6 text-center">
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
                      className="absolute top-0 w-2.5 h-4 rounded-xs opacity-90 animate-bounce"
                    />
                  ))}
                </div>
                <div className="relative z-10 space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-[10px] font-black text-amber-200">
                    {endedEarly
                      ? `إنهاء مبكر بواسطة المدرب · احتُسب ${questionsPlayed || activeGame.questions.length} من ${activeGame.questions.length} سؤالاً`
                      : 'ختام المسابقة الحية'}
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-white">منصة تتويج الأبطال 🏆</h3>
                </div>

                <div className="flex items-end justify-center gap-3 pt-2 pb-1 max-w-md mx-auto">
                  {/* #2 Silver */}
                  {sortedPlayers[1] && (
                    <div className="flex flex-col items-center gap-1 flex-1">
                      {renderPlayerAvatar(sortedPlayers[1], 'w-10 h-10 text-lg')}
                      <div className="text-[11px] font-black text-white truncate max-w-full">
                        {sortedPlayers[1].nickname}
                      </div>
                      <div className="text-[10px] text-amber-300 font-mono font-bold tabular-nums">
                        {sortedPlayers[1].score}
                      </div>
                      <div className="w-full bg-slate-700 border border-slate-500 h-16 rounded-t-xl flex flex-col items-center justify-center font-black text-lg text-white shadow-lg">
                        <span>2 🥈</span>
                      </div>
                    </div>
                  )}

                  {/* #1 Gold */}
                  {sortedPlayers[0] && (
                    <div className="flex flex-col items-center gap-1 flex-1 -mt-3">
                      <Crown className="w-5 h-5 text-amber-400 animate-bounce" />
                      {renderPlayerAvatar(sortedPlayers[0], 'w-12 h-12 text-2xl')}
                      <div className="text-xs font-black text-amber-300 truncate max-w-full">
                        {sortedPlayers[0].nickname}
                      </div>
                      <div className="text-[11px] text-amber-400 font-mono font-bold tabular-nums">
                        {sortedPlayers[0].score}
                      </div>
                      <div className="w-full bg-gradient-to-b from-amber-400 to-amber-600 border border-amber-300 h-24 rounded-t-xl flex flex-col items-center justify-center font-black text-2xl text-slate-950 shadow-xl">
                        <span>1 🥇</span>
                      </div>
                    </div>
                  )}

                  {/* #3 Bronze */}
                  {sortedPlayers[2] && (
                    <div className="flex flex-col items-center gap-1 flex-1">
                      {renderPlayerAvatar(sortedPlayers[2], 'w-9 h-9 text-base')}
                      <div className="text-[11px] font-black text-amber-100 truncate max-w-full">
                        {sortedPlayers[2].nickname}
                      </div>
                      <div className="text-[10px] text-amber-300 font-mono font-bold tabular-nums">
                        {sortedPlayers[2].score}
                      </div>
                      <div className="w-full bg-amber-900/90 border border-amber-700 h-12 rounded-t-xl flex flex-col items-center justify-center font-black text-base text-amber-100 shadow-lg">
                        <span>3 🥉</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Full Class Standings #4+ */}
                {sortedPlayers.length > 3 && (
                  <div className="bg-slate-950/85 border border-slate-800 rounded-2xl p-2.5 max-w-2xl mx-auto text-right max-h-40 overflow-y-auto space-y-1">
                    <div className="text-[11px] font-black text-slate-300 px-1 pb-0.5">
                      الترتيب الكامل لبقية المشاركين ({sortedPlayers.length - 3})
                    </div>
                    {sortedPlayers.slice(3).map((p, idx) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/80 text-xs font-bold"
                      >
                        <span className="text-slate-100 truncate tabular-nums">
                          #{idx + 4} · {p.avatar} {p.nickname}
                        </span>
                        <span className="flex items-center gap-2 font-mono text-[11px] shrink-0 tabular-nums">
                          {typeof p.accuracyPct === 'number' && <span className="text-emerald-300">{p.accuracyPct}%</span>}
                          <span className="text-amber-300">{p.score} نقطة</span>
                          {typeof p.starsEarned === 'number' && <span className="text-amber-200">★{p.starsEarned}</span>}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Team Standings when Teams mode is active */}
                {gameMode === 'teams' && teamStandings.length > 0 && (
                  <div className="bg-slate-950 border border-sky-500/40 rounded-2xl p-4 max-w-2xl mx-auto text-right space-y-2">
                    <div className="text-xs font-black text-sky-300">ترتيب الفرق في هذه الجولة</div>
                    {teamStandings.slice(0, 5).map((t, idx) => (
                      <div key={t.teamName} className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-slate-900/80 text-xs font-bold">
                        <span className="text-white">#{idx + 1} · {t.teamName} ({t.playersCount})</span>
                        <span className="font-mono text-amber-300 tabular-nums">{t.totalScore} نقطة</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Center-Wide Inter-Group Cup Rank Summary */}
                {activeGroupCupRank && (
                  <div className="bg-slate-950 border border-amber-500/40 rounded-2xl p-4 max-w-2xl mx-auto text-right space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Medal className="w-5 h-5 text-amber-400" />
                        <span className="text-sm font-black text-white">
                          ترتيب {activeGroupCupRank.groupName} في كأس المركز:
                        </span>
                      </div>
                      <span className="text-sm font-black text-amber-400 tabular-nums">
                        المركز #{activeGroupCupRank.rank} من {activeGroupCupRank.totalCenterGroups} مجموعة 🏆
                      </span>
                    </div>

                    {cupStandings.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-slate-800">
                        {cupStandings.slice(0, 5).map((gRow) => (
                          <div
                            key={gRow.groupId}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs ${
                              gRow.groupId === activeGroupCupRank.groupId
                                ? 'bg-amber-500/20 border border-amber-500/50 text-white font-black'
                                : 'bg-slate-900/70 text-slate-300 font-bold'
                            }`}
                          >
                            <span className="truncate">
                              #{gRow.rank} · {gRow.groupName} · {gRow.courseName}
                            </span>
                            <span className="font-mono tabular-nums text-amber-300 shrink-0">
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

          {/* SLIM SIDEBAR: Live Students & Connected Lab Roster (Side-by-side on Laptop/Desktop!) */}
          <aside className="w-full lg:w-56 xl:w-64 shrink-0 bg-slate-900/95 border border-slate-800 rounded-xl p-2 flex flex-col gap-1.5 max-h-40 lg:max-h-full overflow-hidden text-white">
            <div className="flex items-center justify-between gap-1 pb-1.5 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-1.5 text-[11px] font-black text-slate-200">
                <Users className="w-3.5 h-3.5 text-indigo-400" />
                <span>الطلاب ({joinedPlayers.length})</span>
              </div>
              <div className="flex items-center gap-1">
                {mergedConnectedLabStudents.length > 0 && (
                  <button
                    type="button"
                    onClick={handlePullConnectedStudents}
                    title={`ضم جميع المتصلين في المعمل (${mergedConnectedLabStudents.length})`}
                    className="px-1.5 py-0.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black cursor-pointer"
                  >
                    + الكل ({mergedConnectedLabStudents.length})
                  </button>
                )}
                {hostStage === 'lobby' && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!roomActiveOnServer) {
                        const ok = await openRoomOnServer(activeGame);
                        if (!ok) return;
                      }
                      await sendHostCommand('nagahhoot:add_demo_bots');
                    }}
                    title="إضافة شخصيات تجريبية"
                    className="p-1 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded-md cursor-pointer"
                  >
                    <Bot className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Joined Players Scroll List */}
            <div className="flex-1 min-h-0 overflow-y-auto space-y-1 pr-0.5">
              {joinedPlayers.length === 0 ? (
                <div className="py-3 text-center text-[10px] text-slate-400 space-y-1">
                  <div className="text-xl">🦁 🚀 🐼</div>
                  <p>بانتظار دخول الطلاب...</p>
                </div>
              ) : (
                sortedPlayers.map((player, rIdx) => (
                  <div
                    key={player.id}
                    className={`px-1.5 py-1 rounded-lg border flex items-center justify-between gap-1.5 ${
                      rIdx === 0 && player.score > 0
                        ? 'bg-amber-500/15 border-amber-500/50'
                        : 'bg-slate-950/80 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {renderPlayerAvatar(player, 'w-6 h-6 text-xs')}
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-white truncate">{player.nickname}</div>
                        <div className="text-[9px] text-slate-400 truncate font-mono">
                          {player.traineeCode || (player.isBot ? 'تجريبي' : 'طالب')}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {!player.isBot && (() => {
                        const codeUpper = String(player.traineeCode || player.id || '').toUpperCase();
                        const matchedNet = mergedConnectedLabStudents.find((c) => c.studentCode === codeUpper);
                        const lat = typeof player.latencyMs === 'number' ? player.latencyMs : matchedNet?.latencyMs;
                        const online = typeof player.wsOnline === 'boolean' ? player.wsOnline : Boolean(matchedNet?.wsOnline);
                        if (typeof lat === 'number') {
                          const speedTone =
                            lat <= 60
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              : lat <= 180
                              ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                              : 'bg-rose-500/15 text-rose-300 border-rose-500/30';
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
                            <span className="px-1 py-0.5 rounded border bg-emerald-500/15 text-emerald-300 border-emerald-500/30 text-[9px] font-bold">
                              سريع
                            </span>
                          );
                        }
                        return null;
                      })()}
                      {player.score > 0 && (
                        <span className="text-[10px] font-mono font-black text-amber-300 tabular-nums">
                          {player.score}
                        </span>
                      )}
                      {hostStage === 'question' && (
                        <span
                          className={`w-2 h-2 rounded-full ${
                            (player as any).answeredCurrent ? 'bg-emerald-400' : 'bg-slate-700'
                          }`}
                          title={(player as any).answeredCurrent ? 'أجاب بسرية' : 'يفكر...'}
                        />
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Online in Lab waiting strip */}
            {hostStage === 'lobby' && mergedConnectedLabStudents.length > 0 && (
              <div className="pt-1.5 border-t border-slate-800 shrink-0 space-y-1">
                <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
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
                            ? 'bg-emerald-600/25 border-emerald-500/60 text-emerald-100'
                            : 'bg-slate-950 border-slate-700 text-slate-300'
                        }`}
                      >
                        <span className="truncate">{alreadyIn ? '✓ ' : ''}{st.studentName}</span>
                        {typeof st.latencyMs === 'number' && (
                          <span
                            className={`font-mono tabular-nums ${
                              st.latencyMs <= 60 ? 'text-emerald-300' : st.latencyMs <= 180 ? 'text-amber-300' : 'text-rose-300'
                            }`}
                          >
                            {st.latencyMs}ms
                          </span>
                        )}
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
          <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={libGradeFilter}
                onChange={(e) => setLibGradeFilter(e.target.value as 'all' | KahootCurriculumGradeKey)}
                className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
              >
                {KAHOOT_GRADE_FILTER_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <div className="inline-flex bg-slate-950 border border-slate-800 rounded-xl p-1">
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
                      libKindFilter === m.k ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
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
                className="w-full bg-slate-950 border border-slate-700 rounded-xl pr-8 pl-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLibraryDecks.map((item) => (
              <div
                key={item.id}
                className="bg-slate-900 border border-slate-800 hover:border-indigo-500/70 p-4 rounded-2xl flex flex-col justify-between gap-3 text-white"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-amber-300 font-bold mb-1">
                    <span>{item.grade}</span>
                    <span className="tabular-nums">{item.questions.length} أسئلة</span>
                  </div>
                  <h4 className="text-sm font-black text-white">{item.title}</h4>
                  <p className="text-[11px] text-slate-400 mt-1">{item.description}</p>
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
        <div className="flex-1 min-h-0 overflow-y-auto w-full">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 max-w-2xl mx-auto space-y-4 text-white">
          <div className="flex items-center justify-between text-xs font-bold border-b border-slate-800 pb-3">
            <span className="tabular-nums">
              سؤال {soloCurrentIndex + 1} من {activeGame.questions.length}
            </span>
            <span className="text-amber-300 font-mono tabular-nums">النقاط: {soloScore}</span>
          </div>

          {activeGame.questions[soloCurrentIndex] && (
            <div className="space-y-4">
              <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl text-center">
                <h3 className="text-lg font-black" dir="auto">
                  {activeGame.questions[soloCurrentIndex].question}
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {activeGame.questions[soloCurrentIndex].options.map((opt, oIdx) => {
                  const color = kahootColors[oIdx % 4];
                  const isCorrect = oIdx === activeGame.questions[soloCurrentIndex].correctIndex;
                  const isSelected = soloSelectedOption === oIdx;
                  let style = `${color.bg} ${color.text}`;
                  if (soloShowAnswer) {
                    if (isCorrect) style = 'bg-emerald-600 text-white ring-2 ring-emerald-300';
                    else if (isSelected) style = 'bg-rose-700 text-white ring-2 ring-rose-300';
                  }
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
                      className={`p-3.5 rounded-xl font-bold text-xs flex items-center justify-between cursor-pointer ${style}`}
                    >
                      <span dir="auto">{opt}</span>
                      {soloShowAnswer && isCorrect && <CheckCircle2 className="w-4 h-4" />}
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
                  className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl cursor-pointer"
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
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 text-white">
            <h3 className="text-sm font-black flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span>نشر تحدي أسبوعي على كأس النجاح بين المجموعات ({activeGame.questions.length} سؤال)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-400 mb-1">اسم البطولة</label>
                <input
                  type="text"
                  value={cupTitle}
                  onChange={(e) => setCupTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-400 mb-1">الدورة</label>
                <select
                  value={cupCourseId}
                  onChange={(e) => setCupCourseId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                >
                  <option value="">{courses[0]?.name || 'عام'}</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-400 mb-1">مدة التحدي</label>
                <select
                  value={cupDurationDays}
                  onChange={(e) => setCupDurationDays(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                >
                  <option value={2}>يومان</option>
                  <option value={3}>3 أيام</option>
                  <option value={7}>أسبوع</option>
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
            className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-5xl h-[90vh] flex flex-col shadow-2xl text-white overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-violet-400" />
                <h3 className="font-black text-sm">
                  استوديو معاينة وتعديل أسئلة المسابقة ({draftQuestions.length} سؤال)
                </h3>
                <span className="hidden sm:inline-block text-[10px] font-bold text-emerald-300 bg-emerald-950/60 border border-emerald-600/40 px-2 py-0.5 rounded-md">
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
                  className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-bold cursor-pointer"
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
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 overflow-y-auto space-y-4 flex-1">
              {draftQuestions.map((q, idx) => {
                const recommendedSec = computeRecommendedQuestionTime(q);
                return (
                <div key={q.id || idx} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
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
                        className="flex-1 bg-slate-900 border border-slate-700 focus:border-violet-400 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-bold text-white outline-none"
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
                        className="bg-slate-900 border border-violet-500/50 rounded-lg px-2 py-1 text-[11px] font-bold text-violet-200"
                      >
                        <option value="mcq">اختيار متعدد (MCQ)</option>
                        <option value="true_false">صح / خطأ</option>
                        <option value="fill_blank">أكمل الفراغ</option>
                        <option value="short_answer">إجابة قصيرة</option>
                        <option value="word_bank">بنك كلمات (سحب وإفلات)</option>
                        <option value="matching">توصيل أزواج</option>
                        <option value="ordering">ترتيب خطوات</option>
                        <option value="puzzle">لغز تسلسل</option>
                        <option value="poll">استطلاع رأي</option>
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
                        className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-[11px] font-bold text-amber-300"
                      >
                        {Array.from(new Set([10, 15, 20, 25, 30, 40, 45, 60, 90, recommendedSec])).sort((a, b) => a - b).map((sec) => (
                          <option key={sec} value={sec}>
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
    </div>
  );
};
