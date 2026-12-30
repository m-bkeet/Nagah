import React, { useState } from 'react';
import { 
  BookOpen, 
  Layers, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  ArrowRight,
  ShieldCheck,
  Award,
  Users,
  Plus,
  Sparkles,
  GraduationCap,
  ChevronDown,
  ChevronUp,
  FolderTree,
  DollarSign,
  Check,
  X,
  FileSpreadsheet,
  Edit3,
  Printer,
  CreditCard,
  Search,
  Filter,
  Trash2,
  Code,
  Globe,
  Brain,
  Palette,
  Briefcase,
  Microscope,
  Smile,
  Power
} from 'lucide-react';
import { Card, SectionHeader, Badge, Tabs } from '../../core/design-system';
import { EducationalProgram, Course, StudentGroup, AttendanceStatus } from '../../types';
import { useToast } from '../../core/notifications/ToastContext';
import { ProgramCardModal, ProgramCardInfo } from '../../components/cards/ProgramCardModal';
import { UnifiedPrintModal, PrintCardPayload } from '../../components/print/UnifiedPrintModal';

interface ProgramWithCourses extends EducationalProgram {
  courses: {
    id: string;
    code: string;
    titleArabic: string;
    gradeOrLevel: string;
    tuitionFeeEgp: number;
    groupsCount: number;
    studentsCount: number;
  }[];
  defaultFeeEgp: number;
  generationType: 'GRADE_SEQUENCE' | 'LEVEL_SEQUENCE' | 'MANUAL';
  generationSummary: string;
}

export const AcademicDomainView: React.FC = () => {
  const { celebrate, success: toastSuccess, error: toastError } = useToast();
  const [activeTab, setActiveTab] = useState<'programs' | 'attendance-machine'>('programs');

  // Programs state with hierarchical structure
  const [programs, setPrograms] = useState<ProgramWithCourses[]>([
    {
      id: 'PROG-01',
      code: 'COMP',
      nameArabic: 'برنامج مادة الكمبيوتر وتكنولوجيا المعلومات (ICT)',
      descriptionArabic: 'برنامج تعليمي متكامل يغطي المناهج الدراسية لطلاب المدارس من الصف الرابع حتى السادس الابتدائي',
      category: 'OFFICE_PRODUCTIVITY',
      targetAgeMin: 9,
      targetAgeMax: 12,
      totalHours: 48,
      isActive: true,
      defaultFeeEgp: 750,
      generationType: 'GRADE_SEQUENCE',
      generationSummary: 'تم التوليد التلقائي لـ 3 دورات (من الصف الرابع حتى السادس)',
      courses: [
        { id: 'CRS-COMP-4', code: 'COMP-G4', titleArabic: 'دورة مادة الكمبيوتر - الصف الرابع الابتدائي', gradeOrLevel: 'الصف الرابع الابتدائي', tuitionFeeEgp: 750, groupsCount: 2, studentsCount: 45 },
        { id: 'CRS-COMP-5', code: 'COMP-G5', titleArabic: 'دورة مادة الكمبيوتر - الصف الخامس الابتدائي', gradeOrLevel: 'الصف الخامس الابتدائي', tuitionFeeEgp: 750, groupsCount: 2, studentsCount: 38 },
        { id: 'CRS-COMP-6', code: 'COMP-G6', titleArabic: 'دورة مادة الكمبيوتر - الصف السادس الابتدائي', gradeOrLevel: 'الصف السادس الابتدائي', tuitionFeeEgp: 750, groupsCount: 3, studentsCount: 52 },
      ]
    },
    {
      id: 'PROG-02',
      code: 'PY-BASICS',
      nameArabic: 'برنامج أساسيات البرمجة بلغة بايثون',
      descriptionArabic: 'برنامج تدريبي متدرج المستويات لبناء المهارات البرمجية للناشئين والمحترفين',
      category: 'PROGRAMMING',
      targetAgeMin: 11,
      targetAgeMax: 18,
      totalHours: 60,
      isActive: true,
      defaultFeeEgp: 1200,
      generationType: 'LEVEL_SEQUENCE',
      generationSummary: 'تم التوليد التلقائي لـ 3 مستويات تدريبية متدرجة',
      courses: [
        { id: 'CRS-PY-L1', code: 'PY-L1', titleArabic: 'أساسيات بايثون - المستوى الأول (المبتدئين)', gradeOrLevel: 'المستوى الأول', tuitionFeeEgp: 1200, groupsCount: 3, studentsCount: 60 },
        { id: 'CRS-PY-L2', code: 'PY-L2', titleArabic: 'أساسيات بايثون - المستوى الثاني (الهياكل والدوال)', gradeOrLevel: 'المستوى الثاني', tuitionFeeEgp: 1200, groupsCount: 2, studentsCount: 35 },
        { id: 'CRS-PY-L3', code: 'PY-L3', titleArabic: 'أساسيات بايثون - المستوى الثالث (مشاريع حقيقية)', gradeOrLevel: 'المستوى الثالث', tuitionFeeEgp: 1200, groupsCount: 2, studentsCount: 28 },
      ]
    }
  ]);

  // Modal State for Program Generator
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [progName, setProgName] = useState('');
  const [progCode, setProgCode] = useState('');
  const [progDesc, setProgDesc] = useState('');
  const [progCategory, setProgCategory] = useState<string>('PROGRAMMING');
  const [generationMode, setGenerationMode] = useState<'GRADE_SEQUENCE' | 'LEVEL_SEQUENCE' | 'MANUAL'>('GRADE_SEQUENCE');
  
  // Generator options
  const [startGrade, setStartGrade] = useState('الصف الرابع الابتدائي');
  const [endGrade, setEndGrade] = useState('الصف السادس الابتدائي');
  const [levelsCount, setLevelsCount] = useState<number>(3);
  const [defaultFee, setDefaultFee] = useState<number>(800);

  // Search & Filter & Sort state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'NAME' | 'COURSES' | 'STUDENTS'>('NEWEST');

  // Expanded Program accordion state
  const [expandedProgramId, setExpandedProgramId] = useState<string | null>('PROG-01');

  // Program Card & Print Modals State
  const [selectedProgramForCard, setSelectedProgramForCard] = useState<ProgramCardInfo | null>(null);
  const [isProgramCardOpen, setIsProgramCardOpen] = useState(false);
  const [printData, setPrintData] = useState<PrintCardPayload | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Helper for Category Icons
  const getCategoryIcon = (cat?: string) => {
    switch (cat) {
      case 'PROGRAMMING': return <Code className="w-4 h-4 text-emerald-400" />;
      case 'LANGUAGES': return <Globe className="w-4 h-4 text-blue-400" />;
      case 'HUMAN_DEVELOPMENT': return <Brain className="w-4 h-4 text-purple-400" />;
      case 'OFFICE_PRODUCTIVITY': return <FolderTree className="w-4 h-4 text-amber-400" />;
      case 'ART_DESIGN': return <Palette className="w-4 h-4 text-pink-400" />;
      case 'BUSINESS_MANAGEMENT': return <Briefcase className="w-4 h-4 text-indigo-400" />;
      case 'SCIENCE_STEM': return <Microscope className="w-4 h-4 text-teal-400" />;
      case 'KIDS_TEENS': return <Smile className="w-4 h-4 text-orange-400" />;
      default: return <GraduationCap className="w-4 h-4 text-indigo-400" />;
    }
  };

  // Helper for Category Arabic Names
  const getCategoryLabelAr = (cat?: string) => {
    switch (cat) {
      case 'PROGRAMMING': return 'البرمجة والتطوير';
      case 'LANGUAGES': return 'اللغات والترجمة';
      case 'HUMAN_DEVELOPMENT': return 'التنمية البشرية وتطوير الذات';
      case 'OFFICE_PRODUCTIVITY': return 'الحاسب والتكنولوجيا (ICT)';
      case 'ART_DESIGN': return 'الفنون والتصميم الرقمي';
      case 'BUSINESS_MANAGEMENT': return 'إدارة الأعمال والمشاريع';
      case 'SCIENCE_STEM': return 'العلوم والتكنولوجيا (STEM)';
      case 'KIDS_TEENS': return 'برامج الأطفال والبراعم';
      default: return 'تخصص عام';
    }
  };

  const handleDeleteProgram = (id: string, name: string) => {
    if (window.confirm(`هل أنت تأكد من حذف البرنامج التدريبي "${name}" وجميع الدورات المرتبطة به؟`)) {
      setPrograms(programs.filter(p => p.id !== id));
      toastSuccess(`تم حذف البرنامج التدريبي "${name}" بنجاح`);
    }
  };

  const handleToggleProgramActive = (id: string) => {
    setPrograms(programs.map(p => {
      if (p.id === id) {
        const nextState = !p.isActive;
        toastSuccess(`تم ${nextState ? 'تفعيل' : 'إيقاف'} البرنامج التدريبي بنجاح`);
        return { ...p, isActive: nextState };
      }
      return p;
    }));
  };

  // Calculated Top Dashboard Stats
  const totalProgramsCount = programs.length;
  const activeProgramsCount = programs.filter(p => p.isActive).length;
  const totalCoursesCount = programs.reduce((acc, p) => acc + p.courses.length, 0);
  const totalStudentsCount = programs.reduce((acc, p) => acc + p.courses.reduce((cAcc, c) => cAcc + c.studentsCount, 0), 0);
  const categoriesCount = new Set(programs.map(p => p.category)).size;

  // Filtered & Sorted Programs
  const filteredPrograms = programs
    .filter(prog => {
      const matchesSearch = 
        prog.nameArabic.toLowerCase().includes(searchQuery.toLowerCase()) ||
        prog.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (prog.descriptionArabic && prog.descriptionArabic.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory = categoryFilter === 'ALL' || prog.category === categoryFilter;
      const matchesStatus = statusFilter === 'ALL' || (statusFilter === 'ACTIVE' ? prog.isActive : !prog.isActive);
      return matchesSearch && matchesCategory && matchesStatus;
    })
    .sort((a, b) => {
      if (sortBy === 'NAME') return a.nameArabic.localeCompare(b.nameArabic, 'ar');
      if (sortBy === 'COURSES') return b.courses.length - a.courses.length;
      if (sortBy === 'STUDENTS') {
        const studentsA = a.courses.reduce((acc, c) => acc + c.studentsCount, 0);
        const studentsB = b.courses.reduce((acc, c) => acc + c.studentsCount, 0);
        return studentsB - studentsA;
      }
      return b.id.localeCompare(a.id);
    });

  const handleOpenProgramCard = (prog: ProgramWithCourses) => {
    setSelectedProgramForCard({
      id: prog.id,
      code: prog.code,
      nameArabic: prog.nameArabic,
      descriptionArabic: prog.descriptionArabic || '',
      category: prog.category || 'PROGRAMMING',
      targetAgeMin: prog.targetAgeMin || 8,
      targetAgeMax: prog.targetAgeMax || 18,
      totalHours: prog.totalHours || 48,
      isActive: prog.isActive ?? true,
      defaultFeeEgp: prog.defaultFeeEgp || 800,
      generationType: prog.generationType || 'GRADE_SEQUENCE',
      generationSummary: prog.generationSummary || 'برنامج معتمد',
      courses: prog.courses
    });
    setIsProgramCardOpen(true);
  };

  const handleUpdateProgramFromCard = (updated: ProgramCardInfo) => {
    setPrograms(programs.map(p => p.id === updated.id ? { 
      ...p, 
      ...updated,
      category: (updated.category as any) || 'PROGRAMMING'
    } : p));
    setSelectedProgramForCard(updated);
  };

  const handlePrintProgram = (prog: ProgramWithCourses) => {
    const payload: PrintCardPayload = {
      type: 'COURSE',
      title: `بطاقة البرنامج التدريبي — ${prog.nameArabic}`,
      subtitle: `كود البرنامج: ${prog.code} | الساعات المعتمدة: ${prog.totalHours} ساعة`,
      code: prog.code,
      courseName: prog.nameArabic,
      qrUrl: `${window.location.origin}/#/portfolio/program/${prog.id}`,
      metadata: {
        'اسم البرنامج': prog.nameArabic,
        'كود البرنامج': prog.code,
        'الفئة العمرية': `${prog.targetAgeMin} - ${prog.targetAgeMax} سنة`,
        'إجمالي الساعات': `${prog.totalHours} ساعة`,
        'المصروفات الافتراضية': `${prog.defaultFeeEgp} ج.م`,
        'عدد الدورات التابعة': prog.courses.length,
        'إجمالي المجموعات': prog.courses.reduce((acc, c) => acc + c.groupsCount, 0),
        'إجمالي الطلاب': prog.courses.reduce((acc, c) => acc + c.studentsCount, 0),
      },
      tableHeaders: ['كود الدورة', 'عنوان الدورة الفرعية', 'الصف / المستوى', 'المصروفات (ج.م)'],
      tableData: prog.courses.map(c => ({
        col1: c.code,
        col2: c.titleArabic,
        col3: c.gradeOrLevel,
        col4: `${c.tuitionFeeEgp} ج.م`,
      })),
      notes: `تم إصدار وتوثيق بطاقة البرنامج التدريبي رسمياً من منصة Al-Nagah Training & Consulting - ${new Date().toLocaleDateString('ar-EG')}`
    };
    setPrintData(payload);
    setIsPrintModalOpen(true);
  };

  const handleGenerateProgram = (e: React.FormEvent) => {
    e.preventDefault();
    if (!progName.trim() || !progCode.trim()) {
      toastError("يرجى إدخال اسم البرنامج وكود التكويد الأساسي");
      return;
    }

    let generatedCourses: Array<{ id: string; code: string; titleArabic: string; gradeOrLevel: string; tuitionFeeEgp: number; groupsCount: number; studentsCount: number }> = [];
    let summaryText = '';

    if (generationMode === 'GRADE_SEQUENCE') {
      const grades = [
        'الصف الرابع الابتدائي',
        'الصف الخامس الابتدائي',
        'الصف السادس الابتدائي',
        'الصف الأول الإعدادي',
        'الصف الثاني الإعدادي',
        'الصف الثالث الإعدادي'
      ];
      const startIndex = grades.indexOf(startGrade) >= 0 ? grades.indexOf(startGrade) : 0;
      const endIndex = grades.indexOf(endGrade) >= 0 ? grades.indexOf(endGrade) : 2;
      const selectedGrades = grades.slice(startIndex, endIndex + 1);

      generatedCourses = selectedGrades.map((g, idx) => ({
        id: `CRS-${progCode.toUpperCase()}-${idx + 4}`,
        code: `${progCode.toUpperCase()}-G${idx + 4}`,
        titleArabic: `${progName} - ${g}`,
        gradeOrLevel: g,
        tuitionFeeEgp: Number(defaultFee) || 500,
        groupsCount: 1,
        studentsCount: 0
      }));
      summaryText = `تم التوليد التلقائي لـ ${generatedCourses.length} دورات (من ${startGrade} إلى ${endGrade})`;
    } else if (generationMode === 'LEVEL_SEQUENCE') {
      const count = Math.max(1, Math.min(6, Number(levelsCount) || 3));
      for (let i = 1; i <= count; i++) {
        generatedCourses.push({
          id: `CRS-${progCode.toUpperCase()}-L${i}`,
          code: `${progCode.toUpperCase()}-L${i}`,
          titleArabic: `${progName} - المستوى ${i}`,
          gradeOrLevel: `المستوى ${i}`,
          tuitionFeeEgp: Number(defaultFee) || 1000,
          groupsCount: 1,
          studentsCount: 0
        });
      }
      summaryText = `تم التوليد التلقائي لـ ${count} مستويات تدريبية`;
    } else {
      generatedCourses = [
        {
          id: `CRS-${progCode.toUpperCase()}-01`,
          code: `${progCode.toUpperCase()}-01`,
          titleArabic: `${progName} - الدورة التأسيسية`,
          gradeOrLevel: 'دورة عامة',
          tuitionFeeEgp: Number(defaultFee) || 600,
          groupsCount: 1,
          studentsCount: 0
        }
      ];
      summaryText = 'تم ربط الدورة يدوياً بالبرنامج';
    }

    const newProgram: ProgramWithCourses = {
      id: `PROG-${Date.now()}`,
      code: progCode.toUpperCase(),
      nameArabic: progName,
      descriptionArabic: progDesc || `برنامج تدريبي متكامل لـ ${progName}`,
      category: (progCategory as any) || 'PROGRAMMING',
      targetAgeMin: 8,
      targetAgeMax: 18,
      totalHours: generatedCourses.length * 24,
      isActive: true,
      defaultFeeEgp: Number(defaultFee) || 500,
      generationType: generationMode,
      generationSummary: summaryText,
      courses: generatedCourses
    };

    setPrograms([newProgram, ...programs]);
    setExpandedProgramId(newProgram.id);
    setIsModalOpen(false);
    setProgName('');
    setProgCode('');
    setProgDesc('');

    celebrate(`تم إنشاء البرنامج وتوليد ${generatedCourses.length} دورات فرعية بنجاح!`);
    toastSuccess(`تم تفريخ وإصدار الدورات التابعة للبرنامج "${progName}" بنجاح.`);
  };

  const attendanceStates: { state: AttendanceStatus; labelAr: string; desc: string; color: string }[] = [
    { state: 'SCHEDULED', labelAr: 'مجدول بالحصة', desc: 'الحصة مسجلة مسبقًا في جدول الطالب ولم تبدأ بعد', color: 'text-slate-400 border-slate-700 bg-slate-900' },
    { state: 'CHECKED_IN', labelAr: 'تم تسجيل الدخول', desc: 'الطالب أدخل كود الكشك في معمل الحاسب أو تم مسح QR', color: 'text-indigo-400 border-indigo-700 bg-indigo-950/60' },
    { state: 'ACTIVE', labelAr: 'نشط في التمرين', desc: 'تفاعل حقيقي مع برامج المعمل ومحرر الأكواد والأنشطة', color: 'text-emerald-400 border-emerald-700 bg-emerald-950/60' },
    { state: 'IDLE', labelAr: 'خامل / يحتاج تنبيه', desc: 'تجاوز زمن الخمول المحدد (5 دقائق بدون تفاعل)', color: 'text-amber-400 border-amber-700 bg-amber-950/60' },
    { state: 'COMPLETED', labelAr: 'أكمل الحصة بنجاح', desc: 'حضور المحاضرة والتسليم والاحتفال الختامي', color: 'text-blue-400 border-blue-700 bg-blue-950/60' },
    { state: 'CHECKED_OUT', labelAr: 'تسجيل خروج معتمد', desc: 'إغلاق الجلسة وتوثيق السجل في PostgreSQL', color: 'text-teal-400 border-teal-700 bg-teal-950/60' },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      <SectionHeader
        title="مولد البرامج التدريبية وهيكل الدورات التلقائي (Program & Course Generator)"
        subtitle="البرامج كمظلة كبرى تقوم بتوليد وتفريغ الدورات، والتي تملك المجموعات، لتنظيم شامل متسلسل"
        badgeText="Hierarchical Generator"
        badgeVariant="primary"
      />

      <Tabs
        items={[
          { id: 'programs', label: 'البرامج التدريبية ومولد الدورات الهرمي (Programs & Courses Generator)' },
          { id: 'attendance-machine', label: 'آلة حالة الحضور (Attendance State Machine)' },
        ]}
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as any)}
      />

      {activeTab === 'programs' && (
        <div className="space-y-6">
          {/* Top KPI Dashboard Statistics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-2 shadow-lg relative overflow-hidden group hover:border-indigo-500/50 transition-all">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-semibold">إجمالي البرامج</span>
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  <FolderTree className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-white font-mono">{totalProgramsCount}</div>
              <p className="text-[11px] text-slate-400">مظلات تعليمية رئيسية في الأكاديمية</p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-2 shadow-lg relative overflow-hidden group hover:border-emerald-500/50 transition-all">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-semibold">البرامج النشطة</span>
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-emerald-400 font-mono">{activeProgramsCount}</div>
              <p className="text-[11px] text-slate-400">مستمرة ومفتوحة للتسجيل الحرق</p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-2 shadow-lg relative overflow-hidden group hover:border-purple-500/50 transition-all">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-semibold">الدورات التابعة</span>
                <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                  <Layers className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-purple-300 font-mono">{totalCoursesCount}</div>
              <p className="text-[11px] text-slate-400">دورات فرعية مفرخة هرمياً</p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-2 shadow-lg relative overflow-hidden group hover:border-amber-500/50 transition-all">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-semibold">إجمالي الطلاب</span>
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-amber-400 font-mono">{totalStudentsCount}</div>
              <p className="text-[11px] text-slate-400">مسجلين في المجموعات التابعة</p>
            </div>
          </div>

          {/* Top Actions & Filters Bar */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <FolderTree className="w-5 h-5 text-indigo-400" />
                  بطاقات البرامج التدريبية والتخصصات التعليمية
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  إدارة شاملة لجميع البرامج التدريبية (البرمجة، اللغات، التنمية البشرية...)، بطاقات وتفاصيل كاملة قابلة للتعديل والطباعة.
                </p>
              </div>

              <button
                onClick={() => setIsModalOpen(true)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-indigo-900/40 transition-all cursor-pointer active:scale-95 whitespace-nowrap self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>إنشاء برنامج تدريبي جديد</span>
              </button>
            </div>

            {/* Filter and Search Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-800/80">
              {/* Search */}
              <div className="relative">
                <Search className="w-4 h-4 absolute right-3 top-3 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث باسم البرنامج، الكود، الوصف..."
                  className="w-full pr-9 pl-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Category Filter */}
              <div className="relative">
                <Filter className="w-4 h-4 absolute right-3 top-3 text-slate-500" />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full pr-9 pl-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="ALL">جميع التخصصات</option>
                  <option value="PROGRAMMING">البرمجة والتطوير</option>
                  <option value="LANGUAGES">اللغات والترجمة</option>
                  <option value="HUMAN_DEVELOPMENT">التنمية البشرية وتطوير الذات</option>
                  <option value="OFFICE_PRODUCTIVITY">الحاسب والتكنولوجيا (ICT)</option>
                  <option value="ART_DESIGN">الفنون والتصميم الرقمي</option>
                  <option value="BUSINESS_MANAGEMENT">إدارة الأعمال والمشاريع</option>
                  <option value="SCIENCE_STEM">العلوم والتكنولوجيا (STEM)</option>
                  <option value="KIDS_TEENS">برامج الأطفال والبراعم</option>
                </select>
              </div>

              {/* Status Filter */}
              <div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="ALL">جميع الحالات (نشط وموقف)</option>
                  <option value="ACTIVE">البرامج النشطة فقط</option>
                  <option value="INACTIVE">البرامج الموقوفة فقط</option>
                </select>
              </div>

              {/* Sort By */}
              <div>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="NEWEST">الأحدث إضافة</option>
                  <option value="NAME">أبجدياً (بالاسم)</option>
                  <option value="COURSES">الأكثر دورات فرعية</option>
                  <option value="STUDENTS">الأكثر إقبالاً بالطلاب</option>
                </select>
              </div>
            </div>
          </div>

          {/* Programs Cards Grid / List */}
          {filteredPrograms.length === 0 ? (
            <div className="p-12 text-center bg-slate-900/60 border border-slate-800 rounded-2xl space-y-3">
              <FolderTree className="w-12 h-12 text-slate-600 mx-auto" />
              <h3 className="text-base font-bold text-white">لا توجد برامج تدريبية تطابق معايير البحث</h3>
              <p className="text-xs text-slate-400">جرب تغيير معايير التصفية أو أنشئ برنامجاً جديداً.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredPrograms.map((prog) => {
                const isExpanded = expandedProgramId === prog.id;
                const totalProgStudents = prog.courses.reduce((acc, c) => acc + c.studentsCount, 0);
                const totalProgGroups = prog.courses.reduce((acc, c) => acc + c.groupsCount, 0);

                return (
                  <div 
                    key={prog.id}
                    className={`bg-slate-900/80 border transition-all rounded-2xl overflow-hidden shadow-lg ${
                      prog.isActive ? 'border-slate-800 hover:border-indigo-500/40' : 'border-rose-900/40 bg-slate-950/90 opacity-80'
                    }`}
                  >
                    {/* Program Main Card Header Bar */}
                    <div 
                      onClick={() => setExpandedProgramId(isExpanded ? null : prog.id)}
                      className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-13 h-13 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0 font-mono font-bold text-base shadow-inner">
                          {prog.code}
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base font-bold text-white">{prog.nameArabic}</h3>

                            <Badge variant={prog.isActive ? "success" : "danger"}>
                              {prog.isActive ? "نشط" : "موقف"}
                            </Badge>

                            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 font-medium flex items-center gap-1">
                              {getCategoryIcon(prog.category)}
                              <span>{getCategoryLabelAr(prog.category)}</span>
                            </span>

                            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-indigo-950/80 border border-indigo-500/30 text-indigo-300 font-medium">
                              {prog.generationSummary}
                            </span>
                          </div>

                          <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">{prog.descriptionArabic}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-slate-800 flex-wrap">
                        {/* KPI badges for Card */}
                        <div className="flex items-center gap-3 text-xs bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                          <div className="text-center px-2 border-l border-slate-800">
                            <div className="text-[10px] text-slate-400">الدورات</div>
                            <div className="font-bold text-indigo-300 font-mono">{prog.courses.length}</div>
                          </div>
                          <div className="text-center px-2 border-l border-slate-800">
                            <div className="text-[10px] text-slate-400">المجموعات</div>
                            <div className="font-bold text-purple-300 font-mono">{totalProgGroups}</div>
                          </div>
                          <div className="text-center px-2 border-l border-slate-800">
                            <div className="text-[10px] text-slate-400">الطلاب</div>
                            <div className="font-bold text-amber-300 font-mono">{totalProgStudents}</div>
                          </div>
                          <div className="text-center px-2">
                            <div className="text-[10px] text-slate-400">المصروفات</div>
                            <div className="font-bold text-emerald-400 font-mono">{prog.defaultFeeEgp} ج.م</div>
                          </div>
                        </div>

                        {/* Action Buttons: Card Modal, Edit, Print, Toggle Active, Delete */}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenProgramCard(prog);
                            }}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer active:scale-95"
                          >
                            <CreditCard size={14} />
                            <span>بطاقة البرنامج</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenProgramCard(prog);
                            }}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-xl text-xs font-bold transition-all cursor-pointer border border-slate-700"
                            title="تعديل تفاصيل البرنامج والدورات"
                          >
                            <Edit3 size={14} />
                            <span>تعديل</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePrintProgram(prog);
                            }}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-xl text-xs font-bold transition-all border border-cyan-500/30 cursor-pointer"
                            title="طباعة وتصدير بطاقة البرنامج"
                          >
                            <Printer size={14} />
                            <span className="hidden sm:inline">طباعة</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleProgramActive(prog.id);
                            }}
                            className={`p-1.5 rounded-xl border text-xs transition-all cursor-pointer ${
                              prog.isActive 
                                ? 'bg-slate-800 text-slate-400 hover:text-amber-400 border-slate-700' 
                                : 'bg-emerald-950/60 text-emerald-400 border-emerald-700'
                            }`}
                            title={prog.isActive ? "إيقاف مؤقت للبرنامج" : "تفعيل البرنامج"}
                          >
                            <Power size={14} />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteProgram(prog.id, prog.nameArabic);
                            }}
                            className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 border border-slate-700 hover:border-rose-800 transition-all cursor-pointer"
                            title="حذف البرنامج التدريبي"
                          >
                            <Trash2 size={14} />
                          </button>

                          <button 
                            className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white border border-slate-700"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedProgramId(isExpanded ? null : prog.id);
                            }}
                          >
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Expanded Sub-Courses Tree View */}
                    {isExpanded && (
                      <div className="bg-slate-950/80 border-t border-slate-800 p-5 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="text-xs font-bold text-slate-300 flex items-center gap-2">
                            <Layers className="w-4 h-4 text-purple-400" />
                            هيكل الدورات الفرعية المفرخة تحت مظلة هذا البرنامج:
                          </div>
                          <span className="text-[11px] text-slate-400">
                            تضم هذه الدورات المجموعات التدريبية وسجلات الطلاب
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          {prog.courses.map((course) => (
                            <div 
                              key={course.id}
                              className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-3 shadow hover:border-indigo-500/50 transition-colors"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-mono text-xs font-bold text-amber-400 px-2 py-0.5 rounded bg-amber-950/40 border border-amber-500/30">
                                  {course.code}
                                </span>
                                <span className="text-xs text-indigo-300 font-medium">
                                  {course.gradeOrLevel}
                                </span>
                              </div>

                              <h4 className="text-sm font-bold text-white leading-snug">
                                {course.titleArabic}
                              </h4>

                              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                                <div className="flex items-center gap-1 text-emerald-400 font-mono">
                                  <DollarSign className="w-3.5 h-3.5" />
                                  <span>{course.tuitionFeeEgp} ج.م</span>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span title="المجموعات التدريبية">👥 {course.groupsCount} مجموعة</span>
                                  <span title="الطلاب المقيدون">🎓 {course.studentsCount} طالب</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'attendance-machine' && (
        <div className="space-y-6">
          <Card variant="highlight" className="space-y-4">
            <h3 className="text-base font-bold text-white">آلة حالة الحضور الذكية (Smart Attendance State Machine)</h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              الحضور في Nagah ليس مجرد علامة ثابتة، بل دورة حالة ديناميكية تضمن التفاعل المستمر للطالب داخل المعمل وتوثق جودة المشاركة.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
              {attendanceStates.map((item, idx) => (
                <div key={item.state} className={`p-4 rounded-2xl border ${item.color} space-y-2`}>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold">{item.state}</span>
                    <span className="text-[10px] opacity-75">طور {idx + 1}</span>
                  </div>
                  <div className="font-bold text-white text-sm">{item.labelAr}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* CREATE PROGRAM MODAL WITH ADVANCED GENERATOR */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    إنشاء برنامج تدريبي جديد ومولد دورات هرمي
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    البرنامج هو المظلة الكبرى التي ستفرخ الدورات والمجموعات تلقائياً
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGenerateProgram} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-semibold mb-1">
                    اسم البرنامج التدريبي الرئيسي <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={progName}
                    onChange={(e) => setProgName(e.target.value)}
                    placeholder="مثال: مادة الكمبيوتر وتكنولوجيا المعلومات"
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    كود البرنامج (Prefix) <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={progCode}
                    onChange={(e) => setProgCode(e.target.value)}
                    placeholder="مثال: COMP"
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-xs uppercase focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  تخصص ونوع البرنامج التدريبي <span className="text-rose-400">*</span>
                </label>
                <select
                  value={progCategory}
                  onChange={(e) => setProgCategory(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="PROGRAMMING">البرمجة والتطوير (Programming & Dev)</option>
                  <option value="LANGUAGES">اللغات والترجمة (Languages)</option>
                  <option value="HUMAN_DEVELOPMENT">التنمية البشرية وتطوير الذات (Soft Skills)</option>
                  <option value="OFFICE_PRODUCTIVITY">الحاسب والتكنولوجيا (ICT & Office)</option>
                  <option value="ART_DESIGN">الفنون والتصميم الرقمي (Art & Design)</option>
                  <option value="BUSINESS_MANAGEMENT">إدارة الأعمال والمشاريع (Business & Entrepreneurship)</option>
                  <option value="SCIENCE_STEM">العلوم والتكنولوجيا (STEM & Robotics)</option>
                  <option value="KIDS_TEENS">برامج الأطفال والبراعم (Kids & Teens)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  وصف البرنامج التدريبي والهدف الأكاديمي
                </label>
                <textarea
                  value={progDesc}
                  onChange={(e) => setProgDesc(e.target.value)}
                  placeholder="اكتب وصفاً مختصراً للبرنامج ومحتواه..."
                  rows={2}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Generation Strategy Selector */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <label className="block text-slate-200 font-bold mb-1 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-purple-400" />
                  طريقة توليد الدورات الفرعية التابعة للبرنامج:
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setGenerationMode('GRADE_SEQUENCE')}
                    className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                      generationMode === 'GRADE_SEQUENCE'
                        ? 'bg-indigo-600/20 border-indigo-500 text-white font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="text-sm mb-1">📚 تسلسل صفوف دراسية</div>
                    <div className="text-[10px] text-slate-400">توليد تلقائي من الصف الرابع للسادس أو الإعدادي</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGenerationMode('LEVEL_SEQUENCE')}
                    className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                      generationMode === 'LEVEL_SEQUENCE'
                        ? 'bg-indigo-600/20 border-indigo-500 text-white font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="text-sm mb-1">⭐ تسلسل مستويات</div>
                    <div className="text-[10px] text-slate-400">توليد مستويات متدرجة (المستوى 1، 2، 3)</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGenerationMode('MANUAL')}
                    className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                      generationMode === 'MANUAL'
                        ? 'bg-indigo-600/20 border-indigo-500 text-white font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="text-sm mb-1">🔗 ربط يدوي</div>
                    <div className="text-[10px] text-slate-400">ربط دورات سابقة بشكل يدوي تقليدي</div>
                  </button>
                </div>
              </div>

              {/* Dynamic Generator Fields */}
              {generationMode === 'GRADE_SEQUENCE' && (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">من الصف الدراسي:</label>
                    <select
                      value={startGrade}
                      onChange={(e) => setStartGrade(e.target.value)}
                      className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                    >
                      <option value="الصف الرابع الابتدائي">الصف الرابع الابتدائي</option>
                      <option value="الصف الخامس الابتدائي">الصف الخامس الابتدائي</option>
                      <option value="الصف السادس الابتدائي">الصف السادس الابتدائي</option>
                      <option value="الصف الأول الإعدادي">الصف الأول الإعدادي</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">إلى الصف الدراسي:</label>
                    <select
                      value={endGrade}
                      onChange={(e) => setEndGrade(e.target.value)}
                      className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                    >
                      <option value="الصف الرابع الابتدائي">الصف الرابع الابتدائي</option>
                      <option value="الصف الخامس الابتدائي">الصف الخامس الابتدائي</option>
                      <option value="الصف السادس الابتدائي">الصف السادس الابتدائي</option>
                      <option value="الصف الأول الإعدادي">الصف الأول الإعدادي</option>
                      <option value="الصف الثاني الإعدادي">الصف الثاني الإعدادي</option>
                      <option value="الصف الثالث الإعدادي">الصف الثالث الإعدادي</option>
                    </select>
                  </div>
                </div>
              )}

              {generationMode === 'LEVEL_SEQUENCE' && (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                  <label className="block text-slate-300 font-semibold mb-1">عدد المستويات المطلوبة توليدها:</label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={levelsCount}
                    onChange={(e) => setLevelsCount(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    سيقوم النظام بإنشاء (المستوى الأول، المستوى الثاني، المستوى الثالث...) تلقائياً تحت هذا البرنامج.
                  </p>
                </div>
              )}

              {/* Default Fees */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  المصروفات الافتراضية (تطبق على جميع الدورات الناتجة بالأسفل) <span className="text-emerald-400">ج.م</span>
                </label>
                <input
                  type="number"
                  value={defaultFee}
                  onChange={(e) => setDefaultFee(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                  required
                />
              </div>

              {/* Submit Button */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-900/40 flex items-center gap-2 cursor-pointer active:scale-95"
                >
                  <Sparkles className="w-4 h-4" />
                  إنشاء وتوليد الدورات أوتوماتيكياً
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Program Card Modal */}
      {selectedProgramForCard && (
        <ProgramCardModal
          isOpen={isProgramCardOpen}
          onClose={() => setIsProgramCardOpen(false)}
          program={selectedProgramForCard}
          onUpdateProgram={handleUpdateProgramFromCard}
          onOpenPortfolio={() => {
            setIsProgramCardOpen(false);
            toastSuccess("الانتقال إلى ملف إنجاز البرنامج التدريبي");
          }}
          onOpenPrint={() => {
            if (selectedProgramForCard) {
              const matchingProg = programs.find(p => p.id === selectedProgramForCard.id);
              if (matchingProg) handlePrintProgram(matchingProg);
            }
          }}
          onOpenUploadAchievement={() => {
            toastSuccess("جاهز لرفع وثيقة أو مشروع مخصص للبرنامج");
          }}
          onOpenQRResolver={() => {
            toastSuccess("تم فتح فاحص QR الخاص ببطاقة البرنامج");
          }}
        />
      )}

      {/* Unified Print Modal */}
      <UnifiedPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        data={printData}
      />
    </div>
  );
};
