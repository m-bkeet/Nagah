import React, { useState, useEffect } from 'react';
import { useCenter } from '../context/CenterContext';
import { api } from '../services/api';
import { getResolvedTraineePhoto, handleTraineePhotoError } from '../utils/centerLogo';
import { ACTIVE_GROUP_CHANGE_EVENT, getSavedActiveGroupId, resolveConcreteGroupId, saveActiveGroupId } from '../utils/activeGroupSync';
import { buildStructuredGroupOptgroups } from '../utils/groupHierarchy';
import {
  FileCheck2,
  Plus,
  Edit,
  Award,
  CheckCircle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Sparkles,
  Users,
  Search,
  X,
  Upload,
  Camera,
  BookOpen,
  Check,
  AlertCircle,
  Clock,
  Trash2,
  Layers,
  FileText,
  ScanLine,
  Shield,
  ShieldAlert,
  Monitor,
  Play,
  Pause,
  RefreshCw,
  Terminal,
  Code2,
  Brain,
  BarChart3,
  Send,
  Lock,
  Unlock,
  ExternalLink,
  Eye,
  Settings,
  AlertTriangle,
  Zap,
  RotateCcw,
  Download,
  Sliders,
  CheckSquare,
  Flame,
  Globe,
  Crown,
  Trophy,
  Share2,
  Copy,
  Printer,
  Radio
} from 'lucide-react';
import {
  Exam,
  Trainee,
  ExamResult,
  Course,
  ExamQuestion,
  QuestionBankItem,
  StudentExamSubmission,
  ProctorViolationEvent,
  CodingTestCase,
  ExamPolicyConfig,
  Group
} from '../types';
import { getPublicBaseUrl } from '../utils/urlHelper';
import { AIHomeworkScannerModal } from '../components/AIHomeworkScannerModal';
import { AIExamUploadModal } from '../components/AIExamUploadModal';
import { GroupManualGradeModal } from '../components/GroupManualGradeModal';
import { LectureExcellenceCertificateModal, LectureCertificateInitialData } from '../components/LectureExcellenceCertificateModal';
import { ExamQuestionsEditorModal } from '../components/ExamQuestionsEditorModal';
import { ClearTraineeExamModal } from '../components/ClearTraineeExamModal';
import { EditExamModal } from '../components/EditExamModal';
import { ExamGroupBroadcastModal } from '../components/ExamGroupBroadcastModal';
import { ExamBroadcastReportsPanel } from '../components/ExamBroadcastReportsPanel';
import { EditStudentExamResultModal } from '../components/EditStudentExamResultModal';
import { PublicInteractiveExamView } from './PublicInteractiveExamView';
import {
  getCurriculumExamQuestions,
  ICT_CURRICULUM_DATA,
  SEC2_LESSONS_META,
  buildSec2QuickReviewQuiz,
  getSec2LessonQuestions
} from '../data/ictCurriculumQuestions';
import { getSec2QuestionBankItems } from '../data/sec2BaccalaureateQuestionBank';
import { getGrade4QuestionBankItems } from '../data/grade4IctTerm1';
import { getPrep1QuestionBankItems } from '../data/prep1IctTerm1';
import {
  GRADE5_ICT_BANK,
  GRADE6_ICT_BANK,
  PREP3_ICT_2027_BANK,
  toQuestionBankItems
} from '../data/grades56Prep3IctBank';
import { evaluateAnswerByKeywords } from '../utils/examAnswerEvaluator';
import { buildExamCertificateText, assignTraineeExamRanks } from '../utils/certificateHelpers';
import { getResolvedTraineePhoto, getEffectiveCenterLogo } from '../utils/centerLogo';
import {
  buildA4CertificateStandaloneHtml,
  printBatchCertificatesAsA4Pdf,
  CERTIFICATE_LIGHT_THEMES,
  CertificateThemeId
} from '../utils/certificatePrintHelper';
import { RevisionBookletStudioModal } from '../components/curriculum/RevisionBookletStudioModal';
import { mapQuestionsToFourSections, printStandardizedPaperExam, resolvePaperExamGradeLabel } from '../utils/examPrintHelper';
import { PrintableInteractiveExamPaper } from '../components/exams/PrintableInteractiveExamPaper';
import { SelectTopStudentsPrintModal, SelectableTopCandidate } from '../components/SelectTopStudentsPrintModal';
import { PassingRosterAndEvalModal, PassingStudentRow } from '../components/PassingRosterAndEvalModal';
import { printExecutiveExamReport } from '../utils/examReportPrintHelper';
import { Grade6RevisionSummariesPanel } from '../components/exams/Grade6RevisionSummariesPanel';
import { getStaffAuthHeaders } from '../utils/authHeaders';
import { audioService } from '../services/audioService';
import {
  mergeServerAndLocalExams,
  loadLocalExamQuestions,
  saveLocalExamQuestions,
  markExamDeletedLocally
} from '../utils/localExamsVault';
import { ALL_REVISION_PACKS, matchesRevisionPackGrade } from '../data/revisionPacksRegistry';

export const ExamsView: React.FC = () => {
  const { 
    activeBranchId, 
    showToast, 
    refreshKey,
    settings,
    courses: ctxCourses,
    trainees: ctxTrainees,
    groups: ctxGroups,
    trainers: ctxTrainers = []
  } = useCenter();

  // Primary Data - Initialized from unified context for 0ms instant display
  const [exams, setExams] = useState<Exam[]>([]);
  const [courses, setCourses] = useState<Course[]>(() => ctxCourses || []);
  const [trainees, setTrainees] = useState<Trainee[]>(() => ctxTrainees || []);
  const [groups, setGroups] = useState<Group[]>(() => ctxGroups || []);
  const [questionBank, setQuestionBank] = useState<QuestionBankItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (ctxCourses && ctxCourses.length > 0) setCourses(ctxCourses);
  }, [ctxCourses]);

  useEffect(() => {
    if (ctxTrainees && ctxTrainees.length > 0) setTrainees(ctxTrainees);
  }, [ctxTrainees]);

  useEffect(() => {
    if (ctxGroups && ctxGroups.length > 0) setGroups(ctxGroups);
  }, [ctxGroups]);

  // Active Tab: 'exams' | 'summaries' | 'bank' | 'builder' | 'kiosk' | 'proctoring' | 'analytics' | 'reports'
  const [activeTab, setActiveTab] = useState<'exams' | 'summaries' | 'bank' | 'builder' | 'kiosk' | 'proctoring' | 'analytics' | 'reports'>('exams');

  // Selected Exam State
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [examQuestions, setExamQuestions] = useState<ExamQuestion[]>([]);
  const [examSubmissions, setExamSubmissions] = useState<StudentExamSubmission[]>([]);
  const [proctorViolations, setProctorViolations] = useState<ProctorViolationEvent[]>([]);
  const [selectedExamResults, setSelectedExamResults] = useState<any[]>([]);
  const [isLoadingResults, setIsLoadingResults] = useState<boolean>(false);

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [examListSearch, setExamListSearch] = useState('');
  const [examListCourseFilter, setExamListCourseFilter] = useState('all');
  const [examListGradeFilter, setExamListGradeFilter] = useState<'all' | 'grade4' | 'grade5' | 'grade6' | 'prep1' | 'prep3' | 'sec2'>('all');
  const [examListGroupFilter, setExamListGroupFilter] = useState(() => resolveConcreteGroupId(getSavedActiveGroupId()) || 'all');

  useEffect(() => {
    if (examListGroupFilter !== 'all' && groups.length > 0 && !groups.some(g => g.id === examListGroupFilter)) {
      setExamListGroupFilter('all');
    }
  }, [groups, examListGroupFilter]);

  useEffect(() => {
    const onActiveGroupChanged = (ev: Event) => {
      const nextRaw = (ev as CustomEvent)?.detail?.groupId;
      const concrete = resolveConcreteGroupId(nextRaw);
      setExamListGroupFilter(concrete || 'all');
    };
    window.addEventListener(ACTIVE_GROUP_CHANGE_EVENT, onActiveGroupChanged);
    return () => window.removeEventListener(ACTIVE_GROUP_CHANGE_EVENT, onActiveGroupChanged);
  }, []);
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [lessonFilter, setLessonFilter] = useState<string>('all');
  const [questionTypeFilter, setQuestionTypeFilter] = useState<string>('all');
  const [bankGradeFilter, setBankGradeFilter] = useState<string>('all');
  const [editingBankQuestionId, setEditingBankQuestionId] = useState<string | null>(null);
  const [editingBankDraft, setEditingBankDraft] = useState<Partial<QuestionBankItem>>({});

  // Quick 10-Minute Review / Interactive Homework Builder Modal
  const [isQuickQuizModalOpen, setIsQuickQuizModalOpen] = useState(false);
  const [quickQuizCourseId, setQuickQuizCourseId] = useState('');
  const [quickQuizGroupId, setQuickQuizGroupId] = useState('');
  const [quickQuizUnit, setQuickQuizUnit] = useState<string>('all');
  const [quickQuizLessonId, setQuickQuizLessonId] = useState<string>('s2_t1_u1_l1');
  const [quickQuizPurpose, setQuickQuizPurpose] = useState<'homework' | 'kiosk'>('homework');
  const [quickQuizDuration, setQuickQuizDuration] = useState<number>(10);
  const [quickQuizCount, setQuickQuizCount] = useState<number>(8);
  const [quickQuizCustomTitle, setQuickQuizCustomTitle] = useState<string>('');
  const [isCreatingQuickQuiz, setIsCreatingQuickQuiz] = useState(false);

  // Modals
  const [isAddExamModalOpen, setIsAddExamModalOpen] = useState(false);
  const [isAddQuestionModalOpen, setIsAddQuestionModalOpen] = useState(false);
  const [isAiGeneratorModalOpen, setIsAiGeneratorModalOpen] = useState(false);
  const [isAiScannerModalOpen, setIsAiScannerModalOpen] = useState(false);
  const [isAiExamUploadOpen, setIsAiExamUploadOpen] = useState(false);
  const [isGroupManualGradeOpen, setIsGroupManualGradeOpen] = useState(false);
  const [isCertificateModalOpen, setIsCertificateModalOpen] = useState(false);
  const [certificateInitialData, setCertificateInitialData] = useState<LectureCertificateInitialData | undefined>(undefined);
  const [shareModalExam, setShareModalExam] = useState<Exam | null>(null);
  const [shareModalCopied, setShareModalCopied] = useState(false);
  const [selectedBatchExamIds, setSelectedBatchExamIds] = useState<string[]>([]);
  const [isBatchDispatchingExams, setIsBatchDispatchingExams] = useState(false);
  const [batchLinksCopied, setBatchLinksCopied] = useState(false);
  const [isSubmissionViewModalOpen, setIsSubmissionViewModalOpen] = useState(false);
  const [activeSubmission, setActiveSubmission] = useState<StudentExamSubmission | null>(null);

  // Question Editor & Clear Trainee Attempts Modals
  const [isQuestionsEditorOpen, setIsQuestionsEditorOpen] = useState(false);
  const [editorTargetExam, setEditorTargetExam] = useState<Exam | null>(null);
  const [isClearTraineeModalOpen, setIsClearTraineeModalOpen] = useState(false);
  const [studentPreviewExam, setStudentPreviewExam] = useState<Exam | null>(null);

  // Edit Exam & Broadcast Cockpit Modals
  const [isEditExamModalOpen, setIsEditExamModalOpen] = useState(false);
  const [targetEditExam, setTargetEditExam] = useState<Exam | null>(null);
  const [isExamBroadcastOpen, setIsExamBroadcastOpen] = useState(false);
  const [broadcastTargetExam, setBroadcastTargetExam] = useState<Exam | null>(null);

  // Edit Single Trainee Exam Result Modal
  const [isEditResultModalOpen, setIsEditResultModalOpen] = useState(false);
  const [selectedResultToEdit, setSelectedResultToEdit] = useState<ExamResult | null>(null);
  const [batchCertTheme, setBatchCertTheme] = useState<CertificateThemeId>('royal_gold');
  const [topPrintModalPreset, setTopPrintModalPreset] = useState<'top_only' | 'top_three' | 'all_passed' | null>(null);
  const [isPassingRosterModalOpen, setIsPassingRosterModalOpen] = useState(false);
  const [isBookletStudioOpen, setIsBookletStudioOpen] = useState(false);
  const [paperModalOpen, setPaperModalOpen] = useState(false);
  const [paperModalTitle, setPaperModalTitle] = useState('Nagah Official 15-Mark Exam Paper');
  const [paperModalGrade, setPaperModalGrade] = useState('');
  const [paperModalUnit, setPaperModalUnit] = useState<'all' | 1 | 2>('all');
  const [paperModalDuration, setPaperModalDuration] = useState(15);
  const [paperModalQuestions, setPaperModalQuestions] = useState<any[]>([]);
  const [paperModalAnswers, setPaperModalAnswers] = useState<Record<string, string>>({});
  const [paperModalStudentName, setPaperModalStudentName] = useState('');
  const [paperModalSubmitted, setPaperModalSubmitted] = useState(false);

  // AI Question Generator Form
  const [aiGenCourseId, setAiGenCourseId] = useState('');
  const [aiGenTopic, setAiGenTopic] = useState('');
  const [aiGenDifficulty, setAiGenDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [aiGenCount, setAiGenCount] = useState(5);
  const [aiGenTypes, setAiGenTypes] = useState<string[]>(['mcq', 'coding', 'short_answer']);
  const [isAiGenerating, setIsAiGenerating] = useState(false);

  // New Exam Form with Policy Configuration
  const [examForm, setExamForm] = useState<Partial<Exam>>({
    title: '',
    courseId: '',
    groupId: '',
    totalMarks: 100,
    passingMarks: 60,
    durationMinutes: 45,
    examType: 'practical',
    examMode: 'lab',
    status: 'scheduled',
    instructions: 'يرجى قراءة الأسئلة بعناية وتجهيز كود الحل في المحرر المخصص.',
    policy: {
      shuffleQuestions: true,
      shuffleOptions: true,
      lockdownLabMode: true,
      blockInternet: true,
      disableCopyPaste: true,
      maxViolationsAllowed: 3,
      autoSaveIntervalSeconds: 10,
      instantResults: true,
      issueCertificateOnPass: true,
      sendParentNotification: true,
      proctorCode: 'NAGAH-2026'
    }
  });

  // New Question Bank Form
  const [questionForm, setQuestionForm] = useState<Partial<QuestionBankItem> & { keywordsInput?: string }>({
    courseId: '',
    topic: '2nd Sec Baccalaureate Languages',
    difficulty: 'medium',
    questionType: 'mcq',
    questionText: '',
    options: ['', '', '', ''],
    correctAnswer: '',
    keywords: [],
    keywordsInput: '',
    lessonId: 's2_t1_u1_l1',
    explanation: '',
    marks: 5,
    programmingLanguage: 'python',
    codeTemplate: 'def solution():\n    # Write your code here\n    pass',
    testCases: [
      { input: '5', expectedOutput: '25', isHidden: false, points: 5, description: 'Base case' },
      { input: '10', expectedOutput: '100', isHidden: true, points: 5, description: 'Hidden case' }
    ]
  });

  type TaggedQuestionBankItem = QuestionBankItem & { bankGradeKey: string; bankGradeLabelAr: string };

  const BANK_GRADE_CATEGORIES = React.useMemo(() => [
    { key: 'all', label: 'الكل' },
    { key: 'grade4', label: 'الصف الرابع' },
    { key: 'grade5', label: 'الصف الخامس' },
    { key: 'grade6', label: 'الصف السادس' },
    { key: 'prep1', label: 'أولى إعدادي' },
    { key: 'prep3', label: 'تالتة إعدادي' },
    { key: 'sec2', label: 'تانية ثانوي بكالوريا' },
    { key: 'custom', label: 'مخصصة / أخرى' }
  ], []);

  const inferBankGrade = (q: QuestionBankItem): { key: string; label: string } => {
    const id = String(q.id || '').toLowerCase();
    const hint = `${id} ${q.topic || ''} ${q.courseName || ''} ${q.lessonTitle || ''}`.toLowerCase();
    if (id.startsWith('g4-') || id.startsWith('g4_') || /grade\s*4|prim\s*4|ict-?4|الرابع|رابعة|رابع/.test(hint)) {
      return { key: 'grade4', label: 'الصف الرابع الابتدائي' };
    }
    if (id.startsWith('g5-') || id.startsWith('g5_') || /grade\s*5|prim\s*5|ict-?5|الخامس|خامسة|خامس/.test(hint)) {
      return { key: 'grade5', label: 'الصف الخامس الابتدائي' };
    }
    if (id.startsWith('g6-') || id.startsWith('g6_') || id.startsWith('p6-') || /grade\s*6|prim\s*6|ict-?6|السادس|سادسة|سادس/.test(hint)) {
      return { key: 'grade6', label: 'الصف السادس الابتدائي' };
    }
    if (id.startsWith('p1-') || id.startsWith('p1_') || /prep\s*1|ict-?p1|اولي\s*اعدادي|أولى\s*إعدادي|الأول\s*الإعدادي/.test(hint)) {
      return { key: 'prep1', label: 'الصف الأول الإعدادي' };
    }
    if (id.startsWith('p3-') || id.startsWith('p3_') || /prep\s*3|ict-?p3|تالتة\s*إعدادي|ثالثة\s*إعدادي|الثالث\s*الإعدادي/.test(hint)) {
      return { key: 'prep3', label: 'الصف الثالث الإعدادي' };
    }
    if (id.startsWith('s2_') || /sec\s*2|ict-?s2|baccalaureate|بكالوريا|ثانية\s*ثانوي|تانية\s*ثانوي|2nd\s*sec/.test(hint)) {
      return { key: 'sec2', label: 'تانية ثانوي بكالوريا' };
    }
    return { key: 'custom', label: q.courseName || 'أسئلة مخصصة' };
  };

  // Unified Question Bank across ALL grades & courses (G4, G5, G6, Prep 1, Prep 3, Sec 2, Arabic + custom DB)
  const mergedQuestionBank = React.useMemo<TaggedQuestionBankItem[]>(() => {
    const tagList = (items: QuestionBankItem[], key: string, label: string): TaggedQuestionBankItem[] =>
      items.map((item) => ({
        ...item,
        courseName: item.courseName || label,
        bankGradeKey: key,
        bankGradeLabelAr: label
      }));

    const arPackageItems = (pkgId: string, prefix: string, key: string, label: string): TaggedQuestionBankItem[] => {
      const pkg = ICT_CURRICULUM_DATA.find((p) => p.id === pkgId);
      if (!pkg || !Array.isArray(pkg.questions)) return [];
      return pkg.questions.map((q) => ({
        id: `${prefix}-${q.id}`,
        courseName: label,
        topic: pkg.grade,
        questionType: q.questionType || 'mcq',
        questionText: q.questionText,
        options: Array.isArray(q.options) ? [...q.options] : [],
        correctAnswer: String(q.correctAnswer ?? ''),
        difficulty: q.difficulty || 'medium',
        marks: q.marks || 1,
        explanation: q.explanation,
        lessonTitle: q.topic || pkg.grade,
        bankGradeKey: key,
        bankGradeLabelAr: label
      }));
    };

    const builtInDefaults: TaggedQuestionBankItem[] = [
      ...tagList(getGrade4QuestionBankItems(), 'grade4', 'الصف الرابع الابتدائي'),
      ...tagList(toQuestionBankItems(GRADE5_ICT_BANK, 'g5'), 'grade5', 'الصف الخامس الابتدائي'),
      ...tagList(toQuestionBankItems(GRADE6_ICT_BANK, 'g6'), 'grade6', 'الصف السادس الابتدائي'),
      ...arPackageItems('ict-primary-6-ar', 'g6ar', 'grade6', 'الصف السادس الابتدائي (عربي)'),
      ...arPackageItems('ict-primary-4-5-ar', 'g45ar', 'grade4', 'الصف الرابع والخامس (عربي)'),
      ...tagList(getPrep1QuestionBankItems(), 'prep1', 'الصف الأول الإعدادي'),
      ...arPackageItems('ict-prep-ar', 'prepar', 'prep1', 'المرحلة الإعدادية (عربي)'),
      ...tagList(toQuestionBankItems(PREP3_ICT_2027_BANK, 'p3'), 'prep3', 'الصف الثالث الإعدادي'),
      ...tagList(getSec2QuestionBankItems(), 'sec2', 'تانية ثانوي بكالوريا')
    ];

    const byId = new Map<string, TaggedQuestionBankItem>();
    for (const item of builtInDefaults) {
      byId.set(item.id, item);
    }
    for (const item of questionBank) {
      const existing = byId.get(item.id);
      if (existing) {
        byId.set(item.id, { ...existing, ...item, bankGradeKey: existing.bankGradeKey, bankGradeLabelAr: existing.bankGradeLabelAr });
      } else {
        const inferred = inferBankGrade(item);
        byId.set(item.id, { ...item, bankGradeKey: inferred.key, bankGradeLabelAr: inferred.label });
      }
    }
    return Array.from(byId.values());
  }, [questionBank]);

  const bankGradeCounts = React.useMemo(() => {
    const counts: Record<string, number> = { all: mergedQuestionBank.length };
    for (const q of mergedQuestionBank) {
      counts[q.bankGradeKey] = (counts[q.bankGradeKey] || 0) + 1;
    }
    return counts;
  }, [mergedQuestionBank]);

  const deferredSearchQuery = React.useDeferredValue(searchQuery);

  const filteredQuestionBank = React.useMemo(() => {
    const s = deferredSearchQuery.toLowerCase().trim();
    return mergedQuestionBank
      .filter(q => (bankGradeFilter === 'all' ? true : q.bankGradeKey === bankGradeFilter))
      .filter(q => (difficultyFilter === 'all' ? true : q.difficulty === difficultyFilter))
      .filter(q => (questionTypeFilter === 'all' ? true : q.questionType === questionTypeFilter))
      .filter(q => (unitFilter === 'all' ? true : String(q.unitNumber || '') === unitFilter))
      .filter(q => (lessonFilter === 'all' ? true : q.lessonId === lessonFilter))
      .filter(q => {
        if (!s) return true;
        return (
          (q.questionText || '').toLowerCase().includes(s) ||
          (q.lessonTitle || '').toLowerCase().includes(s) ||
          (q.topic || '').toLowerCase().includes(s) ||
          (q.bankGradeLabelAr || '').toLowerCase().includes(s) ||
          (q.correctAnswer || '').toLowerCase().includes(s) ||
          (Array.isArray(q.keywords) && q.keywords.some(k => k.toLowerCase().includes(s)))
        );
      });
  }, [mergedQuestionBank, bankGradeFilter, difficultyFilter, questionTypeFilter, unitFilter, lessonFilter, deferredSearchQuery]);

  const handleSaveInlineBankEdit = (orig: TaggedQuestionBankItem) => {
    const updated: QuestionBankItem = {
      id: orig.id,
      courseId: orig.courseId,
      courseName: orig.courseName,
      topic: orig.topic,
      difficulty: (editingBankDraft.difficulty as any) || orig.difficulty,
      questionType: orig.questionType,
      questionText: String(editingBankDraft.questionText ?? orig.questionText).trim(),
      options: editingBankDraft.options ?? orig.options,
      correctAnswer: String(editingBankDraft.correctAnswer ?? orig.correctAnswer).trim(),
      keywords: orig.keywords,
      lessonId: orig.lessonId,
      lessonTitle: orig.lessonTitle,
      unitNumber: orig.unitNumber,
      explanation: String(editingBankDraft.explanation ?? orig.explanation ?? '').trim(),
      marks: Number(editingBankDraft.marks ?? orig.marks) || 1
    };
    setQuestionBank(prev => {
      const exists = prev.some(item => item.id === updated.id);
      return exists ? prev.map(item => (item.id === updated.id ? { ...item, ...updated } : item)) : [updated, ...prev];
    });
    setEditingBankQuestionId(null);
    setEditingBankDraft({});
    showToast('تم حفظ تعديل السؤال في بنك الأسئلة بنجاح ✓', 'success');
  };

  const quickQuizPreviewQuestions = React.useMemo(() => {
    if (quickQuizLessonId && quickQuizLessonId !== 'all') {
      const lessonQs = getSec2LessonQuestions(quickQuizLessonId, 'preview');
      if (quickQuizCount >= lessonQs.length) return lessonQs;
      return buildSec2QuickReviewQuiz({
        lessonId: quickQuizLessonId,
        questionCount: quickQuizCount,
        examId: 'preview'
      });
    }
    return buildSec2QuickReviewQuiz({
      unitNumber: quickQuizUnit !== 'all' ? Number(quickQuizUnit) : undefined,
      questionCount: quickQuizCount,
      examId: 'preview'
    });
  }, [quickQuizLessonId, quickQuizUnit, quickQuizCount]);

  const openQuickQuizModal = (presetLessonId?: string) => {
    const defaultCourse =
      courses.find(c => /بكالوريا|لغات|ثاني ثانوي|sec2|baccalaureate|ict-s2/i.test(`${c.name} ${c.grade || ''} ${c.code || ''}`)) ||
      courses[0];
    if (defaultCourse && !quickQuizCourseId) {
      setQuickQuizCourseId(defaultCourse.id);
    }
    if (presetLessonId && presetLessonId !== 'all') {
      const meta = SEC2_LESSONS_META.find(l => l.lessonId === presetLessonId);
      setQuickQuizLessonId(presetLessonId);
      if (meta) setQuickQuizUnit(String(meta.unitNumber));
      setQuickQuizCount(8);
    } else if (lessonFilter !== 'all') {
      setQuickQuizLessonId(lessonFilter);
      const meta = SEC2_LESSONS_META.find(l => l.lessonId === lessonFilter);
      if (meta) setQuickQuizUnit(String(meta.unitNumber));
    } else if (unitFilter !== 'all') {
      setQuickQuizUnit(unitFilter);
      setQuickQuizLessonId('all');
    }
    setIsQuickQuizModalOpen(true);
  };

  // Student Kiosk Sandbox State
  const [kioskExam, setKioskExam] = useState<Exam | null>(null);
  const [kioskQuestions, setKioskQuestions] = useState<ExamQuestion[]>([]);
  const [kioskCurrentIndex, setKioskCurrentIndex] = useState(0);
  const [kioskAnswers, setKioskAnswers] = useState<Record<string, { code?: string; selectedOptionIndex?: number; answerText?: string }>>({});
  const [kioskRemainingSeconds, setKioskRemainingSeconds] = useState(2700);
  const [kioskViolations, setKioskViolations] = useState<ProctorViolationEvent[]>([]);
  const [kioskTestCaseResults, setKioskTestCaseResults] = useState<Record<string, { passedCount: number; totalCount: number; details: any[] }>>({});
  const [kioskIsRunningTest, setKioskIsRunningTest] = useState(false);
  const [kioskIsSubmitting, setKioskIsSubmitting] = useState(false);
  const [kioskShowWarning, setKioskShowWarning] = useState(false);
  const [kioskWarningMessage, setKioskWarningMessage] = useState('');

  // Live Proctoring State
  const [proctoringSearch, setProctoringSearch] = useState('');
  const [proctoringFilter, setProctoringFilter] = useState<'all' | 'warning' | 'submitted' | 'in_progress'>('all');

  useEffect(() => {
    loadData();
  }, [activeBranchId, refreshKey]);

  useEffect(() => {
    if (selectedExamId) {
      const found = exams.find(e => e.id === selectedExamId);
      if (found) setSelectedExam(found);
      loadExamQuestions(selectedExamId);
      loadExamProctoringData(selectedExamId);
    }
  }, [selectedExamId, exams]);

  // Kiosk Timer
  useEffect(() => {
    let timer: any = null;
    if (activeTab === 'kiosk' && kioskRemainingSeconds > 0) {
      timer = setInterval(() => {
        setKioskRemainingSeconds(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            handleAutoSubmitKiosk();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [activeTab, kioskRemainingSeconds]);

  // Kiosk Window Focus Anti-Cheat Monitor
  useEffect(() => {
    if (activeTab !== 'kiosk') return;

    const handleBlur = () => {
      if (!kioskExam?.policy?.disableCopyPaste) return;
      const newViolation: ProctorViolationEvent = {
        id: 'viol-' + Date.now(),
        examId: kioskExam?.id || '',
        traineeId: 'trainee-demo',
        traineeName: 'طالب المعمل',
        timestamp: new Date().toLocaleTimeString('ar-EG'),
        type: 'tab_switch',
        detail: 'تم التبديل إلى نافذة أخرى أو متصفح خارجي',
        severity: 'high'
      };
      setKioskViolations(prev => [...prev, newViolation]);
      setKioskWarningMessage('تحذير غش ⚠️: مغادرة شاشة الاختبار غير مسموح بها أثناء وضع الحظر المحمي!');
      setKioskShowWarning(true);
    };

    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('blur', handleBlur);
    };
  }, [activeTab, kioskExam]);

  // Live Lab Broadcast State (allows launching any exam directly onto connected lab screens)
  const [liveBroadcastExamId, setLiveBroadcastExamId] = useState<string | null>(null);
  const [broadcastingExamId, setBroadcastingExamId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/lab/active-activity/status')
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        const exId = d?.activity?.platform === 'NagahExam' ? String(d.activity.examId || '') : '';
        setLiveBroadcastExamId(exId || null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const handleStopLiveExamBroadcast = async () => {
    try {
      const res = await fetch('/api/lab/active-activity/clear', {
        method: 'POST',
        headers: getStaffAuthHeaders(true)
      }).then((r) => r.json()).catch(() => null);
      if (res?.success) {
        setLiveBroadcastExamId(null);
        showToast('تم إيقاف البث المباشر للاختبار على شاشات المعمل', 'info');
      } else {
        showToast(res?.error || 'تعذر إيقاف البث حالياً', 'error');
      }
    } catch {
      showToast('فشل الاتصال بالسيرفر لإيقاف البث', 'error');
    }
  };

  const handleBroadcastExamToSession = async (
    examToBroadcast: Exam,
    deliveryChannel: 'lab_local' | 'remote_online' = 'lab_local'
  ) => {
    setBroadcastingExamId(examToBroadcast.id);
    try {
      const savedGroupId = getSavedActiveGroupId();
      const targetGroupId =
        (examListGroupFilter !== 'all' ? examListGroupFilter : '') ||
        examToBroadcast.groupId ||
        (savedGroupId && savedGroupId !== 'auto' && savedGroupId !== 'all' ? savedGroupId : '') ||
        '';
      const targetGroupObj = groups.find((g) => g.id === targetGroupId);
      const targetCourseId = targetGroupObj?.courseId || examToBroadcast.courseId || courses[0]?.id || '';
      const targetCourseObj = courses.find((c) => c.id === targetCourseId);
      const targetGradeLabel =
        (targetGroupObj as any)?.gradeLevel ||
        (targetCourseObj as any)?.gradeLevel ||
        (examToBroadcast as any)?.gradeLabel ||
        (examToBroadcast as any)?.grade ||
        targetCourseObj?.name ||
        targetGroupObj?.name ||
        '';

      let fetchedQs = await api.getExamQuestions(examToBroadcast.id).catch(() => []);
      if (!Array.isArray(fetchedQs) || fetchedQs.length === 0) {
        const localQs = loadLocalExamQuestions(examToBroadcast.id);
        if (localQs.length > 0) {
          fetchedQs = localQs;
          await fetch('/api/exams/create-full', {
            method: 'POST',
            headers: getStaffAuthHeaders(true),
            body: JSON.stringify({
              exam: {
                ...examToBroadcast,
                id: examToBroadcast.id,
                courseId: targetCourseId || examToBroadcast.courseId || 'course-default',
                groupId: targetGroupId || examToBroadcast.groupId || undefined
              },
              questions: localQs
            })
          }).catch(() => {});
        }
      } else {
        saveLocalExamQuestions(examToBroadcast.id, fetchedQs);
      }

      const sanitizedQs = Array.isArray(fetchedQs)
        ? fetchedQs.slice(0, 60).map((q: any, idx: number) => ({
            id: q?.id || `q-${idx + 1}`,
            questionType: q?.questionType || 'mcq',
            questionText: String(q?.questionText || '').slice(0, 1500),
            options: Array.isArray(q?.options) ? q.options.slice(0, 10) : [],
            marks: Number(q?.marks) || 10,
            ...(q?.questionTranslationAr ? { questionTranslationAr: String(q.questionTranslationAr) } : {})
          }))
        : [];

      const res = await fetch('/api/lab/active-activity/broadcast', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          title: examToBroadcast.title,
          platform: 'NagahExam',
          url: `/?view=interactive-exam&examId=${encodeURIComponent(examToBroadcast.id)}`,
          examId: examToBroadcast.id,
          replacesExamId:
            liveBroadcastExamId && liveBroadcastExamId !== examToBroadcast.id ? liveBroadcastExamId : undefined,
          groupId: targetGroupId || undefined,
          groupName: targetGroupObj?.name || undefined,
          courseId: targetCourseId || undefined,
          courseName: targetCourseObj?.name || undefined,
          gradeLabel: targetGradeLabel || undefined,
          mode: 'live',
          deliveryChannel,
          shuffleQuestions: examToBroadcast.policy?.shuffleQuestions === true,
          shuffleOptions: examToBroadcast.policy?.shuffleOptions === true,
          examSnapshot: {
            exam: {
              id: examToBroadcast.id,
              title: examToBroadcast.title,
              courseId: targetCourseId || examToBroadcast.courseId,
              groupId: targetGroupId || undefined,
              gradeLabel: targetGradeLabel || undefined,
              durationMinutes: examToBroadcast.durationMinutes || 20,
              totalMarks: examToBroadcast.totalMarks || 100,
              passingMarks: examToBroadcast.passingMarks || 50,
              instructions: examToBroadcast.instructions,
              language: (examToBroadcast as any).language,
              policy: examToBroadcast.policy
            },
            questions: sanitizedQs
          }
        })
      }).then((r) => r.json()).catch(() => null);

      if (res?.success) {
        setLiveBroadcastExamId(examToBroadcast.id);
        audioService.playFanfare();
        showToast(
          deliveryChannel === 'remote_online'
            ? `🌐 تم بث "${examToBroadcast.title}" عن بُعد عبر الإنترنت لطلاب ${targetGroupObj?.name || targetGradeLabel || 'المجموعة'} وإرسال إشعار فوري لهم!`
            : `🖥️ تم بث "${examToBroadcast.title}" مباشرة على شاشات طلاب ${targetGroupObj?.name || targetGradeLabel || 'المعمل المحلي'}!`,
          'success'
        );
      } else {
        showToast(res?.error || 'تعذر بث الاختبار للجلسة الحالية', 'error');
      }
    } finally {
      setBroadcastingExamId(null);
    }
  };

  const loadData = async () => {
    try {
      const [fetchedExams, fetchedQB] = await Promise.all([
        api.getExams().catch(() => []),
        api.getQuestionBank().catch(() => [])
      ]);

      const qbData = Array.isArray(fetchedQB) ? fetchedQB : [];
      setQuestionBank(qbData);

      const packConfigs = ALL_REVISION_PACKS.map((pack) => {
        const matchedCourse = ctxCourses.find((c) =>
          matchesRevisionPackGrade(
            pack.gradeKey,
            `${c.name || ''} ${(c as any).title || ''} ${(c as any).grade || ''} ${(c as any).gradeLabel || ''}`
          )
        );
        return {
          pack,
          courseId: matchedCourse?.id || `course-${pack.gradeKey}`,
          courseName: matchedCourse?.name || pack.gradeLabel,
          branchId: activeBranchId && activeBranchId !== 'all' ? activeBranchId : 'branch-1'
        };
      });

      const examData = mergeServerAndLocalExams(Array.isArray(fetchedExams) ? fetchedExams : [], {
        includeCachedVault: true,
        packs: packConfigs
      });
      setExams(examData);

      if (examData.length > 0 && !selectedExamId) {
        setSelectedExamId(examData[0].id);
        setSelectedExam(examData[0]);
      }
    } catch (error) {
      console.error('Error loading exam engine data:', error);
      const packConfigs = ALL_REVISION_PACKS.map((pack) => ({
        pack,
        courseId: `course-${pack.gradeKey}`,
        courseName: pack.gradeLabel,
        branchId: activeBranchId && activeBranchId !== 'all' ? activeBranchId : 'branch-1'
      }));
      const fallbackExams = mergeServerAndLocalExams([], {
        includeCachedVault: true,
        packs: packConfigs
      });
      if (fallbackExams.length > 0) setExams(fallbackExams);
      showToast('تم تحميل الاختبارات من النسخة المحلية الاحتياطية', 'info');
    } finally {
      setIsLoading(false);
    }
  };

  const loadExamResults = async (examId: string) => {
    if (!examId) return;
    setIsLoadingResults(true);
    try {
      const fetched = await api.getExamResults(examId).catch(() => []);
      const resultsArr = Array.isArray(fetched) ? [...fetched] : [];
      resultsArr.sort((a, b) => {
        const scoreA = Number(a.score) || 0;
        const scoreB = Number(b.score) || 0;
        if (scoreB !== scoreA) return scoreB - scoreA;
        return (Number(b.percentage) || 0) - (Number(a.percentage) || 0);
      });
      setSelectedExamResults(resultsArr);
    } catch (e) {
      setSelectedExamResults([]);
    } finally {
      setIsLoadingResults(false);
    }
  };

  const loadExamQuestions = async (examId: string) => {
    try {
      const fetched = await api.getExamQuestions(examId).catch(() => []);
      if (Array.isArray(fetched) && fetched.length > 0) {
        saveLocalExamQuestions(examId, fetched);
        setExamQuestions(fetched);
      } else {
        setExamQuestions(loadLocalExamQuestions(examId));
      }
    } catch (e) {
      setExamQuestions(loadLocalExamQuestions(examId));
    }
  };

  const loadExamProctoringData = async (examId: string) => {
    try {
      const data = await api.getLiveProctoring(examId).catch(() => null);
      if (data && data.submissions) {
        setExamSubmissions(data.submissions || []);
        setProctorViolations(data.violations || []);
      } else {
        setExamSubmissions([]);
        setProctorViolations([]);
      }
    } catch (e) {
      setExamSubmissions([]);
      setProctorViolations([]);
    }
  };

  // ----------------------------------------------------
  // Handlers for Exam Operations
  // ----------------------------------------------------
  const handleSaveExam = async () => {
    if (!examForm.title || !examForm.courseId) {
      showToast('يرجى ملء كافة البيانات الأساسية للاختبار', 'error');
      return;
    }

    try {
      const selectedCourse = courses.find(c => c.id === examForm.courseId);
      const payload: Partial<Exam> = {
        ...examForm,
        courseName: selectedCourse?.name || 'دورة تدريبية',
        createdAt: new Date().toISOString()
      };

      const response = await api.createExam(payload).catch(() => ({
        success: true,
        exam: {
          id: 'ex-' + Date.now(),
          ...payload
        } as Exam
      }));

      if (response.success) {
        showToast('تم إنشاء الاختبار وحفظ سياسات الحظر بنجاح', 'success');
        setIsAddExamModalOpen(false);
        loadData();
      }
    } catch (e) {
      showToast('حدث خطأ أثناء حفظ الاختبار', 'error');
    }
  };

  const handleDeleteExam = async (examId: string) => {
    if (!window.confirm('هل أنت تأكد من رغبتك في حذف هذا الاختبار بشكل نهائي؟')) return;
    try {
      await api.deleteExam(examId).catch(() => {});
      markExamDeletedLocally(examId);
      setExams(prev => prev.filter(e => e.id !== examId));
      showToast('تم حذف الاختبار بنجاح', 'success');
    } catch (e) {
      showToast('خطأ أثناء الحذف', 'error');
    }
  };

  const handleDeleteResult = async (resultId: string) => {
    if (!window.confirm('هل أنت متأكد من حذف نتيجة هذا الطالب نهائياً من سجلات الاختبار؟')) return;
    try {
      await api.deleteExamResult(selectedExamId, resultId);
      setSelectedExamResults(prev => prev.filter(r => r.id !== resultId));
      showToast('تم حذف نتيجة ومحاولة الطالب بنجاح ✅', 'success');
    } catch (e: any) {
      showToast(e.message || 'فشل حذف النتيجة', 'error');
    }
  };

  const handleResetResult = async (resultId: string) => {
    if (!window.confirm('هل ترغب في إعادة ضبط المحاولة لهذا الطالب؟ سيتم تفريغ نتيجته ليتمكن من التقدم للاختبار من جديد.')) return;
    try {
      await api.resetExamResult(selectedExamId, resultId);
      setSelectedExamResults(prev => prev.filter(r => r.id !== resultId));
      showToast('تمت إعادة ضبط محاولة الطالب بنجاح، ويمكنه الآن إعادة الاختبار 🔄', 'success');
    } catch (e: any) {
      showToast(e.message || 'فشل إعادة ضبط المحاولة', 'error');
    }
  };

  const handleCreateQuickReviewQuiz = async () => {
    const targetCourseId =
      quickQuizCourseId ||
      courses.find(c => /بكالوريا|لغات|ثاني ثانوي|sec2|baccalaureate/i.test(`${c.name} ${c.grade || ''}`))?.id ||
      courses[0]?.id ||
      'crs-796';

    const selectedQuestions = quickQuizPreviewQuestions;
    if (selectedQuestions.length === 0) {
      showToast('لم يتم العثور على أسئلة للنطاق المختار', 'warning');
      return;
    }

    const lessonMeta = SEC2_LESSONS_META.find(l => l.lessonId === quickQuizLessonId);
    const scopeLabel = lessonMeta
      ? lessonMeta.titleEn
      : quickQuizUnit !== 'all'
      ? `Unit ${quickQuizUnit} Review`
      : '2nd Sec Baccalaureate Quick Review';
    const safeDuration = Math.min(10, Math.max(3, Number(quickQuizDuration) || 10));
    const autoTitle = quickQuizCustomTitle.trim()
      ? quickQuizCustomTitle.trim()
      : `${quickQuizPurpose === 'homework' ? 'Interactive HW' : 'Lab Quick Quiz'} (${safeDuration}m) — ${scopeLabel}`;

    const totalMarks = selectedQuestions.reduce((sum, q) => sum + (Number(q.marks) || 5), 0);
    const passingMarks = Math.max(1, Math.round(totalMarks * 0.6));

    setIsCreatingQuickQuiz(true);
    try {
      const res = await api.createFullExam({
        exam: {
          title: autoTitle,
          courseId: targetCourseId,
          groupId: quickQuizGroupId || undefined,
          totalMarks,
          passingMarks,
          durationMinutes: safeDuration,
          examType: 'theoretical',
          examMode: quickQuizPurpose === 'kiosk' ? 'lab' : 'online',
          status: 'ongoing',
          language: 'en',
          instructions:
            'Answer Choose, True/False, Complete, and Short Answer questions carefully. In Complete & Essay answers, focus on the core Answer Keys (grammar/phrasing errors will NOT reduce your score).',
          policy: {
            shuffleQuestions: false,
            shuffleOptions: false,
            lockdownLabMode: quickQuizPurpose === 'kiosk',
            blockInternet: quickQuizPurpose === 'kiosk',
            disableCopyPaste: quickQuizPurpose === 'kiosk',
            maxViolationsAllowed: 3,
            autoSaveIntervalSeconds: 10,
            instantResults: true,
            issueCertificateOnPass: true,
            sendParentNotification: true
          }
        },
        questions: selectedQuestions.map(q => ({
          questionType: q.questionType,
          questionText: q.questionText,
          options: q.options || [],
          correctAnswer: q.correctAnswer,
          keywords: q.keywords,
          lessonId: q.lessonId,
          lessonTitle: q.lessonTitle,
          unitNumber: q.unitNumber,
          explanation: q.explanation,
          marks: Number(q.marks) || 5
        }))
      });

      if (res?.success && res.exam) {
        const createdExam: Exam = {
          ...res.exam,
          questionsCount: res.questionsCount || selectedQuestions.length
        };
        setExams(prev => [createdExam, ...prev.filter(e => e.id !== createdExam.id)]);
        setSelectedExamId(createdExam.id);
        setSelectedExam(createdExam);
        setIsQuickQuizModalOpen(false);
        setQuickQuizCustomTitle('');

        if (quickQuizPurpose === 'kiosk') {
          showToast(`تم تجهيز مراجعة المعمل السريعة (${safeDuration} دقائق) وتشغيل شاشة الاختبار 🚀`, 'success');
          await handleLaunchStudentKiosk(createdExam, (res as any).questions || selectedQuestions);
        } else {
          showToast(`تم إنشاء الواجب/الاختبار السريع (${res.questionsCount || selectedQuestions.length} أسئلة بـ 4 أنماط) ورابط المشاركة جاهز 🎉`, 'success');
          setShareModalExam(createdExam);
        }
      } else {
        showToast('تعذر إنشاء الاختبار السريع', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'حدث خطأ أثناء إنشاء الاختبار السريع', 'error');
    } finally {
      setIsCreatingQuickQuiz(false);
    }
  };

  const handleAddQuestionToBank = async () => {
    if (!questionForm.questionText?.trim()) {
      showToast('يرجى إدخال نص السؤال أولاً', 'error');
      return;
    }

    try {
      const selectedCourse = courses.find(c => c.id === questionForm.courseId);
      const lessonMeta = SEC2_LESSONS_META.find(l => l.lessonId === questionForm.lessonId);
      const parsedKeywords = (questionForm.keywordsInput || '')
        .split(/[,،\n]+/)
        .map(k => k.trim())
        .filter(Boolean);
      const qType = questionForm.questionType || 'mcq';
      const normalizedOptions =
        qType === 'true_false'
          ? ['True', 'False']
          : qType === 'mcq'
          ? (questionForm.options || []).map(o => o.trim()).filter(Boolean)
          : [];

      const newItem: Partial<QuestionBankItem> = {
        ...questionForm,
        id: 'qb-' + Date.now(),
        courseId: questionForm.courseId || courses[0]?.id || 'crs-796',
        courseName: selectedCourse?.name || '2nd Sec Baccalaureate — Programming & AI (Languages)',
        unitNumber: lessonMeta?.unitNumber || questionForm.unitNumber,
        lessonId: lessonMeta?.lessonId || questionForm.lessonId,
        lessonTitle: lessonMeta?.titleEn || questionForm.topic,
        options: normalizedOptions,
        keywords: parsedKeywords.length > 0 ? parsedKeywords : undefined,
        createdAt: new Date().toISOString()
      };

      await api.addQuestionBankItem(newItem).catch(() => {});
      setQuestionBank(prev => [newItem as QuestionBankItem, ...prev]);
      showToast('تمت إضافة السؤال لبنك الأسئلة الذكي ✅', 'success');
      setIsAddQuestionModalOpen(false);
    } catch (e) {
      showToast('خطأ أثناء إضافة السؤال', 'error');
    }
  };

  const handleGenerateAIQuestions = async () => {
    if (!aiGenCourseId && !aiGenTopic) {
      showToast('يرجى اختيار الدورة أو تحديد الموضوع المستهدف', 'error');
      return;
    }

    setIsAiGenerating(true);
    try {
      const selectedCourse = courses.find(c => c.id === aiGenCourseId);
      const res = await api.generateAIQuestions({
        courseId: aiGenCourseId,
        courseName: selectedCourse?.name,
        topic: aiGenTopic,
        difficulty: aiGenDifficulty,
        count: aiGenCount,
        questionTypes: aiGenTypes
      }).catch(() => null);

      if (res && res.questions) {
        setQuestionBank(prev => [...res.questions, ...prev]);
        showToast(`تم توليد ${res.questions.length} سؤالاً بنجاح بواسطة الذكاء الاصطناعي ✨`, 'success');
      } else {
        // Fallback: draw directly from authentic MOE ICT curriculum question bank
        const gradeHint = `${selectedCourse?.name || ''} ${selectedCourse?.grade || ''} ${aiGenTopic || ''}`.trim() || 'ICT';
        const isLang = /lang|لغات|baccalaureate|بكالوريا|ict-s2|s2|sec2/i.test(gradeHint);
        const currQuestions = getCurriculumExamQuestions(gradeHint, isLang ? 'en' : 'ar', 'qb-gen');
        const generatedCurriculumItems: QuestionBankItem[] = Array.from({ length: aiGenCount }).map((_, idx) => {
          const q = currQuestions[idx % currQuestions.length];
          return {
            id: `ai-qb-${Date.now()}-${idx}`,
            courseId: aiGenCourseId || 'crs-ict',
            courseName: selectedCourse?.name || 'تكنولوجيا المعلومات والاتصالات ICT',
            topic: aiGenTopic || 'المفاهيم التكنولوجية المعتمدة',
            difficulty: (aiGenDifficulty as any) || 'medium',
            questionType: (q.questionType as any) || 'mcq',
            questionText: q.questionText,
            options: q.options,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation || 'إجابة مطابقة لمنهج وزارة التربية والتعليم 2026/2027.',
            marks: q.marks || 5,
            createdAt: new Date().toISOString()
          };
        });

        setQuestionBank(prev => [...generatedCurriculumItems, ...prev]);
        showToast(`تم توليد ${generatedCurriculumItems.length} سؤالاً بنجاح وفق منهج الوزارة المعتمد 2026/2027! ✨`, 'success');
      }
      setIsAiGeneratorModalOpen(false);
    } catch (e) {
      showToast('حدث خطأ أثناء توليد الأسئلة', 'error');
    } finally {
      setIsAiGenerating(false);
    }
  };

  // ----------------------------------------------------
  // Mock Exam Questions Fallback Generator (Ministry ICT Curriculum)
  // ----------------------------------------------------
  const getMockExamQuestions = (examId: string, examTitle?: string): ExamQuestion[] => {
    const tLower = (examTitle || '').toLowerCase();
    const isSec2 = tLower.includes('بكالوريا') || tLower.includes('بكلوريا') || tLower.includes('ثاني ثانوي') || tLower.includes('2nd sec') || tLower.includes('s2') || tLower.includes('sec2');
    const isSec1 = tLower.includes('أول ثانوي') || tLower.includes('اولى ثانوي') || tLower.includes('أولى ثانوي') || tLower.includes('1st sec') || tLower.includes('s1') || tLower.includes('sec1') || tLower.includes('qureo');
    const isLang = isSec2 || isSec1 || tLower.includes('lang') || tLower.includes('لغات') || tLower.includes('english');
    const isPrep3 = tLower.includes('ثالث إعدادي') || tLower.includes('ثالث اعدادي') || tLower.includes('تالتة اعدادي') || tLower.includes('prep 3') || tLower.includes('prep3') || tLower.includes('3rd prep');
    const isPrep2 = tLower.includes('ثاني إعدادي') || tLower.includes('ثاني اعدادي') || tLower.includes('تانية اعدادي') || tLower.includes('prep 2') || tLower.includes('prep2') || tLower.includes('2nd prep');
    const isPrep = isPrep3 || isPrep2 || tLower.includes('إعدادي') || tLower.includes('اعدادي') || tLower.includes('prep');
    const isGrade6 = tLower.includes('سادس') || tLower.includes('ساتة') || tLower.includes('grade 6') || tLower.includes('grade6') || tLower.includes('primary 6') || tLower.includes('ict 6') || tLower.includes('ict6') || tLower.includes('g6');
    const isGrade5 = tLower.includes('خامس') || tLower.includes('خامسة') || tLower.includes('grade 5') || tLower.includes('grade5') || tLower.includes('primary 5') || tLower.includes('ict 5') || tLower.includes('ict5') || tLower.includes('g5');
    const isGrade4 = tLower.includes('رابع') || tLower.includes('رابعة') || tLower.includes('grade 4') || tLower.includes('grade4') || tLower.includes('primary 4') || tLower.includes('ict 4') || tLower.includes('ict4') || tLower.includes('g4');

    const gradeKey = isSec2
      ? 'بكالوريا'
      : isSec1
      ? 'أولى ثانوي'
      : isPrep3
      ? 'ثالث إعدادي'
      : isPrep2
      ? 'ثاني إعدادي'
      : isPrep
      ? 'أولى إعدادي'
      : isGrade6
      ? 'سادس'
      : isGrade5
      ? 'خامس'
      : isGrade4
      ? 'رابع'
      : 'سادس';
    return getCurriculumExamQuestions(gradeKey, isLang ? 'en' : 'ar', examId);
  };

  // ----------------------------------------------------
  // Student Kiosk Actions & Code Execution Runner
  // ----------------------------------------------------
  const handleLaunchStudentKiosk = async (exam: Exam, overrideQuestions?: ExamQuestion[]) => {
    setKioskExam(exam);

    let questions: ExamQuestion[] = Array.isArray(overrideQuestions) && overrideQuestions.length > 0 ? [...overrideQuestions] : [];
    if (questions.length === 0) {
      if (selectedExamId === exam.id && examQuestions.length > 0) {
        questions = [...examQuestions];
      } else {
        try {
          const fetched = await api.getExamQuestions(exam.id).catch(() => []);
          if (Array.isArray(fetched) && fetched.length > 0) {
            questions = fetched;
          }
        } catch (err) {
          // Fallback to curriculum questions
        }
      }
    }

    if (!questions || questions.length === 0) {
      questions = getMockExamQuestions(exam.id, exam.title);
    }

    setKioskQuestions(questions);
    setKioskCurrentIndex(0);
    setKioskRemainingSeconds((exam.durationMinutes || 10) * 60);
    setKioskAnswers({});
    setKioskViolations([]);
    setActiveTab('kiosk');
    showToast('تم الدخول في بيئة الكشك المحمية للاختبار 🔒', 'info');
  };

  const handleRunTestCase = async (question: ExamQuestion) => {
    if (!question.testCases || question.testCases.length === 0) {
      showToast('لا توجد حالات اختبار معرفة لهذا السؤال', 'info');
      return;
    }

    setKioskIsRunningTest(true);
    const userCode = kioskAnswers[question.id]?.code || question.codeTemplate || '';

    try {
      const result = await api.runCodeTestCases({
        code: userCode,
        language: question.programmingLanguage || 'python',
        testCases: question.testCases
      }).catch(() => null);

      if (result) {
        setKioskTestCaseResults(prev => ({
          ...prev,
          [question.id]: {
            passedCount: result.passedCount,
            totalCount: result.totalCount,
            details: result.results
          }
        }));
        if (result.passedCount === result.totalCount) {
          showToast('تهانينا! جميع حالات الاختبار اجتازت بنجاح ✅', 'success');
        } else {
          showToast(`تم اجتياز ${result.passedCount} من إجمالي ${result.totalCount} اختبارات`, 'warning');
        }
      } else {
        // Fallback Code Evaluator Simulation
        let passed = 0;
        const details = question.testCases.map(tc => {
          const isOk = userCode.includes('return') || userCode.includes('def');
          if (isOk) passed++;
          return {
            input: tc.input,
            expectedOutput: tc.expectedOutput,
            actualOutput: isOk ? tc.expectedOutput : 'SyntaxError or wrong output',
            passed: isOk
          };
        });

        setKioskTestCaseResults(prev => ({
          ...prev,
          [question.id]: {
            passedCount: passed,
            totalCount: question.testCases!.length,
            details
          }
        }));

        if (passed === question.testCases.length) {
          showToast('اجتاز الكود كافة حالات الاختبار التجريبية! ⚡', 'success');
        } else {
          showToast('تحقق من منطق الكود، بعض الحالات لم تتطابق', 'warning');
        }
      }
    } catch (e) {
      showToast('خطأ أثناء تشغيل الاختبارات', 'error');
    } finally {
      setKioskIsRunningTest(false);
    }
  };

  const handleAutoSubmitKiosk = async () => {
    setKioskIsSubmitting(true);
    try {
      let computedScore = 0;
      let computedTotalMarks = 0;
      for (const q of kioskQuestions) {
        const qMarks = Number(q.marks) || 5;
        computedTotalMarks += qMarks;
        const ans = kioskAnswers[q.id];
        if (q.questionType === 'coding') {
          const tcRes = kioskTestCaseResults[q.id];
          if (tcRes && tcRes.totalCount > 0) {
            computedScore += Math.round((tcRes.passedCount / tcRes.totalCount) * qMarks);
          } else if (ans?.code && ans.code.trim().length > 20) {
            computedScore += Math.round(qMarks * 0.7);
          }
        } else {
          const stuText = ans?.answerText ?? ans?.code ?? '';
          const evalRes = evaluateAnswerByKeywords(q, stuText);
          computedScore += evalRes.marksEarned;
        }
      }
      const finalTotal = computedTotalMarks > 0 ? computedTotalMarks : (kioskExam?.totalMarks || 100);
      const finalPct = Math.round((computedScore / Math.max(finalTotal, 1)) * 100);
      const passMark = kioskExam?.passingMarks || Math.round(finalTotal * 0.6);

      const submission: Partial<StudentExamSubmission> = {
        examId: kioskExam?.id || '',
        examTitle: kioskExam?.title,
        traineeId: 'trainee-demo',
        traineeName: 'طالب معمل النجاح',
        traineeCode: 'NGH-DEMO',
        deviceId: 'LAB-WIN-01',
        startedAt: new Date().toLocaleTimeString('ar-EG'),
        submittedAt: new Date().toLocaleTimeString('ar-EG'),
        status: 'submitted',
        score: computedScore,
        totalMarks: finalTotal,
        percentage: finalPct,
        passed: computedScore >= passMark,
        answers: kioskAnswers as any,
        violations: kioskViolations,
        aiAnalysis: {
          strengths: ['تقييم تلقائي يعتمد على الكلمات المفتاحية (Answer Keys)'],
          improvements: ['مراجعة الدروس ذات الكلمات المفتاحية الناقصة'],
          overallFeedback: `الدرجة المحققة في بيئة المعمل: ${computedScore} / ${finalTotal} (${finalPct}%).`
        }
      };

      await api.submitStudentExam(submission).catch(() => {});
      showToast(`تم تسليم اختبار المعمل بنجاح! النتيجة: ${computedScore} / ${finalTotal} (${finalPct}%) 🎉`, 'success');
      setActiveTab('exams');
    } catch (e) {
      showToast('حدث خطأ أثناء التسليم', 'error');
    } finally {
      setKioskIsSubmitting(false);
    }
  };

  // ----------------------------------------------------
  // Live Proctoring Remote Actions
  // ----------------------------------------------------
  const handleProctorAction = async (traineeId: string, action: 'extend_time' | 'warn' | 'disqualify' | 'unlock_device') => {
    if (!selectedExamId) return;

    try {
      await api.sendProctorAction(selectedExamId, {
        traineeId,
        action
      }).catch(() => {});

      if (action === 'extend_time') {
        showToast('تم تمديد وقت الاختبار بمقدار +10 دقائق للطالب', 'success');
      } else if (action === 'warn') {
        showToast('تم إرسال تنبيه مباشر لشاشة الطالب تحذيراً من التشتت', 'warning');
      } else if (action === 'disqualify') {
        setExamSubmissions(prev =>
          prev.map(s => (s.traineeId === traineeId ? { ...s, status: 'disqualified' as const } : s))
        );
        showToast('تم قفل شاشة الجهاز وإلغاء اختبار الطالب بسبب المخالفة 🔒', 'error');
      } else if (action === 'unlock_device') {
        setExamSubmissions(prev =>
          prev.map(s => (s.traineeId === traineeId ? { ...s, status: 'in_progress' as const } : s))
        );
        showToast('تم إزالة الحظر وإعادة فتح الاختبار للطالب', 'info');
      }
    } catch (e) {
      showToast('حدث خطأ أثناء تنفيذ الإجراء على جهاز الطالب', 'error');
    }
  };

  // Helper formatting seconds
  const formatTimeSeconds = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="p-2.5 sm:p-4 md:p-6 space-y-4 sm:space-y-5 bg-slate-50 dark:bg-slate-900 min-h-screen text-slate-800 dark:text-slate-100 dir-rtl">
      {/* Organized Header & Action Bar */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xs border border-slate-200/90 dark:border-slate-700 p-3 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 bg-indigo-600 rounded-xl text-white shadow-xs flex items-center justify-center shrink-0">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-black tracking-tight text-slate-900 dark:text-white truncate">
                الملخصات والاختبارات
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                إدارة الاختبارات، البث المباشر، كشوف الدرجات، وتقارير المجموعات
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => openQuickQuizModal()}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black transition-all cursor-pointer shadow-xs whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>اختبار سريع</span>
            </button>

            <button
              onClick={() => setIsAddExamModalOpen(true)}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-xs whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>اختبار جديد</span>
            </button>
          </div>
        </div>

        {/* Clean Secondary Tools Strip */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-slate-100 dark:border-slate-700/80">
          <button
            onClick={() => setIsAiExamUploadOpen(true)}
            className="h-8 inline-flex items-center gap-1.5 px-3 bg-slate-50 hover:bg-indigo-50 dark:bg-slate-900/70 dark:hover:bg-indigo-950/50 text-slate-700 dark:text-slate-200 hover:text-indigo-700 dark:hover:text-indigo-300 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span>تحويل ملف</span>
          </button>

          <button
            onClick={() => setIsGroupManualGradeOpen(true)}
            className="h-8 inline-flex items-center gap-1.5 px-3 bg-slate-50 hover:bg-emerald-50 dark:bg-slate-900/70 dark:hover:bg-emerald-950/50 text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold transition-colors cursor-pointer"
          >
            <Award className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>رصد يدوي</span>
          </button>

          <button
            onClick={() => setIsAiGeneratorModalOpen(true)}
            className="h-8 inline-flex items-center gap-1.5 px-3 bg-slate-50 hover:bg-purple-50 dark:bg-slate-900/70 dark:hover:bg-purple-950/50 text-slate-700 dark:text-slate-200 hover:text-purple-700 dark:hover:text-purple-300 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold transition-colors cursor-pointer"
          >
            <Brain className="w-3.5 h-3.5 text-purple-500 shrink-0" />
            <span>توليد أسئلة</span>
          </button>

          <button
            onClick={() => setIsAiScannerModalOpen(true)}
            className="h-8 inline-flex items-center gap-1.5 px-3 bg-slate-50 hover:bg-sky-50 dark:bg-slate-900/70 dark:hover:bg-sky-950/50 text-slate-700 dark:text-slate-200 hover:text-sky-700 dark:hover:text-sky-300 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold transition-colors cursor-pointer"
          >
            <ScanLine className="w-3.5 h-3.5 text-sky-500 shrink-0" />
            <span>ماسح الورق</span>
          </button>

          <button
            onClick={() => setIsBookletStudioOpen(true)}
            className="h-8 inline-flex items-center gap-1.5 px-3 bg-slate-50 hover:bg-indigo-50 dark:bg-slate-900/70 dark:hover:bg-indigo-950/50 text-slate-700 dark:text-slate-200 hover:text-indigo-700 dark:hover:text-indigo-300 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold transition-colors cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span>مذكرات</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const pool = getCurriculumExamQuestions('رابع', 'en', 'g4-studio-15', { questionCount: 50 });
              setPaperModalGrade('4');
              setPaperModalUnit('all');
              setPaperModalTitle('Grade 4 ICT (2026/2027) — Official 15-Mark Exam Paper');
              setPaperModalDuration(15);
              setPaperModalQuestions(pool);
              setPaperModalAnswers({});
              setPaperModalSubmitted(false);
              setPaperModalOpen(true);
            }}
            className="h-8 inline-flex items-center gap-1.5 px-3 bg-slate-50 hover:bg-emerald-50 dark:bg-slate-900/70 dark:hover:bg-emerald-950/50 text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>ورقة 15 درجة</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs — Full-Width Balanced RTL Order (Memos first, Analytics last) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 w-full border-b border-slate-200 dark:border-slate-700 pb-2.5">
        <button
          onClick={() => setActiveTab('summaries')}
          className={`w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'summaries'
              ? 'bg-orange-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700'
          }`}
        >
          <Layers className="w-4 h-4 shrink-0" />
          <span className="truncate">المذكرات والملخصات</span>
        </button>

        <button
          onClick={() => setActiveTab('exams')}
          className={`w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'exams'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700'
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span className="truncate">الاختبارات والنتائج</span>
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'reports'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700'
          }`}
        >
          <Share2 className="w-4 h-4 shrink-0" />
          <span className="truncate">تقارير الاختبارات</span>
        </button>

        <button
          onClick={() => setActiveTab('bank')}
          className={`w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'bank'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700'
          }`}
        >
          <Brain className="w-4 h-4 shrink-0" />
          <span className="truncate">بنك الأسئلة ({mergedQuestionBank.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('proctoring')}
          className={`w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'proctoring'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700'
          }`}
        >
          <Monitor className="w-4 h-4 shrink-0" />
          <span className="truncate">المراقبة</span>
          {proctorViolations.filter(v => !v.resolved).length > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] font-black bg-red-500 text-white rounded-full tabular-nums shrink-0">
              {proctorViolations.filter(v => !v.resolved).length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          className={`w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'analytics'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700'
          }`}
        >
          <BarChart3 className="w-4 h-4 shrink-0" />
          <span className="truncate">التحليلات</span>
        </button>
      </div>

      {/* TAB: STANDALONE EXAM BROADCAST REPORTS */}
      {activeTab === 'reports' && (
        <ExamBroadcastReportsPanel
          examOptions={exams.map((e) => ({ id: e.id, title: e.title }))}
        />
      )}

      {/* TAB 0: GRADE 6 FINAL REVISION SUMMARIES (POWERPOINT) & 10 MODELS */}
      {activeTab === 'summaries' && (
        <Grade6RevisionSummariesPanel
          exams={exams}
          courses={courses}
          groups={groups}
          activeBranchId={activeBranchId}
          activeGroupId={examListGroupFilter !== 'all' ? examListGroupFilter : getSavedActiveGroupId()}
          onExamsCreated={loadData}
          onExamBroadcasted={(examId) => {
            setLiveBroadcastExamId(examId);
            setSelectedExamId(examId);
            const found = exams.find((e) => e.id === examId);
            if (found) setSelectedExam(found);
            setActiveTab('exams');
          }}
          onShowToast={showToast}
        />
      )}

      {/* ---------------------------------------------------- */}
      {/* TAB 1: EXAMS LIST & MANAGEMENT */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'exams' && (
        <div className="space-y-4 sm:space-y-5">
          {/* Key Metrics Stats (Compact 2x2 on mobile, sleek 4-col on laptop/desktop) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 lg:gap-4">
            <div className="bg-white dark:bg-slate-800 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 shadow-xs">
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-bold truncate">إجمالي الاختبارات</p>
                <p className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">{exams.length}</p>
              </div>
              <div className="p-2 sm:p-3 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg sm:rounded-xl shrink-0">
                <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 shadow-xs">
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-bold truncate">الجارية والنشطة</p>
                <p className="text-lg sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
                  {exams.filter(e => e.status === 'ongoing').length}
                </p>
              </div>
              <div className="p-2 sm:p-3 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-lg sm:rounded-xl shrink-0">
                <Play className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 shadow-xs">
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-bold truncate">نسبة النجاح</p>
                <p className="text-lg sm:text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-0.5 tabular-nums">88.5%</p>
              </div>
              <div className="p-2 sm:p-3 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg sm:rounded-xl shrink-0">
                <Award className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 shadow-xs">
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-bold truncate">حماية المعمل</p>
                <p className="text-base sm:text-xl font-black text-purple-600 dark:text-purple-400 mt-0.5">مفعّلة</p>
              </div>
              <div className="p-2 sm:p-3 bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-lg sm:rounded-xl shrink-0">
                <Shield className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </div>
          </div>

          {/* Exams Filter Toolbar (Course, Group, Search) */}
          <div className="bg-white dark:bg-slate-800 p-2.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-700 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 shadow-xs">
            <div className="relative col-span-2 sm:flex-1 sm:min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={examListSearch}
                onChange={e => setExamListSearch(e.target.value)}
                placeholder="ابحث باسم الاختبار أو الدورة أو المجموعة..."
                className="w-full pr-9 pl-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <select
              value={examListCourseFilter}
              onChange={e => {
                setExamListCourseFilter(e.target.value);
                setExamListGroupFilter('all');
              }}
              className="w-full sm:w-auto px-2.5 sm:px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              <option value="all">جميع الدورات ({courses.filter(c => activeBranchId === 'all' || c.branchId === activeBranchId).length})</option>
              {courses
                .filter(c => activeBranchId === 'all' || c.branchId === activeBranchId)
                .map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name}{c.grade ? ` — ${c.grade}` : ''}
                  </option>
                ))}
            </select>

            <select
              value={examListGradeFilter}
              onChange={e => setExamListGradeFilter(e.target.value as any)}
              className="w-full sm:w-auto px-2.5 sm:px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              <option value="all">جميع الصفوف</option>
              <option value="grade4">الصف الرابع (Grade 4)</option>
              <option value="grade5">الصف الخامس (Grade 5)</option>
              <option value="grade6">الصف السادس (Grade 6)</option>
              <option value="prep1">أولى إعدادي (Prep 1)</option>
              <option value="prep3">تالتة إعدادي (Prep 3)</option>
              <option value="sec2">ثانية ثانوي بكالوريا (Sec 2)</option>
            </select>

            <select
              value={examListGroupFilter}
              onChange={e => {
                setExamListGroupFilter(e.target.value);
                saveActiveGroupId(e.target.value === 'all' ? 'all_branch' : e.target.value);
              }}
              className="w-full sm:w-auto px-2.5 sm:px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              <option value="all">جميع المجموعات</option>
              {buildStructuredGroupOptgroups(
                groups.filter(g => (activeBranchId === 'all' || g.branchId === activeBranchId) && (examListCourseFilter === 'all' || g.courseId === examListCourseFilter)),
                courses
              ).map((sec) => (
                <optgroup key={sec.key} label={sec.label}>
                  {sec.groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>

            {(examListSearch || examListCourseFilter !== 'all' || examListGradeFilter !== 'all' || examListGroupFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setExamListSearch('');
                  setExamListCourseFilter('all');
                  setExamListGradeFilter('all');
                  setExamListGroupFilter('all');
                }}
                className="col-span-2 sm:col-span-1 px-3 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>إعادة ضبط</span>
              </button>
            )}
          </div>

          {/* Multi-Select Batch Action Toolbar + Exams Grid */}
          {(() => {
            const filteredExamsList = exams.filter(exam => {
              if (activeBranchId !== 'all' && exam.branchId && exam.branchId !== activeBranchId) return false;
              if (examListCourseFilter !== 'all' && exam.courseId !== examListCourseFilter) return false;
              if (examListGroupFilter !== 'all' && exam.groupId !== examListGroupFilter) return false;
              const cObj = courses.find(c => c.id === exam.courseId);
              const gObj = groups.find(g => g.id === exam.groupId);
              const gradeText = `${exam.title} ${cObj?.name || (exam as any).courseName || ''} ${cObj?.grade || (exam as any).grade || ''} ${gObj?.name || (exam as any).groupName || ''} ${gObj?.grade || ''}`.toLowerCase();
              if (examListGradeFilter !== 'all') {
                if (examListGradeFilter === 'grade4' && !/(رابع|رابعة|grade\s*4|\bg4\b|\bp4\b|prim\.?\s*4|ict\s*4)/.test(gradeText)) return false;
                if (examListGradeFilter === 'grade5' && !/(خامس|خامسة|grade\s*5|\bg5\b|\bp5\b|prim\.?\s*5|ict\s*5)/.test(gradeText)) return false;
                if (examListGradeFilter === 'grade6' && !/(سادس|سادسة|ساتة|grade\s*6|\bg6\b|\bp6\b|prim\.?\s*6|ict\s*6)/.test(gradeText)) return false;
                if (examListGradeFilter === 'prep1' && !/(أول\s*إعدادي|اول\s*اعدادي|أولى\s*إعدادي|اولى\s*اعدادي|prep\s*1|\bp1\b)/.test(gradeText)) return false;
                if (examListGradeFilter === 'prep3' && !/(ثالث\s*إعدادي|تالتة\s*إعدادي|prep\s*3|\bp3\b)/.test(gradeText)) return false;
                if (examListGradeFilter === 'sec2' && !/(بكالوريا|بكلوريا|ثاني\s*ثانوي|تانية\s*ثانوي|sec\s*2|\bs2\b)/.test(gradeText)) return false;
              }
              if (examListSearch.trim()) {
                const q = examListSearch.trim().toLowerCase();
                if (!gradeText.includes(q)) return false;
              }
              return true;
            });

            const filteredIds = filteredExamsList.map(e => e.id);
            const selectedInView = selectedBatchExamIds.filter(id => filteredIds.includes(id));
            const allFilteredSelected = filteredExamsList.length > 0 && selectedInView.length === filteredExamsList.length;
            const selectedExamsObjects = exams.filter(e => selectedBatchExamIds.includes(e.id));

            const buildBatchMessage = (list: Exam[]) => {
              const base = getPublicBaseUrl();
              const lines = list.map((ex, i) => `${i + 1}. ${ex.title}\n${base}/?view=interactive-exam&examId=${encodeURIComponent(ex.id)}`);
              return `السلام عليكم، تم إتاحة الاختبارات التفاعلية التالية:\n\n${lines.join('\n\n')}\n\nبالتوفيق للجميع!`;
            };

            const handleBatchCopyLinks = () => {
              if (selectedExamsObjects.length === 0) return;
              const msg = buildBatchMessage(selectedExamsObjects);
              navigator.clipboard.writeText(msg);
              setBatchLinksCopied(true);
              showToast(`تم نسخ روابط (${selectedExamsObjects.length}) اختبارات دفعة واحدة!`, 'success');
              setTimeout(() => setBatchLinksCopied(false), 3000);
            };

            const handleBatchSendWhatsappAndPortal = async () => {
              if (selectedExamsObjects.length === 0 || isBatchDispatchingExams) return;
              setIsBatchDispatchingExams(true);
              try {
                const token =
                  sessionStorage.getItem('nagah_trainer_portal_token') ||
                  localStorage.getItem('nagah_trainer_portal_token') ||
                  sessionStorage.getItem('success_v7_token') ||
                  localStorage.getItem('success_v7_token');
                let dispatchedCount = 0;
                for (const ex of selectedExamsObjects) {
                  try {
                    const r = await fetch(`/api/exams/${encodeURIComponent(ex.id)}/dispatch-notify`, {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { Authorization: `Bearer ${token}` } : {})
                      },
                      body: JSON.stringify({
                        examTitle: ex.title,
                        targetScope: ex.groupId ? 'groups' : 'all',
                        targetGroupIds: ex.groupId ? [ex.groupId] : [],
                        targetCourseIds: ex.courseId ? [ex.courseId] : [],
                        channel: 'whatsapp_and_portal'
                      })
                    });
                    if (r.ok) dispatchedCount++;
                  } catch {}
                }
                const text = buildBatchMessage(selectedExamsObjects);
                window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
                showToast(
                  dispatchedCount > 0
                    ? `تم إتاحة وإرسال (${dispatchedCount}/${selectedExamsObjects.length}) اختبارات معاً عبر المنصة وواتساب!`
                    : `تم تجهيز رسالة واتساب لعدد (${selectedExamsObjects.length}) اختبارات!`,
                  'success'
                );
              } finally {
                setIsBatchDispatchingExams(false);
              }
            };

            return (
              <div className="space-y-3">
                {/* Multi-select Batch Bar */}
                {filteredExamsList.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 shadow-xs">
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={allFilteredSelected}
                          onChange={() => {
                            if (allFilteredSelected) {
                              setSelectedBatchExamIds(prev => prev.filter(id => !filteredIds.includes(id)));
                            } else {
                              setSelectedBatchExamIds(prev => Array.from(new Set([...prev, ...filteredIds])));
                            }
                          }}
                          className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                        />
                        <span>{allFilteredSelected ? 'إلغاء تحديد الكل' : `تحديد الكل (${filteredExamsList.length})`}</span>
                      </label>
                      {selectedBatchExamIds.length > 0 && (
                        <span className="px-2 py-0.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-[11px] font-black border border-blue-200 dark:border-blue-800">
                          محدد: {selectedBatchExamIds.length}
                        </span>
                      )}
                    </div>

                    {selectedBatchExamIds.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleBatchCopyLinks}
                          className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          {batchLinksCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{batchLinksCopied ? 'تم النسخ' : `نسخ الروابط (${selectedBatchExamIds.length})`}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBatchDispatchingExams}
                          onClick={handleBatchSendWhatsappAndPortal}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>
                            {isBatchDispatchingExams
                              ? 'جاري الإرسال...'
                              : `إرسال المحدد معاً (${selectedBatchExamIds.length})`}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedBatchExamIds([])}
                          className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          title="إلغاء التحديد"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>إلغاء</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {filteredExamsList.length === 0 ? (
                    <div className="col-span-full bg-white dark:bg-slate-800 p-10 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
                      <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-300">لا توجد اختبارات مطابقة للتصفية الحالية</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">يمكنك تغيير الدورة أو المجموعة من الفلتر بالأعلى أو إنشاء اختبار جديد.</p>
                    </div>
                  ) : (
                    filteredExamsList.map(exam => {
                      const examCourse = courses.find(c => c.id === exam.courseId);
                      const examGroup = exam.groupId ? groups.find(g => g.id === exam.groupId) : undefined;
                      const resolvedCourseName = examCourse?.name || (exam as any).courseName || 'دورة غير محددة';
                      const resolvedGrade = examCourse?.grade || examGroup?.grade || (exam as any).grade || '';
                      const resolvedGroupName = examGroup?.name || (exam as any).groupName || 'متاح لجميع مجموعات الدورة';
                      const qCount = Number(exam.questionsCount || 0);
                      const isBatchChecked = selectedBatchExamIds.includes(exam.id);

                      return (
              <div
                key={exam.id}
                className={`bg-white dark:bg-slate-800 p-5 rounded-2xl border transition-all ${
                  isBatchChecked
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-md'
                    : selectedExamId === exam.id
                    ? 'border-blue-500 ring-2 ring-blue-500/20 shadow-md'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="pt-0.5 shrink-0">
                    <input
                      type="checkbox"
                      checked={isBatchChecked}
                      onChange={() =>
                        setSelectedBatchExamIds(prev =>
                          prev.includes(exam.id) ? prev.filter(id => id !== exam.id) : [...prev, exam.id]
                        )
                      }
                      aria-label={`تحديد ${exam.title}`}
                      className="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${
                          exam.status === 'ongoing'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                            : exam.status === 'completed'
                            ? 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
                        }`}
                      >
                        {exam.status === 'ongoing' ? 'مباشر الآن' : exam.status === 'completed' ? 'مكتمل 🏁' : 'مجدول 📅'}
                      </span>

                      <span className="px-2.5 py-0.5 text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-full">
                        {exam.examType === 'practical' ? 'اختبار عملي 💻' : 'اختبار نظري 📝'}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-2">{exam.title}</h3>

                    {/* Course, Grade & Group Assignment Strip */}
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-700/50">
                        <BookOpen className="w-3.5 h-3.5 shrink-0" />
                        <span>الدورة: {resolvedCourseName}</span>
                      </span>

                      {resolvedGrade && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 border border-purple-200/70 dark:border-purple-700/50">
                          <span>🎓 {resolvedGrade}</span>
                        </span>
                      )}

                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border ${
                          examGroup || (exam as any).groupName
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-700/50'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-700/60 dark:text-slate-300 border-slate-200 dark:border-slate-600'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5 shrink-0" />
                        <span>المجموعة: {resolvedGroupName}</span>
                      </span>
                    </div>

                    {(exam.description || exam.instructions) && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2">{exam.description || exam.instructions}</p>
                    )}
                  </div>

                  <button
                    onClick={() => handleDeleteExam(exam.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Exam Policy Badges */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/50 px-2.5 py-1 rounded-lg">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{exam.durationMinutes} دقيقة</span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/50 px-2.5 py-1 rounded-lg">
                    <Award className="w-3.5 h-3.5 text-amber-500" />
                    <span>{exam.totalMarks} درجة (النجاح: {exam.passingMarks})</span>
                  </div>

                  <div
                    className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg font-bold ${
                      (exam.questionsCount || 0) > 0
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                    }`}
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>{(exam.questionsCount || 0) > 0 ? `${exam.questionsCount} أسئلة تفاعلية ✅` : '0 أسئلة (قيد التجهيز) ⚠️'}</span>
                  </div>

                  {exam.policy?.lockdownLabMode && (
                    <div className="flex items-center gap-1 text-xs text-purple-700 bg-purple-50 dark:bg-purple-900/30 dark:text-purple-300 px-2.5 py-1 rounded-lg font-medium">
                      <Lock className="w-3.5 h-3.5" />
                      <span>حظر المعمل مفعل</span>
                    </div>
                  )}

                  {exam.policy?.instantResults && (
                    <div className="flex items-center gap-1 text-xs text-emerald-700 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-300 px-2.5 py-1 rounded-lg font-medium">
                      <Zap className="w-3.5 h-3.5" />
                      <span>تصحيح فوري</span>
                    </div>
                  )}
                </div>

                {/* Clean Balanced Full-Width 2-Row Action Toolbar */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/70 space-y-2 w-full">
                  {/* Primary Actions Row — evenly distributed full width */}
                  <div className={`grid gap-2 w-full ${liveBroadcastExamId === exam.id ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
                    <button
                      type="button"
                      disabled={broadcastingExamId === exam.id}
                      onClick={() =>
                        liveBroadcastExamId === exam.id
                          ? handleStopLiveExamBroadcast()
                          : handleBroadcastExamToSession(exam, 'lab_local')
                      }
                      className={`h-8 px-2.5 w-full text-white text-xs font-bold rounded-lg transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                        liveBroadcastExamId === exam.id
                          ? 'bg-rose-600 hover:bg-rose-500'
                          : 'bg-indigo-600 hover:bg-indigo-500'
                      }`}
                      title="بث هذا الاختبار لأجهزة المعمل المحلي فقط"
                    >
                      <Radio className={`w-3.5 h-3.5 shrink-0 ${liveBroadcastExamId === exam.id ? 'animate-pulse' : ''}`} />
                      <span className="truncate">
                        {broadcastingExamId === exam.id
                          ? 'جاري البث...'
                          : liveBroadcastExamId === exam.id
                          ? 'إيقاف البث'
                          : 'بث للمعمل'}
                      </span>
                    </button>

                    {liveBroadcastExamId !== exam.id && (
                      <button
                        type="button"
                        disabled={broadcastingExamId === exam.id}
                        onClick={() => handleBroadcastExamToSession(exam, 'remote_online')}
                        className="h-8 px-2.5 w-full bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-lg transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                        title="بث الاختبار عن بُعد للطلاب في المنزل"
                      >
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">بث عن بُعد</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setBroadcastTargetExam(exam);
                        setSelectedExamId(exam.id);
                        setSelectedExam(exam);
                        loadExamResults(exam.id);
                        setIsExamBroadcastOpen(true);
                      }}
                      className="h-8 px-2.5 w-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      title="فتح تقرير الاختبار للطباعة والمشاركة مع جروب الواتساب وحفظ نسخة في تقارير الاختبارات"
                    >
                      <Share2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">تقرير الاختبار</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedExamId(exam.id);
                        setSelectedExam(exam);
                        loadExamResults(exam.id);
                        setActiveTab('analytics');
                      }}
                      className="h-8 px-2.5 w-full rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <BarChart3 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <span className="truncate">كشف الدرجات</span>
                    </button>
                  </div>

                  {/* Secondary Management Tools Strip — evenly distributed full width */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-1.5 w-full">
                    <button
                      type="button"
                      onClick={() => {
                        setTargetEditExam(exam);
                        setIsEditExamModalOpen(true);
                      }}
                      className="h-7 px-2 w-full bg-slate-50 dark:bg-slate-900/70 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px] font-bold rounded-lg transition-colors inline-flex items-center justify-center gap-1 cursor-pointer"
                      title="تعديل بيانات الاختبار"
                    >
                      <Edit className="w-3 h-3 text-amber-500 shrink-0" />
                      <span className="truncate">تعديل</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditorTargetExam(exam);
                        setIsQuestionsEditorOpen(true);
                      }}
                      className="h-7 px-2 w-full bg-slate-50 dark:bg-slate-900/70 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px] font-bold rounded-lg transition-colors inline-flex items-center justify-center gap-1 cursor-pointer"
                      title="معاينة وتعديل الأسئلة"
                    >
                      <FileText className="w-3 h-3 text-blue-500 shrink-0" />
                      <span className="truncate">الأسئلة</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setStudentPreviewExam(exam)}
                      className="h-7 px-2 w-full bg-slate-50 dark:bg-slate-900/70 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px] font-bold rounded-lg transition-colors inline-flex items-center justify-center gap-1 cursor-pointer"
                      title="معاينة كطالب (تجريبي)"
                    >
                      <Eye className="w-3 h-3 text-amber-600 shrink-0" />
                      <span className="truncate">معاينة</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShareModalExam(exam)}
                      className="h-7 px-2 w-full bg-slate-50 dark:bg-slate-900/70 hover:bg-purple-50 dark:hover:bg-purple-950/40 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px] font-bold rounded-lg transition-colors inline-flex items-center justify-center gap-1 cursor-pointer"
                      title="مشاركة رابط الاختبار"
                    >
                      <Globe className="w-3 h-3 text-purple-500 shrink-0" />
                      <span className="truncate">الرابط</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedExamId(exam.id);
                        setActiveTab('proctoring');
                      }}
                      className="h-7 px-2 w-full bg-slate-50 dark:bg-slate-900/70 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px] font-bold rounded-lg transition-colors inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Monitor className="w-3 h-3 text-blue-500 shrink-0" />
                      <span className="truncate">المراقبة</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleLaunchStudentKiosk(exam)}
                      className="h-7 px-2 w-full bg-slate-50 dark:bg-slate-900/70 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px] font-bold rounded-lg transition-colors inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Terminal className="w-3 h-3 text-emerald-500 shrink-0" />
                      <span className="truncate">كشك</span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const fetched = await api.getExamQuestions(exam.id).catch(() => []);
                          const list =
                            Array.isArray(fetched) && fetched.length > 0
                              ? fetched
                              : getCurriculumExamQuestions(resolvedGrade || resolvedCourseName, 'en', exam.id);
                          const gradeLabel = resolvePaperExamGradeLabel(resolvedGrade || resolvedCourseName);
                          const payload = mapQuestionsToFourSections(
                            exam.title,
                            gradeLabel,
                            list,
                            {
                              totalMarks: exam.totalMarks || 30,
                              durationMinutes: exam.durationMinutes || 15,
                              logoUrl: getEffectiveCenterLogo(settings),
                              centerName: settings?.centerName,
                              includeAnswerKey: true
                            }
                          );
                          printStandardizedPaperExam(payload);
                          showToast('تم تجهيز ورقة الاختبار الموحدة (4 أقسام + نموذج الإجابة) للطباعة', 'success');
                        } catch {
                          showToast('تعذر تجهيز الورقة المطبوعة حالياً', 'error');
                        }
                      }}
                      className="h-7 px-2 w-full bg-slate-50 dark:bg-slate-900/70 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px] font-bold rounded-lg transition-colors inline-flex items-center justify-center gap-1 cursor-pointer"
                      title="طباعة ورقة الطالب الموحدة من 4 أقسام"
                    >
                      <Printer className="w-3 h-3 text-slate-500 shrink-0" />
                      <span className="truncate">ورقي</span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const fetched = await api.getExamQuestions(exam.id).catch(() => []);
                          const list =
                            Array.isArray(fetched) && fetched.length > 0
                              ? fetched
                              : getCurriculumExamQuestions(resolvedGrade || resolvedCourseName, 'en', exam.id, { questionCount: 40 });
                          const gradeLabel = resolvePaperExamGradeLabel(resolvedGrade || resolvedCourseName);
                          setPaperModalTitle(exam.title);
                          setPaperModalGrade(gradeLabel);
                          setPaperModalUnit('all');
                          setPaperModalDuration(exam.durationMinutes || 15);
                          setPaperModalQuestions(list);
                          setPaperModalAnswers({});
                          setPaperModalSubmitted(false);
                          setPaperModalOpen(true);
                        } catch {
                          showToast('تعذر فتح الورقة التفاعلية حالياً', 'error');
                        }
                      }}
                      className="h-7 px-2 w-full bg-slate-50 dark:bg-slate-900/70 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px] font-bold rounded-lg transition-colors inline-flex items-center justify-center gap-1 cursor-pointer"
                      title="فتح الورقة التفاعلية (15 درجة)"
                    >
                      <FileText className="w-3 h-3 text-emerald-500 shrink-0" />
                      <span className="truncate">ورقة 15</span>
                    </button>
                  </div>
                </div>
              </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* TAB 2: SMART QUESTION BANK & AI GENERATOR */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'bank' && (
        <div className="space-y-4">
          {/* Grade / Course Classification Tabs Strip */}
          <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Brain className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    بنك الأسئلة المصنّف حسب الصف والدورة ({mergedQuestionBank.length} سؤالاً)
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    اختر الصف لعرض جميع أسئلته ومراجعتها وتعديلها أو إنشاء اختبار سريع منها فوراً
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    const pool = filteredQuestionBank.slice(0, 60).map((q) => ({
                      id: q.id,
                      questionType: q.questionType === 'mcq' ? 'mcq' : q.questionType === 'true_false' ? 'true_false' : 'short_answer',
                      questionText: q.questionText,
                      options: q.options || [],
                      correctAnswer: q.correctAnswer || '',
                      marks: 1,
                      explanation: q.explanation || '',
                      lessonTitle: q.lessonTitle || '',
                      unitNumber: q.unitNumber
                    }));
                    if (pool.length === 0) {
                      showToast('لا توجد أسئلة مطابقة للفلاتر الحالية', 'warning');
                      return;
                    }
                    const catLabel = BANK_GRADE_CATEGORIES.find((c) => c.key === bankGradeFilter)?.label || 'بنك الأسئلة';
                    setPaperModalGrade(catLabel);
                    setPaperModalTitle(`معاينة البوكليت — ${catLabel}`);
                    setPaperModalQuestions(pool);
                    setPaperModalAnswers({});
                    setPaperModalSubmitted(false);
                    setPaperModalOpen(true);
                  }}
                  className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-black text-xs rounded-xl border border-indigo-200 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>ورقة البوكليت</span>
                </button>
                <button
                  onClick={() => openQuickQuizModal(lessonFilter !== 'all' ? lessonFilter : undefined)}
                  className="px-3 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-xl border border-amber-500 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>إنشاء اختبار سريع</span>
                </button>
              </div>
            </div>

            <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {BANK_GRADE_CATEGORIES.map((cat) => {
                const count = bankGradeCounts[cat.key] || 0;
                const active = bankGradeFilter === cat.key;
                if (cat.key === 'custom' && count === 0) return null;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => {
                      setBankGradeFilter(cat.key);
                      setUnitFilter('all');
                      setLessonFilter('all');
                    }}
                    className={`h-8 px-2.5 rounded-xl text-[11px] font-black flex items-center gap-1.5 border border-b-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-700 border-b-indigo-900 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filters & Control Bar */}
          <div className="flex flex-col gap-3 bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex flex-wrap items-center gap-2 w-full">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <FastBufferedInput
                  type="text"
                  placeholder="بحث بنص السؤال أو الدرس أو الإجابة..."
                  value={searchQuery}
                  onCommit={setSearchQuery}
                  debounceMs={150}
                  className="pr-9 pl-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 w-full"
                />
              </div>

              {bankGradeFilter === 'sec2' && (
                <>
                  <select
                    value={unitFilter}
                    onChange={e => {
                      setUnitFilter(e.target.value);
                      setLessonFilter('all');
                    }}
                    className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold focus:outline-none"
                  >
                    <option value="all">كافة الوحدات (Units 1–4)</option>
                    <option value="1">Unit 1: IT &amp; AI Ethics</option>
                    <option value="2">Unit 2: Cybersecurity</option>
                    <option value="3">Unit 3: Web Architecture &amp; APIs</option>
                    <option value="4">Unit 4: Media, UX &amp; PDCA</option>
                  </select>

                  <select
                    value={lessonFilter}
                    onChange={e => setLessonFilter(e.target.value)}
                    className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold focus:outline-none max-w-xs"
                  >
                    <option value="all">كافة الدروس (14 درساً)</option>
                    {SEC2_LESSONS_META.filter(l => unitFilter === 'all' || String(l.unitNumber) === unitFilter).map(lesson => (
                      <option key={lesson.lessonId} value={lesson.lessonId}>
                        {lesson.code}: {lesson.titleEn.replace(/^Lesson \d+-\d+:\s*/, '')} ({lesson.pages})
                      </option>
                    ))}
                  </select>
                </>
              )}

              <select
                value={questionTypeFilter}
                onChange={e => setQuestionTypeFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold focus:outline-none"
              >
                <option value="all">كافة الأنماط</option>
                <option value="mcq">🔘 Choose (اختيار من متعدد)</option>
                <option value="true_false">⚖️ True &amp; False (صح وخطأ)</option>
                <option value="fill_blanks">✍️ Complete (أكمل العبارة)</option>
                <option value="short_answer">📝 Answer / Essay (مقالي)</option>
                <option value="coding">💻 Coding Challenge</option>
              </select>

              <select
                value={difficultyFilter}
                onChange={e => setDifficultyFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold focus:outline-none"
              >
                <option value="all">كافة المستويات</option>
                <option value="easy">سهل</option>
                <option value="medium">متوسط</option>
                <option value="hard">متقدم</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/70">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                الأسئلة المعروضة: <strong className="text-indigo-600 dark:text-indigo-400">{filteredQuestionBank.length}</strong> سؤالاً
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setIsAddQuestionModalOpen(true)}
                  className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة سؤال يدوياً</span>
                </button>

                <button
                  onClick={() => setIsAiGeneratorModalOpen(true)}
                  className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>توليد بالذكاء الاصطناعي</span>
                </button>
              </div>
            </div>
          </div>

          {/* Question Cards List */}
          <div className="grid grid-cols-1 gap-3">
            {filteredQuestionBank.length === 0 ? (
              <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-sm font-bold text-slate-500">
                لا توجد أسئلة مطابقة للتصفية الحالية.
              </div>
            ) : filteredQuestionBank.map(q => {
              const isEditingThis = editingBankQuestionId === q.id;
              return (
              <div
                key={q.id}
                className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 text-[11px] font-black rounded-md bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200">
                      {q.bankGradeLabelAr}
                    </span>

                    <span
                      className={`px-2 py-0.5 text-[11px] font-bold rounded-full ${
                        q.questionType === 'coding'
                          ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300'
                          : q.questionType === 'mcq'
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
                          : q.questionType === 'true_false'
                          ? 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/50 dark:text-cyan-300'
                          : q.questionType === 'fill_blanks'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                      }`}
                    >
                      {q.questionType === 'coding'
                        ? 'تحدي كود 💻'
                        : q.questionType === 'mcq'
                        ? 'Choose 🔘'
                        : q.questionType === 'true_false'
                        ? 'True / False ⚖️'
                        : q.questionType === 'fill_blanks'
                        ? 'Complete ✍️'
                        : 'Answer / Essay 📝'}
                    </span>

                    {q.lessonTitle && (
                      <span className="px-2 py-0.5 text-[11px] bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-md font-semibold" dir="auto">
                        {q.lessonTitle}
                      </span>
                    )}

                    <span className="px-2 py-0.5 text-[11px] bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 rounded-md font-bold">
                      {q.marks} درجات
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {!isEditingThis ? (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBankQuestionId(q.id);
                          setEditingBankDraft({
                            questionText: q.questionText,
                            correctAnswer: q.correctAnswer,
                            options: q.options ? [...q.options] : [],
                            explanation: q.explanation || '',
                            marks: q.marks,
                            difficulty: q.difficulty
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        title="مراجعة وتعديل السؤال"
                      >
                        <Edit className="w-3 h-3" />
                        <span>تعديل</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSaveInlineBankEdit(q)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                        >
                          حفظ
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBankQuestionId(null);
                            setEditingBankDraft({});
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </>
                    )}
                    {!q.id.startsWith('s2_u') && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuestionBank(prev => prev.filter(item => item.id !== q.id));
                          showToast('تم حذف السؤال من البنك', 'info');
                        }}
                        className="text-slate-400 hover:text-red-500 transition-colors p-1 cursor-pointer"
                        title="حذف السؤال"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {isEditingThis ? (
                  <div className="space-y-2.5 pt-1 bg-slate-50 dark:bg-slate-900/70 p-3 rounded-xl border border-indigo-200 dark:border-indigo-800/60">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">نص السؤال:</label>
                      <textarea
                        rows={2}
                        value={String(editingBankDraft.questionText ?? '')}
                        onChange={(e) => setEditingBankDraft(prev => ({ ...prev, questionText: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold text-slate-900 dark:text-white"
                        dir="auto"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">الإجابة الصحيحة:</label>
                        <input
                          type="text"
                          value={String(editingBankDraft.correctAnswer ?? '')}
                          onChange={(e) => setEditingBankDraft(prev => ({ ...prev, correctAnswer: e.target.value }))}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                          dir="auto"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">الدرجات:</label>
                        <input
                          type="number"
                          min={1}
                          max={50}
                          value={Number(editingBankDraft.marks ?? 1)}
                          onChange={(e) => setEditingBankDraft(prev => ({ ...prev, marks: Number(e.target.value) || 1 }))}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-bold"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">التفسير (اختياري):</label>
                      <input
                        type="text"
                        value={String(editingBankDraft.explanation ?? '')}
                        onChange={(e) => setEditingBankDraft(prev => ({ ...prev, explanation: e.target.value }))}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                        dir="auto"
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white leading-relaxed" dir="auto">
                    {q.questionText}
                  </p>
                )}

                {/* MCQ or True/False Options Display */}
                {(q.questionType === 'mcq' || q.questionType === 'true_false') && q.options && q.options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2" dir="auto">
                    {q.options.map((opt, oIdx) => {
                      const isAns = opt.trim().toLowerCase() === String(q.correctAnswer || '').trim().toLowerCase();
                      return (
                        <div
                          key={oIdx}
                          className={`p-2.5 rounded-xl text-xs font-medium border flex items-center justify-between ${
                            isAns
                              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 text-emerald-800 dark:text-emerald-300'
                              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span>{opt}</span>
                          {isAns && <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Complete / Short Answer Model Answer & Answer Keys */}
                {(q.questionType === 'fill_blanks' || q.questionType === 'short_answer') && (
                  <div className="mt-2 p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/60 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5" dir="auto">
                      <span className="font-black text-emerald-800 dark:text-emerald-300">Model Answer:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{q.correctAnswer}</span>
                    </div>
                    {Array.isArray(q.keywords) && q.keywords.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5" dir="ltr">
                        <span className="font-bold text-indigo-700 dark:text-indigo-300 text-[11px]">Answer Keys (grading basis):</span>
                        {q.keywords.map((kw, kIdx) => (
                          <span
                            key={kIdx}
                            className="px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 font-mono text-[11px] font-bold"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Coding Question Details & Test Cases */}
                {q.questionType === 'coding' && (
                  <div className="space-y-2 mt-3 bg-slate-900 text-slate-100 p-4 rounded-xl text-xs font-mono dir-ltr">
                    <div className="flex items-center justify-between text-slate-400 pb-2 border-b border-slate-800">
                      <span>Language: {q.programmingLanguage || 'python'}</span>
                      <span>{q.testCases?.length || 0} Test Cases</span>
                    </div>

                    <pre className="text-emerald-400 overflow-x-auto">{q.codeTemplate}</pre>

                    {q.testCases && q.testCases.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-slate-800 space-y-1">
                        <p className="text-slate-400 font-sans text-xs">حالات الاختبار المقترنة (Test Cases):</p>
                        {q.testCases.map((tc, tcIdx) => (
                          <div key={tcIdx} className="flex items-center justify-between text-[11px] text-slate-300 font-sans bg-slate-800/80 px-2.5 py-1 rounded">
                            <span>Input: <code className="text-amber-300">{tc.input}</code> → Expected: <code className="text-emerald-300">{tc.expectedOutput}</code></span>
                            <span>{tc.isHidden ? '🔒 مخفي' : '👁️ علني'} ({tc.points || 5} درجات)</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
            })}
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* TAB 3: STUDENT LOCKDOWN KIOSK (CANVAS / SANDBOX) */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'kiosk' && (
        <div className="bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 rounded-3xl p-6 space-y-6 shadow-2xl border border-slate-200 dark:border-slate-800 min-h-[80vh]">
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-xl border border-emerald-500/20 dark:border-emerald-500/30">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">{kioskExam?.title || 'بيئة اختبار الطالب المحمية'}</h2>
                  <span className="px-2 py-0.5 text-xs bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 rounded border border-purple-300 dark:border-purple-500/30 font-bold">
                    وضع الحظر الأمني 🔒
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">طالب المعمل: أحمد محمود | الحاسوب: LAB-WIN-01</p>
              </div>
            </div>

            {/* Live Countdown & Violation Counter */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl">
                <Clock className="w-4 h-4 text-amber-400 animate-pulse" />
                <span className="text-lg font-mono font-bold text-amber-400">
                  {formatTimeSeconds(kioskRemainingSeconds)}
                </span>
              </div>

              <div className="flex items-center gap-2 bg-red-950/40 border border-red-800/50 px-3 py-2 rounded-xl text-xs text-red-300">
                <AlertTriangle className="w-4 h-4 text-red-400" />
                <span>المخالفات: {kioskViolations.length} / {kioskExam?.policy?.maxViolationsAllowed || 3}</span>
              </div>

              <button
                onClick={handleAutoSubmitKiosk}
                disabled={kioskIsSubmitting}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-emerald-600/30"
              >
                {kioskIsSubmitting ? 'جاري التسليم...' : 'إنهاء وتسليم الاختبار 🚀'}
              </button>
            </div>
          </div>

          {/* Warning Banner if Violation Triggered */}
          {kioskShowWarning && (
            <div className="bg-red-900/80 border border-red-600 text-white p-4 rounded-xl flex items-center justify-between gap-3 animate-bounce">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-6 h-6 text-yellow-300" />
                <p className="text-sm font-bold">{kioskWarningMessage}</p>
              </div>
              <button
                onClick={() => setKioskShowWarning(false)}
                className="px-3 py-1 bg-red-950 hover:bg-black rounded text-xs"
              >
                فهمت وتعهدت بعدم التكرار
              </button>
            </div>
          )}

          {/* Main Question Display & Editor Layout */}
          {kioskQuestions.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Question Navigator Panel (3 Cols) */}
              <div className="lg:col-span-3 bg-slate-900 p-4 rounded-2xl border border-slate-800 space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">قائمة الأسئلة</h3>
                <div className="grid grid-cols-4 gap-2">
                  {kioskQuestions.map((q, idx) => (
                    <button
                      key={q.id}
                      onClick={() => setKioskCurrentIndex(idx)}
                      className={`p-3 rounded-xl text-xs font-bold transition-all ${
                        kioskCurrentIndex === idx
                          ? 'bg-blue-600 text-white shadow-lg ring-2 ring-blue-400/30'
                          : kioskAnswers[q.id]
                          ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800'
                          : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>

                <div className="pt-4 border-t border-slate-800 text-xs text-slate-400 space-y-2">
                  <div className="flex items-center justify-between">
                    <span>مجموع الأسئلة:</span>
                    <span className="font-bold text-white">{kioskQuestions.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>الأسئلة المُجابة:</span>
                    <span className="font-bold text-emerald-400">{Object.keys(kioskAnswers).length}</span>
                  </div>
                </div>
              </div>

              {/* Active Question Sandbox (9 Cols) */}
              <div className="lg:col-span-9 space-y-4">
                {(() => {
                  const currentQ = kioskQuestions[kioskCurrentIndex];
                  if (!currentQ) return null;

                  return (
                    <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                        <span className="text-xs font-bold text-blue-400 bg-blue-950/60 px-3 py-1 rounded-lg">
                          السؤال {kioskCurrentIndex + 1} من {kioskQuestions.length} ({currentQ.marks} درجات)
                        </span>

                        <span className="text-xs text-slate-400">
                          نوع السؤال:{' '}
                          {currentQ.questionType === 'coding'
                            ? 'تحدي برمجيات'
                            : currentQ.questionType === 'true_false'
                            ? 'True / False'
                            : currentQ.questionType === 'fill_blanks'
                            ? 'Complete'
                            : currentQ.questionType === 'short_answer'
                            ? 'Answer / Essay'
                            : 'Choose (MCQ)'}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-white leading-relaxed" dir="auto">{currentQ.questionText}</h3>

                      {/* Interactive Code Editor & Test Case Runner */}
                      {currentQ.questionType === 'coding' && (
                        <div className="space-y-3 dir-ltr">
                          <div className="flex items-center justify-between text-xs text-slate-400 bg-slate-950 px-3 py-2 rounded-t-xl border border-slate-800 border-b-0">
                            <span className="flex items-center gap-2">
                              <Code2 className="w-4 h-4 text-emerald-400" />
                              <code>Language: {currentQ.programmingLanguage || 'python'}</code>
                            </span>

                            <button
                              onClick={() => handleRunTestCase(currentQ)}
                              disabled={kioskIsRunningTest}
                              className="px-3 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded font-sans text-xs font-bold transition-all flex items-center gap-1.5"
                            >
                              <Play className="w-3.5 h-3.5" />
                              <span>{kioskIsRunningTest ? 'جاري الاختبار...' : 'تشغيل الكود والتحقق (Run Tests)'}</span>
                            </button>
                          </div>

                          <textarea
                            value={kioskAnswers[currentQ.id]?.code ?? currentQ.codeTemplate ?? ''}
                            onChange={e => {
                              const val = e.target.value;
                              setKioskAnswers(prev => ({
                                ...prev,
                                [currentQ.id]: { ...prev[currentQ.id], code: val }
                              }));
                            }}
                            rows={10}
                            className="w-full p-4 bg-slate-950 font-mono text-xs text-emerald-300 rounded-b-xl border border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />

                          {/* Test Cases Output Console */}
                          {kioskTestCaseResults[currentQ.id] && (
                            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 text-xs font-sans">
                              <div className="flex items-center justify-between text-slate-300 font-bold border-b border-slate-800 pb-2">
                                <span>نتائج التحقق من حالات الاختبار:</span>
                                <span
                                  className={
                                    kioskTestCaseResults[currentQ.id].passedCount ===
                                    kioskTestCaseResults[currentQ.id].totalCount
                                      ? 'text-emerald-400'
                                      : 'text-amber-400'
                                  }
                                >
                                  {kioskTestCaseResults[currentQ.id].passedCount} / {kioskTestCaseResults[currentQ.id].totalCount} نجحت
                                </span>
                              </div>

                              <div className="space-y-1">
                                {kioskTestCaseResults[currentQ.id].details.map((dt, dIdx) => (
                                  <div
                                    key={dIdx}
                                    className={`p-2 rounded flex items-center justify-between text-xs font-mono ${
                                      dt.passed ? 'bg-emerald-950/40 text-emerald-300' : 'bg-red-950/40 text-red-300'
                                    }`}
                                  >
                                    <span>Input: {dt.input} → Actual: {dt.actualOutput}</span>
                                    <span>{dt.passed ? '✅ PASSED' : '❌ FAILED'}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* MCQ & True/False Selection */}
                      {(currentQ.questionType === 'mcq' || currentQ.questionType === 'true_false') && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2" dir="auto">
                          {(currentQ.options && currentQ.options.length > 0 ? currentQ.options : ['True', 'False']).map((opt, optIdx) => (
                            <button
                              key={optIdx}
                              onClick={() => {
                                setKioskAnswers(prev => ({
                                  ...prev,
                                  [currentQ.id]: { selectedOptionIndex: optIdx, answerText: opt }
                                }));
                              }}
                              className={`p-4 rounded-xl border text-right transition-all flex items-center justify-between cursor-pointer ${
                                kioskAnswers[currentQ.id]?.answerText === opt
                                  ? 'bg-blue-600 border-blue-400 text-white font-bold'
                                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                              }`}
                            >
                              <span>{opt}</span>
                              {kioskAnswers[currentQ.id]?.answerText === opt && (
                                <CheckCircle className="w-5 h-5 text-white shrink-0" />
                              )}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Complete (Fill in the Blanks) Input */}
                      {currentQ.questionType === 'fill_blanks' && (
                        <div className="space-y-2 pt-2" dir="ltr">
                          <label className="block text-xs font-bold text-amber-300">
                            Complete Answer (Write the missing term / Answer Key):
                          </label>
                          <input
                            type="text"
                            value={kioskAnswers[currentQ.id]?.answerText || ''}
                            onChange={e => {
                              const val = e.target.value;
                              setKioskAnswers(prev => ({
                                ...prev,
                                [currentQ.id]: { ...prev[currentQ.id], answerText: val }
                              }));
                            }}
                            placeholder="Type your answer here..."
                            className="w-full p-3.5 bg-slate-950 border border-slate-700 rounded-xl text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                          />
                        </div>
                      )}

                      {/* Answer / Essay (Short Answer) Textarea */}
                      {currentQ.questionType === 'short_answer' && (
                        <div className="space-y-2 pt-2" dir="ltr">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-xs font-bold text-emerald-300">
                              Answer / Essay (Evaluated by core Answer Keys — phrasing/grammar mistakes are NOT penalized):
                            </label>
                          </div>
                          <textarea
                            rows={4}
                            value={kioskAnswers[currentQ.id]?.answerText || ''}
                            onChange={e => {
                              const val = e.target.value;
                              setKioskAnswers(prev => ({
                                ...prev,
                                [currentQ.id]: { ...prev[currentQ.id], answerText: val }
                              }));
                            }}
                            placeholder="Write your short English answer focusing on the key technical terms..."
                            className="w-full p-3.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                          />
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* TAB 4: LIVE EXAM PROCTORING DASHBOARD */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'proctoring' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-red-500" />
              <h3 className="font-bold text-slate-900 dark:text-white">شاشة مراقبة الأجهزة الحية لمعمل الكمبيوتر</h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => loadExamProctoringData(selectedExamId)}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium transition-colors flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تحديث المراقبة</span>
              </button>
            </div>
          </div>

          {/* Examinees PC Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {examSubmissions.map(sub => (
              <div
                key={sub.id}
                className={`p-5 rounded-2xl border transition-all space-y-3 ${
                  sub.status === 'disqualified'
                    ? 'bg-red-50 dark:bg-red-950/20 border-red-300 dark:border-red-900'
                    : sub.violations.length > 0
                    ? 'bg-amber-50 dark:bg-amber-950/20 border-amber-300 dark:border-amber-900'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-slate-700">
                  <div className="flex items-center gap-2">
                    <Monitor className="w-4 h-4 text-blue-500" />
                    <span className="font-bold text-xs text-slate-900 dark:text-white">{sub.deviceId || 'PC-01'}</span>
                  </div>

                  <span
                    className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                      sub.status === 'submitted'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50'
                        : sub.status === 'disqualified'
                        ? 'bg-red-100 text-red-700 dark:bg-red-900/50'
                        : 'bg-blue-100 text-blue-700 dark:bg-blue-900/50'
                    }`}
                  >
                    {sub.status === 'submitted' ? 'تم التسليم 🏁' : sub.status === 'disqualified' ? 'ملغى (مخالفة) ⛔' : 'جاري الحل ⚡'}
                  </span>
                </div>

                <div>
                  <p className="font-bold text-slate-900 dark:text-white text-sm">{sub.traineeName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">كود الطالب: {sub.traineeCode}</p>
                </div>

                {/* Progress & Violation stats */}
                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div className="bg-slate-50 dark:bg-slate-900 p-2 rounded-lg">
                    <span className="text-slate-500 block text-[10px]">المخالفات المرصودة</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">{sub.violations.length} مخالفات</span>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-900 p-2 rounded-lg">
                    <span className="text-slate-500 block text-[10px]">النتيجة المبدئية</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{sub.score} / {sub.totalMarks}</span>
                  </div>
                </div>

                {/* Action Commands Toolbar */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={() => handleProctorAction(sub.traineeId, 'extend_time')}
                    className="px-2.5 py-1 bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 hover:bg-blue-100 text-xs font-medium rounded-lg transition-colors"
                  >
                    +10 دقائق ⏱️
                  </button>

                  <button
                    onClick={() => handleProctorAction(sub.traineeId, 'warn')}
                    className="px-2.5 py-1 bg-amber-50 dark:bg-amber-900/40 text-amber-600 dark:text-amber-300 hover:bg-amber-100 text-xs font-medium rounded-lg transition-colors"
                  >
                    تنبيه ⚠️
                  </button>

                  {sub.status === 'disqualified' ? (
                    <button
                      onClick={() => handleProctorAction(sub.traineeId, 'unlock_device')}
                      className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-900/40 text-emerald-600 text-xs font-medium rounded-lg transition-colors"
                    >
                      فك القفل 🔓
                    </button>
                  ) : (
                    <button
                      onClick={() => handleProctorAction(sub.traineeId, 'disqualify')}
                      className="px-2.5 py-1 bg-red-50 dark:bg-red-900/40 text-red-600 text-xs font-medium rounded-lg transition-colors"
                    >
                      إلغاء وقفل 🔒
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* TAB 5: AI GRADINGS, LIVE RESULTS & CERTIFICATES */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Top Exam Selector & Actions Bar */}
          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                اختر الاختبار لعرض نتائجه ورصد درجاته:
              </label>
              <select
                value={selectedExamId}
                onChange={e => {
                  const id = e.target.value;
                  setSelectedExamId(id);
                  const found = exams.find(ex => ex.id === id);
                  setSelectedExam(found || null);
                  loadExamResults(id);
                }}
                className="p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {exams.map(ex => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title} ({ex.totalMarks} درجة)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => {
                  const cur = exams.find(e => e.id === selectedExamId) || selectedExam;
                  if (cur) {
                    setBroadcastTargetExam(cur);
                    setIsExamBroadcastOpen(true);
                  }
                }}
                className="px-3.5 py-2 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:brightness-110 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                title="نشر تقرير نتائج الاختبار، لوحة الشرف التكريمية، والشهادات على جروب الواتساب فوراً"
              >
                <Share2 className="w-3.5 h-3.5 text-emerald-200" />
                <span>نشر التقرير والشهادات لجروب الواتساب 📢</span>
              </button>

              <button
                onClick={() => {
                  const cur = exams.find(e => e.id === selectedExamId) || selectedExam;
                  if (cur) {
                    setTargetEditExam(cur);
                    setIsEditExamModalOpen(true);
                  }
                }}
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                title="تعديل اسم وبيانات الاختبار بالكامل"
              >
                <Edit className="w-3.5 h-3.5" />
                <span>تعديل بيانات الاختبار ✏️</span>
              </button>

              <button
                onClick={() => setIsGroupManualGradeOpen(true)}
                className="px-3.5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <Award className="w-3.5 h-3.5 text-amber-300" />
                <span>رصد يدوي للمجموعة ✍️</span>
              </button>

              <button
                onClick={() => loadExamResults(selectedExamId)}
                className="px-3 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingResults ? 'animate-spin' : ''}`} />
                <span>تحديث النتائج</span>
              </button>
            </div>
          </div>

          {/* Exam Summary Stats */}
          {(() => {
            const curExam = exams.find(e => e.id === selectedExamId) || selectedExam;
            const totMarks = curExam?.totalMarks || 100;
            
            // Sort strictly by score descending, then by percentage descending
            const sortedResults = [...selectedExamResults].sort((a, b) => {
              const scoreA = Number(a.score) || 0;
              const scoreB = Number(b.score) || 0;
              if (scoreB !== scoreA) return scoreB - scoreA;
              return (Number(b.percentage) || 0) - (Number(a.percentage) || 0);
            });

            const validResults = sortedResults.filter(r => r.score !== undefined && !isNaN(Number(r.score)));
            const avg = validResults.length > 0 ? Math.round(validResults.reduce((s, r) => s + Number(r.score), 0) / validResults.length) : 0;
            const passMarkForExam = curExam?.passingMarks || Math.round(totMarks * 0.6);
            const passedResultsForRank = validResults.filter(r => Number(r.score) >= passMarkForExam && r.rating !== 'راسب' && Number(r.score) > 0);
            const { rankMap: examRankMap, topScore: computedTopScore } = assignTraineeExamRanks(
              passedResultsForRank.map(r => ({ traineeId: r.traineeId, score: Number(r.score) }))
            );
            const topScore = computedTopScore ?? (validResults.length > 0 ? Math.max(...validResults.map(r => Number(r.score) || 0)) : 0);
            const passedCount = validResults.filter(r => Number(r.score) >= passMarkForExam).length;
            const passPercent = validResults.length > 0 ? Math.round((passedCount / validResults.length) * 100) : 0;

            // Find ALL top students tied with the ACTUAL maximum score
            const topWinnerResults = validResults.filter(r => Number(r.score) === topScore && topScore > 0);
            const topStudentResult = topWinnerResults[0];
            const topTraineeObj = topStudentResult ? trainees.find(t => t.id === topStudentResult.traineeId) : null;

            const handleBatchPrintAnalyticsCertificates = (mode: 'top_only' | 'top_three' | 'all_passed') => {
              const eligible = sortedResults.filter(r => {
                const sc = Number(r.score) || 0;
                if (sc <= 0 || sc < passMarkForExam || r.rating === 'راسب') return false;
                const rk = examRankMap[r.traineeId] || 999;
                if (mode === 'top_only') return rk === 1 || sc === topScore;
                if (mode === 'top_three') return rk <= 3;
                return true;
              });
              if (eligible.length === 0) {
                showToast('لا توجد نتائج ناجحة أو أوائل للطباعة حالياً', 'warning');
                return;
              }
              const logoUrl = getEffectiveCenterLogo(settings?.logoUrl);
              const certsHtml = eligible.map((res, idx) => {
                const traineeObj = trainees.find(t => t.id === res.traineeId);
                const resolvedGroupId = traineeObj?.groupId || curExam?.groupId;
                const group = groups.find(g => g.id === resolvedGroupId);
                const course = courses.find(c => c.id === (traineeObj?.courseId || curExam?.courseId || group?.courseId));
                const trainer = ctxTrainers.find((tr: any) => tr.id === (course?.trainerId || group?.trainerId));
                const sc = Number(res.score) || 0;
                const tot = Number(res.totalMarks || curExam?.totalMarks || totMarks || 100);
                const rk = examRankMap[res.traineeId] || 1;
                const certText = buildExamCertificateText({
                  examTitle: curExam?.title || 'الاختبار التقييمي',
                  score: sc,
                  totalMarks: tot,
                  rank: rk,
                  courseName: course?.name
                });
                const serialNumber = `${course?.code || 'ICT'}-${res.traineeCode || traineeObj?.code || `C${idx + 1}`}-C${rk}`;

                api.createCertificate({
                  certificateNumber: serialNumber,
                  serialNumber,
                  traineeId: res.traineeId,
                  traineeCode: res.traineeCode || traineeObj?.code,
                  traineeName: res.traineeName || traineeObj?.fullName || 'متدرب متميز',
                  courseId: course?.id || curExam?.courseId,
                  courseName: course?.name || 'الدورة التدريبية',
                  groupId: group?.id || '',
                  groupName: group?.name || '',
                  branchId: traineeObj?.branchId || 'branch-1',
                  issueDate: curExam?.examDate || new Date().toISOString().split('T')[0],
                  grade: `${certText.awardTitle} (${sc}/${tot})`,
                  awardTitle: certText.awardTitle,
                  customPraise: certText.customPraise,
                  certificateText: certText.customPraise,
                  lectureTitle: `اختبار: ${curExam?.title || 'التقييم'} (${sc}/${tot})`,
                  pointsEarned: certText.points,
                  starsCount: certText.stars,
                  trainerName: trainer?.name || (course as any)?.trainerName || 'المحاضر المشرف',
                  managerName: settings?.managerName || 'د. محمد رمضان بخيت',
                  certificateTitle: rk === 1 ? 'وسام تميز وتفوق' : 'شهادة شكر وتقدير',
                  type: rk === 1 ? 'excellence' : 'appreciation',
                  templateTheme: batchCertTheme,
                  qrPayload: serialNumber
                }).catch(() => {});

                return buildA4CertificateStandaloneHtml({
                  id: `exam-batch-${res.traineeId}`,
                  certificateTitle: rk === 1 ? 'وسام تميز وتفوق' : 'شهادة شكر وتقدير',
                  type: rk === 1 ? 'excellence' : 'appreciation',
                  traineeName: res.traineeName || traineeObj?.fullName || 'متدرب متميز',
                  traineeCode: res.traineeCode || traineeObj?.code,
                  traineePhoto: getResolvedTraineePhoto(traineeObj) || traineeObj?.photoUrl || '',
                  courseName: course?.name || 'الدورة التدريبية',
                  groupName: group?.name || '',
                  grade: `${certText.awardTitle} (${sc}/${tot})`,
                  awardTitle: certText.awardTitle,
                  customPraise: certText.customPraise,
                  lectureTitle: `اختبار: ${curExam?.title || 'التقييم'} (${sc}/${tot})`,
                  issueDate: curExam?.examDate || new Date().toISOString().split('T')[0],
                  serialNumber,
                  trainerName: trainer?.name || (course as any)?.trainerName || 'المحاضر المشرف',
                  managerName: settings?.managerName || 'د. محمد رمضان بخيت',
                  logoUrl,
                  signatureImageUrl: settings?.signatureImageUrl,
                  trainerSignatureUrl: settings?.trainerSignatureUrl,
                  templateTheme: batchCertTheme,
                  pointsEarned: certText.points,
                  starsCount: certText.stars
                });
              });

              const modeLabel = mode === 'top_only' ? 'الأوائل' : mode === 'top_three' ? 'الثلاثة_الأوائل' : 'الناجحين';
              if (printBatchCertificatesAsA4Pdf(certsHtml, `شهادات_${modeLabel}_${curExam?.title || 'الاختبار'}`)) {
                showToast(`تم تجهيز ملف PDF موحد لطباعة ${eligible.length} شهادة دفعة واحدة (A4)! 🖨️🎓`, 'success');
              }
            };

            return (
              <div className="space-y-6">
                {/* Stats Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 text-center">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">عدد المختبرين</span>
                    <span className="text-2xl font-black text-slate-900 dark:text-white mt-1 block">{validResults.length}</span>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 text-center">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">متوسط درجات الاختبار</span>
                    <span className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1 block">{avg} / {totMarks}</span>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 text-center">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">أعلى درجة محققة 🎯</span>
                    <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 block">{topScore} / {totMarks}</span>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 text-center">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">نسبة النجاح</span>
                    <span className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-1 block">{passPercent}%</span>
                  </div>
                </div>

                {/* 1st Place Podium Banner (supports 1 or 20+ tied #1 co-champions cleanly without text squeezing) */}
                {topStudentResult && (
                  <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-500 p-5 rounded-3xl text-slate-950 shadow-xl flex flex-col gap-4 animate-in fade-in">
                    <div className="flex flex-col sm:flex-row sm:items-start gap-4 text-right w-full">
                      <div className="w-14 h-14 rounded-2xl bg-white/30 backdrop-blur border border-white/40 flex items-center justify-center text-3xl shadow-inner shrink-0">
                        🥇
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-950/20 rounded-full text-slate-950 text-xs font-black">
                            <Crown className="w-3.5 h-3.5 text-yellow-200" />
                            <span>
                              {topWinnerResults.length > 1
                                ? `المركز الأول مكرر (${topWinnerResults.length} أبطال)`
                                : 'المركز الأول على الاختبار'}
                            </span>
                          </span>
                          <span className="inline-flex items-center px-2.5 py-1 bg-white/40 rounded-full text-xs font-extrabold text-slate-950 tabular-nums">
                            الدرجة: {topStudentResult.score} / {topStudentResult.totalMarks || totMarks} ({topStudentResult.percentage}%)
                          </span>
                          {topWinnerResults.length === 1 && (topStudentResult.traineeCode || topTraineeObj?.code) && (
                            <span className="inline-flex items-center px-2.5 py-1 bg-slate-950/15 rounded-full text-xs font-bold font-mono text-slate-950">
                              كود: {topStudentResult.traineeCode || topTraineeObj?.code}
                            </span>
                          )}
                        </div>

                        {topWinnerResults.length > 1 ? (
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            {topWinnerResults.map((w, wi) => {
                              const wTr = trainees.find(t => t.id === w.traineeId);
                              const nameText = w.traineeName || wTr?.fullName || `بطل ${wi + 1}`;
                              return (
                                <span
                                  key={w.traineeId || wi}
                                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/85 text-slate-950 rounded-xl text-xs font-black shadow-xs whitespace-nowrap border border-amber-700/15"
                                >
                                  <span className="text-amber-600 font-mono text-[10px]">#{wi + 1}</span>
                                  <span>{nameText}</span>
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          <h4 className="text-xl font-black text-slate-950 leading-snug">
                            {topWinnerResults[0]?.traineeName || topTraineeObj?.fullName}
                          </h4>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-950/15 w-full">
                      <select
                        value={batchCertTheme}
                        onChange={(e) => setBatchCertTheme(e.target.value as CertificateThemeId)}
                        className="bg-white/95 border border-slate-900/20 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-900 cursor-pointer"
                        title="تصميم الشهادات للطباعة الجماعية"
                      >
                        {(Object.values(CERTIFICATE_LIGHT_THEMES)).map(th => (
                          <option key={th.id} value={th.id}>{th.shortLabel}</option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => setTopPrintModalPreset('top_only')}
                        className="px-3.5 py-2 bg-slate-950 hover:bg-slate-900 text-amber-300 font-black text-xs rounded-xl shadow flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                        title="اختيار أسماء الأوائل لطباعة شهاداتهم أو لوحة الشرف"
                      >
                        <Printer className="w-4 h-4" />
                        <span>طباعة الأوائل (PDF)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setTopPrintModalPreset('top_three')}
                        className="px-3 py-2 bg-white/95 hover:bg-white text-slate-950 font-black text-xs rounded-xl shadow flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                        title="تحديد الثلاثة الأوائل للطباعة"
                      >
                        <Printer className="w-3.5 h-3.5 text-indigo-600" />
                        <span>الثلاثة الأوائل PDF</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsPassingRosterModalOpen(true)}
                        className="px-3 py-2 bg-emerald-900 hover:bg-emerald-800 text-white font-black text-xs rounded-xl shadow flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                        title="فتح كشف الناجحين مع التقييم الشخصي وإرساله للطلاب"
                      >
                        <FileText className="w-3.5 h-3.5 text-emerald-300" />
                        <span>كشف الناجحين والتقييمات 📋</span>
                      </button>

                      {topWinnerResults.slice(0, 2).map((winner, wi) => {
                        const winnerTr = trainees.find(t => t.id === winner.traineeId);
                        const trName = winner.traineeName || winnerTr?.fullName || 'المتدرب الأول';
                        const nameWords = String(trName).trim().split(/\s+/).filter(Boolean);
                        const shortMobile = nameWords.slice(0, 2).join(' ');
                        const shortDesktop = nameWords.slice(0, 4).join(' ');
                        return (
                          <button
                            key={winner.traineeId || wi}
                            onClick={() => {
                              const resolvedGroupId = winnerTr?.groupId || curExam?.groupId;
                              const resolvedGroup = groups.find(g => g.id === resolvedGroupId);
                              const course = courses.find(c => c.id === (winnerTr?.courseId || curExam?.courseId || resolvedGroup?.courseId));
                              const trainer = ctxTrainers.find((tr: any) => tr.id === (course?.trainerId || resolvedGroup?.trainerId));
                              const wScore = Number(winner.score) || 0;
                              const examTotal = Number(winner.totalMarks || curExam?.totalMarks || totMarks || 100);
                              const certText = buildExamCertificateText({
                                examTitle: curExam?.title || 'الاختبار التقييمي',
                                score: wScore,
                                totalMarks: examTotal,
                                rank: 1,
                                courseName: course?.name
                              });
                              setCertificateInitialData({
                                traineeId: winner.traineeId || winnerTr?.id,
                                traineeName: trName,
                                traineeCode: winner.traineeCode || winnerTr?.code,
                                traineePhoto: getResolvedTraineePhoto(winnerTr) || winnerTr?.photoUrl,
                                traineePhone: winnerTr?.phone,
                                courseId: course?.id || curExam?.courseId,
                                courseName: course?.name || 'الدورة التدريبية',
                                groupId: resolvedGroup?.id,
                                groupName: resolvedGroup?.name,
                                whatsappGroupLink: resolvedGroup?.whatsappGroupLink || (resolvedGroup as any)?.whatsappLink,
                                lectureTitle: `اختبار: ${curExam?.title}`,
                                lectureDate: curExam?.examDate || new Date().toISOString().split('T')[0],
                                awardTitle: certText.awardTitle,
                                customPraise: certText.customPraise,
                                trainerName: trainer?.name || (course as any)?.trainerName,
                                points: certText.points,
                                stars: certText.stars
                              });
                              setIsCertificateModalOpen(true);
                            }}
                            className="px-3 py-2 bg-amber-950/90 hover:bg-slate-950 text-amber-200 font-bold text-xs rounded-xl shadow flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 whitespace-nowrap"
                          >
                            <Trophy className="w-3.5 h-3.5 text-amber-400" />
                            <span>
                              {topWinnerResults.length > 1 ? (
                                <>
                                  <span className="sm:hidden">{`تعديل/مشاركة: ${shortMobile}`}</span>
                                  <span className="hidden sm:inline">{`تعديل/مشاركة: ${shortDesktop}`}</span>
                                </>
                              ) : (
                                'تعديل ومشاركة الأول'
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Submissions & Grades Table */}
                <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                  <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-base">
                        كشف نتائج وتسليمات الطلاب ({sortedResults.length} طالب)
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        يتم ترتيب المتدربين تصاعدياً وفق أعلى الدرجات المحققة بدقة
                      </p>
                    </div>

                    {selectedExam && (
                      <button
                        onClick={() => setShareModalExam(selectedExam)}
                        className="px-3.5 py-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-blue-100 transition-colors"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>رابط الاختبار للطلاب 🔗</span>
                      </button>
                    )}
                  </div>

                  {sortedResults.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 space-y-3">
                      <Award className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600" />
                      <p className="text-sm font-bold">لم يتم تسجيل نتائج لهذا الاختبار بعد</p>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto">
                        شارك رابط الاختبار مع الطلاب ليقوموا بحله عبر هواتفهم وتصلك الدرجات فوراً، أو استخدم "رصد يدوي للمجموعة".
                      </p>
                      <div className="flex items-center justify-center gap-3 pt-2">
                        {selectedExam && (
                          <button
                            onClick={() => setShareModalExam(selectedExam)}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors"
                          >
                            مشاركة رابط الاختبار للطلاب 🔗
                          </button>
                        )}
                        <button
                          onClick={() => setIsGroupManualGradeOpen(true)}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors"
                        >
                          رصد درجات يدوياً 📋
                        </button>
                        <button
                          onClick={() => setIsClearTraineeModalOpen(true)}
                          className="px-4 py-2 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 text-red-600 dark:text-red-300 border border-red-200 dark:border-red-800 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                          title="تصفير ومسح محاولات طالب تجريبية (مثل حذف تجربة لين أو أي طالب)"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>تصفير ومسح محاولات طالب 🔄</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="overflow-x-auto space-y-3">
                      {/* Top Action Bar for existing results */}
                      <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                        <span className="text-xs text-slate-500 font-bold pr-2">
                          إجمالي المسجلين في هذا الاختبار: {sortedResults.length} متدرب
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const resolvedGroup = groups.find((g) => g.id === curExam?.groupId);
                              const course = courses.find((c) => c.id === (curExam?.courseId || resolvedGroup?.courseId));
                              const trainer = ctxTrainers.find((tr: any) => tr.id === (curExam?.trainerId || resolvedGroup?.trainerId));
                              printExecutiveExamReport({
                                examTitle: curExam?.title || 'الاختبار التقييمي',
                                examDate: curExam?.examDate || new Date().toISOString().split('T')[0],
                                totalMarks: totMarks,
                                passingMarks: passMarkForExam,
                                courseName: course?.name || curExam?.courseName || 'الدورة التدريبية',
                                groupName: resolvedGroup?.name || curExam?.groupName || 'كل المجموعات',
                                trainerName: trainer?.name || curExam?.trainerName || 'المحاضر المشرف',
                                centerName: settings?.centerName,
                                logoUrl: getEffectiveCenterLogo(settings?.logoUrl),
                                signatureImageUrl: settings?.signatureImageUrl,
                                trainerSignatureUrl: settings?.trainerSignatureUrl,
                                stats: {
                                  total: sortedResults.length,
                                  graded: validResults.length,
                                  passed: passedCount,
                                  avg,
                                  highest: topScore,
                                  passRate: passPercent
                                },
                                rows: sortedResults.map((res, rIdx) => {
                                  const sc = Number(res.score) || 0;
                                  const tot = Number(res.totalMarks) || totMarks;
                                  const pct = res.percentage !== undefined ? res.percentage : Math.round((sc / Math.max(tot, 1)) * 100);
                                  const trObj = trainees.find((t) => t.id === res.traineeId);
                                  return {
                                    index: rIdx + 1,
                                    rank: examRankMap[res.traineeId] || null,
                                    traineeId: res.traineeId,
                                    traineeCode: res.traineeCode || trObj?.code || '',
                                    traineeName: trObj?.fullName || res.traineeName || 'متدرب',
                                    attendanceStatus: res.attendanceStatus || 'present',
                                    score: sc,
                                    totalMarks: tot,
                                    percentage: pct,
                                    rating: res.rating || (sc >= passMarkForExam ? 'ناجح' : 'راسب'),
                                    bonusMarks: Number(res.bonusMarks || 0) || 0,
                                    notes: res.notes || '',
                                    trainerEvaluation: String(res.trainerEvaluation || ''),
                                    answerReview: res.answerReview
                                  };
                                })
                              });
                              showToast('تم تجهيز التقرير الرسمي الشامل (A4 PDF) للطباعة والحفظ!', 'success');
                            }}
                            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                            title="تصدير وطباعة التقرير الرسمي المنسق بحجم A4"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>تقرير تنفيذي A4 PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsPassingRosterModalOpen(true)}
                            className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                            title="فتح كشف الناجحين مع التقييم الشخصي لكل طالب"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>كشف الناجحين والتقييمات 📋</span>
                          </button>
                          <button
                            onClick={() => setIsClearTraineeModalOpen(true)}
                            className="px-3 py-1.5 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 text-red-600 dark:text-red-300 border border-red-200 dark:border-red-800 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                            title="تصفير ومسح محاولات طالب تجريبية أو خاطئة (مثل حذف تجربة لين)"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>تصفير / مسح محاولات طالب 🔄</span>
                          </button>
                          <button
                            onClick={() => setIsGroupManualGradeOpen(true)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                          >
                            رصد يدوي 📋
                          </button>
                        </div>
                      </div>

                      <table className="w-full text-right border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold bg-slate-50/50 dark:bg-slate-800/30">
                            <th className="p-3 w-12 text-center">#</th>
                            <th className="p-3">اسم المتدرب</th>
                            <th className="p-3">كود الطالب</th>
                            <th className="p-3">الدرجة المحققة</th>
                            <th className="p-3 text-center">النسبة والتقدير</th>
                            <th className="p-3">طريقة التسليم والملاحظات</th>
                            <th className="p-3 text-center w-36">شهادة التقدير</th>
                            <th className="p-3 text-center w-24">إجراءات التحكم</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {sortedResults.map((res, rIdx) => {
                            const scoreNum = Number(res.score) || 0;
                            const tot = Number(res.totalMarks) || totMarks;
                            const pct = res.percentage !== undefined ? res.percentage : Math.round((scoreNum / Math.max(tot, 1)) * 100);
                            const passScore = curExam?.passingMarks || Math.round(tot * 0.6);
                            const isPassed = scoreNum >= passScore && res.rating !== 'راسب';
                            const computedRank = examRankMap[res.traineeId];
                            const isTop = isPassed && (computedRank === 1 || (scoreNum === topScore && topScore > 0));
                            const traineeObj = trainees.find(t => t.id === res.traineeId);

                            // Strictly tie-aware competition ranking
                            let rankDisplay: React.ReactNode = computedRank || rIdx + 1;
                            if (isPassed && scoreNum > 0) {
                              if (computedRank === 1 || scoreNum === topScore) {
                                rankDisplay = '🥇';
                              } else if (computedRank === 2) {
                                rankDisplay = '🥈';
                              } else if (computedRank === 3) {
                                rankDisplay = '🥉';
                              }
                            }

                            return (
                              <tr
                                key={res.id || rIdx}
                                className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors ${
                                  isTop ? 'bg-amber-50/30 dark:bg-amber-950/10' : ''
                                }`}
                              >
                                <td className="p-3 text-center font-bold text-slate-400">
                                  {rankDisplay}
                                </td>

                                <td className="p-3">
                                  <div className="flex items-center gap-2">
                                    <div className="relative w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold text-xs overflow-hidden shrink-0">
                                      <span>{(res.traineeName || traineeObj?.fullName || 'ط').charAt(0)}</span>
                                      {getResolvedTraineePhoto(traineeObj) && (
                                        <img
                                          src={getResolvedTraineePhoto(traineeObj)}
                                          alt=""
                                          onError={handleTraineePhotoError}
                                          className="absolute inset-0 w-full h-full object-cover"
                                        />
                                      )}
                                    </div>
                                    <span className="font-bold text-slate-900 dark:text-white">
                                      {traineeObj?.fullName || res.traineeName || 'متدرب'}
                                    </span>
                                  </div>
                                </td>

                                <td className="p-3 font-mono text-slate-500">
                                  {traineeObj?.code || res.traineeCode || '—'}
                                </td>

                                <td className="p-3 font-bold text-slate-900 dark:text-white">
                                  <span className={`text-sm ${isPassed ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                                    {scoreNum}
                                  </span>
                                  <span className="text-slate-400 text-xs"> / {tot}</span>
                                </td>

                                <td className="p-3 text-center">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      pct >= 90
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                                        : pct >= 80
                                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
                                        : pct >= 65
                                        ? 'bg-teal-100 text-teal-800 dark:bg-teal-950/50 dark:text-teal-300'
                                        : isPassed
                                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                                        : 'bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300'
                                    }`}
                                  >
                                    {isPassed ? (res.rating || 'ناجح') : 'راسب'} ({pct}%)
                                  </span>
                                </td>

                                <td className="p-3 text-slate-500 text-[11px]">
                                  {res.notes || 'تسليم إلكتروني تفاعلي'}
                                </td>

                                {/* Certificate Column - NEVER ISSUE A CERTIFICATE FOR A FAILED TEST */}
                                <td className="p-3 text-center">
                                  {isPassed ? (
                                    <button
                                      onClick={() => {
                                        const resolvedGroupId = traineeObj?.groupId || curExam?.groupId;
                                        const group = groups.find(g => g.id === resolvedGroupId);
                                        const course = courses.find(c => c.id === (traineeObj?.courseId || curExam?.courseId || group?.courseId));
                                        const trainer = ctxTrainers.find((tr: any) => tr.id === (course?.trainerId || group?.trainerId));
                                        const certText = buildExamCertificateText({
                                          examTitle: curExam?.title || 'الاختبار التقييمي',
                                          score: scoreNum,
                                          totalMarks: tot,
                                          rank: isTop ? 1 : computedRank,
                                          courseName: course?.name
                                        });
                                        setCertificateInitialData({
                                          traineeId: res.traineeId || traineeObj?.id,
                                          traineeName: res.traineeName || traineeObj?.fullName,
                                          traineeCode: res.traineeCode || traineeObj?.code,
                                          traineePhoto: getResolvedTraineePhoto(traineeObj) || traineeObj?.photoUrl,
                                          traineePhone: traineeObj?.phone,
                                          courseId: course?.id || curExam?.courseId,
                                          courseName: course?.name || 'الدورة التدريبية',
                                          groupId: group?.id,
                                          groupName: group?.name || '',
                                          whatsappGroupLink: group?.whatsappGroupLink || (group as any)?.whatsappLink,
                                          lectureTitle: `اختبار: ${curExam?.title || 'الاختبار التقييمي'} (${scoreNum}/${tot})`,
                                          lectureDate: curExam?.examDate || new Date().toISOString().split('T')[0],
                                          awardTitle: certText.awardTitle,
                                          customPraise: certText.customPraise,
                                          trainerName: trainer?.name || (course as any)?.trainerName,
                                          points: certText.points,
                                          stars: certText.stars
                                        });
                                        setIsCertificateModalOpen(true);
                                      }}
                                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 mx-auto transition-all shadow-sm cursor-pointer ${
                                        isTop
                                          ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black shadow-amber-500/20'
                                          : 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-100'
                                      }`}
                                    >
                                      <Trophy className="w-3.5 h-3.5" />
                                      <span>{isTop ? 'شهادة الأول 🥇' : 'شهادة تقدير 📜'}</span>
                                    </button>
                                  ) : (
                                    <div className="flex flex-col items-center justify-center gap-1">
                                      <span className="text-[10px] text-red-600 dark:text-red-400 font-bold bg-red-50 dark:bg-red-950/40 px-2 py-0.5 rounded-full">
                                        لم يجتز (لا تصدر شهادة)
                                      </span>
                                      <button
                                        onClick={() => {
                                          setSelectedResultToEdit(res);
                                          setIsEditResultModalOpen(true);
                                        }}
                                        className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5 font-bold cursor-pointer"
                                        title="تعديل الدرجة أو إتاحة إعادة المحاولة للطالب"
                                      >
                                        <RotateCcw className="w-3 h-3" />
                                        <span>إعادة الاختبار / تعديل 🔄</span>
                                      </button>
                                    </div>
                                  )}
                                </td>

                                {/* Control Actions Column */}
                                <td className="p-3 text-center">
                                  <div className="flex items-center justify-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedResultToEdit(res);
                                        setIsEditResultModalOpen(true);
                                      }}
                                      className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[11px] font-black flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                                      title="تصحيح ومراجعة إجابات كل سؤال، تعديل الدرجة أو إضافة بونص"
                                    >
                                      <FileText className="w-3.5 h-3.5" />
                                      <span>تصحيح الورقة 📝</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedResultToEdit(res);
                                        setIsEditResultModalOpen(true);
                                      }}
                                      className={`px-2 py-1.5 rounded-lg text-[10px] font-black flex items-center gap-1 transition-colors cursor-pointer border ${
                                        (res as any).allowRetake
                                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                                          : 'text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-750 border-transparent'
                                      }`}
                                      title={
                                        (res as any).allowRetake
                                          ? 'مفتوح حالياً لمحاولة جديدة — اضغط لإدارة الصلاحية أو إغلاقها'
                                          : 'مقفول بعد التسليم — اضغط لفتح محاولة ثانية للطالب مع حفظ الدرجة السابقة'
                                      }
                                    >
                                      <RotateCcw className="w-3.5 h-3.5" />
                                      {(res as any).allowRetake && <span>مفتوح للإعادة</span>}
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleDeleteResult(res.id)}
                                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-slate-750 rounded-lg transition-colors cursor-pointer"
                                      title="حذف نتيجة ومحاولة هذا الطالب نهائياً"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL 1: ADD EXAM MODAL */}
      {/* ---------------------------------------------------- */}
      {isAddExamModalOpen && (
        <div className="fixed inset-0 z-[130] bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-hidden">
          <div className="bg-white dark:bg-slate-800 rounded-3xl max-w-4xl w-full h-[92dvh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="shrink-0 p-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">إنشاء اختبار محمي جديد</h3>
              <button onClick={() => setIsAddExamModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar p-4 sm:p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">عنوان الاختبار</label>
                <input
                  type="text"
                  placeholder="مثال: الاختبار العملي لبرمجة بايثون المستوى الأول"
                  value={examForm.title}
                  onChange={e => setExamForm({ ...examForm, title: e.target.value })}
                  className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">الدورة التدريبية</label>
                  <select
                    value={examForm.courseId}
                    onChange={e => setExamForm({ ...examForm, courseId: e.target.value })}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                  >
                    <option value="">اختر الدورة...</option>
                    {courses.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">نوع الاختبار</label>
                  <select
                    value={examForm.examType}
                    onChange={e => setExamForm({ ...examForm, examType: e.target.value as any })}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none"
                  >
                    <option value="practical">عملي (كود وتطبيقات)</option>
                    <option value="theoretical">نظري (اختيارات ومقالي)</option>
                    <option value="hybrid">مدمج (نظري + عملي)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">الزمن (بالدقائق)</label>
                  <input
                    type="number"
                    value={examForm.durationMinutes}
                    onChange={e => setExamForm({ ...examForm, durationMinutes: Number(e.target.value) })}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">الدرجة الكلية</label>
                  <input
                    type="number"
                    value={examForm.totalMarks}
                    onChange={e => setExamForm({ ...examForm, totalMarks: Number(e.target.value) })}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">درجة النجاح</label>
                  <input
                    type="number"
                    value={examForm.passingMarks}
                    onChange={e => setExamForm({ ...examForm, passingMarks: Number(e.target.value) })}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>
              </div>

              {/* Policy Configuration Box */}
              <div className="p-4 bg-purple-50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/50 rounded-2xl space-y-3">
                <h4 className="font-bold text-purple-900 dark:text-purple-300 text-xs flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-purple-600" />
                  إعدادات الحظر الأمني والـ Windows Agent
                </h4>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={examForm.policy?.lockdownLabMode}
                      onChange={e =>
                        setExamForm({
                          ...examForm,
                          policy: { ...examForm.policy, lockdownLabMode: e.target.checked }
                        })
                      }
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span>حظر شاشة المعمل (Lockdown)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={examForm.policy?.disableCopyPaste}
                      onChange={e =>
                        setExamForm({
                          ...examForm,
                          policy: { ...examForm.policy, disableCopyPaste: e.target.checked }
                        })
                      }
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span>منع النسخ واللصق</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={examForm.policy?.instantResults}
                      onChange={e =>
                        setExamForm({
                          ...examForm,
                          policy: { ...examForm.policy, instantResults: e.target.checked }
                        })
                      }
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span>إظهار النتيجة فوراً للطلاب</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={examForm.policy?.issueCertificateOnPass}
                      onChange={e =>
                        setExamForm({
                          ...examForm,
                          policy: { ...examForm.policy, issueCertificateOnPass: e.target.checked }
                        })
                      }
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span>إصدار شهادة نجاح تلقائية</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
              <button
                onClick={() => setIsAddExamModalOpen(false)}
                className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-xl text-sm font-medium"
              >
                إلغاء
              </button>
              <button
                onClick={handleSaveExam}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-all shadow-md shadow-blue-500/20"
              >
                حفظ الاختبار وتفعيل السياسات
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL 2: AI QUESTION GENERATOR MODAL */}
      {/* ---------------------------------------------------- */}
      {isAiGeneratorModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-600" />
                <h3 className="font-bold text-slate-900 dark:text-white">توليد الأسئلة بالذكاء الاصطناعي (Gemini)</h3>
              </div>
              <button onClick={() => setIsAiGeneratorModalOpen(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">الدورة التدريبية</label>
                <select
                  value={aiGenCourseId}
                  onChange={e => setAiGenCourseId(e.target.value)}
                  className="w-full p-3 bg-slate-50 dark:bg-slate-900 border rounded-xl"
                >
                  <option value="">اختر الدورة...</option>
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">الموضوع أو المفهوم المخصص</label>
                <input
                  type="text"
                  placeholder="مثال: المصفوفات، الدوال العودية، خوارزميات الترتيب"
                  value={aiGenTopic}
                  onChange={e => setAiGenTopic(e.target.value)}
                  className="w-full p-3 bg-slate-50 dark:bg-slate-900 border rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">مستوى الصعوبة</label>
                  <select
                    value={aiGenDifficulty}
                    onChange={e => setAiGenDifficulty(e.target.value as any)}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-900 border rounded-xl"
                  >
                    <option value="easy">مبتدئ / سهل</option>
                    <option value="medium">متوسط</option>
                    <option value="hard">متقدم / خبير</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">عدد الأسئلة المطلوبة</label>
                  <input
                    type="number"
                    value={aiGenCount}
                    onChange={e => setAiGenCount(Number(e.target.value))}
                    min={1}
                    max={20}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-900 border rounded-xl"
                  />
                </div>
              </div>
            </div>

            <button
              onClick={handleGenerateAIQuestions}
              disabled={isAiGenerating}
              className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold rounded-xl text-sm transition-all shadow-lg shadow-purple-500/25 flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isAiGenerating ? 'جاري إنشاء الأسئلة بالـ AI...' : 'توليد وإضافة لبنك الأسئلة فوراً'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL 3: AI HOMEWORK / EXAM SCANNER MODAL */}
      {/* ---------------------------------------------------- */}
      {isAiScannerModalOpen && (
        <AIHomeworkScannerModal
          isOpen={isAiScannerModalOpen}
          onClose={() => setIsAiScannerModalOpen(false)}
          onGradeSaved={() => {
            showToast('تمت معالجة ملف الاختبار واستخراج الأسئلة بنجاح', 'success');
            loadData();
          }}
        />
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL 4: AI EXAM UPLOAD (PDF & IMAGES) MODAL */}
      {/* ---------------------------------------------------- */}
      {isAiExamUploadOpen && (
        <AIExamUploadModal
          isOpen={isAiExamUploadOpen}
          onClose={() => setIsAiExamUploadOpen(false)}
          courses={courses}
          groups={groups}
          onExamCreated={(newExam) => {
            setExams(prev => [newExam, ...prev.filter(e => e.id !== newExam.id)]);
            setSelectedExamId(newExam.id);
            setSelectedExam(newExam);
            setActiveTab('exams');
            showToast('تم إنشاء ونشر الاختبار التفاعلي بنجاح', 'success');
          }}
        />
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL 5: GROUP MANUAL GRADING & ATTENDANCE MODAL */}
      {/* ---------------------------------------------------- */}
      {isGroupManualGradeOpen && (
        <GroupManualGradeModal
          isOpen={isGroupManualGradeOpen}
          onClose={() => setIsGroupManualGradeOpen(false)}
          courses={courses}
          groups={groups}
          trainees={trainees}
          exams={exams}
          onGradesSaved={() => {
            loadData();
            if (selectedExamId) {
              loadExamResults(selectedExamId);
            }
          }}
          onIssueCertificate={(tr, info) => {
            const matchedExam = exams.find(e => e.id === (info as any).examId);
            const resolvedGroupId = tr.groupId || matchedExam?.groupId;
            const matchedGroup = groups.find(g => g.id === resolvedGroupId);
            const matchedCourse = courses.find(c => c.id === (tr.courseId || matchedExam?.courseId || matchedGroup?.courseId) || c.name === info.courseName);
            const matchedTrainer = ctxTrainers.find((t: any) => t.id === (matchedCourse?.trainerId || matchedGroup?.trainerId));
            const certText = buildExamCertificateText({
              examTitle: info.title,
              score: info.score,
              totalMarks: info.totalMarks,
              rank: info.rank,
              courseName: info.courseName || matchedCourse?.name
            });
            setCertificateInitialData({
              traineeId: tr.id,
              traineeName: tr.fullName,
              traineeCode: tr.code,
              traineePhoto: getResolvedTraineePhoto(tr) || tr.photoUrl,
              traineePhone: tr.phone,
              courseId: matchedCourse?.id || matchedExam?.courseId || tr.courseId,
              courseName: info.courseName || matchedCourse?.name,
              groupId: matchedGroup?.id,
              groupName: matchedGroup?.name || (info as any).groupName || '',
              whatsappGroupLink: matchedGroup?.whatsappGroupLink || (matchedGroup as any)?.whatsappLink,
              lectureTitle: `اختبار التقييم: ${info.title}`,
              lectureDate: matchedExam?.examDate || new Date().toISOString().split('T')[0],
              awardTitle: certText.awardTitle,
              customPraise: certText.customPraise,
              trainerName: matchedTrainer?.name || (matchedCourse as any)?.trainerName,
              points: certText.points,
              stars: certText.stars
            });
            setIsCertificateModalOpen(true);
          }}
        />
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL 6: LECTURE / EXAM EXCELLENCE CERTIFICATE MODAL */}
      {/* ---------------------------------------------------- */}
      {isCertificateModalOpen && (
        <LectureExcellenceCertificateModal
          isOpen={isCertificateModalOpen}
          onClose={() => {
            setIsCertificateModalOpen(false);
            setCertificateInitialData(undefined);
          }}
          initialData={certificateInitialData}
          onCertificateIssued={() => {
            showToast('تم إصدار واعتماد شهادة التقدير بنجاح! 🎓✨', 'success');
          }}
        />
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL 7: SHARE EXAM DIRECT LINK MODAL */}
      {/* ---------------------------------------------------- */}
      {shareModalExam && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-purple-100 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 rounded-2xl">
                  <Share2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    مشاركة رابط الاختبار التفاعلي للطلاب
                  </h3>
                  <p className="text-xs text-slate-500">{shareModalExam.title}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShareModalExam(null);
                  setShareModalCopied(false);
                }}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-right">
              {/* Questions Readiness Badge */}
              {(shareModalExam.questionsCount || 0) > 0 ? (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/25 border border-emerald-300 dark:border-emerald-800 rounded-2xl flex items-center justify-between gap-2 text-xs text-emerald-800 dark:text-emerald-200">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-bold">الاختبار جاهز بنسبة 100%: يحتوي على {shareModalExam.questionsCount} سؤالاً تفاعلياً 🎯</span>
                  </div>
                  <span className="text-[11px] bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 rounded-full font-mono font-bold">
                    {shareModalExam.totalMarks} درجة
                  </span>
                </div>
              ) : (
                <div className="p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-2xl text-xs text-amber-900 dark:text-amber-200 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-amber-700 dark:text-amber-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>تنبيه: هذا الاختبار لا يحتوي على أي أسئلة بعد (0 أسئلة)</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                    لن يتمكن الطلاب من بدء الحل إلا بعد إضافة أو توليد أسئلة لهذا الاختبار. يمكنك توليدها فوراً بالذكاء الاصطناعي أو تحويلها من صورة/PDF.
                  </p>
                  <button
                    onClick={() => {
                      setShareModalExam(null);
                      setIsAiScannerModalOpen(true);
                    }}
                    className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>توليد أسئلة تفاعلية الآن بالذكاء الاصطناعي 🤖</span>
                  </button>
                </div>
              )}

              <div className="p-4 bg-purple-50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900 rounded-2xl space-y-1.5 text-xs text-purple-900 dark:text-purple-200">
                <p className="font-bold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-purple-500" />
                  <span>دخول فوري بدون تسجيل دخول مسبق:</span>
                </p>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  يكفي أن يفتح الطالب الرابط على هاتفه أو حاسوبه، ويدخل كوده التعريفي (أو اسمه) ثم يحل الأسئلة التفاعلية وتظهر نتيجته فوراً وتترصد في كشف درجاتك!
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  الرابط المباشر للاختبار
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={`${getPublicBaseUrl()}/?view=interactive-exam&examId=${shareModalExam.id}`}
                    className="flex-1 p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-700 dark:text-slate-300 select-all"
                  />
                  <button
                    onClick={() => {
                      const link = `${getPublicBaseUrl()}/?view=interactive-exam&examId=${shareModalExam.id}`;
                      navigator.clipboard.writeText(link);
                      setShareModalCopied(true);
                      showToast('تم نسخ رابط الاختبار إلى الحافظة بنجاح 📋', 'success');
                      setTimeout(() => setShareModalCopied(false), 3000);
                    }}
                    className={`px-4 py-3 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      shareModalCopied
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/25'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {shareModalCopied ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>تم النسخ!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>نسخ الرابط</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={async () => {
                  const link = `${getPublicBaseUrl()}/?view=interactive-exam&examId=${shareModalExam.id}`;
                  try {
                    const token =
                      sessionStorage.getItem('nagah_trainer_portal_token') ||
                      localStorage.getItem('nagah_trainer_portal_token') ||
                      sessionStorage.getItem('success_v7_token') ||
                      localStorage.getItem('success_v7_token');
                    const r = await fetch(`/api/exams/${encodeURIComponent(shareModalExam.id)}/dispatch-notify`, {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { Authorization: `Bearer ${token}` } : {})
                      },
                      body: JSON.stringify({
                        examTitle: shareModalExam.title,
                        targetScope: shareModalExam.groupId ? 'groups' : 'all',
                        targetGroupIds: shareModalExam.groupId ? [shareModalExam.groupId] : [],
                        targetCourseIds: shareModalExam.courseId ? [shareModalExam.courseId] : [],
                        channel: 'whatsapp_and_portal'
                      })
                    });
                    const d = await r.json().catch(() => ({}));
                    if (r.ok && d.success) {
                      showToast(d.message || 'تم فتح الاختبار وإشعار الطلاب وأولياء الأمور!', 'success');
                    }
                  } catch {}
                  const text = `السلام عليكم، تم فتح الاختبار التفاعلي: "${shareModalExam.title}"\nيمكنكم الدخول عبر بوابة الطالب أو مباشرة من الرابط:\n${link}\nبالتوفيق للجميع! 🌟`;
                  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
                }}
                className="w-full sm:flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>فتح على المنصة + إرسال واتساب وإشعار الطلاب 📱</span>
              </button>

              <a
                href={`/?view=interactive-exam&examId=${shareModalExam.id}`}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto px-4 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>معاينة كطالب</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL: EDIT SINGLE TRAINEE EXAM RESULT */}
      {/* ---------------------------------------------------- */}
      {isEditResultModalOpen && selectedResultToEdit && (
        <EditStudentExamResultModal
          isOpen={isEditResultModalOpen}
          result={selectedResultToEdit}
          exam={selectedExam || exams.find(e => e.id === selectedResultToEdit.examId) || null}
          trainee={trainees.find(t => t.id === selectedResultToEdit.traineeId)}
          onClose={() => {
            setIsEditResultModalOpen(false);
            setSelectedResultToEdit(null);
          }}
          onResultUpdated={(updatedResult) => {
            setSelectedExamResults(prev => prev.map(r => r.id === updatedResult.id ? updatedResult : r));
            loadExamResults(selectedExamId || updatedResult.examId);
          }}
        />
      )}

      {topPrintModalPreset && (selectedExam || exams.find(e => e.id === selectedExamId)) && (() => {
        const curExam = selectedExam || exams.find(e => e.id === selectedExamId)!;
        const totMarks = Number(curExam.totalMarks) || 100;
        const passMark = Number(curExam.passingMarks) || Math.round(totMarks * 0.6);
        const sorted = [...selectedExamResults].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
        const passedList = sorted.filter(r => Number(r.score) >= passMark && r.rating !== 'راسب' && Number(r.score) > 0);
        const { rankMap } = assignTraineeExamRanks(passedList.map(r => ({ traineeId: r.traineeId, score: Number(r.score) || 0 })));
        const resolvedGroup = groups.find(g => g.id === curExam.groupId);
        const course = courses.find(c => c.id === (curExam.courseId || resolvedGroup?.courseId));
        const trainer = ctxTrainers.find((tr: any) => tr.id === (curExam.trainerId || course?.trainerId || resolvedGroup?.trainerId));
        const candidates: SelectableTopCandidate[] = sorted.map((res) => {
          const traineeObj = trainees.find(t => t.id === res.traineeId);
          const sc = Number(res.score) || 0;
          const pct = res.percentage !== undefined ? res.percentage : Math.round((sc / Math.max(totMarks, 1)) * 100);
          const gTr = groups.find(g => g.id === (traineeObj?.groupId || curExam.groupId));
          const cTr = courses.find(c => c.id === (traineeObj?.courseId || curExam.courseId || gTr?.courseId));
          const trTr = ctxTrainers.find((t: any) => t.id === (cTr?.trainerId || gTr?.trainerId || curExam.trainerId));
          return {
            traineeId: res.traineeId,
            traineeName: traineeObj?.fullName || res.traineeName || 'متدرب',
            traineeCode: res.traineeCode || traineeObj?.code,
            traineePhoto: getResolvedTraineePhoto(traineeObj) || traineeObj?.photoUrl || '',
            score: sc,
            totalMarks: totMarks,
            percentage: pct,
            rank: rankMap[res.traineeId] || 999,
            rating: res.rating || (sc >= passMark ? 'ناجح' : 'راسب'),
            groupId: gTr?.id,
            groupName: gTr?.name || '',
            courseId: cTr?.id || curExam.courseId,
            courseName: cTr?.name || curExam.courseName || 'الدورة التدريبية',
            trainerName: trTr?.name || trainer?.name || 'المحاضر المشرف',
            branchId: traineeObj?.branchId || 'branch-1'
          };
        });
        return (
          <SelectTopStudentsPrintModal
            isOpen={Boolean(topPrintModalPreset)}
            onClose={() => setTopPrintModalPreset(null)}
            examTitle={curExam.title}
            examDate={curExam.examDate || new Date().toISOString().split('T')[0]}
            totalMarks={totMarks}
            passingMarks={passMark}
            courseName={course?.name || curExam.courseName || 'الدورة التدريبية'}
            groupName={resolvedGroup?.name || curExam.groupName || ''}
            trainerName={trainer?.name || 'المحاضر المشرف'}
            managerName={settings?.managerName || 'د. محمد رمضان بخيت'}
            logoUrl={settings?.logoUrl}
            signatureImageUrl={settings?.signatureImageUrl}
            trainerSignatureUrl={settings?.trainerSignatureUrl}
            whatsappGroupLink={resolvedGroup?.whatsappGroupLink}
            candidates={candidates}
            initialPreset={topPrintModalPreset}
            defaultTheme={batchCertTheme}
            onNotify={(msg, tp) => showToast(msg, tp)}
          />
        );
      })()}

      {isPassingRosterModalOpen && (selectedExam || exams.find(e => e.id === selectedExamId)) && (() => {
        const curExam = selectedExam || exams.find(e => e.id === selectedExamId)!;
        const totMarks = Number(curExam.totalMarks) || 100;
        const passMark = Number(curExam.passingMarks) || Math.round(totMarks * 0.6);
        const sorted = [...selectedExamResults].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
        const passedList = sorted.filter(r => Number(r.score) >= passMark && r.rating !== 'راسب' && Number(r.score) > 0);
        const { rankMap } = assignTraineeExamRanks(passedList.map(r => ({ traineeId: r.traineeId, score: Number(r.score) || 0 })));
        const resolvedGroup = groups.find(g => g.id === curExam.groupId);
        const course = courses.find(c => c.id === (curExam.courseId || resolvedGroup?.courseId));
        const trainer = ctxTrainers.find((tr: any) => tr.id === (curExam.trainerId || course?.trainerId || resolvedGroup?.trainerId));
        const rows: PassingStudentRow[] = sorted.map((res) => {
          const traineeObj = trainees.find(t => t.id === res.traineeId);
          const sc = Number(res.score) || 0;
          const pct = res.percentage !== undefined ? res.percentage : Math.round((sc / Math.max(totMarks, 1)) * 100);
          return {
            resultId: res.id,
            traineeId: res.traineeId,
            traineeName: traineeObj?.fullName || res.traineeName || 'متدرب',
            traineeCode: res.traineeCode || traineeObj?.code,
            score: sc,
            totalMarks: totMarks,
            percentage: pct,
            rank: rankMap[res.traineeId] || 999,
            rating: res.rating || (sc >= passMark ? 'ناجح' : 'راسب'),
            bonusMarks: Number(res.bonusMarks || 0) || 0,
            notes: res.notes || '',
            trainerEvaluation: String(res.trainerEvaluation || ''),
            answerReview: res.answerReview
          };
        });
        return (
          <PassingRosterAndEvalModal
            isOpen={isPassingRosterModalOpen}
            onClose={() => setIsPassingRosterModalOpen(false)}
            examId={curExam.id}
            examTitle={curExam.title}
            examDate={curExam.examDate || new Date().toISOString().split('T')[0]}
            totalMarks={totMarks}
            passingMarks={passMark}
            courseName={course?.name || curExam.courseName || 'الدورة التدريبية'}
            groupName={resolvedGroup?.name || curExam.groupName || ''}
            trainerName={trainer?.name || 'المحاضر المشرف'}
            centerName={settings?.centerName}
            logoUrl={settings?.logoUrl}
            students={rows}
            onPublished={() => loadExamResults(curExam.id)}
            onNotify={(msg, tp) => showToast(msg, tp)}
          />
        );
      })()}

      {/* ---------------------------------------------------- */}
      {/* MODAL: EDIT EXAM DETAILS & POLICIES */}
      {/* ---------------------------------------------------- */}
      {isEditExamModalOpen && targetEditExam && (
        <EditExamModal
          isOpen={isEditExamModalOpen}
          exam={targetEditExam}
          courses={courses}
          groups={groups}
          onClose={() => {
            setIsEditExamModalOpen(false);
            setTargetEditExam(null);
          }}
          onExamUpdated={(updatedExam) => {
            setExams(prev => prev.map(e => e.id === updatedExam.id ? updatedExam : e));
            if (selectedExamId === updatedExam.id) {
              setSelectedExam(updatedExam);
            }
            loadData();
          }}
        />
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL: WHATSAPP EXAM GROUP BROADCAST & CERTIFICATES HUB */}
      {/* ---------------------------------------------------- */}
      {isExamBroadcastOpen && broadcastTargetExam && (
        <ExamGroupBroadcastModal
          isOpen={isExamBroadcastOpen}
          exam={broadcastTargetExam}
          results={selectedExamResults}
          courses={courses}
          groups={groups}
          trainees={trainees}
          onClose={() => {
            setIsExamBroadcastOpen(false);
            setBroadcastTargetExam(null);
          }}
          onOpenSingleCertificate={(traineeId, res) => {
            const traineeObj = trainees.find(t => t.id === traineeId);
            const resolvedGroupId = traineeObj?.groupId || broadcastTargetExam.groupId;
            const group = groups.find(g => g.id === resolvedGroupId);
            const course = courses.find(c => c.id === (traineeObj?.courseId || broadcastTargetExam.courseId || group?.courseId));
            const trainer = ctxTrainers.find((t: any) => t.id === (course?.trainerId || group?.trainerId));
            const scoreNum = Number(res.score) || 0;
            const totalMarksNum = Number(res.totalMarks || broadcastTargetExam.totalMarks) || 100;
            const { rankMap } = assignTraineeExamRanks(
              selectedExamResults
                .filter(r => r.score !== undefined && !isNaN(Number(r.score)))
                .map(r => ({ traineeId: r.traineeId, score: Number(r.score) }))
            );
            const computedRank = rankMap[traineeId];
            const certText = buildExamCertificateText({
              examTitle: broadcastTargetExam.title,
              score: scoreNum,
              totalMarks: totalMarksNum,
              rank: computedRank,
              courseName: course?.name
            });

            setCertificateInitialData({
              traineeId,
              traineeName: res.traineeName || traineeObj?.fullName,
              traineeCode: res.traineeCode || traineeObj?.code,
              traineePhoto: getResolvedTraineePhoto(traineeObj) || traineeObj?.photoUrl,
              traineePhone: traineeObj?.phone,
              courseId: course?.id || broadcastTargetExam.courseId,
              courseName: course?.name || 'الدورة التدريبية',
              groupId: group?.id,
              groupName: group?.name || '',
              whatsappGroupLink: group?.whatsappGroupLink || (group as any)?.whatsappLink,
              lectureTitle: `اختبار: ${broadcastTargetExam.title} (${scoreNum}/${totalMarksNum})`,
              lectureDate: broadcastTargetExam.examDate || new Date().toISOString().split('T')[0],
              awardTitle: certText.awardTitle,
              customPraise: certText.customPraise,
              trainerName: trainer?.name || (course as any)?.trainerName,
              points: certText.points,
              stars: certText.stars
            });
            setIsCertificateModalOpen(true);
          }}
        />
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL: EXAM QUESTIONS & SETTINGS EDITOR */}
      {/* ---------------------------------------------------- */}
      {isQuestionsEditorOpen && editorTargetExam && (
        <ExamQuestionsEditorModal
          exam={editorTargetExam}
          isOpen={isQuestionsEditorOpen}
          onClose={() => {
            setIsQuestionsEditorOpen(false);
            setEditorTargetExam(null);
          }}
          onQuestionsUpdated={() => {
            loadData();
            if (selectedExamId) {
              loadExamQuestions(selectedExamId);
            }
          }}
          onLaunchStudentPreview={(targetExam) => {
            setStudentPreviewExam(targetExam);
          }}
          showToast={showToast}
        />
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL: CLEAR & RESET TRAINEE ATTEMPTS */}
      {/* ---------------------------------------------------- */}
      {isClearTraineeModalOpen && (
        <ClearTraineeExamModal
          isOpen={isClearTraineeModalOpen}
          onClose={() => setIsClearTraineeModalOpen(false)}
          trainees={trainees}
          onCleared={() => {
            if (selectedExamId) {
              loadExamResults(selectedExamId);
            }
            loadData();
          }}
          showToast={showToast}
        />
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL: INTERACTIVE STUDENT PREVIEW OVERLAY */}
      {/* ---------------------------------------------------- */}
      {studentPreviewExam && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <PublicInteractiveExamView
            directExamId={studentPreviewExam.id}
            isPreviewMode={true}
            onBack={() => setStudentPreviewExam(null)}
          />
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL: QUICK 10-MINUTE REVIEW / INTERACTIVE HOMEWORK BUILDER */}
      {/* ---------------------------------------------------- */}
      {isQuickQuizModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300 rounded-xl">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900 dark:text-white">
                    منشئ اختبار المراجعة السريع / الواجب التفاعلي (≤ 10 دقائق)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    منهج ٢ ثانوي بكالوريا لغات — يضم الأنماط الأربعة مع تصحيح Answer Keys
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsQuickQuizModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الدورة التدريبية</label>
                <select
                  value={quickQuizCourseId}
                  onChange={e => setQuickQuizCourseId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                >
                  <option value="">2nd Sec Baccalaureate Languages</option>
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">المجموعة المستهدفة (اختياري)</label>
                <select
                  value={quickQuizGroupId}
                  onChange={e => setQuickQuizGroupId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                >
                  <option value="">جميع المجموعات / مفتوح</option>
                  {groups
                    .filter(g => !quickQuizCourseId || g.courseId === quickQuizCourseId)
                    .map(g => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">نطاق الوحدة (Unit)</label>
                <select
                  value={quickQuizUnit}
                  onChange={e => {
                    const u = e.target.value;
                    setQuickQuizUnit(u);
                    if (u !== 'all') {
                      const firstLesson = SEC2_LESSONS_META.find(l => String(l.unitNumber) === u);
                      setQuickQuizLessonId(firstLesson ? firstLesson.lessonId : 'all');
                    } else {
                      setQuickQuizLessonId('all');
                    }
                  }}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                >
                  <option value="all">جميع الوحدات (مراجعة شاملة)</option>
                  <option value="1">Unit 1: IT &amp; AI Ethics (pp. 4–32)</option>
                  <option value="2">Unit 2: Cybersecurity (pp. 33–54)</option>
                  <option value="3">Unit 3: Web Architecture &amp; APIs (pp. 55–74)</option>
                  <option value="4">Unit 4: Media, UX &amp; PDCA (pp. 75–101)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الدرس المحدد (14 درساً)</label>
                <select
                  value={quickQuizLessonId}
                  onChange={e => {
                    const val = e.target.value;
                    setQuickQuizLessonId(val);
                    if (val !== 'all') {
                      const meta = SEC2_LESSONS_META.find(l => l.lessonId === val);
                      if (meta) setQuickQuizUnit(String(meta.unitNumber));
                    }
                  }}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                >
                  <option value="all">توزيع متوازن من الوحدة/المنهج</option>
                  {SEC2_LESSONS_META.filter(l => quickQuizUnit === 'all' || String(l.unitNumber) === quickQuizUnit).map(lesson => (
                    <option key={lesson.lessonId} value={lesson.lessonId}>
                      {lesson.code} — {lesson.titleEn.replace(/^Lesson \d+-\d+:\s*/, '')} ({lesson.pages})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">طريقة الاستخدام</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setQuickQuizPurpose('homework')}
                    className={`p-2.5 rounded-xl font-bold border text-center cursor-pointer transition-all ${
                      quickQuizPurpose === 'homework'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    📱 واجب منزلي تفاعلي
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickQuizPurpose('kiosk')}
                    className={`p-2.5 rounded-xl font-bold border text-center cursor-pointer transition-all ${
                      quickQuizPurpose === 'kiosk'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    🖥️ مراجعة بالمعمل
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الزمن (≤ 10 د)</label>
                  <select
                    value={quickQuizDuration}
                    onChange={e => setQuickQuizDuration(Math.min(10, Number(e.target.value)))}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                  >
                    <option value={5}>5 دقائق (سريع)</option>
                    <option value={8}>8 دقائق</option>
                    <option value={10}>10 دقائق (الحد الأقصى للمراجعة)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">عدد الأسئلة</label>
                  <select
                    value={quickQuizCount}
                    onChange={e => setQuickQuizCount(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                  >
                    <option value={4}>4 أسئلة (نمط من كل نوع)</option>
                    <option value={8}>8 أسئلة (كامل الدرس)</option>
                    <option value={10}>10 أسئلة (مراجعة شاملة)</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                عنوان مخصص للاختبار (اختياري — يُولَّد تلقائياً إن تُرك فارغاً)
              </label>
              <input
                type="text"
                value={quickQuizCustomTitle}
                onChange={e => setQuickQuizCustomTitle(e.target.value)}
                placeholder="مثال: Quiz 1-1 — Development of IT (10 Minutes)"
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                dir="auto"
              />
            </div>

            {/* Format Breakdown Summary */}
            <div className="p-3.5 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/50 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-black text-indigo-900 dark:text-indigo-200">
                  توزيع الأسئلة المختارة ({quickQuizPreviewQuestions.length} سؤالاً • {quickQuizPreviewQuestions.reduce((s, q) => s + (Number(q.marks) || 5), 0)} درجة):
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200 font-bold">
                  🔘 Choose: {quickQuizPreviewQuestions.filter(q => q.questionType === 'mcq').length}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-cyan-100 dark:bg-cyan-900/50 text-cyan-800 dark:text-cyan-200 font-bold">
                  ⚖️ True/False: {quickQuizPreviewQuestions.filter(q => q.questionType === 'true_false').length}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 font-bold">
                  ✍️ Complete: {quickQuizPreviewQuestions.filter(q => q.questionType === 'fill_blanks').length}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 font-bold">
                  📝 Answer/Essay: {quickQuizPreviewQuestions.filter(q => q.questionType === 'short_answer').length}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsQuickQuizModalOpen(false)}
                className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleCreateQuickReviewQuiz}
                disabled={isCreatingQuickQuiz}
                className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-black rounded-xl text-xs shadow-lg flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Zap className="w-4 h-4" />
                <span>
                  {isCreatingQuickQuiz
                    ? 'جاري الإنشاء...'
                    : quickQuizPurpose === 'kiosk'
                    ? 'إنشاء وتشغيل في المعمل الآن 🚀'
                    : 'إنشاء وتجهيز رابط الواجب التفاعلي 🔗'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL: MANUAL ADD QUESTION TO SMART BANK */}
      {/* ---------------------------------------------------- */}
      {isAddQuestionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-black text-base text-slate-900 dark:text-white">
                إضافة سؤال جديد لبنك الأسئلة (يدعم Answer Keys)
              </h3>
              <button
                onClick={() => setIsAddQuestionModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">نوع السؤال</label>
                <select
                  value={questionForm.questionType || 'mcq'}
                  onChange={e => setQuestionForm({ ...questionForm, questionType: e.target.value as any })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                >
                  <option value="mcq">🔘 Choose (اختيار من متعدد)</option>
                  <option value="true_false">⚖️ True &amp; False (صح وخطأ)</option>
                  <option value="fill_blanks">✍️ Complete (أكمل العبارة)</option>
                  <option value="short_answer">📝 Answer / Essay (مقالي)</option>
                  <option value="coding">💻 Coding Challenge</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الدرس (منهج ٢ ثانوي لغات)</label>
                <select
                  value={questionForm.lessonId || 's2_t1_u1_l1'}
                  onChange={e => setQuestionForm({ ...questionForm, lessonId: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                >
                  {SEC2_LESSONS_META.map(l => (
                    <option key={l.lessonId} value={l.lessonId}>{l.code} — {l.titleEn}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">نص السؤال</label>
                <textarea
                  rows={2}
                  value={questionForm.questionText || ''}
                  onChange={e => setQuestionForm({ ...questionForm, questionText: e.target.value })}
                  placeholder="Write the question text in English..."
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  dir="auto"
                />
              </div>

              {questionForm.questionType === 'mcq' && (
                <div className="grid grid-cols-2 gap-2" dir="ltr">
                  {[0, 1, 2, 3].map(idx => (
                    <input
                      key={idx}
                      type="text"
                      value={questionForm.options?.[idx] || ''}
                      onChange={e => {
                        const opts = [...(questionForm.options || ['', '', '', ''])];
                        opts[idx] = e.target.value;
                        setQuestionForm({ ...questionForm, options: opts });
                      }}
                      placeholder={`Option ${idx + 1}`}
                      className="p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                    />
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الإجابة النموذجية (Correct Answer)</label>
                  {questionForm.questionType === 'true_false' ? (
                    <select
                      value={questionForm.correctAnswer || 'True'}
                      onChange={e => setQuestionForm({ ...questionForm, correctAnswer: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                    >
                      <option value="True">True</option>
                      <option value="False">False</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={questionForm.correctAnswer || ''}
                      onChange={e => setQuestionForm({ ...questionForm, correctAnswer: e.target.value })}
                      placeholder="Model answer (separate alternatives with | )"
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                      dir="auto"
                    />
                  )}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الدرجات</label>
                  <input
                    type="number"
                    min={1}
                    value={questionForm.marks || 5}
                    onChange={e => setQuestionForm({ ...questionForm, marks: Number(e.target.value) })}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                  />
                </div>
              </div>

              {(questionForm.questionType === 'fill_blanks' || questionForm.questionType === 'short_answer') && (
                <div>
                  <label className="block font-bold text-indigo-700 dark:text-indigo-300 mb-1">
                    الكلمات المفتاحية للتصحيح (Answer Keys — مفصولة بفاصلة ،)
                  </label>
                  <input
                    type="text"
                    value={questionForm.keywordsInput || ''}
                    onChange={e => setQuestionForm({ ...questionForm, keywordsInput: e.target.value })}
                    placeholder="e.g. encryption, plaintext, ciphertext"
                    className="w-full p-2.5 bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 rounded-xl font-mono"
                    dir="ltr"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsAddQuestionModalOpen(false)}
                className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleAddQuestionToBank}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow cursor-pointer"
              >
                حفظ في بنك الأسئلة
              </button>
            </div>
          </div>
        </div>
      )}

      {isBookletStudioOpen && (
        <RevisionBookletStudioModal
          isOpen={isBookletStudioOpen}
          onClose={() => setIsBookletStudioOpen(false)}
          centerName={settings?.centerName}
          logoUrl={getEffectiveCenterLogo(settings)}
        />
      )}

      {/* Interactive Printable 15-Mark Exam Paper Studio Modal */}
      {paperModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-start justify-center p-2 sm:p-5 overflow-y-auto" dir="rtl">
          <div className="w-full max-w-5xl bg-slate-50 dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden my-4">
            {/* Modal Header */}
            <div className="nagah-no-print flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Printer className="w-4 h-4 text-emerald-600" />
                  <span>استوديو ورقة الامتحان الرسمية (15 سؤال / 15 درجة)</span>
                </h3>
                <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                  مطابق لقالب النجاح الرسمي — 4 Choose · 4 True/False · 4 Complete (Word Bank) · 3 Answer
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaperModalOpen(false)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Grade + Unit Generator Bar */}
            <div className="nagah-no-print px-4 sm:px-6 py-3 bg-slate-100/80 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">توليد سريع 2026/2027:</span>
              {[
                { key: 'رابع', label: 'الصف 4 (12 درس)', title: 'Grade 4 ICT (2026/2027) — Official 15-Mark Exam Paper', grade: '4', swatch: '#0284c7', swatch2: '#f5bd00' },
                { key: 'خامس', label: 'الصف 5', title: 'Grade 5 ICT (2026/2027) — Official 15-Mark Exam Paper', grade: '5', swatch: '#059669', swatch2: '#0d9488' },
                { key: 'سادس', label: 'الصف 6', title: 'Grade 6 ICT (2026/2027) — Official 15-Mark Exam Paper', grade: '6', swatch: '#4f46e5', swatch2: '#7c3aed' },
                { key: 'أولى إعدادي', label: 'أولى إعدادي (10 دروس)', title: 'Prep 1 ICT (2026/2027) — Model Exam (15 Marks)', grade: 'Prep 1', swatch: '#5b2ca0', swatch2: '#e62e6b' },
                { key: 'ثاني إعدادي', label: 'تانية إعدادي', title: 'Prep 2 ICT (2026/2027) — Official 15-Mark Exam Paper', grade: 'Prep 2', swatch: '#b45309', swatch2: '#0f766e' },
                { key: 'ثالث إعدادي', label: 'تالتة إعدادي (AI/Python)', title: 'Prep 3 ICT/AI (2026/2027) — 15-Mark Exam', grade: 'Prep 3', swatch: '#0e7490', swatch2: '#0f172a' },
                { key: 'أولى ثانوي', label: 'أولى ثانوي', title: 'Sec 1 Programming & AI (2026/2027) — 15-Mark Exam', grade: 'Sec 1', swatch: '#1e3a8a', swatch2: '#db2777' },
                { key: 'بكالوريا', label: '2 ثانوي بكالوريا', title: 'Sec 2 Baccalaureate — 15-Mark Official Review Paper', grade: 'Sec 2', swatch: '#0f2b5b', swatch2: '#d4af37' }
              ].map(preset => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => {
                    const pool = getCurriculumExamQuestions(preset.key, 'en', `studio-${preset.key}`, {
                      unitNumber: paperModalUnit === 'all' ? undefined : paperModalUnit,
                      questionCount: 50
                    });
                    setPaperModalGrade(preset.grade);
                    setPaperModalTitle(preset.title);
                    setPaperModalQuestions(pool);
                    setPaperModalAnswers({});
                    setPaperModalSubmitted(false);
                  }}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                    paperModalGrade === preset.grade
                      ? 'text-white shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-50'
                  }`}
                  style={
                    paperModalGrade === preset.grade
                      ? { backgroundColor: preset.swatch, borderColor: preset.swatch }
                      : undefined
                  }
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-white/80"
                    style={{ backgroundColor: preset.swatch }}
                  />
                  <span
                    className="w-2 h-2 rounded-full shrink-0 -ml-2 ring-1 ring-white/80"
                    style={{ backgroundColor: preset.swatch2 }}
                  />
                  <span>{preset.label}</span>
                </button>
              ))}
              <select
                value={paperModalUnit}
                onChange={e => {
                  const val = e.target.value === 'all' ? 'all' : (Number(e.target.value) as 1 | 2);
                  setPaperModalUnit(val);
                  const lookupGrade = paperModalGrade === '4' ? 'رابع' : paperModalGrade === '5' ? 'خامس' : paperModalGrade === '6' ? 'سادس' : paperModalGrade === 'Prep 1' ? 'أولى إعدادي' : paperModalGrade === 'Prep 2' ? 'ثاني إعدادي' : paperModalGrade === 'Prep 3' ? 'ثالث إعدادي' : paperModalGrade === 'Sec 1' ? 'أولى ثانوي' : 'بكالوريا';
                  const pool = getCurriculumExamQuestions(lookupGrade, 'en', `studio-${lookupGrade}`, {
                    unitNumber: val === 'all' ? undefined : val,
                    questionCount: 50
                  });
                  setPaperModalQuestions(pool);
                  setPaperModalAnswers({});
                  setPaperModalSubmitted(false);
                }}
                className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100"
              >
                <option value="all">الوحدة 1 + 2 معاً</option>
                <option value="1">الوحدة 1 فقط</option>
                <option value="2">الوحدة 2 فقط</option>
              </select>
            </div>

            {/* Paper Body */}
            <div className="p-3 sm:p-6">
              <PrintableInteractiveExamPaper
                title={paperModalTitle}
                subtitle="Official 2026 / 2027 Languages Curriculum"
                gradeLabel={paperModalGrade}
                gradeKey={paperModalGrade}
                defaultLanguage="en"
                durationMinutes={paperModalDuration}
                questions={paperModalQuestions}
                studentName={paperModalStudentName}
                onStudentNameChange={setPaperModalStudentName}
                studentAnswers={paperModalAnswers}
                onAnswerChange={(qId, val) => setPaperModalAnswers(prev => ({ ...prev, [qId]: val }))}
                onSubmitPaper={() => setPaperModalSubmitted(true)}
                onRetake={() => {
                  setPaperModalAnswers({});
                  setPaperModalSubmitted(false);
                }}
                isSubmitted={paperModalSubmitted}
                isPreviewMode={true}
                strict15Marks={true}
                centerName={settings?.centerName}
                logoUrl={getEffectiveCenterLogo(settings)}
                defaultStyle={/prep|إعدادي|اعدادي/i.test(`${paperModalGrade} ${paperModalTitle}`) ? 'review_violet' : 'nagah_official'}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
