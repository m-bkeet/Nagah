import { api, request } from '../services/api';
import { resolvePlatformApiUrl, getPlatformApiFallbackUrl } from '../config/platformLinks';
import { NextLectureWidget } from "../components/NextLectureWidget";
import { resilientOfflineService } from '../services/resilientOfflineService';
import { cloudDb } from '../services/cloudDatabase';
import { compressImage } from '../utils/imageCompressor';
import { sessionEventsService, SessionEvent } from '../services/sessionEventsService';
import { SessionCelebrationOverlay } from '../components/SessionCelebrationOverlay';
import { AudioAutoplayUnlockBanner } from '../components/AudioAutoplayUnlockBanner';
import { audioService } from '../services/audioService';
import { LatestSessionSummaryCard, TraineeSessionSummary } from '../components/LatestSessionSummaryCard';
import { StudentLabCeremonyModal, CeremonyBroadcastData } from '../components/StudentLabCeremonyModal';
import { PublicExcellenceWall } from '../components/PublicExcellenceWall';
import { getResolvedTraineePhoto } from '../utils/centerLogo';
import { detectStudentGender, getPortalShellClass } from '../utils/portalThemeHelper';
import { transliterateArabicToEnglish } from '../utils/certificateHelpers';
import { LogoUpdateProgressRing } from '../components/LogoUpdateProgressRing';
import { StudentFloatingButton } from '../components/lab/StudentFloatingButton';
import { StudentPortfolioModal } from '../components/lab/StudentPortfolioModal';
import type { StudentDailyQuotaInfo } from '../components/lab/StudentDailyQuotaStrip';
import { PortalCollapsibleSidebar } from '../components/portal/PortalCollapsibleSidebar';
import nagahBookHeroImg from '../assets/images/nagah_book_hero_1798090903614.jpg';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { detectCurriculum, getGradeLessonsList } from '../domain/curriculumRegistry';
import { KahootGameModal } from '../components/homeworks/KahootGameModal';
import { VoiceSummaryRecorderModal } from '../components/homeworks/VoiceSummaryRecorderModal';
import { LectureRecapManager } from '../components/homeworks/LectureRecapManager';
import { GradeStudyAndPracticeHub } from '../components/homeworks/GradeStudyAndPracticeHub';
import { ThemeQuickSwitcher } from '../components/ThemeQuickSwitcher';
import { captureA4HtmlStringToCanvas } from '../utils/captureUtils';
import { printCertificateHtmlAsA4, buildA4CertificateStandaloneHtml, CERTIFICATE_LIGHT_THEMES, CertificateThemeId } from '../utils/certificatePrintHelper';
import { buildWallCertificateSrcDoc, FullscreenScaledCertIframe } from '../components/WallMediaAndCertBlocks';
import { PublicInteractiveExamView } from './PublicInteractiveExamView';
import { PlatformGuideModal } from '../components/PlatformGuideModal';
import { buildFourSectionPresetData, printStandardizedPaperExam } from '../utils/examPrintHelper';
import { buildRevisionBookletHtml, printHtmlAsA4Iframe, detectBookletPackForStudent, buildGradeMatchedPaperExamHtml } from '../utils/bookletPrintHelper';
import { connectLabWebSocket, LabWsConnection } from '../utils/labRealtimeClient';
import { doesBroadcastTargetMatchStudent, buildClientStudentScope } from '../utils/broadcastScope';
import { NagahHootPlayerArena } from '../components/kahoot/NagahHootPlayerArena';
import {
  BookOpen,
  Award,
  Zap,
  Upload,
  Camera,
  FileText,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  AlertCircle,
  Lock,
  User,
  Sparkles,
  Clock,
  Star,
  ShieldCheck,
  ArrowRight,
  LogOut,
  RefreshCw,
  Image as ImageIcon,
  MessageSquare,
  ChevronDown,
  Calendar,
  Check,
  HelpCircle,
  Bot,
  Phone,
  Trophy,
  Smile,
  Download,
  Printer,
  Send,
  Share2,
  Smartphone,
  Bell,
  X,
  ExternalLink,
  Wand2,
  Heart,
  MessageCircle,
  Trash2,
  TrendingUp,
  Settings,
  Globe,
  Play,
  Mic,
  Volume2,
  Radio,
  Facebook,
  Twitter,
  Linkedin,
  Instagram,
  Github,
  Youtube,
  ShieldAlert,
  Layers,
  Copy,
  Gamepad2,
  Eye,
  EyeOff,
  Home,
  Undo2,
  ChevronUp
} from 'lucide-react';
import { HomeworkSubmission, TraineeBadge } from '../types';
import { StudentPhotoCropperModal } from '../components/StudentPhotoCropperModal';
import { PublicQuizChallengeLanding } from '../components/homeworks/PublicQuizChallengeLanding';

interface StudentData {
  id: string;
  code: string;
  fullName: string;
  englishName?: string;
  nameEn?: string;
  phone: string;
  nationalId?: string;
  photoUrl?: string;
  points: number;
  totalPoints: number;
  starsCount?: number;
  attendanceSummary?: { present: number; absent: number; late: number; excused: number; total: number; lastArchivedDate?: string };
  courseName: string;
  groupName: string;
  grade?: string;
  stage?: string;
  schoolGrade?: string;
  courseId?: string;
  groupId?: string;
  branchId?: string;
  portalPassword?: string;
  hasPassword?: boolean;
  mustChangePassword?: boolean;
  passwordChangedAt?: string;
  groupDetails?: any;
  socialLinks?: {
    facebook?: string;
    twitter?: string;
    linkedin?: string;
    github?: string;
    youtube?: string;
    instagram?: string;
  };
}

interface TrainerData {
  name: string;
  phone: string;
  email: string;
  specialization?: string;
}

export interface LabTrainerPreviewSession {
  trainer: { id: string; code: string; name: string; branchId?: string };
  initialPayload: any;
  previewToken: string;
  previewStudents?: Array<{ id: string; code: string; fullName: string; groupName?: string }>;
}

interface PublicStudentPortalViewProps {
  onBack?: () => void;
  directTaskId?: string | null;
  labTrainerPreview?: LabTrainerPreviewSession | null;
  onReturnToLab?: () => void;
}

export const PublicStudentPortalView: React.FC<PublicStudentPortalViewProps> = ({
  onBack,
  directTaskId,
  labTrainerPreview,
  onReturnToLab
}) => {
  const isLabTrainerPreview = Boolean(labTrainerPreview?.initialPayload?.student);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [studentNotifications, setStudentNotifications] = useState<Array<{ id: string; title: string; message: string; type: string; createdAt: string; read?: boolean }>>([]);
  const [isLoadingStudentNotifs, setIsLoadingStudentNotifs] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [chatMessage, setChatMessage] = useState('');

  // Extract challenge taskId from prop or URL (supporting #student-portal?task=... and ?task=...)
  const activeChallengeId = React.useMemo(() => {
    if (directTaskId) return directTaskId;
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const searchTask = sp.get('task');
      if (searchTask) return searchTask;

      const hash = window.location.hash || '';
      const qIndex = hash.indexOf('?');
      if (qIndex !== -1) {
        const hp = new URLSearchParams(hash.slice(qIndex + 1));
        const hashTask = hp.get('task');
        if (hashTask) return hashTask;
      }
    }
    return null;
  }, [directTaskId]);

  const [bypassChallengeLanding, setBypassChallengeLanding] = useState(false);

  // Helper to load authenticated session synchronously (NEVER auto-login from URL ?code=)
  const getInitialStudentSession = () => {
    try {
      if (typeof window === 'undefined') return null;
      const hasToken = Boolean(
        sessionStorage.getItem('nagah_student_portal_token') ||
        localStorage.getItem('nagah_student_portal_token')
      );
      if (!hasToken) return null;

      // 1. Check tab session storage (current tab)
      const tabSession = sessionStorage.getItem('nagah_student_tab_session');
      if (tabSession) {
        const parsed = JSON.parse(tabSession);
        if (parsed && parsed.student) {
          return parsed;
        }
      }

      // 2. Check localStorage persistent active session
      const activeStr = localStorage.getItem('nagah_student_active_session');
      if (activeStr) {
        const parsed = JSON.parse(activeStr);
        if (parsed && parsed.student) {
          return parsed;
        }
      }

      // 3. Check resilient offline cache
      const cached = resilientOfflineService.getFromCache('student');
      if (cached && cached.student) {
        return cached;
      }
    } catch (e) {
      console.warn('Initial session parse error:', e);
    }
    return null;
  };

  const initialSession = labTrainerPreview?.initialPayload?.student
    ? labTrainerPreview.initialPayload
    : getInitialStudentSession();
  const [previewSwitching, setPreviewSwitching] = useState(false);

  const { urlPrefillCode, isQrCheckinIntent } = useMemo(() => {
    if (typeof window === 'undefined' || isLabTrainerPreview) return { urlPrefillCode: '', isQrCheckinIntent: false };
    try {
      const sp = new URLSearchParams(window.location.search);
      const rawCode = sp.get('code') || sp.get('studentCode') || '';
      const clean = rawCode.trim();
      const action = (sp.get('action') || '').trim().toLowerCase();
      return {
        urlPrefillCode: clean,
        isQrCheckinIntent: action === 'checkin' && Boolean(clean)
      };
    } catch {
      return { urlPrefillCode: '', isQrCheckinIntent: false };
    }
  }, [isLabTrainerPreview]);

  const portalPrefillCreds = React.useMemo(() => {
    if (typeof window === 'undefined' || initialSession?.student) return { code: '', password: '' };
    try {
      const raw = sessionStorage.getItem('nagah_portal_prefill_creds');
      if (!raw) return { code: '', password: '' };
      sessionStorage.removeItem('nagah_portal_prefill_creds');
      const parsed = JSON.parse(raw);
      return {
        code: String(parsed?.code || '').trim(),
        password: String(parsed?.password || '')
      };
    } catch {
      return { code: '', password: '' };
    }
  }, []);

  // Login State - always start clean unless manually entered, carried over from parent login, or pre-filled from QR code (auth still required)
  const [studentCodeInput, setStudentCodeInput] = useState(() => (initialSession?.student ? '' : (portalPrefillCreds.code || urlPrefillCode)));
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => !!initialSession?.student);

  const portalFetch = useCallback(async (endpoint: string, init?: RequestInit) => {
    const primaryUrl = resolvePlatformApiUrl(endpoint);
    let res = await fetch(primaryUrl, init);
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (res.status === 405 || ct.includes('text/html')) {
      const fallbackUrl = getPlatformApiFallbackUrl(endpoint);
      if (fallbackUrl && fallbackUrl !== primaryUrl) {
        res = await fetch(fallbackUrl, init);
      }
    }
    return res;
  }, []);

  const handleSwitchPreviewStudent = async (targetTraineeId: string) => {
    if (!labTrainerPreview?.previewToken || !targetTraineeId || previewSwitching) return;
    setPreviewSwitching(true);
    try {
      const res = await portalFetch('/api/lab/trainer-student-portal-switch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${labTrainerPreview.previewToken}`
        },
        body: JSON.stringify({ traineeId: targetTraineeId })
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && json?.payload?.student) {
        const p = json.payload;
        setStudent(p.student);
        setTrainer(p.trainer || null);
        setBadges(p.badges || []);
        setHomeworks(p.homeworks || []);
        setExams(p.exams || []);
        setHomeworkArchiveNotes(p.homeworkArchiveNotes || []);
        setLabSchedules(p.labSchedules || []);
        setGroupTasks(p.groupTasks || []);
        setCertificates(p.certificates || []);
        setPortalMessages(p.portalMessages || []);
        setLatestSessionSummary(p.latestSessionSummary || null);
        setLiveLecture(sanitizeStudentLiveLecture(p.liveLecture || null));
      }
    } catch {}
    setPreviewSwitching(false);
  };

  const handleLogout = () => {
    if (isLabTrainerPreview) {
      onReturnToLab?.();
      return;
    }
    if (student?.id || student?.code) {
      try {
        portalFetch('/api/portal/log-exit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            actorRole: 'student',
            actorId: student.id,
            actorName: student.fullName || 'طالب',
            actorCode: student.code,
            detail: 'تسجيل خروج الطالب من البوابة'
          }),
          keepalive: true
        }).catch(() => {});
      } catch {}
    }
    setIsLoggedIn(false);
    setStudent(null);
    setTrainer(null);
    setBadges([]);
    setHomeworks([]);
    setLabSchedules([]);
    setGroupTasks([]);
    setCertificates([]);
    setPortalMessages([]);
    setStudentCodeInput('');
    localStorage.removeItem('nagah_student_active_session');
    localStorage.removeItem('nagah_student_cache');
    localStorage.removeItem('nagah_student_portal_token');
    sessionStorage.removeItem('nagah_student_portal_token');
    localStorage.removeItem('student_session_code');
    localStorage.removeItem('student_session_password');
    sessionStorage.removeItem('nagah_student_tab_session');
    if (localStorage.getItem('nagah_last_portal') === 'student') {
      localStorage.removeItem('nagah_last_portal');
    }
    setLatestSessionSummary(null);
    try {
      resilientOfflineService.saveToCache('student', null);
    } catch (e) {}
    setIsOfflineFallbackData(false);
    setLiveLecture(null);
    setActiveExternalBroadcast(null);
    if (onBack) {
      onBack();
    } else if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  };

  // Loaded Student Data
  const [student, setStudent] = useState<StudentData | null>(() => {
    if (!initialSession?.student) return null;
    const s = initialSession.student;
    const cachedPhoto = (typeof window !== 'undefined')
      ? (localStorage.getItem('student_session_photo_' + s.id) || localStorage.getItem('student_session_photo_' + s.code))
      : null;
    return {
      ...s,
      photoUrl: s.photoUrl || cachedPhoto || ''
    };
  });
  const [trainer, setTrainer] = useState<TrainerData | null>(() => initialSession?.trainer || null);
  const [badges, setBadges] = useState<TraineeBadge[]>(() => initialSession?.badges || []);
  const [homeworks, setHomeworks] = useState<HomeworkSubmission[]>(() => initialSession?.homeworks || []);
  const mergeLocalExamBackups = (serverExams: any[], studentCode?: string) => {
    const base = Array.isArray(serverExams) ? [...serverExams] : [];
    try {
      const raw = localStorage.getItem('nagah_saved_exam_results_v1');
      if (!raw) return base;
      const saved = JSON.parse(raw);
      if (!Array.isArray(saved)) return base;
      const cleanCode = String(studentCode || '').trim().toUpperCase();
      for (const entry of saved) {
        if (!entry || !entry.examId || !entry.result) continue;
        const entryCode = String(entry.traineeCode || '').trim().toUpperCase();
        if (cleanCode && entryCode && entryCode !== cleanCode) continue;
        const exists = base.some((e: any) => String(e?.examId || e?.id) === String(entry.examId));
        if (!exists) {
          base.unshift({
            id: `local-backup-${entry.examId}`,
            examId: entry.examId,
            title: entry.examTitle || 'اختبار تفاعلي (نسخة محلية)',
            score: entry.result.score ?? entry.result.totalScore ?? 0,
            totalMarks: entry.result.totalMarks ?? entry.result.maxScore ?? 100,
            percentage: entry.result.percentage ?? 0,
            passed: Boolean(entry.result.passed),
            rating: entry.result.rating || '',
            date: entry.savedAt || new Date().toISOString(),
            answerReview: Array.isArray(entry.result.answerReview) ? entry.result.answerReview : [],
            isLocalBackup: true
          });
        }
      }
    } catch {}
    return base;
  };

  const [exams, setExams] = useState<any[]>(() => mergeLocalExamBackups(initialSession?.exams || [], initialSession?.student?.code));
  const [selectedExamReview, setSelectedExamReview] = useState<any | null>(null);
  const [homeworkArchiveNotes, setHomeworkArchiveNotes] = useState<any[]>(() => initialSession?.homeworkArchiveNotes || []);
  const [labSchedules, setLabSchedules] = useState<any[]>(() => initialSession?.labSchedules || []);
  const [groupTasks, setGroupTasks] = useState<any[]>(() => initialSession?.groupTasks || []);
  const [certificates, setCertificates] = useState<any[]>(() => initialSession?.certificates || []);
  const [portalMessages, setPortalMessages] = useState<any[]>(() => initialSession?.portalMessages || []);
  const [latestSessionSummary, setLatestSessionSummary] = useState<TraineeSessionSummary | null>(() => initialSession?.latestSessionSummary || null);
  const STUDENT_LIVE_TTL_MS = 2 * 60 * 60 * 1000;
  const sanitizeStudentLiveLecture = (lec: any) => {
    if (!lec || typeof lec !== 'object') return null;
    if (lec.isLive) {
      const ts = new Date(lec.updatedAt || lec.startedAt || 0).getTime();
      if (!ts || Number.isNaN(ts) || Date.now() - ts > STUDENT_LIVE_TTL_MS) {
        return { ...lec, isLive: false };
      }
    }
    return lec;
  };
  const isStudentBroadcastFresh = (ext: any, labIsOpen?: boolean) => {
    if (!ext || !(ext.gamePin || ext.examId || ext.title)) return false;
    const now = Date.now();
    if (ext.expiresAt && now > Number(ext.expiresAt)) return false;
    const mode = String(ext.mode || 'live');
    if (mode === 'assignment') return true;
    const ts = Number(ext.updatedAt || ext.publishedAt || 0);
    if (!ts || now - ts > STUDENT_LIVE_TTL_MS) return false;
    if (mode === 'live' && labIsOpen === false) return false;
    return true;
  };

  const [liveLecture, setLiveLecture] = useState<any>(() => sanitizeStudentLiveLecture(initialSession?.liveLecture || null));
  const [liveChatInput, setLiveChatInput] = useState('');
  const [isRefreshingLive, setIsRefreshingLive] = useState(false);
  const [isSendingLiveChat, setIsSendingLiveChat] = useState(false);
  const [activeMessageModal, setActiveMessageModal] = useState<any | null>(null);
  const [isPhotoStudioOpen, setIsPhotoStudioOpen] = useState(false);
  const [isVoiceSummaryModalOpen, setIsVoiceSummaryModalOpen] = useState(false);
  const [activeKahootGameTask, setActiveKahootGameTask] = useState<any | null>(null);

  const [portalToasts, setPortalToasts] = useState<Array<{ id: string; text: string; type: 'success' | 'error' | 'info' | 'warning' }>>([]);

  const showPortalToast = (text: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4);
    setPortalToasts(prev => [...prev, { id, text, type }]);
    setTimeout(() => {
      setPortalToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  // Session Celebration & Real-Time Event State
  const [showCelebrationOverlay, setShowCelebrationOverlay] = useState(false);
  const [celebrationData, setCelebrationData] = useState<{ title?: string; winnerName?: string; winnerPoints?: number }>({});
  const [sessionNotifs, setSessionNotifs] = useState<Array<{ id: string; title: string; message: string; time: string; type: string }>>([]);

  // Active External Live Broadcast (Kahoot / ClassPoint / Quizizz / Live Lab Interactive Exam)
  const [activeExternalBroadcast, setActiveExternalBroadcast] = useState<{
    title: string;
    platform: string;
    url: string;
    gamePin?: string;
    examId?: string;
    groupId?: string;
    groupName?: string;
    courseId?: string;
    courseName?: string;
    gradeKey?: string;
    gradeLabel?: string;
    targetGroupIds?: string[];
    targetStudentIds?: string[];
    mode?: string;
    shuffleQuestions?: boolean;
    shuffleOptions?: boolean;
    updatedAt: number;
  } | null>(null);
  const [isEmbeddedExternalModalOpen, setIsEmbeddedExternalModalOpen] = useState(false);
  const wsConnRef = useRef<LabWsConnection | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [nagahHootState, setNagahHootState] = useState<any>(null);
  const [nagahHootTimer, setNagahHootTimer] = useState<number | null>(null);
  const [isNagahHootOpen, setIsNagahHootOpen] = useState(false);
  const [nagahHootDismissedRoomId, setNagahHootDismissedRoomId] = useState('');
  const nagahHootDismissedRoomRef = useRef('');
  const [copiedBroadcastPin, setCopiedBroadcastPin] = useState(false);
  const [activeExamOverlayId, setActiveExamOverlayId] = useState<string | null>(null);
  const [activeCeremony, setActiveCeremony] = useState<CeremonyBroadcastData | null>(null);
  const [dismissedCeremonyTimestamp, setDismissedCeremonyTimestamp] = useState<number | null>(null);

  const lastNhAppliedRef = useRef<{ roomId: string; updatedAt: number; chimedRoomId: string; stage: string; questionIndex: number; questionEpoch: number }>({
    roomId: '',
    updatedAt: 0,
    chimedRoomId: '',
    stage: 'lobby',
    questionIndex: 0,
    questionEpoch: 0
  });
  const nhInactiveStreakRef = useRef<number>(0);
  const extNullStreakRef = useRef<number>(0);

  const applyNagahHootState = useCallback((nhData: any) => {
    if (!nhData || !nhData.isActive) {
      const incomingClosedTs = Number(nhData?.updatedAt || 0);
      const explicitHostClose = Boolean(nhData?.closedByHost);
      const hasActiveRoom = Boolean(lastNhAppliedRef.current.roomId);
      if (explicitHostClose) {
        if (hasActiveRoom && incomingClosedTs > 0 && incomingClosedTs < lastNhAppliedRef.current.updatedAt) {
          return;
        }
        nhInactiveStreakRef.current = 0;
      } else if (hasActiveRoom) {
        if (incomingClosedTs > 0 && incomingClosedTs < lastNhAppliedRef.current.updatedAt) {
          return;
        }
        nhInactiveStreakRef.current += 1;
        if (nhInactiveStreakRef.current < 3) {
          return;
        }
        nhInactiveStreakRef.current = 0;
      } else {
        nhInactiveStreakRef.current = 0;
      }
      lastNhAppliedRef.current = {
        roomId: '',
        updatedAt: Math.max(incomingClosedTs, lastNhAppliedRef.current.updatedAt),
        chimedRoomId: '',
        stage: 'lobby',
        questionIndex: 0,
        questionEpoch: 0
      };
      setNagahHootState(null);
      setIsNagahHootOpen(false);
      nagahHootDismissedRoomRef.current = '';
      setNagahHootDismissedRoomId('');
      return;
    }
    nhInactiveStreakRef.current = 0;
    const nextRoomId = String(nhData.roomId || '');
    const nextUpdatedAt = Number(nhData.updatedAt || 0);
    const nextQIdx = Number(nhData.currentQuestionIndex ?? 0);
    const nextEpoch = Number(nhData.questionEpoch ?? 0);
    const nextStage = String(nhData.stage || 'lobby');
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
    if (nextRoomId && nextRoomId === lastNhAppliedRef.current.roomId) {
      if (nextUpdatedAt > 0 && nextUpdatedAt < lastNhAppliedRef.current.updatedAt) {
        return;
      }
      if (nextEpoch < lastNhAppliedRef.current.questionEpoch) return;
      if (nextEpoch === lastNhAppliedRef.current.questionEpoch && nextQIdx < lastNhAppliedRef.current.questionIndex) return;
      if (
        nextEpoch === lastNhAppliedRef.current.questionEpoch &&
        nextQIdx === lastNhAppliedRef.current.questionIndex &&
        (stageRank[nextStage] ?? 0) < (stageRank[lastNhAppliedRef.current.stage] ?? 0)
      ) {
        return;
      }
    }
    const prevChimed = lastNhAppliedRef.current.chimedRoomId;
    lastNhAppliedRef.current = {
      roomId: nextRoomId || lastNhAppliedRef.current.roomId,
      updatedAt: Math.max(nextUpdatedAt, lastNhAppliedRef.current.updatedAt),
      chimedRoomId: prevChimed,
      stage: nextStage,
      questionIndex: nextQIdx,
      questionEpoch: nextEpoch
    };
    setNagahHootState(nhData);
    if (typeof nhData.timerSeconds === 'number') {
      setNagahHootTimer(nhData.timerSeconds);
    }
    const autoOpenStages = ['lobby', 'get_ready', 'read_question', 'read_options', 'question', 'reveal_answer', 'leaderboard'];
    if (autoOpenStages.includes(nhData.stage) && nagahHootDismissedRoomRef.current !== nextRoomId) {
      if (nhData.stage === 'lobby' && nextRoomId && lastNhAppliedRef.current.chimedRoomId !== nextRoomId) {
        lastNhAppliedRef.current.chimedRoomId = nextRoomId;
        try { audioService.playStarSuccess(); } catch {}
      }
      setIsNagahHootOpen(true);
    }
  }, []);

  const studentScopeMemo = useMemo(
    () =>
      isLoggedIn && student
        ? buildClientStudentScope(student, undefined, {
            isLabLan: false,
            networkScope: 'home_online',
            portalSource: 'student_portal'
          })
        : null,
    [isLoggedIn, student]
  );

  // Sync Active Live Lab Challenge / Interactive Exam via zero-quota RAM endpoint
  useEffect(() => {
    let isMounted = true;
    const fetchBroadcast = async () => {
      try {
        const qs = new URLSearchParams();
        qs.set('portalSource', 'student_portal');
        if (studentScopeMemo?.studentCode) qs.set('studentCode', studentScopeMemo.studentCode);
        if (studentScopeMemo?.groupId) qs.set('groupId', studentScopeMemo.groupId);
        if (studentScopeMemo?.courseId) qs.set('courseId', studentScopeMemo.courseId);
        if (studentScopeMemo?.gradeKey) qs.set('gradeLevel', studentScopeMemo.gradeKey);
        const res = await portalFetch(`/api/kiosk/pulse${qs.toString() ? `?${qs.toString()}` : ''}`);
        const json = await res.json();
        if (isMounted) {
          const labIsOpen = json?.labStatus?.isOpen;
          const hydrationPending = Boolean(json?.hydrationPending);
          if (!hydrationPending && json && 'externalActivity' in json) {
            const ext = json.externalActivity;
            const chNorm = String(ext?.deliveryChannel || '').toLowerCase();
            const allowedForRemotePortal =
              !ext?.examId ||
              ext?.mode === 'assignment' ||
              chNorm === 'remote_online' ||
              chNorm === 'online' ||
              chNorm === 'all' ||
              chNorm === 'both';
            if (
              isLoggedIn &&
              allowedForRemotePortal &&
              isStudentBroadcastFresh(ext, labIsOpen) &&
              doesBroadcastTargetMatchStudent(ext, studentScopeMemo)
            ) {
              extNullStreakRef.current = 0;
              setActiveExternalBroadcast(ext);
            } else {
              extNullStreakRef.current += 1;
              if (extNullStreakRef.current >= 2 || !isLoggedIn || !allowedForRemotePortal) {
                setActiveExternalBroadcast(null);
              }
            }
          }
          if (labIsOpen === false) {
            setLiveLecture((prev: any) => (prev?.isLive ? { ...prev, isLive: false } : prev));
          }

          if (!hydrationPending && json && 'nagahhootState' in json) {
            applyNagahHootState(json.nagahhootState);
          }

          // Check live session ceremony broadcast
          if (json?.activeCeremony && Array.isArray(json.activeCeremony.top3) && json.activeCeremony.top3.length > 0) {
            if (!dismissedCeremonyTimestamp || json.activeCeremony.timestamp !== dismissedCeremonyTimestamp) {
              setActiveCeremony(json.activeCeremony);
            }
          } else {
            setActiveCeremony(null);
          }
        }
      } catch (err) {}
    };

    fetchBroadcast();
    const isVercelHost =
      typeof window !== 'undefined' && /(^|\.)Cloud\.app$/i.test(window.location.hostname || '');
    const pollMs = isVercelHost
      ? (nagahHootState?.isActive ? 4000 : 0)
      : (!wsConnected ? (nagahHootState?.isActive ? 2500 : 4500) : 15000);
    const pollId = isLoggedIn && pollMs > 0
      ? setInterval(() => {
          if (typeof document !== 'undefined' && document.hidden) return;
          fetchBroadcast();
        }, pollMs)
      : null;

    const handleFocus = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        fetchBroadcast();
      }
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      isMounted = false;
      if (pollId) clearInterval(pollId);
      window.removeEventListener('focus', handleFocus);
    };
  }, [isLoggedIn, studentScopeMemo, wsConnected, nagahHootState?.isActive, applyNagahHootState]);

  useEffect(() => {
    const groupId = student?.groupDetails?.id || (student as any)?.groupId;
    if (!isLoggedIn || !groupId) return;

    const unsub = sessionEventsService.listenToGroupSessionEvents(groupId, (event: SessionEvent) => {
      const eventTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });

      if (event.eventType === 'SESSION_REMINDER') {
        audioService.playPreSessionAlert();
        setSessionNotifs(prev => [{
          id: event.id,
          title: 'محاضرتك تقترب...',
          message: 'استعد، فموعد النجاح يبدأ بعد قليل!',
          time: eventTime,
          type: 'reminder'
        }, ...prev]);
      } else if (event.eventType === 'SESSION_STARTED') {
        audioService.playSessionStartAlert();
        setSessionNotifs(prev => [{
          id: event.id,
          title: 'بدأت المحاضرة الآن!',
          message: 'بالتوفيق يا بطل... ركّز، شارك، وتألق!',
          time: eventTime,
          type: 'start'
        }, ...prev]);
      } else if (event.eventType === 'SESSION_FIVE_MINUTES') {
        audioService.playFiveMinuteWarningAlert();
        setSessionNotifs(prev => [{
          id: event.id,
          title: 'تبقى 5 دقائق على نهاية المحاضرة',
          message: 'باقي 5 دقائق فقط على نهاية المحاضرة... أكمل بقوة، فالختام الجميل اقترب!',
          time: eventTime,
          type: 'warning'
        }, ...prev]);
      } else if (event.eventType === 'SESSION_CELEBRATION' || event.eventType === 'SESSION_ENDED') {
        setCelebrationData({
          title: `محاضرة ${event.groupName || student.groupName}`,
          winnerName: event.starWinnerName,
          winnerPoints: event.starWinnerPoints
        });
        setShowCelebrationOverlay(true);
        setSessionNotifs(prev => [{
          id: event.id,
          title: '🎉 اكتملت المحاضرة بنجاح!',
          message: 'أحسنت يا بطل 👏 مجهود عظيم في محاضرة اليوم!',
          time: eventTime,
          type: 'celebration'
        }, ...prev]);
      }
    });

    return () => unsub();
  }, [isLoggedIn, student]);

  const handleRefreshLiveLecture = async () => {
    const gId = student?.groupDetails?.id || (student as any)?.groupId;
    if (!gId) return;
    setIsRefreshingLive(true);
    try {
      const res = await portalFetch(`/api/public/live-lecture/${encodeURIComponent(gId)}`);
      const json = await res.json().catch(() => null);
      if (json?.success) {
        setLiveLecture(sanitizeStudentLiveLecture(json.liveLecture || null));
      }
    } catch {
    } finally {
      setIsRefreshingLive(false);
    }
  };

  const handleSendStudentLiveChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const gId = student?.groupDetails?.id || (student as any)?.groupId;
    const text = liveChatInput.trim();
    if (!gId || !text || !student) return;
    setIsSendingLiveChat(true);
    setLiveChatInput('');
    try {
      const res = await portalFetch(`/api/live-lectures/${encodeURIComponent(gId)}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: student.fullName || 'طالب',
          text,
          isTrainer: false
        })
      });
      const json = await res.json().catch(() => null);
      if (json?.liveLecture) {
        setLiveLecture(json.liveLecture);
        try {
          const ch = new BroadcastChannel('nagah_sync');
          ch.postMessage({ type: 'live_lecture_update', groupId: gId, timestamp: Date.now() });
          ch.close();
        } catch {}
      }
    } catch {
      showPortalToast('تعذر إرسال رسالة الدردشة حالياً', 'error');
    } finally {
      setIsSendingLiveChat(false);
    }
  };

  useEffect(() => {
    const gId = student?.groupDetails?.id || (student as any)?.groupId;
    if (!isLoggedIn || !gId || typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel('nagah_sync');
    ch.onmessage = (ev) => {
      if (ev.data?.type === 'live_lecture_update' && (!ev.data.groupId || ev.data.groupId === gId)) {
        handleRefreshLiveLecture();
      }
    };
    return () => {
      ch.close();
    };
  }, [isLoggedIn, student?.groupDetails?.id, (student as any)?.groupId]);

  // Token-authenticated SWR revalidation on mount (NEVER auto-login from URL ?code=)
  useEffect(() => {
    const runSessionRestore = async () => {
      if (typeof window === 'undefined' || isLabTrainerPreview) return;
      localStorage.removeItem('student_session_password');

      const portalToken =
        sessionStorage.getItem('nagah_student_portal_token') ||
        localStorage.getItem('nagah_student_portal_token');
      if (!portalToken) {
        return;
      }

      // 1. Instantly load from local offline-first cache
      try {
        const cachedData = getInitialStudentSession();
        if (cachedData && cachedData.student) {
          const s = cachedData.student;
          const cachedPhoto = localStorage.getItem('student_session_photo_' + s.id) || localStorage.getItem('student_session_photo_' + s.code);
          const studentObj = { ...s, photoUrl: s.photoUrl || cachedPhoto || '' };

          setStudent(studentObj);
          setTrainer(cachedData.trainer || null);
          setBadges(cachedData.badges || []);
          setHomeworks(cachedData.homeworks || []);
          setExams(mergeLocalExamBackups(cachedData.exams || [], s.code));
          setLabSchedules(cachedData.labSchedules || []);
          setGroupTasks(cachedData.groupTasks || []);
          setCertificates(cachedData.certificates || []);
          setPortalMessages(cachedData.portalMessages || []);
          setIsLoggedIn(true);
        }
      } catch (e) {
        console.warn('[Session Restore] Error reading from cache:', e);
      }

      // 2. Perform authenticated background refresh via Bearer token
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        try {
          const res = await portalFetch('/api/student/session-refresh', {
            method: 'GET',
            headers: { Authorization: `Bearer ${portalToken}` }
          });
          const data = await res.json().catch(() => null);
          if (res.ok && data && data.success && data.student) {
            const s = data.student;
            const cachedPhoto = localStorage.getItem('student_session_photo_' + s.id) || localStorage.getItem('student_session_photo_' + s.code);
            const studentObj = { ...s, photoUrl: s.photoUrl || cachedPhoto || '' };
            data.student = studentObj;

            setStudent(studentObj);
            setTrainer(data.trainer);
            setBadges(data.badges || []);
            setHomeworks(data.homeworks || []);
            setExams(mergeLocalExamBackups(data.exams || [], s.code));
            setLabSchedules(data.labSchedules || []);
            setGroupTasks(data.groupTasks || []);
            setCertificates(data.certificates || []);
            setPortalMessages(data.portalMessages || []);
            if (data.latestSessionSummary) {
              setLatestSessionSummary(data.latestSessionSummary);
            }
            if (data.liveLecture !== undefined) {
              setLiveLecture(sanitizeStudentLiveLecture(data.liveLecture));
            }
            if (data.dailyQuota && typeof data.dailyQuota === 'object') {
              setDailyQuota(data.dailyQuota);
            }
            if (data.token) {
              sessionStorage.setItem('nagah_student_portal_token', data.token);
              localStorage.setItem('nagah_student_portal_token', data.token);
            }
            setIsLoggedIn(true);
            sessionStorage.setItem('nagah_student_tab_session', JSON.stringify(data));
            localStorage.setItem('nagah_student_active_session', JSON.stringify(data));
            resilientOfflineService.saveToCache('student', data);
            setIsOfflineFallbackData(false);
          } else if (res.status === 401 || res.status === 403 || res.status === 404) {
            localStorage.removeItem('student_session_code');
            localStorage.removeItem('student_session_password');
            localStorage.removeItem('nagah_student_active_session');
            localStorage.removeItem('nagah_student_portal_token');
            sessionStorage.removeItem('nagah_student_portal_token');
            sessionStorage.removeItem('nagah_student_tab_session');
            setIsLoggedIn(false);
            setStudent(null);
          }
        } catch (err) {
          console.warn('[Session Restore] Background refresh failed, using offline cache:', err);
        }
      }
    };

    runSessionRestore();
  }, []);

  // Auto-scroll chat to latest message on open or new message
  useEffect(() => {
    if (isChatOpen && chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isChatOpen, portalMessages]);

  // Live polling for student messages every 4 seconds when student is logged in
  useEffect(() => {
    if (!student?.id && !student?.code) return;

    const pollMessages = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      try {
        const queryId = student.id || student.code;
        const res = await portalFetch(`/api/student/messages/${queryId}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.messages)) {
            setPortalMessages(data.messages);
          }
        }
      } catch (e) {
        // silent fail
      }
    };

    pollMessages();
  }, [student?.id, student?.code]);

  // Offline-First & Resilient State Hooks
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [queueCount, setQueueCount] = useState<number>(0);
  const [failoverActive, setFailoverActive] = useState<boolean>(false);
  const [activeServer, setActiveServer] = useState<string>('');
  const [isOfflineFallbackData, setIsOfflineFallbackData] = useState<boolean>(false);

  // Sync Queue Monitor
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setQueueCount(resilientOfflineService.getQueue().length);
    setActiveServer(resilientOfflineService.getActiveServerUrl());

    const handleConnectionChange = (e: any) => {
      setIsOnline(e.detail.isOnline);
      if (e.detail.isOnline) {
        resilientOfflineService.processSyncQueue().then(res => {
          setQueueCount(resilientOfflineService.getQueue().length);
        });
      }
    };

    const handleQueueChange = (e: any) => {
      setQueueCount(e.detail.count);
    };

    const handleFailoverChange = (e: any) => {
      setFailoverActive(true);
      setActiveServer(e.detail.server);
    };

    window.addEventListener('nagah_network_status' as any, handleConnectionChange);
    window.addEventListener('nagah_queue_updated' as any, handleQueueChange);
    window.addEventListener('nagah_failover_active' as any, handleFailoverChange);

    const handleOnline = () => {
      setIsOnline(true);
      if (resilientOfflineService.getQueue().length > 0) {
        resilientOfflineService.processSyncQueue().then(() => {
          setQueueCount(resilientOfflineService.getQueue().length);
        });
      }
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('nagah_network_status' as any, handleConnectionChange);
      window.removeEventListener('nagah_queue_updated' as any, handleQueueChange);
      window.removeEventListener('nagah_failover_active' as any, handleFailoverChange);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // PWA Install Prompt State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPwa = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else {
      showPortalToast('لتثبيت التطبيق على هاتفك: في الآيفون اضغط مشاركة ثم "إضافة للشاشة الرئيسية"، وفي الأندرويد اضغط قائمة المتصفح ثم "تثبيت التطبيق".', 'info');
    }
  };

  // Share Application with Direct App Download Links
  const handleShareApp = () => {
    const shareText = `🚀 حمّل تطبيق "بوابة الطالب الذكية - مركز النجاح للتدريب والاستشارات" الآن!
تابع دروسك، سلّم واجباتك وصححها بالذكاء الاصطناعي، ونافس زملائك على أوسمة الصدارة! 🏆

📱 روابط التحميل المباشرة:
🤖 للأندرويد (Google Play): https://play.google.com/store/apps/details?id=com.nagah.center
🍎 للأيفون (App Store): https://apps.apple.com/app/id164783389
💻 لويندوز والكمبيوتر (PWA): ${window.location.origin}

سجّل دخولك بكود الطالب واستمتع بتجربة تعلم ممتازة! ✨`;

    if (navigator.share) {
      navigator.share({
        title: 'بوابة الطالب - مركز النجاح',
        text: shareText,
        url: window.location.origin
      }).catch(() => {
        navigator.clipboard.writeText(shareText);
        showPortalToast('📋 تم نسخ رابط ونص تحميل التطبيق بنجاح! يمكنك الآن مشاركته مع زملائك على واتساب وفيسبوك.', 'success');
      });
    } else {
      navigator.clipboard.writeText(shareText);
      showPortalToast('📋 تم نسخ رابط ونص تحميل التطبيق بنجاح! يمكنك الآن مشاركته مع زملائك على واتساب وفيسبوك.', 'success');
    }
  };

  // Download Certificate as full-bleed A4 Landscape PNG (2246×1588px exact 297:210)
  const handleDownloadCertImage = async (certId: string, certName: string) => {
    const certObj = certificates.find((c: any) => c.id === certId) || {};
    const chosenTheme = certThemes[certId] || certObj.templateTheme || 'royal_gold';
    const chosenEn = Boolean(certObj.isEnglish || certObj.language === 'en');
    const savedEn = (englishNameInput.trim() || student?.englishName || certObj?.traineeNameEn || certObj?.studentNameEn || '').trim();
    const resolvedName = chosenEn && savedEn ? savedEn : (certObj.traineeName || certName || student?.fullName || student?.name || 'متدرب متميز');
    const resolvedPhoto = getResolvedTraineePhoto(student) || student?.photoUrl || certObj?.traineePhoto || '';
    const serial = certObj.serialNumber || certObj.certificateNumber || certObj.id || '';
    const code = certObj.traineeCode || student?.code || '';
    const verifyUrl = certObj.verifyUrl || (serial ? `${window.location.origin}/?verify=${encodeURIComponent(serial)}${code ? `&code=${encodeURIComponent(code)}` : ''}` : undefined);
    try {
      const a4Html = buildA4CertificateStandaloneHtml({
        ...certObj,
        templateTheme: chosenTheme,
        isEnglish: chosenEn,
        language: chosenEn ? 'en' : 'ar',
        traineeName: resolvedName,
        traineeNameEn: savedEn || undefined,
        traineePhoto: resolvedPhoto || undefined,
        traineeCode: code,
        logoUrl: certObj.logoUrl || '/logo.png',
        centerName: certObj.centerName || 'مركز النجاح للتدريب والاستشارات',
        verifyUrl
      });
      const canvas = await captureA4HtmlStringToCanvas(a4Html, 2);
      if (!canvas) throw new Error('Capture failed');
      const imgData = canvas.toDataURL('image/png', 1.0);
      const link = document.createElement('a');
      link.href = imgData;
      link.download = `شهادة-${(certName || certObj.traineeName || 'النجاح').replace(/\s+/g, '_')}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showPortalToast('تم تنزيل الشهادة بمقاس A4 كامل عالي الدقة بنجاح! 🎉', 'success');
    } catch (err) {
      showPortalToast('حدث خطأ أثناء حفظ الشهادة كصورة', 'error');
    }
  };

  // English Name & Certificate Customization State
  const [englishNameInput, setEnglishNameInput] = useState<string>(() => student?.englishName || '');
  const [isSavingEnglishName, setIsSavingEnglishName] = useState<boolean>(false);
  const [certThemes, setCertThemes] = useState<Record<string, CertificateThemeId>>({});
  const [previewModalCert, setPreviewModalCert] = useState<any | null>(null);
  const [previewTheme, setPreviewTheme] = useState<CertificateThemeId>('royal_gold');
  const [previewIsEnglish, setPreviewIsEnglish] = useState<boolean>(false);

  useEffect(() => {
    if (student?.englishName) {
      setEnglishNameInput(student.englishName);
    }
  }, [student?.englishName]);

  const studentEnglishName = useMemo(() => {
    const explicit = String(
      englishNameInput ||
      student?.englishName ||
      (student as any)?.englishTraineeName ||
      student?.nameEn ||
      ''
    ).trim();
    if (explicit && !/[\u0600-\u06FF]/.test(explicit)) return explicit;
    const raw = String(student?.fullName || '').trim();
    if (!raw) return 'Student';
    const transliterated = transliterateArabicToEnglish(raw).trim();
    return transliterated || raw;
  }, [englishNameInput, student]);

  const copyStudentEnglishName = useCallback(() => {
    const val = studentEnglishName;
    const copyFallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = val;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, val.length);
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {}
    };
    try {
      const desktopBridge = (window as any).nagahDesktop;
      if (desktopBridge && typeof desktopBridge.copyText === 'function') {
        desktopBridge.copyText(val).catch(() => copyFallback());
      } else if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(val).catch(() => copyFallback());
      } else {
        copyFallback();
      }
    } catch {
      copyFallback();
    }
    showPortalToast(`📋 تم نسخ اسمك الإنجليزي (${val}) — الصقه (Ctrl+V) مباشرة عند الدخول للمسابقة!`, 'success');
  }, [studentEnglishName]);

  const handleSaveEnglishName = async () => {
    if (!student) return;
    const cleanEn = englishNameInput.trim();
    setIsSavingEnglishName(true);
    try {
      const portalToken =
        sessionStorage.getItem('nagah_student_portal_token') ||
        localStorage.getItem('nagah_student_portal_token') ||
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token');
      const res = await portalFetch('/api/student/update-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(portalToken ? { Authorization: `Bearer ${portalToken}` } : {})
        },
        body: JSON.stringify({
          traineeId: student.id,
          englishName: cleanEn
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStudent(prev => (prev ? { ...prev, englishName: cleanEn, ...(data.student || {}) } : data.student));
        showPortalToast('✨ تم حفظ وتحديث الاسم الإنجليزي للشهادات بنجاح!', 'success');
      } else {
        showPortalToast(data.error || 'تعذر حفظ الاسم الإنجليزي', 'error');
      }
    } catch (err) {
      console.error('Error saving english name:', err);
      showPortalToast('حدث خطأ أثناء حفظ الاسم الإنجليزي', 'error');
    } finally {
      setIsSavingEnglishName(false);
    }
  };

  // Print Certificate as True A4 Landscape PDF with custom theme & English name option
  const handlePrintCert = (cert: any, overrideTheme?: CertificateThemeId, overrideIsEnglish?: boolean) => {
    const chosenTheme = overrideTheme || certThemes[cert.id] || cert.templateTheme || 'royal_gold';
    const chosenEn = overrideIsEnglish ?? (cert.isEnglish || false);
    const savedEn = (englishNameInput.trim() || student?.englishName || cert?.traineeNameEn || cert?.studentNameEn || '').trim();
    const resolvedName = chosenEn && savedEn ? savedEn : (cert?.traineeName || student?.fullName || student?.name || 'متدرب متميز');
    const resolvedPhoto = getResolvedTraineePhoto(student) || student?.photoUrl || cert?.traineePhoto || '';
    const serial = cert?.serialNumber || cert?.certificateNumber || cert?.id || '';
    const code = cert?.traineeCode || student?.code || '';
    const verifyUrl = cert?.verifyUrl || (serial ? `${window.location.origin}/?verify=${encodeURIComponent(serial)}${code ? `&code=${encodeURIComponent(code)}` : ''}` : undefined);
    const html = buildA4CertificateStandaloneHtml({
      ...cert,
      templateTheme: chosenTheme,
      isEnglish: chosenEn,
      language: chosenEn ? 'en' : 'ar',
      traineeName: resolvedName,
      traineeNameEn: savedEn || undefined,
      traineePhoto: resolvedPhoto || undefined,
      traineeCode: code,
      logoUrl: cert?.logoUrl || '/logo.png',
      centerName: cert?.centerName || 'مركز النجاح للتدريب والاستشارات',
      verifyUrl
    });
    const ok = printCertificateHtmlAsA4(
      html,
      chosenEn ? `Certificate-${resolvedName.replace(/\s+/g, '_')}` : `شهادة-${resolvedName.replace(/\s+/g, '_')}`,
      chosenEn ? 'ltr' : 'rtl'
    );
    if (!ok) {
      showPortalToast('تعذر فتح نافذة الطباعة، يرجى المحاولة مرة أخرى', 'error');
    }
  };

  // Homework Upload Form State
  const [selectedTaskTitle, setSelectedTaskTitle] = useState('واجب تطبيق الدرس العملي والمشروع الرئيسي');
  const [customTaskTitle, setCustomTaskTitle] = useState('');
  const [selectedLessonName, setSelectedLessonName] = useState('');
  const [selectedCurriculumTerm, setSelectedCurriculumTerm] = useState<1 | 2 | 'all'>('all');

  // Detect exact student curriculum according to official Ministry of Education syllabi
  const studentCurriculum = useMemo(() => {
    return detectCurriculum(student || { code: studentCodeInput });
  }, [student, studentCodeInput]);

  const studentLessonsList = useMemo(() => {
    return getGradeLessonsList(studentCurriculum, selectedCurriculumTerm);
  }, [studentCurriculum, selectedCurriculumTerm]);

  // Set default lesson when curriculum updates
  useEffect(() => {
    if (studentLessonsList.length > 0 && (!selectedLessonName || !studentLessonsList.some(l => l.label === selectedLessonName || l.labelEn === selectedLessonName))) {
      setSelectedLessonName(studentLessonsList[0].label);
    }
  }, [studentCurriculum, studentLessonsList]);

  const [studentNotes, setStudentNotes] = useState('');
  const [selectedImageBase64, setSelectedImageBase64] = useState<string | null>(null);
  const [selectedPages, setSelectedPages] = useState<{ id: string; base64: string; name?: string }[]>([]);
  const [selectedVideoName, setSelectedVideoName] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video' | 'text' | 'multi_image'>('image');
  const [isSubmittingHomework, setIsSubmittingHomework] = useState(false);
  const [submitSuccessMsg, setSubmitSuccessMsg] = useState('');
  const [lastSubmissionResult, setLastSubmissionResult] = useState<HomeworkSubmission | null>(null);
  const [speedBadgeWonAlert, setSpeedBadgeWonAlert] = useState(false);
  const [previewZoomImage, setPreviewZoomImage] = useState<string | null>(null);
  const [hwQuota, setHwQuota] = useState<{ usedToday: number; maxPerDay: number; remainingToday: number; maxPages: number } | null>(null);
  const [dailyQuota, setDailyQuota] = useState<StudentDailyQuotaInfo | null>(null);

  useEffect(() => {
    if (!student?.id) {
      setHwQuota(null);
      return;
    }
    const token =
      sessionStorage.getItem('nagah_student_portal_token') ||
      localStorage.getItem('nagah_student_portal_token') ||
      sessionStorage.getItem('success_v7_token') ||
      localStorage.getItem('success_v7_token');
    portalFetch(`/api/student/homework-quota/${encodeURIComponent(student.id)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.success) {
          setHwQuota({
            usedToday: d.usedToday,
            maxPerDay: d.maxPerDay,
            remainingToday: d.remainingToday,
            maxPages: d.maxPages
          });
        }
      })
      .catch(() => {});
  }, [student?.id, homeworks.length]);

  // Camera capture modal state & Capture Settings ("إعداد التصوير")
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [captureMirror, setCaptureMirror] = useState(false);
  const [captureDocFilter, setCaptureDocFilter] = useState(false);
  const [captureQuality, setCaptureQuality] = useState<'hd' | 'standard'>('hd');
  const [captureTimerSec, setCaptureTimerSec] = useState<0 | 3>(0);
  const [captureCountdown, setCaptureCountdown] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Tabs inside Student Portal (defaults to النجاح بوك — joyful social home!)
  type PortalTabId = 'submit' | 'nagah_book' | 'history' | 'badges' | 'schedule' | 'certificates' | 'profile' | 'finance' | 'recap_tasks' | 'help';
  const [activeTab, setActiveTab] = useState<PortalTabId>('nagah_book');
  const [tabHistory, setTabHistory] = useState<PortalTabId[]>([]);
  const [isPortalPortfolioOpen, setIsPortalPortfolioOpen] = useState(false);

  const navigateToTab = useCallback((nextTab: PortalTabId) => {
    if (nextTab === activeTab) return;
    setTabHistory((h) => [...h.slice(-8), activeTab]);
    setActiveTab(nextTab);
  }, [activeTab]);

  const goBackTab = useCallback(() => {
    if (tabHistory.length === 0) {
      setActiveTab('nagah_book');
      return;
    }
    const last = tabHistory[tabHistory.length - 1];
    setTabHistory((prev) => prev.slice(0, -1));
    setActiveTab(last);
  }, [tabHistory]);

  const TAB_LABELS_AR: Record<PortalTabId, string> = {
    nagah_book: 'النجاح بوك',
    submit: 'الواجبات',
    recap_tasks: 'المذاكرة وملخص الحصة',
    certificates: 'الشهادات',
    history: 'الدرجات',
    badges: 'الأوسمة',
    schedule: 'المواعيد',
    help: 'المساعدة',
    profile: 'ملفي',
    finance: 'المالية'
  };

  // Facebook-style customizable Cover Image & Collapsible Helpers
  const [customCoverImg, setCustomCoverImg] = useState<string>('');
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const coverFileInputRef = useRef<HTMLInputElement | null>(null);
  const [showSecurityToast, setShowSecurityToast] = useState(false);
  const [dismissedOfflineBanner, setDismissedOfflineBanner] = useState(false);
  const [dismissedBroadcastKey, setDismissedBroadcastKey] = useState('');
  const [showPaperExamsPanel, setShowPaperExamsPanel] = useState(false);
  const [showLessonPickerPanel, setShowLessonPickerPanel] = useState(false);
  const [paymentReminderEnabled, setPaymentReminderEnabled] = useState(false);
  const [dismissedFeeReminder, setDismissedFeeReminder] = useState(false);
  const securityToastShownRef = useRef(false);

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => {
        setPaymentReminderEnabled(s?.paymentReminderEnabled === true);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const code = student?.code;
    if (!code) {
      setCustomCoverImg('');
      return;
    }
    try {
      const saved = localStorage.getItem(`nagah_student_cover_${code}`) || '';
      setCustomCoverImg(saved);
    } catch {
      setCustomCoverImg('');
    }
  }, [student?.code]);

  // Show a gentle auto-dismissing floating security toast once (never shifts page content!)
  useEffect(() => {
    if (!isLoggedIn || isLabTrainerPreview || !student) return;
    const needsPwd = Boolean(student.mustChangePassword || student.hasPassword === false);
    if (needsPwd && !securityToastShownRef.current) {
      securityToastShownRef.current = true;
      setShowSecurityToast(true);
      const t = window.setTimeout(() => setShowSecurityToast(false), 7500);
      return () => window.clearTimeout(t);
    }
    if (!needsPwd) {
      setShowSecurityToast(false);
    }
  }, [isLoggedIn, isLabTrainerPreview, student]);

  const handleCoverFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) {
      showPortalToast('يرجى اختيار ملف صورة فقط للغلاف', 'warning');
      return;
    }
    setIsUploadingCover(true);
    try {
      const compressed = await compressImage(file, 1400, 0.8);
      if (student?.code) {
        try {
          localStorage.setItem(`nagah_student_cover_${student.code}`, compressed);
        } catch {}
      }
      setCustomCoverImg(compressed);
      // Best-effort cloud sync using existing student wall customize endpoint
      const portalToken =
        sessionStorage.getItem('nagah_student_portal_token') ||
        localStorage.getItem('nagah_student_portal_token');
      if (portalToken) {
        fetch('/api/wall/profile-customize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${portalToken}` },
          body: JSON.stringify({ coverImage: compressed })
        }).catch(() => {});
      }
      showPortalToast('تم تحديث صورة الغلاف بنجاح', 'success');
    } catch {
      showPortalToast('تعذر تجهيز صورة الغلاف', 'error');
    } finally {
      setIsUploadingCover(false);
    }
  };

  const handleResetCoverImage = () => {
    if (student?.code) {
      try {
        localStorage.removeItem(`nagah_student_cover_${student.code}`);
      } catch {}
    }
    setCustomCoverImg('');
    const portalToken =
      sessionStorage.getItem('nagah_student_portal_token') ||
      localStorage.getItem('nagah_student_portal_token');
    if (portalToken) {
      fetch('/api/wall/profile-customize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${portalToken}` },
        body: JSON.stringify({ coverImage: '' })
      }).catch(() => {});
    }
    showPortalToast('تمت استعادة الغلاف الافتراضي', 'info');
  };

  const [myPayments, setMyPayments] = useState<any[]>([]);

  // Security and Password configuration states
  const [studentPasswordInput, setStudentPasswordInput] = useState(() => (initialSession?.student ? '' : portalPrefillCreds.password));
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [requiresPassword, setRequiresPassword] = useState(true);
  const [forgotSupportInfo, setForgotSupportInfo] = useState<{ text: string; whatsappUrl?: string } | null>(null);
  const [isProfileSettingsOpen, setIsProfileSettingsOpen] = useState(false);
  const [currentPasswordForm, setCurrentPasswordForm] = useState('');
  const [portalPasswordForm, setPortalPasswordForm] = useState('');
  const [confirmPasswordForm, setConfirmPasswordForm] = useState('');
  const [mustChangePasswordOpen, setMustChangePasswordOpen] = useState(false);
  const [pwdSecuritySaving, setPwdSecuritySaving] = useState(false);
  const [pwdSecurityError, setPwdSecurityError] = useState('');
  const [pwdWhatsappNotifyUrl, setPwdWhatsappNotifyUrl] = useState('');

  // Social Link Connection States
  const [facebookUrl, setFacebookUrl] = useState('');
  const [twitterUrl, setTwitterUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [saveProfileLoading, setSaveProfileLoading] = useState(false);

  useEffect(() => {
    if (student) {
      setFacebookUrl(student.socialLinks?.facebook || '');
      setTwitterUrl(student.socialLinks?.twitter || '');
      setLinkedinUrl(student.socialLinks?.linkedin || '');
      setInstagramUrl(student.socialLinks?.instagram || '');
      setGithubUrl(student.socialLinks?.github || '');
      setYoutubeUrl(student.socialLinks?.youtube || '');
      setPortalPasswordForm('');
      setCurrentPasswordForm('');
      setConfirmPasswordForm('');
    }
  }, [student]);

  // Student live synchronization via authenticated token
  useEffect(() => {
    if (!isLoggedIn || !student?.code) return;

    const syncOnce = async () => {
      try {
        const portalToken =
          sessionStorage.getItem('nagah_student_portal_token') ||
          localStorage.getItem('nagah_student_portal_token');
        if (!portalToken) return;
        const res = await portalFetch('/api/student/session-refresh', {
          method: 'GET',
          headers: { Authorization: `Bearer ${portalToken}` }
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.success) return;
        if (data.success && data.student) {
          setStudent(prev => {
            if (!prev) return data.student;
            const cachedPhoto = localStorage.getItem('student_session_photo_' + prev.id) || localStorage.getItem('student_session_photo_' + prev.code);
            return {
              ...prev,
              ...data.student,
              photoUrl: data.student.photoUrl || cachedPhoto || prev.photoUrl
            };
          });

          if (data.badges) setBadges(data.badges);
          if (data.homeworks) setHomeworks(data.homeworks);
          if (data.exams) setExams(mergeLocalExamBackups(data.exams, student?.code));
          if (data.portalMessages) setPortalMessages(data.portalMessages);
          if (data.dailyQuota && typeof data.dailyQuota === 'object') setDailyQuota(data.dailyQuota);
        }
      } catch (e) {
        // Silent sync catch
      }
    };

    syncOnce();
  }, [isLoggedIn, student?.code]);

  // Real-time WebSocket listener for live grade / bonus / evaluation updates from the trainer
  useEffect(() => {
    if (!isLoggedIn || !student?.code) return;
    const conn = connectLabWebSocket({
      role: 'student',
      studentCode: student.code,
      studentName: student.fullName || student.name,
      branchId: student.branchId || 'branch-1',
      portalSource: 'student_portal',
      onStatusChange: setWsConnected,
      onEvent: (event, data) => {
        if (event === 'lab:init') {
          if (data?.nagahhootState) applyNagahHootState(data.nagahhootState);
          const labIsOpen = data?.labStatus?.isOpen;
          if ('externalActivity' in (data || {})) {
            const ext = data.externalActivity;
            const chNorm = String(ext?.deliveryChannel || '').toLowerCase();
            const allowedForRemotePortal =
              !ext?.examId ||
              ext?.mode === 'assignment' ||
              chNorm === 'remote_online' ||
              chNorm === 'online' ||
              chNorm === 'all' ||
              chNorm === 'both';
            const myScope = buildClientStudentScope(student, undefined, {
              isLabLan: false,
              networkScope: 'home_online',
              portalSource: 'student_portal'
            });
            setActiveExternalBroadcast(
              allowedForRemotePortal &&
              isStudentBroadcastFresh(ext, labIsOpen) &&
              doesBroadcastTargetMatchStudent(ext, myScope)
                ? ext
                : null
            );
          }
          if (labIsOpen === false) {
            setLiveLecture((prev: any) => (prev?.isLive ? { ...prev, isLive: false } : prev));
          }
          return;
        }
        if (event === 'lab:external_activity') {
          const chNorm = String(data?.deliveryChannel || '').toLowerCase();
          const allowedForRemotePortal =
            !data?.examId ||
            data?.mode === 'assignment' ||
            chNorm === 'remote_online' ||
            chNorm === 'online' ||
            chNorm === 'all' ||
            chNorm === 'both';
          const myScope = buildClientStudentScope(student, undefined, {
            isLabLan: false,
            networkScope: 'home_online',
            portalSource: 'student_portal'
          });
          setActiveExternalBroadcast(
            allowedForRemotePortal &&
            isStudentBroadcastFresh(data) &&
            doesBroadcastTargetMatchStudent(data, myScope)
              ? data
              : null
          );
          return;
        }
        if (event === 'lab:status' && data && data.isOpen === false) {
          setActiveExternalBroadcast((prev: any) => (prev && String(prev.mode || 'live') !== 'assignment' ? null : prev));
          setLiveLecture((prev: any) => (prev?.isLive ? { ...prev, isLive: false } : prev));
          return;
        }
        if (event === 'nagahhoot:state') {
          applyNagahHootState(data);
          return;
        }
        if (event === 'nagahhoot:closed') {
          applyNagahHootState({
            isActive: false,
            closedByHost: true,
            updatedAt: Number(data?.ts || Date.now())
          });
          return;
        }
        if (event === 'nagahhoot:tick' && typeof data?.timerSeconds === 'number') {
          if (data.stage && data.stage !== lastNhAppliedRef.current.stage) return;
          if (typeof data.questionIndex === 'number' && data.questionIndex !== lastNhAppliedRef.current.questionIndex) return;
          if (typeof data.questionEpoch === 'number' && data.questionEpoch !== lastNhAppliedRef.current.questionEpoch) return;
          setNagahHootTimer(data.timerSeconds);
          return;
        }
        if (event !== 'lab:exam_grade_updated' || !data) return;
        const updCode = String(data.traineeCode || '').trim().toUpperCase();
        const updId = String(data.traineeId || '').trim().toUpperCase();
        const myCode = String(student.code || '').trim().toUpperCase();
        const myId = String(student.id || '').trim().toUpperCase();
        const isForMe =
          (updCode && updCode === myCode) ||
          (updId && updId === myId);
        if (!isForMe) return;

        try { audioService.playStarSuccess(); } catch {}

        const applyUpdateToEntry = (entry: any) => ({
          ...entry,
          id: data.resultId || entry.id,
          examId: data.examId || entry.examId,
          score: data.score !== undefined ? Number(data.score) : entry.score,
          totalMarks: data.totalMarks !== undefined ? Number(data.totalMarks) : entry.totalMarks,
          percentage: data.percentage !== undefined ? Number(data.percentage) : entry.percentage,
          rating: data.rating || entry.rating,
          notes: data.notes !== undefined ? data.notes : entry.notes,
          bonusMarks: data.bonusMarks !== undefined ? Number(data.bonusMarks) : (entry.bonusMarks || 0),
          bonusNote: data.bonusNote !== undefined ? data.bonusNote : (entry.bonusNote || ''),
          trainerEvaluation: data.trainerEvaluation !== undefined ? data.trainerEvaluation : (entry.trainerEvaluation || ''),
          updatedByTrainer: true,
          reviewedByName: data.reviewedByName || entry.reviewedByName,
          lastModifiedAt: data.lastModifiedAt || new Date().toISOString(),
          answerReview: Array.isArray(data.answerReview) && data.answerReview.length > 0 ? data.answerReview : entry.answerReview
        });

        setExams(prev => {
          const idx = prev.findIndex(
            (ex: any) => String(ex.examId || ex.id) === String(data.examId) || String(ex.id) === String(data.resultId)
          );
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = applyUpdateToEntry(copy[idx]);
            return copy;
          }
          return [
            applyUpdateToEntry({
              id: data.resultId || `res-${data.examId}`,
              examId: data.examId,
              title: 'نتيجة اختبار محدثة',
              courseName: student.courseName || 'الدورة التدريبية'
            }),
            ...prev
          ];
        });

        setSelectedExamReview((prev: any) => {
          if (!prev) return prev;
          if (String(prev.examId || prev.id) === String(data.examId) || String(prev.id) === String(data.resultId)) {
            return applyUpdateToEntry(prev);
          }
          return prev;
        });

        // Also update local exam backup cache so older scores never re-appear
        try {
          const raw = localStorage.getItem('nagah_saved_exam_results_v1');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              const updatedBackup = parsed.map((item: any) => {
                if (String(item?.examId) === String(data.examId)) {
                  return {
                    ...item,
                    result: {
                      ...(item.result || {}),
                      score: data.score,
                      totalMarks: data.totalMarks,
                      percentage: data.percentage,
                      rating: data.rating,
                      bonusMarks: data.bonusMarks || 0,
                      bonusNote: data.bonusNote || '',
                      trainerEvaluation: data.trainerEvaluation || '',
                      updatedByTrainer: true,
                      answerReview: Array.isArray(data.answerReview) && data.answerReview.length > 0 ? data.answerReview : item.result?.answerReview
                    }
                  };
                }
                return item;
              });
              localStorage.setItem('nagah_saved_exam_results_v1', JSON.stringify(updatedBackup));
            }
          }
        } catch {}

        const bonusMsg = Number(data.bonusMarks) > 0 ? ` (+${data.bonusMarks} بونص ✨)` : '';
        showPortalToast(`تم تحديث درجتك وتصحيح ورقة الإجابة من المدرب إلى ${data.score}/${data.totalMarks} (${data.percentage}%)${bonusMsg}`, 'success');
      }
    });
    wsConnRef.current = conn;
    return () => {
      conn.close();
      wsConnRef.current = null;
    };
  }, [isLoggedIn, student?.id, student?.code, student?.fullName, student?.name, student?.branchId, student?.courseName, applyNagahHootState]);

  // Silent Auto-Healing: if student's server photoUrl is missing or returns 404, recover from browser cache automatically
  useEffect(() => {
    if (!isLoggedIn || !student?.id) return;
    let cancelled = false;

    const healPhotoIfNeeded = async () => {
      try {
        const portalToken =
          sessionStorage.getItem('nagah_student_portal_token') ||
          localStorage.getItem('nagah_student_portal_token');
        if (!portalToken) return;

        const cacheCandidates = [
          student.id ? localStorage.getItem('student_session_photo_' + student.id) : null,
          student.code ? localStorage.getItem('student_session_photo_' + student.code) : null
        ].filter((v): v is string => typeof v === 'string' && v.trim().length > 20);

        // Also inspect saved session snapshot if needed
        if (cacheCandidates.length === 0) {
          try {
            const saved = JSON.parse(localStorage.getItem('nagah_student_active_session') || 'null');
            const savedPhoto = saved?.student?.photoUrl || saved?.student?.photo;
            if (typeof savedPhoto === 'string' && savedPhoto.startsWith('data:image/')) {
              cacheCandidates.push(savedPhoto);
            }
          } catch {}
        }

        const cachedDataOrDrive = cacheCandidates.find(
          (c) => c.startsWith('data:image/') || c.includes('lh3.googleusercontent.com/d/')
        );
        if (!cachedDataOrDrive) return;

        const currentUrl = String(student.photoUrl || '').trim();
        let needsHeal = !currentUrl;
        if (currentUrl.startsWith('/api/media/')) {
          try {
            const headRes = await fetch(currentUrl, { method: 'HEAD' });
            if (!headRes.ok) needsHeal = true;
          } catch {
            needsHeal = true;
          }
        }

        if (!needsHeal || cancelled) return;

        const res = await portalFetch('/api/student/update-photo', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${portalToken}`
          },
          body: JSON.stringify({
            studentId: student.id,
            photoData: cachedDataOrDrive
          })
        });
        const data = await res.json().catch(() => null);
        if (!cancelled && res.ok && data?.success && data.photoUrl) {
          setStudent((prev) => (prev ? { ...prev, photoUrl: data.photoUrl } : prev));
          try {
            localStorage.setItem('student_session_photo_' + student.id, data.photoUrl);
            if (student.code) localStorage.setItem('student_session_photo_' + student.code, data.photoUrl);
            window.dispatchEvent(
              new CustomEvent('nagah_photo_updated', {
                detail: { traineeId: student.id, photoUrl: data.photoUrl }
              })
            );
          } catch {}
        }
      } catch {
        // Silent background self-heal
      }
    };

    healPhotoIfNeeded();
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, student?.id, student?.code, student?.photoUrl]);

  // Helper for normalizing Arabic numerals and phone numbers
  const normalizeDigits = (str: string): string => {
    if (!str) return '';
    const arabicNumbers = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    const persianNumbers = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    return str
      .replace(/[٠-٩]/g, d => String(arabicNumbers.indexOf(d)))
      .replace(/[۰-۹]/g, d => String(persianNumbers.indexOf(d)))
      .trim();
  };

  const cleanPhoneDigits = (phone: string): string => {
    if (!phone) return '';
    let digits = normalizeDigits(phone).replace(/\D/g, '');
    if (digits.startsWith('0020')) digits = digits.slice(4);
    else if (digits.startsWith('20') && digits.length >= 11) digits = digits.slice(2);
    return digits;
  };

  const handleStudentLogin = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!studentCodeInput.trim()) {
      setLoginError('يرجى كتابة كود الطالب أو رقم الهاتف في الخانة الأولى.');
      return;
    }
    if (!studentPasswordInput.trim()) {
      setRequiresPassword(true);
      setLoginError('🔐 لحماية حسابك: يرجى كتابة رقم الهاتف المسجل (في أول دخول) أو كلمة المرور الخاصة بك في الخانة الثانية.');
      return;
    }

    setIsLoggingIn(true);
    setLoginError('');
    setForgotSupportInfo(null);

    const rawInput = studentCodeInput.trim();
    const rawSecret = studentPasswordInput.trim();
    const normalizedInput = normalizeDigits(rawInput).toLowerCase();
    const inputDigits = cleanPhoneDigits(rawInput);
    const secretDigits = cleanPhoneDigits(rawSecret);
    const isPhone = inputDigits.length >= 8;

    // --- Layer 1: Authenticated Backend Express API ---
    try {
      const res = await portalFetch('/api/student/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          codeOrPhone: rawInput,
          password: rawSecret
        })
      });
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const data = await res.json().catch(() => null);
      const resolvedStudent = data?.student || data?.trainee;

      if (res.status === 405 || (contentType.includes('text/html') && !data)) {
        setLoginError('خطأ 405 (Method Not Allowed): الخادم الوسيط (Cloudflare Worker) يرفض طلبات POST إلى /api/student/login — يرجى توجيه مسارات /api/* في Worker إلى خادم Express أو ضبط رابط API الخلفي.');
        setIsLoggingIn(false);
        return;
      }

      if (res.ok && data && data.success && resolvedStudent) {
        const s = resolvedStudent;
        const cachedPhoto = localStorage.getItem('student_session_photo_' + s.id) || localStorage.getItem('student_session_photo_' + s.code);
        const studentObj = { ...s, photoUrl: s.photoUrl || cachedPhoto || '' };
        data.student = studentObj;

        setStudent(studentObj);
        setTrainer(data.trainer);
        setBadges(data.badges || []);
        setHomeworks(data.homeworks || []);
        setExams(mergeLocalExamBackups(data.exams || [], s.code));
        setHomeworkArchiveNotes(data.homeworkArchiveNotes || []);
        setLabSchedules(data.labSchedules || []);
        setGroupTasks(data.groupTasks || []);
        setCertificates(data.certificates || []);
        setPortalMessages(data.portalMessages || []);
        setLatestSessionSummary(data.latestSessionSummary || null);
        setLiveLecture(sanitizeStudentLiveLecture(data.liveLecture || null));
        if (data.dailyQuota && typeof data.dailyQuota === 'object') {
          setDailyQuota(data.dailyQuota);
        }

        if (data.token) {
          sessionStorage.setItem('nagah_student_portal_token', data.token);
          localStorage.setItem('nagah_student_portal_token', data.token);
        }

        resilientOfflineService.saveToCache('student', data);
        sessionStorage.setItem('nagah_student_tab_session', JSON.stringify(data));
        localStorage.setItem('nagah_student_active_session', JSON.stringify(data));
        setIsOfflineFallbackData(false);

        localStorage.setItem('student_session_code', rawInput);
        localStorage.removeItem('student_session_password');
        localStorage.setItem('nagah_last_portal', 'student');

        if (data.mustChangePassword) {
          setMustChangePasswordOpen(true);
        } else if (data.portalMessages && data.portalMessages.length > 0) {
          setActiveMessageModal(data.portalMessages[0]);
        }

        setStudentCodeInput('');
        setStudentPasswordInput('');
        setIsLoggedIn(true);
        setIsLoggingIn(false);
        return;
      }

      if (data?.requiresPassword) {
        setRequiresPassword(true);
        setLoginError(data.error || 'هذا الحساب محمي. يرجى إدخال رقم الهاتف (لأول دخول) أو كلمة المرور.');
        setIsLoggingIn(false);
        return;
      }

      if (res.status === 404 || res.status === 403 || res.status === 401 || res.status === 429) {
        setLoginError(data?.error || 'بيانات الدخول غير متطابقة. يرجى التأكد والمحاولة مجدداً.');
        setIsLoggingIn(false);
        return;
      }
    } catch (apiErr) {
      console.warn('[Student Portal] Server unreachable, checking device-local offline cache...', apiErr);
    }

    // --- Layer 2: Device-local offline fallback ONLY if two-factor matches cached phone+code ---
    const cachedData = resilientOfflineService.getFromCache('student');
    if (cachedData && cachedData.student && typeof navigator !== 'undefined' && !navigator.onLine) {
      const cCode = normalizeDigits(cachedData.student.code || '').toLowerCase();
      const cPhoneDigits = cleanPhoneDigits(cachedData.student.phone || '');
      const twoFactorOfflineOk =
        (cCode === normalizedInput && secretDigits.length >= 8 && cPhoneDigits === secretDigits) ||
        (isPhone && cPhoneDigits === inputDigits && normalizeDigits(rawSecret).toLowerCase() === cCode);
      if (twoFactorOfflineOk) {
        setStudent(cachedData.student);
        setTrainer(cachedData.trainer || null);
        setBadges(cachedData.badges || []);
        setHomeworks(cachedData.homeworks || []);
        setExams(mergeLocalExamBackups(cachedData.exams || [], cachedData.student?.code));
        setLabSchedules(cachedData.labSchedules || []);
        setGroupTasks(cachedData.groupTasks || []);
        setCertificates(cachedData.certificates || []);
        setPortalMessages(cachedData.portalMessages || []);
        setLatestSessionSummary(cachedData.latestSessionSummary || null);

        setIsOfflineFallbackData(true);
        setIsLoggedIn(true);
        setIsLoggingIn(false);
        return;
      }
    }

    setLoginError('بيانات الدخول غير صحيحة أو تعذر التحقق مع الخادم. تأكد من الكود ورقم الهاتف أو كلمة المرور.');
    setIsLoggingIn(false);
    return;
  };

  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const handleSendPortalMessage = async (msg: string) => {
    if (!student || !msg.trim()) return;
    setIsSendingMessage(true);

    const userTempMsg = {
      id: 'msg-' + Date.now(),
      senderRole: 'student',
      senderName: student.fullName,
      traineeId: student.id,
      recipientType: 'trainer',
      recipientId: (trainer as any)?.id || '',
      trainerName: trainer?.name || 'المدرب',
      message: msg.trim(),
      createdAt: new Date().toISOString()
    };

    // Immediate optimistic update so message displays in chronological order
    setPortalMessages(prev => [...prev, userTempMsg]);

    // Save to Firestore and local cache
    try {
      
      const cached = resilientOfflineService.getFromCache('student') || {};
      cached.portalMessages = [...(cached.portalMessages || []), userTempMsg];
      resilientOfflineService.saveToCache('student', cached);
    } catch {}

    try {
      const portalToken =
        sessionStorage.getItem('nagah_student_portal_token') ||
        localStorage.getItem('nagah_student_portal_token') ||
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token');
      const res = await portalFetch('/api/student/send-message', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(portalToken ? { Authorization: `Bearer ${portalToken}` } : {})
        },
        body: JSON.stringify({
          traineeId: student.id,
          message: msg.trim(),
          messageType: 'message',
          senderName: student.fullName,
          recipientType: 'trainer',
          recipientId: (trainer as any)?.id || '',
          trainerName: trainer?.name || ''
        })
      });
      const data = await res.json();
      if (data && data.success) {
        if (data.aiReply) {
          setPortalMessages(prev => [...prev, data.aiReply]);
          try {
            
          } catch {}
        }
      }
    } catch (err) {
      console.warn("Error sending message via API, persisted locally:", err);
      if (!navigator.onLine) {
        const offlineReply = {
          id: 'ai-offline-' + Date.now(),
          senderRole: 'admin',
          senderName: 'المساعد الذكي (المزامنة الذاتية)',
          traineeId: student.id,
          message: 'تم تسجيل رسالتك بنجاح محلياً وسيرد المدرب فور الاتصال بالإنترنت! 🌟',
          createdAt: new Date().toISOString()
        };
        setPortalMessages(prev => [...prev, offlineReply]);
      }
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleChangePortalPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    setPwdSecurityError('');
    const newPwd = portalPasswordForm.trim();
    if (newPwd.length < 4) {
      setPwdSecurityError('يجب أن تتكون كلمة المرور الجديدة من 4 أحرف أو أرقام على الأقل.');
      return;
    }
    if (newPwd !== confirmPasswordForm.trim()) {
      setPwdSecurityError('كلمة المرور وتأكيدها غير متطابقين.');
      return;
    }
    if (student.hasPassword && !currentPasswordForm.trim()) {
      setPwdSecurityError('يرجى إدخال كلمة المرور الحالية أو رمز الأمان المؤقت.');
      return;
    }

    setPwdSecuritySaving(true);
    try {
      const portalToken =
        sessionStorage.getItem('nagah_student_portal_token') ||
        localStorage.getItem('nagah_student_portal_token') ||
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token');
      const res = await portalFetch('/api/student/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(portalToken ? { Authorization: `Bearer ${portalToken}` } : {})
        },
        body: JSON.stringify({
          traineeId: student.id,
          currentPassword: currentPasswordForm.trim() || student.phone || '',
          newPassword: newPwd
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const updatedStudent = {
          ...student,
          ...(data.student || {}),
          hasPassword: true,
          mustChangePassword: false
        };
        setStudent(updatedStudent);
        setCurrentPasswordForm('');
        setPortalPasswordForm('');
        setConfirmPasswordForm('');
        setPwdWhatsappNotifyUrl(data.whatsappNotifyUrl || '');
        setMustChangePasswordOpen(false);
        showPortalToast(data.message || '🔐 تم تأمين حسابك وإرسال إشعار الأمان لولي الأمر والإدارة!', 'success');
      } else {
        setPwdSecurityError(data.error || 'تعذر تحديث كلمة المرور');
      }
    } catch {
      setPwdSecurityError('حدث خطأ في الاتصال بالخادم');
    } finally {
      setPwdSecuritySaving(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;

    const newPwd = portalPasswordForm.trim();
    if (newPwd) {
      if (newPwd.length < 4) {
        showPortalToast('يجب أن تتكون كلمة المرور الجديدة من 4 أحرف أو أرقام على الأقل.', 'warning');
        return;
      }
      if (newPwd !== confirmPasswordForm.trim()) {
        showPortalToast('كلمة المرور وتأكيدها غير متطابقين.', 'warning');
        return;
      }
      if (student.hasPassword && !currentPasswordForm.trim()) {
        showPortalToast('يرجى كتابة كلمة المرور الحالية قبل تعيين كلمة مرور جديدة.', 'warning');
        return;
      }
    }

    setSaveProfileLoading(true);
    try {
      const portalToken =
        sessionStorage.getItem('nagah_student_portal_token') ||
        localStorage.getItem('nagah_student_portal_token') ||
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token');
      const res = await portalFetch('/api/student/update-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(portalToken ? { Authorization: `Bearer ${portalToken}` } : {})
        },
        body: JSON.stringify({
          traineeId: student.id,
          currentPassword: currentPasswordForm.trim() || undefined,
          portalPassword: newPwd || undefined,
          socialLinks: {
            facebook: facebookUrl,
            twitter: twitterUrl,
            linkedin: linkedinUrl,
            instagram: instagramUrl,
            github: githubUrl,
            youtube: youtubeUrl
          }
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStudent(prev => (prev ? { ...prev, ...(data.student || {}) } : data.student));
        setCurrentPasswordForm('');
        setPortalPasswordForm('');
        setConfirmPasswordForm('');
        if (data.whatsappNotifyUrl) {
          setPwdWhatsappNotifyUrl(data.whatsappNotifyUrl);
        }
        setIsProfileSettingsOpen(false);
        showPortalToast(data.alertNotice || '🎉 تم تحديث بيانات الحساب الشخصي وتأمين البوابة بنجاح!', 'success');
      } else {
        showPortalToast(data.error || 'تعذر حفظ الملف الشخصي، يرجى التحقق من كلمة المرور الحالية', 'error');
      }
    } catch (err) {
      console.error("Error updating profile:", err);
      showPortalToast('حدث خطأ أثناء حفظ الملف الشخصي', 'error');
    } finally {
      setSaveProfileLoading(false);
    }
  };

  // Image / Multi-page File Input Change with auto-compression
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files);
    
    // Check for video
    const videoFile = fileList.find(f => f.type.startsWith('video/'));
    if (videoFile) {
      setMediaType('video');
      setSelectedVideoName(videoFile.name);
      const reader = new FileReader();
      reader.onload = () => {
        const res = reader.result as string;
        setSelectedImageBase64(res);
        setSelectedPages([{ id: 'page-' + Date.now(), base64: res, name: videoFile.name }]);
      };
      reader.readAsDataURL(videoFile);
      return;
    }

    // Multiple Images/Pages handler (strict max 4 pages per homework to protect AI quota)
    const maxPagesAllowed = hwQuota?.maxPages || 4;
    const slotsLeft = Math.max(0, maxPagesAllowed - selectedPages.length);
    if (slotsLeft <= 0) {
      showPortalToast(`الحد الأقصى للواجب الواحد هو ${maxPagesAllowed} صفحات واضحة فقط.`, 'warning');
      e.target.value = '';
      return;
    }
    const trimmedFiles = fileList.slice(0, slotsLeft);
    if (fileList.length > slotsLeft) {
      showPortalToast(`تم اختيار أول ${slotsLeft} صفحات فقط (الحد الأقصى ${maxPagesAllowed} صفحات للواجب الواحد).`, 'warning');
    }

    setMediaType(trimmedFiles.length > 1 || selectedPages.length > 0 ? 'multi_image' : 'image');
    setSelectedVideoName(null);

    const newPages: { id: string; base64: string; name?: string }[] = [];
    const totalExpectedCount = selectedPages.length + trimmedFiles.length;
    const targetMaxDim = totalExpectedCount >= 4 ? 900 : 1080;
    const targetQuality = totalExpectedCount >= 4 ? 0.58 : 0.68;

    for (let i = 0; i < trimmedFiles.length; i++) {
      const file = trimmedFiles[i];
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });
      if (!base64) continue;

      try {
        const compressed = await compressImage(base64, targetMaxDim, targetMaxDim, targetQuality);
        newPages.push({ id: `page-${Date.now()}-${i}-${Math.random().toString(36).substr(2, 4)}`, base64: compressed, name: file.name });
      } catch {
        newPages.push({ id: `page-${Date.now()}-${i}-${Math.random().toString(36).substr(2, 4)}`, base64, name: file.name });
      }
    }

    setSelectedPages(prev => [...prev, ...newPages]);
    if (newPages.length > 0 && !selectedImageBase64) {
      setSelectedImageBase64(newPages[0].base64);
    }
  };

  const handleRemovePage = (id: string) => {
    setSelectedPages(prev => {
      const filtered = prev.filter(p => p.id !== id);
      if (filtered.length === 0) {
        setSelectedImageBase64(null);
        setMediaType('image');
      } else {
        setSelectedImageBase64(filtered[0].base64);
      }
      return filtered;
    });
  };

  // Start Camera Capture
  const startCamera = async (facingOverride?: 'environment' | 'user', qualityOverride?: 'hd' | 'standard') => {
    setIsCameraActive(true);
    const fMode = facingOverride || cameraFacing;
    const qMode = qualityOverride || captureQuality;
    const idealW = qMode === 'hd' ? 1920 : 1280;
    const idealH = qMode === 'hd' ? 1080 : 720;
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: fMode, width: { ideal: idealW }, height: { ideal: idealH } }
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      showPortalToast('تعذر فتح الكاميرا: يرجى السماح بالوصول للكاميرا أو اختيار صورة من المعرض.', 'warning');
      setIsCameraActive(false);
    }
  };

  const capturePhoto = async () => {
    const maxPagesAllowed = hwQuota?.maxPages || 4;
    if (selectedPages.length >= maxPagesAllowed) {
      showPortalToast(`الحد الأقصى للواجب الواحد هو ${maxPagesAllowed} صفحات واضحة فقط.`, 'warning');
      stopCamera();
      return;
    }
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || (captureQuality === 'hd' ? 1920 : 1280);
      canvas.height = video.videoHeight || (captureQuality === 'hd' ? 1080 : 720);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        if (captureDocFilter) {
          ctx.filter = 'grayscale(1) contrast(1.45) brightness(1.06)';
        }
        if (captureMirror) {
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        ctx.restore();
        const dataUrl = canvas.toDataURL('image/jpeg', captureQuality === 'hd' ? 0.92 : 0.8);
        let finalData = dataUrl;
        try {
          finalData = await compressImage(
            dataUrl,
            captureQuality === 'hd' ? 1440 : 1080,
            captureQuality === 'hd' ? 1440 : 1080,
            captureQuality === 'hd' ? 0.78 : 0.68
          );
        } catch {}

        const newPageItem = {
          id: `page-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          base64: finalData,
          name: `صفحة مصورة ${selectedPages.length + 1}`
        };

        setSelectedPages(prev => [...prev, newPageItem]);
        setSelectedImageBase64(finalData);
        setMediaType(selectedPages.length >= 1 ? 'multi_image' : 'image');
      }
      // Stop tracks
      const stream = video.srcObject as MediaStream;
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      setIsCameraActive(false);
    }
  };

  const handleTimedPortalCapture = () => {
    if (captureCountdown > 0) return;
    if (captureTimerSec === 0) {
      capturePhoto();
      return;
    }
    setCaptureCountdown(captureTimerSec);
    let left = captureTimerSec;
    const iv = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        window.clearInterval(iv);
        setCaptureCountdown(0);
        capturePhoto();
      } else {
        setCaptureCountdown(left);
      }
    }, 1000);
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setIsCameraActive(false);
  };

  // Submit Homework Action (Supports Multi-Page, Audio, Lesson Title, and conceptual summary evaluation)
  const handleSubmitHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;

    const taskTitle = customTaskTitle.trim() || selectedTaskTitle;
    let pagesList = selectedPages.length > 0
      ? selectedPages.map(p => p.base64)
      : (selectedImageBase64 ? [selectedImageBase64] : []);

    if (pagesList.length === 0 && !studentNotes.trim()) {
      showPortalToast('يرجى رفع أو تصوير ورقة أو أكثر للواجب أو كتابة نص الإجابة ليقوم الذكاء الاصطناعي بتصحيحها.', 'warning');
      return;
    }

    setIsSubmittingHomework(true);
    setSubmitSuccessMsg('');
    setSpeedBadgeWonAlert(false);

    try {
      // Adaptive multi-page payload optimization so even 7-12 pages upload swiftly on slow mobile connections
      if (pagesList.length > 1) {
        const totalChars = pagesList.reduce((acc, p) => acc + (p?.length || 0), 0);
        if (totalChars > 1_200_000 || pagesList.length >= 4) {
          const perPageDim = pagesList.length >= 6 ? 760 : 900;
          const perPageQ = pagesList.length >= 6 ? 0.5 : 0.6;
          pagesList = await Promise.all(
            pagesList.map(async (pg) => {
              if (!pg || !pg.startsWith('data:image')) return pg;
              try {
                return await compressImage(pg, perPageDim, perPageDim, perPageQ);
              } catch {
                return pg;
              }
            })
          );
        }
      }

      const portalToken =
        sessionStorage.getItem('nagah_student_portal_token') ||
        localStorage.getItem('nagah_student_portal_token') ||
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token');

      const controller = new AbortController();
      const uploadTimeoutId = setTimeout(() => controller.abort(), 90000);

      const res = await portalFetch('/api/student/submit-homework', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(portalToken ? { Authorization: `Bearer ${portalToken}` } : {})
        },
        signal: controller.signal,
        body: JSON.stringify({
          traineeId: student.id,
          taskTitle,
          lessonName: selectedLessonName,
          pagesBase64: pagesList,
          mediaBase64: pagesList[0] || selectedImageBase64,
          mediaType: pagesList.length > 1 ? 'multi_image' : mediaType,
          studentNotes,
          studentGrade: student.grade || student.stage || student.schoolGrade,
          courseName: student.courseName,
          courseId: student.courseId,
          groupId: student.groupId
        })
      });
      clearTimeout(uploadTimeoutId);

      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }

      if (!res.ok || !data.success) {
        if (res.status === 413) {
          showPortalToast('حجم الصور المرفوعة كبير جداً. يرجى تقليل عدد الصور أو التقاطها بدقة أقل والمحاولة مجدداً.', 'warning');
          return;
        }
        if (res.status >= 400 && res.status < 500) {
          const serverMsg = data?.error || (res.status === 401 ? 'انتهت جلسة الطالب، يرجى تسجيل الخروج والدخول مجدداً.' : 'تعذر إرسال الواجب، يرجى مراجعة البيانات.');
          showPortalToast(serverMsg, data?.alreadySubmitted ? 'warning' : 'error');
          return;
        }
        throw new Error(data?.error || `Server error (${res.status})`);
      }

      if (data.quotaInfo) {
        setHwQuota(data.quotaInfo);
      }
      setLastSubmissionResult(data.submission);
      if (data.cachedDuplicate) {
        showPortalToast(data.message || 'تم استرجاع نتيجة نفس الواجب دون استهلاك حصتك اليومية.', 'info');
        setSubmitSuccessMsg(data.message || 'تم استرجاع نتيجة تصحيح نفس الواجب المحفوظة مسبقاً دون استهلاك أي حصة ✅');
        return;
      }
      setHomeworks(prev => [data.submission, ...prev]);

      if (data.newTotalPoints) {
        setStudent(prev => prev ? { ...prev, totalPoints: data.newTotalPoints, points: data.newTotalPoints } : null);
      }

      if (data.speedBadgeAwarded) {
        setSpeedBadgeWonAlert(true);
        // Refresh badges list
        setBadges(prev => [
          {
            id: 'badge-sp-' + Date.now(),
            traineeId: student.id,
            badgeTitle: '⚡ وسام السرعة البرقية (أول تسليم للواجب)',
            category: 'educational',
            points: 25,
            icon: '⚡',
            awardedAt: new Date().toISOString(),
            awardedBy: 'ذكاء النظام'
          },
          ...prev
        ]);
      }

      setSubmitSuccessMsg(`🎉 تم فحص وتصحيح الواجب (${pagesList.length || 1} صفحة) بالذكاء الاصطناعي بنتيجة (${data.submission.grade}/${data.submission.maxGrade || 100}) ورصد +${data.submission.pointsAwarded || 20} نقطة بنجاح!`);
      // Reset form media
      setSelectedImageBase64(null);
      setSelectedPages([]);
      setSelectedVideoName(null);
      setStudentNotes('');
      setCustomTaskTitle('');

      // Auto scroll to result card
      setTimeout(() => {
        document.getElementById('ai-submission-result-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 200);
    } catch (err: any) {
      console.warn('Network issue during submit homework, storing offline action:', err);
      // Only enqueue to offline storage if payload fits safely (<1.5MB) and failure was genuinely network/5xx
      try {
        const approxSize = pagesList.reduce((acc, p) => acc + (p?.length || 0), 0);
        if (approxSize < 1_500_000) {
          resilientOfflineService.enqueueAction({
            url: '/student/submit-homework',
            method: 'POST',
            body: {
              traineeId: student.id,
              taskTitle,
              lessonName: selectedLessonName,
              pagesBase64: pagesList,
              mediaBase64: pagesList[0] || selectedImageBase64,
              mediaType: pagesList.length > 1 ? 'multi_image' : mediaType,
              studentNotes
            },
            description: `تسليم واجب (${pagesList.length} ورقة/صفحة): ${taskTitle}`
          });
        }
      } catch (qErr) {
        console.warn('Queue enqueue warning:', qErr);
      }

      showPortalToast('تعذر الاتصال بالخادم مؤقتاً، يرجى إعادة المحاولة للتصحيح الفوري بالذكاء الاصطناعي.', 'error');
    } finally {
      setIsSubmittingHomework(false);
    }
    return;
  };

  const isSuspended = Boolean(
    student?.status === 'dropped' ||
    student?.status === 'suspended' ||
    student?.status === 'inactive' ||
    student?.status === 'stopped' ||
    student?.status === 'متوقف' ||
    student?.status === 'منسحب'
  );

  const studentGender = isLoggedIn && student ? detectStudentGender(student) : 'neutral';
  const studentPortalShellClass = getPortalShellClass(studentGender);
  const studentAccentBorder =
    studentGender === 'female'
      ? 'border-pink-200/80 dark:border-pink-500/25'
      : studentGender === 'male'
      ? 'border-sky-200/80 dark:border-sky-500/25'
      : 'border-slate-200/90 dark:border-slate-800';

  return (
    <div className={`${studentPortalShellClass} fixed inset-0 w-full h-[100dvh] max-h-[100dvh] text-slate-900 dark:text-slate-100 flex flex-col font-sans overflow-hidden`} dir="rtl">
      {/* SLIM CONSOLIDATED TOP HEADER (Single-row: Identity + Countdown/Stats + Logo & Actions) */}
      <header className={`h-14 bg-white/92 dark:bg-slate-900/90 backdrop-blur-xl border-b ${studentAccentBorder} px-2.5 sm:px-4 xl:px-6 shrink-0 z-40 shadow-xs safe-top flex items-center`}>
        <div className="max-w-[1440px] w-full mx-auto flex items-center justify-between gap-2 min-w-0">

          {/* Right Zone: Home/Back + Student Photo & Name/Code/Trainer (or Brand when logged out) */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink">
            {isLabTrainerPreview && onReturnToLab ? (
              <button
                type="button"
                onClick={onReturnToLab}
                className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1 transition-colors shrink-0 cursor-pointer shadow-xs whitespace-nowrap"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>العودة للمعمل</span>
              </button>
            ) : (
              <div className="relative shrink-0 select-none" aria-label="النجاح للتدريب والاستشارات">
                <LogoUpdateProgressRing size={40} strokeWidth={2.2}>
                  <div className="w-9 h-9 rounded-full bg-white p-0.5 border border-amber-300/80 shadow-xs overflow-hidden flex items-center justify-center">
                    <img src="/logo.png" alt="النجاح للتدريب والاستشارات" className="w-full h-full object-contain rounded-full" />
                  </div>
                </LogoUpdateProgressRing>
              </div>
            )}

            {isLoggedIn && student ? (
              <div className="flex items-center gap-2 min-w-0">
                <div className="relative shrink-0">
                  <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-amber-400 bg-amber-100 text-amber-900 font-black flex items-center justify-center text-sm relative shadow-xs">
                    <span>{student.fullName?.slice(0, 1) || 'ط'}</span>
                    {student.photoUrl && (
                      <img
                        src={student.photoUrl}
                        alt={student.fullName}
                        referrerPolicy="no-referrer"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    )}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h1 className="font-black text-xs sm:text-[13px] text-slate-900 dark:text-slate-100 truncate leading-tight">
                      {student.fullName}
                    </h1>
                    <span className="hidden sm:inline-block font-mono font-bold text-[10px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/20 border border-amber-200 dark:border-amber-500/30 px-1.5 py-0.5 rounded-md shrink-0 tabular-nums">
                      {student.code}
                    </span>
                    {isSuspended && (
                      <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 shrink-0">متوقف</span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate leading-tight mt-0.5">
                    {student.courseName || 'الدورة التدريبية'}
                    {student.groupName ? ` · ${student.groupName}` : ''}
                    {trainer?.name ? ` · ${trainer.name}` : ''}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 min-w-0">
                <LogoUpdateProgressRing size={38} strokeWidth={2.5}>
                  <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-slate-800 p-0.5 border border-amber-300/60 flex items-center justify-center overflow-hidden shrink-0">
                    <img src="/logo.png" alt="النجاح" className="w-full h-full object-contain" />
                  </div>
                </LogoUpdateProgressRing>
                <div className="min-w-0">
                  <h1 className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100 truncate">بوابة الطالب — النجاح</h1>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">النجاح للتدريب والاستشارات</p>
                </div>
              </div>
            )}
          </div>

          {/* Center Zone (Desktop): Live Countdown + Points + Badges (No duplicate row below!) */}
          {isLoggedIn && student && (
            <div className="hidden lg:flex items-center gap-2 shrink-0">
              {!isSuspended && student.groupDetails && (
                <NextLectureWidget groupDetails={student.groupDetails} variant="compact" />
              )}
              <div className="flex items-center gap-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-xl text-[11px] font-bold tabular-nums whitespace-nowrap">
                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300" title="النقاط الأساسية">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 shrink-0" />
                  <strong className="font-black">{student.totalPoints || 0}</strong>
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 hidden xl:inline">نقطة</span>
                </span>
                <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">|</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300" title="الأوسمة والشهادات">
                  <Trophy className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <strong className="font-black">{badges.length + certificates.length}</strong>
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 hidden xl:inline">وسام</span>
                </span>
                {dailyQuota && !isLabTrainerPreview && Number.isFinite(dailyQuota.dailyMinutesBudget) && (
                  <>
                    <span className="text-slate-300 dark:text-slate-600 hidden xl:inline" aria-hidden="true">|</span>
                    <span
                      className="hidden xl:inline-flex items-center gap-1 text-sky-700 dark:text-sky-300"
                      title={`الرصيد اليومي المريح: متبقي ${Math.max(0, Number(dailyQuota.remainingMinutes ?? 0))} دقيقة من ${dailyQuota.dailyMinutesBudget}`}
                    >
                      <Clock className="w-3 h-3 shrink-0" />
                      <strong className="font-black">{Math.max(0, Number(dailyQuota.remainingMinutes ?? 0))}د</strong>
                    </span>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Left Zone: Action Icons + Brand Logo */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {isLoggedIn && !isLabTrainerPreview && (
              <>
                <button
                  type="button"
                  onClick={() => setIsVoiceSummaryModalOpen(true)}
                  className="px-2 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-xs transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  title="ملخص فويس للمحاضرة"
                >
                  <Mic className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden xl:inline">ملخص فويس</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsProfileSettingsOpen(true)}
                  className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                  title="تأمين الحساب والإعدادات"
                >
                  <Settings className="w-4 h-4" />
                </button>
              </>
            )}

            <ThemeQuickSwitcher />

            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="w-8 h-8 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-300/70 dark:border-amber-500/30 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              title="دليل وتعليمات الطالب"
              aria-label="المساعدة"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {isLoggedIn && !isLabTrainerPreview && (
              <button
                type="button"
                onClick={() => {
                  setIsNotificationsOpen(true);
                  const sid = student?.id || student?.code;
                  if (sid) {
                    setIsLoadingStudentNotifs(true);
                    portalFetch(`/api/public/student-notifications/${encodeURIComponent(sid)}`, { cache: 'no-store' })
                      .then((r) => (r.ok ? r.json() : null))
                      .then((d) => {
                        if (d && Array.isArray(d.notifications)) setStudentNotifications(d.notifications);
                      })
                      .catch(() => {})
                      .finally(() => setIsLoadingStudentNotifs(false));
                  }
                }}
                className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-amber-600 dark:text-amber-400 relative transition-colors cursor-pointer"
                title="الإشعارات والتنبيهات"
              >
                <Bell className="w-4 h-4" />
                {(() => {
                  const needsPwdAlert = Boolean(student && (student.mustChangePassword || student.hasPassword === false));
                  const totalBadge = portalMessages.length + (needsPwdAlert ? 1 : 0);
                  return totalBadge > 0 ? (
                    <span className={`absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full text-white text-[9px] font-black flex items-center justify-center tabular-nums ${needsPwdAlert ? 'bg-amber-500 text-slate-950' : 'bg-rose-500'}`}>
                      {totalBadge > 9 ? '9+' : totalBadge}
                    </span>
                  ) : null;
                })()}
              </button>
            )}

            {isLoggedIn && !isLabTrainerPreview && (
              <button
                type="button"
                onClick={handleLogout}
                className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-600/20 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                title="تسجيل الخروج"
                aria-label="تسجيل الخروج"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden 2xl:inline">خروج</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {isLabTrainerPreview && labTrainerPreview && (
        <div className="bg-emerald-50 dark:bg-emerald-950/50 border-b border-emerald-200 dark:border-emerald-800/60 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-200">
            <span>🎓 وضع المدرب داخل المعمل: {labTrainerPreview.trainer.name} ({labTrainerPreview.trainer.code}) — معاينة معزولة</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {Array.isArray(labTrainerPreview.previewStudents) && labTrainerPreview.previewStudents.length > 0 && (
              <select
                value={student?.id || ''}
                disabled={previewSwitching}
                onChange={(e) => handleSwitchPreviewStudent(e.target.value)}
                className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-slate-900 dark:text-white font-bold text-xs focus:outline-none"
              >
                {labTrainerPreview.previewStudents.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.fullName} ({st.code}){st.groupName ? ` — ${st.groupName}` : ''}
                  </option>
                ))}
              </select>
            )}
            {onReturnToLab && (
              <button
                type="button"
                onClick={onReturnToLab}
                className="px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs cursor-pointer"
              >
                العودة للمعمل
              </button>
            )}
          </div>
        </div>
      )}

      {/* Floating Security, Offline, WhatsApp & Broadcast Toasts (Direct children of root — NEVER clipped behind cover!) */}
      {isLoggedIn && !dismissedOfflineBanner && (!isOnline || isOfflineFallbackData || failoverActive) && (
        <div className="fixed top-[62px] left-3 right-3 sm:right-auto sm:left-4 sm:max-w-sm z-[99985] rounded-2xl bg-amber-500/95 backdrop-blur-md border border-amber-300 text-slate-950 px-3.5 py-2.5 shadow-xl flex items-center justify-between gap-2 text-xs font-bold">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {!isOnline || isOfflineFallbackData
                ? 'وضع عدم الاتصال — يتم عرض آخر بيانات محفوظة'
                : `اتصال عبر خادم بديل (${activeServer})`}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                resilientOfflineService.processSyncQueue().then(() => {
                  const left = resilientOfflineService.getQueue().length;
                  setQueueCount(left);
                  showPortalToast(`تمت محاولة المزامنة. المتبقي: ${left}`, left === 0 ? 'success' : 'info');
                });
              }}
              className="px-2 py-1 rounded-lg bg-slate-950 text-amber-300 text-[10px] font-black cursor-pointer whitespace-nowrap"
            >
              مزامنة
            </button>
            <button
              type="button"
              onClick={() => setDismissedOfflineBanner(true)}
              aria-label="إغلاق"
              className="p-1 rounded-lg hover:bg-black/15 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {isLoggedIn && showSecurityToast && !isLabTrainerPreview && student && (student.mustChangePassword || student.hasPassword === false) && (
        <div className="fixed top-[62px] left-3 right-3 sm:right-auto sm:left-4 sm:max-w-sm z-[99990] rounded-2xl bg-amber-50/97 dark:bg-amber-950/95 backdrop-blur-md border border-amber-400 dark:border-amber-500/70 p-3 shadow-2xl flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-black text-amber-950 dark:text-amber-50 truncate">
                حسابك يعمل بالدخول المبدئي
              </p>
              <p className="text-[10px] font-semibold text-amber-900/80 dark:text-amber-200/85 truncate">
                اضغط لتعيين كلمة مرور خاصة بك
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowSecurityToast(false);
                setMustChangePasswordOpen(true);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[10px] cursor-pointer whitespace-nowrap"
            >
              تأمين
            </button>
            <button
              type="button"
              onClick={() => setShowSecurityToast(false)}
              aria-label="إغلاق"
              className="p-1 rounded-lg text-amber-800 dark:text-amber-200 hover:bg-amber-200/50 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {isLoggedIn && pwdWhatsappNotifyUrl && (
        <div className="fixed top-[62px] left-3 right-3 sm:right-auto sm:left-4 sm:max-w-sm z-[99989] rounded-2xl bg-emerald-50/97 dark:bg-emerald-950/95 backdrop-blur-md border border-emerald-400 p-3 shadow-xl flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-emerald-900 dark:text-emerald-100 truncate">
            تم تأمين كلمة المرور بنجاح
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={pwdWhatsappNotifyUrl}
              target="_blank"
              rel="noreferrer"
              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[10px] whitespace-nowrap"
            >
              إبلاغ ولي الأمر
            </a>
            <button
              type="button"
              onClick={() => setPwdWhatsappNotifyUrl('')}
              aria-label="إغلاق"
              className="p-1 rounded-lg text-emerald-700 dark:text-emerald-200 hover:bg-emerald-200/50 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ACTIVE LIVE EXTERNAL CHALLENGE OR LAB INTERACTIVE EXAM BANNER (Direct child of root) */}
      {isLoggedIn && activeExternalBroadcast && doesBroadcastTargetMatchStudent(activeExternalBroadcast, studentScopeMemo) && (() => {
        const bcKey = `${activeExternalBroadcast.examId || ''}:${activeExternalBroadcast.gamePin || ''}:${activeExternalBroadcast.title || ''}`;
        if (dismissedBroadcastKey === bcKey) return null;
        return (
          <div className="fixed top-[62px] left-3 right-3 sm:right-auto sm:left-4 sm:max-w-md z-[99988]">
            <button
              type="button"
              onClick={() => setDismissedBroadcastKey(bcKey)}
              aria-label="إغلاق التنبيه"
              className="absolute top-2.5 left-2.5 z-10 p-1 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            {activeExternalBroadcast.platform === 'NagahExam' || activeExternalBroadcast.examId ? (
              <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-indigo-950 border-2 border-emerald-400 rounded-2xl p-4 pl-9 shadow-2xl relative overflow-hidden animate-fadeIn text-white space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/25 border border-emerald-400 flex items-center justify-center text-xl shadow-lg shrink-0">
                      📝
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 font-black text-[10px]">
                          {(activeExternalBroadcast as any).deliveryChannel === 'remote_online'
                            ? 'اختبار مباشر عن بُعد'
                            : activeExternalBroadcast.mode === 'assignment'
                            ? 'اختبار منزلي'
                            : 'اختبار مباشر الآن'}
                        </span>
                      </div>
                      <h3 className="text-xs sm:text-sm font-black text-white mt-0.5 truncate">
                        {activeExternalBroadcast.title || 'اختبار تفاعلي مرسل من المدرب'}
                      </h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeExternalBroadcast.examId) {
                        setActiveExamOverlayId(activeExternalBroadcast.examId);
                      }
                    }}
                    className="px-3.5 py-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <span>دخول الاختبار</span>
                    <ArrowRight className="w-3.5 h-3.5 rotate-180" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-gradient-to-r from-purple-950 via-indigo-900 to-purple-900 border-2 border-purple-400 rounded-3xl p-5 sm:p-6 shadow-2xl relative overflow-hidden animate-fadeIn text-white space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-purple-600/80 border border-purple-400 flex items-center justify-center text-2xl shadow-lg shrink-0">
                      🎮
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-black text-[10px] uppercase">
                          بث مباشر نشط الآن
                        </span>
                        <span className="text-xs bg-purple-500/40 text-purple-200 px-2 py-0.5 rounded-md font-bold">
                          {activeExternalBroadcast.platform || 'Kahoot'}
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-black text-white mt-1">
                        {activeExternalBroadcast.title || 'مسابقة كاهوت تفاعلية أطلقها المعلم الآن!'}
                      </h3>
                    </div>
                  </div>
                  {activeExternalBroadcast.gamePin && (
                    <div className="flex items-center gap-2 bg-purple-950/90 border border-purple-400/50 px-4 py-2 rounded-2xl">
                      <span className="text-xs text-purple-300 font-bold">كود اللعبة (PIN):</span>
                      <span className="font-mono text-xl sm:text-2xl font-black text-amber-300 tracking-widest">
                        {activeExternalBroadcast.gamePin}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(activeExternalBroadcast.gamePin || '');
                          setCopiedBroadcastPin(true);
                          setTimeout(() => setCopiedBroadcastPin(false), 2000);
                        }}
                        className="px-2.5 py-1 bg-purple-800 hover:bg-purple-700 rounded-xl text-xs font-bold transition-all text-purple-200 cursor-pointer flex items-center gap-1"
                        title="نسخ الكود"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copiedBroadcastPin ? 'تم النسخ ✓' : 'نسخ'}</span>
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-purple-800/60">
                  <div className="text-xs text-purple-200 flex items-center gap-1.5 flex-wrap">
                    <span>اسمك الإنجليزي للنسخ:</span>
                    <strong dir="ltr" className="text-amber-300 bg-purple-950/90 px-2.5 py-1 rounded-lg border border-purple-700/60 font-mono font-black">
                      {studentEnglishName}
                    </strong>
                    <button
                      type="button"
                      onClick={copyStudentEnglishName}
                      className="px-2.5 py-1 bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-400/40 text-emerald-200 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>نسخ الاسم الإنجليزي</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        copyStudentEnglishName();
                        setIsEmbeddedExternalModalOpen(true);
                      }}
                      className="px-4 py-2 bg-purple-800/90 hover:bg-purple-700 text-white font-bold text-xs rounded-xl transition-all border border-purple-400/40 flex items-center gap-1.5 cursor-pointer shadow-md"
                    >
                      <span>📱 تشغيل داخل الصفحة</span>
                    </button>
                    <a
                      href={
                        (activeExternalBroadcast.platform || '').toLowerCase().includes('kahoot')
                          ? (activeExternalBroadcast.gamePin ? `https://kahoot.it/?pin=${activeExternalBroadcast.gamePin}` : 'https://kahoot.it')
                          : (activeExternalBroadcast.platform || '').toLowerCase().includes('quizizz')
                          ? (activeExternalBroadcast.gamePin ? `https://quizizz.com/join?gc=${activeExternalBroadcast.gamePin}` : 'https://quizizz.com/join')
                          : (activeExternalBroadcast.platform || '').toLowerCase().includes('classpoint')
                          ? (activeExternalBroadcast.url || 'https://www.classpoint.app')
                          : activeExternalBroadcast.url || 'https://www.classpoint.app'
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={copyStudentEnglishName}
                      className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/30 hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <span>🚀 انسخ اسمي الإنجليزي وافتح المسابقة</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain max-w-[1440px] w-full mx-auto px-2.5 sm:px-4 md:px-5 xl:px-7 py-2.5 sm:py-3.5 md:py-4 pb-20 md:pb-8 space-y-3 sm:space-y-4 custom-scrollbar">
        {/* PUBLIC CHALLENGE LANDING OR LOGIN FORM SECTION */}
        {activeChallengeId && !bypassChallengeLanding && !isLoggedIn ? (
          <div className="max-w-3xl mx-auto my-2">
            <PublicQuizChallengeLanding
              taskId={activeChallengeId}
              onGoToPortal={() => setBypassChallengeLanding(true)}
              onBack={onBack}
            />
          </div>
        ) : !isLoggedIn ? (
          <div className="max-w-md mx-auto my-6 sm:my-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
            <div className="text-center space-y-2">
              <div className="flex justify-center">
                <LogoUpdateProgressRing size={74} strokeWidth={3}>
                  <div className="w-16 h-16 rounded-full bg-white dark:bg-slate-800 p-0.5 border border-amber-300/80 shadow-sm overflow-hidden flex items-center justify-center">
                    <img src="/logo.png" alt="مركز النجاح" className="w-full h-full object-contain rounded-full" />
                  </div>
                </LogoUpdateProgressRing>
              </div>
              <h2 className="text-lg font-black text-slate-900 dark:text-slate-100">تسجيل دخول الطالب</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                أدخل كود الطالب وكلمة المرور (أو رقم الهاتف لأول مرة)
              </p>
            </div>

            {urlPrefillCode && (
              <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-black">
                    {isQrCheckinIntent
                      ? `تمت قراءة كود البطاقة الذكية (${urlPrefillCode}) بنجاح`
                      : `تم تعبئة كود الطالب (${urlPrefillCode}) من رابط الكارنيه`}
                  </p>
                  <p className="text-[11px] opacity-90 mt-0.5">
                    أدخل رقم الهاتف المسجل أو كلمة المرور الخاصة بك للدخول الآمن إلى بوابة الطالب.
                  </p>
                </div>
              </div>
            )}

            {loginError && (
              <div className="space-y-2">
                <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{loginError}</span>
                </div>
              </div>
            )}

            {forgotSupportInfo && (
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs space-y-2">
                <p className="font-bold">{forgotSupportInfo.text}</p>
                {forgotSupportInfo.whatsappUrl && (
                  <a
                    href={forgotSupportInfo.whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px]"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>مراسلة الإدارة لطلب رمز الأمان 📲</span>
                  </a>
                )}
              </div>
            )}

            <div role="presentation" className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  كود الطالب (أو رقم الهاتف) *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                  <input
                    type="text"
                    name="nagah_entry_field_a"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    aria-autocomplete="none"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    data-bwignore="true"
                    data-form-type="other"
                    value={studentCodeInput}
                    onChange={(e) => setStudentCodeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleStudentLogin();
                      }
                    }}
                    placeholder="اكتب كود الطالب الخاص بك (مثال: A01)..."
                    className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-2xl pr-9 pl-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 font-mono shadow-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex justify-between">
                  <span>رقم الهاتف المسجل (لأول دخول) أو كلمة المرور *</span>
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">
                    🔒 مطلوب للحماية
                  </span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-amber-500 absolute right-3 top-3" />
                  <input
                    type="text"
                    name="nagah_entry_field_b"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-autocomplete="none"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    data-bwignore="true"
                    data-form-type="other"
                    value={studentPasswordInput}
                    onChange={(e) => setStudentPasswordInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleStudentLogin();
                      }
                    }}
                    placeholder="أدخل رقم الهاتف المسجل بالمركز أو كلمة المرور..."
                    className={`w-full bg-white dark:bg-slate-950 border border-amber-500/70 ring-2 ring-amber-500/10 rounded-2xl pr-9 pl-10 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 font-mono shadow-xs ${
                      showLoginPassword ? '' : '[-webkit-text-security:disc]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(p => !p)}
                    className="absolute left-3 top-2.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5"
                    title={showLoginPassword ? 'إخفاء' : 'إظهار'}
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="text-left mt-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!studentCodeInput.trim()) return showPortalToast('الرجاء كتابة كود الطالب أو رقم الهاتف أولاً.', 'warning');
                      try {
                        const res = await portalFetch('/api/student/forgot-password', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ codeOrPhone: studentCodeInput.trim(), portalType: 'student' })
                        });
                        const data = await res.json();
                        setForgotSupportInfo({
                          text: data.message || data.error || 'تم تسجيل طلب المساعدة.',
                          whatsappUrl: data.whatsappSupportUrl
                        });
                        showPortalToast('تم إشعار الإدارة بطلب رمز الأمان المؤقت', data.success ? 'success' : 'info');
                      } catch {
                        showPortalToast('تعذر طلب رمز الأمان المؤقت', 'error');
                      }
                    }}
                    className="text-[11px] font-bold text-amber-600 hover:text-amber-700 dark:text-amber-500 dark:hover:text-amber-400 hover:underline cursor-pointer"
                  >
                    نسيت كلمة المرور؟ اطلب رمز أمان مؤقت عبر الإدارة 🔐
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleStudentLogin()}
                disabled={isLoggingIn}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-sm shadow-lg shadow-amber-500/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoggingIn ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                    <span>جاري التحقق من بيانات الطالب...</span>
                  </>
                ) : (
                  <>
                    <span>دخول البوابة والمتابعة</span>
                    <ArrowRight className="w-4 h-4 rotate-180" />
                  </>
                )}
              </button>
            </div>

            {/* Quick Portal Switcher & Support Links */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <button
                type="button"
                onClick={() => {
                  try {
                    sessionStorage.setItem(
                      'nagah_portal_prefill_creds',
                      JSON.stringify({ code: studentCodeInput.trim(), password: studentPasswordInput })
                    );
                  } catch {}
                  window.location.href = '/?view=parent_portal';
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-between transition-colors border border-indigo-200/60 dark:border-indigo-800/60 cursor-pointer"
              >
                <span>أنا ولي الأمر (الدخول لبوابة ولي الأمر)</span>
                <ArrowRight className="w-3.5 h-3.5 rotate-180 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (onBack) onBack();
                  else window.location.href = '/';
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                <span>الرجوع للرئيسية</span>
              </button>

              <div className="flex items-center justify-between text-[11px] pt-1 text-slate-500">
                <a
                  href="/?view=register"
                  className="text-amber-600 dark:text-amber-400 font-bold hover:underline"
                >
                  📝 تسجيل طالب جديد بالمركز
                </a>
                <a
                  href="https://wa.me/201001500686"
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1"
                >
                  <Phone className="w-3 h-3" />
                  <span>دعم واتساب</span>
                </a>
              </div>

              <div className="pt-2 space-y-2 text-center">
                <button
                  type="button"
                  onClick={() => setShowGuideModal(true)}
                  className="w-full py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-300/70 dark:border-amber-500/30 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>عرض وتحميل كتيب تعليمات المتدرب PDF</span>
                </button>
                <div className="text-[10px] text-slate-400">
                  النجاح للتدريب والاستشارات — بوابة التعلم والواجبات المنزلية التفاعلية
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* LOGGED IN STUDENT PORTAL VIEW — Luxury Facebook-Style Profile Cover + Attached Navigation Bar */
          <div className="space-y-3.5 sm:space-y-4">
            {/* Hidden cover image file input */}
            <input
              ref={coverFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleCoverFileSelected}
              className="hidden"
            />

            {/* Security & WhatsApp toasts are rendered at root level outside <main> */}

            {/* FACEBOOK-STYLE STUDENT PROFILE COVER + ATTACHED NAVIGATION TABS */}
            <section className={`bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border ${studentAccentBorder} shadow-sm`}>
              {/* Cover Backdrop */}
              <div className="relative h-28 sm:h-36 w-full overflow-hidden bg-gradient-to-l from-emerald-700 via-teal-700 to-sky-800">
                <img
                  src={customCoverImg || nagahBookHeroImg}
                  alt="غلاف صفحة الطالب"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/35 to-slate-950/35" />
                <div className="absolute bottom-0 inset-x-0 h-[3px] bg-gradient-to-l from-amber-400 via-emerald-400 to-sky-400" />

                {/* Top-Right Center Brand Seal inside the Cover */}
                <div className="relative z-10 h-full px-3 sm:px-5 pt-2.5 pb-3 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 bg-white/25 backdrop-blur-md border border-white/35 rounded-full pl-3.5 pr-1.5 py-1 shadow-sm">
                      <div className="w-7 h-7 rounded-full bg-white p-0.5 overflow-hidden shrink-0 shadow-xs flex items-center justify-center">
                        <img src="/logo.png" alt="النجاح للتدريب والاستشارات" className="w-full h-full object-contain rounded-full" />
                      </div>
                      <span className="text-[10.5px] sm:text-[11px] font-black text-white drop-shadow-xs whitespace-nowrap">
                        النجاح للتدريب والاستشارات
                      </span>
                    </div>

                    {/* Cover Quick Controls */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isUploadingCover}
                        onClick={() => coverFileInputRef.current?.click()}
                        className="px-2.5 py-1 rounded-xl bg-white/90 hover:bg-white text-slate-900 text-[10.5px] sm:text-[11px] font-black flex items-center gap-1 shadow-sm cursor-pointer disabled:opacity-60 whitespace-nowrap"
                        title="رفع صورة غلاف (مثل صورة التكريم)"
                      >
                        <Camera className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>{isUploadingCover ? 'جاري الرفع...' : 'تغيير الغلاف'}</span>
                      </button>
                      {customCoverImg && (
                        <button
                          type="button"
                          onClick={handleResetCoverImage}
                          className="p-1.5 rounded-xl bg-slate-950/55 hover:bg-slate-950/80 text-white border border-white/20 cursor-pointer"
                          title="استعادة الغلاف الافتراضي"
                          aria-label="استعادة الغلاف الافتراضي"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Overlapping Profile Identity Row */}
                  <div className="flex items-end justify-between gap-3">
                    <div className="flex items-end gap-2.5 sm:gap-3 min-w-0">
                      <div className="relative shrink-0 -mb-0.5">
                        <div className="w-14 h-14 sm:w-[70px] sm:h-[70px] rounded-full overflow-hidden border-[3px] border-white dark:border-slate-900 bg-amber-100 text-amber-900 font-black flex items-center justify-center text-2xl relative shadow-lg">
                          <span>{student?.fullName?.slice(0, 1) || 'ط'}</span>
                          {student?.photoUrl && (
                            <img
                              src={student.photoUrl}
                              alt={student.fullName}
                              referrerPolicy="no-referrer"
                              onError={(e) => { e.currentTarget.style.display = 'none'; }}
                              className="absolute inset-0 w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsPhotoStudioOpen(true)}
                          title="تغيير صورتي الشخصية"
                          className="absolute bottom-0 -left-0.5 w-6 h-6 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-sm cursor-pointer"
                        >
                          <Camera className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="min-w-0 pb-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-sm sm:text-lg font-black text-white drop-shadow-sm truncate leading-tight">
                            {student?.fullName}
                          </h2>
                          <span className="font-mono font-bold text-[10px] text-amber-200 bg-slate-950/45 border border-amber-300/35 px-1.5 py-0.5 rounded-md tabular-nums">
                            {student?.code}
                          </span>
                        </div>
                        <p className="text-[10.5px] sm:text-xs text-white/90 font-semibold truncate drop-shadow-xs mt-0.5">
                          {student?.courseName || 'الدورة التدريبية'}
                          {student?.groupName ? ` · ${student.groupName}` : ''}
                          {trainer?.name ? ` · ${trainer.name}` : ''}
                        </p>
                      </div>
                    </div>

                    {/* Mobile compact points/badges readout on cover */}
                    <div className="flex lg:hidden items-center gap-2 bg-slate-950/45 backdrop-blur-md border border-white/15 px-2.5 py-1 rounded-xl text-[11px] font-black text-white tabular-nums shrink-0">
                      <span className="inline-flex items-center gap-0.5 text-amber-300">
                        <Star className="w-3 h-3 fill-amber-300" />
                        {student?.totalPoints || 0}
                      </span>
                      <span className="opacity-40">|</span>
                      <span className="inline-flex items-center gap-0.5 text-emerald-300">
                        <Trophy className="w-3 h-3" />
                        {badges.length + certificates.length}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

            </section>

            {/* MOBILE STICKY COMPACT SECONDARY SWITCHER (Desktop uses collapsible right sidebar below) */}
            <div className={`md:hidden sticky top-0 z-30 -mt-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-2xl border ${studentAccentBorder} shadow-sm overflow-hidden`}>
              {/* Mobile Compact Secondary Switcher (Attached cleanly below Cover) */}
              <div className="flex items-center gap-1.5 px-2.5 py-2 overflow-x-auto no-scrollbar">
                {tabHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={goBackTab}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-black flex items-center gap-1 shrink-0 cursor-pointer border border-slate-200 dark:border-slate-700"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>رجوع</span>
                  </button>
                )}
                {[
                  { id: 'history', label: 'الدرجات', icon: FileText },
                  { id: 'badges', label: 'الأوسمة', icon: Trophy },
                  { id: 'help', label: 'المساعدة', icon: HelpCircle }
                ].map((t) => {
                  const Icon = t.icon;
                  const isActive = activeTab === (t.id as PortalTabId);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => navigateToTab(t.id as PortalTabId)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 shrink-0 border cursor-pointer ${
                        isActive
                          ? 'bg-emerald-600 text-white border-emerald-700'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
                {!isSuspended && student?.groupDetails && (
                  <NextLectureWidget groupDetails={student.groupDetails} variant="compact" className="shrink-0" />
                )}
              </div>
            </div>

            {/* DESKTOP COLLAPSIBLE RIGHT SIDEBAR + MAIN CONTENT */}
            <div className="md:flex md:items-start md:gap-4">
              <PortalCollapsibleSidebar
                storageKey="nagah_student_portal_sidebar_collapsed"
                title="بوابة الطالب"
                activeId={activeTab}
                onSelect={(id) => navigateToTab(id as PortalTabId)}
                onGoBack={tabHistory.length > 0 ? goBackTab : undefined}
                goBackLabel="رجوع"
                items={[
                  {
                    id: 'nagah_book',
                    label: 'النجاح بوك',
                    icon: Globe,
                    activeCls: 'bg-gradient-to-b from-amber-300 via-amber-400 to-orange-400 text-slate-950 border-amber-500/80 shadow-[0_6px_16px_rgba(245,158,11,0.32),inset_0_1.5px_1px_rgba(255,255,255,0.85)]',
                    idleCls: 'bg-gradient-to-b from-amber-50/95 via-yellow-50/85 to-sky-50/80 hover:from-amber-100 hover:to-sky-100 dark:from-amber-500/15 dark:to-sky-500/15 text-amber-900 dark:text-amber-200 border-amber-200/90 dark:border-amber-400/35'
                  },
                  {
                    id: 'submit',
                    label: 'الواجبات',
                    icon: Sparkles,
                    activeCls: 'bg-gradient-to-b from-sky-500 to-blue-600 text-white border-sky-600 shadow-[0_5px_14px_rgba(14,165,233,0.30)]',
                    idleCls: 'bg-gradient-to-b from-sky-50/95 to-blue-50/80 hover:from-sky-100 hover:to-blue-100 dark:from-sky-500/15 dark:to-blue-500/15 text-sky-800 dark:text-sky-200 border-sky-200/90 dark:border-sky-500/35'
                  },
                  {
                    id: 'recap_tasks',
                    label: 'المذاكرة وملخص الحصة',
                    icon: BookOpen,
                    activeCls: 'bg-gradient-to-b from-indigo-500 to-violet-600 text-white border-indigo-600 shadow-[0_5px_14px_rgba(99,102,241,0.30)]',
                    idleCls: 'bg-gradient-to-b from-indigo-50/95 to-violet-50/80 hover:from-indigo-100 hover:to-violet-100 dark:from-indigo-500/15 dark:to-violet-500/15 text-indigo-800 dark:text-indigo-200 border-indigo-200/90 dark:border-indigo-500/35'
                  },
                  {
                    id: 'certificates',
                    label: 'الشهادات',
                    icon: Award,
                    badge: certificates.length,
                    activeCls: 'bg-gradient-to-b from-teal-500 to-emerald-600 text-white border-teal-600 shadow-[0_5px_14px_rgba(20,184,166,0.30)]',
                    idleCls: 'bg-gradient-to-b from-teal-50/95 to-emerald-50/80 hover:from-teal-100 hover:to-emerald-100 dark:from-teal-500/15 dark:to-emerald-500/15 text-teal-800 dark:text-teal-200 border-teal-200/90 dark:border-teal-500/35'
                  },
                  {
                    id: 'history',
                    label: 'الدرجات',
                    icon: FileText,
                    activeCls: 'bg-gradient-to-b from-cyan-500 to-sky-600 text-white border-cyan-600 shadow-[0_5px_14px_rgba(6,182,212,0.30)]',
                    idleCls: 'bg-gradient-to-b from-cyan-50/95 to-sky-50/80 hover:from-cyan-100 hover:to-sky-100 dark:from-cyan-500/15 dark:to-sky-500/15 text-cyan-800 dark:text-cyan-200 border-cyan-200/90 dark:border-cyan-500/35'
                  },
                  {
                    id: 'badges',
                    label: 'الأوسمة',
                    icon: Trophy,
                    badge: badges.length,
                    activeCls: 'bg-gradient-to-b from-violet-500 to-purple-600 text-white border-violet-600 shadow-[0_5px_14px_rgba(139,92,246,0.30)]',
                    idleCls: 'bg-gradient-to-b from-violet-50/95 to-purple-50/80 hover:from-violet-100 hover:to-purple-100 dark:from-violet-500/15 dark:to-purple-500/15 text-violet-800 dark:text-violet-200 border-violet-200/90 dark:border-violet-500/35'
                  },
                  {
                    id: 'schedule',
                    label: 'المواعيد',
                    icon: Calendar,
                    activeCls: 'bg-gradient-to-b from-emerald-500 to-teal-600 text-white border-emerald-600 shadow-[0_5px_14px_rgba(16,185,129,0.30)]',
                    idleCls: 'bg-gradient-to-b from-emerald-50/95 to-teal-50/80 hover:from-emerald-100 hover:to-teal-100 dark:from-emerald-500/15 dark:to-teal-500/15 text-emerald-800 dark:text-emerald-200 border-emerald-200/90 dark:border-emerald-500/35'
                  },
                  {
                    id: 'help',
                    label: 'المساعدة',
                    icon: HelpCircle,
                    activeCls: 'bg-gradient-to-b from-rose-500 to-pink-600 text-white border-rose-600 shadow-[0_5px_14px_rgba(244,63,94,0.30)]',
                    idleCls: 'bg-gradient-to-b from-rose-50/95 to-pink-50/80 hover:from-rose-100 hover:to-pink-100 dark:from-rose-500/15 dark:to-pink-500/15 text-rose-800 dark:text-rose-200 border-rose-200/90 dark:border-rose-500/35'
                  }
                ]}
              />
              <div className="min-w-0 flex-1 space-y-4">

            {/* First-Login Account Security Setup Modal */}
            {mustChangePasswordOpen && student && (
              <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
                <div className="bg-white dark:bg-slate-900 border-2 border-amber-500/60 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                      <Lock className="w-5 h-5" />
                      <h3 className="font-black text-sm">تعيين كلمة مرور جديدة لحماية حسابك</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMustChangePasswordOpen(false)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    مرحباً <strong>{student.fullName}</strong>! اختر كلمة مرور خاصة بك (غير كود الطالب وغير رقم الهاتف) حتى لا يتمكن أي شخص من دخول حسابك أو التعديل فيه. عند الحفظ سيتم إشعار ولي الأمر وإدارة المركز.
                  </p>
                  {pwdSecurityError && (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold">
                      {pwdSecurityError}
                    </div>
                  )}
                  <form onSubmit={handleChangePortalPassword} autoComplete="off" className="space-y-3 text-xs">
                    {student.hasPassword && (
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">كلمة المرور الحالية أو رمز الأمان *</label>
                        <input
                          type="password"
                          autoComplete="current-password"
                          data-lpignore="true"
                          required
                          value={currentPasswordForm}
                          onChange={(e) => setCurrentPasswordForm(e.target.value)}
                          placeholder="أدخل كلمة المرور الحالية..."
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">كلمة المرور الجديدة (4 أحرف على الأقل) *</label>
                      <input
                        type="password"
                        autoComplete="new-password"
                        data-lpignore="true"
                        required
                        value={portalPasswordForm}
                        onChange={(e) => setPortalPasswordForm(e.target.value)}
                        placeholder="أدخل كلمة المرور السرية الجديدة..."
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">تأكيد كلمة المرور الجديدة *</label>
                      <input
                        type="password"
                        autoComplete="new-password"
                        data-lpignore="true"
                        required
                        value={confirmPasswordForm}
                        onChange={(e) => setConfirmPasswordForm(e.target.value)}
                        placeholder="أعد كتابة كلمة المرور الجديدة..."
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="submit"
                        disabled={pwdSecuritySaving}
                        className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg cursor-pointer"
                      >
                        {pwdSecuritySaving ? 'جاري التشفير والحفظ...' : 'حفظ كلمة المرور وتأمين الحساب 🔐'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setMustChangePasswordOpen(false)}
                        className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs cursor-pointer"
                      >
                        لاحقاً
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Optional Polite Fee Reminder Strip (shown ONLY when Settings paymentReminderEnabled === true) */}
            {paymentReminderEnabled &&
              !isSuspended &&
              !isLabTrainerPreview &&
              (student as any)?.paymentReminder?.totalDue > 0 &&
              !dismissedFeeReminder && (
                <div className="p-3 rounded-2xl bg-gradient-to-l from-amber-50 via-yellow-50/90 to-sky-50/70 dark:from-amber-500/15 dark:via-amber-500/10 dark:to-sky-500/10 border border-amber-300/80 dark:border-amber-500/35 shadow-xs flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-amber-400/25 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                      <Bell className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-bold text-amber-950 dark:text-amber-200 truncate">
                      تذكير لطيف: يوجد اشتراك شهري مستحق بقيمة <strong className="font-black">{(student as any).paymentReminder.totalDue} ج.م</strong>
                      {(student as any).paymentReminder.unpaidMonthsLabel
                        ? ` (${(student as any).paymentReminder.unpaidMonthsLabel})`
                        : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDismissedFeeReminder(true)}
                    className="p-1.5 rounded-xl text-amber-700 hover:bg-amber-200/50 dark:text-amber-300 dark:hover:bg-amber-500/20 shrink-0 cursor-pointer"
                    title="إخفاء"
                    aria-label="إخفاء"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

            {/* Latest Session Card shown cleanly inside Recap/Study tab only (no stacked clutter on other tabs) */}
            {student?.id && activeTab === 'recap_tasks' && (
              <LatestSessionSummaryCard
                traineeId={student.id}
                initialSummary={latestSessionSummary}
                portalRole="student"
                studentName={student.fullName}
              />
            )}

            {/* Profile Settings Modal */}
            {isProfileSettingsOpen && (
              <div className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg p-6 shadow-2xl relative space-y-4 my-8">
                  <button
                    type="button"
                    onClick={() => setIsProfileSettingsOpen(false)}
                    className="absolute top-4 left-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-all"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                    <Settings className="w-5 h-5 text-amber-500 dark:text-amber-400" />
                    <div>
                      <h3 className="font-black text-sm text-slate-900 dark:text-slate-100">تأمين البوابة وتحديث ملفك الشخصي</h3>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">تحكم بكلمة المرور الخاصة بك واربط حسابات السوشيال الخاصة بك لعرضها في ملفك</p>
                    </div>
                  </div>

                  <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs">
                    {/* Password */}
                    <div className="bg-amber-50/40 dark:bg-slate-950 p-4 rounded-2xl border border-amber-200/80 dark:border-slate-800 space-y-2.5">
                      <span className="text-[11px] font-bold text-amber-800 dark:text-amber-400 flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        تغيير كلمة مرور الدخول (مشفر ومراقب أمنياً):
                      </span>
                      <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-relaxed">
                        {student?.hasPassword
                          ? 'لتغيير كلمة المرور الحالية، أدخل كلمة المرور الحالية ثم الجديدة. عند التغيير يصل تنبيه أمان تلقائي لولي الأمر وإدارة المركز.'
                          : 'أنشئ كلمة مرور خاصة بك الآن (غير كود الطالب وغير رقم الهاتف) لتأمين حسابك بالكامل.'}
                      </p>
                      {student?.hasPassword && (
                        <input
                          type="password"
                          autoComplete="current-password"
                          data-lpignore="true"
                          placeholder="كلمة المرور الحالية..."
                          value={currentPasswordForm}
                          onChange={(e) => setCurrentPasswordForm(e.target.value)}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500 font-mono shadow-xs"
                        />
                      )}
                      <input
                        type="password"
                        autoComplete="new-password"
                        data-lpignore="true"
                        placeholder="كلمة المرور الجديدة (اتركها فارغة إذا لم ترد تغييرها)..."
                        value={portalPasswordForm}
                        onChange={(e) => setPortalPasswordForm(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500 font-mono shadow-xs"
                      />
                      {portalPasswordForm.trim().length > 0 && (
                        <input
                          type="password"
                          autoComplete="new-password"
                          data-lpignore="true"
                          placeholder="تأكيد كلمة المرور الجديدة..."
                          value={confirmPasswordForm}
                          onChange={(e) => setConfirmPasswordForm(e.target.value)}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500 font-mono shadow-xs"
                        />
                      )}
                    </div>

                    {/* Social links */}
                    <div className="space-y-3">
                      <span className="text-[11px] font-bold text-slate-800 dark:text-slate-300 block">روابط حسابات التواصل الاجتماعي (الربط والتوثيق):</span>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">رابط Facebook</label>
                          <input
                            type="url"
                            placeholder="https://facebook.com/username"
                            value={facebookUrl}
                            onChange={(e) => setFacebookUrl(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-amber-500 font-mono text-[11px]"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">رابط LinkedIn</label>
                          <input
                            type="url"
                            placeholder="https://linkedin.com/in/username"
                            value={linkedinUrl}
                            onChange={(e) => setLinkedinUrl(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-amber-500 font-mono text-[11px]"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">رابط GitHub</label>
                          <input
                            type="url"
                            placeholder="https://github.com/username"
                            value={githubUrl}
                            onChange={(e) => setGithubUrl(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-amber-500 font-mono text-[11px]"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">رابط Instagram</label>
                          <input
                            type="url"
                            placeholder="https://instagram.com/username"
                            value={instagramUrl}
                            onChange={(e) => setInstagramUrl(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-amber-500 font-mono text-[11px]"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setIsProfileSettingsOpen(false)}
                        className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-950 dark:hover:bg-slate-850 text-slate-600 dark:text-slate-400 font-bold transition-colors"
                      >
                        إلغاء
                      </button>
                      <button
                        type="submit"
                        disabled={saveProfileLoading}
                        className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black flex items-center gap-1 shadow-md shadow-amber-500/20 active:scale-95 transition-all"
                      >
                        {saveProfileLoading ? 'جاري الحفظ والتوثيق...' : 'حفظ التغييرات والتأمين'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* activeExternalBroadcast floating toast moved to root level above <main> */}

            {/* LIVE CLASSROOM BANNER & STUDENT LEARNING JOURNEY PROGRESS STRIP */}
            {liveLecture?.isLive && (
              <div className="bg-slate-900 border border-emerald-500/50 rounded-3xl p-4 sm:p-5 text-white shadow-lg space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-md bg-emerald-500 text-slate-950 font-black text-[10px]">
                        بث مباشر مفتوح الآن
                      </span>
                      <span className="text-xs font-bold text-slate-300">
                        {liveLecture.trainerName || trainer?.name || 'المدرب'}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-black text-white">
                      {liveLecture.title || `محاضرة مباشرة — ${student?.groupName || 'المجموعة'}`}
                    </h3>
                    {liveLecture.whiteboardNotes && (
                      <p className="text-xs text-amber-200 bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-1.5">
                        📌 ملاحظة السبورة: {liveLecture.whiteboardNotes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={handleRefreshLiveLecture}
                      disabled={isRefreshingLive}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      {isRefreshingLive ? 'جاري التحديث...' : '🔄 تحديث البث'}
                    </button>
                    {liveLecture.meetingUrl && (
                      <a
                        href={liveLecture.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>دخول قاعة الاجتماع</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Live Classroom Chat */}
                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 space-y-2">
                  <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                    {Array.isArray(liveLecture.chatMessages) && liveLecture.chatMessages.length > 0 ? (
                      liveLecture.chatMessages.slice(-8).map((msg: any, idx: number) => (
                        <div key={idx} className="text-xs flex items-start justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800/80">
                          <div>
                            <span className={`font-black ml-1.5 ${msg.isTrainer ? 'text-amber-400' : 'text-emerald-400'}`}>
                              {msg.sender}:
                            </span>
                            <span className="text-slate-200">{msg.text}</span>
                          </div>
                          <span className="text-[10px] font-mono tabular-nums text-slate-500 shrink-0">{msg.time}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-[11px] text-slate-400 text-center py-2">لا توجد رسائل في دردشة القاعة بعد.</p>
                    )}
                  </div>
                  <form onSubmit={handleSendStudentLiveChat} className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={liveChatInput}
                      onChange={(e) => setLiveChatInput(e.target.value)}
                      placeholder="اكتب سؤالاً أو تعليقاً للمدرب داخل القاعة..."
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      disabled={isSendingLiveChat || !liveChatInput.trim()}
                      className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                    >
                      إرسال
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* Student Learning Journey Progress Strip (Shown inside Study/Recap tab only) */}
            {student && activeTab === 'recap_tasks' && (() => {
              const totalLessons = Math.max(studentLessonsList.length || 0, 1);
              const uniqueCompletedLessons = new Set(
                (homeworks || [])
                  .map((h: any) => String(h.lessonName || h.taskTitle || '').trim())
                  .filter(Boolean)
              ).size;
              const hwCompletionPct = groupTasks.length > 0
                ? Math.min(100, Math.round((homeworks.length / groupTasks.length) * 100))
                : homeworks.length > 0 ? 100 : 0;
              const curriculumPct = Math.min(100, Math.round((uniqueCompletedLessons / totalLessons) * 100));
              const attPct = (student.totalAttendance || 0) > 0
                ? Math.min(100, Math.round(((student.attendanceCount || 0) / (student.totalAttendance || 1)) * 100))
                : 100;
              return (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                        <TrendingUp className="w-4 h-4 text-amber-500" />
                        <span>إنجاز المنهج ({studentCurriculum.gradeNameAr})</span>
                      </span>
                      <span className="font-mono tabular-nums font-black text-indigo-600 dark:text-indigo-400">
                        {curriculumPct}% ({uniqueCompletedLessons}/{totalLessons})
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-600 to-amber-500 rounded-full transition-all"
                        style={{ width: `${Math.max(4, curriculumPct)}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-[11px] font-bold tabular-nums flex-wrap">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                      الحضور: {attPct}%
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                      الواجبات: {hwCompletionPct}%
                    </span>
                    {!liveLecture?.isLive && (
                      <button
                        type="button"
                        onClick={handleRefreshLiveLecture}
                        disabled={isRefreshingLive}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer"
                      >
                        {isRefreshingLive ? 'فحص...' : 'فحص البث'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* TAB: النجاح بوك (Student Personal Profile & Wall — no duplicate cover!) */}
            {activeTab === 'nagah_book' && student && (
              <PublicExcellenceWall
                mode="student"
                fullWidth
                hideCoverBanner
                currentUser={{
                  role: 'student',
                  name: student.fullName || student.name || 'متدرب',
                  code: student.code,
                  photo: getResolvedTraineePhoto(student),
                  points: student.points ?? 0,
                  groupName: student.groupName || '',
                  subtitle: student.courseName || 'متدرب بالمركز'
                }}
                onProfileUpdated={(patch) => {
                  if (patch.photoUrl !== undefined) {
                    setStudent((prev: any) => prev ? { ...prev, photoUrl: patch.photoUrl } : prev);
                  }
                  if (patch.coverImage !== undefined) {
                    setCustomCoverImg(patch.coverImage || '');
                  }
                }}
                onShowToast={showPortalToast}
                onBackHome={() => navigateToTab('nagah_book')}
              />
            )}

            {/* HELP, INQUIRIES & MESSAGES TAB */}
            {activeTab === ('help' as any) && (
              <div className="bg-white/80 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 md:p-8 space-y-6 shadow-xl backdrop-blur-xl">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200/80 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-500 dark:text-rose-400">
                      <HelpCircle className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-900 dark:text-slate-100">قسم الاستفسارات والرسائل والدعم الفني</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">إرسال واستلام الرسائل مع الإدارة والمعلم ومتابعة الردود الفورية</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsChatOpen(true)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-2xl flex items-center gap-2 shadow-lg transition-all cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>فتح الشات الفوري المباشر</span>
                  </button>
                </div>

                {/* Send New Inquiry Form */}
                <div className="bg-white/70 dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 md:p-5 space-y-4 shadow-xs">
                  <h4 className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    <span>إرسال استفسار جديد إلى المعلم أو إدارة المركز:</span>
                  </h4>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      id="student-inquiry-input-field"
                      placeholder="اكتب استفسارك أو سؤالك هنا..."
                      className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 shadow-xs"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const val = e.currentTarget.value;
                          if (val.trim()) {
                            handleSendPortalMessage(val);
                            e.currentTarget.value = '';
                          }
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const input = document.getElementById('student-inquiry-input-field') as HTMLInputElement;
                        if (input && input.value.trim()) {
                          handleSendPortalMessage(input.value.trim());
                          input.value = '';
                        }
                      }}
                      className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow transition-all shrink-0 cursor-pointer"
                    >
                      إرسال الاستفسار
                    </button>
                  </div>
                </div>

                {/* Previously Sent Messages & Inquiries List */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">سجل الاستفسارات والرسائل السابقة ({portalMessages.length}):</h4>
                  {portalMessages.length === 0 ? (
                    <div className="p-8 text-center bg-white/50 dark:bg-slate-950/40 rounded-2xl border border-slate-200/80 dark:border-slate-800/80">
                      <MessageSquare className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto mb-2" />
                      <p className="text-xs text-slate-600 dark:text-slate-400 font-bold">لا توجد رسائل سابقة حتى الآن.</p>
                      <p className="text-[11px] text-slate-500">اكتب سؤالك في الحقل أعلاه وسيرد عليك المساعد الذكي والمعلم فوراً!</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                      {portalMessages.map((msg, idx) => {
                        const isStudent = msg.senderRole === 'student' || msg.senderName === student?.fullName;
                        return (
                          <div
                            key={msg.id || idx}
                            className={`p-4 rounded-2xl border transition-all space-y-2 ${
                              isStudent 
                                ? 'bg-white dark:bg-slate-950/80 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 me-6 shadow-xs' 
                                : 'bg-indigo-50 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-500/30 text-indigo-950 dark:text-indigo-100 ms-6 shadow-xs'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-bold text-amber-600 dark:text-amber-400">{msg.senderName || (isStudent ? student?.fullName : 'المعلم / المساعد الذكي')}</span>
                              <span className="text-slate-500">{new Date(msg.createdAt).toLocaleString('ar-EG')}</span>
                            </div>
                            <p className="text-xs leading-relaxed">{msg.message}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 1: SUBMIT HOMEWORK & AI CORRECTION */}
            {activeTab === 'submit' && (
              <div className="space-y-6">
                {/* Speed Badge Winner Banner if recently triggered */}
                {speedBadgeWonAlert && (
                  <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-slate-950 p-4 rounded-3xl shadow-2xl flex items-center justify-between animate-bounce">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-amber-600 dark:bg-slate-950 text-white dark:text-amber-400 flex items-center justify-center text-2xl font-black shadow-lg">
                        ⚡
                      </div>
                      <div>
                        <h3 className="font-black text-sm md:text-base">
                          🎉 إنجاز استثنائي! أنت الطالب الأسرع في المجموعة تسليماً للواجب!
                        </h3>
                        <p className="text-xs font-bold text-slate-900">
                          حصلت تلقائياً على "وسام السرعة البرقية" + 25 نقطة إضافية فوق درجة الواجب!
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* LATEST GRADED HOMEWORK HERO CARD (النتيجة والدرجة المعتمدة بالذكاء الاصطناعي) */}
                {homeworks && homeworks.length > 0 && (
                  (() => {
                    const latestGraded = homeworks.find(h => (h.grade !== undefined && h.grade !== null) || h.status === 'reviewed' || h.status === 'graded') || homeworks[0];
                    if (!latestGraded) return null;
                    return (
                      <div className="bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-indigo-500/10 border-2 border-emerald-500/40 dark:border-emerald-500/30 rounded-3xl p-5 md:p-6 space-y-4 shadow-xl backdrop-blur-xl animate-fadeIn">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-emerald-500/20">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-black text-2xl shadow-lg shadow-emerald-500/20 shrink-0">
                              🎯
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="bg-emerald-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                                  تم التصحيح والاعتماد بالذكاء الاصطناعي ✅
                                </span>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-bold">
                                  {new Date(latestGraded.submittedAt).toLocaleDateString('ar-EG')}
                                </span>
                              </div>
                              <h3 className="text-base font-black text-slate-900 dark:text-slate-100 mt-0.5">
                                {latestGraded.taskTitle || latestGraded.lessonName || 'واجب مدرسي مصحح بالذكاء الاصطناعي'}
                              </h3>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end flex-wrap">
                            <div className="text-center bg-white dark:bg-slate-900 px-4 py-2 rounded-2xl border border-emerald-500/30 shadow-xs">
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-bold">الدرجة المحققة</span>
                              <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                                {latestGraded.grade} / {latestGraded.maxGrade || 100}
                              </span>
                            </div>
                            <div className="text-center bg-white dark:bg-slate-900 px-3.5 py-2 rounded-2xl border border-amber-500/30 shadow-xs">
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-bold">النسبة والتقدير</span>
                              <span className="text-sm font-black text-amber-600 dark:text-amber-400">
                                {latestGraded.percentage || Math.round(((latestGraded.grade || 0) / (latestGraded.maxGrade || 100)) * 100)}% ({latestGraded.rating || 'ممتاز'})
                              </span>
                            </div>
                            <div className="text-center bg-white dark:bg-slate-900 px-3 py-2 rounded-2xl border border-indigo-500/30 shadow-xs">
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-bold">نقاط التميز</span>
                              <span className="text-sm font-black text-indigo-600 dark:text-indigo-400 font-mono">
                                +{latestGraded.pointsAwarded || 20} ⭐
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Report & Feedback */}
                        {latestGraded.generalFeedback && (
                          <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-emerald-500/20 text-xs text-slate-800 dark:text-slate-200 leading-relaxed space-y-1">
                            <div className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 text-[11px]">
                              <span>💬 تقرير وتوجيهات المعلم والذكاء الاصطناعي:</span>
                            </div>
                            <p className="text-slate-700 dark:text-slate-300">
                              {latestGraded.generalFeedback}
                            </p>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-1">
                          <button
                            type="button"
                            onClick={() => setActiveTab('history')}
                            className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>عرض كافة تفاصيل الأسئلة والأخطاء السابقة ({homeworks.length} واجبات) 📋</span>
                          </button>
                        </div>
                      </div>
                    );
                  })()
                )}

                {/* Main Homework Submission Box */}
                <div className="bg-white/80 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 md:p-6 space-y-6 shadow-xl backdrop-blur-xl">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-amber-500 dark:text-amber-400" />
                      <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
                        رفع الواجب أو تصويره للتصحيح الذكي بالذكاء الاصطناعي
                      </h3>
                    </div>
                    <span className="text-[11px] bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold px-2.5 py-1 rounded-xl border border-emerald-500/30">
                      تصحيح وإصدار تقرير فوري
                    </span>
                  </div>

                  <form onSubmit={handleSubmitHomework} className="space-y-5">
                    {/* Task Title Selection */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                        اختر عنوان أو موضوع الواجب المطلوبة تسليمه:
                      </label>

                      {(groupTasks || []).length > 0 && (
                        <div className="space-y-3 mb-3">
                          {(groupTasks || []).some((t: any) => t.isCupCompetition) && (
                            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 dark:from-amber-950/40 dark:via-slate-900 dark:to-orange-950/30 border border-amber-300 dark:border-amber-600/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 text-amber-900 dark:text-amber-300 text-xs font-black">
                                  <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                  <span>بطولة كأس النجاح الجارية بين المجموعات</span>
                                </div>
                                <p className="text-[11px] text-slate-700 dark:text-slate-300">
                                  منافسة مفتوحة لرفع ترتيب مجموعتك! أكمل التحدي قبل انتهاء المهلة المحددة واحصد نقاطاً مضاعفة للمركز الأول.
                                </p>
                              </div>
                              {(() => {
                                const activeCup = (groupTasks || []).find((t: any) => t.isCupCompetition);
                                if (!activeCup) return null;
                                return (
                                  <button
                                    type="button"
                                    onClick={() => setActiveKahootGameTask(activeCup)}
                                    className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs rounded-xl flex items-center gap-1.5 shrink-0 shadow-sm cursor-pointer"
                                  >
                                    <Play className="w-3.5 h-3.5 fill-current" />
                                    <span>ابدأ جولة الكأس الآن</span>
                                  </button>
                                );
                              })()}
                            </div>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                          {(groupTasks || []).map((t, idx) => {
                            const isQuiz = !!(t.quizGame || t.assignmentType === 'interactive_quiz');
                            const isSelected = selectedTaskTitle === t.title && !customTaskTitle;
                            return (
                              <div
                                key={idx}
                                className={`p-3 rounded-2xl border text-right transition-all flex flex-col justify-between ${
                                  isSelected
                                    ? 'bg-amber-500/10 border-amber-500 text-amber-700 dark:text-amber-300 font-bold shadow-xs'
                                    : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs'
                                }`}
                              >
                                <div>
                                  <div className="flex items-center justify-between gap-1 mb-1">
                                    <p className="text-xs font-bold truncate">{t.title}</p>
                                    {(t.isCupCompetition || isQuiz) && (
                                      <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 shrink-0 tabular-nums">
                                        {t.isCupCompetition ? '🏆 كأس النجاح' : '⚡ تحدي'}
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block tabular-nums">
                                    الدرجة: {t.maxPoints} · التسليم حتى {t.dueDate ? new Date(t.dueDate).toLocaleDateString('ar-EG') : 'الموعد المحدد'}
                                  </span>
                                </div>

                                <div className="pt-2 mt-2 border-t border-slate-200/60 dark:border-slate-800/60">
                                  {isQuiz ? (
                                    <button
                                      type="button"
                                      onClick={() => setActiveKahootGameTask(t)}
                                      className="w-full py-1.5 px-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-95 text-white text-[11px] font-black rounded-xl flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                                    >
                                      <Play className="w-3 h-3 fill-white" />
                                      <span>بدء التحدي التفاعلي</span>
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedTaskTitle(t.title);
                                        setCustomTaskTitle('');
                                      }}
                                      className="w-full py-1 px-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold rounded-lg cursor-pointer text-center"
                                    >
                                      {isSelected ? '✓ محدد للرفع' : 'تحديد لرفع الحل'}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                          </div>
                        </div>
                      )}

                      {/* Printable Standardized Paper Exams & A4 Revision Booklets (Collapsible so homework upload appears immediately!) */}
                      {(() => {
                        const bookletProfile = detectBookletPackForStudent(student || { code: studentCodeInput });
                        return (
                          <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 overflow-hidden mb-3">
                            <button
                              type="button"
                              onClick={() => setShowPaperExamsPanel((v) => !v)}
                              className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-right hover:bg-slate-100/80 dark:hover:bg-slate-900/80 transition-colors cursor-pointer"
                            >
                              <span className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-2 min-w-0">
                                <Printer className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                                <span className="truncate">نماذج الامتحانات ومذكرة المراجعة ({bookletProfile.gradeLabelAr})</span>
                              </span>
                              <span className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
                                <span>{showPaperExamsPanel ? 'إخفاء' : 'عرض'}</span>
                                {showPaperExamsPanel ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                              </span>
                            </button>
                            {showPaperExamsPanel && (
                            <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-2.5">
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {bookletProfile.bookletMetaAr} — مخصصة لصفك الدراسي فقط.
                              </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const html = buildGradeMatchedPaperExamHtml({
                                    packId: bookletProfile.packId,
                                    model: 'model1',
                                    studentName: student?.fullName,
                                    includeAnswerKey: false,
                                    authorName: trainer?.name || 'د. محمد رمضان بخيت'
                                  });
                                  printHtmlAsA4Iframe(html, bookletProfile.examModel1LabelAr);
                                }}
                                className="px-3 py-2 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer text-center"
                              >
                                <Printer className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                <span>{bookletProfile.examModel1LabelAr}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  const html = buildGradeMatchedPaperExamHtml({
                                    packId: bookletProfile.packId,
                                    model: 'model2',
                                    studentName: student?.fullName,
                                    includeAnswerKey: false,
                                    authorName: trainer?.name || 'د. محمد رمضان بخيت'
                                  });
                                  printHtmlAsA4Iframe(html, bookletProfile.examModel2LabelAr);
                                }}
                                className="px-3 py-2 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer text-center"
                              >
                                <Printer className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                <span>{bookletProfile.examModel2LabelAr}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  printHtmlAsA4Iframe(
                                    buildRevisionBookletHtml({
                                      packId: bookletProfile.packId,
                                      includeAnswerKey: true,
                                      authorName: trainer?.name || 'د. محمد رمضان بخيت'
                                    }),
                                    bookletProfile.bookletTitleAr
                                  );
                                }}
                                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer text-center"
                              >
                                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                                <span>{bookletProfile.bookletTitleAr}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedTaskTitle(`حل نموذج امتحان ورقي — ${bookletProfile.gradeLabelAr}`);
                                  setCustomTaskTitle(`حل نموذج امتحان ورقي — ${bookletProfile.gradeLabelAr}`);
                                  showPortalToast('تم تحديد عنوان نموذج الامتحان الورقي — قم برفع صورة حلك بالأسفل', 'info');
                                }}
                                className="px-3 py-2 bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/50 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer text-center"
                              >
                                <Camera className="w-3.5 h-3.5 shrink-0" />
                                <span>رفع صورة حل النموذج للتصحيح</span>
                              </button>
                            </div>
                            </div>
                            )}
                          </div>
                        );
                      })()}

                      <div className="relative">
                        <input
                          type="text"
                          value={customTaskTitle}
                          onChange={(e) => setCustomTaskTitle(e.target.value)}
                          placeholder="أو اكتب عنوان واجب مخصص آخر..."
                          className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 shadow-xs"
                        />
                      </div>

                      {/* Lesson Selection (Collapsible so student starts uploading directly!) */}
                      <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 overflow-hidden mt-2">
                        <button
                          type="button"
                          onClick={() => setShowLessonPickerPanel((v) => !v)}
                          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-right hover:bg-slate-100/80 dark:hover:bg-slate-900/80 transition-colors cursor-pointer"
                        >
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                            الدرس المرتبط بالتكليف: {selectedLessonName || `${studentCurriculum.gradeNameAr} — اختيار اختياري`}
                          </span>
                          <span className="flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
                            <span>{showLessonPickerPanel ? 'إخفاء' : 'اختيار'}</span>
                            {showLessonPickerPanel ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </span>
                        </button>
                        {showLessonPickerPanel && (
                        <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-2">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-1">
                          <div>
                            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                              {studentCurriculum.gradeNameAr} - {studentCurriculum.subjectNameAr}
                            </label>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                              مضبوط تلقائياً وفقاً لكود الطالب ({student?.code || studentCodeInput || 'A001'})
                            </span>
                          </div>

                          {/* Term Filter Pills */}
                          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl self-start sm:self-auto">
                            <button
                              type="button"
                              onClick={() => setSelectedCurriculumTerm('all')}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all ${
                                selectedCurriculumTerm === 'all'
                                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                              }`}
                            >
                              الكل
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedCurriculumTerm(1)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all ${
                                selectedCurriculumTerm === 1
                                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                              }`}
                            >
                              الترم 1
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedCurriculumTerm(2)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all ${
                                selectedCurriculumTerm === 2
                                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                              }`}
                            >
                              الترم 2
                            </button>
                          </div>
                        </div>

                        {/* Official MOE Textbook PDF Card (when registered for student's grade, e.g. 2nd Year Baccalaureate Languages) */}
                        {studentCurriculum.officialBookUrl && (
                          <div className="p-3 rounded-2xl bg-gradient-to-r from-indigo-50 via-blue-50 to-emerald-50 dark:from-indigo-950/50 dark:via-slate-900 dark:to-emerald-950/40 border border-indigo-200 dark:border-indigo-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                                <BookOpen className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[11px] font-black text-indigo-950 dark:text-indigo-200 truncate">
                                  {studentCurriculum.officialBookTitle || 'كتاب الوزارة الرسمي المعتمد PDF'}
                                </p>
                                <p className="text-[10px] text-slate-600 dark:text-slate-400 truncate">
                                  {studentCurriculum.officialBookTitleEn || 'Official MOE Textbook 2026/2027'}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <a
                                href={studentCurriculum.officialBookUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold flex items-center gap-1 shadow-xs"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>تصفح الكتاب</span>
                              </a>
                              <a
                                href={studentCurriculum.officialBookUrl}
                                download="Programming-and-AI-Part1-2nd-Year-Baccalaureate.pdf"
                                className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700 text-[10px] font-bold flex items-center gap-1 shadow-xs"
                              >
                                <Download className="w-3 h-3" />
                                <span>تحميل PDF</span>
                              </a>
                            </div>
                          </div>
                        )}

                        {/* Responsive Grid of Grade-Specific Lessons */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-56 overflow-y-auto pr-1">
                          {studentLessonsList.map((ls) => {
                            const isSelected = selectedLessonName === ls.label || selectedLessonName === ls.labelEn;
                            return (
                              <button
                                key={ls.id}
                                type="button"
                                onClick={() => setSelectedLessonName(ls.label)}
                                className={`p-2.5 rounded-xl text-[11px] font-bold text-right transition-all border cursor-pointer flex flex-col justify-between gap-1.5 ${
                                  isSelected
                                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                                    : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-slate-700'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="line-clamp-2 leading-relaxed">{ls.label}</span>
                                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                                </div>
                                <div className="flex items-center justify-between gap-1 text-[9px] opacity-80 border-t border-current/15 pt-1">
                                  <span className="truncate">{ls.unitTitle}</span>
                                  <span className="font-mono shrink-0">T{ls.term} • L{ls.lessonNumber}{ls.pages ? ` (${ls.pages})` : ''}</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        <input
                          type="text"
                          value={selectedLessonName}
                          onChange={(e) => setSelectedLessonName(e.target.value)}
                          placeholder="أو اكتب عنوان الدرس أو المشروع يدوياً..."
                          className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                        />
                        </div>
                        )}
                      </div>
                    </div>

                    {/* PROMINENT VOICE SUMMARY RECORDER & CONCEPTUAL EVALUATION BANNER */}
                    <div className="p-4 rounded-3xl bg-gradient-to-r from-blue-600/10 via-indigo-600/10 to-blue-600/10 border border-indigo-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-md">
                          <Mic className="w-5 h-5" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-black text-slate-900 dark:text-slate-100">
                              تسجيل ملخص فويس للمحاضرة أو التكليف 🎙️
                            </h4>
                            <span className="text-[9px] bg-indigo-600 text-white font-black px-2 py-0.5 rounded-full">
                              تقييم فهم الدرس
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                            سجل فويس بصوتك يلخص عناصر الدرس (مثل مكونات الكمبيوتر)، وسيقوم الذكاء الاصطناعي بفحص تناسق المفاهيم واستيعابك للدرس دون محاسبتك على الأخطاء اللغوية!
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsVoiceSummaryModalOpen(true)}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:brightness-110 text-white font-black text-xs shadow-md shadow-indigo-600/20 active:scale-95 transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <Mic className="w-4 h-4" />
                        <span>فتح مسجل الفويس والتقييم 🎙️</span>
                      </button>
                    </div>

                    {/* Media Upload Options: Multi-Page Photo / File / Video / Audio */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                          أوراق الواجب (يمكنك تصوير ورفع أكثر من صفحة/ورقة 📄):
                        </label>
                        {selectedPages.length > 0 && (
                          <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-lg border border-indigo-200 dark:border-indigo-800">
                            عدد الصفحات المجهزة: {selectedPages.length}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* Option 1: Mobile Direct Camera Capture */}
                        <button
                          type="button"
                          onClick={startCamera}
                          className="p-4 rounded-2xl bg-indigo-500/10 dark:bg-indigo-950/30 border border-dashed border-indigo-500/50 hover:border-indigo-500 text-center space-y-2 cursor-pointer transition-all group block shadow-xs"
                        >
                          <div className="w-10 h-10 mx-auto rounded-xl bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 flex items-center justify-center group-hover:scale-110 transition-transform shadow-xs">
                            <Camera className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-indigo-800 dark:text-indigo-200">📸 تصوير صفحة بالكاميرا</p>
                            <p className="text-[10px] text-slate-600 dark:text-slate-300">التقط صفحة تلو الأخرى للواجب</p>
                          </div>
                        </button>

                        {/* Option 2: Live Mic Recording */}
                        <button
                          type="button"
                          onClick={() => setIsVoiceSummaryModalOpen(true)}
                          className="p-4 rounded-2xl bg-blue-500/10 dark:bg-blue-950/30 border border-dashed border-blue-500/50 hover:border-blue-500 text-center space-y-2 cursor-pointer transition-all group block shadow-xs"
                        >
                          <div className="w-10 h-10 mx-auto rounded-xl bg-blue-500/20 text-blue-600 dark:text-blue-300 flex items-center justify-center group-hover:scale-110 transition-transform shadow-xs">
                            <Mic className="w-5 h-5" />
                          </div>
                          <div className="text-center">
                            <p className="text-xs font-bold text-blue-800 dark:text-blue-200">🎙️ تسجيل فويس ملخص</p>
                            <p className="text-[10px] text-slate-600 dark:text-slate-300">تسجيل وتصحيح صوتي فوري</p>
                          </div>
                        </button>

                        {/* Option 3: Choose Multiple Files from Device */}
                        <label className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500/60 text-center space-y-2 cursor-pointer transition-all group block shadow-xs">
                          <input
                            type="file"
                            accept="image/*,video/*,audio/*"
                            multiple
                            onChange={handleFileSelect}
                            className="hidden"
                          />
                          <div className="w-10 h-10 mx-auto rounded-xl bg-slate-500/10 text-slate-700 dark:text-slate-300 flex items-center justify-center group-hover:scale-110 transition-transform shadow-xs">
                            <Upload className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">📁 اختيار صور / صفحات متعددة</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">حدد ورقة واحدة أو أكثر معاً</p>
                          </div>
                        </label>
                      </div>
                    </div>

                    {/* Camera Modal overlay if active */}
                    {isCameraActive && (
                      <div className="p-4 rounded-3xl bg-white dark:bg-slate-950 border border-indigo-500/40 space-y-3 shadow-lg">
                        <div className="flex items-center justify-between text-xs font-bold text-indigo-600 dark:text-indigo-300">
                          <span>وجه الكاميرا نحو صفحة الواجب (الصفحة {selectedPages.length + 1})</span>
                          <button type="button" onClick={stopCamera} className="text-rose-500 dark:text-rose-400 hover:underline cursor-pointer">
                            إلغاء الكاميرا
                          </button>
                        </div>
                        <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-black">
                          <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            style={{
                              transform: captureMirror ? 'scaleX(-1)' : undefined,
                              filter: captureDocFilter ? 'grayscale(1) contrast(1.45) brightness(1.06)' : undefined
                            }}
                            className="w-full max-h-64 object-cover"
                          />
                          {captureCountdown > 0 && (
                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                              <span className="text-5xl font-black text-amber-300 animate-ping">{captureCountdown}</span>
                            </div>
                          )}
                        </div>
                        <canvas ref={canvasRef} className="hidden" />

                        {/* Compact Capture Settings ("إعداد التصوير") */}
                        <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-bold">
                          <span className="text-indigo-700 dark:text-amber-300 font-black">إعداد التصوير:</span>
                          <button
                            type="button"
                            onClick={() => {
                              const nextF = cameraFacing === 'environment' ? 'user' : 'environment';
                              setCameraFacing(nextF);
                              stopCamera();
                              setTimeout(() => startCamera(nextF), 180);
                            }}
                            className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer"
                          >
                            {cameraFacing === 'environment' ? 'كاميرا خلفية' : 'كاميرا أمامية'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setCaptureDocFilter((v) => !v)}
                            className={`px-2 py-0.5 rounded-lg cursor-pointer ${
                              captureDocFilter ? 'bg-amber-400 text-slate-950 font-black' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            تحسين الورقة
                          </button>
                          <button
                            type="button"
                            onClick={() => setCaptureMirror((v) => !v)}
                            className={`px-2 py-0.5 rounded-lg cursor-pointer ${
                              captureMirror ? 'bg-sky-500 text-white font-black' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            عكس أفقي
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const nextQ = captureQuality === 'hd' ? 'standard' : 'hd';
                              setCaptureQuality(nextQ);
                              stopCamera();
                              setTimeout(() => startCamera(undefined, nextQ), 180);
                            }}
                            className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer"
                          >
                            {captureQuality === 'hd' ? 'دقة HD' : 'قياسي'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setCaptureTimerSec((t) => (t === 0 ? 3 : 0))}
                            className={`px-2 py-0.5 rounded-lg cursor-pointer ${
                              captureTimerSec === 3 ? 'bg-emerald-600 text-white font-black' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {captureTimerSec === 3 ? 'مؤقت 3ث' : 'فوري'}
                          </button>
                        </div>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={captureCountdown > 0}
                            onClick={handleTimedPortalCapture}
                            className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                          >
                            <Camera className="w-4 h-4" />
                            <span>{captureCountdown > 0 ? `جاري الالتقاط (${captureCountdown})...` : 'التقاط هذه الصفحة وإضافتها'}</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Multi-Page Gallery Preview */}
                    {selectedPages.length > 0 && (
                      <div className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3 shadow-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                            <FileText className="w-4 h-4 text-indigo-500" />
                            <span>الصفحات المجهزة للرفع ({selectedPages.length} صفحة):</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPages([]);
                              setSelectedImageBase64(null);
                            }}
                            className="text-[11px] text-rose-500 hover:underline font-bold cursor-pointer"
                          >
                            حذف الكل
                          </button>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                          {selectedPages.map((page, index) => (
                            <div key={page.id} className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 aspect-[3/4] flex flex-col">
                              <img
                                src={page.base64}
                                alt={`صفحة ${index + 1}`}
                                className="w-full h-full object-cover cursor-pointer group-hover:scale-105 transition-transform"
                                onClick={() => setPreviewZoomImage(page.base64)}
                              />
                              <div className="absolute top-1 right-1 bg-slate-900/80 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md backdrop-blur-sm">
                                ص {index + 1}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemovePage(page.id)}
                                className="absolute top-1 left-1 bg-rose-600/90 text-white p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-700 cursor-pointer"
                                title="حذف هذه الصفحة"
                              >
                                <X className="w-3 h-3" />
                              </button>
                              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent p-1 text-[9px] text-white text-center truncate">
                                {page.name || `صفحة ${index + 1}`}
                              </div>
                            </div>
                          ))}

                          {/* Add another page trigger button */}
                          <button
                            type="button"
                            onClick={startCamera}
                            className="rounded-xl border border-dashed border-indigo-400/50 hover:border-indigo-500 bg-indigo-500/5 hover:bg-indigo-500/10 flex flex-col items-center justify-center p-3 text-center gap-1 aspect-[3/4] cursor-pointer transition-colors"
                          >
                            <Camera className="w-5 h-5 text-indigo-500" />
                            <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">+ تصوير ورقة إضافية</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Single Image/Video legacy preview fallback */}
                    {selectedPages.length === 0 && selectedImageBase64 && (
                      <div className="p-3 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between shadow-xs">
                        <div className="flex items-center gap-3">
                          <img
                            src={selectedImageBase64}
                            alt="معاينة الواجب"
                            className="w-14 h-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shadow-xs cursor-pointer"
                            onClick={() => setPreviewZoomImage(selectedImageBase64)}
                          />
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-slate-200">
                              {selectedVideoName ? `فيديو: ${selectedVideoName}` : 'تم تجهيز ملف الواجب'}
                            </p>
                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> جاهز للتصحيح الفوري
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedImageBase64(null);
                            setSelectedVideoName(null);
                          }}
                          className="px-2.5 py-1 text-[11px] font-bold text-rose-500 dark:text-rose-400 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                        >
                          حذف الملف
                        </button>
                      </div>
                    )}

                    {/* Student Notes / Text Explanation */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        ملاحظات وشرح الإجابة (اختياري):
                      </label>
                      <textarea
                        rows={3}
                        value={studentNotes}
                        onChange={(e) => setStudentNotes(e.target.value)}
                        placeholder="اكتب هنا أي توضيح للمدرب أو شرح للكود والخطوات..."
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-2xl p-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 shadow-xs"
                      />
                    </div>

                    {/* Compact Daily AI Quota Indicator */}
                    {hwQuota && (
                      <div className={`px-3 py-2 rounded-xl text-[11px] font-bold flex items-center justify-between gap-2 border ${
                        hwQuota.remainingToday > 0
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300'
                          : 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50 text-amber-800 dark:text-amber-300'
                      }`}>
                        <span>
                          {hwQuota.remainingToday > 0
                            ? `الحصة اليومية المتبقية: ${hwQuota.remainingToday} من ${hwQuota.maxPerDay} واجبات`
                            : `وصلت للحد اليومي (${hwQuota.maxPerDay}/${hwQuota.maxPerDay}) — يمكنك مواصلة التدريب مجاناً في المراجعة`}
                        </span>
                        <span className="shrink-0 opacity-80">حد {hwQuota.maxPages} صفحات</span>
                      </div>
                    )}

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={isSubmittingHomework}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 hover:brightness-110 text-white font-black text-sm shadow-xl shadow-indigo-600/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isSubmittingHomework ? (
                        <>
                          <RefreshCw className="w-5 h-5 animate-spin text-white" />
                          <span>جاري تصحيح الواجب وتحليل الصفحات بواسطة الذكاء الاصطناعي...</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-5 h-5 text-white fill-white" />
                          <span>إرسال وتصحيح الواجب ({selectedPages.length || (selectedImageBase64 ? 1 : 0)} صفحة) بالذكاء الاصطناعي الآن</span>
                        </>
                      )}
                    </button>
                  </form>

                  {submitSuccessMsg && (
                    <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400 shrink-0" />
                      <span>{submitSuccessMsg}</span>
                    </div>
                  )}
                </div>

                {/* Instant AI Correction Output Card */}
                {lastSubmissionResult && (
                  <div id="ai-submission-result-card" className="bg-white/80 dark:bg-slate-900 border-2 border-indigo-500/60 rounded-3xl p-5 md:p-6 space-y-4 shadow-2xl relative overflow-hidden backdrop-blur-xl animate-in zoom-in-95 duration-200">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />
                        <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
                          تقرير تصحيح وتصنيف الذكاء الاصطناعي الفوري
                        </h3>
                      </div>
                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                        {new Date(lastSubmissionResult.submittedAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {/* Submitted Pages Gallery */}
                    {lastSubmissionResult.pagesUrls && lastSubmissionResult.pagesUrls.length > 0 && (
                      <div className="space-y-1.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">
                          الصفحات التي تم فحصها ({lastSubmissionResult.pagesUrls.length} صفحة):
                        </span>
                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                          {lastSubmissionResult.pagesUrls.map((pUrl, idx) => (
                            <img
                              key={idx}
                              src={pUrl}
                              alt={`صفحة ${idx + 1}`}
                              className="w-16 h-20 object-cover rounded-xl border border-slate-200 dark:border-slate-700 shrink-0 cursor-pointer hover:scale-105 transition-transform"
                              onClick={() => setPreviewZoomImage(pUrl)}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-center space-y-1 shadow-xs">
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold block">الدرجة والتقييم</span>
                        <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                          {lastSubmissionResult.grade} / {lastSubmissionResult.maxGrade}
                        </div>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                          النسبة: {lastSubmissionResult.percentage}% ({lastSubmissionResult.rating})
                        </span>
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-center space-y-1 shadow-xs">
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold block">النقاط المضافة لرصيدك</span>
                        <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
                          +{lastSubmissionResult.pointsAwarded} نقطة
                        </div>
                        {lastSubmissionResult.isSpeedWinner && (
                          <span className="text-[10px] text-indigo-600 dark:text-indigo-300 font-bold block">
                            ⚡ شاملة +25 مكافأة السرعة البرقية
                          </span>
                        )}
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-center space-y-1 shadow-xs">
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold block">حالة التسليم</span>
                        <div className="text-lg font-black text-indigo-600 dark:text-indigo-300 pt-1">
                          مسجل لدى المدرب
                        </div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                          القناة: بوابة الطالب المنزلية
                        </span>
                      </div>
                    </div>

                    {/* Lesson Summary Conceptual Evaluation Section if available */}
                    {lastSubmissionResult.lessonSummaryEvaluation && (
                      <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/30 space-y-3 shadow-xs">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-black text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                            <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                            <span>تقييم تلخيص واستيعاب عناصر الدرس ({lastSubmissionResult.lessonSummaryEvaluation.lessonName}):</span>
                          </h4>
                          <span className="text-[10px] bg-indigo-600 text-white font-bold px-2 py-0.5 rounded-full">
                            فهم المفاهيم {lastSubmissionResult.lessonSummaryEvaluation.conceptUnderstandingScore}/100
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                          {lastSubmissionResult.lessonSummaryEvaluation.coveredKeyPoints && lastSubmissionResult.lessonSummaryEvaluation.coveredKeyPoints.length > 0 && (
                            <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-emerald-500/20 space-y-1">
                              <span className="font-bold text-emerald-600 dark:text-emerald-400 block text-[11px]">✓ عناصر ومفاهيم أحسنت بذكرها:</span>
                              <ul className="list-disc list-inside text-slate-700 dark:text-slate-300 text-[11px] space-y-0.5">
                                {lastSubmissionResult.lessonSummaryEvaluation.coveredKeyPoints.map((pt, i) => (
                                  <li key={i}>{pt}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {lastSubmissionResult.lessonSummaryEvaluation.missingOrWeakPoints && lastSubmissionResult.lessonSummaryEvaluation.missingOrWeakPoints.length > 0 && (
                            <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-indigo-500/20 space-y-1">
                              <span className="font-bold text-indigo-600 dark:text-indigo-400 block text-[11px]">💡 عناصر هامة تذكرها المرة القادمة:</span>
                              <ul className="list-disc list-inside text-slate-700 dark:text-slate-300 text-[11px] space-y-0.5">
                                {lastSubmissionResult.lessonSummaryEvaluation.missingOrWeakPoints.map((pt, i) => (
                                  <li key={i}>{pt}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>

                        {lastSubmissionResult.lessonSummaryEvaluation.conceptualFeedback && (
                          <p className="text-xs text-indigo-950 dark:text-indigo-200 bg-white/70 dark:bg-slate-900/80 p-2.5 rounded-xl border border-indigo-200 dark:border-indigo-800/50 leading-relaxed">
                            {lastSubmissionResult.lessonSummaryEvaluation.conceptualFeedback}
                          </p>
                        )}
                      </div>
                    )}

                    {/* AI Feedback Detailed Text */}
                    <div className="space-y-3 pt-2">
                      {/* Badge Banner if Awarded */}
                      {(lastSubmissionResult.badgeAwarded || lastSubmissionResult.isSpeedWinner) && (
                        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-amber-500/20 border border-amber-500/40 flex items-center justify-between gap-3 shadow-lg animate-pulse">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-amber-500/30 border border-amber-400/50 flex items-center justify-center text-xl shrink-0">
                              {lastSubmissionResult.badgeAwarded?.icon || '🏆'}
                            </div>
                            <div>
                              <h4 className="text-xs font-black text-amber-700 dark:text-amber-300">
                                {lastSubmissionResult.badgeAwarded?.title || 'وسام التفوق والحل الفوري'}
                              </h4>
                              <p className="text-[11px] text-amber-800/80 dark:text-amber-200/80">
                                تم منحك هذا الوسام وإضافته إلى ملفك الأكاديمي تقديرًا لسرعة ودقة حل الواجب!
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-black text-amber-700 dark:text-amber-300 bg-amber-500/20 px-3 py-1 rounded-full border border-amber-400/30 shrink-0">
                            +{lastSubmissionResult.badgeAwarded?.points || 25} نقطة
                          </span>
                        </div>
                      )}

                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5 shadow-xs">
                        <h4 className="text-xs font-bold text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
                          <Star className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                          <span>التقرير التحليلي الشامل للمدرب وللطالب:</span>
                        </h4>
                        <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                          {lastSubmissionResult.generalFeedback}
                        </p>
                      </div>

                      {/* Strengths */}
                      {lastSubmissionResult?.strengths && lastSubmissionResult.strengths.length > 0 && (
                        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-500/30 space-y-1 shadow-xs">
                          <h4 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                            <span>نقاط القوة والإتقان الملحوظة:</span>
                          </h4>
                          <ul className="list-disc list-inside text-xs text-slate-700 dark:text-slate-300 space-y-0.5">
                            {(lastSubmissionResult.strengths || []).map((s, idx) => (
                              <li key={idx}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Explanation of Difficult Points / Concepts */}
                      {lastSubmissionResult?.difficultPointsExplained && lastSubmissionResult.difficultPointsExplained.length > 0 && (
                        <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/30 space-y-1.5 shadow-xs">
                          <h4 className="text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                            <BookOpen className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
                            <span>💡 شرح وتوضيح النقاط والمفاهيم الصعبة في هذا الواجب:</span>
                          </h4>
                          <ul className="space-y-1.5 text-xs text-slate-800 dark:text-slate-200">
                            {lastSubmissionResult.difficultPointsExplained.map((point, idx) => (
                              <li key={idx} className="bg-white dark:bg-slate-950/80 p-2.5 rounded-xl border border-indigo-200 dark:border-indigo-500/20 leading-relaxed shadow-xs">
                                {point}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Corrections if any */}
                      {lastSubmissionResult?.corrections && lastSubmissionResult.corrections.length > 0 && (
                        <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-500/30 space-y-1 shadow-xs">
                          <h4 className="text-xs font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                            <AlertCircle className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                            <span>نقاط للتحسين المرات القادمة:</span>
                          </h4>
                          <ul className="list-disc list-inside text-xs text-slate-700 dark:text-slate-300 space-y-0.5">
                            {lastSubmissionResult.corrections.map((c, idx) => (
                              <li key={idx}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Detailed Questions & Mistakes Breakdown */}
                      {lastSubmissionResult?.mistakes && lastSubmissionResult.mistakes.length > 0 && (
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 shadow-xs">
                          <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center justify-between">
                            <span className="flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 text-amber-500" />
                              <span>فحص وتصحيح تفصيلي لأسئلة ومفاهيم الواجب:</span>
                            </span>
                            <span className="text-[10px] font-bold text-slate-500 bg-slate-200/60 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                              {lastSubmissionResult.mistakes.filter(m => m.isCorrect).length} صح / {lastSubmissionResult.mistakes.length} أسئلة
                            </span>
                          </h4>
                          <div className="space-y-2 pt-1">
                            {lastSubmissionResult.mistakes.map((m, idx) => (
                              <div
                                key={idx}
                                className={`p-3 rounded-xl border text-xs space-y-1.5 transition-all ${
                                  m.isCorrect
                                    ? 'bg-emerald-500/5 border-emerald-500/30 dark:bg-emerald-950/20'
                                    : 'bg-rose-500/5 border-rose-500/30 dark:bg-rose-950/20'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold flex items-center gap-1.5">
                                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                                      m.isCorrect ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                                    }`}>
                                      {m.isCorrect ? '✓' : '✗'}
                                    </span>
                                    <span className="text-slate-900 dark:text-slate-100">{m.questionSummary}</span>
                                  </span>
                                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                                    m.isCorrect
                                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                                  }`}>
                                    {m.isCorrect ? 'صحيح ومتقن' : 'يحتاج مراجعة'}
                                  </span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] pt-1">
                                  <div className="bg-white/80 dark:bg-slate-900 p-2 rounded-lg border border-slate-200/80 dark:border-slate-800">
                                    <span className="text-slate-500 dark:text-slate-400 block font-bold text-[10px]">إجابة/تعبير الطالب:</span>
                                    <p className="text-slate-800 dark:text-slate-200 mt-0.5">{m.studentAnswer}</p>
                                  </div>
                                  <div className="bg-white/80 dark:bg-slate-900 p-2 rounded-lg border border-slate-200/80 dark:border-slate-800">
                                    <span className="text-amber-600 dark:text-amber-400 block font-bold text-[10px]">الإجابة النموذجية المعتمدة:</span>
                                    <p className="text-slate-800 dark:text-slate-200 mt-0.5">{m.correctAnswer}</p>
                                  </div>
                                </div>
                                {m.explanation && (
                                  <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-amber-500/10 p-2 rounded-lg border border-amber-500/20 font-sans">
                                    💡 <strong className="text-amber-700 dark:text-amber-300">توجيه المعلم:</strong> {m.explanation}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Trainer Notification Confirmation Alert */}
                      <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold flex items-center justify-between gap-2 shadow-xs">
                        <span className="flex items-center gap-2">
                          <Bell className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />
                          <span>تم إرسال إشعار فوري للمدرب باسمك ({lastSubmissionResult.traineeName}) وكودك والدرجة والتقرير بنجاح!</span>
                        </span>
                        <span className="bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-full text-[10px]">
                          إشعار فوري 🔔
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: HOMEWORK SUBMISSIONS & EXAMS HISTORY */}
            {activeTab === 'history' && (
              <div className="bg-white/80 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 md:p-6 space-y-6 shadow-xl backdrop-blur-xl">
                {/* 1. Interactive Exams & Graded Answer Sheets */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-tr from-purple-500/10 via-indigo-500/10 to-blue-500/10 border border-purple-200 dark:border-purple-800 space-y-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-purple-200/60 dark:border-purple-800/60">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold shadow-sm">
                        <Award className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                          سجل الاختبارات التفاعلية وأوراق الإجابة المصححة
                        </h4>
                        <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">
                          ورقة إجابتك الكاملة مع النموذج الرسمي وتصحيح الكلمات المفتاحية (Answer Keys)
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200 text-xs font-bold font-mono self-start sm:self-auto">
                      {exams.length} اختبار
                    </span>
                  </div>

                  {exams.length === 0 ? (
                    <div className="p-4 text-center bg-white/60 dark:bg-slate-900/60 rounded-xl border border-dashed border-purple-200 dark:border-purple-800">
                      <p className="text-xs text-slate-500 font-bold">لم تخض أي اختبارات إلكترونية مسجلة بعد.</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">عند حل الاختبار التفاعلي في المعمل أو عبر الرابط المباشر ستجد نتيجته وإجاباتك هنا فوراً.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {exams.map((ex: any, idx: number) => {
                        const isPassed = ex.score >= (ex.passingMarks || ex.totalMarks * 0.6);
                        return (
                          <div
                            key={ex.id || idx}
                            className="p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 shadow-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h5 className="text-xs font-black text-slate-900 dark:text-white leading-snug">
                                  {ex.title}
                                </h5>
                                <p className="text-[10px] text-slate-500 mt-0.5">
                                  {ex.courseName} • {ex.submittedAt || ex.examDate ? new Date(ex.submittedAt || ex.examDate).toLocaleDateString('ar-EG') : 'حديثاً'}
                                </p>
                              </div>
                              <span className={`text-xs font-mono font-black px-2 py-0.5 rounded-lg shrink-0 ${
                                isPassed
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                              }`}>
                                {ex.score} / {ex.totalMarks} ({ex.percentage}%)
                              </span>
                            </div>

                            {(ex.trainerEvaluation || ex.updatedByTrainer) && (
                              <div className="p-2.5 rounded-lg bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-700/50 text-[11px] text-amber-950 dark:text-amber-200 space-y-1">
                                <div className="font-black flex items-center justify-between gap-2">
                                  <span>تقييم المدرب وتوجيهه لك:</span>
                                  {Number(ex.bonusMarks) > 0 && (
                                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-200/70 dark:bg-amber-800/60">
                                      +{ex.bonusMarks} بونص
                                    </span>
                                  )}
                                </div>
                                {ex.trainerEvaluation && (
                                  <p className="leading-relaxed text-slate-700 dark:text-slate-300">{ex.trainerEvaluation}</p>
                                )}
                              </div>
                            )}

                            <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100 dark:border-slate-800/80">
                              <span className="font-bold text-slate-600 dark:text-slate-400">
                                التقدير: <span className="text-amber-600 dark:text-amber-400 font-black">{ex.rating || 'ناجح'}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setSelectedExamReview(ex)}
                                className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <span>عرض ورقة الإجابة والنموذج 📄</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 flex items-center gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
                  <FileText className="w-5 h-5 text-amber-500 dark:text-amber-400" />
                  <span>سجل الواجبات المسلمة وتصحيحات الذكاء الاصطناعي</span>
                </h3>

                {(!homeworks || homeworks.length === 0) ? (
                  <div className="p-8 text-center bg-slate-50/80 dark:bg-slate-950/50 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                    <BookOpen className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto" />
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-bold">لم تقم برفع أي واجبات منزلية بعد.</p>
                    <p className="text-[11px] text-slate-500">
                      يمكنك البدء بالضغط على "إرسال واجب جديد" وتصوير حل التمرين فوراً!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(homeworks || []).map((hw) => (
                      <div
                        key={hw.id}
                        className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all space-y-3 shadow-xs"
                      >
                        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-slate-800/80">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">{hw.taskTitle}</h4>
                              {hw.isSpeedWinner && (
                                <span className="bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-black px-2 py-0.5 rounded-full border border-amber-500/30">
                                  ⚡ وسام السرعة البرقية
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                              تاريخ التسليم: {new Date(hw.submittedAt).toLocaleString('ar-EG')}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {hw.stars ? (
                              <span className="bg-amber-500/10 text-amber-700 dark:text-amber-300 font-bold text-xs px-2.5 py-1 rounded-xl border border-amber-500/30 flex items-center gap-0.5">
                                {'⭐'.repeat(Math.min(5, Math.max(1, hw.stars)))}
                              </span>
                            ) : null}
                            <span className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-mono font-bold text-xs px-2.5 py-1 rounded-xl border border-emerald-500/30">
                              {hw.grade} / {hw.maxGrade} ({hw.percentage}%)
                            </span>
                            <span className="bg-amber-500/10 text-amber-700 dark:text-amber-300 font-mono font-bold text-xs px-2.5 py-1 rounded-xl border border-amber-500/30">
                              +{hw.pointsAwarded} نقطة
                            </span>
                          </div>
                        </div>

                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800">
                          <strong className="text-amber-600 dark:text-amber-400 block mb-1">التقرير الذكي:</strong>
                          {hw.generalFeedback}
                        </p>

                        {/* Detailed Questions & Mistakes Breakdown in History */}
                        {hw.mistakes && hw.mistakes.length > 0 && (
                          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-2">
                            <h5 className="text-[11px] font-black text-slate-800 dark:text-slate-200 flex items-center justify-between">
                              <span className="flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-amber-500" />
                                <span>تفاصيل الأسئلة والإجابات وتوجيهات المعلم:</span>
                              </span>
                              <span className="text-[10px] text-slate-500 font-bold">
                                {hw.mistakes.filter(m => m.isCorrect).length} صح من {hw.mistakes.length} أسئلة
                              </span>
                            </h5>
                            <div className="space-y-1.5 pt-1">
                              {hw.mistakes.map((m, mIdx) => (
                                <div
                                  key={mIdx}
                                  className={`p-2.5 rounded-lg border text-[11px] space-y-1 ${
                                    m.isCorrect
                                      ? 'bg-emerald-500/5 border-emerald-500/20 dark:bg-emerald-950/20'
                                      : 'bg-rose-500/5 border-rose-500/20 dark:bg-rose-950/20'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1.5">
                                    <span className="font-bold flex items-center gap-1">
                                      <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black ${
                                        m.isCorrect ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                                      }`}>
                                        {m.isCorrect ? '✓' : '✗'}
                                      </span>
                                      <span className="text-slate-900 dark:text-slate-100">{m.questionSummary}</span>
                                    </span>
                                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${
                                      m.isCorrect
                                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                        : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                                    }`}>
                                      {m.isCorrect ? 'إتقان تام' : 'يحتاج مراجعة'}
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[10px]">
                                    <div className="bg-white/90 dark:bg-slate-900 p-1.5 rounded border border-slate-200/60 dark:border-slate-800">
                                      <span className="text-slate-500 block font-bold">إجابة الطالب:</span>
                                      <p className="text-slate-800 dark:text-slate-200">{m.studentAnswer}</p>
                                    </div>
                                    <div className="bg-white/90 dark:bg-slate-900 p-1.5 rounded border border-slate-200/60 dark:border-slate-800">
                                      <span className="text-amber-600 dark:text-amber-400 block font-bold">الإجابة النموذجية المعتمدة:</span>
                                      <p className="text-slate-800 dark:text-slate-200">{m.correctAnswer}</p>
                                    </div>
                                  </div>
                                  {m.explanation && (
                                    <p className="text-[10px] text-slate-600 dark:text-slate-300 bg-amber-500/10 p-1.5 rounded border border-amber-500/20">
                                      💡 <strong>توجيه المعلم:</strong> {m.explanation}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Voice Submission Specifics */}
                        {(hw.mediaType === 'audio' || hw.voiceTranscription || hw.conceptsCovered?.length) && (
                          <div className="p-3.5 rounded-xl bg-orange-500/10 border border-orange-500/20 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black text-orange-600 dark:text-orange-400 flex items-center gap-1.5">
                                <Mic className="w-4 h-4" />
                                <span>ملخص فويس مفاهيمي للمحاضرة</span>
                              </span>
                              {hw.studentGradeLevel && (
                                <span className="text-[10px] bg-orange-500/20 text-orange-800 dark:text-orange-200 px-2 py-0.5 rounded-md font-bold">
                                  {hw.studentGradeLevel}
                                </span>
                              )}
                            </div>

                            {/* Audio Player */}
                            {hw.mediaUrl && (
                              <div className="pt-1">
                                <audio controls className="w-full h-9 rounded-lg" src={hw.mediaUrl}>
                                  متصفحك لا يدعم تشغيل الصوت
                                </audio>
                              </div>
                            )}

                            {/* Transcription text */}
                            {hw.voiceTranscription && (
                              <div className="bg-white/80 dark:bg-slate-900/80 p-2.5 rounded-lg border border-orange-500/20 text-xs text-slate-700 dark:text-slate-300">
                                <span className="font-bold text-orange-600 dark:text-orange-400 block mb-0.5">النص المنطوق صوتياً:</span>
                                <p className="italic font-serif">"{hw.voiceTranscription}"</p>
                              </div>
                            )}

                            {/* Concepts Mastered */}
                            {hw.conceptsCovered && hw.conceptsCovered.length > 0 && (
                              <div className="space-y-1">
                                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>مفاهيم علمية أتقنتها في الفويس:</span>
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {hw.conceptsCovered.map((c, i) => (
                                    <span key={i} className="text-[10px] bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 px-2 py-0.5 rounded-full font-bold border border-emerald-500/30">
                                      ✓ {c}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Concept Corrections */}
                            {hw.conceptCorrections && hw.conceptCorrections.length > 0 && (
                              <div className="space-y-1 pt-1">
                                <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                  <AlertCircle className="w-3.5 h-3.5" />
                                  <span>تصحيحات وتدقيقات مفاهيمية للمنهج:</span>
                                </span>
                                <div className="space-y-1">
                                  {hw.conceptCorrections.map((corr: any, i) => (
                                    <div key={i} className="text-[11px] bg-amber-500/10 text-amber-900 dark:text-amber-200 p-2 rounded-lg border border-amber-500/20 space-y-0.5">
                                      {typeof corr === 'string' ? (
                                        corr
                                      ) : (
                                        <>
                                          {corr?.concept && <strong className="block">{corr.concept}</strong>}
                                          {corr?.studentSaid && <span className="block opacity-80">المذكور: {corr.studentSaid}</span>}
                                          {corr?.correctedExplanation && <span className="block">{corr.correctedExplanation}</span>}
                                        </>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {hw.trainerNotes && (
                          <p className="text-xs text-indigo-800 dark:text-indigo-300 leading-relaxed bg-indigo-50 dark:bg-indigo-950/50 p-3 rounded-xl border border-indigo-200 dark:border-indigo-800/60">
                            <strong className="text-indigo-600 dark:text-indigo-400 block mb-1">ملاحظات واعتتماد المدرب:</strong>
                            {hw.trainerNotes}
                          </p>
                        )}

                        {hw.mediaUrl && hw.mediaType !== 'audio' && (
                          <div className="pt-1">
                            <a
                              href={hw.mediaUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-bold"
                            >
                              <ImageIcon className="w-3.5 h-3.5" />
                              <span>عرض صورة / ملف الواجب المرفوع</span>
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {homeworkArchiveNotes && homeworkArchiveNotes.length > 0 && (
                  <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-black text-slate-700 dark:text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-amber-500" />
                        <span>ملاحظات مختصرة عن واجباتك السابقة (أكثر من 7 أيام)</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[10px] border border-amber-500/20">
                        {homeworkArchiveNotes.length} سجل
                      </span>
                    </div>
                    <div className="space-y-2">
                      {homeworkArchiveNotes.slice(0, 15).map((noteItem: any) => (
                        <div
                          key={noteItem.id}
                          className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 flex items-start justify-between gap-3 text-xs"
                        >
                          <div className="space-y-0.5">
                            <div className="font-bold text-slate-900 dark:text-slate-100">{noteItem.taskTitle}</div>
                            <div className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">{noteItem.note}</div>
                          </div>
                          {noteItem.grade !== undefined && noteItem.grade !== null && (
                            <span className="shrink-0 font-mono font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-xl text-[11px]">
                              {noteItem.grade}/{noteItem.maxGrade || 100}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB: UNIFIED STUDY, REVISION PLAN & LECTURE RECAP HUB */}
            {activeTab === 'recap_tasks' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-3.5 py-2.5 shadow-2xs">
                  <button
                    type="button"
                    onClick={goBackTab}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>رجوع إلى {tabHistory.length > 0 ? TAB_LABELS_AR[tabHistory[tabHistory.length - 1]] : 'النجاح بوك'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToTab('nagah_book')}
                    className="text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Home className="w-3.5 h-3.5" />
                    <span>النجاح بوك</span>
                  </button>
                </div>
                <GradeStudyAndPracticeHub
                  student={student}
                  authorName={trainer?.name || 'د. محمد رمضان بخيت'}
                  onToast={showPortalToast}
                  defaultSection="summary"
                />
                <LectureRecapManager
                  studentGradeLevel={student?.grade || student?.stage || student?.schoolGrade || student?.courseName || student?.groupName || ''}
                  studentGroupId={student?.groupId}
                  studentGroupName={student?.groupName}
                  studentCourseId={student?.courseId}
                  studentName={student?.fullName || 'طالب متميز'}
                  studentCode={student?.code || 'STU-001'}
                  onNavigateToHomework={(taskTitle) => {
                    setSelectedTaskTitle(taskTitle);
                    navigateToTab('submit');
                  }}
                />
              </div>
            )}

            {/* TAB 3: BADGES AND ACHIEVEMENTS */}
            {activeTab === 'badges' && (
              <div className="bg-white/80 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 md:p-6 space-y-4 shadow-xl backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-amber-500 dark:text-amber-400" />
                    <span>سجل الأوسمة والجوائز والأوسمة السريعة</span>
                  </h3>
                  <span className="text-xs text-amber-600 dark:text-amber-400 font-bold">
                    إجمالي الأوسمة: {(badges || []).length}
                  </span>
                </div>

                {(!badges || badges.length === 0) ? (
                  <div className="p-8 text-center bg-slate-50/80 dark:bg-slate-950/50 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                    <Award className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto" />
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-bold">لا يوجد أوسمة مسجلة حالياً.</p>
                    <p className="text-[11px] text-slate-500">
                      كن أسرع طالب يسلم الواجب بعد المحاضرة فوراً لتحصل على "وسام السرعة البرقية" ⚡!
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(badges || []).map((b) => (
                      <div
                        key={b.id}
                        className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800 flex items-center justify-between gap-3.5 shadow-md"
                      >
                        <div className="flex items-center gap-3.5">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 text-slate-950 flex items-center justify-center text-2xl font-black shrink-0 shadow-lg">
                            {b.icon || '🏅'}
                          </div>

                          <div className="space-y-1">
                            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">{b.badgeTitle || (b as any).title}</h4>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                              {(b as any).description || (b as any).category || 'تكريم وتميز'} • <strong className="text-amber-600 dark:text-amber-400 font-mono">+{b.points || 30} نقطة</strong>
                            </p>
                            <span className="text-[9px] text-slate-500 block">
                              تاريخ المنح: {(b as any).date || (b.awardedAt ? new Date(b.awardedAt).toLocaleDateString('ar-EG') : 'اليوم')}
                            </span>
                          </div>
                        </div>

                        {/* Social Share for Badge */}
                        <div className="flex flex-col gap-1 items-center border-r border-slate-200 dark:border-slate-800 pr-3 shrink-0">
                          <span className="text-[8px] text-slate-500 font-bold">مشاركة:</span>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const text = `الحمد لله! حصلت على "${b.badgeTitle}" تميزاً وسرعةً في دورة البرمجة والذكاء الاصطناعي من مركز النجاح للتدريب والاستشارات! ⚡🏆`;
                                window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
                              }}
                              className="text-emerald-500 hover:text-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors"
                              title="مشاركة عبر واتساب"
                            >
                              <MessageSquare className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const text = `الحمد لله! حصلت على "${b.badgeTitle}" تميزاً وسرعةً في دورة البرمجة والذكاء الاصطناعي من مركز النجاح للتدريب والاستشارات! ⚡🏆`;
                                window.open(`https://www.facebook.com/sharer/sharer.php?quote=${encodeURIComponent(text)}&u=${encodeURIComponent(window.location.origin)}`, '_blank');
                              }}
                              className="text-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                              title="مشاركة على فيسبوك"
                            >
                              <Facebook className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: LAB SCHEDULE */}
            {activeTab === 'schedule' && (
              <div className="bg-white/80 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 md:p-6 space-y-4 shadow-xl backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-amber-500 dark:text-amber-400" />
                    <span>جدول المواعيد وقاعة المعمل المقررة للمجموعة</span>
                  </h3>
                </div>

                {/* Prominent Next Lecture Countdown Banner */}
                {!isSuspended && student?.groupDetails ? (
                  <NextLectureWidget groupDetails={student.groupDetails} variant="banner" />
                ) : isSuspended ? (
                  <div className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/20 border border-rose-300 dark:border-rose-800 text-center space-y-1">
                    <p className="font-black text-xs text-rose-800 dark:text-rose-300">🛑 حساب الطالب متوقف / منسحب حالياً</p>
                    <p className="text-[11px] text-rose-700 dark:text-rose-400">لا يوجد مواعيد محاضرات نشطة مسجلة طوال فترة التوقف.</p>
                  </div>
                ) : null}

                {(!labSchedules || labSchedules.length === 0) ? (
                  <div className="p-8 text-center bg-slate-50/80 dark:bg-slate-950/50 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                    <Clock className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto" />
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-bold">مواعيد المعمل مسجلة وفق جدول المجموعة الرئيسي.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(labSchedules || []).map((s) => (
                      <div key={s.id} className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800 space-y-1.5 shadow-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-amber-600 dark:text-amber-300">{s.dayOfWeek}</span>
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">{s.roomName}</span>
                        </div>
                        <p className="text-xs text-slate-800 dark:text-slate-200">
                          الوقت: <span className="font-mono text-amber-600 dark:text-amber-300 font-bold">{s.timeDisplay || `${s.startTime} - ${s.endTime}`}</span>
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          المجموعة: {s.groupName} ({s.courseName})
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 5: CERTIFICATES */}
            {activeTab === 'certificates' && (
              <div className="space-y-6">
                {/* English Name Customization Card */}
                <div className="bg-gradient-to-br from-blue-500/10 via-white dark:via-slate-900 to-indigo-500/10 border-2 border-blue-500/30 rounded-3xl p-5 md:p-6 shadow-xl backdrop-blur-xl space-y-4">
                  <div className="flex items-center justify-between border-b border-blue-500/20 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black">
                        EN
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-slate-900 dark:text-slate-100">تعديل الاسم الإنجليزي للشهادات</h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">يمكنك تعديل وترتيب حروف اسمك باللغة الإنجليزية للشهادة (يبقى الاسم العربي والكود ثابتين دون تغيير)</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Locked Arabic Name */}
                    <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1">
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold block">الاسم العربي (ثابت ومحمي)</span>
                      <strong className="text-xs font-black text-slate-900 dark:text-slate-100 truncate block">
                        {student?.fullName || '—'}
                      </strong>
                    </div>

                    {/* Locked Student Code */}
                    <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1">
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold block">كود الطالب (ثابت ومحمي)</span>
                      <strong className="text-xs font-mono font-black text-blue-600 dark:text-blue-400 block">
                        {student?.code || '—'}
                      </strong>
                    </div>

                    {/* Editable English Name Input */}
                    <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border-2 border-blue-400/60 space-y-1 flex flex-col justify-between">
                      <span className="text-[10px] text-blue-600 dark:text-blue-300 font-black block">الاسم بالإنجليزية (قابل للتعديل والتهجئة)</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          dir="ltr"
                          value={englishNameInput}
                          onChange={e => setEnglishNameInput(e.target.value)}
                          placeholder="e.g. Mohamed Ahmed Ali"
                          className="w-full bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-bold text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                          type="button"
                          disabled={isSavingEnglishName}
                          onClick={handleSaveEnglishName}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-black text-xs shrink-0 shadow-md cursor-pointer disabled:opacity-50"
                        >
                          {isSavingEnglishName ? 'جار الحفظ...' : 'حفظ'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Certificates List */}
                <div className="bg-white/80 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 md:p-6 space-y-4 shadow-xl backdrop-blur-xl">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <Award className="w-5 h-5 text-amber-500 dark:text-amber-400" />
                      <span>الشهادات التدريبية المعتمدة الصادرة باسم الطالب</span>
                    </h3>
                    <span className="text-xs text-amber-600 dark:text-amber-400 font-bold">
                      عدد الشهادات: {certificates.length}
                    </span>
                  </div>

                  {(!certificates || certificates.length === 0) ? (
                    <div className="p-8 text-center bg-slate-50/80 dark:bg-slate-950/50 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                      <Award className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto" />
                      <p className="text-xs text-slate-600 dark:text-slate-400 font-bold">لم يتم إصدار شهادات معتمدة لهذا الطالب بعد.</p>
                      <p className="text-[11px] text-slate-500">
                        سيتم ظهور الشهادة هنا فور تم اعتمادها وإصدارها من إدارة المركز.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-6">
                      {certificates.map((cert) => {
                        const currentTheme = certThemes[cert.id] || 'royal_gold';
                        const themeSpec = CERTIFICATE_LIGHT_THEMES[currentTheme];
                        const isCertEn = Boolean(cert.isEnglish);
                        const savedEnName = (englishNameInput.trim() || student?.englishName || cert.traineeNameEn || cert.studentNameEn || '').trim();
                        const displayedName = isCertEn && savedEnName ? savedEnName : (cert.traineeName || student?.fullName);

                        return (
                          <div
                            key={cert.id}
                            id={`cert-card-${cert.id}`}
                            className="bg-gradient-to-br from-amber-500/5 via-white dark:via-slate-950 to-amber-900/10 border-2 border-amber-500/40 rounded-3xl p-6 relative overflow-hidden shadow-2xl space-y-4 backdrop-blur-xl"
                          >
                            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-amber-500/20 pb-4">
                              <div className="flex items-center gap-3">
                                <div className="w-14 h-14 rounded-2xl bg-white p-1 border border-amber-500/40 shadow-md flex items-center justify-center shrink-0">
                                  <img src="/icon-512.png" alt="النجاح" className="w-full h-full object-contain rounded-full" />
                                </div>
                                <div>
                                  <span className="bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold text-[10px] px-2.5 py-0.5 rounded-full border border-amber-500/30 mb-1 inline-block">
                                    {cert.title || (cert.type === 'appreciation' || String(cert.grade || '').includes('وسام') ? 'شهادة تقدير ووسام تميز 🎖️' : 'شهادة تدريبية معتمدة 📜')}
                                  </span>
                                  <h4 className="text-base font-black text-slate-900 dark:text-slate-100">{cert.courseName}</h4>
                                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">رقم الشهادة: {cert.certificateNumber}</p>
                                </div>
                              </div>

                              {/* Theme Selector Dropdown */}
                              <div className="flex items-center gap-3">
                                <div className="flex flex-col gap-1">
                                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">اختر شكل وثيم الشهادة:</span>
                                  <select
                                    value={currentTheme}
                                    onChange={e => setCertThemes(prev => ({ ...prev, [cert.id]: e.target.value as CertificateThemeId }))}
                                    className="bg-white dark:bg-slate-800 border border-amber-500/40 rounded-xl px-3 py-1.5 text-xs font-black text-amber-700 dark:text-amber-300 focus:outline-none shadow-xs"
                                  >
                                    {Object.values(CERTIFICATE_LIGHT_THEMES).map(th => (
                                      <option key={th.id} value={th.id}>
                                        {th.name}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="text-center hidden sm:block">
                                  <img src="/stamp.svg" alt="ختم النجاح" className="w-14 h-14 object-contain opacity-90 transform -rotate-6" />
                                </div>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-900/80 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 text-center text-xs">
                              <div>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">اسم الطالب (المعتمد)</span>
                                <strong className="text-amber-700 dark:text-amber-300">{displayedName}</strong>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">التقدير العام</span>
                                <strong className="text-emerald-600 dark:text-emerald-400">{cert.grade || 'ممتاز'}</strong>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">تاريخ الإصدار</span>
                                <strong className="text-slate-800 dark:text-slate-200 font-mono">{cert.issueDate}</strong>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">المدرب المحاضر</span>
                                <strong className="text-slate-800 dark:text-slate-200">{cert.trainerName || 'المدرب المعتمد'}</strong>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold ml-1">مشاركة:</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const text = `الحمد لله حمداً كثيراً! حصلت على شهادة معتمدة ورسمية في دورة "${cert.courseName}" من مركز النجاح للتدريب والاستشارات! 🎓🏆`;
                                    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
                                  }}
                                  className="text-emerald-500 hover:text-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors"
                                  title="مشاركة عبر واتساب"
                                >
                                  <MessageSquare className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const text = `الحمد لله حمداً كثيراً! حصلت على شهادة معتمدة ورسمية في دورة "${cert.courseName}" من مركز النجاح للتدريب والاستشارات! 🎓🏆`;
                                    window.open(`https://www.facebook.com/sharer/sharer.php?quote=${encodeURIComponent(text)}&u=${encodeURIComponent(window.location.origin)}`, '_blank');
                                  }}
                                  className="text-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                                  title="مشاركة على فيسبوك"
                                >
                                  <Facebook className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const text = `الحمد لله! حصلت على شهادة معتمدة ورسمية في دورة "${cert.courseName}" من مركز النجاح للتدريب والاستشارات! 🎓🏆`;
                                    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, '_blank');
                                  }}
                                  className="text-sky-500 hover:text-sky-600 dark:text-sky-400 dark:hover:text-sky-300 transition-colors"
                                  title="مشاركة على تويتر"
                                >
                                  <Twitter className="w-4 h-4" />
                                </button>
                              </div>

                              <div className="flex items-center gap-2 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPreviewTheme(currentTheme);
                                    setPreviewIsEnglish(isCertEn);
                                    setPreviewModalCert(cert);
                                  }}
                                  className="px-4 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
                                >
                                  <Sparkles className="w-4 h-4" />
                                  <span>معاينة الشهادة</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handlePrintCert(cert, currentTheme, false)}
                                  className="px-3.5 py-2 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
                                >
                                  <Printer className="w-4 h-4" />
                                  <span>طباعة بالعربية (PDF)</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handlePrintCert(cert, currentTheme, true)}
                                  className="px-3.5 py-2 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
                                  title="طباعة الشهادة بالاسم الإنجليزي المحفوظ"
                                >
                                  <Globe className="w-4 h-4" />
                                  <span>طباعة بالإنجليزية</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDownloadCertImage(cert.id, displayedName)}
                                  className="px-4 py-2 rounded-2xl bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 transition-all border border-slate-200 dark:border-slate-700 shadow-xs cursor-pointer"
                                >
                                  <Download className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                                  <span>تحميل (PNG)</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Live Certificate Preview Modal */}
                {previewModalCert && (
                  <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-5xl h-[88vh] sm:h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                      <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-black">
                            📜
                          </div>
                          <div>
                            <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">معاينة الشهادة التدريبية</h3>
                            <p className="text-[11px] text-slate-500">{previewModalCert.courseName}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewModalCert(null)}
                            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                      </div>

                      {/* Modal Toolbar: Theme & Language Switcher */}
                      <div className="p-3 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-600 dark:text-slate-400">الثيم الفني:</span>
                          <select
                            value={previewTheme}
                            onChange={e => setPreviewTheme(e.target.value as CertificateThemeId)}
                            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 font-bold text-slate-800 dark:text-slate-200"
                          >
                            {Object.values(CERTIFICATE_LIGHT_THEMES).map(th => (
                              <option key={th.id} value={th.id}>{th.name}</option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => setPreviewIsEnglish(prev => !prev)}
                            className={`px-3 py-1.5 rounded-xl font-bold border transition-all ${
                              previewIsEnglish
                                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {previewIsEnglish ? '🌐 اللغة: English' : '🌐 اللغة: العربية'}
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handlePrintCert(previewModalCert, previewTheme, previewIsEnglish)}
                            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl flex items-center gap-1.5 shadow-md cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                            <span>طباعة / حفظ PDF</span>
                          </button>
                        </div>
                      </div>

                      {/* Iframe Preview Container */}
                      <div className="flex-1 min-h-0 bg-slate-200 dark:bg-slate-950 p-2 sm:p-4 overflow-hidden flex items-center justify-center">
                        <FullscreenScaledCertIframe
                          title="Certificate Preview"
                          srcDoc={buildWallCertificateSrcDoc({
                            ...previewModalCert,
                            templateTheme: previewTheme,
                            isEnglish: previewIsEnglish,
                            language: previewIsEnglish ? 'en' : 'ar',
                            traineeName: previewIsEnglish && (englishNameInput.trim() || student?.englishName) ? (englishNameInput.trim() || student?.englishName) : (previewModalCert.traineeName || student?.fullName),
                            traineeNameEn: (englishNameInput.trim() || student?.englishName || previewModalCert.traineeNameEn || undefined),
                            traineePhoto: getResolvedTraineePhoto(student) || student?.photoUrl || previewModalCert.traineePhoto || undefined,
                            traineeCode: previewModalCert.traineeCode || student?.code,
                            logoUrl: previewModalCert.logoUrl || '/logo.png',
                            centerName: previewModalCert.centerName || 'مركز النجاح للتدريب والاستشارات'
                          })}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB: PROFILE (SETTINGS & SECURITY) */}
            {activeTab === 'profile' && (
              <div className="bg-white/80 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 md:p-6 space-y-6 shadow-xl backdrop-blur-xl">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-800">
                  <Settings className="w-5 h-5 text-amber-500 dark:text-amber-400" />
                  <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">إعدادات الملف الشخصي وحماية الحساب</h3>
                </div>

                <form onSubmit={handleUpdateProfile} className="space-y-6">
                  {/* Account Password Section */}
                  <div className="space-y-3 p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800/80">
                    <h4 className="text-xs font-black text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                      <Lock className="w-4 h-4 text-amber-500" />
                      <span>تأمين البوابة الإلكترونية وحماية حساب الطالب</span>
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                      بوابة الطالب محمية دائماً بالتحقق الثنائي. يمكنك هنا تغيير كلمة المرور الخاصة بك (يتم تشفيرها فوراً وإرسال إشعار أمان تلقائي لولي الأمر والإدارة).
                    </p>

                    {student?.hasPassword && (
                      <div>
                        <label className="block text-[11px] text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                          كلمة المرور الحالية:
                        </label>
                        <input
                          type="password"
                          autoComplete="current-password"
                          data-lpignore="true"
                          value={currentPasswordForm}
                          onChange={(e) => setCurrentPasswordForm(e.target.value)}
                          placeholder="أدخل كلمة المرور الحالية قبل تغييرها..."
                          className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-transparent shadow-xs"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                        كلمة المرور الجديدة (اتركها فارغة إذا كنت تحدث روابط التواصل فقط):
                      </label>
                      <input
                        type="password"
                        autoComplete="new-password"
                        data-lpignore="true"
                        value={portalPasswordForm}
                        onChange={(e) => setPortalPasswordForm(e.target.value)}
                        placeholder="اكتب كلمة مرور قوية (4 أحرف أو أرقام على الأقل)"
                        className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-transparent shadow-xs"
                      />
                    </div>

                    {portalPasswordForm.trim().length > 0 && (
                      <div>
                        <label className="block text-[11px] text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                          تأكيد كلمة المرور الجديدة:
                        </label>
                        <input
                          type="password"
                          autoComplete="new-password"
                          data-lpignore="true"
                          value={confirmPasswordForm}
                          onChange={(e) => setConfirmPasswordForm(e.target.value)}
                          placeholder="أعد كتابة كلمة المرور الجديدة للتأكيد"
                          className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-transparent shadow-xs"
                        />
                      </div>
                    )}
                  </div>

                  {/* Connected Social Profiles */}
                  <div className="space-y-4 p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800/80">
                    <h4 className="text-xs font-black text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-amber-500" />
                      <span>ربط حساباتك على منصات التواصل الاجتماعي لعرضها لزملائك</span>
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                      تساعدك هذه الروابط على مشاركة إنجازاتك وتواصل زملائك في المركز معك مباشرة من جدار التميز والمنشورات.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[11px] text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1.5 mb-1">
                          <Facebook className="w-3.5 h-3.5 text-blue-500" />
                          <span>رابط حساب فيسبوك (Facebook URL):</span>
                        </label>
                        <input
                          type="url"
                          value={facebookUrl}
                          onChange={(e) => setFacebookUrl(e.target.value)}
                          placeholder="https://facebook.com/your-username"
                          className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-transparent font-mono text-left shadow-xs"
                          dir="ltr"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1.5 mb-1">
                          <Linkedin className="w-3.5 h-3.5 text-blue-500" />
                          <span>رابط حساب لينكد إن (LinkedIn URL):</span>
                        </label>
                        <input
                          type="url"
                          value={linkedinUrl}
                          onChange={(e) => setLinkedinUrl(e.target.value)}
                          placeholder="https://linkedin.com/in/your-username"
                          className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-transparent font-mono text-left shadow-xs"
                          dir="ltr"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1.5 mb-1">
                          <Twitter className="w-3.5 h-3.5 text-sky-500" />
                          <span>رابط حساب تويتر / إكس (Twitter URL):</span>
                        </label>
                        <input
                          type="url"
                          value={twitterUrl}
                          onChange={(e) => setTwitterUrl(e.target.value)}
                          placeholder="https://twitter.com/your-username"
                          className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-transparent font-mono text-left shadow-xs"
                          dir="ltr"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1.5 mb-1">
                          <Instagram className="w-3.5 h-3.5 text-pink-500" />
                          <span>رابط حساب انستجرام (Instagram URL):</span>
                        </label>
                        <input
                          type="url"
                          value={instagramUrl}
                          onChange={(e) => setInstagramUrl(e.target.value)}
                          placeholder="https://instagram.com/your-username"
                          className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-transparent font-mono text-left shadow-xs"
                          dir="ltr"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1.5 mb-1">
                          <Github className="w-3.5 h-3.5 text-purple-500" />
                          <span>رابط حساب جيتهاب (GitHub URL):</span>
                        </label>
                        <input
                          type="url"
                          value={githubUrl}
                          onChange={(e) => setGithubUrl(e.target.value)}
                          placeholder="https://github.com/your-username"
                          className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-transparent font-mono text-left shadow-xs"
                          dir="ltr"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1.5 mb-1">
                          <Youtube className="w-3.5 h-3.5 text-red-500" />
                          <span>رابط قناة يوتيوب (YouTube URL):</span>
                        </label>
                        <input
                          type="url"
                          value={youtubeUrl}
                          onChange={(e) => setYoutubeUrl(e.target.value)}
                          placeholder="https://youtube.com/@your-channel"
                          className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-transparent font-mono text-left shadow-xs"
                          dir="ltr"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={saveProfileLoading}
                      className="px-6 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-300 dark:disabled:bg-slate-850 text-slate-950 font-black text-xs sm:text-sm flex items-center gap-1.5 transition-all shadow-md"
                    >
                      {saveProfileLoading ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                          <span>جاري حفظ التغييرات...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>حفظ وإغلاق التعديلات</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB: AI LANGUAGE LAB (STUDENT EXPERIENCE) */}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* POPUP MODAL FOR DIRECT MESSAGES FROM CENTER / TRAINER */}
      {activeMessageModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white/95 dark:bg-slate-900 border-2 border-amber-500/50 rounded-3xl p-6 max-w-lg w-full space-y-5 shadow-2xl relative backdrop-blur-xl">
            <button
              type="button"
              onClick={() => setActiveMessageModal(null)}
              className="absolute left-4 top-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-500 dark:text-amber-400 flex items-center justify-center text-xl shrink-0">
                💬
              </div>
              <div>
                <span className="bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-500/30">
                  رسالة جديدة من إدارة المركز
                </span>
                <h3 className="text-base font-black text-slate-900 dark:text-slate-100">{activeMessageModal.title || 'تنبيه هـام'}</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{activeMessageModal.senderName || 'النجاح للتدريب والاستشارات'}</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-xs md:text-sm leading-relaxed whitespace-pre-wrap">
              {activeMessageModal.message}
            </div>

            <div className="flex items-center gap-3">
              <a
                href={`https://wa.me/201001500686?text=${encodeURIComponent(`مرحباً إدارة النجاح للتدريب والاستشارات، استلمت رسالتكم: "${activeMessageModal.title}"`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg"
              >
                <Send className="w-4 h-4" />
                <span>الرد عبر الواتساب المباشر 💬</span>
              </a>

              <button
                type="button"
                onClick={() => setActiveMessageModal(null)}
                className="px-5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-colors"
              >
                تمت القراءة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Photo Crop & AI Dress-Up Studio Modal */}
      <StudentPhotoCropperModal
        isOpen={isPhotoStudioOpen}
        onClose={() => setIsPhotoStudioOpen(false)}
        initialImage={student?.photoUrl}
        studentName={student?.fullName || 'الطالب'}
        onSavePhoto={async (finalPhoto) => {
          if (!student) return;
          let optimizedPhoto = finalPhoto;
          try {
            optimizedPhoto = await compressImage(finalPhoto, 320, 320, 0.68);
          } catch (e) {
            console.warn('Photo compression fallback:', e);
          }

          const applyAndBroadcast = (resolvedUrl: string) => {
            setStudent((prev: any) => prev ? ({ ...prev, photoUrl: resolvedUrl, photo: resolvedUrl }) : null);
            try {
              localStorage.setItem('student_session_photo_' + student.id, resolvedUrl);
              if (student.code) localStorage.setItem('student_session_photo_' + student.code, resolvedUrl);
              if ((student as any).studentCode) localStorage.setItem('student_session_photo_' + (student as any).studentCode, resolvedUrl);
            } catch {}

            try {
              const activeStr = localStorage.getItem('nagah_student_active_session');
              if (activeStr) {
                const parsed = JSON.parse(activeStr);
                if (parsed && parsed.student) {
                  parsed.student.photoUrl = resolvedUrl;
                  localStorage.setItem('nagah_student_active_session', JSON.stringify(parsed));
                  resilientOfflineService.saveToCache('student', parsed);
                }
              }
            } catch {}

            try {
              window.dispatchEvent(new CustomEvent('nagah_photo_updated', {
                detail: { traineeId: student.id, code: student.code, photoUrl: resolvedUrl }
              }));
              window.dispatchEvent(new CustomEvent('nagah_trainee_mutated', {
                detail: { traineeId: student.id, updates: { photoUrl: resolvedUrl } }
              }));
              if (typeof BroadcastChannel !== 'undefined') {
                const ch = new BroadcastChannel('nagah_sync');
                ch.postMessage({ type: 'photo_updated', traineeId: student.id, code: student.code, photoUrl: resolvedUrl });
                ch.close();
              }
            } catch {}
          };

          // Instant optimistic UI update
          applyAndBroadcast(optimizedPhoto);

          // Persist to Backend Express API + Cloud Media Firestore Sync & reconcile canonical server URL
          try {
            const resp: any = await api.updateStudentPhoto({
              traineeId: student.id || student.code,
              photoUrl: optimizedPhoto
            });
            if (resp?.photoUrl && resp.photoUrl !== optimizedPhoto) {
              applyAndBroadcast(resp.photoUrl);
            }
          } catch (err) {
            console.warn('Backend photo save warning:', err);
            try {
              const portalToken =
                sessionStorage.getItem('nagah_student_portal_token') ||
                localStorage.getItem('nagah_student_portal_token') ||
                sessionStorage.getItem('success_v7_token') ||
                localStorage.getItem('success_v7_token');
              const fallbackRes = await portalFetch('/api/student/update-photo', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  ...(portalToken ? { Authorization: `Bearer ${portalToken}` } : {})
                },
                body: JSON.stringify({ traineeId: student.id || student.code, photoUrl: optimizedPhoto })
              });
              const fallbackJson = await fallbackRes.json().catch(() => null);
              if (fallbackJson?.photoUrl && fallbackJson.photoUrl !== optimizedPhoto) {
                applyAndBroadcast(fallbackJson.photoUrl);
              }
            } catch {}
          }
        }}
      />

      {/* Footer */}
      <footer className="bg-white/90 dark:bg-slate-900/90 border-t border-slate-200/90 dark:border-slate-800 p-4 text-center text-xs font-bold text-slate-700 dark:text-slate-300 backdrop-blur-md">
        النجاح للتدريب والاستشارات - نظام المتابعة وتصحيح الواجبات الذكي بالذكاء الاصطناعي © {new Date().getFullYear()}
      </footer>

      {/* Notifications Panel (Local-First Real Student Notifications) */}
      {isNotificationsOpen && (
        <div className="fixed inset-0 z-[10050] flex items-center justify-center p-4 bg-black/60 dark:bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsNotificationsOpen(false)}>
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800" onClick={e => e.stopPropagation()}>
            <div className="bg-slate-50 dark:bg-slate-900 p-4 flex items-center justify-between text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-amber-500 dark:text-amber-400" />
                <h3 className="font-bold">الإشعارات ({studentNotifications.length})</h3>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const sid = student?.id || student?.code;
                    if (!sid) return;
                    setIsLoadingStudentNotifs(true);
                    portalFetch(`/api/public/student-notifications/${encodeURIComponent(sid)}`, { cache: 'no-store' })
                      .then((r) => (r.ok ? r.json() : null))
                      .then((d) => {
                        if (d && Array.isArray(d.notifications)) setStudentNotifications(d.notifications);
                      })
                      .catch(() => {})
                      .finally(() => setIsLoadingStudentNotifs(false));
                  }}
                  className="text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-300 p-1 rounded-lg text-xs font-bold cursor-pointer"
                  title="تحديث الإشعارات"
                >
                  ↻
                </button>
                <button onClick={() => setIsNotificationsOpen(false)} className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white p-1 rounded-lg cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-4 max-h-[420px] overflow-y-auto space-y-2.5 bg-slate-50 dark:bg-slate-950/60">
              {!isLabTrainerPreview && student && (student.mustChangePassword || student.hasPassword === false) && (
                <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-400/70 p-3 space-y-2">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <h4 className="text-xs font-black text-amber-950 dark:text-amber-100">
                        حسابك يعمل بالدخول المبدئي فقط
                      </h4>
                      <p className="text-[11px] text-amber-900/80 dark:text-amber-200/85 mt-0.5">
                        أنشئ كلمة مرور خاصة بك لحماية نقاطك وواجباتك وشهاداتك.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsNotificationsOpen(false);
                      setMustChangePasswordOpen(true);
                    }}
                    className="w-full py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] cursor-pointer"
                  >
                    تأمين الحساب الآن
                  </button>
                </div>
              )}
              {isLoadingStudentNotifs ? (
                <div className="text-center py-8 text-xs font-bold text-slate-500">جاري تحميل الإشعارات...</div>
              ) : studentNotifications.length === 0 ? (
                <div className="text-center py-8 text-xs font-bold text-slate-500 dark:text-slate-400">
                  لا توجد إشعارات جديدة حالياً — ستظهر هنا تقييماتك ونقاطك وإعلانات المجموعة فور صدورها.
                </div>
              ) : (
                studentNotifications.map((notif) => (
                  <div key={notif.id} className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
                    <div className="flex items-start gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        notif.type === 'points'
                          ? 'bg-amber-100 dark:bg-amber-950/50'
                          : notif.type === 'homework'
                            ? 'bg-emerald-100 dark:bg-emerald-950/50'
                            : 'bg-indigo-100 dark:bg-indigo-950/50'
                      }`}>
                        {notif.type === 'points' ? (
                          <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug">{notif.title}</h4>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">{notif.message}</p>
                        {notif.createdAt && (
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 block">
                            {new Date(notif.createdAt).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Kahoot Game Modal for Student Portal */}
      {activeKahootGameTask && (
        <KahootGameModal
          assignment={{
            id: activeKahootGameTask.id || `task-${Date.now()}`,
            title: activeKahootGameTask.title,
            courseName: activeKahootGameTask.courseName || student?.courseName,
            totalMarks: activeKahootGameTask.maxPoints || 100,
            dueDate: activeKahootGameTask.dueDate || new Date().toISOString(),
            preventLateSubmission: false,
            quizGame: activeKahootGameTask.quizGame
          } as any}
          currentStudentId={student?.id}
          currentStudentName={student?.fullName}
          onClose={() => setActiveKahootGameTask(null)}
          onCompleted={(newSub) => {
            if (newSub) {
              setHomeworks(prev => [newSub, ...prev]);
            }
          }}
          onShowToast={(msg) => showPortalToast(msg, 'success')}
        />
      )}

      {/* Voice Summary Conceptual Recorder Modal */}
      {isVoiceSummaryModalOpen && (
        <VoiceSummaryRecorderModal
          isOpen={isVoiceSummaryModalOpen}
          onClose={() => setIsVoiceSummaryModalOpen(false)}
          studentData={student ? {
            id: student.id,
            code: student.code,
            fullName: student.fullName,
            courseName: student.courseName,
            groupName: student.groupName,
            grade: student.grade,
            stage: student.stage,
            schoolGrade: student.schoolGrade,
            courseId: student.courseId,
            groupId: student.groupId,
            studentCode: student.code
          } : undefined}
          defaultTaskTitle={selectedTaskTitle || customTaskTitle || undefined}
          onSubmissionSuccess={(newSub) => {
            if (newSub) {
              setHomeworks(prev => [newSub, ...prev]);
              setSubmitSuccessMsg(`تم تسجيل ملخص الفويس وتقييمه بنجاح وحصلت على ${newSub.grade}/${newSub.maxGrade} (+${newSub.pointsAwarded} نقطة)!`);
              setLastSubmissionResult(newSub);
              if (student) {
                setStudent(prev => prev ? { ...prev, points: prev.points + (newSub.pointsAwarded || 0), totalPoints: (prev.totalPoints || prev.points) + (newSub.pointsAwarded || 0) } : null);
              }
            }
          }}
          onShowToast={(msg) => alert(msg)}
        />
      )}



      {/* Full Page Zoom Modal for Uploaded Pages */}
      {previewZoomImage && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative max-w-4xl max-h-[90vh] bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col items-center">
            <button
              onClick={() => setPreviewZoomImage(null)}
              className="absolute top-3 left-3 bg-slate-900/60 hover:bg-slate-900 text-white p-2 rounded-xl backdrop-blur-md z-10 cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={previewZoomImage}
              alt="تكبير صفحة الواجب"
              className="max-h-[80vh] w-auto object-contain rounded-xl"
            />
          </div>
        </div>
      )}

      {/* Embedded Live External Game Modal (Kahoot / ClassPoint) */}
      {isEmbeddedExternalModalOpen && activeExternalBroadcast && (() => {
        const platLower = String(activeExternalBroadcast.platform || '').toLowerCase();
        const resolvedUrl = platLower.includes('kahoot')
          ? (activeExternalBroadcast.gamePin ? `https://kahoot.it/?pin=${activeExternalBroadcast.gamePin}` : 'https://kahoot.it')
          : platLower.includes('classpoint')
          ? (activeExternalBroadcast.url || 'https://www.classpoint.app')
          : platLower.includes('quizizz')
          ? (activeExternalBroadcast.gamePin ? `https://quizizz.com/join?gc=${activeExternalBroadcast.gamePin}` : 'https://quizizz.com/join')
          : (activeExternalBroadcast.url || (activeExternalBroadcast.gamePin ? `https://kahoot.it/?pin=${activeExternalBroadcast.gamePin}` : 'https://www.classpoint.app'));

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
            <div className="bg-slate-900 border-2 border-purple-500/60 rounded-3xl w-full max-w-4xl h-[90vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="p-4 bg-purple-950/90 border-b border-purple-800 flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-2xl shrink-0">🎮</span>
                  <div className="min-w-0">
                    <h3 className="text-white font-black text-sm sm:text-base truncate">
                      {activeExternalBroadcast.title || 'مسابقة تفاعلية مباشرة'}
                    </h3>
                    <p className="text-xs text-purple-300 flex items-center gap-2 flex-wrap">
                      {activeExternalBroadcast.gamePin && (
                        <span>
                          كود اللعبة (PIN): <strong className="text-amber-300 font-mono font-black">{activeExternalBroadcast.gamePin}</strong>
                        </span>
                      )}
                      <span>
                        اسمك الإنجليزي: <strong dir="ltr" className="text-emerald-300 font-mono font-black">{studentEnglishName}</strong>
                      </span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={copyStudentEnglishName}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>نسخ الاسم الإنجليزي</span>
                  </button>
                  <a
                    href={resolvedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={copyStudentEnglishName}
                    className="px-3 py-1.5 bg-purple-700 hover:bg-purple-600 text-white rounded-xl text-xs font-bold flex items-center gap-1"
                  >
                    <span>فتح بنافذة كاملة</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    onClick={() => setIsEmbeddedExternalModalOpen(false)}
                    className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="flex-1 bg-slate-950 relative">
                <iframe
                  src={resolvedUrl}
                  className="w-full h-full border-0"
                  title="Live Kahoot / ClassPoint Game"
                  allow="fullscreen; clipboard-read; clipboard-write"
                />
              </div>
            </div>
          </div>
        );
      })()}

      {/* Session Celebration Overlay */}
      <SessionCelebrationOverlay
        isOpen={showCelebrationOverlay}
        onClose={() => setShowCelebrationOverlay(false)}
        sessionTitle={celebrationData.title || `محاضرة ${student?.groupName || 'النجاح'}`}
        groupName={student?.groupName || 'المجموعة التدريبية'}
        courseName={student?.courseName || 'الدورة التدريبية'}
        starWinnerName={celebrationData.winnerName}
        starWinnerPoints={celebrationData.winnerPoints}
      />

      {/* Live NagahHoot Banner & Fullscreen Player Arena */}
      {isLoggedIn && nagahHootState?.isActive && !isNagahHootOpen && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-md z-50 bg-gradient-to-r from-indigo-600 via-purple-600 to-fuchsia-600 text-white p-4 rounded-2xl shadow-2xl border-2 border-amber-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-3xl animate-bounce shrink-0">⚡</span>
            <div className="min-w-0">
              <div className="text-[11px] font-black text-amber-200">مسابقة نجاح هوت بدأت الآن!</div>
              <div className="text-xs font-black truncate">{nagahHootState.title || 'تحدي نجاح هوت'}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsNagahHootOpen(true)}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black whitespace-nowrap shrink-0 cursor-pointer"
          >
            ادخل الآن
          </button>
        </div>
      )}

      {isLoggedIn && isNagahHootOpen && nagahHootState?.isActive && (
        <NagahHootPlayerArena
          presetStudent={{
            traineeId: student?.id,
            traineeCode: student?.code,
            realName: student?.fullName || student?.name,
            realPhotoUrl: student?.photoUrl,
            groupId: student?.groupId,
            groupName: student?.groupName,
            branchId: student?.branchId
          }}
          externalState={nagahHootState}
          externalTimer={nagahHootTimer}
          externalConnected={wsConnected || Boolean(nagahHootState?.isActive)}
          onSendEvent={(ev, data) => {
            const sentWs = wsConnRef.current ? wsConnRef.current.send(ev, data) : false;
            if (ev === 'nagahhoot:join' || ev === 'nagahhoot:answer') {
              const endpoint = ev === 'nagahhoot:join' ? '/api/lab/nagahhoot/join' : '/api/lab/nagahhoot/answer';
              portalFetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data || {})
              })
                .then((r) => r.json())
                .then((json) => {
                  if (json?.success && json?.state) applyNagahHootState(json.state);
                })
                .catch(() => {});
              return true;
            }
            return sentWs;
          }}
          onClose={() => {
            if (nagahHootState?.roomId) {
              nagahHootDismissedRoomRef.current = nagahHootState.roomId;
              setNagahHootDismissedRoomId(nagahHootState.roomId);
            }
            setIsNagahHootOpen(false);
          }}
        />
      )}

      {/* Floating Top-Left Toast Notification Container (Smooth, fades out, NEVER shifts layout!) */}
      {portalToasts.length > 0 && (
        <div className="fixed top-[62px] left-3 right-3 sm:right-auto sm:left-4 z-[10060] flex flex-col gap-2 sm:max-w-sm w-auto pointer-events-none">
          {portalToasts.map(t => (
            <div
              key={t.id}
              className={`px-3.5 py-2.5 rounded-2xl shadow-2xl border text-xs font-bold pointer-events-auto transition-all animate-in fade-in slide-in-from-top-2 flex items-center justify-between gap-2 backdrop-blur-md ${
                t.type === 'success' ? 'bg-emerald-700/95 text-white border-emerald-400/50' :
                t.type === 'error' ? 'bg-rose-700/95 text-white border-rose-400/50' :
                t.type === 'warning' ? 'bg-amber-600/95 text-white border-amber-300/60' :
                'bg-slate-900/95 text-white border-slate-700'
              }`}
            >
              <span>{t.text}</span>
              <button
                type="button"
                onClick={() => setPortalToasts(prev => prev.filter(x => x.id !== t.id))}
                aria-label="إغلاق"
                className="p-0.5 rounded-lg hover:bg-white/20 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Fullscreen Live Interactive Exam Overlay */}
      {activeExamOverlayId && (
        <div className="fixed inset-0 z-[90] bg-slate-950 overflow-y-auto overflow-x-hidden overscroll-y-auto touch-pan-y">
          <PublicInteractiveExamView
            directExamId={activeExamOverlayId}
            initialStudentCode={student?.code || ''}
            onBack={() => {
              setActiveExamOverlayId(null);
            }}
          />
        </div>
      )}

      <PlatformGuideModal
        isOpen={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        initialRole="student"
        allowedRoles={['student', 'parent']}
      />

      {/* Live Interactive Ceremony & Winner Podium Broadcast */}
      {activeCeremony && (
        <StudentLabCeremonyModal
          ceremony={activeCeremony}
          currentStudentCode={student?.code || ''}
          currentStudentName={student?.fullName || student?.name}
          onClose={() => {
            setDismissedCeremonyTimestamp(activeCeremony.timestamp || Date.now());
            setActiveCeremony(null);
          }}
        />
      )}

      {/* Mobile Bottom Navigation Bar (5 vivid interactive >=44px touch targets) */}
      {student && (
        <nav className={`fixed bottom-0 left-0 right-0 z-40 bg-white/92 dark:bg-slate-900/92 border-t ${studentAccentBorder} backdrop-blur-xl flex items-stretch justify-around gap-1 px-1.5 py-1.5 shadow-lg md:hidden safe-bottom select-none`}>
          {[
            { id: 'nagah_book', label: 'النجاح بوك', icon: Globe, activeCls: 'bg-gradient-to-b from-amber-300 via-amber-400 to-orange-400 text-slate-950 border-amber-500/80', idleCls: 'text-amber-800 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-500/10 border-transparent' },
            { id: 'submit', label: 'الواجبات', icon: Sparkles, activeCls: 'bg-gradient-to-b from-blue-500 to-blue-700 text-white border-blue-600', idleCls: 'text-blue-700 dark:text-blue-300 bg-blue-50/70 dark:bg-blue-500/10 border-transparent' },
            { id: 'recap_tasks', label: 'المذاكرة', icon: BookOpen, activeCls: 'bg-gradient-to-b from-indigo-500 to-indigo-700 text-white border-indigo-600', idleCls: 'text-indigo-700 dark:text-indigo-300 bg-indigo-50/70 dark:bg-indigo-500/10 border-transparent' },
            { id: 'certificates', label: 'الشهادات', icon: Award, activeCls: 'bg-gradient-to-b from-teal-500 to-cyan-700 text-white border-teal-600', idleCls: 'text-teal-700 dark:text-teal-300 bg-teal-50/70 dark:bg-teal-500/10 border-transparent' },
            { id: 'schedule', label: 'المواعيد', icon: Calendar, activeCls: 'bg-gradient-to-b from-cyan-500 to-sky-700 text-white border-cyan-600', idleCls: 'text-cyan-700 dark:text-cyan-300 bg-cyan-50/70 dark:bg-cyan-500/10 border-transparent' }
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === (item.id as any);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToTab(item.id as PortalTabId)}
                className={`no-3d flex flex-col items-center justify-center gap-0.5 flex-1 min-h-[46px] rounded-xl border transition-all cursor-pointer ${
                  active ? `${item.activeCls} font-black shadow-sm` : `${item.idleCls} font-bold`
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px] leading-none">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Student Floating Companion Button + Portfolio Modal inside Student Portal */}
      {student && (
        <>
          <StudentFloatingButton
            student={{
              ...student,
              photoUrl: getResolvedTraineePhoto(student),
              stats: {
                stars: Math.max(0, Math.floor(Number((student as any)?.totalPoints ?? (student as any)?.points ?? 0) / 10)),
                rank: Number((student as any)?.stats?.rank || 1),
                totalPeers: Number((student as any)?.stats?.totalPeers || 1)
              }
            }}
            onOpenFiles={() => {
              navigateToTab('recap_tasks');
              showPortalToast('تم فتح قسم الملخصات والملفات التعليمية', 'info');
            }}
            onOpenNotifications={() => {
              navigateToTab('nagah_book');
            }}
            onOpenPortfolio={() => setIsPortalPortfolioOpen(true)}
            onOpenLabInterface={() => {
              window.location.href = '/lab';
            }}
            onToast={(msg, type) => showPortalToast(msg, type || 'info')}
          />
          <StudentPortfolioModal
            isOpen={isPortalPortfolioOpen}
            onClose={() => setIsPortalPortfolioOpen(false)}
            student={{
              ...student,
              photoUrl: getResolvedTraineePhoto(student),
              stats: {
                stars: Math.max(0, Math.floor(Number((student as any)?.totalPoints ?? (student as any)?.points ?? 0) / 10)),
                rank: Number((student as any)?.stats?.rank || 1),
                totalPeers: Number((student as any)?.stats?.totalPeers || 1)
              }
            }}
          />
        </>
      )}

      {/* Interactive Graded Exam Review Modal for Students */}
      {selectedExamReview && (
        <div className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/80 dark:bg-slate-950/50">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <h3 className="font-black text-sm sm:text-base text-slate-900 dark:text-white">
                    {selectedExamReview.title || 'ورقة الإجابة والتصحيح النموذجي'}
                  </h3>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  تاريخ التسليم: {selectedExamReview.submittedAt || selectedExamReview.examDate ? new Date(selectedExamReview.submittedAt || selectedExamReview.examDate).toLocaleString('ar-EG') : 'حديثاً'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedExamReview(null)}
                className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Score Summary Strip */}
            <div className="p-4 bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-emerald-500/10 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="px-3 py-1.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs">
                  <span className="text-[10px] text-slate-500 block">درجتك في الاختبار</span>
                  <span className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono">
                    {selectedExamReview.score} / {selectedExamReview.totalMarks}
                  </span>
                </div>
                <div className="px-3 py-1.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs">
                  <span className="text-[10px] text-slate-500 block">النسبة المئوية</span>
                  <span className="text-base font-black text-indigo-600 dark:text-indigo-400 font-mono">
                    {selectedExamReview.percentage}%
                  </span>
                </div>
                <div className="px-3 py-1.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs">
                  <span className="text-[10px] text-slate-500 block">التقدير</span>
                  <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                    {selectedExamReview.rating || 'ناجح'}
                  </span>
                </div>
              </div>

              <div className="text-xs font-bold text-slate-600 dark:text-slate-400">
                <span>النتيجة: </span>
                <span className={selectedExamReview.score >= (selectedExamReview.passingMarks || selectedExamReview.totalMarks * 0.6) ? 'text-emerald-600 font-black' : 'text-rose-600 font-black'}>
                  {selectedExamReview.score >= (selectedExamReview.passingMarks || selectedExamReview.totalMarks * 0.6) ? 'أحسنت! اجتياز وتفوق ممتاز 🌟' : 'راجع أخطاءك وتعلم من النموذج أدناه 💡'}
                </span>
              </div>
              {(selectedExamReview.updatedByTrainer || Number(selectedExamReview.bonusMarks) > 0 || selectedExamReview.trainerEvaluation) && (
                <div className="w-full mt-2 px-3 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-600/50 text-amber-900 dark:text-amber-200 text-xs font-bold space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      ✨ تمت مراجعة ورقة الإجابة وتحديث الدرجة من المدرب
                      {Number(selectedExamReview.bonusMarks) > 0
                        ? ` — وتمت إضافة +${selectedExamReview.bonusMarks} درجة بونص / تقديرية! 🎁`
                        : ''}
                    </span>
                    {selectedExamReview.bonusNote && (
                      <span className="text-[11px] bg-white/80 dark:bg-slate-900 px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-700">
                        سبب الإضافة: {selectedExamReview.bonusNote}
                      </span>
                    )}
                  </div>
                  {selectedExamReview.trainerEvaluation && (
                    <div className="p-2.5 rounded-lg bg-white/90 dark:bg-slate-900/90 border border-amber-200 dark:border-amber-800 text-[11px] font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
                      <strong className="text-amber-800 dark:text-amber-300 block mb-0.5">التقييم والتوصية من المدرب:</strong>
                      {selectedExamReview.trainerEvaluation}
                    </div>
                  )}
                </div>
              )}
              {selectedExamReview.behavioralReport && (
                <div className="w-full mt-2 p-3 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-700/60 text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-black text-indigo-900 dark:text-indigo-200">⚡ تقرير الأداء وسرعة البديهة والتركيز</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-black">
                      {selectedExamReview.behavioralReport.speedRating}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-900">
                      <span className="text-[10px] text-slate-500 block">زمن السؤال</span>
                      <strong className="font-mono text-indigo-600 dark:text-indigo-300">{selectedExamReview.behavioralReport.avgSecondsPerQuestion} ث</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-900">
                      <span className="text-[10px] text-slate-500 block">مؤشر البديهة</span>
                      <strong className="font-mono text-emerald-600 dark:text-emerald-300">{selectedExamReview.behavioralReport.intuitionScore}/100</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-900">
                      <span className="text-[10px] text-slate-500 block">الانضباط</span>
                      <strong className="font-mono text-amber-600 dark:text-amber-300">{selectedExamReview.behavioralReport.focusWarnings === 0 ? 'ممتاز ✓' : `${selectedExamReview.behavioralReport.focusWarnings} تنبيه`}</strong>
                    </div>
                  </div>
                  {Array.isArray(selectedExamReview.behavioralReport.improvements) && selectedExamReview.behavioralReport.improvements.length > 0 && (
                    <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      توصية التطوير: {selectedExamReview.behavioralReport.improvements.join(' • ')}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Answer Review Questions List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              {Array.isArray(selectedExamReview.answerReview) && selectedExamReview.answerReview.length > 0 ? (
                selectedExamReview.answerReview.map((rev: any, qIdx: number) => {
                  const mEarned = Number(rev.marksEarned ?? rev.earnedMarks ?? 0);
                  const mTotal = Number(rev.marksTotal ?? rev.marks ?? 1);
                  const isCorrect = Boolean(rev.isCorrect || (mTotal > 0 && mEarned >= mTotal));
                  const isPartial = !isCorrect && mEarned > 0;
                  const isWrong = !isCorrect && !isPartial;

                  const expAr = rev.explanationAr || (rev.explanation && !rev.explanation.includes('|') ? rev.explanation : '') || '';
                  const expEn = rev.explanationEn || '';
                  const generalExp = rev.explanation || '';

                  return (
                    <div
                      key={rev.questionId || qIdx}
                      className={`p-4 rounded-2xl border-2 transition-all space-y-2.5 shadow-xs ${
                        isCorrect
                          ? 'bg-emerald-50/90 dark:bg-emerald-950/25 border-emerald-400 dark:border-emerald-600/70 text-emerald-950 dark:text-emerald-100'
                          : isPartial
                          ? 'bg-amber-50/90 dark:bg-amber-950/25 border-amber-400 dark:border-amber-600/70 text-amber-950 dark:text-amber-100'
                          : 'bg-rose-50/80 dark:bg-rose-950/25 border-rose-300 dark:border-rose-700/70 text-rose-950 dark:text-rose-100'
                      }`}
                    >
                      {/* Header */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 min-w-0">
                          {isCorrect ? (
                            <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
                              ✓
                            </span>
                          ) : isPartial ? (
                            <span className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
                              ½
                            </span>
                          ) : (
                            <span className="w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
                              ✗
                            </span>
                          )}
                          <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100">
                            السؤال {rev.questionNumber || (qIdx + 1)}: {rev.questionText}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isCorrect ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 font-black text-[11px] flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>إجابة صحيحة وممتازة ✓</span>
                            </span>
                          ) : isPartial ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 font-black text-[11px]">
                              درجة معتمدة من المعلم ✓
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-700 font-black text-[11px] flex items-center gap-1">
                              <XCircle className="w-3.5 h-3.5 text-rose-600" />
                              <span>إجابة غير دقيقة ✗</span>
                            </span>
                          )}

                          <span className={`text-xs font-mono font-black px-2.5 py-0.5 rounded-xl text-white ${
                            isCorrect ? 'bg-emerald-600' : isPartial ? 'bg-amber-500' : 'bg-rose-600'
                          }`}>
                            {mEarned} / {mTotal} درجة
                          </span>
                        </div>
                      </div>

                      {/* Answer Section */}
                      {isCorrect ? (
                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border-2 border-emerald-300 dark:border-emerald-700/80 shadow-xs flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 block mb-0.5">
                              إجابتك المسجلة:
                            </span>
                            <p className="font-black text-xs sm:text-sm text-emerald-800 dark:text-emerald-200">
                              {rev.studentAnswer || '(تم اعتماد الإجابة بنجاح)'}
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 text-xs font-black flex items-center gap-1 shrink-0">
                            <span>صحيحة 100%</span>
                            <span>✓</span>
                          </span>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-0.5">
                          {/* Student Wrong Answer in Red */}
                          <div className="p-3 rounded-xl bg-rose-100/70 dark:bg-rose-950/60 border-2 border-rose-300 dark:border-rose-800 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400">إجابتك التي كتبتها:</span>
                              <span className="text-rose-600 font-black text-xs">✗</span>
                            </div>
                            <p className="font-black text-xs text-rose-900 dark:text-rose-200">
                              {rev.studentAnswer || '(لم تتم الإجابة)'}
                            </p>
                          </div>

                          {/* Model Answer in Green with Check */}
                          <div className="p-3 rounded-xl bg-emerald-100/80 dark:bg-emerald-950/60 border-2 border-emerald-500 dark:border-emerald-600 space-y-1 shadow-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300">الإجابة النموذجية الصحيحة:</span>
                              <span className="text-emerald-600 dark:text-emerald-400 font-black text-xs">✓</span>
                            </div>
                            <p className="font-black text-xs text-emerald-950 dark:text-emerald-100">
                              {rev.correctAnswer || (Array.isArray(rev.keywords) ? rev.keywords.join(' / ') : '—')}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Bilingual Explanations */}
                      {(expAr || expEn || generalExp) && (
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                          {expAr && (
                            <div className="p-2.5 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-[11px] text-indigo-950 dark:text-indigo-200">
                              <span className="font-black text-indigo-700 dark:text-indigo-300 ml-1">💡 التوضيح بالعربي:</span>
                              <span>{expAr}</span>
                            </div>
                          )}
                          {expEn && (
                            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-800 dark:text-slate-200" dir="ltr">
                              <span className="font-black text-slate-600 dark:text-slate-400 mr-1">🌐 In English:</span>
                              <span>{expEn}</span>
                            </div>
                          )}
                          {!expAr && !expEn && generalExp && (
                            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800/60 text-[11px] text-slate-700 dark:text-slate-300">
                              <span className="font-black text-indigo-600 ml-1">💡 توجيه المعلم للتعلم:</span>
                              <span>{generalExp}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {rev.trainerNote && (
                        <div className="text-[11px] p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/60 text-amber-900 dark:text-amber-200 font-bold">
                          <span className="ml-1">✏️ ملاحظة المدرب على هذا السؤال:</span>
                          <span>{rev.trainerNote}</span>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="p-8 text-center bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <Award className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    تم رصد نتيجتك النهائية ({selectedExamReview.score} من {selectedExamReview.totalMarks}).
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {selectedExamReview.notes || 'تسليم إلكتروني معتمد بالمركز'}
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>طباعة التقرير</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedExamReview(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
