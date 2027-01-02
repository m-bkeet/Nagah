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
  saveOfflineExamDraft,
  getOfflineExamDraft,
  clearOfflineExamDraft,
  gradeExamLocallyFromSealedBundle,
  generateSealedSeed,
  sealExamAnswerKeys
} from '../utils/sealedExamVault';
import { enqueueQuotaItem } from '../services/quotaGatewayService';
import {
  PrintableInteractiveExamPaper,
  buildStandard15MarkPaper,
  detectGradeDisplayInfo,
  isCompletePaperQuestion,
  isScientificTermQuestion,
  isCorrectUnderlinedQuestion,
  renderStatementWithRedUnderline
} from '../components/exams/PrintableInteractiveExamPaper';
import {
  renderHighlightedQuestionText,
  SmartQuestionTranslationBox,
  OptionTranslationBadge,
  ExamPrivacyOverlay
} from '../utils/examKeywordHighlighter';
import {
  localizeExamQuestionsAndMeta,
  translateStudentAnswersForLang,
  mapAnswersToServerCanonical,
  extractQuestionSourceMeta
} from '../utils/bilingualExamTranslator';
import { cleanRedundantExplanation } from '../data/prebakedBilingualExams';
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
  initialStudentName?: string;
  onBack?: () => void;
}

export const PublicInteractiveExamView: React.FC<PublicInteractiveExamViewProps> = ({
  directExamId,
  isPreviewMode: isPreviewProp,
  initialStudentCode,
  initialStudentName,
  onBack
}) => {
  // Theme state: defaults to Light Mode (الوضع النهاري المريح)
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
    setStudentAnswers(prev => {
      const next = translateStudentAnswersForLang(prev, nextLang, questions);
      studentAnswersRef.current = next;
      return next;
    });
  }, [questions]);

  const localizedExam = useMemo(
    () => localizeExamQuestionsAndMeta(examData, questions, examLang),
    [examData, questions, examLang]
  );
  const displayQuestions = localizedExam.questions;

  const isLabEmbeddedMode = Boolean(
    initialStudentCode ||
    (typeof window !== 'undefined' && /^\/lab(\/|$)/i.test(window.location.pathname || ''))
  );

  // Student identification state (NEVER read previous student's cached localStorage code on shared Lab PCs)
  const [studentCodeInput, setStudentCodeInput] = useState<string>(() => {
    if (isPreviewMode) return 'DEMO-PREVIEW';
    if (initialStudentCode) return initialStudentCode;
    const urlCode = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('code') : '';
    if (urlCode) return urlCode;
    if (isLabEmbeddedMode) return '';
    return typeof localStorage !== 'undefined' ? localStorage.getItem('student_session_code') || '' : '';
  });
  const [studentNameInput, setStudentNameInput] = useState<string>(() => {
    if (isPreviewMode) return 'معاينة تجريبية';
    return initialStudentName ? String(initialStudentName) : '';
  });
  const [matchedStudent, setMatchedStudent] = useState<any>(null);
  const [isLookingUp, setIsLookingUp] = useState<boolean>(false);
  const [alreadySubmittedLock, setAlreadySubmittedLock] = useState<{ result?: any; message: string } | null>(null);
  const [retakeAllowedNotice, setRetakeAllowedNotice] = useState<boolean>(false);
  const [isCheckingAttempt, setIsCheckingAttempt] = useState<boolean>(false);
  const [loadingSubmittedReview, setLoadingSubmittedReview] = useState<boolean>(false);
  const [reviewMistakeFilter, setReviewMistakeFilter] = useState<'all' | 'wrong'>('all');
  const autoRedirectedReviewKeyRef = useRef<string>('');
  const handleViewSubmittedReviewRef = useRef<(codeOverride?: string) => Promise<void>>(async () => {});

  // Keep studentCodeInput strictly synced when a different student logs in on the same shared Lab PC
  useEffect(() => {
    if (isPreviewMode || !initialStudentCode) return;
    setStudentCodeInput(initialStudentCode);
    if (initialStudentName) setStudentNameInput(initialStudentName);
    setMatchedStudent(null);
    setAlreadySubmittedLock(null);
    setRetakeAllowedNotice(false);
    autoRedirectedReviewKeyRef.current = '';
  }, [initialStudentCode, initialStudentName, isPreviewMode]);

  // Testing state
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [studentAnswers, setStudentAnswers] = useState<Record<string, string>>({});
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(1800); // 30 mins default
  const [startTime, setStartTime] = useState<number>(0);
  const [confirmUnansweredOpen, setConfirmUnansweredOpen] = useState<boolean>(false);
  const [offlineSyncState, setOfflineSyncState] = useState<'synced' | 'queued' | 'syncing'>('synced');
  const [examCachedOffline, setExamCachedOffline] = useState<boolean>(false);

  // Automatic background sync for offline exam attempts when mobile reconnects to internet
  useEffect(() => {
    const PENDING_EXAM_SYNC_KEY = 'nagah_pending_exam_submissions_v1';
    const flushPendingExamSubmissions = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      try {
        const raw = localStorage.getItem(PENDING_EXAM_SYNC_KEY);
        if (!raw) return;
        const queue = JSON.parse(raw);
        if (!Array.isArray(queue) || queue.length === 0) return;
        setOfflineSyncState('syncing');
        const remaining: any[] = [];
        let syncedCount = 0;
        for (const item of queue) {
          try {
            const res = await api.submitPublicExam(item.examId, item.payload);
            if (res && res.success) {
              syncedCount++;
            } else {
              remaining.push(item);
            }
          } catch {
            remaining.push(item);
          }
        }
        if (remaining.length === 0) {
          localStorage.removeItem(PENDING_EXAM_SYNC_KEY);
          setOfflineSyncState('synced');
          if (syncedCount > 0) {
            showExamToast(`✅ تمت مزامنة ${syncedCount} محاولة اختبار محفوظة محلياً مع الخادم تلقائياً!`, 'success');
          }
        } else {
          localStorage.setItem(PENDING_EXAM_SYNC_KEY, JSON.stringify(remaining));
          setOfflineSyncState('queued');
        }
      } catch {}
    };

    flushPendingExamSubmissions();
    window.addEventListener('online', flushPendingExamSubmissions);
    return () => window.removeEventListener('online', flushPendingExamSubmissions);
  }, []);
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
  const [hoveredChoiceKey, setHoveredChoiceKey] = useState<string | null>(null);
  const [cheatWarningsCount, setCheatWarningsCount] = useState<number>(0);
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
  const studentAnswersRef = useRef<Record<string, string>>({});
  const hiddenSinceRef = useRef<number | null>(null);
  const [timeExpiredNotice, setTimeExpiredNotice] = useState<boolean>(false);
  const questionTimingsRef = useRef<Record<string, number>>({});
  const activeQuestionStartRef = useRef<{ qId: string; enteredAt: number } | null>(null);
  const [highlightedReviewQNum, setHighlightedReviewQNum] = useState<number | null>(null);
  const updateStudentAnswer = useCallback((qId: string, val: string) => {
    setStudentAnswers((prev) => {
      const next = { ...prev, [qId]: val };
      studentAnswersRef.current = next;
      return next;
    });
  }, []);
  useEffect(() => {
    timeLeftRef.current = timeLeftSeconds;
  }, [timeLeftSeconds]);
  useEffect(() => {
    studentAnswersRef.current = studentAnswers;
  }, [studentAnswers]);

  // Signal active exam state to global Service Worker / deploy auto-reloader so mobile calls/reconnects NEVER reload the page mid-exam
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (phase === 'testing' || phase === 'submitting') {
      document.documentElement.dataset.examActive = 'true';
    } else {
      delete document.documentElement.dataset.examActive;
    }
    return () => {
      delete document.documentElement.dataset.examActive;
    };
  }, [phase]);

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
      cheatWarningsCount: override?.cheatWarningsCount ?? cheatWarningsCount,
      inLab: isLabEmbeddedMode
    };
  }, [isPreviewMode, examId, studentCodeInput, matchedStudent, studentNameInput, studentAnswers, phase, questions, currentIndex, cheatWarningsCount, isLabEmbeddedMode]);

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

  // Mobile-resilient visibility / phone-call / app-switch guard:
  // NEVER close, lock, block taps, or auto-submit on incoming calls or brief backgrounding!
  // Instead, immediately persist local IndexedDB + localStorage draft and resume smoothly on return.
  useEffect(() => {
    if (phase !== 'testing' || isPreviewMode) return;
    const persistDraftSnapshotNow = () => {
      if (!draftStorageKey) return;
      saveOfflineExamDraft({
        draftKey: draftStorageKey,
        examId,
        studentCode: String(studentCodeInput || matchedStudent?.code || '').trim(),
        studentName: String(matchedStudent?.fullName || studentNameInput || '').trim(),
        answers: studentAnswersRef.current,
        timeLeftSeconds: Math.max(60, timeLeftRef.current || 60),
        currentIndex,
        examViewMode,
        examLang,
        startTime: startTime || Date.now(),
        savedAt: Date.now()
      }).catch(() => {});
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        hiddenSinceRef.current = Date.now();
        persistDraftSnapshotNow();
        reportLiveProgress({ status: 'in_progress', answersSnapshot: studentAnswersRef.current });
      } else {
        const awayMs = hiddenSinceRef.current ? Date.now() - hiddenSinceRef.current : 0;
        hiddenSinceRef.current = null;
        if (awayMs >= 5000) {
          setCheatWarningsCount(prev => {
            const next = prev + 1;
            reportLiveProgress({ cheatWarningsCount: next, answersSnapshot: studentAnswersRef.current });
            return next;
          });
          showExamToast('✅ تم حفظ إجاباتك ووقتك تلقائياً أثناء انقطاع الشاشة — يمكنك متابعة الحل فوراً!', 'info');
        }
      }
    };
    const handleWindowBlur = () => {
      persistDraftSnapshotNow();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [phase, isPreviewMode, reportLiveProgress, draftStorageKey, examId, studentCodeInput, matchedStudent, studentNameInput, currentIndex, examViewMode, examLang, startTime]);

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

  const [lobbyGradeFilter, setLobbyGradeFilter] = useState<'all' | 'رابع' | 'خامس' | 'سادس' | 'أولى إعدادي' | 'بكالوريا'>('all');

  // Default rich public exams curriculum
  const availablePublicExams = [
    {
      id: 'g4_official_paper_15m',
      title: 'Grade 4 ICT (2026/2027) — Official 15-Mark Exam Paper (Units 1 & 2)',
      courseName: 'ICT Grade 4 — Languages (12 Official Lessons)',
      gradeKey: 'رابع',
      language: 'en' as const,
      durationMinutes: 15,
      totalMarks: 15,
      passingMarks: 8,
      icon: '📄',
      badge: 'الصف الرابع • 15 درجة',
      strict15: true,
      paperStyle: 'nagah_official' as const,
      description: 'ورقة امتحان كاملة بنفس قالب النجاح الرسمي: 4 اختر + 4 صح/خطأ + 4 أكمل ببنك كلمات + 3 أجب = 15 درجة، قابلة للحل والتصحيح الفوري والطباعة PDF.'
    },
    {
      id: 'g5_official_paper_15m',
      title: 'Grade 5 ICT (2026/2027) — Official 15-Mark Exam Paper (Units 1 & 2)',
      courseName: 'ICT Grade 5 — Languages (Term 1 Final Review)',
      gradeKey: 'خامس',
      language: 'en' as const,
      durationMinutes: 15,
      totalMarks: 15,
      passingMarks: 8,
      icon: '📝',
      badge: 'الصف الخامس • 15 درجة',
      strict15: true,
      paperStyle: 'nagah_official' as const,
      description: 'ورقة امتحان الصف الخامس الابتدائي لغات الرسمية (15 درجة) بنظام الأنماط الأربعة مع بنك كلمات وملخص تصحيح فوري.'
    },
    {
      id: 'g6_official_paper_15m',
      title: 'Grade 6 ICT (2026/2027) — Official 15-Mark Exam Paper (Units 1 & 2)',
      courseName: 'ICT Grade 6 — Languages (Term 1 Final Review)',
      gradeKey: 'سادس',
      language: 'en' as const,
      durationMinutes: 15,
      totalMarks: 15,
      passingMarks: 8,
      icon: '📘',
      badge: 'الصف السادس • 15 درجة',
      strict15: true,
      paperStyle: 'nagah_official' as const,
      description: 'ورقة امتحان الصف السادس الابتدائي لغات الرسمية (15 درجة) شاملة أسئلة الفهم والتطبيق مع تصحيح فوري وطباعة PDF.'
    },
    {
      id: 'prep1_official_paper_15m',
      title: '1st Prep ICT (2026/2027) — Official 15-Mark Model Exam (Lessons 1–10)',
      courseName: 'ICT Prep 1 — Languages (Term 1 Final Review)',
      gradeKey: 'أولى إعدادي',
      language: 'en' as const,
      durationMinutes: 20,
      totalMarks: 15,
      passingMarks: 8,
      icon: '📋',
      badge: 'ورقة 15 درجة • إعدادي',
      strict15: true,
      paperStyle: 'review_violet' as const,
      description: 'نموذج مراجعة ليلة الامتحان للصف الأول الإعدادي (10 دروس رسمية) بنفس القالب البنفسجي للمذكرة، مع تصحيح آلي وطباعة فارغة أو مصححة.'
    },
    {
      id: 'sec2_quick_review_2026',
      title: '2nd Sec Baccalaureate Languages — 10-Min Quick Review (Part 1)',
      courseName: 'Programming & AI (Languages 2026/2027)',
      gradeKey: 'بكالوريا',
      language: 'en' as const,
      durationMinutes: 10,
      totalMarks: 60,
      passingMarks: 36,
      icon: '🚀',
      badge: '٢ ثانوي لغات (١٠ دقائق)',
      description: 'اختبار مراجعة سريع لمدة 10 دقائق يشمل الأنماط الأربعة (Choose / True & False / Complete / Answer) مع تصحيح بالكلمات المفتاحية.'
    },
    {
      id: 'ict_g6_2026',
      title: 'اختبار تكنولوجيا المعلومات والاتصالات - الصف السادس الابتدائي',
      courseName: 'تكنولوجيا المعلومات والاتصالات ICT',
      gradeKey: 'سادس',
      language: 'ar' as const,
      durationMinutes: 30,
      totalMarks: 100,
      passingMarks: 60,
      icon: '💻',
      badge: 'المنهج المعتمد 2026',
      paperStyle: 'nagah_official' as const,
      description: 'اختبار تفاعلي شامل يغطي مهارات الحوسبة السحابية، أدوات الذكاء الاصطناعي والأمن الرقمي.'
    },
    {
      id: 'ict_g5_2026',
      title: 'اختبار مهارات الحاسب والإنترنت - الصف الخامس الابتدائي',
      courseName: 'تكنولوجيا المعلومات والاتصالات ICT',
      gradeKey: 'خامس',
      language: 'ar' as const,
      durationMinutes: 30,
      totalMarks: 100,
      passingMarks: 60,
      icon: '🌐',
      badge: 'تقييم مهارات',
      paperStyle: 'nagah_official' as const,
      description: 'تقييم شامل على أدوات معالجة الكلمات، الجداول الإلكترونية، والبحث الآمن على شبكة الإنترنت.'
    },
    {
      id: 'ict_g4_2026',
      title: 'اختبار أساسيات التكنولوجيا والتطبيقات - الصف الرابع الابتدائي',
      courseName: 'تكنولوجيا المعلومات والاتصالات ICT',
      gradeKey: 'رابع',
      language: 'ar' as const,
      durationMinutes: 25,
      totalMarks: 100,
      passingMarks: 60,
      icon: '🖥️',
      badge: 'تحدي الطلاب',
      paperStyle: 'nagah_official' as const,
      description: 'اختبار تفاعلي ممتع في مكونات الحاسوب ووحدات الإدخال والإخراج ومهارات الرسام والتنسيق.'
    },
    {
      id: 'general_tech_quiz',
      title: 'مسابقة التحدي التفاعلية في تكنولوجيا المستقبل والبرمجة',
      courseName: 'المهارات الرقمية المتقدمة',
      gradeKey: 'سادس',
      language: 'ar' as const,
      durationMinutes: 20,
      totalMarks: 50,
      passingMarks: 30,
      icon: '⚡',
      badge: 'تحدي مباشر',
      description: 'مسابقة حية للمتدربين لقياس سرعة البديهة والمهارات التقنية مع أوسمة وكؤوس فورية وتصحيح لحظي.'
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
        exam.gradeKey === 'رابع'
          ? '4'
          : exam.gradeKey === 'خامس'
          ? '5'
          : exam.gradeKey === 'سادس'
          ? '6'
          : exam.gradeKey === 'أولى إعدادي'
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
          : 'يرجى قراءة كل سؤال بعناية واختيار الإجابة الصحيحة قبل انتهاء الوقت.'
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
    // Always reset previous exam's answers/draft guards when switching to a different model/exam
    setStudentAnswers({});
    studentAnswersRef.current = {};
    draftRestoredRef.current = false;
    serverRestoreCheckedKeyRef.current = '';
    setSubmissionResult(null);
    setPracticeCheckMap({});
    setReviewMistakeFilter('all');
    setHighlightedReviewQNum(null);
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
            const isSec2 = /sec\s*2|2nd\s*sec|بكالوريا|بكلوريا|ثاني\s*ثانوي|تانية\s*ثانوي|s2/.test(tLower);
            const isSec1 = /sec\s*1|1st\s*sec|أول\s*ثانوي|اولى\s*ثانوي|أولى\s*ثانوي|s1|qureo/.test(tLower);
            const isLang = isSec2 || isSec1 || tLower.includes('lang') || tLower.includes('لغات') || tLower.includes('english');
            const isPrep3 = /prep\s*3|3rd\s*prep|ثالث\s*[إا]عدادي|تالتة\s*[إا]عدادي|p3/.test(tLower);
            const isPrep2 = /prep\s*2|2nd\s*prep|ثاني\s*[إا]عدادي|تانية\s*[إا]عدادي|p2/.test(tLower);
            const isPrep = isPrep3 || isPrep2 || /prep\s*1|1st\s*prep|[إا]عدادي|prep/.test(tLower);
            const isG6 = /grade\s*6|primary\s*6|ict\s*-?\s*6|\bg6\b|سادس|ساتة/.test(tLower);
            const isG5 = /grade\s*5|primary\s*5|ict\s*-?\s*5|\bg5\b|خامس|خامسة/.test(tLower);
            const isG4 = /grade\s*4|primary\s*4|ict\s*-?\s*4|\bg4\b|رابع|رابعة/.test(tLower);
            const gradeKey = isSec2
              ? 'بكالوريا'
              : isSec1
              ? 'أولى ثانوي'
              : isPrep3
              ? 'ثالث إعدادي'
              : isPrep2
              ? 'ثاني إعدادي'
              : isPrep
              ? 'أولى إعدادي'
              : isG6
              ? 'سادس'
              : isG5
              ? 'خامس'
              : isG4
              ? 'رابع'
              : 'سادس';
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
          saveOfflineExamBundle(mergedExam, enrichedQuestions)
            .then(() => setExamCachedOffline(true))
            .catch(() => {});

          const safeQuestionsForState = enrichedQuestions.map((q: any) => {
            if (isPreviewMode) return q;
            const {
              correctAnswer: _ca,
              correctAnswerAr: _caAr,
              correctAnswerEn: _caEn,
              modelAnswer: _ma,
              expectedAnswer: _ea,
              answer: _a,
              keywords: _kw,
              explanation: _ex,
              explanationAr: _exAr,
              explanationEn: _exEn,
              ...rest
            } = q || {};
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
            setErrorMessage((res as any)?.error || `عذراً، لم يتم العثور على اختبار بهذا الكود (${examId}). يرجى التأكد من الرابط أو اختيار اختبار من القائمة.`);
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
          setErrorMessage('تعذر الاتصال بالخادم لتحميل الاختبار. يرجى التحقق من اتصال الإنترنت والمحاولة مجدداً.');
          setPhase('error');
        }
      }
    };

    loadExam();
  }, [examId]);

  // Lookup student by code with debounce and IMMEDIATELY show result + saved answers if already submitted (strict single-attempt lock)
  useEffect(() => {
    if (isPreviewMode) return;
    const code = studentCodeInput.trim();
    if (!code || code.length < 2) {
      setMatchedStudent(null);
      setAlreadySubmittedLock(null);
      setRetakeAllowedNotice(false);
      return;
    }

    let cancelled = false;
    setIsLookingUp(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.lookupPublicTrainee(code, examId || undefined);
        if (cancelled) return;

        if ((res?.found || (res as any)?.success) && res?.trainee) {
          setMatchedStudent(res.trainee);
          setStudentNameInput(res.trainee.fullName || res.trainee.name || '');
        } else {
          setMatchedStudent(null);
        }

        if (res?.alreadySubmitted && res?.singleAttemptLocked) {
          const lockMsg = 'تم حل هذا الاختبار مسبقاً — تُعرض نتيجتك وإجاباتك الأخيرة فقط. لا يُسمح بإعادة المحاولة إلا بعد فتحها من المعلم.';
          setRetakeAllowedNotice(false);
          setAlreadySubmittedLock({
            result: res.existingResult || null,
            message: lockMsg
          });
          // Automatically open the student's final result & answers without letting them enter the exam again
          const redirectKey = `${examId}::${String(res?.trainee?.code || code).trim().toUpperCase()}`;
          if (phase === 'welcome' && autoRedirectedReviewKeyRef.current !== redirectKey) {
            autoRedirectedReviewKeyRef.current = redirectKey;
            void handleViewSubmittedReviewRef.current(res?.trainee?.code || code);
          }
        } else {
          setAlreadySubmittedLock(null);
          setRetakeAllowedNotice(Boolean(res?.retakeAllowed));
        }
      } catch (e) {
        if (!cancelled) setMatchedStudent(null);
      } finally {
        if (!cancelled) setIsLookingUp(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [studentCodeInput, examId, isPreviewMode, phase]);

  // Refs to prevent tearing down the live exam WebSocket on every keystroke
  const liveExamStudentRef = useRef<{ code: string; name: string; id: string; title: string }>({
    code: '',
    name: '',
    id: '',
    title: 'اختبار تفاعلي'
  });
  liveExamStudentRef.current = {
    code: String(studentCodeInput || matchedStudent?.code || '').trim(),
    name: String(matchedStudent?.fullName || studentNameInput || '').trim(),
    id: String(matchedStudent?.id || '').trim(),
    title: String(examData?.title || 'اختبار تفاعلي')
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
      portalSource: isLabEmbeddedMode ? 'lab_kiosk' : 'exam_portal',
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
                ? `⏱️ أضاف المدرب +${deltaMin} ${deltaMin === 1 ? 'دقيقة' : 'دقائق'} إضافية للاختبار!`
                : `⏱️ تم تقليل وقت الاختبار بمقدار ${Math.abs(deltaMin)} ${Math.abs(deltaMin) === 1 ? 'دقيقة' : 'دقائق'}`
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
            traineeName: liveExamStudentRef.current.name || 'طالب',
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
              text: `💡 أرسل المدرب توضيحاً للسؤال ${data.questionNumber ? `#${data.questionNumber}` : ''}: "${data.hintText || 'اضغط على زر ترجمة السؤال للمساعدة في الفهم'}"`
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
        studentName: name || undefined,
        portalSource: isLabEmbeddedMode ? 'lab_kiosk' : 'exam_portal'
      });
    }, 350);
    return () => window.clearTimeout(t);
  }, [isPreviewMode, examId, isLabEmbeddedMode, matchedStudent?.code, matchedStudent?.fullName, studentCodeInput, studentNameInput]);

  // Restore saved draft from localStorage / IndexedDB OR server checkpoint on reload / phone-call recovery
  const draftRestoredRef = useRef<boolean>(false);
  const serverRestoreCheckedKeyRef = useRef<string>('');
  useEffect(() => {
    if (isPreviewMode || !examId || questions.length === 0) return;
    if (phase !== 'welcome') return;

    let cancelled = false;
    const restoreLocalAndRemoteDraft = async () => {
      let localAnsweredCount = 0;
      if (!draftRestoredRef.current) {
        try {
          const draft = await getOfflineExamDraft(draftStorageKey || `nagah_exam_draft_latest_${examId}`, examId);
          if (!cancelled && draft && draft.savedAt && Date.now() - Number(draft.savedAt) <= 12 * 60 * 60 * 1000) {
            const draftStudentCode = String(draft.studentCode || '').trim().toUpperCase();
            const currentCode = String(studentCodeInput || matchedStudent?.code || '').trim().toUpperCase();
            const belongsToSameStudent =
              !currentCode || !draftStudentCode || currentCode === draftStudentCode;
            if (belongsToSameStudent && draft.answers && typeof draft.answers === 'object') {
              const nonEmptyCount = Object.values(draft.answers).filter(v => String(v || '').trim().length > 0).length;
              if (nonEmptyCount > 0) {
                localAnsweredCount = nonEmptyCount;
                draftRestoredRef.current = true;
                if (!currentCode && draft.studentCode) setStudentCodeInput(draft.studentCode);
                if (!studentNameInput && draft.studentName) setStudentNameInput(draft.studentName);
                setStudentAnswers(draft.answers);
                studentAnswersRef.current = draft.answers;
                // Always guarantee at least 3 minutes grace on restored draft so returning after a phone call NEVER auto-submits!
                const restoredSec = Number(draft.timeLeftSeconds);
                const fullSec = Math.max(180, (Number(examData?.durationMinutes) || 30) * 60);
                setTimeLeftSeconds(Number.isFinite(restoredSec) && restoredSec >= 180 ? restoredSec : Math.min(fullSec, Math.max(180, restoredSec || fullSec)));
                setTimeExpiredNotice(false);
                if (Number.isFinite(Number(draft.currentIndex))) {
                  setCurrentIndex(Math.max(0, Math.min(questions.length - 1, Number(draft.currentIndex))));
                }
                if (draft.examViewMode === 'paper' || draft.examViewMode === 'step') {
                  setExamViewMode(draft.examViewMode);
                }
                if (draft.examLang === 'ar' || draft.examLang === 'en') {
                  setExamLang(draft.examLang);
                }
                setStartTime(Number(draft.startTime) || Date.now());
                setPhase('testing');
                showExamToast(`تم استرجاع ${nonEmptyCount} إجابة من ذاكرة جهازك تلقائياً بعد الانقطاع ✅`, 'success');
              }
            }
          }
        } catch {}
      }

      const code = String(studentCodeInput || matchedStudent?.code || '').trim().toUpperCase();
      const restoreCheckKey = `${examId}::${code}`;
      if (cancelled || !code || code.length < 2 || serverRestoreCheckedKeyRef.current === restoreCheckKey) return;
      serverRestoreCheckedKeyRef.current = restoreCheckKey;

      fetch(`/api/lab/exam-progress/restore?examId=${encodeURIComponent(examId)}&studentCode=${encodeURIComponent(code)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (cancelled) return;
          const srv = data?.restored;
          if (!srv || srv.status === 'submitted' || !srv.answersSnapshot) return;
          const srvAnswers = srv.answersSnapshot as Record<string, string>;
          const srvAnsweredCount = Object.values(srvAnswers).filter(v => String(v || '').trim().length > 0).length;
          if (srvAnsweredCount <= localAnsweredCount || srvAnsweredCount === 0) return;

          draftRestoredRef.current = true;
          setStudentAnswers((prev) => {
            const merged = { ...srvAnswers, ...prev };
            studentAnswersRef.current = merged;
            return merged;
          });
          const srvSec = Number(srv.timeLeftSeconds);
          if (Number.isFinite(srvSec) && srvSec >= 180) {
            setTimeLeftSeconds(srvSec);
          } else {
            setTimeLeftSeconds(Math.max(180, (Number(examData?.durationMinutes) || 30) * 60));
          }
          setTimeExpiredNotice(false);
          if (Number.isFinite(Number(srv.currentQuestion)) && srv.currentQuestion >= 1) {
            setCurrentIndex(Math.max(0, Math.min(questions.length - 1, Number(srv.currentQuestion) - 1)));
          }
          setStartTime(Number(srv.startedAt) || Date.now());
          setPhase('testing');
          showExamToast(`تم استعادة ${srvAnsweredCount} إجابة من الخادم تلقائياً (حتى بعد انقطاع الاتصال/التحديث) ✅`, 'success');
        })
        .catch(() => {});
    };

    void restoreLocalAndRemoteDraft();
    return () => {
      cancelled = true;
    };
  }, [isPreviewMode, examId, draftStorageKey, questions.length, phase, studentCodeInput, matchedStudent?.code]);

  // Auto-save local draft while solving to IndexedDB + sessionStorage + localStorage on EVERY answer tap!
  const draftSaveTimerRef = useRef<number>(0);
  useEffect(() => {
    if (isPreviewMode || !draftStorageKey || phase !== 'testing') return;
    saveOfflineExamDraft({
      draftKey: draftStorageKey,
      examId,
      studentCode: String(studentCodeInput || matchedStudent?.code || '').trim(),
      studentName: String(matchedStudent?.fullName || studentNameInput || '').trim(),
      answers: studentAnswers,
      timeLeftSeconds: Math.max(60, timeLeftRef.current || 60),
      currentIndex,
      examViewMode,
      examLang,
      startTime: startTime || Date.now(),
      savedAt: Date.now()
    }).catch(() => {});
  }, [isPreviewMode, draftStorageKey, examId, phase, studentAnswers, currentIndex, examViewMode, examLang, startTime, studentCodeInput, matchedStudent, studentNameInput]);

  useEffect(() => {
    if (isPreviewMode || !draftStorageKey || phase !== 'testing') return;
    const now = Date.now();
    if (now - draftSaveTimerRef.current < 5000) return;
    draftSaveTimerRef.current = now;
    saveOfflineExamDraft({
      draftKey: draftStorageKey,
      examId,
      studentCode: String(studentCodeInput || matchedStudent?.code || '').trim(),
      studentName: String(matchedStudent?.fullName || studentNameInput || '').trim(),
      answers: studentAnswersRef.current,
      timeLeftSeconds: Math.max(60, timeLeftSeconds || 60),
      currentIndex,
      examViewMode,
      examLang,
      startTime: startTime || Date.now(),
      savedAt: now
    }).catch(() => {});
  }, [isPreviewMode, draftStorageKey, examId, phase, timeLeftSeconds]);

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

  // Safe Countdown Timer:
  // - Pauses automatically when tab/phone is hidden (incoming call / screen lock / app switch)
  // - NEVER triggers side effects inside setState updaters
  // - NEVER silently force-submits and locks an exam behind the student's back!
  useEffect(() => {
    if (phase !== 'testing') return;

    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setTimeLeftSeconds(prev => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [phase]);

  // Show a non-destructive time-up banner instead of silently force-closing/submitting the exam
  useEffect(() => {
    if (phase !== 'testing' || timeLeftSeconds > 0) return;
    if (!startTime || Date.now() - startTime < 15000) {
      // Guard against stale/zero initial timer state — restore full exam duration cleanly
      const safeDur = Math.max(300, (Number(examData?.durationMinutes) || 30) * 60);
      setTimeLeftSeconds(safeDur);
      return;
    }
    setTimeExpiredNotice(true);
  }, [phase, timeLeftSeconds, startTime, examData?.durationMinutes]);

  // Start Exam (Strictly verify single-attempt lock with server before allowing entry!)
  const handleStartExam = async () => {
    const code = studentCodeInput.trim();
    const name = (matchedStudent?.fullName || studentNameInput).trim();

    if (!code && !name && !isPreviewMode) {
      showExamToast('يرجى إدخال كود الطالب أو اسمك للبدء في الاختبار.', 'warning');
      return;
    }

    if (alreadySubmittedLock && !isPreviewMode) {
      showExamToast(alreadySubmittedLock.message, 'warning');
      void handleViewSubmittedReviewRef.current(code);
      return;
    }

    // Live server-side gate before opening questions (blocks race conditions if student clicks Enter immediately)
    if (!isPreviewMode && examId && (code || name)) {
      setIsCheckingAttempt(true);
      try {
        const checkIdentifier = code || `GUEST-${name.slice(0, 24)}`;
        const checkRes = await api.lookupPublicTrainee(checkIdentifier, examId);
        if (checkRes?.found && checkRes?.trainee) {
          setMatchedStudent(checkRes.trainee);
          setStudentNameInput(checkRes.trainee.fullName || checkRes.trainee.name || name);
        }
        if (checkRes?.alreadySubmitted && checkRes?.singleAttemptLocked) {
          const lockMsg = 'تم حل هذا الاختبار مسبقاً — تُعرض نتيجتك وإجاباتك الأخيرة فقط. لا يُسمح بإعادة المحاولة إلا بعد فتحها من المعلم.';
          setAlreadySubmittedLock({ result: checkRes.existingResult || null, message: lockMsg });
          setRetakeAllowedNotice(false);
          showExamToast(lockMsg, 'warning');
          await handleViewSubmittedReviewRef.current(checkRes?.trainee?.code || checkIdentifier);
          return;
        }
        setAlreadySubmittedLock(null);
        setRetakeAllowedNotice(Boolean(checkRes?.retakeAllowed));
      } catch {
        // Proceed only when offline/network unreachable; server will still enforce 409 lock on submit
      } finally {
        setIsCheckingAttempt(false);
      }
    }

    if (code && !isPreviewMode && !isLabEmbeddedMode) {
      try {
        localStorage.setItem('student_session_code', code);
      } catch {}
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
            const origIndices = q.options.map((_: any, idx: number) => idx);
            const perm = seededShuffle(origIndices, `${studentSeed}::q${q.id || i}`);
            const reorder = (arr: any) =>
              Array.isArray(arr) && arr.length === q.options.length ? perm.map((pIdx: number) => arr[pIdx]) : arr;
            return {
              ...q,
              options: reorder(q.options),
              ...(Array.isArray(q.optionsAr) ? { optionsAr: reorder(q.optionsAr) } : {}),
              ...(Array.isArray(q.optionsEn) ? { optionsEn: reorder(q.optionsEn) } : {}),
              _origOptionIndices: perm
            };
          }
          return q;
        });
      }
      setQuestions(nextQuestions);
      setShuffleActiveBadge(true);
    } else {
      setShuffleActiveBadge(false);
    }

    // Guarantee exam + hidden sealed keys are saved locally on the device the moment the student starts!
    if (examData && questions.length > 0) {
      saveOfflineExamBundle(examData, questions)
        .then(() => setExamCachedOffline(true))
        .catch(() => {});
    }

    // Always ensure a valid positive countdown clock when starting (fixes stale 0s instant auto-submit!)
    const fullDurationSec = Math.max(180, (Number(examData?.durationMinutes) || 30) * 60);
    setTimeLeftSeconds(prev => (Number.isFinite(prev) && prev >= 180 ? prev : fullDurationSec));
    setTimeExpiredNotice(false);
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
      showExamToast('اختر أو اكتب إجابتك أولاً لعرض التصحيح والشرح.', 'warning');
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

  // Submit Exam (always reads freshest studentAnswersRef.current so zero taps are ever dropped!)
  const handleSubmitExam = async (forceSubmit = false) => {
    if (phase === 'submitting') return;

    const latestAnswers = studentAnswersRef.current || studentAnswers;
    const visiblePool = examViewMode === 'paper' && paperNavList.length > 0 ? paperNavList : questions;
    const visibleAnswered = visiblePool.filter(q => String(latestAnswers[q.id] || '').trim().length > 0).length;
    const unansweredCount = Math.max(0, visiblePool.length - visibleAnswered);
    if (!forceSubmit && unansweredCount > 0) {
      setConfirmUnansweredOpen(true);
      return;
    }
    setConfirmUnansweredOpen(false);
    setSubmitErrorBanner('');

    setPhase('submitting');
    flushCurrentQuestionTiming();
    const timeSpent = Math.max(1, Math.round((Date.now() - (startTime || Date.now())) / 1000));
    const canonicalAnswers = mapAnswersToServerCanonical(latestAnswers, questions);
    const normKeyText = (v: any) => String(v || '').toLowerCase().replace(/[\s\-_.,:;()'"`?؟]+/g, '');
    const answersByIndex: Record<string, string> = {};
    const answersByText: Record<string, string> = {};
    const selectedOptionIndices: Record<string, number> = {};
    questions.forEach((q, idx) => {
      const val = String(canonicalAnswers[q.id] || latestAnswers[q.id] || '').trim();
      const rawVal = String(latestAnswers[q.id] || '').trim();
      if (!val && !rawVal) return;
      const effectiveVal = val || rawVal;
      answersByIndex[String(idx)] = effectiveVal;
      const tk = normKeyText(q?.questionText);
      if (tk) answersByText[tk] = effectiveVal;
      if (Array.isArray(q?.options) && q.options.length > 0) {
        const valLow = effectiveVal.toLowerCase();
        const rawLow = rawVal.toLowerCase();
        let oIdx = q.options.findIndex((o: any) => {
          const ol = String(o || '').trim().toLowerCase();
          return ol === valLow || (rawLow && ol === rawLow);
        });
        if (oIdx < 0 && Array.isArray(q?.optionsAr)) {
          oIdx = q.optionsAr.findIndex((o: any) => {
            const ol = String(o || '').trim().toLowerCase();
            return ol === valLow || (rawLow && ol === rawLow);
          });
        }
        if (oIdx < 0 && Array.isArray(q?.optionsEn)) {
          oIdx = q.optionsEn.findIndex((o: any) => {
            const ol = String(o || '').trim().toLowerCase();
            return ol === valLow || (rawLow && ol === rawLow);
          });
        }
        if (oIdx >= 0) {
          // Map back through permutation if options were shuffled so server NEVER compares a shuffled index to unshuffled options!
          const origPerm = Array.isArray((q as any)._origOptionIndices) ? (q as any)._origOptionIndices : null;
          selectedOptionIndices[String(q.id)] = origPerm && Number.isInteger(origPerm[oIdx]) ? origPerm[oIdx] : oIdx;
        }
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
          studentAnswer: (studentAnswers[q.id] || '').trim() || 'لم تتم الإجابة',
          correctAnswer: correctAns,
          keywords: Array.isArray(q.keywords) ? q.keywords : undefined,
          isCorrect: evalRes.isCorrect,
          marksEarned: evalRes.marksEarned,
          marksTotal: qMarks,
          explanation: !correctAns
            ? 'تعذر استرجاع نموذج الإجابة لهذا السؤال من السيرفر حالياً — يرجى إعادة فتح المعاينة على السيرفر الرئيسي.'
            : evalRes.feedback
            ? `${q.explanation ? q.explanation + ' — ' : ''}${evalRes.feedback}`
            : (q.explanation || '')
        };
      });

      const percentage = Math.round((earnedMarks / Math.max(totalMarks, 1)) * 100);
      const passMarks = Number(examData?.passingMarks) || Math.round(totalMarks * 0.6);
      const passed = earnedMarks >= passMarks;
      const avgSec = Math.round((timeSpent / Math.max(questions.length, 1)) * 10) / 10;
      const speedRating =
        avgSec <= 22 && percentage >= 75
          ? 'فائق السرعة والتركيز'
          : avgSec <= 45
          ? 'سريع ومتزن'
          : avgSec <= 85
          ? 'متأني ومنظم'
          : 'يحتاج مزيداً من التدريب على إدارة الوقت';

      const mockRes = {
        success: true,
        score: earnedMarks,
        totalMarks,
        percentage,
        passed,
        rating: percentage >= 90 ? 'ممتاز' : percentage >= 80 ? 'جيد جداً' : percentage >= 65 ? 'جيد' : passed ? 'مقبول' : 'يحتاج متابعة',
        traineeName: 'معاينة تجريبية (المعلم)',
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
          focusDiscipline: 'التزام كامل وتركيز ممتاز داخل شاشة الاختبار ✅',
          strengths: ['معاينة سريعة للنظام', 'استيعاب واضح للأسئلة'],
          improvements: ['الاستمرار في التحدي والمراجعة المستمرة']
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
          examTitle: examData?.title || 'اختبار تفاعلي',
          traineeCode: studentCodeInput.trim() || matchedStudent?.code || '',
          traineeName: matchedStudent?.fullName || studentNameInput.trim() || 'طالب',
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
      traineeName: matchedStudent?.fullName || studentNameInput.trim() || 'طالب',
      answers: canonicalAnswers,
      rawAnswers: latestAnswers,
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
    const sealedMeta = {
      traineeCode: submitPayload.traineeCode,
      traineeName: submitPayload.traineeName,
      timeSpentSeconds: timeSpent,
      cheatWarningsCount,
      rawAnswers: latestAnswers,
      answersByIndex,
      answersByText,
      selectedOptionIndices
    };
    let sealedLocalResult = gradeExamLocallyFromSealedBundle(examData, questions, canonicalAnswers, sealedMeta);
    if (!sealedLocalResult) {
      const fallbackBundle = await getOfflineExamBundle(examId).catch(() => null);
      if (fallbackBundle?.exam?.sealedAnswerBundle) {
        sealedLocalResult = gradeExamLocallyFromSealedBundle(
          { ...examData, sealedAnswerBundle: fallbackBundle.exam.sealedAnswerBundle, sealedSeed: fallbackBundle.exam.sealedSeed },
          questions,
          canonicalAnswers,
          sealedMeta
        );
      }
    }

    // CRITICAL ANTI-FALSE-ZERO GUARD: Never immediately flash 0/100 from local sealed grading when the student actually answered!
    // In that case, verify with the authoritative server first, and only fall back locally if completely offline.
    const sealedLooksSuspiciousZero =
      Boolean(sealedLocalResult?.success) &&
      Number(sealedLocalResult?.score) === 0 &&
      visibleAnswered > 0;

    if (sealedLocalResult && sealedLocalResult.success && !sealedLooksSuspiciousZero) {
      persistSubmittedExamLocally(sealedLocalResult);
      if (draftStorageKey) {
        clearOfflineExamDraft(draftStorageKey, examId).catch(() => {});
      }
      reportLiveProgress({
        status: 'submitted',
        answeredCount: visibleAnswered,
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

      // 2. Sync asynchronously to server & cloud (or queue locally for automatic sync on reconnect)
      setOfflineSyncState('syncing');
      api.submitPublicExam(examId, submitPayload)
        .then((srvRes: any) => {
          if (srvRes && srvRes.success) {
            setOfflineSyncState('synced');
            const srvRev = Array.isArray(srvRes.answerReview) ? srvRes.answerReview : [];
            const emptySrvKeys =
              Number(srvRes.score) === 0 &&
              srvRev.length > 0 &&
              srvRev.every((rv: any) => !String(rv?.correctAnswer || '').trim() && !Array.isArray(rv?.keywords));
            // CRITICAL ANTI-ZERO-SCORE GUARD: Never overwrite a valid non-zero local sealed grade with a suspicious 0/100 server response!
            const suspiciousZeroOverwrite =
              Number(sealedLocalResult.score) > 0 &&
              Number(srvRes.score) === 0 &&
              visibleAnswered > 0;
            if (!emptySrvKeys && !suspiciousZeroOverwrite) {
              persistSubmittedExamLocally(srvRes);
              setSubmissionResult((prev: any) => (prev ? { ...prev, ...srvRes } : prev));
            }
          }
        })
        .catch((err: any) => {
          const isLocked409 =
            err?.status === 409 ||
            err?.data?.alreadySubmitted === true ||
            err?.alreadySubmitted === true ||
            /مسبقاً|إعادة إلا بعد فتح|singleAttemptLocked/i.test(String(err?.message || ''));
          if (isLocked409) {
            setOfflineSyncState('synced');
            showExamToast('تم حل هذا الاختبار مسبقاً — تُعرض الآن نتيجتك وإجاباتك المعتمدة فقط.', 'warning');
            void handleViewSubmittedReviewRef.current(submitPayload.traineeCode);
            return;
          }
          setOfflineSyncState('queued');
          try {
            const PENDING_EXAM_SYNC_KEY = 'nagah_pending_exam_submissions_v1';
            const existingRaw = localStorage.getItem(PENDING_EXAM_SYNC_KEY);
            const existingQueue = existingRaw ? JSON.parse(existingRaw) : [];
            const nextQueue = Array.isArray(existingQueue)
              ? existingQueue.filter((q: any) => !(q?.examId === examId && q?.payload?.traineeCode === submitPayload.traineeCode))
              : [];
            nextQueue.push({ examId, payload: submitPayload, queuedAt: new Date().toISOString() });
            localStorage.setItem(PENDING_EXAM_SYNC_KEY, JSON.stringify(nextQueue.slice(-20)));
          } catch {}
          enqueueQuotaItem({
            endpoint: `/api/public/exams/${encodeURIComponent(examId)}/submit`,
            method: 'POST',
            payload: submitPayload,
            domain: 'results',
            priority: 'high',
            studentCode: submitPayload.traineeCode || undefined
          });
          showExamToast('✅ تم تصحيح اختبارك وحفظ الدرجة محلياً فوراً — ستتم المزامنة تلقائياً عند توفر الاتصال!', 'info');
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
          const msg = 'تعذر التحقق من مفتاح إجابة الاختبار حالياً — لم تُسجل الدرجة صفر. اضغط إعادة الإرسال.';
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
        const errMsg = res?.error || 'تعذر حفظ نتيجة الاختبار من الخادم، اضغط إعادة المحاولة.';
        setSubmitErrorBanner(errMsg);
        showExamToast(errMsg, 'error');
        setPhase('testing');
      }
    } catch (err: any) {
      const isLocked409 =
        err?.status === 409 ||
        err?.data?.alreadySubmitted === true ||
        err?.alreadySubmitted === true ||
        /مسبقاً|إعادة إلا بعد فتح|singleAttemptLocked/i.test(String(err?.message || ''));
      if (isLocked409) {
        showExamToast('تم حل هذا الاختبار مسبقاً — تُعرض الآن نتيجتك وإجاباتك المعتمدة فقط.', 'warning');
        await handleViewSubmittedReviewRef.current(submitPayload.traineeCode);
        return;
      }
      console.error('Error submitting exam:', err);
      const errMsg = err?.message || 'فشل إرسال إجابات الاختبار بسبب اتصال الشبكة — إجاباتك محفوظة، اضغط إعادة الإرسال.';
      setSubmitErrorBanner(errMsg);
      showExamToast(errMsg, 'error');
      setPhase('testing');
    }
  };
  handleSubmitExamRef.current = handleSubmitExam;

  // Open read-only result & mistake review for already-submitted students
  const handleViewSubmittedReview = useCallback(
    async (codeOverride?: string) => {
      const targetCode = String(codeOverride || studentCodeInput || matchedStudent?.code || '').trim();
      if (!examId || !targetCode) {
        showExamToast('أدخل كود الطالب أولاً لعرض النتيجة ومراجعة الأخطاء', 'warning');
        return;
      }
      setLoadingSubmittedReview(true);
      try {
        const revData = await api.getPublicExamStudentReview(examId, targetCode);
        if (revData?.success) {
          const restoredAnswers: Record<string, string> = {};
          (revData.answerReview || []).forEach((rv: any) => {
            if (rv?.questionId && rv?.studentAnswer && rv.studentAnswer !== 'لم تتم الإجابة') {
              restoredAnswers[String(rv.questionId)] = String(rv.studentAnswer);
            }
          });
          if (Object.keys(restoredAnswers).length > 0) {
            setStudentAnswers(restoredAnswers);
          }
          setSubmissionResult(revData);
          setPhase('result');
          return;
        }
        showExamToast('تعذر العثور على تفاصيل مراجعة الأخطاء لهذا الكود', 'error');
      } catch (err: any) {
        showExamToast(err?.message || 'تعذر تحميل تفاصيل النتيجة حالياً', 'error');
      } finally {
        setLoadingSubmittedReview(false);
      }
    },
    [examId, studentCodeInput, matchedStudent?.code]
  );
  handleViewSubmittedReviewRef.current = handleViewSubmittedReview;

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
    const text = `🏆 نتيجة الاختبار التفاعلي\n👤 الطالب: ${submissionResult.traineeName}\n📝 الاختبار: ${examData?.title}\n🎯 الدرجة: ${submissionResult.score} من ${submissionResult.totalMarks} (${submissionResult.percentage}%)\n🎖️ التقدير: ${submissionResult.rating}\nمركز النجاح للتدريب والاستشارات`;
    try {
      if (navigator.share) {
        await navigator.share({ title: examData?.title || 'نتيجة الاختبار', text });
        return;
      }
    } catch {}
    try {
      await navigator.clipboard.writeText(text);
      showExamToast('تم نسخ ملخص نتيجتك للحافظة لمشاركتها مع ولي الأمر أو المدرب! 📋', 'success');
    } catch {
      const link = document.createElement('a');
      link.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
    }
  };

  // Unified, Harmonious Theme Styles (balanced soft slate, no stark black flash)
  const containerClasses = isDarkMode
    ? 'dark bg-slate-900 text-slate-100'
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
        title="إغلاق والعودة (X)"
        aria-label="إغلاق"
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
      <div className={`min-h-[100dvh] h-[100dvh] w-full overflow-y-auto overflow-x-hidden overscroll-y-contain touch-pan-y ${containerClasses} flex flex-col items-center justify-start py-4 sm:py-6 px-3 sm:px-6 transition-colors dir-rtl relative font-sans`} dir="rtl">
        {renderTopCloseButton()}

        {/* Top Controls */}
        <div className="max-w-4xl w-full flex items-center justify-between gap-2 mb-4 pt-10 sm:pt-0">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                منصة الاختبارات الإلكترونية والتحديات
              </h1>
              <p className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                مركز النجاح للتدريب والاستشارات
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
            title="تبديل الوضع النهاري / الليلي"
          >
            {isDarkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-600" />}
            <span className="hidden sm:inline">{isDarkMode ? 'الوضع النهاري' : 'الوضع الليلي'}</span>
          </button>
        </div>

        {/* PIN Search Bar */}
        <div className={`max-w-4xl w-full ${cardClasses} border rounded-2xl p-4 sm:p-5 shadow-lg mb-5`}>
          <form onSubmit={handlePinSearchSubmit} className="flex flex-col sm:flex-row items-center gap-2.5">
            <div className="relative flex-1 w-full">
              <HelpCircle className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
              <input
                type="text"
                placeholder="لديك كود اختبار خاص (Exam PIN أو كود المعلم)؟ اكتبه هنا..."
                value={pinSearchInput}
                onChange={(e) => setPinSearchInput(e.target.value)}
                className={`w-full pr-10 pl-4 py-2.5 rounded-xl border text-xs font-bold transition-all ${inputClasses}`}
              />
            </div>
            <button
              type="submit"
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <span>فتح الاختبار بالكود</span>
              <ArrowRight className="w-3.5 h-3.5 rotate-180" />
            </button>
          </form>
        </div>

        {/* Active Public Exams Grid */}
        <div className="max-w-4xl w-full space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs sm:text-sm font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <span>📚 الاختبارات المتاحة والتحديات التفاعلية</span>
            </h2>
            <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold">
              تفاعلي مع التصحيح الفوري
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 px-1">
            {[
              { id: 'all' as const, label: 'الكل' },
              { id: 'رابع' as const, label: 'الصف الرابع' },
              { id: 'خامس' as const, label: 'الصف الخامس' },
              { id: 'سادس' as const, label: 'الصف السادس' },
              { id: 'أولى إعدادي' as const, label: 'أولى إعدادي' },
              { id: 'بكالوريا' as const, label: 'المتقدم واللغات' }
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
                      <span>{exam.durationMinutes} دقيقة</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-amber-500" />
                      <span>{exam.totalMarks} درجة (النجاح {exam.passingMarks})</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectLobbyExam(exam)}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs shadow-md active:scale-98 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>بدء الاختبار الآن</span>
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
        <h2 className="text-lg font-bold">جاري تحميل الاختبار...</h2>
        <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} mt-1`}>
          يتم تجهيز الأسئلة والخيارات المعتمدة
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
        <h2 className="text-xl font-bold mb-2">عذراً، تعذر فتح الاختبار</h2>
        <p className={`text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} max-w-md mb-6`}>{errorMessage}</p>
        <button
          type="button"
          onClick={handleClose}
          className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition-colors cursor-pointer"
        >
          العودة
        </button>
      </div>
    );
  }

  // ----------------------------------------------------
  // PHASE 1: WELCOME & IDENTIFICATION
  // ----------------------------------------------------
  if (phase === 'welcome') {
    return (
      <div className={`min-h-[100dvh] h-[100dvh] w-full overflow-y-auto overflow-x-hidden overscroll-y-contain touch-pan-y ${containerClasses} flex flex-col items-center p-2.5 sm:p-4 transition-colors dir-rtl relative`}>
        {/* Prominent Floating Close Button */}
        {renderTopCloseButton()}

        {/* Main Compact Card — sized to fit entirely on a laptop viewport without scrolling */}
        <div className={`max-w-2xl w-full my-auto ${cardClasses} border rounded-2xl sm:rounded-3xl p-4 sm:p-5 space-y-3 sm:space-y-3.5 shadow-2xl`}>

          {/* Compact Top Header Row: Center Badge + Preview Tag + Inline Theme Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800/80">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 rounded-full text-[11px] font-bold">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>مركز النجاح للتدريب والاستشارات</span>
              </div>
              {isPreviewMode && (
                <div className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-500 text-slate-950 font-bold rounded-full text-[11px] shadow-xs">
                  <Eye className="w-3 h-3" />
                  <span>معاينة المعلم</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border flex items-center gap-1 transition-all cursor-pointer shrink-0 ${
                isDarkMode
                  ? 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-750'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
              title="تبديل الوضع النهاري / الليلي"
            >
              {isDarkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-600" />}
              <span>{isDarkMode ? 'نهاري' : 'ليلي'}</span>
            </button>
          </div>

          {/* Title & Subtitle */}
          <div className="text-center space-y-0.5">
            <h1 className="text-lg sm:text-2xl font-black leading-tight">
              {localizedExam.title || examData?.title}
            </h1>
            <p className={`text-[11px] sm:text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              {localizedExam.subtitle || examData?.courseName} {examData?.groupName ? `• ${examData?.groupName}` : ''}
            </p>
          </div>

          {/* Slim Single-Row Summary Strip */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className={`${subCardClasses} py-2 px-2.5 rounded-xl border flex items-center justify-center gap-1.5`}>
              <Clock className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              <div className="text-right leading-tight">
                <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} block`}>المدة</span>
                <span className="text-xs font-extrabold">{examData?.durationMinutes || 30} دقيقة</span>
              </div>
            </div>

            <div className={`${subCardClasses} py-2 px-2.5 rounded-xl border flex items-center justify-center gap-1.5`}>
              <HelpCircle className="w-3.5 h-3.5 text-purple-500 shrink-0" />
              <div className="text-right leading-tight">
                <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} block`}>الأسئلة</span>
                <span className="text-xs font-extrabold">{questions.length} سؤال</span>
              </div>
            </div>

            <div className={`${subCardClasses} py-2 px-2.5 rounded-xl border flex items-center justify-center gap-1.5`}>
              <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <div className="text-right leading-tight">
                <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} block`}>الدرجة</span>
                <span className="text-xs font-extrabold">{examData?.totalMarks || 100} درجة</span>
              </div>
            </div>
          </div>

          {/* Compact Instructions Box */}
          <div className={`px-3 py-2 rounded-xl text-[11px] sm:text-xs leading-snug border flex items-start gap-2 ${
            isDarkMode
              ? 'bg-blue-950/40 border-blue-900/60 text-blue-200'
              : 'bg-blue-50/70 border-blue-200/80 text-blue-900'
          }`}>
            <ShieldCheck className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="font-bold ml-1">تعليمات الاختبار:</span>
              <span>{localizedExam.instructions || examData?.instructions || 'يرجى الإجابة عن جميع الأسئلة والالتزام بالوقت المحدد.'}</span>
            </div>
          </div>

          {/* Student Identification / Preview Guidance */}
          <div className="space-y-3 pt-0.5">
            {!isPreviewMode ? (
              <div className={`grid grid-cols-1 ${!matchedStudent ? 'sm:grid-cols-2' : ''} gap-2.5`}>
                <div>
                  <label className="block text-[11px] font-bold mb-1 flex items-center justify-between">
                    <span>كود الطالب أو الهاتف (اختياري للزوار):</span>
                    {isLookingUp && <span className="text-blue-500 text-[10px] animate-pulse">جاري التحقق...</span>}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="كود الطالب أو رقم الهاتف..."
                      value={studentCodeInput}
                      onChange={e => setStudentCodeInput(e.target.value)}
                      className={`w-full px-3 py-2.5 ${inputClasses} border rounded-xl text-xs sm:text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500`}
                    />
                    {matchedStudent && (
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-500 flex items-center gap-1 text-xs font-bold">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{matchedStudent.fullName}</span>
                      </span>
                    )}
                  </div>
                </div>
                {!matchedStudent && (
                  <div>
                    <label className="block text-[11px] font-bold mb-1">
                      الاسم بالكامل (مطلوب للزوار بدون كود):
                    </label>
                    <input
                      type="text"
                      placeholder="اكتب اسمك كما سيظهر في النتيجة والشهادة..."
                      value={studentNameInput}
                      onChange={e => setStudentNameInput(e.target.value)}
                      className={`w-full px-3 py-2.5 ${inputClasses} border rounded-xl text-xs sm:text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500`}
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className={`px-3 py-2 rounded-xl text-[11px] flex items-start gap-2 border ${
                isDarkMode
                  ? 'bg-amber-950/30 border-amber-900/60 text-amber-200'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}>
                <Eye className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <p className={`leading-snug ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  <strong className="ml-1">معاينة كطالب:</strong>
                  يمكنك تجربة حل الأسئلة ورؤية شاشات الطالب والتصحيح دون تسجيل أي درجات رسمية.
                </p>
              </div>
            )}

            {alreadySubmittedLock && !isPreviewMode && (
              <div className={`p-3 rounded-xl text-xs space-y-1.5 border ${
                isDarkMode
                  ? 'bg-amber-950/50 border-amber-700/70 text-amber-200'
                  : 'bg-amber-50 border-amber-300 text-amber-950'
              }`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-black flex items-center gap-1.5 text-amber-600 dark:text-amber-300">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>تم حل هذا الاختبار مسبقاً</span>
                  </p>
                  {alreadySubmittedLock.result && (
                    <span className="font-black text-emerald-700 dark:text-emerald-300">
                      {alreadySubmittedLock.result.score ?? 0} / {alreadySubmittedLock.result.totalMarks ?? examData?.totalMarks ?? 0} ({alreadySubmittedLock.result.percentage ?? 0}%)
                    </span>
                  )}
                </div>
                <p className="leading-snug font-semibold text-[11px]">{alreadySubmittedLock.message}</p>
                <button
                  type="button"
                  disabled={loadingSubmittedReview}
                  onClick={() => handleViewSubmittedReview()}
                  className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Eye className="w-4 h-4 shrink-0" />
                  <span>{loadingSubmittedReview ? 'جارٍ تحميل مراجعة الأخطاء...' : 'عرض نتيجتي ومراجعة الأخطاء'}</span>
                </button>
              </div>
            )}

            {retakeAllowedNotice && !alreadySubmittedLock && !isPreviewMode && (
              <div className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                isDarkMode
                  ? 'bg-emerald-950/40 border-emerald-700/70 text-emerald-200'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-900'
              }`}>
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>سمح لك المعلم بمحاولة جديدة لهذا الاختبار — يمكنك البدء الآن مع حفظ سجلك السابق.</span>
              </div>
            )}

            {/* Start Button */}
            <button
              type="button"
              onClick={handleStartExam}
              disabled={
                isCheckingAttempt ||
                Boolean(alreadySubmittedLock && !isPreviewMode) ||
                (!studentCodeInput.trim() && !studentNameInput.trim() && !isPreviewMode) ||
                questions.length === 0
              }
              className={`w-full py-3 rounded-xl text-white font-extrabold text-sm shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
                isCheckingAttempt ||
                Boolean(alreadySubmittedLock && !isPreviewMode) ||
                (!studentCodeInput.trim() && !studentNameInput.trim() && !isPreviewMode) ||
                questions.length === 0
                  ? 'bg-slate-400 dark:bg-slate-800 text-slate-200 dark:text-slate-600 cursor-not-allowed opacity-70'
                  : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-blue-500/25 active:scale-[0.99]'
              }`}
            >
              <span>
                {isCheckingAttempt
                  ? 'جاري التحقق من حالة المحاولة...'
                  : alreadySubmittedLock && !isPreviewMode
                  ? 'تم الحل مسبقاً — تُعرض النتيجة فقط'
                  : questions.length === 0
                  ? 'لا توجد أسئلة متاحة حالياً'
                  : isPreviewMode
                  ? 'بدء المعاينة كطالب 🚀'
                  : retakeAllowedNotice
                  ? 'بدء المحاولة الجديدة الآن 🔄'
                  : 'بدء الاختبار الآن 🚀'}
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
  const currentQIsEn = examLang === 'en';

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
    : resolvedGradeCandidates.join(' • ');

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
        if (!w || w === '—' || w === '-' || w.length > 55) return false;
        const k = w.toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
  })();

  // Exact paper order (Choose → T/F → Complete → Answer) so side circles match the paper 1:1
  const paperSectionsForNav = buildStandard15MarkPaper(displayQuestions, {
    strict15: Boolean(examData?.strict15),
    extraWordBank: resolvedWordBank
  });
  const paperOrderedQuestions = [
    ...paperSectionsForNav.choose,
    ...paperSectionsForNav.trueFalse,
    ...paperSectionsForNav.scientificTerm,
    ...paperSectionsForNav.correctUnderlined,
    ...paperSectionsForNav.complete,
    ...paperSectionsForNav.answer
  ];
  const paperNavList = paperOrderedQuestions.length > 0 ? paperOrderedQuestions : displayQuestions;
  const paperAnsweredCount = paperNavList.filter(q => String(studentAnswers[q.id] || '').trim().length > 0).length;
  const paperProgressPercent = Math.round((paperAnsweredCount / Math.max(paperNavList.length, 1)) * 100);

  const qTypeLabel =
    currentQ?.questionType === 'true_false'
      ? currentQIsEn ? 'True & False' : 'صح أم خطأ'
      : currentQ?.questionType === 'mcq'
      ? currentQIsEn ? 'Choose the correct answer' : 'اختر الإجابة الصحيحة'
      : isScientificTermQuestion(currentQ || {})
      ? currentQIsEn ? 'Write the scientific term' : 'اكتب المصطلح العلمي'
      : isCorrectUnderlinedQuestion(currentQ || {})
      ? currentQIsEn ? 'Correct the underlined word' : 'صوّب الكلمة التي تحتها خط'
      : isCompletePaperQuestion(currentQ || {})
      ? currentQIsEn ? 'Complete the sentence' : 'أكمل الفراغ'
      : currentQIsEn ? 'Answer the question' : 'أجب عن السؤال';

  const tfOptions: string[] =
    currentQ?.questionType === 'true_false'
      ? Array.isArray(currentQ.options) && currentQ.options.length >= 2
        ? currentQ.options
        : currentQIsEn
        ? ['True', 'False']
        : ['صح', 'خطأ']
      : [];

  if (phase === 'testing' && currentQ) {
    return (
      <div className={`min-h-screen w-full ${containerClasses} flex flex-col transition-colors dir-rtl relative`}>
        <ExamPrivacyOverlay enabled={privacyModeEnabled} studentLabel={matchedStudent?.fullName || studentNameInput || 'طالب'} />
        {/* Top Fixed Header with integrated X Close button */}
        <header className={`sticky top-0 z-40 ${headerClasses} backdrop-blur-md border-b px-3 sm:px-4 py-2.5 sm:py-3 shadow-xs`}>
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h2 className="font-bold text-xs sm:text-sm truncate max-w-[160px] sm:max-w-md">{localizedExam.title || examData?.title}</h2>
                {isPreviewMode && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-slate-950 shrink-0">
                    معاينة
                  </span>
                )}
                {shuffleActiveBadge && (
                  <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-400/30 shrink-0">
                    🔀 نموذج عشوائي آمن
                  </span>
                )}
              </div>
              <p className={`text-[10px] sm:text-[11px] truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                {matchedStudent?.fullName || studentNameInput || 'طالب'}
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
                title="تفعيل وضع الخصوصية لمنع رؤية شاشة الجار أثناء الامتحان"
              >
                <span>{privacyModeEnabled ? (examLang === 'en' ? '🔒 Privacy On' : '🔒 وضع الخصوصية') : (examLang === 'en' ? '🛡️ Privacy' : '🛡️ خصوصية')}</span>
              </button>

              {/* Full Bilingual Exam Language Switcher (EN | عربي) */}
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
                  عربي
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
                title={examLang === 'en' ? 'Switch between Full Paper and Step-by-Step' : 'التبديل بين عرض ورقة الامتحان الكاملة أو سؤال بسؤال'}
              >
                {examViewMode === 'paper' ? (examLang === 'en' ? 'Step-by-Step' : 'سؤال بسؤال') : (examLang === 'en' ? 'Full Paper' : 'ورقة كاملة')}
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
                <span className="hidden sm:inline text-slate-500 ml-1">تكبير:</span>
                <button
                  type="button"
                  onClick={() => setExamZoomScale(prev => Math.max(0.75, +(prev - 0.15).toFixed(2)))}
                  className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-200 cursor-pointer"
                  title="تصغير (-)"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={() => setExamZoomScale(1.0)}
                  className="font-mono px-1 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                  title="إعادة الضبط إلى 100%"
                >
                  {Math.round(examZoomScale * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setExamZoomScale(prev => Math.min(1.8, +(prev + 0.15).toFixed(2)))}
                  className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-200 cursor-pointer"
                  title="تكبير (+)"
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
                title="تبديل الوضع"
              >
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Prominent Header Close (X) Button */}
              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 sm:p-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white flex items-center justify-center transition-all cursor-pointer shadow-sm border border-slate-700/60"
                title="إغلاق الاختبار والعودة (X)"
                aria-label="إغلاق"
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

        {/* Non-destructive Time-Up Prompt (NEVER force-submits an empty exam behind the student's back!) */}
        {timeExpiredNotice && (
          <div className="max-w-4xl mx-auto px-3 pt-3" dir="rtl">
            <div className="p-3.5 rounded-2xl border-2 border-amber-500 bg-amber-50 dark:bg-amber-950/60 text-amber-950 dark:text-amber-100 flex flex-wrap items-center justify-between gap-3 shadow-md">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-black">
                <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>انتهى الوقت الأصلي للاختبار — إجاباتك محفوظة محلياً بأمان، اضغط «تسليم الاختبار» لحفظ درجتك وإظهار الإجابات الصحيحة.</span>
              </div>
              <button
                type="button"
                onClick={() => handleSubmitExam(true)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm cursor-pointer shrink-0"
              >
                تسليم الاختبار الآن ✅
              </button>
            </div>
          </div>
        )}

        {/* Offline Vault Active Badge */}
        {examCachedOffline && !isPreviewMode && (
          <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-2 flex items-center justify-end" dir="rtl">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>محفوظ محلياً على جهازك • الإجابات مؤمّنة حتى عند انقطاع الإنترنت أو المكالمات</span>
            </span>
          </div>
        )}

        {/* Zoom Scale Wrapper — omit CSS zoom at 100% to prevent mobile Safari/Chrome touch hit-testing offsets */}
        <div className="w-full overflow-x-clip" data-exam-active="true">
        <div className="w-full" style={examZoomScale !== 1 ? { zoom: examZoomScale } : undefined}>
        {/* Question Area */}
        {examViewMode === 'paper' ? (
          <main className="flex-1 max-w-[1440px] w-full mx-auto p-3 sm:p-5 pb-28 space-y-3">
            {/* Mobile / Tablet Sticky Horizontal Question Circles Strip */}
            <div className="lg:hidden sticky top-16 z-30 p-3 rounded-2xl border bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>خريطة الأسئلة ({paperAnsweredCount}/{paperNavList.length} تم حلها)</span>
                </span>
                <span className="text-[11px] text-amber-600 dark:text-amber-400 font-bold">
                  متبقي: {paperNavList.length - paperAnsweredCount}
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
                      title={`انتقال للسؤال رقم ${idx + 1}`}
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
                      <h4 className="text-sm font-black text-slate-900 dark:text-white">تنبيه قبل تسليم الورقة</h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        لديك <strong className="text-amber-600 dark:text-amber-400">{Math.max(1, paperNavList.length - paperAnsweredCount)}</strong> سؤال لم تُجب عليه بعد. هل تريد التسليم الآن أم الرجوع لمراجعتها؟
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setConfirmUnansweredOpen(false)}
                      className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      مراجعة الأسئلة المتبقية
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSubmitExam(true)}
                      className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer shadow-md"
                    >
                      تأكيد التسليم والتصحيح الآن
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
                  إعادة محاولة التسليم الآن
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
                  wordBankTranslations={localizedExam.wordBankTranslations}
                  highlightedQuestionId={highlightedPaperQId}
                  defaultLanguage={examLang}
                  language={examLang}
                  onLanguageChange={handleToggleExamLanguage}
                  durationMinutes={examData?.durationMinutes || 15}
                  questions={displayQuestions}
                  studentName={matchedStudent?.fullName || studentNameInput}
                  onStudentNameChange={setStudentNameInput}
                  studentAnswers={studentAnswers}
                  onAnswerChange={updateStudentAnswer}
                  onSubmitPaper={() => handleSubmitExam(false)}
                  isSubmitted={false}
                  isPreviewMode={isPreviewMode}
                  strict15Marks={Boolean(examData?.strict15)}
                  defaultStyle={examData?.paperStyle || (/prep|إعدادي|اعدادي/i.test(resolvedGradeKey) ? 'review_violet' : 'nagah_official')}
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
                        <h4 className="text-xs font-black text-slate-800 dark:text-slate-200">خريطة أسئلة الاختبار</h4>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">اضغط على رقم السؤال للانتقال إليه</p>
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
                        تم الحل: {paperAnsweredCount}
                      </span>
                      <span className="text-amber-600 dark:text-amber-400 font-bold">
                        متبقي: {paperNavList.length - paperAnsweredCount}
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
                      <span>تم الحل</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-700 inline-block" />
                      <span>لم يُحل بعد</span>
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
                          title={isAnswered ? `السؤال ${idx + 1} (تمت الإجابة)` : `السؤال ${idx + 1} (لم يُجب بعد)`}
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
                      <span>تسليم الورقة ({paperAnsweredCount}/{paperNavList.length})</span>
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
                <span>لوحة الأسئلة ({answeredCount}/{questions.length} تم حلها)</span>
              </span>
              <span className="text-[11px] text-amber-600 dark:text-amber-400 font-bold">
                متبقي: {questions.length - answeredCount}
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
                    title={`السؤال رقم ${idx + 1}: ${isAnswered ? 'تمت الإجابة' : 'لم يُجب بعد'}`}
                  >
                    <span>{idx + 1}</span>
                    {isAnswered && !isCurrent && <span className="text-[9px] -mr-0.5">✓</span>}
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
                        <h4 className="text-sm font-black text-slate-900 dark:text-white">تنبيه قبل تسليم الاختبار</h4>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                          لديك <strong className="text-amber-600 dark:text-amber-400">{Math.max(1, questions.length - answeredCount)}</strong> سؤال لم تُجب عليه بعد. هل تريد التسليم الآن؟
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setConfirmUnansweredOpen(false)}
                        className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer"
                      >
                        مراجعة الأسئلة
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSubmitExam(true)}
                        className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer shadow-md"
                      >
                        تأكيد التسليم الآن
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
                    إعادة محاولة التسليم الآن
                  </button>
                </div>
              )}

              {/* Question Card */}
              {(() => {
                const { cleanQuestionText, sourceLabel } = extractQuestionSourceMeta(currentQ);
                const isStepPracticeChecked = Boolean(
                  isPracticeMode && practiceCheckMap[currentQ.id] && !practiceCheckMap[currentQ.id].checking
                );
                return (
                  <div className={`${cardClasses} border rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-3 sm:space-y-4 shadow-xl`}>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span
                          title={sourceLabel ? `${currentQIsEn ? 'Source:' : 'المصدر:'} ${sourceLabel}` : undefined}
                          className="group/qnum relative px-3 py-1 bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold rounded-xl text-xs tabular-nums cursor-help inline-flex items-center gap-1"
                        >
                          <span>
                            {currentQIsEn
                              ? `Question ${currentIndex + 1} of ${questions.length}`
                              : `السؤال ${currentIndex + 1} من ${questions.length}`}
                          </span>
                          {sourceLabel && (
                            <span className="pointer-events-none opacity-0 group-hover/qnum:opacity-100 transition-opacity absolute bottom-full right-0 mb-1.5 z-50 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900 text-amber-200 text-[11px] font-bold shadow-lg border border-amber-400/40">
                              📚 {currentQIsEn ? 'Source:' : 'المصدر:'} {sourceLabel}
                            </span>
                          )}
                        </span>
                        <span className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-bold rounded-xl text-[11px] border border-indigo-200/60 dark:border-indigo-800/50">
                          {qTypeLabel}
                        </span>
                      </div>
                      <span className={`text-xs font-bold tabular-nums ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>
                        {currentQ.marks || 10} {currentQIsEn ? 'marks' : 'درجات'}
                      </span>
                    </div>

                    <h3
                      dir={currentQIsEn ? 'ltr' : 'rtl'}
                      className={`text-sm sm:text-lg font-bold leading-relaxed pt-1 sm:pt-2 ${currentQIsEn ? 'text-left' : 'text-right'}`}
                    >
                      {isCorrectUnderlinedQuestion(currentQ)
                        ? renderStatementWithRedUnderline(
                            cleanQuestionText,
                            currentQIsEn
                              ? (currentQ as any).underlinedWord
                              : ((currentQ as any).underlinedWordAr || (currentQ as any).underlinedWord),
                            currentQ.keywords
                          )
                        : renderHighlightedQuestionText(cleanQuestionText, currentQ.keywords)}
                    </h3>

                {/* Unified Non-Spoiling Translation Toggle (Explanations appear ONLY after answer check/submission) */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setUserExplanationsOpen(prev => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }))}
                    className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>
                      {isStepPracticeChecked
                        ? currentQIsEn
                          ? userExplanationsOpen[currentQ.id]
                            ? 'Hide Explanation 💡'
                            : 'Show Explanation 💡'
                          : userExplanationsOpen[currentQ.id]
                          ? 'إخفاء الشرح والتوضيح 💡'
                          : 'الشرح والتوضيح 💡'
                        : currentQIsEn
                        ? userExplanationsOpen[currentQ.id]
                          ? 'Hide Translation 🌐'
                          : 'Translate Question 🌐'
                        : userExplanationsOpen[currentQ.id]
                        ? 'إخفاء ترجمة السؤال 🌐'
                        : 'ترجمة السؤال 🌐'}
                    </span>
                  </button>

                  {(userExplanationsOpen[currentQ.id] || (isPracticeMode && userExplanationsOpen[currentQ.id] !== false)) && (
                    <div className="mt-2.5 animate-in fade-in">
                      <SmartQuestionTranslationBox
                        question={currentQ}
                        showAnswer={isStepPracticeChecked}
                        autoFetch={false}
                        language={examLang}
                      />
                    </div>
                  )}
                </div>

                {/* TYPE 1: True & False */}
                {currentQ.questionType === 'true_false' && (
                  <div dir={currentQIsEn ? 'ltr' : 'rtl'} className="grid grid-cols-2 gap-3 pt-2 sm:pt-4">
                    {tfOptions.map((opt, optIdx) => {
                      const isSelected = studentAnswers[currentQ.id] === opt;
                      const isTrueChoice = ['true', 'صح', 'صواب'].includes(opt.toLowerCase());
                      const tfCounterpart = currentQIsEn ? (isTrueChoice ? 'صح' : 'خطأ') : (isTrueChoice ? 'True' : 'False');
                      const choiceHoverKey = `tf-${currentQ.id}-${optIdx}`;
                      return (
                        <button
                          type="button"
                          key={optIdx}
                          onPointerEnter={(e) => {
                            if (e.pointerType === 'mouse') setHoveredChoiceKey(choiceHoverKey);
                          }}
                          onPointerLeave={(e) => {
                            if (e.pointerType === 'mouse') setHoveredChoiceKey(prev => (prev === choiceHoverKey ? null : prev));
                          }}
                          onClick={() => setStudentAnswers(prev => ({ ...prev, [currentQ.id]: opt }))}
                          title={tfCounterpart}
                          className={`group/opt relative p-4 rounded-2xl border-2 font-black text-sm sm:text-base transition-all flex items-center justify-center gap-2.5 cursor-pointer touch-manipulation select-none active:scale-[0.98] ${
                            isSelected
                              ? isTrueChoice
                                ? 'bg-emerald-600 border-emerald-500 text-white shadow-lg shadow-emerald-500/25'
                                : 'bg-rose-600 border-rose-500 text-white shadow-lg shadow-rose-500/25'
                              : isDarkMode
                              ? 'bg-slate-850 hover:bg-slate-800 border-slate-750 text-slate-200'
                              : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                          }`}
                        >
                          <span className="text-lg">{isTrueChoice ? '✓' : '✗'}</span>
                          <span>{opt}</span>
                          <OptionTranslationBadge
                            optionText={opt}
                            counterpartText={tfCounterpart}
                            isUiEn={currentQIsEn}
                            hovered={hoveredChoiceKey === choiceHoverKey}
                            groupHoverClass="group-hover/opt:opacity-100 group-focus-visible/opt:opacity-100"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* TYPE 2: Choose (MCQ) */}
                {currentQ.questionType !== 'true_false' && !isCompletePaperQuestion(currentQ) && Array.isArray(currentQ.options) && currentQ.options.length > 0 && (
                  <div dir={currentQIsEn ? 'ltr' : 'rtl'} className="space-y-2 sm:space-y-2.5 pt-2 sm:pt-4">
                    {currentQ.options.map((opt: string, optIdx: number) => {
                      const curAnsLow = String(studentAnswers[currentQ.id] || '').trim().toLowerCase();
                      const optArLow = String((currentQ as any).optionsAr?.[optIdx] || '').trim().toLowerCase();
                      const optEnLow = String((currentQ as any).optionsEn?.[optIdx] || '').trim().toLowerCase();
                      const isSelected = Boolean(
                        curAnsLow &&
                        (curAnsLow === String(opt || '').trim().toLowerCase() ||
                          (optArLow && curAnsLow === optArLow) ||
                          (optEnLow && curAnsLow === optEnLow))
                      );
                      const counterpartOpt = String(
                        currentQIsEn ? ((currentQ as any).optionsAr?.[optIdx] || '') : ((currentQ as any).optionsEn?.[optIdx] || '')
                      ).trim();
                      const choiceHoverKey = `mcq-${currentQ.id}-${optIdx}`;
                      return (
                        <button
                          type="button"
                          key={optIdx}
                          onPointerEnter={(e) => {
                            if (e.pointerType === 'mouse') setHoveredChoiceKey(choiceHoverKey);
                          }}
                          onPointerLeave={(e) => {
                            if (e.pointerType === 'mouse') setHoveredChoiceKey(prev => (prev === choiceHoverKey ? null : prev));
                          }}
                          onClick={() => {
                            setStudentAnswers(prev => ({ ...prev, [currentQ.id]: opt }));
                          }}
                          className={`group/opt relative w-full p-3 sm:p-4 rounded-xl sm:rounded-2xl border font-medium text-xs sm:text-sm transition-all flex items-center justify-between cursor-pointer touch-manipulation select-none active:scale-[0.99] ${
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
                            <span className="leading-snug">{opt}</span>
                          </div>
                          {isSelected && <Check className="w-4 h-4 sm:w-5 sm:h-5 text-white shrink-0" />}
                          <OptionTranslationBadge
                            optionText={opt}
                            counterpartText={counterpartOpt}
                            isUiEn={currentQIsEn}
                            contextText={cleanQuestionText}
                            hovered={hoveredChoiceKey === choiceHoverKey}
                            groupHoverClass="group-hover/opt:opacity-100 group-focus-visible/opt:opacity-100"
                          />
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
                              ? '🧩 Word Bank (Drag & drop into the box below or tap):'
                              : '🧩 بنك الكلمات (اسحب الكلمة وأفلتها في المربع بالأسفل أو اضغط عليها):'}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {stepWordBank.map((word: string, wIdx: number) => {
                              const isWordSelected = currentVal.trim().toLowerCase() === word.trim().toLowerCase();
                              const wbCounterpart = String(
                                localizedExam.wordBankTranslations?.[word] ||
                                localizedExam.wordBankTranslations?.[word.toLowerCase()] ||
                                ''
                              ).trim();
                              const wbHoverKey = `wb-${currentQ.id}-${wIdx}`;
                              return (
                                <button
                                  type="button"
                                  key={wIdx}
                                  draggable
                                  onMouseEnter={() => setHoveredChoiceKey(wbHoverKey)}
                                  onMouseLeave={() => setHoveredChoiceKey(prev => (prev === wbHoverKey ? null : prev))}
                                  onDragStart={e => {
                                    setDraggingStepWord(word);
                                    try {
                                      e.dataTransfer.effectAllowed = 'copyMove';
                                      e.dataTransfer.setData('text/plain', word);
                                    } catch {}
                                  }}
                                  onDragEnd={() => setDraggingStepWord(null)}
                                  onClick={() => setStudentAnswers(prev => ({ ...prev, [currentQ.id]: word }))}
                                  className={`group/wb relative px-3.5 py-1.5 rounded-full border-2 text-xs sm:text-sm font-extrabold transition-all select-none cursor-grab active:cursor-grabbing ${
                                    isWordSelected
                                      ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                                      : isDarkMode
                                      ? 'bg-slate-900 border-slate-700 text-slate-100 hover:border-blue-500'
                                      : 'bg-white border-blue-300 text-blue-900 hover:border-blue-500'
                                  }`}
                                >
                                  {word}
                                  <OptionTranslationBadge
                                    optionText={word}
                                    counterpartText={wbCounterpart}
                                    isUiEn={currentQIsEn}
                                    contextText={cleanQuestionText}
                                    hovered={hoveredChoiceKey === wbHoverKey}
                                    groupHoverClass="group-hover/wb:opacity-100 group-focus-visible/wb:opacity-100"
                                  />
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
                              ? currentQIsEn ? 'Drop word right here!' : 'أفلت الكلمة هنا!'
                              : currentQIsEn ? 'Drag word here or type the missing word(s)...' : 'اسحب الكلمة هنا أو اكتب الكلمة الناقصة...'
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
                            title={currentQIsEn ? 'Clear' : 'مسح'}
                          >
                            ×
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* TYPE 4: Scientific Term / Correct Underlined (Single-Line Input) */}
                {(isScientificTermQuestion(currentQ) || isCorrectUnderlinedQuestion(currentQ)) && (
                  <div dir={currentQIsEn ? 'ltr' : 'rtl'} className="pt-2 sm:pt-4">
                    <input
                      type="text"
                      dir={currentQIsEn ? 'ltr' : 'rtl'}
                      placeholder={
                        isScientificTermQuestion(currentQ)
                          ? currentQIsEn
                            ? 'Write the scientific term here...'
                            : 'اكتب المصطلح العلمي هنا...'
                          : currentQIsEn
                          ? 'Write the correct word here...'
                          : 'اكتب الكلمة الصحيحة هنا...'
                      }
                      value={studentAnswers[currentQ.id] || ''}
                      onChange={e => setStudentAnswers(prev => ({ ...prev, [currentQ.id]: e.target.value }))}
                      className={`w-full p-3.5 rounded-xl sm:rounded-2xl border-2 text-sm font-bold ${inputClasses} ${
                        isCorrectUnderlinedQuestion(currentQ)
                          ? 'border-rose-300 dark:border-rose-700 focus:ring-rose-500'
                          : 'border-teal-300 dark:border-teal-700 focus:ring-teal-500'
                      } focus:outline-none focus:ring-2`}
                    />
                  </div>
                )}

                {/* TYPE 5: Answer / Essay (Short Answer) */}
                {currentQ.questionType !== 'true_false' &&
                  !isCompletePaperQuestion(currentQ) &&
                  !isScientificTermQuestion(currentQ) &&
                  !isCorrectUnderlinedQuestion(currentQ) &&
                  (!currentQ.options || currentQ.options.length === 0) && (
                  <div dir={currentQIsEn ? 'ltr' : 'rtl'} className="pt-2 sm:pt-4">
                    <textarea
                      rows={4}
                      dir={currentQIsEn ? 'ltr' : 'rtl'}
                      placeholder={currentQIsEn ? 'Write your answer clearly here...' : 'اكتب إجابتك هنا بوضوح...'}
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
                        {practiceCheckMap[currentQ.id].isCorrect ? '✅ أحسنت! إجابة صحيحة' : '❌ إجابة غير دقيقة'}
                      </span>
                      <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-slate-900">
                        وضع التدريب الفوري
                      </span>
                    </div>
                    {!practiceCheckMap[currentQ.id].isCorrect && practiceCheckMap[currentQ.id].correctAnswer && (
                      <div className="text-xs font-bold bg-white/90 dark:bg-slate-900/90 p-2.5 rounded-xl border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200">
                        ✓ الإجابة الصحيحة: {practiceCheckMap[currentQ.id].correctAnswer}
                      </div>
                    )}
                    <SmartQuestionTranslationBox
                      question={{
                        ...currentQ,
                        correctAnswer: practiceCheckMap[currentQ.id].correctAnswer || currentQ.correctAnswer,
                        explanation: practiceCheckMap[currentQ.id].explanation || practiceCheckMap[currentQ.id].feedback || currentQ.explanation
                      }}
                      showAnswer={true}
                      autoFetch={false}
                      compact={true}
                      language={examLang}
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
                  <span>{currentQIsEn ? 'Previous' : 'السابق'}</span>
                </button>

                {isPracticeMode && String(studentAnswers[currentQ.id] || '').trim().length > 0 && !practiceCheckMap[currentQ.id] && (
                  <button
                    type="button"
                    onClick={() => handleCheckPracticeQuestion(currentQ)}
                    className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{currentQIsEn ? 'Check Answer & Explain 💡' : 'تحقق من إجابتي واعرض الشرح 💡'}</span>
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
                    <span>{currentQIsEn ? 'Submit Exam & Finish 🏁' : 'تسليم الاختبار وإنهاء 🏁'}</span>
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
                    <span>{currentQIsEn ? 'Next Question' : 'السؤال التالي'}</span>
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
                      <h4 className="text-xs font-black text-slate-800 dark:text-slate-200">
                        {currentQIsEn ? 'Question Map' : 'خريطة أسئلة الاختبار'}
                      </h4>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        {currentQIsEn ? 'Click any number to jump' : 'انقر على أي رقم للانتقال له مباشرة'}
                      </p>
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
                      {currentQIsEn ? `Answered: ${answeredCount}` : `تم الحل: ${answeredCount} سؤال`}
                    </span>
                    <span className="text-amber-600 dark:text-amber-400 font-bold">
                      {currentQIsEn ? `Left: ${questions.length - answeredCount}` : `متبقي: ${questions.length - answeredCount}`}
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
                    <span>تمت الإجابة</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600 ring-2 ring-blue-300 inline-block" />
                    <span>السؤال الحالي</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-700 inline-block" />
                    <span>لم يُجب بعد</span>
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
                        title={`انتقال للسؤال رقم ${idx + 1}`}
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
                    <span>تسليم ورقة الاختبار ({answeredCount}/{questions.length})</span>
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
        <h2 className="text-lg font-bold">جاري تسليم وتصحيح الاختبار...</h2>
        <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} mt-1`}>
          يتم احتساب الدرجات وإعداد تقرير الأداء
        </p>
      </div>
    );
  }

  // ----------------------------------------------------
  // PHASE 3: RESULTS SCREEN (CLEAN, NO STUDENT TAMPERING)
  // ----------------------------------------------------
  if (phase === 'result' && submissionResult) {
    return (
      <div className={`min-h-[100dvh] h-[100dvh] w-full overflow-y-auto overflow-x-hidden overscroll-y-contain touch-pan-y ${containerClasses} flex flex-col items-center justify-start py-8 sm:py-10 px-3 sm:px-6 transition-colors dir-rtl relative`}>
        {/* Prominent Floating Close Button */}
        {renderTopCloseButton()}

        {/* Zoom + Full EN/AR Switcher Controls Bar for Results */}
        <div className="fixed top-3 left-16 sm:top-4 sm:left-16 z-[95] flex items-center gap-1.5">
          <div className="inline-flex items-center rounded-xl bg-slate-900/90 border border-slate-700 p-0.5 shadow-xl backdrop-blur-md">
            <button
              type="button"
              onClick={() => handleToggleExamLanguage('en')}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                examLang === 'en' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => handleToggleExamLanguage('ar')}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                examLang === 'ar' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              عربي
            </button>
          </div>
          <div className="flex items-center gap-1 bg-slate-900/90 text-white border border-slate-700 rounded-xl px-1.5 sm:px-2 py-1 text-[11px] font-bold shadow-xl backdrop-blur-md">
            <span className="hidden sm:inline text-slate-400 ml-1">{examLang === 'en' ? 'Zoom:' : 'تكبير:'}</span>
            <button
              type="button"
              onClick={() => setExamZoomScale(prev => Math.max(0.75, +(prev - 0.15).toFixed(2)))}
              className="px-1.5 py-0.5 rounded bg-slate-800 text-white hover:bg-slate-700 cursor-pointer"
              title="تصغير (-)"
            >
              -
            </button>
            <button
              type="button"
              onClick={() => setExamZoomScale(1.0)}
              className="font-mono px-1 hover:text-amber-300 cursor-pointer"
              title="إعادة الضبط إلى 100%"
            >
              {Math.round(examZoomScale * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setExamZoomScale(prev => Math.min(1.8, +(prev + 0.15).toFixed(2)))}
              className="px-1.5 py-0.5 rounded bg-slate-800 text-white hover:bg-slate-700 cursor-pointer"
              title="تكبير (+)"
            >
              +
            </button>
          </div>
        </div>

        {/* Zoom Scale Wrapper */}
        <div className="w-full max-w-3xl flex flex-col items-center pb-24" style={{ zoom: examZoomScale }}>
        <div dir={examLang === 'en' ? 'ltr' : 'rtl'} className={`max-w-2xl w-full ${cardClasses} border rounded-2xl sm:rounded-3xl p-5 sm:p-8 space-y-5 sm:space-y-6 my-4 pt-10 sm:pt-8 shadow-2xl`}>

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
                {examLang === 'en' ? 'Assessment Result' : 'نتيجة التقييم'}
              </span>
              <h2 className="text-2xl font-black mt-1">
                {submissionResult.passed
                  ? (examLang === 'en' ? 'Congratulations on Passing! 🎉' : 'مبارك النجاح والتفوق! 🎉')
                  : (examLang === 'en' ? 'Exam Submitted' : 'تم تسليم الاختبار')}
              </h2>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} mt-0.5`}>
                {examLang === 'en' ? 'Student:' : 'المتدرب:'} <span className="font-bold">{submissionResult.traineeName}</span> • {examLang === 'en' ? 'Code:' : 'كود:'} {submissionResult.traineeCode}
              </p>
            </div>
          </div>

          {/* Score Showcase with Harmonious Colors */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className={`${subCardClasses} p-4 rounded-2xl border`}>
              <span className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} block mb-1`}>
                {examLang === 'en' ? 'Score' : 'الدرجة المحققة'}
              </span>
              <p className="text-xl sm:text-2xl font-black text-emerald-500">
                {submissionResult.score} / {submissionResult.totalMarks}
              </p>
            </div>

            <div className={`${subCardClasses} p-4 rounded-2xl border`}>
              <span className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} block mb-1`}>
                {examLang === 'en' ? 'Percentage' : 'النسبة'}
              </span>
              <p className="text-xl sm:text-2xl font-black text-blue-500">
                {submissionResult.percentage}%
              </p>
            </div>

            <div className={`${subCardClasses} p-4 rounded-2xl border`}>
              <span className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'} block mb-1`}>
                {examLang === 'en' ? 'Rating' : 'التقدير'}
              </span>
              <p className={`text-lg sm:text-xl font-black ${submissionResult.passed ? 'text-amber-500' : 'text-slate-400'}`}>
                {submissionResult.passed
                  ? submissionResult.rating
                  : (examLang === 'en' ? 'Needs Review' : 'يحتاج متابعة')}
              </p>
            </div>
          </div>

          {/* Top Scannable Error Review & Mistake Jump Report Card */}
          {Array.isArray(submissionResult.answerReview) && submissionResult.answerReview.length > 0 && (() => {
            const allRev = submissionResult.answerReview as any[];
            const correctItems = allRev.filter((rv: any) => {
              const mEarned = Number(rv.marksEarned ?? rv.earnedMarks ?? 0);
              const mTotal = Number(rv.marksTotal ?? rv.marks ?? 1);
              return Boolean(rv.isCorrect || (mTotal > 0 && mEarned >= mTotal));
            });
            const wrongItems = allRev.filter((rv: any) => {
              const mEarned = Number(rv.marksEarned ?? rv.earnedMarks ?? 0);
              const mTotal = Number(rv.marksTotal ?? rv.marks ?? 1);
              return !Boolean(rv.isCorrect || (mTotal > 0 && mEarned >= mTotal));
            });
            const unansweredItems = wrongItems.filter((rv: any) => {
              const sa = String(rv.studentAnswer || '').trim();
              return !sa || sa === 'لم تتم الإجابة';
            });

            const jumpToReviewQuestion = (qNum: number) => {
              setHighlightedReviewQNum(qNum);
              window.setTimeout(() => {
                const el = document.getElementById(`review-q-${qNum}`);
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
              }, 60);
              window.setTimeout(() => {
                setHighlightedReviewQNum((prev) => (prev === qNum ? null : prev));
              }, 3500);
            };

            if (wrongItems.length === 0) {
              return (
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border-2 border-emerald-400/80 text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-sm font-black">
                        {examLang === 'en' ? 'Perfect Score! Zero Mistakes 🎉' : 'إجاباتك كلها صحيحة 100% بدون أي خطأ! 🎉'}
                      </div>
                      <div className="text-xs font-bold opacity-85">
                        {examLang === 'en'
                          ? `All ${correctItems.length} of ${allRev.length} questions answered correctly.`
                          : `أجبت بشكل صحيح على جميع الأسئلة (${correctItems.length} من ${allRev.length}).`}
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div className={`p-4 rounded-2xl border-2 space-y-3 ${isDarkMode ? 'bg-rose-950/25 border-rose-500/60' : 'bg-rose-50/90 border-rose-300'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                    <h3 className={`text-sm font-black ${isDarkMode ? 'text-rose-200' : 'text-rose-950'}`}>
                      {examLang === 'en' ? 'Quick Mistake Report' : 'تقرير الأخطاء والمراجعة السريعة'}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-black">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200">
                      {examLang === 'en' ? `Correct: ${correctItems.length}` : `صحيح: ${correctItems.length}`}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white">
                      {examLang === 'en' ? `Wrong: ${wrongItems.length}` : `خطأ: ${wrongItems.length}`}
                    </span>
                    {unansweredItems.length > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200">
                        {examLang === 'en' ? `Skipped: ${unansweredItems.length}` : `بدون إجابة: ${unansweredItems.length}`}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className={`text-xs font-bold ${isDarkMode ? 'text-rose-200/90' : 'text-rose-900'}`}>
                    {examLang === 'en'
                      ? 'Click any wrong question number to jump directly to your answer & the correct model answer:'
                      : 'أرقام الأسئلة التي بها أخطاء (اضغط على أي رقم للانتقال مباشرةً لمعرفة إجابتك والإجابة الصحيحة):'}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {wrongItems.map((rv: any, idx: number) => {
                      const qNum = Number(rv.questionNumber) || (allRev.indexOf(rv) + 1) || (idx + 1);
                      return (
                        <button
                          key={`jump-wrong-${qNum}-${idx}`}
                          type="button"
                          onClick={() => jumpToReviewQuestion(qNum)}
                          className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-rose-600 hover:text-white text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700 text-xs font-black transition-all cursor-pointer shadow-2xs"
                        >
                          {examLang === 'en' ? `Q${qNum}` : `س${qNum}`}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        setReviewMistakeFilter('wrong');
                        const firstNum = Number(wrongItems[0]?.questionNumber) || 1;
                        jumpToReviewQuestion(firstNum);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black transition-all cursor-pointer mr-auto shadow-xs"
                    >
                      {examLang === 'en' ? `Inspect All ${wrongItems.length} Mistakes ↓` : `مراجعة الـ ${wrongItems.length} أخطاء فقط ↓`}
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Automatic Trophy & Achievement Badges (No self-issued student certificates) */}
          {(() => {
            const pct = Number(submissionResult.percentage || 0);
            const isPerfect = pct >= 100 || (Number(submissionResult.totalMarks) > 0 && Number(submissionResult.score) >= Number(submissionResult.totalMarks));
            const isTop = Boolean(submissionResult.isTopScore);
            const br = submissionResult.behavioralReport || submissionResult.result?.behavioralReport;
            const autoAwards: { icon: string; title: string; subtitle: string; tone: string }[] = [];

            if (isPerfect) {
              autoAwards.push({
                icon: '🏆',
                title: 'كأس الدرجة النهائية (100%)',
                subtitle: 'أداء مثالي بلا أخطاء',
                tone: 'bg-gradient-to-br from-amber-50 to-yellow-100 dark:from-amber-950/50 dark:to-yellow-900/30 border-amber-400 text-amber-900 dark:text-amber-200'
              });
            }
            if (isTop && !isPerfect) {
              autoAwards.push({
                icon: '👑',
                title: 'كأس الأعلى درجة في الاختبار',
                subtitle: 'المركز الأول على مستوى المجموعة',
                tone: 'bg-gradient-to-br from-amber-50 to-orange-100 dark:from-amber-950/50 dark:to-orange-900/30 border-amber-400 text-amber-900 dark:text-amber-200'
              });
            }
            if (pct >= 90) {
              autoAwards.push({
                icon: '🥇',
                title: 'وسام التفوق الذهبي',
                subtitle: 'تجاوز نسبة 90% بامتياز',
                tone: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
              });
            } else if (pct >= 80) {
              autoAwards.push({
                icon: '🥈',
                title: 'وسام الإنجاز المتميز',
                subtitle: 'تجاوز نسبة 80% بنجاح',
                tone: 'bg-sky-50 dark:bg-sky-950/40 border-sky-300 dark:border-sky-700 text-sky-900 dark:text-sky-200'
              });
            } else if (submissionResult.passed) {
              autoAwards.push({
                icon: '⭐',
                title: 'وسام اجتياز الاختبار',
                subtitle: 'إتمام الاختبار بنجاح',
                tone: 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-700 text-indigo-900 dark:text-indigo-200'
              });
            }
            if (br && Number(br.intuitionScore) >= 85 && Number(br.focusWarnings || 0) === 0) {
              autoAwards.push({
                icon: '⚡',
                title: 'وسام سرعة البديهة والتركيز',
                subtitle: 'تركيز كامل بدون تشتت',
                tone: 'bg-purple-50 dark:bg-purple-950/40 border-purple-300 dark:border-purple-700 text-purple-900 dark:text-purple-200'
              });
            }

            return (
              <div className="space-y-2.5">
                {autoAwards.length > 0 && (
                  <div className={`p-4 rounded-2xl border space-y-2.5 ${isDarkMode ? 'bg-slate-800/70 border-amber-500/30' : 'bg-amber-50/50 border-amber-200'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-amber-500" />
                        <span>الأوسمة والكؤوس المكتسبة تلقائياً</span>
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        +{autoAwards.length} إنجاز
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {autoAwards.map((aw, idx) => (
                        <div key={idx} className={`p-2.5 rounded-xl border flex items-center gap-2.5 ${aw.tone}`}>
                          <span className="text-2xl shrink-0">{aw.icon}</span>
                          <div className="min-w-0 text-right">
                            <p className="text-xs font-black truncate">{aw.title}</p>
                            <p className="text-[10px] opacity-80 truncate">{aw.subtitle}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className={`px-3.5 py-2.5 rounded-xl border text-[11px] font-bold flex flex-wrap items-center justify-between gap-2 ${
                  offlineSyncState === 'queued'
                    ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}>
                  <span>
                    {offlineSyncState === 'queued'
                      ? '💾 محفوظة محلياً على جهازك — ستتم المزامنة مع الخادم تلقائياً فور عودة الاتصال.'
                      : offlineSyncState === 'syncing'
                      ? '🔄 جاري مزامنة النتيجة مع الخادم...'
                      : examCachedOffline
                      ? '✅ تم حفظ الاختبار محلياً ومزامنة نتيجتك بنجاح.'
                      : '✅ تم رصد النتيجة والأوسمة في سجلك بنجاح.'}
                  </span>
                  <span className="text-[10px] opacity-80">
                    شهادات التقدير الرسمية تُصدر عبر المعلم / الإدارة فقط.
                  </span>
                </div>
              </div>
            );
          })()}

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
                    <span>⚡ تقرير الأداء وسرعة البديهة والتركيز</span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white font-black text-[11px]">
                    {br.speedRating}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-900/80">
                    <span className="text-[10px] text-slate-500 block">متوسط زمن السؤال</span>
                    <strong className="font-mono text-indigo-600 dark:text-indigo-300">{br.avgSecondsPerQuestion} ث</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-900/80">
                    <span className="text-[10px] text-slate-500 block">مؤشر البديهة</span>
                    <strong className="font-mono text-emerald-600 dark:text-emerald-300">{br.intuitionScore}/100</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-900/80">
                    <span className="text-[10px] text-slate-500 block">تنبيهات التركيز</span>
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
              <span>تم رصد درجاتك في سجل الاختبار بنجاح.</span>
            </div>
          ) : (
            <div className={`p-3.5 rounded-2xl text-xs space-y-1 border ${
              isDarkMode
                ? 'bg-amber-950/40 border-amber-900/60 text-amber-200'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}>
              <p className="font-bold flex items-center gap-1.5 text-amber-500">
                <RotateCcw className="w-4 h-4" />
                <span>إشعار النتيجة:</span>
              </p>
              <p className="text-[11px] leading-relaxed">
                لم يتم اجتياز درجة النجاح في هذه المحاولة. يمكنك مراجعة الأسئلة والإجابات النموذجية أدناه لتعزيز المهارات.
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
                <span>إعادة التجربة (معاينة) 🔄</span>
              </button>
            )}

            {submissionResult.passed && (
              <button
                type="button"
                onClick={handleShareResult}
                className="py-2.5 px-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>مشاركة النتيجة 💬</span>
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
              <span>طباعة النتيجة 🖨️</span>
            </button>

            <button
              type="button"
              onClick={() => setShowGradedPaperModal(prev => !prev)}
              className="py-2.5 px-5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{showGradedPaperModal ? 'إخفاء ورقة الإجابة المصححة' : 'عرض وطباعة الورقة المصححة'}</span>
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
              <span>إغلاق</span>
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
                ].filter(Boolean).join(' • ')}
                groupName={matchedStudent?.groupName || examData?.groupName || ''}
                extraWordBank={Array.isArray(localizedExam.wordBank) ? localizedExam.wordBank : Array.isArray(examData?.wordBank) ? examData.wordBank : undefined}
                wordBankTranslations={localizedExam.wordBankTranslations}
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
                defaultStyle={examData?.paperStyle || (/prep|إعدادي|اعدادي/i.test(`${examData?.title || ''} ${examData?.courseName || ''} ${matchedStudent?.grade || ''}`) ? 'review_violet' : 'nagah_official')}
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
                ✨ تم تحديث درجتك ومراجعة إجاباتك من المدرب
                {Number(submissionResult.bonusMarks) > 0 ? ` (بها +${submissionResult.bonusMarks} درجة بونص / تقديرية! 🎁)` : ''}
              </span>
              {submissionResult.bonusNote && (
                <span className="text-[11px] bg-white/80 dark:bg-slate-900 px-2.5 py-0.5 rounded-lg border border-amber-300 dark:border-amber-600">
                  {submissionResult.bonusNote}
                </span>
              )}
            </div>
          )}

          {/* Question Review Section */}
          {submissionResult.answerReview && submissionResult.answerReview.length > 0 && (() => {
            const totalReviewItems = submissionResult.answerReview as any[];
            const wrongOnlyItems = totalReviewItems.filter((rv: any) => {
              const mEarned = Number(rv.marksEarned ?? rv.earnedMarks ?? 0);
              const mTotal = Number(rv.marksTotal ?? rv.marks ?? 1);
              return !Boolean(rv.isCorrect || (mTotal > 0 && mEarned >= mTotal));
            });
            const displayedReviewItems = reviewMistakeFilter === 'wrong' ? wrongOnlyItems : totalReviewItems;
            return (
            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              {(submissionResult.readOnlyReview || submissionResult.alreadySubmitted) && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border-2 border-amber-300 dark:border-amber-700 text-xs font-black text-amber-950 dark:text-amber-200 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>
                    🔒 تم حل هذا الاختبار مسبقاً — تُعرض نتيجتك وإجاباتك الأخيرة التي سلّمتها فقط. لا يمكن فتح الاختبار مجدداً إلا بعد سماح المعلم بمحاولة جديدة.
                  </span>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  {examLang === 'en'
                    ? `Model Answer Review (${totalReviewItems.length} questions · ${wrongOnlyItems.length} wrong):`
                    : `مراجعة الإجابات النموذجية (${totalReviewItems.length} سؤال · ${wrongOnlyItems.length} خطأ):`}
                </h4>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setReviewMistakeFilter('all')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer border ${
                      reviewMistakeFilter === 'all'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {examLang === 'en' ? `All (${totalReviewItems.length})` : `كل الأسئلة (${totalReviewItems.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewMistakeFilter('wrong')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer border ${
                      reviewMistakeFilter === 'wrong'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-slate-100 dark:bg-slate-800 text-rose-600 dark:text-rose-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {examLang === 'en' ? `Wrong Only (${wrongOnlyItems.length})` : `الأخطاء فقط (${wrongOnlyItems.length})`}
                  </button>
                </div>
              </div>

              {displayedReviewItems.length === 0 ? (
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-center text-xs font-black text-emerald-700 dark:text-emerald-300">
                  {examLang === 'en'
                    ? 'Excellent! Zero mistakes in your exam answers.'
                    : 'ممتاز! لا توجد أي أخطاء في إجاباتك لهذا الاختبار.'}
                </div>
              ) : (
              <div className="space-y-3 pr-1">
                {displayedReviewItems.map((rev: any, rIdx: number) => {
                  const mEarned = Number(rev.marksEarned ?? rev.earnedMarks ?? 0);
                  const mTotal = Number(rev.marksTotal ?? rev.marks ?? 1);
                  const isCorrect = Boolean(rev.isCorrect || (mTotal > 0 && mEarned >= mTotal));
                  const isPartial = !isCorrect && mEarned > 0;
                  const isWrong = !isCorrect && !isPartial;

                  const localizedMatch = (displayQuestions as any[]).find(
                    dq => String(dq?.id || '') === String(rev.questionId || '')
                  );
                  const revStem = examLang === 'en'
                    ? (localizedMatch?.questionTextEn || rev.questionTextEn || rev.questionText)
                    : (localizedMatch?.questionTextAr || rev.questionTextAr || rev.questionTranslationAr || rev.questionText);
                  const expAr = cleanRedundantExplanation(
                    localizedMatch?.explanationAr || rev.explanationAr || (rev.explanation && /[\u0600-\u06FF]/.test(String(rev.explanation)) ? rev.explanation : ''),
                    localizedMatch?.questionTextAr || rev.questionTextAr,
                    localizedMatch?.questionTextEn || rev.questionTextEn
                  );
                  const expEn = cleanRedundantExplanation(
                    localizedMatch?.explanationEn || rev.explanationEn || (rev.explanation && !/[\u0600-\u06FF]/.test(String(rev.explanation)) ? rev.explanation : ''),
                    localizedMatch?.questionTextAr || rev.questionTextAr,
                    localizedMatch?.questionTextEn || rev.questionTextEn
                  );
                  const unifiedExp = examLang === 'en' ? (expEn || expAr) : (expAr || expEn);

                  const reviewQNum = Number(rev.questionNumber) || (rIdx + 1);
                  const isHighlightedJump = highlightedReviewQNum === reviewQNum;
                  return (
                    <div
                      key={rIdx}
                      id={`review-q-${reviewQNum}`}
                      dir={examLang === 'en' ? 'ltr' : 'rtl'}
                      className={`p-4 rounded-2xl border-2 text-xs space-y-2.5 transition-all shadow-xs scroll-mt-24 ${
                        isHighlightedJump ? 'ring-4 ring-amber-400 scale-[1.01]' : ''
                      } ${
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
                          <span className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100">
                            {examLang === 'en' ? `Q${rev.questionNumber || (rIdx + 1)}:` : `السؤال ${rev.questionNumber || (rIdx + 1)}:`} {revStem}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isCorrect ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 font-black text-[11px] flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>{examLang === 'en' ? 'Correct ✓' : 'إجابة صحيحة ✓'}</span>
                            </span>
                          ) : isPartial ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 font-black text-[11px]">
                              {examLang === 'en' ? 'Partial Credit ✓' : 'درجة معتمدة من المعلم ✓'}
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-700 font-black text-[11px] flex items-center gap-1">
                              <XCircle className="w-3.5 h-3.5 text-rose-600" />
                              <span>{examLang === 'en' ? 'Incorrect ✗' : 'إجابة غير دقيقة ✗'}</span>
                            </span>
                          )}

                          <span className={`px-2.5 py-0.5 rounded-xl font-mono font-black text-xs ${
                            isCorrect
                              ? 'bg-emerald-600 text-white'
                              : isPartial
                              ? 'bg-amber-500 text-white'
                              : 'bg-rose-600 text-white'
                          }`}>
                            {mEarned} / {mTotal} {examLang === 'en' ? 'marks' : 'درجة'}
                          </span>
                        </div>
                      </div>

                      {/* Answer Display */}
                      {isCorrect ? (
                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border-2 border-emerald-300 dark:border-emerald-700/80 shadow-xs flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 block mb-0.5">
                              {examLang === 'en' ? 'Your Answer:' : 'إجابتك المسجلة:'}
                            </span>
                            <p className="font-black text-xs sm:text-sm text-emerald-800 dark:text-emerald-200">
                              {rev.studentAnswer || (examLang === 'en' ? '(Accepted)' : '(تم اعتماد الإجابة بنجاح)')}
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 text-xs font-black flex items-center gap-1 shrink-0">
                            <span>100%</span>
                            <span>✓</span>
                          </span>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-0.5">
                          {/* Wrong student answer box in red */}
                          <div className="p-3 rounded-xl bg-rose-100/70 dark:bg-rose-950/60 border-2 border-rose-300 dark:border-rose-800 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400">
                                {examLang === 'en' ? 'Your Answer:' : 'إجابتك التي كتبتها:'}
                              </span>
                              <span className="text-rose-600 font-black text-xs">✗</span>
                            </div>
                            <p className="font-black text-xs text-rose-900 dark:text-rose-200">
                              {rev.studentAnswer || (examLang === 'en' ? '(Unanswered)' : '(لم تتم الإجابة)')}
                            </p>
                          </div>

                          {/* Green Model Correct Answer box with Check */}
                          <div className="p-3 rounded-xl bg-emerald-100/80 dark:bg-emerald-950/60 border-2 border-emerald-500 dark:border-emerald-600 space-y-1 shadow-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                                {examLang === 'en' ? 'Model Answer:' : 'الإجابة النموذجية الصحيحة:'}
                              </span>
                              <span className="text-emerald-600 dark:text-emerald-400 font-black text-xs">✓</span>
                            </div>
                            <p className="font-black text-xs text-emerald-950 dark:text-emerald-100">
                              {rev.correctAnswer || (Array.isArray(rev.keywords) ? rev.keywords.join(' / ') : '—')}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Single Unified Explanation Block */}
                      {unifiedExp && (
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                          <div className="p-2.5 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-[11px] text-indigo-950 dark:text-indigo-200">
                            <span className="font-black text-indigo-700 dark:text-indigo-300 ml-1">
                              {examLang === 'en' ? '💡 Explanation:' : '💡 الشرح والتوضيح:'}
                            </span>
                            <span>{unifiedExp}</span>
                          </div>
                        </div>
                      )}

                      {rev.trainerNote && (
                        <div className="text-[11px] p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 font-bold">
                          <span>✏️ ملاحظة المدرب: </span>
                          <span>{rev.trainerNote}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              )}
            </div>
            );
          })()}

        </div>
        </div>
      </div>
    );
  }

  return null;
};
