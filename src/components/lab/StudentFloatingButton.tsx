import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  LayoutGrid,
  Copy,
  Check
} from 'lucide-react';
import { LogoUpdateProgressRing } from '../LogoUpdateProgressRing';
import { saveAndSubmitToNagah, openMaterialWithFreeLocalApp } from '../../services/nagahLocalWorkspace';
import { transliterateArabicToEnglish } from '../../utils/certificateHelpers';

const TOOLTIP_TEXT = 'أدوات الطالب السريعة — اسحب لتغيير المكان · اضغط 5 مرات لإعادته';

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

function getDefaultAnchor(): { left: number; bottom: number } {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  return { left: isMobile ? 14 : 20, bottom: isMobile ? 78 : 22 };
}

export const StudentFloatingButton: React.FC<StudentFloatingButtonProps> = ({
  student,
  logoSrc = '/icon-192.png?v=3',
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
  // Spawn cleanly in Bottom-Left corner (never collides with top header bars, live broadcast docks, or RTL content)
  const [leftBottomPos, setLeftBottomPos] = useState<{ left: number; bottom: number }>(getDefaultAnchor);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedEn, setCopiedEn] = useState(false);
  const dragStartRef = useRef<{
    mouseX: number;
    mouseY: number;
    origLeft: number;
    origBottom: number;
    moved: boolean;
  } | null>(null);
  const tapTimestampsRef = useRef<number[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onResize = () => {
      setLeftBottomPos((prev) => {
        const maxLeft = Math.max(14, window.innerWidth - 76);
        const maxBottom = Math.max(14, window.innerHeight - 84);
        return {
          left: Math.max(12, Math.min(maxLeft, prev.left)),
          bottom: Math.max(14, Math.min(maxBottom, prev.bottom))
        };
      });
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
      onToast?.(`تم نسخ اسمك الإنجليزي (${englishDisplayName}) — جاهز للصق في المسابقات`, 'success');
    } catch {
      onToast?.(`اسمك الإنجليزي: ${englishDisplayName}`, 'info');
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || centerLockedCentered) return;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
    dragStartRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      origLeft: leftBottomPos.left,
      origBottom: leftBottomPos.bottom,
      moved: false
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isDragging || !dragStartRef.current || centerLockedCentered) return;
    const dx = e.clientX - dragStartRef.current.mouseX;
    const dy = e.clientY - dragStartRef.current.mouseY;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      dragStartRef.current.moved = true;
    }
    if (!dragStartRef.current.moved) return;
    const maxLeft = Math.max(16, window.innerWidth - 74);
    const maxBottom = Math.max(16, window.innerHeight - 82);
    const nextLeft = Math.max(10, Math.min(maxLeft, dragStartRef.current.origLeft + dx));
    const nextBottom = Math.max(12, Math.min(maxBottom, dragStartRef.current.origBottom - dy));
    setLeftBottomPos({ left: nextLeft, bottom: nextBottom });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
    const wasMoved = Boolean(dragStartRef.current?.moved);
    dragStartRef.current = null;
    setIsDragging(false);
    if (wasMoved) return;

    const now = Date.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t <= 1500);
    recent.push(now);
    tapTimestampsRef.current = recent;

    if (recent.length >= 5) {
      tapTimestampsRef.current = [];
      setLeftBottomPos(getDefaultAnchor());
      onToast?.('تمت إعادة زر أدوات الطالب إلى مكانه الأصلي', 'info');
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
  const rank = student?.stats?.rank || 1;
  const totalPeers = student?.stats?.totalPeers || 1;
  const mins = Math.floor(sessionSecondsElapsed / 60);
  const secs = sessionSecondsElapsed % 60;
  const timerStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const viewportH = typeof window !== 'undefined' ? window.innerHeight : 800;
  const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const openDownward = !centerLockedCentered && leftBottomPos.bottom > viewportH - 420;
  const alignRightEdge = !centerLockedCentered && leftBottomPos.left > viewportW - 360;

  const positionStyle: React.CSSProperties = centerLockedCentered
    ? { left: '50%', bottom: '28px', transform: 'translateX(-50%)' }
    : { left: `${leftBottomPos.left}px`, bottom: `${leftBottomPos.bottom}px` };

  const hasLabActions = Boolean(onToggleRaiseHand || onHelpRequest || onOpenMessageTrainer);

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleSubmitFileSelected}
      />

      {menuOpen && (
        <div
          className="fixed inset-0 z-[975] bg-slate-950/20 backdrop-blur-[1px]"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <div
        className="fixed z-[980] select-none"
        style={positionStyle}
        dir="rtl"
      >
        <LogoUpdateProgressRing size={60} strokeWidth={3.5}>
          <button
            type="button"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
              dragStartRef.current = null;
              setIsDragging(false);
            }}
            title={TOOLTIP_TEXT}
            aria-label={TOOLTIP_TEXT}
            aria-expanded={menuOpen}
            className={`w-[52px] h-[52px] rounded-full bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border-2 ${
              menuOpen
                ? 'border-amber-400 ring-4 ring-amber-400/35 scale-105'
                : handRaised
                ? 'border-amber-400 ring-4 ring-amber-400/30 animate-pulse'
                : 'border-emerald-400/85 hover:border-amber-400'
            } shadow-2xl flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing hover:scale-105 transition-all relative touch-none`}
          >
            {logoSrc ? (
              <img
                src={logoSrc}
                alt="النجاح"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.fallback) {
                    img.dataset.fallback = '1';
                    img.src = '/icon-192.png';
                  }
                }}
                className="w-9 h-9 rounded-full object-cover pointer-events-none"
              />
            ) : (
              <span className="text-base font-black text-white pointer-events-none">ن</span>
            )}
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow border border-slate-900">
                {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
              </span>
            )}
          </button>
        </LogoUpdateProgressRing>

        {/* Student Companion Rich Drawer */}
        {menuOpen && (
          <div
            className={`absolute ${openDownward ? 'top-16' : 'bottom-16'} ${
              centerLockedCentered
                ? 'left-1/2 -translate-x-1/2'
                : alignRightEdge
                  ? 'right-0'
                  : 'left-0'
            } w-[336px] max-w-[92vw] max-h-[78vh] overflow-y-auto rounded-3xl bg-slate-900/96 text-slate-100 border-2 border-amber-400/40 shadow-2xl backdrop-blur-xl p-4 space-y-3 z-[990]`}
          >
            {/* Student Header Card */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl border-2 border-amber-400/70 bg-slate-800 overflow-hidden flex items-center justify-center shrink-0">
                  {student?.photoUrl ? (
                    <img src={student.photoUrl} alt={student.fullName || student.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="font-black text-amber-300 text-base">
                      {String(student?.fullName || student?.name || 'ط').charAt(0)}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-black text-white truncate">
                    {student?.fullName || student?.name || 'طالب النجاح'}
                  </div>
                  <div className="text-[11px] font-mono text-amber-300 font-bold flex items-center gap-1.5">
                    <span>{student?.code || student?.studentCode || '—'}</span>
                    {sessionSecondsElapsed > 0 && (
                      <>
                        <span>·</span>
                        <span>{timerStr}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white cursor-pointer transition-colors"
                aria-label="إغلاق القائمة"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Stars & Rank Strip */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="px-3 py-2 rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-between">
                <span className="flex items-center gap-1 text-amber-300 font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> النجوم
                </span>
                <span className="font-black text-white tabular-nums">{stars} ⭐</span>
              </div>
              <div className="px-3 py-2 rounded-2xl bg-indigo-500/15 border border-indigo-500/35 flex items-center justify-between">
                <span className="flex items-center gap-1 text-indigo-300 font-bold">
                  <Trophy className="w-3.5 h-3.5" /> الترتيب
                </span>
                <span className="font-black text-white tabular-nums">#{rank}/{totalPeers}</span>
              </div>
            </div>

            {/* 1-Tap Copy English Name for Kahoot / ClassPoint / Competitions */}
            <button
              type="button"
              onClick={handleCopyEnglishName}
              className="w-full py-2 px-3 rounded-2xl bg-slate-800/90 hover:bg-slate-800 border border-emerald-500/40 text-emerald-200 text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-1.5 min-w-0">
                {copiedEn ? <Check className="w-4 h-4 text-emerald-400 shrink-0" /> : <Copy className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                <span className="truncate">نسخ الاسم الإنجليزي</span>
              </span>
              <span dir="ltr" className="font-mono text-[11px] font-black text-white bg-slate-950/80 px-2 py-0.5 rounded-lg shrink-0">
                {englishDisplayName}
              </span>
            </button>

            {/* Primary Save & Submit CTA */}
            <button
              type="button"
              disabled={submitting}
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2.5 px-3 rounded-2xl bg-gradient-to-l from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all"
            >
              <UploadCloud className="w-4 h-4" />
              <span>{submitting ? 'جارٍ الحفظ والرفع...' : 'حفظ وتسليم ملف إلى النجاح'}</span>
            </button>

            {/* Interactive Controls Grid (only renders wired actions cleanly — zero dead buttons!) */}
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              {onToggleRaiseHand && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleRaiseHand();
                    setMenuOpen(false);
                  }}
                  className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer transition-colors ${
                    handRaised
                      ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                      : 'bg-slate-800/80 hover:bg-slate-800 border-slate-700 text-slate-100'
                  }`}
                >
                  <Hand className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{handRaised ? 'إنزال اليد' : 'رفع اليد'}</span>
                </button>
              )}

              {onHelpRequest && (
                <button
                  type="button"
                  onClick={() => {
                    onHelpRequest();
                    setMenuOpen(false);
                  }}
                  className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-100 flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <HelpCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>طلب مساعدة</span>
                </button>
              )}

              {onOpenMessageTrainer && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenMessageTrainer();
                    setMenuOpen(false);
                  }}
                  className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-100 flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>مراسلة المدرب</span>
                </button>
              )}

              {onOpenNotifications && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenNotifications();
                    setMenuOpen(false);
                  }}
                  className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-100 flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Bell className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span>الإشعارات {unreadNotificationsCount > 0 ? `(${unreadNotificationsCount})` : ''}</span>
                </button>
              )}

              {onOpenFiles && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenFiles();
                    setMenuOpen(false);
                  }}
                  className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-100 flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <FolderOpen className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>الملفات والمواد</span>
                </button>
              )}

              {onOpenPortfolio && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenPortfolio();
                    setMenuOpen(false);
                  }}
                  className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-100 flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Award className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>ملف الإنجاز</span>
                </button>
              )}
            </div>

            {onOpenLabInterface && (
              <button
                type="button"
                onClick={() => {
                  onOpenLabInterface();
                  setMenuOpen(false);
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-indigo-600/90 hover:bg-indigo-600 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LayoutGrid className="w-4 h-4" />
                <span>فتح واجهة المعمل المباشر</span>
              </button>
            )}

            {/* Quick Free Local Opening of Shared Materials */}
            {sharedFiles.length > 0 && (
              <div className="pt-2 border-t border-slate-800 space-y-1.5">
                <div className="text-[11px] font-black text-slate-300">ملفات الحصة المرسلة من المدرب:</div>
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  {sharedFiles.slice(0, 5).map((f, i) => (
                    <button
                      key={f.id || i}
                      type="button"
                      onClick={() => openMaterialWithFreeLocalApp({ title: f.title || f.name || 'ملف', fileUrl: f.url })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-right text-xs font-bold flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="truncate">{f.title || f.name}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {hasLabActions && (
              <div className="text-[10px] text-slate-400 text-center pt-1 flex items-center justify-center gap-1">
                <Clock className="w-3 h-3" />
                <span>اسحب الزر بحرية · 5 ضغطات لإعادته لمكانه</span>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
};
