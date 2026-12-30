import React, { useState, useRef, useEffect } from 'react';
import { 
  PenTool, 
  Highlighter, 
  Eraser, 
  Square, 
  Circle, 
  Triangle, 
  Type, 
  Undo, 
  Redo, 
  Trash2, 
  Download, 
  Grid, 
  FileText, 
  Plus, 
  ChevronRight, 
  ChevronLeft, 
  X,
  Palette
} from 'lucide-react';

interface WhiteboardElement {
  id: string;
  type: 'pen' | 'highlighter' | 'eraser' | 'shape' | 'text';
  color: string;
  size: number;
  points?: { x: number; y: number }[];
  shapeType?: 'rectangle' | 'circle' | 'triangle' | 'line';
  startX?: number;
  startY?: number;
  endX?: number;
  endY?: number;
  text?: string;
  x?: number;
  y?: number;
}

interface WhiteboardPage {
  pageNumber: number;
  background: 'plain' | 'grid' | 'ruled';
  elements: WhiteboardElement[];
}

interface SmartWhiteboardProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SmartWhiteboardModal: React.FC<SmartWhiteboardProps> = ({ isOpen, onClose }) => {
  const [pages, setPages] = useState<WhiteboardPage[]>([
    { pageNumber: 1, background: 'grid', elements: [] }
  ]);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [tool, setTool] = useState<'pen' | 'highlighter' | 'eraser' | 'shape' | 'text'>('pen');
  const [color, setColor] = useState('#2563eb'); // blue
  const [size, setSize] = useState(4);
  const [shapeType, setShapeType] = useState<'rectangle' | 'circle' | 'triangle' | 'line'>('rectangle');
  const [bgType, setBgType] = useState<'plain' | 'grid' | 'ruled'>('grid');

  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPoints, setCurrentPoints] = useState<{ x: number; y: number }[]>([]);
  const [redoStack, setRedoStack] = useState<WhiteboardElement[][]>([]);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const currentPage = pages[currentPageIndex] || pages[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.parentElement?.clientWidth || 1200;
    canvas.height = canvas.parentElement?.clientHeight || 700;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw background
    if (currentPage.background === 'grid') {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      const step = 40;
      for (let x = 0; x < canvas.width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }
    } else if (currentPage.background === 'ruled') {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      const step = 50;
      for (let y = step; y < canvas.height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }
    }

    // Render elements
    currentPage.elements.forEach(el => {
      ctx.save();
      if ((el.type === 'pen' || el.type === 'highlighter' || el.type === 'eraser') && el.points && el.points.length > 1) {
        ctx.strokeStyle = el.type === 'eraser' ? '#ffffff' : el.color;
        ctx.lineWidth = el.type === 'eraser' ? el.size * 3 : el.size;
        ctx.globalAlpha = el.type === 'highlighter' ? 0.35 : 1.0;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(el.points[0].x, el.points[0].y);
        for (let i = 1; i < el.points.length; i++) {
          ctx.lineTo(el.points[i].x, el.points[i].y);
        }
        ctx.stroke();
      } else if (el.type === 'shape' && el.startX !== undefined && el.startY !== undefined && el.endX !== undefined && el.endY !== undefined) {
        ctx.strokeStyle = el.color;
        ctx.lineWidth = el.size;
        ctx.fillStyle = el.color + '22';
        if (el.shapeType === 'rectangle') {
          const w = el.endX - el.startX;
          const h = el.endY - el.startY;
          ctx.fillRect(el.startX, el.startY, w, h);
          ctx.strokeRect(el.startX, el.startY, w, h);
        } else if (el.shapeType === 'circle') {
          const rx = Math.abs(el.endX - el.startX) / 2;
          const ry = Math.abs(el.endY - el.startY) / 2;
          const cx = el.startX + (el.endX - el.startX) / 2;
          const cy = el.startY + (el.endY - el.startY) / 2;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
          ctx.fill();
          ctx.stroke();
        } else if (el.shapeType === 'line') {
          ctx.beginPath();
          ctx.moveTo(el.startX, el.startY);
          ctx.lineTo(el.endX, el.endY);
          ctx.stroke();
        }
      } else if (el.type === 'text' && el.text && el.x !== undefined && el.y !== undefined) {
        ctx.fillStyle = el.color;
        ctx.font = `${Math.max(14, el.size * 4)}px sans-serif`;
        ctx.fillText(el.text, el.x, el.y);
      }
      ctx.restore();
    });
  }, [pages, currentPageIndex]);

  if (!isOpen) return null;

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setIsDrawing(true);
    setCurrentPoints([{ x, y }]);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') {
      setCurrentPoints(prev => [...prev, { x, y }]);

      // Live stroke preview
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
      ctx.lineWidth = tool === 'eraser' ? size * 3 : size;
      ctx.globalAlpha = tool === 'highlighter' ? 0.35 : 1.0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (currentPoints.length > 0) {
        const last = currentPoints[currentPoints.length - 1];
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    setIsDrawing(false);

    const rect = e.currentTarget.getBoundingClientRect();
    const endX = e.clientX - rect.left;
    const endY = e.clientY - rect.top;

    if (currentPoints.length > 0) {
      const start = currentPoints[0];
      const newEl: WhiteboardElement = {
        id: `EL-${Date.now()}`,
        type: tool === 'eraser' ? 'eraser' : tool,
        color,
        size,
        points: (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') ? [...currentPoints, { x: endX, y: endY }] : undefined,
        shapeType: tool === 'shape' ? shapeType : undefined,
        startX: tool === 'shape' ? start.x : undefined,
        startY: tool === 'shape' ? start.y : undefined,
        endX: tool === 'shape' ? endX : undefined,
        endY: tool === 'shape' ? endY : undefined
      };

      const updatedPages = [...pages];
      updatedPages[currentPageIndex].elements.push(newEl);
      setPages(updatedPages);
      setRedoStack([]);
    }
    setCurrentPoints([]);
  };

  const handleAddPage = () => {
    const newPage: WhiteboardPage = {
      pageNumber: pages.length + 1,
      background: bgType,
      elements: []
    };
    setPages([...pages, newPage]);
    setCurrentPageIndex(pages.length);
  };

  const handleClearPage = () => {
    const updatedPages = [...pages];
    updatedPages[currentPageIndex].elements = [];
    setPages(updatedPages);
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-slate-950/90 backdrop-blur-md flex flex-col font-sans" dir="rtl">
      {/* Top Header */}
      <div className="bg-slate-900 border-b border-slate-800 px-6 py-3 flex items-center justify-between text-white">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600/20 text-blue-400 rounded-xl">
            <FileText size={20} />
          </div>
          <div>
            <h2 className="text-sm font-bold">السبورة التفاعلية الذكية (Smart Whiteboard)</h2>
            <p className="text-xs text-slate-400">الصفحة {currentPageIndex + 1} من {pages.length}</p>
          </div>
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-2 bg-slate-950/80 px-3 py-1.5 rounded-2xl border border-slate-800">
          <button
            onClick={() => setTool('pen')}
            className={`p-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all ${
              tool === 'pen' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-900 hover:text-white'
            }`}
            title="قلم"
          >
            <PenTool size={16} />
            <span>قلم</span>
          </button>

          <button
            onClick={() => setTool('highlighter')}
            className={`p-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all ${
              tool === 'highlighter' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:bg-slate-900 hover:text-white'
            }`}
            title="تحديد"
          >
            <Highlighter size={16} />
            <span>تحديد</span>
          </button>

          <button
            onClick={() => setTool('eraser')}
            className={`p-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all ${
              tool === 'eraser' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:bg-slate-900 hover:text-white'
            }`}
            title="ممحاة"
          >
            <Eraser size={16} />
            <span>ممحاة</span>
          </button>

          <button
            onClick={() => setTool('shape')}
            className={`p-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all ${
              tool === 'shape' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:bg-slate-900 hover:text-white'
            }`}
            title="أشكال هندسية"
          >
            <Square size={16} />
            <span>أشكال</span>
          </button>

          <div className="h-5 w-px bg-slate-800 mx-1" />

          {/* Color Palette */}
          <div className="flex items-center gap-1.5">
            {['#2563eb', '#ef4444', '#10b981', '#f59e0b', '#ffffff'].map(c => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-5 h-5 rounded-full transition-all ${color === c ? 'ring-2 ring-white scale-110' : 'opacity-80 hover:opacity-100'}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          <div className="h-5 w-px bg-slate-800 mx-1" />

          <button
            onClick={handleClearPage}
            className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-600/10 rounded-xl transition-all"
            title="مسح الصفحة"
          >
            <Trash2 size={16} />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800">
            <button 
              onClick={() => setCurrentPageIndex(Math.max(0, currentPageIndex - 1))}
              disabled={currentPageIndex === 0}
              className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
            >
              <ChevronRight size={16} />
            </button>
            <span className="text-xs text-white font-bold px-2">{currentPageIndex + 1} / {pages.length}</span>
            <button 
              onClick={() => setCurrentPageIndex(Math.min(pages.length - 1, currentPageIndex + 1))}
              disabled={currentPageIndex === pages.length - 1}
              className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
            >
              <ChevronLeft size={16} />
            </button>
            <button 
              onClick={handleAddPage}
              className="p-1 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-all ml-1"
              title="صفحة جديدة"
            >
              <Plus size={16} />
            </button>
          </div>

          <button
            onClick={onClose}
            className="p-2 bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white rounded-xl transition-all"
            title="إغلاق السبورة"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 relative bg-white overflow-hidden cursor-crosshair">
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          className="absolute inset-0 w-full h-full"
        />
      </div>
    </div>
  );
};
