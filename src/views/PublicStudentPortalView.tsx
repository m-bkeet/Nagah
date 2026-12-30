import { api, request } from '../services/api';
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
import { StudentDailyQuotaStrip, StudentDailyQuotaInfo } from '../components/lab/StudentDailyQuotaStrip';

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
  EyeOff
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

  // Login State - always start clean unless manually entered or pre-filled from QR code (auth still required)
  const [studentCodeInput, setStudentCodeInput] = useState(() => (initialSession?.student ? '' : urlPrefillCode));
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => !!initialSession?.student);

  const handleSwitchPreviewStudent = async (targetTraineeId: string) => {
    if (!labTrainerPreview?.previewToken || !targetTraineeId || previewSwitching) return;
    setPreviewSwitching(true);
    try {
      const res = await fetch('/api/lab/trainer-student-portal-switch', {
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
        fetch('/api/portal/log-exit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            actorRole: 'student',
            actorId: student.id,
            actorName: student.fullName || 'Ø·Ø§Ù„Ø¨',
            actorCode: student.code,
            detail: 'ØªØ³Ø¬ÙŠÙ„ Ø®Ø±ÙˆØ¬ Ø§Ù„Ø·Ø§Ù„Ø¨ Ù…Ù† Ø§Ù„Ø¨ÙˆØ§Ø¨Ø©'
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
            title: entry.examTitle || 'Ø§Ø®ØªØ¨Ø§Ø± ØªÙØ§Ø¹Ù„ÙŠ (Ù†Ø³Ø®Ø© Ù…Ø­Ù„ÙŠØ©)',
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
    () => (isLoggedIn && student ? buildClientStudentScope(student) : null),
    [isLoggedIn, student]
  );

  // Sync Active Live Lab Challenge / Interactive Exam via zero-quota RAM endpoint
  useEffect(() => {
    let isMounted = true;
    const fetchBroadcast = async () => {
      try {
        const qs = new URLSearchParams();
        if (studentScopeMemo?.studentCode) qs.set('studentCode', studentScopeMemo.studentCode);
        if (studentScopeMemo?.groupId) qs.set('groupId', studentScopeMemo.groupId);
        if (studentScopeMemo?.courseId) qs.set('courseId', studentScopeMemo.courseId);
        if (studentScopeMemo?.gradeKey) qs.set('gradeLevel', studentScopeMemo.gradeKey);
        const res = await fetch(`/api/kiosk/pulse${qs.toString() ? `?${qs.toString()}` : ''}`);
        const json = await res.json();
        if (isMounted) {
          const labIsOpen = json?.labStatus?.isOpen;
          const hydrationPending = Boolean(json?.hydrationPending);
          if (!hydrationPending && json && 'externalActivity' in json) {
            const ext = json.externalActivity;
            if (
              isLoggedIn &&
              isStudentBroadcastFresh(ext, labIsOpen) &&
              doesBroadcastTargetMatchStudent(ext, studentScopeMemo)
            ) {
              extNullStreakRef.current = 0;
              setActiveExternalBroadcast(ext);
            } else {
              extNullStreakRef.current += 1;
              if (extNullStreakRef.current >= 2 || !isLoggedIn) {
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
          title: 'Ù…Ø­Ø§Ø¶Ø±ØªÙƒ ØªÙ‚ØªØ±Ø¨...',
          message: 'Ø§Ø³ØªØ¹Ø¯ØŒ ÙÙ…ÙˆØ¹Ø¯ Ø§Ù„Ù†Ø¬Ø§Ø­ ÙŠØ¨Ø¯Ø£ Ø¨Ø¹Ø¯ Ù‚Ù„ÙŠÙ„!',
          time: eventTime,
          type: 'reminder'
        }, ...prev]);
      } else if (event.eventType === 'SESSION_STARTED') {
        audioService.playSessionStartAlert();
        setSessionNotifs(prev => [{
          id: event.id,
          title: 'Ø¨Ø¯Ø£Øª Ø§Ù„Ù…Ø­Ø§Ø¶Ø±Ø© Ø§Ù„Ø¢Ù†!',
          message: 'Ø¨Ø§Ù„ØªÙˆÙÙŠÙ‚ ÙŠØ§ Ø¨Ø·Ù„... Ø±ÙƒÙ‘Ø²ØŒ Ø´Ø§Ø±ÙƒØŒ ÙˆØªØ£Ù„Ù‚!',
          time: eventTime,
          type: 'start'
        }, ...prev]);
      } else if (event.eventType === 'SESSION_FIVE_MINUTES') {
        audioService.playFiveMinuteWarningAlert();
        setSessionNotifs(prev => [{
          id: event.id,
          title: 'ØªØ¨Ù‚Ù‰ 5 Ø¯Ù‚Ø§Ø¦Ù‚ Ø¹Ù„Ù‰ Ù†Ù‡Ø§ÙŠØ© Ø§Ù„Ù…Ø­Ø§Ø¶Ø±Ø©',
          message: 'Ø¨Ø§Ù‚ÙŠ 5 Ø¯Ù‚Ø§Ø¦Ù‚ ÙÙ‚Ø· Ø¹Ù„Ù‰ Ù†Ù‡Ø§ÙŠØ© Ø§Ù„Ù…Ø­Ø§Ø¶Ø±Ø©... Ø£ÙƒÙ…Ù„ Ø¨Ù‚ÙˆØ©ØŒ ÙØ§Ù„Ø®ØªØ§Ù… Ø§Ù„Ø¬Ù…ÙŠÙ„ Ø§Ù‚ØªØ±Ø¨!',
          time: eventTime,
          type: 'warning'
        }, ...prev]);
      } else if (event.eventType === 'SESSION_CELEBRATION' || event.eventType === 'SESSION_ENDED') {
        setCelebrationData({
          title: `Ù…Ø­Ø§Ø¶Ø±Ø© ${event.groupName || student.groupName}`,
          winnerName: event.starWinnerName,
          winnerPoints: event.starWinnerPoints
        });
        setShowCelebrationOverlay(true);
        setSessionNotifs(prev => [{
          id: event.id,
          title: 'ðŸŽ‰ Ø§ÙƒØªÙ…Ù„Øª Ø§Ù„Ù…Ø­Ø§Ø¶Ø±Ø© Ø¨Ù†Ø¬Ø§Ø­!',
          message: 'Ø£Ø­Ø³Ù†Øª ÙŠØ§ Ø¨Ø·Ù„ ðŸ‘ Ù…Ø¬Ù‡ÙˆØ¯ Ø¹Ø¸ÙŠÙ… ÙÙŠ Ù…Ø­Ø§Ø¶Ø±Ø© Ø§Ù„ÙŠÙˆÙ…!',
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
      const res = await fetch(`/api/public/live-lecture/${encodeURIComponent(gId)}`);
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
      const res = await fetch(`/api/live-lectures/${encodeURIComponent(gId)}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: student.fullName || 'Ø·Ø§Ù„Ø¨',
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
      showPortalToast('ØªØ¹Ø°Ø± Ø¥Ø±Ø³Ø§Ù„ Ø±Ø³Ø§Ù„Ø© Ø§Ù„Ø¯Ø±Ø¯Ø´Ø© Ø­Ø§Ù„ÙŠØ§Ù‹', 'error');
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
          const res = await fetch('/api/student/session-refresh', {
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
        const res = await fetch(`/api/student/messages/${queryId}`);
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
      showPortalToast('Ù„ØªØ«Ø¨ÙŠØª Ø§Ù„ØªØ·Ø¨ÙŠÙ‚ Ø¹Ù„Ù‰ Ù‡Ø§ØªÙÙƒ: ÙÙŠ Ø§Ù„Ø¢ÙŠÙÙˆÙ† Ø§Ø¶ØºØ· Ù…Ø´Ø§Ø±ÙƒØ© Ø«Ù… "Ø¥Ø¶Ø§ÙØ© Ù„Ù„Ø´Ø§Ø´Ø© Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ©"ØŒ ÙˆÙÙŠ Ø§Ù„Ø£Ù†Ø¯Ø±ÙˆÙŠØ¯ Ø§Ø¶ØºØ· Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ù…ØªØµÙØ­ Ø«Ù… "ØªØ«Ø¨ÙŠØª Ø§Ù„ØªØ·Ø¨ÙŠÙ‚".', 'info');
    }
  };

  // Share Application with Direct App Download Links
  const handleShareApp = () => {
    const shareText = `ðŸš€ Ø­Ù…Ù‘Ù„ ØªØ·Ø¨ÙŠÙ‚ "Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ø·Ø§Ù„Ø¨ Ø§Ù„Ø°ÙƒÙŠØ© - Ù…Ø±ÙƒØ² Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª" Ø§Ù„Ø¢Ù†!
ØªØ§Ø¨Ø¹ Ø¯Ø±ÙˆØ³ÙƒØŒ Ø³Ù„Ù‘Ù… ÙˆØ§Ø¬Ø¨Ø§ØªÙƒ ÙˆØµØ­Ø­Ù‡Ø§ Ø¨Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠØŒ ÙˆÙ†Ø§ÙØ³ Ø²Ù…Ù„Ø§Ø¦Ùƒ Ø¹Ù„Ù‰ Ø£ÙˆØ³Ù…Ø© Ø§Ù„ØµØ¯Ø§Ø±Ø©! ðŸ†

ðŸ“± Ø±ÙˆØ§Ø¨Ø· Ø§Ù„ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ù…Ø¨Ø§Ø´Ø±Ø©:
ðŸ¤– Ù„Ù„Ø£Ù†Ø¯Ø±ÙˆÙŠØ¯ (Google Play): https://play.google.com/store/apps/details?id=com.nagah.center
ðŸŽ Ù„Ù„Ø£ÙŠÙÙˆÙ† (App Store): https://apps.apple.com/app/id164783389
ðŸ’» Ù„ÙˆÙŠÙ†Ø¯ÙˆØ² ÙˆØ§Ù„ÙƒÙ…Ø¨ÙŠÙˆØªØ± (PWA): ${window.location.origin}

Ø³Ø¬Ù‘Ù„ Ø¯Ø®ÙˆÙ„Ùƒ Ø¨ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ ÙˆØ§Ø³ØªÙ…ØªØ¹ Ø¨ØªØ¬Ø±Ø¨Ø© ØªØ¹Ù„Ù… Ù…Ù…ØªØ§Ø²Ø©! âœ¨`;

    if (navigator.share) {
      navigator.share({
        title: 'Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ø·Ø§Ù„Ø¨ - Ù…Ø±ÙƒØ² Ø§Ù„Ù†Ø¬Ø§Ø­',
        text: shareText,
        url: window.location.origin
      }).catch(() => {
        navigator.clipboard.writeText(shareText);
        showPortalToast('ðŸ“‹ ØªÙ… Ù†Ø³Ø® Ø±Ø§Ø¨Ø· ÙˆÙ†Øµ ØªØ­Ù…ÙŠÙ„ Ø§Ù„ØªØ·Ø¨ÙŠÙ‚ Ø¨Ù†Ø¬Ø§Ø­! ÙŠÙ…ÙƒÙ†Ùƒ Ø§Ù„Ø¢Ù† Ù…Ø´Ø§Ø±ÙƒØªÙ‡ Ù…Ø¹ Ø²Ù…Ù„Ø§Ø¦Ùƒ Ø¹Ù„Ù‰ ÙˆØ§ØªØ³Ø§Ø¨ ÙˆÙÙŠØ³Ø¨ÙˆÙƒ.', 'success');
      });
    } else {
      navigator.clipboard.writeText(shareText);
      showPortalToast('ðŸ“‹ ØªÙ… Ù†Ø³Ø® Ø±Ø§Ø¨Ø· ÙˆÙ†Øµ ØªØ­Ù…ÙŠÙ„ Ø§Ù„ØªØ·Ø¨ÙŠÙ‚ Ø¨Ù†Ø¬Ø§Ø­! ÙŠÙ…ÙƒÙ†Ùƒ Ø§Ù„Ø¢Ù† Ù…Ø´Ø§Ø±ÙƒØªÙ‡ Ù…Ø¹ Ø²Ù…Ù„Ø§Ø¦Ùƒ Ø¹Ù„Ù‰ ÙˆØ§ØªØ³Ø§Ø¨ ÙˆÙÙŠØ³Ø¨ÙˆÙƒ.', 'success');
    }
  };

  // Download Certificate as full-bleed A4 Landscape PNG (2246Ã—1588px exact 297:210)
  const handleDownloadCertImage = async (certId: string, certName: string) => {
    const certObj = certificates.find((c: any) => c.id === certId) || {};
    try {
      const a4Html = buildA4CertificateStandaloneHtml({
        ...certObj,
        traineeName: certObj.traineeName || certName || student?.fullName || student?.name || 'Ù…ØªØ¯Ø±Ø¨ Ù…ØªÙ…ÙŠØ²',
        traineeCode: certObj.traineeCode || student?.code
      });
      const canvas = await captureA4HtmlStringToCanvas(a4Html, 2);
      if (!canvas) throw new Error('Capture failed');
      const imgData = canvas.toDataURL('image/png', 1.0);
      const link = document.createElement('a');
      link.href = imgData;
      link.download = `Ø´Ù‡Ø§Ø¯Ø©-${(certName || certObj.traineeName || 'Ø§Ù„Ù†Ø¬Ø§Ø­').replace(/\s+/g, '_')}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showPortalToast('ØªÙ… ØªÙ†Ø²ÙŠÙ„ Ø§Ù„Ø´Ù‡Ø§Ø¯Ø© Ø¨Ù…Ù‚Ø§Ø³ A4 ÙƒØ§Ù…Ù„ Ø¹Ø§Ù„ÙŠ Ø§Ù„Ø¯Ù‚Ø© Ø¨Ù†Ø¬Ø§Ø­! ðŸŽ‰', 'success');
    } catch (err) {
      showPortalToast('Ø­Ø¯Ø« Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ Ø­ÙØ¸ Ø§Ù„Ø´Ù‡Ø§Ø¯Ø© ÙƒØµÙˆØ±Ø©', 'error');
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
    showPortalToast(`ðŸ“‹ ØªÙ… Ù†Ø³Ø® Ø§Ø³Ù…Ùƒ Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠ (${val}) â€” Ø§Ù„ØµÙ‚Ù‡ (Ctrl+V) Ù…Ø¨Ø§Ø´Ø±Ø© Ø¹Ù†Ø¯ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ù„Ù„Ù…Ø³Ø§Ø¨Ù‚Ø©!`, 'success');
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
      const res = await fetch('/api/student/update-profile', {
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
        showPortalToast('âœ¨ ØªÙ… Ø­ÙØ¸ ÙˆØªØ­Ø¯ÙŠØ« Ø§Ù„Ø§Ø³Ù… Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠ Ù„Ù„Ø´Ù‡Ø§Ø¯Ø§Øª Ø¨Ù†Ø¬Ø§Ø­!', 'success');
      } else {
        showPortalToast(data.error || 'ØªØ¹Ø°Ø± Ø­ÙØ¸ Ø§Ù„Ø§Ø³Ù… Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠ', 'error');
      }
    } catch (err) {
      console.error('Error saving english name:', err);
      showPortalToast('Ø­Ø¯Ø« Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ Ø­ÙØ¸ Ø§Ù„Ø§Ø³Ù… Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠ', 'error');
    } finally {
      setIsSavingEnglishName(false);
    }
  };

  // Print Certificate as True A4 Landscape PDF with custom theme & English name option
  const handlePrintCert = (cert: any, overrideTheme?: CertificateThemeId, overrideIsEnglish?: boolean) => {
    const chosenTheme = overrideTheme || certThemes[cert.id] || 'royal_gold';
    const chosenEn = overrideIsEnglish ?? (cert.isEnglish || false);
    const savedEn = (englishNameInput.trim() || student?.englishName || cert?.traineeNameEn || cert?.studentNameEn || '').trim();
    const resolvedName = chosenEn && savedEn ? savedEn : (cert?.traineeName || student?.fullName || student?.name || 'Ù…ØªØ¯Ø±Ø¨ Ù…ØªÙ…ÙŠØ²');
    const resolvedPhoto = getResolvedTraineePhoto(student) || student?.photoUrl || cert?.traineePhoto || '';
    const html = buildA4CertificateStandaloneHtml({
      ...cert,
      templateTheme: chosenTheme,
      isEnglish: chosenEn,
      language: chosenEn ? 'en' : 'ar',
      traineeName: resolvedName,
      traineeNameEn: savedEn || undefined,
      traineePhoto: resolvedPhoto || undefined,
      traineeCode: cert?.traineeCode || student?.code
    });
    const ok = printCertificateHtmlAsA4(
      html,
      chosenEn ? `Certificate-${resolvedName.replace(/\s+/g, '_')}` : `Ø´Ù‡Ø§Ø¯Ø©-${resolvedName.replace(/\s+/g, '_')}`,
      chosenEn ? 'ltr' : 'rtl'
    );
    if (!ok) {
      showPortalToast('ØªØ¹Ø°Ø± ÙØªØ­ Ù†Ø§ÙØ°Ø© Ø§Ù„Ø·Ø¨Ø§Ø¹Ø©ØŒ ÙŠØ±Ø¬Ù‰ Ø§Ù„Ù…Ø­Ø§ÙˆÙ„Ø© Ù…Ø±Ø© Ø£Ø®Ø±Ù‰', 'error');
    }
  };

  // Homework Upload Form State
  const [selectedTaskTitle, setSelectedTaskTitle] = useState('ÙˆØ§Ø¬Ø¨ ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„Ø¯Ø±Ø³ Ø§Ù„Ø¹Ù…Ù„ÙŠ ÙˆØ§Ù„Ù…Ø´Ø±ÙˆØ¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ');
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
    fetch(`/api/student/homework-quota/${encodeURIComponent(student.id)}`, {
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

  // Camera capture modal state
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Tabs inside Student Portal
  const [activeTab, setActiveTab] = useState<'submit' | 'nagah_book' | 'history' | 'badges' | 'schedule' | 'certificates' | 'profile' | 'finance' | 'recap_tasks'>('submit');
  const [isPortalPortfolioOpen, setIsPortalPortfolioOpen] = useState(false);

  const [myPayments, setMyPayments] = useState<any[]>([]);

  // Security and Password configuration states
  const [studentPasswordInput, setStudentPasswordInput] = useState('');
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
        const res = await fetch('/api/student/session-refresh', {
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
      onStatusChange: setWsConnected,
      onEvent: (event, data) => {
        if (event === 'lab:init') {
          if (data?.nagahhootState) applyNagahHootState(data.nagahhootState);
          const labIsOpen = data?.labStatus?.isOpen;
          if ('externalActivity' in (data || {})) {
            const myScope = buildClientStudentScope(student);
            setActiveExternalBroadcast(
              isStudentBroadcastFresh(data.externalActivity, labIsOpen) &&
              doesBroadcastTargetMatchStudent(data.externalActivity, myScope)
                ? data.externalActivity
                : null
            );
          }
          if (labIsOpen === false) {
            setLiveLecture((prev: any) => (prev?.isLive ? { ...prev, isLive: false } : prev));
          }
          return;
        }
        if (event === 'lab:external_activity') {
          const myScope = buildClientStudentScope(student);
          setActiveExternalBroadcast(
            isStudentBroadcastFresh(data) && doesBroadcastTargetMatchStudent(data, myScope)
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
              title: 'Ù†ØªÙŠØ¬Ø© Ø§Ø®ØªØ¨Ø§Ø± Ù…Ø­Ø¯Ø«Ø©',
              courseName: student.courseName || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©'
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

        const bonusMsg = Number(data.bonusMarks) > 0 ? ` (+${data.bonusMarks} Ø¨ÙˆÙ†Øµ âœ¨)` : '';
        showPortalToast(`ØªÙ… ØªØ­Ø¯ÙŠØ« Ø¯Ø±Ø¬ØªÙƒ ÙˆØªØµØ­ÙŠØ­ ÙˆØ±Ù‚Ø© Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ù…Ù† Ø§Ù„Ù…Ø¯Ø±Ø¨ Ø¥Ù„Ù‰ ${data.score}/${data.totalMarks} (${data.percentage}%)${bonusMsg}`, 'success');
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

        const res = await fetch('/api/student/update-photo', {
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
    const arabicNumbers = ['Ù ', 'Ù¡', 'Ù¢', 'Ù£', 'Ù¤', 'Ù¥', 'Ù¦', 'Ù§', 'Ù¨', 'Ù©'];
    const persianNumbers = ['Û°', 'Û±', 'Û²', 'Û³', 'Û´', 'Ûµ', 'Û¶', 'Û·', 'Û¸', 'Û¹'];
    return str
      .replace(/[Ù -Ù©]/g, d => String(arabicNumbers.indexOf(d)))
      .replace(/[Û°-Û¹]/g, d => String(persianNumbers.indexOf(d)))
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
      setLoginError('ÙŠØ±Ø¬Ù‰ ÙƒØªØ§Ø¨Ø© ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ Ø£Ùˆ Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ ÙÙŠ Ø§Ù„Ø®Ø§Ù†Ø© Ø§Ù„Ø£ÙˆÙ„Ù‰.');
      return;
    }
    if (!studentPasswordInput.trim()) {
      setRequiresPassword(true);
      setLoginError('ðŸ” Ù„Ø­Ù…Ø§ÙŠØ© Ø­Ø³Ø§Ø¨Ùƒ: ÙŠØ±Ø¬Ù‰ ÙƒØªØ§Ø¨Ø© Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ Ø§Ù„Ù…Ø³Ø¬Ù„ (ÙÙŠ Ø£ÙˆÙ„ Ø¯Ø®ÙˆÙ„) Ø£Ùˆ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø®Ø§ØµØ© Ø¨Ùƒ ÙÙŠ Ø§Ù„Ø®Ø§Ù†Ø© Ø§Ù„Ø«Ø§Ù†ÙŠØ©.');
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
      const res = await fetch('/api/student/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          codeOrPhone: rawInput,
          password: rawSecret
        })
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
        setLoginError(data.error || 'Ù‡Ø°Ø§ Ø§Ù„Ø­Ø³Ø§Ø¨ Ù…Ø­Ù…ÙŠ. ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ (Ù„Ø£ÙˆÙ„ Ø¯Ø®ÙˆÙ„) Ø£Ùˆ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±.');
        setIsLoggingIn(false);
        return;
      }

      if (res.status === 404 || res.status === 403 || res.status === 401 || res.status === 429) {
        setLoginError(data?.error || 'Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¯Ø®ÙˆÙ„ ØºÙŠØ± Ù…ØªØ·Ø§Ø¨Ù‚Ø©. ÙŠØ±Ø¬Ù‰ Ø§Ù„ØªØ£ÙƒØ¯ ÙˆØ§Ù„Ù…Ø­Ø§ÙˆÙ„Ø© Ù…Ø¬Ø¯Ø¯Ø§Ù‹.');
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

    setLoginError('Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¯Ø®ÙˆÙ„ ØºÙŠØ± ØµØ­ÙŠØ­Ø© Ø£Ùˆ ØªØ¹Ø°Ø± Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ø¹ Ø§Ù„Ø®Ø§Ø¯Ù…. ØªØ£ÙƒØ¯ Ù…Ù† Ø§Ù„ÙƒÙˆØ¯ ÙˆØ±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ Ø£Ùˆ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±.');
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
      trainerName: trainer?.name || 'Ø§Ù„Ù…Ø¯Ø±Ø¨',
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
      const res = await fetch('/api/student/send-message', {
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
          senderName: 'Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯ Ø§Ù„Ø°ÙƒÙŠ (Ø§Ù„Ù…Ø²Ø§Ù…Ù†Ø© Ø§Ù„Ø°Ø§ØªÙŠØ©)',
          traineeId: student.id,
          message: 'ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø±Ø³Ø§Ù„ØªÙƒ Ø¨Ù†Ø¬Ø§Ø­ Ù…Ø­Ù„ÙŠØ§Ù‹ ÙˆØ³ÙŠØ±Ø¯ Ø§Ù„Ù…Ø¯Ø±Ø¨ ÙÙˆØ± Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ø§Ù„Ø¥Ù†ØªØ±Ù†Øª! ðŸŒŸ',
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
      setPwdSecurityError('ÙŠØ¬Ø¨ Ø£Ù† ØªØªÙƒÙˆÙ† ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø© Ù…Ù† 4 Ø£Ø­Ø±Ù Ø£Ùˆ Ø£Ø±Ù‚Ø§Ù… Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„.');
      return;
    }
    if (newPwd !== confirmPasswordForm.trim()) {
      setPwdSecurityError('ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± ÙˆØªØ£ÙƒÙŠØ¯Ù‡Ø§ ØºÙŠØ± Ù…ØªØ·Ø§Ø¨Ù‚ÙŠÙ†.');
      return;
    }
    if (student.hasPassword && !currentPasswordForm.trim()) {
      setPwdSecurityError('ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø­Ø§Ù„ÙŠØ© Ø£Ùˆ Ø±Ù…Ø² Ø§Ù„Ø£Ù…Ø§Ù† Ø§Ù„Ù…Ø¤Ù‚Øª.');
      return;
    }

    setPwdSecuritySaving(true);
    try {
      const portalToken =
        sessionStorage.getItem('nagah_student_portal_token') ||
        localStorage.getItem('nagah_student_portal_token') ||
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token');
      const res = await fetch('/api/student/change-password', {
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
        showPortalToast(data.message || 'ðŸ” ØªÙ… ØªØ£Ù…ÙŠÙ† Ø­Ø³Ø§Ø¨Ùƒ ÙˆØ¥Ø±Ø³Ø§Ù„ Ø¥Ø´Ø¹Ø§Ø± Ø§Ù„Ø£Ù…Ø§Ù† Ù„ÙˆÙ„ÙŠ Ø§Ù„Ø£Ù…Ø± ÙˆØ§Ù„Ø¥Ø¯Ø§Ø±Ø©!', 'success');
      } else {
        setPwdSecurityError(data.error || 'ØªØ¹Ø°Ø± ØªØ­Ø¯ÙŠØ« ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±');
      }
    } catch {
      setPwdSecurityError('Ø­Ø¯Ø« Ø®Ø·Ø£ ÙÙŠ Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ø§Ù„Ø®Ø§Ø¯Ù…');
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
        showPortalToast('ÙŠØ¬Ø¨ Ø£Ù† ØªØªÙƒÙˆÙ† ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø© Ù…Ù† 4 Ø£Ø­Ø±Ù Ø£Ùˆ Ø£Ø±Ù‚Ø§Ù… Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„.', 'warning');
        return;
      }
      if (newPwd !== confirmPasswordForm.trim()) {
        showPortalToast('ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± ÙˆØªØ£ÙƒÙŠØ¯Ù‡Ø§ ØºÙŠØ± Ù…ØªØ·Ø§Ø¨Ù‚ÙŠÙ†.', 'warning');
        return;
      }
      if (student.hasPassword && !currentPasswordForm.trim()) {
        showPortalToast('ÙŠØ±Ø¬Ù‰ ÙƒØªØ§Ø¨Ø© ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø­Ø§Ù„ÙŠØ© Ù‚Ø¨Ù„ ØªØ¹ÙŠÙŠÙ† ÙƒÙ„Ù…Ø© Ù…Ø±ÙˆØ± Ø¬Ø¯ÙŠØ¯Ø©.', 'warning');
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
      const res = await fetch('/api/student/update-profile', {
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
        showPortalToast(data.alertNotice || 'ðŸŽ‰ ØªÙ… ØªØ­Ø¯ÙŠØ« Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ø´Ø®ØµÙŠ ÙˆØªØ£Ù…ÙŠÙ† Ø§Ù„Ø¨ÙˆØ§Ø¨Ø© Ø¨Ù†Ø¬Ø§Ø­!', 'success');
      } else {
        showPortalToast(data.error || 'ØªØ¹Ø°Ø± Ø­ÙØ¸ Ø§Ù„Ù…Ù„Ù Ø§Ù„Ø´Ø®ØµÙŠØŒ ÙŠØ±Ø¬Ù‰ Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø­Ø§Ù„ÙŠØ©', 'error');
      }
    } catch (err) {
      console.error("Error updating profile:", err);
      showPortalToast('Ø­Ø¯Ø« Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ Ø­ÙØ¸ Ø§Ù„Ù…Ù„Ù Ø§Ù„Ø´Ø®ØµÙŠ', 'error');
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
      showPortalToast(`Ø§Ù„Ø­Ø¯ Ø§Ù„Ø£Ù‚ØµÙ‰ Ù„Ù„ÙˆØ§Ø¬Ø¨ Ø§Ù„ÙˆØ§Ø­Ø¯ Ù‡Ùˆ ${maxPagesAllowed} ØµÙØ­Ø§Øª ÙˆØ§Ø¶Ø­Ø© ÙÙ‚Ø·.`, 'warning');
      e.target.value = '';
      return;
    }
    const trimmedFiles = fileList.slice(0, slotsLeft);
    if (fileList.length > slotsLeft) {
      showPortalToast(`ØªÙ… Ø§Ø®ØªÙŠØ§Ø± Ø£ÙˆÙ„ ${slotsLeft} ØµÙØ­Ø§Øª ÙÙ‚Ø· (Ø§Ù„Ø­Ø¯ Ø§Ù„Ø£Ù‚ØµÙ‰ ${maxPagesAllowed} ØµÙØ­Ø§Øª Ù„Ù„ÙˆØ§Ø¬Ø¨ Ø§Ù„ÙˆØ§Ø­Ø¯).`, 'warning');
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
  const startCamera = async () => {
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      showPortalToast('ØªØ¹Ø°Ø± ÙØªØ­ Ø§Ù„ÙƒØ§Ù…ÙŠØ±Ø§: ÙŠØ±Ø¬Ù‰ Ø§Ù„Ø³Ù…Ø§Ø­ Ø¨Ø§Ù„ÙˆØµÙˆÙ„ Ù„Ù„ÙƒØ§Ù…ÙŠØ±Ø§ Ø£Ùˆ Ø§Ø®ØªÙŠØ§Ø± ØµÙˆØ±Ø© Ù…Ù† Ø§Ù„Ù…Ø¹Ø±Ø¶.', 'warning');
      setIsCameraActive(false);
    }
  };

  const capturePhoto = async () => {
    const maxPagesAllowed = hwQuota?.maxPages || 4;
    if (selectedPages.length >= maxPagesAllowed) {
      showPortalToast(`Ø§Ù„Ø­Ø¯ Ø§Ù„Ø£Ù‚ØµÙ‰ Ù„Ù„ÙˆØ§Ø¬Ø¨ Ø§Ù„ÙˆØ§Ø­Ø¯ Ù‡Ùˆ ${maxPagesAllowed} ØµÙØ­Ø§Øª ÙˆØ§Ø¶Ø­Ø© ÙÙ‚Ø·.`, 'warning');
      stopCamera();
      return;
    }
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        let finalData = dataUrl;
        try {
          finalData = await compressImage(dataUrl, 1080, 1080, 0.68);
        } catch {}

        const newPageItem = {
          id: `page-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          base64: finalData,
          name: `ØµÙØ­Ø© Ù…ØµÙˆØ±Ø© ${selectedPages.length + 1}`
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
      showPortalToast('ÙŠØ±Ø¬Ù‰ Ø±ÙØ¹ Ø£Ùˆ ØªØµÙˆÙŠØ± ÙˆØ±Ù‚Ø© Ø£Ùˆ Ø£ÙƒØ«Ø± Ù„Ù„ÙˆØ§Ø¬Ø¨ Ø£Ùˆ ÙƒØªØ§Ø¨Ø© Ù†Øµ Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ù„ÙŠÙ‚ÙˆÙ… Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ Ø¨ØªØµØ­ÙŠØ­Ù‡Ø§.', 'warning');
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

      const res = await fetch('/api/student/submit-homework', {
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
          showPortalToast('Ø­Ø¬Ù… Ø§Ù„ØµÙˆØ± Ø§Ù„Ù…Ø±ÙÙˆØ¹Ø© ÙƒØ¨ÙŠØ± Ø¬Ø¯Ø§Ù‹. ÙŠØ±Ø¬Ù‰ ØªÙ‚Ù„ÙŠÙ„ Ø¹Ø¯Ø¯ Ø§Ù„ØµÙˆØ± Ø£Ùˆ Ø§Ù„ØªÙ‚Ø§Ø·Ù‡Ø§ Ø¨Ø¯Ù‚Ø© Ø£Ù‚Ù„ ÙˆØ§Ù„Ù…Ø­Ø§ÙˆÙ„Ø© Ù…Ø¬Ø¯Ø¯Ø§Ù‹.', 'warning');
          return;
        }
        if (res.status >= 400 && res.status < 500) {
          const serverMsg = data?.error || (res.status === 401 ? 'Ø§Ù†ØªÙ‡Øª Ø¬Ù„Ø³Ø© Ø§Ù„Ø·Ø§Ù„Ø¨ØŒ ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø®Ø±ÙˆØ¬ ÙˆØ§Ù„Ø¯Ø®ÙˆÙ„ Ù…Ø¬Ø¯Ø¯Ø§Ù‹.' : 'ØªØ¹Ø°Ø± Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„ÙˆØ§Ø¬Ø¨ØŒ ÙŠØ±Ø¬Ù‰ Ù…Ø±Ø§Ø¬Ø¹Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª.');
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
        showPortalToast(data.message || 'ØªÙ… Ø§Ø³ØªØ±Ø¬Ø§Ø¹ Ù†ØªÙŠØ¬Ø© Ù†ÙØ³ Ø§Ù„ÙˆØ§Ø¬Ø¨ Ø¯ÙˆÙ† Ø§Ø³ØªÙ‡Ù„Ø§Ùƒ Ø­ØµØªÙƒ Ø§Ù„ÙŠÙˆÙ…ÙŠØ©.', 'info');
        setSubmitSuccessMsg(data.message || 'ØªÙ… Ø§Ø³ØªØ±Ø¬Ø§Ø¹ Ù†ØªÙŠØ¬Ø© ØªØµØ­ÙŠØ­ Ù†ÙØ³ Ø§Ù„ÙˆØ§Ø¬Ø¨ Ø§Ù„Ù…Ø­ÙÙˆØ¸Ø© Ù…Ø³Ø¨Ù‚Ø§Ù‹ Ø¯ÙˆÙ† Ø§Ø³ØªÙ‡Ù„Ø§Ùƒ Ø£ÙŠ Ø­ØµØ© âœ…');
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
            badgeTitle: 'âš¡ ÙˆØ³Ø§Ù… Ø§Ù„Ø³Ø±Ø¹Ø© Ø§Ù„Ø¨Ø±Ù‚ÙŠØ© (Ø£ÙˆÙ„ ØªØ³Ù„ÙŠÙ… Ù„Ù„ÙˆØ§Ø¬Ø¨)',
            category: 'educational',
            points: 25,
            icon: 'âš¡',
            awardedAt: new Date().toISOString(),
            awardedBy: 'Ø°ÙƒØ§Ø¡ Ø§Ù„Ù†Ø¸Ø§Ù…'
          },
          ...prev
        ]);
      }

      setSubmitSuccessMsg(`ðŸŽ‰ ØªÙ… ÙØ­Øµ ÙˆØªØµØ­ÙŠØ­ Ø§Ù„ÙˆØ§Ø¬Ø¨ (${pagesList.length || 1} ØµÙØ­Ø©) Ø¨Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ Ø¨Ù†ØªÙŠØ¬Ø© (${data.submission.grade}/${data.submission.maxGrade || 100}) ÙˆØ±ØµØ¯ +${data.submission.pointsAwarded || 20} Ù†Ù‚Ø·Ø© Ø¨Ù†Ø¬Ø§Ø­!`);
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
            description: `ØªØ³Ù„ÙŠÙ… ÙˆØ§Ø¬Ø¨ (${pagesList.length} ÙˆØ±Ù‚Ø©/ØµÙØ­Ø©): ${taskTitle}`
          });
        }
      } catch (qErr) {
        console.warn('Queue enqueue warning:', qErr);
      }

      showPortalToast('ØªØ¹Ø°Ø± Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ø§Ù„Ø®Ø§Ø¯Ù… Ù…Ø¤Ù‚ØªØ§Ù‹ØŒ ÙŠØ±Ø¬Ù‰ Ø¥Ø¹Ø§Ø¯Ø© Ø§Ù„Ù…Ø­Ø§ÙˆÙ„Ø© Ù„Ù„ØªØµØ­ÙŠØ­ Ø§Ù„ÙÙˆØ±ÙŠ Ø¨Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ.', 'error');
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
    student?.status === 'Ù…ØªÙˆÙ‚Ù' ||
    student?.status === 'Ù…Ù†Ø³Ø­Ø¨'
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
      {/* SLIM ADAPTIVE TOP HEADER */}
      <header className={`h-14 bg-white/85 dark:bg-slate-900/80 backdrop-blur-xl border-b ${studentAccentBorder} px-3 sm:px-4 xl:px-6 shrink-0 z-40 shadow-xs safe-top flex items-center`}>
        <div className="max-w-6xl xl:max-w-[1440px] w-full mx-auto flex items-center justify-between gap-2">
          
          {/* Brand & Compact Student Identity */}
          <div className="flex items-center gap-2.5 min-w-0">
            {isLabTrainerPreview && onReturnToLab ? (
              <button
                type="button"
                onClick={onReturnToLab}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer shadow-xs"
              >
                <ArrowRight className="w-4 h-4" />
                <span>Ø§Ù„Ø¹ÙˆØ¯Ø© Ù„Ù„Ù…Ø¹Ù…Ù„</span>
              </button>
            ) : onBack ? (
              <button
                type="button"
                onClick={onBack}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
                title="Ø§Ù„Ø±Ø¬ÙˆØ¹ Ù„Ù„Ø±Ø¦ÙŠØ³ÙŠØ©"
              >
                <ArrowRight className="w-4 h-4" />
                <span className="hidden lg:inline">Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ©</span>
              </button>
            ) : null}
            <LogoUpdateProgressRing size={40} strokeWidth={2.5} showTopBanner={true}>
              <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-slate-800 p-0.5 border border-amber-300/60 flex items-center justify-center overflow-hidden shrink-0">
                <img src="/logo.png" alt="Ø§Ù„Ù†Ø¬Ø§Ø­" className="w-full h-full object-contain" />
              </div>
            </LogoUpdateProgressRing>
            <div className="min-w-0">
              <h1 className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100 truncate">
                {isLoggedIn && student ? student.fullName : 'Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ø·Ø§Ù„Ø¨ â€” Ø§Ù„Ù†Ø¬Ø§Ø­'}
              </h1>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                {isLoggedIn && student
                  ? `${student.code}${student.groupName ? ` Â· ${student.groupName}` : ''}`
                  : 'Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª'}
              </p>
            </div>
          </div>

          {/* Direct Clean Action Icons */}
          <div className="flex items-center gap-1.5 shrink-0">
            {isLoggedIn && !isLabTrainerPreview && (
              <>
                <button
                  type="button"
                  onClick={() => setIsVoiceSummaryModalOpen(true)}
                  className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Ù…Ù„Ø®Øµ ÙÙˆÙŠØ³ Ù„Ù„Ù…Ø­Ø§Ø¶Ø±Ø©"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Ù…Ù„Ø®Øµ ÙÙˆÙŠØ³</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsNotificationsOpen(true);
                    const sid = student?.id || student?.code;
                    if (sid) {
                      setIsLoadingStudentNotifs(true);
                      fetch(`/api/public/student-notifications/${encodeURIComponent(sid)}`, { cache: 'no-store' })
                        .then((r) => (r.ok ? r.json() : null))
                        .then((d) => {
                          if (d && Array.isArray(d.notifications)) setStudentNotifications(d.notifications);
                        })
                        .catch(() => {})
                        .finally(() => setIsLoadingStudentNotifs(false));
                    }
                  }}
                  className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-amber-600 dark:text-amber-400 relative transition-colors cursor-pointer"
                  title="Ø§Ù„Ø¥Ø´Ø¹Ø§Ø±Ø§Øª"
                >
                  <Bell className="w-4 h-4" />
                  {portalMessages.length > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center tabular-nums">
                      {portalMessages.length > 9 ? '9+' : portalMessages.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setIsProfileSettingsOpen(true)}
                  className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                  title="ØªØ£Ù…ÙŠÙ† Ø§Ù„Ø­Ø³Ø§Ø¨ ÙˆØ§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª"
                >
                  <Settings className="w-4 h-4" />
                </button>
              </>
            )}

            <ThemeQuickSwitcher />

            {/* Compact ? Help Icon (Verbose instructions hidden behind ?) */}
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="w-8 h-8 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-300/70 dark:border-amber-500/30 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              title="Ø¯Ù„ÙŠÙ„ ÙˆØªØ¹Ù„ÙŠÙ…Ø§Øª Ø§Ù„Ø·Ø§Ù„Ø¨"
              aria-label="Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø©"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {isLoggedIn && !isLabTrainerPreview && (
              <button
                type="button"
                onClick={handleLogout}
                className="p-2 sm:px-2.5 sm:py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-600/20 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                title="ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø®Ø±ÙˆØ¬"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Ø®Ø±ÙˆØ¬</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {isLabTrainerPreview && labTrainerPreview && (
        <div className="bg-emerald-50 dark:bg-emerald-950/50 border-b border-emerald-200 dark:border-emerald-800/60 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-200">
            <span>ðŸŽ“ ÙˆØ¶Ø¹ Ø§Ù„Ù…Ø¯Ø±Ø¨ Ø¯Ø§Ø®Ù„ Ø§Ù„Ù…Ø¹Ù…Ù„: {labTrainerPreview.trainer.name} ({labTrainerPreview.trainer.code}) â€” Ù…Ø¹Ø§ÙŠÙ†Ø© Ù…Ø¹Ø²ÙˆÙ„Ø©</span>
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
                    {st.fullName} ({st.code}){st.groupName ? ` â€” ${st.groupName}` : ''}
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
                Ø§Ù„Ø¹ÙˆØ¯Ø© Ù„Ù„Ù…Ø¹Ù…Ù„
              </button>
            )}
          </div>
        </div>
      )}

      {/* Offline Status & Resilient Sync Queue Banner */}
      {isLoggedIn && (!isOnline || isOfflineFallbackData || failoverActive) && (
        <div className="bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 border-b border-amber-400/40 text-slate-950 font-bold text-xs py-2 px-4 shadow-inner flex flex-col sm:flex-row items-center justify-between gap-2 transition-all">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 animate-pulse shrink-0" />
            <span>
              {!isOnline || isOfflineFallbackData
                ? 'âš ï¸ ÙˆØ¶Ø¹ Ø§Ù„Ø·ÙˆØ§Ø±Ø¦ Ù†Ø´Ø·: Ø£Ù†Øª ØªØ¹Ù…Ù„ Ø¯ÙˆÙ† Ø§ØªØµØ§Ù„ Ø¨Ø§Ù„Ø¥Ù†ØªØ±Ù†Øª Ø­Ø§Ù„ÙŠØ§Ù‹. ØªÙ… ØªØ­Ù…ÙŠÙ„ Ø¢Ø®Ø± Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ø³Ø¬Ù„Ø© Ù…Ø­Ù„ÙŠØ§Ù‹.' 
                : `ðŸ“¡ ØªÙ… Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ø§Ù„Ø§ØªØµØ§Ù„ Ø¬Ø²Ø¦ÙŠØ§Ù‹ Ø¹Ø¨Ø± Ø®Ø§Ø¯Ù… Ø§Ù„Ø·ÙˆØ§Ø±Ø¦ Ø§Ù„Ø¨Ø¯ÙŠÙ„ (${activeServer}).`}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {queueCount > 0 && (
              <span className="bg-amber-100 dark:bg-slate-950 text-amber-800 dark:text-amber-400 border border-amber-300 dark:border-amber-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-black animate-pulse">
                Ø·Ø§Ø¨ÙˆØ± Ø§Ù„Ù…Ø²Ø§Ù…Ù†Ø©: {queueCount} Ø¹Ù…Ù„ÙŠØ§Øª Ù…Ø¹Ù„Ù‚Ø©
              </span>
            )}
            <button 
              onClick={() => {
                resilientOfflineService.processSyncQueue().then(res => {
                  setQueueCount(resilientOfflineService.getQueue().length);
                  alert(`ðŸ”„ ØªÙ… Ù…Ø­Ø§ÙˆÙ„Ø© Ù…Ø²Ø§Ù…Ù†Ø© Ø§Ù„Ø¹Ù…Ù„ÙŠØ§Øª Ø§Ù„Ù…Ø¹Ù„Ù‚Ø©. Ø§Ù„Ù…ØªØ¨Ù‚ÙŠ: ${resilientOfflineService.getQueue().length}`);
                });
              }}
              className="bg-amber-500 hover:bg-amber-600 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-950 dark:text-white px-2.5 py-1 rounded-lg text-[9px] font-black transition-colors"
            >
              Ù…Ø²Ø§Ù…Ù†Ø© Ø§Ù„Ø¢Ù† ðŸ”„
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain max-w-6xl xl:max-w-[1440px] w-full mx-auto px-2.5 sm:px-4 md:px-5 xl:px-7 py-2.5 sm:py-3.5 md:py-4 pb-20 md:pb-8 space-y-3 sm:space-y-4 custom-scrollbar">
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
                  <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-slate-800 p-2 border border-amber-300/60 shadow-sm flex items-center justify-center">
                    <img src="/logo.png" alt="Ù…Ø±ÙƒØ² Ø§Ù„Ù†Ø¬Ø§Ø­" className="w-full h-full object-contain" />
                  </div>
                </LogoUpdateProgressRing>
              </div>
              <h2 className="text-lg font-black text-slate-900 dark:text-slate-100">ØªØ³Ø¬ÙŠÙ„ Ø¯Ø®ÙˆÙ„ Ø§Ù„Ø·Ø§Ù„Ø¨</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ø£Ø¯Ø®Ù„ ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ ÙˆÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± (Ø£Ùˆ Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ Ù„Ø£ÙˆÙ„ Ù…Ø±Ø©)
              </p>
            </div>

            {urlPrefillCode && (
              <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-black">
                    {isQrCheckinIntent
                      ? `ØªÙ…Øª Ù‚Ø±Ø§Ø¡Ø© ÙƒÙˆØ¯ Ø§Ù„Ø¨Ø·Ø§Ù‚Ø© Ø§Ù„Ø°ÙƒÙŠØ© (${urlPrefillCode}) Ø¨Ù†Ø¬Ø§Ø­`
                      : `ØªÙ… ØªØ¹Ø¨Ø¦Ø© ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ (${urlPrefillCode}) Ù…Ù† Ø±Ø§Ø¨Ø· Ø§Ù„ÙƒØ§Ø±Ù†ÙŠÙ‡`}
                  </p>
                  <p className="text-[11px] opacity-90 mt-0.5">
                    Ø£Ø¯Ø®Ù„ Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ Ø§Ù„Ù…Ø³Ø¬Ù„ Ø£Ùˆ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø®Ø§ØµØ© Ø¨Ùƒ Ù„Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„Ø¢Ù…Ù† Ø¥Ù„Ù‰ Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ø·Ø§Ù„Ø¨.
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
                    <span>Ù…Ø±Ø§Ø³Ù„Ø© Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© Ù„Ø·Ù„Ø¨ Ø±Ù…Ø² Ø§Ù„Ø£Ù…Ø§Ù† ðŸ“²</span>
                  </a>
                )}
              </div>
            )}

            <div role="presentation" className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ (Ø£Ùˆ Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ) *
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
                    placeholder="Ø§ÙƒØªØ¨ ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ Ø§Ù„Ø®Ø§Øµ Ø¨Ùƒ (Ù…Ø«Ø§Ù„: A01)..."
                    className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-2xl pr-9 pl-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 font-mono shadow-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex justify-between">
                  <span>Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ Ø§Ù„Ù…Ø³Ø¬Ù„ (Ù„Ø£ÙˆÙ„ Ø¯Ø®ÙˆÙ„) Ø£Ùˆ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± *</span>
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">
                    ðŸ”’ Ù…Ø·Ù„ÙˆØ¨ Ù„Ù„Ø­Ù…Ø§ÙŠØ©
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
                    placeholder="Ø£Ø¯Ø®Ù„ Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ Ø§Ù„Ù…Ø³Ø¬Ù„ Ø¨Ø§Ù„Ù…Ø±ÙƒØ² Ø£Ùˆ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±..."
                    className={`w-full bg-white dark:bg-slate-950 border border-amber-500/70 ring-2 ring-amber-500/10 rounded-2xl pr-9 pl-10 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 font-mono shadow-xs ${
                      showLoginPassword ? '' : '[-webkit-text-security:disc]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(p => !p)}
                    className="absolute left-3 top-2.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5"
                    title={showLoginPassword ? 'Ø¥Ø®ÙØ§Ø¡' : 'Ø¥Ø¸Ù‡Ø§Ø±'}
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="text-left mt-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!studentCodeInput.trim()) return showPortalToast('Ø§Ù„Ø±Ø¬Ø§Ø¡ ÙƒØªØ§Ø¨Ø© ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ Ø£Ùˆ Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ Ø£ÙˆÙ„Ø§Ù‹.', 'warning');
                      try {
                        const res = await fetch('/api/student/forgot-password', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ codeOrPhone: studentCodeInput.trim(), portalType: 'student' })
                        });
                        const data = await res.json();
                        setForgotSupportInfo({
                          text: data.message || data.error || 'ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø·Ù„Ø¨ Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø©.',
                          whatsappUrl: data.whatsappSupportUrl
                        });
                        showPortalToast('ØªÙ… Ø¥Ø´Ø¹Ø§Ø± Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© Ø¨Ø·Ù„Ø¨ Ø±Ù…Ø² Ø§Ù„Ø£Ù…Ø§Ù† Ø§Ù„Ù…Ø¤Ù‚Øª', data.success ? 'success' : 'info');
                      } catch {
                        showPortalToast('ØªØ¹Ø°Ø± Ø·Ù„Ø¨ Ø±Ù…Ø² Ø§Ù„Ø£Ù…Ø§Ù† Ø§Ù„Ù…Ø¤Ù‚Øª', 'error');
                      }
                    }}
                    className="text-[11px] font-bold text-amber-600 hover:text-amber-700 dark:text-amber-500 dark:hover:text-amber-400 hover:underline cursor-pointer"
                  >
                    Ù†Ø³ÙŠØª ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±ØŸ Ø§Ø·Ù„Ø¨ Ø±Ù…Ø² Ø£Ù…Ø§Ù† Ù…Ø¤Ù‚Øª Ø¹Ø¨Ø± Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© ðŸ”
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
                    <span>Ø¬Ø§Ø±ÙŠ Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø·Ø§Ù„Ø¨...</span>
                  </>
                ) : (
                  <>
                    <span>Ø¯Ø®ÙˆÙ„ Ø§Ù„Ø¨ÙˆØ§Ø¨Ø© ÙˆØ§Ù„Ù…ØªØ§Ø¨Ø¹Ø©</span>
                    <ArrowRight className="w-4 h-4 rotate-180" />
                  </>
                )}
              </button>
            </div>

            {/* Quick Portal Switcher & Support Links */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <a
                href="/?view=parent_portal"
                className="w-full py-2.5 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-between transition-colors border border-indigo-200/60 dark:border-indigo-800/60"
              >
                <span>ðŸ‘¨â€ðŸ‘©â€ðŸ‘§â€ðŸ‘¦ Ø£Ù†Ø§ ÙˆÙ„ÙŠ Ø£Ù…Ø± â€” Ø§Ù„Ø§Ù†ØªÙ‚Ø§Ù„ Ù„Ø¨ÙˆØ§Ø¨Ø© ÙˆÙ„ÙŠ Ø§Ù„Ø£Ù…Ø±</span>
                <ArrowRight className="w-3.5 h-3.5 rotate-180" />
              </a>

              <div className="flex items-center justify-between text-[11px] pt-1 text-slate-500">
                <a
                  href="/?view=register"
                  className="text-amber-600 dark:text-amber-400 font-bold hover:underline"
                >
                  ðŸ“ ØªØ³Ø¬ÙŠÙ„ Ø·Ø§Ù„Ø¨ Ø¬Ø¯ÙŠØ¯ Ø¨Ø§Ù„Ù…Ø±ÙƒØ²
                </a>
                <a
                  href="https://wa.me/201001500686"
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1"
                >
                  <Phone className="w-3 h-3" />
                  <span>Ø¯Ø¹Ù… ÙˆØ§ØªØ³Ø§Ø¨</span>
                </a>
              </div>

              <div className="pt-2 space-y-2 text-center">
                <button
                  type="button"
                  onClick={() => setShowGuideModal(true)}
                  className="w-full py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-300/70 dark:border-amber-500/30 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>Ø¹Ø±Ø¶ ÙˆØªØ­Ù…ÙŠÙ„ ÙƒØªÙŠØ¨ ØªØ¹Ù„ÙŠÙ…Ø§Øª Ø§Ù„Ù…ØªØ¯Ø±Ø¨ PDF</span>
                </button>
                <div className="text-[10px] text-slate-400">
                  Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª â€” Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„ØªØ¹Ù„Ù… ÙˆØ§Ù„ÙˆØ§Ø¬Ø¨Ø§Øª Ø§Ù„Ù…Ù†Ø²Ù„ÙŠØ© Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠØ©
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* LOGGED IN STUDENT PORTAL VIEW */
          <div className="space-y-3.5 sm:space-y-5">
            {/* Compact Adaptive Student Identity Strip (No stacked cover clutter above tabs) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:px-4 sm:py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl overflow-hidden border-2 border-amber-400 bg-amber-100 text-amber-900 font-black flex items-center justify-center text-lg relative">
                    <span>{student?.fullName?.slice(0, 1) || 'Ø·'}</span>
                    {student?.photoUrl && (
                      <img
                        src={student.photoUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPhotoStudioOpen(true)}
                    title="ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„ØµÙˆØ±Ø©"
                    className="absolute -bottom-1 -left-1 w-5 h-5 rounded-full bg-amber-500 text-slate-950 border border-white dark:border-slate-900 flex items-center justify-center shadow-xs cursor-pointer"
                  >
                    <Camera className="w-3 h-3" />
                  </button>
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">{student?.fullName}</h2>
                    <span className="bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 font-mono font-bold text-[11px] px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-500/30 tabular-nums">
                      {student?.code}
                    </span>
                    {isSuspended && (
                      <span className="bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 font-bold text-[10px] px-2 py-0.5 rounded-lg">
                        Ù…ØªÙˆÙ‚Ù
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {student?.courseName || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©'}
                    {student?.groupName ? ` Â· ${student.groupName}` : ''}
                    {trainer?.name ? ` Â· ${trainer.name}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                {!isSuspended && (
                  <div className="hidden lg:block">
                    <NextLectureWidget groupDetails={student?.groupDetails} variant="student" />
                  </div>
                )}
                <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-xl tabular-nums">
                  <div className="text-center pl-2 border-l border-slate-200 dark:border-slate-800">
                    <span className="text-[9px] text-slate-500 block font-bold">Ø§Ù„Ù†Ù‚Ø§Ø·</span>
                    <span className="text-sm font-black text-amber-600 dark:text-amber-400">{student?.totalPoints || 0}</span>
                  </div>
                  <div className="text-center">
                    <span className="text-[9px] text-slate-500 block font-bold">Ø§Ù„Ø£ÙˆØ³Ù…Ø©</span>
                    <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">{badges.length + certificates.length}</span>
                  </div>
                </div>
              </div>
            </div>

            {dailyQuota && !isLabTrainerPreview && (
              <StudentDailyQuotaStrip quota={dailyQuota} />
            )}

            {/* Security Prompt Banner when using default first-time phone login */}
            {!isLabTrainerPreview && student && (student.mustChangePassword || student.hasPassword === false) && (
              <div className="rounded-3xl bg-amber-50/95 dark:bg-amber-950/75 border-2 border-amber-400 dark:border-amber-500/60 p-4 flex flex-wrap items-center justify-between gap-3 shadow-md">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow-sm">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-black text-amber-950 dark:text-amber-50">
                      Ø­Ø³Ø§Ø¨Ùƒ ÙŠØ¹Ù…Ù„ Ø¨Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„Ù…Ø¨Ø¯Ø¦ÙŠ ÙÙ‚Ø· â€” Ù‚Ù… Ø¨ØªØ¹ÙŠÙŠÙ† ÙƒÙ„Ù…Ø© Ù…Ø±ÙˆØ± Ø®Ø§ØµØ© Ø¨Ùƒ
                    </h4>
                    <p className="text-[11px] font-bold text-amber-900/85 dark:text-amber-200/90">
                      Ù„Ø­Ù…Ø§ÙŠØ© Ù†Ù‚Ø§Ø·Ùƒ ÙˆÙˆØ§Ø¬Ø¨Ø§ØªÙƒ ÙˆØ´Ù‡Ø§Ø¯Ø§ØªÙƒØŒ Ø£Ù†Ø´Ø¦ ÙƒÙ„Ù…Ø© Ù…Ø±ÙˆØ± Ø³Ø±ÙŠØ© Ø§Ù„Ø¢Ù† (Ø³ÙŠØµÙ„ Ø¥Ø´Ø¹Ø§Ø± Ø£Ù…Ø§Ù† ØªÙ„Ù‚Ø§Ø¦ÙŠ Ù„ÙˆÙ„ÙŠ Ø§Ù„Ø£Ù…Ø± ÙˆØ§Ù„Ø¥Ø¯Ø§Ø±Ø©).
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMustChangePasswordOpen(true)}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-md border border-amber-600/40 cursor-pointer"
                >
                  ØªØ£Ù…ÙŠÙ† Ø§Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ø¢Ù† ðŸ”
                </button>
              </div>
            )}

            {/* Post-password change WhatsApp alert option for Parent */}
            {pwdWhatsappNotifyUrl && (
              <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-emerald-900 dark:text-emerald-200">
                  âœ… ØªÙ… ØªØ£Ù…ÙŠÙ† ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø© ÙˆØªØ³Ø¬ÙŠÙ„ ØªÙ†Ø¨ÙŠÙ‡ Ø§Ù„Ø£Ù…Ø§Ù† ÙÙŠ Ø³Ø¬Ù„ ÙˆÙ„ÙŠ Ø§Ù„Ø£Ù…Ø± ÙˆØ§Ù„Ø¥Ø¯Ø§Ø±Ø©.
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={pwdWhatsappNotifyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px]"
                  >
                    Ø¥Ø¨Ù„Ø§Øº ÙˆÙ„ÙŠ Ø§Ù„Ø£Ù…Ø± Ø¹Ø¨Ø± ÙˆØ§ØªØ³Ø§Ø¨ ðŸ“²
                  </a>
                  <button
                    type="button"
                    onClick={() => setPwdWhatsappNotifyUrl('')}
                    className="text-slate-500 hover:text-slate-700 dark:text-slate-400 px-2 py-1"
                  >
                    Ø¥ØºÙ„Ø§Ù‚
                  </button>
                </div>
              </div>
            )}

            {/* First-Login Account Security Setup Modal */}
            {mustChangePasswordOpen && student && (
              <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
                <div className="bg-white dark:bg-slate-900 border-2 border-amber-500/60 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                      <Lock className="w-5 h-5" />
                      <h3 className="font-black text-sm">ØªØ¹ÙŠÙŠÙ† ÙƒÙ„Ù…Ø© Ù…Ø±ÙˆØ± Ø¬Ø¯ÙŠØ¯Ø© Ù„Ø­Ù…Ø§ÙŠØ© Ø­Ø³Ø§Ø¨Ùƒ</h3>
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
                    Ù…Ø±Ø­Ø¨Ø§Ù‹ <strong>{student.fullName}</strong>! Ø§Ø®ØªØ± ÙƒÙ„Ù…Ø© Ù…Ø±ÙˆØ± Ø®Ø§ØµØ© Ø¨Ùƒ (ØºÙŠØ± ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ ÙˆØºÙŠØ± Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ) Ø­ØªÙ‰ Ù„Ø§ ÙŠØªÙ…ÙƒÙ† Ø£ÙŠ Ø´Ø®Øµ Ù…Ù† Ø¯Ø®ÙˆÙ„ Ø­Ø³Ø§Ø¨Ùƒ Ø£Ùˆ Ø§Ù„ØªØ¹Ø¯ÙŠÙ„ ÙÙŠÙ‡. Ø¹Ù†Ø¯ Ø§Ù„Ø­ÙØ¸ Ø³ÙŠØªÙ… Ø¥Ø´Ø¹Ø§Ø± ÙˆÙ„ÙŠ Ø§Ù„Ø£Ù…Ø± ÙˆØ¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø±ÙƒØ².
                  </p>
                  {pwdSecurityError && (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold">
                      {pwdSecurityError}
                    </div>
                  )}
                  <form onSubmit={handleChangePortalPassword} className="space-y-3 text-xs">
                    {student.hasPassword && (
                      <div>
                        <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø­Ø§Ù„ÙŠØ© Ø£Ùˆ Ø±Ù…Ø² Ø§Ù„Ø£Ù…Ø§Ù† *</label>
                        <input
                          type="password"
                          required
                          value={currentPasswordForm}
                          onChange={(e) => setCurrentPasswordForm(e.target.value)}
                          placeholder="Ø£Ø¯Ø®Ù„ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø­Ø§Ù„ÙŠØ©..."
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø© (4 Ø£Ø­Ø±Ù Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„) *</label>
                      <input
                        type="password"
                        required
                        value={portalPasswordForm}
                        onChange={(e) => setPortalPasswordForm(e.target.value)}
                        placeholder="Ø£Ø¯Ø®Ù„ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø³Ø±ÙŠØ© Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø©..."
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">ØªØ£ÙƒÙŠØ¯ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø© *</label>
                      <input
                        type="password"
                        required
                        value={confirmPasswordForm}
                        onChange={(e) => setConfirmPasswordForm(e.target.value)}
                        placeholder="Ø£Ø¹Ø¯ ÙƒØªØ§Ø¨Ø© ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø©..."
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="submit"
                        disabled={pwdSecuritySaving}
                        className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg cursor-pointer"
                      >
                        {pwdSecuritySaving ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„ØªØ´ÙÙŠØ± ÙˆØ§Ù„Ø­ÙØ¸...' : 'Ø­ÙØ¸ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± ÙˆØªØ£Ù…ÙŠÙ† Ø§Ù„Ø­Ø³Ø§Ø¨ ðŸ”'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setMustChangePasswordOpen(false)}
                        className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs cursor-pointer"
                      >
                        Ù„Ø§Ø­Ù‚Ø§Ù‹
                      </button>
                    </div>
                  </form>
                </div>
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
                      <h3 className="font-black text-sm text-slate-900 dark:text-slate-100">ØªØ£Ù…ÙŠÙ† Ø§Ù„Ø¨ÙˆØ§Ø¨Ø© ÙˆØªØ­Ø¯ÙŠØ« Ù…Ù„ÙÙƒ Ø§Ù„Ø´Ø®ØµÙŠ</h3>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">ØªØ­ÙƒÙ… Ø¨ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø®Ø§ØµØ© Ø¨Ùƒ ÙˆØ§Ø±Ø¨Ø· Ø­Ø³Ø§Ø¨Ø§Øª Ø§Ù„Ø³ÙˆØ´ÙŠØ§Ù„ Ø§Ù„Ø®Ø§ØµØ© Ø¨Ùƒ Ù„Ø¹Ø±Ø¶Ù‡Ø§ ÙÙŠ Ù…Ù„ÙÙƒ</p>
                    </div>
                  </div>

                  <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs">
                    {/* Password */}
                    <div className="bg-amber-50/40 dark:bg-slate-950 p-4 rounded-2xl border border-amber-200/80 dark:border-slate-800 space-y-2.5">
                      <span className="text-[11px] font-bold text-amber-800 dark:text-amber-400 flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        ØªØºÙŠÙŠØ± ÙƒÙ„Ù…Ø© Ù…Ø±ÙˆØ± Ø§Ù„Ø¯Ø®ÙˆÙ„ (Ù…Ø´ÙØ± ÙˆÙ…Ø±Ø§Ù‚Ø¨ Ø£Ù…Ù†ÙŠØ§Ù‹):
                      </span>
                      <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-relaxed">
                        {student?.hasPassword
                          ? 'Ù„ØªØºÙŠÙŠØ± ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø­Ø§Ù„ÙŠØ©ØŒ Ø£Ø¯Ø®Ù„ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø­Ø§Ù„ÙŠØ© Ø«Ù… Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø©. Ø¹Ù†Ø¯ Ø§Ù„ØªØºÙŠÙŠØ± ÙŠØµÙ„ ØªÙ†Ø¨ÙŠÙ‡ Ø£Ù…Ø§Ù† ØªÙ„Ù‚Ø§Ø¦ÙŠ Ù„ÙˆÙ„ÙŠ Ø§Ù„Ø£Ù…Ø± ÙˆØ¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø±ÙƒØ².'
                          : 'Ø£Ù†Ø´Ø¦ ÙƒÙ„Ù…Ø© Ù…Ø±ÙˆØ± Ø®Ø§ØµØ© Ø¨Ùƒ Ø§Ù„Ø¢Ù† (ØºÙŠØ± ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ ÙˆØºÙŠØ± Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ) Ù„ØªØ£Ù…ÙŠÙ† Ø­Ø³Ø§Ø¨Ùƒ Ø¨Ø§Ù„ÙƒØ§Ù…Ù„.'}
                      </p>
                      {student?.hasPassword && (
                        <input
                          type="password"
                          placeholder="ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø­Ø§Ù„ÙŠØ©..."
                          value={currentPasswordForm}
                          onChange={(e) => setCurrentPasswordForm(e.target.value)}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500 font-mono shadow-xs"
                        />
                      )}
                      <input
                        type="password"
                        placeholder="ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø© (Ø§ØªØ±ÙƒÙ‡Ø§ ÙØ§Ø±ØºØ© Ø¥Ø°Ø§ Ù„Ù… ØªØ±Ø¯ ØªØºÙŠÙŠØ±Ù‡Ø§)..."
                        value={portalPasswordForm}
                        onChange={(e) => setPortalPasswordForm(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500 font-mono shadow-xs"
                      />
                      {portalPasswordForm.trim().length > 0 && (
                        <input
                          type="password"
                          placeholder="ØªØ£ÙƒÙŠØ¯ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø©..."
                          value={confirmPasswordForm}
                          onChange={(e) => setConfirmPasswordForm(e.target.value)}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500 font-mono shadow-xs"
                        />
                      )}
                    </div>

                    {/* Social links */}
                    <div className="space-y-3">
                      <span className="text-[11px] font-bold text-slate-800 dark:text-slate-300 block">Ø±ÙˆØ§Ø¨Ø· Ø­Ø³Ø§Ø¨Ø§Øª Ø§Ù„ØªÙˆØ§ØµÙ„ Ø§Ù„Ø§Ø¬ØªÙ…Ø§Ø¹ÙŠ (Ø§Ù„Ø±Ø¨Ø· ÙˆØ§Ù„ØªÙˆØ«ÙŠÙ‚):</span>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Ø±Ø§Ø¨Ø· Facebook</label>
                          <input
                            type="url"
                            placeholder="https://facebook.com/username"
                            value={facebookUrl}
                            onChange={(e) => setFacebookUrl(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-amber-500 font-mono text-[11px]"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Ø±Ø§Ø¨Ø· LinkedIn</label>
                          <input
                            type="url"
                            placeholder="https://linkedin.com/in/username"
                            value={linkedinUrl}
                            onChange={(e) => setLinkedinUrl(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-amber-500 font-mono text-[11px]"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Ø±Ø§Ø¨Ø· GitHub</label>
                          <input
                            type="url"
                            placeholder="https://github.com/username"
                            value={githubUrl}
                            onChange={(e) => setGithubUrl(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-amber-500 font-mono text-[11px]"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Ø±Ø§Ø¨Ø· Instagram</label>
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
                        Ø¥Ù„ØºØ§Ø¡
                      </button>
                      <button
                        type="submit"
                        disabled={saveProfileLoading}
                        className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black flex items-center gap-1 shadow-md shadow-amber-500/20 active:scale-95 transition-all"
                      >
                        {saveProfileLoading ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø­ÙØ¸ ÙˆØ§Ù„ØªÙˆØ«ÙŠÙ‚...' : 'Ø­ÙØ¸ Ø§Ù„ØªØºÙŠÙŠØ±Ø§Øª ÙˆØ§Ù„ØªØ£Ù…ÙŠÙ†'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* ACTIVE LIVE EXTERNAL CHALLENGE OR LAB INTERACTIVE EXAM BANNER */}
            {activeExternalBroadcast && doesBroadcastTargetMatchStudent(activeExternalBroadcast, studentScopeMemo) && (
              activeExternalBroadcast.platform === 'NagahExam' || activeExternalBroadcast.examId ? (
                <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-indigo-950 border-2 border-emerald-400 rounded-3xl p-5 sm:p-6 shadow-2xl relative overflow-hidden animate-fadeIn text-white space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-500/25 border border-emerald-400 flex items-center justify-center text-2xl shadow-lg shrink-0">
                        ðŸ“
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 font-black text-[10px] flex items-center gap-1 shadow-sm">
                            <span className="w-2 h-2 rounded-full bg-slate-950 animate-ping" />
                            Ø§Ø®ØªØ¨Ø§Ø± Ù…Ø¹Ù…Ù„ Ù…Ø¨Ø§Ø´Ø± Ø§Ù„Ø¢Ù†
                          </span>
                          <span className="text-[11px] bg-white/15 text-emerald-100 px-2 py-0.5 rounded-md font-bold">
                            Ù†Ù…Ø§Ø°Ø¬ Ø¹Ø´ÙˆØ§Ø¦ÙŠØ© Ù…Ø¤Ù…Ù‘Ù†Ø© Ø¶Ø¯ Ø§Ù„ØºØ´
                          </span>
                        </div>
                        <h3 className="text-base sm:text-lg font-black text-white mt-1">
                          {activeExternalBroadcast.title || 'Ø§Ø®ØªØ¨Ø§Ø± ØªÙØ§Ø¹Ù„ÙŠ Ù…Ø±Ø³Ù„ Ù…Ù† Ø§Ù„Ù…Ø¹Ù„Ù… Ø¹Ù„Ù‰ Ø§Ù„Ù…Ø¹Ù…Ù„'}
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
                      className="px-5 py-3 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs sm:text-sm rounded-2xl shadow-lg shadow-amber-500/30 hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      <span>ðŸš€ Ø¯Ø®ÙˆÙ„ ÙˆØ­Ù„ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø§Ù„Ø¢Ù†</span>
                      <ArrowRight className="w-4 h-4 rotate-180" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-gradient-to-r from-purple-950 via-indigo-900 to-purple-900 border-2 border-purple-400 rounded-3xl p-5 sm:p-6 shadow-2xl relative overflow-hidden animate-fadeIn text-white space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-purple-600/80 border border-purple-400 flex items-center justify-center text-2xl shadow-lg animate-pulse shrink-0">
                        ðŸŽ®
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-black text-[10px] uppercase flex items-center gap-1 shadow-sm">
                            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                            Ø¨Ø« Ù…Ø¨Ø§Ø´Ø± Ù†Ø´Ø· Ø§Ù„Ø¢Ù†
                          </span>
                          <span className="text-xs bg-purple-500/40 text-purple-200 px-2 py-0.5 rounded-md font-bold">
                            {activeExternalBroadcast.platform || 'Kahoot'}
                          </span>
                        </div>
                        <h3 className="text-base sm:text-lg font-black text-white mt-1">
                          {activeExternalBroadcast.title || 'Ù…Ø³Ø§Ø¨Ù‚Ø© ÙƒØ§Ù‡ÙˆØª ØªÙØ§Ø¹Ù„ÙŠØ© Ø£Ø·Ù„Ù‚Ù‡Ø§ Ø§Ù„Ù…Ø¹Ù„Ù… Ø§Ù„Ø¢Ù†!'}
                        </h3>
                      </div>
                    </div>

                    {activeExternalBroadcast.gamePin && (
                      <div className="flex items-center gap-2 bg-purple-950/90 border border-purple-400/50 px-4 py-2 rounded-2xl">
                        <span className="text-xs text-purple-300 font-bold">ÙƒÙˆØ¯ Ø§Ù„Ù„Ø¹Ø¨Ø© (PIN):</span>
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
                          title="Ù†Ø³Ø® Ø§Ù„ÙƒÙˆØ¯"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>{copiedBroadcastPin ? 'ØªÙ… Ø§Ù„Ù†Ø³Ø® âœ“' : 'Ù†Ø³Ø®'}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-purple-800/60">
                    <div className="text-xs text-purple-200 flex items-center gap-1.5 flex-wrap">
                      <span>Ø§Ø³Ù…Ùƒ Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠ Ù„Ù„Ù†Ø³Ø®:</span>
                      <strong dir="ltr" className="text-amber-300 bg-purple-950/90 px-2.5 py-1 rounded-lg border border-purple-700/60 font-mono font-black">
                        {studentEnglishName}
                      </strong>
                      <button
                        type="button"
                        onClick={copyStudentEnglishName}
                        className="px-2.5 py-1 bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-400/40 text-emerald-200 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Ù†Ø³Ø® Ø§Ù„Ø§Ø³Ù… Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠ</span>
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
                        <span>ðŸ“± ØªØ´ØºÙŠÙ„ Ø¯Ø§Ø®Ù„ Ø§Ù„ØµÙØ­Ø©</span>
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
                        <span>ðŸš€ Ø§Ù†Ø³Ø® Ø§Ø³Ù…ÙŠ Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠ ÙˆØ§ÙØªØ­ Ø§Ù„Ù…Ø³Ø§Ø¨Ù‚Ø©</span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </div>
              )
            )}

            {/* LIVE CLASSROOM BANNER & STUDENT LEARNING JOURNEY PROGRESS STRIP */}
            {liveLecture?.isLive && (
              <div className="bg-slate-900 border border-emerald-500/50 rounded-3xl p-4 sm:p-5 text-white shadow-lg space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-md bg-emerald-500 text-slate-950 font-black text-[10px]">
                        Ø¨Ø« Ù…Ø¨Ø§Ø´Ø± Ù…ÙØªÙˆØ­ Ø§Ù„Ø¢Ù†
                      </span>
                      <span className="text-xs font-bold text-slate-300">
                        {liveLecture.trainerName || trainer?.name || 'Ø§Ù„Ù…Ø¯Ø±Ø¨'}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-black text-white">
                      {liveLecture.title || `Ù…Ø­Ø§Ø¶Ø±Ø© Ù…Ø¨Ø§Ø´Ø±Ø© â€” ${student?.groupName || 'Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø©'}`}
                    </h3>
                    {liveLecture.whiteboardNotes && (
                      <p className="text-xs text-amber-200 bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-1.5">
                        ðŸ“Œ Ù…Ù„Ø§Ø­Ø¸Ø© Ø§Ù„Ø³Ø¨ÙˆØ±Ø©: {liveLecture.whiteboardNotes}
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
                      {isRefreshingLive ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„ØªØ­Ø¯ÙŠØ«...' : 'ðŸ”„ ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø¨Ø«'}
                    </button>
                    {liveLecture.meetingUrl && (
                      <a
                        href={liveLecture.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Ø¯Ø®ÙˆÙ„ Ù‚Ø§Ø¹Ø© Ø§Ù„Ø§Ø¬ØªÙ…Ø§Ø¹</span>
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
                      <p className="text-[11px] text-slate-400 text-center py-2">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø±Ø³Ø§Ø¦Ù„ ÙÙŠ Ø¯Ø±Ø¯Ø´Ø© Ø§Ù„Ù‚Ø§Ø¹Ø© Ø¨Ø¹Ø¯.</p>
                    )}
                  </div>
                  <form onSubmit={handleSendStudentLiveChat} className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={liveChatInput}
                      onChange={(e) => setLiveChatInput(e.target.value)}
                      placeholder="Ø§ÙƒØªØ¨ Ø³Ø¤Ø§Ù„Ø§Ù‹ Ø£Ùˆ ØªØ¹Ù„ÙŠÙ‚Ø§Ù‹ Ù„Ù„Ù…Ø¯Ø±Ø¨ Ø¯Ø§Ø®Ù„ Ø§Ù„Ù‚Ø§Ø¹Ø©..."
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      disabled={isSendingLiveChat || !liveChatInput.trim()}
                      className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                    >
                      Ø¥Ø±Ø³Ø§Ù„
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
                        <span>Ø¥Ù†Ø¬Ø§Ø² Ø§Ù„Ù…Ù†Ù‡Ø¬ ({studentCurriculum.gradeNameAr})</span>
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
                      Ø§Ù„Ø­Ø¶ÙˆØ±: {attPct}%
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                      Ø§Ù„ÙˆØ§Ø¬Ø¨Ø§Øª: {hwCompletionPct}%
                    </span>
                    {!liveLecture?.isLive && (
                      <button
                        type="button"
                        onClick={handleRefreshLiveLecture}
                        disabled={isRefreshingLive}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer"
                      >
                        {isRefreshingLive ? 'ÙØ­Øµ...' : 'ÙØ­Øµ Ø§Ù„Ø¨Ø«'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* 14" Laptop & Desktop Single-Row Adaptive Tab Bar â€” Vivid Interactive Light/Dark 3D Colors */}
            <nav className={`hidden md:flex items-center gap-1.5 bg-white/90 dark:bg-slate-900/85 backdrop-blur-md border ${studentAccentBorder} p-1.5 rounded-2xl shadow-sm overflow-x-auto`}>
              {[
                {
                  id: 'nagah_book',
                  label: 'Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ',
                  icon: Globe,
                  activeCls: 'bg-gradient-to-b from-emerald-500 to-teal-600 text-white border-emerald-600',
                  idleCls: 'bg-emerald-50/90 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-500/35 dark:border-b-emerald-500/55'
                },
                {
                  id: 'submit',
                  label: 'Ø§Ù„ÙˆØ§Ø¬Ø¨Ø§Øª',
                  icon: Sparkles,
                  activeCls: 'bg-gradient-to-b from-blue-500 to-blue-700 text-white border-blue-600',
                  idleCls: 'bg-blue-50/90 hover:bg-blue-100 dark:bg-blue-500/15 dark:hover:bg-blue-500/25 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-500/35 dark:border-b-blue-500/55'
                },
                {
                  id: 'recap_tasks',
                  label: 'Ø§Ù„Ù…Ø°Ø§ÙƒØ±Ø©',
                  icon: BookOpen,
                  activeCls: 'bg-gradient-to-b from-indigo-500 to-indigo-700 text-white border-indigo-600',
                  idleCls: 'bg-indigo-50/90 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 text-indigo-800 dark:text-indigo-200 border-indigo-200 dark:border-indigo-500/35 dark:border-b-indigo-500/55'
                },
                {
                  id: 'certificates',
                  label: `Ø§Ù„Ø´Ù‡Ø§Ø¯Ø§Øª${certificates.length > 0 ? ` (${certificates.length})` : ''}`,
                  icon: Award,
                  activeCls: 'bg-gradient-to-b from-teal-500 to-cyan-700 text-white border-teal-600',
                  idleCls: 'bg-teal-50/90 hover:bg-teal-100 dark:bg-teal-500/15 dark:hover:bg-teal-500/25 text-teal-800 dark:text-teal-200 border-teal-200 dark:border-teal-500/35 dark:border-b-teal-500/55'
                },
                {
                  id: 'history',
                  label: 'Ø§Ù„Ø¯Ø±Ø¬Ø§Øª',
                  icon: FileText,
                  activeCls: 'bg-gradient-to-b from-sky-500 to-blue-600 text-white border-sky-600',
                  idleCls: 'bg-sky-50/90 hover:bg-sky-100 dark:bg-sky-500/15 dark:hover:bg-sky-500/25 text-sky-800 dark:text-sky-200 border-sky-200 dark:border-sky-500/35 dark:border-b-sky-500/55'
                },
                {
                  id: 'badges',
                  label: 'Ø§Ù„Ø£ÙˆØ³Ù…Ø©',
                  icon: Trophy,
                  activeCls: 'bg-gradient-to-b from-violet-500 to-purple-700 text-white border-violet-600',
                  idleCls: 'bg-violet-50/90 hover:bg-violet-100 dark:bg-violet-500/15 dark:hover:bg-violet-500/25 text-violet-800 dark:text-violet-200 border-violet-200 dark:border-violet-500/35 dark:border-b-violet-500/55'
                },
                {
                  id: 'schedule',
                  label: 'Ø§Ù„Ù…ÙˆØ§Ø¹ÙŠØ¯',
                  icon: Calendar,
                  activeCls: 'bg-gradient-to-b from-cyan-600 to-sky-700 text-white border-cyan-700',
                  idleCls: 'bg-cyan-50/90 hover:bg-cyan-100 dark:bg-cyan-500/15 dark:hover:bg-cyan-500/25 text-cyan-800 dark:text-cyan-200 border-cyan-200 dark:border-cyan-500/35'
                },
                {
                  id: 'help',
                  label: 'Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø©',
                  icon: HelpCircle,
                  activeCls: 'bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950 border-amber-500',
                  idleCls: 'bg-amber-50/95 hover:bg-amber-100 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-500/35 dark:border-b-amber-500/55'
                }
              ].map((t) => {
                const Icon = t.icon;
                const isActive = activeTab === (t.id as any);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id as any)}
                    className={`no-3d portal-tab-3d flex-1 py-2 px-2.5 xl:px-3.5 rounded-xl font-black text-xs xl:text-[13px] border flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      isActive ? t.activeCls : t.idleCls
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Mobile Compact Secondary Switcher (Primary 5 tabs are in the ergonomic bottom bar) */}
            <div className="flex md:hidden items-center gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar">
              {[
                {
                  id: 'history',
                  label: 'Ø§Ù„Ø¯Ø±Ø¬Ø§Øª',
                  icon: FileText,
                  activeCls: 'bg-gradient-to-b from-sky-500 to-blue-600 text-white border-sky-600',
                  idleCls: 'bg-sky-50/90 dark:bg-sky-500/15 text-sky-800 dark:text-sky-200 border-sky-200 dark:border-sky-500/35'
                },
                {
                  id: 'badges',
                  label: 'Ø§Ù„Ø£ÙˆØ³Ù…Ø©',
                  icon: Trophy,
                  activeCls: 'bg-gradient-to-b from-violet-500 to-purple-700 text-white border-violet-600',
                  idleCls: 'bg-violet-50/90 dark:bg-violet-500/15 text-violet-800 dark:text-violet-200 border-violet-200 dark:border-violet-500/35'
                },
                {
                  id: 'help',
                  label: 'Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø©',
                  icon: HelpCircle,
                  activeCls: 'bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950 border-amber-500',
                  idleCls: 'bg-amber-50/95 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-500/35'
                }
              ].map((t) => {
                const Icon = t.icon;
                const isActive = activeTab === (t.id as any);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id as any)}
                    className={`no-3d portal-tab-3d px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 shrink-0 border cursor-pointer ${
                      isActive ? t.activeCls : t.idleCls
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB: Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ (Student Personal Profile & Wall) */}
            {activeTab === 'nagah_book' && student && (
              <PublicExcellenceWall
                mode="student"
                currentUser={{
                  role: 'student',
                  name: student.fullName || student.name || 'Ù…ØªØ¯Ø±Ø¨',
                  code: student.code,
                  photo: getResolvedTraineePhoto(student),
                  points: student.points ?? 0,
                  groupName: student.groupName || '',
                  subtitle: student.courseName || 'Ù…ØªØ¯Ø±Ø¨ Ø¨Ø§Ù„Ù…Ø±ÙƒØ²'
                }}
                onProfileUpdated={(patch) => {
                  if (patch.photoUrl !== undefined) {
                    setStudent((prev: any) => prev ? { ...prev, photoUrl: patch.photoUrl } : prev);
                  }
                }}
                onShowToast={showPortalToast}
                onBackHome={() => setActiveTab('submit')}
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
                      <h3 className="text-base font-black text-slate-900 dark:text-slate-100">Ù‚Ø³Ù… Ø§Ù„Ø§Ø³ØªÙØ³Ø§Ø±Ø§Øª ÙˆØ§Ù„Ø±Ø³Ø§Ø¦Ù„ ÙˆØ§Ù„Ø¯Ø¹Ù… Ø§Ù„ÙÙ†ÙŠ</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">Ø¥Ø±Ø³Ø§Ù„ ÙˆØ§Ø³ØªÙ„Ø§Ù… Ø§Ù„Ø±Ø³Ø§Ø¦Ù„ Ù…Ø¹ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© ÙˆØ§Ù„Ù…Ø¹Ù„Ù… ÙˆÙ…ØªØ§Ø¨Ø¹Ø© Ø§Ù„Ø±Ø¯ÙˆØ¯ Ø§Ù„ÙÙˆØ±ÙŠØ©</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsChatOpen(true)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-2xl flex items-center gap-2 shadow-lg transition-all cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>ÙØªØ­ Ø§Ù„Ø´Ø§Øª Ø§Ù„ÙÙˆØ±ÙŠ Ø§Ù„Ù…Ø¨Ø§Ø´Ø±</span>
                  </button>
                </div>

                {/* Send New Inquiry Form */}
                <div className="bg-white/70 dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 md:p-5 space-y-4 shadow-xs">
                  <h4 className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    <span>Ø¥Ø±Ø³Ø§Ù„ Ø§Ø³ØªÙØ³Ø§Ø± Ø¬Ø¯ÙŠØ¯ Ø¥Ù„Ù‰ Ø§Ù„Ù…Ø¹Ù„Ù… Ø£Ùˆ Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø±ÙƒØ²:</span>
                  </h4>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      id="student-inquiry-input-field"
                      placeholder="Ø§ÙƒØªØ¨ Ø§Ø³ØªÙØ³Ø§Ø±Ùƒ Ø£Ùˆ Ø³Ø¤Ø§Ù„Ùƒ Ù‡Ù†Ø§..."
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
                      Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ø§Ø³ØªÙØ³Ø§Ø±
                    </button>
                  </div>
                </div>

                {/* Previously Sent Messages & Inquiries List */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">Ø³Ø¬Ù„ Ø§Ù„Ø§Ø³ØªÙØ³Ø§Ø±Ø§Øª ÙˆØ§Ù„Ø±Ø³Ø§Ø¦Ù„ Ø§Ù„Ø³Ø§Ø¨Ù‚Ø© ({portalMessages.length}):</h4>
                  {portalMessages.length === 0 ? (
                    <div className="p-8 text-center bg-white/50 dark:bg-slate-950/40 rounded-2xl border border-slate-200/80 dark:border-slate-800/80">
                      <MessageSquare className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto mb-2" />
                      <p className="text-xs text-slate-600 dark:text-slate-400 font-bold">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø±Ø³Ø§Ø¦Ù„ Ø³Ø§Ø¨Ù‚Ø© Ø­ØªÙ‰ Ø§Ù„Ø¢Ù†.</p>
                      <p className="text-[11px] text-slate-500">Ø§ÙƒØªØ¨ Ø³Ø¤Ø§Ù„Ùƒ ÙÙŠ Ø§Ù„Ø­Ù‚Ù„ Ø£Ø¹Ù„Ø§Ù‡ ÙˆØ³ÙŠØ±Ø¯ Ø¹Ù„ÙŠÙƒ Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯ Ø§Ù„Ø°ÙƒÙŠ ÙˆØ§Ù„Ù…Ø¹Ù„Ù… ÙÙˆØ±Ø§Ù‹!</p>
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
                              <span className="font-bold text-amber-600 dark:text-amber-400">{msg.senderName || (isStudent ? student?.fullName : 'Ø§Ù„Ù…Ø¹Ù„Ù… / Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯ Ø§Ù„Ø°ÙƒÙŠ')}</span>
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
                        âš¡
                      </div>
                      <div>
                        <h3 className="font-black text-sm md:text-base">
                          ðŸŽ‰ Ø¥Ù†Ø¬Ø§Ø² Ø§Ø³ØªØ«Ù†Ø§Ø¦ÙŠ! Ø£Ù†Øª Ø§Ù„Ø·Ø§Ù„Ø¨ Ø§Ù„Ø£Ø³Ø±Ø¹ ÙÙŠ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© ØªØ³Ù„ÙŠÙ…Ø§Ù‹ Ù„Ù„ÙˆØ§Ø¬Ø¨!
                        </h3>
                        <p className="text-xs font-bold text-slate-900">
                          Ø­ØµÙ„Øª ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ø¹Ù„Ù‰ "ÙˆØ³Ø§Ù… Ø§Ù„Ø³Ø±Ø¹Ø© Ø§Ù„Ø¨Ø±Ù‚ÙŠØ©" + 25 Ù†Ù‚Ø·Ø© Ø¥Ø¶Ø§ÙÙŠØ© ÙÙˆÙ‚ Ø¯Ø±Ø¬Ø© Ø§Ù„ÙˆØ§Ø¬Ø¨!
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* LATEST GRADED HOMEWORK HERO CARD (Ø§Ù„Ù†ØªÙŠØ¬Ø© ÙˆØ§Ù„Ø¯Ø±Ø¬Ø© Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø© Ø¨Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ) */}
                {homeworks && homeworks.length > 0 && (
                  (() => {
                    const latestGraded = homeworks.find(h => (h.grade !== undefined && h.grade !== null) || h.status === 'reviewed' || h.status === 'graded') || homeworks[0];
                    if (!latestGraded) return null;
                    return (
                      <div className="bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-indigo-500/10 border-2 border-emerald-500/40 dark:border-emerald-500/30 rounded-3xl p-5 md:p-6 space-y-4 shadow-xl backdrop-blur-xl animate-fadeIn">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-emerald-500/20">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-black text-2xl shadow-lg shadow-emerald-500/20 shrink-0">
                              ðŸŽ¯
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="bg-emerald-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                                  ØªÙ… Ø§Ù„ØªØµØ­ÙŠØ­ ÙˆØ§Ù„Ø§Ø¹ØªÙ…Ø§Ø¯ Ø¨Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ âœ…
                                </span>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-bold">
                                  {new Date(latestGraded.submittedAt).toLocaleDateString('ar-EG')}
                                </span>
                              </div>
                              <h3 className="text-base font-black text-slate-900 dark:text-slate-100 mt-0.5">
                                {latestGraded.taskTitle || latestGraded.lessonName || 'ÙˆØ§Ø¬Ø¨ Ù…Ø¯Ø±Ø³ÙŠ Ù…ØµØ­Ø­ Ø¨Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ'}
                              </h3>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end flex-wrap">
                            <div className="text-center bg-white dark:bg-slate-900 px-4 py-2 rounded-2xl border border-emerald-500/30 shadow-xs">
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-bold">Ø§Ù„Ø¯Ø±Ø¬Ø© Ø§Ù„Ù…Ø­Ù‚Ù‚Ø©</span>
                              <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                                {latestGraded.grade} / {latestGraded.maxGrade || 100}
                              </span>
                            </div>
                            <div className="text-center bg-white dark:bg-slate-900 px-3.5 py-2 rounded-2xl border border-amber-500/30 shadow-xs">
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-bold">Ø§Ù„Ù†Ø³Ø¨Ø© ÙˆØ§Ù„ØªÙ‚Ø¯ÙŠØ±</span>
                              <span className="text-sm font-black text-amber-600 dark:text-amber-400">
                                {latestGraded.percentage || Math.round(((latestGraded.grade || 0) / (latestGraded.maxGrade || 100)) * 100)}% ({latestGraded.rating || 'Ù…Ù…ØªØ§Ø²'})
                              </span>
                            </div>
                            <div className="text-center bg-white dark:bg-slate-900 px-3 py-2 rounded-2xl border border-indigo-500/30 shadow-xs">
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-bold">Ù†Ù‚Ø§Ø· Ø§Ù„ØªÙ…ÙŠØ²</span>
                              <span className="text-sm font-black text-indigo-600 dark:text-indigo-400 font-mono">
                                +{latestGraded.pointsAwarded || 20} â­
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Report & Feedback */}
                        {latestGraded.generalFeedback && (
                          <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-emerald-500/20 text-xs text-slate-800 dark:text-slate-200 leading-relaxed space-y-1">
                            <div className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 text-[11px]">
                              <span>ðŸ’¬ ØªÙ‚Ø±ÙŠØ± ÙˆØªÙˆØ¬ÙŠÙ‡Ø§Øª Ø§Ù„Ù…Ø¹Ù„Ù… ÙˆØ§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ:</span>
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
                            <span>Ø¹Ø±Ø¶ ÙƒØ§ÙØ© ØªÙØ§ØµÙŠÙ„ Ø§Ù„Ø£Ø³Ø¦Ù„Ø© ÙˆØ§Ù„Ø£Ø®Ø·Ø§Ø¡ Ø§Ù„Ø³Ø§Ø¨Ù‚Ø© ({homeworks.length} ÙˆØ§Ø¬Ø¨Ø§Øª) ðŸ“‹</span>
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
                        Ø±ÙØ¹ Ø§Ù„ÙˆØ§Ø¬Ø¨ Ø£Ùˆ ØªØµÙˆÙŠØ±Ù‡ Ù„Ù„ØªØµØ­ÙŠØ­ Ø§Ù„Ø°ÙƒÙŠ Ø¨Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ
                      </h3>
                    </div>
                    <span className="text-[11px] bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold px-2.5 py-1 rounded-xl border border-emerald-500/30">
                      ØªØµØ­ÙŠØ­ ÙˆØ¥ØµØ¯Ø§Ø± ØªÙ‚Ø±ÙŠØ± ÙÙˆØ±ÙŠ
                    </span>
                  </div>

                  <form onSubmit={handleSubmitHomework} className="space-y-5">
                    {/* Task Title Selection */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                        Ø§Ø®ØªØ± Ø¹Ù†ÙˆØ§Ù† Ø£Ùˆ Ù…ÙˆØ¶ÙˆØ¹ Ø§Ù„ÙˆØ§Ø¬Ø¨ Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø© ØªØ³Ù„ÙŠÙ…Ù‡:
                      </label>

                      {(groupTasks || []).length > 0 && (
                        <div className="space-y-3 mb-3">
                          {(groupTasks || []).some((t: any) => t.isCupCompetition) && (
                            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 dark:from-amber-950/40 dark:via-slate-900 dark:to-orange-950/30 border border-amber-300 dark:border-amber-600/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 text-amber-900 dark:text-amber-300 text-xs font-black">
                                  <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                  <span>Ø¨Ø·ÙˆÙ„Ø© ÙƒØ£Ø³ Ø§Ù„Ù†Ø¬Ø§Ø­ Ø§Ù„Ø¬Ø§Ø±ÙŠØ© Ø¨ÙŠÙ† Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø§Øª</span>
                                </div>
                                <p className="text-[11px] text-slate-700 dark:text-slate-300">
                                  Ù…Ù†Ø§ÙØ³Ø© Ù…ÙØªÙˆØ­Ø© Ù„Ø±ÙØ¹ ØªØ±ØªÙŠØ¨ Ù…Ø¬Ù…ÙˆØ¹ØªÙƒ! Ø£ÙƒÙ…Ù„ Ø§Ù„ØªØ­Ø¯ÙŠ Ù‚Ø¨Ù„ Ø§Ù†ØªÙ‡Ø§Ø¡ Ø§Ù„Ù…Ù‡Ù„Ø© Ø§Ù„Ù…Ø­Ø¯Ø¯Ø© ÙˆØ§Ø­ØµØ¯ Ù†Ù‚Ø§Ø·Ø§Ù‹ Ù…Ø¶Ø§Ø¹ÙØ© Ù„Ù„Ù…Ø±ÙƒØ² Ø§Ù„Ø£ÙˆÙ„.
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
                                    <span>Ø§Ø¨Ø¯Ø£ Ø¬ÙˆÙ„Ø© Ø§Ù„ÙƒØ£Ø³ Ø§Ù„Ø¢Ù†</span>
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
                                        {t.isCupCompetition ? 'ðŸ† ÙƒØ£Ø³ Ø§Ù„Ù†Ø¬Ø§Ø­' : 'âš¡ ØªØ­Ø¯ÙŠ'}
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block tabular-nums">
                                    Ø§Ù„Ø¯Ø±Ø¬Ø©: {t.maxPoints} Â· Ø§Ù„ØªØ³Ù„ÙŠÙ… Ø­ØªÙ‰ {t.dueDate ? new Date(t.dueDate).toLocaleDateString('ar-EG') : 'Ø§Ù„Ù…ÙˆØ¹Ø¯ Ø§Ù„Ù…Ø­Ø¯Ø¯'}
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
                                      <span>Ø¨Ø¯Ø¡ Ø§Ù„ØªØ­Ø¯ÙŠ Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠ</span>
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
                                      {isSelected ? 'âœ“ Ù…Ø­Ø¯Ø¯ Ù„Ù„Ø±ÙØ¹' : 'ØªØ­Ø¯ÙŠØ¯ Ù„Ø±ÙØ¹ Ø§Ù„Ø­Ù„'}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                          </div>
                        </div>
                      )}

                      {/* Printable Standardized Paper Exams & A4 Revision Booklets (Strictly Grade-Matched) */}
                      {(() => {
                        const bookletProfile = detectBookletPackForStudent(student || { code: studentCodeInput });
                        return (
                          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2.5 mb-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div>
                                <h4 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                                  <Printer className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                                  <span>Ù†Ù…Ø§Ø°Ø¬ Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†Ø§Øª ÙˆÙ…Ø°ÙƒØ±Ø© Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø© Ø§Ù„Ø®Ø§ØµØ© Ø¨Ùƒ ({bookletProfile.gradeLabelAr})</span>
                                </h4>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {bookletProfile.bookletMetaAr} â€” Ù…Ø®ØµØµØ© Ù„ØµÙÙƒ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ ÙÙ‚Ø·.
                                </p>
                              </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const html = buildGradeMatchedPaperExamHtml({
                                    packId: bookletProfile.packId,
                                    model: 'model1',
                                    studentName: student?.fullName,
                                    includeAnswerKey: false,
                                    authorName: trainer?.name || 'Ø¯. Ù…Ø­Ù…Ø¯ Ø±Ù…Ø¶Ø§Ù† Ø¨Ø®ÙŠØª'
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
                                    authorName: trainer?.name || 'Ø¯. Ù…Ø­Ù…Ø¯ Ø±Ù…Ø¶Ø§Ù† Ø¨Ø®ÙŠØª'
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
                                      authorName: trainer?.name || 'Ø¯. Ù…Ø­Ù…Ø¯ Ø±Ù…Ø¶Ø§Ù† Ø¨Ø®ÙŠØª'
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
                                  setSelectedTaskTitle(`Ø­Ù„ Ù†Ù…ÙˆØ°Ø¬ Ø§Ù…ØªØ­Ø§Ù† ÙˆØ±Ù‚ÙŠ â€” ${bookletProfile.gradeLabelAr}`);
                                  setCustomTaskTitle(`Ø­Ù„ Ù†Ù…ÙˆØ°Ø¬ Ø§Ù…ØªØ­Ø§Ù† ÙˆØ±Ù‚ÙŠ â€” ${bookletProfile.gradeLabelAr}`);
                                  showPortalToast('ØªÙ… ØªØ­Ø¯ÙŠØ¯ Ø¹Ù†ÙˆØ§Ù† Ù†Ù…ÙˆØ°Ø¬ Ø§Ù„Ø§Ù…ØªØ­Ø§Ù† Ø§Ù„ÙˆØ±Ù‚ÙŠ â€” Ù‚Ù… Ø¨Ø±ÙØ¹ ØµÙˆØ±Ø© Ø­Ù„Ùƒ Ø¨Ø§Ù„Ø£Ø³ÙÙ„', 'info');
                                }}
                                className="px-3 py-2 bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/50 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer text-center"
                              >
                                <Camera className="w-3.5 h-3.5 shrink-0" />
                                <span>Ø±ÙØ¹ ØµÙˆØ±Ø© Ø­Ù„ Ø§Ù„Ù†Ù…ÙˆØ°Ø¬ Ù„Ù„ØªØµØ­ÙŠØ­</span>
                              </button>
                            </div>
                          </div>
                        );
                      })()}

                      <div className="relative">
                        <input
                          type="text"
                          value={customTaskTitle}
                          onChange={(e) => setCustomTaskTitle(e.target.value)}
                          placeholder="Ø£Ùˆ Ø§ÙƒØªØ¨ Ø¹Ù†ÙˆØ§Ù† ÙˆØ§Ø¬Ø¨ Ù…Ø®ØµØµ Ø¢Ø®Ø±..."
                          className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 shadow-xs"
                        />
                      </div>

                      {/* Lesson Selection for Summary & Homework Context */}
                      <div className="pt-2 space-y-2">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-1 border-b border-slate-100 dark:border-slate-800">
                          <div>
                            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                              Ø§Ù„Ø¯Ø±Ø³ Ø§Ù„Ù…Ø±ØªØ¨Ø· Ø¨Ø§Ù„ØªÙƒÙ„ÙŠÙ ({studentCurriculum.gradeNameAr} - {studentCurriculum.subjectNameAr}):
                            </label>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                              ØªÙ… Ø¶Ø¨Ø· Ø§Ù„Ù…Ù†Ù‡Ø¬ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ ÙˆÙÙ‚Ø§Ù‹ Ù„ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ ({student?.code || studentCodeInput || 'A001'}) ÙˆÙ…Ù†Ù‡Ø¬ ÙˆØ²Ø§Ø±Ø© Ø§Ù„ØªØ±Ø¨ÙŠØ© ÙˆØ§Ù„ØªØ¹Ù„ÙŠÙ…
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
                              Ø§Ù„ÙƒÙ„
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
                              Ø§Ù„ØªØ±Ù… 1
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
                              Ø§Ù„ØªØ±Ù… 2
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
                                  {studentCurriculum.officialBookTitle || 'ÙƒØªØ§Ø¨ Ø§Ù„ÙˆØ²Ø§Ø±Ø© Ø§Ù„Ø±Ø³Ù…ÙŠ Ø§Ù„Ù…Ø¹ØªÙ…Ø¯ PDF'}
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
                                <span>ØªØµÙØ­ Ø§Ù„ÙƒØªØ§Ø¨</span>
                              </a>
                              <a
                                href={studentCurriculum.officialBookUrl}
                                download="Programming-and-AI-Part1-2nd-Year-Baccalaureate.pdf"
                                className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700 text-[10px] font-bold flex items-center gap-1 shadow-xs"
                              >
                                <Download className="w-3 h-3" />
                                <span>ØªØ­Ù…ÙŠÙ„ PDF</span>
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
                                  <span className="font-mono shrink-0">T{ls.term} â€¢ L{ls.lessonNumber}{ls.pages ? ` (${ls.pages})` : ''}</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        <input
                          type="text"
                          value={selectedLessonName}
                          onChange={(e) => setSelectedLessonName(e.target.value)}
                          placeholder="Ø£Ùˆ Ø§ÙƒØªØ¨ Ø¹Ù†ÙˆØ§Ù† Ø§Ù„Ø¯Ø±Ø³ Ø£Ùˆ Ø§Ù„Ù…Ø´Ø±ÙˆØ¹ ÙŠØ¯ÙˆÙŠØ§Ù‹..."
                          className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                        />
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
                              ØªØ³Ø¬ÙŠÙ„ Ù…Ù„Ø®Øµ ÙÙˆÙŠØ³ Ù„Ù„Ù…Ø­Ø§Ø¶Ø±Ø© Ø£Ùˆ Ø§Ù„ØªÙƒÙ„ÙŠÙ ðŸŽ™ï¸
                            </h4>
                            <span className="text-[9px] bg-indigo-600 text-white font-black px-2 py-0.5 rounded-full">
                              ØªÙ‚ÙŠÙŠÙ… ÙÙ‡Ù… Ø§Ù„Ø¯Ø±Ø³
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                            Ø³Ø¬Ù„ ÙÙˆÙŠØ³ Ø¨ØµÙˆØªÙƒ ÙŠÙ„Ø®Øµ Ø¹Ù†Ø§ØµØ± Ø§Ù„Ø¯Ø±Ø³ (Ù…Ø«Ù„ Ù…ÙƒÙˆÙ†Ø§Øª Ø§Ù„ÙƒÙ…Ø¨ÙŠÙˆØªØ±)ØŒ ÙˆØ³ÙŠÙ‚ÙˆÙ… Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ Ø¨ÙØ­Øµ ØªÙ†Ø§Ø³Ù‚ Ø§Ù„Ù…ÙØ§Ù‡ÙŠÙ… ÙˆØ§Ø³ØªÙŠØ¹Ø§Ø¨Ùƒ Ù„Ù„Ø¯Ø±Ø³ Ø¯ÙˆÙ† Ù…Ø­Ø§Ø³Ø¨ØªÙƒ Ø¹Ù„Ù‰ Ø§Ù„Ø£Ø®Ø·Ø§Ø¡ Ø§Ù„Ù„ØºÙˆÙŠØ©!
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsVoiceSummaryModalOpen(true)}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:brightness-110 text-white font-black text-xs shadow-md shadow-indigo-600/20 active:scale-95 transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <Mic className="w-4 h-4" />
                        <span>ÙØªØ­ Ù…Ø³Ø¬Ù„ Ø§Ù„ÙÙˆÙŠØ³ ÙˆØ§Ù„ØªÙ‚ÙŠÙŠÙ… ðŸŽ™ï¸</span>
                      </button>
                    </div>

                    {/* Media Upload Options: Multi-Page Photo / File / Video / Audio */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                          Ø£ÙˆØ±Ø§Ù‚ Ø§Ù„ÙˆØ§Ø¬Ø¨ (ÙŠÙ…ÙƒÙ†Ùƒ ØªØµÙˆÙŠØ± ÙˆØ±ÙØ¹ Ø£ÙƒØ«Ø± Ù…Ù† ØµÙØ­Ø©/ÙˆØ±Ù‚Ø© ðŸ“„):
                        </label>
                        {selectedPages.length > 0 && (
                          <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-lg border border-indigo-200 dark:border-indigo-800">
                            Ø¹Ø¯Ø¯ Ø§Ù„ØµÙØ­Ø§Øª Ø§Ù„Ù…Ø¬Ù‡Ø²Ø©: {selectedPages.length}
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
                            <p className="text-xs font-bold text-indigo-800 dark:text-indigo-200">ðŸ“¸ ØªØµÙˆÙŠØ± ØµÙØ­Ø© Ø¨Ø§Ù„ÙƒØ§Ù…ÙŠØ±Ø§</p>
                            <p className="text-[10px] text-slate-600 dark:text-slate-300">Ø§Ù„ØªÙ‚Ø· ØµÙØ­Ø© ØªÙ„Ùˆ Ø§Ù„Ø£Ø®Ø±Ù‰ Ù„Ù„ÙˆØ§Ø¬Ø¨</p>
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
                            <p className="text-xs font-bold text-blue-800 dark:text-blue-200">ðŸŽ™ï¸ ØªØ³Ø¬ÙŠÙ„ ÙÙˆÙŠØ³ Ù…Ù„Ø®Øµ</p>
                            <p className="text-[10px] text-slate-600 dark:text-slate-300">ØªØ³Ø¬ÙŠÙ„ ÙˆØªØµØ­ÙŠØ­ ØµÙˆØªÙŠ ÙÙˆØ±ÙŠ</p>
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
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">ðŸ“ Ø§Ø®ØªÙŠØ§Ø± ØµÙˆØ± / ØµÙØ­Ø§Øª Ù…ØªØ¹Ø¯Ø¯Ø©</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">Ø­Ø¯Ø¯ ÙˆØ±Ù‚Ø© ÙˆØ§Ø­Ø¯Ø© Ø£Ùˆ Ø£ÙƒØ«Ø± Ù…Ø¹Ø§Ù‹</p>
                          </div>
                        </label>
                      </div>
                    </div>

                    {/* Camera Modal overlay if active */}
                    {isCameraActive && (
                      <div className="p-4 rounded-3xl bg-white dark:bg-slate-950 border border-indigo-500/40 space-y-3 shadow-lg">
                        <div className="flex items-center justify-between text-xs font-bold text-indigo-600 dark:text-indigo-300">
                          <span>ÙˆØ¬Ù‡ Ø§Ù„ÙƒØ§Ù…ÙŠØ±Ø§ Ù†Ø­Ùˆ ØµÙØ­Ø© Ø§Ù„ÙˆØ§Ø¬Ø¨ (Ø§Ù„ØµÙØ­Ø© {selectedPages.length + 1})</span>
                          <button type="button" onClick={stopCamera} className="text-rose-500 dark:text-rose-400 hover:underline">
                            Ø¥Ù„ØºØ§Ø¡ Ø§Ù„ÙƒØ§Ù…ÙŠØ±Ø§
                          </button>
                        </div>
                        <video ref={videoRef} autoPlay playsInline className="w-full max-h-64 object-cover rounded-2xl border border-slate-200 dark:border-slate-800" />
                        <canvas ref={canvasRef} className="hidden" />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={capturePhoto}
                            className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <Camera className="w-4 h-4" />
                            <span>Ø§Ù„ØªÙ‚Ø§Ø· Ù‡Ø°Ù‡ Ø§Ù„ØµÙØ­Ø© ÙˆØ¥Ø¶Ø§ÙØªÙ‡Ø§</span>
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
                            <span>Ø§Ù„ØµÙØ­Ø§Øª Ø§Ù„Ù…Ø¬Ù‡Ø²Ø© Ù„Ù„Ø±ÙØ¹ ({selectedPages.length} ØµÙØ­Ø©):</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPages([]);
                              setSelectedImageBase64(null);
                            }}
                            className="text-[11px] text-rose-500 hover:underline font-bold cursor-pointer"
                          >
                            Ø­Ø°Ù Ø§Ù„ÙƒÙ„
                          </button>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                          {selectedPages.map((page, index) => (
                            <div key={page.id} className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 aspect-[3/4] flex flex-col">
                              <img
                                src={page.base64}
                                alt={`ØµÙØ­Ø© ${index + 1}`}
                                className="w-full h-full object-cover cursor-pointer group-hover:scale-105 transition-transform"
                                onClick={() => setPreviewZoomImage(page.base64)}
                              />
                              <div className="absolute top-1 right-1 bg-slate-900/80 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md backdrop-blur-sm">
                                Øµ {index + 1}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemovePage(page.id)}
                                className="absolute top-1 left-1 bg-rose-600/90 text-white p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-700 cursor-pointer"
                                title="Ø­Ø°Ù Ù‡Ø°Ù‡ Ø§Ù„ØµÙØ­Ø©"
                              >
                                <X className="w-3 h-3" />
                              </button>
                              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent p-1 text-[9px] text-white text-center truncate">
                                {page.name || `ØµÙØ­Ø© ${index + 1}`}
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
                            <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">+ ØªØµÙˆÙŠØ± ÙˆØ±Ù‚Ø© Ø¥Ø¶Ø§ÙÙŠØ©</span>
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
                            alt="Ù…Ø¹Ø§ÙŠÙ†Ø© Ø§Ù„ÙˆØ§Ø¬Ø¨"
                            className="w-14 h-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shadow-xs cursor-pointer"
                            onClick={() => setPreviewZoomImage(selectedImageBase64)}
                          />
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-slate-200">
                              {selectedVideoName ? `ÙÙŠØ¯ÙŠÙˆ: ${selectedVideoName}` : 'ØªÙ… ØªØ¬Ù‡ÙŠØ² Ù…Ù„Ù Ø§Ù„ÙˆØ§Ø¬Ø¨'}
                            </p>
                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Ø¬Ø§Ù‡Ø² Ù„Ù„ØªØµØ­ÙŠØ­ Ø§Ù„ÙÙˆØ±ÙŠ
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
                          Ø­Ø°Ù Ø§Ù„Ù…Ù„Ù
                        </button>
                      </div>
                    )}

                    {/* Student Notes / Text Explanation */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Ù…Ù„Ø§Ø­Ø¸Ø§Øª ÙˆØ´Ø±Ø­ Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© (Ø§Ø®ØªÙŠØ§Ø±ÙŠ):
                      </label>
                      <textarea
                        rows={3}
                        value={studentNotes}
                        onChange={(e) => setStudentNotes(e.target.value)}
                        placeholder="Ø§ÙƒØªØ¨ Ù‡Ù†Ø§ Ø£ÙŠ ØªÙˆØ¶ÙŠØ­ Ù„Ù„Ù…Ø¯Ø±Ø¨ Ø£Ùˆ Ø´Ø±Ø­ Ù„Ù„ÙƒÙˆØ¯ ÙˆØ§Ù„Ø®Ø·ÙˆØ§Øª..."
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
                            ? `Ø§Ù„Ø­ØµØ© Ø§Ù„ÙŠÙˆÙ…ÙŠØ© Ø§Ù„Ù…ØªØ¨Ù‚ÙŠØ©: ${hwQuota.remainingToday} Ù…Ù† ${hwQuota.maxPerDay} ÙˆØ§Ø¬Ø¨Ø§Øª`
                            : `ÙˆØµÙ„Øª Ù„Ù„Ø­Ø¯ Ø§Ù„ÙŠÙˆÙ…ÙŠ (${hwQuota.maxPerDay}/${hwQuota.maxPerDay}) â€” ÙŠÙ…ÙƒÙ†Ùƒ Ù…ÙˆØ§ØµÙ„Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ Ù…Ø¬Ø§Ù†Ø§Ù‹ ÙÙŠ Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø©`}
                        </span>
                        <span className="shrink-0 opacity-80">Ø­Ø¯ {hwQuota.maxPages} ØµÙØ­Ø§Øª</span>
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
                          <span>Ø¬Ø§Ø±ÙŠ ØªØµØ­ÙŠØ­ Ø§Ù„ÙˆØ§Ø¬Ø¨ ÙˆØªØ­Ù„ÙŠÙ„ Ø§Ù„ØµÙØ­Ø§Øª Ø¨ÙˆØ§Ø³Ø·Ø© Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ...</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-5 h-5 text-white fill-white" />
                          <span>Ø¥Ø±Ø³Ø§Ù„ ÙˆØªØµØ­ÙŠØ­ Ø§Ù„ÙˆØ§Ø¬Ø¨ ({selectedPages.length || (selectedImageBase64 ? 1 : 0)} ØµÙØ­Ø©) Ø¨Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ Ø§Ù„Ø¢Ù†</span>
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
                          ØªÙ‚Ø±ÙŠØ± ØªØµØ­ÙŠØ­ ÙˆØªØµÙ†ÙŠÙ Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ Ø§Ù„ÙÙˆØ±ÙŠ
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
                          Ø§Ù„ØµÙØ­Ø§Øª Ø§Ù„ØªÙŠ ØªÙ… ÙØ­ØµÙ‡Ø§ ({lastSubmissionResult.pagesUrls.length} ØµÙØ­Ø©):
                        </span>
                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                          {lastSubmissionResult.pagesUrls.map((pUrl, idx) => (
                            <img
                              key={idx}
                              src={pUrl}
                              alt={`ØµÙØ­Ø© ${idx + 1}`}
                              className="w-16 h-20 object-cover rounded-xl border border-slate-200 dark:border-slate-700 shrink-0 cursor-pointer hover:scale-105 transition-transform"
                              onClick={() => setPreviewZoomImage(pUrl)}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-center space-y-1 shadow-xs">
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold block">Ø§Ù„Ø¯Ø±Ø¬Ø© ÙˆØ§Ù„ØªÙ‚ÙŠÙŠÙ…</span>
                        <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                          {lastSubmissionResult.grade} / {lastSubmissionResult.maxGrade}
                        </div>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                          Ø§Ù„Ù†Ø³Ø¨Ø©: {lastSubmissionResult.percentage}% ({lastSubmissionResult.rating})
                        </span>
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-center space-y-1 shadow-xs">
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold block">Ø§Ù„Ù†Ù‚Ø§Ø· Ø§Ù„Ù…Ø¶Ø§ÙØ© Ù„Ø±ØµÙŠØ¯Ùƒ</span>
                        <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
                          +{lastSubmissionResult.pointsAwarded} Ù†Ù‚Ø·Ø©
                        </div>
                        {lastSubmissionResult.isSpeedWinner && (
                          <span className="text-[10px] text-indigo-600 dark:text-indigo-300 font-bold block">
                            âš¡ Ø´Ø§Ù…Ù„Ø© +25 Ù…ÙƒØ§ÙØ£Ø© Ø§Ù„Ø³Ø±Ø¹Ø© Ø§Ù„Ø¨Ø±Ù‚ÙŠØ©
                          </span>
                        )}
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-center space-y-1 shadow-xs">
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold block">Ø­Ø§Ù„Ø© Ø§Ù„ØªØ³Ù„ÙŠÙ…</span>
                        <div className="text-lg font-black text-indigo-600 dark:text-indigo-300 pt-1">
                          Ù…Ø³Ø¬Ù„ Ù„Ø¯Ù‰ Ø§Ù„Ù…Ø¯Ø±Ø¨
                        </div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                          Ø§Ù„Ù‚Ù†Ø§Ø©: Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ø·Ø§Ù„Ø¨ Ø§Ù„Ù…Ù†Ø²Ù„ÙŠØ©
                        </span>
                      </div>
                    </div>

                    {/* Lesson Summary Conceptual Evaluation Section if available */}
                    {lastSubmissionResult.lessonSummaryEvaluation && (
                      <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/30 space-y-3 shadow-xs">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-black text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                            <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                            <span>ØªÙ‚ÙŠÙŠÙ… ØªÙ„Ø®ÙŠØµ ÙˆØ§Ø³ØªÙŠØ¹Ø§Ø¨ Ø¹Ù†Ø§ØµØ± Ø§Ù„Ø¯Ø±Ø³ ({lastSubmissionResult.lessonSummaryEvaluation.lessonName}):</span>
                          </h4>
                          <span className="text-[10px] bg-indigo-600 text-white font-bold px-2 py-0.5 rounded-full">
                            ÙÙ‡Ù… Ø§Ù„Ù…ÙØ§Ù‡ÙŠÙ… {lastSubmissionResult.lessonSummaryEvaluation.conceptUnderstandingScore}/100
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                          {lastSubmissionResult.lessonSummaryEvaluation.coveredKeyPoints && lastSubmissionResult.lessonSummaryEvaluation.coveredKeyPoints.length > 0 && (
                            <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-emerald-500/20 space-y-1">
                              <span className="font-bold text-emerald-600 dark:text-emerald-400 block text-[11px]">âœ“ Ø¹Ù†Ø§ØµØ± ÙˆÙ…ÙØ§Ù‡ÙŠÙ… Ø£Ø­Ø³Ù†Øª Ø¨Ø°ÙƒØ±Ù‡Ø§:</span>
                              <ul className="list-disc list-inside text-slate-700 dark:text-slate-300 text-[11px] space-y-0.5">
                                {lastSubmissionResult.lessonSummaryEvaluation.coveredKeyPoints.map((pt, i) => (
                                  <li key={i}>{pt}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {lastSubmissionResult.lessonSummaryEvaluation.missingOrWeakPoints && lastSubmissionResult.lessonSummaryEvaluation.missingOrWeakPoints.length > 0 && (
                            <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-indigo-500/20 space-y-1">
                              <span className="font-bold text-indigo-600 dark:text-indigo-400 block text-[11px]">ðŸ’¡ Ø¹Ù†Ø§ØµØ± Ù‡Ø§Ù…Ø© ØªØ°ÙƒØ±Ù‡Ø§ Ø§Ù„Ù…Ø±Ø© Ø§Ù„Ù‚Ø§Ø¯Ù…Ø©:</span>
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
                              {lastSubmissionResult.badgeAwarded?.icon || 'ðŸ†'}
                            </div>
                            <div>
                              <h4 className="text-xs font-black text-amber-700 dark:text-amber-300">
                                {lastSubmissionResult.badgeAwarded?.title || 'ÙˆØ³Ø§Ù… Ø§Ù„ØªÙÙˆÙ‚ ÙˆØ§Ù„Ø­Ù„ Ø§Ù„ÙÙˆØ±ÙŠ'}
                              </h4>
                              <p className="text-[11px] text-amber-800/80 dark:text-amber-200/80">
                                ØªÙ… Ù…Ù†Ø­Ùƒ Ù‡Ø°Ø§ Ø§Ù„ÙˆØ³Ø§Ù… ÙˆØ¥Ø¶Ø§ÙØªÙ‡ Ø¥Ù„Ù‰ Ù…Ù„ÙÙƒ Ø§Ù„Ø£ÙƒØ§Ø¯ÙŠÙ…ÙŠ ØªÙ‚Ø¯ÙŠØ±Ù‹Ø§ Ù„Ø³Ø±Ø¹Ø© ÙˆØ¯Ù‚Ø© Ø­Ù„ Ø§Ù„ÙˆØ§Ø¬Ø¨!
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-black text-amber-700 dark:text-amber-300 bg-amber-500/20 px-3 py-1 rounded-full border border-amber-400/30 shrink-0">
                            +{lastSubmissionResult.badgeAwarded?.points || 25} Ù†Ù‚Ø·Ø©
                          </span>
                        </div>
                      )}

                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5 shadow-xs">
                        <h4 className="text-xs font-bold text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
                          <Star className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                          <span>Ø§Ù„ØªÙ‚Ø±ÙŠØ± Ø§Ù„ØªØ­Ù„ÙŠÙ„ÙŠ Ø§Ù„Ø´Ø§Ù…Ù„ Ù„Ù„Ù…Ø¯Ø±Ø¨ ÙˆÙ„Ù„Ø·Ø§Ù„Ø¨:</span>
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
                            <span>Ù†Ù‚Ø§Ø· Ø§Ù„Ù‚ÙˆØ© ÙˆØ§Ù„Ø¥ØªÙ‚Ø§Ù† Ø§Ù„Ù…Ù„Ø­ÙˆØ¸Ø©:</span>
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
                            <span>ðŸ’¡ Ø´Ø±Ø­ ÙˆØªÙˆØ¶ÙŠØ­ Ø§Ù„Ù†Ù‚Ø§Ø· ÙˆØ§Ù„Ù…ÙØ§Ù‡ÙŠÙ… Ø§Ù„ØµØ¹Ø¨Ø© ÙÙŠ Ù‡Ø°Ø§ Ø§Ù„ÙˆØ§Ø¬Ø¨:</span>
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
                            <span>Ù†Ù‚Ø§Ø· Ù„Ù„ØªØ­Ø³ÙŠÙ† Ø§Ù„Ù…Ø±Ø§Øª Ø§Ù„Ù‚Ø§Ø¯Ù…Ø©:</span>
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
                              <span>ÙØ­Øµ ÙˆØªØµØ­ÙŠØ­ ØªÙØµÙŠÙ„ÙŠ Ù„Ø£Ø³Ø¦Ù„Ø© ÙˆÙ…ÙØ§Ù‡ÙŠÙ… Ø§Ù„ÙˆØ§Ø¬Ø¨:</span>
                            </span>
                            <span className="text-[10px] font-bold text-slate-500 bg-slate-200/60 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                              {lastSubmissionResult.mistakes.filter(m => m.isCorrect).length} ØµØ­ / {lastSubmissionResult.mistakes.length} Ø£Ø³Ø¦Ù„Ø©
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
                                      {m.isCorrect ? 'âœ“' : 'âœ—'}
                                    </span>
                                    <span className="text-slate-900 dark:text-slate-100">{m.questionSummary}</span>
                                  </span>
                                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                                    m.isCorrect
                                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                                  }`}>
                                    {m.isCorrect ? 'ØµØ­ÙŠØ­ ÙˆÙ…ØªÙ‚Ù†' : 'ÙŠØ­ØªØ§Ø¬ Ù…Ø±Ø§Ø¬Ø¹Ø©'}
                                  </span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] pt-1">
                                  <div className="bg-white/80 dark:bg-slate-900 p-2 rounded-lg border border-slate-200/80 dark:border-slate-800">
                                    <span className="text-slate-500 dark:text-slate-400 block font-bold text-[10px]">Ø¥Ø¬Ø§Ø¨Ø©/ØªØ¹Ø¨ÙŠØ± Ø§Ù„Ø·Ø§Ù„Ø¨:</span>
                                    <p className="text-slate-800 dark:text-slate-200 mt-0.5">{m.studentAnswer}</p>
                                  </div>
                                  <div className="bg-white/80 dark:bg-slate-900 p-2 rounded-lg border border-slate-200/80 dark:border-slate-800">
                                    <span className="text-amber-600 dark:text-amber-400 block font-bold text-[10px]">Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„Ù†Ù…ÙˆØ°Ø¬ÙŠØ© Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø©:</span>
                                    <p className="text-slate-800 dark:text-slate-200 mt-0.5">{m.correctAnswer}</p>
                                  </div>
                                </div>
                                {m.explanation && (
                                  <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-amber-500/10 p-2 rounded-lg border border-amber-500/20 font-sans">
                                    ðŸ’¡ <strong className="text-amber-700 dark:text-amber-300">ØªÙˆØ¬ÙŠÙ‡ Ø§Ù„Ù…Ø¹Ù„Ù…:</strong> {m.explanation}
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
                          <span>ØªÙ… Ø¥Ø±Ø³Ø§Ù„ Ø¥Ø´Ø¹Ø§Ø± ÙÙˆØ±ÙŠ Ù„Ù„Ù…Ø¯Ø±Ø¨ Ø¨Ø§Ø³Ù…Ùƒ ({lastSubmissionResult.traineeName}) ÙˆÙƒÙˆØ¯Ùƒ ÙˆØ§Ù„Ø¯Ø±Ø¬Ø© ÙˆØ§Ù„ØªÙ‚Ø±ÙŠØ± Ø¨Ù†Ø¬Ø§Ø­!</span>
                        </span>
                        <span className="bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-full text-[10px]">
                          Ø¥Ø´Ø¹Ø§Ø± ÙÙˆØ±ÙŠ ðŸ””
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
                          Ø³Ø¬Ù„ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠØ© ÙˆØ£ÙˆØ±Ø§Ù‚ Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„Ù…ØµØ­Ø­Ø©
                        </h4>
                        <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">
                          ÙˆØ±Ù‚Ø© Ø¥Ø¬Ø§Ø¨ØªÙƒ Ø§Ù„ÙƒØ§Ù…Ù„Ø© Ù…Ø¹ Ø§Ù„Ù†Ù…ÙˆØ°Ø¬ Ø§Ù„Ø±Ø³Ù…ÙŠ ÙˆØªØµØ­ÙŠØ­ Ø§Ù„ÙƒÙ„Ù…Ø§Øª Ø§Ù„Ù…ÙØªØ§Ø­ÙŠØ© (Answer Keys)
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200 text-xs font-bold font-mono self-start sm:self-auto">
                      {exams.length} Ø§Ø®ØªØ¨Ø§Ø±
                    </span>
                  </div>

                  {exams.length === 0 ? (
                    <div className="p-4 text-center bg-white/60 dark:bg-slate-900/60 rounded-xl border border-dashed border-purple-200 dark:border-purple-800">
                      <p className="text-xs text-slate-500 font-bold">Ù„Ù… ØªØ®Ø¶ Ø£ÙŠ Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠØ© Ù…Ø³Ø¬Ù„Ø© Ø¨Ø¹Ø¯.</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Ø¹Ù†Ø¯ Ø­Ù„ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠ ÙÙŠ Ø§Ù„Ù…Ø¹Ù…Ù„ Ø£Ùˆ Ø¹Ø¨Ø± Ø§Ù„Ø±Ø§Ø¨Ø· Ø§Ù„Ù…Ø¨Ø§Ø´Ø± Ø³ØªØ¬Ø¯ Ù†ØªÙŠØ¬ØªÙ‡ ÙˆØ¥Ø¬Ø§Ø¨Ø§ØªÙƒ Ù‡Ù†Ø§ ÙÙˆØ±Ø§Ù‹.</p>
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
                                  {ex.courseName} â€¢ {ex.submittedAt || ex.examDate ? new Date(ex.submittedAt || ex.examDate).toLocaleDateString('ar-EG') : 'Ø­Ø¯ÙŠØ«Ø§Ù‹'}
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
                                  <span>ØªÙ‚ÙŠÙŠÙ… Ø§Ù„Ù…Ø¯Ø±Ø¨ ÙˆØªÙˆØ¬ÙŠÙ‡Ù‡ Ù„Ùƒ:</span>
                                  {Number(ex.bonusMarks) > 0 && (
                                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-200/70 dark:bg-amber-800/60">
                                      +{ex.bonusMarks} Ø¨ÙˆÙ†Øµ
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
                                Ø§Ù„ØªÙ‚Ø¯ÙŠØ±: <span className="text-amber-600 dark:text-amber-400 font-black">{ex.rating || 'Ù†Ø§Ø¬Ø­'}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setSelectedExamReview(ex)}
                                className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <span>Ø¹Ø±Ø¶ ÙˆØ±Ù‚Ø© Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© ÙˆØ§Ù„Ù†Ù…ÙˆØ°Ø¬ ðŸ“„</span>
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
                  <span>Ø³Ø¬Ù„ Ø§Ù„ÙˆØ§Ø¬Ø¨Ø§Øª Ø§Ù„Ù…Ø³Ù„Ù…Ø© ÙˆØªØµØ­ÙŠØ­Ø§Øª Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ</span>
                </h3>

                {(!homeworks || homeworks.length === 0) ? (
                  <div className="p-8 text-center bg-slate-50/80 dark:bg-slate-950/50 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                    <BookOpen className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto" />
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-bold">Ù„Ù… ØªÙ‚Ù… Ø¨Ø±ÙØ¹ Ø£ÙŠ ÙˆØ§Ø¬Ø¨Ø§Øª Ù…Ù†Ø²Ù„ÙŠØ© Ø¨Ø¹Ø¯.</p>
                    <p className="text-[11px] text-slate-500">
                      ÙŠÙ…ÙƒÙ†Ùƒ Ø§Ù„Ø¨Ø¯Ø¡ Ø¨Ø§Ù„Ø¶ØºØ· Ø¹Ù„Ù‰ "Ø¥Ø±Ø³Ø§Ù„ ÙˆØ§Ø¬Ø¨ Ø¬Ø¯ÙŠØ¯" ÙˆØªØµÙˆÙŠØ± Ø­Ù„ Ø§Ù„ØªÙ…Ø±ÙŠÙ† ÙÙˆØ±Ø§Ù‹!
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
                                  âš¡ ÙˆØ³Ø§Ù… Ø§Ù„Ø³Ø±Ø¹Ø© Ø§Ù„Ø¨Ø±Ù‚ÙŠØ©
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                              ØªØ§Ø±ÙŠØ® Ø§Ù„ØªØ³Ù„ÙŠÙ…: {new Date(hw.submittedAt).toLocaleString('ar-EG')}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {hw.stars ? (
                              <span className="bg-amber-500/10 text-amber-700 dark:text-amber-300 font-bold text-xs px-2.5 py-1 rounded-xl border border-amber-500/30 flex items-center gap-0.5">
                                {'â­'.repeat(Math.min(5, Math.max(1, hw.stars)))}
                              </span>
                            ) : null}
                            <span className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-mono font-bold text-xs px-2.5 py-1 rounded-xl border border-emerald-500/30">
                              {hw.grade} / {hw.maxGrade} ({hw.percentage}%)
                            </span>
                            <span className="bg-amber-500/10 text-amber-700 dark:text-amber-300 font-mono font-bold text-xs px-2.5 py-1 rounded-xl border border-amber-500/30">
                              +{hw.pointsAwarded} Ù†Ù‚Ø·Ø©
                            </span>
                          </div>
                        </div>

                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800">
                          <strong className="text-amber-600 dark:text-amber-400 block mb-1">Ø§Ù„ØªÙ‚Ø±ÙŠØ± Ø§Ù„Ø°ÙƒÙŠ:</strong>
                          {hw.generalFeedback}
                        </p>

                        {/* Detailed Questions & Mistakes Breakdown in History */}
                        {hw.mistakes && hw.mistakes.length > 0 && (
                          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-2">
                            <h5 className="text-[11px] font-black text-slate-800 dark:text-slate-200 flex items-center justify-between">
                              <span className="flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-amber-500" />
                                <span>ØªÙØ§ØµÙŠÙ„ Ø§Ù„Ø£Ø³Ø¦Ù„Ø© ÙˆØ§Ù„Ø¥Ø¬Ø§Ø¨Ø§Øª ÙˆØªÙˆØ¬ÙŠÙ‡Ø§Øª Ø§Ù„Ù…Ø¹Ù„Ù…:</span>
                              </span>
                              <span className="text-[10px] text-slate-500 font-bold">
                                {hw.mistakes.filter(m => m.isCorrect).length} ØµØ­ Ù…Ù† {hw.mistakes.length} Ø£Ø³Ø¦Ù„Ø©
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
                                        {m.isCorrect ? 'âœ“' : 'âœ—'}
                                      </span>
                                      <span className="text-slate-900 dark:text-slate-100">{m.questionSummary}</span>
                                    </span>
                                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${
                                      m.isCorrect
                                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                        : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                                    }`}>
                                      {m.isCorrect ? 'Ø¥ØªÙ‚Ø§Ù† ØªØ§Ù…' : 'ÙŠØ­ØªØ§Ø¬ Ù…Ø±Ø§Ø¬Ø¹Ø©'}
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[10px]">
                                    <div className="bg-white/90 dark:bg-slate-900 p-1.5 rounded border border-slate-200/60 dark:border-slate-800">
                                      <span className="text-slate-500 block font-bold">Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„Ø·Ø§Ù„Ø¨:</span>
                                      <p className="text-slate-800 dark:text-slate-200">{m.studentAnswer}</p>
                                    </div>
                                    <div className="bg-white/90 dark:bg-slate-900 p-1.5 rounded border border-slate-200/60 dark:border-slate-800">
                                      <span className="text-amber-600 dark:text-amber-400 block font-bold">Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„Ù†Ù…ÙˆØ°Ø¬ÙŠØ© Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø©:</span>
                                      <p className="text-slate-800 dark:text-slate-200">{m.correctAnswer}</p>
                                    </div>
                                  </div>
                                  {m.explanation && (
                                    <p className="text-[10px] text-slate-600 dark:text-slate-300 bg-amber-500/10 p-1.5 rounded border border-amber-500/20">
                                      ðŸ’¡ <strong>ØªÙˆØ¬ÙŠÙ‡ Ø§Ù„Ù…Ø¹Ù„Ù…:</strong> {m.explanation}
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
                                <span>Ù…Ù„Ø®Øµ ÙÙˆÙŠØ³ Ù…ÙØ§Ù‡ÙŠÙ…ÙŠ Ù„Ù„Ù…Ø­Ø§Ø¶Ø±Ø©</span>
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
                                  Ù…ØªØµÙØ­Ùƒ Ù„Ø§ ÙŠØ¯Ø¹Ù… ØªØ´ØºÙŠÙ„ Ø§Ù„ØµÙˆØª
                                </audio>
                              </div>
                            )}

                            {/* Transcription text */}
                            {hw.voiceTranscription && (
                              <div className="bg-white/80 dark:bg-slate-900/80 p-2.5 rounded-lg border border-orange-500/20 text-xs text-slate-700 dark:text-slate-300">
                                <span className="font-bold text-orange-600 dark:text-orange-400 block mb-0.5">Ø§Ù„Ù†Øµ Ø§Ù„Ù…Ù†Ø·ÙˆÙ‚ ØµÙˆØªÙŠØ§Ù‹:</span>
                                <p className="italic font-serif">"{hw.voiceTranscription}"</p>
                              </div>
                            )}

                            {/* Concepts Mastered */}
                            {hw.conceptsCovered && hw.conceptsCovered.length > 0 && (
                              <div className="space-y-1">
                                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Ù…ÙØ§Ù‡ÙŠÙ… Ø¹Ù„Ù…ÙŠØ© Ø£ØªÙ‚Ù†ØªÙ‡Ø§ ÙÙŠ Ø§Ù„ÙÙˆÙŠØ³:</span>
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {hw.conceptsCovered.map((c, i) => (
                                    <span key={i} className="text-[10px] bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 px-2 py-0.5 rounded-full font-bold border border-emerald-500/30">
                                      âœ“ {c}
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
                                  <span>ØªØµØ­ÙŠØ­Ø§Øª ÙˆØªØ¯Ù‚ÙŠÙ‚Ø§Øª Ù…ÙØ§Ù‡ÙŠÙ…ÙŠØ© Ù„Ù„Ù…Ù†Ù‡Ø¬:</span>
                                </span>
                                <div className="space-y-1">
                                  {hw.conceptCorrections.map((corr: any, i) => (
                                    <div key={i} className="text-[11px] bg-amber-500/10 text-amber-900 dark:text-amber-200 p-2 rounded-lg border border-amber-500/20 space-y-0.5">
                                      {typeof corr === 'string' ? (
                                        corr
                                      ) : (
                                        <>
                                          {corr?.concept && <strong className="block">{corr.concept}</strong>}
                                          {corr?.studentSaid && <span className="block opacity-80">Ø§Ù„Ù…Ø°ÙƒÙˆØ±: {corr.studentSaid}</span>}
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
                            <strong className="text-indigo-600 dark:text-indigo-400 block mb-1">Ù…Ù„Ø§Ø­Ø¸Ø§Øª ÙˆØ§Ø¹ØªØªÙ…Ø§Ø¯ Ø§Ù„Ù…Ø¯Ø±Ø¨:</strong>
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
                              <span>Ø¹Ø±Ø¶ ØµÙˆØ±Ø© / Ù…Ù„Ù Ø§Ù„ÙˆØ§Ø¬Ø¨ Ø§Ù„Ù…Ø±ÙÙˆØ¹</span>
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
                        <span>Ù…Ù„Ø§Ø­Ø¸Ø§Øª Ù…Ø®ØªØµØ±Ø© Ø¹Ù† ÙˆØ§Ø¬Ø¨Ø§ØªÙƒ Ø§Ù„Ø³Ø§Ø¨Ù‚Ø© (Ø£ÙƒØ«Ø± Ù…Ù† 7 Ø£ÙŠØ§Ù…)</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[10px] border border-amber-500/20">
                        {homeworkArchiveNotes.length} Ø³Ø¬Ù„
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
              <div className="space-y-5">
                <GradeStudyAndPracticeHub
                  student={student}
                  authorName={trainer?.name || 'Ø¯. Ù…Ø­Ù…Ø¯ Ø±Ù…Ø¶Ø§Ù† Ø¨Ø®ÙŠØª'}
                  onToast={showPortalToast}
                  defaultSection="summary"
                />
                <LectureRecapManager
                  studentGradeLevel={student?.grade || student?.stage || student?.schoolGrade || student?.courseName || student?.groupName || ''}
                  studentGroupId={student?.groupId}
                  studentGroupName={student?.groupName}
                  studentCourseId={student?.courseId}
                  studentName={student?.fullName || 'Ø·Ø§Ù„Ø¨ Ù…ØªÙ…ÙŠØ²'}
                  studentCode={student?.code || 'STU-001'}
                  onNavigateToHomework={(taskTitle) => {
                    setSelectedTaskTitle(taskTitle);
                    setActiveTab('submit');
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
                    <span>Ø³Ø¬Ù„ Ø§Ù„Ø£ÙˆØ³Ù…Ø© ÙˆØ§Ù„Ø¬ÙˆØ§Ø¦Ø² ÙˆØ§Ù„Ø£ÙˆØ³Ù…Ø© Ø§Ù„Ø³Ø±ÙŠØ¹Ø©</span>
                  </h3>
                  <span className="text-xs text-amber-600 dark:text-amber-400 font-bold">
                    Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ø£ÙˆØ³Ù…Ø©: {(badges || []).length}
                  </span>
                </div>

                {(!badges || badges.length === 0) ? (
                  <div className="p-8 text-center bg-slate-50/80 dark:bg-slate-950/50 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                    <Award className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto" />
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-bold">Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ø£ÙˆØ³Ù…Ø© Ù…Ø³Ø¬Ù„Ø© Ø­Ø§Ù„ÙŠØ§Ù‹.</p>
                    <p className="text-[11px] text-slate-500">
                      ÙƒÙ† Ø£Ø³Ø±Ø¹ Ø·Ø§Ù„Ø¨ ÙŠØ³Ù„Ù… Ø§Ù„ÙˆØ§Ø¬Ø¨ Ø¨Ø¹Ø¯ Ø§Ù„Ù…Ø­Ø§Ø¶Ø±Ø© ÙÙˆØ±Ø§Ù‹ Ù„ØªØ­ØµÙ„ Ø¹Ù„Ù‰ "ÙˆØ³Ø§Ù… Ø§Ù„Ø³Ø±Ø¹Ø© Ø§Ù„Ø¨Ø±Ù‚ÙŠØ©" âš¡!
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
                            {b.icon || 'ðŸ…'}
                          </div>

                          <div className="space-y-1">
                            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">{b.badgeTitle || (b as any).title}</h4>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                              {(b as any).description || (b as any).category || 'ØªÙƒØ±ÙŠÙ… ÙˆØªÙ…ÙŠØ²'} â€¢ <strong className="text-amber-600 dark:text-amber-400 font-mono">+{b.points || 30} Ù†Ù‚Ø·Ø©</strong>
                            </p>
                            <span className="text-[9px] text-slate-500 block">
                              ØªØ§Ø±ÙŠØ® Ø§Ù„Ù…Ù†Ø­: {(b as any).date || (b.awardedAt ? new Date(b.awardedAt).toLocaleDateString('ar-EG') : 'Ø§Ù„ÙŠÙˆÙ…')}
                            </span>
                          </div>
                        </div>

                        {/* Social Share for Badge */}
                        <div className="flex flex-col gap-1 items-center border-r border-slate-200 dark:border-slate-800 pr-3 shrink-0">
                          <span className="text-[8px] text-slate-500 font-bold">Ù…Ø´Ø§Ø±ÙƒØ©:</span>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const text = `Ø§Ù„Ø­Ù…Ø¯ Ù„Ù„Ù‡! Ø­ØµÙ„Øª Ø¹Ù„Ù‰ "${b.badgeTitle}" ØªÙ…ÙŠØ²Ø§Ù‹ ÙˆØ³Ø±Ø¹Ø©Ù‹ ÙÙŠ Ø¯ÙˆØ±Ø© Ø§Ù„Ø¨Ø±Ù…Ø¬Ø© ÙˆØ§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ Ù…Ù† Ù…Ø±ÙƒØ² Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª! âš¡ðŸ†`;
                                window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
                              }}
                              className="text-emerald-500 hover:text-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors"
                              title="Ù…Ø´Ø§Ø±ÙƒØ© Ø¹Ø¨Ø± ÙˆØ§ØªØ³Ø§Ø¨"
                            >
                              <MessageSquare className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const text = `Ø§Ù„Ø­Ù…Ø¯ Ù„Ù„Ù‡! Ø­ØµÙ„Øª Ø¹Ù„Ù‰ "${b.badgeTitle}" ØªÙ…ÙŠØ²Ø§Ù‹ ÙˆØ³Ø±Ø¹Ø©Ù‹ ÙÙŠ Ø¯ÙˆØ±Ø© Ø§Ù„Ø¨Ø±Ù…Ø¬Ø© ÙˆØ§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ Ù…Ù† Ù…Ø±ÙƒØ² Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª! âš¡ðŸ†`;
                                window.open(`https://www.facebook.com/sharer/sharer.php?quote=${encodeURIComponent(text)}&u=${encodeURIComponent(window.location.origin)}`, '_blank');
                              }}
                              className="text-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                              title="Ù…Ø´Ø§Ø±ÙƒØ© Ø¹Ù„Ù‰ ÙÙŠØ³Ø¨ÙˆÙƒ"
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
                    <span>Ø¬Ø¯ÙˆÙ„ Ø§Ù„Ù…ÙˆØ§Ø¹ÙŠØ¯ ÙˆÙ‚Ø§Ø¹Ø© Ø§Ù„Ù…Ø¹Ù…Ù„ Ø§Ù„Ù…Ù‚Ø±Ø±Ø© Ù„Ù„Ù…Ø¬Ù…ÙˆØ¹Ø©</span>
                  </h3>
                </div>

                {/* Prominent Next Lecture Countdown Banner */}
                {!isSuspended && student?.groupDetails ? (
                  <NextLectureWidget groupDetails={student.groupDetails} variant="banner" />
                ) : isSuspended ? (
                  <div className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/20 border border-rose-300 dark:border-rose-800 text-center space-y-1">
                    <p className="font-black text-xs text-rose-800 dark:text-rose-300">ðŸ›‘ Ø­Ø³Ø§Ø¨ Ø§Ù„Ø·Ø§Ù„Ø¨ Ù…ØªÙˆÙ‚Ù / Ù…Ù†Ø³Ø­Ø¨ Ø­Ø§Ù„ÙŠØ§Ù‹</p>
                    <p className="text-[11px] text-rose-700 dark:text-rose-400">Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ù…ÙˆØ§Ø¹ÙŠØ¯ Ù…Ø­Ø§Ø¶Ø±Ø§Øª Ù†Ø´Ø·Ø© Ù…Ø³Ø¬Ù„Ø© Ø·ÙˆØ§Ù„ ÙØªØ±Ø© Ø§Ù„ØªÙˆÙ‚Ù.</p>
                  </div>
                ) : null}

                {(!labSchedules || labSchedules.length === 0) ? (
                  <div className="p-8 text-center bg-slate-50/80 dark:bg-slate-950/50 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                    <Clock className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto" />
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-bold">Ù…ÙˆØ§Ø¹ÙŠØ¯ Ø§Ù„Ù…Ø¹Ù…Ù„ Ù…Ø³Ø¬Ù„Ø© ÙˆÙÙ‚ Ø¬Ø¯ÙˆÙ„ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ.</p>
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
                          Ø§Ù„ÙˆÙ‚Øª: <span className="font-mono text-amber-600 dark:text-amber-300 font-bold">{s.timeDisplay || `${s.startTime} - ${s.endTime}`}</span>
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø©: {s.groupName} ({s.courseName})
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
                        <h4 className="text-sm font-black text-slate-900 dark:text-slate-100">ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ø§Ø³Ù… Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠ Ù„Ù„Ø´Ù‡Ø§Ø¯Ø§Øª</h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">ÙŠÙ…ÙƒÙ†Ùƒ ØªØ¹Ø¯ÙŠÙ„ ÙˆØªØ±ØªÙŠØ¨ Ø­Ø±ÙˆÙ Ø§Ø³Ù…Ùƒ Ø¨Ø§Ù„Ù„ØºØ© Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠØ© Ù„Ù„Ø´Ù‡Ø§Ø¯Ø© (ÙŠØ¨Ù‚Ù‰ Ø§Ù„Ø§Ø³Ù… Ø§Ù„Ø¹Ø±Ø¨ÙŠ ÙˆØ§Ù„ÙƒÙˆØ¯ Ø«Ø§Ø¨ØªÙŠÙ† Ø¯ÙˆÙ† ØªØºÙŠÙŠØ±)</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Locked Arabic Name */}
                    <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1">
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold block">Ø§Ù„Ø§Ø³Ù… Ø§Ù„Ø¹Ø±Ø¨ÙŠ (Ø«Ø§Ø¨Øª ÙˆÙ…Ø­Ù…ÙŠ)</span>
                      <strong className="text-xs font-black text-slate-900 dark:text-slate-100 truncate block">
                        {student?.fullName || 'â€”'}
                      </strong>
                    </div>

                    {/* Locked Student Code */}
                    <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1">
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold block">ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ (Ø«Ø§Ø¨Øª ÙˆÙ…Ø­Ù…ÙŠ)</span>
                      <strong className="text-xs font-mono font-black text-blue-600 dark:text-blue-400 block">
                        {student?.code || 'â€”'}
                      </strong>
                    </div>

                    {/* Editable English Name Input */}
                    <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border-2 border-blue-400/60 space-y-1 flex flex-col justify-between">
                      <span className="text-[10px] text-blue-600 dark:text-blue-300 font-black block">Ø§Ù„Ø§Ø³Ù… Ø¨Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠØ© (Ù‚Ø§Ø¨Ù„ Ù„Ù„ØªØ¹Ø¯ÙŠÙ„ ÙˆØ§Ù„ØªÙ‡Ø¬Ø¦Ø©)</span>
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
                          {isSavingEnglishName ? 'Ø¬Ø§Ø± Ø§Ù„Ø­ÙØ¸...' : 'Ø­ÙØ¸'}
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
                      <span>Ø§Ù„Ø´Ù‡Ø§Ø¯Ø§Øª Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ© Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø© Ø§Ù„ØµØ§Ø¯Ø±Ø© Ø¨Ø§Ø³Ù… Ø§Ù„Ø·Ø§Ù„Ø¨</span>
                    </h3>
                    <span className="text-xs text-amber-600 dark:text-amber-400 font-bold">
                      Ø¹Ø¯Ø¯ Ø§Ù„Ø´Ù‡Ø§Ø¯Ø§Øª: {certificates.length}
                    </span>
                  </div>

                  {(!certificates || certificates.length === 0) ? (
                    <div className="p-8 text-center bg-slate-50/80 dark:bg-slate-950/50 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                      <Award className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto" />
                      <p className="text-xs text-slate-600 dark:text-slate-400 font-bold">Ù„Ù… ÙŠØªÙ… Ø¥ØµØ¯Ø§Ø± Ø´Ù‡Ø§Ø¯Ø§Øª Ù…Ø¹ØªÙ…Ø¯Ø© Ù„Ù‡Ø°Ø§ Ø§Ù„Ø·Ø§Ù„Ø¨ Ø¨Ø¹Ø¯.</p>
                      <p className="text-[11px] text-slate-500">
                        Ø³ÙŠØªÙ… Ø¸Ù‡ÙˆØ± Ø§Ù„Ø´Ù‡Ø§Ø¯Ø© Ù‡Ù†Ø§ ÙÙˆØ± ØªÙ… Ø§Ø¹ØªÙ…Ø§Ø¯Ù‡Ø§ ÙˆØ¥ØµØ¯Ø§Ø±Ù‡Ø§ Ù…Ù† Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø±ÙƒØ².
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
                                  <img src="/icon-512.png" alt="Ø§Ù„Ù†Ø¬Ø§Ø­" className="w-full h-full object-contain rounded-full" />
                                </div>
                                <div>
                                  <span className="bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold text-[10px] px-2.5 py-0.5 rounded-full border border-amber-500/30 mb-1 inline-block">
                                    {cert.title || (cert.type === 'appreciation' || String(cert.grade || '').includes('ÙˆØ³Ø§Ù…') ? 'Ø´Ù‡Ø§Ø¯Ø© ØªÙ‚Ø¯ÙŠØ± ÙˆÙˆØ³Ø§Ù… ØªÙ…ÙŠØ² ðŸŽ–ï¸' : 'Ø´Ù‡Ø§Ø¯Ø© ØªØ¯Ø±ÙŠØ¨ÙŠØ© Ù…Ø¹ØªÙ…Ø¯Ø© ðŸ“œ')}
                                  </span>
                                  <h4 className="text-base font-black text-slate-900 dark:text-slate-100">{cert.courseName}</h4>
                                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">Ø±Ù‚Ù… Ø§Ù„Ø´Ù‡Ø§Ø¯Ø©: {cert.certificateNumber}</p>
                                </div>
                              </div>

                              {/* Theme Selector Dropdown */}
                              <div className="flex items-center gap-3">
                                <div className="flex flex-col gap-1">
                                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Ø§Ø®ØªØ± Ø´ÙƒÙ„ ÙˆØ«ÙŠÙ… Ø§Ù„Ø´Ù‡Ø§Ø¯Ø©:</span>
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
                                  <img src="/stamp.svg" alt="Ø®ØªÙ… Ø§Ù„Ù†Ø¬Ø§Ø­" className="w-14 h-14 object-contain opacity-90 transform -rotate-6" />
                                </div>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-900/80 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 text-center text-xs">
                              <div>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Ø§Ø³Ù… Ø§Ù„Ø·Ø§Ù„Ø¨ (Ø§Ù„Ù…Ø¹ØªÙ…Ø¯)</span>
                                <strong className="text-amber-700 dark:text-amber-300">{displayedName}</strong>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Ø§Ù„ØªÙ‚Ø¯ÙŠØ± Ø§Ù„Ø¹Ø§Ù…</span>
                                <strong className="text-emerald-600 dark:text-emerald-400">{cert.grade || 'Ù…Ù…ØªØ§Ø²'}</strong>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">ØªØ§Ø±ÙŠØ® Ø§Ù„Ø¥ØµØ¯Ø§Ø±</span>
                                <strong className="text-slate-800 dark:text-slate-200 font-mono">{cert.issueDate}</strong>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Ø§Ù„Ù…Ø¯Ø±Ø¨ Ø§Ù„Ù…Ø­Ø§Ø¶Ø±</span>
                                <strong className="text-slate-800 dark:text-slate-200">{cert.trainerName || 'Ø§Ù„Ù…Ø¯Ø±Ø¨ Ø§Ù„Ù…Ø¹ØªÙ…Ø¯'}</strong>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold ml-1">Ù…Ø´Ø§Ø±ÙƒØ©:</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const text = `Ø§Ù„Ø­Ù…Ø¯ Ù„Ù„Ù‡ Ø­Ù…Ø¯Ø§Ù‹ ÙƒØ«ÙŠØ±Ø§Ù‹! Ø­ØµÙ„Øª Ø¹Ù„Ù‰ Ø´Ù‡Ø§Ø¯Ø© Ù…Ø¹ØªÙ…Ø¯Ø© ÙˆØ±Ø³Ù…ÙŠØ© ÙÙŠ Ø¯ÙˆØ±Ø© "${cert.courseName}" Ù…Ù† Ù…Ø±ÙƒØ² Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª! ðŸŽ“ðŸ†`;
                                    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
                                  }}
                                  className="text-emerald-500 hover:text-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors"
                                  title="Ù…Ø´Ø§Ø±ÙƒØ© Ø¹Ø¨Ø± ÙˆØ§ØªØ³Ø§Ø¨"
                                >
                                  <MessageSquare className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const text = `Ø§Ù„Ø­Ù…Ø¯ Ù„Ù„Ù‡ Ø­Ù…Ø¯Ø§Ù‹ ÙƒØ«ÙŠØ±Ø§Ù‹! Ø­ØµÙ„Øª Ø¹Ù„Ù‰ Ø´Ù‡Ø§Ø¯Ø© Ù…Ø¹ØªÙ…Ø¯Ø© ÙˆØ±Ø³Ù…ÙŠØ© ÙÙŠ Ø¯ÙˆØ±Ø© "${cert.courseName}" Ù…Ù† Ù…Ø±ÙƒØ² Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª! ðŸŽ“ðŸ†`;
                                    window.open(`https://www.facebook.com/sharer/sharer.php?quote=${encodeURIComponent(text)}&u=${encodeURIComponent(window.location.origin)}`, '_blank');
                                  }}
                                  className="text-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                                  title="Ù…Ø´Ø§Ø±ÙƒØ© Ø¹Ù„Ù‰ ÙÙŠØ³Ø¨ÙˆÙƒ"
                                >
                                  <Facebook className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const text = `Ø§Ù„Ø­Ù…Ø¯ Ù„Ù„Ù‡! Ø­ØµÙ„Øª Ø¹Ù„Ù‰ Ø´Ù‡Ø§Ø¯Ø© Ù…Ø¹ØªÙ…Ø¯Ø© ÙˆØ±Ø³Ù…ÙŠØ© ÙÙŠ Ø¯ÙˆØ±Ø© "${cert.courseName}" Ù…Ù† Ù…Ø±ÙƒØ² Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª! ðŸŽ“ðŸ†`;
                                    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, '_blank');
                                  }}
                                  className="text-sky-500 hover:text-sky-600 dark:text-sky-400 dark:hover:text-sky-300 transition-colors"
                                  title="Ù…Ø´Ø§Ø±ÙƒØ© Ø¹Ù„Ù‰ ØªÙˆÙŠØªØ±"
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
                                  <span>Ù…Ø¹Ø§ÙŠÙ†Ø© Ø§Ù„Ø´Ù‡Ø§Ø¯Ø©</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handlePrintCert(cert, currentTheme, false)}
                                  className="px-3.5 py-2 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
                                >
                                  <Printer className="w-4 h-4" />
                                  <span>Ø·Ø¨Ø§Ø¹Ø© Ø¨Ø§Ù„Ø¹Ø±Ø¨ÙŠØ© (PDF)</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handlePrintCert(cert, currentTheme, true)}
                                  className="px-3.5 py-2 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
                                  title="Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„Ø´Ù‡Ø§Ø¯Ø© Ø¨Ø§Ù„Ø§Ø³Ù… Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠ Ø§Ù„Ù…Ø­ÙÙˆØ¸"
                                >
                                  <Globe className="w-4 h-4" />
                                  <span>Ø·Ø¨Ø§Ø¹Ø© Ø¨Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠØ©</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDownloadCertImage(cert.id, displayedName)}
                                  className="px-4 py-2 rounded-2xl bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 transition-all border border-slate-200 dark:border-slate-700 shadow-xs cursor-pointer"
                                >
                                  <Download className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                                  <span>ØªØ­Ù…ÙŠÙ„ (PNG)</span>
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
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                      <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-black">
                            ðŸ“œ
                          </div>
                          <div>
                            <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">Ù…Ø¹Ø§ÙŠÙ†Ø© Ø§Ù„Ø´Ù‡Ø§Ø¯Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©</h3>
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
                          <span className="font-bold text-slate-600 dark:text-slate-400">Ø§Ù„Ø«ÙŠÙ… Ø§Ù„ÙÙ†ÙŠ:</span>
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
                            {previewIsEnglish ? 'ðŸŒ Ø§Ù„Ù„ØºØ©: English' : 'ðŸŒ Ø§Ù„Ù„ØºØ©: Ø§Ù„Ø¹Ø±Ø¨ÙŠØ©'}
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handlePrintCert(previewModalCert, previewTheme, previewIsEnglish)}
                            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl flex items-center gap-1.5 shadow-md cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                            <span>Ø·Ø¨Ø§Ø¹Ø© / Ø­ÙØ¸ PDF</span>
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
                            traineeCode: previewModalCert.traineeCode || student?.code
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
                  <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ù…Ù„Ù Ø§Ù„Ø´Ø®ØµÙŠ ÙˆØ­Ù…Ø§ÙŠØ© Ø§Ù„Ø­Ø³Ø§Ø¨</h3>
                </div>

                <form onSubmit={handleUpdateProfile} className="space-y-6">
                  {/* Account Password Section */}
                  <div className="space-y-3 p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800/80">
                    <h4 className="text-xs font-black text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                      <Lock className="w-4 h-4 text-amber-500" />
                      <span>ØªØ£Ù…ÙŠÙ† Ø§Ù„Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠØ© ÙˆØ­Ù…Ø§ÙŠØ© Ø­Ø³Ø§Ø¨ Ø§Ù„Ø·Ø§Ù„Ø¨</span>
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                      Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ø·Ø§Ù„Ø¨ Ù…Ø­Ù…ÙŠØ© Ø¯Ø§Ø¦Ù…Ø§Ù‹ Ø¨Ø§Ù„ØªØ­Ù‚Ù‚ Ø§Ù„Ø«Ù†Ø§Ø¦ÙŠ. ÙŠÙ…ÙƒÙ†Ùƒ Ù‡Ù†Ø§ ØªØºÙŠÙŠØ± ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø®Ø§ØµØ© Ø¨Ùƒ (ÙŠØªÙ… ØªØ´ÙÙŠØ±Ù‡Ø§ ÙÙˆØ±Ø§Ù‹ ÙˆØ¥Ø±Ø³Ø§Ù„ Ø¥Ø´Ø¹Ø§Ø± Ø£Ù…Ø§Ù† ØªÙ„Ù‚Ø§Ø¦ÙŠ Ù„ÙˆÙ„ÙŠ Ø§Ù„Ø£Ù…Ø± ÙˆØ§Ù„Ø¥Ø¯Ø§Ø±Ø©).
                    </p>

                    {student?.hasPassword && (
                      <div>
                        <label className="block text-[11px] text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                          ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø­Ø§Ù„ÙŠØ©:
                        </label>
                        <input
                          type="password"
                          value={currentPasswordForm}
                          onChange={(e) => setCurrentPasswordForm(e.target.value)}
                          placeholder="Ø£Ø¯Ø®Ù„ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø­Ø§Ù„ÙŠØ© Ù‚Ø¨Ù„ ØªØºÙŠÙŠØ±Ù‡Ø§..."
                          className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-transparent shadow-xs"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                        ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø© (Ø§ØªØ±ÙƒÙ‡Ø§ ÙØ§Ø±ØºØ© Ø¥Ø°Ø§ ÙƒÙ†Øª ØªØ­Ø¯Ø« Ø±ÙˆØ§Ø¨Ø· Ø§Ù„ØªÙˆØ§ØµÙ„ ÙÙ‚Ø·):
                      </label>
                      <input
                        type="password"
                        value={portalPasswordForm}
                        onChange={(e) => setPortalPasswordForm(e.target.value)}
                        placeholder="Ø§ÙƒØªØ¨ ÙƒÙ„Ù…Ø© Ù…Ø±ÙˆØ± Ù‚ÙˆÙŠØ© (4 Ø£Ø­Ø±Ù Ø£Ùˆ Ø£Ø±Ù‚Ø§Ù… Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„)"
                        className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-transparent shadow-xs"
                      />
                    </div>

                    {portalPasswordForm.trim().length > 0 && (
                      <div>
                        <label className="block text-[11px] text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                          ØªØ£ÙƒÙŠØ¯ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø©:
                        </label>
                        <input
                          type="password"
                          value={confirmPasswordForm}
                          onChange={(e) => setConfirmPasswordForm(e.target.value)}
                          placeholder="Ø£Ø¹Ø¯ ÙƒØªØ§Ø¨Ø© ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø© Ù„Ù„ØªØ£ÙƒÙŠØ¯"
                          className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-transparent shadow-xs"
                        />
                      </div>
                    )}
                  </div>

                  {/* Connected Social Profiles */}
                  <div className="space-y-4 p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800/80">
                    <h4 className="text-xs font-black text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-amber-500" />
                      <span>Ø±Ø¨Ø· Ø­Ø³Ø§Ø¨Ø§ØªÙƒ Ø¹Ù„Ù‰ Ù…Ù†ØµØ§Øª Ø§Ù„ØªÙˆØ§ØµÙ„ Ø§Ù„Ø§Ø¬ØªÙ…Ø§Ø¹ÙŠ Ù„Ø¹Ø±Ø¶Ù‡Ø§ Ù„Ø²Ù…Ù„Ø§Ø¦Ùƒ</span>
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                      ØªØ³Ø§Ø¹Ø¯Ùƒ Ù‡Ø°Ù‡ Ø§Ù„Ø±ÙˆØ§Ø¨Ø· Ø¹Ù„Ù‰ Ù…Ø´Ø§Ø±ÙƒØ© Ø¥Ù†Ø¬Ø§Ø²Ø§ØªÙƒ ÙˆØªÙˆØ§ØµÙ„ Ø²Ù…Ù„Ø§Ø¦Ùƒ ÙÙŠ Ø§Ù„Ù…Ø±ÙƒØ² Ù…Ø¹Ùƒ Ù…Ø¨Ø§Ø´Ø±Ø© Ù…Ù† Ø¬Ø¯Ø§Ø± Ø§Ù„ØªÙ…ÙŠØ² ÙˆØ§Ù„Ù…Ù†Ø´ÙˆØ±Ø§Øª.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[11px] text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1.5 mb-1">
                          <Facebook className="w-3.5 h-3.5 text-blue-500" />
                          <span>Ø±Ø§Ø¨Ø· Ø­Ø³Ø§Ø¨ ÙÙŠØ³Ø¨ÙˆÙƒ (Facebook URL):</span>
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
                          <span>Ø±Ø§Ø¨Ø· Ø­Ø³Ø§Ø¨ Ù„ÙŠÙ†ÙƒØ¯ Ø¥Ù† (LinkedIn URL):</span>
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
                          <span>Ø±Ø§Ø¨Ø· Ø­Ø³Ø§Ø¨ ØªÙˆÙŠØªØ± / Ø¥ÙƒØ³ (Twitter URL):</span>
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
                          <span>Ø±Ø§Ø¨Ø· Ø­Ø³Ø§Ø¨ Ø§Ù†Ø³ØªØ¬Ø±Ø§Ù… (Instagram URL):</span>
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
                          <span>Ø±Ø§Ø¨Ø· Ø­Ø³Ø§Ø¨ Ø¬ÙŠØªÙ‡Ø§Ø¨ (GitHub URL):</span>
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
                          <span>Ø±Ø§Ø¨Ø· Ù‚Ù†Ø§Ø© ÙŠÙˆØªÙŠÙˆØ¨ (YouTube URL):</span>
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
                          <span>Ø¬Ø§Ø±ÙŠ Ø­ÙØ¸ Ø§Ù„ØªØºÙŠÙŠØ±Ø§Øª...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Ø­ÙØ¸ ÙˆØ¥ØºÙ„Ø§Ù‚ Ø§Ù„ØªØ¹Ø¯ÙŠÙ„Ø§Øª</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB: AI LANGUAGE LAB (STUDENT EXPERIENCE) */}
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
                ðŸ’¬
              </div>
              <div>
                <span className="bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-500/30">
                  Ø±Ø³Ø§Ù„Ø© Ø¬Ø¯ÙŠØ¯Ø© Ù…Ù† Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø±ÙƒØ²
                </span>
                <h3 className="text-base font-black text-slate-900 dark:text-slate-100">{activeMessageModal.title || 'ØªÙ†Ø¨ÙŠÙ‡ Ù‡Ù€Ø§Ù…'}</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{activeMessageModal.senderName || 'Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª'}</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-xs md:text-sm leading-relaxed whitespace-pre-wrap">
              {activeMessageModal.message}
            </div>

            <div className="flex items-center gap-3">
              <a
                href={`https://wa.me/201001500686?text=${encodeURIComponent(`Ù…Ø±Ø­Ø¨Ø§Ù‹ Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§ØªØŒ Ø§Ø³ØªÙ„Ù…Øª Ø±Ø³Ø§Ù„ØªÙƒÙ…: "${activeMessageModal.title}"`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg"
              >
                <Send className="w-4 h-4" />
                <span>Ø§Ù„Ø±Ø¯ Ø¹Ø¨Ø± Ø§Ù„ÙˆØ§ØªØ³Ø§Ø¨ Ø§Ù„Ù…Ø¨Ø§Ø´Ø± ðŸ’¬</span>
              </a>

              <button
                type="button"
                onClick={() => setActiveMessageModal(null)}
                className="px-5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-colors"
              >
                ØªÙ…Øª Ø§Ù„Ù‚Ø±Ø§Ø¡Ø©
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
        studentName={student?.fullName || 'Ø§Ù„Ø·Ø§Ù„Ø¨'}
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
              const fallbackRes = await fetch('/api/student/update-photo', {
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
        Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª - Ù†Ø¸Ø§Ù… Ø§Ù„Ù…ØªØ§Ø¨Ø¹Ø© ÙˆØªØµØ­ÙŠØ­ Ø§Ù„ÙˆØ§Ø¬Ø¨Ø§Øª Ø§Ù„Ø°ÙƒÙŠ Ø¨Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ Â© {new Date().getFullYear()}
      </footer>

      {/* Notifications Panel (Local-First Real Student Notifications) */}
      {isNotificationsOpen && (
        <div className="fixed inset-0 z-[10050] flex items-center justify-center p-4 bg-black/60 dark:bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsNotificationsOpen(false)}>
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800" onClick={e => e.stopPropagation()}>
            <div className="bg-slate-50 dark:bg-slate-900 p-4 flex items-center justify-between text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-amber-500 dark:text-amber-400" />
                <h3 className="font-bold">Ø§Ù„Ø¥Ø´Ø¹Ø§Ø±Ø§Øª ({studentNotifications.length})</h3>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const sid = student?.id || student?.code;
                    if (!sid) return;
                    setIsLoadingStudentNotifs(true);
                    fetch(`/api/public/student-notifications/${encodeURIComponent(sid)}`, { cache: 'no-store' })
                      .then((r) => (r.ok ? r.json() : null))
                      .then((d) => {
                        if (d && Array.isArray(d.notifications)) setStudentNotifications(d.notifications);
                      })
                      .catch(() => {})
                      .finally(() => setIsLoadingStudentNotifs(false));
                  }}
                  className="text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-300 p-1 rounded-lg text-xs font-bold cursor-pointer"
                  title="ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø¥Ø´Ø¹Ø§Ø±Ø§Øª"
                >
                  â†»
                </button>
                <button onClick={() => setIsNotificationsOpen(false)} className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white p-1 rounded-lg cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-4 max-h-[420px] overflow-y-auto space-y-2.5 bg-slate-50 dark:bg-slate-950/60">
              {isLoadingStudentNotifs ? (
                <div className="text-center py-8 text-xs font-bold text-slate-500">Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ø¥Ø´Ø¹Ø§Ø±Ø§Øª...</div>
              ) : studentNotifications.length === 0 ? (
                <div className="text-center py-8 text-xs font-bold text-slate-500 dark:text-slate-400">
                  Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¥Ø´Ø¹Ø§Ø±Ø§Øª Ø¬Ø¯ÙŠØ¯Ø© Ø­Ø§Ù„ÙŠØ§Ù‹ â€” Ø³ØªØ¸Ù‡Ø± Ù‡Ù†Ø§ ØªÙ‚ÙŠÙŠÙ…Ø§ØªÙƒ ÙˆÙ†Ù‚Ø§Ø·Ùƒ ÙˆØ¥Ø¹Ù„Ø§Ù†Ø§Øª Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© ÙÙˆØ± ØµØ¯ÙˆØ±Ù‡Ø§.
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
              setSubmitSuccessMsg(`ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ù…Ù„Ø®Øµ Ø§Ù„ÙÙˆÙŠØ³ ÙˆØªÙ‚ÙŠÙŠÙ…Ù‡ Ø¨Ù†Ø¬Ø§Ø­ ÙˆØ­ØµÙ„Øª Ø¹Ù„Ù‰ ${newSub.grade}/${newSub.maxGrade} (+${newSub.pointsAwarded} Ù†Ù‚Ø·Ø©)!`);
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
              alt="ØªÙƒØ¨ÙŠØ± ØµÙØ­Ø© Ø§Ù„ÙˆØ§Ø¬Ø¨"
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
                  <span className="text-2xl shrink-0">ðŸŽ®</span>
                  <div className="min-w-0">
                    <h3 className="text-white font-black text-sm sm:text-base truncate">
                      {activeExternalBroadcast.title || 'Ù…Ø³Ø§Ø¨Ù‚Ø© ØªÙØ§Ø¹Ù„ÙŠØ© Ù…Ø¨Ø§Ø´Ø±Ø©'}
                    </h3>
                    <p className="text-xs text-purple-300 flex items-center gap-2 flex-wrap">
                      {activeExternalBroadcast.gamePin && (
                        <span>
                          ÙƒÙˆØ¯ Ø§Ù„Ù„Ø¹Ø¨Ø© (PIN): <strong className="text-amber-300 font-mono font-black">{activeExternalBroadcast.gamePin}</strong>
                        </span>
                      )}
                      <span>
                        Ø§Ø³Ù…Ùƒ Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠ: <strong dir="ltr" className="text-emerald-300 font-mono font-black">{studentEnglishName}</strong>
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
                    <span>Ù†Ø³Ø® Ø§Ù„Ø§Ø³Ù… Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠ</span>
                  </button>
                  <a
                    href={resolvedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={copyStudentEnglishName}
                    className="px-3 py-1.5 bg-purple-700 hover:bg-purple-600 text-white rounded-xl text-xs font-bold flex items-center gap-1"
                  >
                    <span>ÙØªØ­ Ø¨Ù†Ø§ÙØ°Ø© ÙƒØ§Ù…Ù„Ø©</span>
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
        sessionTitle={celebrationData.title || `Ù…Ø­Ø§Ø¶Ø±Ø© ${student?.groupName || 'Ø§Ù„Ù†Ø¬Ø§Ø­'}`}
        groupName={student?.groupName || 'Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©'}
        courseName={student?.courseName || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©'}
        starWinnerName={celebrationData.winnerName}
        starWinnerPoints={celebrationData.winnerPoints}
      />

      {/* Live NagahHoot Banner & Fullscreen Player Arena */}
      {isLoggedIn && nagahHootState?.isActive && !isNagahHootOpen && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-md z-50 bg-gradient-to-r from-indigo-600 via-purple-600 to-fuchsia-600 text-white p-4 rounded-2xl shadow-2xl border-2 border-amber-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-3xl animate-bounce shrink-0">âš¡</span>
            <div className="min-w-0">
              <div className="text-[11px] font-black text-amber-200">Ù…Ø³Ø§Ø¨Ù‚Ø© Ù†Ø¬Ø§Ø­ Ù‡ÙˆØª Ø¨Ø¯Ø£Øª Ø§Ù„Ø¢Ù†!</div>
              <div className="text-xs font-black truncate">{nagahHootState.title || 'ØªØ­Ø¯ÙŠ Ù†Ø¬Ø§Ø­ Ù‡ÙˆØª'}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsNagahHootOpen(true)}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ø§Ø¯Ø®Ù„ Ø§Ù„Ø¢Ù†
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
              fetch(endpoint, {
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

      {/* Toast Notification Container for Student Portal */}
      {portalToasts.length > 0 && (
        <div className="fixed bottom-20 sm:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
          {portalToasts.map(t => (
            <div
              key={t.id}
              className={`p-3 rounded-2xl shadow-xl border text-xs font-bold pointer-events-auto transition-all animate-in slide-in-from-bottom-2 flex items-center justify-between gap-2 backdrop-blur-md ${
                t.type === 'success' ? 'bg-emerald-900/90 text-white border-emerald-500/40' :
                t.type === 'error' ? 'bg-rose-900/90 text-white border-rose-500/40' :
                t.type === 'warning' ? 'bg-amber-900/90 text-white border-amber-500/40' :
                'bg-slate-900/90 text-white border-slate-700'
              }`}
            >
              <span>{t.text}</span>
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
            { id: 'nagah_book', label: 'Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ', icon: Globe, activeCls: 'bg-gradient-to-b from-emerald-500 to-teal-600 text-white border-emerald-600', idleCls: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-500/10 border-transparent' },
            { id: 'submit', label: 'Ø§Ù„ÙˆØ§Ø¬Ø¨Ø§Øª', icon: Sparkles, activeCls: 'bg-gradient-to-b from-blue-500 to-blue-700 text-white border-blue-600', idleCls: 'text-blue-700 dark:text-blue-300 bg-blue-50/70 dark:bg-blue-500/10 border-transparent' },
            { id: 'recap_tasks', label: 'Ø§Ù„Ù…Ø°Ø§ÙƒØ±Ø©', icon: BookOpen, activeCls: 'bg-gradient-to-b from-indigo-500 to-indigo-700 text-white border-indigo-600', idleCls: 'text-indigo-700 dark:text-indigo-300 bg-indigo-50/70 dark:bg-indigo-500/10 border-transparent' },
            { id: 'certificates', label: 'Ø§Ù„Ø´Ù‡Ø§Ø¯Ø§Øª', icon: Award, activeCls: 'bg-gradient-to-b from-teal-500 to-cyan-700 text-white border-teal-600', idleCls: 'text-teal-700 dark:text-teal-300 bg-teal-50/70 dark:bg-teal-500/10 border-transparent' },
            { id: 'schedule', label: 'Ø§Ù„Ù…ÙˆØ§Ø¹ÙŠØ¯', icon: Calendar, activeCls: 'bg-gradient-to-b from-cyan-500 to-sky-700 text-white border-cyan-600', idleCls: 'text-cyan-700 dark:text-cyan-300 bg-cyan-50/70 dark:bg-cyan-500/10 border-transparent' }
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === (item.id as any);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id as any)}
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
              setActiveTab('recap_tasks');
              showPortalToast('ØªÙ… ÙØªØ­ Ù‚Ø³Ù… Ø§Ù„Ù…Ù„Ø®ØµØ§Øª ÙˆØ§Ù„Ù…Ù„ÙØ§Øª Ø§Ù„ØªØ¹Ù„ÙŠÙ…ÙŠØ©', 'info');
            }}
            onOpenNotifications={() => {
              setActiveTab('nagah_book');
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
                    {selectedExamReview.title || 'ÙˆØ±Ù‚Ø© Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© ÙˆØ§Ù„ØªØµØ­ÙŠØ­ Ø§Ù„Ù†Ù…ÙˆØ°Ø¬ÙŠ'}
                  </h3>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  ØªØ§Ø±ÙŠØ® Ø§Ù„ØªØ³Ù„ÙŠÙ…: {selectedExamReview.submittedAt || selectedExamReview.examDate ? new Date(selectedExamReview.submittedAt || selectedExamReview.examDate).toLocaleString('ar-EG') : 'Ø­Ø¯ÙŠØ«Ø§Ù‹'}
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
                  <span className="text-[10px] text-slate-500 block">Ø¯Ø±Ø¬ØªÙƒ ÙÙŠ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±</span>
                  <span className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono">
                    {selectedExamReview.score} / {selectedExamReview.totalMarks}
                  </span>
                </div>
                <div className="px-3 py-1.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs">
                  <span className="text-[10px] text-slate-500 block">Ø§Ù„Ù†Ø³Ø¨Ø© Ø§Ù„Ù…Ø¦ÙˆÙŠØ©</span>
                  <span className="text-base font-black text-indigo-600 dark:text-indigo-400 font-mono">
                    {selectedExamReview.percentage}%
                  </span>
                </div>
                <div className="px-3 py-1.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs">
                  <span className="text-[10px] text-slate-500 block">Ø§Ù„ØªÙ‚Ø¯ÙŠØ±</span>
                  <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                    {selectedExamReview.rating || 'Ù†Ø§Ø¬Ø­'}
                  </span>
                </div>
              </div>

              <div className="text-xs font-bold text-slate-600 dark:text-slate-400">
                <span>Ø§Ù„Ù†ØªÙŠØ¬Ø©: </span>
                <span className={selectedExamReview.score >= (selectedExamReview.passingMarks || selectedExamReview.totalMarks * 0.6) ? 'text-emerald-600 font-black' : 'text-rose-600 font-black'}>
                  {selectedExamReview.score >= (selectedExamReview.passingMarks || selectedExamReview.totalMarks * 0.6) ? 'Ø£Ø­Ø³Ù†Øª! Ø§Ø¬ØªÙŠØ§Ø² ÙˆØªÙÙˆÙ‚ Ù…Ù…ØªØ§Ø² ðŸŒŸ' : 'Ø±Ø§Ø¬Ø¹ Ø£Ø®Ø·Ø§Ø¡Ùƒ ÙˆØªØ¹Ù„Ù… Ù…Ù† Ø§Ù„Ù†Ù…ÙˆØ°Ø¬ Ø£Ø¯Ù†Ø§Ù‡ ðŸ’¡'}
                </span>
              </div>
              {(selectedExamReview.updatedByTrainer || Number(selectedExamReview.bonusMarks) > 0 || selectedExamReview.trainerEvaluation) && (
                <div className="w-full mt-2 px-3 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-600/50 text-amber-900 dark:text-amber-200 text-xs font-bold space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      âœ¨ ØªÙ…Øª Ù…Ø±Ø§Ø¬Ø¹Ø© ÙˆØ±Ù‚Ø© Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© ÙˆØªØ­Ø¯ÙŠØ« Ø§Ù„Ø¯Ø±Ø¬Ø© Ù…Ù† Ø§Ù„Ù…Ø¯Ø±Ø¨
                      {Number(selectedExamReview.bonusMarks) > 0
                        ? ` â€” ÙˆØªÙ…Øª Ø¥Ø¶Ø§ÙØ© +${selectedExamReview.bonusMarks} Ø¯Ø±Ø¬Ø© Ø¨ÙˆÙ†Øµ / ØªÙ‚Ø¯ÙŠØ±ÙŠØ©! ðŸŽ`
                        : ''}
                    </span>
                    {selectedExamReview.bonusNote && (
                      <span className="text-[11px] bg-white/80 dark:bg-slate-900 px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-700">
                        Ø³Ø¨Ø¨ Ø§Ù„Ø¥Ø¶Ø§ÙØ©: {selectedExamReview.bonusNote}
                      </span>
                    )}
                  </div>
                  {selectedExamReview.trainerEvaluation && (
                    <div className="p-2.5 rounded-lg bg-white/90 dark:bg-slate-900/90 border border-amber-200 dark:border-amber-800 text-[11px] font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
                      <strong className="text-amber-800 dark:text-amber-300 block mb-0.5">Ø§Ù„ØªÙ‚ÙŠÙŠÙ… ÙˆØ§Ù„ØªÙˆØµÙŠØ© Ù…Ù† Ø§Ù„Ù…Ø¯Ø±Ø¨:</strong>
                      {selectedExamReview.trainerEvaluation}
                    </div>
                  )}
                </div>
              )}
              {selectedExamReview.behavioralReport && (
                <div className="w-full mt-2 p-3 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-700/60 text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-black text-indigo-900 dark:text-indigo-200">âš¡ ØªÙ‚Ø±ÙŠØ± Ø§Ù„Ø£Ø¯Ø§Ø¡ ÙˆØ³Ø±Ø¹Ø© Ø§Ù„Ø¨Ø¯ÙŠÙ‡Ø© ÙˆØ§Ù„ØªØ±ÙƒÙŠØ²</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-black">
                      {selectedExamReview.behavioralReport.speedRating}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-900">
                      <span className="text-[10px] text-slate-500 block">Ø²Ù…Ù† Ø§Ù„Ø³Ø¤Ø§Ù„</span>
                      <strong className="font-mono text-indigo-600 dark:text-indigo-300">{selectedExamReview.behavioralReport.avgSecondsPerQuestion} Ø«</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-900">
                      <span className="text-[10px] text-slate-500 block">Ù…Ø¤Ø´Ø± Ø§Ù„Ø¨Ø¯ÙŠÙ‡Ø©</span>
                      <strong className="font-mono text-emerald-600 dark:text-emerald-300">{selectedExamReview.behavioralReport.intuitionScore}/100</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-900">
                      <span className="text-[10px] text-slate-500 block">Ø§Ù„Ø§Ù†Ø¶Ø¨Ø§Ø·</span>
                      <strong className="font-mono text-amber-600 dark:text-amber-300">{selectedExamReview.behavioralReport.focusWarnings === 0 ? 'Ù…Ù…ØªØ§Ø² âœ“' : `${selectedExamReview.behavioralReport.focusWarnings} ØªÙ†Ø¨ÙŠÙ‡`}</strong>
                    </div>
                  </div>
                  {Array.isArray(selectedExamReview.behavioralReport.improvements) && selectedExamReview.behavioralReport.improvements.length > 0 && (
                    <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      ØªÙˆØµÙŠØ© Ø§Ù„ØªØ·ÙˆÙŠØ±: {selectedExamReview.behavioralReport.improvements.join(' â€¢ ')}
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
                              âœ“
                            </span>
                          ) : isPartial ? (
                            <span className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
                              Â½
                            </span>
                          ) : (
                            <span className="w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
                              âœ—
                            </span>
                          )}
                          <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100">
                            Ø§Ù„Ø³Ø¤Ø§Ù„ {rev.questionNumber || (qIdx + 1)}: {rev.questionText}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isCorrect ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 font-black text-[11px] flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>Ø¥Ø¬Ø§Ø¨Ø© ØµØ­ÙŠØ­Ø© ÙˆÙ…Ù…ØªØ§Ø²Ø© âœ“</span>
                            </span>
                          ) : isPartial ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 font-black text-[11px]">
                              Ø¯Ø±Ø¬Ø© Ù…Ø¹ØªÙ…Ø¯Ø© Ù…Ù† Ø§Ù„Ù…Ø¹Ù„Ù… âœ“
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-700 font-black text-[11px] flex items-center gap-1">
                              <XCircle className="w-3.5 h-3.5 text-rose-600" />
                              <span>Ø¥Ø¬Ø§Ø¨Ø© ØºÙŠØ± Ø¯Ù‚ÙŠÙ‚Ø© âœ—</span>
                            </span>
                          )}

                          <span className={`text-xs font-mono font-black px-2.5 py-0.5 rounded-xl text-white ${
                            isCorrect ? 'bg-emerald-600' : isPartial ? 'bg-amber-500' : 'bg-rose-600'
                          }`}>
                            {mEarned} / {mTotal} Ø¯Ø±Ø¬Ø©
                          </span>
                        </div>
                      </div>

                      {/* Answer Section */}
                      {isCorrect ? (
                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border-2 border-emerald-300 dark:border-emerald-700/80 shadow-xs flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 block mb-0.5">
                              Ø¥Ø¬Ø§Ø¨ØªÙƒ Ø§Ù„Ù…Ø³Ø¬Ù„Ø©:
                            </span>
                            <p className="font-black text-xs sm:text-sm text-emerald-800 dark:text-emerald-200">
                              {rev.studentAnswer || '(ØªÙ… Ø§Ø¹ØªÙ…Ø§Ø¯ Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø¨Ù†Ø¬Ø§Ø­)'}
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 text-xs font-black flex items-center gap-1 shrink-0">
                            <span>ØµØ­ÙŠØ­Ø© 100%</span>
                            <span>âœ“</span>
                          </span>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-0.5">
                          {/* Student Wrong Answer in Red */}
                          <div className="p-3 rounded-xl bg-rose-100/70 dark:bg-rose-950/60 border-2 border-rose-300 dark:border-rose-800 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400">Ø¥Ø¬Ø§Ø¨ØªÙƒ Ø§Ù„ØªÙŠ ÙƒØªØ¨ØªÙ‡Ø§:</span>
                              <span className="text-rose-600 font-black text-xs">âœ—</span>
                            </div>
                            <p className="font-black text-xs text-rose-900 dark:text-rose-200">
                              {rev.studentAnswer || '(Ù„Ù… ØªØªÙ… Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø©)'}
                            </p>
                          </div>

                          {/* Model Answer in Green with Check */}
                          <div className="p-3 rounded-xl bg-emerald-100/80 dark:bg-emerald-950/60 border-2 border-emerald-500 dark:border-emerald-600 space-y-1 shadow-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300">Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„Ù†Ù…ÙˆØ°Ø¬ÙŠØ© Ø§Ù„ØµØ­ÙŠØ­Ø©:</span>
                              <span className="text-emerald-600 dark:text-emerald-400 font-black text-xs">âœ“</span>
                            </div>
                            <p className="font-black text-xs text-emerald-950 dark:text-emerald-100">
                              {rev.correctAnswer || (Array.isArray(rev.keywords) ? rev.keywords.join(' / ') : 'â€”')}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Bilingual Explanations */}
                      {(expAr || expEn || generalExp) && (
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                          {expAr && (
                            <div className="p-2.5 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-[11px] text-indigo-950 dark:text-indigo-200">
                              <span className="font-black text-indigo-700 dark:text-indigo-300 ml-1">ðŸ’¡ Ø§Ù„ØªÙˆØ¶ÙŠØ­ Ø¨Ø§Ù„Ø¹Ø±Ø¨ÙŠ:</span>
                              <span>{expAr}</span>
                            </div>
                          )}
                          {expEn && (
                            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-800 dark:text-slate-200" dir="ltr">
                              <span className="font-black text-slate-600 dark:text-slate-400 mr-1">ðŸŒ In English:</span>
                              <span>{expEn}</span>
                            </div>
                          )}
                          {!expAr && !expEn && generalExp && (
                            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800/60 text-[11px] text-slate-700 dark:text-slate-300">
                              <span className="font-black text-indigo-600 ml-1">ðŸ’¡ ØªÙˆØ¬ÙŠÙ‡ Ø§Ù„Ù…Ø¹Ù„Ù… Ù„Ù„ØªØ¹Ù„Ù…:</span>
                              <span>{generalExp}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {rev.trainerNote && (
                        <div className="text-[11px] p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/60 text-amber-900 dark:text-amber-200 font-bold">
                          <span className="ml-1">âœï¸ Ù…Ù„Ø§Ø­Ø¸Ø© Ø§Ù„Ù…Ø¯Ø±Ø¨ Ø¹Ù„Ù‰ Ù‡Ø°Ø§ Ø§Ù„Ø³Ø¤Ø§Ù„:</span>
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
                    ØªÙ… Ø±ØµØ¯ Ù†ØªÙŠØ¬ØªÙƒ Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠØ© ({selectedExamReview.score} Ù…Ù† {selectedExamReview.totalMarks}).
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {selectedExamReview.notes || 'ØªØ³Ù„ÙŠÙ… Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ Ù…Ø¹ØªÙ…Ø¯ Ø¨Ø§Ù„Ù…Ø±ÙƒØ²'}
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
                <span>Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„ØªÙ‚Ø±ÙŠØ±</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedExamReview(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                Ø¥ØºÙ„Ø§Ù‚
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
