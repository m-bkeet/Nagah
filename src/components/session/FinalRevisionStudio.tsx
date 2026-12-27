import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Volume2,
  Sparkles,
  Trophy,
  Clock,
  Send,
  CheckCircle2,
  Heart,
  Award,
  Presentation,
  Dices,
  ShieldCheck,
  AlertTriangle,
  Eye,
  EyeOff,
  Languages,
  BookOpen,
  Layers,
  Printer,
  Loader2,
  X
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  ALL_REVISION_PACKS,
  RevisionExamModel,
  RevisionLesson,
  RevisionPack,
  RevisionQuestion,
  buildInteractiveExamPayloadForModel
} from '../../data/revisionPacksRegistry';
import { RevisionDeckSlideStage } from './RevisionDeckSlideStage';
import { CustomRevisionPlanOverride } from './SessionRevisionPlanBar';
import { PrintableInteractiveExamPaper, PaperQuestion } from '../exams/PrintableInteractiveExamPaper';
import { connectLabWebSocket, LabWsConnection } from '../../utils/labRealtimeClient';
import { getStaffAuthHeaders } from '../../utils/authHeaders';
import { audioService } from '../../services/audioService';
import { getGradeShortCode, isArabicTrackGroup } from '../../utils/groupHierarchy';

export interface RevisionStudentItem {
  id: string;
  code: string;
  fullName: string;
  totalPoints?: number;
  isPresent?: boolean;
  isOnlineInLab?: boolean;
  raw?: any;
}

interface FinalRevisionStudioProps {
  pack?: RevisionPack | null;
  students: RevisionStudentItem[];
  groupId?: string;
  groupName?: string;
  courseId?: string;
  courseName?: string;
  trainerName?: string;
  branchId?: string;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onAwardPointsToStudent?: (student: any, points: number, reason: string) => void;
  onRevisionPlanChange?: (plan: CustomRevisionPlanOverride | null) => void;
}

interface LectureStage {
  id: string;
  labelAr: string;
  shortLabel: string;
  kind: 'arrival' | 'explain' | 'wheel';
  lessonNumber?: number;
  durationSec: number;
}

const WHEEL_COLORS = [
  '#2563eb', '#e11d48', '#059669', '#d97706', '#7c3aed', '#0891b2',
  '#ea580c', '#db2777', '#4f46e5', '#16a34a', '#ca8a04', '#0284c7'
];

function buildLecturePlan(durationMinutes: 60 | 120, lessons: RevisionLesson[]): LectureStage[] {
  const isTwoHours = durationMinutes === 120;
  const totalSec = durationMinutes * 60;
  const arrivalSec = isTwoHours ? 10 * 60 : 8 * 60;
  const count = Math.max(1, lessons.length);
  const perLessonTotal = Math.floor((totalSec - arrivalSec) / count);
  const explainSec = Math.max(120, Math.floor(perLessonTotal * 0.46));
  const wheelSec = Math.max(120, perLessonTotal - explainSec);

  const stages: LectureStage[] = [
    {
      id: 'arrival',
      labelAr: 'استقبال وتجهيز الطلاب ودخول الأجهزة',
      shortLabel: 'استقبال',
      kind: 'arrival',
      durationSec: arrivalSec
    }
  ];
  lessons.forEach((lesson) => {
    const l = lesson.lessonNumber;
    stages.push({
      id: `l${l}-explain`,
      labelAr: `الدرس ${l} (${lesson.titleAr}) — شرح الملخص`,
      shortLabel: `د${l} شرح`,
      kind: 'explain',
      lessonNumber: l,
      durationSec: explainSec
    });
    stages.push({
      id: `l${l}-wheel`,
      labelAr: `الدرس ${l} (${lesson.titleAr}) — مسابقة العجلة`,
      shortLabel: `د${l} مسابقة`,
      kind: 'wheel',
      lessonNumber: l,
      durationSec: wheelSec
    });
  });
  return stages;
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function describeSlice(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(startDeg));
  const y1 = cy + r * Math.sin(rad(startDeg));
  const x2 = cx + r * Math.cos(rad(endDeg));
  const y2 = cy + r * Math.sin(rad(endDeg));
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
}

function shortFirstName(name: string): string {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'طالب';
  return parts.length >= 2 && `${parts[0]} ${parts[1]}`.length <= 13 ? `${parts[0]} ${parts[1]}` : parts[0].slice(0, 12);
}

export const FinalRevisionStudio: React.FC<FinalRevisionStudioProps> = ({
  pack = null,
  students,
  groupId = '',
  groupName = '',
  courseId = '',
  courseName = '',
  trainerName = 'المدرب',
  branchId = 'global',
  onShowToast,
  onAwardPointsToStudent,
  onRevisionPlanChange
}) => {
  const [manualPackId, setManualPackId] = useState<string>('');

  // Auto-clear manual fallback whenever group changes or parent detects a real pack
  useEffect(() => {
    setManualPackId('');
  }, [groupId, pack?.id]);

  const effectivePack = useMemo(
    () => pack || ALL_REVISION_PACKS.find((p) => p.id === manualPackId) || null,
    [pack, manualPackId]
  );

  // Always clear top custom plan bar on unmount
  useEffect(() => {
    return () => {
      onRevisionPlanChange?.(null);
    };
  }, [onRevisionPlanChange]);

  // If no pack is active, clear the top bar
  useEffect(() => {
    if (!effectivePack) {
      onRevisionPlanChange?.(null);
    }
  }, [effectivePack, onRevisionPlanChange]);

  if (!effectivePack) {
    return (
      <div
        dir="rtl"
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 text-center shadow-xs space-y-4"
      >
        <div className="w-12 h-12 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
          <BookOpen className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
            لا توجد حزمة مراجعة نهائية مطابقة تلقائياً لهذه المجموعة
          </h3>
          <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
            {groupName || courseName
              ? `المجموعة النشطة حالياً: «${groupName || courseName}». يمكنك فتح إحدى حزم المراجعة النهائية الجاهزة مباشرة من الأسفل:`
              : 'اختر المجموعة من القائمة العلوية أو افتح إحدى حزم المراجعة الجاهزة مباشرة:'}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {ALL_REVISION_PACKS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setManualPackId(p.id)}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-black shadow-xs flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>فتح مراجعة {getGradeShortCode(p.gradeKey)} — {p.gradeLabel}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <ActiveFinalRevisionStudio
      pack={effectivePack}
      students={students}
      groupId={groupId}
      groupName={groupName}
      courseId={courseId}
      courseName={courseName}
      trainerName={trainerName}
      branchId={branchId}
      onShowToast={onShowToast}
      onAwardPointsToStudent={onAwardPointsToStudent}
      onRevisionPlanChange={onRevisionPlanChange}
    />
  );
};

interface ActiveFinalRevisionStudioProps extends Omit<FinalRevisionStudioProps, 'pack'> {
  pack: RevisionPack;
}

const ActiveFinalRevisionStudio: React.FC<ActiveFinalRevisionStudioProps> = ({
  pack,
  students,
  groupId = '',
  groupName = '',
  courseId = '',
  courseName = '',
  trainerName = 'المدرب',
  branchId = 'global',
  onShowToast,
  onAwardPointsToStudent,
  onRevisionPlanChange
}) => {
  // Strictly obeys parent group's pack — NO duplicate grade switcher inside the studio!
  const [unitIdx, setUnitIdx] = useState<number>(0);
  const [lessonIdx, setLessonIdx] = useState<number>(0);
  const [slideIdx, setSlideIdx] = useState<number>(0);
  const [subView, setSubView] = useState<'split' | 'slides' | 'wheel' | 'models'>('split');

  // Integrated Models Preview & Live Launch State inside Final Revision
  const [previewModel, setPreviewModel] = useState<RevisionExamModel | null>(null);
  const [previewTab, setPreviewTab] = useState<'direct' | 'booklet'>('direct');
  const [previewShowAnswers, setPreviewShowAnswers] = useState<boolean>(false);
  const [bookletAnswers, setBookletAnswers] = useState<Record<string, string>>({});
  const [launchingModelId, setLaunchingModelId] = useState<string | null>(null);

  // Trainer controls: Answers HIDDEN by default so screen sharing never spoils answers!
  const [showAnswers, setShowAnswers] = useState<boolean>(false);
  // Instant offline question language (auto-defaults to Arabic for A1 / Arabic-track groups!)
  const [questionLang, setQuestionLang] = useState<'en' | 'ar'>(() =>
    isArabicTrackGroup(`${groupName} ${courseName}`) ? 'ar' : 'en'
  );

  useEffect(() => {
    setUnitIdx(0);
    setLessonIdx(0);
    setSlideIdx(0);
    setSelectedQuestionIdx(0);
    setShowAnswers(false);
  }, [pack.id]);

  useEffect(() => {
    setQuestionLang(isArabicTrackGroup(`${groupName} ${courseName}`) ? 'ar' : 'en');
  }, [groupId, groupName, courseName]);

  const activeUnit = pack.units[unitIdx] || pack.units[0];
  const activeLesson = activeUnit.lessons[lessonIdx] || activeUnit.lessons[0];

  // Ensure minimum 10 questions per lesson (safeguard for future grade packs)
  const lessonQuestions: RevisionQuestion[] = useMemo(() => {
    const base = Array.isArray(activeLesson.questions) ? [...activeLesson.questions] : [];
    if (base.length >= 10) return base;
    const seen = new Set(base.map((q) => q.id));
    for (const l of activeUnit.lessons) {
      if (base.length >= 10) break;
      for (const q of l.questions || []) {
        if (base.length >= 10) break;
        if (!seen.has(q.id)) {
          seen.add(q.id);
          base.push(q);
        }
      }
    }
    return base;
  }, [activeLesson, activeUnit.lessons]);

  // Lecture stages synced directly into the SINGLE top SessionRevisionPlanBar!
  const [planDuration, setPlanDuration] = useState<60 | 120>(60);
  const stages = useMemo(
    () => buildLecturePlan(planDuration, activeUnit.lessons),
    [planDuration, activeUnit.lessons]
  );
  const [stageIndex, setStageIndex] = useState<number>(0);
  const [stageRemainingSec, setStageRemainingSec] = useState<number>(
    () => buildLecturePlan(60, activeUnit.lessons)[0].durationSec
  );
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  // Live Confusion Heatmap Counter
  const [confusedStudents, setConfusedStudents] = useState<Array<{ studentCode: string; studentName: string }>>([]);

  // Slide Broadcasting State
  const [isBroadcastingSlide, setIsBroadcastingSlide] = useState<boolean>(false);

  // Fortune Wheel & Live Revision Arena State
  const wsRef = useRef<LabWsConnection | null>(null);
  const [wheelRotation, setWheelRotation] = useState<number>(0);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [pickedCodesHistory, setPickedCodesHistory] = useState<string[]>([]);
  const [excludePicked, setExcludePicked] = useState<boolean>(true);
  const [selectedQuestionIdx, setSelectedQuestionIdx] = useState<number>(0);
  const [usedQuestionIds, setUsedQuestionIds] = useState<string[]>([]);
  const [liveArena, setLiveArena] = useState<any>({ phase: 'idle' });
  const [cheerFeed, setCheerFeed] = useState<Array<{ id: string; text: string; emoji: string; giftPoints: number }>>([]);
  const [awardedRoundKey, setAwardedRoundKey] = useState<string>('');

  const activeStage = stages[stageIndex] || stages[0];

  // Reset stage clock cleanly whenever unit or pack changes
  useEffect(() => {
    const fresh = buildLecturePlan(planDuration, activeUnit.lessons);
    setStageIndex(0);
    setStageRemainingSec(fresh[0].durationSec);
    setTimerRunning(false);
  }, [pack.id, activeUnit.id, planDuration, activeUnit.lessons]);

  const jumpToStage = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(stages.length - 1, idx));
      setStageIndex(clamped);
      setStageRemainingSec(stages[clamped].durationSec);
      const st = stages[clamped];
      if (st.lessonNumber) {
        const foundIdx = activeUnit.lessons.findIndex((l) => l.lessonNumber === st.lessonNumber);
        if (foundIdx >= 0) {
          setLessonIdx(foundIdx);
          setSlideIdx(0);
          setSelectedQuestionIdx(0);
          setSubView((cur) => (cur === 'split' ? 'split' : st.kind === 'wheel' ? 'wheel' : 'slides'));
        }
      }
    },
    [stages, activeUnit.lessons]
  );

  // Lecture Countdown Interval
  useEffect(() => {
    if (!timerRunning) return;
    const t = window.setInterval(() => {
      setStageRemainingSec((prev) => {
        if (prev > 1) return prev - 1;
        try {
          audioService.playStarSuccess();
        } catch {}
        if (stageIndex + 1 < stages.length) {
          const nextIdx = stageIndex + 1;
          setStageIndex(nextIdx);
          const nextSt = stages[nextIdx];
          if (nextSt.lessonNumber) {
            const foundIdx = activeUnit.lessons.findIndex((l) => l.lessonNumber === nextSt.lessonNumber);
            if (foundIdx >= 0) {
              setLessonIdx(foundIdx);
              setSlideIdx(0);
              setSelectedQuestionIdx(0);
            }
          }
          onShowToast(`انتهى وقت المرحلة — ننتقل إلى: ${nextSt.labelAr}`, 'info');
          return nextSt.durationSec;
        }
        setTimerRunning(false);
        onShowToast('انتهت خطة المحاضرة بالكامل!', 'success');
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [timerRunning, stageIndex, stages, activeUnit.lessons, onShowToast]);

  // Push compact light revision stages into the SINGLE top SessionRevisionPlanBar!
  useEffect(() => {
    if (!onRevisionPlanChange) return;
    onRevisionPlanChange({
      title: `${pack.gradeLabel} · ${activeUnit.lectureLabelAr}`,
      items: stages.map((st, idx) => ({
        id: st.id,
        label: st.shortLabel,
        minutes: Math.max(1, Math.round(st.durationSec / 60)),
        active: idx === stageIndex,
        done: idx < stageIndex,
        onClick: () => jumpToStage(idx)
      })),
      rightSlot: (
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="inline-flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
            {([60, 120] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setPlanDuration(m);
                  const fresh = buildLecturePlan(m, activeUnit.lessons);
                  setStageIndex(0);
                  setStageRemainingSec(fresh[0].durationSec);
                  setTimerRunning(false);
                }}
                className={`px-1.5 py-0.5 rounded text-[10px] font-black cursor-pointer ${
                  planDuration === m
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                }`}
              >
                {m === 60 ? '60د' : '120د'}
              </button>
            ))}
          </div>

          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-black tabular-nums border ${
              stageRemainingSec <= 30
                ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
            }`}
          >
            <Clock className="w-3 h-3" />
            {formatClock(stageRemainingSec)}
          </span>

          <button
            type="button"
            onClick={() => setTimerRunning((r) => !r)}
            className={`px-2 py-0.5 rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer border ${
              timerRunning
                ? 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700'
                : 'bg-emerald-600 text-white border-emerald-700'
            }`}
          >
            {timerRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{timerRunning ? 'إيقاف' : 'بدء'}</span>
          </button>

          <button
            type="button"
            onClick={() => jumpToStage(stageIndex + 1)}
            disabled={stageIndex >= stages.length - 1}
            className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-700 dark:text-slate-200 cursor-pointer"
            title="المرحلة التالية"
          >
            <SkipForward className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => jumpToStage(stageIndex)}
            className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            title="إعادة وقت المرحلة"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      )
    });
  }, [
    onRevisionPlanChange,
    pack.gradeLabel,
    activeUnit.lectureLabelAr,
    activeUnit.lessons,
    stages,
    stageIndex,
    stageRemainingSec,
    planDuration,
    timerRunning,
    jumpToStage
  ]);

  // Connect Trainer WebSocket for Live Revision Wheel & Peer-Rescue Arena
  useEffect(() => {
    const authHeader = getStaffAuthHeaders(false).Authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const ws = connectLabWebSocket({
      role: 'trainer',
      token: token || undefined,
      branchId: branchId && branchId !== 'all' ? branchId : 'global',
      onEvent: (event, data) => {
        if (event === 'lab:init') {
          if (data?.revisionState) setLiveArena(data.revisionState);
          if (Array.isArray(data?.confusionState?.students)) {
            setConfusedStudents(data.confusionState.students);
          }
        } else if (event === 'lab:confusion_state' && data) {
          setConfusedStudents(Array.isArray(data.students) ? data.students : []);
        } else if (event === 'revision:state' && data) {
          setLiveArena(data);
          if ((data.phase || data.stage) === 'spotlight_correct') {
            try {
              audioService.playCelebrationCheer();
              confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } });
            } catch {}
          }
        } else if (event === 'revision:tick' && typeof data?.rescueCountdownSec === 'number') {
          setLiveArena((prev: any) => ({ ...prev, rescueCountdownSec: data.rescueCountdownSec }));
        } else if (event === 'revision:cheer_burst' && data) {
          const gift = Number(data.giftPoints) || 0;
          const entry = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            emoji: String(data.emoji || '👏'),
            giftPoints: gift,
            text:
              gift > 0
                ? `${data.fromStudentName} أهدى +${gift} نقطة لزميله ${data.toStudentName || ''}!`
                : `${data.fromStudentName} يشجع بحماس ${data.emoji || '👏'}`
          };
          setCheerFeed((prev) => [entry, ...prev].slice(0, 6));
        }
      }
    });
    wsRef.current = ws;
    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [branchId]);

  const wheelStudents = useMemo(() => {
    const base = students.filter((s) => s.code || s.fullName);
    const presentOrOnline = base.filter((s) => s.isOnlineInLab || s.isPresent);
    const pool = presentOrOnline.length >= 2 ? presentOrOnline : base;
    if (!excludePicked) return pool;
    const unpicked = pool.filter((s) => !pickedCodesHistory.includes(String(s.code || s.id).toUpperCase()));
    return unpicked.length > 0 ? unpicked : pool;
  }, [students, excludePicked, pickedCodesHistory]);

  const activeQuestion: RevisionQuestion | undefined =
    lessonQuestions[selectedQuestionIdx] || lessonQuestions[0];

  const handleBroadcastSlide = (dataUrl: string, slide: any, idx: number, total: number) => {
    setIsBroadcastingSlide(true);
    const payload = {
      sourceType: 'powerpoint',
      title: `${slide.titleEn} — ${slide.titleAr}`,
      trainerName,
      slideIndex: idx + 1,
      totalSlides: total,
      groupId: groupId || undefined,
      groupName: groupName || undefined,
      courseId: courseId || undefined,
      courseName: courseName || undefined,
      gradeKey: pack.gradeKey,
      gradeLabel: pack.gradeLabel,
      allowUnassignedLab: true
    };
    wsRef.current?.send('trainer:screen_start', payload);
    wsRef.current?.send('trainer:screen_frame', { frame: dataUrl });
    fetch('/api/agent/trainer-screen-frame', {
      method: 'POST',
      headers: getStaffAuthHeaders(true),
      body: JSON.stringify({ action: 'start', frame: dataUrl, ...payload })
    }).catch(() => {});
  };

  const handleStopSlideBroadcast = () => {
    setIsBroadcastingSlide(false);
    wsRef.current?.send('trainer:screen_stop', {});
    fetch('/api/agent/trainer-screen-frame', {
      method: 'POST',
      headers: getStaffAuthHeaders(true),
      body: JSON.stringify({ action: 'stop' })
    }).catch(() => {});
  };

  const handleReadAloudQuestion = (text: string, lang: 'en' | 'ar') => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onShowToast('ميزة القراءة الصوتية غير مدعومة في هذا المتصفح', 'warning');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const cleaned = text.replace(/[….]{3,}/g, lang === 'ar' ? ' فراغ ' : ' blank ');
      const utter = new SpeechSynthesisUtterance(cleaned);
      utter.lang = lang === 'ar' ? 'ar-EG' : 'en-US';
      utter.rate = 0.92;
      window.speechSynthesis.speak(utter);
    } catch {
      onShowToast('تعذر تشغيل الصوت الآن', 'warning');
    }
  };

  const handleSpinWheel = () => {
    if (isSpinning) return;
    if (wheelStudents.length === 0) {
      onShowToast('لا يوجد طلاب في المجموعة الحالية لتدوير العجلة', 'warning');
      return;
    }
    setIsSpinning(true);
    setAwardedRoundKey('');
    const winnerIdx = Math.floor(Math.random() * wheelStudents.length);
    const winner = wheelStudents[winnerIdx];
    const sliceAngle = 360 / wheelStudents.length;
    const targetSliceCenter = winnerIdx * sliceAngle + sliceAngle / 2;
    const extraSpins = 5 * 360;
    const nextRot = wheelRotation + extraSpins + (360 - ((wheelRotation + targetSliceCenter) % 360));
    setWheelRotation(nextRot);

    try {
      audioService.playWheelTick?.();
    } catch {}

    window.setTimeout(() => {
      setIsSpinning(false);
      const code = String(winner.code || winner.id).toUpperCase();
      setPickedCodesHistory((prev) => (prev.includes(code) ? prev : [...prev, code]));
      wsRef.current?.send('revision:spin_pick', {
        studentCode: code,
        studentName: winner.fullName,
        unitNumber: activeUnit.unitNumber,
        lessonNumber: activeLesson.lessonNumber,
        lessonTitleAr: activeLesson.titleAr,
        groupId: groupId || undefined,
        groupName: groupName || undefined,
        gradeKey: pack.gradeKey,
        allowUnassignedLab: true
      });
      try {
        audioService.playCelebrationCheer();
        confetti({ particleCount: 55, spread: 60, origin: { y: 0.65 } });
      } catch {}
      onShowToast(`تم اختيار البطل: ${winner.fullName}! اختر السؤال وابثّه الآن`, 'success');
    }, 3200);
  };

  const handleBroadcastQuestionToSpotlight = (q: RevisionQuestion) => {
    if (!liveArena?.spotlightStudent?.studentCode) {
      onShowToast('قم بتدوير العجلة لاختيار الطالب البطل أولاً', 'warning');
      return;
    }
    setUsedQuestionIds((prev) => (prev.includes(q.id) ? prev : [...prev, q.id]));
    setAwardedRoundKey('');
    wsRef.current?.send('revision:show_question', {
      questionId: q.id,
      type: q.type,
      text: q.text,
      textAr: q.textAr,
      options: q.options,
      optionsAr: q.optionsAr,
      correctAnswer: q.correctAnswer,
      explanationAr: q.explanationAr,
      thinkingSeconds: q.thinkingSeconds,
      unitNumber: q.unit,
      lessonNumber: q.lesson,
      lessonTitleAr: activeLesson.titleAr,
      groupId: groupId || undefined,
      groupName: groupName || undefined,
      gradeKey: pack.gradeKey,
      allowUnassignedLab: true
    });
    onShowToast(`تم بث السؤال لجميع الشاشات (الإجابة مفعّلة للبطل ${liveArena.spotlightStudent.studentName} فقط)`, 'success');
  };

  const handleAwardSpotlightWin = () => {
    const sp = liveArena?.spotlightStudent;
    if (!sp || !onAwardPointsToStudent) return;
    const roundKey = `sp-${sp.studentCode}-${liveArena?.question?.questionId || ''}`;
    if (awardedRoundKey === roundKey) return;
    const match = students.find((s) => String(s.code || s.id).toUpperCase() === String(sp.studentCode).toUpperCase());
    const giftBonus = Number(liveArena?.giftedPointsTotal || 0);
    const totalPts = 10 + giftBonus;
    onAwardPointsToStudent(
      match?.raw || { id: match?.id || sp.studentCode, code: sp.studentCode, fullName: sp.studentName },
      totalPts,
      `إجابة صحيحة في عجلة المراجعة النهائية (+10${giftBonus > 0 ? ` + ${giftBonus} هدية زملاء` : ''})`
    );
    setAwardedRoundKey(roundKey);
    onShowToast(`تم اعتماد +${totalPts} نقطة للبطل ${sp.studentName}!`, 'success');
  };

  const handleAwardAllRescuers = () => {
    if (!onAwardPointsToStudent) return;
    const answers = Object.values((liveArena?.peerRescueAnswers || {}) as Record<string, any>).filter((a) => a.isCorrect);
    if (answers.length === 0) {
      onShowToast('لا توجد إجابات إنقاذ صحيحة بعد', 'info');
      return;
    }
    const roundKey = `rescue-${liveArena?.question?.questionId || ''}-${answers.length}`;
    if (awardedRoundKey === roundKey) return;
    answers.forEach((a) => {
      const match = students.find((s) => String(s.code || s.id).toUpperCase() === String(a.studentCode).toUpperCase());
      onAwardPointsToStudent(
        match?.raw || { id: match?.id || a.studentCode, code: a.studentCode, fullName: a.studentName },
        5,
        `مساعدة زميلك في مسابقة الإنقاذ بالمراجعة النهائية (+5)`
      );
    });
    setAwardedRoundKey(roundKey);
    onShowToast(`تم منح +5 نقاط لـ ${answers.length} بطل ساعدوا زميلهم!`, 'success');
  };

  const handleFinishRoundAndNext = () => {
    wsRef.current?.send('revision:finish_round', {});
    if (selectedQuestionIdx + 1 < lessonQuestions.length) {
      setSelectedQuestionIdx(selectedQuestionIdx + 1);
    }
  };

  const peerRescueList = Object.values((liveArena?.peerRescueAnswers || {}) as Record<string, any>);
  const correctRescuers = peerRescueList.filter((a) => a.isCorrect);

  const displayedQuestionText =
    activeQuestion && (questionLang === 'ar' && activeQuestion.textAr ? activeQuestion.textAr : activeQuestion.text);

  const displayedOptions = activeQuestion
    ? activeQuestion.options.map((opt, idx) => ({
        original: opt,
        label:
          questionLang === 'ar'
            ? activeQuestion.type === 'true_false'
              ? /^true$/i.test(opt)
                ? 'صح'
                : 'خطأ'
              : activeQuestion.optionsAr?.[idx] || opt
            : opt,
        isCorrect: opt === activeQuestion.correctAnswer
      }))
    : [];

  return (
    <div className="space-y-3" dir="rtl">
      {/* ==================================================================== */}
      {/* CLEAN LIGHT-MODE COMPACT CONTROLS BAR (NO DARK BANNER, NO DUPLICATE GRADE SWITCHER) */}
      {/* ==================================================================== */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2.5 sm:p-3 shadow-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {/* Unit / Part Toggle */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              {pack.units.map((u, idx) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setUnitIdx(idx);
                    setLessonIdx(0);
                    setSlideIdx(0);
                    setSelectedQuestionIdx(0);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-black cursor-pointer transition-colors ${
                    unitIdx === idx
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700'
                  }`}
                >
                  {u.lectureLabelAr} ({u.lessons.length} دروس)
                </button>
              ))}
            </div>

            {activeStage && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-[11px] font-bold text-indigo-800 dark:text-indigo-200">
                <span>{activeStage.labelAr}</span>
              </span>
            )}

            {confusedStudents.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  wsRef.current?.send('lab:confusion_clear', {});
                  setConfusedStudents([]);
                  onShowToast('تم تصفير مؤشر الارتباك بعد إعادة الشرح ✅', 'success');
                }}
                title="اضغط بعد إعادة الشرح لتصفير تنبيه الطلاب"
                className="px-2.5 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 text-xs font-black flex items-center gap-1.5 cursor-pointer animate-pulse"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{confusedStudents.length} طالب محتاج إعادة شرح (تصفير)</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Show / Hide Correct Answers Toggle (Default HIDDEN for safe screen sharing!) */}
            <button
              type="button"
              onClick={() => setShowAnswers((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer border transition-colors ${
                showAnswers
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                  : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
              }`}
              title="إخفاء الإجابات الصحيحة أثناء عرض الشاشة للطلاب"
            >
              {showAnswers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{showAnswers ? 'إخفاء الإجابات' : 'إظهار الإجابات'}</span>
            </button>

            {/* View Switch */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl shrink-0 flex-wrap">
              {([
                { id: 'split', label: 'الكل' },
                { id: 'slides', label: 'الشرائح' },
                { id: 'wheel', label: 'العجلة والأسئلة' },
                { id: 'models', label: `نماذج الاختبار (${pack.models.length})` }
              ] as const).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSubView(v.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                    subView === v.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Lesson Chips Row */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 border-t border-slate-100 dark:border-slate-800 pt-2">
          {activeUnit.lessons.map((l, idx) => (
            <button
              key={l.id}
              type="button"
              onClick={() => {
                setLessonIdx(idx);
                setSlideIdx(0);
                setSelectedQuestionIdx(0);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-black shrink-0 cursor-pointer transition-colors ${
                lessonIdx === idx
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-slate-700'
              }`}
            >
              د{l.lessonNumber}: {l.titleAr.slice(0, 22)}{l.titleAr.length > 22 ? '…' : ''}
            </button>
          ))}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* MAIN DUAL WORKSPACE: SLIDE PRESENTER + LIVE FORTUNE WHEEL ARENA */}
      {/* ==================================================================== */}
      <div className={`grid grid-cols-1 ${subView === 'split' ? 'xl:grid-cols-12' : ''} gap-4`}>
        {/* PANEL A: LESSON SLIDE PRESENTER + FULLSCREEN PPT + BROADCAST */}
        {(subView === 'split' || subView === 'slides') && (
          <div className={`${subView === 'split' ? 'xl:col-span-6' : ''} bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-3`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Presentation className="w-4 h-4 text-orange-600 shrink-0" />
                <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">
                  ملخص الدرس {activeLesson.lessonNumber} — {activeLesson.titleAr}
                </h3>
              </div>
              <span className="text-[11px] font-bold text-slate-500 shrink-0">
                {activeLesson.slides.length} شريحة
              </span>
            </div>

            <RevisionDeckSlideStage
              slides={activeLesson.slides}
              activeSlideIndex={slideIdx}
              onChangeSlideIndex={setSlideIdx}
              deckTitle={`${pack.gradeLabel} - Lesson ${activeLesson.lessonNumber}`}
              pptxFileName={`ICT_${pack.gradeKey}_Part${activeUnit.unitNumber}_L${activeLesson.lessonNumber}.pptx`}
              sourcePdfUrl={pack.sourcePdfUrl}
              isBroadcasting={isBroadcastingSlide}
              onBroadcastSlide={handleBroadcastSlide}
              onStopBroadcast={handleStopSlideBroadcast}
              compact={subView === 'split'}
            />
          </div>
        )}

        {/* PANEL B: INTERACTIVE FORTUNE WHEEL + LESSON QUESTIONS (10+) + PEER RESCUE */}
        {(subView === 'split' || subView === 'wheel') && (
          <div className={`${subView === 'split' ? 'xl:col-span-6' : ''} bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-4`}>
            {/* Top Row: Wheel + Picked Hero Status */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-5 flex flex-col items-center gap-2.5">
                <div className="relative w-48 h-48 sm:w-52 sm:h-52 select-none">
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[18px] border-t-amber-500 drop-shadow" />
                  <svg
                    viewBox="0 0 220 220"
                    className="w-full h-full drop-shadow-md"
                    style={{
                      transform: `rotate(${wheelRotation}deg)`,
                      transition: isSpinning ? 'transform 3.2s cubic-bezier(0.16, 0.88, 0.22, 1)' : 'none'
                    }}
                  >
                    {wheelStudents.length === 0 ? (
                      <circle cx="110" cy="110" r="102" fill="#e2e8f0" />
                    ) : wheelStudents.length === 1 ? (
                      <>
                        <circle cx="110" cy="110" r="102" fill="#2563eb" />
                        <text x="110" y="114" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="900">
                          {shortFirstName(wheelStudents[0].fullName)}
                        </text>
                      </>
                    ) : (
                      wheelStudents.map((st, idx) => {
                        const slice = 360 / wheelStudents.length;
                        const start = idx * slice;
                        const end = start + slice;
                        const mid = start + slice / 2;
                        const rad = ((mid - 90) * Math.PI) / 180;
                        const tx = 110 + 64 * Math.cos(rad);
                        const ty = 110 + 64 * Math.sin(rad);
                        return (
                          <g key={st.id || idx}>
                            <path
                              d={describeSlice(110, 110, 102, start, end)}
                              fill={WHEEL_COLORS[idx % WHEEL_COLORS.length]}
                              stroke="#ffffff"
                              strokeWidth="1.8"
                            />
                            <text
                              x={tx}
                              y={ty}
                              fill="#ffffff"
                              fontSize={wheelStudents.length > 10 ? '8.5' : '10.5'}
                              fontWeight="800"
                              textAnchor="middle"
                              dominantBaseline="middle"
                              transform={`rotate(${mid}, ${tx}, ${ty})`}
                            >
                              {shortFirstName(st.fullName)}
                            </text>
                          </g>
                        );
                      })
                    )}
                    <circle cx="110" cy="110" r="20" fill="#ffffff" stroke="#f59e0b" strokeWidth="3.5" />
                    <text x="110" y="114" textAnchor="middle" fill="#4f46e5" fontSize="10" fontWeight="900">
                      GO
                    </text>
                  </svg>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap justify-center">
                  <button
                    type="button"
                    disabled={isSpinning || wheelStudents.length === 0}
                    onClick={handleSpinWheel}
                    className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Dices className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
                    <span>{isSpinning ? 'تدور...' : 'تدوير العجلة'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickedCodesHistory([])}
                    className="px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold cursor-pointer"
                    title="إعادة إتاحة جميع الطلاب في العجلة"
                  >
                    تصفير ({pickedCodesHistory.length})
                  </button>
                </div>

                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={excludePicked}
                    onChange={(e) => setExcludePicked(e.target.checked)}
                    className="rounded"
                  />
                  <span>بدون تكرار ({wheelStudents.length} متاح)</span>
                </label>
              </div>

              {/* Picked Hero & Live Arena Control Card */}
              <div className="sm:col-span-7 space-y-2.5">
                <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
                      <Trophy className="w-3.5 h-3.5 text-amber-500" />
                      البطل المختار حالياً
                    </span>
                    {liveArena?.phase && liveArena.phase !== 'idle' && (
                      <button
                        type="button"
                        onClick={() => wsRef.current?.send('revision:close', {})}
                        className="text-[10px] font-black text-rose-600 hover:underline cursor-pointer"
                      >
                        إغلاق المسابقة
                      </button>
                    )}
                  </div>

                  {liveArena?.spotlightStudent ? (
                    <div className="space-y-1.5">
                      <div className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                        <span>🌟 {liveArena.spotlightStudent.studentName}</span>
                        <span className="text-xs font-mono text-slate-500">({liveArena.spotlightStudent.studentCode})</span>
                      </div>

                      {liveArena.phase === 'picked' && (
                        <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                          شاشته تحتفل الآن! اختر سؤالاً بالأسفل واضغط «بث السؤال».
                        </div>
                      )}

                      {liveArena.phase === 'question_spotlight' && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <span className="text-xs font-black text-sky-700 dark:text-sky-300">
                            بانتظار إجابة البطل...
                          </span>
                          <button
                            type="button"
                            onClick={() => wsRef.current?.send('revision:force_rescue', {})}
                            className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black cursor-pointer"
                          >
                            فتح الإنقاذ الآن
                          </button>
                        </div>
                      )}

                      {liveArena.phase === 'spotlight_correct' && (
                        <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 space-y-2">
                          <div className="text-xs font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>
                              إجابة صحيحة! يستحق +10 نقاط
                              {liveArena.giftedPointsTotal > 0 ? ` + ${liveArena.giftedPointsTotal} هدايا زملاء` : ''}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={handleAwardSpotlightWin}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                            >
                              <Award className="w-3.5 h-3.5" />
                              <span>اعتماد النقاط</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleFinishRoundAndNext}
                              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black cursor-pointer"
                            >
                              السؤال التالي
                            </button>
                          </div>
                        </div>
                      )}

                      {liveArena.phase === 'rescue_countdown' && (
                        <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-xs font-black text-amber-900 dark:text-amber-200">
                          ⏳ أخطأ البطل — إنقاذ الأصدقاء خلال ({liveArena.rescueCountdownSec ?? 5} ث)...
                        </div>
                      )}

                      {liveArena.phase === 'rescue_open' && (
                        <div className="p-2.5 rounded-xl bg-violet-50 dark:bg-violet-950/50 border border-violet-300 dark:border-violet-700 space-y-2">
                          <div className="text-xs font-black text-violet-900 dark:text-violet-200 flex items-center justify-between gap-2">
                            <span>🎈 مسابقة الإنقاذ مفتوحة!</span>
                            <span>{correctRescuers.length} / {peerRescueList.length}</span>
                          </div>
                          {correctRescuers.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {correctRescuers.map((r: any) => (
                                <span
                                  key={r.studentCode}
                                  className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-black"
                                >
                                  🎈 {r.studentName} (+5)
                                </span>
                              ))}
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={correctRescuers.length === 0}
                              onClick={handleAwardAllRescuers}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>منح +5 ({correctRescuers.length})</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleFinishRoundAndNext}
                              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black cursor-pointer"
                            >
                              إنهاء الجولة
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-xs font-bold text-slate-600 dark:text-slate-400">
                      اضغط «تدوير العجلة» لاختيار طالب وبدء الجولة التفاعلية.
                    </div>
                  )}
                </div>

                {cheerFeed.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 space-y-1">
                    <div className="text-[10px] font-black text-rose-700 dark:text-rose-300 flex items-center gap-1">
                      <Heart className="w-3 h-3" />
                      تشجيع وهدايا الزملاء:
                    </div>
                    <div className="space-y-0.5 max-h-20 overflow-y-auto">
                      {cheerFeed.map((c) => (
                        <div key={c.id} className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                          {c.emoji} {c.text}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ============================================================== */}
            {/* LESSON QUESTION BANK (10+ UNIQUE Qs + INSTANT AR/EN + HIDE/SHOW ANSWERS) */}
            {/* ============================================================== */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>أسئلة الدرس {activeLesson.lessonNumber} ({lessonQuestions.length} سؤالاً)</span>
                </div>

                {/* Instant Zero-Latency Offline Language Switch */}
                <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700">
                  <Languages className="w-3.5 h-3.5 text-indigo-600 mx-1" />
                  <button
                    type="button"
                    onClick={() => setQuestionLang('en')}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-black cursor-pointer ${
                      questionLang === 'en' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuestionLang('ar')}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-black cursor-pointer ${
                      questionLang === 'ar' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    عربي
                  </button>
                </div>
              </div>

              {/* Prominent Numbered Grid of ALL Questions in This Lesson */}
              <div className="flex flex-wrap items-center gap-1.5">
                {lessonQuestions.map((q, idx) => {
                  const used = usedQuestionIds.includes(q.id);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setSelectedQuestionIdx(idx)}
                      className={`min-w-[30px] h-7 px-1.5 rounded-lg text-[11px] font-black cursor-pointer transition-colors ${
                        idx === selectedQuestionIdx
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : used
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {activeQuestion && (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-black">
                        سؤال {selectedQuestionIdx + 1}/{lessonQuestions.length} · {activeQuestion.type === 'mcq' ? 'اختيار من متعدد' : 'صح وخطأ'} · {activeQuestion.thinkingSeconds} ث
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleReadAloudQuestion(displayedQuestionText || '', questionLang)}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-400 text-xs font-black flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-sky-600" />
                        <span>قراءة</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowAnswers((prev) => !prev)}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-black flex items-center gap-1 cursor-pointer ${
                          showAnswers
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-amber-50 border-amber-300 text-amber-800'
                        }`}
                      >
                        {showAnswers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{showAnswers ? 'إخفاء' : 'الإجابة'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleBroadcastQuestionToSpotlight(activeQuestion)}
                        className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>بث السؤال</span>
                      </button>
                    </div>
                  </div>

                  <div
                    dir={questionLang === 'ar' ? 'rtl' : 'ltr'}
                    className={`text-sm sm:text-base font-black text-slate-900 dark:text-white leading-relaxed ${
                      questionLang === 'ar' ? 'text-right' : 'text-left'
                    }`}
                  >
                    {displayedQuestionText}
                  </div>

                  <div
                    dir={questionLang === 'ar' ? 'rtl' : 'ltr'}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-1.5"
                  >
                    {displayedOptions.map((opt, oi) => {
                      const revealThis = showAnswers && opt.isCorrect;
                      return (
                        <div
                          key={oi}
                          className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border flex items-center justify-between gap-2 transition-colors ${
                            revealThis
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span>
                            {activeQuestion.type === 'mcq' ? `${String.fromCharCode(97 + oi)}. ` : ''}
                            {opt.label}
                          </span>
                          {revealThis && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>

                  {showAnswers && activeQuestion.explanationAr && (
                    <div className="px-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                      💡 الشرح: {activeQuestion.explanationAr}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* STEP 3: INTEGRATED 10 EXAM MODELS RIGHT INSIDE FINAL REVISION!        */}
      {/* ==================================================================== */}
      {(subView === 'split' || subView === 'models') && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                نماذج اختبارات المراجعة النهائية ({pack.models.length} نماذج · {getGradeShortCode(pack.gradeKey)})
              </h3>
            </div>
            <span className="text-[11px] font-bold text-slate-500">
              معاينة مباشرة أو ورقة بوكليت أو بث مباشر لأجهزة الطلاب
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {pack.models.map((model) => {
              const mcqCount = model.questions.filter((q) => q.type === 'mcq').length;
              const tfCount = model.questions.filter((q) => q.type === 'true_false').length;
              const isBusy = launchingModelId === model.id;
              return (
                <div
                  key={model.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-black text-indigo-600 dark:text-indigo-400">
                        نموذج #{model.modelNumber}
                      </span>
                      <span className="text-[10px] font-bold text-slate-500">
                        {model.durationMinutes} د
                      </span>
                    </div>
                    <div dir="ltr" className="text-xs font-black text-slate-900 dark:text-white leading-snug">
                      {model.title}
                    </div>
                    <div className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                      {model.questions.length} سؤال ({mcqCount} MCQ · {tfCount} T/F)
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewModel(model);
                        setPreviewTab('direct');
                        setPreviewShowAnswers(false);
                        setBookletAnswers({});
                      }}
                      className="flex-1 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10.5px] font-black text-slate-700 dark:text-slate-200 hover:border-indigo-400 flex items-center justify-center gap-1 cursor-pointer"
                      title="معاينة مباشرة للأسئلة"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>معاينة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewModel(model);
                        setPreviewTab('booklet');
                        setPreviewShowAnswers(false);
                        setBookletAnswers({});
                      }}
                      className="px-2 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 text-[10.5px] font-black cursor-pointer"
                      title="عرض ورقة البوكليت للطباعة أو العرض"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        setLaunchingModelId(model.id);
                        try {
                          const targetCourseId = courseId || `course-${pack.gradeKey}`;
                          const payload = buildInteractiveExamPayloadForModel(model, {
                            courseId: targetCourseId,
                            groupId: groupId || undefined,
                            branchId: branchId && branchId !== 'all' ? branchId : 'branch-1'
                          });
                          const created = await fetch('/api/exams/create-full', {
                            method: 'POST',
                            headers: getStaffAuthHeaders(true),
                            body: JSON.stringify(payload)
                          }).then((r) => r.json());
                          const createdExamId = created?.exam?.id;
                          if (createdExamId) {
                            await fetch('/api/agent/broadcast', {
                              method: 'POST',
                              headers: getStaffAuthHeaders(true),
                              body: JSON.stringify({
                                platform: 'nagah_exam',
                                title: model.title,
                                examId: createdExamId,
                                groupId: groupId || undefined,
                                groupName: groupName || undefined,
                                courseId: targetCourseId,
                                courseName: courseName || undefined,
                                gradeKey: pack.gradeKey,
                                gradeLabel: pack.gradeLabel,
                                mode: 'live',
                                branchId: branchId && branchId !== 'all' ? branchId : 'global'
                              })
                            });
                            onShowToast(`تم بث «${model.title}» لأجهزة طلاب المجموعة الآن!`, 'success');
                          } else {
                            onShowToast(created?.error || 'تعذر نشر النموذج حالياً', 'error');
                          }
                        } catch {
                          onShowToast('تعذر الاتصال بالخادم لبث النموذج', 'error');
                        } finally {
                          setLaunchingModelId(null);
                        }
                      }}
                      className="flex-1 px-2 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer"
                      title="نشر وبث الاختبار فوراً لأجهزة الطلاب"
                    >
                      {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                      <span>بث</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* DUAL PREVIEW MODAL FOR REVISION MODELS (معاينة مباشرة + ورقة البوكليت + عربي/EN) */}
      {previewModel && (() => {
        const isAr = questionLang === 'ar';
        const bookletQuestions: PaperQuestion[] = previewModel.questions.map((q) => {
          const opts =
            q.type === 'true_false'
              ? isAr ? ['صح', 'خطأ'] : ['True', 'False']
              : isAr && Array.isArray(q.optionsAr) && q.optionsAr.length > 0
              ? q.optionsAr
              : q.options;
          const correctIdx = q.options.findIndex((o) => o === q.correctAnswer);
          const localizedCorrect =
            q.type === 'true_false'
              ? isAr ? (/^true$/i.test(q.correctAnswer) ? 'صح' : 'خطأ') : q.correctAnswer
              : isAr && correctIdx >= 0 && q.optionsAr?.[correctIdx]
              ? q.optionsAr[correctIdx]
              : q.correctAnswer;
          return {
            id: q.id,
            questionType: q.type === 'mcq' ? 'mcq' : 'true_false',
            questionText: isAr && q.textAr ? q.textAr : q.text,
            options: opts,
            correctAnswer: localizedCorrect,
            marks: 1,
            explanation: q.explanationAr || '',
            lessonTitle: `Lesson ${q.lesson}`,
            unitNumber: q.unit
          };
        });
        return (
          <div className="fixed inset-0 z-[1050] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4" dir="rtl">
            <div className="w-full max-w-5xl max-h-[90dvh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
              <div className="px-4 py-3 bg-indigo-50/90 dark:bg-slate-800 border-b border-indigo-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <BookOpen className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span dir="ltr" className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                    {previewModel.title}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex items-center gap-0.5 bg-white dark:bg-slate-900 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => setPreviewTab('direct')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                        previewTab === 'direct' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      معاينة مباشرة
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewTab('booklet')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                        previewTab === 'booklet' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      ورقة البوكليت
                    </button>
                  </div>
                  <div className="inline-flex items-center gap-0.5 bg-white dark:bg-slate-900 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700">
                    <Languages className="w-3.5 h-3.5 text-indigo-600 mx-1" />
                    <button
                      type="button"
                      onClick={() => setQuestionLang('en')}
                      className={`px-2 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                        questionLang === 'en' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuestionLang('ar')}
                      className={`px-2 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                        questionLang === 'ar' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      عربي
                    </button>
                  </div>
                  {previewTab === 'direct' && (
                    <button
                      type="button"
                      onClick={() => setPreviewShowAnswers((v) => !v)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-black flex items-center gap-1 cursor-pointer border ${
                        previewShowAnswers
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-amber-50 border-amber-300 text-amber-800'
                      }`}
                    >
                      {previewShowAnswers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{previewShowAnswers ? 'إخفاء الإجابات' : 'إظهار الإجابات'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPreviewModel(null)}
                    className="p-1.5 rounded-lg bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-600 border border-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-3 sm:p-4 bg-slate-50/70 dark:bg-slate-950/60">
                {previewTab === 'booklet' ? (
                  <PrintableInteractiveExamPaper
                    title={previewModel.title}
                    gradeLabel={pack.gradeLabel}
                    gradeKey={pack.gradeKey}
                    defaultLanguage={questionLang}
                    language={questionLang}
                    onLanguageChange={setQuestionLang}
                    durationMinutes={previewModel.durationMinutes}
                    questions={bookletQuestions}
                    studentAnswers={bookletAnswers}
                    onAnswerChange={(qId, val) => setBookletAnswers((prev) => ({ ...prev, [qId]: val }))}
                    isPreviewMode={true}
                    strict15Marks={false}
                  />
                ) : (
                  <div className="space-y-2.5">
                    {previewModel.questions.map((q, idx) => {
                      const qText = isAr && q.textAr ? q.textAr : q.text;
                      const qOpts =
                        q.type === 'true_false'
                          ? isAr ? ['صح', 'خطأ'] : ['True', 'False']
                          : isAr && Array.isArray(q.optionsAr) && q.optionsAr.length > 0
                          ? q.optionsAr
                          : q.options;
                      const correctIdx = q.options.findIndex((o) => o === q.correctAnswer);
                      return (
                        <div
                          key={q.id}
                          className="p-3.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-black text-indigo-600 dark:text-indigo-400">
                              سؤال {idx + 1} · {q.type === 'mcq' ? 'اختيار من متعدد' : 'صح وخطأ'} · Lesson {q.lesson}
                            </span>
                            {previewShowAnswers && (
                              <span className="text-[11px] font-black text-emerald-700 dark:text-emerald-400" dir={isAr ? 'rtl' : 'ltr'}>
                                ✓ {isAr && correctIdx >= 0 && q.optionsAr?.[correctIdx] ? q.optionsAr[correctIdx] : q.correctAnswer}
                              </span>
                            )}
                          </div>
                          <div dir={isAr ? 'rtl' : 'ltr'} className={`text-sm font-bold text-slate-900 dark:text-white ${isAr ? 'text-right' : 'text-left'}`}>
                            {qText}
                          </div>
                          {q.type === 'mcq' && (
                            <div dir={isAr ? 'rtl' : 'ltr'} className="flex flex-wrap gap-1.5 pt-0.5">
                              {qOpts.map((opt, oi) => {
                                const isCorrect = previewShowAnswers && q.options[oi] === q.correctAnswer;
                                return (
                                  <span
                                    key={oi}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                                      isCorrect
                                        ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                    }`}
                                  >
                                    {String.fromCharCode(97 + oi)}. {opt}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
