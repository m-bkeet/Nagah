// ============================================================================
// Nagah Domain: Program Card Modal (بطاقة البرنامج التدريبي الهرمي والمظلة التعليمية)
// Phase 9 Architecture - Al-Nagah Training & Consulting
// ============================================================================

import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  FolderTree, 
  BookOpen, 
  Users, 
  Calendar, 
  Clock, 
  Printer, 
  UploadCloud, 
  Award, 
  X, 
  CheckCircle2, 
  Sparkles, 
  Edit3, 
  Layers, 
  DollarSign, 
  GraduationCap, 
  Plus, 
  Trash2, 
  Save, 
  ChevronDown, 
  ChevronUp,
  Building2,
  Tag
} from 'lucide-react';
import { useToast } from '../../core/notifications/ToastContext';

import { ProgramCategory } from '../../types/academic';

export interface SubCourseInfo {
  id: string;
  code: string;
  titleArabic: string;
  gradeOrLevel: string;
  tuitionFeeEgp: number;
  groupsCount: number;
  studentsCount: number;
}

export interface ProgramCardInfo {
  id: string;
  code: string;
  nameArabic: string;
  descriptionArabic: string;
  category: ProgramCategory | string;
  targetAgeMin: number;
  targetAgeMax: number;
  totalHours: number;
  isActive: boolean;
  defaultFeeEgp: number;
  generationType: 'GRADE_SEQUENCE' | 'LEVEL_SEQUENCE' | 'MANUAL';
  generationSummary: string;
  courses: SubCourseInfo[];
}

interface ProgramCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  program: ProgramCardInfo;
  onUpdateProgram?: (updated: ProgramCardInfo) => void;
  onOpenPortfolio?: () => void;
  onOpenPrint?: () => void;
  onOpenUploadAchievement?: () => void;
  onOpenQRResolver?: () => void;
}

export const ProgramCardModal: React.FC<ProgramCardModalProps> = ({
  isOpen,
  onClose,
  program,
  onUpdateProgram,
  onOpenPortfolio,
  onOpenPrint,
  onOpenUploadAchievement,
  onOpenQRResolver,
}) => {
  const { celebrate, success: toastSuccess, error: toastError } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [expandedCourseId, setExpandedCourseId] = useState<string | null>(null);

  // Edit Form State
  const [editName, setEditName] = useState(program.nameArabic);
  const [editCode, setEditCode] = useState(program.code);
  const [editDesc, setEditDesc] = useState(program.descriptionArabic);
  const [editCategory, setEditCategory] = useState(program.category);
  const [editAgeMin, setEditAgeMin] = useState(program.targetAgeMin);
  const [editAgeMax, setEditAgeMax] = useState(program.targetAgeMax);
  const [editHours, setEditHours] = useState(program.totalHours);
  const [editDefaultFee, setEditDefaultFee] = useState(program.defaultFeeEgp);
  const [editIsActive, setEditIsActive] = useState(program.isActive);
  const [editCourses, setEditCourses] = useState<SubCourseInfo[]>(program.courses);

  // New Course inline form inside Edit mode
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseCode, setNewCourseCode] = useState('');
  const [newCourseGrade, setNewCourseGrade] = useState('');
  const [newCourseFee, setNewCourseFee] = useState<number>(program.defaultFeeEgp);

  if (!isOpen) return null;

  const qrUrl = window.location.origin + `/#/portfolio/program/${program.id}`;

  const totalGroups = program.courses.reduce((acc, c) => acc + c.groupsCount, 0);
  const totalStudents = program.courses.reduce((acc, c) => acc + c.studentsCount, 0);

  const handleSaveProgram = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !editCode.trim()) {
      toastError("يرجى إدخال اسم البرنامج وكوده الموحد");
      return;
    }

    const updatedProgram: ProgramCardInfo = {
      ...program,
      nameArabic: editName,
      code: editCode.toUpperCase(),
      descriptionArabic: editDesc,
      category: editCategory,
      targetAgeMin: Number(editAgeMin),
      targetAgeMax: Number(editAgeMax),
      totalHours: Number(editHours),
      defaultFeeEgp: Number(editDefaultFee),
      isActive: editIsActive,
      courses: editCourses
    };

    if (onUpdateProgram) {
      onUpdateProgram(updatedProgram);
    }

    setIsEditing(false);
    celebrate("تم تحديث بيانات البرنامج التدريبي والدورات بنجاح!");
    toastSuccess(`تم حفظ تعديلات البرنامج "${editName}" بنجاح.`);
  };

  const handleAddSubCourse = () => {
    if (!newCourseTitle.trim()) {
      toastError("يرجى إدخال اسم الدورة الفرعية");
      return;
    }

    const newCourse: SubCourseInfo = {
      id: `CRS-${editCode.toUpperCase()}-${Date.now()}`,
      code: newCourseCode.trim() ? newCourseCode.toUpperCase() : `${editCode.toUpperCase()}-${editCourses.length + 1}`,
      titleArabic: newCourseTitle,
      gradeOrLevel: newCourseGrade || 'مستوى فرعي',
      tuitionFeeEgp: Number(newCourseFee) || Number(editDefaultFee),
      groupsCount: 1,
      studentsCount: 0
    };

    setEditCourses([...editCourses, newCourse]);
    setNewCourseTitle('');
    setNewCourseCode('');
    setNewCourseGrade('');
    toastSuccess("تمت إضافة الدورة الفرعية القائمة إلى البرنامج");
  };

  const handleRemoveSubCourse = (courseId: string) => {
    setEditCourses(editCourses.filter(c => c.id !== courseId));
    toastSuccess("تم حذف الدورة الفرعية من قائمة البرنامج");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto" dir="rtl">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-6">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <FolderTree size={20} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">بطاقة البرنامج التدريبي والمظلة التعليمية — Program Card</h3>
              <p className="text-xs text-slate-400 font-mono">{program.code} | {program.nameArabic}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all shadow-md cursor-pointer"
              >
                <Edit3 size={14} />
                <span>تعديل البرنامج</span>
              </button>
            ) : (
              <button
                onClick={() => setIsEditing(false)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                إلغاء التعديل
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {!isEditing ? (
            /* VIEW MODE */
            <>
              {/* Main Banner */}
              <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950/40 p-5 rounded-2xl border border-indigo-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-2xl shadow-xl border-2 border-white/20">
                    {program.code.substring(0, 4)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-black text-white">{program.nameArabic}</h2>
                      <span className="bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full font-mono">
                        {program.code}
                      </span>
                      {program.isActive ? (
                        <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          نشط وحي
                        </span>
                      ) : (
                        <span className="bg-rose-950 text-rose-300 border border-rose-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          غير نشط
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 mt-1">{program.descriptionArabic}</p>
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-400">
                      <span>الفئة العمرية: <strong className="text-slate-200">{program.targetAgeMin} - {program.targetAgeMax} سنة</strong></span>
                      <span>•</span>
                      <span>الساعات المعتمدة: <strong className="text-slate-200">{program.totalHours} ساعة</strong></span>
                      <span>•</span>
                      <span className="text-indigo-300 font-medium">{program.generationSummary}</span>
                    </div>
                  </div>
                </div>

                {/* QR Code */}
                <div
                  onClick={onOpenQRResolver}
                  className="bg-slate-950 p-2.5 rounded-2xl border border-slate-700 flex items-center gap-2.5 cursor-pointer hover:border-indigo-500/50 transition-all group shrink-0"
                >
                  <QRCodeSVG value={qrUrl} size={54} level="M" />
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-indigo-400 block group-hover:underline">QR البرنامج</span>
                    <span className="text-[8px] text-slate-400 block font-mono">Program Syllabus</span>
                  </div>
                </div>
              </div>

              {/* Metrics Summary Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 text-center">
                  <span className="text-[10px] text-slate-400 block">الدورات التابعة</span>
                  <span className="text-xl font-black text-indigo-400 mt-0.5 block">{program.courses.length}</span>
                </div>
                <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 text-center">
                  <span className="text-[10px] text-slate-400 block">إجمالي المجموعات</span>
                  <span className="text-xl font-black text-purple-400 mt-0.5 block">{totalGroups}</span>
                </div>
                <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 text-center">
                  <span className="text-[10px] text-slate-400 block">إجمالي الطلاب المقيدين</span>
                  <span className="text-xl font-black text-emerald-400 mt-0.5 block">{totalStudents}</span>
                </div>
                <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 text-center">
                  <span className="text-[10px] text-slate-400 block">المصروفات الافتراضية</span>
                  <span className="text-xl font-black text-amber-400 mt-0.5 block">{program.defaultFeeEgp} ج.م</span>
                </div>
                <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 text-center col-span-2 sm:col-span-1">
                  <span className="text-[10px] text-slate-400 block">آلية التوليد</span>
                  <span className="text-xs font-extrabold text-cyan-300 mt-1 block">
                    {program.generationType === 'GRADE_SEQUENCE' ? 'صفوف دراسية' : program.generationType === 'LEVEL_SEQUENCE' ? 'مستويات تدريبية' : 'توليد يدوي'}
                  </span>
                </div>
              </div>

              {/* Child Courses & Groups Hierarchy Tree */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-white flex items-center gap-2">
                    <Layers size={16} className="text-purple-400" />
                    <span>الدورات التدريبية المفرخة من هذا البرنامج ({program.courses.length} دورة)</span>
                  </h4>
                  <span className="text-[11px] text-slate-400">
                    انقر على أي دورة للاطلاع على تفاصيل مجموعاتها وسعرها
                  </span>
                </div>

                <div className="space-y-3">
                  {program.courses.map((course) => {
                    const isCourseExpanded = expandedCourseId === course.id;
                    return (
                      <div 
                        key={course.id}
                        className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden transition-all"
                      >
                        <div 
                          onClick={() => setExpandedCourseId(isCourseExpanded ? null : course.id)}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-slate-900/60 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-xs font-bold text-amber-400 px-2.5 py-1 rounded-lg bg-amber-950/40 border border-amber-500/30 shrink-0">
                              {course.code}
                            </span>
                            <div>
                              <div className="flex items-center gap-2">
                                <h5 className="text-sm font-bold text-white">{course.titleArabic}</h5>
                                <span className="text-[10px] text-indigo-300 bg-indigo-950 border border-indigo-800 px-2 py-0.5 rounded-full">
                                  {course.gradeOrLevel}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 justify-between sm:justify-end text-xs">
                            <span className="font-mono text-emerald-400 font-bold">{course.tuitionFeeEgp} ج.م</span>
                            <span className="text-slate-400">👥 {course.groupsCount} مجموعة</span>
                            <span className="text-slate-400">🎓 {course.studentsCount} طالب</span>
                            <button className="p-1 text-slate-400 hover:text-white">
                              {isCourseExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            </button>
                          </div>
                        </div>

                        {/* Nested Groups Details */}
                        {isCourseExpanded && (
                          <div className="p-4 bg-slate-900/90 border-t border-slate-800 text-xs space-y-2">
                            <div className="text-slate-300 font-bold flex items-center justify-between">
                              <span>المجموعات المقيدة تحت دورة ({course.titleArabic}):</span>
                              <span className="text-amber-400 font-mono text-[11px]">كود الدورة: {course.code}</span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
                                <div>
                                  <div className="font-bold text-white">مجموعة النجاح 101 ({course.code}-G1)</div>
                                  <div className="text-[11px] text-slate-400 mt-0.5">السبت والأربعاء (4:00 - 6:00 م) • قاعة الحاسب 1</div>
                                </div>
                                <span className="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded-full">
                                  18 طالب
                                </span>
                              </div>

                              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
                                <div>
                                  <div className="font-bold text-white">مجموعة بدر 201 ({course.code}-G2)</div>
                                  <div className="text-[11px] text-slate-400 mt-0.5">الأحد والثلاثاء (5:00 - 7:00 م) • قاعة البرمجة 2</div>
                                </div>
                                <span className="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded-full">
                                  20 طالب
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* EDIT PROGRAM FORM */
            <form onSubmit={handleSaveProgram} className="space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-indigo-950/30 border border-indigo-500/30 text-indigo-200 text-xs flex items-center gap-2">
                <Sparkles size={16} className="text-indigo-400 shrink-0" />
                <span>تعديل المظلة التعليمية والبرنامج التدريبي والتحكم بكافة الدورات والمصروفات التابعة.</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-semibold mb-1">اسم البرنامج التدريبي الرئيسي *</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">كود البرنامج (Code Prefix) *</label>
                  <input
                    type="text"
                    value={editCode}
                    onChange={(e) => setEditCode(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-xs uppercase"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">وصف البرنامج والأهداف التعليمية</label>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  rows={2}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">العمر الأدنى (سنة)</label>
                  <input
                    type="number"
                    value={editAgeMin}
                    onChange={(e) => setEditAgeMin(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">العمر الأقصى (سنة)</label>
                  <input
                    type="number"
                    value={editAgeMax}
                    onChange={(e) => setEditAgeMax(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">الساعات المعتمدة</label>
                  <input
                    type="number"
                    value={editHours}
                    onChange={(e) => setEditHours(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">المصروفات الافتراضية (ج.م)</label>
                  <input
                    type="number"
                    value={editDefaultFee}
                    onChange={(e) => setEditDefaultFee(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                  />
                </div>
              </div>

              {/* Edit Child Courses Section */}
              <div className="pt-3 border-t border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Layers size={14} className="text-purple-400" />
                    تعديل قائمة الدورات الفرعية التابعة للبرنامج
                  </h4>
                </div>

                {/* Sub Courses Table */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-900 text-slate-400 font-bold border-b border-slate-800">
                      <tr>
                        <th className="p-2.5">الكود</th>
                        <th className="p-2.5">عنوان الدورة</th>
                        <th className="p-2.5">الصف / المستوى</th>
                        <th className="p-2.5">المصروفات (ج.م)</th>
                        <th className="p-2.5 text-center">إجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80 text-slate-200">
                      {editCourses.map((c, idx) => (
                        <tr key={c.id} className="hover:bg-slate-900/50">
                          <td className="p-2.5 font-mono text-amber-400">{c.code}</td>
                          <td className="p-2.5 font-bold">{c.titleArabic}</td>
                          <td className="p-2.5 text-indigo-300">{c.gradeOrLevel}</td>
                          <td className="p-2.5 font-mono text-emerald-400">{c.tuitionFeeEgp} ج.م</td>
                          <td className="p-2.5 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveSubCourse(c.id)}
                              className="p-1 bg-rose-950/80 text-rose-300 hover:bg-rose-900 rounded-lg transition-colors cursor-pointer"
                              title="حذف هذه الدورة"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Inline Add New Course Form */}
                <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 space-y-2">
                  <span className="text-[11px] font-bold text-slate-300 block">إضافة دورة فرعية سريعة للبرنامج:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      value={newCourseTitle}
                      onChange={(e) => setNewCourseTitle(e.target.value)}
                      placeholder="اسم الدورة الفرعية"
                      className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
                    />
                    <input
                      type="text"
                      value={newCourseGrade}
                      onChange={(e) => setNewCourseGrade(e.target.value)}
                      placeholder="الصف أو المستوى"
                      className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
                    />
                    <input
                      type="number"
                      value={newCourseFee}
                      onChange={(e) => setNewCourseFee(Number(e.target.value))}
                      placeholder="المصروفات (ج.م)"
                      className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleAddSubCourse}
                      className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Plus size={14} />
                      إضافة الدورة
                    </button>
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-900/40 cursor-pointer"
                >
                  <Save size={15} />
                  حفظ تعديلات البرنامج
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Modal Action Bar */}
        {!isEditing && (
          <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
              >
                <Edit3 size={14} />
                <span>تعديل البرنامج</span>
              </button>

              {onOpenPortfolio && (
                <button
                  onClick={onOpenPortfolio}
                  className="flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
                >
                  <Award size={14} />
                  <span>ملف إنجاز البرنامج</span>
                </button>
              )}

              {onOpenUploadAchievement && (
                <button
                  onClick={onOpenUploadAchievement}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-xl text-xs font-bold transition-all cursor-pointer border border-amber-500/30"
                >
                  <UploadCloud size={14} />
                  <span>رفع وثيقة/مشروع</span>
                </button>
              )}
            </div>

            {onOpenPrint && (
              <button
                onClick={onOpenPrint}
                className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white rounded-xl text-xs font-black shadow-lg shadow-indigo-500/20 transition-all cursor-pointer"
              >
                <Printer size={14} />
                <span>طباعة بطاقة البرنامج والمخطط الأكاديمي</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
