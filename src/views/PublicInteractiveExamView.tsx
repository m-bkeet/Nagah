import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Clock,
  Award,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Sparkles,
  Send,
  ArrowRight,
  ArrowLeft,
  Share2,
  Printer,
  RotateCcw,
  Check,
  HelpCircle,
  ShieldCheck,
  Trophy,
  Sun,
  Moon,
  Eye,
  X,
  LayoutGrid
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { audioService } from '../services/audioService';
import { connectLabWebSocket, LabWsConnection } from '../utils/labRealtimeClient';
import { getCurriculumExamQuestions } from '../data/ictCurriculumQuestions';
import { evaluateAnswerByKeywords } from '../utils/examAnswerEvaluator';
import {
  requestPersistentBrowserStorage,
  saveLabExamResultToDevice
} from '../services/laptopLocalStorage';
import {
  getOfflineExamBundle,
  saveOfflineExamBundle,
  gradeExamLocallyFromSealedBundle,
  generateSealedSeed,
  sealExamAnswerKeys
} from '../utils/sealedExamVault';
import { enqueueQuotaItem } from '../services/quotaGatewayService';
import {
  PrintableInteractiveExamPaper,
  buildStandard15MarkPaper,
  detectGradeDisplayInfo,
  isCompletePaperQuestion
} from '../components/exams/PrintableInteractiveExamPaper';
import {
  renderHighlightedQuestionText,
  SmartQuestionTranslationBox,
  ExamPrivacyOverlay
} from '../utils/examKeywordHighlighter';
import {
  localizeExamQuestionsAndMeta,
  translateStudentAnswersForLang,
  mapAnswersToServerCanonical,
  extractQuestionSourceMeta
} from '../utils/bilingualExamTranslator';
import { isArabicTrackGroup } from '../utils/groupHierarchy';

// Seeded PRNG + Fisher-Yates Shuffle for Per-Student Anti-Cheat Ordering
function hashSeedString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle<T>(arr: T[], seedStr: string): T[] {
  const copy = [...arr];
  let seed = hashSeedString(seedStr) || 123456789;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isLikelyEnglish(text?: string): boolean {
  if (!text) return false;
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  const arabic = (text.match(/[\u0600-\u06FF]/g) || []).length;
  return latin > arabic && latin >= 3;
}

interface PublicInteractiveExamViewProps {
  directExamId?: string;
  isPreviewMode?: boolean;
  initialStudentCode?: string;
  onBack?: () => void;
}

export const PublicInteractiveExamView: React.FC<PublicInteractiveExamViewProps> = ({
  directExamId,
  isPreviewMode: isPreviewProp,
  initialStudentCode,
  onBack
}) => {
  // Theme state: defaults to Light Mode (Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„Ù†Ù‡Ø§Ø±ÙŠ Ø§Ù„Ù…Ø±ÙŠØ­)
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('nagah_exam_theme') === 'dark';
  });

  const toggleTheme = () => {
    setIsDarkMode(prev => {
      const next = !prev;
      localStorage.setItem('nagah_exam_theme', next ? 'dark' : 'light');
      return next;
    });
  };

  // Resolve exam ID and preview mode from prop or URL params
  const [examId, setExamId] = useState<string>(() => {
    if (directExamId) return directExamId;
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('examId') || urlParams.get('exam') || urlParams.get('id') || '';
  });

  const isPreviewMode = isPreviewProp || (new URLSearchParams(window.location.search).get('preview') === 'true');

  // Phases: 'lobby' | 'loading' | 'welcome' | 'testing' | 'submitting' | 'result' | 'error'
  const [phase, setPhase] = useState<'lobby' | 'loading' | 'welcome' | 'testing' | 'submitting' | 'result' | 'error'>(() => {
    const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const initialExamId = directExamId || urlParams?.get('examId') || urlParams?.get('exam') || urlParams?.get('id') || '';
    return initialExamId ? 'loading' : 'lobby';
  });
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [pinSearchInput, setPinSearchInput] = useState<string>('');

  // Exam and questions data
  const [examData, setExamData] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [examLang, setExamLang] = useState<'ar' | 'en'>('ar');

  const handleToggleExamLanguage = useCallback((nextLang: 'en' | 'ar') => {
    setExamLang(nextLang);
    setStudentAnswers(prev => translateStudentAnswersForLang(prev, nextLang));
  }, []);

  const localizedExam = useMemo(
    () => localizeExamQuestionsAndMeta(examData, questions, examLang),
    [examData, questions, examLang]
  );
  const displayQuestions = localizedExam.questions;

  // Student identification state
  const [studentCodeInput, setStudentCodeInput] = useState<string>(() => {
    if (isPreviewMode) return 'DEMO-PREVIEW';
    if (initialStudentCode) return initialStudentCode;
    const urlCode = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('code') : '';
    if (urlCode) return urlCode;
    return typeof localStorage !== 'undefined' ? localStorage.getItem('student_session_code') || '' : '';
  });
  const [studentNameInput, setStudentNameInput] = useState<string>(() => {
    if (isPreviewMode) return 'Ù…Ø¹Ø§ÙŠÙ†Ø© ØªØ¬Ø±ÙŠØ¨ÙŠØ©';
    return '';
  });
  const [matchedStudent, setMatchedStudent] = useState<any>(null);
  const [isLookingUp, setIsLookingUp] = useState<boolean>(false);

  // Testing state
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [studentAnswers, setStudentAnswers] = useState<Record<string, string>>({});
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(1800); // 30 mins default
  const [startTime, setStartTime] = useState<number>(0);
  const [confirmUnansweredOpen, setConfirmUnansweredOpen] = useState<boolean>(false);
  const [shuffleActiveBadge, setShuffleActiveBadge] = useState<boolean>(false);
  // Display mode: 'paper' = full official printable sheet, 'step' = one question at a time
  const [examViewMode, setExamViewMode] = useState<'paper' | 'step'>('paper');
  const [showGradedPaperModal, setShowGradedPaperModal] = useState<boolean>(true);
  const [examZoomScale, setExamZoomScale] = useState<number>(1.0);
  const [highlightedPaperQId, setHighlightedPaperQId] = useState<string | null>(null);
  const [draggingStepWord, setDraggingStepWord] = useState<string | null>(null);
  const [privacyModeEnabled, setPrivacyModeEnabled] = useState<boolean>(false);
  const [userExplanationsOpen, setUserExplanationsOpen] = useState<Record<string, boolean>>({});
  const [externalOpenExplanations, setExternalOpenExplanations] = useState<Record<string, boolean>>({});
  const [cheatWarningsCount, setCheatWarningsCount] = useState<number>(0);
  const [showCheatWarningModal, setShowCheatWarningModal] = useState<boolean>(false);
  const [timeNoticeBanner, setTimeNoticeBanner] = useState<{ text: string; isAdd: boolean } | null>(null);
  const [practiceCheckMap, setPracticeCheckMap] = useState<Record<string, { checking?: boolean; isCorrect: boolean; correctAnswer: string; explanation: string; feedback?: string }>>({});
  const [practiceModeOverride, setPracticeModeOverride] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('practiceMode') === '1';
  });
  const isPracticeMode = Boolean(practiceModeOverride || examData?.practiceMode || examData?.policy?.practiceMode);
  const wsConnRef = useRef<LabWsConnection | null>(null);
  const appliedTimeSyncIdsRef = useRef<Set<number>>(new Set());
  const progressThrottleRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timeLeftRef = useRef<number>(1800);
  const questionTimingsRef = useRef<Record<string, number>>({});
  const activeQuestionStartRef = useRef<{ qId: string; enteredAt: number } | null>(null);
  useEffect(() => {
    timeLeftRef.current = timeLeftSeconds;
  }, [timeLeftSeconds]);

  const flushCurrentQuestionTiming = useCallback((nextQId?: string) => {
    const now = Date.now();
    const prev = activeQuestionStartRef.current;
    if (prev && prev.qId && now > prev.enteredAt) {
      const elapsedSec = Math.round(((now - prev.enteredAt) / 1000) * 10) / 10;
      if (elapsedSec > 0 && elapsedSec < 3600) {
        questionTimingsRef.current[prev.qId] = Math.round(((questionTimingsRef.current[prev.qId] || 0) + elapsedSec) * 10) / 10;
      }
    }
    if (nextQId) {
      activeQuestionStartRef.current = { qId: nextQId, enteredAt: now };
    }
  }, []);

  const draftStorageKey = !isPreviewMode && examId
    ? `nagah_exam_draft_${examId}_${String(studentCodeInput || matchedStudent?.code || 'anon').trim().toUpperCase()}`
    : '';

  const buildLiveProgressPayload = useCallback((override?: Partial<{
    status: 'opened' | 'in_progress' | 'submitted';
    answeredCount: number;
    currentQuestion: number;
    timeLeftSeconds: number;
    answersSnapshot: Record<string, string>;
    score: number;
    totalMarks: number;
    percentage: number;
    cheatWarningsCount: number;
  }>) => {
    if (isPreviewMode || !examId) return null;
    const rawCode = String(studentCodeInput || matchedStudent?.code || '').trim().toUpperCase();
    const rawName = String(matchedStudent?.fullName || studentNameInput.trim() || '').trim();
    const code = rawCode || (rawName ? rawName.slice(0, 24).toUpperCase() : '');
    if (!code) return null;
    const rawSnap = override?.answersSnapshot ?? studentAnswers;
    const snap = mapAnswersToServerCanonical(rawSnap, questions);
    const answered = override?.answeredCount ?? Object.keys(snap).filter(k => String(snap[k] || '').trim().length > 0).length;
    return {
      examId,
      studentId: matchedStudent?.id,
      studentCode: code,
      studentName: rawName || code,
      status: override?.status || (phase === 'testing' ? 'in_progress' : phase === 'result' ? 'submitted' : 'opened'),
      answeredCount: answered,
      totalQuestions: questions.length,
      currentQuestion: override?.currentQuestion ?? (currentIndex + 1),
      timeLeftSeconds: override?.timeLeftSeconds ?? timeLeftRef.current,
      answersSnapshot: snap,
      questionOrder: questions.map(q => q.id),
      score: override?.score,
      totalMarks: override?.totalMarks,
      percentage: override?.percentage,
      cheatWarningsCount: override?.cheatWarningsCount ?? cheatWarningsCount
    };
  }, [isPreviewMode, examId, studentCodeInput, matchedStudent, studentNameInput, studentAnswers, phase, questions, currentIndex, cheatWarningsCount]);

  const reportLiveProgress = useCallback((override?: Partial<{
    status: 'opened' | 'in_progress' | 'submitted';
    answeredCount: number;
    currentQuestion: number;
    timeLeftSeconds: number;
    answersSnapshot: Record<string, string>;
    score: number;
    totalMarks: number;
    percentage: number;
    cheatWarningsCount: number;
  }>) => {
    const payload = buildLiveProgressPayload(override);
    if (!payload) return;
    const sentViaWs = wsConnRef.current?.send('student:exam_progress', payload);
    if (!sentViaWs) {
      fetch('/api/lab/exam-progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(() => {});
    }
  }, [buildLiveProgressPayload]);

  const scrollToPaperQuestion = (qId: string) => {
    setHighlightedPaperQId(qId);
    const el = document.getElementById(`paper-q-${qId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.setTimeout(() => {
      setHighlightedPaperQId(prev => (prev === qId ? null : prev));
    }, 1800);
  };

  const [submitErrorBanner, setSubmitErrorBanner] = useState<string>('');
  const handleSubmitExamRef = useRef<(forceSubmit?: boolean) => void>(() => {});

  // Anti-cheat lockdown listener â€” notifies trainer LIVE via zero-quota WebSocket
  useEffect(() => {
    if (phase !== 'testing' || isPreviewMode) return;
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setCheatWarningsCount(prev => {
          const next = prev + 1;
          setShowCheatWarningModal(true);
          reportLiveProgress({ cheatWarningsCount: next });
          return next;
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [phase, isPreviewMode, reportLiveProgress]);

  // Result state
  const [submissionResult, setSubmissionResult] = useState<any>(null);

  // Local Toasts
  const [examToasts, setExamToasts] = useState<Array<{ id: string; text: string; type: 'success' | 'error' | 'info' | 'warning' }>>([]);
  const showExamToast = (text: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4);
    setExamToasts(prev => [...prev, { id, text, type }]);
    setTimeout(() => {
      setExamToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  const [lobbyGradeFilter, setLobbyGradeFilter] = useState<'all' | 'Ø±Ø§Ø¨Ø¹' | 'Ø®Ø§Ù…Ø³' | 'Ø³Ø§Ø¯Ø³' | 'Ø£ÙˆÙ„Ù‰ Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ' | 'Ø¨ÙƒØ§Ù„ÙˆØ±ÙŠØ§'>('all');

  // Default rich public exams curriculum
  const availablePublicExams = [
    {
      id: 'g4_official_paper_15m',
      title: 'Grade 4 ICT (2026/2027) â€” Official 15-Mark Exam Paper (Units 1 & 2)',
      courseName: 'ICT Grade 4 â€” Languages (12 Official Lessons)',
      gradeKey: 'Ø±Ø§Ø¨Ø¹',
      language: 'en' as const,
      durationMinutes: 15,
      totalMarks: 15,
      passingMarks: 8,
      icon: 'ðŸ“„',
      badge: 'Ø§Ù„ØµÙ Ø§Ù„Ø±Ø§Ø¨Ø¹ â€¢ 15 Ø¯Ø±Ø¬Ø©',
      strict15: true,
      paperStyle: 'nagah_official' as const,
      description: 'ÙˆØ±Ù‚Ø© Ø§Ù…ØªØ­Ø§Ù† ÙƒØ§Ù…Ù„Ø© Ø¨Ù†ÙØ³ Ù‚Ø§Ù„Ø¨ Ø§Ù„Ù†Ø¬Ø§Ø­ Ø§Ù„Ø±Ø³Ù…ÙŠ: 4 Ø§Ø®ØªØ± + 4 ØµØ­/Ø®Ø·Ø£ + 4 Ø£ÙƒÙ…Ù„ Ø¨Ø¨Ù†Ùƒ ÙƒÙ„Ù…Ø§Øª + 3 Ø£Ø¬Ø¨ = 15 Ø¯Ø±Ø¬Ø©ØŒ Ù‚Ø§Ø¨Ù„Ø© Ù„Ù„Ø­Ù„ ÙˆØ§Ù„ØªØµØ­ÙŠØ­ Ø§Ù„ÙÙˆØ±ÙŠ ÙˆØ§Ù„Ø·Ø¨Ø§Ø¹Ø© PDF.'
    },
    {
      id: 'g5_official_paper_15m',
      title: 'Grade 5 ICT (2026/2027) â€” Official 15-Mark Exam Paper (Units 1 & 2)',
      courseName: 'ICT Grade 5 â€” Languages (Term 1 Final Review)',
      gradeKey: 'Ø®Ø§Ù…Ø³',
      language: 'en' as const,
      durationMinutes: 15,
      totalMarks: 15,
      passingMarks: 8,
      icon: 'ðŸ“',
      badge: 'Ø§Ù„ØµÙ Ø§Ù„Ø®Ø§Ù…Ø³ â€¢ 15 Ø¯Ø±Ø¬Ø©',
      strict15: true,
      paperStyle: 'nagah_official' as const,
      description: 'ÙˆØ±Ù‚Ø© Ø§Ù…ØªØ­Ø§Ù† Ø§Ù„ØµÙ Ø§Ù„Ø®Ø§Ù…Ø³ Ø§Ù„Ø§Ø¨ØªØ¯Ø§Ø¦ÙŠ Ù„ØºØ§Øª Ø§Ù„Ø±Ø³Ù…ÙŠØ© (15 Ø¯Ø±Ø¬Ø©) Ø¨Ù†Ø¸Ø§Ù… Ø§Ù„Ø£Ù†Ù…Ø§Ø· Ø§Ù„Ø£Ø±Ø¨Ø¹Ø© Ù…Ø¹ Ø¨Ù†Ùƒ ÙƒÙ„Ù…Ø§Øª ÙˆÙ…Ù„Ø®Øµ ØªØµØ­ÙŠØ­ ÙÙˆØ±ÙŠ.'
    },
    {
      id: 'g6_official_paper_15m',
      title: 'Grade 6 ICT (2026/2027) â€” Official 15-Mark Exam Paper (Units 1 & 2)',
      courseName: 'ICT Grade 6 â€” Languages (Term 1 Final Review)',
      gradeKey: 'Ø³Ø§Ø¯Ø³',
      language: 'en' as const,
      durationMinutes: 15,
      totalMarks: 15,
      passingMarks: 8,
      icon: 'ðŸ“˜',
      badge: 'Ø§Ù„ØµÙ Ø§Ù„Ø³Ø§Ø¯Ø³ â€¢ 15 Ø¯Ø±Ø¬Ø©',
      strict15: true,
      paperStyle: 'nagah_official' as const,
      description: 'ÙˆØ±Ù‚Ø© Ø§Ù…ØªØ­Ø§Ù† Ø§Ù„ØµÙ Ø§Ù„Ø³Ø§Ø¯Ø³ Ø§Ù„Ø§Ø¨ØªØ¯Ø§Ø¦ÙŠ Ù„ØºØ§Øª Ø§Ù„Ø±Ø³Ù…ÙŠØ© (15 Ø¯Ø±Ø¬Ø©) Ø´Ø§Ù…Ù„Ø© Ø£Ø³Ø¦Ù„Ø© Ø§Ù„ÙÙ‡Ù… ÙˆØ§Ù„ØªØ·Ø¨ÙŠÙ‚ Ù…Ø¹ ØªØµØ­ÙŠØ­ ÙÙˆØ±ÙŠ ÙˆØ·Ø¨Ø§Ø¹Ø© PDF.'
    },
    {
      id: 'prep1_official_paper_15m',
      title: '1st Prep ICT (2026/2027) â€” Official 15-Mark Model Exam (Lessons 1â€“10)',
      courseName: 'ICT Prep 1 â€” Languages (Term 1 Final Review)',
      gradeKey: 'Ø£ÙˆÙ„Ù‰ Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ',
      language: 'en' as const,
      durationMinutes: 20,
      totalMarks: 15,
      passingMarks: 8,
      icon: 'ðŸ“‹',
      badge: 'ÙˆØ±Ù‚Ø© 15 Ø¯Ø±Ø¬Ø© â€¢ Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ',
      strict15: true,
      paperStyle: 'review_violet' as const,
      description: 'Ù†Ù…ÙˆØ°Ø¬ Ù…Ø±Ø§Ø¬Ø¹Ø© Ù„ÙŠÙ„Ø© Ø§Ù„Ø§Ù…ØªØ­Ø§Ù† Ù„Ù„ØµÙ Ø§Ù„Ø£ÙˆÙ„ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ (10 Ø¯Ø±ÙˆØ³ Ø±Ø³Ù…ÙŠØ©) Ø¨Ù†ÙØ³ Ø§Ù„Ù‚Ø§Ù„Ø¨ Ø§Ù„Ø¨Ù†ÙØ³Ø¬ÙŠ Ù„Ù„Ù…Ø°ÙƒØ±Ø©ØŒ Ù…Ø¹ ØªØµØ­ÙŠØ­ Ø¢Ù„ÙŠ ÙˆØ·Ø¨Ø§Ø¹Ø© ÙØ§Ø±ØºØ© Ø£Ùˆ Ù…ØµØ­Ø­Ø©.'
    },
    {
      id: 'sec2_quick_review_2026',
      title: '2nd Sec Baccalaureate Languages â€” 10-Min Quick Review (Part 1)',
      courseName: 'Programming & AI (Languages 2026/2027)',
      gradeKey: 'Ø¨ÙƒØ§Ù„ÙˆØ±ÙŠØ§',
      language: 'en' as const,
      durationMinutes: 10,
      totalMarks: 60,
      passingMarks: 36,
      icon: 'ðŸš€',
      badge: 'Ù¢ Ø«Ø§Ù†ÙˆÙŠ Ù„ØºØ§Øª (Ù¡Ù  Ø¯Ù‚Ø§Ø¦Ù‚)',
      description: 'Ø§Ø®ØªØ¨Ø§Ø± Ù…Ø±Ø§Ø¬Ø¹Ø© Ø³Ø±ÙŠØ¹ Ù„Ù…Ø¯Ø© 10 Ø¯Ù‚Ø§Ø¦Ù‚ ÙŠØ´Ù…Ù„ Ø§Ù„Ø£Ù†Ù…Ø§Ø· Ø§Ù„Ø£Ø±Ø¨Ø¹Ø© (Choose / True & False / Complete / Answer) Ù…Ø¹ ØªØµØ­ÙŠØ­ Ø¨Ø§Ù„ÙƒÙ„Ù…Ø§Øª Ø§Ù„Ù…ÙØªØ§Ø­ÙŠØ©.'
    },
    {
      id: 'ict_g6_2026',
      title: 'Ø§Ø®ØªØ¨Ø§Ø± ØªÙƒÙ†ÙˆÙ„ÙˆØ¬ÙŠØ§ Ø§Ù„Ù…Ø¹Ù„ÙˆÙ…Ø§Øª ÙˆØ§Ù„Ø§ØªØµØ§Ù„Ø§Øª - Ø§Ù„ØµÙ Ø§Ù„Ø³Ø§Ø¯Ø³ Ø§Ù„Ø§Ø¨ØªØ¯Ø§Ø¦ÙŠ',
      courseName: 'ØªÙƒÙ†ÙˆÙ„ÙˆØ¬ÙŠØ§ Ø§Ù„Ù…Ø¹Ù„ÙˆÙ…Ø§Øª ÙˆØ§Ù„Ø§ØªØµØ§Ù„Ø§Øª ICT',
      gradeKey: 'Ø³Ø§Ø¯Ø³',
      language: 'ar' as const,
      durationMinutes: 30,
      totalMarks: 100,
      passingMarks: 60,
      icon: 'ðŸ’»',
      badge: 'Ø§Ù„Ù…Ù†Ù‡Ø¬ Ø§Ù„Ù…Ø¹ØªÙ…Ø¯ 2026',
      paperStyle: 'nagah_official' as const,
      description: 'Ø§Ø®ØªØ¨Ø§Ø± ØªÙØ§Ø¹Ù„ÙŠ Ø´Ø§Ù…Ù„ ÙŠØºØ·ÙŠ Ù…Ù‡Ø§Ø±Ø§Øª Ø§Ù„Ø­ÙˆØ³Ø¨Ø© Ø§Ù„Ø³Ø­Ø§Ø¨ÙŠØ©ØŒ Ø£Ø¯ÙˆØ§Øª Ø§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ ÙˆØ§Ù„Ø£Ù…Ù† Ø§Ù„Ø±Ù‚Ù…ÙŠ.'
    },
    {
      id: 'ict_g5_2026',
      title: 'Ø§Ø®ØªØ¨Ø§Ø± Ù…Ù‡Ø§Ø±Ø§Øª Ø§Ù„Ø­Ø§Ø³Ø¨ ÙˆØ§Ù„Ø¥Ù†ØªØ±Ù†Øª - Ø§Ù„ØµÙ Ø§Ù„Ø®Ø§Ù…Ø³ Ø§Ù„Ø§Ø¨ØªØ¯Ø§Ø¦ÙŠ',
      courseName: 'ØªÙƒÙ†ÙˆÙ„ÙˆØ¬ÙŠØ§ Ø§Ù„Ù…Ø¹Ù„ÙˆÙ…Ø§Øª ÙˆØ§Ù„Ø§ØªØµØ§Ù„Ø§Øª ICT',
      gradeKey: 'Ø®Ø§Ù…Ø³',
      language: 'ar' as const,
      durationMinutes: 30,
      totalMarks: 100,
      passingMarks: 60,
      icon: 'ðŸŒ',
      badge: 'ØªÙ‚ÙŠÙŠÙ… Ù…Ù‡Ø§Ø±Ø§Øª',
      paperStyle: 'nagah_official' as const,
      description: 'ØªÙ‚ÙŠÙŠÙ… Ø´Ø§Ù…Ù„ Ø¹Ù„Ù‰ Ø£Ø¯ÙˆØ§Øª Ù…Ø¹Ø§Ù„Ø¬Ø© Ø§Ù„ÙƒÙ„Ù…Ø§ØªØŒ Ø§Ù„Ø¬Ø¯Ø§ÙˆÙ„ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠØ©ØŒ ÙˆØ§Ù„Ø¨Ø­Ø« Ø§Ù„Ø¢Ù…Ù† Ø¹Ù„Ù‰ Ø´Ø¨ÙƒØ© Ø§Ù„Ø¥Ù†ØªØ±Ù†Øª.'
    },
    {
      id: 'ict_g4_2026',
      title: 'Ø§Ø®ØªØ¨Ø§Ø± Ø£Ø³Ø§Ø³ÙŠØ§Øª Ø§Ù„ØªÙƒÙ†ÙˆÙ„ÙˆØ¬ÙŠØ§ ÙˆØ§Ù„ØªØ·Ø¨ÙŠÙ‚Ø§Øª - Ø§Ù„ØµÙ Ø§Ù„Ø±Ø§Ø¨Ø¹ Ø§Ù„Ø§Ø¨ØªØ¯Ø§Ø¦ÙŠ',
      courseName: 'ØªÙƒÙ†ÙˆÙ„ÙˆØ¬ÙŠØ§ Ø§Ù„Ù…Ø¹Ù„ÙˆÙ…Ø§Øª ÙˆØ§Ù„Ø§ØªØµØ§Ù„Ø§Øª ICT',
      gradeKey: 'Ø±Ø§Ø¨Ø¹',
      language: 'ar' as const,
      durationMinutes: 25,
      totalMarks: 100,
      passingMarks: 60,
      icon: 'ðŸ–¥ï¸',
      badge: 'ØªØ­Ø¯ÙŠ Ø§Ù„Ø·Ù„Ø§Ø¨',
      paperStyle: 'nagah_official' as const,
      description: 'Ø§Ø®ØªØ¨Ø§Ø± ØªÙØ§Ø¹Ù„ÙŠ Ù…Ù…ØªØ¹ ÙÙŠ Ù…ÙƒÙˆÙ†Ø§Øª Ø§Ù„Ø­Ø§Ø³ÙˆØ¨ ÙˆÙˆØ­Ø¯Ø§Øª Ø§Ù„Ø¥Ø¯Ø®Ø§Ù„ ÙˆØ§Ù„Ø¥Ø®Ø±Ø§Ø¬ ÙˆÙ…Ù‡Ø§Ø±Ø§Øª Ø§Ù„Ø±Ø³Ø§Ù… ÙˆØ§Ù„ØªÙ†Ø³ÙŠÙ‚.'
    },
    {
      id: 'general_tech_quiz',
      title: 'Ù…Ø³Ø§Ø¨Ù‚Ø© Ø§Ù„ØªØ­Ø¯ÙŠ Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠØ© ÙÙŠ ØªÙƒÙ†ÙˆÙ„ÙˆØ¬ÙŠØ§ Ø§Ù„Ù…Ø³ØªÙ‚Ø¨Ù„ ÙˆØ§Ù„Ø¨Ø±Ù…Ø¬Ø©',
      courseName: 'Ø§Ù„Ù…Ù‡Ø§Ø±Ø§Øª Ø§Ù„Ø±Ù‚Ù…ÙŠØ© Ø§Ù„Ù…ØªÙ‚Ø¯Ù…Ø©',
      gradeKey: 'Ø³Ø§Ø¯Ø³',
      language: 'ar' as const,
      durationMinutes: 20,
      totalMarks: 50,
      passingMarks: 30,
      icon: 'âš¡',
      badge: 'ØªØ­Ø¯ÙŠ Ù…Ø¨Ø§Ø´Ø±',
      description: 'Ù…Ø³Ø§Ø¨Ù‚Ø© Ø­ÙŠØ© Ù„Ù„Ù…ØªØ¯Ø±Ø¨ÙŠÙ† Ù„Ù‚ÙŠØ§Ø³ Ø³Ø±Ø¹Ø© Ø§Ù„Ø¨Ø¯ÙŠÙ‡Ø© ÙˆØ§Ù„Ù…Ù‡Ø§Ø±Ø§Øª Ø§Ù„ØªÙ‚Ù†ÙŠØ© Ù…Ø¹ Ø¥ØµØ¯Ø§Ø± Ø´Ù‡Ø§Ø¯Ø© ÙÙˆØ±ÙŠØ©.'
    }
  ];

  const handleSelectLobbyExam = (exam: typeof availablePublicExams[0]) => {
    const search = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const lessonParam = search?.get('lessonId') || undefined;
    const unitParam = search?.get('unit') ? Number(search.get('unit')) : undefined;
    const rawPool = getCurriculumExamQuestions(exam.gradeKey, exam.language || 'ar', exam.id, {
      lessonId: lessonParam,
      unitNumber: unitParam,
      questionCount: (exam as any).strict15 ? 40 : undefined
    });
    let loadedQuestions = rawPool;
    let computedMarks = rawPool.reduce((acc, q) => acc + (Number(q.marks) || 5), 0) || exam.totalMarks;
    if ((exam as any).strict15) {
      const sheet = buildStandard15MarkPaper(rawPool, { strict15: true, unitFilter: unitParam });
      loadedQuestions = [
        ...sheet.choose,
        ...sheet.trueFalse,
        ...sheet.complete,
        ...sheet.answer
      ].map(q => ({ ...q, marks: 1 })) as any[];
      computedMarks = loadedQuestions.length || 15;
    }
    const sealedSeed = generateSealedSeed();
    const sealedAnswerBundle = sealExamAnswerKeys(exam.id, sealedSeed, loadedQuestions);
    const examObj = {
      id: exam.id,
      title: exam.title,
      courseName: exam.courseName,
      gradeLabel:
        exam.gradeKey === 'Ø±Ø§Ø¨Ø¹'
          ? '4'
          : exam.gradeKey === 'Ø®Ø§Ù…Ø³'
          ? '5'
          : exam.gradeKey === 'Ø³Ø§Ø¯Ø³'
          ? '6'
          : exam.gradeKey === 'Ø£ÙˆÙ„Ù‰ Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ'
          ? 'Prep 1'
          : exam.gradeKey,
      durationMinutes: exam.durationMinutes,
      totalMarks: computedMarks,
      passingMarks: Math.round(computedMarks * 0.55),
      language: exam.language,
      strict15: Boolean((exam as any).strict15),
      paperStyle: (exam as any).paperStyle || 'nagah_official',
      ...(sealedAnswerBundle ? { sealedSeed, sealedAnswerBundle } : {}),
      instructions:
        exam.language === 'en'
          ? 'Answer all 4 question types (Choose, True/False, Complete, Answer). Short essays are graded by Answer Keys regardless of grammar phrasing.'
          : 'ÙŠØ±Ø¬Ù‰ Ù‚Ø±Ø§Ø¡Ø© ÙƒÙ„ Ø³Ø¤Ø§Ù„ Ø¨Ø¹Ù†Ø§ÙŠØ© ÙˆØ§Ø®ØªÙŠØ§Ø± Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„ØµØ­ÙŠØ­Ø© Ù‚Ø¨Ù„ Ø§Ù†ØªÙ‡Ø§Ø¡ Ø§Ù„ÙˆÙ‚Øª.'
    };
    const sanitizedClientQs = loadedQuestions.map((q: any) => {
      if (isPreviewMode) return q;
      const { correctAnswer: _ca, modelAnswer: _ma, expectedAnswer: _ea, answer: _a, ...rest } = q || {};
      return rest;
    });
    saveOfflineExamBundle(examObj, loadedQuestions).catch(() => {});
    setExamId(exam.id);
    setExamData(examObj);
    setQuestions(sanitizedClientQs);
    setExamLang(
      isArabicTrackGroup(`${(exam as any).groupName || ''} ${exam.title || ''}`)
        ? 'ar'
        : exam.language === 'en'
        ? 'en'
        : 'ar'
    );
    setExamViewMode((exam as any).strict15 ? 'paper' : 'paper');
    setTimeLeftSeconds(exam.durationMinutes * 60);
    setPhase('welcome');
  };

  const handlePinSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pin = pinSearchInput.trim();
    if (!pin) return;
    setExamId(pin);
  };

  // Safe navigation back / close
  const handleClose = () => {
    if (phase !== 'lobby' && !directExamId && !new URLSearchParams(window.location.search).get('examId')) {
      setPhase('lobby');
      return;
    }
    if (onBack) {
      onBack();
    } else if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = '/';
    }
  };

  // Load Exam Data on mount or when examId changes
  useEffect(() => {
    if (!examId) {
      setPhase('lobby');
      return;
    }

    const applyLoadedExamState = (rawExam: any, rawQs: any[]) => {
      setExamData(rawExam);
      const duration = Number(rawExam.durationMinutes) || 30;
      setTimeLeftSeconds(duration * 60);
      setQuestions(rawQs);
      const hasArabicScript = /[\u0600-\u06FF]/.test(
        String(rawExam.title || '') + ' ' + String(rawQs?.[0]?.questionText || '')
      );
      const isArTrack = isArabicTrackGroup(
        `${rawExam.groupName || ''} ${rawExam.title || ''} ${(rawExam as any).courseName || ''}`
      );
      const detectedLang: 'ar' | 'en' = isArTrack
        ? 'ar'
        : rawExam.language === 'en'
        ? 'en'
        : rawExam.language === 'ar'
        ? 'ar'
        : hasArabicScript
        ? 'ar'
        : 'en';
      setExamLang(detectedLang);
      setPhase('welcome');
    };

    const loadExam = async () => {
      setPhase('loading');
      const cachedBundle = await getOfflineExamBundle(examId).catch(() => null);
      try {
        const res = await api.getPublicExam(examId);
        if (res.success && res.exam) {
          let loadedQuestions = res.questions || [];
          if ((!loadedQuestions || loadedQuestions.length === 0) && Array.isArray(cachedBundle?.questions) && cachedBundle.questions.length > 0) {
            loadedQuestions = cachedBundle.questions;
          }
          if (!loadedQuestions || loadedQuestions.length === 0) {
            const tRaw = [res.exam.title, res.exam.gradeLabel, res.exam.grade, res.exam.courseName, res.exam.groupName].filter(Boolean).join(' ');
            const tLower = tRaw.toLowerCase();
            const isSec2 = /sec\s*2|2nd\s*sec|Ø¨ÙƒØ§Ù„ÙˆØ±ÙŠØ§|Ø¨ÙƒÙ„ÙˆØ±ÙŠØ§|Ø«Ø§Ù†ÙŠ\s*Ø«Ø§Ù†ÙˆÙŠ|ØªØ§Ù†ÙŠØ©\s*Ø«Ø§Ù†ÙˆÙŠ|s2/.test(tLower);
            const isSec1 = /sec\s*1|1st\s*sec|Ø£ÙˆÙ„\s*Ø«Ø§Ù†ÙˆÙŠ|Ø§ÙˆÙ„Ù‰\s*Ø«Ø§Ù†ÙˆÙŠ|Ø£ÙˆÙ„Ù‰\s*Ø«Ø§Ù†ÙˆÙŠ|s1|qureo/.test(tLower);
            const isLang = isSec2 || isSec1 || tLower.includes('lang') || tLower.includes('Ù„ØºØ§Øª') || tLower.includes('english');
            const isPrep3 = /prep\s*3|3rd\s*prep|Ø«Ø§Ù„Ø«\s*[Ø¥Ø§]Ø¹Ø¯Ø§Ø¯ÙŠ|ØªØ§Ù„ØªØ©\s*[Ø¥Ø§]Ø¹Ø¯Ø§Ø¯ÙŠ|p3/.test(tLower);
            const isPrep2 = /prep\s*2|2nd\s*prep|Ø«Ø§Ù†ÙŠ\s*[Ø¥Ø§]Ø¹Ø¯Ø§Ø¯ÙŠ|ØªØ§Ù†ÙŠØ©\s*[Ø¥Ø§]Ø¹Ø¯Ø§Ø¯ÙŠ|p2/.test(tLower);
            const isPrep = isPrep3 || isPrep2 || /prep\s*1|1st\s*prep|[Ø¥Ø§]Ø¹Ø¯Ø§Ø¯ÙŠ|prep/.test(tLower);
            const isG6 = /grade\s*6|primary\s*6|ict\s*-?\s*6|\bg6\b|Ø³Ø§Ø¯Ø³|Ø³Ø§ØªØ©/.test(tLower);
            const isG5 = /grade\s*5|primary\s*5|ict\s*-?\s*5|\bg5\b|Ø®Ø§Ù…Ø³|Ø®Ø§Ù…Ø³Ø©/.test(tLower);
            const isG4 = /grade\s*4|primary\s*4|ict\s*-?\s*4|\bg4\b|Ø±Ø§Ø¨Ø¹|Ø±Ø§Ø¨Ø¹Ø©/.test(tLower);
            const gradeKey = isSec2
              ? 'Ø¨ÙƒØ§Ù„ÙˆØ±ÙŠØ§'
              : isSec1
              ? 'Ø£ÙˆÙ„Ù‰ Ø«Ø§Ù†ÙˆÙŠ'
              : isPrep3
              ? 'Ø«Ø§Ù„Ø« Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ'
              : isPrep2
              ? 'Ø«Ø§Ù†ÙŠ Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ'
              : isPrep
              ? 'Ø£ÙˆÙ„Ù‰ Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ'
              : isG6
              ? 'Ø³Ø§Ø¯Ø³'
              : isG5
              ? 'Ø®Ø§Ù…Ø³'
              : isG4
              ? 'Ø±Ø§Ø¨Ø¹'
              : 'Ø³Ø§Ø¯Ø³';
            loadedQuestions = getCurriculumExamQuestions(gradeKey, isLang ? 'en' : 'ar', examId);
          }

          // Hydrate any missing Arabic translation or sealed bundle from cached offline vault
          const cachedQMap = new Map<string, any>();
          if (Array.isArray(cachedBundle?.questions)) {
            cachedBundle.questions.forEach((cq: any) => {
              if (cq?.id) cachedQMap.set(String(cq.id), cq);
            });
          }
          const enrichedQuestions = loadedQuestions.map((q: any) => {
            const cachedQ = q?.id ? cachedQMap.get(String(q.id)) : null;
            return {
              ...q,
              ...(q?.questionTranslationAr || cachedQ?.questionTranslationAr
                ? { questionTranslationAr: q?.questionTranslationAr || cachedQ?.questionTranslationAr }
                : {})
            };
          });

          const mergedExam = {
            ...res.exam,
            sealedAnswerBundle: res.exam.sealedAnswerBundle || cachedBundle?.exam?.sealedAnswerBundle,
            sealedSeed: res.exam.sealedSeed || cachedBundle?.exam?.sealedSeed
          };

          // Persist sanitized questions + sealed answer keys locally for instant offline submit & next load
          saveOfflineExamBundle(mergedExam, enrichedQuestions).catch(() => {});

          const safeQuestionsForState = enrichedQuestions.map((q: any) => {
            if (isPreviewMode) return q;
            const { correctAnswer: _ca, modelAnswer: _ma, expectedAnswer: _ea, answer: _a, ...rest } = q || {};
            return rest;
          });

          applyLoadedExamState(mergedExam, safeQuestionsForState);
        } else if (cachedBundle?.exam && Array.isArray(cachedBundle.questions) && cachedBundle.questions.length > 0) {
          applyLoadedExamState(cachedBundle.exam, cachedBundle.questions);
        } else {
          const matched = availablePublicExams.find(e => e.id === examId);
          if (matched) {
            handleSelectLobbyExam(matched);
          } else {
            setErrorMessage((res as any)?.error || `Ø¹Ø°Ø±Ø§Ù‹ØŒ Ù„Ù… ÙŠØªÙ… Ø§Ù„Ø¹Ø«ÙˆØ± Ø¹Ù„Ù‰ Ø§Ø®ØªØ¨Ø§Ø± Ø¨Ù‡Ø°Ø§ Ø§Ù„ÙƒÙˆØ¯ (${examId}). ÙŠØ±Ø¬Ù‰ Ø§Ù„ØªØ£ÙƒØ¯ Ù…Ù† Ø§Ù„Ø±Ø§Ø¨Ø· Ø£Ùˆ Ø§Ø®ØªÙŠØ§Ø± Ø§Ø®ØªØ¨Ø§Ø± Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø©.`);
            setPhase('error');
          }
        }
      } catch (err: any) {
        console.error('Error loading public exam:', err);
        if (cachedBundle?.exam && Array.isArray(cachedBundle.questions) && cachedBundle.questions.length > 0) {
          applyLoadedExamState(cachedBundle.exam, cachedBundle.questions);
          return;
        }
        const matched = availablePublicExams.find(e => e.id === examId);
        if (matched) {
          handleSelectLobbyExam(matched);
        } else {
          setErrorMessage('ØªØ¹Ø°Ø± Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ø§Ù„Ø®Ø§Ø¯Ù… Ù„ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±. ÙŠØ±Ø¬Ù‰ Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø§ØªØµØ§Ù„ Ø§Ù„Ø¥Ù†ØªØ±Ù†Øª ÙˆØ§Ù„Ù…Ø­Ø§ÙˆÙ„Ø© Ù…Ø¬Ø¯Ø¯Ø§Ù‹.');
          setPhase('error');
        }
      }
    };

    loadExam();
  }, [examId]);

  // Lookup student by code with debounce
  useEffect(() => {
    if (isPreviewMode) return;
    const code = studentCodeInput.trim();
    if (!code || code.length < 2) {
      setMatchedStudent(null);
      return;
    }

    setIsLookingUp(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.lookupPublicTrainee(code);
        if ((res?.found || (res as any)?.success) && res?.trainee) {
          setMatchedStudent(res.trainee);
          setStudentNameInput(res.trainee.fullName || res.trainee.name || '');
        } else {
          setMatchedStudent(null);
        }
      } catch (e) {
        setMatchedStudent(null);
      } finally {
        setIsLookingUp(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [studentCodeInput, isPreviewMode]);

  // Refs to prevent tearing down the live exam WebSocket on every keystroke
  const liveExamStudentRef = useRef<{ code: string; name: string; id: string; title: string }>({
    code: '',
    name: '',
    id: '',
    title: 'Ø§Ø®ØªØ¨Ø§Ø± ØªÙØ§Ø¹Ù„ÙŠ'
  });
  liveExamStudentRef.current = {
    code: String(studentCodeInput || matchedStudent?.code || '').trim(),
    name: String(matchedStudent?.fullName || studentNameInput || '').trim(),
    id: String(matchedStudent?.id || '').trim(),
    title: String(examData?.title || 'Ø§Ø®ØªØ¨Ø§Ø± ØªÙØ§Ø¹Ù„ÙŠ')
  };

  // Real-time zero-quota LAN WebSocket for live timer updates (+5m / -2m) & progress sync
  useEffect(() => {
    if (isPreviewMode || !examId) return;
    const initCode = liveExamStudentRef.current.code.toUpperCase();
    const initName = liveExamStudentRef.current.name;
    const conn = connectLabWebSocket({
      role: 'student',
      studentCode: initCode || undefined,
      studentName: initName || undefined,
      onEvent: (event, data) => {
        if (event === 'lab:exam_time_update' && data) {
          const targetExamId = String(data.examId || '').trim();
          if (targetExamId && targetExamId !== String(examId)) return;
          const syncId = Number(data.syncId || data.ts || 0);
          if (syncId && appliedTimeSyncIdsRef.current.has(syncId)) return;
          if (syncId) appliedTimeSyncIdsRef.current.add(syncId);
          const deltaMin = Number(data.deltaMinutes || 0);
          if (!deltaMin) return;
          setTimeLeftSeconds(prev => Math.max(10, prev + deltaMin * 60));
          try { audioService.playChime(); } catch {}
          setTimeNoticeBanner({
            isAdd: deltaMin > 0,
            text:
              deltaMin > 0
                ? `â±ï¸ Ø£Ø¶Ø§Ù Ø§Ù„Ù…Ø¯Ø±Ø¨ +${deltaMin} ${deltaMin === 1 ? 'Ø¯Ù‚ÙŠÙ‚Ø©' : 'Ø¯Ù‚Ø§Ø¦Ù‚'} Ø¥Ø¶Ø§ÙÙŠØ© Ù„Ù„Ø§Ø®ØªØ¨Ø§Ø±!`
                : `â±ï¸ ØªÙ… ØªÙ‚Ù„ÙŠÙ„ ÙˆÙ‚Øª Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø¨Ù…Ù‚Ø¯Ø§Ø± ${Math.abs(deltaMin)} ${Math.abs(deltaMin) === 1 ? 'Ø¯Ù‚ÙŠÙ‚Ø©' : 'Ø¯Ù‚Ø§Ø¦Ù‚'}`
          });
          window.setTimeout(() => setTimeNoticeBanner(null), 5500);
        } else if (event === 'lab:exam_grade_updated' && data) {
          const targetExamId = String(data.examId || '').trim();
          if (targetExamId && targetExamId !== String(examId)) return;
          const updCode = String(data.traineeCode || '').trim().toUpperCase();
          const updId = String(data.traineeId || '').trim().toUpperCase();
          const myCode = liveExamStudentRef.current.code.toUpperCase();
          const myId = liveExamStudentRef.current.id.toUpperCase();
          const isMatch = (updCode && myCode && updCode === myCode) || (updId && myId && updId === myId);
          if (!isMatch) return;
          setSubmissionResult((prev: any) => {
            if (!prev) return prev;
            return {
              ...prev,
              score: data.score,
              totalMarks: data.totalMarks,
              percentage: data.percentage,
              rating: data.rating,
              bonusMarks: data.bonusMarks || 0,
              bonusNote: data.bonusNote || '',
              trainerEvaluation: data.trainerEvaluation || prev.trainerEvaluation || '',
              updatedByTrainer: true,
              answerReview: Array.isArray(data.answerReview) && data.answerReview.length > 0 ? data.answerReview : prev.answerReview
            };
          });
          try {
            const raw = localStorage.getItem('nagah_saved_exam_results_v1');
            if (raw) {
              const parsed = JSON.parse(raw);
              if (Array.isArray(parsed)) {
                localStorage.setItem(
                  'nagah_saved_exam_results_v1',
                  JSON.stringify(
                    parsed.map((item: any) =>
                      String(item?.examId) === String(examId)
                        ? {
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
                          }
                        : item
                    )
                  )
                );
              }
            }
          } catch {}
          saveLabExamResultToDevice({
            examId,
            examTitle: liveExamStudentRef.current.title,
            traineeCode: liveExamStudentRef.current.code,
            traineeName: liveExamStudentRef.current.name || 'Ø·Ø§Ù„Ø¨',
            savedAt: new Date().toISOString(),
            result: {
              score: data.score,
              totalMarks: data.totalMarks,
              percentage: data.percentage,
              rating: data.rating,
              bonusMarks: data.bonusMarks || 0,
              bonusNote: data.bonusNote || '',
              trainerEvaluation: data.trainerEvaluation || '',
              updatedByTrainer: true,
              answerReview: Array.isArray(data.answerReview) ? data.answerReview : []
            }
          }).catch(() => {});
          try { audioService.playStarSuccess(); } catch {}
        } else if ((event === 'lab:external_activity' || event === 'lab:init') && data) {
          const ext = event === 'lab:init' ? data.externalActivity : data;
          if (ext && String(ext.examId || '') === String(examId)) {
            setPracticeModeOverride(Boolean(ext.practiceMode));
          }
        } else if (event === 'lab:question_hint' && data) {
          const targetExamId = String(data.examId || '').trim();
          if (!targetExamId || targetExamId === String(examId)) {
            const qId = String(data.questionId || '');
            if (qId) {
              setUserExplanationsOpen(prev => ({ ...prev, [qId]: true }));
              setExternalOpenExplanations(prev => ({ ...prev, [qId]: true }));
            }
            try { audioService.playChime(); } catch {}
            setTimeNoticeBanner({
              isAdd: true,
              text: `ðŸ’¡ Ø£Ø±Ø³Ù„ Ø§Ù„Ù…Ø¯Ø±Ø¨ ØªÙˆØ¶ÙŠØ­Ø§Ù‹ Ù„Ù„Ø³Ø¤Ø§Ù„ ${data.questionNumber ? `#${data.questionNumber}` : ''}: "${data.hintText || 'Ø§Ø¶ØºØ· Ø¹Ù„Ù‰ Ø²Ø± Ø§Ù„ØªÙˆØ¶ÙŠØ­ Ù„Ù…Ø´Ø§Ù‡Ø¯Ø© Ù…ÙØªØ§Ø­ Ø§Ù„Ø­Ù„'}"`
            });
            window.setTimeout(() => setTimeNoticeBanner(null), 8000);
          }
        }
      }
    });
    wsConnRef.current = conn;
    return () => {
      conn.close();
      wsConnRef.current = null;
    };
  }, [isPreviewMode, examId]);

  // Dynamically identify student over the already-open stable WebSocket (debounced, never reconnects)
  useEffect(() => {
    if (isPreviewMode || !examId) return;
    const code = String(matchedStudent?.code || studentCodeInput || '').trim().toUpperCase();
    const name = String(matchedStudent?.fullName || studentNameInput || '').trim();
    if (!code && !name) return;
    const t = window.setTimeout(() => {
      wsConnRef.current?.send('student:identify', {
        studentCode: code || undefined,
        studentName: name || undefined
      });
    }, 350);
    return () => window.clearTimeout(t);
  }, [isPreviewMode, examId, matchedStudent?.code, matchedStudent?.fullName, studentCodeInput, studentNameInput]);

  // Restore saved draft from localStorage OR server checkpoint on reload/power-cut recovery
  const draftRestoredRef = useRef<boolean>(false);
  const serverRestoreCheckedKeyRef = useRef<string>('');
  useEffect(() => {
    if (isPreviewMode || !examId || questions.length === 0) return;
    if (phase !== 'welcome') return;

    let localAnsweredCount = 0;
    if (!draftRestoredRef.current && draftStorageKey) {
      try {
        const raw = sessionStorage.getItem(draftStorageKey) || localStorage.getItem(draftStorageKey);
        if (raw) {
          const draft = JSON.parse(raw);
          if (draft && draft.savedAt && Date.now() - Number(draft.savedAt) <= 12 * 60 * 60 * 1000) {
            if (draft.answers && typeof draft.answers === 'object' && Object.keys(draft.answers).length > 0) {
              localAnsweredCount = Object.values(draft.answers).filter(v => String(v || '').trim().length > 0).length;
              draftRestoredRef.current = true;
              setStudentAnswers(draft.answers);
              if (Number.isFinite(Number(draft.timeLeftSeconds)) && Number(draft.timeLeftSeconds) > 5) {
                setTimeLeftSeconds(Number(draft.timeLeftSeconds));
              }
              if (Number.isFinite(Number(draft.currentIndex))) {
                setCurrentIndex(Math.max(0, Math.min(questions.length - 1, Number(draft.currentIndex))));
              }
              if (draft.examViewMode === 'paper' || draft.examViewMode === 'step') {
                setExamViewMode(draft.examViewMode);
              }
              setStartTime(Number(draft.startTime) || Date.now());
              setPhase('testing');
              showExamToast('ØªÙ… Ø§Ø³ØªØ±Ø¬Ø§Ø¹ Ø¥Ø¬Ø§Ø¨Ø§ØªÙƒ ÙˆÙˆÙ‚ØªÙƒ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ù…Ù† Ø¢Ø®Ø± Ù†Ù‚Ø·Ø© ØªÙˆÙ‚ÙØª Ø¹Ù†Ø¯Ù‡Ø§ âœ…', 'success');
            }
          }
        }
      } catch {}
    }

    const code = String(studentCodeInput || matchedStudent?.code || '').trim().toUpperCase();
    const restoreCheckKey = `${examId}::${code}`;
    if (!code || code.length < 2 || serverRestoreCheckedKeyRef.current === restoreCheckKey) return;
    serverRestoreCheckedKeyRef.current = restoreCheckKey;

    fetch(`/api/lab/exam-progress/restore?examId=${encodeURIComponent(examId)}&studentCode=${encodeURIComponent(code)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const srv = data?.restored;
        if (!srv || srv.status === 'submitted' || !srv.answersSnapshot) return;
        const srvAnswers = srv.answersSnapshot as Record<string, string>;
        const srvAnsweredCount = Object.values(srvAnswers).filter(v => String(v || '').trim().length > 0).length;
        if (srvAnsweredCount <= localAnsweredCount || srvAnsweredCount === 0) return;

        draftRestoredRef.current = true;
        setStudentAnswers((prev) => ({ ...srvAnswers, ...prev }));
        if (Number.isFinite(Number(srv.timeLeftSeconds)) && Number(srv.timeLeftSeconds) > 10) {
          setTimeLeftSeconds(Number(srv.timeLeftSeconds));
        }
        if (Number.isFinite(Number(srv.currentQuestion)) && srv.currentQuestion >= 1) {
          setCurrentIndex(Math.max(0, Math.min(questions.length - 1, Number(srv.currentQuestion) - 1)));
        }
        setStartTime(Number(srv.startedAt) || Date.now());
        setPhase('testing');
        showExamToast(`ØªÙ… Ø§Ø³ØªØ¹Ø§Ø¯Ø© ${srvAnsweredCount} Ø¥Ø¬Ø§Ø¨Ø© Ù…Ù† Ø§Ù„Ø®Ø§Ø¯Ù… ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ (Ø­ØªÙ‰ Ø¨Ø¹Ø¯ Ø§Ù†Ù‚Ø·Ø§Ø¹ Ø§Ù„Ø§ØªØµØ§Ù„/Ø§Ù„ØªØ­Ø¯ÙŠØ«) âœ…`, 'success');
      })
      .catch(() => {});
  }, [isPreviewMode, examId, draftStorageKey, questions.length, phase, studentCodeInput, matchedStudent?.code]);

  // Auto-save local draft while solving to sessionStorage + localStorage (throttled so 1s timer ticks never stutter!)
  const draftSaveTimerRef = useRef<number>(0);
  useEffect(() => {
    if (isPreviewMode || !draftStorageKey || phase !== 'testing') return;
    try {
      const payloadStr = JSON.stringify({
        answers: studentAnswers,
        timeLeftSeconds: timeLeftRef.current,
        currentIndex,
        examViewMode,
        startTime,
        savedAt: Date.now()
      });
      sessionStorage.setItem(draftStorageKey, payloadStr);
      localStorage.setItem(draftStorageKey, payloadStr);
    } catch {}
  }, [isPreviewMode, draftStorageKey, phase, studentAnswers, currentIndex, examViewMode, startTime]);

  useEffect(() => {
    if (isPreviewMode || !draftStorageKey || phase !== 'testing') return;
    const now = Date.now();
    if (now - draftSaveTimerRef.current < 5000) return;
    draftSaveTimerRef.current = now;
    try {
      const payloadStr = JSON.stringify({
        answers: studentAnswers,
        timeLeftSeconds,
        currentIndex,
        examViewMode,
        startTime,
        savedAt: now
      });
      sessionStorage.setItem(draftStorageKey, payloadStr);
      localStorage.setItem(draftStorageKey, payloadStr);
    } catch {}
  }, [isPreviewMode, draftStorageKey, phase, timeLeftSeconds]);

  // Throttled live progress report to trainer + auto-save checkpoint on server
  useEffect(() => {
    if (isPreviewMode || !examId) return;
    if (phase !== 'welcome' && phase !== 'testing') return;
    if (progressThrottleRef.current) clearTimeout(progressThrottleRef.current);
    progressThrottleRef.current = setTimeout(() => {
      reportLiveProgress();
    }, 350);
    return () => {
      if (progressThrottleRef.current) clearTimeout(progressThrottleRef.current);
    };
  }, [isPreviewMode, examId, phase, studentAnswers, currentIndex, reportLiveProgress]);

  // Guaranteed sendBeacon flush on tab close / refresh / browser exit so zero progress is ever lost
  useEffect(() => {
    if (isPreviewMode || !examId || phase !== 'testing') return;
    const flushNow = () => {
      try {
        const payload = buildLiveProgressPayload({ status: 'in_progress' });
        if (!payload) return;
        const bodyStr = JSON.stringify(payload);
        if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
          navigator.sendBeacon('/api/lab/exam-progress', new Blob([bodyStr], { type: 'application/json' }));
        } else {
          fetch('/api/lab/exam-progress', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: bodyStr,
            keepalive: true
          }).catch(() => {});
        }
      } catch {}
    };
    window.addEventListener('pagehide', flushNow);
    window.addEventListener('beforeunload', flushNow);
    return () => {
      window.removeEventListener('pagehide', flushNow);
      window.removeEventListener('beforeunload', flushNow);
    };
  }, [isPreviewMode, examId, phase, buildLiveProgressPayload]);

  // Periodic lightweight heartbeat while solving (15s on LAN / 25s on Cloud so trainer always sees live question progress)
  useEffect(() => {
    if (isPreviewMode || !examId || phase !== 'testing') return;
    const isVercelHost =
      typeof window !== 'undefined' && /(^|\.)Cloud\.app$/i.test(window.location.hostname || '');
    const intervalMs = isVercelHost ? 25000 : 15000;
    const hb = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      reportLiveProgress({ status: 'in_progress' });
    }, intervalMs);
    return () => clearInterval(hb);
  }, [isPreviewMode, examId, phase, reportLiveProgress]);

  // Countdown Timer
  useEffect(() => {
    if (phase !== 'testing') return;

    const interval = setInterval(() => {
      setTimeLeftSeconds(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          handleSubmitExamRef.current(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [phase]);

  // Start Exam (Apply per-student Anti-Cheat Randomization for questions & MCQ options)
  const handleStartExam = () => {
    const code = studentCodeInput.trim();
    const name = (matchedStudent?.fullName || studentNameInput).trim();

    if (!code && !name && !isPreviewMode) {
      showExamToast('ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ Ø£Ùˆ Ø§Ø³Ù…Ùƒ Ù„Ù„Ø¨Ø¯Ø¡ ÙÙŠ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±.', 'warning');
      return;
    }

    if (code && !isPreviewMode) {
      localStorage.setItem('student_session_code', code);
    }

    const policy = examData?.policy || { shuffleQuestions: false, shuffleOptions: false };
    const shouldShuffleQuestions = policy.shuffleQuestions === true;
    const shouldShuffleOptions = policy.shuffleOptions === true;

    if ((shouldShuffleQuestions || shouldShuffleOptions) && !isPreviewMode && questions.length > 0) {
      let sessionEntropy = '';
      try {
        const storageKey = `nagah_exam_seed_${examId}`;
        sessionEntropy = sessionStorage.getItem(storageKey) || '';
        if (!sessionEntropy) {
          sessionEntropy = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
          sessionStorage.setItem(storageKey, sessionEntropy);
        }
      } catch {
        sessionEntropy = String(Date.now());
      }

      const studentSeed = `${examId}::${code || name || sessionEntropy}::${sessionEntropy}`;
      let nextQuestions = shouldShuffleQuestions ? seededShuffle(questions, studentSeed) : [...questions];
      if (shouldShuffleOptions) {
        nextQuestions = nextQuestions.map((q, i) => {
          if (q.questionType === 'mcq' && Array.isArray(q.options) && q.options.length > 1) {
            return { ...q, options: seededShuffle(q.options, `${studentSeed}::q${q.id || i}`) };
          }
          return q;
        });
      }
      setQuestions(nextQuestions);
      setShuffleActiveBadge(true);
    } else {
      setShuffleActiveBadge(false);
    }

    setStartTime(Date.now());
    setCurrentIndex(0);
    setPracticeCheckMap({});
    questionTimingsRef.current = {};
    const firstQId = questions[0]?.id;
    if (firstQId) activeQuestionStartRef.current = { qId: firstQId, enteredAt: Date.now() };
    if (isPracticeMode) setExamViewMode('step');
    setConfirmUnansweredOpen(false);
    setPhase('testing');
    setTimeout(() => {
      reportLiveProgress({ status: 'in_progress', currentQuestion: 1 });
    }, 80);
  };

  const handleCheckPracticeQuestion = async (q: any, answerOverride?: string) => {
    if (!q) return;
    const rawAns = String(answerOverride ?? studentAnswers[q.id] ?? '').trim();
    if (!rawAns) {
      showExamToast('Ø§Ø®ØªØ± Ø£Ùˆ Ø§ÙƒØªØ¨ Ø¥Ø¬Ø§Ø¨ØªÙƒ Ø£ÙˆÙ„Ø§Ù‹ Ù„Ø¹Ø±Ø¶ Ø§Ù„ØªØµØ­ÙŠØ­ ÙˆØ§Ù„Ø´Ø±Ø­.', 'warning');
      return;
    }
    const canonicalAns = mapAnswersToServerCanonical({ [q.id]: rawAns }, questions)[q.id] || rawAns;

    // If local question already carries correctAnswer (e.g. built-in curriculum exam or preview), evaluate immediately
    if (q.correctAnswer !== undefined && String(q.correctAnswer).trim() !== '') {
      const ev = evaluateAnswerByKeywords({ ...q, marks: Number(q.marks) || 10 }, rawAns);
      setPracticeCheckMap(prev => ({
        ...prev,
        [q.id]: {
          checking: false,
          isCorrect: ev.isCorrect,
          correctAnswer: String(q.correctAnswer),
          explanation: String(q.explanation || ev.feedback || ''),
          feedback: ev.feedback
        }
      }));
      try { audioService.playChime(); } catch {}
      return;
    }

    setPracticeCheckMap(prev => ({
      ...prev,
      [q.id]: {
        checking: true,
        isCorrect: false,
        correctAnswer: '',
        explanation: ''
      }
    }));
    try {
      const res = await api.checkPublicExamQuestion(examId, {
        questionId: q.id,
        studentAnswer: canonicalAns,
        isPreview: isPreviewMode,
        questionFallback: q
      });
      if (res?.success) {
        setPracticeCheckMap(prev => ({
          ...prev,
          [q.id]: {
            checking: false,
            isCorrect: Boolean(res.isCorrect),
            correctAnswer: String(res.correctAnswer || ''),
            explanation: String(res.explanation || res.feedback || ''),
            feedback: res.feedback
          }
        }));
        try { audioService.playChime(); } catch {}
      }
    } catch {
      setPracticeCheckMap(prev => {
        const copy = { ...prev };
        delete copy[q.id];
        return copy;
      });
    }
  };

  // Submit Exam
  const handleSubmitExam = async (forceSubmit = false) => {
    if (phase === 'submitting') return;

    const visiblePool = examViewMode === 'paper' && paperNavList.length > 0 ? paperNavList : questions;
    const visibleAnswered = visiblePool.filter(q => String(studentAnswers[q.id] || '').trim().length > 0).length;
    const unansweredCount = Math.max(0, visiblePool.length - visibleAnswered);
    if (!forceSubmit && unansweredCount > 0 && timeLeftSeconds > 10) {
      setConfirmUnansweredOpen(true);
      return;
    }
    setConfirmUnansweredOpen(false);
    setSubmitErrorBanner('');

    setPhase('submitting');
    flushCurrentQuestionTiming();
    const timeSpent = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    const canonicalAnswers = mapAnswersToServerCanonical(studentAnswers, questions);
    const normKeyText = (v: any) => String(v || '').toLowerCase().replace(/[\s\-_.,:;()'"`?ØŸ]+/g, '');
    const answersByIndex: Record<string, string> = {};
    const answersByText: Record<string, string> = {};
    const selectedOptionIndices: Record<string, number> = {};
    questions.forEach((q, idx) => {
      const val = String(canonicalAnswers[q.id] || studentAnswers[q.id] || '').trim();
      if (!val) return;
      answersByIndex[String(idx)] = val;
      const tk = normKeyText(q?.questionText);
      if (tk) answersByText[tk] = val;
      if (Array.isArray(q?.options) && q.options.length > 0) {
        const valLow = val.toLowerCase();
        const oIdx = q.options.findIndex((o: any) => String(o || '').trim().toLowerCase() === valLow);
        if (oIdx >= 0) selectedOptionIndices[String(q.id)] = oIdx;
      }
    });

    // In Preview Mode, always grade against server Answer Keys when public payload stripped correctAnswers!
    if (isPreviewMode) {
      const missingServerKeys = questions.some(q => !String(q.correctAnswer || '').trim());
      if (missingServerKeys) {
        try {
          const srvPreview = await api.previewPublicExam(examId, {
            answers: canonicalAnswers,
            rawAnswers: studentAnswers,
            answersByIndex,
            answersByText,
            selectedOptionIndices,
            timeSpentSeconds: timeSpent,
            passingMarks: Number(examData?.passingMarks) || undefined,
            questionsFallback: questions
          });
          if (srvPreview?.success) {
            if (Array.isArray(srvPreview.answerReview) && srvPreview.answerReview.length > 0) {
              const revById = new Map<string, any>();
              const revByText = new Map<string, any>();
              srvPreview.answerReview.forEach((rv: any) => {
                if (rv?.questionId) revById.set(String(rv.questionId), rv);
                if (rv?.questionText) revByText.set(String(rv.questionText), rv);
              });
              setQuestions(prev =>
                prev.map(q => {
                  const match = revById.get(String(q.id)) || revByText.get(String(q.questionText));
                  return match
                    ? { ...q, correctAnswer: match.correctAnswer || q.correctAnswer, explanation: match.explanation || q.explanation }
                    : q;
                })
              );
            }
            setSubmissionResult(srvPreview);
            setPhase('result');
            if (srvPreview.passed) {
              try {
                confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
              } catch {}
            }
            return;
          }
        } catch {}
      }

      let earnedMarks = 0;
      let totalMarks = 0;
      const review = questions.map((q, idx) => {
        const studentAns = (canonicalAnswers[q.id] || studentAnswers[q.id] || '').trim();
        const qAny = q as any;
        const correctAns = String(
          q.correctAnswer ?? qAny.modelAnswer ?? qAny.answer ?? qAny.correctOption ?? qAny.expectedAnswer ?? ''
        ).trim();
        const qMarks = Number(q.marks) || 10;
        totalMarks += qMarks;

        const evalRes = evaluateAnswerByKeywords({ ...q, correctAnswer: correctAns }, studentAns);
        earnedMarks += evalRes.marksEarned;

        return {
          questionId: q.id,
          questionNumber: idx + 1,
          questionText: q.questionText,
          studentAnswer: (studentAnswers[q.id] || '').trim() || 'Ù„Ù… ØªØªÙ… Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø©',
          correctAnswer: correctAns,
          keywords: Array.isArray(q.keywords) ? q.keywords : undefined,
          isCorrect: evalRes.isCorrect,
          marksEarned: evalRes.marksEarned,
          marksTotal: qMarks,
          explanation: !correctAns
            ? 'ØªØ¹Ø°Ø± Ø§Ø³ØªØ±Ø¬Ø§Ø¹ Ù†Ù…ÙˆØ°Ø¬ Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ù„Ù‡Ø°Ø§ Ø§Ù„Ø³Ø¤Ø§Ù„ Ù…Ù† Ø§Ù„Ø³ÙŠØ±ÙØ± Ø­Ø§Ù„ÙŠØ§Ù‹ â€” ÙŠØ±Ø¬Ù‰ Ø¥Ø¹Ø§Ø¯Ø© ÙØªØ­ Ø§Ù„Ù…Ø¹Ø§ÙŠÙ†Ø© Ø¹Ù„Ù‰ Ø§Ù„Ø³ÙŠØ±ÙØ± Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ.'
            : evalRes.feedback
            ? `${q.explanation ? q.explanation + ' â€” ' : ''}${evalRes.feedback}`
            : (q.explanation || '')
        };
      });

      const percentage = Math.round((earnedMarks / Math.max(totalMarks, 1)) * 100);
      const passMarks = Number(examData?.passingMarks) || Math.round(totalMarks * 0.6);
      const passed = earnedMarks >= passMarks;
      const avgSec = Math.round((timeSpent / Math.max(questions.length, 1)) * 10) / 10;
      const speedRating =
        avgSec <= 22 && percentage >= 75
          ? 'ÙØ§Ø¦Ù‚ Ø§Ù„Ø³Ø±Ø¹Ø© ÙˆØ§Ù„ØªØ±ÙƒÙŠØ²'
          : avgSec <= 45
          ? 'Ø³Ø±ÙŠØ¹ ÙˆÙ…ØªØ²Ù†'
          : avgSec <= 85
          ? 'Ù…ØªØ£Ù†ÙŠ ÙˆÙ…Ù†Ø¸Ù…'
          : 'ÙŠØ­ØªØ§Ø¬ Ù…Ø²ÙŠØ¯Ø§Ù‹ Ù…Ù† Ø§Ù„ØªØ¯Ø±ÙŠØ¨ Ø¹Ù„Ù‰ Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„ÙˆÙ‚Øª';

      const mockRes = {
        success: true,
        score: earnedMarks,
        totalMarks,
        percentage,
        passed,
        rating: percentage >= 90 ? 'Ù…Ù…ØªØ§Ø²' : percentage >= 80 ? 'Ø¬ÙŠØ¯ Ø¬Ø¯Ø§Ù‹' : percentage >= 65 ? 'Ø¬ÙŠØ¯' : passed ? 'Ù…Ù‚Ø¨ÙˆÙ„' : 'ÙŠØ­ØªØ§Ø¬ Ù…ØªØ§Ø¨Ø¹Ø©',
        traineeName: 'Ù…Ø¹Ø§ÙŠÙ†Ø© ØªØ¬Ø±ÙŠØ¨ÙŠØ© (Ø§Ù„Ù…Ø¹Ù„Ù…)',
        traineeCode: 'DEMO-PREVIEW',
        answerReview: review,
        behavioralReport: {
          totalTimeSeconds: timeSpent,
          avgSecondsPerQuestion: avgSec,
          speedRating,
          intuitionScore: Math.min(100, Math.max(10, Math.round(percentage * 0.76 + (avgSec <= 25 ? 24 : avgSec <= 45 ? 18 : 12)))),
          accuracyPct: percentage,
          correctCount: review.filter((r) => r.isCorrect).length,
          wrongCount: review.filter((r) => !r.isCorrect).length,
          focusWarnings: 0,
          focusDiscipline: 'Ø§Ù„ØªØ²Ø§Ù… ÙƒØ§Ù…Ù„ ÙˆØªØ±ÙƒÙŠØ² Ù…Ù…ØªØ§Ø² Ø¯Ø§Ø®Ù„ Ø´Ø§Ø´Ø© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± âœ…',
          strengths: ['Ù…Ø¹Ø§ÙŠÙ†Ø© Ø³Ø±ÙŠØ¹Ø© Ù„Ù„Ù†Ø¸Ø§Ù…', 'Ø§Ø³ØªÙŠØ¹Ø§Ø¨ ÙˆØ§Ø¶Ø­ Ù„Ù„Ø£Ø³Ø¦Ù„Ø©'],
          improvements: ['Ø§Ù„Ø§Ø³ØªÙ…Ø±Ø§Ø± ÙÙŠ Ø§Ù„ØªØ­Ø¯ÙŠ ÙˆØ§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø© Ø§Ù„Ù…Ø³ØªÙ…Ø±Ø©']
        }
      };

      setTimeout(() => {
        setSubmissionResult(mockRes);
        setPhase('result');
        if (passed) {
          try {
            confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
          } catch (e) {}
        }
      }, 500);
      return;
    }

    // Helper to save result cleanly to device localStorage + IndexedDB + Windows disk bridge
    const persistSubmittedExamLocally = (resultPayload: any) => {
      try {
        const revArr = Array.isArray(resultPayload?.answerReview) ? resultPayload.answerReview : [];
        if (revArr.length > 0) {
          const revById = new Map<string, any>();
          const revByText = new Map<string, any>();
          revArr.forEach((rv: any) => {
            if (rv?.questionId) revById.set(String(rv.questionId), rv);
            if (rv?.questionText) revByText.set(String(rv.questionText), rv);
          });
          setQuestions(prev =>
            prev.map(q => {
              const match = revById.get(String(q.id)) || revByText.get(String(q.questionText));
              return match
                ? {
                    ...q,
                    correctAnswer: match.correctAnswer || q.correctAnswer,
                    explanation: match.explanation || q.explanation,
                    ...(match.questionTranslationAr ? { questionTranslationAr: match.questionTranslationAr } : {})
                  }
                : q;
            })
          );
        }
        const storageKey = 'nagah_saved_exam_results_v1';
        const raw = localStorage.getItem(storageKey);
        const existing = raw ? JSON.parse(raw) : [];
        const list = Array.isArray(existing) ? existing : [];
        const backupEntry = {
          examId,
          examTitle: examData?.title || 'Ø§Ø®ØªØ¨Ø§Ø± ØªÙØ§Ø¹Ù„ÙŠ',
          traineeCode: studentCodeInput.trim() || matchedStudent?.code || '',
          traineeName: matchedStudent?.fullName || studentNameInput.trim() || 'Ø·Ø§Ù„Ø¨',
          savedAt: new Date().toISOString(),
          result: resultPayload
        };
        const filtered = list.filter(
          (item: any) =>
            !(
              String(item?.examId) === String(examId) &&
              String(item?.traineeCode || '').toUpperCase() === String(backupEntry.traineeCode || '').toUpperCase()
            )
        );
        filtered.unshift(backupEntry);
        localStorage.setItem(storageKey, JSON.stringify(filtered.slice(0, 20)));
        requestPersistentBrowserStorage().catch(() => {});
        saveLabExamResultToDevice(backupEntry).catch(() => {});
      } catch {}
    };

    // Real student submission to API + Instant Local Sealed Grading (<50ms zero-latency offline/LAN resilience)
    const submitPayload = {
      traineeCode: studentCodeInput.trim() || matchedStudent?.code || '',
      traineeName: matchedStudent?.fullName || studentNameInput.trim() || 'Ø·Ø§Ù„Ø¨',
      answers: canonicalAnswers,
      rawAnswers: studentAnswers,
      answersByIndex,
      answersByText,
      selectedOptionIndices,
      timeSpentSeconds: timeSpent,
      cheatWarningsCount,
      questionTimings: questionTimingsRef.current,
      questionsFallback: questions,
      examMetaFallback: examData
    };

    // 1. Check for sealed local bundle (instant <50ms evaluation without waiting for remote server/Firestore)
    let sealedLocalResult = gradeExamLocallyFromSealedBundle(examData, questions, canonicalAnswers, {
      traineeCode: submitPayload.traineeCode,
      traineeName: submitPayload.traineeName,
      timeSpentSeconds: timeSpent,
      cheatWarningsCount,
      rawAnswers: studentAnswers,
      answersByIndex
    });
    if (!sealedLocalResult) {
      const fallbackBundle = await getOfflineExamBundle(examId).catch(() => null);
      if (fallbackBundle?.exam?.sealedAnswerBundle) {
        sealedLocalResult = gradeExamLocallyFromSealedBundle(
          { ...examData, sealedAnswerBundle: fallbackBundle.exam.sealedAnswerBundle, sealedSeed: fallbackBundle.exam.sealedSeed },
          questions,
          canonicalAnswers,
          {
            traineeCode: submitPayload.traineeCode,
            traineeName: submitPayload.traineeName,
            timeSpentSeconds: timeSpent,
            cheatWarningsCount,
            rawAnswers: studentAnswers,
            answersByIndex
          }
        );
      }
    }

    if (sealedLocalResult && sealedLocalResult.success) {
      persistSubmittedExamLocally(sealedLocalResult);
      if (draftStorageKey) {
        try { sessionStorage.removeItem(draftStorageKey); } catch {}
        try { localStorage.removeItem(draftStorageKey); } catch {}
      }
      reportLiveProgress({
        status: 'submitted',
        answeredCount: visiblePool.length,
        currentQuestion: visiblePool.length,
        score: sealedLocalResult.score,
        totalMarks: sealedLocalResult.totalMarks,
        percentage: sealedLocalResult.percentage
      });

      setSubmissionResult(sealedLocalResult);
      setPhase('result');

      if (sealedLocalResult.passed) {
        try {
          confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
        } catch (e) {}
      }

      // 2. Sync asynchronously to server & cloud (or enqueue in Quota Gateway Outbox if offline/429/503)
      api.submitPublicExam(examId, submitPayload)
        .then((srvRes: any) => {
          if (srvRes && srvRes.success) {
            const srvRev = Array.isArray(srvRes.answerReview) ? srvRes.answerReview : [];
            const emptySrvKeys =
              Number(srvRes.score) === 0 &&
              srvRev.length > 0 &&
              srvRev.every((rv: any) => !String(rv?.correctAnswer || '').trim() && !Array.isArray(rv?.keywords));
            if (!emptySrvKeys) {
              persistSubmittedExamLocally(srvRes);
              setSubmissionResult((prev: any) => (prev ? srvRes : prev));
            }
          }
        })
        .catch(() => {
          enqueueQuotaItem({
            endpoint: `/api/public/exams/${encodeURIComponent(examId)}/submit`,
            method: 'POST',
            payload: submitPayload,
            domain: 'results',
            priority: 'high',
            studentCode: submitPayload.traineeCode || undefined
          });
          showExamToast('âœ… ØªÙ… ØªØµØ­ÙŠØ­ Ø§Ø®ØªØ¨Ø§Ø±Ùƒ ÙˆØ­ÙØ¸ Ø§Ù„Ø¯Ø±Ø¬Ø© Ù…Ø­Ù„ÙŠØ§Ù‹ ÙÙˆØ±Ø§Ù‹ â€” Ø³ÙŠØªÙ… Ø±ÙØ¹Ù‡Ø§ Ù„Ù„Ø³Ø­Ø§Ø¨Ø© ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹!', 'info');
        });
      return;
    }

    // Standard server-first path for legacy unsealed exams
    try {
      let res: any;
      try {
        res = await api.submitPublicExam(examId, submitPayload);
      } catch (firstErr) {
        await new Promise((r) => setTimeout(r, 650));
        res = await api.submitPublicExam(examId, submitPayload);
      }

      if (res && res.success) {
        const revArr = Array.isArray(res.answerReview) ? res.answerReview : [];
        const looksMissingKeys =
          Number(res.score) === 0 &&
          revArr.length > 0 &&
          revArr.every((rv: any) => !String(rv?.correctAnswer || '').trim() && !Array.isArray(rv?.keywords));
        if (looksMissingKeys) {
          const msg = 'ØªØ¹Ø°Ø± Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ù…ÙØªØ§Ø­ Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø­Ø§Ù„ÙŠØ§Ù‹ â€” Ù„Ù… ØªÙØ³Ø¬Ù„ Ø§Ù„Ø¯Ø±Ø¬Ø© ØµÙØ±. Ø§Ø¶ØºØ· Ø¥Ø¹Ø§Ø¯Ø© Ø§Ù„Ø¥Ø±Ø³Ø§Ù„.';
          setSubmitErrorBanner(msg);
          showExamToast(msg, 'error');
          setPhase('testing');
          return;
        }
        persistSubmittedExamLocally(res);

        if (draftStorageKey) {
          try { sessionStorage.removeItem(draftStorageKey); } catch {}
          try { localStorage.removeItem(draftStorageKey); } catch {}
        }
        reportLiveProgress({
          status: 'submitted',
          answeredCount: visiblePool.length,
          currentQuestion: visiblePool.length,
          score: res.score,
          totalMarks: res.totalMarks,
          percentage: res.percentage
        });

        setSubmissionResult(res);
        setPhase('result');

        if (res.passed) {
          try {
            confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
          } catch (e) {}
        }
      } else {
        const errMsg = res?.error || 'ØªØ¹Ø°Ø± Ø­ÙØ¸ Ù†ØªÙŠØ¬Ø© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ù…Ù† Ø§Ù„Ø®Ø§Ø¯Ù…ØŒ Ø§Ø¶ØºØ· Ø¥Ø¹Ø§Ø¯Ø© Ø§Ù„Ù…Ø­Ø§ÙˆÙ„Ø©.';
        setSubmitErrorBanner(errMsg);
        showExamToast(errMsg, 'error');
        setPhase('testing');
      }
    } catch (err: any) {
      console.error('Error submitting exam:', err);
      const errMsg = err?.message || 'ÙØ´Ù„ Ø¥Ø±Ø³Ø§Ù„ Ø¥Ø¬Ø§Ø¨Ø§Øª Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø¨Ø³Ø¨Ø¨ Ø§ØªØµØ§Ù„ Ø§Ù„Ø´Ø¨ÙƒØ© â€” Ø¥Ø¬Ø§Ø¨Ø§ØªÙƒ Ù…Ø­ÙÙˆØ¸Ø©ØŒ Ø§Ø¶ØºØ· Ø¥Ø¹Ø§Ø¯Ø© Ø§Ù„Ø¥Ø±Ø³Ø§Ù„.';
      setSubmitErrorBanner(errMsg);
      showExamToast(errMsg, 'error');
      setPhase('testing');
    }
  };
  handleSubmitExamRef.current = handleSubmitExam;

  // Re-take exam (available in Preview Mode only)
  const handleRetakeExam = () => {
    setStudentAnswers({});
    setTimeLeftSeconds((examData?.durationMinutes || 30) * 60);
    setCurrentIndex(0);
    setSubmissionResult(null);
    setPhase('welcome');
  };

  // Format timer
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remSecs = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remSecs.toString().padStart(2, '0')}`;
  };

  // Share result safely (no window.open)
  const handleShareResult = async () => {
    if (!submissionResult) return;
    const text = `ðŸ† Ù†ØªÙŠØ¬Ø© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠ\nðŸ‘¤ Ø§Ù„Ø·Ø§Ù„Ø¨: ${submissionResult.traineeName}\nðŸ“ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±: ${examData?.title}\nðŸŽ¯ Ø§Ù„Ø¯Ø±Ø¬Ø©: ${submissionResult.score} Ù…Ù† ${submissionResult.totalMarks} (${submissionResult.percentage}%)\nðŸŽ–ï¸ Ø§Ù„ØªÙ‚Ø¯ÙŠØ±: ${submissionResult.rating}\nÙ…Ø±ÙƒØ² Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª`;
    try {
      if (navigator.share) {
        await navigator.share({ title: examData?.title || 'Ù†ØªÙŠØ¬Ø© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±', text });
        return;
      }
    } catch {}
    try {
      await navigator.clipboard.writeText(text);
      showExamToast('ØªÙ… Ù†Ø³Ø® Ù…Ù„Ø®Øµ Ù†ØªÙŠØ¬ØªÙƒ Ù„Ù„Ø­Ø§ÙØ¸Ø© Ù„Ù…Ø´Ø§Ø±ÙƒØªÙ‡Ø§ Ù…Ø¹ ÙˆÙ„ÙŠ Ø§Ù„Ø£Ù…Ø± Ø£Ùˆ Ø§Ù„Ù…Ø¯Ø±Ø¨! ðŸ“‹', 'success');
    } catch {
      const link = document.createElement('a');
      link.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
    }
  };

  // Unified, Harmonious Theme Styles (NO white patches on dark background!)
  const containerClasses = isDarkMode
    ? 'dark bg-slate-950 text-slate-100'
    : 'bg-slate-50 text-slate-900';

  const cardClasses = isDarkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100 shadow-2xl'
    : 'bg-white border-slate-200 text-slate-900 shadow-xl';

  const subCardClasses = isDarkMode
    ? 'bg-slate-850/80 border-slate-800 text-slate-200'
    : 'bg-slate-50 border-slate-200 text-slate-800';

  const headerClasses = isDarkMode
    ? 'bg-slate-900/95 border-slate-800 text-white'
    : 'bg-white/95 border-slate-200 text-slate-900';

  const inputClasses = isDarkMode
    ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400 focus:bg-white';

  // ----------------------------------------------------
  // UNIVERSAL TOP CLOSE BUTTON & TOAST OVERLAY (Always visible on all screens!)
  // ----------------------------------------------------
  const renderTopCloseButton = () => (
    <>
      <button
        type="button"
        onClick={handleClose}
        className="fixed top-3 left-3 sm:top-4 sm:left-4 z-[100] w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-slate-800/90 hover:bg-slate-900 text-white flex items-center justify-center shadow-2xl border border-white/20 transition-transform active:scale-90 cursor-pointer"
        title="Ø¥ØºÙ„Ø§Ù‚ ÙˆØ§Ù„Ø¹ÙˆØ¯Ø© (X)"
        aria-label="Ø¥ØºÙ„Ø§Ù‚"
      >
        <X className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.5]" />
      </button>

      {timeNoticeBanner && (
        <div
          dir="rtl"
          className={`fixed top-5 left-1/2 -translate-x-1/2 z-[120] px-5 py-3 rounded-2xl shadow-2xl border-2 text-sm font-black flex items-center gap-2.5 animate-bounce ${
            timeNoticeBanner.isAdd
              ? 'bg-emerald-600 text-white border-emerald-200'
              : 'bg-rose-600 text-white border-rose-200'
          }`}
        >
          <Clock className="w-5 h-5 shrink-0" />
          <span>{timeNoticeBanner.text}</span>
        </div>
      )}

      {examToasts.length > 0 && (
        <div className="fixed bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
          {examToasts.map(t => (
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
    </>
  );

  // ----------------------------------------------------
  // PHASE: LOBBY (Direct Exam Selection & PIN Entry)
  // ----------------------------------------------------
  if (phase === 'lobby') {
    return (
      <div className={`min-h-screen w-full ${containerClasses} flex flex-col items-center justify-start py-6 px-3 sm:px-6 transition-colors dir-rtl relative font-sans`} dir="rtl">
        {renderTopCloseButton()}

        {/* Top Controls */}
        <div className="max-w-4xl w-full flex items-center justify-between gap-2 mb-4 pt-10 sm:pt-0">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                Ù…Ù†ØµØ© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠØ© ÙˆØ§Ù„ØªØ­Ø¯ÙŠØ§Øª
              </h1>
              <p className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Ù…Ø±ÙƒØ² Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª
              </p>
            </div>
          </div>

          {/* Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer ${
              isDarkMode
                ? 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-750'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 shadow-sm'
            }`}
            title="ØªØ¨Ø¯ÙŠÙ„ Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„Ù†Ù‡Ø§Ø±ÙŠ / Ø§Ù„Ù„ÙŠÙ„ÙŠ"
          >
            {isDarkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-600" />}
            <span className="hidden sm:inline">{isDarkMode ? 'Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„Ù†Ù‡Ø§Ø±ÙŠ' : 'Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„Ù„ÙŠÙ„ÙŠ'}</span>
          </button>
        </div>

        {/* PIN Search Bar */}
        <div className={`max-w-4xl w-full ${cardClasses} border rounded-2xl p-4 sm:p-5 shadow-lg mb-5`}>
          <form onSubmit={handlePinSearchSubmit} className="flex flex-col sm:flex-row items-center gap-2.5">
            <div className="relative flex-1 w-full">
              <HelpCircle className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
              <input
                type="text"
                placeholder="Ù„Ø¯ÙŠÙƒ ÙƒÙˆØ¯ Ø§Ø®ØªØ¨Ø§Ø± Ø®Ø§Øµ (Exam PIN Ø£Ùˆ ÙƒÙˆØ¯ Ø§Ù„Ù…Ø¹Ù„Ù…)ØŸ Ø§ÙƒØªØ¨Ù‡ Ù‡Ù†Ø§..."
                value={pinSearchInput}
                onChange={(e) => setPinSearchInput(e.target.value)}
                className={`w-full pr-10 pl-4 py-2.5 rounded-xl border text-xs font-bold transition-all ${inputClasses}`}
              />
            </div>
            <button
              type="submit"
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <span>ÙØªØ­ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø¨Ø§Ù„ÙƒÙˆØ¯</span>
              <ArrowRight className="w-3.5 h-3.5 rotate-180" />
            </button>
          </form>
        </div>

        {/* Active Public Exams Grid */}
        <div className="max-w-4xl w-full space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs sm:text-sm font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <span>ðŸ“š Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ø§Ù„Ù…ØªØ§Ø­Ø© ÙˆØ§Ù„ØªØ­Ø¯ÙŠØ§Øª Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠØ©</span>
            </h2>
            <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold">
              ØªÙØ§Ø¹Ù„ÙŠ Ù…Ø¹ Ø§Ù„ØªØµØ­ÙŠØ­ Ø§Ù„ÙÙˆØ±ÙŠ
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 px-1">
            {[
              { id: 'all' as const, label: 'Ø§Ù„ÙƒÙ„' },
              { id: 'Ø±Ø§Ø¨Ø¹' as const, label: 'Ø§Ù„ØµÙ Ø§Ù„Ø±Ø§Ø¨Ø¹' },
              { id: 'Ø®Ø§Ù…Ø³' as const, label: 'Ø§Ù„ØµÙ Ø§Ù„Ø®Ø§Ù…Ø³' },
              { id: 'Ø³Ø§Ø¯Ø³' as const, label: 'Ø§Ù„ØµÙ Ø§Ù„Ø³Ø§Ø¯Ø³' },
              { id: 'Ø£ÙˆÙ„Ù‰ Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ' as const, label: 'Ø£ÙˆÙ„Ù‰ Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ' },
              { id: 'Ø¨ÙƒØ§Ù„ÙˆØ±ÙŠØ§' as const, label: 'Ø§Ù„Ù…ØªÙ‚Ø¯Ù… ÙˆØ§Ù„Ù„ØºØ§Øª' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLobbyGradeFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer border ${
                  lobbyGradeFilter === tab.id
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : isDarkMode
                    ? 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {availablePublicExams
              .filter((exam) => lobbyGradeFilter === 'all' || exam.gradeKey === lobbyGradeFilter)
              .map((exam) => (
              <div
                key={exam.id}
                className={`${cardClasses} border hover:border-blue-500/80 rounded-2xl p-4 sm:p-5 shadow-md hover:shadow-xl transition-all flex flex-col justify-between gap-3 group`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xl p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800">
                      {exam.icon}
                    </span>
                    <span className="text-[10px] font-extrabold bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30 px-2.5 py-0.5 rounded-full">
                      {exam.badge}
                    </span>
                  </div>

                  <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug">
                    {exam.title}
                  </h3>

                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'} leading-relaxed`}>
                    {exam.description}
                  </p>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-blue-500" />
                      <span>{exam.durationMinutes} Ø¯Ù‚ÙŠÙ‚Ø©</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-amber-500" />
                      <span>{exam.totalMarks} Ø¯Ø±Ø¬Ø© (Ø§Ù„Ù†Ø¬Ø§Ø­ {exam.passingMarks})</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectLobbyExam(exam)}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs shadow-md active:scale-98 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Ø¨Ø¯Ø¡ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø§Ù„Ø¢Ù†</span>
                    <ArrowRight className="w-3.5 h-3.5 rotate-180" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // PHASE: LOADING
  // ----------------------------------------------------
  if (phase === 'loading') {
    return (
      <div className={`min-h-screen ${containerClasses} flex flex-col items-center justify-center p-4 transition-colors relative`}>
        {renderTopCloseButton()}
        <div className="w-14 h-14 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-lg font-bold">Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±...</h2>
        <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} mt-1`}>
          ÙŠØªÙ… ØªØ¬Ù‡ÙŠØ² Ø§Ù„Ø£Ø³Ø¦Ù„Ø© ÙˆØ§Ù„Ø®ÙŠØ§Ø±Ø§Øª Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø©
        </p>
      </div>
    );
  }

  // ----------------------------------------------------
  // PHASE: ERROR
  // ----------------------------------------------------
  if (phase === 'error') {
    return (
      <div className={`min-h-screen ${containerClasses} flex flex-col items-center justify-center p-4 text-center transition-colors relative`}>
        {renderTopCloseButton()}
        <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-950/80 border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 flex items-center justify-center mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold mb-2">Ø¹Ø°Ø±Ø§Ù‹ØŒ ØªØ¹Ø°Ø± ÙØªØ­ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±</h2>
        <p className={`text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} max-w-md mb-6`}>{errorMessage}</p>
        <button
          type="button"
          onClick={handleClose}
          className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition-colors cursor-pointer"
        >
          Ø§Ù„Ø¹ÙˆØ¯Ø©
        </button>
      </div>
    );
  }

  // ----------------------------------------------------
  // PHASE 1: WELCOME & IDENTIFICATION
  // ----------------------------------------------------
  if (phase === 'welcome') {
    return (
      <div className={`min-h-[100dvh] w-full overflow-y-auto overscroll-y-contain ${containerClasses} flex flex-col items-center justify-start sm:justify-center py-6 sm:py-10 px-3 sm:px-4 transition-colors dir-rtl relative`}>
        {/* Prominent Floating Close Button */}
        {renderTopCloseButton()}

        {/* Top Controls: Mode Indicator & Theme Switcher */}
        <div className="max-w-lg w-full flex items-center justify-between gap-2 mb-3 px-1 pt-10 sm:pt-0">
          {isPreviewMode ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500 text-slate-950 font-bold rounded-full text-xs shadow-sm">
              <Eye className="w-3.5 h-3.5" />
              <span>Ù…Ø¹Ø§ÙŠÙ†Ø© Ø§Ù„Ù…Ø¹Ù„Ù…</span>
            </div>
          ) : (
            <div />
          )}

          {/* Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer ${
              isDarkMode
                ? 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-750'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 shadow-sm'
            }`}
            title="ØªØ¨Ø¯ÙŠÙ„ Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„Ù†Ù‡Ø§Ø±ÙŠ / Ø§Ù„Ù„ÙŠÙ„ÙŠ"
          >
            {isDarkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-600" />}
            <span>{isDarkMode ? 'Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„Ù†Ù‡Ø§Ø±ÙŠ' : 'Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„Ù„ÙŠÙ„ÙŠ'}</span>
          </button>
        </div>

        {/* Main Card */}
        <div className={`max-w-lg w-full ${cardClasses} border rounded-2xl sm:rounded-3xl p-5 sm:p-8 space-y-5 sm:space-y-6 shadow-2xl`}>

          {/* Header Title */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 rounded-full text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Ù…Ø±ÙƒØ² Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black leading-snug">
              {localizedExam.title || examData?.title}
            </h1>
            <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              {localizedExam.subtitle || examData?.courseName} {examData?.groupName ? `â€¢ ${examData?.groupName}` : ''}
            </p>
          </div>

          {/* Summary Cards with Perfect Theme Harmony */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className={`${subCardClasses} p-3 rounded-2xl border`}>
              <Clock className="w-4 h-4 text-blue-500 mx-auto mb-1" />
              <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} block`}>Ø§Ù„Ù…Ø¯Ø©</span>
              <span className="text-xs font-bold">{examData?.durationMinutes || 30} Ø¯Ù‚ÙŠÙ‚Ø©</span>
            </div>

            <div className={`${subCardClasses} p-3 rounded-2xl border`}>
              <HelpCircle className="w-4 h-4 text-purple-500 mx-auto mb-1" />
              <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} block`}>Ø§Ù„Ø£Ø³Ø¦Ù„Ø©</span>
              <span className="text-xs font-bold">{questions.length} Ø³Ø¤Ø§Ù„</span>
            </div>

            <div className={`${subCardClasses} p-3 rounded-2xl border`}>
              <Award className="w-4 h-4 text-amber-500 mx-auto mb-1" />
              <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} block`}>Ø§Ù„Ø¯Ø±Ø¬Ø©</span>
              <span className="text-xs font-bold">{examData?.totalMarks || 100} Ø¯Ø±Ø¬Ø©</span>
            </div>
          </div>

          {/* Instructions Box */}
          <div className={`p-3.5 rounded-2xl text-xs leading-relaxed border ${
            isDarkMode
              ? 'bg-blue-950/40 border-blue-900/60 text-blue-200'
              : 'bg-blue-50/70 border-blue-200/80 text-blue-900'
          }`}>
            <p className="font-bold mb-1 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-500" />
              <span>ØªØ¹Ù„ÙŠÙ…Ø§Øª Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±:</span>
            </p>
            <p>{localizedExam.instructions || examData?.instructions || 'ÙŠØ±Ø¬Ù‰ Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø¹Ù† Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø£Ø³Ø¦Ù„Ø© ÙˆØ§Ù„Ø§Ù„ØªØ²Ø§Ù… Ø¨Ø§Ù„ÙˆÙ‚Øª Ø§Ù„Ù…Ø­Ø¯Ø¯.'}</p>
          </div>

          {/* Student Identification / Preview Guidance */}
          <div className="space-y-4 pt-1">
            {!isPreviewMode ? (
              <div>
                <label className="block text-xs font-bold mb-1.5 flex items-center justify-between">
                  <span>ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ Ø£Ùˆ Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ:</span>
                  {isLookingUp && <span className="text-blue-500 text-[10px] animate-pulse">Ø¬Ø§Ø±ÙŠ Ø§Ù„ØªØ­Ù‚Ù‚...</span>}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Ø£Ø¯Ø®Ù„ ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ Ø£Ùˆ Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ..."
                    value={studentCodeInput}
                    onChange={e => setStudentCodeInput(e.target.value)}
                    className={`w-full p-3.5 ${inputClasses} border rounded-2xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500`}
                  />
                  {matchedStudent && (
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-500 flex items-center gap-1 text-xs font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{matchedStudent.fullName}</span>
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className={`p-3.5 rounded-2xl text-xs space-y-1 border ${
                isDarkMode
                  ? 'bg-amber-950/30 border-amber-900/60 text-amber-200'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}>
                <p className="font-bold flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-amber-500" />
                  <span>Ù…Ø¹Ø§ÙŠÙ†Ø© ÙƒØ·Ø§Ù„Ø¨:</span>
                </p>
                <p className={`text-[11px] leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                  Ø£Ù†Øª Ø§Ù„Ø¢Ù† ÙÙŠ ÙˆØ¶Ø¹ Ø§Ù„Ù…Ø¹Ø§ÙŠÙ†Ø© Ø§Ù„ØªØ¬Ø±ÙŠØ¨ÙŠØ© Ù„Ù„Ù…Ø¹Ù„Ù…. ÙŠÙ…ÙƒÙ†Ùƒ Ø§Ø®ØªØ¨Ø§Ø± Ø­Ù„ Ø§Ù„Ø£Ø³Ø¦Ù„Ø© ÙˆØ±Ø¤ÙŠØ© ÙƒÙŠÙÙŠØ© Ø¸Ù‡ÙˆØ± Ø´Ø§Ø´Ø§Øª Ø§Ù„Ø·Ø§Ù„Ø¨ ÙˆØ§Ù„ØªØµØ­ÙŠØ­ Ø¯ÙˆÙ† ØªØ³Ø¬ÙŠÙ„ Ø£ÙŠ Ø¯Ø±Ø¬Ø§Øª ÙÙŠ Ø§Ù„ÙƒØ´ÙˆÙØ§Øª Ø§Ù„Ø±Ø³Ù…ÙŠØ©.
                </p>
              </div>
            )}

            {/* Start Button */}
            <button
              type="button"
              onClick={handleStartExam}
              disabled={(!studentCodeInput.trim() && !studentNameInput.trim() && !isPreviewMode) || questions.length === 0}
              className={`w-full py-3.5 rounded-2xl text-white font-extrabold text-sm shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
                (!studentCodeInput.trim() && !studentNameInput.trim() && !isPreviewMode) || questions.length === 0
                  ? 'bg-slate-400 dark:bg-slate-800 text-slate-300 dark:text-slate-600 cursor-not-allowed opacity-60'
                  : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-blue-500/25 active:scale-[0.99]'
              }`}
            >
              <span>
                {questions.length === 0
                  ? 'Ù„Ø§ ØªÙˆØ¬Ø¯ Ø£Ø³Ø¦Ù„Ø© Ù…ØªØ§Ø­Ø© Ø­Ø§Ù„ÙŠØ§Ù‹'
                  : isPreviewMode
                  ? 'Ø¨Ø¯Ø¡ Ø§Ù„Ù…Ø¹Ø§ÙŠÙ†Ø© ÙƒØ·Ø§Ù„Ø¨ ðŸš€'
                  : 'Ø¨Ø¯Ø¡ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø§Ù„Ø¢Ù† ðŸš€'}
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // PHASE 2: TESTING SCREEN
  // ----------------------------------------------------
  const currentQ = displayQuestions[currentIndex];
  const isLastQuestion = currentIndex === displayQuestions.length - 1;
  const answeredCount = Object.keys(studentAnswers).filter(k => String(studentAnswers[k] || '').trim().length > 0).length;
  const progressPercent = Math.round((answeredCount / Math.max(displayQuestions.length, 1)) * 100);
  const currentQIsEn = examLang === 'en' || isLikelyEnglish(currentQ?.questionText);

  // Auto-detect student & exam grade/group with ZERO hardcoded Grade 4 fallback
  const resolvedGroupName = matchedStudent?.groupName || examData?.groupName || '';
  const resolvedGradeCandidates = [
    examData?.gradeLabel,
    examData?.grade,
    examData?.gradeKey,
    examData?.title,
    matchedStudent?.grade,
    matchedStudent?.schoolGrade,
    matchedStudent?.stage,
    matchedStudent?.groupGrade,
    matchedStudent?.groupName,
    examData?.groupName,
    examData?.courseName,
    matchedStudent?.courseName
  ].filter(Boolean);
  const explicitDetectedGrade = resolvedGradeCandidates
    .map(c => detectGradeDisplayInfo(String(c)))
    .find(info => info.explicit);
  const resolvedGradeLabel = explicitDetectedGrade
    ? (examLang === 'ar' ? explicitDetectedGrade.arLabel : explicitDetectedGrade.enLabel)
    : String(examData?.gradeLabel || examData?.grade || matchedStudent?.grade || '').trim();
  const resolvedGradeKey = explicitDetectedGrade
    ? explicitDetectedGrade.enLabel
    : resolvedGradeCandidates.join(' â€¢ ');

  // Shared Word Bank extracted from localized exam metadata + all Complete questions' options
  const resolvedWordBank = (() => {
    const bag: string[] = [];
    if (Array.isArray(localizedExam.wordBank)) bag.push(...localizedExam.wordBank);
    else if (Array.isArray(examData?.wordBank)) bag.push(...examData.wordBank);
    displayQuestions.forEach(q => {
      if (isCompletePaperQuestion(q) && Array.isArray(q.options)) {
        bag.push(...q.options);
      }
    });
    const seen = new Set<string>();
    return bag
      .map(w => String(w || '').trim())
      .filter(w => {
        if (!w || w === 'â€”' || w === '-' || w.length > 55) return false;
        const k = w.toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
  })();

  // Exact paper order (Choose â†’ T/F â†’ Complete â†’ Answer) so side circles match the paper 1:1
  const paperSectionsForNav = buildStandard15MarkPaper(displayQuestions, {
    strict15: Boolean(examData?.strict15),
    extraWordBank: resolvedWordBank
  });
  const paperOrderedQuestions = [
    ...paperSectionsForNav.choose,
    ...paperSectionsForNav.trueFalse,
    ...paperSectionsForNav.complete,
    ...paperSectionsForNav.answer
  ];
  const paperNavList = paperOrderedQuestions.length > 0 ? paperOrderedQuestions : displayQuestions;
  const paperAnsweredCount = paperNavList.filter(q => String(studentAnswers[q.id] || '').trim().length > 0).length;
  const paperProgressPercent = Math.round((paperAnsweredCount / Math.max(paperNavList.length, 1)) * 100);

  const qTypeLabel =
    currentQ?.questionType === 'true_false'
      ? currentQIsEn ? 'True & False' : 'ØµØ­ Ø£Ù… Ø®Ø·Ø£'
      : currentQ?.questionType === 'mcq'
      ? currentQIsEn ? 'Choose the correct answer' : 'Ø§Ø®ØªØ± Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„ØµØ­ÙŠØ­Ø©'
      : isCompletePaperQuestion(currentQ || {})
      ? currentQIsEn ? 'Complete the sentence' : 'Ø£ÙƒÙ…Ù„ Ø§Ù„ÙØ±Ø§Øº'
      : currentQIsEn ? 'Answer the question' : 'Ø£Ø¬Ø¨ Ø¹Ù† Ø§Ù„Ø³Ø¤Ø§Ù„';

  const tfOptions: string[] =
    currentQ?.questionType === 'true_false'
      ? Array.isArray(currentQ.options) && currentQ.options.length >= 2
        ? currentQ.options
        : currentQIsEn
        ? ['True', 'False']
        : ['ØµØ­', 'Ø®Ø·Ø£']
      : [];

  if (phase === 'testing' && currentQ) {
    return (
      <div className={`min-h-screen w-full ${containerClasses} flex flex-col transition-colors dir-rtl relative`}>
        <ExamPrivacyOverlay enabled={privacyModeEnabled} studentLabel={matchedStudent?.fullName || studentNameInput || 'Ø·Ø§Ù„Ø¨'} />
        {/* Top Fixed Header with integrated X Close button */}
        <header className={`sticky top-0 z-40 ${headerClasses} backdrop-blur-md border-b px-3 sm:px-4 py-2.5 sm:py-3 shadow-xs`}>
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h2 className="font-bold text-xs sm:text-sm truncate max-w-[160px] sm:max-w-md">{localizedExam.title || examData?.title}</h2>
                {isPreviewMode && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-slate-950 shrink-0">
                    Ù…Ø¹Ø§ÙŠÙ†Ø©
                  </span>
                )}
                {shuffleActiveBadge && (
                  <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-400/30 shrink-0">
                    ðŸ”€ Ù†Ù…ÙˆØ°Ø¬ Ø¹Ø´ÙˆØ§Ø¦ÙŠ Ø¢Ù…Ù†
                  </span>
                )}
              </div>
              <p className={`text-[10px] sm:text-[11px] truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                {matchedStudent?.fullName || studentNameInput || 'Ø·Ø§Ù„Ø¨'}
              </p>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {/* Anti-Shoulder-Surfing Privacy Mode Toggle */}
              <button
                type="button"
                onClick={() => setPrivacyModeEnabled(prev => !prev)}
                className={`px-3 py-1.5 rounded-xl border text-[11px] font-extrabold flex items-center gap-1.5 transition-all cursor-pointer nagah-no-print ${
                  privacyModeEnabled
                    ? 'bg-purple-600 text-white border-purple-600 shadow-md animate-pulse'
                    : isDarkMode
                    ? 'bg-slate-800 border-slate-700 text-purple-300 hover:bg-slate-700'
                    : 'bg-white border-purple-200 text-purple-700 hover:bg-purple-50'
                }`}
                title="ØªÙØ¹ÙŠÙ„ ÙˆØ¶Ø¹ Ø§Ù„Ø®ØµÙˆØµÙŠØ© Ù„Ù…Ù†Ø¹ Ø±Ø¤ÙŠØ© Ø´Ø§Ø´Ø© Ø§Ù„Ø¬Ø§Ø± Ø£Ø«Ù†Ø§Ø¡ Ø§Ù„Ø§Ù…ØªØ­Ø§Ù†"
              >
                <span>{privacyModeEnabled ? 'ðŸ”’ ÙˆØ¶Ø¹ Ø§Ù„Ø®ØµÙˆØµÙŠØ©' : 'ðŸ›¡ï¸ Ø®ØµÙˆØµÙŠØ©'}</span>
              </button>

              {/* Full Bilingual Exam Language Switcher (EN | Ø¹Ø±Ø¨ÙŠ) */}
              <div className="inline-flex items-center rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden bg-slate-100 dark:bg-slate-800 p-0.5 nagah-no-print">
                <button
                  type="button"
                  onClick={() => handleToggleExamLanguage('en')}
                  className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                    examLang === 'en'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleExamLanguage('ar')}
                  className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                    examLang === 'ar'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  Ø¹Ø±Ø¨ÙŠ
                </button>
              </div>

              {/* View Mode Switcher: Full Printable Paper vs Step-by-step */}
              <button
                type="button"
                onClick={() => setExamViewMode(prev => (prev === 'paper' ? 'step' : 'paper'))}
                className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold transition-all cursor-pointer nagah-no-print ${
                  examViewMode === 'paper'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : isDarkMode
                    ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                    : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                }`}
                title="Ø§Ù„ØªØ¨Ø¯ÙŠÙ„ Ø¨ÙŠÙ† Ø¹Ø±Ø¶ ÙˆØ±Ù‚Ø© Ø§Ù„Ø§Ù…ØªØ­Ø§Ù† Ø§Ù„ÙƒØ§Ù…Ù„Ø© Ø£Ùˆ Ø³Ø¤Ø§Ù„ Ø¨Ø³Ø¤Ø§Ù„"
              >
                {examViewMode === 'paper' ? 'Ø³Ø¤Ø§Ù„ Ø¨Ø³Ø¤Ø§Ù„' : 'ÙˆØ±Ù‚Ø© ÙƒØ§Ù…Ù„Ø©'}
              </button>

              {/* Countdown Clock */}
              <div className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl border font-mono font-bold text-xs ${
                timeLeftSeconds < 300
                  ? 'bg-red-500/10 border-red-500 text-red-500 animate-pulse'
                  : isDarkMode
                  ? 'bg-slate-850 border-slate-700 text-amber-400'
                  : 'bg-amber-50 border-amber-200 text-amber-700'
              }`}>
                <Clock className="w-3.5 h-3.5" />
                <span>{formatTime(timeLeftSeconds)}</span>
              </div>

              {/* Zoom Controls Bar */}
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-1.5 sm:px-2 py-1 text-[11px] font-bold">
                <span className="hidden sm:inline text-slate-500 ml-1">ØªÙƒØ¨ÙŠØ±:</span>
                <button
                  type="button"
                  onClick={() => setExamZoomScale(prev => Math.max(0.75, +(prev - 0.15).toFixed(2)))}
                  className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-200 cursor-pointer"
                  title="ØªØµØºÙŠØ± (-)"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={() => setExamZoomScale(1.0)}
                  className="font-mono px-1 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                  title="Ø¥Ø¹Ø§Ø¯Ø© Ø§Ù„Ø¶Ø¨Ø· Ø¥Ù„Ù‰ 100%"
                >
                  {Math.round(examZoomScale * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setExamZoomScale(prev => Math.min(1.8, +(prev + 0.15).toFixed(2)))}
                  className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-200 cursor-pointer"
                  title="ØªÙƒØ¨ÙŠØ± (+)"
                >
                  +
                </button>
              </div>

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                className={`p-1.5 sm:p-2 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                  isDarkMode ? 'bg-slate-800 border-slate-700 text-amber-300' : 'bg-slate-100 border-slate-200 text-slate-700'
                }`}
                title="ØªØ¨Ø¯ÙŠÙ„ Ø§Ù„ÙˆØ¶Ø¹"
              >
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Prominent Header Close (X) Button */}
              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 sm:p-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white flex items-center justify-center transition-all cursor-pointer shadow-sm border border-slate-700/60"
                title="Ø¥ØºÙ„Ø§Ù‚ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± ÙˆØ§Ù„Ø¹ÙˆØ¯Ø© (X)"
                aria-label="Ø¥ØºÙ„Ø§Ù‚"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
              </button>
            </div>
          </div>

          {/* Progress Line */}
          <div className="w-full bg-slate-200 dark:bg-slate-800 h-1 mt-2 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </header>

        {/* Anti-Cheat Warning Modal */}
        {showCheatWarningModal && (
          <div className="fixed inset-0 z-[200] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 border-2 border-rose-500 rounded-3xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl animate-in zoom-in-95">
              <div className="w-16 h-16 rounded-2xl bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                âš ï¸ ØªÙ†Ø¨ÙŠÙ‡ Ù…ÙƒØ§ÙØ­ Ø§Ù„ØºØ´ (Anti-Cheat Lockdown)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                ØªÙ… Ø±ØµØ¯ Ù…ØºØ§Ø¯Ø±ØªÙƒ Ù„Ù†Ø§ÙØ°Ø© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø£Ùˆ Ù…Ø­Ø§ÙˆÙ„Ø© ÙØªØ­ Ù†Ø§ÙØ°Ø© Ø£Ø®Ø±Ù‰! ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ù‡Ø°Ø§ Ø§Ù„ØªÙ†Ø¨ÙŠÙ‡ (Ø§Ù„Ù…Ø­Ø§ÙˆÙ„Ø© Ø±Ù‚Ù… {cheatWarningsCount}) ÙˆØ¥Ø¨Ù„Ø§Øº Ø§Ù„Ù…Ø¯Ø±Ø¨. ØªÙ‚Ø¯Ù…Ùƒ ÙˆØ¥Ø¬Ø§Ø¨Ø§ØªÙƒ Ù…Ø­ÙÙˆØ¸Ø©ØŒ ÙŠØ±Ø¬Ù‰ Ø§Ù„Ø§Ù„ØªØ²Ø§Ù… Ø¨Ø§Ù„Ø¨Ù‚Ø§Ø¡ Ø¯Ø§Ø®Ù„ Ø´Ø§Ø´Ø© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±.
              </p>
              <button
                type="button"
                onClick={() => setShowCheatWarningModal(false)}
                className="w-full py-3 bg-rose-600 hover:bg-rose-500 text-white font-black text-xs rounded-2xl shadow-lg cursor-pointer"
              >
                ÙÙ‡Ù…ØªØŒ Ø§Ù„Ø¹ÙˆØ¯Ø© Ù„Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø§Ù„ÙÙˆØ±ÙŠ
              </button>
            </div>
          </div>
        )}

        {/* Zoom Scale Wrapper â€” avoid nested overflow-auto inside outer modal scroller */}
        <div className="w-full overflow-x-clip">
        <div className="w-full" style={{ zoom: examZoomScale }}>
        {/* Question Area */}
        {examViewMode === 'paper' ? (
          <main className="flex-1 max-w-[1440px] w-full mx-auto p-3 sm:p-5 pb-28 space-y-3">
            {/* Mobile / Tablet Sticky Horizontal Question Circles Strip */}
            <div className="lg:hidden sticky top-16 z-30 p-3 rounded-2xl border bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Ø®Ø±ÙŠØ·Ø© Ø§Ù„Ø£Ø³Ø¦Ù„Ø© ({paperAnsweredCount}/{paperNavList.length} ØªÙ… Ø­Ù„Ù‡Ø§)</span>
                </span>
                <span className="text-[11px] text-amber-600 dark:text-amber-400 font-bold">
                  Ù…ØªØ¨Ù‚ÙŠ: {paperNavList.length - paperAnsweredCount}
                </span>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-0.5 no-scrollbar">
                {paperNavList.map((q, idx) => {
                  const isAnswered = String(studentAnswers[q.id] || '').trim().length > 0;
                  const isActive = highlightedPaperQId === q.id;
                  return (
                    <button
                      key={q.id || idx}
                      type="button"
                      onClick={() => scrollToPaperQuestion(q.id)}
                      className={`w-9 h-9 rounded-full text-xs font-black shrink-0 flex items-center justify-center transition-all cursor-pointer relative ${
                        isActive
                          ? 'ring-4 ring-blue-400/50 bg-blue-600 text-white scale-105'
                          : isAnswered
                          ? 'bg-emerald-500 text-white shadow-sm'
                          : isDarkMode
                          ? 'bg-slate-800 text-slate-300 border border-slate-700'
                          : 'bg-slate-100 text-slate-700 border border-slate-300'
                      }`}
                      title={`Ø§Ù†ØªÙ‚Ø§Ù„ Ù„Ù„Ø³Ø¤Ø§Ù„ Ø±Ù‚Ù… ${idx + 1}`}
                    >
                      {idx + 1}
                      {isAnswered && (
                        <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-white text-emerald-600 flex items-center justify-center shadow-xs">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {confirmUnansweredOpen && (
              <div className="fixed inset-0 z-[160] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
                <div className="bg-white dark:bg-slate-900 border-2 border-amber-400 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                      <AlertCircle className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-900 dark:text-white">ØªÙ†Ø¨ÙŠÙ‡ Ù‚Ø¨Ù„ ØªØ³Ù„ÙŠÙ… Ø§Ù„ÙˆØ±Ù‚Ø©</h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        Ù„Ø¯ÙŠÙƒ <strong className="text-amber-600 dark:text-amber-400">{Math.max(1, paperNavList.length - paperAnsweredCount)}</strong> Ø³Ø¤Ø§Ù„ Ù„Ù… ØªÙØ¬Ø¨ Ø¹Ù„ÙŠÙ‡ Ø¨Ø¹Ø¯. Ù‡Ù„ ØªØ±ÙŠØ¯ Ø§Ù„ØªØ³Ù„ÙŠÙ… Ø§Ù„Ø¢Ù† Ø£Ù… Ø§Ù„Ø±Ø¬ÙˆØ¹ Ù„Ù…Ø±Ø§Ø¬Ø¹ØªÙ‡Ø§ØŸ
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setConfirmUnansweredOpen(false)}
                      className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      Ù…Ø±Ø§Ø¬Ø¹Ø© Ø§Ù„Ø£Ø³Ø¦Ù„Ø© Ø§Ù„Ù…ØªØ¨Ù‚ÙŠØ©
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSubmitExam(true)}
                      className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer shadow-md"
                    >
                      ØªØ£ÙƒÙŠØ¯ Ø§Ù„ØªØ³Ù„ÙŠÙ… ÙˆØ§Ù„ØªØµØ­ÙŠØ­ Ø§Ù„Ø¢Ù†
                    </button>
                  </div>
                </div>
              </div>
            )}

            {submitErrorBanner && (
              <div className="p-4 rounded-2xl border-2 border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-950 dark:text-rose-100 flex flex-wrap items-center justify-between gap-3 shadow-md">
                <div className="text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{submitErrorBanner}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleSubmitExam(true)}
                  className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer"
                >
                  Ø¥Ø¹Ø§Ø¯Ø© Ù…Ø­Ø§ÙˆÙ„Ø© Ø§Ù„ØªØ³Ù„ÙŠÙ… Ø§Ù„Ø¢Ù†
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Exam Paper Main Area */}
              <div className="lg:col-span-9 min-w-0">
                <PrintableInteractiveExamPaper
                  title={localizedExam.title || examData?.title || 'Nagah Official Exam Paper'}
                  subtitle={localizedExam.subtitle || examData?.courseName || '2026 / 2027 Languages'}
                  gradeLabel={resolvedGradeLabel}
                  gradeKey={resolvedGradeKey}
                  groupName={resolvedGroupName}
                  extraWordBank={resolvedWordBank}
                  highlightedQuestionId={highlightedPaperQId}
                  defaultLanguage={examLang}
                  language={examLang}
                  onLanguageChange={handleToggleExamLanguage}
                  durationMinutes={examData?.durationMinutes || 15}
                  questions={displayQuestions}
                  studentName={matchedStudent?.fullName || studentNameInput}
                  onStudentNameChange={setStudentNameInput}
                  studentAnswers={studentAnswers}
                  onAnswerChange={(qId, val) => setStudentAnswers(prev => ({ ...prev, [qId]: val }))}
                  onSubmitPaper={() => handleSubmitExam(false)}
                  isSubmitted={false}
                  isPreviewMode={isPreviewMode}
                  strict15Marks={Boolean(examData?.strict15)}
                  defaultStyle={examData?.paperStyle || (/prep|Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ|Ø§Ø¹Ø¯Ø§Ø¯ÙŠ/i.test(resolvedGradeKey) ? 'review_violet' : 'nagah_official')}
                  openExplanationsOverride={externalOpenExplanations}
                  onToggleExplanation={(qId) => setExternalOpenExplanations(prev => ({ ...prev, [qId]: !prev[qId] }))}
                />
              </div>

              {/* Side Question Navigation Circles Panel (Desktop) */}
              <aside className="hidden lg:block lg:col-span-3 sticky top-24 space-y-4">
                <div className={`${cardClasses} border rounded-3xl p-4 shadow-xl space-y-4`}>
                  <div className="flex items-center justify-between border-b pb-3 border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 flex items-center justify-center">
                        <LayoutGrid className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-800 dark:text-slate-200">Ø®Ø±ÙŠØ·Ø© Ø£Ø³Ø¦Ù„Ø© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±</h4>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">Ø§Ø¶ØºØ· Ø¹Ù„Ù‰ Ø±Ù‚Ù… Ø§Ù„Ø³Ø¤Ø§Ù„ Ù„Ù„Ø§Ù†ØªÙ‚Ø§Ù„ Ø¥Ù„ÙŠÙ‡</p>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-black text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-2 py-1 rounded-xl">
                      {paperProgressPercent}%
                    </span>
                  </div>

                  {/* Student Auto-Detected Identity Card */}
                  {(matchedStudent?.fullName || resolvedGradeLabel || resolvedGroupName) && (
                    <div className={`p-2.5 rounded-2xl border text-[11px] space-y-0.5 ${isDarkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                      {matchedStudent?.fullName && (
                        <div className="font-black text-slate-900 dark:text-slate-100 truncate">{matchedStudent.fullName}</div>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                        {resolvedGradeLabel && (
                          <span className="px-2 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                            {resolvedGradeLabel}
                          </span>
                        )}
                        {resolvedGroupName && (
                          <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300">
                            {resolvedGroupName}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Progress Counter & Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        ØªÙ… Ø§Ù„Ø­Ù„: {paperAnsweredCount}
                      </span>
                      <span className="text-amber-600 dark:text-amber-400 font-bold">
                        Ù…ØªØ¨Ù‚ÙŠ: {paperNavList.length - paperAnsweredCount}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-emerald-500 to-teal-500 h-full transition-all duration-300 rounded-full"
                        style={{ width: `${paperProgressPercent}%` }}
                      />
                    </div>
                  </div>

                  {/* Legend */}
                  <div className="flex items-center justify-between text-[10px] pt-1 text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                      <span>ØªÙ… Ø§Ù„Ø­Ù„</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-700 inline-block" />
                      <span>Ù„Ù… ÙŠÙØ­Ù„ Ø¨Ø¹Ø¯</span>
                    </div>
                  </div>

                  {/* Numbered Circles Grid */}
                  <div className="grid grid-cols-5 gap-2 pt-1 max-h-[380px] overflow-y-auto px-0.5">
                    {paperNavList.map((q, idx) => {
                      const isAnswered = String(studentAnswers[q.id] || '').trim().length > 0;
                      const isActive = highlightedPaperQId === q.id;
                      return (
                        <button
                          key={q.id || idx}
                          type="button"
                          onClick={() => scrollToPaperQuestion(q.id)}
                          className={`aspect-square rounded-full text-xs font-black flex items-center justify-center transition-all cursor-pointer relative ${
                            isActive
                              ? 'ring-4 ring-blue-400/50 bg-blue-600 text-white shadow-lg scale-105 z-10'
                              : isAnswered
                              ? 'bg-emerald-500 text-white shadow-sm hover:bg-emerald-600'
                              : isDarkMode
                              ? 'bg-slate-800 text-slate-300 border border-slate-700 hover:border-blue-400 hover:text-white'
                              : 'bg-slate-100 text-slate-700 border border-slate-300 hover:border-blue-500 hover:bg-blue-50'
                          }`}
                          title={isAnswered ? `Ø§Ù„Ø³Ø¤Ø§Ù„ ${idx + 1} (ØªÙ…Øª Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø©)` : `Ø§Ù„Ø³Ø¤Ø§Ù„ ${idx + 1} (Ù„Ù… ÙŠÙØ¬Ø¨ Ø¨Ø¹Ø¯)`}
                        >
                          <span>{idx + 1}</span>
                          {isAnswered && (
                            <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-white text-emerald-600 flex items-center justify-center shadow-xs">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick Submit */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => handleSubmitExam(false)}
                      className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-black flex items-center justify-center gap-2 shadow-md shadow-emerald-500/20 active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>ØªØ³Ù„ÙŠÙ… Ø§Ù„ÙˆØ±Ù‚Ø© ({paperAnsweredCount}/{paperNavList.length})</span>
                    </button>
                  </div>
                </div>
              </aside>
            </div>
          </main>
        ) : (
        <main className="flex-1 max-w-6xl w-full mx-auto p-3 sm:p-6 pb-28 sm:pb-12 flex flex-col justify-between space-y-4 sm:space-y-6">
          {/* Mobile Question Quick Palette Strip */}
          <div className="lg:hidden p-3 rounded-2xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Ù„ÙˆØ­Ø© Ø§Ù„Ø£Ø³Ø¦Ù„Ø© ({answeredCount}/{questions.length} ØªÙ… Ø­Ù„Ù‡Ø§)</span>
              </span>
              <span className="text-[11px] text-amber-600 dark:text-amber-400 font-bold">
                Ù…ØªØ¨Ù‚ÙŠ: {questions.length - answeredCount}
              </span>
            </div>
            {/* Horizontal scrollable question pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-0.5 no-scrollbar">
              {displayQuestions.map((q, idx) => {
                const isAnswered = String(studentAnswers[q.id] || '').trim().length > 0;
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={q.id || idx}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`min-w-[34px] h-[34px] rounded-xl text-xs font-black flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                      isCurrent
                        ? 'ring-2 ring-blue-500 bg-blue-600 text-white shadow-sm scale-105'
                        : isAnswered
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700'
                    }`}
                    title={`Ø§Ù„Ø³Ø¤Ø§Ù„ Ø±Ù‚Ù… ${idx + 1}: ${isAnswered ? 'ØªÙ…Øª Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø©' : 'Ù„Ù… ÙŠÙØ¬Ø¨ Ø¨Ø¹Ø¯'}`}
                  >
                    <span>{idx + 1}</span>
                    {isAnswered && !isCurrent && <span className="text-[9px] -mr-0.5">âœ“</span>}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Active Question Column */}
            <div className="lg:col-span-8 space-y-4 sm:space-y-6">
              {confirmUnansweredOpen && (
                <div className="fixed inset-0 z-[160] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
                  <div className="bg-white dark:bg-slate-900 border-2 border-amber-400 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                        <AlertCircle className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-slate-900 dark:text-white">ØªÙ†Ø¨ÙŠÙ‡ Ù‚Ø¨Ù„ ØªØ³Ù„ÙŠÙ… Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±</h4>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                          Ù„Ø¯ÙŠÙƒ <strong className="text-amber-600 dark:text-amber-400">{Math.max(1, questions.length - answeredCount)}</strong> Ø³Ø¤Ø§Ù„ Ù„Ù… ØªÙØ¬Ø¨ Ø¹Ù„ÙŠÙ‡ Ø¨Ø¹Ø¯. Ù‡Ù„ ØªØ±ÙŠØ¯ Ø§Ù„ØªØ³Ù„ÙŠÙ… Ø§Ù„Ø¢Ù†ØŸ
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setConfirmUnansweredOpen(false)}
                        className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer"
                      >
                        Ù…Ø±Ø§Ø¬Ø¹Ø© Ø§Ù„Ø£Ø³Ø¦Ù„Ø©
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSubmitExam(true)}
                        className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer shadow-md"
                      >
                        ØªØ£ÙƒÙŠØ¯ Ø§Ù„ØªØ³Ù„ÙŠÙ… Ø§Ù„Ø¢Ù†
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {submitErrorBanner && (
                <div className="p-4 rounded-2xl border-2 border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-950 dark:text-rose-100 flex flex-wrap items-center justify-between gap-3 shadow-md">
                  <div className="text-xs font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{submitErrorBanner}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSubmitExam(true)}
                    className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer"
                  >
                    Ø¥Ø¹Ø§Ø¯Ø© Ù…Ø­Ø§ÙˆÙ„Ø© Ø§Ù„ØªØ³Ù„ÙŠÙ… Ø§Ù„Ø¢Ù†
                  </button>
                </div>
              )}

              {/* Question Card */}
              {(() => {
                const { cleanQuestionText, sourceLabel } = extractQuestionSourceMeta(currentQ);
                return (
                  <div className={`${cardClasses} border rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-3 sm:space-y-4 shadow-xl`}>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span
                          title={sourceLabel ? `Ø§Ù„Ù…ØµØ¯Ø±: ${sourceLabel}` : undefined}
                          className="group/qnum relative px-3 py-1 bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold rounded-xl text-xs tabular-nums cursor-help inline-flex items-center gap-1"
                        >
                          <span>Ø§Ù„Ø³Ø¤Ø§Ù„ {currentIndex + 1} Ù…Ù† {questions.length}</span>
                          {sourceLabel && (
                            <span className="pointer-events-none opacity-0 group-hover/qnum:opacity-100 transition-opacity absolute bottom-full right-0 mb-1.5 z-50 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900 text-amber-200 text-[11px] font-bold shadow-lg border border-amber-400/40">
                              ðŸ“š Ø§Ù„Ù…ØµØ¯Ø±: {sourceLabel}
                            </span>
                          )}
                        </span>
                        <span className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-bold rounded-xl text-[11px] border border-indigo-200/60 dark:border-indigo-800/50">
                          {qTypeLabel}
                        </span>
                        {(() => {
                          const prebakedAr = String(
                            (currentQ as any).questionTranslationAr ||
                            (currentQ as any).translationAr ||
                            (currentQ as any).questionTextAr ||
                            ''
                          ).trim();
                          if (!prebakedAr) return null;
                          return (
                            <span
                              tabIndex={0}
                              onClick={() => setUserExplanationsOpen(prev => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }))}
                              className="group/tr relative px-2.5 py-1 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border border-amber-300/70 dark:border-amber-700/60 font-black rounded-xl text-[11px] cursor-help inline-flex items-center gap-1 select-none"
                              title="Ù…Ø±Ù‘Ø± Ø§Ù„Ù…Ø§ÙˆØ³ Ù„Ù„ØªØ±Ø¬Ù…Ø© Ø§Ù„Ø¹Ø±Ø¨ÙŠØ© Ø§Ù„ÙÙˆØ±ÙŠØ© (Ø¨Ø¯ÙˆÙ† Ø¥Ù†ØªØ±Ù†Øª)"
                            >
                              <span>ØªØ±Ø¬Ù…Ø© Ø³Ø±ÙŠØ¹Ø©</span>
                              <span
                                dir="rtl"
                                className="pointer-events-none opacity-0 group-hover/tr:opacity-100 group-focus/tr:opacity-100 transition-opacity absolute top-full right-0 mt-2 z-50 w-72 sm:w-96 p-3 rounded-xl bg-slate-900 text-white text-xs font-bold leading-relaxed shadow-2xl border border-amber-400/50 text-right"
                              >
                                <span className="block text-[10px] font-black text-amber-300 mb-1">Ø§Ù„ØªØ±Ø¬Ù…Ø© Ø§Ù„Ø¹Ø±Ø¨ÙŠØ© Ø§Ù„ÙÙˆØ±ÙŠØ© (Ø¨Ø¯ÙˆÙ† Ø¥Ù†ØªØ±Ù†Øª):</span>
                                {prebakedAr}
                              </span>
                            </span>
                          );
                        })()}
                      </div>
                      <span className={`text-xs font-bold tabular-nums ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>
                        {currentQ.marks || 10} Ø¯Ø±Ø¬Ø§Øª
                      </span>
                    </div>

                    <h3
                      dir={currentQIsEn ? 'ltr' : 'rtl'}
                      className={`text-sm sm:text-lg font-bold leading-relaxed pt-1 sm:pt-2 ${currentQIsEn ? 'text-left' : 'text-right'}`}
                    >
                      {renderHighlightedQuestionText(cleanQuestionText, currentQ.keywords)}
                    </h3>

                {/* On-demand Full Arabic Translation & Explanation Toggle */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setUserExplanationsOpen(prev => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }))}
                    className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>
                      {userExplanationsOpen[currentQ.id]
                        ? 'Ø¥Ø®ÙØ§Ø¡ Ø§Ù„ØªØ±Ø¬Ù…Ø© ÙˆØ§Ù„Ø´Ø±Ø­ Ø§Ù„ÙƒØ§Ù…Ù„ ðŸ’¡'
                        : 'ØªØ±Ø¬Ù…Ø© ÙˆØ´Ø±Ø­ Ø§Ù„Ø³Ø¤Ø§Ù„ Ø¨Ø§Ù„ÙƒØ§Ù…Ù„ Ù…Ø¹ ØªÙ„ÙˆÙŠÙ† Ø§Ù„ÙƒÙ„Ù…Ø§Øª Ø§Ù„Ù…ÙØªØ§Ø­ÙŠØ© ðŸ’¡'}
                    </span>
                  </button>

                  {(userExplanationsOpen[currentQ.id] || (isPracticeMode && userExplanationsOpen[currentQ.id] !== false)) && (
                    <div className="mt-2.5 animate-in fade-in">
                      <SmartQuestionTranslationBox
                        question={currentQ}
                        showAnswer={false}
                        autoFetch={true}
                      />
                    </div>
                  )}
                </div>

                {/* TYPE 1: True & False */}
                {currentQ.questionType === 'true_false' && (
                  <div dir={currentQIsEn ? 'ltr' : 'rtl'} className="grid grid-cols-2 gap-3 pt-2 sm:pt-4">
                    {tfOptions.map((opt, optIdx) => {
                      const isSelected = studentAnswers[currentQ.id] === opt;
                      const isTrueChoice = ['true', 'ØµØ­', 'ØµÙˆØ§Ø¨'].includes(opt.toLowerCase());
                      return (
                        <button
                          type="button"
                          key={optIdx}
                          onClick={() => setStudentAnswers(prev => ({ ...prev, [currentQ.id]: opt }))}
                          className={`p-4 rounded-2xl border-2 font-black text-sm sm:text-base transition-all flex items-center justify-center gap-2.5 cursor-pointer active:scale-[0.98] ${
                            isSelected
                              ? isTrueChoice
                                ? 'bg-emerald-600 border-emerald-500 text-white shadow-lg shadow-emerald-500/25'
                                : 'bg-rose-600 border-rose-500 text-white shadow-lg shadow-rose-500/25'
                              : isDarkMode
                              ? 'bg-slate-850 hover:bg-slate-800 border-slate-750 text-slate-200'
                              : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                          }`}
                        >
                          <span className="text-lg">{isTrueChoice ? 'âœ“' : 'âœ—'}</span>
                          <span>{renderHighlightedQuestionText(opt, currentQ.keywords, { hoverOnly: true })}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* TYPE 2: Choose (MCQ) */}
                {currentQ.questionType !== 'true_false' && !isCompletePaperQuestion(currentQ) && Array.isArray(currentQ.options) && currentQ.options.length > 0 && (
                  <div dir={currentQIsEn ? 'ltr' : 'rtl'} className="space-y-2 sm:space-y-2.5 pt-2 sm:pt-4">
                    {currentQ.options.map((opt: string, optIdx: number) => {
                      const isSelected = studentAnswers[currentQ.id] === opt;
                      return (
                        <button
                          type="button"
                          key={optIdx}
                          onClick={() => {
                            setStudentAnswers(prev => ({ ...prev, [currentQ.id]: opt }));
                          }}
                          className={`w-full p-3 sm:p-4 rounded-xl sm:rounded-2xl border font-medium text-xs sm:text-sm transition-all flex items-center justify-between cursor-pointer active:scale-[0.99] ${
                            currentQIsEn ? 'text-left' : 'text-right'
                          } ${
                            isSelected
                              ? 'bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-500/20'
                              : isDarkMode
                              ? 'bg-slate-850 hover:bg-slate-800 border-slate-750 text-slate-200'
                              : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 sm:gap-3">
                            <span className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg sm:rounded-xl flex items-center justify-center text-xs font-bold border shrink-0 ${
                              isSelected
                                ? 'bg-white text-blue-700 border-white'
                                : isDarkMode
                                ? 'border-slate-700 text-slate-400 bg-slate-800'
                                : 'border-slate-300 text-slate-500 bg-white'
                            }`}>
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <span className="leading-snug">{renderHighlightedQuestionText(opt, currentQ.keywords, { hoverOnly: true })}</span>
                          </div>
                          {isSelected && <Check className="w-4 h-4 sm:w-5 sm:h-5 text-white shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* TYPE 3: Complete (Fill in the Blanks with Drag-and-Drop / Tap Word Bank chips) */}
                {isCompletePaperQuestion(currentQ) && (() => {
                  const stepWordBank = Array.from(
                    new Set([
                      ...(Array.isArray(currentQ.options) ? currentQ.options : []),
                      ...resolvedWordBank
                    ].map(w => String(w || '').trim()).filter(Boolean))
                  );
                  const currentVal = studentAnswers[currentQ.id] || '';
                  const handleStepDrop = (e: React.DragEvent) => {
                    e.preventDefault();
                    e.stopPropagation();
                    let dropped = '';
                    try { dropped = e.dataTransfer?.getData('text/plain') || ''; } catch {}
                    const word = (dropped || draggingStepWord || '').trim();
                    if (word) {
                      setStudentAnswers(prev => ({ ...prev, [currentQ.id]: word }));
                    }
                    setDraggingStepWord(null);
                  };
                  return (
                    <div dir={currentQIsEn ? 'ltr' : 'rtl'} className="space-y-3 pt-2 sm:pt-4">
                      {stepWordBank.length > 0 && (
                        <div className={`space-y-2 p-3.5 rounded-2xl border-2 border-dashed ${isDarkMode ? 'border-blue-700 bg-blue-950/30' : 'border-blue-300 bg-blue-50/70'}`}>
                          <p className={`text-[11px] sm:text-xs font-extrabold ${isDarkMode ? 'text-blue-300' : 'text-blue-800'}`}>
                            {currentQIsEn
                              ? 'ðŸ§© Word Bank (Drag & drop into the box below or tap):'
                              : 'ðŸ§© Ø¨Ù†Ùƒ Ø§Ù„ÙƒÙ„Ù…Ø§Øª (Ø§Ø³Ø­Ø¨ Ø§Ù„ÙƒÙ„Ù…Ø© ÙˆØ£ÙÙ„ØªÙ‡Ø§ ÙÙŠ Ø§Ù„Ù…Ø±Ø¨Ø¹ Ø¨Ø§Ù„Ø£Ø³ÙÙ„ Ø£Ùˆ Ø§Ø¶ØºØ· Ø¹Ù„ÙŠÙ‡Ø§):'}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {stepWordBank.map((word: string, wIdx: number) => {
                              const isWordSelected = currentVal.trim().toLowerCase() === word.trim().toLowerCase();
                              return (
                                <button
                                  type="button"
                                  key={wIdx}
                                  draggable
                                  onDragStart={e => {
                                    setDraggingStepWord(word);
                                    try {
                                      e.dataTransfer.effectAllowed = 'copyMove';
                                      e.dataTransfer.setData('text/plain', word);
                                    } catch {}
                                  }}
                                  onDragEnd={() => setDraggingStepWord(null)}
                                  onClick={() => setStudentAnswers(prev => ({ ...prev, [currentQ.id]: word }))}
                                  className={`px-3.5 py-1.5 rounded-full border-2 text-xs sm:text-sm font-extrabold transition-all select-none cursor-grab active:cursor-grabbing ${
                                    isWordSelected
                                      ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                                      : isDarkMode
                                      ? 'bg-slate-900 border-slate-700 text-slate-100 hover:border-blue-500'
                                      : 'bg-white border-blue-300 text-blue-900 hover:border-blue-500'
                                  }`}
                                >
                                  {word}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div
                        onDragOver={e => {
                          e.preventDefault();
                          try { e.dataTransfer.dropEffect = 'copy'; } catch {}
                        }}
                        onDrop={handleStepDrop}
                        className={`relative flex items-center rounded-xl sm:rounded-2xl border-2 transition-all ${
                          draggingStepWord
                            ? 'border-dashed border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 ring-4 ring-emerald-400/30'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        <input
                          type="text"
                          dir={currentQIsEn ? 'ltr' : 'rtl'}
                          onDragOver={e => {
                            e.preventDefault();
                            try { e.dataTransfer.dropEffect = 'copy'; } catch {}
                          }}
                          onDrop={handleStepDrop}
                          placeholder={
                            draggingStepWord
                              ? currentQIsEn ? 'Drop word right here!' : 'Ø£ÙÙ„Øª Ø§Ù„ÙƒÙ„Ù…Ø© Ù‡Ù†Ø§!'
                              : currentQIsEn ? 'Drag word here or type the missing word(s)...' : 'Ø§Ø³Ø­Ø¨ Ø§Ù„ÙƒÙ„Ù…Ø© Ù‡Ù†Ø§ Ø£Ùˆ Ø§ÙƒØªØ¨ Ø§Ù„ÙƒÙ„Ù…Ø© Ø§Ù„Ù†Ø§Ù‚ØµØ©...'
                          }
                          value={currentVal}
                          onChange={e => setStudentAnswers(prev => ({ ...prev, [currentQ.id]: e.target.value }))}
                          className={`w-full p-3.5 rounded-xl sm:rounded-2xl text-sm font-bold ${inputClasses} border-0 focus:outline-none focus:ring-2 focus:ring-blue-500`}
                        />
                        {currentVal && (
                          <button
                            type="button"
                            onClick={() => setStudentAnswers(prev => ({ ...prev, [currentQ.id]: '' }))}
                            className="mx-2 w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 hover:bg-rose-500 hover:text-white text-slate-700 dark:text-slate-200 text-xs font-black flex items-center justify-center shrink-0 cursor-pointer"
                            title={currentQIsEn ? 'Clear' : 'Ù…Ø³Ø­'}
                          >
                            Ã—
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* TYPE 4: Answer / Essay (Short Answer) */}
                {currentQ.questionType !== 'true_false' && !isCompletePaperQuestion(currentQ) && (!currentQ.options || currentQ.options.length === 0) && (
                  <div dir={currentQIsEn ? 'ltr' : 'rtl'} className="pt-2 sm:pt-4">
                    <textarea
                      rows={4}
                      dir={currentQIsEn ? 'ltr' : 'rtl'}
                      placeholder={currentQIsEn ? 'Write your answer clearly here...' : 'Ø§ÙƒØªØ¨ Ø¥Ø¬Ø§Ø¨ØªÙƒ Ù‡Ù†Ø§ Ø¨ÙˆØ¶ÙˆØ­...'}
                      value={studentAnswers[currentQ.id] || ''}
                      onChange={e => setStudentAnswers(prev => ({ ...prev, [currentQ.id]: e.target.value }))}
                      className={`w-full p-3 sm:p-4 rounded-xl sm:rounded-2xl border text-xs sm:text-sm font-medium ${inputClasses} focus:outline-none focus:ring-2 focus:ring-blue-500`}
                    />
                  </div>
                )}
                {/* Practice Mode Instant Feedback & Explanation Card */}
                {isPracticeMode && practiceCheckMap[currentQ.id] && !practiceCheckMap[currentQ.id].checking && (
                  <div
                    className={`mt-4 p-4 rounded-2xl border-2 space-y-2 animate-in fade-in ${
                      practiceCheckMap[currentQ.id].isCorrect
                        ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-500 text-emerald-950 dark:text-emerald-100'
                        : 'bg-rose-50 dark:bg-rose-950/35 border-rose-500 text-rose-950 dark:text-rose-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-xs sm:text-sm flex items-center gap-1.5">
                        {practiceCheckMap[currentQ.id].isCorrect ? 'âœ… Ø£Ø­Ø³Ù†Øª! Ø¥Ø¬Ø§Ø¨Ø© ØµØ­ÙŠØ­Ø©' : 'âŒ Ø¥Ø¬Ø§Ø¨Ø© ØºÙŠØ± Ø¯Ù‚ÙŠÙ‚Ø©'}
                      </span>
                      <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-slate-900">
                        ÙˆØ¶Ø¹ Ø§Ù„ØªØ¯Ø±ÙŠØ¨ Ø§Ù„ÙÙˆØ±ÙŠ
                      </span>
                    </div>
                    {!practiceCheckMap[currentQ.id].isCorrect && practiceCheckMap[currentQ.id].correctAnswer && (
                      <div className="text-xs font-bold bg-white/90 dark:bg-slate-900/90 p-2.5 rounded-xl border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200">
                        âœ“ Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„ØµØ­ÙŠØ­Ø©: {practiceCheckMap[currentQ.id].correctAnswer}
                      </div>
                    )}
                    <SmartQuestionTranslationBox
                      question={{
                        ...currentQ,
                        correctAnswer: practiceCheckMap[currentQ.id].correctAnswer || currentQ.correctAnswer,
                        explanation: practiceCheckMap[currentQ.id].explanation || practiceCheckMap[currentQ.id].feedback || currentQ.explanation
                      }}
                      showAnswer={true}
                      autoFetch={true}
                      compact={true}
                    />
                  </div>
                )}
                  </div>
                );
              })()}

              {/* Sticky Navigation Controls */}
              <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 p-3 sm:p-4 shadow-xl rounded-2xl flex items-center justify-between gap-2 flex-wrap">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => {
                    const nextIdx = Math.max(0, currentIndex - 1);
                    flushCurrentQuestionTiming(questions[nextIdx]?.id);
                    setCurrentIndex(nextIdx);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`px-4 sm:px-5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    currentIndex === 0
                      ? 'opacity-30 cursor-not-allowed border-transparent'
                      : isDarkMode
                      ? 'border-slate-700 text-slate-300 hover:bg-slate-850'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>Ø§Ù„Ø³Ø§Ø¨Ù‚</span>
                </button>

                {isPracticeMode && String(studentAnswers[currentQ.id] || '').trim().length > 0 && !practiceCheckMap[currentQ.id] && (
                  <button
                    type="button"
                    onClick={() => handleCheckPracticeQuestion(currentQ)}
                    className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>ØªØ­Ù‚Ù‚ Ù…Ù† Ø¥Ø¬Ø§Ø¨ØªÙŠ ÙˆØ§Ø¹Ø±Ø¶ Ø§Ù„Ø´Ø±Ø­ ðŸ’¡</span>
                  </button>
                )}

                {isLastQuestion ? (
                  <button
                    type="button"
                    onClick={async () => {
                      if (isPracticeMode && String(studentAnswers[currentQ.id] || '').trim().length > 0 && !practiceCheckMap[currentQ.id]) {
                        await handleCheckPracticeQuestion(currentQ);
                        return;
                      }
                      handleSubmitExam(false);
                    }}
                    className="px-5 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 shadow-lg shadow-emerald-500/25 active:scale-95 transition-all cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>ØªØ³Ù„ÙŠÙ… Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± ÙˆØ¥Ù†Ù‡Ø§Ø¡ ðŸ</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      if (isPracticeMode && String(studentAnswers[currentQ.id] || '').trim().length > 0 && !practiceCheckMap[currentQ.id]) {
                        await handleCheckPracticeQuestion(currentQ);
                        return;
                      }
                      const nextIdx = Math.min(questions.length - 1, currentIndex + 1);
                      flushCurrentQuestionTiming(questions[nextIdx]?.id);
                      setCurrentIndex(nextIdx);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-5 sm:px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-md shadow-blue-500/20 active:scale-95 transition-all cursor-pointer"
                  >
                    <span>Ø§Ù„Ø³Ø¤Ø§Ù„ Ø§Ù„ØªØ§Ù„ÙŠ</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Side Question Dashboard Palette (Desktop / Tablet) */}
            <aside className="hidden lg:block lg:col-span-4 sticky top-24 space-y-4">
              <div className={`${cardClasses} border rounded-3xl p-5 shadow-xl space-y-4`}>
                {/* Header & Progress */}
                <div className="flex items-center justify-between border-b pb-3 border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 flex items-center justify-center">
                      <LayoutGrid className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-800 dark:text-slate-200">Ø®Ø±ÙŠØ·Ø© Ø£Ø³Ø¦Ù„Ø© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±</h4>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">Ø§Ù†Ù‚Ø± Ø¹Ù„Ù‰ Ø£ÙŠ Ø±Ù‚Ù… Ù„Ù„Ø§Ù†ØªÙ‚Ø§Ù„ Ù„Ù‡ Ù…Ø¨Ø§Ø´Ø±Ø©</p>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-black text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-2.5 py-1 rounded-xl">
                    {progressPercent}%
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      ØªÙ… Ø§Ù„Ø­Ù„: {answeredCount} Ø³Ø¤Ø§Ù„
                    </span>
                    <span className="text-amber-600 dark:text-amber-400 font-bold">
                      Ù…ØªØ¨Ù‚ÙŠ: {questions.length - answeredCount}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-emerald-500 to-teal-500 h-full transition-all duration-300 rounded-full"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                {/* Legend */}
                <div className="flex items-center justify-between text-[10px] pt-1 text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                    <span>ØªÙ…Øª Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø©</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600 ring-2 ring-blue-300 inline-block" />
                    <span>Ø§Ù„Ø³Ø¤Ø§Ù„ Ø§Ù„Ø­Ø§Ù„ÙŠ</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-700 inline-block" />
                    <span>Ù„Ù… ÙŠÙØ¬Ø¨ Ø¨Ø¹Ø¯</span>
                  </div>
                </div>

                {/* Question Circles Grid */}
                <div className="grid grid-cols-5 gap-2 pt-2 max-h-[360px] overflow-y-auto pr-0.5">
                  {displayQuestions.map((q, idx) => {
                    const isAnswered = String(studentAnswers[q.id] || '').trim().length > 0;
                    const isCurrent = idx === currentIndex;
                    return (
                      <button
                        key={q.id || idx}
                        type="button"
                        onClick={() => {
                          setCurrentIndex(idx);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`h-10 rounded-2xl text-xs font-black flex flex-col items-center justify-center transition-all cursor-pointer relative ${
                          isCurrent
                            ? 'ring-4 ring-blue-400/50 bg-blue-600 text-white shadow-lg shadow-blue-500/30 scale-105 z-10'
                            : isAnswered
                            ? 'bg-emerald-500 text-white shadow-sm hover:bg-emerald-600'
                            : isDarkMode
                            ? 'bg-slate-800 text-slate-400 border border-slate-700 hover:border-slate-500 hover:text-slate-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-slate-900'
                        }`}
                        title={`Ø§Ù†ØªÙ‚Ø§Ù„ Ù„Ù„Ø³Ø¤Ø§Ù„ Ø±Ù‚Ù… ${idx + 1}`}
                      >
                        <span>{idx + 1}</span>
                        {isAnswered && !isCurrent && (
                          <Check className="w-3 h-3 stroke-[3] text-white/90" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Quick Submit Action */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleSubmitExam(false)}
                    className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-black flex items-center justify-center gap-2 shadow-md shadow-emerald-500/20 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>ØªØ³Ù„ÙŠÙ… ÙˆØ±Ù‚Ø© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± ({answeredCount}/{questions.length})</span>
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </main>
        )}
        </div>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // PHASE: SUBMITTING
  // ----------------------------------------------------
  if (phase === 'submitting') {
    return (
      <div className={`min-h-screen ${containerClasses} flex flex-col items-center justify-center p-4 transition-colors relative`}>
        {renderTopCloseButton()}
        <div className="w-14 h-14 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-lg font-bold">Ø¬Ø§Ø±ÙŠ ØªØ³Ù„ÙŠÙ… ÙˆØªØµØ­ÙŠØ­ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±...</h2>
        <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} mt-1`}>
          ÙŠØªÙ… Ø§Ø­ØªØ³Ø§Ø¨ Ø§Ù„Ø¯Ø±Ø¬Ø§Øª ÙˆØ¥Ø¹Ø¯Ø§Ø¯ ØªÙ‚Ø±ÙŠØ± Ø§Ù„Ø£Ø¯Ø§Ø¡
        </p>
      </div>
    );
  }

  // ----------------------------------------------------
  // PHASE 3: RESULTS SCREEN (CLEAN, NO STUDENT TAMPERING)
  // ----------------------------------------------------
  if (phase === 'result' && submissionResult) {
    return (
      <div className={`min-h-full w-full overflow-auto ${containerClasses} flex flex-col items-center justify-start py-10 px-3 sm:px-6 transition-colors dir-rtl relative`}>
        {/* Prominent Floating Close Button */}
        {renderTopCloseButton()}

        {/* Zoom Controls Bar for Results */}
        <div className="fixed top-3 left-16 sm:top-4 sm:left-16 z-[95] flex items-center gap-1 bg-slate-900/90 text-white border border-slate-700 rounded-xl px-1.5 sm:px-2 py-1 text-[11px] font-bold shadow-xl backdrop-blur-md">
          <span className="hidden sm:inline text-slate-400 ml-1">ØªÙƒØ¨ÙŠØ±:</span>
          <button
            type="button"
            onClick={() => setExamZoomScale(prev => Math.max(0.75, +(prev - 0.15).toFixed(2)))}
            className="px-1.5 py-0.5 rounded bg-slate-800 text-white hover:bg-slate-700 cursor-pointer"
            title="ØªØµØºÙŠØ± (-)"
          >
            -
          </button>
          <button
            type="button"
            onClick={() => setExamZoomScale(1.0)}
            className="font-mono px-1 hover:text-amber-300 cursor-pointer"
            title="Ø¥Ø¹Ø§Ø¯Ø© Ø§Ù„Ø¶Ø¨Ø· Ø¥Ù„Ù‰ 100%"
          >
            {Math.round(examZoomScale * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setExamZoomScale(prev => Math.min(1.8, +(prev + 0.15).toFixed(2)))}
            className="px-1.5 py-0.5 rounded bg-slate-800 text-white hover:bg-slate-700 cursor-pointer"
            title="ØªÙƒØ¨ÙŠØ± (+)"
          >
            +
          </button>
        </div>

        {/* Zoom Scale Wrapper */}
        <div className="w-full max-w-3xl flex flex-col items-center pb-24" style={{ zoom: examZoomScale }}>
        <div className={`max-w-2xl w-full ${cardClasses} border rounded-2xl sm:rounded-3xl p-5 sm:p-8 space-y-5 sm:space-y-6 my-4 pt-10 sm:pt-8 shadow-2xl`}>

          {/* Trophy Header */}
          <div className="text-center space-y-3">
            <div
              className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center shadow-xl ${
                submissionResult.passed
                  ? 'bg-gradient-to-tr from-amber-500 to-yellow-400 text-slate-950 shadow-amber-500/30'
                  : isDarkMode
                  ? 'bg-slate-800 text-amber-400'
                  : 'bg-slate-100 text-amber-600'
              }`}
            >
              {submissionResult.passed ? <Trophy className="w-10 h-10 animate-bounce" /> : <AlertCircle className="w-10 h-10" />}
            </div>

            <div>
              <span className="text-xs text-blue-500 font-bold uppercase tracking-wider block">
                Ù†ØªÙŠØ¬Ø© Ø§Ù„ØªÙ‚ÙŠÙŠÙ…
              </span>
              <h2 className="text-2xl font-black mt-1">
                {submissionResult.passed ? 'Ù…Ø¨Ø§Ø±Ùƒ Ø§Ù„Ù†Ø¬Ø§Ø­ ÙˆØ§Ù„ØªÙÙˆÙ‚! ðŸŽ‰' : 'ØªÙ… ØªØ³Ù„ÙŠÙ… Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±'}
              </h2>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} mt-0.5`}>
                Ø§Ù„Ù…ØªØ¯Ø±Ø¨: <span className="font-bold">{submissionResult.traineeName}</span> â€¢ ÙƒÙˆØ¯: {submissionResult.traineeCode}
              </p>
            </div>
          </div>

          {/* Score Showcase with Harmonious Colors */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className={`${subCardClasses} p-4 rounded-2xl border`}>
              <span className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} block mb-1`}>Ø§Ù„Ø¯Ø±Ø¬Ø© Ø§Ù„Ù…Ø­Ù‚Ù‚Ø©</span>
              <p className="text-xl sm:text-2xl font-black text-emerald-500">
                {submissionResult.score} / {submissionResult.totalMarks}
              </p>
            </div>

            <div className={`${subCardClasses} p-4 rounded-2xl border`}>
              <span className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} block mb-1`}>Ø§Ù„Ù†Ø³Ø¨Ø©</span>
              <p className="text-xl sm:text-2xl font-black text-blue-500">
                {submissionResult.percentage}%
              </p>
            </div>

            <div className={`${subCardClasses} p-4 rounded-2xl border`}>
              <span className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} block mb-1`}>Ø§Ù„ØªÙ‚Ø¯ÙŠØ±</span>
              <p className={`text-lg sm:text-xl font-black ${submissionResult.passed ? 'text-amber-500' : 'text-slate-400'}`}>
                {submissionResult.passed ? submissionResult.rating : 'ÙŠØ­ØªØ§Ø¬ Ù…ØªØ§Ø¨Ø¹Ø©'}
              </p>
            </div>
          </div>

          {/* Behavioral, Speed & Intuition Report Card */}
          {(submissionResult.behavioralReport || submissionResult.result?.behavioralReport) && (() => {
            const br = submissionResult.behavioralReport || submissionResult.result?.behavioralReport;
            return (
              <div className={`p-4 rounded-2xl border-2 space-y-2.5 text-xs ${
                isDarkMode
                  ? 'bg-indigo-950/35 border-indigo-700/60 text-indigo-100'
                  : 'bg-indigo-50/80 border-indigo-200 text-indigo-950'
              }`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-black text-sm flex items-center gap-1.5">
                    <span>âš¡ ØªÙ‚Ø±ÙŠØ± Ø§Ù„Ø£Ø¯Ø§Ø¡ ÙˆØ³Ø±Ø¹Ø© Ø§Ù„Ø¨Ø¯ÙŠÙ‡Ø© ÙˆØ§Ù„ØªØ±ÙƒÙŠØ²</span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white font-black text-[11px]">
                    {br.speedRating}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-900/80">
                    <span className="text-[10px] text-slate-500 block">Ù…ØªÙˆØ³Ø· Ø²Ù…Ù† Ø§Ù„Ø³Ø¤Ø§Ù„</span>
                    <strong className="font-mono text-indigo-600 dark:text-indigo-300">{br.avgSecondsPerQuestion} Ø«</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-900/80">
                    <span className="text-[10px] text-slate-500 block">Ù…Ø¤Ø´Ø± Ø§Ù„Ø¨Ø¯ÙŠÙ‡Ø©</span>
                    <strong className="font-mono text-emerald-600 dark:text-emerald-300">{br.intuitionScore}/100</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-900/80">
                    <span className="text-[10px] text-slate-500 block">ØªÙ†Ø¨ÙŠÙ‡Ø§Øª Ø§Ù„ØªØ±ÙƒÙŠØ²</span>
                    <strong className="font-mono text-amber-600 dark:text-amber-300">{br.focusWarnings}</strong>
                  </div>
                </div>
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  {br.focusDiscipline}
                </div>
              </div>
            );
          })()}

          {/* Status Notice */}
          {submissionResult.passed ? (
            <div className={`p-3 rounded-2xl flex items-center gap-2.5 text-xs border ${
              isDarkMode
                ? 'bg-emerald-950/40 border-emerald-900/60 text-emerald-300'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}>
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>ØªÙ… Ø±ØµØ¯ Ø¯Ø±Ø¬Ø§ØªÙƒ ÙÙŠ Ø³Ø¬Ù„ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø¨Ù†Ø¬Ø§Ø­.</span>
            </div>
          ) : (
            <div className={`p-3.5 rounded-2xl text-xs space-y-1 border ${
              isDarkMode
                ? 'bg-amber-950/40 border-amber-900/60 text-amber-200'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}>
              <p className="font-bold flex items-center gap-1.5 text-amber-500">
                <RotateCcw className="w-4 h-4" />
                <span>Ø¥Ø´Ø¹Ø§Ø± Ø§Ù„Ù†ØªÙŠØ¬Ø©:</span>
              </p>
              <p className="text-[11px] leading-relaxed">
                Ù„Ù… ÙŠØªÙ… Ø§Ø¬ØªÙŠØ§Ø² Ø¯Ø±Ø¬Ø© Ø§Ù„Ù†Ø¬Ø§Ø­ ÙÙŠ Ù‡Ø°Ù‡ Ø§Ù„Ù…Ø­Ø§ÙˆÙ„Ø©. ÙŠÙ…ÙƒÙ†Ùƒ Ù…Ø±Ø§Ø¬Ø¹Ø© Ø§Ù„Ø£Ø³Ø¦Ù„Ø© ÙˆØ§Ù„Ø¥Ø¬Ø§Ø¨Ø§Øª Ø§Ù„Ù†Ù…ÙˆØ°Ø¬ÙŠØ© Ø£Ø¯Ù†Ø§Ù‡ Ù„ØªØ¹Ø²ÙŠØ² Ø§Ù„Ù…Ù‡Ø§Ø±Ø§Øª.
              </p>
            </div>
          )}

          {/* Action Toolbar (NO delete button for students!) */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {isPreviewMode && (
              <button
                type="button"
                onClick={handleRetakeExam}
                className="py-2.5 px-5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Ø¥Ø¹Ø§Ø¯Ø© Ø§Ù„ØªØ¬Ø±Ø¨Ø© (Ù…Ø¹Ø§ÙŠÙ†Ø©) ðŸ”„</span>
              </button>
            )}

            {submissionResult.passed && (
              <button
                type="button"
                onClick={handleShareResult}
                className="py-2.5 px-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Ù…Ø´Ø§Ø±ÙƒØ© Ø§Ù„Ù†ØªÙŠØ¬Ø© ðŸ’¬</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className={`py-2.5 px-5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition-colors cursor-pointer ${
                isDarkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-750'
                  : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Printer className="w-4 h-4" />
              <span>Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„Ù†ØªÙŠØ¬Ø© ðŸ–¨ï¸</span>
            </button>

            <button
              type="button"
              onClick={() => setShowGradedPaperModal(prev => !prev)}
              className="py-2.5 px-5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{showGradedPaperModal ? 'Ø¥Ø®ÙØ§Ø¡ ÙˆØ±Ù‚Ø© Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„Ù…ØµØ­Ø­Ø©' : 'Ø¹Ø±Ø¶ ÙˆØ·Ø¨Ø§Ø¹Ø© Ø§Ù„ÙˆØ±Ù‚Ø© Ø§Ù„Ù…ØµØ­Ø­Ø©'}</span>
            </button>

            <button
              type="button"
              onClick={handleClose}
              className={`py-2.5 px-6 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                isDarkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-750'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              <span>Ø¥ØºÙ„Ø§Ù‚</span>
            </button>
          </div>

          {/* Full Graded Printable Exam Paper with Stamp */}
          {showGradedPaperModal && displayQuestions.length > 0 && (() => {
            const reviewByQuestionId: Record<string, any> = {};
            const reviewByQuestionText: Record<string, any> = {};
            (submissionResult.answerReview || []).forEach((rv: any) => {
              if (!rv) return;
              if (rv.questionId) reviewByQuestionId[String(rv.questionId)] = rv;
              if (rv.questionText) reviewByQuestionText[String(rv.questionText)] = rv;
            });
            return (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <PrintableInteractiveExamPaper
                title={localizedExam.title || examData?.title || 'Exam Result Paper'}
                subtitle={localizedExam.subtitle || examData?.courseName || '2026 / 2027 Languages'}
                gradeLabel={(() => {
                  const candidates = [
                    examData?.gradeLabel,
                    examData?.grade,
                    examData?.gradeKey,
                    examData?.title,
                    matchedStudent?.grade,
                    matchedStudent?.schoolGrade,
                    matchedStudent?.groupGrade,
                    matchedStudent?.groupName,
                    examData?.groupName,
                    examData?.courseName
                  ].filter(Boolean);
                  const found = candidates.map(c => detectGradeDisplayInfo(String(c))).find(i => i.explicit);
                  return found
                    ? (examLang === 'ar' ? found.arLabel : found.enLabel)
                    : String(examData?.gradeLabel || examData?.grade || matchedStudent?.grade || '').trim();
                })()}
                gradeKey={[
                  examData?.gradeKey,
                  examData?.gradeLabel,
                  examData?.grade,
                  examData?.title,
                  matchedStudent?.grade,
                  matchedStudent?.groupName,
                  examData?.groupName,
                  examData?.courseName
                ].filter(Boolean).join(' â€¢ ')}
                groupName={matchedStudent?.groupName || examData?.groupName || ''}
                extraWordBank={Array.isArray(localizedExam.wordBank) ? localizedExam.wordBank : Array.isArray(examData?.wordBank) ? examData.wordBank : undefined}
                defaultLanguage={examLang}
                language={examLang}
                onLanguageChange={handleToggleExamLanguage}
                durationMinutes={examData?.durationMinutes || 15}
                questions={displayQuestions}
                studentName={submissionResult.traineeName || matchedStudent?.fullName || studentNameInput}
                studentAnswers={studentAnswers}
                onAnswerChange={() => {}}
                onRetake={isPreviewMode ? handleRetakeExam : undefined}
                isSubmitted={true}
                isPreviewMode={isPreviewMode}
                readOnly={true}
                strict15Marks={Boolean(examData?.strict15)}
                defaultStyle={examData?.paperStyle || (/prep|Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ|Ø§Ø¹Ø¯Ø§Ø¯ÙŠ/i.test(`${examData?.title || ''} ${examData?.courseName || ''} ${matchedStudent?.grade || ''}`) ? 'review_violet' : 'nagah_official')}
                scoreOverride={{
                  score: submissionResult.score,
                  totalMarks: submissionResult.totalMarks,
                  percentage: submissionResult.percentage,
                  rating: submissionResult.rating
                }}
                reviewByQuestionId={reviewByQuestionId}
                reviewByQuestionText={reviewByQuestionText}
              />
            </div>
            );
          })()}

          {/* Trainer Review / Bonus Marks Banner */}
          {(submissionResult.updatedByTrainer || Number(submissionResult.bonusMarks) > 0) && (
            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400/70 text-amber-900 dark:text-amber-200 text-xs font-black flex flex-wrap items-center justify-between gap-2">
              <span>
                âœ¨ ØªÙ… ØªØ­Ø¯ÙŠØ« Ø¯Ø±Ø¬ØªÙƒ ÙˆÙ…Ø±Ø§Ø¬Ø¹Ø© Ø¥Ø¬Ø§Ø¨Ø§ØªÙƒ Ù…Ù† Ø§Ù„Ù…Ø¯Ø±Ø¨
                {Number(submissionResult.bonusMarks) > 0 ? ` (Ø¨Ù‡Ø§ +${submissionResult.bonusMarks} Ø¯Ø±Ø¬Ø© Ø¨ÙˆÙ†Øµ / ØªÙ‚Ø¯ÙŠØ±ÙŠØ©! ðŸŽ)` : ''}
              </span>
              {submissionResult.bonusNote && (
                <span className="text-[11px] bg-white/80 dark:bg-slate-900 px-2.5 py-0.5 rounded-lg border border-amber-300 dark:border-amber-600">
                  {submissionResult.bonusNote}
                </span>
              )}
            </div>
          )}

          {/* Question Review Section */}
          {submissionResult.answerReview && submissionResult.answerReview.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <h4 className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Ù…Ø±Ø§Ø¬Ø¹Ø© Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø§Øª Ø§Ù„Ù†Ù…ÙˆØ°Ø¬ÙŠØ© ({submissionResult.answerReview.length} Ø³Ø¤Ø§Ù„):
              </h4>

              <div className="space-y-3 pr-1">
                {submissionResult.answerReview.map((rev: any, rIdx: number) => {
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
                      key={rIdx}
                      className={`p-4 rounded-2xl border-2 text-xs space-y-2.5 transition-all shadow-xs ${
                        isCorrect
                          ? isDarkMode
                            ? 'bg-emerald-950/25 border-emerald-600/70 text-emerald-100'
                            : 'bg-emerald-50/90 border-emerald-400 text-emerald-950'
                          : isPartial
                          ? isDarkMode
                            ? 'bg-amber-950/25 border-amber-600/70 text-amber-100'
                            : 'bg-amber-50/90 border-amber-400 text-amber-950'
                          : isDarkMode
                            ? 'bg-rose-950/25 border-rose-600/70 text-rose-100'
                            : 'bg-rose-50/80 border-rose-300 text-rose-950'
                      }`}
                    >
                      {/* Question Header & Verification Badge */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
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
                          <span className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100">
                            Ø§Ù„Ø³Ø¤Ø§Ù„ {rev.questionNumber || (rIdx + 1)}: {rev.questionText}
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

                          <span className={`px-2.5 py-0.5 rounded-xl font-mono font-black text-xs ${
                            isCorrect
                              ? 'bg-emerald-600 text-white'
                              : isPartial
                              ? 'bg-amber-500 text-white'
                              : 'bg-rose-600 text-white'
                          }`}>
                            {mEarned} / {mTotal} Ø¯Ø±Ø¬Ø©
                          </span>
                        </div>
                      </div>

                      {/* Answer Display */}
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
                          {/* Wrong student answer box in red */}
                          <div className="p-3 rounded-xl bg-rose-100/70 dark:bg-rose-950/60 border-2 border-rose-300 dark:border-rose-800 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400">Ø¥Ø¬Ø§Ø¨ØªÙƒ Ø§Ù„ØªÙŠ ÙƒØªØ¨ØªÙ‡Ø§:</span>
                              <span className="text-rose-600 font-black text-xs">âœ—</span>
                            </div>
                            <p className="font-black text-xs text-rose-900 dark:text-rose-200">
                              {rev.studentAnswer || '(Ù„Ù… ØªØªÙ… Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø©)'}
                            </p>
                          </div>

                          {/* Green Model Correct Answer box with Check */}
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

                      {/* Bilingual Explanations (Arabic & English) */}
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
                              <span className="font-black text-indigo-600 ml-1">ðŸ’¡ Ø§Ù„Ø´Ø±Ø­ ÙˆØ§Ù„ØªÙˆØ¶ÙŠØ­:</span>
                              <span>{generalExp}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {rev.trainerNote && (
                        <div className="text-[11px] p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 font-bold">
                          <span>âœï¸ Ù…Ù„Ø§Ø­Ø¸Ø© Ø§Ù„Ù…Ø¯Ø±Ø¨: </span>
                          <span>{rev.trainerNote}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
        </div>
      </div>
    );
  }

  return null;
};
