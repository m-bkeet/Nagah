import React, { useEffect, useRef, useState, useCallback } from 'react';
import { PenTool, Highlighter, Eraser, Undo2, Trash2, X } from 'lucide-react';

type StrokeTool = 'pen' | 'highlighter' | 'eraser';

interface Point {
  x: number; // normalized 0..1 relative to canvas width
  y: number; // normalized 0..1 relative to canvas height
}

interface Stroke {
  tool: StrokeTool;
  color: string;
  size: number;
  points: Point[];
}

interface BookletAnnotationLayerProps {
  fileKey: string;
  page: number;
  isAnnotating: boolean;
  onCloseAnnotating: () => void;
  disabled?: boolean;
}

const INK_COLORS = [
  { id: 'blue', value: '#2563eb', label: 'أزرق' },
  { id: 'red', value: '#dc2626', label: 'أحمر' },
  { id: 'green', value: '#059669', label: 'أخضر' },
  { id: 'black', value: '#0f172a', label: 'أسود' }
];

const getStorageKey = (fileKey: string, page: number) =>
  `nagah_booklet_notes_v1:${encodeURIComponent(fileKey || 'default')}:p${Math.max(1, page || 1)}`;

export const BookletAnnotationLayer: React.FC<BookletAnnotationLayerProps> = ({
  fileKey,
  page,
  isAnnotating,
  onCloseAnnotating,
  disabled = false
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef<boolean>(false);
  const currentStrokeRef = useRef<Stroke | null>(null);

  const [tool, setTool] = useState<StrokeTool>('pen');
  const [color, setColor] = useState<string>(INK_COLORS[0].value);
  const [strokes, setStrokes] = useState<Stroke[]>([]);

  const storageKey = getStorageKey(fileKey, page);

  // Load saved strokes for this booklet file & page
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setStrokes(parsed);
          return;
        }
      }
    } catch {}
    setStrokes([]);
  }, [storageKey]);

  const persistStrokes = useCallback(
    (next: Stroke[]) => {
      try {
        if (next.length === 0) {
          localStorage.removeItem(storageKey);
        } else {
          // Keep storage compact (~250 strokes max per page)
          localStorage.setItem(storageKey, JSON.stringify(next.slice(-250)));
        }
      } catch {}
    },
    [storageKey]
  );

  const drawStroke = (ctx: CanvasRenderingContext2D, stroke: Stroke, w: number, h: number) => {
    if (!stroke.points || stroke.points.length === 0) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (stroke.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = stroke.size * 4;
    } else if (stroke.tool === 'highlighter') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.32;
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.size * 4.5;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.size;
    }

    ctx.beginPath();
    const first = stroke.points[0];
    ctx.moveTo(first.x * w, first.y * h);
    if (stroke.points.length === 1) {
      ctx.lineTo(first.x * w + 0.5, first.y * h + 0.5);
    } else {
      for (let i = 1; i < stroke.points.length; i++) {
        const pt = stroke.points[i];
        ctx.lineTo(pt.x * w, pt.y * h);
      }
    }
    ctx.stroke();
    ctx.restore();
  };

  const redraw = useCallback(
    (list: Stroke[], live?: Stroke | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      for (const s of list) drawStroke(ctx, s, w, h);
      if (live) drawStroke(ctx, live, w, h);
    },
    []
  );

  // Sync canvas resolution cleanly with container size
  useEffect(() => {
    const syncSize = () => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const nextW = Math.max(1, Math.round(rect.width * dpr));
      const nextH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      redraw(strokes, currentStrokeRef.current);
    };

    syncSize();
    const observer = new ResizeObserver(syncSize);
    if (containerRef.current) observer.observe(containerRef.current);
    window.addEventListener('resize', syncSize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', syncSize);
    };
  }, [strokes, redraw]);

  const getNormPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)))
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isAnnotating || disabled) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    drawingRef.current = true;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const stroke: Stroke = {
      tool,
      color: tool === 'highlighter' ? '#facc15' : color,
      size: Math.round((tool === 'pen' ? 3 : 4) * dpr),
      points: [getNormPoint(e)]
    };
    currentStrokeRef.current = stroke;
    redraw(strokes, stroke);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !currentStrokeRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const pt = getNormPoint(e);
    currentStrokeRef.current.points.push(pt);
    redraw(strokes, currentStrokeRef.current);
  };

  const finishStroke = () => {
    if (!drawingRef.current || !currentStrokeRef.current) return;
    drawingRef.current = false;
    const finished = currentStrokeRef.current;
    currentStrokeRef.current = null;
    setStrokes((prev) => {
      const next = [...prev, finished];
      persistStrokes(next);
      return next;
    });
  };

  const handleUndo = () => {
    setStrokes((prev) => {
      if (prev.length === 0) return prev;
      const next = prev.slice(0, -1);
      persistStrokes(next);
      return next;
    });
  };

  const handleClear = () => {
    setStrokes([]);
    persistStrokes([]);
  };

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-20 pointer-events-none"
      aria-label="طبقة الحل والرسم على الملزمة"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        style={{ touchAction: isAnnotating && !disabled ? 'none' : 'auto' }}
        className={`w-full h-full block ${
          isAnnotating && !disabled ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'
        }`}
      />

      {isAnnotating && !disabled && (
        <div
          dir="rtl"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[170] pointer-events-auto flex items-center gap-1.5 flex-wrap justify-center bg-slate-900/95 text-white border border-white/20 rounded-2xl px-2.5 py-1.5 shadow-2xl backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setTool('pen')}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
              tool === 'pen' ? 'bg-sky-500 text-slate-950 font-black' : 'bg-white/10 hover:bg-white/20'
            }`}
            title="قلم للحل"
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>قلم</span>
          </button>
          <button
            type="button"
            onClick={() => setTool('highlighter')}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
              tool === 'highlighter' ? 'bg-amber-400 text-slate-950 font-black' : 'bg-white/10 hover:bg-white/20'
            }`}
            title="تحديد مهم"
          >
            <Highlighter className="w-3.5 h-3.5" />
            <span>تحديد</span>
          </button>
          <button
            type="button"
            onClick={() => setTool('eraser')}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
              tool === 'eraser' ? 'bg-rose-500 text-white font-black' : 'bg-white/10 hover:bg-white/20'
            }`}
            title="ممحاة"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>ممحاة</span>
          </button>

          {tool === 'pen' && (
            <div className="flex items-center gap-1 px-1.5 border-x border-white/15">
              {INK_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColor(c.value)}
                  title={c.label}
                  className={`w-5 h-5 rounded-full border-2 cursor-pointer transition-transform ${
                    color === c.value ? 'border-white scale-115' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.value }}
                />
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleUndo}
            disabled={strokes.length === 0}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 cursor-pointer"
            title="تراجع"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={strokes.length === 0}
            className="p-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/40 text-rose-200 disabled:opacity-35 cursor-pointer"
            title="مسح حل الصفحة"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onCloseAnnotating}
            className="px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer"
            title="إيقاف القلم والعودة للتمرير والتصفح الحر"
          >
            <X className="w-3.5 h-3.5" />
            <span>تم / تصفح</span>
          </button>
        </div>
      )}
    </div>
  );
};
