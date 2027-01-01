import React, { useState, useEffect, useCallback } from 'react';
import {
  FileSpreadsheet,
  Printer,
  Copy,
  Trash2,
  ChevronDown,
  ChevronUp,
  Users,
  Award,
  Calendar,
  Share2,
  Search,
  RefreshCw,
  Image as ImageIcon,
  MessageCircle
} from 'lucide-react';
import { api } from '../services/api';
import { useCenter } from '../context/CenterContext';

export interface ExamBroadcastReportItem {
  id: string;
  examId: string;
  examTitle: string;
  courseId?: string;
  courseName?: string;
  groupId?: string;
  groupName?: string;
  channel: string;
  channelLabel?: string;
  note?: string;
  createdAt: string;
  createdBy?: string;
  totalMarks: number;
  passingMarks: number;
  attendeesCount: number;
  passedCount: number;
  passRate: number;
  avgScore: number;
  topScore: number;
  rows: Array<{
    rank: number;
    traineeId: string;
    traineeCode: string;
    traineeName: string;
    score: number;
    totalMarks: number;
    percentage: number;
    passed: boolean;
  }>;
  shareText?: string;
}

interface ExamBroadcastReportsPanelProps {
  examIdFilter?: string;
  examOptions?: Array<{ id: string; title: string }>;
}

export const ExamBroadcastReportsPanel: React.FC<ExamBroadcastReportsPanelProps> = ({
  examIdFilter,
  examOptions = []
}) => {
  const { showToast, settings, setPrintData } = useCenter();
  const [reports, setReports] = useState<ExamBroadcastReportItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedExamFilter, setSelectedExamFilter] = useState(examIdFilter || 'all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setIsLoading(true);
    try {
      const targetId = selectedExamFilter && selectedExamFilter !== 'all' ? selectedExamFilter : undefined;
      const res = await api.getExamBroadcastReports(targetId);
      const list = Array.isArray(res?.reports) ? res.reports : [];
      setReports(list);
      if (list.length > 0 && !expandedId) {
        setExpandedId(list[0].id);
      }
    } catch (err: any) {
      showToast(err?.message || 'تعذر جلب سجل تقارير البث', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [selectedExamFilter, showToast]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  useEffect(() => {
    if (examIdFilter) setSelectedExamFilter(examIdFilter);
  }, [examIdFilter]);

  const buildShareText = (rep: ExamBroadcastReportItem) => {
    if (rep.shareText && rep.shareText.trim()) return rep.shareText;
    const lines: string[] = [
      `📊 *تقرير اختبار: ${rep.examTitle}*`,
      `🏛️ *${settings?.centerName || 'مركز النجاح للتدريب والاستشارات'}*`,
      `👥 *المجموعة:* ${rep.groupName || 'كل المجموعات'} | *الدورة:* ${rep.courseName || ''}`,
      `🕒 *وقت التقرير:* ${new Date(rep.createdAt).toLocaleString('ar-EG')}`,
      `━━━━━━━━━━━━━━━━━━━━━`
    ];
    (rep.rows || []).forEach((r, idx) => {
      const badge = r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : r.passed ? '✅' : '⚠️';
      lines.push(`${r.rank || idx + 1}. ${badge} *${r.traineeName}* — ${r.score}/${r.totalMarks} (${r.percentage}%)`);
    });
    lines.push(`━━━━━━━━━━━━━━━━━━━━━`);
    lines.push(`المتقدمون: ${rep.attendeesCount} | نسبة النجاح: ${rep.passRate}% | المتوسط: ${rep.avgScore}/${rep.totalMarks} | أعلى درجة: ${rep.topScore}/${rep.totalMarks}`);
    return lines.join('\n');
  };

  const handleCopy = async (rep: ExamBroadcastReportItem) => {
    try {
      await navigator.clipboard.writeText(buildShareText(rep));
      showToast('تم نسخ التقرير جاهزاً للإرسال على جروب الواتساب', 'success');
    } catch {
      showToast('تعذر النسخ التلقائي للحافظة', 'error');
    }
  };

  const handlePrint = (rep: ExamBroadcastReportItem) => {
    setPrintData({
      title: `تقرير اختبار: ${rep.examTitle} (${rep.groupName || 'عام'})`,
      type: 'report',
      data: {
        reportTitle: `تقرير بث اختبار — ${rep.examTitle}`,
        branchName: rep.groupName || 'كل المجموعات',
        data: {
          summary: {
            'المتقدمون': rep.attendeesCount,
            'الناجحون': rep.passedCount,
            'نسبة النجاح': `${rep.passRate}%`,
            'متوسط الدرجات': `${rep.avgScore} / ${rep.totalMarks}`
          },
          rows: (rep.rows || []).map((r) => ({
            'الترتيب': r.rank,
            'الكود': r.traineeCode,
            'اسم الطالب': r.traineeName,
            'الدرجة': `${r.score} / ${r.totalMarks}`,
            'النسبة': `${r.percentage}%`,
            'الحالة': r.passed ? 'ناجح' : 'يحتاج متابعة'
          }))
        }
      }
    });
  };

  const handleDelete = async (reportId: string) => {
    setDeletingId(reportId);
    try {
      await api.deleteExamBroadcastReport(reportId);
      setReports((prev) => prev.filter((r) => r.id !== reportId));
      setConfirmDeleteId(null);
      showToast('تم حذف نسخة التقرير من السجل', 'success');
    } catch (err: any) {
      showToast(err?.message || 'تعذر حذف التقرير', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const uniqueExams =
    examOptions.length > 0
      ? examOptions
      : Array.from(new Map(reports.map((r) => [r.examId, { id: r.examId, title: r.examTitle }])).values());

  const filtered = reports.filter((r) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.trim().toLowerCase();
    return (
      String(r.examTitle || '').toLowerCase().includes(q) ||
      String(r.groupName || '').toLowerCase().includes(q) ||
      String(r.courseName || '').toLowerCase().includes(q) ||
      (r.rows || []).some((row) => String(row.traineeName || '').toLowerCase().includes(q) || String(row.traineeCode || '').toLowerCase().includes(q))
    );
  });

  const renderChannelBadge = (channel: string, label?: string) => {
    if (channel === 'poster') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[11px] font-bold">
          <ImageIcon className="w-3 h-3" />
          {label || 'بوستر شرف'}
        </span>
      );
    }
    if (channel === 'print') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px] font-bold">
          <Printer className="w-3 h-3" />
          {label || 'نسخة مطبوعة'}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold">
        <MessageCircle className="w-3 h-3" />
        {label || 'بث واتساب'}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* Clean Filter & Action Bar */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-3 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="بحث بالاختبار أو المجموعة أو اسم الطالب..."
              className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {uniqueExams.length > 0 && (
            <select
              value={selectedExamFilter}
              onChange={(e) => setSelectedExamFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">جميع الاختبارات ({reports.length})</option>
              {uniqueExams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title}
                </option>
              ))}
            </select>
          )}
        </div>

        <button
          type="button"
          onClick={loadReports}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>تحديث السجل</span>
        </button>
      </div>

      {/* Reports List */}
      {isLoading ? (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-12 text-center">
          <div className="w-7 h-7 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">جاري تحميل سجل تقارير البث...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-12 text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Share2 className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">لا توجد تقارير بث محفوظة بعد</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            في كل مرة تضغط فيها على «تقرير الاختبار» ثم تبث الدرجات أو البوستر أو تحفظ نسخة، يتم تسجيلها هنا كتقرير مستقل بتاريخه ووقته.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((rep) => {
            const isExpanded = expandedId === rep.id;
            const dateLabel = new Date(rep.createdAt).toLocaleString('ar-EG', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            });
            return (
              <div
                key={rep.id}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-xs"
              >
                <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <h4 className="font-black text-sm text-slate-900 dark:text-white truncate">{rep.examTitle}</h4>
                      {renderChannelBadge(rep.channel, rep.channelLabel)}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-slate-500 dark:text-slate-400 font-medium">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {rep.groupName || 'كل المجموعات'}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="w-3.5 h-3.5" />
                        {dateLabel}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums font-bold text-slate-700 dark:text-slate-200">
                        <Award className="w-3.5 h-3.5 text-emerald-600" />
                        {rep.attendeesCount} طالب • نجاح {rep.passRate}% • متوسط {rep.avgScore}/{rep.totalMarks}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(rep)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>نسخ للواتساب</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePrint(rep)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 text-xs font-bold cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>طباعة</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : rep.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer"
                    >
                      <span>{isExpanded ? 'إخفاء الدرجات' : 'عرض الدرجات'}</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {confirmDeleteId === rep.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={deletingId === rep.id}
                          onClick={() => handleDelete(rep.id)}
                          className="px-2 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                        >
                          تأكيد الحذف
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-[11px] font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(rep.id)}
                        title="حذف نسخة التقرير"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 p-3 sm:p-4">
                    {(rep.rows || []).length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-3">لم تُسجَّل درجات طلاب ضمن هذه النسخة.</p>
                    ) : (
                      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                        <table className="w-full text-xs text-right">
                          <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold">
                            <tr>
                              <th className="px-3 py-2">#</th>
                              <th className="px-3 py-2">الكود</th>
                              <th className="px-3 py-2">اسم الطالب</th>
                              <th className="px-3 py-2">الدرجة</th>
                              <th className="px-3 py-2">النسبة</th>
                              <th className="px-3 py-2">الحالة</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {rep.rows.map((row, idx) => (
                              <tr key={`${rep.id}-${row.traineeId || idx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                <td className="px-3 py-2 font-black tabular-nums">{row.rank || idx + 1}</td>
                                <td className="px-3 py-2 font-mono text-slate-500">{row.traineeCode || '-'}</td>
                                <td className="px-3 py-2 font-bold text-slate-900 dark:text-slate-100">{row.traineeName}</td>
                                <td className="px-3 py-2 font-black tabular-nums">{row.score} / {row.totalMarks}</td>
                                <td className="px-3 py-2 font-bold tabular-nums">{row.percentage}%</td>
                                <td className="px-3 py-2">
                                  <span
                                    className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-bold ${
                                      row.passed
                                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                                        : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                                    }`}
                                  >
                                    {row.passed ? 'ناجح' : 'يحتاج متابعة'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
