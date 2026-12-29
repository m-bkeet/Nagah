import React, { useState } from 'react';
import { 
  Bell, 
  X, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  GraduationCap, 
  CreditCard, 
  Radio, 
  MessageSquare,
  Sparkles
} from 'lucide-react';

interface NotificationCenterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (moduleId: string) => void;
}

export const NotificationCenterDrawer: React.FC<NotificationCenterDrawerProps> = ({
  isOpen,
  onClose,
  onNavigate
}) => {
  const [activeCategory, setActiveCategory] = useState<'ALL' | 'ACADEMIC' | 'LAB' | 'FINANCE'>('ALL');

  if (!isOpen) return null;

  const notifications = [
    {
      id: 'NOTIF-01',
      category: 'ACADEMIC',
      title: 'تسليم تمرين جديد في المعمل',
      desc: 'قام الطالب محمد أحمد فتحي برفع كود بايثون للتحقق من خوارزمية البحث.',
      time: 'منذ 5 دقائق',
      isUnread: true,
      targetModule: 'student-portal'
    },
    {
      id: 'NOTIF-02',
      category: 'LAB',
      title: 'نداء مساعدة من جهاز الطالب (03)',
      desc: 'تم تسجيل طلب مساعدة في معمل مدينة بدر بخصوص توصيل أسلاك المحرك.',
      time: 'منذ 12 دقيقة',
      isUnread: true,
      targetModule: 'command-center'
    },
    {
      id: 'NOTIF-03',
      category: 'FINANCE',
      title: 'سداد قسط دورة الذكاء الاصطناعي',
      desc: 'تم إصدار إيصال السداد رقم RCPT-2026-089 لأسرة الطالب محمد أحمد فتحي.',
      time: 'منذ ساعة',
      isUnread: false,
      targetModule: 'report-factory'
    },
    {
      id: 'NOTIF-04',
      category: 'ACADEMIC',
      title: 'اكتمال تلخيص المحاضرة بالذكاء الاصطناعي',
      desc: 'ملخص الحصة جاهز الآن لاطلاع أولياء الأمور والمدرب.',
      time: 'منذ ساعتين',
      isUnread: false,
      targetModule: 'live-studio'
    }
  ];

  const filtered = activeCategory === 'ALL' 
    ? notifications 
    : notifications.filter(n => n.category === activeCategory);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex justify-end" dir="rtl">
      <div className="w-full max-w-md bg-slate-900 border-r border-slate-800 h-full shadow-2xl flex flex-col justify-between animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-slate-100">مركز الإشعارات الموحد</h2>
              <span className="text-[11px] text-slate-400">تحديثات فورية لكافة العمليات</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Categories Bar */}
        <div className="p-2 bg-slate-950/50 border-b border-slate-800/80 flex gap-1">
          {[
            { id: 'ALL', label: 'الكل' },
            { id: 'ACADEMIC', label: 'أكاديمي' },
            { id: 'LAB', label: 'المعمل' },
            { id: 'FINANCE', label: 'الماليات' }
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id as any)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeCategory === cat.id
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Notification Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              onClick={() => {
                onNavigate(item.targetModule);
                onClose();
              }}
              className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                item.isUnread
                  ? 'bg-indigo-950/40 border-indigo-500/50 shadow-md'
                  : 'bg-slate-950 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-xs text-slate-100">{item.title}</span>
                <span className="text-[10px] text-slate-400">{item.time}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 text-center">
          <span className="text-xs text-indigo-400 font-semibold cursor-pointer hover:underline">
            تحديد كافة الإشعارات كمقروءة ✓
          </span>
        </div>
      </div>
    </div>
  );
};
