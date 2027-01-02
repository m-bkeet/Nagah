import React, { useState, useEffect } from 'react';
import { captureA4HtmlStringToCanvas } from '../utils/captureUtils';
import { printCertificateHtmlAsA4, buildA4CertificateStandaloneHtml, CERTIFICATE_LIGHT_THEMES, CertificateThemeId } from '../utils/certificatePrintHelper';
import { buildWallCertificateSrcDoc, FullscreenScaledCertIframe } from '../components/WallMediaAndCertBlocks';
import { resilientOfflineService } from '../services/resilientOfflineService';
import { cloudDb } from '../services/cloudDatabase';
import { ThemeQuickSwitcher } from '../components/ThemeQuickSwitcher';
import { 
  Users, Award, CheckCircle2, XCircle, Clock, ShieldCheck, Phone, BookOpen, 
  Search, Star, AlertCircle, LogOut, TrendingUp, Sparkles, Building, Download, 
  QrCode, ArrowRight, Calendar, DollarSign, Edit3, Camera, Send, MessageSquare, 
  Heart, Printer, X, Check, Mail, UserCheck, Receipt, Share2, Smartphone, FileText, Bell, Lock,
  ChevronDown, User, Shield, CreditCard, HelpCircle, Eye, EyeOff, ShieldAlert, Globe, Home
} from 'lucide-react';
import { LogoUpdateProgressRing } from '../components/LogoUpdateProgressRing';
import { connectLabWebSocket } from '../utils/labRealtimeClient';
import { PublicExcellenceWall } from '../components/PublicExcellenceWall';
import { PortalCollapsibleSidebar } from '../components/portal/PortalCollapsibleSidebar';
import { NextLectureWidget } from '../components/NextLectureWidget';
import { ElectronicPaymentWidget } from '../components/ElectronicPaymentWidget';
import { OfficialReceiptModal } from '../components/OfficialReceiptModal';
import { api } from '../services/api';
import { Trainee, TraineeBadge, TraineeEvaluation, AttendanceRecord, LabScheduleSlot, Payment } from '../types';
import { sessionEventsService, SessionEvent } from '../services/sessionEventsService';
import { SessionCelebrationOverlay } from '../components/SessionCelebrationOverlay';
import { AudioAutoplayUnlockBanner } from '../components/AudioAutoplayUnlockBanner';
import { LectureRecapManager } from '../components/homeworks/LectureRecapManager';
import { audioService } from '../services/audioService';
import { LatestSessionSummaryCard, TraineeSessionSummary } from '../components/LatestSessionSummaryCard';
import { getTraineeMonthlyLedger, formatShortArabicMonthName } from '../utils/paymentUtils';
import { getResolvedTraineePhoto } from '../utils/centerLogo';
import { detectStudentGender, getPortalShellClass } from '../utils/portalThemeHelper';
import { PlatformGuideModal } from '../components/PlatformGuideModal';
import { buildFourSectionPresetData, printStandardizedPaperExam } from '../utils/examPrintHelper';
import { buildRevisionBookletHtml, printHtmlAsA4Iframe, detectBookletPackForStudent, buildGradeMatchedPaperExamHtml } from '../utils/bookletPrintHelper';
import { getPublicBaseUrl } from '../utils/urlHelper';

interface ChildRecord extends Trainee {
  courseName: string;
  groupName: string;
  badges: TraineeBadge[];
  evaluations: TraineeEvaluation[];
  attendance: AttendanceRecord[];
  attendanceCount: number;
  totalAttendance: number;
  attendanceSummary?: { present: number; absent: number; late: number; excused: number; total: number; lastArchivedDate?: string };
  starsCount?: number;
  schedules: LabScheduleSlot[];
  payments?: Payment[];
  messages?: any[];
  assignments?: any[];
  homeworkArchiveNotes?: any[];
  recaps?: any[];
  exams?: any[];
  groupDetails?: any;
  trainer?: {
    id: string;
    name: string;
    phone: string;
    email: string;
    specialty: string;
    photoUrl?: string;
    branchName?: string;
  } | null;
}

interface PublicParentPortalViewProps {
  onBack?: () => void;
}

export const PublicParentPortalView: React.FC<PublicParentPortalViewProps> = ({ onBack }) => {
  const urlPrefillCode = React.useMemo(() => {
    if (typeof window === 'undefined') return '';
    try {
      const sp = new URLSearchParams(window.location.search);
      return (sp.get('code') || sp.get('studentCode') || '').trim();
    } catch {
      return '';
    }
  }, []);

  const parentPrefillCreds = React.useMemo(() => {
    if (typeof window === 'undefined') return { code: '', password: '' };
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

  const [codeOrPhone, setCodeOrPhone] = useState(() => parentPrefillCreds.code || urlPrefillCode);
  const [parentPasswordInput, setParentPasswordInput] = useState(() => parentPrefillCreds.password);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [requiresPassword, setRequiresPassword] = useState(true);
  const [forgotSupportInfo, setForgotSupportInfo] = useState<{ text: string; whatsappUrl?: string } | null>(null);
  const [mustChangePasswordFlag, setMustChangePasswordFlag] = useState(false);
  const [mustChangePasswordOpen, setMustChangePasswordOpen] = useState(false);
  const [pwdSecurityError, setPwdSecurityError] = useState('');
  const [isSavingForcedPwd, setIsSavingForcedPwd] = useState(false);
  const [pwdWhatsappNotifyUrl, setPwdWhatsappNotifyUrl] = useState('');

  // Main Parent Info State
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [parentNationalId, setParentNationalId] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [parentAddress, setParentAddress] = useState('');
  const [parentPhotoUrl, setParentPhotoUrl] = useState('');
  
  // Offline status states
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [isOfflineFallback, setIsOfflineFallback] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Children & Selection
  const [children, setChildren] = useState<ChildRecord[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<string>('');
  const [childAvatarFailed, setChildAvatarFailed] = useState(false);
  const [isChildSelectorOpen, setIsChildSelectorOpen] = useState(false);
  const [isLinkChildModalOpen, setIsLinkChildModalOpen] = useState(false);
  const [linkChildInput, setLinkChildInput] = useState('');
  const [isLinkingChild, setIsLinkingChild] = useState(false);
  const [linkChildError, setLinkChildError] = useState('');

  useEffect(() => {
    setChildAvatarFailed(false);
  }, [selectedChildId]);

  // UI Navigation Tabs
  const [activeTab, setActiveTab] = useState<'overview' | 'nagah_book' | 'recap' | 'exams' | 'courses' | 'finance' | 'messages'>('nagah_book');
  const [selectedExamReview, setSelectedExamReview] = useState<any | null>(null);
  const [previewCertModal, setPreviewCertModal] = useState<any | null>(null);
  const [previewCertTheme, setPreviewCertTheme] = useState<CertificateThemeId>('royal_gold');
  const [previewCertIsEn, setPreviewCertIsEn] = useState<boolean>(false);
  const [hideSecurityTip, setHideSecurityTip] = useState<boolean>(false);

  // Loading & Errors
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [paymentAccounts, setPaymentAccounts] = useState({ vodafoneCash: '01001500686', instapay: 'm_bkeet@instapay' });
  const [paymentReminderEnabled, setPaymentReminderEnabled] = useState<boolean>(false);
  const [dismissedFeeReminder, setDismissedFeeReminder] = useState<boolean>(false);

  // Drawers & Modals
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileSettingsOpen, setIsProfileSettingsOpen] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Parent Profile Edit Form State
  const [editParentName, setEditParentName] = useState('');
  const [editParentPhone, setEditParentPhone] = useState('');
  const [editParentNationalId, setEditParentNationalId] = useState('');
  const [editParentEmail, setEditParentEmail] = useState('');
  const [editParentAddress, setEditParentAddress] = useState('');
  const [editCurrentParentPassword, setEditCurrentParentPassword] = useState('');
  const [editParentPassword, setEditParentPassword] = useState('');
  const [editConfirmParentPassword, setEditConfirmParentPassword] = useState('');
  const [editParentPhoto, setEditParentPhoto] = useState('');
  const [isSavingParentProfile, setIsSavingParentProfile] = useState(false);
  const [parentProfileSaveMsg, setParentProfileSaveMsg] = useState('');

  // Student Info Edit Modal State
  const [isEditStudentModalOpen, setIsEditStudentModalOpen] = useState(false);
  const [editStudentNationalId, setEditStudentNationalId] = useState('');
  const [editStudentPhone, setEditStudentPhone] = useState('');
  const [editStudentPhotoUrl, setEditStudentPhotoUrl] = useState('');
  const [isUpdatingStudent, setIsUpdatingStudent] = useState(false);
  const [studentUpdateMsg, setStudentUpdateMsg] = useState('');

  // Direct Messaging State
  const [chatRecipientType, setChatRecipientType] = useState<'admin' | 'trainer'>('admin');
  const [chatMessageType, setChatMessageType] = useState<'message' | 'greeting'>('message');
  const [chatInputText, setChatInputText] = useState('');
  const [isSendingChatMessage, setIsSendingChatMessage] = useState(false);
  const [chatSuccessNotice, setChatSuccessNotice] = useState('');
  const [entryExitLogs, setEntryExitLogs] = useState<Array<{
    type: 'login' | 'exit' | 'attendance';
    actorRole: string;
    detail: string;
    timestamp: string;
  }>>([]);
  const [localArchivedReports, setLocalArchivedReports] = useState<any[]>([]);
  const [showLocalArchiveList, setShowLocalArchiveList] = useState(false);

  // Receipt Modal State
  const [selectedReceipt, setSelectedReceipt] = useState<Payment | null>(null);

  // Payment Proof Upload State
  const [isUploadProofModalOpen, setIsUploadProofModalOpen] = useState(false);
  const [proofAmount, setProofAmount] = useState<number>(0);
  const [proofMonth, setProofMonth] = useState<string>('أغسطس 2026');
  const [proofMethod, setProofMethod] = useState<string>('vodafone_cash');
  const [proofNotes, setProofNotes] = useState<string>('');
  const [proofImageBase64, setProofImageBase64] = useState<string>('');
  const [isSubmittingProof, setIsSubmittingProof] = useState<boolean>(false);
  const [proofNoticeMsg, setProofNoticeMsg] = useState<string>('');

  const [parentToasts, setParentToasts] = useState<Array<{ id: string; text: string; type: 'success' | 'error' | 'info' | 'warning' }>>([]);

  const showParentToast = (text: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4);
    setParentToasts(prev => [...prev, { id, text, type }]);
    setTimeout(() => {
      setParentToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  const handleFileChangeForProof = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showParentToast('حجم الصورة كبير جداً. يرجى اختيار صورة أقل من 5 ميجابايت.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setProofImageBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitPaymentProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChild) return;
    if (!proofAmount || proofAmount <= 0) {
      showParentToast('يرجى كتابة مبلغ السداد الصحيح', 'warning');
      return;
    }
    if (!proofImageBase64) {
      showParentToast('يرجى إرفاق صورة إيصال الدفع أو لقطة الشاشة', 'warning');
      return;
    }

    setIsSubmittingProof(true);
    setProofNoticeMsg('');
    try {
      const res = await api.submitParentPaymentProof({
        traineeId: selectedChild.id,
        amount: proofAmount,
        paymentMethod: proofMethod,
        targetMonth: proofMonth,
        notes: proofNotes,
        proofImageUrl: proofImageBase64,
        submittedByParentName: parentName
      });

      if (res.success) {
        setProofNoticeMsg('تم رفع إيصال السداد بنجاح! الإيصال الآن قيد التحقق ومراجعة الإدارة ⏳');
        showParentToast('تم رفع إيصال السداد بنجاح وجارٍ التحقق منه! ⏳', 'success');
        setTimeout(() => {
          setIsUploadProofModalOpen(false);
          setProofImageBase64('');
          setProofNotes('');
          setProofNoticeMsg('');
          autoLoginParent();
        }, 1800);
      }
    } catch (err: any) {
      showParentToast(err.message || 'حدث خطأ أثناء رفع إيصال السداد', 'error');
    } finally {
      setIsSubmittingProof(false);
    }
  };

  // PWA Installation Prompt
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('parent_session_password');
    fetch('/api/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => {
        setPaymentReminderEnabled(s?.paymentReminderEnabled === true);
      })
      .catch(() => {});
    const token =
      sessionStorage.getItem('nagah_parent_portal_token') ||
      localStorage.getItem('nagah_parent_portal_token');
    const savedCode = localStorage.getItem('parent_session_code');
    if (token) {
      if (savedCode) setCodeOrPhone(savedCode);
      autoLoginParent();
    }
  }, []);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const autoLoginParent = async () => {
    if (typeof window === 'undefined') return;
    const token =
      sessionStorage.getItem('nagah_parent_portal_token') ||
      localStorage.getItem('nagah_parent_portal_token');
    if (!token) return;
    setError('');

    const isActuallyOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

    // 1. INSTANT 0MS LOAD: Render cached parent data from local memory immediately
    try {
      const cached = resilientOfflineService.getFromCache('parent');
      if (cached && Array.isArray(cached.children) && cached.children.length > 0) {
        populateParentData(cached);
        setIsLoading(false);
      } else {
        setIsLoading(true);
      }
    } catch (e) {
      setIsLoading(true);
    }

    // 2. SILENT TOKEN-AUTHENTICATED BACKGROUND REFRESH
    if (isActuallyOnline) {
      try {
        const res = await fetch('/api/parent/session-refresh', {
          method: 'GET',
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.success) {
          if (data.token) {
            sessionStorage.setItem('nagah_parent_portal_token', data.token);
            localStorage.setItem('nagah_parent_portal_token', data.token);
          }
          populateParentData(data);
          resilientOfflineService.saveToCache('parent', data);
          setIsOfflineFallback(false);
        } else if (res.status === 401 || res.status === 403 || res.status === 404) {
          localStorage.removeItem('parent_session_code');
          localStorage.removeItem('parent_session_password');
          localStorage.removeItem('nagah_parent_portal_token');
          sessionStorage.removeItem('nagah_parent_portal_token');
          sessionStorage.removeItem('nagah_parent_tab_session');
          setChildren([]);
        }
      } catch (err) {
        console.warn('[Parent Session Refresh] Background revalidation failed:', err);
      } finally {
        setIsLoading(false);
      }
    } else {
      setIsLoading(false);
    }
  };

  const populateParentData = (data: any) => {
    let pName = data.parentName || 'السيد ولي الأمر المحترم';
    setParentName(pName);
    setParentPhotoUrl(data.parentPhotoUrl || '');
    setChildren(data.children || []);
    setMustChangePasswordFlag(Boolean(data.mustChangePassword));
    if (data.paymentAccounts) {
      setPaymentAccounts(data.paymentAccounts);
    }
    if (data.children && data.children.length > 0) {
      // PRESERVE SELECTED CHILD: Do not overwrite if parent switched to another child!
      setSelectedChildId(prevId => {
        if (prevId && data.children.some((c: any) => c.id === prevId)) {
          return prevId;
        }
        return data.children[0].id;
      });
      const firstChild = data.children[0];
      setParentPhone(firstChild.parentPhone || firstChild.phone || '');
      setParentNationalId((firstChild as any).parentNationalId || '');
      setParentEmail((firstChild as any).parentEmail || firstChild.email || '');
      setParentAddress(firstChild.address || '');
    }
  };

  const getParentAuthHeaders = (withJson = true): Record<string, string> => {
    const token =
      typeof window !== 'undefined'
        ? sessionStorage.getItem('nagah_parent_portal_token') ||
          localStorage.getItem('nagah_parent_portal_token') ||
          sessionStorage.getItem('success_v7_token') ||
          localStorage.getItem('success_v7_token')
        : null;
    return {
      ...(withJson ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
  };

  const handleLinkChildSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkChildInput.trim()) return;
    setIsLinkingChild(true);
    setLinkChildError('');
    try {
      const res = await fetch('/api/parent/link-child', {
        method: 'POST',
        headers: getParentAuthHeaders(true),
        body: JSON.stringify({
          studentCodeOrPhone: linkChildInput.trim(),
          parentPhone: parentPhone || codeOrPhone
        })
      });
      const data = await res.json();
      if (res.ok && data.success && data.child) {
        if (data.token) {
          sessionStorage.setItem('nagah_parent_portal_token', data.token);
          localStorage.setItem('nagah_parent_portal_token', data.token);
        }
        setChildren(prev => {
          if (prev.some(c => c.id === data.child.id)) return prev;
          const updated = [...prev, data.child];
          const cached = resilientOfflineService.getFromCache('parent') || {};
          cached.children = updated;
          resilientOfflineService.saveToCache('parent', cached);
          return updated;
        });
        setSelectedChildId(data.child.id);
        setIsLinkChildModalOpen(false);
        setLinkChildInput('');
        showParentToast(data.message || `تم ربط الابن (${data.child.fullName}) بنجاح! 🎉`, 'success');
      } else {
        setLinkChildError(data.error || 'تعذر العثور على طالب بهذا الكود أو الهاتف. يرجى التأكد من الكود.');
      }
    } catch (err: any) {
      setLinkChildError(err.message || 'حدث خطأ في الاتصال بالخادم');
    } finally {
      setIsLinkingChild(false);
    }
  };

  const refreshParentData = async () => {
    try {
      const headers = getParentAuthHeaders(false);
      if (!headers.Authorization) return;
      const res = await fetch('/api/parent/session-refresh', {
        method: 'GET',
        headers
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        if (data.token) {
          sessionStorage.setItem('nagah_parent_portal_token', data.token);
          localStorage.setItem('nagah_parent_portal_token', data.token);
        }
        populateParentData(data);
        resilientOfflineService.saveToCache('parent', data);
        setIsOfflineFallback(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleInstallPwa = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') setDeferredPrompt(null);
    } else {
      showParentToast('لتثبيت التطبيق على هاتفك: في الآيفون اضغط زر المشاركة ثم "إضافة للشاشة الرئيسية"، وفي الأندرويد اضغط قائمة المتصفح ثم "تثبيت التطبيق".', 'info');
    }
  };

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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeOrPhone.trim()) {
      setError('يرجى إدخال كود الطالب أو رقم الهاتف المسجل في الخانة الأولى.');
      return;
    }
    if (!parentPasswordInput.trim()) {
      setRequiresPassword(true);
      setError('🔐 لحماية حساب ولي الأمر: يرجى كتابة رقم الهاتف / كود الطالب (لأول دخول) أو كلمة المرور الخاصة بكم في الخانة الثانية.');
      return;
    }
    setIsLoading(true);
    setError('');
    setForgotSupportInfo(null);

    const rawInput = codeOrPhone.trim();
    const rawSecret = parentPasswordInput.trim();
    const normalizedInput = normalizeDigits(rawInput).toLowerCase();
    const inputDigits = cleanPhoneDigits(rawInput);
    const secretDigits = cleanPhoneDigits(rawSecret);
    const isPhone = inputDigits.length >= 8;

    // --- Layer 1: Authenticated Express Server API ---
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const res = await fetch('/api/parent/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codeOrPhone: rawInput, password: rawSecret }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        localStorage.setItem('parent_session_code', rawInput);
        localStorage.removeItem('parent_session_password');
        if (data.token) {
          sessionStorage.setItem('nagah_parent_portal_token', data.token);
          localStorage.setItem('nagah_parent_portal_token', data.token);
        }
        localStorage.setItem('nagah_last_portal', 'parent');
        populateParentData(data);
        resilientOfflineService.saveToCache('parent', data);
        setIsOfflineFallback(false);
        if (data.mustChangePassword) {
          setMustChangePasswordOpen(true);
        }
        setIsLoading(false);
        return;
      }

      if (data?.requiresPassword || data?.needsPassword) {
        setRequiresPassword(true);
        setError(data.error || 'حساب ولي الأمر محمي. يرجى إدخال رقم التحقق أو كلمة المرور.');
        setIsLoading(false);
        return;
      }

      if (res.status === 404 || res.status === 401 || res.status === 429) {
        setError(data?.error || 'بيانات التحقق غير متطابقة. يرجى التأكد وإعادة المحاولة.');
        setIsLoading(false);
        return;
      }
    } catch (apiErr) {
      console.warn('[Parent Portal] Server unreachable, checking device-local offline cache...', apiErr);
    }

    // --- Layer 2: Device-local offline fallback ONLY when offline & two-factor pair matches ---
    const cached = resilientOfflineService.getFromCache('parent');
    if (cached && Array.isArray(cached.children) && cached.children.length > 0 && typeof navigator !== 'undefined' && !navigator.onLine) {
      const matches = cached.children.some((c: any) => {
        const cCode = normalizeDigits(c.code || '').trim().toLowerCase();
        const cPhone = cleanPhoneDigits(c.phone || '');
        const pPhone = cleanPhoneDigits(c.parentPhone || '');
        if (!isPhone) {
          return cCode === normalizedInput && secretDigits.length >= 8 && (cPhone === secretDigits || pPhone === secretDigits);
        }
        return (cPhone === inputDigits || pPhone === inputDigits) && normalizeDigits(rawSecret).toLowerCase() === cCode;
      });
      if (matches) {
        localStorage.setItem('parent_session_code', rawInput);
        populateParentData(cached);
        setIsOfflineFallback(true);
        setIsLoading(false);
        return;
      }
    }

    setError('بيانات الدخول غير صحيحة أو تعذر التحقق مع الخادم. تأكد من الكود ورقم الهاتف أو كلمة المرور.');
    setIsLoading(false);
  };

  const handleLogout = () => {
    const activeChild = children.find(c => c.id === selectedChildId) || children[0];
    if (activeChild?.id || parentName) {
      try {
        fetch('/api/portal/log-exit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            actorRole: 'parent',
            actorId: activeChild?.id || '',
            actorName: parentName || activeChild?.parentName || 'ولي أمر',
            actorCode: activeChild?.code || '',
            detail: activeChild?.fullName ? `تسجيل خروج ولي أمر الطالب ${activeChild.fullName}` : 'تسجيل خروج ولي الأمر'
          }),
          keepalive: true
        }).catch(() => {});
      } catch {}
    }
    localStorage.removeItem('parent_session_code');
    localStorage.removeItem('parent_session_password');
    localStorage.removeItem('nagah_parent_cache');
    localStorage.removeItem('nagah_parent_portal_token');
    sessionStorage.removeItem('nagah_parent_portal_token');
    sessionStorage.removeItem('nagah_parent_tab_session');
    if (localStorage.getItem('nagah_last_portal') === 'parent') {
      localStorage.removeItem('nagah_last_portal');
    }
    try {
      resilientOfflineService.saveToCache('parent', null);
    } catch (e) {}
    setChildren([]);
    setSelectedChildId('');
    setParentName('');
    setCodeOrPhone('');
    setError('');
    setEntryExitLogs([]);
    setLocalArchivedReports([]);
    setIsOfflineFallback(false);
    if (onBack) {
      onBack();
    } else if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  };

  const selectedChild = children.find(c => c.id === selectedChildId) || children[0];
  const parentMessages = selectedChild?.messages || [];

  const sortedChildRecaps = React.useMemo(() => {
    const raw = Array.isArray(selectedChild?.recaps) ? [...selectedChild.recaps] : [];
    return raw.sort((a: any, b: any) => {
      const ta = new Date(a?.createdAt || a?.sessionDate || a?.date || 0).getTime();
      const tb = new Date(b?.createdAt || b?.sessionDate || b?.date || 0).getTime();
      return tb - ta;
    });
  }, [selectedChild?.recaps]);

  const activeLectureReport = sortedChildRecaps[0] || null;

  // Auto-archive replaced/older lecture reports strictly in localStorage on the parent's device (0 Firestore quota)
  useEffect(() => {
    const childKey = selectedChild?.id || selectedChild?.code;
    if (!childKey) {
      setLocalArchivedReports([]);
      return;
    }
    const storageKey = `nagah_parent_report_archive_${childKey}`;
    const activePointerKey = `nagah_parent_active_report_${childKey}`;
    const getRecapKey = (r: any) => String(r?.id || `${r?.title || ''}_${r?.sessionDate || r?.date || r?.createdAt || ''}`);

    try {
      const existingRaw = localStorage.getItem(storageKey);
      const existing: any[] = existingRaw ? JSON.parse(existingRaw) : [];
      const archivedMap = new Map<string, any>();
      if (Array.isArray(existing)) {
        existing.forEach((item: any) => {
          if (item) archivedMap.set(getRecapKey(item), item);
        });
      }

      // If a previously active report was replaced by a newer report, move it to local archive automatically
      const prevActiveRaw = localStorage.getItem(activePointerKey);
      if (prevActiveRaw && activeLectureReport) {
        try {
          const prevActive = JSON.parse(prevActiveRaw);
          if (prevActive && getRecapKey(prevActive) !== getRecapKey(activeLectureReport)) {
            archivedMap.set(getRecapKey(prevActive), {
              ...prevActive,
              archivedAt: prevActive.archivedAt || new Date().toISOString()
            });
          }
        } catch {}
      }

      // Also archive every older recap behind the newest active one
      sortedChildRecaps.slice(1).forEach((oldRecap: any) => {
        if (!oldRecap) return;
        const k = getRecapKey(oldRecap);
        if (!archivedMap.has(k)) {
          archivedMap.set(k, {
            ...oldRecap,
            archivedAt: oldRecap.archivedAt || new Date().toISOString()
          });
        }
      });

      // Keep active report separate from archive list view
      if (activeLectureReport) {
        localStorage.setItem(activePointerKey, JSON.stringify(activeLectureReport));
        archivedMap.delete(getRecapKey(activeLectureReport));
      }

      const mergedList = Array.from(archivedMap.values()).sort((a: any, b: any) => {
        const ta = new Date(a?.createdAt || a?.sessionDate || a?.date || a?.archivedAt || 0).getTime();
        const tb = new Date(b?.createdAt || b?.sessionDate || b?.date || b?.archivedAt || 0).getTime();
        return tb - ta;
      }).slice(0, 60);

      localStorage.setItem(storageKey, JSON.stringify(mergedList));
      setLocalArchivedReports(mergedList);
    } catch {
      setLocalArchivedReports(sortedChildRecaps.slice(1));
    }
  }, [selectedChild?.id, selectedChild?.code, activeLectureReport, sortedChildRecaps]);

  const downloadParentReportsHtml = (reports: any[], filenamePrefix: string) => {
    if (!reports || reports.length === 0 || !selectedChild) return;
    const escapeHtml = (v: any) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    const cardsHtml = reports
      .map((r: any, idx: number) => {
        const dateStr = r.sessionDate || r.date || (r.createdAt ? new Date(r.createdAt).toLocaleString('ar-EG') : '');
        const bodyText = r.summary || r.content || r.notes || r.description || '';
        const pointsList = Array.isArray(r.keyPoints || r.highlights || r.topics)
          ? (r.keyPoints || r.highlights || r.topics)
              .map((p: any) => `<li>${escapeHtml(typeof p === 'string' ? p : p?.title || p?.text || '')}</li>`)
              .join('')
          : '';
        return `<article class="card">
          <div class="meta"><span>#${idx + 1}</span><span>${escapeHtml(dateStr)}</span></div>
          <h2>${escapeHtml(r.title || 'تقرير المحاضرة')}</h2>
          ${bodyText ? `<p>${escapeHtml(bodyText).replace(/\n/g, '<br/>')}</p>` : ''}
          ${pointsList ? `<ul>${pointsList}</ul>` : ''}
          ${r.homework ? `<div class="hw"><strong>الواجب المطلوب:</strong> ${escapeHtml(r.homework)}</div>` : ''}
        </article>`;
      })
      .join('\n');

    const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"/>
      <title>تقارير الطالب ${escapeHtml(selectedChild.fullName)}</title>
      <style>
        body{font-family:Tahoma,Arial,sans-serif;background:#f8fafc;color:#0f172a;padding:24px;line-height:1.7}
        header{background:#0f172a;color:#fff;padding:18px 22px;border-radius:14px;margin-bottom:18px}
        header h1{margin:0 0 4px;font-size:20px}
        header p{margin:0;font-size:13px;opacity:.85}
        .card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:12px}
        .meta{display:flex;justify-content:space-between;font-size:11px;color:#64748b;margin-bottom:6px}
        .card h2{margin:0 0 8px;font-size:16px;color:#1e293b}
        .hw{margin-top:10px;background:#fef3c7;border:1px solid #fcd34d;padding:8px 10px;border-radius:8px;font-size:13px}
      </style></head><body>
      <header>
        <h1>أرشيف تقارير المحاضرات — ${escapeHtml(selectedChild.fullName)}</h1>
        <p>كود الطالب: ${escapeHtml(selectedChild.code)} | ${escapeHtml(selectedChild.courseName || '')} | تم الحفظ بتاريخ: ${new Date().toLocaleString('ar-EG')}</p>
      </header>
      ${cardsHtml}
    </body></html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filenamePrefix}-${selectedChild.code || 'student'}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Live polling for parent messages & child entry/exit timestamps
  useEffect(() => {
    if (!selectedChild?.id && !selectedChild?.code) return;

    const pollParentMessages = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      try {
        const queryId = selectedChild.id || selectedChild.code;
        const res = await fetch(`/api/parent/messages/${queryId}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.messages)) {
            setChildren(prevChildren =>
              prevChildren.map(c =>
                (c.id === selectedChild.id || c.code === selectedChild.code)
                  ? { ...c, messages: data.messages }
                  : c
              )
            );
          }
          if (data.success && Array.isArray(data.entryExitLogs)) {
            setEntryExitLogs(data.entryExitLogs);
          }
        }
      } catch (e) {
        // silent fail
      }
    };

    pollParentMessages();
  }, [selectedChild?.id, selectedChild?.code]);

  // Live real-time WebSocket listener for teacher-edited grades and answer sheet updates
  useEffect(() => {
    if (!selectedChild?.code && !selectedChild?.id) return;

    const conn = connectLabWebSocket({
      role: 'student',
      studentCode: selectedChild.code || '',
      studentName: selectedChild.fullName || selectedChild.name || '',
      branchId: selectedChild.branchId || 'branch-1',
      onEvent: (event, data) => {
        if (event !== 'lab:exam_grade_updated' || !data) return;
        const updCode = String(data.traineeCode || '').trim().toUpperCase();
        const updId = String(data.traineeId || '').trim().toUpperCase();
        const childCode = String(selectedChild.code || '').trim().toUpperCase();
        const childId = String(selectedChild.id || '').trim().toUpperCase();

        const isForThisChild = (updCode && updCode === childCode) || (updId && updId === childId);
        if (!isForThisChild) return;

        try { audioService.playStarSuccess(); } catch {}

        const applyUpdateToExam = (ex: any) => ({
          ...ex,
          id: data.resultId || ex.id,
          score: data.score !== undefined ? Number(data.score) : ex.score,
          totalMarks: data.totalMarks !== undefined ? Number(data.totalMarks) : ex.totalMarks,
          percentage: data.percentage !== undefined ? Number(data.percentage) : ex.percentage,
          rating: data.rating || ex.rating,
          notes: data.notes !== undefined ? data.notes : ex.notes,
          bonusMarks: data.bonusMarks !== undefined ? Number(data.bonusMarks) : (ex.bonusMarks || 0),
          bonusNote: data.bonusNote !== undefined ? data.bonusNote : (ex.bonusNote || ''),
          trainerEvaluation: data.trainerEvaluation !== undefined ? data.trainerEvaluation : (ex.trainerEvaluation || ''),
          updatedByTrainer: true,
          reviewedByName: data.reviewedByName || ex.reviewedByName,
          lastModifiedAt: data.lastModifiedAt || new Date().toISOString(),
          answerReview: Array.isArray(data.answerReview) && data.answerReview.length > 0 ? data.answerReview : ex.answerReview
        });

        setChildren(prevChildren =>
          prevChildren.map(c => {
            const cCode = String(c.code || '').trim().toUpperCase();
            const cId = String(c.id || '').trim().toUpperCase();
            if ((updCode && updCode === cCode) || (updId && updId === cId)) {
              const currentExams = Array.isArray(c.exams) ? c.exams : [];
              const matchIdx = currentExams.findIndex(
                (ex: any) => String(ex.examId || ex.id) === String(data.examId) || String(ex.id) === String(data.resultId)
              );
              let updatedExams: any[];
              if (matchIdx >= 0) {
                updatedExams = [...currentExams];
                updatedExams[matchIdx] = applyUpdateToExam(updatedExams[matchIdx]);
              } else {
                updatedExams = [
                  applyUpdateToExam({
                    id: data.resultId || `res-${data.examId}`,
                    examId: data.examId,
                    title: 'نتيجة اختبار معتمدة',
                    courseName: c.courseName || 'الدورة التدريبية'
                  }),
                  ...currentExams
                ];
              }
              return { ...c, exams: updatedExams };
            }
            return c;
          })
        );

        setSelectedExamReview((prev: any) => {
          if (!prev) return prev;
          if (String(prev.examId || prev.id) === String(data.examId) || String(prev.id) === String(data.resultId)) {
            return applyUpdateToExam(prev);
          }
          return prev;
        });

        const eventTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
        setParentNotifications(prev => [
          {
            id: 'grade-' + Date.now(),
            title: '✨ اعتماد وتحديث درجة الاختبار',
            message: `اعتمد المعلم درجة جديدة للابن/الابنة (${selectedChild.fullName}): ${data.score} من ${data.totalMarks} درجة بنجاح.`,
            time: eventTime,
            type: 'grade'
          },
          ...prev
        ]);
      }
    });

    return () => {
      conn.close();
    };
  }, [selectedChild?.id, selectedChild?.code]);

  // Session Celebration & Real-Time Event State for Parent
  const [showCelebrationOverlay, setShowCelebrationOverlay] = useState(false);
  const [celebrationData, setCelebrationData] = useState<{ title?: string; winnerName?: string; winnerPoints?: number }>({});
  const [parentNotifications, setParentNotifications] = useState<Array<{ id: string; title: string; message: string; time: string; type: string; createdAt?: string }>>([]);
  const [parentNotifLastReadAt, setParentNotifLastReadAt] = useState<number>(0);

  const loadParentNotifications = async (childObj: any) => {
    const childKey = String(childObj?.id || childObj?.code || '').trim();
    if (!childKey) return;
    try {
      const savedRead = Number(localStorage.getItem(`nagah_parent_notif_read_at_${childKey}`) || 0);
      setParentNotifLastReadAt(Number.isFinite(savedRead) ? savedRead : 0);
    } catch {}
    try {
      const res = await fetch(`/api/public/parent-notifications/${encodeURIComponent(childKey)}`);
      if (!res.ok) return;
      const json = await res.json();
      const fetched = Array.isArray(json?.notifications) ? json.notifications : [];
      setParentNotifications((prev) => {
        const mergedMap = new Map<string, any>();
        for (const item of [...prev, ...fetched]) {
          if (item?.id) mergedMap.set(String(item.id), item);
        }
        return Array.from(mergedMap.values())
          .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
          .slice(0, 40);
      });
    } catch {}
  };

  useEffect(() => {
    if (!selectedChild) return;
    loadParentNotifications(selectedChild);
  }, [selectedChild?.id, selectedChild?.code]);

  const unreadParentNotifCount = parentNotifications.filter((n) => {
    const ts = n.createdAt ? new Date(n.createdAt).getTime() : Date.now();
    return Number.isFinite(ts) && ts > parentNotifLastReadAt;
  }).length;

  useEffect(() => {
    const groupId = selectedChild?.groupDetails?.id || selectedChild?.groupId;
    if (!groupId || !selectedChild) return;

    const unsub = sessionEventsService.listenToGroupSessionEvents(groupId, (event: SessionEvent) => {
      const eventTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });

      if (event.eventType === 'SESSION_REMINDER') {
        audioService.playPreSessionAlert();
        setParentNotifications(prev => [{
          id: event.id,
          title: 'محاضرة الطالب تقترب...',
          message: `تنبيه: محاضرة ${event.courseName || selectedChild.courseName} للطالب ${selectedChild.fullName} تقترب...`,
          time: eventTime,
          type: 'reminder'
        }, ...prev]);
      } else if (event.eventType === 'SESSION_STARTED') {
        audioService.playSessionStartAlert();
        setParentNotifications(prev => [{
          id: event.id,
          title: 'بدأت المحاضرة الآن',
          message: `بدأت الآن محاضرة ${event.courseName || selectedChild.courseName} للطالب ${selectedChild.fullName}.`,
          time: eventTime,
          type: 'start'
        }, ...prev]);
      } else if (event.eventType === 'SESSION_FIVE_MINUTES') {
        audioService.playFiveMinuteWarningAlert();
        setParentNotifications(prev => [{
          id: event.id,
          title: 'تبقى 5 دقائق على نهاية المحاضرة',
          message: `تبقى 5 دقائق على انتهاء محاضرة الطالب ${selectedChild.fullName}. شكرًا لمتابعته وتشجيعه.`,
          time: eventTime,
          type: 'warning'
        }, ...prev]);
      } else if (event.eventType === 'SESSION_CELEBRATION' || event.eventType === 'SESSION_ENDED') {
        setCelebrationData({
          title: `محاضرة ${event.groupName || selectedChild.groupName}`,
          winnerName: event.starWinnerName,
          winnerPoints: event.starWinnerPoints
        });
        setShowCelebrationOverlay(true);
        setParentNotifications(prev => [{
          id: event.id,
          title: '🎉 انتهت المحاضرة',
          message: `انتهت محاضرة ${event.courseName || selectedChild.courseName}. أحسنت يا ${selectedChild.fullName} 👏`,
          time: eventTime,
          type: 'celebration'
        }, ...prev]);
      }
    });

    return () => unsub();
  }, [selectedChild]);

  // Open Parent Profile Edit Modal
  const handleOpenParentProfile = () => {
    setEditParentName(parentName.replace(/^السيد ولي الأمر \/ /, ''));
    setEditParentPhone(parentPhone || selectedChild?.parentPhone || selectedChild?.phone || '');
    setEditParentNationalId(parentNationalId || (selectedChild as any)?.parentNationalId || '');
    setEditParentEmail(parentEmail || (selectedChild as any)?.parentEmail || (selectedChild as any)?.email || '');
    setEditParentAddress(parentAddress || selectedChild?.address || '');
    setEditCurrentParentPassword('');
    setEditParentPassword('');
    setEditConfirmParentPassword('');
    setEditParentPhoto(parentPhotoUrl);
    setParentProfileSaveMsg('');
    setIsProfileSettingsOpen(true);
  };

  const handleForcedParentPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChild) return;
    setPwdSecurityError('');
    const newPwd = editParentPassword.trim();
    if (newPwd.length < 4) {
      setPwdSecurityError('يجب أن تتكون كلمة مرور ولي الأمر من 4 أحرف أو أرقام على الأقل.');
      return;
    }
    if (newPwd !== editConfirmParentPassword.trim()) {
      setPwdSecurityError('كلمة المرور وتأكيدها غير متطابقين.');
      return;
    }
    if (selectedChild.hasParentPassword && !editCurrentParentPassword.trim()) {
      setPwdSecurityError('يرجى كتابة كلمة المرور الحالية أو رمز الأمان المؤقت.');
      return;
    }
    setIsSavingForcedPwd(true);
    try {
      const res = await fetch('/api/parent/change-password', {
        method: 'POST',
        headers: getParentAuthHeaders(true),
        body: JSON.stringify({
          traineeId: selectedChild.id,
          currentPassword: editCurrentParentPassword.trim() || selectedChild.parentPhone || selectedChild.phone || selectedChild.code || '',
          newPassword: newPwd
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMustChangePasswordFlag(false);
        setMustChangePasswordOpen(false);
        setEditCurrentParentPassword('');
        setEditParentPassword('');
        setEditConfirmParentPassword('');
        setPwdWhatsappNotifyUrl(data.whatsappNotifyUrl || '');
        setChildren(prev => prev.map(c => ({ ...c, hasParentPassword: true })));
        showParentToast(data.message || '🔐 تم تأمين حساب ولي الأمر وإرسال إشعار الأمان للإدارة!', 'success');
      } else {
        setPwdSecurityError(data.error || 'تعذر حفظ كلمة المرور');
      }
    } catch {
      setPwdSecurityError('حدث خطأ في الاتصال بالخادم');
    } finally {
      setIsSavingForcedPwd(false);
    }
  };

  const handleSaveParentProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const newPwd = editParentPassword.trim();
    if (newPwd) {
      if (newPwd.length < 4) {
        showParentToast('يجب أن تتكون كلمة مرور ولي الأمر من 4 أحرف أو أرقام على الأقل.', 'warning');
        return;
      }
      if (newPwd !== editConfirmParentPassword.trim()) {
        showParentToast('كلمة المرور وتأكيدها غير متطابقين.', 'warning');
        return;
      }
      if (selectedChild?.hasParentPassword && !editCurrentParentPassword.trim()) {
        showParentToast('يرجى إدخال كلمة المرور الحالية قبل تعيين كلمة مرور جديدة.', 'warning');
        return;
      }
    }

    setIsSavingParentProfile(true);
    setParentProfileSaveMsg('');
    try {
      const res = await fetch('/api/parent/update-full-profile', {
        method: 'POST',
        headers: getParentAuthHeaders(true),
        body: JSON.stringify({
          traineeId: selectedChild?.id,
          parentPhone: editParentPhone,
          parentName: editParentName,
          parentNationalId: editParentNationalId,
          parentEmail: editParentEmail,
          address: editParentAddress,
          currentPassword: editCurrentParentPassword.trim() || undefined,
          parentPortalPassword: newPwd || undefined,
          parentPhotoUrl: editParentPhoto
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setParentProfileSaveMsg(data.alertNotice || data.message || 'تم حفظ وتحديث بيانات ملف ولي الأمر بنجاح! ✓');
        setParentName(editParentName);
        setParentPhone(editParentPhone);
        setParentNationalId(editParentNationalId);
        setParentEmail(editParentEmail);
        setParentAddress(editParentAddress);
        setParentPhotoUrl(editParentPhoto);
        setEditCurrentParentPassword('');
        setEditParentPassword('');
        setEditConfirmParentPassword('');
        if (newPwd) {
          setMustChangePasswordFlag(false);
          setChildren(prev => prev.map(c => ({ ...c, hasParentPassword: true })));
        }
        if (data.whatsappNotifyUrl) {
          setPwdWhatsappNotifyUrl(data.whatsappNotifyUrl);
        }

        setTimeout(() => {
          setIsProfileSettingsOpen(false);
          refreshParentData();
        }, 1200);
      } else {
        showParentToast(data.error || 'حدث خطأ أثناء حفظ البيانات', 'error');
      }
    } catch (err) {
      showParentToast('حدث خطأ بالاتصال بالخادم', 'error');
    } finally {
      setIsSavingParentProfile(false);
    }
  };

  // Open Student Edit Modal
  const handleOpenStudentEdit = () => {
    if (!selectedChild) return;
    setEditStudentNationalId(selectedChild.nationalId || '');
    setEditStudentPhone(selectedChild.phone || '');
    setEditStudentPhotoUrl(getResolvedTraineePhoto(selectedChild));
    setStudentUpdateMsg('');
    setIsEditStudentModalOpen(true);
  };

  const handleSaveStudentInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChild) return;
    setIsUpdatingStudent(true);
    setStudentUpdateMsg('');
    try {
      const res = await fetch('/api/parent/update-student', {
        method: 'POST',
        headers: getParentAuthHeaders(true),
        body: JSON.stringify({
          traineeId: selectedChild.id,
          nationalId: editStudentNationalId,
          phone: editStudentPhone,
          photoUrl: editStudentPhotoUrl
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStudentUpdateMsg('تم تحديث بيانات وصورة الطالب بنجاح! ✓');
        showParentToast('تم تحديث بيانات وصورة الطالب بنجاح! ✓', 'success');
        setTimeout(() => {
          setIsEditStudentModalOpen(false);
          refreshParentData();
        }, 1200);
      } else {
        showParentToast(data.error || 'حدث خطأ أثناء التحديث', 'error');
      }
    } catch (err) {
      showParentToast('حدث خطأ بالاتصال بالخادم', 'error');
    } finally {
      setIsUpdatingStudent(false);
    }
  };

  // Send Direct Message to Admin or Trainer
  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChild || !chatInputText.trim()) return;
    setIsSendingChatMessage(true);
    setChatSuccessNotice('');
    try {
      const parentToken =
        sessionStorage.getItem('nagah_parent_portal_token') ||
        localStorage.getItem('nagah_parent_portal_token') ||
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token');
      const res = await fetch('/api/parent/send-message', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(parentToken ? { Authorization: `Bearer ${parentToken}` } : {})
        },
        body: JSON.stringify({
          traineeId: selectedChild.id,
          senderName: parentName || selectedChild.parentName,
          recipientType: chatRecipientType,
          recipientId: chatRecipientType === 'trainer' ? selectedChild.trainer?.id : '',
          trainerName: selectedChild.trainer?.name || '',
          message: chatInputText,
          messageType: chatMessageType
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setChatInputText('');
        setChatSuccessNotice('تم إرسال رسالتك بنجاح وسيتواصل معك الفريق قريباً! 💬');
        showParentToast('تم إرسال رسالتك بنجاح وسيتواصل معك الفريق قريباً! 💬', 'success');
        if (selectedChild.messages) {
          selectedChild.messages.unshift(data.message);
          if (data.aiReply) {
            selectedChild.messages.unshift(data.aiReply);
          }
        }
        refreshParentData();
        setTimeout(() => setChatSuccessNotice(''), 4000);
      } else {
        showParentToast(data.error || 'حدث خطأ أثناء إرسال الرسالة', 'error');
      }
    } catch (err) {
      showParentToast('حدث خطأ في الاتصال بالشبكة', 'error');
    } finally {
      setIsSendingChatMessage(false);
    }
  };

  // Download Full-Bleed A4 Landscape Certificate PNG Image (2246×1588px exact 297:210)
  const handleDownloadCertImage = async (certIdOrObj: any, certName?: string) => {
    const certsList: any[] = (selectedChild as any)?.certificates || [];
    const certObj = typeof certIdOrObj === 'object'
      ? certIdOrObj
      : certsList.find((c: any) => c.id === certIdOrObj) || {};
    const serial = certObj.serialNumber || certObj.certificateNumber || certObj.id || '';
    const code = certObj.traineeCode || selectedChild?.code || '';
    const resolvedPhoto = getResolvedTraineePhoto(selectedChild) || selectedChild?.photoUrl || certObj?.traineePhoto || '';
    const verifyUrl = certObj.verifyUrl || (serial ? `${window.location.origin}/?verify=${encodeURIComponent(serial)}${code ? `&code=${encodeURIComponent(code)}` : ''}` : undefined);
    try {
      const a4Html = buildA4CertificateStandaloneHtml({
        ...certObj,
        traineeName: certObj.traineeName || certName || selectedChild?.fullName || (selectedChild as any)?.name || 'الطالب المتميز',
        traineeNameEn: (selectedChild as any)?.englishName || certObj.traineeNameEn || undefined,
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
      showParentToast('تم تنزيل الشهادة بمقاس A4 كامل عالي الدقة بنجاح! 🎉', 'success');
    } catch (err) {
      showParentToast('حدث خطأ أثناء تنزيل الشهادة كصورة', 'error');
    }
  };

  // Share Application with Direct App Download Links
  const handleShareApp = () => {
    const shareText = `🚀 حمّل تطبيق "بوابة الطالب الذكية - مركز النجاح للتدريب والاستشارات" الآن!
ليتمكن ابنك من متابعة دروسه، تسليم واجباته وصححها بالذكاء الاصطناعي، ومنافس زملائه على أوسمة الصدارة! 🏆

📱 روابط التحميل المباشرة:
🤖 للأندرويد (Google Play): https://play.google.com/store/apps/details?id=com.nagah.center
🍎 للأيفون (App Store): https://apps.apple.com/app/id164783389
💻 لويندوز والكمبيوتر (PWA): ${getPublicBaseUrl()}

سجّل دخول ابنك بكود الطالب واستمتع بتجربة تعلم ممتازة! ✨`;

    if (navigator.share) {
      navigator.share({
        title: 'بوابة الطالب - مركز النجاح',
        text: shareText,
        url: getPublicBaseUrl()
      }).catch(() => {
        navigator.clipboard.writeText(shareText);
        showParentToast('📋 تم نسخ رابط ونص تحميل التطبيق بنجاح! يمكنك مشاركته مع العائلة والطلاب على واتساب وفيسبوك.', 'success');
      });
    } else {
      navigator.clipboard.writeText(shareText);
      showParentToast('📋 تم نسخ رابط ونص تحميل التطبيق بنجاح! يمكنك مشاركته مع العائلة والطلاب على واتساب وفيسبوك.', 'success');
    }
  };

  const childGender = children.length > 0 ? detectStudentGender(selectedChild) : 'neutral';
  const portalShellClass = getPortalShellClass(childGender);
  const headerAccentBorder =
    childGender === 'female'
      ? 'border-pink-200/80 dark:border-pink-500/25'
      : childGender === 'male'
      ? 'border-sky-200/80 dark:border-sky-500/25'
      : 'border-slate-200/90 dark:border-slate-800';
  const profileCardAccentBorder =
    childGender === 'female'
      ? 'border-pink-200/80 dark:border-pink-500/25'
      : childGender === 'male'
      ? 'border-sky-200/80 dark:border-sky-500/25'
      : 'border-slate-200 dark:border-slate-800';

  return (
    <div className={`${portalShellClass} fixed inset-0 w-full h-[100dvh] max-h-[100dvh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100 font-sans antialiased dir-rtl select-none`}>
      
      {/* Slim Adaptive Top Header */}
      <header className={`h-14 shrink-0 z-40 bg-white/85 dark:bg-slate-900/80 border-b ${headerAccentBorder} px-3 sm:px-4 xl:px-6 shadow-xs w-full safe-top backdrop-blur-xl flex items-center`}>
        <div className="max-w-[1440px] w-full mx-auto flex items-center justify-between gap-2">
          
          {/* Brand Logo-as-Home & Name */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="relative shrink-0 select-none" aria-label="النجاح للتدريب والاستشارات">
              <LogoUpdateProgressRing size={40} strokeWidth={2.2}>
                <div className="w-9 h-9 rounded-full bg-white p-0.5 border border-amber-300/80 shadow-xs overflow-hidden flex items-center justify-center">
                  <img src="/logo.png" alt="النجاح للتدريب والاستشارات" className="w-full h-full object-contain rounded-full" />
                </div>
              </LogoUpdateProgressRing>
            </div>
            <div className="min-w-0">
              <h1 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-tight truncate">بوابة ولي الأمر</h1>
              <p className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold truncate hidden sm:block">النجاح للتدريب والاستشارات</p>
            </div>
          </div>

          {/* Direct Action Icons (Compact ? help, zero clutter) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <ThemeQuickSwitcher />
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="w-8 h-8 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center shrink-0 cursor-pointer"
              title="دليل وتعليمات ولي الأمر"
              aria-label="المساعدة"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {children.length > 0 && (
              <>
                <button
                  onClick={() => setActiveTab('messages')}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 border border-slate-200 dark:border-slate-700 relative shrink-0 cursor-pointer"
                  title="الرسائل والمحادثات"
                >
                  <MessageSquare className="w-4 h-4" />
                  {parentMessages.length > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-emerald-600 text-white text-[9px] font-black rounded-full flex items-center justify-center tabular-nums">
                      {parentMessages.length > 9 ? '9+' : parentMessages.length}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => {
                    setIsNotificationsOpen(true);
                    const nowTs = Date.now();
                    setParentNotifLastReadAt(nowTs);
                    const childKey = String(selectedChild?.id || selectedChild?.code || '').trim();
                    if (childKey) {
                      try {
                        localStorage.setItem(`nagah_parent_notif_read_at_${childKey}`, String(nowTs));
                      } catch {}
                    }
                    if (selectedChild) loadParentNotifications(selectedChild);
                  }}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-amber-600 dark:text-amber-400 border border-slate-200 dark:border-slate-700 relative shrink-0 cursor-pointer"
                  title="التنبيهات"
                >
                  <Bell className="w-4 h-4" />
                  {unreadParentNotifCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-rose-600 text-white text-[9px] font-black rounded-full flex items-center justify-center tabular-nums">
                      {unreadParentNotifCount > 9 ? '9+' : unreadParentNotifCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={handleOpenParentProfile}
                  className="p-2 sm:px-2.5 sm:py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 flex items-center gap-1 shrink-0 cursor-pointer"
                  title="حسابي"
                >
                  <User className="w-4 h-4" />
                  <span className="hidden md:inline text-xs font-bold">حسابي</span>
                </button>

                <button
                  onClick={handleLogout}
                  className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 shrink-0 cursor-pointer"
                  title="خروج"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Floating Offline Status & Security Toasts (Direct children of root, zero clipping!) */}
      {children.length > 0 && (!isOnline || isOfflineFallback) && (
        <div className="fixed top-[62px] left-3 right-3 sm:right-auto sm:left-4 sm:max-w-sm z-[99980] rounded-2xl bg-indigo-700/95 backdrop-blur-md border border-indigo-400/50 text-white font-bold text-xs py-2.5 px-3.5 shadow-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-300" />
          <span>وضع عدم الاتصال نشط — تم تحميل آخر بيانات محفوظة محلياً.</span>
        </div>
      )}
      {children.length > 0 && mustChangePasswordFlag && !hideSecurityTip && (
        <div className="fixed top-[62px] left-3 right-3 sm:right-auto sm:left-4 sm:max-w-sm z-[99990] rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-indigo-300 dark:border-indigo-500/50 px-3.5 py-2.5 shadow-2xl flex items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-900 dark:text-slate-100 truncate">عيّن كلمة مرور لحسابك</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setHideSecurityTip(true);
                setMustChangePasswordOpen(true);
              }}
              className="px-2.5 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[11px] cursor-pointer"
            >
              تعيين
            </button>
            <button
              type="button"
              onClick={() => setHideSecurityTip(true)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
      {children.length > 0 && pwdWhatsappNotifyUrl && (
        <div className="fixed top-[62px] left-3 right-3 sm:right-auto sm:left-4 sm:max-w-sm z-[99989] rounded-2xl bg-emerald-50/95 dark:bg-emerald-950/95 backdrop-blur-md border border-emerald-300 dark:border-emerald-700 px-3.5 py-2.5 shadow-2xl flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-emerald-900 dark:text-emerald-100 truncate">تم تحديث كلمة المرور بنجاح</span>
          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={pwdWhatsappNotifyUrl}
              target="_blank"
              rel="noreferrer"
              className="px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px]"
            >
              واتساب
            </a>
            <button type="button" onClick={() => setPwdWhatsappNotifyUrl('')} className="p-1 text-slate-500 dark:text-slate-300 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 2. SCROLLABLE MIDDLE BODY */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar pb-20 md:pb-8">

        {/* 2. ADAPTIVE 3-DEVICE MAIN CONTAINER (Mobile -> 14" Laptop -> 20-24" Desktop) */}
        <main className="max-w-[1440px] w-full mx-auto px-2.5 sm:px-4 md:px-5 xl:px-7 py-3 sm:py-4 xl:py-5 space-y-3.5 sm:space-y-4">

        {/* LOGIN SCREEN (If not logged in) */}
        {children.length === 0 ? (
          <div className="max-w-md mx-auto my-6 sm:my-10 p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-5">
            <div className="text-center space-y-2">
              <div className="flex justify-center">
                <LogoUpdateProgressRing size={74} strokeWidth={3}>
                  <div className="w-16 h-16 rounded-full bg-white dark:bg-slate-800 p-0.5 border border-indigo-300/80 shadow-sm overflow-hidden flex items-center justify-center">
                    <img src="/logo.png" alt="مركز النجاح" className="w-full h-full object-contain rounded-full" />
                  </div>
                </LogoUpdateProgressRing>
              </div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">دخول ولي الأمر</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                أدخل كود الطالب ورقم الهاتف المسجل (أو كلمة المرور الخاصة بكم)
              </p>
            </div>

            {urlPrefillCode && (
              <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 text-indigo-800 dark:text-indigo-200 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-black">تمت قراءة كود الطالب ({urlPrefillCode}) من البطاقة الذكية</p>
                  <p className="text-[11px] opacity-90 mt-0.5">
                    أدخل رقم الهاتف المسجل أو كلمة مرور ولي الأمر لعرض تقارير الحضور والنتائج بأمان.
                  </p>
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

            <form onSubmit={handleLogin} autoComplete="off" className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">كود الطالب أو رقم الهاتف المسجل *</label>
                <input
                  type="text"
                  name="nagah_parent_entry_id"
                  id="nagah_parent_entry_id"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-autocomplete="none"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  data-bwignore="true"
                  data-form-type="other"
                  required
                  value={codeOrPhone}
                  onChange={(e) => setCodeOrPhone(e.target.value)}
                  placeholder="أدخل كود الطالب أو رقم الهاتف..."
                  className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm font-mono text-center shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center justify-between">
                  <span>رقم الهاتف / كود الطالب (لأول دخول) أو كلمة المرور *</span>
                  <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold">🔒 مطلوب</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="nagah_parent_entry_key"
                    id="nagah_parent_entry_key"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-autocomplete="none"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    data-bwignore="true"
                    data-form-type="other"
                    required
                    value={parentPasswordInput}
                    onChange={(e) => setParentPasswordInput(e.target.value)}
                    placeholder="أدخل رمز التحقق أو كلمة مرور ولي الأمر..."
                    className={`w-full px-10 py-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-indigo-400/70 dark:border-indigo-500/50 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm font-mono text-center shadow-xs ${
                      showLoginPassword ? '' : '[-webkit-text-security:disc]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(p => !p)}
                    className="absolute left-3 top-3 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    title={showLoginPassword ? 'إخفاء' : 'إظهار'}
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="text-left mt-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!codeOrPhone.trim()) return showParentToast('الرجاء كتابة كود الطالب أو رقم الهاتف أولاً.', 'warning');
                      try {
                        const res = await fetch('/api/parent/forgot-password', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ codeOrPhone: codeOrPhone.trim(), portalType: 'parent' })
                        });
                        const data = await res.json();
                        setForgotSupportInfo({
                          text: data.message || data.error || 'تم تسجيل طلب المساعدة.',
                          whatsappUrl: data.whatsappSupportUrl
                        });
                        showParentToast('تم إشعار الإدارة بطلب رمز الأمان المؤقت', data.success ? 'success' : 'info');
                      } catch {
                        showParentToast('تعذر طلب رمز الأمان المؤقت', 'error');
                      }
                    }}
                    className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    نسيت كلمة مرور ولي الأمر؟ اطلب رمز أمان مؤقت 🔐
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>{error}</span>
                </div>
              )}

              {/* Security guarantee notice */}
              <div className="flex items-center gap-2 py-2 px-3 bg-indigo-50/70 dark:bg-indigo-950/30 rounded-xl border border-indigo-200 dark:border-indigo-800/60">
                <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span className="text-[10px] text-indigo-900 dark:text-indigo-200 font-bold">
                  جلستك مؤمنة بتشفير خاص ولا يتم تخزين كلمة المرور على الجهاز
                </span>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center gap-2 active:scale-98"
              >
                {isLoading ? 'جاري التحقق من سجلات الأبناء...' : 'دخول ومتابعة الأبناء 🔍'}
              </button>
            </form>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <button
                type="button"
                onClick={() => {
                  try {
                    sessionStorage.setItem(
                      'nagah_portal_prefill_creds',
                      JSON.stringify({ code: codeOrPhone.trim(), password: parentPasswordInput })
                    );
                  } catch {}
                  window.location.href = '/?view=student_portal';
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/30 dark:hover:bg-amber-900/40 text-amber-800 dark:text-amber-300 font-bold text-xs flex items-center justify-between transition-colors border border-amber-200/80 dark:border-amber-700/60 cursor-pointer"
              >
                <span>أنا طالب (الدخول لبوابة الطالب)</span>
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
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-center space-y-2.5">
              <button
                type="button"
                onClick={() => setShowGuideModal(true)}
                className="w-full py-2 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>عرض وتحميل كتيب تعليمات ولي الأمر PDF</span>
              </button>
              <button
                type="button"
                onClick={handleInstallPwa}
                className="inline-flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors"
              >
                <Smartphone className="w-4 h-4" />
                <span>تثبيت البوابة كتطبيق على هاتفك PWA</span>
              </button>
            </div>
          </div>
        ) : (
          /* LOGGED IN DASHBOARD */
          <div className="space-y-3 sm:space-y-4">
            {/* Sticky Unified Child Profile & Navigation Tabs (Pinned below header while scrolling) */}
            <div className="sticky top-0 z-30 -mx-2.5 sm:-mx-4 md:-mx-5 xl:-mx-7 px-2.5 sm:px-4 md:px-5 xl:px-7 pt-1 pb-2 bg-slate-50/88 dark:bg-slate-950/85 backdrop-blur-xl space-y-2 border-b border-slate-200/70 dark:border-slate-800/70">
            <div className={`bg-white/95 dark:bg-slate-900/90 backdrop-blur-md border ${profileCardAccentBorder} rounded-2xl p-2.5 sm:p-3 shadow-xs space-y-2`}>
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative shrink-0">
                    {(() => {
                      const childPhoto = getResolvedTraineePhoto(selectedChild);
                      const fallbackAvatarCls =
                        childGender === 'female'
                          ? 'from-pink-300 via-rose-400 to-fuchsia-500 text-white'
                          : childGender === 'male'
                          ? 'from-sky-300 via-blue-400 to-indigo-500 text-white'
                          : 'from-amber-300 to-amber-500 text-slate-950';
                      const avatarRingCls =
                        childGender === 'female'
                          ? 'border-pink-400 dark:border-pink-400/80'
                          : childGender === 'male'
                          ? 'border-sky-400 dark:border-sky-400/80'
                          : 'border-amber-400';
                      return childPhoto && !childAvatarFailed ? (
                        <img
                          src={childPhoto}
                          alt={selectedChild?.fullName || 'صورة الطالب'}
                          referrerPolicy="no-referrer"
                          onError={() => setChildAvatarFailed(true)}
                          className={`w-11 h-11 rounded-xl object-cover border-2 ${avatarRingCls} shadow-xs`}
                        />
                      ) : (
                        <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${fallbackAvatarCls} font-black text-base flex items-center justify-center shadow-xs border-2 border-white/80 dark:border-slate-800`}>
                          {selectedChild?.fullName?.trim().charAt(0) || 'ط'}
                        </div>
                      );
                    })()}
                    <button
                      onClick={handleOpenStudentEdit}
                      title="تعديل الصورة"
                      className="no-3d absolute -bottom-1 -left-1 p-0.5 bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 rounded-md border border-amber-400 shadow-xs cursor-pointer"
                    >
                      <Camera className="w-2.5 h-2.5" />
                    </button>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <h2 className="text-sm font-black text-slate-900 dark:text-white truncate">{selectedChild?.fullName}</h2>
                      <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400 shrink-0">{selectedChild?.code}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {selectedChild?.courseName || 'الدورة التدريبية'} · {selectedChild?.groupName || 'المجموعة'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setLinkChildError('');
                    setLinkChildInput('');
                    setIsLinkChildModalOpen(true);
                  }}
                  className="no-3d portal-tab-3d px-3 py-1.5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-[11px] border border-amber-500/60 shrink-0 cursor-pointer"
                  title="ربط ابن آخر"
                >
                  + ربط
                </button>
              </div>

              {/* Compact 1-tap sibling switcher (only shown when > 1 child) */}
              {children.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pt-1.5 border-t border-slate-100/90 dark:border-slate-800 custom-scrollbar">
                  {children.map((child) => {
                    const isSelected = selectedChild?.id === child.id;
                    const g = detectStudentGender(child);
                    const selectedCls =
                      g === 'female'
                        ? 'bg-gradient-to-b from-pink-500 to-rose-600 text-white border-pink-600 shadow-sm'
                        : g === 'male'
                        ? 'bg-gradient-to-b from-sky-500 to-blue-600 text-white border-sky-600 shadow-sm'
                        : 'bg-gradient-to-b from-indigo-500 to-indigo-600 text-white border-indigo-600 shadow-sm';
                    const unselectedCls =
                      g === 'female'
                        ? 'bg-pink-50/90 hover:bg-pink-100 dark:bg-pink-500/15 dark:hover:bg-pink-500/25 text-pink-800 dark:text-pink-200 border-pink-200 dark:border-pink-500/35 dark:border-b-pink-500/50'
                        : g === 'male'
                        ? 'bg-sky-50/90 hover:bg-sky-100 dark:bg-sky-500/15 dark:hover:bg-sky-500/25 text-sky-800 dark:text-sky-200 border-sky-200 dark:border-sky-500/35 dark:border-b-sky-500/50'
                        : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700';
                    return (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => setSelectedChildId(child.id)}
                        className={`no-3d portal-tab-3d px-3 py-1 rounded-xl font-bold text-[11px] border flex items-center gap-1.5 shrink-0 cursor-pointer ${
                          isSelected ? selectedCls : unselectedCls
                        }`}
                      >
                        <span className="truncate max-w-[120px]">{child.fullName?.split(' ').slice(0, 2).join(' ')}</span>
                        <span className="text-[9px] font-mono opacity-85">{child.code}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            </div>

            {/* DESKTOP COLLAPSIBLE RIGHT SIDEBAR + MAIN CONTENT */}
            <div className="md:flex md:items-start md:gap-4">
              <PortalCollapsibleSidebar
                storageKey="nagah_parent_portal_sidebar_collapsed"
                title="بوابة ولي الأمر"
                activeId={activeTab}
                onSelect={(id) => setActiveTab(id as any)}
                items={[
                  {
                    id: 'overview',
                    label: 'المتابعة',
                    icon: TrendingUp,
                    activeCls: 'bg-gradient-to-b from-sky-500 to-blue-600 text-white border-sky-600',
                    idleCls: 'bg-sky-50/90 hover:bg-sky-100 dark:bg-sky-500/15 dark:hover:bg-sky-500/25 text-sky-800 dark:text-sky-200 border-sky-200 dark:border-sky-500/35 dark:border-b-sky-500/55'
                  },
                  {
                    id: 'nagah_book',
                    label: 'النجاح بوك',
                    icon: Globe,
                    activeCls: 'bg-gradient-to-b from-amber-300 via-amber-400 to-orange-400 text-slate-950 border-amber-500/80 shadow-[0_6px_16px_rgba(245,158,11,0.32),inset_0_1.5px_1px_rgba(255,255,255,0.85)]',
                    idleCls: 'bg-gradient-to-b from-amber-50/95 via-yellow-50/85 to-sky-50/80 hover:from-amber-100 hover:to-sky-100 dark:from-amber-500/15 dark:to-sky-500/15 dark:hover:from-amber-500/25 text-amber-900 dark:text-amber-200 border-amber-200/90 dark:border-amber-400/35'
                  },
                  {
                    id: 'recap',
                    label: 'الواجبات',
                    icon: BookOpen,
                    activeCls: 'bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950 border-amber-500',
                    idleCls: 'bg-amber-50/95 hover:bg-amber-100 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-500/35 dark:border-b-amber-500/55'
                  },
                  {
                    id: 'exams',
                    label: 'الاختبارات',
                    icon: Award,
                    badge: (selectedChild?.exams || []).length,
                    activeCls: 'bg-gradient-to-b from-violet-500 to-purple-600 text-white border-violet-600',
                    idleCls: 'bg-violet-50/90 hover:bg-violet-100 dark:bg-violet-500/15 dark:hover:bg-violet-500/25 text-violet-800 dark:text-violet-200 border-violet-200 dark:border-violet-500/35 dark:border-b-violet-500/55'
                  },
                  {
                    id: 'courses',
                    label: 'الجدول',
                    icon: Calendar,
                    activeCls: 'bg-gradient-to-b from-cyan-500 to-teal-600 text-white border-cyan-600',
                    idleCls: 'bg-cyan-50/90 hover:bg-cyan-100 dark:bg-cyan-500/15 dark:hover:bg-cyan-500/25 text-cyan-800 dark:text-cyan-200 border-cyan-200 dark:border-cyan-500/35 dark:border-b-cyan-500/55'
                  },
                  {
                    id: 'finance',
                    label: 'المصروفات',
                    icon: DollarSign,
                    activeCls: 'bg-gradient-to-b from-indigo-500 to-blue-700 text-white border-indigo-600',
                    idleCls: 'bg-indigo-50/90 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 text-indigo-800 dark:text-indigo-200 border-indigo-200 dark:border-indigo-500/35 dark:border-b-indigo-500/55'
                  },
                  {
                    id: 'messages',
                    label: 'الرسائل',
                    icon: MessageSquare,
                    badge: parentMessages.length,
                    activeCls: 'bg-gradient-to-b from-rose-500 to-pink-600 text-white border-rose-600',
                    idleCls: 'bg-rose-50/90 hover:bg-rose-100 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-500/35 dark:border-b-rose-500/55'
                  }
                ]}
              />
              <div className="min-w-0 flex-1 space-y-4">

            {/* TAB: النجاح بوك (Inside Parent Portal) */}
            {activeTab === 'nagah_book' && (
              <PublicExcellenceWall
                mode="parent"
                fullWidth
                currentUser={{
                  role: 'parent',
                  name: selectedChild?.fullName ? `ولي أمر: ${selectedChild.fullName}` : 'ولي أمر',
                  code: selectedChild?.code,
                  subtitle: 'متابعة الأسرة',
                  photo: getResolvedTraineePhoto(selectedChild)
                }}
                onShowToast={showParentToast}
                onBackHome={() => setActiveTab('overview')}
              />
            )}

            {/* TAB 1: OVERVIEW & QUICK STATS */}
            {activeTab === 'overview' && selectedChild && (() => {
              const isSuspended = selectedChild.status === 'suspended' || selectedChild.status === 'stopped' || selectedChild.status === 'withdrawn' || selectedChild.status === 'inactive' || (selectedChild as any).isSuspended;
              const childLedger = getTraineeMonthlyLedger(selectedChild, { payments: selectedChild.payments });

              return (
                <div className="space-y-3.5 sm:space-y-5">

                  {/* Optional Polite Monthly Fee Reminder (strictly shown ONLY when Settings paymentReminderEnabled === true) */}
                  {paymentReminderEnabled && !isSuspended && childLedger.totalDue > 0 && !dismissedFeeReminder && (
                    <div className="p-3.5 rounded-2xl bg-gradient-to-l from-amber-50 via-yellow-50/90 to-sky-50/70 dark:from-amber-500/15 dark:via-amber-500/10 dark:to-sky-500/10 border border-amber-300/80 dark:border-amber-500/35 shadow-xs flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-amber-400/25 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                          <DollarSign className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-black text-amber-950 dark:text-amber-200">
                            تذكير لطيف بسداد الاشتراك الشهري
                          </p>
                          <p className="text-[11px] font-medium text-amber-900/85 dark:text-amber-300/90 truncate">
                            المبلغ المستحق لـ {selectedChild.fullName?.split(' ').slice(0, 2).join(' ')}: <strong className="font-black">{childLedger.totalDue} ج.م</strong>
                            {childLedger.unpaidMonthKeys.length > 0
                              ? ` (${childLedger.unpaidMonthKeys.slice(0, 2).map(formatShortArabicMonthName).join(' + ')})`
                              : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setActiveTab('finance')}
                          className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 text-[11px] font-black shadow-xs cursor-pointer"
                        >
                          تفاصيل السداد
                        </button>
                        <button
                          type="button"
                          onClick={() => setDismissedFeeReminder(true)}
                          className="p-1.5 rounded-xl text-amber-700 hover:bg-amber-200/50 dark:text-amber-300 dark:hover:bg-amber-500/20 cursor-pointer"
                          title="إخفاء"
                          aria-label="إخفاء"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                  
                  {/* Stats Grid (2x2 on mobile, 4-col across 14" laptop & desktop) */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 md:gap-3.5 xl:gap-4 tabular-nums">
                    <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
                      <div className="flex items-center justify-between text-indigo-600 dark:text-indigo-400">
                        <Clock className="w-4 h-4" />
                        <span className="text-[10px] font-black bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-lg">الحضور</span>
                      </div>
                      <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                        {selectedChild.totalAttendance > 0 
                          ? `${Math.round((selectedChild.attendanceCount / selectedChild.totalAttendance) * 100)}%` 
                          : '100%'}
                      </p>
                      <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400">{selectedChild.attendanceCount} / {selectedChild.totalAttendance || 1} محاضرة</p>
                    </div>

                    <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
                      <div className="flex items-center justify-between text-amber-600 dark:text-amber-400">
                        <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                        <span className="text-[10px] font-black bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-lg">النقاط</span>
                      </div>
                      <p className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400">{selectedChild.totalPoints || selectedChild.points || 0}</p>
                      <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400">نجمة تميز</p>
                    </div>

                    <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
                      <div className="flex items-center justify-between text-rose-600 dark:text-rose-400">
                        <Award className="w-4 h-4 text-rose-500" />
                        <span className="text-[10px] font-black bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 px-2 py-0.5 rounded-lg">الأوسمة</span>
                      </div>
                      <p className="text-xl sm:text-2xl font-black text-rose-600 dark:text-rose-400">{selectedChild.badges?.length || 0}</p>
                      <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400">وسام تكريم</p>
                    </div>

                    <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
                      <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                        <DollarSign className="w-4 h-4 text-emerald-500" />
                        <span className="text-[10px] font-black bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-lg">المتبقي</span>
                      </div>
                      <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">
                        {isSuspended ? '0 ج.م' : `${childLedger.totalDue || 0} ج.م`}
                      </p>
                      <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                        {isSuspended
                          ? 'حساب متوقف'
                          : childLedger.unpaidMonthKeys.length > 0
                          ? childLedger.unpaidMonthKeys.slice(0, 2).map(formatShortArabicMonthName).join(' + ')
                          : 'مسدد بالكامل ✓'}
                      </p>
                    </div>
                  </div>

                  {/* Adaptive 2-Column Dashboard Grid (1-col Mobile / 7-5 14" Laptop / 8-4 Desktop) */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 xl:gap-5 items-start">
                    {/* Side Column (Schedule, Latest Session, Trainer) */}
                    <div className="lg:col-span-5 xl:col-span-4 space-y-4">
                      {!isSuspended && selectedChild.groupDetails && (
                        <NextLectureWidget groupDetails={selectedChild.groupDetails} variant="parent" />
                      )}

                      <LatestSessionSummaryCard
                        traineeId={selectedChild.id}
                        initialSummary={(selectedChild as any).latestSessionSummary as TraineeSessionSummary | undefined}
                        portalRole="parent"
                        studentName={selectedChild.fullName}
                      />

                      {selectedChild.trainer && (
                        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shadow-xs">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative w-11 h-11 rounded-2xl overflow-hidden bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold shrink-0">
                              <UserCheck className="w-5 h-5" />
                              {selectedChild.trainer.photoUrl && (
                                <img
                                  src={selectedChild.trainer.photoUrl}
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                  className="absolute inset-0 w-full h-full object-cover"
                                />
                              )}
                            </div>
                            <div className="min-w-0">
                              <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold">المدرب المباشر</span>
                              <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">{selectedChild.trainer.name}</h3>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{selectedChild.trainer.specialty || 'مدرب معتمد'}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('messages');
                              setChatRecipientType('trainer');
                            }}
                            className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-600/20 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 text-xs font-bold flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>مراسلة</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Primary Column (Journey, Homework, Exams, Badges, Certificates) */}
                    <div className="lg:col-span-7 xl:col-span-8 space-y-4">
                      {!isSuspended && (() => {
                        const attPct = selectedChild.totalAttendance > 0
                          ? Math.min(100, Math.round((selectedChild.attendanceCount / selectedChild.totalAttendance) * 100))
                          : 100;
                        const assignedCnt = (selectedChild.assignments || []).length;
                        const recapsCnt = (selectedChild.recaps || []).length;
                        const avgScore = (selectedChild as any).latestSessionSummary?.examScore
                          ? Math.round((selectedChild as any).latestSessionSummary.examScore)
                          : attPct;
                        const journeyPct = Math.min(100, Math.round((attPct * 0.6) + (avgScore * 0.4)));
                        return (
                          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                                <TrendingUp className="w-4 h-4 text-indigo-500" />
                                <span>تقدم الإنجاز الدراسي</span>
                              </span>
                              <div className="flex items-center gap-2 text-[11px] font-bold tabular-nums">
                                <span className="text-slate-600 dark:text-slate-300">ملخصات: {recapsCnt}</span>
                                <span className="text-slate-400">·</span>
                                <span className="text-amber-600 dark:text-amber-400">واجبات: {assignedCnt}</span>
                                <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-black">
                                  {journeyPct}%
                                </span>
                              </div>
                            </div>
                            <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-indigo-600 to-emerald-500 rounded-full transition-all"
                                style={{ width: `${Math.max(5, journeyPct)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })()}

                  {/* Direct Lecture Recap & Homework Alert for Parent */}
                  {isSuspended ? (
                    <div className="p-5 rounded-3xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400/60 shadow-md flex items-center gap-3.5">
                      <Shield className="w-7 h-7 text-amber-600 shrink-0" />
                      <div>
                        <h3 className="font-black text-sm text-slate-900 dark:text-white">حساب الطالب متوقف / منسحب حالياً 🛑</h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 font-medium mt-0.5">
                          لا توجد مواعيد محاضرات قادمة أو تكليفات واجبات مطلوبة من الطالب خلال فترة التوقف.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-5 rounded-3xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 border-2 border-amber-500/40 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="space-y-1.5 text-center sm:text-right">
                        <div className="flex items-center justify-center sm:justify-start gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black text-[10px]">
                            جديد اليوم 📢
                          </span>
                          <h3 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                            <BookOpen className="w-4 h-4 text-amber-500" />
                            <span>
                              {selectedChild.assignments && selectedChild.assignments.length > 0
                                ? `تكليف اليوم: ${selectedChild.assignments[0].title}`
                                : selectedChild.recaps && selectedChild.recaps.length > 0
                                ? `ملخص الحصة: ${selectedChild.recaps[0].title}`
                                : 'ملخص الحصة وتكليفات الواجب المطلوب من الطالب'}
                            </span>
                          </h3>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                          {selectedChild.assignments && selectedChild.assignments.length > 0
                            ? `الواجب المعتمد للطالب: ${selectedChild.assignments[0].instructions || selectedChild.assignments[0].title} • يرجى متابعة الحل والتسليم قبل الموعد المحدد.`
                            : selectedChild.recaps && selectedChild.recaps.length > 0
                            ? `تابع ما تعلمه ابنك اليوم في المحاضرة وتأكد من مراجعة النقاط التدريبية والتطبيق العملي في المعمل.`
                            : 'تابع ما تعلمه ابنك اليوم في المحاضرة وتأكد من كتابة التلخيص وحل الواجب في الكشكول قبل المحاضرة القادمة.'}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveTab('recap')}
                        className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-slate-950 font-black text-xs shadow-md shadow-amber-500/20 active:scale-95 transition-all flex items-center gap-2 shrink-0 cursor-pointer"
                      >
                        <span>فتح ملخص وتكليفات الواجب 🚀</span>
                        <ArrowRight className="w-4 h-4 rotate-180" />
                      </button>
                    </div>
                  )}

                  {/* Recent Interactive Exams & Answer Sheet Review for Parent */}
                  {Array.isArray(selectedChild.exams) && selectedChild.exams.length > 0 && (
                    <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap pb-2 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300 flex items-center justify-center font-bold">
                            <Award className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                              آخر الاختبارات التفاعلية وورقة الإجابة المصححة
                            </h3>
                            <p className="text-[10px] sm:text-[11px] text-slate-500">
                              نتائج الاختبارات وتقييم الذكاء الاصطناعي مع النموذج الرسمي
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveTab('exams')}
                          className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                        >
                          عرض كل الاختبارات ({selectedChild.exams.length}) ←
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {selectedChild.exams.slice(0, 2).map((ex: any) => {
                          const isPassed = ex.score >= (ex.passingMarks || ex.totalMarks * 0.6);
                          return (
                            <div
                              key={ex.id}
                              className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800/80 space-y-2.5 transition-all"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 leading-snug">
                                    {ex.title}
                                  </h4>
                                  <p className="text-[10px] text-slate-500 mt-0.5">
                                    {ex.submittedAt || ex.examDate ? new Date(ex.submittedAt || ex.examDate).toLocaleDateString('ar-EG') : 'حديثاً'}
                                  </p>
                                </div>
                                <span className={`text-xs font-mono font-black px-2.5 py-1 rounded-xl ${
                                  isPassed
                                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                    : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                                }`}>
                                  {ex.score} / {ex.totalMarks} ({ex.percentage}%)
                                </span>
                              </div>

                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-bold text-slate-600 dark:text-slate-400">
                                  التقدير: <span className="text-amber-600 dark:text-amber-400 font-black">{ex.rating || 'ناجح'}</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setSelectedExamReview(ex)}
                                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold shadow-xs cursor-pointer flex items-center gap-1 active:scale-95 transition-all"
                                >
                                  <span>ورقة الإجابة والنموذج 📄</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Trainer card moved into adaptive side column above */}

                {/* Badges Display */}
                {selectedChild.badges && selectedChild.badges.length > 0 && (
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
                    <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <Award className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                      <span>الأوسمة والشارات التكريمية للمتدرب</span>
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedChild.badges.map((b) => (
                        <div key={b.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
                          <span className="text-2xl">{b.icon || '🏅'}</span>
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{b.badgeTitle || (b as any).title}</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">{(b as any).description || b.category || 'تكريم وتميز'}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Certificates Display */}
                {((selectedChild as any).certificates && (selectedChild as any).certificates.length > 0) && (
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-500/30 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2">
                        <Award className="w-4 h-4 text-amber-500" />
                        <span>الشهادات المعتمدة وأوسمة التكريم الملكية ({((selectedChild as any).certificates || []).length})</span>
                      </h3>
                      <span className="text-[10px] bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-300 dark:border-amber-500/40">
                        معتمدة رسمياً 📜
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {((selectedChild as any).certificates || []).map((cert: any) => {
                        const isMedal = cert.type === 'excellence' || String(cert.certificateTitle || '').includes('وسام') || String(cert.grade || '').includes('وسام');
                        const resolvedTraineeName = cert.traineeName || selectedChild?.fullName || (selectedChild as any)?.name;
                        return (
                          <div 
                            key={cert.id} 
                            id={`parent-cert-card-${cert.id}`}
                            className="p-4 rounded-xl bg-amber-50/40 dark:bg-slate-800/70 border border-amber-300 dark:border-amber-500/40 space-y-2.5 relative overflow-hidden"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${
                                isMedal 
                                  ? 'bg-amber-100 text-amber-900 border-amber-400' 
                                  : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              }`}>
                                {isMedal ? '🏅 وسام تميز معتمد' : '📜 شهادة تقدير معتمدة'}
                              </span>
                              <span className="text-[9px] font-mono text-slate-600 dark:text-slate-300 font-bold">{cert.serialNumber || cert.certificateNumber}</span>
                            </div>
                            <h4 className="text-xs font-black text-slate-900 dark:text-white">{cert.certificateTitle || cert.grade}</h4>
                            <p className="text-[11px] text-amber-700 dark:text-amber-300 font-bold">{cert.courseName}</p>
                            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-600 dark:text-slate-300 pt-2 border-t border-amber-200/70 dark:border-slate-700">
                              <span>التاريخ: {cert.issueDate}</span>
                              <span className="text-emerald-700 dark:text-emerald-400 font-bold">موثقة بالـ QR ✅</span>
                            </div>
                            <div className="grid grid-cols-3 gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const isEnCert = Boolean(cert.isEnglish || cert.language === 'en');
                                  setPreviewCertTheme((cert.templateTheme as CertificateThemeId) || 'royal_gold');
                                  setPreviewCertIsEn(isEnCert);
                                  setPreviewCertModal({ ...cert, traineeName: resolvedTraineeName });
                                }}
                                className="py-2 px-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[11px] flex items-center justify-center gap-1 transition-all cursor-pointer shadow-xs"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>معاينة</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const isEnCert = Boolean(cert.isEnglish || cert.language === 'en');
                                  const resolvedPhoto = getResolvedTraineePhoto(selectedChild) || selectedChild?.photoUrl || cert?.traineePhoto || '';
                                  const serial = cert.serialNumber || cert.certificateNumber || cert.id || '';
                                  const code = cert.traineeCode || selectedChild?.code || '';
                                  const enrichedCert = {
                                    ...cert,
                                    isEnglish: isEnCert,
                                    language: isEnCert ? 'en' : 'ar',
                                    traineeName: resolvedTraineeName,
                                    traineeNameEn: (selectedChild as any)?.englishName || cert.traineeNameEn || undefined,
                                    traineePhoto: resolvedPhoto || undefined,
                                    traineeCode: code,
                                    logoUrl: cert.logoUrl || '/logo.png',
                                    centerName: cert.centerName || 'مركز النجاح للتدريب والاستشارات',
                                    verifyUrl: cert.verifyUrl || (serial ? `${window.location.origin}/?verify=${encodeURIComponent(serial)}${code ? `&code=${encodeURIComponent(code)}` : ''}` : undefined)
                                  };
                                  printCertificateHtmlAsA4(
                                    buildA4CertificateStandaloneHtml(enrichedCert),
                                    isEnCert ? `Certificate-${resolvedTraineeName || 'Student'}` : `شهادة-${resolvedTraineeName || 'الطالب'}`,
                                    isEnCert ? 'ltr' : 'rtl'
                                  );
                                }}
                                className="py-2 px-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] flex items-center justify-center gap-1 transition-all cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>طباعة</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadCertImage(cert, resolvedTraineeName)}
                                className="py-2 px-2 rounded-xl bg-gradient-to-b from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-black text-[11px] flex items-center justify-center gap-1 transition-all cursor-pointer shadow-xs"
                              >
                                <Download className="w-3.5 h-3.5 text-amber-300" />
                                <span>صورة</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {previewCertModal && selectedChild && (
                  <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-5xl h-[88vh] sm:h-[90vh] flex flex-col shadow-2xl overflow-hidden">
                      <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-black">
                            📜
                          </div>
                          <div>
                            <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">معاينة الشهادة الرسمية</h3>
                            <p className="text-[11px] text-slate-500">{previewCertModal.courseName || previewCertModal.certificateTitle}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewCertModal(null)}
                          className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      <div className="p-3 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-600 dark:text-slate-400">التصميم:</span>
                          <select
                            value={previewCertTheme}
                            onChange={e => setPreviewCertTheme(e.target.value as CertificateThemeId)}
                            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 font-bold text-slate-800 dark:text-slate-200"
                          >
                            {Object.values(CERTIFICATE_LIGHT_THEMES).map(th => (
                              <option key={th.id} value={th.id}>{th.name}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => setPreviewCertIsEn(prev => !prev)}
                            className={`px-3 py-1.5 rounded-xl font-bold border transition-all cursor-pointer ${
                              previewCertIsEn
                                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {previewCertIsEn ? '🌐 English' : '🌐 العربية'}
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const resolvedName = previewCertModal.traineeName || selectedChild.fullName || 'الطالب';
                              const resolvedPhoto = getResolvedTraineePhoto(selectedChild) || selectedChild.photoUrl || previewCertModal.traineePhoto || '';
                              const serial = previewCertModal.serialNumber || previewCertModal.certificateNumber || previewCertModal.id || '';
                              const code = previewCertModal.traineeCode || selectedChild.code || '';
                              const html = buildA4CertificateStandaloneHtml({
                                ...previewCertModal,
                                templateTheme: previewCertTheme,
                                isEnglish: previewCertIsEn,
                                language: previewCertIsEn ? 'en' : 'ar',
                                traineeName: resolvedName,
                                traineeNameEn: (selectedChild as any)?.englishName || previewCertModal.traineeNameEn || undefined,
                                traineePhoto: resolvedPhoto || undefined,
                                traineeCode: code,
                                logoUrl: previewCertModal.logoUrl || '/logo.png',
                                centerName: previewCertModal.centerName || 'مركز النجاح للتدريب والاستشارات',
                                verifyUrl: previewCertModal.verifyUrl || (serial ? `${window.location.origin}/?verify=${encodeURIComponent(serial)}${code ? `&code=${encodeURIComponent(code)}` : ''}` : undefined)
                              });
                              printCertificateHtmlAsA4(html, `شهادة-${resolvedName}`, previewCertIsEn ? 'ltr' : 'rtl');
                            }}
                            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl flex items-center gap-1.5 shadow-md cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                            <span>طباعة / PDF</span>
                          </button>
                        </div>
                      </div>

                      <div className="flex-1 min-h-0 bg-slate-200 dark:bg-slate-950 p-2 sm:p-4 overflow-hidden flex items-center justify-center">
                        <FullscreenScaledCertIframe
                          title="Parent Certificate Preview"
                          srcDoc={buildWallCertificateSrcDoc({
                            ...previewCertModal,
                            templateTheme: previewCertTheme,
                            isEnglish: previewCertIsEn,
                            language: previewCertIsEn ? 'en' : 'ar',
                            traineeName: previewCertModal.traineeName || selectedChild.fullName || 'الطالب المتميز',
                            traineeNameEn: (selectedChild as any)?.englishName || previewCertModal.traineeNameEn || undefined,
                            traineePhoto: getResolvedTraineePhoto(selectedChild) || selectedChild.photoUrl || previewCertModal.traineePhoto || undefined,
                            traineeCode: previewCertModal.traineeCode || selectedChild.code,
                            logoUrl: previewCertModal.logoUrl || '/logo.png',
                            centerName: previewCertModal.centerName || 'مركز النجاح للتدريب والاستشارات'
                          })}
                        />
                      </div>
                    </div>
                  </div>
                )}
                    </div>
                  </div>
              </div>
              );
            })()}

            {/* TAB: LECTURE RECAP & TODAY'S HOMEWORK ASSIGNMENTS FOR PARENTS */}
            {activeTab === 'recap' && selectedChild && (
              <div className="space-y-6">
                {/* 1. Official Daily Assignments & Homework Tasks Card (Soft Green & White Light Theme) */}
                <div className="p-5 md:p-6 rounded-3xl bg-white dark:bg-slate-900 border-2 border-emerald-300 dark:border-slate-800 shadow-xl space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-emerald-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-amber-500/20 border border-emerald-300 dark:border-amber-500/40 text-emerald-800 dark:text-amber-400 flex items-center justify-center font-black text-lg shrink-0">
                        📝
                      </div>
                      <div>
                        <h3 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                          <span>التكليفات والواجبات المطلوبة من الطالب اليوم</span>
                          <span className="text-[10px] bg-emerald-100 dark:bg-amber-500/20 text-emerald-800 dark:text-amber-300 font-bold px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-amber-500/40">
                            متابعة ولي الأمر 👨‍👦
                          </span>
                        </h3>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                          قائمة المهام والواجبات المحددة من المدرب لـ ({selectedChild.fullName}) - الصف: {selectedChild.grade || selectedChild.courseName || selectedChild.groupName || 'المرحلة التدريبية'}
                        </p>
                      </div>
                    </div>

                    <div className="text-left sm:text-right">
                      <span className="text-xs font-black text-emerald-800 dark:text-slate-300 bg-emerald-50 dark:bg-slate-800 px-3 py-1 rounded-full border border-emerald-200 dark:border-slate-700">
                        {selectedChild.assignments ? selectedChild.assignments.length : 0} تكليفات معتمدة
                      </span>
                    </div>
                  </div>

                  {selectedChild.assignments && selectedChild.assignments.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {selectedChild.assignments.map((asg: any, idx: number) => {
                        const isDone = asg.isSubmitted || asg.status === 'graded' || asg.status === 'submitted';
                        return (
                          <div
                            key={asg.id || idx}
                            className={`p-4 rounded-2xl border transition-all ${
                              isDone
                                ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-500/40 shadow-xs'
                                : 'bg-amber-50/60 dark:bg-slate-950 border-amber-300 dark:border-amber-500/30 shadow-md'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3 mb-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-lg shrink-0">{asg.isCupCompetition ? '🏆' : isDone ? '✅' : '📌'}</span>
                                <div className="min-w-0">
                                  <h4 className="font-black text-xs text-slate-900 dark:text-white line-clamp-1">{asg.title}</h4>
                                  {asg.isCupCompetition && (
                                    <div className="text-[10px] font-bold text-amber-700 dark:text-amber-300 mt-0.5">
                                      بطولة كأس النجاح{asg.targetGroupNames?.length ? ` · ${asg.targetGroupNames.join('، ')}` : ''}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <span
                                className={`text-[10px] font-black px-2.5 py-0.5 rounded-full shrink-0 ${
                                  isDone
                                    ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40'
                                    : 'bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40'
                                }`}
                              >
                                {isDone ? 'تم التسليم بنجاح' : 'مطلوب إنجازه اليوم'}
                              </span>
                            </div>

                            {asg.instructions && (
                              <p className="text-xs text-slate-700 dark:text-slate-300 mb-3 line-clamp-2 leading-relaxed bg-white dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 font-medium">
                                {asg.instructions}
                              </p>
                            )}

                            <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800/80 font-bold">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                                <span>آخر موعد: {asg.dueDate ? asg.dueDate.split('T')[0] : 'قبل المحاضرة القادمة'}</span>
                              </span>
                              {asg.points && (
                                <span className="font-black text-amber-400 font-mono">
                                  {asg.points} نقطة ⭐️
                                </span>
                              )}
                            </div>

                            {isDone && (asg.score !== null && asg.score !== undefined || asg.grade !== null && asg.grade !== undefined) && (
                              <div className="mt-2.5 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1.5 text-xs">
                                <div className="flex items-center justify-between">
                                  <span className="text-emerald-800 dark:text-emerald-300 font-bold">نتيجة وتصحيح الذكاء الاصطناعي:</span>
                                  <span className="font-black font-mono text-emerald-700 dark:text-emerald-400">
                                    {asg.grade ?? asg.score} / {asg.maxGrade || asg.points || asg.totalMarks || 100}
                                    {asg.percentage ? ` (${asg.percentage}%)` : ''}
                                  </span>
                                </div>
                                {(asg.generalFeedback || asg.feedback) && (
                                  <p className="text-[11px] text-slate-700 dark:text-slate-300 bg-white/60 dark:bg-slate-900/60 p-1.5 rounded-lg border border-emerald-500/20 leading-relaxed">
                                    💬 {asg.generalFeedback || asg.feedback}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-6 rounded-2xl bg-slate-950/60 border border-dashed border-slate-800 text-center space-y-2">
                      <p className="text-xs text-slate-400 font-medium">
                        لا توجد تكليفات واجب متأخرة أو مطلوبة حالياً على هذا الطالب.
                      </p>
                      <p className="text-[11px] text-slate-500">
                        سيظهر هنا أي تكليف جديد يعتمده المدرب مباشرة ليتابعه ولي الأمر خطوة بخطوة.
                      </p>
                    </div>
                  )}

                  {Array.isArray(selectedChild.homeworkArchiveNotes) && selectedChild.homeworkArchiveNotes.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-black text-slate-600 dark:text-slate-400">
                        <span>ملاحظات ملخصة للواجبات السابقة (أكثر من أسبوع)</span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px]">
                          {selectedChild.homeworkArchiveNotes.length} سجل محفوظ
                        </span>
                      </div>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {selectedChild.homeworkArchiveNotes.slice(0, 12).map((noteItem: any) => (
                          <div
                            key={noteItem.id}
                            className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 flex items-start justify-between gap-2 text-[11px]"
                          >
                            <div className="space-y-0.5">
                              <div className="font-bold text-slate-800 dark:text-slate-200">{noteItem.taskTitle}</div>
                              <div className="text-slate-600 dark:text-slate-400">{noteItem.note}</div>
                            </div>
                            {noteItem.grade !== undefined && noteItem.grade !== null && (
                              <span className="shrink-0 font-mono font-black text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-lg">
                                {noteItem.grade}/{noteItem.maxGrade || 100}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* 1.5 Printable A4 Model Exams & Illustrated Revision Booklets (Strictly Grade-Matched) */}
                {(() => {
                  const childBooklet = detectBookletPackForStudent(selectedChild);
                  return (
                    <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
                        <div>
                          <h3 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                            <Printer className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                            <span>نماذج الامتحانات ومذكرة المراجعة — {childBooklet.gradeLabelAr} (A4 للطباعة)</span>
                          </h3>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                            {childBooklet.bookletMetaAr} — شاملة نموذج الإجابة المعتمد لصف الطالب فقط.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            const html = buildGradeMatchedPaperExamHtml({
                              packId: childBooklet.packId,
                              model: 'model1',
                              includeAnswerKey: true,
                              studentName: selectedChild.fullName
                            });
                            printHtmlAsA4Iframe(html, childBooklet.examModel1LabelAr);
                          }}
                          className="p-3 rounded-xl bg-slate-50 hover:bg-indigo-50 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-right transition-colors cursor-pointer"
                        >
                          <div className="font-black text-indigo-700 dark:text-indigo-300 flex items-center justify-between gap-2">
                            <span>{childBooklet.examModel1LabelAr}</span>
                            <Printer className="w-3.5 h-3.5 shrink-0" />
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">مع نموذج الإجابة المعتمد · A4</div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const html = buildGradeMatchedPaperExamHtml({
                              packId: childBooklet.packId,
                              model: 'model2',
                              includeAnswerKey: true,
                              studentName: selectedChild.fullName
                            });
                            printHtmlAsA4Iframe(html, childBooklet.examModel2LabelAr);
                          }}
                          className="p-3 rounded-xl bg-slate-50 hover:bg-indigo-50 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-right transition-colors cursor-pointer"
                        >
                          <div className="font-black text-indigo-700 dark:text-indigo-300 flex items-center justify-between gap-2">
                            <span>{childBooklet.examModel2LabelAr}</span>
                            <Printer className="w-3.5 h-3.5 shrink-0" />
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">مع نموذج الإجابة المعتمد · A4</div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const html = buildRevisionBookletHtml({ packId: childBooklet.packId, includeAnswerKey: true });
                            printHtmlAsA4Iframe(html, childBooklet.bookletTitleAr);
                          }}
                          className="p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:hover:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-700/60 text-right transition-colors cursor-pointer"
                        >
                          <div className="font-black text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2">
                            <span>{childBooklet.bookletTitleAr}</span>
                            <Printer className="w-3.5 h-3.5 shrink-0" />
                          </div>
                          <div className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80 mt-1">{childBooklet.bookletMetaAr}</div>
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* 1.8 Active Lecture Report (Replaces Old Report Automatically & Archives Previous Ones Locally) */}
                {(activeLectureReport || localArchivedReports.length > 0) && (
                  <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/30 shadow-sm space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        <h3 className="font-black text-sm text-slate-900 dark:text-white">
                          التقرير النشط لآخر محاضرة
                        </h3>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                          يتحدث تلقائياً
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {activeLectureReport && (
                          <button
                            type="button"
                            onClick={() => downloadParentReportsHtml([activeLectureReport], 'active-report')}
                            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>حفظ التقرير على جهازي</span>
                          </button>
                        )}
                        {localArchivedReports.length > 0 && (
                          <button
                            type="button"
                            onClick={() => downloadParentReportsHtml(localArchivedReports, 'reports-archive')}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>تحميل الأرشيف ({localArchivedReports.length})</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {activeLectureReport && (
                      <div className="p-3.5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-500/20 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                            {activeLectureReport.title || 'ملخص آخر محاضرة'}
                          </h4>
                          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            {activeLectureReport.sessionDate || activeLectureReport.date || (activeLectureReport.createdAt ? new Date(activeLectureReport.createdAt).toLocaleDateString('ar-EG') : '')}
                          </span>
                        </div>
                        {(activeLectureReport.summary || activeLectureReport.content || activeLectureReport.notes || activeLectureReport.description) && (
                          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                            {activeLectureReport.summary || activeLectureReport.content || activeLectureReport.notes || activeLectureReport.description}
                          </p>
                        )}
                        {activeLectureReport.homework && (
                          <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-[11px] text-amber-900 dark:text-amber-200 font-bold">
                            الواجب: {activeLectureReport.homework}
                          </div>
                        )}
                      </div>
                    )}

                    {localArchivedReports.length > 0 && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => setShowLocalArchiveList(prev => !prev)}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer"
                        >
                          <span>الأرشيف المحلي المحفوظ على جهازك ({localArchivedReports.length} تقارير سابقة)</span>
                          <ChevronDown className={`w-4 h-4 transition-transform ${showLocalArchiveList ? 'rotate-180' : ''}`} />
                        </button>
                        {showLocalArchiveList && (
                          <div className="mt-2 space-y-2 max-h-64 overflow-y-auto pr-1">
                            {localArchivedReports.map((rep: any, rIdx: number) => (
                              <div
                                key={rep.id || rIdx}
                                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0 space-y-1">
                                  <div className="font-bold text-slate-900 dark:text-white truncate">{rep.title || 'تقرير محاضرة سابق'}</div>
                                  {(rep.summary || rep.content || rep.notes) && (
                                    <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                                      {rep.summary || rep.content || rep.notes}
                                    </p>
                                  )}
                                  <div className="text-[10px] text-slate-400 font-mono">
                                    {rep.sessionDate || rep.date || (rep.createdAt ? new Date(rep.createdAt).toLocaleDateString('ar-EG') : '')}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => downloadParentReportsHtml([rep], `report-${rIdx + 1}`)}
                                  className="shrink-0 p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
                                  title="تحميل هذا التقرير"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 2. Structured Lecture Recap & Learning Highlights */}
                <LectureRecapManager
                  mode="parent_view"
                  currentGradeLevel={selectedChild.grade || selectedChild.courseName || selectedChild.groupName || ''}
                  studentGradeLevel={selectedChild.grade || selectedChild.courseName || selectedChild.groupName || ''}
                  studentName={selectedChild.fullName}
                  studentCode={selectedChild.code}
                />
              </div>
            )}

            {/* TAB: EXAMS & ASSESSMENTS (الاختبارات والتقييمات التفاعلية) */}
            {activeTab === 'exams' && selectedChild && (
              <div className="space-y-5 animate-in fade-in-50">
                <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
                        <Award className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                          سجل الاختبارات والتقييمات التفاعلية
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          نتائج الاختبارات المصححة بالذكاء الاصطناعي مع أوراق الإجابات والنموذج الرسمي
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-xl bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800 text-xs font-black text-purple-700 dark:text-purple-300">
                        إجمالي الاختبارات: {(selectedChild.exams || []).length}
                      </span>
                    </div>
                  </div>

                  {(!selectedChild.exams || selectedChild.exams.length === 0) ? (
                    <div className="p-8 text-center bg-slate-50/80 dark:bg-slate-950/50 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                      <Award className="w-10 h-10 text-slate-400 dark:text-slate-600 mx-auto" />
                      <p className="text-xs text-slate-700 dark:text-slate-300 font-bold">
                        لم يتم تسجيل أي اختبارات إلكترونية للطالب حتى الآن.
                      </p>
                      <p className="text-[11px] text-slate-500">
                        عندما يخوض الطالب أي اختبار تفاعلي في المعمل أو عبر الرابط المباشر، ستظهر نتيجته وورقة إجابته هنا فوراً وبشكل دائم.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {selectedChild.exams.map((ex: any, idx: number) => {
                        const isPassed = ex.score >= (ex.passingMarks || ex.totalMarks * 0.6);
                        const correctCount = Array.isArray(ex.answerReview)
                          ? ex.answerReview.filter((r: any) => {
                              const mTotal = Number(r.marksTotal ?? r.marks ?? 0);
                              const mEarned = Number(r.marksEarned ?? r.earnedMarks ?? 0);
                              return Boolean(r.isCorrect || (mTotal > 0 && mEarned >= mTotal));
                            }).length
                          : 0;
                        const totalQuestions = Array.isArray(ex.answerReview)
                          ? ex.answerReview.length
                          : 0;

                        return (
                          <div
                            key={ex.id || idx}
                            className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-sm space-y-3 transition-all"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                                    {ex.title}
                                  </h4>
                                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                                    isPassed
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                      : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                                  }`}>
                                    {isPassed ? 'ناجح ومجتاز ✅' : 'يحتاج إعادة تركيز ⚠️'}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500">
                                  {ex.courseName} • تاريخ الاختبار: {ex.submittedAt || ex.examDate ? new Date(ex.submittedAt || ex.examDate).toLocaleDateString('ar-EG') : 'حديثاً'}
                                </p>
                              </div>

                              <div className="flex items-center gap-2.5">
                                <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
                                  <span className="text-[9px] text-slate-500 block">الدرجة المحققة</span>
                                  <span className="text-xs sm:text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono">
                                    {ex.score} / {ex.totalMarks}
                                  </span>
                                </div>
                                <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
                                  <span className="text-[9px] text-slate-500 block">النسبة المئوية</span>
                                  <span className="text-xs sm:text-sm font-black text-indigo-600 dark:text-indigo-400 font-mono">
                                    {ex.percentage}%
                                  </span>
                                </div>
                                <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
                                  <span className="text-[9px] text-slate-500 block">التقدير</span>
                                  <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                                    {ex.rating || 'ناجح'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                              <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400 text-[11px]">
                                {totalQuestions > 0 && (
                                  <>
                                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                      صحيح: {correctCount} سؤال
                                    </span>
                                    <span>•</span>
                                    <span className="text-rose-600 dark:text-rose-400 font-bold">
                                      خطأ: {totalQuestions - correctCount} سؤال
                                    </span>
                                  </>
                                )}
                                <span>•</span>
                                <span>{ex.notes || 'تسليم إلكتروني معتمد بالمركز'}</span>
                              </div>

                              <button
                                type="button"
                                onClick={() => setSelectedExamReview(ex)}
                                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                              >
                                <span>عرض ورقة الإجابة والتصحيح النموذجي 📄</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: COURSES & SCHEDULE & ATTENDANCE */}
            {activeTab === 'courses' && selectedChild && (
              <div className="space-y-5">
                
                {/* Schedules */}
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
                  <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span>جدول المحاضرات والأيام الأسبوعية</span>
                  </h3>
                  {selectedChild.schedules && selectedChild.schedules.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {selectedChild.schedules.map((s, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{s.dayOfWeek}</span>
                          <span className="text-xs font-mono text-indigo-600 dark:text-indigo-300 font-bold">{s.startTime} - {s.endTime}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">المحاضرات قائمة بحسب المواعيد الرسمية للمجموعة.</p>
                  )}
                </div>

                {/* Attendance History */}
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
                  <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>سجل الحضور والغياب التفصيلي</span>
                  </h3>
                  {selectedChild.attendance && selectedChild.attendance.length > 0 ? (
                    <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                      {selectedChild.attendance.map((att) => (
                        <div key={att.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                          <span className="font-mono text-slate-800 dark:text-slate-300 font-bold">{att.date}</span>
                          <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                            att.status === 'present' ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30' : 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-500/30'
                          }`}>
                            {att.status === 'present' ? 'حاضر ✓' : 'غائب ✗'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">لا توجد سجلات حضور مسجلة بعد.</p>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: FINANCIALS & RECEIPTS */}
            {activeTab === 'finance' && selectedChild && (() => {
              const isSuspended = selectedChild.status === 'suspended' || selectedChild.status === 'stopped' || selectedChild.status === 'withdrawn' || selectedChild.status === 'inactive' || (selectedChild as any).isSuspended;
              const childLedger = getTraineeMonthlyLedger(selectedChild, { payments: selectedChild.payments });
              
              return (
                <div className="space-y-5">
                  
                  {/* Compact Financial Summary Strip */}
                  <div className="grid grid-cols-3 gap-2 sm:gap-3 tabular-nums">
                    <div className="px-3 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-0.5">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block truncate">الاشتراك الشهري</span>
                      <p className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-tight">
                        {isSuspended ? 'متوقف' : `${childLedger.monthlyNet || (selectedChild as any).coursePrice || (selectedChild as any).totalAmount || selectedChild.feeAmount || 0} ج.م`}
                      </p>
                    </div>
                    <div className="px-3 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-0.5">
                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 block truncate">المدفوع</span>
                      <p className="text-sm sm:text-base font-black text-emerald-700 dark:text-emerald-400 leading-tight">{childLedger.totalApprovedPaid || selectedChild.paidAmount || 0} ج.م</p>
                    </div>
                    <div className="px-3 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-0.5">
                      <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 block truncate">المستحق</span>
                      <p className="text-sm sm:text-base font-black text-rose-700 dark:text-rose-400 leading-tight">
                        {isSuspended ? '0 ج.م' : `${childLedger.totalDue || 0} ج.م`}
                      </p>
                      {!isSuspended && childLedger.unpaidMonthKeys.length > 0 && (
                        <p className="text-[9.5px] font-bold text-rose-600 dark:text-rose-400 truncate">
                          {childLedger.unpaidMonthKeys.map(formatShortArabicMonthName).join('، ')}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Action Card: Upload Receipt Proof or Suspended Notice */}
                  {isSuspended ? (
                    <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400/60 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md">
                      <div className="space-y-1 text-center sm:text-right">
                        <div className="flex items-center justify-center sm:justify-start gap-2 text-amber-900 dark:text-amber-300 font-black text-xs">
                          <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
                          <span>تنبيه: حساب الطالب متوقف / منسحب حالياً 🛑</span>
                        </div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          هذا الحساب متوقف أو منسحب بناءً على سجلات الإدارة، ولا تتطلب منه أية مصروفات أو استحقاقات مالية طوال فترة التوقف.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-emerald-500/10 border-2 border-emerald-500/30 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md">
                      <div className="space-y-1 text-center sm:text-right">
                        <div className="flex items-center justify-center sm:justify-start gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-xs">
                          <Camera className="w-4 h-4" />
                          <span>إثبات السداد الإلكتروني 📸</span>
                        </div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">قم برفع صورة إيصال الدفع أو لقطة الشاشة ليتم تحقق واعتماد الخزينة</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">فودافون كاش • انستا باي • تحويل بنكي</p>
                      </div>
                      <button
                        onClick={() => {
                          setProofAmount(childLedger.totalDue || childLedger.monthlyNet || 0);
                          setIsUploadProofModalOpen(true);
                        }}
                        className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        <Camera className="w-4 h-4" />
                        <span>رفع صورة الإيصال الآن</span>
                      </button>
                    </div>
                  )}

                  {/* Receipts History */}
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2">
                        <Receipt className="w-4 h-4 text-emerald-500" />
                        <span>سجل سندات القبض والدفعات المرفوعة</span>
                      </h3>
                      <span className="text-[10px] text-slate-500 font-mono font-bold">
                        {(selectedChild.payments || []).length} سند/طلب
                      </span>
                    </div>

                  {selectedChild.payments && selectedChild.payments.length > 0 ? (
                    <div className="space-y-2.5">
                      {selectedChild.payments.map((pmt) => {
                        const isApproved = pmt.status === 'approved' || !pmt.status;
                        const isPending = pmt.status === 'pending';
                        const isRejected = pmt.status === 'rejected';

                        return (
                          <div
                            key={pmt.id}
                            className={`p-3.5 rounded-xl border transition-all ${
                              isPending
                                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-500/40'
                                : isRejected
                                ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-500/40'
                                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-bold text-amber-400 text-xs">
                                    سند #{pmt.receiptNumber || pmt.id}
                                  </span>
                                  {pmt.targetMonth && (
                                    <span className="py-0.5 px-2 rounded-md bg-slate-800 text-slate-300 text-[10px] font-bold">
                                      عن شهر: {pmt.targetMonth}
                                    </span>
                                  )}
                                  {isPending && (
                                    <span className="py-0.5 px-2 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold flex items-center gap-1">
                                      <Clock className="w-3 h-3 animate-spin" />
                                      <span>قيد المراجعة والتحقق ⏳</span>
                                    </span>
                                  )}
                                  {isApproved && (
                                    <span className="py-0.5 px-2 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold flex items-center gap-1">
                                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                      <span>معتمد ومسدد ✅</span>
                                    </span>
                                  )}
                                  {isRejected && (
                                    <span className="py-0.5 px-2 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-bold">
                                      ❌ مرفوض من الخزينة
                                    </span>
                                  )}
                                </div>

                                <p className="text-[10px] text-slate-400">
                                  التاريخ: {pmt.date} • وسيلة السداد: {
                                    pmt.paymentMethod === 'vodafone_cash' ? 'فودافون كاش' :
                                    pmt.paymentMethod === 'instapay' ? 'انستا باي' :
                                    pmt.paymentMethod === 'bank_transfer' ? 'تحويل بنكي' : 'نقداً الخزينة'
                                  }
                                </p>

                                {pmt.notes && (
                                  <p className="text-[10px] text-slate-300 italic">ملاحظات: {pmt.notes}</p>
                                )}

                                {isRejected && pmt.rejectionReason && (
                                  <p className="text-[11px] text-rose-300 font-bold bg-rose-950/60 p-2 rounded-lg border border-rose-800/60 mt-1">
                                    سبب عدم الاعتماد: {pmt.rejectionReason}
                                  </p>
                                )}
                              </div>

                              <div className="text-left space-y-2 dir-ltr">
                                <span className="font-mono font-black text-emerald-400 text-base block">
                                  {pmt.amount} EGP
                                </span>

                                {isApproved && (
                                  <button
                                    onClick={() => setSelectedReceipt(pmt)}
                                    className="py-1 px-2.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[10px] font-bold flex items-center gap-1 transition-all"
                                  >
                                    <Printer className="w-3 h-3 text-amber-400" />
                                    <span>طباعة الإيصال الرسمى</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 text-center py-4">لا توجد طلبات أو سندات قبض مسجلة بعد.</p>
                  )}
                </div>

                {/* Electronic Payment Widget */}
                {!isSuspended ? (
                  <ElectronicPaymentWidget
                    vodafoneCashNumber={paymentAccounts.vodafoneCash}
                    instapayAddress={paymentAccounts.instapay}
                    studentName={selectedChild.fullName}
                    defaultAmount={childLedger.totalDue || 0}
                    adminPhone={paymentAccounts.vodafoneCash}
                    showTitle={true}
                  />
                ) : (
                  <div className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/20 border border-rose-300 dark:border-rose-800 text-center space-y-1">
                    <p className="font-black text-xs text-rose-800 dark:text-rose-300">🛑 حساب الطالب متوقف / منسحب حالياً</p>
                    <p className="text-[11px] text-rose-700 dark:text-rose-400">هذا الحساب معفي تماماً من أية دفعات أو مستحقات مالية طوال فترة التوقف.</p>
                  </div>
                )}
              </div>
              );
            })()}

            {/* TAB 4: DIRECT MESSAGING CHAT FEED */}
            {activeTab === 'messages' && selectedChild && (
              <div className="space-y-5">
                
                {/* Send Message Card */}
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
                  <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>إرسال رسالة جديدة للإدارة أو المدرب</span>
                  </h3>

                  <form onSubmit={handleSendChatMessage} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">الجهة الموجه إليها</label>
                        <select
                          value={chatRecipientType}
                          onChange={(e: any) => setChatRecipientType(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                        >
                          <option value="admin">إدارة المركز العامة</option>
                          <option value="trainer">المدرب المباشر ({selectedChild.trainer?.name || 'المدرب'})</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">نوع الرسالة</label>
                        <select
                          value={chatMessageType}
                          onChange={(e: any) => setChatMessageType(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                        >
                          <option value="message">💬 استفسار / ملاحظة عامة</option>
                          <option value="greeting">🌹 بطاقة شكر وتكريم</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <textarea
                        rows={3}
                        required
                        value={chatInputText}
                        onChange={(e) => setChatInputText(e.target.value)}
                        placeholder="اكتب استفسارك أو ملاحظتك هنا ليصل مباشرة للإدارة والمدرب..."
                        className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    {chatSuccessNotice && (
                      <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>{chatSuccessNotice}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isSendingChatMessage}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>{isSendingChatMessage ? 'جاري إرسال الرسالة...' : 'إرسال الرسالة الآن 🚀'}</span>
                    </button>
                  </form>
                </div>

                {/* Message History Thread */}
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
                  <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span>سجل الرسائل والردود الفورية</span>
                  </h3>

                  {parentMessages && parentMessages.length > 0 ? (
                    <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                      {parentMessages.map((m: any) => {
                        const isStaffReply = m.senderRole === 'admin' || m.senderRole === 'trainer' || m.senderRole === 'system' || m.senderName?.includes('المساعد') || m.messageType === 'ai_reply';
                        const displaySender = isStaffReply
                          ? (m.senderName || (m.senderRole === 'trainer' ? 'المدرب' : 'إدارة المركز'))
                          : (m.parentName || m.senderName || 'ولي الأمر');
                        return (
                          <div
                            key={m.id}
                            className={`p-3.5 rounded-2xl border ${
                              isStaffReply
                                ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-500/30 text-indigo-900 dark:text-indigo-200 mr-4'
                                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">{displaySender}</span>
                              <span className="text-[9px] text-slate-500 font-mono">
                                {m.createdAt ? new Date(m.createdAt).toLocaleString('ar-EG', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                              </span>
                            </div>
                            <p className="text-xs leading-relaxed whitespace-pre-wrap">{m.message || m.content || m.title || ''}</p>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">لا توجد رسائل سابقة. يمكنك إرسال استفسارك من النموذج أعلاه.</p>
                  )}
                </div>

                {/* Child Entry & Exit Activity Log (Zero Firestore Quota) */}
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>أوقات دخول وخروج الطالب بالبوابة</span>
                    </h3>
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      آخر {entryExitLogs.length} حركة
                    </span>
                  </div>

                  {entryExitLogs.length > 0 ? (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {entryExitLogs.map((log, idx) => (
                        <div
                          key={`${log.timestamp}-${idx}`}
                          className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-black ${
                                log.type === 'login'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                                  : log.type === 'exit'
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                  : 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300'
                              }`}
                            >
                              {log.type === 'login' ? 'دخول' : log.type === 'exit' ? 'خروج' : 'حضور'}
                            </span>
                            <span className="text-slate-700 dark:text-slate-300 truncate">{log.detail}</span>
                          </div>
                          <span className="shrink-0 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            {new Date(log.timestamp).toLocaleString('ar-EG', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      لا توجد حركات دخول أو خروج مسجلة حالياً — ستظهر تلقائياً فور دخول الطالب أو خروجه.
                    </p>
                  )}
                </div>
              </div>
            )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* 5. CHILD SELECTOR MODAL (When tapping Switch Child) */}
      {isChildSelectorOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl dir-rtl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>اختر الابن للمتابعة ({children.length})</span>
              </h3>
              <button
                onClick={() => setIsChildSelectorOpen(false)}
                className="p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {children.map((child) => (
                <button
                  key={child.id}
                  onClick={() => {
                    setSelectedChildId(child.id);
                    setIsChildSelectorOpen(false);
                  }}
                  className={`w-full p-3.5 rounded-2xl border text-right transition-all flex items-center justify-between gap-3 cursor-pointer ${
                    selectedChild?.id === child.id
                      ? 'bg-indigo-50 dark:bg-indigo-600/20 border-indigo-400 dark:border-indigo-500 text-indigo-950 dark:text-white'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white font-bold flex items-center justify-center">
                      {child.fullName.charAt(0)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{child.fullName}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{child.courseName} • كود: {child.code}</p>
                    </div>
                  </div>
                  {selectedChild?.id === child.id && (
                    <Check className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  )}
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setIsChildSelectorOpen(false);
                  setLinkChildError('');
                  setLinkChildInput('');
                  setIsLinkChildModalOpen(true);
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-98"
              >
                <span>➕ ربط ابن آخر بكود الطالب</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5.5 LINK CHILD MODAL (Add / Bind another child to this parent session) */}
      {isLinkChildModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border-2 border-amber-400 dark:border-amber-500/40 rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl dir-rtl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                  ➕
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    ربط ابن آخر بحساب ولي الأمر
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    أدخل كود الطالب أو رقم هاتفه لإضافته فوراً إلى قائمة الأبناء
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsLinkChildModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {linkChildError && (
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{linkChildError}</span>
              </div>
            )}

            <form onSubmit={handleLinkChildSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                  كود الطالب أو رقم هاتفه المسجل بالمركز
                </label>
                <input
                  type="text"
                  required
                  value={linkChildInput}
                  onChange={(e) => setLinkChildInput(e.target.value)}
                  placeholder="مثال: A05 أو TR-123 أو 0100..."
                  autoFocus
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-3 text-sm text-slate-900 dark:text-white font-mono focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                💡 بمجرد ربط الابن، سيظهر مباشرة في شريط الأبناء بأعلى الشاشة، وستتمكن من التبديل بين تقاريره بنقرة واحدة.
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsLinkChildModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isLinkingChild}
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black shadow-md shadow-amber-500/20 transition-all flex items-center justify-center gap-1.5 active:scale-98 disabled:opacity-60"
                >
                  {isLinkingChild ? (
                    <span>جاري الربط...</span>
                  ) : (
                    <span>تأكيد ربط الابن 🔗</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5B. FIRST-LOGIN PARENT PASSWORD SETUP MODAL (Light + Dark paired) */}
      {mustChangePasswordOpen && selectedChild && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-500/60 rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl dir-rtl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>تعيين كلمة مرور خاصة بولي الأمر</span>
              </h3>
              <button
                type="button"
                onClick={() => setMustChangePasswordOpen(false)}
                className="p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              تحية طيبة <strong className="text-slate-900 dark:text-white">{parentName}</strong>! اختر كلمة مرور سرية خاصة بولي الأمر (غير رقم الهاتف وغير كود الابن) لحماية بيانات وسدادات أبنائك. عند التغيير يتم إشعار إدارة المركز تلقائياً.
            </p>
            {pwdSecurityError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs font-bold">
                {pwdSecurityError}
              </div>
            )}
            <form onSubmit={handleForcedParentPasswordChange} autoComplete="off" className="space-y-3 text-xs">
              {selectedChild.hasParentPassword && (
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">كلمة المرور الحالية أو رمز الأمان *</label>
                  <input
                    type="password"
                    autoComplete="current-password"
                    data-lpignore="true"
                    required
                    value={editCurrentParentPassword}
                    onChange={(e) => setEditCurrentParentPassword(e.target.value)}
                    placeholder="أدخل كلمة المرور الحالية..."
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono text-center"
                  />
                </div>
              )}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">كلمة المرور الجديدة (4 أحرف على الأقل) *</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  data-lpignore="true"
                  required
                  value={editParentPassword}
                  onChange={(e) => setEditParentPassword(e.target.value)}
                  placeholder="أدخل كلمة مرور سرية جديدة..."
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono text-center"
                />
              </div>
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">تأكيد كلمة المرور الجديدة *</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  data-lpignore="true"
                  required
                  value={editConfirmParentPassword}
                  onChange={(e) => setEditConfirmParentPassword(e.target.value)}
                  placeholder="أعد كتابة كلمة المرور الجديدة..."
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono text-center"
                />
              </div>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={isSavingForcedPwd}
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black shadow-md cursor-pointer"
                >
                  {isSavingForcedPwd ? 'جاري التشفير والحفظ...' : 'حفظ وتأمين الحساب 🔐'}
                </button>
                <button
                  type="button"
                  onClick={() => setMustChangePasswordOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold cursor-pointer"
                >
                  لاحقاً
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. PARENT ACCOUNT PROFILE & SETTINGS MODAL */}
      {isProfileSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl dir-rtl my-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <User className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>إعدادات ملف ولي الأمر وتغيير كلمة المرور</span>
              </h3>
              <button
                onClick={() => setIsProfileSettingsOpen(false)}
                className="p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveParentProfile} autoComplete="off" className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">اسم ولي الأمر</label>
                <input
                  type="text"
                  required
                  value={editParentName}
                  onChange={(e) => setEditParentName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الرقم القومي لولي الأمر (14 رقم)</label>
                <input
                  type="text"
                  maxLength={14}
                  value={editParentNationalId}
                  onChange={(e) => setEditParentNationalId(e.target.value)}
                  placeholder="أدخل الرقم القومي..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-center"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">البريد الإلكتروني</label>
                <input
                  type="email"
                  value={editParentEmail}
                  onChange={(e) => setEditParentEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">رقم الهاتف الأساسي</label>
                <input
                  type="text"
                  required
                  value={editParentPhone}
                  onChange={(e) => setEditParentPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-center"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">العنوان السكني</label>
                <input
                  type="text"
                  value={editParentAddress}
                  onChange={(e) => setEditParentAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="p-3 rounded-2xl bg-indigo-50/70 dark:bg-slate-950 border border-indigo-200 dark:border-indigo-500/30 space-y-2.5">
                <p className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>تغيير كلمة مرور بوابة ولي الأمر (اختياري)</span>
                </p>
                {selectedChild?.hasParentPassword && (
                  <input
                    type="password"
                    autoComplete="current-password"
                    data-lpignore="true"
                    value={editCurrentParentPassword}
                    onChange={(e) => setEditCurrentParentPassword(e.target.value)}
                    placeholder="كلمة المرور الحالية..."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-center"
                  />
                )}
                <input
                  type="password"
                  autoComplete="new-password"
                  data-lpignore="true"
                  value={editParentPassword}
                  onChange={(e) => setEditParentPassword(e.target.value)}
                  placeholder="كلمة المرور الجديدة (اتركها فارغة للإبقاء)..."
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-center"
                />
                {editParentPassword.trim().length > 0 && (
                  <input
                    type="password"
                    autoComplete="new-password"
                    data-lpignore="true"
                    value={editConfirmParentPassword}
                    onChange={(e) => setEditConfirmParentPassword(e.target.value)}
                    placeholder="تأكيد كلمة المرور الجديدة..."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-center"
                  />
                )}
                <p className="text-[10px] text-slate-500 dark:text-slate-400">عند تغيير كلمة المرور يتم إشعار إدارة المركز وتوثيق التغيير.</p>
              </div>

              {parentProfileSaveMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold text-center">
                  {parentProfileSaveMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={isSavingParentProfile}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-md transition-all cursor-pointer"
              >
                {isSavingParentProfile ? 'جاري الحفظ...' : 'حفظ البيانات المحدثة ✓'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 7. STUDENT INFO EDIT MODAL */}
      {isEditStudentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl dir-rtl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>تحديث بيانات الطالب ({selectedChild?.fullName})</span>
              </h3>
              <button
                onClick={() => setIsEditStudentModalOpen(false)}
                className="p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudentInfo} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الرقم القومي للطالب (14 رقم)</label>
                <input
                  type="text"
                  maxLength={14}
                  value={editStudentNationalId}
                  onChange={(e) => setEditStudentNationalId(e.target.value)}
                  placeholder="أدخل الرقم القومي للطالب..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-center"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">رقم هاتف الطالب المباشر</label>
                <input
                  type="text"
                  value={editStudentPhone}
                  onChange={(e) => setEditStudentPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-center"
                />
              </div>

              {studentUpdateMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold text-center">
                  {studentUpdateMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={isUpdatingStudent}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-md transition-all cursor-pointer"
              >
                {isUpdatingStudent ? 'جاري الحفظ...' : 'تحديث بيانات الطالب ✓'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 8. NOTIFICATIONS DRAWER */}
      {isNotificationsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl dir-rtl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                <span>مركز الإشعارات والتنبيهات</span>
              </h3>
              <button
                onClick={() => setIsNotificationsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {mustChangePasswordFlag && (
                <div className="p-3 rounded-xl border border-indigo-200 dark:border-indigo-500/40 bg-indigo-50/80 dark:bg-indigo-950/50 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <ShieldAlert className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span className="font-bold text-indigo-950 dark:text-indigo-100 truncate">تأمين الحساب بكلمة مرور خاصة</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsNotificationsOpen(false);
                      setMustChangePasswordOpen(true);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[11px] shrink-0 cursor-pointer"
                  >
                    تعيين الآن
                  </button>
                </div>
              )}
              {parentNotifications.length > 0 ? (
                parentNotifications.map((notif) => {
                  const accentClass =
                    notif.type === 'warning'
                      ? 'border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10'
                      : notif.type === 'exam'
                      ? 'border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/60 dark:bg-indigo-500/10'
                      : notif.type === 'payment'
                      ? 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950';
                  return (
                    <div key={notif.id} className={`p-3 rounded-xl border space-y-1 text-xs ${accentClass}`}>
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-slate-900 dark:text-white">{notif.title}</p>
                        {notif.time && (
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                            {notif.time}
                          </span>
                        )}
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{notif.message}</p>
                    </div>
                  );
                })
              ) : (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1 text-xs">
                  <p className="font-bold text-amber-600 dark:text-amber-400">🎉 أهلاً بك في بوابة ولي الأمر الرسمية</p>
                  <p className="text-slate-600 dark:text-slate-300">يمكنك الآن متابعة نسبة حضور الأبناء، نتائج الاختبارات، والواجبات أولاً بأول.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* UPLOAD PAYMENT PROOF MODAL */}
      {isUploadProofModalOpen && selectedChild && (
        <div className="fixed inset-0 z-50 bg-black/60 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-lg space-y-5 shadow-2xl dir-rtl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                <Camera className="w-5 h-5" />
                <span>رفع صورة إيصال الدفع / لقطة الشاشة</span>
              </div>
              <button
                onClick={() => {
                  setIsUploadProofModalOpen(false);
                  setProofImageBase64('');
                  setProofNoticeMsg('');
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitPaymentProof} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">اسم الطالب:</label>
                <input
                  type="text"
                  disabled
                  value={`${selectedChild.fullName} (${selectedChild.code || ''})`}
                  className="w-full p-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-bold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">المبلغ المسدد (ج.م): *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={proofAmount || ''}
                    onChange={(e) => setProofAmount(Number(e.target.value))}
                    placeholder="مثال: 350"
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-amber-600 dark:text-amber-400 font-black font-mono focus:border-emerald-500 outline-none text-base"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الشهر / القسط المسدد عنه: *</label>
                  <select
                    value={proofMonth}
                    onChange={(e) => setProofMonth(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 font-bold focus:border-emerald-500 outline-none"
                  >
                    <option value="أغسطس 2026">أغسطس 2026</option>
                    <option value="سبتمبر 2026">سبتمبر 2026</option>
                    <option value="أكتوبر 2026">أكتوبر 2026</option>
                    <option value="نوفمبر 2026">نوفمبر 2026</option>
                    <option value="ديسمبر 2026">ديسمبر 2026</option>
                    <option value="القسط الأول">القسط الأول</option>
                    <option value="القسط الثاني">القسط الثاني</option>
                    <option value="كامل قيمة الدورة">كامل قيمة الدورة</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">طريقة السداد المستخدمة: *</label>
                <select
                  value={proofMethod}
                  onChange={(e) => setProofMethod(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 font-bold focus:border-emerald-500 outline-none"
                >
                  <option value="vodafone_cash">📱 فودافون كاش (Vodafone Cash)</option>
                  <option value="instapay">⚡ انستا باي (InstaPay)</option>
                  <option value="bank_transfer">🏛️ تحويل بنكي (Bank Transfer)</option>
                  <option value="cash">💵 تحويل نقدي / مباشر</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">إرفاق صورة الإيصال أو لقطة الشاشة: *</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChangeForProof}
                  className="hidden"
                  id="receipt-proof-file-input"
                />
                <label
                  htmlFor="receipt-proof-file-input"
                  className="w-full p-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center cursor-pointer transition-all text-center"
                >
                  {proofImageBase64 ? (
                    <div className="space-y-2">
                      <img src={proofImageBase64} alt="إيصال الدفع" className="h-32 object-contain rounded-lg mx-auto border border-emerald-500" />
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold block text-[11px]">✓ تم اختيار صورة الإيصال بنجاح (انقر لتغييرها)</span>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Camera className="w-8 h-8 text-amber-500 dark:text-amber-400 mx-auto" />
                      <span className="text-slate-700 dark:text-slate-300 font-bold block text-xs">اختر صورة الإيصال أو لقطة الشاشة</span>
                      <span className="text-slate-500 text-[10px]">يدعم الصور بصيغة PNG أو JPG</span>
                    </div>
                  )}
                </label>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">ملاحظات ولي الأمر (اختياري):</label>
                <input
                  type="text"
                  value={proofNotes}
                  onChange={(e) => setProofNotes(e.target.value)}
                  placeholder="مثال: تم التحويل من رقم الهاتف 01012345678 باسم..."
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 outline-none focus:border-emerald-500"
                />
              </div>

              {proofNoticeMsg && (
                <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-500/50 text-emerald-800 dark:text-emerald-300 font-bold text-center">
                  {proofNoticeMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmittingProof || !proofImageBase64 || !proofAmount}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 text-white font-bold transition-all shadow-lg flex items-center justify-center gap-2"
              >
                {isSubmittingProof ? (
                  <span>جاري رفع الإيصال...</span>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>إرسال الإيصال للمراجعة والاعتماد ✓</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* OFFICIAL PRINTABLE RECEIPT MODAL */}
      <OfficialReceiptModal
        isOpen={Boolean(selectedReceipt)}
        onClose={() => setSelectedReceipt(null)}
        payment={selectedReceipt}
        traineeName={selectedChild?.fullName}
        traineeCode={selectedChild?.code}
        courseName={selectedChild?.courseName}
        centerSettings={{
          name: 'النجاح للتدريب والاستشارات',
          vodafoneCash: paymentAccounts.vodafoneCash
        }}
      />

      {/* FOOTER */}
      <footer className="mt-12 text-center text-xs text-slate-700 dark:text-slate-300 font-bold space-y-1 pb-6">
        <p>جميع الحقوق محفوظة © النجاح للتدريب والاستشارات • بوابة ولي الأمر والمتابعة الذكية</p>
      </footer>
      </div>

      {/* Mobile Bottom Navigation Bar (5 vivid interactive >=44px touch targets) */}
      {children.length > 0 && (
        <nav className={`fixed bottom-0 left-0 right-0 z-40 bg-white/92 dark:bg-slate-900/92 border-t ${headerAccentBorder} backdrop-blur-xl flex items-stretch justify-around gap-1 px-1.5 py-1.5 shadow-lg md:hidden safe-bottom select-none`}>
          {[
            { id: 'overview', label: 'المتابعة', icon: TrendingUp, activeCls: 'bg-gradient-to-b from-sky-500 to-blue-600 text-white border-sky-600', idleCls: 'text-sky-700 dark:text-sky-300 bg-sky-50/70 dark:bg-sky-500/10 border-transparent' },
            { id: 'nagah_book', label: 'النجاح بوك', icon: Globe, activeCls: 'bg-gradient-to-b from-amber-300 via-amber-400 to-orange-400 text-slate-950 border-amber-500/80', idleCls: 'text-amber-800 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-500/10 border-transparent' },
            { id: 'recap', label: 'الواجبات', icon: BookOpen, activeCls: 'bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950 border-amber-500', idleCls: 'text-amber-800 dark:text-amber-300 bg-amber-50/75 dark:bg-amber-500/10 border-transparent' },
            { id: 'exams', label: 'الاختبارات', icon: Award, activeCls: 'bg-gradient-to-b from-violet-500 to-purple-600 text-white border-violet-600', idleCls: 'text-violet-700 dark:text-violet-300 bg-violet-50/70 dark:bg-violet-500/10 border-transparent' },
            { id: 'finance', label: 'المصروفات', icon: DollarSign, activeCls: 'bg-gradient-to-b from-indigo-500 to-blue-700 text-white border-indigo-600', idleCls: 'text-indigo-700 dark:text-indigo-300 bg-indigo-50/70 dark:bg-indigo-500/10 border-transparent' }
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

      {/* Session Celebration Overlay for Parent */}
      <SessionCelebrationOverlay
        isOpen={showCelebrationOverlay}
        onClose={() => setShowCelebrationOverlay(false)}
        sessionTitle={celebrationData.title || `محاضرة ${selectedChild?.groupName || 'النجاح'}`}
        groupName={selectedChild?.groupName || 'المجموعة التدريبية'}
        courseName={selectedChild?.courseName || 'الدورة التدريبية'}
        starWinnerName={celebrationData.winnerName}
        starWinnerPoints={celebrationData.winnerPoints}
      />

      {/* Toast Notification Container for Parent Portal */}
      {parentToasts.length > 0 && (
        <div className="fixed bottom-20 sm:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
          {parentToasts.map(t => (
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

      <PlatformGuideModal
        isOpen={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        initialRole="parent"
        allowedRoles={['parent', 'student']}
      />

      {/* Interactive Graded Exam Review Modal for Parents */}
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
                  الطالب: {selectedChild?.fullName || selectedExamReview.traineeName} • تاريخ التسليم: {selectedExamReview.submittedAt || selectedExamReview.examDate ? new Date(selectedExamReview.submittedAt || selectedExamReview.examDate).toLocaleString('ar-EG') : 'حديثاً'}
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
                  <span className="text-[10px] text-slate-500 block">الدرجة المحققة</span>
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
                <span>حالة التقييم: </span>
                <span className={selectedExamReview.score >= (selectedExamReview.passingMarks || selectedExamReview.totalMarks * 0.6) ? 'text-emerald-600 font-black' : 'text-rose-600 font-black'}>
                  {selectedExamReview.score >= (selectedExamReview.passingMarks || selectedExamReview.totalMarks * 0.6) ? 'اجتياز وتفوق بنجاح ✅' : 'يحتاج إلى مراجعة وتركيز ⚠️'}
                </span>
              </div>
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
                      <span className="text-[10px] text-slate-500 block">متوسط زمن السؤال</span>
                      <strong className="font-mono text-indigo-600 dark:text-indigo-300">{selectedExamReview.behavioralReport.avgSecondsPerQuestion} ث</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-900">
                      <span className="text-[10px] text-slate-500 block">مؤشر البديهة</span>
                      <strong className="font-mono text-emerald-600 dark:text-emerald-300">{selectedExamReview.behavioralReport.intuitionScore}/100</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-900">
                      <span className="text-[10px] text-slate-500 block">التركيز والانضباط</span>
                      <strong className="font-mono text-amber-600 dark:text-amber-300">{selectedExamReview.behavioralReport.focusWarnings === 0 ? 'ممتاز ✓' : `${selectedExamReview.behavioralReport.focusWarnings} تنبيه`}</strong>
                    </div>
                  </div>
                  {Array.isArray(selectedExamReview.behavioralReport.improvements) && selectedExamReview.behavioralReport.improvements.length > 0 && (
                    <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      توصية المتابعة لولي الأمر: {selectedExamReview.behavioralReport.improvements.join(' • ')}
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
                              إجابة الابن/الابنة المسجلة:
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
                              <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400">إجابة الابن/الابنة التي كتبها:</span>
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

                      {/* Bilingual Explanations (Arabic & English) */}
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
                              <span className="font-black text-indigo-600 dark:text-indigo-400 ml-1">💡 توجيه المعلم للتدريب:</span>
                              <span>{generalExp}</span>
                            </div>
                          )}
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
                })
              ) : (
                <div className="p-8 text-center bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <Award className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    تم رصد واعتماد النتيجة النهائية ({selectedExamReview.score} من {selectedExamReview.totalMarks}).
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
