import React, { useState, useEffect } from 'react';
import { 
  Presentation, 
  Play, 
  Pause, 
  Cast, 
  Send, 
  Users, 
  Sparkles, 
  Flame, 
  Clock, 
  Trophy, 
  Bot,
  BrainCircuit,
  Zap,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Code2,
  Award,
  BarChart3,
  RefreshCw,
  Sliders,
  SendHorizontal,
  Monitor,
  Mic,
  MicOff,
  UserCheck,
  MessageSquare,
  HelpCircle as QIcon,
  FileText,
  FileCheck,
  Star,
  Activity,
  MousePointer,
  LogOut,
  ChevronLeft,
  ChevronDown,
  Lock,
  Eye,
  Radio,
  Share2,
  Dices,
  Volume2,
  Camera,
  Layers,
  Check,
  X,
  Code,
  ShieldAlert,
  CheckCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export type SessionStage = 
  | 'START' 
  | 'WARMUP' 
  | 'EXPLAIN' 
  | 'PRACTICE' 
  | 'CHALLENGE' 
  | 'REVIEW' 
  | 'ASSESSMENT' 
  | 'CELEBRATION';

export type ClassroomNode =
  | 'STUDENTS'      // الطلاب
  | 'DEVICES'       // الأجهزة
  | 'SCREENS'       // الشاشات
  | 'AUDIO'         // الصوت
  | 'ATTENDANCE'    // الحضور
  | 'INTERACTION'   // التفاعل
  | 'QUESTIONS'     // الأسئلة
  | 'KAHOOT'        // Kahoot
  | 'HOMEWORK'      // الواجب
  | 'EXAM'          // الاختبار
  | 'POINTS'        // النقاط
  | 'AI_ASSISTANT'  // المساعد الذكي
  | 'MONITORING'    // المراقبة
  | 'CONTROL'       // التحكم
  | 'SESSION_END';   // نهاية الحصة

interface StudentInSession {
  studentId: string;
  studentCode: string;
  studentName: string;
  deviceId: string;
  deviceName: string;
  status: 'ASSIGNED' | 'UNASSIGNED' | 'CONNECTED' | 'DISCONNECTED' | 'HELP_REQUESTED' | 'COMPLETED';
  score: number;
  attendanceStatus: 'PRESENT' | 'LATE' | 'ABSENT';
  handRaised: boolean;
  currentCodeSnippet?: string;
  timeSpentSec: number;
  aiEvaluation?: {
    isCorrect: boolean;
    feedback: string;
    efficiencyScore: number;
  };
}

interface ClassroomHelpRequest {
  id: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  deviceId: string;
  requestedAt: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'RESOLVED';
  note?: string;
}

export const LiveStudioFlowView: React.FC = () => {
  const [activeLabId, setActiveLabId] = useState('LAB-A');
  const [currentStage, setCurrentStage] = useState<SessionStage>('PRACTICE');
  const [activeNode, setActiveNode] = useState<ClassroomNode>('STUDENTS');
  const [isScreenBroadcasting, setIsScreenBroadcasting] = useState(false);
  const [isAudioBroadcasting, setIsAudioBroadcasting] = useState(false);
  const [activeVoiceStudent, setActiveVoiceStudent] = useState<string | null>(null);
  const [sessionTimerSec, setSessionTimerSec] = useState(1420);
  const [isTimerRunning, setIsTimerRunning] = useState(true);
  const [isSessionActive, setIsSessionActive] = useState(true);

  // Classroom Session Backend Sync State
  const [sessionData, setSessionData] = useState<any>(null);
  const [students, setStudents] = useState<StudentInSession[]>([]);
  const [helpRequests, setHelpRequests] = useState<ClassroomHelpRequest[]>([]);
  const [selectedStudentForInspection, setSelectedStudentForInspection] = useState<StudentInSession | null>(null);

  // AI Copilot State
  const [aiPromptTopic, setAiPromptTopic] = useState('Python Functions & Loops');
  const [isGeneratingTask, setIsGeneratingTask] = useState(false);
  const [activeTaskPrompt, setActiveTaskPrompt] = useState('قم بإنشاء دالة لحساب المتوسط الحسابي لمصفوفة درجات الطلاب مع استبعاد القيم الشاذة.');
  const [aiCopilotResult, setAiCopilotResult] = useState<string | null>(null);

  // Nagah AI Intelligence Console Advanced States
  const [aiConsoleTab, setAiConsoleTab] = useState<'CO_TRAINER' | 'QUESTION_GEN' | 'CODE_REVIEW' | 'INTERVENTION' | 'SUMMARY'>('CO_TRAINER');
  const [coTrainerQuery, setCoTrainerQuery] = useState('');
  const [coTrainerAnswer, setCoTrainerAnswer] = useState<string | null>(null);
  const [nextActionRec, setNextActionRec] = useState<any>(null);
  const [questionTopicInput, setQuestionTopicInput] = useState('الحلقات والتكرار بالبايثون');
  const [questionDiffLevel, setQuestionDiffLevel] = useState<'FOUNDATION' | 'STANDARD' | 'ADVANCED'>('STANDARD');
  const [generatedQuestionsList, setGeneratedQuestionsList] = useState<any[]>([]);
  const [reviewCodeInput, setReviewCodeInput] = useState('def calculate_grade(scores):\n    return sum(scores) / len(scores)');
  const [codeReviewResult, setCodeReviewResult] = useState<any>(null);
  const [gradeResultData, setGradeResultData] = useState<any>(null);
  const [selectedInterventionStudent, setSelectedInterventionStudent] = useState<string>('STU_101');
  const [interventionPlanData, setInterventionPlanData] = useState<any>(null);
  const [sessionSummaryReportData, setSessionSummaryReportData] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Nagah AI Intelligence Console Handlers
  const handleCoTrainerAsk = async (queryText?: string) => {
    const q = queryText || coTrainerQuery || 'اقترح الخطوة التدريسية القادمة المناسبة للقاعة';
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/co-trainer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, sessionId: sessionData?.id }),
      });
      const data = await res.json();
      if (data.success) {
        setCoTrainerAnswer(data.data.answer);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAiLoading(false);
    }
  };

  const handleRecommendNextAction = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/next-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: sessionData?.id }),
      });
      const data = await res.json();
      if (data.success) {
        setNextActionRec(data.data.recommendation);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAiLoading(false);
    }
  };

  const handleGenerateQuestionsAI = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/question/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: questionTopicInput,
          difficulty: questionDiffLevel,
          count: 3,
          sessionId: sessionData?.id,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setGeneratedQuestionsList(data.data.questions || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAiLoading(false);
    }
  };

  const handlePublishQuestionToKahoot = async (q: any) => {
    try {
      await fetch('/api/classroom/quiz/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          labId: activeLabId,
          title: `تحدي: ${q.topic || 'السرعة'}`,
          question: q.questionText,
          options: q.options || ['خيار 1', 'خيار 2', 'خيار 3', 'خيار 4'],
          correctIndex: q.correctIndex ?? 0,
          timeLimitSec: q.timeLimitSec || 15,
        }),
      });
      setActiveNode('KAHOOT');
      setIsChallengeActive(true);
      setChallengeTimer(q.timeLimitSec || 15);
      setChallengeQuestion({
        title: q.questionText,
        options: q.options || ['خيار 1', 'خيار 2', 'خيار 3', 'خيار 4'],
        correctIndex: q.correctIndex ?? 0,
        timeLimit: q.timeLimitSec || 15,
      });
      showToastNotification('تم إطلاق السؤال مباشرة في تحدي السرعة (Kahoot Arena)');
    } catch (e) {
      console.error(e);
    }
  };

  const handleReviewAndGradeCode = async () => {
    setAiLoading(true);
    try {
      const [revRes, gradeRes] = await Promise.all([
        fetch('/api/ai/code/review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: reviewCodeInput, revealSolutionPolicy: true }),
        }),
        fetch('/api/ai/grade/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            studentId: 'STU_101',
            studentName: 'أحمد علي',
            assignmentOrTaskId: 'ASG_01',
            contentOrCode: reviewCodeInput,
            rubric: [{ criterion: 'صحة المنطق والتشغيل', points: 100 }],
          }),
        }),
      ]);

      const revData = await revRes.json();
      const grData = await gradeRes.json();

      if (revData.success) setCodeReviewResult(revData.data.review);
      if (grData.success) setGradeResultData(grData.data.grade);
    } catch (e) {
      console.error(e);
    } finally {
      setAiLoading(false);
    }
  };

  const handleFetchStudentIntervention = async (stuId: string) => {
    setSelectedInterventionStudent(stuId);
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/insights/student', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: stuId, sessionId: sessionData?.id }),
      });
      const data = await res.json();
      if (data.success) {
        setInterventionPlanData(data.data.plan);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAiLoading(false);
    }
  };

  const handleGenerateClassroomSummary = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/session/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: sessionData?.id }),
      });
      const data = await res.json();
      if (data.success) {
        setSessionSummaryReportData(data.data.summary);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAiLoading(false);
    }
  };

  // Kahoot Speed Challenge Arena State
  const [isChallengeActive, setIsChallengeActive] = useState(false);
  const [challengeQuestion, setChallengeQuestion] = useState({
    title: 'ما هو التعقيد الزمني لعملية البحث الخطي في مصفوفة غير مرتبة؟',
    options: ['O(1) Constant', 'O(n) Linear', 'O(log n) Logarithmic', 'O(n²) Quadratic'],
    correctIndex: 1,
    timeLimit: 15,
  });
  const [challengeTimer, setChallengeTimer] = useState(15);
  const [quizAnswers, setQuizAnswers] = useState<any[]>([]);

  // Questions Queue
  const [questionsQueue, setQuestionsQueue] = useState([
    { id: 'q1', studentName: 'سارة خالد المنشاوي', text: 'كيف اتعامل مع خطأ ZeroDivisionError عند حساب المتوسط؟', time: '14:22', answered: false },
    { id: 'q2', studentName: 'عمر طارق السعيد', text: 'هل تفضل استخدام List Comprehension أم الحلقة التكرارية العادية؟', time: '14:25', answered: true },
  ]);
  const [newAnswerText, setNewAnswerText] = useState('');

  // Exam Mode State
  const [isExamModeActive, setIsExamModeActive] = useState(false);
  const [examTitle, setExamTitle] = useState('الاختبار العملي لبرمجة البايثون وبناء الخوارزميات');

  // Random Student Wheel Picker
  const [randomPickedStudent, setRandomPickedStudent] = useState<StudentInSession | null>(null);
  const [isSpinningWheel, setIsSpinningWheel] = useState(false);

  // Toast Notification
  const [toastText, setToastText] = useState<string | null>(null);
  const showToastNotification = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3500);
  };

  // 1. Sync session state from backend service on mount and polling
  const fetchSessionState = async () => {
    try {
      const res = await fetch(`/api/classroom/session/state?labId=${activeLabId}`);
      const json = await res.json();
      if (json.success && json.data?.session) {
        const sess = json.data.session;
        setSessionData(sess);
        setIsSessionActive(sess.status === 'ACTIVE');
        setStudents(sess.studentDeviceMap || []);
        setHelpRequests(sess.helpRequests || []);
        setIsExamModeActive(sess.activeExam?.active || false);
        if (sess.activeQuiz?.active) {
          setIsChallengeActive(true);
        }
        if (!selectedStudentForInspection && sess.studentDeviceMap?.length > 0) {
          setSelectedStudentForInspection(sess.studentDeviceMap[0]);
        }
      }
    } catch (e) {
      console.warn('Failed syncing session state:', e);
    }
  };

  useEffect(() => {
    fetchSessionState();
    const interval = setInterval(fetchSessionState, 4000);
    return () => clearInterval(interval);
  }, [activeLabId]);

  // Session timer ticker
  useEffect(() => {
    let interval: any;
    if (isTimerRunning && isSessionActive) {
      interval = setInterval(() => setSessionTimerSec(s => s + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, isSessionActive]);

  // Speed Challenge Timer ticker
  useEffect(() => {
    let interval: any;
    if (isChallengeActive && challengeTimer > 0) {
      interval = setInterval(() => setChallengeTimer(t => t - 1), 1000);
    } else if (isChallengeActive && challengeTimer === 0) {
      setIsChallengeActive(false);
      confetti({ particleCount: 120, spread: 80 });
      showToastNotification('🏆 اكتمل وقت التحدي المباشر وحساب الدرجات!');
    }
    return () => clearInterval(interval);
  }, [isChallengeActive, challengeTimer]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Orchestrations: Start Classroom
  const handleStartClassroomSession = async () => {
    try {
      const res = await fetch('/api/classroom/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trainerId: 'TR-01',
          trainerName: 'د. طارق العشري (كبير المدربين)',
          branchId: 'BRANCH_NAGAH',
          labId: activeLabId,
          courseName: 'دورة لغة البايثون وبناء تطبيقات الذكاء الاصطناعي',
          groupName: 'المجموعة المتقدمة',
        })
      });
      const json = await res.json();
      if (json.success) {
        setIsSessionActive(true);
        setIsTimerRunning(true);
        setSessionTimerSec(0);
        showToastNotification('🚀 تم تفعيل محرك الحصة المباشرة وإرسال إشارة البث لجميع أجهزة المعمل!');
        fetchSessionState();
      }
    } catch (e) {
      showToastNotification('⚠️ تعذر بدء الحصة من السيرفر');
    }
  };

  // Orchestrations: End Classroom
  const handleEndClassroomSession = async () => {
    if (window.confirm('هل أنت تأكد من إنهاء الحصة الدراسية وإغلاق جميع القنوات البصرية والصوتية؟')) {
      try {
        await fetch('/api/classroom/session/stop', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ labId: activeLabId })
        });
      } catch (e) {}
      setIsSessionActive(false);
      setIsTimerRunning(false);
      setIsScreenBroadcasting(false);
      setIsAudioBroadcasting(false);
      setActiveVoiceStudent(null);
      showToastNotification('🏁 تم إغلاق الحصة المباشرة وحفظ السجلات وتقارير الحضور والإنجاز في السحابة.');
      fetchSessionState();
    }
  };

  // Orchestrations: Change Activity
  const handleChangeActivity = async (stage: SessionStage, activityType: string, title: string) => {
    setCurrentStage(stage);
    try {
      await fetch('/api/classroom/activity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ labId: activeLabId, activityType, title })
      });
      showToastNotification(`🎯 تم تحويل نشاط الحصة الحالي إلى: ${title}`);
      fetchSessionState();
    } catch (e) {}
  };

  // Orchestrations: Audio Broadcast
  const handleToggleAudioBroadcast = async () => {
    try {
      if (!isAudioBroadcasting) {
        await fetch('/api/audio/session/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ labId: activeLabId, mode: 'ALL_STUDENTS' })
        });
        setIsAudioBroadcasting(true);
        showToastNotification('🎙️ تم بدء البث الصوتي المباشر لجميع سماعات المعمل عبر WebRTC / Audio Engine');
      } else {
        await fetch('/api/audio/session/stop', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ labId: activeLabId })
        });
        setIsAudioBroadcasting(false);
        showToastNotification('🛑 تم إيقاف البث الصوتي للمعمل');
      }
    } catch (e) {
      setIsAudioBroadcasting(!isAudioBroadcasting);
    }
  };

  // Orchestrations: 1-on-1 Voice Session
  const handleToggleVoiceStudent = async (studentName: string, deviceId: string) => {
    try {
      if (activeVoiceStudent === studentName) {
        await fetch('/api/audio/voice-session/stop', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ deviceId })
        });
        setActiveVoiceStudent(null);
        showToastNotification(`🛑 تم إنهاء التحدث الصوتي الفردي مع ${studentName}`);
      } else {
        await fetch('/api/audio/voice-session/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ studentName, deviceId, labId: activeLabId })
        });
        setActiveVoiceStudent(studentName);
        showToastNotification(`💬 تم فتح قناة تحدث صوتية ثنائية (Voice Channel) مع الطالب ${studentName}`);
      }
    } catch (e) {
      setActiveVoiceStudent(activeVoiceStudent === studentName ? null : studentName);
    }
  };

  // Orchestrations: Award Points
  const handleAwardPoints = async (stdId: string, amount: number) => {
    try {
      await fetch('/api/classroom/points/award', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ labId: activeLabId, studentId: stdId, amount })
      });
      setStudents(prev => prev.map(s => s.studentId === stdId ? { ...s, score: s.score + amount } : s));
      showToastNotification(`🎉 تم منح الطالب +${amount} نقطة مكافأة وتسجيلها بالسحابة!`);
      confetti({ particleCount: 50, spread: 40 });
    } catch (e) {}
  };

  // Orchestrations: Resolve Help Request
  const handleResolveHelp = async (reqId: string) => {
    try {
      await fetch('/api/classroom/help/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ labId: activeLabId, helpRequestId: reqId })
      });
      setHelpRequests(prev => prev.filter(h => h.id !== reqId));
      showToastNotification('✅ تم حل طلب المساعدة وإزالة التنبيه.');
    } catch (e) {}
  };

  // Orchestrations: AI Copilot Routing
  const handleGenerateAiExercise = async () => {
    setIsGeneratingTask(true);
    try {
      const res = await fetch('/api/ai/copilot/route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task: 'CODE',
          prompt: `قم بتوليد تمرين برمجي عملي متقدم في موضوع: ${aiPromptTopic} مع توضيح المدخلات والمخرجات المباشرة.`,
          systemInstruction: 'أنت مساعد المعلم الذكي في منصة النجاح لإدارة المعامل والتدريب الميداني.',
        })
      });
      const json = await res.json();
      if (json.success && json.data?.text) {
        setActiveTaskPrompt(json.data.text);
        setAiCopilotResult(`تم التوليد بنجاح عبر نموذج [${json.data.modelUsed}]`);
      }
    } catch (e) {
      setActiveTaskPrompt('قم بإنشاء دالة Python لفرز مصفوفة الأرقام وتصفية العناصر الفردية.');
    } finally {
      setIsGeneratingTask(false);
    }
  };

  // Orchestrations: Start Kahoot Speed Quiz
  const handleStartSpeedChallenge = async () => {
    try {
      await fetch('/api/classroom/quiz/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          labId: activeLabId,
          title: challengeQuestion.title,
          question: challengeQuestion.title,
          options: challengeQuestion.options,
          correctIndex: challengeQuestion.correctIndex,
          timeLimitSec: 15,
        })
      });
      setIsChallengeActive(true);
      setChallengeTimer(15);
      setCurrentStage('CHALLENGE');
      showToastNotification(`🔥 تم إطلاق تحدي Kahoot اللحظي على جميع شاشات طلاب معمل ${activeLabId}!`);
    } catch (e) {}
  };

  // Orchestrations: Practical Exam Mode Toggle
  const handleToggleExamMode = async () => {
    try {
      if (!isExamModeActive) {
        await fetch('/api/classroom/exam/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            labId: activeLabId,
            examId: 'EXAM-FIN-01',
            title: examTitle,
            actorId: 'TR-01',
          })
        });
        setIsExamModeActive(true);
        setCurrentStage('ASSESSMENT');
        showToastNotification('🛡️ تم تفعيل وضع الاختبار العملي الرسمي وقفل المتصفحات وتفعيل تسجيل الشاشات!');
      } else {
        await fetch('/api/classroom/exam/stop', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ labId: activeLabId })
        });
        setIsExamModeActive(false);
        showToastNotification('✅ تم إنهاء وضع الاختبار وتخزين التسجيلات بنجاح.');
      }
      fetchSessionState();
    } catch (e) {}
  };

  // Random Student Wheel Picker Action
  const handlePickRandomStudent = () => {
    if (students.length === 0) return;
    setIsSpinningWheel(true);
    setRandomPickedStudent(null);
    setTimeout(() => {
      const picked = students[Math.floor(Math.random() * students.length)];
      setRandomPickedStudent(picked);
      setIsSpinningWheel(false);
      confetti({ particleCount: 70, spread: 60 });
      showToastNotification(`🎉 وقع الاختيار العشوائي على الطالب: ${picked.studentName}`);
    }, 1200);
  };

  const NODES_TREE: { id: ClassroomNode; title: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'STUDENTS', title: 'الطلاب', icon: <Users size={15} />, badge: `${students.length}` },
    { id: 'DEVICES', title: 'الأجهزة', icon: <Monitor size={15} />, badge: `${students.filter(s => s.status === 'CONNECTED' || s.status === 'COMPLETED').length} متصل` },
    { id: 'SCREENS', title: 'الشاشات', icon: <Cast size={15} />, badge: isScreenBroadcasting ? 'يبث' : 'مراقبة' },
    { id: 'AUDIO', title: 'الصوت', icon: <Mic size={15} />, badge: isAudioBroadcasting ? 'بث حي' : 'صامت' },
    { id: 'ATTENDANCE', title: 'الحضور', icon: <UserCheck size={15} />, badge: `${students.filter(s => s.attendanceStatus === 'PRESENT').length}/${students.length}` },
    { id: 'INTERACTION', title: 'التفاعل', icon: <Activity size={15} />, badge: helpRequests.length > 0 ? `${helpRequests.length} طلب` : 'نشط' },
    { id: 'QUESTIONS', title: 'الأسئلة', icon: <QIcon size={15} />, badge: `${questionsQueue.filter(q => !q.answered).length}` },
    { id: 'KAHOOT', title: 'Kahoot', icon: <Trophy size={15} />, badge: isChallengeActive ? 'مباشر' : 'تحدي' },
    { id: 'HOMEWORK', title: 'الواجب', icon: <FileText size={15} />, badge: 'تطبيق' },
    { id: 'EXAM', title: 'الاختبار', icon: <FileCheck size={15} />, badge: isExamModeActive ? 'نشط' : 'عملي' },
    { id: 'POINTS', title: 'النقاط', icon: <Star size={15} />, badge: 'مكافآت' },
    { id: 'AI_ASSISTANT', title: 'المساعد الذكي', icon: <Bot size={15} />, badge: 'Copilot' },
    { id: 'MONITORING', title: 'المراقبة', icon: <Eye size={15} />, badge: 'حي' },
    { id: 'CONTROL', title: 'التحكم', icon: <MousePointer size={15} />, badge: 'WebRTC' },
    { id: 'SESSION_END', title: 'نهاية الحصة', icon: <LogOut size={15} /> },
  ];

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 dir-rtl select-none font-sans overflow-hidden">
      
      {/* Toast Notification Banner */}
      {toastText && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-purple-600/90 text-white font-bold text-xs px-5 py-2.5 rounded-2xl shadow-2xl border border-purple-400 backdrop-blur-md animate-fade-in flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-300 animate-spin" />
          <span>{toastText}</span>
        </div>
      )}

      {/* 1. TOP ORCHESTRATION HEADER & ACTIVE SESSION STATUS */}
      <div className="flex items-center justify-between px-6 py-3 bg-slate-900 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-xl shadow-lg shadow-purple-900/40">
              <Presentation className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-black text-white">محرك الاستوديو المباشر (Nagah Live Studio Orchestrator)</h1>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${isSessionActive ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 animate-pulse' : 'bg-rose-500/20 text-rose-400 border border-rose-500/40'}`}>
                  {isSessionActive ? '● الحصة جارية مباشرة' : '○ متوقف'}
                </span>
                {isExamModeActive && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse">
                    🛡️ وضع الاختبار العملي
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                {sessionData ? `${sessionData.courseName} • ${sessionData.labName} • ${sessionData.trainerName}` : 'معمل الأكواد الرئيسي (LAB-A) • فرع النجاح'}
              </p>
            </div>
          </div>
        </div>

        {/* Live Controls & Timers */}
        <div className="flex items-center gap-3">
          
          {/* Active Lab Selector */}
          <select 
            value={activeLabId}
            onChange={e => setActiveLabId(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1 text-xs text-purple-300 font-bold outline-none cursor-pointer"
          >
            <option value="LAB-A">معمل A (الرئيسي)</option>
            <option value="LAB-101">معمل 101 (الشبكات)</option>
            <option value="LAB-B">معمل B (الذخيرات)</option>
          </select>

          {/* Timer Display */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl">
            <Clock className="w-4 h-4 text-purple-400" />
            <span className="font-mono text-xs font-bold text-slate-200">{formatTimer(sessionTimerSec)}</span>
          </div>

          {/* Quick Audio Broadcast Switch */}
          <button
            onClick={handleToggleAudioBroadcast}
            className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition cursor-pointer border ${
              isAudioBroadcasting
                ? 'bg-rose-600 text-white border-rose-500 animate-pulse'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
            }`}
          >
            {isAudioBroadcasting ? <Mic className="w-4 h-4 text-white" /> : <MicOff className="w-4 h-4 text-slate-400" />}
            <span>{isAudioBroadcasting ? 'بث صوتي حي' : 'إطلاق صوت المعمل'}</span>
          </button>

          {/* Start / Stop Session Button */}
          {!isSessionActive ? (
            <button
              onClick={handleStartClassroomSession}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black rounded-xl shadow-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>بدء الحصة الآن</span>
            </button>
          ) : (
            <button
              onClick={handleEndClassroomSession}
              className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-black rounded-xl shadow-lg flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>إنهاء الحصة</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. PEDAGOGICAL CLASSROOM STAGES BAR */}
      <div className="flex items-center justify-between px-6 py-2 bg-slate-900/60 border-b border-slate-800/80 shrink-0 text-xs overflow-x-auto">
        <span className="text-slate-400 text-[11px] font-bold shrink-0">مسار الحصة التفايلي:</span>
        <div className="flex items-center gap-2 overflow-x-auto py-1">
          {[
            { id: 'START', label: '1. الترحيب والتهيئة', act: 'EXPLANATION' },
            { id: 'EXPLAIN', label: '2. الشرح التفاعلي', act: 'EXPLANATION' },
            { id: 'PRACTICE', label: '3. التطبيق العملي', act: 'PRACTICE' },
            { id: 'CHALLENGE', label: '4. تحدي السرعة (Kahoot)', act: 'KAHOOT' },
            { id: 'ASSESSMENT', label: '5. الاختبار والتقييم', act: 'EXAM' },
            { id: 'CELEBRATION', label: '6. التكريم والمكافآت', act: 'BREAK' },
          ].map(stg => (
            <button
              key={stg.id}
              onClick={() => handleChangeActivity(stg.id as SessionStage, stg.act, stg.label)}
              className={`px-3 py-1 rounded-xl font-bold text-[11px] whitespace-nowrap transition cursor-pointer ${
                currentStage === stg.id 
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-900/40' 
                  : 'bg-slate-800/60 hover:bg-slate-800 text-slate-400'
              }`}
            >
              {stg.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. THE 15 CLASSROOM BRANCHES / NODES NAVIGATION SYSTEM */}
      <div className="flex items-center gap-1 px-4 py-2 bg-slate-900/90 border-b border-slate-800 overflow-x-auto shrink-0 scrollbar-none">
        {NODES_TREE.map(node => {
          const isActive = activeNode === node.id;
          return (
            <button
              key={node.id}
              onClick={() => setActiveNode(node.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer shrink-0 ${
                isActive 
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-900/30' 
                  : 'bg-slate-950/60 hover:bg-slate-800 text-slate-400 border border-slate-800/60'
              }`}
            >
              <span className={isActive ? 'text-amber-300' : 'text-purple-400'}>{node.icon}</span>
              <span>{node.title}</span>
              {node.badge && (
                <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-black ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-purple-300'
                }`}>
                  {node.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 4. MAIN WORKSPACE / NODE VIEW CONTENT */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* 1. STUDENTS NODE */}
        {activeNode === 'STUDENTS' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-purple-400" />
                <h2 className="text-sm font-black text-white">قائمة المتدربين المربوطين بالأجهزة الحية ({students.length})</h2>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={handlePickRandomStudent}
                  disabled={isSpinningWheel}
                  className="px-3 py-1.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-black text-xs rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer"
                >
                  <Dices className={`w-4 h-4 ${isSpinningWheel ? 'animate-spin' : ''}`} />
                  <span>عجلة الاختيار العشوائي</span>
                </button>
              </div>
            </div>

            {/* Random Picked Student Wheel Result Banner */}
            {randomPickedStudent && (
              <div className="p-4 bg-gradient-to-r from-amber-950/60 to-purple-950/60 border border-amber-500/50 rounded-2xl flex items-center justify-between animate-fade-in">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-amber-500/20 rounded-xl text-amber-300">
                    <Trophy className="w-6 h-6 animate-bounce" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-amber-300">طالب تم اختياره للإجابة أو التطبيق:</h3>
                    <p className="text-sm font-black text-white">{randomPickedStudent.studentName} ({randomPickedStudent.deviceId})</p>
                  </div>
                </div>
                <button 
                  onClick={() => handleAwardPoints(randomPickedStudent.studentId, 20)}
                  className="px-3 py-1.5 bg-amber-500 text-slate-950 text-xs font-black rounded-xl hover:bg-amber-400 cursor-pointer"
                >
                  +20 نقطة تميز
                </button>
              </div>
            )}

            {/* Students Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {students.map(std => {
                const isVoice = activeVoiceStudent === std.studentName;
                return (
                  <div 
                    key={std.studentId} 
                    className={`p-4 bg-slate-900 border rounded-2xl space-y-3 transition ${
                      std.status === 'HELP_REQUESTED'
                        ? 'border-rose-500/80 bg-rose-950/20 shadow-lg shadow-rose-950/30'
                        : 'border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`w-2.5 h-2.5 rounded-full ${std.status === 'CONNECTED' || std.status === 'COMPLETED' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                        <div>
                          <h3 className="text-xs font-black text-white">{std.studentName}</h3>
                          <p className="text-[10px] text-slate-400 font-mono">{std.studentCode} • {std.deviceId}</p>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-bold text-amber-400 flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        {std.score}
                      </span>
                    </div>

                    {/* Code snippet preview */}
                    {std.currentCodeSnippet && (
                      <div className="p-2 bg-slate-950 rounded-xl border border-slate-800/80 font-mono text-[10px] text-emerald-400 overflow-x-auto max-h-20 dir-ltr">
                        <pre>{std.currentCodeSnippet}</pre>
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-xs">
                      <button
                        onClick={() => handleToggleVoiceStudent(std.studentName, std.deviceId)}
                        className={`px-2.5 py-1 rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer ${
                          isVoice ? 'bg-rose-600 text-white animate-pulse' : 'bg-slate-800 hover:bg-slate-700 text-purple-300'
                        }`}
                      >
                        <Mic size={12} />
                        <span>{isVoice ? 'إنهاء التحدث' : 'تحدث صوتي'}</span>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleAwardPoints(std.studentId, 10)}
                          className="px-2 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[10px] font-bold rounded-lg border border-amber-500/40 cursor-pointer"
                        >
                          +10 نقاط
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. DEVICES NODE */}
        {activeNode === 'DEVICES' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Monitor className="w-5 h-5 text-purple-400" />
                <h2 className="text-sm font-black text-white">إدارة وإحصائيات أجهزة المعمل الحية</h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl text-center">
                <p className="text-xs text-slate-400">إجمالي الأجهزة</p>
                <p className="text-2xl font-black text-white mt-1">24</p>
              </div>
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl text-center">
                <p className="text-xs text-slate-400">الأجهزة المتصلة بالحصة</p>
                <p className="text-2xl font-black text-emerald-400 mt-1">{students.length}</p>
              </div>
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl text-center">
                <p className="text-xs text-slate-400">معدل نقل البيانات (WebRTC)</p>
                <p className="text-2xl font-black text-purple-400 mt-1">60 FPS</p>
              </div>
            </div>
          </div>
        )}

        {/* 3. SCREENS NODE */}
        {activeNode === 'SCREENS' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Cast className="w-5 h-5 text-purple-400" />
                <h2 className="text-sm font-black text-white">مراقب وبث الشاشات التفاعلي (Screen Wall Grid)</h2>
              </div>
              <button 
                onClick={() => setIsScreenBroadcasting(!isScreenBroadcasting)}
                className={`px-4 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer ${
                  isScreenBroadcasting ? 'bg-rose-600 text-white' : 'bg-purple-600 hover:bg-purple-500 text-white'
                }`}
              >
                <Cast size={14} />
                <span>{isScreenBroadcasting ? 'إيقاف البث' : 'بث شاشة المعلم للطلاب'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {students.map(std => (
                <div key={std.studentId} className="p-3 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>{std.studentName}</span>
                    <span className="font-mono text-[10px] text-slate-400">{std.deviceId}</span>
                  </div>
                  <div className="h-32 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-center font-mono text-[10px] text-emerald-400 p-2 overflow-hidden">
                    <pre>{std.currentCodeSnippet || '// لا يوجد كود حالياً'}</pre>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. AUDIO NODE */}
        {activeNode === 'AUDIO' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Mic className="w-5 h-5 text-purple-400" />
                <h2 className="text-sm font-black text-white">إدارة القنوات الصوتية وتحدث المعمل</h2>
              </div>
            </div>

            <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
              <h3 className="text-xs font-black text-white">مكبر الصوت والبث العام</h3>
              <p className="text-xs text-slate-400">قم بتفعيل الصوت للتحدث مع جميع أجهزة المتدربين عبر السماعات المباشرة.</p>
              <button
                onClick={handleToggleAudioBroadcast}
                className={`px-5 py-2.5 rounded-xl font-black text-xs flex items-center gap-2 cursor-pointer ${
                  isAudioBroadcasting ? 'bg-rose-600 text-white animate-pulse' : 'bg-purple-600 hover:bg-purple-500 text-white'
                }`}
              >
                <Volume2 size={16} />
                <span>{isAudioBroadcasting ? 'إيقاف البث الصوتي المباشر' : 'بدء البث الصوتي المباشر'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 5. ATTENDANCE NODE */}
        {activeNode === 'ATTENDANCE' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-purple-400" />
                <h2 className="text-sm font-black text-white">سجل الحضور اللحظي بالحصة</h2>
              </div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-3">
              {students.map(s => (
                <div key={s.studentId} className="flex items-center justify-between p-2 bg-slate-950 rounded-xl text-xs font-bold border border-slate-800">
                  <span>{s.studentName} ({s.studentCode})</span>
                  <span className={`px-2 py-0.5 rounded-md ${s.attendanceStatus === 'PRESENT' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-300'}`}>
                    {s.attendanceStatus === 'PRESENT' ? 'حاضر' : 'متأخر'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. INTERACTION NODE */}
        {activeNode === 'INTERACTION' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-purple-400" />
                <h2 className="text-sm font-black text-white">طابور طلبات المساعدة والتفاعل المباشر ({helpRequests.length})</h2>
              </div>
            </div>

            {helpRequests.length === 0 ? (
              <p className="text-xs text-slate-400">لا توجد طلبات مساعدة معلقة حالياً.</p>
            ) : (
              <div className="space-y-2">
                {helpRequests.map(req => (
                  <div key={req.id} className="p-4 bg-rose-950/30 border border-rose-500/50 rounded-2xl flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-black text-white">{req.studentName} ({req.deviceId})</h4>
                      <p className="text-[11px] text-rose-300 mt-0.5">{req.note || 'طلب رفع اليد والمساعدة بالمعمل'}</p>
                      <span className="text-[10px] text-slate-400">{req.requestedAt}</span>
                    </div>
                    <button
                      onClick={() => handleResolveHelp(req.id)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl cursor-pointer"
                    >
                      حل المشكلة
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 7. QUESTIONS NODE */}
        {activeNode === 'QUESTIONS' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <QIcon className="w-5 h-5 text-purple-400" />
                <h2 className="text-sm font-black text-white">طابور أسئلة الطلاب وحوار الحصة</h2>
              </div>
            </div>

            <div className="space-y-3">
              {questionsQueue.map(q => (
                <div key={q.id} className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-purple-300">{q.studentName}</span>
                    <span className="text-[10px] text-slate-400">{q.time}</span>
                  </div>
                  <p className="text-xs text-slate-200">{q.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 8. KAHOOT NODE */}
        {activeNode === 'KAHOOT' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                <h2 className="text-sm font-black text-white">تحدي السرعة اللحظي - Kahoot Arena</h2>
              </div>
              <button
                onClick={handleStartSpeedChallenge}
                className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black rounded-xl shadow-lg cursor-pointer"
              >
                إطلاق التحدي المباشر (15 ثانية)
              </button>
            </div>

            <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl space-y-4 text-center">
              <h3 className="text-sm font-black text-white">{challengeQuestion.title}</h3>
              <div className="grid grid-cols-2 gap-3 max-w-lg mx-auto">
                {challengeQuestion.options.map((opt, idx) => (
                  <div key={idx} className={`p-3 rounded-xl border text-xs font-bold ${idx === challengeQuestion.correctIndex ? 'bg-emerald-950 border-emerald-500 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-300'}`}>
                    {opt}
                  </div>
                ))}
              </div>
              {isChallengeActive && (
                <div className="text-2xl font-mono font-black text-amber-400 animate-pulse">
                  ⏱️ المتبقي: {challengeTimer} ثانية
                </div>
              )}
            </div>
          </div>
        )}

        {/* 9. HOMEWORK NODE */}
        {activeNode === 'HOMEWORK' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-purple-400" />
                <h2 className="text-sm font-black text-white">الواجبات والتكليفات البرمجية</h2>
              </div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
              <h3 className="text-xs font-black text-white">التكليف الحالي الحقيقي:</h3>
              <p className="text-xs text-slate-300">{activeTaskPrompt}</p>
            </div>
          </div>
        )}

        {/* 10. EXAM NODE */}
        {activeNode === 'EXAM' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-amber-400" />
                <h2 className="text-sm font-black text-white">وضع الاختبار العملي وتوثيق التسجيلات</h2>
              </div>
              <button
                onClick={handleToggleExamMode}
                className={`px-4 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer ${
                  isExamModeActive ? 'bg-rose-600 text-white' : 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black'
                }`}
              >
                <Lock size={14} />
                <span>{isExamModeActive ? 'إيقاف وضع الاختبار' : 'بدء الاختبار العملي الرسمي'}</span>
              </button>
            </div>

            <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-3">
              <h3 className="text-xs font-black text-white">سياسات الاختبار الفعالة:</h3>
              <ul className="text-xs text-slate-300 space-y-1 list-disc list-inside">
                <li>قفل متصفحات أجهزة المعمل تماماً ومنع التبديل</li>
                <li>تفعيل التوثيق بالفيديو لتسجيل شاشات الطلاب بالسحابة</li>
                <li>إيقاف مساعد الذكاء الاصطناعي الخارجي أثناء الاختبار</li>
              </ul>
            </div>
          </div>
        )}

        {/* 11. POINTS NODE */}
        {activeNode === 'POINTS' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-400" />
                <h2 className="text-sm font-black text-white">لوحة التميز والنقاط اللحظية</h2>
              </div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
              {students.sort((a,b) => b.score - a.score).map((s, idx) => (
                <div key={s.studentId} className="flex items-center justify-between p-2.5 bg-slate-950 rounded-xl border border-slate-800 text-xs font-bold">
                  <div className="flex items-center gap-3">
                    <span className="w-5 text-center font-mono text-amber-400">#{idx + 1}</span>
                    <span>{s.studentName}</span>
                  </div>
                  <span className="font-mono text-amber-300">{s.score} نقطة</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 12. AI ASSISTANT NODE (NAGAH AI TEACHING & CLASSROOM INTELLIGENCE ENGINE) */}
        {activeNode === 'AI_ASSISTANT' && (
          <div className="space-y-5">
            {/* Header & Sub-Navigation */}
            <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-800 pb-3 gap-3">
              <div className="flex items-center gap-2">
                <Bot className="w-6 h-6 text-purple-400 animate-pulse" />
                <div>
                  <h2 className="text-sm font-black text-white">المساعد الذكي للتدريب (Nagah AI Classroom Copilot Engine)</h2>
                  <p className="text-[11px] text-slate-400">محرك الذكاء الاصطناعي المباشر للتوجيه التدريسي، التصحيح، التقييم، وتصميم الأنشطة</p>
                </div>
              </div>

              {/* Console Tabs */}
              <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 overflow-x-auto">
                {[
                  { id: 'CO_TRAINER', label: 'المساعد المباشر' },
                  { id: 'QUESTION_GEN', label: 'توليد الأسئلة' },
                  { id: 'CODE_REVIEW', label: 'مراجعة وتقييم الكود' },
                  { id: 'INTERVENTION', label: 'التدخل المبكر' },
                  { id: 'SUMMARY', label: 'ملخص الحصة' },
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setAiConsoleTab(tab.id as any)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                      aiConsoleTab === tab.id
                        ? 'bg-purple-600 text-white shadow-md'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* TAB 1: CO-TRAINER & NEXT ACTION */}
            {aiConsoleTab === 'CO_TRAINER' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Left: Co-Trainer Chat & Prompts */}
                <div className="md:col-span-2 space-y-4">
                  <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-3">
                    <h3 className="text-xs font-black text-purple-300 flex items-center gap-2">
                      <Sparkles className="w-4 h-4" />
                      استشارة المساعد الذكي للمعلم (Co-Trainer)
                    </h3>
                    
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={coTrainerQuery}
                        onChange={e => setCoTrainerQuery(e.target.value)}
                        placeholder="أدخل سؤالك أو طلبك للذكاء الاصطناعي..."
                        className="flex-1 p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 outline-none"
                      />
                      <button
                        onClick={() => handleCoTrainerAsk()}
                        disabled={aiLoading}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl cursor-pointer"
                      >
                        {aiLoading ? 'جاري التحليل...' : 'إرسال'}
                      </button>
                    </div>

                    {/* Quick Suggestions */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {[
                        'اشرح لي مفهوم التكرار بأسلوب مبسط',
                        'اقترح سؤالاً مفاهيمياً سريعاً',
                        'حدد الطلاب المحتاجين لمساعدة',
                        'ما هو أفضل إجراء تدريسي قادم؟',
                      ].map((sug, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            setCoTrainerQuery(sug);
                            handleCoTrainerAsk(sug);
                          }}
                          className="px-2.5 py-1 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-[10px] text-slate-300 font-bold transition cursor-pointer"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>

                    {/* Answer Display */}
                    {coTrainerAnswer && (
                      <div className="p-3.5 bg-slate-950 border border-purple-500/30 rounded-xl space-y-2">
                        <span className="text-[10px] font-bold text-purple-400">إجابة Co-Trainer:</span>
                        <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">{coTrainerAnswer}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Next Best Teaching Action Card */}
                <div className="space-y-4">
                  <div className="p-4 bg-gradient-to-b from-purple-950/40 to-slate-900 border border-purple-500/40 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                        <Zap className="w-4 h-4 fill-amber-300" />
                        الإجراء التدريسي الأفضل قادماً
                      </h3>
                      <button
                        onClick={handleRecommendNextAction}
                        disabled={aiLoading}
                        className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[10px] rounded-lg cursor-pointer"
                      >
                        تحليل الحصة
                      </button>
                    </div>

                    {nextActionRec ? (
                      <div className="space-y-2 text-xs">
                        <div className="p-2.5 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1">
                          <span className="text-[10px] font-bold text-purple-300">الإجراء المقترح:</span>
                          <p className="font-bold text-white">{nextActionRec.suggestedActionTitle}</p>
                          <p className="text-[11px] text-slate-300">{nextActionRec.reasoning}</p>
                        </div>
                        <div className="p-2.5 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1">
                          <span className="text-[10px] font-bold text-slate-400">النتيجة المتوقعة:</span>
                          <p className="text-[11px] text-emerald-300">{nextActionRec.expectedImpact}</p>
                        </div>
                        <button
                          onClick={() => {
                            if (nextActionRec.actionType === 'START_KAHOOT_QUIZ') {
                              setActiveNode('KAHOOT');
                            } else if (nextActionRec.actionType === 'SPIN_STUDENT_WHEEL') {
                              setActiveNode('STUDENTS');
                            } else {
                              showToastNotification(`تم اعتماد الإجراء: ${nextActionRec.suggestedActionTitle}`);
                            }
                          }}
                          className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl cursor-pointer"
                        >
                          تطبيق الإجراء الآن
                        </button>
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-400 text-center py-4">انقر على "تحليل الحصة" لاستخراج الإجراء التدريسي الأنسب بناءً على استجابات المعمل.</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: QUESTION & KAHOOT GENERATOR */}
            {aiConsoleTab === 'QUESTION_GEN' && (
              <div className="space-y-4">
                <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-3">
                  <h3 className="text-xs font-black text-white flex items-center gap-2">
                    <QIcon className="w-4 h-4 text-purple-400" />
                    توليد الأسئلة المتدرجة وتحديات الكاهوت الذكية
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={questionTopicInput}
                      onChange={e => setQuestionTopicInput(e.target.value)}
                      placeholder="موضوع السؤال..."
                      className="p-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 outline-none"
                    />
                    <select
                      value={questionDiffLevel}
                      onChange={e => setQuestionDiffLevel(e.target.value as any)}
                      className="p-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-purple-300 font-bold outline-none cursor-pointer"
                    >
                      <option value="FOUNDATION">مستوى التأسيس (Foundation)</option>
                      <option value="STANDARD">المستوى القياسي (Standard)</option>
                      <option value="ADVANCED">مستوى التحدي (Advanced)</option>
                    </select>
                    <button
                      onClick={handleGenerateQuestionsAI}
                      disabled={aiLoading}
                      className="py-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl cursor-pointer"
                    >
                      {aiLoading ? 'جاري توليد الأسئلة...' : 'توليد الأسئلة الآن'}
                    </button>
                  </div>
                </div>

                {/* Questions Output */}
                {generatedQuestionsList.length > 0 && (
                  <div className="space-y-3">
                    {generatedQuestionsList.map((q, idx) => (
                      <div key={idx} className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-purple-300">سؤال #{idx + 1} ({q.difficulty || questionDiffLevel})</span>
                          <button
                            onClick={() => handlePublishQuestionToKahoot(q)}
                            className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] rounded-lg cursor-pointer"
                          >
                            🚀 نشر إلى مسابقة Kahoot
                          </button>
                        </div>
                        <p className="text-xs font-bold text-white">{q.questionText}</p>
                        {q.options && (
                          <div className="grid grid-cols-2 gap-2 pt-1">
                            {q.options.map((opt: string, oIdx: number) => (
                              <div
                                key={oIdx}
                                className={`p-2 rounded-xl border text-[11px] font-bold ${
                                  oIdx === q.correctIndex ? 'bg-emerald-950/60 border-emerald-500/80 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-300'
                                }`}
                              >
                                {opt}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: CODE REVIEW & GRADER */}
            {aiConsoleTab === 'CODE_REVIEW' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Left: Code Input */}
                <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-3">
                  <h3 className="text-xs font-black text-white flex items-center gap-2">
                    <Code className="w-4 h-4 text-purple-400" />
                    كود الطالب المراد مراجعته وتصحيحه
                  </h3>
                  <textarea
                    value={reviewCodeInput}
                    onChange={e => setReviewCodeInput(e.target.value)}
                    rows={8}
                    className="w-full p-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-emerald-300 outline-none"
                  />
                  <button
                    onClick={handleReviewAndGradeCode}
                    disabled={aiLoading}
                    className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl cursor-pointer"
                  >
                    {aiLoading ? 'جاري الفحص والتقييم بالذكاء الاصطناعي...' : 'تشغيل الفحص والتقييم الذكي'}
                  </button>
                </div>

                {/* Right: Review & Grade Output */}
                <div className="space-y-3">
                  {codeReviewResult && (
                    <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-purple-300">نتيجة المراجعة البرمجية</span>
                        <span className="text-emerald-400 font-mono">درجة الجودة: {codeReviewResult.qualityScore || 90}%</span>
                      </div>
                      <p className="text-xs text-slate-300">{codeReviewResult.overallFeedback}</p>
                      {codeReviewResult.misconceptions?.length > 0 && (
                        <div className="p-2 bg-rose-950/40 border border-rose-500/40 rounded-xl text-[11px] text-rose-300">
                          ⚠️ المفاهيم الخاطئة: {codeReviewResult.misconceptions.join(', ')}
                        </div>
                      )}
                    </div>
                  )}

                  {gradeResultData && (
                    <div className="p-4 bg-slate-900 border border-purple-500/40 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-amber-300">الدرجة المقترحة</span>
                        <span className="text-lg font-black font-mono text-amber-400">{gradeResultData.awardedPoints} / {gradeResultData.maxPoints}</span>
                      </div>
                      <p className="text-[11px] text-slate-300">{gradeResultData.feedbackForStudent}</p>
                      <button
                        onClick={() => showToastNotification(`تم اعتماد درجة الطالب (${gradeResultData.awardedPoints} نقطة)`)}
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl cursor-pointer"
                      >
                        اعتماد الدرجة في سجل الطلاب
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: EARLY INTERVENTION */}
            {aiConsoleTab === 'INTERVENTION' && (
              <div className="space-y-4">
                <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-3">
                  <h3 className="text-xs font-black text-white flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-400" />
                    خطة التدخل المبكر والدعم الفردي للطلاب
                  </h3>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 shrink-0">اختر الطالب:</span>
                    <select
                      value={selectedInterventionStudent}
                      onChange={e => handleFetchStudentIntervention(e.target.value)}
                      className="p-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-purple-300 font-bold outline-none cursor-pointer flex-1"
                    >
                      {students.map(s => (
                        <option key={s.studentId} value={s.studentId}>
                          {s.studentName} ({s.studentCode})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Intervention Plan Output */}
                {interventionPlanData && (
                  <div className="p-5 bg-slate-900 border border-purple-500/40 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <h4 className="text-xs font-black text-amber-300">خطة التدخل المصممة لـ {interventionPlanData.studentName || 'الطالب'}</h4>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        interventionPlanData.urgencyLevel === 'HIGH' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                      }`}>
                        مستوى الحاجة: {interventionPlanData.urgencyLevel}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-xs">
                      {interventionPlanData.interventionSteps?.map((step: any, idx: number) => (
                        <div key={idx} className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                          <span className="text-[10px] font-mono text-purple-400">خطوة #{idx + 1}</span>
                          <p className="font-bold text-white text-[11px]">{step.title}</p>
                          <p className="text-[10px] text-slate-400">{step.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 5: CLASSROOM SUMMARY */}
            {aiConsoleTab === 'SUMMARY' && (
              <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h3 className="text-xs font-black text-white flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    تقرير ملخص الحصة النهائي
                  </h3>
                  <button
                    onClick={handleGenerateClassroomSummary}
                    disabled={aiLoading}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl cursor-pointer"
                  >
                    {aiLoading ? 'جاري إنشاء الملخص...' : 'إنشاء ملخص الحصة الآن'}
                  </button>
                </div>

                {sessionSummaryReportData ? (
                  <div className="space-y-3 text-xs">
                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                      <span className="text-[10px] font-bold text-purple-300">أبرز المفاهيم المغطاة:</span>
                      <p className="text-slate-200 mt-1">{sessionSummaryReportData.topicsCovered?.join(' • ')}</p>
                    </div>
                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                      <span className="text-[10px] font-bold text-emerald-300">نسبة الاستيعاب والانجاز:</span>
                      <p className="text-slate-200 mt-1">{sessionSummaryReportData.understandingRate}% من الطلاب حققوا المخرجات التدريبية المطلوبة.</p>
                    </div>
                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                      <span className="text-[10px] font-bold text-amber-300">التوصيات للحصة القادمة:</span>
                      <p className="text-slate-200 mt-1">{sessionSummaryReportData.nextSessionRecommendations?.join(' • ')}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 text-center py-6">انقر على "إنشاء ملخص الحصة الآن" لتجميع الأنشطة، الأكواد، والنقاط في تقرير واحد ختامي.</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* 13. MONITORING NODE */}
        {activeNode === 'MONITORING' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Eye className="w-5 h-5 text-purple-400" />
                <h2 className="text-sm font-black text-white">نظام المراقبة الحية وتنبيهات الأنشطة</h2>
              </div>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2">
              <p className="text-xs text-emerald-400 font-bold">✓ جميع شاشات المعمل تعمل ضمن البيئة المسموحة بدون تطبيقات مخالفة.</p>
            </div>
          </div>
        )}

        {/* 14. CONTROL NODE */}
        {activeNode === 'CONTROL' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <MousePointer className="w-5 h-5 text-purple-400" />
                <h2 className="text-sm font-black text-white">التحكم عن بُعد عبر WebRTC DataChannel</h2>
              </div>
            </div>

            {selectedStudentForInspection ? (
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-3">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>التحكم المباشر بجهاز: {selectedStudentForInspection.studentName} ({selectedStudentForInspection.deviceId})</span>
                  <span className="font-mono text-emerald-400">DataChannel Open • 60 FPS</span>
                </div>
                <div className="h-44 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-center text-slate-400 font-mono text-xs">
                  [شاشة التحكم عن بعد التفاعلية - الماوس والكيبورد]
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">يرجى اختيار طالب للتحكم بجهازه عن بعد.</p>
            )}
          </div>
        )}

        {/* 15. SESSION_END NODE */}
        {activeNode === 'SESSION_END' && (
          <div className="space-y-4 text-center py-6">
            <LogOut className="w-12 h-12 text-rose-500 mx-auto animate-bounce" />
            <h2 className="text-base font-black text-white">إغلاق وتوثيق الحصة الدراسية</h2>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              عند إنهاء الحصة يتم إغلاق القنوات الصوتية وشاشات المراقبة وتوثيق درجات الحضور والتقاطات الشاشة في السحابة.
            </p>
            <button
              onClick={handleEndClassroomSession}
              className="px-6 py-2.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-black rounded-xl shadow-lg cursor-pointer"
            >
              إنهاء الحصة الآن وتصدير التقرير
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
