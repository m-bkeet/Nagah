import React, { useState, useEffect, useRef, useCallback } from 'react';
import { loadPdfDocumentReliable as loadPdfDocumentWithRescue } from '../../utils/pdfjsReliableLoader';
import {
  MonitorUp,
  MonitorOff,
  FileText,
  Send,
  Link2,
  Crop,
  Sparkles,
  PenTool,
  Highlighter,
  Eraser,
  ChevronRight,
  ChevronLeft,
  Maximize2,
  Minimize2,
  Check,
  CheckCircle2,
  X,
  Trash2,
  FolderOpen,
  Award,
  Radio,
  Users,
  Plus,
  Loader2,
  Zap,
  Eye,
  Upload,
  MousePointer2,
  Undo2,
  ZoomIn,
  ZoomOut,
  Star,
  Trophy,
  RotateCw,
  Presentation,
  Layers,
  Crosshair,
  StopCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { audioService } from '../../services/audioService';
import {
  saveLocalCourseFile,
  listLocalCourseFiles,
  getLocalCourseFile,
  deleteLocalCourseFile,
  formatBytesCompact,
  detectCurriculumGradeKey,
  getLastOpenedBookId,
  setLastOpenedBookId,
  LocalCourseFileMeta
} from '../../utils/labCourseLibrary';
import { connectLabWebSocket, LabWsConnection } from '../../utils/labRealtimeClient';
import { getStaffAuthHeaders } from '../../utils/authHeaders';
import {
  HIGHLIGHTER_COLORS,
  renderSmoothStroke,
  detectAndSnapShape,
  drawRecognizedShape,
  DrawPoint
} from '../../utils/smartDrawEngine';
import { SmartWhiteboardModal } from '../SmartWhiteboardModal';

interface LabOption {
  key: string;
  label: string;
  color: string;
}

interface LabQuestionState {
  id?: string;
  type: 'choices' | 'true_false';
  questionText: string;
  questionImage?: string;
  options: LabOption[];
  correctAnswers: string[];
  defaultPoints: number;
  revealed: boolean;
  closed: boolean;
  answers: Record<string, { studentCode: string; studentName: string; answer: string; isCorrect?: boolean }>;
}

export interface StudioStudentItem {
  id: string;
  code?: string;
  fullName: string;
  totalPoints?: number;
  isPresent?: boolean;
  isOnlineInLab?: boolean;
  raw?: any;
}

interface LabPresentationStudioProps {
  courseId?: string;
  courseName?: string;
  groupId?: string;
  groupName?: string;
  gradeKey?: string;
  gradeLabel?: string;
  trainerName?: string;
  branchId?: string;
  presentCount?: number;
  onlineDevicesCount?: number;
  students?: StudioStudentItem[];
  hideFloatingDock?: boolean;
  wheelResetSignal?: number;
  broadcastStopSignal?: number;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onAwardBonusPoints?: (studentCode: string, points: number) => void;
  onAwardPointsToStudent?: (student: any, points: number, reason: string) => void;
  onOpenFullWheel?: () => void;
  onGenerateQuestionsFromFile?: (file: { id: string; fileName: string; fileUrl?: string }) => void;
  onBroadcastStatusChange?: (info: { active: boolean; label: string }) => void;
}

interface GroupMaterialItem {
  id: string;
  source: 'course_material' | 'recap' | 'pushed_history';
  kind: 'pdf' | 'ppt' | 'recap' | 'link' | 'file';
  title: string;
  fileName: string;
  url?: string;
  fileType?: string;
  subtitle?: string;
  createdAt?: string | number;
  isPublished?: boolean;
}

const OPTION_COLORS = [
  'bg-rose-600',
  'bg-blue-600',
  'bg-amber-500',
  'bg-emerald-600',
  'bg-purple-600',
  'bg-cyan-600'
];

const WHEEL_SLICE_PALETTE = [
  '#e11d48', // crimson rose
  '#2563eb', // royal blue
  '#f59e0b', // warm amber
  '#059669', // emerald
  '#7c3aed', // violet
  '#0891b2', // cyan
  '#ea580c', // orange
  '#db2777', // fuchsia pink
  '#4f46e5', // indigo
  '#16a34a', // green
  '#ca8a04', // gold
  '#0284c7'  // sky
];

function getShortWheelLabel(fullName: string): string {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '—';
  if (parts.length === 1) return parts[0].slice(0, 12);
  const firstTwo = `${parts[0]} ${parts[1]}`;
  return firstTwo.length <= 13 ? firstTwo : parts[0].slice(0, 12);
}

function describeWheelSlicePath(cx: number, cy: number, r: number, startAngleDeg: number, endAngleDeg: number): string {
  const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(startAngleDeg));
  const y1 = cy + r * Math.sin(rad(startAngleDeg));
  const x2 = cx + r * Math.cos(rad(endAngleDeg));
  const y2 = cy + r * Math.sin(rad(endAngleDeg));
  const largeArc = endAngleDeg - startAngleDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
}

export const LabPresentationStudio: React.FC<LabPresentationStudioProps> = ({
  courseId = 'general',
  courseName = 'الدورة الحالية',
  groupId = '',
  groupName = '',
  gradeKey,
  gradeLabel,
  trainerName = 'المحاضر',
  branchId = 'global',
  presentCount = 0,
  onlineDevicesCount = 0,
  students = [],
  hideFloatingDock = false,
  wheelResetSignal = 0,
  broadcastStopSignal = 0,
  onShowToast,
  onAwardBonusPoints,
  onAwardPointsToStudent,
  onOpenFullWheel,
  onGenerateQuestionsFromFile,
  onBroadcastStatusChange
}) => {
  const detectedGrade = detectCurriculumGradeKey(`${courseName} ${groupName}`);
  const resolvedGradeKey = gradeKey || detectedGrade.gradeKey;
  const resolvedGradeLabel =
    gradeLabel || (detectedGrade.gradeKey !== 'general' ? detectedGrade.gradeLabel : (groupName || courseName || 'الصف الحالي'));

  const [studioMode, setStudioMode] = useState<'screen' | 'pdf' | 'push'>('screen');
  const [wsConnected, setWsConnected] = useState(false);
  const [onlineStudents, setOnlineStudents] = useState(0);
  const wsRef = useRef<LabWsConnection | null>(null);

  // Embedded Fullscreen Smart Whiteboard inside Presentation Studio (auto-broadcasts to students!)
  const [isWhiteboardOpen, setIsWhiteboardOpen] = useState(false);
  const whiteboardStartedRef = useRef(false);

  // Live Screen / PowerPoint Share state
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  const [isScreenFullscreen, setIsScreenFullscreen] = useState(false);
  const [shareSourceType, setShareSourceType] = useState<'screen' | 'powerpoint'>('powerpoint');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const screenHighlighterCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const screenDrawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isScreenDrawingRef = useRef(false);
  const screenStrokePointsRef = useRef<DrawPoint[]>([]);
  const screenStrokeBaseRef = useRef<ImageData | null>(null);
  const relayTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // PDF Local Grade/Course Library & Slideshow Viewer
  const [courseFiles, setCourseFiles] = useState<LocalCourseFileMeta[]>([]);
  const [activeFileMeta, setActiveFileMeta] = useState<LocalCourseFileMeta | null>(null);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [isPdfLoading, setIsPdfLoading] = useState(false);
  const [isSlideshowFullscreen, setIsSlideshowFullscreen] = useState(false);
  const [pdfZoom, setPdfZoom] = useState<number>(1);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [isNativePdfView, setIsNativePdfView] = useState<boolean>(false);
  const [studentBrowseMode, setStudentBrowseMode] = useState<'student' | 'trainer'>('student');
  const [showLocalScreenPreview, setShowLocalScreenPreview] = useState<boolean>(false);
  const httpFrameInFlightRef = useRef<boolean>(false);
  const inFlightFrameAbortRef = useRef<AbortController | null>(null);
  const lastHttpFrameAtRef = useRef<number>(0);
  const lastLiveDrawSendAtRef = useRef<number>(0);
  const onBroadcastStatusChangeRef = useRef(onBroadcastStatusChange);
  onBroadcastStatusChangeRef.current = onBroadcastStatusChange;

  // Group & Course PDF/PPT/Recap Materials fetched from server
  const [groupMaterials, setGroupMaterials] = useState<GroupMaterialItem[]>([]);
  const [loadingGroupMaterials, setLoadingGroupMaterials] = useState(false);

  const relayScreenFrameToAll = useCallback(
    (
      action: 'start' | 'frame' | 'stop',
      payload?: {
        frame?: string;
        sourceType?: 'screen' | 'powerpoint' | 'pdf' | 'whiteboard' | null;
        title?: string;
        slideIndex?: number;
        totalSlides?: number;
        forceHttp?: boolean;
      }
    ) => {
      const ws = wsRef.current;
      if (action === 'stop') {
        if (inFlightFrameAbortRef.current) {
          try { inFlightFrameAbortRef.current.abort(); } catch {}
          inFlightFrameAbortRef.current = null;
        }
        httpFrameInFlightRef.current = false;
        ws?.send('trainer:screen_stop');
        fetch('/api/agent/trainer-screen-frame', {
          method: 'POST',
          headers: getStaffAuthHeaders(true),
          body: JSON.stringify({ action: 'stop' }),
          keepalive: true
        }).catch(() => {});
        return;
      }
      if (
        action === 'frame' &&
        !isSharingScreenRef.current &&
        !(payload?.sourceType === 'whiteboard' && whiteboardStartedRef.current)
      ) {
        return;
      }

      const scopeMeta = {
        groupId: groupId || undefined,
        groupName: groupName || undefined,
        courseId: courseId || undefined,
        courseName: courseName || undefined,
        gradeKey: resolvedGradeKey !== 'general' ? resolvedGradeKey : undefined,
        gradeLabel: resolvedGradeLabel || undefined,
        allowUnassignedLab: true,
        broadcastToAllLab: true
      };

      if (action === 'start') {
        ws?.send('trainer:screen_start', {
          sourceType: payload?.sourceType || 'screen',
          title: payload?.title || '',
          trainerName,
          slideIndex: payload?.slideIndex,
          totalSlides: payload?.totalSlides,
          ...scopeMeta
        });
      }
      if (payload?.frame) {
        ws?.send('trainer:screen_frame', { frame: payload.frame });
      }

      const now = Date.now();
      const wsConnectedNow = Boolean(ws?.isConnected());
      const httpMinGapMs = wsConnectedNow ? 2600 : 1100;
      const shouldSendHttp =
        payload?.forceHttp ||
        action === 'start' ||
        !wsConnectedNow ||
        now - lastHttpFrameAtRef.current >= httpMinGapMs;
      const canDispatchNow =
        shouldSendHttp &&
        (!httpFrameInFlightRef.current || Boolean(payload?.forceHttp || action === 'start'));
      if (canDispatchNow) {
        if (httpFrameInFlightRef.current && inFlightFrameAbortRef.current) {
          try {
            inFlightFrameAbortRef.current.abort();
          } catch {}
        }
        const controller = new AbortController();
        inFlightFrameAbortRef.current = controller;
        httpFrameInFlightRef.current = true;
        lastHttpFrameAtRef.current = now;
        fetch('/api/agent/trainer-screen-frame', {
          method: 'POST',
          headers: getStaffAuthHeaders(true),
          signal: controller.signal,
          body: JSON.stringify({
            action,
            frame: payload?.frame,
            sourceType: payload?.sourceType || 'screen',
            title: payload?.title,
            trainerName,
            slideIndex: payload?.slideIndex,
            totalSlides: payload?.totalSlides,
            ...scopeMeta
          })
        })
          .catch(() => {})
          .finally(() => {
            if (inFlightFrameAbortRef.current === controller) {
              inFlightFrameAbortRef.current = null;
            }
            httpFrameInFlightRef.current = false;
          });
      }
    },
    [trainerName, groupId, groupName, courseId, courseName, resolvedGradeKey, resolvedGradeLabel]
  );

  const sendBrowseControl = useCallback(
    (overrides?: Partial<{ mode: 'student' | 'trainer'; currentPage: number; totalPages: number; zoom: number; scrollRatio: number }>) => {
      const nextMode = overrides?.mode ?? studentBrowseMode;
      const nextPage = overrides?.currentPage ?? pageNumber;
      const nextTotal = overrides?.totalPages ?? Math.max(1, totalPages || 1);
      const nextZoom = overrides?.zoom ?? Math.round(pdfZoom * 100);
      const nextScroll = overrides?.scrollRatio ?? (nextTotal > 1 ? Math.max(0, Math.min(1, (nextPage - 1) / (nextTotal - 1))) : 0);
      const payload = {
        mode: nextMode,
        currentPage: nextPage,
        totalPages: nextTotal,
        zoom: nextZoom,
        scrollRatio: nextScroll
      };
      wsRef.current?.send('trainer:browse_control', payload);
      wsRef.current?.send('trainer:screen_student_tools', {
        allowStudentAnnotations: nextMode === 'student',
        studyMode: nextMode === 'student'
      });
      fetch('/api/agent/trainer-browse-control', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify(payload)
      }).catch(() => {});
      fetch('/api/agent/trainer-screen-frame', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          action: 'student_tools',
          allowStudentAnnotations: nextMode === 'student',
          studyMode: nextMode === 'student'
        })
      }).catch(() => {});
    },
    [studentBrowseMode, pageNumber, totalPages, pdfZoom]
  );

  useEffect(() => {
    if (studentBrowseMode === 'trainer' && studioMode === 'pdf' && totalPages > 0) {
      sendBrowseControl();
    }
  }, [studentBrowseMode, pageNumber, totalPages, pdfZoom, studioMode]);
  const pdfContainerRef = useRef<HTMLDivElement | null>(null);
  const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfHighlighterCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const pushPdfInputRef = useRef<HTMLInputElement | null>(null);
  const autoOpenedGradeRef = useRef<string | null>(null);

  // Annotation Drawing Layer (Pointer / Laser / Pen / True Multiply Highlighter / Eraser + Undo Stack)
  const [drawTool, setDrawTool] = useState<'none' | 'laser' | 'pen' | 'highlighter' | 'eraser'>('none');
  const [liveLaserPos, setLiveLaserPos] = useState<{ x: number; y: number } | null>(null);
  const [liveScreenLaserStyle, setLiveScreenLaserStyle] = useState<{ left: string; top: string } | null>(null);
  const lastLaserSendAtRef = useRef<number>(0);
  const isSharingScreenRef = useRef<boolean>(false);
  useEffect(() => {
    isSharingScreenRef.current = isSharingScreen;
  }, [isSharingScreen]);
  const sendScreenLaser = useCallback((pos: { x: number; y: number } | null, force = false) => {
    const now = Date.now();
    if (!force && pos && now - lastLaserSendAtRef.current < 45) return;
    lastLaserSendAtRef.current = now;
    setLiveLaserPos(pos);
    wsRef.current?.send('trainer:screen_laser', { pos });
  }, []);
  useEffect(() => {
    if (drawTool !== 'laser') {
      setLiveScreenLaserStyle(null);
      if (liveLaserPos) sendScreenLaser(null, true);
    }
  }, [drawTool, liveLaserPos, sendScreenLaser]);
  const [penColor, setPenColor] = useState('#ef4444');
  const [smartMarkerEnabled, setSmartMarkerEnabled] = useState<boolean>(true);
  const [highlighterColorId, setHighlighterColorId] = useState<string>('yellow');
  const selectedStudioHighlighter =
    HIGHLIGHTER_COLORS.find((h) => h.id === highlighterColorId) || HIGHLIGHTER_COLORS[0];
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawHistoryRef = useRef<Array<{ pen?: ImageData; hl?: ImageData }>>([]);
  const [canUndoDraw, setCanUndoDraw] = useState(false);
  const isDrawingRef = useRef(false);
  const pdfStrokePointsRef = useRef<DrawPoint[]>([]);
  const pdfStrokeBaseRef = useRef<ImageData | null>(null);
  const pdfRenderTaskRef = useRef<any>(null);
  const renderedPdfPageKeyRef = useRef<string>('');

  // AI Snip-to-MCQ Crop Mode
  const [isSnipMode, setIsSnipMode] = useState(false);
  const [snipSnapshot, setSnipSnapshot] = useState<string | null>(null);
  const [snipRawCrop, setSnipRawCrop] = useState<string | null>(null);
  const [attachSnipImage, setAttachSnipImage] = useState(false);
  const [snipStart, setSnipStart] = useState<{ x: number; y: number } | null>(null);
  const [snipRect, setSnipRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [isAnalyzingSnip, setIsAnalyzingSnip] = useState(false);
  const snipImgRef = useRef<HTMLImageElement | null>(null);

  // Push File / Link state
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [pushCustomName, setPushCustomName] = useState('');
  const [linkPushToRecap, setLinkPushToRecap] = useState(true);
  const [pushedFilesList, setPushedFilesList] = useState<Array<{ id: string; fileName: string; fileUrl?: string; courseName?: string; groupName?: string; timestamp: number }>>([]);
  const [deletingFileId, setDeletingFileId] = useState<string | null>(null);
  const [isPushing, setIsPushing] = useState(false);

  // Active Interactive Question Launcher & Live Results
  const [showQuestionDrawer, setShowQuestionDrawer] = useState(false);
  const [draftQuestion, setDraftQuestion] = useState<LabQuestionState>({
    type: 'choices',
    questionText: '',
    questionImage: undefined,
    options: [
      { key: 'A', label: 'أ', color: OPTION_COLORS[0] },
      { key: 'B', label: 'ب', color: OPTION_COLORS[1] },
      { key: 'C', label: 'ج', color: OPTION_COLORS[2] },
      { key: 'D', label: 'د', color: OPTION_COLORS[3] }
    ],
    correctAnswers: [],
    defaultPoints: 10,
    revealed: false,
    closed: false,
    answers: {}
  });
  const [liveQuestion, setLiveQuestion] = useState<LabQuestionState | null>(null);
  const [selectedRevealKeys, setSelectedRevealKeys] = useState<string[]>([]);
  const [rewardPoints, setRewardPoints] = useState<number>(10);
  const [isSendingQuestion, setIsSendingQuestion] = useState(false);
  const [isRevealing, setIsRevealing] = useState(false);

  // ClassPoint-style Floating Dock: Quick Stars Roster & Exciting Spinning Lucky Wheel
  const [showQuickStarsTray, setShowQuickStarsTray] = useState(false);
  const [quickStarsFilter, setQuickStarsFilter] = useState<'present' | 'online' | 'all'>('present');
  const [quickWheelOpen, setQuickWheelOpen] = useState(false);
  const [quickWheelExpanded, setQuickWheelExpanded] = useState(false);
  const [quickWheelSpinning, setQuickWheelSpinning] = useState(false);
  const [quickWheelRotation, setQuickWheelRotation] = useState(0);
  const [quickWheelWinner, setQuickWheelWinner] = useState<StudioStudentItem | null>(null);
  const [wheelSpinSnapshot, setWheelSpinSnapshot] = useState<StudioStudentItem[] | null>(null);
  const [quickWheelFilter, setQuickWheelFilter] = useState<'present' | 'online' | 'all'>('present');
  const [wheelAutoRemoveWinner, setWheelAutoRemoveWinner] = useState(true);
  const [excludedWheelIds, setExcludedWheelIds] = useState<string[]>([]);
  const [wheelWinnerAutoRemoved, setWheelWinnerAutoRemoved] = useState(false);
  const [dockRevealed, setDockRevealed] = useState(true);
  const [dockPinned, setDockPinned] = useState(true);
  const dockHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const quickWheelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const quickWheelTickTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const quickWheelAutoCloseRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const active = Boolean(isSharingScreen || liveQuestion || quickWheelOpen || isWhiteboardOpen);
    const label = isSharingScreen
      ? studioMode === 'pdf'
        ? `البث المباشر: ${activeFileMeta?.fileName || 'عرض PDF'}`
        : 'البث المباشر: مشاركة الشاشة'
      : liveQuestion
      ? 'سؤال تفاعلي مفتوح للطلاب'
      : quickWheelOpen
      ? 'عجلة الحظ السريعة مفتوحة'
      : isWhiteboardOpen
      ? 'السبورة البيضاء مفتوحة'
      : '';
    onBroadcastStatusChangeRef.current?.({ active, label });
  }, [isSharingScreen, liveQuestion, quickWheelOpen, isWhiteboardOpen, studioMode, activeFileMeta?.fileName]);

  // Reset wheel exclusions & close stale wheel on lab reset / rollover signal
  useEffect(() => {
    if (wheelResetSignal > 0) {
      clearWheelTimers();
      setQuickWheelSpinning(false);
      setQuickWheelOpen(false);
      setExcludedWheelIds([]);
      setWheelSpinSnapshot(null);
      setQuickWheelWinner(null);
    }
  }, [wheelResetSignal]);

  // Derived student pools (strictly scoped to current group students passed in!)
  const presentStudentsList = students.filter((s) => Boolean(s.isPresent));
  const onlineLabStudentsList = students.filter((s) => Boolean(s.isOnlineInLab));
  const getFilteredPool = (mode: 'present' | 'online' | 'all') =>
    mode === 'present' ? presentStudentsList : mode === 'online' ? onlineLabStudentsList : students;

  const quickStarsDisplayedStudents = getFilteredPool(quickStarsFilter);
  const wheelBasePool = getFilteredPool(quickWheelFilter);
  const wheelActivePool = wheelBasePool.filter((s) => !excludedWheelIds.includes(s.id));
  const wheelExcludedInPoolCount = wheelBasePool.filter((s) => excludedWheelIds.includes(s.id)).length;

  // Auto-empty quick wheel immediately if all students leave/disconnect
  useEffect(() => {
    if (wheelBasePool.length === 0 && (wheelSpinSnapshot || quickWheelWinner || quickWheelSpinning)) {
      clearWheelTimers();
      setQuickWheelSpinning(false);
      setWheelSpinSnapshot(null);
      setQuickWheelWinner(null);
      fetch('/api/lab/wheel/broadcast', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({ phase: 'closed' })
      }).catch(() => {});
    }
  }, [wheelBasePool.length, wheelSpinSnapshot, quickWheelWinner, quickWheelSpinning]);

  const scheduleDockAutoHide = () => {
    if (dockHideTimerRef.current) clearTimeout(dockHideTimerRef.current);
    if (dockPinned || showQuickStarsTray || quickWheelOpen) return;
    dockHideTimerRef.current = setTimeout(() => {
      setDockRevealed(false);
    }, 650);
  };

  const revealDockNow = () => {
    if (dockHideTimerRef.current) clearTimeout(dockHideTimerRef.current);
    setDockRevealed(true);
  };

  // Load Grade & Course local PDF library automatically whenever grade or course changes
  const refreshCourseFiles = useCallback(async () => {
    const items = await listLocalCourseFiles({
      courseId: courseId || 'general',
      gradeKey: resolvedGradeKey,
      matchText: `${courseName} ${groupName}`
    });
    setCourseFiles(items);
    return items;
  }, [courseId, resolvedGradeKey, courseName, groupName]);

  useEffect(() => {
    refreshCourseFiles();
  }, [refreshCourseFiles]);

  // Fetch server-side Group Materials (course PDFs/PPTs, recaps, pushed history) for active group
  const refreshGroupMaterials = useCallback(async () => {
    setLoadingGroupMaterials(true);
    try {
      const qs = new URLSearchParams();
      if (groupId && groupId !== 'auto' && groupId !== 'all_branch' && groupId !== 'default') {
        qs.set('groupId', groupId);
      }
      if (courseId && courseId !== 'general') qs.set('courseId', courseId);
      if (resolvedGradeKey && resolvedGradeKey !== 'general') qs.set('gradeLevel', resolvedGradeKey);
      else if (resolvedGradeLabel) qs.set('gradeLevel', resolvedGradeLabel);
      const res = await fetch(`/api/lab/group-materials?${qs.toString()}`, {
        headers: getStaffAuthHeaders()
      });
      const json = await res.json();
      if (json?.success && Array.isArray(json.materials)) {
        setGroupMaterials(json.materials);
      }
    } catch {}
    finally {
      setLoadingGroupMaterials(false);
    }
  }, [groupId, courseId, resolvedGradeKey, resolvedGradeLabel]);

  useEffect(() => {
    refreshGroupMaterials();
  }, [refreshGroupMaterials]);

  useEffect(() => {
    const onRecapUpdated = () => {
      refreshGroupMaterials();
    };
    window.addEventListener('nagah:recap_updated', onRecapUpdated);
    return () => window.removeEventListener('nagah:recap_updated', onRecapUpdated);
  }, [refreshGroupMaterials]);

  // Stop all trainer-side active broadcasts & overlays when group switches or session ends ("إنهاء")
  useEffect(() => {
    if (!broadcastStopSignal) return;
    if (relayTimerRef.current) {
      clearInterval(relayTimerRef.current);
      relayTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    isSharingScreenRef.current = false;
    whiteboardStartedRef.current = false;
    setIsSharingScreen(false);
    setIsScreenFullscreen(false);
    setIsSlideshowFullscreen(false);
    setIsWhiteboardOpen(false);
    setShowQuestionDrawer(false);
    setLiveQuestion(null);
    clearWheelTimers();
    setQuickWheelSpinning(false);
    setQuickWheelOpen(false);
    setQuickWheelWinner(null);
    setWheelSpinSnapshot(null);
    setExcludedWheelIds([]);
    setLiveScreenLaserStyle(null);
    setLiveLaserPos(null);
    setDrawTool('none');
  }, [broadcastStopSignal]);

  // Embedded Whiteboard Auto-Broadcast callback (streams directly to student lab screens over WS + HTTP!)
  const handleWhiteboardAutoBroadcast = useCallback(
    (frame: string) => {
      if (!whiteboardStartedRef.current) {
        whiteboardStartedRef.current = true;
        relayScreenFrameToAll('start', {
          sourceType: 'whiteboard',
          title: `السبورة البيضاء — ${resolvedGradeLabel}`,
          frame,
          forceHttp: true
        });
        return;
      }
      relayScreenFrameToAll('frame', {
        sourceType: 'whiteboard',
        title: `السبورة البيضاء — ${resolvedGradeLabel}`,
        frame
      });
    },
    [resolvedGradeLabel, relayScreenFrameToAll]
  );

  // Connect zero-quota WebSocket as authenticated trainer
  useEffect(() => {
    const token =
      sessionStorage.getItem('success_v7_token') ||
      localStorage.getItem('success_v7_token') ||
      sessionStorage.getItem('nagah_trainer_portal_token') ||
      localStorage.getItem('nagah_trainer_portal_token') ||
      localStorage.getItem('token') ||
      '';

    const conn = connectLabWebSocket({
      role: 'trainer',
      token,
      branchId,
      onStatusChange: setWsConnected,
      onEvent: (event, data) => {
        if (event === 'lab:init') {
          if (data?.stats?.students !== undefined) setOnlineStudents(data.stats.students);
          if (data?.quickQuestion) {
            setLiveQuestion(normalizeServerQuestion(data.quickQuestion));
          }
          if (Array.isArray(data?.pushedFilesList)) {
            setPushedFilesList(data.pushedFilesList);
          }
          if (data?.browseControl?.mode === 'trainer' || data?.browseControl?.mode === 'student') {
            setStudentBrowseMode(data.browseControl.mode);
          }
        } else if (event === 'lab:browse_control' && (data?.mode === 'trainer' || data?.mode === 'student')) {
          setStudentBrowseMode(data.mode);
        } else if (event === 'lab:file_push' && data?.id) {
          setPushedFilesList((prev) => [
            { id: data.id, fileName: data.fileName, fileUrl: data.fileUrl, courseName: data.courseName, groupName: data.groupName, timestamp: data.timestamp || Date.now() },
            ...prev.filter((f) => f.id !== data.id)
          ].slice(0, 15));
        } else if (event === 'lab:file_deleted') {
          if (Array.isArray(data?.remaining)) {
            setPushedFilesList(data.remaining);
          } else if (data?.id) {
            setPushedFilesList((prev) => prev.filter((f) => f.id !== data.id));
          }
        } else if (event === 'lab:stats') {
          if (data?.students !== undefined) setOnlineStudents(data.students);
        } else if (event === 'lab:question') {
          setLiveQuestion(data ? normalizeServerQuestion(data) : null);
        } else if (event === 'lab:question_answer' && data?.answer) {
          setLiveQuestion((prev) => {
            if (!prev || (data.questionId && prev.id !== data.questionId)) return prev;
            return {
              ...prev,
              answers: {
                ...prev.answers,
                [data.answer.studentCode]: data.answer
              }
            };
          });
        }
      }
    });

    wsRef.current = conn;
    return () => {
      conn.close();
      wsRef.current = null;
    };
  }, [branchId]);

  // Clean up screen stream, active broadcast & PDF blob URL on unmount
  useEffect(() => {
    return () => {
      if (relayTimerRef.current) clearInterval(relayTimerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (isSharingScreenRef.current || whiteboardStartedRef.current) {
        isSharingScreenRef.current = false;
        whiteboardStartedRef.current = false;
        wsRef.current?.send('trainer:screen_laser', { pos: null });
        wsRef.current?.send('trainer:screen_stop');
        fetch('/api/agent/trainer-screen-frame', {
          method: 'POST',
          headers: getStaffAuthHeaders(true),
          body: JSON.stringify({ action: 'stop' }),
          keepalive: true
        }).catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    };
  }, [pdfBlobUrl]);

  useEffect(() => {
    return () => {
      if (quickWheelTimerRef.current) clearTimeout(quickWheelTimerRef.current);
      quickWheelTickTimersRef.current.forEach((t) => clearTimeout(t));
      quickWheelTickTimersRef.current = [];
      if (quickWheelAutoCloseRef.current) clearTimeout(quickWheelAutoCloseRef.current);
    };
  }, []);

  // Keyboard slide navigation in PDF presentation mode (no F11 needed!)
  useEffect(() => {
    if (studioMode !== 'pdf' || !pdfDoc || isNativePdfView) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft' || e.key === 'PageDown') {
        e.preventDefault();
        setPageNumber((p) => Math.min(totalPages || 1, p + 1));
      } else if (e.key === 'ArrowRight' || e.key === 'PageUp') {
        e.preventDefault();
        setPageNumber((p) => Math.max(1, p - 1));
      } else if (e.key === 'Escape' && isSlideshowFullscreen) {
        setIsSlideshowFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [studioMode, pdfDoc, isNativePdfView, totalPages, isSlideshowFullscreen]);

  // Quick stars awarding from the floating ClassPoint dock
  const awardQuickPoints = (student: StudioStudentItem, pts: number, reason: string) => {
    if (onAwardPointsToStudent && student.raw) {
      onAwardPointsToStudent(student.raw, pts, reason);
      return;
    }
    if (onAwardBonusPoints && student.code) {
      onAwardBonusPoints(student.code, pts);
      onShowToast(`+${pts} نقطة لـ ${student.fullName}`, 'success');
      return;
    }
    onShowToast(`+${pts} نجوم لـ ${student.fullName}`, 'success');
  };

  const clearWheelTimers = () => {
    if (quickWheelTimerRef.current) {
      clearTimeout(quickWheelTimerRef.current);
      quickWheelTimerRef.current = null;
    }
    quickWheelTickTimersRef.current.forEach((t) => clearTimeout(t));
    quickWheelTickTimersRef.current = [];
    if (quickWheelAutoCloseRef.current) {
      clearTimeout(quickWheelAutoCloseRef.current);
      quickWheelAutoCloseRef.current = null;
    }
  };

  // True physics-based spinning SVG Fortune Wheel (aligns exact winner slice under the top pointer!)
  const runCompactLuckyWheel = () => {
    setQuickWheelOpen(true);
    if (quickWheelSpinning) return;

    // Respect selected strict pool (Present | Online PC | All in current group)
    const basePool = getFilteredPool(quickWheelFilter);
    if (basePool.length === 0) {
      onShowToast(
        quickWheelFilter === 'online'
          ? 'لا يوجد طلاب متصلون بالأجهزة حالياً من هذه المجموعة'
          : quickWheelFilter === 'present'
          ? 'لا يوجد طلاب حاضرون في المجموعة حالياً للسحب'
          : 'لا يوجد طلاب في المجموعة الحالية للسحب',
        'warning'
      );
      return;
    }

    const pool = basePool.filter((s) => !excludedWheelIds.includes(s.id));
    if (pool.length === 0) {
      onShowToast('تم سحب جميع الطلاب الحاضرين! اضغط "إعادة الكل" لبدء جولة جديدة 🎉', 'info');
      return;
    }

    clearWheelTimers();
    setWheelSpinSnapshot(pool);
    setQuickWheelWinner(null);
    setWheelWinnerAutoRemoved(false);
    setQuickWheelSpinning(true);

    const winnerIdx = Math.floor(Math.random() * pool.length);
    const winner = pool[winnerIdx];
    const sliceAngle = 360 / pool.length;
    // Slice center sits at (winnerIdx + 0.5) * sliceAngle clockwise from 12 o'clock.
    // To rotate that slice center to the top pointer (0 deg), final rotation % 360 must equal (360 - sliceCenter).
    const jitter = (Math.random() - 0.5) * sliceAngle * 0.55;
    const targetMod = (360 - ((winnerIdx + 0.5) * sliceAngle + jitter) + 360) % 360;
    const currentMod = ((quickWheelRotation % 360) + 360) % 360;
    const deltaMod = (targetMod - currentMod + 360) % 360;
    const extraSpins = (6 + Math.floor(Math.random() * 2)) * 360;
    const nextRotation = quickWheelRotation + extraSpins + deltaMod;
    setQuickWheelRotation(nextRotation);

    // Schedule thrilling decelerating tick sounds synced with CSS spin curve
    const totalDurationMs = 3800;
    const tickCount = 28;
    for (let i = 0; i < tickCount; i++) {
      const ratio = i / tickCount;
      // Ease-in time offsets produce fast ticks early and suspenseful slow ticks near the stop
      const delay = Math.round(totalDurationMs * Math.pow(ratio, 1.9));
      const tid = setTimeout(() => {
        try {
          audioService.playWheelTick(ratio);
        } catch {}
      }, delay);
      quickWheelTickTimersRef.current.push(tid);
    }

    quickWheelTimerRef.current = setTimeout(() => {
      quickWheelTimerRef.current = null;
      setQuickWheelSpinning(false);
      setQuickWheelWinner(winner);

      // If teacher enabled auto-remove, mark this winner excluded immediately after landing so they never repeat!
      if (wheelAutoRemoveWinner) {
        setExcludedWheelIds((prev) => (prev.includes(winner.id) ? prev : [...prev, winner.id]));
        setWheelWinnerAutoRemoved(true);
      } else {
        setWheelWinnerAutoRemoved(false);
      }

      try {
        audioService.playCelebrationCheer();
      } catch {
        try {
          audioService.playStarSuccess();
          audioService.playClapping(2.5);
        } catch {}
      }
      try {
        confetti({
          particleCount: 85,
          spread: 75,
          origin: { x: 0.16, y: 0.65 },
          zIndex: 260
        });
        setTimeout(() => {
          try {
            confetti({
              particleCount: 55,
              spread: 90,
              origin: { x: 0.25, y: 0.55 },
              zIndex: 260
            });
          } catch {}
        }, 260);
      } catch {}
    }, totalDurationMs + 60);
  };

  const handleExcludeWinner = (studentId: string, fullName: string) => {
    setExcludedWheelIds((prev) => (prev.includes(studentId) ? prev : [...prev, studentId]));
    setWheelWinnerAutoRemoved(true);
    onShowToast(`تم حذف "${fullName}" من الجولة الحالية ولن يتكرر ✅`, 'info');
  };

  const handleKeepWinnerInWheel = (studentId: string, fullName: string) => {
    setExcludedWheelIds((prev) => prev.filter((id) => id !== studentId));
    setWheelWinnerAutoRemoved(false);
    onShowToast(`تم إبقاء "${fullName}" داخل العجلة للاستمرار 🔄`, 'info');
  };

  const handleResetWheelPool = () => {
    setExcludedWheelIds([]);
    setWheelWinnerAutoRemoved(false);
    setQuickWheelWinner(null);
    setWheelSpinSnapshot(null);
    onShowToast('تم إعادة جميع الطلاب للعجلة — جولة جديدة! 🎉', 'success');
  };

  const normalizeServerQuestion = (q: any): LabQuestionState => ({
    id: q.id,
    type: q.type === 'true_false' ? 'true_false' : 'choices',
    questionText: q.questionText || '',
    questionImage: q.questionImage || undefined,
    options: Array.isArray(q.options) ? q.options : [],
    correctAnswers: Array.isArray(q.correctAnswers)
      ? q.correctAnswers
      : q.correctAnswer
      ? [q.correctAnswer]
      : [],
    defaultPoints: Number(q.defaultPoints ?? 10) || 10,
    revealed: Boolean(q.revealed),
    closed: Boolean(q.closed),
    answers: q.answers || {}
  });

  // Sync rendered PDF page at crisp HiDPI resolution + proper white background + safe cancel of overlapping renders
  const renderPdfPage = useCallback(
    async (doc: any, pNum: number, broadcastToLab = false) => {
      if (!doc || !pdfCanvasRef.current || isNativePdfView) return;
      try {
        if (pdfRenderTaskRef.current) {
          try { pdfRenderTaskRef.current.cancel(); } catch {}
          pdfRenderTaskRef.current = null;
        }
        const page = await doc.getPage(pNum);
        const baseViewport = page.getViewport({ scale: 1 });
        const containerW = pdfContainerRef.current?.clientWidth || 960;
        const fitW = Math.min(Math.max(containerW - 40, 320), isSlideshowFullscreen ? 1440 : 1120);
        const cssScale = (fitW / baseViewport.width) * pdfZoom;
        const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
        const viewport = page.getViewport({ scale: cssScale });

        const canvas = pdfCanvasRef.current;
        const targetW = Math.max(1, Math.floor(viewport.width * dpr));
        const targetH = Math.max(1, Math.floor(viewport.height * dpr));
        canvas.width = targetW;
        canvas.height = targetH;
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.direction = 'ltr';

        const renderTask = page.render({
          canvasContext: ctx,
          viewport,
          transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined
        });
        pdfRenderTaskRef.current = renderTask;
        await renderTask.promise;
        if (pdfRenderTaskRef.current === renderTask) {
          pdfRenderTaskRef.current = null;
        }

        // Preserve pen/highlighter strokes when re-rendering the SAME page (e.g. zoom/fullscreen/tool switch),
        // and only clear drawing canvases when navigating to a different page or file.
        const nextPageKey = `${activeFileMeta?.id || 'pdf'}::${pNum}`;
        const isSamePage = renderedPdfPageKeyRef.current === nextPageKey;
        renderedPdfPageKeyRef.current = nextPageKey;

        const resizePreservingContent = (layerCanvas: HTMLCanvasElement | null, preserve: boolean) => {
          if (!layerCanvas) return;
          if (layerCanvas.width === canvas.width && layerCanvas.height === canvas.height && preserve) {
            return;
          }
          let backup: HTMLCanvasElement | null = null;
          if (preserve && layerCanvas.width > 0 && layerCanvas.height > 0) {
            backup = document.createElement('canvas');
            backup.width = layerCanvas.width;
            backup.height = layerCanvas.height;
            backup.getContext('2d')?.drawImage(layerCanvas, 0, 0);
          }
          layerCanvas.width = canvas.width;
          layerCanvas.height = canvas.height;
          if (backup) {
            layerCanvas.getContext('2d')?.drawImage(backup, 0, 0, layerCanvas.width, layerCanvas.height);
          }
        };

        resizePreservingContent(drawCanvasRef.current, isSamePage);
        resizePreservingContent(pdfHighlighterCanvasRef.current, isSamePage);
        if (!isSamePage) {
          drawHistoryRef.current = [];
          setCanUndoDraw(false);
        }

        if (broadcastToLab && isSharingScreenRef.current) {
          const frame = composeAnnotatedCanvasDataUrl(
            canvas,
            drawCanvasRef.current,
            pdfHighlighterCanvasRef.current,
            0.64
          );
          if (frame && isSharingScreenRef.current) {
            relayScreenFrameToAll('start', {
              sourceType: 'pdf',
              title: activeFileMeta?.fileName || resolvedGradeLabel,
              slideIndex: pNum,
              totalSlides: doc.numPages,
              frame,
              forceHttp: !wsRef.current?.isConnected()
            });
          }
        }
      } catch (err: any) {
        if (err?.name !== 'RenderingCancelledException') {
          console.warn('[PDF Render]', err);
        }
      }
    },
    [isSlideshowFullscreen, isNativePdfView, pdfZoom, activeFileMeta?.id, activeFileMeta?.fileName, resolvedGradeLabel, relayScreenFrameToAll]
  );

  useEffect(() => {
    if (pdfDoc && studioMode === 'pdf' && !isNativePdfView) {
      renderPdfPage(pdfDoc, pageNumber, isSharingScreenRef.current);
    }
  }, [pdfDoc, pageNumber, studioMode, isSlideshowFullscreen, isNativePdfView, pdfZoom, renderPdfPage]);

  const encodeCloudSafeCanvas = (sourceCanvas: HTMLCanvasElement, initialQuality = 0.62, maxChars = 240_000): string => {
    try {
      let frame = sourceCanvas.toDataURL('image/jpeg', initialQuality);
      if (frame.length <= maxChars) return frame;
      for (const q of [0.5, 0.4, 0.32, 0.25]) {
        if (q >= initialQuality) continue;
        frame = sourceCanvas.toDataURL('image/jpeg', q);
        if (frame.length <= maxChars) return frame;
      }
      // If still oversized (dense text/photo slide), downscale smoothly to 800px width
      const scaled = document.createElement('canvas');
      const ratio = sourceCanvas.width > 800 ? 800 / sourceCanvas.width : 0.78;
      scaled.width = Math.max(1, Math.floor(sourceCanvas.width * ratio));
      scaled.height = Math.max(1, Math.floor(sourceCanvas.height * ratio));
      const sctx = scaled.getContext('2d');
      if (sctx) {
        sctx.drawImage(sourceCanvas, 0, 0, scaled.width, scaled.height);
        return scaled.toDataURL('image/jpeg', 0.42);
      }
      return frame;
    } catch {
      return '';
    }
  };

  const composeAnnotatedCanvasDataUrl = (
    baseCanvas: HTMLCanvasElement,
    penCanvas: HTMLCanvasElement | null,
    highlighterCanvas: HTMLCanvasElement | null,
    quality = 0.62
  ): string => {
    try {
      const out = document.createElement('canvas');
      const maxW = 1024;
      const ratio = baseCanvas.width > maxW ? maxW / baseCanvas.width : 1;
      out.width = Math.max(1, Math.floor(baseCanvas.width * ratio));
      out.height = Math.max(1, Math.floor(baseCanvas.height * ratio));
      const ctx = out.getContext('2d');
      if (!ctx) return '';
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(baseCanvas, 0, 0, out.width, out.height);
      if (highlighterCanvas && highlighterCanvas.width > 0 && highlighterCanvas.height > 0) {
        ctx.globalCompositeOperation = 'multiply';
        ctx.drawImage(highlighterCanvas, 0, 0, out.width, out.height);
        ctx.globalCompositeOperation = 'source-over';
      }
      if (penCanvas && penCanvas.width > 0 && penCanvas.height > 0) {
        ctx.drawImage(penCanvas, 0, 0, out.width, out.height);
      }
      return encodeCloudSafeCanvas(out, quality);
    } catch {
      return '';
    }
  };

  const broadcastCurrentPdfSnapshot = useCallback(
    (action: 'start' | 'frame' = 'start', forceHttp = true) => {
      const baseCanvas = pdfCanvasRef.current;
      if (!baseCanvas || baseCanvas.width <= 0 || baseCanvas.height <= 0) return false;
      const frame = composeAnnotatedCanvasDataUrl(
        baseCanvas,
        drawCanvasRef.current,
        pdfHighlighterCanvasRef.current,
        action === 'start' ? 0.72 : 0.74
      );
      if (!frame) return false;
      relayScreenFrameToAll(action, {
        sourceType: 'pdf',
        title: activeFileMeta?.fileName || resolvedGradeLabel,
        slideIndex: pageNumber,
        totalSlides: totalPages || pdfDoc?.numPages || undefined,
        frame,
        forceHttp
      });
      return true;
    },
    [activeFileMeta?.fileName, resolvedGradeLabel, pageNumber, totalPages, pdfDoc, relayScreenFrameToAll]
  );

  // Start / Stop Live Screen or PowerPoint Window Sharing (Zero Upload! Zero Cloud!)
  const startScreenShare = async (source: 'screen' | 'powerpoint') => {
    try {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        onShowToast('مشاركة الشاشة تعمل من متصفح الكمبيوتر/اللابتوب فقط', 'warning');
        return;
      }
      setShareSourceType(source);
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: { ideal: 10, max: 15 },
          width: { ideal: 1280, max: 1920 }
        } as any,
        audio: false,
        selfBrowserSurface: 'exclude',
        surfaceSwitching: 'include',
        preferCurrentTab: false
      } as any);

      streamRef.current = stream;
      isSharingScreenRef.current = true;
      setShowLocalScreenPreview(false);
      setStudioMode('screen');
      setIsSharingScreen(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }

      relayScreenFrameToAll('start', {
        sourceType: source,
        title: source === 'powerpoint' ? 'عرض باوربوينت مباشر' : 'شاشة المدرب المباشرة',
        forceHttp: true
      });

      if (!captureCanvasRef.current) {
        captureCanvasRef.current = document.createElement('canvas');
      }

      if (relayTimerRef.current) clearInterval(relayTimerRef.current);
      // Relay crisp compressed frames over LAN WebSocket + HTTP fallback (~1.5 FPS — light, fast, guaranteed delivery!)
      // Composites trainer's live marker/highlighter strokes onto the video frame for students.
      relayTimerRef.current = setInterval(() => {
        if (!isSharingScreenRef.current) return;
        const activeTrack = streamRef.current?.getVideoTracks()?.[0];
        if (activeTrack && activeTrack.readyState === 'ended') {
          stopAllStudentBroadcasts('تم إيقاف مشاركة الشاشة');
          return;
        }
        const video = videoRef.current;
        const canvas = captureCanvasRef.current;
        if (!video || !canvas || video.readyState < 2) return;
        const maxW = 1024;
        const ratio = video.videoWidth > maxW ? maxW / video.videoWidth : 1;
        canvas.width = Math.max(1, Math.floor(video.videoWidth * ratio));
        canvas.height = Math.max(1, Math.floor(video.videoHeight * ratio));
        const overlay = screenDrawCanvasRef.current;
        const hlOverlay = screenHighlighterCanvasRef.current;
        // Preserve pen/highlighter strokes if Chrome WebRTC dynamically adapts captured video resolution!
        const preserveResize = (layerCanvas: HTMLCanvasElement | null, nextW: number, nextH: number) => {
          if (!layerCanvas || nextW <= 0 || nextH <= 0) return;
          if (layerCanvas.width === nextW && layerCanvas.height === nextH) return;
          if (isScreenDrawingRef.current) return;
          let backup: HTMLCanvasElement | null = null;
          if (layerCanvas.width > 0 && layerCanvas.height > 0) {
            backup = document.createElement('canvas');
            backup.width = layerCanvas.width;
            backup.height = layerCanvas.height;
            backup.getContext('2d')?.drawImage(layerCanvas, 0, 0);
          }
          layerCanvas.width = nextW;
          layerCanvas.height = nextH;
          if (backup) {
            layerCanvas.getContext('2d')?.drawImage(backup, 0, 0, nextW, nextH);
          }
        };
        preserveResize(overlay, video.videoWidth, video.videoHeight);
        preserveResize(hlOverlay, video.videoWidth, video.videoHeight);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        if (hlOverlay && hlOverlay.width > 0 && hlOverlay.height > 0) {
          ctx.globalCompositeOperation = 'multiply';
          ctx.drawImage(hlOverlay, 0, 0, canvas.width, canvas.height);
          ctx.globalCompositeOperation = 'source-over';
        }
        if (overlay && overlay.width > 0 && overlay.height > 0) {
          ctx.drawImage(overlay, 0, 0, canvas.width, canvas.height);
        }
        const frame = encodeCloudSafeCanvas(canvas, 0.58);
        relayScreenFrameToAll('frame', {
          sourceType: source,
          title: source === 'powerpoint' ? 'عرض باوربوينت مباشر' : 'شاشة المدرب المباشرة',
          frame
        });
      }, 650);

      stream.getVideoTracks()[0].addEventListener('ended', () => {
        stopScreenShare();
      });

      try {
        (window as any).nagahDesktop?.showFloatingToolbar?.();
      } catch {}

      onShowToast(
        source === 'powerpoint'
          ? 'تم بدء بث نافذة الباوربوينت للطلاب بدون رفع ملف!'
          : 'تم بدء مشاركة الشاشة للطلاب مباشرة!',
        'success'
      );
    } catch {
      onShowToast('تم إلغاء اختيار الشاشة أو النافذة', 'info');
    }
  };

  const stopAllStudentBroadcasts = useCallback((toastMsg?: string) => {
    if (relayTimerRef.current) {
      clearInterval(relayTimerRef.current);
      relayTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (inFlightFrameAbortRef.current) {
      try { inFlightFrameAbortRef.current.abort(); } catch {}
      inFlightFrameAbortRef.current = null;
    }
    httpFrameInFlightRef.current = false;
    isSharingScreenRef.current = false;
    whiteboardStartedRef.current = false;
    setShowLocalScreenPreview(false);
    setIsSharingScreen(false);
    setIsScreenFullscreen(false);
    setIsSlideshowFullscreen(false);
    setIsWhiteboardOpen(false);
    setShowQuestionDrawer(false);
    setLiveQuestion(null);
    setLiveScreenLaserStyle(null);
    setLiveLaserPos(null);
    setDrawTool('none');
    sendScreenLaser(null, true);
    relayScreenFrameToAll('stop');
    fetch('/api/agent/broadcast/stop', {
      method: 'POST',
      headers: getStaffAuthHeaders(true),
      keepalive: true
    }).catch(() => {});
    fetch('/api/agent/broadcast/stop-all', {
      method: 'POST',
      headers: getStaffAuthHeaders(true),
      body: JSON.stringify({ clearHistory: false }),
      keepalive: true
    }).catch(() => {});
    if (toastMsg) {
      onShowToast(toastMsg, 'info');
    }
  }, [relayScreenFrameToAll, sendScreenLaser, onShowToast]);

  const stopScreenShare = () => {
    stopAllStudentBroadcasts('تم إيقاف البث وفصل كل العروض من عند المتدربين ✅');
  };

  useEffect(() => {
    const onDesktopToggleShare = (evt: Event) => {
      const detail = (evt as CustomEvent)?.detail;
      if (detail && typeof detail.markHandled === 'function') {
        detail.markHandled();
      }
      if (isSharingScreenRef.current) {
        stopScreenShare();
      } else {
        startScreenShare('screen');
      }
    };
    window.addEventListener('nagah:desktop-toggle-screen-share', onDesktopToggleShare);
    return () => window.removeEventListener('nagah:desktop-toggle-screen-share', onDesktopToggleShare);
  }, []);

  // Toggle broadcasting current PDF slide to students (preserves existing pen/highlighter drawings!)
  const togglePdfBroadcast = async () => {
    if (isSharingScreen && studioMode === 'pdf') {
      stopScreenShare();
      return;
    }
    if (!pdfDoc) {
      if (activeFileMeta) {
        try {
          const rec = await getLocalCourseFile(activeFileMeta.id);
          if (rec?.blob) {
            const buf = await rec.blob.arrayBuffer();
            const doc = await loadPdfDocumentReliable(buf);
            setPdfDoc(doc);
            setTotalPages(doc.numPages);
            setIsNativePdfView(false);
            setStudioMode('pdf');
            isSharingScreenRef.current = true;
            setIsSharingScreen(true);
            setTimeout(() => renderPdfPage(doc, pageNumber || 1, true), 60);
            onShowToast('تم تفعيل عارض PDF التفاعلي وبث الشريحة الحالية لشاشات المعمل كاملة!', 'success');
            return;
          }
        } catch {}
        if (isNativePdfView) {
          onShowToast('سيتم بث نافذة العرض مباشرة للطلاب عبر مشاركة الشاشة...', 'info');
          await startScreenShare('screen');
          return;
        }
      }
      onShowToast('اختر ملف PDF أولاً', 'warning');
      return;
    }
    setStudioMode('pdf');
    isSharingScreenRef.current = true;
    setIsSharingScreen(true);
    const sent = broadcastCurrentPdfSnapshot('start', true);
    if (!sent) {
      renderPdfPage(pdfDoc, pageNumber, true);
    }
    onShowToast('تم بث الشريحة الحالية لشاشات المعمل كاملة مع القلم والليزر!', 'success');
  };

  // Save PDF or PowerPoint once to Laptop IndexedDB tagged by Grade/Course
  const handleAddPdfToCourseLibrary = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const isPdfFile = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
    const isPptFile = /\.(ppt|pptx)$/i.test(file.name) || file.type.includes('powerpoint') || file.type.includes('presentationml');
    if (!isPdfFile && !isPptFile) {
      onShowToast('يرجى اختيار ملف PDF للعرض التفاعلي أو ملف باوربوينت (PPT / PPTX)', 'warning');
      return;
    }

    try {
      setIsPdfLoading(true);
      const savedMeta = await saveLocalCourseFile({
        courseId: courseId || 'general',
        courseName,
        groupName,
        gradeKey: resolvedGradeKey,
        gradeLabel: resolvedGradeLabel,
        fileName: file.name,
        fileType: isPptFile ? 'ppt' : 'pdf',
        fileSize: file.size,
        blob: file
      });
      await refreshCourseFiles();
      if (isPptFile) {
        setStudioMode('screen');
        onShowToast(`تم حفظ عرض الباوربوينت "${file.name}" في ملفات ${resolvedGradeLabel} — يمكنك إرساله للطلاب أو بث شاشته مباشرة`, 'success');
      } else {
        await openLocalPdfBlob(file, savedMeta);
        onShowToast(`تم حفظ "${file.name}" في كتب ${resolvedGradeLabel} محلياً على جهازك`, 'success');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر حفظ الملف محلياً', 'error');
    } finally {
      setIsPdfLoading(false);
    }
  };

  const loadPdfDocumentReliable = async (buf: ArrayBuffer) => {
    return loadPdfDocumentWithRescue(buf);
  };

  const openLocalPdfBlob = async (blob: Blob, meta: LocalCourseFileMeta) => {
    setIsPdfLoading(true);
    const nextBlobUrl = URL.createObjectURL(blob);
    setPdfBlobUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextBlobUrl;
    });
    try {
      const buf = await blob.arrayBuffer();
      const doc = await loadPdfDocumentReliable(buf);
      setPdfDoc(doc);
      setActiveFileMeta(meta);
      setLastOpenedBookId(resolvedGradeKey, meta.id);
      setTotalPages(doc.numPages);
      setPageNumber(1);
      setPdfZoom(1);
      setIsNativePdfView(false);
      setStudioMode('pdf');
      clearDrawingLayer();
    } catch (err: any) {
      console.warn('[LabPresentationStudio] PDF.js load failed, switching to native PDF viewer:', err?.message || err);
      setPdfDoc(null);
      setActiveFileMeta(meta);
      setLastOpenedBookId(resolvedGradeKey, meta.id);
      setTotalPages(1);
      setPageNumber(1);
      const canUseNative = Boolean(nextBlobUrl && typeof window !== 'undefined');
      setIsNativePdfView(canUseNative);
      setStudioMode('pdf');
      if (err?.name === 'PasswordException') {
        setIsNativePdfView(false);
        onShowToast(`ملف "${meta.fileName}" محمي بكلمة مرور ولا يمكن فتحه تلقائياً`, 'warning');
      } else if (canUseNative) {
        onShowToast(`تم فتح "${meta.fileName}" بعارض PDF المدمج (يمكنك تصفحه أو إرساله للطلاب مباشرة)`, 'info');
      } else {
        onShowToast(`تعذر قراءة صفحات ملف "${meta.fileName}" — تأكد أن الملف PDF سليم وغير محمي بكلمة مرور`, 'warning');
      }
    } finally {
      setIsPdfLoading(false);
    }
  };

  const handleOpenSavedCourseFile = async (meta: LocalCourseFileMeta) => {
    const record = await getLocalCourseFile(meta.id);
    if (!record) {
      onShowToast('الملف غير موجود على هذا الجهاز', 'warning');
      return;
    }
    if (meta.fileType === 'ppt' || /\.(ppt|pptx)$/i.test(meta.fileName)) {
      try {
        const blobUrl = URL.createObjectURL(record.blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = meta.fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
      } catch {}
      setStudioMode('screen');
      setShareSourceType('powerpoint');
      onShowToast(`تم تجهيز وفتح "${meta.fileName}" — افتحه ثم اضغط «بث باوربوينت»، أو اضغط «إرسال» لوصوله لأجهزة الطلاب فوراً`, 'success');
      return;
    }
    await openLocalPdfBlob(record.blob, meta);
  };

  // Auto-open the Grade's saved PDF book automatically when entering PDF tab for that grade!
  useEffect(() => {
    const pdfCourseFiles = courseFiles.filter((f) => f.fileType !== 'ppt' && !/\.(ppt|pptx)$/i.test(f.fileName));
    if (studioMode !== 'pdf' || pdfCourseFiles.length === 0) return;
    const gradeSessionKey = `${resolvedGradeKey}:${courseId}`;
    const activeBelongsToGrade = activeFileMeta && pdfCourseFiles.some((f) => f.id === activeFileMeta.id);
    if (activeBelongsToGrade || autoOpenedGradeRef.current === gradeSessionKey) return;
    autoOpenedGradeRef.current = gradeSessionKey;
    const lastId = getLastOpenedBookId(resolvedGradeKey);
    const preferred = pdfCourseFiles.find((f) => f.id === lastId) || pdfCourseFiles[0];
    if (preferred) {
      handleOpenSavedCourseFile(preferred);
    }
  }, [studioMode, courseFiles, resolvedGradeKey, courseId, activeFileMeta]);

  const handleDeleteSavedCourseFile = async (id: string) => {
    const target = courseFiles.find((f) => f.id === id);
    await deleteLocalCourseFile(id);
    if (activeFileMeta?.id === id) {
      setPdfDoc(null);
      setActiveFileMeta(null);
      setTotalPages(0);
    }
    // Also remove from server & all students if this file was pushed to the lab
    if (target?.fileName) {
      const matchedPushed = pushedFilesList.find(
        (pf) => String(pf.fileName || '').trim().toLowerCase() === String(target.fileName || '').trim().toLowerCase()
      );
      if (matchedPushed) {
        fetch(`/api/agent/push-file/${encodeURIComponent(matchedPushed.id)}?fileName=${encodeURIComponent(matchedPushed.fileName)}`, {
          method: 'DELETE',
          headers: getStaffAuthHeaders()
        })
          .then((r) => r.json())
          .then((d) => {
            if (Array.isArray(d?.remaining)) setPushedFilesList(d.remaining);
          })
          .catch(() => {});
      }
    }
    await refreshCourseFiles();
    onShowToast('تم حذف الملف من جهازك ومن شاشات الطلاب إن كان مرسلاً', 'info');
  };

  // Drawing handlers on PDF canvas (Pen + True Multiply Translucent Highlighter!)
  const getCanvasPoint = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    };
  };

  const startDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (drawTool === 'none' || drawTool === 'laser' || !drawCanvasRef.current) return;
    const penCanvas = drawCanvasRef.current;
    const hlCanvas = pdfHighlighterCanvasRef.current;
    const penCtx = penCanvas.getContext('2d');
    const hlCtx = hlCanvas?.getContext('2d') || null;
    if (!penCtx) return;

    try {
      drawHistoryRef.current.push({
        pen: penCtx.getImageData(0, 0, penCanvas.width, penCanvas.height),
        hl: hlCtx && hlCanvas ? hlCtx.getImageData(0, 0, hlCanvas.width, hlCanvas.height) : undefined
      });
      if (drawHistoryRef.current.length > 20) drawHistoryRef.current.shift();
      setCanUndoDraw(true);
    } catch {}

    isDrawingRef.current = true;
    const pt = getCanvasPoint(e, penCanvas);
    pdfStrokePointsRef.current = [pt];

    if (drawTool === 'highlighter' && hlCanvas && hlCtx) {
      try {
        pdfStrokeBaseRef.current = hlCtx.getImageData(0, 0, hlCanvas.width, hlCanvas.height);
      } catch {
        pdfStrokeBaseRef.current = null;
      }
    } else if (drawTool === 'pen') {
      try {
        pdfStrokeBaseRef.current = penCtx.getImageData(0, 0, penCanvas.width, penCanvas.height);
      } catch {
        pdfStrokeBaseRef.current = null;
      }
    } else if (drawTool === 'eraser') {
      pdfStrokeBaseRef.current = null;
      penCtx.beginPath();
      penCtx.moveTo(pt.x, pt.y);
      if (hlCtx) {
        hlCtx.beginPath();
        hlCtx.moveTo(pt.x, pt.y);
      }
    }
  };

  const moveDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || drawTool === 'none' || drawTool === 'laser' || !drawCanvasRef.current) return;
    const penCanvas = drawCanvasRef.current;
    const hlCanvas = pdfHighlighterCanvasRef.current;
    const penCtx = penCanvas.getContext('2d');
    const hlCtx = hlCanvas?.getContext('2d') || null;
    if (!penCtx) return;

    const pt = getCanvasPoint(e, penCanvas);

    if (drawTool === 'eraser') {
      penCtx.save();
      penCtx.globalCompositeOperation = 'destination-out';
      penCtx.lineCap = 'round';
      penCtx.lineJoin = 'round';
      penCtx.lineWidth = 36;
      penCtx.strokeStyle = 'rgba(0,0,0,1)';
      penCtx.lineTo(pt.x, pt.y);
      penCtx.stroke();
      penCtx.restore();

      if (hlCtx) {
        hlCtx.save();
        hlCtx.globalCompositeOperation = 'destination-out';
        hlCtx.lineCap = 'round';
        hlCtx.lineJoin = 'round';
        hlCtx.lineWidth = 36;
        hlCtx.strokeStyle = 'rgba(0,0,0,1)';
        hlCtx.lineTo(pt.x, pt.y);
        hlCtx.stroke();
        hlCtx.restore();
      }
      const nowErase = Date.now();
      if (isSharingScreen && studioMode === 'pdf' && pdfCanvasRef.current && nowErase - lastLiveDrawSendAtRef.current >= 300) {
        lastLiveDrawSendAtRef.current = nowErase;
        broadcastCurrentPdfSnapshot('frame', false);
      }
      return;
    }

    pdfStrokePointsRef.current.push(pt);

    if (drawTool === 'highlighter' && hlCtx) {
      // Single-pass replay on dedicated Multiply-blended highlighter layer -> zero alpha buildup, 100% legible text!
      if (pdfStrokeBaseRef.current) {
        hlCtx.putImageData(pdfStrokeBaseRef.current, 0, 0);
      }
      renderSmoothStroke(hlCtx, pdfStrokePointsRef.current, selectedStudioHighlighter.hex, 30, true, 'source-over');
    } else if (drawTool === 'pen') {
      if (pdfStrokeBaseRef.current) {
        penCtx.putImageData(pdfStrokeBaseRef.current, 0, 0);
      }
      renderSmoothStroke(penCtx, pdfStrokePointsRef.current, penColor, 4.5, false, 'source-over');
    }

    // Stream live writing strokes automatically to students every ~350ms
    const now = Date.now();
    if (isSharingScreen && studioMode === 'pdf' && pdfCanvasRef.current && now - lastLiveDrawSendAtRef.current >= 350) {
      lastLiveDrawSendAtRef.current = now;
      const frame = composeAnnotatedCanvasDataUrl(
        pdfCanvasRef.current,
        drawCanvasRef.current,
        pdfHighlighterCanvasRef.current,
        0.7
      );
      if (frame) {
        relayScreenFrameToAll('frame', {
          sourceType: 'pdf',
          title: activeFileMeta?.fileName || resolvedGradeLabel,
          slideIndex: pageNumber,
          totalSlides: totalPages,
          frame
        });
      }
    }
  };

  const endDraw = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    // Smart Marker geometric snap: smoothly straightens lines/underlines/circles/rectangles on pen strokes
    // (pure deterministic local geometry — zero fake OCR claims)
    if (smartMarkerEnabled && drawTool === 'pen' && drawCanvasRef.current && pdfStrokePointsRef.current.length >= 5) {
      const snapped = detectAndSnapShape(pdfStrokePointsRef.current);
      if (snapped) {
        const penCtx = drawCanvasRef.current.getContext('2d');
        if (penCtx) {
          if (pdfStrokeBaseRef.current) {
            penCtx.putImageData(pdfStrokeBaseRef.current, 0, 0);
          }
          drawRecognizedShape(penCtx, snapped, penColor, 4.5);
        }
      }
    }

    pdfStrokePointsRef.current = [];
    pdfStrokeBaseRef.current = null;
    if (isSharingScreen && studioMode === 'pdf' && pdfCanvasRef.current) {
      const frame = composeAnnotatedCanvasDataUrl(
        pdfCanvasRef.current,
        drawCanvasRef.current,
        pdfHighlighterCanvasRef.current,
        0.74
      );
      if (frame) {
        relayScreenFrameToAll('frame', {
          sourceType: 'pdf',
          title: activeFileMeta?.fileName || resolvedGradeLabel,
          slideIndex: pageNumber,
          totalSlides: totalPages,
          frame,
          forceHttp: true
        });
      }
    }
  };

  const undoDraw = () => {
    const penCanvas = drawCanvasRef.current;
    const hlCanvas = pdfHighlighterCanvasRef.current;
    if (!penCanvas || drawHistoryRef.current.length === 0) return;
    const penCtx = penCanvas.getContext('2d');
    const hlCtx = hlCanvas?.getContext('2d') || null;
    const prev = drawHistoryRef.current.pop();
    if (prev?.pen && penCtx) penCtx.putImageData(prev.pen, 0, 0);
    if (prev?.hl && hlCtx) hlCtx.putImageData(prev.hl, 0, 0);
    setCanUndoDraw(drawHistoryRef.current.length > 0);
    if (isSharingScreen && studioMode === 'pdf' && pdfCanvasRef.current) {
      const frame = composeAnnotatedCanvasDataUrl(
        pdfCanvasRef.current,
        drawCanvasRef.current,
        pdfHighlighterCanvasRef.current,
        0.74
      );
      if (frame) {
        relayScreenFrameToAll('frame', {
          sourceType: 'pdf',
          title: activeFileMeta?.fileName || resolvedGradeLabel,
          slideIndex: pageNumber,
          totalSlides: totalPages,
          frame,
          forceHttp: true
        });
      }
    }
  };

  const clearDrawingLayer = () => {
    if (drawCanvasRef.current) {
      const ctx = drawCanvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, drawCanvasRef.current.width, drawCanvasRef.current.height);
    }
    if (pdfHighlighterCanvasRef.current) {
      const hlCtx = pdfHighlighterCanvasRef.current.getContext('2d');
      hlCtx?.clearRect(0, 0, pdfHighlighterCanvasRef.current.width, pdfHighlighterCanvasRef.current.height);
    }
    drawHistoryRef.current = [];
    setCanUndoDraw(false);
    if (isSharingScreen && studioMode === 'pdf' && pdfCanvasRef.current) {
      const frame = composeAnnotatedCanvasDataUrl(pdfCanvasRef.current, null, null, 0.74);
      if (frame) {
        relayScreenFrameToAll('frame', {
          sourceType: 'pdf',
          title: activeFileMeta?.fileName || resolvedGradeLabel,
          slideIndex: pageNumber,
          totalSlides: totalPages,
          frame,
          forceHttp: true
        });
      }
    }
  };

  // Live Annotation Drawing Handlers over Shared PowerPoint / Screen Video (Pen + Multiply Highlighter!)
  const syncScreenOverlaySize = () => {
    const video = videoRef.current;
    const overlay = screenDrawCanvasRef.current;
    const hlOverlay = screenHighlighterCanvasRef.current;
    const targetW = video?.videoWidth || 1280;
    const targetH = video?.videoHeight || 720;
    const preserveResize = (layerCanvas: HTMLCanvasElement | null) => {
      if (!layerCanvas || (layerCanvas.width === targetW && layerCanvas.height === targetH)) return;
      let backup: HTMLCanvasElement | null = null;
      if (layerCanvas.width > 0 && layerCanvas.height > 0) {
        backup = document.createElement('canvas');
        backup.width = layerCanvas.width;
        backup.height = layerCanvas.height;
        backup.getContext('2d')?.drawImage(layerCanvas, 0, 0);
      }
      layerCanvas.width = targetW;
      layerCanvas.height = targetH;
      if (backup) {
        layerCanvas.getContext('2d')?.drawImage(backup, 0, 0, targetW, targetH);
      }
    };
    preserveResize(overlay);
    preserveResize(hlOverlay);
  };

  const startScreenDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (drawTool === 'none' || drawTool === 'laser' || !screenDrawCanvasRef.current) return;
    syncScreenOverlaySize();
    isScreenDrawingRef.current = true;
    const penCanvas = screenDrawCanvasRef.current;
    const hlCanvas = screenHighlighterCanvasRef.current;
    const penCtx = penCanvas.getContext('2d');
    const hlCtx = hlCanvas?.getContext('2d') || null;
    if (!penCtx) return;

    const pt = getCanvasPoint(e, penCanvas);
    screenStrokePointsRef.current = [pt];

    if (drawTool === 'highlighter' && hlCanvas && hlCtx) {
      try {
        screenStrokeBaseRef.current = hlCtx.getImageData(0, 0, hlCanvas.width, hlCanvas.height);
      } catch {
        screenStrokeBaseRef.current = null;
      }
    } else if (drawTool === 'pen') {
      try {
        screenStrokeBaseRef.current = penCtx.getImageData(0, 0, penCanvas.width, penCanvas.height);
      } catch {
        screenStrokeBaseRef.current = null;
      }
    } else if (drawTool === 'eraser') {
      screenStrokeBaseRef.current = null;
      penCtx.beginPath();
      penCtx.moveTo(pt.x, pt.y);
      if (hlCtx) {
        hlCtx.beginPath();
        hlCtx.moveTo(pt.x, pt.y);
      }
    }
  };

  const moveScreenDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isScreenDrawingRef.current || drawTool === 'none' || drawTool === 'laser' || !screenDrawCanvasRef.current) return;
    const penCanvas = screenDrawCanvasRef.current;
    const penCtx = penCanvas.getContext('2d');
    const hlCtx = screenHighlighterCanvasRef.current?.getContext('2d') || null;
    if (!penCtx) return;

    const pt = getCanvasPoint(e, penCanvas);

    if (drawTool === 'eraser') {
      penCtx.save();
      penCtx.globalCompositeOperation = 'destination-out';
      penCtx.lineCap = 'round';
      penCtx.lineJoin = 'round';
      penCtx.lineWidth = 36;
      penCtx.strokeStyle = 'rgba(0,0,0,1)';
      penCtx.lineTo(pt.x, pt.y);
      penCtx.stroke();
      penCtx.restore();

      if (hlCtx) {
        hlCtx.save();
        hlCtx.globalCompositeOperation = 'destination-out';
        hlCtx.lineCap = 'round';
        hlCtx.lineJoin = 'round';
        hlCtx.lineWidth = 36;
        hlCtx.strokeStyle = 'rgba(0,0,0,1)';
        hlCtx.lineTo(pt.x, pt.y);
        hlCtx.stroke();
        hlCtx.restore();
      }
      return;
    }

    screenStrokePointsRef.current.push(pt);
    if (drawTool === 'highlighter' && hlCtx) {
      if (screenStrokeBaseRef.current) {
        hlCtx.putImageData(screenStrokeBaseRef.current, 0, 0);
      }
      renderSmoothStroke(hlCtx, screenStrokePointsRef.current, selectedStudioHighlighter.hex, 28, true, 'source-over');
    } else if (drawTool === 'pen') {
      if (screenStrokeBaseRef.current) {
        penCtx.putImageData(screenStrokeBaseRef.current, 0, 0);
      }
      renderSmoothStroke(penCtx, screenStrokePointsRef.current, penColor, 5, false, 'source-over');
    }
  };

  const endScreenDraw = () => {
    if (!isScreenDrawingRef.current) return;
    isScreenDrawingRef.current = false;
    screenStrokePointsRef.current = [];
    screenStrokeBaseRef.current = null;
  };

  const clearScreenDrawingLayer = () => {
    if (screenDrawCanvasRef.current) {
      const ctx = screenDrawCanvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, screenDrawCanvasRef.current.width, screenDrawCanvasRef.current.height);
    }
    if (screenHighlighterCanvasRef.current) {
      const hlCtx = screenHighlighterCanvasRef.current.getContext('2d');
      hlCtx?.clearRect(0, 0, screenHighlighterCanvasRef.current.width, screenHighlighterCanvasRef.current.height);
    }
  };

  // Capture Snapshot for AI Snip-to-MCQ from EITHER live PowerPoint/Screen (+ marker strokes) OR PDF!
  const openSnipFromActiveSource = () => {
    let dataUrl = '';
    if (studioMode === 'pdf' && pdfCanvasRef.current) {
      dataUrl = composeAnnotatedCanvasDataUrl(
        pdfCanvasRef.current,
        drawCanvasRef.current,
        pdfHighlighterCanvasRef.current,
        0.88
      );
    } else if (videoRef.current && videoRef.current.readyState >= 2) {
      const c = document.createElement('canvas');
      c.width = videoRef.current.videoWidth || 1280;
      c.height = videoRef.current.videoHeight || 720;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, c.width, c.height);
        if (screenHighlighterCanvasRef.current && screenHighlighterCanvasRef.current.width > 0) {
          ctx.globalCompositeOperation = 'multiply';
          ctx.drawImage(screenHighlighterCanvasRef.current, 0, 0, c.width, c.height);
          ctx.globalCompositeOperation = 'source-over';
        }
        if (screenDrawCanvasRef.current && screenDrawCanvasRef.current.width > 0) {
          ctx.drawImage(screenDrawCanvasRef.current, 0, 0, c.width, c.height);
        }
        dataUrl = c.toDataURL('image/png');
      }
    }
    if (!dataUrl) {
      onShowToast('افتح ملف PDF أو ابدأ مشاركة الباوربوينت أولاً لالتقاط سؤال', 'warning');
      return;
    }
    setSnipSnapshot(dataUrl);
    setSnipRect(null);
    setSnipStart(null);
    setIsSnipMode(true);
  };

  const handleSnipMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setSnipStart({ x, y });
    setSnipRect({ x, y, w: 0, h: 0 });
  };

  const handleSnipMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!snipStart) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const curX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const curY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    setSnipRect({
      x: Math.min(snipStart.x, curX),
      y: Math.min(snipStart.y, curY),
      w: Math.abs(curX - snipStart.x),
      h: Math.abs(curY - snipStart.y)
    });
  };

  const handleSnipMouseUp = () => {
    setSnipStart(null);
  };

  const analyzeCroppedQuestionWithAi = async () => {
    if (!snipImgRef.current || !snipRect || snipRect.w < 24 || snipRect.h < 20) {
      onShowToast('ارسم مربعاً حول السؤال واختياراته أولاً', 'warning');
      return;
    }
    setIsAnalyzingSnip(true);
    try {
      const img = snipImgRef.current;
      const scaleX = img.naturalWidth / img.clientWidth;
      const scaleY = img.naturalHeight / img.clientHeight;
      const cropCanvas = document.createElement('canvas');
      cropCanvas.width = Math.max(1, Math.floor(snipRect.w * scaleX));
      cropCanvas.height = Math.max(1, Math.floor(snipRect.h * scaleY));
      const ctx = cropCanvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(
        img,
        snipRect.x * scaleX,
        snipRect.y * scaleY,
        snipRect.w * scaleX,
        snipRect.h * scaleY,
        0,
        0,
        cropCanvas.width,
        cropCanvas.height
      );

      // Keep cropped preview compact for both AI and student screens
      const croppedBase64 = cropCanvas.toDataURL('image/jpeg', 0.86);

      const res = await fetch('/api/ai/snip-question', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({ imageBase64: croppedBase64 })
      });
      const data = await res.json();

      if (data?.success) {
        const cleanCrop = croppedBase64.length < 380000 ? croppedBase64 : null;
        setSnipRawCrop(cleanCrop);
        // Send ONLY the clean converted question & options by default (not the raw cropped screenshot!)
        setAttachSnipImage(Boolean(data.fallback && cleanCrop));
        setDraftQuestion({
          type: data.type === 'true_false' ? 'true_false' : 'choices',
          questionText: data.fallback ? '' : (data.questionText || ''),
          questionImage: data.fallback && cleanCrop ? cleanCrop : undefined,
          options: Array.isArray(data.options) && data.options.length >= 2
            ? data.options
            : [
                { key: 'A', label: 'أ', color: OPTION_COLORS[0] },
                { key: 'B', label: 'ب', color: OPTION_COLORS[1] },
                { key: 'C', label: 'ج', color: OPTION_COLORS[2] },
                { key: 'D', label: 'د', color: OPTION_COLORS[3] }
              ],
          correctAnswers: Array.isArray(data.suggestedCorrectKeys) ? data.suggestedCorrectKeys : [],
          defaultPoints: 10,
          revealed: false,
          closed: false,
          answers: {}
        });
        setIsSnipMode(false);
        setShowQuestionDrawer(true);
        if (data.fallback) {
          onShowToast('تعذر قراءة النص تلقائياً الآن — عدّل السؤال والاختيارات ثم اضغط إرسال للمعمل', 'warning');
        } else {
          onShowToast('تم تحويل المحتوى إلى سؤال تفاعلي بنجاح ✨ — راجعه ثم اضغط إرسال للمعمل', 'success');
        }
      } else {
        throw new Error(data?.error || 'فشل تحليل الصورة');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر تحويل اللقطة إلى سؤال', 'error');
    } finally {
      setIsAnalyzingSnip(false);
    }
  };

  // Launch interactive MCQ question instantly to ALL lab screens
  const handleLaunchQuestion = async () => {
    setIsSendingQuestion(true);
    try {
      const res = await fetch('/api/lab/quick-question/broadcast', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          type: draftQuestion.type,
          questionText: draftQuestion.questionText,
          questionImage: draftQuestion.questionImage,
          options: draftQuestion.options,
          correctAnswers: draftQuestion.correctAnswers,
          defaultPoints: draftQuestion.defaultPoints || 10,
          groupId: groupId || undefined,
          groupName: groupName || undefined,
          courseId: courseId || undefined,
          gradeKey: resolvedGradeKey !== 'general' ? resolvedGradeKey : undefined,
          gradeLabel: resolvedGradeLabel || undefined
        })
      });
      const data = await res.json();
      if (data?.success && data.question) {
        setLiveQuestion(normalizeServerQuestion(data.question));
        setSelectedRevealKeys(draftQuestion.correctAnswers || []);
        setRewardPoints(draftQuestion.defaultPoints || 10);
        setShowQuestionDrawer(false);
        onShowToast('تم إطلاق السؤال فوراً على شاشات الطلاب 🚀', 'success');
      } else {
        throw new Error(data?.error || 'تعذر الإرسال');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر إطلاق السؤال', 'error');
    } finally {
      setIsSendingQuestion(false);
    }
  };

  const toggleCorrectKey = (key: string) => {
    setSelectedRevealKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  // Confirm correct answer(s) (1 or multiple!) & auto-award points (default 10)
  const handleRevealAndAward = async () => {
    if (!liveQuestion) return;
    if (selectedRevealKeys.length === 0) {
      onShowToast('حدد إجابة صحيحة واحدة على الأقل (أو أكثر)', 'warning');
      return;
    }
    setIsRevealing(true);
    try {
      const res = await fetch('/api/lab/quick-question/reveal', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          correctAnswers: selectedRevealKeys,
          pointsToAward: rewardPoints
        })
      });
      const data = await res.json();
      if (data?.success) {
        setLiveQuestion(normalizeServerQuestion(data.question));
        onShowToast(
          `تم اعتماد الإجابة ومنح ${rewardPoints} نقطة لـ ${data.correctCount || 0} طالب صحيح 🌟`,
          'success'
        );
      } else {
        throw new Error(data?.error || 'فشل الاعتماد');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر اعتماد الإجابات', 'error');
    } finally {
      setIsRevealing(false);
    }
  };

  const handleClearQuestion = async () => {
    try {
      await fetch('/api/lab/quick-question/clear', {
        method: 'POST',
        headers: getStaffAuthHeaders(true)
      });
      setLiveQuestion(null);
      setSelectedRevealKeys([]);
    } catch {}
  };

  // Push PDF file or web link to all lab students immediately
  const handlePushLink = async () => {
    const cleanUrl = linkUrl.trim();
    if (!cleanUrl) {
      onShowToast('أدخل الرابط أولاً', 'warning');
      return;
    }
    if (/^(javascript|data|vbscript|file):/i.test(cleanUrl)) {
      onShowToast('نوع الرابط غير مسموح — يُسمح بروابط الويب الآمنة (https / http) فقط', 'warning');
      return;
    }
    const normalized = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl}`;
    try {
      const parsed = new URL(normalized);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        onShowToast('يُسمح بروابط http أو https فقط', 'warning');
        return;
      }
    } catch {
      onShowToast('صيغة الرابط غير صحيحة', 'warning');
      return;
    }
    setIsPushing(true);
    try {
      const res = await fetch('/api/agent/open-url', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          url: normalized,
          title: linkTitle.trim() || normalized,
          groupId: groupId || undefined,
          groupName: groupName || undefined,
          courseId: courseId || undefined,
          gradeKey: resolvedGradeKey !== 'general' ? resolvedGradeKey : undefined,
          gradeLabel: resolvedGradeLabel || undefined,
          allowUnassignedLab: true,
          broadcastToAllLab: true
        })
      });
      const data = await res.json();
      if (data?.success) {
        onShowToast('تم إرسال الرابط لحظياً لكل شاشات المعمل!', 'success');
        setLinkUrl('');
        setLinkTitle('');
      } else {
        throw new Error(data?.error || 'فشل الإرسال');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'الرابط غير صالح', 'error');
    } finally {
      setIsPushing(false);
    }
  };

  const refreshPushedFilesList = useCallback(async () => {
    try {
      const res = await fetch('/api/agent/pushed-files', { headers: getStaffAuthHeaders() });
      const data = await res.json();
      if (data?.success && Array.isArray(data.files)) {
        setPushedFilesList(data.files);
      }
    } catch {}
  }, []);

  useEffect(() => {
    refreshPushedFilesList();
  }, [refreshPushedFilesList]);

  const handleDeletePushedFile = async (fileId: string, fileName: string) => {
    setDeletingFileId(fileId);
    try {
      const res = await fetch(
        `/api/agent/push-file/${encodeURIComponent(fileId)}?fileName=${encodeURIComponent(fileName || '')}`,
        {
          method: 'DELETE',
          headers: getStaffAuthHeaders()
        }
      );
      const data = await res.json();
      if (data?.success) {
        setPushedFilesList(Array.isArray(data.remaining) ? data.remaining : (prev) => prev.filter((f) => f.id !== fileId));
        // Also remove any matching copy from the trainer's local course library (IndexedDB)
        const targetNorm = String(fileName || '').trim().toLowerCase();
        const matchingLocal = courseFiles.filter(
          (cf) => targetNorm && String(cf.fileName || '').trim().toLowerCase() === targetNorm
        );
        for (const m of matchingLocal) {
          await deleteLocalCourseFile(m.id).catch(() => {});
          if (activeFileMeta?.id === m.id) {
            setPdfDoc(null);
            setActiveFileMeta(null);
            setTotalPages(0);
          }
        }
        if (matchingLocal.length > 0) {
          await refreshCourseFiles();
        }
        onShowToast(`تم حذف "${fileName}" نهائياً من قاعدة البيانات وجهازك وشاشات الطلاب فوراً ✅`, 'success');
      } else {
        throw new Error(data?.error || 'تعذر حذف الملف');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر حذف الملف', 'error');
    } finally {
      setDeletingFileId(null);
    }
  };

  const handleClearAllPushedFiles = async () => {
    setDeletingFileId('__ALL__');
    try {
      const res = await fetch('/api/agent/push-files/clear-all', {
        method: 'DELETE',
        headers: getStaffAuthHeaders()
      });
      const data = await res.json();
      if (data?.success) {
        setPushedFilesList([]);
        onShowToast('تم مسح جميع الملفات المرسلة من قاعدة البيانات وشاشات الطلاب فوراً ✅', 'success');
      } else {
        throw new Error(data?.error || 'تعذر مسح الملفات');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر مسح الملفات', 'error');
    } finally {
      setDeletingFileId(null);
    }
  };

  const handlePushPdfFile = async (file: File, customDisplayName?: string) => {
    if (file.size > 12 * 1024 * 1024) {
      onShowToast('اختر ملفاً أصغر من 12 ميجا للبث الفوري عبر الشبكة المحلية', 'warning');
      return;
    }
    setIsPushing(true);
    try {
      const isImg = file.type.startsWith('image/');
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const trimmedCustom = (customDisplayName ?? pushCustomName).trim();
      let finalFileName = file.name;
      if (trimmedCustom) {
        const extMatch = file.name.match(/(\.[a-z0-9]{2,5})$/i);
        const ext = extMatch ? extMatch[1] : (isPdf ? '.pdf' : '');
        finalFileName = ext && !trimmedCustom.toLowerCase().endsWith(ext.toLowerCase()) ? `${trimmedCustom}${ext}` : trimmedCustom;
      }

      // Save locally on trainer's device (IndexedDB) organized by Grade so books stay offline with zero DB bloat
      const isPpt = /\.(ppt|pptx)$/i.test(file.name) || file.type.includes('powerpoint') || file.type.includes('presentationml');
      const inferredMime =
        file.type ||
        (isPdf
          ? 'application/pdf'
          : finalFileName.toLowerCase().endsWith('.pptx')
          ? 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
          : isPpt
          ? 'application/vnd.ms-powerpoint'
          : 'application/octet-stream');

      try {
        const savedMeta = await saveLocalCourseFile({
          courseId: courseId || 'general',
          courseName,
          groupName,
          gradeKey: resolvedGradeKey,
          gradeLabel: resolvedGradeLabel,
          fileName: finalFileName,
          fileType: isPdf ? 'pdf' : isPpt ? 'ppt' : isImg ? 'image' : 'other',
          fileSize: file.size,
          blob: file
        });
        setCourseFiles((prev) => (prev.some((f) => f.fileName === savedMeta.fileName) ? prev : [savedMeta, ...prev]));
      } catch {}

      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/agent/push-file', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          fileName: finalFileName,
          fileBase64: dataUrl,
          fileType: inferredMime,
          courseId,
          courseName,
          groupId,
          groupName,
          gradeKey: resolvedGradeKey !== 'general' ? resolvedGradeKey : undefined,
          gradeLabel: resolvedGradeLabel || undefined,
          trainerName,
          linkToRecap: linkPushToRecap,
          openImmediately: true,
          allowUnassignedLab: true,
          broadcastToAllLab: true
        })
      });
      const data = await res.json();
      if (data?.success) {
        setPushCustomName('');
        if (Array.isArray(data.pushedFilesList)) {
          setPushedFilesList(data.pushedFilesList);
        }
        sendBrowseControl();
        refreshGroupMaterials();
        onShowToast(
          `تم إرسال "${finalFileName}" لطلاب هذه المجموعة وحفظه في مجلد ${resolvedGradeLabel}${linkPushToRecap ? ' وملخصات المجموعة' : ''}!`,
          'success'
        );
      } else {
        throw new Error(data?.error || 'فشل إرسال الملف');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر إرسال الملف', 'error');
    } finally {
      setIsPushing(false);
    }
  };

  const handlePushActiveCoursePdf = async (meta: LocalCourseFileMeta) => {
    const rec = await getLocalCourseFile(meta.id);
    if (!rec) return;
    const low = rec.fileName.toLowerCase();
    const mime =
      low.endsWith('.pdf')
        ? 'application/pdf'
        : low.endsWith('.pptx')
        ? 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
        : low.endsWith('.ppt')
        ? 'application/vnd.ms-powerpoint'
        : rec.blob.type || 'application/octet-stream';
    await handlePushPdfFile(new File([rec.blob], rec.fileName, { type: mime }), pushCustomName || rec.fileName);
  };

  const handlePushServerMaterial = async (mat: GroupMaterialItem) => {
    if (!mat.url) {
      onShowToast('هذا العنصر ملخص نصي بدون مرفق ملف', 'info');
      return;
    }
    setIsPushing(true);
    try {
      if (mat.kind === 'link' && /^https?:\/\//i.test(mat.url)) {
        const res = await fetch('/api/agent/open-url', {
          method: 'POST',
          headers: getStaffAuthHeaders(true),
          body: JSON.stringify({
            url: mat.url,
            title: mat.title || mat.fileName,
            groupId: groupId || undefined,
            groupName: groupName || undefined,
            courseId: courseId || undefined,
            gradeKey: resolvedGradeKey !== 'general' ? resolvedGradeKey : undefined,
            gradeLabel: resolvedGradeLabel || undefined,
            allowUnassignedLab: true,
            broadcastToAllLab: true
          })
        });
        const data = await res.json();
        if (data?.success) {
          onShowToast(`تم إرسال "${mat.title}" لطلاب هذه المجموعة فوراً!`, 'success');
        } else {
          throw new Error(data?.error || 'فشل الإرسال');
        }
        return;
      }

      const low = `${mat.fileName} ${mat.url}`.toLowerCase();
      const mime =
        mat.fileType ||
        (low.includes('.pdf')
          ? 'application/pdf'
          : low.includes('.pptx')
          ? 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
          : low.includes('.ppt')
          ? 'application/vnd.ms-powerpoint'
          : 'application/octet-stream');

      const res = await fetch('/api/agent/push-file', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          fileName: mat.fileName || mat.title,
          fileUrl: mat.url,
          fileType: mime,
          courseId,
          courseName,
          groupId,
          groupName,
          gradeKey: resolvedGradeKey !== 'general' ? resolvedGradeKey : undefined,
          gradeLabel: resolvedGradeLabel || undefined,
          trainerName,
          linkToRecap: false,
          openImmediately: true
        })
      });
      const data = await res.json();
      if (data?.success) {
        if (Array.isArray(data.pushedFilesList)) {
          setPushedFilesList(data.pushedFilesList);
        }
        onShowToast(`تم إرسال "${mat.fileName || mat.title}" لطلاب المجموعة فوراً!`, 'success');
      } else {
        throw new Error(data?.error || 'فشل الإرسال');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر إرسال الملف', 'error');
    } finally {
      setIsPushing(false);
    }
  };

  const handleOpenServerMaterialPdf = async (mat: GroupMaterialItem) => {
    if (!mat.url) return;
    try {
      setIsPdfLoading(true);
      const res = await fetch(mat.url);
      if (!res.ok) throw new Error('تعذر تحميل الملف');
      const blob = await res.blob();
      const meta: LocalCourseFileMeta = {
        id: `srv_${mat.id}`,
        courseId: courseId || 'general',
        courseName,
        groupName,
        gradeKey: resolvedGradeKey,
        gradeLabel: resolvedGradeLabel,
        fileName: mat.fileName || mat.title,
        fileType: 'pdf',
        fileSize: blob.size,
        savedAt: Date.now()
      };
      await openLocalPdfBlob(blob, meta);
    } catch {
      onShowToast('تعذر فتح الملف في العارض — يمكنك إرساله مباشرة للطلاب', 'warning');
    } finally {
      setIsPdfLoading(false);
    }
  };

  const totalAnswers = liveQuestion ? Object.keys(liveQuestion.answers || {}).length : 0;
  const activeParticipantsCount = Math.max(
    totalAnswers,
    Number(onlineDevicesCount || 0) || Number(presentCount || 0) || (Array.isArray(students) ? students.length : 0)
  );
  const remainingAnswersCount = Math.max(0, activeParticipantsCount - totalAnswers);

  return (
    <div className="space-y-3" dir="rtl">
      {/* Top Studio Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow-xs flex flex-wrap items-center justify-between gap-2.5">
        {/* 3 Clean Mode Buttons */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl overflow-x-auto">
          <button
            type="button"
            onClick={() => setStudioMode('screen')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              studioMode === 'screen'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
            }`}
          >
            <MonitorUp className="w-3.5 h-3.5" />
            <span>باوربوينت وشاشة</span>
          </button>
          <button
            type="button"
            onClick={() => setStudioMode('pdf')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              studioMode === 'pdf'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>PDF وشرائح</span>
          </button>
          <button
            type="button"
            onClick={() => setStudioMode('push')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              studioMode === 'push'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>ملف ورابط</span>
          </button>
        </div>

        {/* Live Status & Instant Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {(() => {
            const effectiveConnectedCount = Math.max(
              onlineStudents,
              Number(onlineDevicesCount || 0),
              students.filter((s) => s.isOnlineInLab).length
            );
            return (
              <>
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-1 rounded-full border ${
                    wsConnected || effectiveConnectedCount > 0
                      ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                      : 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                  }`}
                >
                  <Radio className={`w-3 h-3 ${wsConnected || effectiveConnectedCount > 0 ? 'animate-pulse' : ''}`} />
                  <span>
                    {wsConnected ? 'بث لحظي' : 'متصل'} · {effectiveConnectedCount} جهاز متصل
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 dark:text-slate-300" title="إجمالي الأجهزة والطلاب المتصلين بالمعمل الآن">
                  <Users className="w-3.5 h-3.5" />
                  <span className="tabular-nums">{effectiveConnectedCount}</span>
                </span>
              </>
            );
          })()}
          <button
            type="button"
            onClick={() => setIsWhiteboardOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
            title="فتح السبورة البيضاء الذكية على كامل الشاشة مع البث المباشر للطلاب"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>السبورة البيضاء</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setDraftQuestion({
                type: 'choices',
                questionText: '',
                questionImage: undefined,
                options: [
                  { key: 'A', label: 'أ', color: OPTION_COLORS[0] },
                  { key: 'B', label: 'ب', color: OPTION_COLORS[1] },
                  { key: 'C', label: 'ج', color: OPTION_COLORS[2] },
                  { key: 'D', label: 'د', color: OPTION_COLORS[3] }
                ],
                correctAnswers: [],
                defaultPoints: 10,
                revealed: false,
                closed: false,
                answers: {}
              });
              setShowQuestionDrawer(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>سؤال سريع</span>
          </button>
          <button
            type="button"
            onClick={() => stopAllStudentBroadcasts('تم إغلاق صالة البث وفصل كل العروض والملفات من عند المتدربين ✅')}
            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1 cursor-pointer shadow-xs"
            title="فصل البث والملفات والسبورة والشاشة من عند كل المتدربين فوراً"
          >
            <StopCircle className="w-3.5 h-3.5" />
            <span>إيقاف البث عن المتدربين</span>
          </button>
        </div>
      </div>

      {/* GROUP MATERIALS & PDF / POWERPOINT / RECAP QUICK PICKER BAR (Top of Screen & PDF & Push) */}
      {(courseFiles.length > 0 || groupMaterials.length > 0 || loadingGroupMaterials) && (
        <div className="bg-gradient-to-l from-indigo-50 via-white to-amber-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/30 border border-indigo-200/90 dark:border-indigo-800/60 rounded-2xl p-2.5 sm:p-3 shadow-xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FolderOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span className="text-xs font-black text-slate-900 dark:text-white truncate">
                ملفات وعروض وملخصات {groupName || resolvedGradeLabel}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300">
                {courseFiles.length + groupMaterials.length} عنصر
              </span>
            </div>
            {loadingGroupMaterials && (
              <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" />
                جاري التحديث...
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {courseFiles.map((meta) => {
              const isPpt = meta.fileType === 'ppt' || /\.(ppt|pptx)$/i.test(meta.fileName);
              return (
                <div
                  key={`local_${meta.id}`}
                  className="shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs text-xs"
                >
                  <button
                    type="button"
                    onClick={() => handleOpenSavedCourseFile(meta)}
                    className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 cursor-pointer max-w-[175px]"
                    title={isPpt ? 'عرض باوربوينت محفوظ للمجموعة' : 'فتح الكتاب في عارض الشرائح'}
                  >
                    {isPpt ? (
                      <Presentation className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                    ) : (
                      <FileText className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    )}
                    <span className="truncate">{meta.fileName}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isPushing}
                    onClick={() => handlePushActiveCoursePdf(meta)}
                    title="إرسال هذا الملف لطلاب هذه المجموعة فوراً"
                    className="px-2 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white dark:bg-emerald-500/20 dark:text-emerald-300 dark:hover:bg-emerald-600 text-[10px] font-black cursor-pointer transition-colors"
                  >
                    إرسال
                  </button>
                </div>
              );
            })}

            {groupMaterials.map((mat) => {
              const isPpt = mat.kind === 'ppt';
              const isPdf = mat.kind === 'pdf';
              return (
                <div
                  key={`srv_${mat.source}_${mat.id}`}
                  className="shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-indigo-200/80 dark:border-indigo-700/60 shadow-2xs text-xs"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (isPdf && mat.url) {
                        handleOpenServerMaterialPdf(mat);
                      } else if (isPpt) {
                        if (mat.url) {
                          try {
                            const link = document.createElement('a');
                            link.href = mat.url;
                            link.download = mat.fileName || mat.title || 'presentation.pptx';
                            document.body.appendChild(link);
                            link.click();
                            link.remove();
                          } catch {}
                        }
                        setStudioMode('screen');
                        setShareSourceType('powerpoint');
                        onShowToast(`تم تجهيز "${mat.fileName || mat.title}" — افتحه ثم اضغط «بث باوربوينت» لبثه لكل أجهزة المعمل`, 'success');
                      } else if (mat.url) {
                        handlePushServerMaterial(mat);
                      }
                    }}
                    className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 cursor-pointer max-w-[185px]"
                    title={mat.subtitle || mat.title}
                  >
                    {isPpt ? (
                      <Presentation className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                    ) : isPdf ? (
                      <FileText className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    ) : mat.kind === 'link' ? (
                      <Link2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <Layers className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    )}
                    <span className="truncate">{mat.title || mat.fileName}</span>
                  </button>
                  {mat.url && (
                    <button
                      type="button"
                      disabled={isPushing}
                      onClick={() => handlePushServerMaterial(mat)}
                      title="بث وإرسال هذا الملف لطلاب المجموعة الآن"
                      className="px-2 py-0.5 rounded-lg bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white dark:bg-indigo-500/20 dark:text-indigo-300 dark:hover:bg-indigo-600 text-[10px] font-black cursor-pointer transition-colors"
                    >
                      بث للطلاب
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODE 1: LIVE POWERPOINT / SCREEN SHARE (ZERO UPLOAD, ZERO QUOTA!) */}
      {studioMode === 'screen' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-3 sm:p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <MonitorUp className="w-4 h-4 text-blue-600" />
                <span>بث نافذة الباوربوينت أو الشاشة (بدون رفع)</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                اختر نافذة PowerPoint (ليس الشاشة كاملة لتفادي تكرار الماوس) — ولشرح داخل المنصة بدون تكرار ماوس احفظ الملف كـ PDF وافتح تبويب «PDF وشرائح».
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {!isSharingScreen ? (
                <>
                  <button
                    type="button"
                    onClick={() => startScreenShare('powerpoint')}
                    className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <MonitorUp className="w-3.5 h-3.5" />
                    <span>بث باوربوينت</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startScreenShare('screen')}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <MonitorUp className="w-3.5 h-3.5" />
                    <span>مشاركة الشاشة</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={openSnipFromActiveSource}
                    className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>التقاط سؤال</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLocalScreenPreview((v) => !v)}
                    className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer border ${
                      showLocalScreenPreview
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
                    }`}
                    title="إظهار أو إخفاء معاينة الفيديو المحلية داخل نافذة المتصفح"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{showLocalScreenPreview ? 'إخفاء المعاينة' : 'معاينة محلية'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopScreenShare}
                    className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <MonitorOff className="w-3.5 h-3.5" />
                    <span>إيقاف البث</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div
            className={`${
              isScreenFullscreen && showLocalScreenPreview
                ? 'fixed inset-0 z-[120] bg-slate-950 flex flex-col'
                : 'relative bg-slate-950 aspect-video max-h-[58vh] w-full'
            } flex items-center justify-center overflow-hidden`}
          >
            {/* Keep the live video element mounted off-screen when local preview is off to completely prevent recursive Hall of Mirrors */}
            <div className={showLocalScreenPreview && isSharingScreen ? 'relative w-full h-full flex items-center justify-center' : 'fixed -left-[9999px] top-0 w-px h-px opacity-0 pointer-events-none overflow-hidden'}>
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                onLoadedMetadata={syncScreenOverlaySize}
                className="w-full h-full object-contain block"
              />
              {/* Live Multiply Highlighter + Pen Annotation Canvases + Live Laser directly over PowerPoint / Screen Share */}
              {isSharingScreen && (
                <>
                  <canvas
                    ref={screenHighlighterCanvasRef}
                    style={{ mixBlendMode: 'multiply' }}
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                  />
                  <canvas
                    ref={screenDrawCanvasRef}
                    onMouseDown={startScreenDraw}
                    onMouseMove={(e) => {
                      if (drawTool === 'laser') {
                        const el = e.currentTarget;
                        const rect = el.getBoundingClientRect();
                        const video = videoRef.current;
                        const vw = video?.videoWidth || rect.width;
                        const vh = video?.videoHeight || rect.height;
                        const scale = Math.min(rect.width / vw, rect.height / vh);
                        const drawnW = vw * scale;
                        const drawnH = vh * scale;
                        const offsetX = (rect.width - drawnW) / 2;
                        const offsetY = (rect.height - drawnH) / 2;
                        const px = e.clientX - rect.left;
                        const py = e.clientY - rect.top;
                        const normX = Math.max(0, Math.min(100, ((px - offsetX) / Math.max(1, drawnW)) * 100));
                        const normY = Math.max(0, Math.min(100, ((py - offsetY) / Math.max(1, drawnH)) * 100));
                        setLiveScreenLaserStyle({ left: `${(px / Math.max(1, rect.width)) * 100}%`, top: `${(py / Math.max(1, rect.height)) * 100}%` });
                        sendScreenLaser({ x: normX, y: normY });
                        return;
                      }
                      moveScreenDraw(e);
                    }}
                    onMouseUp={endScreenDraw}
                    onMouseLeave={() => {
                      if (drawTool === 'laser') {
                        setLiveScreenLaserStyle(null);
                        sendScreenLaser(null, true);
                        return;
                      }
                      endScreenDraw();
                    }}
                    onTouchStart={startScreenDraw}
                    onTouchMove={(e) => {
                      if (drawTool === 'laser' && e.touches[0]) {
                        const el = e.currentTarget;
                        const rect = el.getBoundingClientRect();
                        const video = videoRef.current;
                        const vw = video?.videoWidth || rect.width;
                        const vh = video?.videoHeight || rect.height;
                        const scale = Math.min(rect.width / vw, rect.height / vh);
                        const drawnW = vw * scale;
                        const drawnH = vh * scale;
                        const offsetX = (rect.width - drawnW) / 2;
                        const offsetY = (rect.height - drawnH) / 2;
                        const px = e.touches[0].clientX - rect.left;
                        const py = e.touches[0].clientY - rect.top;
                        const normX = Math.max(0, Math.min(100, ((px - offsetX) / Math.max(1, drawnW)) * 100));
                        const normY = Math.max(0, Math.min(100, ((py - offsetY) / Math.max(1, drawnH)) * 100));
                        setLiveScreenLaserStyle({ left: `${(px / Math.max(1, rect.width)) * 100}%`, top: `${(py / Math.max(1, rect.height)) * 100}%` });
                        sendScreenLaser({ x: normX, y: normY });
                        return;
                      }
                      moveScreenDraw(e);
                    }}
                    onTouchEnd={() => {
                      if (drawTool === 'laser') {
                        setLiveScreenLaserStyle(null);
                        sendScreenLaser(null, true);
                        return;
                      }
                      endScreenDraw();
                    }}
                    className={`absolute inset-0 w-full h-full object-contain touch-none ${
                      drawTool === 'none' ? 'pointer-events-none' : 'pointer-events-auto cursor-crosshair'
                    }`}
                  />
                  {drawTool === 'laser' && liveScreenLaserStyle && (
                    <div
                      className="absolute pointer-events-none z-20 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-rose-500 ring-2 ring-white shadow-[0_0_18px_6px_rgba(244,63,94,0.9)]"
                      style={{ left: liveScreenLaserStyle.left, top: liveScreenLaserStyle.top }}
                    />
                  )}
                </>
              )}
            </div>

            {!isSharingScreen && (
              <div className="text-center px-6 py-10 space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                  <MonitorUp className="w-6 h-6" />
                </div>
                <p className="text-sm font-black text-slate-200">جاهز للبث المباشر لشاشات المعمل</p>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  اختر نافذة PowerPoint في وضع عرض الشرائح أو الشاشة كاملة — سيظهر شريط الماركر العائم والتقاط السؤال تلقائياً فوق العرض.
                </p>
              </div>
            )}

            {isSharingScreen && !showLocalScreenPreview && (
              <div className="w-full max-w-xl mx-auto px-6 py-8 text-center space-y-5">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-600 text-white text-xs sm:text-sm font-black shadow-lg">
                  <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse motion-reduce:animate-none" />
                  <span>{shareSourceType === 'powerpoint' ? 'بث باوربوينت مباشر للطلاب' : 'أنت تبث شاشتك الآن للطلاب'}</span>
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-lg sm:text-2xl font-black text-white">
                    تم إخفاء المعاينة المحلية لمنع تكرار الشاشة (المرايا)
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    افتح نافذة الـ PowerPoint أو البرنامج الذي تشرحه وسيصل للطلاب بوضوح تام ومباشر بدون أي تداخل.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={stopScreenShare}
                    className="px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-black flex items-center gap-2 shadow-xl cursor-pointer transition-colors"
                  >
                    <MonitorOff className="w-4 h-4" />
                    <span>إيقاف البث فوراً</span>
                  </button>
                  <button
                    type="button"
                    onClick={openSnipFromActiveSource}
                    className="px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-black flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <Crop className="w-4 h-4" />
                    <span>التقاط سؤال</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLocalScreenPreview(true)}
                    className="px-4 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs sm:text-sm font-black flex items-center gap-2 cursor-pointer transition-colors"
                    title="استخدمها فقط عند مشاركة نافذة أخرى غير المتصفح"
                  >
                    <Eye className="w-4 h-4" />
                    <span>معاينة محلية (اختياري)</span>
                  </button>
                </div>
              </div>
            )}

            {isSharingScreen && showLocalScreenPreview && (
              <>
                <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-rose-600 text-white text-[11px] font-black flex items-center gap-1.5 shadow-lg pointer-events-none">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse motion-reduce:animate-none" />
                  <span>{shareSourceType === 'powerpoint' ? 'بث باوربوينت مباشر' : 'بث الشاشة مباشر'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLocalScreenPreview(false)}
                  className="absolute top-3 left-3 z-20 px-3 py-1 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-white/20 text-amber-200 text-[11px] font-black cursor-pointer"
                >
                  إخفاء المعاينة (منع المرايا)
                </button>

                {/* Floating Laser, Marker, Highlighter, Whiteboard & Snip-to-Question Toolbar over shared PowerPoint/Screen */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-slate-900/95 backdrop-blur-md border border-white/15 rounded-2xl px-2.5 py-1.5 shadow-2xl flex items-center gap-1.5 flex-wrap justify-center max-w-[96%]">
                  <button
                    type="button"
                    onClick={() => setDrawTool((t) => (t === 'laser' ? 'none' : 'laser'))}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer ${
                      drawTool === 'laser' ? 'bg-rose-500 text-white ring-2 ring-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.7)]' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                    title="مؤشر ليزر مباشر يظهر فوراً على شاشات كل الطلاب"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">ليزر</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawTool((t) => (t === 'pen' ? 'none' : 'pen'))}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer ${
                      drawTool === 'pen' ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                    title="قلم ماركر فوق الباوربوينت"
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">قلم</span>
                  </button>
                  {drawTool === 'pen' && (
                    <div className="flex items-center gap-1 px-1">
                      {['#ef4444', '#2563eb', '#10b981', '#facc15'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setPenColor(c)}
                          className={`w-4 h-4 rounded-full border cursor-pointer ${
                            penColor === c ? 'border-white scale-110' : 'border-slate-500'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setDrawTool((t) => (t === 'highlighter' ? 'none' : 'highlighter'))}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer ${
                      drawTool === 'highlighter' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                    title="تظليل هايلايتر شفاف يترك النص واضحاً"
                  >
                    <Highlighter className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">تظليل</span>
                  </button>
                  {drawTool === 'highlighter' && (
                    <div className="flex items-center gap-1 px-1">
                      {HIGHLIGHTER_COLORS.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => setHighlighterColorId(h.id)}
                          className={`w-4 h-4 rounded-full border cursor-pointer ${
                            highlighterColorId === h.id ? 'border-white scale-115 ring-1 ring-amber-300' : 'border-slate-500'
                          }`}
                          style={{ backgroundColor: h.hex }}
                          title={`تظليل ${h.label}`}
                        />
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setDrawTool((t) => (t === 'eraser' ? 'none' : 'eraser'))}
                    className={`p-1.5 rounded-xl cursor-pointer ${
                      drawTool === 'eraser' ? 'bg-slate-200 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                    title="ممحاة"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={clearScreenDrawingLayer}
                    className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                  >
                    مسح
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsWhiteboardOpen(true)}
                    className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-black text-white flex items-center gap-1 cursor-pointer"
                    title="السبورة البيضاء الذكية (تكبير كامل وبث تلقائي للطلاب)"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">السبورة البيضاء</span>
                  </button>
                  <button
                    type="button"
                    onClick={openSnipFromActiveSource}
                    className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-black text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>التقاط سؤال</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsScreenFullscreen((v) => !v)}
                    className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                    title={isScreenFullscreen ? 'تصغير' : 'ملء الشاشة'}
                  >
                    {isScreenFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsScreenFullscreen(false);
                      clearScreenDrawingLayer();
                      stopScreenShare();
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-black text-white flex items-center gap-1 cursor-pointer"
                  >
                    <MonitorOff className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">إيقاف</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* MODE 2: INTERACTIVE PDF SLIDESHOW + GRADE LOCAL LIBRARY */}
      {studioMode === 'pdf' && (
        <div className="space-y-3">
          {/* Grade Books Local Library Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow-xs space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <FolderOpen className="w-4 h-4 text-rose-600 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                    كتب {resolvedGradeLabel} (محفوظة محلياً)
                  </h3>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    أي كتاب PDF ترفعه هنا يُحفظ على جهازك ويظهر ويُفتح تلقائياً عند اختيار نفس الصف لأي مجموعة.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {/* Live Trainer vs Student Browse Control Toggle */}
                <div className="inline-flex bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setStudentBrowseMode('trainer');
                      sendBrowseControl({ mode: 'trainer' });
                      onShowToast('تم تفعيل وضع "تحكم المدرب فقط" — سيتابع الطلاب صفحتك وتكبيرك لحظياً 🔒', 'info');
                    }}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                      studentBrowseMode === 'trainer'
                        ? 'bg-amber-500 text-slate-950 font-black'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    🔒 تحكم المدرب فقط
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStudentBrowseMode('student');
                      sendBrowseControl({ mode: 'student' });
                      onShowToast('تم تفعيل وضع المذاكرة للطلاب: تصفح حر + قلم + ستيكر 🔓', 'success');
                    }}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                      studentBrowseMode === 'student'
                        ? 'bg-emerald-600 text-white font-black'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    📚 وضع المذاكرة (تصفح + قلم)
                  </button>
                </div>

                <input
                  ref={pdfInputRef}
                  type="file"
                  accept="application/pdf,.pdf,.ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                  onChange={handleAddPdfToCourseLibrary}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => pdfInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة PDF / باوربوينت للصف</span>
                </button>
              </div>
            </div>

            {courseFiles.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {courseFiles.map((meta) => {
                  const isActive = activeFileMeta?.id === meta.id;
                  return (
                    <div
                      key={meta.id}
                      className={`shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs transition-colors ${
                        isActive
                          ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-400 text-rose-800 dark:text-rose-200'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenSavedCourseFile(meta)}
                        className="font-bold flex items-center gap-1.5 cursor-pointer max-w-[180px]"
                      >
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{meta.fileName}</span>
                        <span className="text-[10px] opacity-65 shrink-0">({formatBytesCompact(meta.fileSize)})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePushActiveCoursePdf(meta)}
                        title="إرسال الملف للطلاب"
                        className="p-1 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-500/20 text-emerald-600 cursor-pointer"
                      >
                        <Send className="w-3 h-3" />
                      </button>
                      {onGenerateQuestionsFromFile && (
                        <button
                          type="button"
                          onClick={() => onGenerateQuestionsFromFile({ id: meta.id, fileName: meta.fileName })}
                          title="توليد أسئلة مباشرة من هذا الملف بدون إعادة رفعه"
                          className="px-1.5 py-0.5 rounded-lg bg-amber-100 hover:bg-amber-500 text-amber-800 hover:text-slate-950 dark:bg-amber-500/20 dark:text-amber-300 dark:hover:bg-amber-500 dark:hover:text-slate-950 text-[10px] font-black flex items-center gap-0.5 cursor-pointer transition-colors"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>أسئلة</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteSavedCourseFile(meta.id)}
                        title="حذف من الجهاز"
                        className="p-1 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Interactive PDF Canvas & Slideshow Mode */}
          <div
            ref={pdfContainerRef}
            className={`${
              isSlideshowFullscreen
                ? 'fixed inset-0 z-[120] bg-slate-950 p-3 flex flex-col'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs'
            }`}
          >
            {/* Clean 3-Group Presentation Studio Toolbar */}
            <div className="bg-slate-900 text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10">
              {/* Group 1: Navigation & Zoom */}
              <div className="flex items-center gap-1.5 bg-slate-800/80 rounded-xl p-1">
                <button
                  type="button"
                  disabled={!pdfDoc || isNativePdfView || pageNumber <= 1}
                  onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                  title="الشريحة السابقة"
                  className="p-1.5 rounded-lg hover:bg-slate-700 disabled:opacity-35 cursor-pointer transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-1 px-1 text-xs font-mono font-bold tabular-nums" dir="ltr">
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, totalPages)}
                    disabled={!pdfDoc || isNativePdfView}
                    value={pdfDoc ? pageNumber : ''}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (val >= 1 && val <= totalPages) setPageNumber(val);
                    }}
                    className="w-9 bg-slate-950/70 border border-white/15 rounded-md px-1 py-0.5 text-center text-xs focus:outline-none focus:border-amber-400"
                  />
                  <span className="text-slate-400">/ {totalPages || '—'}</span>
                </div>
                <button
                  type="button"
                  disabled={!pdfDoc || isNativePdfView || pageNumber >= totalPages}
                  onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
                  title="الشريحة التالية"
                  className="p-1.5 rounded-lg hover:bg-slate-700 disabled:opacity-35 cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="w-px h-4 bg-white/15 mx-0.5" aria-hidden="true" />
                <button
                  type="button"
                  disabled={!pdfDoc || isNativePdfView || pdfZoom <= 0.5}
                  onClick={() => setPdfZoom((z) => Math.max(0.5, Math.round((z - 0.15) * 100) / 100))}
                  title="تصغير"
                  className="p-1.5 rounded-lg hover:bg-slate-700 disabled:opacity-35 cursor-pointer transition-colors"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!pdfDoc || isNativePdfView}
                  onClick={() => setPdfZoom(1)}
                  title="إعادة الضبط لملاءمة الشاشة (100%)"
                  className="text-[11px] font-mono text-slate-200 hover:text-amber-300 w-10 text-center tabular-nums cursor-pointer"
                >
                  {Math.round(pdfZoom * 100)}%
                </button>
                <button
                  type="button"
                  disabled={!pdfDoc || isNativePdfView || pdfZoom >= 2.5}
                  onClick={() => setPdfZoom((z) => Math.min(2.5, Math.round((z + 0.15) * 100) / 100))}
                  title="تكبير"
                  className="p-1.5 rounded-lg hover:bg-slate-700 disabled:opacity-35 cursor-pointer transition-colors"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Group 2: Drawing & Annotation Tools (Always available over PDF!) */}
              {(pdfDoc || isNativePdfView) && (
                <div className="flex items-center gap-1 bg-slate-800/80 rounded-xl p-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setDrawTool('none')}
                    title="مؤشر عادي للتصفح"
                    className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      drawTool === 'none' ? 'bg-slate-100 text-slate-950' : 'text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <MousePointer2 className="w-3.5 h-3.5" />
                    <span className="hidden xl:inline">مؤشر</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawTool((t) => (t === 'laser' ? 'none' : 'laser'))}
                    title="مؤشر ليزر مباشر يظهر للطلاب أثناء البث"
                    className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      drawTool === 'laser' ? 'bg-rose-500 text-white ring-2 ring-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.65)]' : 'text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">ليزر</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawTool((t) => (t === 'pen' ? 'none' : 'pen'))}
                    title="تفعيل أو إيقاف وضع القلم للكتابة والشرح فوق الـ PDF"
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-black flex items-center gap-1 cursor-pointer transition-colors ${
                      drawTool === 'pen' ? 'bg-rose-600 text-white ring-2 ring-rose-300 shadow-sm' : 'bg-sky-600/80 hover:bg-sky-500 text-white'
                    }`}
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    <span>{drawTool === 'pen' ? 'وضع القلم مفعّل' : 'وضع القلم'}</span>
                  </button>
                  {drawTool === 'pen' && (
                    <div className="flex items-center gap-1 px-1.5">
                      {['#ef4444', '#2563eb', '#10b981', '#facc15', '#111827'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setPenColor(c)}
                          className={`w-4 h-4 rounded-full border cursor-pointer transition-transform ${
                            penColor === c ? 'border-white scale-115 ring-1 ring-white/50' : 'border-slate-500'
                          }`}
                          style={{ backgroundColor: c }}
                          title="اختيار لون القلم"
                        />
                      ))}
                      <button
                        type="button"
                        onClick={() => setSmartMarkerEnabled((v) => !v)}
                        title="تسوية الخطوط والأشكال الهندسية تلقائياً عند رفع القلم (ماركر ذكي)"
                        className={`mr-1 px-1.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                          smartMarkerEnabled
                            ? 'bg-emerald-600/80 border-emerald-400 text-white'
                            : 'bg-slate-800 border-slate-600 text-slate-400'
                        }`}
                      >
                        {smartMarkerEnabled ? 'تسوية ✓' : 'تسوية'}
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setDrawTool((t) => (t === 'highlighter' ? 'none' : 'highlighter'))}
                    title="هايلايتر شفاف لا يخفي الكلام"
                    className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      drawTool === 'highlighter' ? 'bg-amber-400 text-slate-950' : 'text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <Highlighter className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">تظليل</span>
                  </button>
                  {drawTool === 'highlighter' && (
                    <div className="flex items-center gap-1 px-1">
                      {HIGHLIGHTER_COLORS.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => setHighlighterColorId(h.id)}
                          className={`w-4 h-4 rounded-full border cursor-pointer transition-transform ${
                            highlighterColorId === h.id ? 'border-white scale-115 ring-1 ring-amber-300' : 'border-slate-500'
                          }`}
                          style={{ backgroundColor: h.hex }}
                          title={`لون تظليل ${h.label}`}
                        />
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setDrawTool((t) => (t === 'eraser' ? 'none' : 'eraser'))}
                    title="ممحاة"
                    className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      drawTool === 'eraser' ? 'bg-slate-200 text-slate-950' : 'text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">ممحاة</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canUndoDraw}
                    onClick={undoDraw}
                    title="تراجع عن آخر خطوة"
                    className="p-1.5 rounded-lg text-slate-200 hover:bg-slate-700 disabled:opacity-30 cursor-pointer transition-colors"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={clearDrawingLayer}
                    title="مسح كل الرسومات"
                    className="px-2 py-1.5 rounded-lg text-slate-200 hover:bg-rose-600/30 hover:text-rose-200 text-xs font-bold cursor-pointer transition-colors"
                  >
                    مسح
                  </button>
                </div>
              )}

              {/* Group 3: Unified Whiteboard, AI Snip, Send File, Single Broadcast Toggle, Fullscreen */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setIsWhiteboardOpen(true)}
                  className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-black text-white flex items-center gap-1.5 cursor-pointer transition-colors"
                  title="فتح السبورة البيضاء الذكية على الشاشة كاملة مع البث للطلاب"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>السبورة البيضاء</span>
                </button>
                {pdfDoc && (
                  <button
                    type="button"
                    onClick={openSnipFromActiveSource}
                    className="px-2.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-black text-white flex items-center gap-1.5 cursor-pointer transition-colors"
                    title="حدد أي جزء من الشريحة لتحويله تلقائياً إلى سؤال للطلاب"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>التقاط سؤال</span>
                  </button>
                )}
                {activeFileMeta && (
                  <button
                    type="button"
                    disabled={isPushing}
                    onClick={() => handlePushActiveCoursePdf(activeFileMeta)}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-100 transition-colors"
                    title="إرسال نسخة من ملف PDF لأجهزة الطلاب للتحميل"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>إرسال نسخة</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={togglePdfBroadcast}
                  disabled={!pdfDoc && !isNativePdfView}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-40 ${
                    isSharingScreen && studioMode === 'pdf'
                      ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-sm'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm'
                  }`}
                  title={isSharingScreen && studioMode === 'pdf' ? 'إيقاف البث عن شاشات الطلاب فوراً' : 'بث شريحة PDF الحالية بالرسم والليزر لشاشات المعمل'}
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>{isSharingScreen && studioMode === 'pdf' ? 'إيقاف البث' : 'بث بالرسم والليزر'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsSlideshowFullscreen((v) => !v)}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white cursor-pointer transition-colors"
                  title={isSlideshowFullscreen ? 'تصغير من ملء الشاشة (مع استمرار البث)' : 'تكبير ملء الشاشة'}
                >
                  {isSlideshowFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Single Clean Interactive PDF Canvas Stage (Zero native browser iframe double-bar!) */}
            <div className="relative bg-slate-100 dark:bg-slate-950 flex-1 min-h-[420px] overflow-auto p-3 sm:p-5 pb-20">
              {isPdfLoading && (
                <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center z-20 text-white gap-2 text-xs font-bold">
                  <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
                  <span>جاري فتح الشريحة بدقة عالية...</span>
                </div>
              )}
              {pdfDoc ? (
                <div className="min-w-fit w-full flex items-start justify-center">
                  <div
                    dir="ltr"
                    className="relative shadow-xl rounded-lg overflow-hidden bg-white inline-block border border-slate-200 dark:border-slate-700 mx-auto"
                    onMouseMove={(e) => {
                      if (drawTool !== 'laser') return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      sendScreenLaser({
                        x: Math.max(0, Math.min(100, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100)),
                        y: Math.max(0, Math.min(100, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100))
                      });
                    }}
                    onMouseLeave={() => {
                      if (drawTool === 'laser') sendScreenLaser(null, true);
                    }}
                    onTouchMove={(e) => {
                      if (drawTool !== 'laser' || !e.touches[0]) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      sendScreenLaser({
                        x: Math.max(0, Math.min(100, ((e.touches[0].clientX - rect.left) / Math.max(1, rect.width)) * 100)),
                        y: Math.max(0, Math.min(100, ((e.touches[0].clientY - rect.top) / Math.max(1, rect.height)) * 100))
                      });
                    }}
                    onTouchEnd={() => {
                      if (drawTool === 'laser') sendScreenLaser(null, true);
                    }}
                  >
                    <canvas ref={pdfCanvasRef} className="block" />
                    <canvas
                      ref={pdfHighlighterCanvasRef}
                      style={{ mixBlendMode: 'multiply' }}
                      className="absolute inset-0 w-full h-full pointer-events-none"
                    />
                    <canvas
                      ref={drawCanvasRef}
                      onMouseDown={startDraw}
                      onMouseMove={moveDraw}
                      onMouseUp={endDraw}
                      onMouseLeave={endDraw}
                      onTouchStart={startDraw}
                      onTouchMove={moveDraw}
                      onTouchEnd={endDraw}
                      className={`absolute inset-0 w-full h-full touch-none ${
                        drawTool === 'laser'
                          ? 'cursor-crosshair pointer-events-none'
                          : drawTool !== 'none'
                          ? 'cursor-crosshair pointer-events-auto'
                          : 'pointer-events-none'
                      }`}
                    />
                    {drawTool === 'laser' && liveLaserPos && (
                      <div
                        className="absolute pointer-events-none z-20 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-rose-500 ring-2 ring-white shadow-[0_0_18px_6px_rgba(244,63,94,0.9)]"
                        style={{ left: `${liveLaserPos.x}%`, top: `${liveLaserPos.y}%` }}
                      />
                    )}
                  </div>
                </div>
              ) : isNativePdfView && pdfBlobUrl ? (
                <div className="relative w-full h-full min-h-[540px] flex flex-col gap-2 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white shadow-md">
                  <iframe
                    src={`${pdfBlobUrl}#toolbar=0&navpanes=0&statusbar=0`}
                    title={activeFileMeta?.fileName || 'PDF Viewer'}
                    className={`w-full flex-1 min-h-[540px] border-0 bg-white ${
                      drawTool !== 'none' ? 'pointer-events-none' : 'pointer-events-auto'
                    }`}
                  />
                  {/* Transparent Annotation Overlay above fallback PDF so Pen / Highlighter / Eraser ALWAYS work */}
                  <canvas
                    ref={pdfHighlighterCanvasRef}
                    width={1440}
                    height={900}
                    style={{ mixBlendMode: 'multiply' }}
                    className="absolute inset-0 w-full h-full pointer-events-none z-10"
                  />
                  <canvas
                    ref={drawCanvasRef}
                    width={1440}
                    height={900}
                    onMouseDown={startDraw}
                    onMouseMove={moveDraw}
                    onMouseUp={endDraw}
                    onMouseLeave={endDraw}
                    onTouchStart={startDraw}
                    onTouchMove={moveDraw}
                    onTouchEnd={endDraw}
                    className={`absolute inset-0 w-full h-full touch-none z-20 ${
                      drawTool === 'laser'
                        ? 'cursor-crosshair pointer-events-none'
                        : drawTool !== 'none'
                        ? 'cursor-crosshair pointer-events-auto'
                        : 'pointer-events-none'
                    }`}
                  />
                </div>
              ) : (
                <div className="text-center py-16 px-4 space-y-2 my-auto">
                  <FileText className="w-12 h-12 text-slate-400 mx-auto" />
                  <p className="text-sm font-black text-slate-700 dark:text-slate-200">افتح كتاب PDF أو عرض شرائح</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    اضغط «إضافة PDF» لعرض الشرائح بدقة كاملة مع القلم والتظليل والتقاط الأسئلة والبث اللحظي لكل أجهزة المعمل ({courseName}).
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODE 3: INSTANT PUSH FILE / LINK TO LAB STUDENTS */}
      {studioMode === 'push' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 rounded-2xl px-3.5 py-2.5">
            <span className="text-xs font-bold text-rose-900 dark:text-rose-200">
              عند إغلاق الشرح أو إنهاء العرض اضغط لإخفاء الملف/الرابط وفصل كل البث من شاشات المتدربين فوراً:
            </span>
            <button
              type="button"
              onClick={() => stopAllStudentBroadcasts('تم فصل عرض الملف والرابط وإغلاق كل البث عند المتدربين ✅')}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
            >
              <StopCircle className="w-3.5 h-3.5" />
              <span>إيقاف عرض الملف / الرابط عند الطلاب</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Push Link Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <Link2 className="w-4 h-4 text-emerald-600" />
              <span>إرسال رابط لكل المعمل</span>
            </h3>
            <input
              type="text"
              placeholder="عنوان مختصر (اختياري)"
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <input
              type="url"
              dir="ltr"
              placeholder="https://example.com"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="button"
              disabled={isPushing}
              onClick={handlePushLink}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {isPushing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>إرسال الرابط فوراً</span>
            </button>
          </div>

          {/* Push PDF Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-indigo-600" />
              <span>إرسال ملف PDF للطلاب</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              يُبث الملف مباشرةً للطلاب ليُفتح فوراً، ويُحفظ محلياً في مجلد الصف ({resolvedGradeLabel}) ليظهر تلقائياً في كل مجموعات نفس الصف.
            </p>
            <input
              type="text"
              value={pushCustomName}
              onChange={(e) => setPushCustomName(e.target.value)}
              placeholder="اسم الملف قبل الإرسال (اختياري — مثال: ملخص الوحدة الأولى)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
            <label className="flex items-center gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={linkPushToRecap}
                onChange={(e) => setLinkPushToRecap(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>إظهار الملف تلقائياً في ملخصات المجموعة ({groupName || resolvedGradeLabel})</span>
            </label>
            <input
              ref={pushPdfInputRef}
              type="file"
              accept="application/pdf,image/*,.pdf,.ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) handlePushPdfFile(file);
              }}
              className="hidden"
            />
            <button
              type="button"
              disabled={isPushing}
              onClick={() => pushPdfInputRef.current?.click()}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {isPushing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span>اختيار ملف وإرساله فوراً</span>
            </button>
            {courseFiles.length > 0 && (
              <div className="pt-1 space-y-1">
                <p className="text-[10px] font-bold text-slate-400">أو أرسل من مجلد صف {resolvedGradeLabel}:</p>
                <div className="flex flex-wrap gap-1.5">
                  {courseFiles.slice(0, 5).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handlePushActiveCoursePdf(m)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-indigo-500/20 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer flex items-center gap-1 max-w-[180px]"
                    >
                      <FileText className="w-3 h-3 text-indigo-500 shrink-0" />
                      <span className="truncate">{m.fileName}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {/* Sent Lab Files List with instant Delete / Clear All from trainer + DB + all students + recaps */}
            {pushedFilesList.length > 0 && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black text-slate-700 dark:text-slate-200">
                    الملفات المرسلة للمعمل ({pushedFilesList.length}):
                  </span>
                  <button
                    type="button"
                    disabled={deletingFileId === '__ALL__'}
                    onClick={handleClearAllPushedFiles}
                    className="px-2 py-0.5 rounded-lg bg-rose-100 hover:bg-rose-600 text-rose-700 hover:text-white dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-600 text-[10px] font-black flex items-center gap-1 cursor-pointer transition-colors"
                    title="مسح جميع الملفات المرسلة من قاعدة البيانات والطلاب"
                  >
                    {deletingFileId === '__ALL__' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                    <span>حذف الكل</span>
                  </button>
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                  {pushedFilesList.map((pf) => (
                    <div
                      key={pf.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 truncate" title={pf.fileName}>
                          {pf.fileName}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {onGenerateQuestionsFromFile && (
                          <button
                            type="button"
                            onClick={() => onGenerateQuestionsFromFile({ id: pf.id, fileName: pf.fileName, fileUrl: pf.fileUrl })}
                            className="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-500 text-amber-800 hover:text-slate-950 dark:bg-amber-500/20 dark:text-amber-300 dark:hover:bg-amber-500 dark:hover:text-slate-950 text-[10px] font-black flex items-center gap-1 cursor-pointer transition-colors"
                            title="توليد أسئلة مباشرة من هذا الملف بدون إعادة رفعه"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>توليد أسئلة</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={deletingFileId === pf.id}
                          onClick={() => handleDeletePushedFile(pf.id, pf.fileName)}
                          className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-600 dark:hover:text-white text-[10px] font-black flex items-center gap-1 cursor-pointer transition-colors"
                          title="حذف الملف من المعمل ومن أجهزة الطلاب"
                        >
                          {deletingFileId === pf.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                          <span>حذف</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {/* Live Trainer/Student Browse Control Toggle in Push Mode */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
              <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">تحكم تصفح الكتاب عند الطلاب:</div>
              <div className="inline-flex w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setStudentBrowseMode('trainer');
                    sendBrowseControl({ mode: 'trainer' });
                    onShowToast('تحكم المدرب فقط مفعّل 🔒', 'info');
                  }}
                  className={`flex-1 py-1.5 rounded-lg cursor-pointer ${
                    studentBrowseMode === 'trainer' ? 'bg-amber-500 text-slate-950 font-black' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  🔒 تحكم المدرب فقط
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudentBrowseMode('student');
                    sendBrowseControl({ mode: 'student' });
                    onShowToast('وضع المذاكرة متاح للطلاب: تصفح حر + قلم + ستيكر 🔓', 'success');
                  }}
                  className={`flex-1 py-1.5 rounded-lg cursor-pointer ${
                    studentBrowseMode === 'student' ? 'bg-emerald-600 text-white font-black' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  📚 وضع المذاكرة (تصفح + قلم)
                </button>
              </div>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* LIVE QUESTION CONTROL & MULTI-CORRECT AUTO-POINTS BAR */}
      {liveQuestion && (
        <div className="bg-gradient-to-l from-indigo-950 via-slate-900 to-slate-950 text-white border border-indigo-500/40 rounded-2xl p-3.5 sm:p-4 shadow-lg space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Zap className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-xs sm:text-sm font-black truncate">
                {liveQuestion.questionText || 'سؤال مباشر على شاشات الطلاب'}
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-[11px] font-black text-emerald-200 tabular-nums">
                أجاب: {totalAnswers}
              </span>
              <span
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-black tabular-nums ${
                  remainingAnswersCount > 0
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                    : 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                }`}
              >
                متبقي: {remainingAnswersCount}
              </span>
              <button
                type="button"
                onClick={handleClearQuestion}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>

          {liveQuestion.questionImage && (
            <img
              src={liveQuestion.questionImage}
              alt="السؤال"
              className="max-h-32 rounded-xl border border-white/15 bg-white object-contain"
            />
          )}

          {/* Choose 1 OR MULTIPLE correct answers */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {liveQuestion.options.map((opt) => {
              const count = Object.values(liveQuestion.answers || {}).filter(
                (a) => String(a.answer).toUpperCase() === opt.key.toUpperCase()
              ).length;
              const isSelected = selectedRevealKeys.includes(opt.key);
              const isConfirmed =
                liveQuestion.revealed &&
                (liveQuestion.correctAnswers || []).some(
                  (k) => String(k).toUpperCase() === opt.key.toUpperCase()
                );

              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => toggleCorrectKey(opt.key)}
                  className={`p-2.5 rounded-xl border-2 text-right transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    isConfirmed
                      ? 'bg-emerald-600/30 border-emerald-400'
                      : isSelected
                      ? 'bg-amber-500/20 border-amber-400'
                      : 'bg-white/5 border-white/15 hover:border-white/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-black flex items-center gap-1">
                      <span>{opt.key}</span>
                      {(isSelected || isConfirmed) && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                    </div>
                    <div className="text-[11px] text-slate-300 truncate">{opt.label}</div>
                  </div>
                  <span className="text-sm font-mono font-black text-amber-300 shrink-0">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Award className="w-4 h-4 text-amber-400" />
              <span className="text-[11px] font-bold text-slate-300">النقاط:</span>
              {[5, 10, 15, 20].map((pts) => (
                <button
                  key={pts}
                  type="button"
                  onClick={() => setRewardPoints(pts)}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-black cursor-pointer ${
                    rewardPoints === pts ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-200'
                  }`}
                >
                  {pts}
                </button>
              ))}
              <input
                type="number"
                min={0}
                max={100}
                value={rewardPoints}
                onChange={(e) => setRewardPoints(Math.max(0, Number(e.target.value) || 0))}
                className="w-14 px-2 py-0.5 rounded-lg bg-slate-800 border border-white/20 text-xs font-mono text-center text-white"
              />
            </div>

            <button
              type="button"
              disabled={isRevealing}
              onClick={handleRevealAndAward}
              title={
                remainingAnswersCount > 0
                  ? `تحذير: لا يزال هناك ${remainingAnswersCount} طالب لم يُجب بعد — اضغط للتجاوز والإنهاء يدوياً`
                  : 'أجاب جميع المشاركين — جاهز للاعتماد ومنح النقاط'
              }
              className={`px-4 py-2 rounded-xl disabled:opacity-60 text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm ${
                remainingAnswersCount > 0
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border border-amber-300'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400'
              }`}
            >
              {isRevealing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
              <span>
                {remainingAnswersCount > 0
                  ? `إنهاء واعتماد التجاوز (${rewardPoints}) · متبقي ${remainingAnswersCount}`
                  : `اعتماد ومنح النقاط (${rewardPoints}) ✓`}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* AI SNIP-TO-MCQ FULLSCREEN CROPPER MODAL */}
      {isSnipMode && snipSnapshot && (
        <div className="fixed inset-0 z-[150] bg-slate-950/95 flex flex-col p-3 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-white pb-3">
            <div className="flex items-center gap-2">
              <Crop className="w-5 h-5 text-purple-400" />
              <span className="text-sm font-black">ارسم مربعاً حول السؤال والاختيارات لتحويله فوراً</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isAnalyzingSnip || !snipRect || snipRect.w < 24}
                onClick={analyzeCroppedQuestionWithAi}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                {isAnalyzingSnip ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>تحويل لسؤال</span>
              </button>
              <button
                type="button"
                onClick={() => setIsSnipMode(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto flex items-center justify-center">
            <div
              onMouseDown={handleSnipMouseDown}
              onMouseMove={handleSnipMouseMove}
              onMouseUp={handleSnipMouseUp}
              onMouseLeave={handleSnipMouseUp}
              onTouchStart={(e) => {
                const t = e.touches[0];
                if (!t) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = t.clientX - rect.left;
                const y = t.clientY - rect.top;
                setSnipStart({ x, y });
                setSnipRect({ x, y, w: 0, h: 0 });
              }}
              onTouchMove={(e) => {
                if (!snipStart) return;
                const t = e.touches[0];
                if (!t) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const curX = Math.max(0, Math.min(rect.width, t.clientX - rect.left));
                const curY = Math.max(0, Math.min(rect.height, t.clientY - rect.top));
                setSnipRect({
                  x: Math.min(snipStart.x, curX),
                  y: Math.min(snipStart.y, curY),
                  w: Math.abs(curX - snipStart.x),
                  h: Math.abs(curY - snipStart.y)
                });
              }}
              onTouchEnd={handleSnipMouseUp}
              className="relative inline-block select-none touch-none cursor-crosshair max-w-full"
            >
              <img
                ref={snipImgRef}
                src={snipSnapshot}
                alt="لقطة الشريحة"
                draggable={false}
                className="max-h-[78vh] w-auto rounded-lg border border-white/20"
              />
              {snipRect && snipRect.w > 2 && snipRect.h > 2 && (
                <div
                  className="absolute border-2 border-purple-400 bg-purple-500/20 pointer-events-none rounded-sm"
                  style={{
                    left: snipRect.x,
                    top: snipRect.y,
                    width: snipRect.w,
                    height: snipRect.h
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* QUESTION LAUNCHER MODAL (AFTER AI SNIP OR QUICK CREATE) */}
      {showQuestionDrawer && (
        <div className="fixed inset-0 z-[140] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-purple-600" />
                <span>إطلاق سؤال تفاعلي للمعمل</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowQuestionDrawer(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {snipRawCrop && (
              <label className="flex items-center gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={attachSnipImage}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setAttachSnipImage(checked);
                    setDraftQuestion((prev) => ({
                      ...prev,
                      questionImage: checked ? snipRawCrop : undefined
                    }));
                  }}
                  className="rounded border-slate-300"
                />
                <span>إرفاق صورة اللقطة مع السؤال (اختياري للرسومات)</span>
              </label>
            )}

            {draftQuestion.questionImage && (
              <img
                src={draftQuestion.questionImage}
                alt="لقطة السؤال"
                className="max-h-36 w-full object-contain rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50"
              />
            )}

            <textarea
              rows={2}
              placeholder="رأس السؤال..."
              value={draftQuestion.questionText}
              onChange={(e) => setDraftQuestion((prev) => ({ ...prev, questionText: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            />

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                <span>الاختيارات (يمكن تحديد أكثر من إجابة صحيحة الآن أو بعد الإجابة):</span>
                <button
                  type="button"
                  onClick={() =>
                    setDraftQuestion((prev) => ({
                      ...prev,
                      type: prev.type === 'true_false' ? 'choices' : 'true_false',
                      options:
                        prev.type === 'true_false'
                          ? [
                              { key: 'A', label: 'أ', color: OPTION_COLORS[0] },
                              { key: 'B', label: 'ب', color: OPTION_COLORS[1] },
                              { key: 'C', label: 'ج', color: OPTION_COLORS[2] },
                              { key: 'D', label: 'د', color: OPTION_COLORS[3] }
                            ]
                          : [
                              { key: 'A', label: 'صح', color: 'bg-emerald-600' },
                              { key: 'B', label: 'خطأ', color: 'bg-rose-600' }
                            ],
                      correctAnswers: []
                    }))
                  }
                  className="text-purple-600 dark:text-purple-400 cursor-pointer"
                >
                  {draftQuestion.type === 'true_false' ? 'اختيار من متعدد' : 'صح / خطأ'}
                </button>
              </div>
              {draftQuestion.options.map((opt, idx) => {
                const isCorrect = draftQuestion.correctAnswers.includes(opt.key);
                return (
                  <div key={opt.key} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setDraftQuestion((prev) => ({
                          ...prev,
                          correctAnswers: isCorrect
                            ? prev.correctAnswers.filter((k) => k !== opt.key)
                            : [...prev.correctAnswers, opt.key]
                        }))
                      }
                      className={`w-7 h-7 rounded-lg text-xs font-black shrink-0 cursor-pointer border ${
                        isCorrect
                          ? 'bg-emerald-600 text-white border-emerald-500'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {isCorrect ? <Check className="w-3.5 h-3.5 mx-auto" /> : opt.key}
                    </button>
                    <input
                      type="text"
                      value={opt.label}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftQuestion((prev) => ({
                          ...prev,
                          options: prev.options.map((o, i) => (i === idx ? { ...o, label: val } : o))
                        }));
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                <span>النقاط التلقائية:</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={draftQuestion.defaultPoints}
                  onChange={(e) =>
                    setDraftQuestion((prev) => ({
                      ...prev,
                      defaultPoints: Math.max(0, Number(e.target.value) || 0)
                    }))
                  }
                  className="w-16 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-center font-mono"
                />
              </div>
              <button
                type="button"
                disabled={isSendingQuestion}
                onClick={handleLaunchQuestion}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                {isSendingQuestion ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>إرسال للمعمل</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CLASSPOINT-STYLE FLOATING BOTTOM CLASSROOM DOCK — ONLY shown while actively presenting/sharing, with smooth auto-hide! */}
      {!hideFloatingDock && (isSlideshowFullscreen || isSharingScreen || isScreenFullscreen) && (
        <>
          {/* Invisible Bottom Hover Trigger Zone to reveal hidden dock */}
          {!dockRevealed && !showQuickStarsTray && !quickWheelOpen && (
            <div
              onMouseEnter={revealDockNow}
              className="fixed bottom-0 inset-x-0 h-5 z-[139] flex items-end justify-center pointer-events-auto"
            >
              <button
                type="button"
                onClick={revealDockNow}
                className="mb-1 px-4 py-1 rounded-full bg-slate-900/85 hover:bg-slate-900 text-amber-300 border border-white/20 text-[10px] font-black shadow-lg backdrop-blur-md cursor-pointer transition-all"
              >
                ▲ أدوات العرض
              </button>
            </div>
          )}

          <div
            onMouseEnter={revealDockNow}
            onMouseLeave={scheduleDockAutoHide}
            className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-[140] bg-slate-900/95 backdrop-blur-md text-white border border-white/15 rounded-2xl px-2.5 py-1.5 shadow-2xl flex items-center gap-1.5 max-w-[96vw] overflow-x-auto transition-all duration-300 ${
              dockRevealed || showQuickStarsTray || quickWheelOpen || dockPinned
                ? 'opacity-100 translate-y-0 pointer-events-auto'
                : 'opacity-0 translate-y-16 pointer-events-none'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                revealDockNow();
                setShowQuickStarsTray((v) => !v);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                showQuickStarsTray
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-white/10 hover:bg-white/20 text-amber-300'
              }`}
              title="شريط منح وخصم النجوم السريع للطلاب الحاضرين في المجموعة الحالية"
            >
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>نجوم الحاضرين</span>
              <span className="text-[10px] opacity-85 font-mono">
                ({quickStarsDisplayedStudents.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                revealDockNow();
                if (!quickWheelOpen) {
                  setQuickWheelOpen(true);
                } else {
                  runCompactLuckyWheel();
                }
              }}
              className="px-3 py-1.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors shadow-lg shadow-fuchsia-900/40"
              title="عجلة الحظ الحماسية (المجموعة الحالية فقط)"
            >
              <RotateCw className={`w-3.5 h-3.5 ${quickWheelSpinning ? 'animate-spin' : ''}`} />
              <span>عجلة الحظ</span>
              <span className="text-[10px] bg-white/20 px-1.5 rounded-full font-mono">
                {wheelActivePool.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDraftQuestion({
                  type: 'choices',
                  questionText: '',
                  questionImage: undefined,
                  options: [
                    { key: 'A', label: 'أ', color: OPTION_COLORS[0] },
                    { key: 'B', label: 'ب', color: OPTION_COLORS[1] },
                    { key: 'C', label: 'ج', color: OPTION_COLORS[2] },
                    { key: 'D', label: 'د', color: OPTION_COLORS[3] }
                  ],
                  correctAnswers: [],
                  defaultPoints: 10,
                  revealed: false,
                  closed: false,
                  answers: {}
                });
                setShowQuestionDrawer(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
              title="طرح سؤال أو تصويت فوري للطلاب"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>تصويت / سؤال</span>
            </button>

            <button
              type="button"
              onClick={openSnipFromActiveSource}
              className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
              title="قص جزء من الشريحة وتحويله إلى سؤال"
            >
              <Crop className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">قص لسؤال</span>
            </button>

            <button
              type="button"
              onClick={() => {
                revealDockNow();
                setIsWhiteboardOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
              title="فتح السبورة البيضاء الذكية على كامل الشاشة مع البث المباشر للطلاب"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>السبورة البيضاء</span>
            </button>

            {studioMode === 'pdf' && pdfDoc && (
              <button
                type="button"
                onClick={() => setIsSlideshowFullscreen((v) => !v)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                  isSlideshowFullscreen
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
                title={isSlideshowFullscreen ? 'تصغير العرض التقديمي مع استمرار البث' : 'تشغيل العرض التقديمي'}
              >
                <Presentation className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isSlideshowFullscreen ? 'تصغير العرض' : 'عرض تقديمي'}</span>
              </button>
            )}

            {onOpenFullWheel && (
              <button
                type="button"
                onClick={onOpenFullWheel}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer shrink-0"
                title="فتح استوديو عجلة الحظ الكامل"
              >
                <Trophy className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setDockPinned((v) => !v);
              }}
              className={`px-2 py-1 rounded-xl text-[10px] font-bold cursor-pointer shrink-0 border transition-colors ${
                dockPinned
                  ? 'bg-amber-500/25 border-amber-400/50 text-amber-200'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/15'
              }`}
              title={dockPinned ? 'إلغاء التثبيت (إخفاء تلقائي)' : 'تثبيت الشريط ظاهراً دائماً'}
            >
              {dockPinned ? 'مثبّت' : 'تثبيت'}
            </button>

            <button
              type="button"
              onClick={() => {
                setDockPinned(false);
                setDockRevealed(false);
                setShowQuickStarsTray(false);
              }}
              className="p-1.5 rounded-xl bg-white/5 hover:bg-white/20 text-slate-300 cursor-pointer shrink-0"
              title="إخفاء الشريط (انزل بالماوس لأسفل الشاشة لإظهاره)"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Quick Stars Vertical Side Roster — Present / Online Lab PC / All (with + and - points!) */}
          {showQuickStarsTray && (
            <div className="fixed bottom-16 right-4 z-[145] w-80 max-h-[calc(100vh-5.5rem)] bg-slate-900/95 backdrop-blur-md text-white border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden" dir="rtl">
              <div className="shrink-0 px-3 py-2.5 border-b border-white/10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-black text-amber-300">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <span>منح وخصم النجوم</span>
                    <span className="text-[10px] font-mono bg-amber-500/20 text-amber-200 px-1.5 py-0.5 rounded-full">
                      {quickStarsDisplayedStudents.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowQuickStarsTray(false)}
                    className="p-1 rounded-lg hover:bg-white/10 text-slate-300 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1 bg-white/5 p-0.5 rounded-xl border border-white/10">
                  <button
                    type="button"
                    onClick={() => setQuickStarsFilter('present')}
                    className={`py-1 rounded-lg text-[10px] font-black cursor-pointer transition-colors ${
                      quickStarsFilter === 'present' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    الحاضرون ({presentStudentsList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickStarsFilter('online')}
                    className={`py-1 rounded-lg text-[10px] font-black cursor-pointer transition-colors ${
                      quickStarsFilter === 'online' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    المتصلون ({onlineLabStudentsList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickStarsFilter('all')}
                    className={`py-1 rounded-lg text-[10px] font-black cursor-pointer transition-colors ${
                      quickStarsFilter === 'all' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    المجموعة ({students.length})
                  </button>
                </div>
              </div>
              <div className="flex-1 min-h-0 p-2 overflow-y-auto space-y-1.5">
                {quickStarsDisplayedStudents.length === 0 ? (
                  <div className="text-center py-6 px-3 space-y-2">
                    <p className="text-[11px] text-slate-300 font-bold">
                      {quickStarsFilter === 'online'
                        ? 'لا يوجد طلاب متصلون بالأجهزة من المجموعة الحالية الآن'
                        : students.length === 0
                        ? 'اختر مجموعة من الأعلى لإظهار طلابها هنا'
                        : 'لا يوجد طلاب مسجلون حضور حالياً في هذه الجلسة'}
                    </p>
                    {students.length > 0 && quickStarsFilter !== 'all' && (
                      <button
                        type="button"
                        onClick={() => setQuickStarsFilter('all')}
                        className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold text-amber-200 cursor-pointer"
                      >
                        عرض جميع طلاب المجموعة ({students.length})
                      </button>
                    )}
                  </div>
                ) : (
                  quickStarsDisplayedStudents.map((st) => (
                    <div
                      key={st.id}
                      className="flex flex-col gap-1.5 px-2.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-bold truncate flex items-center gap-1.5 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              st.isOnlineInLab
                                ? 'bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.9)]'
                                : st.isPresent
                                ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]'
                                : 'bg-slate-500'
                            }`}
                            title={st.isOnlineInLab ? 'متصل على جهاز بالمعمل' : st.isPresent ? 'حاضر بالمعمل' : 'غير حاضر'}
                          />
                          <span className="truncate">{st.fullName}</span>
                        </div>
                        <div className="text-[10px] text-amber-300 font-mono font-black shrink-0">
                          ⭐ {st.totalPoints ?? 0}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        {/* Subtract points buttons */}
                        <div className="flex items-center gap-1">
                          {([1, 2, 5] as const).map((neg) => (
                            <button
                              key={neg}
                              type="button"
                              onClick={() => awardQuickPoints(st, -neg, `خصم / تنبيه أثناء الحصة (-${neg})`)}
                              className="px-1.5 py-0.5 rounded-lg bg-rose-500/20 hover:bg-rose-500 text-rose-200 hover:text-white text-[10px] font-black cursor-pointer transition-colors"
                              title={`خصم ${neg} نقاط`}
                            >
                              -{neg}
                            </button>
                          ))}
                        </div>
                        {/* Award points buttons */}
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => awardQuickPoints(st, 1, 'تفاعل سريع أثناء الشرح')}
                            className="px-1.5 py-0.5 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-200 hover:text-slate-950 text-[10px] font-black cursor-pointer"
                            title="نجمة (+1)"
                          >
                            +1
                          </button>
                          <button
                            type="button"
                            onClick={() => awardQuickPoints(st, 5, 'إجابة متميزة أثناء العرض')}
                            className="px-1.5 py-0.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-200 hover:text-slate-950 text-[10px] font-black cursor-pointer"
                            title="+5 نقاط"
                          >
                            +5
                          </button>
                          <button
                            type="button"
                            onClick={() => awardQuickPoints(st, 10, 'كأس التميز في المعمل')}
                            className="p-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                            title="كأس التميز (+10)"
                          >
                            <Trophy className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Exciting Spinning SVG Fortune Wheel Card — pinned header & scrollable body so it NEVER clips off top! */}
          {quickWheelOpen && (() => {
            const displayWheelPool =
              wheelSpinSnapshot && (quickWheelSpinning || quickWheelWinner)
                ? wheelSpinSnapshot
                : wheelActivePool;
            const wheelSize = quickWheelExpanded ? 276 : 216;
            const cx = wheelSize / 2;
            const cy = wheelSize / 2;
            const radius = wheelSize / 2 - 14;
            const sliceAngle = displayWheelPool.length > 0 ? 360 / displayWheelPool.length : 360;
            const bulbCount = 16;

            return (
              <div
                className={`fixed bottom-16 left-4 z-[150] max-h-[calc(100vh-5.5rem)] flex flex-col overflow-hidden ${
                  quickWheelExpanded ? 'w-[348px]' : 'w-[288px]'
                } bg-gradient-to-b from-slate-900/98 via-indigo-950/98 to-slate-950/98 backdrop-blur-xl text-white border-2 border-amber-400/80 rounded-3xl shadow-[0_20px_60px_rgba(168,85,247,0.45)] transition-all`}
                dir="rtl"
              >
                {/* Pinned Header (ALWAYS visible and clickable!) */}
                <div className="shrink-0 flex items-center justify-between gap-1.5 px-3.5 pt-3 pb-2 border-b border-white/10">
                  <div className="flex items-center gap-1.5 text-xs font-black text-amber-300">
                    <Sparkles className={`w-4 h-4 text-amber-400 ${quickWheelSpinning ? 'animate-pulse' : ''}`} />
                    <span>عجلة الحظ</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setQuickWheelFilter((prev) =>
                          prev === 'present' ? 'online' : prev === 'online' ? 'all' : 'present'
                        );
                        if (!quickWheelSpinning) {
                          setWheelSpinSnapshot(null);
                          setQuickWheelWinner(null);
                        }
                      }}
                      className={`px-1.5 py-0.5 rounded-lg text-[9px] font-bold cursor-pointer border ${
                        quickWheelFilter === 'present'
                          ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200'
                          : quickWheelFilter === 'online'
                          ? 'bg-sky-500/25 border-sky-400/50 text-sky-200'
                          : 'bg-white/10 border-white/15 text-slate-300'
                      }`}
                      title="اضغط للتبديل بين: الحاضرون ← المتصلون بالأجهزة ← جميع المجموعة"
                    >
                      {quickWheelFilter === 'present'
                        ? `الحاضرون (${presentStudentsList.length})`
                        : quickWheelFilter === 'online'
                        ? `المتصلون (${onlineLabStudentsList.length})`
                        : `المجموعة (${students.length})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickWheelExpanded((v) => !v)}
                      className="p-1 rounded-lg hover:bg-white/10 text-slate-200 cursor-pointer"
                      title={quickWheelExpanded ? 'تصغير العجلة' : 'تكبير العجلة'}
                    >
                      {quickWheelExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        clearWheelTimers();
                        setQuickWheelSpinning(false);
                        setQuickWheelOpen(false);
                        fetch('/api/lab/wheel/broadcast', {
                          method: 'POST',
                          headers: getStaffAuthHeaders(true),
                          body: JSON.stringify({ phase: 'closed' })
                        }).catch(() => {});
                        if (isSharingScreen && studioMode === 'pdf' && pdfCanvasRef.current) {
                          const frame = composeAnnotatedCanvasDataUrl(
                            pdfCanvasRef.current,
                            drawCanvasRef.current,
                            pdfHighlighterCanvasRef.current,
                            0.78
                          );
                          if (frame) {
                            relayScreenFrameToAll('start', {
                              sourceType: 'pdf',
                              title: activeFileMeta?.fileName || resolvedGradeLabel,
                              slideIndex: pageNumber,
                              totalSlides: totalPages,
                              frame,
                              forceHttp: true
                            });
                          }
                        } else if (isSharingScreen && studioMode === 'screen') {
                          relayScreenFrameToAll('start', {
                            sourceType: shareSourceType,
                            title: shareSourceType === 'powerpoint' ? 'عرض باوربوينت مباشر' : 'شاشة المدرب المباشرة',
                            forceHttp: true
                          });
                        }
                      }}
                      className="p-1 rounded-lg hover:bg-white/10 text-slate-300 cursor-pointer"
                      title="إغلاق عجلة الحظ والعودة للعرض"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-2.5 space-y-2.5">
                {/* Mode Switcher: Remove Winner vs Keep Winner + Live Counts */}
                <div className="flex items-center justify-between gap-1.5 bg-white/5 border border-white/10 rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setWheelAutoRemoveWinner(true)}
                    className={`flex-1 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-all ${
                      wheelAutoRemoveWinner
                        ? 'bg-rose-500 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                    title="بعد اختيار الطالب يتم حذفه من العجلة تلقائياً حتى لا يتكرر"
                  >
                    حذف المختار تلقائياً
                  </button>
                  <button
                    type="button"
                    onClick={() => setWheelAutoRemoveWinner(false)}
                    className={`flex-1 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-all ${
                      !wheelAutoRemoveWinner
                        ? 'bg-emerald-500 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                    title="إبقاء جميع الطلاب في العجلة كل مرة"
                  >
                    إبقاء الكل مستمراً
                  </button>
                </div>

                {/* Remaining / Excluded Counter Bar */}
                <div className="flex items-center justify-between text-[10px] font-bold px-1">
                  <span className="text-emerald-300">
                    المتبقي بالعجلة: <span className="font-mono font-black">{wheelActivePool.length}</span>
                  </span>
                  {wheelExcludedInPoolCount > 0 ? (
                    <button
                      type="button"
                      onClick={handleResetWheelPool}
                      className="text-amber-300 hover:text-amber-200 underline cursor-pointer flex items-center gap-1"
                    >
                      <RotateCw className="w-2.5 h-2.5" />
                      <span>إعادة الكل (تم سحب {wheelExcludedInPoolCount})</span>
                    </button>
                  ) : (
                    <span className="text-slate-400">جولة كاملة جديدة</span>
                  )}
                </div>

                {/* Real Spinning SVG Fortune Wheel Stage */}
                <div className="relative flex items-center justify-center py-1 select-none">
                  {/* Top Flapping Pointer Arrow */}
                  <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 z-20 drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)]">
                    <svg width="28" height="26" viewBox="0 0 28 26">
                      <polygon points="14,25 3,3 25,3" fill="#fbbf24" stroke="#78350f" strokeWidth="2.2" />
                      <circle cx="14" cy="7" r="3" fill="#dc2626" />
                    </svg>
                  </div>

                  {displayWheelPool.length === 0 ? (
                    <div
                      className="rounded-full border-4 border-dashed border-amber-400/60 bg-white/5 flex flex-col items-center justify-center text-center p-4 gap-2"
                      style={{ width: wheelSize, height: wheelSize }}
                    >
                      <Trophy className="w-8 h-8 text-amber-400" />
                      <p className="text-xs font-black text-amber-200">
                        {wheelBasePool.length === 0
                          ? (quickWheelFilter === 'online'
                              ? 'لا يوجد طلاب متصلون بالأجهزة من المجموعة'
                              : quickWheelFilter === 'present'
                              ? 'لا يوجد طلاب حاضرون حالياً'
                              : 'لا يوجد طلاب بالمجموعة')
                          : '🎉 انتهت الجولة وتم سحب جميع الطلاب!'}
                      </p>
                      {wheelBasePool.length > 0 && excludedWheelIds.length > 0 && (
                        <button
                          type="button"
                          onClick={handleResetWheelPool}
                          className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer shadow-md"
                        >
                          إعادة جميع الحاضرين 🔄
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="relative" style={{ width: wheelSize, height: wheelSize }}>
                      {/* Outer Glowing Rim & Bulb Lights */}
                      <svg
                        width={wheelSize}
                        height={wheelSize}
                        viewBox={`0 0 ${wheelSize} ${wheelSize}`}
                        className="absolute inset-0 pointer-events-none z-10"
                      >
                        <circle
                          cx={cx}
                          cy={cy}
                          r={radius + 6}
                          fill="none"
                          stroke="#f59e0b"
                          strokeWidth="10"
                        />
                        <circle
                          cx={cx}
                          cy={cy}
                          r={radius + 11}
                          fill="none"
                          stroke="#fde68a"
                          strokeWidth="1.5"
                          opacity="0.7"
                        />
                        {Array.from({ length: bulbCount }).map((_, bIdx) => {
                          const angle = ((bIdx * (360 / bulbCount) - 90) * Math.PI) / 180;
                          const bx = cx + (radius + 6) * Math.cos(angle);
                          const by = cy + (radius + 6) * Math.sin(angle);
                          const isEven = bIdx % 2 === 0;
                          return (
                            <circle
                              key={bIdx}
                              cx={bx}
                              cy={by}
                              r="2.8"
                              fill={isEven ? '#fef08a' : '#f43f5e'}
                              className={quickWheelSpinning ? (isEven ? 'animate-pulse' : 'opacity-60') : ''}
                            />
                          );
                        })}
                      </svg>

                      {/* Rotating Slices Wheel */}
                      <svg
                        width={wheelSize}
                        height={wheelSize}
                        viewBox={`0 0 ${wheelSize} ${wheelSize}`}
                        className="rounded-full drop-shadow-[0_10px_25px_rgba(0,0,0,0.6)]"
                        style={{
                          transform: `rotate(${quickWheelRotation}deg)`,
                          transition: quickWheelSpinning
                            ? 'transform 3.8s cubic-bezier(0.12, 0.85, 0.16, 1)'
                            : 'none'
                        }}
                      >
                        {displayWheelPool.length === 1 ? (
                          <g>
                            <circle cx={cx} cy={cy} r={radius} fill={WHEEL_SLICE_PALETTE[0]} stroke="#fff" strokeWidth="2" />
                            <text
                              x={cx}
                              y={cy - radius * 0.48}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              fill="#ffffff"
                              fontSize="13"
                              fontWeight="900"
                            >
                              {getShortWheelLabel(displayWheelPool[0].fullName)}
                            </text>
                          </g>
                        ) : (
                          displayWheelPool.map((st, idx) => {
                            const startDeg = idx * sliceAngle;
                            const endDeg = startDeg + sliceAngle;
                            const midDeg = startDeg + sliceAngle / 2;
                            const color = WHEEL_SLICE_PALETTE[idx % WHEEL_SLICE_PALETTE.length];
                            const textRadius = radius * 0.63;
                            const rad = ((midDeg - 90) * Math.PI) / 180;
                            const tx = cx + textRadius * Math.cos(rad);
                            const ty = cy + textRadius * Math.sin(rad);
                            const fontSize =
                              displayWheelPool.length <= 6
                                ? (quickWheelExpanded ? 12.5 : 11)
                                : displayWheelPool.length <= 10
                                ? (quickWheelExpanded ? 10.5 : 9)
                                : 8;
                            return (
                              <g key={st.id}>
                                <path
                                  d={describeWheelSlicePath(cx, cy, radius, startDeg, endDeg)}
                                  fill={color}
                                  stroke="rgba(255,255,255,0.85)"
                                  strokeWidth="1.8"
                                />
                                <text
                                  x={tx}
                                  y={ty}
                                  fill="#ffffff"
                                  fontSize={fontSize}
                                  fontWeight="900"
                                  textAnchor="middle"
                                  dominantBaseline="middle"
                                  transform={`rotate(${midDeg + 90}, ${tx}, ${ty})`}
                                  style={{ textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}
                                >
                                  {getShortWheelLabel(st.fullName)}
                                </text>
                              </g>
                            );
                          })
                        )}
                      </svg>

                      {/* Center Spin Hub Button */}
                      <button
                        type="button"
                        disabled={quickWheelSpinning}
                        onClick={runCompactLuckyWheel}
                        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-14 h-14 rounded-full border-[3px] border-amber-200 bg-gradient-to-br from-amber-400 via-rose-500 to-fuchsia-600 text-white font-black text-xs shadow-[0_0_24px_rgba(251,191,36,0.75)] flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-transform disabled:opacity-80 ${
                          quickWheelSpinning ? 'animate-pulse' : 'hover:scale-105'
                        }`}
                        title="اضغط للف العجلة!"
                      >
                        <RotateCw className={`w-4 h-4 ${quickWheelSpinning ? 'animate-spin' : ''}`} />
                        <span className="text-[10px] leading-none mt-0.5">{quickWheelSpinning ? '...' : 'لفّ!'}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Winner Celebration & Explicit Remove / Keep / Reward Controls */}
                {quickWheelWinner && !quickWheelSpinning ? (
                  <div className="space-y-2 animate-fadeIn">
                    <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-fuchsia-600/45 via-amber-500/35 to-rose-600/45 px-3 py-2 text-center shadow-lg">
                      <p className="text-[10px] font-black text-amber-200">
                        🎉 الطالب المختار:
                      </p>
                      <p className="text-sm sm:text-base font-black text-white leading-tight truncate">
                        {quickWheelWinner.fullName}
                      </p>
                      <p className="text-[9px] text-amber-100/90 mt-0.5 font-bold">
                        {wheelWinnerAutoRemoved
                          ? '✅ تم حذفه من العجلة ولن يتكرر في السحبة القادمة'
                          : '🔄 مازال موجوداً في العجلة للسحبات القادمة'}
                      </p>
                    </div>

                    {/* Explicit Remove / Keep Toggle Buttons */}
                    <div className="grid grid-cols-2 gap-1.5">
                      {wheelWinnerAutoRemoved ? (
                        <button
                          type="button"
                          onClick={() => handleKeepWinnerInWheel(quickWheelWinner.id, quickWheelWinner.fullName)}
                          className="py-1.5 px-2 rounded-xl bg-white/10 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 text-[10px] font-black cursor-pointer flex items-center justify-center gap-1"
                        >
                          <RotateCw className="w-3 h-3" />
                          <span>إبقاءه بالعجلة</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleExcludeWinner(quickWheelWinner.id, quickWheelWinner.fullName)}
                          className="py-1.5 px-2 rounded-xl bg-rose-500/85 hover:bg-rose-500 text-white text-[10px] font-black cursor-pointer flex items-center justify-center gap-1 shadow-sm"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>حذف من العجلة</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={runCompactLuckyWheel}
                        className="py-1.5 px-2 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-[10px] font-black cursor-pointer flex items-center justify-center gap-1 shadow-sm"
                      >
                        <RotateCw className="w-3 h-3" />
                        <span>سحبة جديدة!</span>
                      </button>
                    </div>

                    {/* Instant Star Rewards */}
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => awardQuickPoints(quickWheelWinner, 5, 'مشاركة من عجلة الحظ')}
                        className="flex-1 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1 cursor-pointer shadow-sm"
                      >
                        <Star className="w-3.5 h-3.5 fill-slate-950" />
                        <span>+5 نجوم</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => awardQuickPoints(quickWheelWinner, 10, 'فوز وتفوق في عجلة الحظ')}
                        className="flex-1 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1 cursor-pointer shadow-sm"
                      >
                        <Trophy className="w-3.5 h-3.5" />
                        <span>+10 كأس</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={quickWheelSpinning || displayWheelPool.length === 0}
                    onClick={runCompactLuckyWheel}
                    className="w-full py-2 rounded-2xl bg-gradient-to-r from-fuchsia-600 via-rose-500 to-amber-500 hover:brightness-110 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-60"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{quickWheelSpinning ? 'العجلة تدور... ترقّب الفائز! 🔥' : 'لفّ العجلة الآن! 🎡'}</span>
                  </button>
                )}
                </div>
              </div>
            );
          })()}
        </>
      )}

      {/* EMBEDDED FULLSCREEN SMART WHITEBOARD WITH AUTOMATIC LIVE STUDENT BROADCAST */}
      <SmartWhiteboardModal
        isOpen={isWhiteboardOpen}
        onClose={() => {
          setIsWhiteboardOpen(false);
          const wasStarted = whiteboardStartedRef.current;
          whiteboardStartedRef.current = false;
          if (isSharingScreen && studioMode === 'pdf' && pdfCanvasRef.current) {
            const frame = composeAnnotatedCanvasDataUrl(
              pdfCanvasRef.current,
              drawCanvasRef.current,
              pdfHighlighterCanvasRef.current,
              0.78
            );
            if (frame) {
              relayScreenFrameToAll('start', {
                sourceType: 'pdf',
                title: activeFileMeta?.fileName || resolvedGradeLabel,
                slideIndex: pageNumber,
                totalSlides: totalPages,
                frame,
                forceHttp: true
              });
            }
          } else if (isSharingScreen && studioMode === 'screen') {
            relayScreenFrameToAll('start', {
              sourceType: shareSourceType,
              title: shareSourceType === 'powerpoint' ? 'عرض باوربوينت مباشر' : 'شاشة المدرب المباشرة',
              forceHttp: true
            });
          } else if (wasStarted && !isSharingScreen) {
            stopAllStudentBroadcasts('تم إغلاق السبورة وفصل البث من عند المتدربين ✅');
          }
        }}
        defaultFullscreen={true}
        autoBroadcast={true}
        onBroadcastFrame={handleWhiteboardAutoBroadcast}
      />
    </div>
  );
};
