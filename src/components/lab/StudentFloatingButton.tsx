import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Hand,
  HelpCircle,
  MessageCircle,
  Bell,
  FolderOpen,
  UploadCloud,
  Award,
  Star,
  X,
  LayoutGrid,
  Copy,
  Check,
  Sparkles,
  MonitorUp
} from 'lucide-react';
import { LogoUpdateProgressRing } from '../LogoUpdateProgressRing';
import { saveAndSubmitToNagah } from '../../services/nagahLocalWorkspace';
import { transliterateArabicToEnglish } from '../../utils/certificateHelpers';

const TOOLTIP_TEXT = 'أدوات الطالب — ضغطة لفتح الدائرة · اسحب للتحريك · 5 ضغطات للإعادة';

interface StudentFloatingButtonProps {
  student: any;
  logoSrc?: string;
  handRaised?: boolean;
  onToggleRaiseHand?: () => void;
  onHelpRequest?: () => void;
  onOpenMessageTrainer?: () => void;
  onOpenNotifications?: () => void;
  onOpenFiles?: () => void;
  onOpenPortfolio?: () => void;
  onOpenLabInterface?: () => void;
  onShareScreen?: () => void;
  unreadNotificationsCount?: number;
  sessionSecondsElapsed?: number;
  centerLockedCentered?: boolean;
  sharedFiles?: Array<{ id?: string; title?: string; name?: string; url?: string }>;
  onToast?: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

interface RadialActionItem {
  id: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  colorClass: string;
  active?: boolean;
  badge?: number;
  onClick: () => void;
}

function getDefaultAnchor(): { x: number; y: number } {
  if (typeof window === 'undefined') return { x: 24, y: 360 };
  const isMobile = window.innerWidth < 768;
  return {
    x: isMobile ? 22 : 34,
    y: Math.max(120, Math.min(window.innerHeight - 150, Math.round(window.innerHeight * 0.62)))
  };
}

export const StudentFloatingButton: React.FC<StudentFloatingButtonProps> = ({
  student,
  handRaised = false,
  onToggleRaiseHand,
  onHelpRequest,
  onOpenMessageTrainer,
  onOpenNotifications,
  onOpenFiles,
  onOpenPortfolio,
  onOpenLabInterface,
  onShareScreen,
  unreadNotificationsCount = 0,
  centerLockedCentered = false,
  onToast
}) => {
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    try {
      const saved = localStorage.getItem('nagah_student_radial_orb_pos');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number' && typeof window !== 'undefined') {
          return {
            x: Math.max(18, Math.min(window.innerWidth - 78, parsed.x)),
            y: Math.max(76, Math.min(window.innerHeight - 108, parsed.y))
          };
        }
      }
    } catch {}
    return getDefaultAnchor();
  });

  const [menuOpen, setMenuOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedEn, setCopiedEn] = useState(false);

  const dragRef = useRef<{
    mouseX: number;
    mouseY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const posRef = useRef(pos);
  posRef.current = pos;
  const tapTimestampsRef = useRef<number[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onResize = () => {
      setPos((prev) => ({
        x: Math.max(16, Math.min(Math.max(16, window.innerWidth - 78), prev.x)),
        y: Math.max(76, Math.min(Math.max(76, window.innerHeight - 108), prev.y))
      }));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const englishDisplayName = useMemo(() => {
    const raw =
      student?.englishName ||
      student?.nameEn ||
      student?.fullNameEn ||
      transliterateArabicToEnglish(String(student?.fullName || student?.name || 'Student'));
    const parts = String(raw || '').trim().split(/\s+/).filter(Boolean);
    return parts.slice(0, 2).join(' ') || String(student?.code || 'Student');
  }, [student?.englishName, student?.nameEn, student?.fullNameEn, student?.fullName, student?.name, student?.code]);

  const handleCopyEnglishName = async () => {
    try {
      const desktopBridge = (window as any).nagahDesktop;
      if (desktopBridge?.copyText) {
        await desktopBridge.copyText(englishDisplayName);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(englishDisplayName);
      } else {
        const ta = document.createElement('textarea');
        ta.value = englishDisplayName;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedEn(true);
      window.setTimeout(() => setCopiedEn(false), 2000);
      onToast?.(`تم نسخ اسمك الإنجليزي (${englishDisplayName})`, 'success');
    } catch {
      onToast?.(`اسمك الإنجليزي: ${englishDisplayName}`, 'info');
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || centerLockedCentered) return;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
    dragRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isDragging || !dragRef.current || centerLockedCentered) return;
    const dx = e.clientX - dragRef.current.mouseX;
    const dy = e.clientY - dragRef.current.mouseY;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      dragRef.current.moved = true;
    }
    if (!dragRef.current.moved) return;
    setPos({
      x: Math.max(14, Math.min(Math.max(14, window.innerWidth - 78), dragRef.current.origX + dx)),
      y: Math.max(76, Math.min(Math.max(76, window.innerHeight - 108), dragRef.current.origY + dy))
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
    const wasMoved = Boolean(dragRef.current?.moved);
    dragRef.current = null;
    setIsDragging(false);
    if (wasMoved) {
      try {
        localStorage.setItem('nagah_student_radial_orb_pos', JSON.stringify(posRef.current));
      } catch {}
      return;
    }

    const now = Date.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t <= 1500);
    recent.push(now);
    tapTimestampsRef.current = recent;

    if (recent.length >= 5) {
      tapTimestampsRef.current = [];
      const def = getDefaultAnchor();
      setPos(def);
      try {
        localStorage.setItem('nagah_student_radial_orb_pos', JSON.stringify(def));
      } catch {}
      onToast?.('تمت إعادة الزر العائم لمكانه الأصلي', 'info');
      return;
    }

    setMenuOpen((prev) => !prev);
  };

  const handleSubmitFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !student) return;
    setSubmitting(true);
    try {
      const res = await saveAndSubmitToNagah({
        file,
        studentId: student.id || student.code,
        studentCode: student.code || student.studentCode || 'STD',
        studentName: student.fullName || student.name || 'طالب النجاح',
        courseId: student.courseId,
        courseName: student.courseName || 'دورة تدريبية',
        groupId: student.groupId,
        groupName: student.groupName || 'المجموعة',
        branchId: student.branchId || 'branch-1',
        subfolder: 'Submissions'
      });
      onToast?.(res.message, res.ok ? 'success' : 'error');
    } catch (err: any) {
      onToast?.(err?.message || 'حدث خطأ أثناء الحفظ والتسليم لمنصة النجاح', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const stars = Number(
    student?.stats?.stars ??
      student?.starsCount ??
      Math.max(0, Math.floor(Number(student?.totalPoints ?? student?.points ?? 0) / 10))
  );
  const studentCodeDisplay = String(student?.code || student?.studentCode || '').trim();

  // Build tailored radial actions for the student/trainee (NO rectangular box!)
  const actions: RadialActionItem[] = useMemo(() => {
    const list: RadialActionItem[] = [];
    if (onToggleRaiseHand) {
      list.push({
        id: 'hand',
        label: handRaised ? 'إنزال اليد' : 'رفع اليد',
        icon: Hand,
        colorClass: handRaised ? 'text-amber-300' : 'text-amber-400',
        active: handRaised,
        onClick: () => {
          onToggleRaiseHand();
          setMenuOpen(false);
        }
      });
    }
    if (onHelpRequest) {
      list.push({
        id: 'help',
        label: 'طلب مساعدة',
        icon: HelpCircle,
        colorClass: 'text-rose-400',
        onClick: () => {
          onHelpRequest();
          setMenuOpen(false);
        }
      });
    }
    if (onOpenMessageTrainer) {
      list.push({
        id: 'message',
        label: 'مراسلة المدرب',
        icon: MessageCircle,
        colorClass: 'text-sky-400',
        onClick: () => {
          onOpenMessageTrainer();
          setMenuOpen(false);
        }
      });
    }
    list.push({
      id: 'share_screen',
      label: 'مشاركة شاشتي',
      icon: MonitorUp,
      colorClass: 'text-emerald-400',
      onClick: () => {
        if (onShareScreen) {
          onShareScreen();
        } else {
          try {
            window.parent?.postMessage(
              {
                source: 'nagah-kiosk',
                action: 'screen_share_toggle',
                active: true,
                studentCode: studentCodeDisplay,
                studentName: student?.fullName || student?.name || ''
              },
              '*'
            );
          } catch {}
          onToast?.('تم إرسال طلب مشاركة شاشتك للمدرب', 'info');
        }
        setMenuOpen(false);
      }
    });
    list.push({
      id: 'submit',
      label: submitting ? 'جارٍ الرفع...' : 'تسليم ملف',
      icon: UploadCloud,
      colorClass: 'text-teal-400',
      onClick: () => {
        fileInputRef.current?.click();
        setMenuOpen(false);
      }
    });
    if (onOpenFiles) {
      list.push({
        id: 'files',
        label: 'الملفات والمواد',
        icon: FolderOpen,
        colorClass: 'text-emerald-300',
        onClick: () => {
          onOpenFiles();
          setMenuOpen(false);
        }
      });
    }
    if (onOpenPortfolio) {
      list.push({
        id: 'portfolio',
        label: 'ملف الإنجاز',
        icon: Award,
        colorClass: 'text-amber-300',
        onClick: () => {
          onOpenPortfolio();
          setMenuOpen(false);
        }
      });
    }
    if (onOpenNotifications) {
      list.push({
        id: 'notifications',
        label: 'الإشعارات',
        icon: Bell,
        colorClass: 'text-indigo-400',
        badge: unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined,
        onClick: () => {
          onOpenNotifications();
          setMenuOpen(false);
        }
      });
    }
    list.push({
      id: 'copy_en',
      label: copiedEn ? 'تم النسخ!' : 'نسخ الاسم',
      icon: copiedEn ? Check : Copy,
      colorClass: copiedEn ? 'text-emerald-400' : 'text-violet-300',
      onClick: () => {
        handleCopyEnglishName();
        setMenuOpen(false);
      }
    });
    if (onOpenLabInterface) {
      list.push({
        id: 'open_lab',
        label: 'واجهة المعمل',
        icon: LayoutGrid,
        colorClass: 'text-blue-400',
        onClick: () => {
          onOpenLabInterface();
          setMenuOpen(false);
        }
      });
    }
    return list;
  }, [
    onToggleRaiseHand,
    handRaised,
    onHelpRequest,
    onOpenMessageTrainer,
    onShareScreen,
    studentCodeDisplay,
    student?.fullName,
    student?.name,
    onToast,
    submitting,
    onOpenFiles,
    onOpenPortfolio,
    onOpenNotifications,
    unreadNotificationsCount,
    copiedEn,
    onOpenLabInterface
  ]);

  // Adaptive Edge-Aware Radial Circle Position Calculator (Exact twin of FloatingTeachingToolsOverlay!)
  const getRadialToolPosition = (idx: number, total: number, orbX: number, orbY: number) => {
    const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const winH = typeof window !== 'undefined' ? window.innerHeight : 720;
    const isMobile = winW < 640;
    const radius = isMobile ? 76 : 92;

    if (centerLockedCentered) {
      const startAngle = -165;
      const sweepAngle = 150;
      const step = sweepAngle / Math.max(1, total - 1);
      const rad = ((startAngle + idx * step) * Math.PI) / 180;
      return { x: Math.round(Math.cos(rad) * radius), y: Math.round(Math.sin(rad) * radius) };
    }

    const isNearLeft = orbX < 116;
    const isNearRight = orbX > winW - 116;
    const isNearTop = orbY < 116;
    const isNearBottom = orbY > winH - 130;

    let startAngle = -90;
    let sweepAngle = 360;

    if (isNearLeft && isNearTop) {
      startAngle = 8;
      sweepAngle = 82;
    } else if (isNearRight && isNearTop) {
      startAngle = 98;
      sweepAngle = 82;
    } else if (isNearLeft && isNearBottom) {
      startAngle = -82;
      sweepAngle = 82;
    } else if (isNearRight && isNearBottom) {
      startAngle = -172;
      sweepAngle = 82;
    } else if (isNearLeft) {
      startAngle = -72;
      sweepAngle = 144;
    } else if (isNearRight) {
      startAngle = 108;
      sweepAngle = 144;
    } else if (isNearTop) {
      startAngle = 18;
      sweepAngle = 144;
    } else if (isNearBottom) {
      startAngle = -162;
      sweepAngle = 144;
    }

    const step = sweepAngle === 360 ? 360 / Math.max(1, total) : sweepAngle / Math.max(1, total - 1);
    const rad = ((startAngle + idx * step) * Math.PI) / 180;
    return {
      x: Math.round(Math.cos(rad) * radius),
      y: Math.round(Math.sin(rad) * radius)
    };
  };

  const positionStyle: React.CSSProperties = centerLockedCentered
    ? { left: '50%', bottom: '42px', transform: 'translateX(-50%)' }
    : { left: `${pos.x}px`, top: `${pos.y}px` };

  return (
    <>
      <input ref={fileInputRef} type="file" className="hidden" onChange={handleSubmitFileSelected} />

      {menuOpen && (
        <div
          className="fixed inset-0 z-[975]"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <div
        data-magnifier-ignore="true"
        className={`fixed z-[980] select-none touch-none flex flex-col items-center ${
          isDragging ? 'transition-none' : 'transition-all duration-200'
        }`}
        style={positionStyle}
        dir="rtl"
      >
        {/* Golden Infographic Stars Number Badge floating cleanly above the orb */}
        <div
          className="mb-1 px-2 py-0.5 rounded-full bg-gradient-to-l from-amber-500 via-yellow-400 to-amber-500 text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.65)] border border-white/80 flex items-center gap-1 pointer-events-none"
          title={`رصيد نجومك: ${stars}`}
        >
          <Star className="w-2.5 h-2.5 fill-slate-950 text-slate-950 shrink-0" />
          <span className="text-[11px] font-black tabular-nums leading-none tracking-tight">
            {stars}
          </span>
        </div>

        {/* Central Purple/Gold Sparkle Orb with Orbiting Golden Ring */}
        <div className="relative flex items-center justify-center">
          {/* Infographic Orbiting Golden Stars Arc */}
          <svg
            className="absolute -inset-2.5 w-[72px] h-[72px] pointer-events-none animate-[spin_9s_linear_infinite]"
            viewBox="0 0 80 80"
          >
            <defs>
              <linearGradient id="nagahGoldOrbit" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fde047" stopOpacity="0.95" />
                <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
              </linearGradient>
            </defs>
            <circle
              cx="40"
              cy="40"
              r="36"
              fill="none"
              stroke="url(#nagahGoldOrbit)"
              strokeWidth="2"
              strokeDasharray="62 164"
              strokeLinecap="round"
            />
            <circle cx="40" cy="4" r="3" fill="#fde047" />
            <circle cx="72" cy="56" r="1.8" fill="#fbbf24" opacity="0.8" />
          </svg>

          <LogoUpdateProgressRing size={54} strokeWidth={3} showTopBanner={false}>
            <button
              type="button"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={() => {
                dragRef.current = null;
                setIsDragging(false);
              }}
              title={TOOLTIP_TEXT}
              aria-label={TOOLTIP_TEXT}
              aria-expanded={menuOpen}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 active:scale-95 ${
                centerLockedCentered ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
              } backdrop-blur-xl ${
                menuOpen
                  ? 'bg-gradient-to-br from-purple-900 via-indigo-950 to-slate-900 border-2 border-amber-400 ring-4 ring-purple-600/45 shadow-[0_0_25px_rgba(168,85,247,0.6)] scale-105'
                  : handRaised
                  ? 'bg-gradient-to-br from-amber-700 via-purple-950 to-slate-900 border-2 border-amber-300 ring-4 ring-amber-400/40 animate-pulse shadow-xl'
                  : 'bg-gradient-to-br from-purple-950 via-slate-900 to-indigo-950 border-2 border-amber-400/90 shadow-[0_8px_24px_rgba(15,23,42,0.55),0_0_16px_rgba(251,191,36,0.35)] hover:scale-105'
              }`}
            >
              {menuOpen ? (
                <X className="w-5 h-5 text-amber-300" />
              ) : (
                <Sparkles className="w-6 h-6 text-amber-300 fill-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.95)] animate-pulse" />
              )}
              {unreadNotificationsCount > 0 && !menuOpen && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center shadow border border-slate-900">
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              )}
            </button>
          </LogoUpdateProgressRing>

          {/* Radial Circular Ring Menu (EXACT twin of FloatingTeachingToolsOverlay!) */}
          {menuOpen && (
            <div className="absolute inset-0 pointer-events-none">
              {actions.map((item, idx, arr) => {
                const offset = getRadialToolPosition(idx, arr.length, pos.x, pos.y);
                const Icon = item.icon;
                return (
                  <div
                    key={item.id}
                    className="absolute pointer-events-auto transform -translate-x-1/2 -translate-y-1/2 transition-all duration-300 group z-[995]"
                    style={{
                      left: `calc(50% + ${offset.x}px)`,
                      top: `calc(50% + ${offset.y}px)`
                    }}
                  >
                    <button
                      type="button"
                      onClick={item.onClick}
                      title={item.label}
                      aria-label={item.label}
                      className={`relative w-9 h-9 rounded-full flex items-center justify-center shadow-xl backdrop-blur-md transition-all duration-200 hover:scale-125 cursor-pointer ${
                        item.active
                          ? 'ring-2 ring-amber-400 bg-amber-950/95 border border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.7)]'
                          : 'bg-slate-900/95 hover:bg-slate-800 border border-slate-700/85 hover:border-amber-400/70'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${item.colorClass}`} />
                      {item.badge !== undefined && (
                        <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center border border-slate-900">
                          {item.badge > 9 ? '9+' : item.badge}
                        </span>
                      )}
                    </button>
                    <div
                      className={`absolute ${
                        offset.x < 0 ? 'right-full mr-2' : 'left-full ml-2'
                      } top-1/2 -translate-y-1/2 bg-slate-900/95 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-md text-[10px] font-black opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-lg pointer-events-none z-20`}
                    >
                      {item.label}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sleek Student Code Badge directly underneath the orb */}
        {studentCodeDisplay && (
          <div
            className="mt-1 px-2 py-0.5 rounded-full bg-slate-950/92 border border-amber-400/60 text-amber-300 font-mono text-[10px] font-black tracking-wide shadow-md pointer-events-none leading-none"
            dir="ltr"
          >
            {studentCodeDisplay}
          </div>
        )}
      </div>
    </>
  );
};
