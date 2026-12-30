import React from 'react';
import { X, BookOpen, Printer, Download, Sparkles, CheckCircle2, Shield, Layers, HelpCircle } from 'lucide-react';
import { NagahCircularLogo, NagahHorizontalBrand } from './brand/NagahLogo';

interface PlatformGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentActiveTab?: string;
}

export const PlatformGuideModal: React.FC<PlatformGuideModalProps> = ({
  isOpen,
  onClose,
  currentActiveTab = 'dashboard',
}) => {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200" dir="rtl">
      <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-violet-900 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <NagahCircularLogo size={42} withShadow={false} />
            <div>
              <h2 className="text-base font-black font-sans">
                دليل منظومة النجاح للتدريب والاستشارات
              </h2>
              <p className="text-xs text-violet-200">
                مرجع توثيقي وشرح تفاعلي شامل لكافة بوابات وموديلات النظام
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-slate-700 text-xs leading-relaxed">
          {/* Quick Overview */}
          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-2">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-700" />
              <span>نظرة سريعة على المنظومة</span>
            </h3>
            <p>
              منظومة <strong>Nagah</strong> هي بيئة إدارة تدريبية وتعليمية شاملة مصممة خصيصاً لمراكز التدريب المتخصصة، حيث تقدم دعماً شاملاً لمناهج الكمبيوتر المدرسية من الصف الرابع الابتدائي حتى الثالث الثانوي، مسارات البرمجة، والذكاء الاصطناعي، واللغات الأجنبية.
            </p>
          </div>

          {/* Core Modules Guide */}
          <div className="space-y-3">
            <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-slate-500">
              دليل الشاشات والمحاور
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1">
                <span className="font-bold text-violet-900 block text-xs">📊 لوحة التحكم والإدارة</span>
                <p className="text-[11px] text-slate-600">
                  متابعة مؤشرات أداء الفروع (فرع النجاح وفرع بدر)، الخزينة، وإحصائيات الطلاب.
                </p>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1">
                <span className="font-bold text-violet-900 block text-xs">🎧 معمل اللغات (AI Language Lab)</span>
                <p className="text-[11px] text-slate-600">
                  تدريب صوتي تفاعلي على النطق ومخارج الحروف والاستماع وفق إطار CEFR الدولي.
                </p>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1">
                <span className="font-bold text-violet-900 block text-xs">🎓 بوابة الطالب والبطاقة الذكية</span>
                <p className="text-[11px] text-slate-600">
                  بطاقة الهوية برمز QR موثق، جدار الإنجازات القابل للمشاركة، ومساعد الذكاء الاصطناعي.
                </p>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1">
                <span className="font-bold text-violet-900 block text-xs">👨‍🏫 بوابة المدرب والحصة الحية</span>
                <p className="text-[11px] text-slate-600">
                  إدارة الحضور، السبورة الذكية، تلخيص المحاضرات بالذكاء الاصطناعي، واحتفال نجوم الحصة.
                </p>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1">
                <span className="font-bold text-violet-900 block text-xs">👨‍👩‍👧 بوابة ولي الأمر (Family Hub)</span>
                <p className="text-[11px] text-slate-600">
                  متابعة جميع الأبناء، تقارير الحضور، الإيصالات المالية وخيارات السداد الإلكتروني.
                </p>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1">
                <span className="font-bold text-violet-900 block text-xs">💰 الخزينة والماليات</span>
                <p className="text-[11px] text-slate-600">
                  متابعة المتحصلات النقدية والإلكترونية، سندات الصرف، ومستحقات المدربين وتصفير الفترات.
                </p>
              </div>
            </div>
          </div>

          {/* Official Branch Lock */}
          <div className="p-3.5 bg-cyan-50/70 border border-cyan-200/80 rounded-xl text-xs text-cyan-950 flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-cyan-700 shrink-0" />
            <span><strong>الفروع المعتمدة رسمياً:</strong> فرع النجاح الرئيسي • فرع مدينة بدر فقط.</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-[11px] text-slate-400">النجاح للتدريب والاستشارات © 2026</span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة الدليل (Print/PDF)</span>
            </button>
            <button
              onClick={onClose}
              className="px-5 py-2 bg-violet-900 hover:bg-violet-950 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              إغلاق الدليل
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
