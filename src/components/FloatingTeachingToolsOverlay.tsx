import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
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
import { PopoutPortal } from './PopoutPortal';
import { CelebrationBalloonsOverlay } from './CelebrationBalloonsOverlay';
import { LogoUpdateProgressRing } from './LogoUpdateProgressRing';
import { TeacherLabCommandHubModal } from './lab/TeacherLabCommandHubModal';
import { getResolvedTraineePhoto, handleTraineePhotoError } from '../utils/centerLogo';
import {
  DrawPoint,
  HIGHLIGHTER_COLORS,
  detectAndSnapShape,
  drawRecognizedShape,
  renderSmoothStroke
} from '../utils/smartDrawEngine';
import { captureViewportForMagnifier } from '../utils/magnifierSnapshot';

interface FloatingTeachingToolsOverlayProps {
  activeSessionId?: string;
  onNavigateToView?: (view: string) => void;
  portalMode?: 'trainer' | 'student';
}

const ConditionalPopoutWrapper: React.FC<{ isPoppedOut: boolean; onClose: () => void; children: React.ReactNode }> = ({ isPoppedOut, onClose, children }) => {
  return (
    <>
      {isPoppedOut && (
        <PopoutPortal isOpen={isPoppedOut} onClose={onClose}>
          <div className="w-full h-full relative flex flex-col items-center justify-center overflow-hidden dir-rtl select-none">
            <div className="absolute top-2.5 inset-x-3 flex items-center justify-between gap-2 z-20">
              <span className="text-[11px] font-black text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>أدوات النجاح العائمة</span>
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-[11px] transition-colors cursor-pointer shadow"
              >
                استعادة ↙️
              </button>
            </div>
            <div className="w-full flex-1 relative flex items-center justify-center pt-5">
              {children}
            </div>
          </div>
        </PopoutPortal>
      )}
      {isPoppedOut ? (
        <div
          data-no-autofit="true"
          className="fixed bottom-4 right-4 z-[250] bg-white/95 dark:bg-slate-900/95 border border-indigo-400/60 px-3 py-2 rounded-2xl shadow-xl flex items-center gap-2.5 text-slate-900 dark:text-white text-xs dir-rtl"
        >
          <div className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
          <span className="font-bold">الأدوات العائمة بالخارج ↗️</span>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-[11px] transition-colors cursor-pointer shadow"
          >
            استعادة ↙️
          </button>
        </div>
      ) : (
        children
      )}
    </>
  );
};

export const FloatingTeachingToolsOverlay: React.FC<FloatingTeachingToolsOverlayProps> = ({
  activeSessionId,
  onNavigateToView,
  portalMode = 'trainer'
}) => {
  const isStudentMode = portalMode === 'student';
  const posStorageKey = isStudentMode ? 'nagah_student_orb_pos' : 'nagah_teaching_orb_pos';
  const { activeBranchId, branches, showToast, refreshKey } = useCenter();

  // Smart Speaker & Teacher Lab Hub Modal State
  const [isSmartSpeakerOpen, setIsSmartSpeakerOpen] = useState(false);
  const [isFloatingPointsOpen, setIsFloatingPointsOpen] = useState(false);
  const [isLabCommandHubOpen, setIsLabCommandHubOpen] = useState(false);

  // Floating Bar Expansion & Position
  const [isPoppedOut, setIsPoppedOut] = useState(false);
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
  const [position, setPosition] = useState<{ x: number; y: number }>(() => {
    try {
      const saved = localStorage.getItem(posStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          return {
            x: Math.max(8, Math.min(window.innerWidth - 60, parsed.x)),
            y: Math.max(72, Math.min(window.innerHeight - 80, parsed.y))
          };
        }
      }
    } catch (e) {}
    if (typeof window !== 'undefined') {
      return { x: Math.max(14, window.innerWidth - 76), y: Math.max(110, Math.round(window.innerHeight * 0.34)) };
    }
    return { x: 1100, y: 240 };
  });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; posX: number; posY: number }>({ startX: 0, startY: 0, posX: 20, posY: 100 });
  const positionRef = useRef(position);
  positionRef.current = position;

  // Active Tool Mode
  const [activeTool, setActiveTool] = useState<string>('none');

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
  const [autoShapeEnabled, setAutoShapeEnabled] = useState<boolean>(true);
  const [drawSize, setDrawSize] = useState<number>(4);
  const [isDrawing, setIsDrawing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const activeStrokePointsRef = useRef<DrawPoint[]>([]);
  const strokeSnapshotRef = useRef<ImageData | null>(null);
  const selectedHighlighter = HIGHLIGHTER_COLORS.find(h => h.id === highlighterColorId) || HIGHLIGHTER_COLORS[0];

  // Laser Pointer State & Smooth Fading Particle Trail
  const [laserPos, setLaserPos] = useState<{ x: number; y: number }>({ x: -100, y: -100 });
  const [laserTrail, setLaserTrail] = useState<Array<{ id: number; x: number; y: number }>>([]);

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

  // Quick Question State
  const [qqPrompt, setQqPrompt] = useState('ما المفهوم الأساسي للـ State في React؟');
  const [qqOptions, setQqOptions] = useState<string[]>(['مخزن القيمة المحلي', 'دالة رسم الواجهة', 'مسار الربط بالسيرفر', 'ملف CSS']);
  const [qqCorrectIdx, setQqCorrectIdx] = useState<number>(0);
  const [qqTimer, setQqTimer] = useState<number>(30);
  const [qqIsActive, setQqIsActive] = useState(false);

  // Points Award State
  const [selectedTraineeForPoints, setSelectedTraineeForPoints] = useState<string>('');
  const [pointsAmount, setPointsAmount] = useState<number>(10);
  const [pointsReason, setPointsReason] = useState<string>('إجابة ممتازة وتسريع الكود');
  const [selectedPointStudentIds, setSelectedPointStudentIds] = useState<string[]>([]);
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
      const todayStr = new Date().toISOString().split('T')[0];
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      const currentTimeNum = currentHour * 60 + currentMinute;
      const dayNames = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
      const todayDayName = dayNames[now.getDay()];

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

      // Branch filter
      let branchTrainees = safeTrainees;
      if (bId && bId !== 'all') {
        branchTrainees = safeTrainees.filter(t => !t.branchId || t.branchId === bId || t.branchId === 'branch-1' || t.branchId === 'branch-2');
      }

      // Determine active group if auto
      let effectiveGroupId = currentGId;
      if (currentGId === 'auto') {
        // Find group that matches current time
        const matchingGroup = safeGroups.find(g => {
          if (!g.days || !g.startTime) return false;
          const daysArray = Array.isArray(g.days) ? g.days : (typeof g.days === 'string' ? g.days.split(',') : []);
          const isDayMatch = daysArray.some((d: string) => d.includes(todayDayName) || todayDayName.includes(d.trim()));
          
          if (isDayMatch && g.startTime && g.endTime) {
            const [sh, sm] = g.startTime.split(':').map(Number);
            const [eh, em] = g.endTime.split(':').map(Number);
            const sNum = (sh || 0) * 60 + (sm || 0);
            const eNum = (eh || 0) * 60 + (em || 0);
            return currentTimeNum >= sNum - 15 && currentTimeNum <= eNum + 15;
          }
          return false;
        });

        if (matchingGroup) {
          effectiveGroupId = matchingGroup.id;
          setActiveDetectedGroupName(`المجموعة الحالية: ${matchingGroup.name} (${matchingGroup.startTime || ''} - ${matchingGroup.endTime || ''})`);
        } else {
          effectiveGroupId = 'all';
          setActiveDetectedGroupName('جميع الحاضرين بالمعمل');
        }
      } else if (currentGId !== 'all') {
        const selectedG = safeGroups.find(g => g.id === currentGId);
        setActiveDetectedGroupName(selectedG ? `المجموعة: ${selectedG.name}` : '');
      } else {
        setActiveDetectedGroupName('جميع المجموعات');
      }

      // Filter trainees by group if a group is active
      let groupFilteredTrainees = branchTrainees;
      if (effectiveGroupId && effectiveGroupId !== 'all') {
        groupFilteredTrainees = branchTrainees.filter(t => t.groupId === effectiveGroupId);
      }

      // Map attendance and device state for each trainee
      const enrichedTrainees = groupFilteredTrainees.map(t => {
        const att = safeAttendance.find(a => a.traineeId === t.id);
        const dev = safeDevices.find(d => d.isOnline && ((d as any).currentTraineeId === t.id || d.currentTraineeName === t.fullName || (d as any).currentTraineeCode === t.code));
        
        let status: 'present' | 'absent' | 'late' | 'excused' = 'absent';
        if (att) {
          status = (att.status as any) || 'present';
        } else if (dev) {
          status = 'present';
        }

        return {
          ...t,
          attendanceStatus: status,
          isDeviceOnline: !!dev,
          onlineDeviceId: dev?.name || dev?.deviceId || ''
        };
      });

      // Filter present/active trainees for quick selector
      const presentTraineesList = enrichedTrainees.filter(t => t.attendanceStatus === 'present' || t.attendanceStatus === 'late' || t.isDeviceOnline);

      // If group is selected, show all students of the group so teacher can mark attendance and award points
      const displayTrainees = effectiveGroupId !== 'all' ? enrichedTrainees : presentTraineesList;

      const formattedList = displayTrainees.map(t => `${t.code || t.id} - ${t.fullName}`);
      setLiveStudents(formattedList);
      setRawTrainees(displayTrainees);
      setSelectedPointStudentIds(prev => {
        if (prev.length === 0 || forceRefresh) {
          const presentIds = displayTrainees.filter(t => t.attendanceStatus === 'present' || t.isDeviceOnline).map(t => t.id);
          return presentIds.length > 0 ? presentIds : displayTrainees.map(t => t.id);
        }
        return prev;
      });

      if (formattedList.length > 0) {
        setSelectedTraineeForPoints(formattedList[0]);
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

  // Initialize Canvas for Drawing Overlay
  useEffect(() => {
    if (activeTool === 'pen' || activeTool === 'highlighter') {
      const handleResize = () => {
        if (canvasRef.current) {
          canvasRef.current.width = window.innerWidth;
          canvasRef.current.height = window.innerHeight;
        }
      };
      handleResize();
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, [activeTool]);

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

    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefresh = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        refreshLensSnapshot();
      }, 180);
    };

    const handleUnderlyingClick = (e: MouseEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest?.('[data-magnifier-ignore="true"]')) return;
      scheduleRefresh();
    };

    window.addEventListener('resize', scheduleRefresh);
    window.addEventListener('click', handleUnderlyingClick, true);
    return () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      window.removeEventListener('resize', scheduleRefresh);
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
    renderSmoothStroke(
      ctx,
      activeStrokePointsRef.current,
      isHL ? selectedHighlighter.rgba : drawColor,
      isHL ? Math.max(20, drawSize * 5) : drawSize,
      isHL
    );
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const ctx = ctxRef.current;
    const pts = activeStrokePointsRef.current;

    if (ctx && autoShapeEnabled && activeTool === 'pen' && pts.length >= 6 && strokeSnapshotRef.current) {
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

  // Quick Points Award (ClassPoint style)
  const handleAwardPoints = async (toAllPresent: boolean = false) => {
    try {
      let targetTrainees = toAllPresent
        ? rawTrainees.filter(t => t.attendanceStatus === 'present' || t.attendanceStatus === 'late' || t.isDeviceOnline)
        : rawTrainees.filter(t => selectedPointStudentIds.includes(t.id));

      if (targetTrainees.length === 0 && rawTrainees.length > 0) {
        targetTrainees = rawTrainees;
      }

      if (targetTrainees.length === 0) {
        showToast('الرجاء اختيار طالب واحد على الأقل لمنح النقاط', 'warning');
        return;
      }

      await api.addPoints({
        traineeIds: targetTrainees.map(t => t.id || t.code),
        points: pointsAmount,
        reason: pointsReason || 'مشاركة متميزة وتفاعل بالمعمل'
      });

      if (pointsAmount > 0) {
        audioService.playCoinSound();
        audioService.playCelebrationCheer();
        setCelebrationOverlay({
          active: true,
          title: `🎉 إسناد +${pointsAmount} ⭐ بنجاح!`,
          pointsBadge: `+${pointsAmount} نقطة تميز`,
          subtitle: `${targetTrainees.length} طالب بالمجموعة (${pointsReason || 'تفاعل متميز'})`
        });
      } else {
        audioService.playBuzzerSound();
      }

      const signText = pointsAmount >= 0 ? `+${pointsAmount}` : `${pointsAmount}`;
      showToast(`تم إسناد ${signText} نقطة تميز بنجاح لـ ${targetTrainees.length} طالب بالمجموعة ⭐🎉`, 'success');
      setActiveTool('none');
    } catch (e) {
      showToast('خطأ أثناء إسناد النقاط', 'error');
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
      try {
        localStorage.setItem(posStorageKey, JSON.stringify(positionRef.current));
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
  }, [isDragging, posStorageKey]);

  // Window Resize Clamping for Orb Position Boundaries
  useEffect(() => {
    const handleWindowResize = () => {
      setPosition(prev => ({
        x: Math.max(0, Math.min(window.innerWidth - 60, prev.x)),
        y: Math.max(0, Math.min(window.innerHeight - 60, prev.y))
      }));
    };
    window.addEventListener('resize', handleWindowResize);
    return () => window.removeEventListener('resize', handleWindowResize);
  }, []);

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
      if (!isPinned && !isPoppedOut) setIsIsOpen(false);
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
      if (!isPinned && !isPoppedOut) setIsIsOpen(false);
      return;
    }

    if (toolId === 'popout') {
      const desktopBridge = typeof window !== 'undefined' ? (window as any).nagahDesktop : null;
      const agentBridge = typeof window !== 'undefined' ? (window as any).nagahLabAgent : null;
      try {
        window.parent?.postMessage({ source: 'nagah-orb', action: 'set_role', role: portalMode }, '*');
      } catch {}
      if (desktopBridge?.minimizeToFloatingToolbar) {
        desktopBridge.minimizeToFloatingToolbar();
        showToast('تم تثبيت الشريط العائم فوق سطح المكتب وتصغير المنصة ↗️', 'success');
        audioService.playChime([700, 900]);
        if (!isPinned) setIsIsOpen(false);
        return;
      }
      if (desktopBridge?.showFloatingToolbar) {
        desktopBridge.showFloatingToolbar();
        desktopBridge.minimizeWindow?.();
        showToast('تم تثبيت الشريط العائم فوق سطح المكتب ↗️', 'success');
        audioService.playChime([700, 900]);
        if (!isPinned) setIsIsOpen(false);
        return;
      }
      if (agentBridge?.minimizeToBubble) {
        agentBridge.minimizeToBubble({ hideBubble: false });
        showToast('تم تثبيت الشريط العائم فوق سطح المكتب ↗️', 'success');
        audioService.playChime([700, 900]);
        if (!isPinned) setIsIsOpen(false);
        return;
      }
      const nextPopped = !isPoppedOut;
      setIsPoppedOut(nextPopped);
      if (nextPopped) setIsIsOpen(true);
      showToast(nextPopped ? 'تم فتح الأدوات العائمة في نافذة مستقلة ↗️' : 'تمت استعادة الأدوات للمنصة ↙️', 'info');
      audioService.playChime([700, 900]);
      return;
    }

    if (!isStudentMode && toolId === 'points') {
      setActiveTool(prev => prev === 'points' ? 'none' : 'points');
      setIsFloatingPointsOpen(true);
      audioService.playChime([700, 900]);
      showToast('جاري فتح لوحة منح وإسناد النقاط المباشرة للطلاب ⭐️', 'info');
      if (!isPinned && !isPoppedOut) setIsIsOpen(false);
      return;
    }
    if (!isStudentMode && toolId === 'smart_speaker') {
      setIsSmartSpeakerOpen(true);
      audioService.playChime([520, 680, 850]);
      showToast('جاري فتح مكبر الصوت الذكي وعازل الضوضاء 📢🎙️', 'info');
      if (!isPinned && !isPoppedOut) setIsIsOpen(false);
      return;
    }
    if (!isStudentMode && toolId === 'lab_hub') {
      setIsLabCommandHubOpen(true);
      audioService.playChime([620, 880]);
      showToast('جاري فتح غرفة قيادة المعمل والتحكم المباشر بأجهزة الطلاب 🖥️', 'info');
      if (!isPinned && !isPoppedOut) setIsIsOpen(false);
      return;
    }

    if (toolId === 'clear') {
      clearCanvasOverlay();
      audioService.playChime([600, 800]);
      showToast('تم مسح رسم الشاشة بالكامل 🧹', 'info');
      return;
    }
    if (!isStudentMode && toolId === 'picker') {
      handlePickRandomStudent();
      audioService.playChime([600, 800]);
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
      } else if (toolId === 'screen_zoom') {
        try {
          const bridge = (window as any).nagahLabAgent;
          if (desktopBridge?.setOverlayMode) {
            desktopBridge.showFloatingToolbar?.();
            desktopBridge.setOverlayMode('magnifier');
          } else if (bridge && typeof bridge.openMagnifier === 'function') {
            bridge.openMagnifier();
          } else {
            setActiveTool('lens');
          }
        } catch (e) {}
        showToast('تم تفعيل العدسة المكبرة — لف البكرة للتكبير فوق المحتوى 🔍', 'success');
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

    if (!isPinned && !isPoppedOut) {
      setIsIsOpen(false);
    }
  };

  // Adaptive Edge-Aware Radial Position Calculator (full 360 ring when popped out or centered)
  const getAdaptiveToolPosition = (idx: number, total: number, orbX: number, orbY: number) => {
    if (isPoppedOut) {
      const radius = 92;
      const step = 360 / Math.max(1, total);
      const angleRad = ((-90 + idx * step) * Math.PI) / 180;
      return {
        x: Math.round(Math.cos(angleRad) * radius),
        y: Math.round(Math.sin(angleRad) * radius)
      };
    }

    const isMobile = window.innerWidth < 640;
    const radius = isMobile ? 72 : 92;
    const isNearLeft = orbX < 110;
    const isNearRight = orbX > window.innerWidth - 110;
    const isNearTop = orbY < 110;
    const isNearBottom = orbY > window.innerHeight - 110;

    let startAngle = -90;
    let sweepAngle = 360;

    if (isNearLeft && isNearTop) {
      startAngle = 10; sweepAngle = 80;
    } else if (isNearRight && isNearTop) {
      startAngle = 100; sweepAngle = 80;
    } else if (isNearLeft && isNearBottom) {
      startAngle = -80; sweepAngle = 80;
    } else if (isNearRight && isNearBottom) {
      startAngle = -170; sweepAngle = 80;
    } else if (isNearLeft) {
      startAngle = -70; sweepAngle = 140;
    } else if (isNearRight) {
      startAngle = 110; sweepAngle = 140;
    } else if (isNearTop) {
      startAngle = 20; sweepAngle = 140;
    } else if (isNearBottom) {
      startAngle = -160; sweepAngle = 140;
    }

    const step = sweepAngle === 360 ? (360 / total) : (sweepAngle / Math.max(1, total - 1));
    const currentAngleDeg = startAngle + idx * step;
    const angleRad = (currentAngleDeg * Math.PI) / 180;

    return {
      x: Math.round(Math.cos(angleRad) * radius),
      y: Math.round(Math.sin(angleRad) * radius)
    };
  };

  const TOOLS_REGISTRY = useMemo(() => {
    if (isStudentMode) {
      return [
        { id: 'pen', label: 'قلم 🖊️', category: 'حل ورسم', shortcut: 'Alt+P', icon: PenTool, textColor: 'text-red-400 group-hover:text-red-300' },
        { id: 'highlighter', label: 'هايلايتر 🖍️', category: 'تحديد', shortcut: 'Alt+H', icon: Highlighter, textColor: 'text-amber-400 group-hover:text-amber-300' },
        { id: 'laser', label: 'مؤشر 🔴', category: 'متابعة', shortcut: 'Alt+L', icon: Radio, textColor: 'text-red-500 group-hover:text-red-400' },
        { id: 'lens', label: 'عدسة 🔎', category: 'تكبير', shortcut: 'Alt+M', icon: Search, textColor: 'text-blue-400 group-hover:text-blue-300' },
        { id: 'focus', label: 'تركيز 🎯', category: 'تركيز', shortcut: 'Alt+F', icon: Target, textColor: 'text-purple-400 group-hover:text-purple-300' },
        { id: 'whiteboard', label: 'سبورة/مسودة ⬜', category: 'حل', shortcut: 'Alt+W', icon: Square, textColor: 'text-indigo-400 group-hover:text-indigo-300' },
        { id: 'timer', label: 'مؤقت ⏱️', category: 'تنظيم', shortcut: 'Alt+T', icon: Clock, textColor: 'text-emerald-400 group-hover:text-emerald-300' },
        { id: 'raise_hand', label: studentHandRaised ? 'إنزال اليد' : 'رفع اليد ✋', category: 'تفاعل', shortcut: '', icon: Hand, textColor: studentHandRaised ? 'text-amber-300' : 'text-amber-400 group-hover:text-amber-300' },
        { id: 'fullscreen', label: 'ملء الشاشة ⛶', category: 'عرض', shortcut: '', icon: Maximize2, textColor: 'text-emerald-400 group-hover:text-emerald-300' },
        { id: 'popout', label: isPoppedOut ? 'استعادة' : 'فصل ↗️', category: 'أدوات', shortcut: '', icon: isPoppedOut ? Minimize2 : ExternalLink, textColor: 'text-indigo-400 group-hover:text-indigo-300' },
        { id: 'clear', label: 'مسح 🧹', category: 'أدوات', shortcut: '', icon: Trash2, textColor: 'text-rose-400 group-hover:text-rose-300' }
      ];
    }
    return [
      { id: 'lab_hub', label: 'المعمل 🖥️', category: 'تحكم', shortcut: 'Alt+C', icon: Monitor, textColor: 'text-emerald-300 group-hover:text-emerald-200' },
      { id: 'points', label: 'نقاط ⭐️', category: 'تفاعل', shortcut: 'Alt+A', icon: Star, textColor: 'text-amber-400 group-hover:text-amber-300' },
      { id: 'smart_speaker', label: 'صوت 📢', category: 'أدوات', shortcut: 'Alt+S', icon: Volume2, textColor: 'text-emerald-400 group-hover:text-emerald-300' },
      { id: 'pen', label: 'قلم 🖊️', category: 'رسم', shortcut: 'Alt+P', icon: PenTool, textColor: 'text-red-400 group-hover:text-red-300' },
      { id: 'highlighter', label: 'هايلايتر 🖍️', category: 'رسم', shortcut: 'Alt+H', icon: Highlighter, textColor: 'text-amber-400 group-hover:text-amber-300' },
      { id: 'laser', label: 'ليزر 🔴', category: 'تركيز', shortcut: 'Alt+L', icon: Radio, textColor: 'text-red-500 group-hover:text-red-400' },
      { id: 'screen_zoom', label: 'زوم شاشة 🔍', category: 'سطح المكتب', shortcut: 'Alt+Z', icon: Maximize2, textColor: 'text-emerald-500 group-hover:text-emerald-400' },
      { id: 'lens', label: 'عدسة 🔎', category: 'تركيز', shortcut: 'Alt+M', icon: Search, textColor: 'text-blue-400 group-hover:text-blue-300' },
      { id: 'focus', label: 'تركيز 🎯', category: 'تركيز', shortcut: 'Alt+F', icon: Target, textColor: 'text-purple-400 group-hover:text-purple-300' },
      { id: 'whiteboard', label: 'سبورة بيضاء ⬜', category: 'سبورة', shortcut: 'Alt+W', icon: Square, textColor: 'text-indigo-400 group-hover:text-indigo-300' },
      { id: 'timer', label: 'مؤقت ⏱️', category: 'تفاعل', shortcut: 'Alt+T', icon: Clock, textColor: 'text-emerald-400 group-hover:text-emerald-300' },
      { id: 'wheel', label: 'عجلة 🎡', category: 'تفاعل', shortcut: 'Alt+R', icon: RotateCw, textColor: 'text-yellow-400 group-hover:text-yellow-300' },
      { id: 'picker', label: 'طالب 👥', category: 'تفاعل', shortcut: '', icon: UserCheck, textColor: 'text-sky-400 group-hover:text-sky-300' },
      { id: 'popout', label: isPoppedOut ? 'استعادة' : 'فصل', category: 'أدوات', shortcut: '', icon: isPoppedOut ? Minimize2 : ExternalLink, textColor: 'text-indigo-400 group-hover:text-indigo-300' },
      { id: 'clear', label: 'مسح 🧹', category: 'أدوات', shortcut: '', icon: Trash2, textColor: 'text-rose-400 group-hover:text-rose-300' }
    ];
  }, [isStudentMode, isPoppedOut, studentHandRaised]);

  return (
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
            className="fixed inset-0 z-[9990] cursor-crosshair touch-none"
            style={{
              pointerEvents: 'auto',
              mixBlendMode: activeTool === 'highlighter' ? 'multiply' : 'normal'
            }}
          />

          {/* Compact Bottom Annotation Dock (Pen, Translucent Highlighter Colors, Auto-Shape, White Smartboard) */}
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[9996] dir-rtl bg-slate-900/95 backdrop-blur-md text-white px-3 py-2 rounded-2xl border border-slate-700 shadow-2xl flex items-center gap-2 max-w-[96vw] flex-wrap justify-center">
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

            {activeTool === 'pen' && (
              <button
                type="button"
                onClick={() => setAutoShapeEnabled(prev => !prev)}
                className={`px-2 py-1.5 rounded-xl text-[10px] font-bold cursor-pointer ${autoShapeEnabled ? 'bg-violet-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                title="تحويل الخط والدائرة والمثلث والمربع تلقائياً"
              >
                {autoShapeEnabled ? '✨ أشكال ذكية' : 'رسم حر'}
              </button>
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
      {/* OVERLAY 2: Laser Pointer Effect with Smooth Particle Trail */}
      {/* ---------------------------------------------------- */}
      {activeTool === 'laser' && (
        <>
          {laserTrail.map((point, index) => {
            const opacity = (laserTrail.length - index) / laserTrail.length;
            const size = Math.max(4, 20 * opacity);
            return (
              <div
                key={point.id}
                className="fixed z-[9994] pointer-events-none transform -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500 transition-opacity duration-300"
                style={{
                  left: point.x,
                  top: point.y,
                  width: `${size}px`,
                  height: `${size}px`,
                  opacity: opacity * 0.5,
                  boxShadow: '0 0 10px #ef4444'
                }}
              />
            );
          })}
          <div
            className="fixed z-[9995] pointer-events-none transition-none transform -translate-x-1/2 -translate-y-1/2"
            style={{ left: laserPos.x, top: laserPos.y }}
          >
            <div className="w-8 h-8 rounded-full bg-red-500/30 animate-ping absolute -inset-1" />
            <div className="w-6 h-6 rounded-full bg-red-600 shadow-[0_0_20px_#ef4444] border-2 border-white flex items-center justify-center">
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
            className="fixed z-[9995] pointer-events-none rounded-full border-4 border-amber-400 overflow-hidden"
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
          className="fixed inset-0 z-[9980] pointer-events-auto bg-black/80 transition-all duration-75"
          style={{
            clipPath:
              focusShape === 'circle'
                ? `circle(${focusRadius}px at ${focusCenter.x}px ${focusCenter.y}px)`
                : `polygon(0% 0%, 0% 100%, ${focusCenter.x - focusRadius}px 100%, ${focusCenter.x - focusRadius}px ${focusCenter.y - focusRadius / 2}px, ${focusCenter.x + focusRadius}px ${focusCenter.y - focusRadius / 2}px, ${focusCenter.x + focusRadius}px ${focusCenter.y + focusRadius / 2}px, ${focusCenter.x - focusRadius}px ${focusCenter.y + focusRadius / 2}px, ${focusCenter.x - focusRadius}px 100%, 100% 100%, 100% 0%)`
          }}
        >
          {/* Controls Overlay Bar for Focus Mode */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-slate-900/90 text-white px-4 py-2 rounded-2xl border border-slate-700 flex items-center gap-4 text-xs z-[9999] pointer-events-auto shadow-2xl">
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
      <ConditionalPopoutWrapper isPoppedOut={isPoppedOut} onClose={() => setIsPoppedOut(false)}>
      <div
        data-magnifier-ignore="true"
        className={`${
          isPoppedOut
            ? 'relative flex items-center justify-center dir-rtl select-none touch-none'
            : `block fixed z-[250] dir-rtl select-none touch-none max-w-full ${isDragging ? 'transition-none' : 'transition-all duration-200'}`
        }`}
        style={
          isPoppedOut
            ? undefined
            : {
                left: `${Math.max(8, Math.min(position.x, window.innerWidth - 54))}px`,
                top: `${Math.max(window.innerWidth < 640 ? 68 : 68, Math.min(position.y, window.innerHeight - (window.innerWidth < 640 ? 84 : 76)))}px`
              }
        }
      >
        <div className="relative flex flex-col items-center justify-center">
          {/* Student Infographic Golden Stars Badge above the orb */}
          {isStudentMode && orbStudentBadge && (
            <div
              className="mb-1 px-2 py-0.5 rounded-full bg-gradient-to-l from-amber-500 via-yellow-400 to-amber-500 text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.65)] border border-white/80 flex items-center gap-1 pointer-events-none"
              title={`رصيد نجومك: ${orbStudentBadge.stars}`}
            >
              <Star className="w-2.5 h-2.5 fill-slate-950 text-slate-950 shrink-0" />
              <span className="text-[11px] font-black tabular-nums leading-none">{orbStudentBadge.stars}</span>
            </div>
          )}

          <div className="relative flex items-center justify-center">
            {isStudentMode && (
              <svg
                className="absolute -inset-2.5 w-[72px] h-[72px] pointer-events-none animate-[spin_9s_linear_infinite]"
                viewBox="0 0 80 80"
              >
                <defs>
                  <linearGradient id="nagahOverlayGoldOrbit" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fde047" stopOpacity="0.95" />
                    <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <circle cx="40" cy="40" r="36" fill="none" stroke="url(#nagahOverlayGoldOrbit)" strokeWidth="2" strokeDasharray="62 164" strokeLinecap="round" />
                <circle cx="40" cy="4" r="3" fill="#fde047" />
              </svg>
            )}
          {/* Main Floating Nagah Orb Button */}
          <LogoUpdateProgressRing size={54} strokeWidth={3} showTopBanner={false}>
          <button
            onMouseDown={isPoppedOut ? undefined : handleMouseDownDrag}
            onTouchStart={isPoppedOut ? undefined : handleTouchStartDrag}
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
            className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-300 transform active:scale-95 ${
              isPoppedOut ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
            } backdrop-blur-xl ${
              activeTool !== 'none'
                ? 'bg-red-600/90 text-white ring-4 ring-red-500/50 shadow-lg'
                : (isOpen || isPoppedOut)
                ? 'bg-gradient-to-br from-purple-900 via-indigo-950 to-slate-900 text-amber-300 border-2 border-amber-400 ring-2 ring-purple-600/50 shadow-lg'
                : 'bg-gradient-to-br from-purple-950 via-slate-900 to-indigo-950 text-amber-300 border-2 border-amber-400/90 shadow-[0_8px_24px_rgba(15,23,42,0.45),0_0_16px_rgba(251,191,36,0.3)] hover:scale-105'
            }`}
            title={
              activeTool !== 'none'
                ? 'انقر لإلغاء وإغلاق الأداة الحالية ❌'
                : isPinned
                ? 'القائمة مثبتة 📌 (دبل كليك لإلغاء التثبيت | كليك للإغلاق)'
                : 'كليك شمال لفتح/إغلاق الأدوات 🖱️ | دبل كليك للتثبيت 📌 | اسحب للتحريك ✋'
            }
          >
            {activeTool !== 'none' ? (
              <X className="w-5 h-5 text-white animate-spin-once" />
            ) : (
              <Sparkles className="w-6 h-6 text-amber-300 fill-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.95)] animate-pulse" />
            )}
          </button>
          </LogoUpdateProgressRing>

          {/* Pinned State Badge Indicator */}
          {isPinned && (
            <span
              className="absolute -bottom-1 -left-1 w-4 h-4 bg-amber-500 text-slate-950 rounded-full flex items-center justify-center shadow-md border border-slate-900 pointer-events-none"
              title="القائمة مثبتة"
            >
              <Pin className="w-2.5 h-2.5 fill-current" />
            </span>
          )}

          {/* Active Tool Indicator Badge */}
          {activeTool !== 'none' && (
            <span className="absolute -top-1 -right-1 px-1.5 py-0.5 bg-emerald-500 text-slate-950 text-[9px] font-black rounded-full shadow-md animate-bounce">
              نشط
            </span>
          )}

          {/* Radial / Adaptive Grid Circular Menu Options */}
          {(isOpen || isPoppedOut) && (
            <div className="absolute inset-0 pointer-events-none">
              {TOOLS_REGISTRY.map((tool, idx, arr) => {
                const orbX = Math.min(position.x, window.innerWidth - 60);
                const orbY = Math.min(position.y, window.innerHeight - 80);
                const pos = getAdaptiveToolPosition(idx, arr.length, orbX, orbY);
                const ToolIcon = tool.icon;
                const isSelected = activeTool === tool.id || (tool.id === 'raise_hand' && studentHandRaised);
                const isRecent = recentTools.includes(tool.id);

                return (
                  <div
                    key={tool.id}
                    className="absolute pointer-events-auto transform -translate-x-1/2 -translate-y-1/2 transition-all duration-300 group"
                    style={{
                      left: `calc(50% + ${pos.x}px)`,
                      top: `calc(50% + ${pos.y}px)`
                    }}
                  >
                    <button
                      onClick={() => handleSelectTool(tool.id)}
                      className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shadow-xl backdrop-blur-md transition-all duration-200 transform hover:scale-125 ${
                        isSelected
                          ? 'ring-2 ring-emerald-400 bg-emerald-950/90 scale-110 shadow-[0_0_15px_rgba(16,185,129,0.8)]'
                          : 'bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 hover:border-slate-500 shadow-lg'
                      }`}
                      title={tool.shortcut ? `${tool.label} (${tool.shortcut})` : tool.label}
                    >
                      <ToolIcon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isSelected ? 'text-emerald-400' : tool.textColor}`} />
                    </button>

                    {/* Recent Tool Indicator Glow */}
                    {isRecent && !isSelected && (
                      <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_6px_#fbbf24] pointer-events-none" title="من الأدوات الأخيرة" />
                    )}

                    {/* Tooltip Label on Hover */}
                    <div className={`absolute ${pos.x < 0 ? 'right-full mr-2' : 'left-full ml-2'} top-1/2 -translate-y-1/2 bg-slate-900/95 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-md text-[9px] font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-lg pointer-events-none z-10 hidden sm:flex items-center gap-1`}>
                      <span className="text-slate-400 text-[8px]">[{tool.category}]</span>
                      <span>{tool.label}</span>
                      {tool.shortcut && <span className="text-[8px] text-slate-400 bg-slate-800 px-1 rounded border border-slate-700">{tool.shortcut}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </div>

          {/* Student Code Badge underneath the orb */}
          {isStudentMode && orbStudentBadge?.code && (
            <div
              className="mt-1 px-2 py-0.5 rounded-full bg-slate-950/92 border border-amber-400/60 text-amber-300 font-mono text-[10px] font-black tracking-wide shadow-md pointer-events-none leading-none"
              dir="ltr"
            >
              {orbStudentBadge.code}
            </div>
          )}
        </div>
      </div>
      </ConditionalPopoutWrapper>

      {/* ---------------------------------------------------- */}
      {/* FLOATING ACTIVE TOOL CONTEXT CONTROL STRIP */}
      {/* ---------------------------------------------------- */}
      {activeTool !== 'none' && ['pen', 'highlighter', 'laser', 'lens', 'focus'].includes(activeTool) && (
        <div
          data-magnifier-ignore="true"
          className="fixed top-4 inset-x-0 mx-auto z-[9996] w-max max-w-[95vw] bg-slate-900/95 backdrop-blur-2xl border border-slate-700/80 px-4 py-2 rounded-2xl shadow-2xl flex items-center gap-3 text-white text-xs dir-rtl animate-fade-in-down"
        >
          {/* Active Tool Label Badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 rounded-xl border border-slate-700 text-amber-300 font-bold">
            {activeTool === 'pen' && <PenTool className="w-3.5 h-3.5 text-red-400" />}
            {activeTool === 'highlighter' && <Highlighter className="w-3.5 h-3.5 text-amber-400" />}
            {activeTool === 'laser' && <Radio className="w-3.5 h-3.5 text-red-500" />}
            {activeTool === 'lens' && <Search className="w-3.5 h-3.5 text-blue-400" />}
            {activeTool === 'focus' && <Target className="w-3.5 h-3.5 text-purple-400" />}
            <span>
              {activeTool === 'pen' && 'القلم الذكي'}
              {activeTool === 'highlighter' && 'قلم التمييز'}
              {activeTool === 'laser' && 'مؤشر الليزر'}
              {activeTool === 'lens' && 'العدسة المكبرة'}
              {activeTool === 'focus' && 'وضع التركيز'}
            </span>
          </div>

          {/* Controls for Pen / Highlighter */}
          {(activeTool === 'pen' || activeTool === 'highlighter') && (
            <>
              {/* Color Swatches */}
              <div className="flex items-center gap-1.5 border-r border-l border-slate-800 px-2">
                {[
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
        <div className="fixed bottom-20 sm:bottom-6 inset-x-4 sm:inset-x-auto sm:left-6 z-[9992] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 rounded-2xl shadow-2xl text-slate-900 dark:text-white w-full max-w-xs sm:w-80 mx-auto sm:mx-0 dir-rtl">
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
      {/* POPUP MODAL: CLASSPOINT POINTS & REWARDS PANEL */}
      {/* ---------------------------------------------------- */}
      {activeTool === 'points' && (
        <div className="fixed inset-0 z-[9996] bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 dir-rtl">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-amber-500/40 p-5 sm:p-6 rounded-3xl shadow-2xl text-slate-900 dark:text-white max-w-lg w-full space-y-4 relative max-h-[90vh] flex flex-col">
            <button
              onClick={() => setActiveTool('none')}
              className="absolute top-4 left-4 text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-300 dark:border-amber-500/40 flex items-center justify-center font-bold">
                <Star className="w-6 h-6 fill-amber-400 text-amber-500" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <span>إسناد ومنح النقاط التفاعلية</span>
                  <span className="text-[10px] bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-full font-bold">
                    تفاعل فوري ⚡
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeDetectedGroupName || 'جميع الطلاب بالمعمل'}
                </p>
              </div>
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
                  {availableGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.startTime || ''})
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => syncBranchStudents(activeBranchId, true, false)}
                disabled={isSyncingStudents}
                className="px-2.5 py-1 bg-amber-100 dark:bg-amber-500/20 hover:bg-amber-200 dark:hover:bg-amber-500/30 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 rounded-xl font-bold flex items-center gap-1 shrink-0 transition-all text-[11px]"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${isSyncingStudents ? 'animate-spin' : ''}`} />
                <span>مزامنة 🔄</span>
              </button>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-3 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-extrabold text-amber-800 dark:text-amber-300 flex items-center gap-1">
                  <Zap className="w-4 h-4 text-amber-500 fill-amber-400" />
                  <span>اختر مقدار النقاط (+ / -):</span>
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
                    className={`py-1.5 rounded-xl text-xs font-black transition-all border ${
                      pointsAmount === pts
                        ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md scale-105'
                        : 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-slate-800 border-slate-200 dark:border-amber-500/30'
                    }`}
                  >
                    {pts > 0 ? `+${pts}` : pts}
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block">سبب المكافأة / التنبيه:</label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'إجابة ممتازة وتسريع الكود',
                    'إتمام المهمة البرمجية',
                    'مساعدة الزملاء بالمعمل',
                    'الانضباط والهدوء',
                    'الفوز بمسابقة الحصة'
                  ].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setPointsReason(r)}
                      className={`text-[10px] px-2.5 py-1 rounded-lg border transition-all ${
                        pointsReason === r
                          ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-400 font-bold'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={pointsReason}
                  onChange={(e) => setPointsReason(e.target.value)}
                  placeholder="سبب مخصص للنقاط..."
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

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
                  onClick={() => setSelectedPointStudentIds(rawTrainees.map((t) => t.id))}
                  className="text-amber-600 dark:text-amber-400 hover:underline"
                >
                  تحديد الكل ({rawTrainees.length})
                </button>
                <span>•</span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedPointStudentIds(
                      rawTrainees.filter((t) => t.attendanceStatus === 'present' || t.isDeviceOnline).map((t) => t.id)
                    )
                  }
                  className="text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  الحاضرون فقط
                </button>
                <span>•</span>
                <button
                  type="button"
                  onClick={() => setSelectedPointStudentIds([])}
                  className="text-rose-600 dark:text-rose-400 hover:underline"
                >
                  إلغاء
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-50 dark:bg-slate-950/70 rounded-2xl border border-slate-200 dark:border-slate-800 p-2 overflow-y-auto max-h-[220px] space-y-1.5">
              {rawTrainees.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-xs">
                  لا يوجد طلاب مسجلون في هذه المجموعة حالياً
                </div>
              ) : (
                rawTrainees.map((t) => {
                  const isSelected = selectedPointStudentIds.includes(t.id);
                  const photo = getResolvedTraineePhoto(t);
                  return (
                    <div
                      key={t.id}
                      onClick={() => {
                        setSelectedPointStudentIds((prev) =>
                          prev.includes(t.id) ? prev.filter((id) => id !== t.id) : [...prev, t.id]
                        );
                      }}
                      className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all border ${
                        isSelected
                          ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-300 dark:border-amber-500/50 text-slate-900 dark:text-white'
                          : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700 cursor-pointer"
                        />
                        <div className="relative w-8 h-8 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700">
                          <span>{t.fullName?.charAt(0) || 'ط'}</span>
                          {photo && (
                            <img src={photo} alt={t.fullName} onError={handleTraineePhotoError} className="absolute inset-0 w-full h-full object-cover" />
                          )}
                        </div>
                        <div className="min-w-0 truncate">
                          <div className="font-bold text-xs text-slate-900 dark:text-slate-200 flex items-center gap-1.5 truncate">
                            <span className="truncate">{t.fullName}</span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono shrink-0">({t.code})</span>
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                            <span>النقاط الحالية: {t.totalPoints || t.points || 0} ⭐</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {t.isDeviceOnline && (
                          <span className="text-[9px] bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/30 px-1.5 py-0.5 rounded-md font-bold">
                            جهاز متصل 🟢
                          </span>
                        )}
                        <span
                          className={`text-[9px] px-2 py-0.5 rounded-md font-bold ${
                            t.attendanceStatus === 'present'
                              ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                              : t.attendanceStatus === 'late'
                              ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                              : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {t.attendanceStatus === 'present'
                            ? 'حاضر'
                            : t.attendanceStatus === 'late'
                            ? 'متأخر'
                            : 'غائب'}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleAwardPoints(false)}
                disabled={selectedPointStudentIds.length === 0}
                className="py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-2xl shadow-lg transition-all text-xs disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>منح للمحدد ({selectedPointStudentIds.length}) ⭐</span>
              </button>

              <button
                type="button"
                onClick={() => handleAwardPoints(true)}
                disabled={rawTrainees.length === 0}
                className="py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-2xl shadow-lg transition-all text-xs disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                <Award className="w-4 h-4 fill-current" />
                <span>منح جماعي للكل ({rawTrainees.length}) 🏆</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* POPUP MODAL: RANDOM STUDENT PICKER */}
      {/* ---------------------------------------------------- */}
      {activeTool === 'picker' && (
        <div className="fixed inset-0 z-[9996] bg-black/30 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 dir-rtl">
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
};
