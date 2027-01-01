import React, { useState, useEffect } from 'react';
import { useCenter } from '../context/CenterContext';
import { api } from '../services/api';
import {
  FileSpreadsheet,
  Printer,
  TrendingUp,
  Download,
  Calendar,
  Filter,
  BarChart3,
  DollarSign,
  Users,
  GraduationCap,
  Award,
  CheckCircle,
  AlertTriangle,
  MessageCircle,
  Copy
} from 'lucide-react';
import { ExamBroadcastReportsPanel } from '../components/ExamBroadcastReportsPanel';

export const ReportsView: React.FC = () => {
  const { branches, activeBranchId, setPrintData, showToast, refreshKey } = useCenter();
  const [selectedReport, setSelectedReport] = useState<string>('financial_summary');
  const [reportData, setReportData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Interactive Midterm Radar Filters
  const [radarCourseFilter, setRadarCourseFilter] = useState<string>('all');
  const [radarGroupFilter, setRadarGroupFilter] = useState<string>('all');
  const [radarRiskFilter, setRadarRiskFilter] = useState<'all' | 'followup' | 'critical'>('followup');

  // Exams Report Filters (read-only dropdowns)
  const [examReportExamFilter, setExamReportExamFilter] = useState<string>('all');
  const [examReportGroupFilter, setExamReportGroupFilter] = useState<string>('all');

  // 18 reports catalog
  const reportCatalog = [
    { id: 'financial_summary', title: '1. التقرير المالي الشامل والأرباح', category: 'مالي' },
    { id: 'treasury_movements', title: '2. حركة الخزينة وسندات القبض اليومية', category: 'مالي' },
    { id: 'trainer_dues_statement', title: '3. كشف مستحقات وعمولات المدربين', category: 'مالي' },
    { id: 'expenses_by_category', title: '4. تقرير المصروفات التشغيلية والتصنيفات', category: 'مالي' },
    { id: 'remaining_balances', title: '5. تقرير المديونيات والمبالغ المتبقية على الطلاب', category: 'مالي' },
    { id: 'trainees_directory', title: '6. التقرير الشامل لبيانات المتدربين المسجلين', category: 'تدريب' },
    { id: 'attendance_commitment', title: '7. تقرير نسبة الحضور والغياب للمجموعات', category: 'تدريب' },
    { id: 'courses_performance', title: '8. إحصائيات الدورات التدريبية والإقبال', category: 'تدريب' },
    { id: 'groups_capacity', title: '9. تقرير إشغال القاعات والمعامل', category: 'تدريب' },
    { id: 'exams_results_summary', title: '10. ملخص نتائج الاختبارات ونسب النجاح', category: 'أكاديمي' },
    { id: 'points_leaderboard', title: '11. تقرير ترتيب النقاط وتفاعل الطلاب', category: 'أكاديمي' },
    { id: 'certificates_issued', title: '12. تقرير الشهادات الصادرة وأكواد التحقق', category: 'أكاديمي' },
    { id: 'branch_comparative', title: '13. تقرير المقارنة بين أداء الفروع', category: 'إداري' },
    { id: 'devices_status', title: '14. تقرير أجهزة المعامل والحالة الفنية', category: 'تقني' },
    { id: 'interactive_sessions_log', title: '15. تقرير الجلسات التفاعلية والمسابقات', category: 'تقني' },
    { id: 'user_activity_audit', title: '16. سجل تدقيق العمليات الأمنية (Audit Log)', category: 'إداري' },
    { id: 'monthly_executive', title: '17. التقرير التنفيذي الشهري للإدارة العليا', category: 'إداري' },
    { id: 'midterm_readiness_radar', title: '18. رادار المتعثرين والاستعداد لنصف السنة', category: 'أكاديمي' },
    { id: 'exam_broadcast_reports', title: '19. تقارير الاختبارات وبثوث المجموعات', category: 'أكاديمي' }
  ];

  useEffect(() => {
    if (selectedReport === 'exam_broadcast_reports') {
      setIsLoading(false);
      return;
    }
    loadReport();
  }, [selectedReport, activeBranchId, refreshKey]);

  const loadReport = async () => {
    setIsLoading(true);
    try {
      const res = await api.getReportData(selectedReport, {
        branchId: activeBranchId !== 'all' ? activeBranchId : undefined
      });
      setReportData(res);
    } catch (err: any) {
      showToast(err.message || 'فشل جلب بيانات التقرير', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrint = () => {
    const reportInfo = reportCatalog.find(r => r.id === selectedReport);
    setPrintData({
      title: reportInfo?.title || 'تقرير مركز النجاح',
      type: 'report',
      data: {
        reportTitle: reportInfo?.title,
        data: reportData,
        branchName: branches.find(b => b.id === activeBranchId)?.name || 'المركز العام'
      }
    });
  };

  const buildWhatsAppLink = (item: any) => {
    const rawDigits = String(item.parentPhone || '').replace(/\D/g, '');
    if (rawDigits.length < 8) return '';
    const waDigits = rawDigits.startsWith('01') ? `2${rawDigits}` : rawDigits;
    const msg = `السلام عليكم ولي أمر الطالب/ة (${item.name}) - مركز النجاح للتدريب والاستشارات:\nملخص متابعة الاستعداد لاختبارات نصف السنة:\n• نسبة الحضور: ${item.attendanceRate}%\n• متوسط الاختبارات: ${item.examAvg}%\n• متوسط الواجبات: ${item.hwAvg}%\n• الحالة: ${item.statusLabel}${item.riskReasons?.length ? `\n• ملاحظات المتابعة: ${item.riskReasons.join('، ')}` : ''}\nنرجو المتابعة المشتركة لدعم مستوى الطالب.`;
    return `https://api.whatsapp.com/send?phone=${waDigits}&text=${encodeURIComponent(msg)}`;
  };

  const handleCopyMonthlyDigest = async (item: any) => {
    const digest = `📋 ملخص المتابعة الشهري — مركز النجاح\nالطالب: ${item.name} (${item.code})\nالدورة: ${item.courseName} | المجموعة: ${item.groupName}\nنسبة الحضور: ${item.attendanceRate}% (غياب: ${item.absences})\nمتوسط الاختبارات: ${item.examAvg}% | متوسط الواجبات: ${item.hwAvg}% (غير مسلّمة: ${item.missingHw})\nالتقييم العام: ${item.statusLabel}${item.riskReasons?.length ? `\nملاحظات: ${item.riskReasons.join('، ')}` : ''}`;
    try {
      await navigator.clipboard.writeText(digest);
      showToast(`تم نسخ ملخص المتابعة الشهري للطالب ${item.name}`, 'success');
    } catch {
      showToast('تعذر النسخ التلقائي للحافظة', 'error');
    }
  };

  const radarItems: any[] = Array.isArray(reportData?.radarItems) ? reportData.radarItems : [];
  const radarCourses = Array.from(new Map(radarItems.filter(i => i.courseId).map(i => [i.courseId, i.courseName])).entries());
  const radarGroups = Array.from(new Map(radarItems.filter(i => i.groupId && (radarCourseFilter === 'all' || i.courseId === radarCourseFilter)).map(i => [i.groupId, i.groupName])).entries());
  const filteredRadarItems = radarItems.filter((item) => {
    if (radarCourseFilter !== 'all' && item.courseId !== radarCourseFilter) return false;
    if (radarGroupFilter !== 'all' && item.groupId !== radarGroupFilter) return false;
    if (radarRiskFilter === 'followup' && (item.riskCount || 0) < 1) return false;
    if (radarRiskFilter === 'critical' && (item.riskCount || 0) < 2) return false;
    return true;
  });

  const examAnalytics = reportData?.examAnalytics || null;
  const examModules: any[] = Array.isArray(examAnalytics?.moduleSummaries) ? examAnalytics.moduleSummaries : [];
  const notSubmittedGroups: any[] = Array.isArray(examAnalytics?.notSubmittedByGroup) ? examAnalytics.notSubmittedByGroup : [];
  const hardestQuestions: any[] = Array.isArray(examAnalytics?.hardestQuestions) ? examAnalytics.hardestQuestions : [];
  const examFilterOptions = Array.from(
    new Map(
      (Array.isArray(examAnalytics?.examsSummary) ? examAnalytics.examsSummary : []).map((ex: any) => [ex.examId, ex.examTitle])
    ).entries()
  ) as Array<[string, string]>;
  const examGroupFilterOptions = Array.from(
    new Map(
      notSubmittedGroups
        .filter((g) => examReportExamFilter === 'all' || g.examId === examReportExamFilter)
        .map((g) => [g.groupId, g.groupName])
    ).entries()
  ) as Array<[string, string]>;
  const filteredNotSubmittedGroups = notSubmittedGroups.filter((g) => {
    if (examReportExamFilter !== 'all' && g.examId !== examReportExamFilter) return false;
    if (examReportGroupFilter !== 'all' && g.groupId !== examReportGroupFilter) return false;
    return true;
  });
  const filteredHardestQuestions = hardestQuestions.filter(
    (q) => examReportExamFilter === 'all' || q.examId === examReportExamFilter
  );

  const summaryLabels: Record<string, string> = {
    totalRevenue: 'إجمالي الإيرادات',
    totalExpenses: 'إجمالي المصروفات',
    netTreasury: 'صافي الخزينة',
    totalTrainerPayouts: 'مستحقات المدربين',
    totalEvaluated: 'إجمالي الطلاب المقيمين',
    atRiskCount: 'بحاجة لمتابعة عاجلة',
    needsFollowupCount: 'يحتاج متابعة',
    readyCount: 'مستعد لنصف السنة'
  };

  const currencySummaryKeys = new Set(['totalRevenue', 'totalExpenses', 'netTreasury', 'totalTrainerPayouts']);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 rounded-3xl shadow-xs">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-200 dark:border-amber-500/30">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <span>مركز التقارير الشاملة والتحليلات البيانية (19 تقريراً تفصيلياً)</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
            تقارير مالية، أكاديمية، إدارية، وتقنية + رادار المتعثرين مع دعم الطباعة والتصدير
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm shadow-md shadow-amber-500/20 active:scale-95 transition-all cursor-pointer border border-amber-400"
          >
            <Printer className="w-4 h-4 text-slate-950" />
            <span>طباعة التقرير الحالي</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Left 1 Col: Reports Catalog */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-xs space-y-2">
          <div className="px-2 py-1 mb-2 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-black text-xs text-slate-700 dark:text-slate-300">
              فهرس التقارير المتاحة
            </h3>
            <span className="text-[10px] text-slate-400 block mt-0.5">اختر التقرير لعرضه وتصديره</span>
          </div>

          <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
            {reportCatalog.map((r) => {
              const isSel = selectedReport === r.id;
              return (
                <button
                  key={r.id}
                  onClick={() => setSelectedReport(r.id)}
                  className={`w-full text-right p-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer border ${
                    isSel
                      ? 'bg-amber-500 text-slate-950 font-black shadow-md border-amber-400 shadow-amber-500/10'
                      : 'bg-slate-50/70 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200/70 dark:border-slate-800'
                  }`}
                >
                  <span className="truncate">{r.title}</span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-md font-black mr-1 shrink-0 ${
                      isSel
                        ? 'bg-slate-950 text-amber-300'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {r.category}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 3 Cols: Active Report View */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="font-black text-lg text-slate-900 dark:text-white">
                {reportCatalog.find((r) => r.id === selectedReport)?.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium tabular-nums">
                تاريخ الاستخراج: {new Date().toLocaleDateString('ar-EG')} - الفرع:{' '}
                {branches.find((b) => b.id === activeBranchId)?.name || 'جميع الفروع'}
              </p>
            </div>

            <span className="bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-xs font-black px-3.5 py-1.5 rounded-lg self-start sm:self-auto flex items-center gap-1.5 shadow-xs">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>بيانات محدثة</span>
            </span>
          </div>

          {selectedReport === 'exam_broadcast_reports' ? (
            <ExamBroadcastReportsPanel />
          ) : isLoading ? (
            <div className="py-20 text-center text-slate-500 dark:text-slate-400 font-bold text-sm">
              <div className="w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              جاري تجميع وحساب بيانات التقرير...
            </div>
          ) : reportData ? (
            <div className="space-y-4">
              {/* Summary KPIs */}
              {reportData.summary && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {Object.entries(reportData.summary).map(([key, val]: any, i) => (
                    <div key={i} className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1 font-bold">
                        {summaryLabels[key] || key}
                      </span>
                      <span className="font-black text-xl font-mono tabular-nums text-slate-900 dark:text-amber-400">
                        {typeof val === 'number'
                          ? val.toLocaleString() + (currencySummaryKeys.has(key) ? ' ج.م' : '')
                          : val}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Exams Analytics Panel: Unified Module Time/Attempts, Not-Submitted By Group, Hardest Questions */}
              {selectedReport === 'exams_results_summary' && examAnalytics && (
                <div className="space-y-4">
                  {/* 1. Unified Duration & Attempts Per Module */}
                  {examModules.length > 0 && (
                    <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <div>
                          <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                            توحيد الزمن وعدد المحاولات لكل موديول / دورة
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            متوسط زمن الحل الفعلي مقارنة بالمدة المحددة وعدد المحاولات لكل متدرب
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {examModules.map((mod, idx) => (
                          <div
                            key={`${mod.moduleName}-${idx}`}
                            className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-black text-xs text-slate-900 dark:text-white truncate">
                                {mod.moduleName}
                              </span>
                              <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 shrink-0">
                                نجاح {mod.passRate}%
                              </span>
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 dark:bg-slate-950 rounded-xl p-2 border border-slate-100 dark:border-slate-800 tabular-nums">
                              <div>
                                <span className="text-[10px] text-slate-500 block">متوسط الزمن</span>
                                <span className="text-xs font-black text-slate-900 dark:text-white">{mod.avgDurationLabel}</span>
                                <span className="text-[9px] text-slate-400 block">
                                  المحدد: {mod.unifiedDurationMin > 0 ? `${mod.unifiedDurationMin} د` : 'مفتوح'}
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 block">المحاولات</span>
                                <span className="text-xs font-black text-slate-900 dark:text-white">{mod.totalAttempts}</span>
                                <span className="text-[9px] text-slate-400 block">
                                  المسموح: {mod.unifiedMaxAttempts}
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 block">متوسط/طالب</span>
                                <span className="text-xs font-black text-slate-900 dark:text-white">{mod.avgAttemptsPerStudent}</span>
                                <span className="text-[9px] text-slate-400 block">
                                  {mod.examsCount} اختبار
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 2. Not Submitted Yet Per Group */}
                  <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <div>
                          <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                            كشف "لم يختبروا بعد" لكل مجموعة
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            الطلاب النشطون المسجلون بالمجموعة ولم يقوموا بتسليم الاختبار حتى الآن
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={examReportExamFilter}
                          onChange={(e) => {
                            setExamReportExamFilter(e.target.value);
                            setExamReportGroupFilter('all');
                          }}
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                        >
                          <option value="all">كل الاختبارات</option>
                          {examFilterOptions.map(([id, title]) => (
                            <option key={id} value={id}>{title}</option>
                          ))}
                        </select>
                        <select
                          value={examReportGroupFilter}
                          onChange={(e) => setExamReportGroupFilter(e.target.value)}
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                        >
                          <option value="all">كل المجموعات</option>
                          {examGroupFilterOptions.map(([id, name]) => (
                            <option key={id} value={id}>{name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {filteredNotSubmittedGroups.length === 0 ? (
                      <div className="p-5 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        جميع الطلاب المستهدفين في هذا النطاق أتموا الاختبار بنجاح ✅
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[340px] overflow-y-auto pr-1">
                        {filteredNotSubmittedGroups.map((grp, gIdx) => (
                          <div
                            key={`${grp.examId}-${grp.groupId}-${gIdx}`}
                            className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-500/30 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-black text-xs text-slate-900 dark:text-white truncate">
                                  {grp.groupName}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                  {grp.examTitle}
                                </p>
                              </div>
                              <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300 shrink-0 tabular-nums">
                                لم يختبر: {grp.notSubmittedCount} / {grp.eligibleCount}
                              </span>
                            </div>
                            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-40 overflow-y-auto text-[11px]">
                              {(grp.students || []).map((stu: any, sIdx: number) => (
                                <div key={`${stu.id}-${sIdx}`} className="py-1.5 flex items-center justify-between gap-2">
                                  <div className="min-w-0 truncate">
                                    <span className="font-bold text-slate-800 dark:text-slate-200">{stu.name}</span>
                                    <span className="text-[10px] font-mono text-slate-400 mr-1.5">({stu.code})</span>
                                  </div>
                                  {stu.phone && (
                                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                                      {stu.phone}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 3. Hardest Questions Analysis */}
                  <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      <div>
                        <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                          تحليل الأسئلة الأكثر خطأً
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          الأسئلة التي سجلت أعلى نسبة إجابات خاطئة للمساعدة في المراجعة داخل المعمل
                        </p>
                      </div>
                    </div>

                    {filteredHardestQuestions.length === 0 ? (
                      <div className="p-5 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-500">
                        لا توجد إجابات خاطئة مسجلة كافية للتحليل في هذا النطاق حتى الآن.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                        {filteredHardestQuestions.map((q, qIdx) => (
                          <div
                            key={`${q.questionId}-${qIdx}`}
                            className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 dark:text-white leading-relaxed">
                                  {qIdx + 1}. {q.questionText}
                                </p>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                  {q.examTitle} • {q.courseName}
                                </span>
                              </div>
                              <span className="text-[11px] font-black px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300 shrink-0 tabular-nums">
                                خطأ {q.errorRate}% ({q.wrongCount}/{q.attempts})
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  q.errorRate >= 65 ? 'bg-rose-500' : q.errorRate >= 40 ? 'bg-amber-500' : 'bg-indigo-500'
                                }`}
                                style={{ width: `${Math.min(100, Math.max(5, q.errorRate))}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Interactive Midterm Readiness Radar Panel */}
              {selectedReport === 'midterm_readiness_radar' && radarItems.length > 0 && (
                <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <div>
                        <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                          المتابعة الفردية السريعة وإشعار ولي الأمر
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          تصفية حسب الدورة والمجموعة وإرسال تنبيه واتساب أو نسخ الملخص الشهري بضغطة واحدة
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={radarCourseFilter}
                        onChange={(e) => {
                          setRadarCourseFilter(e.target.value);
                          setRadarGroupFilter('all');
                        }}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                      >
                        <option value="all">كل الدورات</option>
                        {radarCourses.map(([id, name]) => (
                          <option key={id} value={id}>{name}</option>
                        ))}
                      </select>

                      <select
                        value={radarGroupFilter}
                        onChange={(e) => setRadarGroupFilter(e.target.value)}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                      >
                        <option value="all">كل المجموعات</option>
                        {radarGroups.map(([id, name]) => (
                          <option key={id} value={id}>{name}</option>
                        ))}
                      </select>

                      <select
                        value={radarRiskFilter}
                        onChange={(e) => setRadarRiskFilter(e.target.value as any)}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                      >
                        <option value="followup">يحتاج متابعة فقط</option>
                        <option value="critical">حالات حرجة فقط</option>
                        <option value="all">جميع الطلاب</option>
                      </select>
                    </div>
                  </div>

                  {filteredRadarItems.length === 0 ? (
                    <div className="p-6 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-500">
                      لا يوجد طلاب مطابقون لمعايير التصفية الحالية.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                      {filteredRadarItems.map((item) => {
                        const waUrl = buildWhatsAppLink(item);
                        const isCritical = (item.riskCount || 0) >= 2;
                        const isWarn = (item.riskCount || 0) === 1;
                        return (
                          <div
                            key={item.traineeId}
                            className={`p-3.5 rounded-2xl border bg-white dark:bg-slate-900 flex flex-col justify-between gap-2.5 ${
                              isCritical
                                ? 'border-rose-300 dark:border-rose-500/40'
                                : isWarn
                                ? 'border-amber-300 dark:border-amber-500/40'
                                : 'border-emerald-200 dark:border-emerald-500/30'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-black text-xs text-slate-900 dark:text-white truncate">
                                    {item.name}
                                  </span>
                                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                                    ({item.code})
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                  {item.courseName} — {item.groupName}
                                </p>
                              </div>
                              <span
                                className={`text-[10px] font-black px-2 py-0.5 rounded-md shrink-0 ${
                                  isCritical
                                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
                                    : isWarn
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                                }`}
                              >
                                {item.statusLabel}
                              </span>
                            </div>

                            <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 dark:bg-slate-950 rounded-xl p-2 border border-slate-100 dark:border-slate-800 tabular-nums">
                              <div>
                                <span className="text-[10px] text-slate-500 block">الحضور</span>
                                <span className="text-xs font-black text-slate-900 dark:text-white">{item.attendanceRate}%</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 block">الاختبارات</span>
                                <span className="text-xs font-black text-slate-900 dark:text-white">{item.examAvg}%</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 block">الواجبات</span>
                                <span className="text-xs font-black text-slate-900 dark:text-white">{item.hwAvg}%</span>
                              </div>
                            </div>

                            {Array.isArray(item.riskReasons) && item.riskReasons.length > 0 && (
                              <p className="text-[11px] text-rose-700 dark:text-rose-300 font-medium">
                                • {item.riskReasons.join(' · ')}
                              </p>
                            )}

                            <div className="flex items-center gap-2 pt-1">
                              {waUrl ? (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex-1 py-1.5 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                  <span>تنبيه ولي الأمر واتساب</span>
                                </a>
                              ) : (
                                <span className="flex-1 py-1.5 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 text-[11px] font-bold text-center">
                                  رقم ولي الأمر غير مسجل
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => handleCopyMonthlyDigest(item)}
                                className="py-1.5 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                title="نسخ ملخص المتابعة الشهري"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                <span>نسخ الملخص</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Data Table */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-black border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      {reportData.columns?.map((col: string, idx: number) => (
                        <th key={idx} className="p-3.5 whitespace-nowrap">
                          {col}
                        </th>
                      )) || (
                        <>
                          <th className="p-3.5">البيان</th>
                          <th className="p-3.5">القيمة</th>
                          <th className="p-3.5">التاريخ</th>
                          <th className="p-3.5">الملاحظات</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900">
                    {reportData.rows && reportData.rows.length > 0 ? (
                      reportData.rows.map((row: any, rIdx: number) => (
                        <tr key={rIdx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                          {Array.isArray(row) ? (
                            row.map((cell: any, cIdx: number) => (
                              <td key={cIdx} className="p-3.5 font-mono tabular-nums whitespace-nowrap">
                                {cell}
                              </td>
                            ))
                          ) : (
                            <>
                              <td className="p-3.5 font-bold text-slate-900 dark:text-white">{row.title || row.name || '-'}</td>
                              <td className="p-3.5 font-mono tabular-nums font-black text-amber-600 dark:text-amber-400">{row.value || row.amount || '-'}</td>
                              <td className="p-3.5 font-mono tabular-nums text-slate-500 dark:text-slate-400">{row.date || '-'}</td>
                              <td className="p-3.5 text-slate-600 dark:text-slate-400">{row.notes || '-'}</td>
                            </>
                          )}
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={reportData.columns?.length || 4} className="p-10 text-center text-slate-500 dark:text-slate-400 font-bold">
                          سجلات التقرير جاهزة ومكتملة.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="py-20 text-center text-slate-500 dark:text-slate-400 font-bold">لا توجد بيانات متاحة لهذا التقرير حالياً.</div>
          )}
        </div>
      </div>
    </div>
  );
};
