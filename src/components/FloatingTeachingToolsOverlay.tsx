import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  PenTool,
  Highlighter,
  Radio,
  Search,
  Square,
  Clock,
  Target,
  RotateCw,
  HelpCircle,
  UserCheck,
  Star,
  Trophy,
  Pin,
  Trash2,
  X,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Award,
  CheckCircle,
  Maximize2,
  Minimize2,
  Zap,
  Bot,
  Volume2,
  Share2,
  Users,
  Layers,
  Palette,
  Circle,
  Move, Video, Link2, Monitor,
  Lock,
  MessageSquare,
  Crown,
  Hand,
  ExternalLink
} from 'lucide-react';
import { useCenter } from '../context/CenterContext';
import { api } from '../services/api';
import { audioService } from '../services/audioService';
import { SmartWhiteboardModal } from './SmartWhiteboardModal';
import { SmartSpeakerModal } from './SmartSpeakerModal';
import { FloatingPointsModal } from './FloatingPointsModal';
import { SmartFortuneWheelModal } from './SmartFortuneWheelModal';
import { CelebrationBalloonsOverlay } from './CelebrationBalloonsOverlay';
import { LogoUpdateProgressRing } from './LogoUpdateProgressRing';
import { NagahStarMedallion } from './NagahStarMedallion';
import { TeacherLabCommandHubModal } from './lab/TeacherLabCommandHubModal';
import { getResolvedTraineePhoto, handleTraineePhotoError } from '../utils/centerLogo';
import {
  DrawPoint,
  HIGHLIGHTER_COLORS,
  HIGHLIGHTER_OPACITY_PRESETS,
  detectAndSnapShape,
  drawRecognizedShape,
  hexToRgba,
  renderSmoothStroke,
  snapToStraightLine
} from '../utils/smartDrawEngine';
import { SmartLaserController } from '../utils/smartLaserEngine';
import { captureViewportForMagnifier } from '../utils/magnifierSnapshot';
import { getStaffAuthHeaders } from '../utils/authHeaders';
import { buildStructuredGroupOptgroups } from '../utils/groupHierarchy';

interface FloatingTeachingToolsOverlayProps {
  activeSessionId?: string;
  onNavigateToView?: (view: string) => void;
  portalMode?: 'trainer' | 'student';
}

const normalizeArabicDayToken = (value: string): string =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/^ال/, '');

const parseScheduleTimeToMinutes = (raw?: string | null): number | null => {
  if (!raw) return null;
  const cleaned = String(raw).trim().toLowerCase();
  const match = cleaned.match(/(\d{1,2})\s*:\s*(\d{2})/);
  if (!match) return null;
  let hours = Number(match[1]);
  const mins = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(mins)) return null;
  const isPM = /(pm|م|مساء|مساءً)/i.test(cleaned);
  const isAM = /(am|ص|صباح|صباحاً)/i.test(cleaned);
  if (isPM && hours < 12) hours += 12;
  if (isAM && hours === 12) hours = 0;
  return hours * 60 + mins;
};

const getCairoNowInfo = (): { dayTokens: string[]; totalMinutes: number; todayStr: string } => {
  const now = new Date();
  const arDays = ['الاحد', 'الاثنين', 'الثلاثاء', 'الاربعاء', 'الخميس', 'الجمعه', 'السبت'];
  const enDays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Africa/Cairo',
      weekday: 'long',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(now);
    const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
    const weekdayEn = get('weekday').toLowerCase();
    const dayIdx = enDays.indexOf(weekdayEn);
    const hour = Number(get('hour')) % 24;
    const minute = Number(get('minute'));
    const year = get('year');
    const month = get('month');
    const day = get('day');
    const dayTokens = [
      weekdayEn,
      weekdayEn.slice(0, 3),
      ...(dayIdx >= 0 ? [arDays[dayIdx], normalizeArabicDayToken(arDays[dayIdx])] : [])
    ].filter(Boolean);
    return {
      dayTokens,
      totalMinutes: hour * 60 + minute,
      todayStr: year && month && day ? `${year}-${month}-${day}` : now.toISOString().split('T')[0]
    };
  } catch {
    const dayIdx = now.getDay();
    return {
      dayTokens: [enDays[dayIdx], enDays[dayIdx].slice(0, 3), arDays[dayIdx], normalizeArabicDayToken(arDays[dayIdx])],
      totalMinutes: now.getHours() * 60 + now.getMinutes(),
      todayStr: now.toISOString().split('T')[0]
    };
  }
};

export const FloatingTeachingToolsOverlay: React.FC<FloatingTeachingToolsOverlayProps> = ({
  activeSessionId,
  onNavigateToView,
  portalMode = 'trainer'
}) => {
  const isStudentMode = portalMode === 'student';
  const posStorageKey = isStudentMode ? 'nagah_student_orb_pos' : 'nagah_teaching_orb_pos';
  const { activeBranchId, branches, courses, showToast, refreshKey, addPointsOptimistic } = useCenter();

  // Smart Speaker & Teacher Lab Hub Modal State
  const [isSmartSpeakerOpen, setIsSmartSpeakerOpen] = useState(false);
  const [isFloatingPointsOpen, setIsFloatingPointsOpen] = useState(false);
  const [isLabCommandHubOpen, setIsLabCommandHubOpen] = useState(false);

  // Floating Bar Expansion & Position
  const [isOpen, setIsIsOpen] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [studentHandRaised, setStudentHandRaised] = useState(false);
  const [orbStudentBadge, setOrbStudentBadge] = useState<{ code: string; stars: number } | null>(null);

  useEffect(() => {
    if (!isStudentMode) {
      setOrbStudentBadge(null);
      return;
    }
    const readBadge = () => {
      try {
        const raw =
          sessionStorage.getItem('nagah_kiosk_student') ||
          localStorage.getItem('nagah_kiosk_student') ||
          localStorage.getItem('nagah_student_portal_session');
        if (!raw) {
          setOrbStudentBadge(null);
          return;
        }
        const parsed = JSON.parse(raw);
        const code = String(parsed?.code || parsed?.studentCode || parsed?.id || '').trim();
        const pts = Number(parsed?.totalPoints ?? parsed?.points ?? 0);
        const stars = Number(parsed?.stats?.stars ?? parsed?.starsCount ?? Math.max(0, Math.floor(pts / 10)));
        if (code) setOrbStudentBadge({ code, stars: Number.isFinite(stars) ? stars : 0 });
        else setOrbStudentBadge(null);
      } catch {
        setOrbStudentBadge(null);
      }
    };
    readBadge();
    const t = window.setInterval(readBadge, 4000);
    window.addEventListener('storage', readBadge);
    return () => {
      window.clearInterval(t);
      window.removeEventListener('storage', readBadge);
    };
  }, [isStudentMode]);
  const snapToNearestEdge = useCallback((rawX: number, rawY: number) => {
    if (typeof window === 'undefined') return { x: 14, y: 600 };
    const edgeMargin = 14;
    const rightX = Math.max(edgeMargin, window.innerWidth - 74);
    const snappedX = rawX < window.innerWidth / 2 ? edgeMargin : rightX;
    const clampedY = Math.max(76, Math.min(window.innerHeight - 108, rawY));
    return { x: snappedX, y: clampedY };
  }, []);

  const getBottomRightDockPosition = useCallback(() => {
    if (typeof window === 'undefined') return { x: 14, y: 600 };
    return {
      x: 14,
      y: Math.max(76, window.innerHeight - 108)
    };
  }, []);

  const [position, setPosition] = useState<{ x: number; y: number }>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(posStorageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Number.isFinite(Number(parsed.x)) && Number.isFinite(Number(parsed.y))) {
            const edgeMargin = 14;
            const rightX = Math.max(edgeMargin, window.innerWidth - 74);
            return {
              x: Number(parsed.x) < window.innerWidth / 2 ? edgeMargin : rightX,
              y: Math.max(76, Math.min(window.innerHeight - 108, Number(parsed.y)))
            };
          }
        }
      } catch {}
      return { x: 14, y: Math.max(76, window.innerHeight - 108) };
    }
    return { x: 14, y: 600 };
  });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; posX: number; posY: number }>({ startX: 0, startY: 0, posX: 14, posY: 600 });
  const positionRef = useRef(position);
  positionRef.current = position;

  // Active Tool Mode
  const [activeTool, setActiveTool] = useState<string>('none');
  const prevActiveToolRef = useRef<string>('none');
  const prevIsOpenRef = useRef<boolean>(false);

  // Return floating orb smoothly to nearest safe edge when closing an active tool or collapsing radial menu (unless pinned)
  useEffect(() => {
    const wasToolActive = prevActiveToolRef.current !== 'none';
    const wasMenuOpen = prevIsOpenRef.current;
    prevActiveToolRef.current = activeTool;
    prevIsOpenRef.current = isOpen;

    if (!isPinned && activeTool === 'none' && !isOpen && (wasToolActive || wasMenuOpen)) {
      const dock = snapToNearestEdge(positionRef.current.x, positionRef.current.y);
      setPosition(dock);
      try {
        localStorage.setItem(posStorageKey, JSON.stringify(dock));
      } catch {}
    }
  }, [activeTool, isOpen, isPinned, snapToNearestEdge, posStorageKey]);

  // Allow fullscreen PowerPoint / Lesson docks to trigger Floating Teaching Tools cleanly on top
  useEffect(() => {
    const onOpenTool = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      const tool = String(detail?.tool || '');
      if (tool === 'stars' || tool === 'points') {
        setActiveTool('points');
      } else if (tool === 'quick_question') {
        setActiveTool('quick_question');
      } else if (tool === 'whiteboard') {
        setActiveTool('whiteboard');
      } else if (tool === 'wheel') {
        setActiveTool('wheel');
      }
    };
    window.addEventListener('nagah:open_teaching_tool', onOpenTool);
    return () => window.removeEventListener('nagah:open_teaching_tool', onOpenTool);
  }, []);

  // Recent Tools Persistence (Last 3 Used Tools)
  const [recentTools, setRecentTools] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('nagah_recent_tools');
      return saved ? JSON.parse(saved) : ['pen', 'laser', 'timer'];
    } catch (e) {
      return ['pen', 'laser', 'timer'];
    }
  });

  // Drawing Canvas State (Pen / Highlighter with Auto-Shape & True Multiply Highlighter)
  const [drawColor, setDrawColor] = useState<string>('#ef4444'); // Red default
  const [highlighterColorId, setHighlighterColorId] = useState<string>('yellow');
  const [highlighterOpacity, setHighlighterOpacity] = useState<number>(0.25);
  const [straightHighlighter, setStraightHighlighter] = useState<boolean>(true);
  const [autoShapeEnabled, setAutoShapeEnabled] = useState<boolean>(true);
  const [drawSize, setDrawSize] = useState<number>(4);
  const [isDrawing, setIsDrawing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const activeStrokePointsRef = useRef<DrawPoint[]>([]);
  const strokeSnapshotRef = useRef<ImageData | null>(null);
  const selectedHighlighter = HIGHLIGHTER_COLORS.find(h => h.id === highlighterColorId) || HIGHLIGHTER_COLORS[0];
  const selectedHighlighterRgba = hexToRgba(selectedHighlighter.hex, highlighterOpacity);

  // Laser Pointer State & Smart Glowing Ink Controller
  const [laserPos, setLaserPos] = useState<{ x: number; y: number }>({ x: -100, y: -100 });
  const [laserTrail, setLaserTrail] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const [smartLaserInkEnabled, setSmartLaserInkEnabled] = useState<boolean>(true);
  const [smartLaserColor, setSmartLaserColor] = useState<string>('#ef4444');
  const smartLaserCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const smartLaserCtrlRef = useRef<SmartLaserController | null>(null);
  const smartLaserDrawingRef = useRef<boolean>(false);

  // Magnifier Lens State (True Optical Raster Magnification — Zero innerHTML / XSS-free)
  const [lensPos, setLensPos] = useState<{ x: number; y: number }>(() => ({
    x: typeof window !== 'undefined' ? Math.round(window.innerWidth / 2) : 320,
    y: typeof window !== 'undefined' ? Math.round(window.innerHeight / 2) : 240
  }));
  const [lensZoom, setLensZoom] = useState<number>(2.5);
  const [lensRadius, setLensRadius] = useState<number>(280);
  const [lensSnapshot, setLensSnapshot] = useState<{ dataUrl: string; width: number; height: number } | null>(null);
  const [isCapturingLens, setIsCapturingLens] = useState<boolean>(false);
  const lensCaptureInFlightRef = useRef<boolean>(false);

  const refreshLensSnapshot = useCallback(async () => {
    if (lensCaptureInFlightRef.current) return;
    lensCaptureInFlightRef.current = true;
    setIsCapturingLens(true);
    try {
      const snap = await captureViewportForMagnifier();
      if (snap) {
        setLensSnapshot(snap);
      }
    } catch {
      // Quiet fallback
    } finally {
      lensCaptureInFlightRef.current = false;
      setIsCapturingLens(false);
    }
  }, []);

  // Focus Mode State
  const [focusCenter, setFocusCenter] = useState<{ x: number; y: number }>({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const [focusRadius, setFocusRadius] = useState<number>(180);
  const [focusShape, setFocusShape] = useState<'circle' | 'rectangle'>('circle');

  // Interactive Blackboard / Whiteboard State
  const [wbMode, setWbMode] = useState<'pen' | 'eraser' | 'line' | 'rect' | 'circle' | 'text'>('pen');
  const [wbColor, setWbColor] = useState<string>('#0f172a');
  const [wbBg, setWbBg] = useState<'black' | 'white' | 'grid'>('white');
  const [wbBroadcastMsg, setWbBroadcastMsg] = useState('');

  // Smart Timer State
  const [timerTaskTitle, setTimerTaskTitle] = useState('تحدي بايثون السريع - 5 دقائق');
  const [timerSeconds, setTimerSeconds] = useState<number>(300);
  const [timerInitialSeconds, setTimerInitialSeconds] = useState<number>(300);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);

  // Random Student Picker State
  const [pickingStudent, setPickingStudent] = useState<boolean>(false);
  const [selectedStudentResult, setSelectedStudentResult] = useState<string | null>(null);

  // Quick Question State (Self-contained On-Top Launcher across Presentations & Screens)
  const [qqType, setQqType] = useState<'choices' | 'true_false'>('choices');
  const [qqPrompt, setQqPrompt] = useState('');
  const [qqOptions, setQqOptions] = useState<string[]>(['أ / A', 'ب / B', 'ج / C', 'د / D']);
  const [qqPointsReward, setQqPointsReward] = useState<number>(10);
  const [liveQqState, setLiveQqState] = useState<any>(null);
  const [qqBusy, setQqBusy] = useState<boolean>(false);

  // Points Award State
  const [selectedTraineeForPoints, setSelectedTraineeForPoints] = useState<string>('');
  const [pointsAmount, setPointsAmount] = useState<number>(10);
  const [pointsReason, setPointsReason] = useState<string>('إجابة ممتازة ومشاركة متميزة');
  const [selectedPointStudentIds, setSelectedPointStudentIds] = useState<string[]>([]);
  const [pointSearchQuery, setPointSearchQuery] = useState<string>('');
  const [pointFilterMode, setPointFilterMode] = useState<'all' | 'present_online'>('all');
  const [pointTargetMode, setPointTargetMode] = useState<'single' | 'multi' | 'all_present'>('single');
  const [awardingStudentId, setAwardingStudentId] = useState<string | null>(null);
  const [celebrationOverlay, setCelebrationOverlay] = useState<{ active: boolean; title?: string; pointsBadge?: string; subtitle?: string }>({ active: false });

  // Live Session Insights Alerts State (computed from real attendance & lab devices)
  const [copilotAlerts, setCopilotAlerts] = useState<Array<{ id: string; type: 'warning' | 'info' | 'success'; text: string; actionText?: string }>>([]);

  // Dynamic Per-Branch Students & Groups Sync Engine with Smart Group Filtering
  const [liveStudents, setLiveStudents] = useState<string[]>([]);
  const [rawTrainees, setRawTrainees] = useState<any[]>([]);
  const [availableGroups, setAvailableGroups] = useState<any[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>('auto'); // 'auto' | 'all' | groupId
  const [activeDetectedGroupName, setActiveDetectedGroupName] = useState<string>('');
  const [isSyncingStudents, setIsSyncingStudents] = useState<boolean>(false);

  const syncBranchStudents = useCallback(async (targetBranchId?: string, forceRefresh = true, silent = false, overrideGroupId?: string) => {
    const bId = targetBranchId !== undefined ? targetBranchId : activeBranchId;
    const currentGId = overrideGroupId !== undefined ? overrideGroupId : selectedGroupId;
    setIsSyncingStudents(true);
    try {
      const { dayTokens, totalMinutes: currentTimeNum, todayStr } = getCairoNowInfo();

      const [allTrainees, attendanceRecords, devices, groupsData] = await Promise.all([
        api.getTrainees().catch(() => []),
        api.getAttendance({ date: todayStr }).catch(() => []),
        api.getDevices().catch(() => []),
        api.getGroups().catch(() => [])
      ]);

      const safeTrainees = Array.isArray(allTrainees) ? allTrainees : [];
      const safeAttendance = Array.isArray(attendanceRecords) ? attendanceRecords : [];
      const safeDevices = Array.isArray(devices) ? devices : [];
      const safeGroups = Array.isArray(groupsData) ? groupsData : [];

      setAvailableGroups(safeGroups);

      // Strict branch filter
      let branchTrainees = safeTrainees;
      if (bId && bId !== 'all') {
        branchTrainees = safeTrainees.filter((t) => !t.branchId || t.branchId === bId);
      }
      const branchGroups =
        bId && bId !== 'all'
          ? safeGroups.filter((g) => !g.branchId || g.branchId === bId)
          : safeGroups;

      const isGroupScheduledNow = (g: any): boolean => {
        const rawDays = g.scheduleDays || g.days || [];
        const daysArray: string[] = Array.isArray(rawDays)
          ? rawDays
          : typeof rawDays === 'string'
          ? rawDays.split(/[,،/|]+/)
          : [];
        const isDayMatch = daysArray.some((rawDay) => {
          const norm = normalizeArabicDayToken(rawDay);
          if (!norm) return false;
          return dayTokens.some((tok) => {
            const nt = normalizeArabicDayToken(tok);
            return nt === norm || nt.includes(norm) || norm.includes(nt);
          });
        });
        if (!isDayMatch) return false;

        const startMins = parseScheduleTimeToMinutes(g.startTime || g.scheduleTime);
        if (startMins === null) return false;
        const parsedEnd = parseScheduleTimeToMinutes(g.endTime);
        const endMins = parsedEnd !== null && parsedEnd > startMins ? parsedEnd : startMins + 90;
        return currentTimeNum >= startMins - 10 && currentTimeNum <= endMins + 10;
      };

      const enrichTrainee = (t: any) => {
        const att = safeAttendance.find((a) => a.traineeId === t.id);
        const dev = safeDevices.find(
          (d) =>
            d.isOnline &&
            ((d as any).currentTraineeId === t.id ||
              (t.code && (d as any).currentTraineeCode === t.code) ||
              (t.fullName && d.currentTraineeName === t.fullName))
        );

        let status: 'present' | 'absent' | 'late' | 'excused' = 'absent';
        if (dev) {
          status = 'present';
        } else if (att) {
          status = (att.status as any) || 'present';
        }

        return {
          ...t,
          attendanceStatus: status,
          isDeviceOnline: !!dev,
          onlineDeviceId: dev?.name || dev?.deviceId || ''
        };
      };

      // Determine active group strictly according to schedule & live lab presence (never dump finished earlier-day groups!)
      let effectiveGroupId = currentGId;
      let displayTrainees: any[] = [];

      if (currentGId === 'auto') {
        const matchingGroup = branchGroups.find(isGroupScheduledNow);
        if (matchingGroup) {
          effectiveGroupId = matchingGroup.id;
          const timeLabel = `${matchingGroup.startTime || (matchingGroup as any).scheduleTime || ''}${matchingGroup.endTime ? ` - ${matchingGroup.endTime}` : ''}`;
          setActiveDetectedGroupName(`المجموعة الحالية حسب الجدول: ${matchingGroup.name}${timeLabel ? ` (${timeLabel})` : ''}`);
          displayTrainees = branchTrainees.filter((t) => t.groupId === matchingGroup.id).map(enrichTrainee);
        } else {
          // Outside scheduled group hours: show ONLY students currently connected online on lab devices right now!
          const onlineNow = branchTrainees.map(enrichTrainee).filter((t) => t.isDeviceOnline);
          if (onlineNow.length > 0) {
            effectiveGroupId = 'online_now';
            setActiveDetectedGroupName(`المتصلون على أجهزة المعمل الآن (${onlineNow.length})`);
            displayTrainees = onlineNow;
          } else {
            effectiveGroupId = 'none_active';
            setActiveDetectedGroupName('لا توجد مجموعة في هذا التوقيت حالياً — اختر مجموعة من القائمة');
            displayTrainees = [];
          }
        }
      } else if (currentGId !== 'all') {
        const selectedG = safeGroups.find((g) => g.id === currentGId);
        setActiveDetectedGroupName(selectedG ? `المجموعة: ${selectedG.name}` : '');
        displayTrainees = branchTrainees.filter((t) => t.groupId === currentGId).map(enrichTrainee);
      } else {
        setActiveDetectedGroupName('جميع المجموعات');
        displayTrainees = branchTrainees.map(enrichTrainee);
      }

      const enrichedTrainees = displayTrainees;
      const formattedList = displayTrainees.map((t) => `${t.code || t.id} - ${t.fullName}`);
      setLiveStudents(formattedList);
      setRawTrainees(displayTrainees);
      setSelectedPointStudentIds((prev) => {
        if (displayTrainees.length === 0) return [];
        if (prev.length === 0 || forceRefresh) {
          const presentIds = displayTrainees
            .filter((t) => t.isDeviceOnline || t.attendanceStatus === 'present' || t.attendanceStatus === 'late')
            .map((t) => t.id);
          return presentIds;
        }
        return prev.filter((id) => displayTrainees.some((t) => t.id === id));
      });

      if (formattedList.length > 0) {
        setSelectedTraineeForPoints(formattedList[0]);
      } else {
        setSelectedTraineeForPoints('');
      }

      // Compute real live alerts from actual group trainees, attendance, and online devices
      const liveAlerts: Array<{ id: string; type: 'warning' | 'info' | 'success'; text: string; actionText?: string }> = [];
      const onlineCount = enrichedTrainees.filter(t => t.isDeviceOnline).length;
      const absentTrainees = enrichedTrainees.filter(t => t.attendanceStatus === 'absent' && !t.isDeviceOnline);
      const topStudent = [...displayTrainees].sort((a, b) => (Number(b.totalPoints) || 0) - (Number(a.totalPoints) || 0))[0];

      if (onlineCount > 0) {
        liveAlerts.push({
          id: 'live-online',
          type: 'success',
          text: `${onlineCount} طالب متصلون حالياً على أجهزة المعمل وجاهزون للتفاعل.`,
          actionText: 'إطلاق سؤال سريع'
        });
      }
      if (absentTrainees.length > 0 && effectiveGroupId !== 'all') {
        liveAlerts.push({
          id: 'live-absent',
          type: 'warning',
          text: `${absentTrainees.length} طالب من المجموعة لم يسجلوا حضورهم بعد اليوم.`,
          actionText: 'مراجعة الغياب'
        });
      }
      if (topStudent && (Number(topStudent.totalPoints) || 0) > 0) {
        liveAlerts.push({
          id: 'live-top',
          type: 'info',
          text: `المتصدر حالياً: ${topStudent.fullName} برصيد ${topStudent.totalPoints} نقطة.`,
          actionText: 'منح نقاط تشجيع'
        });
      }
      if (liveAlerts.length === 0) {
        liveAlerts.push({
          id: 'live-ready',
          type: 'info',
          text: `القاعة جاهزة (${displayTrainees.length} متدرب). اختر أداة من الشريط للبدء.`,
          actionText: 'تحديث الحضور'
        });
      }
      setCopilotAlerts(liveAlerts);

      // Silent sync by default - no annoying toast popups on tab switch
    } catch (err) {
      // Quiet background error handling
    } finally {
      setIsSyncingStudents(false);
    }
  }, [activeBranchId, selectedGroupId, showToast]);

  // Initial Sync and Branch Switching Listener (trainer/admin mode only — never fetch admin roster in student portal)
  useEffect(() => {
    if (isStudentMode) return;
    syncBranchStudents(activeBranchId, false, true);
  }, [activeBranchId, refreshKey, isStudentMode, syncBranchStudents]);

  // Auto-refresh live attendance & connected devices immediately whenever Points Modal opens
  useEffect(() => {
    if (isStudentMode || activeTool !== 'points') return;
    syncBranchStudents(activeBranchId, true, true);
  }, [activeTool, isStudentMode, activeBranchId, syncBranchStudents]);

  // Poll active quick question state cleanly while Quick Question on-top modal is open
  useEffect(() => {
    if (isStudentMode || activeTool !== 'quick_question') return;
    let active = true;
    const pullQuestion = async () => {
      try {
        const res = await fetch('/api/lab/quick-question', { headers: getStaffAuthHeaders(false) });
        const json = await res.json();
        if (active && json?.success) {
          setLiveQqState(json.data || null);
        }
      } catch {}
    };
    pullQuestion();
    const timer = window.setInterval(pullQuestion, 1800);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [activeTool, isStudentMode]);

  // Keep student hand-raise badge synced with StudentKioskView
  useEffect(() => {
    const onHandState = (evt: Event) => {
      const detail = (evt as CustomEvent)?.detail;
      if (detail && typeof detail.raised === 'boolean') {
        setStudentHandRaised(detail.raised);
      }
    };
    window.addEventListener('nagah:student-hand-state', onHandState);
    return () => window.removeEventListener('nagah:student-hand-state', onHandState);
  }, []);

  // Listen to actions triggered from the Windows Desktop Floating Bubble (TR/Admin mode)
  useEffect(() => {
    const onMessage = (evt: MessageEvent) => {
      const data = evt?.data;
      if (!data || data.source !== 'nagah-desktop-bubble') return;
      const action = String(data.action || '');
      const token =
        localStorage.getItem('nagah_token') ||
        localStorage.getItem('token') ||
        sessionStorage.getItem('nagah_trainer_token') ||
        '';
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      if (action === 'focus_lock' || action === 'focus_unlock') {
        const isOpen = action === 'focus_unlock';
        fetch('/api/lab/status', {
          method: 'POST',
          headers,
          body: JSON.stringify({ isOpen, branchId: activeBranchId || 'global' })
        })
          .then((r) => {
            if (r.ok) {
              showToast(
                isOpen ? 'تم فتح أجهزة الطلاب من الشريط العائم' : 'تم قفل أجهزة الطلاب «انتظر وتابع الشرح»',
                'success'
              );
            }
          })
          .catch(() => {});
      } else if (action === 'screen_share_start' || action === 'screen_share_stop') {
        setIsLabCommandHubOpen(true);
        showToast(
          action === 'screen_share_start'
            ? 'اختر بدء البث المباشر لمشاركة شاشتك مع المعمل'
            : 'يمكنك إيقاف البث المباشر من لوحة المعمل',
          'info'
        );
      } else if (action === 'open_lab') {
        setIsLabCommandHubOpen(true);
      }
    };
    window.addEventListener('message', onMessage);

    // Also subscribe directly to Electron Desktop Floating Toolbar IPC events
    const desktopBridge = typeof window !== 'undefined' ? (window as any).nagahDesktop : null;
    let unsubDesktopAction: (() => void) | null = null;
    if (desktopBridge && typeof desktopBridge.onTrainerAction === 'function') {
      unsubDesktopAction = desktopBridge.onTrainerAction((rawAction: string) => {
        const action = String(rawAction || '');
        if (action === 'toggle_laser') {
          setActiveTool((prev) => {
            const next = prev === 'laser' ? 'none' : 'laser';
            showToast(next === 'laser' ? 'تم تفعيل مؤشر الليزر 🔴' : 'تم إيقاف مؤشر الليزر', 'info');
            return next;
          });
        } else if (action === 'open_quick_stars') {
          desktopBridge.restoreMainWindow?.();
          setActiveTool('points');
          setIsIsOpen(true);
        } else if (action === 'open_fortune_wheel') {
          desktopBridge.restoreMainWindow?.();
          setActiveTool('wheel');
          setIsIsOpen(true);
        } else if (action === 'toggle_pen') {
          setActiveTool((prev) => (prev === 'pen' ? 'none' : 'pen'));
        } else if (action === 'toggle_highlighter') {
          setActiveTool((prev) => (prev === 'highlighter' ? 'none' : 'highlighter'));
        } else if (action === 'toggle_lens') {
          setActiveTool((prev) => (prev === 'lens' ? 'none' : 'lens'));
        } else if (action === 'toggle_screen_share') {
          let handledByStudio = false;
          const ev = new CustomEvent('nagah:desktop-toggle-screen-share', {
            detail: { markHandled: () => { handledByStudio = true; } }
          });
          window.dispatchEvent(ev);
          if (!handledByStudio) {
            desktopBridge.restoreMainWindow?.();
            setIsLabCommandHubOpen(true);
            showToast('افتح استوديو العرض في الجلسات التفاعلية لبدء مشاركة الشاشة مباشرة', 'info');
          }
        } else if (action === 'open_lab_hub') {
          desktopBridge.restoreMainWindow?.();
          setIsLabCommandHubOpen(true);
        }
      });
    }

    return () => {
      window.removeEventListener('message', onMessage);
      try { unsubDesktopAction?.(); } catch {}
    };
  }, [activeBranchId, showToast]);

  // Initialize Canvas for Drawing Overlay (preserve existing strokes across tool switches & viewport resizes)
  useEffect(() => {
    if (activeTool === 'pen' || activeTool === 'highlighter') {
      const handleResize = () => {
        const cvs = canvasRef.current;
        if (!cvs) return;
        const nextW = window.innerWidth;
        const nextH = window.innerHeight;
        if (cvs.width === nextW && cvs.height === nextH) return;
        let backup: HTMLCanvasElement | null = null;
        if (cvs.width > 0 && cvs.height > 0) {
          backup = document.createElement('canvas');
          backup.width = cvs.width;
          backup.height = cvs.height;
          backup.getContext('2d')?.drawImage(cvs, 0, 0);
        }
        cvs.width = nextW;
        cvs.height = nextH;
        if (backup) {
          cvs.getContext('2d')?.drawImage(backup, 0, 0);
        }
      };
      handleResize();
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, [activeTool]);

  // Initialize Smart Laser Canvas & FIFO Glowing Ink Engine
  useEffect(() => {
    if (activeTool !== 'laser' || !smartLaserInkEnabled) {
      smartLaserCtrlRef.current?.destroy();
      smartLaserCtrlRef.current = null;
      smartLaserDrawingRef.current = false;
      return;
    }
    const syncSize = () => {
      if (smartLaserCanvasRef.current) {
        smartLaserCanvasRef.current.width = window.innerWidth;
        smartLaserCanvasRef.current.height = window.innerHeight;
      }
    };
    syncSize();
    const ctrl = new SmartLaserController(
      () => smartLaserCanvasRef.current?.getContext('2d') ?? null,
      {
        maxItems: 4,
        ttlMs: 5000,
        fadeMs: 850,
        overflowFadeMs: 450,
        digitPauseMs: 950,
        defaultColor: smartLaserColor,
        lineWidth: 5
      }
    );
    smartLaserCtrlRef.current = ctrl;
    window.addEventListener('resize', syncSize);
    return () => {
      window.removeEventListener('resize', syncSize);
      ctrl.destroy();
      if (smartLaserCtrlRef.current === ctrl) smartLaserCtrlRef.current = null;
      smartLaserDrawingRef.current = false;
    };
  }, [activeTool, smartLaserInkEnabled]);

  useEffect(() => {
    smartLaserCtrlRef.current?.setColor(smartLaserColor);
  }, [smartLaserColor]);

  // Timer Tick Listener
  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimerSeconds(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            setIsTimerRunning(false);
            audioService.playSessionEndFanfare();
            setTimeout(() => showToast('انتهى الوقت المحدد للنشاط! 🎉', 'success'), 0);
            return 0;
          }
          if (prev === 61) {
            audioService.playFiveMinuteWarningAlert();
            setTimeout(() => showToast('تبقى دقيقة واحدة فقط على نهاية المؤقت! ⏱️', 'warning'), 0);
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, showToast]);

  // Laser Pointer & Lens Mouse Tracker & Lens Mouse Wheel Zoom
  useEffect(() => {
    if (activeTool !== 'laser' && activeTool !== 'lens' && activeTool !== 'focus') return;

    let trailIdCounter = 0;
    const handleMouseMove = (e: MouseEvent) => {
      if (activeTool === 'laser') {
        setLaserPos({ x: e.clientX, y: e.clientY });
        const newPoint = { id: Date.now() + (trailIdCounter++), x: e.clientX, y: e.clientY };
        setLaserTrail(prev => [newPoint, ...prev.slice(0, 5)]);
      } else if (activeTool === 'lens') {
        setLensPos({ x: e.clientX, y: e.clientY });
      } else if (activeTool === 'focus') {
        setFocusCenter({ x: e.clientX, y: e.clientY });
      }
    };

    const handleWheelZoom = (e: WheelEvent) => {
      if (activeTool === 'lens') {
        e.preventDefault();
        if (e.shiftKey) {
          // Shift + Wheel adjusts glass diameter separately
          setLensRadius(prev =>
            e.deltaY < 0 ? Math.min(440, prev + 24) : Math.max(180, prev - 24)
          );
          return;
        }
        // Standard Wheel strictly magnifies/de-magnifies what is UNDERNEATH the lens!
        if (e.deltaY < 0) {
          setLensZoom(prev => Math.min(6.5, Number((prev + 0.4).toFixed(1))));
        } else {
          setLensZoom(prev => Math.max(1.4, Number((prev - 0.4).toFixed(1))));
        }
      }
    };

    const handleDoubleClickZoom = (e: MouseEvent) => {
      if (activeTool === 'lens') {
        const targetEl = e.target as HTMLElement | null;
        if (targetEl?.closest?.('[data-magnifier-ignore="true"]')) return;
        e.preventDefault();
        const zoomSteps = [1.8, 2.5, 3.5, 4.5, 6.0];
        setLensZoom(prev => zoomSteps.find(z => z > prev + 0.15) ?? zoomSteps[0]);
      }
    };

    const handleLensContextClose = (e: MouseEvent) => {
      if (activeTool === 'lens') {
        e.preventDefault();
        setActiveTool('none');
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('wheel', handleWheelZoom, { passive: false });
    window.addEventListener('dblclick', handleDoubleClickZoom);
    window.addEventListener('contextmenu', handleLensContextClose);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('wheel', handleWheelZoom);
      window.removeEventListener('dblclick', handleDoubleClickZoom);
      window.removeEventListener('contextmenu', handleLensContextClose);
    };
  }, [activeTool]);

  // Global Keyboard Shortcuts Listener for Teaching Tools
  useEffect(() => {
    const handleKeyDownShortcuts = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement;
      const tag = targetEl?.tagName?.toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || targetEl?.isContentEditable) {
        return;
      }

      if (e.key === 'Escape') {
        if (activeTool !== 'none') {
          setActiveTool('none');
          showToast('تم إيقاف الأداة الحالية (Esc) ❌', 'info');
        } else if (isOpen && !isPinned) {
          setIsIsOpen(false);
        }
        return;
      }

      if (e.altKey) {
        const key = e.code;
        let targetTool: string | null = null;
        let toolName = '';

        if (key === 'KeyP') { targetTool = 'pen'; toolName = 'القلم 🖊️'; }
        else if (key === 'KeyH') { targetTool = 'highlighter'; toolName = 'التمييز 🖍️'; }
        else if (key === 'KeyL') { targetTool = 'laser'; toolName = 'الليزر 🔴'; }
        else if (key === 'KeyM' || key === 'KeyZ') { targetTool = 'lens'; toolName = 'العدسة المكبرة 🔍'; }
        else if (key === 'KeyF') { targetTool = 'focus'; toolName = 'وضع التركيز 🎯'; }
        else if (key === 'KeyW') { targetTool = 'whiteboard'; toolName = 'السبورة التفاعلية ⬛'; }
        else if (key === 'KeyT') { targetTool = 'timer'; toolName = 'المؤقت الذكي ⏱️'; }
        else if (key === 'KeyR' && !isStudentMode) { targetTool = 'wheel'; toolName = 'عجلة الحظ 🎡'; }

        if (targetTool) {
          e.preventDefault();
          const selected = targetTool;
          const isOpening = activeTool !== selected;
          setActiveTool(isOpening ? selected : 'none');
          if (isOpening) {
            audioService.playChime([700, 900]);
            showToast(`تفعيل أداة ${toolName} (Alt+${key.replace('Key', '')}) ⚡`, 'success');
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDownShortcuts);
    return () => window.removeEventListener('keydown', handleKeyDownShortcuts);
  }, [activeTool, isOpen, isPinned, showToast]);

  // Capture crisp raster viewport snapshot whenever the Optical Magnifier activates or the view updates
  useEffect(() => {
    if (activeTool !== 'lens') {
      setLensSnapshot(null);
      return;
    }

    // Immediate capture on open
    refreshLensSnapshot();

    let liveRefreshTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefresh = (delayMs = 150) => {
      if (liveRefreshTimer) clearTimeout(liveRefreshTimer);
      liveRefreshTimer = setTimeout(() => {
        refreshLensSnapshot();
      }, delayMs);
    };

    const handleUnderlyingClick = (e: MouseEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest?.('[data-magnifier-ignore="true"]')) return;
      scheduleRefresh(140);
    };

    const handleLiveScrollOrZoom = () => {
      scheduleRefresh(140);
    };

    const handlePointerSettle = () => {
      // Refresh raster bitmap smoothly after pointer drag/movement settles so dynamic/hovered UI is never stale
      scheduleRefresh(240);
    };

    window.addEventListener('resize', handleLiveScrollOrZoom);
    window.addEventListener('scroll', handleLiveScrollOrZoom, true);
    window.addEventListener('wheel', handleLiveScrollOrZoom, { passive: true });
    window.addEventListener('dblclick', handleLiveScrollOrZoom, true);
    window.addEventListener('mousemove', handlePointerSettle, { passive: true });
    window.addEventListener('click', handleUnderlyingClick, true);
    return () => {
      if (liveRefreshTimer) clearTimeout(liveRefreshTimer);
      window.removeEventListener('resize', handleLiveScrollOrZoom);
      window.removeEventListener('scroll', handleLiveScrollOrZoom, true);
      window.removeEventListener('wheel', handleLiveScrollOrZoom);
      window.removeEventListener('dblclick', handleLiveScrollOrZoom, true);
      window.removeEventListener('mousemove', handlePointerSettle);
      window.removeEventListener('click', handleUnderlyingClick, true);
    };
  }, [activeTool, refreshLensSnapshot]);

  // Canvas Drawing Handlers (Single-pass smooth stroke + Auto-shape + True Multiply Highlighter!)
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const clientX = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientY : (e as React.MouseEvent).clientY;

    ctxRef.current = ctx;
    activeStrokePointsRef.current = [{ x: clientX, y: clientY }];
    try {
      strokeSnapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
    } catch {
      strokeSnapshotRef.current = null;
    }
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !ctxRef.current) return;
    const ctx = ctxRef.current;
    const clientX = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientY : (e as React.MouseEvent).clientY;

    activeStrokePointsRef.current.push({ x: clientX, y: clientY });
    if (strokeSnapshotRef.current) {
      ctx.putImageData(strokeSnapshotRef.current, 0, 0);
    }

    const isHL = activeTool === 'highlighter';
    const hlWidth = Math.max(20, drawSize * 5);
    if (isHL && straightHighlighter) {
      const line = snapToStraightLine(activeStrokePointsRef.current);
      if (line) {
        drawRecognizedShape(ctx, line, selectedHighlighterRgba, hlWidth, {
          isHighlighter: true,
          compositeOverride: 'source-over'
        });
        return;
      }
    }
    renderSmoothStroke(
      ctx,
      activeStrokePointsRef.current,
      isHL ? selectedHighlighterRgba : drawColor,
      isHL ? hlWidth : drawSize,
      isHL
    );
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const ctx = ctxRef.current;
    const pts = activeStrokePointsRef.current;

    if (ctx && activeTool === 'highlighter' && straightHighlighter && pts.length >= 2 && strokeSnapshotRef.current) {
      const line = snapToStraightLine(pts);
      if (line) {
        ctx.putImageData(strokeSnapshotRef.current, 0, 0);
        drawRecognizedShape(ctx, line, selectedHighlighterRgba, Math.max(20, drawSize * 5), {
          isHighlighter: true,
          compositeOverride: 'source-over'
        });
      }
    } else if (ctx && autoShapeEnabled && activeTool === 'pen' && pts.length >= 6 && strokeSnapshotRef.current) {
      const shape = detectAndSnapShape(pts);
      if (shape) {
        ctx.putImageData(strokeSnapshotRef.current, 0, 0);
        drawRecognizedShape(ctx, shape, drawColor, drawSize);
      }
    }

    activeStrokePointsRef.current = [];
    strokeSnapshotRef.current = null;
  };

  const clearCanvasOverlay = () => {
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        showToast('تم مسح الرسومات والتمييز عن الشاشة 🧹', 'info');
      }
    }
  };

  // Random Student Picker Trigger
  const handlePickRandomStudent = () => {
    setPickingStudent(true);
    setSelectedStudentResult(null);

    let counter = 0;
    const interval = setInterval(() => {
      const randIdx = Math.floor(Math.random() * liveStudents.length);
      setSelectedStudentResult(liveStudents[randIdx]);
      counter++;
      if (counter > 15) {
        clearInterval(interval);
        setPickingStudent(false);
        audioService.playChime([523, 659, 783]);
        showToast(`وقع الاختيار العشوائي على الطالب: ${liveStudents[randIdx]} 👥`, 'success');
      }
    }, 100);
  };

  // Quick Attendance Change inside Points & ClassPoint Modal
  const handleQuickAttendanceChange = async (traineeId: string, newStatus: 'present' | 'absent' | 'late' | 'excused') => {
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const currentTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
      
      // Update UI optimistically
      setRawTrainees(prev => prev.map(t => {
        if (t.id === traineeId) {
          return { ...t, attendanceStatus: newStatus };
        }
        return t;
      }));

      // If marked present or late, ensure selected for points
      if (newStatus === 'present' || newStatus === 'late') {
        setSelectedPointStudentIds(prev => Array.from(new Set([...prev, traineeId])));
      } else {
        setSelectedPointStudentIds(prev => prev.filter(id => id !== traineeId));
      }

      await api.markAttendance({
        traineeId,
        date: todayStr,
        status: newStatus,
        checkInTime: currentTime,
        method: 'manual',
        notes: `تحديث فوري من لوحة المعلم الذكية`
      });

      const statusLabels: Record<string, string> = {
        present: 'حاضر 🟢',
        absent: 'غائب 🔴',
        late: 'متأخر 🟡',
        excused: 'معذور 🔵'
      };
      showToast(`تم تسجيل الطالب ${statusLabels[newStatus] || newStatus}`, 'success');
    } catch (e) {
      showToast('تعذر حفظ حالة الحضور في السيرفر', 'error');
    }
  };

  // Instant 1-click Single Student Star Award (zero multi-select friction + strict idempotency!)
  const awardInFlightRef = useRef<boolean>(false);
  const handleAwardSingleStudent = async (trainee: any) => {
    if (!trainee || awardInFlightRef.current) return;
    const tid = String(trainee.id || trainee.code || '');
    if (!tid) return;
    awardInFlightRef.current = true;
    setAwardingStudentId(tid);
    const opId = `pts-single-${tid}-${pointsAmount}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    try {
      const ok = await addPointsOptimistic(
        [tid],
        pointsAmount,
        pointsReason || 'مشاركة متميزة وتفاعل بالمعمل',
        { operationId: opId, idempotencyKey: opId }
      );

      setRawTrainees((prev) =>
        prev.map((t) => {
          if (String(t.id || t.code) !== tid) return t;
          const nextTotal = Math.max(0, Number(t.totalPoints ?? t.points ?? 0) + pointsAmount);
          return { ...t, totalPoints: nextTotal, points: nextTotal };
        })
      );

      if (pointsAmount > 0) {
        audioService.playCoinSound();
      } else {
        audioService.playBuzzerSound();
      }

      if (ok) {
        const signText = pointsAmount >= 0 ? `+${pointsAmount}` : `${pointsAmount}`;
        showToast(`تم منح ${signText} ⭐ للطالب ${trainee.fullName || trainee.code} فوراً!`, 'success');
      }
    } catch {
      showToast('تم حفظ النقاط محلياً وسيتم مزامنتها تلقائياً', 'info');
    } finally {
      setAwardingStudentId(null);
      setTimeout(() => {
        awardInFlightRef.current = false;
      }, 320);
    }
  };

  // Quick Points Award (ClassPoint style — idempotent & non-destructive)
  const [isBatchAwarding, setIsBatchAwarding] = useState<boolean>(false);
  const handleAwardPoints = async (toAllPresent: boolean = false) => {
    if (isBatchAwarding || awardInFlightRef.current) return;
    try {
      const targetTrainees = toAllPresent
        ? rawTrainees.filter(t => t.attendanceStatus === 'present' || t.attendanceStatus === 'late' || t.isDeviceOnline)
        : rawTrainees.filter(t => selectedPointStudentIds.includes(t.id));

      if (targetTrainees.length === 0) {
        showToast(
          toAllPresent ? 'لا يوجد طلاب حاضرون أو متصلون حالياً' : 'الرجاء اختيار طالب واحد على الأقل لمنح النقاط',
          'warning'
        );
        return;
      }

      awardInFlightRef.current = true;
      setIsBatchAwarding(true);
      const awardedIds = targetTrainees.map(t => t.id || t.code);
      const opId = `pts-batch-${awardedIds.length}-${pointsAmount}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await addPointsOptimistic(
        awardedIds,
        pointsAmount,
        pointsReason || 'مشاركة متميزة وتفاعل بالمعمل',
        { operationId: opId, idempotencyKey: opId }
      );

      const awardedSet = new Set(awardedIds.map(String));
      setRawTrainees((prev) =>
        prev.map((t) => {
          if (!awardedSet.has(String(t.id || t.code))) return t;
          const nextTotal = Math.max(0, Number(t.totalPoints ?? t.points ?? 0) + pointsAmount);
          return { ...t, totalPoints: nextTotal, points: nextTotal };
        })
      );

      if (pointsAmount > 0) {
        audioService.playCoinSound();
        audioService.playCelebrationCheer();
        setCelebrationOverlay({
          active: true,
          title: `🎉 إسناد +${pointsAmount} ⭐ بنجاح!`,
          pointsBadge: `+${pointsAmount} نقطة تميز`,
          subtitle:
            targetTrainees.length === 1
              ? `${targetTrainees[0].fullName} (${pointsReason || 'تفاعل متميز'})`
              : `${targetTrainees.length} طالب بالمجموعة (${pointsReason || 'تفاعل متميز'})`
        });
      } else {
        audioService.playBuzzerSound();
      }

      const signText = pointsAmount >= 0 ? `+${pointsAmount}` : `${pointsAmount}`;
      showToast(
        targetTrainees.length === 1
          ? `تم إسناد ${signText} ⭐ للطالب ${targetTrainees[0].fullName} بنجاح!`
          : `تم إسناد ${signText} نقطة تميز بنجاح لـ ${targetTrainees.length} طالب بالمجموعة ⭐🎉`,
        'success'
      );
      setActiveTool('none');
    } catch (e) {
      showToast('تم حفظ النقاط محلياً وسيتم مزامنتها تلقائياً', 'info');
    } finally {
      setIsBatchAwarding(false);
      setTimeout(() => {
        awardInFlightRef.current = false;
      }, 320);
    }
  };

  // Dragging Handlers for Floating Button (Mouse & Touch Mobile Friendly)
  const hasDraggedRef = useRef<boolean>(false);

  const startDrag = (clientX: number, clientY: number) => {
    setIsDragging(true);
    hasDraggedRef.current = false;
    dragRef.current = {
      startX: clientX,
      startY: clientY,
      posX: position.x,
      posY: position.y
    };
  };

  const handleMouseDownDrag = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    startDrag(e.clientX, e.clientY);
  };

  const handleTouchStartDrag = (e: React.TouchEvent) => {
    if (e.touches && e.touches.length > 0) {
      startDrag(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  useEffect(() => {
    const updatePosition = (clientX: number, clientY: number) => {
      const dx = clientX - dragRef.current.startX;
      const dy = clientY - dragRef.current.startY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        hasDraggedRef.current = true;
      }
      setPosition({
        x: Math.max(0, Math.min(window.innerWidth - 60, dragRef.current.posX + dx)),
        y: Math.max(0, Math.min(window.innerHeight - 80, dragRef.current.posY + dy))
      });
    };

    const handleMouseMoveDrag = (e: MouseEvent) => {
      if (!isDragging) return;
      updatePosition(e.clientX, e.clientY);
    };

    const handleTouchMoveDrag = (e: TouchEvent) => {
      if (!isDragging) return;
      if (e.touches && e.touches.length > 0) {
        if (e.cancelable) e.preventDefault();
        updatePosition(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const handleEndDrag = () => {
      if (!isDragging) return;
      setIsDragging(false);
      const snapped = snapToNearestEdge(positionRef.current.x, positionRef.current.y);
      setPosition(snapped);
      try {
        localStorage.setItem(posStorageKey, JSON.stringify(snapped));
      } catch (e) {}
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMoveDrag);
      window.addEventListener('mouseup', handleEndDrag);
      window.addEventListener('touchmove', handleTouchMoveDrag, { passive: false });
      window.addEventListener('touchend', handleEndDrag);
      window.addEventListener('touchcancel', handleEndDrag);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMoveDrag);
      window.removeEventListener('mouseup', handleEndDrag);
      window.removeEventListener('touchmove', handleTouchMoveDrag);
      window.removeEventListener('touchend', handleEndDrag);
      window.removeEventListener('touchcancel', handleEndDrag);
    };
  }, [isDragging, posStorageKey, snapToNearestEdge]);

  // Window Resize Clamping + Magnetic Edge Snap for Orb Position Boundaries
  useEffect(() => {
    const handleWindowResize = () => {
      setPosition(prev => snapToNearestEdge(prev.x, prev.y));
    };
    window.addEventListener('resize', handleWindowResize);
    return () => window.removeEventListener('resize', handleWindowResize);
  }, [snapToNearestEdge]);

  const formatTimer = (totalSecs: number) => {
    const m = Math.floor(totalSecs / 60);
    const s = totalSecs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Unified Central Tool Activation & History Tracking
  const handleSelectTool = (toolId: string) => {
    if (toolId === 'raise_hand') {
      const nextRaised = !studentHandRaised;
      setStudentHandRaised(nextRaised);
      let handledByKiosk = false;
      try {
        window.dispatchEvent(
          new CustomEvent('nagah:student-toggle-hand', {
            detail: {
              raised: nextRaised,
              markHandled: () => {
                handledByKiosk = true;
              }
            }
          })
        );
      } catch {}
      if (!handledByKiosk) {
        try {
          const rawStudent =
            sessionStorage.getItem('nagah_kiosk_student') ||
            localStorage.getItem('nagah_kiosk_student') ||
            localStorage.getItem('nagah_student_portal_session');
          const parsed = rawStudent ? JSON.parse(rawStudent) : null;
          const studentCode = String(parsed?.code || parsed?.studentCode || parsed?.id || '').trim();
          const studentName = String(parsed?.fullName || parsed?.name || '').trim();
          if (studentCode) {
            fetch('/api/lab/raise-hand', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ studentCode, studentName, raised: nextRaised })
            }).catch(() => {});
          }
        } catch {}
      }
      audioService.playChime(nextRaised ? [640, 880] : [500, 380]);
      showToast(nextRaised ? 'تم رفع يدك للمدرب ✋' : 'تم إنزال اليد', 'success');
      if (!isPinned) setIsIsOpen(false);
      return;
    }

    if (toolId === 'fullscreen') {
      try {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
          showToast('تم تفعيل وضع ملء الشاشة ⛶', 'info');
        } else {
          document.exitFullscreen?.().catch(() => {});
          showToast('تم الخروج من وضع ملء الشاشة', 'info');
        }
      } catch {}
      if (!isPinned) setIsIsOpen(false);
      return;
    }

    if (!isStudentMode && toolId === 'points') {
      setActiveTool(prev => prev === 'points' ? 'none' : 'points');
      audioService.playChime([700, 900]);
      if (!isPinned) setIsIsOpen(false);
      return;
    }
    if (!isStudentMode && toolId === 'smart_speaker') {
      setIsSmartSpeakerOpen(true);
      audioService.playChime([520, 680, 850]);
      if (!isPinned) setIsIsOpen(false);
      return;
    }
    if (!isStudentMode && toolId === 'lab_hub') {
      setIsLabCommandHubOpen(true);
      audioService.playChime([620, 880]);
      if (!isPinned) setIsIsOpen(false);
      return;
    }
    if (!isStudentMode && toolId === 'class_switcher') {
      const desktopBridge = typeof window !== 'undefined' ? (window as any).nagahDesktop : null;
      if (desktopBridge && (desktopBridge.minimizeToFloatingToolbar || desktopBridge.showFloatingToolbar)) {
        const nextPinned = !isPinned;
        setIsPinned(nextPinned);
        if (nextPinned) {
          desktopBridge.setBubblePinned?.(true);
          desktopBridge.showFloatingToolbar?.();
          showToast('تم تشغيل وفصل الزر العائم فوق كل البرامج (اضغط مرة أخرى لإخفائه)', 'success');
        } else {
          desktopBridge.setBubblePinned?.(false);
          desktopBridge.hideFloatingToolbar?.();
          showToast('تم إخفاء الزر العائم الخارجي', 'info');
        }
        audioService.playChime([700, 900]);
        setIsIsOpen(false);
        return;
      }
      syncBranchStudents(activeBranchId, true, true);
      setActiveTool(prev => prev === 'class_switcher' ? 'none' : 'class_switcher');
      audioService.playChime([700, 900]);
      if (!isPinned) setIsIsOpen(false);
      return;
    }

    const nextTool = activeTool === toolId ? 'none' : toolId;
    setActiveTool(nextTool);

    // Intelligent Desktop & ZoomIt Integration (Unified Experience)
    if (nextTool !== 'none') {
      const desktopBridge = typeof window !== 'undefined' ? (window as any).nagahDesktop : null;
      if (toolId === 'pen' || toolId === 'highlighter') {
        if (!desktopBridge) {
          try {
            window.location.href = 'nagah-zoomit://draw';
          } catch (e) {}
        }
        showToast('تم تفعيل القلم المتكامل 🖊️', 'success');
      } else if (toolId === 'lens') {
        showToast('تم تفعيل العدسة المكبرة — لف بكرة الماوس لتكبير ما تحت العدسة 🔍', 'success');
      } else if (toolId === 'focus') {
        showToast('تم تفعيل بقعة التركيز والشاشة المعتمة 🎯', 'success');
      } else if (toolId === 'laser') {
        if (!desktopBridge) {
          try {
            window.location.href = 'nagah-zoomit://live';
          } catch (e) {}
        }
        showToast('تم تفعيل مؤشر الليزر التفاعلي 🔴', 'success');
      }
    }

    if (nextTool !== 'none') {
      audioService.playChime([700, 900]);
      setRecentTools(prev => {
        const updated = [toolId, ...prev.filter(t => t !== toolId)].slice(0, 3);
        try {
          localStorage.setItem('nagah_recent_tools', JSON.stringify(updated));
        } catch (e) {}
        return updated;
      });
    } else {
      audioService.playChime([400, 300]);
    }

    if (!isPinned) {
      setIsIsOpen(false);
    }
  };

  // Adaptive Edge-Aware Concentric Radial Position Calculator (Zero-Overlap near corners & edges)
  const getAdaptiveToolPosition = (idx: number, total: number, orbX: number, orbY: number) => {
    const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const winH = typeof window !== 'undefined' ? window.innerHeight : 720;
    const isMobile = winW < 640;
    const centerX = orbX + 24;
    const centerY = orbY + 24;

    const isNearLeft = centerX < 135;
    const isNearRight = centerX > winW - 135;
    const isNearTop = centerY < 140;
    const isNearBottom = centerY > winH - 140;

    let startAngle = -90;
    let sweepAngle = 360;

    if (isNearLeft && isNearTop) {
      startAngle = 4; sweepAngle = 84;
    } else if (isNearRight && isNearTop) {
      startAngle = 92; sweepAngle = 84;
    } else if (isNearLeft && isNearBottom) {
      startAngle = -86; sweepAngle = 84;
    } else if (isNearRight && isNearBottom) {
      startAngle = -176; sweepAngle = 84;
    } else if (isNearLeft) {
      startAngle = -78; sweepAngle = 156;
    } else if (isNearRight) {
      startAngle = 102; sweepAngle = 156;
    } else if (isNearTop) {
      startAngle = 12; sweepAngle = 156;
    } else if (isNearBottom) {
      startAngle = -168; sweepAngle = 156;
    }

    const r1 = isMobile ? 64 : 74;
    const r2 = isMobile ? 114 : 126;
    const r3 = isMobile ? 162 : 176;
    const minChord = isMobile ? 42 : 48;

    const maxRing1 = sweepAngle === 360
      ? Math.max(6, Math.floor((2 * Math.PI * r1) / minChord))
      : Math.max(3, Math.floor(((sweepAngle * Math.PI) / 180 * r1) / minChord) + 1);
    const maxRing2 = sweepAngle === 360
      ? Math.max(10, Math.floor((2 * Math.PI * r2) / minChord))
      : Math.max(5, Math.floor(((sweepAngle * Math.PI) / 180 * r2) / minChord) + 1);

    let ringRadius = r1;
    let ringIdx = idx;
    let ringCount = Math.min(total, maxRing1);

    if (total <= maxRing1 && sweepAngle === 360) {
      ringRadius = total > 8 ? (isMobile ? 84 : 96) : r1;
      ringCount = total;
    } else if (idx >= maxRing1 && idx < maxRing1 + maxRing2) {
      ringRadius = r2;
      ringIdx = idx - maxRing1;
      ringCount = Math.min(total - maxRing1, maxRing2);
    } else if (idx >= maxRing1 + maxRing2) {
      ringRadius = r3;
      ringIdx = idx - maxRing1 - maxRing2;
      ringCount = Math.max(1, total - maxRing1 - maxRing2);
    }

    const halfStagger = ringRadius === r2 && sweepAngle === 360 ? (180 / Math.max(1, ringCount)) : 0;
    const step = sweepAngle === 360 ? (360 / Math.max(1, ringCount)) : (sweepAngle / Math.max(1, ringCount - 1));
    const currentAngleDeg = startAngle + halfStagger + ringIdx * step;
    const angleRad = (currentAngleDeg * Math.PI) / 180;

    const rawX = Math.round(Math.cos(angleRad) * ringRadius);
    const rawY = Math.round(Math.sin(angleRad) * ringRadius);

    const minX = 32 - centerX;
    const maxX = winW - 32 - centerX;
    const minY = 52 - centerY;
    const maxY = winH - 32 - centerY;

    return {
      x: Math.max(minX, Math.min(maxX, rawX)),
      y: Math.max(minY, Math.min(maxY, rawY))
    };
  };

  // Live real present/connected count for trainer badge underneath orb
  const realPresentCount = useMemo(
    () => rawTrainees.filter((t) => t.isDeviceOnline || t.attendanceStatus === 'present' || t.attendanceStatus === 'late').length,
    [rawTrainees]
  );

  // Full radial menu including Classroom Switcher ("فصل") cleanly spaced
  const TOOLS_REGISTRY = useMemo(() => {
    if (isStudentMode) {
      return [
        { id: 'pen', label: 'قلم 🖊️', category: 'رسم', shortcut: 'Alt+P', icon: PenTool, textColor: 'text-rose-500 dark:text-red-400' },
        { id: 'highlighter', label: 'هايلايتر 🖍️', category: 'تحديد', shortcut: 'Alt+H', icon: Highlighter, textColor: 'text-amber-500 dark:text-amber-400' },
        { id: 'laser', label: 'مؤشر 🔴', category: 'متابعة', shortcut: 'Alt+L', icon: Radio, textColor: 'text-red-500 dark:text-red-400' },
        { id: 'lens', label: 'عدسة 🔎', category: 'تكبير', shortcut: 'Alt+M', icon: Search, textColor: 'text-blue-600 dark:text-blue-400' },
        { id: 'focus', label: 'تركيز 🎯', category: 'تركيز', shortcut: 'Alt+F', icon: Target, textColor: 'text-purple-600 dark:text-purple-400' },
        { id: 'whiteboard', label: 'سبورة ⬜', category: 'حل', shortcut: 'Alt+W', icon: Square, textColor: 'text-indigo-600 dark:text-indigo-400' },
        { id: 'timer', label: 'مؤقت ⏱️', category: 'تنظيم', shortcut: 'Alt+T', icon: Clock, textColor: 'text-emerald-600 dark:text-emerald-400' },
        { id: 'raise_hand', label: studentHandRaised ? 'إنزال اليد' : 'رفع اليد ✋', category: 'تفاعل', shortcut: '', icon: Hand, textColor: studentHandRaised ? 'text-amber-500' : 'text-amber-600 dark:text-amber-400' },
        { id: 'fullscreen', label: 'ملء الشاشة ⛶', category: 'عرض', shortcut: '', icon: Maximize2, textColor: 'text-emerald-600 dark:text-emerald-400' }
      ];
    }
    return [
      { id: 'points', label: 'منح النجوم ⭐️', category: 'تفاعل', shortcut: 'Alt+A', icon: Star, textColor: 'text-amber-500 dark:text-amber-400' },
      {
        id: 'class_switcher',
        label: typeof window !== 'undefined' && (window as any).nagahDesktop
          ? (isPinned ? 'إخفاء الزر العائم 🫧' : 'تشغيل/فصل الزر العائم 🫧')
          : 'فصل 👥',
        category: 'الزر العائم',
        shortcut: 'Alt+G',
        icon: Layers,
        textColor: 'text-cyan-600 dark:text-cyan-400'
      },
      { id: 'quick_question', label: 'سؤال سريع ⚡', category: 'تفاعل', shortcut: '', icon: Zap, textColor: 'text-sky-600 dark:text-sky-400' },
      { id: 'wheel', label: 'عجلة الحظ 🎡', category: 'تفاعل', shortcut: 'Alt+R', icon: RotateCw, textColor: 'text-amber-600 dark:text-yellow-400' },
      { id: 'pen', label: 'قلم 🖊️', category: 'رسم', shortcut: 'Alt+P', icon: PenTool, textColor: 'text-rose-500 dark:text-red-400' },
      { id: 'highlighter', label: 'هايلايتر 🖍️', category: 'رسم', shortcut: 'Alt+H', icon: Highlighter, textColor: 'text-amber-500 dark:text-amber-400' },
      { id: 'laser', label: 'ليزر ذكي 🔴', category: 'تركيز', shortcut: 'Alt+L', icon: Radio, textColor: 'text-red-600 dark:text-red-400' },
      { id: 'whiteboard', label: 'سبورة بيضاء ⬜', category: 'سبورة', shortcut: 'Alt+W', icon: Square, textColor: 'text-indigo-600 dark:text-indigo-400' },
      { id: 'lens', label: 'عدسة مكبرة 🔍', category: 'تركيز', shortcut: 'Alt+M', icon: Search, textColor: 'text-blue-600 dark:text-blue-400' },
      { id: 'focus', label: 'تركيز 🎯', category: 'تركيز', shortcut: 'Alt+F', icon: Target, textColor: 'text-purple-600 dark:text-purple-400' },
      { id: 'timer', label: 'مؤقت ⏱️', category: 'تفاعل', shortcut: 'Alt+T', icon: Clock, textColor: 'text-emerald-600 dark:text-emerald-400' },
      { id: 'lab_hub', label: 'المعمل 🖥️', category: 'تحكم', shortcut: 'Alt+C', icon: Monitor, textColor: 'text-emerald-600 dark:text-emerald-300' },
      { id: 'smart_speaker', label: 'صوت 📢', category: 'أدوات', shortcut: 'Alt+S', icon: Volume2, textColor: 'text-teal-600 dark:text-emerald-400' }
    ];
  }, [isStudentMode, studentHandRaised]);

  const overlayContent = (
    <>
      {/* ---------------------------------------------------- */}
      {/* OVERLAY 1: Canvas Drawing Pen / Highlighter Overlay */}
      {/* ---------------------------------------------------- */}
      {(activeTool === 'pen' || activeTool === 'highlighter') && (
        <>
          <canvas
            ref={canvasRef}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
            className="fixed inset-0 z-[100010] cursor-crosshair touch-none"
            style={{
              pointerEvents: 'auto',
              mixBlendMode: activeTool === 'highlighter' ? 'multiply' : 'normal'
            }}
          />

          {/* Compact Bottom Annotation Dock (Pen, Translucent Highlighter Colors, Auto-Shape, White Smartboard) */}
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100016] dir-rtl bg-slate-900/95 backdrop-blur-md text-white px-3 py-2 rounded-2xl border border-slate-700 shadow-2xl flex items-center gap-2 max-w-[96vw] flex-wrap justify-center">
            <button
              type="button"
              onClick={() => setActiveTool('pen')}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer ${activeTool === 'pen' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
            >
              <PenTool className="w-3.5 h-3.5" />
              قلم
            </button>
            <button
              type="button"
              onClick={() => setActiveTool('highlighter')}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer ${activeTool === 'highlighter' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
            >
              <Highlighter className="w-3.5 h-3.5" />
              هايلايتر
            </button>

            <div className="flex items-center gap-1 px-1 border-r border-l border-slate-700">
              {activeTool === 'highlighter'
                ? HIGHLIGHTER_COLORS.map(h => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setHighlighterColorId(h.id)}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform hover:scale-110 ${
                        highlighterColorId === h.id ? 'border-white scale-110 ring-2 ring-amber-300' : 'border-slate-600'
                      }`}
                      style={{ backgroundColor: h.hex }}
                      title={`هايلايتر ${h.label} شفاف`}
                    />
                  ))
                : ['#ef4444', '#2563eb', '#059669', '#0f172a', '#d97706', '#7c3aed'].map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setDrawColor(c)}
                      className={`w-5 h-5 rounded-full border-2 cursor-pointer transition-transform hover:scale-110 ${
                        drawColor === c ? 'border-white scale-110 ring-2 ring-blue-400' : 'border-slate-600'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
            </div>

            {activeTool === 'pen' ? (
              <button
                type="button"
                onClick={() => setAutoShapeEnabled(prev => !prev)}
                className={`px-2 py-1.5 rounded-xl text-[10px] font-bold cursor-pointer ${autoShapeEnabled ? 'bg-violet-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                title="تحويل الخط والدائرة والمثلث والمربع تلقائياً"
              >
                {autoShapeEnabled ? '✨ أشكال ذكية' : 'رسم حر'}
              </button>
            ) : (
              <div className="flex items-center gap-1 border-r border-slate-700 pr-2">
                <span className="text-[10px] text-slate-400 font-bold">الشفافية</span>
                {HIGHLIGHTER_OPACITY_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setHighlighterOpacity(p.value)}
                    className={`px-1.5 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                      Math.abs(highlighterOpacity - p.value) < 0.02
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setStraightHighlighter((prev) => !prev)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                    straightHighlighter ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
                  }`}
                  title="تسوية خط التمييز تلقائياً كالمسطرة"
                >
                  {straightHighlighter ? '📏 مستقيم' : 'حر'}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setActiveTool('whiteboard')}
              className="px-2.5 py-1.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-[11px] font-black flex items-center gap-1 cursor-pointer shadow"
              title="فتح السبورة البيضاء الذكية"
            >
              ⬜ سبورة بيضاء
            </button>

            <button
              type="button"
              onClick={clearCanvasOverlay}
              className="p-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white cursor-pointer"
              title="مسح الشرح"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTool('none')}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              title="إغلاق الأداة"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </>
      )}

      {/* ---------------------------------------------------- */}
      {/* OVERLAY 2: Smart Glowing Laser Ink & Particle Pointer */}
      {/* ---------------------------------------------------- */}
      {activeTool === 'laser' && (
        <>
          {smartLaserInkEnabled && (
            <canvas
              ref={smartLaserCanvasRef}
              onPointerDown={(e) => {
                if (e.button !== 0 && e.pointerType === 'mouse') return;
                e.currentTarget.setPointerCapture(e.pointerId);
                smartLaserDrawingRef.current = true;
                smartLaserCtrlRef.current?.startStroke({ x: e.clientX, y: e.clientY }, smartLaserColor);
              }}
              onPointerMove={(e) => {
                setLaserPos({ x: e.clientX, y: e.clientY });
                setLaserTrail((prev) => [{ id: Date.now() + Math.random(), x: e.clientX, y: e.clientY }, ...prev.slice(0, 5)]);
                if (smartLaserDrawingRef.current) {
                  smartLaserCtrlRef.current?.moveStroke({ x: e.clientX, y: e.clientY });
                }
              }}
              onPointerUp={() => {
                if (!smartLaserDrawingRef.current) return;
                smartLaserDrawingRef.current = false;
                smartLaserCtrlRef.current?.endStroke();
              }}
              onPointerCancel={() => {
                if (!smartLaserDrawingRef.current) return;
                smartLaserDrawingRef.current = false;
                smartLaserCtrlRef.current?.endStroke();
              }}
              className="fixed inset-0 z-[100010] cursor-crosshair touch-none pointer-events-auto"
            />
          )}
          {laserTrail.map((point, index) => {
            const opacity = (laserTrail.length - index) / laserTrail.length;
            const size = Math.max(4, 20 * opacity);
            return (
              <div
                key={point.id}
                className="fixed z-[100012] pointer-events-none transform -translate-x-1/2 -translate-y-1/2 rounded-full transition-opacity duration-300"
                style={{
                  left: point.x,
                  top: point.y,
                  width: `${size}px`,
                  height: `${size}px`,
                  opacity: opacity * 0.5,
                  backgroundColor: smartLaserColor,
                  boxShadow: `0 0 10px ${smartLaserColor}`
                }}
              />
            );
          })}
          <div
            className="fixed z-[100013] pointer-events-none transition-none transform -translate-x-1/2 -translate-y-1/2"
            style={{ left: laserPos.x, top: laserPos.y }}
          >
            <div
              className="w-8 h-8 rounded-full animate-ping absolute -inset-1 opacity-35"
              style={{ backgroundColor: smartLaserColor }}
            />
            <div
              className="w-6 h-6 rounded-full border-2 border-white flex items-center justify-center"
              style={{
                backgroundColor: smartLaserColor,
                boxShadow: `0 0 20px ${smartLaserColor}`
              }}
            >
              <div className="w-2 h-2 rounded-full bg-white" />
            </div>
          </div>
        </>
      )}

      {/* ---------------------------------------------------- */}
      {/* OVERLAY 3: True Optical Magnifying Glass (XSS-Free Raster Zoom) */}
      {/* ---------------------------------------------------- */}
      {activeTool === 'lens' && (() => {
        const half = lensRadius / 2;
        const snapW = lensSnapshot?.width || (typeof window !== 'undefined' ? window.innerWidth : 1280);
        const snapH = lensSnapshot?.height || (typeof window !== 'undefined' ? window.innerHeight : 720);
        const bgW = Math.round(snapW * lensZoom);
        const bgH = Math.round(snapH * lensZoom);
        const bgX = Math.round(half - lensPos.x * lensZoom);
        const bgY = Math.round(half - lensPos.y * lensZoom);

        return (
          <div
            data-magnifier-ignore="true"
            className="fixed z-[100013] pointer-events-none rounded-full border-4 border-amber-400 overflow-hidden"
            style={{
              left: `${Math.round(lensPos.x - half)}px`,
              top: `${Math.round(lensPos.y - half)}px`,
              width: `${lensRadius}px`,
              height: `${lensRadius}px`,
              backgroundColor: lensSnapshot ? '#0f172a' : 'rgba(15, 23, 42, 0.25)',
              backgroundImage: lensSnapshot ? `url("${lensSnapshot.dataUrl}")` : undefined,
              backgroundRepeat: 'no-repeat',
              backgroundSize: lensSnapshot ? `${bgW}px ${bgH}px` : undefined,
              backgroundPosition: lensSnapshot ? `${bgX}px ${bgY}px` : undefined,
              boxShadow:
                '0 0 0 2px rgba(15, 23, 42, 0.85), 0 18px 50px rgba(2, 6, 23, 0.65), inset 0 0 22px rgba(255, 255, 255, 0.22)',
              willChange: 'left, top, background-position, background-size'
            }}
          >
            {/* Subtle Center Hairline Target Dot (unobtrusive so magnified text stays crystal clear) */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
              <div className="w-2.5 h-2.5 rounded-full border border-amber-400/75 bg-amber-400/20 shadow-[0_0_6px_rgba(245,158,11,0.7)]" />
            </div>

            {/* Optical Zoom Level Indicator */}
            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-slate-950/90 border border-amber-400/60 text-amber-300 text-[11px] font-black font-mono z-30 shadow-md whitespace-nowrap" dir="ltr">
              {isCapturingLens && !lensSnapshot ? 'جاري التقاط الشاشة...' : `🔍 ${lensZoom.toFixed(1)}×`}
            </div>

            {/* Realistic Curved Optical Glass Reflection Glare */}
            <div className="absolute inset-0 rounded-full pointer-events-none bg-gradient-to-tr from-transparent via-transparent to-white/15 ring-1 ring-inset ring-white/30 z-30" />
          </div>
        );
      })()}

      {/* ---------------------------------------------------- */}
      {/* OVERLAY 4: Focus Mode (Spotlight Dimming) */}
      {/* ---------------------------------------------------- */}
      {activeTool === 'focus' && (
        <div
          className="fixed inset-0 z-[100008] pointer-events-auto bg-black/80 transition-all duration-75"
          style={{
            clipPath:
              focusShape === 'circle'
                ? `circle(${focusRadius}px at ${focusCenter.x}px ${focusCenter.y}px)`
                : `polygon(0% 0%, 0% 100%, ${focusCenter.x - focusRadius}px 100%, ${focusCenter.x - focusRadius}px ${focusCenter.y - focusRadius / 2}px, ${focusCenter.x + focusRadius}px ${focusCenter.y - focusRadius / 2}px, ${focusCenter.x + focusRadius}px ${focusCenter.y + focusRadius / 2}px, ${focusCenter.x - focusRadius}px ${focusCenter.y + focusRadius / 2}px, ${focusCenter.x - focusRadius}px 100%, 100% 100%, 100% 0%)`
          }}
        >
          {/* Controls Overlay Bar for Focus Mode */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-slate-900/90 text-white px-4 py-2 rounded-2xl border border-slate-700 flex items-center gap-4 text-xs z-[100018] pointer-events-auto shadow-2xl">
            <span className="font-bold text-amber-400">🎯 وضع التركيز (Focus Mode)</span>
            <button
              onClick={() => setFocusShape(s => (s === 'circle' ? 'rectangle' : 'circle'))}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded-lg"
            >
              الشكل: {focusShape === 'circle' ? 'دائري' : 'مستطيل'}
            </button>
            <div className="flex items-center gap-1">
              <span>الحجم:</span>
              <input
                type="range"
                min="100"
                max="400"
                value={focusRadius}
                onChange={e => setFocusRadius(Number(e.target.value))}
                className="w-24 accent-amber-500"
              />
            </div>
            <button
              onClick={() => setActiveTool('none')}
              className="p-1 bg-red-600 hover:bg-red-700 text-white rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* OVERLAY 5: Advanced Smart Interactive Whiteboard & Blackboard */}
      {/* ---------------------------------------------------- */}
      <SmartWhiteboardModal
        isOpen={activeTool === 'whiteboard'}
        onClose={() => setActiveTool('none')}
        studentMode={isStudentMode}
      />

      {/* ---------------------------------------------------- */}
      {/* FLOATING ACTION TOOLBAR BUTTON & RADIAL CIRCULAR MENU */}
      {/* ---------------------------------------------------- */}
      <div
        data-magnifier-ignore="true"
        className={`block fixed z-[100050] dir-rtl select-none touch-none max-w-full ${isDragging ? 'transition-none' : 'transition-all duration-200'}`}
        style={{
          left: `${Math.max(8, Math.min(position.x, window.innerWidth - 68))}px`,
          top: `${Math.max(64, Math.min(position.y, window.innerHeight - 84))}px`
        }}
      >
        <div className="relative flex flex-col items-center justify-center">
          {/* Compact translucent glowing golden stars badge floating in sync above the orb */}
          {isStudentMode && orbStudentBadge && (
            <div
              className="relative mb-0.5 p-[1.5px] rounded-full overflow-hidden shadow-[0_0_10px_rgba(251,191,36,0.5)] pointer-events-none nagah-float-gold motion-reduce:animate-none"
              title={`رصيد نجومك: ${orbStudentBadge.stars}`}
            >
              <div
                aria-hidden="true"
                className="absolute inset-[-100%] bg-[conic-gradient(from_0deg,rgba(251,191,36,0.15),rgba(254,240,138,0.95),rgba(245,158,11,0.25),rgba(254,240,138,0.9),rgba(251,191,36,0.15))] animate-[spin_4.5s_linear_infinite] motion-reduce:animate-none"
              />
              <div className="relative px-1.5 py-[1px] rounded-full bg-white/30 dark:bg-slate-900/35 backdrop-blur-md text-amber-600 dark:text-amber-300 flex items-center gap-0.5">
                <Star className="w-2 h-2 fill-amber-400 text-amber-500 drop-shadow-[0_0_4px_rgba(251,191,36,0.9)] shrink-0" />
                <span className="text-[9.5px] font-black tabular-nums leading-none drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)] dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                  {orbStudentBadge.stars}
                </span>
              </div>
            </div>
          )}

          <div className="relative flex items-center justify-center">
          {/* Main Floating Nagah Compact Transparent 3D Logo Orb */}
          <LogoUpdateProgressRing size={44} strokeWidth={2.5} sideLabelMode="hidden">
          <button
            onMouseDown={handleMouseDownDrag}
            onTouchStart={handleTouchStartDrag}
            onDoubleClick={(e) => {
              e.stopPropagation();
              const next = !isPinned;
              setIsPinned(next);
              if (next) setIsIsOpen(true);
              showToast(next ? 'تم تثبيت قائمة الأدوات مفتوحة 📌 (Double-Click)' : 'تم إلغاء التثبيت 🔓', 'info');
            }}
            onClick={(e) => {
              if (hasDraggedRef.current) {
                e.stopPropagation();
                e.preventDefault();
                hasDraggedRef.current = false;
                return;
              }
              if (activeTool !== 'none') {
                setActiveTool('none');
                showToast('تم إغلاق وإلغاء الأداة النشطة ❌', 'info');
              } else {
                setIsIsOpen(!isOpen);
                audioService.playChime([700, 900]);
              }
            }}
            className="relative bg-transparent border-0 p-0 rounded-full flex items-center justify-center transition-transform duration-200 hover:scale-115 active:scale-95 cursor-grab active:cursor-grabbing focus:outline-none"
            aria-label={
              activeTool !== 'none'
                ? 'إغلاق وإلغاء الأداة الحالية'
                : isPinned
                ? 'القائمة مثبتة'
                : 'أدوات المعلم العائمة'
            }
          >
            <NagahStarMedallion
              logoSrc="/logo-transparent.png"
              isOpen={isOpen}
              isActiveTool={activeTool !== 'none'}
              size={34}
            />
          </button>
          </LogoUpdateProgressRing>

          {/* Pinned State Badge Indicator */}
          {isPinned && (
            <span
              className="absolute -bottom-0.5 left-0 z-20 w-4 h-4 bg-amber-500 text-white rounded-full flex items-center justify-center shadow-md border border-white pointer-events-none"
              aria-hidden="true"
            >
              <Pin className="w-2.5 h-2.5 fill-current" />
            </span>
          )}

          {/* Active Tool Indicator Badge */}
          {activeTool !== 'none' && (
            <span className="absolute -top-0.5 right-0 z-20 px-1.5 py-0.5 bg-amber-400 text-slate-950 text-[9px] font-black rounded-full shadow-md animate-bounce motion-reduce:animate-none">
              نشط
            </span>
          )}

          {/* Radial / Adaptive Grid Circular Menu Options */}
          {isOpen && (
            <div className="absolute inset-0 pointer-events-none">
              {TOOLS_REGISTRY.map((tool, idx, arr) => {
                const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
                const winH = typeof window !== 'undefined' ? window.innerHeight : 720;
                const orbX = Math.min(position.x, winW - 60);
                const orbY = Math.min(position.y, winH - 80);
                const pos = getAdaptiveToolPosition(idx, arr.length, orbX, orbY);
                const ToolIcon = tool.icon;
                const isSelected = activeTool === tool.id || (tool.id === 'raise_hand' && studentHandRaised);
                const isRecent = recentTools.includes(tool.id);

                // Distinct lighter vivid pastel translucent glass spheres (every button has its own color, deeper when active)
                const pastelSpheres = [
                  { idle: 'from-rose-100/95 via-rose-200/90 to-rose-300/90 border-white/95 text-rose-700 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(244,63,94,0.3)]', active: 'from-rose-500 via-rose-600 to-red-700 border-white text-white ring-3 ring-rose-300/80 shadow-[0_0_20px_rgba(244,63,94,0.65)]' },
                  { idle: 'from-amber-100/95 via-yellow-200/90 to-amber-300/90 border-white/95 text-amber-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(245,158,11,0.3)]', active: 'from-amber-500 via-amber-600 to-orange-700 border-white text-white ring-3 ring-amber-300/80 shadow-[0_0_20px_rgba(245,158,11,0.65)]' },
                  { idle: 'from-emerald-100/95 via-emerald-200/90 to-teal-300/90 border-white/95 text-emerald-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(16,185,129,0.3)]', active: 'from-emerald-500 via-emerald-600 to-teal-700 border-white text-white ring-3 ring-emerald-300/80 shadow-[0_0_20px_rgba(16,185,129,0.65)]' },
                  { idle: 'from-sky-100/95 via-sky-200/90 to-blue-300/90 border-white/95 text-sky-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(14,165,233,0.3)]', active: 'from-sky-500 via-blue-600 to-indigo-700 border-white text-white ring-3 ring-sky-300/80 shadow-[0_0_20px_rgba(14,165,233,0.65)]' },
                  { idle: 'from-violet-100/95 via-purple-200/90 to-fuchsia-300/90 border-white/95 text-purple-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(168,85,247,0.3)]', active: 'from-purple-500 via-violet-600 to-fuchsia-700 border-white text-white ring-3 ring-purple-300/80 shadow-[0_0_20px_rgba(168,85,247,0.65)]' },
                  { idle: 'from-cyan-100/95 via-cyan-200/90 to-teal-300/90 border-white/95 text-cyan-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(6,182,212,0.3)]', active: 'from-cyan-500 via-teal-600 to-cyan-700 border-white text-white ring-3 ring-cyan-300/80 shadow-[0_0_20px_rgba(6,182,212,0.65)]' },
                  { idle: 'from-orange-100/95 via-orange-200/90 to-amber-300/90 border-white/95 text-orange-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(249,115,22,0.3)]', active: 'from-orange-500 via-orange-600 to-red-600 border-white text-white ring-3 ring-orange-300/80 shadow-[0_0_20px_rgba(249,115,22,0.65)]' },
                  { idle: 'from-pink-100/95 via-pink-200/90 to-fuchsia-300/90 border-white/95 text-pink-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(236,72,153,0.3)]', active: 'from-pink-500 via-fuchsia-600 to-rose-700 border-white text-white ring-3 ring-pink-300/80 shadow-[0_0_20px_rgba(236,72,153,0.65)]' },
                  { idle: 'from-lime-100/95 via-lime-200/90 to-emerald-300/90 border-white/95 text-lime-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(132,204,22,0.3)]', active: 'from-lime-500 via-emerald-600 to-green-700 border-white text-white ring-3 ring-lime-300/80 shadow-[0_0_20px_rgba(132,204,22,0.65)]' },
                  { idle: 'from-indigo-100/95 via-indigo-200/90 to-violet-300/90 border-white/95 text-indigo-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(99,102,241,0.3)]', active: 'from-indigo-500 via-indigo-600 to-violet-700 border-white text-white ring-3 ring-indigo-300/80 shadow-[0_0_20px_rgba(99,102,241,0.65)]' },
                  { idle: 'from-teal-100/95 via-teal-200/90 to-sky-300/90 border-white/95 text-teal-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(20,184,166,0.3)]', active: 'from-teal-500 via-teal-600 to-emerald-700 border-white text-white ring-3 ring-teal-300/80 shadow-[0_0_20px_rgba(20,184,166,0.65)]' },
                  { idle: 'from-fuchsia-100/95 via-fuchsia-200/90 to-pink-300/90 border-white/95 text-fuchsia-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(217,70,239,0.3)]', active: 'from-fuchsia-500 via-purple-600 to-pink-700 border-white text-white ring-3 ring-fuchsia-300/80 shadow-[0_0_20px_rgba(217,70,239,0.65)]' },
                  { idle: 'from-red-100/95 via-red-200/90 to-orange-300/90 border-white/95 text-red-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(239,68,68,0.3)]', active: 'from-red-500 via-rose-600 to-red-700 border-white text-white ring-3 ring-red-300/80 shadow-[0_0_20px_rgba(239,68,68,0.65)]' },
                  { idle: 'from-blue-100/95 via-blue-200/90 to-cyan-300/90 border-white/95 text-blue-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(59,130,246,0.3)]', active: 'from-blue-500 via-blue-600 to-indigo-700 border-white text-white ring-3 ring-blue-300/80 shadow-[0_0_20px_rgba(59,130,246,0.65)]' },
                  { idle: 'from-yellow-100/95 via-amber-200/90 to-lime-200/90 border-white/95 text-amber-900 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(234,179,8,0.3)]', active: 'from-yellow-500 via-amber-600 to-orange-600 border-white text-white ring-3 ring-yellow-300/80 shadow-[0_0_20px_rgba(234,179,8,0.65)]' },
                  { idle: 'from-purple-100/95 via-indigo-200/90 to-sky-200/90 border-white/95 text-indigo-900 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(124,58,237,0.3)]', active: 'from-purple-600 via-indigo-600 to-blue-700 border-white text-white ring-3 ring-purple-300/80 shadow-[0_0_20px_rgba(124,58,237,0.65)]' }
                ];
                const sphereTheme = pastelSpheres[idx % pastelSpheres.length];

                // Single outward non-overlapping tooltip anchored along atan2(pos.y, pos.x) with viewport edge clamping
                const angle = Math.atan2(pos.y, pos.x);
                const cosA = Math.cos(angle);
                const sinA = Math.sin(angle);
                const btnAbsX = orbX + 24 + pos.x;
                const btnAbsY = orbY + 24 + pos.y;
                const preferLeft = cosA < -0.25 || btnAbsX > winW - 140;
                const preferRight = !preferLeft && (cosA > 0.25 || btnAbsX < 140);
                const preferAbove = sinA < -0.45 && btnAbsY > 56;
                const preferBelow = sinA > 0.45 && btnAbsY < winH - 56;

                let tooltipPosClass = 'top-1/2 -translate-y-1/2 ';
                if (preferAbove && !preferLeft && !preferRight) {
                  tooltipPosClass = 'bottom-full mb-2.5 left-1/2 -translate-x-1/2';
                } else if (preferBelow && !preferLeft && !preferRight) {
                  tooltipPosClass = 'top-full mt-2.5 left-1/2 -translate-x-1/2';
                } else if (preferLeft) {
                  const clampedY = btnAbsY < 32 ? 'top-0' : btnAbsY > winH - 40 ? 'bottom-0' : 'top-1/2 -translate-y-1/2';
                  tooltipPosClass = `right-full mr-2.5 ${clampedY}`;
                } else {
                  const clampedY = btnAbsY < 32 ? 'top-0' : btnAbsY > winH - 40 ? 'bottom-0' : 'top-1/2 -translate-y-1/2';
                  tooltipPosClass = `left-full ml-2.5 ${clampedY}`;
                }

                return (
                  <div
                    key={tool.id}
                    className="absolute pointer-events-auto transform -translate-x-1/2 -translate-y-1/2 transition-all duration-300 group hover:z-[999]"
                    style={{
                      left: `calc(50% + ${pos.x}px)`,
                      top: `calc(50% + ${pos.y}px)`
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-tr from-amber-300/45 via-purple-400/35 to-cyan-300/45 blur-[4px] animate-pulse motion-reduce:animate-none"
                    />
                    <button
                      onClick={() => handleSelectTool(tool.id)}
                      aria-label={tool.shortcut ? `${tool.label} (${tool.shortcut})` : tool.label}
                      className={`relative w-8 h-8 rounded-full flex items-center justify-center border backdrop-blur-xl transition-all duration-200 transform hover:scale-120 active:scale-95 cursor-pointer bg-gradient-to-br ${
                        isSelected ? `${sphereTheme.active} scale-110 ring-2 ring-amber-300/80` : sphereTheme.idle
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0.5 left-1.5 w-3 h-1.5 rounded-full bg-white/80 blur-[0.6px] -rotate-12"
                      />
                      <ToolIcon className="relative z-10 w-3.5 h-3.5 drop-shadow-[0_1px_2px_rgba(255,255,255,0.55)]" />
                    </button>

                    {/* Recent Tool Indicator Glow */}
                    {isRecent && !isSelected && (
                      <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-400 border border-white shadow-[0_0_8px_#fbbf24] pointer-events-none" aria-hidden="true" />
                    )}

                    {/* Single Outward Non-Overlapping 3D Glass Tooltip Label */}
                    <div className={`absolute ${tooltipPosClass} bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl text-slate-900 dark:text-amber-200 border border-white/90 dark:border-white/20 px-2.5 py-1 rounded-xl text-[10px] font-black opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-150 whitespace-nowrap shadow-[0_10px_24px_rgba(15,23,42,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] pointer-events-none z-50 hidden sm:flex items-center gap-1.5`}>
                      <span>{tool.label}</span>
                      {tool.shortcut && (
                        <span className="text-[8px] font-mono text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/10 px-1 rounded border border-slate-200 dark:border-white/15">
                          {tool.shortcut}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </div>

          {/* Joyful Glowing 3D Glassy Attendance & Stars Button underneath Trainer Orb */}
          {!isStudentMode && (
            <button
              type="button"
              onClick={() => {
                syncBranchStudents(activeBranchId, true, true);
                setActiveTool('points');
              }}
              className="mt-1.5 relative overflow-hidden px-3 py-1 rounded-full bg-gradient-to-l from-amber-300/95 via-yellow-200/95 to-orange-300/95 hover:from-amber-400 hover:via-yellow-300 hover:to-orange-400 backdrop-blur-xl border-2 border-white/95 shadow-[inset_0_2px_4px_rgba(255,255,255,0.9),0_6px_20px_rgba(245,158,11,0.45),0_0_14px_rgba(251,191,36,0.35)] text-[10px] font-black text-amber-950 flex items-center gap-1.5 cursor-pointer transition-all duration-200 hover:scale-108 active:scale-95 whitespace-nowrap"
              title={activeDetectedGroupName || 'الحاضرون الآن — اضغط لمنح النجوم'}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-2 right-2 h-1.5 rounded-full bg-white/70 blur-[0.8px]"
              />
              <Star className="relative z-10 w-3.5 h-3.5 fill-amber-500 text-amber-700 shrink-0 drop-shadow-[0_0_4px_rgba(255,255,255,0.8)]" />
              <span className="relative z-10 tabular-nums">
                {realPresentCount > 0 ? `${realPresentCount} حاضر` : rawTrainees.length > 0 ? `${rawTrainees.length} طالب` : 'نجوم'}
              </span>
            </button>
          )}

          {/* Student Code Badge underneath the orb */}
          {isStudentMode && orbStudentBadge?.code && (
            <div
              className="mt-1 px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border border-amber-400/70 text-slate-900 dark:text-amber-300 font-mono text-[10px] font-black tracking-wide shadow-md pointer-events-none leading-none"
              dir="ltr"
            >
              {orbStudentBadge.code}
            </div>
          )}
        </div>
      </div>

      {/* ---------------------------------------------------- */}
      {/* FLOATING ACTIVE TOOL CONTEXT CONTROL STRIP (Day/Night 3D Glass) */}
      {/* ---------------------------------------------------- */}
      {activeTool !== 'none' && ['pen', 'highlighter', 'laser', 'lens', 'focus'].includes(activeTool) && (
        <div
          data-magnifier-ignore="true"
          className="fixed top-4 inset-x-0 mx-auto z-[100018] w-max max-w-[95vw] bg-white/85 dark:bg-slate-900/88 backdrop-blur-2xl border border-white/80 dark:border-white/15 px-4 py-2 rounded-2xl shadow-[0_14px_34px_rgba(15,23,42,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.14)] flex items-center gap-3 text-slate-900 dark:text-white text-xs dir-rtl animate-fade-in-down"
        >
          {/* Active Tool Label Badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-100/90 dark:bg-slate-800/90 rounded-xl border border-slate-200 dark:border-slate-700 text-amber-700 dark:text-amber-300 font-bold">
            {activeTool === 'pen' && <PenTool className="w-3.5 h-3.5 text-red-400" />}
            {activeTool === 'highlighter' && <Highlighter className="w-3.5 h-3.5 text-amber-400" />}
            {activeTool === 'laser' && <Radio className="w-3.5 h-3.5 text-red-500" />}
            {activeTool === 'lens' && <Search className="w-3.5 h-3.5 text-blue-400" />}
            {activeTool === 'focus' && <Target className="w-3.5 h-3.5 text-purple-400" />}
            <span>
              {activeTool === 'pen' && 'القلم الذكي'}
              {activeTool === 'highlighter' && 'قلم التمييز'}
              {activeTool === 'laser' && (smartLaserInkEnabled ? 'ليزر ذكي يتلاشى' : 'مؤشر الليزر')}
              {activeTool === 'lens' && 'العدسة المكبرة'}
              {activeTool === 'focus' && 'وضع التركيز'}
            </span>
          </div>

          {/* Controls for Pen / Highlighter */}
          {(activeTool === 'pen' || activeTool === 'highlighter') && (
            <>
              {/* Color Swatches */}
              <div className="flex items-center gap-1.5 border-r border-l border-slate-800 px-2">
                {activeTool === 'highlighter'
                  ? HIGHLIGHTER_COLORS.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => setHighlighterColorId(h.id)}
                        className={`w-5 h-5 rounded-full border border-white/30 transition-transform ${highlighterColorId === h.id ? 'scale-125 ring-2 ring-amber-400' : 'hover:scale-110'}`}
                        style={{ backgroundColor: h.hex }}
                        title={`هايلايتر ${h.label}`}
                      />
                    ))
                  : [
                      { color: '#ef4444', label: 'أحمر' },
                      { color: '#f59e0b', label: 'أصفر' },
                      { color: '#10b981', label: 'أخضر' },
                      { color: '#3b82f6', label: 'أزرق' },
                      { color: '#ffffff', label: 'أبيض' }
                    ].map(c => (
                      <button
                        key={c.color}
                        onClick={() => setDrawColor(c.color)}
                        className={`w-5 h-5 rounded-full border border-white/30 transition-transform ${drawColor === c.color ? 'scale-125 ring-2 ring-amber-400' : 'hover:scale-110'}`}
                        style={{ backgroundColor: c.color }}
                        title={c.label}
                      />
                    ))}
              </div>

              {/* Stroke Sizes */}
              <div className="flex items-center gap-1 px-1">
                {[2, 4, 8, 14].map(size => (
                  <button
                    key={size}
                    onClick={() => setDrawSize(size)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${drawSize === size ? 'bg-amber-500 text-slate-950 font-black' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                  >
                    {size === 2 ? 'رفيع' : size === 4 ? 'عادي' : size === 8 ? 'عريض' : 'ضخم'}
                  </button>
                ))}
              </div>

              {activeTool === 'highlighter' && (
                <div className="flex items-center gap-1 border-r border-slate-700 pr-2">
                  {HIGHLIGHTER_OPACITY_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setHighlighterOpacity(p.value)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-black cursor-pointer ${
                        Math.abs(highlighterOpacity - p.value) < 0.02
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                      title={`شفافية التمييز ${p.label}`}
                    >
                      {p.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setStraightHighlighter((prev) => !prev)}
                    className={`px-2 py-0.5 rounded text-[10px] font-black cursor-pointer ${
                      straightHighlighter ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {straightHighlighter ? 'مستقيم' : 'حر'}
                  </button>
                </div>
              )}

              <button
                onClick={clearCanvasOverlay}
                className="px-2.5 py-1 bg-rose-950/80 hover:bg-rose-900 border border-rose-700/60 text-rose-300 rounded-xl flex items-center gap-1 text-[11px] font-bold transition-all"
              >
                <Trash2 className="w-3 h-3" />
                <span>مسح الشاشة</span>
              </button>
            </>
          )}

          {/* Controls for Magnifier Lens */}
          {activeTool === 'lens' && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-slate-400 text-[11px]">التكبير:</span>
              {[2.0, 3.0, 4.0, 5.5].map(z => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setLensZoom(z)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${Math.abs(lensZoom - z) < 0.25 ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                >
                  {z}×
                </button>
              ))}
              <span className="text-slate-600">|</span>
              <span className="text-slate-400 text-[11px] hidden sm:inline">الحجم:</span>
              {[
                { size: 220, label: 'صغير' },
                { size: 280, label: 'متوسط' },
                { size: 360, label: 'كبير' }
              ].map((opt) => (
                <button
                  key={opt.size}
                  type="button"
                  onClick={() => setLensRadius(opt.size)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${lensRadius === opt.size ? 'bg-blue-500 text-white font-black' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                >
                  {opt.label}
                </button>
              ))}
              <button
                type="button"
                onClick={refreshLensSnapshot}
                disabled={isCapturingLens}
                className="px-2 py-0.5 rounded bg-emerald-600/80 hover:bg-emerald-500 text-white text-[10px] font-black transition-all cursor-pointer disabled:opacity-50"
                title="تحديث صورة الشاشة تحت العدسة"
              >
                🔄 تحديث
              </button>
              <span className="text-slate-400 text-[10px] hidden lg:inline">(بكرة الماوس للتكبير • كليك يمين للإغلاق)</span>
            </div>
          )}

          {/* Controls for Spotlight Focus */}
          {activeTool === 'focus' && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFocusShape(focusShape === 'circle' ? 'rectangle' : 'circle')}
                className="px-2.5 py-1 bg-purple-950/80 hover:bg-purple-900 border border-purple-700/60 text-purple-300 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1"
              >
                {focusShape === 'circle' ? <Circle className="w-3 h-3" /> : <Square className="w-3 h-3" />}
                <span>{focusShape === 'circle' ? 'دائري' : 'مستطيل'}</span>
              </button>
              <div className="flex items-center gap-1">
                {[120, 180, 260].map(r => (
                  <button
                    key={r}
                    onClick={() => setFocusRadius(r)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${focusRadius === r ? 'bg-purple-500 text-slate-950 font-black' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                  >
                    {r === 120 ? 'صغير' : r === 180 ? 'متوسط' : 'كبير'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Controls for Smart Glowing Laser */}
          {activeTool === 'laser' && (
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setSmartLaserInkEnabled((v) => !v)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-black cursor-pointer border transition-colors ${
                  smartLaserInkEnabled
                    ? 'bg-rose-600 text-white border-rose-400 shadow'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
                title="ارسم كلمات أو حروفاً أو أرقاماً أو أشكالاً بالليزر وتتحول وتختفي تلقائياً بعد 5 ثوانٍ (بحد أقصى 4)"
              >
                {smartLaserInkEnabled ? '✨ ليزر ذكي (حبر متلاشي)' : '🔴 مؤشر نقطة فقط (نقر حر)'}
              </button>
              <div className="flex items-center gap-1 px-1.5 border-r border-l border-slate-800">
                {[
                  { hex: '#ef4444', label: 'أحمر ليزر' },
                  { hex: '#f59e0b', label: 'ذهبي متوهج' },
                  { hex: '#06b6d4', label: 'سماوي نيون' },
                  { hex: '#10b981', label: 'أخضر ليزر' }
                ].map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setSmartLaserColor(c.hex)}
                    className={`w-5 h-5 rounded-full border border-white/40 cursor-pointer transition-transform ${
                      smartLaserColor === c.hex ? 'scale-125 ring-2 ring-white' : 'hover:scale-110'
                    }`}
                    style={{ backgroundColor: c.hex, boxShadow: `0 0 8px ${c.hex}` }}
                    title={c.label}
                  />
                ))}
              </div>
              {smartLaserInkEnabled && (
                <>
                  <button
                    type="button"
                    onClick={() => smartLaserCtrlRef.current?.clearAll()}
                    className="px-2 py-1 bg-rose-950/80 hover:bg-rose-900 border border-rose-700/60 text-rose-300 rounded-xl flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>مسح</span>
                  </button>
                  <span className="text-[10px] text-slate-400 hidden md:inline">
                    كلمات وحروف + أرقام + أشكال تلقائية • يتلاشى بعد ٥ ثوانٍ (حد أقصى ٤)
                  </span>
                </>
              )}
            </div>
          )}

          {/* Close Active Tool Action */}
          <button
            onClick={() => setActiveTool('none')}
            className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors border-r border-slate-800 pr-2 mr-1"
            title="إغلاق الأداة (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* POPUP: FLOATING ACTIVITY TIMER */}
      {/* ---------------------------------------------------- */}
      {activeTool === 'timer' && (
        <div className="fixed bottom-20 sm:bottom-6 inset-x-4 sm:inset-x-auto sm:left-6 z-[100015] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 rounded-2xl shadow-2xl text-slate-900 dark:text-white w-full max-w-xs sm:w-80 mx-auto sm:mx-0 dir-rtl">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-bold">المؤقت الذكي للأنشطة والتحديات</h3>
            </div>
            <button onClick={() => setActiveTool('none')} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="my-4 text-center">
            <input
              type="text"
              value={timerTaskTitle}
              onChange={e => setTimerTaskTitle(e.target.value)}
              className="text-xs text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/80 px-3 py-1.5 rounded-lg w-full text-center mb-3 border border-slate-200 dark:border-slate-700"
              placeholder="اسم النشاط أو التحدي..."
            />
            <div className="text-4xl font-mono font-extrabold text-emerald-600 dark:text-emerald-400 tracking-wider my-2">
              {formatTimer(timerSeconds)}
            </div>
          </div>

          {/* Quick Preset Buttons */}
          <div className="grid grid-cols-4 gap-1.5 mb-4">
            {[60, 180, 300, 600].map(s => (
              <button
                key={s}
                onClick={() => {
                  setTimerSeconds(s);
                  setTimerInitialSeconds(s);
                  setIsTimerRunning(false);
                }}
                className="py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors"
              >
                {s / 60} د
              </button>
            ))}
          </div>

          {/* Timer Controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsTimerRunning(!isTimerRunning)}
              className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                isTimerRunning ? 'bg-amber-600 hover:bg-amber-700 text-white' : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isTimerRunning ? 'إيقاف مؤقت' : 'بدء العداد'}</span>
            </button>

            <button
              onClick={() => {
                setIsTimerRunning(false);
                setTimerSeconds(timerInitialSeconds);
              }}
              className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* POPUP MODAL: CLASSPOINT POINTS & REWARDS PANEL (ON TOP OF ANY PRESENTATION) */}
      {/* ---------------------------------------------------- */}
      {activeTool === 'points' && (() => {
        const sortedTrainees = [...rawTrainees].sort((a, b) => {
          const aScore = (a.isDeviceOnline ? 4 : 0) + (a.attendanceStatus === 'present' ? 2 : a.attendanceStatus === 'late' ? 1 : 0);
          const bScore = (b.isDeviceOnline ? 4 : 0) + (b.attendanceStatus === 'present' ? 2 : b.attendanceStatus === 'late' ? 1 : 0);
          if (bScore !== aScore) return bScore - aScore;
          return String(a.fullName || '').localeCompare(String(b.fullName || ''), 'ar');
        });
        const presentOnlineOnly = sortedTrainees.filter(
          (t) => t.isDeviceOnline || t.attendanceStatus === 'present' || t.attendanceStatus === 'late'
        );
        const searchNorm = pointSearchQuery.trim().toLowerCase();
        const visibleTrainees = (pointFilterMode === 'present_online' ? presentOnlineOnly : sortedTrainees).filter((t) => {
          if (!searchNorm) return true;
          return (
            String(t.fullName || '').toLowerCase().includes(searchNorm) ||
            String(t.code || '').toLowerCase().includes(searchNorm)
          );
        });

        return (
          <div className="fixed inset-0 z-[100080] bg-slate-900/65 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 dir-rtl" onClick={() => setActiveTool('none')}>
            <div
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-amber-500/40 p-5 sm:p-6 rounded-3xl shadow-2xl text-slate-900 dark:text-white max-w-lg w-full space-y-3.5 relative max-h-[90vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setActiveTool('none')}
                className="absolute top-4 left-4 text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-300 dark:border-amber-500/40 flex items-center justify-center font-bold">
                  <Star className="w-6 h-6 fill-amber-400 text-amber-500" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <span>منح النجوم والنقاط فوراً</span>
                    <span className="text-[10px] bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-full font-bold">
                      فوق أي شاشة ⚡
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeDetectedGroupName || 'جميع الطلاب بالمعمل'}
                  </p>
                </div>
              </div>

              {/* 3-Way Mode Switcher: Single Student (1-Click) | Selected Group | All Present */}
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-slate-800/90 p-1 rounded-2xl border border-slate-200 dark:border-slate-700 text-[11px] font-black">
                <button
                  type="button"
                  onClick={() => setPointTargetMode('single')}
                  className={`py-2 px-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    pointTargetMode === 'single'
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                  }`}
                >
                  <span>👤 طالب واحد</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPointTargetMode('multi')}
                  className={`py-2 px-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    pointTargetMode === 'multi'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                  }`}
                >
                  <span>👥 طلاب محددون</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPointTargetMode('all_present')}
                  className={`py-2 px-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    pointTargetMode === 'all_present'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                  }`}
                >
                  <span>🌟 كل الحاضرين</span>
                </button>
              </div>

              <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/80 p-2 rounded-2xl border border-slate-200 dark:border-slate-700/70 text-xs gap-2">
                <div className="flex items-center gap-2 flex-1">
                  <Users className="w-4 h-4 text-amber-500 shrink-0" />
                  <select
                    value={selectedGroupId}
                    onChange={(e) => {
                      setSelectedGroupId(e.target.value);
                      syncBranchStudents(activeBranchId, true, false, e.target.value);
                    }}
                    className="bg-white dark:bg-slate-950 text-slate-900 dark:text-amber-300 font-bold border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1 text-xs focus:outline-none focus:border-amber-400 w-full"
                  >
                    <option value="auto">المجموعة الحالية (تلقائي)</option>
                    <option value="all">جميع الطلاب / المجموعات</option>
                    {buildStructuredGroupOptgroups(availableGroups, courses || []).map((sec) => (
                      <optgroup key={sec.key} label={sec.label}>
                        {sec.groups.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name} {g.startTime ? `(${g.startTime})` : ''}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <button
                  onClick={() => syncBranchStudents(activeBranchId, true, false)}
                  disabled={isSyncingStudents}
                  className="px-2.5 py-1 bg-amber-100 dark:bg-amber-500/20 hover:bg-amber-200 dark:hover:bg-amber-500/30 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 rounded-xl font-bold flex items-center gap-1 shrink-0 transition-all text-[11px] cursor-pointer"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${isSyncingStudents ? 'animate-spin' : ''}`} />
                  <span>مزامنة</span>
                </button>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-3 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-amber-800 dark:text-amber-300 flex items-center gap-1">
                    <Zap className="w-4 h-4 text-amber-500 fill-amber-400" />
                    <span>مقدار النجوم / النقاط (+ / -):</span>
                  </label>
                  <span className="text-xs font-mono font-black text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-300 dark:border-amber-500/30">
                    {pointsAmount > 0 ? `+${pointsAmount}` : pointsAmount} نقطة
                  </span>
                </div>

                <div className="grid grid-cols-6 gap-1.5">
                  {[5, 10, 15, 20, 50, -5].map((pts) => (
                    <button
                      key={pts}
                      type="button"
                      onClick={() => setPointsAmount(pts)}
                      className={`py-1.5 rounded-xl text-xs font-black transition-all border cursor-pointer ${
                        pointsAmount === pts
                          ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md scale-105'
                          : 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-slate-800 border-slate-200 dark:border-amber-500/30'
                      }`}
                    >
                      {pts > 0 ? `+${pts}` : pts}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={pointsReason}
                  onChange={(e) => setPointsReason(e.target.value)}
                  placeholder="سبب المكافأة (مثلاً: إجابة ممتازة في المراجعة)..."
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>

              {pointTargetMode === 'all_present' ? (
                <div className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl p-4 text-center space-y-3">
                  <div className="text-xs font-black text-emerald-800 dark:text-emerald-300">
                    سيتم إرسال {pointsAmount > 0 ? `+${pointsAmount}` : pointsAmount} ⭐ فوراً إلى جميع الحاضرين والمتصلين ({presentOnlineOnly.length} طالب)
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAwardPoints(true)}
                    disabled={presentOnlineOnly.length === 0}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-2xl shadow-lg transition-all text-xs disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Award className="w-4 h-4 fill-current" />
                    <span>منح للكل الحاضرين الآن ({presentOnlineOnly.length}) 🏆</span>
                  </button>
                </div>
              ) : (
                <>
                  {/* Search & Present Filter */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[160px]">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={pointSearchQuery}
                        onChange={(e) => setPointSearchQuery(e.target.value)}
                        placeholder={pointTargetMode === 'single' ? 'ابحث باسم الطالب واضغط منح فوراً...' : 'ابحث باسم الطالب لاختياره...'}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl py-1.5 pr-8 pl-3 text-xs focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl text-[11px] font-black">
                      <button
                        type="button"
                        onClick={() => setPointFilterMode('all')}
                        className={`px-2 py-1 rounded-lg cursor-pointer ${pointFilterMode === 'all' ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-amber-300 shadow-xs' : 'text-slate-600 dark:text-slate-300'}`}
                      >
                        الكل ({sortedTrainees.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPointFilterMode('present_online')}
                        className={`px-2 py-1 rounded-lg cursor-pointer ${pointFilterMode === 'present_online' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'}`}
                      >
                        الحاضرون ({presentOnlineOnly.length})
                      </button>
                    </div>
                  </div>

                  {pointTargetMode === 'multi' && (
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/50 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/50">
                      <div className="flex items-center gap-2">
                        <span>المحددون:</span>
                        <span className="text-amber-600 dark:text-amber-400 font-mono font-black text-sm">
                          {selectedPointStudentIds.length} من {rawTrainees.length}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setSelectedPointStudentIds(visibleTrainees.map((t) => t.id))}
                          className="text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                        >
                          تحديد الظاهرين ({visibleTrainees.length})
                        </button>
                        <span>•</span>
                        <button
                          type="button"
                          onClick={() => setSelectedPointStudentIds(presentOnlineOnly.map((t) => t.id))}
                          className="text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                          الحاضرون فقط
                        </button>
                        <span>•</span>
                        <button
                          type="button"
                          onClick={() => setSelectedPointStudentIds([])}
                          className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex-1 bg-slate-50 dark:bg-slate-950/70 rounded-2xl border border-slate-200 dark:border-slate-800 p-2 overflow-y-auto max-h-[240px] space-y-1.5">
                    {visibleTrainees.length === 0 ? (
                      <div className="text-center py-8 px-4 text-slate-500 text-xs font-bold leading-relaxed">
                        {rawTrainees.length === 0
                          ? 'لا توجد مجموعة مجدولة في هذا التوقيت حالياً ولا طلاب متصلون بالمعمل — اختر مجموعة من القائمة بالأعلى لعرض طلابها.'
                          : 'لا يوجد طلاب مطابقون للبحث أو التصفية الحالية.'}
                      </div>
                    ) : (
                      visibleTrainees.map((t) => {
                        const tid = String(t.id || t.code || '');
                        const isSelected = selectedPointStudentIds.includes(t.id);
                        const isAwardingThis = awardingStudentId === tid;
                        const photo = getResolvedTraineePhoto(t);
                        return (
                          <div
                            key={tid}
                            onClick={() => {
                              if (pointTargetMode === 'multi') {
                                setSelectedPointStudentIds((prev) =>
                                  prev.includes(t.id) ? prev.filter((id) => id !== t.id) : [...prev, t.id]
                                );
                              }
                            }}
                            className={`flex items-center justify-between gap-2 p-2.5 rounded-xl transition-all border ${
                              pointTargetMode === 'multi' ? 'cursor-pointer' : ''
                            } ${
                              pointTargetMode === 'multi' && isSelected
                                ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-300 dark:border-amber-500/50 text-slate-900 dark:text-white'
                                : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-300'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {pointTargetMode === 'multi' && (
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => {}}
                                  className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700 cursor-pointer shrink-0"
                                />
                              )}
                              <div className="relative w-8 h-8 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700">
                                <span>{t.fullName?.charAt(0) || 'ط'}</span>
                                {photo && (
                                  <img src={photo} alt={t.fullName} onError={handleTraineePhotoError} className="absolute inset-0 w-full h-full object-cover" />
                                )}
                              </div>
                              <div className="min-w-0 truncate">
                                <div className="font-bold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5 truncate">
                                  <span className="truncate">{t.fullName}</span>
                                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono shrink-0">({t.code})</span>
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                                  <span>{t.totalPoints || t.points || 0} ⭐</span>
                                  {t.isDeviceOnline && (
                                    <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-black">• متصل 🟢</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={isAwardingThis}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAwardSingleStudent(t);
                                }}
                                className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] flex items-center gap-1 shadow-xs cursor-pointer disabled:opacity-50 whitespace-nowrap"
                                title={`منح ${pointsAmount > 0 ? `+${pointsAmount}` : pointsAmount} نقطة للطالب ${t.fullName} فقط`}
                              >
                                <Star className="w-3 h-3 fill-slate-950" />
                                <span>{isAwardingThis ? '...' : `${pointsAmount > 0 ? `+${pointsAmount}` : pointsAmount} منح`}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {pointTargetMode === 'multi' && (
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => handleAwardPoints(false)}
                        disabled={selectedPointStudentIds.length === 0}
                        className="py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-2xl shadow-lg transition-all text-xs disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Zap className="w-4 h-4 fill-current" />
                        <span>منح للمحددين ({selectedPointStudentIds.length}) ⭐</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleAwardPoints(true)}
                        disabled={presentOnlineOnly.length === 0}
                        className="py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-2xl shadow-lg transition-all text-xs disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Award className="w-4 h-4 fill-current" />
                        <span>منح للحاضرين ({presentOnlineOnly.length}) 🏆</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        );
      })()}

      {/* ---------------------------------------------------- */}
      {/* POPUP MODAL: ON-TOP QUICK QUESTION BROADCAST OVER PRESENTATIONS */}
      {/* ---------------------------------------------------- */}
      {activeTool === 'quick_question' && !isStudentMode && (() => {
        const answersArr = Object.values((liveQqState?.answers || {}) as Record<string, any>);
        const launchQuickPoll = async (mode: 'choices' | 'true_false') => {
          setQqBusy(true);
          try {
            const opts =
              mode === 'true_false'
                ? [
                    { key: 'true', label: 'صحيحة ✅', color: 'bg-emerald-600 hover:bg-emerald-500' },
                    { key: 'false', label: 'خاطئة ❌', color: 'bg-rose-600 hover:bg-rose-500' }
                  ]
                : [
                    { key: 'A', label: qqOptions[0] || 'أ / A', color: 'bg-rose-600 hover:bg-rose-500' },
                    { key: 'B', label: qqOptions[1] || 'ب / B', color: 'bg-blue-600 hover:bg-blue-500' },
                    { key: 'C', label: qqOptions[2] || 'ج / C', color: 'bg-amber-500 hover:bg-amber-400' },
                    { key: 'D', label: qqOptions[3] || 'د / D', color: 'bg-emerald-600 hover:bg-emerald-500' }
                  ];
            const res = await fetch('/api/lab/quick-question/broadcast', {
              method: 'POST',
              headers: getStaffAuthHeaders(true),
              body: JSON.stringify({
                type: mode,
                questionText:
                  qqPrompt.trim() ||
                  (mode === 'true_false'
                    ? '🎧 هل العبارة التي ذكرها المعلم صحيحة أم خاطئة؟'
                    : '🎧 استمع لسؤال المعلم في القاعة واختر الإجابة الصحيحة'),
                defaultPoints: qqPointsReward,
                groupId: selectedGroupId !== 'auto' && selectedGroupId !== 'all' ? selectedGroupId : undefined,
                options: opts
              })
            });
            const data = await res.json();
            if (data.success) {
              setLiveQqState(data.question);
              audioService.playChime([660, 880]);
              showToast('🚀 تم بث السؤال السريع مباشرة على شاشات الطلاب الآن!', 'success');
            }
          } catch {
            showToast('تعذر إرسال السؤال السريع', 'error');
          } finally {
            setQqBusy(false);
          }
        };

        const closeQuickPoll = async () => {
          setQqBusy(true);
          try {
            const res = await fetch('/api/lab/quick-question/close', {
              method: 'POST',
              headers: getStaffAuthHeaders(false)
            });
            const data = await res.json();
            if (data.success) setLiveQqState(data.question);
          } finally {
            setQqBusy(false);
          }
        };

        const revealQuickPoll = async (choiceKey: string) => {
          setQqBusy(true);
          try {
            const res = await fetch('/api/lab/quick-question/reveal', {
              method: 'POST',
              headers: getStaffAuthHeaders(true),
              body: JSON.stringify({ correctAnswer: choiceKey, pointsToAward: qqPointsReward })
            });
            const data = await res.json();
            if (data.success) {
              setLiveQqState(data.question);
              audioService.playCelebrationCheer();
              showToast(`🎉 تم كشف الإجابة (${choiceKey}) ومنح +${qqPointsReward} نقطة لـ ${data.correctCount || 0} طالب!`, 'success');
            }
          } finally {
            setQqBusy(false);
          }
        };

        const clearQuickPoll = async () => {
          setQqBusy(true);
          try {
            await fetch('/api/lab/quick-question/clear', {
              method: 'POST',
              headers: getStaffAuthHeaders(false)
            });
            setLiveQqState(null);
          } finally {
            setQqBusy(false);
          }
        };

        return (
          <div className="fixed inset-0 z-[100080] bg-slate-900/65 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 dir-rtl" onClick={() => setActiveTool('none')}>
            <div
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-indigo-500/40 p-5 sm:p-6 rounded-3xl shadow-2xl text-slate-900 dark:text-white max-w-lg w-full space-y-4 relative max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setActiveTool('none')}
                className="absolute top-4 left-4 text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Zap className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold">سؤال سريع مباشر فوق العرض</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    أرسل تصويتاً فورياً لشاشات الطلاب دون إغلاق الشريحة أو العرض التقديمي
                  </p>
                </div>
              </div>

              {!liveQqState ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQqType('choices')}
                      className={`flex-1 py-2 rounded-xl text-xs font-black border cursor-pointer ${
                        qqType === 'choices' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      4 اختيارات (A / B / C / D)
                    </button>
                    <button
                      type="button"
                      onClick={() => setQqType('true_false')}
                      className={`flex-1 py-2 rounded-xl text-xs font-black border cursor-pointer ${
                        qqType === 'true_false' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      صح أم خطأ ✅❌
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                      نص السؤال (اختياري — اتركه فارغاً للسؤال الشفوي المباشر):
                    </label>
                    <input
                      type="text"
                      value={qqPrompt}
                      onChange={(e) => setQqPrompt(e.target.value)}
                      placeholder="اكتب السؤال هنا أو اتركه فارغاً للسؤال الشفوي..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  {qqType === 'choices' && (
                    <div className="grid grid-cols-2 gap-2">
                      {qqOptions.map((opt, idx) => (
                        <input
                          key={idx}
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const next = [...qqOptions];
                            next[idx] = e.target.value;
                            setQqOptions(next);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                        />
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-xl px-3 py-2 text-xs">
                    <span className="font-bold text-amber-900 dark:text-amber-300">نجوم الإجابة الصحيحة:</span>
                    <div className="flex items-center gap-1">
                      {[5, 10, 15, 20].map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setQqPointsReward(p)}
                          className={`px-2 py-0.5 rounded-lg font-black cursor-pointer ${
                            qqPointsReward === p ? 'bg-amber-500 text-slate-950' : 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          +{p}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={qqBusy}
                    onClick={() => launchQuickPoll(qqType)}
                    className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                  >
                    <Zap className="w-4 h-4 text-amber-300" />
                    <span>إطلاق السؤال السريع للطلاب الآن 🚀</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                    <div className="flex items-center justify-between text-xs font-black text-indigo-800 dark:text-indigo-200 mb-1">
                      <span>{liveQqState.revealed ? 'تم كشف الإجابة ✅' : liveQqState.closed ? 'التصويت مغلق 🔒' : 'التصويت مفتوح الآن 🟢'}</span>
                      <span>{answersArr.length} إجابة مستلمة</span>
                    </div>
                    <div className="text-sm font-black text-slate-900 dark:text-white">
                      {liveQqState.questionText}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {(liveQqState.options || []).map((opt: any) => {
                      const cnt = answersArr.filter((a: any) => String(a.answer).toLowerCase() === String(opt.key).toLowerCase()).length;
                      const isWin = liveQqState.revealed && String(liveQqState.correctAnswer).toLowerCase() === String(opt.key).toLowerCase();
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          disabled={qqBusy}
                          onClick={() => revealQuickPoll(opt.key)}
                          className={`p-3 rounded-2xl border-2 text-right font-black text-xs cursor-pointer transition-all ${
                            isWin
                              ? 'bg-emerald-600 text-white border-emerald-400 shadow-md'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate">{opt.label}</span>
                            <span className="px-2 py-0.5 rounded-full bg-indigo-600/15 text-indigo-700 dark:text-indigo-300 font-mono">
                              {cnt}
                            </span>
                          </div>
                          {!liveQqState.revealed && (
                            <div className="text-[10px] opacity-70 mt-1">اضغط لاعتمادها كإجابة صحيحة وكشف النتيجة</div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    {!liveQqState.closed && !liveQqState.revealed && (
                      <button
                        type="button"
                        disabled={qqBusy}
                        onClick={closeQuickPoll}
                        className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                      >
                        قفل التصويت 🔒
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={qqBusy}
                      onClick={clearQuickPoll}
                      className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs cursor-pointer"
                    >
                      إنهاء السؤال وإخفاؤه
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ---------------------------------------------------- */}
      {/* POPUP MODAL: RANDOM STUDENT PICKER */}
      {/* ---------------------------------------------------- */}
      {activeTool === 'picker' && (
        <div className="fixed inset-0 z-[100075] bg-black/30 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 dir-rtl">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 rounded-3xl shadow-2xl text-slate-900 dark:text-white max-w-md w-full space-y-4 relative text-center">
            <button
              onClick={() => setActiveTool('none')}
              className="absolute top-4 left-4 text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="inline-flex p-3 bg-sky-100 dark:bg-sky-500/20 text-sky-600 dark:text-sky-400 rounded-2xl">
              <UserCheck className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">مُنتخِب الطلاب العشوائي (Per-Branch)</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">اختيار طالب عشوائي من طلاب الفرع الحاضرين بالمعمل حالياً</p>

            <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/80 px-3 py-2 rounded-2xl border border-slate-200 dark:border-slate-700/70 text-xs">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-bold">
                <Users className="w-4 h-4 text-sky-500" />
                <span>طلاب الفرع الحاضرين: <strong className="text-emerald-600 dark:text-emerald-400">{liveStudents.length}</strong></span>
              </div>
              <button
                onClick={() => syncBranchStudents(activeBranchId)}
                disabled={isSyncingStudents}
                className="px-2.5 py-1 bg-sky-100 dark:bg-sky-500/20 hover:bg-sky-200 dark:hover:bg-sky-500/30 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-500/40 rounded-xl font-bold flex items-center gap-1.5 transition-all text-[11px]"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${isSyncingStudents ? 'animate-spin' : ''}`} />
                <span>مزامنة الطلاب 🔄</span>
              </button>
            </div>

            <div className="p-6 bg-slate-50 dark:bg-slate-950/70 rounded-2xl border border-slate-200 dark:border-slate-800 min-h-[100px] flex items-center justify-center">
              {pickingStudent ? (
                <div className="text-2xl font-black text-amber-500 animate-pulse">
                  {selectedStudentResult || 'جاري الاختيار العشوائي...'}
                </div>
              ) : selectedStudentResult ? (
                <div>
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold block mb-1">وقع الاختيار الفائز على:</span>
                  <span className="text-xl font-extrabold text-slate-900 dark:text-white">{selectedStudentResult}</span>
                </div>
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">اضغط على زر الاختيار لبدء السحب العشوائي بين طلاب المعمل</span>
              )}
            </div>

            <button
              onClick={handlePickRandomStudent}
              disabled={pickingStudent || liveStudents.length === 0}
              className="w-full py-3 bg-sky-600 hover:bg-sky-500 text-white font-extrabold rounded-2xl shadow-lg transition-all disabled:opacity-50"
            >
              {pickingStudent ? 'جاري السحب... 🎲' : 'اختيار طالب عشوائي الآن 🎯'}
            </button>
          </div>
        </div>
      )}

      {/* POPUP MODAL: QUICK CLASSROOM / GROUP SWITCHER ("فصل") */}
      {activeTool === 'class_switcher' && !isStudentMode && (
        <div className="fixed inset-0 z-[100080] bg-slate-900/55 dark:bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 dir-rtl" onClick={() => setActiveTool('none')}>
          <div
            className="bg-white/92 dark:bg-slate-900/92 backdrop-blur-2xl border border-white/80 dark:border-white/15 p-5 rounded-3xl shadow-2xl text-slate-900 dark:text-white max-w-md w-full space-y-3.5 relative max-h-[84vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveTool('none')}
              className="absolute top-4 left-4 text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="w-10 h-10 rounded-2xl bg-cyan-100 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black">تبديل الفصل / المجموعة النشطة</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[270px]">
                  {activeDetectedGroupName || 'اختر المجموعة لإدارة النجوم والحضور مباشرة'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedGroupId('auto');
                  syncBranchStudents(activeBranchId, true, false, 'auto');
                  setActiveTool('none');
                  showToast('تم تفعيل الكشف التلقائي للمجموعة حسب التوقيت الآن 🕒', 'success');
                }}
                className={`py-2 px-3 rounded-xl text-xs font-black border cursor-pointer transition-all ${
                  selectedGroupId === 'auto'
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-md'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                🕒 المجموعة الآن تلقائياً
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedGroupId('all');
                  syncBranchStudents(activeBranchId, true, false, 'all');
                  setActiveTool('none');
                  showToast('تم عرض جميع طلاب الفرع 👥', 'info');
                }}
                className={`py-2 px-3 rounded-xl text-xs font-black border cursor-pointer transition-all ${
                  selectedGroupId === 'all'
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                👥 كل مجموعات الفرع
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {buildStructuredGroupOptgroups(availableGroups, courses || []).map((sec) => (
                <div key={sec.key} className="space-y-1">
                  <div className="text-[11px] font-black text-slate-500 dark:text-slate-400 px-1 pt-1">
                    {sec.label}
                  </div>
                  {sec.groups.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        setSelectedGroupId(g.id);
                        syncBranchStudents(activeBranchId, true, false, g.id);
                        setActiveTool('none');
                        showToast(`تم التحويل إلى مجموعة: ${g.name}`, 'success');
                      }}
                      className={`w-full text-right px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-all ${
                        selectedGroupId === g.id
                          ? 'bg-cyan-600 text-white border-cyan-500 shadow-sm'
                          : 'bg-slate-50/80 dark:bg-slate-800/70 hover:bg-cyan-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200/80 dark:border-slate-700'
                      }`}
                    >
                      <span className="truncate">{g.name}</span>
                      {g.startTime && (
                        <span className={`text-[10px] font-mono shrink-0 ${selectedGroupId === g.id ? 'text-cyan-100' : 'text-slate-500 dark:text-slate-400'}`}>
                          {g.startTime}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {!isStudentMode && (
        <>
          <SmartFortuneWheelModal
            isOpen={activeTool === 'wheel'}
            onClose={() => setActiveTool('none')}
            activeBranchId={activeBranchId}
            selectedGroupId={selectedGroupId !== 'all' ? selectedGroupId : 'auto'}
          />
          <FloatingPointsModal isOpen={isFloatingPointsOpen} onClose={() => setIsFloatingPointsOpen(false)} />
          <SmartSpeakerModal
            isOpen={isSmartSpeakerOpen}
            onClose={() => setIsSmartSpeakerOpen(false)}
            activeSessionId={activeSessionId}
          />
          <TeacherLabCommandHubModal
            isOpen={isLabCommandHubOpen}
            onClose={() => setIsLabCommandHubOpen(false)}
            activeBranchId={activeBranchId}
            onToast={showToast}
          />
        </>
      )}

      <CelebrationBalloonsOverlay
        isActive={celebrationOverlay.active}
        title={celebrationOverlay.title}
        pointsBadge={celebrationOverlay.pointsBadge}
        subtitle={celebrationOverlay.subtitle}
        onComplete={() => setCelebrationOverlay(prev => ({ ...prev, active: false }))}
      />
    </>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(overlayContent, document.body);
  }
  return overlayContent;
};
