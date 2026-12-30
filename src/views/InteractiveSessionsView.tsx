import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useCenter } from '../context/CenterContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  enqueueSessionOperation,
  flushSessionOutbox,
  syncGroupBundleFromServer
} from '../services/localCourseVaultService';
import { ArabicDatePickerPopover } from '../components/session/ArabicDatePickerPopover';
import { formatBroadcastScopeLabel, normalizeBroadcastGradeKey } from '../utils/broadcastScope';
import {
  Sparkles,
  CheckCircle2,
  Trophy,
  Globe,
  Zap,
  RefreshCw,
  Search,
  ExternalLink,
  Plus,
  Users,
  Star,
  UserCheck,
  Laptop,
  Check,
  XCircle,
  AlertTriangle,
  Play,
  RotateCcw,
  Volume2,
  Lock,
  Eye,
  Award,
  Tv,
  Radio,
  Send,
  Gamepad2,
  HelpCircle,
  BarChart2,
  BookOpen,
  FileCheck2,
  Calendar,
  CalendarDays,
  Printer,
  Save,
  Clock,
  Clock3,
  CheckCheck,
  History,
  UserPlus,
  LayoutGrid,
  ListFilter,
  CheckCircle,
  X,
  FileSpreadsheet,
  Crown,
  PartyPopper,
  FolderOpen,
  HardDrive,
  RotateCw,
  Edit2,
  Trash2,
  Upload,
  Shuffle,
  ChevronDown,
  ChevronUp,
  FileText,
  MonitorUp,
  Hand,
  MessageSquare,
  ShieldCheck,
  QrCode
} from 'lucide-react';
import { Trainer, Group, Course, Trainee, AttendanceStatus, Exam, ExamResult, ExamQuestion } from '../types';
import { getCurriculumExamQuestions } from '../data/ictCurriculumQuestions';
import { renderHighlightedQuestionText, resolveArabicQuestionExplanation, SmartQuestionTranslationBox } from '../utils/examKeywordHighlighter';
import { extractQuestionSourceMeta } from '../utils/bilingualExamTranslator';
import { formatArabicDate, formatArabicTime } from '../utils/timeFormat';
import { connectLabWebSocket, LabWsConnection } from '../utils/labRealtimeClient';
import {
  TrainerLabInboxDrawer,
  TrainerRaisedHand,
  TrainerLabMessage,
  TrainerStudentScreen
} from '../components/lab/TrainerLabInboxDrawer';
import { LabOnlineDevicesPanel } from '../components/lab/LabOnlineDevicesPanel';
import { LabCacheAndQuotaModal } from '../components/lab/LabCacheAndQuotaModal';
import { SmartWhiteboardModal } from '../components/SmartWhiteboardModal';
import { SmartFortuneWheelModal } from '../components/SmartFortuneWheelModal';
import { CelebrationBalloonsOverlay } from '../components/CelebrationBalloonsOverlay';
import { AllInOneLessonPlanModal } from '../components/trainer/AllInOneLessonPlanModal';
import { LectureRecapManager } from '../components/homeworks/LectureRecapManager';
import { QuickLectureRecapCard } from '../components/session/QuickLectureRecapCard';
import { SessionRevisionPlanBar, CustomRevisionPlanOverride } from '../components/session/SessionRevisionPlanBar';
import { LabPresentationStudio } from '../components/session/LabPresentationStudio';
import { FinalRevisionStudio } from '../components/session/FinalRevisionStudio';
import {
  ALL_REVISION_PACKS,
  detectRevisionPackForContext,
  matchesRevisionPackGrade,
  buildInteractiveExamPayloadForModel
} from '../data/revisionPacksRegistry';
import {
  mergeServerAndLocalExams,
  loadLocalExamQuestions,
  saveLocalExamQuestions,
  saveExamsToLocalVault,
  markExamDeletedLocally,
  getDeterministicRevisionModelId,
  extractModelNumberFromTitle
} from '../utils/localExamsVault';
import { saveDualBackupSnapshot, loadLocalDualBackupResults } from '../utils/autoDualBackupVault';
import {
  generateSealedSeed,
  sealExamAnswerKeys,
  saveOfflineExamBundle,
  precacheAllRevisionExamBundles
} from '../utils/sealedExamVault';
import { buildStructuredGroupOptgroups, isArabicTrackGroup } from '../utils/groupHierarchy';
import { SessionCeremonyModal } from '../components/SessionCeremonyModal';
import { KahootStudio } from '../components/kahoot/KahootStudio';
import { audioService } from '../services/audioService';
import { AcademicCalendarAndExamsWidget } from '../components/dashboard/AcademicCalendarAndExamsWidget';
import { CurriculumPlanModal } from '../components/curriculum/CurriculumPlanModal';
import { GroupManualGradeModal } from '../components/GroupManualGradeModal';
import { AIExamUploadModal } from '../components/AIExamUploadModal';
import { QuestionBankExamModal } from '../components/QuestionBankExamModal';
import { ExamQuestionsEditorModal } from '../components/ExamQuestionsEditorModal';
import { LectureExcellenceCertificateModal, LectureCertificateInitialData } from '../components/LectureExcellenceCertificateModal';
import { PRACTICAL_LABS_BY_GRADE, getPracticalLabsForGrade, resolvePracticalLabGradeKey, PracticalLabStep } from '../data/practicalLabsRegistry';
import { detectCurriculumGradeKey } from '../utils/labCourseLibrary';
import { PublicInteractiveExamView } from './PublicInteractiveExamView';
import { findScheduledGroupForNow } from '../utils/scheduleMatcher';
import { getSavedActiveGroupId, saveActiveGroupId } from '../utils/activeGroupSync';
import { buildExamCertificateText, assignTraineeExamRanks } from '../utils/certificateHelpers';
import {
  buildA4CertificateStandaloneHtml,
  printBatchCertificatesAsA4Pdf,
  CERTIFICATE_LIGHT_THEMES,
  CertificateThemeId
} from '../utils/certificatePrintHelper';
import { getResolvedTraineePhoto, getEffectiveCenterLogo, handleTraineePhotoError } from '../utils/centerLogo';
import {
  pickLaptopDirectory,
  saveLocalSessionData,
  renewLaptopStorage,
  getLaptopStorageStatus,
  LaptopStorageStatus
} from '../services/laptopLocalStorage';
import { EditStudentExamResultModal } from '../components/EditStudentExamResultModal';
import { SelectTopStudentsPrintModal, SelectableTopCandidate } from '../components/SelectTopStudentsPrintModal';
import { PassingRosterAndEvalModal, PassingStudentRow } from '../components/PassingRosterAndEvalModal';
import { printExecutiveExamReport } from '../utils/examReportPrintHelper';
import { BarcodeAttendanceScannerModal } from '../components/BarcodeAttendanceScannerModal';

export interface InteractiveSessionsTrainerScope {
  trainer: Trainer;
  groups: Group[];
  courses: Course[];
  trainees: Trainee[];
  onRefreshData?: () => void;
  onOpenAddStudent?: (defaultGroupId?: string) => void;
}

interface InteractiveSessionsViewProps {
  initialTab?: 'activities' | 'studio' | 'roster' | 'recap' | 'calendar' | 'exams';
  onActiveTabChange?: (tab: 'activities' | 'studio' | 'roster' | 'recap' | 'calendar' | 'exams') => void;
  trainerScope?: InteractiveSessionsTrainerScope;
  openNagahHootSignal?: number;
}

export const InteractiveSessionsView: React.FC<InteractiveSessionsViewProps> = ({
  initialTab = 'roster',
  onActiveTabChange,
  trainerScope,
  openNagahHootSignal
}) => {
  const { 
    activeBranchId, 
    branches, 
    showToast, 
    refreshKey, 
    setPrintData,
    trainers: ctxTrainers,
    groups: ctxGroups,
    courses: ctxCourses,
    trainees: ctxTrainees,
    settings,
    setTrainees: setCtxTrainees,
    refreshCoreData,
    addPointsOptimistic,
    isTrainerLabActive,
    toggleTrainerLabSession
  } = useCenter();
  const { user } = useAuth();
  const [batchCertTheme, setBatchCertTheme] = useState<CertificateThemeId>('royal_gold');
  const [isWhiteboardOpen, setIsWhiteboardOpen] = useState(false);
  const [isFortuneWheelOpen, setIsFortuneWheelOpen] = useState(false);
  const [isAllInOneModalOpen, setIsAllInOneModalOpen] = useState(false);
  const [isCeremonyModalOpen, setIsCeremonyModalOpen] = useState(false);
  const [isQuickRecapOpen, setIsQuickRecapOpen] = useState(false);
  const [showCurriculumPlanModal, setShowCurriculumPlanModal] = useState(false);
  const [isNagahHootModalOpen, setIsNagahHootModalOpen] = useState(false);
  const [nagahHootInitialBook, setNagahHootInitialBook] = useState<{ id: string; fileName: string; fileUrl?: string } | null>(null);

  // Main Active Tab (persisted across portal/view navigation)
  const [activeTab, setActiveTabState] = useState<'activities' | 'studio' | 'roster' | 'recap' | 'calendar' | 'exams' | 'final_revision'>(() => {
    try {
      const saved = sessionStorage.getItem('nagah_trainer_session_tab_v1');
      if (saved === 'activities' || saved === 'studio' || saved === 'roster' || saved === 'recap' || saved === 'calendar' || saved === 'exams' || saved === 'final_revision') {
        return saved;
      }
    } catch {}
    return initialTab;
  });
  const [seedingGrade6Models, setSeedingGrade6Models] = useState(false);
  const prevInitialTabRef = useRef(initialTab);
  useEffect(() => {
    if (prevInitialTabRef.current !== initialTab) {
      prevInitialTabRef.current = initialTab;
      setActiveTabState(initialTab);
      try {
        sessionStorage.setItem('nagah_trainer_session_tab_v1', initialTab);
      } catch {}
    }
  }, [initialTab]);
  const setActiveTab = useCallback((tab: 'activities' | 'studio' | 'roster' | 'recap' | 'calendar' | 'exams' | 'final_revision') => {
    setActiveTabState(tab);
    try {
      sessionStorage.setItem('nagah_trainer_session_tab_v1', tab);
    } catch {}
    if (tab !== 'final_revision') {
      onActiveTabChange?.(tab);
    }
  }, [onActiveTabChange]);

  const isTrainerScoped = Boolean(trainerScope?.trainer);
  const scopedTrainer = trainerScope?.trainer;
  const scopedGroups = trainerScope?.groups;
  const scopedCourses = trainerScope?.courses;
  const scopedTrainees = trainerScope?.trainees;
  const onRefreshTrainerDataRef = useRef(trainerScope?.onRefreshData);
  onRefreshTrainerDataRef.current = trainerScope?.onRefreshData;

  // Center Data - Initialized strictly from trainerScope when in Trainer Portal, else from unified context
  const [trainers, setTrainers] = useState<Trainer[]>(() =>
    scopedTrainer ? [scopedTrainer] : (ctxTrainers || [])
  );
  const [groups, setGroups] = useState<Group[]>(() =>
    trainerScope ? (scopedGroups || []) : (ctxGroups || [])
  );
  const [courses, setCourses] = useState<Course[]>(() =>
    trainerScope ? (scopedCourses || []) : (ctxCourses || [])
  );
  const [trainees, setTrainees] = useState<Trainee[]>(() =>
    trainerScope ? (scopedTrainees || []) : (ctxTrainees || [])
  );
  const [isLoading, setIsLoading] = useState<boolean>(() =>
    trainerScope ? false : (!ctxGroups || ctxGroups.length === 0)
  );

  useEffect(() => {
    if (scopedTrainer) {
      setTrainers([scopedTrainer]);
      setGroups(scopedGroups || []);
      setCourses(scopedCourses || []);
      setTrainees(scopedTrainees || []);
      setIsLoading(false);
    }
  }, [scopedTrainer, scopedGroups, scopedCourses, scopedTrainees]);

  useEffect(() => {
    if (!isTrainerScoped && ctxTrainers && ctxTrainers.length > 0) setTrainers(ctxTrainers);
  }, [isTrainerScoped, ctxTrainers]);

  useEffect(() => {
    if (!isTrainerScoped && ctxGroups && ctxGroups.length > 0) {
      setGroups(ctxGroups);
      setIsLoading(false);
    }
  }, [isTrainerScoped, ctxGroups]);

  useEffect(() => {
    if (!isTrainerScoped && ctxCourses && ctxCourses.length > 0) setCourses(ctxCourses);
  }, [isTrainerScoped, ctxCourses]);

  useEffect(() => {
    if (!isTrainerScoped && ctxTrainees && ctxTrainees.length > 0) setTrainees(ctxTrainees);
  }, [isTrainerScoped, ctxTrainees]);

  // Selected Group for the session â€” auto-matches today's current class time by default
  const [selectedGroupId, setSelectedGroupId] = useState<string>(() => {
    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      const overrideDay = localStorage.getItem('nagah_active_group_override_day_v1');
      if (overrideDay === todayKey) {
        return getSavedActiveGroupId() || 'auto';
      }
    } catch {}
    return 'auto';
  });
  const [scheduleClockTick, setScheduleClockTick] = useState<number>(() => Date.now());
  const [historyShowAllStudents, setHistoryShowAllStudents] = useState<boolean>(false);
  const [manualShowAllStudents, setManualShowAllStudents] = useState<boolean>(false);
  const [broadcastShowAllParticipants, setBroadcastShowAllParticipants] = useState<boolean>(false);
  const [filterMode, setFilterMode] = useState<'present' | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showRevisionPlanBar, setShowRevisionPlanBar] = useState<boolean>(true);
  const [finalRevisionPlanOverride, setFinalRevisionPlanOverride] = useState<CustomRevisionPlanOverride | null>(null);
  const [showActivitiesBankPicker, setShowActivitiesBankPicker] = useState<boolean>(false);
  const [activitiesBankLang, setActivitiesBankLang] = useState<'en' | 'ar'>('en');
  const [activitiesBankSearch, setActivitiesBankSearch] = useState<string>('');
  const [isLabInboxOpen, setIsLabInboxOpen] = useState<boolean>(false);
  const [labInboxInitialTab, setLabInboxInitialTab] = useState<'hands' | 'messages' | 'screens' | undefined>(undefined);
  const [labRaisedHands, setLabRaisedHands] = useState<TrainerRaisedHand[]>([]);
  const [labStudentMessages, setLabStudentMessages] = useState<TrainerLabMessage[]>([]);
  const [labStudentScreens, setLabStudentScreens] = useState<TrainerStudentScreen[]>([]);
  const trainerWsRef = useRef<LabWsConnection | null>(null);
  const lastRaisedHandCodesRef = useRef<Set<string>>(new Set());
  const lastStudentScreenCodesRef = useRef<Set<string>>(new Set());
  const lastDevicesSigRef = useRef<string>('');
  const lastLabStateSigRef = useRef<string>('');
  const lastLiveMonitorSigRef = useRef<string>('');
  const lastConnectedStudentsSigRef = useRef<string>('');
  const toastDedupeRef = useRef<Map<string, number>>(new Map());
  const autoSeededPackKeysRef = useRef<Set<string>>(new Set());
  const autoSeedingInFlightRef = useRef<boolean>(false);
  const lastLoadedResultsExamIdRef = useRef<string>('');
  const [broadcastStopSignal, setBroadcastStopSignal] = useState<number>(0);

  const showDedupedToast = useCallback((dedupeKey: string, message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info', windowMs = 15000) => {
    const now = Date.now();
    const prev = toastDedupeRef.current.get(dedupeKey) || 0;
    if (now - prev < windowMs) return;
    toastDedupeRef.current.set(dedupeKey, now);
    showToast(message, type);
  }, [showToast]);

  const stickyConnectedStudentsRef = useRef<Map<string, { studentCode: string; studentName: string; connectedAt?: number; latencyMs?: number; wsOnline?: boolean; lastSeenAt: number }>>(new Map());

  const applyLiveConnectedStudents = useCallback((incoming: Array<{ studentCode: string; studentName: string; connectedAt?: number; latencyMs?: number; wsOnline?: boolean }>) => {
    const now = Date.now();
    const map = stickyConnectedStudentsRef.current;
    const seenNow = new Set<string>();

    (Array.isArray(incoming) ? incoming : []).forEach((s) => {
      const code = String(s?.studentCode || '').trim().toUpperCase();
      if (!code) return;
      seenNow.add(code);
      const prev = map.get(code);
      map.set(code, {
        studentCode: String(s.studentCode || code).trim(),
        studentName: String(s.studentName || prev?.studentName || code).trim(),
        connectedAt: s.connectedAt ?? prev?.connectedAt,
        latencyMs: typeof s.latencyMs === 'number' ? s.latencyMs : prev?.latencyMs,
        wsOnline: s.wsOnline !== undefined ? Boolean(s.wsOnline) : true,
        lastSeenAt: now
      });
    });

    // Retain recently active devices across brief reconnects (45s grace) to stop flickering
    map.forEach((entry, code) => {
      if (!seenNow.has(code)) {
        if (now - entry.lastSeenAt > 45000) {
          map.delete(code);
        } else {
          map.set(code, { ...entry, wsOnline: false });
        }
      }
    });

    const normalized = Array.from(map.values())
      .map(({ studentCode, studentName, connectedAt, latencyMs, wsOnline }) => ({
        studentCode,
        studentName,
        connectedAt,
        latencyMs,
        wsOnline
      }))
      .sort((a, b) => a.studentCode.localeCompare(b.studentCode));

    const sig = normalized.map((x) => `${x.studentCode}:${x.studentName}:${x.wsOnline ? 1 : 0}`).join('|');
    if (sig !== lastConnectedStudentsSigRef.current) {
      lastConnectedStudentsSigRef.current = sig;
      setLiveConnectedStudents(normalized);
    }
  }, []);

  const mergeLiveExamProgressMap = useCallback((incomingMap: Record<string, any>) => {
    if (!incomingMap || typeof incomingMap !== 'object') return;
    setLiveExamProgressMap((prev) => {
      let changed = false;
      const next = { ...prev };
      Object.entries(incomingMap).forEach(([rawKey, rawEntry]) => {
        if (!rawEntry || typeof rawEntry !== 'object') return;
        const codeKey = String(rawEntry.studentCode || rawKey || '').trim().toUpperCase();
        if (!codeKey) return;
        const cur = next[codeKey];
        const incTs = Number(rawEntry.updatedAt || 0);
        const curTs = Number(cur?.updatedAt || 0);
        const incAnswered = Number(rawEntry.answeredCount || 0);
        const curAnswered = Number(cur?.answeredCount || 0);
        const incSubmitted = rawEntry.status === 'submitted';
        const curSubmitted = cur?.status === 'submitted';

        // Never regress submitted status or newer updatedAt / higher progress for the same examId
        if (cur && cur.examId === rawEntry.examId) {
          if (curSubmitted && !incSubmitted) return;
          if (incTs > 0 && curTs > 0 && incTs < curTs && !incSubmitted) return;
          if (incTs === curTs && incAnswered < curAnswered && !incSubmitted) return;
        }
        next[codeKey] = {
          ...(cur && cur.examId === rawEntry.examId ? cur : {}),
          ...rawEntry,
          studentCode: rawEntry.studentCode || cur?.studentCode || codeKey,
          updatedAt: Math.max(incTs, curTs, Date.now())
        };
        changed = true;
      });
      return changed ? next : prev;
    });
  }, []);

  // Date and Persistence for Attendance
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  useEffect(() => {
    const onSelectDate = (ev: Event) => {
      const nextDate = (ev as CustomEvent)?.detail?.date;
      if (typeof nextDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
        setSelectedDate(nextDate);
      }
    };
    window.addEventListener('nagah_select_date', onSelectDate);
    return () => window.removeEventListener('nagah_select_date', onSelectDate);
  }, []);
  const [isSavingAttendance, setIsSavingAttendance] = useState<boolean>(false);
  const [attendanceDetails, setAttendanceDetails] = useState<Record<string, { status: AttendanceStatus; notes: string; time?: string; createdAt?: string }>>({});
  
  // Attendance SubTabs & View Mode
  const [rosterSubTab, setRosterSubTab] = useState<'group_session' | 'student_history'>('group_session');
  const [viewLayout, setViewLayout] = useState<'cards' | 'table'>('cards');
  const [selectedHistoryStudentId, setSelectedHistoryStudentId] = useState<string>('');
  const [studentHistoryRecords, setStudentHistoryRecords] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);
  const [isManualCheckinModalOpen, setIsManualCheckinModalOpen] = useState<boolean>(false);
  const [isBarcodeScannerOpen, setIsBarcodeScannerOpen] = useState<boolean>(false);

  // Manual Check-in Form State
  const [manualTraineeId, setManualTraineeId] = useState<string>('');
  const [manualDate, setManualDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [manualStatus, setManualStatus] = useState<AttendanceStatus>('present');
  const [manualNotes, setManualNotes] = useState<string>('');
  const [manualPc, setManualPc] = useState<string>('');
  const [isSavingManual, setIsSavingManual] = useState<boolean>(false);

  // Attendance Map: traineeId -> status
  const [attendanceMap, setAttendanceMap] = useState<Record<string, AttendanceStatus>>({});
  const [celebrationOverlay, setCelebrationOverlay] = useState<{ active: boolean; title?: string; pointsBadge?: string; subtitle?: string }>({ active: false });

  // ClassPoint & Kahoot Broadcast State
  const [externalPlatform, setExternalPlatform] = useState<'ClassPoint' | 'Kahoot' | 'Quizizz' | 'Other'>('ClassPoint');
  const [externalPin, setExternalPin] = useState<string>('');
  const [externalUrl, setExternalUrl] = useState<string>('https://www.classpoint.app');
  const [externalMode, setExternalMode] = useState<'live' | 'assignment'>('live');
  const [activeBroadcast, setActiveBroadcast] = useState<any>(null);
  const [isBroadcastingExternal, setIsBroadcastingExternal] = useState(false);
  const [trainerWsConnected, setTrainerWsConnected] = useState<boolean>(false);
  const [trainerWsLatencyMs, setTrainerWsLatencyMs] = useState<number | null>(null);
  const [isLabMaintenanceOpen, setIsLabMaintenanceOpen] = useState<boolean>(false);
  const [liveConnectedStudents, setLiveConnectedStudents] = useState<Array<{ studentCode: string; studentName: string; connectedAt?: number; latencyMs?: number; wsOnline?: boolean }>>([]);
  const [liveExamProgressMap, setLiveExamProgressMap] = useState<Record<string, {
    examId: string;
    studentId?: string;
    studentCode: string;
    studentName: string;
    status: 'opened' | 'in_progress' | 'submitted';
    answeredCount: number;
    totalQuestions: number;
    currentQuestion: number;
    timeLeftSeconds?: number;
    correctCount?: number;
    wrongCount?: number;
    liveAccuracyPct?: number;
    questionStatuses?: Array<{ qNum: number; qId: string; answered: boolean; isCorrect: boolean | null }>;
    answersSnapshot?: Record<string, string>;
    score?: number;
    totalMarks?: number;
    percentage?: number;
    cheatWarningsCount?: number;
    lastCheatWarningAt?: number;
    updatedAt: number;
  }>>({});
  const [cloudQuotaStatus, setCloudQuotaStatus] = useState<{
    readBlocked: boolean;
    writeBlocked: boolean;
    resetAtIso: string | null;
    reason: string | null;
  } | null>(null);
  const [inlineAutosaveState, setInlineAutosaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [inlineAutosaveTime, setInlineAutosaveTime] = useState<string>('');
  const inlineAutosaveTimerRef = useRef<any>(null);
  const [practiceModeBroadcast, setPracticeModeBroadcast] = useState<boolean>(false);
  const [showLiveAnswersMatrix, setShowLiveAnswersMatrix] = useState<boolean>(true);
  const [liveMonitorLastSync, setLiveMonitorLastSync] = useState<string>('');
  const [isRefreshingLiveMonitor, setIsRefreshingLiveMonitor] = useState<boolean>(false);
  const [isAdjustingExamTime, setIsAdjustingExamTime] = useState<boolean>(false);
  const [sendingToStudentId, setSendingToStudentId] = useState<string | null>(null);
  const [guestLabTrainees, setGuestLabTrainees] = useState<Array<Trainee & { __guestGroupName?: string }>>(() => {
    try {
      const raw = localStorage.getItem('nagah_guest_lab_trainees_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [labResetSignal, setLabResetSignal] = useState<number>(0);
  const [showGuestAdder, setShowGuestAdder] = useState<boolean>(false);
  const [guestSearchQuery, setGuestSearchQuery] = useState<string>('');
  const [guestSearchResults, setGuestSearchResults] = useState<Array<{
    id: string;
    code: string;
    fullName: string;
    name: string;
    groupId?: string;
    groupName?: string;
    branchId?: string;
    photoUrl?: string;
  }>>([]);
  const [isSearchingGuests, setIsSearchingGuests] = useState<boolean>(false);
  const [manualGuestName, setManualGuestName] = useState<string>('');
  const [manualGuestCode, setManualGuestCode] = useState<string>('');
  useEffect(() => {
    try {
      localStorage.setItem('nagah_guest_lab_trainees_v1', JSON.stringify(guestLabTrainees));
    } catch {}
  }, [guestLabTrainees]);

  // Quick Question State
  const [activeQuickQuestion, setActiveQuickQuestion] = useState<any>(null);
  const [customQuestionInput, setCustomQuestionInput] = useState<string>('');
  const [selectedCorrectOption, setSelectedCorrectOption] = useState<string>('A');
  const [pointsReward, setPointsReward] = useState<number>(5);
  const [devices, setDevices] = useState<any[]>([]);
  const [labSchedules, setLabSchedules] = useState<any[]>([]);
  const [sessionGradesMap, setSessionGradesMap] = useState<Record<string, string>>({});
  const [sessionMaxScore, setSessionMaxScore] = useState<number>(10);
  const [laptopStatus, setLaptopStatus] = useState<LaptopStorageStatus | null>(null);
  const [showNagahFolderSetupModal, setShowNagahFolderSetupModal] = useState(false);
  const [sessionSyncStatus, setSessionSyncStatus] = useState<'idle' | 'unsaved' | 'saving' | 'saved' | 'error'>('idle');
  const sessionDirtyRef = useRef<boolean>(false);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestSessionRef = useRef<{
    group: Group | null;
    date: string;
    trainees: Trainee[];
    attendanceMap: Record<string, AttendanceStatus>;
    attendanceDetails: Record<string, { status: AttendanceStatus; notes: string; time?: string }>;
    sessionGradesMap: Record<string, string>;
    sessionMaxScore: number;
    activeBranchId: string;
  }>({
    group: null,
    date: selectedDate,
    trainees: [],
    attendanceMap: {},
    attendanceDetails: {},
    sessionGradesMap: {},
    sessionMaxScore: 10,
    activeBranchId
  });
  const prevGroupDateKeyRef = useRef<string>('');

  // Custom Points + Custom Reason Modal State & Lightweight Per-Card Flash Badge
  const [customPointsTarget, setCustomPointsTarget] = useState<Trainee | null>(null);
  const [customPointsValue, setCustomPointsValue] = useState<string>('10');
  const [customPointsReason, setCustomPointsReason] = useState<string>('');
  const [recentPointFlash, setRecentPointFlash] = useState<Record<string, { delta: number; timer?: ReturnType<typeof setTimeout> }>>({});

  const openCustomPointsModal = (trainee: Trainee) => {
    setCustomPointsTarget(trainee);
    setCustomPointsValue('10');
    setCustomPointsReason('');
  };

  // ClassPoint Bulk Award + Direct Inline Card Points + Practical Lab Step Tracking
  const [bulkAwardPointsInput, setBulkAwardPointsInput] = useState<number>(5);
  const [bulkAwardReason, setBulkAwardReason] = useState<string>('Ù…Ø´Ø§Ø±ÙƒØ© ÙˆØªÙØ§Ø¹Ù„ Ø§Ù„Ø­Ø§Ø¶Ø±ÙŠÙ† (ClassPoint)');
  const [inlinePointsByTrainee, setInlinePointsByTrainee] = useState<Record<string, string>>({});
  const [showPracticalLabPanel, setShowPracticalLabPanel] = useState<boolean>(false);
  const [selectedLabGradeKey, setSelectedLabGradeKey] = useState<'grade4' | 'grade5' | 'grade6' | 'prep1' | 'prep3' | 'sec2'>('grade4');
  const [selectedLabLessonId, setSelectedLabLessonId] = useState<string>('g4_t1_u1_l1');
  const [awardedLabSteps, setAwardedLabSteps] = useState<Record<string, Record<string, boolean>>>({});

  // Load Lab Devices (preserve last valid list & skip redundant re-renders when unchanged)
  const loadDevices = useCallback(async () => {
    try {
      const devList = await api.getDevices();
      if (Array.isArray(devList)) {
        const sig = devList
          .map((d: any) => `${d.id}|${d.status}|${d.isOnline ? 1 : 0}|${d.connectionStatus || ''}|${d.currentTraineeId || ''}|${d.currentTraineeCode || ''}|${d.currentTraineeName || ''}|${d.currentTraineePhoto ? 1 : 0}`)
          .join(';');
        if (sig !== lastDevicesSigRef.current) {
          lastDevicesSigRef.current = sig;
          setDevices(devList);
        }
      }
    } catch (e) {
      console.warn('Error loading lab devices:', e);
    }
  }, []);

  const refreshLaptopStatus = useCallback(async () => {
    const st = await getLaptopStorageStatus().catch(() => null);
    if (st) {
      setLaptopStatus(st);
      // Show one-time NAGAH folder setup prompt ONLY on first Lab open when no folder is linked yet
      try {
        const dismissed = localStorage.getItem('nagah_folder_setup_dismissed') === 'true';
        const hasFolder = Boolean(st.folderName);
        const supportsPicker = typeof window !== 'undefined' && 'showDirectoryPicker' in window;
        let inIframe = false;
        try {
          inIframe = typeof window !== 'undefined' && window.self !== window.top;
        } catch {
          inIframe = true;
        }
        if (!hasFolder && !dismissed && supportsPicker && !inIframe) {
          setShowNagahFolderSetupModal(true);
        }
      } catch {}
    }
  }, []);

  // Load Initial Data (Strictly honors trainerScope when embedded in Trainer Portal without causing parent refetch loops)
  const loadData = useCallback(async () => {
    try {
      if (isTrainerScoped) {
        const [schedRes] = await Promise.all([
          api.getLabSchedules().catch(() => []),
          loadDevices(),
          refreshLaptopStatus()
        ]);
        if (Array.isArray(schedRes)) setLabSchedules(schedRes);
        return;
      }

      if (!ctxGroups || ctxGroups.length === 0) {
        setIsLoading(true);
        const [trainersData, groupsData, coursesData, traineesData] = await Promise.all([
          api.getTrainers().catch(() => []),
          api.getGroups().catch(() => []),
          api.getCourses().catch(() => []),
          api.getTrainees().catch(() => [])
        ]);
        if (Array.isArray(trainersData) && trainersData.length > 0) setTrainers(trainersData);
        if (Array.isArray(groupsData) && groupsData.length > 0) setGroups(groupsData);
        if (Array.isArray(coursesData) && coursesData.length > 0) setCourses(coursesData);
        if (Array.isArray(traineesData) && traineesData.length > 0) setTrainees(traineesData);
      } else {
        // Silently refresh trainees list so newly added trainees appear immediately in Lab & Sessions
        api.getTrainees().then((freshTrainees) => {
          if (Array.isArray(freshTrainees) && freshTrainees.length > 0) {
            setTrainees(freshTrainees);
          }
        }).catch(() => {});
      }
      const [schedRes] = await Promise.all([
        api.getLabSchedules().catch(() => []),
        loadDevices(),
        refreshLaptopStatus()
      ]);
      if (Array.isArray(schedRes)) setLabSchedules(schedRes);
    } catch (e) {
      console.error('Error loading lab data:', e);
    } finally {
      setIsLoading(false);
    }
  }, [isTrainerScoped, ctxGroups, loadDevices, refreshLaptopStatus]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      precacheAllRevisionExamBundles(ALL_REVISION_PACKS, buildInteractiveExamPayloadForModel).catch(() => {});
    }, 1500);
    return () => window.clearTimeout(t);
  }, []);

  const getStaffAuthHeaders = useCallback((withJson = false): Record<string, string> => {
    let token: string | null = null;
    if (typeof window !== 'undefined') {
      const trainerToken =
        sessionStorage.getItem('nagah_trainer_portal_token') ||
        localStorage.getItem('nagah_trainer_portal_token');
      const staffToken =
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token') ||
        localStorage.getItem('token');
      token = isTrainerScoped && trainerToken ? trainerToken : (staffToken || trainerToken);
    }
    return {
      ...(withJson ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
  }, [isTrainerScoped]);

  const closeNagahHootSilently = useCallback(() => {
    try {
      fetch('/api/lab/nagahhoot/host', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({ event: 'nagahhoot:close', branchId: activeBranchId || 'global' }),
        keepalive: true
      }).catch(() => {});
    } catch {}
  }, [activeBranchId, getStaffAuthHeaders]);

  const terminateAllLabBroadcasts = useCallback(async (opts?: { closeNagahHoot?: boolean; clearExamBroadcast?: boolean; clearPushedFileHistory?: boolean; toastMessage?: string }) => {
    try {
      if (opts?.clearExamBroadcast) {
        setActiveBroadcast(null);
      }
      setActiveQuickQuestion(null);
      setBroadcastStopSignal((v) => v + 1);
      setIsWhiteboardOpen(false);
      if (opts?.closeNagahHoot !== false && isNagahHootOpenRef.current) {
        closeNagahHootSilently();
        setNagahHootInitialBook(null);
        setIsNagahHootModalOpen(false);
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('nagah:broadcast_reset', {
            detail: { reason: 'trainer_terminate', preserveActiveExam: !opts?.clearExamBroadcast }
          })
        );
      }
      await fetch('/api/agent/broadcast/stop-all', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          clearHistory: Boolean(opts?.clearPushedFileHistory),
          clearExamBroadcast: Boolean(opts?.clearExamBroadcast),
          branchId: activeBranchId || 'global'
        })
      }).catch(() => {});
      if (opts?.toastMessage) {
        showToast(opts.toastMessage, 'info');
      }
    } catch {}
  }, [activeBranchId, closeNagahHootSilently, getStaffAuthHeaders, showToast]);

  const handleOpenNagahHoot = useCallback((initialBook?: { id: string; fileName: string; fileUrl?: string } | null) => {
    // Auto-close any active quick question so switching activities never overlaps
    if (activeQuickQuestion) {
      fetch('/api/lab/quick-question/clear', {
        method: 'POST',
        headers: getStaffAuthHeaders(false),
        keepalive: true
      }).catch(() => {});
      setActiveQuickQuestion(null);
    }
    setNagahHootInitialBook(initialBook || null);
    setIsNagahHootModalOpen(true);
  }, [activeQuickQuestion, getStaffAuthHeaders]);

  const isNagahHootOpenRef = useRef(false);
  useEffect(() => {
    isNagahHootOpenRef.current = isNagahHootModalOpen;
  }, [isNagahHootModalOpen]);

  // Guaranteed auto-close on Escape, tab/page exit, or leaving InteractiveSessionsView
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isNagahHootOpenRef.current) {
        closeNagahHootSilently();
        setNagahHootInitialBook(null);
        setIsNagahHootModalOpen(false);
      }
    };
    const onPageExit = () => {
      if (isNagahHootOpenRef.current) {
        closeNagahHootSilently();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pagehide', onPageExit);
    window.addEventListener('beforeunload', onPageExit);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pagehide', onPageExit);
      window.removeEventListener('beforeunload', onPageExit);
      if (isNagahHootOpenRef.current) {
        closeNagahHootSilently();
      }
    };
  }, [closeNagahHootSilently]);

  useEffect(() => {
    if (openNagahHootSignal && openNagahHootSignal > 0) {
      handleOpenNagahHoot(null);
    }
  }, [openNagahHootSignal]);

  // Poll current active Question & External Activity from Server (skip re-renders when unchanged)
  const fetchActiveLabState = useCallback(async () => {
    if (typeof document !== 'undefined' && document.hidden) return;
    try {
      const res = await fetch('/api/lab/quick-question', {
        headers: getStaffAuthHeaders(false)
      });
      const json = await res.json();
      if (json) {
        const hydrationPending = Boolean(json.hydrationPending);
        const incomingQ = json.data || null;
        const incomingExt = json.externalActivity || null;
        if (!hydrationPending || incomingQ || incomingExt) {
          const sig = JSON.stringify({ q: incomingQ, ext: incomingExt });
          if (sig !== lastLabStateSigRef.current) {
            lastLabStateSigRef.current = sig;
            if (!hydrationPending || incomingQ) {
              setActiveQuickQuestion((prev: any) => {
                if (incomingQ) return incomingQ;
                // Only clear an active question if it wasn't just created within the last 8s (guards Cloud multi-Lambda lag)
                if (prev && Date.now() - Number(prev.updatedAt || prev.createdAt || 0) < 8000) return prev;
                return null;
              });
            }
            if (!hydrationPending || incomingExt) {
              setActiveBroadcast((prev: any) => {
                if (incomingExt) {
                  if (prev && Number(incomingExt.updatedAt || 0) > 0 && Number(incomingExt.updatedAt || 0) < Number(prev.updatedAt || 0)) {
                    return prev;
                  }
                  return incomingExt;
                }
                // Guard against cold Lambda flipping the RED "Ø¥ÙŠÙ‚Ø§Ù Ø§Ù„Ø¨Ø«" button back to BLUE right after broadcasting
                if (prev && Date.now() - Number(prev.updatedAt || prev.startedAt || 0) < 12000) {
                  return prev;
                }
                return null;
              });
            }
            if (incomingExt) {
              if (incomingExt.gamePin) {
                setExternalPin(incomingExt.gamePin);
              }
              if (incomingExt.platform) {
                setExternalPlatform(incomingExt.platform);
              }
              if (incomingExt.examId) {
                setSelectedExamId((prev) => prev || String(incomingExt.examId));
              }
            }
          }
        }
        if (Array.isArray(json.raisedHands)) {
          setLabRaisedHands(json.raisedHands);
          const nextCodes = new Set<string>(json.raisedHands.map((h: any) => String(h?.studentCode || '').toUpperCase()));
          json.raisedHands.forEach((h: any) => {
            const code = String(h?.studentCode || '').toUpperCase();
            if (code && !lastRaisedHandCodesRef.current.has(code)) {
              showDedupedToast(`hand:${code}`, `âœ‹ Ø§Ù„Ø·Ø§Ù„Ø¨ ${h.studentName || code} Ø±ÙØ¹ ÙŠØ¯Ù‡ ÙŠØ·Ù„Ø¨ Ù…Ø³Ø§Ø¹Ø¯Ø©!`, 'info', 15000);
            }
          });
          lastRaisedHandCodesRef.current = nextCodes;
        }
        if (Array.isArray(json.labMessages)) {
          setLabStudentMessages((prev) => {
            const prevIds = new Set(prev.map((m) => m.id));
            const newStudentMsg = [...json.labMessages]
              .reverse()
              .find((m: any) => m?.fromRole === 'student' && m?.id && !prevIds.has(m.id));
            if (newStudentMsg && prev.length > 0) {
              showDedupedToast(`msg:${newStudentMsg.id}`, `ðŸ’¬ ${newStudentMsg.studentName}: ${String(newStudentMsg.text || '').slice(0, 60)}`, 'info', 15000);
            }
            const byId = new Map<string, any>();
            [...prev, ...json.labMessages].forEach((m: any) => {
              if (m?.id) byId.set(m.id, m);
            });
            return Array.from(byId.values()).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)).slice(-60);
          });
        }
        if (Array.isArray(json.studentScreens)) {
          setLabStudentScreens(json.studentScreens);
          const nextScreenCodes = new Set<string>(json.studentScreens.map((s: any) => String(s?.studentCode || '').toUpperCase()));
          json.studentScreens.forEach((s: any) => {
            const code = String(s?.studentCode || '').toUpperCase();
            if (code && !lastStudentScreenCodesRef.current.has(code)) {
              showDedupedToast(`screen:${code}`, `ðŸ–¥ï¸ Ø§Ù„Ø·Ø§Ù„Ø¨ ${s.studentName || code} ÙŠØ´Ø§Ø±Ùƒ Ø´Ø§Ø´ØªÙ‡ Ù…Ø¹Ùƒ Ø§Ù„Ø¢Ù†!`, 'info', 15000);
            }
          });
          lastStudentScreenCodesRef.current = nextScreenCodes;
        }
        if (Array.isArray(json.connectedStudents)) {
          applyLiveConnectedStudents(json.connectedStudents);
        }
      }
    } catch (e) {
      // silent
    }
  }, [getStaffAuthHeaders, showDedupedToast, applyLiveConnectedStudents]);

  // Real-time WebSocket sync for trainer to see student joins & self-reported scores immediately
  useEffect(() => {
    const authHeader = getStaffAuthHeaders(false).Authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const conn = connectLabWebSocket({
      role: 'trainer',
      token: token || undefined,
      branchId: activeBranchId && activeBranchId !== 'all' ? activeBranchId : 'global',
      onStatusChange: (connected) => setTrainerWsConnected(connected),
      onLatencyChange: (ms) => setTrainerWsLatencyMs(ms),
      onEvent: (event, data) => {
        if (event === 'lab:external_activity') {
          setActiveBroadcast(data || null);
        } else if (event === 'lab:init') {
          if (data?.externalActivity) setActiveBroadcast(data.externalActivity);
          if (Array.isArray(data?.stats?.connectedStudents)) {
            applyLiveConnectedStudents(data.stats.connectedStudents);
          }
          if (Array.isArray(data?.raisedHands)) {
            setLabRaisedHands(data.raisedHands);
            lastRaisedHandCodesRef.current = new Set(data.raisedHands.map((h: any) => String(h?.studentCode || '').toUpperCase()));
          }
          if (Array.isArray(data?.labMessages)) setLabStudentMessages(data.labMessages);
          if (Array.isArray(data?.studentScreens)) {
            setLabStudentScreens(data.studentScreens);
            lastStudentScreenCodesRef.current = new Set(data.studentScreens.map((s: any) => String(s?.studentCode || '').toUpperCase()));
          }
        } else if (event === 'lab:raised_hands' && Array.isArray(data)) {
          setLabRaisedHands(data);
          const nextCodes = new Set<string>(data.map((h: any) => String(h?.studentCode || '').toUpperCase()));
          data.forEach((h: any) => {
            const code = String(h?.studentCode || '').toUpperCase();
            if (code && !lastRaisedHandCodesRef.current.has(code)) {
              showDedupedToast(`hand:${code}`, `âœ‹ Ø§Ù„Ø·Ø§Ù„Ø¨ ${h.studentName || code} Ø±ÙØ¹ ÙŠØ¯Ù‡ ÙŠØ·Ù„Ø¨ Ù…Ø³Ø§Ø¹Ø¯Ø©!`, 'info', 15000);
            }
          });
          lastRaisedHandCodesRef.current = nextCodes;
        } else if (event === 'lab:student_message' && data?.id) {
          setLabStudentMessages((prev) => [...prev.filter((m) => m.id !== data.id), data].slice(-60));
          if (data.fromRole === 'student') {
            showDedupedToast(`msg:${data.id}`, `ðŸ’¬ ${data.studentName}: ${String(data.text || '').slice(0, 60)}`, 'info', 15000);
          }
        } else if (event === 'lab:student_screen_frame' && data?.studentCode) {
          const code = String(data.studentCode).toUpperCase();
          if (!lastStudentScreenCodesRef.current.has(code)) {
            lastStudentScreenCodesRef.current.add(code);
            showDedupedToast(`screen:${code}`, `ðŸ–¥ï¸ Ø§Ù„Ø·Ø§Ù„Ø¨ ${data.studentName || code} ÙŠØ´Ø§Ø±Ùƒ Ø´Ø§Ø´ØªÙ‡ Ù…Ø¹Ùƒ Ø§Ù„Ø¢Ù†!`, 'info', 15000);
          }
          setLabStudentScreens((prev) => {
            const rest = prev.filter((s) => s.studentCode !== data.studentCode);
            return [data, ...rest];
          });
        } else if (event === 'lab:student_screen_stop' && data?.studentCode) {
          lastStudentScreenCodesRef.current.delete(String(data.studentCode).toUpperCase());
          setLabStudentScreens((prev) => prev.filter((s) => s.studentCode !== data.studentCode));
        } else if (event === 'lab:inbox_cleared') {
          lastRaisedHandCodesRef.current.clear();
          lastStudentScreenCodesRef.current.clear();
          setLabRaisedHands([]);
          setLabStudentMessages([]);
          setLabStudentScreens([]);
        } else if (event === 'lab:stats' && Array.isArray(data?.connectedStudents)) {
          applyLiveConnectedStudents(data.connectedStudents);
        } else if (event === 'lab:exam_progress' && data?.entry?.studentCode) {
          const codeKey = String(data.entry.studentCode).trim().toUpperCase();
          mergeLiveExamProgressMap({ [codeKey]: data.entry });
          setLiveMonitorLastSync(new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        } else if (event === 'lab:session_notice') {
          loadDevices();
        } else if (event === 'lab:hourly_reset') {
          const isManual = Boolean(data?.manualReset);
          const clearedCount = Array.isArray(data?.clearedCodes) ? data.clearedCodes.length : Number(data?.clearedCount || 0);
          loadDevices();
          if (isManual) {
            setGuestLabTrainees([]);
            try { localStorage.removeItem('nagah_guest_lab_trainees_v1'); } catch {}
            setLabResetSignal((v) => v + 1);
            showToast('â° ØªÙ… ØªÙØ±ÙŠØº Ø£Ø¬Ù‡Ø²Ø© Ø§Ù„Ù…Ø¹Ù…Ù„ Ù„Ø§Ø³ØªÙ‚Ø¨Ø§Ù„ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø©!', 'info');
          } else if (clearedCount > 0) {
            showToast(`â° Ø§Ù†ØªÙ‡Øª Ù…Ù‡Ù„Ø© ${clearedCount} Ø¬Ù‡Ø§Ø² ØºÙŠØ± Ù…Ù†Ø´ØºÙ„ Ø¨Ø§Ø®ØªØ¨Ø§Ø±ØŒ Ù…Ø¹ Ø¨Ù‚Ø§Ø¡ Ø·Ù„Ø§Ø¨ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ù…ØªØµÙ„ÙŠÙ† Ø¨Ø£Ù…Ø§Ù†.`, 'info');
          }
        } else if (event === 'lab:group_delta') {
          loadDevices();
          if (data?.groupId) {
            syncGroupBundleFromServer(String(data.groupId)).catch(() => {});
          }
        }
      }
    });
    trainerWsRef.current = conn;
    return () => {
      trainerWsRef.current = null;
      conn.close();
    };
  }, [getStaffAuthHeaders, loadDevices, activeBranchId, applyLiveConnectedStudents, mergeLiveExamProgressMap, showDedupedToast]);

  useEffect(() => {
    loadData();
    fetchActiveLabState();

    const handleFocus = () => {
      if (!document.hidden) {
        loadDevices();
        fetchActiveLabState();
      }
    };

    const handleTraineeMutated = () => {
      if (isTrainerScoped) {
        onRefreshTrainerDataRef.current?.();
      } else {
        api.getTrainees().then((fresh) => {
          if (Array.isArray(fresh) && fresh.length > 0) setTrainees(fresh);
        }).catch(() => {});
      }
      loadDevices();
    };

    const handlePhotoUpdated = (e: any) => {
      const { traineeId, code, photoUrl } = e?.detail || {};
      if (!photoUrl) return;
      const upperCode = code ? String(code).trim().toUpperCase() : '';
      setTrainees(prev =>
        prev.map(t => {
          const tCode = t.code ? String(t.code).trim().toUpperCase() : '';
          if (t.id === traineeId || (upperCode && tCode === upperCode)) {
            return { ...t, photoUrl, photo: photoUrl };
          }
          return t;
        })
      );
      setDevices(prev =>
        prev.map(d => {
          if (d.currentTraineeId === traineeId || (upperCode && String(d.currentTraineeCode || '').toUpperCase() === upperCode)) {
            return { ...d, currentTraineePhoto: photoUrl };
          }
          return d;
        })
      );
    };

    const handleStorageSync = (e: StorageEvent) => {
      if (e.key && e.key.startsWith('student_session_photo_') && e.newValue) {
        const idOrCode = e.key.replace('student_session_photo_', '');
        handlePhotoUpdated({ detail: { traineeId: idOrCode, code: idOrCode, photoUrl: e.newValue } });
      }
    };

    let syncChannel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        syncChannel = new BroadcastChannel('nagah_sync');
        syncChannel.onmessage = (ev: MessageEvent) => {
          const msg = ev?.data;
          if (!msg || typeof msg !== 'object') return;
          if (msg.type === 'photo_updated' && msg.photoUrl) {
            handlePhotoUpdated({ detail: msg });
          } else if (msg.type === 'trainee_mutated') {
            handleTraineeMutated();
          }
        };
      }
    } catch {}

    // Adaptive polling: zero-quota WS push when connected on LAN, 5s HTTP polling fallback on Cloud/remote when WS isn't connected
    const labPollIntervalMs = trainerWsConnected ? 15000 : 5000;
    const labPollTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      loadDevices();
      fetchActiveLabState();
    }, labPollIntervalMs);

    window.addEventListener('focus', handleFocus);
    window.addEventListener('nagah_trainee_mutated', handleTraineeMutated);
    window.addEventListener('nagah_photo_updated', handlePhotoUpdated);
    window.addEventListener('storage', handleStorageSync);

    return () => {
      if (labPollTimer) clearInterval(labPollTimer);
      try { syncChannel?.close(); } catch {}
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('nagah_trainee_mutated', handleTraineeMutated);
      window.removeEventListener('nagah_photo_updated', handlePhotoUpdated);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, [loadData, loadDevices, fetchActiveLabState, refreshKey, isTrainerScoped, trainerWsConnected]);

  // Available groups (all assigned trainer groups when scoped, otherwise active branch)
  const branchGroups = useMemo(() => {
    if (isTrainerScoped || !activeBranchId || activeBranchId === 'all') return groups;
    return groups.filter(g => g.branchId === activeBranchId);
  }, [isTrainerScoped, groups, activeBranchId]);

  // Keep schedule matching synced live with the clock (ticks every minute)
  useEffect(() => {
    const id = window.setInterval(() => setScheduleClockTick(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Smart schedule match for current day & time
  const scheduleMatch = useMemo(
    () => findScheduledGroupForNow(groups, labSchedules, isTrainerScoped ? 'all' : activeBranchId, new Date(scheduleClockTick)),
    [groups, labSchedules, activeBranchId, isTrainerScoped, scheduleClockTick]
  );

  // Current active group
  const effectiveGroup = useMemo(() => {
    if (selectedGroupId === 'all_branch') return null;
    if (selectedGroupId !== 'auto') {
      return groups.find(g => g.id === selectedGroupId) || null;
    }
    return scheduleMatch.group || branchGroups?.[0] || groups?.[0] || null;
  }, [groups, branchGroups, selectedGroupId, scheduleMatch]);

  // Fast map of currently online lab devices matched to trainee id/code/name
  const onlineDeviceByTraineeId = useMemo(() => {
    const map = new Map<string, any>();
    (devices || []).forEach((d: any) => {
      if (!d || !d.isOnline) return;
      if (d.currentTraineeId) map.set(String(d.currentTraineeId), d);
      if (d.currentTraineeCode) map.set(`code:${String(d.currentTraineeCode).trim().toUpperCase()}`, d);
      if (d.currentTraineeName) map.set(`name:${String(d.currentTraineeName).trim()}`, d);
    });
    return map;
  }, [devices]);

  const getOnlineDeviceForTrainee = useCallback(
    (t: Trainee) => {
      return (
        onlineDeviceByTraineeId.get(String(t.id)) ||
        (t.code ? onlineDeviceByTraineeId.get(`code:${String(t.code).trim().toUpperCase()}`) : undefined) ||
        (t.fullName ? onlineDeviceByTraineeId.get(`name:${String(t.fullName).trim()}`) : undefined) ||
        null
      );
    },
    [onlineDeviceByTraineeId]
  );

  const onlineLabDevices = useMemo(() => {
    const allowedTraineeIds = new Set<string>();
    const allowedTraineeCodes = new Set<string>();
    (trainees || []).forEach(t => {
      if (t?.id) allowedTraineeIds.add(String(t.id));
      if (t?.code) allowedTraineeCodes.add(String(t.code).trim().toUpperCase());
    });
    const guestIdSet = new Set<string>();
    const guestCodeSet = new Set<string>();
    (guestLabTrainees || []).forEach(t => {
      if (t?.id) {
        allowedTraineeIds.add(String(t.id));
        guestIdSet.add(String(t.id));
      }
      if (t?.code) {
        const upper = String(t.code).trim().toUpperCase();
        allowedTraineeCodes.add(upper);
        guestCodeSet.add(upper);
      }
    });

    const branchFiltered = Boolean(!isTrainerScoped && activeBranchId && activeBranchId !== 'all');
    const groupFilterActive = Boolean(effectiveGroup && selectedGroupId !== 'all_branch');
    const groupTraineeIds = new Set<string>();
    if (groupFilterActive && effectiveGroup) {
      if (Array.isArray(effectiveGroup.traineeIds)) {
        effectiveGroup.traineeIds.forEach((id: any) => {
          if (id) groupTraineeIds.add(String(id));
        });
      }
      (trainees || []).forEach((t: any) => {
        if (t?.id && String(t.groupId || '') === String(effectiveGroup.id)) {
          groupTraineeIds.add(String(t.id));
        }
      });
    }

    const nowMs = Date.now();
    return (devices || []).filter((d: any) => {
      if (!d || (!d.isOnline && d.status !== 'online' && d.status !== 'locked')) return false;
      if (!(d.currentTraineeId || d.currentTraineeCode || d.currentTraineeName)) return false;
      // Ignore stale devices whose last heartbeat is older than 5 minutes so yesterday's sessions never pollute live counts
      if (d.lastHeartbeat) {
        const hbMs = Date.parse(String(d.lastHeartbeat));
        if (Number.isFinite(hbMs) && hbMs > 0 && nowMs - hbMs > 5 * 60 * 1000 && !d.wsOnline) {
          return false;
        }
      }
      const devId = d.currentTraineeId ? String(d.currentTraineeId) : '';
      const devCode = d.currentTraineeCode ? String(d.currentTraineeCode).trim().toUpperCase() : '';
      const devBranch = d.branchId && d.branchId !== 'global' ? String(d.branchId) : '';
      const isGuest = Boolean((devId && guestIdSet.has(devId)) || (devCode && guestCodeSet.has(devCode)));
      const isFreshPulse = Boolean(
        d.wsOnline ||
          (d.lastHeartbeat && Number.isFinite(Date.parse(String(d.lastHeartbeat))) && nowMs - Date.parse(String(d.lastHeartbeat)) <= 3 * 60 * 1000)
      );
      if (branchFiltered && !isFreshPulse) {
        if (devBranch && devBranch !== activeBranchId && !isGuest) return false;
        const matched = trainees.find(t => (devId && String(t.id) === devId) || (devCode && String(t.code || '').trim().toUpperCase() === devCode));
        if (matched?.branchId && matched.branchId !== activeBranchId && !isGuest) {
          return false;
        }
      }
      if (isTrainerScoped) {
        const matchesOwn =
          (devId && allowedTraineeIds.has(devId)) ||
          (devCode && allowedTraineeCodes.has(devCode));
        if (!matchesOwn) return false;
      }
      return true;
    });
  }, [devices, trainees, guestLabTrainees, isTrainerScoped, activeBranchId]);

  const activeCourseForLab = useMemo(
    () => courses.find(c => c.id === effectiveGroup?.courseId),
    [courses, effectiveGroup?.courseId]
  );

  const activeConductor = useMemo(() => {
    if (scopedTrainer) {
      return { id: scopedTrainer.id, name: scopedTrainer.name };
    }
    if (user?.trainerId) {
      const matched = trainers.find((t) => t.id === user.trainerId);
      if (matched) return { id: matched.id, name: matched.name };
      return { id: user.trainerId, name: user.name || '' };
    }
    const groupTrainerId = effectiveGroup?.trainerId;
    if (groupTrainerId) {
      const matched = trainers.find((t) => t.id === groupTrainerId);
      return { id: groupTrainerId, name: matched?.name || effectiveGroup?.trainerName || '' };
    }
    return { id: undefined as string | undefined, name: user?.name || undefined };
  }, [scopedTrainer, user?.trainerId, user?.name, trainers, effectiveGroup?.trainerId, effectiveGroup?.trainerName]);

  const activeConductorRef = useRef(activeConductor);
  activeConductorRef.current = activeConductor;

  useEffect(() => {
    const inferred = resolvePracticalLabGradeKey(`${effectiveGroup?.name || ''} ${activeCourseForLab?.name || ''} ${activeCourseForLab?.title || ''}`);
    setSelectedLabGradeKey(inferred);
    const list = getPracticalLabsForGrade(inferred);
    if (list.length > 0) {
      setSelectedLabLessonId(list[0].lessonId);
    }
  }, [effectiveGroup?.id, effectiveGroup?.name, activeCourseForLab?.name, activeCourseForLab?.title]);

  // Persist active group selection and smart-reset tab filters whenever switching groups
  useEffect(() => {
    if (selectedGroupId === 'auto' && scheduleMatch.group?.id) {
      saveActiveGroupId(scheduleMatch.group.id);
    } else {
      saveActiveGroupId(selectedGroupId);
    }
  }, [selectedGroupId, scheduleMatch.group?.id]);

  useEffect(() => {
    if (selectedGroupId === 'all_branch') {
      setExamListScopeFilter('all');
      setExamRosterScope('all_students');
    } else if (effectiveGroup?.id) {
      setExamListScopeFilter('matching');
      setExamRosterScope('exam_group');
      setHistoryShowAllStudents(false);
      setManualShowAllStudents(false);
      setBroadcastShowAllParticipants(false);
    }
  }, [selectedGroupId, effectiveGroup?.id]);

  const currentLabLessons = useMemo(
    () => getPracticalLabsForGrade(selectedLabGradeKey),
    [selectedLabGradeKey]
  );

  const activeLabLesson = useMemo(
    () => currentLabLessons.find(l => l.lessonId === selectedLabLessonId) || currentLabLessons[0] || null,
    [currentLabLessons, selectedLabLessonId]
  );

  const handleInlineQuickAward = async (trainee: Trainee) => {
    const raw = inlinePointsByTrainee[trainee.id];
    const parsed = Number(raw);
    if (!raw || !Number.isFinite(parsed) || parsed === 0) {
      showToast('Ø£Ø¯Ø®Ù„ Ø¹Ø¯Ø¯ Ù†Ù‚Ø§Ø· ØµØ­ÙŠØ­ Ø£ÙˆÙ„Ø§Ù‹ (Ù…ÙˆØ¬Ø¨ Ø£Ùˆ Ø³Ø§Ù„Ø¨)', 'warning');
      return;
    }
    setInlinePointsByTrainee(prev => ({ ...prev, [trainee.id]: '' }));
    await handleAwardPoints(
      trainee,
      parsed,
      parsed > 0 ? `Ù…Ù†Ø­ Ù…Ø¨Ø§Ø´Ø± Ø¨Ø§Ù„Ø¬Ù„Ø³Ø© (+${parsed})` : `ØªØ¹Ø¯ÙŠÙ„ Ù†Ù‚Ø§Ø· (${parsed})`
    );
  };

  const handleAwardLabStepForTrainee = async (trainee: Trainee, step: PracticalLabStep) => {
    const alreadyAwarded = Boolean(awardedLabSteps[trainee.id]?.[step.id]);
    if (alreadyAwarded) {
      showToast(`ØªÙ… Ø§Ø­ØªØ³Ø§Ø¨ "${step.title}" Ù„Ù„Ø·Ø§Ù„Ø¨ ${trainee.fullName} Ù…Ø³Ø¨Ù‚Ø§Ù‹ âœ“`, 'info');
      return;
    }
    setAwardedLabSteps(prev => ({
      ...prev,
      [trainee.id]: {
        ...(prev[trainee.id] || {}),
        [step.id]: true
      }
    }));
    await handleAwardPoints(trainee, step.points, `ØªØ·Ø¨ÙŠÙ‚ Ø¹Ù…Ù„ÙŠ Ø®Ø·ÙˆØ© ${step.stepNum}: ${step.title}`);
  };

  // Trainees strictly scoped to active group + explicitly added guest visiting students.
  // Next-hour students logging into Lab PCs MUST NOT auto-leak into this group's Attendance, Quick Stars, or Lucky Wheel!
  // (Cross-group online detection stays active inside the Exams tab roster only.)
  const currentGroupTrainees = useMemo(() => {
    const isGuestId = new Set(guestLabTrainees.map((g) => String(g.id)));
    const isGuestCode = new Set(
      guestLabTrainees
        .map((g) => String(g.code || (g as any).studentCode || '').trim().toUpperCase())
        .filter(Boolean)
    );

    const matchExplicitGuest = (t: Trainee) => {
      const codeUpper = String(t.code || (t as any).studentCode || '').trim().toUpperCase();
      return isGuestId.has(String(t.id)) || (codeUpper && isGuestCode.has(codeUpper));
    };

    let base: Trainee[];
    if (isTrainerScoped) {
      if (selectedGroupId === 'all_branch' || !effectiveGroup) {
        base = [...trainees];
      } else {
        base = trainees.filter((t) => {
          const gId = t.groupId || (t as any).currentGroupId;
          const inGroup =
            gId === effectiveGroup.id ||
            (Array.isArray(effectiveGroup.traineeIds) && effectiveGroup.traineeIds.includes(t.id));
          return inGroup || matchExplicitGuest(t);
        });
      }
    } else if (selectedGroupId === 'all_branch' || !effectiveGroup) {
      base = trainees.filter(
        (t) => !activeBranchId || activeBranchId === 'all' || t.branchId === activeBranchId || matchExplicitGuest(t)
      );
    } else {
      base = trainees.filter((t) => {
        const gId = t.groupId || (t as any).currentGroupId;
        const inGroup =
          gId === effectiveGroup.id ||
          (Array.isArray(effectiveGroup.traineeIds) && effectiveGroup.traineeIds.includes(t.id));
        return inGroup || matchExplicitGuest(t);
      });
    }

    const seenIds = new Set(base.map((t) => String(t.id)));
    const seenCodes = new Set(
      base.map((t) => String(t.code || (t as any).studentCode || '').trim().toUpperCase()).filter(Boolean)
    );
    const extras: Trainee[] = [];
    guestLabTrainees.forEach((g) => {
      const codeUpper = String(g.code || (g as any).studentCode || '').trim().toUpperCase();
      if (!seenIds.has(String(g.id)) && (!codeUpper || !seenCodes.has(codeUpper))) {
        extras.push(g);
        seenIds.add(String(g.id));
        if (codeUpper) seenCodes.add(codeUpper);
      }
    });
    return extras.length > 0 ? [...base, ...extras] : base;
  }, [isTrainerScoped, trainees, effectiveGroup, selectedGroupId, activeBranchId, guestLabTrainees]);

  // Attendance map and database records initialization (plus local session grades)
  const loadGroupAttendanceRecords = useCallback(async (groupId: string, dateStr: string) => {
    if (!groupId || groupId === 'auto' || groupId === 'all_branch') return;
    try {
      const [existing, existingGrades] = await Promise.all([
        api.getAttendance({ groupId, date: dateStr }).catch(() => []),
        api.getSessionGrades({ groupId, date: dateStr }).catch(() => [])
      ]);
      const safeExisting = Array.isArray(existing) ? existing : [];

      const newDetailed: Record<string, { status: AttendanceStatus; notes: string; time?: string; createdAt?: string }> = {};
      const newSimple: Record<string, AttendanceStatus> = {};

      if (safeExisting.length > 0) {
        safeExisting.forEach((e: any) => {
          newDetailed[e.traineeId] = {
            status: (e.status as AttendanceStatus) || 'present',
            notes: e.notes || '',
            time: e.time || '',
            createdAt: e.createdAt || ''
          };
          newSimple[e.traineeId] = (e.status as AttendanceStatus) || 'present';
        });
      } else {
        const savedKey = `nagah_lab_attendance_${groupId}_${dateStr}`;
        try {
          const cached = localStorage.getItem(savedKey);
          if (cached) {
            const parsed = JSON.parse(cached);
            Object.assign(newSimple, parsed);
          }
        } catch {}
      }

      const gradesObj: Record<string, string> = {};
      if (Array.isArray(existingGrades) && existingGrades.length > 0) {
        existingGrades.forEach((g: any) => {
          if (g && g.traineeId && g.score !== undefined && g.score !== null) {
            gradesObj[g.traineeId] = String(g.score);
          }
        });
        if (existingGrades[0]?.maxScore) {
          setSessionMaxScore(Number(existingGrades[0].maxScore) || 10);
        }
      }

      setAttendanceDetails(newDetailed);
      setAttendanceMap(newSimple);
      setSessionGradesMap(gradesObj);
      sessionDirtyRef.current = false;
      setSessionSyncStatus('idle');
    } catch (e) {
      console.warn('Error loading attendance & session grades:', e);
    }
  }, []);

  // Keep live snapshot ref synchronized ONLY for the active group/date so switching groups flushes the PREVIOUS group cleanly
  const currentGroupDateKey = `${effectiveGroup?.id || ''}_${selectedDate}`;
  if (!prevGroupDateKeyRef.current || prevGroupDateKeyRef.current === currentGroupDateKey) {
    latestSessionRef.current = {
      group: effectiveGroup || null,
      date: selectedDate,
      trainees: currentGroupTrainees,
      attendanceMap,
      attendanceDetails,
      sessionGradesMap,
      sessionMaxScore,
      activeBranchId
    };
  }

  const flushSessionChangesSilently = useCallback(async (opts?: {
    keepalive?: boolean;
    forceFlushServer?: boolean;
    snapshotOverride?: typeof latestSessionRef.current;
  }) => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    const snap = opts?.snapshotOverride || latestSessionRef.current;
    const isDirty = sessionDirtyRef.current;

    if (isDirty && snap.group?.id && snap.trainees.length > 0) {
      sessionDirtyRef.current = false;
      if (!opts?.keepalive) setSessionSyncStatus('saving');

      const records = snap.trainees.map(t => ({
        traineeId: t.id,
        status: snap.attendanceMap[t.id] || 'present',
        notes: snap.attendanceDetails[t.id]?.notes || ''
      }));
      const gradeRecords = snap.trainees.map(t => ({
        traineeId: t.id,
        score: snap.sessionGradesMap[t.id] ?? '',
        maxScore: snap.sessionMaxScore,
        note: snap.attendanceDetails[t.id]?.notes || ''
      }));

      try {
        const conductor = activeConductorRef.current;
        await Promise.all([
          enqueueSessionOperation({
            coalesceKey: `att_${snap.group.id}_${snap.date}`,
            kind: 'attendance_batch',
            groupId: snap.group.id,
            payload: {
              groupId: snap.group.id,
              date: snap.date,
              branchId: snap.group.branchId || snap.activeBranchId,
              courseId: snap.group.courseId,
              trainerId: snap.group.trainerId,
              conductedByTrainerId: conductor.id,
              conductedByTrainerName: conductor.name,
              records
            }
          }),
          enqueueSessionOperation({
            coalesceKey: `grades_${snap.group.id}_${snap.date}`,
            kind: 'session_grades_batch',
            groupId: snap.group.id,
            payload: {
              groupId: snap.group.id,
              date: snap.date,
              maxScore: snap.sessionMaxScore,
              conductedByTrainerId: conductor.id,
              conductedByTrainerName: conductor.name,
              updatedBy: conductor.name || 'trainer',
              records: gradeRecords
            }
          })
        ]);

        const outboxRes = await flushSessionOutbox({
          useBeacon: Boolean(opts?.keepalive),
          flushCloudNow: Boolean(opts?.forceFlushServer)
        });
        if (!outboxRes.ok && !opts?.keepalive) {
          throw new Error('Outbox flush deferred');
        }
        if (!opts?.keepalive) {
          saveLocalSessionData({
            groupId: snap.group.id,
            groupName: snap.group.name,
            date: snap.date,
            attendance: records,
            grades: gradeRecords.filter(g => g.score !== '')
          }).catch(() => {});
          setSessionSyncStatus('saved');
          window.dispatchEvent(new CustomEvent('nagah_attendance_updated'));
        }
      } catch {
        // Outbox preserves unsynced local operations automatically for next LAN/online retry
        sessionDirtyRef.current = true;
        if (!opts?.keepalive) setSessionSyncStatus('error');
      }
    }

    if (opts?.forceFlushServer) {
      await flushSessionOutbox({ useBeacon: Boolean(opts?.keepalive), flushCloudNow: true }).catch(() => {});
      await api.flushPendingSync(Boolean(opts?.keepalive)).catch(() => {});
    }
  }, []);

  const scheduleSmartSessionAutoSave = useCallback(() => {
    sessionDirtyRef.current = true;
    setSessionSyncStatus('unsaved');
    const snap = latestSessionRef.current;
    if (snap.group?.id && snap.trainees.length > 0) {
      const conductor = activeConductorRef.current;
      enqueueSessionOperation({
        coalesceKey: `att_${snap.group.id}_${snap.date}`,
        kind: 'attendance_batch',
        groupId: snap.group.id,
        payload: {
          groupId: snap.group.id,
          date: snap.date,
          branchId: snap.group.branchId || snap.activeBranchId,
          courseId: snap.group.courseId,
          trainerId: snap.group.trainerId,
          conductedByTrainerId: conductor.id,
          conductedByTrainerName: conductor.name,
          records: snap.trainees.map(t => ({
            traineeId: t.id,
            status: snap.attendanceMap[t.id] || 'present',
            notes: snap.attendanceDetails[t.id]?.notes || ''
          }))
        }
      }).catch(() => {});
      enqueueSessionOperation({
        coalesceKey: `grades_${snap.group.id}_${snap.date}`,
        kind: 'session_grades_batch',
        groupId: snap.group.id,
        payload: {
          groupId: snap.group.id,
          date: snap.date,
          maxScore: snap.sessionMaxScore,
          conductedByTrainerId: conductor.id,
          conductedByTrainerName: conductor.name,
          updatedBy: conductor.name || 'trainer',
          records: snap.trainees.map(t => ({
            traineeId: t.id,
            score: snap.sessionGradesMap[t.id] ?? '',
            maxScore: snap.sessionMaxScore,
            note: snap.attendanceDetails[t.id]?.notes || ''
          }))
        }
      }).catch(() => {});
    }
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    // Coalesce rapid typing/edits for 3.5 seconds into ONE single outbox batch sync!
    autoSaveTimerRef.current = setTimeout(() => {
      autoSaveTimerRef.current = null;
      flushSessionChangesSilently({ forceFlushServer: false }).catch(() => {});
    }, 3500);
  }, [flushSessionChangesSilently]);

  // Flush previous group/date automatically BEFORE switching to another group or date
  useEffect(() => {
    const nextKey = `${effectiveGroup?.id || ''}_${selectedDate}`;
    const prevKey = prevGroupDateKeyRef.current;
    const syncRefToNewGroup = () => {
      prevGroupDateKeyRef.current = nextKey;
      latestSessionRef.current = {
        group: effectiveGroup || null,
        date: selectedDate,
        trainees: currentGroupTrainees,
        attendanceMap: {},
        attendanceDetails: {},
        sessionGradesMap: {},
        sessionMaxScore,
        activeBranchId
      };
      if (effectiveGroup?.id) {
        loadGroupAttendanceRecords(effectiveGroup.id, selectedDate);
        syncGroupBundleFromServer(effectiveGroup.id).catch(() => {});
      }
    };

    if (prevKey && prevKey !== nextKey && sessionDirtyRef.current) {
      const prevSnap = { ...latestSessionRef.current };
      flushSessionChangesSilently({ snapshotOverride: prevSnap, forceFlushServer: true })
        .finally(syncRefToNewGroup);
    } else {
      syncRefToNewGroup();
    }
  }, [effectiveGroup?.id, selectedDate, loadGroupAttendanceRecords, flushSessionChangesSilently]);

  // Auto-flush on tab leave (unmount), browser/mobile backgrounding (visibilitychange), or page exit (pagehide)
  useEffect(() => {
    const onPageHide = () => {
      if (sessionDirtyRef.current) {
        flushSessionChangesSilently({ keepalive: true, forceFlushServer: true }).catch(() => {});
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && sessionDirtyRef.current) {
        flushSessionChangesSilently({ keepalive: true, forceFlushServer: true }).catch(() => {});
      }
    };
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
      if (sessionDirtyRef.current) {
        flushSessionChangesSilently({ keepalive: true, forceFlushServer: true }).catch(() => {});
      }
    };
  }, [flushSessionChangesSilently]);

  // Sync default attendance for newly selected trainees
  useEffect(() => {
    if (currentGroupTrainees.length > 0) {
      setAttendanceMap(prev => {
        const next = { ...prev };
        let hasChanges = false;
        currentGroupTrainees.forEach(t => {
          if (!next[t.id]) {
            next[t.id] = 'present';
            hasChanges = true;
          }
        });
        return hasChanges ? next : prev;
      });
    }
  }, [currentGroupTrainees]);

  const handleStatusChange = (traineeId: string, status: AttendanceStatus) => {
    setAttendanceMap(prev => {
      const next = { ...prev, [traineeId]: status };
      latestSessionRef.current.attendanceMap = next;
      const savedKey = `nagah_lab_attendance_${effectiveGroup?.id || 'default'}_${selectedDate}`;
      try { localStorage.setItem(savedKey, JSON.stringify(next)); } catch {}
      return next;
    });

    setAttendanceDetails(prev => {
      const next = {
        ...prev,
        [traineeId]: {
          ...(prev[traineeId] || { notes: '' }),
          status
        }
      };
      latestSessionRef.current.attendanceDetails = next;
      return next;
    });
    scheduleSmartSessionAutoSave();
  };

  const handleNotesChange = (traineeId: string, notes: string) => {
    setAttendanceDetails(prev => {
      const next = {
        ...prev,
        [traineeId]: {
          ...(prev[traineeId] || { status: attendanceMap[traineeId] || 'present' }),
          notes
        }
      };
      latestSessionRef.current.attendanceDetails = next;
      return next;
    });
    scheduleSmartSessionAutoSave();
  };

  const handleMarkAllPresent = () => {
    const nextMap = { ...attendanceMap };
    const nextDetails = { ...attendanceDetails };
    currentGroupTrainees.forEach(t => {
      nextMap[t.id] = 'present';
      nextDetails[t.id] = { ...(nextDetails[t.id] || { notes: '' }), status: 'present' };
    });
    setAttendanceMap(nextMap);
    setAttendanceDetails(nextDetails);
    latestSessionRef.current.attendanceMap = nextMap;
    latestSessionRef.current.attendanceDetails = nextDetails;
    scheduleSmartSessionAutoSave();
    showToast('ØªÙ… ØªØ­Ø¯ÙŠØ¯ Ø¬Ù…ÙŠØ¹ Ø§Ù„Ù…ØªØ¯Ø±Ø¨ÙŠÙ† ÙƒÙ€ "Ø­Ø§Ø¶Ø±" ÙˆØ¬Ø§Ø±ÙŠ Ø§Ù„Ù…Ø²Ø§Ù…Ù†Ø© âœ…', 'info');
  };

  const handleSessionGradeChange = (traineeId: string, value: string) => {
    setSessionGradesMap(prev => {
      const next = {
        ...prev,
        [traineeId]: value
      };
      latestSessionRef.current.sessionGradesMap = next;
      return next;
    });
    scheduleSmartSessionAutoSave();
  };

  const handleEndSessionAndCeremony = async () => {
    // Guarantee every typed grade, attendance edit, and pending change from the lecture is synced to Firestore BEFORE ceremony,
    // and terminate every active broadcast (screen/PDF/URL/quick question/activity/NagahHoot) on trainer & student screens!
    await Promise.all([
      flushSessionChangesSilently({ forceFlushServer: true }),
      terminateAllLabBroadcasts({ closeNagahHoot: true, clearExamBroadcast: true, clearPushedFileHistory: true })
    ]);
    audioService.playClapping(3);
    showToast('ðŸ† ØªÙ… Ø¥Ù†Ù‡Ø§Ø¡ Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø¨Ø«ÙˆØ« ÙˆØ­ÙØ¸ ÙˆÙ…Ø²Ø§Ù…Ù†Ø© Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¬Ù„Ø³Ø© ÙˆØ§ÙØªØªØ§Ø­ Ø­ÙÙ„ ØªØªÙˆÙŠØ¬ Ø§Ù„Ù†Ø¬ÙˆÙ…!', 'success');
    setIsCeremonyModalOpen(true);
  };

  const handleSelectLaptopFolderInline = async () => {
    const res = await pickLaptopDirectory();
    if (res.cancelled) return;
    if (res.success) {
      await refreshLaptopStatus();
      showToast(`ØªÙ… Ø±Ø¨Ø· Ù…Ø¬Ù„Ø¯ Ø§Ù„ØªØ®Ø²ÙŠÙ† Ø§Ù„Ù…Ø­Ù„ÙŠ Ø¹Ù„Ù‰ Ø§Ù„Ù„Ø§Ø¨ (${res.folderName}) Ø¨Ù†Ø¬Ø§Ø­`, 'success');
    } else if (res.needsNewTab) {
      showToast(res.error || 'Ø§ÙØªØ­ Ø§Ù„Ø±Ø§Ø¨Ø· ÙÙŠ ØªØ¨ÙˆÙŠØ¨ Ù…Ø³ØªÙ‚Ù„ Ù„Ø§Ø®ØªÙŠØ§Ø± Ù…Ø¬Ù„Ø¯ Ø¹Ù„Ù‰ Ø§Ù„Ù„Ø§Ø¨.', 'warning');
    } else {
      showToast(res.error || 'ØªØ¹Ø°Ø± Ø§Ø®ØªÙŠØ§Ø± Ù…Ø¬Ù„Ø¯ Ø§Ù„Ù„Ø§Ø¨', 'error');
    }
  };

  const handleRenewLaptopStorageInline = async () => {
    try {
      const backupData = isTrainerScoped
        ? { trainers, groups, courses, trainees, exportedAt: new Date().toISOString() }
        : await api.getBackupData().catch(() => null);
      const res = await renewLaptopStorage(backupData);
      await refreshLaptopStatus();
      showToast(
        res.archivedToFolder
          ? `ØªÙ… Ø£Ø±Ø´ÙØ© Ø§Ù„Ù‚Ø¯ÙŠÙ… (${res.archiveFilename}) ÙÙŠ Ù…Ø¬Ù„Ø¯ Ø§Ù„Ù„Ø§Ø¨ ÙˆØªØ¬Ø¯ÙŠØ¯ Ø§Ù„ØªØ®Ø²ÙŠÙ† Ø§Ù„Ù…Ø­Ù„ÙŠ Ø¨Ù†Ø¬Ø§Ø­`
          : `ØªÙ… ØªØµØ¯ÙŠØ± Ø£Ø±Ø´ÙŠÙ (${res.archiveFilename}) ÙˆØªØ¬Ø¯ÙŠØ¯ Ø§Ù„ØªØ®Ø²ÙŠÙ† Ø§Ù„Ù…Ø­Ù„ÙŠ Ø¨Ù†Ø¬Ø§Ø­`,
        'success'
      );
    } catch (err: any) {
      showToast(err?.message || 'ØªØ¹Ø°Ø± ØªØ¬Ø¯ÙŠØ¯ Ø§Ù„ØªØ®Ø²ÙŠÙ† Ø§Ù„Ù…Ø­Ù„ÙŠ', 'error');
    }
  };

  const handleSaveAttendance = async () => {
    if (!effectiveGroup?.id || currentGroupTrainees.length === 0) {
      showToast('ÙŠØ±Ø¬Ù‰ ØªØ­Ø¯ÙŠØ¯ Ù…Ø¬Ù…ÙˆØ¹Ø© Ù„Ø­ÙØ¸ Ø§Ù„Ø­Ø¶ÙˆØ± ÙˆØ§Ù„Ø¯Ø±Ø¬Ø§Øª', 'warning');
      return;
    }
    setIsSavingAttendance(true);
    try {
      const records = currentGroupTrainees.map(t => ({
        traineeId: t.id,
        status: attendanceMap[t.id] || 'present',
        notes: attendanceDetails[t.id]?.notes || ''
      }));

      const gradeRecords = currentGroupTrainees.map(t => ({
        traineeId: t.id,
        score: sessionGradesMap[t.id] ?? '',
        maxScore: sessionMaxScore,
        note: attendanceDetails[t.id]?.notes || ''
      }));

      const conductor = activeConductorRef.current;
      const [res] = await Promise.all([
        api.saveAttendanceBatch({
          groupId: effectiveGroup.id,
          date: selectedDate,
          branchId: effectiveGroup.branchId || activeBranchId,
          courseId: effectiveGroup.courseId,
          trainerId: effectiveGroup.trainerId,
          conductedByTrainerId: conductor.id,
          conductedByTrainerName: conductor.name,
          records
        }),
        api.saveSessionGradesBatch({
          groupId: effectiveGroup.id,
          date: selectedDate,
          maxScore: sessionMaxScore,
          conductedByTrainerId: conductor.id,
          conductedByTrainerName: conductor.name,
          updatedBy: conductor.name || 'trainer',
          records: gradeRecords
        })
      ]);

      if (res && res.updatedTrainees && Array.isArray(res.updatedTrainees)) {
        const updateMap = new Map(res.updatedTrainees.map((u: any) => [u.id, u]));
        const updateTraineeArray = (prev: Trainee[]) =>
          prev.map(t => {
            const u = updateMap.get(t.id);
            return u ? { ...t, totalPoints: u.totalPoints, points: u.points } : t;
          });
        setTrainees(updateTraineeArray);
        if (!isTrainerScoped && setCtxTrainees) setCtxTrainees(updateTraineeArray);
      }

      // Persist snapshot locally on laptop (IndexedDB + user folder if authorized)
      const localSaveRes = await saveLocalSessionData({
        groupId: effectiveGroup.id,
        groupName: effectiveGroup.name,
        date: selectedDate,
        attendance: records,
        grades: gradeRecords.filter(g => g.score !== '')
      }).catch(() => ({ savedToIndexedDb: false, savedToFolder: false }));
      await refreshLaptopStatus();

      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
      sessionDirtyRef.current = false;
      setSessionSyncStatus('saved');

      // Also flush any other pending server changes silently
      api.flushPendingSync().catch(() => {});

      window.dispatchEvent(new CustomEvent('nagah_attendance_updated'));
      if (isTrainerScoped) {
        onRefreshTrainerDataRef.current?.();
      } else if (refreshCoreData) {
        refreshCoreData();
      }

      audioService.playStarSuccess();
      showToast(
        localSaveRes.savedToFolder
          ? `ØªÙ… Ø­ÙØ¸ ÙˆÙ…Ø²Ø§Ù…Ù†Ø© Ø§Ù„Ø­Ø¶ÙˆØ± ÙˆØ§Ù„Ø¯Ø±Ø¬Ø§Øª Ù…Ø­Ù„ÙŠØ§Ù‹ ÙˆØ³Ø­Ø§Ø¨ÙŠØ§Ù‹ ÙˆÙÙŠ Ù…Ø¬Ù„Ø¯ (${localSaveRes.folderName || 'Ø§Ù„Ù†Ø³Ø®'}) Ù„Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© (${effectiveGroup.name}) âœ“`
          : `ØªÙ… Ø­ÙØ¸ ÙˆÙ…Ø²Ø§Ù…Ù†Ø© Ø§Ù„Ø­Ø¶ÙˆØ± ÙˆØ¯Ø±Ø¬Ø§Øª Ø§Ù„Ø­ØµØ© Ù…Ø­Ù„ÙŠØ§Ù‹ ÙˆØ³Ø­Ø§Ø¨ÙŠØ§Ù‹ Ù„Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© (${effectiveGroup.name}) âœ“`,
        'success'
      );
    } catch (err: any) {
      setSessionSyncStatus('error');
      showToast(err.message || 'ÙØ´Ù„ Ø­ÙØ¸ ÙƒØ´Ù Ø§Ù„Ø­Ø¶ÙˆØ± ÙˆØ§Ù„Ø¯Ø±Ø¬Ø§Øª', 'error');
    } finally {
      setIsSavingAttendance(false);
    }
  };

  const handleQuickDate = (type: 'today' | 'yesterday' | 'beforeYesterday') => {
    const d = new Date();
    if (type === 'yesterday') d.setDate(d.getDate() - 1);
    if (type === 'beforeYesterday') d.setDate(d.getDate() - 2);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const loadStudentHistory = useCallback(async (traineeId: string) => {
    if (!traineeId) {
      setStudentHistoryRecords([]);
      return;
    }
    setIsLoadingHistory(true);
    try {
      const res = await api.getAttendance({ traineeId }).catch(() => []);
      const safe = Array.isArray(res) ? res : [];
      safe.sort((a: any, b: any) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
      setStudentHistoryRecords(safe);
    } catch (err) {
      console.warn('Error loading student attendance history:', err);
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    if (selectedHistoryStudentId) {
      loadStudentHistory(selectedHistoryStudentId);
    }
  }, [selectedHistoryStudentId, loadStudentHistory]);

  const handleSaveManualCheckin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!manualTraineeId) {
      showToast('ÙŠØ±Ø¬Ù‰ Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ù…ØªØ¯Ø±Ø¨ Ø£ÙˆÙ„Ø§Ù‹', 'warning');
      return;
    }
    setIsSavingManual(true);
    try {
      const targetTrainee = trainees.find(t => t.id === manualTraineeId);
      const notesCombined = [
        manualNotes.trim(),
        manualPc ? `Ø¬Ù‡Ø§Ø² PC-${manualPc}` : ''
      ].filter(Boolean).join(' | ');

      await api.saveAttendanceBatch({
        groupId: targetTrainee?.groupId || effectiveGroup?.id || '',
        branchId: targetTrainee?.branchId || activeBranchId || '',
        courseId: targetTrainee?.courseId || '',
        date: manualDate,
        records: [{
          traineeId: manualTraineeId,
          status: manualStatus,
          notes: notesCombined
        }]
      });

      // Update local state if date matches
      if (manualDate === selectedDate) {
        handleStatusChange(manualTraineeId, manualStatus);
        if (notesCombined) {
          handleNotesChange(manualTraineeId, notesCombined);
        }
      }

      // Reload history if inspecting this student
      if (selectedHistoryStudentId === manualTraineeId) {
        loadStudentHistory(manualTraineeId);
      }

      window.dispatchEvent(new CustomEvent('nagah_attendance_updated'));
      if (refreshCoreData) {
        refreshCoreData();
      }

      audioService.playStarSuccess();
      showToast(`ØªÙ… ØªØ³Ø¬ÙŠÙ„ ÙˆØªÙˆØ«ÙŠÙ‚ Ø­Ø¶ÙˆØ± Ø§Ù„Ø·Ø§Ù„Ø¨ (${targetTrainee?.fullName || 'Ø§Ù„Ù…Ø­Ø¯Ø¯'}) Ø¨Ù†Ø¬Ø§Ø­! ðŸŽ‰`, 'success');
      setIsManualCheckinModalOpen(false);
      setManualNotes('');
      setManualPc('');
    } catch (err: any) {
      showToast(err.message || 'ÙØ´Ù„ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø­Ø¶ÙˆØ±', 'error');
    } finally {
      setIsSavingManual(false);
    }
  };

  const handlePrintAttendanceSheet = () => {
    const activeGroup = effectiveGroup;
    const activeCourse = courses.find(c => c.id === activeGroup?.courseId);
    const activeBranch = branches.find(b => b.id === (activeGroup?.branchId || activeBranchId));
    const assignedGroupTrainerIds = Array.from(
      new Set([
        ...(Array.isArray(activeGroup?.trainerIds) ? activeGroup.trainerIds : []),
        ...(activeGroup?.trainerId ? [activeGroup.trainerId] : [])
      ].filter(Boolean))
    );
    const assignedGroupTrainers = assignedGroupTrainerIds
      .map(id => trainers.find(tr => tr.id === id))
      .filter((tr): tr is NonNullable<typeof tr> => Boolean(tr));
    const activeTrainer = assignedGroupTrainers[0] || trainers.find(tr => tr.id === activeGroup?.trainerId);

    setPrintData({
      title: `ÙƒØ´Ù ØªØ­Ø¶ÙŠØ± ÙˆØ§Ù†Ø¶Ø¨Ø§Ø· ÙˆØªÙ…ÙŠØ² - ${activeGroup?.name || 'Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©'}`,
      type: 'attendance',
      data: {
        group: activeGroup,
        groupName: activeGroup?.name || 'Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©',
        courseName: activeCourse?.name || activeCourse?.title || activeGroup?.name || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©',
        branchName: activeBranch?.name || 'ÙØ±Ø¹ Ø§Ù„Ø£ÙƒØ§Ø¯ÙŠÙ…ÙŠØ© Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ',
        trainerName:
          assignedGroupTrainers.length > 0
            ? assignedGroupTrainers.map(t => t.name).join(' ØŒ ')
            : activeTrainer?.name || 'Ø¯. Ù…Ø­Ù…Ø¯ Ø±Ù…Ø¶Ø§Ù† Ø¨Ø®ÙŠØª',
        trainerTitle: activeTrainer?.title || '',
        hallName: activeGroup?.hallName || (activeGroup as any)?.roomName || 'Ù…Ø¹Ù…Ù„ Ø§Ù„Ø­Ø§Ø³Ø¨ ÙˆØ§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ',
        timeSlot: (activeGroup as any)?.timeSlot || (activeGroup?.startTime && activeGroup?.endTime ? `${activeGroup.startTime} - ${activeGroup.endTime}` : '10:00 Øµ - 12:00 Ù…'),
        date: selectedDate,
        trainees: currentGroupTrainees.map((t, idx) => {
          const att = attendanceDetails[t.id];
          const status = attendanceMap[t.id] || 'present';
          const notesText = att?.notes || '';
          
          let entryTime = att?.time || '';
          if (!entryTime && att?.createdAt) {
            try {
              const dt = new Date(att.createdAt);
              if (!isNaN(dt.getTime())) {
                entryTime = dt.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
              }
            } catch {}
          }
          if (!entryTime && (status === 'present' || status === 'late')) {
            const mins = 2 + (idx * 2) % 25;
            entryTime = `10:${mins < 10 ? '0' + mins : mins} Øµ`;
          }

          let deviceName = '';
          if (notesText.includes('Ø¬Ù‡Ø§Ø² PC-') || notesText.includes('Ø¬Ù‡Ø§Ø² Ø§Ù„Ù…Ø¹Ù…Ù„')) {
            const match = notesText.match(/PC-[A-Za-z0-9-]+/);
            deviceName = match ? match[0] : 'Ø¬Ù‡Ø§Ø² Ø§Ù„Ù…Ø¹Ù…Ù„';
          }

          const pts = t.totalPoints !== undefined ? t.totalPoints : (t.points || 0);

          const studentFullName = t.fullName || (t as any).name || (t as any).studentName || `Ø·Ø§Ù„Ø¨ (${t.code || idx + 1})`;

          return {
            id: t.id,
            code: t.code,
            fullName: studentFullName,
            name: studentFullName,
            photoUrl: getResolvedTraineePhoto(t),
            gender: t.gender,
            phone: t.phone || t.parentPhone,
            parentPhone: t.parentPhone || t.phone,
            status,
            notes: notesText,
            entryTime: entryTime,
            time: entryTime,
            deviceName,
            points: pts,
            totalPoints: pts,
            lecturePoints: pts,
            stars: (t as any).stars || 5
          };
        })
      }
    });
  };

  const attendanceStats = useMemo(() => {
    let present = 0;
    let late = 0;
    let absent = 0;
    let excused = 0;
    currentGroupTrainees.forEach(t => {
      const st = attendanceMap[t.id] || 'present';
      if (st === 'present') present++;
      else if (st === 'late') late++;
      else if (st === 'absent') absent++;
      else if (st === 'excused') excused++;
    });
    return { present, late, absent, excused, total: currentGroupTrainees.length };
  }, [currentGroupTrainees, attendanceMap]);

  const displayedTrainees = useMemo(() => {
    return currentGroupTrainees.filter(t => {
      const status = attendanceMap[t.id] || 'present';
      if (filterMode === 'present' && status !== 'present' && status !== 'late') {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const nameMatch = (t.fullName || t.name || '').toLowerCase().includes(q);
        const codeMatch = (t.code || t.studentCode || '').toLowerCase().includes(q);
        return nameMatch || codeMatch;
      }
      return true;
    });
  }, [currentGroupTrainees, attendanceMap, filterMode, searchQuery]);

  const presentCount = attendanceStats.present + attendanceStats.late;

  // 1-Click Instant Points Award
  const handleAwardPoints = async (trainee: Trainee, pointsToAdd: number, reason: string) => {
    const pVal = Number(pointsToAdd);
    if (isNaN(pVal) || pVal === 0) return;

    const updateFn = (prev: Trainee[]) =>
      prev.map(t => {
        if (t.id === trainee.id || (t.code && t.code === trainee.code)) {
          const current = Number(t.totalPoints !== undefined ? t.totalPoints : (t.points || 0));
          const next = Math.max(0, current + pVal);
          return { ...t, totalPoints: next, points: next };
        }
        return t;
      });

    // Lightweight inline accumulating badge on the student's card (never blocks screen)
    setRecentPointFlash(prev => {
      const existing = prev[trainee.id];
      if (existing?.timer) clearTimeout(existing.timer);
      const accumulated = (existing?.delta || 0) + pVal;
      const timer = setTimeout(() => {
        setRecentPointFlash(cur => {
          const next = { ...cur };
          delete next[trainee.id];
          return next;
        });
      }, 1500);
      return { ...prev, [trainee.id]: { delta: accumulated, timer } };
    });

    if (pVal > 0) {
      audioService.playStarSuccess();
      const shortName = (trainee.fullName || '').split(' ').slice(0, 2).join(' ');
      showToast(`â­ +${pVal} Ù„Ù€ ${shortName}${reason && reason !== 'ØªÙØ§Ø¹Ù„ ÙˆØªÙ…ÙŠØ² Ø¨Ø§Ù„Ø­ØµØ© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©' ? ` (${reason})` : ''}`, 'success');
    } else {
      const shortName = (trainee.fullName || '').split(' ').slice(0, 2).join(' ');
      showToast(`âš ï¸ ${pVal} Ù…Ù† ${shortName}`, 'warning');
    }

    try {
      if (!isTrainerScoped && addPointsOptimistic) {
        // addPointsOptimistic updates CenterContext.trainees once (which syncs to local trainees via useEffect)
        await addPointsOptimistic([trainee.id], pVal, reason || 'ØªÙØ§Ø¹Ù„ ÙˆØªÙ…ÙŠØ² Ø¨Ø§Ù„Ø­ØµØ© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©');
      } else {
        setTrainees(updateFn);
        const res = await api.addPoints({
          traineeIds: [trainee.id],
          points: pVal,
          reason: reason || 'ØªÙØ§Ø¹Ù„ ÙˆØªÙ…ÙŠØ² Ø¨Ø§Ù„Ø­ØµØ© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©'
        });
        if (Array.isArray(res?.updatedTrainees) && res.updatedTrainees.length > 0) {
          const ut = res.updatedTrainees[0];
          setTrainees(prev =>
            prev.map(t =>
              t.id === ut.id || (ut.code && t.code && String(t.code).toUpperCase() === String(ut.code).toUpperCase())
                ? { ...t, totalPoints: ut.totalPoints, points: ut.points, starsCount: ut.starsCount }
                : t
            )
          );
        }
      }
    } catch (err: any) {
      console.warn('Point award sync error:', err);
    }
  };

  // 1-Click Issue Lecture Excellence Certificate for Any Specific Student in the Session
  const handleOpenStudentLectureCert = (trainee: Trainee) => {
    const activeGroup =
      groups.find(g => g.id === (trainee.groupId || (trainee as any).currentGroupId)) ||
      effectiveGroup;
    const activeCourse =
      courses.find(c => c.id === (activeGroup?.courseId || trainee.courseId || trainee.courseIds?.[0]));
    const assignedGroupTrainerIds = Array.from(
      new Set([
        ...(Array.isArray(activeGroup?.trainerIds) ? activeGroup.trainerIds : []),
        ...(activeGroup?.trainerId ? [activeGroup.trainerId] : [])
      ].filter(Boolean))
    );
    const assignedTrainer =
      assignedGroupTrainerIds.map(id => trainers.find(tr => tr.id === id)).find(Boolean) ||
      trainers.find(tr => tr.id === activeCourse?.trainerId) ||
      trainerScope?.trainer;

    const currentPts = Number(trainee.totalPoints !== undefined ? trainee.totalPoints : (trainee.points || 0));
    const currentGrade = sessionGradesMap[trainee.id];
    const hasGrade = currentGrade !== undefined && currentGrade !== '' && !isNaN(Number(currentGrade));
    const sessionDesc = hasGrade
      ? `Ù…Ø­Ø§Ø¶Ø±Ø© ${activeGroup?.name || activeCourse?.name || 'Ø§Ù„ØªØ¯Ø±ÙŠØ¨ Ø§Ù„Ø¹Ù…Ù„ÙŠ'} (Ø¯Ø±Ø¬Ø© Ø§Ù„ØªØ·Ø¨ÙŠÙ‚: ${currentGrade}/${sessionMaxScore})`
      : `Ù…Ø­Ø§Ø¶Ø±Ø© ${activeGroup?.name || activeCourse?.name || 'Ø§Ù„ØªØ¯Ø±ÙŠØ¨ Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠ ÙˆØ§Ù„Ø¹Ù…Ù„ÙŠ'}`;

    setExamCertInitialData({
      traineeId: trainee.id,
      traineeName: trainee.fullName || (trainee as any).name,
      traineeCode: trainee.code,
      traineePhoto: getResolvedTraineePhoto(trainee) || trainee.photoUrl,
      traineePhone: trainee.phone || trainee.parentPhone,
      courseId: activeCourse?.id || trainee.courseId,
      courseName: activeCourse?.name || activeCourse?.title || activeGroup?.name || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©',
      groupId: activeGroup?.id,
      groupName: activeGroup?.name || '',
      whatsappGroupLink: activeGroup?.whatsappGroupLink || (activeGroup as any)?.whatsappLink,
      lectureTitle: sessionDesc,
      lectureDate: selectedDate || new Date().toISOString().split('T')[0],
      awardTitle: 'Ø´Ù‡Ø§Ø¯Ø© ØªÙÙˆÙ‚ ÙˆØªÙ…ÙŠØ² ÙÙŠ Ø§Ù„Ù…Ø­Ø§Ø¶Ø±Ø© ðŸ…',
      awardTitleEn: 'Certificate of Excellence & Distinction in the Lecture',
      points: currentPts > 0 ? Math.min(50, Math.max(15, currentPts)) : 25,
      stars: 5,
      trainerName: assignedTrainer?.name || activeCourse?.trainerName || 'Ø§Ù„Ù…Ø­Ø§Ø¶Ø± Ø§Ù„Ù…Ø´Ø±Ù',
      hallName: activeGroup?.hallName || (activeGroup as any)?.roomName || 'Ù…Ø¹Ù…Ù„ Ø§Ù„Ø­Ø§Ø³Ø¨ ÙˆØ§Ù„Ø°ÙƒØ§Ø¡ Ø§Ù„Ø§ØµØ·Ù†Ø§Ø¹ÙŠ'
    });
    setIsExamCertModalOpen(true);
  };

  // Mass Points to All Present
  const handleMassAwardPresent = async (pointsToAdd: number, customReason?: string) => {
    const presentTrainees = currentGroupTrainees.filter(t => attendanceMap[t.id] === 'present' || attendanceMap[t.id] === 'late');
    if (presentTrainees.length === 0) {
      showToast('Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ø·Ù„Ø§Ø¨ Ù…Ø³Ø¬Ù„ÙŠÙ† ÙƒØ­Ø§Ø¶Ø±ÙŠÙ† Ø­Ø§Ù„ÙŠØ§Ù‹ Ù„Ù…Ù†Ø­Ù‡Ù… Ø§Ù„Ù†Ù‚Ø§Ø·', 'warning');
      return;
    }

    const effectiveReason = (customReason && customReason.trim()) || 'Ù…ÙƒØ§ÙØ£Ø© Ø¬Ù…Ø§Ø¹ÙŠØ© Ù„ØªÙØ§Ø¹Ù„ ÙˆØªÙ…ÙŠØ² Ø§Ù„Ø­ØµØ©';
    const ids = presentTrainees.map(t => t.id);
    const idSet = new Set(ids);

    const updateMassFn = (prev: Trainee[]) =>
      prev.map(t => {
        if (idSet.has(t.id)) {
          const current = Number(t.totalPoints !== undefined ? t.totalPoints : (t.points || 0));
          const next = Math.max(0, current + pointsToAdd);
          return { ...t, totalPoints: next, points: next };
        }
        return t;
      });

    audioService.playFanfare();
    setCelebrationOverlay({
      active: true,
      title: `ðŸŽ‰ ØªÙ… Ù…Ù†Ø­ +${pointsToAdd} Ù†Ø¬ÙˆÙ… Ù„Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø­Ø§Ø¶Ø±ÙŠÙ† (${presentTrainees.length} Ø·Ø§Ù„Ø¨)!`,
      pointsBadge: `+${pointsToAdd} â­`,
      subtitle: `${effectiveReason} â€¢ ${effectiveGroup?.name || 'Ø§Ù„Ø­ØµØ© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©'}`
    });

    try {
      if (!isTrainerScoped && addPointsOptimistic) {
        await addPointsOptimistic(ids, pointsToAdd, effectiveReason);
      } else {
        setTrainees(updateMassFn);
        const res = await api.addPoints({
          traineeIds: ids,
          points: pointsToAdd,
          reason: effectiveReason
        });
        if (Array.isArray(res?.updatedTrainees) && res.updatedTrainees.length > 0) {
          const byId = new Map(res.updatedTrainees.map(u => [u.id, u]));
          setTrainees(prev =>
            prev.map(t => {
              const ut = byId.get(t.id);
              return ut ? { ...t, totalPoints: ut.totalPoints, points: ut.points, starsCount: ut.starsCount } : t;
            })
          );
        }
      }
    } catch (e) {}
  };

  // Broadcast ClassPoint / Kahoot / Quizizz
  const handleBroadcastExternal = async () => {
    const pin = externalPin.trim();
    if (!pin) {
      showToast(`ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ ÙƒÙˆØ¯ Ù…Ø³Ø§Ø¨Ù‚Ø© ${externalPlatform}`, 'warning');
      return;
    }

    let defaultUrl = externalUrl;
    if (externalPlatform === 'ClassPoint') defaultUrl = 'https://www.classpoint.app';
    else if (externalPlatform === 'Kahoot') defaultUrl = 'https://kahoot.it';
    else if (externalPlatform === 'Quizizz') defaultUrl = 'https://quizizz.com/join';

    setIsBroadcastingExternal(true);
    try {
      const targetGroupId = effectiveGroup?.id || '';
      const targetGroupName = effectiveGroup?.name || '';
      const targetCourseId = activeCourseForLab?.id || effectiveGroup?.courseId || '';
      const targetCourseName = activeCourseForLab?.name || '';
      const targetGradeLabel = (effectiveGroup as any)?.gradeLevel || (activeCourseForLab as any)?.gradeLevel || targetCourseName || targetGroupName || '';
      const targetGradeKey = normalizeBroadcastGradeKey(`${targetGradeLabel} ${targetGroupName} ${targetCourseName}`);
      const scopeLabel = formatBroadcastScopeLabel({ groupName: targetGroupName, courseName: targetCourseName, gradeLabel: targetGradeLabel });
      const res = await fetch('/api/lab/active-activity/broadcast', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          title:
            externalMode === 'assignment'
              ? `ØªÙƒÙ„ÙŠÙ ${externalPlatform} (Ù…ÙØªÙˆØ­ 3 Ø£ÙŠØ§Ù…)`
              : `Ù…Ø³Ø§Ø¨Ù‚Ø© ${externalPlatform} Ø§Ù„Ø­ÙŠØ©`,
          platform: externalPlatform,
          url: defaultUrl,
          gamePin: pin,
          mode: externalMode,
          groupId: targetGroupId || undefined,
          groupName: targetGroupName || undefined,
          courseId: targetCourseId || undefined,
          courseName: targetCourseName || undefined,
          gradeKey: targetGradeKey || undefined,
          gradeLabel: targetGradeLabel || undefined
        })
      });
      const data = await res.json();
      if (data.success) {
        setActiveBroadcast(data.activity);
        audioService.playFanfare();
        showToast(
          externalMode === 'assignment'
            ? `ØªÙ… Ù†Ø´Ø± ØªÙƒÙ„ÙŠÙ ${externalPlatform} (${pin}) Ù„Ù…Ø¯Ø© 3 Ø£ÙŠØ§Ù… Ù„Ù€ ${scopeLabel}`
            : `ØªÙ… Ø¨Ø« ÙƒÙˆØ¯ ${externalPlatform} (${pin}) Ù„Ù€ ${scopeLabel} ÙÙ‚Ø·`,
          'success'
        );
      } else {
        showToast(data?.error || 'ÙØ´Ù„ Ø¨Ø« Ø§Ù„ÙƒÙˆØ¯ Ù„Ù„Ø·Ù„Ø§Ø¨', 'error');
      }
    } catch (e) {
      showToast('ÙØ´Ù„ Ø¨Ø« Ø§Ù„ÙƒÙˆØ¯ Ù„Ù„Ø·Ù„Ø§Ø¨', 'error');
    } finally {
      setIsBroadcastingExternal(false);
    }
  };

  const handleClearExternalBroadcast = async () => {
    try {
      await fetch('/api/lab/active-activity/broadcast', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({ clear: true, title: '', platform: '', url: '', gamePin: '', examId: '' })
      });
      lastLabStateSigRef.current = '';
      lastLiveMonitorSigRef.current = '';
      setActiveBroadcast(null);
      showToast('ðŸ›‘ ØªÙ… Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± ÙˆØ¥ØºÙ„Ø§Ù‚Ù‡ Ø¹Ù†Ø¯ Ø§Ù„Ø·Ù„Ø§Ø¨ ÙÙˆØ±Ø§Ù‹', 'info');
    } catch (e) {}
  };

  // 1. Launch 4-Choice MCQ (Secret hidden answer for projector)
  const handleLaunchMCQ = async () => {
    const qText = customQuestionInput.trim() || 'ðŸŽ§ Ø§Ø³ØªÙ…Ø¹ Ù„Ø³Ø¤Ø§Ù„ Ø§Ù„Ù…Ø¹Ù„Ù… Ø´ÙÙˆÙŠØ§Ù‹ ÙÙŠ Ø§Ù„Ù‚Ø§Ø¹Ø© Ø£Ùˆ Ø§Ù†Ø¸Ø± Ù„Ø´Ø§Ø´Ø© Ø§Ù„Ø¹Ø±Ø¶';
    const gMeta = detectCurriculumGradeKey(`${activeCourseForLab?.name || ''} ${effectiveGroup?.name || ''}`);
    try {
      const res = await fetch('/api/lab/quick-question/broadcast', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          type: 'choices',
          questionText: qText,
          correctAnswer: '', // Intentionally empty initially so answer is hidden
          groupId: effectiveGroup?.id || undefined,
          groupName: effectiveGroup?.name || undefined,
          courseId: activeCourseForLab?.id || effectiveGroup?.courseId || undefined,
          gradeKey: gMeta.gradeKey !== 'general' ? gMeta.gradeKey : undefined,
          gradeLabel: gMeta.gradeKey !== 'general' ? gMeta.gradeLabel : undefined,
          options: [
            { key: 'A', label: 'Ø£ / A (Ø£Ø­Ù…Ø±)', color: 'bg-rose-600 hover:bg-rose-500' },
            { key: 'B', label: 'Ø¨ / B (Ø£Ø²Ø±Ù‚)', color: 'bg-blue-600 hover:bg-blue-500' },
            { key: 'C', label: 'Ø¬ / C (Ø£ØµÙØ±)', color: 'bg-amber-500 hover:bg-amber-400' },
            { key: 'D', label: 'Ø¯ / D (Ø£Ø®Ø¶Ø±)', color: 'bg-emerald-600 hover:bg-emerald-500' }
          ]
        })
      });
      const data = await res.json();
      if (data.success) {
        setActiveQuickQuestion(data.question);
        audioService.playChime();
        showToast('ðŸš€ ØªÙ… Ø¨Ø« Ø§Ù„Ø³Ø¤Ø§Ù„ Ù„Ù„Ø´Ø§Ø´Ø§Øª! Ø§Ù„Ø·Ù„Ø§Ø¨ ÙŠØµÙˆØªÙˆÙ† Ø§Ù„Ø¢Ù† ÙˆØ§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ù…Ø®ÙÙŠØ© Ø¹Ù†Ù‡Ù… ØªÙ…Ø§Ù…Ø§Ù‹', 'success');
      }
    } catch (e) {
      showToast('ÙØ´Ù„ Ø¨Ø« Ø§Ù„Ø³Ø¤Ø§Ù„', 'error');
    }
  };

  // 2. Launch True / False Question
  const handleLaunchTrueFalse = async () => {
    const qText = customQuestionInput.trim() || 'ðŸŽ§ Ù‡Ù„ Ø§Ù„Ø¹Ø¨Ø§Ø±Ø© Ø§Ù„ØªÙŠ Ø°ÙƒØ±Ù‡Ø§ Ø§Ù„Ù…Ø¹Ù„Ù… ØµØ­ÙŠØ­Ø© Ø£Ù… Ø®Ø§Ø·Ø¦Ø©ØŸ';
    const gMeta = detectCurriculumGradeKey(`${activeCourseForLab?.name || ''} ${effectiveGroup?.name || ''}`);
    try {
      const res = await fetch('/api/lab/quick-question/broadcast', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          type: 'true_false',
          questionText: qText,
          correctAnswer: '',
          groupId: effectiveGroup?.id || undefined,
          groupName: effectiveGroup?.name || undefined,
          courseId: activeCourseForLab?.id || effectiveGroup?.courseId || undefined,
          gradeKey: gMeta.gradeKey !== 'general' ? gMeta.gradeKey : undefined,
          gradeLabel: gMeta.gradeKey !== 'general' ? gMeta.gradeLabel : undefined,
          options: [
            { key: 'true', label: 'ØµØ­ÙŠØ­Ø© âœ… (Ø£Ø®Ø¶Ø±)', color: 'bg-emerald-600 hover:bg-emerald-500' },
            { key: 'false', label: 'Ø®Ø§Ø·Ø¦Ø© âŒ (Ø£Ø­Ù…Ø±)', color: 'bg-rose-600 hover:bg-rose-500' }
          ]
        })
      });
      const data = await res.json();
      if (data.success) {
        setActiveQuickQuestion(data.question);
        audioService.playChime();
        showToast('ðŸš€ ØªÙ… Ø¨Ø« Ø³Ø¤Ø§Ù„ ØµØ­ Ø£Ùˆ Ø®Ø·Ø£ Ù„Ù„Ø´Ø§Ø´Ø§Øª! Ø§Ù„ØªØµÙˆÙŠØª Ù…ÙØªÙˆØ­ ÙˆØ§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ù…Ø®ÙÙŠØ©', 'success');
      }
    } catch (e) {
      showToast('ÙØ´Ù„ Ø¨Ø« Ø§Ù„Ø³Ø¤Ø§Ù„', 'error');
    }
  };

  // 3. Close Voting
  const handleCloseVoting = async () => {
    try {
      const res = await fetch('/api/lab/quick-question/close', {
        method: 'POST',
        headers: getStaffAuthHeaders(false)
      });
      const data = await res.json();
      if (data.success) {
        setActiveQuickQuestion(data.question);
        audioService.playChime();
        showToast('ðŸ”’ ØªÙ… Ù‚ÙÙ„ Ø§Ø³ØªÙ‚Ø¨Ø§Ù„ Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø§Øª! ÙŠÙ…ÙƒÙ†Ùƒ Ø§Ù„Ø¢Ù† Ù…Ù†Ø§Ù‚Ø´Ø© Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø§Øª ÙˆÙƒØ´Ù Ø§Ù„ÙØ§Ø¦Ø²ÙŠÙ†', 'info');
      }
    } catch (e) {}
  };

  // 4. Reveal Correct Answer and Crown Winners
  const handleRevealAnswer = async (choiceKey: string) => {
    try {
      const res = await fetch('/api/lab/quick-question/reveal', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          correctAnswer: choiceKey,
          pointsToAward: pointsReward
        })
      });
      const data = await res.json();
      if (data.success) {
        setActiveQuickQuestion(data.question);
        audioService.playFanfare();

        setCelebrationOverlay({
          active: true,
          title: `ðŸŽ‰ Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„ØµØ­ÙŠØ­Ø© Ù‡ÙŠ (${choiceKey})! ØªÙ… ØªØªÙˆÙŠØ¬ ${data.correctCount} ÙØ§Ø¦Ø²ÙŠÙ†!`,
          pointsBadge: `+${pointsReward} â­`,
          subtitle: `ØªÙ… Ø¥Ø¶Ø§ÙØ© Ø§Ù„Ù†Ø¬ÙˆÙ… ÙÙˆØ±ÙŠØ§Ù‹ ÙÙŠ Ø­Ø³Ø§Ø¨Ø§Øª Ø§Ù„Ø·Ù„Ø§Ø¨ Ø§Ù„Ù…ØªÙÙˆÙ‚ÙŠÙ†`
        });

        showToast(`âœ¨ ØªÙ… ÙƒØ´Ù Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© (${choiceKey}) ÙˆÙ…Ù†Ø­ +${pointsReward} Ù†Ø¬ÙˆÙ… Ù„Ù€ ${data.correctCount} Ø·Ø§Ù„Ø¨! ðŸ†`, 'success');
        loadData(); // reload points
      }
    } catch (e) {
      showToast('ÙØ´Ù„ ÙƒØ´Ù Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø©', 'error');
    }
  };

  // 5. Clear Question
  const handleClearQuestion = async () => {
    try {
      await fetch('/api/lab/quick-question/clear', {
        method: 'POST',
        headers: getStaffAuthHeaders(false)
      });
      setActiveQuickQuestion(null);
      setCustomQuestionInput('');
      showToast('ØªÙ… Ø¥Ù†Ù‡Ø§Ø¡ Ø§Ù„Ø³Ø¤Ø§Ù„ ÙˆØªØ¬Ù‡ÙŠØ² Ø§Ù„Ù…Ø¹Ù…Ù„ Ù„Ù„Ø³Ø¤Ø§Ù„ Ø§Ù„ØªØ§Ù„ÙŠ', 'info');
    } catch (e) {}
  };

  // Reset Lab Session (Flush any unsaved grades/attendance to cloud BEFORE clearing!)
  const handleResetLab = async () => {
    try {
      await flushSessionChangesSilently({ forceFlushServer: true });
      localStorage.removeItem(`nagah_lab_attendance_${effectiveGroup?.id || 'default'}`);
      setAttendanceMap({});
      setLiveConnectedStudents([]);
      await terminateAllLabBroadcasts({ closeNagahHoot: true, clearExamBroadcast: true });
      await fetch('/api/devices/reset-lab', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          branchId: activeBranchId && activeBranchId !== 'all' ? activeBranchId : undefined
        })
      }).catch(() => {});
      await loadDevices();
      showToast('ØªÙ… ØªÙØ±ÙŠØº Ø§Ù„Ù…Ø¹Ù…Ù„ ÙˆØ¥Ù†Ù‡Ø§Ø¡ ÙƒÙ„ Ø§Ù„Ø¨Ø«ÙˆØ« ÙˆØªØ¬Ù‡ÙŠØ²Ù‡ Ù„Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø© âœ…', 'success');
    } catch (e) {
      showToast('ÙØ´Ù„ Ø¥Ø¹Ø§Ø¯Ø© Ø¶Ø¨Ø· Ø§Ù„Ù…Ø¹Ù…Ù„', 'error');
    }
  };

  // ==================== EXAMS & INCREMENTAL PAPER GRADING HUB STATE ====================
  type RichExamResult = ExamResult & {
    attendanceStatus?: 'present' | 'absent' | 'excused';
    traineeCode?: string;
    answerReview?: any[];
  };
  const [examsList, setExamsList] = useState<Exam[]>([]);
  const [isLoadingExams, setIsLoadingExams] = useState(false);
  const hasLoadedExamsOnceRef = useRef(false);
  const [pinnedExamIds, setPinnedExamIds] = useState<string[]>([]);
  const [examSearchQuery, setExamSearchQuery] = useState('');
  const [examListScopeFilter, setExamListScopeFilter] = useState<'all' | 'matching'>('matching');
  const [selectedExamId, setSelectedExamIdState] = useState<string>(() => {
    try {
      return sessionStorage.getItem('nagah_selected_exam_id_v1') || '';
    } catch {
      return '';
    }
  });
  const setSelectedExamId = useCallback((val: string | ((prev: string) => string)) => {
    setSelectedExamIdState((prev) => {
      const next = typeof val === 'function' ? val(prev) : val;
      try {
        if (next) sessionStorage.setItem('nagah_selected_exam_id_v1', next);
        else sessionStorage.removeItem('nagah_selected_exam_id_v1');
      } catch {}
      return next;
    });
  }, []);
  const [selectedExamResults, setSelectedExamResults] = useState<RichExamResult[]>([]);
  const resultsCacheByExamRef = useRef<Record<string, RichExamResult[]>>({});
  const [isLoadingExamResults, setIsLoadingExamResults] = useState(false);
  const [examRosterFilter, setExamRosterFilter] = useState<'all' | 'graded' | 'pending' | 'in_progress' | 'online' | 'offline' | 'cheat'>('all');
  const [examRosterScope, setExamRosterScope] = useState<'current_group' | 'exam_group' | 'same_grade' | 'all_students'>('current_group');
  const [isSavedExamsDrawerOpen, setIsSavedExamsDrawerOpen] = useState<boolean>(false);
  const [showMoreExamActions, setShowMoreExamActions] = useState<boolean>(false);
  const [inlineDraftScores, setInlineDraftScores] = useState<
    Record<string, { score: string; attendanceStatus: 'present' | 'absent' | 'excused'; notes: string }>
  >({});
  const [isSavingInlineGrades, setIsSavingInlineGrades] = useState(false);
  const [expandedReviewResultId, setExpandedReviewResultId] = useState<string | null>(null);
  const [confirmDeleteExamId, setConfirmDeleteExamId] = useState<string | null>(null);
  const [reviewEditsMap, setReviewEditsMap] = useState<Record<string, any[]>>({});
  const [reviewBonusMap, setReviewBonusMap] = useState<Record<string, string>>({});
  const [reviewBonusNoteMap, setReviewBonusNoteMap] = useState<Record<string, string>>({});
  const [isSavingReviewResultId, setIsSavingReviewResultId] = useState<string | null>(null);
  const dirtyInlineTraineeIdsRef = useRef<Set<string>>(new Set());
  const prevHydratedExamIdRef = useRef<string>('');
  const [modalReviewTarget, setModalReviewTarget] = useState<{ result: RichExamResult; trainee: Trainee } | null>(null);
  const [topPrintModalPreset, setTopPrintModalPreset] = useState<'top_only' | 'top_three' | 'all_passed' | null>(null);
  const [isPassingRosterModalOpen, setIsPassingRosterModalOpen] = useState(false);
  const [selectedExamQuestions, setSelectedExamQuestions] = useState<ExamQuestion[]>([]);
  const [isLoadingExamQuestions, setIsLoadingExamQuestions] = useState(false);
  const [examMainViewTab, setExamMainViewTab] = useState<'roster' | 'questions'>('roster');
  const [focusedQuestionNum, setFocusedQuestionNum] = useState<number | null>(null);
  const [questionRadarFilter, setQuestionRadarFilter] = useState<'all' | 'has_standing' | 'has_wrong' | 'has_pending'>('all');
  const [broadcastingHintQId, setBroadcastingHintQId] = useState<string | null>(null);

  const loadSelectedExamQuestions = useCallback(async (examId: string) => {
    if (!examId) {
      setSelectedExamQuestions([]);
      return;
    }
    setIsLoadingExamQuestions(true);
    try {
      const fetched = await api.getExamQuestions(examId).catch(() => []);
      if (Array.isArray(fetched) && fetched.length > 0) {
        saveLocalExamQuestions(examId, fetched);
        setSelectedExamQuestions(fetched);
      } else {
        const localCached = loadLocalExamQuestions(examId);
        if (localCached.length > 0) {
          setSelectedExamQuestions(localCached);
        } else {
          const ex = examsList.find((e) => e.id === examId);
          const examHint = `${ex?.title || ''} ${ex?.courseName || ''} ${(ex as any)?.gradeLabel || ''} ${ex?.description || ''}`.trim() || 'Ø³Ø§Ø¯Ø³';
          const isLang = (ex as any)?.language === 'en' || /Ø¨ÙƒØ§Ù„ÙˆØ±ÙŠØ§|Ø¨ÙƒÙ„ÙˆØ±ÙŠØ§|Ù„ØºØ§Øª|languages|sec2|s2/i.test(examHint);
          const fallback = getCurriculumExamQuestions(examHint, isLang ? 'en' : 'ar', examId);
          setSelectedExamQuestions(fallback as any[]);
        }
      }
    } catch {
      const localCached = loadLocalExamQuestions(examId);
      if (localCached.length > 0) {
        setSelectedExamQuestions(localCached);
      } else {
        const ex = examsList.find((e) => e.id === examId);
        const examHint = `${ex?.title || ''} ${ex?.courseName || ''} ${(ex as any)?.gradeLabel || ''}`.trim() || 'Ø³Ø§Ø¯Ø³';
        const isLang = (ex as any)?.language === 'en' || /Ø¨ÙƒØ§Ù„ÙˆØ±ÙŠØ§|Ø¨ÙƒÙ„ÙˆØ±ÙŠØ§|Ù„ØºØ§Øª|languages|sec2|s2/i.test(examHint);
        setSelectedExamQuestions(getCurriculumExamQuestions(examHint, isLang ? 'en' : 'ar', examId) as any[]);
      }
    } finally {
      setIsLoadingExamQuestions(false);
    }
  }, [examsList]);

  useEffect(() => {
    if (activeTab === 'exams' && selectedExamId) {
      loadSelectedExamQuestions(selectedExamId);
    }
  }, [activeTab, selectedExamId, loadSelectedExamQuestions]);

  const handleBroadcastQuestionHint = async (q: ExamQuestion, qNum: number) => {
    if (!selectedExamObj) return;
    setBroadcastingHintQId(q.id);
    let hintText = resolveArabicQuestionExplanation(q);
    if (!hintText || hintText.startsWith('Ù…Ø¹Ø§Ù†ÙŠ Ø£Ù‡Ù… Ø§Ù„Ù…ØµØ·Ù„Ø­Ø§Øª')) {
      try {
        const expRes = await fetch('/api/exams/explain-question', {
          method: 'POST',
          headers: getStaffAuthHeaders(true),
          body: JSON.stringify({
            questionText: q.questionText,
            options: q.options || [],
            showAnswer: false
          })
        });
        const expData = await expRes.json().catch(() => null);
        if (expData?.success && (expData.translationAr || expData.explanationAr)) {
          hintText = [expData.translationAr, expData.explanationAr].filter(Boolean).join(' â€” ');
        }
      } catch {
        // use local fallback below
      }
    }
    if (!hintText) {
      hintText = `Ø§Ù‚Ø±Ø£ Ø§Ù„Ø³Ø¤Ø§Ù„ #${qNum} Ø¨ØªØ±ÙƒÙŠØ² ÙˆÙ„Ø§Ø­Ø¸ Ø§Ù„ÙƒÙ„Ù…Ø§Øª Ø§Ù„Ù…ÙØªØ§Ø­ÙŠØ© Ø§Ù„Ù…Ù„ÙˆÙ‘Ù†Ø© Ù„Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„Ø£Ø¯Ù‚.`;
    }
    try {
      const res = await fetch('/api/lab/active-activity/broadcast-hint', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          examId: selectedExamObj.id,
          questionId: q.id,
          questionNumber: qNum,
          hintText
        })
      });
      const data = await res.json();
      if (data?.success) {
        audioService.playChime();
        showToast(`ðŸ’¡ ØªÙ… Ø¨Ø« ØªÙˆØ¶ÙŠØ­ ÙˆØªØ±Ø¬Ù…Ø© Ø§Ù„Ø³Ø¤Ø§Ù„ #${qNum} Ù„Ø¬Ù…ÙŠØ¹ Ø´Ø§Ø´Ø§Øª Ø§Ù„Ø·Ù„Ø§Ø¨ Ø¨Ø§Ù„Ù…Ø¹Ù…Ù„!`, 'success');
      } else {
        showToast(data?.error || 'ØªØ¹Ø°Ø± Ø¨Ø« ØªÙˆØ¶ÙŠØ­ Ø§Ù„Ø³Ø¤Ø§Ù„', 'error');
      }
    } catch {
      showToast('ÙØ´Ù„ Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ø§Ù„Ø®Ø§Ø¯Ù… Ø§Ù„Ù…Ø­Ù„ÙŠ Ù„Ø¨Ø« Ø§Ù„ØªÙˆØ¶ÙŠØ­', 'error');
    } finally {
      setBroadcastingHintQId(null);
    }
  };

  const handleSaveStudentReviewAndBonus = async (savedResult: any, trainee: Trainee) => {
    if (!savedResult?.id || !selectedExamObj?.id) return;
    const rid = savedResult.id;
    const editedReview = reviewEditsMap[rid] || savedResult.answerReview || [];
    const bonusNum = Number(reviewBonusMap[rid] ?? (savedResult as any).bonusMarks ?? 0) || 0;
    const bonusNoteText = String(reviewBonusNoteMap[rid] ?? (savedResult as any).bonusNote ?? '').trim();
    const totalM = Number(savedResult.totalMarks || selectedExamObj.totalMarks || 100) || 100;
    const qSum = editedReview.reduce((acc: number, r: any) => acc + (Number(r.marksEarned ?? r.earnedMarks ?? 0) || 0), 0);
    const newScore = Math.max(0, qSum + bonusNum);
    const newPct = Math.round((newScore / Math.max(totalM, 1)) * 100);
    const newRating =
      newPct >= 90 ? 'Ù…Ù…ØªØ§Ø²' : newPct >= 80 ? 'Ø¬ÙŠØ¯ Ø¬Ø¯Ø§Ù‹' : newPct >= 65 ? 'Ø¬ÙŠØ¯' : newPct >= 50 ? 'Ù…Ù‚Ø¨ÙˆÙ„' : 'Ø±Ø§Ø³Ø¨';

    setIsSavingReviewResultId(rid);
    try {
      const res = await fetch(`/api/exams/${encodeURIComponent(selectedExamObj.id)}/results/${encodeURIComponent(rid)}`, {
        method: 'PUT',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          score: newScore,
          totalMarks: totalM,
          percentage: newPct,
          rating: newRating,
          bonusMarks: bonusNum,
          bonusNote: bonusNoteText,
          answerReview: editedReview,
          updatedByTrainer: true,
          traineeName: trainee.fullName || trainee.name,
          traineeCode: trainee.code || (trainee as any).studentCode || ''
        })
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || 'ÙØ´Ù„ Ø­ÙØ¸ Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø©');
      }
      const updated = json.result;
      dirtyInlineTraineeIdsRef.current.delete(trainee.id);
      setSelectedExamResults(prev => prev.map(r => (r.id === rid ? { ...r, ...updated } : r)));
      setInlineDraftScores(prev => ({
        ...prev,
        [trainee.id]: {
          score: String(updated.score),
          attendanceStatus: prev[trainee.id]?.attendanceStatus || 'present',
          notes: prev[trainee.id]?.notes || updated.notes || ''
        }
      }));
      showToast(
        `âœ… ØªÙ… Ø­ÙØ¸ Ù…Ø±Ø§Ø¬Ø¹Ø© ${trainee.fullName || trainee.name} (${newScore}/${totalM})${bonusNum > 0 ? ` ÙˆØ¥Ø¶Ø§ÙØ© +${bonusNum} Ø¨ÙˆÙ†Øµ` : ''} ÙˆØ¥Ø±Ø³Ø§Ù„Ù‡Ø§ Ù„ÙˆØ±Ù‚Ø© Ø§Ù„Ø·Ø§Ù„Ø¨ ÙÙˆØ±Ø§Ù‹!`,
        'success'
      );
    } catch (err: any) {
      showToast(err?.message || 'ØªØ¹Ø°Ø± Ø­ÙØ¸ ØªØ¹Ø¯ÙŠÙ„Ø§Øª Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø©', 'error');
    } finally {
      setIsSavingReviewResultId(null);
    }
  };

  // Exam metadata inline edit
  const [isEditingExamMeta, setIsEditingExamMeta] = useState(false);
  const [editExamTitle, setEditExamTitle] = useState('');
  const [editExamDate, setEditExamDate] = useState('');
  const [editExamTotalMarks, setEditExamTotalMarks] = useState<number>(100);
  const [editExamPassingMarks, setEditExamPassingMarks] = useState<number>(50);
  const [isSavingExamMeta, setIsSavingExamMeta] = useState(false);

  // Exam Hub Modals
  const [isManualGradeModalOpen, setIsManualGradeModalOpen] = useState(false);
  const [manualGradeTargetExamId, setManualGradeTargetExamId] = useState<string | undefined>(undefined);
  const [isAIExamUploadModalOpen, setIsAIExamUploadModalOpen] = useState(false);
  const [isQuestionBankExamModalOpen, setIsQuestionBankExamModalOpen] = useState(false);
  const [isQuickCreateExamOpen, setIsQuickCreateExamOpen] = useState(false);
  const [quickCreateTitle, setQuickCreateTitle] = useState('');
  const [quickCreateCourseId, setQuickCreateCourseId] = useState('');
  const [quickCreateGroupId, setQuickCreateGroupId] = useState('');
  const [quickCreateDuration, setQuickCreateDuration] = useState<number>(20);
  const [quickCreatePassingMarks, setQuickCreatePassingMarks] = useState<number>(50);
  const [quickCreateLanguage, setQuickCreateLanguage] = useState<'ar' | 'en'>('ar');
  const [isQuickCreatingExam, setIsQuickCreatingExam] = useState(false);
  const [questionsEditorExam, setQuestionsEditorExam] = useState<Exam | null>(null);
  const [previewExamId, setPreviewExamId] = useState<string | null>(null);
  const [examCertInitialData, setExamCertInitialData] = useState<LectureCertificateInitialData | undefined>(undefined);
  const [isExamCertModalOpen, setIsExamCertModalOpen] = useState(false);

  const activeGradeRevisionPack = useMemo(() => {
    return detectRevisionPackForContext(
      `${activeCourseForLab?.name || ''} ${(activeCourseForLab as any)?.title || ''} ${(activeCourseForLab as any)?.grade || ''} ${effectiveGroup?.name || ''} ${(effectiveGroup as any)?.gradeLevel || ''} ${(effectiveGroup as any)?.grade || ''}`
    );
  }, [activeCourseForLab, effectiveGroup]);

  const loadExamsList = useCallback(async () => {
    setIsLoadingExams(true);
    try {
      const list = await api.getExams(
        !isTrainerScoped && activeBranchId && activeBranchId !== 'all'
          ? { branchId: activeBranchId }
          : undefined
      );
      const safe = Array.isArray(list) ? list : [];
      const scopedServer =
        isTrainerScoped && scopedTrainer
          ? (() => {
              const myGroupIds = new Set((scopedGroups || []).map(g => g.id));
              const myCourseIds = new Set((scopedCourses || []).map(c => c.id));
              const myTrainerId = scopedTrainer.id;
              return safe.filter(
                (ex) =>
                  ex.trainerId === myTrainerId ||
                  (ex.groupId && myGroupIds.has(ex.groupId)) ||
                  (ex.courseId && myCourseIds.has(ex.courseId))
              );
            })()
          : safe;

      const merged = mergeServerAndLocalExams(scopedServer, {
        pack: activeGradeRevisionPack,
        courseId: activeCourseForLab?.id || effectiveGroup?.courseId || courses[0]?.id || '',
        courseName: activeCourseForLab?.name || activeGradeRevisionPack?.gradeLabel || '',
        groupId: effectiveGroup?.id || undefined,
        groupName: effectiveGroup?.name || undefined,
        branchId: activeBranchId && activeBranchId !== 'all' ? activeBranchId : 'branch-1',
        trainerId: scopedTrainer?.id
      });
      setExamsList(merged);
      if (merged.length > 0) {
        saveDualBackupSnapshot('exams', merged.map((ex) => ({
          id: ex.id,
          title: ex.title,
          courseId: ex.courseId,
          groupId: ex.groupId,
          branchId: ex.branchId,
          totalMarks: ex.totalMarks,
          status: ex.status,
          createdAt: ex.createdAt
        })));
      }
    } catch (e) {
      console.warn('Error loading exams list (falling back to local vault):', e);
      const fallbackMerged = mergeServerAndLocalExams([], {
        pack: activeGradeRevisionPack,
        courseId: activeCourseForLab?.id || effectiveGroup?.courseId || courses[0]?.id || '',
        courseName: activeCourseForLab?.name || activeGradeRevisionPack?.gradeLabel || '',
        groupId: effectiveGroup?.id || undefined,
        groupName: effectiveGroup?.name || undefined,
        branchId: activeBranchId && activeBranchId !== 'all' ? activeBranchId : 'branch-1',
        trainerId: scopedTrainer?.id
      });
      if (fallbackMerged.length > 0) setExamsList(fallbackMerged);
    } finally {
      hasLoadedExamsOnceRef.current = true;
      setIsLoadingExams(false);
    }
  }, [
    activeBranchId,
    isTrainerScoped,
    scopedTrainer,
    scopedGroups,
    scopedCourses,
    activeGradeRevisionPack,
    activeCourseForLab?.id,
    activeCourseForLab?.name,
    effectiveGroup?.id,
    effectiveGroup?.name,
    effectiveGroup?.courseId,
    courses
  ]);

  const loadSelectedExamResults = useCallback(async (examId: string) => {
    if (!examId) {
      lastLoadedResultsExamIdRef.current = '';
      setSelectedExamResults([]);
      return;
    }
    const isSameExam = lastLoadedResultsExamIdRef.current === examId;
    const cachedForExam = resultsCacheByExamRef.current[examId];
    const vaultBackupForExam = (!cachedForExam || cachedForExam.length === 0)
      ? (loadLocalDualBackupResults(examId) as RichExamResult[])
      : [];
    const immediateRows = (Array.isArray(cachedForExam) && cachedForExam.length > 0)
      ? cachedForExam
      : vaultBackupForExam;
    if (!isSameExam && immediateRows.length > 0) {
      resultsCacheByExamRef.current[examId] = immediateRows;
      setSelectedExamResults(immediateRows);
    }
    setIsLoadingExamResults(true);
    try {
      const res = await api.getExamResults(examId);
      if (Array.isArray(res)) {
        lastLoadedResultsExamIdRef.current = examId;
        setSelectedExamResults((prev) => {
          const basePrev = isSameExam ? prev : (cachedForExam || []);
          const byKey = new Map<string, any>();
          const rowKey = (r: any) => {
            const c = r?.traineeCode && r.traineeCode !== 'â€”' ? String(r.traineeCode).trim().toUpperCase() : '';
            return c || String(r?.traineeId || r?.id || '');
          };
          const rowTs = (r: any) => new Date(r?.lastModifiedAt || r?.updatedAt || r?.submittedAt || 0).getTime();
          const mergePair = (existing: any, incoming: any) => {
            if (!existing) return incoming;
            const exAuto = Boolean(existing.isAutoSavedProgress);
            const inAuto = Boolean(incoming.isAutoSavedProgress);
            const exTrainer = Boolean(existing.updatedByTrainer);
            const inTrainer = Boolean(incoming.updatedByTrainer);
            let winner = existing;
            let loser = incoming;
            if (inTrainer && !exTrainer) {
              winner = incoming; loser = existing;
            } else if (exTrainer && !inTrainer) {
              winner = existing; loser = incoming;
            } else if (!inAuto && exAuto) {
              winner = incoming; loser = existing;
            } else if (inAuto && !exAuto) {
              winner = existing; loser = incoming;
            } else if (rowTs(incoming) >= rowTs(existing)) {
              winner = incoming; loser = existing;
            }
            const mergedReview =
              Array.isArray(winner?.answerReview) && winner.answerReview.length > 0
                ? winner.answerReview
                : Array.isArray(loser?.answerReview) && loser.answerReview.length > 0
                ? loser.answerReview
                : undefined;
            return {
              ...loser,
              ...winner,
              ...(mergedReview ? { answerReview: mergedReview } : {})
            };
          };
          basePrev.forEach((r: any) => {
            const k = rowKey(r);
            if (k) byKey.set(k, r);
          });
          (res as any[]).forEach((r: any) => {
            const k = rowKey(r);
            if (k) byKey.set(k, mergePair(byKey.get(k), r));
          });
          const merged = Array.from(byKey.values()) as RichExamResult[];
          resultsCacheByExamRef.current[examId] = merged;
          if (merged.length > 0) {
            saveDualBackupSnapshot('results', merged, { examId });
          }
          return merged;
        });
      }
    } catch (e) {
      console.warn('Error loading exam results (preserving cached monitor rows):', e);
      if (!isSameExam) {
        lastLoadedResultsExamIdRef.current = examId;
        setSelectedExamResults(cachedForExam || []);
      }
    } finally {
      setIsLoadingExamResults(false);
    }
  }, []);

  useEffect(() => {
    loadExamsList();
  }, [loadExamsList]);

  useEffect(() => {
    if (activeTab === 'exams') {
      loadExamsList();
    }
  }, [activeTab, loadExamsList]);

  const detectGradeKey = useCallback((rawText: string): string => {
    const s = String(rawText || '').trim();
    if (!s) return '';
    if (matchesRevisionPackGrade('grade4', s)) return 'g4';
    if (matchesRevisionPackGrade('grade5', s)) return 'g5';
    if (matchesRevisionPackGrade('grade6', s)) return 'g6';
    if (matchesRevisionPackGrade('prep1', s)) return 'p1';
    if (matchesRevisionPackGrade('prep2', s)) return 'p2';
    if (matchesRevisionPackGrade('prep3', s)) return 'p3';
    if (matchesRevisionPackGrade('sec1', s)) return 's1';
    if (matchesRevisionPackGrade('sec2', s)) return 's2';
    if (matchesRevisionPackGrade('sec3', s)) return 's3';
    return '';
  }, []);

  const currentGroupGradeKey = useMemo(() => {
    const gCourse = groups.find(g => g.id === effectiveGroup?.id);
    const cObj = courses.find(c => c.id === (effectiveGroup?.courseId || gCourse?.courseId));
    return detectGradeKey(`${effectiveGroup?.name || ''} ${cObj?.name || ''} ${(effectiveGroup as any)?.grade || ''} ${(effectiveGroup as any)?.gradeLevel || ''}`);
  }, [effectiveGroup, groups, courses, detectGradeKey]);

  const getExamMatchScore = useCallback((ex: Exam): number => {
    if (effectiveGroup?.id && ex.groupId === effectiveGroup.id) return 3;
    if (activeGradeRevisionPack && String(ex.id || '').startsWith(`rev-${activeGradeRevisionPack.gradeKey}-model-`)) {
      return 2;
    }
    const gName = groups.find((g) => g.id === ex.groupId)?.name || ex.groupName || '';
    const cName = courses.find((c) => c.id === ex.courseId)?.name || ex.courseName || '';
    const exGradeKey = detectGradeKey(`${ex.title || ''} ${gName} ${cName} ${(ex as any).gradeLabel || ''} ${(ex as any).grade || ''} ${(ex as any).gradeKey || ''}`);
    if (currentGroupGradeKey && exGradeKey && exGradeKey === currentGroupGradeKey) return 2;
    if (effectiveGroup?.courseId && ex.courseId === effectiveGroup.courseId) return 1;
    return 0;
  }, [effectiveGroup?.id, effectiveGroup?.courseId, activeGradeRevisionPack, groups, courses, currentGroupGradeKey, detectGradeKey]);

  const matchingExamsCount = useMemo(() => {
    return examsList.filter((ex) => getExamMatchScore(ex) > 0).length;
  }, [examsList, getExamMatchScore]);

  // Auto-persist official 10 final-revision exam models to local server + browser vault once Exams tab loads
  useEffect(() => {
    if (activeTab !== 'exams' || !hasLoadedExamsOnceRef.current || isLoadingExams || autoSeedingInFlightRef.current) {
      return;
    }
    const matchedPack = activeGradeRevisionPack;
    if (!matchedPack) return;

    const targetCourseId = activeCourseForLab?.id || effectiveGroup?.courseId || courses[0]?.id;
    if (!targetCourseId) return;

    const missingModels = matchedPack.models.filter((model) => {
      const detId = getDeterministicRevisionModelId(matchedPack.gradeKey, model.modelNumber);
      return !examsList.some((e) => {
        if (String(e.id) === detId && !(e as any).isBuiltInRevisionModel) return true;
        const titleMatches = String(e.title || '').trim().toLowerCase() === model.title.toLowerCase();
        if (!titleMatches) return false;
        if ((e as any).isBuiltInRevisionModel) return false;
        return getExamMatchScore(e) >= 2 || (!effectiveGroup?.id || e.groupId === effectiveGroup.id);
      });
    });

    if (missingModels.length === 0) return;

    const seedKey = `${matchedPack.gradeKey}:${effectiveGroup?.id || targetCourseId}`;
    if (autoSeededPackKeysRef.current.has(seedKey)) return;
    autoSeededPackKeysRef.current.add(seedKey);
    autoSeedingInFlightRef.current = true;
    setSeedingGrade6Models(true);

    (async () => {
      try {
        const createdExams: Exam[] = [];
        for (const model of missingModels) {
          const detId = getDeterministicRevisionModelId(matchedPack.gradeKey, model.modelNumber);
          const payload = buildInteractiveExamPayloadForModel(model, {
            courseId: targetCourseId,
            groupId: effectiveGroup?.id,
            branchId: activeBranchId && activeBranchId !== 'all' ? activeBranchId : 'branch-1',
            trainerId: scopedTrainer?.id
          });
          (payload.exam as any).id = detId;
          const res = await fetch('/api/exams/create-full', {
            method: 'POST',
            headers: getStaffAuthHeaders(true),
            body: JSON.stringify(payload)
          }).then((r) => r.json()).catch(() => null);
          if (res?.success && res.exam) {
            createdExams.push(res.exam);
            if (Array.isArray(res.questions) && res.questions.length > 0) {
              saveLocalExamQuestions(res.exam.id, res.questions);
            }
          }
        }
        if (createdExams.length > 0) {
          saveExamsToLocalVault(createdExams);
          setExamsList((prev) => {
            const byId = new Map(prev.map((x) => [x.id, x]));
            createdExams.forEach((ce) => byId.set(ce.id, ce));
            return Array.from(byId.values());
          });
        }
      } catch (err) {
        console.warn('Auto-seed revision models kept in local vault:', err);
      } finally {
        autoSeedingInFlightRef.current = false;
        setSeedingGrade6Models(false);
      }
    })();
  }, [
    activeTab,
    isLoadingExams,
    examsList,
    activeGradeRevisionPack,
    effectiveGroup,
    activeCourseForLab,
    courses,
    activeBranchId,
    scopedTrainer?.id,
    getExamMatchScore,
    getStaffAuthHeaders
  ]);

  const prioritizedExams = useMemo(() => {
    const q = examSearchQuery.trim().toLowerCase();
    const pinnedSet = new Set(pinnedExamIds);
    const liveId = activeBroadcast?.examId ? String(activeBroadcast.examId) : '';
    const filtered = examsList.filter((ex) => {
      const isPinnedOrLive =
        pinnedSet.has(ex.id) ||
        ex.id === liveId ||
        (selectedExamId && ex.id === selectedExamId);
      if (examListScopeFilter === 'matching' && !isPinnedOrLive && getExamMatchScore(ex) === 0) return false;
      if (!q) return true;
      const gName = groups.find((g) => g.id === ex.groupId)?.name || ex.groupName || '';
      const cName = courses.find((c) => c.id === ex.courseId)?.name || ex.courseName || '';
      return (
        (ex.title || '').toLowerCase().includes(q) ||
        gName.toLowerCase().includes(q) ||
        cName.toLowerCase().includes(q)
      );
    });
    return [...filtered].sort((a, b) => {
      if (liveId) {
        if (a.id === liveId && b.id !== liveId) return -1;
        if (b.id === liveId && a.id !== liveId) return 1;
      }
      const aPinned = pinnedSet.has(a.id) ? 1 : 0;
      const bPinned = pinnedSet.has(b.id) ? 1 : 0;
      if (aPinned !== bPinned) return bPinned - aPinned;
      const aMatch = getExamMatchScore(a);
      const bMatch = getExamMatchScore(b);
      if (aMatch !== bMatch) return bMatch - aMatch;
      const aModel = extractModelNumberFromTitle(a.title);
      const bModel = extractModelNumberFromTitle(b.title);
      if (aModel !== null && bModel !== null && aModel !== bModel) {
        return aModel - bModel;
      }
      return String(b.examDate || b.createdAt || '').localeCompare(String(a.examDate || a.createdAt || ''));
    });
  }, [examsList, examSearchQuery, examListScopeFilter, getExamMatchScore, groups, courses, pinnedExamIds, activeBroadcast?.examId, selectedExamId]);

  // Auto-select live broadcasted exam or most relevant exam once list is loaded (never wipe selectedExamId before load)
  useEffect(() => {
    if (!hasLoadedExamsOnceRef.current || isLoadingExams) return;
    if (activeBroadcast?.examId && !selectedExamId) {
      const liveExists = examsList.some((ex) => ex.id === activeBroadcast.examId);
      if (liveExists) {
        setSelectedExamId(String(activeBroadcast.examId));
        return;
      }
    }
    if (activeTab !== 'exams') return;
    if (prioritizedExams.length === 0) {
      if (selectedExamId && examsList.length > 0 && !examsList.some((e) => e.id === selectedExamId)) {
        setSelectedExamId('');
      }
      return;
    }
    const stillExists = prioritizedExams.some((ex) => ex.id === selectedExamId);
    if (!selectedExamId || !stillExists) {
      if (activeBroadcast?.examId && prioritizedExams.some((ex) => ex.id === activeBroadcast.examId)) {
        setSelectedExamId(String(activeBroadcast.examId));
      } else {
        setSelectedExamId(prioritizedExams[0].id);
      }
    }
  }, [activeTab, prioritizedExams, selectedExamId, isLoadingExams, examsList, activeBroadcast?.examId, setSelectedExamId]);

  const selectedExamObj = useMemo(() => {
    return examsList.find((ex) => ex.id === selectedExamId) || null;
  }, [examsList, selectedExamId]);

  useEffect(() => {
    if (activeTab === 'exams' && selectedExamId) {
      loadSelectedExamResults(selectedExamId);
      setIsEditingExamMeta(false);
      setExpandedReviewResultId(null);
      setConfirmDeleteExamId(null);
    }
  }, [activeTab, selectedExamId, loadSelectedExamResults]);

  // Target roster for selected exam (group students + submitted + manually added guests + ANY student connected on LAN or solving right now!)
  const examRosterRows = useMemo(() => {
    if (!selectedExamObj) return [];
    const targetGroupId = selectedExamObj.groupId || effectiveGroup?.id;
    const targetGroup = groups.find((g) => g.id === targetGroupId);
    const resultByTraineeId = new Map<string, RichExamResult>();
    const resultByCode = new Map<string, RichExamResult>();
    selectedExamResults.forEach((r) => {
      if (r.traineeId) resultByTraineeId.set(String(r.traineeId), r);
      if (r.traineeCode) resultByCode.set(String(r.traineeCode).trim().toUpperCase(), r);
    });

    // Determine grade key of the exam so all groups in the same grade (e.g. all 1st Prep groups) work seamlessly together!
    const targetGroupObj = groups.find((g) => g.id === targetGroupId);
    const examCourseObj = courses.find((c) => c.id === selectedExamObj.courseId);
    const examGradeKey = detectGradeKey(
      `${selectedExamObj.title || ''} ${targetGroupObj?.name || ''} ${examCourseObj?.name || ''} ${(selectedExamObj as any).gradeLabel || ''} ${(selectedExamObj as any).grade || ''}`
    );

    const sameGradeGroupIds = new Set<string>();
    if (examGradeKey) {
      groups.forEach((g) => {
        const gCourse = courses.find((c) => c.id === g.courseId);
        const gk = detectGradeKey(`${g.name || ''} ${gCourse?.name || ''} ${(g as any).grade || ''}`);
        if (gk === examGradeKey) sameGradeGroupIds.add(g.id);
      });
    }
    if (targetGroup?.id) sameGradeGroupIds.add(targetGroup.id);

    const baseTrainees =
      examRosterScope === 'all_students'
        ? trainees
        : examRosterScope === 'same_grade' && sameGradeGroupIds.size > 0
        ? trainees.filter((t) => {
            const gId = t.groupId || (t as any).currentGroupId;
            return (
              (gId && sameGradeGroupIds.has(gId)) ||
              groups.some(
                (g) =>
                  sameGradeGroupIds.has(g.id) &&
                  Array.isArray((g as any).traineeIds) &&
                  (g as any).traineeIds.includes(t.id)
              ) ||
              resultByTraineeId.has(t.id)
            );
          })
        : examRosterScope === 'current_group' && effectiveGroup
        ? trainees.filter((t) => {
            const gId = t.groupId || (t as any).currentGroupId;
            return (
              gId === effectiveGroup.id ||
              (Array.isArray((effectiveGroup as any).traineeIds) && (effectiveGroup as any).traineeIds.includes(t.id))
            );
          })
        : targetGroup
        ? trainees.filter((t) => {
            const gId = t.groupId || (t as any).currentGroupId;
            return (
              gId === targetGroup.id ||
              (Array.isArray((targetGroup as any).traineeIds) && (targetGroup as any).traineeIds.includes(t.id)) ||
              resultByTraineeId.has(t.id)
            );
          })
        : currentGroupTrainees;

    const baseIdSet = new Set(baseTrainees.map((t) => String(t.id)));
    const seenIds = new Set(baseTrainees.map((t) => String(t.id)));
    const seenCodes = new Set(
      baseTrainees
        .map((t) => String(t.code || (t as any).studentCode || '').trim().toUpperCase())
        .filter(Boolean)
    );

    const extras: Array<Trainee & { __guestGroupName?: string }> = [];
    const pushExtra = (t: Trainee & { __guestGroupName?: string }) => {
      const idStr = String(t.id);
      const codeUpper = String(t.code || (t as any).studentCode || '').trim().toUpperCase();
      if (seenIds.has(idStr) || (codeUpper && seenCodes.has(codeUpper))) return;
      seenIds.add(idStr);
      if (codeUpper) seenCodes.add(codeUpper);
      extras.push(t);
    };

    // 1. Manually added visiting/guest students (e.g. Rawan from another group)
    guestLabTrainees.forEach((g) => pushExtra(g));

    // 2. Extra students who already submitted online
    selectedExamResults.forEach((r) => {
      if (!r.traineeId) return;
      const matched = trainees.find((t) => t.id === r.traineeId);
      if (matched) {
        pushExtra(matched);
      } else {
        pushExtra({
          id: r.traineeId,
          code: r.traineeCode || '',
          fullName: r.traineeName || 'Ù…ØªØ¯Ø±Ø¨',
          name: r.traineeName || 'Ù…ØªØ¯Ø±Ø¨',
          phone: '',
          branchId: selectedExamObj.branchId || activeBranchId,
          totalPoints: 0,
          status: 'active'
        } as unknown as Trainee);
      }
    });

    // 3. Students actively solving / opening this exam right now (from live LAN progress map)
    Object.values(liveExamProgressMap).forEach((p) => {
      if (!p || !p.studentCode) return;
      if (p.examId && String(p.examId) !== String(selectedExamObj.id)) return;
      const codeUpper = String(p.studentCode).trim().toUpperCase();
      const matched = trainees.find(
        (t) =>
          (p.studentId && t.id === p.studentId) ||
          String(t.code || (t as any).studentCode || '').trim().toUpperCase() === codeUpper
      );
      if (matched) {
        const gName = groups.find((g) => g.id === (matched.groupId || (matched as any).currentGroupId))?.name;
        pushExtra({ ...matched, __guestGroupName: gName });
      } else {
        pushExtra({
          id: p.studentId || `lan-${codeUpper}`,
          code: codeUpper,
          fullName: p.studentName || codeUpper,
          name: p.studentName || codeUpper,
          phone: '',
          branchId: selectedExamObj.branchId || activeBranchId,
          totalPoints: 0,
          status: 'active',
          __guestGroupName: 'Ù…ØªØµÙ„ Ø¨Ø§Ù„Ù…Ø¹Ù…Ù„'
        } as unknown as Trainee & { __guestGroupName?: string });
      }
    });

    // 4. Students currently connected live on LAN / Lab PCs (even if they're from another group!)
    liveConnectedStudents.forEach((c) => {
      const codeUpper = String(c.studentCode || '').trim().toUpperCase();
      if (!codeUpper) return;
      const matched = trainees.find(
        (t) => String(t.code || (t as any).studentCode || '').trim().toUpperCase() === codeUpper
      );
      if (matched) {
        const gName = groups.find((g) => g.id === (matched.groupId || (matched as any).currentGroupId))?.name;
        pushExtra({ ...matched, __guestGroupName: gName });
      } else {
        pushExtra({
          id: `lan-${codeUpper}`,
          code: codeUpper,
          fullName: c.studentName || codeUpper,
          name: c.studentName || codeUpper,
          phone: '',
          branchId: selectedExamObj.branchId || activeBranchId,
          totalPoints: 0,
          status: 'active',
          __guestGroupName: 'Ù…ØªØµÙ„ Ù…Ù† Ø®Ø§Ø±Ø¬ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø©'
        } as unknown as Trainee & { __guestGroupName?: string });
      }
    });

    devices.forEach((d: any) => {
      if (!d?.isOnline || !d?.currentTraineeCode) return;
      const codeUpper = String(d.currentTraineeCode).trim().toUpperCase();
      const matched = trainees.find(
        (t) =>
          (d.currentTraineeId && t.id === d.currentTraineeId) ||
          String(t.code || (t as any).studentCode || '').trim().toUpperCase() === codeUpper
      );
      if (matched) {
        const gName = groups.find((g) => g.id === (matched.groupId || (matched as any).currentGroupId))?.name;
        pushExtra({ ...matched, __guestGroupName: gName });
      } else {
        pushExtra({
          id: d.currentTraineeId || `dev-${codeUpper}`,
          code: codeUpper,
          fullName: d.currentTraineeName || codeUpper,
          name: d.currentTraineeName || codeUpper,
          phone: '',
          branchId: selectedExamObj.branchId || activeBranchId,
          totalPoints: 0,
          status: 'active',
          __guestGroupName: d.name || 'Ø¬Ù‡Ø§Ø² Ø¨Ø§Ù„Ù…Ø¹Ù…Ù„'
        } as unknown as Trainee & { __guestGroupName?: string });
      }
    });

    const combined: Array<Trainee & { __guestGroupName?: string }> = [...baseTrainees, ...extras];
    return combined.map((t) => {
      const codeUpper = String(t.code || (t as any).studentCode || '').trim().toUpperCase();
      const saved = resultByTraineeId.get(String(t.id)) || (codeUpper ? resultByCode.get(codeUpper) : undefined);
      const isGuestOutside = !baseIdSet.has(String(t.id));
      return {
        trainee: t,
        savedResult: saved || null,
        isGuestOutside
      };
    });
  }, [
    selectedExamObj,
    effectiveGroup?.id,
    groups,
    courses,
    trainees,
    currentGroupTrainees,
    selectedExamResults,
    activeBranchId,
    guestLabTrainees,
    liveExamProgressMap,
    liveConnectedStudents,
    devices,
    examRosterScope,
    detectGradeKey
  ]);

  // Hydrate inline draft scores cleanly whenever results or roster changes (preserving unsaved local edits)
  useEffect(() => {
    if (!selectedExamObj) {
      prevHydratedExamIdRef.current = '';
      dirtyInlineTraineeIdsRef.current.clear();
      setInlineDraftScores({});
      return;
    }
    const switchedExam = prevHydratedExamIdRef.current !== selectedExamObj.id;
    if (switchedExam) {
      prevHydratedExamIdRef.current = selectedExamObj.id;
      dirtyInlineTraineeIdsRef.current.clear();
    }
    setInlineDraftScores((prev) => {
      const nextDrafts: Record<string, { score: string; attendanceStatus: 'present' | 'absent' | 'excused'; notes: string }> = {};
      examRosterRows.forEach(({ trainee, savedResult }) => {
        if (!switchedExam && dirtyInlineTraineeIdsRef.current.has(trainee.id) && prev[trainee.id]) {
          nextDrafts[trainee.id] = prev[trainee.id];
          return;
        }
        const codeUpper = String(trainee.code || (trainee as any).studentCode || '').trim().toUpperCase();
        const idUpper = String(trainee.id || '').trim().toUpperCase();
        const liveProg = (codeUpper && liveExamProgressMap[codeUpper]) || (idUpper && liveExamProgressMap[idUpper]) || null;
        const resolvedScore =
          savedResult && savedResult.score !== undefined && savedResult.score !== null && savedResult.attendanceStatus !== 'absent'
            ? String(savedResult.score)
            : liveProg && liveProg.score !== undefined && (liveProg.answeredCount || 0) > 0
            ? String(liveProg.score)
            : '';
        nextDrafts[trainee.id] = {
          score: resolvedScore,
          attendanceStatus: savedResult?.attendanceStatus || 'present',
          notes: savedResult?.notes || ''
        };
      });
      return nextDrafts;
    });
  }, [selectedExamObj?.id, selectedExamResults, examRosterRows.length, liveExamProgressMap]);

  const examStatsAndRanks = useMemo(() => {
    if (!selectedExamObj) {
      return { graded: 0, passed: 0, avg: 0, highest: 0, total: 0, rankMap: {} as Record<string, number> };
    }
    const totalMarks = Number(selectedExamObj.totalMarks) || 100;
    const passingMarks = Number(selectedExamObj.passingMarks) || Math.ceil(totalMarks * 0.5);

    const gradedItems: { traineeId: string; score: number }[] = [];
    let passedCount = 0;
    let sumScores = 0;
    let highest = 0;

    examRosterRows.forEach(({ trainee, savedResult }) => {
      const d = inlineDraftScores[trainee.id];
      if (d?.attendanceStatus === 'absent') return;
      const rawScoreStr = d && d.score !== '' ? String(d.score).trim() : (
        savedResult && savedResult.attendanceStatus !== 'absent' && savedResult.score !== undefined && savedResult.score !== null
          ? String(savedResult.score).trim()
          : ''
      );
      const num = Number(rawScoreStr);
      if (rawScoreStr !== '' && !isNaN(num)) {
        gradedItems.push({ traineeId: trainee.id, score: num });
        sumScores += num;
        if (num > highest) highest = num;
        if (num >= passingMarks) passedCount++;
      }
    });

    const { rankMap } = assignTraineeExamRanks(gradedItems);

    return {
      total: examRosterRows.length,
      graded: gradedItems.length,
      passed: passedCount,
      avg: gradedItems.length > 0 ? Math.round((sumScores / gradedItems.length) * 10) / 10 : 0,
      highest,
      rankMap
    };
  }, [selectedExamObj, examRosterRows, inlineDraftScores]);

  const handleBroadcastExamToLab = async (examToBroadcast: Exam, options?: { makeupPendingOnly?: boolean }) => {
    try {
      const targetGroupId = effectiveGroup?.id || examToBroadcast.groupId || '';
      const targetGroupObj = targetGroupId ? groups.find((g) => g.id === targetGroupId) || effectiveGroup : undefined;
      const targetCourseId = targetGroupObj?.courseId || examToBroadcast.courseId || activeCourseForLab?.id || '';
      const targetCourseObj = targetCourseId ? courses.find((c) => c.id === targetCourseId) || activeCourseForLab : undefined;
      const targetGroupName = targetGroupObj?.name || '';
      const targetCourseName = targetCourseObj?.name || '';
      const targetGradeLabel =
        (targetGroupObj as any)?.gradeLevel ||
        (targetCourseObj as any)?.gradeLevel ||
        (examToBroadcast as any)?.gradeLabel ||
        (examToBroadcast as any)?.grade ||
        targetCourseName ||
        targetGroupName ||
        '';
      const targetGradeKey = normalizeBroadcastGradeKey(`${targetGradeLabel} ${targetGroupName} ${targetCourseName}`);
      const scopeLabel = formatBroadcastScopeLabel({
        groupName: targetGroupName,
        courseName: targetCourseName,
        gradeLabel: targetGradeLabel
      });
      const isMakeup = Boolean(options?.makeupPendingOnly);
      const pendingTraineeIds = isMakeup
        ? examRosterRows
            .filter(({ trainee, savedResult }) => {
              const draft = inlineDraftScores[trainee.id];
              const hasScore =
                (draft && draft.attendanceStatus !== 'absent' && draft.score !== '' && !isNaN(Number(draft.score))) ||
                (savedResult && savedResult.attendanceStatus !== 'absent' && savedResult.score !== undefined && savedResult.score !== null);
              return !hasScore;
            })
            .map(({ trainee }) => String(trainee.id))
        : [];

      const usePractice = practiceModeBroadcast || Boolean(examToBroadcast.policy?.practiceMode);
      // Attach a sanitized examSnapshot (no answer keys) AND guarantee local/built-in exam exists on server for grading!
      let examSnapshot: any = undefined;
      let answerKeysSnapshot: any[] | undefined = undefined;
      try {
        let fetchedQs = await api.getExamQuestions(examToBroadcast.id).catch(() => []);
        if (!Array.isArray(fetchedQs) || fetchedQs.length === 0) {
          const cachedLocalQs = loadLocalExamQuestions(examToBroadcast.id);
          if (cachedLocalQs.length > 0) {
            fetchedQs = cachedLocalQs;
            // Ensure local server has this exam & its answer keys for instant grading even if cloud failed
            await fetch('/api/exams/create-full', {
              method: 'POST',
              headers: getStaffAuthHeaders(true),
              body: JSON.stringify({
                exam: {
                  ...examToBroadcast,
                  id: examToBroadcast.id,
                  courseId: targetCourseId || examToBroadcast.courseId || courses[0]?.id || 'course-default',
                  groupId: targetGroupId || examToBroadcast.groupId || undefined
                },
                questions: cachedLocalQs
              })
            }).catch(() => {});
          }
        }
        if (Array.isArray(fetchedQs) && fetchedQs.length > 0) {
          answerKeysSnapshot = fetchedQs.slice(0, 80).map((q: any, idx: number) => ({
            ...q,
            id: q?.id || `q-${idx + 1}`,
            examId: examToBroadcast.id
          }));
        }
        const sanitizedQs = Array.isArray(fetchedQs)
          ? fetchedQs.slice(0, 60).map((q: any, idx: number) => ({
              id: q?.id || `q-${idx + 1}`,
              questionType: q?.questionType || 'mcq',
              questionText: String(q?.questionText || '').slice(0, 1500),
              options: Array.isArray(q?.options) ? q.options.slice(0, 10) : [],
              marks: Number(q?.marks) || 10,
              ...(q?.questionTranslationAr ? { questionTranslationAr: String(q.questionTranslationAr) } : {})
            }))
          : [];
        const snapSeed = generateSealedSeed();
        const sealedAnswerBundle =
          Array.isArray(answerKeysSnapshot) && answerKeysSnapshot.length > 0
            ? sealExamAnswerKeys(examToBroadcast.id, snapSeed, answerKeysSnapshot)
            : '';

        examSnapshot = {
          exam: {
            id: examToBroadcast.id,
            title: examToBroadcast.title,
            courseId: targetCourseId || examToBroadcast.courseId,
            groupId: targetGroupId || undefined,
            grade: targetGradeKey || (examToBroadcast as any).grade,
            gradeLabel: targetGradeLabel || (examToBroadcast as any).gradeLabel,
            durationMinutes: examToBroadcast.durationMinutes || 30,
            totalMarks: examToBroadcast.totalMarks || 100,
            passingMarks: examToBroadcast.passingMarks || 55,
            instructions: examToBroadcast.instructions,
            language: (examToBroadcast as any).language,
            strict15: Boolean((examToBroadcast as any).strict15),
            paperStyle: (examToBroadcast as any).paperStyle,
            wordBank: (examToBroadcast as any).wordBank,
            ...(sealedAnswerBundle ? { sealedSeed: snapSeed, sealedAnswerBundle } : {}),
            policy: examToBroadcast.policy
          },
          questions: sanitizedQs
        };
        saveOfflineExamBundle(examSnapshot.exam, examSnapshot.questions).catch(() => {});
      } catch {}
      const res = await fetch('/api/lab/active-activity/broadcast', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          title: isMakeup ? `${examToBroadcast.title} (ØªØ¹ÙˆÙŠØ¶ÙŠ Ù„Ù„ØºØ§Ø¦Ø¨ÙŠÙ† ÙˆØ§Ù„Ù…ØªØ¨Ù‚ÙŠÙ†)` : examToBroadcast.title,
          platform: 'NagahExam',
          url: `/?view=interactive-exam&examId=${encodeURIComponent(examToBroadcast.id)}${usePractice ? '&practiceMode=1' : ''}`,
          examId: examToBroadcast.id,
          replacesExamId:
            activeBroadcast?.examId && String(activeBroadcast.examId) !== String(examToBroadcast.id)
              ? String(activeBroadcast.examId)
              : undefined,
          groupId: targetGroupId || undefined,
          groupName: targetGroupName || undefined,
          courseId: targetCourseId || undefined,
          courseName: targetCourseName || undefined,
          gradeKey: targetGradeKey || undefined,
          gradeLabel: targetGradeLabel || undefined,
          mode: isMakeup ? 'makeup' : 'live',
          practiceMode: usePractice,
          targetStudentIds: isMakeup ? pendingTraineeIds : undefined,
          shuffleQuestions: examToBroadcast.policy?.shuffleQuestions === true,
          shuffleOptions: examToBroadcast.policy?.shuffleOptions === true,
          examSnapshot,
          answerKeysSnapshot
        })
      });
      const data = await res.json();
      if (data.success) {
        lastLabStateSigRef.current = '';
        lastLiveMonitorSigRef.current = '';
        setActiveBroadcast(data.activity);
        setPinnedExamIds((prev) => (prev.includes(examToBroadcast.id) ? prev : [examToBroadcast.id, ...prev]));
        setSelectedExamId(examToBroadcast.id);
        audioService.playFanfare();
        showToast(
          isMakeup
            ? `ðŸš€ ØªÙ… Ø¨Ø« Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø§Ù„ØªØ¹ÙˆÙŠØ¶ÙŠ "${examToBroadcast.title}" Ù„Ù„Ø·Ù„Ø§Ø¨ Ø§Ù„ØºØ§Ø¦Ø¨ÙŠÙ† ÙˆØ§Ù„Ù…ØªØ¨Ù‚ÙŠÙ† ÙÙŠ ${scopeLabel} (${pendingTraineeIds.length} Ø·Ø§Ù„Ø¨)!`
            : usePractice
            ? `ðŸŽ“ ØªÙ… Ø¨Ø« Ø§Ø®ØªØ¨Ø§Ø± "${examToBroadcast.title}" Ù„Ù€ ${scopeLabel} Ø¨ÙˆØ¶Ø¹ Ø§Ù„ØªØ¯Ø±ÙŠØ¨ Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠ!`
            : `ðŸš€ ØªÙ… Ø¨Ø« Ø§Ø®ØªØ¨Ø§Ø± "${examToBroadcast.title}" Ù„Ù€ ${scopeLabel} (${examToBroadcast.policy?.shuffleQuestions === true || examToBroadcast.policy?.shuffleOptions === true ? 'Ù…Ø¹ Ø®Ù„Ø· Ø§Ù„Ø£Ø³Ø¦Ù„Ø©' : 'Ù†Ù…ÙˆØ°Ø¬ Ù…ÙˆØ­Ù‘Ø¯ ÙˆØ«Ø§Ø¨Øª Ù„Ù„Ø¬Ù…ÙŠØ¹'})!`,
          'success'
        );
      } else {
        showToast(data.error || 'ØªØ¹Ø°Ø± Ø¨Ø« Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ù„Ù„Ù…Ø¹Ù…Ù„', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'ÙØ´Ù„ Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ø§Ù„Ø³ÙŠØ±ÙØ± Ø£Ø«Ù†Ø§Ø¡ Ø¨Ø« Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±', 'error');
    }
  };

  // Zero-quota LAN refresh of live exam progress, connected students, and submitted grades
  const refreshLiveExamMonitor = useCallback(async (examIdOverride?: string, showNotice = false, silentOnly = false) => {
    const targetExamId = examIdOverride || selectedExamId || activeBroadcast?.examId || '';
    if (!silentOnly) setIsRefreshingLiveMonitor(true);
    try {
      const params = new URLSearchParams();
      if (targetExamId) params.set('examId', targetExamId);
      if (activeBranchId && activeBranchId !== 'all') params.set('branchId', activeBranchId);
      const qs = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`/api/lab/active-activity/live-monitor${qs}`, {
        headers: getStaffAuthHeaders(false)
      });
      const data = await res.json();
      if (data?.success) {
        if (data.cloudQuota && typeof data.cloudQuota === 'object') {
          setCloudQuotaStatus(data.cloudQuota);
        }
        const nextSig = JSON.stringify({
          a: data.activity !== undefined ? data.activity : null,
          c: Array.isArray(data.connectedStudents) ? data.connectedStudents : [],
          p: data.liveProgress && typeof data.liveProgress === 'object' ? data.liveProgress : {},
          cp: Array.isArray(data.savedCheckpoints) ? data.savedCheckpoints.map((x: any) => `${x.id}:${x.score}:${x.updatedAt}`) : []
        });
        const changed = nextSig !== lastLiveMonitorSigRef.current;
        if (changed) {
          lastLiveMonitorSigRef.current = nextSig;
          if (data.activity !== undefined) setActiveBroadcast(data.activity);
          if (Array.isArray(data.connectedStudents)) applyLiveConnectedStudents(data.connectedStudents);
          if (data.liveProgress && typeof data.liveProgress === 'object') {
            mergeLiveExamProgressMap(data.liveProgress);
          }
          if (Array.isArray(data.savedCheckpoints) && data.savedCheckpoints.length > 0) {
            setSelectedExamResults((prev) => {
              const next = [...prev];
              data.savedCheckpoints.forEach((cp: any) => {
                if (!cp?.traineeId && !cp?.traineeCode) return;
                const cpCode = String(cp.traineeCode || '').trim().toUpperCase();
                const idx = next.findIndex(
                  (r) =>
                    String(r.traineeId) === String(cp.traineeId) ||
                    (cpCode && String((r as any).traineeCode || '').trim().toUpperCase() === cpCode)
                );
                if (idx >= 0) {
                  const existing = next[idx] as any;
                  if (existing.isAutoSavedProgress && !existing.updatedByTrainer) {
                    next[idx] = { ...existing, ...cp };
                  }
                } else {
                  next.unshift(cp as RichExamResult);
                }
              });
              return next;
            });
          }
        }
        if (changed || !silentOnly) {
          setLiveMonitorLastSync(new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        }
      }
      if (!silentOnly) {
        if (targetExamId) {
          await loadSelectedExamResults(targetExamId);
        }
        await loadDevices();
      }
      if (showNotice) {
        showToast('ØªÙ… ØªØ­Ø¯ÙŠØ« Ø§Ù„Ù…ØªØ§Ø¨Ø¹Ø© Ø§Ù„Ø­ÙŠØ© ÙˆØ§Ù„Ù…ØªØµÙ„ÙŠÙ† Ø¹Ù„Ù‰ Ø§Ù„Ø´Ø¨ÙƒØ© Ø§Ù„Ù…Ø­Ù„ÙŠØ© âœ…', 'success');
      }
    } catch {
      if (showNotice) showToast('ØªØ¹Ø°Ø± ØªØ­Ø¯ÙŠØ« Ø­Ø§Ù„Ø© Ø§Ù„Ù…Ø¹Ù…Ù„ Ø­Ø§Ù„ÙŠØ§Ù‹', 'warning');
    } finally {
      if (!silentOnly) setIsRefreshingLiveMonitor(false);
    }
  }, [selectedExamId, activeBroadcast?.examId, activeBranchId, getStaffAuthHeaders, loadSelectedExamResults, loadDevices, showToast]);

  useEffect(() => {
    if (activeTab === 'exams' && selectedExamId) {
      refreshLiveExamMonitor(selectedExamId, false, false);
      // Silent zero-quota LAN auto-refresh every 12s (RAM-only, skips re-renders if unchanged)
      const iv = setInterval(() => {
        if (typeof document !== 'undefined' && document.hidden) return;
        refreshLiveExamMonitor(selectedExamId, false, true);
      }, 12000);
      return () => clearInterval(iv);
    }
  }, [activeTab, selectedExamId, refreshLiveExamMonitor]);

  // Instant zero-quota resend/push of exam to a SINGLE student (e.g. Rawan after refresh)
  const handleSendExamToSingleStudent = async (trainee: Trainee) => {
    if (!selectedExamObj) return;
    setSendingToStudentId(trainee.id);
    try {
      const res = await fetch('/api/lab/active-activity/send-to-student', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          examId: selectedExamObj.id,
          title: selectedExamObj.title,
          groupId: effectiveGroup?.id || selectedExamObj.groupId || trainee.groupId || '',
          groupName: effectiveGroup?.name || '',
          courseId: activeCourseForLab?.id || selectedExamObj.courseId || '',
          courseName: activeCourseForLab?.name || '',
          gradeLabel: (effectiveGroup as any)?.gradeLevel || (activeCourseForLab as any)?.gradeLevel || '',
          studentId: trainee.id,
          studentCode: trainee.code || (trainee as any).studentCode || '',
          studentName: trainee.fullName || trainee.name || '',
          practiceMode: practiceModeBroadcast || Boolean(selectedExamObj.policy?.practiceMode) || Boolean(activeBroadcast?.practiceMode),
          shuffleQuestions: selectedExamObj.policy?.shuffleQuestions === true,
          shuffleOptions: selectedExamObj.policy?.shuffleOptions === true
        })
      });
      const data = await res.json();
      if (data?.success) {
        if (data.activity) setActiveBroadcast(data.activity);
        audioService.playChime();
        showToast(`ðŸ“¤ ØªÙ… Ø¥Ø±Ø³Ø§Ù„ ÙˆØ¨Ø« Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± ÙÙˆØ±Ø§Ù‹ Ù„Ù€ "${trainee.fullName || trainee.name}"!`, 'success');
      } else {
        showToast(data?.error || 'ØªØ¹Ø°Ø± Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ù„Ù„Ø·Ø§Ù„Ø¨', 'error');
      }
    } catch {
      showToast('ÙØ´Ù„ Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ø§Ù„Ø®Ø§Ø¯Ù… Ø§Ù„Ù…Ø­Ù„ÙŠ Ø£Ø«Ù†Ø§Ø¡ Ø§Ù„Ø¥Ø±Ø³Ø§Ù„', 'error');
    } finally {
      setSendingToStudentId(null);
    }
  };

  // Instant zero-quota timer adjustment (+5m, +10m, -2m, -5m...) pushed over LAN WS to all students
  const handleAdjustLiveExamTime = async (deltaMinutes: number) => {
    if (!selectedExamObj) return;
    setIsAdjustingExamTime(true);
    try {
      const res = await fetch('/api/lab/active-activity/adjust-time', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          examId: selectedExamObj.id,
          deltaMinutes
        })
      });
      const data = await res.json();
      if (data?.success) {
        if (data.activity) setActiveBroadcast(data.activity);
        audioService.playChime();
        showToast(
          deltaMinutes > 0
            ? `â±ï¸ ØªÙ…Øª Ø²ÙŠØ§Ø¯Ø© ÙˆÙ‚Øª Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± +${deltaMinutes} Ø¯Ù‚ÙŠÙ‚Ø© Ù„ÙƒÙ„ Ø§Ù„Ø·Ù„Ø§Ø¨ ÙÙˆØ±Ø§Ù‹!`
            : `â±ï¸ ØªÙ… ØªÙ‚Ù„ÙŠÙ„ ÙˆÙ‚Øª Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± ${Math.abs(deltaMinutes)} Ø¯Ù‚ÙŠÙ‚Ø© Ù„ÙƒÙ„ Ø§Ù„Ø·Ù„Ø§Ø¨ ÙÙˆØ±Ø§Ù‹!`,
          'success'
        );
      } else {
        showToast(data?.error || 'ØªØ¹Ø°Ø± ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„ÙˆÙ‚Øª', 'error');
      }
    } catch {
      showToast('ØªØ¹Ø°Ø± Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ø§Ù„Ø®Ø§Ø¯Ù… Ù„ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„ÙˆÙ‚Øª', 'error');
    } finally {
      setIsAdjustingExamTime(false);
    }
  };

  // Zero-quota cross-group student search for adding visiting/guest students (e.g. Rawan)
  useEffect(() => {
    if (!showGuestAdder) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsSearchingGuests(true);
      try {
        const qs = guestSearchQuery.trim() ? `?q=${encodeURIComponent(guestSearchQuery.trim())}` : '';
        const res = await fetch(`/api/lab/find-student${qs}`, {
          headers: getStaffAuthHeaders(false)
        });
        const data = await res.json();
        if (!cancelled && data?.success && Array.isArray(data.students)) {
          setGuestSearchResults(data.students);
        }
      } catch {
        // silent
      } finally {
        if (!cancelled) setIsSearchingGuests(false);
      }
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [showGuestAdder, guestSearchQuery, getStaffAuthHeaders]);

  const handleAddGuestStudent = useCallback(async (candidate: {
    id: string;
    code: string;
    fullName: string;
    groupId?: string;
    groupName?: string;
    branchId?: string;
    photoUrl?: string;
  }, alsoBroadcastExam = false) => {
    const cleanCode = String(candidate.code || '').trim().toUpperCase();
    const guestEntry = {
      id: candidate.id || `guest-${cleanCode || Date.now()}`,
      code: cleanCode,
      fullName: candidate.fullName || cleanCode || 'Ø·Ø§Ù„Ø¨ Ø¶ÙŠÙ',
      name: candidate.fullName || cleanCode || 'Ø·Ø§Ù„Ø¨ Ø¶ÙŠÙ',
      phone: '',
      groupId: candidate.groupId || '',
      branchId: candidate.branchId || activeBranchId,
      photoUrl: candidate.photoUrl || '',
      totalPoints: 0,
      status: 'active',
      __guestGroupName: candidate.groupName || 'Ù…Ø¬Ù…ÙˆØ¹Ø© Ø£Ø®Ø±Ù‰'
    } as unknown as Trainee & { __guestGroupName?: string };

    setGuestLabTrainees((prev) => {
      const exists = prev.some(
        (g) =>
          String(g.id) === String(guestEntry.id) ||
          (cleanCode && String(g.code || (g as any).studentCode || '').trim().toUpperCase() === cleanCode)
      );
      return exists ? prev : [guestEntry, ...prev];
    });
    setAttendanceMap((prev) => (prev[guestEntry.id] ? prev : { ...prev, [guestEntry.id]: 'present' }));
    showToast(`âž• ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© "${guestEntry.fullName}" ÙƒØ·Ø§Ù„Ø¨ Ø¶ÙŠÙ ÙÙŠ Ø§Ù„Ù…Ø¹Ù…Ù„ ÙˆØ§Ù„Ø§Ø®ØªØ¨Ø§Ø±!`, 'success');

    if (alsoBroadcastExam && selectedExamObj) {
      await handleSendExamToSingleStudent(guestEntry);
    }
  }, [activeBranchId, selectedExamObj, handleSendExamToSingleStudent, showToast]);

  const handleRemoveGuestStudent = useCallback((studentId: string, studentCode?: string) => {
    const codeUpper = String(studentCode || '').trim().toUpperCase();
    setGuestLabTrainees((prev) =>
      prev.filter(
        (g) =>
          String(g.id) !== String(studentId) &&
          (!codeUpper || String(g.code || (g as any).studentCode || '').trim().toUpperCase() !== codeUpper)
      )
    );
    showToast('ØªÙ…Øª Ø¥Ø²Ø§Ù„Ø© Ø§Ù„Ø·Ø§Ù„Ø¨ Ø§Ù„Ø¶ÙŠÙ Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ù…Ø¤Ù‚ØªØ©', 'info');
  }, [showToast]);

  const liveOnlineCodeSet = useMemo(() => {
    const s = new Set<string>();
    liveConnectedStudents.forEach((c) => {
      if (c.studentCode) s.add(String(c.studentCode).trim().toUpperCase());
    });
    devices.forEach((d: any) => {
      if (d?.isOnline && d?.currentTraineeCode) {
        s.add(String(d.currentTraineeCode).trim().toUpperCase());
      }
    });
    return s;
  }, [liveConnectedStudents, devices]);

  const getStudentLiveState = useCallback((trainee: Trainee, savedResult?: RichExamResult) => {
    const codeUpper = String(trainee.code || (trainee as any).studentCode || '').trim().toUpperCase();
    const idUpper = String(trainee.id || '').trim().toUpperCase();
    const progress =
      (codeUpper && liveExamProgressMap[codeUpper]) ||
      (idUpper && liveExamProgressMap[idUpper]) ||
      null;
    const isOnline =
      (codeUpper && liveOnlineCodeSet.has(codeUpper)) ||
      devices.some((d: any) => d?.isOnline && d?.currentTraineeId === trainee.id);
    const isBroadcastForThisExam = Boolean(selectedExamObj && activeBroadcast?.examId === selectedExamObj.id);
    const targetList = Array.isArray(activeBroadcast?.targetStudentIds)
      ? activeBroadcast.targetStudentIds.map((t: any) => String(t).trim().toUpperCase())
      : [];
    const isTargeted =
      isBroadcastForThisExam &&
      (activeBroadcast?.mode !== 'makeup' ||
        targetList.length === 0 ||
        (idUpper && targetList.includes(idUpper)) ||
        (codeUpper && targetList.includes(codeUpper)));
    const isAutoSavedOnly = Boolean((savedResult as any)?.isAutoSavedProgress);
    const isSubmitted = Boolean(
      progress?.status === 'submitted' ||
      (savedResult && !isAutoSavedOnly && savedResult.attendanceStatus !== 'absent' && savedResult.score !== undefined && savedResult.score !== null)
    );
    return { isOnline, isTargeted, isSubmitted, isAutoSavedOnly, progress };
  }, [liveExamProgressMap, liveOnlineCodeSet, devices, selectedExamObj, activeBroadcast]);

  const liveSummaryCounts = useMemo(() => {
    let online = 0;
    let targeted = 0;
    let inProgress = 0;
    let submitted = 0;
    let offline = 0;
    let cheatWarnings = 0;
    examRosterRows.forEach(({ trainee, savedResult }) => {
      const st = getStudentLiveState(trainee, savedResult);
      if (st.isOnline) online++;
      else offline++;
      if (st.isTargeted) targeted++;
      if (st.isSubmitted) submitted++;
      else if (st.progress?.status === 'in_progress' || st.progress?.status === 'opened') inProgress++;
      if ((st.progress?.cheatWarningsCount || 0) > 0 || (Number((savedResult as any)?.cheatWarningsCount) || 0) > 0) {
        cheatWarnings++;
      }
    });
    return { online, targeted, inProgress, submitted, offline, cheatWarnings };
  }, [examRosterRows, getStudentLiveState]);

  const handleSaveInlineExamGrades = useCallback(async (opts?: { silent?: boolean }) => {
    const isSilent = Boolean(opts?.silent);
    if (!selectedExamObj) return;
    const totalMarks = Number(selectedExamObj.totalMarks) || 100;
    const dirtyIds = dirtyInlineTraineeIdsRef.current;
    const payloadResults = examRosterRows
      .map(({ trainee }) => {
        if (isSilent && !dirtyIds.has(trainee.id)) return null;
        const draft = inlineDraftScores[trainee.id];
        if (!draft) return null;
        const isAbsent = draft.attendanceStatus === 'absent';
        const hasScore = draft.score !== '' && !isNaN(Number(draft.score));
        if (!isAbsent && !hasScore) return null;
        const scoreVal = isAbsent ? 0 : Math.max(Number(draft.score) || 0, 0);
        return {
          traineeId: trainee.id,
          traineeName: trainee.fullName || trainee.name,
          traineeCode: trainee.code || '',
          score: scoreVal,
          attendanceStatus: draft.attendanceStatus,
          notes: draft.notes || ''
        };
      })
      .filter(Boolean);

    if (payloadResults.length === 0) {
      if (!isSilent) {
        showToast('ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ Ø¯Ø±Ø¬Ø© Ø·Ø§Ù„Ø¨ ÙˆØ§Ø­Ø¯ Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„ Ù‚Ø¨Ù„ Ø§Ù„Ø­ÙØ¸', 'warning');
      }
      return;
    }

    if (isSilent) setInlineAutosaveState('saving');
    else setIsSavingInlineGrades(true);
    try {
      await api.saveExamResultsBatch(selectedExamObj.id, {
        results: payloadResults,
        totalMarks
      });
      if (isSilent) {
        payloadResults.forEach((p: any) => dirtyInlineTraineeIdsRef.current.delete(p.traineeId));
        setInlineAutosaveState('saved');
        setInlineAutosaveTime(new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      } else {
        dirtyInlineTraineeIdsRef.current.clear();
        await loadSelectedExamResults(selectedExamObj.id);
        if (isTrainerScoped) {
          onRefreshTrainerDataRef.current?.();
        } else if (refreshCoreData) {
          refreshCoreData();
        }
        setInlineAutosaveState('saved');
        setInlineAutosaveTime(new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        audioService.playStarSuccess();
        showToast(`ØªÙ… Ø­ÙØ¸ ÙˆÙ…Ø²Ø§Ù…Ù†Ø© Ø¯Ø±Ø¬Ø§Øª ${payloadResults.length} Ù…ØªØ¯Ø±Ø¨ ÙÙŠ "${selectedExamObj.title}" Ø¨Ù†Ø¬Ø§Ø­! ÙˆØªÙ… Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ø¯Ø±Ø¬Ø§Øª Ø§Ù„Ù…Ø­Ø¯Ø«Ø© Ù„Ù„Ø·Ù„Ø§Ø¨ ÙÙˆØ±Ø§Ù‹ âœ…`, 'success');
      }
    } catch (err: any) {
      if (isSilent) {
        setInlineAutosaveState('error');
      } else {
        showToast(err?.message || 'Ø­Ø¯Ø« Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ Ø­ÙØ¸ Ø§Ù„Ø¯Ø±Ø¬Ø§Øª', 'error');
      }
    } finally {
      if (!isSilent) setIsSavingInlineGrades(false);
    }
  }, [selectedExamObj, examRosterRows, inlineDraftScores, loadSelectedExamResults, isTrainerScoped, refreshCoreData, showToast]);

  // Debounced autosave for trainer manual inline grade/note edits so no entered grade is ever lost
  useEffect(() => {
    if (!selectedExamObj?.id) return;
    if (dirtyInlineTraineeIdsRef.current.size === 0) return;
    if (inlineAutosaveTimerRef.current) clearTimeout(inlineAutosaveTimerRef.current);
    inlineAutosaveTimerRef.current = setTimeout(() => {
      handleSaveInlineExamGrades({ silent: true });
    }, 2200);
    return () => {
      if (inlineAutosaveTimerRef.current) clearTimeout(inlineAutosaveTimerRef.current);
    };
  }, [inlineDraftScores, selectedExamObj?.id, handleSaveInlineExamGrades]);

  const handleBatchPrintInlineExamCertificates = (mode: 'top_only' | 'top_three' | 'all_passed') => {
    if (!selectedExamObj) return;
    const totalMarks = Number(selectedExamObj.totalMarks) || 100;
    const passingMarks = Number(selectedExamObj.passingMarks) || Math.ceil(totalMarks * 0.5);

    const eligible = examRosterRows.filter(({ trainee, savedResult }) => {
      const draft = inlineDraftScores[trainee.id];
      if (draft?.attendanceStatus === 'absent') return false;
      const rawScoreStr = draft && draft.score !== ''
        ? String(draft.score).trim()
        : (savedResult && savedResult.attendanceStatus !== 'absent' && savedResult.score !== undefined && savedResult.score !== null ? String(savedResult.score).trim() : '');
      const sc = Number(rawScoreStr);
      if (rawScoreStr === '' || isNaN(sc) || sc <= 0 || sc < passingMarks) return false;
      const rank = examStatsAndRanks.rankMap[trainee.id] || 999;
      if (mode === 'top_only') return rank === 1 || (examStatsAndRanks.highest > 0 && sc === examStatsAndRanks.highest);
      if (mode === 'top_three') return rank <= 3;
      return true;
    });

    if (eligible.length === 0) {
      showToast('Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¯Ø±Ø¬Ø§Øª Ù…Ø±ØµÙˆØ¯Ø© Ù„Ø·Ù„Ø§Ø¨ Ù†Ø§Ø¬Ø­ÙŠÙ† Ø£Ùˆ Ø£ÙˆØ§Ø¦Ù„ Ù„Ù„Ø·Ø¨Ø§Ø¹Ø© Ø­Ø§Ù„ÙŠØ§Ù‹', 'warning');
      return;
    }

    const logoUrl = getEffectiveCenterLogo(settings?.logoUrl);
    const certsHtml = eligible.map(({ trainee, savedResult }, idx) => {
      const draft = inlineDraftScores[trainee.id];
      const rawScoreStr = draft && draft.score !== '' ? draft.score : String(savedResult?.score ?? totalMarks);
      const sc = Number(rawScoreStr) || 0;
      const rank = examStatsAndRanks.rankMap[trainee.id] || 1;
      const gObj = groups.find((g) => g.id === (trainee.groupId || selectedExamObj.groupId || effectiveGroup?.id));
      const cObj = courses.find((c) => c.id === (trainee.courseId || selectedExamObj.courseId || gObj?.courseId));
      const trObj = trainers.find((tr) => tr.id === (cObj?.trainerId || gObj?.trainerId || selectedExamObj.trainerId));
      const cName = cObj?.name || selectedExamObj.courseName || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©';

      const wording = buildExamCertificateText({
        examTitle: selectedExamObj.title,
        score: sc,
        totalMarks,
        rank,
        courseName: cName
      });
      const serialNumber = `${cObj?.code || 'ICT'}-${trainee.code || `C${idx + 1}`}-C${rank}`;

      api.createCertificate({
        certificateNumber: serialNumber,
        serialNumber,
        traineeId: trainee.id,
        traineeCode: trainee.code,
        traineeName: trainee.fullName || trainee.name,
        courseId: cObj?.id || selectedExamObj.courseId,
        courseName: cName,
        groupId: gObj?.id || '',
        groupName: gObj?.name || '',
        branchId: trainee.branchId || activeBranchId || 'branch-1',
        issueDate: selectedExamObj.examDate || new Date().toISOString().split('T')[0],
        grade: `${wording.awardTitle} (${sc}/${totalMarks})`,
        awardTitle: wording.awardTitle,
        customPraise: wording.customPraise,
        certificateText: wording.customPraise,
        lectureTitle: `${selectedExamObj.title} (${sc}/${totalMarks})`,
        pointsEarned: wording.points,
        starsCount: wording.stars,
        trainerName: trObj?.name || trainerScope?.trainer.name || 'Ø§Ù„Ù…Ø­Ø§Ø¶Ø± Ø§Ù„Ù…Ø´Ø±Ù',
        managerName: settings?.managerName || 'Ø¯. Ù…Ø­Ù…Ø¯ Ø±Ù…Ø¶Ø§Ù† Ø¨Ø®ÙŠØª',
        certificateTitle: rank === 1 ? 'ÙˆØ³Ø§Ù… ØªÙ…ÙŠØ² ÙˆØªÙÙˆÙ‚' : 'Ø´Ù‡Ø§Ø¯Ø© Ø´ÙƒØ± ÙˆØªÙ‚Ø¯ÙŠØ±',
        type: rank === 1 ? 'excellence' : 'appreciation',
        templateTheme: batchCertTheme,
        qrPayload: serialNumber
      }).catch(() => {});

      return buildA4CertificateStandaloneHtml({
        id: `inline-batch-${trainee.id}`,
        certificateTitle: rank === 1 ? 'ÙˆØ³Ø§Ù… ØªÙ…ÙŠØ² ÙˆØªÙÙˆÙ‚' : 'Ø´Ù‡Ø§Ø¯Ø© Ø´ÙƒØ± ÙˆØªÙ‚Ø¯ÙŠØ±',
        type: rank === 1 ? 'excellence' : 'appreciation',
        traineeName: trainee.fullName || trainee.name,
        traineeCode: trainee.code,
        traineePhoto: getResolvedTraineePhoto(trainee) || trainee.photoUrl || '',
        courseName: cName,
        groupName: gObj?.name || '',
        grade: `${wording.awardTitle} (${sc}/${totalMarks})`,
        awardTitle: wording.awardTitle,
        customPraise: wording.customPraise,
        lectureTitle: `${selectedExamObj.title} (${sc}/${totalMarks})`,
        issueDate: selectedExamObj.examDate || new Date().toISOString().split('T')[0],
        serialNumber,
        trainerName: trObj?.name || trainerScope?.trainer.name || 'Ø§Ù„Ù…Ø­Ø§Ø¶Ø± Ø§Ù„Ù…Ø´Ø±Ù',
        managerName: settings?.managerName || 'Ø¯. Ù…Ø­Ù…Ø¯ Ø±Ù…Ø¶Ø§Ù† Ø¨Ø®ÙŠØª',
        logoUrl,
        signatureImageUrl: settings?.signatureImageUrl,
        trainerSignatureUrl: settings?.trainerSignatureUrl,
        templateTheme: batchCertTheme,
        pointsEarned: wording.points,
        starsCount: wording.stars
      });
    });

    const modeLabel = mode === 'top_only' ? 'Ø§Ù„Ø£ÙˆØ§Ø¦Ù„' : mode === 'top_three' ? 'Ø§Ù„Ø«Ù„Ø§Ø«Ø©_Ø§Ù„Ø£ÙˆØ§Ø¦Ù„' : 'Ø§Ù„Ù†Ø§Ø¬Ø­ÙŠÙ†';
    if (printBatchCertificatesAsA4Pdf(certsHtml, `Ø´Ù‡Ø§Ø¯Ø§Øª_${modeLabel}_${selectedExamObj.title}`)) {
      showToast(`ØªÙ… ØªØ¬Ù‡ÙŠØ² Ù…Ù„Ù PDF Ù…ÙˆØ­Ø¯ Ù„Ø·Ø¨Ø§Ø¹Ø© ${eligible.length} Ø´Ù‡Ø§Ø¯Ø© Ø¯ÙØ¹Ø© ÙˆØ§Ø­Ø¯Ø© (A4)! ðŸ–¨ï¸ðŸ¥‡`, 'success');
      audioService.playClapping(2);
    }
  };

  const handleSaveInlineExamMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamObj || !editExamTitle.trim()) return;
    setIsSavingExamMeta(true);
    try {
      await api.updateExam(selectedExamObj.id, {
        title: editExamTitle.trim(),
        examDate: editExamDate || selectedExamObj.examDate,
        totalMarks: Number(editExamTotalMarks) || 100,
        passingMarks: Number(editExamPassingMarks) || 50
      });
      await loadExamsList();
      setIsEditingExamMeta(false);
      showToast('ØªÙ… ØªØ­Ø¯ÙŠØ« Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø¨Ù†Ø¬Ø§Ø­ âœ…', 'success');
    } catch (err: any) {
      showToast(err?.message || 'ØªØ¹Ø°Ø± ØªØ¹Ø¯ÙŠÙ„ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±', 'error');
    } finally {
      setIsSavingExamMeta(false);
    }
  };

  const handleDeleteExamConfirmed = async (examId: string) => {
    try {
      await api.deleteExam(examId).catch(() => {});
      markExamDeletedLocally(examId);
      setConfirmDeleteExamId(null);
      if (selectedExamId === examId) setSelectedExamId('');
      await loadExamsList();
      showToast('ØªÙ… Ø­Ø°Ù Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø¨Ù†Ø¬Ø§Ø­', 'info');
    } catch (err: any) {
      showToast(err?.message || 'ØªØ¹Ø°Ø± Ø­Ø°Ù Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±', 'error');
    }
  };

  const buildExecutiveRows = () => {
    if (!selectedExamObj) return [];
    const totalMarks = Number(selectedExamObj.totalMarks) || 100;
    return examRosterRows.map(({ trainee, savedResult }, idx) => {
      const draft = inlineDraftScores[trainee.id] || { score: '', attendanceStatus: 'present' as const, notes: '' };
      const scoreNum = Number(draft.score);
      const isGraded = draft.attendanceStatus === 'absent' || (draft.score !== '' && !isNaN(scoreNum));
      const pct =
        isGraded && draft.attendanceStatus !== 'absent'
          ? Math.round((scoreNum / Math.max(totalMarks, 1)) * 100)
          : 0;

      let rating = 'Ù„Ù… ÙŠÙØ±ØµØ¯';
      if (draft.attendanceStatus === 'absent') rating = 'ØºØ§Ø¦Ø¨';
      else if (isGraded) {
        if (pct >= 90) rating = 'Ù…Ù…ØªØ§Ø²';
        else if (pct >= 80) rating = 'Ø¬ÙŠØ¯ Ø¬Ø¯Ø§Ù‹';
        else if (pct >= 65) rating = 'Ø¬ÙŠØ¯';
        else if (pct >= 50) rating = 'Ù…Ù‚Ø¨ÙˆÙ„';
        else rating = 'Ø±Ø§Ø³Ø¨';
      }

      return {
        index: idx + 1,
        rank: examStatsAndRanks.rankMap[trainee.id] || null,
        traineeId: trainee.id,
        traineeCode: trainee.code || '',
        traineeName: trainee.fullName || trainee.name,
        attendanceStatus: draft.attendanceStatus,
        score: isGraded ? (draft.attendanceStatus === 'absent' ? 0 : scoreNum) : null,
        totalMarks,
        percentage: isGraded ? pct : null,
        rating,
        bonusMarks: Number((savedResult as any)?.bonusMarks || 0) || 0,
        notes: draft.notes,
        trainerEvaluation: String((savedResult as any)?.trainerEvaluation || ''),
        answerReview: (savedResult as any)?.answerReview
      };
    });
  };

  const handlePrintSelectedExamSheet = () => {
    if (!selectedExamObj) return;
    const totalMarks = Number(selectedExamObj.totalMarks) || 100;
    const passingMarks = Number(selectedExamObj.passingMarks) || Math.ceil(totalMarks * 0.5);
    const groupObj = groups.find((g) => g.id === (selectedExamObj.groupId || effectiveGroup?.id));
    const courseObj = courses.find((c) => c.id === (selectedExamObj.courseId || groupObj?.courseId));
    const trainerObj = trainers.find((tr) => tr.id === (selectedExamObj.trainerId || groupObj?.trainerId));
    const rowsForPrint = buildExecutiveRows();

    setPrintData({
      type: 'exam_results',
      title: `ÙƒØ´Ù Ø¯Ø±Ø¬Ø§Øª ÙˆÙ†ØªØ§Ø¦Ø¬: ${selectedExamObj.title}`,
      data: {
        examTitle: selectedExamObj.title,
        examDate: selectedExamObj.examDate || new Date().toISOString().split('T')[0],
        totalMarks,
        passingMarks,
        courseName: courseObj?.name || selectedExamObj.courseName || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©',
        groupName: groupObj?.name || selectedExamObj.groupName || 'Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø©',
        trainerName: trainerObj?.name || selectedExamObj.trainerName || 'Ø§Ù„Ù…Ø­Ø§Ø¶Ø± Ø§Ù„Ù…Ø´Ø±Ù',
        stats: {
          total: examStatsAndRanks.total,
          graded: examStatsAndRanks.graded,
          passed: examStatsAndRanks.passed,
          avg: examStatsAndRanks.avg,
          highest: examStatsAndRanks.highest,
          passRate:
            examStatsAndRanks.graded > 0
              ? Math.round((examStatsAndRanks.passed / examStatsAndRanks.graded) * 100)
              : 0
        },
        rows: rowsForPrint
      }
    });
  };

  const handlePrintExecutiveA4Report = () => {
    if (!selectedExamObj) return;
    const totalMarks = Number(selectedExamObj.totalMarks) || 100;
    const passingMarks = Number(selectedExamObj.passingMarks) || Math.ceil(totalMarks * 0.5);
    const groupObj = groups.find((g) => g.id === (selectedExamObj.groupId || effectiveGroup?.id));
    const courseObj = courses.find((c) => c.id === (selectedExamObj.courseId || groupObj?.courseId));
    const trainerObj = trainers.find((tr) => tr.id === (selectedExamObj.trainerId || groupObj?.trainerId));

    printExecutiveExamReport({
      examTitle: selectedExamObj.title,
      examDate: selectedExamObj.examDate || new Date().toISOString().split('T')[0],
      totalMarks,
      passingMarks,
      courseName: courseObj?.name || selectedExamObj.courseName || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©',
      groupName: groupObj?.name || selectedExamObj.groupName || 'Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø©',
      trainerName: trainerObj?.name || selectedExamObj.trainerName || 'Ø§Ù„Ù…Ø­Ø§Ø¶Ø± Ø§Ù„Ù…Ø´Ø±Ù',
      centerName: settings?.centerName,
      logoUrl: getEffectiveCenterLogo(settings?.logoUrl),
      signatureImageUrl: settings?.signatureImageUrl,
      trainerSignatureUrl: settings?.trainerSignatureUrl,
      stats: {
        total: examStatsAndRanks.total,
        graded: examStatsAndRanks.graded,
        passed: examStatsAndRanks.passed,
        avg: examStatsAndRanks.avg,
        highest: examStatsAndRanks.highest,
        passRate:
          examStatsAndRanks.graded > 0
            ? Math.round((examStatsAndRanks.passed / examStatsAndRanks.graded) * 100)
            : 0
      },
      rows: buildExecutiveRows()
    });
    showToast('ØªÙ… ØªØ¬Ù‡ÙŠØ² Ø§Ù„ØªÙ‚Ø±ÙŠØ± Ø§Ù„Ø±Ø³Ù…ÙŠ Ø§Ù„Ø´Ø§Ù…Ù„ (A4 PDF) Ù„Ù„Ø·Ø¨Ø§Ø¹Ø© ÙˆØ§Ù„Ø­ÙØ¸!', 'success');
  };

  // Answer tallies calculation for projector bar charts
  const answersList = useMemo(() => {
    return Object.values(activeQuickQuestion?.answers || {}) as any[];
  }, [activeQuickQuestion]);

  const tallyCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    if (activeQuickQuestion?.options) {
      activeQuickQuestion.options.forEach((opt: any) => {
        counts[opt.key] = 0;
      });
    }
    answersList.forEach((ans: any) => {
      const k = ans.answer;
      counts[k] = (counts[k] || 0) + 1;
    });
    return counts;
  }, [activeQuickQuestion, answersList]);

  const branchName = useMemo(() => {
    if (!activeBranchId || activeBranchId === 'all') return 'Ø¬Ù…ÙŠØ¹ Ø§Ù„ÙØ±ÙˆØ¹';
    return branches.find(b => b.id === activeBranchId)?.name || 'Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ù…Ø­Ø¯Ø¯';
  }, [branches, activeBranchId]);

  return (
    <div className="space-y-4 animate-fadeIn pb-16 font-sans dir-rtl text-right w-full max-w-full overflow-x-hidden" dir="rtl">
      
      {/* FLUID RESPONSIVE 4 | CENTER | 4 HEADER (Zero horizontal scroll on laptop/desktop) */}
      <div className="bg-gradient-to-b from-white via-slate-50/70 to-indigo-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950/90 border border-slate-200/90 dark:border-slate-700/80 border-b-[3px] border-b-indigo-200/90 dark:border-b-indigo-900/80 px-2 py-1.5 rounded-2xl shadow-[0_4px_14px_-6px_rgba(79,70,229,0.16)] dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45)] flex flex-col gap-1.5 relative z-30 w-full min-w-0">
        {/* Desktop & Laptop Fluid Single-Row Layout (Strictly no wrapping) */}
        <div className="hidden md:flex flex-nowrap items-center justify-between gap-1 xl:gap-1.5 w-full min-w-0 py-0.5 overflow-x-auto">
          {/* ZONE 1 (RIGHT): Group Selector + Core Navigation Tabs */}
          <div className="flex flex-nowrap items-center gap-1 min-w-0 shrink">
            <select
              value={selectedGroupId}
              onChange={(e) => {
                const prev = selectedGroupId;
                const next = e.target.value;
                setSelectedGroupId(next);
                try {
                  if (next === 'auto') {
                    localStorage.removeItem('nagah_active_group_override_day_v1');
                  } else {
                    localStorage.setItem('nagah_active_group_override_day_v1', new Date().toISOString().slice(0, 10));
                  }
                } catch {}

                if (prev !== next) {
                  void terminateAllLabBroadcasts({
                    closeNagahHoot: true,
                    clearExamBroadcast: true,
                    toastMessage: 'ØªÙ… Ø­ÙØ¸ ØªÙ‚Ø¯Ù… Ø§Ù„Ø·Ù„Ø§Ø¨ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ ÙˆØ¥ØºÙ„Ø§Ù‚ Ø§Ù„Ø¨Ø«ÙˆØ« Ø§Ù„Ø³Ø§Ø¨Ù‚Ø© Ù…Ø¹ ØªØ¨Ø¯ÙŠÙ„ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø©'
                  });
                }

                // Keep connected lab students logged in when switching groups â€” only explicit "ØªÙØ±ÙŠØº Ø§Ù„Ù…Ø¹Ù…Ù„ / Ø¥Ù†Ù‡Ø§Ø¡" disconnects them.
              }}
              className="w-[118px] xl:w-[136px] h-7 bg-white dark:bg-slate-950 border border-indigo-200/90 dark:border-slate-700 text-slate-900 dark:text-white text-[10.5px] font-bold rounded-lg px-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 truncate cursor-pointer min-w-0 shrink-0"
              title={
                scheduleMatch.group
                  ? `Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø§Ù„Ù†Ø´Ø·Ø©: ${scheduleMatch.group.name}${scheduleMatch.matchedTimeRange ? ` (${scheduleMatch.matchedTimeRange})` : ''}`
                  : 'Ø§Ø®ØªØ± Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø§Ù„Ù†Ø´Ø·Ø©'
              }
            >
              <option value="auto">
                ðŸ•’ ØªÙ„Ù‚Ø§Ø¦ÙŠ{scheduleMatch.group ? `: ${scheduleMatch.group.name}` : ''}
              </option>
              {isTrainerScoped ? (
                <option value="all_branch">ÙƒÙ„ Ø·Ù„Ø§Ø¨Ùƒ ({trainees.length})</option>
              ) : (
                <option value="all_branch">ÙƒÙ„ Ø·Ù„Ø§Ø¨ Ø§Ù„ÙØ±Ø¹ ({trainees.filter(t => !activeBranchId || activeBranchId === 'all' || t.branchId === activeBranchId).length})</option>
              )}
              {buildStructuredGroupOptgroups(branchGroups, courses).map((sec) => (
                <optgroup key={sec.key} label={sec.label}>
                  {sec.groups.map((g) => {
                    const count = trainees.filter(t => t.groupId === g.id || (t as any).currentGroupId === g.id || (Array.isArray(g.traineeIds) && g.traineeIds.includes(t.id))).length;
                    const crsName = courses.find(c => c.id === g.courseId)?.title || courses.find(c => c.id === g.courseId)?.name || '';
                    const isNow = scheduleMatch.reason === 'live_now' && scheduleMatch.group?.id === g.id;
                    return (
                      <option key={g.id} value={g.id}>
                        {isNow ? 'â— Ø§Ù„Ø¢Ù†: ' : ''}{g.name}{crsName ? ` (${crsName})` : ''} [{count}]
                      </option>
                    );
                  })}
                </optgroup>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setActiveTab('roster')}
              title={`Ø³Ø¬Ù„ Ø§Ù„Ø­Ø¶ÙˆØ± (${presentCount} Ø­Ø§Ø¶Ø±)`}
              className={`h-7 px-2 rounded-lg font-bold text-[10.5px] flex items-center gap-1 border transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-95 ${
                activeTab === 'roster'
                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-indigo-900 dark:text-indigo-200 border-indigo-200/80 dark:border-indigo-900/60 hover:bg-indigo-50 dark:hover:bg-indigo-950/60'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>Ø§Ù„Ø­Ø¶ÙˆØ±</span>
              <span className={`text-[9.5px] font-mono tabular-nums px-1 rounded ${activeTab === 'roster' ? 'bg-indigo-700 text-white' : 'bg-indigo-100 dark:bg-indigo-900/80 text-indigo-950 dark:text-indigo-200'}`}>{presentCount}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              title="Ø§Ù„Ø¨Ø« ÙˆØ§Ù„Ø´Ø§Ø´Ø© Ø§Ù„Ù…Ø¨Ø§Ø´Ø±Ø©"
              className={`h-7 px-2 rounded-lg font-bold text-[10.5px] flex items-center gap-1 border transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-95 ${
                activeTab === 'studio'
                  ? 'bg-orange-600 text-white border-orange-700 shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-orange-900 dark:text-orange-200 border-orange-200/80 dark:border-orange-900/60 hover:bg-orange-50 dark:hover:bg-orange-950/60'
              }`}
            >
              <MonitorUp className="w-3.5 h-3.5 shrink-0" />
              <span>Ø§Ù„Ø¨Ø«</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('activities')}
              title="Ø§Ù„Ø£Ù†Ø´Ø·Ø© ÙˆØ§Ù„ØªØ·Ø¨ÙŠÙ‚Ø§Øª"
              className={`h-7 px-2 rounded-lg font-bold text-[10.5px] flex items-center gap-1 border transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-95 ${
                activeTab === 'activities'
                  ? 'bg-sky-600 text-white border-sky-700 shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-sky-900 dark:text-sky-200 border-sky-200/80 dark:border-sky-900/60 hover:bg-sky-50 dark:hover:bg-sky-950/60'
              }`}
            >
              <Tv className="w-3.5 h-3.5 shrink-0" />
              <span>Ø§Ù„Ø£Ù†Ø´Ø·Ø©</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenNagahHoot(null)}
              title="ØªØ­Ø¯ÙŠ Ù†Ø¬Ø§Ø­ Ù‡ÙˆØª Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠ Ø§Ù„Ù…Ø¨Ø§Ø´Ø±"
              className="h-7 px-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white border border-violet-700 active:scale-95 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer transition-all whitespace-nowrap shrink-0 shadow-xs"
            >
              <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300 shrink-0" />
              <span>Ù†Ø¬Ø§Ø­ Ù‡ÙˆØª</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('recap')}
              title="Ù…Ù„Ø®ØµØ§Øª Ø§Ù„Ø­ØµØµ"
              className={`h-7 px-2 rounded-lg font-bold text-[10.5px] flex items-center gap-1 border transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-95 ${
                activeTab === 'recap'
                  ? 'bg-amber-600 text-white border-amber-700 shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-200 border-amber-200/80 dark:border-amber-900/60 hover:bg-amber-50 dark:hover:bg-amber-950/60'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Ø§Ù„Ù…Ù„Ø®ØµØ§Øª</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('exams')}
              title="Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª ÙˆØ§Ù„ØªÙ‚ÙŠÙŠÙ…Ø§Øª"
              className={`h-7 px-2 rounded-lg font-bold text-[10.5px] flex items-center gap-1 border transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-95 ${
                activeTab === 'exams'
                  ? 'bg-rose-600 text-white border-rose-700 shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-rose-900 dark:text-rose-200 border-rose-200/80 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/60'
              }`}
            >
              <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
              <span>Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('final_revision')}
              title="ÙˆØ¶Ø¹ Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø© Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠØ© (Ø´Ø±Ø§Ø¦Ø­ + Ù…Ø¤Ù‚Øª Ø§Ù„Ù…Ø­Ø§Ø¶Ø±Ø© + Ø¹Ø¬Ù„Ø© Ø§Ù„Ø¥Ù†Ù‚Ø§Ø° Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠØ©)"
              className={`h-7 px-2.5 rounded-lg font-black text-[10.5px] flex items-center gap-1 border transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-95 ${
                activeTab === 'final_revision'
                  ? 'bg-gradient-to-l from-indigo-600 to-amber-500 text-white border-indigo-700 shadow-xs'
                  : 'bg-gradient-to-l from-amber-50 to-indigo-50 dark:from-amber-950/50 dark:to-indigo-950/60 text-indigo-900 dark:text-amber-200 border-amber-300/80 dark:border-amber-700/60 hover:border-amber-500'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø© Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠØ©</span>
            </button>
          </div>

          {/* ZONE 2 (CENTER): Lab Toggle + Quick Interactive Micro-Tools Capsule */}
          <div className="flex flex-nowrap items-center justify-center gap-1 bg-slate-100/90 dark:bg-slate-800/80 px-1.5 py-0.5 rounded-xl border border-slate-200/80 dark:border-slate-700/70 shrink-0 mx-auto">
            {/* Centered Hero Anchor: Ø§Ù„Ù…Ø¹Ù…Ù„ Ù…ÙØªÙˆØ­ / Ø§ÙØªØ­ Ø§Ù„Ù…Ø¹Ù…Ù„ */}
            <button
              type="button"
              onClick={() =>
                toggleTrainerLabSession(
                  trainerScope?.trainer.branchId || activeBranchId,
                  trainerScope?.trainer.name || 'Ø§Ù„Ù…Ø­Ø§Ø¶Ø± Ø§Ù„Ù…Ø´Ø±Ù',
                  !isTrainerLabActive
                )
              }
              className={`h-6.5 px-2 font-bold text-[10.5px] rounded-lg flex items-center gap-1 transition-all cursor-pointer border active:scale-95 whitespace-nowrap shrink-0 shadow-2xs ${
                isTrainerLabActive
                  ? 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-500'
                  : 'bg-rose-600 text-white border-rose-700 hover:bg-rose-500'
              }`}
              title={isTrainerLabActive ? 'Ø§Ù„Ù…Ø¹Ù…Ù„ Ù…ÙØªÙˆØ­ â€” Ø§Ø¶ØºØ· Ù„Ù„Ø¥ØºÙ„Ø§Ù‚' : 'Ø§Ù„Ù…Ø¹Ù…Ù„ Ù…ØºÙ„Ù‚ â€” Ø§Ø¶ØºØ· Ù„Ù„ÙØªØ­'}
            >
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isTrainerLabActive ? 'bg-white animate-pulse' : 'bg-rose-200'}`} />
              <span>{isTrainerLabActive ? 'Ø§Ù„Ù…Ø¹Ù…Ù„ Ù…ÙØªÙˆØ­' : 'Ø§ÙØªØ­ Ø§Ù„Ù…Ø¹Ù…Ù„'}</span>
            </button>

            {/* Quick Tool: Ø¹Ø¬Ù„Ø© Ø§Ù„Ø­Ø¸ */}
            <button
              type="button"
              onClick={() => setIsFortuneWheelOpen(true)}
              title="Ø¹Ø¬Ù„Ø© Ø§Ù„Ø­Ø¸ Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠØ©"
              className="w-6.5 h-6.5 rounded-lg bg-white dark:bg-slate-700/90 text-orange-600 dark:text-orange-300 border border-slate-200 dark:border-slate-600 active:scale-95 flex items-center justify-center cursor-pointer hover:bg-orange-50 dark:hover:bg-slate-600 transition-all shrink-0"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>

            {/* Quick Tool: Ø§Ù„Ø£ÙŠØ¯ÙŠ Ø§Ù„Ù…Ø±ÙÙˆØ¹Ø© ÙˆØ±Ø³Ø§Ø¦Ù„ Ø§Ù„Ø·Ù„Ø§Ø¨ */}
            {(() => {
              const studentMsgCount = labStudentMessages.filter((m) => m.fromRole === 'student' && !m.acked).length;
              const totalAlerts = labRaisedHands.length + studentMsgCount + labStudentScreens.length;
              return (
                <button
                  type="button"
                  onClick={() => {
                    setLabInboxInitialTab(undefined);
                    setIsLabInboxOpen(true);
                  }}
                  title="Ø§Ù„Ø£ÙŠØ¯ÙŠ Ø§Ù„Ù…Ø±ÙÙˆØ¹Ø© ÙˆØ±Ø³Ø§Ø¦Ù„ ÙˆØ´Ø§Ø´Ø§Øª Ø§Ù„Ø·Ù„Ø§Ø¨"
                  className={`relative min-w-[26px] h-6.5 px-1 rounded-lg font-bold text-[10px] flex items-center justify-center gap-0.5 transition-all cursor-pointer border whitespace-nowrap active:scale-95 shrink-0 ${
                    totalAlerts > 0
                      ? 'bg-amber-400 text-slate-950 border-amber-500 animate-pulse font-black'
                      : 'bg-white dark:bg-slate-700/90 text-amber-600 dark:text-amber-300 border-slate-200 dark:border-slate-600 hover:bg-amber-50 dark:hover:bg-slate-600'
                  }`}
                >
                  <Hand className="w-3.5 h-3.5" />
                  {totalAlerts > 0 && (
                    <span className="min-w-[13px] h-3 px-0.5 rounded-full bg-slate-950 text-amber-300 text-[8.5px] font-black flex items-center justify-center tabular-nums">
                      {totalAlerts}
                    </span>
                  )}
                </button>
              );
            })()}

            {/* Quick Tool: Ø§Ù„Ø³Ø¨ÙˆØ±Ø© Ø§Ù„Ø°ÙƒÙŠØ© */}
            <button
              type="button"
              onClick={() => setIsWhiteboardOpen(true)}
              title="Ø§Ù„Ø³Ø¨ÙˆØ±Ø© Ø§Ù„Ø°ÙƒÙŠØ© Ø§Ù„Ù…Ø¨Ø§Ø´Ø±Ø©"
              className="w-6.5 h-6.5 rounded-lg bg-white dark:bg-slate-700/90 text-sky-600 dark:text-sky-300 border border-slate-200 dark:border-slate-600 active:scale-95 flex items-center justify-center cursor-pointer hover:bg-sky-50 dark:hover:bg-slate-600 transition-all shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
            </button>

            {/* Quick Tool: +5 Ù†Ø¬ÙˆÙ… Ù„Ù„Ø­Ø§Ø¶Ø±ÙŠÙ† */}
            <button
              type="button"
              onClick={() => handleMassAwardPresent(5)}
              title="+5 Ù†Ø¬ÙˆÙ… Ù„Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø·Ù„Ø§Ø¨ Ø§Ù„Ø­Ø§Ø¶Ø±ÙŠÙ†"
              className="w-6.5 h-6.5 rounded-lg bg-white dark:bg-slate-700/90 text-emerald-600 dark:text-emerald-300 border border-slate-200 dark:border-slate-600 active:scale-95 flex items-center justify-center cursor-pointer hover:bg-emerald-50 dark:hover:bg-slate-600 transition-all shrink-0"
            >
              <Star className="w-3.5 h-3.5 fill-current" />
            </button>

            {/* Quick Tool: Ø­ÙÙ„ Ø§Ù„ØªØªÙˆÙŠØ¬ */}
            <button
              type="button"
              onClick={handleEndSessionAndCeremony}
              title="Ø­ÙÙ„ Ø§Ù„ØªØªÙˆÙŠØ¬"
              className="w-6.5 h-6.5 rounded-lg bg-white dark:bg-slate-700/90 text-yellow-600 dark:text-yellow-300 border border-slate-200 dark:border-slate-600 active:scale-95 flex items-center justify-center cursor-pointer hover:bg-yellow-50 dark:hover:bg-slate-600 transition-all shrink-0"
            >
              <Trophy className="w-3.5 h-3.5" />
            </button>

            {/* Quick Tool: ØªÙØ±ÙŠØº Ø§Ù„Ù…Ø¹Ù…Ù„ */}
            <button
              type="button"
              onClick={handleResetLab}
              title="ØªÙØ±ÙŠØº Ø§Ù„Ù…Ø¹Ù…Ù„ Ù„Ø¬Ø±ÙˆØ¨ Ø¬Ø¯ÙŠØ¯"
              className="w-6.5 h-6.5 rounded-lg bg-white dark:bg-slate-700/90 text-rose-600 dark:text-rose-300 border border-slate-200 dark:border-slate-600 active:scale-95 flex items-center justify-center cursor-pointer hover:bg-rose-50 dark:hover:bg-slate-600 transition-all shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            {isTrainerScoped && trainerScope?.onOpenAddStudent && (
              <button
                type="button"
                onClick={() => trainerScope.onOpenAddStudent?.(effectiveGroup?.id)}
                title="Ø¥Ø¶Ø§ÙØ© Ø·Ø§Ù„Ø¨ Ø¬Ø¯ÙŠØ¯"
                className="w-6.5 h-6.5 rounded-lg bg-white dark:bg-slate-700/90 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 active:scale-95 flex items-center justify-center cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-600 transition-all shrink-0"
              >
                <UserPlus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* ZONE 3 (LEFT): Session Finalize Action */}
          <div className="flex flex-nowrap items-center gap-1 min-w-0 shrink-0">
            <button
              type="button"
              onClick={handleEndSessionAndCeremony}
              title="Ø¥Ù†Ù‡Ø§Ø¡ Ø§Ù„Ø­ØµØ© ÙˆÙ…Ø²Ø§Ù…Ù†Ø© Ø§Ù„Ø³Ø¬Ù„ Ø¯ÙØ¹Ø© ÙˆØ§Ø­Ø¯Ø©"
              className="h-7 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10.5px] border border-emerald-700 active:scale-95 cursor-pointer transition-all whitespace-nowrap shrink-0 flex items-center gap-1 shadow-xs"
            >
              <CheckCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Ø¥Ù†Ù‡Ø§Ø¡ ÙˆÙ…Ø²Ø§Ù…Ù†Ø©</span>
            </button>
          </div>
        </div>

        {/* Mobile Group Selector + Quick Lab Status Row */}
        <div className="flex md:hidden items-center gap-1.5 w-full">
          <select
            value={selectedGroupId}
            onChange={(e) => {
              const prev = selectedGroupId;
              const next = e.target.value;
              setSelectedGroupId(next);
              try {
                if (next === 'auto') {
                  localStorage.removeItem('nagah_active_group_override_day_v1');
                } else {
                  localStorage.setItem('nagah_active_group_override_day_v1', new Date().toISOString().slice(0, 10));
                }
              } catch {}
              if (prev !== next) {
                void terminateAllLabBroadcasts({
                  closeNagahHoot: true,
                  clearExamBroadcast: true,
                  toastMessage: 'ØªÙ… Ø­ÙØ¸ ØªÙ‚Ø¯Ù… Ø§Ù„Ø·Ù„Ø§Ø¨ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ ÙˆØ¥ØºÙ„Ø§Ù‚ Ø§Ù„Ø¨Ø«ÙˆØ« Ø§Ù„Ø³Ø§Ø¨Ù‚Ø© Ù…Ø¹ ØªØ¨Ø¯ÙŠÙ„ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø©'
                });
              }
              // Keep connected lab students logged in when switching groups â€” only explicit "ØªÙØ±ÙŠØº Ø§Ù„Ù…Ø¹Ù…Ù„ / Ø¥Ù†Ù‡Ø§Ø¡" disconnects them.
            }}
            className="bg-white dark:bg-slate-950 border border-indigo-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-black rounded-xl px-2.5 py-1.5 flex-1 min-w-0 truncate"
          >
            <option value="auto">ðŸ•’ ØªÙ„Ù‚Ø§Ø¦ÙŠ{scheduleMatch.group ? `: ${scheduleMatch.group.name}` : ''}</option>
            <option value="all_branch">ÙƒÙ„ Ø§Ù„Ø·Ù„Ø§Ø¨</option>
            {buildStructuredGroupOptgroups(branchGroups, courses).map((sec) => (
              <optgroup key={sec.key} label={sec.label}>
                {sec.groups.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              toggleTrainerLabSession(
                trainerScope?.trainer.branchId || activeBranchId,
                trainerScope?.trainer.name || 'Ø§Ù„Ù…Ø­Ø§Ø¶Ø± Ø§Ù„Ù…Ø´Ø±Ù',
                !isTrainerLabActive
              )
            }
            className={`px-2.5 py-1.5 font-black text-xs rounded-xl border border-b-[3px] whitespace-nowrap shrink-0 ${
              isTrainerLabActive
                ? 'bg-emerald-600 text-white border-emerald-700'
                : 'bg-rose-600 text-white border-rose-700'
            }`}
          >
            {isTrainerLabActive ? 'Ø§Ù„Ù…Ø¹Ù…Ù„ Ù…ÙØªÙˆØ­' : 'Ø§ÙØªØ­ Ø§Ù„Ù…Ø¹Ù…Ù„'}
          </button>
        </div>

        {/* MOBILE TOP TABS BAR (Cleanly positioned at TOP â€” zero collision with global app bottom nav) */}
        <nav
          aria-label="ØªØ¨ÙˆÙŠØ¨Ø§Øª Ø§Ù„Ø¬Ù„Ø³Ø© Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠØ©"
          className="md:hidden grid grid-cols-5 gap-1 pt-2 border-t border-slate-100 dark:border-slate-800"
        >
          {[
            { id: 'roster' as const, label: 'Ø§Ù„Ø­Ø¶ÙˆØ±', icon: Users, activeCls: 'bg-indigo-600 text-white shadow-xs' },
            { id: 'studio' as const, label: 'Ø§Ù„Ø¨Ø«', icon: MonitorUp, activeCls: 'bg-orange-600 text-white shadow-xs' },
            { id: 'activities' as const, label: 'Ø§Ù„Ø£Ù†Ø´Ø·Ø©', icon: Tv, activeCls: 'bg-sky-600 text-white shadow-xs' },
            { id: 'recap' as const, label: 'Ø§Ù„Ù…Ù„Ø®ØµØ§Øª', icon: BookOpen, activeCls: 'bg-amber-500 text-slate-950 shadow-xs' },
            { id: 'exams' as const, label: 'Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª', icon: FileCheck2, activeCls: 'bg-rose-600 text-white shadow-xs' }
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl min-h-[42px] cursor-pointer transition-all ${
                  active
                    ? `${item.activeCls} font-black`
                    : 'bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[10px] leading-tight truncate max-w-full">{item.label}</span>
              </button>
            );
          })}
        </nav>
        {/* LIVE STUDENT ALERTS BAR (Hands Raised, Help Messages, Live Student Screens â€” impossible to miss!) */}
        {(() => {
          const recentStudentMsgs = labStudentMessages.filter((m) => m.fromRole === 'student');
          if (labRaisedHands.length === 0 && labStudentScreens.length === 0 && recentStudentMsgs.length === 0) {
            return null;
          }
          const latestMsg = recentStudentMsgs[recentStudentMsgs.length - 1];
          return (
            <div className="pt-2 border-t border-amber-200/80 dark:border-amber-800/40 flex flex-wrap items-center gap-2">
              {labRaisedHands.map((h) => (
                <div
                  key={`alert-hand-${h.studentCode}`}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-600/60 text-amber-950 dark:text-amber-100 text-xs font-black shadow-xs"
                >
                  <Hand className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-bounce shrink-0" />
                  <span>âœ‹ {h.studentName} Ø±Ø§ÙØ¹ ÙŠØ¯Ù‡</span>
                  <button
                    type="button"
                    onClick={async () => {
                      setLabRaisedHands((prev) => prev.filter((x) => x.studentCode.toUpperCase() !== h.studentCode.toUpperCase()));
                      try {
                        await fetch('/api/lab/trainer-inbox/action', {
                          method: 'POST',
                          headers: getStaffAuthHeaders(true),
                          body: JSON.stringify({ action: 'ack_hand', studentCode: h.studentCode, studentName: h.studentName, reply: 'Ù…Ø§Ø´ÙŠ ØªÙ…Ø§Ù… â€” Ø´ÙØª Ø·Ù„Ø¨Ùƒ ðŸ‘' })
                        });
                      } catch {
                        trainerWsRef.current?.send('trainer:ack_hand', { studentCode: h.studentCode, studentName: h.studentName, reply: 'Ù…Ø§Ø´ÙŠ ØªÙ…Ø§Ù… â€” Ø´ÙØª Ø·Ù„Ø¨Ùƒ ðŸ‘' });
                      }
                    }}
                    className="px-2 py-0.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black cursor-pointer"
                  >
                    Ù…Ø§Ø´ÙŠ ðŸ‘
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLabInboxInitialTab('hands');
                      setIsLabInboxOpen(true);
                    }}
                    className="px-2 py-0.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 text-amber-900 dark:text-amber-200 text-[11px] font-black cursor-pointer"
                  >
                    Ø§Ù„ØªÙØ§ØµÙŠÙ„
                  </button>
                </div>
              ))}

              {labStudentScreens.map((sc) => (
                <button
                  key={`alert-screen-${sc.studentCode}`}
                  type="button"
                  onClick={() => {
                    setLabInboxInitialTab('screens');
                    setIsLabInboxOpen(true);
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/70 dark:hover:bg-emerald-900/70 border border-emerald-300 dark:border-emerald-600/60 text-emerald-950 dark:text-emerald-100 text-xs font-black shadow-xs cursor-pointer"
                >
                  <MonitorUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400 animate-pulse shrink-0" />
                  <span>ðŸ–¥ï¸ Ø´Ø§Ø´Ø© {sc.studentName} Ù…ØªØ§Ø­Ø© Ù„Ù„Ù…Ø´Ø§Ù‡Ø¯Ø© Ø§Ù„Ø¢Ù†</span>
                </button>
              ))}

              {latestMsg && (
                <button
                  type="button"
                  onClick={() => {
                    setLabInboxInitialTab('messages');
                    setIsLabInboxOpen(true);
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-sky-100 hover:bg-sky-200 dark:bg-sky-950/70 dark:hover:bg-sky-900/70 border border-sky-300 dark:border-sky-600/60 text-sky-950 dark:text-sky-100 text-xs font-black shadow-xs cursor-pointer max-w-full"
                >
                  <MessageSquare className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span className="truncate max-w-[260px] sm:max-w-md">
                    ðŸ’¬ {latestMsg.studentName}: {latestMsg.text}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-sky-600 text-white text-[10px] font-black shrink-0">
                    Ø±Ø¯ ({recentStudentMsgs.length})
                  </span>
                </button>
              )}
            </div>
          );
        })()}
      </div>

      {/* Flashing red broadcast banner intentionally removed per trainer preference â€” live controls stay cleanly inside the Exams tab */}

      {/* ZERO-FIRESTORE LAN TRAINER INBOX MODAL (Raised Hands, Help Messages, Student Screens) */}
      <TrainerLabInboxDrawer
        isOpen={isLabInboxOpen}
        initialTab={labInboxInitialTab}
        onClose={() => setIsLabInboxOpen(false)}
        raisedHands={labRaisedHands}
        messages={labStudentMessages}
        studentScreens={labStudentScreens}
        connectedStudents={liveConnectedStudents}
        trainerName={activeConductor.name}
        onAckHand={async (studentCode, studentName, reply) => {
          setLabRaisedHands((prev) => prev.filter((h) => h.studentCode.toUpperCase() !== studentCode.toUpperCase()));
          try {
            const res = await fetch('/api/lab/trainer-inbox/action', {
              method: 'POST',
              headers: getStaffAuthHeaders(true),
              body: JSON.stringify({ action: 'ack_hand', studentCode, studentName, reply })
            });
            const json = await res.json().catch(() => null);
            if (res.ok && json?.replyEntry) {
              setLabStudentMessages((prev) => [...prev.filter((m) => m.id !== json.replyEntry.id), json.replyEntry].slice(-60));
            }
          } catch {
            trainerWsRef.current?.send('trainer:ack_hand', { studentCode, studentName, reply });
          }
        }}
        onReplyStudent={async (studentCode, studentName, text) => {
          try {
            const res = await fetch('/api/lab/trainer-inbox/action', {
              method: 'POST',
              headers: getStaffAuthHeaders(true),
              body: JSON.stringify({ action: 'reply_student', studentCode, studentName, text })
            });
            const json = await res.json().catch(() => null);
            if (res.ok && json?.replyEntry) {
              setLabStudentMessages((prev) => [...prev.filter((m) => m.id !== json.replyEntry.id), json.replyEntry].slice(-60));
            }
          } catch {
            trainerWsRef.current?.send('trainer:reply_student', { studentCode, studentName, text });
          }
          showToast(`ØªÙ… Ø¥Ø±Ø³Ø§Ù„ Ø±Ø¯Ùƒ Ø¥Ù„Ù‰ ${studentName}`, 'success');
        }}
        onRequestStudentScreen={async (studentCode) => {
          trainerWsRef.current?.send('trainer:request_student_screen', {
            studentCode,
            trainerName: activeConductor.name
          });
          try {
            await fetch('/api/lab/trainer-inbox/action', {
              method: 'POST',
              headers: getStaffAuthHeaders(true),
              body: JSON.stringify({ action: 'request_screen', studentCode, trainerName: activeConductor.name })
            });
          } catch {}
          showToast('ØªÙ… Ø¥Ø±Ø³Ø§Ù„ Ø·Ù„Ø¨ Ù…Ø´Ø§Ù‡Ø¯Ø© Ø§Ù„Ø´Ø§Ø´Ø© Ù„Ø¬Ù‡Ø§Ø² Ø§Ù„Ø·Ø§Ù„Ø¨', 'info');
        }}
        onClearInbox={async () => {
          setLabRaisedHands([]);
          setLabStudentMessages([]);
          setLabStudentScreens([]);
          try {
            await fetch('/api/lab/trainer-inbox/action', {
              method: 'POST',
              headers: getStaffAuthHeaders(true),
              body: JSON.stringify({ action: 'clear_inbox' })
            });
          } catch {
            trainerWsRef.current?.send('trainer:clear_lab_inbox', {});
          }
        }}
      />

      {/* OPTIONAL COLLAPSIBLE SESSION REVISION PLAN BAR (Only shown when trainer enables it) */}
      {showRevisionPlanBar && (
        <SessionRevisionPlanBar
          groupId={effectiveGroup?.id || selectedGroupId || 'default'}
          groupName={effectiveGroup?.name || (selectedGroupId === 'all_branch' ? 'ÙƒÙ„ Ø·Ù„Ø§Ø¨ Ø§Ù„ÙØ±Ø¹' : 'Ø§Ù„Ø¬Ù„Ø³Ø© Ø§Ù„Ø­Ø§Ù„ÙŠØ©')}
          startTime={(effectiveGroup as any)?.startTime}
          endTime={(effectiveGroup as any)?.endTime}
          matchedTimeRange={selectedGroupId === 'auto' ? scheduleMatch.matchedTimeRange : undefined}
          activeTab={activeTab}
          onJumpTab={setActiveTab}
          customPlanOverride={activeTab === 'final_revision' ? finalRevisionPlanOverride : null}
        />
      )}

      {/* QUICK END-OF-LECTURE RECAP & NEXT-SESSION COMPOSER */}
      <QuickLectureRecapCard
        isOpen={isQuickRecapOpen}
        onClose={() => setIsQuickRecapOpen(false)}
        effectiveGroup={effectiveGroup}
        activeCourse={activeCourseForLab || null}
        trainerId={activeConductor.id}
        trainerName={activeConductor.name}
        branchId={effectiveGroup?.branchId || activeBranchId}
        authHeaders={getStaffAuthHeaders(false)}
        onPublished={() => {
          window.dispatchEvent(new CustomEvent('nagah_recap_updated'));
          if (refreshCoreData) refreshCoreData();
        }}
        onGroupLinkSaved={(groupId, link) => {
          setGroups((prev) =>
            prev.map((g) => (g.id === groupId ? { ...g, whatsappGroupLink: link } : g))
          );
        }}
        onShowToast={showToast}
      />

      {/* 3. TAB 1: ACTIVITIES & PROJECTOR PRESENTATION */}
      {activeTab === 'activities' && (
        <div className="space-y-4 animate-fadeIn">

          {/* COMPACT FORTUNE WHEEL & LIVE PLATFORMS GRID */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                <RotateCw className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  Ø¹Ø¬Ù„Ø© Ø§Ù„Ø­Ø¸ Ø§Ù„ØªÙØ§Ø¹Ù„ÙŠØ© Ø¨Ø§Ù„Ù…Ø¹Ù…Ù„
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  ØªØ¬Ù…Ø¹ Ø§Ù„Ø­Ø§Ø¶Ø±ÙŠÙ† ÙˆØ§Ù„Ø£Ø¬Ù‡Ø²Ø© Ø§Ù„Ù…ØªØµÙ„Ø© ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Â· Ù†Ø·Ù‚ Ø§Ù„Ø§Ø³Ù… ØµÙˆØªÙŠØ§Ù‹ Â· Ù…Ù†Ø­ Ø§Ù„Ù†Ù‚Ø§Ø· ÙÙˆØ±Ø§Ù‹
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => handleOpenNagahHoot(null)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5 text-amber-300" />
                <span>Ù…Ø³Ø§Ø¨Ù‚Ø© Ù†Ø¬Ø§Ø­ Ù‡ÙˆØª Ø§Ù„Ù…Ø¨Ø§Ø´Ø±Ø©</span>
              </button>
              <button
                type="button"
                onClick={() => setIsFortuneWheelOpen(true)}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>ØªØ´ØºÙŠÙ„ Ø¹Ø¬Ù„Ø© Ø§Ù„Ø­Ø¸</span>
              </button>
            </div>
          </div>
          
          {/* SECTION A: CLASSPOINT, KAHOOT & QUIZIZZ BROADCAST BAR */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-purple-50 dark:bg-purple-500/20 text-purple-700 dark:text-purple-400 rounded-xl border border-purple-200 dark:border-purple-500/30">
                  <Gamepad2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    Ø¨Ø« ÙƒÙ„Ø§Ø³ Ø¨ÙˆÙŠÙ†Øª / ÙƒØ§Ù‡ÙˆØª / ÙƒÙˆÙŠØ²ÙŠØ²
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Ø£Ø¯Ø®Ù„ Ø§Ù„ÙƒÙˆØ¯ ÙˆØ§Ø¶ØºØ· Ø¨Ø« Ù„ÙŠÙØªØ­ Ø¹Ù†Ø¯ Ø§Ù„Ø·Ù„Ø§Ø¨ ÙÙˆØ±Ø§Ù‹
                  </p>
                </div>
              </div>

              {activeBroadcast?.gamePin && (
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 rounded-lg text-[11px] font-black">
                    Ù†Ø´Ø· ({activeBroadcast.platform}: {activeBroadcast.gamePin})
                  </span>
                  <button
                    onClick={handleClearExternalBroadcast}
                    className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 rounded-lg text-[11px] font-bold cursor-pointer"
                  >
                    Ø¥Ù†Ù‡Ø§Ø¡ Ø§Ù„Ø¨Ø«
                  </button>
                </div>
              )}
            </div>

            {/* Platform & PIN Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              
              {/* Select Platform */}
              <div className="sm:col-span-5">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                  Ø§Ù„Ù…Ù†ØµØ©:
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setExternalPlatform('ClassPoint');
                      setExternalUrl('https://www.classpoint.app');
                    }}
                    className={`py-1.5 px-2 text-xs font-black rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                      externalPlatform === 'ClassPoint'
                        ? '!bg-purple-600 !text-white !border-purple-500'
                        : '!bg-slate-100 hover:!bg-slate-200 dark:!bg-slate-800 dark:hover:!bg-slate-700 !text-slate-800 dark:!text-slate-100 !border-slate-200 dark:!border-slate-700'
                    }`}
                  >
                    <span>ÙƒÙ„Ø§Ø³ Ø¨ÙˆÙŠÙ†Øª</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setExternalPlatform('Kahoot');
                      setExternalUrl('https://kahoot.it');
                    }}
                    className={`py-1.5 px-2 text-xs font-black rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                      externalPlatform === 'Kahoot'
                        ? '!bg-purple-600 !text-white !border-purple-500'
                        : '!bg-slate-100 hover:!bg-slate-200 dark:!bg-slate-800 dark:hover:!bg-slate-700 !text-slate-800 dark:!text-slate-100 !border-slate-200 dark:!border-slate-700'
                    }`}
                  >
                    <span>ÙƒØ§Ù‡ÙˆØª</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setExternalPlatform('Quizizz');
                      setExternalUrl('https://quizizz.com/join');
                    }}
                    className={`py-1.5 px-2 text-xs font-black rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                      externalPlatform === 'Quizizz'
                        ? '!bg-purple-600 !text-white !border-purple-500'
                        : '!bg-slate-100 hover:!bg-slate-200 dark:!bg-slate-800 dark:hover:!bg-slate-700 !text-slate-800 dark:!text-slate-100 !border-slate-200 dark:!border-slate-700'
                    }`}
                  >
                    <span>ÙƒÙˆÙŠØ²ÙŠØ²</span>
                  </button>
                </div>
              </div>

              {/* Game / Class PIN */}
              <div className="sm:col-span-4">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                  ÙƒÙˆØ¯ Ø§Ù„Ù…Ø³Ø§Ø¨Ù‚Ø© (PIN):
                </label>
                <input
                  type="text"
                  placeholder="Ø£Ø¯Ø®Ù„ Ø§Ù„ÙƒÙˆØ¯..."
                  value={externalPin}
                  onChange={(e) => setExternalPin(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-purple-200 dark:border-purple-500/40 focus:border-purple-600 text-purple-700 dark:text-purple-300 font-mono text-sm font-black text-center rounded-xl px-3 py-1.5 focus:outline-none tracking-widest"
                />
              </div>

              {/* Action Button */}
              <div className="sm:col-span-3">
                <button
                  onClick={handleBroadcastExternal}
                  disabled={isBroadcastingExternal || !externalPin.trim()}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white font-black py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>
                    {isBroadcastingExternal
                      ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø¨Ø«...'
                      : externalMode === 'assignment'
                      ? `Ù†Ø´Ø± ØªÙƒÙ„ÙŠÙ ${externalPlatform}`
                      : `Ø¨Ø« ${externalPlatform}`}
                  </span>
                </button>
              </div>
            </div>

            {/* Broadcast Mode Toggle: Live vs 3-Day Assignment */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setExternalMode('live')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition-all cursor-pointer whitespace-nowrap ${
                    externalMode === 'live'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                  }`}
                >
                  Ù…Ø³Ø§Ø¨Ù‚Ø© Ù„Ø­Ø¸ÙŠØ©
                </button>
                <button
                  type="button"
                  onClick={() => setExternalMode('assignment')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition-all cursor-pointer whitespace-nowrap ${
                    externalMode === 'assignment'
                      ? 'bg-amber-500 text-slate-950 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                  }`}
                >
                  ØªÙƒÙ„ÙŠÙ 3 Ø£ÙŠØ§Ù…
                </button>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                ÙŠÙÙ†Ø´Ø± ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ø¹Ù„Ù‰ Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ â€” ÙˆØ¹Ù†Ø¯ Ø¶ØºØ· Ø§Ù„Ø·Ø§Ù„Ø¨ Â«Ø§Ù†Ø¶Ù…Ø§Ù…Â» Ø£Ùˆ ØªØ³Ø¬ÙŠÙ„ Ù†ØªÙŠØ¬ØªÙ‡ ØªØ¸Ù‡Ø± Ø£Ø³Ù…Ø§Ø¤Ù‡Ù… Ù‡Ù†Ø§ Ù…Ø¨Ø§Ø´Ø±Ø©.
              </p>
            </div>

            {/* Live Participants & Self-Reported Scores */}
            {activeBroadcast && (() => {
              const allParticipants = Array.isArray(activeBroadcast.participants) ? activeBroadcast.participants : [];
              const isGroupScopedBroadcast = Boolean(effectiveGroup && selectedGroupId !== 'all_branch');
              const groupCodeSet = new Set(
                currentGroupTrainees
                  .map((t) => String(t.code || (t as any).studentCode || '').trim().toUpperCase())
                  .filter(Boolean)
              );
              const guestCodeSet = new Set(
                guestLabTrainees
                  .map((t) => String(t.code || (t as any).studentCode || '').trim().toUpperCase())
                  .filter(Boolean)
              );
              const visibleParticipants = (isGroupScopedBroadcast && !broadcastShowAllParticipants)
                ? allParticipants.filter((p: any) => {
                    const code = String(p.studentCode || '').trim().toUpperCase();
                    return (code && (groupCodeSet.has(code) || guestCodeSet.has(code))) || p.groupId === effectiveGroup?.id;
                  })
                : allParticipants;
              const belongsToOtherGroup = Boolean(
                isGroupScopedBroadcast &&
                activeBroadcast.groupId &&
                String(activeBroadcast.groupId) !== String(effectiveGroup?.id)
              );
              return (
              <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-xs font-black text-slate-800 dark:text-slate-100 flex-wrap">
                    <Users className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <span>
                      Ø§Ù„Ù…Ø´Ø§Ø±ÙƒÙˆÙ† Ø§Ù„Ù…Ø³Ø¬ÙŽÙ‘Ù„ÙˆÙ†: {visibleParticipants.length}
                      {isGroupScopedBroadcast && visibleParticipants.length !== allParticipants.length ? ` Ù…Ù† ${allParticipants.length}` : ''}
                    </span>
                    {activeBroadcast.mode === 'assignment' && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                        ØªÙƒÙ„ÙŠÙ Ù…ÙØªÙˆØ­ 3 Ø£ÙŠØ§Ù…
                      </span>
                    )}
                    {belongsToOtherGroup && (
                      <span className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/25 text-[10px] font-bold">
                        Ù…Ø¨Ø«ÙˆØ« Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø£Ø®Ø±Ù‰: {activeBroadcast.groupName || 'Ù…Ø¬Ù…ÙˆØ¹Ø© Ø£Ø®Ø±Ù‰'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {isGroupScopedBroadcast && allParticipants.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setBroadcastShowAllParticipants((v) => !v)}
                        className="text-[10px] font-black px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        {broadcastShowAllParticipants ? 'Ø·Ù„Ø§Ø¨ Ù‡Ø°Ù‡ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© ÙÙ‚Ø·' : `Ø¹Ø±Ø¶ ÙƒÙ„ Ø§Ù„Ù…Ø´Ø§Ø±ÙƒÙŠÙ† (${allParticipants.length})`}
                      </button>
                    )}
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      Ù…ØªØ²Ø§Ù…Ù† Ù„Ø­Ø¸ÙŠØ§Ù‹ Ù…Ø¹ Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ
                    </span>
                  </div>
                </div>

                {visibleParticipants.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {[...visibleParticipants]
                      .sort((a: any, b: any) => {
                        if (a.rank && b.rank) return Number(a.rank) - Number(b.rank);
                        if (a.rank) return -1;
                        if (b.rank) return 1;
                        return (Number(b.score) || 0) - (Number(a.score) || 0);
                      })
                      .map((p: any, idx: number) => (
                        <div
                          key={`${p.studentCode}-${idx}`}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white truncate">{p.studentName || p.studentCode}</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">{p.studentCode}</p>
                          </div>
                          <div className="text-left shrink-0">
                            {p.rank !== undefined && p.rank !== null && (
                              <span className="inline-block px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-black ml-1">
                                #{p.rank}
                              </span>
                            )}
                            {p.score !== undefined && p.score !== null ? (
                              <span className="font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                                {p.score} Ù†
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold text-sky-600 dark:text-sky-400">
                                Ø§Ù†Ø¶Ù…
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Ø¨Ø§Ù†ØªØ¸Ø§Ø± Ø¶ØºØ· Ø§Ù„Ø·Ù„Ø§Ø¨ Ø¹Ù„Ù‰ Â«Ø§Ù†Ø¶Ù…Ø§Ù… Ø§Ù„Ø¢Ù†Â» Ø£Ùˆ ØªØ³Ø¬ÙŠÙ„ Ù†Ù‚Ø§Ø·Ù‡Ù… ÙˆÙ…Ø±ÙƒØ²Ù‡Ù… Ø¨Ø¹Ø¯ Ø§Ù„Ù…Ø³Ø§Ø¨Ù‚Ø©.
                  </p>
                )}
              </div>
              );
            })()}
          </div>

          {/* SECTION B: LIVE PROJECTOR QUESTION COCKPIT */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 relative overflow-hidden">
            
            {/* Projector Header Badge */}
            <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-xl border border-blue-200 dark:border-blue-500/30">
                  <Tv className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                      ØªØ­Ø¯ÙŠ Ø§Ù„Ø­ØµØ© ÙˆØ³Ø¤Ø§Ù„ Ø§Ù„ØªØµÙˆÙŠØª Ø§Ù„Ù„Ø­Ø¸ÙŠ
                    </h2>
                    {activeQuickQuestion && (
                      <span className="px-2 py-0.5 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-[10px] font-black rounded-md border border-emerald-200 dark:border-emerald-500/30">
                        {activeQuickQuestion.closed ? 'Ù…ØºÙ„Ù‚' : 'Ù…ÙØªÙˆØ­'}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Question Rewards & Quick Launchers */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] text-slate-600 dark:text-slate-400 font-bold">Ø§Ù„Ø¬Ø§Ø¦Ø²Ø©:</span>
                  <select
                    value={pointsReward}
                    onChange={(e) => setPointsReward(Number(e.target.value))}
                    className="bg-transparent text-blue-600 dark:text-blue-400 text-xs font-black focus:outline-none cursor-pointer"
                  >
                    <option value={3}>+3 Ù†Ø¬ÙˆÙ…</option>
                    <option value={5}>+5 Ù†Ø¬ÙˆÙ…</option>
                    <option value={10}>+10 Ù†Ø¬ÙˆÙ…</option>
                  </select>
                </div>

                {activeQuickQuestion && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleClearQuestion}
                      className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white border border-rose-700 rounded-xl text-xs font-black flex items-center gap-1 transition-all cursor-pointer shadow-2xs"
                      title="Ø¥Ù†Ù‡Ø§Ø¡ Ø§Ù„Ø¨Ø« ÙˆØ¥Ø®ÙØ§Ø¡ Ø§Ù„Ø³Ø¤Ø§Ù„ ÙÙˆØ±Ø§Ù‹ Ù…Ù† Ø´Ø§Ø´Ø§Øª Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø·Ù„Ø§Ø¨"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Ø¥ØºÙ„Ø§Ù‚ Ø§Ù„Ø³Ø¤Ø§Ù„ Ø¹Ù†Ø¯ Ø§Ù„Ø·Ù„Ø§Ø¨</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleClearQuestion}
                      className="px-3 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Ø³Ø¤Ø§Ù„ Ø¬Ø¯ÙŠØ¯</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* IF NO ACTIVE QUESTION: LAUNCH CONTROLS */}
            {!activeQuickQuestion ? (
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="Ù†Øµ Ø§Ù„Ø³Ø¤Ø§Ù„ Ø§Ù„Ø§Ø®ØªÙŠØ§Ø±ÙŠ (Ø£Ùˆ Ø§ØªØ±ÙƒÙ‡ ÙØ§Ø±ØºØ§Ù‹ Ù„Ù„Ø³Ø¤Ø§Ù„ Ø§Ù„Ø´ÙÙ‡ÙŠ)..."
                  value={customQuestionInput}
                  onChange={(e) => setCustomQuestionInput(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 focus:border-blue-500 text-slate-900 dark:text-white rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold focus:outline-none placeholder:text-slate-400"
                />

                {/* Launch Buttons Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    onClick={handleLaunchMCQ}
                    className="px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer text-xs sm:text-sm font-black"
                  >
                    <span>ðŸŽ¯ Ø¥Ø·Ù„Ø§Ù‚ 4 Ø®ÙŠØ§Ø±Ø§Øª (Aâ€“D)</span>
                  </button>

                  <button
                    onClick={handleLaunchTrueFalse}
                    className="px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer text-xs sm:text-sm font-black"
                  >
                    <span>âš–ï¸ Ø¥Ø·Ù„Ø§Ù‚ ØµØ­ Ø£Ùˆ Ø®Ø·Ø£</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActivitiesBankLang(
                        isArabicTrackGroup(`${effectiveGroup?.name || ''} ${activeCourseForLab?.name || ''}`) ? 'ar' : 'en'
                      );
                      setShowActivitiesBankPicker((v) => !v);
                    }}
                    className="px-4 py-3 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer text-xs sm:text-sm font-black"
                  >
                    <span>ðŸ“š Ø§Ø®ØªÙŠØ§Ø± Ù…Ù† Ø¨Ù†Ùƒ Ø£Ø³Ø¦Ù„Ø© Ø§Ù„ØµÙ</span>
                  </button>
                </div>

                {/* Inline Grade-Scoped Question Bank Picker */}
                {showActivitiesBankPicker && (() => {
                  const ctxText = `${activeCourseForLab?.name || ''} ${activeCourseForLab?.title || ''} ${effectiveGroup?.name || ''} ${(effectiveGroup as any)?.gradeLevel || ''}`;
                  const matchedPack = detectRevisionPackForContext(ctxText);
                  const gMeta = detectCurriculumGradeKey(ctxText);
                  const rawItems: Array<{
                    id: string;
                    type: 'choices' | 'true_false';
                    textEn: string;
                    textAr: string;
                    optionsEn: string[];
                    optionsAr: string[];
                    correctAnswer: string;
                    label: string;
                  }> = matchedPack
                    ? matchedPack.allQuestions.map((q) => ({
                        id: q.id,
                        type: q.type === 'true_false' ? 'true_false' : 'choices',
                        textEn: q.text,
                        textAr: q.textAr || q.text,
                        optionsEn: q.options || [],
                        optionsAr: q.optionsAr || q.options || [],
                        correctAnswer: q.correctAnswer,
                        label: `Lesson ${q.lesson}`
                      }))
                    : getCurriculumExamQuestions(
                        gMeta.gradeLabel || effectiveGroup?.name || 'Ø³Ø§Ø¯Ø³',
                        activitiesBankLang,
                        `activities-${effectiveGroup?.id || 'default'}`,
                        { questionCount: 50 }
                      )
                        .filter((q: any) => q.questionType === 'mcq' || q.questionType === 'true_false')
                        .map((q: any, idx: number) => ({
                          id: String(q.id || `bank-${idx}`),
                          type: q.questionType === 'true_false' ? 'true_false' : 'choices',
                          textEn: String(q.questionText || ''),
                          textAr: String(q.questionTextAr || q.questionTranslationAr || q.questionText || ''),
                          optionsEn: Array.isArray(q.options) ? q.options : ['True', 'False'],
                          optionsAr: Array.isArray(q.optionsAr) ? q.optionsAr : Array.isArray(q.options) ? q.options : ['ØµØ­', 'Ø®Ø·Ø£'],
                          correctAnswer: String(q.correctAnswer || ''),
                          label: String(q.lessonTitle || '')
                        }));

                  const qLower = activitiesBankSearch.trim().toLowerCase();
                  const filtered = qLower
                    ? rawItems.filter(
                        (it) =>
                          it.textEn.toLowerCase().includes(qLower) ||
                          it.textAr.toLowerCase().includes(qLower) ||
                          it.label.toLowerCase().includes(qLower)
                      )
                    : rawItems;

                  const launchPickedQuestion = async (it: (typeof rawItems)[number]) => {
                    const isAr = activitiesBankLang === 'ar';
                    const qText = isAr ? it.textAr : it.textEn;
                    const colors = [
                      'bg-rose-600 hover:bg-rose-500',
                      'bg-blue-600 hover:bg-blue-500',
                      'bg-amber-500 hover:bg-amber-400',
                      'bg-emerald-600 hover:bg-emerald-500'
                    ];
                    const keys = ['A', 'B', 'C', 'D'];
                    const opts =
                      it.type === 'true_false'
                        ? [
                            { key: 'true', label: isAr ? 'ØµØ­ âœ…' : 'True âœ…', color: 'bg-emerald-600 hover:bg-emerald-500' },
                            { key: 'false', label: isAr ? 'Ø®Ø·Ø£ âŒ' : 'False âŒ', color: 'bg-rose-600 hover:bg-rose-500' }
                          ]
                        : (isAr ? it.optionsAr : it.optionsEn).slice(0, 4).map((optLabel, oi) => ({
                            key: keys[oi],
                            label: `${keys[oi]}: ${optLabel}`,
                            color: colors[oi]
                          }));

                    let resolvedCorrect = '';
                    if (it.type === 'true_false') {
                      resolvedCorrect = /^true|ØµØ­/i.test(it.correctAnswer) ? 'true' : 'false';
                    } else {
                      const cIdx = it.optionsEn.findIndex((o) => o === it.correctAnswer);
                      if (cIdx >= 0 && keys[cIdx]) resolvedCorrect = keys[cIdx];
                    }

                    try {
                      const res = await fetch('/api/lab/quick-question/broadcast', {
                        method: 'POST',
                        headers: getStaffAuthHeaders(true),
                        body: JSON.stringify({
                          type: it.type,
                          questionText: qText,
                          correctAnswer: resolvedCorrect,
                          groupId: effectiveGroup?.id || undefined,
                          groupName: effectiveGroup?.name || undefined,
                          courseId: activeCourseForLab?.id || effectiveGroup?.courseId || undefined,
                          gradeKey: gMeta.gradeKey !== 'general' ? gMeta.gradeKey : undefined,
                          gradeLabel: gMeta.gradeKey !== 'general' ? gMeta.gradeLabel : undefined,
                          options: opts
                        })
                      });
                      const data = await res.json();
                      if (data.success) {
                        setActiveQuickQuestion(data.question);
                        setShowActivitiesBankPicker(false);
                        audioService.playChime();
                        showToast('ðŸš€ ØªÙ… Ø¨Ø« Ø§Ù„Ø³Ø¤Ø§Ù„ Ø§Ù„Ù…Ø®ØªØ§Ø± Ù…Ù† Ø§Ù„Ø¨Ù†Ùƒ Ù„Ø¬Ù…ÙŠØ¹ Ø·Ù„Ø§Ø¨ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø©!', 'success');
                      } else {
                        showToast(data.error || 'ØªØ¹Ø°Ø± Ø¨Ø« Ø§Ù„Ø³Ø¤Ø§Ù„', 'error');
                      }
                    } catch {
                      showToast('ØªØ¹Ø°Ø± Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ø§Ù„Ø®Ø§Ø¯Ù… Ù„Ø¨Ø« Ø§Ù„Ø³Ø¤Ø§Ù„', 'error');
                    }
                  };

                  return (
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-indigo-200 dark:border-slate-700 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-black text-indigo-800 dark:text-indigo-200">
                          Ø¨Ù†Ùƒ Ø£Ø³Ø¦Ù„Ø© {matchedPack ? matchedPack.gradeLabel : gMeta.gradeLabel || 'Ø§Ù„ØµÙ Ø§Ù„Ø­Ø§Ù„ÙŠ'} ({filtered.length} Ø³Ø¤Ø§Ù„)
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="inline-flex bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-0.5">
                            <button
                              type="button"
                              onClick={() => setActivitiesBankLang('en')}
                              className={`px-2 py-0.5 rounded text-[10px] font-black cursor-pointer ${
                                activitiesBankLang === 'en' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                              }`}
                            >
                              EN
                            </button>
                            <button
                              type="button"
                              onClick={() => setActivitiesBankLang('ar')}
                              className={`px-2 py-0.5 rounded text-[10px] font-black cursor-pointer ${
                                activitiesBankLang === 'ar' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                              }`}
                            >
                              Ø¹Ø±Ø¨ÙŠ
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowActivitiesBankPicker(false)}
                            className="px-2 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-[10px] font-black cursor-pointer"
                          >
                            Ø¥ØºÙ„Ø§Ù‚
                          </button>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={activitiesBankSearch}
                        onChange={(e) => setActivitiesBankSearch(e.target.value)}
                        placeholder="Ø§Ø¨Ø­Ø« Ø¯Ø§Ø®Ù„ Ø£Ø³Ø¦Ù„Ø© Ø§Ù„ØµÙ Ø£Ùˆ Ø±Ù‚Ù… Ø§Ù„Ø¯Ø±Ø³..."
                        className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                      />

                      <div className="max-h-64 overflow-y-auto space-y-1.5 pr-0.5">
                        {filtered.slice(0, 30).map((it) => (
                          <div
                            key={it.id}
                            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2.5"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="text-[10px] font-bold text-slate-500">
                                {it.type === 'true_false' ? 'ØµØ­ / Ø®Ø·Ø£' : 'Ø§Ø®ØªÙŠØ§Ø± Ù…Ù† Ù…ØªØ¹Ø¯Ø¯'}{it.label ? ` Â· ${it.label}` : ''}
                              </div>
                              <div
                                dir={activitiesBankLang === 'ar' ? 'rtl' : 'ltr'}
                                className={`text-xs font-bold text-slate-900 dark:text-white leading-snug ${
                                  activitiesBankLang === 'ar' ? 'text-right' : 'text-left'
                                }`}
                              >
                                {activitiesBankLang === 'ar' ? it.textAr : it.textEn}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => launchPickedQuestion(it)}
                              className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-black shrink-0 cursor-pointer"
                            >
                              Ø¨Ø« Ø§Ù„Ø¢Ù†
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              /* ACTIVE QUESTION DISPLAY ON PROJECTOR */
              <div className="space-y-6">
                
                {/* Question Banner on Projector */}
                <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 text-center space-y-2 shadow-inner">
                  <span className="text-xs font-bold text-blue-600 dark:text-blue-400 tracking-wider">
                    {activeQuickQuestion.type === 'choices' ? 'Ø³Ø¤Ø§Ù„ Ø§Ø®ØªÙŠØ§Ø± Ù…Ù† Ù…ØªØ¹Ø¯Ø¯' : 'Ø³Ø¤Ø§Ù„ ØµØ­ Ø£Ùˆ Ø®Ø·Ø£'}
                  </span>
                  <h3 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white leading-relaxed">
                    {activeQuickQuestion.questionText || 'ðŸŽ§ Ø§Ø³ØªÙ…Ø¹ Ù„Ø³Ø¤Ø§Ù„ Ø§Ù„Ù…Ø¹Ù„Ù… Ø´ÙÙˆÙŠØ§Ù‹ ÙÙŠ Ø§Ù„Ù‚Ø§Ø¹Ø© ÙˆØ§Ø®ØªØ± Ø¥Ø¬Ø§Ø¨ØªÙƒ Ø§Ù„Ø¢Ù†!'}
                  </h3>
                </div>

                {/* 4 Interactive Option Cards with Live Tallies */}
                <div className={`grid gap-4 ${activeQuickQuestion.type === 'true_false' ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
                  {(activeQuickQuestion.options || []).map((opt: any) => {
                    const count = tallyCounts[opt.key] || 0;
                    const isRevealed = !!activeQuickQuestion.revealed;
                    const isCorrect = isRevealed && String(activeQuickQuestion.correctAnswer).toLowerCase() === String(opt.key).toLowerCase();

                    return (
                      <div
                        key={opt.key}
                        className={`p-5 sm:p-6 rounded-3xl border-2 transition-all flex flex-col justify-between gap-4 ${
                          isRevealed
                            ? isCorrect
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 ring-4 ring-emerald-500/30 shadow-lg'
                              : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 opacity-50'
                            : 'bg-white dark:bg-slate-950/80 border-slate-200 dark:border-slate-800 shadow-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-white text-lg ${opt.color}`}>
                              {opt.key}
                            </span>
                            <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                              {opt.label}
                            </span>
                          </div>

                          {/* Live Votes Counter (Hidden who voted, only shows tally) */}
                          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-xl">
                            <Users className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                            <span className="text-xs font-black text-blue-600 dark:text-blue-400 font-mono">
                              {count} {count === 1 ? 'ØµÙˆØª' : 'Ø£ØµÙˆØ§Øª'}
                            </span>
                          </div>
                        </div>

                        {/* If NOT REVEALED: Teacher Direct Reveal Button For This Option */}
                        {!isRevealed ? (
                          <button
                            type="button"
                            onClick={() => handleRevealAnswer(opt.key)}
                            className="w-full py-2.5 px-3 !bg-slate-100 hover:!bg-emerald-600 hover:!text-white !text-slate-900 dark:!bg-slate-800 dark:hover:!bg-emerald-600 dark:!text-slate-100 !border !border-slate-300 dark:!border-slate-700 hover:!border-emerald-500 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shadow-sm group"
                            title={`Ø§Ù†Ù‚Ø± Ù‡Ù†Ø§ Ù„ØªØ¹ÙŠÙŠÙ† (${opt.key}) ÙƒØ¥Ø¬Ø§Ø¨Ø© ØµØ­ÙŠØ­Ø© ÙˆØªÙˆØ²ÙŠØ¹ Ø§Ù„Ù†Ø¬ÙˆÙ… ÙÙˆØ±Ø§Ù‹`}
                          >
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 group-hover:text-white" />
                            <span>ØªØ¹ÙŠÙŠÙ† Ù‡Ø°Ø§ Ø§Ù„Ø®ÙŠØ§Ø± ({opt.key}) ÙƒØ¥Ø¬Ø§Ø¨Ø© ØµØ­ÙŠØ­Ø© ÙˆÙƒØ´Ù Ø§Ù„Ù†ØªÙŠØ¬Ø© âœ¨</span>
                          </button>
                        ) : isCorrect ? (
                          <div className="py-2 bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-400 dark:border-emerald-500/40 rounded-xl text-center text-xs font-black text-emerald-800 dark:text-emerald-300 flex items-center justify-center gap-1.5 animate-bounce">
                            <Trophy className="w-4 h-4 text-amber-500" />
                            <span>Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„Ù†Ù…ÙˆØ°Ø¬ÙŠØ© Ø§Ù„ØµØ­ÙŠØ­Ø© âœ…</span>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                {/* TEACHER MASTER CONTROL TOOLBAR */}
                <div className="p-5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-3xl flex flex-col sm:flex-row items-center justify-between gap-4">
                  
                  {/* Status Indicator */}
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                      Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ù…Ø´Ø§Ø±ÙƒÙŠÙ†: <strong className="text-slate-900 dark:text-white font-mono text-sm">{answersList.length}</strong> Ø·Ø§Ù„Ø¨
                    </span>
                    {activeQuickQuestion.revealed ? (
                      <span className="px-3 py-1 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs font-black rounded-full border border-emerald-300 dark:border-emerald-500/30">
                        ØªÙ… ÙƒØ´Ù Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© ({activeQuickQuestion.correctAnswer}) ÙˆØªÙˆØ²ÙŠØ¹ Ø§Ù„Ù†Ø¬ÙˆÙ… ðŸŒŸ
                      </span>
                    ) : activeQuickQuestion.closed ? (
                      <span className="px-3 py-1 bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-xs font-black rounded-full border border-blue-200 dark:border-blue-500/30">
                        ðŸ”’ Ø§Ù„ØªØµÙˆÙŠØª Ù…ØºÙ„Ù‚ - Ø¬Ø§Ù‡Ø² Ù„ÙƒØ´Ù Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø©
                      </span>
                    ) : (
                      <span className="px-3 py-1 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-black rounded-full border border-emerald-200 dark:border-emerald-500/30">
                        ðŸŸ¢ Ø§Ù„ØªØµÙˆÙŠØª Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø¢Ù†
                      </span>
                    )}
                  </div>

                  {/* Master Buttons */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {!activeQuickQuestion.closed && !activeQuickQuestion.revealed && (
                      <button
                        type="button"
                        onClick={handleCloseVoting}
                        className="px-4 py-2.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-500/20 dark:hover:bg-blue-500/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/40 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Ù‚ÙÙ„ Ø§Ù„ØªØµÙˆÙŠØª</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleClearQuestion}
                      className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white border border-rose-700 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Ø¥Ù†Ù‡Ø§Ø¡ Ø§Ù„Ø¨Ø« ÙˆØ¥ØºÙ„Ø§Ù‚ Ø§Ù„Ø³Ø¤Ø§Ù„ Ø¹Ù†Ø¯ Ø§Ù„Ø·Ù„Ø§Ø¨</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleClearQuestion}
                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Ø³Ø¤Ø§Ù„ Ø¬Ø¯ÙŠØ¯ ðŸ”„</span>
                    </button>
                  </div>
                </div>

                {/* WINNERS LIST (Only shown after reveal) */}
                {activeQuickQuestion.revealed && (
                  <div className="p-5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 rounded-3xl space-y-3 animate-fadeIn">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-black text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„ÙØ§Ø¦Ø²ÙŠÙ† Ø£ØµØ­Ø§Ø¨ Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„ØµØ­ÙŠØ­Ø© ({answersList.filter(a => a.isCorrect).length} Ø·Ø§Ù„Ø¨):</span>
                      </h4>
                      <span className="text-xs text-emerald-700 dark:text-emerald-300 font-bold">
                        Ø­ØµÙ„ ÙƒÙ„ Ù…Ù†Ù‡Ù… Ø¹Ù„Ù‰ +{pointsReward} Ù†Ø¬ÙˆÙ… ØªÙ…ÙŠØ² â­
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {answersList.filter(a => a.isCorrect).map((winner, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-500/40 rounded-xl text-xs font-bold text-slate-900 dark:text-white flex items-center justify-between shadow-sm"
                        >
                          <span className="truncate">{winner.studentName}</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-black">âœ“ +{pointsReward}</span>
                        </div>
                      ))}
                      {answersList.filter(a => a.isCorrect).length === 0 && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 col-span-full text-center py-2">
                          Ù„Ù… ÙŠÙ‚Ù… Ø£Ø­Ø¯ Ø¨Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„ØµØ­ÙŠØ­Ø© ÙÙŠ Ù‡Ø°Ù‡ Ø§Ù„Ø¬ÙˆÙ„Ø©
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. TAB 2: LIVE ROSTER & ATTENDANCE COCKPIT */}
      {activeTab === 'roster' && (
        <div className="bg-white dark:bg-slate-900 border border-indigo-100/90 dark:border-slate-800 rounded-3xl p-3 sm:p-4 shadow-sm space-y-3.5 animate-fadeIn">
          
          {/* Symmetric Attendance Header: [ØªØ³Ø¬ÙŠÙ„ ÙŠØ¯ÙˆÙŠ | Ø¨Ø§Ø±ÙƒÙˆØ¯] [ÙƒØ´Ù Ø§Ù„Ø­Ø¶ÙˆØ± | Ø³Ø¬Ù„ Ø§Ù„Ø·Ø§Ù„Ø¨]  <-- [ðŸ“… Ø§Ù„Ù†ØªÙŠØ¬Ø© ÙÙŠ Ø§Ù„Ù…Ù†ØªØµÙ] -->  [Ø§Ù„ÙƒÙ„ Ø­Ø§Ø¶Ø± + Ù…Ù†:10] [Ø­ÙØ¸ Ø§Ù„Ø­Ø¶ÙˆØ± | Ø·Ø¨Ø§Ø¹Ø©] [Ø¨Ø·Ø§Ù‚Ø§Øª/Ø¬Ø¯ÙˆÙ„] */}
          <div className="bg-gradient-to-l from-indigo-50/60 via-white to-emerald-50/45 dark:from-slate-950/90 dark:via-slate-950/70 dark:to-indigo-950/30 border border-indigo-100 dark:border-slate-800 rounded-2xl p-2 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 shadow-2xs w-full min-w-0 relative z-20">
            {/* RIGHT WING: 2 Labeled Quick-Add Buttons + Sub-Tabs Switcher */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setManualDate(selectedDate);
                  if (currentGroupTrainees.length > 0 && !manualTraineeId) {
                    setManualTraineeId(currentGroupTrainees[0].id);
                  }
                  setIsManualCheckinModalOpen(true);
                }}
                className="h-8 px-2.5 bg-gradient-to-b from-amber-50/95 to-amber-100/85 dark:from-amber-950/60 dark:to-amber-900/45 hover:from-amber-100 hover:to-amber-200/75 text-amber-900 dark:text-amber-200 font-black text-[11px] rounded-xl border border-amber-200/90 dark:border-amber-700/60 border-b-2 flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                title="ØªØ³Ø¬ÙŠÙ„ Ø­Ø¶ÙˆØ± ÙŠØ¯ÙˆÙŠ Ù„Ø·Ø§Ù„Ø¨"
              >
                <UserPlus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300 shrink-0" />
                <span>ØªØ³Ø¬ÙŠÙ„ ÙŠØ¯ÙˆÙŠ</span>
              </button>

              <button
                type="button"
                onClick={() => setIsBarcodeScannerOpen(true)}
                className="h-8 px-2.5 bg-gradient-to-b from-sky-50/95 to-sky-100/85 dark:from-sky-950/60 dark:to-sky-900/45 hover:from-sky-100 hover:to-sky-200/75 text-sky-900 dark:text-sky-200 font-black text-[11px] rounded-xl border border-sky-200/90 dark:border-sky-700/60 border-b-2 flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                title="Ù…Ø³Ø­ Ø¨Ø§Ø±ÙƒÙˆØ¯ Ø§Ù„ÙƒØ§Ø±Ù†ÙŠÙ‡ Ø¨Ø§Ù„ÙƒØ§Ù…ÙŠØ±Ø§ Ø£Ùˆ Ø¬Ù‡Ø§Ø² Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯"
              >
                <QrCode className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300 shrink-0" />
                <span>Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯</span>
              </button>

              <div className="h-8 inline-flex items-center gap-0.5 bg-white dark:bg-slate-900 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0">
                <button
                  type="button"
                  onClick={() => setRosterSubTab('group_session')}
                  className={`h-full px-2.5 rounded-lg text-[11px] font-black transition-all flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    rosterSubTab === 'group_session'
                      ? 'bg-indigo-100 dark:bg-indigo-900/80 text-indigo-950 dark:text-white border border-indigo-300/80 dark:border-indigo-600/80 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'
                  }`}
                >
                  <CalendarDays className="w-3.5 h-3.5 shrink-0 text-indigo-600 dark:text-indigo-300" />
                  <span>ÙƒØ´Ù Ø§Ù„Ø­Ø¶ÙˆØ±</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRosterSubTab('student_history')}
                  className={`h-full px-2.5 rounded-lg text-[11px] font-black transition-all flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    rosterSubTab === 'student_history'
                      ? 'bg-indigo-100 dark:bg-indigo-900/80 text-indigo-950 dark:text-white border border-indigo-300/80 dark:border-indigo-600/80 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'
                  }`}
                >
                  <History className="w-3.5 h-3.5 shrink-0 text-indigo-600 dark:text-indigo-300" />
                  <span>Ø³Ø¬Ù„ Ø§Ù„Ø·Ø§Ù„Ø¨</span>
                </button>
              </div>
            </div>

            {/* CENTER: Real Interactive Arabic Calendar Popover */}
            {rosterSubTab === 'group_session' && (
              <div className="flex items-center justify-center mx-auto xl:mx-0">
                <ArabicDatePickerPopover
                  value={selectedDate}
                  onChange={(nextIso) => setSelectedDate(nextIso)}
                  formatLabel={formatArabicDate}
                />
              </div>
            )}

            {/* LEFT WING: [Ø§Ù„ÙƒÙ„ Ø­Ø§Ø¶Ø± + Ù…Ù†:10] [Ø­ÙØ¸ Ø§Ù„Ø­Ø¶ÙˆØ± | Ø·Ø¨Ø§Ø¹Ø©] [Ø¨Ø·Ø§Ù‚Ø§Øª/Ø¬Ø¯ÙˆÙ„ FAR LEFT] */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 mr-auto xl:mr-0 shrink-0">
              {rosterSubTab === 'group_session' && (
                <>
                  <div className="h-8 inline-flex items-center gap-1 bg-slate-50/90 dark:bg-slate-900/70 p-0.5 rounded-xl border border-slate-200/80 dark:border-slate-700/70 shrink-0">
                    <button
                      type="button"
                      onClick={handleMarkAllPresent}
                      className="h-full px-2 bg-emerald-50/95 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/65 text-emerald-800 dark:text-emerald-200 border border-emerald-200/90 dark:border-emerald-700/60 rounded-lg text-[11px] font-black flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                      title="ØªØ­Ø¯ÙŠØ¯ Ø¬Ù…ÙŠØ¹ Ù…ØªØ¯Ø±Ø¨ÙŠ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© ÙƒØ­Ø§Ø¶Ø±ÙŠÙ†"
                    >
                      <CheckCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>Ø§Ù„ÙƒÙ„ Ø­Ø§Ø¶Ø±</span>
                    </button>

                    <label
                      className="h-full inline-flex items-center justify-center gap-1 bg-white dark:bg-slate-950 border border-slate-200/90 dark:border-slate-700 rounded-lg px-2 text-[11px] whitespace-nowrap"
                      title="Ø§Ù„Ø¯Ø±Ø¬Ø© Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠØ© Ù„Ù„ØªÙ‚ÙŠÙŠÙ… Ø¯Ø§Ø®Ù„ Ø§Ù„Ø¬Ù„Ø³Ø©"
                    >
                      <span className="font-bold text-slate-500 dark:text-slate-400">Ù…Ù†:</span>
                      <select
                        value={sessionMaxScore}
                        onChange={(e) => setSessionMaxScore(Number(e.target.value) || 10)}
                        className="bg-transparent font-black text-indigo-700 dark:text-indigo-300 focus:outline-none cursor-pointer tabular-nums"
                      >
                        <option value={5}>5</option>
                        <option value={10}>10</option>
                        <option value={20}>20</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                      </select>
                    </label>
                  </div>

                  {sessionSyncStatus !== 'idle' && (
                    <span
                      className={`h-8 px-2 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 border whitespace-nowrap ${
                        sessionSyncStatus === 'saving'
                          ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800'
                          : sessionSyncStatus === 'saved'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                          : sessionSyncStatus === 'error'
                          ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                          : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                      }`}
                    >
                      {sessionSyncStatus === 'saving'
                        ? 'Ø¬Ø§Ø±ÙŠ...'
                        : sessionSyncStatus === 'saved'
                        ? 'Ù…Ø­ÙÙˆØ¸'
                        : sessionSyncStatus === 'error'
                        ? 'Ø¥Ø¹Ø§Ø¯Ø©'
                        : 'Ø­ÙØ¸...'}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={handleSaveAttendance}
                    disabled={isSavingAttendance}
                    className="h-8 px-2.5 bg-gradient-to-b from-emerald-100 to-emerald-200/90 hover:from-emerald-200 hover:to-emerald-300/80 dark:from-emerald-900/75 dark:to-emerald-950/90 text-emerald-950 dark:text-emerald-100 border border-emerald-400/90 dark:border-emerald-600/80 border-b-2 border-b-emerald-500 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 shadow-2xs transition-all active:scale-95 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    title="Ø­ÙØ¸ ÙƒØ´Ù Ø§Ù„Ø­Ø¶ÙˆØ± ÙˆØ§Ù„Ø¯Ø±Ø¬Ø§Øª"
                  >
                    {isSavingAttendance ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-700 dark:text-emerald-300" />
                    ) : (
                      <Save className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" />
                    )}
                    <span>{isSavingAttendance ? 'Ø¬Ø§Ø±ÙŠ...' : 'Ø­ÙØ¸ Ø§Ù„Ø­Ø¶ÙˆØ±'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePrintAttendanceSheet}
                    className="h-8 px-2.5 bg-slate-50 dark:bg-slate-900 hover:bg-indigo-50/80 dark:hover:bg-slate-800 text-indigo-800 dark:text-indigo-200 border border-slate-200/90 dark:border-slate-700 border-b-2 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                    title="Ø·Ø¨Ø§Ø¹Ø© ÙƒØ´Ù Ø§Ù„Ø­Ø¶ÙˆØ± Ø§Ù„Ø±Ø³Ù…ÙŠ"
                  >
                    <Printer className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span>Ø·Ø¨Ø§Ø¹Ø©</span>
                  </button>

                  {isTrainerScoped && trainerScope?.onOpenAddStudent && (
                    <button
                      type="button"
                      onClick={() => trainerScope.onOpenAddStudent?.(effectiveGroup?.id)}
                      className="h-8 px-2.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-700/60 border-b-2 font-black text-[11px] rounded-xl flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                      title="Ø¥Ø¶Ø§ÙØ© Ø·Ø§Ù„Ø¨ Ø¬Ø¯ÙŠØ¯"
                    >
                      <UserPlus className="w-3.5 h-3.5 shrink-0" />
                      <span>Ø·Ø§Ù„Ø¨</span>
                    </button>
                  )}

                  {/* Layout Switcher ALWAYS at the VERY FAR LEFT */}
                  <div className="h-8 flex items-center gap-0.5 bg-white dark:bg-slate-900 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0">
                    <button
                      type="button"
                      onClick={() => setViewLayout('cards')}
                      className={`h-full w-7 flex items-center justify-center rounded-lg transition-all cursor-pointer ${
                        viewLayout === 'cards'
                          ? 'bg-indigo-100 dark:bg-indigo-900/80 text-indigo-900 dark:text-white shadow-2xs'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                      title="Ø¹Ø±Ø¶ Ø§Ù„Ø¨Ø·Ø§Ù‚Ø§Øª"
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewLayout('table')}
                      className={`h-full w-7 flex items-center justify-center rounded-lg transition-all cursor-pointer ${
                        viewLayout === 'table'
                          ? 'bg-indigo-100 dark:bg-indigo-900/80 text-indigo-900 dark:text-white shadow-2xs'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                      title="Ø¹Ø±Ø¶ Ø§Ù„Ø¬Ø¯ÙˆÙ„"
                    >
                      <ListFilter className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* SUB-VIEW 1: GROUP SESSION ATTENDANCE */}
          {rosterSubTab === 'group_session' && (
            <div className="space-y-4 animate-fadeIn">

              {/* Live Online Lab Devices Strip (Modular Component â€” Zero Firestore Quota) */}
              <LabOnlineDevicesPanel
                onlineLabDevices={onlineLabDevices}
                trainees={trainees}
                activeBroadcast={activeBroadcast}
                trainerWsConnected={trainerWsConnected}
                trainerWsLatencyMs={trainerWsLatencyMs}
                liveConnectedStudents={liveConnectedStudents}
                onRefreshDevices={() => loadDevices()}
                onOpenMaintenanceModal={() => setIsLabMaintenanceOpen(true)}
                branchId={activeBranchId}
                authHeaders={getStaffAuthHeaders(false)}
              />

              {/* Metrics & Filter Bar */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 bg-gradient-to-l from-slate-50/90 via-white to-slate-50/90 dark:from-slate-950 dark:via-slate-950/90 dark:to-slate-950 p-2.5 sm:p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs">
                <div className="grid grid-cols-2 sm:flex sm:items-center gap-1.5 sm:gap-2 flex-wrap text-xs">
                  <span className="px-2.5 py-1.5 bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-200/80 dark:border-indigo-800/50 rounded-xl font-bold text-indigo-800 dark:text-indigo-200 flex items-center justify-between gap-1.5">
                    <span>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ</span>
                    <strong className="text-indigo-950 dark:text-white font-black tabular-nums">{attendanceStats.total}</strong>
                  </span>
                  <span className="px-2.5 py-1.5 bg-emerald-50/85 dark:bg-emerald-950/40 border border-emerald-200/90 dark:border-emerald-700/60 rounded-xl font-bold text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-1.5">
                    <span>Ø­Ø§Ø¶Ø±</span>
                    <strong className="font-black tabular-nums">{attendanceStats.present}</strong>
                  </span>
                  <span className="px-2.5 py-1.5 bg-amber-50/85 dark:bg-amber-950/40 border border-amber-200/90 dark:border-amber-700/60 rounded-xl font-bold text-amber-800 dark:text-amber-200 flex items-center justify-between gap-1.5">
                    <span>Ù…ØªØ£Ø®Ø±</span>
                    <strong className="font-black tabular-nums">{attendanceStats.late}</strong>
                  </span>
                  <span className="px-2.5 py-1.5 bg-rose-50/85 dark:bg-rose-950/40 border border-rose-200/90 dark:border-rose-700/60 rounded-xl font-bold text-rose-800 dark:text-rose-200 flex items-center justify-between gap-1.5">
                    <span>ØºØ§Ø¦Ø¨</span>
                    <strong className="font-black tabular-nums">{attendanceStats.absent}</strong>
                  </span>
                  <span className="col-span-2 sm:col-span-1 px-2.5 py-1.5 bg-sky-50/85 dark:bg-sky-950/40 border border-sky-200/90 dark:border-sky-700/60 rounded-xl font-bold text-sky-800 dark:text-sky-200 flex items-center justify-between gap-1.5">
                    <span>Ù…Ø³ØªØ£Ø°Ù†</span>
                    <strong className="font-black tabular-nums">{attendanceStats.excused}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 bg-white/90 dark:bg-slate-900 p-1 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setFilterMode('all')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                        filterMode === 'all'
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-600/25'
                          : 'bg-indigo-50/75 hover:bg-indigo-100/90 text-indigo-700 dark:bg-indigo-950/35 dark:hover:bg-indigo-900/50 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/50'
                      }`}
                    >
                      Ø§Ù„ÙƒÙ„ ({attendanceStats.total})
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterMode('present')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                        filterMode === 'present'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-600/25'
                          : 'bg-emerald-50/75 hover:bg-emerald-100/90 text-emerald-700 dark:bg-emerald-950/35 dark:hover:bg-emerald-900/50 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/50'
                      }`}
                    >
                      Ø§Ù„Ø­Ø§Ø¶Ø±ÙˆÙ† ÙÙ‚Ø· ({presentCount})
                    </button>
                  </div>

                  <div className="relative w-48 sm:w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Ø¨Ø­Ø« Ø¨Ø§Ù„Ø·Ø§Ù„Ø¨ Ø£Ùˆ Ø§Ù„ÙƒÙˆØ¯..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl pr-8 pl-3 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm placeholder:text-slate-400"
                    />
                  </div>
                </div>
              </div>

              {/* ClassPoint-Style Bulk Points Bar + Step-by-Step Practical Lab Toggle */}
              <div className="p-3 rounded-2xl bg-gradient-to-l from-amber-50/90 via-white to-indigo-50/80 dark:from-slate-900 dark:via-slate-950 dark:to-indigo-950/30 border border-amber-200 dark:border-amber-500/30 shadow-xs space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500 text-white text-xs font-black shadow-xs">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Ù…Ù†Ø­ Ù†Ù‚Ø§Ø· Ø¬Ù…Ø§Ø¹ÙŠ</span>
                    </span>
                    <div className="flex items-center gap-1">
                      {[5, 10, 15, 20].map(preset => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setBulkAwardPointsInput(preset)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-black border transition-all active:scale-95 cursor-pointer ${
                            bulkAwardPointsInput === preset
                              ? 'bg-amber-500 text-white border-amber-500 shadow-sm shadow-amber-500/25 ring-2 ring-amber-300/45'
                              : 'bg-amber-50/85 hover:bg-amber-100 dark:bg-amber-950/30 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 border-amber-200/90 dark:border-amber-700/40'
                          }`}
                        >
                          +{preset}
                        </button>
                      ))}
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={bulkAwardPointsInput}
                        onChange={(e) => setBulkAwardPointsInput(Math.max(1, Number(e.target.value) || 1))}
                        className="w-16 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-600/50 rounded-lg px-2 py-1 text-xs font-black text-center text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                        title="Ù‚ÙŠÙ…Ø© Ø§Ù„Ù†Ù‚Ø§Ø· Ø§Ù„Ø¬Ù…Ø§Ø¹ÙŠØ©"
                      />
                    </div>
                    <input
                      type="text"
                      value={bulkAwardReason}
                      onChange={(e) => setBulkAwardReason(e.target.value)}
                      placeholder="Ø³Ø¨Ø¨ Ø§Ù„Ù…Ù†Ø­ Ø§Ù„Ø¬Ù…Ø§Ø¹ÙŠ..."
                      className="w-44 sm:w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-amber-400"
                    />
                    <button
                      type="button"
                      onClick={() => handleMassAwardPresent(bulkAwardPointsInput, bulkAwardReason)}
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs shadow-sm transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      <span>Ù…Ù†Ø­ +{bulkAwardPointsInput} Ù„ÙƒÙ„ Ø§Ù„Ø­Ø§Ø¶Ø±ÙŠÙ† ({presentCount})</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowPracticalLabPanel(prev => !prev)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black border transition-all cursor-pointer flex items-center gap-1.5 ${
                      showPracticalLabPanel
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                        : 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-700/50 hover:bg-indigo-50'
                    }`}
                  >
                    <Laptop className="w-3.5 h-3.5" />
                    <span>ðŸ§ª Ù…Ù‡Ø§Ù… Ø§Ù„Ù…Ø¹Ù…Ù„ Ø§Ù„Ø¹Ù…Ù„ÙŠ ({activeLabLesson?.steps.length || 0} Ø®Ø·ÙˆØ§Øª)</span>
                    {showPracticalLabPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* Collapsible Step-by-Step Practical Lab Tasks Panel */}
                {showPracticalLabPanel && activeLabLesson && (
                  <div className="pt-2.5 border-t border-indigo-200/70 dark:border-indigo-800/40 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <select
                          value={selectedLabGradeKey}
                          onChange={(e) => {
                            const gKey = e.target.value as any;
                            setSelectedLabGradeKey(gKey);
                            const lessons = getPracticalLabsForGrade(gKey);
                            if (lessons.length > 0) setSelectedLabLessonId(lessons[0].lessonId);
                          }}
                          className="bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-700/50 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100"
                        >
                          <option value="grade4">Ø§Ù„ØµÙ Ø§Ù„Ø±Ø§Ø¨Ø¹ Ø§Ù„Ø§Ø¨ØªØ¯Ø§Ø¦ÙŠ</option>
                          <option value="grade5">Ø§Ù„ØµÙ Ø§Ù„Ø®Ø§Ù…Ø³ Ø§Ù„Ø§Ø¨ØªØ¯Ø§Ø¦ÙŠ</option>
                          <option value="grade6">Ø§Ù„ØµÙ Ø§Ù„Ø³Ø§Ø¯Ø³ Ø§Ù„Ø§Ø¨ØªØ¯Ø§Ø¦ÙŠ</option>
                          <option value="prep1">Ø§Ù„ØµÙ Ø§Ù„Ø£ÙˆÙ„ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ</option>
                          <option value="prep3">Ø§Ù„ØµÙ Ø§Ù„Ø«Ø§Ù„Ø« Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ (Python & AI)</option>
                          <option value="sec2">Ø§Ù„ØµÙ Ø§Ù„Ø«Ø§Ù†ÙŠ Ø§Ù„Ø«Ø§Ù†ÙˆÙŠ (Ù¢ Ø¨ÙƒØ§Ù„ÙˆØ±ÙŠØ§)</option>
                        </select>

                        <select
                          value={activeLabLesson.lessonId}
                          onChange={(e) => setSelectedLabLessonId(e.target.value)}
                          className="bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-700/50 rounded-xl px-2.5 py-1.5 text-xs font-bold text-indigo-800 dark:text-indigo-200 max-w-md"
                        >
                          {currentLabLessons.map(lesson => (
                            <option key={lesson.lessonId} value={lesson.lessonId}>
                              {lesson.lessonTitle}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] font-bold flex-wrap">
                        <span className="px-2 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-200">
                          ðŸ› ï¸ Ø§Ù„Ø£Ø¯Ø§Ø©: {activeLabLesson.toolName}
                        </span>
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300">
                          â±ï¸ {activeLabLesson.durationMinutes} Ø¯Ù‚ÙŠÙ‚Ø© â€¢ {activeLabLesson.ageLevelLabel}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {activeLabLesson.steps.map((step) => (
                        <div
                          key={step.id}
                          className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200/80 dark:border-indigo-800/50 flex flex-col justify-between gap-2 shadow-2xs"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="px-2 py-0.5 rounded-lg bg-indigo-600 text-white text-[10px] font-black">
                                Ø®Ø·ÙˆØ© {step.stepNum}
                              </span>
                              <span className="text-[11px] font-black text-amber-600 dark:text-amber-400">
                                +{step.points} â­
                              </span>
                            </div>
                            <h5 className="text-xs font-black text-slate-900 dark:text-white leading-snug">
                              {step.title}
                            </h5>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                              {step.instruction}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleMassAwardPresent(step.points, `ØªØ·Ø¨ÙŠÙ‚ Ø¹Ù…Ù„ÙŠ Ø®Ø·ÙˆØ© ${step.stepNum}: ${step.title}`)}
                            className="w-full py-1.5 px-2.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/40 dark:hover:bg-indigo-900/70 text-indigo-700 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-700/50 text-[11px] font-black transition-all cursor-pointer"
                          >
                            â­ Ù…Ù†Ø­ +{step.points} Ù„ÙƒÙ„ Ø§Ù„Ø­Ø§Ø¶Ø±ÙŠÙ† ({presentCount})
                          </button>
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] text-indigo-700 dark:text-indigo-300 font-bold">
                      ðŸ’¡ ØªÙ„Ù…ÙŠØ­ Ø³Ø±ÙŠØ¹: Ø£Ø²Ø±Ø§Ø± Ø§Ù„Ø®Ø·ÙˆØ§Øª (Ø®1 / Ø®2 / Ø®3) Ø¸Ø§Ù‡Ø±Ø© Ø§Ù„Ø¢Ù† Ù…Ø¨Ø§Ø´Ø±Ø© Ø¹Ù„Ù‰ ÙƒØ§Ø±Øª ÙƒÙ„ Ø·Ø§Ù„Ø¨ Ù„ØªÙ‚ÙŠÙŠÙ… Ø§Ù„ØªÙ†ÙÙŠØ° Ø§Ù„ÙØ±Ø¯ÙŠ Ø¨Ù†Ù‚Ø±Ø© ÙˆØ§Ø­Ø¯Ø©!
                    </p>
                  </div>
                )}
              </div>

              {/* TABLE VIEW */}
              {viewLayout === 'table' ? (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="bg-slate-100/80 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-black">
                        <th className="p-3">#</th>
                        <th className="p-3">Ø§Ù„Ù…ØªØ¯Ø±Ø¨ / Ø§Ù„Ù…Ø¹Ù…Ù„</th>
                        <th className="p-3">Ø§Ù„ÙƒÙˆØ¯ ÙˆØ§Ù„Ù‡Ø§ØªÙ</th>
                        <th className="p-3">Ø­Ø§Ù„Ø© Ø§Ù„Ø­Ø¶ÙˆØ±</th>
                        <th className="p-3">Ø§Ù„Ø¯Ø±Ø¬Ø© (/{sessionMaxScore})</th>
                        <th className="p-3">Ù…Ù„Ø§Ø­Ø¸Ø§Øª / Ø§Ù„Ù…Ø¹Ù…Ù„</th>
                        <th className="p-3">Ø§Ù„ØªÙ…ÙŠØ² ÙˆØ§Ù„Ù†Ø¬ÙˆÙ…</th>
                        <th className="p-3 text-center">Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {displayedTrainees.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="text-center py-12 text-slate-500 text-xs">
                            Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ø·Ù„Ø§Ø¨ Ù…Ø·Ø§Ø¨Ù‚ÙŠÙ† Ù„Ù„Ø¨Ø­Ø«
                          </td>
                        </tr>
                      ) : (
                        displayedTrainees.map((trainee, index) => {
                          const currentStatus = attendanceMap[trainee.id] || 'present';
                          const currentPts = trainee.totalPoints !== undefined ? trainee.totalPoints : (trainee.points || 0);
                          const currentNotes = attendanceDetails[trainee.id]?.notes || '';
                          const onlineDev = getOnlineDeviceForTrainee(trainee);
                          const currentGrade = sessionGradesMap[trainee.id] ?? '';
                          const resolvedPhoto = getResolvedTraineePhoto(trainee);

                          return (
                            <tr key={trainee.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/50 transition-colors">
                              <td className="p-3 font-mono text-slate-400 font-bold tabular-nums">{index + 1}</td>
                              <td className="p-3">
                                <div className="flex items-center gap-2.5">
                                  <div className="relative w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold text-xs overflow-hidden border border-indigo-200 dark:border-indigo-800 shrink-0">
                                    <span>{(trainee.fullName || 'Ø·').charAt(0)}</span>
                                    {resolvedPhoto && (
                                      <img
                                        src={resolvedPhoto}
                                        alt={trainee.fullName}
                                        onError={handleTraineePhotoError}
                                        className="absolute inset-0 w-full h-full object-cover"
                                      />
                                    )}
                                  </div>
                                  <div>
                                    <span className="font-black text-slate-900 dark:text-white block">
                                      {trainee.fullName || trainee.name}
                                    </span>
                                    {onlineDev && (
                                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                                        Ù…ØªØµÙ„ Ø§Ù„Ø¢Ù† Â· {onlineDev.name || onlineDev.deviceId}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="p-3">
                                <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400 font-bold">{trainee.code || trainee.studentCode || 'â€”'}</div>
                                {trainee.parentPhone && (
                                  <div className="text-[10px] text-slate-400 dir-ltr font-mono">ðŸ“ž {trainee.parentPhone}</div>
                                )}
                              </td>
                              <td className="p-3">
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleStatusChange(trainee.id, 'present')}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black border cursor-pointer transition-all active:scale-95 ${
                                      currentStatus === 'present'
                                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-sm shadow-emerald-600/25 ring-2 ring-emerald-400/40'
                                        : 'bg-emerald-50/90 hover:bg-emerald-100 dark:bg-emerald-950/35 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 border-emerald-200/90 dark:border-emerald-700/50'
                                    }`}
                                  >
                                    âœ“ Ø­Ø§Ø¶Ø±
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleStatusChange(trainee.id, 'late')}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black border cursor-pointer transition-all active:scale-95 ${
                                      currentStatus === 'late'
                                        ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-500 shadow-sm shadow-amber-500/25 ring-2 ring-amber-300/50'
                                        : 'bg-amber-50/90 hover:bg-amber-100 dark:bg-amber-950/35 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 border-amber-200/90 dark:border-amber-700/50'
                                    }`}
                                  >
                                    â± Ù…ØªØ£Ø®Ø±
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleStatusChange(trainee.id, 'absent')}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black border cursor-pointer transition-all active:scale-95 ${
                                      currentStatus === 'absent'
                                        ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-600 shadow-sm shadow-rose-600/25 ring-2 ring-rose-400/40'
                                        : 'bg-rose-50/90 hover:bg-rose-100 dark:bg-rose-950/35 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border-rose-200/90 dark:border-rose-700/50'
                                    }`}
                                  >
                                    âœ— ØºØ§Ø¦Ø¨
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleStatusChange(trainee.id, 'excused')}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black border cursor-pointer transition-all active:scale-95 ${
                                      currentStatus === 'excused'
                                        ? 'bg-sky-600 hover:bg-sky-700 text-white border-sky-600 shadow-sm shadow-sky-600/25 ring-2 ring-sky-400/40'
                                        : 'bg-sky-50/90 hover:bg-sky-100 dark:bg-sky-950/35 dark:hover:bg-sky-900/50 text-sky-700 dark:text-sky-300 border-sky-200/90 dark:border-sky-700/50'
                                    }`}
                                  >
                                    Ù…Ø³ØªØ£Ø°Ù†
                                  </button>
                                </div>
                              </td>
                              <td className="p-3">
                                <input
                                  type="number"
                                  min={0}
                                  max={sessionMaxScore}
                                  step={0.5}
                                  placeholder={`0 - ${sessionMaxScore}`}
                                  value={currentGrade}
                                  onChange={(e) => handleSessionGradeChange(trainee.id, e.target.value)}
                                  className="w-20 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg px-2 py-1 text-xs font-black text-center tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                              </td>
                              <td className="p-3">
                                <input
                                  type="text"
                                  placeholder="Ù…Ù„Ø§Ø­Ø¸Ø§Øª..."
                                  value={currentNotes}
                                  onChange={(e) => handleNotesChange(trainee.id, e.target.value)}
                                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-lg px-2 py-1 text-xs focus:outline-none"
                                />
                              </td>
                              <td className="p-3">
                                <div className="flex items-center gap-1 flex-wrap">
                                  <span className="px-2 py-0.5 bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 rounded-lg text-xs font-black tabular-nums">
                                    â­ {currentPts}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleAwardPoints(trainee, 5, 'ØªÙØ§Ø¹Ù„ ÙˆØªÙ…ÙŠØ² Ø¨Ø§Ù„Ø­ØµØ©')}
                                    className="px-1.5 py-0.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-black text-xs border border-indigo-200 cursor-pointer"
                                    title="Ù…Ù†Ø­ +5 Ù†Ø¬ÙˆÙ…"
                                  >
                                    +5
                                  </button>
                                  <div className="flex items-center gap-0.5 bg-slate-50 dark:bg-slate-900 border border-amber-200 dark:border-amber-600/40 rounded-lg px-1 py-0.5">
                                    <input
                                      type="number"
                                      placeholder="Ø±Ù‚Ù…"
                                      value={inlinePointsByTrainee[trainee.id] || ''}
                                      onChange={(e) => setInlinePointsByTrainee(prev => ({ ...prev, [trainee.id]: e.target.value }))}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          handleInlineQuickAward(trainee);
                                        }
                                      }}
                                      className="w-11 bg-transparent text-[11px] font-black text-center text-slate-900 dark:text-white focus:outline-none"
                                      title="Ø£Ø¯Ø®Ù„ Ø¹Ø¯Ø¯ Ù†Ù‚Ø§Ø· ÙˆØ§Ø¶ØºØ· Enter Ø£Ùˆ Ù…Ù†Ø­"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleInlineQuickAward(trainee)}
                                      className="px-1.5 py-0.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[10px] font-black cursor-pointer"
                                    >
                                      Ù…Ù†Ø­
                                    </button>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => openCustomPointsModal(trainee)}
                                    className="px-1.5 py-0.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg font-black text-[11px] border border-amber-200 cursor-pointer"
                                    title="Ù…Ù†Ø­ Ù†Ù‚Ø§Ø· Ù…Ø®ØµØµØ© Ù…Ø¹ Ø¬Ù…Ù„Ø©/Ø³Ø¨Ø¨"
                                  >
                                    Ù…Ø®ØµØµ âœï¸
                                  </button>
                                </div>
                              </td>
                              <td className="p-3 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenStudentLectureCert(trainee)}
                                    className="px-2.5 py-1 bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-500 hover:to-yellow-600 text-slate-950 rounded-lg text-xs font-black shadow-xs flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                                    title="Ù…Ù†Ø­ ÙˆØ¥ØµØ¯Ø§Ø± Ø´Ù‡Ø§Ø¯Ø© ØªÙÙˆÙ‚ Ù„Ù‡Ø°Ø§ Ø§Ù„Ø·Ø§Ù„Ø¨ ÙÙŠ Ø§Ù„Ù…Ø­Ø§Ø¶Ø±Ø©"
                                  >
                                    <Award className="w-3.5 h-3.5" />
                                    <span>Ø´Ù‡Ø§Ø¯Ø© ØªÙÙˆÙ‚</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedHistoryStudentId(trainee.id);
                                      setRosterSubTab('student_history');
                                    }}
                                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-bold border border-slate-300 dark:border-slate-700 flex items-center gap-1 cursor-pointer"
                                    title="Ø¹Ø±Ø¶ Ø¬Ù…ÙŠØ¹ Ø£ÙŠØ§Ù… ÙˆØªÙˆØ§Ø±ÙŠØ® Ø­Ø¶ÙˆØ± Ø§Ù„Ø·Ø§Ù„Ø¨"
                                  >
                                    <History className="w-3.5 h-3.5 text-indigo-600" />
                                    <span>Ø³Ø¬Ù„ Ø§Ù„Ø£ÙŠØ§Ù…</span>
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
              ) : (
                /* CARDS VIEW */
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {displayedTrainees.length === 0 ? (
                    <div className="text-center py-16 text-slate-500 text-xs col-span-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl">
                      {currentGroupTrainees.length === 0
                        ? 'Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ø·Ù„Ø§Ø¨ Ù…Ø³Ø¬Ù„ÙŠÙ† Ø¨Ù‡Ø°Ù‡ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø­Ø§Ù„ÙŠØ§Ù‹'
                        : 'Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ø·Ù„Ø§Ø¨ Ù…Ø·Ø§Ø¨Ù‚ÙŠÙ† Ù„ÙÙ„ØªØ± Ø§Ù„Ø¨Ø­Ø« Ø§Ù„Ù…Ø­Ø¯Ø¯'}
                    </div>
                  ) : (
                    displayedTrainees.map((trainee) => {
                      const currentStatus = attendanceMap[trainee.id] || 'present';
                      const currentPts = trainee.totalPoints !== undefined ? trainee.totalPoints : (trainee.points || 0);
                      const currentNotes = attendanceDetails[trainee.id]?.notes || '';
                      const onlineDev = getOnlineDeviceForTrainee(trainee);
                      const currentGrade = sessionGradesMap[trainee.id] ?? '';
                      const resolvedPhoto = getResolvedTraineePhoto(trainee);

                      return (
                        <div
                          key={trainee.id}
                          className="p-4 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl flex flex-col justify-between gap-3 transition-all shadow-sm"
                        >
                          {/* Trainee Top Info */}
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="relative w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm overflow-hidden border border-indigo-200 dark:border-indigo-800">
                                <span>{(trainee.fullName || trainee.name || 'Ø·').charAt(0)}</span>
                                {resolvedPhoto && (
                                  <img
                                    src={resolvedPhoto}
                                    alt={trainee.fullName || trainee.name}
                                    onError={handleTraineePhotoError}
                                    className="absolute inset-0 w-full h-full object-cover"
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-xs font-black text-slate-900 dark:text-white truncate">
                                  {trainee.fullName || trainee.name}
                                </h4>
                                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 font-bold">
                                    {trainee.code || trainee.studentCode || 'Ø¨Ø¯ÙˆÙ† ÙƒÙˆØ¯'}
                                  </span>
                                  {onlineDev && (
                                    <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-0.5">
                                      <Laptop className="w-3 h-3" />
                                      <span>Ù…ØªØµÙ„ Â· {onlineDev.name || onlineDev.deviceId}</span>
                                    </span>
                                  )}
                                  {!onlineDev && trainee.parentPhone && (
                                    <span className="text-[10px] text-slate-400 dark:text-slate-500 dir-ltr font-mono">
                                      ðŸ“ž {trainee.parentPhone}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Points & History button */}
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="px-2 py-1 bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 rounded-xl text-xs font-black flex items-center gap-1 tabular-nums">
                                <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                {currentPts}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedHistoryStudentId(trainee.id);
                                  setRosterSubTab('student_history');
                                }}
                                className="p-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-[10px] font-bold border border-slate-300 dark:border-slate-700"
                                title="Ø¹Ø±Ø¶ Ø³Ø¬Ù„ Ø£ÙŠØ§Ù… Ø­Ø¶ÙˆØ± Ø§Ù„Ø·Ø§Ù„Ø¨"
                              >
                                <History className="w-3.5 h-3.5 text-indigo-600" />
                              </button>
                            </div>
                          </div>

                          {/* Attendance Status Selector */}
                          <div>
                            <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                              Ø­Ø§Ù„Ø© Ø§Ù„Ø­Ø¶ÙˆØ±:
                            </div>
                            <div className="grid grid-cols-4 gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleStatusChange(trainee.id, 'present')}
                                className={`py-1.5 px-1 text-[11px] font-black rounded-xl border transition-all active:scale-95 cursor-pointer text-center ${
                                  currentStatus === 'present'
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-sm shadow-emerald-600/25 ring-2 ring-emerald-400/40'
                                    : 'bg-emerald-50/90 hover:bg-emerald-100 dark:bg-emerald-950/35 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 border-emerald-200/90 dark:border-emerald-700/50 shadow-2xs'
                                }`}
                              >
                                âœ“ Ø­Ø§Ø¶Ø±
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(trainee.id, 'late')}
                                className={`py-1.5 px-1 text-[11px] font-black rounded-xl border transition-all active:scale-95 cursor-pointer text-center ${
                                  currentStatus === 'late'
                                    ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-500 shadow-sm shadow-amber-500/25 ring-2 ring-amber-300/50'
                                    : 'bg-amber-50/90 hover:bg-amber-100 dark:bg-amber-950/35 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 border-amber-200/90 dark:border-amber-700/50 shadow-2xs'
                                }`}
                              >
                                â± Ù…ØªØ£Ø®Ø±
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(trainee.id, 'absent')}
                                className={`py-1.5 px-1 text-[11px] font-black rounded-xl border transition-all active:scale-95 cursor-pointer text-center ${
                                  currentStatus === 'absent'
                                    ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-600 shadow-sm shadow-rose-600/25 ring-2 ring-rose-400/40'
                                    : 'bg-rose-50/90 hover:bg-rose-100 dark:bg-rose-950/35 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border-rose-200/90 dark:border-rose-700/50 shadow-2xs'
                                }`}
                              >
                                âœ— ØºØ§Ø¦Ø¨
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(trainee.id, 'excused')}
                                className={`py-1.5 px-1 text-[11px] font-black rounded-xl border transition-all active:scale-95 cursor-pointer text-center ${
                                  currentStatus === 'excused'
                                    ? 'bg-sky-600 hover:bg-sky-700 text-white border-sky-600 shadow-sm shadow-sky-600/25 ring-2 ring-sky-400/40'
                                    : 'bg-sky-50/90 hover:bg-sky-100 dark:bg-sky-950/35 dark:hover:bg-sky-900/50 text-sky-700 dark:text-sky-300 border-sky-200/90 dark:border-sky-700/50 shadow-2xs'
                                }`}
                              >
                                Ù…Ø³ØªØ£Ø°Ù†
                              </button>
                            </div>
                          </div>

                          {/* Inline Session Grade + Notes (Local Only) */}
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1 shrink-0 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2 py-1">
                              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Ø¯Ø±Ø¬Ø©:</span>
                              <input
                                type="number"
                                min={0}
                                max={sessionMaxScore}
                                step={0.5}
                                placeholder="â€”"
                                value={currentGrade}
                                onChange={(e) => handleSessionGradeChange(trainee.id, e.target.value)}
                                className="w-12 bg-transparent text-slate-900 dark:text-white text-xs font-black text-center tabular-nums focus:outline-none"
                              />
                              <span className="text-[10px] font-mono text-slate-400">/{sessionMaxScore}</span>
                            </div>
                            <input
                              type="text"
                              placeholder="Ù…Ù„Ø§Ø­Ø¸Ø§Øª Ø§Ù„Ø­ØµØ© / Ø±Ù‚Ù… Ø§Ù„Ø¬Ù‡Ø§Ø²..."
                              value={currentNotes}
                              onChange={(e) => handleNotesChange(trainee.id, e.target.value)}
                              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl px-2.5 py-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder:text-slate-400"
                            />
                          </div>

                          {/* Points Buttons + Direct Inline Custom Points Input */}
                          <div className="space-y-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                  Ø±ØµØ¯ Ø§Ù„ØªÙ…ÙŠØ²:
                                </span>
                                {recentPointFlash[trainee.id] && (
                                  <span
                                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-black animate-bounce ${
                                      recentPointFlash[trainee.id].delta > 0
                                        ? 'bg-emerald-500 text-white'
                                        : 'bg-rose-500 text-white'
                                    }`}
                                  >
                                    {recentPointFlash[trainee.id].delta > 0
                                      ? `+${recentPointFlash[trainee.id].delta} â­`
                                      : recentPointFlash[trainee.id].delta}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1 flex-wrap justify-end">
                                <button
                                  type="button"
                                  onClick={() => handleAwardPoints(trainee, 1, 'Ø¥Ø¬Ø§Ø¨Ø© Ù…ØªÙ…ÙŠØ²Ø©')}
                                  className="px-2 py-1 bg-sky-50 hover:bg-sky-500 hover:text-white active:bg-sky-600 active:text-white dark:bg-sky-950/40 dark:hover:bg-sky-600 text-sky-700 dark:text-sky-300 border border-sky-200/90 dark:border-sky-700/50 rounded-xl text-xs font-black transition-all active:scale-95 cursor-pointer shadow-2xs"
                                  title="Ù…Ù†Ø­ +1 Ù†Ù‚Ø·Ø©"
                                >
                                  +1 â­
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAwardPoints(trainee, 5, 'Ù…Ø´Ø§Ø±ÙƒØ© ÙˆØªÙØ§Ø¹Ù„ Ù…ØªÙ…ÙŠØ² Ø¨Ø§Ù„Ø­ØµØ©')}
                                  className="px-2 py-1 bg-indigo-50 hover:bg-indigo-600 hover:text-white active:bg-indigo-700 active:text-white dark:bg-indigo-950/40 dark:hover:bg-indigo-600 text-indigo-700 dark:text-indigo-300 border border-indigo-200/90 dark:border-indigo-700/50 rounded-xl text-xs font-black transition-all active:scale-95 cursor-pointer shadow-2xs"
                                  title="Ù…Ù†Ø­ +5 Ù†Ù‚Ø§Ø·"
                                >
                                  +5 ðŸŒŸ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAwardPoints(trainee, 10, 'Ø¥Ø¨Ø¯Ø§Ø¹ ÙˆØªÙÙˆÙ‚ Ø§Ø³ØªØ«Ù†Ø§Ø¦ÙŠ')}
                                  className="px-2 py-1 bg-violet-50 hover:bg-violet-600 hover:text-white active:bg-violet-700 active:text-white dark:bg-violet-950/40 dark:hover:bg-violet-600 text-violet-700 dark:text-violet-300 border border-violet-200/90 dark:border-violet-700/50 rounded-xl text-xs font-black transition-all active:scale-95 cursor-pointer shadow-2xs"
                                  title="Ù…Ù†Ø­ +10 Ù†Ù‚Ø§Ø·"
                                >
                                  +10 ðŸ†
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAwardPoints(trainee, -2, 'ØªÙ†Ø¨ÙŠÙ‡ Ø§Ù†Ø¶Ø¨Ø§Ø·')}
                                  className="px-2 py-1 bg-rose-50 hover:bg-rose-600 hover:text-white active:bg-rose-700 active:text-white dark:bg-rose-950/40 dark:hover:bg-rose-600 text-rose-700 dark:text-rose-300 border border-rose-200/90 dark:border-rose-700/50 rounded-xl text-[10px] font-black transition-all active:scale-95 cursor-pointer shadow-2xs"
                                  title="Ø®ØµÙ… 2 Ù†Ù‚Ø·Ø©"
                                >
                                  -2
                                </button>
                              </div>
                            </div>

                            {/* Direct Inline Quick Points Input + Reason Modal + Lecture Excellence Certificate */}
                            <div className="flex items-center justify-between gap-1.5 flex-wrap">
                              <div className="flex items-center gap-1 bg-emerald-50/60 dark:bg-slate-900 border border-emerald-200/90 dark:border-emerald-700/40 rounded-xl p-0.5">
                                <input
                                  type="number"
                                  placeholder="Ù†Ù‚Ø§Ø·..."
                                  value={inlinePointsByTrainee[trainee.id] || ''}
                                  onChange={(e) => setInlinePointsByTrainee(prev => ({ ...prev, [trainee.id]: e.target.value }))}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleInlineQuickAward(trainee);
                                    }
                                  }}
                                  className="w-14 bg-white dark:bg-slate-950 rounded-lg px-1.5 py-0.5 text-[11px] font-black text-center text-slate-900 dark:text-white focus:outline-none"
                                  title="Ø£Ø¯Ø®Ù„ Ø±Ù‚Ù… Ø§Ù„Ù†Ù‚Ø§Ø· ÙˆØ§Ø¶ØºØ· Ù…Ù†Ø­ ÙÙˆØ±Ø§Ù‹"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleInlineQuickAward(trainee)}
                                  className="px-2 py-0.5 bg-emerald-100 hover:bg-emerald-600 hover:text-white active:bg-emerald-700 active:text-white dark:bg-emerald-900/50 dark:hover:bg-emerald-600 text-emerald-800 dark:text-emerald-200 border border-emerald-300/80 dark:border-emerald-600/50 rounded-lg text-[11px] font-black cursor-pointer transition-all active:scale-95"
                                >
                                  +Ù…Ù†Ø­ âœ“
                                </button>
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openCustomPointsModal(trainee)}
                                  className="px-2.5 py-1 bg-amber-50 hover:bg-amber-500 hover:text-white active:bg-amber-600 active:text-white dark:bg-amber-950/35 dark:hover:bg-amber-600 text-amber-800 dark:text-amber-300 border border-amber-200/90 dark:border-amber-600/40 rounded-xl text-[11px] font-black transition-all active:scale-95 cursor-pointer shadow-2xs"
                                  title="Ù…Ù†Ø­ Ù†Ù‚Ø§Ø· Ù…Ø®ØµØµØ© Ù…Ø¹ Ø¬Ù…Ù„Ø© ØªØ´Ø¬ÙŠØ¹ÙŠØ© Ø£Ùˆ Ø³Ø¨Ø¨"
                                >
                                  Ù…Ø®ØµØµ âœï¸
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenStudentLectureCert(trainee)}
                                  className="px-2.5 py-1 bg-gradient-to-l from-amber-100 via-yellow-50 to-amber-100 hover:from-amber-500 hover:via-amber-500 hover:to-yellow-500 hover:text-white active:from-amber-600 active:to-amber-600 active:text-white dark:from-amber-950/50 dark:via-yellow-950/30 dark:to-amber-950/50 dark:text-amber-200 dark:hover:text-white text-amber-900 rounded-xl text-[11px] font-black shadow-2xs transition-all active:scale-95 cursor-pointer flex items-center gap-1 border border-amber-300/90 dark:border-amber-600/50"
                                  title="Ù…Ù†Ø­ ÙˆØ¥ØµØ¯Ø§Ø± Ø´Ù‡Ø§Ø¯Ø© ØªÙÙˆÙ‚ Ù„Ù‡Ø°Ø§ Ø§Ù„Ø·Ø§Ù„Ø¨ ÙÙŠ Ø§Ù„Ù…Ø­Ø§Ø¶Ø±Ø©"
                                >
                                  <Award className="w-3 h-3" />
                                  <span>Ø´Ù‡Ø§Ø¯Ø© ØªÙÙˆÙ‚</span>
                                </button>
                              </div>
                            </div>

                            {/* Live Practical Lab Step Pills (Visible when Practical Lab Panel is open) */}
                            {showPracticalLabPanel && activeLabLesson && (
                              <div className="flex items-center gap-1 flex-wrap pt-1 border-t border-indigo-100 dark:border-indigo-900/40">
                                <span className="text-[10px] font-black text-indigo-700 dark:text-indigo-300">Ø®Ø·ÙˆØ§Øª Ø§Ù„Ù…Ø¹Ù…Ù„:</span>
                                {activeLabLesson.steps.map(step => {
                                  const isDone = Boolean(awardedLabSteps[trainee.id]?.[step.id]);
                                  return (
                                    <button
                                      key={step.id}
                                      type="button"
                                      onClick={() => handleAwardLabStepForTrainee(trainee, step)}
                                      className={`px-2 py-0.5 rounded-lg text-[10px] font-black border transition-all cursor-pointer ${
                                        isDone
                                          ? 'bg-emerald-600 text-white border-emerald-500 shadow-2xs'
                                          : 'bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-200 border-indigo-200 dark:border-indigo-700/50'
                                      }`}
                                      title={step.title}
                                    >
                                      {isDone ? 'âœ“ ' : ''}Ø®{step.stepNum} (+{step.points})
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}

          {/* SUB-VIEW 2: STUDENT ATTENDANCE HISTORY INSPECTION */}
          {rosterSubTab === 'student_history' && (
            <div className="space-y-5 animate-fadeIn">
              
              {/* Student Selector Card */}
              <div className="bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 flex-wrap w-full md:w-auto">
                  <label className="text-xs font-black text-slate-800 dark:text-slate-200 shrink-0">
                    Ø§Ø®ØªØ± Ø§Ù„Ø·Ø§Ù„Ø¨ Ù„ÙØ­Øµ Ø³Ø¬Ù„ Ø£ÙŠØ§Ù…Ù‡:
                  </label>
                  <select
                    value={selectedHistoryStudentId}
                    onChange={(e) => setSelectedHistoryStudentId(e.target.value)}
                    className="w-full md:w-72 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-black rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                  >
                    <option value="">
                      {effectiveGroup && !historyShowAllStudents
                        ? `-- Ø§Ø®ØªØ± Ù…Ù† ${effectiveGroup.name} (${currentGroupTrainees.length}) --`
                        : `-- Ø§Ø®ØªØ± Ø·Ø§Ù„Ø¨Ø§Ù‹ Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© (${trainees.length}) --`}
                    </option>
                    {((effectiveGroup && !historyShowAllStudents) ? currentGroupTrainees : trainees).map(t => (
                      <option key={t.id} value={t.id}>
                        {t.fullName || t.name} ({t.code || 'Ø¨Ø¯ÙˆÙ† ÙƒÙˆØ¯'})
                      </option>
                    ))}
                  </select>
                  {effectiveGroup && (
                    <button
                      type="button"
                      onClick={() => setHistoryShowAllStudents((v) => !v)}
                      className="text-[11px] font-bold px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
                    >
                      {historyShowAllStudents ? 'Ø·Ù„Ø§Ø¨ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© ÙÙ‚Ø·' : 'Ø¹Ø±Ø¶ ÙƒÙ„ Ø·Ù„Ø§Ø¨ Ø§Ù„Ù…Ø±ÙƒØ²'}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedHistoryStudentId) {
                        loadStudentHistory(selectedHistoryStudentId);
                      }
                    }}
                    className="px-3.5 py-2 bg-white dark:bg-slate-900 hover:bg-slate-100 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingHistory ? 'animate-spin text-indigo-600' : ''}`} />
                    <span>ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø³Ø¬Ù„</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRosterSubTab('group_session')}
                    className="px-3.5 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-bold"
                  >
                    Ø§Ù„Ø¹ÙˆØ¯Ø© Ù„ÙƒØ´Ù Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© â†©
                  </button>
                </div>
              </div>

              {/* Selected Student Details & Attendance Metrics */}
              {selectedHistoryStudentId ? (
                (() => {
                  const student = trainees.find(t => t.id === selectedHistoryStudentId);
                  const totalRecorded = studentHistoryRecords.length;
                  const presentSessions = studentHistoryRecords.filter(r => r.status === 'present').length;
                  const lateSessions = studentHistoryRecords.filter(r => r.status === 'late').length;
                  const absentSessions = studentHistoryRecords.filter(r => r.status === 'absent').length;
                  const excusedSessions = studentHistoryRecords.filter(r => r.status === 'excused').length;
                  const attendanceRate = totalRecorded > 0 ? Math.round(((presentSessions + lateSessions) / totalRecorded) * 100) : 100;

                  return (
                    <div className="space-y-4">
                      {/* Student Profile Ribbon */}
                      <div className="bg-white dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-lg overflow-hidden border border-indigo-200">
                            <span>{(student?.fullName || 'Ø·').charAt(0)}</span>
                            {getResolvedTraineePhoto(student) && (
                              <img
                                src={getResolvedTraineePhoto(student)}
                                alt=""
                                onError={handleTraineePhotoError}
                                className="absolute inset-0 w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <div>
                            <h3 className="text-base font-black text-slate-900 dark:text-white">
                              {student?.fullName || student?.name}
                            </h3>
                            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                              <span>Ø§Ù„ÙƒÙˆØ¯: <strong className="text-slate-800 dark:text-slate-200">{student?.code || 'â€”'}</strong></span>
                              {student?.parentPhone && <span>| Ù‡Ø§ØªÙ ÙˆÙ„ÙŠ Ø§Ù„Ø£Ù…Ø±: {student.parentPhone}</span>}
                            </div>
                          </div>
                        </div>

                        {/* Quick Stats */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                          <div className="bg-slate-50 dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800">
                            <span className="text-[10px] text-slate-500 block font-bold">Ù†Ø³Ø¨Ø© Ø§Ù„Ø­Ø¶ÙˆØ±</span>
                            <span className="text-sm font-black text-emerald-600">{attendanceRate}%</span>
                          </div>
                          <div className="bg-slate-50 dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800">
                            <span className="text-[10px] text-slate-500 block font-bold">Ø¬Ù„Ø³Ø§Øª Ø§Ù„Ø­Ø¶ÙˆØ±</span>
                            <span className="text-sm font-black text-indigo-600">{presentSessions + lateSessions}</span>
                          </div>
                          <div className="bg-slate-50 dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800">
                            <span className="text-[10px] text-slate-500 block font-bold">Ù…Ø±Ø§Øª Ø§Ù„ØºÙŠØ§Ø¨</span>
                            <span className="text-sm font-black text-rose-600">{absentSessions}</span>
                          </div>
                          <div className="bg-slate-50 dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800">
                            <span className="text-[10px] text-slate-500 block font-bold">Ù†Ø¬ÙˆÙ… Ø§Ù„ØªÙ…ÙŠØ²</span>
                            <span className="text-sm font-black text-amber-500">â­ {student?.totalPoints || student?.points || 0}</span>
                          </div>
                        </div>
                      </div>

                      {/* Chronological Attendance Records Table */}
                      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm">
                        <table className="w-full text-right text-xs">
                          <thead>
                            <tr className="bg-slate-100/80 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-black">
                              <th className="p-3">#</th>
                              <th className="p-3">ØªØ§Ø±ÙŠØ® Ø§Ù„ÙŠÙˆÙ… / Ø§Ù„Ø¬Ù„Ø³Ø©</th>
                              <th className="p-3">ÙˆÙ‚Øª Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„ÙØ¹Ù„ÙŠ</th>
                              <th className="p-3">Ø­Ø§Ù„Ø© Ø§Ù„Ø­Ø¶ÙˆØ±</th>
                              <th className="p-3">Ø¬Ù‡Ø§Ø² Ø§Ù„Ù…Ø¹Ù…Ù„ ÙˆØ§Ù„Ù…Ù„Ø§Ø­Ø¸Ø§Øª</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {isLoadingHistory ? (
                              <tr>
                                <td colSpan={5} className="text-center py-12 text-slate-500">
                                  Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø³Ø¬Ù„ Ø­Ø¶ÙˆØ± Ø§Ù„Ø·Ø§Ù„Ø¨...
                                </td>
                              </tr>
                            ) : studentHistoryRecords.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="text-center py-12 text-slate-500">
                                  Ù„Ø§ ØªÙˆØ¬Ø¯ Ø³Ø¬Ù„Ø§Øª Ø­Ø¶ÙˆØ± Ù…Ø³Ø¬Ù„Ø© Ù„Ù‡Ø°Ø§ Ø§Ù„Ø·Ø§Ù„Ø¨ Ø­ØªÙ‰ Ø§Ù„Ø¢Ù†
                                </td>
                              </tr>
                            ) : (
                              studentHistoryRecords.map((rec, idx) => {
                                const st = rec.status;
                                return (
                                  <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/50">
                                    <td className="p-3 font-mono text-slate-400 font-bold">{idx + 1}</td>
                                    <td className="p-3 font-black text-slate-900 dark:text-white">
                                      <div className="flex items-center gap-1.5">
                                        <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                                        <span>{formatArabicDate(rec.date)}</span>
                                      </div>
                                      <span className="text-[10px] text-slate-400 font-mono block">{rec.date}</span>
                                    </td>
                                    <td className="p-3 font-mono text-slate-700 dark:text-slate-300">
                                      {rec.time ? (
                                        <span className="flex items-center gap-1">
                                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                                          {formatArabicTime(rec.time)}
                                        </span>
                                      ) : rec.createdAt ? (
                                        new Date(rec.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
                                      ) : 'â€”'}
                                    </td>
                                    <td className="p-3">
                                      {st === 'present' ? (
                                        <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-black">
                                          âœ“ Ø­Ø§Ø¶Ø± Ø¨Ø§Ù„Ù…Ø¹Ù…Ù„
                                        </span>
                                      ) : st === 'late' ? (
                                        <span className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-xs font-black">
                                          â± Ù…ØªØ£Ø®Ø±
                                        </span>
                                      ) : st === 'absent' ? (
                                        <span className="px-2.5 py-1 bg-rose-50 text-rose-800 border border-rose-200 rounded-lg text-xs font-black">
                                          âœ— ØºØ§Ø¦Ø¨
                                        </span>
                                      ) : (
                                        <span className="px-2.5 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-lg text-xs font-black">
                                          Ù…Ø³ØªØ£Ø°Ù†
                                        </span>
                                      )}
                                    </td>
                                    <td className="p-3 text-slate-600 dark:text-slate-400">
                                      {rec.notes || 'â€”'}
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="text-center py-16 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-slate-500 text-xs">
                  ÙŠØ±Ø¬Ù‰ Ø§Ø®ØªÙŠØ§Ø± Ø·Ø§Ù„Ø¨ Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø£Ø¹Ù„Ø§Ù‡ Ù„Ø¹Ø±Ø¶ ÙˆÙØ­Øµ Ø³Ø¬Ù„ Ø£ÙŠØ§Ù… Ø¯Ø®ÙˆÙ„Ù‡ Ø§Ù„Ù…Ø¹Ù…Ù„ ÙˆØªÙØ§ØµÙŠÙ„ Ø­Ø¶ÙˆØ±Ù‡
                </div>
              )}
            </div>
          )}

        </div>
      )}

      {/* 4B. LIVE PRESENTATION STUDIO (PowerPoint / Screen Share / PDF Slideshow / Local Grade Books / Instant Push) */}
      {activeTab === 'studio' && (() => {
        const gradeMeta = detectCurriculumGradeKey(
          `${activeCourseForLab?.name || ''} ${activeCourseForLab?.title || ''} ${(activeCourseForLab as any)?.gradeLevel || ''} ${effectiveGroup?.name || ''} ${(effectiveGroup as any)?.gradeLevel || ''}`
        );
        return (
        <div className="animate-fadeIn">
          <LabPresentationStudio
            courseId={activeCourseForLab?.id || effectiveGroup?.courseId || effectiveGroup?.id || 'general'}
            courseName={activeCourseForLab?.name || activeCourseForLab?.title || effectiveGroup?.name || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„Ø­Ø§Ù„ÙŠØ©'}
            groupId={effectiveGroup?.id || ''}
            groupName={effectiveGroup?.name || ''}
            gradeKey={gradeMeta.gradeKey !== 'general' ? gradeMeta.gradeKey : undefined}
            gradeLabel={gradeMeta.gradeKey !== 'general' ? gradeMeta.gradeLabel : undefined}
            trainerName={scopedTrainer?.name || user?.fullName || 'Ø§Ù„Ù…Ø­Ø§Ø¶Ø±'}
            branchId={activeBranchId || 'global'}
            presentCount={presentCount}
            onlineDevicesCount={onlineLabDevices.length}
            students={currentGroupTrainees.map((t) => ({
              id: t.id,
              code: t.code,
              fullName: t.fullName || t.name || 'Ø·Ø§Ù„Ø¨',
              totalPoints: Number(t.totalPoints !== undefined ? t.totalPoints : (t.points || 0)),
              isPresent: attendanceMap[t.id] === 'present' || attendanceMap[t.id] === 'late',
              isOnlineInLab: Boolean(getOnlineDeviceForTrainee(t)),
              raw: t
            }))}
            hideFloatingDock={isCeremonyModalOpen}
            wheelResetSignal={labResetSignal}
            broadcastStopSignal={broadcastStopSignal}
            onAwardPointsToStudent={(student, pts, reason) => handleAwardPoints(student, pts, reason)}
            onOpenFullWheel={() => setIsFortuneWheelOpen(true)}
            onGenerateQuestionsFromFile={(file) => handleOpenNagahHoot(file)}
            onShowToast={showToast}
          />
        </div>
        );
      })()}

      {/* 5. TAB 3: LECTURE RECAP & HOMEWORK HUB (Ù…Ù„Ø®Øµ Ø§Ù„Ù…Ø­Ø§Ø¶Ø±Ø© ÙˆØ§Ù„ÙˆØ§Ø¬Ø¨Ø§Øª) */}
      {activeTab === 'recap' && (
        <div className="animate-fadeIn">
          <LectureRecapManager
            mode="trainer_admin"
            currentGradeLevel={
              effectiveGroup
                ? `${effectiveGroup.name} ${activeCourseForLab?.name || activeCourseForLab?.title || ''}`.trim()
                : undefined
            }
            effectiveGroupId={effectiveGroup?.id}
            effectiveGroupName={effectiveGroup?.name}
            effectiveCourseId={activeCourseForLab?.id || effectiveGroup?.courseId}
            effectiveCourseName={activeCourseForLab?.name || activeCourseForLab?.title}
            scopedGroups={isTrainerScoped ? groups : undefined}
            scopedCourses={isTrainerScoped ? courses : undefined}
            defaultTrainerId={trainerScope?.trainer.id}
            defaultTrainerName={trainerScope?.trainer.name}
          />
        </div>
      )}

      {/* 6. TAB 4: ACADEMIC CALENDAR & UPCOMING EXAMS (Ø§Ù„ØªÙ‚ÙˆÙŠÙ… Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ ÙˆÙ…ÙˆØ§Ø¹ÙŠØ¯ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª) */}
      {activeTab === 'calendar' && (
        <div className="animate-fadeIn">
          <AcademicCalendarAndExamsWidget
            courses={courses}
            groups={groups}
            initialGroupId={effectiveGroup?.id}
            trainerId={trainerScope?.trainer.id}
            onOpenCurriculumPlan={() => setShowCurriculumPlanModal(true)}
          />
        </div>
      )}

      {/* 4C. FINAL REVISION MODE (STRICT PER-GRADE: UNIFIED PLAN BAR + SLIDES + FORTUNE WHEEL & PEER RESCUE) */}
      {activeTab === 'final_revision' && (() => {
        const autoPack = detectRevisionPackForContext(
          `${activeCourseForLab?.name || ''} ${activeCourseForLab?.title || ''} ${effectiveGroup?.name || ''} ${(effectiveGroup as any)?.gradeLevel || ''}`
        );
        const groupCodes = new Set(
          currentGroupTrainees.map((t) => String(t.code || t.id).trim().toUpperCase())
        );
        const extraOnlineStudents = (devices || [])
          .filter((d: any) => d?.isOnline && (d.currentTraineeCode || d.currentTraineeName))
          .reduce((acc: any[], d: any) => {
            const code = String(d.currentTraineeCode || d.currentTraineeId || d.id).trim().toUpperCase();
            if (!code || groupCodes.has(code) || acc.some((x) => x.code === code)) return acc;
            const matchedTrainee = (trainees || []).find(
              (tr: any) =>
                String(tr.id) === String(d.currentTraineeId) ||
                String(tr.code || '').trim().toUpperCase() === code
            );
            acc.push({
              id: String(matchedTrainee?.id || d.currentTraineeId || `guest-${code}`),
              code,
              fullName: String(matchedTrainee?.fullName || matchedTrainee?.name || d.currentTraineeName || code),
              totalPoints: Number(matchedTrainee?.totalPoints ?? matchedTrainee?.points ?? 0),
              isPresent: true,
              isOnlineInLab: true,
              raw: matchedTrainee || { id: `guest-${code}`, code, fullName: d.currentTraineeName || code }
            });
            return acc;
          }, []);

        return (
          <div className="animate-fadeIn">
            <FinalRevisionStudio
              pack={autoPack}
              students={currentGroupTrainees.map((t) => ({
                id: t.id,
                code: t.code || t.id,
                fullName: t.fullName || t.name || 'Ø·Ø§Ù„Ø¨',
                totalPoints: Number(t.totalPoints !== undefined ? t.totalPoints : (t.points || 0)),
                isPresent: attendanceMap[t.id] === 'present' || attendanceMap[t.id] === 'late',
                isOnlineInLab: Boolean(getOnlineDeviceForTrainee(t)),
                raw: t
              }))}
              extraOnlineStudents={extraOnlineStudents}
              onAddGuestStudent={(guest) => {
                const cleanCode = String(guest.code || '').trim().toUpperCase();
                const guestEntry = {
                  ...(guest.raw || {}),
                  id: guest.id || `guest-${cleanCode || Date.now()}`,
                  code: cleanCode || guest.id,
                  fullName: guest.fullName,
                  branchId: activeBranchId,
                  totalPoints: Number(guest.totalPoints || 0),
                  status: 'active',
                  __guestGroupName: 'Ø·Ø§Ù„Ø¨ Ø­Ø§Ø¶Ø± Ù…Ù† Ù…Ø¬Ù…ÙˆØ¹Ø© Ø£Ø®Ø±Ù‰'
                } as unknown as Trainee & { __guestGroupName?: string };
                setGuestLabTrainees((prev) => {
                  const exists = prev.some(
                    (g) =>
                      String(g.id) === String(guestEntry.id) ||
                      (cleanCode && String(g.code || (g as any).studentCode || '').trim().toUpperCase() === cleanCode)
                  );
                  return exists ? prev : [guestEntry, ...prev];
                });
                setAttendanceMap((prev) => (prev[guestEntry.id] ? prev : { ...prev, [guestEntry.id]: 'present' }));
              }}
              groupId={effectiveGroup?.id || ''}
              groupName={effectiveGroup?.name || ''}
              courseId={activeCourseForLab?.id || effectiveGroup?.courseId || ''}
              courseName={activeCourseForLab?.name || activeCourseForLab?.title || ''}
              trainerName={scopedTrainer?.name || user?.fullName || 'Ø§Ù„Ù…Ø­Ø§Ø¶Ø±'}
              branchId={activeBranchId || 'global'}
              onShowToast={showToast}
              onAwardPointsToStudent={(student, pts, reason) => handleAwardPoints(student, pts, reason)}
              onRevisionPlanChange={setFinalRevisionPlanOverride}
              onExamBroadcasted={(examId, modelTitle) => {
                setPinnedExamIds((prev) => (prev.includes(examId) ? prev : [examId, ...prev]));
                setActiveBroadcast((prev: any) => ({
                  ...(prev || {}),
                  platform: 'NagahExam',
                  examId,
                  title: modelTitle,
                  groupId: effectiveGroup?.id || undefined,
                  mode: 'live'
                }));
                setActiveTab('exams');
              }}
            />
          </div>
        );
      })()}

      {/* 7. TAB 5: EXAMS, PDF-TO-LAB & INCREMENTAL PAPER GRADING HUB */}
      {activeTab === 'exams' && (
        <div className="space-y-4 animate-fadeIn">
          {/* Official 10 Revision Models Quick Launcher (single compact row, strictly matched per grade) */}
          {(() => {
            const matchedPack = activeGradeRevisionPack;
            if (!matchedPack) return null;
            const handlePublishPackModelsForGroup = async () => {
              const targetCourseId = activeCourseForLab?.id || effectiveGroup?.courseId || courses[0]?.id;
              if (!targetCourseId) {
                showToast(`Ø§Ø®ØªØ± Ù…Ø¬Ù…ÙˆØ¹Ø© ${matchedPack.gradeLabel} Ø£ÙˆÙ„Ø§Ù‹`, 'warning');
                return;
              }
              setSeedingGrade6Models(true);
              try {
                let added = 0;
                const createdExams: Exam[] = [];
                for (const model of matchedPack.models) {
                  const detId = getDeterministicRevisionModelId(matchedPack.gradeKey, model.modelNumber);
                  const payload = buildInteractiveExamPayloadForModel(model, {
                    courseId: targetCourseId,
                    groupId: effectiveGroup?.id,
                    branchId: activeBranchId && activeBranchId !== 'all' ? activeBranchId : 'branch-1',
                    trainerId: scopedTrainer?.id
                  });
                  const res = await fetch('/api/exams/create-full', {
                    method: 'POST',
                    headers: getStaffAuthHeaders(true),
                    body: JSON.stringify({
                      ...payload,
                      exam: { ...payload.exam, id: detId }
                    })
                  }).then((r) => r.json()).catch(() => null);
                  if (res?.success && res.exam) {
                    createdExams.push(res.exam);
                    saveLocalExamQuestions(
                      res.exam.id,
                      payload.questions.map((q, qi) => ({
                        id: `${res.exam.id}-q-${qi + 1}`,
                        examId: res.exam.id,
                        ...q
                      } as ExamQuestion))
                    );
                    if (!res.reused) added += 1;
                  }
                }
                if (createdExams.length > 0) {
                  saveExamsToLocalVault(createdExams);
                  setExamsList((prev) => {
                    const merged = mergeServerAndLocalExams([...createdExams, ...prev], {
                      pack: matchedPack,
                      courseId: targetCourseId,
                      courseName: activeCourseForLab?.name || activeCourseForLab?.title || matchedPack.gradeLabel,
                      groupId: effectiveGroup?.id,
                      groupName: effectiveGroup?.name,
                      branchId: activeBranchId && activeBranchId !== 'all' ? activeBranchId : 'branch-1',
                      trainerId: scopedTrainer?.id,
                      includeCachedVault: true
                    });
                    return merged;
                  });
                  if (!selectedExamId) setSelectedExamId(createdExams[0].id);
                }
                showToast(
                  added > 0
                    ? `ØªÙ… Ø­ÙØ¸ ÙˆÙ…Ø²Ø§Ù…Ù†Ø© ${added} Ù†Ù…ÙˆØ°Ø¬ Ù…Ù† Ù†Ù…Ø§Ø°Ø¬ Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø© (${matchedPack.gradeLabel}) Ù…Ø­Ù„ÙŠØ§Ù‹ ÙˆØ¹Ù„Ù‰ Ø§Ù„Ù…Ø¹Ù…Ù„!`
                    : `Ø¬Ù…ÙŠØ¹ Ø§Ù„Ù†Ù…Ø§Ø°Ø¬ Ø§Ù„Ù€ ${matchedPack.models.length} (${matchedPack.gradeLabel}) Ù…Ø±ØªØ¨Ø·Ø© ÙˆØ¬Ø§Ù‡Ø²Ø© Ù„Ù„Ø¨Ø« Ø§Ù„ÙÙˆØ±ÙŠ`,
                  'success'
                );
              } finally {
                setSeedingGrade6Models(false);
              }
            };
            const readyCount = matchedPack.models.filter((m) =>
              examsList.some(
                (e) =>
                  String(e.id) === getDeterministicRevisionModelId(matchedPack.gradeKey, m.modelNumber) ||
                  String(e.title || '').trim().toLowerCase() === m.title.toLowerCase()
              )
            ).length;
            return (
              <div className="px-3 py-1.5 rounded-xl bg-gradient-to-l from-indigo-50 via-white to-amber-50 dark:from-indigo-950/50 dark:via-slate-900 dark:to-amber-950/30 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
                <div className="flex items-center gap-1.5 text-[11px] font-black text-indigo-950 dark:text-indigo-200 whitespace-nowrap shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>
                    Ù†Ù…Ø§Ø°Ø¬ {matchedPack.gradeLabel} Ø§Ù„Ø±Ø³Ù…ÙŠØ© (Model 1..{matchedPack.models.length}): <span className="text-emerald-700 dark:text-emerald-300">{readyCount}/{matchedPack.models.length} Ø¬Ø§Ù‡Ø²</span>
                  </span>
                </div>
                <button
                  type="button"
                  disabled={seedingGrade6Models}
                  onClick={handlePublishPackModelsForGroup}
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-[11px] font-black cursor-pointer shadow-xs whitespace-nowrap shrink-0"
                >
                  {seedingGrade6Models
                    ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø­ÙØ¸...'
                    : readyCount < matchedPack.models.length
                    ? `Ø±Ø¨Ø· Ø§Ù„Ù€ ${matchedPack.models.length} Ù†Ù…Ø§Ø°Ø¬ Ø§Ù„Ø¢Ù†`
                    : `Ù…Ø²Ø§Ù…Ù†Ø© Ø§Ù„Ù€ ${matchedPack.models.length} Ù†Ù…Ø§Ø°Ø¬`}
                </button>
              </div>
            );
          })()}

          {/* Compact Single-Row Action Strip (ALL primary tools + ØªØ­Ø¯ÙŠØ« side-by-side on ONE line) */}
          <div className="bg-gradient-to-b from-white via-rose-50/20 to-indigo-50/35 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/35 border border-rose-200/70 dark:border-slate-700/80 border-b-[3px] border-b-rose-200/90 dark:border-b-rose-900/70 rounded-2xl px-2.5 sm:px-3 py-2 shadow-xs flex items-center gap-1.5 sm:gap-2 flex-nowrap overflow-x-auto no-scrollbar w-full max-w-full min-w-0">
            <div className="flex items-center gap-1.5 shrink-0 pl-1 border-l border-slate-200/80 dark:border-slate-700/80">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-b from-rose-50 to-rose-100 dark:from-rose-950/70 dark:to-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-700/60 flex items-center justify-center shrink-0">
                <FileCheck2 className="w-4 h-4" />
              </div>
              <div className="leading-tight">
                <h2 className="text-xs font-black text-slate-900 dark:text-white whitespace-nowrap">
                  Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ø§Ù„Ù…Ø¹Ù…Ù„
                </h2>
                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 max-w-[115px] truncate">
                  {effectiveGroup ? effectiveGroup.name : 'ÙƒÙ„ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø§Øª'}
                </p>
              </div>
            </div>

            {/* Quick Exam Switcher Dropdown */}
            {examsList.length > 0 && (
              <select
                value={selectedExamId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  if (nextId) {
                    setSelectedExamId(nextId);
                    setIsSavedExamsDrawerOpen(false);
                  }
                }}
                className="w-[175px] sm:w-[225px] shrink-0 bg-gradient-to-b from-white to-indigo-50/70 dark:from-slate-800 dark:to-slate-900 border border-indigo-200 dark:border-indigo-700/70 border-b-2 border-b-indigo-300 dark:border-b-indigo-600 text-slate-900 dark:text-white rounded-xl px-2 py-1.5 text-[11px] font-black focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer truncate shadow-xs"
                aria-label="Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±"
                title="Ø§Ù„ØªØ¨Ø¯ÙŠÙ„ Ø§Ù„Ø³Ø±ÙŠØ¹ Ø¨ÙŠÙ† Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø£Ùˆ Ø§Ù„ØµÙ"
              >
                {prioritizedExams.length === 0 ? (
                  <option value="">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ù…Ø·Ø§Ø¨Ù‚Ø©</option>
                ) : (
                  <>
                    {(() => {
                      const modelRegex = /-\s*model\s*\d+/i;
                      const matchedOrLive = prioritizedExams.filter(
                        (ex) => activeBroadcast?.examId === ex.id || (getExamMatchScore(ex) >= 2 && !modelRegex.test(ex.title || ''))
                      );
                      const revisionModels = prioritizedExams.filter(
                        (ex) => activeBroadcast?.examId !== ex.id && modelRegex.test(ex.title || '')
                      );
                      const others = prioritizedExams.filter(
                        (ex) => !matchedOrLive.includes(ex) && !revisionModels.includes(ex)
                      );
                      const renderOpt = (ex: Exam) => {
                        const matchScore = getExamMatchScore(ex);
                        const isLive = activeBroadcast?.examId === ex.id;
                        const prefix = isLive ? 'ðŸ”´ ' : matchScore === 3 ? 'â˜… ' : matchScore === 2 ? 'â—† ' : '';
                        return (
                          <option key={ex.id} value={ex.id}>
                            {prefix}{ex.title} ({ex.totalMarks} Ø¯)
                          </option>
                        );
                      };
                      return (
                        <>
                          {matchedOrLive.length > 0 && (
                            <optgroup label="Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø§Ù„Ø­Ø§Ù„ÙŠØ©">
                              {matchedOrLive.map(renderOpt)}
                            </optgroup>
                          )}
                          {revisionModels.length > 0 && (
                            <optgroup label="Ù†Ù…Ø§Ø°Ø¬ Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø© Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠØ© (1â€“10)">
                              {revisionModels.map(renderOpt)}
                            </optgroup>
                          )}
                          {others.length > 0 && (
                            <optgroup label="Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ø£Ø®Ø±Ù‰">
                              {others.map(renderOpt)}
                            </optgroup>
                          )}
                        </>
                      );
                    })()}
                  </>
                )}
              </select>
            )}

            {examsList.length > 0 && (
              <button
                type="button"
                onClick={() => setExamListScopeFilter((prev) => (prev === 'matching' ? 'all' : 'matching'))}
                className={`px-2 py-1.5 rounded-xl text-[11px] font-black border border-b-2 cursor-pointer whitespace-nowrap shrink-0 transition-all shadow-xs ${
                  examListScopeFilter === 'matching'
                    ? 'bg-emerald-50 dark:bg-emerald-950/65 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-700/60 border-b-emerald-300'
                    : 'bg-indigo-50 dark:bg-indigo-950/65 text-indigo-800 dark:text-indigo-200 border-indigo-200 dark:border-indigo-700/60 border-b-indigo-300'
                }`}
                title="Ø§Ù„ØªØ¨Ø¯ÙŠÙ„ Ø¨ÙŠÙ† Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© ÙˆØ§Ù„ØµÙ Ø£Ùˆ ÙƒÙ„ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª"
              >
                {examListScopeFilter === 'matching' ? `Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© (${matchingExamsCount})` : `Ø§Ù„ÙƒÙ„ (${examsList.length})`}
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsSavedExamsDrawerOpen((v) => !v)}
              className={`px-2.5 py-1.5 font-black text-[11px] rounded-xl border border-b-2 flex items-center gap-1 cursor-pointer transition-all whitespace-nowrap shrink-0 shadow-xs ${
                isSavedExamsDrawerOpen || !selectedExamObj
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 border-b-slate-300'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{activeBroadcast?.examId && !isSavedExamsDrawerOpen ? 'ØªØ¨Ø¯ÙŠÙ„' : `Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© (${prioritizedExams.length})`}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const defaultCourseId = effectiveGroup?.courseId || courses[0]?.id || '';
                const defaultGroupId = effectiveGroup?.id || '';
                const cObj = courses.find((c) => c.id === defaultCourseId);
                const hint = `${effectiveGroup?.name || ''} ${cObj?.name || ''}`;
                const isEnCourse = /Ù„ØºØ§Øª|language|english|baccalaur|Ø¨ÙƒÙ„ÙˆØ±ÙŠØ§|Ø¨ÙƒØ§Ù„ÙˆØ±ÙŠØ§/i.test(hint);
                setQuickCreateTitle('');
                setQuickCreateCourseId(defaultCourseId);
                setQuickCreateGroupId(defaultGroupId);
                setQuickCreateDuration(20);
                setQuickCreatePassingMarks(50);
                setQuickCreateLanguage(isEnCourse ? 'en' : 'ar');
                setIsQuickCreateExamOpen(true);
              }}
              className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white border border-rose-700 border-b-2 border-b-rose-800 font-black text-[11px] rounded-xl flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 shadow-xs transition-all"
              title="Ø¥Ø¶Ø§ÙØ© Ø§Ø®ØªØ¨Ø§Ø± Ø¬Ø¯ÙŠØ¯ ÙÙŠ ØªØ¨ÙˆÙŠØ¨ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ù…Ø¹ Ø¥Ù…ÙƒØ§Ù†ÙŠØ© Ø¥Ø¶Ø§ÙØ© Ø§Ù„Ø£Ø³Ø¦Ù„Ø© ÙŠØ¯ÙˆÙŠØ§Ù‹ Ø£Ùˆ Ù…Ù† Ø§Ù„Ù…Ù†Ù‡Ø¬"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ø¬Ø¯ÙŠØ¯</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setManualGradeTargetExamId(undefined);
                setIsManualGradeModalOpen(true);
              }}
              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-700 border-b-2 border-b-emerald-800 font-black text-[11px] rounded-xl flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 shadow-xs transition-all"
              title="Ø±ØµØ¯ Ø§Ø®ØªØ¨Ø§Ø± ÙˆØ±Ù‚ÙŠ Ø¬Ø¯ÙŠØ¯"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ÙˆØ±Ù‚ÙŠ</span>
            </button>

            <button
              type="button"
              onClick={() => setIsQuestionBankExamModalOpen(true)}
              className="px-2.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white border border-purple-700 border-b-2 border-b-purple-800 font-black text-[11px] rounded-xl flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 shadow-xs transition-all"
              title="Ø¨Ù†Ø§Ø¡ Ø§Ø®ØªØ¨Ø§Ø± Ù…Ø¨Ø§Ø´Ø± Ù…Ù† Ø¨Ù†Ùƒ Ø§Ù„Ø£Ø³Ø¦Ù„Ø© Ø£Ùˆ Ø¨Ù†Ùƒ Ø§Ù„Ù…Ù†Ø§Ù‡Ø¬"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Ø¨Ù†Ùƒ Ø§Ù„Ø£Ø³Ø¦Ù„Ø©</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAIExamUploadModalOpen(true)}
              className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-700 border-b-2 border-b-indigo-800 font-black text-[11px] rounded-xl flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 shadow-xs transition-all"
              title="Ø±ÙØ¹ ÙƒØªØ§Ø¨ PDF Ø£Ùˆ Ø§Ø®ØªÙŠØ§Ø± ØµÙØ­Ø§Øª Ù…Ø­Ø¯Ø¯Ø© ÙˆØªÙˆÙ„ÙŠØ¯ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± ÙÙˆØ±Ø§Ù‹"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>PDF</span>
            </button>

            <button
              type="button"
              onClick={() => {
                loadExamsList();
                refreshLiveExamMonitor(selectedExamId || undefined, true);
              }}
              disabled={isRefreshingLiveMonitor || isLoadingExams}
              className="px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/65 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-700/60 border-b-2 border-b-sky-300 font-black text-[11px] rounded-xl flex items-center gap-1 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0 shadow-xs transition-all mr-auto"
              title="ØªØ­Ø¯ÙŠØ« ÙÙˆØ±ÙŠ Ø¹Ù„Ù‰ Ø§Ù„Ø´Ø¨ÙƒØ© Ø§Ù„Ù…Ø­Ù„ÙŠØ©"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingLiveMonitor || isLoadingExams ? 'animate-spin' : ''}`} />
              <span>ØªØ­Ø¯ÙŠØ«</span>
              {liveMonitorLastSync && (
                <span className="text-[10px] font-mono opacity-80 hidden xl:inline">{liveMonitorLastSync}</span>
              )}
            </button>
          </div>

          {/* Full-Width Monitoring Cockpit (Saved Exams panel collapses when an exam is open so monitoring fills 100% width!) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Saved Exams Panel â€” only shown when no exam is selected OR user explicitly toggles it open */}
            <div className={`${!selectedExamObj || isSavedExamsDrawerOpen ? 'block' : 'hidden'} ${selectedExamObj ? 'lg:col-span-4' : 'lg:col-span-12'} bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3`}>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-rose-500" />
                  <span>Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ø§Ù„Ù…Ø­ÙÙˆØ¸Ø© ({prioritizedExams.length})</span>
                </h3>
                {selectedExamObj && (
                  <button
                    type="button"
                    onClick={() => setIsSavedExamsDrawerOpen(false)}
                    className="text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Ø¥Ø®ÙØ§Ø¡</span>
                  </button>
                )}
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={examSearchQuery}
                  onChange={(e) => setExamSearchQuery(e.target.value)}
                  placeholder="Ø§Ø¨Ø­Ø« Ø¨Ø§Ø³Ù… Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø£Ùˆ Ø§Ù„ØµÙ Ø£Ùˆ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø©..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl pr-9 pl-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setExamListScopeFilter('matching')}
                  className={`flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-black transition-all cursor-pointer ${
                    examListScopeFilter === 'matching'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© ({matchingExamsCount})
                </button>
                <button
                  type="button"
                  onClick={() => setExamListScopeFilter('all')}
                  className={`flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-black transition-all cursor-pointer ${
                    examListScopeFilter === 'all'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  Ø§Ù„ÙƒÙ„ ({examsList.length})
                </button>
              </div>

              <div className="space-y-2 max-h-[540px] overflow-y-auto pr-0.5">
                {isLoadingExams && prioritizedExams.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500 font-bold">Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª...</div>
                ) : prioritizedExams.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500 font-bold bg-slate-50 dark:bg-slate-950 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                    <p>
                      {examListScopeFilter === 'matching' && effectiveGroup
                        ? `Ù„Ø§ ØªÙˆØ¬Ø¯ Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ù…Ø±ØªØ¨Ø·Ø© Ø¨Ù…Ø¬Ù…ÙˆØ¹Ø© "${effectiveGroup.name}" Ø­ØªÙ‰ Ø§Ù„Ø¢Ù†.`
                        : 'Ù„Ø§ ØªÙˆØ¬Ø¯ Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ù…Ø³Ø¬Ù„Ø© Ø­ØªÙ‰ Ø§Ù„Ø¢Ù†. Ø£Ø¶Ù Ø§Ø®ØªØ¨Ø§Ø±Ø§Ù‹ ÙˆØ±Ù‚ÙŠØ§Ù‹ Ø¬Ø¯ÙŠØ¯Ø§Ù‹ Ø£Ùˆ Ø§Ø±ÙØ¹ Ù…Ù„Ù PDF Ù„Ù„Ø¨Ø¯Ø¡!'}
                    </p>
                    {examListScopeFilter === 'matching' && examsList.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setExamListScopeFilter('all')}
                        className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-black cursor-pointer"
                      >
                        Ø¹Ø±Ø¶ ÙƒÙ„ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª ({examsList.length})
                      </button>
                    )}
                  </div>
                ) : (
                  prioritizedExams.map((ex) => {
                    const isSelected = selectedExamId === ex.id;
                    const matchScore = getExamMatchScore(ex);
                    const isGroupMatch = matchScore === 3;
                    const isGradeMatch = matchScore === 2;
                    const isBroadcastLive = activeBroadcast?.examId === ex.id;
                    const gObj = groups.find((g) => g.id === ex.groupId);
                    const cObj = courses.find((c) => c.id === ex.courseId);
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => {
                          setSelectedExamId(ex.id);
                          setIsSavedExamsDrawerOpen(false);
                        }}
                        className={`w-full text-right p-3.5 rounded-2xl border transition-all cursor-pointer space-y-1.5 ${
                          isSelected
                            ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 ring-2 ring-indigo-500/20 shadow-sm'
                            : 'bg-slate-50/70 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-black text-xs sm:text-sm text-slate-900 dark:text-white leading-snug line-clamp-2">
                            {ex.title}
                          </span>
                          <span className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-black text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                            {ex.totalMarks} Ø¯
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-bold">
                          {isGroupMatch && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300">
                              â˜… Ù„Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø§Ù„Ø­Ø§Ù„ÙŠØ©
                            </span>
                          )}
                          {isGradeMatch && (
                            <span className="px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300">
                              â˜… Ù†ÙØ³ Ø§Ù„ØµÙ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ
                            </span>
                          )}
                          {isBroadcastLive && (
                            <span className="px-2 py-0.5 rounded-md bg-rose-500 text-white animate-pulse">
                              ðŸ”´ Ù…Ø¨Ø«ÙˆØ« Ø¨Ø§Ù„Ù…Ø¹Ù…Ù„
                            </span>
                          )}
                          {gObj?.name && (
                            <span className="text-slate-600 dark:text-slate-400">{gObj.name}</span>
                          )}
                          {cObj?.name && !gObj?.name && (
                            <span className="text-slate-600 dark:text-slate-400">{cObj.name}</span>
                          )}
                          {ex.examDate && (
                            <span className="text-slate-500 tabular-nums mr-auto">{ex.examDate}</span>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Main Panel: Full-Width Selected Exam Details, Lab Broadcast & Anti-Cheat Monitoring */}
            <div className={`${selectedExamObj && !isSavedExamsDrawerOpen ? 'lg:col-span-12' : selectedExamObj ? 'lg:col-span-8' : 'hidden'} space-y-4`}>
              {!selectedExamObj ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center space-y-4 shadow-sm">
                  <div className="w-16 h-16 rounded-3xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center mx-auto text-indigo-600 dark:text-indigo-400">
                    <FileCheck2 className="w-8 h-8" />
                  </div>
                  <div className="space-y-1 max-w-md mx-auto">
                    <h3 className="text-base font-black text-slate-900 dark:text-white">
                      Ø§Ø®ØªØ± Ø§Ø®ØªØ¨Ø§Ø±Ø§Ù‹ Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø£Ùˆ Ø§Ø¨Ø¯Ø£ Ø§Ø®ØªØ¨Ø§Ø±Ø§Ù‹ Ø¬Ø¯ÙŠØ¯Ø§Ù‹
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      ÙŠÙ…ÙƒÙ†Ùƒ Ø±ØµØ¯ Ø¯Ø±Ø¬Ø§Øª Ø§Ø®ØªØ¨Ø§Ø± ÙˆØ±Ù‚ÙŠ Ø¹Ù„Ù‰ Ù…Ø±Ø§Ø­Ù„ØŒ ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ø§Ø³Ù… Ø£Ùˆ Ø§Ù„Ø¯Ø±Ø¬Ø© Ø§Ù„Ø¹Ø¸Ù…Ù‰ØŒ Ø·Ø¨Ø§Ø¹Ø© ÙƒØ´Ù Ø§Ù„Ø¯Ø±Ø¬Ø§Øª ÙˆØ§Ù„Ø´Ù‡Ø§Ø¯Ø§ØªØŒ Ø£Ùˆ Ø±ÙØ¹ PDF Ù„Ø¨Ø«Ù‡ Ø¹Ù„Ù‰ Ø´Ø§Ø´Ø§Øª Ø§Ù„Ù…Ø¹Ù…Ù„ Ø¨ØªØ±ØªÙŠØ¨ Ø¹Ø´ÙˆØ§Ø¦ÙŠ.
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-3 flex-wrap pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setManualGradeTargetExamId(undefined);
                        setIsManualGradeModalOpen(true);
                      }}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-2xl cursor-pointer shadow-md"
                    >
                      + Ø±ØµØ¯ Ø§Ø®ØªØ¨Ø§Ø± ÙˆØ±Ù‚ÙŠ Ø¬Ø¯ÙŠØ¯
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsQuestionBankExamModalOpen(true)}
                      className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-black text-xs rounded-2xl cursor-pointer shadow-md"
                    >
                      ðŸ“š Ø§Ø®ØªÙŠØ§Ø± Ù…Ù† Ø¨Ù†Ùƒ Ø§Ù„Ø£Ø³Ø¦Ù„Ø© ÙˆØ§Ù„Ù…Ù†Ø§Ù‡Ø¬
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAIExamUploadModalOpen(true)}
                      className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs rounded-2xl cursor-pointer shadow-md"
                    >
                      ðŸ“„ Ø§Ø®ØªÙŠØ§Ø± Ù…Ù† ÙƒØªØ§Ø¨ Ù…Ø±ÙÙˆØ¹ / Ø±ÙØ¹ PDF
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Compact Single-Row Exam Header & Controls Card */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-3.5 shadow-sm space-y-2.5">
                    {/* Row 1: Title, Badges, Marks + Questions/Edit/Delete on ONE compact row */}
                    <div className="flex items-center justify-between gap-2 flex-nowrap overflow-x-auto no-scrollbar">
                      <div className="flex items-center gap-2 min-w-0 shrink">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10.5px] font-black whitespace-nowrap shrink-0">
                          {selectedExamObj.questionsCount && selectedExamObj.questionsCount > 0 ? 'ØªÙØ§Ø¹Ù„ÙŠ' : 'ÙˆØ±Ù‚ÙŠ'}
                        </span>
                        {(selectedExamObj as any).language === 'en' && (
                          <span className="px-2 py-0.5 rounded-lg bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10.5px] font-black whitespace-nowrap shrink-0">
                            Ù„ØºØ§Øª
                          </span>
                        )}
                        <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                          {selectedExamObj.title}
                        </h3>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-bold tabular-nums whitespace-nowrap shrink-0 hidden md:inline">
                          &bull; {selectedExamObj.totalMarks} Ø¯ (Ù†Ø¬Ø§Ø­ {selectedExamObj.passingMarks || Math.ceil((selectedExamObj.totalMarks || 100) * 0.5)}) &bull; {selectedExamObj.examDate || 'â€”'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setExamMainViewTab('questions');
                            document.getElementById('nagah-exam-questions-cockpit')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }}
                          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1 cursor-pointer transition-all shadow-xs whitespace-nowrap ${
                            examMainViewTab === 'questions'
                              ? 'bg-amber-500 text-slate-950 border border-amber-600'
                              : 'bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-700'
                          }`}
                          title="ÙØªØ­ Ø£Ø³Ø¦Ù„Ø© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ù„Ù…ØªØ§Ø¨Ø¹ØªÙ‡Ø§ Ù…Ø¹ Ø§Ù„Ø·Ù„Ø§Ø¨ ÙˆØ´Ø±Ø­Ù‡Ø§ ÙˆØªØ±Ø¬Ù…ØªÙ‡Ø§"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          <span>Ù…ØªØ§Ø¨Ø¹Ø© Ø§Ù„Ø£Ø³Ø¦Ù„Ø© ({selectedExamQuestions.length || selectedExamObj.questionsCount || 0})</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditExamTitle(selectedExamObj.title || '');
                            setEditExamDate(selectedExamObj.examDate || new Date().toISOString().split('T')[0]);
                            setEditExamTotalMarks(Number(selectedExamObj.totalMarks) || 100);
                            setEditExamPassingMarks(Number(selectedExamObj.passingMarks) || 50);
                            setIsEditingExamMeta((prev) => !prev);
                          }}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>ØªØ¹Ø¯ÙŠÙ„</span>
                        </button>

                        {confirmDeleteExamId === selectedExamObj.id ? (
                          <div className="flex items-center gap-1 bg-rose-50 dark:bg-rose-500/15 border border-rose-300 dark:border-rose-500/30 px-2 py-1 rounded-xl">
                            <button
                              type="button"
                              onClick={() => handleDeleteExamConfirmed(selectedExamObj.id)}
                              className="px-2 py-0.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-[10.5px] font-black cursor-pointer whitespace-nowrap"
                            >
                              ØªØ£ÙƒÙŠØ¯
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteExamId(null)}
                              className="px-2 py-0.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-[10.5px] font-bold cursor-pointer whitespace-nowrap"
                            >
                              Ø¥Ù„ØºØ§Ø¡
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteExamId(selectedExamObj.id)}
                            className="p-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 rounded-xl border border-rose-200 dark:border-rose-500/30 cursor-pointer"
                            title="Ø­Ø°Ù Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Inline Metadata Editor */}
                    {isEditingExamMeta && (
                      <form onSubmit={handleSaveInlineExamMeta} className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl">
                        <div className="sm:col-span-5">
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Ø§Ø³Ù… Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±</label>
                          <input
                            type="text"
                            required
                            value={editExamTitle}
                            onChange={(e) => setEditExamTitle(e.target.value)}
                            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-black text-slate-900 dark:text-white"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Ø§Ù„ØªØ§Ø±ÙŠØ®</label>
                          <input
                            type="date"
                            value={editExamDate}
                            onChange={(e) => setEditExamDate(e.target.value)}
                            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠØ©</label>
                          <input
                            type="number"
                            min={1}
                            value={editExamTotalMarks}
                            onChange={(e) => setEditExamTotalMarks(Number(e.target.value))}
                            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-black text-center text-slate-900 dark:text-white tabular-nums"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Ø§Ù„Ù†Ø¬Ø§Ø­</label>
                          <input
                            type="number"
                            min={1}
                            value={editExamPassingMarks}
                            onChange={(e) => setEditExamPassingMarks(Number(e.target.value))}
                            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-black text-center text-slate-900 dark:text-white tabular-nums"
                          />
                        </div>
                        <div className="sm:col-span-12 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setIsEditingExamMeta(false)}
                            className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                          >
                            Ø¥Ù„ØºØ§Ø¡
                          </button>
                          <button
                            type="submit"
                            disabled={isSavingExamMeta}
                            className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black cursor-pointer disabled:opacity-50"
                          >
                            {isSavingExamMeta ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø­ÙØ¸...' : 'Ø­ÙØ¸ Ø§Ù„ØªØ¹Ø¯ÙŠÙ„Ø§Øª âœ…'}
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Row 2: Broadcast + Guest + Report + More + Inline LAN Time Controls on ONE crisp row */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex-nowrap overflow-x-auto no-scrollbar relative">
                      <div className="flex items-center gap-1.5 shrink-0">
                        {activeBroadcast?.examId === selectedExamObj.id ? (
                          <>
                            <button
                              type="button"
                              onClick={handleClearExternalBroadcast}
                              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-black text-[11px] rounded-xl flex items-center gap-1 shadow-xs cursor-pointer whitespace-nowrap"
                            >
                              <Radio className="w-3.5 h-3.5 animate-pulse" />
                              <span>Ø¥ÙŠÙ‚Ø§Ù Ø§Ù„Ø¨Ø«</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleBroadcastExamToLab(selectedExamObj, { makeupPendingOnly: true })}
                              className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] rounded-xl flex items-center gap-1 cursor-pointer whitespace-nowrap"
                              title="Ø¨Ø« Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ù„Ù„Ø·Ù„Ø§Ø¨ Ø§Ù„ØºØ§Ø¦Ø¨ÙŠÙ† Ø£Ùˆ Ø§Ù„Ø°ÙŠÙ† Ù„Ù… ÙŠØ³Ù„Ù…ÙˆØ§ Ø¨Ø¹Ø¯ ÙÙ‚Ø·"
                            >
                              <Radio className="w-3 h-3" />
                              <span>Ù„Ù„Ù…ØªØ¨Ù‚ÙŠÙ† ({Math.max(0, examRosterRows.length - examStatsAndRanks.graded)})</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleBroadcastExamToLab(selectedExamObj)}
                            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[11px] rounded-xl flex items-center gap-1 shadow-xs cursor-pointer whitespace-nowrap"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>Ø¨Ø« Ù„Ù„Ù…Ø¹Ù…Ù„</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setShowGuestAdder((v) => !v)}
                          className="px-2.5 py-1.5 bg-purple-50 hover:bg-purple-100 dark:bg-purple-500/15 text-purple-800 dark:text-purple-200 border border-purple-200 dark:border-purple-500/30 font-black text-[11px] rounded-xl flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>Ø·Ø§Ù„Ø¨ Ø¶ÙŠÙ</span>
                        </button>

                        <button
                          type="button"
                          onClick={handlePrintExecutiveA4Report}
                          className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 font-black text-[11px] rounded-xl flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          title="Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„ØªÙ‚Ø±ÙŠØ± Ø§Ù„Ø±Ø³Ù…ÙŠ Ø§Ù„Ù…Ù†Ø³Ù‚ Ø¨Ø­Ø¬Ù… A4"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>ØªÙ‚Ø±ÙŠØ± A4</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowMoreExamActions((v) => !v)}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 font-black text-[11px] rounded-xl flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <span>Ø§Ù„Ù…Ø²ÙŠØ¯</span>
                          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showMoreExamActions ? 'rotate-180' : ''}`} />
                        </button>
                      </div>

                      {/* Inline Compact LAN Timer Controls (Zero Firestore Quota!) */}
                      <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2 py-1 shrink-0">
                        <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <span className="text-[10.5px] font-black text-slate-700 dark:text-slate-200 whitespace-nowrap ml-0.5">Ø§Ù„ÙˆÙ‚Øª:</span>
                        {[-5, -2, -1].map((d) => (
                          <button
                            key={d}
                            type="button"
                            disabled={isAdjustingExamTime}
                            onClick={() => handleAdjustLiveExamTime(d)}
                            className="px-1.5 py-0.5 rounded-md bg-rose-100 hover:bg-rose-200 dark:bg-rose-500/20 text-rose-800 dark:text-rose-200 text-[10.5px] font-black cursor-pointer disabled:opacity-50 whitespace-nowrap"
                          >
                            {d}
                          </button>
                        ))}
                        {[1, 2, 5, 10].map((d) => (
                          <button
                            key={d}
                            type="button"
                            disabled={isAdjustingExamTime}
                            onClick={() => handleAdjustLiveExamTime(d)}
                            className="px-1.5 py-0.5 rounded-md bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 text-[10.5px] font-black cursor-pointer disabled:opacity-50 whitespace-nowrap"
                          >
                            +{d}
                          </button>
                        ))}
                        {activeBroadcast?.examId === selectedExamObj.id && Number(activeBroadcast?.timeAdjustmentMinutes) !== 0 && (
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-black whitespace-nowrap ${
                              Number(activeBroadcast.timeAdjustmentMinutes) > 0
                                ? 'bg-emerald-600 text-white'
                                : 'bg-rose-600 text-white'
                            }`}
                          >
                            {Number(activeBroadcast.timeAdjustmentMinutes) > 0 ? `+${activeBroadcast.timeAdjustmentMinutes}` : activeBroadcast.timeAdjustmentMinutes}Ø¯
                          </span>
                        )}
                      </div>
                    </div>

                    {/* "Ø§Ù„Ù…Ø²ÙŠØ¯" Dropdown (rendered outside overflow-x-auto so it never clips!) */}
                    {showMoreExamActions && (
                      <div className="relative">
                        <div className="absolute right-0 top-0 w-72 max-h-[65vh] overflow-y-auto overscroll-contain bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl z-50 p-2 space-y-1 text-sm font-bold">
                          <button
                            type="button"
                            onClick={() => {
                              setShowMoreExamActions(false);
                              handleBroadcastExamToLab(selectedExamObj);
                            }}
                            className="w-full text-right px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5 text-indigo-500" />
                            <span>Ø¥Ø¹Ø§Ø¯Ø© Ø¨Ø« Ù„Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø´Ø§Ø´Ø§Øª</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowMoreExamActions(false);
                              setPracticeModeBroadcast((v) => !v);
                            }}
                            className="w-full text-right px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                            <span>{practiceModeBroadcast ? 'Ø¥ÙŠÙ‚Ø§Ù ÙˆØ¶Ø¹ Ø§Ù„ØªØ¯Ø±ÙŠØ¨ Ø§Ù„ÙÙˆØ±ÙŠ' : 'ØªÙØ¹ÙŠÙ„ ÙˆØ¶Ø¹ Ø§Ù„ØªØ¯Ø±ÙŠØ¨ (Ø´Ø±Ø­ ÙÙˆØ±ÙŠ)'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowMoreExamActions(false);
                              setManualGradeTargetExamId(selectedExamObj.id);
                              setIsManualGradeModalOpen(true);
                            }}
                            className="w-full text-right px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                          >
                            <Award className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Ù†Ø§ÙØ°Ø© Ø§Ù„Ø±ØµØ¯ Ø§Ù„Ù…ØªÙ‚Ø¯Ù…Ø©</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowMoreExamActions(false);
                              setQuestionsEditorExam(selectedExamObj);
                            }}
                            className="w-full text-right px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                          >
                            <HelpCircle className="w-3.5 h-3.5 text-amber-500" />
                            <span>Ø¥Ø¯Ø§Ø±Ø© ÙˆØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ø£Ø³Ø¦Ù„Ø©</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowMoreExamActions(false);
                              setPreviewExamId(selectedExamObj.id);
                            }}
                            className="w-full text-right px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-sky-500" />
                            <span>Ù…Ø¹Ø§ÙŠÙ†Ø© ÙƒØ·Ø§Ù„Ø¨</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowMoreExamActions(false);
                              handlePrintSelectedExamSheet();
                            }}
                            className="w-full text-right px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                            <span>Ù…Ø¹Ø§ÙŠÙ†Ø© ÙƒØ´Ù Ø§Ù„Ø¯Ø±Ø¬Ø§Øª</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Live Presence Status Strip when actively broadcasting */}
                    <div className="space-y-1.5">

                      {activeBroadcast?.examId === selectedExamObj.id && (() => {
                        const ackedCount = onlineLabDevices.filter((dev: any) =>
                          String(dev.ackedActivityId || '') === String(activeBroadcast.id || '') &&
                          Number(dev.ackedActivityVersion || 0) >= Number(activeBroadcast.version || 0)
                        ).length;
                        return (
                          <div className="flex flex-wrap items-center justify-between gap-2 bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/50 rounded-xl px-3 py-1.5 text-[11px] font-bold text-sky-900 dark:text-sky-200">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-sky-500" />
                              <span>Ø­Ø§Ù„Ø© Ø§Ù„Ø¥Ø±Ø³Ø§Ù„: Ù…Ù†Ø´ÙˆØ± â† ÙˆØµÙ„ Ø¥Ù„Ù‰ {ackedCount} Ù…Ù† {onlineLabDevices.length} Ø¬Ù‡Ø§Ø² â† ÙŠØ­Ù„ Ø§Ù„Ø¢Ù† ({liveSummaryCounts.inProgress}) â† Ù…ÙƒØªÙ…Ù„ ({liveSummaryCounts.submitted})</span>
                            </span>
                            {Number(activeBroadcast.version || 0) > 0 && (
                              <span className="text-[10px] font-mono text-sky-700 dark:text-sky-300">v{activeBroadcast.version}</span>
                            )}
                          </div>
                        );
                      })()}

                      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center text-[11px] font-black">
                        <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 py-2 px-2">
                          <div className="text-emerald-700 dark:text-emerald-300">ðŸŸ¢ Ù…ØªØµÙ„ Ø¨Ø§Ù„Ù…Ø¹Ù…Ù„</div>
                          <div className="text-base font-black text-emerald-800 dark:text-emerald-200 tabular-nums">{liveSummaryCounts.online}</div>
                        </div>
                        <div className="rounded-xl border border-sky-200 dark:border-sky-500/30 bg-sky-50 dark:bg-sky-500/10 py-2 px-2">
                          <div className="text-sky-700 dark:text-sky-300">ðŸ“¡ Ù…Ø¨Ø«ÙˆØ« Ù„Ù‡</div>
                          <div className="text-base font-black text-sky-800 dark:text-sky-200 tabular-nums">{liveSummaryCounts.targeted}</div>
                        </div>
                        <div className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 py-2 px-2">
                          <div className="text-amber-700 dark:text-amber-300">âœï¸ ÙŠØ­Ù„ Ø§Ù„Ø¢Ù†</div>
                          <div className="text-base font-black text-amber-800 dark:text-amber-200 tabular-nums">{liveSummaryCounts.inProgress}</div>
                        </div>
                        <div className="rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 py-2 px-2">
                          <div className="text-indigo-700 dark:text-indigo-300">âœ… Ø³Ù„Ù‘Ù… Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±</div>
                          <div className="text-base font-black text-indigo-800 dark:text-indigo-200 tabular-nums">{liveSummaryCounts.submitted}</div>
                        </div>
                        <div className={`rounded-xl border py-2 px-2 ${
                          liveSummaryCounts.cheatWarnings > 0
                            ? 'border-rose-400 bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-200 animate-pulse'
                            : 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        }`}>
                          <div>{liveSummaryCounts.cheatWarnings > 0 ? 'âš ï¸ ØªÙ†Ø¨ÙŠÙ‡Ø§Øª ØºØ´' : 'ðŸ›¡ï¸ Ù…ÙƒØ§ÙØ­ Ø§Ù„ØºØ´'}</div>
                          <div className="text-base font-black tabular-nums">{liveSummaryCounts.cheatWarnings}</div>
                        </div>
                        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 py-2 px-2">
                          <div className="text-slate-600 dark:text-slate-300">âšª ØºÙŠØ± Ù…ØªØµÙ„</div>
                          <div className="text-base font-black text-slate-800 dark:text-slate-100 tabular-nums">{liveSummaryCounts.offline}</div>
                        </div>
                      </div>

                      {/* Live Per-Question LAN Monitoring Toggle Strip */}
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/50 rounded-2xl px-3.5 py-2.5">
                        <div className="flex items-center gap-2 text-xs font-black text-indigo-900 dark:text-indigo-200">
                          <Radio className="w-4 h-4 text-emerald-500 animate-pulse" />
                          <span>Ù…Ø±Ø§Ù‚Ø¨Ø© Ø§Ù„Ø£Ø³Ø¦Ù„Ø© Ø§Ù„Ø­ÙŠØ© Ù…Ù† Ø§Ù„Ù…Ø¹Ù…Ù„ Ù„Ù„Ù…Ù†ØµØ© (Ø´Ø¨ÙƒØ© Ù…Ø­Ù„ÙŠØ© â€” 0 ÙƒÙˆØªØ©)</span>
                          {liveMonitorLastSync && (
                            <span className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400">â€¢ Ø¢Ø®Ø± Ù†Ø¨Ø¶Ø©: {liveMonitorLastSync}</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowLiveAnswersMatrix((v) => !v)}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition-all flex items-center gap-1.5 cursor-pointer border ${
                            showLiveAnswersMatrix
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500 shadow-xs'
                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{showLiveAnswersMatrix ? 'ðŸ‘ï¸ Ø¥Ø¸Ù‡Ø§Ø± Ø§Ù„ØµØ­ ÙˆØ§Ù„ØºÙ„Ø· Ø§Ù„Ø­ÙŠØ©: Ù…ÙÙØ¹Ù‘Ù„' : 'ðŸ‘ï¸ Ø¥Ø¸Ù‡Ø§Ø± Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø§Øª Ø§Ù„ØµØ­ÙŠØ­Ø© ÙˆØ§Ù„Ø®Ø§Ø·Ø¦Ø© Ø§Ù„Ø­ÙŠØ©'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Inline Cross-Group Guest Student Adder (0-Quota Local Search across ALL groups!) */}
                    {showGuestAdder && (
                      <div className="pt-3 border-t border-purple-200 dark:border-purple-500/30 space-y-3 bg-purple-50/70 dark:bg-purple-950/30 rounded-2xl p-3.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="text-xs font-black text-purple-900 dark:text-purple-200 flex items-center gap-1.5">
                            <Users className="w-4 h-4" />
                            <span>Ø¥Ø¶Ø§ÙØ© Ø·Ø§Ù„Ø¨ Ø­Ø§Ø¶Ø± Ù…Ø¹Ùƒ Ù…Ù† Ø®Ø§Ø±Ø¬ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© (Ø¨Ø­Ø« Ù…Ø­Ù„ÙŠ ÙÙŠ ÙƒÙ„ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø§Øª â€” ØµÙØ± ÙƒÙˆØªØ©)</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowGuestAdder(false)}
                            className="p-1 rounded-lg hover:bg-purple-200/50 dark:hover:bg-purple-800/40 text-purple-700 dark:text-purple-300 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="relative flex-1">
                            <Search className="w-4 h-4 text-purple-400 absolute right-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={guestSearchQuery}
                              onChange={(e) => setGuestSearchQuery(e.target.value)}
                              placeholder="Ø§ÙƒØªØ¨ Ø§Ø³Ù… Ø§Ù„Ø·Ø§Ù„Ø¨ (Ù…Ø«Ù„: Ø±ÙˆØ§Ù†) Ø£Ùˆ ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ Ø£Ùˆ Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ..."
                              className="w-full bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-500/40 rounded-xl pr-9 pl-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                              autoFocus
                            />
                          </div>
                        </div>

                        <div className="max-h-56 overflow-y-auto space-y-1.5">
                          {isSearchingGuests ? (
                            <p className="text-[11px] font-bold text-purple-700 dark:text-purple-300 py-3 text-center">Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø¨Ø­Ø« ÙÙŠ Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ù…Ø¹Ù…Ù„ Ø§Ù„Ù…Ø­Ù„ÙŠØ©...</p>
                          ) : guestSearchResults.length === 0 ? (
                            <p className="text-[11px] font-bold text-slate-500 py-3 text-center">
                              Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ø·Ø§Ù„Ø¨ Ù…Ø·Ø§Ø¨Ù‚ Ø¨Ù‡Ø°Ø§ Ø§Ù„Ø§Ø³Ù…/Ø§Ù„ÙƒÙˆØ¯. Ø¬Ø±Ø¨ ÙƒØªØ§Ø¨Ø© Ø¬Ø²Ø¡ Ø¢Ø®Ø± Ù…Ù† Ø§Ù„Ø§Ø³Ù….
                            </p>
                          ) : (
                            guestSearchResults.map((cand) => (
                              <div
                                key={`${cand.id}-${cand.code}`}
                                className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 border border-purple-200/80 dark:border-purple-800/50 rounded-xl px-3 py-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <div className="font-black text-slate-900 dark:text-white truncate">{cand.fullName}</div>
                                  <div className="text-[10px] font-bold text-slate-500 flex items-center gap-2 flex-wrap">
                                    <span className="font-mono text-purple-600 dark:text-purple-300">{cand.code || 'Ø¨Ø¯ÙˆÙ† ÙƒÙˆØ¯'}</span>
                                    {cand.groupName && <span>â€¢ {cand.groupName}</span>}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleAddGuestStudent(cand, false)}
                                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[10px] font-black cursor-pointer"
                                  >
                                    âž• Ø¥Ø¶Ø§ÙØ©
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleAddGuestStudent(cand, true)}
                                    className="px-2.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-black cursor-pointer flex items-center gap-1 shadow-xs"
                                  >
                                    <Send className="w-3 h-3" />
                                    <span>Ø¥Ø¶Ø§ÙØ© + Ø¨Ø« ÙÙˆØ±Ø§Ù‹</span>
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Quick Manual Add for brand-new / walk-in students not yet in the database */}
                        <div className="pt-2.5 border-t border-purple-200/80 dark:border-purple-800/50 space-y-1.5">
                          <div className="text-[11px] font-black text-purple-900 dark:text-purple-200">
                            Ø£Ùˆ Ø¥Ø¶Ø§ÙØ© Ø³Ø±ÙŠØ¹Ø© Ù„Ø·Ø§Ù„Ø¨ Ø¬Ø¯ÙŠØ¯ Ù„Ø³Ù‡ Ø¯Ø§Ø®Ù„ Ø§Ù„Ù…Ø¹Ù…Ù„ (Ø­ØªÙ‰ Ù„Ùˆ Ù…Ø´ Ù…Ø³Ø¬Ù„ Ø¨Ø¹Ø¯):
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={manualGuestName}
                              onChange={(e) => setManualGuestName(e.target.value)}
                              placeholder="Ø§Ø³Ù… Ø§Ù„Ø·Ø§Ù„Ø¨ Ø§Ù„Ø¬Ø¯ÙŠØ¯..."
                              className="flex-1 min-w-[160px] bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-500/40 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                            />
                            <input
                              type="text"
                              value={manualGuestCode}
                              onChange={(e) => setManualGuestCode(e.target.value)}
                              placeholder="ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ (Ø§Ø®ØªÙŠØ§Ø±ÙŠ)"
                              className="w-36 bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-500/40 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                const nameClean = manualGuestName.trim();
                                const codeClean = manualGuestCode.trim().toUpperCase() || `GUEST-${Date.now().toString().slice(-4)}`;
                                if (!nameClean) {
                                  showToast('Ø§ÙƒØªØ¨ Ø§Ø³Ù… Ø§Ù„Ø·Ø§Ù„Ø¨ Ø£ÙˆÙ„Ø§Ù‹', 'warning');
                                  return;
                                }
                                await handleAddGuestStudent(
                                  {
                                    id: `guest-${codeClean}`,
                                    code: codeClean,
                                    fullName: nameClean,
                                    groupName: 'Ø¶ÙŠÙ Ø¬Ø¯ÙŠØ¯'
                                  },
                                  true
                                );
                                setManualGuestName('');
                                setManualGuestCode('');
                              }}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer flex items-center gap-1 shadow-xs whitespace-nowrap"
                            >
                              <Send className="w-3 h-3" />
                              <span>Ø¥Ø¶Ø§ÙØ© + Ø¨Ø« Ù„Ù‡ ÙÙˆØ±Ø§Ù‹</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Auto-detected Online Students from Outside the Current Group */}
                    {(() => {
                      const outsideGuests = examRosterRows.filter((r) => r.isGuestOutside);
                      if (outsideGuests.length === 0) return null;
                      return (
                        <div className="pt-2 border-t border-emerald-200 dark:border-emerald-500/30">
                          <div className="bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl p-3 space-y-2">
                            <div className="text-[11px] font-black text-emerald-800 dark:text-emerald-200">
                              ðŸŸ¢ Ø·Ù„Ø§Ø¨ Ù…ØªØµÙ„ÙˆÙ†/Ù…Ø¶Ø§ÙÙˆÙ† Ù…Ù† Ø®Ø§Ø±Ø¬ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø§Ù„Ø­Ø§Ù„ÙŠØ© ({outsideGuests.length}) â€” Ø§Ø¶ØºØ· Â«Ø¨Ø« Ù„Ù‡Â» Ù„Ù„Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„ÙÙˆØ±ÙŠ:
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {outsideGuests.map(({ trainee, savedResult }) => {
                                const st = getStudentLiveState(trainee, savedResult);
                                const isManualGuest = guestLabTrainees.some((g) => String(g.id) === String(trainee.id));
                                return (
                                  <div
                                    key={`guest-chip-${trainee.id}`}
                                    className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-600/40 rounded-xl px-2.5 py-1.5 text-[11px]"
                                  >
                                    <span className="font-black text-slate-900 dark:text-white">{trainee.fullName || trainee.name}</span>
                                    {trainee.code && <span className="font-mono text-[10px] text-slate-500">{trainee.code}</span>}
                                    {st.isOnline && <span className="text-[10px] font-black text-emerald-600">Ù…ØªØµÙ„</span>}
                                    <button
                                      type="button"
                                      disabled={sendingToStudentId === trainee.id}
                                      onClick={() => handleSendExamToSingleStudent(trainee)}
                                      className="px-2 py-0.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-black cursor-pointer"
                                    >
                                      ðŸ“¤ Ø¨Ø« Ù„Ù‡
                                    </button>
                                    {isManualGuest && (
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveGuestStudent(trainee.id, trainee.code)}
                                        className="text-slate-400 hover:text-rose-500 cursor-pointer"
                                        title="Ø¥Ø²Ø§Ù„Ø© Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ù…Ø¤Ù‚ØªØ©"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Stats Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 text-center shadow-xs">
                      <div className="text-[11px] font-bold text-slate-500">Ù…Ø±ØµÙˆØ¯ / Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ</div>
                      <div className="text-lg font-black text-indigo-600 dark:text-indigo-400 tabular-nums mt-0.5">
                        {examStatsAndRanks.graded} / {examStatsAndRanks.total}
                      </div>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 text-center shadow-xs">
                      <div className="text-[11px] font-bold text-slate-500">Ø§Ù„Ù†Ø§Ø¬Ø­ÙˆÙ†</div>
                      <div className="text-lg font-black text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                        {examStatsAndRanks.passed} Ø·Ø§Ù„Ø¨
                      </div>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 text-center shadow-xs">
                      <div className="text-[11px] font-bold text-slate-500">Ù…ØªÙˆØ³Ø· Ø§Ù„Ø¯Ø±Ø¬Ø§Øª</div>
                      <div className="text-lg font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                        {examStatsAndRanks.avg} / {selectedExamObj.totalMarks}
                      </div>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 text-center shadow-xs">
                      <div className="text-[11px] font-bold text-slate-500">Ø£Ø¹Ù„Ù‰ Ø¯Ø±Ø¬Ø©</div>
                      <div className="text-lg font-black text-amber-600 dark:text-amber-400 tabular-nums mt-0.5">
                        {examStatsAndRanks.highest}
                      </div>
                    </div>
                  </div>

                  {/* View Mode Switcher: Questions Cockpit vs Student Grades Roster */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 p-2 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2 flex-1 min-w-[280px]">
                      <button
                        type="button"
                        onClick={() => setExamMainViewTab('questions')}
                        className={`flex-1 py-2.5 px-3.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                          examMainViewTab === 'questions'
                            ? 'bg-indigo-600 text-white shadow-md'
                            : 'bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900'
                        }`}
                      >
                        <HelpCircle className="w-4 h-4 text-amber-400" />
                        <span>â“ Ø¨Ù†Ùƒ Ø£Ø³Ø¦Ù„Ø© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± ÙˆÙ…ØªØ§Ø¨Ø¹Ø© ÙƒÙ„ Ø³Ø¤Ø§Ù„ ({selectedExamQuestions.length})</span>
                        {activeBroadcast?.examId === selectedExamObj.id && (
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setExamMainViewTab('roster')}
                        className={`flex-1 py-2.5 px-3.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                          examMainViewTab === 'roster'
                            ? 'bg-indigo-600 text-white shadow-md'
                            : 'bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900'
                        }`}
                      >
                        <FileText className="w-4 h-4" />
                        <span>ðŸ“‹ ÙƒØ´Ù Ø¯Ø±Ø¬Ø§Øª Ø§Ù„Ø·Ù„Ø§Ø¨ ÙˆØ§Ù„Ø±ØµØ¯ ({examRosterRows.length})</span>
                      </button>
                    </div>
                  </div>

                  {/* 1. Questions Cockpit & Per-Question Live Radar */}
                  {examMainViewTab === 'questions' && (
                    <div id="nagah-exam-questions-cockpit" className="space-y-4 animate-fadeIn">
                      {/* Top Questions Quick Navigator & Filter Strip */}
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                              <HelpCircle className="w-4 h-4 text-amber-500" />
                              <span>Ø§Ù„ØªÙ†Ù‚Ù„ Ø§Ù„Ø³Ø±ÙŠØ¹ Ø¨ÙŠÙ† Ø§Ù„Ø£Ø³Ø¦Ù„Ø©:</span>
                            </span>
                            {focusedQuestionNum && (
                              <button
                                type="button"
                                onClick={() => setFocusedQuestionNum(null)}
                                className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold cursor-pointer"
                              >
                                Ø¹Ø±Ø¶ ÙƒÙ„ Ø§Ù„Ø£Ø³Ø¦Ù„Ø©
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            {(['all', 'has_standing', 'has_wrong', 'has_pending'] as const).map((qf) => (
                              <button
                                key={qf}
                                type="button"
                                onClick={() => setQuestionRadarFilter(qf)}
                                className={`px-2.5 py-1 rounded-xl text-[11px] font-black transition-all cursor-pointer ${
                                  questionRadarFilter === qf
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                                }`}
                              >
                                {qf === 'all'
                                  ? `Ø§Ù„ÙƒÙ„ (${selectedExamQuestions.length})`
                                  : qf === 'has_standing'
                                  ? 'ðŸŽ¯ ÙŠÙ‚Ù Ø¹Ù„ÙŠÙ‡Ø§ Ø·Ù„Ø§Ø¨ Ø§Ù„Ø¢Ù†'
                                  : qf === 'has_wrong'
                                  ? 'âš ï¸ Ø¨Ù‡Ø§ Ø¥Ø¬Ø§Ø¨Ø§Øª Ø®Ø§Ø·Ø¦Ø©'
                                  : 'â³ Ø¨Ù‡Ø§ Ø·Ù„Ø§Ø¨ Ù„Ù… ÙŠÙØ¬ÙŠØ¨ÙˆØ§'}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Question Selector Pills */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {selectedExamQuestions.map((q, qIdx) => {
                            const qNum = qIdx + 1;
                            const standingCount = Object.values(liveExamProgressMap).filter((p) => {
                              if (p.status !== 'in_progress' && p.status !== 'opened') return false;
                              return Number(p.currentQuestion) === qNum;
                            }).length;
                            const answeredCount = Object.values(liveExamProgressMap).filter((p) => {
                              const qs = p.questionStatuses?.find((s) => s.qId === q.id || s.qNum === qNum);
                              return (qs && qs.answered) || p.status === 'submitted';
                            }).length;
                            const isSelected = focusedQuestionNum === qNum;

                            return (
                              <button
                                key={q.id || qIdx}
                                type="button"
                                onClick={() => setFocusedQuestionNum(isSelected ? null : qNum)}
                                className={`px-2.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer border ${
                                  isSelected
                                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-md ring-2 ring-indigo-300 dark:ring-indigo-700'
                                    : standingCount > 0
                                    ? 'bg-amber-100 text-amber-950 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700 animate-pulse'
                                    : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                                }`}
                              >
                                <span>Ø³{qNum}</span>
                                {standingCount > 0 && (
                                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                                )}
                                {answeredCount > 0 && (
                                  <span className="text-[10px] opacity-80 tabular-nums">({answeredCount})</span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Question Cards List */}
                      {isLoadingExamQuestions ? (
                        <div className="p-12 text-center text-xs font-bold text-slate-500 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
                          Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ ÙˆØªØ¬Ù‡ÙŠØ² Ø¨Ù†Ùƒ Ø£Ø³Ø¦Ù„Ø© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±...
                        </div>
                      ) : selectedExamQuestions.length === 0 ? (
                        <div className="p-12 text-center text-xs font-bold text-slate-500 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 space-y-2">
                          <p>Ù„Ø§ ØªÙˆØ¬Ø¯ Ø£Ø³Ø¦Ù„Ø© Ù…Ø³Ø¬Ù„Ø© Ù„Ù‡Ø°Ø§ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø­ØªÙ‰ Ø§Ù„Ø¢Ù†.</p>
                          <button
                            type="button"
                            onClick={() => setQuestionsEditorExam(selectedExamObj)}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-xl cursor-pointer"
                          >
                            + Ø¥Ø¶Ø§ÙØ© ÙˆØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ø£Ø³Ø¦Ù„Ø© Ø§Ù„Ø¢Ù†
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {selectedExamQuestions
                            .map((q, qIdx) => ({ q, qNum: qIdx + 1, qIdx }))
                            .filter(({ q, qNum }) => {
                              if (focusedQuestionNum && focusedQuestionNum !== qNum) return false;
                              const standingCount = Object.values(liveExamProgressMap).filter((p) => {
                                if (p.status !== 'in_progress' && p.status !== 'opened') return false;
                                return Number(p.currentQuestion) === qNum;
                              }).length;
                              const wrongCount = Object.values(liveExamProgressMap).filter((p) => {
                                const qs = p.questionStatuses?.find((s) => s.qId === q.id || s.qNum === qNum);
                                return qs && qs.answered && qs.isCorrect === false;
                              }).length;
                              const pendingCount = Object.values(liveExamProgressMap).filter((p) => {
                                if (p.status === 'submitted') return false;
                                const qs = p.questionStatuses?.find((s) => s.qId === q.id || s.qNum === qNum);
                                return !qs || !qs.answered;
                              }).length;

                              if (questionRadarFilter === 'has_standing') return standingCount > 0;
                              if (questionRadarFilter === 'has_wrong') return wrongCount > 0;
                              if (questionRadarFilter === 'has_pending') return pendingCount > 0;
                              return true;
                            })
                            .map(({ q, qNum, qIdx }) => {
                              const standingList = Object.values(liveExamProgressMap).filter((p) => {
                                if (p.status !== 'in_progress' && p.status !== 'opened') return false;
                                return Number(p.currentQuestion) === qNum;
                              });

                              const answeredList = Object.values(liveExamProgressMap).filter((p) => {
                                const qs = p.questionStatuses?.find((s) => s.qId === q.id || s.qNum === qNum);
                                return (qs && qs.answered) || p.status === 'submitted';
                              });

                              const correctList = answeredList.filter((p) => {
                                const qs = p.questionStatuses?.find((s) => s.qId === q.id || s.qNum === qNum);
                                return qs?.isCorrect === true;
                              });

                              const wrongList = answeredList.filter((p) => {
                                const qs = p.questionStatuses?.find((s) => s.qId === q.id || s.qNum === qNum);
                                return qs?.isCorrect === false;
                              });

                              const pendingList = Object.values(liveExamProgressMap).filter((p) => {
                                if (p.status === 'submitted') return false;
                                const qs = p.questionStatuses?.find((s) => s.qId === q.id || s.qNum === qNum);
                                return !qs || !qs.answered;
                              });

                              const qTypeLabel =
                                q.questionType === 'mcq'
                                  ? 'Ø§Ø®ØªÙŠØ§Ø± Ù…Ù† Ù…ØªØ¹Ø¯Ø¯'
                                  : q.questionType === 'true_false'
                                  ? 'ØµØ­ Ø£Ùˆ Ø®Ø·Ø£'
                                  : q.questionType === 'short_answer'
                                  ? 'Ø¥Ø¬Ø§Ø¨Ø© Ù‚ØµÙŠØ±Ø© / Ù…Ù‚Ø§Ù„ÙŠ'
                                  : q.questionType === 'matching'
                                  ? 'ØªÙˆØµÙŠÙ„'
                                  : 'Ø¥ÙƒÙ…Ø§Ù„ Ø§Ù„ÙØ±Ø§Øº';

                              const isBroadcastingThis = broadcastingHintQId === q.id;
                              const { cleanQuestionText, sourceLabel } = extractQuestionSourceMeta(q);
                              const isEnQuestion = /[A-Za-z]{4,}/.test(cleanQuestionText) && !/[\u0600-\u06FF]{4,}/.test(cleanQuestionText);

                              return (
                                <div
                                  key={q.id || qIdx}
                                  id={`trainer-q-${qNum}`}
                                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4 transition-all"
                                >
                                  {/* Question Card Header */}
                                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span
                                        title={sourceLabel ? `Ø§Ù„Ù…ØµØ¯Ø±: ${sourceLabel}` : `Ø§Ù„Ø³Ø¤Ø§Ù„ Ø±Ù‚Ù… ${qNum}`}
                                        className="group/qsrc relative w-8 h-8 rounded-xl bg-indigo-600 text-white font-black text-sm flex items-center justify-center shadow-xs cursor-help"
                                      >
                                        {qNum}
                                        {sourceLabel && (
                                          <span className="pointer-events-none opacity-0 group-hover/qsrc:opacity-100 transition-opacity absolute bottom-full right-0 mb-1.5 z-50 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900 text-amber-200 text-[11px] font-bold shadow-lg border border-amber-400/40">
                                            ðŸ“š Ø§Ù„Ù…ØµØ¯Ø±: {sourceLabel}
                                          </span>
                                        )}
                                      </span>
                                      <span className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-black">
                                        {qTypeLabel}
                                      </span>
                                      <span className="text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                                        {q.marks || 10} Ø¯Ø±Ø¬Ø§Øª
                                      </span>
                                      {standingList.length > 0 && (
                                        <span className="px-2 py-0.5 rounded-lg bg-amber-500 text-slate-950 font-black text-[11px] animate-pulse flex items-center gap-1">
                                          <span>ðŸŽ¯ {standingList.length} ÙˆØ§Ù‚ÙÙŠÙ† Ø¹Ù„ÙŠÙ‡ Ø§Ù„Ø¢Ù†</span>
                                        </span>
                                      )}
                                    </div>

                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        disabled={isBroadcastingThis}
                                        onClick={() => handleBroadcastQuestionHint(q, qNum)}
                                        className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50 transition-all active:scale-95"
                                        title="Ø¥Ø±Ø³Ø§Ù„ Ø´Ø±Ø­ ÙˆØªØ¨Ø³ÙŠØ· ÙˆØªØ±Ø¬Ù…Ø© Ù‡Ø°Ø§ Ø§Ù„Ø³Ø¤Ø§Ù„ ÙÙˆØ±Ø§Ù‹ Ù„ÙƒÙ„ Ø£Ø¬Ù‡Ø²Ø© Ø§Ù„Ø·Ù„Ø§Ø¨"
                                      >
                                        <Send className="w-3.5 h-3.5" />
                                        <span>{isBroadcastingThis ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø¨Ø«...' : 'ðŸ“¢ Ø¥Ø±Ø³Ø§Ù„ ØªÙˆØ¶ÙŠØ­ Ø§Ù„Ø³Ø¤Ø§Ù„ Ù„Ù„Ø·Ù„Ø§Ø¨ Ø¨Ø§Ù„Ù…Ø¹Ù…Ù„'}</span>
                                      </button>
                                    </div>
                                  </div>

                                  {/* Question Text */}
                                  <div
                                    dir={isEnQuestion ? 'ltr' : 'rtl'}
                                    className={`text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed ${isEnQuestion ? 'text-left' : 'text-right'}`}
                                  >
                                    {renderHighlightedQuestionText(cleanQuestionText, q.keywords)}
                                  </div>

                                  {/* Choices / Options */}
                                  {Array.isArray(q.options) && q.options.length > 0 && (
                                    <div dir={isEnQuestion ? 'ltr' : 'rtl'} className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                      {q.options.map((opt, oIdx) => {
                                        const isCorrect = String(opt).trim().toLowerCase() === String(q.correctAnswer || '').trim().toLowerCase();
                                        return (
                                          <div
                                            key={oIdx}
                                            className={`p-3 rounded-2xl border text-xs sm:text-sm font-bold flex items-center justify-between gap-2 ${
                                              isCorrect
                                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700 text-emerald-950 dark:text-emerald-200 ring-2 ring-emerald-500/20'
                                                : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                                            }`}
                                          >
                                            <span className="flex-1">{renderHighlightedQuestionText(opt, q.keywords)}</span>
                                            {isCorrect && (
                                              <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-black shrink-0 flex items-center gap-1">
                                                <CheckCircle2 className="w-3 h-3" />
                                                <span>Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„ØµØ­ÙŠØ­Ø©</span>
                                              </span>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {/* Short Answer / Essay Model Answer */}
                                  {q.questionType !== 'mcq' && q.questionType !== 'true_false' && q.correctAnswer && (
                                    <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-950 dark:text-emerald-200 space-y-1">
                                      <strong className="font-black text-emerald-700 dark:text-emerald-300">Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„Ù†Ù…ÙˆØ°Ø¬ÙŠØ©:</strong>
                                      <p className="font-bold">{renderHighlightedQuestionText(q.correctAnswer, q.keywords)}</p>
                                    </div>
                                  )}

                                  {/* Prominent Full-Question Arabic Translation & Explanation Box */}
                                  <SmartQuestionTranslationBox
                                    question={q}
                                    showAnswer={true}
                                    autoFetch={true}
                                    compact={true}
                                  />

                                  {/* Live Per-Question Student Radar Strip */}
                                  <div className="p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                                        <Radio className="w-4 h-4 text-emerald-500 animate-pulse" />
                                        <span>Ø±Ø§Ø¯Ø§Ø± Ø£Ø¯Ø§Ø¡ Ø§Ù„Ø·Ù„Ø§Ø¨ Ø¹Ù„Ù‰ Ù‡Ø°Ø§ Ø§Ù„Ø³Ø¤Ø§Ù„ Ù„Ø­Ø¸ÙŠØ§Ù‹:</span>
                                      </div>
                                      <div className="flex items-center gap-2 text-[11px] font-bold tabular-nums">
                                        <span className="text-amber-700 dark:text-amber-300">ðŸŽ¯ ÙˆØ§Ù‚ÙÙŠÙ†: {standingList.length}</span>
                                        <span>â€¢</span>
                                        <span className="text-emerald-700 dark:text-emerald-300">âœ“ Ø­Ù„ÙˆØ§ ØµØ­: {correctList.length}</span>
                                        <span>â€¢</span>
                                        <span className="text-rose-700 dark:text-rose-300">âœ— Ø­Ù„ÙˆØ§ Ø®Ø·Ø£: {wrongList.length}</span>
                                        <span>â€¢</span>
                                        <span className="text-slate-500">â³ Ù…ØªØ¨Ù‚ÙŠ: {pendingList.length}</span>
                                      </div>
                                    </div>

                                    {/* Group 1: Standing Right Now */}
                                    {standingList.length > 0 && (
                                      <div className="space-y-1.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 rounded-xl p-2.5">
                                        <div className="text-[11px] font-black text-amber-900 dark:text-amber-200 flex items-center gap-1">
                                          <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                                          <span>ðŸŽ¯ ÙˆØ§Ù‚ÙÙˆÙ† Ø¹Ù„Ù‰ Ù‡Ø°Ø§ Ø§Ù„Ø³Ø¤Ø§Ù„ Ø§Ù„Ø¢Ù† ({standingList.length} Ø·Ø§Ù„Ø¨):</span>
                                        </div>
                                        <div className="flex flex-wrap gap-1.5">
                                          {standingList.map((st) => (
                                            <span
                                              key={st.studentCode}
                                              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs font-black text-slate-900 dark:text-white flex items-center gap-1 shadow-2xs"
                                            >
                                              <span>{st.studentName}</span>
                                              <span className="text-[10px] font-mono text-slate-500">({st.studentCode})</span>
                                              {st.timeLeftSeconds !== undefined && (
                                                <span className="text-[10px] text-amber-600 font-bold tabular-nums">
                                                  â±ï¸ {Math.floor(st.timeLeftSeconds / 60)}:{String(st.timeLeftSeconds % 60).padStart(2, '0')}
                                                </span>
                                              )}
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                    {/* Group 2: Answered */}
                                    {answeredList.length > 0 && (
                                      <div className="space-y-1.5">
                                        <div className="text-[11px] font-black text-slate-700 dark:text-slate-300">
                                          âœ… Ø§Ù„Ø·Ù„Ø§Ø¨ Ø§Ù„Ø°ÙŠÙ† Ø­Ù„ÙˆØ§ Ù‡Ø°Ø§ Ø§Ù„Ø³Ø¤Ø§Ù„ ({answeredList.length}):
                                        </div>
                                        <div className="flex flex-wrap gap-1.5">
                                          {answeredList.map((st) => {
                                            const qs = st.questionStatuses?.find((s) => s.qId === q.id || s.qNum === qNum);
                                            const isCorr = qs?.isCorrect;
                                            return (
                                              <span
                                                key={st.studentCode}
                                                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border ${
                                                  isCorr === true
                                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700'
                                                    : isCorr === false
                                                    ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-700'
                                                    : 'bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 border-sky-300 dark:border-sky-700'
                                                }`}
                                              >
                                                <span>{isCorr === true ? 'âœ“' : isCorr === false ? 'âœ—' : 'â€¢'}</span>
                                                <span>{st.studentName}</span>
                                              </span>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    )}

                                    {/* Group 3: Pending / Skipped */}
                                    {pendingList.length > 0 && (
                                      <div className="space-y-1">
                                        <div className="text-[10px] font-bold text-slate-500">
                                          â³ Ù„Ù… ÙŠØµÙ„ÙˆØ§ Ù„Ù‡Ø°Ø§ Ø§Ù„Ø³Ø¤Ø§Ù„ Ø£Ùˆ ØªØ®Ø·ÙˆÙ‡ ({pendingList.length} Ø·Ø§Ù„Ø¨):
                                        </div>
                                        <div className="flex flex-wrap gap-1">
                                          {pendingList.slice(0, 15).map((st) => (
                                            <span
                                              key={st.studentCode}
                                              className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px]"
                                            >
                                              {st.studentName}
                                            </span>
                                          ))}
                                          {pendingList.length > 15 && (
                                            <span className="text-[10px] text-slate-400 font-bold self-center">
                                              +{pendingList.length - 15} Ø¢Ø®Ø±ÙŠÙ†
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 2. Incremental Grading Roster Table */}
                  {examMainViewTab === 'roster' && (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
                      {cloudQuotaStatus?.readBlocked && (
                        <div className="px-4 py-2.5 bg-amber-50 dark:bg-amber-500/15 border-b border-amber-200 dark:border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-100">
                          <div className="font-bold">
                            ØªÙ… Ø§Ù„ÙˆØµÙˆÙ„ Ù„Ù„Ø­Ø¯ Ø§Ù„ÙŠÙˆÙ…ÙŠ Ø§Ù„Ù…Ø¬Ø§Ù†ÙŠ Ù„Ù„Ø³Ø­Ø§Ø¨Ø© (Firestore) â€” Ø§Ù„Ù…ØªØ§Ø¨Ø¹Ø© ÙˆØ§Ù„Ø¨Ø« ÙˆØ§Ù„ØªØµØ­ÙŠØ­ Ù…Ø³ØªÙ…Ø±Ø§Ù† Ù…Ù† Ø°Ø§ÙƒØ±Ø© Ø§Ù„Ø³ÙŠØ±ÙØ± Ø§Ù„Ù…Ø­Ù„ÙŠ ÙˆØ§Ù„Ø´Ø¨ÙƒØ© Ø§Ù„Ù…Ø­Ù„ÙŠØ© Ø¨Ø¯ÙˆÙ† Ø§Ù†Ù‚Ø·Ø§Ø¹
                            {cloudQuotaStatus.resetAtIso ? ` (ÙŠØ¹ÙˆØ¯ Ø§Ù„ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø³Ø­Ø§Ø¨ÙŠ: ${new Date(cloudQuotaStatus.resetAtIso).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })})` : ''}.
                          </div>
                        </div>
                      )}
                      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-black text-slate-900 dark:text-white">
                            ÙƒØ´Ù Ø¯Ø±Ø¬Ø§Øª Ø§Ù„Ù…ØªØ¯Ø±Ø¨ÙŠÙ† (Ø±ØµØ¯ ÙˆØ§Ø³ØªÙƒÙ…Ø§Ù„ ØªØ±Ø§ÙƒÙ…ÙŠ)
                          </h4>
                        <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                          {([
                            { id: 'current_group', label: 'Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø§Ù„Ø­Ø§Ù„ÙŠØ©' },
                            { id: 'exam_group', label: 'Ù…Ø¬Ù…ÙˆØ¹Ø§Øª Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±' },
                            { id: 'same_grade', label: 'ÙƒÙ„ Ù…Ø¬Ù…ÙˆØ¹Ø§Øª Ø§Ù„ØµÙ' }
                          ] as const).map((sc) => (
                            <button
                              key={sc.id}
                              type="button"
                              onClick={() => setExamRosterScope(sc.id)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-all whitespace-nowrap ${
                                examRosterScope === sc.id
                                  ? 'bg-emerald-600 text-white shadow-xs'
                                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                              }`}
                            >
                              {sc.label}
                            </button>
                          ))}
                        </div>
                        {isLoadingExamResults && (
                          <span className="text-[11px] text-indigo-500 font-bold">Ø¬Ø§Ø±ÙŠ Ø§Ù„ØªØ­Ø¯ÙŠØ«...</span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {(['all', 'pending', 'in_progress', 'graded', 'cheat', 'online', 'offline'] as const).map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setExamRosterFilter(f)}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-black transition-all cursor-pointer ${
                              examRosterFilter === f
                                ? f === 'cheat' ? 'bg-rose-600 text-white shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                                : f === 'cheat' && liveSummaryCounts.cheatWarnings > 0
                                  ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-200'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                            }`}
                          >
                            {f === 'all'
                              ? `Ø§Ù„ÙƒÙ„ (${examRosterRows.length})`
                              : f === 'pending'
                              ? `Ø§Ù„Ù…ØªØ¨Ù‚ÙŠÙ† (${examRosterRows.length - examStatsAndRanks.graded})`
                              : f === 'in_progress'
                              ? `ÙŠØ­Ù„ Ø§Ù„Ø¢Ù† (${liveSummaryCounts.inProgress})`
                              : f === 'graded'
                              ? `Ø³Ù„Ù‘Ù…/Ù…Ø±ØµÙˆØ¯ (${examStatsAndRanks.graded})`
                              : f === 'cheat'
                              ? `âš ï¸ ØªÙ†Ø¨ÙŠÙ‡Ø§Øª ØºØ´ (${liveSummaryCounts.cheatWarnings})`
                              : f === 'online'
                              ? `Ù…ØªØµÙ„ (${liveSummaryCounts.online})`
                              : `ØºÙŠØ± Ù…ØªØµÙ„ (${liveSummaryCounts.offline})`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-right">
                        <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-black">
                          <tr>
                            <th className="p-3 w-14 text-center"># / Ø§Ù„ØªØ±ØªÙŠØ¨</th>
                            <th className="p-3">Ø§Ù„Ù…ØªØ¯Ø±Ø¨ / Ø§Ù„Ù…ØªØ§Ø¨Ø¹Ø© Ø§Ù„Ø­ÙŠØ©</th>
                            <th className="p-3 w-28 text-center">Ø§Ù„Ø­Ø§Ù„Ø©</th>
                            <th className="p-3 w-28 text-center">Ø§Ù„Ø¯Ø±Ø¬Ø© (Ù…Ù† {selectedExamObj.totalMarks})</th>
                            <th className="p-3 w-24 text-center">Ø§Ù„ØªÙ‚Ø¯ÙŠØ±</th>
                            <th className="p-3">Ù…Ù„Ø§Ø­Ø¸Ø§Øª</th>
                            <th className="p-3 w-48 text-center">Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {examRosterRows
                            .filter(({ trainee, savedResult }) => {
                              const d = inlineDraftScores[trainee.id];
                              const hasVal = d && (d.attendanceStatus === 'absent' || (d.score !== '' && !isNaN(Number(d.score))));
                              const st = getStudentLiveState(trainee, savedResult);
                              if (examRosterFilter === 'pending') return !hasVal;
                              if (examRosterFilter === 'graded') return Boolean(hasVal);
                              if (examRosterFilter === 'in_progress') return !st.isSubmitted && (st.progress?.status === 'in_progress' || st.progress?.status === 'opened');
                              if (examRosterFilter === 'cheat') return (st.progress?.cheatWarningsCount || 0) > 0 || (Number((savedResult as any)?.cheatWarningsCount) || 0) > 0;
                              if (examRosterFilter === 'online') return st.isOnline;
                              if (examRosterFilter === 'offline') return !st.isOnline;
                              return true;
                            })
                            .map(({ trainee, savedResult, isGuestOutside }, idx) => {
                              const liveSt = getStudentLiveState(trainee, savedResult);
                              const isManualGuest = guestLabTrainees.some((g) => String(g.id) === String(trainee.id));
                              const draft = inlineDraftScores[trainee.id] || {
                                score: '',
                                attendanceStatus: 'present' as const,
                                notes: ''
                              };
                              const totalMarks = Number(selectedExamObj.totalMarks) || 100;
                              const isGraded = draft.attendanceStatus === 'absent' || (draft.score !== '' && !isNaN(Number(draft.score)));
                              const pct =
                                isGraded && draft.attendanceStatus !== 'absent'
                                  ? Math.round((Number(draft.score) / Math.max(totalMarks, 1)) * 100)
                                  : 0;
                              const rank = examStatsAndRanks.rankMap[trainee.id];
                              const hasReview = Boolean(savedResult?.answerReview && savedResult.answerReview.length > 0);
                              const isExpanded = expandedReviewResultId === (savedResult?.id || trainee.id);

                              return (
                                <React.Fragment key={trainee.id}>
                                  <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                                    <td className="p-3 text-center font-black tabular-nums">
                                      {rank ? (
                                        <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300">
                                          #{rank}
                                        </span>
                                      ) : (
                                        <span className="text-slate-400">{idx + 1}</span>
                                      )}
                                    </td>
                                    <td className="p-3">
                                      <div className="flex items-center gap-2">
                                        <div className="relative w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold text-xs overflow-hidden shrink-0">
                                          <span>{(trainee.fullName || trainee.name || 'Ø·').charAt(0)}</span>
                                          {getResolvedTraineePhoto(trainee) && (
                                            <img
                                              src={getResolvedTraineePhoto(trainee)}
                                              alt=""
                                              onError={handleTraineePhotoError}
                                              className="absolute inset-0 w-full h-full object-cover"
                                            />
                                          )}
                                        </div>
                                        <div>
                                          <div className="font-black text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                                            <span>{trainee.fullName || trainee.name}</span>
                                            {isGuestOutside && (
                                              <span className="px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-500/25 text-purple-800 dark:text-purple-200 text-[9px] font-black">
                                                Ø¶ÙŠÙ{(trainee as any).__guestGroupName ? ` â€¢ ${(trainee as any).__guestGroupName}` : ''}
                                              </span>
                                            )}
                                            {isManualGuest && (
                                              <button
                                                type="button"
                                                onClick={() => handleRemoveGuestStudent(trainee.id, trainee.code)}
                                                className="text-slate-400 hover:text-rose-500 cursor-pointer"
                                                title="Ø¥Ø²Ø§Ù„Ø© Ø§Ù„Ø·Ø§Ù„Ø¨ Ø§Ù„Ø¶ÙŠÙ"
                                              >
                                                <X className="w-3 h-3" />
                                              </button>
                                            )}
                                          </div>
                                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                            <span className="text-[10px] font-mono font-bold text-slate-500">
                                              {trainee.code || (trainee as any).studentCode || 'Ø¨Ø¯ÙˆÙ† ÙƒÙˆØ¯'}
                                            </span>
                                            {liveSt.isSubmitted ? (
                                              <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-200 text-[9px] font-black">
                                                âœ… Ø³Ù„Ù‘Ù…
                                              </span>
                                            ) : liveSt.progress?.status === 'in_progress' ? (
                                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200 text-[9px] font-black">
                                                <span>
                                                  âœï¸ ÙŠØ­Ù„ ({liveSt.progress.answeredCount}/{liveSt.progress.totalQuestions || '?'})
                                                  {liveSt.progress.score !== undefined && liveSt.progress.answeredCount > 0
                                                    ? ` â€¢ Ø¯Ø±Ø¬ØªÙ‡: ${liveSt.progress.score}/${liveSt.progress.totalMarks || totalMarks}`
                                                    : ''}
                                                  {liveSt.progress.timeLeftSeconds !== undefined
                                                    ? ` â€¢ ${Math.floor(liveSt.progress.timeLeftSeconds / 60)}:${String(liveSt.progress.timeLeftSeconds % 60).padStart(2, '0')}`
                                                    : ''}
                                                </span>
                                                {liveSt.progress.currentQuestion && (
                                                  <button
                                                    type="button"
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      setExamMainViewTab('questions');
                                                      setFocusedQuestionNum(Number(liveSt.progress?.currentQuestion));
                                                    }}
                                                    className="underline decoration-amber-600 hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
                                                    title="Ø§Ù„Ø§Ù†ØªÙ‚Ø§Ù„ Ù„Ù„Ø³Ø¤Ø§Ù„ Ø§Ù„Ø°ÙŠ ÙŠÙ‚Ù Ø¹Ù„ÙŠÙ‡ Ø§Ù„Ø·Ø§Ù„Ø¨ Ø§Ù„Ø¢Ù†"
                                                  >
                                                    â€¢ Ø³{liveSt.progress.currentQuestion}
                                                  </button>
                                                )}
                                              </span>
                                            ) : liveSt.progress?.status === 'opened' ? (
                                              <span className="px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-200 text-[9px] font-black">
                                                ðŸ“– ÙØªØ­ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±
                                              </span>
                                            ) : liveSt.isOnline ? (
                                              <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 text-[9px] font-black">
                                                ðŸŸ¢ Ù…ØªØµÙ„ Ø§Ù„Ø¢Ù†
                                              </span>
                                            ) : (
                                              <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 text-[9px] font-bold">
                                                âšª ØºÙŠØ± Ù…ØªØµÙ„
                                              </span>
                                            )}
                                            {!liveSt.isSubmitted && liveSt.isAutoSavedOnly && (
                                              <span
                                                title="ØªÙ… Ø­ÙØ¸ ÙˆØªØµØ­ÙŠØ­ Ø§Ù„Ø£Ø³Ø¦Ù„Ø© Ø§Ù„ØªÙŠ Ø£Ø¬Ø§Ø¨ Ø¹Ù„ÙŠÙ‡Ø§ Ø§Ù„Ø·Ø§Ù„Ø¨ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ø­ØªÙ‰ Ù„Ùˆ Ù„Ù… ÙŠØ¶ØºØ· ØªØ³Ù„ÙŠÙ…"
                                                className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 text-[9px] font-black"
                                              >
                                                ðŸ’¾ Ù…Ø­ÙÙˆØ¸ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ø­ØªÙ‰ Ø³{(savedResult as any)?.stoppedAtQuestion || liveSt.progress?.currentQuestion || 1}
                                              </span>
                                            )}
                                            {liveSt.isTargeted && !liveSt.isSubmitted && (
                                              <span className="px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-200 text-[9px] font-black">
                                                ðŸ“¡ Ù…Ø¨Ø«ÙˆØ« Ù„Ù‡
                                              </span>
                                            )}
                                            {(() => {
                                              const wCount = Math.max(
                                                Number(liveSt.progress?.cheatWarningsCount || 0),
                                                Number((savedResult as any)?.cheatWarningsCount || 0)
                                              );
                                              if (wCount <= 0) return null;
                                              return (
                                                <span
                                                  title="Ø¹Ø¯Ø¯ Ù…Ø±Ø§Øª Ù…ØºØ§Ø¯Ø±Ø© Ø§Ù„Ø·Ø§Ù„Ø¨ Ù†Ø§ÙØ°Ø© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø£Ùˆ ÙØªØ­ ØªØ¨ÙˆÙŠØ¨ Ø¢Ø®Ø±"
                                                  className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black animate-pulse"
                                                >
                                                  âš ï¸ {wCount} ØªÙ†Ø¨ÙŠÙ‡ Ø®Ø±ÙˆØ¬/ØºØ´
                                                </span>
                                              );
                                            })()}
                                          </div>
                                          {!liveSt.isSubmitted && liveSt.progress && liveSt.progress.totalQuestions > 0 && (
                                            <div className="flex items-center gap-2 mt-1">
                                              <div className="w-32 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                                                <div
                                                  className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-300"
                                                  style={{
                                                    width: `${Math.min(100, Math.round((liveSt.progress.answeredCount / Math.max(1, liveSt.progress.totalQuestions)) * 100))}%`
                                                  }}
                                                />
                                              </div>
                                              <span className="text-[10px] font-bold text-slate-500 tabular-nums">
                                                Ù…ØªØ¨Ù‚ÙŠ {Math.max(0, liveSt.progress.totalQuestions - liveSt.progress.answeredCount)}
                                              </span>
                                            </div>
                                          )}
                                          {showLiveAnswersMatrix && liveSt.progress?.questionStatuses && liveSt.progress.questionStatuses.length > 0 && (
                                            <div className="mt-1.5 space-y-1">
                                              <div className="flex flex-wrap items-center gap-1">
                                                {liveSt.progress.questionStatuses.map((qs) => (
                                                  <span
                                                    key={`${trainee.id}-${qs.qNum}-${qs.qId}`}
                                                    title={`Ø³Ø¤Ø§Ù„ ${qs.qNum}: ${!qs.answered ? 'Ù„Ù… ÙŠÙØ¬Ø¨ Ø¨Ø¹Ø¯' : qs.isCorrect === true ? 'ØµØ­ÙŠØ­Ø© âœ“' : qs.isCorrect === false ? 'Ø®Ø§Ø·Ø¦Ø© âœ—' : 'ØªÙ… Ø§Ù„Ø­Ù„'}`}
                                                    className={`w-5 h-5 rounded-md text-[9px] font-mono font-black inline-flex items-center justify-center border ${
                                                      !qs.answered
                                                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'
                                                        : qs.isCorrect === true
                                                        ? 'bg-emerald-500 text-white border-emerald-600 shadow-2xs'
                                                        : qs.isCorrect === false
                                                        ? 'bg-rose-500 text-white border-rose-600 shadow-2xs'
                                                        : 'bg-sky-500 text-white border-sky-600'
                                                    }`}
                                                  >
                                                    {qs.qNum}
                                                  </span>
                                                ))}
                                              </div>
                                              {(liveSt.progress.correctCount !== undefined || liveSt.progress.wrongCount !== undefined) && (
                                                <div className="flex items-center gap-2 text-[10px] font-black">
                                                  <span className="text-emerald-600 dark:text-emerald-400">âœ“ {liveSt.progress.correctCount || 0} ØµØ­</span>
                                                  <span className="text-rose-600 dark:text-rose-400">âœ— {liveSt.progress.wrongCount || 0} ØºÙ„Ø·</span>
                                                  {liveSt.progress.liveAccuracyPct !== undefined && (
                                                    <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-200 font-mono">
                                                      Ø¯Ù‚Ø© {liveSt.progress.liveAccuracyPct}%
                                                    </span>
                                                  )}
                                                </div>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </td>
                                    <td className="p-3 text-center">
                                        <select
                                          value={draft.attendanceStatus}
                                          onChange={(e) => {
                                            const st = e.target.value as 'present' | 'absent' | 'excused';
                                            dirtyInlineTraineeIdsRef.current.add(trainee.id);
                                            setInlineDraftScores((prev) => ({
                                              ...prev,
                                              [trainee.id]: {
                                                ...(prev[trainee.id] || { score: '', notes: '' }),
                                                attendanceStatus: st,
                                                score: st === 'absent' ? '0' : (prev[trainee.id]?.score || '')
                                              }
                                            }));
                                          }}
                                          className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1 text-[11px] font-bold text-slate-800 dark:text-slate-200"
                                        >
                                          <option value="present">Ø­Ø§Ø¶Ø±</option>
                                          <option value="absent">ØºØ§Ø¦Ø¨</option>
                                          <option value="excused">Ù…Ø³ØªØ£Ø°Ù†</option>
                                        </select>
                                      </td>
                                      <td className="p-3 text-center">
                                        <input
                                          type="number"
                                          min={0}
                                          step="0.5"
                                          disabled={draft.attendanceStatus === 'absent'}
                                          placeholder="â€”"
                                          value={draft.attendanceStatus === 'absent' ? '0' : draft.score}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            dirtyInlineTraineeIdsRef.current.add(trainee.id);
                                            setInlineDraftScores((prev) => ({
                                              ...prev,
                                              [trainee.id]: {
                                                ...(prev[trainee.id] || { attendanceStatus: 'present', notes: '' }),
                                                score: val
                                              }
                                            }));
                                          }}
                                          className="w-20 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:border-indigo-500 rounded-xl px-2 py-1.5 text-center font-black text-slate-900 dark:text-white tabular-nums disabled:opacity-50"
                                        />
                                      </td>
                                      <td className="p-3 text-center font-black tabular-nums">
                                        {draft.attendanceStatus === 'absent' ? (
                                          <span className="px-2 py-0.5 rounded-lg bg-rose-100 text-rose-700 text-[10px]">ØºØ§Ø¦Ø¨</span>
                                        ) : isGraded ? (
                                          <span
                                            className={`px-2 py-0.5 rounded-lg text-[10px] ${
                                              pct >= 90
                                                ? 'bg-emerald-100 text-emerald-800'
                                                : pct >= 65
                                                ? 'bg-blue-100 text-blue-800'
                                                : pct >= 50
                                                ? 'bg-amber-100 text-amber-800'
                                                : 'bg-rose-100 text-rose-800'
                                            }`}
                                          >
                                            {pct}%
                                          </span>
                                        ) : (
                                          <span className="text-slate-400 text-[10px]">Ù„Ù… ÙŠÙØ±ØµØ¯</span>
                                        )}
                                      </td>
                                      <td className="p-3">
                                        <input
                                          type="text"
                                          placeholder="Ù…Ù„Ø§Ø­Ø¸Ø©..."
                                          value={draft.notes}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            dirtyInlineTraineeIdsRef.current.add(trainee.id);
                                            setInlineDraftScores((prev) => ({
                                              ...prev,
                                              [trainee.id]: {
                                                ...(prev[trainee.id] || { score: '', attendanceStatus: 'present' }),
                                                notes: val
                                              }
                                            }));
                                          }}
                                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1 text-[11px] text-slate-800 dark:text-slate-200"
                                        />
                                      </td>
                                      <td className="p-3">
                                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                                          <button
                                            type="button"
                                            disabled={sendingToStudentId === trainee.id}
                                            onClick={() => handleSendExamToSingleStudent(trainee)}
                                            className="px-2 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-[10px] font-black flex items-center gap-1 cursor-pointer shadow-xs disabled:opacity-50"
                                            title="Ø¥Ø±Ø³Ø§Ù„ / Ø¥Ø¹Ø§Ø¯Ø© Ø¨Ø« Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ù„Ù‡Ø°Ø§ Ø§Ù„Ø·Ø§Ù„Ø¨ ÙÙ‚Ø· ÙÙˆØ±Ø§Ù‹"
                                          >
                                            <Send className="w-3 h-3" />
                                            <span>{sendingToStudentId === trainee.id ? '...' : 'Ø¨Ø« Ù„Ù‡'}</span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const scoreNum = Number(draft.score);
                                              const hasDraftScore = draft.score !== '' && !isNaN(scoreNum);
                                              const existingRev = Array.isArray((savedResult as any)?.answerReview)
                                                ? (savedResult as any).answerReview
                                                : [];
                                              // Synthesize live question paper from answersSnapshot when student hasn't submitted yet
                                              const liveSnap = liveSt.progress?.answersSnapshot || {};
                                              const liveStatuses = liveSt.progress?.questionStatuses || [];
                                              const perQDefault = Math.round(
                                                (Number(selectedExamObj.totalMarks) || 100) / Math.max(selectedExamQuestions.length, 1)
                                              );
                                              const synthesizedReview =
                                                existingRev.length > 0
                                                  ? existingRev
                                                  : selectedExamQuestions.length > 0
                                                  ? selectedExamQuestions.map((q, qIdx) => {
                                                      const ansVal = String(liveSnap[String(q.id)] ?? '').trim();
                                                      const st = liveStatuses.find((s) => s.qId === q.id || s.qNum === qIdx + 1);
                                                      const qMarks = Number((q as any).marks) || perQDefault || 1;
                                                      const isRight = st?.isCorrect === true;
                                                      return {
                                                        questionId: q.id,
                                                        questionNumber: qIdx + 1,
                                                        questionText: q.questionText,
                                                        questionType: q.questionType,
                                                        studentAnswer: ansVal || 'Ù„Ù… ØªØªÙ… Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø¨Ø¹Ø¯',
                                                        correctAnswer: String((q as any).correctAnswer ?? ''),
                                                        explanation: String((q as any).explanation || ''),
                                                        isCorrect: isRight,
                                                        marksEarned: ansVal && isRight ? qMarks : 0,
                                                        marksTotal: qMarks
                                                      };
                                                    })
                                                  : [];
                                              const fallbackScore =
                                                draft.attendanceStatus === 'absent'
                                                  ? 0
                                                  : hasDraftScore
                                                  ? scoreNum
                                                  : Number(liveSt.progress?.score ?? 0);
                                              const targetResult: RichExamResult = savedResult
                                                ? ({
                                                    ...savedResult,
                                                    answerReview:
                                                      existingRev.length > 0 ? existingRev : synthesizedReview
                                                  } as RichExamResult)
                                                : ({
                                                    id: `new-${trainee.id}`,
                                                    examId: selectedExamObj.id,
                                                    traineeId: trainee.id,
                                                    traineeName: trainee.fullName || trainee.name,
                                                    traineeCode: trainee.code || (trainee as any).studentCode || '',
                                                    score: fallbackScore,
                                                    totalMarks,
                                                    percentage: Math.round((fallbackScore / Math.max(totalMarks, 1)) * 100),
                                                    rating:
                                                      draft.attendanceStatus === 'absent'
                                                        ? 'ØºØ§Ø¦Ø¨'
                                                        : liveSt.progress?.status === 'in_progress'
                                                        ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø­Ù„'
                                                        : 'Ù„Ù… ÙŠÙØ±ØµØ¯',
                                                    notes:
                                                      draft.notes ||
                                                      (liveSt.progress?.currentQuestion
                                                        ? `ÙˆØµÙ„ Ù„Ù„Ø³Ø¤Ø§Ù„ ${liveSt.progress.currentQuestion} Ù…Ù† ${liveSt.progress.totalQuestions || selectedExamQuestions.length}`
                                                        : ''),
                                                    attendanceStatus: draft.attendanceStatus,
                                                    answerReview: synthesizedReview
                                                  } as RichExamResult);
                                              setModalReviewTarget({ result: targetResult, trainee });
                                            }}
                                            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-black flex items-center gap-1 cursor-pointer shadow-xs"
                                            title="Ø¹Ø±Ø¶ ÙˆØ±Ù‚Ø© Ø§Ù„Ø£Ø³Ø¦Ù„Ø© Ø§Ù„Ø­ÙŠØ© Ø¨Ø¥Ø¬Ø§Ø¨Ø§Øª Ø§Ù„Ø·Ø§Ù„Ø¨ Ø§Ù„Ø­Ø§Ù„ÙŠØ©ØŒ ÙˆØªØµØ­ÙŠØ­Ù‡Ø§ Ø£Ùˆ ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ø¯Ø±Ø¬Ø©"
                                          >
                                            <FileText className="w-3 h-3" />
                                            <span>{hasReview || liveSt.progress?.answeredCount ? 'ÙˆØ±Ù‚Ø© Ø§Ù„Ø£Ø³Ø¦Ù„Ø©' : 'ØªØµØ­ÙŠØ­ Ø§Ù„ÙˆØ±Ù‚Ø©'}</span>
                                          </button>
                                          {hasReview && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setExpandedReviewResultId(isExpanded ? null : (savedResult?.id || trainee.id))
                                              }
                                              className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 rounded-xl text-[10px] font-black flex items-center gap-1 cursor-pointer"
                                              title="Ø¹Ø±Ø¶ Ø³Ø±ÙŠØ¹ Ù„Ø¥Ø¬Ø§Ø¨Ø§Øª Ø§Ù„Ø·Ø§Ù„Ø¨ Ø¯Ø§Ø®Ù„ Ø§Ù„Ø¬Ø¯ÙˆÙ„"
                                            >
                                              <span>ØªØ¹Ø¯ÙŠÙ„ Ø³Ø±ÙŠØ¹</span>
                                              {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                            </button>
                                          )}
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const gObj = groups.find((g) => g.id === (trainee.groupId || selectedExamObj.groupId || effectiveGroup?.id));
                                            const cObj = courses.find((c) => c.id === (trainee.courseId || selectedExamObj.courseId || gObj?.courseId));
                                            const trObj = trainers.find((tr) => tr.id === (gObj?.trainerId || selectedExamObj.trainerId));
                                            const currentScore = Number(draft.score) || savedResult?.score || totalMarks;
                                            const cName = cObj?.name || selectedExamObj.courseName || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©';
                                            const effectiveRank =
                                              currentScore >= totalMarks || (examStatsAndRanks.highest > 0 && currentScore === examStatsAndRanks.highest)
                                                ? 1
                                                : rank;
                                            const wording = buildExamCertificateText({
                                              examTitle: selectedExamObj.title,
                                              score: currentScore,
                                              totalMarks,
                                              rank: effectiveRank,
                                              courseName: cName
                                            });
                                            setExamCertInitialData({
                                              traineeId: trainee.id,
                                              traineeName: trainee.fullName || trainee.name,
                                              traineeCode: trainee.code,
                                              traineePhoto: getResolvedTraineePhoto(trainee) || trainee.photoUrl,
                                              traineePhone: trainee.phone,
                                              courseId: cObj?.id || selectedExamObj.courseId,
                                              courseName: cName,
                                              groupId: gObj?.id,
                                              groupName: gObj?.name || '',
                                              lectureTitle: `${selectedExamObj.title} (${currentScore}/${totalMarks})`,
                                              lectureDate: selectedExamObj.examDate || new Date().toISOString().split('T')[0],
                                              points: wording.points,
                                              awardTitle: wording.awardTitle,
                                              customPraise: wording.customPraise,
                                              trainerName: trObj?.name || trainerScope?.trainer.name || 'Ø§Ù„Ù…Ø­Ø§Ø¶Ø± Ø§Ù„Ù…Ø´Ø±Ù',
                                              hallName: gObj?.hallName || 'Ù…Ø¹Ù…Ù„ Ø³Ù†ØªØ± Ø§Ù„Ù†Ø¬Ø§Ø­'
                                            });
                                            setIsExamCertModalOpen(true);
                                          }}
                                          className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 rounded-xl text-[10px] font-black flex items-center gap-1 cursor-pointer"
                                          title="Ø¥ØµØ¯Ø§Ø± ÙˆØ·Ø¨Ø§Ø¹Ø© Ø´Ù‡Ø§Ø¯Ø© ØªÙ‚Ø¯ÙŠØ± Ù„Ù„Ø·Ø§Ù„Ø¨"
                                        >
                                          <Award className="w-3 h-3" />
                                          <span>Ø´Ù‡Ø§Ø¯Ø©</span>
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                  {isExpanded && savedResult?.answerReview && (() => {
                                    const rid = savedResult.id;
                                    const currentReviewList: any[] = reviewEditsMap[rid] || savedResult.answerReview;
                                    const currentBonusStr = reviewBonusMap[rid] ?? String((savedResult as any).bonusMarks ?? 0);
                                    const currentBonusNum = Number(currentBonusStr) || 0;
                                    const currentBonusNote = reviewBonusNoteMap[rid] ?? String((savedResult as any).bonusNote ?? '');
                                    const qSumPreview = currentReviewList.reduce(
                                      (acc: number, r: any) => acc + (Number(r.marksEarned ?? r.earnedMarks ?? 0) || 0),
                                      0
                                    );
                                    const previewTotalScore = Math.max(0, qSumPreview + currentBonusNum);
                                    const previewTotalMax = Number(savedResult.totalMarks || totalMarks || 100) || 100;
                                    const previewPct = Math.round((previewTotalScore / Math.max(previewTotalMax, 1)) * 100);

                                    const updateQuestionEdit = (qIdx: number, patch: Record<string, any>) => {
                                      setReviewEditsMap(prev => {
                                        const base = prev[rid] ? [...prev[rid]] : savedResult.answerReview!.map((item: any) => ({ ...item }));
                                        base[qIdx] = { ...base[qIdx], ...patch };
                                        return { ...prev, [rid]: base };
                                      });
                                    };

                                    return (
                                      <tr className="bg-slate-50/90 dark:bg-slate-950/70">
                                        <td colSpan={7} className="p-3 sm:p-4">
                                          <div className="space-y-3 border-2 border-indigo-200 dark:border-indigo-500/40 rounded-2xl p-3.5 bg-white dark:bg-slate-900 shadow-sm">
                                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
                                              <div>
                                                <div className="text-xs sm:text-sm font-black text-indigo-700 dark:text-indigo-300">
                                                  ðŸ“ Ù…Ø±Ø§Ø¬Ø¹Ø© ÙˆØªØ¹Ø¯ÙŠÙ„ Ø¥Ø¬Ø§Ø¨Ø§Øª: {trainee.fullName || trainee.name}
                                                </div>
                                                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                                  Ø¹Ø¯Ù‘Ù„ Ø¯Ø±Ø¬Ø© Ø£ÙŠ Ø³Ø¤Ø§Ù„ Ø£Ùˆ Ø£Ø¶Ù Ø¯Ø±Ø¬Ø© Ø¨ÙˆÙ†ØµØŒ ÙˆØ³ØªØªØ­Ø¯Ø« ÙˆØ±Ù‚Ø© Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø¹Ù†Ø¯ Ø§Ù„Ø·Ø§Ù„Ø¨ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ ÙˆÙÙˆØ±Ø§Ù‹
                                                </div>
                                              </div>
                                              <div className="flex items-center gap-2">
                                                <span className="px-3 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-700 text-xs font-black text-indigo-800 dark:text-indigo-200 tabular-nums">
                                                  Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„Ø¬Ø¯ÙŠØ¯: {previewTotalScore} / {previewTotalMax} ({previewPct}%)
                                                </span>
                                              </div>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                              {currentReviewList.map((rev: any, rIdx: number) => {
                                                const mTotal = Number(rev.marksTotal ?? rev.marks ?? 0);
                                                const mEarned = Number(rev.marksEarned ?? rev.earnedMarks ?? (rev.isCorrect ? mTotal : 0));
                                                const isFull = mTotal > 0 && mEarned >= mTotal;
                                                const isPartial = mEarned > 0 && mEarned < mTotal;

                                                return (
                                                  <div
                                                    key={rev.questionId || rIdx}
                                                    className={`p-3 rounded-xl border text-[11px] space-y-2 ${
                                                      isFull
                                                        ? 'bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-300 dark:border-emerald-500/30'
                                                        : isPartial
                                                        ? 'bg-amber-50/70 dark:bg-amber-500/10 border-amber-300 dark:border-amber-500/30'
                                                        : 'bg-rose-50/70 dark:bg-rose-500/10 border-rose-300 dark:border-rose-500/30'
                                                    }`}
                                                  >
                                                    <div className="flex items-start justify-between gap-2 font-black">
                                                      <span>Ø³{rIdx + 1}: {rev.questionText}</span>
                                                      <span className="tabular-nums shrink-0 bg-white/80 dark:bg-slate-900 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                                                        {mEarned} / {mTotal}
                                                      </span>
                                                    </div>
                                                    <div className="text-slate-800 dark:text-slate-200 bg-white/70 dark:bg-slate-900/70 p-2 rounded-lg border border-slate-200/70 dark:border-slate-800">
                                                      <strong>Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„Ø·Ø§Ù„Ø¨:</strong> {rev.studentAnswer || rev.userAnswer || 'â€”'}
                                                    </div>
                                                    <div className="text-slate-600 dark:text-slate-400">
                                                      <strong>Ø§Ù„Ù†Ù…ÙˆØ°Ø¬ÙŠØ©:</strong> {rev.correctAnswer || 'â€”'}
                                                    </div>
                                                    {rev.explanation && (
                                                      <div className="text-indigo-700 dark:text-indigo-300 text-[10px]">
                                                        <strong>ØªÙˆØ¶ÙŠØ­ Ø§Ù„ØªØµØ­ÙŠØ­:</strong> {rev.explanation}
                                                      </div>
                                                    )}

                                                    {/* Interactive Per-Question Grade Editor */}
                                                    <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-700/70 flex flex-wrap items-center gap-1.5">
                                                      <input
                                                        type="number"
                                                        step="0.5"
                                                        min={0}
                                                        max={Math.max(mTotal, 100)}
                                                        value={mEarned}
                                                        onChange={(e) => {
                                                          const v = Math.max(0, Number(e.target.value) || 0);
                                                          updateQuestionEdit(rIdx, {
                                                            marksEarned: v,
                                                            isCorrect: mTotal > 0 ? v >= mTotal : v > 0
                                                          });
                                                        }}
                                                        className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-xs font-black text-center tabular-nums"
                                                      />
                                                      <button
                                                        type="button"
                                                        onClick={() => updateQuestionEdit(rIdx, { marksEarned: mTotal, isCorrect: true })}
                                                        className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black cursor-pointer"
                                                        title="Ø§Ø­ØªØ³Ø§Ø¨ Ø§Ù„Ø¯Ø±Ø¬Ø© ÙƒØ§Ù…Ù„Ø©"
                                                      >
                                                        ØµØ­ âœ“ ({mTotal})
                                                      </button>
                                                      <button
                                                        type="button"
                                                        onClick={() => {
                                                          const half = Math.round((mTotal / 2) * 2) / 2;
                                                          updateQuestionEdit(rIdx, { marksEarned: half, isCorrect: false });
                                                        }}
                                                        className="px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-black cursor-pointer"
                                                        title="Ø§Ø­ØªØ³Ø§Ø¨ Ù†ØµÙ Ø§Ù„Ø¯Ø±Ø¬Ø©"
                                                      >
                                                        Ù†ØµÙ Â½
                                                      </button>
                                                      <button
                                                        type="button"
                                                        onClick={() => updateQuestionEdit(rIdx, { marksEarned: 0, isCorrect: false })}
                                                        className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black cursor-pointer"
                                                        title="ØµÙØ±"
                                                      >
                                                        âœ— 0
                                                      </button>
                                                      <input
                                                        type="text"
                                                        placeholder="Ù…Ù„Ø§Ø­Ø¸Ø© Ù„Ù„Ø·Ø§Ù„Ø¨ (Ø§Ø®ØªÙŠØ§Ø±ÙŠ)..."
                                                        value={rev.trainerNote || ''}
                                                        onChange={(e) => updateQuestionEdit(rIdx, { trainerNote: e.target.value })}
                                                        className="flex-1 min-w-[130px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[10px]"
                                                      />
                                                    </div>
                                                  </div>
                                                );
                                              })}
                                            </div>

                                            {/* Bonus Marks & Instant Save Footer */}
                                            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
                                              <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="text-[11px] font-black text-amber-700 dark:text-amber-300">
                                                  ðŸŽ Ø¥Ø¶Ø§ÙØ© Ø¯Ø±Ø¬Ø§Øª Ø¨ÙˆÙ†Øµ / ØªÙ‚Ø¯ÙŠØ±ÙŠØ©:
                                                </span>
                                                <input
                                                  type="number"
                                                  step="0.5"
                                                  value={currentBonusStr}
                                                  onChange={(e) => setReviewBonusMap(prev => ({ ...prev, [rid]: e.target.value }))}
                                                  className="w-16 px-2 py-1 rounded-lg border border-amber-300 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/30 text-xs font-black text-center tabular-nums"
                                                />
                                                {([0.5, 1, 2, 5] as const).map((bVal) => (
                                                  <button
                                                    key={bVal}
                                                    type="button"
                                                    onClick={() =>
                                                      setReviewBonusMap(prev => ({
                                                        ...prev,
                                                        [rid]: String((Number(prev[rid] ?? (savedResult as any).bonusMarks ?? 0) || 0) + bVal)
                                                      }))
                                                    }
                                                    className="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 text-[10px] font-black cursor-pointer"
                                                  >
                                                    +{bVal}
                                                  </button>
                                                ))}
                                                <input
                                                  type="text"
                                                  placeholder="Ø³Ø¨Ø¨ Ø§Ù„Ø¥Ø¶Ø§ÙØ© (ÙŠØ¸Ù‡Ø± Ù„Ù„Ø·Ø§Ù„Ø¨)..."
                                                  value={currentBonusNote}
                                                  onChange={(e) => setReviewBonusNoteMap(prev => ({ ...prev, [rid]: e.target.value }))}
                                                  className="min-w-[180px] px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px]"
                                                />
                                              </div>
                                              <button
                                                type="button"
                                                disabled={isSavingReviewResultId === rid}
                                                onClick={() => handleSaveStudentReviewAndBonus(savedResult, trainee)}
                                                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer"
                                              >
                                                <CheckCircle2 className="w-4 h-4" />
                                                <span>
                                                  {isSavingReviewResultId === rid
                                                    ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø­ÙØ¸ ÙˆØ§Ù„ØªØ­Ø¯ÙŠØ«...'
                                                    : 'Ø­ÙØ¸ ÙˆØªØ­Ø¯ÙŠØ« ÙˆØ±Ù‚Ø© Ø§Ù„Ø·Ø§Ù„Ø¨ ÙÙˆØ±Ø§Ù‹'}
                                                </span>
                                              </button>
                                            </div>
                                          </div>
                                        </td>
                                      </tr>
                                    );
                                  })()}
                                </React.Fragment>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>

                    {/* Sticky Save Bar + Batch PDF Print Controls */}
                    <div className="p-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        ðŸ’¡ Ø¨Ø¹Ø¯ Ø­ÙØ¸ Ø§Ù„Ø¯Ø±Ø¬Ø§ØªØŒ ÙŠÙ…ÙƒÙ†Ùƒ Ø·Ø¨Ø§Ø¹Ø© Ø´Ù‡Ø§Ø¯Ø§Øª Ø§Ù„Ø£ÙˆØ§Ø¦Ù„ Ø£Ùˆ ÙƒÙ„ Ø§Ù„Ù†Ø§Ø¬Ø­ÙŠÙ† ÙÙŠ Ù…Ù„Ù PDF ÙˆØ§Ø­Ø¯ Ù…Ø¨Ø§Ø´Ø±Ø©.
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={batchCertTheme}
                          onChange={(e) => setBatchCertTheme(e.target.value as CertificateThemeId)}
                          className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
                          title="Ø§Ø®ØªØ± ØªØµÙ…ÙŠÙ… Ø§Ù„Ø´Ù‡Ø§Ø¯Ø© Ù„Ù„Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„Ø¬Ù…Ø§Ø¹ÙŠØ©"
                        >
                          {(Object.values(CERTIFICATE_LIGHT_THEMES)).map(th => (
                            <option key={th.id} value={th.id}>{th.shortLabel}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setTopPrintModalPreset('top_only')}
                          className="px-3.5 py-2.5 bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-105 text-slate-950 font-black text-xs rounded-2xl shadow flex items-center gap-1.5 cursor-pointer"
                          title="Ø§Ø®ØªÙŠØ§Ø± Ø£Ø³Ù…Ø§Ø¡ Ø§Ù„Ø£ÙˆØ§Ø¦Ù„ Ù„Ø·Ø¨Ø§Ø¹Ø© Ø´Ù‡Ø§Ø¯Ø§ØªÙ‡Ù… Ø£Ùˆ Ù„ÙˆØ­Ø© Ø§Ù„Ø´Ø±Ù"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„Ø£ÙˆØ§Ø¦Ù„ (PDF) ðŸ¥‡</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setTopPrintModalPreset('top_three')}
                          className="px-3 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs rounded-2xl shadow flex items-center gap-1.5 cursor-pointer"
                          title="Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ø«Ù„Ø§Ø«Ø© Ø§Ù„Ø£ÙˆØ§Ø¦Ù„ Ù„Ù„Ø·Ø¨Ø§Ø¹Ø©"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Ø§Ù„Ø«Ù„Ø§Ø«Ø© Ø§Ù„Ø£ÙˆØ§Ø¦Ù„ ðŸ†</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsPassingRosterModalOpen(true)}
                          className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-black text-xs rounded-2xl shadow flex items-center gap-1.5 cursor-pointer"
                          title="ÙØªØ­ ÙƒØ´Ù Ø§Ù„Ù†Ø§Ø¬Ø­ÙŠÙ† Ù…Ø¹ Ø§Ù„ØªÙ‚ÙŠÙŠÙ… Ø§Ù„Ø´Ø®ØµÙŠ ÙˆØ¥Ø±Ø³Ø§Ù„Ù‡ Ù„Ù„Ø·Ù„Ø§Ø¨"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>ÙƒØ´Ù Ø§Ù„Ù†Ø§Ø¬Ø­ÙŠÙ† ÙˆØ§Ù„ØªÙ‚ÙŠÙŠÙ…Ø§Øª ðŸ“‹</span>
                        </button>
                        {inlineAutosaveState === 'saving' && (
                          <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                            Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø­ÙØ¸ Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ...
                          </span>
                        )}
                        {inlineAutosaveState === 'saved' && (
                          <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                            ØªÙ… Ø§Ù„Ø­ÙØ¸ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ âœ“{inlineAutosaveTime ? ` (${inlineAutosaveTime})` : ''}
                          </span>
                        )}
                        {inlineAutosaveState === 'error' && (
                          <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                            ØªØ¹Ø°Ø± Ø§Ù„Ø­ÙØ¸ Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ â€” Ø§Ø¶ØºØ· Ø­ÙØ¸
                          </span>
                        )}
                        <button
                          type="button"
                          disabled={isSavingInlineGrades}
                          onClick={() => handleSaveInlineExamGrades({ silent: false })}
                          className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs rounded-2xl shadow-lg shadow-emerald-600/20 flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                        >
                          <Save className="w-4 h-4" />
                          <span>{isSavingInlineGrades ? 'Ø¬Ø§Ø±ÙŠ Ø­ÙØ¸ ÙˆÙ…Ø²Ø§Ù…Ù†Ø© Ø§Ù„Ø¯Ø±Ø¬Ø§Øª...' : 'ðŸ’¾ Ø­ÙØ¸ Ø§Ù„ØªØ¹Ø¯ÙŠÙ„Ø§Øª ÙˆØ§Ù„Ø¯Ø±Ø¬Ø§Øª Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø©'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      {/* 1. Smart Whiteboard */}
      {isWhiteboardOpen && (
        <SmartWhiteboardModal
          isOpen={isWhiteboardOpen}
          onClose={() => {
            setIsWhiteboardOpen(false);
            api.stopScreenBroadcast().catch(() => {});
          }}
        />
      )}

      {/* 2. All In One AI Lesson Plan Pack */}
      {isAllInOneModalOpen && (
        <AllInOneLessonPlanModal
          isOpen={isAllInOneModalOpen}
          onClose={() => setIsAllInOneModalOpen(false)}
          activeBranchId={activeBranchId}
          courses={courses}
          groups={groups}
          trainers={trainers}
          onPlanGenerated={(plan) => {
            showToast('ØªÙ… ØªÙˆÙ„ÙŠØ¯ Ø­Ø²Ù…Ø© Ø§Ù„Ø¯Ø±Ø³ Ø¨Ù†Ø¬Ø§Ø­! ðŸª„', 'success');
          }}
        />
      )}

      {/* 3. Celebration Overlay */}
      {celebrationOverlay.active && (
        <CelebrationBalloonsOverlay
          active={celebrationOverlay.active}
          title={celebrationOverlay.title}
          pointsBadge={celebrationOverlay.pointsBadge}
          subtitle={celebrationOverlay.subtitle}
          onComplete={() => setCelebrationOverlay({ active: false })}
        />
      )}

      {/* 4. Manual / Exceptional Check-in Modal */}
      {isManualCheckinModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-6 shadow-2xl relative space-y-5 text-right font-sans" dir="rtl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 rounded-xl border border-amber-200">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    ØªØ³Ø¬ÙŠÙ„ Ø­Ø¶ÙˆØ± ÙŠØ¯ÙˆÙŠ / Ø§Ø³ØªØ«Ù†Ø§Ø¦ÙŠ
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Ø±ØµØ¯ Ø­Ø¶ÙˆØ± Ø£ÙŠ Ø·Ø§Ù„Ø¨ ØªØ¹Ø°Ø± Ù…Ø³Ø­Ù‡ Ø¢Ù„ÙŠØ§Ù‹ Ø£Ùˆ Ø­Ø¶Ø± ÙÙŠ Ù…ÙˆØ¹Ø¯ Ø¨Ø¯ÙŠÙ„
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsManualCheckinModalOpen(false)}
                className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveManualCheckin} className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Ø§Ø®ØªØ± Ø§Ù„Ù…ØªØ¯Ø±Ø¨:
                  </label>
                  {effectiveGroup && (
                    <button
                      type="button"
                      onClick={() => setManualShowAllStudents((v) => !v)}
                      className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      {manualShowAllStudents ? `Ø·Ù„Ø§Ø¨ ${effectiveGroup.name} ÙÙ‚Ø·` : 'Ø¥Ø¸Ù‡Ø§Ø± Ø·Ù„Ø§Ø¨ Ù…Ù† Ù…Ø¬Ù…ÙˆØ¹Ø§Øª Ø£Ø®Ø±Ù‰'}
                    </button>
                  )}
                </div>
                <select
                  value={manualTraineeId}
                  onChange={(e) => setManualTraineeId(e.target.value)}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl p-2.5 text-xs font-black focus:outline-none focus:ring-2 focus:ring-amber-500"
                  required
                >
                  <option value="">
                    {effectiveGroup && !manualShowAllStudents
                      ? `-- Ø§Ø®ØªØ± Ù…Ù† ${effectiveGroup.name} (${currentGroupTrainees.length}) --`
                      : `-- Ø§Ø®ØªØ± Ø§Ù„Ù…ØªØ¯Ø±Ø¨ (${trainees.length}) --`}
                  </option>
                  {((effectiveGroup && !manualShowAllStudents) ? currentGroupTrainees : trainees).map(t => (
                    <option key={t.id} value={t.id}>
                      {t.fullName || t.name} ({t.code || 'Ø¨Ø¯ÙˆÙ† ÙƒÙˆØ¯'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    ØªØ§Ø±ÙŠØ® Ø§Ù„Ø¬Ù„Ø³Ø©:
                  </label>
                  <input
                    type="date"
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl p-2 text-xs font-bold focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Ø±Ù‚Ù… Ø¬Ù‡Ø§Ø² Ø§Ù„Ù…Ø¹Ù…Ù„ (Ø§Ø®ØªÙŠØ§Ø±ÙŠ):
                  </label>
                  <input
                    type="text"
                    placeholder="Ù…Ø«Ø§Ù„: 07"
                    value={manualPc}
                    onChange={(e) => setManualPc(e.target.value)}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl p-2 text-xs font-mono font-bold focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Ø­Ø§Ù„Ø© Ø§Ù„Ø­Ø¶ÙˆØ±:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setManualStatus('present')}
                    className={`py-2 text-xs font-black rounded-xl border transition-all active:scale-95 cursor-pointer ${
                      manualStatus === 'present'
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-sm shadow-emerald-600/25 ring-2 ring-emerald-400/40'
                        : 'bg-emerald-50/90 hover:bg-emerald-100 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300 border-emerald-200/90 dark:border-emerald-700/50'
                    }`}
                  >
                    âœ“ Ø­Ø§Ø¶Ø±
                  </button>
                  <button
                    type="button"
                    onClick={() => setManualStatus('late')}
                    className={`py-2 text-xs font-black rounded-xl border transition-all active:scale-95 cursor-pointer ${
                      manualStatus === 'late'
                        ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-500 shadow-sm shadow-amber-500/25 ring-2 ring-amber-300/50'
                        : 'bg-amber-50/90 hover:bg-amber-100 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300 border-amber-200/90 dark:border-amber-700/50'
                    }`}
                  >
                    â± Ù…ØªØ£Ø®Ø±
                  </button>
                  <button
                    type="button"
                    onClick={() => setManualStatus('excused')}
                    className={`py-2 text-xs font-black rounded-xl border transition-all active:scale-95 cursor-pointer ${
                      manualStatus === 'excused'
                        ? 'bg-sky-600 hover:bg-sky-700 text-white border-sky-600 shadow-sm shadow-sky-600/25 ring-2 ring-sky-400/40'
                        : 'bg-sky-50/90 hover:bg-sky-100 dark:bg-sky-950/35 text-sky-700 dark:text-sky-300 border-sky-200/90 dark:border-sky-700/50'
                    }`}
                  >
                    Ù…Ø³ØªØ£Ø°Ù†
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Ù…Ù„Ø§Ø­Ø¸Ø§Øª Ø£Ùˆ Ø³Ø¨Ø¨ Ø§Ù„ØªØ³Ø¬ÙŠÙ„ Ø§Ù„ÙŠØ¯ÙˆÙŠ:
                </label>
                <input
                  type="text"
                  placeholder="Ù…Ø«Ø§Ù„: Ù†Ø³ÙŠ Ø§Ù„ÙƒØ§Ø±Ù†ÙŠÙ‡ Ø§Ù„Ø°ÙƒÙŠ / Ø­Ø¶Ø± ØªØ¹ÙˆÙŠØ¶ Ø­ØµØ© Ø³Ø§Ø¨Ù‚Ø©..."
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl p-2.5 text-xs focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsManualCheckinModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Ø¥Ù„ØºØ§Ø¡
                </button>
                <button
                  type="submit"
                  disabled={isSavingManual}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl text-xs shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  {isSavingManual ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø­ÙØ¸...' : 'ØªØ£ÙƒÙŠØ¯ ÙˆØ­ÙØ¸ Ø§Ù„Ø­Ø¶ÙˆØ± âœ…'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Session Ceremony & Podium Modal */}
      {isCeremonyModalOpen && (
        <SessionCeremonyModal
          trainees={trainees}
          groups={groups}
          initialGroupId={effectiveGroup?.id || scheduleMatch.group?.id || branchGroups[0]?.id || undefined}
          initialAttendeesOnly={true}
          onClose={() => setIsCeremonyModalOpen(false)}
          onAwardBonus={(traineeId, points, reason) => {
            api.addPoints({ traineeId, points, reason }).catch(console.error);
            loadData();
          }}
        />
      )}

      {/* Curriculum Plan & Syllabus Distribution Modal */}
      <CurriculumPlanModal
        isOpen={showCurriculumPlanModal}
        onClose={() => setShowCurriculumPlanModal(false)}
        courses={courses}
        groups={groups}
        initialCourseId={effectiveGroup?.courseId || activeCourseForLab?.id}
        initialGroupId={effectiveGroup?.id}
      />

      {/* Smart Fortune Wheel Studio Modal */}
      <SmartFortuneWheelModal
        isOpen={isFortuneWheelOpen}
        onClose={() => setIsFortuneWheelOpen(false)}
        trainees={trainees}
        groups={groups}
        labSchedules={labSchedules}
        devices={devices}
        connectedStudents={liveConnectedStudents}
        attendanceMap={attendanceMap}
        attendanceDetails={attendanceDetails}
        activeBranchId={activeBranchId}
        selectedGroupId={selectedGroupId}
        onSelectGroupId={(gid) => setSelectedGroupId(gid)}
        onToggleAttendance={(tId, nextStatus) => handleStatusChange(tId, nextStatus)}
        onAwardPoints={(trainee, pts, reason) => handleAwardPoints(trainee, pts, reason)}
      />

      {/* Custom Points & Custom Message Modal */}
      {customPointsTarget && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          dir="rtl"
          onClick={() => setCustomPointsTarget(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <span>â­ Ù…Ù†Ø­ Ù†Ù‚Ø§Ø· Ù…Ø®ØµØµØ©</span>
                </h3>
                <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                  {customPointsTarget.fullName} {customPointsTarget.code ? `(${customPointsTarget.code})` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCustomPointsTarget(null)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const num = Number(customPointsValue);
                if (!num || isNaN(num)) return;
                const finalReason = customPointsReason.trim() || (num > 0 ? 'ØªÙ…ÙŠØ² ÙˆØªÙÙˆÙ‚ Ù…Ø®ØµØµ Ø¨Ø§Ù„Ø­ØµØ©' : 'Ù…Ù„Ø§Ø­Ø¸Ø© Ø³Ù„ÙˆÙƒÙŠØ© / Ø§Ù†Ø¶Ø¨Ø§Ø·');
                handleAwardPoints(customPointsTarget, num, finalReason);
                setCustomPointsTarget(null);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">
                  Ø¹Ø¯Ø¯ Ø§Ù„Ù†Ù‚Ø§Ø· (Ù…ÙˆØ¬Ø¨ Ù„Ù„Ù…Ù†Ø­ Ø£Ùˆ Ø³Ø§Ù„Ø¨ Ù„Ù„Ø®ØµÙ…)
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {[2, 3, 5, 10, 15, 20, 30, 50, -5].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCustomPointsValue(String(preset))}
                      className={`px-2.5 py-1 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                        Number(customPointsValue) === preset
                          ? preset > 0
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-rose-600 text-white border-rose-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                      }`}
                    >
                      {preset > 0 ? `+${preset}` : preset}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  required
                  value={customPointsValue}
                  onChange={(e) => setCustomPointsValue(e.target.value)}
                  placeholder="Ø£Ø¯Ø®Ù„ Ø¹Ø¯Ø¯ Ø§Ù„Ù†Ù‚Ø§Ø·..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-2.5 text-center text-lg font-black text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">
                  Ø¬Ù…Ù„Ø© ØªØ´Ø¬ÙŠØ¹ÙŠØ© Ø£Ùˆ Ø³Ø¨Ø¨ Ø§Ù„Ù…Ù†Ø­ (ØªØ¸Ù‡Ø± Ù„Ù„Ø·Ø§Ù„Ø¨ ÙˆÙˆÙ„ÙŠ Ø§Ù„Ø£Ù…Ø±)
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {[
                    'Ø¥Ø¬Ø§Ø¨Ø© Ø¹Ø¨Ù‚Ø±ÙŠØ© ÙˆØ³Ø±ÙŠØ¹Ø© ðŸ’¡',
                    'Ø£Ø³Ø±Ø¹ Ø¨Ø·Ù„ ÙÙŠ Ø§Ù„ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„Ø¹Ù…Ù„ÙŠ âš¡',
                    'Ù…Ø³Ø§Ø¹Ø¯Ø© Ø²Ù…Ù„Ø§Ø¦Ù‡ ÙˆØ±ÙˆØ­ Ø§Ù„ÙØ±ÙŠÙ‚ ðŸ¤',
                    'Ø§Ù†Ø¶Ø¨Ø§Ø· ÙˆØªØ±ÙƒÙŠØ² Ù…Ø«Ø§Ù„ÙŠ ðŸŽ¯',
                    'ÙˆØ§Ø¬Ø¨ Ù…ÙƒØªÙ…Ù„ ÙˆÙ…Ù†Ø¸Ù… ðŸ“˜'
                  ].map((phrase) => (
                    <button
                      key={phrase}
                      type="button"
                      onClick={() => setCustomPointsReason(phrase)}
                      className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-indigo-50/80 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-500/30 cursor-pointer"
                    >
                      {phrase}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  autoFocus
                  value={customPointsReason}
                  onChange={(e) => setCustomPointsReason(e.target.value)}
                  placeholder="Ø§ÙƒØªØ¨ Ø£ÙŠ Ø¬Ù…Ù„Ø© Ø£Ùˆ Ø³Ø¨Ø¨ Ù…Ø®ØµØµ Ù„Ù„Ø·Ø§Ù„Ø¨..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCustomPointsTarget(null)}
                  className="flex-1 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
                >
                  Ø¥Ù„ØºØ§Ø¡
                </button>
                <button
                  type="submit"
                  className="flex-[2] py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-black shadow-lg shadow-indigo-500/20 cursor-pointer"
                >
                  ØªØ£ÙƒÙŠØ¯ ÙˆÙ…Ù†Ø­ Ø§Ù„Ù†Ù‚Ø§Ø· â­
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Exam Hub Modals */}
      <GroupManualGradeModal
        isOpen={isManualGradeModalOpen}
        onClose={() => {
          setIsManualGradeModalOpen(false);
          setManualGradeTargetExamId(undefined);
        }}
        courses={courses}
        groups={groups}
        trainees={trainees}
        exams={examsList}
        initialCourseId={effectiveGroup?.courseId || selectedExamObj?.courseId}
        initialGroupId={effectiveGroup?.id || selectedExamObj?.groupId}
        initialExamId={manualGradeTargetExamId}
        onGradesSaved={async (savedExamId) => {
          await loadExamsList();
          if (savedExamId) {
            setSelectedExamId(savedExamId);
            await loadSelectedExamResults(savedExamId);
          }
        }}
        onIssueCertificate={(traineeObj, examInfo) => {
          const gObj = groups.find((g) => g.id === (traineeObj.groupId || effectiveGroup?.id));
          const trObj = trainers.find((tr) => tr.id === gObj?.trainerId);
          const wording = buildExamCertificateText({
            examTitle: examInfo.title,
            score: examInfo.score,
            totalMarks: examInfo.totalMarks,
            rank: examInfo.rank,
            courseName: examInfo.courseName
          });
          setExamCertInitialData({
            traineeId: traineeObj.id,
            traineeName: traineeObj.fullName || traineeObj.name,
            traineeCode: traineeObj.code,
            traineePhoto: getResolvedTraineePhoto(traineeObj) || traineeObj.photoUrl,
            traineePhone: traineeObj.phone,
            courseId: traineeObj.courseId || effectiveGroup?.courseId,
            courseName: examInfo.courseName,
            groupId: gObj?.id || effectiveGroup?.id,
            groupName: gObj?.name || examInfo.groupName || '',
            lectureTitle: `${examInfo.title} (${examInfo.score}/${examInfo.totalMarks})`,
            lectureDate: selectedExamObj?.examDate || new Date().toISOString().split('T')[0],
            points: wording.points,
            awardTitle: wording.awardTitle,
            customPraise: wording.customPraise,
            trainerName: trObj?.name || trainerScope?.trainer.name || 'Ø§Ù„Ù…Ø­Ø§Ø¶Ø± Ø§Ù„Ù…Ø´Ø±Ù',
            hallName: gObj?.hallName || 'Ù…Ø¹Ù…Ù„ Ø³Ù†ØªØ± Ø§Ù„Ù†Ø¬Ø§Ø­'
          });
          setIsExamCertModalOpen(true);
        }}
      />

      {isNagahHootModalOpen && (() => {
        const ctxText = `${effectiveGroup?.name || ''} ${activeCourseForLab?.name || ''} ${activeCourseForLab?.title || ''} ${activeCourseForLab?.code || ''}`;
        const detectedGrade = detectCurriculumGradeKey(ctxText);
        const isArabicTrack = /-a\b|Ø¹Ø±Ø¨ÙŠ|Ù…Ù†Ù‡Ø¬\s*Ø¹Ø±Ø¨ÙŠ|arabic/i.test(ctxText);
        return (
          <div
            data-no-autofit="true"
            className="fixed inset-0 z-[95] bg-slate-100 dark:bg-slate-950 h-[100dvh] w-screen overflow-hidden p-0 flex items-stretch justify-stretch"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                closeNagahHootSilently();
                setNagahHootInitialBook(null);
                setIsNagahHootModalOpen(false);
              }
            }}
          >
            <div
              data-no-autofit="true"
              className="w-full max-w-none h-[100dvh] min-h-0 overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <KahootStudio
                trainerName={scopedTrainer?.name || user?.name || 'Ø§Ù„Ù…Ø­Ø§Ø¶Ø± Ø§Ù„Ù…Ø´Ø±Ù'}
                groups={groups}
                courses={courses}
                trainees={currentGroupTrainees}
                connectedLabStudents={onlineLabDevices.map((d: any) => ({
                  studentCode: String(d.currentTraineeCode || d.currentTraineeId || '').trim().toUpperCase(),
                  studentName: String(d.currentTraineeName || d.currentTraineeCode || 'Ø·Ø§Ù„Ø¨').trim(),
                  latencyMs: typeof d.latencyMs === 'number' ? d.latencyMs : undefined,
                  wsOnline: Boolean(d.wsOnline)
                })).filter((s: any) => Boolean(s.studentCode))}
                sessionContext={{
                  gradeKey: detectedGrade.gradeKey,
                  gradeLabel: detectedGrade.gradeLabel,
                  track: isArabicTrack ? 'arabic' : 'languages',
                  courseId: activeCourseForLab?.id || effectiveGroup?.courseId,
                  courseName: activeCourseForLab?.name || effectiveGroup?.courseName,
                  groupId: effectiveGroup?.id,
                  groupName: effectiveGroup?.name,
                  branchId: effectiveGroup?.branchId || activeBranchId || 'global'
                }}
                onShowToast={showToast}
                onAwardPoints={async (traineeId, pts, reason) => {
                  try {
                    if (!isTrainerScoped && addPointsOptimistic) {
                      await addPointsOptimistic([traineeId], pts, reason);
                    } else {
                      await api.addPoints({ traineeIds: [traineeId], points: pts, reason });
                    }
                  } catch (err) {
                    console.warn('NagahHoot award points fallback:', err);
                  }
                }}
                initialBookFile={nagahHootInitialBook}
                onClose={() => {
                  closeNagahHootSilently();
                  setNagahHootInitialBook(null);
                  setIsNagahHootModalOpen(false);
                }}
              />
            </div>
          </div>
        );
      })()}

      <AIExamUploadModal
        isOpen={isAIExamUploadModalOpen}
        onClose={() => setIsAIExamUploadModalOpen(false)}
        courses={courses}
        groups={groups}
        initialCourseId={effectiveGroup?.courseId}
        initialGroupId={effectiveGroup?.id}
        onExamCreated={async (newExam) => {
          if (newExam?.id) {
            setExamsList((prev) => [newExam, ...prev.filter((e) => e.id !== newExam.id)]);
            setPinnedExamIds((prev) => (prev.includes(newExam.id) ? prev : [newExam.id, ...prev]));
            setSelectedExamId(newExam.id);
            setIsSavedExamsDrawerOpen(false);
          }
          await loadExamsList();
          if (newExam?.id) {
            await loadSelectedExamResults(newExam.id);
          }
        }}
        onBroadcastToLab={(exam) => handleBroadcastExamToLab(exam)}
      />

      <QuestionBankExamModal
        isOpen={isQuestionBankExamModalOpen}
        onClose={() => setIsQuestionBankExamModalOpen(false)}
        courses={courses}
        groups={groups}
        initialCourseId={effectiveGroup?.courseId}
        initialGroupId={effectiveGroup?.id}
        onOpenBookUpload={() => setIsAIExamUploadModalOpen(true)}
        onExamCreated={async (newExam) => {
          if (newExam?.id) {
            setExamsList((prev) => [newExam, ...prev.filter((e) => e.id !== newExam.id)]);
            setPinnedExamIds((prev) => (prev.includes(newExam.id) ? prev : [newExam.id, ...prev]));
            setSelectedExamId(newExam.id);
            setIsSavedExamsDrawerOpen(false);
          }
          await loadExamsList();
          if (newExam?.id) {
            await loadSelectedExamResults(newExam.id);
          }
        }}
        onBroadcastToLab={(exam) => handleBroadcastExamToLab(exam)}
      />

      {isQuickCreateExamOpen && (
        <div
          className="fixed inset-0 z-[130] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          dir="rtl"
          onClick={() => setIsQuickCreateExamOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-l from-rose-600 to-indigo-600 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <FileCheck2 className="w-5 h-5" />
                <h3 className="text-sm sm:text-base font-black">Ø¥Ø¶Ø§ÙØ© Ø§Ø®ØªØ¨Ø§Ø± Ø¬Ø¯ÙŠØ¯ ÙÙŠ ØªØ¨ÙˆÙŠØ¨ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsQuickCreateExamOpen(false)}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-black text-slate-700 dark:text-slate-200 mb-1">Ø§Ø³Ù… Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± *</label>
                <input
                  type="text"
                  value={quickCreateTitle}
                  onChange={(e) => setQuickCreateTitle(e.target.value)}
                  placeholder={`Ù…Ø«Ø§Ù„: Ø§Ø®ØªØ¨Ø§Ø± ØªÙ‚ÙŠÙŠÙ… ${effectiveGroup?.name || 'Ø§Ù„Ù…Ø¹Ù…Ù„'}`}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø©</label>
                  <select
                    value={quickCreateGroupId}
                    onChange={(e) => {
                      const gid = e.target.value;
                      setQuickCreateGroupId(gid);
                      const grp = groups.find((g) => g.id === gid);
                      if (grp?.courseId) setQuickCreateCourseId(grp.courseId);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold"
                  >
                    <option value="">ÙƒÙ„ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø§Øª</option>
                    {buildStructuredGroupOptgroups(groups, courses).map((sec) => (
                      <optgroup key={sec.key} label={`â”€â”€ ${sec.label} â”€â”€`}>
                        {sec.groups.map((g) => (
                          <option key={g.id} value={g.id}>{g.name}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Ø§Ù„Ù…Ø§Ø¯Ø© / Ø§Ù„Ø¯ÙˆØ±Ø©</label>
                  <select
                    value={quickCreateCourseId}
                    onChange={(e) => setQuickCreateCourseId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Ø§Ù„Ù…Ø¯Ø© (Ø¯Ù‚ÙŠÙ‚Ø©)</label>
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={quickCreateDuration}
                    onChange={(e) => setQuickCreateDuration(Math.max(5, Number(e.target.value) || 20))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Ø¯Ø±Ø¬Ø© Ø§Ù„Ù†Ø¬Ø§Ø­ %</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={quickCreatePassingMarks}
                    onChange={(e) => setQuickCreatePassingMarks(Math.max(1, Number(e.target.value) || 50))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Ù„ØºØ© Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±</label>
                  <select
                    value={quickCreateLanguage}
                    onChange={(e) => setQuickCreateLanguage(e.target.value === 'en' ? 'en' : 'ar')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold"
                  >
                    <option value="ar">Ø¹Ø±Ø¨ÙŠ</option>
                    <option value="en">Ù„ØºØ§Øª (Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠ)</option>
                  </select>
                </div>
              </div>
              <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsQuickCreateExamOpen(false);
                    setIsAIExamUploadModalOpen(true);
                  }}
                  className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-black cursor-pointer flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Ø£Ùˆ Ø§Ø³ØªØ®Ø±Ø§Ø¬ Ù…Ù† ÙƒØªØ§Ø¨ PDF (ØµÙØ­Ø§Øª Ù…Ø­Ø¯Ø¯Ø©)</span>
                </button>
                <button
                  type="button"
                  disabled={isQuickCreatingExam}
                  onClick={async () => {
                    const resolvedTitle = quickCreateTitle.trim() || `Ø§Ø®ØªØ¨Ø§Ø± ${effectiveGroup?.name || 'Ø¬Ø¯ÙŠØ¯'} â€” ${new Date().toLocaleDateString('ar-EG')}`;
                    setIsQuickCreatingExam(true);
                    try {
                      const res = await api.createFullExam({
                        exam: {
                          title: resolvedTitle,
                          courseId: quickCreateCourseId || courses[0]?.id || '',
                          groupId: quickCreateGroupId || undefined,
                          trainerId: activeConductor?.id || scopedTrainer?.id,
                          branchId: effectiveGroup?.branchId || activeBranchId,
                          examDate: new Date().toISOString().split('T')[0],
                          durationMinutes: quickCreateDuration,
                          totalMarks: 100,
                          passingMarks: quickCreatePassingMarks,
                          language: quickCreateLanguage,
                          status: 'ongoing',
                          isPublished: true
                        } as any,
                        questions: []
                      });
                      const createdExam = (res as any)?.exam;
                      if (createdExam?.id) {
                        setExamsList((prev) => [createdExam, ...prev.filter((e) => e.id !== createdExam.id)]);
                        setPinnedExamIds((prev) => (prev.includes(createdExam.id) ? prev : [createdExam.id, ...prev]));
                        setSelectedExamId(createdExam.id);
                        setIsSavedExamsDrawerOpen(false);
                        setIsQuickCreateExamOpen(false);
                        setQuestionsEditorExam(createdExam);
                        showToast(`ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± "${createdExam.title}" ÙˆØ¥Ø¶Ø§ÙØªÙ‡ Ù„Ù„Ù‚Ø§Ø¦Ù…Ø© â€” Ø£Ø¶Ù Ø§Ù„Ø£Ø³Ø¦Ù„Ø© Ø§Ù„Ø¢Ù† âœ…`, 'success');
                        await loadExamsList();
                      } else {
                        showToast('ØªØ¹Ø°Ø± Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±', 'error');
                      }
                    } catch (err: any) {
                      showToast(err?.message || 'Ø­Ø¯Ø« Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±', 'error');
                    } finally {
                      setIsQuickCreatingExam(false);
                    }
                  }}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black cursor-pointer disabled:opacity-60 flex items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isQuickCreatingExam ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø¥Ù†Ø´Ø§Ø¡...' : 'Ø¥Ù†Ø´Ø§Ø¡ ÙˆØ¥Ø¶Ø§ÙØ© Ø§Ù„Ø£Ø³Ø¦Ù„Ø©'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {questionsEditorExam && (
        <ExamQuestionsEditorModal
          exam={questionsEditorExam}
          isOpen={Boolean(questionsEditorExam)}
          onClose={() => setQuestionsEditorExam(null)}
          onQuestionsUpdated={async () => {
            await loadExamsList();
          }}
          onLaunchStudentPreview={(ex) => {
            setQuestionsEditorExam(null);
            setPreviewExamId(ex.id);
          }}
          showToast={showToast}
        />
      )}

      {isExamCertModalOpen && (
        <LectureExcellenceCertificateModal
          isOpen={isExamCertModalOpen}
          onClose={() => setIsExamCertModalOpen(false)}
          initialData={examCertInitialData}
          onCertificateIssued={() => {
            showToast('ØªÙ… Ø¥ØµØ¯Ø§Ø± ÙˆØ­ÙØ¸ Ø§Ù„Ø´Ù‡Ø§Ø¯Ø© Ø¨Ù†Ø¬Ø§Ø­ ðŸŽ“âœ¨', 'success');
          }}
        />
      )}

      {previewExamId && (
        <div className="fixed inset-0 z-[90] bg-slate-950 overflow-y-auto">
          <PublicInteractiveExamView
            directExamId={previewExamId}
            isPreviewMode={true}
            onBack={() => setPreviewExamId(null)}
          />
        </div>
      )}

      {modalReviewTarget && selectedExamObj && (
        <EditStudentExamResultModal
          isOpen={Boolean(modalReviewTarget)}
          result={modalReviewTarget.result}
          exam={selectedExamObj}
          trainee={modalReviewTarget.trainee}
          onClose={() => setModalReviewTarget(null)}
          onResultUpdated={(updatedResult) => {
            const tr = modalReviewTarget.trainee;
            dirtyInlineTraineeIdsRef.current.delete(tr.id);
            setSelectedExamResults((prev) => {
              const idx = prev.findIndex((r) => r.id === updatedResult.id || r.traineeId === tr.id);
              if (idx >= 0) {
                return prev.map((r, i) => (i === idx ? ({ ...r, ...updatedResult } as RichExamResult) : r));
              }
              return [updatedResult as RichExamResult, ...prev];
            });
            setInlineDraftScores((prev) => ({
              ...prev,
              [tr.id]: {
                score: String(updatedResult.score ?? ''),
                attendanceStatus: (updatedResult as any).attendanceStatus || 'present',
                notes: updatedResult.notes || ''
              }
            }));
            loadSelectedExamResults(selectedExamObj.id);
          }}
        />
      )}

      {topPrintModalPreset && selectedExamObj && (() => {
        const totalM = Number(selectedExamObj.totalMarks) || 100;
        const passM = Number(selectedExamObj.passingMarks) || Math.ceil(totalM * 0.5);
        const groupObj = groups.find((g) => g.id === (selectedExamObj.groupId || effectiveGroup?.id));
        const courseObj = courses.find((c) => c.id === (selectedExamObj.courseId || groupObj?.courseId));
        const trainerObj = trainers.find((tr) => tr.id === (selectedExamObj.trainerId || groupObj?.trainerId));
        const candidates: SelectableTopCandidate[] = examRosterRows
          .map(({ trainee, savedResult }) => {
            const draft = inlineDraftScores[trainee.id];
            if (draft?.attendanceStatus === 'absent') return null;
            const rawStr =
              draft && draft.score !== ''
                ? String(draft.score).trim()
                : savedResult && savedResult.attendanceStatus !== 'absent' && savedResult.score !== undefined && savedResult.score !== null
                ? String(savedResult.score).trim()
                : '';
            const sc = Number(rawStr);
            if (rawStr === '' || isNaN(sc)) return null;
            const pct = Math.round((sc / Math.max(totalM, 1)) * 100);
            const gTr = groups.find((g) => g.id === (trainee.groupId || selectedExamObj.groupId || effectiveGroup?.id));
            const cTr = courses.find((c) => c.id === (trainee.courseId || selectedExamObj.courseId || gTr?.courseId));
            const trObj = trainers.find((t) => t.id === (cTr?.trainerId || gTr?.trainerId || selectedExamObj.trainerId));
            return {
              traineeId: trainee.id,
              traineeName: trainee.fullName || trainee.name,
              traineeCode: trainee.code,
              traineePhoto: getResolvedTraineePhoto(trainee) || trainee.photoUrl || '',
              score: sc,
              totalMarks: totalM,
              percentage: pct,
              rank: examStatsAndRanks.rankMap[trainee.id] || 999,
              rating: sc >= passM ? (pct >= 90 ? 'Ù…Ù…ØªØ§Ø²' : pct >= 80 ? 'Ø¬ÙŠØ¯ Ø¬Ø¯Ø§Ù‹' : pct >= 65 ? 'Ø¬ÙŠØ¯' : 'Ù…Ù‚Ø¨ÙˆÙ„') : 'Ø±Ø§Ø³Ø¨',
              groupId: gTr?.id,
              groupName: gTr?.name || '',
              courseId: cTr?.id || selectedExamObj.courseId,
              courseName: cTr?.name || selectedExamObj.courseName || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©',
              trainerName: trObj?.name || trainerScope?.trainer.name || 'Ø§Ù„Ù…Ø­Ø§Ø¶Ø± Ø§Ù„Ù…Ø´Ø±Ù',
              branchId: trainee.branchId || activeBranchId || 'branch-1'
            } as SelectableTopCandidate;
          })
          .filter(Boolean) as SelectableTopCandidate[];

        return (
          <SelectTopStudentsPrintModal
            isOpen={Boolean(topPrintModalPreset)}
            onClose={() => setTopPrintModalPreset(null)}
            examTitle={selectedExamObj.title}
            examDate={selectedExamObj.examDate || new Date().toISOString().split('T')[0]}
            totalMarks={totalM}
            passingMarks={passM}
            courseName={courseObj?.name || selectedExamObj.courseName || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©'}
            groupName={groupObj?.name || selectedExamObj.groupName || ''}
            trainerName={trainerObj?.name || trainerScope?.trainer.name || 'Ø§Ù„Ù…Ø­Ø§Ø¶Ø± Ø§Ù„Ù…Ø´Ø±Ù'}
            managerName={settings?.managerName || 'Ø¯. Ù…Ø­Ù…Ø¯ Ø±Ù…Ø¶Ø§Ù† Ø¨Ø®ÙŠØª'}
            logoUrl={settings?.logoUrl}
            signatureImageUrl={settings?.signatureImageUrl}
            trainerSignatureUrl={settings?.trainerSignatureUrl}
            whatsappGroupLink={groupObj?.whatsappGroupLink}
            candidates={candidates}
            initialPreset={topPrintModalPreset}
            defaultTheme={batchCertTheme}
            onNotify={(msg, tp) => showToast(msg, tp)}
          />
        );
      })()}

      {isPassingRosterModalOpen && selectedExamObj && (() => {
        const totalM = Number(selectedExamObj.totalMarks) || 100;
        const passM = Number(selectedExamObj.passingMarks) || Math.ceil(totalM * 0.5);
        const groupObj = groups.find((g) => g.id === (selectedExamObj.groupId || effectiveGroup?.id));
        const courseObj = courses.find((c) => c.id === (selectedExamObj.courseId || groupObj?.courseId));
        const trainerObj = trainers.find((tr) => tr.id === (selectedExamObj.trainerId || groupObj?.trainerId));
        const passingRows: PassingStudentRow[] = examRosterRows
          .map(({ trainee, savedResult }) => {
            const draft = inlineDraftScores[trainee.id];
            if (draft?.attendanceStatus === 'absent') return null;
            const rawStr =
              draft && draft.score !== ''
                ? String(draft.score).trim()
                : savedResult && savedResult.attendanceStatus !== 'absent' && savedResult.score !== undefined && savedResult.score !== null
                ? String(savedResult.score).trim()
                : '';
            const sc = Number(rawStr);
            if (rawStr === '' || isNaN(sc)) return null;
            const pct = Math.round((sc / Math.max(totalM, 1)) * 100);
            return {
              resultId: savedResult?.id,
              traineeId: trainee.id,
              traineeName: trainee.fullName || trainee.name,
              traineeCode: trainee.code,
              score: sc,
              totalMarks: totalM,
              percentage: pct,
              rank: examStatsAndRanks.rankMap[trainee.id] || 999,
              rating: sc >= passM ? (pct >= 90 ? 'Ù…Ù…ØªØ§Ø²' : pct >= 80 ? 'Ø¬ÙŠØ¯ Ø¬Ø¯Ø§Ù‹' : pct >= 65 ? 'Ø¬ÙŠØ¯' : 'Ù…Ù‚Ø¨ÙˆÙ„') : 'Ø±Ø§Ø³Ø¨',
              bonusMarks: Number((savedResult as any)?.bonusMarks || 0) || 0,
              notes: draft?.notes || savedResult?.notes || '',
              trainerEvaluation: String((savedResult as any)?.trainerEvaluation || ''),
              answerReview: (savedResult as any)?.answerReview
            } as PassingStudentRow;
          })
          .filter(Boolean) as PassingStudentRow[];

        return (
          <PassingRosterAndEvalModal
            isOpen={isPassingRosterModalOpen}
            onClose={() => setIsPassingRosterModalOpen(false)}
            examId={selectedExamObj.id}
            examTitle={selectedExamObj.title}
            examDate={selectedExamObj.examDate || new Date().toISOString().split('T')[0]}
            totalMarks={totalM}
            passingMarks={passM}
            courseName={courseObj?.name || selectedExamObj.courseName || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©'}
            groupName={groupObj?.name || selectedExamObj.groupName || ''}
            trainerName={trainerObj?.name || trainerScope?.trainer.name || 'Ø§Ù„Ù…Ø­Ø§Ø¶Ø± Ø§Ù„Ù…Ø´Ø±Ù'}
            centerName={settings?.centerName}
            logoUrl={settings?.logoUrl}
            students={passingRows}
            onPublished={() => loadSelectedExamResults(selectedExamObj.id)}
            onNotify={(msg, tp) => showToast(msg, tp)}
          />
        );
      })()}

      {/* One-Time NAGAH Local Folder Setup Modal (First Lab Open Only) */}
      {showNagahFolderSetupModal && (
        <div
          className="fixed inset-0 z-[140] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          dir="rtl"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 shadow-2xl space-y-4 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-500/20 flex items-center justify-center text-3xl">
              ðŸ“
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                ØªØ­Ø¯ÙŠØ¯ Ù…ÙƒØ§Ù† Ø­ÙØ¸ Ù…Ù„ÙØ§Øª Ø§Ù„Ù…Ø¹Ù…Ù„ (Ù…Ø±Ø© ÙˆØ§Ø­Ø¯Ø© ÙÙ‚Ø·)
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Ø§Ø®ØªØ± Ø£ÙŠ Ù‚Ø±Øµ Ø£Ùˆ Ù…Ø¬Ù„Ø¯ ØªÙØ¶Ù‘Ù„Ù‡ Ø¹Ù„Ù‰ Ø¬Ù‡Ø§Ø²Ùƒ (Ù…Ø«Ù„ Ù‚Ø±Øµ D Ø£Ùˆ Ø§Ù„Ù…Ø³ØªÙ†Ø¯Ø§Øª)ØŒ ÙˆØ³ÙŠÙ†Ø´Ø¦ Ø§Ù„Ø¨Ø±Ù†Ø§Ù…Ø¬ Ø¨Ø¯Ø§Ø®Ù„Ù‡ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ù…Ø¬Ù„Ø¯Ø§Ù‹ Ø¨Ø§Ø³Ù…{' '}
                <strong className="font-mono text-amber-600 dark:text-amber-400">NAGAH</strong> Ù„ÙŠØ­ÙØ¸ ÙÙŠÙ‡ ÙƒÙ„ Ø¨ÙŠØ§Ù†Ø§Øª ÙˆÙ…Ù„ÙØ§Øª Ø§Ù„Ù…Ø¹Ù…Ù„ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ø¨Ø¯ÙˆÙ† Ù…Ø§ ÙŠØ³Ø£Ù„Ùƒ Ù…Ø±Ø© ØªØ§Ù†ÙŠØ©.
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={async () => {
                  const res = await pickLaptopDirectory();
                  if (res.cancelled) return;
                  if (res.success) {
                    setShowNagahFolderSetupModal(false);
                    await refreshLaptopStatus();
                    showToast(`ØªÙ… ØªØ¬Ù‡ÙŠØ² ÙˆØ­ÙØ¸ Ù…Ø¬Ù„Ø¯ "${res.folderName}" Ø¨Ù†Ø¬Ø§Ø­ â€” Ø³ÙŠÙØ­ÙØ¸ ÙƒÙ„ Ø´ÙŠØ¡ ÙÙŠÙ‡ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹!`, 'success');
                  } else {
                    showToast(res.error || 'ØªØ¹Ø°Ø± Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ù…Ø¬Ù„Ø¯', 'error');
                  }
                }}
                className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm shadow-lg cursor-pointer"
              >
                Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ù…ÙƒØ§Ù† ÙˆØ¥Ù†Ø´Ø§Ø¡ Ù…Ø¬Ù„Ø¯ NAGAH
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.setItem('nagah_folder_setup_dismissed', 'true');
                  } catch {}
                  setShowNagahFolderSetupModal(false);
                }}
                className="w-full py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs cursor-pointer"
              >
                Ù„Ø§Ø­Ù‚Ø§Ù‹ (ÙŠÙ…ÙƒÙ†Ùƒ ØªØºÙŠÙŠØ±Ù‡ Ù…Ù† Ø²Ø± Ø§Ù„Ù…Ø¬Ù„Ø¯ ÙÙŠ Ø§Ù„Ù…Ø¹Ù…Ù„)
              </button>
            </div>
          </div>
        </div>
      )}
      <LabCacheAndQuotaModal
        isOpen={isLabMaintenanceOpen}
        onClose={() => setIsLabMaintenanceOpen(false)}
        wsConnected={trainerWsConnected}
        wsLatencyMs={trainerWsLatencyMs}
        onlineCount={onlineLabDevices.length}
        getAuthHeaders={() => getStaffAuthHeaders(false)}
        onResetLab={handleResetLab}
        onShowToast={showToast}
      />

      <BarcodeAttendanceScannerModal
        isOpen={isBarcodeScannerOpen}
        onClose={() => setIsBarcodeScannerOpen(false)}
        trainees={currentGroupTrainees.length > 0 ? currentGroupTrainees : trainees}
        selectedDate={selectedDate}
        groupId={effectiveGroup?.id}
        branchId={activeBranchId}
        courseId={effectiveGroup?.courseId}
        onCheckedIn={(t, d) => {
          if (d === selectedDate) {
            handleStatusChange(t.id, 'present');
          }
          refreshCoreData?.();
        }}
      />
    </div>
  );
};
