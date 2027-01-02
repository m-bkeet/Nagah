import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { ThemeQuickSwitcher } from '../components/ThemeQuickSwitcher';
import { PublicInteractiveExamView } from './PublicInteractiveExamView';
import { getResolvedTraineePhoto, handleTraineePhotoError } from '../utils/centerLogo';
import { transliterateArabicToEnglish } from '../utils/certificateHelpers';
import { StudentLabCeremonyModal, CeremonyBroadcastData } from '../components/StudentLabCeremonyModal';
import { PublicExcellenceWall } from '../components/PublicExcellenceWall';
import { connectLabWebSocket, LabWsConnection } from '../utils/labRealtimeClient';
import { doesBroadcastTargetMatchStudent, buildClientStudentScope } from '../utils/broadcastScope';
import { NagahHootPlayerArena } from '../components/kahoot/NagahHootPlayerArena';
import { TargetedQuizModal, TargetedQuizPayload } from '../components/kahoot/TargetedQuizModal';
import { LabStudentHelpBar, LabReplyMessage } from '../components/lab/LabStudentHelpBar';
import { CelebrationBalloonsOverlay } from '../components/CelebrationBalloonsOverlay';
import { audioService } from '../services/audioService';
import { buildNagahLabStudentBat } from '../utils/labBatGenerator';
import { normalizeSecretDigits } from '../utils/normalizeDigits';
import { LogoUpdateProgressRing } from '../components/LogoUpdateProgressRing';
import { StudentFloatingButton } from '../components/lab/StudentFloatingButton';
import { StudentPortfolioModal } from '../components/lab/StudentPortfolioModal';
import { StudentLabHubPanel, StudentLabWorkspaceTab } from '../components/lab/StudentLabHubPanel';
import {
  saveFileToStudentStructuredFolder,
  getStudentLocalFolderStatus,
  pickStudentLocalRootFolder,
  buildStructuredPathPreview,
  LocalFolderStatus
} from '../utils/studentLocalFolderVault';
import { AppDownloadPopupModal } from '../components/AppDownloadPopupModal';
import { isLockedToPwaScope } from '../utils/pwaContext';
import { PublicStudentPortalView, LabTrainerPreviewSession } from './PublicStudentPortalView';
import { BookletAnnotationLayer } from '../components/session/BookletAnnotationLayer';
import { StudentRevisionWheelOverlay } from '../components/student/StudentRevisionWheelOverlay';
import { speakRevisionQuestion } from '../utils/revisionSpeech';
import { saveOfflineExamBundle } from '../utils/sealedExamVault';
import type { StudentDailyQuotaInfo } from '../components/lab/StudentDailyQuotaStrip';
import {
  CheckCircle2,
  Hand,
  Star,
  Trophy,
  Clock,
  BookOpen,
  LogOut,
  Gamepad2,
  Zap,
  Check,
  X,
  RefreshCw,
  ExternalLink,
  Globe,
  FileText,
  Monitor,
  Download,
  Lock,
  Radio,
  Link2,
  Copy,
  Maximize2,
  Minimize2,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  AlertTriangle,
  ShieldCheck,
  ArrowRight,
  Trash2,
  PenTool,
  CircleDot,
  Eraser,
  Smile,
  Home,
  FileCheck2,
  Award,
  HardDrive,
  Wifi,
  Bell,
  FolderOpen,
  FolderCheck
} from 'lucide-react';

// Zero-cloud local IndexedDB book cache on student device so received PDFs/notes stay available offline
const STUDENT_BOOK_CACHE_DB = 'nagah_student_book_cache_v1';
const STUDENT_BOOK_CACHE_STORE = 'books';

function openStudentBookCacheDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(STUDENT_BOOK_CACHE_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STUDENT_BOOK_CACHE_STORE)) {
        db.createObjectStore(STUDENT_BOOK_CACHE_STORE, { keyPath: 'cacheKey' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveBookToStudentCache(file: any): Promise<void> {
  if (!file || !file.fileName || (!file.fileBase64 && !file.fileUrl)) return;
  try {
    const db = await openStudentBookCacheDB();
    const tx = db.transaction(STUDENT_BOOK_CACHE_STORE, 'readwrite');
    tx.objectStore(STUDENT_BOOK_CACHE_STORE).put({
      cacheKey: String(file.id || file.fileName),
      id: file.id || file.fileName,
      fileName: file.fileName,
      fileType: file.fileType,
      fileBase64: file.fileBase64,
      fileUrl: file.fileUrl,
      courseName: file.courseName,
      timestamp: file.timestamp || Date.now(),
      cachedLocally: true
    });
  } catch {}
}

async function loadAllBooksFromStudentCache(): Promise<any[]> {
  try {
    const db = await openStudentBookCacheDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STUDENT_BOOK_CACHE_STORE, 'readonly');
      const req = tx.objectStore(STUDENT_BOOK_CACHE_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

async function removeBookFromStudentCache(fileId?: string, fileName?: string): Promise<void> {
  try {
    const db = await openStudentBookCacheDB();
    const tx = db.transaction(STUDENT_BOOK_CACHE_STORE, 'readwrite');
    const store = tx.objectStore(STUDENT_BOOK_CACHE_STORE);
    if (fileId) store.delete(String(fileId));
    if (fileName) store.delete(String(fileName));
  } catch {}
}

async function clearAllBooksFromStudentCache(): Promise<void> {
  try {
    const db = await openStudentBookCacheDB();
    const tx = db.transaction(STUDENT_BOOK_CACHE_STORE, 'readwrite');
    tx.objectStore(STUDENT_BOOK_CACHE_STORE).clear();
  } catch {}
}

function base64DataUrlToObjectUrl(dataUrl: string, fallbackMime = 'application/pdf'): string | null {
  try {
    let mime = fallbackMime;
    let b64 = dataUrl;
    const match = /^data:([^;]+);base64,(.+)$/i.exec(dataUrl);
    if (match) {
      mime = match[1] || fallbackMime;
      b64 = match[2];
    }
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mime });
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

interface QuickQuestionState {
  id: string;
  type: 'choices' | 'true_false';
  questionText?: string;
  questionImage?: string;
  correctAnswer?: string;
  correctAnswers?: string[];
  revealed?: boolean;
  closed?: boolean;
  options?: { key: string; label: string; color: string }[];
  answers: Record<string, { studentCode: string; studentName: string; answer: string; isCorrect: boolean; timestamp: string }>;
}

interface PushedFileItem {
  id?: string;
  fileName: string;
  fileUrl?: string;
  fileBase64?: string;
  fileType?: string;
  courseName?: string;
  timestamp?: number;
}

interface PushedLinkItem {
  url: string;
  title?: string;
  timestamp?: number;
}

const isPowerPointFile = (file: PushedFileItem) => {
  const name = (file.fileName || '').toLowerCase();
  const type = (file.fileType || '').toLowerCase();
  return (
    name.endsWith('.ppt') ||
    name.endsWith('.pptx') ||
    type.includes('powerpoint') ||
    type.includes('presentationml')
  );
};

const isImageFile = (file: PushedFileItem) => {
  const name = (file.fileName || '').toLowerCase();
  const type = (file.fileType || '').toLowerCase();
  return (
    type.startsWith('image/') ||
    Boolean(file.fileBase64?.startsWith('data:image/')) ||
    /\.(png|jpe?g|webp|gif)$/i.test(name)
  );
};

const formatNowTime = () => {
  try {
    return new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
};

const pad2 = (n: number) => String(Math.max(0, Math.floor(n))).padStart(2, '0');

const computeRemainingSessionInfo = (
  lectureWindow: any,
  nowMs: number
): { text: string; isUrgent: boolean; isWarning: boolean; progressPct: number } => {
  const now = new Date(nowMs);
  let targetMs: number | null = null;
  let startMs: number | null = null;

  if (lectureWindow?.isTodayLecture && lectureWindow?.endTime) {
    const endParts = String(lectureWindow.endTime).split(':').map(Number);
    if (!Number.isNaN(endParts[0])) {
      const end = new Date(now);
      end.setHours(endParts[0], Number.isNaN(endParts[1]) ? 0 : endParts[1], 0, 0);
      const diff = end.getTime() - nowMs;
      if (diff <= 0 && lectureWindow.hasEndedToday) {
        return { text: 'انتهت الحصة', isUrgent: true, isWarning: true, progressPct: 100 };
      }
      if (diff > 0 && diff <= 6 * 60 * 60 * 1000) {
        targetMs = end.getTime();
        if (lectureWindow?.startTime) {
          const startParts = String(lectureWindow.startTime).split(':').map(Number);
          if (!Number.isNaN(startParts[0])) {
            const start = new Date(now);
            start.setHours(startParts[0], Number.isNaN(startParts[1]) ? 0 : startParts[1], 0, 0);
            if (start.getTime() < end.getTime()) startMs = start.getTime();
          }
        }
      }
    }
  }

  // Fallback to end of the current hourly lab slot when no active scheduled endTime applies
  if (targetMs === null) {
    const nextHour = new Date(now);
    nextHour.setHours(now.getHours() + 1, 0, 0, 0);
    targetMs = nextHour.getTime();
    const prevHour = new Date(now);
    prevHour.setMinutes(0, 0, 0);
    startMs = prevHour.getTime();
  }

  if (startMs === null) startMs = targetMs - 60 * 60 * 1000;
  const totalSpan = Math.max(1, targetMs - startMs);
  const elapsed = Math.min(totalSpan, Math.max(0, nowMs - startMs));
  const progressPct = Math.round((elapsed / totalSpan) * 100);

  const remainingSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const hrs = Math.floor(remainingSec / 3600);
  const mins = Math.floor((remainingSec % 3600) / 60);
  const secs = remainingSec % 60;

  return {
    text: hrs > 0 ? `${hrs}:${pad2(mins)}:${pad2(secs)}` : `${pad2(mins)}:${pad2(secs)}`,
    isUrgent: remainingSec > 0 && remainingSec <= 5 * 60,
    isWarning: remainingSec > 5 * 60 && remainingSec <= 15 * 60,
    progressPct
  };
};

export const StudentKioskView: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const [studentCodeInput, setStudentCodeInput] = useState('');
  const [currentTrainee, setCurrentTrainee] = useState<any>(null);
  const currentTraineeRef = useRef<any>(null);
  currentTraineeRef.current = currentTrainee;
  const [checkInTime, setCheckInTime] = useState<string>('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [traineeGroup, setTraineeGroup] = useState<any>(null);
  const [dailyQuota, setDailyQuota] = useState<StudentDailyQuotaInfo | null>(null);
  const [isPortfolioOpen, setIsPortfolioOpen] = useState(false);
  const [motivationIndex, setMotivationIndex] = useState<number>(0);
  const [labAccessStatus, setLabAccessStatus] = useState<{
    checked: boolean;
    allowed: boolean;
    clientIp?: string;
    reason?: string;
  }>({ checked: false, allowed: true });

  useEffect(() => {
    let active = true;
    fetch('/api/system/network-context', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const allowed = data.labAccessAllowed !== false;
        setLabAccessStatus({
          checked: true,
          allowed,
          clientIp: data.clientIp ? String(data.clientIp) : undefined,
          reason: allowed
            ? undefined
            : 'بوابة المعمل متاحة فقط من داخل شبكة المعمل المحلية (LAN) بالمركز.'
        });
      })
      .catch(() => {
        if (active) setLabAccessStatus((prev) => ({ ...prev, checked: true }));
      });
    return () => {
      active = false;
    };
  }, []);

  const MOTIVATIONAL_PHRASES = [
    'كل خطوة برمجية تتعلمها اليوم تبني مستقبلك الرقمي غداً — أهلاً بك في النجاح 🚀',
    'التجربة والمحاولة هما طريق الإتقان الحقيقي — ابدأ جلستك بحماس وثقة ✨',
    'كل مشروع صغير تنجزه اليوم هو بداية لإبداع كبير في مسيرتك التقنية 💡',
    'انضباطك في الحضور والتركيز يصنع الفارق — نتمنى لك حصة ممتعة ومثمرة 🏆'
  ];

  useEffect(() => {
    const id = window.setInterval(() => {
      setMotivationIndex((prev) => (prev + 1) % 4);
    }, 5000);
    return () => window.clearInterval(id);
  }, []);

  // Quick challenge / Question state from trainer
  const [activeQuestion, setActiveQuestion] = useState<QuickQuestionState | null>(null);
  const [submittedAnswer, setSubmittedAnswer] = useState<string | null>(null);
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [isEmbeddedGameOpen, setIsEmbeddedGameOpen] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState<string>('');
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<any>(null);
  const [isStandaloneApp, setIsStandaloneApp] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      Boolean((window.navigator as any)?.standalone) ||
      Boolean((window as any)?.nagahDesktop)
    );
  });
  const [showInstallHintModal, setShowInstallHintModal] = useState<boolean>(false);
  const [labSetupUnlocked, setLabSetupUnlocked] = useState<boolean>(false);
  const [labSetupPin, setLabSetupPin] = useState<string>('');
  const [labSetupPinErr, setLabSetupPinErr] = useState<string>('');
  const [labSetupBusy, setLabSetupBusy] = useState<boolean>(false);
  const [labUrlCopied, setLabUrlCopied] = useState<boolean>(false);
  const [showPwaGuideTip, setShowPwaGuideTip] = useState<boolean>(false);
  const [labSetupTapCount, setLabSetupTapCount] = useState<number>(3);
  const [showLabAppDownloadModal, setShowLabAppDownloadModal] = useState<boolean>(false);
  const [visitorNameInput, setVisitorNameInput] = useState<string>('');
  const [visitorPhoneInput, setVisitorPhoneInput] = useState<string>('');
  const [showTempVisitorFields, setShowTempVisitorFields] = useState<boolean>(false);
  const [tempPromptMeta, setTempPromptMeta] = useState<{
    code: string;
    groupName?: string;
    branchName?: string;
    message?: string;
  } | null>(null);
  const [allowTrainerStudentPortalInLab, setAllowTrainerStudentPortalInLab] = useState<boolean>(false);
  const [showTrainerPortalLogin, setShowTrainerPortalLogin] = useState<boolean>(false);
  const [trainerPreviewAccounts, setTrainerPreviewAccounts] = useState<Array<{ id: string; code: string; name: string; branchId: string }>>([]);
  const [selectedTrainerId, setSelectedTrainerId] = useState<string>('');
  const [trainerPortalPassword, setTrainerPortalPassword] = useState<string>('');
  const [trainerPortalLoading, setTrainerPortalLoading] = useState<boolean>(false);
  const [trainerPortalError, setTrainerPortalError] = useState<string>('');
  const [trainerStudentPreview, setTrainerStudentPreview] = useState<LabTrainerPreviewSession | null>(null);
  const [labAdminDeleting, setLabAdminDeleting] = useState<boolean>(false);
  const [labAdminNotice, setLabAdminNotice] = useState<string>('');
  const [labInstallMode, setLabInstallMode] = useState<'lan' | 'cloud'>(() => {
    if (typeof window === 'undefined') return 'lan';
    const host = (window.location.hostname || '').toLowerCase();
    const isLocalHost =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      /^192\.168\./.test(host) ||
      /^10\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host);
    return isLocalHost ? 'lan' : 'cloud';
  });
  const [labTargetLanBase, setLabTargetLanBase] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    try {
      const saved = window.localStorage.getItem('nagah_lab_target_lan_url') || '';
      if (saved.trim()) return saved.trim().replace(/\/+$/, '');
      const host = window.location.hostname;
      if (
        host === 'localhost' ||
        host === '127.0.0.1' ||
        /^192\.168\./.test(host) ||
        /^10\./.test(host) ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
      ) {
        return window.location.origin.replace(/\/+$/, '');
      }
    } catch {}
    return '';
  });
  const [labBatNotice, setLabBatNotice] = useState<string>('');
  const verifiedAdminPinRef = useRef<string>('');
  const logoTapCountRef = useRef<number>(0);
  const logoTapTimerRef = useRef<number | null>(null);
  const screenStateTsRef = useRef<number>(0);
  const lastScreenStoppedTsRef = useRef<number>(0);
  const lastWsScreenFrameAtRef = useRef<number>(0);

  const openLabSetupModal = useCallback(() => {
    setLabSetupUnlocked(false);
    setLabSetupPin('');
    setLabSetupPinErr('');
    setLabAdminNotice('');
    setLabBatNotice('');
    setShowPwaGuideTip(false);
    setShowInstallHintModal(true);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Ensure manifest points to standalone معمل النجاح PWA
    try {
      const manifestEl = document.querySelector('link[rel="manifest"]');
      if (manifestEl && !String(manifestEl.getAttribute('href') || '').includes('manifest-kiosk.json')) {
        manifestEl.setAttribute('href', '/manifest-kiosk.json?v=4');
      }
      document.title = 'معمل النجاح — النجاح للتدريب والاستشارات';
    } catch {}
    // Fetch configurable secret tap count & trainer-portal opt-in toggle from public settings
    fetch('/api/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => {
        const n = Number(s?.labSetupTapCount);
        if (Number.isFinite(n) && n >= 3 && n <= 15) {
          setLabSetupTapCount(Math.round(n));
        }
        setAllowTrainerStudentPortalInLab(s?.allowTrainerStudentPortalInLab === true);
        setPaymentReminderEnabled(s?.paymentReminderEnabled === true);
      })
      .catch(() => {});
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    const onAppInstalled = () => {
      setDeferredInstallPrompt(null);
      setIsStandaloneApp(true);
    };
    // Global Ctrl + Shift chord inside /lab opens the Lab Install & Setup Modal (protected by Admin PIN)
    let bothHeld = false;
    let otherKeyPressed = false;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowInstallHintModal(false);
        return;
      }
      const isModifier = e.key === 'Control' || e.key === 'Shift';
      if (e.ctrlKey && e.shiftKey && isModifier) {
        bothHeld = true;
        otherKeyPressed = false;
      } else if (bothHeld && !isModifier) {
        otherKeyPressed = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const isModifier = e.key === 'Control' || e.key === 'Shift';
      if (bothHeld && isModifier && !otherKeyPressed) {
        bothHeld = false;
        otherKeyPressed = false;
        openLabSetupModal();
      } else if (!e.ctrlKey && !e.shiftKey) {
        bothHeld = false;
        otherKeyPressed = false;
      }
    };
    const onBlur = () => {
      bothHeld = false;
      otherKeyPressed = false;
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      if (logoTapTimerRef.current) window.clearTimeout(logoTapTimerRef.current);
    };
  }, [openLabSetupModal]);

  // Student code card logo: opens PIN-protected Lab App download & install modal
  const handleLabLogoSecretTap = () => {
    if (showInstallHintModal) return;
    logoTapCountRef.current += 1;
    if (logoTapTimerRef.current) window.clearTimeout(logoTapTimerRef.current);
    if (logoTapCountRef.current >= labSetupTapCount) {
      logoTapCountRef.current = 0;
      openLabSetupModal();
      return;
    }
    logoTapTimerRef.current = window.setTimeout(() => {
      logoTapCountRef.current = 0;
    }, 3500);
  };

  const handleVerifyLabSetupPin = async () => {
    const raw = normalizeSecretDigits(labSetupPin);
    if (!raw) {
      setLabSetupPinErr('أدخل الرقم السري');
      return;
    }
    setLabSetupBusy(true);
    setLabSetupPinErr('');
    try {
      const resp = await fetch('/api/auth/verify-passcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: raw })
      });
      if (resp.ok) {
        verifiedAdminPinRef.current = raw;
        setLabSetupUnlocked(true);
        setLabSetupPin('');
        // One-time on-demand LAN IP lookup (zero polling)
        fetch('/api/system/info')
          .then((r) => (r.ok ? r.json() : null))
          .then((info) => {
            const ip = String(info?.serverIp || '').trim();
            const port = Number(info?.port) || 3000;
            if (/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(ip)) {
              const detected = `http://${ip}:${port}`;
              setLabTargetLanBase((prev) => {
                if (prev && !prev.includes('localhost') && !prev.includes('127.0.0.1')) return prev;
                try { window.localStorage.setItem('nagah_lab_target_lan_url', detected); } catch {}
                return detected;
              });
              setLabInstallMode('lan');
            }
          })
          .catch(() => {});
      } else {
        const data = await resp.json().catch(() => ({}));
        setLabSetupPinErr(data?.error || 'الرقم السري غير صحيح');
      }
    } catch {
      setLabSetupPinErr('تعذر الاتصال بالسيرفر للتحقق من الشفرة السرية، حاول مرة أخرى');
    } finally {
      setLabSetupBusy(false);
    }
  };

  const getEffectiveLabBaseUrl = (): string => {
    const origin = typeof window !== 'undefined' ? window.location.origin.replace(/\/+$/, '') : '';
    if (labInstallMode === 'cloud') return origin;
    const raw = labTargetLanBase.trim().replace(/\/+$/, '');
    if (!raw) return origin;
    const withProto = /^https?:\/\//i.test(raw) ? raw : `http://${raw}`;
    return withProto.replace(/\/lab$/i, '').replace(/\/+$/, '');
  };

  const handleDownloadLabStudentBat = () => {
    const baseUrl = getEffectiveLabBaseUrl();
    if (!/^https?:\/\/[a-zA-Z0-9._:-]+/i.test(baseUrl)) {
      setLabBatNotice('اكتب رابط السيرفر المحلي بشكل صحيح مثل: http://192.168.1.21:3000');
      return;
    }
    if (labInstallMode === 'lan' && labTargetLanBase.trim()) {
      try { window.localStorage.setItem('nagah_lab_target_lan_url', baseUrl); } catch {}
    }
    const kioskUrl = `${baseUrl}/lab`;
    const batContent = buildNagahLabStudentBat(kioskUrl, baseUrl);
    try {
      const blob = new Blob([batContent], { type: 'application/octet-stream' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'Nagah-Lab-Student.bat';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      setLabBatNotice(`تم تنزيل ملف التثبيت مربوطاً بـ: ${kioskUrl} — شغّله من التنزيلات مباشرة (ولا ترسله عبر واتساب حتى لا يحجبه).`);
    } catch {
      setLabBatNotice('تعذر إنشاء الملف من المتصفح، جرّب تثبيت PWA أو اختصار .url');
    }
  };

  const handleInstallLabPwa = async () => {
    if (deferredInstallPrompt) {
      try {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          setDeferredInstallPrompt(null);
          setIsStandaloneApp(true);
          setShowInstallHintModal(false);
        }
        return;
      } catch {}
    }
    setShowPwaGuideTip(true);
  };

  const handleDownloadLabUrlShortcut = () => {
    const baseUrl = getEffectiveLabBaseUrl();
    const labUrl = `${baseUrl}/lab`;
    const urlContent = `[InternetShortcut]\r\nURL=${labUrl}\r\nIconIndex=0\r\nIconFile=${baseUrl}/api/lab/icon.ico\r\n`;
    const blob = new Blob([urlContent], { type: 'application/internet-shortcut;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = 'Nagah-Lab.url';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(blobUrl);
    setLabBatNotice(`تم تنزيل اختصار سطح المكتب للرابط: ${labUrl}`);
  };

  const handleCopyLabDirectUrl = async () => {
    const labUrl = `${getEffectiveLabBaseUrl()}/lab`;
    try {
      await navigator.clipboard.writeText(labUrl);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = labUrl;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setLabUrlCopied(true);
    window.setTimeout(() => setLabUrlCopied(false), 2000);
  };

  const handleKioskAdminDeleteAllFiles = async () => {
    const pin = verifiedAdminPinRef.current;
    if (!pin) {
      setLabSetupUnlocked(false);
      return;
    }
    setLabAdminDeleting(true);
    setLabAdminNotice('');
    try {
      const resp = await fetch('/api/agent/push-file/kiosk-admin-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: pin, clearAll: true })
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && data?.success) {
        setSharedFilesHistory([]);
        setPushedFile(null);
        setViewerFile(null);
        await clearAllBooksFromStudentCache().catch(() => {});
        setLabAdminNotice('تم حذف جميع الملفات المرسلة نهائياً من قاعدة البيانات وكل أجهزة الطلاب ✅');
      } else {
        setLabAdminNotice(data?.error || 'تعذر حذف الملفات');
      }
    } catch {
      setLabAdminNotice('تعذر الاتصال بالسيرفر');
    } finally {
      setLabAdminDeleting(false);
    }
  };

  const renderLabSetupModal = () => {
    if (!showInstallHintModal) return null;
    return (
      <div
        className="fixed inset-0 z-[260] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
        onClick={() => setShowInstallHintModal(false)}
        dir="rtl"
      >
        <div
          className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 space-y-4 shadow-2xl text-right"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <LogoUpdateProgressRing size={40} strokeWidth={2.5}>
                <img src="/icon-192.png?v=3" alt="معمل النجاح" className="w-8 h-8 rounded-full shadow-xs" />
              </LogoUpdateProgressRing>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  {labSetupUnlocked ? 'تثبيت واختصار معمل النجاح' : 'إدارة وتثبيت معمل النجاح'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {labSetupUnlocked
                    ? 'اختر طريقة التثبيت — اختصار سطح المكتب وتثبيت دائم بشريط المهام'
                    : 'أدخل شفرة الإدارة السرية للمتابعة'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowInstallHintModal(false)}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!labSetupUnlocked ? (
            <div role="presentation" className="space-y-3 pt-1">
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  data-lpignore="true"
                  autoFocus
                  value={labSetupPin}
                  onChange={(e) => setLabSetupPin(normalizeSecretDigits(e.target.value))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleVerifyLabSetupPin();
                    }
                  }}
                  placeholder="••••"
                  className="w-full pr-9 pl-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-center font-black text-lg tracking-[0.4em] text-slate-900 dark:text-white [-webkit-text-security:disc] focus:outline-none focus:border-amber-500"
                />
              </div>
              {labSetupPinErr && (
                <p className="text-xs font-bold text-rose-600 dark:text-rose-400 text-center">{labSetupPinErr}</p>
              )}
              <button
                type="button"
                disabled={labSetupBusy}
                onClick={handleVerifyLabSetupPin}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm cursor-pointer disabled:opacity-60"
              >
                {labSetupBusy ? 'جاري التحقق...' : 'فتح خيارات التثبيت'}
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
              {/* Target Server Selector: Local LAN (0 quota) vs Cloud Cloud */}
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLabInstallMode('lan')}
                    className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-black cursor-pointer transition-colors ${
                      labInstallMode === 'lan'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    محلي LAN (0 كوتا)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLabInstallMode('cloud')}
                    className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-black cursor-pointer transition-colors ${
                      labInstallMode === 'cloud'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    سحابي Cloud
                  </button>
                </div>
                {labInstallMode === 'lan' && (
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-500">
                      رابط جهاز السيرفر المحلي بالمعمل (يظهر في إعدادات برنامج النجاح):
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={labTargetLanBase}
                      onChange={(e) => {
                        setLabTargetLanBase(e.target.value);
                        try { window.localStorage.setItem('nagah_lab_target_lan_url', e.target.value.trim()); } catch {}
                      }}
                      placeholder="http://192.168.1.21:3000"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[11px] font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowInstallHintModal(false);
                  setShowLabAppDownloadModal(true);
                }}
                className="w-full p-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 border border-indigo-300 dark:border-indigo-500/40 flex items-center gap-3 text-right cursor-pointer transition-colors"
              >
                <Download className="w-5 h-5 text-indigo-600 dark:text-indigo-300 shrink-0" />
                <div>
                  <div className="font-black text-indigo-950 dark:text-indigo-200">
                    تنزيل تطبيق الويندوز الرسمي (نجاح لاب .exe)
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400">
                    تنزيل مباشر لأحدث إصدار من GitHub Releases مع التحقق التلقائي SHA-256
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={handleDownloadLabStudentBat}
                className="w-full p-3 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-500/10 dark:hover:bg-sky-500/20 border border-sky-200 dark:border-sky-500/30 flex items-center gap-3 text-right cursor-pointer transition-colors"
              >
                <Monitor className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
                <div>
                  <div className="font-black text-sky-900 dark:text-sky-300">تنزيل وتثبيت المعمل للويندوز (.bat)</div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400">
                    يُنشأ مباشرة من المتصفح مربوطاً بـ {labInstallMode === 'lan' ? 'السيرفر المحلي LAN (0 كوتا)' : 'Cloud'} ويثبّت أيقونة النجاح
                  </div>
                </div>
              </button>

              {labBatNotice && (
                <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-800 dark:text-emerald-200 leading-relaxed">
                  {labBatNotice}
                </div>
              )}

              <button
                type="button"
                onClick={handleInstallLabPwa}
                className="w-full p-3 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 border border-amber-200 dark:border-amber-500/30 flex items-center gap-3 text-right cursor-pointer transition-colors"
              >
                <Download className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                <div>
                  <div className="font-black text-amber-900 dark:text-amber-300">
                    {isStandaloneApp ? 'تطبيق «معمل النجاح» مثبّت بالفعل' : 'تثبيت تطبيق «معمل النجاح» فقط (PWA)'}
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400">
                    يثبّت واجهة المعمل فقط بصلاحيات المعمل وحده — بدون باقي أقسام المنصة
                  </div>
                </div>
              </button>

              {showPwaGuideTip && (
                <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] leading-relaxed">
                  من المتصفح (Edge / Chrome): اضغط القائمة (⋯) ← <strong>التطبيقات (Apps)</strong> ← <strong>تثبيت معمل النجاح كتطبيق</strong>.
                </div>
              )}

              <button
                type="button"
                onClick={handleDownloadLabUrlShortcut}
                className="w-full p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-3 text-right cursor-pointer transition-colors"
              >
                <Link2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div>
                  <div className="font-black text-emerald-900 dark:text-emerald-300">تثبيت اختصار رابط على سطح المكتب (.url)</div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400">
                    ينزّل اختصاراً مباشراً للرابط المختار بأيقونة النجاح الدائرية
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={handleCopyLabDirectUrl}
                className="w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-black flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {labUrlCopied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                <span className="truncate">{labUrlCopied ? 'تم نسخ رابط المعمل!' : `نسخ الرابط: ${getEffectiveLabBaseUrl()}/lab`}</span>
              </button>

              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed text-center px-1">
                تنبيه: لا ترسل ملف .bat عبر واتساب لأن التطبيقات تحجبه برسالة «لا يمكن فتحه». افتح هذا الرابط على جهاز المعمل واضغط النقطة الصغيرة أسفل الشاشة.
              </p>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
                <button
                  type="button"
                  disabled={labAdminDeleting}
                  onClick={handleKioskAdminDeleteAllFiles}
                  className="w-full py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-600 font-black flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{labAdminDeleting ? 'جاري المسح...' : 'مسح كل الملفات المرسلة نهائياً (قاعدة البيانات والطلاب)'}</span>
                </button>
                {labAdminNotice && (
                  <p className="text-[11px] font-bold text-center text-emerald-700 dark:text-emerald-300">
                    {labAdminNotice}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // Kahoot & ClassPoint codes + Live Broadcasts (including NagahExam)
  const [kahootPin, setKahootPin] = useState('');
  const [classPointCode, setClassPointCode] = useState('');
  const [activeExternalActivity, setActiveExternalActivity] = useState<{
    id?: string;
    version?: number;
    updatedAt?: number;
    title?: string;
    platform?: string;
    url?: string;
    gamePin?: string;
    examId?: string;
    groupId?: string;
    groupName?: string;
    courseId?: string;
    courseName?: string;
    gradeKey?: string;
    gradeLabel?: string;
    targetGroupIds?: string[];
    mode?: 'live' | 'assignment' | 'makeup';
    targetStudentIds?: string[];
    expiresAt?: number;
    participants?: Array<{
      studentCode: string;
      studentName: string;
      score?: number;
      rank?: number;
      joinedAt?: string;
    }>;
    shuffleQuestions?: boolean;
    shuffleOptions?: boolean;
  } | null>(null);
  const [labAssignments, setLabAssignments] = useState<any[]>([]);
  const [wallRefreshSignal, setWallRefreshSignal] = useState<number>(0);
  const [resultScoreMap, setResultScoreMap] = useState<Record<string, string>>({});
  const [resultRankMap, setResultRankMap] = useState<Record<string, string>>({});
  const [savingResultMap, setSavingResultMap] = useState<Record<string, boolean>>({});
  const [joinedActivityMap, setJoinedActivityMap] = useState<Record<string, boolean>>({});
  const [activeLabExamId, setActiveLabExamId] = useState<string | null>(null);
  const [directPushNotice, setDirectPushNotice] = useState<string>('');

  // Master Lab Lock & Ceremony State
  const [isLabLocked, setIsLabLocked] = useState<boolean>(false);
  const [activeCeremony, setActiveCeremony] = useState<CeremonyBroadcastData | null>(null);
  const [dismissedCeremonyTimestamp, setDismissedCeremonyTimestamp] = useState<number | null>(null);
  const [activeWheel, setActiveWheel] = useState<any | null>(null);
  const [dismissedWheelId, setDismissedWheelId] = useState<string>('');

  // Real-time Lab State (Screen/PPT/PDF share, Files, Links, Nagah Book, Zero-Firestore Help/Hands)
  const wsConnRef = useRef<LabWsConnection | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [labHelpMessages, setLabHelpMessages] = useState<LabReplyMessage[]>([]);
  const [screenShareRequestedBy, setScreenShareRequestedBy] = useState<string | null>(null);
  const [trainerReplyToast, setTrainerReplyToast] = useState<string>('');
  const playedSoundKeysRef = useRef<Map<string, number>>(new Map());
  const lastSoundCueAtRef = useRef<number>(0);

  const playKioskSoundOnce = useCallback(
    (cueKey: string, kind: 'star' | 'chime' | 'cheer' = 'star', cooldownMs = 15000) => {
      const now = Date.now();
      const prevKeyAt = playedSoundKeysRef.current.get(cueKey) || 0;
      if (now - prevKeyAt < cooldownMs) return;
      // Global 2.5s anti-spam barrier so pulse + WS bursts never stack chimes
      if (kind !== 'cheer' && now - lastSoundCueAtRef.current < 2500) return;
      playedSoundKeysRef.current.set(cueKey, now);
      lastSoundCueAtRef.current = now;
      if (playedSoundKeysRef.current.size > 120) {
        const oldestKey = playedSoundKeysRef.current.keys().next().value;
        if (oldestKey) playedSoundKeysRef.current.delete(oldestKey);
      }
      try {
        if (kind === 'cheer') audioService.playCelebrationCheer();
        else if (kind === 'chime') audioService.playChime();
        else audioService.playStarSuccess();
      } catch {}
    },
    []
  );

  const [nagahHootState, setNagahHootState] = useState<any>(null);
  const [nagahHootTimer, setNagahHootTimer] = useState<number | null>(null);
  // Item 8: targeted quiz sent by the trainer to this student only
  const [targetedQuiz, setTargetedQuiz] = useState<TargetedQuizPayload | null>(null);
  const [isNagahHootOpen, setIsNagahHootOpen] = useState<boolean>(false);
  const [nagahHootDismissedRoomId, setNagahHootDismissedRoomId] = useState<string>('');
  const nagahHootDismissedRoomRef = useRef<string>('');
  const kickedNagahHootRoomRef = useRef<string>('');
  const lastNagahHootAppliedRef = useRef<{
    roomId: string;
    updatedAt: number;
    chimedRoomId: string;
    masteryRoundCount: number;
    questionEpoch: number;
    questionIndex: number;
  }>({
    roomId: '',
    updatedAt: 0,
    chimedRoomId: '',
    masteryRoundCount: 0,
    questionEpoch: 0,
    questionIndex: 0
  });
  const nhSyncMetaRef = useRef<{ stage: string; questionIndex: number; questionEpoch: number }>({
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
      const hasActiveRoom = Boolean(lastNagahHootAppliedRef.current.roomId);

      // Explicit host close: honor immediately unless strictly older than our active room state
      if (explicitHostClose) {
        if (hasActiveRoom && incomingClosedTs > 0 && incomingClosedTs < lastNagahHootAppliedRef.current.updatedAt) {
          return;
        }
        nhInactiveStreakRef.current = 0;
      } else if (hasActiveRoom) {
        // NEVER close an active NagahHoot room from a single cold/unhydrated Lambda response
        if (incomingClosedTs > 0 && incomingClosedTs < lastNagahHootAppliedRef.current.updatedAt) {
          return;
        }
        nhInactiveStreakRef.current += 1;
        // Tolerate brief transient cold starts while still closing reliably if host ended game
        if (nhInactiveStreakRef.current < 4) {
          return;
        }
        nhInactiveStreakRef.current = 0;
      } else {
        nhInactiveStreakRef.current = 0;
      }

      lastNagahHootAppliedRef.current = {
        roomId: '',
        updatedAt: Math.max(incomingClosedTs, lastNagahHootAppliedRef.current.updatedAt),
        chimedRoomId: '',
        masteryRoundCount: 0,
        questionEpoch: 0,
        questionIndex: 0
      };
      setNagahHootState(null);
      setNagahHootTimer(null);
      setIsNagahHootOpen(false);
      nagahHootDismissedRoomRef.current = '';
      setNagahHootDismissedRoomId('');
      return;
    }
    nhInactiveStreakRef.current = 0;

    const nextRoomId = String(nhData.roomId || '');
    const nextUpdatedAt = Number(nhData.updatedAt || 0);
    const nextMastery = Number(nhData.masteryRoundCount ?? 0);
    const nextEpoch = Number(nhData.questionEpoch ?? 0);
    const nextQIdx = Number(nhData.currentQuestionIndex ?? 0);

    const kickedList: string[] = Array.isArray(nhData.kickedPlayerIds)
      ? nhData.kickedPlayerIds.map((k: any) => String(k || '').toUpperCase())
      : [];
    const traineeSnap = currentTraineeRef.current;
    const upperActiveCode = String(
      traineeSnap?.code || traineeSnap?.studentCode || traineeSnap?.id || ''
    ).trim().toUpperCase();
    const upperTraineeId = String(traineeSnap?.id || '').trim().toUpperCase();
    if (
      kickedList.length > 0 &&
      ((upperActiveCode && kickedList.includes(upperActiveCode)) ||
        (upperTraineeId && kickedList.includes(upperTraineeId)))
    ) {
      kickedNagahHootRoomRef.current = nextRoomId;
      nagahHootDismissedRoomRef.current = nextRoomId;
      setNagahHootDismissedRoomId(nextRoomId);
      setNagahHootState(null);
      setNagahHootTimer(null);
      setIsNagahHootOpen(false);
      setTrainerReplyToast('تم إخراجك من مسابقة نجاح هوت بواسطة المدرب');
      setTimeout(() => setTrainerReplyToast(''), 6000);
      return;
    }
    if (nextRoomId && kickedNagahHootRoomRef.current === nextRoomId) {
      return;
    }

    if (
      nextRoomId &&
      nextRoomId === lastNagahHootAppliedRef.current.roomId
    ) {
      if (nextUpdatedAt > 0 && nextUpdatedAt < lastNagahHootAppliedRef.current.updatedAt) {
        return;
      }
      if (nextMastery < lastNagahHootAppliedRef.current.masteryRoundCount) return;
      if (
        nextMastery === lastNagahHootAppliedRef.current.masteryRoundCount &&
        nextEpoch < lastNagahHootAppliedRef.current.questionEpoch
      ) {
        return;
      }
      if (
        nextMastery === lastNagahHootAppliedRef.current.masteryRoundCount &&
        nextEpoch === lastNagahHootAppliedRef.current.questionEpoch &&
        nextQIdx < lastNagahHootAppliedRef.current.questionIndex
      ) {
        return;
      }
      // Never roll back stage (e.g. question -> lobby avatar picker) within the same room/round/question!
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
      const curRank = stageRank[String(nhSyncMetaRef.current.stage || 'lobby')] ?? 0;
      const incRank = stageRank[String(nhData.stage || 'lobby')] ?? 0;
      if (
        nextMastery === lastNagahHootAppliedRef.current.masteryRoundCount &&
        nextEpoch === lastNagahHootAppliedRef.current.questionEpoch &&
        nextQIdx === lastNagahHootAppliedRef.current.questionIndex &&
        incRank < curRank
      ) {
        return;
      }
    }

    if (kickedNagahHootRoomRef.current && kickedNagahHootRoomRef.current !== nextRoomId) {
      kickedNagahHootRoomRef.current = '';
    }

    lastNagahHootAppliedRef.current = {
      roomId: nextRoomId || lastNagahHootAppliedRef.current.roomId,
      updatedAt: Math.max(nextUpdatedAt, lastNagahHootAppliedRef.current.updatedAt),
      chimedRoomId: lastNagahHootAppliedRef.current.chimedRoomId,
      masteryRoundCount: Math.max(nextMastery, lastNagahHootAppliedRef.current.masteryRoundCount),
      questionEpoch:
        nextMastery > lastNagahHootAppliedRef.current.masteryRoundCount
          ? nextEpoch
          : Math.max(nextEpoch, lastNagahHootAppliedRef.current.questionEpoch),
      questionIndex: nextQIdx
    };
    nhSyncMetaRef.current = {
      stage: String(nhData.stage || 'lobby'),
      questionIndex: nextQIdx,
      questionEpoch: nextEpoch
    };
    setNagahHootState(nhData);
    if (typeof nhData.timerSeconds === 'number') {
      setNagahHootTimer(nhData.timerSeconds);
    }
    const autoOpenStages = ['lobby', 'get_ready', 'read_question', 'read_options', 'question', 'reveal_answer', 'leaderboard', 'podium'];
    if (autoOpenStages.includes(nhData.stage) && kickedNagahHootRoomRef.current !== nextRoomId) {
      if (nhData.stage === 'lobby' && nextRoomId && lastNagahHootAppliedRef.current.chimedRoomId !== nextRoomId) {
        lastNagahHootAppliedRef.current.chimedRoomId = nextRoomId;
        playKioskSoundOnce(`nagahhoot:${nextRoomId}`, 'star', 60000);
      }
      if (nagahHootDismissedRoomRef.current !== nextRoomId || nhData.stage === 'question' || nhData.stage === 'read_question') {
        setIsNagahHootOpen(true);
      }
    }
  }, [playKioskSoundOnce]);
  const [liveScreenState, setLiveScreenState] = useState<{
    isSharing: boolean;
    sourceType?: string | null;
    title?: string;
    trainerName?: string;
    slideIndex?: number;
    totalSlides?: number;
    allowStudentAnnotations?: boolean;
    studyMode?: boolean;
    updatedAt?: number;
  } | null>(null);
  const [liveScreenFrame, setLiveScreenFrame] = useState<string>('');
  const [liveScreenLaser, setLiveScreenLaser] = useState<{
    x: number;
    y: number;
    mode?: 'cursor' | 'laser' | 'spotlight';
    clicking?: boolean;
  } | null>(null);
  const [webrtcStream, setWebrtcStream] = useState<MediaStream | null>(null);
  const webrtcPcRef = useRef<RTCPeerConnection | null>(null);
  const webrtcVideoRef = useRef<HTMLVideoElement | null>(null);
  const [confusedActive, setConfusedActive] = useState(false);
  const [studentSpotlight, setStudentSpotlight] = useState<{
    active: boolean;
    studentCode: string;
    studentName: string;
    latestFrame: string;
  } | null>(null);
  const [whisperIncoming, setWhisperIncoming] = useState<{ active: boolean; trainerName: string } | null>(null);
  const [whisperAudioStream, setWhisperAudioStream] = useState<MediaStream | null>(null);
  const whisperPcRef = useRef<RTCPeerConnection | null>(null);
  const whisperAudioRef = useRef<HTMLAudioElement | null>(null);
  const [revisionArenaState, setRevisionArenaState] = useState<any>(null);
  const [revisionCheerBursts, setRevisionCheerBursts] = useState<
    Array<{ id: string; fromStudentName: string; emoji: string; giftPoints: number }>
  >([]);
  const [studentShareTool, setStudentShareTool] = useState<'none' | 'pen' | 'eraser' | 'laser' | 'sticker'>('none');
  const [studentInkColor, setStudentInkColor] = useState<string>('#f59e0b');
  const [studentActiveSticker, setStudentActiveSticker] = useState<string>('⭐');
  const [studentShareStickers, setStudentShareStickers] = useState<
    Array<{ id: string; emoji: string; x: number; y: number }>
  >([]);
  const [localStudentLaser, setLocalStudentLaser] = useState<{ x: number; y: number } | null>(null);
  const studentAnnoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const studentAnnoDrawingRef = useRef<boolean>(false);
  // Item 5: isolate student writings/drawings/stickers per slide (each slide keeps its own layer)
  const studentAnnoBySlideRef = useRef<Record<string, string>>({});
  const studentStickersBySlideRef = useRef<
    Record<string, Array<{ id: string; emoji: string; x: number; y: number }>>
  >({});
  const studentAnnoSlideKeyRef = useRef<string>('');

  // Enforce trainer lock: whenever trainer locks student drawing tools (default OFF), immediately turn off tools
  useEffect(() => {
    if (!liveScreenState?.allowStudentAnnotations && !liveScreenState?.studyMode) {
      setStudentShareTool('none');
      setLocalStudentLaser(null);
      studentAnnoDrawingRef.current = false;
    }
  }, [liveScreenState?.allowStudentAnnotations, liveScreenState?.studyMode]);

  // Item 5: swap the student annotation canvas & stickers when the shared slide changes
  useEffect(() => {
    const key = liveScreenState?.isSharing
      ? `${liveScreenState.sourceType || 'screen'}::${liveScreenState.slideIndex ?? 0}::${liveScreenState.title || ''}`
      : '';
    const prevKey = studentAnnoSlideKeyRef.current;
    if (prevKey === key) return;
    const canvas = studentAnnoCanvasRef.current;
    if (canvas && prevKey) {
      try {
        studentAnnoBySlideRef.current[prevKey] = canvas.toDataURL();
      } catch {}
    }
    studentAnnoSlideKeyRef.current = key;
    studentAnnoDrawingRef.current = false;
    setLocalStudentLaser(null);
    setStudentShareStickers(key ? studentStickersBySlideRef.current[key] || [] : []);
    const raf = window.requestAnimationFrame(() => {
      const c = studentAnnoCanvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, c.width, c.height);
      const saved = key ? studentAnnoBySlideRef.current[key] : '';
      if (saved) {
        const img = new Image();
        img.onload = () => {
          try {
            ctx.clearRect(0, 0, c.width, c.height);
            ctx.drawImage(img, 0, 0, c.width, c.height);
          } catch {}
        };
        img.src = saved;
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [liveScreenState?.isSharing, liveScreenState?.sourceType, liveScreenState?.slideIndex, liveScreenState?.title]);

  // Dual-channel (WS + HTTP fallback) sender for student actions in Final Revision Fortune Wheel Arena
  const sendRevisionStudentAction = useCallback((event: string, data: Record<string, any>) => {
    try {
      wsConnRef.current?.send(event, data);
    } catch {}
    fetch('/api/lab/revision/student', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event, data })
    })
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && json.state) {
          const st = json.state.phase || json.state.stage || 'idle';
          setRevisionArenaState(st === 'idle' ? null : { ...json.state, phase: st });
        }
      })
      .catch(() => {});
  }, []);

  const attachWebrtcVideoRef = useCallback(
    (el: HTMLVideoElement | null) => {
      webrtcVideoRef.current = el;
      if (el && webrtcStream && el.srcObject !== webrtcStream) {
        el.srcObject = webrtcStream;
        el.play().catch(() => {});
      }
    },
    [webrtcStream]
  );

  const [isShareFullscreen, setIsShareFullscreen] = useState<boolean>(false);
  const [isShareMinimized, setIsShareMinimized] = useState<boolean>(false);
  const [isBadgeCollapsed, setIsBadgeCollapsed] = useState<boolean>(false);
  const [shareFitMode, setShareFitMode] = useState<'fit_screen' | 'fit_width'>('fit_screen');
  const [shareZoom, setShareZoom] = useState<number>(100);

  useEffect(() => {
    if (webrtcVideoRef.current && webrtcStream) {
      if (webrtcVideoRef.current.srcObject !== webrtcStream) {
        webrtcVideoRef.current.srcObject = webrtcStream;
      }
      webrtcVideoRef.current.play().catch(() => {});
    }
  }, [webrtcStream, liveScreenState?.isSharing, isShareFullscreen]);

  useEffect(() => {
    if (whisperAudioRef.current && whisperAudioStream) {
      whisperAudioRef.current.srcObject = whisperAudioStream;
      whisperAudioRef.current.play().catch(() => {});
    }
  }, [whisperAudioStream]);

  const [pushedFile, setPushedFile] = useState<PushedFileItem | null>(null);
  const [sharedFilesHistory, setSharedFilesHistory] = useState<PushedFileItem[]>([]);
  const [viewerFile, setViewerFile] = useState<PushedFileItem | null>(null);
  const [viewerBlobUrl, setViewerBlobUrl] = useState<string | null>(null);
  const [labWorkspaceTab, setLabWorkspaceTab] = useState<StudentLabWorkspaceTab>('feed');
  const [labSidebarCollapsed, setLabSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('nagah_lab_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const toggleLabSidebarCollapsed = useCallback(() => {
    setLabSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('nagah_lab_sidebar_collapsed', next ? '1' : '0');
      } catch {}
      return next;
    });
  }, []);
  const [hubSummary, setHubSummary] = useState<{ books: number; exams: number; certificates: number; badges: number }>({
    books: 0,
    exams: 0,
    certificates: 0,
    badges: 0
  });
  const [showKioskNotifs, setShowKioskNotifs] = useState<boolean>(false);
  const [seenKioskNotifCount, setSeenKioskNotifCount] = useState<number>(0);
  const [kioskFolderStatus, setKioskFolderStatus] = useState<LocalFolderStatus>({
    supported: false,
    connected: false,
    folderName: '',
    needsPermission: false
  });
  useEffect(() => {
    getStudentLocalFolderStatus()
      .then((st) => setKioskFolderStatus(st))
      .catch(() => {});
  }, []);

  const [pushedUrl, setPushedUrl] = useState<PushedLinkItem | null>(null);
  const [sharedLinksHistory, setSharedLinksHistory] = useState<PushedLinkItem[]>([]);

  const [pointsAwardBanner, setPointsAwardBanner] = useState<{ points: number; reason?: string } | null>(null);
  const [studentRank, setStudentRank] = useState<{ rank: number; totalPeers: number; points: number; groupName?: string } | null>(null);
  const [balloonCelebration, setBalloonCelebration] = useState<{
    isActive: boolean;
    title?: string;
    subtitle?: string;
    pointsBadge?: string;
    durationMs?: number;
  }>({ isActive: false });
  const [wallToast, setWallToast] = useState<string>('');
  const [paymentReminderEnabled, setPaymentReminderEnabled] = useState<boolean>(false);
  const [pulsePaymentReminder, setPulsePaymentReminder] = useState<{ totalDue: number; unpaidMonthsLabel?: string } | null>(null);
  const [dismissedFeeReminder, setDismissedFeeReminder] = useState<boolean>(false);
  const [attendanceFeedback, setAttendanceFeedback] = useState<any>(null);
  const [lectureWindow, setLectureWindow] = useState<any>(null);
  const [nowTickMs, setNowTickMs] = useState<number>(() => Date.now());
  const [viewerFitMode, setViewerFitMode] = useState<'fit_width' | 'fit_screen'>('fit_width');
  const [viewerZoom, setViewerZoom] = useState<number>(100);
  const [viewerPage, setViewerPage] = useState<number>(1);
  const [browseControl, setBrowseControl] = useState<{
    mode: 'trainer' | 'student';
    currentPage: number;
    totalPages: number;
    scrollRatio: number;
    zoom: number;
    updatedAt?: number;
  }>({ mode: 'student', currentPage: 1, totalPages: 1, scrollRatio: 0, zoom: 100, updatedAt: 0 });
  const browseControlTsRef = useRef<number>(0);
  const applyBrowseControl = useCallback((incoming: any) => {
    if (!incoming || typeof incoming !== 'object') return;
    const incomingTs = Number(incoming.updatedAt || 0);
    // Ignore stale HTTP pulse snapshots older than a newer WS toggle
    if (incomingTs > 0 && incomingTs < browseControlTsRef.current) return;
    if (incomingTs === 0 && browseControlTsRef.current > 0) return;
    if (incomingTs > browseControlTsRef.current) {
      browseControlTsRef.current = incomingTs;
    }
    const normalizedMode: 'trainer' | 'student' = incoming.mode === 'trainer' ? 'trainer' : 'student';
    setBrowseControl({
      mode: normalizedMode,
      currentPage: Math.max(1, Number(incoming.currentPage) || 1),
      totalPages: Math.max(1, Number(incoming.totalPages) || 1),
      scrollRatio: Math.max(0, Math.min(1, Number(incoming.scrollRatio) || 0)),
      zoom: Math.max(50, Math.min(250, Number(incoming.zoom) || 100)),
      updatedAt: incomingTs || browseControlTsRef.current
    });
  }, []);
  const [isViewerFullscreen, setIsViewerFullscreen] = useState<boolean>(false);
  const [isViewerAnnotating, setIsViewerAnnotating] = useState<boolean>(false);
  const [gradeUpdatedNotice, setGradeUpdatedNotice] = useState<string>('');
  const viewerContainerRef = useRef<HTMLDivElement | null>(null);
  const viewerScrollAreaRef = useRef<HTMLDivElement | null>(null);
  const shareContainerRef = useRef<HTMLDivElement | null>(null);
  const lastAwardTimestampRef = useRef<number>(0);

  // Overtime protection & pre-ending warning state (zero-quota)
  const [sessionNotice, setSessionNotice] = useState<{
    action: 'ok' | 'overtime_exam' | 'warn_grace' | 'expire';
    remainingGraceSeconds?: number;
    overtimeSince?: number;
    preEndingSeconds?: number;
    message?: string;
    receivedAt: number;
  } | null>(null);
  const [examOverlayNoticeDismissed, setExamOverlayNoticeDismissed] = useState<boolean>(false);
  const [kioskNoticeDismissedStage, setKioskNoticeDismissedStage] = useState<string>('');
  const activeStudentCodeRef = useRef<string>('');
  const activeTraineeIdRef = useRef<string>('');
  const activeLabExamIdRef = useRef<string | null>(null);
  const examRestoredFromStorageRef = useRef<boolean>(false);
  const isNagahHootOpenRef = useRef<boolean>(false);
  const nagahHootActiveRef = useRef<boolean>(false);
  const activeQuestionRef = useRef<QuickQuestionState | null>(null);
  const lastSessionAudioKeyRef = useRef<string>('');
  const chimedNoticeStagesRef = useRef<Set<string>>(new Set());
  const [kioskConnectionStatus, setKioskConnectionStatus] = useState<'online' | 'reconnecting'>('online');
  const pulseInFlightRef = useRef<boolean>(false);
  const clientLoggedInAtRef = useRef<number>(
    typeof window !== 'undefined' ? Number(sessionStorage.getItem('nagah_lab_logged_in_at') || 0) || 0 : 0
  );
  const loginGenerationRef = useRef<number>(0);
  const inputFieldNonceRef = useRef<string>(Math.random().toString(36).slice(2, 8));
  const lastHandledActivityKeyRef = useRef<string>('');
  const ackedActivityRef = useRef<{ id: string; version: number }>({ id: '', version: 0 });
  const ackedQuestionIdRef = useRef<string>('');
  const ackedHootRoomIdRef = useRef<string>('');
  const pendingImmediateAckRef = useRef<boolean>(false);
  const hydrationRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fetchKioskPulseRef = useRef<(code?: string) => void>(() => {});

  const pendingAutoCodeRef = useRef<string>('');

  const clearKioskStudentStorage = useCallback(() => {
    try {
      localStorage.removeItem('nagah_student_portal_token');
      localStorage.removeItem('student_session_code');
      localStorage.removeItem('student_session_password');
      localStorage.removeItem('nagahhoot_player_nick_v1');
      localStorage.removeItem('nagahhoot_player_avatar_v1');
      localStorage.removeItem('nagahhoot_player_hat_v1');
      localStorage.removeItem('nagahhoot_player_frame_v1');
      sessionStorage.removeItem('nagah_student_portal_token');
      sessionStorage.removeItem('nagah_lab_logged_in_at');
    } catch {}
    if (!pendingAutoCodeRef.current) {
      setStudentCodeInput('');
    }
  }, []);

  // Never keep previous student credentials cached on a shared lab PC
  useEffect(() => {
    if (!currentTrainee && !pendingAutoCodeRef.current) {
      clearKioskStudentStorage();
    }
  }, [currentTrainee, clearKioskStudentStorage]);

  // Sync student avatar/name/code/stars/rank to Windows Lab Agent floating radial orb
  useEffect(() => {
    try {
      if (!currentTrainee) {
        window.parent?.postMessage({ source: 'nagah-kiosk', action: 'student_profile', studentCode: null, studentName: null, studentPhoto: null, stars: 0, rank: null }, '*');
        return;
      }
      const code = String(currentTrainee?.code || currentTrainee?.studentCode || currentTrainee?.id || '').trim();
      const name = String(currentTrainee?.fullName || currentTrainee?.name || code || 'متدرب').trim();
      const photo = getResolvedTraineePhoto(currentTrainee) || null;
      const stars = Number(currentTrainee?.points ?? currentTrainee?.totalPoints ?? currentTrainee?.stars ?? 0) || 0;
      const rank = currentTrainee?.rank ? Number(currentTrainee.rank) : null;
      window.parent?.postMessage({ source: 'nagah-kiosk', action: 'student_profile', studentCode: code, studentName: name, studentPhoto: photo, stars, rank }, '*');
    } catch {}
  }, [currentTrainee?.id, currentTrainee?.code, currentTrainee?.studentCode, currentTrainee?.name, currentTrainee?.fullName, currentTrainee?.photo, currentTrainee?.photoUrl, currentTrainee?.avatar, currentTrainee?.points, currentTrainee?.totalPoints, currentTrainee?.stars, currentTrainee?.rank]);

  // Listen to radial floating bubble laser toggle and agent auto-login from Windows Lab Agent
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const agDevId = sp.get('agentDeviceId')?.trim();
      if (agDevId) {
        localStorage.setItem('nagah_lab_device_id', agDevId);
      }
      const autoCode = sp.get('autoCode')?.trim();
      if (autoCode) {
        pendingAutoCodeRef.current = autoCode;
        setStudentCodeInput(autoCode);
        sp.delete('autoCode');
        const nextQs = sp.toString();
        const nextUrl = `${window.location.pathname}${nextQs ? `?${nextQs}` : ''}${window.location.hash || ''}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {}

    const onMsg = (event: MessageEvent) => {
      const msg = event?.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.source === 'nagah-desktop-bubble' && msg.action === 'laser_toggle') {
        const nextActive = Boolean(msg.active);
        setStudentShareTool(nextActive ? 'laser' : 'none');
        if (!nextActive) setLocalStudentLaser(null);
      } else if (msg.source === 'nagah-desktop-agent' && msg.action === 'device_identity' && msg.deviceId) {
        try {
          localStorage.setItem('nagah_lab_device_id', String(msg.deviceId).trim());
        } catch {}
      } else if (msg.source === 'nagah-desktop-agent' && msg.action === 'auto_login' && msg.code) {
        if (msg.deviceId) {
          try {
            localStorage.setItem('nagah_lab_device_id', String(msg.deviceId).trim());
          } catch {}
        }
        const code = String(msg.code).trim();
        if (code) {
          pendingAutoCodeRef.current = code;
          setStudentCodeInput(code);
        }
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  activeTraineeIdRef.current = String(currentTrainee?.id || '');
  activeLabExamIdRef.current = activeLabExamId;
  isNagahHootOpenRef.current = isNagahHootOpen;
  nagahHootActiveRef.current = Boolean(nagahHootState?.isActive);
  activeQuestionRef.current = activeQuestion;

  // Sync handRaised state bi-directionally with unified FloatingTeachingToolsOverlay orb
  useEffect(() => {
    try {
      window.dispatchEvent(new CustomEvent('nagah:student-hand-state', { detail: { raised: handRaised } }));
    } catch {}
  }, [handRaised]);

  useEffect(() => {
    const onOrbToggleHand = (evt: Event) => {
      const detail = (evt as CustomEvent)?.detail;
      if (!detail) return;
      detail.markHandled?.();
      const next = typeof detail.raised === 'boolean' ? detail.raised : !handRaised;
      setHandRaised(next);
      const sCode = String(currentTrainee?.code || currentTrainee?.studentCode || currentTrainee?.id || '').trim();
      const sName = String(currentTrainee?.fullName || currentTrainee?.name || sCode || '').trim();
      const sent = wsConnRef.current?.send('student:raise_hand', {
        studentCode: sCode,
        studentName: sName,
        raised: next
      });
      if (!sent && sCode) {
        fetch('/api/lab/raise-hand', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ studentCode: sCode, studentName: sName, raised: next })
        }).catch(() => {});
      }
    };
    window.addEventListener('nagah:student-toggle-hand', onOrbToggleHand);
    return () => window.removeEventListener('nagah:student-toggle-hand', onOrbToggleHand);
  }, [handRaised, currentTrainee]);

  const isClientInActiveAssessment = useCallback(() => {
    return Boolean(
      activeLabExamIdRef.current ||
        (isNagahHootOpenRef.current && nagahHootActiveRef.current) ||
        (activeQuestionRef.current && !activeQuestionRef.current.revealed)
    );
  }, []);

  const applyServerSessionNotice = useCallback((rawNotice: any) => {
    if (!rawNotice || typeof rawNotice !== 'object') {
      setSessionNotice(null);
      return;
    }
    const normalized = {
      action: rawNotice.action || 'ok',
      remainingGraceSeconds:
        typeof rawNotice.remainingGraceSeconds === 'number' ? rawNotice.remainingGraceSeconds : undefined,
      overtimeSince: typeof rawNotice.overtimeSince === 'number' ? rawNotice.overtimeSince : undefined,
      preEndingSeconds:
        typeof rawNotice.preEndingSeconds === 'number' ? rawNotice.preEndingSeconds : undefined,
      message: rawNotice.message ? String(rawNotice.message) : undefined,
      receivedAt: Date.now()
    };
    setSessionNotice(normalized);

    const stageKey =
      normalized.action === 'overtime_exam'
        ? 'overtime_exam'
        : normalized.action === 'warn_grace'
        ? 'warn_grace'
        : normalized.preEndingSeconds && normalized.preEndingSeconds <= 300
        ? 'pre_ending'
        : '';

    if (stageKey) {
      const studentStageKey = `${String(activeStudentCodeRef.current || 'kiosk').trim().toUpperCase()}:${stageKey}`;
      if (lastSessionAudioKeyRef.current !== stageKey) {
        lastSessionAudioKeyRef.current = stageKey;
        setExamOverlayNoticeDismissed(false);
        setKioskNoticeDismissedStage('');
      }
      if (!chimedNoticeStagesRef.current.has(studentStageKey)) {
        chimedNoticeStagesRef.current.add(studentStageKey);
        playKioskSoundOnce(`session_notice:${studentStageKey}`, 'chime', 3600000);
      }
    }
  }, [playKioskSoundOnce]);

  // Restore locally cached course books on student device so they remain readable even offline
  useEffect(() => {
    let active = true;
    loadAllBooksFromStudentCache().then((cached) => {
      if (!active || !cached.length) return;
      setSharedFilesHistory((prev) => {
        const merged = [...prev];
        cached.forEach((item) => {
          const key = item.id || item.fileName;
          if (!merged.some((f) => (f.id || f.fileName) === key)) {
            merged.push(item);
          }
        });
        return merged.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)).slice(0, 15);
      });
    });
    return () => { active = false; };
  }, []);

  // Follow trainer browse control live when trainer locks browsing
  useEffect(() => {
    if (browseControl.mode === 'trainer') {
      if (browseControl.currentPage) setViewerPage(browseControl.currentPage);
      if (browseControl.zoom) setViewerZoom(Math.max(50, Math.min(250, browseControl.zoom)));
      if (viewerScrollAreaRef.current && typeof browseControl.scrollRatio === 'number') {
        const el = viewerScrollAreaRef.current;
        const target = Math.max(0, el.scrollHeight - el.clientHeight) * browseControl.scrollRatio;
        el.scrollTo({ top: target, behavior: 'smooth' });
      }
    }
  }, [browseControl]);

  // ArrowLeft / ArrowRight page flipping when viewer is open & free student browse mode is enabled
  useEffect(() => {
    if (!viewerFile || browseControl.mode === 'trainer') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        setViewerPage((p) => p + 1);
      } else if (e.key === 'ArrowRight') {
        setViewerPage((p) => Math.max(1, p - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewerFile, browseControl.mode]);

  const activeStudentCode = currentTrainee?.code || currentTrainee?.studentCode || currentTrainee?.id || '';
  activeStudentCodeRef.current = String(activeStudentCode || '');
  const studentDisplayName = currentTrainee?.fullName || currentTrainee?.name || 'متدرب';
  const studentEnglishName = useMemo(() => {
    const explicit = String(
      currentTrainee?.englishTraineeName ||
      currentTrainee?.englishName ||
      currentTrainee?.nameEn ||
      currentTrainee?.fullNameEn ||
      ''
    ).trim();
    if (explicit && !/[\u0600-\u06FF]/.test(explicit)) return explicit;
    const raw = String(currentTrainee?.fullName || currentTrainee?.name || '').trim();
    if (!raw) return 'Student';
    const transliterated = transliterateArabicToEnglish(raw).trim();
    return transliterated || raw;
  }, [currentTrainee]);

  // Restore active exam if the student refreshed mid-exam
  useEffect(() => {
    if (!activeStudentCode) return;
    try {
      const savedExamId = sessionStorage.getItem(`nagah_kiosk_active_exam_${String(activeStudentCode).toUpperCase()}`);
      if (savedExamId && !activeLabExamId) {
        examRestoredFromStorageRef.current = true;
        setActiveLabExamId(savedExamId);
      }
    } catch {}
  }, [activeStudentCode]);

  // Convert base64 PDF to Blob URL when viewerFile opens (Chrome/Edge block data:application/pdf iframes)
  useEffect(() => {
    if (!viewerFile) {
      setViewerBlobUrl(null);
      return;
    }
    if (viewerFile.fileUrl) {
      setViewerBlobUrl(null);
      return;
    }
    if (viewerFile.fileBase64 && !isImageFile(viewerFile) && !isPowerPointFile(viewerFile)) {
      const objUrl = base64DataUrlToObjectUrl(viewerFile.fileBase64, viewerFile.fileType || 'application/pdf');
      setViewerBlobUrl(objUrl);
      return () => {
        if (objUrl) URL.revokeObjectURL(objUrl);
      };
    }
    setViewerBlobUrl(null);
  }, [viewerFile]);

  // Smooth local 1-second tick for session countdown in the sticky top bar and grace timers (0 network calls)
  useEffect(() => {
    const needsTick =
      Boolean(currentTrainee) ||
      Boolean(sessionNotice?.action === 'warn_grace' && (sessionNotice?.remainingGraceSeconds || 0) > 0) ||
      Boolean(sessionNotice?.preEndingSeconds && sessionNotice.preEndingSeconds > 0);
    if (!needsTick) return;
    setNowTickMs(Date.now());
    const id = setInterval(() => setNowTickMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [currentTrainee, sessionNotice?.action, sessionNotice?.receivedAt, sessionNotice?.remainingGraceSeconds, sessionNotice?.preEndingSeconds]);

  const openLabExam = useCallback((examId: string) => {
    if (!examId) return;
    examRestoredFromStorageRef.current = false;
    activeLabExamIdRef.current = examId;
    lastOpenedExamAtRef.current = Date.now();
    setActiveLabExamId(examId);
    try {
      if (activeStudentCode) {
        sessionStorage.setItem(`nagah_kiosk_active_exam_${String(activeStudentCode).toUpperCase()}`, examId);
      }
    } catch {}
  }, [activeStudentCode]);

  const closeLabExam = useCallback(() => {
    examRestoredFromStorageRef.current = false;
    activeLabExamIdRef.current = null;
    setActiveLabExamId(null);
    try {
      if (activeStudentCode) {
        sessionStorage.removeItem(`nagah_kiosk_active_exam_${String(activeStudentCode).toUpperCase()}`);
      }
    } catch {}
  }, [activeStudentCode]);

  const copyNameWithNotice = useCallback((textToCopy: string, notice: string) => {
    const value = String(textToCopy || '').trim();
    const copyFallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, value.length);
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {}
    };
    try {
      const desktopBridge = (window as any).nagahDesktop;
      if (desktopBridge && typeof desktopBridge.copyText === 'function') {
        desktopBridge.copyText(value).catch(() => copyFallback());
      } else if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(value).catch(() => copyFallback());
      } else {
        copyFallback();
      }
    } catch {
      copyFallback();
    }
    setCopiedNotice(notice);
    setTimeout(() => setCopiedNotice(''), 4000);
  }, []);

  const dismissedFileKeysRef = useRef<Set<string>>(new Set());
  const lastAutoOpenedFileKeyRef = useRef<string>('');
  const lastAutoOpenedExamKeyRef = useRef<string>('');
  const handledForceCloseKeysRef = useRef<Set<string>>(new Set());
  const lastOpenedExamAtRef = useRef<number>(0);

  const applyExamForceClose = useCallback((meta: any) => {
    if (!meta || typeof meta !== 'object') return;
    const canceledExamId = String(meta.canceledExamId || '').trim();
    const canceledAt = Number(meta.canceledAt || 0);
    const replacedByExamId = meta.replacedByExamId ? String(meta.replacedByExamId).trim() : '';
    if (!canceledExamId || !canceledAt) return;
    const key = `${canceledExamId}:${canceledAt}`;
    if (handledForceCloseKeysRef.current.has(key)) return;
    handledForceCloseKeysRef.current.add(key);

    const curExamId = String(activeLabExamIdRef.current || '');
    const openedAt = lastOpenedExamAtRef.current || clientLoggedInAtRef.current || 0;
    if (openedAt > canceledAt + 1000 && curExamId !== canceledExamId) return;

    const shouldCloseActive =
      Boolean(curExamId) &&
      (canceledExamId === '__ALL__' || curExamId === canceledExamId);

    if (shouldCloseActive) {
      closeLabExam();
      lastHandledActivityKeyRef.current = '';
      ackedActivityRef.current = { id: '', version: 0 };
      lastAutoOpenedExamKeyRef.current = '';
      setDirectPushNotice(
        replacedByExamId
          ? '🔄 تم إغلاق الاختبار السابق بواسطة المدرب — جارٍ فتح الاختبار الجديد...'
          : '🛑 تم إلغاء الاختبار الحالي وإغلاقه بواسطة المدرب'
      );
      window.setTimeout(() => setDirectPushNotice(''), 6000);
    }

    if (!replacedByExamId) {
      setActiveExternalActivity((prev: any) => {
        if (!prev) return null;
        if (canceledExamId === '__ALL__' || String(prev.examId || prev.id || '') === canceledExamId) {
          return null;
        }
        return prev;
      });
    }
  }, [closeLabExam]);

  const applyExternalActivityPayload = useCallback((act: any): { matched: boolean; actId: string; actVersion: number } => {
    // Physical Lab PCs only receive Lab/Local or All broadcasts (not online/home-only exams)
    const chNorm = String(act?.deliveryChannel || '').toLowerCase();
    if (act && (chNorm === 'remote_online' || chNorm === 'online' || chNorm === 'home')) {
      return { matched: false, actId: '', actVersion: 0 };
    }
    const myScope = buildClientStudentScope(currentTraineeRef.current, activeStudentCodeRef.current || undefined, {
      isLabLan: true,
      networkScope: 'lab_lan',
      portalSource: 'lab_kiosk'
    });
    const matchesMe = Boolean(
      act &&
      (act.gamePin || act.examId || act.title) &&
      doesBroadcastTargetMatchStudent(act, myScope)
    );
    if (!matchesMe) return { matched: false, actId: '', actVersion: 0 };

    extNullStreakRef.current = 0;
    const actId = String(act.id || act.examId || act.gamePin || '');
    const actVersion = Number(act.version || act.updatedAt || 0);
    const dedupeKey = `${actId}:${actVersion}`;
    if (dedupeKey !== lastHandledActivityKeyRef.current) {
      lastHandledActivityKeyRef.current = dedupeKey;
    }
    if (act.examSnapshot?.exam?.id) {
      saveOfflineExamBundle(act.examSnapshot.exam, act.examSnapshot.questions || []).catch(() => {});
    }
    setActiveExternalActivity(act);
    const plat = String(act.platform || '').toLowerCase();
    if (act.gamePin) {
      if (plat.includes('classpoint')) setClassPointCode(act.gamePin);
      else setKahootPin(act.gamePin);
    }

    if (
      act.replacesExamId &&
      activeLabExamIdRef.current &&
      String(activeLabExamIdRef.current) === String(act.replacesExamId) &&
      String(act.replacesExamId) !== String(act.examId || '')
    ) {
      closeLabExam();
    }

    if (
      act.examId &&
      lastAutoOpenedExamKeyRef.current !== dedupeKey &&
      currentTraineeRef.current &&
      !isNagahHootOpenRef.current &&
      activeLabExamIdRef.current !== String(act.examId)
    ) {
      lastAutoOpenedExamKeyRef.current = dedupeKey;
      playKioskSoundOnce(`exam:${dedupeKey}`, 'star', 60000);
      setDirectPushNotice(`📝 بدأ الآن اختبار المعمل: ${act.title || 'اختبار تفاعلي'}`);
      window.setTimeout(() => setDirectPushNotice(''), 6000);
      openLabExam(String(act.examId));
    }

    return { matched: true, actId, actVersion };
  }, [closeLabExam, openLabExam, playKioskSoundOnce]);

  const getFileDedupKey = (file?: PushedFileItem | null) =>
    String(file?.fileName || '').trim().toLowerCase();

  const recordSharedFile = useCallback((file: PushedFileItem | null) => {
    if (!file || !file.fileName) {
      setPushedFile(file);
      return;
    }
    const normName = getFileDedupKey(file);
    const dismissKey = file.id ? `id:${file.id}` : normName ? `name:${normName}` : '';
    if (dismissKey && dismissedFileKeysRef.current.has(dismissKey)) {
      return;
    }
    setPushedFile(file);
    saveBookToStudentCache(file).catch(() => {});
    // Also mirror silently to the student's connected Structured Local Folder (Course / Group / StudentCode / الكتب_والملخصات)
    const activeTr = currentTraineeRef.current;
    if (activeTr && (file.fileBase64 || file.fileUrl)) {
      saveFileToStudentStructuredFolder({
        context: {
          courseName: activeTr.courseName || 'الدورة_التدريبية',
          groupName: activeTr.groupName || 'المجموعة',
          studentCode: String(activeTr.code || activeTr.studentCode || activeTr.id || 'STUDENT'),
          studentName: activeTr.fullName || ''
        },
        category: 'books',
        fileName: file.fileName,
        base64Data: file.fileBase64,
        fileUrl: file.fileUrl,
        promptPermissionIfNeeded: false,
        fallbackBrowserDownload: false
      }).catch(() => {});
    }
    setSharedFilesHistory((prev) => {
      const next = prev.filter((f) => {
        if (file.id && f.id === file.id) return false;
        if (normName && getFileDedupKey(f) === normName) return false;
        return true;
      });
      return [file, ...next].slice(0, 15);
    });
  }, []);

  const handleRemoteFileDeleted = useCallback((fileId?: string, fileName?: string) => {
    if (!fileId && !fileName) return;
    const normName = String(fileName || '').trim().toLowerCase();
    if (fileId) {
      dismissedFileKeysRef.current.add(`id:${fileId}`);
    } else if (normName) {
      dismissedFileKeysRef.current.add(`name:${normName}`);
    }
    removeBookFromStudentCache(fileId, fileName).catch(() => {});
    const matches = (f?: PushedFileItem | null) =>
      Boolean(
        f &&
          ((fileId && f.id === fileId) ||
            (normName && String(f.fileName || '').trim().toLowerCase() === normName))
      );
    setSharedFilesHistory((prev) => prev.filter((f) => !matches(f)));
    setPushedFile((prev) => (matches(prev) ? null : prev));
    setViewerFile((prev) => (matches(prev) ? null : prev));
  }, []);

  const triggerPointsBalloons = useCallback((points: number, reason?: string) => {
    if (points <= 0) return;
    const starsAdded = Math.max(1, Math.round(points / 5));
    setBalloonCelebration({
      isActive: true,
      pointsBadge: `+${points} نقطة ⭐`,
      title: 'أحسنت يا بطل النجاح! 👏',
      subtitle: `${reason || 'تفاعل وتميز في الحصة'} (${'⭐'.repeat(Math.min(5, starsAdded))})`,
      durationMs: 4200
    });
    playKioskSoundOnce(`points:${points}:${Math.floor(Date.now() / 3000)}`, 'cheer', 2500);
  }, [playKioskSoundOnce]);

  const recordSharedLink = useCallback((link: PushedLinkItem | null) => {
    setPushedUrl(link);
    if (!link || !link.url) return;
    setSharedLinksHistory((prev) => {
      if (prev.some((l) => l.url === link.url && l.timestamp === link.timestamp)) return prev;
      return [link, ...prev].slice(0, 12);
    });
  }, []);

  const fetchKioskPulse = useCallback(async (studentCodeForSync?: string) => {
    if (pulseInFlightRef.current) return;
    pulseInFlightRef.current = true;
    const pulseGen = loginGenerationRef.current;
    try {
      const devId = typeof window !== 'undefined' ? localStorage.getItem('nagah_lab_device_id') || '' : '';
      const activeStudentObj = currentTraineeRef.current || currentTrainee;
      const codeKey = studentCodeForSync || activeStudentObj?.code || activeStudentObj?.studentCode || activeStudentObj?.id || '';
      const pulseScope = buildClientStudentScope(activeStudentObj, codeKey ? String(codeKey) : undefined, {
        isLabLan: true,
        networkScope: 'lab_lan',
        portalSource: 'lab_kiosk'
      });
      const qs = new URLSearchParams();
      qs.set('portalSource', 'lab_kiosk');
      if (devId) qs.set('deviceId', devId);
      if (codeKey) qs.set('studentCode', String(codeKey));
      if (pulseScope?.groupId) qs.set('groupId', pulseScope.groupId);
      if (pulseScope?.courseId) qs.set('courseId', pulseScope.courseId);
      if (pulseScope?.gradeKey) qs.set('gradeLevel', pulseScope.gradeKey);
      qs.set('inExam', activeLabExamIdRef.current ? '1' : '0');
      if (activeLabExamIdRef.current) qs.set('examId', activeLabExamIdRef.current);
      if (clientLoggedInAtRef.current > 0) qs.set('loggedInAt', String(clientLoggedInAtRef.current));
      if (ackedActivityRef.current.id) {
        qs.set('ackActivityId', ackedActivityRef.current.id);
        qs.set('ackVersion', String(ackedActivityRef.current.version || 0));
      }
      if (ackedQuestionIdRef.current) qs.set('ackQuestionId', ackedQuestionIdRef.current);
      if (ackedHootRoomIdRef.current) qs.set('ackHootRoomId', ackedHootRoomIdRef.current);
      const queryStr = qs.toString() ? `?${qs.toString()}` : '';

      const res = await fetch(`/api/kiosk/pulse${queryStr}`);
      if (!res.ok) {
        if (res.status === 403) {
          const errJson = await res.json().catch(() => null);
          if (errJson?.firewallBlocked) {
            setLoginError(errJson.error || 'الدخول السحابي مقيد حالياً على المصرح لهم فقط.');
          }
        }
        setKioskConnectionStatus('reconnecting');
        return;
      }
      const json = await res.json();
      if (!json || !json.success) {
        setKioskConnectionStatus('reconnecting');
        return;
      }
      setKioskConnectionStatus('online');
      if (json.dailyQuota && typeof json.dailyQuota === 'object') {
        setDailyQuota(json.dailyQuota);
      }
      if ('paymentReminder' in json) {
        setPulsePaymentReminder(json.paymentReminder && json.paymentReminder.totalDue > 0 ? json.paymentReminder : null);
      }

      let needsFollowUpAck = false;

      if (json.labStatus && typeof json.labStatus.isOpen === 'boolean') {
        setIsLabLocked(!json.labStatus.isOpen);
      }

      const hydrationPendingNow = Boolean(json.hydrationPending);
      if (!hydrationPendingNow && 'quickQuestion' in json) {
        if (json.quickQuestion) {
          setActiveQuestion(json.quickQuestion);
          if (codeKey && json.quickQuestion.answers && json.quickQuestion.answers[codeKey]) {
            setSubmittedAnswer(json.quickQuestion.answers[codeKey].answer);
          }
          const qId = String(json.quickQuestion.id || '');
          if (qId && ackedQuestionIdRef.current !== qId) {
            ackedQuestionIdRef.current = qId;
            needsFollowUpAck = true;
          }
        } else {
          setActiveQuestion(null);
          setSubmittedAnswer(null);
          ackedQuestionIdRef.current = '';
        }
      }

      if (json.activeCeremony && !json.activeCeremony.isCleared && Array.isArray(json.activeCeremony.top3) && json.activeCeremony.top3.length > 0) {
        const keyTs = Number(json.activeCeremony.timestamp || 0) + Number(json.activeCeremony.step || 0);
        if (!dismissedCeremonyTimestamp || keyTs !== dismissedCeremonyTimestamp) {
          setActiveCeremony(json.activeCeremony);
        }
      } else {
        setActiveCeremony(null);
      }

      if ('activeWheel' in json) {
        const w = json.activeWheel;
        if (w && w.id && w.phase !== 'closed' && Array.isArray(w.items) && w.items.length > 0) {
          if (w.id !== dismissedWheelId || w.phase === 'spinning' || w.phase === 'winner') {
            setActiveWheel(w);
          }
        } else {
          setActiveWheel(null);
        }
      }

      if ('sessionNotice' in json) {
        applyServerSessionNotice(json.sessionNotice);
      }

      if (json.sessionExpired) {
        // Ignore stale pulse responses started before the current login completed
        if (pulseGen !== loginGenerationRef.current) {
          return;
        }
        // NEVER shut down or wipe the exam while a student is actively solving an assessment
        if (isClientInActiveAssessment()) {
          applyServerSessionNotice({
            action: 'overtime_exam',
            message: 'انتهى وقت حصتك الأصلي، لكن المعمل سيظل مفتوحاً لك لحين إنهاء وتسليم اختبارك بأمان.'
          });
        } else {
          clientLoggedInAtRef.current = 0;
          lastHandledActivityKeyRef.current = '';
          ackedActivityRef.current = { id: '', version: 0 };
          ackedQuestionIdRef.current = '';
          ackedHootRoomIdRef.current = '';
          clearKioskStudentStorage();
          setCurrentTrainee(null);
          setActiveQuestion(null);
          setSubmittedAnswer(null);
          setAttendanceFeedback(null);
          setCheckInTime('');
          setSessionNotice(null);
          return;
        }
      }

      const hydrationPending = Boolean(json.hydrationPending);
      if (!hydrationPending && json.externalActivityCancel) {
        applyExamForceClose(json.externalActivityCancel);
      }
      const rawPulseExt = json.externalActivity;
      const extMatchesMe = Boolean(
        rawPulseExt &&
        (rawPulseExt.gamePin || rawPulseExt.examId || rawPulseExt.title) &&
        doesBroadcastTargetMatchStudent(rawPulseExt, pulseScope)
      );
      if (!hydrationPending && 'externalActivity' in json) {
        if (extMatchesMe) {
          const { actId, actVersion } = applyExternalActivityPayload(rawPulseExt);
          if (
            actId &&
            (ackedActivityRef.current.id !== actId || ackedActivityRef.current.version < actVersion)
          ) {
            ackedActivityRef.current = { id: actId, version: actVersion };
            needsFollowUpAck = true;
          }
        } else {
          // Require 2 consecutive non-pending null/non-matching responses so transient cold Lambdas never flap broadcasts
          extNullStreakRef.current += 1;
          if (extNullStreakRef.current >= 2 || !lastHandledActivityKeyRef.current) {
            setActiveExternalActivity(null);
            lastHandledActivityKeyRef.current = '';
            ackedActivityRef.current = { id: '', version: 0 };
          }
        }
      }

      if (json.pushedFile) {
        recordSharedFile(json.pushedFile);
        const pfKey = `${json.pushedFile.id || ''}:${json.pushedFile.timestamp || ''}:${json.pushedFile.fileName || ''}`;
        if (
          json.pushedFile.openImmediately !== false &&
          !isPowerPointFile(json.pushedFile) &&
          (json.pushedFile.fileBase64 || json.pushedFile.fileUrl) &&
          pfKey &&
          pfKey !== lastAutoOpenedFileKeyRef.current &&
          !activeLabExamIdRef.current &&
          !isNagahHootOpenRef.current
        ) {
          lastAutoOpenedFileKeyRef.current = pfKey;
          setViewerFitMode('fit_width');
          setViewerZoom(100);
          setViewerFile(json.pushedFile);
          playKioskSoundOnce(`file:${pfKey}`, 'star', 60000);
        }
      } else {
        setPushedFile(null);
      }
      if (Array.isArray(json.pushedFilesList)) {
        const effectiveList = [...json.pushedFilesList];
        if (json.pushedFile && json.pushedFile.id && !effectiveList.some((sf: any) => String(sf?.id || '') === String(json.pushedFile.id))) {
          effectiveList.unshift(json.pushedFile);
        }
        const serverIds = new Set(effectiveList.map((sf: any) => String(sf?.id || '')).filter(Boolean));
        const serverNames = new Set(
          effectiveList.map((sf: any) => String(sf?.fileName || '').trim().toLowerCase()).filter(Boolean)
        );
        if (effectiveList.length === 0 && !json.pushedFile) {
          setSharedFilesHistory([]);
          setPushedFile(null);
          setViewerFile(null);
          clearAllBooksFromStudentCache().catch(() => {});
        } else if (effectiveList.length > 0) {
          setSharedFilesHistory((prev) => {
            const removed = prev.filter((f) => {
              const idMatch = f.id && serverIds.has(String(f.id));
              const nameMatch = f.fileName && serverNames.has(String(f.fileName).trim().toLowerCase());
              return !idMatch && !nameMatch;
            });
            removed.forEach((rf) => removeBookFromStudentCache(rf.id, rf.fileName).catch(() => {}));
            return removed.length > 0 ? prev.filter((f) => !removed.includes(f)) : prev;
          });
          setViewerFile((prev) => {
            if (!prev) return null;
            // Never close an open booklet just because pushedFile briefly returned null during a poll
            const ok =
              (prev.id && serverIds.has(String(prev.id))) ||
              (prev.fileName && serverNames.has(String(prev.fileName).trim().toLowerCase())) ||
              Boolean(prev.cachedLocally);
            return ok ? prev : null;
          });
        }
      }
      if (json.browseControl) {
        applyBrowseControl(json.browseControl);
      }
      if (json.activeUrl) recordSharedLink(json.activeUrl);
      else setPushedUrl(null);
      if (json.screenState) {
        const incomingTs = Number(json.screenState.updatedAt || 0);
        const wsFrameFresh = Date.now() - lastWsScreenFrameAtRef.current < 1500;
        if (!json.screenState.isSharing) {
          // Always honor an explicit server stop immediately (even if student PC system clock is ahead of server!)
          // Only skip if a brand-new live WS frame just started streaming within the last 1.5s
          if (!wsFrameFresh) {
            if (incomingTs > 0) screenStateTsRef.current = incomingTs;
            lastScreenStoppedTsRef.current = Date.now();
            setLiveScreenState({ ...json.screenState, isSharing: false });
            setLiveScreenFrame('');
            setLiveScreenLaser(null);
            if (webrtcPcRef.current) {
              try { webrtcPcRef.current.close(); } catch { /* ignore */ }
              webrtcPcRef.current = null;
            }
            setWebrtcStream(null);
          }
        } else {
          // Never allow a stale pre-stop HTTP snapshot to re-open right after an explicit stop (client-elapsed cooldown only)
          const recentlyStopped =
            lastScreenStoppedTsRef.current > 0 && Date.now() - lastScreenStoppedTsRef.current < 2200;
          if (!recentlyStopped) {
            if (incomingTs > screenStateTsRef.current || screenStateTsRef.current === 0) {
              screenStateTsRef.current = Math.max(screenStateTsRef.current, incomingTs);
              lastScreenStoppedTsRef.current = 0;
              setLiveScreenState(json.screenState);
            } else {
              setLiveScreenState((prev) => (prev?.isSharing ? prev : json.screenState));
            }
            if (json.latestFrame && (!liveScreenFrame || !wsFrameFresh)) {
              setLiveScreenFrame(json.latestFrame);
            }
          }
        }
      }
      if (!hydrationPending && 'nagahhootState' in json) {
        applyNagahHootState(json.nagahhootState);
        const roomId = json.nagahhootState?.isActive ? String(json.nagahhootState?.roomId || '') : '';
        if (roomId && ackedHootRoomIdRef.current !== roomId) {
          ackedHootRoomIdRef.current = roomId;
          needsFollowUpAck = true;
        } else if (!roomId && json.nagahhootState?.closedByHost) {
          ackedHootRoomIdRef.current = '';
        }
      }
      if (!hydrationPending && 'revisionState' in json && json.revisionState) {
        const revPhase = json.revisionState.phase || json.revisionState.stage || 'idle';
        if (revPhase === 'idle') {
          setRevisionArenaState(null);
          if (json?.screenState?.isSharing) {
            setIsShareMinimized(false);
          }
        } else {
          setRevisionArenaState({ ...json.revisionState, phase: revPhase });
        }
      }

      if (json.studentPoints && typeof json.studentPoints === 'object') {
        setCurrentTrainee((prev: any) => {
          if (!prev) return prev;
          const nextPts = Number(json.studentPoints.totalPoints ?? json.studentPoints.points ?? prev.totalPoints ?? prev.points ?? 0);
          const nextStars = Number(json.studentPoints.starsCount ?? prev.starsCount ?? 0);
          if (
            Number(prev.totalPoints ?? prev.points ?? 0) === nextPts &&
            Number(prev.starsCount ?? 0) === nextStars
          ) {
            return prev;
          }
          return { ...prev, points: nextPts, totalPoints: nextPts, starsCount: nextStars };
        });
      }

      if (json.studentRank && typeof json.studentRank === 'object') {
        setStudentRank(json.studentRank);
      }

      if (json.lastPointsAwarded && Number(json.lastPointsAwarded.timestamp || 0) > lastAwardTimestampRef.current) {
        const award = json.lastPointsAwarded;
        const activeT = currentTrainee || (() => {
          try {
            const raw = sessionStorage.getItem('nagah_kiosk_trainee') || localStorage.getItem('nagah_kiosk_trainee');
            return raw ? JSON.parse(raw) : null;
          } catch {
            return null;
          }
        })();
        const myId = String(activeT?.id || '');
        const myCodeUpper = String(activeT?.code || activeT?.studentCode || '').trim().toUpperCase();
        const awardIds: string[] = Array.isArray(award.traineeIds) ? award.traineeIds.map(String) : [];
        const awardCodes: string[] = Array.isArray(award.studentCodes) ? award.studentCodes.map((c: string) => String(c).toUpperCase()) : [];
        const matched = Boolean((myId && awardIds.includes(myId)) || (myCodeUpper && awardCodes.includes(myCodeUpper)));
        if (matched) {
          lastAwardTimestampRef.current = Number(award.timestamp || Date.now());
          const pts = Number(award.points || 0);
          if (pts !== 0) {
            setPointsAwardBanner({ points: pts, reason: award.reason || 'تميز وتفاعل في الحصة' });
            if (pts > 0) {
              triggerPointsBalloons(pts, award.reason || 'تميز وتفاعل في الحصة');
              playKioskSoundOnce(`star-award:${award.timestamp}`, 'star', 30000);
            }
            if (!json.studentPoints) {
              setCurrentTrainee((prev: any) => {
                if (!prev) return prev;
                const curPts = Number(prev.totalPoints ?? prev.points ?? 0);
                const nextPts = Math.max(0, curPts + pts);
                return { ...prev, points: nextPts, totalPoints: nextPts, starsCount: Math.max(0, Math.floor(nextPts / 10)) };
              });
            }
            setTimeout(() => setPointsAwardBanner(null), 5000);
          }
        }
      }

      if (Array.isArray(json.assignments)) {
        setLabAssignments(json.assignments);
      }

      if (typeof json.handRaised === 'boolean') {
        setHandRaised(json.handRaised);
      }
      if (json.screenShareRequestedBy) {
        setScreenShareRequestedBy(String(json.screenShareRequestedBy));
      }
      if (Array.isArray(json.labMessages) && json.labMessages.length > 0) {
        setLabHelpMessages((prev) => {
          const prevIds = new Set(prev.map((m) => m.id));
          const newestTrainer = [...json.labMessages]
            .reverse()
            .find((m: any) => m?.fromRole === 'trainer' && m?.id && !prevIds.has(m.id));
          if (newestTrainer && prev.length > 0) {
            setTrainerReplyToast(`💬 رد المدرب: ${newestTrainer.text}`);
            setTimeout(() => setTrainerReplyToast(''), 6000);
            playKioskSoundOnce(`msg:${newestTrainer.id}`, 'star', 60000);
          }
          const byId = new Map<string, LabReplyMessage>();
          [...prev, ...json.labMessages].forEach((m: any) => {
            if (m?.id) byId.set(m.id, m);
          });
          return Array.from(byId.values()).sort((a, b) => a.createdAt - b.createdAt).slice(-30);
        });
      }

      if (needsFollowUpAck && codeKey && !pendingImmediateAckRef.current) {
        pendingImmediateAckRef.current = true;
        window.setTimeout(() => {
          pendingImmediateAckRef.current = false;
          fetchKioskPulseRef.current(String(codeKey));
        }, 150);
      } else if (hydrationPendingNow && !hydrationRetryTimerRef.current) {
        hydrationRetryTimerRef.current = setTimeout(() => {
          hydrationRetryTimerRef.current = null;
          if (typeof document !== 'undefined' && document.hidden) return;
          fetchKioskPulseRef.current(codeKey ? String(codeKey) : undefined);
        }, 1500);
      } else if (!hydrationPendingNow && hydrationRetryTimerRef.current) {
        clearTimeout(hydrationRetryTimerRef.current);
        hydrationRetryTimerRef.current = null;
      }
    } catch {
      setKioskConnectionStatus('reconnecting');
    } finally {
      pulseInFlightRef.current = false;
    }
  }, [currentTrainee?.studentCode, currentTrainee?.code, currentTrainee?.id, dismissedCeremonyTimestamp, recordSharedFile, recordSharedLink, applyServerSessionNotice, isClientInActiveAssessment, applyNagahHootState, applyExamForceClose, applyExternalActivityPayload, playKioskSoundOnce]);

  fetchKioskPulseRef.current = fetchKioskPulse;

  const fetchLabAssignments = useCallback(async () => {
    try {
      const scope = buildClientStudentScope(currentTraineeRef.current, activeStudentCodeRef.current || undefined);
      const qs = new URLSearchParams();
      if (scope?.studentCode) qs.set('studentCode', scope.studentCode);
      if (scope?.groupId) qs.set('groupId', scope.groupId);
      if (scope?.courseId) qs.set('courseId', scope.courseId);
      if (scope?.gradeKey) qs.set('gradeLevel', scope.gradeKey);
      const res = await fetch(`/api/lab/assignments${qs.toString() ? `?${qs.toString()}` : ''}`);
      const json = await res.json();
      if (json?.success && Array.isArray(json.assignments)) {
        setLabAssignments(json.assignments.filter((a: any) => doesBroadcastTargetMatchStudent(a, scope)));
      }
    } catch {
      // silent
    }
  }, []);

  const handleJoinExternalActivity = useCallback(async (activity: any) => {
    const code = String(activeStudentCode || currentTrainee?.code || currentTrainee?.studentCode || '').trim();
    const name = String(studentDisplayName || currentTrainee?.fullName || currentTrainee?.name || code || 'متدرب').trim();
    if (!code || !activity) return;
    const key = String(activity.id || activity.gamePin || 'active');
    setJoinedActivityMap((prev) => ({ ...prev, [key]: true }));
    try {
      const res = await fetch('/api/lab/active-activity/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentCode: code, studentName: name, activityId: activity.id })
      });
      const json = await res.json();
      if (json?.activity && activeExternalActivity?.id === json.activity.id) {
        setActiveExternalActivity(json.activity);
      }
      fetchLabAssignments();
      setWallRefreshSignal((v) => v + 1);
    } catch {
      // silent
    }
  }, [activeStudentCode, currentTrainee, studentDisplayName, activeExternalActivity?.id, fetchLabAssignments]);

  const handleReportActivityResult = useCallback(async (activity: any) => {
    const key = String(activity?.id || activity?.gamePin || 'active');
    const code = String(activeStudentCode || currentTrainee?.code || currentTrainee?.studentCode || '').trim();
    const name = String(studentDisplayName || currentTrainee?.fullName || currentTrainee?.name || code || 'متدرب').trim();
    const scoreVal = (resultScoreMap[key] || '').trim();
    const rankVal = (resultRankMap[key] || '').trim();
    if (!code || (!scoreVal && !rankVal)) {
      setWallToast('أدخل نقاطك أو مركزك أولاً ثم اضغط حفظ');
      setTimeout(() => setWallToast(''), 3000);
      return;
    }
    setSavingResultMap((prev) => ({ ...prev, [key]: true }));
    try {
      const res = await fetch('/api/lab/active-activity/report-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentCode: code,
          studentName: name,
          score: scoreVal === '' ? undefined : Number(scoreVal),
          rank: rankVal === '' ? undefined : Number(rankVal),
          activityId: activity?.id
        })
      });
      const json = await res.json();
      if (json?.success) {
        if (json.activity && activeExternalActivity?.id === json.activity.id) {
          setActiveExternalActivity(json.activity);
        }
        setJoinedActivityMap((prev) => ({ ...prev, [key]: true }));
        setWallToast('تم تسجيل نتيجتك وتحديث منشور النجاح بوك بنجاح');
        setTimeout(() => setWallToast(''), 3500);
        fetchLabAssignments();
        setWallRefreshSignal((v) => v + 1);
      } else {
        setWallToast(json?.error || 'تعذر حفظ النتيجة حالياً');
        setTimeout(() => setWallToast(''), 3500);
      }
    } catch {
      setWallToast('حدث خطأ أثناء الاتصال بالسيرفر');
      setTimeout(() => setWallToast(''), 3500);
    } finally {
      setSavingResultMap((prev) => ({ ...prev, [key]: false }));
    }
  }, [activeStudentCode, currentTrainee, studentDisplayName, resultScoreMap, resultRankMap, activeExternalActivity?.id, fetchLabAssignments]);

  // Real-time WebSocket connection (0ms sync for Screen, PowerPoint, PDF, Questions, Points)
  useEffect(() => {
    const conn = connectLabWebSocket({
      role: 'student',
      studentCode: activeStudentCode || undefined,
      studentName: currentTrainee?.fullName || currentTrainee?.name || undefined,
      portalSource: 'lab_kiosk',
      onStatusChange: setWsConnected,
      onEvent: (event, data) => {
        if (event === 'lab:init') {
          if (data?.screenState) {
            const incomingTs = Number(data.screenState.updatedAt || Date.now());
            if (incomingTs >= screenStateTsRef.current) {
              screenStateTsRef.current = incomingTs;
              setLiveScreenState(data.screenState);
            }
          }
          if (data?.latestFrame) {
            lastWsScreenFrameAtRef.current = Date.now();
            setLiveScreenFrame(data.latestFrame);
          }
          if (data?.pushedFile) recordSharedFile(data.pushedFile);
          if (data?.activeUrl) recordSharedLink(data.activeUrl);
          if (data?.quickQuestion) setActiveQuestion(data.quickQuestion);
          if (data?.externalActivityCancel) {
            applyExamForceClose(data.externalActivityCancel);
          }
          if (data?.externalActivity) {
            const { matched } = applyExternalActivityPayload(data.externalActivity);
            if (!matched) setActiveExternalActivity(null);
          } else if ('externalActivity' in (data || {})) {
            setActiveExternalActivity(null);
          }
          if (data?.activeCeremony?.top3?.length) setActiveCeremony(data.activeCeremony);
          if (data?.activeWheel && data.activeWheel.id && data.activeWheel.phase !== 'closed' && Array.isArray(data.activeWheel.items) && data.activeWheel.items.length > 0) {
            setActiveWheel(data.activeWheel);
          }
          if (data?.nagahhootState) {
            applyNagahHootState(data.nagahhootState);
          }
          if (data?.browseControl) {
            applyBrowseControl(data.browseControl);
          }
          if (typeof data?.handRaised === 'boolean') {
            setHandRaised(data.handRaised);
          }
          if (Array.isArray(data?.labMessages) && data.labMessages.length > 0) {
            setLabHelpMessages((prev) => {
              const byId = new Map<string, LabReplyMessage>();
              [...prev, ...data.labMessages].forEach((m: any) => {
                if (m?.id) byId.set(m.id, m);
              });
              return Array.from(byId.values()).sort((a, b) => a.createdAt - b.createdAt).slice(-30);
            });
          }
          if (data?.screenShareRequestedBy) {
            setScreenShareRequestedBy(String(data.screenShareRequestedBy));
          }
          if (data?.revisionState) {
            const st = data.revisionState.phase || data.revisionState.stage || 'idle';
            setRevisionArenaState(st === 'idle' ? null : { ...data.revisionState, phase: st });
          }
          if (typeof data?.confusedActive === 'boolean') {
            setConfusedActive(data.confusedActive);
          }
          if (data?.studentSpotlight) {
            setStudentSpotlight(data.studentSpotlight.active ? data.studentSpotlight : null);
          }
          if (data?.webrtcTrainerPeerId && data?.screenState?.isSharing) {
            conn.send('webrtc:request_stream', { toPeerId: String(data.webrtcTrainerPeerId) });
          }
          if (typeof data?.labStatus?.isOpen === 'boolean') setIsLabLocked(!data.labStatus.isOpen);
        } else if (event === 'lab:hand_status' && data) {
          setHandRaised(Boolean(data.raised));
          if (data.acked && data.reply) {
            setTrainerReplyToast(`💬 رد المدرب: ${data.reply}`);
            setTimeout(() => setTrainerReplyToast(''), 5000);
            playKioskSoundOnce(`hand_ack:${data.reply}`, 'star', 30000);
          }
        } else if (event === 'lab:message_sent' && data?.id) {
          setLabHelpMessages((prev) => [...prev.filter((m) => m.id !== data.id), data].slice(-30));
        } else if (event === 'lab:trainer_reply' && data?.id) {
          setLabHelpMessages((prev) => [...prev.filter((m) => m.id !== data.id), data].slice(-30));
          setTrainerReplyToast(`💬 رد المدرب: ${data.text}`);
          setTimeout(() => setTrainerReplyToast(''), 6000);
          playKioskSoundOnce(`msg:${data.id}`, 'star', 60000);
        } else if (event === 'lab:request_screen_share') {
          setScreenShareRequestedBy(String(data?.trainerName || 'المدرب'));
          playKioskSoundOnce('screen_share_req', 'star', 15000);
        } else if (event === 'lab:browse_control' && data) {
          applyBrowseControl(data);
        } else if (event === 'nagahhoot:state') {
          applyNagahHootState(data);
        } else if (event === 'nagahhoot:closed') {
          const closedTs = Number(data?.ts || Date.now());
          nhInactiveStreakRef.current = 0;
          lastNagahHootAppliedRef.current = {
            roomId: '',
            updatedAt: Math.max(closedTs, lastNagahHootAppliedRef.current.updatedAt),
            chimedRoomId: '',
            masteryRoundCount: 0,
            questionEpoch: 0,
            questionIndex: 0
          };
          ackedHootRoomIdRef.current = '';
          setNagahHootState(null);
          setNagahHootTimer(null);
          setIsNagahHootOpen(false);
          nagahHootDismissedRoomRef.current = '';
          setNagahHootDismissedRoomId('');
          setTrainerReplyToast('تم إنهاء المسابقة والعودة للشاشة الرئيسية');
          setTimeout(() => setTrainerReplyToast(''), 4000);
        } else if (event === 'nagahhoot:kicked') {
          const rId = String(data?.roomId || lastNagahHootAppliedRef.current.roomId || '');
          kickedNagahHootRoomRef.current = rId;
          nagahHootDismissedRoomRef.current = rId;
          setNagahHootDismissedRoomId(rId);
          setNagahHootState(null);
          setNagahHootTimer(null);
          setIsNagahHootOpen(false);
          setTrainerReplyToast('تم إخراجك من مسابقة نجاح هوت بواسطة المدرب');
          setTimeout(() => setTrainerReplyToast(''), 6000);
        } else if (event === 'nagahhoot:tick' && typeof data?.timerSeconds === 'number') {
          if (data.stage && data.stage !== nhSyncMetaRef.current.stage) return;
          if (typeof data.questionIndex === 'number' && data.questionIndex !== nhSyncMetaRef.current.questionIndex) return;
          if (typeof data.questionEpoch === 'number' && data.questionEpoch !== nhSyncMetaRef.current.questionEpoch) return;
          setNagahHootTimer(data.timerSeconds);
        } else if (event === 'nagahhoot:targeted_quiz' && data) {
          setTargetedQuiz(data as TargetedQuizPayload);
          setTrainerReplyToast(`📝 وصل اختبار مخصص من المدرب: ${data?.title || 'اختبار نجاح هوت'}`);
          setTimeout(() => setTrainerReplyToast(''), 6000);
          playKioskSoundOnce(`targeted_quiz:${data?.id || Date.now()}`, 'star', 30000);
        } else if (event === 'lab:screen_state') {
          const incomingTs = Number(data?.updatedAt || Date.now());
          if (!data?.isSharing || incomingTs >= screenStateTsRef.current) {
            screenStateTsRef.current = Math.max(screenStateTsRef.current, incomingTs);
            setLiveScreenState(data);
            if (!data?.isSharing) {
              lastScreenStoppedTsRef.current = Date.now();
              setLiveScreenFrame('');
              setLiveScreenLaser(null);
              if (webrtcPcRef.current) {
                try { webrtcPcRef.current.close(); } catch { /* ignore */ }
                webrtcPcRef.current = null;
              }
              setWebrtcStream(null);
            } else {
              lastScreenStoppedTsRef.current = 0;
            }
          }
        } else if (event === 'lab:screen_frame' && data?.frame) {
          const now = Date.now();
          if (lastScreenStoppedTsRef.current > 0 && now - lastScreenStoppedTsRef.current < 2500) {
            return;
          }
          lastWsScreenFrameAtRef.current = now;
          if (data.restoreFromWheel) {
            setIsShareMinimized(false);
          }
          setLiveScreenFrame(data.frame);
          setLiveScreenState((prev) =>
            prev?.isSharing
              ? prev
              : {
                  ...(prev || {}),
                  isSharing: true,
                  sourceType: prev?.sourceType || 'screen',
                  title: prev?.title || 'شاشة المدرب المباشرة',
                  updatedAt: now
                }
          );
        } else if (event === 'lab:screen_laser') {
          const p = data?.pos;
          if (p && typeof p.x === 'number' && typeof p.y === 'number') {
            setLiveScreenLaser({
              x: p.x,
              y: p.y,
              mode: p.mode || 'laser',
              clicking: Boolean(p.clicking)
            });
          } else {
            setLiveScreenLaser(null);
          }
        } else if (event === 'webrtc:screen_available') {
          if (data?.active && data?.trainerPeerId) {
            conn.send('webrtc:request_stream', { toPeerId: String(data.trainerPeerId) });
          } else {
            if (webrtcPcRef.current) {
              try { webrtcPcRef.current.close(); } catch { /* ignore */ }
              webrtcPcRef.current = null;
            }
            setWebrtcStream(null);
          }
        } else if (event === 'webrtc:offer' && data?.fromPeerId && data?.sdp) {
          const trainerPeerId = String(data.fromPeerId);
          try {
            if (webrtcPcRef.current) {
              try { webrtcPcRef.current.close(); } catch { /* ignore */ }
            }
            const pc = new RTCPeerConnection({
              iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
            });
            webrtcPcRef.current = pc;
            pc.ontrack = (ev) => {
              const stream = ev.streams?.[0];
              if (stream) {
                setWebrtcStream(stream);
                setLiveScreenState((prev) => ({
                  ...(prev || {}),
                  isSharing: true,
                  sourceType: prev?.sourceType || 'screen',
                  title: prev?.title || 'شاشة المدرب المباشرة (فيديو حي)',
                  updatedAt: Date.now()
                }));
              }
            };
            pc.onicecandidate = (ev) => {
              if (ev.candidate) {
                conn.send('webrtc:ice', { toPeerId: trainerPeerId, candidate: ev.candidate });
              }
            };
            pc.setRemoteDescription(new RTCSessionDescription(data.sdp))
              .then(() => pc.createAnswer())
              .then((ans) => pc.setLocalDescription(ans).then(() => ans))
              .then((ans) => {
                conn.send('webrtc:answer', { toPeerId: trainerPeerId, sdp: ans });
              })
              .catch(() => {});
          } catch {
            // Fallback to JPEG frames seamlessly
          }
        } else if (event === 'webrtc:ice' && data?.candidate && webrtcPcRef.current) {
          webrtcPcRef.current.addIceCandidate(new RTCIceCandidate(data.candidate)).catch(() => {});
        } else if (event === 'lab:confusion_ack' && typeof data?.active === 'boolean') {
          setConfusedActive(data.active);
        } else if (event === 'lab:student_spotlight_state' && data) {
          if (data.active && data.studentCode) {
            setStudentSpotlight({
              active: true,
              studentCode: String(data.studentCode),
              studentName: String(data.studentName || data.studentCode),
              latestFrame: String(data.latestFrame || '')
            });
          } else {
            setStudentSpotlight(null);
          }
        } else if (event === 'lab:student_spotlight_frame' && data?.frame) {
          setStudentSpotlight((prev) => ({
            active: true,
            studentCode: String(data.studentCode || prev?.studentCode || ''),
            studentName: String(data.studentName || prev?.studentName || 'طالب'),
            latestFrame: String(data.frame)
          }));
        } else if (event === 'whisper:incoming' && data) {
          if (data.active) {
            setWhisperIncoming({ active: true, trainerName: String(data.trainerName || 'المدرب') });
          } else {
            setWhisperIncoming(null);
            setWhisperAudioStream(null);
            if (whisperPcRef.current) {
              try { whisperPcRef.current.close(); } catch { /* ignore */ }
              whisperPcRef.current = null;
            }
          }
        } else if (event === 'whisper:offer' && data?.fromPeerId && data?.sdp) {
          const trainerPeerId = String(data.fromPeerId);
          try {
            if (whisperPcRef.current) {
              try { whisperPcRef.current.close(); } catch { /* ignore */ }
            }
            const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
            whisperPcRef.current = pc;
            pc.ontrack = (ev) => {
              const stream = ev.streams?.[0];
              if (stream) {
                setWhisperAudioStream(stream);
                setWhisperIncoming((prev) => prev || { active: true, trainerName: 'المدرب' });
              }
            };
            pc.onicecandidate = (ev) => {
              if (ev.candidate) {
                conn.send('whisper:ice', { toPeerId: trainerPeerId, candidate: ev.candidate });
              }
            };
            pc.setRemoteDescription(new RTCSessionDescription(data.sdp))
              .then(() => pc.createAnswer())
              .then((ans) => pc.setLocalDescription(ans).then(() => ans))
              .then((ans) => {
                conn.send('whisper:answer', { toPeerId: trainerPeerId, sdp: ans });
              })
              .catch(() => {});
          } catch {
            // ignore
          }
        } else if (event === 'whisper:ice' && data?.candidate && whisperPcRef.current) {
          whisperPcRef.current.addIceCandidate(new RTCIceCandidate(data.candidate)).catch(() => {});
        } else if (event === 'revision:state') {
          const st = data?.phase || data?.stage || 'idle';
          if (!data || st === 'idle') {
            setRevisionArenaState(null);
            setIsShareMinimized(false);
          } else {
            setRevisionArenaState({ ...data, phase: st });
          }
        } else if (event === 'revision:tick' && data) {
          setRevisionArenaState((prev: any) =>
            prev
              ? {
                  ...prev,
                  ...(typeof data.rescueCountdownSec === 'number' ? { rescueCountdownSec: data.rescueCountdownSec } : {}),
                  ...(typeof data.questionCountdownSec === 'number' ? { questionCountdownSec: data.questionCountdownSec } : {}),
                  ...(typeof data.rescueAnswerCountdownSec === 'number' ? { rescueAnswerCountdownSec: data.rescueAnswerCountdownSec } : {})
                }
              : prev
          );
        } else if (event === 'revision:cheer_burst' && data) {
          const burst = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            fromStudentName: String(data.fromStudentName || 'بطل'),
            emoji: String(data.emoji || '👏'),
            giftPoints: Number(data.giftPoints) || 0
          };
          setRevisionCheerBursts((prev) => [burst, ...prev].slice(0, 6));
          window.setTimeout(() => {
            setRevisionCheerBursts((prev) => prev.filter((x) => x.id !== burst.id));
          }, 4200);
        } else if (event === 'revision:read_now' && data?.text) {
          speakRevisionQuestion(String(data.text), data.lang === 'ar' ? 'ar' : 'en').catch(() => {});
        } else if (event === 'lab:question') {
          if (!data) {
            setActiveQuestion(null);
            setSubmittedAnswer(null);
          } else {
            setActiveQuestion(data);
            if (activeStudentCode && data.answers?.[activeStudentCode]?.answer) {
              setSubmittedAnswer(data.answers[activeStudentCode].answer);
            }
          }
        } else if (event === 'lab:ceremony') {
          if (data && !data.isCleared && Array.isArray(data.top3) && data.top3.length > 0) {
            setActiveCeremony(data);
          } else {
            setActiveCeremony(null);
          }
        } else if (event === 'lab:wheel') {
          if (data && data.id && data.phase !== 'closed' && Array.isArray(data.items) && data.items.length > 0) {
            if (data.phase === 'spinning' || data.phase === 'open') {
              setDismissedWheelId('');
            }
            setActiveWheel(data);
          } else {
            setActiveWheel(null);
            setIsShareMinimized(false);
          }
        } else if (event === 'lab:session_notice' && Array.isArray(data?.notices)) {
          const myUpper = String(activeStudentCodeRef.current || '').trim().toUpperCase();
          const myId = String(activeTraineeIdRef.current || '').trim();
          const mine = data.notices.find(
            (n: any) =>
              (myUpper && n?.studentCode && String(n.studentCode).trim().toUpperCase() === myUpper) ||
              (myId && n?.traineeId && String(n.traineeId) === myId)
          );
          if (mine) {
            applyServerSessionNotice(mine);
          }
        } else if (event === 'lab:hourly_reset') {
          const isManual = Boolean(data?.manualReset);
          const isGroupSwitch = Boolean(data?.groupSwitch);
          // NEVER kick students out automatically on hourly boundaries — only when the trainer explicitly clicks إنهاء / تفريغ المعمل!
          if (!isManual && !isGroupSwitch) {
            return;
          }
          if (isGroupSwitch && data?.keepGroupId) {
            const myGroupId = String(currentTraineeRef.current?.groupId || '').trim();
            if (myGroupId && myGroupId === String(data.keepGroupId).trim()) {
              return;
            }
          }
          try {
            if (activeStudentCodeRef.current) {
              sessionStorage.removeItem(
                `nagah_kiosk_active_exam_${String(activeStudentCodeRef.current).toUpperCase()}`
              );
            }
          } catch {}
          clearKioskStudentStorage();
          setActiveLabExamId(null);
          setActiveCeremony(null);
          setActiveQuestion(null);
          setSubmittedAnswer(null);
          setCurrentTrainee(null);
          setAttendanceFeedback(null);
          setCheckInTime('');
          setDirectPushNotice('');
          setSessionNotice(null);
        } else if (event === 'lab:exam_grade_updated' && data) {
          const updCode = String(data.traineeCode || '').trim().toUpperCase();
          const updId = String(data.traineeId || '').trim().toUpperCase();
          const myUpper = String(activeStudentCode || '').trim().toUpperCase();
          const myIdUpper = String(currentTrainee?.id || '').trim().toUpperCase();
          const myAltCode = String(currentTrainee?.studentCode || '').trim().toUpperCase();
          const isForMe =
            (updCode && (updCode === myUpper || updCode === myAltCode || updCode === myIdUpper)) ||
            (updId && (updId === myIdUpper || updId === myUpper || updId === myAltCode));
          if (isForMe) {
            playKioskSoundOnce(`grade:${data.score}:${data.totalMarks}`, 'star', 30000);
            const bonusText = Number(data.bonusMarks) > 0 ? ` (بها +${data.bonusMarks} بونص ✨)` : '';
            setGradeUpdatedNotice(`✨ راجع المدرب ورقة إجابتك وحدّث درجتك إلى ${data.score}/${data.totalMarks} (${data.percentage}%)${bonusText}`);
            window.setTimeout(() => setGradeUpdatedNotice(''), 10000);
          }
        } else if (event === 'lab:file_push') {
          if (!data) {
            setPushedFile(null);
            setViewerFile(null);
          } else {
            recordSharedFile(data);
            if (data?.openImmediately && !isPowerPointFile(data) && (data?.fileBase64 || data?.fileUrl)) {
              setViewerFitMode('fit_width');
              setViewerZoom(100);
              setViewerFile(data);
            }
          }
        } else if (event === 'lab:file_deleted') {
          handleRemoteFileDeleted(data?.id, data?.fileName);
        } else if (event === 'lab:files_cleared') {
          setSharedFilesHistory([]);
          setPushedFile(null);
          setViewerFile(null);
          clearAllBooksFromStudentCache().catch(() => {});
        } else if (event === 'lab:broadcast_reset') {
          screenStateTsRef.current = Number(data?.ts || Date.now());
          lastScreenStoppedTsRef.current = Date.now();
          setLiveScreenState({ isSharing: false, sourceType: null, title: '', trainerName: '', updatedAt: screenStateTsRef.current });
          setLiveScreenFrame('');
          setLiveScreenLaser(null);
          setPushedFile(null);
          setViewerFile(null);
          setPushedUrl(null);
          setActiveQuestion(null);
          setSubmittedAnswer(null);
          setActiveWheel(null);
          setActiveCeremony(null);
          setRevisionArenaState(null);
          setNagahHootState(null);
          setNagahHootTimer(null);
          setIsNagahHootOpen(false);
          ackedHootRoomIdRef.current = '';
          lastNagahHootAppliedRef.current = {
            roomId: '',
            updatedAt: Math.max(Number(data?.ts || Date.now()), lastNagahHootAppliedRef.current.updatedAt),
            chimedRoomId: '',
            masteryRoundCount: 0,
            questionEpoch: 0,
            questionIndex: 0
          };
          if (data?.preserveActiveExam === false) {
            closeLabExam();
            setActiveExternalActivity(null);
            lastHandledActivityKeyRef.current = '';
            ackedActivityRef.current = { id: '', version: 0 };
            lastAutoOpenedExamKeyRef.current = '';
          } else if (!data?.preserveActiveExam && !activeLabExamIdRef.current) {
            setActiveExternalActivity(null);
            lastHandledActivityKeyRef.current = '';
          }
          if (data?.clearPushedFileHistory) {
            setSharedFilesHistory([]);
          }
          try { window.dispatchEvent(new CustomEvent('nagah:broadcast_reset', { detail: data })); } catch {}
        } else if (event === 'lab:recap_updated') {
          try { window.dispatchEvent(new CustomEvent('nagah:recap_updated', { detail: data })); } catch {}
        } else if (event === 'lab:session_ended_celebration') {
          const pts = Number(currentTrainee?.totalPoints ?? currentTrainee?.points ?? 0);
          const stars = Math.max(1, Math.floor(pts / 10));
          setBalloonCelebration({
            isActive: true,
            pointsBadge: `⭐ رصيدك الآن ${pts} نقطة (${stars} نجمة)`,
            title: '👏 أحسنتم يا أبطال النجاح! انتهت الحصة بتفوق 🎉',
            subtitle: data?.message || 'شكراً لتفاعلك الرائع اليوم — ننتظرك الحصة القادمة بمزيد من النجوم!',
            durationMs: 6500
          });
          playKioskSoundOnce('session_ended_celebration', 'cheer', 60000);
        } else if (event === 'lab:url_open') {
          if (!data) {
            setPushedUrl(null);
          } else {
            recordSharedLink(data);
          }
        } else if (event === 'lab:exam_force_close') {
          applyExamForceClose(data);
        } else if (event === 'lab:external_activity') {
          if (!data) {
            setActiveExternalActivity(null);
            lastHandledActivityKeyRef.current = '';
            ackedActivityRef.current = { id: '', version: 0 };
          } else {
            const { matched } = applyExternalActivityPayload(data);
            if (!matched) setActiveExternalActivity(null);
          }
          fetchLabAssignments();
          setWallRefreshSignal((v) => v + 1);
        } else if (event === 'lab:exam_push' && data?.examId) {
          const pushCode = String(data.studentCode || '').trim().toUpperCase();
          const pushId = String(data.studentId || '').trim().toUpperCase();
          const myUpper = String(activeStudentCode || '').trim().toUpperCase();
          const myIdUpper = String(currentTrainee?.id || '').trim().toUpperCase();
          const myAltCode = String(currentTrainee?.studentCode || '').trim().toUpperCase();
          const isForMe =
            (pushCode && (pushCode === myUpper || pushCode === myAltCode || pushCode === myIdUpper)) ||
            (pushId && (pushId === myIdUpper || pushId === myUpper || pushId === myAltCode));
          if (isForMe) {
            playKioskSoundOnce(`exam_push:${data.examId}`, 'star', 30000);
            setDirectPushNotice(`📩 وصلك بث الاختبار الآن: ${data.title || 'اختبار تفاعلي'} — اضغط لبدء الاختبار!`);
            setTimeout(() => setDirectPushNotice(''), 9000);
            fetchKioskPulse();
          }
        } else if (event === 'wall:updated') {
          setWallRefreshSignal((v) => v + 1);
        } else if (event === 'lab:hub_updated') {
          try { window.dispatchEvent(new CustomEvent('nagah:hub_updated')); } catch {}
        } else if (event === 'lab:status' && typeof data?.isOpen === 'boolean') {
          setIsLabLocked(!data.isOpen);
        } else if (event === 'lab:points_awarded') {
          const codes: string[] = Array.isArray(data?.studentCodes) ? data.studentCodes.map((c: string) => String(c).toUpperCase()) : [];
          const ids: string[] = Array.isArray(data?.traineeIds) ? data.traineeIds.map(String) : [];
          const myUpper = String(activeStudentCode || '').toUpperCase();
          const myId = String(currentTrainee?.id || '');
          if ((myUpper && codes.includes(myUpper)) || (myId && ids.includes(myId))) {
            const evTs = Number(data?.timestamp || Date.now());
            const isFreshEvent = evTs > lastAwardTimestampRef.current;
            if (isFreshEvent) lastAwardTimestampRef.current = evTs;
            const pts = Number(data?.points || 0);
            const authoritativeTotal =
              (myId && data?.traineeTotals && data.traineeTotals[myId] !== undefined
                ? Number(data.traineeTotals[myId])
                : undefined) ??
              (myUpper && data?.codeTotals && data.codeTotals[myUpper] !== undefined
                ? Number(data.codeTotals[myUpper])
                : undefined);

            setCurrentTrainee((prev: any) => {
              if (!prev) return prev;
              const nextTotal =
                authoritativeTotal !== undefined && Number.isFinite(authoritativeTotal)
                  ? authoritativeTotal
                  : Math.max(0, (Number(prev.totalPoints ?? prev.points) || 0) + (isFreshEvent ? pts : 0));
              return { ...prev, points: nextTotal, totalPoints: nextTotal };
            });

            if (isFreshEvent && pts !== 0) {
              setPointsAwardBanner({ points: pts, reason: data?.reason || 'إجابة صحيحة وتفاعل متميز' });
              if (pts > 0) triggerPointsBalloons(pts, data?.reason || 'إجابة صحيحة وتفاعل متميز');
              setTimeout(() => setPointsAwardBanner(null), 5000);
            }
          }
        } else if (event === 'lab:group_delta') {
          const myGroupId = String(currentTrainee?.groupId || '');
          const myId = String(currentTrainee?.id || '');
          const targetIds: string[] = Array.isArray(data?.studentIds) ? data.studentIds.map(String) : [];
          if ((data?.groupId && String(data.groupId) === myGroupId) || (myId && targetIds.includes(myId))) {
            fetchKioskPulse();
          }
        }
      }
    });

    wsConnRef.current = conn;
    return () => {
      if (webrtcPcRef.current) {
        try { webrtcPcRef.current.close(); } catch { /* ignore */ }
        webrtcPcRef.current = null;
      }
      if (whisperPcRef.current) {
        try { whisperPcRef.current.close(); } catch { /* ignore */ }
        whisperPcRef.current = null;
      }
      conn.close();
      wsConnRef.current = null;
    };
  }, [activeStudentCode, currentTrainee?.id, currentTrainee?.fullName, currentTrainee?.name, recordSharedFile, recordSharedLink, fetchLabAssignments, applyNagahHootState]);

  useEffect(() => {
    fetchKioskPulse();

    const handleLabEvent = (e: any) => {
      if (e.detail?.isActive !== undefined) {
        setIsLabLocked(!e.detail.isActive);
      }
    };
    window.addEventListener('nagah_lab_session_changed', handleLabEvent);

    // Fast Zero-Quota LAN HTTP fallback sync whenever WebSocket is disconnected;
    // on Cloud remote hosts (where WebSockets aren't supported), use a gentle low-quota poll
    // while logged in so Exams, NagahHoot, and pushed PDFs still arrive automatically!
    const isVercelHost =
      typeof window !== 'undefined' &&
      /(^|\.)(Cloud\.app|workers\.dev)$/i.test(window.location.hostname || '');
    const isLiveBroadcastRunning = Boolean(
      isNagahHootOpen ||
        nagahHootState?.isActive ||
        liveScreenState?.isSharing ||
        activeWheel ||
        activeCeremony ||
        (revisionArenaState && revisionArenaState.phase && revisionArenaState.phase !== 'idle')
    );
    const intervalMs = !wsConnected
      ? isVercelHost
        ? (isLiveBroadcastRunning ? 1200 : activeStudentCode ? 2500 : 8000)
        : (isLiveBroadcastRunning ? 1200 : 3000)
      : isVercelHost
        ? (isLiveBroadcastRunning ? 2000 : 7000)
        : (isLiveBroadcastRunning ? 10000 : 25000);
    let lastHiddenPulseAt = 0;
    const timer =
      intervalMs > 0
        ? setInterval(() => {
            if (typeof document !== 'undefined' && document.hidden) {
              // Keep lab PC online while student works in Word/Scratch/PowerPoint (lightweight 45s background heartbeat)
              if (!activeStudentCode) return;
              const nowHidden = Date.now();
              if (nowHidden - lastHiddenPulseAt < 45000) return;
              lastHiddenPulseAt = nowHidden;
            }
            fetchKioskPulse();
          }, intervalMs)
        : null;

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        fetchKioskPulse();
      }
    };
    const handleOnlineRecovery = () => {
      setKioskConnectionStatus('online');
      fetchKioskPulse();
    };
    const handleOfflineNotice = () => {
      setKioskConnectionStatus('reconnecting');
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }
    window.addEventListener('online', handleOnlineRecovery);
    window.addEventListener('offline', handleOfflineNotice);

    return () => {
      if (timer) clearInterval(timer);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
      window.removeEventListener('online', handleOnlineRecovery);
      window.removeEventListener('offline', handleOfflineNotice);
      window.removeEventListener('nagah_lab_session_changed', handleLabEvent);
    };
  }, [fetchKioskPulse, isLabLocked, wsConnected, activeStudentCode, liveScreenState?.isSharing, nagahHootState?.isActive, isNagahHootOpen, revisionArenaState?.phase, activeWheel, activeCeremony]);

  // Immediately inform the server when student opens or closes an interactive exam
  useEffect(() => {
    if (!activeStudentCode) return;
    fetchKioskPulse(activeStudentCode);
  }, [activeLabExamId, activeStudentCode, fetchKioskPulse]);

  // Failover watchdog while NagahHoot is open/active: LAN HTTP fallback only (Cloud already gets nagahhootState inside /api/kiosk/pulse)
  useEffect(() => {
    const isVercelHost =
      typeof window !== 'undefined' && /(^|\.)Cloud\.app$/i.test(window.location.hostname || '');
    if (isVercelHost || (!isNagahHootOpen && !nagahHootState?.isActive) || wsConnected) return;
    let cancelled = false;
    const verifyActive = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      try {
        const res = await fetch('/api/nagahhoot/state?role=student');
        if (!res.ok || cancelled) return;
        const json = await res.json().catch(() => null);
        if (cancelled) return;
        if (!json?.success || json?.retryable || !('state' in json)) return;
        applyNagahHootState(json.state || null);
      } catch {}
    };
    const id = window.setInterval(verifyActive, 2000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [isNagahHootOpen, nagahHootState?.isActive, wsConnected, applyNagahHootState]);

  const handleRefreshStats = useCallback(async () => {
    if (!activeStudentCode) return;
    const refreshGen = loginGenerationRef.current;
    try {
      const devId = typeof window !== 'undefined' ? localStorage.getItem('nagah_lab_device_id') || '' : '';
      const inExamFlag = activeLabExamIdRef.current ? '1' : '0';
      const examQuery = activeLabExamIdRef.current ? `&examId=${encodeURIComponent(activeLabExamIdRef.current)}` : '';
      const refRes = await fetch(
        `/api/agent/student-refresh?code=${encodeURIComponent(activeStudentCode)}${devId ? `&deviceId=${encodeURIComponent(devId)}` : ''}&inExam=${inExamFlag}${examQuery}`
      );
      const refJson = await refRes.json();
      if (refreshGen !== loginGenerationRef.current) return;
      if ('sessionNotice' in refJson) {
        applyServerSessionNotice(refJson.sessionNotice);
      }
      if (refJson.sessionExpired) {
        if (isClientInActiveAssessment()) {
          applyServerSessionNotice({
            action: 'overtime_exam',
            message: 'انتهى وقت حصتك الأصلي، لكن المعمل سيظل مفتوحاً لك لحين إنهاء وتسليم اختبارك بأمان.'
          });
          return;
        }
        clearKioskStudentStorage();
        setCurrentTrainee(null);
        setAttendanceFeedback(null);
        setCheckInTime('');
        setSessionNotice(null);
        return;
      }
      if (refJson.success && refJson.trainee) {
        setCurrentTrainee(refJson.trainee);
      }
      if (refJson.lectureWindow) {
        setLectureWindow(refJson.lectureWindow);
        try {
          sessionStorage.setItem(`nagah_lab_window_${String(activeStudentCode).toUpperCase()}`, JSON.stringify(refJson.lectureWindow));
        } catch {}
      }
      await fetchKioskPulse(activeStudentCode);
    } catch {}
  }, [activeStudentCode, fetchKioskPulse, applyServerSessionNotice, isClientInActiveAssessment]);

  // Real-time Instant Points & Photo Synchronization
  useEffect(() => {
    if (!currentTrainee) return;
    const syncPoints = () => {
      try {
        const stored = localStorage.getItem('nagah_trainees');
        if (stored) {
          const list = JSON.parse(stored);
          const myCode = String(activeStudentCode).trim().toUpperCase();
          const found = list.find((t: any) =>
            (t.id && t.id === currentTrainee.id) ||
            (t.code && String(t.code).trim().toUpperCase() === myCode)
          );
          if (found) {
            setCurrentTrainee((prev: any) => prev ? { ...prev, ...found, points: found.totalPoints ?? found.points, totalPoints: found.totalPoints ?? found.points } : null);
          }
        }
      } catch {}
    };

    const handleFocusRefresh = () => {
      syncPoints();
      handleRefreshStats();
    };

    const handlePhotoEvent = (e: any) => {
      const { traineeId, code, photoUrl } = e?.detail || {};
      if (!photoUrl) return;
      setCurrentTrainee((prev: any) => {
        if (!prev) return prev;
        if (prev.id === traineeId || (code && prev.code === code) || prev.code === traineeId) {
          return { ...prev, photoUrl, photo: photoUrl };
        }
        return prev;
      });
    };

    let syncChannel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        syncChannel = new BroadcastChannel('nagah_sync');
        syncChannel.onmessage = (ev: MessageEvent) => {
          const msg = ev?.data;
          if (msg?.type === 'photo_updated' && msg.photoUrl) {
            handlePhotoEvent({ detail: msg });
          } else if (msg?.type === 'trainee_mutated') {
            handleFocusRefresh();
          }
        };
      }
    } catch {}

    window.addEventListener('storage', syncPoints);
    window.addEventListener('focus', handleFocusRefresh);
    window.addEventListener('nagah_points_mutated', handleFocusRefresh);
    window.addEventListener('nagah_trainee_mutated', handleFocusRefresh);
    window.addEventListener('nagah_photo_updated', handlePhotoEvent);

    return () => {
      try { syncChannel?.close(); } catch {}
      window.removeEventListener('storage', syncPoints);
      window.removeEventListener('focus', handleFocusRefresh);
      window.removeEventListener('nagah_points_mutated', handleFocusRefresh);
      window.removeEventListener('nagah_trainee_mutated', handleFocusRefresh);
      window.removeEventListener('nagah_photo_updated', handlePhotoEvent);
    };
  }, [currentTrainee?.id, activeStudentCode, handleRefreshStats]);

  const handleLogin = async (e?: React.FormEvent, overrideCode?: string) => {
    e?.preventDefault();
    const rawSource = overrideCode !== undefined ? overrideCode : studentCodeInput;
    const code = String(rawSource || '')
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .trim();
    if (!code || isLoggingIn) return;
    if (tempPromptMeta && !visitorNameInput.trim()) {
      setLoginError('يرجى كتابة الاسم لإتمام تسجيل الدخول (رقم الهاتف اختياري)');
      return;
    }
    setIsLoggingIn(true);
    setLoginError('');

    try {
      let devId = localStorage.getItem('nagah_lab_device_id');
      if (!devId) {
        devId = 'LAB-PC-' + Math.floor(100 + Math.random() * 900);
        localStorage.setItem('nagah_lab_device_id', devId);
      }

      const doLoginAttempt = async (timeoutMs: number) => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
        try {
          return await fetch('/api/agent/student-login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              codeOrPhone: code,
              deviceId: devId,
              deviceName: devId,
              visitorName: visitorNameInput.trim() || undefined,
              visitorPhone: visitorPhoneInput.trim() || undefined
            })
          });
        } finally {
          clearTimeout(timeoutId);
        }
      };

      let res: Response;
      try {
        res = await doLoginAttempt(15000);
      } catch {
        // Automatic 1x quick retry on transient LAN/network blip before showing error
        await new Promise((r) => setTimeout(r, 350));
        res = await doLoginAttempt(15000);
      }

      const data = await res.json();
      if (data.requiresVisitorInfo) {
        setTempPromptMeta({
          code: data.tempCode || code,
          groupName: data.groupName,
          branchName: data.branchName,
          message: data.message
        });
        setShowTempVisitorFields(true);
        setLoginError('');
        return;
      }
      if (!res.ok || !data.success) {
        if (data?.outsideLabBlocked) {
          setLabAccessStatus({
            checked: true,
            allowed: false,
            reason: data.error || 'بوابة المعمل متاحة فقط من داخل شبكة المعمل المحلية (LAN) بالمركز.'
          });
        }
        setLoginError(data.error || 'كود الطالب غير صحيح. يرجى التأكد من الكود المكتوب في الكارنيه.');
        return;
      }

      loginGenerationRef.current += 1;
      // Always anchor to server clock so student PC clock skew never triggers false sessionExpired kickouts
      clientLoggedInAtRef.current = Number(data.serverLoggedInAt || Date.now());
      try {
        sessionStorage.setItem('nagah_lab_logged_in_at', String(clientLoggedInAtRef.current));
        if (data?.device?.deviceId && typeof data.device.deviceId === 'string') {
          localStorage.setItem('nagah_lab_device_id', data.device.deviceId);
        }
      } catch {}
      lastHandledActivityKeyRef.current = '';
      ackedActivityRef.current = { id: '', version: 0 };
      ackedQuestionIdRef.current = '';
      ackedHootRoomIdRef.current = '';
      setKioskConnectionStatus('online');
      setStudentCodeInput('');
      setTempPromptMeta(null);
      setShowTempVisitorFields(false);
      currentTraineeRef.current = data.trainee;
      setCurrentTrainee(data.trainee);
      if (data.dailyQuota && typeof data.dailyQuota === 'object') {
        setDailyQuota(data.dailyQuota);
      }
      // NEVER persist student credentials or previous student's NagahHoot nickname into localStorage on shared lab PCs
      try {
        localStorage.removeItem('nagah_student_portal_token');
        localStorage.removeItem('student_session_code');
        localStorage.removeItem('student_session_password');
        localStorage.removeItem('nagahhoot_player_nick_v1');
        localStorage.removeItem('nagahhoot_player_avatar_v1');
        localStorage.removeItem('nagahhoot_player_hat_v1');
        localStorage.removeItem('nagahhoot_player_frame_v1');
        if (data.token) {
          sessionStorage.setItem('nagah_student_portal_token', data.token);
        }
      } catch {}
      const stamped = formatNowTime();
      setCheckInTime(stamped);
      try {
        const keyCode = String(data.trainee?.code || data.trainee?.studentCode || data.trainee?.id || code).toUpperCase();
        sessionStorage.setItem(`nagah_lab_checkin_${keyCode}`, stamped);
      } catch {}
      setAttendanceFeedback(data.attendanceResult || { status: 'present', message: data.message });
      if (data.lectureWindow) {
        setLectureWindow(data.lectureWindow);
        try {
          const keyCode = String(data.trainee?.code || data.trainee?.studentCode || data.trainee?.id || code).toUpperCase();
          sessionStorage.setItem(`nagah_lab_window_${keyCode}`, JSON.stringify(data.lectureWindow));
        } catch {}
      }
      if (data.trainee?.groupName) {
        setTraineeGroup({ name: data.trainee.groupName });
      }
      const loginCode = String(data.trainee?.code || data.trainee?.studentCode || data.trainee?.id || code);
      try {
        wsConnRef.current?.send('student:identify', {
          studentCode: loginCode,
          studentName: String(data.trainee?.fullName || data.trainee?.name || '').trim(),
          groupId: String(data.trainee?.groupId || '').trim() || undefined,
          groupName: String(data.trainee?.groupName || '').trim() || undefined,
          courseId: String(data.trainee?.courseId || '').trim() || undefined,
          branchId: String(data.trainee?.branchId || '').trim() || undefined
        });
      } catch {}
      window.setTimeout(() => {
        fetchKioskPulseRef.current(loginCode);
        if (data.launchExamId) {
          openLabExam(String(data.launchExamId));
        }
      }, 50);
    } catch {
      setLoginError('تعذر الاتصال بالنظام، يرجى المحاولة مرة أخرى.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  useEffect(() => {
    const targetCode = pendingAutoCodeRef.current;
    if (!targetCode || currentTrainee || isLoggingIn) return;
    pendingAutoCodeRef.current = '';
    const t = window.setTimeout(() => {
      handleLogin(undefined, targetCode);
    }, 80);
    return () => window.clearTimeout(t);
  }, [studentCodeInput, currentTrainee, isLoggingIn]);

  useEffect(() => {
    if (!activeStudentCode || checkInTime) return;
    try {
      const saved = sessionStorage.getItem(`nagah_lab_checkin_${String(activeStudentCode).toUpperCase()}`);
      setCheckInTime(saved || formatNowTime());
    } catch {
      setCheckInTime(formatNowTime());
    }
  }, [activeStudentCode, checkInTime]);

  // Restore saved lectureWindow on reload if available
  useEffect(() => {
    if (!activeStudentCode || lectureWindow) return;
    try {
      const saved = sessionStorage.getItem(`nagah_lab_window_${String(activeStudentCode).toUpperCase()}`);
      if (saved) setLectureWindow(JSON.parse(saved));
    } catch {}
  }, [activeStudentCode, lectureWindow]);

  // Live 1-second session countdown ticker ONLY while trainer is sharing screen
  const isSharingActive = Boolean(liveScreenState?.isSharing && liveScreenFrame);
  useEffect(() => {
    if (!isSharingActive) return;
    setNowTickMs(Date.now());
    const id = setInterval(() => setNowTickMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [isSharingActive]);

  // Sync Escape / browser fullscreen exit with local state
  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsShareFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Automatically leave fullscreen & reset minimize state when trainer stops sharing
  useEffect(() => {
    if (!isSharingActive) {
      if (isShareMinimized) setIsShareMinimized(false);
      if (isShareFullscreen) {
        setIsShareFullscreen(false);
        setIsBadgeCollapsed(false);
        if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        }
      }
    }
  }, [isSharingActive, isShareFullscreen, isShareMinimized]);

  const toggleShareFullscreen = useCallback(async () => {
    if (!isShareFullscreen) {
      setIsShareFullscreen(true);
      setIsBadgeCollapsed(false);
      try {
        if (shareContainerRef.current?.requestFullscreen && !document.fullscreenElement) {
          await shareContainerRef.current.requestFullscreen();
        }
      } catch {
        // Fallback keeps full-viewport fixed mode active even if Fullscreen API is blocked
      }
    } else {
      setIsShareFullscreen(false);
      setIsBadgeCollapsed(false);
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen?.();
        }
      } catch {}
    }
  }, [isShareFullscreen]);

  const handleAnswerSubmit = async (selectedOptionKey: string) => {
    if (!currentTrainee || !activeQuestion || isSubmittingAnswer) return;
    setIsSubmittingAnswer(true);
    setSubmittedAnswer(selectedOptionKey);

    try {
      const studentCode = currentTrainee.code || currentTrainee.studentCode || currentTrainee.id;
      const studentName = currentTrainee.fullName || currentTrainee.name || '';

      await fetch('/api/lab/quick-question/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentCode,
          studentName,
          answer: selectedOptionKey
        })
      });

      setShowCelebration(true);
      setTimeout(() => setShowCelebration(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingAnswer(false);
    }
  };

  const handleLogout = () => {
    const devId = localStorage.getItem('nagah_lab_device_id');
    const isTemp = Boolean(currentTrainee?.isTemporaryAccess || /^TMP|^TEST-/i.test(String(activeStudentCode || '')));
    fetch('/api/agent/leave', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deviceId: devId || undefined,
        studentCode: activeStudentCode || undefined,
        traineeId: currentTrainee?.id || undefined
      })
    }).catch(() => {});
    if (isTemp && activeStudentCode) {
      fetch('/api/temp-access/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: activeStudentCode,
          deviceId: devId || undefined
        })
      }).catch(() => {});
    }
    loginGenerationRef.current += 1;
    clientLoggedInAtRef.current = 0;
    lastHandledActivityKeyRef.current = '';
    ackedActivityRef.current = { id: '', version: 0 };
    ackedQuestionIdRef.current = '';
    ackedHootRoomIdRef.current = '';
    clearKioskStudentStorage();
    setCurrentTrainee(null);
    setActiveQuestion(null);
    setSubmittedAnswer(null);
    setAttendanceFeedback(null);
    setCheckInTime('');
    setLectureWindow(null);
    setSessionNotice(null);
    setIsShareFullscreen(false);
    setVisitorNameInput('');
    setVisitorPhoneInput('');
    setTempPromptMeta(null);
    setShowTempVisitorFields(false);
    setStudentShareTool('none');
    setLocalStudentLaser(null);
    try {
      window.parent?.postMessage({ source: 'nagah-kiosk', action: 'logout' }, '*');
    } catch {}
    try {
      (window as any).nagahLabAgent?.logoutAndLock?.();
    } catch {}
  };

  useEffect(() => {
    const notifyLeave = () => {
      if (!activeStudentCode && !currentTrainee?.id) return;
      const devId = localStorage.getItem('nagah_lab_device_id');
      const payload = JSON.stringify({
        deviceId: devId || undefined,
        studentCode: activeStudentCode || undefined,
        traineeId: currentTrainee?.id || undefined
      });
      try {
        if (navigator.sendBeacon) {
          const blob = new Blob([payload], { type: 'application/json' });
          navigator.sendBeacon('/api/agent/leave', blob);
          if (currentTrainee?.isTemporaryAccess || /^(?:[A-Z]{4}|[A-Z])\d{3}$|^TMP|^TEST-/i.test(String(activeStudentCode || ''))) {
            const checkoutBlob = new Blob([JSON.stringify({ code: activeStudentCode, deviceId: devId || undefined })], {
              type: 'application/json'
            });
            navigator.sendBeacon('/api/temp-access/checkout', checkoutBlob);
          }
        }
      } catch {}
    };
    window.addEventListener('pagehide', notifyLeave);
    window.addEventListener('beforeunload', notifyLeave);
    return () => {
      window.removeEventListener('pagehide', notifyLeave);
      window.removeEventListener('beforeunload', notifyLeave);
    };
  }, [activeStudentCode, currentTrainee?.id, currentTrainee?.isTemporaryAccess]);

  const openFileItem = (file: PushedFileItem) => {
    if (isPowerPointFile(file)) {
      const href = file.fileBase64 || file.fileUrl;
      if (href) {
        const a = document.createElement('a');
        a.href = href;
        a.download = file.fileName;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      return;
    }
    setViewerFile(file);
  };

  // Focus Lock Overlay (Non-destructive: preserves all open desktop/web apps while focusing attention on Trainer)
  if (isLabLocked) {
    const lockedStudentName = currentTrainee?.fullName || currentTrainee?.name || '';
    const lockedStudentCode = currentTrainee?.code || currentTrainee?.studentCode || '';
    const lockedStudentPhoto = currentTrainee ? getResolvedTraineePhoto(currentTrainee) : '';
    const lockedPoints = Number(currentTrainee?.totalPoints ?? currentTrainee?.points ?? 0);
    const lockedStars = Math.max(0, Math.floor(lockedPoints / 50));
    const lockedElapsed = clientLoggedInAtRef.current > 0 ? Math.max(0, Math.floor((nowTickMs - clientLoggedInAtRef.current) / 1000)) : 0;

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 text-white flex flex-col justify-center items-center p-6 text-center select-none font-sans relative overflow-hidden" dir="rtl">
        <div className="max-w-lg w-full bg-slate-900/90 backdrop-blur-xl border border-amber-400/40 rounded-3xl p-8 shadow-2xl space-y-6 relative z-10">
          <div className="flex flex-col items-center gap-3">
            <LogoUpdateProgressRing size={86} strokeWidth={4}>
              <img
                src="/icon-192.png?v=3"
                alt="النجاح للتدريب والاستشارات"
                className="w-16 h-16 rounded-full object-cover shadow-lg ring-2 ring-amber-400/70"
                draggable={false}
              />
            </LogoUpdateProgressRing>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs font-black">
              <Lock className="w-3.5 h-3.5" />
              <span>وضع التركيز والشرح المباشر</span>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              انتظر وتابع الشرح
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              تستمر تطبيقاتك ومشاريعك المفتوحة في العمل بالخلفية بأمان ولن يُغلق أي ملف — ركّز الآن مع شرح المدرب على الشاشة الرئيسية.
            </p>
          </div>

          {currentTrainee && (
            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-between gap-3 text-right">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-full bg-slate-700 overflow-hidden flex items-center justify-center shrink-0 ring-2 ring-emerald-400/60">
                  {lockedStudentPhoto ? (
                    <img src={lockedStudentPhoto} alt={lockedStudentName} onError={handleTraineePhotoError} className="w-full h-full object-cover" />
                  ) : (
                    <span className="font-black text-amber-300">{String(lockedStudentName || 'ط')[0]}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-white truncate">{lockedStudentName}</div>
                  <div className="text-[11px] font-mono text-slate-400">{lockedStudentCode}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-black shrink-0">
                <span className="px-2 py-1 rounded-xl bg-amber-500/20 text-amber-300">⭐ {lockedStars}</span>
                {studentRank && (
                  <span className="px-2 py-1 rounded-xl bg-indigo-500/20 text-indigo-200">#{studentRank.rank}/{studentRank.totalPeers}</span>
                )}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => fetchKioskPulse()}
            className="w-full py-2.5 px-4 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors border border-white/15"
          >
            <RefreshCw className="w-4 h-4" />
            <span>تحديث حالة المعمل</span>
          </button>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="w-full py-2.5 px-4 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
              <span>الرجوع للصفحة الرئيسية</span>
            </button>
          )}
        </div>

        {currentTrainee && (
          <StudentFloatingButton
            student={{
              ...currentTrainee,
              fullName: lockedStudentName,
              code: lockedStudentCode,
              stats: {
                stars: lockedStars,
                rank: studentRank?.rank || 1,
                totalPeers: studentRank?.totalPeers || 1
              }
            }}
            centerLockedCentered={false}
            handRaised={handRaised}
            sessionSecondsElapsed={lockedElapsed}
            unreadNotificationsCount={labHelpMessages.filter((m) => m.fromRole === 'trainer').length}
            sharedFiles={sharedFilesHistory.map((f) => ({
              id: f.id,
              title: f.fileName,
              name: f.fileName,
              url: f.fileUrl || f.fileBase64
            }))}
            onToggleRaiseHand={() => {
              const next = !handRaised;
              setHandRaised(next);
              const sent = wsConnRef.current?.send('student:raise_hand', {
                studentCode: lockedStudentCode,
                studentName: lockedStudentName,
                raised: next
              });
              if (!sent) {
                fetch('/api/lab/raise-hand', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ studentCode: lockedStudentCode, studentName: lockedStudentName, raised: next })
                }).catch(() => {});
              }
            }}
            onHelpRequest={() => {
              setHandRaised(true);
              wsConnRef.current?.send('student:help_message', {
                studentCode: lockedStudentCode,
                studentName: lockedStudentName,
                text: 'أحتاج مساعدة من المدرب'
              });
              setTrainerReplyToast('تم إرسال طلب المساعدة للمدرب بنجاح');
              window.setTimeout(() => setTrainerReplyToast(''), 3500);
            }}
            onOpenNotifications={() => {
              setTrainerReplyToast(
                labHelpMessages.length > 0
                  ? `آخر رسالة من المدرب: ${labHelpMessages[labHelpMessages.length - 1]?.text}`
                  : 'لا توجد إشعارات جديدة حالياً'
              );
              window.setTimeout(() => setTrainerReplyToast(''), 4000);
            }}
            onOpenFiles={() => {
              if (sharedFilesHistory[0]) {
                openFileItem(sharedFilesHistory[0]);
              } else {
                setTrainerReplyToast('لا توجد ملفات مرسلة بعد في هذه الجلسة');
                window.setTimeout(() => setTrainerReplyToast(''), 3500);
              }
            }}
            onOpenPortfolio={() => setIsPortfolioOpen(true)}
            onToast={(m) => {
              setTrainerReplyToast(m);
              window.setTimeout(() => setTrainerReplyToast(''), 4000);
            }}
          />
        )}
        <StudentPortfolioModal
          isOpen={isPortfolioOpen}
          onClose={() => setIsPortfolioOpen(false)}
          student={currentTrainee}
        />
      </div>
    );
  }

  const handleOpenTrainerPortalLogin = async () => {
    setShowTrainerPortalLogin(true);
    setTrainerPortalError('');
    setTrainerPortalPassword('');
    setTrainerPortalLoading(true);
    try {
      const res = await fetch('/api/lab/trainer-preview-accounts');
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && Array.isArray(json.accounts)) {
        setTrainerPreviewAccounts(json.accounts);
        if (json.accounts.length > 0 && !selectedTrainerId) {
          setSelectedTrainerId(json.accounts[0].id);
        }
      } else {
        setTrainerPortalError(json?.error || 'تعذر تحميل حسابات المدربين أو أن الميزة غير مفعلة');
      }
    } catch {
      setTrainerPortalError('تعذر الاتصال بالخادم لتحميل حسابات المدربين');
    } finally {
      setTrainerPortalLoading(false);
    }
  };

  const handleTrainerPortalLoginSubmit = async () => {
    const chosen = trainerPreviewAccounts.find((a) => a.id === selectedTrainerId) || trainerPreviewAccounts[0];
    if (!chosen) {
      setTrainerPortalError('يرجى اختيار حساب المدرب أولاً');
      return;
    }
    if (!trainerPortalPassword.trim()) {
      setTrainerPortalError('يرجى إدخال كلمة المرور');
      return;
    }
    setTrainerPortalLoading(true);
    setTrainerPortalError('');
    try {
      const res = await fetch('/api/lab/trainer-student-portal-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trainerId: chosen.id,
          trainerCode: chosen.code,
          password: trainerPortalPassword.trim()
        })
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && json.initialPayload && json.previewToken) {
        setTrainerStudentPreview({
          trainer: json.trainer,
          initialPayload: json.initialPayload,
          previewToken: json.previewToken,
          previewStudents: json.previewStudents || []
        });
        setShowTrainerPortalLogin(false);
        setTrainerPortalPassword('');
      } else {
        setTrainerPortalError(json?.error || 'كلمة المرور غير صحيحة أو تعذر الفتح');
      }
    } catch {
      setTrainerPortalError('تعذر التحقق من كلمة مرور المدرب');
    } finally {
      setTrainerPortalLoading(false);
    }
  };

  if (trainerStudentPreview) {
    return (
      <PublicStudentPortalView
        labTrainerPreview={trainerStudentPreview}
        onReturnToLab={() => {
          setTrainerStudentPreview(null);
          setShowTrainerPortalLogin(false);
          setTrainerPortalPassword('');
          setTrainerPortalError('');
        }}
      />
    );
  }

  // Check-in / Login Screen
  if (!currentTrainee) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans" dir="rtl">
        <header className="sticky top-0 z-40 w-full border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
            <div className="flex items-center gap-3 min-w-0">
              <LogoUpdateProgressRing size={40} strokeWidth={2.5}>
                <img
                  src="/icon-192.png?v=4"
                  alt="النجاح للتدريب والاستشارات"
                  className="w-9 h-9 rounded-full object-cover shrink-0 shadow-xs select-none"
                  draggable={false}
                />
              </LogoUpdateProgressRing>
              <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-white whitespace-nowrap truncate">
                Nagah Lab
              </span>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {(() => {
                const host = typeof window !== 'undefined' ? window.location.hostname || '' : '';
                const isLan = /^(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.|nagah\.local)/i.test(host);
                return (
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-black whitespace-nowrap ${
                      isLan
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                        : 'bg-sky-50 dark:bg-sky-950/50 border-sky-300 dark:border-sky-700 text-sky-800 dark:text-sky-200'
                    }`}
                    title={isLan ? `اتصال شبكي محلي سريع (${host})` : `اتصال عبر السحابة (${host})`}
                  >
                    <span className={`w-2 h-2 rounded-full ${isLan ? 'bg-emerald-500 animate-pulse' : 'bg-sky-500'}`} />
                    <span>{isLan ? 'اتصال محلي (LAN)' : 'اتصال سحابي (Cloud)'}</span>
                  </span>
                );
              })()}
              <ThemeQuickSwitcher />
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4 sm:p-6 bg-gradient-to-b from-slate-50 to-sky-50/40 dark:from-slate-950 dark:to-slate-950">
          {labAccessStatus.checked && !labAccessStatus.allowed ? (
            <div className="w-full max-w-md bg-white dark:bg-slate-900 border-2 border-amber-300 dark:border-amber-600/60 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5 text-center">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 flex items-center justify-center text-3xl">
                  🔒
                </div>
              </div>
              <div className="space-y-2">
                <h1 className="text-xl font-black text-slate-900 dark:text-white">
                  بوابة المعمل للشبكة المحلية فقط (LAN)
                </h1>
                <p className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300 leading-relaxed">
                  {labAccessStatus.reason ||
                    'بوابة المعمل متاحة فقط من داخل أجهزة المعمل على الشبكة المحلية بالمركز.'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  يمكنك أداء الاختبارات ومتابعة درجاتك من المنزل بكل سهولة عبر بوابة الاختبارات أو بوابة الطالب.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <a
                  href="/exam"
                  className="w-full px-4 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-sm shadow-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>بوابة الاختبارات</span>
                </a>
                <a
                  href="/student"
                  className="w-full px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm shadow-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>بوابة الطالب</span>
                </a>
              </div>
            </div>
          ) : (
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 text-center">
            <div className="space-y-2">
              <div className="flex justify-center">
                <LogoUpdateProgressRing size={76} strokeWidth={3}>
                  <img
                    src="/icon-192.png?v=4"
                    alt="النجاح للتدريب والاستشارات"
                    onClick={handleLabLogoSecretTap}
                    className="w-16 h-16 rounded-full object-cover shadow-md ring-2 ring-amber-400/70 select-none cursor-default"
                    draggable={false}
                  />
                </LogoUpdateProgressRing>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                تسجيل حضور المعمل
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                أدخل الكود أو رقم الهاتف
              </p>
              <div className="mt-2 px-3 py-2 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800/50 text-[11px] font-bold text-emerald-800 dark:text-emerald-200 transition-all">
                {MOTIVATIONAL_PHRASES[motivationIndex]}
              </div>
            </div>

            <div role="presentation" className="space-y-4">
              <input
                type="text"
                name={`kiosk_entry_${inputFieldNonceRef.current}`}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-autocomplete="none"
                data-lpignore="true"
                data-1p-ignore="true"
                data-bwignore="true"
                data-form-type="other"
                autoFocus
                placeholder="مثال: C055 أو رقم الهاتف"
                value={studentCodeInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setStudentCodeInput(val);
                  if (tempPromptMeta && val.trim().toUpperCase() !== tempPromptMeta.code.toUpperCase()) {
                    setTempPromptMeta(null);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleLogin();
                  }
                }}
                className="w-full bg-slate-50 dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-700 focus:border-amber-500 dark:focus:border-amber-400 text-slate-900 dark:text-white rounded-2xl px-4 py-3.5 text-center font-black text-xl tracking-wider tabular-nums placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none transition-colors"
              />

              {tempPromptMeta ? (
                <div className="p-3.5 rounded-2xl bg-sky-50 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800 text-right space-y-2.5">
                  <div className="text-xs font-black text-sky-900 dark:text-sky-200">
                    {tempPromptMeta.groupName
                      ? `المجموعة / الاختبار: ${tempPromptMeta.groupName}`
                      : 'دخول زائر — اكتب اسمك (رقم الهاتف اختياري)'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      autoFocus
                      placeholder="الاسم بالكامل (مطلوب)"
                      value={visitorNameInput}
                      onChange={(e) => setVisitorNameInput(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-700 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                    />
                    <input
                      type="tel"
                      dir="ltr"
                      placeholder="رقم الهاتف (اختياري)"
                      value={visitorPhoneInput}
                      onChange={(e) => setVisitorPhoneInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleLogin();
                        }
                      }}
                      className="w-full bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-700 rounded-xl px-3 py-2.5 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => setShowTempVisitorFields((v) => !v)}
                      className="text-[11px] font-bold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      {showTempVisitorFields ? 'إخفاء بيانات الزائر' : 'دخول زائر أو بكود اختبار؟ أضف اسمك (والهاتف اختياري)'}
                    </button>
                  </div>
                  {showTempVisitorFields && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-right">
                      <input
                        type="text"
                        placeholder="الاسم بالكامل"
                        value={visitorNameInput}
                        onChange={(e) => setVisitorNameInput(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                      />
                      <input
                        type="tel"
                        dir="ltr"
                        placeholder="رقم الهاتف (اختياري)"
                        value={visitorPhoneInput}
                        onChange={(e) => setVisitorPhoneInput(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  )}
                </>
              )}

              {loginError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 rounded-xl text-rose-700 dark:text-rose-300 text-xs font-bold">
                  {loginError}
                </div>
              )}

              <button
                type="button"
                onClick={() => handleLogin()}
                disabled={
                  isLoggingIn ||
                  !studentCodeInput.trim() ||
                  (Boolean(tempPromptMeta) && !visitorNameInput.trim())
                }
                className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-3.5 px-6 rounded-2xl transition-colors disabled:opacity-50 text-sm sm:text-base cursor-pointer shadow-xs"
              >
                {isLoggingIn
                  ? 'جاري التحقق...'
                  : tempPromptMeta
                  ? 'تأكيد تسجيل الحضور'
                  : 'دخول المعمل'}
              </button>

              {allowTrainerStudentPortalInLab && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3 text-right">
                  {!showTrainerPortalLogin ? (
                    <button
                      type="button"
                      onClick={handleOpenTrainerPortalLogin}
                      className="w-full py-2.5 px-4 rounded-2xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>🎓 دخول المدرب لبوابة المتدرب</span>
                    </button>
                  ) : (
                    <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-emerald-900 dark:text-emerald-200">
                          🎓 دخول المدرب لبوابة المتدرب
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setShowTrainerPortalLogin(false);
                            setTrainerPortalError('');
                            setTrainerPortalPassword('');
                          }}
                          className="text-[11px] font-bold text-slate-500 hover:text-slate-700 dark:text-slate-400 cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                      {trainerPreviewAccounts.length > 0 && (
                        <>
                          <select
                            value={selectedTrainerId}
                            onChange={(e) => setSelectedTrainerId(e.target.value)}
                            className="w-full bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
                          >
                            {trainerPreviewAccounts.map((acc) => (
                              <option key={acc.id} value={acc.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                                {acc.name}
                              </option>
                            ))}
                          </select>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                              كود المدرب (تلقائي)
                            </label>
                            <input
                              type="text"
                              readOnly
                              value={
                                (trainerPreviewAccounts.find((a) => a.id === selectedTrainerId) || trainerPreviewAccounts[0])?.code || ''
                              }
                              className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-700 dark:text-slate-200 text-center"
                            />
                          </div>
                        </>
                      )}
                      <input
                        type="password"
                        autoComplete="off"
                        placeholder="أدخل كلمة مرور المدرب..."
                        value={trainerPortalPassword}
                        onChange={(e) => setTrainerPortalPassword(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleTrainerPortalLoginSubmit();
                          }
                        }}
                        className="w-full bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                      {trainerPortalError && (
                        <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] font-bold">
                          {trainerPortalError}
                        </div>
                      )}
                      <button
                        type="button"
                        disabled={trainerPortalLoading || trainerPreviewAccounts.length === 0 || !trainerPortalPassword.trim()}
                        onClick={handleTrainerPortalLoginSubmit}
                        className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs disabled:opacity-50 cursor-pointer"
                      >
                        {trainerPortalLoading ? 'جاري التحقق...' : 'فتح بوابة المتدرب'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          )}
        </main>

        {renderLabSetupModal()}

        <AppDownloadPopupModal
          isOpen={showLabAppDownloadModal}
          onClose={() => setShowLabAppDownloadModal(false)}
          appKey="nagah_lab"
        />

        <footer className="max-w-[1440px] mx-auto w-full px-6 py-3 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>النجاح للتدريب والاستشارات</span>
          <button
            type="button"
            onClick={openLabSetupModal}
            aria-label="إدارة المعمل"
            className="w-2.5 h-2.5 rounded-full bg-slate-400/45 hover:bg-amber-500 transition-colors cursor-pointer shrink-0"
          />
        </footer>
      </div>
    );
  }

  const currentPoints = Number(currentTrainee.totalPoints ?? currentTrainee.points ?? 0);
  const studentName = currentTrainee.name || currentTrainee.fullName || 'متدرب';
  const studentCode = currentTrainee.code || currentTrainee.studentCode || currentTrainee.id;
  const studentPhoto = getResolvedTraineePhoto(currentTrainee);
  const attendanceLabel =
    attendanceFeedback?.status === 'present'
      ? attendanceFeedback?.alreadyRecorded
        ? 'مسجل حاضر'
        : 'تم تسجيل الحضور (+5)'
      : attendanceFeedback?.status === 'not_scheduled'
      ? 'تدريب حر'
      : 'حساب نشط';

  if (revisionArenaState && revisionArenaState.phase && revisionArenaState.phase !== 'idle') {
    const revCode = String(activeStudentCode || currentTrainee?.code || currentTrainee?.id || '').trim();
    const revName = String(currentTrainee?.fullName || currentTrainee?.name || 'متدرب');
    const revPts = Number(currentTrainee?.totalPoints ?? currentTrainee?.points ?? 0);
    return (
      <StudentRevisionWheelOverlay
        arenaState={revisionArenaState}
        myStudentCode={revCode}
        myStudentName={revName}
        myAvailablePoints={revPts}
        cheerBursts={revisionCheerBursts}
        onSendCheer={(emoji, giftPoints = 0) => {
          sendRevisionStudentAction('revision:cheer', {
            studentCode: revCode,
            studentName: revName,
            emoji,
            giftPoints
          });
        }}
        onSubmitSpotlightAnswer={(answer) => {
          sendRevisionStudentAction('revision:spotlight_answer', {
            studentCode: revCode,
            studentName: revName,
            answer
          });
        }}
        onSubmitPeerRescueAnswer={(answer) => {
          sendRevisionStudentAction('revision:peer_answer', {
            studentCode: revCode,
            studentName: revName,
            answer
          });
        }}
      />
    );
  }

  // BRIGHT DAY-MODE BORDERLESS LIVE SHARE TAKEOVER:
  // Zero black bars, light clean Day-Mode header & docked bottom bar, and trainer-gated student annotation tools (OFF by default).
  if (liveScreenState?.isSharing && (liveScreenFrame || webrtcStream) && !isShareMinimized) {
    const sourceLabel =
      liveScreenState.sourceType === 'whiteboard'
        ? 'السبورة البيضاء المباشرة'
        : liveScreenState.sourceType === 'powerpoint'
        ? 'عرض باوربوينت مباشر'
        : liveScreenState.sourceType === 'pdf'
        ? 'عرض ملف PDF مباشر'
        : 'شاشة المدرب المباشرة';
    const remaining = computeRemainingSessionInfo(lectureWindow, nowTickMs);
    const canStudentAnnotate = Boolean(liveScreenState.allowStudentAnnotations || liveScreenState.studyMode);

    return (
      <div
        ref={shareContainerRef}
        data-no-autofit="true"
        className={`fixed inset-0 bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col select-none font-sans overflow-hidden ${isShareFullscreen ? 'z-[215]' : 'z-[195]'}`}
        dir="rtl"
      >
        {isShareFullscreen ? (
          /* Bright Day-Mode floating focus capsule in native Fullscreen */
          <div
            className={`fixed top-2.5 z-[220] transition-all duration-200 flex flex-col items-center gap-2 ${
              isBadgeCollapsed ? 'right-3' : 'left-1/2 -translate-x-1/2 max-w-[96vw]'
            }`}
          >
            {isBadgeCollapsed ? (
              <div className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsBadgeCollapsed(false)}
                  title={`${studentName} — اضغط لإظهار التفاصيل`}
                  className="relative w-11 h-11 rounded-full bg-white/95 dark:bg-slate-900/95 hover:bg-white border-2 border-indigo-400 shadow-lg flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
                >
                  <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center text-indigo-700 dark:text-amber-300 font-extrabold text-xs">
                    <span>{studentName[0] || 'ط'}</span>
                    {studentPhoto && (
                      <img
                        src={studentPhoto}
                        alt={studentName}
                        onError={handleTraineePhotoError}
                        className="absolute inset-0 w-full h-full object-cover rounded-full"
                      />
                    )}
                  </div>
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white dark:border-slate-950 ${
                      wsConnected ? 'bg-emerald-500' : 'bg-amber-400 animate-pulse'
                    }`}
                  />
                  <span className="absolute -top-1.5 -left-2 px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[9px] font-black tabular-nums leading-none shadow">
                    {currentPoints}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !handRaised;
                    setHandRaised(next);
                    const sent = wsConnRef.current?.send('student:raise_hand', {
                      studentCode: String(studentCode),
                      studentName,
                      raised: next
                    });
                    if (!sent) {
                      fetch('/api/lab/raise-hand', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ studentCode: String(studentCode), studentName, raised: next })
                      }).catch(() => {});
                    }
                  }}
                  title={handRaised ? 'إنزال اليد' : 'رفع اليد للمدرب'}
                  className={`w-10 h-10 rounded-full shadow-lg border flex items-center justify-center cursor-pointer transition-all ${
                    handRaised
                      ? 'bg-amber-400 text-slate-950 border-white animate-bounce'
                      : 'bg-white/95 dark:bg-slate-900/95 hover:bg-amber-400 text-amber-600 dark:text-amber-300 hover:text-slate-950 border-amber-300'
                  }`}
                >
                  <Hand className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="relative overflow-hidden rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 shadow-lg px-2.5 py-1.5 transition-colors">
                <div className="flex items-center gap-2 sm:gap-2.5">
                  <div className="relative w-8 h-8 rounded-full bg-indigo-50 dark:bg-amber-500/20 border border-indigo-200 dark:border-amber-400/50 text-indigo-700 dark:text-amber-300 flex items-center justify-center font-extrabold text-xs shrink-0">
                    <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center">
                      <span>{studentName[0] || 'ط'}</span>
                      {studentPhoto && (
                        <img
                          src={studentPhoto}
                          alt={studentName}
                          onError={handleTraineePhotoError}
                          className="absolute inset-0 w-full h-full object-cover rounded-full"
                        />
                      )}
                    </div>
                    <span
                      title={wsConnected ? 'متصل لحظياً بالمعمل' : 'جاري المزامنة'}
                      className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-950 ${
                        wsConnected ? 'bg-emerald-500' : 'bg-amber-400 animate-pulse'
                      }`}
                    />
                  </div>

                  <div className="flex items-center gap-1.5 min-w-0 text-xs whitespace-nowrap">
                    <span className="font-black text-slate-900 dark:text-white truncate max-w-[130px] sm:max-w-[200px]">
                      {studentName}
                    </span>
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums shrink-0" dir="ltr">
                      {studentCode}
                    </span>
                  </div>

                  <span className="w-px h-4 bg-slate-200 dark:bg-slate-700 shrink-0" aria-hidden="true" />

                  <div className="flex items-center gap-1 text-xs font-extrabold text-amber-600 dark:text-amber-400 tabular-nums shrink-0 whitespace-nowrap">
                    <Star className={`w-3.5 h-3.5 fill-amber-400 text-amber-500 ${pointsAwardBanner ? 'animate-bounce' : ''}`} />
                    <span>{currentPoints}</span>
                    {pointsAwardBanner && (
                      <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-300 ms-0.5">
                        +{pointsAwardBanner.points}
                      </span>
                    )}
                  </div>

                  <span className="w-px h-4 bg-slate-200 dark:bg-slate-700 shrink-0" aria-hidden="true" />

                  <div
                    className={`flex items-center gap-1 text-[11px] font-bold shrink-0 whitespace-nowrap ${
                      remaining.isUrgent ? 'text-rose-600 dark:text-rose-400' : remaining.isWarning ? 'text-amber-600 dark:text-amber-300' : 'text-emerald-700 dark:text-emerald-300'
                    }`}
                    title="الوقت المتبقي على نهاية الحصة"
                  >
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    {remaining.text === 'انتهت الحصة' ? (
                      <span>{remaining.text}</span>
                    ) : (
                      <span className="tabular-nums font-mono" dir="ltr">{remaining.text}</span>
                    )}
                  </div>

                  <span className="w-px h-4 bg-slate-200 dark:bg-slate-700 shrink-0" aria-hidden="true" />

                  <LabStudentHelpBar
                    compact
                    studentCode={String(studentCode)}
                    studentName={studentName}
                    wsConnected={wsConnected}
                    sendWs={(ev, payload) => wsConnRef.current?.send(ev, payload) || false}
                    handRaised={handRaised}
                    onHandRaisedChange={setHandRaised}
                    messages={labHelpMessages}
                    screenShareRequestedBy={screenShareRequestedBy}
                    onDismissScreenRequest={() => setScreenShareRequestedBy(null)}
                    onMessageSent={(msg) =>
                      setLabHelpMessages((prev) => [...prev.filter((m) => m.id !== msg.id), msg].slice(-30))
                    }
                  />

                  <button
                    type="button"
                    onClick={() => setIsBadgeCollapsed(true)}
                    title="طي الشارة لدائرة صغيرة بالزاوية"
                    className="w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-200 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={toggleShareFullscreen}
                    title="تصغير الشاشة"
                    className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    <Minimize2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-slate-200/70 dark:bg-white/10">
                  <div
                    className={`h-full transition-all duration-1000 ${
                      remaining.isUrgent ? 'bg-rose-500' : remaining.isWarning ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${remaining.progressPct}%` }}
                  />
                </div>
              </div>
            )}

            {!nagahHootState?.isActive && activeQuestion && !activeQuestion.closed && !submittedAnswer && (
              <button
                type="button"
                onClick={toggleShareFullscreen}
                className="px-3.5 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs shadow-xl flex items-center gap-1.5 cursor-pointer animate-pulse"
              >
                <Zap className="w-3.5 h-3.5 fill-slate-950" />
                <span>سؤال مباشر من المدرب — اضغط للإجابة</span>
              </button>
            )}
          </div>
        ) : (
          /* Bright Day-Mode Top Header matching Student Lab UI */
          <div className="h-12 px-3 sm:px-4 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 shadow-xs">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 text-xs">
              <div className="relative w-7 h-7 rounded-full bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-700 text-indigo-700 dark:text-indigo-200 flex items-center justify-center font-black text-[11px] shrink-0">
                <span>{studentName[0] || 'ط'}</span>
                {studentPhoto && (
                  <img
                    src={studentPhoto}
                    alt={studentName}
                    onError={handleTraineePhotoError}
                    className="absolute inset-0 w-full h-full object-cover rounded-full"
                  />
                )}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-900 ${
                    wsConnected ? 'bg-emerald-500' : 'bg-amber-400 animate-pulse'
                  }`}
                />
              </div>
              <span className="font-black text-slate-900 dark:text-white truncate">{studentName}</span>
              <span className="text-slate-500 dark:text-slate-400 font-semibold tabular-nums shrink-0" dir="ltr">{studentCode}</span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span className="flex items-center gap-1 font-extrabold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                <span>{currentPoints}</span>
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span
                className={`flex items-center gap-1 font-bold shrink-0 whitespace-nowrap ${
                  remaining.isUrgent ? 'text-rose-600 dark:text-rose-400' : remaining.isWarning ? 'text-amber-600 dark:text-amber-300' : 'text-emerald-700 dark:text-emerald-300'
                }`}
                title="الوقت المتبقي على نهاية الحصة"
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                {remaining.text === 'انتهت الحصة' ? (
                  <span>{remaining.text}</span>
                ) : (
                  <span className="tabular-nums font-mono" dir="ltr">{remaining.text}</span>
                )}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  const next = !confusedActive;
                  setConfusedActive(next);
                  wsConnRef.current?.send('lab:confusion_toggle', {
                    studentCode,
                    studentName,
                    slideKey: liveScreenState.title || 'current',
                    active: next
                  });
                }}
                title="إشارة صامتة للمدرب فقط بأنك تحتاج توضيح هذه النقطة (لا تظهر لزملائك)"
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-colors cursor-pointer border ${
                  confusedActive
                    ? 'bg-rose-600 border-rose-600 text-white animate-pulse'
                    : 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-900 dark:bg-amber-950/50 dark:border-amber-800 dark:text-amber-200'
                }`}
              >
                {confusedActive ? 'تم إرسال: مش فاهم (صامت)' : 'مش فاهم النقطة دي'}
              </button>

              <span className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-800 text-[11px] font-bold text-indigo-800 dark:text-indigo-200 whitespace-nowrap truncate max-w-[210px]">
                <Radio className="w-3 h-3 text-rose-500 animate-pulse shrink-0" />
                <span className="truncate">
                  {liveScreenState.title || sourceLabel}
                  {liveScreenState.slideIndex ? ` (${liveScreenState.slideIndex}${liveScreenState.totalSlides ? `/${liveScreenState.totalSlides}` : ''})` : ''}
                </span>
              </span>

              <LabStudentHelpBar
                compact
                studentCode={String(studentCode)}
                studentName={studentName}
                wsConnected={wsConnected}
                sendWs={(ev, payload) => wsConnRef.current?.send(ev, payload) || false}
                handRaised={handRaised}
                onHandRaisedChange={setHandRaised}
                messages={labHelpMessages}
                screenShareRequestedBy={screenShareRequestedBy}
                onDismissScreenRequest={() => setScreenShareRequestedBy(null)}
                onMessageSent={(msg) =>
                  setLabHelpMessages((prev) => [...prev.filter((m) => m.id !== msg.id), msg].slice(-30))
                }
              />

              <button
                type="button"
                onClick={toggleShareFullscreen}
                className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 shadow-xs"
                title="تكبير لملء الشاشة بالكامل"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>تكبير</span>
              </button>

              <button
                type="button"
                onClick={() => setIsShareMinimized(true)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950/50 border border-slate-200 dark:border-slate-700 hover:border-rose-300 text-slate-700 dark:text-slate-200 hover:text-rose-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                title="العودة المؤقتة لشاشة المعمل مع استمرار إمكانية الرجوع للبث"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>عودة للمعمل</span>
              </button>
            </div>
          </div>
        )}

        {/* Bright Borderless Live Presentation Stage — ZERO Black Bars! */}
        <div
          className={`relative flex-1 min-h-0 bg-slate-100 dark:bg-slate-950 ${
            shareFitMode === 'fit_width' || shareZoom > 100
              ? 'overflow-auto flex items-start justify-center p-2 sm:p-3'
              : 'overflow-hidden flex items-center justify-center p-1.5 sm:p-3'
          } ${isShareFullscreen ? 'cursor-default' : 'cursor-zoom-in'}`}
          onDoubleClick={() => {
            if (!canStudentAnnotate || studentShareTool === 'none') toggleShareFullscreen();
          }}
          onWheel={(e) => {
            if (e.ctrlKey || e.metaKey) {
              e.preventDefault();
              setShareZoom((z) => {
                const next = e.deltaY < 0 ? z + 20 : z - 20;
                return Math.max(75, Math.min(300, Math.round(next / 5) * 5));
              });
            }
          }}
        >
          <div
            className={
              shareFitMode === 'fit_width' || shareZoom > 100
                ? 'relative inline-block shrink-0 rounded-2xl overflow-hidden bg-white shadow-xl border border-slate-200/90 dark:border-slate-800'
                : 'relative inline-flex items-center justify-center max-w-full max-h-full rounded-2xl overflow-hidden bg-white shadow-xl border border-slate-200/90 dark:border-slate-800'
            }
            style={
              shareFitMode === 'fit_width' || shareZoom > 100
                ? { width: `${shareZoom}%`, maxWidth: 'none' }
                : undefined
            }
          >
            {webrtcStream ? (
              <>
                <video
                  ref={attachWebrtcVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className={
                    shareFitMode === 'fit_width' || shareZoom > 100
                      ? 'w-full h-auto block select-none'
                      : 'max-w-full max-h-full w-auto h-auto block select-none'
                  }
                />
                <span className="absolute top-2 left-2 z-20 px-2 py-0.5 rounded-md bg-emerald-600/90 text-white text-[10px] font-black pointer-events-none">
                  WebRTC HD
                </span>
              </>
            ) : (
              <img
                src={liveScreenFrame}
                alt={liveScreenState.title || sourceLabel}
                className={
                  shareFitMode === 'fit_width' || shareZoom > 100
                    ? 'w-full h-auto block select-none'
                    : 'max-w-full max-h-full w-auto h-auto block select-none'
                }
              />
            )}

            {/* Student Annotation Canvas & Study Stickers — STRICTLY LOCKED unless Trainer unlocks Study Mode / allowStudentAnnotations */}
            <canvas
              ref={studentAnnoCanvasRef}
              className={`absolute inset-0 w-full h-full z-10 ${
                canStudentAnnotate && (studentShareTool === 'pen' || studentShareTool === 'eraser')
                  ? 'pointer-events-auto cursor-crosshair touch-none'
                  : canStudentAnnotate && studentShareTool === 'sticker'
                  ? 'pointer-events-auto cursor-copy touch-none'
                  : canStudentAnnotate && studentShareTool === 'laser'
                  ? 'pointer-events-auto cursor-none touch-none'
                  : 'pointer-events-none'
              }`}
              onPointerDown={(e) => {
                if (!canStudentAnnotate) return;
                const canvas = studentAnnoCanvasRef.current;
                if (!canvas) return;
                const rect = canvas.getBoundingClientRect();
                if (studentShareTool === 'sticker') {
                  const nx = Math.max(2, Math.min(98, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
                  const ny = Math.max(2, Math.min(98, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100));
                  const key = studentAnnoSlideKeyRef.current;
                  setStudentShareStickers((prev) => {
                    const next = [
                      ...prev,
                      { id: `stk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, emoji: studentActiveSticker, x: nx, y: ny }
                    ];
                    if (key) studentStickersBySlideRef.current[key] = next;
                    return next;
                  });
                  return;
                }
                if (studentShareTool !== 'pen' && studentShareTool !== 'eraser') return;
                if (canvas.width !== Math.round(rect.width) || canvas.height !== Math.round(rect.height)) {
                  const snapshot = canvas.toDataURL();
                  canvas.width = Math.max(1, Math.round(rect.width));
                  canvas.height = Math.max(1, Math.round(rect.height));
                  const img = new Image();
                  img.onload = () => canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
                  img.src = snapshot;
                }
                const ctx = canvas.getContext('2d');
                if (!ctx) return;
                studentAnnoDrawingRef.current = true;
                ctx.beginPath();
                if (studentShareTool === 'eraser') {
                  ctx.globalCompositeOperation = 'destination-out';
                  ctx.strokeStyle = 'rgba(0,0,0,1)';
                  ctx.lineWidth = 18;
                } else {
                  ctx.globalCompositeOperation = 'source-over';
                  ctx.strokeStyle = studentInkColor;
                  ctx.lineWidth = 3.5;
                }
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
                (e.currentTarget as HTMLCanvasElement).setPointerCapture?.(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!canStudentAnnotate) return;
                const canvas = studentAnnoCanvasRef.current;
                if (!canvas) return;
                const rect = canvas.getBoundingClientRect();
                if (studentShareTool === 'laser') {
                  setLocalStudentLaser({
                    x: Math.max(0, Math.min(100, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100)),
                    y: Math.max(0, Math.min(100, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100))
                  });
                  return;
                }
                if ((studentShareTool !== 'pen' && studentShareTool !== 'eraser') || !studentAnnoDrawingRef.current) return;
                const ctx = canvas.getContext('2d');
                if (!ctx) return;
                ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
                ctx.stroke();
              }}
              onPointerUp={() => {
                studentAnnoDrawingRef.current = false;
                const canvas = studentAnnoCanvasRef.current;
                if (canvas) {
                  const ctx = canvas.getContext('2d');
                  if (ctx) ctx.globalCompositeOperation = 'source-over';
                }
              }}
              onPointerLeave={() => {
                studentAnnoDrawingRef.current = false;
                const canvas = studentAnnoCanvasRef.current;
                if (canvas) {
                  const ctx = canvas.getContext('2d');
                  if (ctx) ctx.globalCompositeOperation = 'source-over';
                }
                if (studentShareTool === 'laser') setLocalStudentLaser(null);
              }}
            />

            {/* Per-Slide Study Stickers Layer */}
            {studentShareStickers.map((stk) => (
              <button
                key={stk.id}
                type="button"
                disabled={!canStudentAnnotate}
                onClick={() => {
                  if (!canStudentAnnotate || (studentShareTool !== 'eraser' && studentShareTool !== 'sticker')) return;
                  const key = studentAnnoSlideKeyRef.current;
                  setStudentShareStickers((prev) => {
                    const next = prev.filter((item) => item.id !== stk.id);
                    if (key) studentStickersBySlideRef.current[key] = next;
                    return next;
                  });
                }}
                style={{ left: `${stk.x}%`, top: `${stk.y}%` }}
                title={canStudentAnnotate ? 'اضغط بالاستيكر أو الممحاة لإزالة الستيكر' : undefined}
                className={`absolute -translate-x-1/2 -translate-y-1/2 z-15 text-2xl sm:text-3xl select-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)] transition-transform ${
                  canStudentAnnotate && (studentShareTool === 'sticker' || studentShareTool === 'eraser')
                    ? 'pointer-events-auto hover:scale-125 cursor-pointer'
                    : 'pointer-events-none'
                }`}
              >
                {stk.emoji}
              </button>
            ))}

            {liveScreenLaser && (
              liveScreenLaser.mode === 'spotlight' ? (
                <div
                  className="absolute pointer-events-none z-20 -translate-x-1/2 -translate-y-1/2 w-24 h-24 sm:w-32 sm:h-32 rounded-full border-4 border-amber-400 bg-amber-300/15 shadow-[0_0_40px_12px_rgba(251,191,36,0.55)] transition-all duration-75"
                  style={{ left: `${liveScreenLaser.x}%`, top: `${liveScreenLaser.y}%` }}
                />
              ) : liveScreenLaser.mode === 'cursor' ? (
                <div
                  className="absolute pointer-events-none z-20 -translate-x-1/4 -translate-y-1/4 transition-all duration-75"
                  style={{ left: `${liveScreenLaser.x}%`, top: `${liveScreenLaser.y}%` }}
                >
                  {liveScreenLaser.clicking && (
                    <span className="absolute -inset-3 rounded-full border-2 border-sky-400 animate-ping" />
                  )}
                  <svg width="26" height="26" viewBox="0 0 24 24" className="drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
                    <path
                      d="M4 2L20 11L12.5 13L9.5 21L4 2Z"
                      fill="#38bdf8"
                      stroke="#ffffff"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              ) : (
                <div
                  className="absolute pointer-events-none z-20 -translate-x-1/2 -translate-y-1/2 transition-all duration-75"
                  style={{ left: `${liveScreenLaser.x}%`, top: `${liveScreenLaser.y}%` }}
                >
                  {liveScreenLaser.clicking && (
                    <span className="absolute -inset-3 rounded-full border-2 border-rose-300 animate-ping" />
                  )}
                  <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-rose-500 ring-2 ring-white shadow-[0_0_20px_7px_rgba(244,63,94,0.95)]" />
                </div>
              )
            )}

            {canStudentAnnotate && studentShareTool === 'laser' && localStudentLaser && (
              <div
                className="absolute pointer-events-none z-20 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-amber-400 ring-2 ring-rose-500 shadow-[0_0_18px_6px_rgba(251,191,36,0.95)]"
                style={{ left: `${localStudentLaser.x}%`, top: `${localStudentLaser.y}%` }}
              />
            )}
          </div>
        </div>

        {/* Clean Day-Mode Docked Bottom Bar: Zoom/Fit + Study Mode Student Drawing & Sticker Tools */}
        <div className="min-h-11 py-1 px-3 sm:px-4 bg-white/95 dark:bg-slate-900/95 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap shrink-0">
          {/* Left: Student Study Mode Tools (ONLY visible when trainer unlocks Study Mode / allowStudentAnnotations) */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {canStudentAnnotate ? (
              <>
                <span className="px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 text-[10px] font-black border border-emerald-200 dark:border-emerald-800">
                  📚 وضع المذاكرة
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStudentShareTool((t) => (t === 'pen' ? 'none' : 'pen'));
                    setLocalStudentLaser(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors border ${
                    studentShareTool === 'pen'
                      ? 'bg-amber-400 border-amber-500 text-slate-950'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                  title="قلم للرسم والتوضيح على البث"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>قلم</span>
                </button>
                {studentShareTool === 'pen' && (
                  <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    {['#f59e0b', '#2563eb', '#10b981', '#ef4444'].map((clr) => (
                      <button
                        key={clr}
                        type="button"
                        onClick={() => setStudentInkColor(clr)}
                        className={`w-4 h-4 rounded-full border-2 cursor-pointer transition-transform ${
                          studentInkColor === clr ? 'border-slate-900 dark:border-white scale-115' : 'border-transparent opacity-75'
                        }`}
                        style={{ backgroundColor: clr }}
                        title="اختيار لون القلم"
                      />
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setStudentShareTool((t) => (t === 'sticker' ? 'none' : 'sticker'));
                    setLocalStudentLaser(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors border ${
                    studentShareTool === 'sticker'
                      ? 'bg-violet-600 border-violet-600 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                  title="إضافة ستيكر تذكاري على الشريحة"
                >
                  <Smile className="w-3.5 h-3.5" />
                  <span>ستيكر</span>
                </button>
                {studentShareTool === 'sticker' && (
                  <div className="flex items-center gap-0.5 px-1 py-0.5 rounded-lg bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800">
                    {['⭐', '🏆', '📌', '✅', '💡', '🎯', '🔥', '👏'].map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setStudentActiveSticker(em)}
                        className={`w-6 h-6 rounded-md text-sm flex items-center justify-center cursor-pointer ${
                          studentActiveSticker === em ? 'bg-violet-600 text-white scale-110' : 'hover:bg-violet-200/60'
                        }`}
                        title={`اختيار ستيكر ${em}`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setStudentShareTool((t) => (t === 'eraser' ? 'none' : 'eraser'));
                    setLocalStudentLaser(null);
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors border ${
                    studentShareTool === 'eraser'
                      ? 'bg-rose-500 border-rose-600 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                  title="ممحاة للخط أو الستيكر"
                >
                  <Eraser className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudentShareTool((t) => (t === 'laser' ? 'none' : 'laser'));
                    setLocalStudentLaser(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors border ${
                    studentShareTool === 'laser'
                      ? 'bg-rose-500 border-rose-600 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                  title="ليزر للإشارة على الشاشة"
                >
                  <CircleDot className="w-3.5 h-3.5" />
                  <span>ليزر</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const canvas = studentAnnoCanvasRef.current;
                    if (canvas) {
                      canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
                    }
                    setStudentShareStickers([]);
                    delete studentAnnoBySlideRef.current[studentAnnoSlideKeyRef.current];
                    delete studentStickersBySlideRef.current[studentAnnoSlideKeyRef.current];
                  }}
                  className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950/50 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-200 hover:text-rose-600 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  title="مسح الرسم والستيكر"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>وضع المشاهدة المباشرة</span>
              </span>
            )}
          </div>

          {/* Right: Clean Day-Mode Zoom & Fit Controls */}
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-1 py-0.5">
              <button
                type="button"
                onClick={() => setShareZoom((z) => Math.max(75, z - 25))}
                className="p-1 hover:bg-white dark:hover:bg-slate-700 rounded text-slate-700 dark:text-slate-200 cursor-pointer"
                title="تصغير الشريحة"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => { setShareZoom(100); setShareFitMode('fit_screen'); }}
                className="text-[11px] font-mono font-black px-1.5 min-w-[40px] text-center text-indigo-700 dark:text-amber-300 cursor-pointer tabular-nums"
                title="إعادة الحجم الطبيعي 100%"
              >
                {shareZoom}%
              </button>
              <button
                type="button"
                onClick={() => setShareZoom((z) => Math.min(300, z + 25))}
                className="p-1 hover:bg-white dark:hover:bg-slate-700 rounded text-slate-700 dark:text-slate-200 cursor-pointer"
                title="تكبير الشريحة"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShareFitMode((m) => (m === 'fit_width' ? 'fit_screen' : 'fit_width'))}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer whitespace-nowrap transition-colors border ${
                shareFitMode === 'fit_width'
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
              title="التبديل بين احتواء العرض واحتواء الشاشة"
            >
              {shareFitMode === 'fit_width' ? 'احتواء العرض' : 'ملء الشاشة'}
            </button>
          </div>
        </div>

        {/* Item 6: lightweight floating live-question panel — never covers the shared slide/PPT/PDF */}
        {!nagahHootState?.isActive && activeQuestion && !activeQuestion.closed && !submittedAnswer && (
          <div className="fixed inset-x-2 bottom-2 sm:inset-x-auto sm:right-3 sm:bottom-3 z-[240] pointer-events-none flex justify-center sm:justify-end" dir="rtl">
            <div className="pointer-events-auto w-full sm:w-[380px] max-h-[68vh] overflow-y-auto bg-white/98 dark:bg-slate-900/98 text-slate-900 dark:text-white border-2 border-amber-300 dark:border-amber-500/50 rounded-2xl p-3.5 sm:p-4 shadow-2xl space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                    <Zap className="w-4 h-4 fill-slate-950" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black">سؤال مباشر من المدرب</h2>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">اختر الإجابة دون مغادرة الشرح</p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-extrabold tabular-nums">
                  {studentCode}
                </span>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-center space-y-2">
                {activeQuestion.questionImage && (
                  <img
                    src={activeQuestion.questionImage}
                    alt="توضيح السؤال"
                    className="max-h-32 mx-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white object-contain"
                  />
                )}
                {activeQuestion.questionText ? (
                  <p className="text-sm sm:text-base font-extrabold leading-relaxed text-balance whitespace-pre-wrap break-words">
                    {activeQuestion.questionText}
                  </p>
                ) : (
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    اختر الإجابة الصحيحة من الاختيارات بالأسفل
                  </p>
                )}
              </div>

              <div className={`grid gap-2 ${activeQuestion.type === 'true_false' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {(activeQuestion.options || []).map((opt) => {
                  const isPicked = submittedAnswer === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      disabled={isSubmittingAnswer || activeQuestion.closed}
                      onClick={() => handleAnswerSubmit(opt.key)}
                      className={`relative p-2.5 sm:p-3 rounded-xl font-extrabold text-xs sm:text-sm transition-transform active:scale-[0.98] flex items-center justify-center gap-1.5 cursor-pointer shadow-md hover:brightness-110 break-words ${opt.color} text-white`}
                    >
                      {isPicked && (
                        <span
                          aria-label="اختيارك الحالي"
                          className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-white/85 pointer-events-none"
                        />
                      )}
                      <span className="w-6 h-6 rounded-md bg-black/20 flex items-center justify-center text-xs font-mono font-black shrink-0">
                        {opt.key}
                      </span>
                      <span className="text-balance">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-center text-[11px] font-bold text-slate-500 dark:text-slate-400">
                يمكنك تغيير إجابتك بالضغط على خيار آخر قبل إغلاق السؤال
              </p>
            </div>
          </div>
        )}
        {renderLabSetupModal()}
      </div>
    );
  }

  // NORMAL LAB VIEW (Shown automatically when trainer is NOT sharing screen):
  // Fixed top header (with Timer, Check-in, Rank, Help/Hand/Screen, Stars) + Active Broadcasts + النجاح بوك right underneath!
  const headerRemaining = computeRemainingSessionInfo(lectureWindow, nowTickMs);
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans" dir="rtl">
      {/* Rock-Solid Fixed Top Bar: Student Info + Session Timer & Check-in + Rank Badge + LAN Help/Raise-Hand/Screen Share + Stars + Logout */}
      <header className="fixed top-0 inset-x-0 z-50 w-full border-b border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xs">
        <div className="w-full max-w-[1920px] mx-auto px-2.5 sm:px-5 xl:px-7 h-14 flex items-center justify-between gap-2 sm:gap-3">
          {/* Student identity + optional Home logo badge */}
          <div className="flex items-center gap-2 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="relative group shrink-0 cursor-pointer focus:outline-none"
                title="الرجوع للصفحة الرئيسية"
                aria-label="الرجوع للصفحة الرئيسية"
              >
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white p-0.5 border border-amber-300/80 shadow-xs overflow-hidden flex items-center justify-center">
                  <img src="/logo.png" alt="النجاح للتدريب والاستشارات" className="w-full h-full object-contain rounded-full" />
                </div>
                <span className="absolute -bottom-0.5 -left-0.5 w-3.5 h-3.5 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border border-white dark:border-slate-900 flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform">
                  <Home className="w-2 h-2" />
                </span>
              </button>
            )}
            <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden ring-2 ring-amber-400/70">
              <span>{studentName[0] || 'ط'}</span>
              {studentPhoto && (
                <img
                  src={studentPhoto}
                  alt={studentName}
                  onError={handleTraineePhotoError}
                  className="absolute inset-0 w-full h-full object-cover rounded-full"
                />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">{studentName}</div>
                {currentTrainee?.isSandboxTest && (
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/40 text-rose-700 dark:text-rose-300 text-[9px] font-black shrink-0">
                    Test Sandbox
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">
                <span className="tabular-nums font-bold">{studentCode}</span>
                {checkInTime && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold whitespace-nowrap" title="وقت تسجيل الحضور">
                      حضور {checkInTime}
                    </span>
                  </>
                )}
                {traineeGroup?.name && (
                  <>
                    <span aria-hidden="true" className="hidden lg:inline">·</span>
                    <span className="truncate hidden lg:inline">{traineeGroup.name}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Center: Stars + Student Rank + Session Countdown */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <div
              className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white tabular-nums px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30"
              title="مجموع نجومك ونقاطك"
            >
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
              <span>{currentPoints}</span>
            </div>

            {studentRank && (
              <div
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-gradient-to-l from-amber-500/15 to-yellow-500/10 border border-amber-300/80 dark:border-amber-500/40 text-amber-900 dark:text-amber-200 text-xs font-black"
                title={`ترتيبك الآن رقم ${studentRank.rank} من ${studentRank.totalPeers} في ${studentRank.groupName || 'مجموعتك'}`}
              >
                <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center text-[11px] font-black shadow-xs">
                  {studentRank.rank}
                </span>
                <span className="hidden xl:inline text-[11px]">
                  ترتيبك #{studentRank.rank}/{studentRank.totalPeers}
                </span>
                <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              </div>
            )}

            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-black tabular-nums ${
                headerRemaining.isUrgent
                  ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 animate-pulse'
                  : headerRemaining.isWarning
                  ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-300'
                  : 'bg-sky-50 dark:bg-sky-500/15 border-sky-200 dark:border-sky-500/30 text-sky-800 dark:text-sky-300'
              }`}
              title={
                dailyQuota && Number.isFinite(dailyQuota.dailyMinutesBudget)
                  ? `الوقت المتبقي على نهاية الحصة — رصيد اليوم: ${dailyQuota.remainingMinutes}/${dailyQuota.dailyMinutesBudget} د`
                  : 'الوقت المتبقي على نهاية الحصة'
              }
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[10px] font-bold opacity-80 hidden lg:inline">متبقي</span>
              <span className="font-mono" dir="ltr">{headerRemaining.text}</span>
              {dailyQuota && Number.isFinite(dailyQuota.dailyMinutesBudget) && (
                <span className="hidden xl:inline text-[10px] font-bold opacity-80 border-r border-current/25 pr-1.5 mr-0.5 tabular-nums">
                  {dailyQuota.remainingMinutes} د
                </span>
              )}
            </div>
          </div>

          {/* Left: Zero-Firestore LAN Help Bar + Notifications Bell + Local/Cloud Badge + Refresh + Logout */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LabStudentHelpBar
              studentCode={String(studentCode)}
              studentName={studentName}
              wsConnected={wsConnected}
              sendWs={(ev, payload) => wsConnRef.current?.send(ev, payload) || false}
              handRaised={handRaised}
              onHandRaisedChange={setHandRaised}
              messages={labHelpMessages}
              screenShareRequestedBy={screenShareRequestedBy}
              onDismissScreenRequest={() => setScreenShareRequestedBy(null)}
              onMessageSent={(msg) =>
                setLabHelpMessages((prev) => [...prev.filter((m) => m.id !== msg.id), msg].slice(-30))
              }
            />

            {(() => {
              const trainerMsgs = labHelpMessages.filter((m) => m.fromRole === 'trainer');
              const totalAlerts = trainerMsgs.length + sharedFilesHistory.length + sharedLinksHistory.length;
              const unreadAlerts = Math.max(0, totalAlerts - seenKioskNotifCount);
              return (
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setShowKioskNotifs((v) => !v);
                      setSeenKioskNotifCount(totalAlerts);
                    }}
                    className="relative p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 cursor-pointer transition-colors"
                    title="إشعارات المعمل والمدرب"
                    aria-label="الإشعارات"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadAlerts > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center tabular-nums">
                        {unreadAlerts > 9 ? '9+' : unreadAlerts}
                      </span>
                    )}
                  </button>
                  {showKioskNotifs && (
                    <>
                      <div className="fixed inset-0 z-[90]" onClick={() => setShowKioskNotifs(false)} aria-hidden="true" />
                      <div className="fixed top-14 left-3 right-3 sm:absolute sm:top-full sm:left-0 sm:right-auto sm:mt-2 sm:w-80 z-[100] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl p-3 space-y-2 text-right">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                          <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                            <Bell className="w-3.5 h-3.5 text-emerald-600" />
                            <span>إشعارات المعمل ({totalAlerts})</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowKioskNotifs(false)}
                            className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="max-h-64 overflow-y-auto space-y-1.5 text-[11px]">
                          {totalAlerts === 0 ? (
                            <p className="text-slate-500 dark:text-slate-400 text-center py-4">لا توجد إشعارات من المدرب حالياً</p>
                          ) : (
                            <>
                              {trainerMsgs.slice().reverse().slice(0, 10).map((m, idx) => (
                                <div key={m.id || idx} className="p-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50">
                                  <div className="font-black text-emerald-800 dark:text-emerald-300 text-[10px]">رسالة من المدرب</div>
                                  <p className="text-slate-800 dark:text-slate-100 mt-0.5 leading-relaxed">{m.text}</p>
                                </div>
                              ))}
                              {sharedFilesHistory.slice(0, 5).map((f, idx) => (
                                <button
                                  key={f.id || idx}
                                  type="button"
                                  onClick={() => {
                                    openFileItem(f);
                                    setShowKioskNotifs(false);
                                  }}
                                  className="w-full p-2 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-800/50 text-right flex items-center justify-between gap-2 cursor-pointer"
                                >
                                  <span className="truncate font-bold text-slate-800 dark:text-slate-100">ملف مرسل: {f.fileName}</span>
                                  <FileText className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                </button>
                              ))}
                              {sharedLinksHistory.slice(0, 5).map((l, idx) => (
                                <a
                                  key={`${l.url}-${idx}`}
                                  href={l.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => setShowKioskNotifs(false)}
                                  className="p-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 flex items-center justify-between gap-2"
                                >
                                  <span className="truncate font-bold text-slate-800 dark:text-slate-100">رابط مرسل: {l.title || 'رابط تعليمي'}</span>
                                  <Link2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                </a>
                              ))}
                            </>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })()}

            {(() => {
              const host = typeof window !== 'undefined' ? window.location.hostname || '' : '';
              const isLan = /^(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.|nagah\.local)/i.test(host);
              return (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl border text-[11px] font-black whitespace-nowrap shrink-0 ${
                    isLan
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                      : 'bg-sky-50 dark:bg-sky-500/15 border-sky-300 dark:border-sky-500/40 text-sky-800 dark:text-sky-300'
                  }`}
                  title={isLan ? `متصل بالسيرفر المحلي (${host})` : `متصل بالسحابة (${host})`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${isLan ? 'bg-emerald-500 animate-pulse' : 'bg-sky-500'}`} />
                  <span>{isLan ? 'محلي' : 'سحابة'}</span>
                </span>
              );
            })()}
            <button
              type="button"
              onClick={handleRefreshStats}
              className="hidden sm:flex p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              title="تحديث النقاط والحالة"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl text-xs font-bold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              title="تسجيل الخروج"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden lg:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Fixed Live Trainer Broadcast Notification Dock (stays pinned right under the fixed top bar while student scrolls) */}
      {(() => {
        const hasScreenShareDock = Boolean(liveScreenState?.isSharing && liveScreenFrame && isShareMinimized);
        const hasNagahHootDock = Boolean(nagahHootState?.isActive && !isNagahHootOpen);
        const hasExtActivityDock = Boolean(activeExternalActivity);
        const hasQuestionDock = Boolean(!nagahHootState?.isActive && activeQuestion && !activeQuestion.closed);
        const hasFileDock = Boolean(pushedFile || sharedFilesHistory.length > 0);
        const hasLinkDock = Boolean(pushedUrl?.url || sharedLinksHistory.length > 0);
        const hasAnyDock = hasScreenShareDock || hasNagahHootDock || hasExtActivityDock || hasQuestionDock || hasFileDock || hasLinkDock;
        if (!hasAnyDock) return null;
        const latestFile = pushedFile || sharedFilesHistory[0] || null;
        const latestLink = (pushedUrl?.url ? pushedUrl : sharedLinksHistory[0]) || null;
        return (
          <div className="fixed top-14 inset-x-0 z-40 bg-slate-900/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-amber-400/40 text-white shadow-md">
            <div className="w-full max-w-[1920px] mx-auto px-2.5 sm:px-5 xl:px-7 py-1.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
              <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-300 shrink-0 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                بث مباشر من المدرب:
              </span>

              {hasScreenShareDock && (
                <button
                  type="button"
                  onClick={() => setIsShareMinimized(false)}
                  className="px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-[11px] font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
                >
                  <span>📺</span>
                  <span>العودة للسبورة / البث المباشر</span>
                </button>
              )}

              {hasNagahHootDock && (
                <button
                  type="button"
                  onClick={() => setIsNagahHootOpen(true)}
                  className="px-3 py-1 rounded-lg bg-gradient-to-l from-fuchsia-600 to-indigo-600 hover:brightness-110 text-white text-[11px] font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
                >
                  <span>⚡</span>
                  <span>{nagahHootState?.title || 'نجاح هوت'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px]">ادخل الآن</span>
                </button>
              )}

              {hasExtActivityDock && activeExternalActivity && (
                activeExternalActivity.platform === 'NagahExam' || activeExternalActivity.examId ? (
                  <button
                    type="button"
                    onClick={() => activeExternalActivity.examId && openLabExam(activeExternalActivity.examId)}
                    className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>📝</span>
                    <span>{activeExternalActivity.title || 'اختبار إلكتروني'}</span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px]">ابدأ</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      copyNameWithNotice(studentEnglishName, `تم نسخ اسمك الإنجليزي (${studentEnglishName}) تلقائياً — الصقه (Ctrl+V) عند الدخول!`);
                      handleJoinExternalActivity(activeExternalActivity);
                      setIsEmbeddedGameOpen(true);
                    }}
                    className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>🎮</span>
                    <span>{activeExternalActivity.title || activeExternalActivity.platform || 'نشاط تفاعلي'}</span>
                    {activeExternalActivity.gamePin && <span className="font-mono">({activeExternalActivity.gamePin})</span>}
                  </button>
                )
              )}

              {hasQuestionDock && (
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Zap className="w-3 h-3 fill-amber-300 text-amber-300" />
                  <span>سؤال مباشر مفتوح — جاوب الآن</span>
                </button>
              )}

              {latestFile && (
                <button
                  type="button"
                  onClick={() => openFileItem(latestFile)}
                  className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FileText className="w-3.5 h-3.5 text-sky-300" />
                  <span className="max-w-[160px] truncate">{latestFile.fileName || 'ملف مرسل'}</span>
                </button>
              )}

              {latestLink?.url && (
                <a
                  href={latestLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400/40 text-emerald-100 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span className="max-w-[150px] truncate">{latestLink.title || 'رابط تعليمي'}</span>
                </a>
              )}
            </div>
          </div>
        );
      })()}

      <main
        className={`flex-1 w-full max-w-[1920px] mx-auto px-2.5 sm:px-5 xl:px-7 pb-20 ${
          (nagahHootState?.isActive && !isNagahHootOpen) ||
          activeExternalActivity ||
          (!nagahHootState?.isActive && activeQuestion && !activeQuestion.closed) ||
          pushedFile ||
          pushedUrl?.url ||
          sharedFilesHistory.length > 0 ||
          sharedLinksHistory.length > 0
            ? 'pt-[6.75rem]'
            : 'pt-[4rem]'
        }`}
      >
        <div
          className={`grid grid-cols-1 gap-3.5 items-start transition-all duration-200 ${
            labSidebarCollapsed
              ? 'lg:grid-cols-[60px_minmax(0,1fr)]'
              : 'lg:grid-cols-[225px_minmax(0,1fr)]'
          }`}
        >
          {/* RIGHT SIDEBAR (RTL col 1): Compact Sticky Collapsible Hub Navigation + Lab Files/Links + Offline Storage */}
          {(() => {
            const sidebarAssignments = labAssignments.filter(
              (a) => !activeExternalActivity || (a.id !== activeExternalActivity.id && a.gamePin !== activeExternalActivity.gamePin)
            );
            const totalSharedLabItems = sharedFilesHistory.length + sharedLinksHistory.length;
            return (
              <aside
                className="hidden lg:flex flex-col gap-2 lg:sticky lg:top-[4.25rem] max-h-[calc(100dvh-5rem)] overflow-y-auto overflow-x-hidden min-w-0 pl-0.5 [scrollbar-width:thin]"
                aria-label="قائمة التنقل في المعمل"
              >
                {/* Collapse / Expand Toggle Header (matches Desktop slim icon rail) */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-1.5 shadow-xs flex flex-col gap-1.5">
                  <div className={`flex items-center ${labSidebarCollapsed ? 'justify-center' : 'justify-between px-1.5'} pt-0.5`}>
                    {!labSidebarCollapsed && (
                      <span className="text-[10.5px] font-black text-slate-500 dark:text-slate-400 truncate">
                        قائمة المعمل
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={toggleLabSidebarCollapsed}
                      title={labSidebarCollapsed ? 'إظهار القائمة الجانبية' : 'تصغير القائمة لأيقونات فقط'}
                      aria-label={labSidebarCollapsed ? 'إظهار القائمة الجانبية' : 'تصغير القائمة لأيقونات فقط'}
                      className="w-7 h-7 rounded-xl bg-slate-100 hover:bg-amber-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center border border-slate-200/80 dark:border-slate-700 cursor-pointer transition-colors shrink-0"
                    >
                      {labSidebarCollapsed ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </button>
                  </div>

                  <nav className="space-y-1" aria-label="تبويبات المعمل">
                    {([
                      {
                        id: 'feed',
                        label: 'النجاح بوك',
                        icon: Home,
                        count: undefined,
                        activeCls: 'bg-gradient-to-b from-amber-300 via-amber-400 to-orange-400 text-slate-950 border-amber-500/80 shadow-xs',
                        idleCls: 'bg-gradient-to-b from-amber-50/90 to-yellow-50/70 hover:from-amber-100 hover:to-yellow-100 dark:from-amber-500/15 dark:to-sky-500/10 text-amber-900 dark:text-amber-200 border-amber-200/80 dark:border-amber-400/30'
                      },
                      {
                        id: 'books',
                        label: 'الكتب والملخصات',
                        icon: BookOpen,
                        count: hubSummary.books,
                        activeCls: 'bg-gradient-to-b from-sky-500 to-blue-600 text-white border-sky-600 shadow-xs',
                        idleCls: 'bg-sky-50/70 hover:bg-sky-100 dark:bg-sky-500/10 text-sky-800 dark:text-sky-200 border-sky-200/70 dark:border-sky-500/25'
                      },
                      {
                        id: 'exams',
                        label: 'الاختبارات ونتائجي',
                        icon: FileCheck2,
                        count: hubSummary.exams,
                        activeCls: 'bg-gradient-to-b from-violet-500 to-purple-600 text-white border-violet-600 shadow-xs',
                        idleCls: 'bg-violet-50/70 hover:bg-violet-100 dark:bg-violet-500/10 text-violet-800 dark:text-violet-200 border-violet-200/70 dark:border-violet-500/25'
                      },
                      {
                        id: 'certificates',
                        label: 'شهاداتي',
                        icon: Award,
                        count: hubSummary.certificates,
                        activeCls: 'bg-gradient-to-b from-teal-500 to-emerald-600 text-white border-teal-600 shadow-xs',
                        idleCls: 'bg-teal-50/70 hover:bg-teal-100 dark:bg-teal-500/10 text-teal-800 dark:text-teal-200 border-teal-200/70 dark:border-teal-500/25'
                      },
                      {
                        id: 'badges',
                        label: 'أوسمتي ونقاطي',
                        icon: Trophy,
                        count: hubSummary.badges,
                        activeCls: 'bg-gradient-to-b from-rose-500 to-pink-600 text-white border-rose-600 shadow-xs',
                        idleCls: 'bg-rose-50/70 hover:bg-rose-100 dark:bg-rose-500/10 text-rose-800 dark:text-rose-200 border-rose-200/70 dark:border-rose-500/25'
                      }
                    ] as Array<{ id: StudentLabWorkspaceTab; label: string; icon: React.ElementType; count?: number; activeCls: string; idleCls: string }>).map((item) => {
                      const Icon = item.icon;
                      const active = labWorkspaceTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          title={labSidebarCollapsed ? item.label : undefined}
                          aria-label={item.label}
                          onClick={() => setLabWorkspaceTab(item.id)}
                          className={`portal-tab-3d relative w-full rounded-xl text-xs font-black border flex items-center transition-all cursor-pointer ${
                            labSidebarCollapsed ? 'justify-center p-2.5' : 'justify-between gap-2 px-2.5 py-2'
                          } ${active ? item.activeCls : item.idleCls}`}
                        >
                          <span className={`flex items-center ${labSidebarCollapsed ? 'justify-center' : 'gap-2 min-w-0'}`}>
                            <Icon className="w-4 h-4 shrink-0" />
                            {!labSidebarCollapsed && <span className="truncate">{item.label}</span>}
                          </span>
                          {typeof item.count === 'number' && item.count > 0 && (
                            labSidebarCollapsed ? (
                              <span className="absolute -top-1 -left-1 min-w-[16px] h-[16px] px-1 rounded-full bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950 text-[9px] font-mono font-black flex items-center justify-center border border-white dark:border-slate-900 leading-none">
                                {item.count > 99 ? '99+' : item.count}
                              </span>
                            ) : (
                              <span
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-black shrink-0 ${
                                  active
                                    ? 'bg-white/20 text-white'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {item.count}
                              </span>
                            )
                          )}
                        </button>
                      );
                    })}
                  </nav>

                  {/* Divider */}
                  <div className="border-t border-slate-100 dark:border-slate-800 my-0.5" />

                  {/* Moved Compact Quick Cards underneath 'أوسمتي ونقاطي' */}
                  {labSidebarCollapsed ? (
                    <div className="flex flex-col items-center gap-1.5 pb-0.5">
                      <button
                        type="button"
                        onClick={toggleLabSidebarCollapsed}
                        title={`ملفات وروابط المعمل (${totalSharedLabItems})`}
                        aria-label={`ملفات وروابط المعمل (${totalSharedLabItems})`}
                        className="relative w-10 h-10 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-200/80 dark:border-sky-500/30 flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <FileText className="w-4 h-4" />
                        {totalSharedLabItems > 0 && (
                          <span className="absolute -top-1 -left-1 min-w-[15px] h-[15px] px-0.5 rounded-full bg-sky-600 text-white text-[9px] font-mono font-black flex items-center justify-center border border-white">
                            {totalSharedLabItems}
                          </span>
                        )}
                      </button>
                      {sidebarAssignments.length > 0 && (
                        <button
                          type="button"
                          onClick={toggleLabSidebarCollapsed}
                          title={`التكليفات النشطة (${sidebarAssignments.length})`}
                          aria-label={`التكليفات النشطة (${sidebarAssignments.length})`}
                          className="relative w-10 h-10 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/30 flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Clock className="w-4 h-4" />
                          <span className="absolute -top-1 -left-1 min-w-[15px] h-[15px] px-0.5 rounded-full bg-amber-500 text-slate-950 text-[9px] font-mono font-black flex items-center justify-center border border-white">
                            {sidebarAssignments.length}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={toggleLabSidebarCollapsed}
                        title="التخزين المحلي بدون إنترنت"
                        aria-label="التخزين المحلي بدون إنترنت"
                        className={`relative w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                          kioskFolderStatus.connected
                            ? 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30'
                            : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 border-slate-200/80 dark:border-slate-700'
                        }`}
                      >
                        <HardDrive className="w-4 h-4" />
                        <span
                          className={`absolute bottom-1 left-1 w-2 h-2 rounded-full border border-white ${
                            wsConnected ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                        />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1.5 px-0.5 pb-0.5">
                      {/* Compact Card 1: ملفات وروابط المعمل */}
                      <section className="bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-2 space-y-1.5">
                        <div className="flex items-center justify-between gap-1.5">
                          <h2 className="text-[11px] font-black text-slate-900 dark:text-white flex items-center gap-1 min-w-0">
                            <FileText className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                            <span className="truncate">ملفات وروابط المعمل</span>
                          </h2>
                          <span className="px-1.5 py-0.2 rounded-md bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 text-[9.5px] font-mono font-black text-slate-600 dark:text-slate-300 shrink-0">
                            {totalSharedLabItems}
                          </span>
                        </div>
                        {totalSharedLabItems === 0 ? (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                            ستظهر هنا الملفات والروابط التي يرسلها المدرب.
                          </p>
                        ) : (
                          <div className="space-y-1.5 max-h-40 overflow-y-auto [scrollbar-width:thin]">
                            {sharedFilesHistory.map((f, idx) => (
                              <div key={f.id || idx} className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <FileText className="w-3 h-3 text-sky-600 dark:text-sky-400 shrink-0" />
                                  <p className="text-[10px] font-bold text-slate-900 dark:text-white truncate flex-1">{f.fileName}</p>
                                </div>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openFileItem(f)}
                                    className="flex-1 px-2 py-0.5 rounded-md bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                                  >
                                    {isPowerPointFile(f) ? <Download className="w-2.5 h-2.5" /> : <BookOpen className="w-2.5 h-2.5" />}
                                    <span>{isPowerPointFile(f) ? 'تحميل' : 'فتح'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoteFileDeleted(f.id, f.fileName)}
                                    title="حذف الملف من جهازي"
                                    aria-label="حذف الملف من جهازي"
                                    className="p-1 rounded-md bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-600 cursor-pointer transition-colors shrink-0"
                                  >
                                    <Trash2 className="w-2.5 h-2.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                            {sharedLinksHistory.map((lnk, idx) => (
                              <div key={`${lnk.url}-${idx}`} className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-1.5">
                                <div className="flex items-center gap-1 min-w-0">
                                  <Link2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                  <p className="text-[10px] font-bold text-slate-900 dark:text-white truncate">{lnk.title || 'رابط تعليمي'}</p>
                                </div>
                                <a
                                  href={lnk.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[9.5px] font-bold whitespace-nowrap shrink-0"
                                >
                                  فتح
                                </a>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>

                      {/* Compact Card 2: التكليفات النشطة (only when present) */}
                      {sidebarAssignments.length > 0 && (
                        <section aria-label="الواجبات والتكليفات النشطة" className="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-500/30 rounded-xl p-2 space-y-1.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <h2 className="text-[11px] font-black text-slate-900 dark:text-white flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              <span>التكليفات النشطة</span>
                            </h2>
                            <span className="text-[9.5px] font-black text-amber-700 dark:text-amber-300">
                              {sidebarAssignments.length}
                            </span>
                          </div>
                          <div className="space-y-1.5 max-h-44 overflow-y-auto [scrollbar-width:thin]">
                            {sidebarAssignments.map((assignment: any) => {
                              const actKey = String(assignment.id || assignment.gamePin);
                              const joinHref = (assignment.platform || '').toLowerCase().includes('kahoot')
                                ? assignment.gamePin
                                  ? `https://kahoot.it/?pin=${assignment.gamePin}`
                                  : 'https://kahoot.it'
                                : assignment.url || 'https://www.classpoint.app';
                              const myEntry = Array.isArray(assignment.participants) && activeStudentCode
                                ? assignment.participants.find((p: any) => String(p.studentCode).toUpperCase() === String(activeStudentCode).toUpperCase())
                                : null;
                              const hoursLeft = assignment.expiresAt
                                ? Math.max(1, Math.ceil((Number(assignment.expiresAt) - Date.now()) / (60 * 60 * 1000)))
                                : null;
                              return (
                                <div key={actKey} className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1">
                                  <div className="flex items-center justify-between gap-1.5">
                                    <div className="min-w-0">
                                      <p className="text-[10px] font-black text-slate-900 dark:text-white truncate">
                                        {assignment.title || `تكليف ${assignment.platform}`}
                                      </p>
                                      {hoursLeft && (
                                        <p className="text-[9.5px] text-slate-500 dark:text-slate-400">متبقي {hoursLeft} س</p>
                                      )}
                                    </div>
                                    <a
                                      href={joinHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => {
                                        copyNameWithNotice(studentEnglishName, `تم نسخ اسمك الإنجليزي (${studentEnglishName})`);
                                        handleJoinExternalActivity(assignment);
                                      }}
                                      className="px-1.5 py-0.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-[9.5px] font-black shrink-0"
                                    >
                                      دخول
                                    </a>
                                  </div>
                                  {activeStudentCode && (
                                    <div className="flex items-center gap-1 flex-wrap pt-1 border-t border-slate-100 dark:border-slate-800">
                                      <input
                                        type="number"
                                        min={0}
                                        placeholder="ن"
                                        value={resultScoreMap[actKey] ?? ''}
                                        onChange={(e) => setResultScoreMap((prev) => ({ ...prev, [actKey]: e.target.value }))}
                                        className="w-11 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-1 py-0.5 text-[9.5px] font-bold text-slate-900 dark:text-white text-center"
                                      />
                                      <input
                                        type="number"
                                        min={1}
                                        placeholder="#"
                                        value={resultRankMap[actKey] ?? ''}
                                        onChange={(e) => setResultRankMap((prev) => ({ ...prev, [actKey]: e.target.value }))}
                                        className="w-10 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-1 py-0.5 text-[9.5px] font-bold text-slate-900 dark:text-white text-center"
                                      />
                                      <button
                                        type="button"
                                        disabled={Boolean(savingResultMap[actKey])}
                                        onClick={() => handleReportActivityResult(assignment)}
                                        className="px-1.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[9.5px] font-bold cursor-pointer"
                                      >
                                        {savingResultMap[actKey] ? '...' : 'حفظ'}
                                      </button>
                                      {(myEntry?.score !== undefined || myEntry?.rank !== undefined) && (
                                        <span className="text-[9.5px] font-bold text-emerald-600 dark:text-emerald-400 w-full">
                                          محفوظ: {myEntry?.rank ? `#${myEntry.rank} ` : ''}{myEntry?.score !== undefined ? `${myEntry.score} ن` : ''}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </section>
                      )}

                      {/* Compact Card 3: التخزين المحلي بدون إنترنت */}
                      <section className="bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-2 space-y-1.5" aria-label="حالة الحفظ المحلي">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[11px] font-black text-slate-900 dark:text-white flex items-center gap-1 min-w-0">
                            <HardDrive className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span className="truncate">التخزين المحلي</span>
                          </span>
                          <Wifi className={`w-3 h-3 shrink-0 ${wsConnected ? 'text-emerald-500' : 'text-amber-500'}`} />
                        </div>
                        <p className="text-[9.5px] text-slate-500 dark:text-slate-400 leading-snug">
                          {sharedFilesHistory.length > 0
                            ? `${sharedFilesHistory.length} ملف محفوظ محلياً بدون إنترنت.`
                            : 'تُحفظ المواد تلقائياً على جهازك دون إنترنت.'}
                        </p>
                        <div className="font-mono text-[9px] text-slate-700 dark:text-slate-300 truncate bg-white dark:bg-slate-900 rounded-md px-1.5 py-1 border border-slate-200/70 dark:border-slate-800" title={buildStructuredPathPreview({ courseName: currentTrainee?.courseName || 'الدورة التدريبية', groupName: traineeGroup?.name || currentTrainee?.groupName || 'المجموعة', studentCode: String(studentCode || activeStudentCode || ''), studentName: studentDisplayName }, undefined, kioskFolderStatus.folderName || 'مجلد الحفظ المحلي')}>
                          {buildStructuredPathPreview(
                            {
                              courseName: currentTrainee?.courseName || 'الدورة التدريبية',
                              groupName: traineeGroup?.name || currentTrainee?.groupName || 'المجموعة',
                              studentCode: String(studentCode || activeStudentCode || ''),
                              studentName: studentDisplayName
                            },
                            undefined,
                            kioskFolderStatus.folderName || 'مجلد الحفظ المحلي'
                          )}
                        </div>
                        {kioskFolderStatus.supported && (
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await pickStudentLocalRootFolder();
                              setWallToast(res.message);
                              window.setTimeout(() => setWallToast(''), 4000);
                              if (res.ok) {
                                const updated = await getStudentLocalFolderStatus();
                                setKioskFolderStatus(updated);
                              }
                            }}
                            className={`w-full px-2 py-1.5 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 border transition-all cursor-pointer ${
                              kioskFolderStatus.connected
                                ? 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                                : 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700'
                            }`}
                          >
                            {kioskFolderStatus.connected ? (
                              <FolderCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                            ) : (
                              <FolderOpen className="w-3 h-3 text-amber-600 shrink-0" />
                            )}
                            <span className="truncate">
                              {kioskFolderStatus.connected
                                ? `مجلد: ${kioskFolderStatus.folderName}`
                                : 'اختيار مجلد الحفظ'}
                            </span>
                          </button>
                        )}
                      </section>
                    </div>
                  )}
                </div>
              </aside>
            );
          })()}

          {/* CENTER STAGE: Live Trainer Banners + Active Hub Workspace + النجاح بوك */}
          <div className="min-w-0 space-y-3">
        {/* Floating Non-Shifting Notification Stack (Top-Left — never pushes page content downward) */}
        <div
          className="fixed top-[68px] left-3 right-3 sm:right-auto sm:left-4 sm:max-w-sm z-[130] pointer-events-none flex flex-col gap-2"
          dir="rtl"
        >
        {trainerReplyToast && (
          <div className="pointer-events-auto bg-emerald-600/95 backdrop-blur-md text-white px-3.5 py-2.5 rounded-2xl shadow-xl border border-emerald-400/50 flex items-center justify-between gap-2 text-xs font-black">
            <span className="truncate">{trainerReplyToast}</span>
            <button
              type="button"
              onClick={() => setTrainerReplyToast('')}
              aria-label="إغلاق"
              className="p-1 rounded-lg hover:bg-white/20 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        {/* Slim Calm Dismissible Session Notice Toast */}
        {sessionNotice && (sessionNotice.action === 'overtime_exam' || sessionNotice.action === 'warn_grace' || (sessionNotice.preEndingSeconds && sessionNotice.preEndingSeconds <= 300)) && (() => {
          const noticeStage =
            sessionNotice.action === 'overtime_exam'
              ? 'overtime_exam'
              : sessionNotice.action === 'warn_grace'
              ? 'warn_grace'
              : 'pre_ending';
          if (kioskNoticeDismissedStage === noticeStage) return null;

          const elapsedSec = Math.max(0, Math.floor((nowTickMs - sessionNotice.receivedAt) / 1000));
          const graceRem = typeof sessionNotice.remainingGraceSeconds === 'number'
            ? Math.max(0, sessionNotice.remainingGraceSeconds - elapsedSec)
            : 0;
          const preRem = typeof sessionNotice.preEndingSeconds === 'number'
            ? Math.max(0, sessionNotice.preEndingSeconds - elapsedSec)
            : 0;
          const formatCountdown = (sec: number) => `${pad2(Math.floor(sec / 60))}:${pad2(sec % 60)}`;

          if (sessionNotice.action === 'overtime_exam') {
            return (
              <div className="pointer-events-auto bg-emerald-50/95 dark:bg-emerald-950/90 backdrop-blur-md border border-emerald-300/90 dark:border-emerald-500/40 text-emerald-950 dark:text-emerald-100 px-3.5 py-2 rounded-2xl shadow-xl flex items-center justify-between gap-2 text-xs font-bold">
                <div className="flex items-center gap-2 min-w-0">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="truncate">
                    وقت إضافي محمي للاختبار — {sessionNotice.message || 'المعمل مفتوح لك حتى تُسلّم اختبارك بأمان.'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setKioskNoticeDismissedStage(noticeStage)}
                  aria-label="إغلاق"
                  className="p-1 rounded-lg hover:bg-emerald-200/50 dark:hover:bg-white/10 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          }

          if (sessionNotice.action === 'warn_grace') {
            return (
              <div className="pointer-events-auto bg-amber-50/95 dark:bg-amber-950/90 backdrop-blur-md border border-amber-300 dark:border-amber-600/50 text-amber-950 dark:text-amber-100 px-3.5 py-2 rounded-2xl shadow-xl flex items-center justify-between gap-2 text-xs font-bold">
                <div className="flex items-center gap-2 min-w-0">
                  <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span className="truncate">
                    مهلة إنهاء الأعمال ({formatCountdown(graceRem)})
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="px-2 py-0.5 rounded-md bg-amber-600 text-white font-mono font-black text-[11px] tabular-nums">
                    {formatCountdown(graceRem)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setKioskNoticeDismissedStage(noticeStage)}
                    aria-label="إغلاق"
                    className="p-1 rounded-lg hover:bg-amber-200/50 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div className="pointer-events-auto bg-sky-50/95 dark:bg-sky-950/90 backdrop-blur-md border border-sky-200 dark:border-sky-700/50 text-sky-950 dark:text-sky-100 px-3.5 py-2 rounded-2xl shadow-xl flex items-center justify-between gap-2 text-xs font-bold">
              <div className="flex items-center gap-2 min-w-0">
                <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <span className="truncate">{sessionNotice.message || 'تنبيه: اقترب موعد انتهاء الحصة'}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="px-2 py-0.5 rounded-md bg-sky-600 text-white font-mono font-black text-[11px] tabular-nums">
                  {formatCountdown(preRem)}
                </span>
                <button
                  type="button"
                  onClick={() => setKioskNoticeDismissedStage(noticeStage)}
                  aria-label="إغلاق"
                  className="p-1 rounded-lg hover:bg-sky-200/50 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })()}

        {/* Points celebration toast */}
        {pointsAwardBanner && (
          <div className="pointer-events-auto bg-amber-500/95 backdrop-blur-md text-slate-950 px-3.5 py-2.5 rounded-2xl shadow-xl border border-amber-300 flex items-center justify-between gap-2 font-bold text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Star className="w-4 h-4 fill-slate-950 shrink-0" />
              <span className="truncate">+{pointsAwardBanner.points} نقطة — {pointsAwardBanner.reason}</span>
            </div>
            <button
              type="button"
              onClick={() => setPointsAwardBanner(null)}
              aria-label="إغلاق"
              className="p-1 rounded-lg hover:bg-black/15 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Copied name helper toast for Kahoot / ClassPoint */}
        {copiedNotice && (
          <div className="pointer-events-auto bg-emerald-600/95 backdrop-blur-md text-white px-3.5 py-2 rounded-2xl shadow-xl flex items-center justify-between gap-2 text-xs font-bold">
            <div className="flex items-center gap-2 min-w-0">
              <Copy className="w-4 h-4 shrink-0" />
              <span className="truncate">{copiedNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setCopiedNotice('')}
              aria-label="إغلاق"
              className="p-1 rounded-lg hover:bg-white/20 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {directPushNotice && (
          <div className="pointer-events-auto bg-amber-500/95 backdrop-blur-md text-slate-950 px-3.5 py-2.5 rounded-2xl shadow-xl flex items-center justify-between gap-2 text-xs font-black border border-amber-200">
            <span className="truncate">{directPushNotice}</span>
            <div className="flex items-center gap-1 shrink-0">
              {activeExternalActivity?.examId && (
                <button
                  type="button"
                  onClick={() => {
                    setDirectPushNotice('');
                    openLabExam(activeExternalActivity.examId!);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-950 text-amber-300 text-[11px] font-black cursor-pointer whitespace-nowrap"
                >
                  ابدأ الآن
                </button>
              )}
              <button
                type="button"
                onClick={() => setDirectPushNotice('')}
                aria-label="إغلاق"
                className="p-1 rounded-lg hover:bg-black/15 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
        </div>

        {nagahHootState?.isActive && !isNagahHootOpen && (
          <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-fuchsia-600 text-white px-5 py-4 rounded-2xl shadow-xl border-2 border-amber-300/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center text-3xl shrink-0 animate-bounce">
                ⚡
              </div>
              <div>
                <div className="text-xs font-black text-amber-200">مسابقة نجاح هوت المباشرة — بدون كود!</div>
                <div className="text-base sm:text-lg font-black">{nagahHootState.title || 'تحدي نجاح هوت'}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsNagahHootOpen(true)}
              className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-lg cursor-pointer whitespace-nowrap"
            >
              🎮 ادخل والعب الآن بشخصيتك!
            </button>
          </div>
        )}

        {/* Active External Challenge or Interactive Lab Exam Banner */}
        {activeExternalActivity && doesBroadcastTargetMatchStudent(activeExternalActivity, buildClientStudentScope(currentTrainee, activeStudentCode, { isLabLan: true, networkScope: 'lab_lan', portalSource: 'lab_kiosk' })) && (
          activeExternalActivity.platform === 'NagahExam' || activeExternalActivity.examId ? (() => {
            const isMakeup = activeExternalActivity.mode === 'makeup';
            return (
              <div className={`${isMakeup ? 'bg-amber-950 border-amber-600/80' : 'bg-emerald-950 border-emerald-700'} text-white border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className={`text-xs font-semibold ${isMakeup ? 'text-amber-300' : 'text-emerald-300'}`}>
                      {isMakeup ? 'اختبار تعويضي للطلاب المتبقين / الغائبين' : 'اختبار تفاعلي مرسل الآن'}
                    </p>
                    {isMakeup && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-200 border border-amber-400/40 text-[10px] font-bold">
                        فرصة تعويضية
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-bold">
                    {activeExternalActivity.title || 'اختبار إلكتروني أطلقه المدرب'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => activeExternalActivity.examId && openLabExam(activeExternalActivity.examId)}
                  className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-xl cursor-pointer whitespace-nowrap shrink-0"
                >
                  {isMakeup ? 'بدء الاختبار التعويضي' : 'بدء الاختبار الآن'}
                </button>
              </div>
            );
          })() : (
            <div className="bg-slate-900 text-white border border-slate-700 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-xs font-semibold text-amber-400">
                      {activeExternalActivity.platform || 'مسابقة تفاعلية مباشرة'}
                    </p>
                    {activeExternalActivity.mode === 'assignment' && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                        تكليف مفتوح 3 أيام
                      </span>
                    )}
                    {Array.isArray(activeExternalActivity.participants) && activeExternalActivity.participants.length > 0 && (
                      <span className="text-[11px] text-emerald-300 font-semibold">
                        ({activeExternalActivity.participants.length} مشارك)
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-bold">
                    {activeExternalActivity.title || 'تحدي أطلقه المدرب الآن'}
                  </h2>
                  {activeExternalActivity.gamePin && (
                    <p className="text-xs text-slate-300 tabular-nums">
                      كود الانضمام: <strong className="text-amber-400 font-mono text-sm">{activeExternalActivity.gamePin}</strong>
                    </p>
                  )}
                  <div className="flex items-center gap-2 flex-wrap pt-0.5">
                    <span className="text-[11px] text-slate-300">اسمك بالإنجليزي للدخول:</span>
                    <strong dir="ltr" className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-emerald-300 font-mono text-xs font-black">
                      {studentEnglishName}
                    </strong>
                    <button
                      type="button"
                      onClick={() =>
                        copyNameWithNotice(
                          studentEnglishName,
                          `تم نسخ اسمك الإنجليزي (${studentEnglishName}) — الصقه (Ctrl+V) مباشرة في المسابقة!`
                        )
                      }
                      className="px-2 py-0.5 rounded-md bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>نسخ الاسم الإنجليزي</span>
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      copyNameWithNotice(
                        studentEnglishName,
                        `تم نسخ اسمك الإنجليزي (${studentEnglishName}) تلقائياً — اضغط Ctrl+V للصقه عند الدخول!`
                      );
                      handleJoinExternalActivity(activeExternalActivity);
                      setIsEmbeddedGameOpen(true);
                    }}
                    className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    فتح هنا
                  </button>
                  <a
                    href={
                      (activeExternalActivity.platform || '').toLowerCase().includes('kahoot')
                        ? activeExternalActivity.gamePin
                          ? `https://kahoot.it/?pin=${activeExternalActivity.gamePin}`
                          : 'https://kahoot.it'
                        : (activeExternalActivity.platform || '').toLowerCase().includes('classpoint')
                        ? 'https://www.classpoint.app'
                        : activeExternalActivity.url || 'https://www.classpoint.app'
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      copyNameWithNotice(
                        studentEnglishName,
                        `تم نسخ اسمك الإنجليزي (${studentEnglishName}) تلقائياً — اضغط Ctrl+V للصقه عند الدخول ثم ارجع وسجل مركزك ونقاطك!`
                      );
                      handleJoinExternalActivity(activeExternalActivity);
                    }}
                    className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl flex items-center gap-1.5 whitespace-nowrap shadow-md"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>انسخ اسمي الإنجليزي وافتح المسابقة</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Inline Self-Report Score & Rank (auto-updates Nagah Book) */}
              {activeStudentCode && (() => {
                const actKey = String(activeExternalActivity.id || activeExternalActivity.gamePin || 'active');
                const myEntry = Array.isArray(activeExternalActivity.participants)
                  ? activeExternalActivity.participants.find((p) => String(p.studentCode).toUpperCase() === String(activeStudentCode).toUpperCase())
                  : null;
                return (
                  <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="text-[11px] text-slate-300">
                      {myEntry?.score !== undefined || myEntry?.rank !== undefined ? (
                        <span className="text-emerald-300 font-bold">
                          تم حفظ نتيجتك: {myEntry?.rank ? `المركز #${myEntry.rank}` : ''} {myEntry?.score !== undefined ? `— ${myEntry.score} نقطة` : ''}
                        </span>
                      ) : joinedActivityMap[actKey] ? (
                        <span className="text-sky-300 font-semibold">تم تسجيل انضمامك — بعد الانتهاء أدخل نقاطك ومركزك لتظهر في النجاح بوك:</span>
                      ) : (
                        <span>بعد إنهاء المسابقة أدخل نقاطك ومركزك لتحديث النجاح بوك تلقائياً:</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <input
                        type="number"
                        min={0}
                        placeholder="النقاط"
                        value={resultScoreMap[actKey] ?? ''}
                        onChange={(e) => setResultScoreMap((prev) => ({ ...prev, [actKey]: e.target.value }))}
                        className="w-24 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-lg px-2.5 py-1.5 text-xs text-white text-center font-bold focus:outline-none"
                      />
                      <input
                        type="number"
                        min={1}
                        placeholder="المركز"
                        value={resultRankMap[actKey] ?? ''}
                        onChange={(e) => setResultRankMap((prev) => ({ ...prev, [actKey]: e.target.value }))}
                        className="w-20 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-lg px-2.5 py-1.5 text-xs text-white text-center font-bold focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={Boolean(savingResultMap[actKey])}
                        onClick={() => handleReportActivityResult(activeExternalActivity)}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        {savingResultMap[actKey] ? 'جاري الحفظ...' : 'حفظ نتيجتي'}
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )
        )}

        {/* Assignments now live in the Left Resources Sidebar */}

        {/* Active Live Quick Question (تحدي الحصة المباشر) */}
        {!nagahHootState?.isActive && activeQuestion && (
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-amber-500 fill-amber-500" />
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  تحدي الحصة المباشر
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {activeQuestion.closed ? 'التصويت مغلق' : 'اختر إجابتك الآن'}
              </span>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-5 text-center space-y-3">
              {activeQuestion.questionImage && (
                <img
                  src={activeQuestion.questionImage}
                  alt="صورة السؤال"
                  className="max-h-60 mx-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white object-contain"
                />
              )}
              {activeQuestion.questionText ? (
                <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-relaxed">
                  {activeQuestion.questionText}
                </p>
              ) : !activeQuestion.questionImage ? (
                <p className="text-base font-bold text-slate-800 dark:text-slate-200">
                  تابع سؤال المدرب واختر الإجابة الصحيحة من الأسفل
                </p>
              ) : null}
            </div>

            <div className={`grid gap-3 ${activeQuestion.type === 'true_false' ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
              {(activeQuestion.options || []).map((opt) => {
                const isSelected = submittedAnswer === opt.key;
                const isRevealed = !!activeQuestion.revealed;
                const correctSet = new Set(
                  (activeQuestion.correctAnswers && activeQuestion.correctAnswers.length > 0
                    ? activeQuestion.correctAnswers
                    : activeQuestion.correctAnswer
                    ? [activeQuestion.correctAnswer]
                    : []
                  ).map((k) => String(k).toLowerCase())
                );
                const isCorrectOption = isRevealed && correctSet.has(String(opt.key).toLowerCase());

                let extraClasses = opt.color;
                if (isRevealed) {
                  if (isCorrectOption) extraClasses = 'bg-emerald-600 ring-2 ring-emerald-300 text-white';
                  else if (isSelected) extraClasses = 'bg-rose-700 opacity-75 text-white';
                  else extraClasses = 'bg-slate-200 dark:bg-slate-800 opacity-45 text-slate-700 dark:text-slate-300';
                } else {
                  extraClasses = `${opt.color} text-white`;
                }

                return (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={isSubmittingAnswer || activeQuestion.closed}
                    onClick={() => handleAnswerSubmit(opt.key)}
                    className={`relative p-3.5 sm:p-4 rounded-xl font-bold text-sm sm:text-base transition-transform active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer ${extraClasses} text-white`}
                  >
                    {!isRevealed && isSelected && (
                      <span
                        aria-label="اختيارك الحالي"
                        className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-white/85 pointer-events-none"
                      />
                    )}
                    {isRevealed && isSelected && <Check className="w-4 h-4" />}
                    <span>{opt.label}</span>
                    {isRevealed && isCorrectOption && <span className="text-xs opacity-90">(صحيحة)</span>}
                  </button>
                );
              })}
            </div>

            {submittedAnswer && (
              <div
                className={`p-2.5 rounded-xl text-center text-xs font-semibold border ${
                  activeQuestion.revealed
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                    : 'bg-slate-100 dark:bg-slate-800/80 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {activeQuestion.revealed
                  ? 'تم كشف الإجابة الصحيحة وتحديث النقاط.'
                  : 'تم تسجيل اختيارك بهدوء — يمكنك تغييره قبل إغلاق السؤال.'}
              </div>
            )}
          </section>
        )}

        {/* Idle 3-card row removed so النجاح بوك & Podium appear directly under the fixed top bar; active broadcasts appear above automatically when pushed by trainer */}

        {/* Pushed Files & Links now live in the Left Resources Sidebar */}

        {/* Student Lab Workspace Tabs (Feed, Books & Summaries, Exams & Grades, Certificates, Badges) + Structured Local Folder */}
        <StudentLabHubPanel
          activeTab={labWorkspaceTab}
          onTabChange={setLabWorkspaceTab}
          hideTabsOnDesktop
          hideLocalFolderControls
          onSummaryChange={setHubSummary}
          studentCode={String(studentCode || activeStudentCode || '')}
          studentName={studentDisplayName}
          courseName={currentTrainee?.courseName || 'الدورة التدريبية'}
          groupName={traineeGroup?.name || currentTrainee?.groupName || 'المجموعة'}
          points={currentPoints}
          rank={studentRank?.rank || currentTrainee?.stats?.rank || 1}
          totalPeers={studentRank?.totalPeers || currentTrainee?.stats?.totalPeers || 1}
          pushedFiles={sharedFilesHistory}
          activeExamId={activeExternalActivity?.examId || null}
          activeExamTitle={activeExternalActivity?.title || null}
          onOpenFileItem={(f) => openFileItem(f)}
          onStartExam={(examId) => openLabExam(examId)}
          onToast={(msg) => {
            setWallToast(msg);
            window.setTimeout(() => setWallToast(''), 4000);
          }}
        />

        {/* النجاح بوك — Podium + Rankings directly under workspace tabs when on main Feed tab */}
        {labWorkspaceTab === 'feed' && (
          <section aria-label="النجاح بوك" className="space-y-2">
            {paymentReminderEnabled && pulsePaymentReminder && pulsePaymentReminder.totalDue > 0 && !dismissedFeeReminder && (
              <div className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-l from-amber-50 via-yellow-50/90 to-sky-50/70 dark:from-amber-500/15 dark:via-amber-500/10 dark:to-sky-500/10 border border-amber-300/80 dark:border-amber-500/35 shadow-xs flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-400 shrink-0" />
                  <p className="text-xs font-bold text-amber-950 dark:text-amber-200 truncate">
                    تذكير لطيف: يوجد اشتراك شهري مستحق بقيمة <strong className="font-black">{pulsePaymentReminder.totalDue} ج.م</strong>
                    {pulsePaymentReminder.unpaidMonthsLabel ? ` (${pulsePaymentReminder.unpaidMonthsLabel})` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDismissedFeeReminder(true)}
                  className="p-1 rounded-lg text-amber-700 hover:bg-amber-200/50 dark:text-amber-300 dark:hover:bg-amber-500/20 shrink-0 cursor-pointer"
                  title="إخفاء"
                  aria-label="إخفاء"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {wallToast && (
              <div className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold text-center">
                {wallToast}
              </div>
            )}
            <PublicExcellenceWall
              mode="student"
              fullWidth
              kioskCompactMode
              refreshSignal={wallRefreshSignal}
              currentUser={{
                role: 'student',
                name: studentDisplayName,
                code: activeStudentCode,
                photo: studentPhoto,
                points: currentPoints,
                groupName: traineeGroup?.name || currentTrainee?.groupName
              }}
              onProfileUpdated={(patch) => {
                if (patch?.photoUrl !== undefined) {
                  setCurrentTrainee((prev: any) => prev ? { ...prev, photoUrl: patch.photoUrl, photo: patch.photoUrl } : prev);
                }
              }}
              onShowToast={(msg) => {
                setWallToast(msg);
                setTimeout(() => setWallToast(''), 3000);
              }}
            />
          </section>
        )}
        {labWorkspaceTab !== 'feed' && wallToast && (
          <div className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold text-center">
            {wallToast}
          </div>
        )}
          </div>
        </div>
      </main>

      {/* Embedded Game Modal */}
      {isEmbeddedGameOpen && activeExternalActivity && (() => {
        const platLower = String(activeExternalActivity.platform || '').toLowerCase();
        const resolvedExternalUrl = platLower.includes('kahoot')
          ? (activeExternalActivity.gamePin ? `https://kahoot.it/?pin=${activeExternalActivity.gamePin}` : 'https://kahoot.it')
          : platLower.includes('classpoint')
          ? (activeExternalActivity.url || 'https://www.classpoint.app')
          : platLower.includes('quizizz')
          ? (activeExternalActivity.gamePin ? `https://quizizz.com/join?gc=${activeExternalActivity.gamePin}` : 'https://quizizz.com/join')
          : (activeExternalActivity.url || (activeExternalActivity.gamePin ? `https://kahoot.it/?pin=${activeExternalActivity.gamePin}` : 'https://www.classpoint.app'));

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-stretch justify-stretch p-0">
            <div className="bg-slate-900 border-0 rounded-none w-full max-w-none h-[100dvh] flex flex-col shadow-2xl overflow-hidden">
              <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <h3 className="text-white font-bold text-sm truncate">
                    {activeExternalActivity.title || 'مسابقة تفاعلية'}
                  </h3>
                  <div className="flex items-center gap-3 flex-wrap text-xs text-slate-400">
                    {activeExternalActivity.gamePin && (
                      <span className="tabular-nums">
                        كود الانضمام: <strong className="text-amber-400 font-mono">{activeExternalActivity.gamePin}</strong>
                      </span>
                    )}
                    <span>
                      اسمك الإنجليزي: <strong dir="ltr" className="text-emerald-300 font-mono">{studentEnglishName}</strong>
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() =>
                      copyNameWithNotice(
                        studentEnglishName,
                        `تم نسخ اسمك الإنجليزي (${studentEnglishName}) — اضغط Ctrl+V للصقه مباشرة!`
                      )
                    }
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-black flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>نسخ الاسم الإنجليزي</span>
                  </button>
                  <a
                    href={resolvedExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      copyNameWithNotice(
                        studentEnglishName,
                        `تم نسخ اسمك الإنجليزي (${studentEnglishName}) — الصقه عند الدخول!`
                      )
                    }
                    className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-semibold flex items-center gap-1"
                  >
                    <span>نافذة كاملة</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setIsEmbeddedGameOpen(false)}
                    className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="flex-1 bg-slate-950">
                <iframe
                  src={resolvedExternalUrl}
                  className="w-full h-full border-0"
                  title="Live Challenge"
                  allow="fullscreen; clipboard-read; clipboard-write"
                />
              </div>
            </div>
          </div>
        );
      })()}

      {/* Answer Celebration Toast */}
      {showCelebration && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 pointer-events-none z-50 bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950 px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>تم تسجيل إجابتك بنجاح</span>
        </div>
      )}

      {/* Fullscreen Interactive Lab Exam Overlay */}
      {activeLabExamId && (
        <div
          data-no-autofit="true"
          className="fixed inset-0 z-[90] bg-slate-950 overflow-y-auto overflow-x-hidden"
        >
          {!examOverlayNoticeDismissed &&
            sessionNotice &&
            (sessionNotice.action === 'overtime_exam' ||
              sessionNotice.action === 'warn_grace' ||
              (sessionNotice.preEndingSeconds && sessionNotice.preEndingSeconds <= 300)) && (
              <div
                className="sticky top-2 z-[95] mx-auto max-w-2xl px-4 pointer-events-none"
                dir="rtl"
              >
                <div className="pointer-events-auto bg-emerald-950/95 text-emerald-100 border border-emerald-400/50 rounded-xl px-4 py-2 shadow-xl flex items-center justify-between gap-3 text-xs font-bold backdrop-blur-md">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      {sessionNotice.action === 'overtime_exam'
                        ? '⏳ انتهى وقت الحصة الأصلي — لا تقلق، اختبارك محمي وسيظل مفتوحاً لك حتى تضغط تسليم'
                        : '⏰ اقترب موعد المجموعة التالية — لا تقلق، اختبارك محمي ولن يُغلق قبل التسليم'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExamOverlayNoticeDismissed(true)}
                    className="p-1 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
                    title="إخفاء التنبيه"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          <PublicInteractiveExamView
            directExamId={activeLabExamId}
            initialStudentCode={activeStudentCode}
            initialStudentName={studentName}
            onBack={() => {
              closeLabExam();
              handleRefreshStats();
            }}
          />
        </div>
      )}

      {/* Live Trainer Grade Revision Banner */}
      {gradeUpdatedNotice && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[250] max-w-[94vw] bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 text-white px-5 py-3 rounded-2xl shadow-2xl border border-emerald-200/60 flex items-center gap-3 text-xs sm:text-sm font-black animate-bounce"
          dir="rtl"
        >
          <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
          <span>{gradeUpdatedNotice}</span>
          <button
            type="button"
            onClick={() => setGradeUpdatedNotice('')}
            className="p-1 rounded-lg bg-white/20 hover:bg-white/30 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Inline Viewer for Pushed PDF / Image / PowerPoint File — HTTP/Blob URL so Chrome/Edge ALWAYS render PDFs */}
      {viewerFile && (() => {
        const isImg = isImageFile(viewerFile);
        const isPpt = isPowerPointFile(viewerFile);
        // Prefer real HTTP URL (/api/lab/pushed-file/...) or Blob URL; never embed raw data:application/pdf in iframe!
        const safeNonDataSrc = viewerFile.fileUrl || viewerBlobUrl || '';
        const rawSrc = isImg || isPpt ? (viewerFile.fileBase64 || viewerFile.fileUrl || '') : (safeNonDataSrc || viewerFile.fileBase64 || '');
        const pdfDisplaySrc =
          !isImg && !isPpt && safeNonDataSrc
            ? `${safeNonDataSrc.split('#')[0]}#page=${viewerPage}&view=${viewerFitMode === 'fit_width' ? 'FitH' : 'Fit'}&zoom=${viewerZoom}&toolbar=1&navpanes=0`
            : rawSrc;
        const isTrainerControlled = browseControl.mode === 'trainer';

        const toggleViewerFullscreen = async () => {
          const next = !isViewerFullscreen;
          setIsViewerFullscreen(next);
          try {
            if (next && viewerContainerRef.current?.requestFullscreen && !document.fullscreenElement) {
              await viewerContainerRef.current.requestFullscreen();
            } else if (!next && document.fullscreenElement) {
              await document.exitFullscreen?.();
            }
          } catch {}
        };

        const fileAnnotationKey = String(viewerFile.id || viewerFile.fileName || 'booklet');
        const toggleHandFromViewer = () => {
          const next = !handRaised;
          setHandRaised(next);
          const sent = wsConnRef.current?.send('student:raise_hand', {
            studentCode: String(studentCode),
            studentName,
            raised: next
          });
          if (!sent) {
            fetch('/api/lab/raise-hand', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ studentCode: String(studentCode), studentName, raised: next })
            }).catch(() => {});
          }
        };

        return (
          <div
            ref={viewerContainerRef}
            data-no-autofit="true"
            className={`fixed inset-0 z-[150] bg-slate-950/95 flex flex-col ${isViewerFullscreen ? 'p-1.5' : 'p-2.5 sm:p-4'}`}
            dir="rtl"
          >
            <div className="shrink-0 flex items-center justify-between text-white pb-2.5 gap-2 flex-wrap">
              <div className="flex items-center gap-2 min-w-0 max-w-[40vw]">
                <FileText className="w-5 h-5 text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <span className="text-xs sm:text-sm font-bold truncate block">{viewerFile.fileName}</span>
                  <span className="text-[10px] font-bold flex items-center gap-1.5 flex-wrap">
                    <span className="text-emerald-300">✓ محفوظ محلياً على جهازك</span>
                    {isTrainerControlled ? (
                      <span className="text-amber-300">· 🔒 المدرب يتحكم بالتصفح الآن</span>
                    ) : (
                      <span className="text-sky-300">· 🔓 تصفح حر — مرّر واقلب الصفحات وحل بالملزمة</span>
                    )}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                {/* Page Flipping Controls (Unlocked in Free Browse Mode) */}
                {!isImg && !isPpt && (
                  <div className="flex items-center gap-0.5 bg-white/10 rounded-xl px-1 py-0.5 border border-white/10">
                    <button
                      type="button"
                      disabled={isTrainerControlled || viewerPage <= 1}
                      onClick={() => setViewerPage((p) => Math.max(1, p - 1))}
                      className="p-1 rounded-lg hover:bg-white/15 cursor-pointer disabled:opacity-40"
                      title="الصفحة السابقة (سهم يمين)"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[11px] font-mono px-1.5 min-w-[44px] text-center">
                      ص {viewerPage}
                    </span>
                    <button
                      type="button"
                      disabled={isTrainerControlled}
                      onClick={() => setViewerPage((p) => p + 1)}
                      className="p-1 rounded-lg hover:bg-white/15 cursor-pointer disabled:opacity-40"
                      title="الصفحة التالية (سهم يسار)"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Fit Width vs Fit Screen */}
                <div className="flex items-center bg-white/10 rounded-xl p-0.5 border border-white/10">
                  <button
                    type="button"
                    disabled={isTrainerControlled}
                    onClick={() => {
                      setViewerFitMode('fit_width');
                      setViewerZoom(100);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-bold cursor-pointer transition-colors disabled:opacity-50 ${
                      viewerFitMode === 'fit_width' ? 'bg-sky-500 text-slate-950' : 'text-slate-200 hover:text-white'
                    }`}
                    title="احتواء الملف بعرض الشاشة بالكامل مع التمرير لأعلى وأسفل"
                  >
                    احتواء العرض
                  </button>
                  <button
                    type="button"
                    disabled={isTrainerControlled}
                    onClick={() => {
                      setViewerFitMode('fit_screen');
                      setViewerZoom(100);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-bold cursor-pointer transition-colors disabled:opacity-50 ${
                      viewerFitMode === 'fit_screen' ? 'bg-sky-500 text-slate-950' : 'text-slate-200 hover:text-white'
                    }`}
                    title="احتواء الصفحة كاملة داخل الشاشة"
                  >
                    احتواء الشاشة
                  </button>
                </div>

                {/* Zoom Controls */}
                <div className="flex items-center gap-0.5 bg-white/10 rounded-xl px-1.5 py-0.5 border border-white/10">
                  <button
                    type="button"
                    disabled={isTrainerControlled}
                    onClick={() => setViewerZoom(z => Math.max(50, z - 25))}
                    className="p-1 rounded-lg hover:bg-white/15 cursor-pointer disabled:opacity-40"
                    title="تصغير"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-mono px-1 min-w-[40px] text-center">{viewerZoom}%</span>
                  <button
                    type="button"
                    disabled={isTrainerControlled}
                    onClick={() => setViewerZoom(z => Math.min(250, z + 25))}
                    className="p-1 rounded-lg hover:bg-white/15 cursor-pointer disabled:opacity-40"
                    title="تكبير"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Solve / Pen Annotation Toggle (PDFs & Images) */}
                {!isPpt && (
                  <button
                    type="button"
                    disabled={isTrainerControlled}
                    onClick={() => setIsViewerAnnotating((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-40 ${
                      isViewerAnnotating
                        ? 'bg-amber-400 text-slate-950 font-black shadow'
                        : 'bg-white/10 hover:bg-white/20 text-white'
                    }`}
                    title={isViewerAnnotating ? 'إيقاف القلم والعودة للتمرير' : 'افتح القلم للحل والكتابة على الملزمة'}
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{isViewerAnnotating ? 'إيقاف القلم' : 'قلم للحل'}</span>
                  </button>
                )}

                {/* Always-visible Student Raise Hand / Help / Message controls inside viewer & fullscreen */}
                <LabStudentHelpBar
                  compact
                  studentCode={String(studentCode)}
                  studentName={studentName}
                  wsConnected={wsConnected}
                  sendWs={(ev, payload) => wsConnRef.current?.send(ev, payload) || false}
                  handRaised={handRaised}
                  onHandRaisedChange={setHandRaised}
                  messages={labHelpMessages}
                  screenShareRequestedBy={screenShareRequestedBy}
                  onDismissScreenRequest={() => setScreenShareRequestedBy(null)}
                  onMessageSent={(msg) =>
                    setLabHelpMessages((prev) => [...prev.filter((m) => m.id !== msg.id), msg].slice(-30))
                  }
                />

                {/* True Fullscreen Toggle */}
                <button
                  type="button"
                  onClick={toggleViewerFullscreen}
                  className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  title={isViewerFullscreen ? 'إنهاء ملء الشاشة' : 'عرض ملء الشاشة'}
                >
                  {isViewerFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{isViewerFullscreen ? 'تصغير' : 'ملء الشاشة'}</span>
                </button>

                {safeNonDataSrc && !isImg && !isPpt && (
                  <a
                    href={safeNonDataSrc}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold flex items-center gap-1"
                    title="فتح الملف في نافذة مستقلة"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">فتح بنافذة</span>
                  </a>
                )}

                {rawSrc && (
                  <a
                    href={rawSrc}
                    download={viewerFile.fileName}
                    className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-bold flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">تحميل</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
                    setIsViewerFullscreen(false);
                    setIsViewerAnnotating(false);
                    setViewerFile(null);
                  }}
                  className="p-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/40 text-rose-200 cursor-pointer"
                  title="إغلاق"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              ref={viewerScrollAreaRef}
              className="flex-1 min-h-0 bg-slate-900 rounded-xl overflow-auto border border-white/10 relative"
            >
              {isImg ? (
                <div
                  className={`relative min-h-full w-full flex ${
                    viewerFitMode === 'fit_width' || viewerZoom > 100
                      ? 'items-start justify-center p-2'
                      : 'items-center justify-center p-2'
                  }`}
                >
                  <img
                    src={rawSrc}
                    alt={viewerFile.fileName}
                    style={
                      viewerFitMode === 'fit_width' || viewerZoom > 100
                        ? { width: `${viewerZoom}%`, maxWidth: 'none', height: 'auto' }
                        : undefined
                    }
                    className={
                      viewerFitMode === 'fit_width' || viewerZoom > 100
                        ? 'block rounded-lg shadow-xl'
                        : 'max-h-[calc(100vh-6rem)] max-w-full object-contain rounded-lg'
                    }
                  />
                  <BookletAnnotationLayer
                    fileKey={fileAnnotationKey}
                    page={1}
                    isAnnotating={isViewerAnnotating}
                    onCloseAnnotating={() => setIsViewerAnnotating(false)}
                    disabled={isTrainerControlled}
                  />
                </div>
              ) : isPpt ? (
                <div className="h-full w-full flex flex-col items-center justify-center text-white text-center p-8 gap-4">
                  <FileText className="w-16 h-16 text-amber-400" />
                  <h3 className="text-lg font-black">{viewerFile.fileName}</h3>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-md">
                    ملف عرض تقديمي (PowerPoint). يمكنك عرضه في ملء الشاشة مع بقاء زر رفع اليد وطلب المساعدة ظاهراً لك دائماً، أو تحميله على جهازك.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={toggleViewerFullscreen}
                      className="px-5 py-3 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-sm flex items-center gap-2 shadow-lg cursor-pointer"
                    >
                      {isViewerFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                      <span>{isViewerFullscreen ? 'إنهاء ملء الشاشة' : 'عرض ملء الشاشة'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={toggleHandFromViewer}
                      className={`px-5 py-3 rounded-2xl font-black text-sm flex items-center gap-2 shadow-lg cursor-pointer transition-colors ${
                        handRaised
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
                      }`}
                    >
                      <Hand className="w-4 h-4" />
                      <span>{handRaised ? 'تم رفع اليد للمدرب ✓' : 'رفع اليد للمدرب'}</span>
                    </button>
                    {rawSrc && (
                      <a
                        href={rawSrc}
                        download={viewerFile.fileName}
                        className="px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center gap-2 shadow-lg"
                      >
                        <Download className="w-5 h-5" />
                        <span>تحميل العرض التقديمي</span>
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <div className="h-full w-full overflow-auto bg-white relative">
                  <iframe
                    key={`${viewerFitMode}-${viewerZoom}-${viewerPage}`}
                    src={pdfDisplaySrc}
                    title={viewerFile.fileName}
                    style={
                      viewerFitMode === 'fit_width' || viewerZoom !== 100
                        ? {
                            width: `${Math.max(100, viewerZoom)}%`,
                            minHeight: '100%',
                            height: '100%',
                            pointerEvents: isTrainerControlled || isViewerAnnotating ? 'none' : 'auto'
                          }
                        : {
                            width: '100%',
                            height: '100%',
                            pointerEvents: isTrainerControlled || isViewerAnnotating ? 'none' : 'auto'
                          }
                    }
                    className="border-0 block"
                  />
                  <BookletAnnotationLayer
                    fileKey={fileAnnotationKey}
                    page={viewerPage}
                    isAnnotating={isViewerAnnotating}
                    onCloseAnnotating={() => setIsViewerAnnotating(false)}
                    disabled={isTrainerControlled}
                  />
                </div>
              )}
            </div>

            {/* Always-visible floating Raise Hand pill inside viewerContainerRef so it stays visible even in native Fullscreen */}
            <div className="fixed bottom-4 right-4 z-[165] flex items-center gap-2 pointer-events-auto">
              <button
                type="button"
                onClick={toggleHandFromViewer}
                className={`px-3.5 py-2 rounded-full shadow-2xl border text-xs font-black flex items-center gap-1.5 cursor-pointer transition-all ${
                  handRaised
                    ? 'bg-amber-400 text-slate-950 border-white animate-pulse'
                    : 'bg-slate-900/90 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border-amber-400/60'
                }`}
                title={handRaised ? 'اضغط لإنزال اليد' : 'ارفع يدك للمدرب'}
              >
                <Hand className="w-4 h-4" />
                <span>{handRaised ? 'تم رفع اليد ✓' : 'رفع اليد'}</span>
              </button>
              {!isPpt && !isTrainerControlled && !isViewerAnnotating && (
                <button
                  type="button"
                  onClick={() => setIsViewerAnnotating(true)}
                  className="px-3.5 py-2 rounded-full shadow-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 border border-sky-200/70 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  title="افتح القلم للحل على الملزمة"
                >
                  <PenTool className="w-4 h-4" />
                  <span>قلم للحل</span>
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* Live Interactive Ceremony & Winner Podium Broadcast (Personalized for Top 3!) */}
      {activeCeremony && (
        <StudentLabCeremonyModal
          ceremony={activeCeremony}
          currentStudentCode={activeStudentCode}
          currentStudentName={studentDisplayName}
          onClose={() => {
            const keyTs = Number(activeCeremony.timestamp || Date.now()) + Number(activeCeremony.step || 0);
            setDismissedCeremonyTimestamp(keyTs);
            setActiveCeremony(null);
          }}
        />
      )}

      {/* Live Synced Fortune Wheel Broadcast Overlay */}
      {activeWheel && Array.isArray(activeWheel.items) && activeWheel.items.length > 0 && (() => {
        const wItems: Array<{ id: string; label: string; color?: string }> = activeWheel.items;
        const n = wItems.length;
        const sliceAng = 360 / Math.max(1, n);
        const cx = 200;
        const cy = 200;
        const rad = 180;
        const defaultColors = ['#f59e0b', '#0ea5e9', '#10b981', '#ec4899', '#8b5cf6', '#f97316', '#06b6d4', '#e11d48'];
        const toR = (d: number) => (d * Math.PI) / 180;
        const buildArc = (s: number, e: number) => {
          if (n === 1) return `M ${cx} ${cy - rad} A ${rad} ${rad} 0 1 1 ${cx} ${cy + rad} A ${rad} ${rad} 0 1 1 ${cx} ${cy - rad} Z`;
          const x1 = cx + rad * Math.cos(toR(s));
          const y1 = cy + rad * Math.sin(toR(s));
          const x2 = cx + rad * Math.cos(toR(e));
          const y2 = cy + rad * Math.sin(toR(e));
          return `M ${cx} ${cy} L ${x1} ${y1} A ${rad} ${rad} 0 ${e - s > 180 ? 1 : 0} 1 ${x2} ${y2} Z`;
        };
        const rotDeg = Number(activeWheel.rotationDeg || 0);
        const isWinner = activeWheel.phase === 'winner' && Boolean(activeWheel.winnerLabel);
        const isSpin = activeWheel.phase === 'spinning';
        const durMs = Math.max(800, Number(activeWheel.durationMs || 4200));

        return (
          <div className="fixed inset-0 z-[100060] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4" dir="rtl">
            <div className="relative bg-white dark:bg-slate-900 border border-amber-300/60 dark:border-amber-500/40 rounded-3xl shadow-2xl max-w-md w-full p-5 flex flex-col items-center gap-3 text-center">
              <button
                type="button"
                onClick={() => {
                  setDismissedWheelId(String(activeWheel.id || ''));
                  setActiveWheel(null);
                }}
                className="absolute top-3 left-3 p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                aria-label="إغلاق عجلة الحظ"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                <span>{activeWheel.title || 'عجلة الحظ المباشرة'}</span>
              </div>
              <div className="relative w-[290px] h-[290px] sm:w-[340px] sm:h-[340px] flex items-center justify-center">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 z-10 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[24px] border-l-transparent border-r-transparent border-t-amber-500 drop-shadow-md" />
                <svg viewBox="0 0 400 400" className="w-full h-full drop-shadow-xl">
                  <circle cx={cx} cy={cy} r={192} fill="#f59e0b" />
                  <circle cx={cx} cy={cy} r={183} fill="#0f172a" />
                  <g
                    style={{
                      transformOrigin: '200px 200px',
                      transform: `rotate(${rotDeg}deg)`,
                      transition: isSpin ? `transform ${durMs}ms cubic-bezier(0.16, 1, 0.3, 1)` : 'none'
                    }}
                  >
                    {wItems.map((it, idx) => {
                      const sDeg = idx * sliceAng - 90;
                      const eDeg = (idx + 1) * sliceAng - 90;
                      const mDeg = sDeg + sliceAng / 2;
                      const flip = mDeg > 90 && mDeg < 270;
                      const txt = String(it.label || '').slice(0, n <= 10 ? 18 : 13);
                      const fSz = n <= 6 ? 16 : n <= 12 ? 13 : 10.5;
                      return (
                        <g key={it.id || idx}>
                          <path d={buildArc(sDeg, eDeg)} fill={it.color || defaultColors[idx % defaultColors.length]} stroke="#fff" strokeWidth="2" />
                          <g transform={`translate(${cx}, ${cy}) rotate(${mDeg})`}>
                            <text
                              x={flip ? -112 : 112}
                              y={0}
                              fill="#ffffff"
                              fontSize={fSz}
                              fontWeight="900"
                              textAnchor="middle"
                              dominantBaseline="central"
                              transform={flip ? 'rotate(180)' : undefined}
                              style={{ paintOrder: 'stroke fill', stroke: 'rgba(15,23,42,0.55)', strokeWidth: '2.5px' }}
                            >
                              {txt}
                            </text>
                          </g>
                        </g>
                      );
                    })}
                  </g>
                  <circle cx={cx} cy={cy} r={26} fill="#ffffff" stroke="#f59e0b" strokeWidth="5" />
                </svg>
              </div>
              {isWinner ? (
                <div className="w-full rounded-2xl bg-gradient-to-l from-amber-500/20 via-yellow-400/20 to-orange-500/20 border border-amber-400/60 px-4 py-3">
                  <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300">وقع الاختيار على البطل</div>
                  <div className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-0.5">{activeWheel.winnerLabel}</div>
                </div>
              ) : (
                <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  {isSpin ? 'جارٍ تدوير العجلة الآن... بالتوفيق للجميع!' : 'المدرب جاهز لتدوير عجلة الحظ الآن!'}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Live NagahHoot Interactive Game Arena Overlay (Zero PIN) */}
      {isNagahHootOpen && nagahHootState?.isActive && (
        <NagahHootPlayerArena
          presetStudent={{
            traineeId: currentTrainee?.id,
            traineeCode: activeStudentCode || currentTrainee?.code,
            realName: studentDisplayName || currentTrainee?.fullName || currentTrainee?.name,
            realPhotoUrl: getResolvedTraineePhoto(currentTrainee),
            groupId: currentTrainee?.groupId,
            groupName: currentTrainee?.groupName,
            branchId: currentTrainee?.branchId
          }}
          externalState={nagahHootState}
          externalTimer={nagahHootTimer}
          externalConnected={wsConnected || Boolean(nagahHootState?.isActive)}
          onSendEvent={(ev, data) => {
            const sentWs = wsConnRef.current ? wsConnRef.current.send(ev, data) : false;
            if (!sentWs && (ev === 'nagahhoot:join' || ev === 'nagahhoot:answer' || ev === 'nagahhoot:use_lifeline')) {
              const endpoint =
                ev === 'nagahhoot:join'
                  ? '/api/lab/nagahhoot/join'
                  : ev === 'nagahhoot:use_lifeline'
                  ? '/api/lab/nagahhoot/lifeline'
                  : '/api/lab/nagahhoot/answer';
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

      {/* Item 8: Targeted quiz received from the trainer (this student only) */}
      <TargetedQuizModal quiz={targetedQuiz} onClose={() => setTargetedQuiz(null)} />

      {/* ClassPoint-style Celebration Balloons & Applause on Points Earned or End-of-Session */}
      <CelebrationBalloonsOverlay
        isActive={balloonCelebration.isActive}
        title={balloonCelebration.title}
        subtitle={balloonCelebration.subtitle}
        pointsBadge={balloonCelebration.pointsBadge}
        durationMs={balloonCelebration.durationMs || 3800}
        onComplete={() => setBalloonCelebration((prev) => ({ ...prev, isActive: false }))}
      />

      {renderLabSetupModal()}

      {/* Student Floating Companion Button + Portfolio Modal */}
      <StudentFloatingButton
        student={{
          ...currentTrainee,
          fullName: studentName,
          code: studentCode,
          photoUrl: studentPhoto,
          stats: {
            stars: Math.max(0, Math.floor(currentPoints / 50)),
            rank: studentRank?.rank || 1,
            totalPeers: studentRank?.totalPeers || 1
          }
        }}
        handRaised={handRaised}
        unreadNotificationsCount={labHelpMessages.filter((m) => m.fromRole === 'trainer').length}
        sessionSecondsElapsed={
          clientLoggedInAtRef.current > 0
            ? Math.max(0, Math.floor((nowTickMs - clientLoggedInAtRef.current) / 1000))
            : 0
        }
        sharedFiles={sharedFilesHistory.map((f) => ({
          id: f.id,
          title: f.fileName,
          name: f.fileName,
          url: f.fileUrl || f.fileBase64
        }))}
        onToggleRaiseHand={() => {
          const next = !handRaised;
          setHandRaised(next);
          const sent = wsConnRef.current?.send('student:raise_hand', {
            studentCode: String(studentCode),
            studentName,
            raised: next
          });
          if (!sent) {
            fetch('/api/lab/raise-hand', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ studentCode: String(studentCode), studentName, raised: next })
            }).catch(() => {});
          }
        }}
        onHelpRequest={() => {
          setHandRaised(true);
          wsConnRef.current?.send('student:help_message', {
            studentCode: String(studentCode),
            studentName,
            text: 'أحتاج مساعدة فنية من المدرب على جهازي'
          });
          setWallToast('تم إرسال طلب المساعدة للمدرب بنجاح');
          window.setTimeout(() => setWallToast(''), 3500);
        }}
        onOpenMessageTrainer={() => {
          const el = document.querySelector('header button[aria-label*="مراسلة"], header button[title*="مساعدة"]') as HTMLButtonElement | null;
          el?.click();
        }}
        onOpenNotifications={() => {
          setWallToast(
            labHelpMessages.length > 0
              ? `آخر رسالة من المدرب: ${labHelpMessages[labHelpMessages.length - 1]?.text}`
              : 'لا توجد إشعارات جديدة حالياً'
          );
          window.setTimeout(() => setWallToast(''), 4000);
        }}
        onOpenFiles={() => {
          if (sharedFilesHistory[0]) {
            openFileItem(sharedFilesHistory[0]);
          } else {
            setWallToast('لا توجد ملفات مرسلة بعد في هذه الجلسة');
            window.setTimeout(() => setWallToast(''), 3500);
          }
        }}
        onOpenPortfolio={() => setIsPortfolioOpen(true)}
        onToast={(msg) => {
          setWallToast(msg);
          window.setTimeout(() => setWallToast(''), 4000);
        }}
      />

      <StudentPortfolioModal
        isOpen={isPortfolioOpen}
        onClose={() => setIsPortfolioOpen(false)}
        student={{
          ...currentTrainee,
          fullName: studentName,
          code: studentCode,
          photoUrl: studentPhoto,
          stats: {
            stars: Math.max(0, Math.floor(currentPoints / 50)),
            rank: studentRank?.rank || 1,
            totalPeers: studentRank?.totalPeers || 1
          }
        }}
      />

      {/* Hidden Private Audio Whisper Receiver Element + Gentle Live Indicator */}
      <audio ref={whisperAudioRef} autoPlay playsInline className="hidden" />
      {whisperIncoming?.active && (
        <div
          dir="rtl"
          className="fixed bottom-4 left-4 z-[260] px-4 py-2 rounded-2xl bg-emerald-600 text-white shadow-2xl border border-emerald-300/60 flex items-center gap-2 text-xs font-black animate-pulse"
        >
          <span>🎧</span>
          <span>{whisperIncoming.trainerName} يهمس لك صوتياً الآن</span>
        </div>
      )}

      {/* Discreet Silent "Not Clear" Confusion Button (always available without embarrassing student) */}
      <button
        type="button"
        onClick={() => {
          const next = !confusedActive;
          setConfusedActive(next);
          wsConnRef.current?.send('lab:confusion_toggle', {
            studentCode,
            studentName,
            slideKey: liveScreenState?.title || 'current',
            active: next
          });
        }}
        title="إشارة صامتة للمدرب فقط (لا يراها زملاؤك) إذا كنت تحتاج إعادة شرح النقطة الحالية"
        className={`fixed bottom-4 right-4 z-[170] px-3 py-1.5 rounded-xl text-[11px] font-black shadow-lg border transition-all cursor-pointer ${
          confusedActive
            ? 'bg-rose-600 text-white border-rose-300 animate-pulse'
            : 'bg-white/95 dark:bg-slate-900/95 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-rose-400'
        }`}
      >
        {confusedActive ? 'تم إعلام المدرب بصمت ✓' : 'مش فاهم النقطة دي'}
      </button>

      {/* Student Spotlight Mirror Fullscreen Showcase (When Trainer Mirrors a Star Student's Screen to the Class) */}
      {studentSpotlight?.active &&
        studentSpotlight.latestFrame &&
        studentSpotlight.studentCode.toUpperCase() !== String(studentCode || '').toUpperCase() && (
          <div className="fixed inset-0 z-[225] bg-slate-950/95 flex flex-col" dir="rtl">
            <div className="px-4 py-2.5 bg-gradient-to-l from-amber-500 via-orange-500 to-amber-500 text-slate-950 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 font-black text-xs sm:text-sm">
                <span>⭐</span>
                <span>شاشة زميلكم المبدع «{studentSpotlight.studentName}» — يشرح حله للفصل الآن!</span>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-slate-950 text-amber-300 text-[10px] font-black">
                عرض مباشر
              </span>
            </div>
            <div className="flex-1 min-h-0 flex items-center justify-center p-3 overflow-hidden">
              <img
                src={studentSpotlight.latestFrame}
                alt={studentSpotlight.studentName}
                className="max-w-full max-h-full object-contain rounded-xl border-2 border-amber-400/60 shadow-2xl"
              />
            </div>
          </div>
        )}

      {/* Live Final Revision Fortune Wheel & Peer-Rescue Arena Overlay */}
      <StudentRevisionWheelOverlay
        arenaState={revisionArenaState}
        myStudentCode={studentCode}
        myStudentName={studentName}
        myAvailablePoints={currentPoints}
        cheerBursts={revisionCheerBursts}
        onSendCheer={(emoji, giftPoints = 0) => {
          sendRevisionStudentAction('revision:cheer', {
            studentCode,
            studentName,
            emoji,
            giftPoints
          });
        }}
        onSubmitSpotlightAnswer={(answer) => {
          sendRevisionStudentAction('revision:spotlight_answer', {
            studentCode,
            studentName,
            answer
          });
        }}
        onSubmitPeerRescueAnswer={(answer) => {
          sendRevisionStudentAction('revision:peer_answer', {
            studentCode,
            studentName,
            answer
          });
        }}
      />

      <footer className="w-full px-4 sm:px-6 py-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <span>النجاح للتدريب والاستشارات</span>
          <button
            type="button"
            onClick={openLabSetupModal}
            aria-label="إدارة المعمل"
            className="w-2.5 h-2.5 rounded-full bg-slate-400/45 hover:bg-amber-500 transition-colors cursor-pointer shrink-0"
          />
        </div>
        <span>
          {wsConnected
            ? 'متصل لحظياً بالمعمل'
            : kioskConnectionStatus === 'reconnecting'
            ? 'جاري إعادة الاتصال...'
            : 'مزامنة تلقائية'}
        </span>
      </footer>
    </div>
  );
};
