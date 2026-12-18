import React, { useState, useEffect } from 'react';
import { captureA4HtmlStringToCanvas } from '../utils/captureUtils';
import { printCertificateHtmlAsA4, buildA4CertificateStandaloneHtml } from '../utils/certificatePrintHelper';
import { resilientOfflineService } from '../services/resilientOfflineService';
import { cloudDb } from '../services/cloudDatabase';
import { ThemeQuickSwitcher } from '../components/ThemeQuickSwitcher';
import { 
  Users, Award, CheckCircle2, Clock, ShieldCheck, Phone, BookOpen, 
  Search, Star, AlertCircle, LogOut, TrendingUp, Sparkles, Building, Download, 
  QrCode, ArrowRight, Calendar, DollarSign, Edit3, Camera, Send, MessageSquare, 
  Heart, Printer, X, Check, Mail, UserCheck, Receipt, Share2, Smartphone, FileText, Bell, Lock,
  ChevronDown, User, Shield, CreditCard, HelpCircle, Eye, EyeOff, ShieldAlert
} from 'lucide-react';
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
import { PlatformGuideModal } from '../components/PlatformGuideModal';
import { buildFourSectionPresetData, printStandardizedPaperExam } from '../utils/examPrintHelper';
import { buildRevisionBookletHtml, printHtmlAsA4Iframe } from '../utils/bookletPrintHelper';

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
  const [codeOrPhone, setCodeOrPhone] = useState('');
  const [parentPasswordInput, setParentPasswordInput] = useState('');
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
  const [isChildSelectorOpen, setIsChildSelectorOpen] = useState(false);
  const [isLinkChildModalOpen, setIsLinkChildModalOpen] = useState(false);
  const [linkChildInput, setLinkChildInput] = useState('');
  const [isLinkingChild, setIsLinkingChild] = useState(false);
  const [linkChildError, setLinkChildError] = useState('');

  // UI Navigation Tabs
  const [activeTab, setActiveTab] = useState<'overview' | 'courses' | 'recap' | 'finance' | 'messages'>('overview');

  // Loading & Errors
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [paymentAccounts, setPaymentAccounts] = useState({ vodafoneCash: '01001500686', instapay: 'm_bkeet@instapay' });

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
    localStorage.removeItem('parent_session_code');
    localStorage.removeItem('parent_session_password');
    localStorage.removeItem('nagah_parent_cache');
    localStorage.removeItem('nagah_parent_portal_token');
    sessionStorage.removeItem('nagah_parent_portal_token');
    sessionStorage.removeItem('nagah_parent_tab_session');
    try {
      resilientOfflineService.saveToCache('parent', null);
    } catch (e) {}
    setChildren([]);
    setSelectedChildId('');
    setParentName('');
    setCodeOrPhone('');
    setError('');
    setIsOfflineFallback(false);
  };

  const selectedChild = children.find(c => c.id === selectedChildId) || children[0];
  const parentMessages = selectedChild?.messages || [];

  // Live polling for parent messages every 4 seconds when child is selected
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
        }
      } catch (e) {
        // silent fail
      }
    };

    pollParentMessages();
  }, [selectedChild?.id, selectedChild?.code]);

  // Session Celebration & Real-Time Event State for Parent
  const [showCelebrationOverlay, setShowCelebrationOverlay] = useState(false);
  const [celebrationData, setCelebrationData] = useState<{ title?: string; winnerName?: string; winnerPoints?: number }>({});
  const [parentNotifications, setParentNotifications] = useState<Array<{ id: string; title: string; message: string; time: string; type: string }>>([]);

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
    try {
      const a4Html = buildA4CertificateStandaloneHtml({
        ...certObj,
        traineeName: certObj.traineeName || certName || selectedChild?.fullName || (selectedChild as any)?.name || 'الطالب المتميز',
        traineeCode: certObj.traineeCode || selectedChild?.code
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
💻 لويندوز والكمبيوتر (PWA): ${window.location.origin}

سجّل دخول ابنك بكود الطالب واستمتع بتجربة تعلم ممتازة! ✨`;

    if (navigator.share) {
      navigator.share({
        title: 'بوابة الطالب - مركز النجاح',
        text: shareText,
        url: window.location.origin
      }).catch(() => {
        navigator.clipboard.writeText(shareText);
        showParentToast('📋 تم نسخ رابط ونص تحميل التطبيق بنجاح! يمكنك مشاركته مع العائلة والطلاب على واتساب وفيسبوك.', 'success');
      });
    } else {
      navigator.clipboard.writeText(shareText);
      showParentToast('📋 تم نسخ رابط ونص تحميل التطبيق بنجاح! يمكنك مشاركته مع العائلة والطلاب على واتساب وفيسبوك.', 'success');
    }
  };

  return (
    <div className="fixed inset-0 w-full h-[100dvh] max-h-[100dvh] flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased dir-rtl select-none">
      
      {/* Simplified Header with App Share Option - Fixed Top */}
      <header className="shrink-0 z-40 bg-white/90 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 px-4 py-2 shadow-xs dark:shadow-md w-full safe-top backdrop-blur-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          
          {/* Brand Logo & Name */}
          <div className="flex items-center gap-2">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-amber-700 dark:text-amber-300 font-bold text-xs flex items-center gap-1 transition-colors border border-amber-300/40 dark:border-amber-500/30"
                title="الرجوع للرئيسية"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>الرئيسية</span>
              </button>
            )}
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white font-black flex items-center justify-center text-sm shadow shadow-indigo-600/30">
              ن
            </div>
            <div>
              <h1 className="text-xs font-bold text-slate-900 dark:text-white leading-tight">مركز النجاح للتدريب</h1>
              <p className="text-[9px] text-indigo-600 dark:text-indigo-400 font-bold">بوابة ولي الأمر الذكية</p>
            </div>
          </div>

          {/* Action Header Buttons & Share */}
          <div className="flex items-center gap-2">
            <ThemeQuickSwitcher />
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="px-2 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 transition-colors flex items-center gap-1 text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
              title="كتيب تعليمات ولي الأمر PDF"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">التعليمات PDF</span>
            </button>
            <button
              onClick={handleShareApp}
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-amber-700 dark:text-amber-400 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-amber-800 dark:hover:text-amber-300 transition-colors flex items-center gap-1 text-[10px] font-bold border border-slate-200 dark:border-transparent"
              title="مشاركة تطبيق الطالب"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">مشاركة تطبيق الطالب</span>
            </button>

            {children.length > 0 && (
              <>
                <button
                  onClick={() => setIsChatOpen(true)}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-emerald-600 dark:text-emerald-400 border border-slate-200 dark:border-slate-700 relative transition-all active:scale-95"
                  title="مراسلة الإدارة والمدرب"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-500 rounded-full border border-white dark:border-slate-900 animate-pulse"></span>
                </button>

                <button
                  onClick={() => setIsNotificationsOpen(true)}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-amber-600 dark:text-amber-400 border border-slate-200 dark:border-slate-700 relative transition-all active:scale-95"
                  title="التنبيهات والإشعارات"
                >
                  <Bell className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={handleOpenParentProfile}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 transition-all active:scale-95 flex items-center gap-1"
                  title="الملف الشخصي لولي الأمر"
                >
                  <User className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                  <span className="hidden sm:inline text-[10px] font-bold">حسابي</span>
                </button>

                <button
                  onClick={handleLogout}
                  className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 transition-all active:scale-95"
                  title="تسجيل الخروج"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 2. SCROLLABLE MIDDLE BODY */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar pb-24 md:pb-8">
        {/* Connectivity & Emergency Offline Warning Banner */}
        {children.length > 0 && (!isOnline || isOfflineFallback) && (
          <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-indigo-700 border-b border-indigo-500/40 text-white font-bold text-xs py-2 px-4 shadow-md flex items-center justify-between transition-all">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 animate-pulse shrink-0 text-amber-400" />
              <span>⚠️ وضع الطوارئ نشط: أنت تعمل دون اتصال بالإنترنت حالياً. تم تحميل آخر بيانات مسجلة محلياً لولي الأمر ومتابعة الأبناء.</span>
            </div>
          </div>
        )}

        {/* 2. MAIN CONTAINER */}
        <main className="max-w-4xl mx-auto px-2.5 sm:px-4 py-3 sm:py-5 space-y-3.5 sm:space-y-5">

        {/* LOGIN SCREEN (If not logged in) */}
        {children.length === 0 ? (
          <div className="max-w-md mx-auto my-8 p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl dark:shadow-2xl space-y-6">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-3xl bg-indigo-50 dark:bg-indigo-600/20 border border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 mx-auto flex items-center justify-center shadow-xs">
                <Users className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">تسجيل دخول بوابة ولي الأمر المحمية</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                للدخول <strong>أول مرة</strong>: أدخل كود الطالب فوق ورقم الهاتف المسجل تحت (أو رقم الهاتف فوق وكود الطالب تحت).
              </p>
            </div>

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

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">كود الطالب أو رقم الهاتف المسجل *</label>
                <input
                  type="text"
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
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    value={parentPasswordInput}
                    onChange={(e) => setParentPasswordInput(e.target.value)}
                    placeholder="أدخل رمز التحقق أو كلمة مرور ولي الأمر..."
                    className="w-full px-10 py-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-indigo-400/70 dark:border-indigo-500/50 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm font-mono text-center shadow-xs"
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
          <div className="space-y-3.5 sm:space-y-5">

            {/* First-time security reminder banner */}
            {mustChangePasswordFlag && (
              <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-r from-indigo-600/15 via-amber-500/10 to-rose-500/10 border-2 border-indigo-400/70 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-900 dark:text-white">
                      حساب ولي الأمر يعمل بالتحقق المبدئي — عيّن كلمة مرور خاصة بك
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      نوصي بتعيين كلمة مرور سرية لحماية متابعة أبنائك والمدفوعات وإيصالات السداد.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMustChangePasswordOpen(true)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs shadow-md cursor-pointer"
                >
                  تعيين كلمة المرور الآن 🔐
                </button>
              </div>
            )}

            {pwdWhatsappNotifyUrl && (
              <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-emerald-900 dark:text-emerald-200">
                  ✅ تم تحديث كلمة مرور ولي الأمر وتوثيق إشعار الأمان بنجاح.
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={pwdWhatsappNotifyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px]"
                  >
                    حفظ إشعار التغيير عبر واتساب 📲
                  </a>
                  <button
                    type="button"
                    onClick={() => setPwdWhatsappNotifyUrl('')}
                    className="text-slate-500 hover:text-slate-700 px-2 py-1"
                  >
                    إغلاق
                  </button>
                </div>
              </div>
            )}

            {/* 2.5 DEDICATED 1-TAP FAMILY CHILDREN SWITCHER STRIP */}
            <div className="bg-white dark:bg-slate-900 border-2 border-indigo-200 dark:border-indigo-900/60 rounded-2xl sm:rounded-3xl p-2.5 sm:p-4 shadow-md space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-bold text-xs shrink-0">
                    👨‍👩‍👧‍👦
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>الأبناء المسجلون في المركز</span>
                      <span className="bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-full font-mono text-[10px]">
                        {children.length}
                      </span>
                    </h3>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      اضغط على اسم أي ابن للتبديل الفوري ومتابعة درجاته وحصصه
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {children.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setIsChildSelectorOpen(true)}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-[11px] transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5 text-indigo-500" />
                      <span>قائمة الأبناء</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setLinkChildError('');
                      setLinkChildInput('');
                      setIsLinkChildModalOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] shadow-sm shadow-amber-500/20 active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <span>➕ ربط كود طالب إضافي</span>
                  </button>
                </div>
              </div>

              {/* 1-Tap Child Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
                {children.map((child) => {
                  const isSelected = selectedChild?.id === child.id;
                  return (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => setSelectedChildId(child.id)}
                      className={`px-3.5 py-2 rounded-2xl font-black text-xs transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-600/30 ring-2 ring-indigo-400 scale-[1.02]'
                          : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold">
                        {child.fullName?.charAt(0) || 'ط'}
                      </div>
                      <span className="truncate max-w-[130px]">{child.fullName}</span>
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                      }`}>
                        {child.code}
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. PROMINENT ELEGANT CHILD SELECTOR BAR (Day & Royal Gold Theme) */}
            <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 dark:from-purple-900 dark:via-indigo-900 dark:to-purple-950 p-3 sm:p-5 rounded-2xl sm:rounded-3xl border border-amber-300 dark:border-purple-500/40 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-4 text-slate-950 dark:text-white">
              
              {/* Selected Child Info Badge */}
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative shrink-0">
                  {(() => {
                    const childPhoto = getResolvedTraineePhoto(selectedChild);
                    return childPhoto ? (
                      <img
                        src={childPhoto}
                        alt={selectedChild?.fullName}
                        className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl object-cover border-2 border-amber-200 dark:border-amber-400 shadow-md bg-white dark:bg-purple-950"
                      />
                    ) : (
                      <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-amber-200 to-amber-400 text-slate-950 font-black text-lg sm:text-xl flex items-center justify-center border-2 border-amber-100 shadow-md">
                        {selectedChild?.fullName?.charAt(0) || 'ط'}
                      </div>
                    );
                  })()}
                  <button
                    onClick={handleOpenStudentEdit}
                    title="تعديل صورة وبيانات الطالب"
                    className="absolute -bottom-1 -left-1 p-1 bg-slate-950 text-amber-400 hover:bg-slate-900 font-bold rounded-lg border border-amber-400 shadow transition-transform hover:scale-110"
                  >
                    <Camera className="w-3 h-3" />
                  </button>
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-black text-slate-950 dark:text-white">{selectedChild?.fullName}</h2>
                    <span className="text-[10px] bg-slate-950/20 dark:bg-amber-400/20 text-slate-950 dark:text-amber-300 border border-slate-950/30 dark:border-amber-400/40 px-2 py-0.5 rounded-full font-mono font-bold">
                      {selectedChild?.code}
                    </span>
                    {(selectedChild?.status === 'suspended' || selectedChild?.status === 'stopped' || selectedChild?.status === 'withdrawn' || selectedChild?.status === 'inactive' || (selectedChild as any)?.isSuspended) && (
                      <span className="bg-rose-600 text-white font-black text-[10px] px-2.5 py-0.5 rounded-full shadow-xs flex items-center gap-1 border border-rose-300">
                        🛑 حساب متوقف / منسحب
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-900 dark:text-purple-200 mt-0.5 font-medium">
                    البرنامج: <span className="text-slate-950 dark:text-amber-300 font-black">{selectedChild?.courseName || 'الدورة التدريبية'}</span> • المجموعة: <span className="text-slate-950 dark:text-purple-100 font-bold">{selectedChild?.groupName || 'المجموعة الأساسية'}</span>
                  </p>
                </div>
              </div>

              {/* Child Switcher & Link Quick Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                {children.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => setIsChildSelectorOpen(true)}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 transition-all active:scale-95 cursor-pointer"
                  >
                    <Users className="w-4 h-4" />
                    <span>تغيير الابن للمتابعة ({children.length})</span>
                    <ChevronDown className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setLinkChildError('');
                      setLinkChildInput('');
                      setIsLinkChildModalOpen(true);
                    }}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-white hover:bg-amber-50 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer"
                  >
                    <span>➕ ربط ابن آخر بحسابك</span>
                  </button>
                )}
              </div>
            </div>

            {/* 4. FACEBOOK PAGE STYLE TAB NAVIGATION */}
            <nav className="bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 hidden md:flex items-center justify-between gap-1 shadow-md overflow-x-auto">
              <button
                onClick={() => setActiveTab('overview')}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer ${
                  activeTab === 'overview'
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-600/30'
                    : 'text-slate-600 dark:text-slate-400 hover:text-purple-600 dark:hover:text-white hover:bg-purple-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                <span>الملف والمتابعة</span>
              </button>

              <button
                onClick={() => setActiveTab('recap')}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer ${
                  activeTab === 'recap'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black shadow-lg shadow-amber-500/30'
                    : 'text-slate-600 dark:text-slate-400 hover:text-amber-500 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>ملخص المحاضرة والواجبات 📚</span>
              </button>

              <button
                onClick={() => setActiveTab('courses')}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer ${
                  activeTab === 'courses'
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-600/30'
                    : 'text-slate-600 dark:text-slate-400 hover:text-purple-600 dark:hover:text-white hover:bg-purple-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>الجدول والدورات</span>
              </button>

              <button
                onClick={() => setActiveTab('finance')}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer ${
                  activeTab === 'finance'
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-600/30'
                    : 'text-slate-600 dark:text-slate-400 hover:text-purple-600 dark:hover:text-white hover:bg-purple-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <DollarSign className="w-4 h-4" />
                <span>المصروفات والسندات</span>
              </button>

              <button
                onClick={() => setActiveTab('messages')}
                className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer ${
                  activeTab === 'messages'
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-600/30'
                    : 'text-slate-600 dark:text-slate-400 hover:text-purple-600 dark:hover:text-white hover:bg-purple-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                <span>المحادثات ({parentMessages.length})</span>
              </button>
            </nav>

            {/* TAB 1: OVERVIEW & QUICK STATS */}
            {activeTab === 'overview' && selectedChild && (() => {
              const isSuspended = selectedChild.status === 'suspended' || selectedChild.status === 'stopped' || selectedChild.status === 'withdrawn' || selectedChild.status === 'inactive' || (selectedChild as any).isSuspended;
              const childLedger = getTraineeMonthlyLedger(selectedChild, { payments: selectedChild.payments });

              return (
                <div className="space-y-3.5 sm:space-y-5">
                  
                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                    <div className="p-2.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
                      <div className="flex items-center justify-between text-indigo-600 dark:text-indigo-400">
                        <Clock className="w-4 h-4" />
                        <span className="text-[10px] font-black bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300 px-2 py-0.5 rounded-full">نسبة الحضور</span>
                      </div>
                      <p className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white">
                        {selectedChild.totalAttendance > 0 
                          ? `${Math.round((selectedChild.attendanceCount / selectedChild.totalAttendance) * 100)}%` 
                          : '100%'}
                      </p>
                      <p className="text-[10px] sm:text-[11px] font-medium text-slate-600 dark:text-slate-400">حضر {selectedChild.attendanceCount} من أصل {selectedChild.totalAttendance || 1} محاضرة</p>
                    </div>

                    <div className="p-2.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
                      <div className="flex items-center justify-between text-amber-600 dark:text-amber-400">
                        <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                        <span className="text-[10px] font-black bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 px-2 py-0.5 rounded-full">رصيد النقاط</span>
                      </div>
                      <p className="text-lg sm:text-2xl font-black text-amber-600 dark:text-amber-400">{selectedChild.totalPoints || selectedChild.points || 0}</p>
                      <p className="text-[10px] sm:text-[11px] font-medium text-slate-600 dark:text-slate-400">نجمة مكافأة وتميز</p>
                    </div>

                    <div className="p-2.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
                      <div className="flex items-center justify-between text-rose-600 dark:text-rose-400">
                        <Award className="w-4 h-4 text-rose-500" />
                        <span className="text-[10px] font-black bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300 px-2 py-0.5 rounded-full">الأوسمة والشارات</span>
                      </div>
                      <p className="text-lg sm:text-2xl font-black text-rose-600 dark:text-rose-400">{selectedChild.badges?.length || 0}</p>
                      <p className="text-[10px] sm:text-[11px] font-medium text-slate-600 dark:text-slate-400">وسام تكريم مكتسب</p>
                    </div>

                    <div className="p-2.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
                      <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                        <DollarSign className="w-4 h-4 text-emerald-500" />
                        <span className="text-[10px] font-black bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full">المتبقي</span>
                      </div>
                      <p className="text-lg sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">
                        {isSuspended ? '0 ج.م' : `${childLedger.totalDue || 0} ج.م`}
                      </p>
                      <p className="text-[10px] sm:text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        {isSuspended
                          ? 'حساب متوقف / معفي من السداد 🛑'
                          : childLedger.unpaidMonthKeys.length > 0
                          ? `عن: ${childLedger.unpaidMonthKeys.slice(0, 2).map(formatShortArabicMonthName).join(' + ')}`
                          : 'الاشتراك مسدد بالكامل ✅'}
                      </p>
                    </div>
                  </div>

                  {/* Learning Journey Progress Strip */}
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
                            <span>تقدم رحلة التعلم والإنجاز الدراسي</span>
                          </span>
                          <div className="flex items-center gap-2 text-[11px] font-bold tabular-nums">
                            <span className="text-slate-600 dark:text-slate-300">الحضور: {attPct}%</span>
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-600 dark:text-slate-300">ملخصات: {recapsCnt}</span>
                            <span className="text-slate-400">·</span>
                            <span className="text-amber-600 dark:text-amber-400">تكليفات نشطة: {assignedCnt}</span>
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

                  {/* Next Lecture Widget (Only for Active Enrolled Students) */}
                  {!isSuspended && selectedChild.groupDetails && (
                    <NextLectureWidget groupDetails={selectedChild.groupDetails} variant="parent" />
                  )}

                  {/* Live Interconnectivity Card: Latest Session Attendance, Grade & Encouraging Point Awards */}
                  <LatestSessionSummaryCard
                    traineeId={selectedChild.id}
                    initialSummary={(selectedChild as any).latestSessionSummary as TraineeSessionSummary | undefined}
                    portalRole="parent"
                    studentName={selectedChild.fullName}
                  />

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

                {/* Trainer Info Card */}
                {selectedChild.trainer && (
                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="relative w-12 h-12 rounded-2xl overflow-hidden bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold shrink-0">
                        <UserCheck className="w-6 h-6" />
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
                      <div>
                        <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold">المُحاضر / المدرب المباشر</span>
                        <h3 className="text-sm font-black text-slate-900 dark:text-white">{selectedChild.trainer.name}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{selectedChild.trainer.specialty || 'مدرب معتمد بالمركز'}</p>
                      </div>
                    </div>
                    
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('messages');
                        setChatRecipientType('trainer');
                      }}
                      className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-600/20 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                      <span>مراسلة المدرب</span>
                    </button>
                  </div>
                )}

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
                            <div className="grid grid-cols-2 gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const enrichedCert = {
                                    ...cert,
                                    traineeName: resolvedTraineeName,
                                    traineeCode: cert.traineeCode || selectedChild?.code
                                  };
                                  printCertificateHtmlAsA4(
                                    buildA4CertificateStandaloneHtml(enrichedCert),
                                    `شهادة-${resolvedTraineeName || 'الطالب'}`
                                  );
                                }}
                                className="py-2 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] flex items-center justify-center gap-1 transition-all cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>طباعة A4</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadCertImage(cert, resolvedTraineeName)}
                                className="py-2 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-[11px] flex items-center justify-center gap-1 transition-all cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5 text-amber-400" />
                                <span>تحميل صورة A4</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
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

                {/* 1.5 Printable A4 Model Exams & Illustrated Revision Booklets */}
                <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <h3 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                        <Printer className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        <span>نماذج الامتحانات الموحدة ومذكرات المراجعة (A4 للطباعة مع الطالب)</span>
                      </h3>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                        طباعة فورية بمقاس A4 شامل الخرائط الذهنية ونموذج الإجابة للتدريب المنزلي.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        const data = buildFourSectionPresetData('model1', '16q_15m', {
                          includeAnswerKey: true,
                          studentName: selectedChild.fullName
                        });
                        printStandardizedPaperExam(data);
                      }}
                      className="p-3 rounded-xl bg-slate-50 hover:bg-indigo-50 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-right transition-colors cursor-pointer"
                    >
                      <div className="font-black text-indigo-700 dark:text-indigo-300 flex items-center justify-between gap-2">
                        <span>نموذج 1 — الصف الرابع</span>
                        <Printer className="w-3.5 h-3.5 shrink-0" />
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">16 سؤال موحد · 4 أقسام · A4</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const data = buildFourSectionPresetData('model2', '15q_10m', {
                          includeAnswerKey: true,
                          studentName: selectedChild.fullName
                        });
                        printStandardizedPaperExam(data);
                      }}
                      className="p-3 rounded-xl bg-slate-50 hover:bg-indigo-50 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-right transition-colors cursor-pointer"
                    >
                      <div className="font-black text-indigo-700 dark:text-indigo-300 flex items-center justify-between gap-2">
                        <span>نموذج 2 — الصف الرابع</span>
                        <Printer className="w-3.5 h-3.5 shrink-0" />
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">15 سؤال موحد · 4 أقسام · A4</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const html = buildRevisionBookletHtml({ packId: 'grade4_full', includeAnswerKey: true });
                        printHtmlAsA4Iframe(html);
                      }}
                      className="p-3 rounded-xl bg-slate-50 hover:bg-emerald-50 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-right transition-colors cursor-pointer"
                    >
                      <div className="font-black text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2">
                        <span>مذكرة الصف الرابع كاملة</span>
                        <Printer className="w-3.5 h-3.5 shrink-0" />
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">الوحدتين + خرائط ذهنية · A4</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const html = buildRevisionBookletHtml({ packId: 'prep1_full', includeAnswerKey: true });
                        printHtmlAsA4Iframe(html);
                      }}
                      className="p-3 rounded-xl bg-slate-50 hover:bg-emerald-50 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-right transition-colors cursor-pointer"
                    >
                      <div className="font-black text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2">
                        <span>مذكرة أولى إعدادي كاملة</span>
                        <Printer className="w-3.5 h-3.5 shrink-0" />
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">10 دروس + نموذجين · A4</div>
                    </button>
                  </div>
                </div>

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
                  
                  {/* Financial Summary Cards (Bright Light Theme) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
                      <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400">الاشتراك الشهري المعتمد</span>
                      <p className="text-lg font-black text-slate-900 dark:text-white">
                        {isSuspended ? '0 ج.م (حساب متوقف)' : `${childLedger.monthlyNet || (selectedChild as any).coursePrice || (selectedChild as any).totalAmount || selectedChild.feeAmount || 0} ج.م`}
                      </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
                      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">المبلغ المدفوع</span>
                      <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">{childLedger.totalApprovedPaid || selectedChild.paidAmount || 0} ج.م</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
                      <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">المستحق حتى الشهر الحالي</span>
                      <p className="text-lg font-black text-rose-600 dark:text-rose-400">
                        {isSuspended ? '0 ج.م (معفي من السداد 🛑)' : `${childLedger.totalDue || 0} ج.م`}
                      </p>
                      {!isSuspended && childLedger.unpaidMonthKeys.length > 0 && (
                        <p className="text-[10px] font-bold text-rose-500">
                          الشهور المستحقة: {childLedger.unpaidMonthKeys.map(formatShortArabicMonthName).join('، ')}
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
                            className={`p-4 rounded-xl border transition-all ${
                              isPending
                                ? 'bg-amber-950/30 border-amber-500/40'
                                : isRejected
                                ? 'bg-rose-950/30 border-rose-500/40'
                                : 'bg-slate-950 border-slate-800'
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
                      {parentMessages.map((m: any) => (
                        <div
                          key={m.id}
                          className={`p-3.5 rounded-2xl border ${
                            m.senderName?.includes('المساعد') || m.messageType === 'ai_reply'
                              ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-500/30 text-indigo-900 dark:text-indigo-200 mr-4'
                              : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">{m.parentName || m.senderName || 'ولي الأمر'}</span>
                            <span className="text-[9px] text-slate-500 font-mono">
                              {m.createdAt ? new Date(m.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : ''}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed">{m.message}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">لا توجد رسائل سابقة. يمكنك إرسال استفسارك من النموذج أعلاه.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* 5. CHILD SELECTOR MODAL (When tapping Switch Child) */}
      {isChildSelectorOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl dir-rtl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-400" />
                <span>اختر الابن للمتابعة ({children.length})</span>
              </h3>
              <button
                onClick={() => setIsChildSelectorOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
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
                  className={`w-full p-3.5 rounded-2xl border text-right transition-all flex items-center justify-between gap-3 ${
                    selectedChild?.id === child.id
                      ? 'bg-indigo-600/20 border-indigo-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white font-bold flex items-center justify-center">
                      {child.fullName.charAt(0)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">{child.fullName}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{child.courseName} • كود: {child.code}</p>
                    </div>
                  </div>
                  {selectedChild?.id === child.id && (
                    <Check className="w-5 h-5 text-indigo-400 shrink-0" />
                  )}
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-800">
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

      {/* 5B. FIRST-LOGIN PARENT PASSWORD SETUP MODAL */}
      {mustChangePasswordOpen && selectedChild && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border-2 border-indigo-500/60 rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl dir-rtl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-indigo-400" />
                <span>تعيين كلمة مرور خاصة بولي الأمر</span>
              </h3>
              <button
                type="button"
                onClick={() => setMustChangePasswordOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              تحية طيبة <strong>{parentName}</strong>! اختر كلمة مرور سرية خاصة بولي الأمر (غير رقم الهاتف وغير كود الابن) لحماية بيانات وسدادات أبنائك. عند التغيير يتم إشعار إدارة المركز تلقائياً.
            </p>
            {pwdSecurityError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold">
                {pwdSecurityError}
              </div>
            )}
            <form onSubmit={handleForcedParentPasswordChange} className="space-y-3 text-xs">
              {selectedChild.hasParentPassword && (
                <div>
                  <label className="block text-slate-300 font-bold mb-1">كلمة المرور الحالية أو رمز الأمان *</label>
                  <input
                    type="password"
                    required
                    value={editCurrentParentPassword}
                    onChange={(e) => setEditCurrentParentPassword(e.target.value)}
                    placeholder="أدخل كلمة المرور الحالية..."
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-center"
                  />
                </div>
              )}
              <div>
                <label className="block text-slate-300 font-bold mb-1">كلمة المرور الجديدة (4 أحرف على الأقل) *</label>
                <input
                  type="password"
                  required
                  value={editParentPassword}
                  onChange={(e) => setEditParentPassword(e.target.value)}
                  placeholder="أدخل كلمة مرور سرية جديدة..."
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-center"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1">تأكيد كلمة المرور الجديدة *</label>
                <input
                  type="password"
                  required
                  value={editConfirmParentPassword}
                  onChange={(e) => setEditConfirmParentPassword(e.target.value)}
                  placeholder="أعد كتابة كلمة المرور الجديدة..."
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-center"
                />
              </div>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={isSavingForcedPwd}
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black shadow-md"
                >
                  {isSavingForcedPwd ? 'جاري التشفير والحفظ...' : 'حفظ وتأمين الحساب 🔐'}
                </button>
                <button
                  type="button"
                  onClick={() => setMustChangePasswordOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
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
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl dir-rtl my-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <User className="w-4 h-4 text-indigo-400" />
                <span>إعدادات ملف ولي الأمر وتغيير كلمة المرور</span>
              </h3>
              <button
                onClick={() => setIsProfileSettingsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveParentProfile} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-bold mb-1">اسم ولي الأمر</label>
                <input
                  type="text"
                  required
                  value={editParentName}
                  onChange={(e) => setEditParentName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">الرقم القومي لولي الأمر (14 رقم)</label>
                <input
                  type="text"
                  maxLength={14}
                  value={editParentNationalId}
                  onChange={(e) => setEditParentNationalId(e.target.value)}
                  placeholder="أدخل الرقم القومي..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-center"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">البريد الإلكتروني</label>
                <input
                  type="email"
                  value={editParentEmail}
                  onChange={(e) => setEditParentEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">رقم الهاتف الأساسي</label>
                <input
                  type="text"
                  required
                  value={editParentPhone}
                  onChange={(e) => setEditParentPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-center"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">العنوان السكني</label>
                <input
                  type="text"
                  value={editParentAddress}
                  onChange={(e) => setEditParentAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>

              <div className="p-3 rounded-2xl bg-slate-950 border border-indigo-500/30 space-y-2.5">
                <p className="text-[11px] font-bold text-indigo-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>تغيير كلمة مرور بوابة ولي الأمر (اختياري)</span>
                </p>
                {selectedChild?.hasParentPassword && (
                  <input
                    type="password"
                    value={editCurrentParentPassword}
                    onChange={(e) => setEditCurrentParentPassword(e.target.value)}
                    placeholder="كلمة المرور الحالية..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-center"
                  />
                )}
                <input
                  type="password"
                  value={editParentPassword}
                  onChange={(e) => setEditParentPassword(e.target.value)}
                  placeholder="كلمة المرور الجديدة (اتركها فارغة للإبقاء)..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-center"
                />
                {editParentPassword.trim().length > 0 && (
                  <input
                    type="password"
                    value={editConfirmParentPassword}
                    onChange={(e) => setEditConfirmParentPassword(e.target.value)}
                    placeholder="تأكيد كلمة المرور الجديدة..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-center"
                  />
                )}
                <p className="text-[10px] text-slate-400">عند تغيير كلمة المرور يتم إشعار إدارة المركز وتوثيق التغيير.</p>
              </div>

              {parentProfileSaveMsg && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-bold text-center">
                  {parentProfileSaveMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={isSavingParentProfile}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-md transition-all"
              >
                {isSavingParentProfile ? 'جاري الحفظ...' : 'حفظ البيانات المحدثة ✓'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 7. STUDENT INFO EDIT MODAL */}
      {isEditStudentModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl dir-rtl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-indigo-400" />
                <span>تحديث بيانات الطالب ({selectedChild?.fullName})</span>
              </h3>
              <button
                onClick={() => setIsEditStudentModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudentInfo} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-bold mb-1">الرقم القومي للطالب (14 رقم)</label>
                <input
                  type="text"
                  maxLength={14}
                  value={editStudentNationalId}
                  onChange={(e) => setEditStudentNationalId(e.target.value)}
                  placeholder="أدخل الرقم القومي للطالب..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-center"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">رقم هاتف الطالب المباشر</label>
                <input
                  type="text"
                  value={editStudentPhone}
                  onChange={(e) => setEditStudentPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-center"
                />
              </div>

              {studentUpdateMsg && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-bold text-center">
                  {studentUpdateMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={isUpdatingStudent}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-md transition-all"
              >
                {isUpdatingStudent ? 'جاري الحفظ...' : 'تحديث بيانات الطالب ✓'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 8. NOTIFICATIONS DRAWER */}
      {isNotificationsOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl dir-rtl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                <span>مركز الإشعارات والتنبيهات</span>
              </h3>
              <button
                onClick={() => setIsNotificationsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1 text-xs">
                <p className="font-bold text-amber-600 dark:text-amber-400">🎉 أهلاً بك في بوابة ولي الأمر الرسمية</p>
                <p className="text-slate-600 dark:text-slate-300">يمكنك الآن متابعة نسبة حضور الأبناء، الدرجات، والمصروفات أولاً بأول.</p>
              </div>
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
          name: 'مركز النجاح للتدريب والتكنولوجيا',
          vodafoneCash: paymentAccounts.vodafoneCash
        }}
      />

      {/* FOOTER */}
      <footer className="mt-12 text-center text-xs text-slate-700 dark:text-slate-300 font-bold space-y-1 pb-6">
        <p>جميع الحقوق محفوظة © مركز النجاح للتدريب والاستشارات • بوابة ولي الأمر والمتابعة الذكية</p>
      </footer>
      </div>

      {/* Mobile Bottom Navigation Bar for Parents */}
      {children.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 border-t border-slate-200/90 dark:border-slate-800 backdrop-blur-xl flex justify-around py-2 px-1 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] dark:shadow-2xl md:hidden safe-bottom select-none">
          <button
            onClick={() => setActiveTab('overview')}
            className={`flex flex-col items-center gap-1 flex-1 py-1 transition-all ${activeTab === 'overview' ? 'text-indigo-600 dark:text-indigo-400 font-bold scale-105' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
          >
            <TrendingUp className="w-4 h-4" />
            <span className="text-[9px] font-bold">الملف والمتابعة</span>
          </button>
          <button
            onClick={() => setActiveTab('recap')}
            className={`flex flex-col items-center gap-1 flex-1 py-1 transition-all ${activeTab === 'recap' ? 'text-amber-500 dark:text-amber-400 font-bold scale-105' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
          >
            <BookOpen className="w-4 h-4" />
            <span className="text-[9px] font-bold">الواجب والملخص</span>
          </button>
          <button
            onClick={() => setActiveTab('courses')}
            className={`flex flex-col items-center gap-1 flex-1 py-1 transition-all ${activeTab === 'courses' ? 'text-indigo-600 dark:text-indigo-400 font-bold scale-105' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
          >
            <BookOpen className="w-4 h-4" />
            <span className="text-[9px] font-bold">الجدول والدورات</span>
          </button>
          <button
            onClick={() => setActiveTab('finance')}
            className={`flex flex-col items-center gap-1 flex-1 py-1 transition-all ${activeTab === 'finance' ? 'text-indigo-600 dark:text-indigo-400 font-bold scale-105' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
          >
            <DollarSign className="w-4 h-4" />
            <span className="text-[9px] font-bold">المصروفات والسندات</span>
          </button>
          <button
            onClick={() => setActiveTab('messages')}
            className={`flex flex-col items-center gap-1 flex-1 py-1 transition-all ${activeTab === 'messages' ? 'text-indigo-600 dark:text-indigo-400 font-bold scale-105' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
          >
            <MessageSquare className="w-4 h-4" />
            <span className="text-[9px] font-bold">المحادثات ({parentMessages.length})</span>
          </button>
        </div>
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

    </div>
  );
};
