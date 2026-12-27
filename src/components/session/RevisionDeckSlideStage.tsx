import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  Sparkles,
  FileText,
  Maximize2,
  Minimize2,
  Eye,
  Crosshair,
  X,
  ArrowUpDown
} from 'lucide-react';
import { RevisionSlide } from '../../data/grade6IctFinalRevision';
import { exportRevisionDeckToPptx, renderRevisionSlideToDataUrl } from '../../utils/revisionPptxExporter';
import { connectLabWebSocket, LabWsConnection } from '../../utils/labRealtimeClient';
import { getStaffAuthHeaders } from '../../utils/authHeaders';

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

interface RevisionDeckSlideStageProps {
  slides: RevisionSlide[];
  activeSlideIndex: number;
  onChangeSlideIndex: (index: number) => void;
  deckTitle?: string;
  pptxFileName?: string;
  sourcePdfUrl?: string;
  isBroadcasting?: boolean;
  onBroadcastSlide?: (dataUrl: string, slide: RevisionSlide, index: number, total: number) => void;
  onStopBroadcast?: () => void;
  broadcastMeta?: RevisionSlideBroadcastMeta;
  compact?: boolean;
}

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
  deckTitle = 'ملخص المراجعة النهائية',
  pptxFileName = 'ICT_Final_Revision.pptx',
  sourcePdfUrl,
  isBroadcasting: externalIsBroadcasting,
  onBroadcastSlide,
  onStopBroadcast,
  broadcastMeta,
  compact = false
}) => {
  const safeIndex = Math.max(0, Math.min(slides.length - 1, activeSlideIndex));
  const slide = slides[safeIndex];
  const [drawTool, setDrawTool] = useState<'none' | 'pen' | 'highlighter' | 'eraser' | 'laser'>('none');
  const [penColor, setPenColor] = useState<string>('#ef4444');
  const [exportingPptx, setExportingPptx] = useState(false);
  const [isPresenting, setIsPresenting] = useState(false);
  const [laserPos, setLaserPos] = useState<{ x: number; y: number } | null>(null);
  const [internalBroadcasting, setInternalBroadcasting] = useState(false);
  const [broadcastFeedback, setBroadcastFeedback] = useState<string>('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const slideScrollRef = useRef<HTMLDivElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const lastBroadcastAtRef = useRef<number>(0);
  const internalWsRef = useRef<LabWsConnection | null>(null);

  const isBroadcasting =
    typeof externalIsBroadcasting === 'boolean' ? externalIsBroadcasting : internalBroadcasting;

  // Built-in self-sufficient Lab WebSocket broadcaster whenever parent did not supply callbacks
  const ensureInternalWs = useCallback(() => {
    if (onBroadcastSlide) return null;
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
  }, [onBroadcastSlide, broadcastMeta?.branchId]);

  useEffect(() => {
    return () => {
      if (internalWsRef.current) {
        internalWsRef.current.close();
        internalWsRef.current = null;
      }
    };
  }, []);

  const broadcastSlideFrame = useCallback(
    (frameDataUrl: string, targetSlide: RevisionSlide, idx: number, total: number) => {
      if (onBroadcastSlide) {
        onBroadcastSlide(frameDataUrl, targetSlide, idx, total);
        return;
      }
      setInternalBroadcasting(true);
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
        allowUnassignedLab: true
      };
      const ws = ensureInternalWs();
      ws?.send('trainer:screen_start', payload);
      ws?.send('trainer:screen_frame', { frame: frameDataUrl });
      fetch('/api/agent/trainer-screen-frame', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({ action: 'start', frame: frameDataUrl, ...payload })
      }).catch(() => {});
      setBroadcastFeedback('يتم البث المباشر للطلاب الآن (مع رسومات القلم)');
      window.setTimeout(() => setBroadcastFeedback(''), 3000);
    },
    [onBroadcastSlide, broadcastMeta, ensureInternalWs]
  );

  const stopSlideBroadcast = useCallback(() => {
    if (onStopBroadcast) {
      onStopBroadcast();
      return;
    }
    setInternalBroadcasting(false);
    internalWsRef.current?.send('trainer:screen_stop', {});
    fetch('/api/agent/trainer-screen-frame', {
      method: 'POST',
      headers: getStaffAuthHeaders(true),
      body: JSON.stringify({ action: 'stop' })
    }).catch(() => {});
    setBroadcastFeedback('');
  }, [onStopBroadcast]);

  // Clear whiteboard overlay & reset scroll when slide changes
  useEffect(() => {
    const c = canvasRef.current;
    if (c) {
      const ctx = c.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, c.width, c.height);
    }
    if (slideScrollRef.current) {
      slideScrollRef.current.scrollTop = 0;
    }
  }, [slide?.id]);

  // Lock page background scroll & sync browser fullscreen cleanly while presenting
  useEffect(() => {
    if (!isPresenting) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onFsChange = () => {
      // Allow user to stay in full-viewport overlay even if browser fullscreen is declined or exited via Esc
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [isPresenting]);

  // Keyboard navigation in Presentation Mode (Arrow keys + Escape + PageUp/PageDown)
  useEffect(() => {
    if (!isPresenting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleExitPresentation();
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        onChangeSlideIndex(Math.min(slides.length - 1, safeIndex + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        onChangeSlideIndex(Math.max(0, safeIndex - 1));
      } else if (e.key === 'ArrowDown') {
        if (slideScrollRef.current && slideScrollRef.current.scrollHeight > slideScrollRef.current.clientHeight + 4) {
          e.preventDefault();
          slideScrollRef.current.scrollBy({ top: 120, behavior: 'smooth' });
        }
      } else if (e.key === 'ArrowUp') {
        if (slideScrollRef.current && slideScrollRef.current.scrollTop > 0) {
          e.preventDefault();
          slideScrollRef.current.scrollBy({ top: -120, behavior: 'smooth' });
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPresenting, safeIndex, slides.length, onChangeSlideIndex]);

  // Auto-push updated slide when switching slides while already broadcasting
  useEffect(() => {
    if (!isBroadcasting || !slide) return;
    const t = window.setTimeout(() => {
      const frame = renderRevisionSlideToDataUrl(slide, 1280, 720, canvasRef.current);
      if (frame) broadcastSlideFrame(frame, slide, safeIndex, slides.length);
    }, 90);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slide?.id, isBroadcasting]);

  // Compute adaptive vertical density so dense slides fit cleanly on 1366x768 laptops with ZERO clipping
  const densityLevel = useMemo<'normal' | 'medium' | 'dense'>(() => {
    if (!slide) return 'normal';
    const totalBullets = slide.sections.reduce((acc, s) => acc + s.bullets.length, 0);
    const totalChars = slide.sections.reduce(
      (acc, s) => acc + s.bullets.reduce((bAcc, b) => bAcc + b.length, 0),
      0
    );
    const tableRows = slide.table?.rows?.length || 0;
    if (tableRows >= 5 || totalBullets >= 10 || totalChars >= 700) return 'dense';
    if (tableRows >= 3 || totalBullets >= 6 || totalChars >= 420) return 'medium';
    return 'normal';
  }, [slide]);

  if (!slide) {
    return (
      <div className="p-8 text-center rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-500">
        لا توجد شرائح للعرض حالياً
      </div>
    );
  }

  const pushCurrentSlideFrame = () => {
    const frame = renderRevisionSlideToDataUrl(slide, 1280, 720, canvasRef.current);
    if (frame) broadcastSlideFrame(frame, slide, safeIndex, slides.length);
  };

  const handleStartLivePresentation = (autoBroadcast = true) => {
    setIsPresenting(true);
    try {
      if (typeof document !== 'undefined' && !document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {}
    if (autoBroadcast) {
      window.setTimeout(() => pushCurrentSlideFrame(), 120);
    }
  };

  const handleExitPresentation = () => {
    setIsPresenting(false);
    setLaserPos(null);
    setDrawTool('none');
    try {
      if (typeof document !== 'undefined' && document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {}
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
    if (drawTool === 'none' || drawTool === 'laser') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    lastPointRef.current = getCanvasCoords(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (drawTool === 'laser') {
      const rect = e.currentTarget.getBoundingClientRect();
      setLaserPos({
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100,
        y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100
      });
      return;
    }
    if (!isDrawingRef.current || drawTool === 'none') return;
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx || !lastPointRef.current) return;
    const pt = getCanvasCoords(e);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (drawTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 34;
    } else if (drawTool === 'highlighter') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = `${penColor}55`;
      ctx.lineWidth = 26;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = penColor;
      ctx.lineWidth = 5;
    }
    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();

    lastPointRef.current = pt;

    if (isBroadcasting) {
      const now = Date.now();
      if (now - lastBroadcastAtRef.current >= 220) {
        lastBroadcastAtRef.current = now;
        pushCurrentSlideFrame();
      }
    }
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    if (isBroadcasting) {
      pushCurrentSlideFrame();
    }
  };

  // CRITICAL FIX: Forward wheel scroll from canvas overlay to the scrollable slide body so trainer can scroll EVEN while Pen/Highlighter is selected!
  const handleCanvasWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (slideScrollRef.current) {
      slideScrollRef.current.scrollTop += e.deltaY;
    }
  };

  const handleClearBoard = () => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (c && ctx) ctx.clearRect(0, 0, c.width, c.height);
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

  // Shared slide surface (TRUE LTR for English content, crisp bright light-mode, adaptive auto-fit typography + smooth scroll!)
  const renderSlideCanvas = (fullscreen: boolean) => {
    const bulletTextClass = fullscreen
      ? densityLevel === 'dense'
        ? 'space-y-1.5 text-sm sm:text-base lg:text-lg font-bold leading-snug'
        : densityLevel === 'medium'
        ? 'space-y-2 text-base sm:text-lg lg:text-xl font-bold leading-snug'
        : 'space-y-2.5 text-lg sm:text-xl lg:text-2xl font-bold leading-relaxed'
      : compact
      ? 'space-y-1.5 text-sm sm:text-base font-semibold leading-relaxed'
      : 'space-y-2 text-sm sm:text-lg font-semibold leading-relaxed';

    const secHeadingClass = fullscreen
      ? densityLevel === 'dense'
        ? 'text-base sm:text-lg'
        : 'text-lg sm:text-xl lg:text-2xl'
      : 'text-sm sm:text-base';

    const cardPaddingClass = fullscreen
      ? densityLevel === 'dense'
        ? 'p-3.5 sm:p-4 space-y-2'
        : 'p-4 sm:p-5 space-y-2.5'
      : 'p-4 space-y-2.5';

    return (
      <div
        className={`relative w-full overflow-hidden bg-white dark:bg-slate-900 ${
          fullscreen
            ? 'flex-1 min-h-0 flex flex-col'
            : 'rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm'
        }`}
      >
        {/* Crisp Light-Accent Slide Header (LTR English main title!) */}
        <div
          style={{
            background: `linear-gradient(90deg, ${slide.themeColor || '#2563eb'} 0%, #1d4ed8 100%)`
          }}
          className={`text-white flex items-center justify-between gap-4 shrink-0 ${
            fullscreen ? 'px-6 py-3 sm:px-8 sm:py-3.5' : compact ? 'px-4 py-3' : 'px-6 py-4'
          }`}
          dir="ltr"
        >
          <div className="min-w-0 text-left flex-1">
            <div
              className={`font-extrabold text-white/85 uppercase tracking-wider ${
                fullscreen ? 'text-xs sm:text-sm' : 'text-[11px]'
              }`}
            >
              {slide.subtitle || `Unit ${slide.unitNumber} · Lesson ${slide.lessonNumber}`}
            </div>
            <h3
              className={`font-black leading-tight text-white ${
                fullscreen
                  ? densityLevel === 'dense'
                    ? 'text-xl sm:text-2xl lg:text-3xl'
                    : 'text-2xl sm:text-3xl lg:text-4xl'
                  : compact
                  ? 'text-lg sm:text-xl'
                  : 'text-xl sm:text-3xl'
              }`}
            >
              {slide.titleEn}
            </h3>
          </div>
          <div className="text-right shrink-0" dir="rtl">
            <span
              className={`inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-white font-black ${
                fullscreen ? 'text-xs sm:text-sm mb-0.5' : 'text-[11px]'
              }`}
            >
              {safeIndex + 1} / {slides.length}
            </span>
            <div
              className={`font-black text-white/95 ${
                fullscreen ? 'text-base sm:text-lg' : compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
              }`}
            >
              {slide.titleAr}
            </div>
          </div>
        </div>

        {/* Scrollable Slide Body WITH anchored drawing canvas inside so scrolling works seamlessly & drawings stick to content! */}
        <div
          ref={slideScrollRef}
          dir="ltr"
          className={`relative bg-white dark:bg-slate-900 text-left ${
            fullscreen ? 'flex-1 min-h-0 overflow-y-auto' : ''
          }`}
        >
          <div
            className={`relative min-h-full ${
              fullscreen
                ? densityLevel === 'dense'
                  ? 'px-6 py-3.5 sm:px-8 sm:py-4 space-y-3'
                  : 'px-6 py-4 sm:px-8 sm:py-5 space-y-4'
                : compact
                ? 'p-4 space-y-3'
                : 'p-5 sm:p-6 space-y-4'
            }`}
          >
            <div
              className={`grid grid-cols-1 ${
                slide.sections.length >= 2 && !slide.table ? 'md:grid-cols-2' : ''
              } ${fullscreen ? (densityLevel === 'dense' ? 'gap-3.5' : 'gap-4') : 'gap-3.5'}`}
            >
              {slide.sections.map((sec, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl bg-slate-50/90 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 ${cardPaddingClass}`}
                >
                  <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-700 pb-1.5">
                    <span className={`font-black text-indigo-700 dark:text-indigo-300 text-left ${secHeadingClass}`}>
                      {sec.heading}
                    </span>
                    {sec.headingAr && (
                      <span
                        dir="rtl"
                        className={`font-bold text-slate-500 dark:text-slate-300 shrink-0 ${
                          fullscreen ? 'text-sm sm:text-base' : 'text-xs'
                        }`}
                      >
                        {sec.headingAr}
                      </span>
                    )}
                  </div>
                  <ul className={`text-slate-900 dark:text-slate-100 text-left ${bulletTextClass}`}>
                    {sec.bullets.map((b, bi) => (
                      <li key={bi} className="flex items-start gap-2.5">
                        <span
                          className={`rounded-full bg-indigo-600 shrink-0 ${
                            fullscreen && densityLevel !== 'dense' ? 'w-2.5 h-2.5 mt-2.5' : 'w-2 h-2 mt-2'
                          }`}
                        />
                        <span className="flex-1">{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {slide.table && (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                <table
                  className={`w-full text-left ${
                    fullscreen
                      ? densityLevel === 'dense'
                        ? 'text-sm sm:text-base'
                        : 'text-base sm:text-lg'
                      : 'text-xs sm:text-base'
                  }`}
                >
                  <thead>
                    <tr style={{ backgroundColor: slide.themeColor || '#2563eb' }} className="text-white">
                      {slide.table.headers.map((h, hi) => (
                        <th
                          key={hi}
                          className={
                            fullscreen
                              ? densityLevel === 'dense'
                                ? 'px-4 py-2 font-black'
                                : 'px-5 py-2.5 font-black'
                              : 'px-3.5 py-2.5 font-black'
                          }
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {slide.table.rows.map((row, ri) => (
                      <tr
                        key={ri}
                        className={
                          ri % 2 === 0 ? 'bg-slate-50/80 dark:bg-slate-800/60' : 'bg-white dark:bg-slate-900/40'
                        }
                      >
                        {row.map((cell, ci) => (
                          <td
                            key={ci}
                            className={`${
                              fullscreen
                                ? densityLevel === 'dense'
                                  ? 'px-4 py-2'
                                  : 'px-5 py-2.5'
                                : 'px-3.5 py-2.5'
                            } ${
                              ci === 0
                                ? 'font-black text-indigo-700 dark:text-indigo-300'
                                : 'font-semibold text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Crisp Light Key Takeaway Strip */}
            <div
              dir="rtl"
              className={`rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-center gap-2.5 font-black text-amber-950 dark:text-amber-100 ${
                fullscreen
                  ? densityLevel === 'dense'
                    ? 'px-4 py-2.5 text-sm sm:text-base'
                    : 'px-5 py-3 text-base sm:text-lg'
                  : 'px-4 py-2.5 text-xs sm:text-sm'
              }`}
            >
              <Sparkles className={`${fullscreen ? 'w-5 h-5' : 'w-4 h-4'} text-amber-500 shrink-0`} />
              <span>الخلاصة: {slide.keyTakeawayAr}</span>
            </div>

            {/* Laser Pointer Visual Dot */}
            {drawTool === 'laser' && laserPos && (
              <div
                className="pointer-events-none absolute z-30 w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500/90 ring-4 ring-rose-300/60 shadow-[0_0_20px_rgba(244,63,94,0.9)]"
                style={{ left: `${laserPos.x}%`, top: `${laserPos.y}%` }}
              />
            )}

            {/* Transparent Interactive Whiteboard Canvas Overlay anchored to full scrollable slide content */}
            <canvas
              ref={canvasRef}
              width={1280}
              height={720}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={handleCanvasWheel}
              onPointerLeave={() => {
                if (drawTool === 'laser') setLaserPos(null);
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
      </div>
    );
  };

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
        title="قلم للكتابة على الشريحة (عجلة الماوس تعمل للتمرير حتى أثناء التحديد)"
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
        title="مؤشر ليزر"
      >
        <Crosshair className="w-3.5 h-3.5" />
        <span>ليزر</span>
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
      <div className="flex items-center gap-1 px-1.5">
        {PEN_COLORS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setPenColor(c.hex);
              if (drawTool === 'none' || drawTool === 'eraser' || drawTool === 'laser') setDrawTool('pen');
            }}
            title={c.label}
            style={{ backgroundColor: c.hex }}
            className={`w-4.5 h-4.5 rounded-full cursor-pointer transition-transform ${
              penColor === c.hex ? 'ring-2 ring-offset-1 ring-slate-900 scale-110' : 'opacity-75 hover:opacity-100'
            }`}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={handleClearBoard}
        className="p-1.5 rounded-xl bg-white text-slate-600 border border-slate-200 hover:text-rose-600 hover:border-rose-300 cursor-pointer"
        title="مسح الرسم عن الشريحة"
      >
        <Trash2 className={isFullscreenBar ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
      </button>
      {isFullscreenBar && drawTool !== 'none' && (
        <button
          type="button"
          onClick={() => setDrawTool('none')}
          className="px-2 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-[11px] font-black flex items-center gap-1 cursor-pointer"
          title="إلغاء القلم للتمرير الحر"
        >
          <ArrowUpDown className="w-3.5 h-3.5" />
          <span>تمرير</span>
        </button>
      )}
    </div>
  );

  // TRUE FULL-VIEWPORT FULLSCREEN POWERPOINT OVERLAY PORTALED TO document.body (ZERO background bleed!)
  const fullscreenOverlay = isPresenting ? (
    <div
      className="fixed inset-0 z-[99999] w-screen h-screen bg-white dark:bg-slate-950 flex flex-col overflow-hidden"
      dir="rtl"
    >
      {/* Slide Canvas occupies 100% of available height above the sleek bottom dock */}
      {renderSlideCanvas(true)}

      {/* Sleek Light Floating Presentation Control Dock */}
      <div className="bg-slate-50/98 dark:bg-slate-900/98 border-t border-slate-200 dark:border-slate-700 px-4 py-2 shadow-lg flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        {/* Navigation */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safeIndex <= 0}
            onClick={() => onChangeSlideIndex(Math.max(0, safeIndex - 1))}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-slate-800 border border-slate-200 text-xs font-black disabled:opacity-40 flex items-center gap-1 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
            <span>السابقة</span>
          </button>
          <span className="px-3 py-1 rounded-xl bg-indigo-50 text-indigo-800 text-xs font-black tabular-nums border border-indigo-200">
            شريحة {safeIndex + 1} / {slides.length}
          </span>
          <button
            type="button"
            disabled={safeIndex >= slides.length - 1}
            onClick={() => onChangeSlideIndex(Math.min(slides.length - 1, safeIndex + 1))}
            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black disabled:opacity-40 flex items-center gap-1 cursor-pointer"
          >
            <span>التالية</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Drawing Tools */}
        {renderDrawingControls(true)}

        {/* Broadcast + Exit */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (isBroadcasting) {
                stopSlideBroadcast();
              } else {
                pushCurrentSlideFrame();
              }
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs ${
              isBroadcasting
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-sky-600 hover:bg-sky-500 text-white'
            }`}
          >
            {isBroadcasting ? <MonitorOff className="w-4 h-4" /> : <MonitorUp className="w-4 h-4" />}
            <span>{isBroadcasting ? 'إيقاف بث الطلاب' : 'بث الآن للطلاب'}</span>
          </button>

          <button
            type="button"
            onClick={handleExitPresentation}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-black flex items-center gap-1 cursor-pointer"
          >
            <Minimize2 className="w-4 h-4" />
            <span>إنهاء العرض</span>
          </button>
          <button
            type="button"
            onClick={handleExitPresentation}
            className="p-1.5 rounded-xl bg-white hover:bg-rose-100 text-slate-700 hover:text-rose-700 border border-slate-200 cursor-pointer"
            title="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  ) : null;

  // NORMAL PREVIEW MODE (+ Portaled Fullscreen Overlay when active)
  return (
    <div className="space-y-2.5" dir="rtl">
      {fullscreenOverlay && typeof document !== 'undefined'
        ? createPortal(fullscreenOverlay, document.body)
        : fullscreenOverlay}

      {/* Light Clean Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-black">
            <Eye className="w-3.5 h-3.5" />
            وضع المعاينة
          </span>
          {renderDrawingControls(false)}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => handleStartLivePresentation(true)}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
            title="تكبير الشريحة على كامل الشاشة في وضع العرض التقديمي مع بث مباشر للطلاب"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>عرض ملء الشاشة وبث للطلاب</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (isBroadcasting) stopSlideBroadcast();
              else pushCurrentSlideFrame();
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer ${
              isBroadcasting
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-sky-600 hover:bg-sky-500 text-white'
            }`}
          >
            {isBroadcasting ? <MonitorOff className="w-3.5 h-3.5" /> : <MonitorUp className="w-3.5 h-3.5" />}
            <span>{isBroadcasting ? 'إيقاف البث' : 'بث للطلاب'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportPptx}
            disabled={exportingPptx}
            className="px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 disabled:opacity-60 text-xs font-black flex items-center gap-1 cursor-pointer"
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
              className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:border-rose-400 text-xs font-black flex items-center gap-1"
            >
              <FileText className="w-3.5 h-3.5 text-rose-500" />
              <span>PDF</span>
            </a>
          )}
        </div>
      </div>

      {broadcastFeedback && (
        <div className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-xs font-black flex items-center gap-1.5">
          <MonitorUp className="w-3.5 h-3.5 text-sky-600" />
          <span>{broadcastFeedback}</span>
        </div>
      )}

      {/* Preview Slide Stage */}
      {renderSlideCanvas(false)}

      {/* Compact Slide Frame Strip */}
      {slides.length > 1 && (
        <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/60 p-2 rounded-xl border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            disabled={safeIndex <= 0}
            onClick={() => onChangeSlideIndex(Math.max(0, safeIndex - 1))}
            className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-black disabled:opacity-40 flex items-center gap-1 cursor-pointer shrink-0"
          >
            <ChevronRight className="w-3.5 h-3.5" />
            <span>السابقة</span>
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
                <span className="block max-w-[110px] truncate">{s.titleEn}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={safeIndex >= slides.length - 1}
            onClick={() => onChangeSlideIndex(Math.min(slides.length - 1, safeIndex + 1))}
            className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-black disabled:opacity-40 flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span>التالية</span>
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
