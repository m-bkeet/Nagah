import React, { useState, useRef, useEffect } from 'react';
import { 
  SmartToolId, 
  OverlayMode, 
  SmartToolSettings, 
  AnnotationElement, 
  DEFAULT_SMART_TOOL_SETTINGS 
} from '../types/smartToolsEngine';
import { 
  PenTool, 
  Highlighter, 
  Flame, 
  Search, 
  Moon, 
  MoveRight, 
  Square, 
  Type, 
  Undo, 
  Trash2, 
  MousePointer, 
  Eye, 
  EyeOff, 
  X, 
  Settings, 
  Sliders
} from 'lucide-react';

interface SmartToolsOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SmartToolsOverlay: React.FC<SmartToolsOverlayProps> = ({ isOpen, onClose }) => {
  const [activeTool, setActiveTool] = useState<SmartToolId | null>('PEN');
  const [overlayMode, setOverlayMode] = useState<OverlayMode>('DRAW');
  const [settings, setSettings] = useState<SmartToolSettings>(DEFAULT_SMART_TOOL_SETTINGS);
  const [annotations, setAnnotations] = useState<AnnotationElement[]>([]);
  const [redoStack, setRedoStack] = useState<AnnotationElement[][]>([]);
  
  // Drawing states
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPoints, setCurrentPoints] = useState<{ x: number; y: number }[]>([]);
  
  // Spotlight & Laser coordinates
  const [mousePos, setMousePos] = useState({ x: 500, y: 300 });

  // Text note creation prompt
  const [textInputPos, setTextInputPos] = useState<{ x: number; y: number } | null>(null);
  const [textInputValue, setTextInputValue] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Redraw canvas on annotations change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    annotations.forEach(ann => {
      ctx.save();
      if (ann.type === 'pen' && ann.points && ann.points.length > 1) {
        ctx.strokeStyle = ann.color;
        ctx.lineWidth = ann.size;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(ann.points[0].x, ann.points[0].y);
        for (let i = 1; i < ann.points.length; i++) {
          ctx.lineTo(ann.points[i].x, ann.points[i].y);
        }
        ctx.stroke();
      } else if (ann.type === 'highlighter' && ann.points && ann.points.length > 1) {
        ctx.strokeStyle = ann.color;
        ctx.lineWidth = ann.size;
        ctx.globalAlpha = ann.opacity || 0.4;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(ann.points[0].x, ann.points[0].y);
        for (let i = 1; i < ann.points.length; i++) {
          ctx.lineTo(ann.points[i].x, ann.points[i].y);
        }
        ctx.stroke();
      } else if (ann.type === 'shape') {
        ctx.strokeStyle = ann.color;
        ctx.lineWidth = ann.size;
        ctx.fillStyle = ann.color + '33'; // transparent fill
        if (ann.shapeType === 'rectangle' && ann.startX !== undefined && ann.startY !== undefined && ann.endX !== undefined && ann.endY !== undefined) {
          const w = ann.endX - ann.startX;
          const h = ann.endY - ann.startY;
          ctx.fillRect(ann.startX, ann.startY, w, h);
          ctx.strokeRect(ann.startX, ann.startY, w, h);
        } else if (ann.shapeType === 'circle' && ann.startX !== undefined && ann.startY !== undefined && ann.endX !== undefined && ann.endY !== undefined) {
          const rx = Math.abs(ann.endX - ann.startX) / 2;
          const ry = Math.abs(ann.endY - ann.startY) / 2;
          const cx = ann.startX + (ann.endX - ann.startX) / 2;
          const cy = ann.startY + (ann.endY - ann.startY) / 2;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
          ctx.fill();
          ctx.stroke();
        }
      } else if (ann.type === 'arrow' && ann.startX !== undefined && ann.startY !== undefined && ann.endX !== undefined && ann.endY !== undefined) {
        ctx.strokeStyle = ann.color;
        ctx.lineWidth = ann.size;
        ctx.beginPath();
        ctx.moveTo(ann.startX, ann.startY);
        ctx.lineTo(ann.endX, ann.endY);
        ctx.stroke();
        // Arrow head
        const angle = Math.atan2(ann.endY - ann.startY, ann.endX - ann.startX);
        ctx.beginPath();
        ctx.moveTo(ann.endX, ann.endY);
        ctx.lineTo(ann.endX - 15 * Math.cos(angle - Math.PI / 6), ann.endY - 15 * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(ann.endX - 15 * Math.cos(angle + Math.PI / 6), ann.endY - 15 * Math.sin(angle + Math.PI / 6));
        ctx.fillStyle = ann.color;
        ctx.fill();
      } else if (ann.type === 'text' && ann.text && ann.x !== undefined && ann.y !== undefined) {
        ctx.fillStyle = ann.color;
        ctx.font = `${ann.size}px sans-serif`;
        ctx.fillText(ann.text, ann.x, ann.y);
      }
      ctx.restore();
    });
  }, [annotations]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (overlayMode === 'CLICK_THROUGH') return;
    const { clientX, clientY } = e;

    if (activeTool === 'PEN' || activeTool === 'HIGHLIGHTER') {
      setIsDrawing(true);
      setCurrentPoints([{ x: clientX, y: clientY }]);
    } else if (activeTool === 'TEXT_NOTE') {
      setTextInputPos({ x: clientX, y: clientY });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || overlayMode === 'CLICK_THROUGH') return;
    const { clientX, clientY } = e;

    if (activeTool === 'PEN' || activeTool === 'HIGHLIGHTER') {
      setCurrentPoints(prev => [...prev, { x: clientX, y: clientY }]);

      // Draw live preview stroke
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.strokeStyle = activeTool === 'PEN' ? settings.penColor : settings.highlighterColor;
      ctx.lineWidth = activeTool === 'PEN' ? settings.penSize : settings.highlighterSize;
      ctx.globalAlpha = activeTool === 'HIGHLIGHTER' ? settings.highlighterOpacity : 1.0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (currentPoints.length > 0) {
        const last = currentPoints[currentPoints.length - 1];
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(clientX, clientY);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  const handleMouseUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);

    if ((activeTool === 'PEN' || activeTool === 'HIGHLIGHTER') && currentPoints.length > 1) {
      const newAnn: AnnotationElement = {
        id: `ANN-${Date.now()}`,
        type: activeTool === 'PEN' ? 'pen' : 'highlighter',
        color: activeTool === 'PEN' ? settings.penColor : settings.highlighterColor,
        size: activeTool === 'PEN' ? settings.penSize : settings.highlighterSize,
        opacity: activeTool === 'HIGHLIGHTER' ? settings.highlighterOpacity : 1.0,
        points: currentPoints
      };
      setAnnotations(prev => [...prev, newAnn]);
      setRedoStack([]);
    }
    setCurrentPoints([]);
  };

  const handleUndo = () => {
    if (annotations.length === 0) return;
    const last = annotations[annotations.length - 1];
    setAnnotations(prev => prev.slice(0, -1));
    setRedoStack(prev => [...prev, [last]]);
  };

  const handleClear = () => {
    setAnnotations([]);
    setRedoStack([]);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] pointer-events-none select-none font-sans" dir="rtl">
      {/* Canvas Drawing Layer */}
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        className={`absolute inset-0 w-full h-full ${
          overlayMode === 'CLICK_THROUGH' ? 'pointer-events-none' : 'pointer-events-auto cursor-crosshair'
        }`}
      />

      {/* Spotlight Effect Overlay */}
      {activeTool === 'SPOTLIGHT' && (
        <div 
          className="absolute inset-0 pointer-events-none transition-all duration-75"
          style={{
            background: `radial-gradient(circle ${settings.spotlightRadius}px at ${mousePos.x}px ${mousePos.y}px, transparent 0%, rgba(0, 0, 0, 0.85) 100%)`
          }}
        />
      )}

      {/* Screen Dimmer Overlay */}
      {activeTool === 'DIMMER' && (
        <div 
          className="absolute inset-0 pointer-events-none bg-black transition-all"
          style={{ opacity: settings.dimmerOpacity }}
        />
      )}

      {/* Laser Pointer Red Dot */}
      {activeTool === 'LASER' && (
        <div 
          className="absolute w-6 h-6 rounded-full bg-red-500/80 shadow-[0_0_15px_#ff0000] pointer-events-none transform -translate-x-1/2 -translate-y-1/2 animate-ping"
          style={{ left: mousePos.x, top: mousePos.y }}
        />
      )}

      {/* Text Note Modal Prompt */}
      {textInputPos && (
        <div 
          className="absolute pointer-events-auto bg-slate-900/95 border border-purple-500/50 p-3 rounded-xl shadow-2xl space-y-2 z-[10000]"
          style={{ left: textInputPos.x, top: textInputPos.y }}
        >
          <div className="flex items-center justify-between text-xs text-white font-bold">
            <span>إضافة ملاحظة نصية عائمة</span>
            <button onClick={() => setTextInputPos(null)} className="text-slate-400 hover:text-white"><X size={14} /></button>
          </div>
          <input
            type="text"
            autoFocus
            value={textInputValue}
            onChange={(e) => setTextInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && textInputValue.trim()) {
                setAnnotations(prev => [...prev, {
                  id: `ANN-${Date.now()}`,
                  type: 'text',
                  color: settings.textColor,
                  size: settings.textSize,
                  text: textInputValue,
                  x: textInputPos.x,
                  y: textInputPos.y
                }]);
                setTextInputValue('');
                setTextInputPos(null);
              }
            }}
            placeholder="اكتب النص واضغط Enter..."
            className="w-48 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-purple-500"
          />
        </div>
      )}

      {/* Floating Smart Toolbar */}
      <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 pointer-events-auto bg-slate-950/90 backdrop-blur-md border border-slate-800/90 px-3 py-2 rounded-2xl shadow-2xl flex items-center gap-2 text-white">
        {/* Tools */}
        <div className="flex items-center gap-1 border-l border-slate-800 pl-2">
          <button
            onClick={() => { setActiveTool('PEN'); setOverlayMode('DRAW'); }}
            className={`p-2 rounded-xl transition-all cursor-pointer flex items-center gap-1 text-xs font-bold ${
              activeTool === 'PEN' && overlayMode === 'DRAW' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-900 hover:text-white'
            }`}
            title="قلم الرسم الحر (Pen)"
          >
            <PenTool size={16} />
            <span className="hidden md:inline">قلم</span>
          </button>

          <button
            onClick={() => { setActiveTool('HIGHLIGHTER'); setOverlayMode('DRAW'); }}
            className={`p-2 rounded-xl transition-all cursor-pointer flex items-center gap-1 text-xs font-bold ${
              activeTool === 'HIGHLIGHTER' && overlayMode === 'DRAW' ? 'bg-amber-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-900 hover:text-white'
            }`}
            title="قلم التحديد (Highlighter)"
          >
            <Highlighter size={16} />
            <span className="hidden md:inline">تحديد</span>
          </button>

          <button
            onClick={() => { setActiveTool('LASER'); setOverlayMode('PRESENTATION'); }}
            className={`p-2 rounded-xl transition-all cursor-pointer flex items-center gap-1 text-xs font-bold ${
              activeTool === 'LASER' ? 'bg-red-600 text-white shadow-md animate-pulse' : 'text-slate-400 hover:bg-slate-900 hover:text-white'
            }`}
            title="المؤشر الليزري (Laser Pointer)"
          >
            <Flame size={16} />
            <span className="hidden md:inline">ليزر</span>
          </button>

          <button
            onClick={() => { setActiveTool('SPOTLIGHT'); setOverlayMode('PRESENTATION'); }}
            className={`p-2 rounded-xl transition-all cursor-pointer flex items-center gap-1 text-xs font-bold ${
              activeTool === 'SPOTLIGHT' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-900 hover:text-white'
            }`}
            title="مصباح التركيز (Spotlight)"
          >
            <Search size={16} />
            <span className="hidden md:inline">تركيز</span>
          </button>

          <button
            onClick={() => { setActiveTool('DIMMER'); setOverlayMode('PRESENTATION'); }}
            className={`p-2 rounded-xl transition-all cursor-pointer flex items-center gap-1 text-xs font-bold ${
              activeTool === 'DIMMER' ? 'bg-slate-700 text-white shadow-md' : 'text-slate-400 hover:bg-slate-900 hover:text-white'
            }`}
            title="تعتيم الشاشة (Dimmer)"
          >
            <Moon size={16} />
            <span className="hidden md:inline">تعتيم</span>
          </button>

          <button
            onClick={() => { setActiveTool('TEXT_NOTE'); setOverlayMode('DRAW'); }}
            className={`p-2 rounded-xl transition-all cursor-pointer flex items-center gap-1 text-xs font-bold ${
              activeTool === 'TEXT_NOTE' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-900 hover:text-white'
            }`}
            title="ملاحظة نصية (Text Note)"
          >
            <Type size={16} />
            <span className="hidden md:inline">نص</span>
          </button>
        </div>

        {/* Click-Through Mode Toggle */}
        <div className="flex items-center gap-1 border-l border-slate-800 pl-2">
          <button
            onClick={() => setOverlayMode(overlayMode === 'CLICK_THROUGH' ? 'DRAW' : 'CLICK_THROUGH')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              overlayMode === 'CLICK_THROUGH' ? 'bg-emerald-600 text-white animate-bounce' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
            title="المرور من خلال الأدوات (Click-Through)"
          >
            <MousePointer size={14} />
            <span>{overlayMode === 'CLICK_THROUGH' ? 'Click-Through مفعل' : 'تفاعل الشاشة'}</span>
          </button>
        </div>

        {/* Canvas Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={handleUndo}
            className="p-2 hover:bg-slate-900 rounded-xl text-slate-400 hover:text-white transition-all cursor-pointer"
            title="تراجع (Undo)"
          >
            <Undo size={16} />
          </button>

          <button
            onClick={handleClear}
            className="p-2 hover:bg-red-600/20 hover:text-red-400 rounded-xl text-slate-400 transition-all cursor-pointer"
            title="مسح الكل (Clear All)"
          >
            <Trash2 size={16} />
          </button>

          <button
            onClick={onClose}
            className="p-2 hover:bg-red-600 text-slate-400 hover:text-white rounded-xl transition-all cursor-pointer ml-1 border border-slate-800"
            title="إغلاق الأدوات الذكية"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
