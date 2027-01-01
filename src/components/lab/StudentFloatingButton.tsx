import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
  MonitorUp,
  Pin,
  PinOff
} from 'lucide-react';
import { LogoUpdateProgressRing } from '../LogoUpdateProgressRing';
import { NagahStarMedallion } from '../NagahStarMedallion';
import { saveAndSubmitToNagah } from '../../services/nagahLocalWorkspace';
import { transliterateArabicToEnglish } from '../../utils/certificateHelpers';

const TOOLTIP_TEXT = 'أدوات الطالب — ضغطة لفتح الدائرة · اسحب للتحريك · ضغطتان للرجوع أسفل اليسار';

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
  if (typeof window === 'undefined') return { x: 20, y: 600 };
  const isMobile = window.innerWidth < 768;
  return {
    x: isMobile ? 16 : 22,
    y: Math.max(96, window.innerHeight - (isMobile ? 96 : 100))
  };
}

export const StudentFloatingButton: React.FC<StudentFloatingButtonProps> = ({
  student,
  logoSrc = '/logo-transparent.png',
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
  // Item 4: Pin/lock the floating orb in place so it cannot be dragged accidentally
  const [orbPinned, setOrbPinned] = useState<boolean>(() => {
    try {
      return localStorage.getItem('nagah_student_radial_orb_pinned') === '1';
    } catch {
      return false;
    }
  });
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

  const wasMenuOpenRef = useRef(false);
  useEffect(() => {
    if (wasMenuOpenRef.current && !menuOpen && !orbPinned && !centerLockedCentered) {
      const def = getDefaultAnchor();
      setPos(def);
      try {
        localStorage.setItem('nagah_student_radial_orb_pos', JSON.stringify(def));
      } catch {}
    }
    wasMenuOpenRef.current = menuOpen;
  }, [menuOpen, orbPinned, centerLockedCentered]);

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
    if (e.button !== 0 || centerLockedCentered || orbPinned) return;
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
    if (!isDragging || !dragRef.current || centerLockedCentered || orbPinned) return;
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
    const recent = tapTimestampsRef.current.filter((t) => now - t <= 420);
    recent.push(now);
    tapTimestampsRef.current = recent;

    if (recent.length >= 2) {
      tapTimestampsRef.current = [];
      setMenuOpen(false);
      const def = getDefaultAnchor();
      setPos(def);
      try {
        localStorage.setItem('nagah_student_radial_orb_pos', JSON.stringify(def));
      } catch {}
      onToast?.('تم إرجاع الزر العائم لمكانه أسفل اليسار', 'info');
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
    list.push({
      id: 'pin_orb',
      label: orbPinned ? 'فك تثبيت الزر' : 'تثبيت الزر',
      icon: orbPinned ? PinOff : Pin,
      colorClass: orbPinned ? 'text-rose-400' : 'text-emerald-400',
      active: orbPinned,
      onClick: () => {
        setOrbPinned((prev) => {
          const next = !prev;
          try {
            localStorage.setItem('nagah_student_radial_orb_pinned', next ? '1' : '0');
          } catch {}
          onToast?.(next ? 'تم تثبيت الزر العائم في مكانه' : 'تم فك تثبيت الزر العائم', 'info');
          return next;
        });
        setMenuOpen(false);
      }
    });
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
    onOpenLabInterface,
    orbPinned
  ]);

  // Adaptive Edge-Aware Concentric Radial Circle Position Calculator (Zero-Overlap near corners & edges)
  const getRadialToolPosition = (idx: number, total: number, orbX: number, orbY: number) => {
    const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const winH = typeof window !== 'undefined' ? window.innerHeight : 720;
    const isMobile = winW < 640;
    const centerX = centerLockedCentered ? winW / 2 : orbX + 24;
    const centerY = centerLockedCentered ? winH - 68 : orbY + 24;

    if (centerLockedCentered) {
      const startAngle = -168;
      const sweepAngle = 156;
      const r1 = isMobile ? 66 : 78;
      const r2 = isMobile ? 116 : 130;
      const maxR1 = Math.min(total, 5);
      const useRing2 = total > 6 && idx >= maxR1;
      const r = useRing2 ? r2 : r1;
      const count = useRing2 ? total - maxR1 : Math.min(total, maxR1);
      const rIdx = useRing2 ? idx - maxR1 : idx;
      const step = sweepAngle / Math.max(1, count - 1);
      const rad = ((startAngle + rIdx * step) * Math.PI) / 180;
      return { x: Math.round(Math.cos(rad) * r), y: Math.round(Math.sin(rad) * r) };
    }

    const isNearLeft = centerX < 135;
    const isNearRight = centerX > winW - 135;
    const isNearTop = centerY < 140;
    const isNearBottom = centerY > winH - 140;

    let startAngle = -90;
    let sweepAngle = 360;

    if (isNearLeft && isNearTop) {
      startAngle = 4; sweepAngle = 84;
    } else if (isNearRight && isNearTop) {
      startAngle = 92; sweepAngle = 84;
    } else if (isNearLeft && isNearBottom) {
      startAngle = -86; sweepAngle = 84;
    } else if (isNearRight && isNearBottom) {
      startAngle = -176; sweepAngle = 84;
    } else if (isNearLeft) {
      startAngle = -78; sweepAngle = 156;
    } else if (isNearRight) {
      startAngle = 102; sweepAngle = 156;
    } else if (isNearTop) {
      startAngle = 12; sweepAngle = 156;
    } else if (isNearBottom) {
      startAngle = -168; sweepAngle = 156;
    }

    const r1 = isMobile ? 64 : 74;
    const r2 = isMobile ? 114 : 126;
    const minChord = isMobile ? 42 : 48;
    const maxRing1 = sweepAngle === 360
      ? Math.max(6, Math.floor((2 * Math.PI * r1) / minChord))
      : Math.max(3, Math.floor(((sweepAngle * Math.PI) / 180 * r1) / minChord) + 1);

    let ringRadius = total <= maxRing1 && sweepAngle === 360 ? (total > 7 ? (isMobile ? 84 : 96) : r1) : r1;
    let ringIdx = idx;
    let ringCount = sweepAngle === 360 && total <= maxRing1 ? total : Math.min(total, maxRing1);

    if (total > maxRing1 && idx >= maxRing1) {
      ringRadius = r2;
      ringIdx = idx - maxRing1;
      ringCount = Math.max(1, total - maxRing1);
    }

    const halfStagger = ringRadius === r2 && sweepAngle === 360 ? (180 / Math.max(1, ringCount)) : 0;
    const step = sweepAngle === 360 ? 360 / Math.max(1, ringCount) : sweepAngle / Math.max(1, ringCount - 1);
    const rad = ((startAngle + halfStagger + ringIdx * step) * Math.PI) / 180;
    const rawX = Math.round(Math.cos(rad) * ringRadius);
    const rawY = Math.round(Math.sin(rad) * ringRadius);

    return {
      x: Math.max(32 - centerX, Math.min(winW - 32 - centerX, rawX)),
      y: Math.max(52 - centerY, Math.min(winH - 32 - centerY, rawY))
    };
  };

  const positionStyle: React.CSSProperties = centerLockedCentered
    ? { left: '50%', bottom: '42px', transform: 'translateX(-50%)' }
    : { left: `${pos.x}px`, top: `${pos.y}px` };

  const floatingContent = (
    <>
      <input ref={fileInputRef} type="file" className="hidden" onChange={handleSubmitFileSelected} />

      {menuOpen && (
        <div
          className="fixed inset-0 z-[100045]"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <div
        data-magnifier-ignore="true"
        className={`fixed z-[100050] select-none touch-none flex flex-col items-center ${
          isDragging ? 'transition-none' : 'transition-all duration-200'
        }`}
        style={positionStyle}
        dir="rtl"
      >
        {/* Compact translucent glowing golden stars badge floating in sync above the orb */}
        <div
          className="relative mb-0.5 p-[1.5px] rounded-full overflow-hidden shadow-[0_0_10px_rgba(251,191,36,0.5)] pointer-events-none nagah-float-gold motion-reduce:animate-none"
          title={`رصيد نجومك: ${stars}`}
        >
          <div
            aria-hidden="true"
            className="absolute inset-[-100%] bg-[conic-gradient(from_0deg,rgba(251,191,36,0.15),rgba(254,240,138,0.95),rgba(245,158,11,0.25),rgba(254,240,138,0.9),rgba(251,191,36,0.15))] animate-[spin_4.5s_linear_infinite] motion-reduce:animate-none"
          />
          <div className="relative px-1.5 py-[1px] rounded-full bg-white/30 dark:bg-slate-900/35 backdrop-blur-md text-amber-600 dark:text-amber-300 flex items-center gap-0.5">
            <Star className="w-2 h-2 fill-amber-400 text-amber-500 drop-shadow-[0_0_4px_rgba(251,191,36,0.9)] shrink-0" />
            <span className="text-[9.5px] font-black tabular-nums leading-none tracking-tight drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)] dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
              {stars}
            </span>
          </div>
        </div>

        {/* Central Compact Transparent 3D Logo Orb */}
        <div className="relative flex items-center justify-center">
          <LogoUpdateProgressRing size={44} strokeWidth={2.5} sideLabelMode="hidden">
            <button
              type="button"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={() => {
                dragRef.current = null;
                setIsDragging(false);
              }}
              aria-label={TOOLTIP_TEXT}
              aria-expanded={menuOpen}
              className={`relative bg-transparent border-0 p-0 rounded-full flex items-center justify-center transition-transform duration-200 hover:scale-115 active:scale-95 focus:outline-none ${
                centerLockedCentered || orbPinned ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
              }`}
            >
              <NagahStarMedallion
                logoSrc={logoSrc && logoSrc !== '/logo.png' ? logoSrc : '/logo-transparent.png'}
                isOpen={menuOpen}
                handRaised={handRaised}
                size={34}
              />
            </button>
          </LogoUpdateProgressRing>

          {/* Unread notifications badge outside button overflow */}
          {unreadNotificationsCount > 0 && !menuOpen && (
            <span className="absolute -top-0.5 right-0 z-20 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center shadow border-2 border-white pointer-events-none">
              {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
            </span>
          )}

          {/* Radial Circular Ring Menu */}
          {menuOpen && (
            <div className="absolute inset-0 pointer-events-none">
              {actions.map((item, idx, arr) => {
                const offset = getRadialToolPosition(idx, arr.length, pos.x, pos.y);
                const Icon = item.icon;
                const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
                const winH = typeof window !== 'undefined' ? window.innerHeight : 720;
                const centerBaseX = centerLockedCentered ? winW / 2 : pos.x + 24;
                const centerBaseY = pos.y + 24;
                const btnAbsX = centerBaseX + offset.x;
                const btnAbsY = centerBaseY + offset.y;

                const pastelSpheres = [
                  { idle: 'from-amber-100/95 via-yellow-200/90 to-amber-300/90 border-white/95 text-amber-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(245,158,11,0.3)]', active: 'from-amber-500 via-amber-600 to-orange-700 border-white text-white ring-3 ring-amber-300/80 shadow-[0_0_20px_rgba(245,158,11,0.65)]' },
                  { idle: 'from-rose-100/95 via-rose-200/90 to-rose-300/90 border-white/95 text-rose-700 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(244,63,94,0.3)]', active: 'from-rose-500 via-rose-600 to-red-700 border-white text-white ring-3 ring-rose-300/80 shadow-[0_0_20px_rgba(244,63,94,0.65)]' },
                  { idle: 'from-sky-100/95 via-sky-200/90 to-blue-300/90 border-white/95 text-sky-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(14,165,233,0.3)]', active: 'from-sky-500 via-blue-600 to-indigo-700 border-white text-white ring-3 ring-sky-300/80 shadow-[0_0_20px_rgba(14,165,233,0.65)]' },
                  { idle: 'from-emerald-100/95 via-emerald-200/90 to-teal-300/90 border-white/95 text-emerald-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(16,185,129,0.3)]', active: 'from-emerald-500 via-emerald-600 to-teal-700 border-white text-white ring-3 ring-emerald-300/80 shadow-[0_0_20px_rgba(16,185,129,0.65)]' },
                  { idle: 'from-cyan-100/95 via-cyan-200/90 to-teal-300/90 border-white/95 text-cyan-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(6,182,212,0.3)]', active: 'from-cyan-500 via-teal-600 to-cyan-700 border-white text-white ring-3 ring-cyan-300/80 shadow-[0_0_20px_rgba(6,182,212,0.65)]' },
                  { idle: 'from-lime-100/95 via-lime-200/90 to-emerald-300/90 border-white/95 text-lime-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(132,204,22,0.3)]', active: 'from-lime-500 via-emerald-600 to-green-700 border-white text-white ring-3 ring-lime-300/80 shadow-[0_0_20px_rgba(132,204,22,0.65)]' },
                  { idle: 'from-orange-100/95 via-orange-200/90 to-amber-300/90 border-white/95 text-orange-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(249,115,22,0.3)]', active: 'from-orange-500 via-orange-600 to-red-600 border-white text-white ring-3 ring-orange-300/80 shadow-[0_0_20px_rgba(249,115,22,0.65)]' },
                  { idle: 'from-indigo-100/95 via-indigo-200/90 to-violet-300/90 border-white/95 text-indigo-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(99,102,241,0.3)]', active: 'from-indigo-500 via-indigo-600 to-violet-700 border-white text-white ring-3 ring-indigo-300/80 shadow-[0_0_20px_rgba(99,102,241,0.65)]' },
                  { idle: 'from-violet-100/95 via-purple-200/90 to-fuchsia-300/90 border-white/95 text-purple-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(168,85,247,0.3)]', active: 'from-purple-500 via-violet-600 to-fuchsia-700 border-white text-white ring-3 ring-purple-300/80 shadow-[0_0_20px_rgba(168,85,247,0.65)]' },
                  { idle: 'from-pink-100/95 via-pink-200/90 to-fuchsia-300/90 border-white/95 text-pink-800 shadow-[inset_0_2px_4px_rgba(255,255,255,0.92),0_6px_16px_rgba(236,72,153,0.3)]', active: 'from-pink-500 via-fuchsia-600 to-rose-700 border-white text-white ring-3 ring-pink-300/80 shadow-[0_0_20px_rgba(236,72,153,0.65)]' }
                ];
                const sphereTheme = pastelSpheres[idx % pastelSpheres.length];

                // Single outward non-overlapping tooltip computed from atan2(offset.y, offset.x) + edge clamping
                const angle = Math.atan2(offset.y, offset.x);
                const cosA = Math.cos(angle);
                const sinA = Math.sin(angle);
                const preferLeft = cosA < -0.25 || btnAbsX > winW - 130;
                const preferRight = !preferLeft && (cosA > 0.25 || btnAbsX < 130);
                const preferAbove = sinA < -0.45 && btnAbsY > 56;
                const preferBelow = sinA > 0.45 && btnAbsY < winH - 56;

                let tooltipPosClass = 'top-1/2 -translate-y-1/2';
                if (preferAbove && !preferLeft && !preferRight) {
                  tooltipPosClass = 'bottom-full mb-2.5 left-1/2 -translate-x-1/2';
                } else if (preferBelow && !preferLeft && !preferRight) {
                  tooltipPosClass = 'top-full mt-2.5 left-1/2 -translate-x-1/2';
                } else if (preferLeft) {
                  const clampedY = btnAbsY < 32 ? 'top-0' : btnAbsY > winH - 40 ? 'bottom-0' : 'top-1/2 -translate-y-1/2';
                  tooltipPosClass = `right-full mr-2.5 ${clampedY}`;
                } else {
                  const clampedY = btnAbsY < 32 ? 'top-0' : btnAbsY > winH - 40 ? 'bottom-0' : 'top-1/2 -translate-y-1/2';
                  tooltipPosClass = `left-full ml-2.5 ${clampedY}`;
                }

                return (
                  <div
                    key={item.id}
                    className="absolute pointer-events-auto transform -translate-x-1/2 -translate-y-1/2 transition-all duration-300 group z-[995] hover:z-[999]"
                    style={{
                      left: `calc(50% + ${offset.x}px)`,
                      top: `calc(50% + ${offset.y}px)`
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-tr from-amber-300/45 via-purple-400/35 to-cyan-300/45 blur-[4px] animate-pulse motion-reduce:animate-none"
                    />
                    <button
                      type="button"
                      onClick={item.onClick}
                      aria-label={item.label}
                      className={`relative w-8 h-8 rounded-full flex items-center justify-center border backdrop-blur-xl bg-gradient-to-br transition-all duration-200 hover:scale-120 active:scale-95 cursor-pointer ${
                        item.active ? `${sphereTheme.active} scale-110 ring-2 ring-amber-300/80` : sphereTheme.idle
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0.5 left-1.5 w-3 h-1.5 rounded-full bg-white/80 blur-[0.6px] -rotate-12"
                      />
                      <Icon className="relative z-10 w-3.5 h-3.5 drop-shadow-[0_1px_2px_rgba(255,255,255,0.55)]" />
                      {item.badge !== undefined && (
                        <span className="absolute -top-1 -right-1 z-20 min-w-[15px] h-[15px] px-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center border border-white">
                          {item.badge > 9 ? '9+' : item.badge}
                        </span>
                      )}
                    </button>
                    <div
                      className={`absolute ${tooltipPosClass} bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl text-slate-900 dark:text-amber-200 border border-white/90 dark:border-white/20 px-2.5 py-1 rounded-xl text-[10px] font-black opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-150 whitespace-nowrap shadow-[0_10px_24px_rgba(15,23,42,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] pointer-events-none z-50`}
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

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(floatingContent, document.body);
  }
  return floatingContent;
};
