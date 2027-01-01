import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  PenTool,
  Highlighter,
  Eraser,
  Trash2,
  MonitorUp,
  MonitorOff,
  Download,
  ChevronRight,
  ChevronLeft,
  FileText,
  Maximize2,
  Minimize2,
  Eye,
  Crosshair,
  X,
  Lock,
  Unlock,
  Dices,
  Star,
  Zap,
  Layers
} from 'lucide-react';
import { RevisionSlide } from '../../data/grade6IctFinalRevision';
import {
  drawRevisionSlideToCanvas,
  exportRevisionDeckToPptx,
  renderRevisionSlideToDataUrl
} from '../../utils/revisionPptxExporter';
import { connectLabWebSocket, LabWsConnection } from '../../utils/labRealtimeClient';
import { getStaffAuthHeaders } from '../../utils/authHeaders';
import { SmartLaserController } from '../../utils/smartLaserEngine';
import { SmartWhiteboardModal } from '../SmartWhiteboardModal';
import {
  DrawPoint,
  HIGHLIGHTER_OPACITY_PRESETS,
  drawRecognizedShape,
  hexToRgba,
  renderSmoothStroke,
  snapToStraightLine
} from '../../utils/smartDrawEngine';

export interface RevisionSlideBroadcastMeta {
  groupId?: string;
  groupName?: string;
  courseId?: string;
  courseName?: string;
  gradeKey?: string;
  gradeLabel?: string;
  trainerName?: string;
  branchId?: string;
}

export interface RevisionLessonNavItem {
  id: string;
  label: string;
  unitNumber?: number;
  lessonNumber?: number;
  slidesCount?: number;
}

interface RevisionDeckSlideStageProps {
  slides: RevisionSlide[];
  activeSlideIndex: number;
  onChangeSlideIndex: (index: number) => void;
  lessonItems?: RevisionLessonNavItem[];
  activeLessonIndex?: number;
  onSelectLessonIndex?: (index: number, targetSlide?: 'first' | 'last') => void;
  deckTitle?: string;
  pptxFileName?: string;
  sourcePdfUrl?: string;
  isBroadcasting?: boolean;
  onBroadcastSlide?: (
    dataUrl: string,
    slide: RevisionSlide,
    index: number,
    total: number,
    options?: { allowStudentAnnotations?: boolean }
  ) => void;
  onStopBroadcast?: () => void;
  onBroadcastWhiteboardFrame?: (dataUrl: string) => void;
  onOpenWheel?: () => void;
  broadcastMeta?: RevisionSlideBroadcastMeta;
  compact?: boolean;
}

const SLIDE_W = 1440;
const SLIDE_H = 810;

const PEN_COLORS = [
  { id: 'red', hex: '#ef4444', label: 'أحمر' },
  { id: 'blue', hex: '#2563eb', label: 'أزرق' },
  { id: 'emerald', hex: '#059669', label: 'أخضر' },
  { id: 'amber', hex: '#f59e0b', label: 'أصفر' }
];

export const RevisionDeckSlideStage: React.FC<RevisionDeckSlideStageProps> = ({
  slides,
  activeSlideIndex,
  onChangeSlideIndex,
  lessonItems,
  activeLessonIndex = 0,
  onSelectLessonIndex,
  deckTitle = 'ملخص المراجعة النهائية',
  pptxFileName = 'ICT_Final_Revision.pptx',
  sourcePdfUrl,
  isBroadcasting: externalIsBroadcasting,
  onBroadcastSlide,
  onStopBroadcast,
  onBroadcastWhiteboardFrame,
  onOpenWheel,
  broadcastMeta,
  compact = false
}) => {
  const safeIndex = Math.max(0, Math.min(slides.length - 1, activeSlideIndex));
  const slide = slides[safeIndex];
  const hasLessonNav = Boolean(onSelectLessonIndex && Array.isArray(lessonItems) && lessonItems.length > 1);
  const hasPrevLesson = hasLessonNav && activeLessonIndex > 0;
  const hasNextLesson = hasLessonNav && activeLessonIndex < (lessonItems?.length || 0) - 1;
  const canGoPrev = safeIndex > 0 || hasPrevLesson;
  const canGoNext = safeIndex < slides.length - 1 || hasNextLesson;
  const goPrevSlideOrLesson = useCallback(() => {
    if (safeIndex > 0) {
      onChangeSlideIndex(safeIndex - 1);
    } else if (hasPrevLesson && onSelectLessonIndex) {
      onSelectLessonIndex(activeLessonIndex - 1, 'last');
    }
  }, [safeIndex, onChangeSlideIndex, hasPrevLesson, onSelectLessonIndex, activeLessonIndex]);
  const goNextSlideOrLesson = useCallback(() => {
    if (safeIndex < slides.length - 1) {
      onChangeSlideIndex(safeIndex + 1);
    } else if (hasNextLesson && onSelectLessonIndex) {
      onSelectLessonIndex(activeLessonIndex + 1, 'first');
    }
  }, [safeIndex, slides.length, onChangeSlideIndex, hasNextLesson, onSelectLessonIndex, activeLessonIndex]);
  const [drawTool, setDrawTool] = useState<'none' | 'pen' | 'highlighter' | 'eraser' | 'laser'>('none');
  const [penColor, setPenColor] = useState<string>('#ef4444');
  const [highlighterOpacity, setHighlighterOpacity] = useState<number>(0.25);
  const [straightHighlighter, setStraightHighlighter] = useState<boolean>(true);
  const [exportingPptx, setExportingPptx] = useState(false);
  const [isPresenting, setIsPresenting] = useState(false);
  const [showPreviewDrawPopover, setShowPreviewDrawPopover] = useState(false);
  const [laserPos, setLaserPos] = useState<{ x: number; y: number } | null>(null);
  const [internalBroadcasting, setInternalBroadcasting] = useState(false);
  const [broadcastFeedback, setBroadcastFeedback] = useState<string>('');
  const [isWhiteboardOpen, setIsWhiteboardOpen] = useState(false);
  // Student drawing/laser tools are OFF (locked) by default until the trainer explicitly enables them!
  const [allowStudentAnnotations, setAllowStudentAnnotations] = useState<boolean>(false);

  const slideCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const laserCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const laserCtrlRef = useRef<SmartLaserController | null>(null);
  const isDrawingRef = useRef(false);
  const isLaserDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const hlStrokePointsRef = useRef<DrawPoint[]>([]);
  const hlSnapshotRef = useRef<ImageData | null>(null);
  const lastBroadcastAtRef = useRef<number>(0);
  const lastLaserFramePushAtRef = useRef<number>(0);
  const wasLaserActiveOnBroadcastRef = useRef<boolean>(false);
  const lastLaserSentAtRef = useRef<number>(0);
  const internalWsRef = useRef<LabWsConnection | null>(null);
  const whiteboardStartedRef = useRef<boolean>(false);

  const isBroadcasting =
    typeof externalIsBroadcasting === 'boolean' ? externalIsBroadcasting : internalBroadcasting;
  const isBroadcastingRef = useRef(isBroadcasting);
  isBroadcastingRef.current = isBroadcasting;

  const ensureInternalWs = useCallback(() => {
    if (internalWsRef.current) return internalWsRef.current;
    const authHeader = getStaffAuthHeaders(false).Authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const branchId = broadcastMeta?.branchId && broadcastMeta.branchId !== 'all' ? broadcastMeta.branchId : 'global';
    const ws = connectLabWebSocket({
      role: 'trainer',
      token: token || undefined,
      branchId,
      onEvent: () => {}
    });
    internalWsRef.current = ws;
    return ws;
  }, [broadcastMeta?.branchId]);

  useEffect(() => {
    return () => {
      if (internalWsRef.current) {
        internalWsRef.current.close();
        internalWsRef.current = null;
      }
    };
  }, []);

  // Re-render the exact 1440x810 vector infographic slide whenever slide, index, or fullscreen state changes
  useEffect(() => {
    if (!slide) return;
    const drawNow = () => {
      const base = slideCanvasRef.current;
      if (!base) return;
      const ctx = base.getContext('2d');
      if (!ctx) return;
      drawRevisionSlideToCanvas(ctx, slide, SLIDE_W, SLIDE_H, safeIndex, slides.length);
    };
    drawNow();
    // Re-draw once fonts finish loading (Cairo / Plus Jakarta Sans) so Arabic/English crispness is exact
    if (typeof document !== 'undefined' && (document as any).fonts?.ready) {
      (document as any).fonts.ready.then(drawNow).catch(() => {});
    }
  }, [slide, safeIndex, slides.length, isPresenting]);

  const inFlightSlideHttpRef = useRef<AbortController | null>(null);
  const lastSlideHttpAtRef = useRef<number>(0);
  const hasSentSlideStartRef = useRef<boolean>(false);

  const renderBroadcastSlideFrame = useCallback(
    (targetSlide: RevisionSlide, idx: number, total: number) =>
      renderRevisionSlideToDataUrl(
        targetSlide,
        SLIDE_W,
        SLIDE_H,
        canvasRef.current,
        idx,
        total,
        laserCanvasRef.current,
        { broadcastScale: 0.75, quality: 0.74 }
      ),
    []
  );

  const broadcastSlideFrame = useCallback(
    (
      frameDataUrl: string,
      targetSlide: RevisionSlide,
      idx: number,
      total: number,
      allowTools?: boolean,
      meta?: { isLiveStroke?: boolean; forceStart?: boolean }
    ) => {
      const nextAllow = typeof allowTools === 'boolean' ? allowTools : allowStudentAnnotations;
      if (onBroadcastSlide) {
        onBroadcastSlide(frameDataUrl, targetSlide, idx, total, {
          allowStudentAnnotations: nextAllow,
          ...(meta || {})
        } as any);
        return;
      }
      setInternalBroadcasting(true);
      isBroadcastingRef.current = true;
      const isInitialOrSlideChange = !hasSentSlideStartRef.current || Boolean(meta?.forceStart);
      hasSentSlideStartRef.current = true;
      const payload = {
        sourceType: 'powerpoint',
        title: `${targetSlide.titleEn} — ${targetSlide.titleAr}`,
        trainerName: broadcastMeta?.trainerName || 'المدرب',
        slideIndex: idx + 1,
        totalSlides: total,
        groupId: broadcastMeta?.groupId || undefined,
        groupName: broadcastMeta?.groupName || undefined,
        courseId: broadcastMeta?.courseId || undefined,
        courseName: broadcastMeta?.courseName || undefined,
        gradeKey: broadcastMeta?.gradeKey || undefined,
        gradeLabel: broadcastMeta?.gradeLabel || undefined,
        allowUnassignedLab: true,
        allowStudentAnnotations: nextAllow
      };
      const ws = ensureInternalWs();
      const wsConnected = Boolean(ws?.isConnected?.());
      if (isInitialOrSlideChange) {
        ws?.send('trainer:screen_start', payload);
      }
      ws?.send('trainer:screen_frame', { frame: frameDataUrl });

      // Never flood HTTP on every 120ms/190ms pen/laser stroke when LAN WebSocket is already delivering in <10ms
      const now = Date.now();
      const shouldSendHttp =
        isInitialOrSlideChange ||
        (!meta?.isLiveStroke && (!wsConnected || now - lastSlideHttpAtRef.current >= 450)) ||
        (!wsConnected && now - lastSlideHttpAtRef.current >= 600);

      if (shouldSendHttp) {
        lastSlideHttpAtRef.current = now;
        try {
          inFlightSlideHttpRef.current?.abort();
        } catch {}
        const ctrl = new AbortController();
        inFlightSlideHttpRef.current = ctrl;
        fetch('/api/agent/trainer-screen-frame', {
          method: 'POST',
          headers: getStaffAuthHeaders(true),
          signal: ctrl.signal,
          body: JSON.stringify({
            action: isInitialOrSlideChange ? 'start' : 'frame',
            frame: frameDataUrl,
            ...payload
          })
        }).catch(() => {});
      }

      if (isInitialOrSlideChange) {
        setBroadcastFeedback('يتم البث المباشر للطلاب الآن — نفس الشريحة والرسومات بدقة 100%');
        window.setTimeout(() => setBroadcastFeedback(''), 3000);
      }
    },
    [onBroadcastSlide, broadcastMeta, ensureInternalWs, allowStudentAnnotations]
  );

  const toggleStudentAnnotations = useCallback(() => {
    setAllowStudentAnnotations((prev) => {
      const next = !prev;
      const ws = ensureInternalWs();
      ws?.send('trainer:screen_student_tools', { allowStudentAnnotations: next, studyMode: next });
      ws?.send('trainer:browse_control', {
        mode: next ? 'student' : 'trainer',
        currentPage: activeIndex + 1,
        totalPages: Math.max(1, slides.length),
        zoom: 100
      });
      fetch('/api/agent/trainer-screen-frame', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({ action: 'student_tools', allowStudentAnnotations: next, studyMode: next })
      }).catch(() => {});
      fetch('/api/agent/trainer-browse-control', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          mode: next ? 'student' : 'trainer',
          currentPage: activeIndex + 1,
          totalPages: Math.max(1, slides.length),
          zoom: 100
        })
      }).catch(() => {});
      setBroadcastFeedback(
        next
          ? 'تم فتح وضع المذاكرة للطلاب (القلم + الستيكر + التصفح الحر)'
          : 'تم قفل وضع المذاكرة عند جميع الطلاب (عرض مباشر فقط)'
      );
      window.setTimeout(() => setBroadcastFeedback(''), 2800);
      return next;
    });
  }, [ensureInternalWs, activeIndex, slides.length]);

  const stopSlideBroadcast = useCallback(() => {
    try {
      inFlightSlideHttpRef.current?.abort();
    } catch {}
    inFlightSlideHttpRef.current = null;
    hasSentSlideStartRef.current = false;
    isBroadcastingRef.current = false;
    internalWsRef.current?.send('trainer:screen_laser', { pos: null });
    if (onStopBroadcast) {
      onStopBroadcast();
      setBroadcastFeedback('');
      return;
    }
    setInternalBroadcasting(false);
    internalWsRef.current?.send('trainer:screen_stop', {});
    fetch('/api/agent/trainer-screen-frame', {
      method: 'POST',
      headers: getStaffAuthHeaders(true),
      body: JSON.stringify({ action: 'stop' }),
      keepalive: true
    }).catch(() => {});
    setBroadcastFeedback('');
  }, [onStopBroadcast]);

  // Stop any live slide broadcast automatically if trainer navigates away / unmounts stage
  useEffect(() => {
    return () => {
      if (isBroadcastingRef.current) {
        stopSlideBroadcast();
      }
    };
  }, [stopSlideBroadcast]);

  const handleBroadcastWhiteboardFrame = useCallback(
    (frameDataUrl: string) => {
      if (!frameDataUrl) return;
      if (onBroadcastWhiteboardFrame) {
        onBroadcastWhiteboardFrame(frameDataUrl);
        return;
      }
      setInternalBroadcasting(true);
      const isFirst = !whiteboardStartedRef.current;
      whiteboardStartedRef.current = true;
      const payload = {
        sourceType: 'whiteboard',
        title: `السبورة البيضاء — ${slide?.titleAr || deckTitle}`,
        trainerName: broadcastMeta?.trainerName || 'المدرب',
        groupId: broadcastMeta?.groupId || undefined,
        groupName: broadcastMeta?.groupName || undefined,
        courseId: broadcastMeta?.courseId || undefined,
        courseName: broadcastMeta?.courseName || undefined,
        gradeKey: broadcastMeta?.gradeKey || undefined,
        gradeLabel: broadcastMeta?.gradeLabel || undefined,
        allowUnassignedLab: true,
        allowStudentAnnotations
      };
      const ws = ensureInternalWs();
      if (isFirst) {
        ws?.send('trainer:screen_start', payload);
      }
      ws?.send('trainer:screen_frame', { frame: frameDataUrl });
      fetch('/api/agent/trainer-screen-frame', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          action: isFirst ? 'start' : 'frame',
          frame: frameDataUrl,
          ...payload
        })
      }).catch(() => {});
    },
    [onBroadcastWhiteboardFrame, slide?.titleAr, deckTitle, broadcastMeta, allowStudentAnnotations, ensureInternalWs]
  );

  // Clear whiteboard & Smart Laser annotations when switching slides
  useEffect(() => {
    const c = canvasRef.current;
    if (c) {
      const ctx = c.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, c.width, c.height);
    }
    laserCtrlRef.current?.clearAll();
  }, [slide?.id]);

  // Lock page background scroll while presenting
  useEffect(() => {
    if (!isPresenting) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isPresenting]);

  // Keyboard navigation in Presentation Mode (seamlessly advances across lessons!)
  useEffect(() => {
    if (!isPresenting) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        handleExitPresentation();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageDown') {
        e.preventDefault();
        goNextSlideOrLesson();
      } else if (e.key === 'ArrowRight' || e.key === 'PageUp') {
        e.preventDefault();
        goPrevSlideOrLesson();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPresenting, goNextSlideOrLesson, goPrevSlideOrLesson]);

  const latestFrameSyncRef = useRef<(meta?: { isLiveStroke?: boolean; forceStart?: boolean }) => void>(() => {});
  latestFrameSyncRef.current = (meta?: { isLiveStroke?: boolean; forceStart?: boolean }) => {
    if (!slide) return;
    const frame = renderBroadcastSlideFrame(slide, safeIndex, slides.length);
    if (frame) broadcastSlideFrame(frame, slide, safeIndex, slides.length, undefined, meta);
  };

  useEffect(() => {
    const onRestorePresentation = () => {
      if (isBroadcastingRef.current) {
        window.setTimeout(() => {
          if (isBroadcastingRef.current) {
            latestFrameSyncRef.current({ forceStart: true });
          }
        }, 60);
      }
    };
    window.addEventListener('nagah:restore_presentation_after_wheel', onRestorePresentation);
    return () => window.removeEventListener('nagah:restore_presentation_after_wheel', onRestorePresentation);
  }, []);

  useEffect(() => {
    const ctrl = new SmartLaserController(
      () => laserCanvasRef.current?.getContext('2d') ?? null,
      {
        maxItems: 4,
        ttlMs: 5000,
        fadeMs: 850,
        overflowFadeMs: 450,
        digitPauseMs: 950,
        defaultColor: penColor,
        lineWidth: 6,
        onFrameRendered: () => {
          if (!isBroadcastingRef.current) return;
          const activeNow = ctrl.hasVisibleContent();
          const now = Date.now();
          if (activeNow) {
            wasLaserActiveOnBroadcastRef.current = true;
            if (now - lastLaserFramePushAtRef.current >= 120) {
              lastLaserFramePushAtRef.current = now;
              latestFrameSyncRef.current({ isLiveStroke: true });
            }
          } else if (wasLaserActiveOnBroadcastRef.current) {
            wasLaserActiveOnBroadcastRef.current = false;
            lastLaserFramePushAtRef.current = now;
            latestFrameSyncRef.current({ isLiveStroke: false });
          }
        }
      }
    );
    laserCtrlRef.current = ctrl;
    return () => {
      ctrl.destroy();
      if (laserCtrlRef.current === ctrl) laserCtrlRef.current = null;
    };
  }, []);

  useEffect(() => {
    laserCtrlRef.current?.setColor(penColor);
  }, [penColor]);

  // Auto-push updated slide when switching slides while already broadcasting
  useEffect(() => {
    if (!isBroadcasting || !slide) return;
    const t = window.setTimeout(() => {
      if (!isBroadcastingRef.current) return;
      const frame = renderBroadcastSlideFrame(slide, safeIndex, slides.length);
      if (frame) broadcastSlideFrame(frame, slide, safeIndex, slides.length, undefined, { forceStart: true });
    }, 35);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slide?.id, isBroadcasting]);

  if (!slide) {
    return (
      <div className="p-8 text-center rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-500">
        لا توجد شرائح للعرض حالياً
      </div>
    );
  }

  const pushCurrentSlideFrame = (meta?: { isLiveStroke?: boolean; forceStart?: boolean }) => {
    const frame = renderBroadcastSlideFrame(slide, safeIndex, slides.length);
    if (frame) broadcastSlideFrame(frame, slide, safeIndex, slides.length, undefined, meta);
  };

  const handleStartLivePresentation = (autoBroadcast = true) => {
    setIsPresenting(true);
    try {
      if (typeof document !== 'undefined' && !document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {}
    if (autoBroadcast) {
      window.setTimeout(() => pushCurrentSlideFrame({ forceStart: true }), 60);
    }
  };

  const handleMinimizePresentation = () => {
    setIsPresenting(false);
    setLaserPos(null);
    setDrawTool('none');
    laserCtrlRef.current?.clearAll();
    try {
      if (typeof document !== 'undefined' && document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {}
  };

  const handleExitPresentation = () => {
    setIsPresenting(false);
    setLaserPos(null);
    setDrawTool('none');
    laserCtrlRef.current?.clearAll();
    // Always end student broadcast when exiting fullscreen presentation (never leave stale slide on student screens!)
    stopSlideBroadcast();
    try {
      if (typeof document !== 'undefined' && document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {}
  };

  const dispatchQuickTeachingTool = (tool: 'stars' | 'quick_question' | 'whiteboard') => {
    window.dispatchEvent(new CustomEvent('nagah:open_teaching_tool', { detail: { tool } }));
  };

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return { x: 0, y: 0 };
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * c.width,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * c.height
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (drawTool === 'none') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasCoords(e);
    if (drawTool === 'laser') {
      isLaserDrawingRef.current = true;
      laserCtrlRef.current?.startStroke(pt, penColor);
      return;
    }
    isDrawingRef.current = true;
    lastPointRef.current = pt;
    if (drawTool === 'highlighter') {
      hlStrokePointsRef.current = [pt];
      const c = canvasRef.current;
      const ctx = c?.getContext('2d');
      try {
        hlSnapshotRef.current = c && ctx ? ctx.getImageData(0, 0, c.width, c.height) : null;
      } catch {
        hlSnapshotRef.current = null;
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (drawTool === 'laser') {
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = Math.max(0, Math.min(100, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
      const ny = Math.max(0, Math.min(100, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100));
      setLaserPos({ x: nx, y: ny });
      if (isLaserDrawingRef.current) {
        laserCtrlRef.current?.moveStroke(getCanvasCoords(e));
      }
      if (isBroadcasting) {
        const now = Date.now();
        if (now - lastLaserSentAtRef.current >= 55) {
          lastLaserSentAtRef.current = now;
          const ws = ensureInternalWs();
          ws?.send('trainer:screen_laser', { pos: { x: nx, y: ny }, mode: 'laser' });
        }
      }
      return;
    }
    if (!isDrawingRef.current || drawTool === 'none') return;
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx || !lastPointRef.current) return;
    const pt = getCanvasCoords(e);

    if (drawTool === 'highlighter') {
      hlStrokePointsRef.current.push(pt);
      if (hlSnapshotRef.current) {
        ctx.putImageData(hlSnapshotRef.current, 0, 0);
      }
      const rgba = hexToRgba(penColor, highlighterOpacity);
      const line = straightHighlighter ? snapToStraightLine(hlStrokePointsRef.current) : null;
      if (line) {
        drawRecognizedShape(ctx, line, rgba, 30, { isHighlighter: true, compositeOverride: 'source-over' });
      } else {
        renderSmoothStroke(ctx, hlStrokePointsRef.current, rgba, 30, true, 'source-over');
      }
      lastPointRef.current = pt;
      if (isBroadcasting) {
        const now = Date.now();
        if (now - lastBroadcastAtRef.current >= 140) {
          lastBroadcastAtRef.current = now;
          pushCurrentSlideFrame({ isLiveStroke: true });
        }
      }
      return;
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (drawTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 42;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = penColor;
      ctx.lineWidth = 5.5;
    }
    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();

    lastPointRef.current = pt;

    if (isBroadcasting) {
      const now = Date.now();
      if (now - lastBroadcastAtRef.current >= 140) {
        lastBroadcastAtRef.current = now;
        pushCurrentSlideFrame({ isLiveStroke: true });
      }
    }
  };

  const handlePointerUp = () => {
    if (isLaserDrawingRef.current) {
      isLaserDrawingRef.current = false;
      laserCtrlRef.current?.endStroke();
      return;
    }
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (drawTool === 'highlighter' && straightHighlighter) {
      const c = canvasRef.current;
      const ctx = c?.getContext('2d');
      const line = snapToStraightLine(hlStrokePointsRef.current);
      if (c && ctx && line && hlSnapshotRef.current) {
        ctx.putImageData(hlSnapshotRef.current, 0, 0);
        drawRecognizedShape(ctx, line, hexToRgba(penColor, highlighterOpacity), 30, {
          isHighlighter: true,
          compositeOverride: 'source-over'
        });
      }
    }
    hlStrokePointsRef.current = [];
    hlSnapshotRef.current = null;
    lastPointRef.current = null;
    if (isBroadcasting) {
      pushCurrentSlideFrame({ isLiveStroke: false });
    }
  };

  const handleClearBoard = () => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (c && ctx) ctx.clearRect(0, 0, c.width, c.height);
    laserCtrlRef.current?.clearAll();
    if (isBroadcasting) pushCurrentSlideFrame();
  };

  const handleExportPptx = async () => {
    setExportingPptx(true);
    try {
      await exportRevisionDeckToPptx(pptxFileName, slides);
    } finally {
      setExportingPptx(false);
    }
  };

  /**
   * 100% Pixel-Identical 16:9 Slide Stage (exact same 1440x810 canvas rendered locally AND broadcast to students!)
   */
  const renderSlideCanvas = (fullscreen: boolean) => (
    <div
      className={`relative w-full flex items-center justify-center ${
        fullscreen
          ? 'flex-1 min-h-0 bg-slate-100 dark:bg-slate-950 p-1.5 sm:p-2 overflow-hidden'
          : 'rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 overflow-hidden shadow-sm'
      }`}
    >
      <div
        className={`relative bg-white shadow-md overflow-hidden ${
          fullscreen ? 'max-w-full max-h-full rounded-xl border border-slate-200/80' : 'w-full'
        }`}
        style={
          fullscreen
            ? {
                aspectRatio: '16 / 9',
                width: 'min(100%, calc((100vh - 64px) * 16 / 9))'
              }
            : { aspectRatio: '16 / 9' }
        }
      >
        {/* Base 16:9 Infographic Slide Canvas */}
        <canvas
          ref={slideCanvasRef}
          width={SLIDE_W}
          height={SLIDE_H}
          className="block w-full h-full select-none"
        />

        {/* Laser Pointer Visual Dot (1:1 aligned coordinates with students!) */}
        {drawTool === 'laser' && laserPos && (
          <div
            className="pointer-events-none absolute z-30 w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500/90 ring-4 ring-rose-300/60 shadow-[0_0_20px_rgba(244,63,94,0.9)]"
            style={{ left: `${laserPos.x}%`, top: `${laserPos.y}%` }}
          />
        )}

        {/* Smart Glowing Laser Ink Canvas Overlay (auto-snapping shapes, arrows, digits & 5s FIFO fade) */}
        <canvas
          ref={laserCanvasRef}
          width={SLIDE_W}
          height={SLIDE_H}
          className="pointer-events-none absolute inset-0 w-full h-full z-[25]"
        />

        {/* Transparent Interactive Whiteboard Canvas Overlay locked 1:1 on the 1440x810 frame */}
        <canvas
          ref={canvasRef}
          width={SLIDE_W}
          height={SLIDE_H}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => {
            if (drawTool === 'laser') {
              setLaserPos(null);
              if (isBroadcasting) internalWsRef.current?.send('trainer:screen_laser', { pos: null });
            }
          }}
          className={`absolute inset-0 w-full h-full z-20 ${
            drawTool === 'none'
              ? 'pointer-events-none'
              : drawTool === 'laser'
              ? 'pointer-events-auto cursor-none touch-none'
              : 'pointer-events-auto cursor-crosshair touch-none'
          }`}
        />
      </div>
    </div>
  );

  // Reusable Smart Drawing Toolbar
  const renderDrawingControls = (isFullscreenBar: boolean) => (
    <div className="flex items-center gap-1.5 flex-wrap">
      <button
        type="button"
        onClick={() => setDrawTool((t) => (t === 'pen' ? 'none' : 'pen'))}
        className={`px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer border transition-colors ${
          drawTool === 'pen'
            ? 'bg-indigo-600 text-white border-indigo-600'
            : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50'
        }`}
        title="قلم للكتابة على الشريحة (يظهر في نفس المكان بالضبط عند الطلاب)"
      >
        <PenTool className="w-3.5 h-3.5" />
        <span>قلم</span>
      </button>
      <button
        type="button"
        onClick={() => setDrawTool((t) => (t === 'highlighter' ? 'none' : 'highlighter'))}
        className={`px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer border transition-colors ${
          drawTool === 'highlighter'
            ? 'bg-amber-400 text-slate-950 border-amber-500'
            : 'bg-white text-slate-700 border-slate-200 hover:bg-amber-50'
        }`}
        title="قلم تمييز"
      >
        <Highlighter className="w-3.5 h-3.5" />
        <span>تمييز</span>
      </button>
      <button
        type="button"
        onClick={() => setDrawTool((t) => (t === 'laser' ? 'none' : 'laser'))}
        className={`px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer border transition-colors ${
          drawTool === 'laser'
            ? 'bg-rose-600 text-white border-rose-600'
            : 'bg-white text-slate-700 border-slate-200 hover:bg-rose-50'
        }`}
        title="ليزر ذكي: يميّز الكلمات العربية والإنجليزية والأرقام والأشكال الهندسية تلقائياً ويتلاشى خلال ٥ ثوانٍ (يصل للطلاب 1:1)"
      >
        <Crosshair className="w-3.5 h-3.5" />
        <span>ليزر ذكي</span>
      </button>
      <button
        type="button"
        onClick={() => setDrawTool((t) => (t === 'eraser' ? 'none' : 'eraser'))}
        className={`px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer border transition-colors ${
          drawTool === 'eraser'
            ? 'bg-slate-800 text-white border-slate-800'
            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
        }`}
        title="ممحاة"
      >
        <Eraser className="w-3.5 h-3.5" />
        <span>ممحاة</span>
      </button>
      <div className="flex items-center gap-1 px-1">
        {PEN_COLORS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setPenColor(c.hex);
              if (drawTool === 'none' || drawTool === 'eraser') setDrawTool('pen');
            }}
            title={c.label}
            style={{ backgroundColor: c.hex }}
            className={`w-4.5 h-4.5 rounded-full cursor-pointer transition-transform ${
              penColor === c.hex ? 'ring-2 ring-offset-1 ring-slate-900 scale-110' : 'opacity-75 hover:opacity-100'
            }`}
          />
        ))}
      </div>
      {drawTool === 'highlighter' && (
        <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-xl bg-amber-50 border border-amber-200">
          {HIGHLIGHTER_OPACITY_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setHighlighterOpacity(p.value)}
              className={`px-1.5 py-0.5 rounded-lg text-[10px] font-black cursor-pointer transition-colors ${
                Math.abs(highlighterOpacity - p.value) < 0.02
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-amber-900 hover:bg-amber-200/70'
              }`}
              title={`درجة شفافية التمييز ${p.label}`}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setStraightHighlighter((v) => !v)}
            className={`px-1.5 py-0.5 rounded-lg text-[10px] font-black cursor-pointer transition-colors ${
              straightHighlighter
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200'
            }`}
            title="تسوية خط التمييز تلقائياً كالمسطرة"
          >
            {straightHighlighter ? 'مستقيم' : 'حر'}
          </button>
        </div>
      )}
      <button
        type="button"
        onClick={handleClearBoard}
        className="p-1.5 rounded-xl bg-white text-slate-600 border border-slate-200 hover:text-rose-600 hover:border-rose-300 cursor-pointer"
        title="مسح الرسم عن الشريحة"
      >
        <Trash2 className={isFullscreenBar ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
      </button>

      {/* Trainer-controlled Student Study Mode (Drawing + Stickers + Free Browse) */}
      <button
        type="button"
        onClick={toggleStudentAnnotations}
        className={`px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer border transition-colors ${
          allowStudentAnnotations
            ? 'bg-emerald-600 text-white border-emerald-600'
            : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
        }`}
        title="تحكم المدرب في فتح أو قفل وضع المذاكرة للطلاب (القلم والستيكر والتصفح الحر)"
      >
        {allowStudentAnnotations ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
        <span>{allowStudentAnnotations ? 'وضع المذاكرة: مفعّل' : 'وضع المذاكرة: مغلق'}</span>
      </button>
    </div>
  );

  // FULLSCREEN POWERPOINT OVERLAY (z-[9000] so FloatingTeachingToolsOverlay at z-[9995] stays cleanly ON TOP!)
  const fullscreenOverlay = isPresenting ? (
    <div
      className="fixed inset-0 z-[9000] w-screen h-screen bg-slate-100 dark:bg-slate-950 flex flex-col overflow-hidden"
      dir="rtl"
    >
      {/* Slide Canvas occupies 100% of available height above the sleek bottom dock */}
      {renderSlideCanvas(true)}

      {/* Sleek Light Bottom Presentation & Teaching Control Dock */}
      <div className="bg-white/98 dark:bg-slate-900/98 border-t border-slate-200 dark:border-slate-700 px-3 py-1.5 shadow-lg flex flex-wrap items-center justify-between gap-2 shrink-0">
        {/* Continuous Slide & Lesson Navigation (Zero Exit Needed!) */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={goPrevSlideOrLesson}
            className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-slate-800 border border-slate-200 text-xs font-black disabled:opacity-40 flex items-center gap-1 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
            <span>{safeIndex <= 0 && hasPrevLesson ? 'الدرس السابق' : 'السابقة'}</span>
          </button>
          <span className="px-2.5 py-1 rounded-xl bg-indigo-50 text-indigo-800 text-xs font-black tabular-nums border border-indigo-200">
            {safeIndex + 1} / {slides.length}
          </span>
          <button
            type="button"
            disabled={!canGoNext}
            onClick={goNextSlideOrLesson}
            className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black disabled:opacity-40 flex items-center gap-1 cursor-pointer"
          >
            <span>{safeIndex >= slides.length - 1 && hasNextLesson ? 'الدرس التالي' : 'التالية'}</span>
            <ChevronLeft className="w-4 h-4" />
          </button>

          {hasLessonNav && lessonItems && onSelectLessonIndex && (
            <select
              value={activeLessonIndex}
              onChange={(e) => onSelectLessonIndex(Number(e.target.value), 'first')}
              className="max-w-[210px] px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-xs font-black focus:outline-none focus:border-indigo-500 cursor-pointer"
              title="الانتقال المباشر لأي درس دون الخروج من ملء الشاشة"
            >
              {lessonItems.map((item, idx) => (
                <option key={item.id} value={idx}>
                  {item.label}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Trainer Drawing + Student Tools Lock */}
        {renderDrawingControls(true)}

        {/* Quick Teaching Actions + Broadcast + Exit (ALL open ON TOP without leaving presentation!) */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {onOpenWheel && (
            <button
              type="button"
              onClick={() => onOpenWheel()}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer shadow-xs"
              title="فتح عجلة حظ الأسئلة وبثها على شاشات الطلاب فوق العرض التقديمي مباشرة"
            >
              <Dices className="w-3.5 h-3.5" />
              <span>عجلة الحظ</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => dispatchQuickTeachingTool('stars')}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-l from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 border border-amber-500 text-xs font-black flex items-center gap-1 cursor-pointer shadow-xs"
            title="منح نجوم لطالب واحد أو لعدة طلاب أو لكل الحاضرين فوق العرض مباشرة"
          >
            <Star className="w-3.5 h-3.5 fill-slate-950 text-slate-950" />
            <span>منح نجوم ⭐</span>
          </button>
          <button
            type="button"
            onClick={() => dispatchQuickTeachingTool('quick_question')}
            className="px-2.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-black flex items-center gap-1 cursor-pointer"
            title="إرسال سؤال سريع مباشر للطلاب فوق العرض التقديمي"
          >
            <Zap className="w-3.5 h-3.5 text-indigo-600" />
            <span>سؤال سريع</span>
          </button>
          <button
            type="button"
            onClick={() => {
              whiteboardStartedRef.current = false;
              setIsWhiteboardOpen(true);
            }}
            className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center gap-1 cursor-pointer shadow-xs"
            title="فتح السبورة البيضاء للشرح فوق العرض التقديمي مع البث المباشر للطلاب"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>السبورة البيضاء</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (isBroadcasting) {
                stopSlideBroadcast();
              } else {
                pushCurrentSlideFrame();
              }
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs ${
              isBroadcasting
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-sky-600 hover:bg-sky-500 text-white'
            }`}
          >
            {isBroadcasting ? <MonitorOff className="w-4 h-4" /> : <MonitorUp className="w-4 h-4" />}
            <span>{isBroadcasting ? 'إيقاف البث' : 'بث للطلاب'}</span>
          </button>
          <button
            type="button"
            onClick={handleMinimizePresentation}
            className="px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-xs font-black flex items-center gap-1 cursor-pointer"
            title="تصغير العرض مع استمرار بث الشريحة للطلاب"
          >
            <Minimize2 className="w-4 h-4" />
            <span>تصغير</span>
          </button>
          <button
            type="button"
            onClick={handleExitPresentation}
            className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white border border-rose-600 text-xs font-black flex items-center gap-1 cursor-pointer"
            title="إغلاق العرض وإنهاء البث عند الطلاب"
          >
            <X className="w-4 h-4" />
            <span>إنهاء</span>
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <div className="space-y-2.5" dir="rtl">
      {fullscreenOverlay && typeof document !== 'undefined'
        ? createPortal(fullscreenOverlay, document.body)
        : fullscreenOverlay}

      <SmartWhiteboardModal
        isOpen={isWhiteboardOpen}
        onClose={() => {
          setIsWhiteboardOpen(false);
          whiteboardStartedRef.current = false;
          if (isBroadcasting) {
            window.setTimeout(() => pushCurrentSlideFrame(), 60);
          }
        }}
        defaultFullscreen={true}
        autoBroadcast={isBroadcasting}
        onBroadcastFrame={handleBroadcastWhiteboardFrame}
      />

      {/* Single-Line Clean Preview Toolbar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 overflow-x-auto flex-nowrap">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-black whitespace-nowrap">
              <Eye className="w-3.5 h-3.5" />
              معاينة
            </span>
            <button
              type="button"
              onClick={() => setShowPreviewDrawPopover((v) => !v)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-black flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                showPreviewDrawPopover || drawTool !== 'none'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-indigo-50'
              }`}
              title="أدوات القلم والتمييز والليزر السريعة"
            >
              <PenTool className="w-3 h-3" />
              <span>أدوات الشرح</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleStartLivePresentation(true)}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap"
              title="عرض الشريحة ملء الشاشة وبث مباشر للطلاب مع ظهور كل أدوات الشرح والنجوم وعجلة الحظ"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>عرض ملء الشاشة وبث للطلاب</span>
            </button>

            {isBroadcasting && (
              <button
                type="button"
                onClick={stopSlideBroadcast}
                className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <MonitorOff className="w-3.5 h-3.5" />
                <span>إيقاف البث</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportPptx}
              disabled={exportingPptx}
              className="px-2.5 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 disabled:opacity-60 text-xs font-black flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title={`تنزيل ${deckTitle} كملف باوربوينت (.pptx)`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exportingPptx ? 'جاري...' : 'PPTX'}</span>
            </button>

            {sourcePdfUrl && (
              <a
                href={sourcePdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:border-rose-400 text-xs font-black flex items-center gap-1 whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5 text-rose-500" />
                <span>PDF</span>
              </a>
            )}
          </div>
        </div>

        {showPreviewDrawPopover && (
          <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-slate-700 shadow-sm">
            {renderDrawingControls(false)}
          </div>
        )}
      </div>

      {broadcastFeedback && (
        <div className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-xs font-black flex items-center gap-1.5">
          <MonitorUp className="w-3.5 h-3.5 text-sky-600" />
          <span>{broadcastFeedback}</span>
        </div>
      )}

      {/* Exact 16:9 Infographic Preview Slide Stage */}
      {renderSlideCanvas(false)}

      {/* Compact Slide & Continuous Lesson Frame Strip */}
      {(slides.length > 1 || hasLessonNav) && (
        <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/60 p-2 rounded-xl border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={goPrevSlideOrLesson}
            className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-black disabled:opacity-40 flex items-center gap-1 cursor-pointer shrink-0"
          >
            <ChevronRight className="w-3.5 h-3.5" />
            <span>{safeIndex <= 0 && hasPrevLesson ? 'الدرس السابق' : 'السابقة'}</span>
          </button>

          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full py-0.5">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onChangeSlideIndex(idx)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black cursor-pointer shrink-0 border transition-all text-left ${
                  idx === safeIndex
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                }`}
                dir="ltr"
                title={s.titleEn}
              >
                <span className="block text-[10px] opacity-80">L{s.lessonNumber}.{s.slideIndexInLesson}</span>
                <span className="block max-w-[115px] truncate">{s.titleEn}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!canGoNext}
            onClick={goNextSlideOrLesson}
            className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black disabled:opacity-40 flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span>{safeIndex >= slides.length - 1 && hasNextLesson ? 'الدرس التالي' : 'التالية'}</span>
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
