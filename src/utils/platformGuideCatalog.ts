import { getEffectiveCenterLogo } from './centerLogo';
import { getPublicBaseUrl } from './urlHelper';

export type GuideRole = 'student' | 'parent' | 'trainer' | 'collector' | 'catalog';

export interface CustomGuideItem {
  id: string;
  title: string;
  code?: string;
  detail: string;
}

export interface AdminSecretShortcutItem {
  label: string;
  code: string;
  detail: string;
}

export interface PlatformLiveSnapshot {
  centerName: string;
  centerSubtitle: string;
  phone: string;
  vodafoneCash?: string;
  instapay?: string;
  branchesCount?: number;
  coursesCount?: number;
  programsCount?: number;
  trainersCount?: number;
  collectorsCount?: number;
  traineesCount?: number;
  branchNames?: string[];
  courseNames?: string[];
  baseUrl?: string;
  logoUrl?: string;
  adminPasscode?: string;
  trainerPasscode?: string;
  labPasscode?: string;
  labSetupTapCount?: number;
  homeSecretTapCount?: number;
  customGuideTitle?: string;
  customGuideNotes?: string;
  customGuideItems?: CustomGuideItem[];
  includeAdminSecrets?: boolean;
}

export interface GuideSectionStep {
  code: string;
  title: string;
  detail: string;
}

export interface RoleGuideBook {
  role: GuideRole;
  tabLabel: string;
  title: string;
  subtitle: string;
  audience: string;
  portalLabel: string;
  portalPath: string;
  credentialsRule: string;
  steps: GuideSectionStep[];
  capabilities: Array<{ title: string; summary: string }>;
  rules: string[];
}

export const PLATFORM_GUIDE_VERSION = '2026.12.2';

function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function resolveGuideSnapshot(partial?: Partial<PlatformLiveSnapshot>): Required<PlatformLiveSnapshot> {
  const origin =
    partial?.baseUrl ||
    (typeof window !== 'undefined' ? getPublicBaseUrl() || window.location.origin : '');
  const logoRaw = getEffectiveCenterLogo(partial?.logoUrl);
  const absoluteLogo =
    logoRaw.startsWith('http') || logoRaw.startsWith('data:')
      ? logoRaw
      : origin
      ? `${origin.replace(/\/$/, '')}${logoRaw.startsWith('/') ? '' : '/'}${logoRaw}`
      : logoRaw;

  return {
    centerName: partial?.centerName || 'مركز النجاح للتدريب والاستشارات',
    centerSubtitle: partial?.centerSubtitle || 'منظومة التدريب الذكية والإدارة المتكاملة',
    phone: partial?.phone || '01001500686',
    vodafoneCash: partial?.vodafoneCash || partial?.phone || '01001500686',
    instapay: partial?.instapay || '',
    branchesCount: partial?.branchesCount ?? 0,
    coursesCount: partial?.coursesCount ?? 0,
    programsCount: partial?.programsCount ?? 0,
    trainersCount: partial?.trainersCount ?? 0,
    collectorsCount: partial?.collectorsCount ?? 0,
    traineesCount: partial?.traineesCount ?? 0,
    branchNames: partial?.branchNames || [],
    courseNames: partial?.courseNames || [],
    baseUrl: origin,
    logoUrl: absoluteLogo,
    adminPasscode: partial?.adminPasscode || '2026',
    trainerPasscode: partial?.trainerPasscode || '1234',
    labPasscode: partial?.labPasscode || '7777',
    labSetupTapCount: Math.max(3, Math.min(15, Number(partial?.labSetupTapCount || 5))),
    homeSecretTapCount: Math.max(3, Math.min(15, Number(partial?.homeSecretTapCount || 5))),
    customGuideTitle: partial?.customGuideTitle || '',
    customGuideNotes: partial?.customGuideNotes || '',
    customGuideItems: Array.isArray(partial?.customGuideItems) ? partial!.customGuideItems! : [],
    includeAdminSecrets: Boolean(partial?.includeAdminSecrets)
  };
}

export function buildPlatformGuideCatalog(partial?: Partial<PlatformLiveSnapshot>): {
  snapshot: Required<PlatformLiveSnapshot>;
  generatedDateLabel: string;
  books: Record<GuideRole, RoleGuideBook>;
  portalLinks: Array<{ label: string; url: string; note: string }>;
  adminSecrets: AdminSecretShortcutItem[];
} {
  const snap = resolveGuideSnapshot(partial);
  const base = snap.baseUrl.replace(/\/$/, '');
  const generatedDateLabel = new Date().toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const adminSecrets: AdminSecretShortcutItem[] = snap.includeAdminSecrets
    ? [
        {
          label: 'الشفرة السرية الموحدة للإدارة والمعمل',
          code: snap.adminPasscode,
          detail:
            'تُستخدم لفتح لوحة الإدارة من البوابة السرية، وفك قفل قائمة تثبيت المعمل داخل (/lab)، وفتح إعدادات تطبيق سطح المكتب (Electron)، وتعمل أيضاً كبديل لبوابة المدرب.'
        },
        {
          label: 'الرقم السري لبوابة المدربين والمحصلين',
          code: snap.trainerPasscode,
          detail:
            'الرقم الثابت المعتمد للمدربين (TR/DR/ENG/MR) والمحصلين (ACC) لفتح بوابة المدرب من نافذة تسجيل الدخول أو من البوابة السرية على الشعار.'
        },
        {
          label: 'رمز فتح معمل النجاح مباشرة',
          code: snap.labPasscode,
          detail:
            'عند كتابته في نافذة «رمز التشفير» بالصفحة الرئيسية يفتح معمل النجاح (/lab) مباشرة دون إظهار المعمل للجمهور الخارجي.'
        },
        {
          label: 'البوابة السرية في الصفحة الرئيسية (النجاح بوك)',
          code: `${snap.homeSecretTapCount} نقرات على الشعار أو Ctrl + Shift + A`,
          detail:
            `اضغط ${snap.homeSecretTapCount} مرات متتالية على شعار النجاح في الصفحة الرئيسية (أو Ctrl+Shift+A / Ctrl+Shift+L) لفتح نافذة رمز التشفير: (${snap.adminPasscode}) للإدارة • (${snap.trainerPasscode}) للمدرب • (${snap.labPasscode}) للمعمل.`
        },
        {
          label: 'قائمة تثبيت المعمل السرية داخل (/lab)',
          code: `${snap.labSetupTapCount} نقرات على شعار المعمل + ${snap.adminPasscode}`,
          detail:
            `اضغط ${snap.labSetupTapCount} مرات متتالية على شعار النجاح في شاشة دخول المعمل (/lab) ثم أدخل الشفرة (${snap.adminPasscode}) لاختيار: تثبيت كتطبيق PWA، تحميل ملف التثبيت (.bat)، اختصار (.url)، أو نسخ رابط المعمل.`
        },
        {
          label: 'إعدادات تطبيق سطح المكتب (Windows Electron)',
          code: `Ctrl + Shift + Alt + S + ${snap.adminPasscode}`,
          detail:
            'يفتح نافذة إعدادات التطبيق المخفية (الوضع المزدوج LAN + Cloud، الوضع المحلي، أو السحابي) بدون أي أزرار صلاحيات ظاهرة في الشريط العلوي.'
        },
        {
          label: 'التحكم السريع بزر حالة المعمل (في الشريط العلوي)',
          code: 'ضغطة: لوحة البوابات | ضغطتان: فتح/غلق المعمل | ضغطة طويلة: فتح الكل',
          detail:
            'يتحكم في إغلاق أو فتح المعمل والبوابات الخارجية وصلاحيات النشر والواجبات والاختبارات بلمسة سريعة.'
        },
        {
          label: 'حفظ الجلسة والدخول التلقائي لجميع البوابات',
          code: 'دخول مباشر بدون تكرار التسجيل',
          detail:
            'الإدارة، المدرب، الطالب، وولي الأمر يدخلون تلقائياً لبوابتهم المحفوظة عند فتح التطبيق أو المتصفح؛ وللتبديل لبوابة أخرى يُستخدم زر «الرئيسية». أما المعمل (/lab) فتم إزالة زر «الرئيسية» منه ولا يحفظ بيانات الطلاب لحماية الأجهزة.'
        }
      ]
    : [];

  const portalLinks = [
    { label: 'الصفحة الرئيسية للجمهور', url: `${base}/`, note: 'نقطة الدخول الموحدة (النجاح بوك + زر تسجيل الدخول)' },
    { label: 'بوابة المتدرب الذكية', url: `${base}/?view=student_portal`, note: 'دخول الطالب بالكود وكلمة المرور أو الهاتف' },
    { label: 'بوابة ولي الأمر', url: `${base}/?view=parent_portal`, note: 'متابعة الأبناء والمدفوعات والحضور' },
    { label: 'بوابة المدرب والمحصل المالي', url: `${base}/?view=trainer_portal`, note: 'دخول المدربين (TR/DR/ENG/MR) والمحصلين (ACC)' },
    { label: 'بوابة معمل النجاح المستقلة', url: `${base}/lab`, note: 'مخصصة لأجهزة المعمل (تثبيت مستقل + نجاح هوت مدمج داخل المعمل)' },
    { label: 'استمارة تسجيل متدرب جديد', url: `${base}/?view=register`, note: 'تسجيل ذاتي مباشر للطلاب الجدد' },
    { label: 'لوحة تحكم الإدارة', url: `${base}/?view=login`, note: 'إدارة المركز والطلاب والمالية والمدربين' }
  ];

  const books: Record<GuideRole, RoleGuideBook> = {
    student: {
      role: 'student',
      tabLabel: 'دليل المتدرب',
      title: 'كتيب استخدام بوابة المتدرب',
      subtitle: 'خطوات الدخول المحمي، رفع الصورة الشخصية، الواجبات، الجلسات، والشهادات',
      audience: 'المتدربون والطلاب المسجلون بالمركز',
      portalLabel: 'بوابة المتدرب',
      portalPath: `${base}/?view=student_portal`,
      credentialsRule:
        'في أول دخول فقط: اكتب كود الطالب في الخانة الأولى (مثل A01 أو D003) واكتب رقم هاتفك المسجل بالمركز في الخانة الثانية، ثم أنشئ كلمة مرور خاصة بك. وفي أي دخول لاحق استخدم كودك + كلمة المرور.',
      steps: [
        {
          code: '01',
          title: 'الدخول الآمن إلى البوابة',
          detail:
            'افتح رابط بوابة المتدرب، أدخل كود الطالب الخاص بك في الخانة الأولى ورقم الهاتف المسجل بالمركز (في أول مرة) أو كلمة المرور الشخصية في الخانة الثانية لحماية بياناتك.'
        },
        {
          code: '02',
          title: 'تعيين كلمة المرور وحفظها',
          detail:
            'بعد التحقق لأول مرة سيطلب منك النظام تعيين كلمة مرور خاصة بك. إذا نسيت كلمة المرور لاحقاً استخدم زر "نسيت كلمة المرور؟" لطلب رمز أمان مؤقت من الإدارة عبر واتساب.'
        },
        {
          code: '03',
          title: 'رفع ومزامنة الصورة الشخصية',
          detail:
            'من أعلى البروفايل يمكنك رفع أو التقاط صورتك الشخصية؛ يتم حفظها سحابياً ومزامنتها تلقائياً لتظهر على جهازك داخل المعمل، في الكارنيه الرقمي، وفي سجلات المركز.'
        },
        {
          code: '04',
          title: 'التفاعل داخل المعمل والاختبارات',
          detail:
            'عند جلوسك على جهاز المعمل افتح شاشة جهاز المتدرب وربطها بكودك لتسجيل حضورك، استلام الإشعارات والأسئلة التفاعلية، والوصول السريع لتسليم الواجبات والاختبارات الأونلاين.'
        },
        {
          code: '05',
          title: 'الواجبات والتلخيص الصوتي والدرجات',
          detail:
            'تابع التكليفات المنزلية وارفع الحلول (صورة أو رابط أو ملف)، أو سجّل ملخصاً صوتياً للمحاضرة، وتابع نقاطك وشارات التفوق وملخص آخر جلسة أولاً بأول.'
        },
        {
          code: '06',
          title: 'الشهادات وكشف الاشتراكات',
          detail:
            'من تبويب الشهادات يمكنك استعراض وتحميل شهادات الدورات وشهادات التفوق في المحاضرات، ومراجعة حالة الاشتراك الشهري والإيصالات الرسمية المسددة.'
        }
      ],
      capabilities: [
        { title: 'الكارنيه الرقمي ورمز التحقق', summary: 'بطاقة طالب إلكترونية محدثة بصورتك الشخصية وكودك الرسمي.' },
        { title: 'كشف الحضور والغياب اللحظي', summary: 'متابعة عدد المحاضرات التي حضرتها والتقييم في كل جلسة.' },
        { title: 'الإيصالات وحالة الاشتراك الشهري', summary: 'معرفة الشهور المسددة بدقة وتاريخ نهاية آخر شهر مدفوع.' },
        { title: 'شهادات التفوق المعتمدة', summary: 'حفظ ومشاركة الشهادات برقم تحقق رسمي مباشر.' }
      ],
      rules: [
        'لا تشارك كلمة المرور الخاصة بك مع زملائك؛ الدخول من روابط الشهادات يفتح التحقق الرسمي دون تجاوز شاشة الأمان.',
        'إذا ظهرت صورة الكارنيه أو المعمل فارغة عند دخولك، تأكد من رفع صورة واضحة من ملفك الشخصي بالبوابة ليتم حفظها على السحابة.',
        'في حال سداد الاشتراك أونلاين أو بالمركز يظهر الإيصال مباشرة في تبويب المصروفات.'
      ]
    },

    parent: {
      role: 'parent',
      tabLabel: 'دليل ولي الأمر',
      title: 'كتيب استخدام بوابة ولي الأمر',
      subtitle: 'متابعة الأبناء، تقارير الحضور اليومية، التقييمات، وإيصالات السداد الشهرية',
      audience: 'أولياء الأمور',
      portalLabel: 'بوابة ولي الأمر',
      portalPath: `${base}/?view=parent_portal`,
      credentialsRule:
        'في أول دخول: أدخل كود الطالب أو رقم هاتف ولي الأمر المسجل في الخانة الأولى، وفي الخانة الثانية أدخل الطرف المقابل (رقم الهاتف أو كود الطالب)، ثم أنشئ كلمة مرور خاصة بولي الأمر.',
      steps: [
        {
          code: '01',
          title: 'الدخول المحمي لولي الأمر',
          detail:
            'انتقل إلى بوابة ولي الأمر، وأدخل رقم الهاتف المسجل وكود أحد الأبناء في الدخول الأول لتأكيد الهوية، ثم حدد كلمة مرور خاصة بحساب ولي الأمر.'
        },
        {
          code: '02',
          title: 'ربط ومتابعة جميع الأبناء',
          detail:
            'يجمع الحساب تلقائياً كل الأبناء المسجلين بنفس رقم هاتف ولي الأمر للتنقل بينهم من شاشة واحدة دون الحاجة لتسجيل خروج.'
        },
        {
          code: '03',
          title: 'متابعة الحضور وملخص المحاضرة',
          detail:
            'اطّلع على سجل الحضور الفعلي باليوم والساعة، بالإضافة إلى ملخص آخر جلسة وتقييم المحاضر لمستوى التفاعل.'
        },
        {
          code: '04',
          title: 'مراجعة المصروفات والشهور المسددة',
          detail:
            'استعرض كشف الاشتراكات الشهري: كل شهر مسدد يُحسب حتى آخر يوم فيه (مثال: سداد شهر نوفمبر يُغطي حتى نهاية 30/11 بغض النظر عن يوم الدفع)، مع إمكانية عرض الإيصالات.'
        },
        {
          code: '05',
          title: 'التواصل المباشر والإشعارات',
          detail:
            'أرسل استفساراً للإدارة أو المدرب من نافذة الرسائل داخل البوابة، وتابع التنبيهات الدورية ومواعيد المحاضرات القادمة.'
        }
      ],
      capabilities: [
        { title: 'لوحة متابعة متعددة الأبناء', summary: 'التبديل الفوري بين ملفات الأبناء من حساب واحد.' },
        { title: 'الشفافية المالية الكاملة', summary: 'عرض المبلغ المدفوع، المتبقي، الشهور المغطاة، وخصومات الإخوة.' },
        { title: 'مراقبة التقدم والدرجات', summary: 'نتائج الاختبارات، الواجبات المسلمة، وشهادات التفوق.' }
      ],
      rules: [
        'احتفظ بكلمة مرور ولي الأمر سرية لعدم اختلاطها مع حساب الطالب.',
        'إذا لم يظهر أحد الأبناء تأكد من تسجيل نفس رقم هاتف ولي الأمر في ملف الطالب لدى إدارة المركز.'
      ]
    },

    trainer: {
      role: 'trainer',
      tabLabel: 'دليل المدرب',
      title: 'كتيب استخدام بوابة المدرب',
      subtitle: 'فتح المعمل، الحضور، المجموعات، تحصيل الاشتراكات، شهادات التفوق، والاختبارات',
      audience: 'المحاضرون والمدربون المعتمدون بالمركز (DR / ENG / MR / TR)',
      portalLabel: 'بوابة المدرب',
      portalPath: `${base}/?view=trainer_portal`,
      credentialsRule:
        'أولاً: أدخل الرقم السري العام لبوابة المدرب (تستلمه من الإدارة). ثانياً: في أول دخول أدخل كود المدرب أو رقم هاتفك المسجل في الخانتين ثم أنشئ كلمة سر شخصية.',
      steps: [
        {
          code: '01',
          title: 'فك قفل البوابة وتسجيل الدخول',
          detail:
            'افتح رابط بوابة المدرب، أدخل الرمز العام لبوابة المدربين، ثم سجّل دخولك برقم الهاتف أو الكود المعتمد (مثل TR01 أو DR01) وكلمة المرور.'
        },
        {
          code: '02',
          title: 'تفعيل المعمل وتسجيل الحضور',
          detail:
            'فعّل جلسة المعمل لكي يربط الطلاب أجهزتهم، وسجّل حضور المجموعة بلمسة واحدة أو اعرض تقرير الحضور والغياب التلقائي.'
        },
        {
          code: '03',
          title: 'إدارة الجلسات والواجبات والدرجات',
          detail:
            'أنشئ واجبات وتكليفات للمجموعة، صحّح إجابات الطلاب، ورصد درجات التفاعل في المحاضرة.'
        },
        {
          code: '04',
          title: 'منح شهادة تفوق في محاضرة',
          detail:
            'من داخل قائمة الجلسة أو زر "شهادة تفوق" بجانب اسم الطالب في الجلسات/المجموعات يمكنك إصدار شهادة تفوق فورية لمحاضرة محددة، حفظها بسجل الطالب، ومشاركتها معه مباشرة.'
        },
        {
          code: '05',
          title: 'تحصيل اشتراكات الطلاب وإصدار الوصل',
          detail:
            'من تبويب "التحصيل والمالية" أو من نافذة المجموعة: اختر الطالب، حدد الشهر أو الشهور المسددة (نقداً أو فودافون كاش أو إنستاباي)، وسجل التحصيل ليصدر إيصال PDF رسمي قابل للإرسال فوراً، مع تقرير بالتحصيل اليومي والشهري الخاص بك.'
        },
        {
          code: '06',
          title: 'نظام المدرب الاحتياطي (البديل)',
          detail:
            'من تبويب «المجموعات» اضغط «تكليف مدرب احتياطي» لاختيار أي مدرب مسجل بالمنصة لتغطية محاضرة محددة أو يوم كامل (يُحدد مجموعات اليوم تلقائياً) أو عدة أيام، مع منحه كامل صلاحيات الجروب (الحضور، النقاط، الدرجات، الواجبات، المعمل) وخيار إبقاء الجروب مفتوحاً بعد الحصة لرصد الدرجات.'
        }
      ],
      capabilities: [
        { title: 'تحصيل الاشتراكات وتقارير اليومية', summary: 'تحصيل من الطلاب مع اختيار الشهور واستخراج وصل فوري وكشف بالمحصّل في اليوم أو الشهر.' },
        { title: 'شهادات التفوق بالمحاضرات', summary: 'تكريم الطلاب المتفوقين من داخل الجلسات بضغطة زر.' },
        { title: 'صانع الاختبارات والمسابقات (نجاح هوت)', summary: '6 أنماط لعب ومراحل منفصلة (15 ثانية لكل مرحلة: قراءة السؤال، قراءة الاختيارات، الإجابة، الكشف) مع تظليل ومؤشر ليزر مباشر.' },
        { title: 'متابعة رصيد العمولات والمستحقات', summary: 'مراجعة النسب المئوية أو الأجر بالساعة والمصروفات المسحوبة.' }
      ],
      rules: [
        'تحصيل الاشتراك الشهري يلتزم بتاريخ نهاية الشهر المختار (مثال: اختيار نوفمبر يغطي حتى 30/11 أياً كان يوم التحصيل الفعلي).',
        'عند تحصيل أكثر من شهر في دفعة واحدة يتم تحديد جميع الشهور المسددة في نفس الإيصال.',
        'في نجاح هوت: نقاط اللعبة منفصلة عن نجوم الإنجاز التراكمية (بحد أقصى 10 نجوم لكل جولة) لحماية عدالة الترتيب.',
        'يمكنك مشاركة رابط بوابة المدرب أو تثبيتها كتطبيق PWA على هاتفك.'
      ]
    },

    collector: {
      role: 'collector',
      tabLabel: 'دليل المحصل المالي',
      title: 'كتيب استخدام حساب المحصل المالي',
      subtitle: 'تسجيل الدخول الموحد، تحصيل الاشتراكات بالشهور، إصدار الإيصالات، وتقفيل اليومية',
      audience: 'المحصّلون والمحاسبون الميدانيون المعتمدون',
      portalLabel: 'دخول المحصل (ACC)',
      portalPath: `${base}/?view=trainer_portal`,
      credentialsRule:
        'يدخل المحصل من نفس شاشة دخول المدرب بعد فك رمز القفل باستخدام الكود الخاص به (مثل ACC01) أو رقم هاتفه المسجل. وفي أول دخول يستخدم رقم الهاتف في الخانتين لتعيين كلمة السر الشخصية.',
      steps: [
        {
          code: '01',
          title: 'الدخول الآمن لحساب التحصيل',
          detail:
            'افتح رابط البوابة، أدخل رمز القفل العام، ثم اكتب كود المحصل (مثل ACC01) أو رقم الهاتف المسجل وكلمة المرور لتفتح لك مباشرة واجهة التحصيل والحسابات.'
        },
        {
          code: '02',
          title: 'البحث عن الطالب واستعراض الشهور',
          detail:
            'من تبويب "التحصيل والاشتراكات" ابحث عن الطالب بالاسم أو الكود أو المجموعة، وراجع حالة الشهور السابقة والحالية المستحقة بدقة قبل استلام المبلغ.'
        },
        {
          code: '03',
          title: 'تحديد شهر أو عدة شهور للسداد',
          detail:
            'اختر الشهر المطلوب سداده (أو حدد أكثر من شهر معاً عند سداد متأخرات أو دفعة مجمعة) واختر طريقة الدفع الفعلية (نقدي، فودافون كاش، أو إنستاباي).'
        },
        {
          code: '04',
          title: 'الالتزام بتاريخ نهاية الشهر المختار',
          detail:
            'عند اختيار شهر محدد للسداد (مثل شهر نوفمبر)، يثبت النظام أن الطالب مسدد حتى نهاية يوم 30/11 فقط بغض النظر عن تاريخ اليوم الفعلي للتحصيل.'
        },
        {
          code: '05',
          title: 'استخراج الإيصال وتقرير اليومية',
          detail:
            'بعد حفظ السداد يصدر إيصال رسمي قابل للطباعة أو المشاركة عبر واتساب باسمك ورقم العملية، كما يظهر إجمالي تحصيلاتك في تقرير اليوم والشهر للمراجعة والتقفيل.'
        }
      ],
      capabilities: [
        { title: 'واجهة تحصيل مخصصة وسريعة', summary: 'عرض مباشر لأدوات التحصيل وقوائم المجموعات والطلاب بدون تشتيت.' },
        { title: 'تحصيل شهر أو عدة شهور معاً', summary: 'مرونة كاملة في سداد متأخرات عدة شهور أو تحصيل مقدم بدقة.' },
        { title: 'تقارير تقفيل الخزنة اليومية', summary: 'فلترة التحصيلات بالتاريخ وطريقة الدفع (كاش / فودافون كاش / إنستاباي) والطباعة فوراً.' }
      ],
      rules: [
        'كل إيصال يحمل رقم عملية مسجلاً واسم المحصل الذي قام بالتحصيل وتفاصيل الشهور المغطاة.',
        'تحقق من مطابقة المبلغ المحصل مع طريقة الدفع المختارة قبل إصدار الوصل للطالب أو ولي الأمر.',
        'في حالة نسيان كلمة المرور تواصل مع إدارة المركز لإصدار رمز أمان مؤقت.'
      ]
    },

    catalog: {
      role: 'catalog',
      tabLabel: 'الكتالوج الشامل للمنصة',
      title: 'الكتالوج الرسمي الشامل للمنصة',
      subtitle: 'الدليل المرجعي المتجدد تلقائياً لبنية النظام، البوابات، المالية، المزامنة، والأمان',
      audience: 'الإدارة العليا، مدراء الفروع، المشرفون، وفريق التشغيل',
      portalLabel: 'لوحة تحكم الإدارة',
      portalPath: `${base}/?view=login`,
      credentialsRule:
        'تفتح لوحة الإدارة برمز المرور الإداري ثم اسم المستخدم وكلمة المرور الخاصة بالمدير العام أو مدير الفرع أو المحاسب.',
      steps: [
        {
          code: '01',
          title: 'هيكل البوابات الموحد (7 مسارات مترابطة)',
          detail:
            'يعمل المركز عبر واجهة جمهور موحدة، بوابة طالب محمية، بوابة ولي أمر، بوابة موحدة للمدربين والمحصلين (TR/ACC)، أجهزة المعمل (?role=trainee_device)، استمارة التسجيل الذاتي، ولوحة الإدارة الكاملة.'
        },
        {
          code: '02',
          title: 'منظومة أكواد الطلاب التلقائية والترقية',
          detail:
            'يتم ترقيم الطلاب تسلسلياً حسب المرحلة والصف الدراسي ببادئات موحدة (مثل A, B, C, D) مع أداة "فحص وتصحيح الأكواد" التي تُحدّث الكود في الجلسات، المعمل، الاختبارات، والشهادات.'
        },
        {
          code: '03',
          title: 'مزامنة صور الطلاب والوسائط سحابياً',
          detail:
            'تُحفظ الصور المرفوعة على القرص وفي السحابة (Firestore) وتُزامن لحظياً مع أجهزة المعمل، والكارنيه الرقمي، والبوابات، مع أداة فحص واستعادة الصور القديمة من أدوات المتدربين.'
        },
        {
          code: '04',
          title: 'المحرك المالي ومنطق الاشتراكات الشهري',
          detail:
            'تُحتسب الاشتراكات بقاعدة الشهر الصارمة: يبدأ تحصيل الشهر من يوم 25 من الشهر السابق، واختيار شهر معين للسداد يضبط الاستحقاق حتى آخر يوم في ذلك الشهر تحديداً، مع دعم الدفع لعدة شهور وخصومات الإخوة والإعفاءات.'
        },
        {
          code: '05',
          title: 'إدارة الجلسات، المعمل، والشهادات',
          detail:
            'إطلاق جلسات المعمل الحية، ربط الأجهزة برمز الجلسة، تقييم الواجبات والأداء، منح شهادات التفوق الفورية بالمحاضرات، وإصدار الشهادات النهائية برموز QR.'
        },
        {
          code: '06',
          title: 'الأمان والنسخ الاحتياطي والمزامنة اليدوية',
          detail:
            'جلسات محمية برمز مرور ثنائي، مصادقة بكود + هاتف في أول دخول، استرداد عبر رمز OTP مؤقت من الإدارة، ونسخ احتياطي تلقائي وسحابي قابل للتصدير والاستعادة.'
        },
        {
          code: '07',
          title: 'التحكم الذكي في المعمل والبوابات الخارجية',
          detail:
            'من زر حالة المعمل في الشريط العلوي: ضغطة واحدة تفتح لوحة إغلاق البوابات الخارجية والصلاحيات (النشر، الواجبات، رفع الملفات، التسجيل، الاختبارات) مع سجل محاولات الدخول؛ ضغطتان متتاليتان تقفلان أو تفتحان المعمل فقط؛ وضغطة طويلة (ثانية) تفتح الكل فوراً. عند الإغلاق يتحول الزر للأحمر مع شريط تنبيه علوي رفيع لا يحجب الشاشة.'
        },
        {
          code: '08',
          title: 'نظام المدرب الاحتياطي (البديل) وكامل الصلاحيات',
          detail:
            'من شاشة «المدربين» (زر مدرب احتياطي) أو من داخل بوابة المدرب (تبويب المجموعات): يمكن إسناد محاضرة أو يوم كامل أو عدة مجموعات لأي مدرب مسجل مع ملاحظات وتعليمات، وبكامل الصلاحيات الأكاديمية وخيار العودة لاحقاً لرصد الدرجات، مع تمديد يوم أو إنهاء فوري بنقرة واحدة.'
        },
        {
          code: '09',
          title: 'استوديو «النجاح هوت» التفاعلي (مستقل تماماً عن النجاح بوك)',
          detail:
            'يدعم استوديو المسابقات 9 أنواع أسئلة بدون فقدان بيانات عند التبديل بينها (اختيار، صح/خطأ، أكمل، إجابة قصيرة، بنك كلمات بالسحب أو النقر، توصيل، ترتيب، بازل، استطلاع)، مع توقيت ذكي متكيف، توسيع مساحة العمل مع إبقاء الشريط العلوي ظاهراً، ملء الشاشة الفعلي، تلميحات المدرب، والوضع الهادئ.'
        },
        {
          code: '10',
          title: 'الحفظ المحلي الفوري (Outbox)، أرشيف Drive للمالك، وتصدير USB مشفّر',
          detail:
            'تُحفظ العمليات الحرجة محلياً وتُجدول في قائمة المزامنة الآمنة (Outbox) مع منع تكرار الإيصالات فور عودة الاتصال. يظل ربط Google Drive مقتصراً على حساب المالك المركزي فقط، ويمكن تصدير ملف متدرب واحد مشفّراً بكلمة مرور (AES-256) إلى فلاشة USB من داخل ملفه الشامل.'
        }
      ],
      capabilities: [
        {
          title: 'إحصائية تشغيلية حالية مسجلة',
          summary: `الفروع: ${snap.branchesCount} • البرامج/الخطط: ${snap.programsCount} • الدورات: ${snap.coursesCount} • المتدربون: ${snap.traineesCount} • المدربون: ${snap.trainersCount} • المحصلون: ${snap.collectorsCount}`
        },
        {
          title: 'وسائل الدفع المعتمدة',
          summary: `نقدي بالمركز • فودافون كاش (${snap.vodafoneCash || snap.phone})${snap.instapay ? ` • إنستاباي (${snap.instapay})` : ' • إنستاباي / تحويل بنكي'}`
        },
        {
          title: 'تحديث ذاتي مع تطور النظام',
          summary: 'يتم توليد هذا الكتالوج مباشرة من الحالة الحية للمنصة وبيانات المركز الحالية دون نصوص جامدة.'
        }
      ],
      rules: [
        'لإضافة محاسب جديد: انتقل إلى شاشة المدربين واضغط "حساب محاسب" ليُصدر النظام كود ACC ويدخل المحاسب من نفس بوابة المدرب.',
        'لتطبيق التغييرات السحابية يدوياً على كل الوسائط والسجلات: استخدم زر المزامنة السحابية من الإعدادات أو زر "مزامنة وإصلاح صور الطلاب" في أدوات المتدربين.',
        'يمكن طباعة وحفظ أي كتيب فردي أو الكتالوج الشامل بصيغة PDF وتوزيعه على الطلاب أو أولياء الأمور أو فريق العمل.'
      ]
    }
  };

  return {
    snapshot: snap,
    generatedDateLabel,
    books,
    portalLinks,
    adminSecrets
  };
}

export function buildPrintableGuideHtml(
  role: GuideRole,
  partial?: Partial<PlatformLiveSnapshot>,
  includeAllRolesInCatalog = true
): string {
  const catalog = buildPlatformGuideCatalog(partial);
  const { snapshot, generatedDateLabel, books, portalLinks, adminSecrets } = catalog;
  const targetBooks: RoleGuideBook[] =
    role === 'catalog' && includeAllRolesInCatalog
      ? [books.catalog, books.trainer, books.collector, books.parent, books.student]
      : [books[role]];

  const hasLiveCounts =
    snapshot.traineesCount > 0 || snapshot.coursesCount > 0 || snapshot.branchesCount > 0;

  const statsHtml = hasLiveCounts
    ? `
      <div class="stats-grid">
        <div class="stat-box"><div class="stat-num">${snapshot.branchesCount}</div><div class="stat-lbl">الفروع</div></div>
        <div class="stat-box"><div class="stat-num">${snapshot.coursesCount}</div><div class="stat-lbl">المسارات والدورات</div></div>
        <div class="stat-box"><div class="stat-num">${snapshot.traineesCount}</div><div class="stat-lbl">المتدربون</div></div>
        <div class="stat-box"><div class="stat-num">${snapshot.trainersCount}</div><div class="stat-lbl">المدربون</div></div>
        <div class="stat-box"><div class="stat-num">${snapshot.collectorsCount}</div><div class="stat-lbl">حسابات التحصيل (ACC)</div></div>
      </div>
    `
    : '';

  const sectionsHtml = targetBooks
    .map(
      (book, idx) => `
      <section class="book-section ${idx > 0 ? 'page-break' : ''}">
        <div class="section-header">
          <div>
            <div class="section-tag">${escapeHtml(book.audience)}</div>
            <h2>${escapeHtml(book.title)}</h2>
            <p class="section-sub">${escapeHtml(book.subtitle)}</p>
          </div>
          <div class="portal-box">
            <div class="portal-label">رابط الوصول المباشر</div>
            <div class="portal-name">${escapeHtml(book.portalLabel)}</div>
            <div class="portal-url" dir="ltr">${escapeHtml(book.portalPath)}</div>
          </div>
        </div>

        <div class="rule-banner">
          <strong>قاعدة الدخول المعتمدة:</strong> ${escapeHtml(book.credentialsRule)}
        </div>

        <h3>خطوات التشغيل والاستخدام</h3>
        <table class="steps-table">
          <thead>
            <tr>
              <th style="width: 54px;">الخطوة</th>
              <th style="width: 210px;">البند</th>
              <th>التعليمات التفصيلية</th>
            </tr>
          </thead>
          <tbody>
            ${book.steps
              .map(
                (st) => `
              <tr>
                <td class="step-num">${escapeHtml(st.code)}</td>
                <td class="step-title">${escapeHtml(st.title)}</td>
                <td>${escapeHtml(st.detail)}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>

        <h3>أبرز الإمكانيات والخدمات</h3>
        <div class="caps-grid">
          ${book.capabilities
            .map(
              (cap) => `
            <div class="cap-card">
              <div class="cap-title">${escapeHtml(cap.title)}</div>
              <div class="cap-desc">${escapeHtml(cap.summary)}</div>
            </div>
          `
            )
            .join('')}
        </div>

        <h3>تنبيهات وقواعد هامة</h3>
        <ul class="rules-list">
          ${book.rules.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
        </ul>
      </section>
    `
    )
    .join('');

  const secretsTableHtml =
    role === 'catalog' && adminSecrets.length > 0
      ? `
      <section class="book-section page-break">
        <div class="section-header">
          <div>
            <div class="section-tag">سري — مخصص للإدارة العليا فقط</div>
            <h2>الأكواد السرية، الاختصارات، وإعدادات التحكم</h2>
            <p class="section-sub">مرجع الأرقام السرية وعدد النقرات والاختصارات المعتمدة لتشغيل المنصة والمعمل وتطبيق سطح المكتب</p>
          </div>
        </div>
        <table class="steps-table">
          <thead>
            <tr>
              <th style="width: 210px;">البند</th>
              <th style="width: 170px;">الكود / الاختصار</th>
              <th>الشرح وطريقة الاستخدام</th>
            </tr>
          </thead>
          <tbody>
            ${adminSecrets
              .map(
                (s) => `
              <tr>
                <td class="step-title">${escapeHtml(s.label)}</td>
                <td class="step-num" dir="ltr">${escapeHtml(s.code)}</td>
                <td>${escapeHtml(s.detail)}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </section>
    `
      : '';

  const customGuideHtml =
    role === 'catalog' && (snapshot.customGuideNotes || snapshot.customGuideItems.length > 0)
      ? `
      <section class="book-section">
        <h3>${escapeHtml(snapshot.customGuideTitle || 'تعليمات وملاحظات إضافية من الإدارة')}</h3>
        ${snapshot.customGuideNotes ? `<div class="rule-banner">${escapeHtml(snapshot.customGuideNotes).replace(/\n/g, '<br/>')}</div>` : ''}
        ${
          snapshot.customGuideItems.length > 0
            ? `<table class="steps-table">
                <thead>
                  <tr>
                    <th style="width: 200px;">البند</th>
                    <th style="width: 140px;">الكود / القيمة</th>
                    <th>التفاصيل</th>
                  </tr>
                </thead>
                <tbody>
                  ${snapshot.customGuideItems
                    .map(
                      (ci) => `
                    <tr>
                      <td class="step-title">${escapeHtml(ci.title)}</td>
                      <td class="step-num" dir="ltr">${escapeHtml(ci.code || '—')}</td>
                      <td>${escapeHtml(ci.detail)}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>`
            : ''
        }
      </section>
    `
      : '';

  const linksTableHtml =
    role === 'catalog'
      ? `
      ${secretsTableHtml}
      ${customGuideHtml}
      <section class="book-section page-break">
        <div class="section-header">
          <div>
            <div class="section-tag">فهرس الروابط الرسمي</div>
            <h2>روابط وبوابات المنصة المباشرة</h2>
            <p class="section-sub">دليل عناوين الوصول السريع للطلاب، أولياء الأمور، المدربين، المحصلين، والإدارة</p>
          </div>
        </div>
        <table class="steps-table">
          <thead>
            <tr>
              <th style="width: 200px;">البوابة</th>
              <th>الرابط المباشر</th>
              <th style="width: 240px;">الاستخدام</th>
            </tr>
          </thead>
          <tbody>
            ${portalLinks
              .map(
                (l) => `
              <tr>
                <td class="step-title">${escapeHtml(l.label)}</td>
                <td dir="ltr" style="font-family: monospace; font-size: 11px;">${escapeHtml(l.url)}</td>
                <td>${escapeHtml(l.note)}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </section>
    `
      : '';

  const mainTitle =
    role === 'catalog' ? `الكتالوج الشامل ودليل الاستخدام — ${snapshot.centerName}` : `${books[role].title} — ${snapshot.centerName}`;

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(mainTitle)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm 14mm 16mm 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Cairo', 'Tajawal', 'Segoe UI', Tahoma, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 0;
      font-size: 12px;
      line-height: 1.65;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .doc-shell { max-width: 780px; margin: 0 auto; padding: 12px 6px; }
    .doc-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 12px;
      margin-bottom: 14px;
    }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand img {
      width: 56px;
      height: 56px;
      object-fit: contain;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 4px;
      background: #fff;
    }
    .brand h1 { margin: 0; font-size: 18px; font-weight: 800; color: #0f172a; }
    .brand .sub { margin: 2px 0 0; font-size: 11px; color: #475569; font-weight: 600; }
    .meta-col { text-align: left; font-size: 10.5px; color: #475569; }
    .meta-col div { margin-bottom: 2px; }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 8px;
      margin-bottom: 14px;
    }
    .stat-box {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 8px;
      text-align: center;
      background: #f8fafc;
    }
    .stat-num { font-size: 16px; font-weight: 800; color: #0f172a; font-variant-numeric: tabular-nums; }
    .stat-lbl { font-size: 10px; color: #475569; font-weight: 600; }
    .book-section { margin-bottom: 18px; }
    .page-break { page-break-before: always; padding-top: 4px; }
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 12px 14px;
      background: #f8fafc;
      margin-bottom: 10px;
    }
    .section-tag { font-size: 10px; font-weight: 700; color: #b45309; margin-bottom: 2px; }
    .section-header h2 { margin: 0; font-size: 16px; font-weight: 800; color: #0f172a; }
    .section-sub { margin: 3px 0 0; font-size: 11px; color: #475569; }
    .portal-box {
      min-width: 210px;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      background: #ffffff;
      padding: 7px 10px;
      text-align: left;
    }
    .portal-label { font-size: 9.5px; color: #64748b; }
    .portal-name { font-size: 11px; font-weight: 700; color: #0f172a; }
    .portal-url { font-size: 10px; color: #1d4ed8; font-family: monospace; word-break: break-all; }
    .rule-banner {
      border: 1px solid #fde68a;
      background: #fffbeb;
      color: #78350f;
      border-radius: 8px;
      padding: 9px 12px;
      font-size: 11.5px;
      margin-bottom: 12px;
    }
    h3 {
      font-size: 12.5px;
      font-weight: 800;
      color: #0f172a;
      margin: 12px 0 6px;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 4px;
    }
    .steps-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 10px;
      font-size: 11.2px;
    }
    .steps-table th {
      background: #f1f5f9;
      color: #0f172a;
      font-weight: 700;
      text-align: right;
      padding: 7px 9px;
      border: 1px solid #cbd5e1;
    }
    .steps-table td {
      padding: 7px 9px;
      border: 1px solid #e2e8f0;
      vertical-align: top;
      color: #1e293b;
    }
    .step-num {
      text-align: center;
      font-weight: 800;
      font-family: monospace;
      color: #b45309;
      background: #fffbeb;
    }
    .step-title { font-weight: 700; color: #0f172a; }
    .caps-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
      margin-bottom: 10px;
    }
    .cap-card {
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 8px 10px;
      background: #ffffff;
    }
    .cap-title { font-weight: 700; font-size: 11.5px; color: #0f172a; margin-bottom: 2px; }
    .cap-desc { font-size: 10.8px; color: #475569; }
    .rules-list { margin: 4px 0 0; padding-right: 18px; color: #334155; font-size: 11px; }
    .rules-list li { margin-bottom: 3px; }
    .doc-footer {
      margin-top: 16px;
      padding-top: 8px;
      border-top: 1px solid #cbd5e1;
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #64748b;
    }
    @media print {
      .doc-shell { padding: 0; max-width: none; }
      tr, .cap-card { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="doc-shell">
    <header class="doc-header">
      <div class="brand">
        <img src="${escapeHtml(snapshot.logoUrl)}" alt="${escapeHtml(snapshot.centerName)}" onerror="this.style.display='none'" />
        <div>
          <h1>${escapeHtml(snapshot.centerName)}</h1>
          <p class="sub">${escapeHtml(snapshot.centerSubtitle)}</p>
        </div>
      </div>
      <div class="meta-col">
        <div><strong>الدليل المعتمد للإصدار:</strong> ${PLATFORM_GUIDE_VERSION}</div>
        <div><strong>تاريخ التحديث التلقائي:</strong> ${escapeHtml(generatedDateLabel)}</div>
        <div><strong>الدعم الفني والمركز:</strong> ${escapeHtml(snapshot.phone)}</div>
      </div>
    </header>

    ${statsHtml}
    ${sectionsHtml}
    ${linksTableHtml}

    <footer class="doc-footer">
      <div>${escapeHtml(snapshot.centerName)} — كتيب الإرشادات والتشغيل المعتمد</div>
      <div dir="ltr">${escapeHtml(snapshot.baseUrl)}</div>
    </footer>
  </div>
</body>
</html>`;
}

export function printGuideAsPdf(htmlContent: string): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const existing = document.getElementById('nagah-guide-print-frame');
    if (existing) existing.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'nagah-guide-print-frame';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '1px';
    iframe.style.height = '1px';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';
    iframe.style.border = '0';

    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) return false;

    doc.open();
    doc.write(htmlContent);
    doc.close();

    const triggerPrint = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {}
      setTimeout(() => {
        try {
          iframe.remove();
        } catch {}
      }, 60000);
    };

    if (iframe.contentWindow?.document.readyState === 'complete') {
      setTimeout(triggerPrint, 250);
    } else {
      iframe.onload = () => setTimeout(triggerPrint, 250);
      setTimeout(triggerPrint, 900);
    }
    return true;
  } catch {
    return false;
  }
}

export function downloadGuideHtmlFile(filename: string, htmlContent: string): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
