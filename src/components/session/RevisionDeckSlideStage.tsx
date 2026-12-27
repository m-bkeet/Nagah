import React, { useEffect, useRef, useState } from 'react';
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
  X
} from 'lucide-react';
import { RevisionSlide } from '../../data/grade6IctFinalRevision';
import { exportRevisionDeckToPptx, renderRevisionSlideToDataUrl } from '../../utils/revisionPptxExporter';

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
  isBroadcasting = false,
  onBroadcastSlide,
  onStopBroadcast,
  compact = false
}) => {
  const safeIndex = Math.max(0, Math.min(slides.length - 1, activeSlideIndex));
  const slide = slides[safeIndex];
  const [drawTool, setDrawTool] = useState<'none' | 'pen' | 'highlighter' | 'eraser' | 'laser'>('none');
  const [penColor, setPenColor] = useState<string>('#ef4444');
  const [exportingPptx, setExportingPptx] = useState(false);
  const [isPresenting, setIsPresenting] = useState(false);
  const [laserPos, setLaserPos] = useState<{ x: number; y: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const lastBroadcastAtRef = useRef<number>(0);

  // Clear whiteboard overlay when slide changes
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, c.width, c.height);
  }, [slide?.id]);

  // Keyboard navigation in Presentation Mode (Arrow keys + Escape)
  useEffect(() => {
    if (!isPresenting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPresenting(false);
        setLaserPos(null);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') {
        e.preventDefault();
        onChangeSlideIndex(Math.min(slides.length - 1, safeIndex + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        onChangeSlideIndex(Math.max(0, safeIndex - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPresenting, safeIndex, slides.length, onChangeSlideIndex]);

  // Auto-push updated slide when switching slides while already broadcasting
  useEffect(() => {
    if (!isBroadcasting || !slide || !onBroadcastSlide) return;
    const t = window.setTimeout(() => {
      const frame = renderRevisionSlideToDataUrl(slide, 1280, 720, canvasRef.current);
      if (frame) onBroadcastSlide(frame, slide, safeIndex, slides.length);
    }, 90);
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

  const pushCurrentSlideFrame = () => {
    if (!onBroadcastSlide) return;
    const frame = renderRevisionSlideToDataUrl(slide, 1280, 720, canvasRef.current);
    if (frame) onBroadcastSlide(frame, slide, safeIndex, slides.length);
  };

  const handleStartLivePresentation = () => {
    setIsPresenting(true);
    if (onBroadcastSlide) {
      window.setTimeout(() => pushCurrentSlideFrame(), 80);
    }
  };

  const handleExitPresentation = () => {
    setIsPresenting(false);
    setLaserPos(null);
    setDrawTool('none');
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

    if (isBroadcasting && onBroadcastSlide) {
      const now = Date.now();
      if (now - lastBroadcastAtRef.current >= 260) {
        lastBroadcastAtRef.current = now;
        pushCurrentSlideFrame();
      }
    }
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    if (isBroadcasting && onBroadcastSlide) {
      pushCurrentSlideFrame();
    }
  };

  const handleClearBoard = () => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (c && ctx) ctx.clearRect(0, 0, c.width, c.height);
    if (isBroadcasting && onBroadcastSlide) pushCurrentSlideFrame();
  };

  const handleExportPptx = async () => {
    setExportingPptx(true);
    try {
      await exportRevisionDeckToPptx(pptxFileName, slides);
    } finally {
      setExportingPptx(false);
    }
  };

  // Shared slide surface (TRUE LTR for English content, crisp bright light-mode, LARGE readable fonts!)
  const renderSlideCanvas = (fullscreen: boolean) => (
    <div
      className={`relative w-full overflow-hidden bg-white dark:bg-slate-900 ${
        fullscreen
          ? 'flex-1 rounded-2xl border-2 border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col'
          : 'rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm'
      }`}
    >
      {/* Crisp Light-Accent Slide Header (LTR English main title!) */}
      <div
        style={{
          background: `linear-gradient(90deg, ${slide.themeColor || '#2563eb'} 0%, #1d4ed8 100%)`
        }}
        className={`text-white flex items-center justify-between gap-4 shrink-0 ${
          fullscreen ? 'px-7 py-5' : compact ? 'px-4 py-3' : 'px-6 py-4'
        }`}
        dir="ltr"
      >
        <div className="min-w-0 text-left flex-1">
          <div
            className={`font-extrabold text-white/85 uppercase tracking-wider ${
              fullscreen ? 'text-sm mb-1' : 'text-[11px]'
            }`}
          >
            {slide.subtitle || `Unit ${slide.unitNumber} · Lesson ${slide.lessonNumber}`}
          </div>
          <h3
            className={`font-black leading-tight text-white ${
              fullscreen
                ? 'text-2xl sm:text-4xl'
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
              fullscreen ? 'text-sm mb-1' : 'text-[11px]'
            }`}
          >
            {safeIndex + 1} / {slides.length}
          </span>
          <div
            className={`font-black text-white/95 ${
              fullscreen ? 'text-lg sm:text-xl' : compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
            }`}
          >
            {slide.titleAr}
          </div>
        </div>
      </div>

      {/* Crisp Light Slide Body — STRICTLY LTR FOR ENGLISH! */}
      <div
        dir="ltr"
        className={`bg-white dark:bg-slate-900 text-left ${
          fullscreen ? 'flex-1 overflow-y-auto px-8 py-6 space-y-5' : compact ? 'p-4 space-y-3' : 'p-5 sm:p-6 space-y-4'
        }`}
      >
        <div
          className={`grid grid-cols-1 ${
            slide.sections.length >= 2 && !slide.table ? 'md:grid-cols-2' : ''
          } ${fullscreen ? 'gap-5' : 'gap-3.5'}`}
        >
          {slide.sections.map((sec, idx) => (
            <div
              key={idx}
              className={`rounded-2xl bg-slate-50/90 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 ${
                fullscreen ? 'p-5 sm:p-6 space-y-3.5' : 'p-4 space-y-2.5'
              }`}
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-700 pb-2">
                <span
                  className={`font-black text-indigo-700 dark:text-indigo-300 text-left ${
                    fullscreen ? 'text-xl sm:text-2xl' : 'text-sm sm:text-base'
                  }`}
                >
                  {sec.heading}
                </span>
                {sec.headingAr && (
                  <span
                    dir="rtl"
                    className={`font-bold text-slate-500 dark:text-slate-300 shrink-0 ${
                      fullscreen ? 'text-base' : 'text-xs'
                    }`}
                  >
                    {sec.headingAr}
                  </span>
                )}
              </div>
              <ul
                className={`text-slate-900 dark:text-slate-100 text-left ${
                  fullscreen
                    ? 'space-y-3 text-lg sm:text-2xl font-bold leading-relaxed'
                    : compact
                    ? 'space-y-2 text-sm sm:text-base font-semibold leading-relaxed'
                    : 'space-y-2 text-sm sm:text-lg font-semibold leading-relaxed'
                }`}
              >
                {sec.bullets.map((b, bi) => (
                  <li key={bi} className="flex items-start gap-2.5">
                    <span
                      className={`rounded-full bg-indigo-600 shrink-0 ${
                        fullscreen ? 'w-2.5 h-2.5 mt-3' : 'w-2 h-2 mt-2'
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
                fullscreen ? 'text-base sm:text-xl' : 'text-xs sm:text-base'
              }`}
            >
              <thead>
                <tr style={{ backgroundColor: slide.themeColor || '#2563eb' }} className="text-white">
                  {slide.table.headers.map((h, hi) => (
                    <th key={hi} className={fullscreen ? 'px-5 py-3.5 font-black' : 'px-3.5 py-2.5 font-black'}>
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
                        className={`${fullscreen ? 'px-5 py-3' : 'px-3.5 py-2.5'} ${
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
            fullscreen ? 'px-6 py-4 text-lg sm:text-xl' : 'px-4 py-2.5 text-xs sm:text-sm'
          }`}
        >
          <Sparkles className={`${fullscreen ? 'w-6 h-6' : 'w-4 h-4'} text-amber-500 shrink-0`} />
          <span>الخلاصة: {slide.keyTakeawayAr}</span>
        </div>
      </div>

      {/* Laser Pointer Visual Dot */}
      {drawTool === 'laser' && laserPos && (
        <div
          className="pointer-events-none absolute z-30 w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500/90 ring-4 ring-rose-300/60 shadow-[0_0_20px_rgba(244,63,94,0.9)]"
          style={{ left: `${laserPos.x}%`, top: `${laserPos.y}%` }}
        />
      )}

      {/* Transparent Interactive Whiteboard Canvas Overlay */}
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          if (drawTool === 'laser') setLaserPos(null);
        }}
        className={`absolute inset-0 w-full h-full touch-none z-20 ${
          drawTool === 'none'
            ? 'pointer-events-none'
            : drawTool === 'laser'
            ? 'pointer-events-auto cursor-none'
            : 'pointer-events-auto cursor-crosshair'
        }`}
      />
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
        title="قلم للكتابة على الشريحة"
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
    </div>
  );

  // FULLSCREEN POWERPOINT PRESENTATION MODE
  if (isPresenting) {
    return (
      <div
        className="fixed inset-0 z-[1300] bg-slate-100 dark:bg-slate-950 p-3 sm:p-4 flex flex-col gap-3"
        dir="rtl"
      >
        {/* Slide Canvas takes almost the entire screen! */}
        {renderSlideCanvas(true)}

        {/* Sleek Light Floating Presentation Control Dock */}
        <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-2.5 shadow-xl flex flex-wrap items-center justify-between gap-3 shrink-0">
          {/* Navigation */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safeIndex <= 0}
              onClick={() => onChangeSlideIndex(Math.max(0, safeIndex - 1))}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-800 border border-slate-200 text-xs font-black disabled:opacity-40 flex items-center gap-1 cursor-pointer"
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
            {onBroadcastSlide && (
              <button
                type="button"
                onClick={() => {
                  if (isBroadcasting && onStopBroadcast) {
                    onStopBroadcast();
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
            )}
            <button
              type="button"
              onClick={handleExitPresentation}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-black flex items-center gap-1 cursor-pointer"
            >
              <Minimize2 className="w-4 h-4" />
              <span>إنهاء العرض</span>
            </button>
            <button
              type="button"
              onClick={handleExitPresentation}
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-700 cursor-pointer"
              title="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // NORMAL PREVIEW MODE
  return (
    <div className="space-y-2.5" dir="rtl">
      {/* Light Clean Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-black">
            <Eye className="w-3.5 h-3.5" />
            وضع المعاينة
          </span>
          {renderDrawingControls(false)}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={handleStartLivePresentation}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
            title="تكبير الشريحة على كامل الشاشة في وضع العرض التقديمي مع بدء البث للطلاب"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>{onBroadcastSlide ? 'بدء العرض والبث (ملء الشاشة)' : 'تكبير العرض (ملء الشاشة)'}</span>
          </button>

          {isBroadcasting && onStopBroadcast && (
            <button
              type="button"
              onClick={onStopBroadcast}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
            >
              <MonitorOff className="w-3.5 h-3.5" />
              <span>إيقاف البث</span>
            </button>
          )}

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
