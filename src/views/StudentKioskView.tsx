import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { isTrainerSessionActive } from '../utils/labSecurity';
import { ThemeQuickSwitcher } from '../components/ThemeQuickSwitcher';
import { PublicInteractiveExamView } from './PublicInteractiveExamView';
import { getResolvedTraineePhoto, handleTraineePhotoError } from '../utils/centerLogo';
import { 
  Award, 
  CheckCircle2, 
  Star, 
  Trophy, 
  Sparkles, 
  Clock, 
  BookOpen, 
  LogOut, 
  Play, 
  Gamepad2, 
  Send,
  Zap,
  Check,
  X,
  Volume2,
  RefreshCw,
  ExternalLink
} from 'lucide-react';

interface QuickQuestionState {
  id: string;
  type: 'choices' | 'true_false';
  questionText?: string;
  correctAnswer?: string;
  options?: { key: string; label: string; color: string }[];
  answers: Record<string, { studentCode: string; studentName: string; answer: string; isCorrect: boolean; timestamp: string }>;
}

export const StudentKioskView: React.FC = () => {
  const [studentCodeInput, setStudentCodeInput] = useState('');
  const [currentTrainee, setCurrentTrainee] = useState<any>(null);
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [traineeGroup, setTraineeGroup] = useState<any>(null);

  // Quick challenge / Question state from trainer
  const [activeQuestion, setActiveQuestion] = useState<QuickQuestionState | null>(null);
  const [submittedAnswer, setSubmittedAnswer] = useState<string | null>(null);
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [isEmbeddedGameOpen, setIsEmbeddedGameOpen] = useState(false);
  const [copiedPin, setCopiedPin] = useState(false);

  // Kahoot PIN input & Live Broadcasts (including NagahExam)
  const [kahootPin, setKahootPin] = useState('');
  const [activeExternalActivity, setActiveExternalActivity] = useState<{
    title?: string;
    platform?: string;
    url?: string;
    gamePin?: string;
    examId?: string;
    groupId?: string;
    shuffleQuestions?: boolean;
    shuffleOptions?: boolean;
  } | null>(null);
  const [activeLabExamId, setActiveLabExamId] = useState<string | null>(null);

  // Master Lab Lock & Access Control State (Defaults to open and available)
  const [isLabLocked, setIsLabLocked] = useState<boolean>(false);

  const activeStudentCode = currentTrainee?.code || currentTrainee?.studentCode || currentTrainee?.id || '';

  const fetchKioskPulse = useCallback(async (studentCodeForSync?: string) => {
    try {
      const devId = typeof window !== 'undefined' ? localStorage.getItem('nagah_lab_device_id') || '' : '';
      const codeKey = studentCodeForSync || currentTrainee?.code || currentTrainee?.studentCode || currentTrainee?.id || '';
      const qs = new URLSearchParams();
      if (devId) qs.set('deviceId', devId);
      if (codeKey) qs.set('studentCode', String(codeKey));
      const queryStr = qs.toString() ? `?${qs.toString()}` : '';

      const res = await fetch(`/api/kiosk/pulse${queryStr}`);
      const json = await res.json();
      if (!json || !json.success) return;

      if (json.labStatus && typeof json.labStatus.isOpen === 'boolean') {
        setIsLabLocked(!json.labStatus.isOpen);
      }

      if (json.quickQuestion) {
        setActiveQuestion(json.quickQuestion);
        if (codeKey && json.quickQuestion.answers && json.quickQuestion.answers[codeKey]) {
          setSubmittedAnswer(json.quickQuestion.answers[codeKey].answer);
        }
      } else {
        setActiveQuestion(null);
        setSubmittedAnswer(null);
      }

      if (json.sessionExpired) {
        setCurrentTrainee(null);
        setActiveStudentCode('');
        setActiveQuestion(null);
        setSubmittedAnswer(null);
        return;
      }

      if (json.externalActivity && (json.externalActivity.gamePin || json.externalActivity.examId || json.externalActivity.title)) {
        setActiveExternalActivity(json.externalActivity);
        if (json.externalActivity.gamePin) setKahootPin(json.externalActivity.gamePin);
      } else {
        setActiveExternalActivity(null);
      }
    } catch {
      // silent
    }
  }, [currentTrainee?.studentCode, currentTrainee?.code, currentTrainee?.id]);

  useEffect(() => {
    fetchKioskPulse();

    const handleLabEvent = (e: any) => {
      if (e.detail?.isActive !== undefined) {
        setIsLabLocked(!e.detail.isActive);
      }
    };
    window.addEventListener('nagah_lab_session_changed', handleLabEvent);

    // Zero-quota hourly pulse (3,600,000ms = 1 hour) + immediate refresh on focus/events
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchKioskPulse();
    }, 3600000);

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        fetchKioskPulse();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }

    return () => {
      clearInterval(timer);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
      window.removeEventListener('nagah_lab_session_changed', handleLabEvent);
    };
  }, [fetchKioskPulse, isLabLocked]);

  const handleRefreshStats = useCallback(async () => {
    if (!activeStudentCode) return;
    try {
      const devId = typeof window !== 'undefined' ? localStorage.getItem('nagah_lab_device_id') || '' : '';
      const refRes = await fetch(
        `/api/agent/student-refresh?code=${encodeURIComponent(activeStudentCode)}${devId ? `&deviceId=${encodeURIComponent(devId)}` : ''}`
      );
      const refJson = await refRes.json();
      if (refJson.sessionExpired) {
        setCurrentTrainee(null);
        setActiveStudentCode('');
        return;
      }
      if (refJson.success && refJson.trainee) {
        setCurrentTrainee(refJson.trainee);
      }
      await fetchKioskPulse(activeStudentCode);
    } catch {}
  }, [activeStudentCode, fetchKioskPulse]);

  // Real-time Instant Points & Stars Synchronization (LocalStorage + Focus Server Refresh)
  useEffect(() => {
    if (!currentTrainee) return;
    const syncPoints = () => {
      try {
        const stored = localStorage.getItem('nagah_trainees');
        if (stored) {
          const list = JSON.parse(stored);
          const myCode = String(activeStudentCode).trim().toUpperCase();
          const found = list.find((t: any) =>
            (t.id && t.id === currentTrainee.id) ||
            (t.code && String(t.code).trim().toUpperCase() === myCode)
          );
          if (found) {
            setCurrentTrainee(prev => prev ? { ...prev, ...found, points: found.totalPoints ?? found.points, totalPoints: found.totalPoints ?? found.points } : null);
          }
        }
      } catch {}
    };

    const handleFocusRefresh = () => {
      syncPoints();
      handleRefreshStats();
    };

    const handlePointEvent = () => {
      syncPoints();
      handleRefreshStats();
    };

    const handlePhotoEvent = (e: any) => {
      const { traineeId, code, photoUrl } = e?.detail || {};
      if (!photoUrl) return;
      setCurrentTrainee(prev => {
        if (!prev) return prev;
        if (prev.id === traineeId || (code && prev.code === code) || prev.code === traineeId) {
          return { ...prev, photoUrl, photo: photoUrl };
        }
        return prev;
      });
    };

    let syncChannel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        syncChannel = new BroadcastChannel('nagah_sync');
        syncChannel.onmessage = (ev: MessageEvent) => {
          const msg = ev?.data;
          if (msg?.type === 'photo_updated' && msg.photoUrl) {
            handlePhotoEvent({ detail: msg });
          } else if (msg?.type === 'trainee_mutated') {
            handlePointEvent();
          }
        };
      }
    } catch {}

    window.addEventListener('storage', syncPoints);
    window.addEventListener('focus', handleFocusRefresh);
    window.addEventListener('nagah_points_mutated', handlePointEvent);
    window.addEventListener('nagah_trainee_mutated', handlePointEvent);
    window.addEventListener('nagah_photo_updated', handlePhotoEvent);

    return () => {
      try { syncChannel?.close(); } catch {}
      window.removeEventListener('storage', syncPoints);
      window.removeEventListener('focus', handleFocusRefresh);
      window.removeEventListener('nagah_points_mutated', handlePointEvent);
      window.removeEventListener('nagah_trainee_mutated', handlePointEvent);
      window.removeEventListener('nagah_photo_updated', handlePhotoEvent);
    };
  }, [currentTrainee?.id, activeStudentCode, handleRefreshStats]);

  const [attendanceFeedback, setAttendanceFeedback] = useState<any>(null);

  // Handle Login & Auto Check-in synchronized with Lecture Schedule
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = studentCodeInput
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .trim();
    if (!code) return;
    setIsLoggingIn(true);
    setLoginError('');

    try {
      let devId = localStorage.getItem('nagah_lab_device_id');
      if (!devId) {
        devId = 'LAB-PC-' + Math.floor(100 + Math.random() * 900);
        localStorage.setItem('nagah_lab_device_id', devId);
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);
      const res = await fetch('/api/agent/student-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          codeOrPhone: code,
          deviceId: devId,
          deviceName: devId
        })
      });
      clearTimeout(timeoutId);

      const data = await res.json();
      if (!res.ok || !data.success) {
        setLoginError(data.error || 'كود الطالب غير صحيح. يرجى التأكد من الكود المكتوب في الكارنيه.');
        return;
      }

      setCurrentTrainee(data.trainee);
      setAttendanceFeedback(data.attendanceResult || { status: 'present', message: data.message });
      if (data.trainee?.groupName) {
        setTraineeGroup({ name: data.trainee.groupName });
      }
    } catch (err) {
      setLoginError('تعذر الاتصال بالنظام، يرجى المحاولة مرة أخرى.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Submit Answer to Trainer's Quick Challenge
  const handleAnswerSubmit = async (selectedOptionKey: string) => {
    if (!currentTrainee || !activeQuestion || isSubmittingAnswer) return;
    setIsSubmittingAnswer(true);
    setSubmittedAnswer(selectedOptionKey);

    try {
      const studentCode = currentTrainee.code || currentTrainee.studentCode || currentTrainee.id;
      const studentName = currentTrainee.fullName || currentTrainee.name || '';

      await fetch('/api/lab/quick-question/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentCode,
          studentName,
          answer: selectedOptionKey
        })
      });

      setShowCelebration(true);
      setTimeout(() => setShowCelebration(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingAnswer(false);
    }
  };

  // If Lab is locked by trainer, prevent any student entry or interaction!
  if (isLabLocked) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-center items-center p-6 text-center select-none font-sans" dir="rtl">
        <div className="max-w-md w-full bg-slate-900/95 border-2 border-rose-500/50 rounded-3xl p-8 shadow-2xl backdrop-blur-xl space-y-6 animate-in fade-in zoom-in-95 duration-200">
          <div className="w-20 h-20 rounded-3xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center text-4xl mx-auto shadow-inner">
            🔒
          </div>
          <div className="space-y-2">
            <span className="px-3 py-1 bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-black rounded-full inline-block">
              المعمل مغلق حالياً
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              تم إغلاق المعمل بقرار المحاضر المشرف
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              وفقاً لقواعد الجلسة، تم حظر الدخول وقفل شاشات الأجهزة. سيعمل الجهاز تلقائياً فور قيام المحاضر بفتح المعمل من جهازه بالقاعة.
            </p>
          </div>
          <div className="pt-4 border-t border-slate-800 flex flex-col items-center justify-center gap-3 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span>في انتظار فتح المعمل من قبل المحاضر...</span>
            </div>
            <button
              type="button"
              onClick={() => fetchKioskPulse()}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>تحديث حالة المعمل الآن</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // If not logged in, show the clean, welcoming Lab Check-in Screen
  if (!currentTrainee) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col justify-between p-6 select-none font-sans" dir="rtl">
        {/* Top Header */}
        <div className="flex justify-between items-center max-w-4xl mx-auto w-full pt-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20 border border-amber-500/30 dark:border-amber-500/40 flex items-center justify-center text-amber-600 dark:text-amber-400 font-black text-2xl shadow-md">
              💻
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-wide">معمل نجاح الذكي</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">بوابة الحضور والتفاعل اللحظي بأجهزة المعمل</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeQuickSwitcher />
            <div className="hidden sm:flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-1.5 rounded-2xl text-xs text-slate-700 dark:text-slate-300 shadow-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span>المعمل متصل بالسيرفر</span>
            </div>
          </div>
        </div>

        {/* Center Login Card */}
        <div className="max-w-md w-full mx-auto my-auto">
          <div className="bg-white dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-xl dark:shadow-2xl space-y-6 text-center">
            
            <div className="relative mx-auto w-20 h-20">
              <div className="absolute inset-0 bg-amber-500/20 rounded-full blur-xl"></div>
              <div className="relative w-20 h-20 bg-gradient-to-tr from-amber-500 to-amber-300 text-slate-950 rounded-3xl flex items-center justify-center font-black text-3xl shadow-xl shadow-amber-500/25">
                🎓
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">تسجيل حضور المتدرب</h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm mt-1.5">
                أدخل كودك الخاص لبدء الجلسة وتفعيل التفاعل الفوري
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="relative">
                <input
                  type="text"
                  autoFocus
                  placeholder="كود الطالب (مثال: STD-101)"
                  value={studentCodeInput}
                  onChange={(e) => setStudentCodeInput(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950/80 border-2 border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 focus:border-amber-500 dark:focus:border-amber-400 text-slate-900 dark:text-white rounded-2xl px-5 py-4 text-center font-black text-xl tracking-widest placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none transition-all shadow-inner"
                />
              </div>

              {loginError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 rounded-xl text-rose-700 dark:text-rose-300 text-xs font-bold animate-shake">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoggingIn || !studentCodeInput.trim()}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl transition-all shadow-lg shadow-blue-600/25 active:scale-[0.98] disabled:opacity-50 text-base cursor-pointer border border-blue-500"
              >
                {isLoggingIn ? 'جاري التحقق وتسجيل الحضور...' : 'تسجيل حضور وبدء الجلسة 🚀'}
              </button>
            </form>

            <div className="pt-2 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1">
              <span>💡 يتم تسجيل الحضور في قاعدة بيانات المعمل تلقائياً</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="max-w-4xl mx-auto w-full text-center text-xs text-slate-500 dark:text-slate-600 py-3">
          منظومة معامل سنتر النجاح التعليمي الذكية &bull; الإصدار السريع الخفيف
        </div>
      </div>
    );
  }

  // LOGGED-IN LAB SCREEN: Clean, Joyful, Highly Interactive
  const currentPoints = currentTrainee.totalPoints || currentTrainee.points || 120;
  const studentName = currentTrainee.name || currentTrainee.fullName || 'بطل المعمل';
  const studentCode = currentTrainee.code || currentTrainee.studentCode || currentTrainee.id;
  const studentPhoto = getResolvedTraineePhoto(currentTrainee);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white p-4 sm:p-6 md:p-8 select-none flex flex-col justify-between font-sans" dir="rtl">
      
      {/* Top Banner: Student Welcome & Attendance Confirmation */}
      <div className="max-w-5xl mx-auto w-full space-y-5">
        
        <header className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm dark:shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 w-full sm:w-auto">
            <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-black text-2xl shadow-lg shadow-blue-500/20 shrink-0 overflow-hidden border-2 border-white dark:border-slate-700">
              <span>{studentName[0] || 'ط'}</span>
              {studentPhoto && (
                <img
                  src={studentPhoto}
                  alt={studentName}
                  onError={handleTraineePhotoError}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30 px-2.5 py-0.5 rounded-lg font-black tracking-wider">
                  {studentCode}
                </span>

                {attendanceFeedback?.status === 'present' ? (
                  <span className="text-xs bg-emerald-50 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30 px-2.5 py-0.5 rounded-lg font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> 
                    {attendanceFeedback?.alreadyRecorded ? 'مسجل حاضر مسبقاً' : 'تم تسجيل الحضور (+5 نقاط)'}
                  </span>
                ) : attendanceFeedback?.status === 'not_scheduled' ? (
                  <span className="text-xs bg-cyan-50 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-500/30 px-2.5 py-0.5 rounded-lg font-bold flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> تدريب حر (خارج موعد المحاضرة)
                  </span>
                ) : (
                  <span className="text-xs bg-rose-50 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 px-2.5 py-0.5 rounded-lg font-bold flex items-center gap-1">
                    انتهى موعد المحاضرة
                  </span>
                )}

                {traineeGroup?.name && (
                  <span className="text-xs bg-purple-50 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300 px-2.5 py-0.5 rounded-lg font-bold border border-purple-200 dark:border-purple-500/30">
                    {traineeGroup.name}
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
                مرحباً بك يا {studentName} 🌟
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <ThemeQuickSwitcher />

            {/* Group Ranking */}
            {currentTrainee.stats?.rankInGroup && (
              <div className="bg-slate-50 dark:bg-slate-950 border border-purple-200 dark:border-purple-500/30 px-4 py-2 rounded-2xl flex items-center gap-2 shadow-xs">
                <Trophy className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                <div className="text-right">
                  <div className="text-lg font-black text-purple-600 dark:text-purple-400 leading-none">
                    #{currentTrainee.stats.rankInGroup}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">
                    من {currentTrainee.stats.totalInGroup || 1} بمجموعتك
                  </div>
                </div>
              </div>
            )}

            {/* Stars Counter */}
            <div className="bg-slate-50 dark:bg-slate-950 border border-amber-200 dark:border-blue-500/30 px-4 py-2 rounded-2xl flex items-center gap-2 shadow-xs">
              <Star className="w-5 h-5 text-amber-500 dark:text-blue-400 fill-amber-500 dark:fill-blue-400" />
              <div className="text-right">
                <div className="text-lg font-black text-amber-600 dark:text-blue-400 leading-none">{currentPoints}</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">نجمة تميز ⭐</div>
              </div>
            </div>

            {/* Refresh Stats Button */}
            <button
              onClick={handleRefreshStats}
              className="p-3 rounded-2xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 transition-all cursor-pointer shadow-xs flex items-center justify-center"
              title="تحديث الرصيد والنقاط"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            {/* Logout button */}
            <button
              onClick={() => {
                const devId = localStorage.getItem('nagah_lab_device_id');
                fetch('/api/agent/leave', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    deviceId: devId || undefined,
                    studentCode: activeStudentCode || undefined,
                    traineeId: currentTrainee?.id || undefined
                  })
                }).catch(() => {});
                setCurrentTrainee(null);
                setActiveQuestion(null);
                setSubmittedAnswer(null);
                setAttendanceFeedback(null);
              }}
              title="خروج لتبديل الطالب"
              className="p-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-2xl border border-slate-300 dark:border-slate-700 transition-all cursor-pointer"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Schedule & Attendance Message Banner if applicable */}
        {attendanceFeedback?.message && (
          <div className={`p-4 rounded-2xl border text-sm font-bold flex items-center gap-3 ${
            attendanceFeedback.status === 'present'
              ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
              : attendanceFeedback.status === 'not_scheduled'
              ? 'bg-cyan-50 dark:bg-cyan-500/10 border-cyan-200 dark:border-cyan-500/30 text-cyan-800 dark:text-cyan-300'
              : 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-300'
          }`}>
            <Sparkles className="w-5 h-5 shrink-0" />
            <p className="flex-1 leading-relaxed">{attendanceFeedback.message}</p>
          </div>
        )}

        {/* ACTIVE LIVE CHALLENGE OR INTERACTIVE LAB EXAM */}
        {activeExternalActivity && (
          activeExternalActivity.platform === 'NagahExam' || activeExternalActivity.examId ? (
            <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-indigo-950 border-2 border-emerald-400 rounded-3xl p-6 shadow-2xl relative overflow-hidden animate-fadeIn space-y-3 text-white">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/25 border border-emerald-400 flex items-center justify-center text-2xl shrink-0">
                    📝
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs bg-emerald-400 text-slate-950 font-black px-2.5 py-0.5 rounded-full">
                        اختبار تفاعلي مرسل للمعمل الآن
                      </span>
                      <span className="text-xs bg-white/15 text-emerald-100 px-2.5 py-0.5 rounded-full font-bold">
                        نموذج عشوائي مخصص لكل جهاز
                      </span>
                    </div>
                    <h3 className="text-lg sm:text-xl font-black text-white mt-1">
                      {activeExternalActivity.title || 'اختبار إلكتروني أطلقه المعلم'}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (activeExternalActivity.examId) {
                      setActiveLabExamId(activeExternalActivity.examId);
                    }
                  }}
                  className="px-6 py-3 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-sm rounded-2xl flex items-center gap-2 shadow-xl shadow-amber-500/30 hover:scale-105 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>دخول وحل الاختبار الآن 🚀</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-gradient-to-r from-purple-950 via-indigo-900 to-purple-900 border-2 border-purple-400 rounded-3xl p-6 shadow-2xl relative overflow-hidden animate-fadeIn space-y-4 text-white">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-3">
                  <span className="w-3.5 h-3.5 rounded-full bg-emerald-400 shrink-0" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs bg-purple-500 text-white font-black px-2.5 py-0.5 rounded-full uppercase shadow-sm">
                        {activeExternalActivity.platform || 'Kahoot'} 🎮
                      </span>
                      <h3 className="text-lg sm:text-xl font-black text-white">
                        {activeExternalActivity.title || 'مسابقة تفاعلية أطلقها المعلم الآن!'}
                      </h3>
                    </div>
                    {activeExternalActivity.gamePin && (
                      <div className="flex items-center gap-3 flex-wrap mt-2">
                        <div className="flex items-center gap-1.5 bg-purple-900/80 border border-purple-400/50 px-3 py-1 rounded-xl">
                          <span className="text-xs text-purple-200">كود الانضمام (PIN):</span>
                          <span className="font-mono text-xl font-black text-amber-300 tracking-wider">
                            {activeExternalActivity.gamePin}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(activeExternalActivity.gamePin || '');
                              setCopiedPin(true);
                              setTimeout(() => setCopiedPin(false), 2000);
                            }}
                            className="px-2 py-0.5 bg-purple-700 hover:bg-purple-600 rounded-lg text-xs font-bold transition-all text-purple-200 cursor-pointer"
                          >
                            {copiedPin ? 'تم النسخ ✓' : 'نسخ الكود'}
                          </button>
                        </div>
                        <p className="text-xs text-emerald-300 bg-emerald-500/20 px-3 py-1 rounded-xl border border-emerald-500/30">
                          اسمك المسجل: <strong className="text-white">{studentName}</strong>
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setIsEmbeddedGameOpen(true)}
                    className="px-4 py-2.5 bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs rounded-xl transition-all border border-purple-400/40 flex items-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <span>📱 فتح داخل المنصة</span>
                  </button>

                  <a
                    href={
                      (activeExternalActivity.platform || '').toLowerCase().includes('kahoot')
                        ? (activeExternalActivity.gamePin ? `https://kahoot.it/?pin=${activeExternalActivity.gamePin}` : 'https://kahoot.it')
                        : (activeExternalActivity.platform || '').toLowerCase().includes('quizizz')
                        ? (activeExternalActivity.gamePin ? `https://quizizz.com/join?gc=${activeExternalActivity.gamePin}` : 'https://quizizz.com/join')
                        : activeExternalActivity.url || 'https://www.classpoint.app'
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      try {
                        navigator.clipboard.writeText(studentName);
                      } catch {}
                    }}
                    className="px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm rounded-2xl flex items-center gap-2 shadow-xl shadow-amber-500/30 hover:scale-105 active:scale-95 transition-all cursor-pointer"
                  >
                    <span>الانضمام للمسابقة فوراً 🚀</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          )
        )}

        {/* Embedded Game Modal for Kiosk */}
        {isEmbeddedGameOpen && activeExternalActivity && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
            <div className="bg-slate-900 border-2 border-purple-500/60 rounded-3xl w-full max-w-4xl h-[90vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="p-4 bg-purple-950/90 border-b border-purple-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🎮</span>
                  <div>
                    <h3 className="text-white font-black text-sm sm:text-base">
                      {activeExternalActivity.title || 'مسابقة كاهوت التفاعلية'}
                    </h3>
                    <p className="text-xs text-purple-300">
                      كود اللعبة (PIN): <strong className="text-amber-300 font-mono font-black">{activeExternalActivity.gamePin}</strong> | اسمك: <strong className="text-emerald-300">{studentName}</strong>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={activeExternalActivity.gamePin ? `https://kahoot.it/?pin=${activeExternalActivity.gamePin}` : 'https://kahoot.it'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-purple-700 hover:bg-purple-600 text-white rounded-xl text-xs font-bold flex items-center gap-1"
                  >
                    <span>فتح بنافذة كاملة</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    onClick={() => setIsEmbeddedGameOpen(false)}
                    className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="flex-1 bg-slate-950 relative">
                <iframe
                  src={activeExternalActivity.gamePin ? `https://kahoot.it/?pin=${activeExternalActivity.gamePin}` : 'https://kahoot.it'}
                  className="w-full h-full border-0"
                  title="Live Kahoot Game"
                  allow="fullscreen; clipboard-read; clipboard-write"
                />
              </div>
            </div>
          </div>
        )}

        {/* ACTIVE LIVE QUESTION / QUICK TOOL (أداة المنكش السريع) */}
        {activeQuestion ? (
          <div className="bg-white dark:bg-gradient-to-b dark:from-purple-900/40 dark:to-slate-900 border-2 border-indigo-200 dark:border-purple-500/50 rounded-3xl p-6 shadow-md dark:shadow-2xl space-y-6 relative overflow-hidden animate-fadeIn">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500"></span>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-purple-200 flex items-center gap-2">
                  <Zap className="w-6 h-6 text-amber-500 fill-amber-500" />
                  تحدي المعمل اللحظي (التصويت والسؤال المباشر)!
                </h2>
              </div>
              <span className="text-xs bg-purple-100 dark:bg-purple-500/30 text-purple-800 dark:text-purple-200 px-3 py-1 rounded-full font-bold border border-purple-200 dark:border-purple-500/40">
                {activeQuestion.closed ? '🔒 التصويت مغلق' : 'سؤال مباشر من المعلم ⚡'}
              </span>
            </div>

            {/* Question Text if provided */}
            <div className="bg-slate-50 dark:bg-slate-950/80 border border-indigo-100 dark:border-purple-500/30 rounded-2xl p-4 sm:p-6 text-center">
              {activeQuestion.questionText ? (
                <p className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white leading-relaxed">
                  {activeQuestion.questionText}
                </p>
              ) : (
                <div className="space-y-1">
                  <p className="text-lg sm:text-xl font-black text-amber-600 dark:text-amber-300">
                    🎧 استمع لسؤال المعلم شفوياً في القاعة أو انظر لشاشة العرض
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    اختر إجابتك فوراً من الأزرار الملونة بالأسفل!
                  </p>
                </div>
              )}
            </div>

            {/* Large Interactive Buttons */}
            <div className={`grid gap-4 ${activeQuestion.type === 'true_false' ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
              {(activeQuestion.options || []).map((opt) => {
                const isSelected = submittedAnswer === opt.key;
                const isRevealed = !!activeQuestion.revealed;
                const isCorrectOption = isRevealed && String(activeQuestion.correctAnswer).toLowerCase() === String(opt.key).toLowerCase();

                let extraClasses = opt.color;
                if (isRevealed) {
                  if (isCorrectOption) {
                    extraClasses = 'bg-emerald-600 ring-4 ring-emerald-300 text-white';
                  } else if (isSelected) {
                    extraClasses = 'bg-rose-700 opacity-60 text-white';
                  } else {
                    extraClasses = 'bg-slate-200 dark:bg-slate-800 opacity-40 text-slate-700 dark:text-slate-300';
                  }
                } else if (isSelected) {
                  extraClasses = 'ring-4 ring-blue-400 dark:ring-white/40 shadow-2xl ' + opt.color + ' text-white';
                }

                return (
                  <button
                    key={opt.key}
                    disabled={isSubmittingAnswer || activeQuestion.closed}
                    onClick={() => handleAnswerSubmit(opt.key)}
                    className={`p-6 sm:p-8 rounded-3xl font-black text-xl sm:text-2xl transition-all shadow-xl flex items-center justify-center gap-3 cursor-pointer border-2 ${
                      isSelected ? 'border-indigo-600 dark:border-white scale-[1.02]' : 'border-transparent'
                    } ${extraClasses} text-white`}
                  >
                    {isSelected && <Check className="w-7 h-7" />}
                    <span>{opt.label}</span>
                    {isRevealed && isCorrectOption && <span className="text-sm bg-black/40 px-2.5 py-1 rounded-full">✅ الإجابة الصحيحة</span>}
                  </button>
                );
              })}
            </div>

            {/* Status indicator */}
            {submittedAnswer && (
              <div className="p-4 bg-emerald-50 dark:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-500/40 rounded-2xl text-center space-y-1">
                <p className="text-emerald-800 dark:text-emerald-300 font-black text-sm flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> تم استلام اختيارك بنجاح!
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {activeQuestion.revealed
                    ? 'تم إعلان النتيجة وتوزيع النجوم على أصحاب الإجابات الصحيحة 🌟'
                    : 'في انتظار قيام المعلم بكشف الإجابة الصحيحة على شاشة العرض (البروجكتور)'}
                </p>
              </div>
            )}
          </div>
        ) : (
          /* Waiting Standby State */
          <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-right shadow-sm">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-500/20 flex items-center justify-center text-xl shrink-0">
                <Clock className="w-6 h-6 animate-spin" style={{ animationDuration: '6s' }} />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-slate-200">في انتظار بدء تحدي الحصة</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  شاشتك جاهزة لاستقبال أسئلة ومسابقات المعلم اللحظية فور إطلاقها 🚀
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-400 px-3 py-1.5 rounded-xl font-bold border border-slate-200 dark:border-slate-700">
                الجهاز نشط بالمعمل
              </span>
            </div>
          </div>
        )}

        {/* Quick Launchers: Kahoot & ClassPoint */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* Kahoot Quick Card */}
          <div className="bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-500/30 rounded-3xl p-5 space-y-4 hover:border-purple-300 dark:hover:border-purple-500/60 transition-all shadow-sm dark:shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-purple-600 flex items-center justify-center font-black text-lg text-white">
                  K!
                </div>
                <div>
                  <h3 className="font-black text-slate-900 dark:text-white text-base">تحدي كاهوت (Kahoot)</h3>
                  <p className="text-[11px] text-purple-700 dark:text-purple-300">مسابقات الألعاب التفاعلية المباشرة</p>
                </div>
              </div>
              <span className="text-xs bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300 px-2.5 py-0.5 rounded-full font-bold">
                مباشر
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="أدخل كود اللعبة PIN"
                value={kahootPin}
                onChange={(e) => setKahootPin(e.target.value)}
                className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-2.5 text-center font-black text-base text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              />
              <a
                href={kahootPin.trim() ? `https://kahoot.it/?pin=${kahootPin.trim()}` : "https://kahoot.it"}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-black text-xs rounded-2xl flex items-center gap-1.5 transition-all shadow-lg shadow-purple-600/30 cursor-pointer whitespace-nowrap"
              >
                <span>دخول</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* ClassPoint Quick Card */}
          <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-500/30 rounded-3xl p-5 space-y-4 hover:border-blue-300 dark:hover:border-blue-500/60 transition-all shadow-sm dark:shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-black text-lg text-white">
                  CP
                </div>
                <div>
                  <h3 className="font-black text-slate-900 dark:text-white text-base">كلاس بوينت (ClassPoint)</h3>
                  <p className="text-[11px] text-blue-700 dark:text-blue-300">السبورة التفاعلية واستطلاعات الرأي</p>
                </div>
              </div>
              <span className="text-xs bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 px-2.5 py-0.5 rounded-full font-bold">
                تفاعلي
              </span>
            </div>

            <a
              href="https://www.classpoint.app"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-600/30 cursor-pointer"
            >
              <span>فتح شاشة كلاس بوينت والانضمام للعرض</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

        </div>

      </div>

      {/* Joyful Celebration Balloon / Star Effect */}
      {showCelebration && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
          <div className="bg-amber-500 text-slate-950 px-6 py-3 rounded-2xl font-black text-lg shadow-2xl flex items-center gap-2 animate-bounce">
            <Star className="w-6 h-6 fill-current" />
            <span>تم تسجيل إجابتك بنجاح! أحسنت ⭐</span>
          </div>
        </div>
      )}

      {/* Fullscreen Interactive Lab Exam Overlay */}
      {activeLabExamId && (
        <div className="fixed inset-0 z-[90] bg-slate-950 overflow-y-auto">
          <PublicInteractiveExamView
            directExamId={activeLabExamId}
            initialStudentCode={activeStudentCode}
            onBack={() => {
              setActiveLabExamId(null);
              handleRefreshStats();
            }}
          />
        </div>
      )}

      {/* Footer */}
      <footer className="max-w-5xl mx-auto w-full text-center text-xs text-slate-500 py-3">
        سنتر النجاح التعليمي &bull; منصة المعمل التفاعلية الذكية
      </footer>
    </div>
  );
};
