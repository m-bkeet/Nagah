import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { HomeworkSubmission, HomeworkArchiveNote, AssignmentTask, Course, Group, Trainee, KahootQuestion, KahootQuizGame } from '../types';
import { 
  CheckSquare, Search, Calendar, FileText, CheckCircle2, 
  X, Eye, BookOpen, User, Image as ImageIcon, MessageSquare, Star, Edit, Save,
  Plus, Sparkles, Clock, AlertTriangle, Download, Send, Mic, Play, Trash2,
  Award, TrendingUp, BarChart3, Filter, Code2, Link as LinkIcon, Paperclip, Check,
  Share2, Printer, Upload, HelpCircle, Layers, Zap, Copy, Camera, Trophy
} from 'lucide-react';
import { useCenter } from '../context/CenterContext';
import confetti from 'canvas-confetti';
import { KahootGameModal } from '../components/homeworks/KahootGameModal';
import { PrintAssignmentModal } from '../components/homeworks/PrintAssignmentModal';
import { SmartGroupDispatchModal } from '../components/homeworks/SmartGroupDispatchModal';
import { KahootStudio } from '../components/kahoot/KahootStudio';
import { NagahCupLeaderboardPanel } from '../components/kahoot/NagahCupLeaderboardPanel';
import { AIHomeworkScannerModal } from '../components/AIHomeworkScannerModal';
import { GRADE4_ICT_TERM1_BANK } from '../data/grade4IctTerm1';
import { PREP1_ICT_TERM1_BANK } from '../data/prep1IctTerm1';
import { getPublicBaseUrl } from '../utils/urlHelper';
import { getStaffAuthHeaders } from '../utils/authHeaders';
import { downloadSingleSheetExcel } from '../utils/excelHelper';

export const HomeworksView: React.FC = () => {
  const { 
    showToast, 
    activeBranchId,
    courses: ctxCourses,
    groups: ctxGroups,
    trainees: ctxTrainees
  } = useCenter();
  const [activeTab, setActiveTab] = useState<'submissions' | 'create_task' | 'tasks_list' | 'analytics'>('tasks_list');
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  // Primary Data - Initialized from unified context for 0ms instant display
  const [homeworks, setHomeworks] = useState<HomeworkSubmission[]>([]);
  const [homeworkArchiveNotes, setHomeworkArchiveNotes] = useState<HomeworkArchiveNote[]>([]);
  const [assignments, setAssignments] = useState<AssignmentTask[]>([]);
  const [courses, setCourses] = useState<Course[]>(() => ctxCourses || []);
  const [groups, setGroups] = useState<Group[]>(() => ctxGroups || []);
  const [trainees, setTrainees] = useState<Trainee[]>(() => ctxTrainees || []);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (ctxCourses && ctxCourses.length > 0) setCourses(ctxCourses);
  }, [ctxCourses]);

  useEffect(() => {
    if (ctxGroups && ctxGroups.length > 0) setGroups(ctxGroups);
  }, [ctxGroups]);

  useEffect(() => {
    if (ctxTrainees && ctxTrainees.length > 0) setTrainees(ctxTrainees);
  }, [ctxTrainees]);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Selected Submission Modal
  const [selectedSubmission, setSelectedSubmission] = useState<HomeworkSubmission | null>(null);
  const [isEditingReport, setIsEditingReport] = useState(false);
  const [editForm, setEditForm] = useState({
    grade: 0,
    trainerNotes: '',
    generalFeedback: '',
    stars: 0,
    audioFeedbackUrl: '',
    bonusPoints: 0
  });

  // Batch Grading State
  const [selectedSubmissionIds, setSelectedSubmissionIds] = useState<string[]>([]);
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [batchForm, setBatchForm] = useState({
    grade: 100,
    trainerNotes: 'عمل ممتاز وتم التقييم الجماعي بنجاح.',
    generalFeedback: 'إجابة مكتملة ومطابقة للمطلوب.',
    bonusPoints: 5
  });

  // ----------------------------------------------------
  // Assignment Creator State & Modes
  // ----------------------------------------------------
  const [creatorMode, setCreatorMode] = useState<'ai_ministry' | 'standard' | 'code'>('ai_ministry');

  // AI Scanner & Ministry Evaluation State
  const [aiInputMode, setAiInputMode] = useState<'image' | 'text'>('image');
  const [aiUploadedImage, setAiUploadedImage] = useState<string | null>(null);
  const [aiImageFileName, setAiImageFileName] = useState<string | null>(null);
  const [aiTopic, setAiTopic] = useState('');
  const [aiGrade, setAiGrade] = useState('الصف الرابع الابتدائي');
  const [aiQuestionCount, setAiQuestionCount] = useState(15);
  const [aiDifficulty, setAiDifficulty] = useState('متوسط');
  const [aiTimeLimit, setAiTimeLimit] = useState(20);
  const [isGeneratingAiQuiz, setIsGeneratingAiQuiz] = useState(false);

  // Page Range & Granular Control (for multi-page ministry evaluations & textbooks)
  const [isPageRangeEnabled, setIsPageRangeEnabled] = useState(true);
  const [aiPageStart, setAiPageStart] = useState<number>(1);
  const [aiPageEnd, setAiPageEnd] = useState<number>(15);
  const [aiSpecificInstructions, setAiSpecificInstructions] = useState('');

  // Editable Questions Generated by AI or Added Manually
  const [interactiveQuestions, setInteractiveQuestions] = useState<KahootQuestion[]>([]);
  const questionsReviewRef = useRef<HTMLDivElement>(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);

  // Standard Task Form Fields
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    courseId: '',
    groupId: '',
    targetGroupIds: [] as string[],
    isCupCompetition: false,
    cupTitle: '',
    cupDurationDays: 3,
    gradeLevel: 'الصف الرابع الابتدائي',
    totalMarks: 100,
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16),
    scheduledAt: '',
    gradingMode: 'ai' as 'ai' | 'answer_keys' | 'manual',
    answerKeysInput: '',
    preventLateSubmission: true,
    evaluationSource: 'تقييم وزارة التربية والتعليم',
    codeTemplate: 'def solution():\n    # اكتب كود الحل هنا\n    pass',
    programmingLanguage: 'python',
    attachments: [] as { id: string; name: string; url: string; type: 'image' | 'pdf' | 'link' }[],
    testCases: [] as { input: string; expectedOutput: string; description: string; points: number }[]
  });

  const [reportAssignment, setReportAssignment] = useState<AssignmentTask | null>(null);
  const [reportStatusFilter, setReportStatusFilter] = useState<'all' | 'submitted' | 'pending'>('all');

  const [isGeneratingTestCases, setIsGeneratingTestCases] = useState(false);
  const [isCreatingTask, setIsCreatingTask] = useState(false);

  // Audio Recording State for Feedback
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [audioBlobUrl, setAudioBlobUrl] = useState<string | null>(null);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);

  // Active Modals for Kahoot Play, Print, Dispatch, and Studio
  const [activeKahootModalAssignment, setActiveKahootModalAssignment] = useState<AssignmentTask | null>(null);
  const [activePrintModalAssignment, setActivePrintModalAssignment] = useState<AssignmentTask | null>(null);
  const [dispatchAssignment, setDispatchAssignment] = useState<AssignmentTask | null>(null);
  const [confirmDeleteAssignmentId, setConfirmDeleteAssignmentId] = useState<string | null>(null);
  const [isLiveKahootStudioOpen, setIsLiveKahootStudioOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, [activeBranchId]);

  const loadData = async () => {
    try {
      const headers = getStaffAuthHeaders(false);
      const [hwRes, archiveRes, assignRes] = await Promise.all([
        fetch('/api/homeworks', { headers }).then(r => r.json()).catch(() => []),
        fetch('/api/homeworks/archive-notes', { headers }).then(r => r.json()).catch(() => []),
        api.getAssignments(activeBranchId !== 'all' ? { branchId: activeBranchId } : undefined).catch(() => [])
      ]);

      setHomeworks(Array.isArray(hwRes) ? hwRes : []);
      setHomeworkArchiveNotes(Array.isArray(archiveRes) ? archiveRes : []);
      setAssignments(Array.isArray(assignRes) ? assignRes : []);
    } catch (err) {
      console.error(err);
      showToast('فشل تحميل بيانات الواجبات والتكاليف', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedSubmission) {
      setEditForm({
        grade: selectedSubmission.grade || 0,
        trainerNotes: selectedSubmission.trainerNotes || '',
        generalFeedback: selectedSubmission.generalFeedback || '',
        stars: selectedSubmission.stars || 0,
        audioFeedbackUrl: selectedSubmission.audioFeedbackUrl || '',
        bonusPoints: 0
      });
      setIsEditingReport(false);
      setAudioBlobUrl(selectedSubmission.audioFeedbackUrl || null);
    }
  }, [selectedSubmission]);

  // Audio Recording Handlers
  const startRecordingAudio = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioBlobUrl(url);
        setEditForm(prev => ({ ...prev, audioFeedbackUrl: url }));
        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start();
      setMediaRecorder(recorder);
      setIsRecordingAudio(true);
      showToast('جاري تسجيل الملاحظة الصوتية...', 'info');
    } catch (err) {
      console.error(err);
      showToast('يرجى السماح بصلاحية الميكروفون للتسجيل', 'error');
    }
  };

  const stopRecordingAudio = () => {
    if (mediaRecorder && isRecordingAudio) {
      mediaRecorder.stop();
      setIsRecordingAudio(false);
      showToast('تم حفظ التسجيل الصوتي المباشر 🎙️', 'success');
    }
  };

  // Image Upload Handler for Ministry Paper / Book Page
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAiImageFileName(file.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      setAiUploadedImage(evt.target?.result as string);
      showToast('تمت قراءة صورة ورقة التقييم بنجاح! جاهز للتوليد بالذكاء الاصطناعي 📸', 'success');
    };
    reader.readAsDataURL(file);
  };

  // AI Quiz Generator Call for Ministry Assessments & Book Pages
  const handleGenerateAiKahootQuiz = async () => {
    if (!aiUploadedImage && !aiTopic.trim()) {
      showToast('يرجى رفع صورة ورقة تقييم الوزارة أو كتابة عنوان التقييم/الدرس أولاً', 'error');
      return;
    }

    const selectedCourse = courses.find(c => c.id === taskForm.courseId);
    const courseName = selectedCourse?.name || 'المنهج الدراسي المعتمد';

    setIsGeneratingAiQuiz(true);
    try {
      const res = await api.generateKahootQuiz({
        topic: aiTopic.trim() || `تقييم مادة ${courseName} الأسبوعي`,
        grade: aiGrade,
        subject: courseName,
        questionCount: aiQuestionCount,
        difficulty: aiDifficulty,
        image: aiUploadedImage || undefined,
        pageStart: isPageRangeEnabled ? aiPageStart : undefined,
        pageEnd: isPageRangeEnabled ? aiPageEnd : undefined,
        specificInstructions: aiSpecificInstructions.trim() || undefined
      });

      if (res.success && res.kahootGame) {
        const game = res.kahootGame;
        const normalizedQuestions: KahootQuestion[] = (game.questions || []).map((q: any, i: number) => ({
          id: q.id || `kq-${i + 1}`,
          type: q.type || 'mcq',
          question: q.question || '',
          options: Array.isArray(q.options) ? q.options : ['خيار 1', 'خيار 2', 'خيار 3', 'خيار 4'],
          correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
          timeLimit: q.timeLimit || aiTimeLimit,
          explanation: q.explanation || '',
          emojiOrTheme: q.emojiOrTheme || '🎯',
          category: q.category || courseName
        }));

        setInteractiveQuestions(normalizedQuestions);

        // Auto-fill assignment title & description if blank
        if (!taskForm.title) {
          const pageRangeText = isPageRangeEnabled ? ` (الصفحات ${aiPageStart}-${aiPageEnd})` : '';
          setTaskForm(prev => ({
            ...prev,
            title: game.title || `تحدي كاهوت: ${aiTopic || courseName}${pageRangeText}`,
            description: game.description || `مسابقة تفاعلية أسبوعية بأسلوب كاهوت لمادة ${courseName}`
          }));
        }

        showToast(`تم استخراج وتوليد (${normalizedQuestions.length}) أسئلة تفاعلية بنجاح! يمكنك الآن مراجعتها أو معاينتها كطالب ⚡`, 'success');
        confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });

        // Smooth scroll to questions review section so teacher can review before publishing
        setTimeout(() => {
          questionsReviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 200);
      } else {
        showToast('لم نتمكن من توليد الأسئلة، يرجى إعادة المحاولة', 'error');
      }
    } catch (err: any) {
      console.error(err);
      showToast('تعذر الاتصال بخدمة الذكاء الاصطناعي', 'error');
    } finally {
      setIsGeneratingAiQuiz(false);
    }
  };

  // Add a new question manually
  const handleAddNewQuestion = () => {
    const newQ: KahootQuestion = {
      id: `manual-q-${Date.now()}`,
      type: 'mcq',
      question: 'اكتب نص السؤال الجديد هنا...',
      options: ['الخيار أ', 'الخيار ب', 'الخيار ج', 'الخيار د'],
      correctIndex: 0,
      timeLimit: aiTimeLimit,
      explanation: 'شرح وتفسير الإجابة الصحيحة'
    };
    setInteractiveQuestions(prev => [...prev, newQ]);
    showToast('تمت إضافة سؤال جديد للمسابقة', 'info');
  };

  const handleUpdateQuestion = (index: number, updated: Partial<KahootQuestion>) => {
    setInteractiveQuestions(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], ...updated };
      return copy;
    });
  };

  const handleDeleteQuestion = (index: number) => {
    setInteractiveQuestions(prev => prev.filter((_, i) => i !== index));
  };

  // Generate Test Cases with AI (For Code Assignments)
  const handleGenerateTestCases = async () => {
    if (!taskForm.title || !taskForm.description) {
      showToast('يرجى كتابة عنوان التكليف والوصف أولاً لإنشاء اختبارات الحالات بالذكاء الاصطناعي', 'error');
      return;
    }

    setIsGeneratingTestCases(true);
    try {
      const selectedCourse = courses.find(c => c.id === taskForm.courseId);
      const res = await api.generateTestCases({
        title: taskForm.title,
        description: taskForm.description,
        programmingLanguage: taskForm.programmingLanguage,
        courseName: selectedCourse?.name
      });

      if (res.success && Array.isArray(res.testCases)) {
        setTaskForm(prev => ({ ...prev, testCases: res.testCases }));
        showToast('تم توليد اختبارات الحالات بنجاح بواسطة AI ✨', 'success');
      }
    } catch (err: any) {
      console.error(err);
      showToast('فشل توليد حالات الاختبار', 'error');
    } finally {
      setIsGeneratingTestCases(false);
    }
  };

  // Create Assignment Task (Interactive Quiz / Standard / Code)
  const handleCreateAssignmentTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title.trim() || !taskForm.courseId) {
      showToast('عنوان الواجب والمادة حقول إجبارية لنشر الواجب', 'error');
      return;
    }

    setIsCreatingTask(true);
    try {
      const selectedCourse = courses.find(c => c.id === taskForm.courseId);
      const selectedGroup = groups.find(g => g.id === taskForm.groupId);

      // Assemble Quiz Game if questions exist
      let quizGame: KahootQuizGame | null = null;
      if (interactiveQuestions.length > 0) {
        quizGame = {
          id: `kahoot-${Date.now()}`,
          title: taskForm.title,
          description: taskForm.description,
          subject: selectedCourse?.name || 'المنهج الدراسي',
          grade: aiGrade,
          timeLimitDefault: aiTimeLimit,
          questions: interactiveQuestions
        };
      }

      const parsedAnswerKeys = taskForm.answerKeysInput
        .split(/[\n،,]+/)
        .map(s => s.trim())
        .filter(Boolean);

      const parsedTargetIds =
        taskForm.targetGroupIds.length > 0
          ? taskForm.targetGroupIds
          : taskForm.groupId
          ? [taskForm.groupId]
          : [];
      const parsedTargetNames = parsedTargetIds
        .map((gid) => groups.find((g) => g.id === gid)?.name)
        .filter((n): n is string => Boolean(n));

      const res = await api.createAssignment({
        ...taskForm,
        courseName: selectedCourse?.name,
        groupName: selectedGroup?.name || (parsedTargetNames.length > 0 ? parsedTargetNames.join(' · ') : undefined),
        targetGroupIds: parsedTargetIds,
        targetGroupNames: parsedTargetNames,
        isCupCompetition: taskForm.isCupCompetition,
        cupTitle: taskForm.isCupCompetition ? (taskForm.cupTitle || taskForm.title) : undefined,
        cupDurationDays: taskForm.isCupCompetition ? taskForm.cupDurationDays : undefined,
        gradeLevel: taskForm.gradeLevel,
        branchId: activeBranchId !== 'all' ? activeBranchId : 'branch-1',
        assignmentType: quizGame ? 'interactive_quiz' : creatorMode === 'code' ? 'code' : 'practical',
        quizGame,
        evaluationSource: taskForm.evaluationSource,
        aiGenerated: interactiveQuestions.length > 0,
        scheduledAt: taskForm.scheduledAt ? new Date(taskForm.scheduledAt).toISOString() : undefined,
        gradingMode: taskForm.gradingMode,
        answerKeys: parsedAnswerKeys
      });

      if (res.success) {
        const isFutureSchedule = Boolean(taskForm.scheduledAt && new Date(taskForm.scheduledAt).getTime() > Date.now());
        showToast(
          isFutureSchedule
            ? `تمت جدولة التكليف للنشر التلقائي في ${new Date(taskForm.scheduledAt).toLocaleString('ar-EG')}`
            : taskForm.isCupCompetition
            ? 'تم إطلاق بطولة كأس النجاح بين المجموعات المختارة بنجاح!'
            : 'تم نشر التكليف التفاعلي بنجاح وإتاحته للطلاب 🚀',
          'success'
        );
        confetti({ particleCount: 70, spread: 80, origin: { y: 0.6 } });
        setAssignments(prev => [res.assignment, ...prev]);

        // Reset form
        setTaskForm({
          title: '',
          description: '',
          courseId: '',
          groupId: '',
          targetGroupIds: [],
          isCupCompetition: false,
          cupTitle: '',
          cupDurationDays: 3,
          gradeLevel: 'الصف الرابع الابتدائي',
          totalMarks: 100,
          dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16),
          scheduledAt: '',
          gradingMode: 'ai',
          answerKeysInput: '',
          preventLateSubmission: true,
          evaluationSource: 'تقييم وزارة التربية والتعليم',
          codeTemplate: 'def solution():\n    # اكتب كود الحل هنا\n    pass',
          programmingLanguage: 'python',
          attachments: [],
          testCases: []
        });
        setInteractiveQuestions([]);
        setAiUploadedImage(null);
        setAiImageFileName(null);
        setAiTopic('');
        setActiveTab('tasks_list');
      }
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'فشل نشر الواجب', 'error');
    } finally {
      setIsCreatingTask(false);
    }
  };

  // Update Submission Report & Manual Feedback
  const handleUpdateReport = async () => {
    if (!selectedSubmission) return;
    try {
      const res = await fetch(`/api/homeworks/${selectedSubmission.id}`, {
        method: 'PUT',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          grade: editForm.grade,
          trainerNotes: editForm.trainerNotes,
          generalFeedback: editForm.generalFeedback,
          stars: editForm.stars,
          audioFeedbackUrl: editForm.audioFeedbackUrl,
          bonusPoints: editForm.bonusPoints
        })
      });
      if (!res.ok) throw new Error('Failed to update report');
      
      const updated = await res.json();
      setHomeworks(prev => prev.map(h => h.id === updated.id ? updated : h));
      setSelectedSubmission(updated);
      setIsEditingReport(false);
      showToast('تم حفظ التقييم والملاحظات الصوتية بنجاح 🎉', 'success');
    } catch (err) {
      console.error(err);
      showToast('فشل في تحديث التقرير', 'error');
    }
  };

  // Batch Grade Submissions
  const handleExecuteBatchGrade = async () => {
    if (selectedSubmissionIds.length === 0) return;
    try {
      const res = await api.batchGradeHomeworks({
        submissionIds: selectedSubmissionIds,
        grade: batchForm.grade,
        trainerNotes: batchForm.trainerNotes,
        generalFeedback: batchForm.generalFeedback,
        bonusPoints: batchForm.bonusPoints
      });

      if (res.success) {
        showToast(res.message, 'success');
        confetti({ particleCount: 70, spread: 80, origin: { y: 0.5 } });
        setSelectedSubmissionIds([]);
        setIsBatchModalOpen(false);
        loadData();
      }
    } catch (err: any) {
      console.error(err);
      showToast('فشل تطبيق التصحيح الجماعي', 'error');
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    try {
      await api.deleteAssignment(id);
      setAssignments(prev => prev.filter(a => a.id !== id));
      setConfirmDeleteAssignmentId(null);
      showToast('تم حذف الواجب بنجاح', 'success');
    } catch (err) {
      showToast('فشل حذف الواجب', 'error');
    }
  };

  // Smart Linked Group & Parent Dispatch Modal
  const handleShareAssignmentOnWhatsApp = (assignment: AssignmentTask) => {
    setDispatchAssignment(assignment);
  };

  // Copy Direct Link to Clipboard
  const handleCopyAssignmentLink = (assignment: AssignmentTask) => {
    const origin = getPublicBaseUrl();
    const directLink = `${origin}/#student-portal?task=${assignment.id}`;
    navigator.clipboard.writeText(directLink);
    showToast('تم نسخ رابط التكليف للحافظة بنجاح 📋', 'success');
  };

  // Filtering Submissions
  const filteredHomeworks = (homeworks || []).filter(h => {
    if (!h) return false;
    const traineeName = h.traineeName || '';
    const taskTitle = h.taskTitle || '';
    const courseName = h.courseName || '';
    const matchesSearch = 
      traineeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      taskTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      courseName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCourse = courseFilter === 'all' || h.courseId === courseFilter;
    const matchesStatus = 
      statusFilter === 'all' ? true :
      statusFilter === 'pending' ? (h.status === 'pending' || !h.grade) :
      statusFilter === 'reviewed' ? (h.status === 'reviewed' || h.status === 'graded' || (typeof h.grade === 'number' && h.grade > 0)) :
      statusFilter === 'voice' ? (h.mediaType === 'audio' || !!h.voiceTranscription || (Array.isArray(h.conceptsCovered) && h.conceptsCovered.length > 0)) :
      statusFilter === 'late' ? !!h.isLate : true;

    return matchesSearch && matchesCourse && matchesStatus;
  });

  // Calculate Analytics
  const totalSubmissionsCount = (homeworks || []).length;
  const gradedCount = (homeworks || []).filter(h => h && ((typeof h.grade === 'number' && h.grade > 0) || h.status === 'graded')).length;
  const avgGrade = (homeworks || []).length > 0 
    ? Math.round((homeworks || []).reduce((acc, curr) => acc + (curr?.percentage || 0), 0) / homeworks.length)
    : 0;
  const onTimeRate = (homeworks || []).length > 0 
    ? Math.round(((homeworks || []).filter(h => h && !h.isLate).length / homeworks.length) * 100)
    : 100;

  return (
    <div className="p-4 md:p-6 lg:p-8 animate-fade-in pb-24 text-slate-900 dark:text-slate-100" dir="rtl">
      
      {/* Top Header Banner */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-8 bg-gradient-to-r from-amber-50/90 via-white to-amber-50/40 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900 border border-amber-200 dark:border-slate-800 p-5 rounded-3xl backdrop-blur-md shadow-sm dark:shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-400 text-xs font-black px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-500/30">
              Nagah LMS & AI Quiz Engine
            </span>
            <span className="text-slate-500 dark:text-slate-400 text-xs">• تحويل تقييمات الوزارة والكتب لمسابقات تفاعلية</span>
          </div>
          <h2 className="text-xl md:text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2 mt-1">
            <CheckSquare className="w-6 h-6 text-amber-500 dark:text-amber-400" />
            منظومة الواجبات والتقييمات التفاعلية الذكية
          </h2>
          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 mt-1">
            ارفع ورقة تقييم الوزارة أو صفحة الكتاب ليحولها الذكاء الاصطناعي لأسئلة كاهوت تفاعلية، مع روابط سريعة للواتساب وبوابة المتدرب!
          </p>
        </div>

        {/* Top Quick Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setIsScannerOpen(true)}
            className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:opacity-95 text-white text-xs font-bold rounded-2xl flex items-center gap-2 shadow-lg shadow-emerald-500/25 transition-all cursor-pointer animate-pulse"
          >
            <Camera className="w-4 h-4" />
            <span>مصحح الواجبات والاختبارات بالذكاء الاصطناعي 📸</span>
          </button>

          <button
            onClick={() => setIsLiveKahootStudioOpen(true)}
            className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-95 text-white text-xs font-bold rounded-2xl flex items-center gap-2 shadow-lg shadow-purple-500/20 transition-all cursor-pointer"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>استوديو كاهوت المباشر 🎮</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-slate-950 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 w-full mb-6 shadow-xs">
        <button
          onClick={() => setActiveTab('tasks_list')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'tasks_list'
              ? 'bg-amber-500 text-slate-950 shadow-md font-black'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-900'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>الواجبات والتكليفات المنشورة ({assignments.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('create_task')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'create_task'
              ? 'bg-amber-500 text-slate-950 shadow-md font-black'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-900'
          }`}
        >
          <Plus className="w-4 h-4" />
          <span>إنشاء واجب / تقييم ذكي 🪄</span>
        </button>

        <button
          onClick={() => setActiveTab('submissions')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'submissions'
              ? 'bg-amber-500 text-slate-950 shadow-md font-black'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-900'
          }`}
        >
          <CheckSquare className="w-4 h-4" />
          <span>تسليمات الطلاب والتصحيح ({homeworks.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'analytics'
              ? 'bg-amber-500 text-slate-950 shadow-md font-black'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-900'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>التحليلات ولوحة الشرف</span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: PUBLISHED ASSIGNMENTS & KAHOOT QUIZZES            */}
      {/* ======================================================== */}
      {activeTab === 'tasks_list' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-300 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-500 dark:text-amber-400" />
              قائمة الواجبات والتحديات التفاعلية المنشورة للطلاب:
            </h3>
            <button
              onClick={() => setActiveTab('create_task')}
              className="text-xs bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة واجب / مسابقة جديدة</span>
            </button>
          </div>

          {assignments.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-slate-900/50 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3 shadow-xs">
              <BookOpen className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto opacity-60" />
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-300">لا توجد واجبات منشورة حتى الآن</h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs max-w-sm mx-auto">
                قم بإنشاء وتعيين تكليف تفاعلي جديد أو تحويل تقييم الوزارة إلى مسابقة كاهوت من تبويب "إنشاء واجب جديد".
              </p>
              <button
                onClick={() => setActiveTab('create_task')}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-5 py-2.5 rounded-2xl text-xs inline-flex items-center gap-2 transition-all cursor-pointer shadow-md"
              >
                <Sparkles className="w-4 h-4" />
                <span>توليد أول تقييم تفاعلي بـ AI ⚡</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {assignments.map(a => {
                const hasQuizGame = !!(a.quizGame && a.quizGame.questions?.length > 0);
                const qCount = a.quizGame?.questions?.length || 0;
                const scheduledAtStr = (a as any).scheduledAt;
                const isScheduledFuture = Boolean(scheduledAtStr && new Date(scheduledAtStr).getTime() > Date.now());

                return (
                  <div 
                    key={a.id} 
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 hover:border-amber-500/50 transition-all shadow-xs hover:shadow-md flex flex-col justify-between space-y-4 group"
                  >
                    <div>
                      {/* Top Badges */}
                      <div className="flex justify-between items-start mb-2.5 gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] bg-amber-500/10 text-amber-700 dark:text-amber-400 font-bold px-2 py-0.5 rounded-md border border-amber-500/20">
                            {a.courseName || 'دورة تدريبية'}
                          </span>
                          {a.groupName && (
                            <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
                              {a.groupName}
                            </span>
                          )}
                          {hasQuizGame ? (
                            <span className="text-[10px] bg-purple-500/10 text-purple-700 dark:text-purple-300 font-bold px-2 py-0.5 rounded-md border border-purple-500/20 flex items-center gap-1">
                              <Play className="w-2.5 h-2.5 fill-purple-600 dark:fill-purple-300" />
                              كاهوت تفاعلي ({qCount} أسئلة)
                            </span>
                          ) : (
                            <span className="text-[10px] bg-blue-500/10 text-blue-700 dark:text-blue-300 font-bold px-2 py-0.5 rounded-md border border-blue-500/20">
                              واجب تطبيقي
                            </span>
                          )}
                          {isScheduledFuture && (
                            <span className="text-[10px] bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 font-black px-2 py-0.5 rounded-md border border-amber-300 dark:border-amber-500/30">
                              مجدول للنشر: {new Date(scheduledAtStr).toLocaleString('ar-EG')}
                            </span>
                          )}
                        </div>

                        <div className="bg-slate-100 dark:bg-slate-950 text-amber-700 dark:text-amber-400 text-xs font-black px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-800 shrink-0 tabular-nums">
                          {a.totalMarks} درجة
                        </div>
                      </div>

                      <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm mb-1.5 line-clamp-1">{a.title}</h4>
                      
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed mb-3">
                        {a.description || 'لا يوجد وصف تفصيلي'}
                      </p>

                      {a.evaluationSource && (
                        <div className="text-[11px] text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/60 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 mb-3 flex items-center gap-1.5">
                          <span className="text-amber-600 dark:text-amber-400 font-bold">المصدر:</span>
                          <span className="truncate">{a.evaluationSource}</span>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons Toolbar */}
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                      {/* Play Kahoot Challenge Button (If interactive) */}
                      {hasQuizGame && (
                        <button
                          onClick={() => setActiveKahootModalAssignment(a)}
                          className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-95 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-md shadow-purple-500/10 transition-all cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-white" />
                          <span>فتح تجربة التحدي (وضع كاهوت) 🎮</span>
                        </button>
                      )}

                      {/* Group Grading & Completion Report Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setReportStatusFilter('all');
                          setReportAssignment(a);
                        }}
                        className="w-full py-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-amber-300 font-bold rounded-xl text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                        <span>📊 تقرير إنجاز المجموعة والدرجات</span>
                      </button>

                      {/* Distribution Buttons: WhatsApp & Link & Print */}
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          onClick={() => handleShareAssignmentOnWhatsApp(a)}
                          className="py-2 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          title="مشاركة على جروب الواتساب"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>واتساب 📲</span>
                        </button>

                        <button
                          onClick={() => handleCopyAssignmentLink(a)}
                          className="py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          title="نسخ الرابط المباشر للطلاب"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>نسخ الرابط</span>
                        </button>

                        <button
                          onClick={() => setActivePrintModalAssignment(a)}
                          className="py-2 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          title="طباعة ورقة الأسئلة ونموذج الإجابة"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>طباعة 🖨️</span>
                        </button>
                      </div>

                      {/* Footer Info & Delete */}
                      <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-amber-500 dark:text-amber-400" />
                          <span>التسليم: {new Date(a.dueDate).toLocaleDateString('ar-EG')}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {confirmDeleteAssignmentId === a.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDeleteAssignment(a.id)}
                                className="px-2 py-1 rounded-lg bg-red-600 text-white text-[10px] font-bold cursor-pointer"
                              >
                                تأكيد الحذف
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteAssignmentId(null)}
                                className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold cursor-pointer"
                              >
                                إلغاء
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAssignmentId(a.id)}
                              className="text-red-500 dark:text-red-400 hover:text-red-600 dark:hover:text-red-300 p-1.5 rounded-lg hover:bg-red-500/10 transition-colors cursor-pointer"
                              title="حذف الواجب"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: CREATE NEW SMART ASSIGNMENT / KAHOOT QUIZ         */}
      {/* ======================================================== */}
      {activeTab === 'create_task' && (
        <div className="max-w-4xl mx-auto space-y-6">
          
          {/* Creator Mode Switcher */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2 flex gap-2 shadow-xs">
            <button
              onClick={() => setCreatorMode('ai_ministry')}
              className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                creatorMode === 'ai_ministry'
                  ? 'bg-amber-500 text-slate-950 font-black shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-950'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>تحويل تقييم الوزارة / الكتاب بـ AI (نظام كاهوت التفاعلي) 🪄</span>
            </button>

            <button
              onClick={() => setCreatorMode('standard')}
              className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                creatorMode === 'standard'
                  ? 'bg-amber-500 text-slate-950 font-black shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-950'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>واجب تطبيقي / كتابي عادي 📝</span>
            </button>

            <button
              onClick={() => setCreatorMode('code')}
              className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                creatorMode === 'code'
                  ? 'bg-amber-500 text-slate-950 font-black shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-950'
              }`}
            >
              <Code2 className="w-4 h-4" />
              <span>تكليف برمجي عملي 💻</span>
            </button>
          </div>

          {/* AI MINISTRY & BOOK SCANNER BOX (The Primary Feature) */}
          {creatorMode === 'ai_ministry' && (
            <div className="bg-gradient-to-br from-purple-50 via-white to-indigo-50/60 dark:from-purple-950/40 dark:via-slate-900 dark:to-indigo-950/40 border border-purple-200 dark:border-purple-800/60 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm dark:shadow-2xl">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-amber-500 flex items-center justify-center text-white text-2xl shadow-lg shadow-purple-500/20">
                  🪄
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                    الماسح الذكي لتقييمات الوزارة والكتب المدرسية
                    <span className="text-[10px] bg-amber-400 text-slate-950 font-black px-2 py-0.5 rounded-full">
                      Gemini 3 Flash
                    </span>
                  </h3>
                  <p className="text-xs text-purple-900/80 dark:text-purple-200/80 mt-0.5">
                    ارفع صورة ورقة تقييم الوزارة، أو صفحة الدرس، أو اكتب عنوان الموضوع وسيقوم الـ AI بصياغة مسابقة كاهوت فورية متكاملة!
                  </p>
                </div>
              </div>

              {/* Input Mode Selector: Upload Image or Type Text */}
              <div className="flex items-center gap-2 bg-white/80 dark:bg-slate-950/80 p-1 rounded-xl border border-purple-200 dark:border-slate-800 w-fit shadow-xs">
                <button
                  type="button"
                  onClick={() => setAiInputMode('image')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    aiInputMode === 'image' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-purple-700 dark:hover:text-white'
                  }`}
                >
                  📷 رفع صورة ورقة التقييم / الكتاب
                </button>
                <button
                  type="button"
                  onClick={() => setAiInputMode('text')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    aiInputMode === 'text' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-purple-700 dark:hover:text-white'
                  }`}
                >
                  ✍️ إدخال عنوان أو نص تقييم الوزارة
                </button>
              </div>

              {/* Image Upload Area */}
              {aiInputMode === 'image' && (
                <div className="space-y-2">
                  <div className="border-2 border-dashed border-purple-300 dark:border-purple-600/40 hover:border-purple-500 rounded-3xl p-6 sm:p-8 text-center bg-white/80 dark:bg-slate-950/50 hover:bg-purple-50/40 dark:hover:bg-slate-950/80 transition-all shadow-xs">
                    {aiUploadedImage ? (
                      <div className="space-y-3">
                        <div className="relative inline-block">
                          <img 
                            src={aiUploadedImage} 
                            alt="Uploaded evaluation" 
                            className="max-h-44 mx-auto rounded-2xl border border-purple-300 dark:border-purple-500/40 shadow-lg object-contain"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setAiUploadedImage(null);
                              setAiImageFileName(null);
                            }}
                            className="absolute -top-2 -right-2 w-7 h-7 bg-red-600 hover:bg-red-500 text-white rounded-full flex items-center justify-center text-xs shadow-md"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                          ✓ تم تحميل الملف: {aiImageFileName || 'صورة التقييم'}
                        </p>
                      </div>
                    ) : (
                      <label className="cursor-pointer block space-y-3">
                        <Upload className="w-10 h-10 text-purple-600 dark:text-purple-400 mx-auto animate-pulse" />
                        <div>
                          <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 block">
                            اسحب وأفلت صورة ورقة التقييم هنا، أو انقر لاختيار ملف
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
                            يدعم صور الموبايل والكاميرا، أو صور تقييمات الوزارة، أو ملفات PDF (PNG, JPG, PDF)
                          </span>
                        </div>
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>
              )}

              {/* Text/Topic Input Area */}
              {aiInputMode === 'text' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    موضوع أو نص تقييم الوزارة / الدرس المراد اختباره:
                  </label>
                  <textarea
                    rows={3}
                    placeholder="مثال: تقييم الأسبوع الرابع لمادة الدراسات الصف الرابع الابتدائي - موقع مصر الجغرافي وأهميته..."
                    value={aiTopic}
                    onChange={(e) => setAiTopic(e.target.value)}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-2xl p-3.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-purple-500 shadow-xs"
                  />
                </div>
              )}

              {/* AI Generation Parameters */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-400 mb-1">المرحلة الدراسية</label>
                  <select
                    value={aiGrade}
                    onChange={(e) => setAiGrade(e.target.value)}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-purple-500 shadow-xs"
                  >
                    <option value="الصف الرابع الابتدائي">الرابع الابتدائي</option>
                    <option value="الصف الخامس الابتدائي">الخامس الابتدائي</option>
                    <option value="الصف السادس الابتدائي">السادس الابتدائي</option>
                    <option value="المرحلة الإعدادية">المرحلة الإعدادية</option>
                    <option value="المرحلة الثانوية">المرحلة الثانوية</option>
                    <option value="دبلومة تدريبية متخصصة">دبلومة تدريبية</option>
                    <option value="دورة عامة">دورة عامة لجميع المراحل</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-400 mb-1">عدد الأسئلة</label>
                  <select
                    value={aiQuestionCount}
                    onChange={(e) => setAiQuestionCount(Number(e.target.value))}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-200 focus:outline-none focus:border-purple-500 shadow-xs"
                  >
                    <option value={5}>5 أسئلة سريعة</option>
                    <option value={8}>8 أسئلة</option>
                    <option value={10}>10 أسئلة متكاملة</option>
                    <option value={15}>15 سؤالاً (الافتراضي الموصى به للتقييمات المجمعة)</option>
                    <option value={20}>20 سؤالاً شاملاً</option>
                    <option value={25}>25 سؤالاً بنك أسئلة</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-400 mb-1">زمن السؤال (كاهوت)</label>
                  <select
                    value={aiTimeLimit}
                    onChange={(e) => setAiTimeLimit(Number(e.target.value))}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-purple-500 shadow-xs"
                  >
                    <option value={15}>15 ثانية (سريع)</option>
                    <option value={20}>20 ثانية (كاهوت قياسي)</option>
                    <option value={30}>30 ثانية (مريح)</option>
                    <option value={45}>45 ثانية (تفكير)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-400 mb-1">مستوى التحدي</label>
                  <select
                    value={aiDifficulty}
                    onChange={(e) => setAiDifficulty(e.target.value)}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-purple-500 shadow-xs"
                  >
                    <option value="سهل ومباشر">سهل ومباشر</option>
                    <option value="متوسط">متوسط متوازن</option>
                    <option value="متقدم وتفكير ناقد">متقدم وتفكير ناقد</option>
                  </select>
                </div>
              </div>

              {/* Page Range & Granular Control (for books & aggregated evaluations) */}
              <div className="p-4 rounded-2xl bg-purple-500/5 dark:bg-purple-500/10 border border-purple-500/20 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <span className="text-xs font-black text-slate-800 dark:text-slate-200">
                      تحديد نطاق صفحات الاستخراج (من ص كذا إلى ص كذا)
                    </span>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPageRangeEnabled}
                      onChange={(e) => setIsPageRangeEnabled(e.target.checked)}
                      className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                    />
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      تفعيل استخراج نطاق صفحات محدد
                    </span>
                  </label>
                </div>

                {isPageRangeEnabled && (
                  <div className="space-y-2 pt-1">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-400 mb-1">
                          من صفحة (بداية النطاق)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={aiPageStart}
                          onChange={(e) => setAiPageStart(Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-200 focus:outline-none focus:border-purple-500"
                          placeholder="1"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-400 mb-1">
                          إلى صفحة (نهاية النطاق)
                        </label>
                        <input
                          type="number"
                          min={aiPageStart}
                          value={aiPageEnd}
                          onChange={(e) => setAiPageEnd(Math.max(aiPageStart, parseInt(e.target.value) || aiPageStart))}
                          className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-200 focus:outline-none focus:border-purple-500"
                          placeholder="15"
                        />
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed bg-white/50 dark:bg-slate-950/50 p-2.5 rounded-xl border border-slate-200/50 dark:border-slate-800/50">
                      💡 <strong className="text-purple-600 dark:text-purple-400">ميزة استخراج الكتب والتقييمات المجمعة:</strong> إذا رفعت كتاباً أو ملف تقييمات مجمعاً (مثلاً 24 صفحة)، يقرأ الذكاء الاصطناعي فقط الصفحات من <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{aiPageStart}</span> إلى <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{aiPageEnd}</span> ويستخرج منها الـ {aiQuestionCount} سؤالاً مباشرة دون الحاجة لقص الملف!
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-400 mb-1">
                    تعليمات خاصة أو توجيه للذكاء الاصطناعي (اختياري)
                  </label>
                  <input
                    type="text"
                    value={aiSpecificInstructions}
                    onChange={(e) => setAiSpecificInstructions(e.target.value)}
                    placeholder="مثال: ركز على أسئلة الاختيار من متعدد والصواب والخطأ، وتجنب الأسئلة المقالية..."
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Action: Generate Button */}
              <button
                type="button"
                onClick={handleGenerateAiKahootQuiz}
                disabled={isGeneratingAiQuiz}
                className="w-full py-3.5 bg-gradient-to-r from-purple-600 via-indigo-600 to-amber-500 hover:opacity-95 text-white font-black rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xl shadow-purple-500/20 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4 fill-white" />
                <span>{isGeneratingAiQuiz ? 'جاري قراءة الصفحات المحددة واستخراج 15 سؤال كاهوت تفاعلي...' : `استخراج وتحويل تقييم الوزارة إلى (${aiQuestionCount}) أسئلة كاهوت تفاعلية ⚡`}</span>
              </button>
            </div>
          )}

          {/* QUESTIONS REVIEW & EDITOR (Shown when questions exist) */}
          {interactiveQuestions.length > 0 && (
            <div ref={questionsReviewRef} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-xs dark:shadow-xl">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                    الأسئلة التفاعلية الجاهزة للنشر ({interactiveQuestions.length} سؤال)
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    يمكنك تجربة المسابقة كطالب، تعديل أي سؤال، تغيير الخيار الصحيح، أو إضافة وحذف أسئلة بسهولة قبل النشر.
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setIsPreviewModalOpen(true)}
                    className="px-4 py-2 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 rounded-xl text-xs font-black flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>🎮 تجربة ومعاينة المسابقة كطالب</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleAddNewQuestion}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                    <span>إضافة سؤال</span>
                  </button>
                </div>
              </div>

              {/* Review Guidance Banner */}
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-900 dark:text-amber-300 text-xs flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <span className="font-bold block text-xs">استعراض ومراجعة قبل النشر للطلاب:</span>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                    تم تجهيز <strong className="text-amber-600 dark:text-amber-400 font-black">{interactiveQuestions.length} سؤالاً تفاعلياً</strong> بنظام كاهوت. يمكنك الآن مراجعة نص كل سؤال والإجابة الصحيحة أو الضغط على زر <strong className="text-amber-700 dark:text-amber-300 font-black">"🎮 تجربة ومعاينة المسابقة كطالب"</strong> لاختبار المؤقت والأصوات الحماسية قبل مشاركة الرابط مع الطلاب!
                  </p>
                </div>
              </div>

              {/* Questions Cards */}
              <div className="space-y-4">
                {interactiveQuestions.map((q, qIdx) => (
                  <div key={q.id || qIdx} className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1">
                        <span className="w-6 h-6 rounded-full bg-purple-500/20 text-purple-700 dark:text-purple-300 text-xs font-black flex items-center justify-center border border-purple-500/30 shrink-0">
                          {qIdx + 1}
                        </span>
                        <input
                          type="text"
                          value={q.question}
                          onChange={(e) => handleUpdateQuestion(qIdx, { question: e.target.value })}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white font-bold focus:outline-none focus:border-amber-500 shadow-xs"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(qIdx)}
                        className="text-red-500 dark:text-red-400 hover:text-red-600 dark:hover:text-red-300 p-1.5 rounded-lg hover:bg-red-500/10 transition-colors"
                        title="حذف هذا السؤال"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* 4 Options Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, optIdx) => {
                        const isCorrect = q.correctIndex === optIdx;
                        const colors = ['border-red-500/40 text-red-700 dark:text-red-300', 'border-blue-500/40 text-blue-700 dark:text-blue-300', 'border-amber-500/40 text-amber-700 dark:text-amber-300', 'border-emerald-500/40 text-emerald-700 dark:text-emerald-300'];
                        const icons = ['🔺', '🔷', '🟡', '🟩'];

                        return (
                          <div 
                            key={optIdx} 
                            className={`flex items-center gap-2 p-2 rounded-xl border bg-white dark:bg-slate-900 shadow-xs ${
                              isCorrect ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-500/5' : colors[optIdx % 4]
                            }`}
                          >
                            <span className="text-xs">{icons[optIdx]}</span>
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) => {
                                const newOpts = [...q.options];
                                newOpts[optIdx] = e.target.value;
                                handleUpdateQuestion(qIdx, { options: newOpts });
                              }}
                              className="w-full bg-transparent text-xs text-slate-800 dark:text-slate-200 focus:outline-none font-medium"
                            />
                            <button
                              type="button"
                              onClick={() => handleUpdateQuestion(qIdx, { correctIndex: optIdx })}
                              className={`text-[10px] px-2 py-0.5 rounded font-bold transition-all shrink-0 cursor-pointer ${
                                isCorrect 
                                  ? 'bg-emerald-500 text-slate-950 font-black' 
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              {isCorrect ? '✓ الصحيح' : 'اختر كصحيح'}
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* Explanation */}
                    <div className="text-xs">
                      <input
                        type="text"
                        placeholder="التفسير والتعليل التعليمي للإجابة الصحيحة..."
                        value={q.explanation || ''}
                        onChange={(e) => handleUpdateQuestion(qIdx, { explanation: e.target.value })}
                        className="w-full bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/60 rounded-xl px-3 py-1.5 text-[11px] text-slate-700 dark:text-slate-400 focus:outline-none focus:border-amber-500 shadow-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* MAIN ASSIGNMENT FORM (Title, Course, Due Date, Publish) */}
          <form onSubmit={handleCreateAssignmentTask} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs dark:shadow-2xl">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Send className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                بيانات نشر الواجب وتخصيصه للطلاب:
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">عنوان الواجب / التكليف *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: تقييم الأسبوع الرابع لمادة الدراسات أو الواجب التفاعلي"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">المادة / الدورة التدريبية *</label>
                <select
                  required
                  value={taskForm.courseId}
                  onChange={(e) => setTaskForm(prev => ({ ...prev, courseId: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                >
                  <option value="">اختيار الدورة / المادة...</option>
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-black text-slate-900 dark:text-white">
                    <input
                      type="checkbox"
                      checked={taskForm.isCupCompetition}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        const cupDue = new Date(Date.now() + (taskForm.cupDurationDays || 3) * 86400000)
                          .toISOString()
                          .slice(0, 16);
                        setTaskForm(prev => ({
                          ...prev,
                          isCupCompetition: checked,
                          title: checked && !prev.title ? 'كأس النجاح — تحدي أبطال المجموعات' : prev.title,
                          cupTitle: checked && !prev.cupTitle ? 'بطولة كأس النجاح' : prev.cupTitle,
                          dueDate: checked ? cupDue : prev.dueDate
                        }));
                      }}
                      className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                    />
                    <Trophy className="w-4 h-4 text-amber-500" />
                    <span>إطلاق كبطولة "كأس النجاح" للتنافس بين عدة مجموعات (نظام أساينمنت كاهوت)</span>
                  </label>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const qs: KahootQuestion[] = GRADE4_ICT_TERM1_BANK
                          .filter(q => q.questionType === 'mcq' || q.questionType === 'true_false')
                          .slice(0, 15)
                          .map((q, idx) => {
                            const opts = q.questionType === 'true_false' ? ['True (✔)', 'False (✘)'] : (q.options || []);
                            const cIdx = q.questionType === 'true_false'
                              ? (/true/i.test(q.correctAnswer) ? 0 : 1)
                              : Math.max(0, opts.findIndex(o => o.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()));
                            return {
                              id: `g4-cup-q-${idx + 1}`,
                              type: q.questionType === 'true_false' ? 'true_false' : 'mcq',
                              question: q.questionText,
                              options: opts,
                              correctIndex: cIdx,
                              timeLimit: 20,
                              explanation: q.explanation
                            };
                          });
                        setInteractiveQuestions(qs);
                        const g4Ids = groups.filter(g => /4|رابع|grade\s*4|ict\s*4/i.test(`${g.name} ${g.grade || ''}`)).map(g => g.id);
                        setTaskForm(prev => ({
                          ...prev,
                          isCupCompetition: true,
                          cupDurationDays: 3,
                          dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 16),
                          gradeLevel: 'الصف الرابع الابتدائي',
                          title: prev.title || 'كأس النجاح — أبطال الصف الرابع الابتدائي (ICT Term 1)',
                          cupTitle: prev.cupTitle || 'كأس النجاح — الصف الرابع ICT',
                          targetGroupIds: g4Ids.length > 0 ? g4Ids : prev.targetGroupIds
                        }));
                        showToast(`تم تحميل ${qs.length} سؤال تفاعلي للصف الرابع وتحديد ${g4Ids.length} مجموعة`, 'success');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 text-[11px] font-bold cursor-pointer"
                    >
                      تجهيز كأس الصف الرابع ICT (15 سؤال · 3 أيام)
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const qs: KahootQuestion[] = PREP1_ICT_TERM1_BANK
                          .filter(q => q.questionType === 'mcq' || q.questionType === 'true_false')
                          .slice(0, 15)
                          .map((q, idx) => {
                            const opts = q.questionType === 'true_false' ? ['True (✔)', 'False (✘)'] : (q.options || []);
                            const cIdx = q.questionType === 'true_false'
                              ? (/true/i.test(q.correctAnswer) ? 0 : 1)
                              : Math.max(0, opts.findIndex(o => o.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()));
                            return {
                              id: `p1-cup-q-${idx + 1}`,
                              type: q.questionType === 'true_false' ? 'true_false' : 'mcq',
                              question: q.questionText,
                              options: opts,
                              correctIndex: cIdx,
                              timeLimit: 20,
                              explanation: q.explanation
                            };
                          });
                        setInteractiveQuestions(qs);
                        const p1Ids = groups.filter(g => /أولى إعدادي|اولى اعدادى|prep\s*1/i.test(`${g.name} ${g.grade || ''}`)).map(g => g.id);
                        setTaskForm(prev => ({
                          ...prev,
                          isCupCompetition: true,
                          cupDurationDays: 3,
                          dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 16),
                          gradeLevel: 'الصف الأول الإعدادي',
                          title: prev.title || 'كأس النجاح — الصف الأول الإعدادي (ICT Term 1)',
                          cupTitle: prev.cupTitle || 'كأس النجاح — أولى إعدادي ICT',
                          targetGroupIds: p1Ids.length > 0 ? p1Ids : prev.targetGroupIds
                        }));
                        showToast(`تم تحميل ${qs.length} سؤال تفاعلي لأولى إعدادي وتحديد ${p1Ids.length} مجموعة`, 'success');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-indigo-100 hover:bg-indigo-200 dark:bg-indigo-500/20 text-indigo-900 dark:text-indigo-200 text-[11px] font-bold cursor-pointer"
                    >
                      تجهيز كأس أولى إعدادي ICT (15 سؤال · 3 أيام)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      المجموعة الأساسية (أو اختر عدة مجموعات للمسابقة)
                    </label>
                    <select
                      value={taskForm.groupId}
                      onChange={(e) => setTaskForm(prev => ({ ...prev, groupId: e.target.value }))}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value="">جميع مجموعات الدورة</option>
                      {groups.filter(g => !taskForm.courseId || g.courseId === taskForm.courseId).map(g => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </select>
                  </div>

                  {taskForm.isCupCompetition && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        مدة البطولة بالأيام (تُحسب تلقائياً في الموعد النهائي)
                      </label>
                      <select
                        value={taskForm.cupDurationDays}
                        onChange={(e) => {
                          const days = Number(e.target.value);
                          setTaskForm(prev => ({
                            ...prev,
                            cupDurationDays: days,
                            dueDate: new Date(Date.now() + days * 86400000).toISOString().slice(0, 16)
                          }));
                        }}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-100"
                      >
                        <option value={2}>يومان (48 ساعة)</option>
                        <option value={3}>3 أيام (بطولة كاهوت قياسية)</option>
                        <option value={5}>5 أيام</option>
                        <option value={7}>أسبوع كامل (7 أيام)</option>
                      </select>
                    </div>
                  )}
                </div>

                {/* Multi-group selection checkboxes */}
                {groups.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                      تحديد المجموعات المشاركة في التحدي ({taskForm.targetGroupIds.length}):
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                      {groups.filter(g => !taskForm.courseId || g.courseId === taskForm.courseId).map(g => {
                        const active = taskForm.targetGroupIds.includes(g.id);
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() =>
                              setTaskForm(prev => ({
                                ...prev,
                                targetGroupIds: active
                                  ? prev.targetGroupIds.filter(id => id !== g.id)
                                  : [...prev.targetGroupIds, g.id]
                              }))
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-amber-500 text-slate-950 border-amber-500'
                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {active ? '✓ ' : ''}{g.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">مصدر التقييم (اختياري)</label>
                <input
                  type="text"
                  placeholder="مثال: تقييم وزارة التربية والتعليم الأسبوعي / كتاب الوزارة ص 45"
                  value={taskForm.evaluationSource}
                  onChange={(e) => setTaskForm(prev => ({ ...prev, evaluationSource: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">الدرجة الكلية *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={taskForm.totalMarks}
                    onChange={(e) => setTaskForm(prev => ({ ...prev, totalMarks: Number(e.target.value) }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">تاريخ الموعد النهائي *</label>
                  <input
                    type="datetime-local"
                    required
                    value={taskForm.dueDate}
                    onChange={(e) => setTaskForm(prev => ({ ...prev, dueDate: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  موعد النشر التلقائي (اختياري — اتركه فارغاً للنشر الفوري)
                </label>
                <input
                  type="datetime-local"
                  value={taskForm.scheduledAt}
                  onChange={(e) => setTaskForm(prev => ({ ...prev, scheduledAt: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">نظام التصحيح والتقييم</label>
                <select
                  value={taskForm.gradingMode}
                  onChange={(e) => setTaskForm(prev => ({ ...prev, gradingMode: e.target.value as any }))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                >
                  <option value="ai">التصحيح الذكي الشامل (AI)</option>
                  <option value="answer_keys">مطابقة الكلمات المفتاحية ونموذج الإجابة للأسئلة المقالية</option>
                  <option value="manual">تصحيح ومراجعة يدوية للمدرب</option>
                </select>
              </div>

              <div className="flex items-center gap-3 pt-2 md:col-span-2">
                <input
                  type="checkbox"
                  id="preventLate"
                  checked={taskForm.preventLateSubmission}
                  onChange={(e) => setTaskForm(prev => ({ ...prev, preventLateSubmission: e.target.checked }))}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
                <label htmlFor="preventLate" className="text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                  قفل التسليم النهائي بعد انقضاء الوقت المحدد تلقائياً 🚫
                </label>
              </div>
            </div>

            {taskForm.gradingMode === 'answer_keys' && (
              <div>
                <label className="block text-xs font-bold text-amber-700 dark:text-amber-300 mb-2">
                  الكلمات المفتاحية / عناصر نموذج الإجابة (مفصولة بفاصلة أو سطر جديد):
                </label>
                <textarea
                  rows={2}
                  placeholder="مثال: الخوارزمية، المتغير، التكرار، Python، الشرط"
                  value={taskForm.answerKeysInput}
                  onChange={(e) => setTaskForm(prev => ({ ...prev, answerKeysInput: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-amber-300 dark:border-amber-500/40 rounded-xl p-3 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">وصف التكليف والتعليمات للطلاب</label>
              <textarea
                rows={3}
                placeholder="اكتب تعليمات الشرح، الشروط والمطلوب بالتفصيل..."
                value={taskForm.description}
                onChange={(e) => setTaskForm(prev => ({ ...prev, description: e.target.value }))}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl p-3 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Optional Coding Section (Only shown if creatorMode === 'code') */}
            {creatorMode === 'code' && (
              <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-bold text-amber-600 dark:text-amber-400 mb-2 flex items-center gap-1.5">
                    <Code2 className="w-4 h-4" />
                    قالب الكود المبدئي للطالب (Starter Code):
                  </label>
                  <textarea
                    rows={4}
                    value={taskForm.codeTemplate}
                    onChange={(e) => setTaskForm(prev => ({ ...prev, codeTemplate: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl p-3 font-mono text-xs text-emerald-600 dark:text-emerald-400 focus:outline-none focus:border-amber-500"
                    dir="ltr"
                  />
                </div>

                {/* AI Test Cases Generator */}
                <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                      اختبارات الحالات التلقائية للحل البرمجي (Test Cases)
                    </h4>
                    <button
                      type="button"
                      onClick={handleGenerateTestCases}
                      disabled={isGeneratingTestCases}
                      className="bg-amber-500/20 hover:bg-amber-500/30 text-amber-600 dark:text-amber-300 border border-amber-500/30 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isGeneratingTestCases ? 'جاري التوليد بـ AI...' : 'توليد تلقائي بـ AI'}</span>
                    </button>
                  </div>

                  {taskForm.testCases.length > 0 && (
                    <div className="space-y-2">
                      {taskForm.testCases.map((tc, idx) => (
                        <div key={idx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col md:flex-row justify-between items-center gap-2 text-xs shadow-xs">
                          <div className="flex-1 space-y-1">
                            <div className="font-bold text-slate-800 dark:text-slate-200">{tc.description}</div>
                            <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400 font-mono text-[11px]" dir="ltr">
                              <span>In: <strong className="text-amber-600 dark:text-amber-400">{tc.input}</strong></span>
                              <span>Expected: <strong className="text-emerald-600 dark:text-emerald-400">{tc.expectedOutput}</strong></span>
                            </div>
                          </div>
                          <div className="bg-slate-100 dark:bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 text-amber-600 dark:text-amber-400 font-bold">
                            {tc.points} درجات
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isCreatingTask}
              className="w-full bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:opacity-95 text-slate-950 font-black py-4 rounded-2xl flex items-center justify-center gap-2.5 shadow-xl shadow-amber-500/20 text-sm transition-all cursor-pointer"
            >
              <Send className="w-4 h-4 fill-slate-950" />
              <span>{isCreatingTask ? 'جاري نشر الواجب...' : 'نشر الواجب وإتاحته للطلاب ولجروب الواتساب الآن 🚀'}</span>
            </button>
          </form>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: SUBMISSIONS & MANUAL/BATCH GRADING                */}
      {/* ======================================================== */}
      {activeTab === 'submissions' && (
        <div className="space-y-6">
          {/* Filter Bar & Batch Actions */}
          <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                <input
                  type="text"
                  placeholder="بحث باسم الطالب، الواجب..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
                />
              </div>

              <select
                value={courseFilter}
                onChange={(e) => setCourseFilter(e.target.value)}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-amber-500 shadow-xs"
              >
                <option value="all">كل المواد والدورات</option>
                {courses.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-amber-500 shadow-xs"
              >
                <option value="all">جميع الحالات والأنماط</option>
                <option value="voice">🎙️ تسليمات ملخصات فويس (صوتية)</option>
                <option value="pending">بانتظار التصحيح</option>
                <option value="reviewed">تم التصحيح والتقييم</option>
                <option value="late">تسليم متأخر</option>
              </select>
            </div>

            {/* Batch Grade Action Button */}
            {selectedSubmissionIds.length > 0 && (
              <button
                onClick={() => setIsBatchModalOpen(true)}
                className="w-full md:w-auto bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-4 py-2 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg transition-all animate-bounce cursor-pointer"
              >
                <Award className="w-4 h-4" />
                <span>تصحيح جماعي لـ ({selectedSubmissionIds.length}) طلاب</span>
              </button>
            )}
          </div>

          {/* Submissions List */}
          {isLoading ? (
            <div className="text-center py-16 text-slate-400 text-xs">
              جاري تحميل تسليمات الطلاب...
            </div>
          ) : filteredHomeworks.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-slate-900/50 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <CheckSquare className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-300 mb-2">لا توجد واجبات مرسلة حتى الآن</h3>
              <p className="text-slate-500 text-xs">تأكد من نشر التكاليف للطلاب أو اختيار فلتر بحث مختلف.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredHomeworks.map(hw => {
                const isSelected = selectedSubmissionIds.includes(hw.id);
                const isVoiceSubmission = hw.mediaType === 'audio' || !!hw.voiceTranscription || (hw.conceptsCovered && hw.conceptsCovered.length > 0);

                return (
                  <div 
                    key={hw.id} 
                    className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 transition-all shadow-xs dark:shadow-sm group relative flex flex-col justify-between ${
                      isSelected ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-500/5 ring-2 ring-amber-500/20' : isVoiceSubmission ? 'border-orange-200 dark:border-orange-500/40 hover:border-orange-400 dark:hover:border-orange-500' : 'border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500/50'
                    }`}
                  >
                    {/* Checkbox for batch select */}
                    <div className="absolute top-4 left-4 z-10">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedSubmissionIds(prev => [...prev, hw.id]);
                          } else {
                            setSelectedSubmissionIds(prev => prev.filter(id => id !== hw.id));
                          }
                        }}
                        className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                      />
                    </div>

                    <div>
                      {/* Voice Pill & Grade */}
                      <div className="flex justify-between items-start mb-3 pr-1 pl-6">
                        <div className="flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap mb-1">
                            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm line-clamp-1">{hw.taskTitle}</h3>
                            {isVoiceSubmission && (
                              <span className="text-[10px] bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400 font-black px-2 py-0.5 rounded-full border border-orange-200 dark:border-orange-500/30 flex items-center gap-1">
                                <Mic className="w-3 h-3 text-orange-500 dark:text-orange-400" />
                                ملخص فويس
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                            <User className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                            <span className="font-bold text-slate-800 dark:text-slate-200">{hw.traineeName}</span>
                            <span className="text-slate-400 dark:text-slate-600">({hw.traineeCode})</span>
                          </div>
                        </div>
                        <div className="bg-amber-50 dark:bg-slate-950 text-amber-700 dark:text-amber-400 text-xs font-black px-2.5 py-1 rounded-lg border border-amber-200 dark:border-slate-800 whitespace-nowrap">
                          {hw.grade} / {hw.maxGrade}
                        </div>
                      </div>

                      {/* Voice Snippet if available */}
                      {isVoiceSubmission && hw.voiceTranscription && (
                        <div className="mb-3 p-2.5 rounded-xl bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/20 text-[11px] text-orange-900 dark:text-orange-200/90 leading-relaxed font-serif italic line-clamp-2">
                          "{hw.voiceTranscription}"
                        </div>
                      )}

                      {/* Concepts master badge list preview */}
                      {hw.conceptsCovered && hw.conceptsCovered.length > 0 && (
                        <div className="mb-3 flex flex-wrap gap-1">
                          {hw.conceptsCovered.slice(0, 2).map((c, i) => (
                            <span key={i} className="text-[9px] bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/20 font-bold truncate max-w-[120px]">
                              ✓ {c}
                            </span>
                          ))}
                          {hw.conceptsCovered.length > 2 && (
                            <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold">
                              +{hw.conceptsCovered.length - 2} مفاهيم
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-4 border-b border-slate-100 dark:border-slate-800/80 pb-3">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{new Date(hw.submittedAt).toLocaleDateString('ar-EG')}</span>
                        </div>
                        {hw.isLate ? (
                          <span className="bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400 text-[10px] font-bold px-2 py-0.5 rounded border border-red-200 dark:border-red-500/30">
                            تسليم متأخر
                          </span>
                        ) : (
                          <span className="bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/20">
                            في الموعد
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-between items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <div className="text-xs font-black font-mono bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 px-2.5 py-1 rounded-xl border border-emerald-500/30 flex items-center gap-1 shadow-xs">
                          <span>الدرجة:</span>
                          <span>{hw.grade !== undefined && hw.grade !== null ? hw.grade : (hw.score !== undefined ? hw.score : '-')} / {hw.maxGrade || 100}</span>
                          {hw.percentage !== undefined && <span className="text-[10px] opacity-80">({hw.percentage}%)</span>}
                        </div>
                        <div className="text-[11px] text-indigo-700 dark:text-indigo-300 font-bold bg-indigo-50 dark:bg-indigo-500/10 px-2 py-1 rounded-md flex items-center gap-1 border border-indigo-200 dark:border-indigo-500/20">
                          <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500" />
                          <span>{hw.rating || 'تم التقييم'}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => setSelectedSubmission(hw)}
                        className="text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-colors font-bold cursor-pointer shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                        <span>عرض وتصحيح</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {homeworkArchiveNotes.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-500" />
                  <span>سجل الملاحظات المختصر للواجبات السابقة (أكثر من 7 أيام)</span>
                </h4>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                  {homeworkArchiveNotes.length} ملاحظة محفوظة
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
                {homeworkArchiveNotes.slice(0, 40).map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                        {item.traineeName || 'متدرب'} {item.traineeCode ? `(${item.traineeCode})` : ''}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">{item.note}</div>
                    </div>
                    {item.grade !== undefined && item.grade !== null && (
                      <span className="shrink-0 font-mono font-black text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-xl text-[11px]">
                        {item.grade}/{item.maxGrade || 100}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: ANALYTICS & LEADERBOARD                           */}
      {/* ======================================================== */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between shadow-xs">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-bold mb-1">إجمالي الواجبات المستلمة</div>
                <div className="text-2xl font-black text-amber-600 dark:text-amber-400">{totalSubmissionsCount}</div>
              </div>
              <div className="w-12 h-12 bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center border border-amber-200 dark:border-amber-500/20">
                <FileText className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between shadow-xs">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-bold mb-1">متوسط درجات الطلاب</div>
                <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{avgGrade}%</div>
              </div>
              <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center border border-emerald-200 dark:border-emerald-500/20">
                <Award className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between shadow-xs">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-bold mb-1">نسبة التسليم في الموعد</div>
                <div className="text-2xl font-black text-blue-600 dark:text-blue-400">{onTimeRate}%</div>
              </div>
              <div className="w-12 h-12 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center border border-blue-200 dark:border-blue-500/20">
                <Clock className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between shadow-xs">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-bold mb-1">تم المراجعة والاعتماد</div>
                <div className="text-2xl font-black text-purple-600 dark:text-purple-400">{gradedCount} / {totalSubmissionsCount}</div>
              </div>
              <div className="w-12 h-12 bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-2xl flex items-center justify-center border border-purple-200 dark:border-purple-500/20">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Nagah Cup Live Multi-Group Standings */}
          <NagahCupLeaderboardPanel
            groups={groups}
            trainees={trainees}
            canAward={true}
            onShowToast={showToast}
          />

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs dark:shadow-xl">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-amber-500 dark:text-amber-400" />
              قائمة الطلاب الأكثر التزاماً وتفوقاً في الواجبات والتحديات التفاعلية
            </h4>
            <div className="space-y-3">
              {homeworks.slice(0, 5).map((hw, idx) => (
                <div key={hw.id} className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-400 font-black text-xs flex items-center justify-center border border-amber-500/30">
                      #{idx + 1}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-slate-100 text-xs">{hw.traineeName}</div>
                      <div className="text-[10px] text-slate-500">{hw.courseName || 'المنهج الدراسي'}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-black text-emerald-600 dark:text-emerald-400 text-sm">{hw.grade} / {hw.maxGrade}</div>
                    <div className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">{hw.rating || 'ممتاز'}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 1: SUBMISSION EVALUATION & AUDIO FEEDBACK          */}
      {/* ======================================================== */}
      {selectedSubmission && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md overflow-hidden">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl max-w-4xl w-full flex flex-col max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 rounded-t-3xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-500/20 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center border border-amber-500/30">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">{selectedSubmission.taskTitle}</h3>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                    <span>{selectedSubmission.traineeName} ({selectedSubmission.traineeCode})</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setSelectedSubmission(null)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto custom-scrollbar flex-1 flex flex-col lg:flex-row gap-6">
              {/* Right Side: Code / Audio Voice / Attachment / Notes */}
              <div className="lg:w-1/2 space-y-4">
                {/* Voice Summary Submission View */}
                {(selectedSubmission.mediaType === 'audio' || selectedSubmission.voiceTranscription || (selectedSubmission.conceptsCovered && selectedSubmission.conceptsCovered.length > 0)) ? (
                  <div className="space-y-4">
                    {/* Audio Player Card */}
                    <div className="bg-gradient-to-br from-orange-50 via-white to-amber-50 dark:from-orange-950/40 dark:via-slate-950 dark:to-slate-900 border border-orange-200 dark:border-orange-500/30 rounded-2xl p-4 shadow-sm dark:shadow-lg space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-xl bg-orange-500/20 text-orange-600 dark:text-orange-400 flex items-center justify-center border border-orange-500/30">
                            <Mic className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                          </div>
                          <div>
                            <h4 className="text-xs font-black text-orange-900 dark:text-orange-200">تسجيل الفويس والملخص الصوتي للطالب</h4>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                              {selectedSubmission.studentGradeLevel || 'الصف الرابع الابتدائي - منهج الحاسب وتكنولوجيا المعلومات'}
                            </span>
                          </div>
                        </div>
                        <span className="text-[10px] bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-300 font-bold px-2 py-0.5 rounded-full border border-orange-200 dark:border-orange-500/30">
                          صوت مباشر 🎙️
                        </span>
                      </div>

                      {selectedSubmission.mediaUrl && (
                        <div className="bg-white dark:bg-slate-900/90 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                          <audio src={selectedSubmission.mediaUrl} controls className="w-full h-9" />
                        </div>
                      )}

                      {/* Transcription */}
                      {selectedSubmission.voiceTranscription && (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="font-bold text-orange-700 dark:text-orange-300">نص تفريغ الصوت (Speech-to-Text):</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(selectedSubmission.voiceTranscription || '');
                                showToast('تم نسخ نص التفريغ الصوتي', 'info');
                              }}
                              className="text-[10px] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              <span>نسخ</span>
                            </button>
                          </div>
                          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-serif">
                            "{selectedSubmission.voiceTranscription}"
                          </div>
                        </div>
                      )}
                    </div>

                    {/* AI Conceptual Evaluation Details */}
                    <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800/80 pb-2.5">
                        <Sparkles className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          التصحيح والتدقيق المفاهيمي الذكي (وفق المنهج العلمي)
                        </h4>
                      </div>

                      {/* Concepts Covered */}
                      {selectedSubmission.conceptsCovered && selectedSubmission.conceptsCovered.length > 0 && (
                        <div>
                          <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 block mb-1.5 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            المفاهيم العلمية المستوفاة بشكل صحيح:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedSubmission.conceptsCovered.map((concept, idx) => (
                              <span key={idx} className="text-xs bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-500/30 font-bold flex items-center gap-1">
                                <span>✓</span>
                                <span>{concept}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Concept Corrections */}
                      {selectedSubmission.conceptCorrections && selectedSubmission.conceptCorrections.length > 0 && (
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-800/60">
                          <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 block mb-1.5 flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            تدقيقات وتصحيحات مفاهيمية في صياغة الطالب:
                          </span>
                          <div className="space-y-1.5">
                            {selectedSubmission.conceptCorrections.map((corr, idx) => (
                              <div key={idx} className="text-xs bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-200 p-2.5 rounded-xl border border-amber-200 dark:border-amber-500/20 leading-relaxed">
                                • {corr}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Missing Key Concepts */}
                      {selectedSubmission.missingKeyConcepts && selectedSubmission.missingKeyConcepts.length > 0 && (
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-800/60">
                          <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 block mb-1.5 flex items-center gap-1">
                            <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            مفاهيم ومصطلحات منهجية كان يفضل ذكرها:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedSubmission.missingKeyConcepts.map((item, idx) => (
                              <span key={idx} className="text-xs bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-500/30 font-bold">
                                ⊕ {item}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* General AI Feedback */}
                      {selectedSubmission.generalFeedback && (
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-800/60">
                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                            تقرير تقييم الذكاء الاصطناعي للمدرب:
                          </span>
                          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-white dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800/60">
                            {selectedSubmission.generalFeedback}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ) : selectedSubmission.codeSolution ? (
                  <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                    <h4 className="text-xs font-bold text-amber-600 dark:text-amber-400 mb-2 flex items-center gap-1.5">
                      <Code2 className="w-4 h-4" />
                      كود الحل المكتوب من الطالب:
                    </h4>
                    <pre className="text-xs text-emerald-700 dark:text-emerald-400 font-mono p-3 bg-white dark:bg-slate-900 rounded-xl overflow-x-auto max-h-60 border border-slate-200 dark:border-transparent" dir="ltr">
                      {selectedSubmission.codeSolution}
                    </pre>
                  </div>
                ) : selectedSubmission.mediaUrl ? (
                  <div className="rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2">
                    <img 
                      src={selectedSubmission.mediaUrl} 
                      alt="Homework" 
                      className="w-full h-auto object-contain max-h-64 rounded-xl"
                    />
                  </div>
                ) : (
                  <div className="text-xs text-slate-600 dark:text-slate-400 p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                    <strong className="text-slate-800 dark:text-slate-200 block">ملاحظات ومحتوى الحل:</strong>
                    <p>{selectedSubmission.studentNotes || selectedSubmission.generalFeedback || 'تم إكمال التحدي التفاعلي وتسجيل الدرجة آلياً.'}</p>
                  </div>
                )}
              </div>

              {/* Left Side: Evaluation & Voice Notes */}
              <div className="lg:w-1/2 space-y-4">
                <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">تصحيح وإسناد الدرجة للمعلم:</h4>
                    <div className="text-sm font-black text-amber-600 dark:text-amber-400">{editForm.grade} / {selectedSubmission.maxGrade}</div>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={selectedSubmission.maxGrade}
                    value={editForm.grade}
                    onChange={(e) => setEditForm(prev => ({ ...prev, grade: Number(e.target.value) }))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">ملاحظات المعلم النصية:</label>
                    <textarea
                      rows={3}
                      value={editForm.trainerNotes}
                      onChange={(e) => setEditForm(prev => ({ ...prev, trainerNotes: e.target.value }))}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500 shadow-xs"
                    />
                  </div>

                  {/* Voice Note Recording Box */}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1">
                      <Mic className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                      إضافة ملاحظة صوتية للمعلم للطالب:
                    </label>

                    <div className="flex items-center gap-3">
                      {!isRecordingAudio ? (
                        <button
                          type="button"
                          onClick={startRecordingAudio}
                          className="bg-red-500/20 hover:bg-red-500/30 text-red-600 dark:text-red-400 border border-red-500/30 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Mic className="w-3.5 h-3.5" />
                          <span>بدء التسجيل الصوتي</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={stopRecordingAudio}
                          className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 animate-pulse cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>إيقاف وحفظ الصوت</span>
                        </button>
                      )}

                      {audioBlobUrl && (
                        <audio src={audioBlobUrl} controls className="h-8 max-w-xs" />
                      )}
                    </div>
                  </div>

                  {/* Bonus Points Awarder */}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400">منح نقاط تميز إضافية:</span>
                    <input
                      type="number"
                      min={0}
                      value={editForm.bonusPoints}
                      onChange={(e) => setEditForm(prev => ({ ...prev, bonusPoints: Number(e.target.value) }))}
                      className="w-20 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-center text-xs py-1 rounded-lg text-amber-600 dark:text-amber-400 font-bold"
                    />
                  </div>

                  <button
                    onClick={handleUpdateReport}
                    className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>حفظ واعتماد التقييم رسمياً</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: BATCH GRADING MODAL                             */}
      {/* ======================================================== */}
      {isBatchModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl max-w-md w-full space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500 dark:text-amber-400" />
              تصحيح جماعي لـ ({selectedSubmissionIds.length}) طلاب
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">الدرجة الموحدة:</label>
              <input
                type="number"
                value={batchForm.grade}
                onChange={(e) => setBatchForm(prev => ({ ...prev, grade: Number(e.target.value) }))}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">ملاحظة التصحيح الجماعية:</label>
              <textarea
                rows={2}
                value={batchForm.trainerNotes}
                onChange={(e) => setBatchForm(prev => ({ ...prev, trainerNotes: e.target.value }))}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">نقاط تميز إضافية لكل طالب (+Points):</label>
              <input
                type="number"
                value={batchForm.bonusPoints}
                onChange={(e) => setBatchForm(prev => ({ ...prev, bonusPoints: Number(e.target.value) }))}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl p-2.5 text-xs text-amber-600 dark:text-amber-400 font-bold"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={handleExecuteBatchGrade}
                className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-2.5 rounded-xl text-xs shadow-md transition-all cursor-pointer"
              >
                تطبيق التصحيح الجماعي
              </button>
              <button
                onClick={() => setIsBatchModalOpen(false)}
                className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 3: KAHOOT CHALLENGE LIVE GAME MODAL                */}
      {/* ======================================================== */}
      {activeKahootModalAssignment && (
        <KahootGameModal
          assignment={activeKahootModalAssignment}
          trainees={trainees}
          onClose={() => setActiveKahootModalAssignment(null)}
          onShowToast={showToast}
          onCompleted={() => {
            loadData();
          }}
        />
      )}

      {/* ======================================================== */}
      {/* MODAL 3B: KAHOOT PREVIEW (FOR TEACHER BEFORE PUBLISHING) */}
      {/* ======================================================== */}
      {isPreviewModalOpen && (
        <KahootGameModal
          assignment={{
            id: 'preview-draft-quiz',
            title: taskForm.title || aiTopic || 'معاينة تجربة كاهوت التفاعلية',
            description: taskForm.description || 'معاينة مباشرة للأسئلة والتأثيرات قبل النشر',
            courseId: taskForm.courseId || 'preview',
            courseName: courses.find(c => c.id === taskForm.courseId)?.name || 'المنهج الدراسي المعتمد',
            totalMarks: taskForm.totalMarks || 100,
            dueDate: taskForm.dueDate,
            evaluationSource: taskForm.evaluationSource || 'تقييم الوزارة المعتمد',
            quizGame: {
              id: 'preview-quiz-draft',
              title: taskForm.title || aiTopic || 'معاينة تجربة كاهوت التفاعلية',
              description: taskForm.description || 'معاينة مباشرة لاختبار كاهوت',
              subject: courses.find(c => c.id === taskForm.courseId)?.name || 'المادة الدراسية',
              grade: aiGrade,
              coverEmoji: '🔥',
              timeLimitDefault: aiTimeLimit,
              questions: interactiveQuestions
            }
          }}
          trainees={trainees}
          onClose={() => setIsPreviewModalOpen(false)}
          onShowToast={showToast}
          onCompleted={(result) => {
            showToast(`أحسنت! اكتملت المعاينة التجريبية بنجاح بنتيجة: ${result.score || 0}`, 'success');
            setIsPreviewModalOpen(false);
          }}
        />
      )}

      {/* ======================================================== */}
      {/* MODAL 4: PRINT ASSIGNMENT & ANSWER KEY MODAL             */}
      {/* ======================================================== */}
      {activePrintModalAssignment && (
        <PrintAssignmentModal
          assignment={activePrintModalAssignment}
          onClose={() => setActivePrintModalAssignment(null)}
        />
      )}

      {/* ======================================================== */}
      {/* MODAL 5: FULL LIVE KAHOOT STUDIO HOST MODAL              */}
      {/* ======================================================== */}
      {isLiveKahootStudioOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-xl overflow-y-auto">
          <div className="max-w-6xl w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-purple-800/80 rounded-3xl p-4 sm:p-6 my-auto shadow-2xl relative">
            <button
              onClick={() => setIsLiveKahootStudioOpen(false)}
              className="absolute top-6 left-6 z-50 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <KahootStudio
              groups={groups}
              courses={courses}
              trainees={trainees}
              onShowToast={showToast}
              embeddedMode={true}
            />
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 6: GROUP ASSIGNMENT COMPLETION & GRADING REPORT    */}
      {/* ======================================================== */}
      {reportAssignment && (() => {
        const targetTrainees = trainees.filter((t) => {
          if (reportAssignment.groupId) return t.groupId === reportAssignment.groupId;
          if (reportAssignment.courseId) return t.courseId === reportAssignment.courseId;
          return true;
        });
        const normTitle = String(reportAssignment.title || '').trim().toLowerCase();
        const rowsData = targetTrainees.map((t) => {
          const sub = homeworks.find(
            (h) =>
              (h.traineeId === t.id || (t.code && h.traineeCode === t.code)) &&
              (String(h.taskTitle || '').trim().toLowerCase() === normTitle ||
                String(h.taskTitle || '').trim().toLowerCase().includes(normTitle))
          );
          return {
            traineeId: t.id,
            name: t.fullName,
            code: t.code,
            submitted: Boolean(sub),
            grade: sub ? Number(sub.grade || 0) : null,
            maxGrade: sub ? Number(sub.maxGrade || reportAssignment.totalMarks || 100) : (reportAssignment.totalMarks || 100),
            submittedAt: sub?.submittedAt ? new Date(sub.submittedAt).toLocaleDateString('ar-EG') : '-',
            statusLabel: sub ? (sub.status === 'late' ? 'تسليم متأخر' : 'تم التسليم') : 'لم يسلم بعد'
          };
        });
        const submittedList = rowsData.filter(r => r.submitted);
        const avgGrade = submittedList.length > 0
          ? Math.round(submittedList.reduce((acc, r) => acc + (r.grade || 0), 0) / submittedList.length)
          : 0;
        const displayedRows = rowsData.filter(r => {
          if (reportStatusFilter === 'submitted') return r.submitted;
          if (reportStatusFilter === 'pending') return !r.submitted;
          return true;
        });
        const handleExportReportExcel = async () => {
          await downloadSingleSheetExcel(
            displayedRows.map(r => ({
              'كود الطالب': r.code,
              'اسم الطالب': r.name,
              'حالة التسليم': r.statusLabel,
              'الدرجة': r.grade !== null ? r.grade : '-',
              'الدرجة الكلية': r.maxGrade,
              'تاريخ التسليم': r.submittedAt
            })),
            `تقرير_${reportAssignment.title || 'الواجب'}`,
            'تقرير الإنجاز'
          );
          showToast('تم تصدير تقرير إنجاز المجموعة بصيغة Excel بنجاح', 'success');
        };
        return (
          <div className="fixed inset-0 z-[115] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <div className="max-w-3xl w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-amber-500" />
                    <span>تقرير إنجاز المجموعة — {reportAssignment.title}</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {reportAssignment.courseName || 'الدورة'} {reportAssignment.groupName ? `• ${reportAssignment.groupName}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReportAssignment(null)}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500 block">إجمالي المجموعة</span>
                  <span className="text-lg font-black text-slate-900 dark:text-white">{rowsData.length}</span>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30">
                  <span className="text-[11px] text-emerald-700 dark:text-emerald-300 block">سلموا الواجب</span>
                  <span className="text-lg font-black text-emerald-700 dark:text-emerald-300">{submittedList.length}</span>
                </div>
                <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30">
                  <span className="text-[11px] text-rose-700 dark:text-rose-300 block">لم يسلموا</span>
                  <span className="text-lg font-black text-rose-700 dark:text-rose-300">{rowsData.length - submittedList.length}</span>
                </div>
                <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30">
                  <span className="text-[11px] text-amber-800 dark:text-amber-300 block">متوسط الدرجات</span>
                  <span className="text-lg font-black text-amber-700 dark:text-amber-300">{avgGrade}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {[
                    { id: 'all', label: `الكل (${rowsData.length})` },
                    { id: 'submitted', label: `تم التسليم (${submittedList.length})` },
                    { id: 'pending', label: `لم يسلم (${rowsData.length - submittedList.length})` }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setReportStatusFilter(tab.id as any)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                        reportStatusFilter === tab.id
                          ? 'bg-amber-500 text-slate-950 font-black'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleExportReportExcel}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تصدير Excel</span>
                </button>
              </div>

              <div className="overflow-y-auto flex-1 border border-slate-200 dark:border-slate-800 rounded-2xl">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-950 font-black text-slate-700 dark:text-slate-200 sticky top-0">
                    <tr>
                      <th className="p-3">الكود</th>
                      <th className="p-3">اسم الطالب</th>
                      <th className="p-3">الحالة</th>
                      <th className="p-3">الدرجة</th>
                      <th className="p-3">تاريخ التسليم</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {displayedRows.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-500 font-bold">لا توجد نتائج مطابقة.</td>
                      </tr>
                    ) : (
                      displayedRows.map(r => (
                        <tr key={r.traineeId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="p-3 font-mono tabular-nums">{r.code}</td>
                          <td className="p-3 font-bold text-slate-900 dark:text-white">{r.name}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                              r.submitted
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                                : 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
                            }`}>
                              {r.statusLabel}
                            </span>
                          </td>
                          <td className="p-3 font-mono tabular-nums font-bold">
                            {r.grade !== null ? `${r.grade} / ${r.maxGrade}` : '-'}
                          </td>
                          <td className="p-3 font-mono tabular-nums text-slate-500">{r.submittedAt}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Smart Linked Group & Parent WhatsApp Dispatch Modal */}
      {dispatchAssignment && (
        <SmartGroupDispatchModal
          isOpen={Boolean(dispatchAssignment)}
          onClose={() => setDispatchAssignment(null)}
          title={dispatchAssignment.title}
          subtitle={`${dispatchAssignment.courseName || 'المنهج الدراسي'}${dispatchAssignment.groupName ? ` · ${dispatchAssignment.groupName}` : ''}`}
          description={dispatchAssignment.description}
          dueDate={dispatchAssignment.dueDate}
          typeLabel={dispatchAssignment.isCupCompetition ? 'كأس النجاح' : 'تكليف وواجب'}
          shareUrl={`${getPublicBaseUrl()}/#student-portal?task=${dispatchAssignment.id}`}
          groups={groups}
          trainees={trainees}
          initialSelectedGroupIds={
            Array.isArray(dispatchAssignment.targetGroupIds) && dispatchAssignment.targetGroupIds.length > 0
              ? dispatchAssignment.targetGroupIds
              : dispatchAssignment.groupId
              ? [dispatchAssignment.groupId]
              : []
          }
          onShowToast={showToast}
        />
      )}

    </div>
  );
};
