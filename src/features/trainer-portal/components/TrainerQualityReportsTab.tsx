import React from 'react';
import { 
  BarChart3, 
  Star, 
  TrendingUp, 
  Smile, 
  CheckCircle2, 
  MessageSquare, 
  ShieldCheck, 
  Award,
  Sparkles,
  Heart
} from 'lucide-react';

interface FeedbackMetric {
  title: string;
  score: number; // out of 5
  percentage: number;
  description: string;
}

export const TrainerQualityReportsTab: React.FC = () => {
  const metrics: FeedbackMetric[] = [
    {
      title: 'وضوح الشرح وتبسيط المفاهيم البرمجية',
      score: 4.9,
      percentage: 98,
      description: 'أشاد 98% من المتدربين بأسلوب التدرج وضرب الأمثلة الحية في بايثون.'
    },
    {
      title: 'إدارة وقت الحصة والتطبيق المعملي على الأجهزة',
      score: 4.8,
      percentage: 96,
      description: 'توازن ممتاز بين الشرح النظري وحل التحديات العملية على أجهزة المعمل.'
    },
    {
      title: 'التفاعل الإيجابي والرد على استفسارات الطلاب',
      score: 5.0,
      percentage: 100,
      description: 'إشادة جماعية بالصبر والتشجيع المستمر لجميع الطلاب باختلاف مستوياتهم.'
    },
    {
      title: 'جودة التكليفات المعملية والتصحيح بالذكاء الاصطناعي',
      score: 4.8,
      percentage: 96,
      description: 'الواجبات والتحديات محفزة وتساعد على التفكير المنطقي.'
    }
  ];

  const studentTestimonials = [
    {
      id: 't-1',
      studentBadge: 'طالب في مسار بايثون',
      text: 'دكتور أحمد من أفضل المحاضرين، يبسط الكود جداً ويجعل وقت المعمل ممتعاً وتنافسياً بالنقاط والمسابقات.',
      rating: 5,
      date: 'منذ 3 أيام'
    },
    {
      id: 't-2',
      studentBadge: 'طالبة متفوقة',
      text: 'شرح البحث الثنائي والخوارزميات كان أوضح بكثير من كل الفيديوهات التي شاهدتها. شكراً جزيلاً!',
      rating: 5,
      date: 'منذ أسبوع'
    },
    {
      id: 't-3',
      studentBadge: 'ولي أمر متدرب',
      text: 'نلاحظ تطوراً كبيراً في شغف ابني بالبرمجة واهتمامه بالتسليم المبكر لحصد نقاط التميز.',
      rating: 5,
      date: 'منذ أسبوعين'
    }
  ];

  return (
    <div className="space-y-6">
      
      {/* Header & Overall Satisfaction Score */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-400" />
            <span>تقارير الأداء واستبيانات الجودة (Quality & Performance Reports)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            ملخص استبيانات رضا الطلاب وأولياء الأمور لتقييم أسلوب الشرح والتطبيق العملي
          </p>
        </div>

        <div className="flex items-center gap-3 bg-slate-950 p-3 rounded-2xl border border-slate-800">
          <div className="text-center px-3 border-l border-slate-800">
            <span className="text-[10px] text-slate-400 font-bold block">معدل الرضا العام</span>
            <span className="text-lg font-black text-amber-400 font-mono">4.9 / 5.0 ⭐</span>
          </div>
          <div className="text-center px-2">
            <span className="text-[10px] text-slate-400 font-bold block">النسبة المئوية</span>
            <span className="text-lg font-black text-emerald-400 font-mono">98.5%</span>
          </div>
        </div>
      </div>

      {/* 4 Feedback Metrics Bars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {metrics.map((m, idx) => (
          <div
            key={idx}
            className="p-5 bg-slate-900/90 border border-slate-800 rounded-3xl space-y-3 shadow-md"
          >
            <div className="flex items-start justify-between">
              <h4 className="text-xs sm:text-sm font-bold text-white max-w-[80%]">{m.title}</h4>
              <span className="text-xs font-mono font-black text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
                {m.score} ⭐
              </span>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">{m.description}</p>

            {/* Progress Bar */}
            <div className="space-y-1 pt-1">
              <div className="flex justify-between text-[10px] font-mono">
                <span className="text-slate-500">نسبة التقييم الإيجابي:</span>
                <strong className="text-emerald-400 font-bold">{m.percentage}%</strong>
              </div>
              <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-indigo-500 via-emerald-400 to-teal-400 rounded-full"
                  style={{ width: `${m.percentage}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Testimonials & Constructive Reviews */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-indigo-400" />
            <h4 className="text-sm font-black text-white">آراء المتدربين وأولياء الأمور الموثقة (Feedback & Testimonials)</h4>
          </div>
          <span className="text-xs text-slate-400">استبيانات سرية معتمدة</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {studentTestimonials.map(t => (
            <div 
              key={t.id}
              className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3 text-xs flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-indigo-300 font-bold bg-indigo-950 px-2 py-0.5 rounded border border-indigo-900">
                    {t.studentBadge}
                  </span>
                  <div className="text-amber-400 text-[11px] font-mono">
                    {'⭐'.repeat(t.rating)}
                  </div>
                </div>

                <p className="text-slate-300 leading-relaxed text-[11px]">
                  "{t.text}"
                </p>
              </div>

              <div className="border-t border-slate-900 pt-2 text-[10px] text-slate-500">
                {t.date} • تم التوثيق عبر استبيان الجودة
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
