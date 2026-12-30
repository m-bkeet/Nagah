import React, { useState } from 'react';
import { 
  Star, 
  Sparkles, 
  Send, 
  CheckCircle2, 
  Building2, 
  MessageSquare, 
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { useToast } from '../../../core/notifications/ToastContext';

interface SurveysFeedbackSectionProps {
  studentName: string;
  studentCode: string;
  onSurveySubmitted?: (bonusXp: number) => void;
}

export const SurveysFeedbackSection: React.FC<SurveysFeedbackSectionProps> = ({
  studentName,
  studentCode,
  onSurveySubmitted
}) => {
  const { showToast, celebrate } = useToast();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [courseName] = useState('أساسيات علوم الحاسب ولغة بايثون المتقدمة');
  const [trainerName] = useState('د. محمد رمضان بخيت');

  const [trainerRating, setTrainerRating] = useState(5);
  const [curriculumRating, setCurriculumRating] = useState(5);
  const [labRating, setLabRating] = useState(4);
  const [overallRating, setOverallRating] = useState(5);

  const [positiveNotes, setPositiveNotes] = useState('المدرب ممتاز جداً في تبسيط المفاهيم المعقدة، والتطبيق العملي في المعمل ممتع ومفيد للغاية.');
  const [suggestions, setSuggestions] = useState('نقترح زيادة وقت ورش العمل الجماعية في نهاية كل مسار.');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
    if (onSurveySubmitted) {
      onSurveySubmitted(100);
    }
    celebrate('🎉 شكراً لتقييمك البنّاء! رأيك يساعدنا على التطوير المستمر لجودة التدريب. حصلت على +100 XP!');
  };

  const renderStars = (value: number, onChange: (val: number) => void) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            type="button"
            key={star}
            onClick={() => onChange(star)}
            className="p-1 text-slate-600 hover:scale-110 transition-transform cursor-pointer"
          >
            <Star 
              className={`w-6 h-6 ${star <= value ? 'text-amber-400 fill-amber-400' : 'text-slate-700'}`} 
            />
          </button>
        ))}
        <span className="text-xs font-mono font-bold text-amber-400 mr-2">({value}/5)</span>
      </div>
    );
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      
      <div className="bg-[#0f172a] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
        
        <div className="border-b border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800">
              ضمان الجودة والتطوير الأكاديمي
            </span>
            <h3 className="text-base sm:text-lg font-black text-white mt-1">
              استبيان تقييم جودة التدريب والمدرب والمعامل
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              الدورة: <strong className="text-amber-400">{courseName}</strong> — المدرب: <strong className="text-slate-200">{trainerName}</strong>
            </p>
          </div>

          <div className="text-xs bg-amber-500/15 border border-amber-500/30 text-amber-300 px-3 py-1.5 rounded-2xl flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>مكافأة المشاركة: +100 XP</span>
          </div>
        </div>

        {!isSubmitted ? (
          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* Criteria 1: Trainer */}
            <div className="p-4 bg-[#131c31] border border-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-white">1. أداء المدرب والقدرة على الشرح وتوصيل المعلومة</h4>
                <p className="text-[11px] text-slate-400">وضوح الشرح، التفاعل مع أسئلة الطلاب، وتشجيع التفكير النقدي</p>
              </div>
              {renderStars(trainerRating, setTrainerRating)}
            </div>

            {/* Criteria 2: Curriculum */}
            <div className="p-4 bg-[#131c31] border border-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-white">2. محتوى المنهج والمادة العلمية والحقيبة التدريبية</h4>
                <p className="text-[11px] text-slate-400">حداثة الأمثلة البرمجية، الترتيب المنطقي للدروس، وجودة التمارين</p>
              </div>
              {renderStars(curriculumRating, setCurriculumRating)}
            </div>

            {/* Criteria 3: Labs */}
            <div className="p-4 bg-[#131c31] border border-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-white">3. جاهزية المعمل والأجهزة وسرعة الشبكة والتكييف</h4>
                <p className="text-[11px] text-slate-400">أداء أجهزة الحاسب، استقرار اتصال الإنترنت، والبيئة التدريبية</p>
              </div>
              {renderStars(labRating, setLabRating)}
            </div>

            {/* Criteria 4: Overall */}
            <div className="p-4 bg-[#131c31] border border-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-white">4. الرضا العام عن التجربة التدريبية في مركز النجاح</h4>
                <p className="text-[11px] text-slate-400">مدى ترشيحك للدورة لزملائك وأصدقائك</p>
              </div>
              {renderStars(overallRating, setOverallRating)}
            </div>

            {/* Notes */}
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">أبرز النقاط الإيجابية التي نالت إعجابك:</label>
                <textarea
                  value={positiveNotes}
                  onChange={(e) => setPositiveNotes(e.target.value)}
                  rows={2}
                  className="w-full bg-[#131c31] border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-hidden focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">مقترحاتك لتطوير المسار القادم وتحسين المعامل:</label>
                <textarea
                  value={suggestions}
                  onChange={(e) => setSuggestions(e.target.value)}
                  rows={2}
                  className="w-full bg-[#131c31] border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-hidden focus:border-amber-500"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-lg flex items-center gap-2 cursor-pointer transition-all"
              >
                <Send className="w-4 h-4" />
                <span>إرسال التقييم واعتماد المكافأة (+100 XP)</span>
              </button>
            </div>

          </form>
        ) : (
          <div className="p-8 text-center space-y-4 bg-[#131c31] rounded-2xl border border-emerald-500/40">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border-2 border-emerald-500 flex items-center justify-center mx-auto shadow-xl">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-white">تم استلام تقييمك بنجاح!</h3>
            <p className="text-xs text-slate-300 max-w-md mx-auto">
              شكراً لمساهمتك الفعالة في رفع معايير الجودة الأكاديمية لمؤسسة النجاح. تم تحديث رصيد نقاطك وحفظ استبيانك في سجلات الجودة.
            </p>
            <button
              onClick={() => setIsSubmitted(false)}
              className="text-xs text-amber-400 hover:underline font-bold cursor-pointer"
            >
              تعديل الإجابات أو تقديم تقييم لدورة أخرى
            </button>
          </div>
        )}

      </div>

    </div>
  );
};
