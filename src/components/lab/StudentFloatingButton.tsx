import React, { useEffect, useRef, useState } from 'react';
import {
  Hand,
  HelpCircle,
  MessageCircle,
  Bell,
  FolderOpen,
  UploadCloud,
  Award,
  Clock,
  Star,
  Trophy,
  X,
  ExternalLink,
  LayoutGrid
} from 'lucide-react';
import { LogoUpdateProgressRing } from '../LogoUpdateProgressRing';
import { saveAndSubmitToNagah, openMaterialWithFreeLocalApp } from '../../services/nagahLocalWorkspace';

const DEFAULT_POS = { x: 20, y: 76 }; // Interpreted as right offset & top offset -> top-right corner!
const TOOLTIP_TEXT = 'اسحب الزر لتغيير مكانه — اضغط خمس مرات لإعادته لمكانه الأصلي';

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
  unreadNotificationsCount?: number;
  sessionSecondsElapsed?: number;
  centerLockedCentered?: boolean;
  sharedFiles?: Array<{ id?: string; title?: string; name?: string; url?: string }>;
  onToast?: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const StudentFloatingButton: React.FC<StudentFloatingButtonProps> = ({
  student,
  logoSrc = '/logo.png',
  handRaised = false,
  onToggleRaiseHand,
  onHelpRequest,
  onOpenMessageTrainer,
  onOpenNotifications,
  onOpenFiles,
  onOpenPortfolio,
  onOpenLabInterface,
  unreadNotificationsCount = 0,
  sessionSecondsElapsed = 0,
  centerLockedCentered = false,
  sharedFiles = [],
  onToast
}) => {
  // STRICT: Always spawns at Top-Right at the beginning of EVERY new session!
  // Dragging moves it for CURRENT session only; 5 rapid clicks reset back to Top-Right.
  const [rightTopPos, setRightTopPos] = useState<{ right: number; top: number }>({
    right: DEFAULT_POS.x,
    top: DEFAULT_POS.y
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const dragStartRef = useRef<{ mouseX: number; mouseY: number; origRight: number; origTop: number; moved: boolean } | null>(null);
  const tapTimestampsRef = useRef<number[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Clear any stale legacy saved position so EVERY new session initializes strictly at Top-Right
    try {
      sessionStorage.removeItem('nagah_student_fab_pos');
      localStorage.removeItem('nagah_student_fab_pos');
    } catch {}
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || centerLockedCentered) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStartRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      origRight: rightTopPos.right,
      origTop: rightTopPos.top,
      moved: false
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isDragging || !dragStartRef.current || centerLockedCentered) return;
    const dx = e.clientX - dragStartRef.current.mouseX;
    const dy = e.clientY - dragStartRef.current.mouseY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      dragStartRef.current.moved = true;
    }
    const maxRight = Math.max(20, window.innerWidth - 76);
    const maxTop = Math.max(20, window.innerHeight - 76);
    const nextRight = Math.max(12, Math.min(maxRight, dragStartRef.current.origRight - dx));
    const nextTop = Math.max(12, Math.min(maxTop, dragStartRef.current.origTop + dy));
    setRightTopPos({ right: nextRight, top: nextTop });
  };

  const handlePointerUp = () => {
    const wasMoved = Boolean(dragStartRef.current?.moved);
    dragStartRef.current = null;
    setIsDragging(false);
    if (wasMoved) return;

    // Track 5 rapid clicks to snap button immediately back to Top-Right default
    const now = Date.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t <= 1600);
    recent.push(now);
    tapTimestampsRef.current = recent;

    if (recent.length >= 5) {
      tapTimestampsRef.current = [];
      setRightTopPos({ right: DEFAULT_POS.x, top: DEFAULT_POS.y });
      onToast?.('تمت إعادة زر منصة النجاح لمكانه الأصلي في أعلى اليمين', 'info');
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
        studentName: student.fullName || 'طالب النجاح',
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

  const stars = Number(student?.stats?.stars ?? Math.floor(Number(student?.totalPoints || student?.points || 0) / 50));
  const rank = student?.stats?.rank || 1;
  const totalPeers = student?.stats?.totalPeers || 1;
  const mins = Math.floor(sessionSecondsElapsed / 60);
  const secs = sessionSecondsElapsed % 60;
  const timerStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const positionStyle: React.CSSProperties = centerLockedCentered
    ? { left: '50%', top: '65%', transform: 'translate(-50%, -50%)' }
    : { right: `${rightTopPos.right}px`, top: `${rightTopPos.top}px` };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleSubmitFileSelected}
      />

      <div
        className="fixed z-[980] select-none"
        style={positionStyle}
        dir="rtl"
      >
        <LogoUpdateProgressRing size={58} strokeWidth={3.5}>
          <button
            type="button"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            title={TOOLTIP_TEXT}
            aria-label={TOOLTIP_TEXT}
            className={`w-12 h-12 rounded-full bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border-2 ${
              handRaised ? 'border-amber-400 ring-4 ring-amber-400/30' : 'border-emerald-400/80'
            } shadow-2xl flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing hover:scale-105 transition-transform relative`}
          >
            {logoSrc ? (
              <img src={logoSrc} alt="النجاح" className="w-8 h-8 rounded-full object-cover pointer-events-none" />
            ) : (
              <span className="text-base font-black text-white pointer-events-none">ن</span>
            )}
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center shadow">
                {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
              </span>
            )}
          </button>
        </LogoUpdateProgressRing>

        {/* Student Companion Rich Drawer */}
        {menuOpen && (
          <div
            className={`absolute top-16 ${
              centerLockedCentered ? 'left-1/2 -translate-x-1/2' : 'right-0'
            } w-[330px] max-w-[92vw] rounded-3xl bg-slate-900/95 text-slate-100 border border-slate-700/90 shadow-2xl backdrop-blur-xl p-4 space-y-3 z-[990]`}
          >
            {/* Student Header Card */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl border border-amber-400/60 bg-slate-800 overflow-hidden flex items-center justify-center shrink-0">
                  {student?.photoUrl ? (
                    <img src={student.photoUrl} alt={student.fullName} className="w-full h-full object-cover" />
                  ) : (
                    <span className="font-black text-amber-300">{String(student?.fullName || 'ط').charAt(0)}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-white truncate">{student?.fullName || 'طالب النجاح'}</div>
                  <div className="text-[10px] font-mono text-amber-300 font-bold">
                    {student?.code || student?.studentCode || '—'} · مدة الجلسة {timerStr}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                aria-label="إغلاق القائمة"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Stars & Rank Strip */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="px-3 py-2 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
                <span className="flex items-center gap-1 text-amber-300 font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> النجوم
                </span>
                <span className="font-black text-white">{stars} ⭐</span>
              </div>
              <div className="px-3 py-2 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-between">
                <span className="flex items-center gap-1 text-indigo-300 font-bold">
                  <Trophy className="w-3.5 h-3.5" /> الترتيب
                </span>
                <span className="font-black text-white">#{rank}/{totalPeers}</span>
              </div>
            </div>

            {/* Primary Save & Submit CTA («حفظ وتسليم إلى النجاح») */}
            <button
              type="button"
              disabled={submitting}
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2.5 px-3 rounded-2xl bg-gradient-to-l from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" />
              <span>{submitting ? 'جارٍ الحفظ والرفع...' : 'حفظ وتسليم إلى النجاح'}</span>
            </button>

            {/* Interactive Controls Grid */}
            <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => {
                  onToggleRaiseHand?.();
                  setMenuOpen(false);
                }}
                className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer ${
                  handRaised
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-slate-800/80 hover:bg-slate-800 border-slate-700 text-slate-200'
                }`}
              >
                <Hand className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{handRaised ? 'إنزال اليد' : 'رفع اليد'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onHelpRequest?.();
                  setMenuOpen(false);
                }}
                className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center gap-2 cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>طلب مساعدة</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenMessageTrainer?.();
                  setMenuOpen(false);
                }}
                className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center gap-2 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 text-sky-400 shrink-0" />
                <span>مراسلة المدرب</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenNotifications?.();
                  setMenuOpen(false);
                }}
                className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center gap-2 cursor-pointer"
              >
                <Bell className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>الإشعارات {unreadNotificationsCount > 0 ? `(${unreadNotificationsCount})` : ''}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenFiles?.();
                  setMenuOpen(false);
                }}
                className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center gap-2 cursor-pointer"
              >
                <FolderOpen className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>الملفات والمواد</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenPortfolio?.();
                  setMenuOpen(false);
                }}
                className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center gap-2 cursor-pointer"
              >
                <Award className="w-4 h-4 text-amber-400 shrink-0" />
                <span>ملف الإنجاز</span>
              </button>
            </div>

            {onOpenLabInterface && (
              <button
                type="button"
                onClick={() => {
                  onOpenLabInterface();
                  setMenuOpen(false);
                }}
                className="w-full py-2 px-3 rounded-xl bg-indigo-600/90 hover:bg-indigo-600 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>فتح واجهة المعمل</span>
              </button>
            )}

            {/* Quick Free Local Opening of Shared Materials */}
            {sharedFiles.length > 0 && (
              <div className="pt-2 border-t border-slate-800 space-y-1.5">
                <div className="text-[10px] font-black text-slate-400">ملفات مرسلة من المدرب (فتح مجاني محلي):</div>
                <div className="space-y-1 max-h-24 overflow-y-auto">
                  {sharedFiles.slice(0, 4).map((f, i) => (
                    <button
                      key={f.id || i}
                      type="button"
                      onClick={() => openMaterialWithFreeLocalApp({ title: f.title || f.name || 'ملف', fileUrl: f.url })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800/70 hover:bg-slate-700 text-right text-[11px] font-bold flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="truncate">{f.title || f.name}</span>
                      <ExternalLink className="w-3 h-3 text-emerald-400 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="text-[10px] text-slate-400 text-center pt-1 flex items-center justify-center gap-1">
              <Clock className="w-3 h-3" />
              <span>{TOOLTIP_TEXT}</span>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
