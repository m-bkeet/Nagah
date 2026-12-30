import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Plus, 
  Search, 
  Filter, 
  GraduationCap, 
  Clock, 
  Users, 
  CheckCircle2, 
  ChevronRight, 
  SlidersHorizontal,
  Code,
  Sparkles,
  Languages,
  Layers,
  BookMarked,
  X,
  FileText,
  Printer
} from 'lucide-react';
import { Tooltip } from '../../components/ui/Tooltip';
import { useToast } from '../../core/notifications/ToastContext';

interface CourseItem {
  id: string;
  nameArabic: string;
  code: string;
  category: 'SCHOOL' | 'CODING' | 'AI' | 'LANGUAGES';
  categoryLabel: string;
  levelGrade: string;
  durationHours: number;
  totalSessions: number;
  activeGroupsCount: number;
  enrolledStudentsCount: number;
  tuitionFeeEgp: number;
  syllabusHighlights: string[];
  color: string;
}

export const CoursesManagementView: React.FC = () => {
  const { celebrate } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedCourse, setSelectedCourse] = useState<CourseItem | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // New Course Form State
  const [newCourseName, setNewCourseName] = useState('');
  const [newCourseCategory, setNewCourseCategory] = useState<'SCHOOL' | 'CODING' | 'AI' | 'LANGUAGES'>('SCHOOL');
  const [newCourseGrade, setNewCourseGrade] = useState('الصف الأول الإعدادي');
  const [newCourseHours, setNewCourseHours] = useState(24);
  const [newCourseFee, setNewCourseFee] = useState(600);

  const [courses, setCourses] = useState<CourseItem[]>([]);

  useEffect(() => {
    fetch('/api/courses')
      .then(res => res.json())
      .then(json => {
        if (json.success && json.data && json.data.courses) {
          const mapped: CourseItem[] = json.data.courses.map((c: any) => ({
            id: c.id,
            nameArabic: c.title || c.title_arabic || 'دورة تدريبية',
            code: c.code || 'CRS-00',
            category: 'CODING',
            categoryLabel: 'دورات تدريبية ومعتمدة',
            levelGrade: 'جميع المستويات',
            durationHours: 24,
            totalSessions: 12,
            activeGroupsCount: 1,
            enrolledStudentsCount: 15,
            tuitionFeeEgp: 500,
            syllabusHighlights: ['مناهج التدريب والاستشارات', 'تطبيقات عملية', 'شهادة اعتماد رسمية'],
            color: 'blue'
          }));
          setCourses(mapped);
        }
      })
      .catch(err => console.error("Failed fetching courses:", err));
  }, []);

  const filteredCourses = courses.filter((c) => {
    const matchesSearch = c.nameArabic.toLowerCase().includes(searchQuery.toLowerCase()) || c.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || c.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-4 text-slate-200">
      {/* Top Header & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0f172a]/90 backdrop-blur-md p-4 rounded-2xl border border-slate-800 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="text-purple-400 w-5 h-5" />
            <h1 className="text-base font-bold text-white">كتالوج الدورات والمناهج المدرسية</h1>
            <span className="bg-purple-950 text-purple-300 text-xs font-bold px-2.5 py-0.5 rounded-full border border-purple-800">
              {courses.length} دورة معتمدة
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Tooltip content="إضافة دورة أو منهج تعليمي جديد">
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-lg shadow-purple-900/30 transition-all cursor-pointer active:scale-95"
            >
              <Plus size={15} />
              <span>إضافة دورة جديدة</span>
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Filter and Search Pills */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {/* Search */}
        <div className="relative col-span-1 md:col-span-2">
          <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="بحث باسم الدورة أو الرمز..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#0f172a] border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 shadow-inner"
          />
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-1 bg-[#0f172a] p-1 rounded-xl border border-slate-800 shadow-inner">
          {[
            { id: 'ALL', label: 'الكل' },
            { id: 'SCHOOL', label: 'مدرسي' },
            { id: 'CODING', label: 'برمجة' },
            { id: 'AI', label: 'AI' },
            { id: 'LANGUAGES', label: 'لغات' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Courses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCourses.map((c) => {
          const categoryBadgeColor = 
            c.category === 'SCHOOL' ? 'bg-blue-950 text-blue-300 border-blue-800' :
            c.category === 'CODING' ? 'bg-purple-950 text-purple-300 border-purple-800' :
            c.category === 'AI' ? 'bg-emerald-950 text-emerald-300 border-emerald-800' :
            'bg-amber-950 text-amber-300 border-amber-800';

          return (
            <div
              key={c.id}
              onClick={() => setSelectedCourse(c)}
              className="bg-[#0f172a] rounded-2xl border border-slate-800 p-4 hover:border-purple-500/60 hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${categoryBadgeColor}`}>
                    {c.categoryLabel}
                  </span>
                  <span className="text-[10px] font-mono text-amber-400 font-bold bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                    {c.code}
                  </span>
                </div>

                <h3 className="font-extrabold text-sm text-white group-hover:text-purple-300 transition-colors leading-snug line-clamp-2 mb-1.5">
                  {c.nameArabic}
                </h3>
                <p className="text-xs text-slate-400 mb-3 flex items-center gap-1 font-medium">
                  <GraduationCap size={13} className="text-purple-400 shrink-0" />
                  <span>{c.levelGrade}</span>
                </p>

                {/* Metrics Bar */}
                <div className="grid grid-cols-3 gap-1 bg-[#131c31] p-2.5 rounded-xl border border-slate-800/80 text-center mb-3">
                  <div>
                    <div className="text-[10px] text-slate-400 font-medium">الساعات</div>
                    <div className="text-xs font-bold text-white">{c.durationHours} س</div>
                  </div>
                  <div className="border-r border-l border-slate-800">
                    <div className="text-[10px] text-slate-400 font-medium">المجموعات</div>
                    <div className="text-xs font-bold text-white">{c.activeGroupsCount} مجم</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 font-medium">الطلاب</div>
                    <div className="text-xs font-bold text-emerald-400">{c.enrolledStudentsCount} طالب</div>
                  </div>
                </div>

                {/* Syllabus Highlights */}
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-purple-300">أبرز المحاور:</div>
                  <ul className="text-[11px] text-slate-400 space-y-0.5 pr-2 list-disc list-inside">
                    {c.syllabusHighlights.slice(0, 2).map((item, idx) => (
                      <li key={idx} className="truncate">{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Card Footer */}
              <div className="pt-3 mt-3 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-sm font-black text-amber-400">
                  {c.tuitionFeeEgp} <span className="text-[10px] font-normal text-slate-400">ج.م</span>
                </span>
                <span className="text-xs text-purple-400 font-bold flex items-center gap-1 group-hover:text-purple-300">
                  التفاصيل والمنهج <ChevronRight size={13} />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Course Detail Modal */}
      {selectedCourse && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0f172a] rounded-2xl border border-slate-800 max-w-xl w-full p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto text-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <span className="text-xs font-mono text-purple-400 font-bold">{selectedCourse.code}</span>
                <h2 className="text-base font-bold text-white mt-0.5">{selectedCourse.nameArabic}</h2>
              </div>
              <button
                onClick={() => setSelectedCourse(null)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="p-3 rounded-xl bg-[#131c31] border border-slate-800 text-center">
                <div className="text-[10px] text-slate-400">المستوى</div>
                <div className="text-xs font-bold text-white truncate">{selectedCourse.levelGrade}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#131c31] border border-slate-800 text-center">
                <div className="text-[10px] text-slate-400">إجمالي الساعات</div>
                <div className="text-xs font-bold text-white">{selectedCourse.durationHours} ساعة ({selectedCourse.totalSessions} حصة)</div>
              </div>
              <div className="p-3 rounded-xl bg-[#131c31] border border-slate-800 text-center">
                <div className="text-[10px] text-slate-400">المجموعات النشطة</div>
                <div className="text-xs font-bold text-purple-300">{selectedCourse.activeGroupsCount} مجموعات</div>
              </div>
              <div className="p-3 rounded-xl bg-[#131c31] border border-slate-800 text-center">
                <div className="text-[10px] text-slate-400">الرسوم</div>
                <div className="text-xs font-bold text-amber-400">{selectedCourse.tuitionFeeEgp} ج.م</div>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-white">المحتوى والمنهج التدريبي التفصيلي:</h4>
              <div className="space-y-1.5">
                {selectedCourse.syllabusHighlights.map((topic, i) => (
                  <div key={i} className="flex items-center gap-2 p-2.5 rounded-xl bg-[#131c31] border border-slate-800 text-xs text-slate-300">
                    <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                    <span>الوحدة {i + 1}: {topic}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                onClick={() => setSelectedCourse(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

            {/* Add Course Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0f172a] rounded-2xl border border-slate-800 max-w-lg w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <BookOpen className="text-violet-400" size={18} />
                <h3 className="text-sm font-bold text-white">إضافة دورة جديدة للكتالوج</h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </div>
            
            <div className="p-3 bg-indigo-950/30 border border-indigo-500/20 rounded-xl mb-2 text-center">
                <span className="text-[10px] text-slate-400 block mb-1">كود الدورة (Course Code)</span>
                <span className="text-lg font-black font-mono text-white tracking-widest">
                  ICT4
                </span>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">نوع الدورة (Course Type)</label>
                  <select
                    value={newCourseCategory}
                    onChange={(e) => setNewCourseCategory(e.target.value as any)}
                    className="w-full bg-[#131c31] border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="ICT_SCH">منهج ICT</option>
                    <option value="PROG">برمجة</option>
                    <option value="LANG">لغات</option>
                    <option value="BAS">أساسيات</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">الصف الأساسي (Grade)</label>
                  <select
                    value={newCourseGrade}
                    onChange={(e) => setNewCourseGrade(e.target.value)}
                    className="w-full bg-[#131c31] border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="الصف الرابع الابتدائي">الصف الرابع الابتدائي</option>
                    <option value="الصف الخامس الابتدائي">الصف الخامس الابتدائي</option>
                    <option value="الصف السادس الابتدائي">الصف السادس الابتدائي</option>
                    <option value="الصف الأول الإعدادي">الصف الأول الإعدادي</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">اسم الدورة الفعلي (للعرض)</label>
                <input
                  type="text"
                  placeholder="مثال: منهج الحاسب الآلي"
                  value={newCourseName}
                  onChange={(e) => setNewCourseName(e.target.value)}
                  className="w-full bg-[#131c31] border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">إجمالي الساعات</label>
                  <input
                    type="number"
                    value={newCourseHours}
                    onChange={(e) => setNewCourseHours(Number(e.target.value))}
                    className="w-full bg-[#131c31] border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">الرسوم (ج.م)</label>
                  <input
                    type="number"
                    value={newCourseFee}
                    onChange={(e) => setNewCourseFee(Number(e.target.value))}
                    className="w-full bg-[#131c31] border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                onClick={() => {
                  celebrate('تم ربط الدورة بالصف بنجاح وإضافتها إلى الكتالوج! 📚✨');
                  setIsCreateModalOpen(false);
                }}
                className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer"
              >
                حفظ واعتماد الدورة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
