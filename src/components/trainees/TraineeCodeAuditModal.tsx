import React from 'react';
import { Sparkles, X, Zap } from 'lucide-react';

interface TraineeCodeAuditModalProps {
  isOpen: boolean;
  loading: boolean;
  applying: boolean;
  auditData: {
    totalTrainees: number;
    validCount: number;
    changesCount: number;
    itemsToFix: Array<{
      id?: string;
      fullName: string;
      grade?: string;
      currentCode: string;
      proposedCode: string;
      reason?: string;
    }>;
  } | null;
  onClose: () => void;
  onApplyFix: () => void;
}

export const TraineeCodeAuditModal: React.FC<TraineeCodeAuditModalProps> = ({
  isOpen,
  loading,
  applying,
  auditData,
  onClose,
  onApplyFix
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-md overflow-hidden">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100 animate-in fade-in zoom-in-95">
        <div className="shrink-0 p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/90">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 font-bold">
              🏷️
            </div>
            <div>
              <h3 className="font-black text-sm text-slate-900 dark:text-slate-100">
                فحص وتدقيق أكواد الطلاب حسب المراحل الدراسية
              </h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                التحقق من مطابقة بادئة الكود (A=الرابع، B=الخامس، C=السادس، D=الأول الإعدادي...) وترتيب التسلسل تلقائياً
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <Sparkles className="w-8 h-8 text-amber-500 animate-spin mx-auto" />
              <p className="font-bold text-slate-700 dark:text-slate-300 text-sm">جاري فحص وتدقيق أكواد جميع الطلاب في قاعدة البيانات...</p>
              <p className="text-[10px] text-slate-500">يتم فحص مطابقة الصفوف والمراحل وتكرارات وتداخلات البادئات</p>
            </div>
          ) : auditData ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-200 dark:border-slate-800 text-center">
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">إجمالي الطلاب المفحوصين</p>
                  <p className="text-xl font-black text-slate-900 dark:text-slate-100 mt-1 font-mono">{auditData.totalTrainees}</p>
                </div>
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-500/30 text-center">
                  <p className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold">أكواد مطابقة ومضبوطة</p>
                  <p className="text-xl font-black text-emerald-700 dark:text-emerald-300 mt-1 font-mono">{auditData.validCount}</p>
                </div>
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-2xl border border-amber-200 dark:border-amber-500/30 text-center">
                  <p className="text-[10px] text-amber-700 dark:text-amber-400 font-bold">بحاجة لتحديث وتصحيح</p>
                  <p className="text-xl font-black text-amber-700 dark:text-amber-300 mt-1 font-mono">{auditData.changesCount}</p>
                </div>
              </div>

              {auditData.itemsToFix.length === 0 ? (
                <div className="p-6 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl text-center space-y-2">
                  <div className="text-3xl">🎉</div>
                  <p className="font-black text-emerald-750 dark:text-emerald-300 text-sm">جميع أكواد الطلاب متطابقة تماماً وموزعة بالتسلسل الصحيح حسب مراحلهم الدراسية!</p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">لا يوجد أي تعارض أو كود يحمل بادئة مرحلة غير مطابقة لصف الطالب.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-2xl flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-[11px] text-amber-800 dark:text-amber-200">
                      تم العثور على <strong>{auditData.itemsToFix.length}</strong> طالب أكوادهم السابقة كانت غير مطابقة لصفهم الدراسي الحالي أو متداخلة. يمكنك مراجعة الكود المقترح واعتماده بضغطة زر.
                    </p>
                  </div>

                  <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs bg-white dark:bg-slate-950/40">
                    <table className="w-full text-right text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                        <tr>
                          <th className="p-2.5 font-bold">اسم الطالب</th>
                          <th className="p-2.5 font-bold">الصف الدراسي</th>
                          <th className="p-2.5 font-bold">الكود الحالي</th>
                          <th className="p-2.5 font-bold">الكود المصحح الجديد</th>
                          <th className="p-2.5 font-bold">ملاحظات التدقيق</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                        {auditData.itemsToFix.map((item, idx) => (
                          <tr key={item.id || idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                            <td className="p-2.5 font-bold text-slate-900 dark:text-slate-200">
                              {item.fullName}
                            </td>
                            <td className="p-2.5 text-slate-700 dark:text-slate-300">
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px]">
                                {item.grade || 'غير محدد'}
                              </span>
                            </td>
                            <td className="p-2.5 font-mono font-bold text-rose-600 dark:text-rose-400 line-through">
                              {item.currentCode}
                            </td>
                            <td className="p-2.5 font-mono font-black text-emerald-700 dark:text-emerald-400">
                              <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/40">
                                {item.proposedCode}
                              </span>
                            </td>
                            <td className="p-2.5 text-[10px] text-slate-500 dark:text-slate-400">
                              {item.reason}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-all cursor-pointer"
          >
            إغلاق
          </button>

          {auditData && auditData.itemsToFix.length > 0 && (
            <button
              type="button"
              onClick={onApplyFix}
              disabled={applying}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs shadow-lg shadow-emerald-600/30 transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {applying ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" />
                  <span>جاري تحديث وتصحيح الأكواد في السحابة...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-amber-300" />
                  <span>اعتماد وتصحيح جميع الأكواد ({auditData.itemsToFix.length}) فوراً ⚡</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
