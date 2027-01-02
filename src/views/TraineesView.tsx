import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { downloadSingleSheetExcel, readExcelFileSheets } from '../utils/excelHelper';
import { useCenter, deduplicateTraineeList } from '../context/CenterContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { DuplicatesAuditModal } from '../components/DuplicatesAuditModal';
import { LectureExcellenceCertificateModal } from '../components/LectureExcellenceCertificateModal';
import { PaymentVoucherModal } from '../components/trainees/PaymentVoucherModal';
import { TraineeCodeAuditModal } from '../components/trainees/TraineeCodeAuditModal';
import { StudentFlashDriveModal } from '../components/trainees/StudentFlashDriveModal';
import { getPublicBaseUrl } from '../utils/urlHelper';
import {
  getVodafoneCashUssdCode,
  executeVodafoneCashPayment,
  executeInstaPayPayment,
  getTraineePaymentStatusInfo,
  isPaymentReminderWindow,
  isTraineeUnpaid,
  parseYearMonthKey,
  formatYearMonthName,
  enumerateYearMonthKeys,
  formatArabicDateWithDay,
  getTraineeMonthlyLedger,
  getActiveBillingMonthKey,
  getEndOfTargetMonthIso,
  calculateProratedFirstMonthFee,
  getTraineeStopCutoffMonthKey
} from '../utils/paymentUtils';

const GRADE_OPTIONS = [
  'الصف الرابع الابتدائي',
  'الصف الخامس الابتدائي',
  'الصف السادس الابتدائي',
  'الصف الأول الإعدادي',
  'الصف الثاني الإعدادي',
  'الصف الثالث الإعدادي',
  'الصف الأول الثانوي',
  'الصف الثاني الثانوي',
  'الصف الثالث الثانوي'
];
import {
  Users,
  UserPlus,
  Search,
  Filter,
  FileSpreadsheet,
  Download,
  Upload,
  Printer,
  Edit,
  Trash2,
  Phone,
  CreditCard,
  MessageSquare,
  Star,
  CheckCircle,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  XCircle,
  Clock,
  Eye,
  X,
  FileText,
  Building,
  BookOpen,
  Sparkles,
  Shield,
  ShieldAlert,
  Camera,
  Hash,
  User,
  MapPin,
  Calendar,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Plus,
  Minus,
  Award,
  CheckSquare,
  Square,
  Send,
  ShieldCheck,
  Heart,
  UserCheck,
  Zap,
  Link as LinkIcon,
  GraduationCap,
  Wand2,
  Share2,
  RefreshCw,
  Database,
  Check,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Lock,
  KeyRound,
  HardDrive,
  QrCode
 } from 'lucide-react';
import { Trainee, Course, Group, Trainer, Branch, PaymentMethod } from '../types';
import { StudentPhotoCropperModal } from '../components/StudentPhotoCropperModal';
import { WhatsAppShareModal, ShareRegistrationModal } from '../components/WhatsAppShareModal';
import { AIHomeworkScannerModal } from '../components/AIHomeworkScannerModal';
import { StudentPromotionModal } from '../components/StudentPromotionModal';
import { TraineeDigitalCardModal } from '../components/TraineeDigitalCardModal';
import { StudentCardsBroadcastModal } from '../components/StudentCardsBroadcastModal';
import { GoogleSheetsHubModal } from '../components/GoogleSheetsHubModal';
import { GoogleSheetsService } from '../services/googleSheets';
import { GoogleFormsImportModal } from '../components/GoogleFormsImportModal';
import { GoogleDriveService } from '../services/googleDrive';
import { resolveTraineePhotoUrl } from '../utils/googleDriveHelper';
import { collectBrowserCachedTraineePhotos } from '../utils/centerLogo';
import { BarcodeAttendanceScannerModal } from '../components/BarcodeAttendanceScannerModal';
import {
  buildSingleStudentExportPayload,
  encryptStudentUsbBundle,
  saveEncryptedStudentUsbFile
} from '../utils/studentUsbExport';
import { buildStructuredGroupOptgroups } from '../utils/groupHierarchy';

const getTraineePhoto = (t: any): string => {
  if (!t) return '';
  if (t.photoDriveFileId && typeof t.photoDriveFileId === 'string' && t.photoDriveFileId.trim().length > 0) {
    return resolveTraineePhotoUrl(t.photoUrl, t.photoDriveFileId);
  }
  const cached = (t.id ? localStorage.getItem('student_session_photo_' + t.id) : null) || 
                 (t.code ? localStorage.getItem('student_session_photo_' + t.code) : null) || 
                 (t.nationalId ? localStorage.getItem('student_session_photo_' + t.nationalId) : null);
  if (cached && cached.trim().length > 0) return cached.trim();
  if (t.photoUrl && typeof t.photoUrl === 'string' && t.photoUrl.trim().length > 0) return resolveTraineePhotoUrl(t.photoUrl.trim());
  if (t.photo && typeof t.photo === 'string' && t.photo.trim().length > 0) return resolveTraineePhotoUrl(t.photo.trim());
  return '';
};

export const TraineesView: React.FC = () => {
  const { 
    branches, 
    activeBranchId, 
    showToast, 
    setPrintData, 
    refreshKey, 
    settings,
    trainees,
    setTrainees,
    courses,
    setCourses,
    groups,
    setGroups,
    trainers,
    setTrainers,
    isLoadingData: isGlobalLoading,
    refreshCoreData,
    addPointsOptimistic
  } = useCenter();
  const { user } = useAuth();

  const [isLoading, setIsLoading] = useState(false);
  const [isAddingTrainee, setIsAddingTrainee] = useState(false);
  const [isEditingTrainee, setIsEditingTrainee] = useState(false);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [activeTrainee, setActiveTrainee] = useState<Trainee | null>(null);
  const [traineeProfileData, setTraineeProfileData] = useState<any>(null);

  // View Mode: Table or Student Cards (Auto-adaptive default on mobile)
  const [viewMode, setViewMode] = useState<'table' | 'cards'>(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      return 'cards';
    }
    return 'table';
  });
  const [selectedTraineeIds, setSelectedTraineeIds] = useState<string[]>([]);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [isMobileToolsDrawerOpen, setIsMobileToolsDrawerOpen] = useState(false);

  // Auto switch to cards if window resizes to mobile
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setViewMode(prev => (prev === 'table' ? 'cards' : prev));
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Real-time synchronization when attendance changes anywhere in the platform
  useEffect(() => {
    const handleAttSync = () => {
      loadData();
      if (activeTrainee?.id) {
        api.getTraineeDetails(activeTrainee.id).then(details => {
          if (details) setTraineeProfileData(details);
        }).catch(() => {});
      }
    };
    window.addEventListener('nagah_attendance_updated', handleAttSync);
    return () => window.removeEventListener('nagah_attendance_updated', handleAttSync);
  }, [activeTrainee?.id]);

  // Listen to nagah_photo_updated and fetch fresh trainees on mount
  useEffect(() => {
    const handlePhotoSync = (e: any) => {
      const { traineeId, code, photoUrl } = e.detail || {};
      if (!photoUrl) return;
      setTrainees(prev => prev.map(t => {
        if (t.id === traineeId || (code && t.code === code) || (traineeId && t.code === traineeId)) {
          return { ...t, photoUrl, photo: photoUrl };
        }
        return t;
      }));
    };

    window.addEventListener('nagah_photo_updated', handlePhotoSync);

    return () => {
      window.removeEventListener('nagah_photo_updated', handlePhotoSync);
    };
  }, []);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [selectedCourse, setSelectedCourse] = useState<string>('all');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [selectedTrainer, setSelectedTrainer] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('created_desc');

  // Smart Cascading Options (الترابط الشلالي الذكي: الفرع -> الدورة -> المجموعة)
  const availableFilterCourses = React.useMemo(() => {
    if (!selectedBranch || selectedBranch === 'all') return courses;
    return courses.filter(c => !c.branchId || c.branchId === selectedBranch || (c as any).branch_id === selectedBranch);
  }, [courses, selectedBranch]);

  const availableFilterGroups = React.useMemo(() => {
    return groups.filter(g => {
      const matchB = !selectedBranch || selectedBranch === 'all' || !g.branchId || g.branchId === selectedBranch;
      const matchC = !selectedCourse || selectedCourse === 'all' || g.courseId === selectedCourse;
      return matchB && matchC;
    });
  }, [groups, selectedBranch, selectedCourse]);

  // Reset dependent filters when parent filter changes
  useEffect(() => {
    if (selectedCourse !== 'all' && !availableFilterCourses.some(c => c.id === selectedCourse)) {
      setSelectedCourse('all');
    }
  }, [selectedBranch, availableFilterCourses, selectedCourse]);

  useEffect(() => {
    if (selectedGroup !== 'all' && !availableFilterGroups.some(g => g.id === selectedGroup)) {
      setSelectedGroup('all');
    }
  }, [selectedBranch, selectedCourse, availableFilterGroups, selectedGroup]);

  const matchBranch = (traineeBranchId: string | undefined | null, targetBranchId: string, allBranches: Branch[]) => {
    if (!targetBranchId || targetBranchId === 'all') return true;
    if (!traineeBranchId) return true;
    if (traineeBranchId === targetBranchId) return true;

    const normalize = (id: string) => {
      const s = String(id || '').trim().toLowerCase();
      if (s === 'branch-1' || s === 'nagah-main' || s === 'main' || s === 'فرع النجاح الرئيسي') return 'branch-main';
      if (s === 'branch-2' || s === 'badr-branch' || s === 'فرع بدر التكنولوجي') return 'branch-badr';
      return s;
    };

    if (normalize(traineeBranchId) === normalize(targetBranchId)) return true;

    const targetBranch = (allBranches || []).find(b => b.id === targetBranchId || b.branchId === targetBranchId || b.name === targetBranchId);
    const traineeBranch = (allBranches || []).find(b => b.id === traineeBranchId || b.branchId === traineeBranchId || b.name === traineeBranchId);

    if (targetBranch && traineeBranch) {
      if (targetBranch.id === traineeBranch.id || targetBranch.branchId === traineeBranch.branchId || targetBranch.name === traineeBranch.name) {
        return true;
      }
    }

    if (targetBranch && (targetBranch.id === traineeBranchId || targetBranch.branchId === traineeBranchId || targetBranch.name === traineeBranchId)) {
      return true;
    }

    return false;
  };

  const filteredTrainees = React.useMemo(() => {
    let result = (Array.isArray(trainees) ? trainees : []).filter((t) => {
      if (selectedBranch && selectedBranch !== 'all') {
        const traineeBranch = t.branchId || (t as any).branch_id || (t as any).branchCode;
        if (!matchBranch(traineeBranch, selectedBranch, branches)) {
          return false;
        }
      }
      if (selectedCourse && selectedCourse !== 'all' && t.courseId !== selectedCourse) {
        if (!t.courseIds || !t.courseIds.includes(selectedCourse)) {
          return false;
        }
      }
      if (selectedGroup && selectedGroup !== 'all' && t.groupId !== selectedGroup) {
        return false;
      }
      if (selectedTrainer && selectedTrainer !== 'all' && t.trainerId !== selectedTrainer) {
        return false;
      }
      if (selectedStatus && selectedStatus !== 'all' && t.status !== selectedStatus) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const match = (t.fullName && t.fullName.toLowerCase().includes(q)) ||
          (t.code && String(t.code).toLowerCase().includes(q)) ||
          (t.phone && t.phone.includes(q)) ||
          (t.parentPhone && t.parentPhone.includes(q));
        if (!match) return false;
      }
      if (selectedPaymentStatus === 'reminder_window') {
        return isPaymentReminderWindow() && isTraineeUnpaid(t);
      }
      if (selectedPaymentStatus === 'unpaid') {
        return isTraineeUnpaid(t);
      }
      if (selectedPaymentStatus === 'paid') {
        return !t.isExempt && !isTraineeUnpaid(t);
      }
      if (selectedPaymentStatus === 'exempt') {
        return t.isExempt === true;
      }
      return true;
    });

    result.sort((a, b) => {
      switch (sortBy) {
        case 'name_asc':
          return (a.fullName || '').localeCompare(b.fullName || '');
        case 'name_desc':
          return (b.fullName || '').localeCompare(a.fullName || '');
        case 'code_asc':
          return String(a.code || '').localeCompare(String(b.code || ''));
        case 'code_desc':
          return String(b.code || '').localeCompare(String(a.code || ''));
        case 'points_desc':
          return (b.totalPoints || 0) - (a.totalPoints || 0);
        case 'points_asc':
          return (a.totalPoints || 0) - (b.totalPoints || 0);
        case 'debt_desc':
          return (Number(b.remainingAmount) || 0) - (Number(a.remainingAmount) || 0);
        case 'debt_asc':
          return (Number(a.remainingAmount) || 0) - (Number(b.remainingAmount) || 0);
        case 'created_asc':
        case 'created_desc':
        default: {
          const getAddedTs = (tr: any) => {
            const c = tr?.createdAt ? new Date(tr.createdAt).getTime() : 0;
            if (c && !Number.isNaN(c)) return c;
            const idMatch = String(tr?.id || '').match(/\d{13}/);
            if (idMatch) return Number(idMatch[0]);
            const r = tr?.registrationDate ? new Date(tr.registrationDate).getTime() : 0;
            return r && !Number.isNaN(r) ? r : 0;
          };
          return sortBy === 'created_asc'
            ? getAddedTs(a) - getAddedTs(b)
            : getAddedTs(b) - getAddedTs(a);
        }
      }
    });

    return result;
  }, [trainees, selectedBranch, selectedCourse, selectedGroup, selectedTrainer, selectedStatus, selectedPaymentStatus, searchQuery, sortBy]);

  // Pagination State for instant rendering without freezing UI
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(30);

  // Reset to page 1 whenever filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedBranch, selectedCourse, selectedGroup, selectedTrainer, selectedStatus, selectedPaymentStatus, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredTrainees.length / (pageSize || 30)));
  const paginatedTrainees = React.useMemo(() => {
    if (pageSize >= 9999) return filteredTrainees;
    const start = (currentPage - 1) * pageSize;
    return filteredTrainees.slice(start, start + pageSize);
  }, [filteredTrainees, currentPage, pageSize]);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileTab, setProfileTab] = useState<'finance' | 'attendance' | 'points' | 'guidance' | 'vault' | 'certificates'>('finance');
  const [isAwardModalOpenForTrainee, setIsAwardModalOpenForTrainee] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isFormsImportModalOpen, setIsFormsImportModalOpen] = useState(false);
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [isStarModalOpen, setIsStarModalOpen] = useState(false);
  const [isSyncingBatch, setIsSyncingBatch] = useState(false);
  const [syncBatchResultModal, setSyncBatchResultModal] = useState<any>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isAiScannerModalOpen, setIsAiScannerModalOpen] = useState(false);
  const [scannerTraineeId, setScannerTraineeId] = useState<string | undefined>(undefined);
  const [isPromotionModalOpen, setIsPromotionModalOpen] = useState(false);
  const [selectedDigitalCardTrainee, setSelectedDigitalCardTrainee] = useState<Trainee | null>(null);
  const [isBarcodeScannerOpen, setIsBarcodeScannerOpen] = useState(false);
  const [isFlashDriveModalOpen, setIsFlashDriveModalOpen] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [codeRegenNotice, setCodeRegenNotice] = useState<string | null>(null);
  const [isGeneratingPortalOtp, setIsGeneratingPortalOtp] = useState<'student' | 'parent' | null>(null);
  const [portalOtpResult, setPortalOtpResult] = useState<{ otp: string; expiresInMinutes: number; portalType: 'student' | 'parent'; whatsappUrl: string } | null>(null);
  const [usbExportOpen, setUsbExportOpen] = useState(false);
  const [usbExportPassword, setUsbExportPassword] = useState('');
  const [usbExportLoading, setUsbExportLoading] = useState(false);



  // Student Code Audit & Alignment State
  const [isDuplicatesModalOpen, setIsDuplicatesModalOpen] = useState(false);
  const [isCodeAuditModalOpen, setIsCodeAuditModalOpen] = useState(false);
  const [codeAuditLoading, setCodeAuditLoading] = useState(false);
  const [codeAuditApplying, setCodeAuditApplying] = useState(false);
  const [codeAuditData, setCodeAuditData] = useState<{
    totalTrainees: number;
    validCount: number;
    changesCount: number;
    itemsToFix: Array<{
      id: string;
      fullName: string;
      grade: string;
      groupName: string;
      currentCode: string;
      proposedCode: string;
      expectedPrefix: string;
      reason: string;
    }>;
  } | null>(null);

  // UI states for organized top bar dropdowns
  const [excelDropdownOpen, setExcelDropdownOpen] = useState(false);
  const [portalsDropdownOpen, setPortalsDropdownOpen] = useState(false);
  const [toolsDropdownOpen, setToolsDropdownOpen] = useState(false);
  const [isGoogleSheetsModalOpen, setIsGoogleSheetsModalOpen] = useState(false);

  // Star Award State
  const [starTargetTrainees, setStarTargetTrainees] = useState<Trainee[]>([]);
  const [starCount, setStarCount] = useState<number>(1);
  const [starPoints, setStarPoints] = useState<number>(10);
  const [starReason, setStarReason] = useState<string>('مشاركة متميزة وتفاعل إيجابي في المحاضرة');
  const [starCustomReason, setStarCustomReason] = useState<string>('');
  const [starSendWhatsApp, setStarSendWhatsApp] = useState<boolean>(false);
  const [isSubmittingStars, setIsSubmittingStars] = useState<boolean>(false);

  // Selected trainee data
  const [isBulkAssignModalOpen, setIsBulkAssignModalOpen] = useState(false);
  const [bulkAssignGroupId, setBulkAssignGroupId] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<{isOpen: boolean, type: 'single' | 'bulk', trainee?: Trainee} | null>(null);

  // Trainee Profile Attendance Recording States
  const [isRecordingAttendance, setIsRecordingAttendance] = useState(false);
  const [showAddAttendanceForm, setShowAddAttendanceForm] = useState(false);
  const [attendanceFormDate, setAttendanceFormDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [attendanceFormStatus, setAttendanceFormStatus] = useState<'present' | 'absent' | 'late' | 'excused'>('present');
  const [attendanceFormNotes, setAttendanceFormNotes] = useState('');

  // Student Care Vault & Early Warning States
  const [isVaultUnlocked, setIsVaultUnlocked] = useState<boolean>(false);
  const [vaultPinInput, setVaultPinInput] = useState<string>('');
  const [careNotes, setCareNotes] = useState<any[]>([]);
  const [isSavingCareNote, setIsSavingCareNote] = useState<boolean>(false);
  const [newCareNote, setNewCareNote] = useState<string>('');
  const [careCategory, setCareCategory] = useState<'psychological' | 'social' | 'academic_support' | 'counselor_plan'>('psychological');

  useEffect(() => {
    const sourceTrainee = traineeProfileData?.trainee || activeTrainee;
    const incoming = Array.isArray((sourceTrainee as any)?.careNotes) ? (sourceTrainee as any).careNotes : [];
    setCareNotes(incoming);
  }, [activeTrainee?.id, traineeProfileData?.trainee]);

  useEffect(() => {
    setIsVaultUnlocked(false);
    setVaultPinInput('');
  }, [activeTrainee?.id]);

  // Form states
  const [formData, setFormData] = useState<any>({
    fullName: '',
    code: '',
    phone: '',
    parentPhone: '',
    parentName: '',
    nationalId: '',
    birthDate: '',
    gender: 'male',
    address: '',
    branchId: '',
    courseId: '',
    groupId: '',
    trainerId: '',
    feeAmount: 0,
    discountAmount: 0,
    initialPayment: 0,
    initialPaymentMethod: 'cash',
    photoUrl: '',
    status: 'active',
    notes: ''
  });

  const photoInputRef = useRef<HTMLInputElement>(null);
  const editPhotoInputRef = useRef<HTMLInputElement>(null);

  // Student Photo Studio State
  const [isPhotoStudioOpen, setIsPhotoStudioOpen] = useState(false);
  const [photoStudioTargetMode, setPhotoStudioTargetMode] = useState<'add' | 'edit'>('add');


  const [nextCode, setNextCode] = useState('');
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [selectedPaymentMonths, setSelectedPaymentMonths] = useState<string[]>([]);

  // WhatsApp Message State
  const [waMessage, setWaMessage] = useState('');

  // Import State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importResults, setImportResults] = useState<{
    importedCount: number;
    errorsCount: number;
    errors: any[];
  } | null>(null);

  // AI Excel Smart Placement State
  const [importPreviewStudents, setImportPreviewStudents] = useState<any[] | null>(null);
  const [importAvailableGroups, setImportAvailableGroups] = useState<any[]>([]);
  const [isImportPreviewLoading, setIsImportPreviewLoading] = useState(false);
  const [isImportCommiting, setIsImportCommiting] = useState(false);

  // Broadcast Student Cards & Codes Modal State
  const [isBroadcastModalOpen, setIsBroadcastModalOpen] = useState(false);
  const [broadcastTargetTrainee, setBroadcastTargetTrainee] = useState<Trainee | null>(null);

  const handleOpenBroadcastModal = (t?: Trainee) => {
    setBroadcastTargetTrainee(t || null);
    setIsBroadcastModalOpen(true);
  };

  useEffect(() => {
    setSelectedBranch(activeBranchId);
  }, [activeBranchId]);

  useEffect(() => {
    // Only fetch if core trainees data is completely empty
    if (!trainees || trainees.length === 0) {
      refreshCoreData(false);
    }
  }, [refreshKey]);

  // Silent automatic background student photo sync & browser-cache recovery once per session
  useEffect(() => {
    let cancelled = false;
    try {
      if (sessionStorage.getItem('nagah_auto_photo_sync_done') === '1') return;
      sessionStorage.setItem('nagah_auto_photo_sync_done', '1');
    } catch {}

    const runSilentPhotoSync = async () => {
      try {
        const browserCandidates = collectBrowserCachedTraineePhotos();
        let changed = false;
        if (browserCandidates.length > 0) {
          const recRes = await api.recoverBrowserStudentPhotos(browserCandidates).catch(() => null);
          if (recRes && recRes.recovered > 0) changed = true;
        }
        // Quota protection: do NOT automatically push local disk media into Firestore on every session mount.
        // Local Nagah media folder acts as a fast LAN/offline cache; manual sync remains available in admin tools.
        if (changed && !cancelled) {
          await refreshCoreData(false).catch(() => {});
        }
      } catch {}
    };

    runSilentPhotoSync();
    return () => {
      cancelled = true;
    };
  }, [refreshCoreData]);

  const loadData = useCallback(async (force = true) => {
    await refreshCoreData(force);
  }, [refreshCoreData]);

  const detectedSiblings = React.useMemo(() => {
    if (!formData.parentPhone && !formData.parentName) return [];
    const currentId = activeTrainee?.id;
    const pPhone = formData.parentPhone?.replace(/\D/g, '').slice(-10);
    const pName = formData.parentName?.trim().toLowerCase();
    const fullNameParts = (formData.fullName || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    const familyName = fullNameParts.length >= 2 ? fullNameParts[fullNameParts.length - 1] : '';

    return (trainees || []).filter((t) => {
      if (t.id === currentId) return false;
      if (t.fullName?.trim().toLowerCase() === formData.fullName?.trim().toLowerCase()) return false;
      
      const tPPhone = (t.parentPhone || t.phone || '')?.replace(/\D/g, '').slice(-10);
      const tPName = t.parentName?.trim().toLowerCase();
      const tFullNameParts = (t.fullName || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
      const tFamilyName = tFullNameParts.length >= 2 ? tFullNameParts[tFullNameParts.length - 1] : '';

      const phoneMatches = pPhone && pPhone.length >= 8 && tPPhone && tPPhone === pPhone;
      
      // اقتصار مطابقة الإخوة على رقم هاتف ولي الأمر الفعلي حصرياً
      return Boolean(phoneMatches);
    });
  }, [formData.fullName, formData.parentName, formData.parentPhone, trainees, activeTrainee]);

  const findCourseForGrade = useCallback((coursesList: any[], gradeName?: string) => {
    if (!gradeName || !Array.isArray(coursesList)) return undefined;
    const clean = String(gradeName).trim();
    const lower = clean.toLowerCase();

    // 1. Exact grade attribute match
    const exact = coursesList.find(c => c && c.grade && String(c.grade).trim() === clean);
    if (exact) return exact;

    // 2. Prep 1 / 2 / 3 (المرحلة الإعدادية)
    if (clean.includes('إعدادي') || clean.includes('اعدادي') || lower.includes('prep') || lower.includes('p1') || lower.includes('p2') || lower.includes('p3')) {
      if (clean.includes('أول') || clean.includes('اول') || clean.includes('1') || lower.includes('p1')) {
        return coursesList.find(c => c && ((c.grade && (c.grade.includes('أول إعدادي') || c.grade.includes('الأول الإعدادي') || c.grade.includes('اول اعدادي'))) || (c.name && /ict-?p1|p1|prep1|أول إعدادي|الأول الإعدادي|اول اعدادي/i.test(c.name)) || (c.code && /p1/i.test(c.code))));
      }
      if (clean.includes('ثاني') || clean.includes('تاني') || clean.includes('2') || lower.includes('p2')) {
        return coursesList.find(c => c && ((c.grade && (c.grade.includes('ثاني إعدادي') || c.grade.includes('الثاني الإعدادي') || c.grade.includes('تاني اعدادي'))) || (c.name && /ict-?p2|p2|prep2|ثاني إعدادي|الثاني الإعدادي|تاني اعدادي/i.test(c.name)) || (c.code && /p2/i.test(c.code))));
      }
      if (clean.includes('ثالث') || clean.includes('تالت') || clean.includes('3') || lower.includes('p3')) {
        return coursesList.find(c => c && ((c.grade && (c.grade.includes('ثالث إعدادي') || c.grade.includes('الثالث الإعدادي') || c.grade.includes('تالت اعدادي'))) || (c.name && /ict-?p3|p3|prep3|ثالث إعدادي|الثالث الإعدادي|تالت اعدادي/i.test(c.name)) || (c.code && /p3/i.test(c.code))));
      }
    }

    // 3. Secondary 1 / 2 / 3 (المرحلة الثانوية)
    if (clean.includes('ثانوي') || lower.includes('sec') || lower.includes('s1') || lower.includes('s2') || lower.includes('s3')) {
      if (clean.includes('أول') || clean.includes('اول') || clean.includes('1') || lower.includes('s1') || lower.includes('sec1')) {
        return coursesList.find(c => c && ((c.grade && (c.grade.includes('أول ثانوي') || c.grade.includes('الأول الثانوي') || c.grade.includes('اول ثانوي'))) || (c.name && /ict-?s1|s1|sec1|أول ثانوي|الأول الثانوي/i.test(c.name)) || (c.code && /s1/i.test(c.code))));
      }
      if (clean.includes('ثاني') || clean.includes('تاني') || clean.includes('2') || lower.includes('s2') || lower.includes('sec2')) {
        return coursesList.find(c => c && ((c.grade && (c.grade.includes('ثاني ثانوي') || c.grade.includes('الثاني الثانوي') || c.grade.includes('تاني ثانوي'))) || (c.name && /ict-?s2|s2|sec2|ثاني ثانوي|الثاني الثانوي/i.test(c.name)) || (c.code && /s2/i.test(c.code))));
      }
      if (clean.includes('ثالث') || clean.includes('تالت') || clean.includes('3') || lower.includes('s3') || lower.includes('sec3')) {
        return coursesList.find(c => c && ((c.grade && (c.grade.includes('ثالث ثانوي') || c.grade.includes('الثالث الثانوي') || c.grade.includes('تالت ثانوي'))) || (c.name && /ict-?s3|s3|sec3|ثالث ثانوي|الثالث الثانوي/i.test(c.name)) || (c.code && /s3/i.test(c.code))));
      }
    }

    // 4. Primary 4 / 5 / 6 (المرحلة الابتدائية)
    if (clean.includes('رابع') || clean.includes('4') || lower.includes('ict4')) {
      return coursesList.find(c => c && ((c.grade && c.grade.includes('رابع')) || (c.name && /ict-?4|رابع/i.test(c.name)) || (c.code && /ict4/i.test(c.code))));
    }
    if (clean.includes('خامس') || clean.includes('5') || lower.includes('ict5')) {
      return coursesList.find(c => c && ((c.grade && c.grade.includes('خامس')) || (c.name && /ict-?5|خامس/i.test(c.name)) || (c.code && /ict5/i.test(c.code))));
    }
    if (clean.includes('سادس') || clean.includes('6') || lower.includes('ict6')) {
      return coursesList.find(c => c && ((c.grade && c.grade.includes('سادس')) || (c.name && /ict-?6|سادس/i.test(c.name)) || (c.code && /ict6/i.test(c.code))));
    }

    return undefined;
  }, []);

  const fetchCodeForCourse = async (courseId?: string, targetGrade?: string, targetGroupId?: string, forceOverwrite = false) => {
    if (!courseId && !targetGrade && !targetGroupId) return;
    setIsGeneratingCode(true);
    try {
      const g = targetGrade || formData.grade;
      const cId = courseId || formData.courseId;
      const grpId = targetGroupId || formData.groupId;
      const matchedCourse = findCourseForGrade(courses, g) || (courses || []).find(c => c.id === cId);
      
      const res = await api.getNextTraineeCode({ 
        courseId: matchedCourse?.id || cId, 
        grade: g || matchedCourse?.grade, 
        groupId: grpId,
        excludeId: activeTrainee?.id 
      });

      if (res && res.code) {
        setFormData((prev: any) => {
          const isEditMode = Boolean(activeTrainee);
          const currentCode = prev.code || '';
          
          // In Edit mode, if not forced and not changing grade, preserve current code
          if (isEditMode && !forceOverwrite && currentCode) {
            return {
              ...prev,
              grade: g || prev.grade,
              courseId: matchedCourse ? matchedCourse.id : prev.courseId,
              feeAmount: matchedCourse ? matchedCourse.feeAmount : prev.feeAmount
            };
          }

          if (res.isRecycled) {
            setCodeRegenNotice(`🔄 تم تخصيص الكود الشاغر (${res.code}) بنجاح.`);
          } else {
            setCodeRegenNotice(`تم تحديد كود المتدرب تلقائياً: (${res.code})`);
          }

          return {
            ...prev,
            grade: g || prev.grade,
            code: res.code,
            courseId: matchedCourse ? matchedCourse.id : prev.courseId,
            feeAmount: matchedCourse ? matchedCourse.feeAmount : prev.feeAmount
          };
        });
      }
    } catch (err) {
      console.warn('fetchCodeForCourse error:', err);
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const handleGradeChangeInAdd = async (selGrade: string) => {
    const matchedCourse = findCourseForGrade(courses, selGrade);
    const availableGroups = (groups || []).filter(g => 
      g && 
      (!matchedCourse || g.courseId === matchedCourse.id) && 
      (!selGrade || !g.grade || g.grade === selGrade)
    );
    let targetBranchId = formData.branchId;
    let matchingGroups = availableGroups.filter(g => !targetBranchId || g.branchId === targetBranchId);
    if (matchingGroups.length === 0 && availableGroups.length > 0) {
      targetBranchId = availableGroups[0].branchId || targetBranchId;
      matchingGroups = availableGroups;
    }
    const defaultGroup = matchingGroups.length > 0 ? matchingGroups[0].id : '';

    setFormData((prev: any) => ({
      ...prev,
      grade: selGrade,
      branchId: targetBranchId || prev.branchId,
      courseId: matchedCourse ? matchedCourse.id : '',
      groupId: defaultGroup,
      feeAmount: matchedCourse ? matchedCourse.feeAmount : prev.feeAmount
    }));

    if (selGrade || matchedCourse) {
      await fetchCodeForCourse(matchedCourse?.id, selGrade, defaultGroup, true);
    }
  };

  const handleGradeChangeInEdit = async (selGrade: string) => {
    const matchedCourse = findCourseForGrade(courses, selGrade);
    const availableGroups = (groups || []).filter(g => 
      g && 
      (!matchedCourse || g.courseId === matchedCourse.id) && 
      (!selGrade || !g.grade || g.grade === selGrade)
    );
    let targetBranchId = formData.branchId;
    let matchingGroups = availableGroups.filter(g => !targetBranchId || g.branchId === targetBranchId);
    if (matchingGroups.length === 0 && availableGroups.length > 0) {
      targetBranchId = availableGroups[0].branchId || targetBranchId;
      matchingGroups = availableGroups;
    }
    const defaultGroup = matchingGroups.some(g => g.id === formData.groupId) ? formData.groupId : (matchingGroups.length > 0 ? matchingGroups[0].id : '');

    const isGradeReallyChanged = activeTrainee && activeTrainee.grade !== selGrade;

    setFormData((prev: any) => ({
      ...prev,
      grade: selGrade,
      branchId: targetBranchId || prev.branchId,
      courseId: matchedCourse ? matchedCourse.id : prev.courseId,
      groupId: defaultGroup,
      feeAmount: matchedCourse ? matchedCourse.feeAmount : prev.feeAmount
    }));

    if (isGradeReallyChanged) {
      await fetchCodeForCourse(matchedCourse?.id, selGrade, defaultGroup, true);
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        showToast('حجم الصورة كبير جداً، يرجى اختيار صورة أقل من 10 ميجابايت', 'warning');
        return;
      }
      showToast('جاري رفع صورة المتدرب إلى Google Drive... ☁️', 'info');
      try {
        const uploadRes = await GoogleDriveService.uploadStudentPhoto(
          file,
          formData.fullName || 'متدرب',
          formData.code || 'م'
        );
        if (uploadRes.success && uploadRes.fileId) {
          setFormData((prev: any) => ({
            ...prev,
            photoUrl: uploadRes.photoUrl,
            photoDriveFileId: uploadRes.fileId
          }));
          showToast('تم رفع الصورة بنجاح إلى Google Drive! ✨', 'success');
          return;
        }
      } catch (err: any) {
        console.warn('Google Drive direct upload notice:', err);
      }
      const reader = new FileReader();
      reader.onload = () => {
        setFormData((prev: any) => ({ ...prev, photoUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleOpenAddModal = () => {
    setActiveTrainee(null);
    const initialBranch = activeBranchId && activeBranchId !== 'all' ? activeBranchId : (branches[0]?.id || '');
    const todayStr = new Date().toISOString().split('T')[0];
    const initialStartMonth = formatYearMonthName(todayStr.slice(0, 7)) || 'سبتمبر 2026';
    setFormData({
      fullName: '',
      code: '',
      phone: '',
      parentPhone: '',
      parentName: '',
      nationalId: '',
      birthDate: '',
      gender: 'male',
      address: '',
      branchId: initialBranch,
      courseId: '',
      groupId: '',
      trainerId: '',
      subscriptionStartDate: todayStr,
      startBillingMonth: initialStartMonth,
      registrationDate: todayStr,
      stoppedDate: '',
      stoppedReason: '',
      feeAmount: 0,
      discountAmount: 0,
      initialPayment: 0,
      initialPaymentMethod: 'cash',
      photoUrl: '',
      status: 'active',
      notes: ''
    });
    setCodeRegenNotice(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (t: Trainee) => {
    setActiveTrainee(t);
    const note = t.notes || '';
    const isExempt = Boolean(
      t.isExempt === true || 
      String(t.isExempt) === 'true' || 
      Boolean(t.exemptReason) || 
      /إعفاء|معفى|أبناء|منحة|مالك|إداري/i.test(note)
    );
    const subStartDate = t.subscriptionStartDate || t.registrationDate || (t.createdAt ? t.createdAt.split('T')[0] : '2026-09-01');
    const startMonth = t.startBillingMonth || formatYearMonthName(parseYearMonthKey(subStartDate)) || 'سبتمبر 2026';
    setFormData({
      fullName: t.fullName || '',
      code: t.code || '',
      grade: t.grade || '',
      phone: t.phone || '',
      parentPhone: t.parentPhone || '',
      parentName: t.parentName || '',
      nationalId: t.nationalId || '',
      birthDate: t.birthDate || '',
      gender: t.gender || 'male',
      address: t.address || '',
      branchId: t.branchId || '',
      courseId: t.courseId || '',
      groupId: t.groupId || '',
      trainerId: t.trainerId || '',
      subscriptionStartDate: subStartDate,
      startBillingMonth: startMonth,
      registrationDate: t.registrationDate || subStartDate,
      stoppedDate: t.stoppedDate || '',
      stoppedReason: t.stoppedReason || '',
      feeAmount: t.feeAmount || 0,
      discountAmount: t.discountAmount || (isExempt ? (t.feeAmount || 0) : 0),
      isExempt: isExempt,
      exemptReason: t.exemptReason || (isExempt ? 'management_children' : undefined),
      initialPayment: 0,
      initialPaymentMethod: 'cash',
      photoUrl: t.photoUrl || '',
      status: t.status || 'active',
      notes: t.notes || '',
      portalPassword: '',
      parentPortalPassword: ''
    });
    setCodeRegenNotice(null);
    setPortalOtpResult(null);
    setIsEditModalOpen(true);
  };

  const handleSaveAddTrainee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAddingTrainee) return;

    if (!formData.fullName || !formData.fullName.trim()) {
      showToast('يرجى إدخال اسم الطالب كاملاً', 'warning');
      return;
    }

    setIsAddingTrainee(true);
    try {
      const isSuspendedOrDropped = formData.status === 'suspended' || formData.status === 'dropped';
      const isUnassigned = !formData.groupId || formData.groupId.trim() === '' || formData.groupId === 'unassigned';
      const isExempt = Boolean(formData.isExempt);

      const feeAmt = Number(formData.feeAmount) || 0;
      const discountAmt = isExempt ? feeAmt : (Number(formData.discountAmount) || 0);
      const paidAmt = Number(formData.initialPayment) || 0;

      const netAmt = (isSuspendedOrDropped || isUnassigned || isExempt) ? 0 : Math.max(0, feeAmt - discountAmt);
      const remainingAmt = (isSuspendedOrDropped || isUnassigned || isExempt) ? 0 : Math.max(0, netAmt - paidAmt);

      const subStart = formData.subscriptionStartDate || formData.registrationDate || new Date().toISOString().split('T')[0];
      const startMonth =
        formData.startBillingMonth ||
        formatYearMonthName(parseYearMonthKey(subStart)) ||
        formatYearMonthName(new Date().toISOString().slice(0, 7));

      const payload = {
        ...formData,
        subscriptionStartDate: subStart,
        registrationDate: formData.registrationDate || subStart,
        startBillingMonth: startMonth,
        netAmount: netAmt,
        paidAmount: paidAmt,
        remainingAmount: remainingAmt,
        createdByUserId: user?.id,
        createdByUserName: user?.fullName,
        branchId: formData.branchId || (activeBranchId && activeBranchId !== 'all' ? activeBranchId : branches[0]?.id)
      };

      const res = await api.createTrainee(payload);
      if (res && res.success) {
        const newTrainee = res.trainee;
        if (newTrainee && newTrainee.id) {
          setTrainees(prev => {
            const list = Array.isArray(prev) ? prev : [];
            const newList = deduplicateTraineeList([newTrainee, ...list]);
            try { 
              localStorage.setItem('nagah_trainees', JSON.stringify(newList)); 
              localStorage.setItem('nagah_permanent_trainees_vault', JSON.stringify(newList));
            } catch {}
            return newList;
          });
          // Ensure filters don't hide the new student from the user's view
          if (selectedBranch !== 'all' && selectedBranch !== newTrainee.branchId) {
            setSelectedBranch('all');
          }
          if (selectedCourse !== 'all' && selectedCourse !== newTrainee.courseId) {
            setSelectedCourse('all');
          }
          if (selectedGroup !== 'all' && selectedGroup !== newTrainee.groupId) {
            setSelectedGroup('all');
          }
          if (selectedStatus !== 'all' && selectedStatus !== newTrainee.status) {
            setSelectedStatus('all');
          }
          if (searchQuery.trim()) {
            setSearchQuery('');
          }
        }
        const traineeName = newTrainee?.fullName || formData.fullName || 'المتدرب';
        const traineeCode = newTrainee?.code || '';

        if (res.isDuplicatePrevented) {
          showToast(`الطالب (${traineeName}${traineeCode ? ` - كود: ${traineeCode}` : ''}) مسجل بالفعل بالنظام وتم منع التكرار ⚡`, 'info');
        } else {
          showToast(`تم حفظ ومزامنة المتدرب (${traineeName}${traineeCode ? ` - كود: ${traineeCode}` : ''}) محلياً وسحابياً ✓`, 'success');
        }
        if (newTrainee && newTrainee.id) {
          try {
            window.dispatchEvent(new CustomEvent('nagah_trainee_created', { detail: newTrainee }));
          } catch {}
        }
        setIsAddModalOpen(false);
        await loadData(true);
        try {
          window.dispatchEvent(new Event('nagah_trainee_mutated'));
        } catch {}
      } else {
        showToast('حدث خطأ أثناء إضافة المتدرب', 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'فشل إضافة المتدرب', 'error');
    } finally {
      setIsAddingTrainee(false);
    }
  };



  const handleOpenCodeAuditModal = async () => {
    setIsCodeAuditModalOpen(true);
    setCodeAuditLoading(true);
    try {
      const res = await api.previewCodeFix();
      if (res && res.success) {
        setCodeAuditData(res);
      }
    } catch (err: any) {
      showToast(err.message || 'فشل فحص الأكواد', 'error');
    } finally {
      setCodeAuditLoading(false);
    }
  };

  const handleApplyCodeFix = async () => {
    if (!codeAuditData || !codeAuditData.itemsToFix || codeAuditData.itemsToFix.length === 0) return;
    setCodeAuditApplying(true);
    try {
      const updates = codeAuditData.itemsToFix.map(item => ({
        id: item.id,
        proposedCode: item.proposedCode,
        expectedPrefix: item.expectedPrefix,
        grade: item.grade
      }));
      const res = await api.executeCodeFix(updates);
      if (res && res.success) {
        showToast(`تم تحديث وتوحيد وتصحيح أكواد ${res.updatedCount} طالب بنجاح! 🎉`, 'success');
        setIsCodeAuditModalOpen(false);
        loadData();
      }
    } catch (err: any) {
      showToast(err.message || 'فشل تطبيق تصحيح الأكواد', 'error');
    } finally {
      setCodeAuditApplying(false);
    }
  };

  const handleSaveEditTrainee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrainee || isEditingTrainee) return;

    setIsEditingTrainee(true);
    try {
      const isSuspendedOrDropped = formData.status === 'suspended' || formData.status === 'dropped';
      const isUnassigned = !formData.groupId || formData.groupId.trim() === '' || formData.groupId === 'unassigned';
      const isExempt = Boolean(formData.isExempt);

      const feeAmt = Number(formData.feeAmount) || 0;
      const discountAmt = isExempt ? feeAmt : (Number(formData.discountAmount) || 0);
      const currentPaid = activeTrainee.paidAmount || 0;

      const netAmt = (isSuspendedOrDropped || isUnassigned || isExempt) ? 0 : Math.max(0, feeAmt - discountAmt);
      const remainingAmt = (isSuspendedOrDropped || isUnassigned || isExempt) ? 0 : Math.max(0, netAmt - currentPaid);

      const res = await api.updateTrainee(activeTrainee.id, {
        ...formData,
        isExempt,
        exemptReason: isExempt ? (formData.exemptReason || 'management_children') : undefined,
        feeAmount: feeAmt,
        discountAmount: discountAmt,
        netAmount: netAmt,
        remainingAmount: remainingAmt,
        updatedByUserId: user?.id,
        updatedByUserName: user?.fullName
      });
      if (res.success) {
        showToast('تم حفظ ومزامنة تعديلات المتدرب محلياً وسحابياً ✓', 'success');
        setIsEditModalOpen(false);
        const updatedTraineeObj = res.trainee || {
          ...activeTrainee,
          ...formData,
          isExempt,
          exemptReason: isExempt ? (formData.exemptReason || 'management_children') : undefined,
          feeAmount: feeAmt,
          discountAmount: discountAmt,
          netAmount: netAmt,
          remainingAmount: remainingAmt
        };
        try {
          window.dispatchEvent(new CustomEvent('nagah_trainee_updated', { detail: updatedTraineeObj }));
        } catch {}
        setTrainees(prev => {
          const list = Array.isArray(prev) ? prev : [];
          const next = list.map(t => t.id === activeTrainee.id ? { ...t, ...updatedTraineeObj } : t);
          try { 
            localStorage.setItem('nagah_trainees', JSON.stringify(next)); 
            localStorage.setItem('nagah_permanent_trainees_vault', JSON.stringify(next));
          } catch {}
          return next;
        });
        loadData();
      }
    } catch (err: any) {
      showToast(err.message || 'فشل تعديل المتدرب', 'error');
    } finally {
      setIsEditingTrainee(false);
    }
  };

  const handleBulkDelete = () => {
    setDeleteConfirm({ isOpen: true, type: 'bulk' });
  };
  
  const executeBulkDelete = async () => {
    if (!selectedTraineeIds || selectedTraineeIds.length === 0) return;
    const idsToDelete = [...selectedTraineeIds];
    try {
      await api.bulkDeleteTrainees(idsToDelete);
      setTrainees(prev => {
        const next = prev.filter(t => !idsToDelete.includes(t.id));
        try { 
          localStorage.setItem('nagah_trainees', JSON.stringify(next)); 
          localStorage.setItem('nagah_permanent_trainees_vault', JSON.stringify(next));
        } catch {}
        return next;
      });
      showToast(`تم حذف ${idsToDelete.length} متدربين بنجاح`, 'success');
      setSelectedTraineeIds([]);
      setDeleteConfirm(null);
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'حدث خطأ أثناء الحذف', 'error');
    }
  };

  const executeBulkAssignGroup = async () => {
    if (!bulkAssignGroupId) return;
    try {
      await api.bulkAssignGroup(selectedTraineeIds, bulkAssignGroupId);
      showToast(`تم نقل ${selectedTraineeIds.length} متدربين بنجاح للمجموعة`, "success");
      setSelectedTraineeIds([]);
      setIsBulkAssignModalOpen(false);
      loadData();
    } catch (err: any) {
      showToast(err.message || "حدث خطأ أثناء النقل", "error");
    }
  };

  const handleBulkUpgrade = async () => {
    try {
      await api.bulkUpgradeTrainees(selectedTraineeIds, 'active');
      showToast(`تم ترقية وتفعيل ${selectedTraineeIds.length} متدربين بنجاح`, 'success');
      setSelectedTraineeIds([]);
      loadData();
    } catch (err: any) {
      showToast(err.message || 'حدث خطأ أثناء الترقية', 'error');
    }
  };

  const handleDeleteTrainee = (t: Trainee) => {
    setDeleteConfirm({ isOpen: true, type: 'single', trainee: t });
  };
  
  const executeDeleteSingle = async () => {
    if (!deleteConfirm?.trainee) return;
    const targetId = deleteConfirm.trainee.id;
    const driveFileId = deleteConfirm.trainee.photoDriveFileId;
    if (driveFileId) {
      GoogleDriveService.deleteDriveFile(driveFileId).catch(() => {});
    }
    try {
      const res = await api.deleteTrainee(targetId);
      setTrainees(prev => {
        const next = prev.filter(t => t.id !== targetId);
        try { 
          localStorage.setItem('nagah_trainees', JSON.stringify(next)); 
          localStorage.setItem('nagah_permanent_trainees_vault', JSON.stringify(next));
        } catch {}
        return next;
      });
      if (res && res.recycledCode) {
        showToast(`تم مسح المتدرب وكافة بياناته نهائياً، وتفريغ الكود (${res.recycledCode}) ليأخذ مكانه أي طالب جديد في نفس الفصل 🔄`, 'success');
      } else {
        showToast(res?.message || 'تم حذف المتدرب بنجاح', 'info');
      }
      setDeleteConfirm(null);
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'فشل الحذف', 'error');
    }
  };

  const handleOpenProfile = async (t: Trainee) => {
    setActiveTrainee(t);
    try {
      const details = await api.getTraineeDetails(t.id);
      setTraineeProfileData(details);
      setIsProfileModalOpen(true);
    } catch (err: any) {
      showToast(err.message || 'تعذر جلب ملف المتدرب', 'error');
    }
  };

  const handleOpenFlashDrive = async (t: Trainee) => {
    setActiveTrainee(t);
    setTraineeProfileData(null);
    setIsFlashDriveModalOpen(true);
    try {
      const details = await api.getTraineeDetails(t.id);
      setTraineeProfileData(details);
    } catch {
      // Modal still works with core trainee data if full profile fetch fails
    }
  };

  const handleRecordTraineeAttendance = async (
    status: 'present' | 'absent' | 'late' | 'excused', 
    customDate?: string, 
    customNotes?: string
  ) => {
    if (!activeTrainee) return;
    setIsRecordingAttendance(true);
    try {
      const targetDate = customDate || attendanceFormDate || new Date().toISOString().split('T')[0];
      const res = await api.recordAttendance({
        traineeId: activeTrainee.id,
        date: targetDate,
        status,
        notes: customNotes || attendanceFormNotes || (status === 'present' ? 'حضور مسجل من ملف الطالب' : ''),
        groupId: activeTrainee.groupId,
        branchId: activeTrainee.branchId,
        courseId: activeTrainee.courseId
      });

      if (res.success) {
        showToast(
          status === 'present'
            ? `تم تسجيل حضور المتدرب (${activeTrainee.fullName}) لتاريخ ${targetDate} ومنحه +${res.pointsAwarded} نقطة تميز! 🌟`
            : `تم تسجيل حالة (${status === 'absent' ? 'غياب' : status === 'late' ? 'تأخير' : 'معذور'}) لتاريخ ${targetDate}`,
          'success'
        );

        setTraineeProfileData((prev: any) => {
          if (!prev) return prev;
          const filteredAtt = (prev.attendance || []).filter((a: any) => a.date !== targetDate);
          return {
            ...prev,
            attendance: [res.record, ...filteredAtt]
          };
        });

        if (res.newTotalPoints !== undefined) {
          setActiveTrainee(prev => prev ? { ...prev, totalPoints: res.newTotalPoints, points: res.newTotalPoints } : null);
          setTrainees(prev => prev.map(tr => tr.id === activeTrainee.id ? { ...tr, totalPoints: res.newTotalPoints, points: res.newTotalPoints } : tr));
        }

        setShowAddAttendanceForm(false);
        setAttendanceFormNotes('');
        window.dispatchEvent(new CustomEvent('nagah_attendance_updated'));
      }
    } catch (err: any) {
      showToast(err.message || 'فشل تسجيل الحضور', 'error');
    } finally {
      setIsRecordingAttendance(false);
    }
  };

  const handleDeleteTraineeAttendance = async (attendanceId: string) => {
    try {
      await api.deleteAttendance(attendanceId);
      showToast('تم حذف سجل الحضور بنجاح', 'info');
      setTraineeProfileData((prev: any) => {
        if (!prev) return prev;
        return {
          ...prev,
          attendance: (prev.attendance || []).filter((a: any) => a.id !== attendanceId)
        };
      });
      window.dispatchEvent(new CustomEvent('nagah_attendance_updated'));
    } catch (err: any) {
      showToast(err.message || 'فشل حذف السجل', 'error');
    }
  };

  const handleOpenPaymentModal = (t: Trainee) => {
    const ledger = getTraineeMonthlyLedger(t, { courses, groups });
    const defaultMonths = ledger.unpaidMonthKeys.length > 0
      ? [ledger.unpaidMonthKeys[0]]
      : [getActiveBillingMonthKey()];
    setActiveTrainee(t);
    setSelectedPaymentMonths(defaultMonths);
    setPaymentAmount(ledger.monthlyNet > 0 ? ledger.monthlyNet : (t.remainingAmount > 0 ? t.remainingAmount : 200));
    setPaymentMethod('cash');
    setPaymentNotes('');
    setIsPaymentModalOpen(true);
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrainee || paymentAmount <= 0 || isSubmittingPayment) return;

    const monthLabels = (selectedPaymentMonths.length > 0 ? selectedPaymentMonths : [getActiveBillingMonthKey()]).map(formatYearMonthName);
    const targetMonthStr = monthLabels.join(' + ');
    const computedNextDueDate = getEndOfTargetMonthIso(monthLabels[monthLabels.length - 1], monthLabels);

    setIsSubmittingPayment(true);
    try {
      const res = await api.createPayment({
        traineeId: activeTrainee.id,
        courseId: activeTrainee.courseId,
        branchId: activeTrainee.branchId,
        amount: paymentAmount,
        paymentMethod,
        targetMonth: targetMonthStr,
        paidMonths: monthLabels,
        selectedMonths: monthLabels,
        nextDueDate: computedNextDueDate,
        notes: paymentNotes,
        receivedByUserId: user?.id,
        receivedByUserName: user?.fullName
      });

      if (res.success) {
        showToast(`تم تسجيل الدفعة بنجاح برقم إيصال ${res.payment.receiptNumber}`, 'success');
        setIsPaymentModalOpen(false);
        loadData();

        // Prompt user to print receipt
        const branchName = branches.find(b => b.id === activeTrainee.branchId)?.name;
        const courseName = courses.find(c => c.id === activeTrainee.courseId)?.name;
        setPrintData({
          title: `إيصال قبض - ${res.payment.receiptNumber}`,
          type: 'receipt',
          data: {
            payment: res.payment,
            trainee: res.trainee,
            branchName,
            courseName
          }
        });
      }
    } catch (err: any) {
      showToast(err.message || 'فشل تسجيل الدفعة', 'error');
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  // 🗑️ Delete/Cancel Trainee Payment (حذف وإلغاء سند السداد وإعادة ضبط حساب الطالب)
  const handleDeleteTraineePayment = async (paymentId: string, receiptNumber: string, amount: number) => {
    if (!window.confirm(`هل أنت متأكد من حذف وإلغاء سند السداد رقم (${receiptNumber || paymentId}) بمبلغ ${amount} ج.م؟\n\n⚠️ سيتم التراجع عن الدفعة وإعادة فتح استحقاق الطالب كغير مسدد فوراً.`)) {
      return;
    }
    try {
      const res = await api.deletePayment(paymentId);
      if (res?.success) {
        showToast('تم حذف سند السداد بنجاح وإعادة ضبط رصيد الطالب كغير مسدد 🗑️', 'success');
        if (traineeProfileData) {
          setTraineeProfileData({
            ...traineeProfileData,
            payments: (traineeProfileData.payments || []).filter((p: any) => p.id !== paymentId)
          });
        }
        if (activeTrainee) {
          const newPaid = Math.max(0, (activeTrainee.paidAmount || 0) - amount);
          const fee = activeTrainee.isExempt ? 0 : (activeTrainee.netAmount || activeTrainee.feeAmount || 0);
          const newRemaining = activeTrainee.isExempt ? 0 : Math.max(0, fee - newPaid);
          setActiveTrainee({
            ...activeTrainee,
            paidAmount: newPaid,
            remainingAmount: newRemaining
          });
        }
        loadData();
      }
    } catch (err: any) {
      showToast('تعذر حذف سند السداد: ' + (err.message || 'خطأ غير متوقع'), 'error');
    }
  };

  // Open WhatsApp Modal
  const handleOpenWhatsApp = (t: Trainee) => {
    setActiveTrainee(t);
    const msg = `مرحباً ولي أمر المتدرب/ ${t.fullName}،\nنحيطكم علماً من إدارة "مركز النجاح للتدريب والاستشارات" بخصوص متطلبات دورة (${courses.find(c => c.id === t.courseId)?.name || 'التدريب'}).\nالرسوم المتبقية: ${t.remainingAmount} ج.م.\nشاكرين لتعاونكم معنا.`;
    setWaMessage(msg);
    setIsWhatsAppModalOpen(true);
  };

  const handleSendWhatsApp = () => {
    if (!activeTrainee) return;
    const phone = (activeTrainee.parentPhone || activeTrainee.phone).replace(/[^0-9]/g, '');
    const cleanPhone = phone.startsWith('0') ? '20' + phone.substring(1) : phone;
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(waMessage)}`;
    window.open(url, '_blank');
    setIsWhatsAppModalOpen(false);
  };

  // Star Tier Calculation
  const getTraineeStarTier = (points: number = 0) => {
    if (points >= 150) {
      return {
        name: 'متألق أسطوري 🌟',
        stars: 5,
        badgeColor: 'bg-gradient-to-r from-amber-100 to-purple-100 text-purple-950 border-purple-300 dark:from-amber-500/20 dark:to-purple-500/20 dark:text-amber-300 dark:border-amber-500/50 shadow-xs',
        badgeBg: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/50',
        icon: '🌟'
      };
    } else if (points >= 80) {
      return {
        name: 'متقدم ذهبي 🏆',
        stars: 4,
        badgeColor: 'bg-amber-100 text-amber-950 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/50 shadow-xs',
        badgeBg: 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/40',
        icon: '🏆'
      };
    } else if (points >= 30) {
      return {
        name: 'نشط فضي 🥈',
        stars: 3,
        badgeColor: 'bg-sky-100 text-sky-950 border-sky-300 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/50 shadow-xs',
        badgeBg: 'bg-sky-50 text-sky-900 border-sky-200 dark:bg-indigo-500/10 dark:text-indigo-300 dark:border-indigo-500/40',
        icon: '🥈'
      };
    } else {
      return {
        name: 'مبتدئ صاعد ⭐',
        stars: 1,
        badgeColor: 'bg-amber-50/90 text-amber-900 border-amber-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 shadow-xs',
        badgeBg: 'bg-amber-50/70 text-amber-900 border-amber-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
        icon: '⭐'
      };
    }
  };

  // Open Star Award Modal
  const handleOpenStarModal = (target: Trainee | Trainee[]) => {
    const list = Array.isArray(target) ? target : [target];
    if (list.length === 0) {
      showToast('يرجى تحديد متدرب واحد على الأقل لمنح النجوم', 'warning');
      return;
    }
    setStarTargetTrainees(list);
    setStarCount(1);
    setStarPoints(10);
    setStarReason('مشاركة متميزة وتفاعل إيجابي في المحاضرة');
    setStarCustomReason('');
    setStarSendWhatsApp(false);
    setIsStarModalOpen(true);
  };

  // Quick 1-Click Star Award
  const handleQuickAward = async (t: Trainee, stars: number = 1, defaultReason?: string) => {
    const pts = stars * 10;
    const reason = defaultReason || (stars === 1 ? 'مشاركة ممتازة في الحصة ⭐' : stars === 2 ? 'إتمام الواجب والتطبيق العملي ⭐⭐' : stars === 3 ? 'إجابة نموذجية وسرعة بديهة ⭐⭐⭐' : `مكافأة ${stars} نجوم تميز 🌟`);
    
    try {
      const ok = await addPointsOptimistic([t.id], pts, reason, {
        addedByUserId: user?.id,
        addedByUserName: user?.fullName || 'المعلم / الإدارة'
      });

      if (ok) {
        // If profile modal is open for this trainee, update it in real-time
        if (activeTrainee && activeTrainee.id === t.id) {
          const newTotal = Math.max(0, (activeTrainee.totalPoints || 0) + pts);
          setActiveTrainee(prev => prev ? { ...prev, totalPoints: newTotal, points: newTotal } : null);
          setTraineeProfileData((prev: any) => {
            if (!prev) return prev;
            const newPt = {
              id: 'pt-' + Date.now(),
              points: pts,
              reason,
              createdAt: new Date().toISOString(),
              addedByUserName: user?.fullName || 'المعلم / الإدارة'
            };
            return {
              ...prev,
              points: [newPt, ...(prev.points || [])]
            };
          });
        }
      }
    } catch (err: any) {
      showToast(err.message || 'فشل منح النجوم', 'error');
    }
  };

  // Submit Star Award Modal
  const handleSaveStarModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (starTargetTrainees.length === 0 || starPoints === 0) return;

    setIsSubmittingStars(true);
    try {
      const finalReason = starReason === 'custom' ? (starCustomReason || 'نشاط تدريبي مميز') : starReason;
      const targetIds = starTargetTrainees.map(t => t.id);
      const ok = await addPointsOptimistic(targetIds, starPoints, finalReason, {
        addedByUserId: user?.id,
        addedByUserName: user?.fullName || 'المعلم / الإدارة'
      });

      if (ok) {
        // If profile is open
        if (activeTrainee && starTargetTrainees.some(st => st.id === activeTrainee.id)) {
          const newTotal = Math.max(0, (activeTrainee.totalPoints || 0) + starPoints);
          setActiveTrainee(prev => prev ? { ...prev, totalPoints: newTotal, points: newTotal } : null);
          setTraineeProfileData((prev: any) => {
            if (!prev) return prev;
            const newPt = {
              id: 'pt-' + Date.now(),
              points: starPoints,
              reason: finalReason,
              createdAt: new Date().toISOString(),
              addedByUserName: user?.fullName || 'المعلم / الإدارة'
            };
            return {
              ...prev,
              points: [newPt, ...(prev.points || [])]
            };
          });
        }

        // WhatsApp trigger if requested for single trainee
        if (starSendWhatsApp && starTargetTrainees && starTargetTrainees.length === 1) {
          const t = starTargetTrainees[0];
          if (t) {
            const phone = (t.parentPhone || t.phone || '').replace(/[^0-9]/g, '');
            const cleanPhone = phone.startsWith('0') ? '20' + phone.substring(1) : phone;
            const msg = `⭐ *تهنئة وتكريم من مركز النجاح للتدريب* ⭐\n\nنبارك للمتدرب/ة المتميز/ة: *${t.fullName}*\nلحصوله على *${starCount} نجوم تميز 🌟 (+${starPoints} نقطة)*\nالسبب: ${finalReason}\nرصيده الحالي: ${(t.totalPoints || 0) + starPoints} نقطة.\n\nنتمنى له دوام التوفيق والتميز والإبداع! 🎓✨`;
            window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
          }
        }

        setIsStarModalOpen(false);
        setSelectedTraineeIds([]);
      }
    } catch (err: any) {
      showToast(err.message || 'فشل منح النجوم', 'error');
    } finally {
      setIsSubmittingStars(false);
    }
  };

  // Batch Sync Records (Retroactive logic application for siblings, exemptions, birth dates & parent names)
  const handleBatchSyncRecords = async () => {
    setIsSyncingBatch(true);
    try {
      const res = await api.batchSyncTraineeRecords();
      if (res.success) {
        setSyncBatchResultModal(res);
        showToast(`🎉 تم فحص ومزامنة ${res.totalTrainees} متدرب بنجاح!`, 'success');
        await loadData();
      }
    } catch (err: any) {
      showToast(err.message || 'حدث خطأ أثناء مزامنة وتحديث السجلات', 'error');
    } finally {
      setIsSyncingBatch(false);
    }
  };

  // Print Trainee Badge
  const handlePrintBadge = (t: Trainee) => {
    const branchName = branches.find(b => b.id === t.branchId)?.name;
    const courseName = courses.find(c => c.id === t.courseId)?.name;
    setPrintData({
      title: `بطاقة متدرب - ${t.fullName}`,
      type: 'trainee_badge',
      data: { trainee: t, branchName, courseName }
    });
  };

  // Download Excel Template (Full or Simplified)
  const handleDownloadTemplate = async (type: 'full' | 'simple' = 'full') => {
    try {
      if (type === 'simple') {
        const simpleData = [
          { 'الاسم': 'أحمد محمد علي', 'السن': 16 },
          { 'الاسم': 'سارة محمود حسن', 'السن': 15 },
          { 'الاسم': 'عمر خالد إبراهيم', 'السن': 17 },
          { 'الاسم': 'مريم أحمد عبد الله', 'السن': 14 }
        ];
        await downloadSingleSheetExcel(simpleData, 'نموذج_مبسط_الاسم_والسن_مركز_النجاح.xlsx');
        showToast('تم تحميل نموذج الأسماء والسن المبسط بنجاح', 'success');
        return;
      }

      const templateData = [
        {
          'اسم المتدرب': 'محمد أحمد علي',
          'السن': 18,
          'النوع': 'ذكر',
          'رقم الهاتف': '01012345678',
          'هاتف ولي الأمر': '01098765432',
          'اسم ولي الأمر': 'أحمد علي',
          'الرقم القومي': '29901011234567',
          'الفرع': 'فرع النجاح',
          'رسوم الدورة': 2500,
          'الخصم': 200,
          'المدفوع': 1000,
          'العنوان': 'القاهرة',
          'ملاحظات': 'متدرب متميز'
        },
        {
          'اسم المتدرب': 'سارة محمود حسن',
          'السن': 16,
          'النوع': 'أنثى',
          'رقم الهاتف': '01123456789',
          'هاتف ولي الأمر': '01198765432',
          'اسم ولي الأمر': 'محمود حسن',
          'الرقم القومي': '',
          'الفرع': 'فرع بدر',
          'رسوم الدورة': 3000,
          'الخصم': 0,
          'المدفوع': 1500,
          'العنوان': 'مدينة بدر',
          'ملاحظات': ''
        }
      ];

      await downloadSingleSheetExcel(templateData, 'نموذج_استيراد_متدربين_مركز_النجاح.xlsx');
      showToast('تم تحميل نموذج Excel الشامل بنجاح', 'success');
    } catch (err: any) {
      showToast(err?.message || 'فشل تحميل نموذج Excel', 'error');
    }
  };

  // Export Trainees to Excel
  const handleExportExcel = async () => {
    if (trainees.length === 0) {
      showToast('لا توجد بيانات متدربين لتصديرها', 'warning');
      return;
    }

    const exportRows = trainees.map((t, idx) => ({
      'م': idx + 1,
      'كود المتدرب': t.code,
      'الاسم رباعي': t.fullName,
      'النوع': t.gender === 'female' ? 'أنثى' : 'ذكر',
      'الهاتف': t.phone,
      'هاتف ولي الأمر': t.parentPhone || '',
      'اسم ولي الأمر': t.parentName || '',
      'الفرع': branches.find(b => b.id === t.branchId)?.name || '',
      'الدورة التدريبية': courses.find(c => c.id === t.courseId)?.name || '',
      'المجموعة': groups.find(g => g.id === t.groupId)?.name || '',
      'المدرب': trainers.find(tr => tr.id === t.trainerId)?.name || '',
      'رسوم الدورة': t.feeAmount,
      'الخصم': t.discountAmount,
      'الصافي': t.netAmount,
      'المدفوع': t.paidAmount,
      'المتبقي': t.remainingAmount,
      'النقاط': t.totalPoints,
      'الحالة': t.status === 'active' ? 'نشط' : t.status === 'completed' ? 'مكتمل' : 'متوقف',
      'تاريخ التسجيل': t.registrationDate
    }));

    try {
      await downloadSingleSheetExcel(exportRows, `كشف_متدربي_مركز_النجاح_${Date.now()}.xlsx`);
      showToast(`تم تصدير ${trainees.length} متدرب إلى ملف Excel بنجاح`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'فشل تصدير كشف المتدربين إلى Excel', 'error');
    }
  };

  // Process Excel Import File
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImportPreviewLoading(true);
    setImportResults(null);
    setImportPreviewStudents(null);

    try {
      const { sheetNames, sheets } = await readExcelFileSheets(file, '');
      const wsName = sheetNames?.[0];
      if (!wsName) {
        showToast('ملف الإكسل لا يحتوي على صفحات بيانات صالحة', 'error');
        setIsImportPreviewLoading(false);
        return;
      }
      const data = sheets[wsName] || [];

      if (!data || data.length === 0) {
        showToast('الملف فارغ أو لا يحتوي على صفوف بيانات صالحة', 'error');
        setIsImportPreviewLoading(false);
        return;
      }

      const res = await api.importPreviewTrainees({
        rows: data,
        defaultBranchId: selectedBranch !== 'all' ? selectedBranch : branches?.[0]?.id
      });

      if (res.success) {
        setImportPreviewStudents(res.students);
        setImportAvailableGroups(res.groups);
        showToast('تم تحليل وتوزيع المتدربين ذكياً بالذكاء الاصطناعي مسبقاً! يرجى مراجعة التقرير والتسكين.', 'success');
      } else {
        showToast('فشل في استيراد المعاينة', 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'خطأ أثناء قراءة ملف Excel وتحليله', 'error');
    } finally {
      setIsImportPreviewLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (!importPreviewStudents) return;
    setIsImportCommiting(true);
    try {
      const res = await api.importCommitTrainees({
        students: importPreviewStudents.map(s => ({
          fullName: s.fullName,
          nationalId: s.nationalId,
          phone: s.phone,
          parentPhone: s.parentPhone,
          parentName: s.parentName,
          address: s.address,
          notes: s.notes,
          gender: s.gender,
          age: s.age,
          feeAmount: s.feeAmount,
          discountAmount: s.discountAmount,
          paidAmount: s.paidAmount,
          class: s.class,
          grade: s.normalizedGrade || s.class,
          language: s.language,
          branchId: s.branchId,
          groupId: s.suggestedGroupId,
          courseId: s.suggestedCourseId
        }))
      });

      if (res.success) {
        showToast(`تم استيراد ${res.importedCount} متدرب بنجاح!`, 'success');
        if (res.errorsCount > 0) {
          showToast(`تم تخطي ${res.errorsCount} صفوف (مسجلين مسبقاً) لضمان عدم التكرار.`, 'info');
        }
        setImportResults({
          importedCount: res.importedCount,
          errorsCount: res.errorsCount,
          errors: res.errors
        });
        setImportPreviewStudents(null);
        loadData();
      }
    } catch (err: any) {
      showToast(err.message || 'حدث خطأ أثناء حفظ وحفظ وتسكين الطلاب', 'error');
    } finally {
      setIsImportCommiting(false);
    }
  };

  const handleCreateNewGroupsForUnassigned = () => {
    if (!importPreviewStudents) return;
    const updated = importPreviewStudents.map(st => {
      if (st.status === 'unassigned' || !st.suggestedGroupId) {
        const className = st.class || 'مجموعة جديدة';
        const placeholderId = `CREATE_NEW:${className}:${st.branchId || 'branch-1'}`;
        return {
          ...st,
          suggestedGroupId: placeholderId,
          suggestedGroupName: `➕ مجموعة ${className} (جديدة)`,
          status: 'assigned' as const,
          reason: 'تم تحويله لتأسيس مجموعة نشطة جديدة له تلقائياً'
        };
      }
      return st;
    });
    setImportPreviewStudents(updated);
    showToast('تم إسناد الطلاب غير المسكنين إلى مجموعات جديدة سيتم تأسيسها تلقائياً عند التأكيد!', 'success');
  };

  return (
    <div className="space-y-4">
      {/* Top Header & Adaptive Action Toolbar */}
      <div className="flex flex-col gap-3 bg-white/80 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700/70 p-3 sm:p-4 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.05),inset_0_1px_2px_rgba(255,255,255,0.9)] dark:shadow-none backdrop-blur-xl relative z-30">
        
        {/* Title row with stats & refresh */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 flex items-center gap-2 truncate">
              <Users className="w-5 h-5 text-amber-500 dark:text-amber-400 shrink-0" />
              <span className="truncate">إدارة الطلاب والمتدربين</span>
              <span className="text-[11px] sm:text-xs bg-amber-500/20 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-full font-mono font-bold shrink-0">
                {trainees.length}
              </span>
            </h2>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 hidden sm:block">
              تسجيل المتدربين، الحسابات المالية، التحفيز والنجوم، ملفات Excel، وطباعة البطاقات
            </p>
          </div>

          {/* Quick Refresh & View Switcher */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* View Mode Toggle: Table or Cards */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-0.5 shadow-inner">
              <button
                onClick={() => setViewMode('cards')}
                className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 ${
                  viewMode === 'cards' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
                title="عرض بطاقات تفاعلية"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="text-[11px]">بطاقات</span>
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 ${
                  viewMode === 'table' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
                title="عرض جدول مفصل"
              >
                <List className="w-3.5 h-3.5" />
                <span className="text-[11px]">جدول</span>
              </button>
            </div>

            <button
              onClick={() => {
                loadData();
                showToast('تم تحديث قائمة الطلاب بنجاح 🔄', 'success');
              }}
              className="p-2 rounded-xl bg-white dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-amber-600 dark:text-amber-400 border border-slate-200 dark:border-slate-700/80 transition-all active:scale-90 shadow-xs"
              title="تحديث البيانات يدوياً"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Adaptive Single-Row Action Buttons Toolbar */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/50">
          {/* Bulk Selection Actions (only shown when items are selected) */}
          {selectedTraineeIds.length > 0 && (
            <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/30 px-2 py-1 rounded-xl animate-in fade-in shrink-0">
              <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 ml-1 whitespace-nowrap">
                محدد: {selectedTraineeIds.length}
              </span>
              <button
                onClick={handleBulkDelete}
                className="p-1 sm:px-2 sm:py-1 rounded-lg bg-rose-950/70 hover:bg-rose-900 text-rose-300 border border-rose-500/30 text-[11px] font-bold flex items-center gap-1 transition-all active:scale-95 whitespace-nowrap"
                title="حذف المحددين"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">حذف</span>
              </button>
              <button
                onClick={handleBulkUpgrade}
                className="p-1 sm:px-2 sm:py-1 rounded-lg bg-emerald-950/70 hover:bg-emerald-900 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold flex items-center gap-1 transition-all active:scale-95 whitespace-nowrap"
                title="ترقية المحددين"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">ترقية</span>
              </button>
              <button
                onClick={() => setSelectedTraineeIds([])}
                className="p-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white text-xs"
                title="إلغاء التحديد"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Single-Row Operations Bar (always 1 row on desktop) */}
          <div className="flex items-center gap-1.5 flex-nowrap overflow-x-auto no-scrollbar w-full justify-start sm:justify-between">
            {/* Primary Action Button: Add Trainee (always visible at start) */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={handleOpenAddModal}
                className="flex items-center justify-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-[11px] shadow-md shadow-amber-500/25 border border-amber-300 transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
              >
                <UserPlus className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />
                <span>إضافة متدرب</span>
              </button>

              {/* QR Attendance Scanner Quick Button */}
              <button
                onClick={() => setIsBarcodeScannerOpen(true)}
                className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] shadow-sm border border-indigo-400/50 transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
                title="مسح باركود الكارنيه لتسجيل الحضور أو فتح البطاقة"
              >
                <QrCode className="w-3.5 h-3.5 shrink-0" />
                <span>مسح QR</span>
              </button>

              {/* AI Camera Correction */}
              <button
                onClick={() => {
                  setScannerTraineeId(undefined);
                  setIsAiScannerModalOpen(true);
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 font-bold text-[11px] border border-amber-300/80 dark:border-amber-500/30 shadow-sm backdrop-blur-md transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
                title="تصحيح واجبات واختبارات الطلاب بالكاميرا ورصد الدرجات"
              >
                <Camera className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="hidden md:inline">تصحيح بالكاميرا</span>
              </button>

              {/* Broadcast WhatsApp */}
              <button
                onClick={() => handleOpenBroadcastModal()}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-bold text-[11px] border border-emerald-300/80 dark:border-emerald-500/30 shadow-sm backdrop-blur-md transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
                title="إرسال كروت وأكواد الطلاب وبوابات الخدمات"
              >
                <MessageSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="hidden lg:inline">كروت وأكواد</span>
              </button>
            </div>

            {/* Desktop Dropdowns & Secondary Buttons */}
            <div className="hidden md:flex items-center gap-1.5 shrink-0">
              {/* Dropdown 1: Unified Import Center */}
              <div className="relative">
                <button
                  onClick={() => {
                    setExcelDropdownOpen(!excelDropdownOpen);
                    setPortalsDropdownOpen(false);
                    setToolsDropdownOpen(false);
                  }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100/90 hover:bg-slate-200/90 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[11px] border border-slate-200 dark:border-slate-700 shadow-sm backdrop-blur-md transition-all cursor-pointer active:scale-95 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300 shrink-0" />
                  <span>الاستيراد 📥</span>
                </button>
                {excelDropdownOpen && (
                  <div className="absolute left-0 mt-2 w-56 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-1.5 shadow-2xl z-[999] space-y-1 text-right max-h-[80vh] overflow-y-auto backdrop-blur-xl">
                    <button
                      onClick={() => {
                        setImportResults(null);
                        setIsImportModalOpen(true);
                        setExcelDropdownOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-amber-50 dark:hover:bg-slate-800 rounded-lg text-slate-800 dark:text-slate-200 text-xs transition-colors cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <div className="text-right">
                        <div className="font-bold">استيراد من Excel</div>
                        <div className="text-[9px] text-slate-500 dark:text-slate-400">ملفات xlsx, csv</div>
                      </div>
                    </button>
                    <button
                      onClick={() => {
                        setIsGoogleSheetsModalOpen(true);
                        setExcelDropdownOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-sky-50 dark:hover:bg-slate-800 rounded-lg text-slate-800 dark:text-slate-200 text-xs transition-colors cursor-pointer"
                    >
                      <Database className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                      <div className="text-right">
                        <div className="font-bold">استيراد من Google Sheets</div>
                        <div className="text-[9px] text-slate-500 dark:text-slate-400">جداول جوجل السحابية</div>
                      </div>
                    </button>
                    <button
                      onClick={() => {
                        setIsFormsImportModalOpen(true);
                        setExcelDropdownOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-rose-50 dark:hover:bg-slate-800 rounded-lg text-slate-800 dark:text-slate-200 text-xs transition-colors cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      <div className="text-right">
                        <div className="font-bold">استيراد من Google Forms</div>
                        <div className="text-[9px] text-slate-500 dark:text-slate-400">استمارات تسجيل الطلاب</div>
                      </div>
                    </button>

                    <div className="my-1 border-t border-slate-200 dark:border-slate-800 pt-1">
                      <button
                        onClick={() => {
                          handleDownloadTemplate('full');
                          setExcelDropdownOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-amber-50 dark:hover:bg-slate-800 rounded-lg text-amber-700 dark:text-amber-300 text-xs transition-colors cursor-pointer font-bold"
                      >
                        <Download className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span>تحميل نموذج Excel فارغ</span>
                      </button>
                      <button
                        onClick={() => {
                          handleExportExcel();
                          setExcelDropdownOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-sky-50 dark:hover:bg-slate-800 rounded-lg text-sky-700 dark:text-sky-400 text-xs transition-colors cursor-pointer font-bold"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                        <span>تصدير ملف Excel محلي</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Dropdown 2: Portals & Registration Links */}
              <div className="relative">
                <button
                  onClick={() => {
                    setPortalsDropdownOpen(!portalsDropdownOpen);
                    setExcelDropdownOpen(false);
                    setToolsDropdownOpen(false);
                  }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 dark:text-sky-300 font-bold text-[11px] border border-sky-300/80 dark:border-sky-500/30 shadow-sm backdrop-blur-md transition-all cursor-pointer active:scale-95 whitespace-nowrap"
                >
                  <LinkIcon className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span>بوابات وروابط</span>
                </button>
                {portalsDropdownOpen && (
                  <div className="absolute left-0 mt-2 w-64 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2 shadow-2xl z-[999] space-y-2 text-right max-h-[80vh] overflow-y-auto backdrop-blur-xl">
                    {/* Student Portal */}
                    <div className="p-1 space-y-1 bg-slate-50 dark:bg-slate-950/40 rounded-lg border border-slate-200 dark:border-slate-800">
                      <div className="flex items-center justify-between px-2 py-0.5">
                        <span className="text-[10px] text-slate-700 dark:text-slate-400 font-bold">بوابة الطالب الذكية</span>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => {
                            window.open('/?view=student_portal', '_blank');
                            setPortalsDropdownOpen(false);
                          }}
                          className="flex-1 py-1 px-2 bg-amber-500 text-slate-950 rounded text-[10px] font-bold text-center transition-all cursor-pointer shadow-sm"
                        >
                          فتح البوابة
                        </button>
                        <button
                          onClick={() => {
                            const link = `${getPublicBaseUrl()}/?view=student_portal`;
                            navigator.clipboard.writeText(link);
                            showToast('تم نسخ رابط بوابة الطالب بنجاح! 📋', 'success');
                            setPortalsDropdownOpen(false);
                          }}
                          className="py-1 px-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-300 rounded text-[10px] font-bold transition-all cursor-pointer"
                        >
                          نسخ الرابط
                        </button>
                        <button
                          onClick={() => {
                            const link = `${getPublicBaseUrl()}/?view=student_portal`;
                            const msg = encodeURIComponent(`🌟 *بوابة المتدرب الذكية - مركز النجاح للتدريب*\n\nرابط الدخول المباشر لمتابعة الواجبات والأنشطة والدرجات:\n🔗 ${link}`);
                            window.open(`https://wa.me/?text=${msg}`, '_blank');
                            setPortalsDropdownOpen(false);
                          }}
                          className="py-1 px-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[10px] font-bold transition-all cursor-pointer"
                          title="مشاركة عبر واتساب"
                        >
                          واتساب 💬
                        </button>
                      </div>
                    </div>

                    {/* Parent Portal */}
                    <div className="p-1 space-y-1 bg-slate-50 dark:bg-slate-950/40 rounded-lg border border-slate-200 dark:border-slate-800">
                      <div className="flex items-center justify-between px-2 py-0.5">
                        <span className="text-[10px] text-slate-700 dark:text-slate-400 font-bold">بوابة ولي الأمر</span>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => {
                            window.open('/?view=parent_portal', '_blank');
                            setPortalsDropdownOpen(false);
                          }}
                          className="flex-1 py-1 px-2 bg-gradient-to-r from-rose-600 to-pink-600 text-white rounded text-[10px] font-bold text-center transition-all cursor-pointer shadow-sm hover:from-rose-500 hover:to-pink-500"
                        >
                          فتح البوابة
                        </button>
                        <button
                          onClick={() => {
                            const link = `${getPublicBaseUrl()}/?view=parent_portal`;
                            navigator.clipboard.writeText(link);
                            showToast('تم نسخ رابط بوابة ولي الأمر بنجاح! 📋', 'success');
                            setPortalsDropdownOpen(false);
                          }}
                          className="py-1 px-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-300 rounded text-[10px] font-bold transition-all cursor-pointer"
                        >
                          نسخ الرابط
                        </button>
                        <button
                          onClick={() => {
                            const link = `${getPublicBaseUrl()}/?view=parent_portal`;
                            const msg = encodeURIComponent(`🌟 *بوابة ولي الأمر ومتابعة الأبناء - مركز النجاح للتدريب*\n\nرابط المتابعة المباشر لتقارير الحضور والدرجات والإيصالات:\n🔗 ${link}`);
                            window.open(`https://wa.me/?text=${msg}`, '_blank');
                            setPortalsDropdownOpen(false);
                          }}
                          className="py-1 px-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[10px] font-bold transition-all cursor-pointer"
                          title="مشاركة عبر واتساب"
                        >
                          واتساب 💬
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Dropdown 3: Advanced Tools */}
              <div className="relative">
                <button
                  onClick={() => {
                    setToolsDropdownOpen(!toolsDropdownOpen);
                    setExcelDropdownOpen(false);
                    setPortalsDropdownOpen(false);
                  }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 text-purple-700 dark:text-purple-300 font-bold text-[11px] border border-purple-300/80 dark:border-purple-500/30 shadow-sm backdrop-blur-md transition-all cursor-pointer active:scale-95 whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                  <span>أدوات متقدمة</span>
                </button>
                {toolsDropdownOpen && (
                  <div className="absolute left-0 mt-2 w-64 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-1.5 shadow-2xl z-[999] space-y-1 text-right max-h-[80vh] overflow-y-auto backdrop-blur-xl">
                    <button
                      onClick={() => {
                        setIsPromotionModalOpen(true);
                        setToolsDropdownOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-purple-50 dark:hover:bg-slate-800 rounded-lg text-slate-800 dark:text-slate-200 text-xs transition-colors cursor-pointer"
                    >
                      <GraduationCap className="w-4 h-4 text-purple-600 dark:text-indigo-400 shrink-0" />
                      <div>
                        <div className="font-bold">تصعيد وترقية الطلاب 🎓</div>
                        <div className="text-[9px] text-slate-500 dark:text-slate-400">للأعوام الدراسية الجديدة والمجموعات</div>
                      </div>
                    </button>
                    <button
                      onClick={() => {
                        handleBatchSyncRecords();
                        setToolsDropdownOpen(false);
                      }}
                      disabled={isSyncingBatch}
                      className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-amber-50 dark:hover:bg-slate-800 rounded-lg text-slate-800 dark:text-slate-200 text-xs transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <div>
                        <div className="font-bold">مزامنة وتحديث الكشوفات ⚡</div>
                        <div className="text-[9px] text-slate-500 dark:text-slate-400">فحص الخصومات والإخوة وتواريخ الميلاد</div>
                      </div>
                    </button>
                    <button
                      onClick={() => {
                        setIsDuplicatesModalOpen(true);
                        setToolsDropdownOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-rose-50 dark:hover:bg-slate-800 rounded-lg text-rose-700 dark:text-rose-300 text-xs transition-colors border-t border-slate-200 dark:border-slate-800 font-bold cursor-pointer"
                    >
                      <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      <div>
                        <div className="font-bold">فحص الطلاب المكررين 🔍</div>
                        <div className="text-[9px] text-slate-500 dark:text-slate-400">كشف وتدقيق المكررين مع التسامح في (أ/ا، ة/هـ، ى/ي)</div>
                      </div>
                    </button>
                    <button
                      onClick={() => {
                        handleOpenCodeAuditModal();
                        setToolsDropdownOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-amber-50 dark:hover:bg-slate-800 rounded-lg text-amber-700 dark:text-amber-300 text-xs transition-colors border-t border-slate-200 dark:border-slate-800 font-bold cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <div>
                        <div className="font-bold">فحص وتصحيح أكواد الطلاب 🏷️</div>
                        <div className="text-[9px] text-slate-500 dark:text-slate-400">توحيد البادئات (A/B/C/D...) وترتيب الأكواد بالتسلسل</div>
                      </div>
                    </button>
                  </div>
                )}
              </div>

              {/* Share Registration Link & QR (Desktop) */}
              <button
                onClick={() => setIsShareModalOpen(true)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 font-bold text-[11px] shadow-sm border border-amber-300/80 dark:border-amber-500/30 cursor-pointer active:scale-95 transition-all backdrop-blur-md whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>الباركود</span>
              </button>
            </div>

            {/* Mobile "More Tools / المزيد ⋯" Button */}
            <button
              onClick={() => setIsMobileToolsDrawerOpen(true)}
              className="md:hidden flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[11px] font-bold transition-all active:scale-95 whitespace-nowrap shrink-0"
              title="المزيد من الأدوات والعمليات"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>أدوات ⋯</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar with Mobile Accordion Toggle */}
      <div className="bg-white/80 dark:bg-slate-800/40 p-3 rounded-2xl border border-slate-200/90 dark:border-slate-700/60 shadow-[0_8px_30px_rgba(0,0,0,0.05),inset_0_1px_2px_rgba(255,255,255,0.9)] dark:shadow-none backdrop-blur-xl space-y-2.5">
        {/* Top Search Input & Mobile Filter Toggle */}
        <div className="flex items-center gap-2">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="بحث بالاسم، الكود، الهاتف، القومي..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadData()}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500 shadow-xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Mobile Filter Toggle Button */}
          <button
            onClick={() => setIsMobileFiltersOpen(!isMobileFiltersOpen)}
            className={`sm:hidden flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all active:scale-95 ${
              isMobileFiltersOpen || selectedBranch !== 'all' || selectedCourse !== 'all' || selectedGroup !== 'all' || selectedTrainer !== 'all' || selectedStatus !== 'all' || selectedPaymentStatus !== 'all'
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-800 dark:text-amber-300'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>تصفية</span>
          </button>
        </div>

        {/* Filters Grid: Always visible on tablet/desktop (sm:), collapsible on mobile */}
        <div className={`${isMobileFiltersOpen ? 'grid' : 'hidden sm:grid'} grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/80 dark:border-slate-700/60`}>
          
          {/* Sort By Filter */}
          <div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500 shadow-xs"
            >
              <option value="created_desc">الأحدث إضافة</option>
              <option value="created_asc">الأقدم إضافة</option>
              <option value="name_asc">الاسم (أ - ي)</option>
              <option value="name_desc">الاسم (ي - أ)</option>
              <option value="code_asc">الكود (تصاعدي)</option>
              <option value="code_desc">الكود (تنازلي)</option>
              <option value="points_desc">الأعلى نقاطاً</option>
              <option value="points_asc">الأقل نقاطاً</option>
              <option value="debt_desc">الأعلى مديونية</option>
            </select>
          </div>

          {/* Branch Filter */}
          <div>
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500 shadow-xs"
            >
              <option value="all">جميع الفروع</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Course Filter */}
          <div>
            <select
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500 shadow-xs"
            >
              <option value="all">جميع الدورات ({availableFilterCourses.length})</option>
              {availableFilterCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Group Filter */}
          <div>
            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500 shadow-xs"
            >
              <option value="all">جميع المجموعات ({availableFilterGroups.length})</option>
              {availableFilterGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500 shadow-xs"
            >
              <option value="all">جميع الحالات</option>
              <option value="active">نشط ومستمر</option>
              <option value="completed">أتم الدورة</option>
              <option value="dropped">منسحب / متوقف</option>
            </select>
          </div>

          {/* Payment Subscription Filter */}
          <div>
            <select
              value={selectedPaymentStatus}
              onChange={(e) => setSelectedPaymentStatus(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500 shadow-xs"
            >
              <option value="all">جميع الاشتراكات</option>
              <option value="reminder_window">🚨 تنبيه السداد (من 28 لـ 5)</option>
              <option value="unpaid">🔴 غير مسدد الاشتراك</option>
              <option value="paid">✅ مسدد بالكامل</option>
              <option value="exempt">🎓 معفي من الاشتراك</option>
            </select>
          </div>
        </div>
      </div>

      {/* Mobile Tools Bottom Sheet / Drawer */}
      {isMobileToolsDrawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm flex flex-col justify-end animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 rounded-t-3xl p-4 max-h-[85vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500 dark:text-amber-400" />
                <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">عمليات وأدوات إدارة المتدربين</h3>
              </div>
              <button
                onClick={() => setIsMobileToolsDrawerOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Excel Operations Grid */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-600 dark:text-slate-400">ملفات وإكسل 📊</h4>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    handleDownloadTemplate('full');
                    setIsMobileToolsDrawerOpen(false);
                  }}
                  className="p-3 bg-slate-50 hover:bg-amber-50/50 dark:bg-slate-850 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl flex flex-col items-center gap-1.5 text-center transition-all active:scale-95"
                >
                  <Download className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">تحميل نموذج Excel</span>
                </button>

                <button
                  onClick={() => {
                    setImportResults(null);
                    setIsImportModalOpen(true);
                    setIsMobileToolsDrawerOpen(false);
                  }}
                  className="p-3 bg-slate-50 hover:bg-emerald-50/50 dark:bg-slate-850 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl flex flex-col items-center gap-1.5 text-center transition-all active:scale-95"
                >
                  <Upload className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">استيراد من Excel</span>
                </button>

                <button
                  onClick={() => {
                    handleExportExcel();
                    setIsMobileToolsDrawerOpen(false);
                  }}
                  className="p-3 bg-slate-50 hover:bg-cyan-50/50 dark:bg-slate-850 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl flex flex-col items-center gap-1.5 text-center transition-all active:scale-95"
                >
                  <FileSpreadsheet className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">تصدير ملف Excel</span>
                </button>

                <button
                  onClick={() => {
                    setIsGoogleSheetsModalOpen(true);
                    setIsMobileToolsDrawerOpen(false);
                  }}
                  className="p-3 bg-emerald-50/50 hover:bg-emerald-50 dark:bg-slate-850 dark:hover:bg-slate-800 border border-emerald-300 dark:border-emerald-500/30 rounded-xl flex flex-col items-center gap-1.5 text-center transition-all active:scale-95"
                >
                  <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Google Sheets 📊</span>
                </button>
              </div>
            </div>

            {/* Smart Portals & Links */}
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <h4 className="text-xs font-bold text-slate-600 dark:text-slate-400">البوابات والروابط 📱</h4>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    window.open('/?view=student_portal', '_blank');
                    setIsMobileToolsDrawerOpen(false);
                  }}
                  className="p-3 bg-indigo-50/50 hover:bg-indigo-50 dark:bg-slate-850 dark:hover:bg-slate-800 border border-indigo-200 dark:border-slate-700/80 rounded-xl flex flex-col items-center gap-1 text-center transition-all active:scale-95"
                >
                  <GraduationCap className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <span className="text-xs font-bold text-indigo-950 dark:text-slate-200">بوابة الطالب الذكية</span>
                </button>

                <button
                  onClick={() => {
                    window.open('/?view=parent_portal', '_blank');
                    setIsMobileToolsDrawerOpen(false);
                  }}
                  className="p-3 bg-teal-50/50 hover:bg-teal-50 dark:bg-slate-850 dark:hover:bg-slate-800 border border-teal-200 dark:border-slate-700/80 rounded-xl flex flex-col items-center gap-1 text-center transition-all active:scale-95"
                >
                  <UserCheck className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                  <span className="text-xs font-bold text-teal-950 dark:text-slate-200">بوابة ولي الأمر</span>
                </button>
              </div>
            </div>

            {/* Advanced Upgrades & Sync */}
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <h4 className="text-xs font-bold text-slate-600 dark:text-slate-400">أدوات متقدمة ⚡</h4>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setIsPromotionModalOpen(true);
                    setIsMobileToolsDrawerOpen(false);
                  }}
                  className="p-3 bg-amber-50/50 hover:bg-amber-50 dark:bg-slate-850 dark:hover:bg-slate-800 border border-amber-200 dark:border-slate-700/80 rounded-xl flex flex-col items-center gap-1 text-center transition-all active:scale-95"
                >
                  <Award className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  <span className="text-xs font-bold text-amber-950 dark:text-slate-200">تصعيد وترقية الطلاب</span>
                </button>

                <button
                  onClick={() => {
                    handleBatchSyncRecords();
                    setIsMobileToolsDrawerOpen(false);
                  }}
                  disabled={isSyncingBatch}
                  className="p-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-850 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl flex flex-col items-center gap-1 text-center transition-all active:scale-95 disabled:opacity-50"
                >
                  <Zap className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">مزامنة الكشوفات</span>
                </button>

                <button
                  onClick={() => {
                    handleOpenCodeAuditModal();
                    setIsMobileToolsDrawerOpen(false);
                  }}
                  className="col-span-2 p-3 bg-amber-50 hover:bg-amber-100/60 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 rounded-xl flex items-center justify-center gap-2 text-center transition-all active:scale-95"
                >
                  <Sparkles className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  <span className="text-xs font-bold text-amber-900 dark:text-amber-300">فحص وتصحيح أكواد الطلاب حسب الصفوف 🏷️</span>
                </button>
              </div>
            </div>

            {/* Share QR */}
            <button
              onClick={() => {
                setIsShareModalOpen(true);
                setIsMobileToolsDrawerOpen(false);
              }}
              className="w-full p-3 bg-amber-500/15 hover:bg-amber-500/25 dark:bg-amber-500/10 border border-amber-400 dark:border-amber-500/30 text-amber-900 dark:text-amber-400 rounded-xl font-bold text-xs flex items-center justify-center gap-2 active:scale-95 transition-all"
            >
              <Share2 className="w-4 h-4" />
              <span>مشاركة رابط التسجيل والباركود QR</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Bulk Actions Toolbar when Trainees are Selected */}
      {selectedTraineeIds.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 p-3 rounded-2xl flex flex-wrap items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
            <CheckSquare className="w-4 h-4" />
            <span>تم تحديد {selectedTraineeIds.length} متدرب</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setDeleteConfirm({ isOpen: true, type: 'bulk' });
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-950/60 hover:bg-rose-900 text-rose-300 rounded-xl font-bold text-xs border border-rose-800/50 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف</span>
            </button>
            <button
              onClick={handleBulkUpgrade}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-950/60 hover:bg-emerald-900 text-emerald-300 rounded-xl font-bold text-xs border border-emerald-800/50 transition-all"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              <span>ترقية</span>
            </button>
            <button
              onClick={() => setIsBulkAssignModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-950/60 hover:bg-indigo-900 text-indigo-300 rounded-xl font-bold text-xs border border-indigo-800/50 transition-all"
            >
              <Users className="w-3.5 h-3.5" />
              <span>تكوين مجموعة / نقل</span>
            </button>
            <button
              onClick={() => {
                const selectedList = trainees.filter(t => selectedTraineeIds.includes(t.id));
                handleOpenStarModal(selectedList);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 rounded-xl font-bold text-xs shadow-md transition-all"
            >
              <Star className="w-3.5 h-3.5 fill-slate-950" />
              <span>منح نجوم ({selectedTraineeIds.length})</span>
            </button>
            <button
              onClick={() => setSelectedTraineeIds([])}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold border border-slate-700 transition-colors"
            >
              إلغاء التحديد
            </button>
          </div>
        </div>
      )}

      {/* Active Branch Notice Banner */}
      {selectedBranch !== 'all' && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3 px-4 flex flex-wrap items-center justify-between gap-3 text-xs shadow-xs">
          <div className="flex items-center gap-2">
            <Building className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="text-slate-800 dark:text-slate-200">
              يتم حالياً تصفية القائمة لعرض طلاب <strong className="text-amber-700 dark:text-amber-300">({branches.find(b => b.id === selectedBranch)?.name || selectedBranch})</strong> فقط.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedBranch('all');
              setSelectedCourse('all');
              setSelectedGroup('all');
            }}
            className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-bold transition-all shadow-xs shrink-0 cursor-pointer text-xs"
          >
            عرض جميع الفروع (إظهار طلاب بدر والنجاح معاً)
          </button>
        </div>
      )}

      {/* Trainees Content: Table View OR Cards View */}
      {viewMode === 'cards' ? (
        /* ------------------ CARDS GRID VIEW ------------------ */
        isLoading ? (
          <div className="py-16 text-center text-slate-500 dark:text-slate-400 bg-slate-50/80 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-xs">
            <div className="inline-block w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mb-3" />
            <p className="font-bold text-sm text-slate-700 dark:text-slate-300">جاري تحميل بطاقات المتدربين...</p>
          </div>
        ) : filteredTrainees.length === 0 ? (
          <div className="py-16 text-center text-slate-500 dark:text-slate-400 bg-slate-50/80 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700/60 p-6 flex flex-col items-center justify-center gap-3 shadow-xs">
            <Users className="w-10 h-10 text-slate-400 dark:text-slate-500 stroke-[1.5]" />
            <p className="text-slate-800 dark:text-slate-200 font-black text-sm">لا توجد سجلات متدربين مطابقة للبحث أو الفلاتر المحددة.</p>
            {(selectedBranch !== 'all' || selectedCourse !== 'all' || selectedGroup !== 'all' || selectedTrainer !== 'all' || selectedStatus !== 'all' || selectedPaymentStatus !== 'all' || searchQuery.trim()) && (
              <button
                onClick={() => {
                  setSelectedBranch('all');
                  setSelectedCourse('all');
                  setSelectedGroup('all');
                  setSelectedTrainer('all');
                  setSelectedStatus('all');
                  setSelectedPaymentStatus('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black transition-all shadow-sm"
              >
                إعادة ضبط جميع الفلاتر وعرض كل المتدربين
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {paginatedTrainees.map((t) => {
              const branch = branches.find((b) => b.id === t.branchId);
              const course = courses.find((c) => c.id === t.courseId);
              const group = groups.find((g) => g.id === t.groupId);
              const isSelected = selectedTraineeIds.includes(t.id);
              const tier = getTraineeStarTier(t.totalPoints || t.points || 0);
              const payInfo = getTraineePaymentStatusInfo(t);

              return (
                <div
                  key={t.id}
                  className={`bg-gradient-to-br from-white via-slate-50/95 to-amber-50/40 dark:from-slate-900/90 dark:via-slate-900/95 dark:to-slate-850 border rounded-2xl shadow-[0_20px_50px_rgba(15,23,42,0.14),0_4px_16px_rgba(217,119,6,0.08)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] hover:-translate-y-2 hover:from-amber-50/95 hover:via-amber-50/80 hover:to-amber-100/70 dark:hover:from-slate-800 dark:hover:via-slate-800 dark:hover:to-amber-950/35 hover:shadow-[0_30px_70px_rgba(217,119,6,0.28),0_10px_25px_rgba(15,23,42,0.2)] overflow-hidden backdrop-blur-md transition-all duration-200 flex flex-col justify-between relative group ${
                    isSelected ? 'border-amber-500 ring-2 ring-amber-500/50 shadow-[0_25px_60px_rgba(217,119,6,0.25)]' : 'border-amber-300/80 dark:border-slate-700/85 ring-1 ring-slate-900/5 dark:ring-white/5 hover:border-amber-500 hover:ring-2 hover:ring-amber-400/50'
                  }`}
                >
                  {/* Card Header with 3D Light Gradient */}
                  <div className="p-3.5 bg-gradient-to-r from-slate-100/90 via-slate-50 to-amber-50/60 dark:from-slate-900/90 dark:to-slate-850 border-b border-amber-200/60 dark:border-slate-700/60 flex items-center justify-between shadow-xs">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedTraineeIds(prev =>
                            isSelected ? prev.filter(id => id !== t.id) : [...prev, t.id]
                          );
                        }}
                        className="text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
                      >
                        {isSelected ? <CheckSquare className="w-4 h-4 text-amber-500" /> : <Square className="w-4 h-4" />}
                      </button>
                      <span className="font-mono text-xs font-bold bg-amber-50 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 px-2 py-0.5 rounded border border-amber-300/80 dark:border-amber-500/30 shadow-xs">
                        {t.code}
                      </span>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        t.status === 'active'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40'
                          : t.status === 'completed'
                          ? 'bg-sky-50 text-sky-800 border-sky-300 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/40'
                          : 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/40'
                      }`}
                    >
                      {t.status === 'active' ? 'نشط' : t.status === 'completed' ? 'مكتمل' : 'متوقف'}
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 space-y-3.5 text-right">
                    {/* Student Info */}
                    <div className="flex items-center gap-3">
                      {getTraineePhoto(t) ? (
                        <img
                          src={getTraineePhoto(t)}
                          alt={t.fullName}
                          className="w-12 h-12 rounded-xl object-cover border border-amber-500/50 shadow-md shrink-0 cursor-pointer"
                          onClick={() => handleOpenProfile(t)}
                        />
                      ) : (
                        <div
                          onClick={() => handleOpenProfile(t)}
                          className="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-400 text-slate-950 flex items-center justify-center font-black text-lg shadow-md shrink-0 cursor-pointer"
                        >
                          {t.fullName?.charAt(0) || '?'}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <h4
                          onClick={() => handleOpenProfile(t)}
                          className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate hover:text-amber-600 dark:hover:text-amber-300 transition-colors cursor-pointer"
                          title={t.fullName}
                        >
                          {t.fullName}
                        </h4>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium truncate mt-0.5">
                          {course?.name || 'دورة تدريبية'} {group?.name ? `• ${group.name}` : ''}
                        </p>
                        <div className="flex items-center gap-1 text-[10px] text-indigo-700 dark:text-indigo-400 font-bold mt-0.5 flex-wrap" title="تاريخ التحاق وتسجيل المتدرب">
                          <Calendar className="w-3 h-3 shrink-0 text-indigo-500" />
                          <span>الالتحاق: {formatArabicDateWithDay(t.registrationDate || t.enrollmentDate || t.subscriptionStartDate || t.createdAt)}</span>
                          {t.stoppedDate && (
                            <span className="px-1.5 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-700/50">
                              ⏸️ متوقف من {t.stoppedDate}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-500 font-mono mt-0.5">
                          {t.phone} {t.parentPhone ? `| و.أ: ${t.parentPhone}` : ''}
                        </p>
                      </div>
                    </div>

                    {/* Stars & Gamification Interactive Section */}
                    <div className="bg-amber-50/50 dark:bg-slate-900/80 p-3 rounded-xl border border-amber-200/60 dark:border-slate-700/60 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${tier.badgeColor}`}>
                          {tier.name}
                        </span>
                        <div className="flex items-center gap-1 font-mono font-bold text-amber-700 dark:text-amber-400 text-xs">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          <span>{t.totalPoints || t.points || 0} نقطة</span>
                        </div>
                      </div>

                      {/* Quick Star Buttons */}
                      <div className="pt-1.5 border-t border-amber-200/60 dark:border-slate-800 flex items-center justify-between gap-1.5">
                        <span className="text-[10px] text-slate-600 dark:text-slate-400 font-bold">منح نجوم:</span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleQuickAward(t, 1, 'مشاركة وتفاعل إيجابي ⭐')}
                            className="px-2 py-1 bg-white/90 hover:bg-amber-50 text-amber-800 border border-amber-300/80 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-amber-300 dark:border-amber-500/40 rounded-lg text-[11px] font-bold shadow-xs transition-colors"
                            title="إضافة 1 نجمة (+10 نقاط)"
                          >
                            +1 ⭐
                          </button>
                          <button
                            onClick={() => handleQuickAward(t, 2, 'إتمام الواجب والتطبيق العملي ⭐⭐')}
                            className="px-2 py-1 bg-white/90 hover:bg-amber-50 text-amber-800 border border-amber-300/80 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-amber-300 dark:border-amber-500/40 rounded-lg text-[11px] font-bold shadow-xs transition-colors"
                            title="إضافة 2 نجوم (+20 نقطة)"
                          >
                            +2 ⭐
                          </button>
                          <button
                            onClick={() => handleQuickAward(t, 5, 'تفوق واختبار متميز 🌟')}
                            className="px-2 py-1 bg-white/90 hover:bg-amber-50 text-amber-800 border border-amber-300/80 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-amber-300 dark:border-amber-500/40 rounded-lg text-[11px] font-bold shadow-xs transition-colors"
                            title="إضافة 5 نجوم (+50 نقطة)"
                          >
                            +5 🌟
                          </button>
                          <button
                            onClick={() => handleOpenStarModal(t)}
                            className="p-1 bg-white/90 hover:bg-amber-50 text-amber-700 border border-amber-300/80 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-amber-400 dark:border-slate-700 rounded-lg shadow-xs transition-colors"
                            title="تخصيص النجوم مع السبب"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Financial Summary & Subscription Status */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] bg-slate-50/80 dark:bg-slate-900/40 p-2 rounded-xl border border-slate-200/80 dark:border-slate-800">
                        <span className="text-slate-600 dark:text-slate-400 font-bold">المدفوع / المتبقي:</span>
                        <div className="font-mono font-bold">
                          <span className="text-sky-700 dark:text-emerald-400">{t.paidAmount}</span>
                          <span className="text-slate-400 dark:text-slate-600 mx-1">/</span>
                          {t.status === 'suspended' ? (
                            <span className="text-slate-500 dark:text-slate-400 text-[10px]">متوقف (0 ج.م)</span>
                          ) : t.status === 'dropped' ? (
                            <span className="text-stone-500 dark:text-stone-400 text-[10px]">منسحب (0 ج.م)</span>
                          ) : !t.groupId || t.groupId === 'unassigned' ? (
                            <span className="text-amber-600 dark:text-amber-400 text-[10px]">غير مسكن (0 ج.م)</span>
                          ) : t.remainingAmount > 0 ? (
                            <span className="text-rose-700 dark:text-rose-400">{t.remainingAmount} ج.م</span>
                          ) : (
                            <span className="text-emerald-700 dark:text-emerald-400 text-[10px]">خالص ✓</span>
                          )}
                        </div>
                      </div>
                      <div className={`p-1.5 rounded-xl text-center text-[11px] font-bold border ${payInfo.statusBadgeClass}`}>
                        <span>{payInfo.statusLabel}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card Actions Footer */}
                  <div className="p-3 bg-white/70 dark:bg-slate-900/80 border-t border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between gap-1 backdrop-blur-md">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {/* Star Button */}
                      <button
                        onClick={() => handleOpenStarModal(t)}
                        className="p-2 rounded-xl border transition-all cursor-pointer active:scale-95 flex items-center justify-center
                          bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 hover:from-amber-200 hover:to-amber-300 text-stone-950 border-amber-200 shadow-[0_4px_14px_rgba(245,158,11,0.35),inset_0_1px_1px_rgba(255,255,255,0.8)]
                          dark:bg-gradient-to-b dark:from-amber-400 dark:via-yellow-400 dark:to-amber-500 dark:border-yellow-200 dark:shadow-md dark:shadow-amber-500/25"
                        title="منح نجوم وتكريم"
                      >
                        <Star className="w-4 h-4 fill-stone-950 text-stone-950" />
                      </button>

                      {/* Payment */}
                      <button
                        onClick={() => handleOpenPaymentModal(t)}
                        className="p-2 rounded-xl transition-all cursor-pointer active:scale-95 border
                          bg-white/80 hover:bg-emerald-50 text-emerald-700 border-emerald-300/80 shadow-[0_4px_12px_rgba(16,185,129,0.18),inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-md
                          dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:hover:text-emerald-400 dark:border-slate-700 dark:shadow-none"
                        title="تسجيل دفعة وسند قبض"
                      >
                        <CreditCard className="w-4 h-4" />
                      </button>

                      {/* Digital ID Card */}
                      <button
                        onClick={() => setSelectedDigitalCardTrainee(t)}
                        className="p-2 rounded-xl transition-all cursor-pointer active:scale-95 border
                          bg-white/80 hover:bg-rose-50 text-rose-700 border-rose-300/80 shadow-[0_4px_12px_rgba(244,63,94,0.18),inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-md
                          dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:hover:text-rose-400 dark:border-slate-700 dark:shadow-none"
                        title="كارت المتدرب الرقمي المعتمد مع اللوجو والترحيب وتحميل صورة"
                      >
                        <Sparkles className="w-4 h-4" />
                      </button>

                      {/* WhatsApp / Student Card Broadcast */}
                      <button
                        onClick={() => handleOpenBroadcastModal(t)}
                        className="p-2 rounded-xl transition-all cursor-pointer active:scale-95 border
                          bg-white/80 hover:bg-teal-50 text-teal-700 border-teal-300/80 shadow-[0_4px_12px_rgba(20,184,166,0.18),inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-md
                          dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:hover:text-emerald-400 dark:border-slate-700 dark:shadow-none"
                        title="إرسال كارت وبيانات كود المتدرب وروابط البوابات"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {/* Full Profile */}
                      <button
                        onClick={() => handleOpenProfile(t)}
                        className="p-2 rounded-xl transition-all cursor-pointer active:scale-95 border
                          bg-white/80 hover:bg-blue-50 text-blue-700 border-blue-300/80 shadow-[0_4px_12px_rgba(59,130,246,0.18),inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-md
                          dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:hover:text-amber-400 dark:border-slate-700 dark:shadow-none"
                        title="الملف الشامل"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {/* Edit */}
                      <button
                        onClick={() => handleOpenEditModal(t)}
                        className="p-2 rounded-xl transition-all cursor-pointer active:scale-95 border
                          bg-white/80 hover:bg-amber-50 text-amber-700 border-amber-300/80 shadow-[0_4px_12px_rgba(245,158,11,0.18),inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-md
                          dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:hover:text-rose-400 dark:border-slate-700 dark:shadow-none"
                        title="تعديل"
                      >
                        <Edit className="w-4 h-4" />
                      </button>

                      {/* USB Flash Drive Export (8th button) */}
                      <button
                        onClick={() => handleOpenFlashDrive(t)}
                        className="p-2 rounded-xl transition-all cursor-pointer active:scale-95 border
                          bg-white/80 hover:bg-indigo-50 text-indigo-700 border-indigo-300/80 shadow-[0_4px_12px_rgba(99,102,241,0.18),inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-md
                          dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-indigo-300 dark:hover:text-indigo-200 dark:border-indigo-500/40 dark:shadow-none"
                        title="حفظ بيانات الطالب مباشرة على الفلاشة (USB)"
                      >
                        <HardDrive className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        /* ------------------ TABLE VIEW ------------------ */
        <div className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-xl overflow-hidden backdrop-blur-md">
          <div className="overflow-x-auto lg:overflow-x-visible custom-scrollbar relative">
            <table className="w-full text-right text-xs table-auto">
              <thead className="bg-slate-100 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700 select-none">
                <tr>
                  <th className="px-2 py-2.5 w-7 text-center">
                    <button
                      onClick={() => {
                        if (selectedTraineeIds.length === filteredTrainees.length) {
                          setSelectedTraineeIds([]);
                        } else {
                          setSelectedTraineeIds(filteredTrainees.map(t => t.id));
                        }
                      }}
                      className="text-slate-500 hover:text-amber-500 dark:text-slate-400 dark:hover:text-amber-400 transition-colors"
                    >
                      {selectedTraineeIds.length === filteredTrainees.length && filteredTrainees.length > 0 ? (
                        <CheckSquare className="w-4 h-4 text-amber-500" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="px-2 py-2.5">المتدرب / الكود</th>
                  <th className="px-2 py-2.5">الدورة / المجموعة</th>
                  <th className="px-2 py-2.5">الهاتف</th>
                  <th className="px-2 py-2.5">المالية</th>
                  <th className="px-1.5 py-2.5 text-center whitespace-nowrap">النقاط</th>
                  <th className="px-1.5 py-2.5 text-center whitespace-nowrap">الحالة</th>
                  <th className="px-2 py-2.5 text-center w-[132px] border-r border-slate-200/80 dark:border-slate-700/70">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700/60 text-slate-800 dark:text-slate-200">
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500 dark:text-slate-400">
                      <div className="inline-block w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin ml-2" />
                      <span className="font-bold text-xs text-slate-700 dark:text-slate-300">جاري تحميل سجلات المتدربين...</span>
                    </td>
                  </tr>
                ) : filteredTrainees.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500 dark:text-slate-400">
                      <div className="flex flex-col items-center justify-center gap-2.5">
                        <Users className="w-8 h-8 text-slate-400 dark:text-slate-500 stroke-[1.5]" />
                        <p className="text-slate-800 dark:text-slate-200 font-black text-sm">لا توجد سجلات متدربين مطابقة للبحث أو الفلتر المحدد.</p>
                        {(selectedBranch !== 'all' || selectedCourse !== 'all' || selectedGroup !== 'all' || selectedTrainer !== 'all' || selectedStatus !== 'all' || selectedPaymentStatus !== 'all' || searchQuery.trim()) && (
                          <button
                            onClick={() => {
                              setSelectedBranch('all');
                              setSelectedCourse('all');
                              setSelectedGroup('all');
                              setSelectedTrainer('all');
                              setSelectedStatus('all');
                              setSelectedPaymentStatus('all');
                              setSearchQuery('');
                            }}
                            className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black transition-all mt-1 shadow-sm"
                          >
                            إعادة ضبط الفلاتر وعرض الجميع
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedTrainees.map((t) => {
                    const branch = branches.find((b) => b.id === t.branchId);
                    const course = courses.find((c) => c.id === t.courseId);
                    const group = groups.find((g) => g.id === t.groupId);
                    const isSelected = selectedTraineeIds.includes(t.id);
                    const tier = getTraineeStarTier(t.totalPoints || t.points || 0);
                    const payInfo = getTraineePaymentStatusInfo(t);

                    return (
                      <tr
                        key={t.id}
                        className={`group/row hover:bg-amber-100/95 dark:hover:bg-amber-500/20 hover:shadow-[inset_-4px_0_0_#f59e0b] transition-all duration-150 ${
                          isSelected ? 'bg-amber-100/85 dark:bg-amber-500/15 shadow-[inset_-4px_0_0_#f59e0b]' : ''
                        }`}
                      >
                        {/* Select checkbox */}
                        <td className="px-2 py-2.5 text-center align-middle">
                          <button
                            onClick={() => {
                              setSelectedTraineeIds(prev =>
                                isSelected ? prev.filter(id => id !== t.id) : [...prev, t.id]
                              );
                            }}
                            className="text-slate-400 hover:text-amber-500 transition-colors"
                          >
                            {isSelected ? <CheckSquare className="w-4 h-4 text-amber-500" /> : <Square className="w-4 h-4" />}
                          </button>
                        </td>

                        {/* Name + Code + Branch + Photo Avatar */}
                        <td className="px-2 py-2 align-middle">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="relative shrink-0">
                              {getTraineePhoto(t) ? (
                                <img
                                  src={getTraineePhoto(t)}
                                  alt={t.fullName}
                                  className="w-9 h-9 rounded-xl object-cover shadow-2xs border border-slate-200 dark:border-slate-700/50"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500/15 via-amber-400/25 to-amber-500/35 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center font-black text-xs text-amber-700 dark:text-amber-400 shadow-2xs border border-amber-300/60 dark:border-slate-600/50">
                                  {t.fullName?.charAt(0) || '?'}
                                </div>
                              )}
                              {t.status === 'active' && (
                                <div className="absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full"></div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div
                                className="cursor-pointer font-black text-xs text-slate-900 dark:text-slate-100 group-hover/row:text-amber-800 dark:group-hover/row:text-amber-300 transition-colors leading-snug break-words"
                                onClick={() => handleOpenProfile(t)}
                                title={t.fullName}
                              >
                                {t.fullName}
                              </div>
                              <div className="flex flex-wrap items-center gap-1 mt-0.5">
                                <span className="bg-amber-50 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300 px-1.5 py-0.2 rounded border border-amber-300/70 dark:border-amber-500/30 font-mono font-bold text-[10px]">
                                  {t.code}
                                </span>
                                <span className="text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-1.5 py-0.2 rounded border border-slate-200 dark:border-slate-700 truncate max-w-[110px]">
                                  {branch?.name || 'الفرع الرئيسي'}
                                </span>
                              </div>
                              {t.parentName && (
                                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5" title={`ولي الأمر: ${t.parentName}`}>
                                  ولي الأمر: <span className="text-slate-700 dark:text-slate-300 font-medium">{t.parentName}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Course / Group */}
                        <td className="px-2 py-2 align-middle">
                          <div className="font-bold text-slate-900 dark:text-slate-100 text-[11px] leading-snug">{course?.name || 'دورة عامة'}</div>
                          <div className="text-[10px] text-slate-600 dark:text-slate-400 font-medium mt-0.5">{group?.name || 'مجموعة 1'}</div>
                          <div className="text-[9px] text-indigo-700 dark:text-indigo-400 font-bold mt-0.5 flex items-center gap-1">
                            <Calendar className="w-2.5 h-2.5 shrink-0" />
                            <span>{t.startBillingMonth || (t.subscriptionStartDate ? formatYearMonthName(parseYearMonthKey(t.subscriptionStartDate)) : 'سبتمبر 2026')}</span>
                          </div>
                        </td>

                        {/* Phone */}
                        <td className="px-2 py-2 font-mono text-[11px] text-slate-800 dark:text-slate-300 align-middle whitespace-nowrap">
                          <div className="font-semibold">{t.phone}</div>
                          {t.parentPhone && (
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{t.parentPhone}</div>
                          )}
                        </td>

                        {/* Combined Financials: Fee / Paid / Remaining */}
                        <td className="px-2 py-2 font-mono align-middle">
                          <div className="flex flex-col gap-0.5 items-start text-[10px]">
                            <div className="flex items-center gap-1.5 whitespace-nowrap">
                              <span className="text-slate-500 dark:text-slate-400 font-sans">رسوم:</span>
                              <span className="font-bold text-slate-800 dark:text-slate-200">{t.netAmount}</span>
                              <span className="text-slate-300 dark:text-slate-600">|</span>
                              <span className="font-bold text-emerald-600 dark:text-emerald-400">{t.paidAmount} ✓</span>
                            </div>
                            {t.status === 'suspended' ? (
                              <span className="text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[10px] font-bold">
                                0 ج.م (متوقف)
                              </span>
                            ) : t.status === 'dropped' ? (
                              <span className="text-stone-600 bg-stone-100 dark:bg-stone-800 dark:text-stone-300 px-1.5 py-0.5 rounded border border-stone-200 dark:border-stone-700 text-[10px] font-bold">
                                0 ج.م (منسحب)
                              </span>
                            ) : !t.groupId || t.groupId === 'unassigned' ? (
                              <span className="text-amber-700 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-300 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-700 text-[10px] font-bold">
                                غير مسكن
                              </span>
                            ) : t.remainingAmount > 0 ? (
                              <span className="text-rose-700 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-400 px-1.5 py-0.5 rounded border border-rose-200 dark:border-rose-800/50 text-[10px] font-bold whitespace-nowrap">
                                متبقي: {t.remainingAmount} ج.م
                              </span>
                            ) : (
                              <span className="text-emerald-700 dark:text-emerald-400 font-bold text-[10px]">مسدد بالكامل ✓</span>
                            )}
                            <span className={`text-[9px] px-1.5 py-0.2 rounded border whitespace-nowrap ${payInfo.statusBadgeClass}`}>
                              {payInfo.shortLabel}
                            </span>
                          </div>
                        </td>

                        {/* Points & Stars (Interactive) */}
                        <td className="px-1.5 py-2 text-center align-middle whitespace-nowrap">
                          <div className="inline-flex flex-col items-center gap-0.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-600/40 px-2 py-1 rounded-xl shadow-2xs">
                            <div className="flex items-center gap-0.5">
                              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                              <span className="font-mono font-black text-amber-900 dark:text-amber-300 text-[11px]">
                                {t.totalPoints || t.points || 0}
                              </span>
                            </div>
                            <button
                              onClick={() => handleQuickAward(t, 1, 'مشاركة وتفاعل إيجابي ⭐')}
                              className="px-1.5 py-0 bg-amber-100 hover:bg-amber-500 text-amber-900 hover:text-slate-950 dark:bg-amber-500/20 dark:text-amber-300 rounded text-[9px] font-bold transition-all cursor-pointer"
                              title="إضافة 1 نجمة سريعة (+10)"
                            >
                              +⭐
                            </button>
                          </div>
                        </td>

                        {/* Status — Always Visible */}
                        <td className="px-1.5 py-2 text-center align-middle whitespace-nowrap">
                          <span
                            className={`text-[10px] font-black px-2 py-1 rounded-full border shadow-2xs inline-block ${
                              t.status === 'active'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40'
                                : t.status === 'completed'
                                ? 'bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/40'
                                : 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/40'
                            }`}
                          >
                            {t.status === 'active' ? 'نشط' : t.status === 'completed' ? 'مكتمل' : 'متوقف'}
                          </span>
                        </td>

                        {/* Actions — Compact 4×2 Grid */}
                        <td className="px-2 py-2 text-center align-middle border-r border-slate-200/80 dark:border-slate-700/60 w-[132px]">
                          <div className="grid grid-cols-4 gap-1">
                            {/* AI Homework Scanner Button */}
                            <button
                              onClick={() => {
                                setScannerTraineeId(t.id);
                                setIsAiScannerModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg transition-all flex items-center justify-center cursor-pointer active:scale-95 border
                                bg-white/80 hover:bg-sky-50 text-sky-700 border-sky-300/80 shadow-[0_2px_8px_rgba(14,165,233,0.18),inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-md
                                dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:hover:text-sky-400 dark:border-slate-700 dark:shadow-none"
                              title="تصحيح واجب/اختبار الطالب بالكاميرا والذكاء الاصطناعي"
                            >
                              <Camera className="w-3.5 h-3.5" />
                            </button>

                            {/* Star Reward Button */}
                            <button
                              onClick={() => handleOpenStarModal(t)}
                              className="p-1.5 rounded-lg transition-all flex items-center justify-center cursor-pointer active:scale-95 border
                                bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 hover:from-amber-200 hover:to-amber-300 text-stone-950 border-amber-200 shadow-[0_2px_8px_rgba(245,158,11,0.35),inset_0_1px_1px_rgba(255,255,255,0.8)]
                                dark:bg-amber-500/20 dark:hover:bg-amber-500/30 dark:text-amber-300 dark:border-amber-500/40 dark:shadow-none"
                              title="منح نجوم وتكريم المتدرب"
                            >
                              <Star className="w-3.5 h-3.5 fill-current" />
                            </button>

                            {/* Payment Button */}
                            <button
                              onClick={() => handleOpenPaymentModal(t)}
                              className="p-1.5 rounded-lg transition-all flex items-center justify-center cursor-pointer active:scale-95 border
                                bg-white/80 hover:bg-emerald-50 text-emerald-700 border-emerald-300/80 shadow-[0_2px_8px_rgba(16,185,129,0.18),inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-md
                                dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:hover:text-emerald-400 dark:border-slate-700 dark:shadow-none"
                              title="تسجيل دفعة وسند قبض"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                            </button>

                            {/* Digital ID Card */}
                            <button
                              onClick={() => setSelectedDigitalCardTrainee(t)}
                              className="p-1.5 rounded-lg transition-all flex items-center justify-center cursor-pointer active:scale-95 border
                                bg-white/80 hover:bg-rose-50 text-rose-700 border-rose-300/80 shadow-[0_2px_8px_rgba(244,63,94,0.18),inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-md
                                dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:hover:text-rose-400 dark:border-slate-700 dark:shadow-none"
                              title="كارت المتدرب الرقمي الرسمي مع اللوجو وتحميل الصورة"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                            </button>

                            {/* WhatsApp / Student Card Broadcast */}
                            <button
                              onClick={() => handleOpenBroadcastModal(t)}
                              className="p-1.5 rounded-lg transition-all flex items-center justify-center cursor-pointer active:scale-95 border
                                bg-white/80 hover:bg-teal-50 text-teal-700 border-teal-300/80 shadow-[0_2px_8px_rgba(20,184,166,0.18),inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-md
                                dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:hover:text-emerald-400 dark:border-slate-700 dark:shadow-none"
                              title="إرسال كارت وبيانات الطالب"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>

                            {/* Profile */}
                            <button
                              onClick={() => handleOpenProfile(t)}
                              className="p-1.5 rounded-lg transition-all flex items-center justify-center cursor-pointer active:scale-95 border
                                bg-white/80 hover:bg-blue-50 text-blue-700 border-blue-300/80 shadow-[0_2px_8px_rgba(59,130,246,0.18),inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-md
                                dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:hover:text-amber-400 dark:border-slate-700 dark:shadow-none"
                              title="الملف الشامل"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {/* Edit */}
                            <button
                              onClick={() => handleOpenEditModal(t)}
                              className="p-1.5 rounded-lg transition-all flex items-center justify-center cursor-pointer active:scale-95 border
                                bg-white/80 hover:bg-amber-50 text-amber-700 border-amber-300/80 shadow-[0_2px_8px_rgba(245,158,11,0.18),inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-md
                                dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:hover:text-rose-400 dark:border-slate-700 dark:shadow-none"
                              title="تعديل"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>

                            {/* USB Flash Drive Export (8th button) */}
                            <button
                              onClick={() => handleOpenFlashDrive(t)}
                              className="p-1.5 rounded-lg transition-all flex items-center justify-center cursor-pointer active:scale-95 border
                                bg-white/80 hover:bg-indigo-50 text-indigo-700 border-indigo-300/80 shadow-[0_2px_8px_rgba(99,102,241,0.18),inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-md
                                dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-indigo-300 dark:hover:text-indigo-200 dark:border-indigo-500/40 dark:shadow-none"
                              title="حفظ بيانات الطالب مباشرة على الفلاشة (USB)"
                            >
                              <HardDrive className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Controls & Record Range Counter */}
      {filteredTrainees.length > 0 && (
        <div className="bg-white/80 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700/70 p-3 sm:p-4 rounded-2xl shadow-sm backdrop-blur-xl flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Left / Info & Page Size */}
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-slate-600 dark:text-slate-400 font-bold">
              عرض{' '}
              <span className="text-amber-600 dark:text-amber-400 font-black">
                {Math.min(filteredTrainees.length, (currentPage - 1) * pageSize + 1)}
              </span>
              {' - '}
              <span className="text-amber-600 dark:text-amber-400 font-black">
                {Math.min(filteredTrainees.length, currentPage * pageSize)}
              </span>
              {' '}من إجمالي{' '}
              <span className="text-slate-900 dark:text-slate-100 font-black">
                {filteredTrainees.length}
              </span>
              {' '}متدرب
            </span>

            <div className="flex items-center gap-1.5 border-r border-slate-200 dark:border-slate-700 pr-3 mr-1">
              <span className="text-slate-500 dark:text-slate-400 text-[11px]">في الصفحة:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value={15}>15</option>
                <option value={30}>30</option>
                <option value={60}>60</option>
                <option value={100}>100</option>
                <option value={99999}>الكل</option>
              </select>
            </div>
          </div>

          {/* Right / Pagination Navigation Buttons */}
          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-colors"
                title="الصفحة الأولى"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1 font-bold transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
                <span className="hidden sm:inline">السابق</span>
              </button>

              <div className="flex items-center gap-1 px-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                  .map((p, idx, arr) => {
                    const prevP = arr[idx - 1];
                    const showEllipsis = prevP && p - prevP > 1;
                    return (
                      <React.Fragment key={p}>
                        {showEllipsis && <span className="px-1 text-slate-400">...</span>}
                        <button
                          onClick={() => setCurrentPage(p)}
                          className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
                            currentPage === p
                              ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {p}
                        </button>
                      </React.Fragment>
                    );
                  })}
              </div>

              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1 font-bold transition-colors"
              >
                <span className="hidden sm:inline">التالي</span>
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-colors"
                title="الصفحة الأخيرة"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ----------------- MODAL: Add Trainee ----------------- */}
      {isAddModalOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100050] flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl max-w-4xl w-full my-auto max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100 modal-dialog-box animate-in fade-in zoom-in-95">
            <div className="shrink-0 px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/90">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 dark:bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0">
                  <UserPlus className="w-4 h-4 text-amber-500" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">تسجيل متدرب جديد في النظام</h3>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">الهوية والصورة • ولي الأمر والدخول • الاشتراك والمالية</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAddTrainee} className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-4 sm:p-5 space-y-4 text-xs">
              {/* SECTION 1: Identity & Photo */}
              <div className="flex items-center gap-2 text-[11px] font-black text-amber-700 dark:text-amber-300 border-b border-amber-200/70 dark:border-amber-800/50 pb-1.5">
                <span className="w-5 h-5 rounded-full bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center text-[10px]">1</span>
                <span>الهوية والصورة الشخصية</span>
              </div>
              {/* Photo Upload Section */}
              <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-950/40 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <input
                  type="file"
                  ref={photoInputRef}
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                <div
                  onClick={() => photoInputRef.current?.click()}
                  className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-amber-500 flex flex-col items-center justify-center cursor-pointer overflow-hidden transition-all group shrink-0 relative shadow-inner"
                >
                  {formData.photoUrl ? (
                    <img src={formData.photoUrl} alt="صورة الطالب" className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-center p-1">
                      <Camera className="w-5 h-5 text-slate-400 group-hover:text-amber-500 dark:group-hover:text-amber-400 mx-auto" />
                      <span className="text-[8px] text-slate-500 dark:text-slate-400 block mt-0.5 font-bold">أضف صورة</span>
                    </div>
                  )}
                </div>
                <div className="flex-1 text-right space-y-1">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">صورة المتدرب الشخصية</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">تظهر الصورة في ملف المتدرب، بطاقة الدخول، وشاشات التحكم والشهادات المعتمدة</p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoStudioTargetMode('add');
                        setIsPhotoStudioOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-800 dark:text-amber-300 font-bold text-[10px] flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>فتح استوديو قص وتلبيس الصورة ✨</span>
                    </button>
                    {formData.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, photoUrl: '' })}
                        className="text-[10px] text-rose-500 dark:text-rose-400 hover:underline font-bold cursor-pointer"
                      >
                        إزالة الصورة
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Row 1: Code + Full Name + Gender */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-slate-700 dark:text-slate-300 font-bold text-xs">كود المتدرب (حسب الصف)</label>
                    <button
                      type="button"
                      onClick={() => fetchCodeForCourse(formData.courseId)}
                      disabled={isGeneratingCode}
                      className="text-[10px] text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 font-bold"
                      title="إعادة توليد كود جديد للمرحلة الحالية"
                    >
                      <Sparkles className={`w-3 h-3 ${isGeneratingCode ? 'animate-spin' : ''}`} />
                      تحديث الكود
                    </button>
                  </div>
                  <input
                    type="text"
                    value={formData.code ?? ''}
                    placeholder="اختر الصف لتحديد الكود..."
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-amber-300 dark:border-amber-500/40 rounded-xl px-3 py-2 text-amber-800 dark:text-amber-300 font-mono font-bold focus:outline-none focus:border-amber-500 text-sm shadow-xs placeholder-slate-400 dark:placeholder-slate-500"
                  />
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 font-medium">
                    💡 يبدأ الكود بحرف الصف تلقائياً (رابع A، خامس B، سادس C، إعدادي D...)
                  </span>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الاسم رباعي *</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: أحمد محمد علي محمود"
                    value={formData.fullName || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      const parts = val.trim().split(/\s+/);
                      let parentName = formData.parentName;
                      if (parts.length >= 2) {
                        const suggested = parts.slice(1).join(' ');
                        if (!parentName || parentName === (formData as any)._lastAutoParent) {
                          parentName = suggested;
                          (formData as any)._lastAutoParent = suggested;
                        }
                      }
                      setFormData({ ...formData, fullName: val, parentName });
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors shadow-xs"
                  />
                </div>
              </div>

              {/* SECTION 2: Guardian & Credentials */}
              <div className="flex items-center gap-2 text-[11px] font-black text-indigo-700 dark:text-indigo-300 border-b border-indigo-200/70 dark:border-indigo-800/50 pb-1.5 pt-1">
                <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center text-[10px]">2</span>
                <span>ولي الأمر وبيانات الدخول</span>
              </div>
              {/* Row 2: Phone + Parent Phone + Parent Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 [&>div]:min-w-0">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">رقم الهاتف *</label>
                  <input
                    type="text"
                    required
                    placeholder="010XXXXXXXX"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors shadow-xs placeholder-slate-400 dark:placeholder-slate-500 text-right"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">هاتف ولي الأمر</label>
                  <input
                    type="text"
                    placeholder="01XXXXXXXXX"
                    value={formData.parentPhone || ''}
                    onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors shadow-xs placeholder-slate-400 dark:placeholder-slate-500 text-right"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">اسم ولي الأمر (تلقائي/تعديل)</label>
                  <input
                    type="text"
                    value={formData.parentName || ''}
                    onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors shadow-xs placeholder-slate-400 dark:placeholder-slate-500"
                    placeholder="اسم ولي الأمر"
                  />
                </div>
              </div>

              {/* Password Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">كلمة مرور الطالب (اختياري)</label>
                  <input
                    type="text"
                    placeholder="تعيين كلمة مرور مبدئية (وإلا يدخل بالهاتف المسجل)"
                    value={formData.portalPassword || ''}
                    onChange={(e) => setFormData({ ...formData, portalPassword: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors shadow-xs placeholder-slate-400 dark:placeholder-slate-500"
                  />
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">إن تركته فارغاً يدخل الطالب أول مرة بالكود + الهاتف ثم يعيّن كلمته بنفسه</p>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">كلمة مرور ولي الأمر (اختياري)</label>
                  <input
                    type="text"
                    placeholder="تعيين كلمة مرور مبدئية لولي الأمر"
                    value={formData.parentPortalPassword || ''}
                    onChange={(e) => setFormData({ ...formData, parentPortalPassword: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors shadow-xs placeholder-slate-400 dark:placeholder-slate-500"
                  />
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">إن تركته فارغاً يدخل ولي الأمر أول مرة بالتحقق الثنائي (الهاتف + الكود)</p>
                </div>
              </div>

              {/* Sibling Detection Banner */}
              {detectedSiblings.length > 0 && (
                <div className="bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-500/50 p-3 rounded-xl flex items-center justify-between gap-3 animate-fadeIn shadow-xs">
                  <div>
                    <p className="text-xs font-bold text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                      تم اكتشاف إخوة مسجلين بالمركز تلقائياً ({detectedSiblings.length}):
                    </p>
                    <p className="text-[11px] text-purple-700 dark:text-purple-200 mt-0.5">
                      {detectedSiblings.map((s) => `${s.fullName} (${s.code})`).join(' ، ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const sibs = detectedSiblings;
                      const isBadr = formData.branchId === 'branch-2' || String(formData.branchId || '').toLowerCase().includes('badr');
                      const discVal = isBadr ? Math.round((formData.feeAmount || 0) * 0.1) : 0;
                      setFormData((prev: any) => ({
                        ...prev,
                        discountAmount: discVal,
                        siblingIds: sibs.map((s) => s.id),
                        siblingNames: sibs.map((s) => s.fullName),
                        notes:
                          (prev.notes ? prev.notes + ' | ' : '') +
                          `ربط إخوة مع (${sibs.map((s) => `${s.fullName} - ${s.code}`).join('، ')})` + (isBadr ? ' - تم تطبيق خصم 10% لفرع بدر' : ' - بدون خصم إضافي لفرع النجاح')
                      }));
                      showToast(isBadr ? 'تم ربط الإخوة وتطبيق خصم 10% (فرع بدر) بنجاح!' : 'تم ربط الإخوة بنجاح (بدون خصم تلقائي لفرع النجاح، يرجى التحديد يدوياً إن لزم)', 'success');
                    }}
                    className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-bold text-xs shadow-md transition-all shrink-0 flex items-center gap-1 cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-300" />
                    ربط الأخوة وتطبيق الخصم
                  </button>
                </div>
              )}

              {/* Row 3: National ID + Birthdate + Gender */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الرقم القومي إن وجد</label>
                  <input
                    type="text"
                    value={formData.nationalId || ''}
                    placeholder="14 رقم"
                    onChange={(e) => {
                      const val = e.target.value;
                      let birthDate = formData.birthDate;
                      let gender = formData.gender;
                      const clean = val.replace(/\D/g, '');
                      if (clean.length === 14) {
                        const cCode = clean[0];
                        const yy = clean.substring(1, 3);
                        const mm = clean.substring(3, 5);
                        const dd = clean.substring(5, 7);
                        const century = cCode === '3' ? '20' : '19';
                        const year = century + yy;
                        const parsed = `${year}-${mm}-${dd}`;
                        if (Number(mm) >= 1 && Number(mm) <= 12 && Number(dd) >= 1 && Number(dd) <= 31) {
                          birthDate = parsed;
                        }
                        const gDigit = Number(clean[12]);
                        if (!isNaN(gDigit)) {
                          gender = gDigit % 2 === 0 ? 'female' : 'male';
                        }
                      }
                      setFormData({ ...formData, nationalId: val, birthDate, gender });
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors shadow-xs placeholder-slate-400 dark:placeholder-slate-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">تاريخ الميلاد</label>
                  <input
                    type="date"
                    value={formData.birthDate || ''}
                    onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors shadow-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">النوع</label>
                  <select
                    value={formData.gender || ''}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors shadow-xs"
                  >
                    <option value="male">ذكر</option>
                    <option value="female">أنثى</option>
                  </select>
                </div>
              </div>

              {/* SECTION 3: Subscription, Group & Finance */}
              <div className="flex items-center gap-2 text-[11px] font-black text-emerald-700 dark:text-emerald-300 border-b border-emerald-200/70 dark:border-emerald-800/50 pb-1.5 pt-1">
                <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center text-[10px]">3</span>
                <span>الاشتراك والمجموعة والمالية</span>
              </div>
              {/* Row 4: Grade + Branch + Course + Group + Trainer (Responsive 1 -> 2 -> 3 cols for crisp 14-inch legibility) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200 dark:border-slate-800 [&>div]:min-w-0">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الصف الدراسي *</label>
                  <select
                    value={formData.grade ?? ''}
                    onChange={(e) => handleGradeChangeInAdd(e.target.value)}
                    className="w-full bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-500/50 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 text-xs font-bold focus:outline-none focus:border-amber-500 shadow-xs"
                  >
                    <option value="">-- اختر الصف --</option>
                    {GRADE_OPTIONS.map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الفرع *</label>
                  <select
                    required
                    value={formData.branchId ?? ''}
                    onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 text-xs shadow-xs"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الدورة التدريبية *</label>
                  <select
                    value={formData.courseId ?? ''}
                    onChange={(e) => {
                      const cid = e.target.value;
                      const selCourse = courses.find((c) => c.id === cid);
                      const derivedGrade = selCourse?.grade || formData.grade;
                      const matchingGroups = (groups || []).filter(g => 
                        g && 
                        (!cid || g.courseId === cid) && 
                        (!formData.branchId || g.branchId === formData.branchId) && 
                        (!derivedGrade || !g.grade || g.grade === derivedGrade)
                      );
                      const defaultGroup = matchingGroups.length > 0 ? matchingGroups[0].id : '';

                      setFormData({
                        ...formData,
                        courseId: cid,
                        groupId: defaultGroup,
                        feeAmount: selCourse ? selCourse.feeAmount : formData.feeAmount,
                        grade: derivedGrade
                      });
                      if (cid || derivedGrade) {
                        fetchCodeForCourse(cid, derivedGrade, defaultGroup, true);
                      }
                    }}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 font-bold text-xs shadow-xs"
                  >
                    <option value="">-- اختر الدورة --</option>
                    {(courses || [])
                      .filter(c => c && (!formData.grade || c.grade === formData.grade || (c.name && formData.grade && (c.name.includes(formData.grade) || formData.grade.includes(c.name)))))
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.feeAmount} ج.م)
                        </option>
                      ))}
                    {(courses || []).filter(c => c && !(!formData.grade || c.grade === formData.grade || (c.name && formData.grade && (c.name.includes(formData.grade) || formData.grade.includes(c.name))))).length > 0 && (
                      <optgroup label="دورات أخرى">
                        {(courses || [])
                          .filter(c => c && !(!formData.grade || c.grade === formData.grade || (c.name && formData.grade && (c.name.includes(formData.grade) || formData.grade.includes(c.name)))))
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.feeAmount} ج.م)
                            </option>
                          ))}
                      </optgroup>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">المجموعة</label>
                  <select
                    value={formData.groupId ?? ''}
                    onChange={(e) => {
                      const gid = e.target.value;
                      const selGroup = (groups || []).find(g => g?.id === gid);
                      if (selGroup) {
                        const selCourse = (courses || []).find(c => c?.id === selGroup.courseId);
                        const grpGrade = selGroup.grade || selCourse?.grade || formData.grade;
                        setFormData({
                          ...formData,
                          groupId: gid,
                          courseId: selGroup.courseId || formData.courseId,
                          branchId: selGroup.branchId || formData.branchId,
                          grade: grpGrade,
                          trainerId: selGroup.trainerId || formData.trainerId,
                          feeAmount: selGroup.feeAmount !== undefined && selGroup.feeAmount !== null ? selGroup.feeAmount : (selCourse ? selCourse.feeAmount : formData.feeAmount)
                        });
                        fetchCodeForCourse(selGroup.courseId || formData.courseId, grpGrade, gid, true);
                      } else {
                        setFormData({ ...formData, groupId: gid });
                      }
                    }}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 text-xs shadow-xs"
                  >
                    <option value="">-- اختر مجموعة --</option>
                    {(groups || [])
                      .filter((g) => g && (!formData.courseId || g.courseId === formData.courseId) && (!formData.branchId || g.branchId === formData.branchId) && (!formData.grade || !g.grade || g.grade === formData.grade))
                      .map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    {(groups || []).filter((g) => g && !((!formData.courseId || g.courseId === formData.courseId) && (!formData.branchId || g.branchId === formData.branchId) && (!formData.grade || !g.grade || g.grade === formData.grade))).length > 0 && (
                      <optgroup label="مجموعات أخرى">
                        {(groups || [])
                          .filter((g) => g && !((!formData.courseId || g.courseId === formData.courseId) && (!formData.branchId || g.branchId === formData.branchId) && (!formData.grade || !g.grade || g.grade === formData.grade)))
                          .map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name}
                            </option>
                          ))}
                      </optgroup>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">المدرب</label>
                  <select
                    value={formData.trainerId ?? ''}
                    onChange={(e) => setFormData({ ...formData, trainerId: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 text-xs shadow-xs"
                  >
                    <option value="">-- اختر مدرب --</option>
                    {trainers.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 4.5: Unified Start Date + Auto Registration Date + Live Lecture Proration */}
              {(() => {
                const todayIso = new Date().toISOString().split('T')[0];
                const todayMonthKey = todayIso.slice(0, 7);
                const currentDateVal = formData.subscriptionStartDate || formData.registrationDate || todayIso;
                const selectedMonthKey =
                  parseYearMonthKey(currentDateVal) ||
                  parseYearMonthKey(formData.startBillingMonth) ||
                  todayMonthKey;
                const isStartingToday = currentDateVal === todayIso;

                const matchedGrp = groups.find((g) => g.id === formData.groupId);
                const grpSessions = Array.isArray(matchedGrp?.days) && matchedGrp.days.length > 0 ? matchedGrp.days.length : 1;
                const previewNet = formData.isExempt
                  ? 0
                  : Math.max(0, (Number(formData.feeAmount) || Number(matchedGrp?.feeAmount) || 0) - (Number(formData.discountAmount) || 0));
                const proration = calculateProratedFirstMonthFee({
                  startDate: currentDateVal,
                  monthlyNet: previewNet,
                  sessionsPerWeek: grpSessions
                });

                return (
                  <div className="bg-gradient-to-r from-blue-50/80 via-indigo-50/60 to-purple-50/80 dark:from-slate-800/80 dark:via-indigo-950/30 dark:to-slate-800/80 p-3.5 rounded-2xl border-2 border-indigo-200 dark:border-indigo-500/40 space-y-2.5 shadow-xs">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold shadow-xs">
                          <Calendar className="w-4 h-4" />
                        </div>
                        <div>
                          <label className="block text-indigo-950 dark:text-indigo-200 font-black text-xs">
                            📅 تاريخ بداية الاشتراك والاحتساب *
                          </label>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            اختر تاريخ البداية الموحد فقط — يُسجَّل تاريخ اليوم أوتوماتيكياً وتُحسب المحاضرات تلقائياً
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setFormData({
                            ...formData,
                            subscriptionStartDate: todayIso,
                            registrationDate: formData.registrationDate || todayIso,
                            startBillingMonth: formatYearMonthName(todayMonthKey)
                          });
                        }}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-black border transition-all cursor-pointer ${
                          isStartingToday
                            ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                            : 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-600/40 hover:bg-emerald-50'
                        }`}
                      >
                        يبدأ من اليوم ({formatYearMonthName(todayMonthKey)}) ✓
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1 text-[11px]">
                          تاريخ بداية الاشتراك / الاستحقاق (باليوم والشهر) *
                        </label>
                        <input
                          type="date"
                          value={currentDateVal}
                          onChange={(e) => {
                            const val = e.target.value;
                            const mKey = parseYearMonthKey(val);
                            const monthName = formatYearMonthName(mKey);
                            setFormData({
                              ...formData,
                              subscriptionStartDate: val,
                              registrationDate: formData.registrationDate || todayIso,
                              startBillingMonth: monthName || formData.startBillingMonth
                            });
                          }}
                          className="w-full bg-white dark:bg-slate-800 border-2 border-indigo-300 dark:border-indigo-500/50 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono font-bold text-xs focus:outline-none focus:border-indigo-500 shadow-xs"
                        />
                      </div>

                      <div className="flex flex-col justify-center bg-white/85 dark:bg-slate-900/70 border border-indigo-200 dark:border-indigo-700/40 rounded-xl px-3 py-2 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-500 dark:text-slate-400 font-bold">تاريخ التسجيل بالنظام:</span>
                          <span className="font-mono font-black text-slate-800 dark:text-slate-200">
                            {formData.registrationDate || todayIso} (تلقائي)
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-500 dark:text-slate-400 font-bold">أول شهر حساب:</span>
                          <span className="font-black text-indigo-700 dark:text-indigo-300">
                            {formatYearMonthName(selectedMonthKey)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className={`p-2.5 rounded-xl border text-[11px] flex items-center justify-between gap-2 flex-wrap ${
                      proration.isProrated
                        ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/60 text-amber-900 dark:text-amber-200'
                        : 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-100 dark:border-indigo-900/50 text-indigo-900 dark:text-indigo-300'
                    }`}>
                      <div className="flex items-center gap-1.5 font-bold">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        {proration.isProrated ? (
                          <span>
                            انضمام خلال الشهر: يُحسب أول شهر نسبياً = <strong>{proration.chargedAmount} ج.م</strong> ({proration.attendedLectures} من {proration.totalLectures} محاضرات × {proration.lecturePrice} ج.م) بدلاً من {proration.fullMonthlyNet} ج.م.
                          </span>
                        ) : (
                          <span>
                            سيبدأ حساب المصروفات من <strong>{formatYearMonthName(selectedMonthKey)}</strong> ({proration.labelAr}) — مع إعفاء أي شهور قبل البداية.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Row 5: Financials (Fee, Discount, Initial Payment) */}
              <div className="bg-amber-50 dark:bg-amber-500/10 p-3 rounded-xl border border-amber-200 dark:border-amber-500/30 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-amber-900 dark:text-amber-300 font-bold mb-1">رسوم الدورة {courses.find(c => c.id === formData.courseId)?.billingType === 'monthly' && <span className="text-xs bg-amber-500 text-slate-950 px-1 rounded ml-1">شهرياً</span>}</label>
                    <input
                      type="number"
                      value={formData.feeAmount ?? ""}
                      onChange={(e) => setFormData({ ...formData, feeAmount: Number(e.target.value) })}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono font-bold shadow-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-amber-900 dark:text-amber-300 font-bold mb-1">الخصم الممنوح</label>
                    <input
                      type="number"
                      value={formData.discountAmount ?? ""}
                      onChange={(e) => setFormData({ ...formData, discountAmount: Number(e.target.value) })}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono font-bold shadow-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-emerald-700 dark:text-emerald-400 font-bold mb-1">الدفعة المقدمة الآن</label>
                    <input
                      type="number"
                      value={formData.initialPayment ?? ""}
                      onChange={(e) => setFormData({ ...formData, initialPayment: Number(e.target.value) })}
                      className="w-full bg-white dark:bg-slate-800 border-2 border-emerald-500 rounded-xl px-3 py-2 text-emerald-700 dark:text-emerald-300 font-mono font-bold shadow-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">طريقة دفع المقدم</label>
                    <select
                      value={formData.initialPaymentMethod || ''}
                      onChange={(e) => setFormData({ ...formData, initialPaymentMethod: e.target.value })}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 shadow-xs"
                    >
                      <option value="cash">نقداً (خزينة المركز)</option>
                      <option value="vodafone_cash">فودافون كاش</option>
                      <option value="instapay">انستاباي InstaPay</option>
                      <option value="bank_transfer">تحويل بنكي</option>
                      <option value="visa">فيزا / بطاقة</option>
                    </select>
                  </div>
                </div>

                {/* Exemption Toggle */}
                <div className="pt-2 border-t border-amber-200 dark:border-amber-500/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={formData.isExempt || false}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          const fee = formData.feeAmount || 1500;
                          setFormData({
                            ...formData,
                            isExempt: checked,
                            exemptReason: checked ? (formData.exemptReason || 'management_children') : undefined,
                            discountAmount: checked ? fee : 0,
                            initialPayment: checked ? 0 : formData.initialPayment
                          });
                        }}
                        className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 cursor-pointer"
                      />
                      <span className="font-bold text-xs text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        إعفاء كلي استثنائي من رسوم الدورة (أبناء إداريين / مالك / أصدقاء)
                      </span>
                    </label>
                    {formData.isExempt && (
                      <span className="text-[10px] font-black bg-amber-500 text-slate-950 px-2 py-0.5 rounded-full">
                        إعفاء 100% (المطلوب: 0 ج.م)
                      </span>
                    )}
                  </div>

                  {formData.isExempt && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1 text-xs">سبب الإعفاء الخاص</label>
                        <select
                          value={formData.exemptReason || 'management_children'}
                          onChange={(e) => setFormData({ ...formData, exemptReason: e.target.value })}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-amber-500 shadow-xs"
                        >
                          <option value="management_children">👑 أبناء صاحب المركز / إداري بالمركز</option>
                          <option value="friend_children">🤝 أبناء أصدقاء ومعارف إدارة المركز</option>
                          <option value="scholarship">🎓 منحة استثنائية / إعفاء إنساني</option>
                          <option value="other">✨ سبب إداري آخر</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1 text-xs">ملاحظة سرية للإدارة</label>
                        <input
                          type="text"
                          placeholder="ملاحظات سرية للإدارة والمالية..."
                          value={formData.notes || ''}
                          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-amber-500 shadow-xs"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Row 6: Address & Notes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">العنوان</label>
                  <input
                    type="text"
                    value={formData.address || ''}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 shadow-xs placeholder-slate-400 dark:placeholder-slate-500"
                    placeholder="عنوان السكن"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">ملاحظات إدارية</label>
                  <input
                    type="text"
                    value={formData.notes || ''}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 shadow-xs placeholder-slate-400 dark:placeholder-slate-500"
                    placeholder="أي ملاحظات خاصة بالمتدرب..."
                  />
                </div>
              </div>

              {/* Submit Buttons (Sticky with safe-bottom clearance so floating/window controls never overlap) */}
              <div className="sticky bottom-0 z-20 -mx-4 sm:-mx-5 px-4 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3 shadow-[0_-6px_16px_rgba(15,23,42,0.06)]">
                <button
                  type="button"
                  disabled={isAddingTrainee}
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold transition-colors disabled:opacity-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isAddingTrainee}
                  className={`px-6 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl shadow-lg flex items-center gap-2 transition-all ${isAddingTrainee ? 'opacity-60 cursor-not-allowed' : ''}`}
                >
                  {isAddingTrainee ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                      <span>جاري الحفظ والتسجيل...</span>
                    </>
                  ) : (
                    <span>حفظ المتدرب وإصدار السجل</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ----------------- MODAL: Edit Trainee ----------------- */}
      {isEditModalOpen && activeTrainee && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto" dir="rtl">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-3xl w-full my-auto max-h-[88vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100 modal-dialog-box animate-in fade-in zoom-in-95">
            <div className="shrink-0 p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 dark:bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
                  <Edit className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  تعديل بيانات المتدرب: {activeTrainee.fullName} ({activeTrainee.code})
                </h3>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditTrainee} className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6 space-y-4 text-xs">
              {/* Edit Photo Section */}
              <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-950/40 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <input
                  type="file"
                  ref={editPhotoInputRef}
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                <div
                  onClick={() => editPhotoInputRef.current?.click()}
                  className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-blue-500 flex flex-col items-center justify-center cursor-pointer overflow-hidden transition-all group shrink-0 relative"
                >
                  {formData.photoUrl ? (
                    <img src={formData.photoUrl} alt="صورة الطالب" className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-center p-1">
                      <Camera className="w-5 h-5 text-slate-400 group-hover:text-blue-500 mx-auto" />
                      <span className="text-[8px] text-slate-500 dark:text-slate-400 block mt-0.5">تغيير الصورة</span>
                    </div>
                  )}
                </div>
                <div className="flex-1 text-right space-y-1">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">الصورة الشخصية للمتدرب</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">اضغط على المربع لتحديث أو استبدال صورة الطالب</p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoStudioTargetMode('edit');
                        setIsPhotoStudioOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/20 dark:hover:bg-amber-500/30 border border-amber-300 dark:border-amber-500/50 text-amber-800 dark:text-amber-300 font-bold text-[10px] flex items-center gap-1.5 shadow-xs transition-all"
                    >
                      <Wand2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>فتح استوديو قص وتلبيس الصورة ✨</span>
                    </button>
                    {formData.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, photoUrl: '' })}
                        className="text-[10px] text-rose-600 dark:text-rose-400 hover:underline font-bold"
                      >
                        إزالة الصورة
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-slate-700 dark:text-slate-300 font-semibold">كود المتدرب (مرتبط بالصف)</label>
                    <button
                      type="button"
                      onClick={() => handleGradeChangeInEdit(formData.grade || '')}
                      disabled={isGeneratingCode || !formData.grade}
                      className="text-[10px] text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 flex items-center gap-1 font-bold transition-all disabled:opacity-50"
                      title="إعادة توليد الكود التسلسلي الصحيح بناء على الصف المختار"
                    >
                      <Sparkles className={`w-3 h-3 ${isGeneratingCode ? 'animate-spin text-amber-600 dark:text-amber-300' : ''}`} />
                      تحديث الكود حسب الصف
                    </button>
                  </div>
                  <input
                    type="text"
                    value={formData.code ?? ''}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    className="w-full bg-amber-50/50 dark:bg-slate-800/90 border border-amber-300 dark:border-amber-500/40 rounded-xl px-3 py-2 text-amber-800 dark:text-amber-400 font-mono font-black text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                  {codeRegenNotice && (
                    <p className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-1 font-bold bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 p-1.5 rounded-lg">
                      ✨ {codeRegenNotice}
                    </p>
                  )}
                </div>
                <div className="md:col-span-2">
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الاسم رباعي *</label>
                  <input
                    type="text"
                    required
                    value={formData.fullName ?? ''}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">رقم الهاتف *</label>
                  <input
                    type="text"
                    required
                    value={formData.phone ?? ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">هاتف ولي الأمر</label>
                  <input
                    type="text"
                    value={formData.parentPhone ?? ''}
                    onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">الحالة</label>
                  <select
                    value={formData.status ?? ''}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                  >
                    <option value="active">نشط</option>
                    <option value="completed">أتم الدورة</option>
                    <option value="dropped">منسحب / متوقف</option>
                    <option value="suspended">معلق</option>
                  </select>
                </div>
              </div>

              {/* National ID + Birth Date + Gender in Edit Modal */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-950/30 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الرقم القومي (14 رقم)</label>
                  <input
                    type="text"
                    maxLength={14}
                    value={formData.nationalId || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      let birthDate = formData.birthDate;
                      let gender = formData.gender;
                      const clean = val.replace(/\D/g, '');
                      if (clean.length === 14) {
                        const cCode = clean[0];
                        const yy = clean.substring(1, 3);
                        const mm = clean.substring(3, 5);
                        const dd = clean.substring(5, 7);
                        const century = cCode === '3' ? '20' : '19';
                        const year = century + yy;
                        const parsed = `${year}-${mm}-${dd}`;
                        if (Number(mm) >= 1 && Number(mm) <= 12 && Number(dd) >= 1 && Number(dd) <= 31) {
                          birthDate = parsed;
                        }
                        const gDigit = Number(clean[12]);
                        if (!isNaN(gDigit)) {
                          gender = gDigit % 2 === 0 ? 'female' : 'male';
                        }
                      }
                      setFormData({ ...formData, nationalId: val, birthDate, gender });
                    }}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-amber-500 text-xs"
                    placeholder="أدخل الرقم القومي لاستخراج ميلاده تلقائياً"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">تاريخ الميلاد</label>
                  <input
                    type="date"
                    value={formData.birthDate || ''}
                    onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">النوع</label>
                  <select
                    value={formData.gender || 'male'}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 text-xs"
                  >
                    <option value="male">ذكر</option>
                    <option value="female">أنثى</option>
                  </select>
                </div>
              </div>

              {/* Sibling Detection Alert in Edit Modal */}
              {detectedSiblings.length > 0 && (
                <div className="bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-500/50 p-3 rounded-xl flex items-center justify-between gap-3 animate-fadeIn shadow-xs">
                  <div>
                    <p className="text-xs font-bold text-purple-800 dark:text-purple-300 flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                      تم اكتشاف إخوة مسجلين بالمركز تلقائياً ({detectedSiblings.length}):
                    </p>
                    <p className="text-[11px] text-purple-700 dark:text-purple-200 mt-0.5">
                      {detectedSiblings.map((s) => `${s.fullName} (${s.code})`).join(' ، ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const sibs = detectedSiblings;
                      const discVal = Math.round((formData.feeAmount || 0) * 0.2);
                      setFormData((prev: any) => ({
                        ...prev,
                        discountAmount: discVal,
                        siblingIds: sibs.map((s) => s.id),
                        siblingNames: sibs.map((s) => s.fullName),
                        notes:
                          (prev.notes ? prev.notes + ' | ' : '') +
                          `ربط إخوة مع (${sibs.map((s) => `${s.fullName} - ${s.code}`).join('، ')}) - تم تطبيق خصم الأخوات`
                      }));
                      showToast('تم ربط الأخوات وتطبيق الخصم 20% بنجاح!', 'success');
                    }}
                    className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-bold text-xs shadow-md transition-all shrink-0 flex items-center gap-1"
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-300" />
                    ربط الأخوة وتطبيق الخصم
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-5 gap-3 bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الصف الدراسي</label>
                  <select
                    value={formData.grade ?? ''}
                    onChange={(e) => handleGradeChangeInEdit(e.target.value)}
                    className="w-full bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-500/40 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 text-xs font-bold focus:outline-none"
                  >
                    <option value="">-- اختر الصف --</option>
                    {GRADE_OPTIONS.map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الفرع</label>
                  <select
                    value={formData.branchId ?? ''}
                    onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 text-xs focus:outline-none"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الدورة التدريبية</label>
                  <select
                    value={formData.courseId ?? ''}
                    onChange={(e) => {
                      const cid = e.target.value;
                      const selCourse = courses.find(c => c.id === cid);
                      const derivedGrade = selCourse?.grade || formData.grade;
                      setFormData({
                        ...formData,
                        courseId: cid,
                        grade: derivedGrade,
                        feeAmount: selCourse ? selCourse.feeAmount : formData.feeAmount
                      });
                    }}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 text-xs focus:outline-none"
                  >
                    <option value="">-- اختر دورة --</option>
                    {(courses || [])
                      .filter(c => c && (!formData.grade || c.grade === formData.grade || (c.name && formData.grade && (c.name.includes(formData.grade) || formData.grade.includes(c.name)))))
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.feeAmount} ج.م)
                        </option>
                      ))}
                    {(courses || []).filter(c => c && !(!formData.grade || c.grade === formData.grade || (c.name && formData.grade && (c.name.includes(formData.grade) || formData.grade.includes(c.name))))).length > 0 && (
                      <optgroup label="دورات أخرى">
                        {(courses || [])
                          .filter(c => c && !(!formData.grade || c.grade === formData.grade || (c.name && formData.grade && (c.name.includes(formData.grade) || formData.grade.includes(c.name)))))
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.feeAmount} ج.م)
                            </option>
                          ))}
                      </optgroup>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">المجموعة</label>
                  <select
                    value={formData.groupId ?? ''}
                    onChange={(e) => {
                      const gid = e.target.value;
                      const selGroup = groups.find(g => g.id === gid);
                      const selCourse = courses.find(c => c.id === formData.courseId);
                      let newFee = formData.feeAmount;
                      if (selGroup && selGroup.feeAmount !== undefined && selGroup.feeAmount !== null) {
                        newFee = selGroup.feeAmount;
                      } else if (selCourse) {
                        newFee = selCourse.feeAmount;
                      }
                      setFormData({ ...formData, groupId: gid, feeAmount: newFee });
                    }}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 text-xs focus:outline-none"
                  >
                    <option value="">-- اختر مجموعة --</option>
                    {groups
                      .filter((g) => (!formData.courseId || g.courseId === formData.courseId) && (!formData.branchId || g.branchId === formData.branchId) && (!formData.grade || !g.grade || g.grade === formData.grade))
                      .map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    {groups.filter((g) => !((!formData.courseId || g.courseId === formData.courseId) && (!formData.branchId || g.branchId === formData.branchId) && (!formData.grade || !g.grade || g.grade === formData.grade))).length > 0 && (
                      <optgroup label="مجموعات أخرى">
                        {groups
                          .filter((g) => !((!formData.courseId || g.courseId === formData.courseId) && (!formData.branchId || g.branchId === formData.branchId) && (!formData.grade || !g.grade || g.grade === formData.grade)))
                          .map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name}
                            </option>
                          ))}
                      </optgroup>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">المدرب</label>
                  <select
                    value={formData.trainerId ?? ''}
                    onChange={(e) => setFormData({ ...formData, trainerId: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 text-xs focus:outline-none"
                  >
                    <option value="">-- اختر مدرب --</option>
                    {trainers.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 4.5: Unified Start Date + Stopped Date + Auto Registration Date + Live Proration */}
              {(() => {
                const todayIso = new Date().toISOString().split('T')[0];
                const todayMonthKey = todayIso.slice(0, 7);
                const currentDateVal = formData.subscriptionStartDate || formData.registrationDate || todayIso;
                const selectedMonthKey =
                  parseYearMonthKey(currentDateVal) ||
                  parseYearMonthKey(formData.startBillingMonth) ||
                  todayMonthKey;
                const isStartingToday = currentDateVal === todayIso;

                const matchedGrp = groups.find((g) => g.id === formData.groupId);
                const grpSessions = Array.isArray(matchedGrp?.days) && matchedGrp.days.length > 0 ? matchedGrp.days.length : 1;
                const previewNet = formData.isExempt
                  ? 0
                  : Math.max(0, (Number(formData.feeAmount) || Number(matchedGrp?.feeAmount) || 0) - (Number(formData.discountAmount) || 0));
                const proration = calculateProratedFirstMonthFee({
                  startDate: currentDateVal,
                  monthlyNet: previewNet,
                  sessionsPerWeek: grpSessions
                });
                const stopCutoffKey = formData.stoppedDate
                  ? getTraineeStopCutoffMonthKey({ stoppedDate: formData.stoppedDate })
                  : null;

                return (
                  <div className="bg-gradient-to-r from-blue-50/80 via-indigo-50/60 to-purple-50/80 dark:from-slate-800/80 dark:via-indigo-950/30 dark:to-slate-800/80 p-3.5 rounded-2xl border-2 border-indigo-200 dark:border-indigo-500/40 space-y-2.5 shadow-xs">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold shadow-xs">
                          <Calendar className="w-4 h-4" />
                        </div>
                        <div>
                          <label className="block text-indigo-950 dark:text-indigo-200 font-black text-xs">
                            📅 تواريخ الاشتراك والتوقف والاحتساب المالي *
                          </label>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            تاريخ التسجيل بالنظام: <strong className="font-mono">{formData.registrationDate || todayIso}</strong> · اختر بداية الاشتراك أو تاريخ التوقف (إن وجد)
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setFormData({
                            ...formData,
                            subscriptionStartDate: todayIso,
                            startBillingMonth: formatYearMonthName(todayMonthKey)
                          });
                        }}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-black border transition-all cursor-pointer ${
                          isStartingToday
                            ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                            : 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-600/40 hover:bg-emerald-50'
                        }`}
                      >
                        يبدأ من اليوم ({formatYearMonthName(todayMonthKey)}) ✓
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1 text-[11px]">
                          تاريخ بداية الاشتراك / الاستحقاق (اختيار موحد) *
                        </label>
                        <input
                          type="date"
                          value={currentDateVal}
                          onChange={(e) => {
                            const val = e.target.value;
                            const mKey = parseYearMonthKey(val);
                            const monthName = formatYearMonthName(mKey);
                            setFormData({
                              ...formData,
                              subscriptionStartDate: val,
                              startBillingMonth: monthName || formData.startBillingMonth
                            });
                          }}
                          className="w-full bg-white dark:bg-slate-800 border-2 border-indigo-300 dark:border-indigo-500/50 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono font-bold text-xs focus:outline-none focus:border-indigo-500 shadow-xs"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-rose-700 dark:text-rose-300 font-bold text-[11px]">
                            ⏸️ تاريخ التوقف عن الحضور (توقف من إمتى - اختياري)
                          </label>
                          {formData.stoppedDate && (
                            <button
                              type="button"
                              onClick={() => setFormData({ ...formData, stoppedDate: '', stoppedReason: '' })}
                              className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                            >
                              مسح التوقف
                            </button>
                          )}
                        </div>
                        <input
                          type="date"
                          value={formData.stoppedDate || ''}
                          onChange={(e) => setFormData({ ...formData, stoppedDate: e.target.value })}
                          className="w-full bg-white dark:bg-slate-800 border border-rose-300 dark:border-rose-500/40 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono font-bold text-xs focus:outline-none focus:border-rose-500 shadow-xs"
                        />
                      </div>
                    </div>

                    <div className={`p-2.5 rounded-xl border text-[11px] flex flex-col gap-1 ${
                      stopCutoffKey
                        ? 'bg-rose-50/90 dark:bg-rose-950/30 border-rose-200 dark:border-rose-700/50 text-rose-900 dark:text-rose-200'
                        : proration.isProrated
                        ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/60 text-amber-900 dark:text-amber-200'
                        : 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-100 dark:border-indigo-900/50 text-indigo-900 dark:text-indigo-300'
                    }`}>
                      <div className="flex items-center gap-1.5 font-bold">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        {proration.isProrated ? (
                          <span>
                            بداية في منتصف {formatYearMonthName(selectedMonthKey)}: أول شهر يُحسب = <strong>{proration.chargedAmount} ج.م</strong> ({proration.attendedLectures}/{proration.totalLectures} محاضرات).
                          </span>
                        ) : (
                          <span>
                            أول شهر استحقاق: <strong>{formatYearMonthName(selectedMonthKey)}</strong> ({proration.labelAr}).
                          </span>
                        )}
                      </div>
                      {stopCutoffKey && (
                        <div className="font-bold text-[10px]">
                          ⏸️ تم تحديد توقف من <strong>{formData.stoppedDate}</strong> — آخر شهر مُحتسب للطالب هو <strong>{formatYearMonthName(stopCutoffKey)}</strong> وتتوقف المطالبات بعده تماماً.
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              <div className="bg-amber-50/70 dark:bg-amber-500/10 p-3 rounded-xl border border-amber-200 dark:border-amber-500/30 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-amber-800 dark:text-amber-300 font-bold mb-1">رسوم الدورة {courses.find(c => c.id === formData.courseId)?.billingType === 'monthly' && <span className="text-xs bg-amber-500 text-slate-900 px-1 rounded ml-1">شهرياً</span>}</label>
                    <input
                      type="number"
                      value={formData.feeAmount ?? ""}
                      onChange={(e) => setFormData({ ...formData, feeAmount: Number(e.target.value) })}
                      className="w-full bg-white dark:bg-slate-800 border border-amber-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono font-bold focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-amber-800 dark:text-amber-300 font-bold mb-1">الخصم الممنوح</label>
                    <input
                      type="number"
                      value={formData.discountAmount ?? ""}
                      onChange={(e) => setFormData({ ...formData, discountAmount: Number(e.target.value) })}
                      className="w-full bg-white dark:bg-slate-800 border border-amber-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono font-bold focus:outline-none"
                    />
                  </div>
                </div>

                {/* Exemption Toggle in Edit Modal */}
                <div className="pt-2 border-t border-amber-200 dark:border-amber-500/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={formData.isExempt || false}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          const fee = formData.feeAmount || 1500;
                          setFormData({
                            ...formData,
                            isExempt: checked,
                            exemptReason: checked ? (formData.exemptReason || 'management_children') : undefined,
                            discountAmount: checked ? fee : 0
                          });
                        }}
                        className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 cursor-pointer"
                      />
                      <span className="font-bold text-xs text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        إعفاء كلي استثنائي من رسوم الدورة (أبناء إداريين / مالك / أصدقاء)
                      </span>
                    </label>
                    {formData.isExempt && (
                      <span className="text-[10px] font-black bg-amber-500 text-slate-950 px-2 py-0.5 rounded-full">
                        إعفاء 100% (المطلوب: 0 ج.م)
                      </span>
                    )}
                  </div>

                  {formData.isExempt && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1 text-xs">سبب الإعفاء الخاص</label>
                        <select
                          value={formData.exemptReason || 'management_children'}
                          onChange={(e) => setFormData({ ...formData, exemptReason: e.target.value })}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-amber-500"
                        >
                          <option value="management_children">👑 أبناء صاحب المركز / إداري بالمركز</option>
                          <option value="friend_children">🤝 أبناء أصدقاء ومعارف إدارة المركز</option>
                          <option value="scholarship">🎓 منحة استثنائية / إعفاء إنساني</option>
                          <option value="other">✨ سبب إداري آخر</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1 text-xs">ملاحظة سرية للإدارة</label>
                        <input
                          type="text"
                          placeholder="ملاحظات سرية للإدارة والمالية..."
                          value={formData.notes || ''}
                          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Portal Security & One-Time Recovery OTP Section */}
              <div className="bg-gradient-to-br from-slate-50 to-amber-50/40 dark:from-slate-950/60 dark:to-slate-900/60 p-3.5 rounded-2xl border border-amber-200 dark:border-amber-500/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span className="font-black text-xs text-slate-800 dark:text-slate-100">أمان البوابات وتعيين/استعادة كلمة المرور</span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-bold">
                    <span className={`px-2 py-0.5 rounded-full border ${activeTrainee.hasPassword ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700' : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'}`}>
                      {activeTrainee.hasPassword ? '🔒 بوابة الطالب: محمية بكلمة مرور' : '📱 بوابة الطالب: دخول مبدئي بالهاتف'}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full border ${activeTrainee.hasParentPassword ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-700' : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'}`}>
                      {activeTrainee.hasParentPassword ? '🔒 ولي الأمر: محمية بكلمة مرور' : '📱 ولي الأمر: دخول مبدئي ثنائي'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">تعيين كلمة مرور جديدة للطالب</label>
                    <input
                      type="text"
                      placeholder="اتركه فارغاً للإبقاء على كلمة المرور الحالية..."
                      value={formData.portalPassword || ''}
                      onChange={(e) => setFormData({ ...formData, portalPassword: e.target.value })}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 text-xs font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">تعيين كلمة مرور جديدة لولي الأمر</label>
                    <input
                      type="text"
                      placeholder="اتركه فارغاً للإبقاء على كلمة المرور الحالية..."
                      value={formData.parentPortalPassword || ''}
                      onChange={(e) => setFormData({ ...formData, parentPortalPassword: e.target.value })}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 text-xs font-mono focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isGeneratingPortalOtp !== null}
                    onClick={async () => {
                      if (!activeTrainee?.id) return;
                      setIsGeneratingPortalOtp('student');
                      try {
                        const res = await api.generatePortalResetOtp(activeTrainee.id, 'student');
                        if (res.success) {
                          setPortalOtpResult(res);
                          showToast(res.message, 'success');
                        }
                      } catch (err: any) {
                        showToast(err.message || 'تعذر توليد الرمز المؤقت', 'error');
                      } finally {
                        setIsGeneratingPortalOtp(null);
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-900 dark:text-amber-300 font-black text-[11px] flex items-center gap-1.5 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{isGeneratingPortalOtp === 'student' ? 'جاري التوليد...' : 'توليد رمز مؤقت (OTP) لبوابة الطالب'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isGeneratingPortalOtp !== null}
                    onClick={async () => {
                      if (!activeTrainee?.id) return;
                      setIsGeneratingPortalOtp('parent');
                      try {
                        const res = await api.generatePortalResetOtp(activeTrainee.id, 'parent');
                        if (res.success) {
                          setPortalOtpResult(res);
                          showToast(res.message, 'success');
                        }
                      } catch (err: any) {
                        showToast(err.message || 'تعذر توليد الرمز المؤقت', 'error');
                      } finally {
                        setIsGeneratingPortalOtp(null);
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/50 text-indigo-900 dark:text-indigo-300 font-black text-[11px] flex items-center gap-1.5 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{isGeneratingPortalOtp === 'parent' ? 'جاري التوليد...' : 'توليد رمز مؤقت (OTP) لولي الأمر'}</span>
                  </button>
                </div>

                {portalOtpResult && (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] text-emerald-950 dark:text-emerald-200">
                      <span className="font-bold">رمز الدخول المؤقت ({portalOtpResult.portalType === 'parent' ? 'ولي الأمر' : 'الطالب'}): </span>
                      <span className="font-mono font-black text-sm px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-emerald-300 select-all">
                        {portalOtpResult.otp}
                      </span>
                      <span className="text-[10px] mr-2 text-emerald-700 dark:text-emerald-300">صالح لمدة {portalOtpResult.expiresInMinutes} دقيقة لمرة واحدة</span>
                    </div>
                    <a
                      href={portalOtpResult.whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] flex items-center gap-1 shadow-xs"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>إرسال لولي الأمر عبر واتساب 📲</span>
                    </a>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={isEditingTrainee}
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold transition-colors disabled:opacity-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isEditingTrainee}
                  className={`px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-xl shadow-lg flex items-center gap-2 transition-all ${isEditingTrainee ? 'opacity-60 cursor-not-allowed' : ''}`}
                >
                  {isEditingTrainee ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>جاري حفظ التعديلات...</span>
                    </>
                  ) : (
                    <span>حفظ التعديلات</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ----------------- MODAL: Payment Voucher ----------------- */}
      <PaymentVoucherModal
        isOpen={isPaymentModalOpen}
        trainee={activeTrainee}
        paymentAmount={paymentAmount}
        setPaymentAmount={setPaymentAmount}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        paymentNotes={paymentNotes}
        setPaymentNotes={setPaymentNotes}
        selectedMonthKeys={selectedPaymentMonths}
        setSelectedMonthKeys={setSelectedPaymentMonths}
        isSubmitting={isSubmittingPayment}
        settings={settings}
        onClose={() => setIsPaymentModalOpen(false)}
        onSubmit={handleSavePayment}
      />

      {/* ----------------- MODAL: Trainee Full Profile ----------------- */}
      {isProfileModalOpen && activeTrainee && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-md overflow-y-auto" dir="rtl">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-2xl max-w-4xl w-full my-auto max-h-[90vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100 modal-dialog-box">
            
            {/* Modal Header */}
            <div className="shrink-0 px-5 py-3.5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-white dark:bg-slate-900">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400">
                  <Eye className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    الملف الشامل وبطاقة المتدرب
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60">
                      متدرب نشط
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    بيانات المتدرب الأكاديمية والمالية وبطاقات التقييم والمتابعة
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setUsbExportOpen((prev) => !prev);
                    setUsbExportPassword('');
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/70 dark:text-indigo-200 dark:border-indigo-800 transition-colors cursor-pointer flex items-center gap-1.5"
                  title="تصدير ملف هذا المتدرب فقط بشكل مشفّر (AES-256) ومحمي بكلمة مرور إلى فلاشة USB"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>تصدير مشفّر لـ USB</span>
                </button>
                <button
                  onClick={() => {
                    setUsbExportOpen(false);
                    setIsProfileModalOpen(false);
                  }}
                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="إغلاق"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {usbExportOpen && activeTrainee && (
              <div className="shrink-0 px-5 py-3 bg-indigo-50/90 dark:bg-indigo-950/40 border-b border-indigo-200 dark:border-indigo-800/70 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-indigo-950 dark:text-indigo-100">
                  <p className="font-bold">تصدير ملف الطالب ({activeTrainee.fullName}) فقط — مشفّر AES-256</p>
                  <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                    لا يحتوي الملف على أي بيانات لطلاب آخرين. أدخل كلمة مرور (6 أحرف فأكثر) لحمايته على الفلاشة:
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="password"
                    value={usbExportPassword}
                    onChange={(e) => setUsbExportPassword(e.target.value)}
                    placeholder="كلمة مرور الحماية (6+ أحرف)"
                    className="px-3 py-1.5 rounded-xl border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white w-48"
                  />
                  <button
                    type="button"
                    disabled={usbExportLoading || usbExportPassword.trim().length < 6}
                    onClick={async () => {
                      try {
                        setUsbExportLoading(true);
                        const payload = buildSingleStudentExportPayload(activeTrainee, {
                          courseName: courses.find(c => c.id === activeTrainee.courseId)?.name,
                          groupName: groups.find(g => g.id === activeTrainee.groupId)?.name,
                          branchName: branches.find(b => b.id === activeTrainee.branchId)?.name,
                          payments: Array.isArray(traineeProfileData?.payments) ? traineeProfileData.payments : [],
                          attendance: Array.isArray(traineeProfileData?.attendance) ? traineeProfileData.attendance : [],
                          points: Array.isArray(traineeProfileData?.points) ? traineeProfileData.points : [],
                          certificates: Array.isArray(traineeProfileData?.certificates) ? traineeProfileData.certificates : [],
                          grades: Array.isArray(traineeProfileData?.grades) ? traineeProfileData.grades : [],
                          examResults: Array.isArray(traineeProfileData?.examResults) ? traineeProfileData.examResults : [],
                          homeworkSubmissions: Array.isArray(traineeProfileData?.homeworkSubmissions)
                            ? traineeProfileData.homeworkSubmissions
                            : Array.isArray(traineeProfileData?.homeworks)
                              ? traineeProfileData.homeworks
                              : []
                        });
                        const encrypted = await encryptStudentUsbBundle(payload, usbExportPassword);
                        const saved = await saveEncryptedStudentUsbFile(
                          encrypted,
                          activeTrainee.code || activeTrainee.id,
                          activeTrainee.fullName
                        );
                        showToast(
                          saved.savedViaPicker
                            ? `تم حفظ ملف الطالب المشفّر (${saved.fileName}) مباشرة على الفلاشة/المجلد المختار 🔐`
                            : `تم تنزيل ملف الطالب المشفّر (${saved.fileName}) — انقله إلى فلاشة USB بأمان 🔐`,
                          'success'
                        );
                        setUsbExportPassword('');
                        setUsbExportOpen(false);
                      } catch (err: any) {
                        showToast(err?.message || 'تعذر تصدير ملف الطالب المشفّر', 'error');
                      } finally {
                        setUsbExportLoading(false);
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                  >
                    {usbExportLoading ? 'جارٍ التشفير...' : 'حفظ الملف المشفّر'}
                  </button>
                </div>
              </div>
            )}

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6 space-y-4 text-xs">
              
              {/* Profile Card Header (Hero Identity Card) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-850/90 border border-slate-200/90 dark:border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-2xs">
                <div className="flex items-center gap-4 text-right">
                  {getTraineePhoto(activeTrainee) ? (
                    <img
                      src={getTraineePhoto(activeTrainee)}
                      alt={activeTrainee.fullName}
                      className="w-16 h-16 rounded-2xl object-cover ring-2 ring-amber-500/40 border-2 border-white dark:border-slate-800 shadow-sm shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 text-slate-950 flex items-center justify-center font-black text-2xl shadow-sm ring-2 ring-amber-500/30 border-2 border-white dark:border-slate-800 shrink-0">
                      {activeTrainee.fullName?.charAt(0) || '?'}
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-black text-slate-900 dark:text-white">
                        {activeTrainee.fullName}
                      </h3>
                      <span className="text-xs font-mono font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-lg border border-amber-500/30">
                        {activeTrainee.code}
                      </span>
                      <span className="text-xs font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 px-2.5 py-0.5 rounded-lg border border-indigo-200/80 dark:border-indigo-800/60">
                        {courses.find(c => c.id === activeTrainee.courseId)?.name || 'دورة تدريبية'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300 pt-0.5">
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-mono font-bold text-slate-900 dark:text-slate-100" dir="ltr">{activeTrainee.phone}</span>
                      </div>
                      <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>ولي الأمر: <strong className="text-slate-800 dark:text-slate-200">{activeTrainee.parentName || 'غير مسجل'}</strong></span>
                        {activeTrainee.parentPhone && <span className="font-mono text-slate-500 dark:text-slate-400 mr-1" dir="ltr">({activeTrainee.parentPhone})</span>}
                      </div>
                      <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-slate-700 dark:text-slate-300">{branches.find(b => b.id === activeTrainee.branchId)?.name || 'الفرع الرئيسي'}</span>
                      </div>
                      <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>
                      <div className="flex items-center gap-1.5 text-sky-700 dark:text-sky-300 font-bold">
                        <Calendar className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                        <span>تاريخ الالتحاق والتسجيل: {formatArabicDateWithDay(activeTrainee.registrationDate || activeTrainee.enrollmentDate || activeTrainee.subscriptionStartDate || activeTrainee.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick Action Buttons */}
                <div className="flex items-center gap-2 self-stretch lg:self-center justify-end flex-wrap pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-200/60 dark:border-slate-800">
                  <button
                    onClick={() => setSelectedDigitalCardTrainee(activeTrainee)}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 rounded-xl font-bold text-xs shadow-xs active:scale-95 transition-all cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-slate-950" />
                    <span>كارت المتدرب 💳</span>
                  </button>
                  <button
                    onClick={() => handlePrintBadge(activeTrainee)}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 dark:text-slate-200 dark:border-slate-700 rounded-xl font-bold text-xs shadow-2xs active:scale-95 transition-all cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <span>طباعة</span>
                  </button>
                  <button
                    onClick={() => setIsFlashDriveModalOpen(true)}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-xs shadow-2xs active:scale-95 transition-all cursor-pointer"
                    title="حفظ ملفات الطالب مبوّبة على الفلاشة"
                  >
                    <HardDrive className="w-4 h-4" />
                    <span>فلاشة</span>
                  </button>
                  <button
                    onClick={() => handleOpenWhatsApp(activeTrainee)}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-2xs active:scale-95 transition-all cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              </div>

              {/* Stars & Gamification Reward Center */}
              {(() => {
                const tier = getTraineeStarTier(activeTrainee.totalPoints || activeTrainee.points || 0);
                return (
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/40 flex flex-col md:flex-row items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 dark:text-amber-400 shrink-0">
                        <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 dark:text-white">النجوم والتميز التحفيزي</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${tier.badgeColor}`}>
                            {tier.name}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-400 text-xs mt-0.5">
                          الرصيد: <strong className="font-mono text-amber-700 dark:text-amber-300 font-bold">{activeTrainee.totalPoints || activeTrainee.points || 0} نقطة</strong>
                          <span className="text-slate-300 dark:text-slate-700 mx-2">•</span>
                          يعادل تقريباً <strong className="text-amber-600 dark:text-amber-400 font-bold">{tier.stars} نجوم تميز 🌟</strong>
                        </p>
                      </div>
                    </div>

                    {/* Quick Star Buttons */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        onClick={() => handleQuickAward(activeTrainee, 1, 'مشاركة ممتازة في الحصة ⭐')}
                        className="px-2.5 py-1.5 bg-white hover:bg-amber-50 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-amber-300 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 transition-all shadow-2xs cursor-pointer"
                        title="إضافة 1 نجمة (+10 نقاط)"
                      >
                        +1 ⭐
                      </button>
                      <button
                        onClick={() => handleQuickAward(activeTrainee, 2, 'إتمام الواجب والتطبيق العملي ⭐⭐')}
                        className="px-2.5 py-1.5 bg-white hover:bg-amber-50 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-amber-300 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 transition-all shadow-2xs cursor-pointer"
                        title="إضافة 2 نجوم (+20 نقطة)"
                      >
                        +2 ⭐
                      </button>
                      <button
                        onClick={() => handleQuickAward(activeTrainee, 5, 'تفوق واختبار متميز 🌟')}
                        className="px-2.5 py-1.5 bg-white hover:bg-amber-50 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-amber-300 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 transition-all shadow-2xs cursor-pointer"
                        title="إضافة 5 نجوم (+50 نقطة)"
                      >
                        +5 🌟
                      </button>
                      <button
                        onClick={() => handleOpenStarModal(activeTrainee)}
                        className="flex items-center gap-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs shadow-2xs transition-all cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>منح مخصص...</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Financial Balance Summary (4 Balanced Stat Cards) */}
              {(() => {
                const isSuspendedOrDropped = activeTrainee.status === 'suspended' || activeTrainee.status === 'dropped';
                const isUnassigned = !activeTrainee.groupId || activeTrainee.groupId.trim() === '' || activeTrainee.groupId === 'unassigned';
                const isExempt = Boolean(activeTrainee.isExempt || activeTrainee.exemptReason);

                const baseFee = activeTrainee.feeAmount && activeTrainee.feeAmount > 0 
                  ? activeTrainee.feeAmount 
                  : (courses.find(c => c.id === activeTrainee.courseId)?.feeAmount || 2500);

                const feeAmount = (isSuspendedOrDropped || isUnassigned) ? 0 : baseFee;
                const discountAmount = (isSuspendedOrDropped || isUnassigned) ? 0 : (activeTrainee.discountAmount || (isExempt ? baseFee : 0));
                const paidAmount = activeTrainee.paidAmount || 0;
                const remainingDebt = (isSuspendedOrDropped || isUnassigned || isExempt) ? 0 : Math.max(0, feeAmount - discountAmount - paidAmount);

                return (
                  <div className="space-y-3">
                    {/* Informative Status Banner if Suspended / Dropped / Unassigned */}
                    {activeTrainee.status === 'suspended' && (
                      <div className="p-3 bg-slate-100 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-2xl flex items-center gap-2.5 text-slate-800 dark:text-slate-200 text-xs font-bold shadow-xs">
                        <span className="text-base">⏸️</span>
                        <span>حساب المتدرب: <strong>متوقف مؤقتاً</strong> — تم استبعاد الطالب من الحسابات والمطالبات المالية والمستحقات، ولا يوجد عليه أي مديونية لحين إعادة تنشيطه يدوياً.</span>
                      </div>
                    )}
                    {activeTrainee.status === 'dropped' && (
                      <div className="p-3 bg-stone-100 dark:bg-stone-800/80 border border-stone-300 dark:border-stone-700 rounded-2xl flex items-center gap-2.5 text-stone-800 dark:text-stone-200 text-xs font-bold shadow-xs">
                        <span className="text-base">🚫</span>
                        <span>حساب المتدرب: <strong>منسحب</strong> — الطالب مستبعد من كافة الحسابات والرسوم المستحقة.</span>
                      </div>
                    )}
                    {activeTrainee.status === 'active' && isUnassigned && (
                      <div className="p-3 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700/60 rounded-2xl flex items-center gap-2.5 text-amber-900 dark:text-amber-300 text-xs font-bold shadow-xs">
                        <span className="text-base">⏳</span>
                        <span>حساب المتدرب: <strong>غير مسكن على مجموعة</strong> — الطالب مستبعد من المطالبات المالية لحين تسكينه في مجموعة دراسية وتنشيطه.</span>
                      </div>
                    )}

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-800 shadow-2xs">
                        <span className="text-slate-500 dark:text-slate-400 text-xs font-medium block mb-1">رسوم الدورة المقررة</span>
                        <span className="text-base sm:text-lg font-black font-mono text-slate-900 dark:text-white">
                          {feeAmount} <span className="text-xs font-bold text-slate-500 dark:text-slate-400">ج.م</span>
                        </span>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/40 shadow-2xs">
                        <span className="text-amber-800 dark:text-amber-400 text-xs font-medium block mb-1">الخصم الممنوح</span>
                        <span className="text-base sm:text-lg font-black font-mono text-amber-700 dark:text-amber-300">
                          {discountAmount} <span className="text-xs font-bold text-amber-700/70 dark:text-amber-400/70">ج.م</span>
                        </span>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-800/40 shadow-2xs">
                        <span className="text-emerald-800 dark:text-emerald-400 text-xs font-medium block mb-1">إجمالي المدفوع</span>
                        <span className="text-base sm:text-lg font-black font-mono text-emerald-700 dark:text-emerald-300">
                          {paidAmount} <span className="text-xs font-bold text-emerald-700/70 dark:text-emerald-400/70">ج.م</span>
                        </span>
                      </div>

                      <div className={`p-3.5 rounded-2xl border shadow-2xs ${
                        remainingDebt > 0
                          ? 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200/70 dark:border-rose-800/40'
                          : 'bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-800'
                      }`}>
                        <span className={`text-xs font-medium block mb-1 ${remainingDebt > 0 ? 'text-rose-800 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}>
                          المتبقي المطلوب
                        </span>
                        <span className={`text-base sm:text-lg font-black font-mono ${remainingDebt > 0 ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-600 dark:text-emerald-400'}`}>
                          {remainingDebt} <span className="text-xs font-bold opacity-75">ج.م</span>
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Navigation Tabs for Sub-Records */}
              <div className="border-b border-slate-200 dark:border-slate-800 flex items-center gap-1 overflow-x-auto custom-scrollbar pt-1">
                <button
                  type="button"
                  onClick={() => setProfileTab('finance')}
                  className={`px-3.5 py-2 font-bold text-xs rounded-t-xl transition-all flex items-center gap-1.5 shrink-0 border-b-2 cursor-pointer ${
                    profileTab === 'finance'
                      ? 'border-amber-500 text-amber-700 dark:text-amber-400 bg-amber-500/10'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>سندات القبض ({traineeProfileData?.payments?.length || 0})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setProfileTab('attendance')}
                  className={`px-3.5 py-2 font-bold text-xs rounded-t-xl transition-all flex items-center gap-1.5 shrink-0 border-b-2 cursor-pointer ${
                    profileTab === 'attendance'
                      ? 'border-amber-500 text-amber-700 dark:text-amber-400 bg-amber-500/10'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>الحضور والغياب ({traineeProfileData?.attendance?.length || 0})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setProfileTab('points')}
                  className={`px-3.5 py-2 font-bold text-xs rounded-t-xl transition-all flex items-center gap-1.5 shrink-0 border-b-2 cursor-pointer ${
                    profileTab === 'points'
                      ? 'border-amber-500 text-amber-700 dark:text-amber-400 bg-amber-500/10'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <Star className="w-3.5 h-3.5" />
                  <span>سجل النقاط ({traineeProfileData?.points?.length || 0})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setProfileTab('guidance')}
                  className={`px-3.5 py-2 font-bold text-xs rounded-t-xl transition-all flex items-center gap-1.5 shrink-0 border-b-2 cursor-pointer ${
                    profileTab === 'guidance'
                      ? 'border-amber-500 text-amber-700 dark:text-amber-400 bg-amber-500/10'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>المرشد الطلابي الذكي</span>
                </button>

                <button
                  type="button"
                  onClick={() => setProfileTab('certificates')}
                  className={`px-3.5 py-2 font-bold text-xs rounded-t-xl transition-all flex items-center gap-1.5 shrink-0 border-b-2 cursor-pointer ${
                    profileTab === 'certificates'
                      ? 'border-amber-500 text-amber-700 dark:text-amber-400 bg-amber-500/10'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>الشهادات والأوسمة ({(traineeProfileData?.certificates?.length || 0) + (traineeProfileData?.badges?.length || 0)})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setProfileTab('vault')}
                  className={`px-3.5 py-2 font-bold text-xs rounded-t-xl transition-all flex items-center gap-1.5 shrink-0 border-b-2 cursor-pointer ${
                    profileTab === 'vault'
                      ? 'border-amber-500 text-amber-700 dark:text-amber-400 bg-amber-500/10'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>الخزنة السرية 🔐</span>
                </button>
              </div>

              {/* Tab 1: Financial Receipts */}
              {profileTab === 'finance' && (
                <div className="bg-white dark:bg-slate-850/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-xs">
                      <CreditCard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      سجل سندات القبض والدفعات المسجلة
                    </h4>
                    <span className="text-slate-500 dark:text-slate-400 text-xs">
                      الإجمالي: <strong className="font-mono text-emerald-700 dark:text-emerald-400 font-bold">{activeTrainee.paidAmount || 0} ج.م</strong>
                    </span>
                  </div>

                  {traineeProfileData?.payments?.length === 0 ? (
                    <div className="text-center py-8 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500">
                      لا توجد سندات قبض مسجلة حتى الآن لهذا المتدرب.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar">
                      {traineeProfileData?.payments?.map((p: any) => (
                        <div key={p.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-750 flex items-center justify-between shadow-2xs">
                          <div className="flex items-center gap-3">
                            <span className="font-mono font-bold text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded text-xs">
                              {p.receiptNumber}
                            </span>
                            <span className="text-slate-600 dark:text-slate-400 text-xs">تاريخ: {p.date}</span>
                            <span className="text-slate-500 dark:text-slate-400 text-xs">طريقة: {p.paymentMethod}</span>
                            {p.notes && <span className="text-slate-400 dark:text-slate-500 text-xs italic">({p.notes})</span>}
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">
                              {p.amount} ج.م
                            </div>
                            <button
                              onClick={() => handleDeleteTraineePayment(p.id, p.receiptNumber, Number(p.amount) || 0)}
                              className="p-1.5 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-rose-600 dark:text-rose-400 rounded-lg transition-colors cursor-pointer"
                              title="حذف هذا السند وإلغاء الدفعة وإعادة فتح استحقاق الطالب"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Attendance History */}
              {profileTab === 'attendance' && (() => {
                const attList = traineeProfileData?.attendance || [];
                const totalAtt = attList.length;
                const presentCount = attList.filter((a: any) => a.status === 'present').length;
                const absentCount = attList.filter((a: any) => a.status === 'absent').length;
                const attRate = totalAtt > 0 ? Math.round((presentCount / totalAtt) * 100) : 100;
                const todayStr = new Date().toISOString().split('T')[0];
                const hasAttendedToday = attList.some((a: any) => a.date === todayStr && a.status === 'present');

                return (
                  <div className="bg-white dark:bg-slate-850/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3.5 shadow-2xs">
                    {/* Header and Quick Actions */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-xs">
                          <Clock className="w-4 h-4 text-indigo-500" />
                          سجل وتوثيق الحضور والغياب
                        </h4>
                        <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>الإجمالي: <b className="text-slate-800 dark:text-slate-200">{totalAtt} جلسات</b></span>
                          <span>•</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">حضور: {presentCount} ({attRate}%)</span>
                          <span>•</span>
                          <span className="text-rose-600 dark:text-rose-400 font-bold">غياب: {absentCount}</span>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => handleRecordTraineeAttendance('present', todayStr, 'حضور سريع')}
                          disabled={isRecordingAttendance || hasAttendedToday}
                          className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs ${
                            hasAttendedToday
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 opacity-90'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95'
                          }`}
                          title={hasAttendedToday ? 'تم تسجيل حضور اليوم بالفعل' : 'تسجيل حضور المتدرب لليوم فوراً ومنحه +10 نقاط'}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{hasAttendedToday ? 'حاضر اليوم ✓' : 'تسجيل حضور اليوم (+10 نقاط) ⚡'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRecordTraineeAttendance('absent', todayStr, 'تسجيل غياب يدوي')}
                          disabled={isRecordingAttendance}
                          className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-xl font-bold text-xs flex items-center gap-1 transition-all cursor-pointer"
                          title="تسجيل غياب الطالب لجلسة اليوم"
                        >
                          <span>تسجيل غياب اليوم ✗</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowAddAttendanceForm(!showAddAttendanceForm)}
                          className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-xl font-bold text-xs flex items-center gap-1 transition-all cursor-pointer"
                        >
                          <span>{showAddAttendanceForm ? 'إخفاء النموذج ✕' : '+ جلسة سابقة بتاريخ محدد'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Inline Attendance Record Form */}
                    {showAddAttendanceForm && (
                      <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 space-y-3 animate-in fade-in">
                        <div className="flex items-center justify-between text-xs font-bold text-indigo-900 dark:text-indigo-200">
                          <span>تسجيل حالة حضور أو غياب لجلسة تدريبية:</span>
                          <span className="text-[10px] text-slate-500">منظومة الرصد الفوري</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {/* Date input */}
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-[10px] font-bold text-slate-700 dark:text-slate-300">
                                تاريخ الجلسة:
                              </label>
                              <div className="flex items-center gap-1">
                                <button type="button" onClick={() => setAttendanceFormDate(todayStr)} className="px-1.5 py-0.5 text-[9px] bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 rounded cursor-pointer">اليوم</button>
                                <button type="button" onClick={() => { const d = new Date(); d.setDate(d.getDate() - 1); setAttendanceFormDate(d.toISOString().split('T')[0]); }} className="px-1.5 py-0.5 text-[9px] bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 rounded cursor-pointer">أمس</button>
                                <button type="button" onClick={() => { const d = new Date(); d.setDate(d.getDate() - 7); setAttendanceFormDate(d.toISOString().split('T')[0]); }} className="px-1.5 py-0.5 text-[9px] bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 rounded cursor-pointer">أسبوع سابق</button>
                              </div>
                            </div>
                            <input
                              type="date"
                              value={attendanceFormDate}
                              onChange={(e) => setAttendanceFormDate(e.target.value)}
                              className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-mono focus:outline-none"
                            />
                          </div>

                          {/* Status selector */}
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                              حالة الحضور:
                            </label>
                            <select
                              value={attendanceFormStatus}
                              onChange={(e) => setAttendanceFormStatus(e.target.value as any)}
                              className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                            >
                              <option value="present">حاضر (Present ✓) (+10 نقاط)</option>
                              <option value="absent">غائب (Absent ✗)</option>
                              <option value="late">متأخر (Late ⏱️)</option>
                              <option value="excused">معذور ومستأذن (Excused 📝)</option>
                            </select>
                          </div>

                          {/* Notes input */}
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                              ملاحظات الجلسة:
                            </label>
                            <input
                              type="text"
                              placeholder="مثال: تفاعل عملي في المعمل"
                              value={attendanceFormNotes}
                              onChange={(e) => setAttendanceFormNotes(e.target.value)}
                              className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
                            />
                          </div>
                        </div>

                        {/* Submit Row */}
                        <div className="flex justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setShowAddAttendanceForm(false)}
                            className="px-3 py-1 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                          >
                            إلغاء
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRecordTraineeAttendance(attendanceFormStatus, attendanceFormDate, attendanceFormNotes)}
                            disabled={isRecordingAttendance}
                            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black shadow-xs transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                          >
                            {isRecordingAttendance ? 'جاري الحفظ...' : 'تأكيد وحفظ السجل'}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Attendance List */}
                    {attList.length === 0 ? (
                      <div className="text-center py-8 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 space-y-1">
                        <Clock className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-1" />
                        <p className="text-xs font-bold">لا توجد سجلات حضور مسجلة حتى الآن لهذا المتدرب.</p>
                        <p className="text-[11px] text-slate-400">اضغط على "تسجيل حضور اليوم" أو حدد تاريخ محاضرة لتسجيلها فوراً.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto custom-scrollbar pr-0.5">
                        {attList.map((a: any) => (
                          <div 
                            key={a.id || `${a.date}_${a.traineeId}`} 
                            className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors shadow-2xs"
                          >
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                <span className="font-mono font-bold">{a.date}</span>
                                {a.time && <span className="text-[10px] text-slate-400">({a.time})</span>}
                              </div>
                              {a.notes && (
                                <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">
                                  {a.notes}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <span className={`font-bold px-2 py-0.5 rounded-lg border text-[11px] ${
                                a.status === 'present'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                  : a.status === 'absent'
                                  ? 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                                  : a.status === 'late'
                                  ? 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                                  : 'bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800'
                              }`}>
                                {a.status === 'present' ? 'حاضر ✓ (+10)' : a.status === 'absent' ? 'غائب ✗' : a.status === 'late' ? 'متأخر ⏱️' : 'معذور 📝'}
                              </span>

                              {a.id && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTraineeAttendance(a.id)}
                                  className="p-1 hover:bg-rose-100 dark:hover:bg-rose-950/60 rounded text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                  title="حذف هذا السجل"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Tab 3: Points & Star History */}
              {profileTab === 'points' && (
                <div className="bg-white dark:bg-slate-850/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-xs">
                      <Star className="w-4 h-4 text-amber-500" />
                      سجل نقاط التميز والتحفيز
                    </h4>
                    <button
                      onClick={() => handleOpenStarModal(activeTrainee)}
                      className="text-[11px] px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg font-bold transition-all cursor-pointer"
                    >
                      + منح نجوم جديدة
                    </button>
                  </div>
                  {traineeProfileData?.points?.length === 0 ? (
                    <div className="text-center py-8 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500">
                      لا توجد نقاط مسجلة بعد.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar">
                      {traineeProfileData?.points?.map((pt: any) => (
                        <div key={pt.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex justify-between items-center text-xs">
                          <div>
                            <span className="text-slate-800 dark:text-slate-200 font-medium">{pt.reason}</span>
                            {pt.createdAt && (
                              <span className="text-[10px] text-slate-400 dark:text-slate-500 mr-2">
                                ({new Date(pt.createdAt).toLocaleDateString('ar-EG')})
                              </span>
                            )}
                          </div>
                          <span className="font-mono font-bold text-amber-600 dark:text-amber-400 text-sm">+{pt.points}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 4: Student Guidance & 360 Plan */}
              {profileTab === 'guidance' && (() => {
                const totalAttendance = traineeProfileData?.attendance?.length || 0;
                const presentCount = traineeProfileData?.attendance?.filter((a: any) => a.status === 'present')?.length || 0;
                const attendanceRate = totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : 100;
                const remainingDebt = activeTrainee.remainingAmount || 0;

                let warningStatus: 'green' | 'yellow' | 'red' = 'green';
                let warningLabel = 'وضع تعليمي مستقر ومتميز 🟢';
                let recommendation = 'الطالب يسير بخطى ثابته، نوصي باستمرار تكريمه ومنحه أوسمة تفوق لرفع التنافسية.';

                if (attendanceRate < 60 || remainingDebt > 500) {
                  warningStatus = 'red';
                  warningLabel = 'إنذار مبكر: عرضة للتعثر أو الانقطاع 🔴';
                  recommendation = 'نسبة الحضور انخفضت عن 60% أو توجد مستحقات مالية متأخرة. يُوصى بالتواصل الفوري مع ولي الأمر وترشيح جلسة دعم خاصة.';
                } else if (attendanceRate < 80 || (activeTrainee.totalPoints || 0) < 10) {
                  warningStatus = 'yellow';
                  warningLabel = 'تنبيه: يحتاج متابعة وتفعيل المشاركة 🟡';
                  recommendation = 'نسبة التفاعل أو الحضور متوسطة. يُفضل إسناد مهمة قيادية للطالب في المجموعات ومتابعة أداء الواجبات.';
                }

                return (
                  <div className={`p-4 rounded-2xl border space-y-3 ${
                    warningStatus === 'red' ? 'bg-rose-50/50 border-rose-200/80 dark:bg-rose-950/20 dark:border-rose-900/50' :
                    warningStatus === 'yellow' ? 'bg-amber-50/50 border-amber-200/80 dark:bg-amber-950/20 dark:border-amber-900/50' :
                    'bg-white border-slate-200 dark:bg-slate-850/60 dark:border-slate-800 shadow-2xs'
                  }`}>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-500" />
                        <h4 className="font-bold text-xs text-slate-900 dark:text-white">المرشد الطلابي الذكي ومؤشر الإنذار المبكر (Student 360)</h4>
                      </div>
                      <span className={`px-2.5 py-1 rounded-xl font-bold text-[11px] ${
                        warningStatus === 'red' ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30' :
                        warningStatus === 'yellow' ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30' :
                        'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30'
                      }`}>
                        {warningLabel}
                      </span>
                    </div>

                    <div className="text-slate-700 dark:text-slate-300 text-xs leading-relaxed bg-white dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200/70 dark:border-slate-800 shadow-2xs">
                      <span className="font-bold text-slate-900 dark:text-white block mb-1">💡 التوصيات والخطة العلاجية المقترحة:</span>
                      <p>{recommendation}</p>
                      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>نسبة الحضور: <strong className="font-mono text-slate-800 dark:text-slate-200">{attendanceRate}%</strong></span>
                        <span>رصيد النقاط: <strong className="font-mono text-amber-700 dark:text-amber-400">{activeTrainee.totalPoints || 0} نقطة</strong></span>
                        <span>المتبقي المالي: <strong className="font-mono text-rose-700 dark:text-rose-400">{activeTrainee.remainingAmount || 0} ج.م</strong></span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Tab 5: Confidential Care Vault */}
              {profileTab === 'vault' && (
                <div className="bg-white dark:bg-slate-850/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <Shield className="w-5 h-5 text-amber-500" />
                      <div>
                        <h4 className="font-bold text-xs text-slate-900 dark:text-white">الخزنة السرية للرعاية والتوجيه (Student Care Vault 🔐)</h4>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">تقارير نفسية واجتماعية وتربوية سرية خاصة بالإدارة والمرشد</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => { if (isVaultUnlocked) setIsVaultUnlocked(false); }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                        isVaultUnlocked
                          ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/40'
                          : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {isVaultUnlocked ? '🔐 إغلاق الخزنة' : '🔒 الخزنة مقفلة'}
                    </button>
                  </div>

                  {!isVaultUnlocked ? (
                    <div className="py-8 text-center text-slate-500 dark:text-slate-400 text-xs space-y-3">
                      <p className="font-bold text-slate-700 dark:text-slate-300">هذه المنطقة محمية برمز الأمان الإداري الخاص بالخزنة السرية.</p>
                      <form
                        className="flex items-center justify-center gap-2 max-w-xs mx-auto"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const pin = vaultPinInput
                            .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
                            .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
                            .trim();
                          if (!pin) {
                            showToast('يرجى إدخال رمز الأمان الإداري', 'warning');
                            return;
                          }
                          try {
                            const check = await api.verifyPasscode(pin);
                            if (check?.verified || check?.success) {
                              setIsVaultUnlocked(true);
                              setVaultPinInput('');
                              showToast('تم فتح الخزنة السرية بنجاح', 'success');
                            } else {
                              showToast('رمز الأمان غير صحيح', 'error');
                            }
                          } catch (err: any) {
                            showToast(err?.message || 'رمز الأمان غير صحيح', 'error');
                          }
                        }}
                      >
                        <input
                          type="password"
                          inputMode="numeric"
                          placeholder="أدخل رمز الإدارة السري"
                          value={vaultPinInput}
                          onChange={(e) => setVaultPinInput(e.target.value)}
                          className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-1.5 rounded-xl text-center text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl cursor-pointer"
                        >
                          فتح
                        </button>
                      </form>
                    </div>
                  ) : (
                    <div className="space-y-3 text-xs animate-in fade-in">
                      <div className="bg-white dark:bg-slate-900/70 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-750 space-y-2.5 shadow-2xs">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <label className="font-bold text-slate-800 dark:text-slate-200">إضافة تقرير رعاية جديد:</label>
                          <select
                            value={careCategory}
                            onChange={(e: any) => setCareCategory(e.target.value)}
                            className="bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-2.5 py-1 rounded-lg text-slate-800 dark:text-slate-200 font-bold text-xs"
                          >
                            <option value="psychological">🧠 تقرير نفسي وسلوكي</option>
                            <option value="social">👨‍👩‍👧‍👦 حالة اجتماعية/ولي الأمر</option>
                            <option value="academic_support">📚 خطة دعم تعليمية خاصة</option>
                            <option value="counselor_plan">📝 توجيهات المرشد الطلابي</option>
                          </select>
                        </div>
                        <textarea
                          rows={2}
                          placeholder="اكتب تفاصيل التقرير السري أو ملاحظات المرشد النفسي والتربوي..."
                          value={newCareNote}
                          onChange={(e) => setNewCareNote(e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-400 text-xs"
                        />
                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={isSavingCareNote || !newCareNote.trim()}
                            onClick={async () => {
                              if (!newCareNote.trim() || !activeTrainee?.id) return;
                              const noteObj = {
                                id: 'care-' + Date.now(),
                                category: careCategory,
                                text: newCareNote.trim(),
                                createdAt: new Date().toISOString(),
                                author: 'إدارة المركز / المرشد'
                              };
                              const nextNotes = [noteObj, ...careNotes];
                              setCareNotes(nextNotes);
                              setNewCareNote('');
                              setIsSavingCareNote(true);
                              try {
                                const res = await api.updateTrainee(activeTrainee.id, { careNotes: nextNotes });
                                const savedNotes = Array.isArray(res?.trainee?.careNotes) ? res.trainee.careNotes : nextNotes;
                                setCareNotes(savedNotes);
                                setActiveTrainee((prev) => (prev ? { ...prev, careNotes: savedNotes } : prev));
                                setTraineeProfileData((prev: any) =>
                                  prev?.trainee ? { ...prev, trainee: { ...prev.trainee, careNotes: savedNotes } } : prev
                                );
                                setTrainees((prev) =>
                                  prev.map((t) => (t.id === activeTrainee.id ? { ...t, careNotes: savedNotes } : t))
                                );
                                showToast('تم حفظ التقرير السري بالخزنة وتأمينه نهائياً 🔒', 'success');
                              } catch (err: any) {
                                showToast(err?.message || 'تعذر حفظ التقرير على السيرفر، حاول مرة أخرى', 'error');
                              } finally {
                                setIsSavingCareNote(false);
                              }
                            }}
                            className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold rounded-xl shadow-2xs cursor-pointer"
                          >
                            {isSavingCareNote ? 'جاري الحفظ...' : '+ حفظ التقرير بالخزنة'}
                          </button>
                        </div>
                      </div>

                      {/* Care notes list */}
                      <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
                        {careNotes.length === 0 ? (
                          <p className="text-slate-400 dark:text-slate-500 text-center py-4">لا توجد تقارير سرية مسجلة سابقاً لهذا الطالب.</p>
                        ) : (
                          careNotes.map((cn) => (
                            <div key={cn.id} className="p-3 bg-white dark:bg-slate-900/70 rounded-xl border border-slate-200/80 dark:border-slate-750 flex items-start justify-between gap-2 shadow-2xs">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center flex-wrap gap-2 mb-1">
                                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                                    cn.category === 'exam_analysis'
                                      ? 'bg-indigo-500/15 text-indigo-800 dark:text-indigo-300'
                                      : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                  }`}>
                                    {cn.category === 'exam_analysis' ? '⚡ تحليل آلي للبديهة والأداء' :
                                     cn.category === 'psychological' ? '🧠 نفسي وسلوكي' :
                                     cn.category === 'social' ? '👨‍👩‍👧‍👦 اجتماعي' :
                                     cn.category === 'academic_support' ? '📚 دعم تعليمي' : '📝 مرشد طلابي'}
                                  </span>
                                  <span className="text-[10px] text-slate-400 dark:text-slate-500">
                                    ({new Date(cn.createdAt).toLocaleDateString('ar-EG')})
                                  </span>
                                  {cn.author && (
                                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">• {cn.author}</span>
                                  )}
                                </div>
                                <p className="text-slate-800 dark:text-slate-200 text-xs whitespace-pre-line leading-relaxed">{cn.text}</p>
                              </div>
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!activeTrainee?.id || isSavingCareNote) return;
                                  const nextNotes = careNotes.filter((item) => item.id !== cn.id);
                                  setCareNotes(nextNotes);
                                  setIsSavingCareNote(true);
                                  try {
                                    await api.updateTrainee(activeTrainee.id, { careNotes: nextNotes });
                                    setActiveTrainee((prev) => (prev ? { ...prev, careNotes: nextNotes } : prev));
                                    setTrainees((prev) =>
                                      prev.map((t) => (t.id === activeTrainee.id ? { ...t, careNotes: nextNotes } : t))
                                    );
                                    showToast('تم حذف الملاحظة من الخزنة', 'info');
                                  } catch {
                                    showToast('تعذر حذف الملاحظة', 'error');
                                  } finally {
                                    setIsSavingCareNote(false);
                                  }
                                }}
                                title="حذف من الخزنة"
                                className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
              {/* Tab 6: Certificates & Honors (الشهادات والأوسمة التكريمية) */}
              {profileTab === 'certificates' && (
                <div className="bg-white dark:bg-slate-850/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4 shadow-2xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 text-lg">
                        🎖️
                      </div>
                      <div>
                        <h4 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                          <span>سجل الشهادات المعتمدة وأوسمة التكريم الملكية</span>
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          توثيق الإنجازات والأوسمة الممنوحة للمتدرب مع إمكانية المعاينة والطباعة الفورية
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsAwardModalOpenForTrainee(true)}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:brightness-110 text-slate-950 font-black text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Award className="w-4 h-4 text-slate-950" />
                      <span>+ إصدار وسام تميز / شهادة تقدير 🎖️</span>
                    </button>
                  </div>

                  {/* Issued Certificates Section */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h5 className="font-bold text-xs text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <span>📜 الشهادات المعتمدة الصادرة ({traineeProfileData?.certificates?.length || 0})</span>
                      </h5>
                    </div>

                    {(!traineeProfileData?.certificates || traineeProfileData.certificates.length === 0) ? (
                      <div className="text-center py-6 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                        لا توجد شهادات رسمية صادرة لهذا المتدرب بعد. اضغط على الزر أعلاه لمنح وسام تميز أو شهادة تفوق فوراً.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {traineeProfileData.certificates.map((cert: any) => {
                          const isMedal = cert.type === 'excellence' || String(cert.certificateTitle || '').includes('وسام') || String(cert.grade || '').includes('وسام');
                          return (
                            <div key={cert.id} className="p-3.5 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2 hover:border-amber-400 transition-all">
                              <div className="flex items-start justify-between gap-2">
                                <span className={`text-[10px] font-black px-2 py-0.5 rounded-lg border ${
                                  isMedal
                                    ? 'bg-amber-400 text-slate-950 border-amber-500'
                                    : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/60'
                                }`}>
                                  {isMedal ? '🏅 وسام تميز واستحقاق' : '📜 شهادة تقدير معتمدة'}
                                </span>
                                <span className="text-[10px] font-mono text-slate-500">{cert.serialNumber || cert.certificateNumber}</span>
                              </div>
                              <h5 className="font-black text-xs text-slate-900 dark:text-slate-100">{cert.certificateTitle || cert.grade}</h5>
                              <p className="text-[11px] text-amber-700 dark:text-amber-400 font-bold">{cert.courseName}</p>
                              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-200 dark:border-slate-800">
                                <span>تاريخ: {cert.issueDate}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPrintData({
                                      title: `${cert.certificateTitle || 'شهادة'} - ${activeTrainee.fullName}`,
                                      type: 'certificate',
                                      data: {
                                        certificate: cert,
                                        cert,
                                        trainee: activeTrainee,
                                        traineeName: activeTrainee.fullName,
                                        courseName: cert.courseName,
                                        grade: cert.grade,
                                        serialNumber: cert.serialNumber || cert.certificateNumber,
                                        issueDate: cert.issueDate,
                                        branchName: branches.find(b => b.id === cert.branchId)?.name || 'مركز النجاح للتدريب والاستشارات'
                                      }
                                    });
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                                >
                                  <Printer className="w-3 h-3" />
                                  <span>معاينة وطباعة</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Badges and Honors Section */}
                  <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <h5 className="font-bold text-xs text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <span>🏅 الأوسمة والشارات المكتسبة ({traineeProfileData?.badges?.length || 0})</span>
                    </h5>
                    {(!traineeProfileData?.badges || traineeProfileData.badges.length === 0) ? (
                      <div className="text-center py-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl text-xs text-slate-400">
                        لا توجد شارات أو أوسمة مكتسبة بعد.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {traineeProfileData.badges.map((b: any) => (
                          <div key={b.id} className="p-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center gap-3">
                            <span className="text-2xl shrink-0">{b.icon || '🏅'}</span>
                            <div className="min-w-0">
                              <h6 className="font-black text-xs text-slate-900 dark:text-slate-100 truncate">{b.badgeTitle || b.title}</h6>
                              <p className="text-[10px] text-slate-500 truncate">{b.description}</p>
                              <div className="flex items-center gap-2 text-[9px] text-slate-400 pt-0.5">
                                {b.points && <span className="text-amber-600 dark:text-amber-400 font-bold font-mono">+{b.points} نقطة</span>}
                                {b.date && <span>{b.date}</span>}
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
          </div>
        </div>,
        document.body
      )}

      {/* Trainee Lecture Excellence Certificate Modal */}
      {isAwardModalOpenForTrainee && activeTrainee && (
        <LectureExcellenceCertificateModal
          isOpen={isAwardModalOpenForTrainee}
          onClose={() => setIsAwardModalOpenForTrainee(false)}
          initialData={(() => {
            const grp = groups.find(g => g.id === activeTrainee.groupId);
            const crs = courses.find(c => c.id === (activeTrainee.courseId || grp?.courseId));
            return {
              traineeId: activeTrainee.id,
              traineeName: activeTrainee.fullName,
              traineeCode: activeTrainee.code,
              traineePhoto: activeTrainee.photoUrl,
              traineePhone: activeTrainee.phone,
              courseId: crs?.id || activeTrainee.courseId,
              courseName: crs?.name || (activeTrainee as any).courseName,
              groupId: grp?.id,
              groupName: grp?.name || activeTrainee.groupName,
              whatsappGroupLink: grp?.whatsappGroupLink || (grp as any)?.whatsappLink,
              lectureTitle: 'المحاضرة التفاعلية والتطبيق العملي',
              awardTitle: 'وسام تميز وتفوق واستحقاق عالي',
              points: 30,
              stars: 5
            };
          })()}
          onCertificateIssued={async () => {
            if (activeTrainee) {
              const updatedDetails = await api.getTraineeDetails(activeTrainee.id).catch(() => null);
              if (updatedDetails) setTraineeProfileData(updatedDetails);
            }
          }}
        />
      )}

      {/* ----------------- MODAL: Star & Reward Award Dialog ----------------- */}
      {isStarModalOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto" dir="rtl">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full my-auto max-h-[88vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100 modal-dialog-box animate-in fade-in zoom-in-95">
            <div className="shrink-0 p-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 dark:bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-500">
                  <Star className="w-4 h-4 fill-amber-400" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">منح نجوم التميز والتحفيز 🌟</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {starTargetTrainees && starTargetTrainees.length === 1
                      ? `للمتدرب: ${starTargetTrainees[0]?.fullName || ''}`
                      : `لعدد ${starTargetTrainees?.length || 0} متدرب محددين`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsStarModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStarModal} className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6 space-y-4 text-xs">
              {/* Quick Preset Star Packages */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-2">باقات التكريم السريعة:</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStarCount(1);
                      setStarPoints(10);
                      setStarReason('مشاركة وتفاعل إيجابي في المحاضرة');
                    }}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer shadow-2xs ${
                      starCount === 1 && starPoints === 10
                        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500 text-amber-800 dark:text-amber-300 ring-1 ring-amber-500/50 font-bold'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750'
                    }`}
                  >
                    <div className="text-base mb-0.5">⭐</div>
                    <div className="font-bold text-[11px]">1 نجمة</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">+10 نقاط</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStarCount(2);
                      setStarPoints(20);
                      setStarReason('إتمام الواجب والتطبيق العملي بنجاح');
                    }}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer shadow-2xs ${
                      starCount === 2 && starPoints === 20
                        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500 text-amber-800 dark:text-amber-300 ring-1 ring-amber-500/50 font-bold'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750'
                    }`}
                  >
                    <div className="text-base mb-0.5">⭐⭐</div>
                    <div className="font-bold text-[11px]">2 نجوم</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">+20 نقطة</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStarCount(3);
                      setStarPoints(30);
                      setStarReason('إجابة نموذجية وسرعة بديهة');
                    }}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer shadow-2xs ${
                      starCount === 3 && starPoints === 30
                        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500 text-amber-800 dark:text-amber-300 ring-1 ring-amber-500/50 font-bold'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750'
                    }`}
                  >
                    <div className="text-base mb-0.5">⭐⭐⭐</div>
                    <div className="font-bold text-[11px]">3 نجوم</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">+30 نقطة</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStarCount(5);
                      setStarPoints(50);
                      setStarReason('تفوق كامل في الاختبار والتقييم الدوري');
                    }}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer shadow-2xs ${
                      starCount === 5 && starPoints === 50
                        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500 text-amber-800 dark:text-amber-300 ring-1 ring-amber-500/50 font-bold'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750'
                    }`}
                  >
                    <div className="text-base mb-0.5">🌟</div>
                    <div className="font-bold text-[11px]">5 نجوم</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">+50 نقطة</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStarCount(10);
                      setStarPoints(100);
                      setStarReason('إنجاز أسطوري وجائزة التميز الكبرى');
                    }}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer shadow-2xs ${
                      starCount === 10 && starPoints === 100
                        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500 text-amber-800 dark:text-amber-300 ring-1 ring-amber-500/50 font-bold'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750'
                    }`}
                  >
                    <div className="text-base mb-0.5">🚀</div>
                    <div className="font-bold text-[11px]">10 نجوم</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">+100 نقطة</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStarCount(0);
                      setStarPoints(15);
                      setStarReason('custom');
                    }}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer shadow-2xs ${
                      starReason === 'custom'
                        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500 text-amber-800 dark:text-amber-300 ring-1 ring-amber-500/50 font-bold'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750'
                    }`}
                  >
                    <div className="text-base mb-0.5">⚙️</div>
                    <div className="font-bold text-[11px]">مخصص</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">نقاط حرة</div>
                  </button>
                </div>
              </div>

              {/* Star Counter & Points Modifier */}
              <div className="bg-white dark:bg-slate-800/80 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-700 dark:text-slate-300 font-bold">النقاط الممنوحة:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setStarPoints(prev => Math.max(1, prev - 5))}
                      className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 flex items-center justify-center font-bold text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      value={starPoints}
                      onChange={(e) => setStarPoints(Number(e.target.value))}
                      className="w-20 bg-white dark:bg-slate-900 border border-amber-500/50 rounded-lg py-1 text-center font-mono font-bold text-amber-600 dark:text-amber-400 text-sm focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setStarPoints(prev => prev + 5)}
                      className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 flex items-center justify-center font-bold text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Reason Selector */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">سبب التكريم والنجوم *</label>
                <select
                  value={starReason}
                  onChange={(e) => setStarReason(e.target.value)}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 text-xs mb-2 font-medium"
                >
                  <option value="مشاركة وتفاعل إيجابي في المحاضرة">مشاركة وتفاعل إيجابي في المحاضرة 🌟</option>
                  <option value="إتمام الواجب والتطبيق العملي بنجاح">إتمام الواجب والتطبيق العملي بنجاح 📝</option>
                  <option value="إجابة نموذجية وسرعة بديهة">إجابة نموذجية وسرعة بديهة 💡</option>
                  <option value="تفوق كامل في الاختبار والتقييم الدوري">تفوق كامل في الاختبار والتقييم الدوري 🏆</option>
                  <option value="الالتزام بالحضور والمواظبة على الوقت">الالتزام بالحضور والمواظبة على الوقت ⏰</option>
                  <option value="سلوك راقٍ ومساعدة الزملاء">سلوك راقٍ ومساعدة الزملاء 🤝</option>
                  <option value="custom">سبب مخصص آخر...</option>
                </select>

                {starReason === 'custom' && (
                  <input
                    type="text"
                    required
                    placeholder="اكتب سبب منح النجوم..."
                    value={starCustomReason}
                    onChange={(e) => setStarCustomReason(e.target.value)}
                    className="w-full bg-white dark:bg-slate-800 border border-amber-500 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 text-xs"
                  />
                )}
              </div>

              {/* WhatsApp Notification Option */}
              {starTargetTrainees.length === 1 && (
                <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-3 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <span className="font-bold text-emerald-800 dark:text-emerald-300 block">إرسال تهنئة عبر WhatsApp</span>
                      <span className="text-[10px] text-slate-600 dark:text-slate-400">إرسال رسالة شكر وتقدير فخرية لولي الأمر فور الحفظ</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={starSendWhatsApp}
                    onChange={(e) => setStarSendWhatsApp(e.target.checked)}
                    className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
                  />
                </div>
              )}

              {/* Submit Buttons */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsStarModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingStars}
                  className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold rounded-xl shadow-lg transition-all disabled:opacity-50"
                >
                  <Star className="w-4 h-4 fill-slate-950" />
                  <span>{isSubmittingStars ? 'جاري المنح والتحديث...' : 'تأكيد ومنح النجوم 🌟'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ----------------- MODAL: Excel Import Details ----------------- */}
      {syncBatchResultModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
          <div className="bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-500/50 rounded-3xl shadow-2xl max-w-lg w-full p-6 text-slate-900 dark:text-slate-100 animate-in fade-in zoom-in-95" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <Zap className="w-6 h-6 text-amber-500 dark:text-amber-400" />
                <h3 className="font-black text-base text-purple-900 dark:text-purple-200">نتائج الفحص والمزامنة الشاملة لكشوفات المتدربين</h3>
              </div>
              <button
                onClick={() => setSyncBatchResultModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-500/30 p-3.5 rounded-2xl flex items-center justify-between">
                <span className="font-bold text-slate-700 dark:text-slate-300">إجمالي سجلات المتدربين المفحوصة:</span>
                <span className="font-mono font-black text-amber-600 dark:text-amber-400 text-sm">{syncBatchResultModal.totalTrainees} متدرب</span>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 p-4 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5 font-bold">
                    <Users className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    تحديث وربط الأخوة تلقائياً:
                  </span>
                  <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">{syncBatchResultModal.siblingsLinkedCount} متدرب</span>
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-700/60 pt-2">
                  <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5 font-bold">
                    <Sparkles className="w-4 h-4 text-sky-600 dark:text-cyan-400" />
                    استخراج تاريخ الميلاد من الرقم القومي:
                  </span>
                  <span className="font-mono font-black text-sky-600 dark:text-cyan-300">{syncBatchResultModal.birthDatesExtractedCount} متدرب</span>
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-700/60 pt-2">
                  <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5 font-bold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    تعبئة اسم ولي الأمر المفقود تلقائياً:
                  </span>
                  <span className="font-mono font-black text-amber-600 dark:text-amber-300">{syncBatchResultModal.parentNamesAutoFilledCount} متدرب</span>
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-700/60 pt-2">
                  <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5 font-bold">
                    <ShieldCheck className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                    معالجة الإعفاءات ومنح المنح:
                  </span>
                  <span className="font-mono font-black text-rose-600 dark:text-rose-300">{syncBatchResultModal.exemptionsProcessedCount} متدرب</span>
                </div>
              </div>

              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl text-[11px] text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>تم تحديث القواعد والبيانات بأمان وحفظها في قاعدة البيانات السحابية المركزية للمركز!</span>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setSyncBatchResultModal(null)}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white font-black text-xs rounded-xl shadow-lg cursor-pointer"
              >
                موافق
              </button>
            </div>
          </div>
        </div>
      )}

      <GoogleFormsImportModal 
        isOpen={isFormsImportModalOpen} 
        onClose={() => setIsFormsImportModalOpen(false)}
        onImport={async (importedTrainees) => {
          setIsFormsImportModalOpen(false);
          // Set to the import preview screen
          setImportPreviewStudents(importedTrainees);
          setIsImportModalOpen(true);
        }}
      />

      {/* ----------------- MODAL: Excel Import Details ----------------- */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
          <div className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl transition-all duration-300 w-full p-6 text-slate-900 dark:text-slate-100 animate-in fade-in zoom-in-95 ${importPreviewStudents ? 'max-w-4xl' : 'max-w-xl'}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">استيراد المتدربين من ملف Excel بالذكاء الاصطناعي</h3>
              </div>
              <button
                onClick={() => {
                  setIsImportModalOpen(false);
                  setImportPreviewStudents(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs leading-relaxed">
              {!importPreviewStudents && !isImportPreviewLoading && (
                <>
                  <div className="bg-slate-50 dark:bg-slate-800/80 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-bold">
                      <Sparkles className="w-4 h-4" />
                      <span>تسكين ذكي وتوزيع تلقائي على المجموعات الشغالة بالذكاء الاصطناعي</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-normal">
                      يمكنك رفع ملف Excel يحتوي على ردود <strong>Google Forms</strong> (الاسم، الفصل، الفرع، لغة التعليم). سيقوم الذكاء الاصطناعي تلقائياً بفحص الأسماء وتوزيعهم على المجموعات المتاحة التي بها <strong>أماكن فارغة</strong> بالفرع، ولن يتم إنشاء أي مجموعة جديدة مالم تطلب أنت ذلك يدوياً في تقرير المراجعة!
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleDownloadTemplate('simple')}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-slate-700 hover:bg-amber-100 dark:hover:bg-slate-600 text-amber-800 dark:text-amber-300 font-semibold text-[11px] border border-amber-200 dark:border-slate-600 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>تحميل نموذج مبسط (اسم وسن)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadTemplate('full')}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-slate-700 hover:bg-emerald-100 dark:hover:bg-slate-600 text-emerald-800 dark:text-emerald-300 font-semibold text-[11px] border border-emerald-200 dark:border-slate-600 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>تحميل نموذج شامل (جميع الحقول)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsFormsImportModalOpen(true)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 hover:bg-emerald-100 dark:hover:bg-emerald-800/40 text-emerald-700 dark:text-emerald-400 font-semibold text-[11px] border border-emerald-200 dark:border-emerald-500/30 cursor-pointer"
                      >
                        <span>استيراد المباشر من Google Forms</span>
                      </button>
                    </div>
                  </div>

                  {/* Upload Drop Area */}
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-amber-500 bg-slate-50 dark:bg-slate-800/60 p-7 rounded-2xl text-center cursor-pointer transition-all group"
                  >
                    <FileSpreadsheet className="w-10 h-10 text-slate-400 group-hover:text-amber-500 mx-auto mb-2 transition-colors" />
                    <p className="font-bold text-slate-800 dark:text-slate-200">اضغط هنا لاختيار ملف Excel من جهازك</p>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">يدعم ملفات .xlsx, .xls, .csv</p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx, .xls, .csv"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </div>
                </>
              )}

              {/* Loader during AI mapping */}
              {isImportPreviewLoading && (
                <div className="flex flex-col items-center justify-center py-12 space-y-3 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                  <p className="font-bold text-amber-700 dark:text-amber-300">جاري تحليل البيانات وتسكين المتدربين ذكياً بالذكاء الاصطناعي...</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 text-center px-6">نقوم بفحص الفصول واللغات والفروع لتسكين الطلاب مسبقاً دون تكرار المجموعات.</p>
                </div>
              )}

              {/* AI Interactive Smart Placement Preview List */}
              {importPreviewStudents && (
                <div className="space-y-4">
                  <div className="bg-slate-50 dark:bg-slate-950/60 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                          <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                          <span>تقرير التوزيع والمسامحة اللفظية المقترح بالذكاء الاصطناعي</span>
                        </h4>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">تم تحليل {importPreviewStudents.length} متدرب في الملف.</p>
                      </div>
                      <div className="flex gap-2">
                        <span className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-bold text-[10px]">
                          ✅ مسكن في المجموعات الشغالة: {importPreviewStudents.filter(s => s.suggestedGroupId && !s.suggestedGroupId.startsWith('CREATE_NEW:')).length}
                        </span>
                        <span className="px-2 py-1 rounded bg-amber-500/15 text-amber-700 dark:text-amber-400 font-bold text-[10px]">
                          ⚠️ غير مسكن: {importPreviewStudents.filter(s => !s.suggestedGroupId || s.suggestedGroupId.startsWith('CREATE_NEW:')).length}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1.5 border-t border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={handleCreateNewGroupsForUnassigned}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] transition-all cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>➕ تأسيس مجموعات جديدة تلقائياً لغير المسكنين</span>
                      </button>
                    </div>

                    {/* Scrollable list of students */}
                    <div className="max-h-[300px] overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900/80">
                      {importPreviewStudents.map((student, idx) => {
                        return (
                          <div key={idx} className="p-3 flex flex-col md:flex-row md:items-center justify-between gap-3 text-[11px] hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <div className="space-y-1 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900 dark:text-slate-200 text-xs">{student.fullName}</span>
                                {student.language && (
                                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${student.language.includes('لغات') ? 'bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-400' : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'}`}>
                                    {student.language}
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-x-3 text-slate-500 dark:text-slate-400 text-[10px]">
                                <span>الفصل: <strong className="text-slate-700 dark:text-slate-300">{student.class || 'غير محدد'}</strong></span>
                                <span>الفرع: <strong className="text-slate-700 dark:text-slate-300">{student.branch || 'غير محدد'}</strong></span>
                                {student.phone && <span>الهاتف: {student.phone}</span>}
                              </div>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                                <span>{student.reason}</span>
                              </p>
                            </div>

                            {/* Dropdown for manually assigning or verifying the group */}
                            <div className="md:w-64">
                              <select
                                value={student.suggestedGroupId || ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  const updated = [...importPreviewStudents];
                                  if (val === '') {
                                    updated[idx].suggestedGroupId = null;
                                    updated[idx].suggestedGroupName = null;
                                    updated[idx].status = 'unassigned';
                                    updated[idx].reason = 'تم إلغاء التسكين يدوياً من القائمة';
                                  } else if (val.startsWith('CREATE_NEW:')) {
                                    const className = student.class || 'مجموعة جديدة';
                                    updated[idx].suggestedGroupId = `CREATE_NEW:${className}:${student.branchId || 'branch-1'}`;
                                    updated[idx].suggestedGroupName = `➕ مجموعة ${className} (جديدة)`;
                                    updated[idx].status = 'assigned';
                                    updated[idx].reason = 'طلب تأسيس مجموعة نشطة جديدة له تلقائياً';
                                  } else {
                                    const selectedGrp = importAvailableGroups.find(g => g.id === val);
                                    updated[idx].suggestedGroupId = val;
                                    updated[idx].suggestedGroupName = selectedGrp ? selectedGrp.name : '';
                                    updated[idx].status = 'assigned';
                                    updated[idx].reason = 'تسكين يدوي في مجموعة نشطة حالياً';
                                  }
                                  setImportPreviewStudents(updated);
                                }}
                                className="w-full text-[10px] bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1.5 text-slate-900 dark:text-slate-200 outline-none focus:border-amber-500"
                              >
                                <option value="">⚠️ غير مسكن - بانتظار التسكين</option>
                                <option value={`CREATE_NEW:${student.class || 'مجموعة جديدة'}:${student.branchId || 'branch-1'}`}>
                                  ➕ إنشاء مجموعة جديدة لـ {student.class || 'هذا الفصل'}
                                </option>
                                {importAvailableGroups
                                  .map(g => (
                                    <option key={g.id} value={g.id}>
                                      {g.name} ({g.enrolledCount}/{g.maxCapacity} طالب)
                                    </option>
                                  ))}
                              </select>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setImportPreviewStudents(null)}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold transition-colors cursor-pointer"
                    >
                      إلغاء ومعاودة الرفع
                    </button>
                    <button
                      type="button"
                      disabled={isImportCommiting}
                      onClick={handleConfirmImport}
                      className="flex items-center gap-1.5 px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-950/40 disabled:opacity-50 transition-all text-xs cursor-pointer"
                    >
                      {isImportCommiting ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>جاري الاستيراد والتسكين...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>تأكيد واستيراد الطلاب ({importPreviewStudents.length})</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Import Results Box */}
              {importResults && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2 animate-in fade-in">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold">
                    <CheckCircle className="w-4 h-4" />
                    <span>تم استيراد {importResults.importedCount} متدرب بنجاح وإنشاء أكوادهم وتسكينهم وتوليد حساباتهم تلقائياً.</span>
                  </div>
                  {importResults.errorsCount > 0 && (
                    <div className="space-y-1 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400 font-bold">
                        <XCircle className="w-4 h-4" />
                        <span>تم تخطي {importResults.errorsCount} متدرب مكرر مسبقاً في النظام لضمان النزاهة:</span>
                      </div>
                      <div className="max-h-32 overflow-y-auto space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                        {importResults.errors.map((err, i) => (
                          <div key={i} className="text-amber-700 dark:text-amber-300">
                            - {err.reason}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {!importPreviewStudents && (
                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => setIsImportModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold cursor-pointer transition-colors"
                  >
                    إغلاق
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ----------------- MODAL: WhatsApp Template Sender ----------------- */}
      {/* ----------------- MODAL: Advanced Branded Card & WhatsApp Hub ----------------- */}
      {isWhatsAppModalOpen && activeTrainee && (
        <WhatsAppShareModal
          activeTrainee={activeTrainee}
          onClose={() => setIsWhatsAppModalOpen(false)}
          showToast={showToast}
        />
      )}

      {deleteConfirm?.isOpen && (
        <div className="fixed inset-0 bg-slate-950/75 flex items-center justify-center z-[100] backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 w-full max-w-sm shadow-2xl text-center">
            <Trash2 className="w-12 h-12 text-rose-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">تأكيد الحذف</h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6 text-sm">
              {deleteConfirm.type === 'single' 
                ? `هل أنت متأكد من حذف المتدرب (${deleteConfirm.trainee?.fullName}) وسجلاته بشكل نهائي؟`
                : `هل أنت متأكد من حذف ${selectedTraineeIds.length} متدرب بشكل نهائي؟`}
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors font-bold cursor-pointer"
              >
                إلغاء والتراجع
              </button>
              <button
                onClick={deleteConfirm.type === 'single' ? executeDeleteSingle : executeBulkDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold shadow-lg shadow-rose-900/30 transition-colors cursor-pointer"
              >
                نعم، تأكيد الحذف
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Bulk Assign Group Modal */}
      {isBulkAssignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm" onClick={() => setIsBulkAssignModalOpen(false)}>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-sm shadow-2xl p-6 relative animate-in fade-in zoom-in-95 text-slate-900 dark:text-slate-100" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setIsBulkAssignModalOpen(false)}
              className="absolute top-4 left-4 p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white rounded-full transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-lg font-black text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              تكوين / نقل لمجموعة
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
              اختر المجموعة التي ترغب في نقل أو إضافة المتدربين المحددين ({selectedTraineeIds.length} متدرب) إليها:
            </p>
            <div className="mb-5">
              <select
                value={bulkAssignGroupId}
                onChange={e => setBulkAssignGroupId(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-3 text-sm text-slate-900 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="">اختر المجموعة...</option>
                {buildStructuredGroupOptgroups(groups, courses).map((sec) => (
                  <optgroup key={sec.key} label={`── ${sec.label} ──`}>
                    {sec.groups.map((g) => {
                      const course = courses.find(c => c.id === g.courseId);
                      return (
                        <option key={g.id} value={g.id}>
                          {g.name} ({course?.name || 'بدون دورة'})
                        </option>
                      );
                    })}
                  </optgroup>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setIsBulkAssignModalOpen(false)}
                className="flex-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                إلغاء
              </button>
              <button
                onClick={executeBulkAssignGroup}
                disabled={!bulkAssignGroupId}
                className="flex-[2] px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs shadow-md transition-colors disabled:opacity-50 cursor-pointer"
              >
                تأكيد النقل للمجموعة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Registration Modal */}
      {isShareModalOpen && (
        <ShareRegistrationModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
        />
      )}

      {/* Student Promotion & Upgrade Modal for New Academic Year */}
      {isPromotionModalOpen && (
        <StudentPromotionModal
          isOpen={isPromotionModalOpen}
          onClose={() => setIsPromotionModalOpen(false)}
          branches={branches}
          selectedBranch={selectedBranch}
          onSuccess={() => {
            loadData();
            showToast('🎉 تم تصعيد وترقية الطلاب وتحديث المجموعات للعام الدراسي الجديد بنجاح!', 'success');
          }}
        />
      )}

      {/* Trainee Official Digital ID Card Modal */}
      {!!selectedDigitalCardTrainee && (
        <TraineeDigitalCardModal
          isOpen={!!selectedDigitalCardTrainee}
          onClose={() => setSelectedDigitalCardTrainee(null)}
          trainee={selectedDigitalCardTrainee}
          course={courses.find(c => c.id === selectedDigitalCardTrainee?.courseId)}
          group={groups.find(g => g.id === selectedDigitalCardTrainee?.groupId)}
          branch={branches.find(b => b.id === selectedDigitalCardTrainee?.branchId)}
          onPhotoUpdated={(traineeId, newPhotoUrl) => {
            setTrainees(prev => prev.map(t => t.id === traineeId ? { ...t, photoUrl: newPhotoUrl } : t));
            if (selectedDigitalCardTrainee && selectedDigitalCardTrainee.id === traineeId) {
              setSelectedDigitalCardTrainee(prev => prev ? { ...prev, photoUrl: newPhotoUrl } : null);
            }
          }}
        />
      )}

      {/* AI Homework & Exam Scanner Modal */}
      {isAiScannerModalOpen && (
        <AIHomeworkScannerModal
          isOpen={isAiScannerModalOpen}
          onClose={() => {
            setIsAiScannerModalOpen(false);
            setScannerTraineeId(undefined);
          }}
          defaultTraineeId={scannerTraineeId}
          defaultCourseId={trainees.find(t => t.id === scannerTraineeId)?.courseId}
          trainees={trainees}
          courses={courses}
          onGradeSaved={() => {
            loadData();
          }}
        />
      )}

      {/* Student Photo Crop & AI Dress-Up Studio Modal */}
      {isPhotoStudioOpen && (
        <StudentPhotoCropperModal
          isOpen={isPhotoStudioOpen}
          onClose={() => setIsPhotoStudioOpen(false)}
          initialImage={formData.photoUrl}
          studentName={formData.fullName || 'المتدرب'}
          onSavePhoto={async (finalPhoto) => {
            showToast('جاري معالجة ورفع الصورة إلى Google Drive... ☁️', 'info');
            try {
              const uploadRes = await GoogleDriveService.uploadStudentPhoto(
                finalPhoto,
                formData.fullName || 'المتدرب',
                formData.code || 'م'
              );
              if (uploadRes.success && uploadRes.fileId) {
                setFormData((prev: any) => ({
                  ...prev,
                  photoUrl: uploadRes.photoUrl,
                  photoDriveFileId: uploadRes.fileId
                }));
                showToast('تمت معالجة ورفع الصورة بنجاح إلى Google Drive ✨', 'success');
                return;
              }
            } catch (err: any) {
              console.warn('Google Drive photo upload notice:', err);
            }
            setFormData((prev: any) => ({ ...prev, photoUrl: finalPhoto }));
            showToast('تمت معالجة وحفظ صورة المتدرب بنجاح ✨', 'success');
          }}
        />
      )}

      {/* Student Cards & WhatsApp Broadcast Modal */}
      {isBroadcastModalOpen && (
        <StudentCardsBroadcastModal
          isOpen={isBroadcastModalOpen}
          onClose={() => {
            setIsBroadcastModalOpen(false);
            setBroadcastTargetTrainee(null);
          }}
          trainees={trainees}
          courses={courses}
          groups={groups}
          branches={branches}
          initialSelectedTrainee={broadcastTargetTrainee}
          singleTraineeMode={Boolean(broadcastTargetTrainee)}
          initialGroupId={selectedGroup !== 'all' ? selectedGroup : undefined}
          initialCourseId={selectedCourse !== 'all' ? selectedCourse : undefined}
          initialBranchId={selectedBranch !== 'all' ? selectedBranch : undefined}
          onShowToast={showToast}
          onRefreshData={loadData}
        />
      )}

      {/* Google Sheets Hub Modal */}
      {isGoogleSheetsModalOpen && (
        <GoogleSheetsHubModal
          isOpen={isGoogleSheetsModalOpen}
          onClose={() => setIsGoogleSheetsModalOpen(false)}
          defaultTab="export"
        />
      )}

      {/* Student Code Audit & Bulk Grade Alignment Modal */}
      <TraineeCodeAuditModal
        isOpen={isCodeAuditModalOpen}
        loading={codeAuditLoading}
        applying={codeAuditApplying}
        auditData={codeAuditData}
        onClose={() => setIsCodeAuditModalOpen(false)}
        onApplyFix={handleApplyCodeFix}
      />

      {/* Duplicates & Arabic Normalization Audit Modal */}
      {isDuplicatesModalOpen && (
        <DuplicatesAuditModal
          isOpen={isDuplicatesModalOpen}
          onClose={() => setIsDuplicatesModalOpen(false)}
          trainees={trainees}
          onRefresh={loadData}
        />
      )}

      {/* Student USB Flash Drive Export Modal (Zero Quota) */}
      <StudentFlashDriveModal
        isOpen={isFlashDriveModalOpen}
        onClose={() => setIsFlashDriveModalOpen(false)}
        trainee={activeTrainee}
        profileData={traineeProfileData}
        careNotes={careNotes}
        courseName={courses.find((c: any) => c.id === activeTrainee?.courseId)?.title || courses.find((c: any) => c.id === activeTrainee?.courseId)?.name || ''}
        groupName={groups.find((g: any) => g.id === activeTrainee?.groupId)?.name || ''}
        onShowToast={showToast}
      />

      {/* Smart QR / Barcode Attendance Scanner */}
      <BarcodeAttendanceScannerModal
        isOpen={isBarcodeScannerOpen}
        onClose={() => setIsBarcodeScannerOpen(false)}
        trainees={trainees}
        groupId={selectedGroup !== 'all' ? selectedGroup : undefined}
        branchId={selectedBranch !== 'all' ? selectedBranch : undefined}
        courseId={selectedCourse !== 'all' ? selectedCourse : undefined}
        onCheckedIn={() => {
          loadData();
        }}
        onOpenCard={(scannedTrainee) => {
          setIsBarcodeScannerOpen(false);
          setSelectedDigitalCardTrainee(scannedTrainee);
        }}
      />

    </div>
  );
};
