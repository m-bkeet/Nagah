import React, { useState } from 'react';
import { 
  Sparkles, 
  Lightbulb, 
  Cpu, 
  ShieldCheck, 
  Zap, 
  Users, 
  Award, 
  Radio, 
  Bot, 
  Layers, 
  TrendingUp, 
  Clock, 
  CheckCircle2, 
  Code,
  Search,
  Filter
} from 'lucide-react';

interface InnovationItem {
  id: string;
  category: 'PEDAGOGICAL' | 'OPERATIONAL' | 'HARDWARE_IOT' | 'GAMIFICATION' | 'FINANCE_AI';
  titleArabic: string;
  subtitleArabic: string;
  descriptionArabic: string;
  valueImpactArabic: string;
  architectureTier: string;
  readinessLevel: 'PRODUCTION_READY' | 'BETA_TESTING' | 'VISION_EXPANSION';
}

const INNOVATION_IDEAS: InnovationItem[] = [
  {
    id: 'INNOV-01',
    category: 'PEDAGOGICAL',
    titleArabic: 'رادار الفهم الذكي المتكيف ("لسه مش فاهم؟")',
    subtitleArabic: 'Adaptive Multi-Modal Learning Remediation',
    descriptionArabic: 'عند ضغط الطالب على زر "مش فاهم"، يغير المساعد الذكي أسلوب الشرح فورياً (من نصي إلى تمثيل بصري، أو تشبيه حياتي، أو تجربة تفاعلية عملية) مع إشعار المدرب إذا تكرر الطلب 3 مرات.',
    valueImpactArabic: 'يقضي على فجوات الفهم الصامتة في الفصل ويضمن استيعاب 100% من الطلاب.',
    architectureTier: 'Client Edge + LLM Orchestration',
    readinessLevel: 'PRODUCTION_READY',
  },
  {
    id: 'INNOV-02',
    category: 'HARDWARE_IOT',
    titleArabic: 'كشك الحضور وتفعيل الأجهزة الذاتي (Zero-Touch Kiosk)',
    subtitleArabic: 'Automated Student Lab Onboarding',
    descriptionArabic: 'بمجرد مسح الطالب لبطاقته الذكية بكود QR عند باب المعمل، يُفتح جهازه المخصص تلقائياً، وتُحمل مشاريعه من السحابة، وتُسجل نقطة الحضور اللحظية لولي الأمر.',
    valueImpactArabic: 'يوفر 15 دقيقة من زمن بدء كل حصة ويمنع جلوس الطلاب على أجهزة عشوائية.',
    architectureTier: 'Edge Agent + WebSocket Dispatch',
    readinessLevel: 'PRODUCTION_READY',
  },
  {
    id: 'INNOV-03',
    category: 'GAMIFICATION',
    titleArabic: 'جرس الحصة المتزامن بالسيرفر (Sub-Millisecond Buzzer)',
    subtitleArabic: 'Authoritative Fast-Response Competition Engine',
    descriptionArabic: 'حساب ضغطات أزرار الطلاب عبر السيرفر المركزي بدقة أجزاء من الميلي ثانية مع ربطه بأزرار الكيبورد (Spacebar) ومؤثرات صوتية هادرة ترفع حماس الفصل.',
    valueImpactArabic: 'يضمن نزاهة المسابقات الصيفية ويلغي أي نزاع حول من ضغط أولاً.',
    architectureTier: 'Authoritative State Machine',
    readinessLevel: 'PRODUCTION_READY',
  },
  {
    id: 'INNOV-04',
    category: 'PEDAGOGICAL',
    titleArabic: 'التلخيص الذكي رباعي الجماهير (Multi-Audience Lecture AI)',
    subtitleArabic: 'Automated Multi-Perspective Session Summarization',
    descriptionArabic: 'تحليل صوت الحصة وتوليد 4 ملخصات مختلفة تلقائياً: ملخص مركز ومبسط للطالب، ملخص تربوي مشجع لولي الأمر، تقرير إنجاز للمدرب، ومؤشر أداء تنفيذي للإدارة.',
    valueImpactArabic: 'شراكة حقيقية مع أولياء الأمور دون استنزاف وقت المدربين في كتابة التقارير.',
    architectureTier: 'Async AI Pipeline (Background Worker)',
    readinessLevel: 'PRODUCTION_READY',
  },
  {
    id: 'INNOV-05',
    category: 'OPERATIONAL',
    titleArabic: 'المجدول الذكي مانع التعارضات الخماسي (Conflict Zero)',
    subtitleArabic: '5-Dimensional Scheduling Constraint Solver',
    descriptionArabic: 'فحص فوري يمنع تعارض: المدربين، القاعات، الفروع، مجموعات الطلاب، وتقاويم Google Calendar مع اقتراح أفضل بديل زمني متاح تلقائياً.',
    valueImpactArabic: 'صفر أخطاء في المواعيد وإلغاء الازدواجية بين الفروع المختلفة.',
    architectureTier: 'Core Domain Rule Engine',
    readinessLevel: 'PRODUCTION_READY',
  },
  {
    id: 'INNOV-06',
    category: 'FINANCE_AI',
    titleArabic: 'الخزينة السرية والمحاسبة الآمنة (Secret Vault Protocol)',
    subtitleArabic: 'Audited Financial Ledger & Cashbox Engine',
    descriptionArabic: 'إدارة الخزينة النقدية ومصروفات الفروع مع عزل أرقام الهواتف والمبالغ الحساسة في طبقة مشفرة لا تظهر للعامة مع تسجيل كل حركة في سجل تدقيق غير قابل للتعديل.',
    valueImpactArabic: 'حماية كاملة من التسريب والتلاعب المالي عبر الفروع.',
    architectureTier: 'PostgreSQL Row-Level Security',
    readinessLevel: 'PRODUCTION_READY',
  },
  {
    id: 'INNOV-07',
    category: 'HARDWARE_IOT',
    titleArabic: 'بوابة التحكم الصامت الآمن بالأجهزة (Secure Edge Command Gate)',
    subtitleArabic: 'Audited Remote Lab Management',
    descriptionArabic: 'إرسال أوامر القفل، فك القفل، تشغيل الصوت، وإعادة التشغيل لأجهزة المعمل عبر وسيط محلي مشفر مع ظهور إشعار شفاف على شاشة الطالب ولا مراقبة سرية.',
    valueImpactArabic: 'انضباط كامل في المعمل مع احترام خصوصية الطلاب.',
    architectureTier: 'Mutual TLS + Local MQTT/WSS Gateway',
    readinessLevel: 'PRODUCTION_READY',
  },
  {
    id: 'INNOV-08',
    category: 'GAMIFICATION',
    titleArabic: 'طقس الاحتفال والتتويج الختامي (Fever Mode & Confetti)',
    subtitleArabic: 'Session Gamification Celebration Ritual',
    descriptionArabic: 'عند ختام الحصة، تطلق الشاشة مؤثرات النصر والـ Confetti وتُعلن المراكز الثلاثة الأولى وبطل الحصة مع إشعار فوري لولي أمر البطل بتهنئة المركز.',
    valueImpactArabic: 'يرفع معدل تجديد الاشتراكات والشغف بالحصص إلى أكثر من 98%.',
    architectureTier: 'Client Animation Engine + Web Audio API',
    readinessLevel: 'PRODUCTION_READY',
  },
  {
    id: 'INNOV-09',
    category: 'PEDAGOGICAL',
    titleArabic: 'مساعد المدرب الذكي لتحضير الحصص (AI Co-Trainer)',
    subtitleArabic: 'Instant Pedagogical Lesson & Activity Generator',
    descriptionArabic: 'توليد خطة الحصة، الأنشطة العملية، الأسئلة التفاعلية، والتمارين العلاجية بضغطة زر بناءً على مستوى المجموعة وأدائها في الحصة السابقة.',
    valueImpactArabic: 'توفير 80% من وقت تحضير المدربين ورفع جودة المحتوى.',
    architectureTier: 'LLM Prompt Chain + Educational Templates',
    readinessLevel: 'PRODUCTION_READY',
  },
  {
    id: 'INNOV-10',
    category: 'OPERATIONAL',
    titleArabic: 'مجمع التكاملات بنمط المحول (Adapter Architecture Hub)',
    subtitleArabic: 'Isolated External Integrations Layer',
    descriptionArabic: 'ربط WhatsApp و SMS Gateway و Google Calendar و Cloud Storage عبر Adapters منفصلة تضمن عدم توقف النظام الداخلي إطلاقاً إذا تعطل أي مزود خارجي.',
    valueImpactArabic: 'مرونة 100% وسهولة استبدال مزودي الخدمة دون لمس كود النظام الأساسي.',
    architectureTier: 'Hexagonal / Ports & Adapters Pattern',
    readinessLevel: 'PRODUCTION_READY',
  },
  {
    id: 'INNOV-11',
    category: 'PEDAGOGICAL',
    titleArabic: 'مصحح الأكواد والواجبات الذكي اللحظي (Instant Code Reviewer)',
    subtitleArabic: 'Automated Preliminary Grading & Hint Provider',
    descriptionArabic: 'فحص واجبات الطلاب البرمجية فور رفعها وتقديم تلميحات ذكية دون إعطاء الحل الكامل، مع رصد درجات ونقاط مقترحة تنتظر اعتماد المدرب النهائي.',
    valueImpactArabic: 'تغذية راجعة فورية للطالب مع بقاء المدرب هو الحكم النهائي المعتمد.',
    architectureTier: 'Sandboxed Execution + AI Feedback Evaluator',
    readinessLevel: 'BETA_TESTING',
  },
  {
    id: 'INNOV-12',
    category: 'GAMIFICATION',
    titleArabic: 'شجرة المهارات التفاعلية وسلسلة التعلم (Learning Streak Shield)',
    subtitleArabic: 'RPG-Style Visual Competency Tree & Streak Protection',
    descriptionArabic: 'خريطة مهارات مرئية كألعاب الفيديو تفتح مسارات جديدة كلما أتقن الطالب مهارة مع درع حماية السلسلة (Streak Freeze) عند السفر أو الأعذار المقبولة.',
    valueImpactArabic: 'تحويل التعليم إلى تجربة إدمانية إيجابية تعزز الاستمرارية.',
    architectureTier: 'Graph Data Model + Gamification Ledger',
    readinessLevel: 'PRODUCTION_READY',
  },
  {
    id: 'INNOV-13',
    category: 'FINANCE_AI',
    titleArabic: 'التنبؤ الذكي بالتدفقات النقدية ومتابعة الأقساط (AI Cash Predictor)',
    subtitleArabic: 'Predictive Fee Collection & Risk Analysis',
    descriptionArabic: 'تحليل مواعيد الأقساط وسلوك السداد للتنبؤ بالإيرادات الشهرية وإرسال تذكيرات مهذبة مخصصة عبر واتساب قبل موعد الاستحقاق بـ 3 أيام.',
    valueImpactArabic: 'خفض نسبة التأخير في سداد الأقساط بنسبة تفوق 75%.',
    architectureTier: 'Statistical Forecasting + WhatsApp Bot',
    readinessLevel: 'PRODUCTION_READY',
  },
  {
    id: 'INNOV-14',
    category: 'HARDWARE_IOT',
    titleArabic: 'العارض التفاعلي الموحد (Interactive Screen Sync & Freeze)',
    subtitleArabic: 'Zero-Latency LAN Screen Synchronization',
    descriptionArabic: 'بث شاشة المدرب لأجهزة الطلاب عبر الشبكة المحلية دون استهلاك الإنترنت الخارجي، مع أدوات الليزر التفاعلي والتجميد اللحظي للشرح.',
    valueImpactArabic: 'عمل مستقر 100% حتى أثناء انقطاع الإنترنت عن المعمل.',
    architectureTier: 'WebRTC / Local LAN Multicast Adapter',
    readinessLevel: 'PRODUCTION_READY',
  },
  {
    id: 'INNOV-15',
    category: 'OPERATIONAL',
    titleArabic: 'بوابة ولي الأمر الأسرية الموحدة (Multi-Child Family Hub)',
    subtitleArabic: 'Unified Multi-Student Household Dashboard',
    descriptionArabic: 'تمكين ولي الأمر من متابعة كافة أبنائه في مختلف المسارات والمستويات والفروع من حساب واحد مع إمكانية تسديد المصروفات وتحميل الشهادات معاً.',
    valueImpactArabic: 'أعلى مستوى رضا لأولياء الأمور وتبسيط العمليات الإدارية.',
    architectureTier: 'Multi-Tenant Aggregate Projection',
    readinessLevel: 'PRODUCTION_READY',
  },
  {
    id: 'INNOV-16',
    category: 'PEDAGOGICAL',
    titleArabic: 'المساعد الصوتي الصفي الذكي (Voice-Activated Lab Assistant)',
    subtitleArabic: 'Hands-Free Trainer Voice Commands',
    descriptionArabic: 'أوامر صوتية سريعة للمدرب مثل "يا نجاح، أطلق مسابقة البازر"، "شغل مؤقت 5 دقائق للنشاط العملي"، "اعرض شاشة الطالب محمد على البروجكتور".',
    valueImpactArabic: 'إبقاء عين المدرب على الطلاب دون الانشغال بالضغط على الأزرار.',
    architectureTier: 'Web Speech API + Natural Language Intent Parser',
    readinessLevel: 'BETA_TESTING',
  },
  {
    id: 'INNOV-17',
    category: 'GAMIFICATION',
    titleArabic: 'متجر مكافآت النجاح الحقيقي (Nagah Reward Exchange)',
    subtitleArabic: 'Real-World Incentive & Merchandise Store',
    descriptionArabic: 'استبدال عملات النجاح (Coins) بجوائز عينية من المركز (قمصان تحمل شعار المركز، أدوات إلكترونية، خصم على المسارات القادمة، هدايا روبوتات).',
    valueImpactArabic: 'ربط الإنجاز الرقمي بمكافأة ملموسة تحفز الطالب وأسرته.',
    architectureTier: 'E-Commerce Style Points Ledger',
    readinessLevel: 'PRODUCTION_READY',
  },
  {
    id: 'INNOV-18',
    category: 'HARDWARE_IOT',
    titleArabic: 'رادار الأعطال والصيانة الوقائية للأجهزة (Lab Device Health Watcher)',
    subtitleArabic: 'Automated Workstation Diagnostics & Telemetry',
    descriptionArabic: 'مراقبة درجات حرارة المعالجات، استخدام الذاكرة، سلامة التوصيلات وسرعة الشبكة في أجهزة المعمل والتنبيه بوجود عطل قبل أن يلاحظه الطالب.',
    valueImpactArabic: 'استمرارية عمل المعمل بنسبة 99.9% دون مفاجآت تقنية.',
    architectureTier: 'Background Telemetry Collector',
    readinessLevel: 'PRODUCTION_READY',
  },
  {
    id: 'INNOV-19',
    category: 'OPERATIONAL',
    titleArabic: 'مصنع التقارير والشهادات المشفرة (Tamper-Proof Certificate Engine)',
    subtitleArabic: 'Cryptographically Verified Digital Credentialing',
    descriptionArabic: 'إصدار شهادات إتمام المسارات والتميز بختم رقمي وكود QR لا يمكن تزويره مع صفحة تحقق عامة تتيح للمدارس والجامعات التحقق من صحة الشهادة.',
    valueImpactArabic: 'سمعة أكاديمية مرموقة واعتماد رسمي قوي لشهادات المركز.',
    architectureTier: 'Digital Signature + Public Verification Endpoint',
    readinessLevel: 'PRODUCTION_READY',
  },
  {
    id: 'INNOV-20',
    category: 'PEDAGOGICAL',
    titleArabic: 'التوأم الرقمي لمسار الطالب المهني (Student AI Career Passport)',
    subtitleArabic: 'Longitudinal Skills Portfolio & AI Trajectory Forecast',
    descriptionArabic: 'سجل تراكمي يوثق كافة المشاريع البرمجية التي بناها الطالب منذ انضمامه للمركز مع تقرير ذكي يحدد ميوله وشغفه (الذكاء الاصطناعي، الأمن السيبراني، تطوير الألعاب).',
    valueImpactArabic: 'بناء بورتفوليو حقيقي يؤهل الطالب لسوق العمل المستقبلي منذ الصغر.',
    architectureTier: 'Longitudinal Graph Database & Portfolio Engine',
    readinessLevel: 'VISION_EXPANSION',
  },
  {
    id: 'INNOV-21',
    category: 'OPERATIONAL',
    titleArabic: 'سجل التغييرات المحمي (Tamper-Proof Audit Log)',
    subtitleArabic: 'Append-Only Governance & Accountability Ledger',
    descriptionArabic: 'كل حركة مالية أو تعديل درجات أو أمر تحكم عن بعد يوثق بتوقيع زمني وهوية المستخدم وعنوان IP في جدول غير قابل للحذف لمنع أي تلاعب.',
    valueImpactArabic: 'حوكمة مؤسسية تامة وشفافية كاملة للإدارة العليا والمستثمرين.',
    architectureTier: 'Immutable Append-Only Audit Stream',
    readinessLevel: 'PRODUCTION_READY',
  }
];

export const InnovationReviewView: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredInnovations = INNOVATION_IDEAS.filter(item => {
    const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
    const matchesSearch = item.titleArabic.includes(searchQuery) ||
                          item.descriptionArabic.includes(searchQuery) ||
                          item.subtitleArabic.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-6" dir="rtl">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-800/40 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl">
                <Lightbulb className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold px-3 py-1 bg-amber-500/10 text-amber-300 border border-amber-500/30 rounded-full">
                مراجعة الابتكارات الشاملة (20+ Innovation Blueprint)
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-100">
              كتالوج الابتكار لمنظومة نجاح — نظام التشغيل التعليمي الذكي
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              21 ميزة وابتكاراً هندسياً وتربوياً مصممة لتحويل تجربة التدريب، الإدارة، التحكم في المعامل، والشراكة الأسرية إلى معيار عالمي استثنائي.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="bg-slate-950/80 p-4 rounded-2xl border border-indigo-500/30 text-center">
            <span className="text-xs text-slate-400 block mb-0.5">إجمالي الأفكار المعتمدة</span>
            <span className="text-2xl font-black text-amber-400 font-mono">
              21 / 21
            </span>
            <span className="text-[10px] text-emerald-400 block mt-0.5">جاهزة للتطبيق المعماري</span>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 pt-5 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {[
              { id: 'ALL', label: 'كافة الابتكارات' },
              { id: 'PEDAGOGICAL', label: 'تربوي وتعليمي ذكي' },
              { id: 'HARDWARE_IOT', label: 'عتاد المعمل والتحكم' },
              { id: 'GAMIFICATION', label: 'التلعيب والتحفيز' },
              { id: 'OPERATIONAL', label: 'العمليات والجدولة' },
              { id: 'FINANCE_AI', label: 'المالية والخزينة' },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  selectedCategory === cat.id
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-500 absolute right-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث في الابتكارات..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Innovation Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredInnovations.map((item) => (
          <div
            key={item.id}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg flex flex-col justify-between hover:border-indigo-500/50 transition-all group"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                  {item.id}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  item.readinessLevel === 'PRODUCTION_READY' ? 'bg-emerald-500/20 text-emerald-300' :
                  item.readinessLevel === 'BETA_TESTING' ? 'bg-sky-500/20 text-sky-300' : 'bg-purple-500/20 text-purple-300'
                }`}>
                  {item.readinessLevel === 'PRODUCTION_READY' ? 'جاهز للتطبيق' : item.readinessLevel === 'BETA_TESTING' ? 'قيد التجريب' : 'رؤية مستقبلية'}
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-100 group-hover:text-indigo-300 transition-colors">
                  {item.titleArabic}
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">{item.subtitleArabic}</p>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                {item.descriptionArabic}
              </p>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 space-y-1">
                <span className="text-[11px] font-bold text-emerald-400 block">الأثر والقيمة المضافة:</span>
                <p className="text-xs text-slate-300">{item.valueImpactArabic}</p>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-800 text-[11px] text-slate-500 font-mono flex items-center justify-between">
              <span>الطبقة المعمارية:</span>
              <span className="text-sky-400">{item.architectureTier}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
