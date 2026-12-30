import React, { useState } from 'react';
import { 
  AlertTriangle, 
  Sparkles, 
  Send, 
  CheckCircle2, 
  FileText, 
  Search, 
  Filter, 
  UserX, 
  TrendingDown, 
  Zap, 
  Brain, 
  Printer, 
  Share2, 
  Clock, 
  ShieldAlert, 
  MessageSquare, 
  ChevronRight,
  RefreshCw,
  Plus,
  BarChart2,
  Users
} from 'lucide-react';
import confetti from 'canvas-confetti';

export interface AtRiskStudent {
  id: string;
  code: string;
  nameArabic: string;
  nameEnglish: string;
  trackArabic: string;
  branchArabic: string;
  trainerName: string;
  attendanceRate: number; // percentage e.g. 68
  quizAverage: number; // percentage e.g. 52
  labScore: number; // 0-100 score
  riskLevel: 'CRITICAL' | 'WARNING' | 'STABLE';
  declineReasonArabic: string;
  remedialPlanStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  lastWarningSent?: string;
}

const INITIAL_AT_RISK_STUDENTS: AtRiskStudent[] = [
  {
    id: 's1',
    code: 'A003',
    nameArabic: 'عمر طارق السعيد',
    nameEnglish: 'Omar Tarek El-Said',
    trackArabic: 'الذكاء الاصطناعي وبايثون',
    branchArabic: 'فرع مدينة بدر',
    trainerName: 'م. أحمد رأفت',
    attendanceRate: 68,
    quizAverage: 54,
    labScore: 45,
    riskLevel: 'CRITICAL',
    declineReasonArabic: 'هبوط حاد في حضور حصص بايثون وتأخر في تسليم التكليفات البرمجية',
    remedialPlanStatus: 'NOT_STARTED',
  },
  {
    id: 's2',
    code: 'A007',
    nameArabic: 'زياد محمود عبد الفتاح',
    nameEnglish: 'Ziad Mahmoud',
    trackArabic: 'تطوير الألعاب بدوت نت',
    branchArabic: 'المقر الرئيسي',
    trainerName: 'د. سارة المنشاوي',
    attendanceRate: 72,
    quizAverage: 58,
    labScore: 50,
    riskLevel: 'CRITICAL',
    declineReasonArabic: 'صعوبة في استيعاب البرمجة كائنية التوجه (OOP) وتراجع الدرجات الأخيرة',
    remedialPlanStatus: 'IN_PROGRESS',
    lastWarningSent: '2026-08-20',
  },
  {
    id: 's3',
    code: 'A012',
    nameArabic: 'كريم خالد يوسف',
    nameEnglish: 'Kareem Khaled',
    trackArabic: 'معمل اللغات والانجليزية المتقدمة',
    branchArabic: 'المقر الرئيسي',
    trainerName: 'م. ياسمين حسن',
    attendanceRate: 78,
    quizAverage: 62,
    labScore: 65,
    riskLevel: 'WARNING',
    declineReasonArabic: 'تراجع طفيف في اختبارات النطق والاستماع بمعمل اللغات',
    remedialPlanStatus: 'NOT_STARTED',
  },
  {
    id: 's4',
    code: 'A015',
    nameArabic: 'ملك هاني عبد القادر',
    nameEnglish: 'Malak Hany',
    trackArabic: 'البرمجة والأمن السيبراني',
    branchArabic: 'فرع مدينة بدر',
    trainerName: 'م. محمد علي',
    attendanceRate: 80,
    quizAverage: 64,
    labScore: 58,
    riskLevel: 'WARNING',
    declineReasonArabic: 'تغيب عن جلسة اختبار منتصف المسار وتراكم المحاضرات',
    remedialPlanStatus: 'IN_PROGRESS',
    lastWarningSent: '2026-08-22',
  },
  {
    id: 's5',
    code: 'A019',
    nameArabic: 'ياسين مصطفى كمال',
    nameEnglish: 'Youssef Mostafa',
    trackArabic: 'الذكاء الاصطناعي وبايثون',
    branchArabic: 'المقر الرئيسي',
    trainerName: 'م. أحمد رأفت',
    attendanceRate: 88,
    quizAverage: 78,
    labScore: 82,
    riskLevel: 'STABLE',
    declineReasonArabic: 'استقراره ممتاز بعد تنفيذ الجلسة العلاجية الأولى',
    remedialPlanStatus: 'COMPLETED',
    lastWarningSent: '2026-08-15',
  },
];

export const EarlyWarningDashboard: React.FC = () => {
  const [students, setStudents] = useState<AtRiskStudent[]>(INITIAL_AT_RISK_STUDENTS);
  const [filterRisk, setFilterRisk] = useState<'ALL' | 'CRITICAL' | 'WARNING' | 'STABLE'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentForPlan, setSelectedStudentForPlan] = useState<AtRiskStudent | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [activePlan, setActivePlan] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const filteredStudents = students.filter(s => {
    const matchesRisk = filterRisk === 'ALL' || s.riskLevel === filterRisk;
    const matchesSearch = 
      s.nameArabic.includes(searchQuery) || 
      s.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.trackArabic.includes(searchQuery);
    return matchesRisk && matchesSearch;
  });

  const criticalCount = students.filter(s => s.riskLevel === 'CRITICAL').length;
  const warningCount = students.filter(s => s.riskLevel === 'WARNING').length;
  const inProgressPlans = students.filter(s => s.remedialPlanStatus === 'IN_PROGRESS').length;

  const handleGenerateAiRemedialPlan = (student: AtRiskStudent) => {
    setSelectedStudentForPlan(student);
    setIsGeneratingPlan(true);
    setActivePlan(null);

    setTimeout(() => {
      setIsGeneratingPlan(false);
      const generated = `
🧠 **خطة التدخل العلاجي المقترحة بالذكاء الاصطناعي (Nagah Early Warning AI)**:
----------------------------------------------------------------------
👤 **المتدرب/ة**: ${student.nameArabic} (${student.code})
📌 **التشخيص الأكاديمي**: ${student.declineReasonArabic}
📊 **المؤشرات الحالية**: حضور (${student.attendanceRate}%) | درجات الاختبارات (${student.quizAverage}%) | المعمل (${student.labScore}%)

🎯 **خطوات التدخل العلاجي الفوري (3 مراحل)**:
1️⃣ **الدعم الفني والمعملي**:
   • تخصيص 20 دقيقة تدريب فردي قبل الحصة القادمة مع ${student.trainerName} على جهاز PC-LAB.
   • إعادة شرح مفهوم (البرمجة والهياكل) وتوفير أكواد شارحة مبسطة.

2️⃣ **التطبيقات التفاعلية في بوابة الطالب**:
   • إرسال 3 تحديات كود تعويضية قصيرة بصفحة الطالب مع منح +100 نقطة XP عند إتمامها.

3️⃣ **التواصل مع ولي الأمر والرقابة**:
   • إرسال تقرير الأداء المحدث آلياً عبر الواتساب لبوابة ولي الأمر مع توصية بمتابعة التطبيق 15 دقيقة منزلية.
      `;
      setActivePlan(generated.trim());
    }, 800);
  };

  const handleActivatePlan = () => {
    if (!selectedStudentForPlan) return;
    setStudents(prev => prev.map(s => {
      if (s.id === selectedStudentForPlan.id) {
        return {
          ...s,
          remedialPlanStatus: 'IN_PROGRESS',
          lastWarningSent: new Date().toISOString().split('T')[0]
        };
      }
      return s;
    }));
    confetti({ particleCount: 70, spread: 60 });
    showToast(`⚡ تم تفعيل الخطة العلاجية وإرسال التنبيه الفوري لولي الأمر والمدرب للمتدرب (${selectedStudentForPlan.nameArabic})!`);
    setSelectedStudentForPlan(null);
  };

  const handleSendDirectAlert = (student: AtRiskStudent) => {
    showToast(`📩 تم إرسال إشعار الإنذار المبكر إلى ولي أمر الطالب (${student.nameArabic}) عبر بوابة ولي الأمر والواتساب.`);
  };

  return (
    <div className="space-y-5 font-sans" dir="rtl">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[100] bg-slate-900/95 border border-amber-500/50 text-amber-200 px-4 py-2.5 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 animate-bounce backdrop-blur-md">
          <ShieldAlert className="text-amber-400 shrink-0" size={18} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-5 rounded-2xl border border-indigo-800/50 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-white">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-400">
              <ShieldAlert size={22} />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight flex items-center gap-2">
                <span>نظام التنبؤ والإنذار المبكر للطلاب</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono font-bold">
                  Early Warning Engine
                </span>
              </h2>
              <p className="text-xs text-slate-300">
                خوارزميات الذكاء الاصطناعي للتنبؤ التلقائي بتراجع أداء الطلاب وتوليد خطط تدخل علاجية فورية.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={() => showToast('🔄 تم تحديث مصفوفة المخاطر وتحليل بيانات الحضور والدرجات آلياً.')}
            className="px-3 py-2 bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <RefreshCw size={14} className="text-indigo-400" />
            <span>تحديث التحليل الآلي</span>
          </button>
        </div>
      </div>

      {/* Stats Quick Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl shadow-md flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-400">الطلاب الخاضعون للمتابعة</div>
            <div className="text-xl font-black text-white mt-1">{students.length} طالب</div>
            <div className="text-[10px] text-emerald-400 font-medium mt-0.5">تحليل آلي مستمر</div>
          </div>
          <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
            <Users size={20} />
          </div>
        </div>

        <div className="bg-slate-900/80 border border-rose-900/40 p-4 rounded-2xl shadow-md flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-rose-300">حالات حرجـة (خطورة عالية)</div>
            <div className="text-xl font-black text-rose-400 mt-1">{criticalCount} طلاب</div>
            <div className="text-[10px] text-rose-400/80 font-medium mt-0.5">تطلب تدخل فوري خلال 24h</div>
          </div>
          <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-xl animate-pulse">
            <AlertTriangle size={20} />
          </div>
        </div>

        <div className="bg-slate-900/80 border border-amber-900/40 p-4 rounded-2xl shadow-md flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-amber-300">تراجع متوسط (تحت المراقبة)</div>
            <div className="text-xl font-black text-amber-400 mt-1">{warningCount} طلاب</div>
            <div className="text-[10px] text-amber-400/80 font-medium mt-0.5">انخفاض جزئي بالحضور/الدرجات</div>
          </div>
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-xl">
            <TrendingDown size={20} />
          </div>
        </div>

        <div className="bg-slate-900/80 border border-emerald-900/40 p-4 rounded-2xl shadow-md flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-emerald-300">خطط علاجية قيد التنفيذ</div>
            <div className="text-xl font-black text-emerald-400 mt-1">{inProgressPlans} خطط</div>
            <div className="text-[10px] text-emerald-400/80 font-medium mt-0.5">متابعة مشتركة مع المدرس والولّي</div>
          </div>
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl">
            <Brain size={20} />
          </div>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-slate-900/80 border border-slate-800 p-3.5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute right-3 top-2.5 text-slate-500" size={16} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث باسم الطالب، الكود، أو المسار..."
            className="w-full pr-9 pl-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-medium text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto no-scrollbar">
          <span className="text-xs font-bold text-slate-400 shrink-0 ml-1">تصفية حسب الخطورة:</span>
          {[
            { id: 'ALL', label: 'الكل' },
            { id: 'CRITICAL', label: '🚨 حرج جداً' },
            { id: 'WARNING', label: '⚠️ تحذير' },
            { id: 'STABLE', label: '🟢 مستقر' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setFilterRisk(item.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all whitespace-nowrap ${
                filterRisk === item.id
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Table Matrix */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-xs font-bold text-white flex items-center gap-2">
            <BarChart2 size={16} className="text-indigo-400" />
            <span>مصفوفة الطلاب المعرضين للتراجع الأكاديمي</span>
          </h3>
          <span className="text-[11px] text-slate-400 font-mono">
            عدد النتائج: {filteredStudents.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-950/60 text-slate-400 font-bold border-b border-slate-800">
              <tr>
                <th className="p-3">الكود والمبتدئ</th>
                <th className="p-3">المسار والفرع</th>
                <th className="p-3">معدل الحضور</th>
                <th className="p-3">متوسط الاختبارات</th>
                <th className="p-3">درجة المعمل</th>
                <th className="p-3">مستوى الخطورة</th>
                <th className="p-3">سبب الإنذار المبكر</th>
                <th className="p-3">الحالة العلاجية</th>
                <th className="p-3 text-center">الإجراء المباشر</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-200">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-500 font-bold">
                    لا توجد حالات تنطبق عليها شروط البحث الحالية.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => {
                  const isCritical = student.riskLevel === 'CRITICAL';
                  const isWarning = student.riskLevel === 'WARNING';

                  return (
                    <tr key={student.id} className="hover:bg-slate-800/50 transition-colors">
                      <td className="p-3">
                        <div className="font-extrabold text-white">{student.nameArabic}</div>
                        <div className="text-[10px] font-mono text-indigo-400 font-bold">{student.code}</div>
                      </td>
                      <td className="p-3">
                        <div className="font-bold text-slate-300">{student.trackArabic}</div>
                        <div className="text-[10px] text-slate-500">{student.branchArabic} • {student.trainerName}</div>
                      </td>
                      <td className="p-3 font-mono font-bold">
                        <span className={`px-2 py-0.5 rounded-md ${
                          student.attendanceRate < 75 ? 'bg-rose-950/80 text-rose-400 border border-rose-800/50' : 'bg-slate-950 text-slate-300'
                        }`}>
                          {student.attendanceRate}%
                        </span>
                      </td>
                      <td className="p-3 font-mono font-bold">
                        <span className={`px-2 py-0.5 rounded-md ${
                          student.quizAverage < 60 ? 'bg-rose-950/80 text-rose-400 border border-rose-800/50' : 'bg-slate-950 text-slate-300'
                        }`}>
                          {student.quizAverage}%
                        </span>
                      </td>
                      <td className="p-3 font-mono font-bold">
                        <span className="text-slate-300">{student.labScore} / 100</span>
                      </td>
                      <td className="p-3">
                        {isCritical && (
                          <span className="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/40 font-bold text-[10px] flex items-center gap-1 w-fit">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                            🚨 حرج جداً
                          </span>
                        )}
                        {isWarning && (
                          <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 font-bold text-[10px] flex items-center gap-1 w-fit">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            ⚠️ تحذير تراجع
                          </span>
                        )}
                        {!isCritical && !isWarning && (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold text-[10px] flex items-center gap-1 w-fit">
                            🟢 مستقر
                          </span>
                        )}
                      </td>
                      <td className="p-3 max-w-[220px]">
                        <p className="text-[11px] text-slate-300 line-clamp-2 leading-relaxed">
                          {student.declineReasonArabic}
                        </p>
                      </td>
                      <td className="p-3">
                        {student.remedialPlanStatus === 'IN_PROGRESS' ? (
                          <span className="text-[10px] font-bold text-amber-400 bg-amber-950/60 px-2 py-1 rounded-lg border border-amber-800/50 block w-fit">
                            جاري التنفيذ ({student.lastWarningSent})
                          </span>
                        ) : student.remedialPlanStatus === 'COMPLETED' ? (
                          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 px-2 py-1 rounded-lg border border-emerald-800/50 block w-fit">
                            مكتملة ومستقرة
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400 bg-slate-950 px-2 py-1 rounded-lg border border-slate-800 block w-fit">
                            لم تبدأ الخطة
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleGenerateAiRemedialPlan(student)}
                            className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-[11px] flex items-center gap-1 cursor-pointer transition-all shadow-md shrink-0"
                            title="توليد خطة تدخل علاجية بالذكاء الاصطناعي"
                          >
                            <Brain size={13} className="text-amber-300" />
                            <span>خطة الذكاء</span>
                          </button>

                          <button
                            onClick={() => handleSendDirectAlert(student)}
                            className="p-1.5 bg-slate-800 hover:bg-rose-950 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-700/60 rounded-xl cursor-pointer transition-colors"
                            title="إرسال تنبيه مباشر لولي الأمر"
                          >
                            <Send size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: AI Remedial Plan Generator */}
      {selectedStudentForPlan && (
        <div className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 font-sans" dir="rtl">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-2xl p-5 space-y-4 shadow-2xl text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Brain className="text-amber-400" size={20} />
                <h3 className="font-bold text-sm text-white">
                  خطة التدخل العلاجي الذكية (Early Warning Remedial)
                </h3>
              </div>
              <button 
                onClick={() => setSelectedStudentForPlan(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            {isGeneratingPlan ? (
              <div className="py-12 text-center space-y-3">
                <RefreshCw size={28} className="animate-spin text-indigo-400 mx-auto" />
                <p className="text-xs font-bold text-indigo-300">
                  جاري تحليل نقاط ضعف الطالب ومصفوفة الحضور والدرجات لتوليد الخطة العلاجية...
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs leading-relaxed space-y-2 font-mono whitespace-pre-wrap text-slate-200">
                  {activePlan}
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
                  <button
                    onClick={handleActivatePlan}
                    className="w-full sm:flex-1 py-2.5 bg-gradient-to-r from-emerald-600 to-indigo-600 hover:from-emerald-500 hover:to-indigo-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                  >
                    <CheckCircle2 size={15} />
                    <span>تفعيل الخطة وإرسال التنبيه الفوري لولي الأمر</span>
                  </button>

                  <button
                    onClick={() => {
                      showToast('🖨️ تم إرسال تقرير الخطة العلاجية للطباعة');
                      setSelectedStudentForPlan(null);
                    }}
                    className="w-full sm:w-auto px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer border border-slate-700"
                  >
                    <Printer size={14} />
                    <span>طباعة التقرير</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
