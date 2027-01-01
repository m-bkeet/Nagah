import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
  X,
  Radio,
  UserPlus,
  Maximize2,
  Minimize2,
  ThumbsUp,
  ArrowLeft,
  Star,
  Zap,
  Share2,
  Lock,
  Unlock
} from 'lucide-react';
import { api } from '../../services/api';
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
import { speakRevisionQuestion, stopRevisionSpeech } from '../../utils/revisionSpeech';
import { getPublicBaseUrl } from '../../utils/urlHelper';
import {
  computeSmartQuestionSeconds,
  buildGroupProgressSnapshot
} from '../../utils/smartQuestionTimer';
import {
  getDeterministicRevisionModelId,
  saveExamsToLocalVault,
  saveLocalExamQuestions
} from '../../utils/localExamsVault';

export interface RevisionStudentItem {
  id: string;
  code: string;
  fullName: string;
  totalPoints?: number;
  isPresent?: boolean;
  isOnlineInLab?: boolean;
  raw?: any;
}

export type RevisionAudienceMode = 'lab_online_only' | 'current_group' | 'course_all' | 'course_group';

export interface RevisionCourseGroupOption {
  id: string;
  name: string;
  courseId?: string;
  students: RevisionStudentItem[];
}

interface FinalRevisionStudioProps {
  pack?: RevisionPack | null;
  students: RevisionStudentItem[];
  extraOnlineStudents?: RevisionStudentItem[];
  courseGroups?: RevisionCourseGroupOption[];
  wheelResetSignal?: number;
  onAddGuestStudent?: (student: RevisionStudentItem) => void;
  groupId?: string;
  groupName?: string;
  courseId?: string;
  courseName?: string;
  trainerName?: string;
  branchId?: string;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onAwardPointsToStudent?: (student: any, points: number, reason: string) => void;
  onRevisionPlanChange?: (plan: CustomRevisionPlanOverride | null) => void;
  onExamBroadcasted?: (examId: string, modelTitle: string) => void;
  onBroadcastStatusChange?: (info: { active: boolean; label: string }) => void;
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
  extraOnlineStudents = [],
  courseGroups = [],
  wheelResetSignal = 0,
  onAddGuestStudent,
  groupId = '',
  groupName = '',
  courseId = '',
  courseName = '',
  trainerName = 'المدرب',
  branchId = 'global',
  onShowToast,
  onAwardPointsToStudent,
  onRevisionPlanChange,
  onExamBroadcasted,
  onBroadcastStatusChange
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
      extraOnlineStudents={extraOnlineStudents}
      courseGroups={courseGroups}
      wheelResetSignal={wheelResetSignal}
      onAddGuestStudent={onAddGuestStudent}
      groupId={groupId}
      groupName={groupName}
      courseId={courseId}
      courseName={courseName}
      trainerName={trainerName}
      branchId={branchId}
      onShowToast={onShowToast}
      onAwardPointsToStudent={onAwardPointsToStudent}
      onRevisionPlanChange={onRevisionPlanChange}
      onExamBroadcasted={onExamBroadcasted}
      onBroadcastStatusChange={onBroadcastStatusChange}
    />
  );
};

interface ActiveFinalRevisionStudioProps extends Omit<FinalRevisionStudioProps, 'pack'> {
  pack: RevisionPack;
}

const ActiveFinalRevisionStudio: React.FC<ActiveFinalRevisionStudioProps> = ({
  pack,
  students,
  extraOnlineStudents = [],
  courseGroups = [],
  wheelResetSignal = 0,
  onAddGuestStudent,
  groupId = '',
  groupName = '',
  courseId = '',
  courseName = '',
  trainerName = 'المدرب',
  branchId = 'global',
  onShowToast,
  onAwardPointsToStudent,
  onRevisionPlanChange,
  onExamBroadcasted,
  onBroadcastStatusChange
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
  const [packActivationsMap, setPackActivationsMap] = useState<Record<string, any>>({});
  const [activationScope, setActivationScope] = useState<'all' | 'group' | 'student'>('group');
  const [activationModeChoice, setActivationModeChoice] = useState<'exam' | 'study'>('exam');
  const [activationStudentCode, setActivationStudentCode] = useState<string>('');
  const [togglingActivationId, setTogglingActivationId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/lab/books/activations')
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res?.success && res.activations) {
          setPackActivationsMap(res.activations);
        }
      })
      .catch(() => {});
  }, [pack.gradeKey]);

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
  const [isWheelPresentationOpen, setIsWheelPresentationOpen] = useState<boolean>(false);
  const [autoReadMode, setAutoReadMode] = useState<boolean>(false);
  const [autoFlowMode, setAutoFlowMode] = useState<boolean>(false);
  const [todayPointsByCode, setTodayPointsByCode] = useState<Record<string, number>>({});
  const [audienceFilter, setAudienceFilter] = useState<RevisionAudienceMode>('lab_online_only');
  const [selectedFilterGroupId, setSelectedFilterGroupId] = useState<string>(() => groupId || '');
  const autoCreditedKeysRef = useRef<Set<string>>(new Set());

  const activeStage = stages[stageIndex] || stages[0];

  // Reset stage clock cleanly whenever unit or pack changes
  useEffect(() => {
    const fresh = buildLecturePlan(planDuration, activeUnit.lessons);
    setStageIndex(0);
    setStageRemainingSec(fresh[0].durationSec);
    setTimerRunning(false);
  }, [pack.id, activeUnit.id, planDuration, activeUnit.lessons]);

  const flatLessons = useMemo(() => {
    const items: Array<{
      id: string;
      unitIdx: number;
      lessonIdx: number;
      unitNumber: number;
      lessonNumber: number;
      slidesCount: number;
      label: string;
    }> = [];
    pack.units.forEach((u, uIdx) => {
      u.lessons.forEach((l, lIdx) => {
        items.push({
          id: `${u.id}__${l.id}`,
          unitIdx: uIdx,
          lessonIdx: lIdx,
          unitNumber: u.unitNumber,
          lessonNumber: l.lessonNumber,
          slidesCount: l.slides.length,
          label: `ج${u.unitNumber} · د${l.lessonNumber}: ${l.titleAr}`
        });
      });
    });
    return items;
  }, [pack.units]);

  const activeFlatLessonIndex = useMemo(() => {
    const found = flatLessons.findIndex((item) => item.unitIdx === unitIdx && item.lessonIdx === lessonIdx);
    return found >= 0 ? found : 0;
  }, [flatLessons, unitIdx, lessonIdx]);

  const handleSelectFlatLessonIndex = useCallback(
    (nextFlatIdx: number, targetSlide: 'first' | 'last' = 'first') => {
      const target = flatLessons[nextFlatIdx];
      if (!target) return;
      setUnitIdx(target.unitIdx);
      setLessonIdx(target.lessonIdx);
      setSlideIdx(targetSlide === 'last' ? Math.max(0, target.slidesCount - 1) : 0);
      setSelectedQuestionIdx(0);
    },
    [flatLessons]
  );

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
        } else if (event === 'revision:tick') {
          setLiveArena((prev: any) => ({
            ...prev,
            ...(typeof data?.rescueCountdownSec === 'number' ? { rescueCountdownSec: data.rescueCountdownSec } : {}),
            ...(typeof data?.questionCountdownSec === 'number' ? { questionCountdownSec: data.questionCountdownSec } : {}),
            ...(typeof data?.rescueAnswerCountdownSec === 'number' ? { rescueAnswerCountdownSec: data.rescueAnswerCountdownSec } : {})
          }));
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

  const [localGuests, setLocalGuests] = useState<RevisionStudentItem[]>([]);

  useEffect(() => {
    setLocalGuests([]);
  }, [groupId]);

  // Dual-channel (WS + HTTP/Cloud fallback) host action dispatcher so Wheel & Q&A work on both LAN and Cloud!
  const sendRevisionHostAction = useCallback((event: string, data: Record<string, any> = {}) => {
    try {
      wsRef.current?.send(event, data);
    } catch {}
    fetch('/api/lab/revision/host', {
      method: 'POST',
      headers: getStaffAuthHeaders(true),
      body: JSON.stringify({ event, data })
    })
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && json.state) {
          setLiveArena(json.state);
        }
      })
      .catch(() => {});
  }, []);

  // Poll live arena state via HTTP every 1.5s while active (so student answers/rescues arrive live on Cloud too!)
  useEffect(() => {
    const phase = liveArena?.phase || liveArena?.stage || 'idle';
    if (phase === 'idle') return;
    const t = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetch('/api/lab/revision/state?role=trainer', { headers: getStaffAuthHeaders(false) })
        .then((r) => r.json())
        .then((json) => {
          if (json?.success && json.state) {
            setLiveArena(json.state);
          }
        })
        .catch(() => {});
    }, 1500);
    return () => window.clearInterval(t);
  }, [liveArena?.phase, liveArena?.stage]);

  // Helper: Resolve Trainee object for point crediting
  const creditStudentOnce = useCallback(
    (dedupeKey: string, studentCode: string, studentName: string, points: number, reason: string) => {
      if (!onAwardPointsToStudent || !dedupeKey || points <= 0) return;
      if (autoCreditedKeysRef.current.has(dedupeKey)) return;
      autoCreditedKeysRef.current.add(dedupeKey);
      const upper = String(studentCode || '').trim().toUpperCase();
      if (upper && points > 0) {
        setTodayPointsByCode((prev) => ({
          ...prev,
          [upper]: (prev[upper] || 0) + points
        }));
      }
      const match = [...students, ...localGuests].find(
        (s) => String(s.code || s.id).trim().toUpperCase() === upper
      );
      onAwardPointsToStudent(
        match?.raw || { id: match?.id || upper, code: upper, fullName: studentName || upper },
        points,
        reason
      );
    },
    [onAwardPointsToStudent, students, localGuests]
  );

  // Automatic, idempotent point crediting:
  // - Spotlight correct -> full points (+10) + peer likes (+1) & hearts (+2)
  // - Spotlight wrong / timeout -> ZERO points for spotlight student; classmates who answer right earn exact HALF points (+5)
  useEffect(() => {
    const phase = String(liveArena?.phase || liveArena?.stage || 'idle');
    const qId = String(liveArena?.question?.id || liveArena?.question?.questionId || '').trim();
    const sp = liveArena?.spotlightStudent;
    const spCode = String(sp?.studentCode || sp?.code || '').trim().toUpperCase();
    const spName = String(sp?.studentName || sp?.name || spCode || 'البطل');
    const spNameLower = spName.trim().toLowerCase();
    if (!qId) return;

    const spotlightPts = Math.max(2, Number(liveArena?.spotlightPoints || 10));
    const halfRescuePts = Math.max(1, Number(liveArena?.rescuePoints || Math.round(spotlightPts / 2)));

    if (phase === 'spotlight_correct' && spCode) {
      creditStudentOnce(
        `sp_win:${qId}:${spCode}`,
        spCode,
        spName,
        spotlightPts,
        `إجابة صحيحة في عجلة المراجعة النهائية (+${spotlightPts})`
      );
    }

    // Only credit peer gift points when the spotlight student actually answered correctly
    if (phase === 'spotlight_correct' && spCode && Array.isArray(liveArena?.cheers)) {
      liveArena.cheers.forEach((c: any) => {
        const gift = Number(c?.giftPoints || 0);
        const fromCode = String(c?.fromCode || '').trim().toUpperCase();
        if ((gift === 1 || gift === 2 || gift === 3) && fromCode && fromCode !== spCode) {
          creditStudentOnce(
            `sp_gift:${qId}:${spCode}:${fromCode}`,
            spCode,
            spName,
            gift,
            gift === 3
              ? `مكافأة نجمة من زميلك ${c.fromName || fromCode} (+3)`
              : gift === 2
              ? `مكافأة وردة من زميلك ${c.fromName || fromCode} (+2)`
              : `مكافأة لايك من زميلك ${c.fromName || fromCode} (+1)`
          );
        }
      });
    }

    // Strictly credit ONLY classmates (NEVER the spotlight student who missed the question!) with exact half points
    const rescueMap = (liveArena?.peerRescueAnswers || liveArena?.rescueAnswers || {}) as Record<string, any>;
    Object.values(rescueMap).forEach((ans: any) => {
      if (ans?.isCorrect && ans?.studentCode) {
        const rCode = String(ans.studentCode).trim().toUpperCase();
        const rName = String(ans.studentName || rCode).trim();
        if ((spCode && rCode === spCode) || (spNameLower && rName.toLowerCase() === spNameLower)) {
          return;
        }
        creditStudentOnce(
          `rescue_win:${qId}:${rCode}`,
          rCode,
          rName,
          halfRescuePts,
          `إجابة صحيحة في إنقاذ الزملاء بنصف الدرجة (+${halfRescuePts})`
        );
      }
    });
  }, [liveArena, creditStudentOnce]);

  useEffect(() => {
    return () => {
      stopRevisionSpeech();
    };
  }, []);

  const onlineLabCodesSet = useMemo(() => {
    const s = new Set<string>();
    students.forEach((st) => {
      if (st.isOnlineInLab) {
        const c = String(st.code || st.id).trim().toUpperCase();
        if (c) s.add(c);
      }
    });
    (extraOnlineStudents || []).forEach((st) => {
      if (st.isOnlineInLab !== false) {
        const c = String(st.code || st.id).trim().toUpperCase();
        if (c) s.add(c);
      }
    });
    (courseGroups || []).forEach((g) => {
      (g.students || []).forEach((st) => {
        if (st.isOnlineInLab) {
          const c = String(st.code || st.id).trim().toUpperCase();
          if (c) s.add(c);
        }
      });
    });
    return s;
  }, [students, extraOnlineStudents, courseGroups]);

  // Keep selectedFilterGroupId valid when group/course changes
  useEffect(() => {
    if (groupId && (!selectedFilterGroupId || !courseGroups.some((g) => g.id === selectedFilterGroupId))) {
      setSelectedFilterGroupId(groupId);
    } else if (!selectedFilterGroupId && courseGroups.length > 0) {
      setSelectedFilterGroupId(courseGroups[0].id);
    }
  }, [groupId, courseGroups, selectedFilterGroupId]);

  // Auto-prune guests who disconnected / logged out from lab devices
  useEffect(() => {
    setLocalGuests((prev) => {
      if (prev.length === 0) return prev;
      const baseCodes = new Set(students.map((s) => String(s.code || s.id).trim().toUpperCase()));
      const filtered = prev.filter((g) => {
        const c = String(g.code || g.id).trim().toUpperCase();
        return c && !baseCodes.has(c) && onlineLabCodesSet.has(c);
      });
      return filtered.length === prev.length ? prev : filtered;
    });
  }, [onlineLabCodesSet, students]);

  // Auto-empty wheel, reset history & close live wheel when lab resets or group/course changes
  useEffect(() => {
    setLocalGuests([]);
    setPickedCodesHistory([]);
    setIsWheelPresentationOpen(false);
    setLiveArena((prev: any) => (prev?.phase && prev.phase !== 'idle' ? { phase: 'idle' } : prev));
    if (wheelResetSignal > 0) {
      sendRevisionHostAction('revision:close', {});
    }
  }, [wheelResetSignal, groupId, courseId, sendRevisionHostAction]);

  const allMergedStudents = useMemo(() => {
    const byCode = new Map<string, RevisionStudentItem>();
    [...students, ...localGuests].forEach((s) => {
      const k = String(s.code || s.id || s.fullName).trim().toUpperCase();
      if (!k) return;
      if (!byCode.has(k)) byCode.set(k, s);
    });
    return Array.from(byCode.values());
  }, [students, localGuests]);

  const availableGuestOnlineStudents = useMemo(() => {
    const existingCodes = new Set(
      allMergedStudents.map((s) => String(s.code || s.id).trim().toUpperCase())
    );
    return (extraOnlineStudents || []).filter((g) => {
      const c = String(g.code || g.id).trim().toUpperCase();
      return c && !existingCodes.has(c);
    });
  }, [extraOnlineStudents, allMergedStudents]);

  const filteredAudiencePool = useMemo(() => {
    const dedupeByCode = (list: RevisionStudentItem[]) => {
      const map = new Map<string, RevisionStudentItem>();
      list.forEach((s) => {
        const k = String(s.code || s.id || s.fullName).trim().toUpperCase();
        if (k && !map.has(k)) map.set(k, s);
      });
      return Array.from(map.values());
    };

    if (audienceFilter === 'lab_online_only') {
      // Strictly live connected lab devices in current group + same-course online guests (ZERO offline fallback!)
      const liveFromGroup = allMergedStudents.filter((s) => {
        const c = String(s.code || s.id).trim().toUpperCase();
        return Boolean(s.isOnlineInLab || (c && onlineLabCodesSet.has(c)));
      });
      return dedupeByCode([...liveFromGroup, ...(extraOnlineStudents || [])]);
    }

    if (audienceFilter === 'course_all') {
      const mergedCourseStudents: RevisionStudentItem[] = [];
      (courseGroups || []).forEach((g) => {
        (g.students || []).forEach((st) => mergedCourseStudents.push(st));
      });
      allMergedStudents.forEach((st) => mergedCourseStudents.push(st));
      return dedupeByCode(mergedCourseStudents);
    }

    if (audienceFilter === 'course_group') {
      const targetGroup = (courseGroups || []).find((g) => g.id === selectedFilterGroupId);
      if (targetGroup) return dedupeByCode(targetGroup.students || []);
      return dedupeByCode(allMergedStudents);
    }

    // 'current_group'
    return dedupeByCode(allMergedStudents);
  }, [audienceFilter, allMergedStudents, extraOnlineStudents, onlineLabCodesSet, courseGroups, selectedFilterGroupId]);

  const wheelStudents = useMemo(() => {
    const base = filteredAudiencePool.filter((s) => s.code || s.fullName);
    if (base.length === 0) return [];
    if (!excludePicked) return base;
    const unpicked = base.filter((s) => !pickedCodesHistory.includes(String(s.code || s.id).toUpperCase()));
    return unpicked.length > 0 ? unpicked : base;
  }, [filteredAudiencePool, excludePicked, pickedCodesHistory]);

  // If live lab empties completely while wheel overlay is active on student screens, close & clear automatically
  useEffect(() => {
    const activePhase = String(liveArena?.phase || liveArena?.stage || 'idle');
    if (
      audienceFilter === 'lab_online_only' &&
      filteredAudiencePool.length === 0 &&
      ['wheel_ready', 'spinning', 'picked'].includes(activePhase)
    ) {
      setIsWheelPresentationOpen(false);
      sendRevisionHostAction('revision:close', {});
    }
  }, [audienceFilter, filteredAudiencePool.length, liveArena?.phase, liveArena?.stage, sendRevisionHostAction]);

  const inFlightSlideHttpRef = useRef<AbortController | null>(null);
  const lastSlideHttpAtRef = useRef<number>(0);
  const lastBroadcastSlideKeyRef = useRef<string>('');
  const isBroadcastingSlideRef = useRef<boolean>(false);

  const handleStopSlideBroadcast = useCallback(() => {
    try {
      inFlightSlideHttpRef.current?.abort();
    } catch {}
    inFlightSlideHttpRef.current = null;
    lastBroadcastSlideKeyRef.current = '';
    isBroadcastingSlideRef.current = false;
    setIsBroadcastingSlide(false);
    wsRef.current?.send('trainer:screen_laser', { pos: null });
    wsRef.current?.send('trainer:screen_stop', {});
    fetch('/api/agent/trainer-screen-frame', {
      method: 'POST',
      headers: getStaffAuthHeaders(true),
      body: JSON.stringify({ action: 'stop' }),
      keepalive: true
    }).catch(() => {});
  }, []);

  const handleCloseWheelArena = useCallback(
    (alsoStopSlide = true) => {
      stopRevisionSpeech();
      setIsWheelPresentationOpen(false);
      sendRevisionHostAction('revision:close', { stopScreen: Boolean(alsoStopSlide) });
      if (alsoStopSlide) {
        handleStopSlideBroadcast();
        return;
      }
      if (isBroadcastingSlideRef.current && subView === 'wheel') {
        setSubView('split');
      }
      if (isBroadcastingSlideRef.current && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('nagah:restore_presentation_after_wheel'));
      }
    },
    [sendRevisionHostAction, handleStopSlideBroadcast, subView]
  );

  // Guarantee active slide/wheel broadcast stops cleanly if trainer switches away from Final Revision Studio
  useEffect(() => {
    return () => {
      if (isBroadcastingSlideRef.current) {
        isBroadcastingSlideRef.current = false;
        wsRef.current?.send('trainer:screen_laser', { pos: null });
        wsRef.current?.send('trainer:screen_stop', {});
        fetch('/api/agent/trainer-screen-frame', {
          method: 'POST',
          headers: getStaffAuthHeaders(true),
          body: JSON.stringify({ action: 'stop' }),
          keepalive: true
        }).catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (!wheelResetSignal) return;
    setIsWheelPresentationOpen(false);
    handleCloseWheelArena(true);
  }, [wheelResetSignal]);

  useEffect(() => {
    const phase = String(liveArena?.phase || liveArena?.stage || 'idle');
    const wheelActive = phase !== 'idle';
    const active = Boolean(isBroadcastingSlide || wheelActive);
    const label = wheelActive
      ? `المراجعة النهائية: عجلة الأبطال (د${activeLesson?.lessonNumber || 1})`
      : isBroadcastingSlide
      ? `المراجعة النهائية: بث الشرائح (د${activeLesson?.lessonNumber || 1})`
      : '';
    onBroadcastStatusChange?.({ active, label });
  }, [isBroadcastingSlide, liveArena?.phase, liveArena?.stage, activeLesson?.lessonNumber, onBroadcastStatusChange]);

  useEffect(() => {
    if (!isWheelPresentationOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsWheelPresentationOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isWheelPresentationOpen]);

  const handleAddOnlineGuestToWheel = (guest: RevisionStudentItem) => {
    setLocalGuests((prev) => {
      const exists = prev.some((x) => String(x.code || x.id).toUpperCase() === String(guest.code || guest.id).toUpperCase());
      return exists ? prev : [...prev, { ...guest, isPresent: true, isOnlineInLab: true }];
    });
    onAddGuestStudent?.(guest);
    onShowToast(`➕ تمت إضافة ${guest.fullName} إلى عجلة الحظ والمجموعة الآن!`, 'success');
  };

  const activeQuestion: RevisionQuestion | undefined =
    lessonQuestions[selectedQuestionIdx] || lessonQuestions[0];

  const handleBroadcastSlide = (
    dataUrl: string,
    slide: any,
    idx: number,
    total: number,
    opts?: { allowStudentAnnotations?: boolean; isLiveStroke?: boolean; forceStart?: boolean }
  ) => {
    isBroadcastingSlideRef.current = true;
    setIsBroadcastingSlide(true);
    const slideKey = `${slide?.id || idx}:${total}`;
    const isInitialOrSlideChange =
      Boolean(opts?.forceStart) || !lastBroadcastSlideKeyRef.current || lastBroadcastSlideKeyRef.current !== slideKey;
    lastBroadcastSlideKeyRef.current = slideKey;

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
      allowUnassignedLab: true,
      ...(typeof opts?.allowStudentAnnotations === 'boolean'
        ? { allowStudentAnnotations: opts.allowStudentAnnotations }
        : {})
    };
    const wsConnected = Boolean(wsRef.current?.isConnected?.());
    if (isInitialOrSlideChange) {
      wsRef.current?.send('trainer:screen_start', payload);
    }
    wsRef.current?.send('trainer:screen_frame', { frame: dataUrl });

    const now = Date.now();
    const shouldSendHttp =
      isInitialOrSlideChange ||
      (!opts?.isLiveStroke && (!wsConnected || now - lastSlideHttpAtRef.current >= 450)) ||
      (!wsConnected && now - lastSlideHttpAtRef.current >= 600);

    if (shouldSendHttp) {
      lastSlideHttpAtRef.current = now;
      try {
        inFlightSlideHttpRef.current?.abort();
      } catch {}
      const ctrl = new AbortController();
      inFlightSlideHttpRef.current = ctrl;
      fetch('/api/agent/trainer-screen-frame', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        signal: ctrl.signal,
        body: JSON.stringify({
          action: isInitialOrSlideChange ? 'start' : 'frame',
          frame: dataUrl,
          ...payload
        })
      }).catch(() => {});
    }
  };

  const handleReadAloudQuestion = useCallback(
    async (text: string, lang: 'en' | 'ar', broadcastToStudents = false) => {
      const targetText = String(text || '').trim();
      if (!targetText) {
        onShowToast('لا يوجد نص سؤال للقراءة حالياً', 'warning');
        return;
      }
      if (broadcastToStudents) {
        sendRevisionHostAction('revision:read_question', {
          text: targetText,
          displayLang: lang
        });
      }
      await speakRevisionQuestion(targetText, lang, {
        onError: (reason) => {
          onShowToast(`تعذر القراءة الصوتية على هذا الجهاز (${reason})`, 'warning');
        }
      });
    },
    [onShowToast, sendRevisionHostAction]
  );

  const handleToggleQuestionLang = useCallback(
    (nextLang: 'en' | 'ar') => {
      setQuestionLang(nextLang);
      if (liveArena?.phase && liveArena.phase !== 'idle') {
        sendRevisionHostAction('revision:set_options', { displayLang: nextLang });
      }
    },
    [liveArena?.phase, sendRevisionHostAction]
  );

  const handleToggleAutoRead = useCallback(
    (nextVal?: boolean) => {
      const val = typeof nextVal === 'boolean' ? nextVal : !autoReadMode;
      setAutoReadMode(val);
      if (liveArena?.phase && liveArena.phase !== 'idle') {
        sendRevisionHostAction('revision:set_options', { autoRead: val, displayLang: questionLang });
      }
      onShowToast(
        val ? '🔊 تم تفعيل وضع القراءة التلقائية عند بث كل سؤال' : 'تم إيقاف القراءة التلقائية',
        'info'
      );
    },
    [autoReadMode, liveArena?.phase, questionLang, sendRevisionHostAction, onShowToast]
  );

  const serializeWheelRoster = useCallback(
    () =>
      wheelStudents.map((s) => ({
        code: String(s.code || s.id).toUpperCase(),
        name: s.fullName
      })),
    [wheelStudents]
  );

  const groupProgressSnapshot = useMemo(() => {
    const spCode = String(
      liveArena?.spotlightStudent?.studentCode || liveArena?.spotlightStudent?.code || ''
    )
      .trim()
      .toUpperCase();
    return buildGroupProgressSnapshot({
      students: allMergedStudents.map((s) => ({
        code: String(s.code || s.id || '').trim().toUpperCase(),
        id: s.id,
        name: s.fullName,
        points: Number(s.raw?.totalPoints ?? s.raw?.points ?? 0) + (todayPointsByCode[String(s.code || s.id || '').trim().toUpperCase()] || 0)
      })),
      todayPointsByCode,
      spotlightCode: spCode
    });
  }, [allMergedStudents, todayPointsByCode, liveArena?.spotlightStudent]);

  const rankedLeaderboard = useMemo(() => {
    return [...allMergedStudents]
      .map((s) => {
        const code = String(s.code || s.id || '').trim().toUpperCase();
        const todayPts = todayPointsByCode[code] || 0;
        const cumulative = Number(s.raw?.totalPoints ?? s.raw?.points ?? 0) + todayPts;
        return { code, name: s.fullName, cumulative, todayPts };
      })
      .sort((a, b) => b.cumulative - a.cumulative || a.name.localeCompare(b.name, 'ar'));
  }, [allMergedStudents, todayPointsByCode]);

  const handleBroadcastOpenWheel = useCallback((openPresentation = true) => {
    if (wheelStudents.length === 0) {
      onShowToast('لا يوجد طلاب في المجموعة الحالية لبث العجلة', 'warning');
      return;
    }
    if (openPresentation) {
      setIsWheelPresentationOpen(true);
    }
    sendRevisionHostAction('revision:open_wheel', {
      wheelStudents: serializeWheelRoster(),
      wheelRotation,
      displayLang: questionLang,
      autoRead: autoReadMode,
      autoFlow: autoFlowMode,
      groupProgress: groupProgressSnapshot,
      unitNumber: activeUnit.unitNumber,
      lessonNumber: activeLesson.lessonNumber,
      lessonTitleAr: activeLesson.titleAr,
      groupId: groupId || undefined,
      groupName: groupName || undefined,
      gradeKey: pack.gradeKey,
      allowUnassignedLab: true
    });
    onShowToast('🎡 تم بث عجلة الحظ بوضع العرض التقديمي على شاشات جميع الطلاب!', 'success');
  }, [
    wheelStudents.length,
    sendRevisionHostAction,
    serializeWheelRoster,
    wheelRotation,
    questionLang,
    autoReadMode,
    autoFlowMode,
    groupProgressSnapshot,
    activeUnit.unitNumber,
    activeLesson.lessonNumber,
    activeLesson.titleAr,
    groupId,
    groupName,
    pack.gradeKey,
    onShowToast
  ]);

  const handleSpinWheel = useCallback(() => {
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

    const roster = serializeWheelRoster();
    // Broadcast live spinning wheel to ALL student monitors immediately!
    sendRevisionHostAction('revision:spin_start', {
      wheelStudents: roster,
      wheelRotation: nextRot,
      spinDurationMs: 3200,
      autoFlow: autoFlowMode,
      groupProgress: groupProgressSnapshot,
      unitNumber: activeUnit.unitNumber,
      lessonNumber: activeLesson.lessonNumber,
      lessonTitleAr: activeLesson.titleAr,
      groupId: groupId || undefined,
      groupName: groupName || undefined,
      gradeKey: pack.gradeKey,
      allowUnassignedLab: true
    });

    try {
      audioService.playWheelTick?.();
    } catch {}

    window.setTimeout(() => {
      setIsSpinning(false);
      const code = String(winner.code || winner.id).toUpperCase();
      setPickedCodesHistory((prev) => (prev.includes(code) ? prev : [...prev, code]));
      sendRevisionHostAction('revision:spin_pick', {
        studentCode: code,
        studentName: winner.fullName,
        wheelStudents: roster,
        wheelRotation: nextRot,
        autoFlow: autoFlowMode,
        spotlightPoints: 10,
        rescuePoints: 5,
        groupProgress: groupProgressSnapshot,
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
      if (!autoFlowMode) {
        onShowToast(`تم اختيار البطل: ${winner.fullName}! اضغط «بدء السؤال» لإرساله للشاشات`, 'success');
      }
    }, 3200);
  }, [
    isSpinning,
    wheelStudents,
    wheelRotation,
    serializeWheelRoster,
    sendRevisionHostAction,
    autoFlowMode,
    groupProgressSnapshot,
    activeUnit.unitNumber,
    activeLesson.lessonNumber,
    activeLesson.titleAr,
    groupId,
    groupName,
    pack.gradeKey,
    onShowToast
  ]);

  const handleBroadcastQuestionToSpotlight = useCallback((q: RevisionQuestion) => {
    if (!liveArena?.spotlightStudent?.studentCode) {
      onShowToast('قم بتدوير العجلة لاختيار الطالب البطل أولاً', 'warning');
      return;
    }
    setUsedQuestionIds((prev) => (prev.includes(q.id) ? prev : [...prev, q.id]));
    setAwardedRoundKey('');
    const promptForTimer = questionLang === 'ar' && q.textAr ? q.textAr : q.text;
    const optsForTimer = questionLang === 'ar' && q.optionsAr?.length ? q.optionsAr : q.options;
    const smartDurationSec = computeSmartQuestionSeconds({
      prompt: promptForTimer,
      options: optsForTimer,
      type: q.type
    });
    sendRevisionHostAction('revision:show_question', {
      questionId: q.id,
      type: q.type,
      text: q.text,
      textAr: q.textAr,
      options: q.options,
      optionsAr: q.optionsAr,
      correctAnswer: q.correctAnswer,
      explanationAr: q.explanationAr,
      thinkingSeconds: q.thinkingSeconds,
      spotlightPoints: 10,
      rescuePoints: 5,
      smartDurationSec,
      autoFlow: autoFlowMode,
      groupProgress: groupProgressSnapshot,
      displayLang: questionLang,
      autoRead: autoReadMode,
      unitNumber: q.unit,
      lessonNumber: q.lesson,
      lessonTitleAr: activeLesson.titleAr,
      groupId: groupId || undefined,
      groupName: groupName || undefined,
      gradeKey: pack.gradeKey,
      allowUnassignedLab: true
    });
    if (autoReadMode) {
      const txt = questionLang === 'ar' && q.textAr ? q.textAr : q.text;
      speakRevisionQuestion(txt, questionLang).catch(() => {});
    }
    onShowToast(`تم بث السؤال بوقت ذكي (${smartDurationSec} ث) للبطل ${liveArena.spotlightStudent.studentName}`, 'success');
  }, [
    liveArena?.spotlightStudent,
    onShowToast,
    questionLang,
    sendRevisionHostAction,
    autoFlowMode,
    groupProgressSnapshot,
    autoReadMode,
    activeLesson.titleAr,
    groupId,
    groupName,
    pack.gradeKey
  ]);

  const handleAwardSpotlightWin = () => {
    const sp = liveArena?.spotlightStudent;
    if (!sp || !onAwardPointsToStudent) return;
    const qId = String(liveArena?.question?.id || liveArena?.question?.questionId || '');
    const spCode = String(sp.studentCode || sp.code || '').toUpperCase();
    const spotlightPts = Math.max(2, Number(liveArena?.spotlightPoints || 10));
    const roundKey = `sp_win:${qId}:${spCode}`;
    if (autoCreditedKeysRef.current.has(roundKey) || awardedRoundKey === roundKey) {
      onShowToast(`تم اعتماد +${spotlightPts} نقاط تلقائياً بالفعل للبطل ${sp.studentName}`, 'info');
      return;
    }
    creditStudentOnce(roundKey, spCode, sp.studentName, spotlightPts, `إجابة صحيحة في عجلة المراجعة النهائية (+${spotlightPts})`);
    setAwardedRoundKey(roundKey);
    onShowToast(`تم اعتماد +${spotlightPts} نقاط للبطل ${sp.studentName}!`, 'success');
  };

  const handleAwardAllRescuers = () => {
    if (!onAwardPointsToStudent) return;
    const qId = String(liveArena?.question?.id || liveArena?.question?.questionId || '');
    const spCode = String(liveArena?.spotlightStudent?.studentCode || liveArena?.spotlightStudent?.code || '').trim().toUpperCase();
    const spotlightPts = Math.max(2, Number(liveArena?.spotlightPoints || 10));
    const halfRescuePts = Math.max(1, Number(liveArena?.rescuePoints || Math.round(spotlightPts / 2)));
    const answers = Object.values((liveArena?.peerRescueAnswers || {}) as Record<string, any>).filter(
      (a) => a?.isCorrect && String(a.studentCode || '').trim().toUpperCase() !== spCode
    );
    if (answers.length === 0) {
      onShowToast('لا توجد إجابات إنقاذ صحيحة بعد', 'info');
      return;
    }
    let newlyCredited = 0;
    answers.forEach((a) => {
      const rCode = String(a.studentCode || '').trim().toUpperCase();
      const key = `rescue_win:${qId}:${rCode}`;
      if (!autoCreditedKeysRef.current.has(key)) {
        creditStudentOnce(key, rCode, a.studentName, halfRescuePts, `إجابة صحيحة في إنقاذ الزملاء بنصف الدرجة (+${halfRescuePts})`);
        newlyCredited++;
      }
    });
    onShowToast(
      newlyCredited > 0
        ? `تم منح نصف الدرجة (+${halfRescuePts} نقاط) لـ ${newlyCredited} من الزملاء!`
        : `تم احتساب نصف الدرجة (+${halfRescuePts}) تلقائياً لجميع الزملاء (${answers.length}) بالفعل ✓`,
      'success'
    );
  };

  const handleFinishRoundAndNext = useCallback(() => {
    stopRevisionSpeech();
    const currentQId = String(liveArena?.question?.id || liveArena?.question?.questionId || activeQuestion?.id || '');
    const usedSet = new Set(usedQuestionIds);
    if (currentQId) usedSet.add(currentQId);

    // Find next unused question in this lesson
    let nextIdx = -1;
    for (let i = selectedQuestionIdx + 1; i < lessonQuestions.length; i++) {
      if (!usedSet.has(lessonQuestions[i].id)) {
        nextIdx = i;
        break;
      }
    }
    if (nextIdx === -1) {
      nextIdx = lessonQuestions.findIndex((q) => !usedSet.has(q.id));
    }

    sendRevisionHostAction('revision:finish_round', {
      wheelStudents: serializeWheelRoster(),
      wheelRotation,
      groupProgress: groupProgressSnapshot
    });

    if (nextIdx >= 0) {
      setSelectedQuestionIdx(nextIdx);
    } else if (autoFlowMode) {
      setAutoFlowMode(false);
      sendRevisionHostAction('revision:set_options', { autoFlow: false });
      onShowToast('🏆 اكتملت جميع أسئلة الدرس بنجاح في الوضع التلقائي! يمكنك اختيار درس آخر أو إعادة التعيين.', 'success');
    } else if (selectedQuestionIdx + 1 < lessonQuestions.length) {
      setSelectedQuestionIdx(selectedQuestionIdx + 1);
    }
  }, [
    liveArena?.question?.id,
    liveArena?.question?.questionId,
    activeQuestion?.id,
    usedQuestionIds,
    selectedQuestionIdx,
    lessonQuestions,
    sendRevisionHostAction,
    serializeWheelRoster,
    wheelRotation,
    groupProgressSnapshot,
    autoFlowMode,
    onShowToast
  ]);

  // FULL End-to-End Auto-Flow Competition Engine:
  // idle -> open_wheel -> wheel_ready -> auto-spin -> picked -> broadcast question (smart timer)
  //   -> spotlight_correct -> celebrate (4s) -> next round & auto-spin
  //   -> wrong / timeout -> immediate rescue_open (smart timer for classmates at half points) -> round_summary (3.8s) -> next round & auto-spin
  useEffect(() => {
    if (!autoFlowMode) return;
    const activePhase = String(liveArena?.phase || liveArena?.stage || 'idle');
    const hasRemainingQuestions = lessonQuestions.some((q) => !usedQuestionIds.includes(q.id));

    if (activePhase === 'idle') {
      if (wheelStudents.length === 0 || !hasRemainingQuestions) {
        setAutoFlowMode(false);
        return;
      }
      const t = window.setTimeout(() => {
        handleBroadcastOpenWheel(true);
      }, 450);
      return () => window.clearTimeout(t);
    }

    if (activePhase === 'wheel_ready' && !isSpinning) {
      if (wheelStudents.length === 0 || !hasRemainingQuestions) {
        setAutoFlowMode(false);
        if (!hasRemainingQuestions) {
          onShowToast('🏆 اكتملت جميع أسئلة الدرس بنجاح في الوضع التلقائي!', 'success');
        }
        return;
      }
      const t = window.setTimeout(() => {
        handleSpinWheel();
      }, 1500);
      return () => window.clearTimeout(t);
    }

    if (activePhase === 'picked' && liveArena?.spotlightStudent?.studentCode) {
      const nextQ =
        (activeQuestion && !usedQuestionIds.includes(activeQuestion.id) ? activeQuestion : null) ||
        lessonQuestions.find((q) => !usedQuestionIds.includes(q.id)) ||
        activeQuestion;
      if (nextQ) {
        const t = window.setTimeout(() => {
          handleBroadcastQuestionToSpotlight(nextQ);
        }, 1800);
        return () => window.clearTimeout(t);
      }
    }

    if (activePhase === 'spotlight_correct') {
      const t = window.setTimeout(() => {
        handleFinishRoundAndNext();
      }, 4000);
      return () => window.clearTimeout(t);
    }

    if (activePhase === 'round_summary') {
      const t = window.setTimeout(() => {
        handleFinishRoundAndNext();
      }, 3800);
      return () => window.clearTimeout(t);
    }
  }, [
    autoFlowMode,
    liveArena?.phase,
    liveArena?.stage,
    liveArena?.spotlightStudent?.studentCode,
    isSpinning,
    wheelStudents.length,
    lessonQuestions,
    usedQuestionIds,
    activeQuestion,
    handleBroadcastOpenWheel,
    handleSpinWheel,
    handleBroadcastQuestionToSpotlight,
    handleFinishRoundAndNext,
    onShowToast
  ]);

  const activeSpotlightPts = Math.max(2, Number(liveArena?.spotlightPoints || 10));
  const activeHalfRescuePts = Math.max(1, Number(liveArena?.rescuePoints || Math.round(activeSpotlightPts / 2)));
  const spCodeUpperForList = String(liveArena?.spotlightStudent?.studentCode || liveArena?.spotlightStudent?.code || '').trim().toUpperCase();
  const peerRescueList = Object.values((liveArena?.peerRescueAnswers || {}) as Record<string, any>).filter(
    (a) => String(a?.studentCode || '').trim().toUpperCase() !== spCodeUpperForList
  );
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
                  className={`px-3 py-1 rounded-lg text-xs font-black cursor-pointer transition-colors whitespace-nowrap ${
                    unitIdx === idx
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700'
                  }`}
                >
                  محاضرة {idx + 1} · وحدة {u.unitNumber} · {u.lessons.length} دروس
                </button>
              ))}
            </div>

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

        {/* Compact Responsive Lesson Selector (Zero Horizontal Scroll) */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 dark:border-slate-800 pt-2">
          {activeUnit.lessons.map((l, idx) => (
            <button
              key={l.id}
              type="button"
              onClick={() => {
                setLessonIdx(idx);
                setSlideIdx(0);
                setSelectedQuestionIdx(0);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-black cursor-pointer transition-colors whitespace-nowrap ${
                lessonIdx === idx
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-slate-700'
              }`}
            >
              د{l.lessonNumber}: {l.titleAr.slice(0, 18)}{l.titleAr.length > 18 ? '…' : ''}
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
              lessonItems={flatLessons}
              activeLessonIndex={activeFlatLessonIndex}
              onSelectLessonIndex={handleSelectFlatLessonIndex}
              deckTitle={`${pack.gradeLabel} - Lesson ${activeLesson.lessonNumber}`}
              pptxFileName={`ICT_${pack.gradeKey}_Part${activeUnit.unitNumber}_L${activeLesson.lessonNumber}.pptx`}
              sourcePdfUrl={pack.sourcePdfUrl}
              isBroadcasting={isBroadcastingSlide}
              onBroadcastSlide={handleBroadcastSlide}
              onStopBroadcast={handleStopSlideBroadcast}
              onBroadcastWhiteboardFrame={(dataUrl) => {
                setIsBroadcastingSlide(true);
                const payload = {
                  sourceType: 'whiteboard',
                  title: `السبورة البيضاء — ${activeLesson.titleAr}`,
                  trainerName,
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
              }}
              onOpenWheel={() => {
                handleBroadcastOpenWheel(true);
              }}
              broadcastMeta={{
                groupId: groupId || undefined,
                groupName: groupName || undefined,
                courseId: courseId || undefined,
                courseName: courseName || undefined,
                gradeKey: pack.gradeKey,
                gradeLabel: pack.gradeLabel,
                trainerName,
                branchId
              }}
              compact={subView === 'split'}
            />
          </div>
        )}

        {/* PANEL B: INTERACTIVE FORTUNE WHEEL + LESSON QUESTIONS (10+) + PEER RESCUE */}
        {(subView === 'split' || subView === 'wheel') && (() => {
          const isQuestionStageActive = ['question_spotlight', 'spotlight_correct', 'rescue_countdown', 'rescue_open', 'round_summary'].includes(
            String(liveArena?.phase || liveArena?.stage || 'idle')
          );
          return (
          <div className={`${subView === 'split' ? 'xl:col-span-6' : ''} bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-4`}>
            {/* Top Row: Side-Shrink Wheel + Picked Hero & Live Question Status */}
            <div className={`grid grid-cols-1 ${isQuestionStageActive ? 'lg:grid-cols-12' : 'sm:grid-cols-12'} gap-4 items-center`}>
              <div className={`${isQuestionStageActive ? 'lg:col-span-4' : 'sm:col-span-5'} flex flex-col items-center gap-2.5 transition-all`}>
                <div className={`relative select-none transition-all duration-300 ${isQuestionStageActive ? 'w-32 h-32 sm:w-36 sm:h-36' : 'w-48 h-48 sm:w-52 sm:h-52'}`}>
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[18px] border-t-amber-500 drop-shadow" />
                  <svg
                    viewBox="0 0 220 220"
                    className="w-full h-full drop-shadow-[0_12px_22px_rgba(15,23,42,0.35)]"
                    style={{
                      transform: `rotate(${wheelRotation}deg)`,
                      transition: isSpinning ? 'transform 3.2s cubic-bezier(0.16, 0.88, 0.22, 1)' : 'none'
                    }}
                  >
                    <defs>
                      <linearGradient id="revRimGold1" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#fde68a" />
                        <stop offset="45%" stopColor="#f59e0b" />
                        <stop offset="100%" stopColor="#b45309" />
                      </linearGradient>
                      <radialGradient id="revHub3d1" cx="35%" cy="30%" r="70%">
                        <stop offset="0%" stopColor="#ffffff" />
                        <stop offset="70%" stopColor="#e0e7ff" />
                        <stop offset="100%" stopColor="#c7d2fe" />
                      </radialGradient>
                    </defs>
                    <circle cx="110" cy="110" r="108" fill="url(#revRimGold1)" />
                    <circle cx="110" cy="110" r="101" fill="#0f172a" />
                    {wheelStudents.length === 0 ? (
                      <circle cx="110" cy="110" r="99" fill="#e2e8f0" />
                    ) : wheelStudents.length === 1 ? (
                      <>
                        <circle cx="110" cy="110" r="99" fill="#2563eb" />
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
                        const tx = 110 + 61 * Math.cos(rad);
                        const ty = 110 + 61 * Math.sin(rad);
                        const radialAngle = mid > 180 ? mid - 270 : mid - 90;
                        const pegRad = ((start - 90) * Math.PI) / 180;
                        const px = 110 + 104 * Math.cos(pegRad);
                        const py = 110 + 104 * Math.sin(pegRad);
                        return (
                          <g key={st.id || idx}>
                            <path
                              d={describeSlice(110, 110, 99, start, end)}
                              fill={WHEEL_COLORS[idx % WHEEL_COLORS.length]}
                              stroke="rgba(255,255,255,0.85)"
                              strokeWidth="1.5"
                            />
                            <text
                              x={tx}
                              y={ty}
                              fill="#ffffff"
                              fontSize={wheelStudents.length > 12 ? '7.5' : wheelStudents.length > 8 ? '8.8' : '10.2'}
                              fontWeight="900"
                              textAnchor="middle"
                              dominantBaseline="middle"
                              style={{ paintOrder: 'stroke', stroke: 'rgba(15,23,42,0.55)', strokeWidth: '2px' }}
                              transform={`rotate(${radialAngle}, ${tx}, ${ty})`}
                            >
                              {shortFirstName(st.fullName)}
                            </text>
                            <circle cx={px} cy={py} r="2.2" fill="#fef9c3" stroke="#92400e" strokeWidth="0.7" />
                          </g>
                        );
                      })
                    )}
                    <circle cx="110" cy="110" r="99" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2.5" />
                    <circle cx="110" cy="110" r="22" fill="url(#revHub3d1)" stroke="url(#revRimGold1)" strokeWidth="4" />
                    <text x="110" y="114" textAnchor="middle" fill="#312e81" fontSize="10.5" fontWeight="900">
                      GO
                    </text>
                  </svg>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap justify-center">
                  <button
                    type="button"
                    disabled={wheelStudents.length === 0}
                    onClick={() => handleBroadcastOpenWheel(true)}
                    className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
                    title="إظهار عجلة الحظ بوضع العرض التقديمي على شاشتك وشاشات جميع الطلاب"
                  >
                    <Radio className="w-3.5 h-3.5 text-amber-300" />
                    <span>بث العجلة للطلاب</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsWheelPresentationOpen(true)}
                    className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-black flex items-center gap-1 cursor-pointer"
                    title="فتح العجلة في وضع العرض التقديمي ملء الشاشة"
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-indigo-600" />
                    <span>عرض تقديمي</span>
                  </button>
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
                    onClick={() => {
                      const next = !autoFlowMode;
                      setAutoFlowMode(next);
                      sendRevisionHostAction('revision:set_options', { autoFlow: next });
                      onShowToast(next ? '⚡ تم تفعيل التشغيل التلقائي للعجلة (Auto-Flow)' : 'تم إيقاف التشغيل التلقائي للعجلة', 'info');
                    }}
                    className={`px-2.5 py-2 rounded-xl border text-xs font-black flex items-center gap-1 cursor-pointer ${
                      autoFlowMode
                        ? 'bg-emerald-600 border-emerald-500 text-white shadow-xs'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                    title="تلقائي: اختيار الطالب ← عرض السؤال الذكي ← تهنئة ← العجلة"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>{autoFlowMode ? 'الوضع التلقائي: يعمل' : 'الوضع التلقائي'}</span>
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

                {/* Explicit 4-Mode Stage-Isolated Audience Filter */}
                <div className="w-full p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <div className="flex items-center justify-between gap-1.5 text-[10px] font-black text-slate-600 dark:text-slate-300">
                    <span>نطاق طلاب العجلة ({pack.gradeLabel}):</span>
                    <span className="font-mono text-indigo-600 dark:text-indigo-400">
                      {filteredAudiencePool.length} طالب
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        { id: 'lab_online_only', label: 'الحاضرون بالمعمل فقط' },
                        { id: 'current_group', label: 'المجموعة الحالية' },
                        { id: 'course_all', label: 'كل طلاب الدورة فقط' },
                        { id: 'course_group', label: 'مجموعة محددة بالدورة' }
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setAudienceFilter(opt.id);
                          setPickedCodesHistory([]);
                        }}
                        className={`px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer transition-colors ${
                          audienceFilter === opt.id
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {audienceFilter === 'course_group' && (
                    <select
                      value={selectedFilterGroupId}
                      onChange={(e) => {
                        setSelectedFilterGroupId(e.target.value);
                        setPickedCodesHistory([]);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-black text-slate-800 dark:text-slate-100"
                    >
                      {courseGroups.length === 0 ? (
                        <option value={groupId} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                          {groupName || 'المجموعة الحالية'}
                        </option>
                      ) : (
                        courseGroups.map((g) => (
                          <option key={g.id} value={g.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                            {g.name} ({g.students.length} طالب)
                          </option>
                        ))
                      )}
                    </select>
                  )}
                  {audienceFilter === 'lab_online_only' && filteredAudiencePool.length === 0 && (
                    <p className="text-[10px] font-bold text-amber-700 dark:text-amber-300 text-center pt-0.5">
                      العجلة فارغة حالياً — بانتظار دخول طلاب {pack.gradeLabel} إلى المعمل
                    </p>
                  )}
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

                {/* 1-Click Add Online Lab Guest Student from Another Group */}
                {availableGuestOnlineStudents.length > 0 && (
                  <div className="w-full p-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-1.5">
                    <div className="text-[11px] font-black text-emerald-800 dark:text-emerald-200 flex items-center gap-1">
                      <UserPlus className="w-3.5 h-3.5 shrink-0" />
                      <span>طلاب حاضرون بالمعمل من مجموعات أخرى (اضغط للإضافة للعجلة):</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {availableGuestOnlineStudents.map((g) => (
                        <button
                          key={g.code || g.id}
                          type="button"
                          onClick={() => handleAddOnlineGuestToWheel(g)}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 hover:bg-emerald-600 hover:text-white border border-emerald-300 dark:border-emerald-700 text-[11px] font-black text-emerald-800 dark:text-emerald-200 flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <span>+ {g.fullName}</span>
                          <span className="text-[10px] opacity-75 font-mono">({g.code})</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Picked Hero & Live Arena Control Card (Expands when Question is Active) */}
              <div className={`${isQuestionStageActive ? 'lg:col-span-8' : 'sm:col-span-7'} space-y-2.5`}>
                <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
                      <Trophy className="w-3.5 h-3.5 text-amber-500" />
                      {liveArena?.phase === 'wheel_ready'
                        ? 'العجلة مبثوثة على شاشات الجميع الآن'
                        : liveArena?.phase === 'spinning'
                        ? 'العجلة تدور مباشرة على شاشات الجميع...'
                        : 'البطل المختار حالياً'}
                    </span>
                    {liveArena?.phase && liveArena.phase !== 'idle' && (
                      <div className="flex items-center gap-2">
                        {isBroadcastingSlide && (
                          <button
                            type="button"
                            onClick={() => handleCloseWheelArena(false)}
                            className="text-[10px] font-black text-indigo-600 hover:underline cursor-pointer"
                          >
                            عودة للشرائح
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCloseWheelArena(true)}
                          className="px-2 py-0.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black cursor-pointer"
                        >
                          إغلاق وإنهاء البث
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Active Broadcast Question + Options right inside the top panel (Zero-Scroll!) */}
                  {isQuestionStageActive && liveArena?.question?.text && (
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400">
                          السؤال المعروض الآن على شاشات جميع الطلاب:
                        </span>
                        {Number(liveArena?.questionCountdownSec || 0) > 0 && liveArena.phase === 'question_spotlight' && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-black tabular-nums">
                            ⏱️ {liveArena.questionCountdownSec} ث
                          </span>
                        )}
                      </div>
                      <div
                        dir={questionLang === 'ar' && liveArena.question.textAr ? 'rtl' : 'ltr'}
                        className={`text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug ${
                          questionLang === 'ar' && liveArena.question.textAr ? 'text-right' : 'text-left'
                        }`}
                      >
                        {questionLang === 'ar' && liveArena.question.textAr ? liveArena.question.textAr : liveArena.question.text}
                      </div>
                      {Array.isArray(liveArena.question.options) && liveArena.question.options.length > 0 && (
                        <div className="grid grid-cols-2 gap-1.5" dir={questionLang === 'ar' ? 'rtl' : 'ltr'}>
                          {liveArena.question.options.map((opt: string, oi: number) => {
                            const label =
                              questionLang === 'ar'
                                ? liveArena.question.type === 'true_false'
                                  ? /^true$/i.test(opt)
                                    ? 'صح'
                                    : 'خطأ'
                                  : liveArena.question.optionsAr?.[oi] || opt
                                : opt;
                            const isCorrectOpt =
                              String(opt).trim().toLowerCase() ===
                              String(liveArena.question.correctAnswer || '').trim().toLowerCase();
                            const showCorrect =
                              isCorrectOpt &&
                              (showAnswers || liveArena.phase === 'spotlight_correct' || liveArena.phase === 'round_summary');
                            return (
                              <div
                                key={oi}
                                className={`px-2.5 py-1.5 rounded-lg border text-xs font-black truncate ${
                                  showCorrect
                                    ? 'bg-emerald-600 border-emerald-500 text-white'
                                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                                }`}
                              >
                                {liveArena.question.type === 'mcq' ? `${String.fromCharCode(97 + oi)}. ` : ''}
                                {label}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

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
                            بانتظار إجابة البطل (أزرار باقي الطلاب مقفولة للتشجيع)...
                          </span>
                          <button
                            type="button"
                            onClick={() => sendRevisionHostAction('revision:force_rescue', {})}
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

                      {(liveArena.phase === 'rescue_open' || liveArena.phase === 'round_summary') && (
                        <div className="p-2.5 rounded-xl bg-violet-50 dark:bg-violet-950/50 border border-violet-300 dark:border-violet-700 space-y-2">
                          <div className="text-xs font-black text-violet-900 dark:text-violet-200 flex items-center justify-between gap-2">
                            <span>
                              {liveArena.phase === 'round_summary'
                                ? '✅ انتهى وقت الزملاء — عرض النتيجة'
                                : '🎈 السؤال مفتوح للزملاء بنصف الدرجة!'}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {liveArena.phase === 'rescue_open' && Number(liveArena?.rescueAnswerCountdownSec || 0) > 0 && (
                                <span className="px-2 py-0.5 rounded-md bg-violet-600 text-white text-[10px] tabular-nums">
                                  ⏱️ {liveArena.rescueAnswerCountdownSec} ث
                                </span>
                              )}
                              <span>{correctRescuers.length} / {peerRescueList.length}</span>
                            </div>
                          </div>
                          {correctRescuers.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {correctRescuers.map((r: any) => (
                                <span
                                  key={r.studentCode}
                                  className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-black"
                                >
                                  🎈 {r.studentName} (+{activeHalfRescuePts})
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
                              <span>نصف الدرجة +{activeHalfRescuePts} ({correctRescuers.length})</span>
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
                    </div>
                  ) : (
                    <div className="text-xs font-bold text-slate-600 dark:text-slate-400">
                      اضغط «بث العجلة للطلاب» ثم «تدوير العجلة» ليشاهد جميع الطلاب العجلة تدور مباشرة على شاشاتهم!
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
                    onClick={() => handleToggleQuestionLang('en')}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-black cursor-pointer ${
                      questionLang === 'en' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleQuestionLang('ar')}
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
                        onClick={() => handleToggleAutoRead()}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-black flex items-center gap-1 cursor-pointer ${
                          autoReadMode
                            ? 'bg-sky-600 border-sky-600 text-white'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                        title="تفعيل القراءة الصوتية التلقائية عند بث أي سؤال"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>قراءة تلقائية</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReadAloudQuestion(displayedQuestionText || '', questionLang, Boolean(liveArena?.question))}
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
          );
        })()}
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
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <select
                value={activationModeChoice}
                onChange={(e) => setActivationModeChoice(e.target.value as 'exam' | 'study')}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 font-bold"
                title="وضع التفعيل للنماذج"
              >
                <option value="exam">وضع الاختبار</option>
                <option value="study">وضع المذاكرة</option>
              </select>
              <select
                value={activationScope}
                onChange={(e) => setActivationScope(e.target.value as 'all' | 'group' | 'student')}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 font-bold"
                title="نطاق استهداف التفعيل"
              >
                <option value="group">هذه المجموعة فقط</option>
                <option value="all">كل طلاب الصف</option>
                <option value="student">طالب محدد بالكود</option>
              </select>
              {activationScope === 'student' && (
                <input
                  type="text"
                  dir="ltr"
                  placeholder="كود الطالب"
                  value={activationStudentCode}
                  onChange={(e) => setActivationStudentCode(e.target.value)}
                  className="w-24 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 font-mono"
                />
              )}
              {(() => {
                const packBookId = `rev-book-${pack.gradeKey}`;
                const bookAct = packActivationsMap[packBookId];
                const isBookOpen = Boolean(bookAct?.active);
                return (
                  <button
                    type="button"
                    disabled={togglingActivationId === packBookId}
                    onClick={async () => {
                      setTogglingActivationId(packBookId);
                      try {
                        const nextActive = !isBookOpen;
                        const payload = {
                          active: nextActive,
                          mode: 'study' as const,
                          targetScope: activationScope,
                          targetGroupIds: activationScope === 'group' && groupId ? [groupId] : [],
                          targetStudentCodes: activationScope === 'student'
                            ? activationStudentCode.split(/[،,\s]+/).map((s) => s.trim()).filter(Boolean)
                            : []
                        };
                        const r = await api.updateBookActivation(packBookId, payload);
                        if (r?.success) {
                          setPackActivationsMap((prev) => ({ ...prev, [packBookId]: r.activationMeta }));
                          onShowToast(r.message || 'تم تحديث حالة ملخص الصف', 'success');
                        }
                      } catch (err: any) {
                        onShowToast(err?.message || 'تعذر تحديث حالة ملخص الصف', 'error');
                      } finally {
                        setTogglingActivationId(null);
                      }
                    }}
                    className={`px-2.5 py-1 rounded-lg font-black border flex items-center gap-1 cursor-pointer ${
                      isBookOpen
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700'
                        : 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-700'
                    }`}
                    title="ملخص الصف مخزّن ومقفل افتراضياً حتى تقوم بتفعيله"
                  >
                    {isBookOpen ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                    <span>{isBookOpen ? 'الملخص مفعّل' : 'تفعيل ملخص الصف'}</span>
                  </button>
                );
              })()}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {pack.models.map((model) => {
              const mcqCount = model.questions.filter((q) => q.type === 'mcq').length;
              const tfCount = model.questions.filter((q) => q.type === 'true_false').length;
              const isBusy = launchingModelId === model.id;
              const detModelId = getDeterministicRevisionModelId(pack.gradeKey, model.modelNumber);
              const modelAct = packActivationsMap[detModelId];
              const isModelUnlocked = Boolean(modelAct?.active);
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
                          const detId = getDeterministicRevisionModelId(pack.gradeKey, model.modelNumber);
                          const payload = buildInteractiveExamPayloadForModel(model, {
                            courseId: targetCourseId,
                            groupId: groupId || undefined,
                            branchId: branchId && branchId !== 'all' ? branchId : 'branch-1'
                          });
                          const created = await fetch('/api/exams/create-full', {
                            method: 'POST',
                            headers: getStaffAuthHeaders(true),
                            body: JSON.stringify({
                              ...payload,
                              exam: { ...payload.exam, id: payload.exam.id || detId }
                            })
                          }).then((r) => r.json()).catch(() => null);
                          const finalExamId = String(created?.exam?.id || detId);
                          try {
                            saveExamsToLocalVault([
                              {
                                ...(payload.exam as any),
                                id: finalExamId,
                                courseId: targetCourseId,
                                courseName: courseName || pack.gradeLabel,
                                groupId: groupId || undefined,
                                groupName: groupName || undefined,
                                grade: pack.gradeKey,
                                gradeLabel: pack.gradeLabel,
                                questionsCount: payload.questions.length,
                                examDate: new Date().toISOString().split('T')[0],
                                status: 'ongoing'
                              }
                            ]);
                            saveLocalExamQuestions(
                              finalExamId,
                              payload.questions.map((q, idx) => ({
                                ...q,
                                id: `${finalExamId}-q-${idx + 1}`,
                                examId: finalExamId
                              })) as any
                            );
                          } catch {}
                          const sanitizedQs = payload.questions.slice(0, 60).map((q, idx) => ({
                            id: `${finalExamId}-q-${idx + 1}`,
                            questionType: q.questionType || 'mcq',
                            questionText: String(q.questionText || '').slice(0, 1500),
                            options: Array.isArray(q.options) ? q.options.slice(0, 10) : [],
                            marks: Number(q.marks) || 1,
                            ...(q.questionTranslationAr ? { questionTranslationAr: String(q.questionTranslationAr) } : {})
                          }));
                          const bRes = await fetch('/api/lab/active-activity/broadcast', {
                            method: 'POST',
                            headers: getStaffAuthHeaders(true),
                            body: JSON.stringify({
                              title: model.title,
                              platform: 'NagahExam',
                              url: `/?view=interactive-exam&examId=${encodeURIComponent(finalExamId)}`,
                              examId: finalExamId,
                              groupId: groupId || undefined,
                              groupName: groupName || undefined,
                              courseId: targetCourseId,
                              courseName: courseName || undefined,
                              gradeKey: pack.gradeKey,
                              gradeLabel: pack.gradeLabel,
                              mode: 'live',
                              branchId: branchId && branchId !== 'all' ? branchId : 'global',
                              examSnapshot: {
                                exam: {
                                  id: finalExamId,
                                  title: model.title,
                                  courseId: targetCourseId,
                                  groupId: groupId || undefined,
                                  grade: pack.gradeKey,
                                  gradeLabel: pack.gradeLabel,
                                  durationMinutes: model.durationMinutes || 20,
                                  totalMarks: payload.exam.totalMarks || model.questions.length,
                                  passingMarks: payload.exam.passingMarks || Math.ceil(model.questions.length * 0.5),
                                  instructions: payload.exam.instructions,
                                  language: payload.exam.language || 'en',
                                  policy: payload.exam.policy
                                },
                                questions: sanitizedQs
                              }
                            })
                          }).then((r) => r.json()).catch(() => null);
                          if (bRes?.success) {
                            audioService.playFanfare();
                            onShowToast(`تم بث «${model.title}» لأجهزة طلاب ${groupName || pack.gradeLabel} الآن!`, 'success');
                            onExamBroadcasted?.(finalExamId, model.title);
                          } else {
                            onShowToast(bRes?.error || 'تعذر بث النموذج لأجهزة الطلاب حالياً', 'error');
                          }
                        } catch {
                          onShowToast('تعذر الاتصال بالخادم لبث النموذج', 'error');
                        } finally {
                          setLaunchingModelId(null);
                        }
                      }}
                      className="flex-1 px-2 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer"
                      title="نشر وبث الاختبار فوراً لأجهزة الطلاب والانتقال لشاشة المتابعة"
                    >
                      {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                      <span>بث</span>
                    </button>
                    <button
                      type="button"
                      disabled={togglingActivationId === detModelId}
                      onClick={async () => {
                        setTogglingActivationId(detModelId);
                        try {
                          const nextActive = !isModelUnlocked;
                          const r = await api.updateExamActivation(detModelId, {
                            active: nextActive,
                            mode: activationModeChoice,
                            targetScope: activationScope,
                            targetGroupIds: activationScope === 'group' && groupId ? [groupId] : [],
                            targetStudentCodes: activationScope === 'student'
                              ? activationStudentCode.split(/[،,\s]+/).map((s) => s.trim()).filter(Boolean)
                              : []
                          });
                          if (r?.success) {
                            setPackActivationsMap((prev) => ({ ...prev, [detModelId]: r.activationMeta }));
                            onShowToast(r.message || 'تم تحديث التفعيل', 'success');
                          }
                        } catch (err: any) {
                          onShowToast(err?.message || 'تعذر تحديث التفعيل', 'error');
                        } finally {
                          setTogglingActivationId(null);
                        }
                      }}
                      className={`px-2 py-1.5 rounded-lg border text-[10.5px] font-black flex items-center justify-center cursor-pointer ${
                        isModelUnlocked
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700 dark:bg-emerald-950/50 dark:border-emerald-700 dark:text-emerald-300'
                          : 'bg-amber-50 border-amber-300 text-amber-800 dark:bg-amber-950/50 dark:border-amber-700 dark:text-amber-300'
                      }`}
                      title={isModelUnlocked ? 'مفعّل للطلاب — اضغط للقفل' : 'مقفل افتراضياً — اضغط لتفعيله للطلاب'}
                    >
                      {isModelUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    </button>
                    <a
                      href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                        `السلام عليكم 🌟\nإليكم رابط اختبار المراجعة التفاعلي: "${model.title}"\nافتح الرابط واكتب كود الطالب وابدأ الحل مباشرة (يعمل حتى مع ضعف الإنترنت):\n${getPublicBaseUrl()}/?view=interactive-exam&examId=${encodeURIComponent(getDeterministicRevisionModelId(pack.gradeKey, model.modelNumber))}\nبالتوفيق لأبطالنا!`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-[10.5px] font-black flex items-center justify-center"
                      title="مشاركة رابط الاختبار مباشرة عبر واتساب"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </a>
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

      {/* ==================================================================== */}
      {/* FULLSCREEN POWERPOINT-STYLE FORTUNE WHEEL PRESENTATION MODE         */}
      {/* ==================================================================== */}
      {isWheelPresentationOpen && (() => {
        const phase = String(liveArena?.phase || liveArena?.stage || 'idle');
        const hasPickedOrQuestion = ['picked', 'question_spotlight', 'spotlight_correct', 'rescue_countdown', 'rescue_open', 'round_summary'].includes(phase);
        const spStudent = liveArena?.spotlightStudent;
        const liveQ = liveArena?.question;
        const activePromptText = liveQ
          ? (questionLang === 'ar' && liveQ.textAr ? liveQ.textAr : liveQ.text)
          : displayedQuestionText;
        const activeOptionsList: Array<{ original: string; label: string; isCorrect: boolean }> = liveQ
          ? (Array.isArray(liveQ.options) ? liveQ.options : []).map((opt: string, idx: number) => ({
              original: opt,
              label:
                questionLang === 'ar'
                  ? liveQ.type === 'true_false'
                    ? /^true$/i.test(opt) ? 'صح' : 'خطأ'
                    : liveQ.optionsAr?.[idx] || opt
                  : opt,
              isCorrect:
                String(opt).trim().toLowerCase() === String(liveQ.correctAnswer || '').trim().toLowerCase()
            }))
          : displayedOptions;

        const wheelOverlayNode = (
          <div
            className="fixed inset-0 z-[9000] bg-gradient-to-br from-slate-50 via-white to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950 flex flex-col overflow-hidden"
            dir="rtl"
          >
            {/* Slim Top Presentation Toolbar */}
            <div className="px-3 sm:px-5 py-1.5 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-1.5 shadow-xs shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Dices className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                    🎡 مسابقة عجلة الأبطال — الدرس {activeLesson.lessonNumber}: {activeLesson.titleAr}
                  </div>
                  <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    {pack.gradeLabel} · {wheelStudents.length} طالب متاح · سؤال {selectedQuestionIdx + 1} من {lessonQuestions.length}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(new CustomEvent('nagah:open_teaching_tool', { detail: { tool: 'stars' } }))
                  }
                  className="px-2 py-1 rounded-lg bg-gradient-to-l from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 border border-amber-500 text-xs font-black flex items-center gap-1 cursor-pointer shadow-xs"
                  title="منح نجوم للحاضرين أو لطلاب محددين فوق العجلة مباشرة"
                >
                  <Star className="w-3.5 h-3.5 fill-slate-950 text-slate-950" />
                  <span>نجوم</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(new CustomEvent('nagah:open_teaching_tool', { detail: { tool: 'quick_question' } }))
                  }
                  className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-black flex items-center gap-1 cursor-pointer"
                  title="إطلاق سؤال سريع للطلاب"
                >
                  <Zap className="w-3.5 h-3.5 text-indigo-600" />
                  <span>سؤال سريع</span>
                </button>
                {/* Language Switch */}
                <div className="inline-flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                  <Languages className="w-3.5 h-3.5 text-indigo-600 mx-0.5" />
                  <button
                    type="button"
                    onClick={() => handleToggleQuestionLang('en')}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-black cursor-pointer ${
                      questionLang === 'en' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleQuestionLang('ar')}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-black cursor-pointer ${
                      questionLang === 'ar' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    عربي
                  </button>
                </div>

                {/* Auto-Flow Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    const next = !autoFlowMode;
                    setAutoFlowMode(next);
                    sendRevisionHostAction('revision:set_options', { autoFlow: next });
                    onShowToast(next ? '⚡ التشغيل التلقائي للعجلة مفعّل' : 'تم إيقاف التشغيل التلقائي للعجلة', 'info');
                  }}
                  className={`px-2 py-1 rounded-lg border text-xs font-black flex items-center gap-1 cursor-pointer ${
                    autoFlowMode
                      ? 'bg-emerald-600 border-emerald-500 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>{autoFlowMode ? 'تلقائي: يعمل' : 'تلقائي'}</span>
                </button>

                {/* Auto Read Toggle */}
                <button
                  type="button"
                  onClick={() => handleToggleAutoRead()}
                  className={`px-2 py-1 rounded-lg border text-xs font-black flex items-center gap-1 cursor-pointer ${
                    autoReadMode
                      ? 'bg-sky-600 border-sky-600 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>قراءة تلقائية</span>
                </button>

                {/* Answer Reveal Toggle */}
                <button
                  type="button"
                  onClick={() => setShowAnswers((v) => !v)}
                  className={`px-2 py-1 rounded-lg border text-xs font-black flex items-center gap-1 cursor-pointer ${
                    showAnswers
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-amber-50 border-amber-300 text-amber-800'
                  }`}
                >
                  {showAnswers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{showAnswers ? 'إخفاء الإجابة' : 'الإجابة'}</span>
                </button>

                {/* Minimize Wheel Overlay WITHOUT stopping active wheel/slide broadcast */}
                <button
                  type="button"
                  onClick={() => setIsWheelPresentationOpen(false)}
                  className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-500/40 text-xs font-black flex items-center gap-1 cursor-pointer"
                  title="تصغير العجلة والعودة للتبويبات مع استمرار البث للطلاب"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>تصغير</span>
                </button>

                {/* Primary Close / Exit Presentation AND Stop All Broadcasts */}
                <button
                  type="button"
                  onClick={() => handleCloseWheelArena(true)}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1 cursor-pointer shadow-xs"
                  title="إغلاق العجلة وإنهاء البث فوراً من شاشات جميع الطلاب"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>إنهاء البث</span>
                </button>
              </div>
            </div>

            {/* Presentation Main Stage */}
            <div className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-3.5 flex flex-col">
              {!hasPickedOrQuestion ? (
                /* STAGE 1: FULL-VIEWPORT HERO WHEEL PRESENTATION */
                <div className="flex-1 flex flex-col items-center justify-center gap-5 max-w-4xl mx-auto w-full">
                  <div className="relative w-[min(430px,54vh)] h-[min(430px,54vh)] select-none transition-all duration-500">
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[16px] border-l-transparent border-r-[16px] border-r-transparent border-t-[28px] border-t-amber-500 drop-shadow-lg" />
                    <svg
                      viewBox="0 0 220 220"
                      className="w-full h-full drop-shadow-[0_18px_32px_rgba(15,23,42,0.42)]"
                      style={{
                        transform: `rotate(${wheelRotation}deg)`,
                        transition: isSpinning ? 'transform 3.2s cubic-bezier(0.16, 0.88, 0.22, 1)' : 'none'
                      }}
                    >
                      <defs>
                        <linearGradient id="revRimGold2" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#fde68a" />
                          <stop offset="45%" stopColor="#f59e0b" />
                          <stop offset="100%" stopColor="#b45309" />
                        </linearGradient>
                        <radialGradient id="revHub3d2" cx="35%" cy="30%" r="70%">
                          <stop offset="0%" stopColor="#ffffff" />
                          <stop offset="70%" stopColor="#e0e7ff" />
                          <stop offset="100%" stopColor="#c7d2fe" />
                        </radialGradient>
                      </defs>
                      <circle cx="110" cy="110" r="108" fill="url(#revRimGold2)" />
                      <circle cx="110" cy="110" r="101" fill="#0f172a" />
                      {wheelStudents.length === 0 ? (
                        <circle cx="110" cy="110" r="99" fill="#e2e8f0" />
                      ) : wheelStudents.length === 1 ? (
                        <>
                          <circle cx="110" cy="110" r="99" fill="#2563eb" />
                          <text x="110" y="114" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="900">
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
                          const tx = 110 + 61 * Math.cos(rad);
                          const ty = 110 + 61 * Math.sin(rad);
                          const radialAngle = mid > 180 ? mid - 270 : mid - 90;
                          const pegRad = ((start - 90) * Math.PI) / 180;
                          const px = 110 + 104 * Math.cos(pegRad);
                          const py = 110 + 104 * Math.sin(pegRad);
                          return (
                            <g key={st.id || idx}>
                              <path
                                d={describeSlice(110, 110, 99, start, end)}
                                fill={WHEEL_COLORS[idx % WHEEL_COLORS.length]}
                                stroke="rgba(255,255,255,0.85)"
                                strokeWidth="1.5"
                              />
                              <text
                                x={tx}
                                y={ty}
                                fill="#ffffff"
                                fontSize={wheelStudents.length > 12 ? '7.8' : wheelStudents.length > 8 ? '9' : '10.5'}
                                fontWeight="900"
                                textAnchor="middle"
                                dominantBaseline="middle"
                                style={{ paintOrder: 'stroke', stroke: 'rgba(15,23,42,0.55)', strokeWidth: '2px' }}
                                transform={`rotate(${radialAngle}, ${tx}, ${ty})`}
                              >
                                {shortFirstName(st.fullName)}
                              </text>
                              <circle cx={px} cy={py} r="2.4" fill="#fef9c3" stroke="#92400e" strokeWidth="0.7" />
                            </g>
                          );
                        })
                      )}
                      <circle cx="110" cy="110" r="99" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2.5" />
                      <circle cx="110" cy="110" r="22" fill="url(#revHub3d2)" stroke="url(#revRimGold2)" strokeWidth="4" />
                      <text x="110" y="114" textAnchor="middle" fill="#312e81" fontSize="10.5" fontWeight="900">
                        GO
                      </text>
                    </svg>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      disabled={isSpinning || wheelStudents.length === 0}
                      onClick={handleSpinWheel}
                      className="px-8 py-3.5 rounded-2xl bg-gradient-to-l from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 disabled:opacity-50 text-slate-950 text-base sm:text-lg font-black flex items-center gap-2.5 cursor-pointer shadow-xl active:scale-95 transition-transform"
                    >
                      <Dices className={`w-6 h-6 ${isSpinning ? 'animate-spin' : ''}`} />
                      <span>{isSpinning ? 'العجلة تدور لاختيار البطل...' : 'أدِر العجلة لاختيار بطل السؤال'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleBroadcastOpenWheel(false)}
                      className="px-4 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-black flex items-center gap-2 cursor-pointer shadow-md"
                    >
                      <Radio className="w-4 h-4 text-amber-300" />
                      <span>تحديث البث للطلاب</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPickedCodesHistory([])}
                      className="px-4 py-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-black cursor-pointer"
                    >
                      تصفير الأسماء ({pickedCodesHistory.length})
                    </button>
                  </div>

                  {availableGuestOnlineStudents.length > 0 && (
                    <div className="w-full max-w-2xl p-3 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-center gap-2">
                      <span className="text-xs font-black text-emerald-800 dark:text-emerald-200 flex items-center gap-1">
                        <UserPlus className="w-4 h-4" />
                        طلاب حاضرون من مجموعات أخرى:
                      </span>
                      {availableGuestOnlineStudents.map((g) => (
                        <button
                          key={g.code || g.id}
                          type="button"
                          onClick={() => handleAddOnlineGuestToWheel(g)}
                          className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 hover:bg-emerald-600 hover:text-white border border-emerald-300 text-xs font-black text-emerald-800 cursor-pointer"
                        >
                          + {g.fullName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                /* STAGE 2: DOCKED CORNER WHEEL + SINGLE-VIEWPORT ZERO-SCROLL QUESTION ARENA */
                <div className="flex-1 min-h-0 w-full flex items-start justify-center gap-3">
                  {/* RIGHT WIDE-SCREEN PROGRESS SIDEBAR (Auto-hidden on < xl) */}
                  <aside className="hidden xl:flex flex-col gap-2.5 w-56 shrink-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow-sm">
                    <div className="text-xs font-black text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                      <Trophy className="w-4 h-4 text-amber-500" />
                      <span>مؤشر تقدم المجموعة</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-center">
                        <div className="text-[10px] font-bold text-slate-600 dark:text-slate-300">التراكمي</div>
                        <div className="text-base font-black text-indigo-700 dark:text-indigo-300 tabular-nums">
                          {groupProgressSnapshot.groupTotalPoints}
                        </div>
                      </div>
                      <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center">
                        <div className="text-[10px] font-bold text-slate-600 dark:text-slate-300">تقدم اليوم</div>
                        <div className="text-base font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                          +{groupProgressSnapshot.todayTotalPoints}
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <div className="text-[11px] font-black text-slate-500 dark:text-slate-400">أوائل المجموعة:</div>
                      {rankedLeaderboard.slice(0, 6).map((item, idx) => (
                        <div
                          key={item.code || idx}
                          className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center justify-between gap-1.5 ${
                            item.code === String(spStudent?.studentCode || '').toUpperCase()
                              ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-950 dark:text-amber-100 border border-amber-300'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <span className="truncate">#{idx + 1} {shortFirstName(item.name)}</span>
                          <span className="font-mono font-black shrink-0">{item.cumulative}</span>
                        </div>
                      ))}
                    </div>
                  </aside>

                <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 max-w-6xl w-full items-start">
                  {/* Left/Side Docked Mini Wheel Corner Card */}
                  <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow-sm flex flex-col items-center gap-2">
                    <div className="text-[11px] font-black text-indigo-600 dark:text-indigo-400">
                      🎡 العجلة (مصغّرة)
                    </div>
                    <div className="relative w-28 h-28 select-none">
                      <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[12px] border-t-amber-500" />
                      <svg
                        viewBox="0 0 220 220"
                        className="w-full h-full drop-shadow-md"
                        style={{
                          transform: `rotate(${wheelRotation}deg)`,
                          transition: isSpinning ? 'transform 3.2s cubic-bezier(0.16, 0.88, 0.22, 1)' : 'none'
                        }}
                      >
                        <circle cx="110" cy="110" r="107" fill="#f59e0b" />
                        {wheelStudents.map((st, idx) => {
                          const slice = 360 / Math.max(1, wheelStudents.length);
                          const start = idx * slice;
                          const end = start + slice;
                          const mid = start + slice / 2;
                          const rad = ((mid - 90) * Math.PI) / 180;
                          const tx = 110 + 61 * Math.cos(rad);
                          const ty = 110 + 61 * Math.sin(rad);
                          const radialAngle = mid > 180 ? mid - 270 : mid - 90;
                          return (
                            <g key={st.id || idx}>
                              <path
                                d={describeSlice(110, 110, 99, start, end)}
                                fill={WHEEL_COLORS[idx % WHEEL_COLORS.length]}
                                stroke="rgba(255,255,255,0.85)"
                                strokeWidth="1.5"
                              />
                              <text
                                x={tx}
                                y={ty}
                                fill="#ffffff"
                                fontSize={wheelStudents.length > 10 ? '7.5' : '9.5'}
                                fontWeight="900"
                                textAnchor="middle"
                                dominantBaseline="middle"
                                style={{ paintOrder: 'stroke', stroke: 'rgba(15,23,42,0.5)', strokeWidth: '1.8px' }}
                                transform={`rotate(${radialAngle}, ${tx}, ${ty})`}
                              >
                                {shortFirstName(st.fullName)}
                              </text>
                            </g>
                          );
                        })}
                        <circle cx="110" cy="110" r="21" fill="#ffffff" stroke="#f59e0b" strokeWidth="3.5" />
                      </svg>
                    </div>

                    <div className="w-full space-y-1.5">
                      <button
                        type="button"
                        onClick={handleFinishRoundAndNext}
                        className="w-full px-2.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>التالي (تكبير العجلة)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleBroadcastOpenWheel(true)}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 text-[11px] font-black cursor-pointer"
                      >
                        إعادة التدوير لطالب آخر
                      </button>
                    </div>

                    {cheerFeed.length > 0 && (
                      <div className="w-full p-2 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 space-y-1">
                        <div className="text-[10px] font-black text-rose-700 dark:text-rose-300 flex items-center gap-1">
                          <Heart className="w-3 h-3" />
                          <span>مكافآت الزملاء:</span>
                        </div>
                        <div className="space-y-0.5 max-h-20 overflow-y-auto">
                          {cheerFeed.map((c) => (
                            <div key={c.id} className="text-[10px] font-bold text-slate-800 dark:text-slate-200">
                              {c.emoji} {c.text}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right/Center Main Stage: Compact Zero-Scroll Hero + Question + Results */}
                  <div className="lg:col-span-9 space-y-2.5">
                    {/* Compact Spotlight Hero Header */}
                    <div className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-indigo-200 dark:border-indigo-700 shadow-sm flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                          <Trophy className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-[10px] font-black text-indigo-600 dark:text-indigo-400">
                            البطل المختار على الشاشة
                          </div>
                          <div className="text-base sm:text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                            <span>🌟 {spStudent?.studentName || 'الطالب'}</span>
                            {spStudent?.studentCode && (
                              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                {spStudent.studentCode}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {phase === 'picked' && activeQuestion && (
                          <button
                            type="button"
                            onClick={() => handleBroadcastQuestionToSpotlight(activeQuestion)}
                            className="px-4 py-2 rounded-xl bg-gradient-to-l from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer shadow-md"
                          >
                            <Send className="w-4 h-4" />
                            <span>بدء / إظهار السؤال للجميع</span>
                          </button>
                        )}
                        {phase === 'question_spotlight' && (
                          <button
                            type="button"
                            onClick={() => sendRevisionHostAction('revision:force_rescue', { immediate: true })}
                            className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                          >
                            فتح الإجابة لجميع الطلاب الآن
                          </button>
                        )}
                        {(phase === 'spotlight_correct' || phase === 'rescue_open' || phase === 'round_summary') && (
                          <button
                            type="button"
                            onClick={handleFinishRoundAndNext}
                            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer shadow-md"
                          >
                            <span>السؤال التالي</span>
                            <ArrowLeft className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Phase Status Alert Banner (Compact) */}
                    {phase === 'spotlight_correct' && (
                      <div className="px-3.5 py-2.5 rounded-2xl bg-emerald-600 text-white shadow-sm flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <CheckCircle2 className="w-6 h-6 text-amber-300 shrink-0" />
                          <div>
                            <div className="text-sm sm:text-base font-black">
                              🏆 إجابة صحيحة! تم إضافة +{activeSpotlightPts} نقاط تلقائياً لـ {spStudent?.studentName}
                            </div>
                            <div className="text-[11px] font-bold text-emerald-100 flex items-center gap-2 flex-wrap">
                              <span>الزملاء يمكنهم الآن مكافأته بـ 👍 لايك (+1) أو ❤️ قلب (+2)</span>
                              {liveArena.giftedPointsTotal > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black">
                                  هدايا: +{liveArena.giftedPointsTotal} ⭐
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {(phase === 'rescue_open' || phase === 'round_summary') && (
                      <div
                        className={`px-3.5 py-2.5 rounded-2xl text-white shadow-sm space-y-1.5 ${
                          phase === 'round_summary' ? 'bg-indigo-700' : 'bg-violet-600'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs sm:text-sm font-black">
                            {phase === 'round_summary'
                              ? `🎉 انتهى وقت إنقاذ الزملاء — تم منح نصف الدرجة (+${activeHalfRescuePts} نقاط) لكل زميل أجاب صح (${correctRescuers.length} فائز)!`
                              : `⚡ أخطأ ${spStudent?.studentName || 'البطل'} (0 نقطة) — انتقل السؤال فوراً للزملاء بنصف الدرجة (+${activeHalfRescuePts} نقاط)!`}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {phase === 'rescue_open' && Number(liveArena?.rescueAnswerCountdownSec || 0) > 0 && (
                              <span className="px-2.5 py-0.5 rounded-lg bg-slate-950/35 border border-white/30 text-xs font-black tabular-nums">
                                ⏱️ {liveArena.rescueAnswerCountdownSec} ث
                              </span>
                            )}
                            <span className="px-2.5 py-0.5 rounded-lg bg-white/20 text-[11px] font-black">
                              الصح: {correctRescuers.length} / {peerRescueList.length}
                            </span>
                          </div>
                        </div>
                        {correctRescuers.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {correctRescuers.map((r: any) => (
                              <span
                                key={r.studentCode}
                                className="px-2 py-0.5 rounded-lg bg-emerald-500 text-white text-[11px] font-black flex items-center gap-1"
                              >
                                <ThumbsUp className="w-3 h-3" />
                                <span>{r.studentName} (+{activeHalfRescuePts})</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Picked Phase: Compact Single-Row Question Chooser */}
                    {phase === 'picked' && (
                      <div className="px-3 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-black text-slate-600 dark:text-slate-300">
                            رقم السؤال لإرساله إلى {spStudent?.studentName}:
                          </span>
                          <div className="flex flex-wrap items-center gap-1">
                            {lessonQuestions.map((q, idx) => {
                              const used = usedQuestionIds.includes(q.id);
                              return (
                                <button
                                  key={q.id}
                                  type="button"
                                  onClick={() => setSelectedQuestionIdx(idx)}
                                  className={`min-w-[28px] h-7 px-1.5 rounded-lg text-[11px] font-black cursor-pointer ${
                                    idx === selectedQuestionIdx
                                      ? 'bg-indigo-600 text-white'
                                      : used
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                                  }`}
                                >
                                  {idx + 1}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Crisp Zero-Scroll Question Card (Fits 100% inside viewport with all 4 options!) */}
                    {(activePromptText || liveQ) && (
                      <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 shadow-md space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2.5 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-black">
                              {(liveQ?.type || activeQuestion?.type) === 'mcq' ? 'اختيار من متعدد' : 'صح أم خطأ'}
                              {phase === 'question_spotlight' ? ' · الإجابة للبطل فقط والبقية مقفولة' : ''}
                            </span>
                            {phase === 'question_spotlight' && Number(liveArena?.questionCountdownSec || 0) > 0 && (
                              <span
                                className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black tabular-nums inline-flex items-center gap-1 border ${
                                  Number(liveArena.questionCountdownSec) <= 5
                                    ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 animate-pulse'
                                    : 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                                }`}
                              >
                                <Clock className="w-3 h-3" />
                                <span>العدّاد: {liveArena.questionCountdownSec} ث</span>
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleReadAloudQuestion(activePromptText || '', questionLang, Boolean(liveQ))}
                            className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>قراءة السؤال</span>
                          </button>
                        </div>

                        <div
                          dir={questionLang === 'ar' ? 'rtl' : 'ltr'}
                          className={`font-black text-slate-900 dark:text-white leading-snug ${
                            (activePromptText || '').length > 150
                              ? 'text-base sm:text-xl'
                              : 'text-lg sm:text-2xl'
                          } ${questionLang === 'ar' ? 'text-right' : 'text-left'}`}
                        >
                          {activePromptText}
                        </div>

                        <div
                          dir={questionLang === 'ar' ? 'rtl' : 'ltr'}
                          className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                        >
                          {activeOptionsList.map((opt, oi) => {
                            const revealCorrect = showAnswers && opt.isCorrect;
                            const isTrueReveal = (phase === 'spotlight_correct' || phase === 'round_summary') && opt.isCorrect;
                            return (
                              <div
                                key={oi}
                                className={`px-3.5 py-2.5 sm:py-3 rounded-xl border-2 text-sm sm:text-lg font-black flex items-center justify-between gap-2 transition-colors ${
                                  revealCorrect || isTrueReveal
                                    ? 'bg-emerald-600 border-emerald-500 text-white shadow-sm'
                                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white'
                                }`}
                              >
                                <span className="leading-snug">
                                  {(liveQ?.type || activeQuestion?.type) === 'mcq' ? `${String.fromCharCode(97 + oi)}. ` : ''}
                                  {opt.label}
                                </span>
                                {(revealCorrect || isTrueReveal) && <CheckCircle2 className="w-5 h-5 shrink-0" />}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                  {/* LEFT WIDE-SCREEN PROGRESS SIDEBAR (Auto-hidden on < xl) */}
                  {(() => {
                    const spCodeUpper = String(spStudent?.studentCode || '').trim().toUpperCase();
                    const spRankIdx = rankedLeaderboard.findIndex((item) => item.code === spCodeUpper);
                    const spRankEntry = spRankIdx >= 0 ? rankedLeaderboard[spRankIdx] : null;
                    const spRank = spRankIdx >= 0 ? spRankIdx + 1 : 0;
                    const topCumulative = rankedLeaderboard[0]?.cumulative || 0;
                    const spCumulative = spRankEntry?.cumulative ?? (spStudent as any)?.points ?? 0;
                    const spGapToFirst = spRank > 1 ? Math.max(0, topCumulative - spCumulative) : 0;
                    const spTodayPoints = spCodeUpper ? (todayPointsByCode[spCodeUpper] || 0) : 0;
                    return (
                      <aside className="hidden xl:flex flex-col gap-3 w-64 shrink-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-md">
                        <div className="text-xs font-black text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                          <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                          <span>ترتيب البطل ونقاطه</span>
                        </div>
                        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1">
                          <div className="text-sm font-black text-slate-900 dark:text-white truncate">
                            {spStudent?.studentName || 'الطالب المختار'}
                          </div>
                          <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                            {spRank > 0
                              ? `الترتيب الحالي: #${spRank} من ${groupProgressSnapshot.totalRankedStudents}`
                              : 'خارج التصنيف الحالي'}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-center">
                            <div className="text-[10px] font-bold text-slate-600 dark:text-slate-300">نقاط اليوم</div>
                            <div className="text-lg font-black text-amber-700 dark:text-amber-300 tabular-nums">
                              +{spTodayPoints}
                            </div>
                          </div>
                          <div className="p-2.5 rounded-2xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 text-center">
                            <div className="text-[10px] font-bold text-slate-600 dark:text-slate-300">التراكمي</div>
                            <div className="text-lg font-black text-violet-700 dark:text-violet-300 tabular-nums">
                              {spCumulative}
                            </div>
                          </div>
                        </div>
                        <div
                          className={`p-2.5 rounded-2xl border text-center text-xs font-black ${
                            spRank === 1
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                              : 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-200'
                          }`}
                        >
                          {spRank === 1
                            ? '🏆 متصدر المجموعة حالياً'
                            : spRank > 1
                            ? `الفارق عن الأول: ${spGapToFirst} نقطة`
                            : 'بانتظار احتساب النقاط'}
                        </div>
                      </aside>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        );
        return typeof document !== 'undefined' ? createPortal(wheelOverlayNode, document.body) : wheelOverlayNode;
      })()}
    </div>
  );
};
