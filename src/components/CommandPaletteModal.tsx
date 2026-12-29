import React, { useState, useEffect } from 'react';
import { 
  Search, 
  X, 
  GraduationCap, 
  Briefcase, 
  HeartHandshake, 
  Radio, 
  FileText, 
  Sparkles, 
  Tv, 
  Terminal, 
  Layers,
  ChevronLeft,
  Bot,
  UserCheck
} from 'lucide-react';
import { FULL_STUDENTS_LIST } from '../features/students/studentsData';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (moduleId: string) => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  onNavigate
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) {
          onClose();
        }
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const quickActions = [
    { id: 'dashboard', title: 'لوحة التحكم الرئيسية للمنظومة', category: 'إدارة', icon: Layers },
    { id: 'students', title: 'إدارة الطلاب وسجل البيانات Grid', category: 'طلاب', icon: GraduationCap },
    { id: 'attendance', title: 'حضور وغياب المجموعات وكشك Kiosk', category: 'حضور', icon: UserCheck },
    { id: 'finance-vault', title: 'الخزينة والأقساط وسندات السداد', category: 'مالية', icon: FileText },
    { id: 'devices', title: 'مركز تحكم أجهزة المعامل وWindows Agent', category: 'معمل', icon: Radio },
    { id: 'language-lab', title: 'معمل اللغات الذكي واختبار CEFR', category: 'لغات', icon: Bot },
    { id: 'live-studio', title: 'أستوديو الحصة التفاعلية والتحديات', category: 'شرح', icon: Sparkles },
    { id: 'trainer-portal', title: 'بوابة المدرب ومساعد AI Co-Trainer', category: 'مدرب', icon: Briefcase },
    { id: 'parent-portal', title: 'بوابة ولي الأمر Family Hub', category: 'أسرة', icon: HeartHandshake },
    { id: 'projector-mode', title: 'وضع البروجيكتور للشاشات الكبيرة', category: 'عرض', icon: Tv },
    { id: 'developer-assistant', title: 'مساعد المطور ومعمارية النظام', category: 'تطوير', icon: Terminal },
  ];

  const matchedStudents = FULL_STUDENTS_LIST.filter(s => 
    s.name.includes(searchTerm) || 
    s.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.parentName.includes(searchTerm)
  ).slice(0, 5);

  const filteredActions = quickActions.filter(a => 
    a.title.includes(searchTerm) || a.category.includes(searchTerm)
  );

  return (
    <div className="fixed inset-0 z-[99999] bg-slate-950/70 backdrop-blur-md flex items-start justify-center p-4 sm:pt-20" dir="rtl">
      <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Search Header */}
        <div className="p-4 border-b border-slate-100 flex items-center gap-3 bg-slate-50/80">
          <Search className="w-5 h-5 text-indigo-600 shrink-0" />
          <input
            type="text"
            autoFocus
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="اسأل Nagah أو ابحث برقم الطالب (مثل A124)، الاسم، الموديول..."
            className="flex-1 bg-transparent text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none"
          />
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-block text-[10px] font-mono font-bold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
              اسأل Nagah
            </span>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-3 space-y-3">
          {/* Matched Students Section */}
          {matchedStudents.length > 0 && searchTerm.trim().length > 0 && (
            <div>
              <span className="text-[10px] font-bold text-amber-600 px-3 uppercase tracking-wider block mb-1">
                نتائج البحث عن الطلاب (كود / اسم)
              </span>
              <div className="space-y-1">
                {matchedStudents.map((st) => (
                  <div
                    key={st.id}
                    onClick={() => {
                      onNavigate('students');
                      onClose();
                    }}
                    className="p-2.5 rounded-2xl hover:bg-amber-50/80 border border-slate-100 hover:border-amber-300 transition-all cursor-pointer flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-black bg-amber-100 text-amber-800 px-2.5 py-1 rounded-xl">
                        {st.code}
                      </span>
                      <div>
                        <span className="font-bold text-xs text-slate-800 block">
                          {st.name}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          المجموعة: {st.group} | الفرع: {st.branch} | ولي الأمر: {st.parentName}
                        </span>
                      </div>
                    </div>
                    <ChevronLeft className="w-4 h-4 text-slate-400 group-hover:text-amber-600" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Modules */}
          <div>
            <span className="text-[10px] font-bold text-slate-400 px-3 uppercase tracking-wider block mb-1">
              التنقل والإجراءات السريعة
            </span>

            {filteredActions.map((action) => (
              <div
                key={action.id}
                onClick={() => {
                  onNavigate(action.id);
                  onClose();
                }}
                className="p-2.5 rounded-2xl hover:bg-indigo-50/80 hover:border-indigo-200 border border-transparent transition-all cursor-pointer flex items-center justify-between group mb-1"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-slate-100 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    <action.icon className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-xs text-slate-800 group-hover:text-indigo-950 block">
                      {action.title}
                    </span>
                    <span className="text-[10px] text-slate-400">تصنيف: {action.category}</span>
                  </div>
                </div>
                <ChevronLeft className="w-4 h-4 text-slate-300 group-hover:text-indigo-600" />
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            النجاح للتدريب والاستشارات — Nagah Natural Command Center
          </span>
          <span className="font-mono text-xs bg-slate-200/80 text-slate-700 px-2 py-0.5 rounded-md">Ctrl + K</span>
        </div>
      </div>
    </div>
  );
};
