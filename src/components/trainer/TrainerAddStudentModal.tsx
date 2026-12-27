import React, { useState, useEffect, useRef } from 'react';
import { X, UserPlus, CheckCircle, Copy, Phone, Users, Sparkles, RefreshCw, AlertCircle } from 'lucide-react';
import { Trainer, Group, Trainee } from '../../types';
import { buildStructuredGroupOptgroups } from '../../utils/groupHierarchy';

interface TrainerAddStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  trainer: Trainer;
  groups: Group[];
  defaultGroupId?: string;
  onStudentAdded: (trainee: Trainee) => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const getTrainerAuthHeaders = (): Record<string, string> => {
  const token =
    typeof window !== 'undefined'
      ? sessionStorage.getItem('nagah_trainer_portal_token') ||
        localStorage.getItem('nagah_trainer_portal_token') ||
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token')
      : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

export const TrainerAddStudentModal: React.FC<TrainerAddStudentModalProps> = ({
  isOpen,
  onClose,
  trainer,
  groups,
  defaultGroupId,
  onStudentAdded,
  onShowToast
}) => {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [groupId, setGroupId] = useState<string>(defaultGroupId || groups[0]?.id || '');
  const [grade, setGrade] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<{ trainee: Trainee; code: string } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setGroupId(defaultGroupId || groups[0]?.id || '');
      setFullName('');
      setPhone('');
      setParentPhone('');
      setGrade('');
      setGender('male');
      setNotes('');
      setError(null);
      setCreatedResult(null);
      setCopiedCode(false);
    } else if (isOpen && !groupId && (defaultGroupId || groups[0]?.id)) {
      setGroupId(defaultGroupId || groups[0]?.id || '');
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, defaultGroupId, groups, groupId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError('يرجى كتابة اسم الطالب ثلاثياً أو رباعياً');
      return;
    }
    if (!groupId) {
      setError('يرجى اختيار المجموعة المخصصة للطالب');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/trainer-portal/add-student', {
        method: 'POST',
        headers: getTrainerAuthHeaders(),
        body: JSON.stringify({
          trainerId: trainer.id,
          fullName: fullName.trim(),
          phone: phone.trim(),
          parentPhone: parentPhone.trim() || phone.trim(),
          groupId,
          grade: grade.trim(),
          gender,
          notes: notes.trim()
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'تعذر تسجيل الطالب');
        return;
      }

      setCreatedResult({ trainee: data.trainee, code: data.code });
      onShowToast?.(`تم إضافة الطالب "${fullName.trim()}" وإصدار كوده (${data.code}) بنجاح ✅`, 'success');
      onStudentAdded(data.trainee);
    } catch (err: any) {
      setError(err?.message || 'حدث خطأ أثناء الاتصال بالخادم');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCode = () => {
    if (!createdResult?.code) return;
    navigator.clipboard.writeText(createdResult.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
    onShowToast?.(`تم نسخ كود الطالب (${createdResult.code}) 📋`, 'info');
  };

  const selectedGroupObj = groups.find(g => g.id === groupId);

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-fadeIn">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
              <UserPlus className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-black">إضافة طالب جديد لمجموعاتك</h3>
              <p className="text-[11px] text-indigo-100">
                يُثبّت الطالب تلقائياً باسمك ({trainer.name}) ويصدر له كود منصة رسمي فوري
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 max-h-[82vh] overflow-y-auto custom-scrollbar">
          {createdResult ? (
            <div className="space-y-5 text-center py-2">
              <div className="w-16 h-16 rounded-3xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center justify-center mx-auto">
                <CheckCircle className="w-9 h-9" />
              </div>
              <div>
                <h4 className="text-lg font-black text-slate-900 dark:text-white">
                  تم تسجيل الطالب وإضافته للمجموعة بنجاح! 🎉
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  تم تثبيت الطالب <strong>{createdResult.trainee.fullName}</strong> في{' '}
                  <strong>{selectedGroupObj?.name || createdResult.trainee.groupName}</strong> ضمن طلاب المدرب {trainer.name}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border-2 border-dashed border-emerald-500/50 space-y-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                  كود دخول المتدرب الرسمي على المنصة
                </span>
                <div className="flex items-center justify-center gap-3">
                  <span className="text-2xl font-black font-mono tracking-wider text-emerald-600 dark:text-emerald-400">
                    {createdResult.code}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedCode ? 'تم النسخ!' : 'نسخ الكود'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  يمكن للطالب الدخول فوراً لبوابة المتدرب والاختبارات التفاعلية باستخدام هذا الكود
                </p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreatedResult(null);
                    setFullName('');
                    setPhone('');
                    setParentPhone('');
                    setNotes('');
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs cursor-pointer"
                >
                  + إضافة طالب آخر
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
                >
                  إغلاق
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {groups.length === 0 ? (
                <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs font-bold text-center">
                  لا توجد مجموعات مخصصة لك حالياً. تواصل مع الإدارة لتخصيص مجموعة أولاً.
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-black text-slate-700 dark:text-slate-300 mb-1.5">
                      اسم الطالب بالكامل *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="مثال: أحمد محمد محمود"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-700 dark:text-slate-300 mb-1.5">
                      المجموعة التدريبية (من مجموعاتك المخصصة) *
                    </label>
                    <div className="relative">
                      <Users className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                      <select
                        required
                        value={groupId}
                        onChange={(e) => setGroupId(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pr-10 pl-3 py-2.5 text-xs font-black text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                      >
                        {buildStructuredGroupOptgroups(groups).map((sec) => (
                          <optgroup key={sec.key} label={`── ${sec.label} ──`}>
                            {sec.groups.map((g) => (
                              <option key={g.id} value={g.id}>
                                {g.name} ({g.days?.join(' - ') || 'مجموعة تدريبية'})
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        رقم هاتف الطالب / الواتساب
                      </label>
                      <div className="relative">
                        <Phone className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3" />
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="01xxxxxxxxx"
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pr-9 pl-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        رقم هاتف ولي الأمر
                      </label>
                      <div className="relative">
                        <Phone className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3" />
                        <input
                          type="tel"
                          value={parentPhone}
                          onChange={(e) => setParentPhone(e.target.value)}
                          placeholder="01xxxxxxxxx"
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pr-9 pl-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        المرحلة الدراسية (اختياري)
                      </label>
                      <input
                        type="text"
                        value={grade}
                        onChange={(e) => setGrade(e.target.value)}
                        placeholder="مثال: السادس الابتدائي"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        النوع
                      </label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value as 'male' | 'female')}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                      >
                        <option value="male">طالب (ذكر)</option>
                        <option value="female">طالبة (أنثى)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      ملاحظات إضافية (اختياري)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="أي ملاحظات تخص مستوى الطالب أو التواصل..."
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 flex items-center gap-2 text-[11px] text-indigo-800 dark:text-indigo-200 font-bold">
                    <Sparkles className="w-4 h-4 shrink-0 text-indigo-500" />
                    <span>سيتم توليد كود طالب جديد آلياً وإضافته فوراً للمنصة باسمك وبنفس المجموعة المحددة.</span>
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-black text-xs shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>جاري التسجيل وإصدار الكود...</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-4 h-4" />
                          <span>تسجيل الطالب وإصدار الكود 🎓</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
