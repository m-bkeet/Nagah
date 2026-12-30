/**
 * Nagah M-S Transparent Floating Golden Master Button & Radial Orbit Toolbar
 * Restored to the requested 3D transparent golden master button with radial orbit menu
 * and interactive microscope focus knob magnifier.
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  PenTool, 
  Highlighter, 
  Eraser, 
  ZoomIn, 
  Search, 
  Flame, 
  Disc, 
  Timer, 
  Layout, 
  Moon, 
  X, 
  Maximize2,
  Minimize2,
  Volume2,
  MousePointer,
  Users,
  Star,
  Bot,
  Trophy
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { PodiumCeremonyModal } from './PodiumCeremonyModal';
import { SmartAudioPanel } from '../features/audio-amplifier/SmartAudioPanel';
import { SmartMagnifierModal } from './smart-tools/SmartMagnifierModal';

const playChimeSound = () => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.15, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.4);
    });
  } catch (e) {}
};

const clampCoordinates = (x: number, y: number) => {
  if (typeof window === 'undefined') return { x, y };
  const minX = 15;
  const maxX = Math.max(15, window.innerWidth - 80);
  const minY = 15;
  const maxY = Math.max(15, window.innerHeight - 80);
  return {
    x: Math.max(minX, Math.min(maxX, x)),
    y: Math.max(minY, Math.min(maxY, y))
  };
};

const getSavedPosition = () => {
  if (typeof window === 'undefined') return { x: 0, y: 0 };
  try {
    const saved = localStorage.getItem('nagah_transparent_orbit_master_pos_v2');
    if (saved) {
      const parsed = JSON.parse(saved);
      return clampCoordinates(parsed.x, parsed.y);
    }
  } catch (e) {}
  return clampCoordinates(window.innerWidth - 90, window.innerHeight - 140);
};

export const FloatingStudioToolbar: React.FC = () => {
  const [position, setPosition] = useState(getSavedPosition);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isOrbitOpen, setIsOrbitOpen] = useState(false);
  const [activeTool, setActiveTool] = useState<string | null>(null);

  // Modals & Panels state
  const [isBoardOpen, setIsBoardOpen] = useState(false);
  const [isMagnifierOpen, setIsMagnifierOpen] = useState(false);
  const [isWheelOpen, setIsWheelOpen] = useState(false);
  const [isTimerOpen, setIsTimerOpen] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isPointsOpen, setIsPointsOpen] = useState(false);
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [isCeremonyOpen, setIsCeremonyOpen] = useState(false);
  const [isSmartAudioOpen, setIsSmartAudioOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Focus & Presentation states
  const [isSpotlightActive, setIsSpotlightActive] = useState(false);
  const [dimmerLevel, setDimmerLevel] = useState<number>(0);
  const [isLaserActive, setIsLaserActive] = useState(false);
  const [laserPos, setLaserPos] = useState({ x: 0, y: 0 });
  const [isClickThrough, setIsClickThrough] = useState(false);

  // Whiteboard State
  const [boardColor, setBoardColor] = useState('#8b5cf6');
  const [boardTool, setBoardTool] = useState<'PEN' | 'HIGHLIGHTER' | 'ERASER'>('PEN');
  const [isBoardMaximized, setIsBoardMaximized] = useState(false);
  const boardCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const boardCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const [isBoardDrawing, setIsBoardDrawing] = useState(false);

  // Wheel State
  const [isSpinning, setIsSpinning] = useState(false);
  const [selectedWinner, setSelectedWinner] = useState<string | null>(null);
  const PRESENT_STUDENTS = [
    { code: 'ST-001', name: 'أحمد محمود العطار' },
    { code: 'ST-002', name: 'مرام محمد رمضان بخيت' },
    { code: 'ST-003', name: 'ياسين أحمد حسين' }
  ];

  // Timer State
  const [timerSeconds, setTimerSeconds] = useState(300);
  const [timerActive, setTimerActive] = useState(false);

  useEffect(() => {
    localStorage.setItem('nagah_transparent_orbit_master_pos_v2', JSON.stringify(position));
  }, [position]);

  // Multi-monitor & viewport resize safety clamp
  useEffect(() => {
    const handleResize = () => {
      setPosition(prev => clampCoordinates(prev.x, prev.y));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // ESC emergency stop handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleDeactivateTool();
        setIsOrbitOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(false);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (e.buttons === 1) {
      const newX = Math.max(15, Math.min(window.innerWidth - 80, e.clientX - dragStart.x));
      const newY = Math.max(15, Math.min(window.innerHeight - 80, e.clientY - dragStart.y));
      if (Math.abs(newX - position.x) > 3 || Math.abs(newY - position.y) > 3) {
        setIsDragging(true);
        setPosition({ x: newX, y: newY });
      }
    }
  };

  const handleMouseUp = () => {
    setTimeout(() => setIsDragging(false), 50);
  };

  const handleMasterClick = () => {
    if (isDragging) return;
    if (activeTool) {
      handleDeactivateTool();
    } else {
      setIsOrbitOpen(!isOrbitOpen);
    }
  };

  const handleDeactivateTool = () => {
    setActiveTool(null);
    setIsBoardOpen(false);
    setIsMagnifierOpen(false);
    setIsWheelOpen(false);
    setIsTimerOpen(false);
    setIsPickerOpen(false);
    setIsPointsOpen(false);
    setIsCopilotOpen(false);
    setIsCeremonyOpen(false);
    setIsSmartAudioOpen(false);
    setIsSpotlightActive(false);
    setDimmerLevel(0);
    setIsLaserActive(false);
    if (isClickThrough) {
      setIsClickThrough(false);
    }
  };

  const handleSelectTool = (toolId: string) => {
    setIsOrbitOpen(false);
    setActiveTool(toolId);

    switch (toolId) {
      case 'WHITEBOARD':
        setIsBoardOpen(true);
        break;
      case 'MAGNIFIER':
        setIsMagnifierOpen(true);
        break;
      case 'WHEEL':
        setIsWheelOpen(true);
        break;
      case 'TIMERS':
        setIsTimerOpen(true);
        break;
      case 'PICKER':
        setIsPickerOpen(true);
        break;
      case 'POINTS':
        setIsPointsOpen(true);
        break;
      case 'COPILOT':
        setIsCopilotOpen(true);
        break;
      case 'CEREMONY':
        setIsCeremonyOpen(true);
        break;
      case 'AUDIO':
        setIsSmartAudioOpen(true);
        break;
      case 'SPOTLIGHT':
        setIsSpotlightActive(true);
        showToast('💡 تم تفعيل مصباح التركيز');
        break;
      case 'DIMMER':
        setDimmerLevel(60);
        showToast('🌙 تم تعتيم الخلفية بنجاح');
        break;
      case 'LASER':
        setIsLaserActive(true);
        showToast('🔴 تم تفعيل المؤشر الليزري');
        break;
      case 'CLICK_THROUGH':
        setIsClickThrough(true);
        showToast('🖱️ وضع مرور الماوس مفعل');
        break;
      default:
        break;
    }
  };

  useEffect(() => {
    if (!isLaserActive) return;
    const handleLaserMove = (e: MouseEvent) => {
      setLaserPos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleLaserMove);
    return () => window.removeEventListener('mousemove', handleLaserMove);
  }, [isLaserActive]);

  const orbitTools = [
    { id: 'WHITEBOARD', name: 'السبورة البيضاء', icon: Layout, color: 'text-blue-400' },
    { id: 'MAGNIFIER', name: 'المكبر الذكي', icon: ZoomIn, color: 'text-purple-400' },
    { id: 'WHEEL', name: 'عجلة الحظ', icon: Disc, color: 'text-amber-400' },
    { id: 'TIMERS', name: 'مؤقت الحصة', icon: Timer, color: 'text-emerald-400' },
    { id: 'PICKER', name: 'اختر طالباً', icon: Users, color: 'text-teal-400' },
    { id: 'POINTS', name: 'نقاط التميز', icon: Star, color: 'text-yellow-400' },
    { id: 'COPILOT', name: 'مساعد الحصة', icon: Bot, color: 'text-cyan-400' },
    { id: 'CEREMONY', name: 'احتفال التتويج', icon: Trophy, color: 'text-rose-400' },
    { id: 'AUDIO', name: 'مكبر الصوت', icon: Volume2, color: 'text-indigo-400' },
    { id: 'SPOTLIGHT', name: 'مصباح التركيز', icon: Search, color: 'text-violet-400' },
    { id: 'LASER', name: 'مؤشر ليزري', icon: Flame, color: 'text-red-400' },
    { id: 'DIMMER', name: 'تعتيم الشاشة', icon: Moon, color: 'text-slate-300' },
    { id: 'CLICK_THROUGH', name: 'مرور الماوس', icon: MousePointer, color: 'text-sky-400' }
  ];

  return (
    <>
      {toastMessage && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[10050] bg-slate-900/95 text-amber-300 border border-amber-500/50 px-5 py-2.5 rounded-2xl shadow-2xl text-xs font-bold animate-bounce" dir="rtl">
          {toastMessage}
        </div>
      )}

      {dimmerLevel > 0 && (
        <div className="fixed inset-0 z-[9980] pointer-events-none transition-all duration-300" style={{ backgroundColor: `rgba(0, 0, 0, ${dimmerLevel / 100})` }} />
      )}

      {isSpotlightActive && (
        <div 
          className="fixed inset-0 z-[9985] pointer-events-none"
          style={{ background: 'radial-gradient(circle 140px at 50% 50%, transparent 0%, rgba(0,0,0,0.85) 100%)' }}
          onMouseMove={(e) => {
            const el = e.currentTarget;
            el.style.background = `radial-gradient(circle 140px at ${e.clientX}px ${e.clientY}px, transparent 0%, rgba(0,0,0,0.85) 100%)`;
          }}
        />
      )}

      {isLaserActive && (
        <div className="fixed z-[9995] pointer-events-none w-5 h-5 rounded-full bg-red-500 shadow-[0_0_20px_rgba(239,68,68,0.9)] transform -translate-x-1/2 -translate-y-1/2 animate-ping" style={{ left: laserPos.x, top: laserPos.y }} />
      )}

      {/* 3D TRANSPARENT GOLDEN MASTER ORBIT BUTTON */}
      <div 
        className="fixed z-[9990] select-none font-sans"
        style={{ left: position.x, top: position.y }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        dir="rtl"
      >
        {isOrbitOpen && (
          <div className="absolute -inset-36 pointer-events-auto flex items-center justify-center">
            {orbitTools.map((t, idx) => {
              const angle = (idx / orbitTools.length) * 2 * Math.PI;
              const radius = 105;
              const x = Math.cos(angle) * radius;
              const y = Math.sin(angle) * radius;
              const IconComp = t.icon;

              return (
                <button
                  key={t.id}
                  onClick={() => handleSelectTool(t.id)}
                  className="absolute w-11 h-11 rounded-full bg-slate-950/50 backdrop-blur-2xl shadow-[0_8px_20px_rgba(0,0,0,0.5),inset_0_1px_2px_rgba(255,255,255,0.3)] flex items-center justify-center transform transition-all duration-300 hover:scale-125 hover:rotate-6 group cursor-pointer border border-amber-400/50 hover:bg-slate-900/80 hover:border-amber-300"
                  style={{ transform: `translate(${x}px, ${y}px)` }}
                  title={t.name}
                >
                  <IconComp size={18} className={`drop-shadow-[0_0_8px_currentColor] ${t.color}`} />
                  <span className="absolute right-14 bg-slate-900/90 text-white text-[10px] font-bold px-2 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-amber-500/30 shadow-lg pointer-events-none backdrop-blur-md">
                    {t.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <button
          onClick={handleMasterClick}
          className={`relative w-16 h-16 rounded-full bg-slate-950/20 backdrop-blur-md p-0.5 border border-amber-300/40 shadow-[0_8px_25px_rgba(0,0,0,0.4)] flex items-center justify-center transform transition-all duration-300 hover:scale-110 cursor-grab active:cursor-grabbing group ${
            activeTool ? 'ring-2 ring-rose-500 animate-pulse' : 'animate-bounce'
          }`}
          title={activeTool ? `أداة نشطة: ${activeTool} (اضغط للإغلاق)` : 'زر نجاح الشفاف - اضغط للفتح'}
        >
          <div className="w-full h-full rounded-full bg-transparent flex items-center justify-center">
            {activeTool ? (
              <X size={24} className="text-rose-400 animate-spin drop-shadow-[0_0_10px_rgba(244,63,94,0.9)]" />
            ) : (
              <Sparkles size={24} className="text-amber-300 animate-pulse drop-shadow-[0_0_15px_rgba(251,191,36,0.95)]" />
            )}
          </div>
          <span className="absolute -bottom-6 bg-slate-900/80 text-amber-300 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-amber-500/30 shadow-md whitespace-nowrap pointer-events-none backdrop-blur-sm">
            {activeTool ? 'إيقاف الأداة' : 'أدوات نجاح'}
          </span>
        </button>
      </div>

      {/* WHITEBOARD MODAL */}
      {isBoardOpen && (
        <div className={`fixed z-[110] bg-slate-950/95 backdrop-blur-md flex flex-col font-sans transition-all duration-300 ${isBoardMaximized ? 'inset-0' : 'inset-8 md:inset-16 rounded-3xl border border-slate-800 shadow-2xl'}`} dir="rtl">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/80">
            <div className="flex items-center gap-3">
              <Layout className="text-blue-400" size={22} />
              <h2 className="text-base font-bold text-white">السبورة الذكية التفاعلية (Nagah Whiteboard)</h2>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setIsBoardMaximized(!isBoardMaximized)} className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer">
                {isBoardMaximized ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </button>
              <button onClick={handleDeactivateTool} className="p-2 rounded-xl bg-slate-800 hover:bg-rose-950 text-slate-300 hover:text-rose-300 cursor-pointer">
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="flex-1 relative bg-slate-950 overflow-hidden">
            <canvas
              ref={boardCanvasRef}
              className="w-full h-full cursor-crosshair touch-none"
              onMouseDown={(e) => {
                if (!boardCtxRef.current || !boardCanvasRef.current) return;
                const rect = boardCanvasRef.current.getBoundingClientRect();
                boardCtxRef.current.beginPath();
                boardCtxRef.current.moveTo(e.clientX - rect.left, e.clientY - rect.top);
                setIsBoardDrawing(true);
              }}
              onMouseMove={(e) => {
                if (!isBoardDrawing || !boardCtxRef.current || !boardCanvasRef.current) return;
                const rect = boardCanvasRef.current.getBoundingClientRect();
                boardCtxRef.current.globalCompositeOperation = boardTool === 'ERASER' ? 'destination-out' : 'source-over';
                boardCtxRef.current.strokeStyle = boardColor;
                boardCtxRef.current.lineWidth = boardTool === 'HIGHLIGHTER' ? 18 : (boardTool === 'ERASER' ? 30 : 4);
                boardCtxRef.current.lineTo(e.clientX - rect.left, e.clientY - rect.top);
                boardCtxRef.current.stroke();
              }}
              onMouseUp={() => setIsBoardDrawing(false)}
            />
          </div>

          <div className="px-6 py-3 border-t border-slate-800 bg-slate-900/80 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button onClick={() => setBoardTool('PEN')} className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${boardTool === 'PEN' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'}`}>
                <PenTool size={16} /> قلم
              </button>
              <button onClick={() => setBoardTool('HIGHLIGHTER')} className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${boardTool === 'HIGHLIGHTER' ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-300'}`}>
                <Highlighter size={16} /> تمييز
              </button>
              <button onClick={() => setBoardTool('ERASER')} className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${boardTool === 'ERASER' ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-300'}`}>
                <Eraser size={16} /> ممحاة
              </button>
            </div>
            <div className="flex items-center gap-2">
              {['#8b5cf6', '#38bdf8', '#22c55e', '#f59e0b', '#ef4444', '#ffffff'].map(c => (
                <button key={c} onClick={() => setBoardColor(c)} className={`w-6 h-6 rounded-full border-2 ${boardColor === c ? 'border-white scale-125' : 'border-transparent'}`} style={{ backgroundColor: c }} />
              ))}
              <button onClick={() => {
                if (boardCtxRef.current && boardCanvasRef.current) {
                  boardCtxRef.current.clearRect(0, 0, boardCanvasRef.current.width, boardCanvasRef.current.height);
                  showToast('🧹 تم مسح السبورة');
                }
              }} className="px-3 py-2 bg-slate-800 hover:bg-rose-950 text-slate-300 hover:text-rose-300 text-xs font-bold rounded-xl cursor-pointer">
                مسح الكل
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SMART MICROSCOPE MAGNIFIER MODAL */}
      <SmartMagnifierModal isOpen={isMagnifierOpen} onClose={handleDeactivateTool} />

      {/* WHEEL OF FORTUNE MODAL */}
      {isWheelOpen && (
        <div className="fixed inset-0 z-[120] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 font-sans" dir="rtl">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-sm rounded-3xl p-6 text-center space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Disc size={20} className="text-amber-400" />
                <h3 className="text-sm font-bold text-white">عجلة الحظ التفاعلية</h3>
              </div>
              <button onClick={handleDeactivateTool} className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="py-2 flex justify-center">
              <div className={`w-36 h-36 rounded-full border-4 border-amber-500 bg-slate-950 flex items-center justify-center text-center p-3 text-xs font-bold text-amber-300 shadow-2xl relative ${isSpinning ? 'animate-spin' : ''}`}>
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 w-0 h-0 border-x-8 border-x-transparent border-t-12 border-t-amber-400 z-10" />
                {isSpinning ? 'جاري السحب...' : (selectedWinner || 'اضغط للدوران')}
              </div>
            </div>
            <button onClick={() => {
              setIsSpinning(true);
              setSelectedWinner(null);
              setTimeout(() => {
                setIsSpinning(false);
                const winner = PRESENT_STUDENTS[Math.floor(Math.random() * PRESENT_STUDENTS.length)].name;
                setSelectedWinner(winner);
                playChimeSound();
                confetti({ particleCount: 60, spread: 70 });
              }, 1500);
            }} disabled={isSpinning} className="w-full py-3 bg-gradient-to-r from-amber-600 to-yellow-500 hover:from-amber-500 hover:to-yellow-400 text-slate-950 font-black rounded-2xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg">
              <Sparkles size={16} />
              <span>تدوير العجلة الآن 🚀</span>
            </button>
          </div>
        </div>
      )}

      {/* CLASSROOM TIMER MODAL */}
      {isTimerOpen && (
        <div className="fixed inset-0 z-[120] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 font-sans" dir="rtl">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-xs rounded-3xl p-6 text-center space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Timer size={20} className="text-emerald-400" />
                <h3 className="text-sm font-bold text-white">مؤقت الحصة الذكي</h3>
              </div>
              <button onClick={handleDeactivateTool} className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="text-3xl font-black text-emerald-400 font-mono py-4 bg-slate-950 rounded-2xl border border-slate-800">
              {Math.floor(timerSeconds / 60)}:{String(timerSeconds % 60).padStart(2, '0')}
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {[1, 3, 5, 10, 15, 20].map(m => (
                <button key={m} onClick={() => { setTimerSeconds(m * 60); setTimerActive(true); }} className="p-2.5 bg-slate-950 hover:bg-emerald-950 text-emerald-300 border border-slate-800 rounded-xl font-bold cursor-pointer">{m} دقيقة</button>
              ))}
            </div>
            <button onClick={() => setTimerActive(!timerActive)} className={`w-full py-2.5 rounded-xl font-bold text-xs text-white cursor-pointer ${timerActive ? 'bg-rose-600' : 'bg-emerald-600'}`}>{timerActive ? 'إيقاف مؤقت ⏸️' : 'بدء المؤقت ▶️'}</button>
          </div>
        </div>
      )}

      {/* STUDENT PICKER MODAL */}
      {isPickerOpen && (
        <div className="fixed inset-0 z-[120] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 font-sans" dir="rtl">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-sm rounded-3xl p-6 text-center space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Users size={20} className="text-teal-400" />
                <h3 className="text-sm font-bold text-white">مُختار الطلاب العشوائي</h3>
              </div>
              <button onClick={handleDeactivateTool} className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 min-h-[100px] flex items-center justify-center">
              {selectedWinner ? <div className="text-lg font-black text-white">{selectedWinner}</div> : <p className="text-xs text-slate-400">اضغط للاختيار</p>}
            </div>
            <button onClick={() => {
              const s = PRESENT_STUDENTS[Math.floor(Math.random() * PRESENT_STUDENTS.length)];
              setSelectedWinner(s.name);
              playChimeSound();
              confetti({ particleCount: 50 });
            }} className="w-full py-3 bg-teal-600 text-white font-bold rounded-2xl text-xs cursor-pointer">اختيار طالب عشوائي 🎯</button>
          </div>
        </div>
      )}

      {/* POINTS AWARDER MODAL */}
      {isPointsOpen && (
        <div className="fixed inset-0 z-[120] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 font-sans" dir="rtl">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-sm rounded-3xl p-6 text-center space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Star size={20} className="text-amber-400" />
                <h3 className="text-sm font-bold text-white">نقاط التميز</h3>
              </div>
              <button onClick={handleDeactivateTool} className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[10, 25, 50, 100, 200, 500].map(pts => (
                <button key={pts} onClick={() => { showToast(`⭐ تمت إضافة +${pts} نقطة!`); playChimeSound(); confetti({ particleCount: 40 }); handleDeactivateTool(); }} className="py-3 bg-amber-500/10 text-amber-300 border border-amber-500/40 rounded-2xl font-black text-xs cursor-pointer">+{pts} ⭐</button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SESSION COPILOT MODAL */}
      {isCopilotOpen && (
        <div className="fixed inset-0 z-[120] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 font-sans" dir="rtl">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Bot size={20} className="text-cyan-400" />
                <h3 className="text-sm font-bold text-white">مساعد الحصة الذكي</h3>
              </div>
              <button onClick={handleDeactivateTool} className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="bg-cyan-950/40 border border-cyan-500/30 p-3 rounded-2xl text-xs text-cyan-200">
              معدل التفاعل في الجلسة ممتاز (92%).
            </div>
          </div>
        </div>
      )}

      <PodiumCeremonyModal isOpen={isCeremonyOpen} onClose={handleDeactivateTool} />
      <SmartAudioPanel isOpen={isSmartAudioOpen} onClose={handleDeactivateTool} />
    </>
  );
};
