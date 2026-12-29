/**
 * Nagah M-S Smart Microscope Magnifier Lens (عدسة الميكروسكوب الذكية)
 * Features real-time mouse tracking, microscope focus knob (بكرة الميكروسكوب) for zooming,
 * and mouse-wheel zoom control.
 */

import React, { useState, useEffect } from 'react';
import { ZoomIn, ZoomOut, RefreshCw, X, Eye, Move, Disc } from 'lucide-react';

interface SmartMagnifierProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SmartMagnifierModal: React.FC<SmartMagnifierProps> = ({ isOpen, onClose }) => {
  const [zoomLevel, setZoomLevel] = useState<number>(2.5);
  const [lensSize, setLensSize] = useState<number>(260);
  const [mousePos, setMousePos] = useState({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const [isLocked, setIsLocked] = useState(false);
  const [knobRotation, setKnobRotation] = useState(0);

  // Mouse move tracking
  useEffect(() => {
    if (!isOpen || isLocked) return;
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [isOpen, isLocked]);

  // Microscope wheel / scroll zoom support
  useEffect(() => {
    if (!isOpen) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoomLevel(prev => {
        const delta = e.deltaY < 0 ? 0.5 : -0.5;
        const next = Math.max(1.0, Math.min(10.0, prev + delta));
        setKnobRotation(next * 36);
        return Number(next.toFixed(1));
      });
    };
    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => window.removeEventListener('wheel', handleWheel);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleKnobTurn = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setZoomLevel(val);
    setKnobRotation(val * 36);
  };

  return (
    <div className="fixed inset-0 z-[9999] pointer-events-none font-sans" dir="rtl">
      {/* Floating Microscope Magnifying Lens */}
      <div 
        className="absolute pointer-events-none rounded-full border-4 border-amber-400 shadow-[0_0_50px_rgba(234,179,8,0.6)] overflow-hidden bg-slate-950/30 backdrop-blur-[1px] transition-transform duration-75 flex items-center justify-center"
        style={{
          width: lensSize,
          height: lensSize,
          left: mousePos.x - lensSize / 2,
          top: mousePos.y - lensSize / 2,
        }}
      >
        <div 
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none"
          style={{
            transform: `scale(${zoomLevel})`,
            transformOrigin: 'center center'
          }}
        >
          <div className="text-center p-8 text-amber-200/80 font-bold text-xs bg-slate-900/40 rounded-full w-full h-full flex flex-col items-center justify-center border border-amber-500/30">
            <ZoomIn size={32} className="text-amber-400 mb-1 animate-pulse drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]" />
            <span className="text-[11px] font-black">مجهر الميكروسكوب ({zoomLevel}x)</span>
            <span className="text-[9px] text-slate-300">حرك الماوس أو لَفّ البكرة</span>
          </div>
        </div>

        {/* Microscope Crosshair Overlay */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="w-full h-[1px] bg-amber-400/30 absolute" />
          <div className="h-full w-[1px] bg-amber-400/30 absolute" />
          <div className="w-4 h-4 rounded-full border border-amber-400/60 absolute" />
        </div>
      </div>

      {/* Microscope Control Dock (شريط تحكم بكرة الميكروسكوب) */}
      <div className="absolute top-6 left-1/2 transform -translate-x-1/2 pointer-events-auto bg-slate-950/90 backdrop-blur-xl border border-amber-500/40 px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-4 text-white">
        <div className="flex items-center gap-2 border-l border-slate-800 pl-4">
          <div 
            className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-600 to-yellow-400 p-0.5 shadow-lg flex items-center justify-center transition-transform cursor-pointer"
            style={{ transform: `rotate(${knobRotation}deg)` }}
            title="بكرة الميكروسكوب للتدوير والتكبير"
          >
            <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center">
              <Disc size={18} className="text-amber-400 animate-spin" style={{ animationDuration: '10s' }} />
            </div>
          </div>
          <div>
            <span className="text-xs font-black text-amber-300 block">مجهر الميكروسكوب</span>
            <span className="text-[10px] text-slate-400 font-mono">تكبير: {zoomLevel}x</span>
          </div>
        </div>

        {/* Microscope Focus Knob Slider (بكرة التكبير) */}
        <div className="flex items-center gap-3 border-l border-slate-800 pl-4">
          <span className="text-[10px] font-bold text-slate-300">بكرة التركيز:</span>
          <input 
            type="range" 
            min="1.0" 
            max="10.0" 
            step="0.5" 
            value={zoomLevel} 
            onChange={handleKnobTurn} 
            className="w-32 accent-amber-500 cursor-pointer h-2 bg-slate-900 rounded-lg"
            title="لف البكرة للتحكم في قوة التكبير"
          />
          <span className="text-xs font-mono font-black text-amber-400">{zoomLevel}x</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsLocked(!isLocked)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
              isLocked ? 'bg-amber-600 text-slate-950 border-amber-400 font-black' : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            {isLocked ? '🔒 العدسة مثبتة' : '🎯 تتبع الماوس'}
          </button>

          <button
            onClick={onClose}
            className="p-2 bg-slate-900 hover:bg-rose-950 text-slate-300 hover:text-rose-300 rounded-xl transition-all cursor-pointer border border-slate-800"
            title="إغلاق العدسة"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
