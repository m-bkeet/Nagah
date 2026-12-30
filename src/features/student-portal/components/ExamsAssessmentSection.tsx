import React, { useState, useEffect } from 'react';
import { 
  FileQuestion, 
  Clock, 
  Award, 
  CheckCircle2, 
  AlertCircle, 
  BarChart3, 
  Sparkles, 
  ArrowRight, 
  ArrowLeft, 
  RotateCcw,
  Check,
  Zap,
  TrendingUp,
  XCircle,
  Play,
  FileUp,
  BookOpen
} from 'lucide-react';
import { StudentExamItem, ExamQuestion } from '../types/studentPortalTypes';
import { MOCK_STUDENT_EXAMS } from '../data/mockStudentPortalData';
import { useToast } from '../../../core/notifications/ToastContext';
import { MinistryWeeklyAssessmentsHub } from './MinistryWeeklyAssessmentsHub';

interface ExamsAssessmentSectionProps {
  studentName: string;
  studentCode: string;
  onExamScoreEarned?: (xp: number) => void;
}

export const ExamsAssessmentSection: React.FC<ExamsAssessmentSectionProps> = ({
  studentName,
  studentCode,
  onExamScoreEarned
}) => {
  const { showToast, celebrate } = useToast();
  const [subView, setSubView] = useState<'REGULAR' | 'MINISTRY_WEEKLY'>('MINISTRY_WEEKLY');

  const [exams, setExams] = useState<StudentExamItem[]>(MOCK_STUDENT_EXAMS);
  const [activeExam, setActiveExam] = useState<StudentExamItem | null>(null);
  
  // Taking exam state
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [isExamSubmitted, setIsExamSubmitted] = useState(false);
  const [examResultData, setExamResultData] = useState<{
    score: number;
    scorePercent: number;
    correctCount: number;
    totalCount: number;
    strengths: string[];
    improvements: string[];
  } | null>(null);

  // Timer countdown hook
  useEffect(() => {
    let timer: any;
    if (activeExam && !isExamSubmitted && secondsRemaining > 0) {
      timer = setInterval(() => {
        setSecondsRemaining(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            handleAutoSubmitExam();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [activeExam, isExamSubmitted, secondsRemaining]);

  const handleStartExam = (exam: StudentExamItem) => {
    setActiveExam(exam);
    setCurrentQuestionIndex(0);
    setUserAnswers({});
    setSecondsRemaining(exam.durationMinutes * 60);
    setIsExamSubmitted(false);
    setExamResultData(null);
  };

  const handleSelectOption = (questionId: number, optionIndex: number) => {
    setUserAnswers(prev => ({
      ...prev,
      [questionId]: optionIndex
    }));
  };

  const handleAutoSubmitExam = () => {
    showToast('⌛ انتهى وقت الاختبار! جاري التصحيح الآلي الفوري للإجابات...', 'warning');
    handleSubmitExam();
  };

  const handleSubmitExam = () => {
    if (!activeExam) return;

    let correct = 0;
    const strengths: string[] = [];
    const improvements: string[] = [];

    activeExam.questions.forEach((q) => {
      const selected = userAnswers[q.id];
      if (selected === q.correctOptionIndex) {
        correct += 1;
        if (!strengths.includes(q.topicArabic)) {
          strengths.push(q.topicArabic);
        }
      } else {
        if (!improvements.includes(q.topicArabic)) {
          improvements.push(q.topicArabic);
        }
      }
    });

    const percent = Math.round((correct / activeExam.questions.length) * 100);
    const score = percent;
    const xpReward = percent >= 80 ? 300 : percent >= 70 ? 200 : 100;

    const result = {
      score,
      scorePercent: percent,
      correctCount: correct,
      totalCount: activeExam.questions.length,
      strengths: strengths.length > 0 ? strengths : ['الإلمام العام بأساسيات بايثون'],
      improvements: improvements.length > 0 ? improvements : ['مراجعة متقدمة للمفاهيم الإضافية']
    };

    setExamResultData(result);
    setIsExamSubmitted(true);

    // Update main exams list
    setExams(prev => prev.map(ex => {
      if (ex.id === activeExam.id) {
        return {
          ...ex,
          status: 'COMPLETED',
          score: result.score,
          scorePercent: result.scorePercent,
          gradeArabic: percent >= 90 ? 'امتياز (A+)' : percent >= 80 ? 'جيد جداً (B+)' : percent >= 70 ? 'جيد (C)' : 'يحتاج إعادة محاولة',
          completedAt: 'اليوم',
          strengthsArabic: result.strengths,
          improvementsArabic: result.improvements
        };
      }
      return ex;
    }));

    if (onExamScoreEarned) {
      onExamScoreEarned(xpReward);
    }

    celebrate(`🎉 مبروك! اجتزت الاختبار بنتيجة ${percent}% وحصلت على +${xpReward} نقطة XP!`);
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      
      {/* Sub-view Switcher (Ministry Weekly vs Standard Exams) */}
      <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 max-w-md mx-auto">
        <button
          onClick={() => setSubView('MINISTRY_WEEKLY')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
            subView === 'MINISTRY_WEEKLY'
              ? 'bg-amber-500 text-slate-950 shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>التقييمات الوزارية والذكاء الاصطناعي (RAG)</span>
        </button>
        <button
          onClick={() => setSubView('REGULAR')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
            subView === 'REGULAR'
              ? 'bg-amber-500 text-slate-950 shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <FileQuestion className="w-4 h-4" />
          <span>الاختبارات الدورية للمركز</span>
        </button>
      </div>

      {subView === 'MINISTRY_WEEKLY' && (
        <MinistryWeeklyAssessmentsHub
          studentName={studentName}
          studentCode={studentCode}
          onRewardEarned={(xp) => {
            if (onExamScoreEarned) onExamScoreEarned(xp);
          }}
        />
      )}

      {subView === 'REGULAR' && (
        <div className="space-y-6">
          
          {/* If No Active Exam -> Show Exams Dashboard */}
          {!activeExam && (
            <div className="space-y-6">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <FileQuestion className="w-5 h-5 text-amber-400" />
                    <span>مركز الاختبارات والتقييم الأكاديمي الفوري</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    اختبارات موضوعية تفاعلية مع تصحيح لحظي وتحليل لنقاط القوة والتحسين
                  </p>
                </div>
                
                <div className="flex items-center gap-2 text-xs text-slate-300 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>معدل التقييم العام: <strong className="text-emerald-400 font-mono">94%</strong></span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {exams.map((exam) => (
                  <div 
                    key={exam.id}
                    className="bg-[#0f172a] border border-slate-800 hover:border-slate-700 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4 transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-slate-800 text-indigo-300 border border-slate-700">
                          {exam.courseNameArabic}
                        </span>
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md border ${
                          exam.status === 'AVAILABLE'
                            ? 'bg-amber-950/80 text-amber-300 border-amber-700'
                            : 'bg-emerald-950/80 text-emerald-300 border-emerald-700'
                        }`}>
                          {exam.status === 'AVAILABLE' ? 'متاح للتقديم الآن' : 'تم الاجتياز بنجاح'}
                        </span>
                      </div>

                      <h4 className="text-sm sm:text-base font-bold text-white">{exam.titleArabic}</h4>
                      <p className="text-xs text-slate-400 line-clamp-2">{exam.descriptionArabic}</p>

                      <div className="grid grid-cols-3 gap-2 text-xs bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
                        <div className="text-center">
                          <span className="text-[10px] text-slate-400 block">عدد الأسئلة</span>
                          <strong className="text-white font-mono">{exam.totalQuestions}</strong>
                        </div>
                        <div className="text-center border-x border-slate-800">
                          <span className="text-[10px] text-slate-400 block">المدة المحددة</span>
                          <strong className="text-amber-400 font-mono">{exam.durationMinutes} دقيقة</strong>
                        </div>
                        <div className="text-center">
                          <span className="text-[10px] text-slate-400 block">حد النجاح</span>
                          <strong className="text-emerald-400 font-mono">{exam.passingScorePercent}%</strong>
                        </div>
                      </div>

                      {exam.status === 'COMPLETED' && (
                        <div className="p-3 bg-[#131c31] border border-slate-800 rounded-2xl space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400">الدرجة المحققة:</span>
                            <strong className="text-emerald-400 font-mono font-black text-sm">{exam.scorePercent}% ({exam.gradeArabic})</strong>
                          </div>

                          {exam.strengthsArabic && exam.strengthsArabic.length > 0 && (
                            <div className="text-[11px] text-emerald-300 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>نقاط التميز: {exam.strengthsArabic.join('، ')}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="pt-2">
                      {exam.status === 'AVAILABLE' ? (
                        <button
                          onClick={() => handleStartExam(exam)}
                          className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-slate-950" />
                          <span>بدء الاختبار التفاعلي الآن</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => handleStartExam(exam)}
                          className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>إعادة مراجعة الأسئلة والتدريب</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

            </div>
          )}

          {/* Active Taking Exam Screen */}
          {activeExam && !isExamSubmitted && (
            <div className="bg-[#0f172a] border-2 border-indigo-500/40 rounded-3xl p-5 sm:p-7 shadow-2xl space-y-6">
              
              {/* Exam Header with Live Timer */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <span className="text-[10px] text-indigo-400 font-bold bg-indigo-950 px-2.5 py-0.5 rounded-full border border-indigo-800">
                    {activeExam.courseNameArabic}
                  </span>
                  <h3 className="text-base font-black text-white mt-1">{activeExam.titleArabic}</h3>
                </div>

                <div className="flex items-center gap-3">
                  {/* Timer Pill */}
                  <div className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border font-mono font-black text-sm shadow-md ${
                    secondsRemaining < 120 
                      ? 'bg-rose-950/80 text-rose-300 border-rose-500 animate-pulse' 
                      : 'bg-slate-900 text-amber-400 border-amber-500/40'
                  }`}>
                    <Clock className="w-4 h-4" />
                    <span>{formatTimer(secondsRemaining)}</span>
                  </div>

                  <button
                    onClick={() => setActiveExam(null)}
                    className="text-xs text-slate-400 hover:text-white px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 cursor-pointer"
                  >
                    خروج
                  </button>
                </div>
              </div>

              {/* Question Stepper Indicator */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                {activeExam.questions.map((q, idx) => {
                  const isAnswered = userAnswers[q.id] !== undefined;
                  const isCurrent = currentQuestionIndex === idx;
                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentQuestionIndex(idx)}
                      className={`w-9 h-9 rounded-xl font-mono text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-amber-500 text-slate-950 ring-2 ring-amber-400 scale-105'
                          : isAnswered
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-600'
                          : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Current Question Body */}
              {activeExam.questions[currentQuestionIndex] && (
                <div className="bg-[#131c31] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
                  <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-2">
                    <span>السؤال {currentQuestionIndex + 1} من {activeExam.questions.length}</span>
                    <span className="text-amber-400 font-bold bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                      الموضوع: {activeExam.questions[currentQuestionIndex].topicArabic}
                    </span>
                  </div>

                  <h4 className="text-sm sm:text-base font-bold text-white leading-relaxed">
                    {activeExam.questions[currentQuestionIndex].questionArabic}
                  </h4>

                  {/* Options */}
                  <div className="space-y-2.5">
                    {activeExam.questions[currentQuestionIndex].optionsArabic.map((opt, optIdx) => {
                      const currentQId = activeExam.questions[currentQuestionIndex].id;
                      const isSelected = userAnswers[currentQId] === optIdx;
                      return (
                        <button
                          key={optIdx}
                          onClick={() => handleSelectOption(currentQId, optIdx)}
                          className={`w-full text-right p-3.5 rounded-xl border text-xs sm:text-sm font-medium transition-all flex items-center justify-between cursor-pointer ${
                            isSelected
                              ? 'bg-amber-500/20 border-amber-400 text-white font-bold shadow-md'
                              : 'bg-slate-900/60 border-slate-700/60 text-slate-300 hover:bg-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <span>{opt}</span>
                          <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                            isSelected ? 'border-amber-400 bg-amber-400 text-slate-950' : 'border-slate-600'
                          }`}>
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Stepper Navigation Controls */}
              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
                  disabled={currentQuestionIndex === 0}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>السؤال السابق</span>
                </button>

                {currentQuestionIndex < activeExam.questions.length - 1 ? (
                  <button
                    onClick={() => setCurrentQuestionIndex(prev => Math.min(activeExam.questions.length - 1, prev + 1))}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow"
                  >
                    <span>السؤال التالي</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={handleSubmitExam}
                    className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs flex items-center gap-2 cursor-pointer shadow-lg shadow-amber-500/30"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>تسليم وإنهاء الاختبار (تصحيح فوري)</span>
                  </button>
                )}
              </div>

            </div>
          )}

          {/* Instant Result & Academic Analytics Report Screen */}
          {isExamSubmitted && examResultData && (
            <div className="bg-[#0f172a] border border-slate-700 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 text-center animate-in zoom-in-95">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center mx-auto text-emerald-400 shadow-xl">
                <Award className="w-8 h-8" />
              </div>

              <div>
                <span className="text-xs font-bold text-slate-400">تقرير النتيجة الأكاديمية الفورية</span>
                <h3 className="text-xl sm:text-2xl font-black text-white mt-1">
                  {activeExam?.titleArabic}
                </h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
                <div className="bg-[#131c31] border border-slate-800 p-3.5 rounded-2xl">
                  <span className="text-[10px] text-slate-400 block">النسبة المئوية</span>
                  <strong className="text-2xl font-black font-mono text-emerald-400">{examResultData.scorePercent}%</strong>
                </div>
                <div className="bg-[#131c31] border border-slate-800 p-3.5 rounded-2xl">
                  <span className="text-[10px] text-slate-400 block">الإجابات الصحيحة</span>
                  <strong className="text-2xl font-black font-mono text-white">
                    {examResultData.correctCount} / {examResultData.totalCount}
                  </strong>
                </div>
                <div className="bg-[#131c31] border border-slate-800 p-3.5 rounded-2xl">
                  <span className="text-[10px] text-slate-400 block">التقدير العام</span>
                  <strong className="text-base font-bold text-amber-400 mt-1 block">
                    {examResultData.scorePercent >= 90 ? 'ممتاز (A+)' : 'جيد جداً (B+)'}
                  </strong>
                </div>
                <div className="bg-[#131c31] border border-slate-800 p-3.5 rounded-2xl">
                  <span className="text-[10px] text-slate-400 block">مكافأة XP</span>
                  <strong className="text-2xl font-black font-mono text-amber-400">+250 XP</strong>
                </div>
              </div>

              {/* Analysis Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto text-right">
                <div className="p-4 bg-emerald-950/40 border border-emerald-500/30 rounded-2xl space-y-2">
                  <h4 className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>نقاط القوة والإتقان:</span>
                  </h4>
                  <ul className="text-xs text-slate-300 space-y-1 pr-4 list-disc">
                    {examResultData.strengths.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 bg-indigo-950/40 border border-indigo-500/30 rounded-2xl space-y-2">
                  <h4 className="text-xs font-black text-indigo-300 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-indigo-400" />
                    <span>توصيات التطوير والمراجعة:</span>
                  </h4>
                  <ul className="text-xs text-slate-300 space-y-1 pr-4 list-disc">
                    {examResultData.improvements.map((im, idx) => (
                      <li key={idx}>{im}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-2 flex justify-center gap-3">
                <button
                  onClick={() => setActiveExam(null)}
                  className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-lg cursor-pointer"
                >
                  العودة لقائمة الاختبارات
                </button>
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
};
