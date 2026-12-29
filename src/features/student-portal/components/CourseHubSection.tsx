import React, { useState } from 'react';
import { 
  BookOpen, 
  FileText, 
  Download, 
  Video, 
  Code, 
  FileCode2, 
  ExternalLink, 
  CheckCircle2, 
  Clock, 
  UploadCloud, 
  Sparkles, 
  ChevronRight, 
  Calendar, 
  Layers,
  Building2,
  Check,
  Send,
  X,
  Play
} from 'lucide-react';
import { EnrolledCourseItem, StudentAssignment, CourseLectureResource } from '../types/studentPortalTypes';
import { MOCK_ENROLLED_COURSES, MOCK_ASSIGNMENTS } from '../data/mockStudentPortalData';
import { useToast } from '../../../core/notifications/ToastContext';

interface CourseHubSectionProps {
  studentName: string;
  studentCode: string;
  onOpenAiHomeworkModal?: (hwTitle: string) => void;
}

export const CourseHubSection: React.FC<CourseHubSectionProps> = ({
  studentName,
  studentCode,
  onOpenAiHomeworkModal
}) => {
  const { showToast, celebrate } = useToast();
  const [courses] = useState<EnrolledCourseItem[]>(MOCK_ENROLLED_COURSES);
  const [assignments, setAssignments] = useState<StudentAssignment[]>(MOCK_ASSIGNMENTS);
  const [selectedCourse, setSelectedCourse] = useState<EnrolledCourseItem>(courses[0]);
  const [activeTab, setActiveTab] = useState<'COURSES_RESOURCES' | 'ASSIGNMENTS'>('COURSES_RESOURCES');

  // Manual solution submit modal state
  const [submittingHw, setSubmittingHw] = useState<StudentAssignment | null>(null);
  const [solutionFile, setSolutionFile] = useState<string>('');
  const [solutionLink, setSolutionLink] = useState<string>('');
  const [solutionNotes, setSolutionNotes] = useState<string>('');

  const handleDownloadResource = (res: CourseLectureResource) => {
    showToast(`📥 جاري تحميل "${res.titleArabic}"...`, 'info');
  };

  const handleManualSubmitSolution = (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittingHw) return;
    if (!solutionFile && !solutionLink) {
      showToast('يرجى اختيار ملف الحل أو إدخال رابط المشروع', 'error');
      return;
    }

    setAssignments(prev => prev.map(hw => {
      if (hw.id === submittingHw.id) {
        return {
          ...hw,
          status: 'SUBMITTED',
          submittedAt: 'الآن',
          submittedFileOrLink: solutionFile || solutionLink,
          studentNotes: solutionNotes
        };
      }
      return hw;
    }));

    setSubmittingHw(null);
    setSolutionFile('');
    setSolutionLink('');
    setSolutionNotes('');
    celebrate('🚀 تم تسليم الواجب بنجاح! سيقوم المدرب ومصحح الذكاء الاصطناعي برصد التقييم قريباً.');
  };

  return (
    <div className="space-y-6">
      
      {/* Sub Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab('COURSES_RESOURCES')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'COURSES_RESOURCES'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>الدورات التدريبية والحقائب العلمية ({courses.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('ASSIGNMENTS')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'ASSIGNMENTS'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>منظومة التكليفات والواجبات ({assignments.length})</span>
        </button>
      </div>

      {/* COURSES & RESOURCES VIEW */}
      {activeTab === 'COURSES_RESOURCES' && (
        <div className="space-y-6">
          
          {/* Courses Horizontal / Grid Selector */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {courses.map((crs) => {
              const isSelected = selectedCourse.id === crs.id;
              return (
                <div 
                  key={crs.id}
                  onClick={() => setSelectedCourse(crs)}
                  className={`p-5 rounded-3xl border transition-all cursor-pointer space-y-3 flex flex-col justify-between ${
                    isSelected
                      ? 'bg-indigo-950/40 border-amber-400/80 shadow-xl ring-2 ring-amber-400/30'
                      : 'bg-[#0f172a] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold text-amber-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                        {crs.code}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        crs.status === 'ACTIVE' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-slate-800 text-slate-300'
                      }`}>
                        {crs.status === 'ACTIVE' ? 'دورة جارية' : 'مكتملة'}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white leading-tight">{crs.nameArabic}</h4>

                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <img src={crs.trainerAvatar} alt={crs.trainerNameArabic} className="w-5 h-5 rounded-full object-cover" />
                      <span>{crs.trainerNameArabic}</span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1 pt-2 border-t border-slate-800/80">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400 font-bold">نسبة إنجاز المسار</span>
                      <strong className="text-amber-400 font-mono">{crs.progressPercent}%</strong>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-gradient-to-r from-amber-500 to-indigo-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${crs.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Course Deep Hub */}
          <div className="bg-[#0f172a] border border-slate-800 rounded-3xl p-6 sm:p-7 shadow-xl space-y-6">
            
            {/* Header info */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <span className="text-xs font-mono font-bold text-amber-400 bg-slate-900 px-2.5 py-0.5 rounded border border-slate-800">
                  {selectedCourse.code}
                </span>
                <h3 className="text-lg font-black text-white mt-1">{selectedCourse.nameArabic}</h3>
                <div className="flex items-center gap-3 text-xs text-slate-400 mt-1 flex-wrap">
                  <span>المدرب: <strong className="text-slate-200">{selectedCourse.trainerNameArabic}</strong></span>
                  <span>•</span>
                  <span>المعمل: <strong className="text-indigo-300">{selectedCourse.roomOrLabArabic}</strong></span>
                  <span>•</span>
                  <span>المواعيد: <strong className="text-amber-300">{selectedCourse.scheduleWeeklyArabic}</strong></span>
                </div>
              </div>

              <div className="text-left bg-[#131c31] p-3 rounded-2xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">الجلسات المنجزة</span>
                <strong className="text-sm font-bold text-white font-mono">
                  {selectedCourse.completedLectures} من {selectedCourse.totalLectures} محاضرة
                </strong>
              </div>
            </div>

            {/* Resources Repository */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-400" />
                  <span>الحقائب التدريبية والمحتوى الرقمي المعتمد ({selectedCourse.resources.length})</span>
                </h4>
                <span className="text-xs text-slate-400">ملفات PDF، عروض تقديمية، شفرات، وتسجيلات الفيديو</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selectedCourse.resources.map((res) => (
                  <div 
                    key={res.id}
                    className="p-4 bg-[#131c31] border border-slate-800 hover:border-indigo-500/40 rounded-2xl flex items-center justify-between gap-3 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-amber-400">
                        {res.type === 'PDF' && <FileText className="w-5 h-5 text-rose-400" />}
                        {res.type === 'PPTX' && <Layers className="w-5 h-5 text-orange-400" />}
                        {res.type === 'VIDEO' && <Video className="w-5 h-5 text-indigo-400" />}
                        {res.type === 'CODE_ZIP' && <FileCode2 className="w-5 h-5 text-emerald-400" />}
                        {res.type === 'LINK' && <ExternalLink className="w-5 h-5 text-cyan-400" />}
                      </div>

                      <div>
                        <h5 className="text-xs font-bold text-white line-clamp-1">{res.titleArabic}</h5>
                        <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                          <span>{res.sizeOrDuration}</span>
                          <span>•</span>
                          <span>أضيف: {res.addedAt}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDownloadResource(res)}
                      className="p-2 bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-300 rounded-xl transition-all shadow cursor-pointer"
                      title="تحميل المادة"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* ASSIGNMENTS & TASKS VIEW */}
      {activeTab === 'ASSIGNMENTS' && (
        <div className="space-y-4">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-400" />
                <span>التكليفات والواجبات الأكاديمية</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">تسليم الواجبات واستلام تقييم الـ Rubric وملاحظات المدرب اللحظية</p>
            </div>

            <button
              onClick={() => {
                if (onOpenAiHomeworkModal) {
                  onOpenAiHomeworkModal('واجب بايثون 04: كتابة دالة حساب المتوسط وحلقة التحقق');
                }
              }}
              className="px-4 py-2 bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-slate-950 font-black text-xs rounded-xl shadow-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>المصحح الذكي بالذكاء الاصطناعي (AI Rubric)</span>
            </button>
          </div>

          <div className="space-y-4">
            {assignments.map((hw) => (
              <div 
                key={hw.id}
                className="bg-[#0f172a] border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-800 text-amber-400 border border-slate-700">
                        {hw.courseNameArabic}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">ID: {hw.id}</span>
                    </div>
                    <h4 className="text-base font-bold text-white">{hw.titleArabic}</h4>
                    <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">{hw.descriptionArabic}</p>
                  </div>

                  <div>
                    <span className={`inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-xl border ${
                      hw.status === 'GRADED'
                        ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700'
                        : hw.status === 'SUBMITTED'
                        ? 'bg-indigo-950/80 text-indigo-300 border-indigo-700'
                        : 'bg-amber-950/80 text-amber-300 border-amber-700'
                    }`}>
                      {hw.status === 'GRADED' && `✓ تم التقييم (${hw.score}/100)`}
                      {hw.status === 'SUBMITTED' && '● تم التسليم (بانتظار الرصد)'}
                      {hw.status === 'PENDING' && '⏳ بانتظار التسليم'}
                    </span>
                  </div>
                </div>

                {/* Deadlines info */}
                <div className="flex items-center gap-4 text-xs text-slate-400 bg-slate-900/60 p-3 rounded-2xl border border-slate-800 flex-wrap">
                  <span className="flex items-center gap-1.5 text-amber-300">
                    <Clock className="w-3.5 h-3.5" />
                    <span>الموعد النهائي: {hw.dueDate}</span>
                  </span>
                  {hw.submittedAt && (
                    <span>وقت التسليم: <strong className="text-emerald-400">{hw.submittedAt}</strong></span>
                  )}
                  {hw.submittedFileOrLink && (
                    <span>الملف المسلم: <strong className="text-indigo-300">{hw.submittedFileOrLink}</strong></span>
                  )}
                </div>

                {/* Graded Rubric Breakdown */}
                {hw.status === 'GRADED' && hw.rubricFeedback && (
                  <div className="bg-[#131c31] border border-emerald-500/30 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs font-bold text-emerald-300 border-b border-slate-800 pb-2">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <span>تفاصيل تقييم معايير الـ Rubric وملاحظات المدرب:</span>
                      </span>
                      <span className="text-base font-black font-mono text-emerald-400">{hw.score} / 100</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="bg-slate-950/60 p-2.5 rounded-xl text-center">
                        <span className="text-[10px] text-slate-400 block">المنطق البرمجي الدقيق</span>
                        <strong className="text-emerald-400 font-mono">{hw.rubricFeedback.logicAndAccuracy}/40</strong>
                      </div>
                      <div className="bg-slate-950/60 p-2.5 rounded-xl text-center">
                        <span className="text-[10px] text-slate-400 block">هيكل وتنظيم الشفرة</span>
                        <strong className="text-emerald-400 font-mono">{hw.rubricFeedback.codeStructure}/30</strong>
                      </div>
                      <div className="bg-slate-950/60 p-2.5 rounded-xl text-center">
                        <span className="text-[10px] text-slate-400 block">الالتزام بالموعد</span>
                        <strong className="text-emerald-400 font-mono">{hw.rubricFeedback.timeliness}/20</strong>
                      </div>
                      <div className="bg-slate-950/60 p-2.5 rounded-xl text-center">
                        <span className="text-[10px] text-slate-400 block">الإبداع والتوثيق</span>
                        <strong className="text-emerald-400 font-mono">{hw.rubricFeedback.creativity}/10</strong>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 bg-slate-950/40 p-3 rounded-xl border border-slate-800">
                      💬 <strong className="text-amber-400">تعليق المدرب:</strong> {hw.rubricFeedback.trainerCommentArabic}
                    </p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center justify-end gap-3 pt-2">
                  {hw.status !== 'GRADED' && (
                    <button
                      onClick={() => setSubmittingHw(hw)}
                      className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow cursor-pointer flex items-center gap-1.5"
                    >
                      <UploadCloud className="w-4 h-4" />
                      <span>{hw.status === 'SUBMITTED' ? 'إعادة رفع الحل' : 'تسليم الحل الآن'}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

        </div>
      )}

      {/* Submit Assignment Solution Modal */}
      {submittingHw && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="bg-[#0f172a] border border-slate-700 rounded-3xl w-full max-w-lg shadow-2xl p-6 space-y-5 animate-in zoom-in-95" dir="rtl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white">تسليم حل التكليف الأكاديمي</h3>
                <p className="text-xs text-amber-400">{submittingHw.titleArabic}</p>
              </div>
              <button onClick={() => setSubmittingHw(null)} className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleManualSubmitSolution} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">رفع ملف الحل (Python .py, Zip, PDF, أو صورة)</label>
                <div className="border-2 border-dashed border-slate-700 hover:border-amber-500 rounded-2xl p-4 text-center bg-[#131c31] cursor-pointer">
                  <UploadCloud className="w-8 h-8 text-amber-400 mx-auto mb-1" />
                  <span className="text-xs font-bold text-slate-300 block">انقر لاختيار ملف الحل أو اسحبه هنا</span>
                  <input
                    type="file"
                    id="solution-file-upload"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setSolutionFile(e.target.files[0].name);
                      }
                    }}
                  />
                  <label htmlFor="solution-file-upload" className="inline-block mt-2 px-3 py-1 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 rounded-lg cursor-pointer">
                    تصفح الملفات
                  </label>
                  {solutionFile && (
                    <div className="mt-2 text-xs font-bold text-emerald-400 flex items-center justify-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>الملف المختار: {solutionFile}</span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">أو رابط المشروع الخارجي (GitHub / Replit / Google Drive)</label>
                <input
                  type="url"
                  value={solutionLink}
                  onChange={(e) => setSolutionLink(e.target.value)}
                  placeholder="https://github.com/username/project-repo..."
                  className="w-full bg-[#131c31] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-hidden focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">ملاحظات المتدرب للمدرب</label>
                <textarea
                  value={solutionNotes}
                  onChange={(e) => setSolutionNotes(e.target.value)}
                  placeholder="أي توضيحات أو مراجع استخدمتها في الحل..."
                  rows={2}
                  className="w-full bg-[#131c31] border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-hidden focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmittingHw(null)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-bold rounded-xl hover:bg-slate-700 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black rounded-xl shadow cursor-pointer"
                >
                  تأكيد تسليم الواجب
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
