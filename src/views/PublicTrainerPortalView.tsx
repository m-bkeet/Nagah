import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { api } from '../services/api';
import { captureElementToCanvas } from '../utils/captureUtils';
import {
  GraduationCap,
  Users,
  CheckCircle,
  Award,
  BookOpen,
  Calendar,
  DollarSign,
  Share2,
  Download,
  Smartphone,
  Check,
  X,
  MessageSquare,
  RefreshCw,
  LogOut,
  Sparkles,
  ArrowRight,
  Phone,
  AlertCircle,
  UserCheck,
  Send,
  Copy,
  FileQuestion,
  Save,
  Presentation,
  Radio,
  Lock,
  Unlock,
  Zap,
  Bell,
  CheckCheck,
  Camera,
  Globe,
  Link2,
  Plus,
  ExternalLink,
  FolderOpen,
  HardDrive,
  Home
} from 'lucide-react';
import {
  pickLaptopDirectory,
  getLaptopStorageStatus,
  saveFullBackupToLaptop
} from '../services/laptopLocalStorage';
import { PublicExcellenceWall } from '../components/PublicExcellenceWall';
import { PortalCollapsibleSidebar } from '../components/portal/PortalCollapsibleSidebar';
import { CaptureWinnersModal } from '../components/wall/CaptureWinnersModal';
import { Trainer, Group, Course, Trainee, AttendanceRecord, HomeworkSubmission, Payment, SystemNotification } from '../types';
import { NextLectureCard } from '../components/trainer/NextLectureCard';
import { AIPresentationGenerator } from '../components/trainer/AIPresentationGenerator';
import { LiveLectureStudio } from '../components/trainer/LiveLectureStudio';
import { ThemeQuickSwitcher } from '../components/ThemeQuickSwitcher';
import { AdvancedExamMaker } from '../components/trainer/AdvancedExamMaker';
import { TrainerGroupsManager } from '../components/trainer/TrainerGroupsManager';
import { TrainerAddGroupModal } from '../components/trainer/TrainerAddGroupModal';
import { TrainerStudentProfileModal, formatEgyptWhatsAppNumber } from '../components/trainer/TrainerStudentProfileModal';
import { LectureRecapManager } from '../components/homeworks/LectureRecapManager';
import { LocalQrCode } from '../components/LocalQrCode';
import { isTrainerSessionActive, setTrainerLabSessionState } from '../utils/labSecurity';
import { CelebrationBalloonsOverlay } from '../components/CelebrationBalloonsOverlay';
import { InteractiveSessionsView } from './InteractiveSessionsView';
import { TrainerAddStudentModal } from '../components/trainer/TrainerAddStudentModal';
import { TrainerPasscodeModal } from '../components/TrainerPasscodeModal';
import { LogoUpdateProgressRing } from '../components/LogoUpdateProgressRing';
import { OfficialReceiptModal } from '../components/OfficialReceiptModal';
import { TrainerCollectionCenter, TrainerCollectSubscriptionModal } from '../components/trainer/TrainerCollectionCenter';
import { PlatformGuideModal } from '../components/PlatformGuideModal';
import { RevisionBookletStudioModal } from '../components/curriculum/RevisionBookletStudioModal';
import { NagahCupLeaderboardPanel } from '../components/kahoot/NagahCupLeaderboardPanel';
import { SmartGroupDispatchModal } from '../components/homeworks/SmartGroupDispatchModal';
import { NightBeforeExamPlanner } from '../components/schedule/NightBeforeExamPlanner';
import { SubstituteTrainerModal } from '../components/SubstituteTrainerModal';
import { LabAgentInstallerModal } from '../components/lab/LabAgentInstallerModal';
import { AppDownloadPopupModal } from '../components/AppDownloadPopupModal';
import { MobileShortcutPromptModal } from '../components/MobileShortcutPromptModal';
import { UserPlus, Trophy } from 'lucide-react';
import { buildStructuredGroupOptgroups } from '../utils/groupHierarchy';
import { connectLabWebSocket } from '../utils/labRealtimeClient';

interface PublicTrainerPortalViewProps {
  onBack?: () => void;
  standalone?: boolean;
}

export const PublicTrainerPortalView: React.FC<PublicTrainerPortalViewProps> = ({ onBack, standalone = false }) => {
  const [trainer, setTrainer] = useState<Trainer | null>(() => {
    try {
      if (typeof window === 'undefined') return null;
      const hasTok = Boolean(
        sessionStorage.getItem('nagah_trainer_portal_token') ||
        localStorage.getItem('nagah_trainer_portal_token')
      );
      if (!hasTok) return null;
      const cached = localStorage.getItem('nagah_trainer_profile_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.id) return parsed;
      }
    } catch {}
    return null;
  });
  const [phoneOrCodeInput, setPhoneOrCodeInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Portal Data State
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [groups, setGroups] = useState<Group[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [trainees, setTrainees] = useState<Trainee[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [homeworkSubmissions, setHomeworkSubmissions] = useState<HomeworkSubmission[]>([]);
  const [collectedPayments, setCollectedPayments] = useState<Payment[]>([]);
  const [allBranchPayments, setAllBranchPayments] = useState<Payment[]>([]);
  const [portalTrainers, setPortalTrainers] = useState<any[]>([]);
  const [portalBranches, setPortalBranches] = useState<any[]>([]);
  const [allCoursesCatalog, setAllCoursesCatalog] = useState<any[]>([]);
  const [allPrograms, setAllPrograms] = useState<any[]>([]);
  const [portalSettings, setPortalSettings] = useState<any>({});
  const [settlements, setSettlements] = useState<any[]>([]);
  const [portalMessages, setPortalMessages] = useState<any[]>([]);
  const [substituteGroupMeta, setSubstituteGroupMeta] = useState<Record<string, any>>({});
  const [allTrainersCatalog, setAllTrainersCatalog] = useState<any[]>([]);
  const [isSubstituteModalOpen, setIsSubstituteModalOpen] = useState(false);

  // Unified Nagah TR RBAC: server-verified capability check (trainer | collector | dual)
  const rawPortalRole = String((trainer as any)?.portalRole || '').toLowerCase();
  const upperTrainerCode = String(trainer?.code || '').toUpperCase();
  const isCodeAcc = upperTrainerCode.startsWith('ACC') || upperTrainerCode.startsWith('TMPAC-') || upperTrainerCode.startsWith('NMHS');
  const canActAsTrainer = rawPortalRole === 'dual' || rawPortalRole === 'trainer' || (!rawPortalRole && !isCodeAcc);
  const canActAsAccountant = rawPortalRole === 'dual' || rawPortalRole === 'collector' || isCodeAcc;
  const isDualRole = Boolean(trainer && canActAsTrainer && canActAsAccountant);

  const [activeTrMode, setActiveTrMode] = useState<'trainer' | 'accountant'>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      const qMode = (p.get('trMode') || p.get('mode') || '').toLowerCase();
      if (qMode === 'accountant' || qMode === 'collector') return 'accountant';
    }
    return 'trainer';
  });

  // Effective view mode derived strictly from server-verified role + allowed dual switcher
  const isCollector = Boolean(
    trainer && (!canActAsTrainer || (isDualRole && activeTrMode === 'accountant'))
  );
  const [activeTrainerChatTraineeId, setActiveTrainerChatTraineeId] = useState<string | null>(null);
  const [trainerReplyInput, setTrainerReplyInput] = useState<string>('');
  const [isSendingTrainerReply, setIsSendingTrainerReply] = useState<boolean>(false);
  const [adminMsgInput, setAdminMsgInput] = useState<string>('');
  const [isSendingAdminMsg, setIsSendingAdminMsg] = useState<boolean>(false);
  const [financesSubTab, setFinancesSubTab] = useState<'collections' | 'dues'>('collections');
  const [collectModalOpen, setCollectModalOpen] = useState<boolean>(false);
  const [collectModalTrainee, setCollectModalTrainee] = useState<Trainee | null>(null);
  const [activeReceiptPayment, setActiveReceiptPayment] = useState<Payment | null>(null);
  const [trainerNotifications, setTrainerNotifications] = useState<SystemNotification[]>([]);
  const [showTrainerNotifs, setShowTrainerNotifs] = useState<boolean>(false);
  const [showTrainerWinnersModal, setShowTrainerWinnersModal] = useState<boolean>(false);
  const lastSeenNotifIdRef = useRef<string | null>(null);
  const notifDropdownRef = useRef<HTMLDivElement>(null);

  // Active Tab & Navigation Ref
  const [activeTab, setActiveTab] = useState<
    | 'interactive_sessions'
    | 'nagah_book'
    | 'groups'
    | 'attendance'
    | 'homework'
    | 'ai_exam_maker'
    | 'ai_presentation'
    | 'live_lecture'
    | 'schedule'
    | 'ai_messaging'
    | 'finances'
    | 'credentials'
  >('interactive_sessions');
  const [isPasscodeUnlocked, setIsPasscodeUnlocked] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined') return false;
      return (
        sessionStorage.getItem('nagah_trainer_passcode_unlocked') === 'true' ||
        localStorage.getItem('nagah_trainer_passcode_unlocked') === 'true' ||
        Boolean(sessionStorage.getItem('nagah_trainer_portal_token') || localStorage.getItem('nagah_trainer_portal_token'))
      );
    } catch {
      return false;
    }
  });
  const [isPasscodeModalOpen, setIsPasscodeModalOpen] = useState<boolean>(false);
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);
  const [isPortalLinksModalOpen, setIsPortalLinksModalOpen] = useState<boolean>(false);
  const [showTrainerBalance, setShowTrainerBalance] = useState<boolean>(false);
  const [isAddGroupModalOpen, setIsAddGroupModalOpen] = useState<boolean>(false);
  const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState<boolean>(false);
  const [addStudentDefaultGroupId, setAddStudentDefaultGroupId] = useState<string | undefined>(undefined);
  const [homeworkSubTab, setHomeworkSubTab] = useState<'recaps' | 'submissions' | 'nagah_cup'>('recaps');
  const [isBookletStudioOpen, setIsBookletStudioOpen] = useState<boolean>(false);
  const [isTrainerDispatchOpen, setIsTrainerDispatchOpen] = useState<boolean>(false);
  const [sessionInitialTab, setSessionInitialTabState] = useState<'roster' | 'studio' | 'activities' | 'recap' | 'calendar' | 'exams'>(() => {
    try {
      const saved = sessionStorage.getItem('nagah_trainer_session_tab_v1');
      if (saved === 'roster' || saved === 'studio' || saved === 'activities' || saved === 'recap' || saved === 'calendar' || saved === 'exams') {
        return saved;
      }
    } catch {}
    return 'roster';
  });
  const setSessionInitialTab = useCallback((tab: 'roster' | 'studio' | 'activities' | 'recap' | 'calendar' | 'exams') => {
    setSessionInitialTabState(tab);
    try {
      sessionStorage.setItem('nagah_trainer_session_tab_v1', tab);
    } catch {}
  }, []);
  const [nagahHootSignal, setNagahHootSignal] = useState<number>(0);
  const [isLabInstallerModalOpen, setIsLabInstallerModalOpen] = useState<boolean>(false);
  const [isTrDownloadModalOpen, setIsTrDownloadModalOpen] = useState<boolean>(false);
  const [showMobileShortcutModal, setShowMobileShortcutModal] = useState<boolean>(false);
  const hiddenLogoTapsRef = useRef<number[]>([]);

  const isAuthorizedAdminForInstaller = useMemo(() => {
    try {
      const adminToken = sessionStorage.getItem('success_v7_token') || localStorage.getItem('success_v7_token');
      const rawUser = sessionStorage.getItem('success_v7_user') || localStorage.getItem('success_v7_user');
      if (adminToken && rawUser) {
        const parsed = JSON.parse(rawUser);
        if (['super_admin', 'admin', 'branch_manager'].includes(String(parsed?.role || '').toLowerCase())) {
          return true;
        }
      }
      if (trainer && ['super_admin', 'admin', 'branch_manager'].includes(String((trainer as any)?.role || '').toLowerCase())) {
        return true;
      }
    } catch {}
    return false;
  }, [trainer, isLabInstallerModalOpen]);

  const handleHiddenAdminLogoTap = () => {
    const configured = Number(portalSettings?.trainerDownloadTapCount || 3);
    const threshold = Math.max(3, Math.min(10, Number.isFinite(configured) && configured > 0 ? configured : 3));
    const now = Date.now();
    const recent = [...hiddenLogoTapsRef.current.filter((t) => now - t <= 3500), now];
    hiddenLogoTapsRef.current = recent;
    if (recent.length >= threshold) {
      hiddenLogoTapsRef.current = [];
      const isMobile =
        typeof window !== 'undefined' &&
        (/android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent || '') || window.innerWidth < 768);
      if (isMobile) {
        setShowMobileShortcutModal(true);
      } else {
        setIsTrDownloadModalOpen(true);
      }
    }
  };

  // Credentials & Mandatory Password Setup State
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newNationalId, setNewNationalId] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [isUpdatingCredentials, setIsUpdatingCredentials] = useState(false);

  // Forced first-login change-password modal & Student academic profile modal
  const [mustChangePasswordOpen, setMustChangePasswordOpen] = useState(false);
  const [forceCurrentPassword, setForceCurrentPassword] = useState('');
  const [forceNewPassword, setForceNewPassword] = useState('');
  const [forceConfirmPassword, setForceConfirmPassword] = useState('');
  const [forcePasswordError, setForcePasswordError] = useState<string | null>(null);
  const [isSavingForcedPassword, setIsSavingForcedPassword] = useState(false);
  const [profileModalTrainee, setProfileModalTrainee] = useState<Trainee | null>(null);

  const [isLabActive, setIsLabActive] = useState<boolean>(() => isTrainerSessionActive(trainer?.branchId || 'b1'));
  const [trainerFolderName, setTrainerFolderName] = useState<string | null>(null);
  const [isBackingUpLocal, setIsBackingUpLocal] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    getLaptopStorageStatus()
      .then((status) => {
        if (active && status?.folderName) setTrainerFolderName(status.folderName);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const buildTrainerOfflineSnapshot = () => ({
    exportedAt: new Date().toISOString(),
    source: 'trainer_portal_offline_snapshot',
    trainer: trainer ? {
      id: trainer.id,
      code: trainer.code,
      name: trainer.name,
      branchId: trainer.branchId,
      specialty: trainer.specialty,
      phone: trainer.phone
    } : null,
    groups,
    courses,
    trainees,
    attendance,
    homeworkSubmissions,
    collectedPayments
  });

  const handleTrainerPickLocalFolder = async () => {
    setIsBackingUpLocal(true);
    try {
      const picked = await pickLaptopDirectory();
      if (picked.success && picked.folderName) {
        setTrainerFolderName(picked.folderName);
        const snap = buildTrainerOfflineSnapshot();
        const saved = await saveFullBackupToLaptop(snap, false);
        if (saved.savedToFolder) {
          showToast(`تم ربط مجلد الحفظ المحلي (${picked.folderName}) وحفظ نسخة كاملة لبياناتك بنجاح!`, 'success');
        } else {
          showToast(`تم ربط المجلد (${picked.folderName}) وحفظ البيانات محلياً في المتصفح.`, 'success');
        }
      } else if (picked.error && !/cancel|abort|إلغاء/i.test(picked.error)) {
        showToast(picked.error, 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'تعذر فتح اختيار المجلد المحلي', 'error');
    } finally {
      setIsBackingUpLocal(false);
    }
  };

  const handleTrainerQuickLocalSave = async () => {
    setIsBackingUpLocal(true);
    try {
      const snap = buildTrainerOfflineSnapshot();
      const saved = await saveFullBackupToLaptop(snap, true);
      if (saved.savedToFolder) {
        if (saved.folderName) setTrainerFolderName(saved.folderName);
        showToast(`تم حفظ نسخة احتياطية كاملة داخل مجلد (${saved.folderName || trainerFolderName || 'NAGAH'}) بدون إنترنت!`, 'success');
      } else {
        showToast('تم حفظ البيانات محلياً على الجهاز (IndexedDB/OPFS). اختر مجلداً لحفظ نسخة JSON مباشرة.', 'info');
      }
    } catch (err: any) {
      showToast(err?.message || 'تعذر الحفظ المحلي', 'error');
    } finally {
      setIsBackingUpLocal(false);
    }
  };

  useEffect(() => {
    if (trainer) {
      setNewPhone(trainer.phone || '');
      setNewEmail(trainer.email || '');
      setNewNationalId(trainer.nationalId || '');
      setNewPassword('');
      setNewName(trainer.name || '');
      if (trainer.mustChangePassword) {
        setMustChangePasswordOpen(true);
      } else {
        setMustChangePasswordOpen(false);
      }
      if ((trainer.portalRole as string) === 'collector' || (!canActAsTrainer && isCodeAcc)) {
        setActiveTrMode('accountant');
        setActiveTab(prev => (['finances', 'groups', 'credentials'].includes(prev) ? prev : 'finances'));
        setFinancesSubTab('collections');
      } else if (trainer.portalRole === 'trainer') {
        setActiveTrMode('trainer');
      }
      // Check initial lab status and auto-activate if trainer is logged in
      const currentActive = isTrainerSessionActive(trainer.branchId || 'b1');
      setIsLabActive(currentActive);
    }
  }, [trainer, canActAsTrainer, isCodeAcc]);

  const handleToggleLabSession = async () => {
    if (!trainer) return;
    const nextState = !isLabActive;
    setTrainerLabSessionState(trainer.branchId || 'b1', trainer.name, nextState, 'المعمل الرئيسي');
    setIsLabActive(nextState);
    api.setLabStatus({ isOpen: nextState, branchId: trainer.branchId || 'b1', trainerName: trainer.name, roomName: 'المعمل الرئيسي' }).catch(() => {});

    try {
      await api.sendBulkDeviceCommand({
        branchId: trainer.branchId || 'b1',
        commandType: nextState ? 'unlock' : 'lock',
        issuedByUserId: trainer.id || trainer.code,
        payload: nextState ? 'تم فتح المعمل بواسطة المدرب' : 'تم قفل المعمل وإغلاق الشاشات بقرار المحاضر'
      });
    } catch (e) {
      console.warn('Bulk device command notice:', e);
    }

    if (nextState) {
      showToast('🟢 تم فتح المعمل وتفعيل القاعة وتواجد المدرب بالفرع بنجاح! يمكن للطلاب الدخول وتسجيل الحضور الآن.', 'success');
    } else {
      showToast('🔴 تم إغلاق المعمل وقفل الأجهزة وحظر الدخول الخارجي.', 'info');
    }
  };

  const handleAwardStudentPoints = async (st: Trainee, pointsDelta: number, reason: string) => {
    const targetId = st.id || st.code;
    try {
      await api.addPoints({
        traineeId: targetId,
        traineeIds: [targetId],
        points: pointsDelta,
        reason,
        addedByUserId: trainer?.id,
        addedByUserName: trainer?.name
      });
      setTrainees(prev => prev.map(t => (t.id === st.id || t.code === st.code) ? {
        ...t,
        totalPoints: Math.max(0, (t.totalPoints || t.points || 0) + pointsDelta),
        points: Math.max(0, (t.points || 0) + pointsDelta)
      } : t));
      const text = pointsDelta > 0 ? `تم منح +${pointsDelta}` : `تم خصم ${Math.abs(pointsDelta)}`;
      showToast(`${text} نقاط للطالب ${st.fullName} ${pointsDelta > 0 ? '⭐' : '⚠️'}`, pointsDelta > 0 ? 'success' : 'info');
    } catch (e) {
      showToast('تعذر معالجة النقاط', 'error');
    }
  };

  const getTrainerAuthHeaders = (withJson = true): Record<string, string> => {
    const token =
      typeof window !== 'undefined'
        ? sessionStorage.getItem('nagah_trainer_portal_token') ||
          localStorage.getItem('nagah_trainer_portal_token') ||
          sessionStorage.getItem('success_v7_token') ||
          localStorage.getItem('success_v7_token')
        : null;
    return {
      ...(withJson ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
  };

  const handleUpdateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trainer) return;
    setIsUpdatingCredentials(true);
    try {
      const res = await fetch('/api/trainer-portal/update-credentials', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify({
          trainerId: trainer.id,
          name: newName,
          phone: newPhone,
          email: newEmail,
          nationalId: newNationalId,
          portalPassword: newPassword
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTrainer(data.trainer);
        setNewPassword('');
        showToast('تم تحديث بيانات الدخول وكلمة السر بنجاح 🔐', 'success');
      } else {
        showToast(data.error || 'فشل التحديث', 'error');
      }
    } catch (err) {
      showToast('خطأ في الاتصال بالخادم', 'error');
    } finally {
      setIsUpdatingCredentials(false);
    }
  };

  const handleForcedPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trainer) return;
    setForcePasswordError(null);
    const pwd = forceNewPassword.trim();
    if (pwd.length < 4) {
      setForcePasswordError('يجب أن تتكون كلمة المرور الجديدة من 4 أحرف أو أرقام على الأقل.');
      return;
    }
    if (pwd !== forceConfirmPassword.trim()) {
      setForcePasswordError('كلمة المرور وتأكيدها غير متطابقين.');
      return;
    }

    setIsSavingForcedPassword(true);
    try {
      const res = await fetch('/api/trainer-portal/change-password', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify({
          trainerId: trainer.id,
          currentPassword: forceCurrentPassword || trainer.phone || '',
          newPassword: pwd
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTrainer(prev => (prev ? { ...prev, ...(data.trainer || {}), hasPassword: true, mustChangePassword: false } : prev));
        setMustChangePasswordOpen(false);
        setForceCurrentPassword('');
        setForceNewPassword('');
        setForceConfirmPassword('');
        showToast('تم تعيين كلمة المرور الجديدة وتأمين حسابك بنجاح 🔐', 'success');
      } else {
        setForcePasswordError(data.error || 'تعذر حفظ كلمة المرور الجديدة');
      }
    } catch (err) {
      setForcePasswordError('خطأ في الاتصال بالخادم');
    } finally {
      setIsSavingForcedPassword(false);
    }
  };

  const handleQuickStudentWhatsAppReport = (st: Trainee) => {
    const studentAtt = attendance.filter(
      a => a.traineeId === st.id || (a as any).studentId === st.id || a.traineeCode === st.code
    );
    const presentCount = studentAtt.filter(a => a.status === 'present' || a.status === 'late').length;
    const absentCount = studentAtt.filter(a => a.status === 'absent').length;
    const rate = studentAtt.length > 0 ? Math.round((presentCount / studentAtt.length) * 100) : 100;
    const studentHwCount = homeworkSubmissions.filter(
      h => h.traineeId === st.id || h.studentId === st.id || h.traineeCode === st.code
    ).length;

    const msg = [
      `📊 *تقرير متابعة المتدرب - مركز النجاح*`,
      `👤 الطالب: *${st.fullName}* (${st.code || '-'})`,
      `👨‍🏫 المدرب: ${trainer?.name || 'المدرب'}`,
      `✅ نسبة الحضور: *${rate}%* (حضور ${presentCount} / غياب ${absentCount})`,
      `📘 الواجبات المسلمة: *${studentHwCount}*`,
      `⭐ النقاط الحالية: *${st.totalPoints || 0} نقطة*`
    ].join('\n');

    const openExternalSafe = (targetUrl: string) => {
      const a = document.createElement('a');
      a.href = targetUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };

    const waNumber = formatEgyptWhatsAppNumber(st.parentPhone || st.phone);
    const url = waNumber
      ? `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    openExternalSafe(url);
    showToast(`تم تجهيز تقرير ${st.fullName} للواتساب 📲`, 'success');
  };

  // AI Smart Auto-Reply State
  const [replyStudentId, setReplyStudentId] = useState('');
  const [replyTopicType, setReplyTopicType] = useState('homework_reminder');
  const [replyCustomNotes, setReplyCustomNotes] = useState('');
  const [replyResult, setReplyResult] = useState('');
  const [isGeneratingReply, setIsGeneratingReply] = useState(false);

  // Attendance recording state
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [attendanceDate, setAttendanceDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [attendanceMap, setAttendanceMap] = useState<Record<string, { status: 'present' | 'absent' | 'late' | 'excused'; notes: string }>>({});
  const [isSavingAttendance, setIsSavingAttendance] = useState(false);

  // Homework Review Modal State
  const [reviewModalSubmission, setReviewModalSubmission] = useState<HomeworkSubmission | null>(null);
  const [reviewGrade, setReviewGrade] = useState<number>(100);
  const [reviewFeedback, setReviewFeedback] = useState<string>('');
  const [reviewPoints, setReviewPoints] = useState<number>(20);
  const [reviewStars, setReviewStars] = useState<number>(5);
  const [isSavingReview, setIsSavingReview] = useState(false);

  // Toast / Notification
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = useCallback((msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const trainerPhotoInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingTrainerPhoto, setIsUploadingTrainerPhoto] = useState(false);

  const handleTrainerPhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !trainer) return;
    if (!file.type.startsWith('image/')) {
      showToast('يرجى اختيار ملف صورة فقط', 'error');
      return;
    }
    setIsUploadingTrainerPhoto(true);
    try {
      const compressed = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('تعذر قراءة الصورة'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('ملف الصورة غير صالح'));
          img.onload = () => {
            const maxDim = 512;
            let { width, height } = img;
            if (width > maxDim || height > maxDim) {
              const ratio = Math.min(maxDim / width, maxDim / height);
              width = Math.max(1, Math.round(width * ratio));
              height = Math.max(1, Math.round(height * ratio));
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) return reject(new Error('تعذر تجهيز الصورة'));
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.82));
          };
          img.src = String(reader.result || '');
        };
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/trainer-portal/upload-photo', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify({ trainerId: trainer.id, photoUrl: compressed })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const nextUrl = data.photoUrl || compressed;
        setTrainer(prev => prev ? { ...prev, photoUrl: nextUrl } : prev);
        showToast('تم تحديث صورتك الشخصية ومزامنتها فوراً', 'success');
      } else {
        showToast(data.error || 'تعذر حفظ الصورة', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'تعذر رفع الصورة', 'error');
    } finally {
      setIsUploadingTrainerPhoto(false);
    }
  };

  const fetchTrainerNotifications = useCallback(async (overrideToken?: string, fresh = false) => {
    try {
      const headers = overrideToken
        ? { Authorization: `Bearer ${overrideToken}` }
        : getTrainerAuthHeaders(false);
      if (!headers.Authorization) return;
      const res = await fetch(fresh ? '/api/notifications?fresh=1' : '/api/notifications', { headers });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.notifications)) {
        const incoming: SystemNotification[] = data.notifications;
        setTrainerNotifications(incoming);
        if (incoming.length > 0) {
          const newest = incoming[0];
          if (lastSeenNotifIdRef.current !== null && newest.id !== lastSeenNotifIdRef.current && !newest.read) {
            showToast(`🔔 ${newest.title}: ${newest.message}`, 'info');
          }
          lastSeenNotifIdRef.current = newest.id;
        }
      }
    } catch {
      // Silent retry next cycle
    }
  }, [showToast]);

  const handleMarkTrainerNotifRead = async (notifId: string) => {
    setTrainerNotifications(prev => prev.map(n => (n.id === notifId ? { ...n, read: true } : n)));
    try {
      await fetch(`/api/notifications/${encodeURIComponent(notifId)}/read`, {
        method: 'PUT',
        headers: getTrainerAuthHeaders(false)
      });
    } catch {}
  };

  const handleMarkAllTrainerNotifsRead = async () => {
    setTrainerNotifications(prev => prev.map(n => ({ ...n, read: true })));
    try {
      await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: getTrainerAuthHeaders(false)
      });
    } catch {}
  };

  const loadTrainerData = useCallback(async (trainerId: string, overrideToken?: string) => {
    setIsLoadingData(true);
    try {
      const headers = overrideToken
        ? { Authorization: `Bearer ${overrideToken}` }
        : getTrainerAuthHeaders(false);
      const res = await fetch(`/api/trainer-portal/data/${trainerId}`, { headers });
      const data = await res.json();
      if (res.ok && data.success && data.trainer) {
        setTrainer(data.trainer);
        setGroups(data.groups || []);
        setCourses(data.courses || []);
        setTrainees(data.trainees || []);
        setAttendance(data.attendance || []);
        setHomeworkSubmissions(data.homeworkSubmissions || []);
        setCollectedPayments(data.collectedPayments || []);
        setAllBranchPayments(data.allBranchPayments || []);
        setPortalTrainers(data.trainers || []);
        setPortalBranches(data.branches || []);
        setAllCoursesCatalog(data.allCoursesCatalog || data.courses || []);
        setAllPrograms(data.allPrograms || []);
        if (data.settings) setPortalSettings(data.settings);
        setSettlements(data.settlements || []);
        setPortalMessages(data.portalMessages || []);
        setSubstituteGroupMeta(data.substituteGroupMeta || {});
        setAllTrainersCatalog(data.allTrainersCatalog || data.trainers || []);
        fetchTrainerNotifications(overrideToken);

        const upperDataCode = String(data.trainer.code || '').toUpperCase();
        if (data.trainer.portalRole === 'collector' || upperDataCode.startsWith('ACC') || upperDataCode.startsWith('TMPAC-') || upperDataCode.startsWith('NMHS')) {
          setActiveTrMode('accountant');
          setActiveTab(prev => (['finances', 'groups', 'credentials'].includes(prev) ? prev : 'finances'));
          setFinancesSubTab('collections');
        } else if (data.trainer.portalRole === 'trainer') {
          setActiveTrMode('trainer');
        }

        localStorage.setItem('nagah_active_trainer_id', data.trainer.id);
        localStorage.setItem('nagah_trainer_passcode_unlocked', 'true');
        sessionStorage.setItem('nagah_trainer_passcode_unlocked', 'true');
        localStorage.setItem('nagah_last_portal', 'trainer');
        try {
          localStorage.setItem('nagah_trainer_profile_cache', JSON.stringify(data.trainer));
        } catch {}
        setIsPasscodeUnlocked(true);

        if (data.groups && data.groups.length > 0) {
          setSelectedGroupId((prev) => prev || data.groups[0].id);
        }
      } else {
        localStorage.removeItem('nagah_active_trainer_id');
        localStorage.removeItem('nagah_trainer_profile_cache');
        if (res.status === 401 || res.status === 403) {
          localStorage.removeItem('nagah_trainer_portal_token');
          sessionStorage.removeItem('nagah_trainer_portal_token');
          if (localStorage.getItem('nagah_last_portal') === 'trainer') {
            localStorage.removeItem('nagah_last_portal');
          }
          setTrainer(null);
        }
        setLoginError(data.error || 'تعذر تحميل بيانات المدرب، يرجى تسجيل الدخول');
      }
    } catch (err: any) {
      setLoginError('تعذر الاتصال بالخادم، تأكد من اتصال الإنترنت');
    } finally {
      setIsLoadingData(false);
    }
  }, [fetchTrainerNotifications]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const trainerIdFromUrl = params.get('trainerId');
    if (trainerIdFromUrl) {
      loadTrainerData(trainerIdFromUrl);
    } else {
      const savedTrainerId = localStorage.getItem('nagah_active_trainer_id');
      if (savedTrainerId) {
        loadTrainerData(savedTrainerId);
      }
    }
  }, [loadTrainerData]);

  const handleRefreshCurrentTrainer = useCallback(() => {
    if (trainer?.id) {
      loadTrainerData(trainer.id);
    }
  }, [trainer?.id, loadTrainerData]);

  const handleOpenAddStudentModal = useCallback(
    (defaultGrpId?: string) => {
      setAddStudentDefaultGroupId(defaultGrpId || groups[0]?.id);
      setIsAddStudentModalOpen(true);
    },
    [groups]
  );

  const memoizedTrainerScope = useMemo(
    () =>
      trainer
        ? {
            trainer,
            groups,
            courses,
            trainees,
            onRefreshData: handleRefreshCurrentTrainer,
            onOpenAddStudent: handleOpenAddStudentModal
          }
        : undefined,
    [trainer, groups, courses, trainees, handleRefreshCurrentTrainer, handleOpenAddStudentModal]
  );

  // Zero-quota event-driven sync: NO background setInterval!
  // Fetches once on open, on tab return ONLY after >= 5 minutes cooldown, or via BroadcastChannel / manual refresh.
  const lastTrainerSyncTimeRef = useRef<number>(0);

  useEffect(() => {
    if (!trainer?.id) return;
    const fetchPortalData = async (force = false) => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const now = Date.now();
      if (!force && lastTrainerSyncTimeRef.current > 0 && now - lastTrainerSyncTimeRef.current < 300000) {
        return;
      }
      lastTrainerSyncTimeRef.current = now;
      fetchTrainerNotifications();
      try {
        const res = await fetch(`/api/trainer-portal/data/${trainer.id}`, {
          headers: getTrainerAuthHeaders(false)
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            if (Array.isArray(data.portalMessages)) setPortalMessages(data.portalMessages);
            if (Array.isArray(data.homeworkSubmissions)) setHomeworkSubmissions(data.homeworkSubmissions);
          }
        }
      } catch (e) {}
    };

    const handleVisibleNotifs = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const now = Date.now();
      if (lastTrainerSyncTimeRef.current > 0 && now - lastTrainerSyncTimeRef.current < 300000) return;
      lastTrainerSyncTimeRef.current = now;
      fetchTrainerNotifications();
    };

    const handleClickOutsideNotif = (ev: MouseEvent) => {
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(ev.target as Node)) {
        setShowTrainerNotifs(false);
      }
    };

    const handleFocus = () => fetchPortalData(false);
    const handlePhotoOrTraineeSync = (e: any) => {
      const detail = e?.detail || e;
      if (!detail) return;
      if (detail.type === 'photo_updated' || detail.photoUrl) {
        const targetId = detail.traineeId;
        const targetCode = detail.code;
        const photoUrl = detail.photoUrl;
        if (photoUrl) {
          setTrainees(prev =>
            prev.map(t =>
              t.id === targetId || (targetCode && t.code === targetCode)
                ? { ...t, photoUrl }
                : t
            )
          );
        }
      } else if (detail.traineeId && detail.updates) {
        setTrainees(prev =>
          prev.map(t =>
            t.id === detail.traineeId || t.code === detail.traineeId
              ? { ...t, ...detail.updates }
              : t
          )
        );
      }
    };

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('nagah_sync');
        bc.onmessage = (msg) => {
          if (msg?.data?.type === 'photo_updated' || msg?.data?.type === 'trainee_updated') {
            handlePhotoOrTraineeSync(msg.data);
          } else if (msg?.data?.type === 'notifications_updated' || msg?.data?.type === 'homework_submitted' || msg?.data?.type === 'exam_submitted') {
            fetchTrainerNotifications(undefined, true);
          }
        };
      }
    } catch {}

    let trainerToken = '';
    try {
      trainerToken =
        sessionStorage.getItem('nagah_trainer_portal_token') ||
        localStorage.getItem('nagah_trainer_portal_token') ||
        '';
    } catch {}

    const labWs = connectLabWebSocket({
      role: 'trainer',
      token: trainerToken || undefined,
      branchId: (trainer as any)?.branchId || undefined,
      onEvent: (event, data) => {
        if (event === 'lab:perfect_score') {
          const sName = data?.studentName || data?.traineeName || 'متدرب';
          const eTitle = data?.examTitle ? ` «${data.examTitle}»` : '';
          showToast(`🏆 درجة نهائية (100%): ${sName} قفّل اختبار${eTitle}! يمكنك إصدار شهادة تفوق الآن.`, 'success');
          fetchTrainerNotifications(undefined, true);
        } else if (event === 'notifications_updated' || event === 'exam_submitted') {
          fetchTrainerNotifications(undefined, true);
        }
      }
    });

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibleNotifs);
    document.addEventListener('mousedown', handleClickOutsideNotif);
    window.addEventListener('nagah_photo_updated', handlePhotoOrTraineeSync);
    window.addEventListener('nagah_trainee_mutated', handlePhotoOrTraineeSync);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibleNotifs);
      document.removeEventListener('mousedown', handleClickOutsideNotif);
      window.removeEventListener('nagah_photo_updated', handlePhotoOrTraineeSync);
      window.removeEventListener('nagah_trainee_mutated', handlePhotoOrTraineeSync);
      if (bc) {
        try { bc.close(); } catch {}
      }
      try { labWs.close(); } catch {}
    };
  }, [trainer?.id, fetchTrainerNotifications, showToast]);

  const handleSendTrainerDirectReply = async (targetTraineeId: string) => {
    if (!trainerReplyInput.trim() || !targetTraineeId || !trainer) return;
    setIsSendingTrainerReply(true);
    try {
      const res = await fetch('/api/messages/send-portal-message', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify({
          traineeId: targetTraineeId,
          recipientType: 'student',
          message: trainerReplyInput.trim(),
          senderRole: 'trainer',
          senderName: `المدرب / ${trainer.name}`,
          portalSource: 'trainer'
        })
      });
      const data = await res.json();
      if (data.success) {
        showToast('تم إرسال الرد بنجاح للواجهة وللطالب! 📬', 'success');
        setTrainerReplyInput('');
        const reloadRes = await fetch(`/api/trainer-portal/data/${trainer.id}`, {
          headers: getTrainerAuthHeaders(false)
        });
        const reloadData = await reloadRes.json();
        if (reloadData.success && Array.isArray(reloadData.portalMessages)) {
          setPortalMessages(reloadData.portalMessages);
        }
      } else {
        showToast('خطأ: ' + (data.error || 'فشل الإرسال'), 'error');
      }
    } catch (err) {
      showToast('حدث خطأ أثناء إرسال الرد', 'error');
    } finally {
      setIsSendingTrainerReply(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneOrCodeInput.trim()) return;

    setIsLoggingIn(true);
    setLoginError(null);

    try {
      const res = await fetch('/api/trainer-portal/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: phoneOrCodeInput,
          phoneOrCode: phoneOrCodeInput,
          password: passwordInput
        })
      });
      const data = await res.json();
      if (res.ok && data.success && data.trainer) {
        if (data.token) {
          sessionStorage.setItem('nagah_trainer_portal_token', data.token);
          localStorage.setItem('nagah_trainer_portal_token', data.token);
        }
        if (data.mustChangePassword) {
          setForceCurrentPassword(passwordInput);
          setMustChangePasswordOpen(true);
        }
        setPasswordInput('');
        await loadTrainerData(data.trainer.id, data.token);
      } else {
        setLoginError(data.error || 'لم يتم العثور على المدرب أو كلمة السر غير صحيحة. تأكد من رقم الهاتف/الكود والرقم السري.');
      }
    } catch (err: any) {
      setLoginError('حدث خطأ أثناء تسجيل الدخول. يرجى المحاولة مرة أخرى.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSendTrainerToAdmin = async () => {
    const text = adminMsgInput.trim();
    if (!text || !trainer) return;
    setIsSendingAdminMsg(true);
    try {
      const res = await fetch('/api/trainer-portal/send-admin-message', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify({
          trainerId: trainer.id,
          message: text
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAdminMsgInput('');
        if (data.message) {
          setPortalMessages(prev => [...prev, data.message]);
        }
        showToast('تم إرسال رسالتك إلى إدارة المركز فوراً ✅', 'success');
      } else {
        showToast(data.error || 'تعذر إرسال الرسالة للإدارة', 'error');
      }
    } catch {
      showToast('حدث خطأ أثناء الاتصال بالخادم', 'error');
    } finally {
      setIsSendingAdminMsg(false);
    }
  };

  const handleLogout = () => {
    if (trainer?.id) {
      try {
        fetch('/api/portal/log-exit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            actorRole: isCollector ? 'accountant' : 'trainer',
            actorId: trainer.id,
            actorName: trainer.name || 'مدرب',
            actorCode: trainer.code,
            detail: 'تسجيل خروج من بوابة نجاح TR'
          }),
          keepalive: true
        }).catch(() => {});
        if ((trainer as any).isTemporaryAccess || (trainer as any).isSandboxTest || /^TMP|^TEST-/i.test(String(trainer.code || ''))) {
          fetch('/api/temp-access/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: trainer.code })
          }).catch(() => {});
        }
      } catch {}
    }
    localStorage.removeItem('nagah_active_trainer_id');
    localStorage.removeItem('nagah_trainer_profile_cache');
    localStorage.removeItem('nagah_trainer_portal_token');
    sessionStorage.removeItem('nagah_trainer_portal_token');
    if (localStorage.getItem('nagah_last_portal') === 'trainer') {
      localStorage.removeItem('nagah_last_portal');
    }
    setTrainer(null);
    setPhoneOrCodeInput('');
    if (onBack) {
      onBack();
    } else if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  };

  // Group selection changed in Attendance tab
  useEffect(() => {
    if (!selectedGroupId) return;
    const groupStudents = trainees.filter(t => t.groupId === selectedGroupId);
    const existingDateRecords = attendance.filter(a => a.groupId === selectedGroupId && a.date === attendanceDate);

    const initialMap: Record<string, { status: 'present' | 'absent' | 'late' | 'excused'; notes: string }> = {};
    groupStudents.forEach(st => {
      const rec = existingDateRecords.find(r => r.traineeId === st.id);
      initialMap[st.id] = {
        status: rec ? (rec.status as any) : 'present',
        notes: rec ? rec.notes || '' : ''
      };
    });
    setAttendanceMap(initialMap);
  }, [selectedGroupId, attendanceDate, trainees, attendance]);

  const handleSetAllAttendance = (status: 'present' | 'absent' | 'late' | 'excused') => {
    const nextMap = { ...attendanceMap };
    Object.keys(nextMap).forEach(id => {
      nextMap[id] = { ...nextMap[id], status };
    });
    setAttendanceMap(nextMap);
  };

  const handleSaveAttendance = async () => {
    if (!trainer || !selectedGroupId) return;
    setIsSavingAttendance(true);

    try {
      const records = Object.entries(attendanceMap).map(([traineeId, data]) => ({
        traineeId,
        status: data.status,
        notes: data.notes
      }));

      const res = await fetch('/api/trainer-portal/attendance', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify({
          trainerId: trainer.id,
          groupId: selectedGroupId,
          date: attendanceDate,
          records
        })
      });

      const resData = await res.json();
      if (res.ok && resData.success) {
        showToast('تم حفظ الحضور والغياب بنجاح في قاعدة البيانات ✅', 'success');
        loadTrainerData(trainer.id);
      } else {
        showToast(resData.error || 'فشل حفظ الحضور', 'error');
      }
    } catch (err: any) {
      showToast('خطأ أثناء حفظ الحضور', 'error');
    } finally {
      setIsSavingAttendance(false);
    }
  };

  const handleOpenReviewHomework = (sub: HomeworkSubmission) => {
    setReviewModalSubmission(sub);
    setReviewGrade(sub.grade || 100);
    setReviewFeedback(sub.trainerFeedback || sub.generalFeedback || '');
    setReviewPoints(sub.pointsAwarded || 25);
    setReviewStars(sub.stars || (sub.grade && sub.grade >= 90 ? 5 : sub.grade && sub.grade >= 80 ? 4 : 3));
  };

  const handleSaveHomeworkReview = async () => {
    if (!reviewModalSubmission || !trainer) return;
    setIsSavingReview(true);

    try {
      const res = await fetch('/api/trainer-portal/review-homework', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify({
          submissionId: reviewModalSubmission.id,
          trainerId: trainer.id,
          grade: reviewGrade,
          trainerFeedback: reviewFeedback,
          pointsToAward: reviewPoints,
          stars: reviewStars
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast('تم حفظ تقييم الواجب ورصد النقاط والنجوم بنجاح 🎉', 'success');
        setReviewModalSubmission(null);
        loadTrainerData(trainer.id);
      } else {
        showToast(data.error || 'فشل حفظ التقييم', 'error');
      }
    } catch (err: any) {
      showToast('خطأ أثناء الاتصال بالخادم', 'error');
    } finally {
      setIsSavingReview(false);
    }
  };

  // AI Smart Auto-Reply Call
  const handleGenerateAIReply = async () => {
    const targetStudent = trainees.find(t => t.id === replyStudentId);
    setIsGeneratingReply(true);
    setReplyResult('');
    try {
      const res = await fetch('/api/ai/trainer-reply', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify({
          studentName: targetStudent?.fullName || 'الطالب',
          topicType: replyTopicType,
          customNotes: replyCustomNotes,
          trainerName: trainer?.name || 'المدرب'
        })
      });
      const data = await res.json();
      if (data.success && data.reply) {
        setReplyResult(data.reply);
        showToast('تمت صياغة الرسالة باحترافية ✨', 'success');
      } else {
        showToast(data.error || 'تعذر إنشاء الرد', 'error');
      }
    } catch (err) {
      showToast('خطأ في الاتصال بالخدمة', 'error');
    } finally {
      setIsGeneratingReply(false);
    }
  };

  // Send WhatsApp Reply
  const handleSendWhatsAppReply = () => {
    if (!replyResult) return;
    const targetStudent = trainees.find(t => t.id === replyStudentId);
    let cleanPhone = (targetStudent?.phone || '').replace(/\D/g, '');
    if (cleanPhone.startsWith('01')) cleanPhone = '2' + cleanPhone;

    const url = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(replyResult)}`
      : `https://wa.me/?text=${encodeURIComponent(replyResult)}`;
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Trainees of selected group
  const activeGroupTrainees = trainees.filter(t => t.groupId === selectedGroupId);

  return (
    <div className="portal-root-shell portal-pearl-neutral fixed inset-0 w-full h-[100dvh] max-h-[100dvh] text-slate-900 dark:text-slate-100 flex flex-col overflow-hidden font-sans selection:bg-indigo-500 selection:text-white" dir="rtl">
      
      {/* Toast popup */}
      {toast && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 border animate-fade-in ${
          toast.type === 'success' ? 'bg-emerald-600 border-emerald-400 text-white' :
          toast.type === 'error' ? 'bg-rose-600 border-rose-400 text-white' :
          'bg-slate-800 border-slate-700 text-slate-100'
        }`}>
          {toast.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* UNIFIED SLIM TOP BAR - Logo-as-Home + Inline Profile, Stats & Lab Actions */}
      <header className="shrink-0 z-40 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 px-2.5 sm:px-4 py-1.5 backdrop-blur-xl w-full safe-top shadow-xs">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2 min-w-0">

          {/* Right Zone: Circular Logo-as-Home + Brand Subtitle + Trainer Inline Profile */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink">
            <div className="relative shrink-0 select-none" aria-label="النجاح للتدريب والاستشارات">
              <LogoUpdateProgressRing size={40} strokeWidth={2.2}>
                <div className="w-9 h-9 rounded-full bg-white p-0.5 border border-amber-300/80 shadow-xs overflow-hidden flex items-center justify-center shrink-0">
                  <img
                    src={portalSettings?.logoUrl || '/logo.png'}
                    alt="النجاح للتدريب والاستشارات"
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/logo.svg'; }}
                    className="w-full h-full object-contain rounded-full"
                  />
                </div>
              </LogoUpdateProgressRing>
            </div>

            {trainer ? (
              <div className="flex items-center gap-2 min-w-0">
                <div className="relative w-8 h-8 sm:w-9 sm:h-9 shrink-0">
                  <button
                    type="button"
                    onClick={() => trainerPhotoInputRef.current?.click()}
                    disabled={isUploadingTrainerPhoto}
                    title="اضغط لتغيير صورتك الشخصية"
                    className="relative w-full h-full rounded-full overflow-hidden bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center font-black text-xs border-2 border-amber-400/80 shadow-xs cursor-pointer group"
                  >
                    <span>{trainer.name.charAt(0)}</span>
                    {trainer.photoUrl && (
                      <img
                        src={trainer.photoUrl}
                        alt={trainer.name}
                        referrerPolicy="no-referrer"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    )}
                    <span className="absolute inset-0 bg-slate-950/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Camera className="w-3 h-3 text-white" />
                    </span>
                  </button>
                  <input
                    ref={trainerPhotoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleTrainerPhotoFileChange}
                    className="hidden"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h1 className="font-black text-xs sm:text-[13px] text-slate-900 dark:text-slate-100 truncate leading-tight">
                      {trainer.name}
                    </h1>
                    {trainer.code && (
                      <span className="hidden sm:inline-block font-mono font-bold text-[10px] text-sky-800 dark:text-amber-300 bg-sky-50 dark:bg-amber-500/20 border border-sky-200 dark:border-amber-500/30 px-1.5 py-0.5 rounded-md shrink-0">
                        {trainer.code}
                      </span>
                    )}
                    {isDualRole && (
                      <div className="hidden md:inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTrMode('trainer');
                            if (activeTab === 'finances') setActiveTab('interactive_sessions');
                          }}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-black cursor-pointer transition-all ${
                            activeTrMode === 'trainer' ? 'bg-gradient-to-b from-sky-500 to-blue-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          مدرب
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTrMode('accountant');
                            if (!['finances', 'nagah_book', 'groups', 'credentials'].includes(activeTab)) {
                              setActiveTab('finances');
                            }
                            setFinancesSubTab('collections');
                          }}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-black cursor-pointer transition-all ${
                            activeTrMode === 'accountant' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          محاسب
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate leading-tight">
                    {isDualRole ? 'نجاح TR الموحد' : isCollector ? 'المحاسب المالي' : 'بوابة المدرب'} · <span className="text-[9.5px] opacity-85">النجاح للتدريب والاستشارات</span>
                    {trainer.phone ? <span className="hidden sm:inline font-mono"> · {trainer.phone}</span> : null}
                  </p>
                </div>
              </div>
            ) : (
              <div className="min-w-0">
                <h1 className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
                  بوابة المدرب — النجاح
                </h1>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  النجاح للتدريب والاستشارات
                </p>
              </div>
            )}
          </div>

          {/* Center Zone (Desktop): Inline Stats (Groups · Students · Balance) + Lab Count */}
          {trainer && (
            <div className="hidden lg:flex items-center gap-1.5 shrink-0">
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-xl text-[11px] font-bold tabular-nums whitespace-nowrap">
                <span className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-300" title="المجموعات المسندة">
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <strong className="font-black">{groups.length}</strong>
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 hidden xl:inline">مجموعة</span>
                </span>
                <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">|</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300" title="إجمالي الطلاب">
                  <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                  <strong className="font-black">{trainees.length}</strong>
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 hidden xl:inline">طالب</span>
                </span>
                <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">|</span>
                <button
                  type="button"
                  onClick={() => setShowTrainerBalance((v) => !v)}
                  title={showTrainerBalance ? 'اضغط لإخفاء الرصيد' : 'اضغط لعرض الرصيد'}
                  className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 cursor-pointer hover:underline"
                >
                  {showTrainerBalance ? <Unlock className="w-3 h-3 shrink-0" /> : <Lock className="w-3 h-3 shrink-0" />}
                  <strong className="font-black font-mono">
                    {showTrainerBalance
                      ? isCollector
                        ? `${collectedPayments.filter(p => p.status !== 'rejected').reduce((s, p) => s + (Number(p.amount) || 0), 0).toLocaleString('ar-EG')} ج`
                        : `${trainer.balanceDue !== undefined ? trainer.balanceDue : (trainer.remainingDues || 0)} ج`
                      : '•••'}
                  </strong>
                </button>
              </div>
              {!isCollector && (
                <div className="hidden xl:block">
                  <NextLectureCard
                    compact
                    trainer={trainer}
                    groups={groups}
                    courses={courses}
                    trainees={trainees}
                    onStartLive={(grp) => {
                      setSelectedGroupId(grp.id);
                      setActiveTab('live_lecture');
                      showToast(`تم فتح قاعة البث المباشر لمجموعة ${grp.name}`, 'info');
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Left Header Actions (Compact Icons) */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {trainer && !isCollector && (
              <button
                type="button"
                onClick={handleToggleLabSession}
                title={isLabActive ? `المعمل مفتوح (${trainees.length} مسجل) — اضغط للإغلاق` : 'المعمل مغلق — اضغط للفتح للحضور'}
                aria-label={isLabActive ? 'إغلاق المعمل' : 'فتح المعمل'}
                className={`relative w-8 h-8 rounded-xl border flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                  isLabActive
                    ? 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/20 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/40 text-rose-600 dark:text-rose-300'
                }`}
              >
                {isLabActive ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                {isLabActive && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 bg-emerald-600 text-white font-black text-[9px] rounded-full flex items-center justify-center tabular-nums shadow-xs">
                    {attendance.filter(a => a.status === 'present' || a.status === 'late').length > 0
                      ? attendance.filter(a => a.date === new Date().toISOString().split('T')[0] && (a.status === 'present' || a.status === 'late')).length
                      : trainees.length}
                  </span>
                )}
              </button>
            )}
            {trainer && (
              <button
                type="button"
                disabled={isBackingUpLocal}
                onClick={trainerFolderName ? handleTrainerQuickLocalSave : handleTrainerPickLocalFolder}
                onContextMenu={(e) => { e.preventDefault(); handleTrainerPickLocalFolder(); }}
                title={trainerFolderName ? `المجلد المحلي: ${trainerFolderName} (اضغط للحفظ الفوري)` : 'اختيار مجلد الحفظ المحلي بدون إنترنت'}
                className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-all cursor-pointer shrink-0 disabled:opacity-60 ${
                  trainerFolderName
                    ? 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/20 border-amber-300 dark:border-amber-500/40 text-amber-700 dark:text-amber-300'
                    : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" />
              </button>
            )}
            <ThemeQuickSwitcher />
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="w-8 h-8 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 border border-amber-300/60 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              title="كتيب التعليمات PDF"
              aria-label="التعليمات"
            >
              <BookOpen className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsPortalLinksModalOpen(true)}
              className="w-8 h-8 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 flex items-center justify-center transition-all cursor-pointer shrink-0"
              title="روابط البوابات السريعة"
              aria-label="روابط البوابات"
            >
              <Link2 className="w-3.5 h-3.5" />
            </button>
            {trainer && (
              <div className="relative shrink-0" ref={notifDropdownRef}>
                <button
                  type="button"
                  onClick={() => {
                    const next = !showTrainerNotifs;
                    setShowTrainerNotifs(next);
                    if (next) fetchTrainerNotifications(undefined, true);
                  }}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 relative transition-colors cursor-pointer"
                  title="الإشعارات"
                >
                  <Bell className="w-4 h-4" />
                  {trainerNotifications.filter(n => !n.read).length > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-rose-500 text-white font-black text-[9px] rounded-full flex items-center justify-center tabular-nums">
                      {trainerNotifications.filter(n => !n.read).length}
                    </span>
                  )}
                </button>

                {showTrainerNotifs && (
                  <div className="fixed top-14 left-3 right-3 sm:absolute sm:top-full sm:left-0 sm:right-auto sm:mt-2 sm:w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl z-[150] p-3 space-y-2">
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 gap-2">
                      <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Bell className="w-3.5 h-3.5 text-indigo-600" />
                        <span>الإشعارات ({trainerNotifications.filter(n => !n.read).length})</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fetchTrainerNotifications(undefined, true)}
                          className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                          title="تحديث الإشعارات الآن"
                        >
                          <RefreshCw className="w-3 h-3" />
                        </button>
                        {trainerNotifications.some(n => !n.read) && (
                          <button
                            type="button"
                            onClick={handleMarkAllTrainerNotifsRead}
                            className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCheck className="w-3 h-3" />
                            <span>تحديد الكل كمقروء</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="max-h-72 overflow-y-auto space-y-1.5">
                      {trainerNotifications.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-5">
                          لا توجد إشعارات جديدة حالياً
                        </p>
                      ) : (
                        trainerNotifications.slice(0, 25).map(n => {
                          const nMeta = (n as any)?.metadata || {};
                          const isPerfect = Boolean(nMeta.isPerfectScore || /درجة نهائية\s*\(100%\)|🏆/.test(`${n.title || ''} ${n.message || ''}`));
                          return (
                            <button
                              type="button"
                              key={n.id}
                              onClick={() => {
                                if (!n.read) handleMarkTrainerNotifRead(n.id);
                                if (n.linkView === 'homework' || n.type === 'homework') {
                                  setActiveTab('homework');
                                  setHomeworkSubTab('submissions');
                                } else if (n.linkView === 'exams' || n.type === 'exam') {
                                  setActiveTab('ai_exam_maker');
                                  if (isPerfect) {
                                    showToast(`🏆 تم فتح قسم الاختبارات — يمكنك مراجعة درجة ${nMeta.studentName || 'المتدرب'} وإصدار شهادة التفوق`, 'success');
                                  }
                                } else if (n.linkView === 'finance' || n.type === 'payment') {
                                  setActiveTab('finances');
                                } else if (n.linkView === 'attendance' || n.type === 'attendance') {
                                  setActiveTab('attendance');
                                } else if (n.linkView === 'trainees') {
                                  setActiveTab('groups');
                                } else if (n.linkView === 'messages') {
                                  setActiveTab('ai_messaging');
                                }
                                setShowTrainerNotifs(false);
                              }}
                              className={`w-full p-2.5 rounded-xl border text-right transition-all cursor-pointer ${
                                isPerfect
                                  ? n.read
                                    ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-300/80 dark:border-amber-700/50'
                                    : 'bg-gradient-to-l from-amber-50 via-yellow-50/80 to-emerald-50/70 dark:from-amber-950/45 dark:via-slate-900 dark:to-emerald-950/35 border-amber-400 dark:border-amber-500/70 shadow-sm'
                                  : n.read
                                    ? 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/70 dark:border-slate-800 opacity-75'
                                    : 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-700/50'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {isPerfect && (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-400/25 text-amber-900 dark:text-amber-200 border border-amber-400/50 text-[9px] font-black">
                                      <Trophy className="w-2.5 h-2.5 text-amber-600 dark:text-amber-300" />
                                      <span>100% تفوق</span>
                                    </span>
                                  )}
                                  <span className="text-xs font-bold text-slate-900 dark:text-white">{n.title}</span>
                                </div>
                                {!n.read && <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-1" />}
                              </div>
                              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">{n.message}</p>
                              <div className="flex items-center justify-between gap-2 mt-1">
                                <span className="text-[9px] text-slate-400 font-mono">
                                  {new Date(n.createdAt).toLocaleString('ar-EG', { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}
                                </span>
                                {isPerfect && (
                                  <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-300">
                                    مؤهل لشهادة تفوق ←
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {trainer && (
              <button
                onClick={() => loadTrainerData(trainer.id)}
                disabled={isLoadingData}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
                title="تحديث البيانات"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingData ? 'animate-spin text-indigo-400' : ''}`} />
              </button>
            )}

            {trainer && (
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-600/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 font-bold text-xs flex items-center gap-1.5 transition-all"
                title="تسجيل الخروج"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">خروج</span>
              </button>
            )}

          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA - Independent Scroll Container */}
      <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain max-w-[1440px] w-full mx-auto px-2.5 sm:px-4 md:px-5 pt-2.5 pb-16 md:pb-8 space-y-3 sm:space-y-4 custom-scrollbar">

        {/* NOT LOGGED IN: PASSCODE LOCK GATE -> TRAINER LOGIN VIEW */}
        {!trainer ? (
          !isPasscodeUnlocked ? (
            <div className="max-w-md mx-auto my-12 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-amber-500/30 rounded-3xl p-6 sm:p-8 shadow-xl dark:shadow-2xl space-y-6 text-center animate-fade-in">
              <div className="w-20 h-20 mx-auto rounded-3xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shadow-lg shadow-amber-500/10">
                <Lock className="w-10 h-10 text-amber-600 dark:text-amber-400 animate-pulse" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-black text-slate-900 dark:text-slate-100">
                  بوابة المدرب محمية برمز دخول 👨‍🏫🔐
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                  يرجى إدخال الرقم السري المخصص لبوابة المدربين أولاً لفتح نافذة تسجيل الدخول بكود المحاضر.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPasscodeModalOpen(true)}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm shadow-xl shadow-amber-500/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Unlock className="w-4 h-4" />
                <span>إدخال الرقم السري لبوابة المدرب 🔓</span>
              </button>
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="w-full py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>الرجوع للصفحة الرئيسية</span>
                </button>
              )}
            </div>
          ) : (
            <div className="max-w-md mx-auto my-12 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl dark:shadow-2xl space-y-6 animate-fade-in">
              <div className="text-center space-y-2">
                <div className="flex justify-center">
                  <LogoUpdateProgressRing size={88} strokeWidth={3.5}>
                    <div
                      onClick={handleHiddenAdminLogoTap}
                      className="w-20 h-20 rounded-full bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center p-0.5 shadow-md overflow-hidden select-none cursor-default"
                    >
                      <img
                        src={portalSettings?.logoUrl || '/logo.png'}
                        alt="شعار مركز النجاح"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/logo.svg'; }}
                        className="w-full h-full object-contain rounded-full pointer-events-none"
                      />
                    </div>
                  </LogoUpdateProgressRing>
                </div>
                <h2 className="text-xl font-black text-slate-900 dark:text-slate-100">تسجيل دخول المدرب والمحاسب (نجاح TR)</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  أدخل رقم الهاتف أو الكود أو التصريح المؤقت (حرف + 3 أرقام مثل T123 / M456) — تعمل الواجهة بالكامل من متصفح الهاتف أيضاً بدون تثبيت تطبيق
                </p>
              </div>

              {loginError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} autoComplete="off" className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    رقم الهاتف أو الكود (TR / ACC) *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
                    <input
                      type="text"
                      name="nagah_trainer_entry_id"
                      id="nagah_trainer_entry_id"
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
                      value={phoneOrCodeInput}
                      onChange={(e) => setPhoneOrCodeInput(e.target.value)}
                      placeholder="مثال: TR01 أو ACC01 أو رقم الهاتف..."
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl pr-10 pl-3 py-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 font-mono shadow-xs"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      الرقم السري / كلمة المرور
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsForgotPasswordOpen(true)}
                      className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 transition-colors"
                    >
                      نسيت كلمة السر؟
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
                    <input
                      type="text"
                      name="nagah_trainer_entry_key"
                      id="nagah_trainer_entry_key"
                      autoComplete="off"
                      autoCorrect="off"
                      spellCheck={false}
                      aria-autocomplete="none"
                      data-lpignore="true"
                      data-1p-ignore="true"
                      data-bwignore="true"
                      data-form-type="other"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="كلمة المرور (أو رقم الهاتف عند أول دخول)..."
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl pr-10 pl-3 py-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 font-mono shadow-xs [-webkit-text-security:disc]"
                    />
                  </div>
                  <p className="text-[11px] text-indigo-600 dark:text-indigo-300 mt-1.5 font-semibold">
                    للدخول أول مرة: أدخل رقم هاتفك المسجل في الخانتين، وسيُطلب منك تعيين كلمة سر جديدة فوراً.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isLoggingIn || isLoadingData}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-black text-sm shadow-xl shadow-indigo-600/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                >
                  {isLoggingIn || isLoadingData ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-white" />
                      <span>جاري التحقق وتحميل البيانات...</span>
                    </>
                  ) : (
                    <>
                      <span>دخول بوابة المدرب</span>
                      <ArrowRight className="w-4 h-4 rotate-180" />
                    </>
                  )}
                </button>
              </form>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2 text-center">
                <a
                  href="/?view=register"
                  className="w-full py-2.5 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/40 border border-indigo-200/70 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-between transition-colors"
                >
                  <span>التسجيل كمدرب (استمارة التسجيل)</span>
                  <ArrowRight className="w-3.5 h-3.5 rotate-180 shrink-0" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    if (onBack) onBack();
                    else window.location.href = '/';
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  <span>الرجوع للرئيسية</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(true)}
                  className="w-full py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 border border-amber-300/70 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>عرض وتحميل كتيب تعليمات المدرب والمحاسب (ACC) PDF</span>
                </button>
                <div className="text-[11px] text-slate-500">
                  النجاح للتدريب والاستشارات - بوابة موحدة للمدربين (TR) والمحاسبين (ACC)
                </div>
              </div>
            </div>
          )
        ) : (
          /* LOGGED IN TRAINER VIEW */
          <div className="space-y-3 sm:space-y-4 animate-fade-in">
            {/* Compact Mobile-only Stats Ribbon (Desktop shows inline inside slim header!) */}
            <div className="lg:hidden grid grid-cols-3 gap-1.5 bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-2 shadow-xs text-center">
              <div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-bold">المجموعات</span>
                <span className="text-xs font-black font-mono text-sky-700 dark:text-sky-300">{groups.length}</span>
              </div>
              <div className="border-x border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-bold">الطلاب</span>
                <span className="text-xs font-black font-mono text-emerald-600 dark:text-emerald-300">{trainees.length}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowTrainerBalance((v) => !v)}
                className="cursor-pointer"
              >
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-bold">الرصيد</span>
                <span className="text-xs font-black font-mono text-amber-600 dark:text-amber-300">
                  {showTrainerBalance
                    ? `${trainer.balanceDue !== undefined ? trainer.balanceDue : (trainer.remainingDues || 0)} ج`
                    : '•••'}
                </span>
              </button>
            </div>

            {/* MOBILE STICKY COMPACT NAVIGATION TABS (Desktop uses collapsible right sidebar below) */}
            <nav className="md:hidden sticky top-0 z-30 -mx-0.5 bg-white/90 dark:bg-slate-900/90 backdrop-blur-2xl border border-slate-200/90 dark:border-slate-700/70 rounded-2xl p-1.5 shadow-sm flex items-center gap-1.5 overflow-x-auto flex-nowrap">
              {[
                {
                  id: 'interactive_sessions',
                  label: 'القاعة',
                  icon: Zap,
                  activeCls: 'bg-gradient-to-b from-sky-500 to-blue-600 text-white border-sky-600 shadow-[0_5px_14px_rgba(14,165,233,0.30)]',
                  idleCls: 'bg-gradient-to-b from-sky-50/95 to-blue-50/80 hover:from-sky-100 hover:to-blue-100 dark:from-sky-500/15 dark:to-blue-500/15 text-sky-800 dark:text-sky-200 border-sky-200/90 dark:border-sky-500/35'
                },
                {
                  id: 'nagah_book',
                  label: 'النجاح بوك',
                  icon: Globe,
                  activeCls: 'bg-gradient-to-b from-amber-300 via-amber-400 to-orange-400 text-slate-950 border-amber-500/80 shadow-[0_6px_16px_rgba(245,158,11,0.32),inset_0_1.5px_1px_rgba(255,255,255,0.85)]',
                  idleCls: 'bg-gradient-to-b from-amber-50/95 via-yellow-50/85 to-sky-50/80 hover:from-amber-100 hover:to-sky-100 dark:from-amber-500/15 dark:to-sky-500/15 text-amber-900 dark:text-amber-200 border-amber-200/90 dark:border-amber-400/35'
                },
                {
                  id: 'groups',
                  label: 'المجموعات',
                  icon: Users,
                  activeCls: 'bg-gradient-to-b from-indigo-500 to-violet-600 text-white border-indigo-600 shadow-[0_5px_14px_rgba(99,102,241,0.30)]',
                  idleCls: 'bg-gradient-to-b from-indigo-50/95 to-violet-50/80 hover:from-indigo-100 hover:to-violet-100 dark:from-indigo-500/15 dark:to-violet-500/15 text-indigo-800 dark:text-indigo-200 border-indigo-200/90 dark:border-indigo-500/35'
                },
                {
                  id: 'attendance',
                  label: 'التحضير',
                  icon: UserCheck,
                  activeCls: 'bg-gradient-to-b from-emerald-500 to-teal-600 text-white border-emerald-600 shadow-[0_5px_14px_rgba(16,185,129,0.30)]',
                  idleCls: 'bg-gradient-to-b from-emerald-50/95 to-teal-50/80 hover:from-emerald-100 hover:to-teal-100 dark:from-emerald-500/15 dark:to-teal-500/15 text-emerald-800 dark:text-emerald-200 border-emerald-200/90 dark:border-emerald-500/35'
                },
                {
                  id: 'homework',
                  label: `الواجبات${homeworkSubmissions.filter(h => h.status === 'pending').length > 0 ? ` (${homeworkSubmissions.filter(h => h.status === 'pending').length})` : ''}`,
                  icon: BookOpen,
                  activeCls: 'bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950 border-amber-500 shadow-[0_5px_14px_rgba(245,158,11,0.28)]',
                  idleCls: 'bg-gradient-to-b from-amber-50/95 to-orange-50/80 hover:from-amber-100 hover:to-orange-100 dark:from-amber-500/15 dark:to-orange-500/15 text-amber-900 dark:text-amber-200 border-amber-200/90 dark:border-amber-500/35'
                },
                {
                  id: 'ai_exam_maker',
                  label: 'الاختبارات',
                  icon: FileQuestion,
                  activeCls: 'bg-gradient-to-b from-violet-500 to-purple-600 text-white border-violet-600 shadow-[0_5px_14px_rgba(139,92,246,0.30)]',
                  idleCls: 'bg-gradient-to-b from-violet-50/95 to-purple-50/80 hover:from-violet-100 hover:to-purple-100 dark:from-violet-500/15 dark:to-purple-500/15 text-violet-800 dark:text-violet-200 border-violet-200/90 dark:border-violet-500/35'
                },
                {
                  id: 'ai_presentation',
                  label: 'العروض',
                  icon: Presentation,
                  activeCls: 'bg-gradient-to-b from-fuchsia-500 to-pink-600 text-white border-fuchsia-600 shadow-[0_5px_14px_rgba(217,70,239,0.28)]',
                  idleCls: 'bg-gradient-to-b from-fuchsia-50/95 to-pink-50/80 hover:from-fuchsia-100 hover:to-pink-100 dark:from-fuchsia-500/15 dark:to-pink-500/15 text-fuchsia-800 dark:text-fuchsia-200 border-fuchsia-200/90 dark:border-fuchsia-500/35'
                },
                {
                  id: 'live_lecture',
                  label: 'البث',
                  icon: Radio,
                  activeCls: 'bg-gradient-to-b from-rose-500 to-red-600 text-white border-rose-600 shadow-[0_5px_14px_rgba(244,63,94,0.30)]',
                  idleCls: 'bg-gradient-to-b from-rose-50/95 to-red-50/80 hover:from-rose-100 hover:to-red-100 dark:from-rose-500/15 dark:to-red-500/15 text-rose-800 dark:text-rose-200 border-rose-200/90 dark:border-rose-500/35'
                },
                {
                  id: 'schedule',
                  label: 'الجدول',
                  icon: Calendar,
                  activeCls: 'bg-gradient-to-b from-cyan-500 to-teal-600 text-white border-cyan-600 shadow-[0_5px_14px_rgba(6,182,212,0.30)]',
                  idleCls: 'bg-gradient-to-b from-cyan-50/95 to-teal-50/80 hover:from-cyan-100 hover:to-teal-100 dark:from-cyan-500/15 dark:to-teal-500/15 text-cyan-800 dark:text-cyan-200 border-cyan-200/90 dark:border-cyan-500/35'
                },
                {
                  id: 'ai_messaging',
                  label: 'الرسائل',
                  icon: MessageSquare,
                  activeCls: 'bg-gradient-to-b from-pink-500 to-rose-600 text-white border-pink-600 shadow-[0_5px_14px_rgba(236,72,153,0.28)]',
                  idleCls: 'bg-gradient-to-b from-pink-50/95 to-rose-50/80 hover:from-pink-100 hover:to-rose-100 dark:from-pink-500/15 dark:to-rose-500/15 text-pink-800 dark:text-pink-200 border-pink-200/90 dark:border-pink-500/35'
                },
                {
                  id: 'finances',
                  label: 'المالية',
                  icon: DollarSign,
                  activeCls: 'bg-gradient-to-b from-teal-500 to-emerald-600 text-white border-teal-600 shadow-[0_5px_14px_rgba(20,184,166,0.30)]',
                  idleCls: 'bg-gradient-to-b from-teal-50/95 to-emerald-50/80 hover:from-teal-100 hover:to-emerald-100 dark:from-teal-500/15 dark:to-emerald-500/15 text-teal-800 dark:text-teal-200 border-teal-200/90 dark:border-teal-500/35'
                },
                {
                  id: 'credentials',
                  label: 'حسابي',
                  icon: Smartphone,
                  activeCls: 'bg-gradient-to-b from-blue-500 to-indigo-600 text-white border-blue-600 shadow-[0_5px_14px_rgba(59,130,246,0.30)]',
                  idleCls: 'bg-gradient-to-b from-blue-50/95 to-indigo-50/80 hover:from-blue-100 hover:to-indigo-100 dark:from-blue-500/15 dark:to-indigo-500/15 text-blue-800 dark:text-blue-200 border-blue-200/90 dark:border-blue-500/35'
                }
              ]
                .filter(tab => !isCollector || ['finances', 'nagah_book', 'groups', 'credentials'].includes(tab.id))
                .map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`portal-tab-3d flex-1 shrink-0 min-w-fit flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-black transition-all duration-200 border cursor-pointer whitespace-nowrap ${
                      isActive ? tab.activeCls : tab.idleCls
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* DESKTOP COLLAPSIBLE RIGHT SIDEBAR + MAIN CONTENT */}
            <div className="md:flex md:items-start md:gap-4">
              <PortalCollapsibleSidebar
                storageKey="nagah_trainer_portal_sidebar_collapsed"
                title={isCollector ? 'بوابة المحاسب' : 'بوابة المدرب'}
                activeId={activeTab}
                onSelect={(id) => setActiveTab(id as any)}
                items={[
                  {
                    id: 'interactive_sessions',
                    label: 'القاعة',
                    icon: Zap,
                    activeCls: 'bg-gradient-to-b from-sky-500 to-blue-600 text-white border-sky-600 shadow-[0_5px_14px_rgba(14,165,233,0.30)]',
                    idleCls: 'bg-gradient-to-b from-sky-50/95 to-blue-50/80 hover:from-sky-100 hover:to-blue-100 dark:from-sky-500/15 dark:to-blue-500/15 text-sky-800 dark:text-sky-200 border-sky-200/90 dark:border-sky-500/35'
                  },
                  {
                    id: 'nagah_book',
                    label: 'النجاح بوك',
                    icon: Globe,
                    activeCls: 'bg-gradient-to-b from-amber-300 via-amber-400 to-orange-400 text-slate-950 border-amber-500/80 shadow-[0_6px_16px_rgba(245,158,11,0.32),inset_0_1.5px_1px_rgba(255,255,255,0.85)]',
                    idleCls: 'bg-gradient-to-b from-amber-50/95 via-yellow-50/85 to-sky-50/80 hover:from-amber-100 hover:to-sky-100 dark:from-amber-500/15 dark:to-sky-500/15 text-amber-900 dark:text-amber-200 border-amber-200/90 dark:border-amber-400/35'
                  },
                  {
                    id: 'groups',
                    label: 'المجموعات',
                    icon: Users,
                    activeCls: 'bg-gradient-to-b from-indigo-500 to-violet-600 text-white border-indigo-600 shadow-[0_5px_14px_rgba(99,102,241,0.30)]',
                    idleCls: 'bg-gradient-to-b from-indigo-50/95 to-violet-50/80 hover:from-indigo-100 hover:to-violet-100 dark:from-indigo-500/15 dark:to-violet-500/15 text-indigo-800 dark:text-indigo-200 border-indigo-200/90 dark:border-indigo-500/35'
                  },
                  {
                    id: 'attendance',
                    label: 'التحضير',
                    icon: UserCheck,
                    activeCls: 'bg-gradient-to-b from-emerald-500 to-teal-600 text-white border-emerald-600 shadow-[0_5px_14px_rgba(16,185,129,0.30)]',
                    idleCls: 'bg-gradient-to-b from-emerald-50/95 to-teal-50/80 hover:from-emerald-100 hover:to-teal-100 dark:from-emerald-500/15 dark:to-teal-500/15 text-emerald-800 dark:text-emerald-200 border-emerald-200/90 dark:border-emerald-500/35'
                  },
                  {
                    id: 'homework',
                    label: 'الواجبات',
                    icon: BookOpen,
                    badge: homeworkSubmissions.filter(h => h.status === 'pending').length,
                    activeCls: 'bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950 border-amber-500 shadow-[0_5px_14px_rgba(245,158,11,0.28)]',
                    idleCls: 'bg-gradient-to-b from-amber-50/95 to-orange-50/80 hover:from-amber-100 hover:to-orange-100 dark:from-amber-500/15 dark:to-orange-500/15 text-amber-900 dark:text-amber-200 border-amber-200/90 dark:border-amber-500/35'
                  },
                  {
                    id: 'ai_exam_maker',
                    label: 'الاختبارات',
                    icon: FileQuestion,
                    activeCls: 'bg-gradient-to-b from-violet-500 to-purple-600 text-white border-violet-600 shadow-[0_5px_14px_rgba(139,92,246,0.30)]',
                    idleCls: 'bg-gradient-to-b from-violet-50/95 to-purple-50/80 hover:from-violet-100 hover:to-purple-100 dark:from-violet-500/15 dark:to-purple-500/15 text-violet-800 dark:text-violet-200 border-violet-200/90 dark:border-violet-500/35'
                  },
                  {
                    id: 'ai_presentation',
                    label: 'العروض',
                    icon: Presentation,
                    activeCls: 'bg-gradient-to-b from-fuchsia-500 to-pink-600 text-white border-fuchsia-600 shadow-[0_5px_14px_rgba(217,70,239,0.28)]',
                    idleCls: 'bg-gradient-to-b from-fuchsia-50/95 to-pink-50/80 hover:from-fuchsia-100 hover:to-pink-100 dark:from-fuchsia-500/15 dark:to-pink-500/15 text-fuchsia-800 dark:text-fuchsia-200 border-fuchsia-200/90 dark:border-fuchsia-500/35'
                  },
                  {
                    id: 'live_lecture',
                    label: 'البث',
                    icon: Radio,
                    activeCls: 'bg-gradient-to-b from-rose-500 to-red-600 text-white border-rose-600 shadow-[0_5px_14px_rgba(244,63,94,0.30)]',
                    idleCls: 'bg-gradient-to-b from-rose-50/95 to-red-50/80 hover:from-rose-100 hover:to-red-100 dark:from-rose-500/15 dark:to-red-500/15 text-rose-800 dark:text-rose-200 border-rose-200/90 dark:border-rose-500/35'
                  },
                  {
                    id: 'schedule',
                    label: 'الجدول',
                    icon: Calendar,
                    activeCls: 'bg-gradient-to-b from-cyan-500 to-teal-600 text-white border-cyan-600 shadow-[0_5px_14px_rgba(6,182,212,0.30)]',
                    idleCls: 'bg-gradient-to-b from-cyan-50/95 to-teal-50/80 hover:from-cyan-100 hover:to-teal-100 dark:from-cyan-500/15 dark:to-teal-500/15 text-cyan-800 dark:text-cyan-200 border-cyan-200/90 dark:border-cyan-500/35'
                  },
                  {
                    id: 'ai_messaging',
                    label: 'الرسائل',
                    icon: MessageSquare,
                    activeCls: 'bg-gradient-to-b from-pink-500 to-rose-600 text-white border-pink-600 shadow-[0_5px_14px_rgba(236,72,153,0.28)]',
                    idleCls: 'bg-gradient-to-b from-pink-50/95 to-rose-50/80 hover:from-pink-100 hover:to-rose-100 dark:from-pink-500/15 dark:to-rose-500/15 text-pink-800 dark:text-pink-200 border-pink-200/90 dark:border-pink-500/35'
                  },
                  {
                    id: 'finances',
                    label: 'المالية',
                    icon: DollarSign,
                    activeCls: 'bg-gradient-to-b from-teal-500 to-emerald-600 text-white border-teal-600 shadow-[0_5px_14px_rgba(20,184,166,0.30)]',
                    idleCls: 'bg-gradient-to-b from-teal-50/95 to-emerald-50/80 hover:from-teal-100 hover:to-emerald-100 dark:from-teal-500/15 dark:to-emerald-500/15 text-teal-800 dark:text-teal-200 border-teal-200/90 dark:border-teal-500/35'
                  },
                  {
                    id: 'credentials',
                    label: 'حسابي',
                    icon: Smartphone,
                    activeCls: 'bg-gradient-to-b from-blue-500 to-indigo-600 text-white border-blue-600 shadow-[0_5px_14px_rgba(59,130,246,0.30)]',
                    idleCls: 'bg-gradient-to-b from-blue-50/95 to-indigo-50/80 hover:from-blue-100 hover:to-indigo-100 dark:from-blue-500/15 dark:to-indigo-500/15 text-blue-800 dark:text-blue-200 border-blue-200/90 dark:border-blue-500/35'
                  }
                ].filter(tab => !isCollector || ['finances', 'nagah_book', 'groups', 'credentials'].includes(tab.id))}
                footer={
                  !isCollector ? (
                    <button
                      type="button"
                      onClick={() => setShowTrainerWinnersModal(true)}
                      className="w-full py-2 px-2.5 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-[11px] flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-all"
                    >
                      <Camera className="w-3.5 h-3.5 shrink-0" />
                      <span>تصوير الفائزين</span>
                    </button>
                  ) : undefined
                }
              />
              <div className="min-w-0 flex-1 space-y-4">

            {activeTab === 'nagah_book' && trainer && (
              <PublicExcellenceWall
                mode="trainer"
                fullWidth
                centerName={portalSettings?.centerName}
                centerLogo={portalSettings?.logoUrl}
                currentUser={{
                  role: 'trainer',
                  name: trainer.name || 'مدرب بالمركز',
                  code: trainer.code,
                  photo: trainer.photoUrl || '',
                  subtitle: isCollector ? 'محاسب مالي' : 'مدرب بالمركز'
                }}
                onProfileUpdated={(patch) => {
                  if (patch.photoUrl !== undefined) {
                    setTrainer(prev => prev ? { ...prev, photoUrl: patch.photoUrl } : prev);
                  }
                }}
                onShowToast={showToast}
                onBackHome={() => setActiveTab(isCollector ? 'finances' : 'interactive_sessions')}
              />
            )}

            {!isCollector && activeTab === 'interactive_sessions' && trainer && memoizedTrainerScope && (
              <div className="animate-fadeIn">
                <InteractiveSessionsView
                  initialTab={sessionInitialTab}
                  onActiveTabChange={setSessionInitialTab}
                  trainerScope={memoizedTrainerScope}
                  openNagahHootSignal={nagahHootSignal}
                />
              </div>
            )}

            {activeTab === 'groups' && trainer && (
              <div className="space-y-3">
                {!isCollector && (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-l from-indigo-50 via-white to-emerald-50/70 dark:from-indigo-950/35 dark:via-slate-900 dark:to-emerald-950/20 border border-indigo-200/70 dark:border-indigo-800/50 rounded-2xl p-3">
                    <div className="text-xs">
                      <div className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                        <UserPlus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        <span>نظام المدرب الاحتياطي (البديل)</span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                        حوّل محاضرة محددة أو يوماً كاملاً لمدرب آخر مسجل على المنصة بكامل صلاحيات الحضور والدرجات والواجبات.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsSubstituteModalOpen(true)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>تكليف مدرب احتياطي</span>
                    </button>
                  </div>
                )}

                {Object.keys(substituteGroupMeta).length > 0 && (
                  <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-700/50 space-y-2">
                    <div className="text-xs font-black text-amber-900 dark:text-amber-200">
                      مجموعات مسندة إليك بصفة مدرب احتياطي (كامل الصلاحيات):
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(substituteGroupMeta).map(([gid, meta]: [string, any]) => {
                        const grp = groups.find(g => g.id === gid);
                        return (
                          <div key={gid} className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-700/40 text-[11px]">
                            <span className="font-black text-slate-900 dark:text-white">{grp?.name || gid}</span>
                            <span className="mr-1.5 px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[9.5px] font-black">
                              {meta.isFollowUpGrading ? 'متابعة درجات' : 'نشط'}
                            </span>
                            {meta.sessionTitle && <span className="text-slate-600 dark:text-slate-300 mr-1.5">• {meta.sessionTitle}</span>}
                            {meta.notes && <div className="text-[10px] text-amber-800 dark:text-amber-300 mt-0.5">{meta.notes}</div>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <TrainerGroupsManager
                  trainer={trainer}
                  groups={groups}
                  courses={courses}
                  trainees={trainees}
                  payments={isCollector ? allBranchPayments : collectedPayments}
                  collectorMode={isCollector}
                  onShowToast={showToast}
                  onRefreshData={handleRefreshCurrentTrainer}
                  onOpenStudentProfile={(st) => setProfileModalTrainee(st)}
                  onOpenAddStudent={handleOpenAddStudentModal}
                  onOpenAddGroup={() => setIsAddGroupModalOpen(true)}
                  onCollectSubscription={(st) => {
                    setCollectModalTrainee(st);
                    setCollectModalOpen(true);
                  }}
                />
              </div>
            )}

            {/* TAB 1: ATTENDANCE RECORDING */}
            {activeTab === 'attendance' && (
              <div className="space-y-4">
                {/* Control Panel: Group & Date Selector */}
                <div className="bg-white/90 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm backdrop-blur-md">
                  <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                    {/* Group Selector */}
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 font-bold mb-1">المجموعة التدريبية:</label>
                      <select
                        value={selectedGroupId}
                        onChange={(e) => setSelectedGroupId(e.target.value)}
                        className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 focus:outline-none focus:border-indigo-500 shadow-xs"
                      >
                        {groups.length === 0 ? (
                          <option value="">لا توجد مجموعات مسندة</option>
                        ) : (
                          buildStructuredGroupOptgroups(groups, courses).map((sec) => (
                            <optgroup key={sec.key} label={`── ${sec.label} ──`}>
                              {sec.groups.map((g) => (
                                <option key={g.id} value={g.id}>
                                  {g.name} ({g.days?.join('، ') || 'مواعيد محددة'})
                                </option>
                              ))}
                            </optgroup>
                          ))
                        )}
                      </select>
                    </div>

                    {/* Date Selector */}
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 font-bold mb-1">تاريخ المحاضرة:</label>
                      <input
                        type="date"
                        value={attendanceDate}
                        onChange={(e) => setAttendanceDate(e.target.value)}
                        className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 shadow-xs"
                      />
                    </div>
                  </div>

                  {/* Bulk Mark & Save Buttons */}
                  <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
                    <button
                      type="button"
                      onClick={() => handleSetAllAttendance('present')}
                      className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-600/20 hover:bg-emerald-100 dark:hover:bg-emerald-600/30 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30 text-xs font-bold transition-all shadow-xs"
                    >
                      حضور الكل 🟢
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetAllAttendance('absent')}
                      className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-600/20 hover:bg-rose-100 dark:hover:bg-rose-600/30 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-500/30 text-xs font-bold transition-all shadow-xs"
                    >
                      غياب الكل 🔴
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveAttendance}
                      disabled={isSavingAttendance || activeGroupTrainees.length === 0}
                      className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black shadow-lg shadow-indigo-600/20 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-50"
                    >
                      {isSavingAttendance ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin text-white" />
                          <span>جاري الحفظ...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4" />
                          <span>حفظ الحضور والغياب</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Trainees Attendance List */}
                <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-4 sm:p-5 overflow-hidden shadow-sm backdrop-blur-md">
                  {activeGroupTrainees.length === 0 ? (
                    <div className="py-12 text-center text-slate-500 dark:text-slate-400 space-y-2">
                      <Users className="w-10 h-10 mx-auto text-slate-400 dark:text-slate-600" />
                      <p className="text-sm font-bold">لا يوجد طلاب مسجلون في هذه المجموعة حالياً.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="text-xs text-slate-600 dark:text-slate-400 font-bold pb-2 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                        <span>قائمة الطلاب ({activeGroupTrainees.length} طالب)</span>
                        <span>الحالة والملاحظات</span>
                      </div>

                      {activeGroupTrainees.map((st, idx) => {
                        const state = attendanceMap[st.id] || { status: 'present', notes: '' };
                        return (
                          <div
                            key={st.id}
                            className="bg-slate-50/80 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/40 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all shadow-xs"
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400 text-xs font-mono flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <div>
                                <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">{st.fullName}</h4>
                                <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                                  <span className="text-amber-600 dark:text-amber-400 font-bold">{st.code}</span>
                                  <span>•</span>
                                  <span>{st.phone}</span>
                                </div>
                              </div>
                            </div>

                            {/* Status, Profile & Quick Point Buttons */}
                            <div className="flex items-center gap-2 flex-wrap">
                              <button
                                type="button"
                                onClick={() => setProfileModalTrainee(st)}
                                className="px-2.5 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-500/20 hover:bg-indigo-600 text-indigo-700 dark:text-indigo-300 hover:text-white border border-indigo-200 dark:border-indigo-500/30 text-[11px] font-bold transition-all cursor-pointer"
                                title="ملف الطالب الكامل"
                              >
                                ملف الطالب 👤
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCollectModalTrainee(st);
                                  setCollectModalOpen(true);
                                }}
                                className="px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-500/20 hover:bg-emerald-600 text-amber-800 dark:text-amber-300 hover:text-white border border-amber-200 dark:border-amber-500/30 text-[11px] font-bold transition-all cursor-pointer"
                                title="تحصيل اشتراك الطالب وإصدار إيصال"
                              >
                                تحصيل 💰
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickStudentWhatsAppReport(st)}
                                className="px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-500/20 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 hover:text-white border border-emerald-200 dark:border-emerald-500/30 text-[11px] font-bold transition-all cursor-pointer"
                                title="إرسال تقرير سريع على واتساب"
                              >
                                واتساب 📲
                              </button>
                              {/* Quick Points Award */}
                              <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-amber-400/40 dark:border-amber-500/30 rounded-xl px-2 py-1 shadow-xs">
                                <span className="text-[10px] text-amber-700 dark:text-amber-400 font-bold">نقاط:</span>
                                <button
                                  type="button"
                                  onClick={() => handleAwardStudentPoints(st, 10, 'مشاركة ممتازة وتفاعل بالحصة')}
                                  className="px-1.5 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-500/20 hover:bg-amber-200 dark:hover:bg-amber-500/40 text-amber-800 dark:text-amber-300 text-[10px] font-bold"
                                  title="منح +10 نقاط"
                                >
                                  +10 ⭐
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAwardStudentPoints(st, 5, 'نشاط وتفاعل إيجابي')}
                                  className="px-1.5 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-500/10 hover:bg-amber-100 dark:hover:bg-amber-500/30 text-amber-800 dark:text-amber-300 text-[10px] font-bold"
                                  title="منح +5 نقاط"
                                >
                                  +5 ⭐
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAwardStudentPoints(st, -5, 'ملاحظة سلوكية أو عدم انتباه')}
                                  className="px-1.5 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/30 text-rose-700 dark:text-rose-300 text-[10px] font-bold"
                                  title="خصم 5 نقاط"
                                >
                                  -5 ⚠️
                                </button>
                              </div>

                              {/* Attendance Status Buttons */}
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setAttendanceMap({ ...attendanceMap, [st.id]: { ...state, status: 'present' } })}
                                  className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                                    state.status === 'present'
                                      ? 'bg-emerald-600 text-white shadow ring-1 ring-emerald-400'
                                      : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400 hover:bg-slate-300 dark:hover:text-white'
                                  }`}
                                >
                                  حاضر
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAttendanceMap({ ...attendanceMap, [st.id]: { ...state, status: 'absent' } })}
                                  className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                                    state.status === 'absent'
                                      ? 'bg-rose-600 text-white shadow ring-1 ring-rose-400'
                                      : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400 hover:bg-slate-300 dark:hover:text-white'
                                  }`}
                                >
                                  غائب
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAttendanceMap({ ...attendanceMap, [st.id]: { ...state, status: 'late' } })}
                                  className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                                    state.status === 'late'
                                      ? 'bg-amber-600 text-white shadow ring-1 ring-amber-400'
                                      : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400 hover:bg-slate-300 dark:hover:text-white'
                                  }`}
                                >
                                  متأخر
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAttendanceMap({ ...attendanceMap, [st.id]: { ...state, status: 'excused' } })}
                                  className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                                    state.status === 'excused'
                                      ? 'bg-blue-600 text-white shadow ring-1 ring-blue-400'
                                      : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400 hover:bg-slate-300 dark:hover:text-white'
                                  }`}
                                >
                                  معذور
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: HOMEWORK CORRECTION & REVIEWS & LECTURE RECAPS */}
            {activeTab === 'homework' && (
              <div className="space-y-5">
                {/* Sub-Tabs Switcher & Quick Curriculum Tools for Trainer */}
                <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
                  <button
                    onClick={() => setHomeworkSubTab('recaps')}
                    className={`flex-1 min-w-[200px] py-2.5 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      homeworkSubTab === 'recaps'
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black shadow-lg shadow-amber-500/20'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>ملخص وتكليفات المحاضرات (الهيكل الرباعي + الذكاء الاصطناعي) 📚</span>
                  </button>

                  <button
                    onClick={() => setHomeworkSubTab('submissions')}
                    className={`flex-1 min-w-[180px] py-2.5 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      homeworkSubTab === 'submissions'
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <Award className="w-4 h-4" />
                    <span>واجبات الطلاب وتصحيحها ({homeworkSubmissions.length}) 📥</span>
                  </button>

                  <button
                    onClick={() => setHomeworkSubTab('nagah_cup')}
                    className={`flex-1 min-w-[180px] py-2.5 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      homeworkSubTab === 'nagah_cup'
                        ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/20'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>كأس النجاح (بين المجموعات) 🏆</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsBookletStudioOpen(true)}
                    className="py-2.5 px-3.5 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>مذكرات المراجعة (A4)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsTrainerDispatchOpen(true)}
                    className="py-2.5 px-3.5 rounded-xl text-xs font-black bg-teal-600 hover:bg-teal-500 text-white transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>إرسال للمجموعات والأهالي</span>
                  </button>
                </div>

                {/* VIEW 1: LECTURE RECAP MANAGER */}
                {homeworkSubTab === 'recaps' && (
                  <LectureRecapManager
                    mode="trainer_admin"
                    currentGradeLevel={groups.find(g => g.id === selectedGroupId)?.name || 'الصف السادس الابتدائي (Grade 6 Languages) - دورة ICT 6'}
                    scopedGroups={groups}
                    scopedCourses={courses}
                    defaultTrainerId={trainer.id}
                    defaultTrainerName={trainer.name}
                  />
                )}

                {/* VIEW 3: NAGAH CUP LEADERBOARD */}
                {homeworkSubTab === 'nagah_cup' && (
                  <NagahCupLeaderboardPanel
                    groups={groups}
                    trainees={trainees}
                    canAward={true}
                    onShowToast={showToast}
                  />
                )}

                {/* VIEW 2: SUBMISSIONS CORRECTION */}
                {homeworkSubTab === 'submissions' && (
                  <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-sm backdrop-blur-md">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2 mb-4">
                      <BookOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                      <span>واجبات الطلاب المسلمة عبر البوابة</span>
                    </h3>

                    {homeworkSubmissions.length === 0 ? (
                      <div className="py-12 text-center text-slate-500 dark:text-slate-400 text-xs">
                        لم يقم أي طالب بتسليم واجبات جديدة حتى الآن.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {homeworkSubmissions.map((sub) => {
                        const student = trainees.find(t =>
                          t.id === sub.traineeId ||
                          t.id === sub.studentId ||
                          (t.code && sub.traineeCode && String(t.code).trim() === String(sub.traineeCode).trim())
                        );
                        const isDone = sub.status === 'graded' || sub.status === 'reviewed';

                        return (
                          <div
                            key={sub.id}
                            className="bg-slate-50/80 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-3 hover:border-indigo-400 dark:hover:border-indigo-500/50 transition-all shadow-xs"
                          >
                            <div className="space-y-2.5">
                              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800/80">
                                <div className="flex items-center gap-2">
                                  <span className="font-black text-xs text-slate-900 dark:text-slate-100">
                                    {student?.fullName || sub.traineeName || sub.studentName || 'طالب'}
                                  </span>
                                  {(student?.code || sub.traineeCode) && (
                                    <span className="text-[10px] text-slate-600 dark:text-slate-400 font-mono bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded-md border border-slate-200 dark:border-slate-800">
                                      #{student?.code || sub.traineeCode}
                                    </span>
                                  )}
                                </div>
                                <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                                  isDone
                                    ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-300 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
                                    : 'bg-amber-50 dark:bg-amber-500/10 border-amber-300 dark:border-amber-500/30 text-amber-700 dark:text-amber-400'
                                }`}>
                                  {isDone ? `تم التقييم (${sub.grade || 0}/100)` : 'في انتظار المراجعة'}
                                </span>
                              </div>

                              <div>
                                <h4 className="text-xs text-indigo-700 dark:text-indigo-300 font-bold flex items-center gap-1.5">
                                  <span>📝 {sub.taskTitle || sub.title || 'واجب المحاضرة'}</span>
                                </h4>
                                {sub.submittedAt && (
                                  <p className="text-[10px] text-slate-500 mt-0.5">
                                    {new Date(sub.submittedAt).toLocaleString('ar-EG')}
                                  </p>
                                )}
                              </div>

                              {(sub.studentNotes || sub.notes) && (
                                <p className="text-xs text-slate-800 dark:text-slate-300 bg-white dark:bg-slate-900/80 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800/80 leading-relaxed shadow-xs">
                                  <strong className="text-amber-700 dark:text-amber-400 block text-[10px] mb-0.5">ملاحظات وحل الطالب:</strong>
                                  {sub.studentNotes || sub.notes}
                                </p>
                              )}

                              {sub.codeSolution && (
                                <pre className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto max-h-32 dir-ltr shadow-xs">
                                  <code>{sub.codeSolution}</code>
                                </pre>
                              )}

                              {sub.generalFeedback && (
                                <div className="text-[11px] text-slate-700 dark:text-slate-300 bg-indigo-50/70 dark:bg-indigo-950/30 p-2.5 rounded-xl border border-indigo-200 dark:border-indigo-900/40 space-y-1">
                                  <span className="font-bold text-indigo-700 dark:text-indigo-400 block text-[10px]">تقرير الذكاء الاصطناعي:</span>
                                  <p className="leading-relaxed">{sub.generalFeedback}</p>
                                </div>
                              )}

                              {sub.mediaUrl && (
                                <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 max-h-48 bg-slate-100 dark:bg-black">
                                  <img src={sub.mediaUrl} alt="صورة الواجب" className="w-full h-full object-contain" />
                                </div>
                              )}
                            </div>

                            <button
                              onClick={() => handleOpenReviewHomework(sub)}
                              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-sm mt-2"
                            >
                              <Award className="w-4 h-4 text-amber-300" />
                              <span>{isDone ? 'تعديل التقييم والدرجات والنقاط' : 'اعتماد التقييم ورصد النقاط'}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

            {/* TAB 3: EXAM GRADES REMOVED -> HANDLED IN INTERACTIVE SESSIONS EXAM HUB */}

            {/* TAB 4: FINANCES, SUBSCRIPTION COLLECTION & REPORTS */}
            {activeTab === 'finances' && (
              <div className="space-y-5">
                {!isCollector && (
                  <div className="flex items-center gap-2 p-1.5 bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs print:hidden">
                    <button
                      type="button"
                      onClick={() => setFinancesSubTab('collections')}
                      className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                        financesSubTab === 'collections'
                          ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <DollarSign className="w-4 h-4" />
                      <span>تحصيل الاشتراكات وتقارير المدرب ({collectedPayments.length}) 💰</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFinancesSubTab('dues')}
                      className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                        financesSubTab === 'dues'
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <Award className="w-4 h-4" />
                      <span>المستحقات والتسويات المالية 💳</span>
                    </button>
                  </div>
                )}

                {(isCollector || financesSubTab === 'collections') && (
                  <TrainerCollectionCenter
                    trainer={trainer}
                    groups={groups}
                    courses={courses}
                    trainees={trainees}
                    collectedPayments={collectedPayments}
                    isCollector={isCollector}
                    allBranchPayments={allBranchPayments}
                    trainers={portalTrainers}
                    branches={portalBranches}
                    onShowToast={showToast}
                    onRefreshData={handleRefreshCurrentTrainer}
                    onOpenReceipt={(p) => setActiveReceiptPayment(p)}
                    onOpenCollectModal={(st) => {
                      setCollectModalTrainee(st || null);
                      setCollectModalOpen(true);
                    }}
                  />
                )}

                {!isCollector && financesSubTab === 'dues' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 text-center shadow-xs">
                        <span className="text-xs text-slate-500 dark:text-slate-400 block font-bold">إجمالي المستحقات</span>
                        <span className="text-xl font-black font-mono text-indigo-600 dark:text-indigo-400 mt-1 block">{trainer.totalEarnings || 0} ج.م</span>
                      </div>
                      <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 text-center shadow-xs">
                        <span className="text-xs text-slate-500 dark:text-slate-400 block font-bold">المنصرف لك</span>
                        <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1 block">{trainer.paidAmount || 0} ج.م</span>
                      </div>
                      <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 text-center shadow-xs">
                        <span className="text-xs text-slate-500 dark:text-slate-400 block font-bold">المتبقي للصرف</span>
                        <span className="text-xl font-black font-mono text-amber-600 dark:text-amber-400 mt-1 block">{trainer.remainingDues || 0} ج.م</span>
                      </div>
                    </div>

                    <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-sm backdrop-blur-md space-y-3">
                      <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <DollarSign className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                        <span>سجل التسويات والمدفوعات السابقة</span>
                      </h3>

                  {settlements.length === 0 ? (
                    <div className="py-8 text-center text-slate-500 dark:text-slate-400 text-xs">
                      لا توجد تسويات مالية سابقة مسجلة.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {settlements.map((s, idx) => (
                        <div key={idx} className="bg-slate-50/80 hover:bg-slate-100/80 dark:bg-slate-950/70 dark:hover:bg-slate-900 transition-colors border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-4 relative overflow-hidden shadow-xs">
                          <div className="absolute top-0 right-0 w-2 h-full bg-indigo-500"></div>
                          <div className="mr-3">
                            <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">{s.date || 'تاريخ التسوية'}</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 block mt-1">{s.notes || 'تسوية نقدية'}</span>
                            <span className="font-black font-mono text-emerald-600 dark:text-emerald-400 text-lg mt-2 block">{s.amount} ج.م</span>
                          </div>
                          
                          <button
                            onClick={async () => {
                              showToast('جاري استخراج سند الصرف المعتمد...', 'info');
                              const el = document.getElementById('voucher-' + idx);
                              if (el) {
                                el.style.display = 'block';
                                try {
                                  const canvas = await captureElementToCanvas(el, { scale: 2, backgroundColor: '#ffffff' });
                                  if (canvas) {
                                    const link = document.createElement('a');
                                    link.download = `Voucher-${idx}.png`;
                                    link.href = canvas.toDataURL('image/png');
                                    link.click();
                                    showToast('تم تحميل سند الصرف بنجاح', 'success');
                                  }
                                } catch (e) {
                                  showToast('فشل تصدير سند الصرف', 'error');
                                } finally {
                                  el.style.display = 'none';
                                }
                              }
                            }}
                            className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 font-bold rounded-lg transition-colors border border-indigo-200 dark:border-indigo-500/20 shadow-xs"
                          >
                            <Download className="w-4 h-4" />
                            تحميل سند صرف معتمد
                          </button>

                          {/* Hidden Voucher Element for Rendering */}
                          <div id={`voucher-${idx}`} style={{ display: 'none', position: 'absolute', top: '-9999px', left: '-9999px', width: '800px', background: 'white', padding: '40px', borderRadius: '16px', color: '#0f172a', direction: 'rtl', fontFamily: 'sans-serif' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #0f172a', paddingBottom: '20px', marginBottom: '20px' }}>
                              <div>
                                <h2 style={{ fontSize: '24px', fontWeight: '900', margin: '0' }}>مركز النجاح للتدريب والاستشارات</h2>
                                <p style={{ fontSize: '14px', color: '#475569', margin: '5px 0 0' }}>سند صرف مالي وإفادة (Payment Voucher)</p>
                              </div>
                              <div style={{ textAlign: 'left' }}>
                                <div style={{ fontSize: '16px', fontWeight: 'bold', background: '#e0e7ff', padding: '5px 10px', borderRadius: '6px', border: '1px solid #c7d2fe', color: '#4338ca' }}>VOUCHER-{idx+1}</div>
                                <div style={{ fontSize: '14px', color: '#64748b', marginTop: '5px' }}>{s.date || new Date().toISOString().split('T')[0]}</div>
                              </div>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '40px' }}>
                              <div>
                                <h4 style={{ color: '#64748b', margin: '0 0 5px' }}>يُصرف للسيد المدرب:</h4>
                                <p style={{ fontSize: '18px', fontWeight: 'bold', margin: '0' }}>{trainer.name}</p>
                              </div>
                              <div>
                                <h4 style={{ color: '#64748b', margin: '0 0 5px' }}>المبلغ المصروف:</h4>
                                <p style={{ fontSize: '24px', fontWeight: '900', margin: '0', color: '#059669', fontFamily: 'monospace' }}>{s.amount} ج.م</p>
                              </div>
                            </div>
                            <p style={{ color: '#334155', margin: '0 0 40px', background: '#f8fafc', padding: '15px', borderRadius: '8px' }}>
                              <strong>البيان: </strong> {s.notes || 'أتعاب تدريب وتسوية نقدية مستحقة'}
                            </p>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '1px solid #cbd5e1', paddingTop: '40px' }}>
                              <div>
                                <p style={{ color: '#64748b', margin: '0 0 10px' }}>الختم والتصديق الإلكتروني:</p>
                                <img src="/stamp.svg" alt="ختم" style={{ width: '120px', opacity: '0.8', mixBlendMode: 'multiply' }} />
                              </div>
                              <div style={{ textAlign: 'center' }}>
                                <p style={{ color: '#64748b', margin: '0 0 10px' }}>رمز التحقق (QR):</p>
                                <div style={{ border: '1px solid #cbd5e1', padding: '5px', borderRadius: '8px' }}>
                                  <LocalQrCode
                                    value={JSON.stringify({
                                      type: 'trainer_settlement_voucher',
                                      voucher: s.id || `VOUCHER-${idx + 1}`,
                                      trainer: trainer.name,
                                      trainerCode: trainer.code || trainer.id,
                                      amount: s.amount,
                                      date: s.date || new Date().toISOString().split('T')[0],
                                      notes: s.notes || 'أتعاب تدريب'
                                    })}
                                    size={120}
                                    alt="QR"
                                    className="w-20 h-20 bg-white"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 5: LECTURE SCHEDULE */}
            {activeTab === 'schedule' && (
              <div className="space-y-5">
                <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-sm backdrop-blur-md space-y-4">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    <span>جدول المجموعات والمحاضرات الأسبوعية</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {groups.map(g => (
                      <div key={g.id} className="bg-slate-50/80 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2 shadow-xs">
                        <h4 className="font-bold text-sm text-indigo-700 dark:text-indigo-300">{g.name}</h4>
                        <p className="text-xs text-slate-700 dark:text-slate-300">
                          الأيام: <span className="font-bold text-amber-600 dark:text-amber-400">{g.days?.join(' - ') || 'حسب الجدول'}</span>
                        </p>
                        <p className="text-xs text-slate-700 dark:text-slate-300">
                          الوقت: <span className="font-mono text-slate-900 dark:text-slate-200">{g.startTime} إلى {g.endTime}</span>
                        </p>
                        {Array.isArray(g.trainerNames) && g.trainerNames.length > 1 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">فريق التدريب:</span>
                            {g.trainerNames.map((tName, tIdx) => (
                              <span
                                key={`${g.id}-tr-${tIdx}`}
                                className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30"
                              >
                                {tName}
                              </span>
                            ))}
                          </div>
                        )}
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          عدد الطلاب المقيدين: <span className="font-bold text-emerald-600 dark:text-emerald-400">{trainees.filter(t => t.groupId === g.id).length}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <NightBeforeExamPlanner
                  groups={groups}
                  courses={courses}
                  schedules={groups.flatMap(g =>
                    (g.days || (g as any).scheduleDays || []).map((d: string) => ({
                      id: `${g.id}-${d}`,
                      branchId: g.branchId || 'branch-1',
                      groupId: g.id,
                      groupName: g.name,
                      courseName: courses.find(c => c.id === g.courseId)?.name || '',
                      trainerName: trainer.name,
                      roomName: (g as any).roomName || (g as any).hallName || 'معمل 1',
                      dayOfWeek: d,
                      startTime: g.startTime || '16:00',
                      endTime: g.endTime || '18:00'
                    }))
                  )}
                  trainees={trainees}
                  branchId={trainer.branchId}
                  onShowToast={showToast}
                  onScheduleApplied={() => handleRefreshCurrentTrainer()}
                />
              </div>
            )}

            {/* AI ASSISTANT TAB REMOVED FOR STREAMLINED WORKSPACE */}

            {/* TAB 2: AI PRESENTATION & KAHOOT & PRACTICAL ACTIVITIES GENERATOR */}
            {activeTab === 'ai_presentation' && (
              <AIPresentationGenerator
                trainer={trainer}
                groups={groups}
                courses={courses}
                onShowToast={(msg, type) => showToast(msg, type || 'info')}
              />
            )}

            {/* TAB: CREDENTIALS SETTINGS — Wide Horizontal Multi-Column Grid */}
            {activeTab === 'credentials' && (
              <div className="bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 max-w-5xl mx-auto space-y-5 shadow-sm backdrop-blur-md animate-fade-in">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-2xl bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 shrink-0">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">بيانات حسابي وتحديث كلمة السر</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">تعديل الاسم، الهاتف، الرقم القومي، البريد الإلكتروني، أو كلمة المرور الخاصة ببوابة المدرب.</p>
                    </div>
                  </div>
                  {trainer?.code && (
                    <span className="px-3 py-1 rounded-xl bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-500/30 text-sky-800 dark:text-sky-300 font-mono text-xs font-black">
                      كود الحساب: {trainer.code}
                    </span>
                  )}
                </div>

                <form onSubmit={handleUpdateCredentials} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">الاسم الكامل</label>
                      <input
                        type="text"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        required
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-500 outline-none shadow-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">رقم الهاتف الأساسي (للدخول)</label>
                      <input
                        type="text"
                        value={newPhone}
                        onChange={(e) => setNewPhone(e.target.value)}
                        required
                        dir="ltr"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 font-mono focus:border-emerald-500 outline-none shadow-xs text-right"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">الرقم القومي</label>
                      <input
                        type="text"
                        value={newNationalId}
                        onChange={(e) => setNewNationalId(e.target.value.replace(/[^\d]/g, '').slice(0, 14))}
                        placeholder="14 رقم قومي"
                        dir="ltr"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 font-mono focus:border-emerald-500 outline-none shadow-xs text-right"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">البريد الإلكتروني</label>
                      <input
                        type="email"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        dir="ltr"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-500 outline-none shadow-xs text-right"
                      />
                    </div>

                    <div className="sm:col-span-2 lg:col-span-2">
                      <label className="block text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-1.5">كلمة السر الجديدة (اتركها فارغة للإبقاء على الحالية)</label>
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <input
                          type="text"
                          autoComplete="new-password"
                          data-lpignore="true"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="أدخل كلمة مرور قوية لتغييرها..."
                          className="flex-1 bg-slate-50 dark:bg-slate-950 border border-emerald-400 dark:border-emerald-500/50 rounded-2xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white font-mono focus:border-emerald-500 outline-none shadow-xs [-webkit-text-security:disc]"
                        />
                        <button
                          type="submit"
                          disabled={isUpdatingCredentials}
                          className="sm:w-auto px-6 py-2.5 bg-gradient-to-r from-sky-600 to-emerald-600 hover:from-sky-500 hover:to-emerald-500 text-white font-black text-sm rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-60"
                        >
                          {isUpdatingCredentials ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              <span>جاري الحفظ...</span>
                            </>
                          ) : (
                            <>
                              <Save className="w-4 h-4" />
                              <span>حفظ التعديلات</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              </div>
            )}
            {activeTab === 'live_lecture' && (
              <LiveLectureStudio
                trainer={trainer}
                activeGroup={groups.find(g => g.id === selectedGroupId) || null}
                groups={groups}
                onShowToast={(msg, type) => showToast(msg, type || 'info')}
              />
            )}

            {/* TAB 7: ADVANCED AI EXAM MAKER & QUESTION BANK */}
            {activeTab === 'ai_exam_maker' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white/90 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    إعداد وطباعة مذكرات المراجعة المصورة A4 ونماذج الامتحانات الموحدة
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsBookletStudioOpen(true)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>فتح استوديو مذكرات المراجعة (A4)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsTrainerDispatchOpen(true)}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>إرسال للمجموعات والأهالي</span>
                    </button>
                  </div>
                </div>
                <AdvancedExamMaker
                  trainer={trainer}
                  groups={groups}
                  courses={courses}
                  onShowToast={(msg, type) => {
                    showToast(msg, type || 'info');
                    if (type === 'success' && trainer) {
                      loadTrainerData(trainer.id);
                    }
                  }}
                />
              </div>
            )}

            {/* TAB 8: AI SMART MESSAGING & AUTO-REPLY */}
            {activeTab === 'ai_messaging' && (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-white/90 dark:bg-slate-900/80 border border-emerald-300 dark:border-emerald-500/30 rounded-3xl p-5 sm:p-6 shadow-sm backdrop-blur-md space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-600/20 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/30 flex items-center justify-center">
                        <MessageSquare className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-black text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <span>الرد الآلي والتواصل الذكي مع الطلاب وأولياء الأمور</span>
                          <span className="text-[10px] bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold border border-emerald-300 dark:border-emerald-500/30">
                            واتساب فوري
                          </span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          صياغة رسائل تشجيعية، تنبيهات غياب، تذكير بالواجبات وإرسالها بضغطة زر
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Messaging Form */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">اختر الطالب:</label>
                      <select
                        value={replyStudentId}
                        onChange={(e) => setReplyStudentId(e.target.value)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500 font-bold shadow-xs"
                      >
                        <option value="">اختر طالباً من المجموعات...</option>
                        {trainees.map(t => (
                          <option key={t.id} value={t.id}>{t.fullName} ({t.code})</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">موضوع الرسالة والغرض منها:</label>
                      <select
                        value={replyTopicType}
                        onChange={(e) => setReplyTopicType(e.target.value)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500 font-bold shadow-xs"
                      >
                        <option value="homework_reminder">تذكير بتسليم الواجب المطلوب</option>
                        <option value="excellent_progress">تهنئة وتشجيع على التفوق والالتزام</option>
                        <option value="absent_alert">تنبيه بالغياب عن المحاضرة والاطمئنان عليه</option>
                        <option value="exam_preparation">توجيهات للاستعداد للاختبار القادم</option>
                        <option value="general_encouragement">رسالة تحفيزية عامة لتطوير المهارات</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">ملاحظات إضافية تريد تضمينها (اختياري):</label>
                      <input
                        type="text"
                        value={replyCustomNotes}
                        onChange={(e) => setReplyCustomNotes(e.target.value)}
                        placeholder="مثال: يرجى مراجعة الدرس الثاني وحل التمرين البرمجي رقم 4..."
                        className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500 shadow-xs"
                      />
                    </div>
                  </div>

                  <button
                    onClick={handleGenerateAIReply}
                    disabled={isGeneratingReply}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs shadow-xl shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                  >
                    {isGeneratingReply ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-white" />
                        <span>جاري صياغة الرسالة بأسلوب تربوي محفز...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-emerald-200" />
                        <span>صياغة الرسالة الذكية الآن ✨</span>
                      </>
                    )}
                  </button>

                  {/* Result Message Card */}
                  {replyResult && (
                    <div className="bg-slate-50 dark:bg-slate-950 border border-emerald-300 dark:border-emerald-500/40 rounded-2xl p-5 space-y-3 animate-fade-in shadow-xs">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>نص الرسالة المجهز للإرسال:</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(replyResult);
                              showToast('تم نسخ الرسالة بنجاح 📋', 'success');
                            }}
                            className="px-3 py-1 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center gap-1 transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>نسخ</span>
                          </button>
                        </div>
                      </div>

                      <div className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap font-sans bg-white dark:bg-slate-900/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800/60 shadow-xs">
                        {replyResult}
                      </div>

                      <button
                        onClick={handleSendWhatsAppReply}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all"
                      >
                        <Send className="w-4 h-4" />
                        <span>إرسال فوري عبر واتساب للرقم 📲</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Direct Admin ↔ Trainer Messaging Box (Zero Quota) */}
                {trainer && (() => {
                  const adminThreadMsgs = portalMessages
                    .filter((m: any) =>
                      m &&
                      !m.traineeId &&
                      (m.trainerId === trainer.id || m.recipientId === trainer.id || (m.senderRole === 'trainer' && m.trainerId === trainer.id))
                    )
                    .sort((a: any, b: any) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime());

                  return (
                    <div className="bg-white/90 dark:bg-slate-900/80 border border-amber-300 dark:border-amber-500/30 rounded-3xl p-5 shadow-sm backdrop-blur-md space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30 flex items-center justify-center">
                            <UserCheck className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="font-black text-sm text-slate-900 dark:text-slate-100">
                              مراسلة إدارة المركز مباشرة
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-slate-400">
                              تصل رسالتك لإشعارات الإدارة فوراً وتظهر ردود الإدارة هنا مباشرة
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/20">
                          {adminThreadMsgs.length} رسالة
                        </span>
                      </div>

                      {adminThreadMsgs.length > 0 ? (
                        <div className="max-h-56 overflow-y-auto space-y-2.5 p-2 bg-slate-50/80 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800">
                          {adminThreadMsgs.map((m: any, idx: number) => {
                            const isFromAdmin = m.senderRole === 'admin';
                            return (
                              <div
                                key={m.id || idx}
                                className={`flex flex-col max-w-[88%] ${isFromAdmin ? 'ml-auto items-start' : 'mr-auto items-end'}`}
                              >
                                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">
                                  {isFromAdmin ? (m.senderName || 'إدارة المركز') : 'أنت'}
                                </span>
                                <div
                                  className={`px-3 py-2 rounded-2xl text-xs leading-relaxed ${
                                    isFromAdmin
                                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-amber-200 dark:border-amber-500/30 rounded-tr-none'
                                      : 'bg-amber-600 text-white rounded-tl-none'
                                  }`}
                                >
                                  {m.message || m.content || ''}
                                </div>
                                <span className="text-[9px] text-slate-400 mt-0.5 font-mono">
                                  {m.createdAt ? new Date(m.createdAt).toLocaleString('ar-EG', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-center py-4 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/80 dark:bg-slate-950/60 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                          لا توجد رسائل متبادلة مع الإدارة بعد. أرسل أول رسالة أو ملاحظة بالأسفل.
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={adminMsgInput}
                          onChange={(e) => setAdminMsgInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && adminMsgInput.trim() && !isSendingAdminMsg) {
                              handleSendTrainerToAdmin();
                            }
                          }}
                          placeholder="اكتب رسالة أو طلب أو ملاحظة لإدارة المركز..."
                          className="flex-1 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                        />
                        <button
                          type="button"
                          onClick={handleSendTrainerToAdmin}
                          disabled={isSendingAdminMsg || !adminMsgInput.trim()}
                          className="px-4 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 transition-all shrink-0 cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                          <span>{isSendingAdminMsg ? 'جاري...' : 'إرسال للإدارة'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* Direct Student Inquiries & Interactive Chat Inbox */}
                <div className="bg-white/90 dark:bg-slate-900/80 border border-indigo-300 dark:border-indigo-500/30 rounded-3xl p-5 sm:p-6 shadow-sm backdrop-blur-md space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-600/20 text-indigo-700 dark:text-indigo-400 border border-indigo-300 dark:border-indigo-500/30 flex items-center justify-center">
                        <MessageSquare className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-black text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <span>صندوق استفسارات ومحادثات الطلاب مباشرة</span>
                          <span className="text-[10px] bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300 px-2 py-0.5 rounded-full font-bold border border-indigo-300 dark:border-indigo-500/30">
                            محادثة فورية live 🟢
                          </span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          الرد المباشر على أسئلة المتدربين لتظهر في بوابة الطالب فوراً
                        </p>
                      </div>
                    </div>
                  </div>

                  {portalMessages.length === 0 ? (
                    <div className="text-center py-8 text-slate-500 dark:text-slate-400 text-xs bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800">
                      لا توجد استفسارات أو رسائل جديدة حالياً.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 min-h-[380px]">
                      {/* Trainee Threads List */}
                      <div className="bg-slate-50/80 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 p-2 space-y-1 max-h-[420px] overflow-y-auto">
                        <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400 p-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                          <span>المحادثات النشطة ({trainees.length})</span>
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400">محدث الآن ⚡</span>
                        </div>
                        {trainees.map(t => {
                          const tMsgs = portalMessages.filter(m => 
                            m.traineeId === t.id || 
                            (m.traineeCode && m.traineeCode === t.code)
                          );
                          const unread = tMsgs.filter(m => m.senderRole === 'student' && !m.read).length;
                          const lastMsg = tMsgs[tMsgs.length - 1];
                          const isSelected = activeTrainerChatTraineeId === t.id || (!activeTrainerChatTraineeId && trainees[0]?.id === t.id);

                          return (
                            <button
                              key={t.id}
                              onClick={() => setActiveTrainerChatTraineeId(t.id)}
                              className={`w-full text-right p-3 rounded-xl transition-all flex items-start justify-between gap-2 border ${
                                isSelected 
                                  ? 'bg-indigo-50 dark:bg-indigo-600/20 border-indigo-300 dark:border-indigo-500/50 text-indigo-900 dark:text-white' 
                                  : 'bg-white dark:bg-slate-900/50 border-slate-200 dark:border-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-800 dark:text-slate-300'
                              }`}
                            >
                              <div className="truncate">
                                <div className="font-bold text-xs truncate flex items-center gap-1.5">
                                  <span>{t.fullName}</span>
                                  <span className="text-[10px] text-slate-500 dark:text-slate-400">({t.code})</span>
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-1">
                                  {lastMsg ? lastMsg.message : 'لا توجد رسائل سابقة'}
                                </div>
                              </div>
                              {unread > 0 && (
                                <span className="bg-amber-500 text-slate-950 font-black text-[10px] px-1.5 py-0.5 rounded-full shrink-0">
                                  {unread}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Chat Messages Panel */}
                      <div className="md:col-span-2 bg-slate-50/80 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between space-y-3">
                        {(() => {
                          const currentTraineeId = activeTrainerChatTraineeId || trainees[0]?.id;
                          const currentTrainee = trainees.find(t => t.id === currentTraineeId);
                          const currentMsgs = portalMessages.filter(m => 
                            m.traineeId === currentTraineeId || 
                            (m.traineeCode && currentTrainee && m.traineeCode === currentTrainee.code)
                          );

                          if (!currentTrainee) {
                            return (
                              <div className="text-center py-20 text-slate-500 text-xs">
                                اختر طالباً لعرض المحادثة
                              </div>
                            );
                          }

                          return (
                            <>
                              {/* Header */}
                              <div className="pb-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-300 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
                                    {currentTrainee.fullName[0]}
                                  </div>
                                  <div>
                                    <div className="font-bold text-xs text-slate-900 dark:text-slate-100">{currentTrainee.fullName}</div>
                                    <div className="text-[10px] text-slate-500 dark:text-slate-400">كود المتدرب: {currentTrainee.code} | {currentTrainee.courseName || 'الدورة البرمجية'}</div>
                                  </div>
                                </div>
                                <span className="text-[10px] bg-emerald-100 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/20 px-2 py-0.5 rounded-full">
                                  متصل بالمنصة 🟢
                                </span>
                              </div>

                              {/* Messages History */}
                              <div className="flex-1 max-h-[260px] overflow-y-auto space-y-3 p-2">
                                {currentMsgs.length === 0 ? (
                                  <div className="text-center py-10 text-slate-500 text-xs">
                                    لا توجد رسائل سابقة مع هذا الطالب.
                                  </div>
                                ) : (
                                  currentMsgs.map((m, idx) => {
                                    const isTrainerOrAdmin = m.senderRole === 'trainer' || m.senderRole === 'admin' || m.portalSource === 'trainer';
                                    return (
                                      <div
                                        key={m.id || idx}
                                        className={`flex flex-col max-w-[85%] ${
                                          isTrainerOrAdmin ? 'mr-auto items-end' : 'ml-auto items-start'
                                        }`}
                                      >
                                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-1 font-bold">
                                          {m.senderName || (isTrainerOrAdmin ? 'المدرب' : currentTrainee.fullName)}
                                        </div>
                                        <div
                                          className={`p-3 rounded-2xl text-xs leading-relaxed ${
                                            isTrainerOrAdmin
                                              ? 'bg-indigo-600 text-white rounded-tl-none'
                                              : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-tr-none border border-slate-200 dark:border-slate-700 shadow-xs'
                                          }`}
                                        >
                                          {m.message}
                                        </div>
                                        <div className="text-[9px] text-slate-500 mt-1">
                                          {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                      </div>
                                    );
                                  })
                                )}
                              </div>

                              {/* Reply Form */}
                              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
                                <input
                                  type="text"
                                  value={trainerReplyInput}
                                  onChange={(e) => setTrainerReplyInput(e.target.value)}
                                  placeholder={`اكتب ردك المباشر للطالب ${currentTrainee.fullName}...`}
                                  className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 shadow-xs"
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSendTrainerDirectReply(currentTrainee.id);
                                  }}
                                />
                                <button
                                  onClick={() => handleSendTrainerDirectReply(currentTrainee.id)}
                                  disabled={isSendingTrainerReply || !trainerReplyInput.trim()}
                                  className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 transition-all shadow-lg shadow-indigo-600/30"
                                >
                                  {isSendingTrainerReply ? (
                                    <RefreshCw className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <>
                                      <Send className="w-4 h-4" />
                                      <span>إرسال</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

              </div>
            </div>
          </div>
        )}

      </main>

      {/* HOMEWORK REVIEW MODAL */}
      {reviewModalSubmission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 dark:bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-6 text-slate-900 dark:text-slate-100 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-sm">تصحيح واجب: {reviewModalSubmission.studentName}</h3>
              <button onClick={() => setReviewModalSubmission(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">الدرجة المئوية (من 100):</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={reviewGrade}
                  onChange={(e) => setReviewGrade(Number(e.target.value))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-emerald-600 dark:text-emerald-400 focus:outline-none focus:border-indigo-500 font-mono shadow-xs"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">نجوم التميز والتشجيع (⭐):</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setReviewStars(s)}
                      className={`flex-1 py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1 cursor-pointer transition-all border ${
                        reviewStars >= s
                          ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-500/40 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <span>⭐</span>
                      <span>{s}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">النقاط الإضافية الممنوحة للطالب (مكافأة):</label>
                <input
                  type="number"
                  min="0"
                  value={reviewPoints}
                  onChange={(e) => setReviewPoints(Number(e.target.value))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-amber-600 dark:text-amber-400 focus:outline-none focus:border-indigo-500 font-mono shadow-xs"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">ملاحظات وتشجيع المدرب للطالب:</label>
                <textarea
                  rows={3}
                  value={reviewFeedback}
                  onChange={(e) => setReviewFeedback(e.target.value)}
                  placeholder="اكتب ملاحظاتك التشجيعية وتوجيهاتك للطالب..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 shadow-xs"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewModalSubmission(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold text-xs cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleSaveHomeworkReview}
                disabled={isSavingReview}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow flex items-center gap-1.5 cursor-pointer"
              >
                {isSavingReview ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>اعتماد التقييم والنقاط</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Forgot Password Modal */}
      {isForgotPasswordOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 dark:bg-slate-950/80 backdrop-blur-md">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 max-w-md w-full max-h-[90dvh] overflow-y-auto space-y-4 shadow-2xl text-slate-900 dark:text-slate-100 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-sm">
                <Lock className="w-5 h-5" />
                <h3>استرجاع كلمة السر لبوابة المدرب</h3>
              </div>
              <button
                onClick={() => setIsForgotPasswordOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <p>
                إذا نسيت كلمة المرور الخاصة ببوابتك، يمكنك استرجاعها مباشرة عبر التواصل مع <strong>إدارة مركز النجاح</strong>.
              </p>
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-500/30 rounded-2xl space-y-1">
                <span className="font-bold text-indigo-700 dark:text-indigo-300 block">💡 الدخول لأول مرة:</span>
                <p className="text-slate-700 dark:text-slate-300">
                  إذا لم تقم بتعيين كلمة سر من قبل، أدخل رقم هاتفك المسجل في خانة كلمة المرور، وسيُطلب منك إنشاء كلمة سر جديدة فوراً.
                </p>
              </div>
              <p>
                في حال نسيان كلمة المرور المخصصة، يقوم المسؤول بإعادة تعيينها فوراً من شاشة إدارة المدربين بالإدارة.
              </p>
            </div>
            <button
              onClick={() => setIsForgotPasswordOpen(false)}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs transition-colors cursor-pointer"
            >
              إغلاق النافذة
            </button>
          </div>
        </div>
      )}

      {/* Mandatory First-Login Change Password Modal */}
      {trainer && mustChangePasswordOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="bg-white dark:bg-slate-900 border-2 border-amber-500/50 rounded-3xl p-6 max-w-md w-full max-h-[90dvh] overflow-y-auto space-y-4 shadow-2xl text-slate-900 dark:text-slate-100 animate-fade-in">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-200 dark:border-slate-800 text-amber-600 dark:text-amber-400 font-black text-sm">
              <Lock className="w-5 h-5" />
              <h3>تأمين الحساب وتعيين كلمة مرور جديدة (إلزامي)</h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              مرحباً <strong>{trainer.name}</strong>! هذه هي المرة الأولى لدخولك، لحماية بيانات مجموعاتك وطلابك يرجى تعيين كلمة مرور خاصة بك بدلاً من رقم الهاتف.
            </p>
            {forcePasswordError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold">
                {forcePasswordError}
              </div>
            )}
            <form onSubmit={handleForcedPasswordSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">كلمة المرور الجديدة (4 أحرف على الأقل) *</label>
                <input
                  type="password"
                  required
                  value={forceNewPassword}
                  onChange={(e) => setForceNewPassword(e.target.value)}
                  placeholder="أدخل كلمة المرور الجديدة..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">تأكيد كلمة المرور الجديدة *</label>
                <input
                  type="password"
                  required
                  value={forceConfirmPassword}
                  onChange={(e) => setForceConfirmPassword(e.target.value)}
                  placeholder="أعد كتابة كلمة المرور الجديدة..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={isSavingForcedPassword}
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg cursor-pointer"
                >
                  {isSavingForcedPassword ? 'جاري الحفظ...' : 'حفظ كلمة المرور والدخول للبوابة'}
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs cursor-pointer"
                >
                  خروج
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Isolated Student Academic Profile Modal */}
      {trainer && (
        <TrainerStudentProfileModal
          isOpen={Boolean(profileModalTrainee)}
          onClose={() => setProfileModalTrainee(null)}
          trainerId={trainer.id}
          trainerName={trainer.name}
          trainee={profileModalTrainee}
          onShowToast={showToast}
        />
      )}

      {trainer && (
        <TrainerAddStudentModal
          isOpen={isAddStudentModalOpen}
          onClose={() => setIsAddStudentModalOpen(false)}
          trainer={trainer}
          groups={groups}
          defaultGroupId={addStudentDefaultGroupId}
          onStudentAdded={(newTrainee) => {
            setTrainees(prev => [newTrainee, ...prev.filter(t => t.id !== newTrainee.id)]);
            loadTrainerData(trainer.id);
          }}
          onShowToast={showToast}
        />
      )}

      {trainer && (
        <TrainerAddGroupModal
          isOpen={isAddGroupModalOpen}
          onClose={() => setIsAddGroupModalOpen(false)}
          trainer={trainer}
          allCoursesCatalog={allCoursesCatalog}
          programs={allPrograms}
          branches={portalBranches}
          existingGroups={groups}
          onGroupCreated={({ group, course }) => {
            setGroups(prev => [group, ...prev.filter(g => g.id !== group.id)]);
            if (course) {
              setCourses(prev => [course, ...prev.filter(c => c.id !== course.id)]);
              setAllCoursesCatalog(prev => [course, ...prev.filter(c => c.id !== course.id)]);
            }
            setSelectedGroupId(group.id);
            loadTrainerData(trainer.id);
          }}
          onShowToast={showToast}
        />
      )}

      {isPortalLinksModalOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fade-in"
          dir="rtl"
          onClick={() => setIsPortalLinksModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-5 shadow-2xl space-y-4 text-slate-900 dark:text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                  <Link2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black">روابط البوابات السريعة والمشاركة</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    انسخ الرابط أو أرسله مباشرة عبر واتساب للطلاب وأولياء الأمور
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPortalLinksModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              {[
                { label: 'بوابة الطلاب (الواجبات والاختبارات والشهادات)', path: '/?view=student-portal' },
                { label: 'بوابة ولي الأمر (متابعة الحضور والمستوى)', path: '/?view=parent-portal' },
                { label: 'استمارة تسجيل طالب جديد بالمركز', path: '/?view=register' },
                { label: 'شاشة معمل الطالب المباشرة (Kiosk)', path: '/?view=kiosk' },
                { label: 'ساحة مسابقة نجاح هوت الحية (NagahHoot)', path: '/?view=nagahhoot' },
                { label: 'بوابة المدرب والمحاسب', path: '/?view=trainer_portal' }
              ].map((item) => {
                const fullUrl = `${window.location.origin}${item.path}`;
                return (
                  <div
                    key={item.path}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white truncate">{item.label}</div>
                      <div className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 truncate mt-0.5" dir="ltr">
                        {fullUrl}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(fullUrl);
                          showToast(`تم نسخ: ${item.label}`, 'success');
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1 cursor-pointer"
                        title="نسخ الرابط"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const msg = `${item.label}\n${fullUrl}`;
                          const a = document.createElement('a');
                          a.href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
                          a.target = '_blank';
                          a.rel = 'noopener noreferrer';
                          document.body.appendChild(a);
                          a.click();
                          document.body.removeChild(a);
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1 cursor-pointer"
                        title="مشاركة عبر واتساب"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>واتساب</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <TrainerPasscodeModal
        isOpen={isPasscodeModalOpen}
        onClose={() => setIsPasscodeModalOpen(false)}
        onSuccess={() => {
          setIsPasscodeUnlocked(true);
          setIsPasscodeModalOpen(false);
        }}
      />

      {trainer && (
        <TrainerCollectSubscriptionModal
          isOpen={collectModalOpen}
          onClose={() => {
            setCollectModalOpen(false);
            setCollectModalTrainee(null);
          }}
          trainer={trainer}
          groups={groups}
          courses={courses}
          trainees={trainees}
          preselectedTrainee={collectModalTrainee}
          onShowToast={showToast}
          onCollected={(payment, updatedTrainee, openReceipt) => {
            setCollectedPayments(prev => [payment, ...prev.filter(p => p.id !== payment.id)]);
            setAllBranchPayments(prev => [payment, ...prev.filter(p => p.id !== payment.id)]);
            if (updatedTrainee) {
              setTrainees(prev =>
                prev.map(t => (t.id === updatedTrainee.id ? { ...t, ...updatedTrainee } : t))
              );
            }
            if (openReceipt) {
              setActiveReceiptPayment(payment);
            }
          }}
        />
      )}

      {activeReceiptPayment && (
        <OfficialReceiptModal
          isOpen={Boolean(activeReceiptPayment)}
          onClose={() => setActiveReceiptPayment(null)}
          payment={activeReceiptPayment}
          trainerName={trainer?.name}
          trainerCode={trainer?.code}
          centerSettings={portalSettings}
          allowDelete={false}
        />
      )}

      <CelebrationBalloonsOverlay isActive={false} />

      <PlatformGuideModal
        isOpen={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        initialRole={
          !trainer && !isPasscodeUnlocked
            ? 'student'
            : trainer && isCollector
            ? 'collector'
            : 'trainer'
        }
        allowedRoles={
          !trainer && !isPasscodeUnlocked
            ? ['student', 'parent']
            : trainer && isCollector
            ? ['collector', 'student', 'parent']
            : ['trainer', 'student', 'parent', 'collector']
        }
        liveSnapshot={{
          centerName: portalSettings?.centerName,
          centerSubtitle: portalSettings?.centerSubtitle,
          phone: portalSettings?.phone,
          vodafoneCash: portalSettings?.vodafoneCash,
          instapay: portalSettings?.instapay,
          logoUrl: portalSettings?.logoUrl
        }}
      />

      <RevisionBookletStudioModal
        isOpen={isBookletStudioOpen}
        onClose={() => setIsBookletStudioOpen(false)}
        centerName={portalSettings?.centerName}
        logoUrl={portalSettings?.logoUrl}
      />

      {trainer && (
        <SmartGroupDispatchModal
          isOpen={isTrainerDispatchOpen}
          onClose={() => setIsTrainerDispatchOpen(false)}
          title={groups.find(g => g.id === selectedGroupId)?.name || 'مراجعة واختبارات المجموعات'}
          subtitle={`المدرب: ${trainer.name}`}
          description="رسالة متابعة وتنبيه بالمراجعات والاختبارات والمذكرات الجاهزة عبر بوابة الطالب وولي الأمر."
          typeLabel="مذكرة مراجعة"
          groups={groups}
          trainees={trainees}
          initialSelectedGroupIds={selectedGroupId ? [selectedGroupId] : groups.map(g => g.id)}
          centerName={portalSettings?.centerName}
          onShowToast={showToast}
        />
      )}

      {trainer && !isCollector && (
        <SubstituteTrainerModal
          isOpen={isSubstituteModalOpen}
          onClose={() => setIsSubstituteModalOpen(false)}
          trainers={allTrainersCatalog}
          groups={groups.filter(g => !substituteGroupMeta[g.id])}
          mode="trainer"
          actingTrainerId={trainer.id}
          actingTrainerName={trainer.name}
          customAuthHeaders={getTrainerAuthHeaders(true)}
          onShowToast={showToast}
          onChanged={() => loadTrainerData(trainer.id)}
        />
      )}

      <LabAgentInstallerModal
        isOpen={isLabInstallerModalOpen}
        onClose={() => setIsLabInstallerModalOpen(false)}
        isAuthorizedAdmin={isAuthorizedAdminForInstaller}
      />

      <MobileShortcutPromptModal
        isOpen={showMobileShortcutModal}
        onClose={() => setShowMobileShortcutModal(false)}
        title="اختصار بوابة المدرب والمحاسب على الهاتف"
        subtitle="دخول مباشر من الشاشة الرئيسية مع اختيار وضع محلي / سحابي / مزدوج"
        showConnectionModes={true}
      />

      <AppDownloadPopupModal
        isOpen={isTrDownloadModalOpen}
        onClose={() => setIsTrDownloadModalOpen(false)}
        appKey="nagah_tr"
        extraFooter={
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>للمحاسب على الهاتف: يعمل مباشرة من المتصفح دون تثبيت.</span>
            {isAuthorizedAdminForInstaller && (
              <button
                type="button"
                onClick={() => {
                  setIsTrDownloadModalOpen(false);
                  setIsLabInstallerModalOpen(true);
                }}
                className="text-indigo-600 dark:text-indigo-400 font-black hover:underline cursor-pointer shrink-0"
              >
                عرض حزم المعمل الأخرى
              </button>
            )}
          </div>
        }
      />

      {/* Capture & Celebrate Lecture Winners Modal */}
      {showTrainerWinnersModal && trainer && !isCollector && (
        <CaptureWinnersModal
          isOpen={showTrainerWinnersModal}
          onClose={() => setShowTrainerWinnersModal(false)}
          candidates={trainees.map((t) => ({
            id: t.id,
            name: t.fullName || (t as any).name || 'طالب',
            code: t.code,
            groupId: t.groupId,
            groupName: groups.find((g) => g.id === t.groupId)?.name
          }))}
          groups={groups.map((g) => ({ id: g.id, name: g.name }))}
          defaultGroupId={selectedGroupId || ''}
          onToast={(msg, type) => showToast(msg, type === 'warning' ? 'info' : type)}
          onPublished={() => {
            setShowTrainerWinnersModal(false);
            setActiveTab('nagah_book');
          }}
        />
      )}

      {/* Mobile Bottom Navigation Bar for Trainer / Collector */}
      {trainer && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 border-t border-slate-200 dark:border-slate-800 backdrop-blur-xl flex justify-around py-1.5 px-1 shadow-lg md:hidden safe-bottom select-none">
          {!isCollector ? (
            <button
              type="button"
              onClick={() => setActiveTab('interactive_sessions')}
              className={`flex flex-col items-center gap-0.5 flex-1 py-1 cursor-pointer ${activeTab === 'interactive_sessions' ? 'text-indigo-600 dark:text-indigo-400 font-black' : 'text-slate-500 dark:text-slate-400'}`}
            >
              <Zap className="w-4 h-4" />
              <span className="text-[10px]">القاعة</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('finances')}
              className={`flex flex-col items-center gap-0.5 flex-1 py-1 cursor-pointer ${activeTab === 'finances' ? 'text-emerald-600 dark:text-emerald-400 font-black' : 'text-slate-500 dark:text-slate-400'}`}
            >
              <DollarSign className="w-4 h-4" />
              <span className="text-[10px]">المالية</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('nagah_book')}
            className={`flex flex-col items-center gap-0.5 flex-1 py-1 cursor-pointer ${activeTab === 'nagah_book' ? 'text-emerald-600 dark:text-emerald-400 font-black' : 'text-slate-500 dark:text-slate-400'}`}
          >
            <Globe className="w-4 h-4" />
            <span className="text-[10px]">النجاح بوك</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('groups')}
            className={`flex flex-col items-center gap-0.5 flex-1 py-1 cursor-pointer ${activeTab === 'groups' ? 'text-indigo-600 dark:text-indigo-400 font-black' : 'text-slate-500 dark:text-slate-400'}`}
          >
            <Users className="w-4 h-4" />
            <span className="text-[10px]">المجموعات</span>
          </button>
          {!isCollector && (
            <button
              type="button"
              onClick={() => setActiveTab('finances')}
              className={`flex flex-col items-center gap-0.5 flex-1 py-1 cursor-pointer ${activeTab === 'finances' ? 'text-amber-600 dark:text-amber-400 font-black' : 'text-slate-500 dark:text-slate-400'}`}
            >
              <DollarSign className="w-4 h-4" />
              <span className="text-[10px]">المالية</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('credentials')}
            className={`flex flex-col items-center gap-0.5 flex-1 py-1 cursor-pointer ${activeTab === 'credentials' ? 'text-indigo-600 dark:text-indigo-400 font-black' : 'text-slate-500 dark:text-slate-400'}`}
          >
            <Smartphone className="w-4 h-4" />
            <span className="text-[10px]">حسابي</span>
          </button>
        </div>
      )}

    </div>
  );
};
