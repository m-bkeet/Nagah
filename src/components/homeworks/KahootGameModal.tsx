import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Play, RotateCcw, Award, CheckCircle2, XCircle, Clock, 
  Flame, Sparkles, Send, Volume2, VolumeX, User, Share2, Star, Check
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { AssignmentTask, Trainee, KahootQuestion } from '../../types';
import { api } from '../../services/api';

interface KahootGameModalProps {
  assignment: AssignmentTask;
  trainees?: Trainee[];
  currentStudentId?: string;
  onClose: () => void;
  onCompleted?: (result: any) => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

// ----------------------------------------------------
// Offline Web Audio Synthesizer (Zero External Dependencies)
// ----------------------------------------------------
class PureAudioSynth {
  private ctx: AudioContext | null = null;
  public isMuted: boolean = false;

  private initCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public playTick() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(600, this.ctx.currentTime);
      gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.04);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.04);
    } catch (e) {}
  }

  public playCorrect() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;
    try {
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 chord
      notes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'sine';
        const start = this.ctx!.currentTime + idx * 0.06;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.22, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(start);
        osc.stop(start + 0.25);
      });
    } catch (e) {}
  }

  public playWrong() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.28);
      gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.28);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.28);
    } catch (e) {}
  }

  public playFanfare() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;
    try {
      const melody = [523.25, 659.25, 783.99, 1046.50, 1318.51];
      melody.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        const start = this.ctx!.currentTime + idx * 0.1;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.2, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(start);
        osc.stop(start + 0.35);
      });
    } catch (e) {}
  }
}

const audioSynth = new PureAudioSynth();

export const KahootGameModal: React.FC<KahootGameModalProps> = ({
  assignment,
  trainees = [],
  currentStudentId,
  onClose,
  onCompleted,
  onShowToast
}) => {
  // Determine questions source
  const questions: KahootQuestion[] = React.useMemo(() => {
    if (assignment.quizGame?.questions && assignment.quizGame.questions.length > 0) {
      return assignment.quizGame.questions;
    }
    // Fallback question if none provided
    return [
      {
        id: 'q-demo-1',
        type: 'mcq',
        question: assignment.title || 'سؤال التقييم التفاعلي',
        options: [
          'الخيار الأول الصحيح 🌟',
          'الخيار الثاني 📌',
          'الخيار الثالث 💡',
          'الخيار الرابع 🎯'
        ],
        correctIndex: 0,
        timeLimit: 20,
        explanation: assignment.description || 'تم التحقق من الإجابة النموذجية المعتمدة.'
      }
    ];
  }, [assignment]);

  // Stage: 'lobby' | 'playing' | 'answer_revealed' | 'finished'
  const [stage, setStage] = useState<'lobby' | 'playing' | 'answer_revealed' | 'finished'>('lobby');

  // Player Selection State
  const initialStudent = trainees.find(t => t.id === currentStudentId) || trainees[0];
  const [selectedStudentId, setSelectedStudentId] = useState<string>(initialStudent?.id || 'guest');
  const [customStudentName, setCustomStudentName] = useState<string>(initialStudent?.name || 'متدرب متميز');
  const [isAudioMuted, setIsAudioMuted] = useState(false);

  // Game Engine State
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctAnswersCount, setCorrectAnswersCount] = useState(0);
  const [totalTimeSpent, setTotalTimeSpent] = useState(0);
  const [isSavingResult, setIsSavingResult] = useState(false);
  const [isSavedSuccessfully, setIsSavedSuccessfully] = useState(false);

  const timerRef = useRef<any>(null);
  const startTimeRef = useRef<number>(Date.now());

  const currentQ = questions[currentIndex] || questions[0];
  const maxQuestionTime = currentQ.timeLimit || assignment.quizGame?.timeLimitDefault || 20;

  // Sync selected trainee name
  const handleStudentSelect = (id: string) => {
    setSelectedStudentId(id);
    if (id === 'guest') {
      setCustomStudentName('متدرب متميز (ضيف)');
    } else {
      const found = trainees.find(t => t.id === id);
      if (found) setCustomStudentName(found.name);
    }
  };

  // Start the Game
  const handleStartGame = () => {
    setStage('playing');
    setCurrentIndex(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectAnswersCount(0);
    setTotalTimeSpent(0);
    setIsSavedSuccessfully(false);
    startTimeRef.current = Date.now();
    startTimerForQuestion(maxQuestionTime);
  };

  const startTimerForQuestion = (secs: number) => {
    clearInterval(timerRef.current);
    setTimeLeft(secs);
    setSelectedOption(null);

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleTimeOut();
          return 0;
        }
        if (prev <= 5) {
          audioSynth.playTick();
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleTimeOut = () => {
    audioSynth.playWrong();
    setSelectedOption(-1); // Timeout
    setStreak(0);
    setStage('answer_revealed');
  };

  const handleChooseOption = (optIndex: number) => {
    if (stage !== 'playing') return;
    clearInterval(timerRef.current);
    setSelectedOption(optIndex);

    const isCorrect = optIndex === currentQ.correctIndex;
    const timeBonus = Math.round((timeLeft / maxQuestionTime) * 1000);
    const earnedThisQ = isCorrect ? (1000 + timeBonus) : 0;

    if (isCorrect) {
      audioSynth.playCorrect();
      setScore(prev => prev + earnedThisQ);
      setCorrectAnswersCount(prev => prev + 1);
      setStreak(prev => {
        const next = prev + 1;
        if (next > bestStreak) setBestStreak(next);
        return next;
      });
    } else {
      audioSynth.playWrong();
      setStreak(0);
    }

    setStage('answer_revealed');
  };

  const handleNextQuestion = () => {
    if (currentIndex + 1 < questions.length) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      setStage('playing');
      const nextQ = questions[nextIndex];
      startTimerForQuestion(nextQ.timeLimit || maxQuestionTime);
    } else {
      // Game Complete
      clearInterval(timerRef.current);
      const totalElapsed = Math.round((Date.now() - startTimeRef.current) / 1000);
      setTotalTimeSpent(totalElapsed);
      setStage('finished');
      audioSynth.playFanfare();
      confetti({ particleCount: 90, spread: 80, origin: { y: 0.5 } });
    }
  };

  // Submit Result to Server to Record Points & Grade
  const handleSaveResultToDatabase = async () => {
    setIsSavingResult(true);
    try {
      const percentage = Math.round((correctAnswersCount / questions.length) * 100);
      const scaledGrade = Math.round((percentage / 100) * (assignment.totalMarks || 100));

      if (assignment.id.startsWith('preview-')) {
        setIsSavedSuccessfully(true);
        if (onShowToast) onShowToast('أحسنت! انتهت جلسة المعاينة بنجاح، المسابقة ممتازة وجاهزة للنشر للطلاب 🎉', 'success');
        if (onCompleted) onCompleted({ score: scaledGrade, percentage });
        return;
      }

      const traineeObj = trainees.find(t => t.id === selectedStudentId);

      const res = await api.submitQuizResult({
        assignmentId: assignment.id,
        traineeId: selectedStudentId !== 'guest' ? selectedStudentId : undefined,
        traineeCode: traineeObj?.code || 'م000',
        traineeName: traineeObj?.name || customStudentName,
        taskTitle: assignment.title,
        score: scaledGrade,
        maxScore: assignment.totalMarks || 100,
        percentage,
        starsEarned: percentage >= 85 ? 3 : percentage >= 65 ? 2 : 1,
        totalTimeSpent
      });

      if (res.success) {
        setIsSavedSuccessfully(true);
        if (onShowToast) onShowToast('تم رصد النتيجة وإضافة النجوم والنقاط للمتدرب بنجاح! 🎉', 'success');
        if (onCompleted) onCompleted(res.submission);
      }
    } catch (e: any) {
      if (onShowToast) onShowToast(e.message || 'فشل حفظ النتيجة', 'error');
    } finally {
      setIsSavingResult(false);
    }
  };

  // WhatsApp Share Message Generator
  const handleShareOnWhatsApp = () => {
    const pct = Math.round((correctAnswersCount / questions.length) * 100);
    const msg = `🏆 *إنجاز تحدي كاهوت التفاعلي - مركز النجاح* 🏆\n\n` +
      `👤 *المتدرب:* ${customStudentName}\n` +
      `📚 *المادة:* ${assignment.courseName || 'المنهج الدراسي'}\n` +
      `📝 *الواجب:* ${assignment.title}\n` +
      `🎯 *الدرجة:* ${correctAnswersCount} من ${questions.length} أسئلة (${pct}%)\n` +
      `🔥 *أعلى ستريك متتالي:* ${bestStreak}\n` +
      `⏱️ *الوقت المستغرق:* ${totalTimeSpent} ثانية\n\n` +
      `✨ عاش يا بطل! استمر في التفوق وتصدر لوحة الشرف! ⭐`;

    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);
    };
  }, []);

  // Classic Kahoot 4 Colors
  const kahootOptions = [
    { color: 'bg-red-500 hover:bg-red-600', border: 'border-red-400', icon: '🔺', name: 'أحمر' },
    { color: 'bg-blue-500 hover:bg-blue-600', border: 'border-blue-400', icon: '🔷', name: 'أزرق' },
    { color: 'bg-amber-400 hover:bg-amber-500 text-slate-950', border: 'border-amber-300', icon: '🟡', name: 'أصفر' },
    { color: 'bg-emerald-500 hover:bg-emerald-600', border: 'border-emerald-400', icon: '🟩', name: 'أخضر' }
  ];

  const getTextDirection = (text?: string): 'ltr' | 'auto' => {
    const s = String(text || '');
    const enCount = (s.match(/[A-Za-z]/g) || []).length;
    const arCount = (s.match(/[\u0600-\u06FF]/g) || []).length;
    return enCount > arCount ? 'ltr' : 'auto';
  };

  return (
    <div data-no-autofit="true" className="fixed inset-0 z-[120] flex items-center justify-center p-1.5 sm:p-2.5 bg-slate-950/92 h-[100dvh] w-screen overflow-hidden animate-fade-in" dir="rtl">
      <div data-no-autofit="true" className="bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 border-2 border-slate-700/80 rounded-3xl shadow-2xl max-w-[99vw] w-full h-[97dvh] flex flex-col overflow-hidden text-slate-100">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 sm:px-7 py-4 border-b border-slate-800 bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-3xl font-black border border-amber-500/30">
              ⚡
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-white">{assignment.title}</h3>
                {assignment.id.startsWith('preview-') ? (
                  <span className="text-xs bg-amber-500/20 text-amber-300 font-bold px-2.5 py-0.5 rounded-full border border-amber-500/30 animate-pulse">
                    وضع معاينة المعلم 👁️
                  </span>
                ) : (
                  <span className="text-xs bg-purple-500/20 text-purple-300 font-bold px-2.5 py-0.5 rounded-full border border-purple-500/30">
                    وضع كاهوت التفاعلي 🎮
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-400 font-bold">
                {assignment.courseName || 'التقييم الذكي المعتمد'} • {questions.length} أسئلة تفاعلية
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => {
                const next = !isAudioMuted;
                setIsAudioMuted(next);
                audioSynth.isMuted = next;
              }}
              className={`p-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                isAudioMuted 
                  ? 'bg-rose-950/50 border-rose-800 text-rose-300' 
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
              title={isAudioMuted ? 'تفعيل الصوت' : 'كتم الصوت'}
            >
              {isAudioMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5 text-emerald-400 animate-pulse" />}
            </button>

            <button
              onClick={onClose}
              className="w-11 h-11 flex items-center justify-center rounded-xl bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 custom-scrollbar flex flex-col">

          {/* 1. LOBBY STAGE */}
          {stage === 'lobby' && (
            <div className="max-w-2xl w-full mx-auto my-auto py-4 space-y-6 text-center">
              <div className="w-24 h-24 mx-auto rounded-3xl bg-gradient-to-tr from-amber-500 to-purple-600 flex items-center justify-center text-5xl shadow-xl shadow-purple-500/20 animate-bounce">
                🎯
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-black text-white">تحدي الواجب التفاعلي الذكي</h2>
                <p className="text-sm sm:text-base text-slate-300 max-w-lg mx-auto leading-relaxed font-medium">
                  جاهز لبدء التحدي التفاعلي بنظام كاهوت؟ أجب بأقصى سرعة ودقة لتسجيل أعلى النقاط والظفر بالوسام الذهبي!
                </p>
              </div>

              {/* Assignment Details Card */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 text-right space-y-4">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800">
                    <span className="text-xs text-slate-400 block font-bold">عدد الأسئلة</span>
                    <strong className="text-xl text-amber-400 font-mono font-black">{questions.length}</strong>
                  </div>
                  <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800">
                    <span className="text-xs text-slate-400 block font-bold">زمن السؤال</span>
                    <strong className="text-xl text-blue-400 font-mono font-black">{maxQuestionTime}ث</strong>
                  </div>
                  <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800">
                    <span className="text-xs text-slate-400 block font-bold">الدرجة الكلية</span>
                    <strong className="text-xl text-emerald-400 font-mono font-black">{assignment.totalMarks || 100}</strong>
                  </div>
                </div>

                {/* Trainee Selector */}
                <div>
                  <label className="block text-sm font-black text-slate-200 mb-2 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-amber-400" />
                    المتدرب الذي سيقوم بحل التحدي:
                  </label>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => handleStudentSelect(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-2xl px-4 py-3 text-sm sm:text-base font-bold text-slate-100 focus:outline-none focus:border-amber-500"
                  >
                    <option value="guest">👤 متدرب متميز (تجربة سريعة)</option>
                    {trainees.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.code || 'بدون كود'}) - {t.grade || t.courseName || ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                onClick={handleStartGame}
                className="w-full py-4 px-6 bg-gradient-to-r from-amber-500 via-amber-400 to-purple-600 hover:opacity-95 text-slate-950 font-black rounded-2xl shadow-xl shadow-amber-500/20 flex items-center justify-center gap-2.5 text-lg transition-all transform active:scale-95 cursor-pointer"
              >
                <Play className="w-6 h-6 fill-slate-950" />
                <span>انطلق في التحدي التفاعلي الآن! 🚀</span>
              </button>
            </div>
          )}

          {/* 2 & 3. PLAYING / REVEALED STAGE */}
          {(stage === 'playing' || stage === 'answer_revealed') && (
            <div className="w-full flex-1 flex flex-col justify-between gap-4 sm:gap-5">
              
              {/* Progress & Stats Bar */}
              <div className="space-y-2.5 shrink-0">
                <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-2xl px-5 py-3 text-sm sm:text-base">
                  <div className="flex items-center gap-3 font-black text-slate-200">
                    <span className="bg-slate-950 px-3 py-1 rounded-xl border border-slate-800 text-amber-400 font-mono">
                      {currentIndex + 1} / {questions.length}
                    </span>
                    <span>{customStudentName}</span>
                  </div>

                  <div className="flex items-center gap-4">
                    {streak > 1 && (
                      <div className="flex items-center gap-1 text-amber-400 font-black animate-pulse">
                        <Flame className="w-5 h-5 fill-amber-500" />
                        <span>{streak}x ستريك!</span>
                      </div>
                    )}

                    <div className={`flex items-center gap-1.5 bg-slate-950 px-3.5 py-1 rounded-xl border border-slate-700 font-mono font-black text-xl ${timeLeft <= 5 ? 'text-red-400 animate-pulse' : 'text-amber-300'}`}>
                      <Clock className="w-5 h-5 text-amber-400" />
                      <span>{timeLeft}s</span>
                    </div>

                    <div className="bg-slate-950 px-4 py-1 rounded-xl border border-slate-800 text-emerald-400 font-mono font-black text-lg">
                      {score} نقطة
                    </div>
                  </div>
                </div>

                {/* Timer Bar */}
                <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800/80">
                  <div 
                    className={`h-full transition-all duration-1000 ${
                      timeLeft <= 5 ? 'bg-red-500' : timeLeft <= 10 ? 'bg-amber-400' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${(timeLeft / maxQuestionTime) * 100}%` }}
                  />
                </div>
              </div>

              {/* Question Box */}
              <div className="bg-slate-900 border-2 border-indigo-500/40 rounded-3xl p-7 sm:p-10 lg:p-12 text-center shadow-2xl relative flex flex-col items-center justify-center min-h-[180px] sm:min-h-[230px] lg:min-h-[260px]">
                {currentQ.emojiOrTheme && (
                  <div className="text-5xl sm:text-6xl mb-4">{currentQ.emojiOrTheme}</div>
                )}
                <h3 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-snug" dir={getTextDirection(currentQ.question)}>
                  {currentQ.question}
                </h3>
              </div>

              {/* 4 Kahoot Options Grid */}
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {currentQ.options.map((opt, idx) => {
                  const kahootStyle = kahootOptions[idx % kahootOptions.length];
                  const isChosen = selectedOption === idx;
                  const isCorrect = idx === currentQ.correctIndex;
                  const showResultState = stage === 'answer_revealed';
                  const optDir = getTextDirection(opt);

                  let cardClass = `${kahootStyle.color} ${kahootStyle.border}`;
                  if (showResultState) {
                    if (isCorrect) {
                      cardClass = 'bg-emerald-600 border-emerald-400 ring-4 ring-emerald-500/50 text-white';
                    } else if (isChosen) {
                      cardClass = 'bg-rose-600 border-rose-400 opacity-85 text-white';
                    } else {
                      cardClass = 'bg-slate-800 border-slate-700 opacity-45 text-slate-200';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      disabled={stage !== 'playing'}
                      onClick={() => handleChooseOption(idx)}
                      className={`p-6 sm:p-8 lg:p-10 rounded-3xl border-2 border-b-[6px] font-black transition-all transform active:scale-95 flex items-center justify-between gap-5 text-xl sm:text-2xl lg:text-3xl xl:text-4xl shadow-xl cursor-pointer min-h-[112px] sm:min-h-[150px] lg:min-h-[180px] ${cardClass}`}
                    >
                      <div className="flex items-center gap-5 min-w-0 w-full">
                        <span className="text-4xl sm:text-5xl lg:text-6xl shrink-0">{kahootStyle.icon}</span>
                        <span className={`flex-1 leading-snug break-words ${optDir === 'ltr' ? 'text-left' : 'text-right'}`} dir={optDir}>{opt}</span>
                      </div>

                      {showResultState && isCorrect && (
                        <CheckCircle2 className="w-10 h-10 text-white shrink-0 animate-bounce" />
                      )}
                      {showResultState && isChosen && !isCorrect && (
                        <XCircle className="w-10 h-10 text-white shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Revealed Answer Explanation Box */}
              {stage === 'answer_revealed' && (
                <div className="bg-slate-900 border-2 border-slate-700 rounded-3xl p-5 space-y-3 animate-fade-in shrink-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {selectedOption === currentQ.correctIndex ? (
                        <span className="text-emerald-400 font-black text-base sm:text-lg flex items-center gap-2">
                          <CheckCircle2 className="w-6 h-6" />
                          إجابة صحيحة يا بطل! 🎉 (+1000 نقطة)
                        </span>
                      ) : (
                        <span className="text-rose-400 font-black text-base sm:text-lg flex items-center gap-2">
                          <XCircle className="w-6 h-6" />
                          إجابة غير دقيقة! الإجابة الصحيحة كانت الخيار ({currentQ.correctIndex + 1})
                        </span>
                      )}
                    </div>
                  </div>

                  {currentQ.explanation && (
                    <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800/80 text-sm sm:text-base text-slate-200 leading-relaxed font-bold">
                      <strong className="text-amber-400 block mb-1">💡 التفسير التعليمي المعتمد:</strong>
                      {currentQ.explanation}
                    </div>
                  )}

                  <button
                    onClick={handleNextQuestion}
                    className="w-full py-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-2xl text-base sm:text-lg flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
                  >
                    <span>{currentIndex + 1 < questions.length ? 'السؤال التالي ⬅️' : 'عرض النتيجة النهائية ولوحة الشرف 🏆'}</span>
                  </button>
                </div>
              )}

            </div>
          )}

          {/* 4. FINISHED / PODIUM STAGE */}
          {stage === 'finished' && (
            <div className="max-w-2xl w-full mx-auto my-auto py-4 space-y-6 text-center animate-fade-in">
              <div className="w-28 h-28 mx-auto rounded-3xl bg-gradient-to-tr from-amber-400 to-yellow-500 text-slate-950 flex items-center justify-center text-6xl shadow-2xl shadow-amber-500/30">
                🏆
              </div>

              <div className="space-y-1.5">
                <h2 className="text-3xl font-black text-white">مبروك إكمال التحدي التفاعلي!</h2>
                <p className="text-sm sm:text-base text-slate-300 font-bold">
                  أداء رائع ومبهر للمتدرب: <strong className="text-amber-400">{customStudentName}</strong>
                </p>
              </div>

              {/* Stats Summary Bento */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                  <span className="text-xs text-slate-400 block font-bold">إجمالي النقاط</span>
                  <strong className="text-2xl font-mono font-black text-amber-400">{score}</strong>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                  <span className="text-xs text-slate-400 block font-bold">نسبة النجاح</span>
                  <strong className="text-2xl font-mono font-black text-emerald-400">
                    {Math.round((correctAnswersCount / questions.length) * 100)}%
                  </strong>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                  <span className="text-xs text-slate-400 block font-bold">الإجابات الصحيحة</span>
                  <strong className="text-2xl font-mono font-black text-blue-400">
                    {correctAnswersCount} / {questions.length}
                  </strong>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                  <span className="text-xs text-slate-400 block font-bold">الوقت المستغرق</span>
                  <strong className="text-2xl font-mono font-black text-purple-400">{totalTimeSpent}s</strong>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-3 pt-2">
                {!isSavedSuccessfully ? (
                  <button
                    onClick={handleSaveResultToDatabase}
                    disabled={isSavingResult}
                    className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-2xl text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                  >
                    <Award className="w-5 h-5" />
                    <span>{isSavingResult ? 'جاري توثيق النتيجة...' : 'رصد النتيجة رسمياً في سجل الطالب والنقاط 🌟'}</span>
                  </button>
                ) : (
                  <div className="p-4 bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 rounded-2xl text-sm font-black flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>تم توثيق النتيجة ومنح النقاط والنجوم للطالب بنجاح في النظام! 🎉</span>
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    onClick={handleShareOnWhatsApp}
                    className="flex-1 py-3 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-600/30 font-black rounded-2xl text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>مشاركة النتيجة على الواتساب 📲</span>
                  </button>

                  <button
                    onClick={handleStartGame}
                    className="px-5 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-black rounded-2xl text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>إعادة التحدي 🔄</span>
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
