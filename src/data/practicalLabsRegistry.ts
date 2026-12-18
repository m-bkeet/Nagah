/**
 * NAGAH MS - Practical Computer Lab Tasks Registry
 * Age-appropriate, step-by-step hands-on practical lab tasks per curriculum lesson
 * Covers Primary (Grade 4, 5, 6), Preparatory (Prep 1, Prep 3 Python/AI), and Secondary 2 Baccalaureate
 */

export interface PracticalLabStep {
  id: string;
  stepNum: number;
  title: string;
  instruction: string;
  points: number;
}

export interface PracticalLabLesson {
  lessonId: string;
  gradeKey: 'grade4' | 'grade5' | 'grade6' | 'prep1' | 'prep3' | 'sec2';
  gradeLabel: string;
  term: 1 | 2;
  lessonTitle: string;
  toolName: string;
  ageLevelLabel: string;
  durationMinutes: number;
  steps: PracticalLabStep[];
}

export const PRACTICAL_LABS_BY_GRADE: Record<string, PracticalLabLesson[]> = {
  grade4: [
    {
      lessonId: 'g4_t1_u1_l1',
      gradeKey: 'grade4',
      gradeLabel: 'الصف الرابع الابتدائي',
      term: 1,
      lessonTitle: 'الدرس 1: أدوات الاستكشافات العلمية (GPS / GPR / Magnetometer)',
      toolName: 'Google Earth / خرائط الأقمار الصناعية + MS Word',
      ageLevelLabel: '9-10 سنوات (تطبيقي مبسط)',
      durationMinutes: 20,
      steps: [
        { id: 'g4_l1_s1', stepNum: 1, title: 'تحديد الموقع بالأقمار الصناعية', instruction: 'افتح خرائط جوجل أو Google Earth وابحث عن الأهرامات أو موقع مدرستك باستخدام GPS/Satellite.', points: 5 },
        { id: 'g4_l1_s2', stepNum: 2, title: 'لقطة شاشة وتسمية الأداة', instruction: 'التقط لقطة شاشة للموقع وألصقها في مستند Word واكتب تحته اسم الأداة المناسبة (GPS / GPR / Magnetometer).', points: 5 },
        { id: 'g4_l1_s3', stepNum: 3, title: 'حفظ الملف باسم الطالب', instruction: 'احفظ المستند على سطح المكتب باسمك وكودك داخل مجلد المعمل.', points: 5 }
      ]
    },
    {
      lessonId: 'g4_t1_u1_l2',
      gradeKey: 'grade4',
      gradeLabel: 'الصف الرابع الابتدائي',
      term: 1,
      lessonTitle: 'الدرس 2: التكنولوجيا وتطورها التاريخي',
      toolName: 'MS Paint / PowerPoint (خط زمني مصور)',
      ageLevelLabel: '9-10 سنوات (تطبيقي مبسط)',
      durationMinutes: 20,
      steps: [
        { id: 'g4_l2_s1', stepNum: 1, title: 'إنشاء 4 مربعات للعصور', instruction: 'افتح الرسام Paint أو PowerPoint واقسم الصفحة إلى 4 أجزاء: ما قبل الميكانيكي، الميكانيكي، الكهروميكانيكي، الإلكتروني.', points: 5 },
        { id: 'g4_l2_s2', stepNum: 2, title: 'كتابة مثال لكل عصر', instruction: 'اكتب أداة واحدة مميزة لكل عصر (أباكوس، آلة باسكالين، الهاتف، الحاسب المحمول).', points: 5 },
        { id: 'g4_l2_s3', stepNum: 3, title: 'تلوين وحفظ الخط الزمني', instruction: 'نسق الألوان واحفظ البطاقة بصيغة PNG.', points: 5 }
      ]
    },
    {
      lessonId: 'g4_t1_u1_l3',
      gradeKey: 'grade4',
      gradeLabel: 'الصف الرابع الابتدائي',
      term: 1,
      lessonTitle: 'الدرس 3: مكونات جهاز الكمبيوتر (إدخال وإخراج)',
      toolName: 'فحص أجهزة المعمل + جدول تصنيف Word',
      ageLevelLabel: '9-10 سنوات (تطبيقي مبسط)',
      durationMinutes: 20,
      steps: [
        { id: 'g4_l3_s1', stepNum: 1, title: 'لمس وتمييز الوحدات فعلياً', instruction: 'أشر على جهازك إلى وحدة إدخال (الفأرة/الكيبورد) ووحدة إخراج (الشاشة/السماعة).', points: 5 },
        { id: 'g4_l3_s2', stepNum: 2, title: 'بناء جدول التصنيف', instruction: 'أنشئ جدولاً من عمودين في Word: Input Devices و Output Devices وسجل 3 أجهزة في كل عمود.', points: 5 },
        { id: 'g4_l3_s3', stepNum: 3, title: 'إضافة تقنية مساعدة', instruction: 'أضف صفاً أخيراً للتكنولوجيا المساعدة مثل قارئ الشاشة Screen Reader أو بطريقة برايل.', points: 5 }
      ]
    },
    {
      lessonId: 'g4_t1_u1_l4',
      gradeKey: 'grade4',
      gradeLabel: 'الصف الرابع الابتدائي',
      term: 1,
      lessonTitle: 'الدرس 4: البرمجيات وأنظمة التشغيل (OS & CPU)',
      toolName: 'Windows Explorer + Task Manager',
      ageLevelLabel: '9-10 سنوات (تطبيقي مبسط)',
      durationMinutes: 20,
      steps: [
        { id: 'g4_l4_s1', stepNum: 1, title: 'فحص مواصفات النظام', instruction: 'اضغط بزر الفأرة الأيمن على This PC واختر Properties لمعرفة نوع نظام التشغيل والمعالج CPU.', points: 5 },
        { id: 'g4_l4_s2', stepNum: 2, title: 'فتح 3 برامج وملاحظة شريط المهام', instruction: 'افتح Word و Paint والآلة الحاسبة معاً وشاهد كيف يدير نظام التشغيل النوافذ.', points: 5 },
        { id: 'g4_l4_s3', stepNum: 3, title: 'تجربة مسار البيانات', instruction: 'اكتب جملة قصيرة في Word وتابع تحولها من لوحة المفاتيح -> نظام التشغيل -> المعالج CPU -> الشاشة.', points: 5 }
      ]
    },
    {
      lessonId: 'g4_t1_u1_l5',
      gradeKey: 'grade4',
      gradeLabel: 'الصف الرابع الابتدائي',
      term: 1,
      lessonTitle: 'الدرس 5: جمع البيانات وتحليلها ورسمها بيانياً',
      toolName: 'Microsoft Excel / Google Sheets',
      ageLevelLabel: '9-10 سنوات (تطبيقي مبسط)',
      durationMinutes: 25,
      steps: [
        { id: 'g4_l5_s1', stepNum: 1, title: 'إدخال بيانات استطلاع الفصل', instruction: 'أدخل في Excel بيانات عن الجهاز المفضل لزملائك (الهاتف 8، اللاب توب 5، التابلت 4).', points: 5 },
        { id: 'g4_l5_s2', stepNum: 2, title: 'إنشاء رسم بياني بالأعمدة', instruction: 'حدد الجدول واختر Insert -> Bar/Column Chart لإظهار النتائج بصرياً.', points: 10 },
        { id: 'g4_l5_s3', stepNum: 3, title: 'كتابة عنوان الرسم وقراءة النتيجة', instruction: 'غيّر عنوان الرسم إلى "أكثر الأجهزة استخداماً" وحدد أعلى عمود.', points: 5 }
      ]
    },
    {
      lessonId: 'g4_t1_u1_l6',
      gradeKey: 'grade4',
      gradeLabel: 'الصف الرابع الابتدائي',
      term: 1,
      lessonTitle: 'الدرس 6: مشكلات شائعة للكمبيوتر وحلولها',
      toolName: 'Ctrl + Alt + Del & Windows Troubleshooting',
      ageLevelLabel: '9-10 سنوات (تطبيقي مبسط)',
      durationMinutes: 20,
      steps: [
        { id: 'g4_l6_s1', stepNum: 1, title: 'محاكاة تهنيج الشاشة', instruction: 'افتح مدير المهام بالاختصار Ctrl + Alt + Del أو Ctrl + Shift + Esc وتعرف على زر End Task.', points: 5 },
        { id: 'g4_l6_s2', stepNum: 2, title: 'تبديل لغة لوحة المفاتيح', instruction: 'جرّب تغيير لغة الكتابة من العربية للإنجليزية باستخدام Alt + Shift.', points: 5 },
        { id: 'g4_l6_s3', stepNum: 3, title: 'استخدام شريط البحث للعثور على ملف', instruction: 'ابحث عن ملفك في مستكشف الملفات عبر مربع Search دون إضاعة الوقت.', points: 5 }
      ]
    },
    {
      lessonId: 'g4_t1_u1_l7',
      gradeKey: 'grade4',
      gradeLabel: 'الصف الرابع الابتدائي',
      term: 1,
      lessonTitle: 'الدرس 7 & 8: خطة جمع البيانات وإعداد التقارير',
      toolName: 'MS Word / PowerPoint',
      ageLevelLabel: '9-10 سنوات (تطبيقي مبسط)',
      durationMinutes: 25,
      steps: [
        { id: 'g4_l7_s1', stepNum: 1, title: 'إنشاء ملف تقرير منسق', instruction: 'اكتب عنوان التقرير وخطواته (جمع بيانات -> تحليل -> عرض رسم بياني) بحجم خط 18.', points: 5 },
        { id: 'g4_l7_s2', stepNum: 2, title: 'إدراج الرسم البياني داخل التقرير', instruction: 'انسخ الرسم البياني من Excel وألصقه داخل مستند Word.', points: 10 },
        { id: 'g4_l7_s3', stepNum: 3, title: 'مراجعة الإملاء وتصدير PDF', instruction: 'تأكد من صحة الكلمات ثم احفظ التقرير بصيغة PDF.', points: 5 }
      ]
    },
    {
      lessonId: 'g4_t1_u2_l4',
      gradeKey: 'grade4',
      gradeLabel: 'الصف الرابع الابتدائي',
      term: 1,
      lessonTitle: 'الوحدة الثانية: البحث الآمن وكلمات المرور القوية',
      toolName: 'Google Chrome (Safe Search) + Password Tester',
      ageLevelLabel: '9-10 سنوات (أمان رقمي عملي)',
      durationMinutes: 25,
      steps: [
        { id: 'g4_u2_s1', stepNum: 1, title: 'اختبار البحث باستخدام علامات التنصيص', instruction: 'ابحث في جوجل عن "تكنولوجيا المعلومات الصف الرابع" داخل علامتي "" وقارن دقة النتائج.', points: 5 },
        { id: 'g4_u2_s2', stepNum: 2, title: 'تمييز الرابط الموثوق (.gov.eg / .edu.eg)', instruction: 'استخرج رابطاً رسمياً من بنك المعرفة المصري EKB أو موقع وزارة التعليم.', points: 5 },
        { id: 'g4_u2_s3', stepNum: 3, title: 'تكوين كلمة مرور قوية من 8 خانات', instruction: 'اكتب نموذجاً لكلمة مرور تحتوي حروفاً كبيرة وصغيرة وأرقاماً ورمزاً (دون وضع بيانات شخصية).', points: 10 }
      ]
    }
  ],

  grade5: [
    {
      lessonId: 'g5_t1_u1_l5',
      gradeKey: 'grade5',
      gradeLabel: 'الصف الخامس الابتدائي',
      term: 1,
      lessonTitle: 'إدارة الملفات والمجلدات والملحقات الرقمية',
      toolName: 'Windows File Explorer',
      ageLevelLabel: '10-11 سنة (مهارات نظام التشغيل)',
      durationMinutes: 20,
      steps: [
        { id: 'g5_l5_s1', stepNum: 1, title: 'إنشاء هيكل مجلدات منظم', instruction: 'أنشئ مجلداً رئيسياً باسمك وبداخله 3 مجلدات: صور، مستندات، عروض.', points: 5 },
        { id: 'g5_l5_s2', stepNum: 2, title: 'تسمية وإظهار امتدادات الملفات', instruction: 'فعّل إظهار File name extensions وميز بين .docx و .xlsx و .jpg.', points: 5 },
        { id: 'g5_l5_s3', stepNum: 3, title: 'نسخ ونقل وحساب السعة', instruction: 'انقل ملفاً من سطح المكتب إلى مجلد المستندات وتحقق من حجمه بالكيلوبايت KB.', points: 5 }
      ]
    },
    {
      lessonId: 'g5_t1_u1_l7',
      gradeKey: 'grade5',
      gradeLabel: 'الصف الخامس الابتدائي',
      term: 1,
      lessonTitle: 'تنظيم البيانات والعمليات الحسابية في Excel',
      toolName: 'Microsoft Excel',
      ageLevelLabel: '10-11 سنة (جداول البيانات)',
      durationMinutes: 25,
      steps: [
        { id: 'g5_l7_s1', stepNum: 1, title: 'بناء جدول درجات بالصفوف والأعمدة', instruction: 'أنشئ جدولاً لـ 4 طلاب مع درجات عملي ونظري وحدد الخلايا A1:D5.', points: 5 },
        { id: 'g5_l7_s2', stepNum: 2, title: 'استخدام معادلة الجمع التلقائي SUM', instruction: 'اكتب في خلية المجموع المعادلة =SUM(B2:C2) واسحبها لباقي الصفوف.', points: 10 },
        { id: 'g5_l7_s3', stepNum: 3, title: 'ترتيب تصاعدي Sort A-Z', instruction: 'رتب أسماء الطلاب أبجدياً باستخدام أداة Sort & Filter.', points: 5 }
      ]
    },
    {
      lessonId: 'g5_t1_u2_l2',
      gradeKey: 'grade5',
      gradeLabel: 'الصف الخامس الابتدائي',
      term: 1,
      lessonTitle: 'حماية البيانات وكشف رسائل التصيد الاحتيالي',
      toolName: 'متصفح الويب + محاكاة فحص الروابط',
      ageLevelLabel: '10-11 سنة (أمن سيبراني)',
      durationMinutes: 20,
      steps: [
        { id: 'g5_u2_s1', stepNum: 1, title: 'فحص قفل الأمان HTTPS', instruction: 'افتح 3 مواقع تعليمية وتحقق من علامة HTTPS في شريط العنوان.', points: 5 },
        { id: 'g5_u2_s2', stepNum: 2, title: 'تمييز رابط التصيد Phishing', instruction: 'قارن بين رابط رسمي ورابط مزيف وحدد 3 علامات تحذيرية (أخطاء إملائية/جائزة وهمية).', points: 5 },
        { id: 'g5_u2_s3', stepNum: 3, title: 'تطبيق قاعدة حقوق الملكية الفكرية', instruction: 'انسخ اقتباساً علمياً قصيراً وأسفل منه اكتب اسم المصدر وتاريخ النشر.', points: 5 }
      ]
    },
    {
      lessonId: 'g5_t2_u3_l6',
      gradeKey: 'grade5',
      gradeLabel: 'الصف الخامس الابتدائي',
      term: 2,
      lessonTitle: 'إنشاء صفحة ويب بسيطة بلغة HTML + Scratch',
      toolName: 'Notepad + Chrome / Scratch',
      ageLevelLabel: '10-11 سنة (برمجة ابتدائية)',
      durationMinutes: 25,
      steps: [
        { id: 'g5_html_s1', stepNum: 1, title: 'كتابة الوسوم الأساسية لصفحة HTML', instruction: 'اكتب في المفكرة <h1>أهلاً بكم في مشروعي</h1> و <p>التعريف بالمادة</p>.', points: 5 },
        { id: 'g5_html_s2', stepNum: 2, title: 'حفظ الصفحة بامتداد .html وعرضها', instruction: 'احفظ الملف باسم index.html وافتحه في المتصفح للتأكد من ظهور العنوان.', points: 10 },
        { id: 'g5_html_s3', stepNum: 3, title: 'إضافة فقرة منسقة بوسم <b>', instruction: 'أضف فقرة تحتوي كلمة بخط عريض وحدث الصفحة بالضغط على F5.', points: 5 }
      ]
    }
  ],

  grade6: [
    {
      lessonId: 'g6_t1_u1_l2',
      gradeKey: 'grade6',
      gradeLabel: 'الصف السادس الابتدائي',
      term: 1,
      lessonTitle: 'تصميم وتوصيل شبكات الحاسوب (Modem / Switch / Router)',
      toolName: 'مخطط رسم الشبكات (PowerPoint / Draw.io)',
      ageLevelLabel: '11-12 سنة (شبكات وأجهزة)',
      durationMinutes: 25,
      steps: [
        { id: 'g6_l2_s1', stepNum: 1, title: 'رسم مخطط الشبكة السلكية واللاسلكية', instruction: 'ارسم مسار الإنترنت من ISP -> Modem -> Router -> Switch -> أجهزة المعمل.', points: 5 },
        { id: 'g6_l2_s2', stepNum: 2, title: 'فحص كابل الإيثرنت وعنوان IP بالمعمل', instruction: 'افتح موجه الأوامر cmd واكتب ipconfig لاستخراج IPv4 الخاص بجهازك.', points: 10 },
        { id: 'g6_l2_s3', stepNum: 3, title: 'التمييز بين السويتش والموزع (Hub vs Switch)', instruction: 'اكتب سطراً يوضح لماذا يعتبر Switch أذكى وأسرع من Hub في الشبكة.', points: 5 }
      ]
    },
    {
      lessonId: 'g6_t1_u1_l4',
      gradeKey: 'grade6',
      gradeLabel: 'الصف السادس الابتدائي',
      term: 1,
      lessonTitle: 'الذكاء الاصطناعي والواقع الافتراضي VR والمعزز AR',
      toolName: 'عرض تفاعلي + أدوات AI آمنة بإشراف المدرب',
      ageLevelLabel: '11-12 سنة (مستقبل رقمي)',
      durationMinutes: 25,
      steps: [
        { id: 'g6_l4_s1', stepNum: 1, title: 'تصنيف أمثلة AI / VR / AR', instruction: 'صنّف 3 تطبيقات عملية (نظارة المحاكاة 3D، فلاتر الكاميرا، المساعد الصوتي) في جدول.', points: 5 },
        { id: 'g6_l4_s2', stepNum: 2, title: 'تصميم بطاقة ذكية للتكنولوجيا المساعدة', instruction: 'صمم بطاقة تشرح كيف يساعد الذكاء الاصطناعي ضعاف البصر أو السمع.', points: 5 },
        { id: 'g6_l4_s3', stepNum: 3, title: 'عرض ومناقشة أمام المجموعة', instruction: 'اعرض فكرتك لمدة دقيقة واحدة مع استخدام مصطلحات الدرس الصحيحة.', points: 5 }
      ]
    },
    {
      lessonId: 'g6_t1_u1_l8',
      gradeKey: 'grade6',
      gradeLabel: 'الصف السادس الابتدائي',
      term: 1,
      lessonTitle: 'تصميم وبرمجة صفحات الويب بلغة HTML',
      toolName: 'VS Code / Notepad + Browser',
      ageLevelLabel: '11-12 سنة (بناء الويب)',
      durationMinutes: 30,
      steps: [
        { id: 'g6_l8_s1', stepNum: 1, title: 'بناء هيكل الصفحة HTML5 الكامل', instruction: 'اكتب الهيكل الأساسي <html> <head> <title> <body> واكتب عنواناً بوسم <h1> ووسم <h2>.', points: 5 },
        { id: 'g6_l8_s2', stepNum: 2, title: 'إضافة صورة ورابط تشعبي', instruction: 'أدرج صورة بوسم <img src="..." alt="..."> ورابطاً بوسم <a href="...">.', points: 10 },
        { id: 'g6_l8_s3', stepNum: 3, title: 'إضافة تنسيق خط وألوان', instruction: 'أضف سمة style="color: navy;" لعنوان الصفحة واعرضها كاملة في المتصفح.', points: 5 }
      ]
    },
    {
      lessonId: 'g6_t1_u2_l3',
      gradeKey: 'grade6',
      gradeLabel: 'الصف السادس الابتدائي',
      term: 1,
      lessonTitle: 'الأمن السيبراني والمصادقة متعددة العوامل MFA',
      toolName: 'إعدادات أمان الحساب + تدريب عملي',
      ageLevelLabel: '11-12 سنة (حماية الحسابات)',
      durationMinutes: 20,
      steps: [
        { id: 'g6_u2_s1', stepNum: 1, title: 'تحديد عوامل المصادقة الثلاثة', instruction: 'اكتب أمثلة لـ: شيء تعرفه (كلمة مرور)، شيء تملكه (كود SMS)، شيء فيك (بصمة).', points: 5 },
        { id: 'g6_u2_s2', stepNum: 2, title: 'مقارنة أنواع البرمجيات الخبيثة', instruction: 'صنف Scareware و Ransomware في بطاقة سريعة وكيف تحمي ملفاتك بالنسخ الاحتياطي.', points: 5 },
        { id: 'g6_u2_s3', stepNum: 3, title: 'تحديد رخصة Creative Commons', instruction: 'اختر صورة مجانية الاستخدام واكتب كيف تنسبها لصاحبها بشكل قانوني.', points: 5 }
      ]
    }
  ],

  prep1: [
    {
      lessonId: 'p1_t1_u1_l1',
      gradeKey: 'prep1',
      gradeLabel: 'الصف الأول الإعدادي',
      term: 1,
      lessonTitle: 'الدرس 1 & 2: التكنولوجيا الخضراء والتحول الرقمي',
      toolName: 'Excel + بوابة مصر الرقمية (استكشاف موجه)',
      ageLevelLabel: '12-13 سنة (تطبيقي إعدادي)',
      durationMinutes: 25,
      steps: [
        { id: 'p1_l1_s1', stepNum: 1, title: 'جدول مقارنة الطاقة والانبعاثات', instruction: 'أنشئ جدولاً في Excel يحسب توفير الورق والكهرباء عند تحويل 500 طلب ورقي إلى التحول الرقمي.', points: 5 },
        { id: 'p1_l1_s2', stepNum: 2, title: 'تحديد أدوات الدفع والخدمات الرقمية', instruction: 'لخص في بطاقة وظيفة كل من: منصة مصر الرقمية، بطاقة ميزة، تطبيق InstaPay.', points: 5 },
        { id: 'p1_l1_s3', stepNum: 3, title: 'شرح دور المستشعرات Sensors', instruction: 'اربط بين 3 مستشعرات (الحرارة/الحركة/الدخان) واستخدامها في المباني الخضراء.', points: 5 }
      ]
    },
    {
      lessonId: 'p1_t1_u1_l3',
      gradeKey: 'prep1',
      gradeLabel: 'الصف الأول الإعدادي',
      term: 1,
      lessonTitle: 'الدرس 3 & 4: أنظمة التشغيل وتثبيت وإزالة البرامج والملحقات',
      toolName: 'Windows Control Panel + Device Manager',
      ageLevelLabel: '12-13 سنة (إدارة النظام)',
      durationMinutes: 25,
      steps: [
        { id: 'p1_l3_s1', stepNum: 1, title: 'فتح لوحة التحكم وفحص البرامج المثبتة', instruction: 'اتبع المسار Control Panel -> Programs -> Uninstall a program وتأكد من طريقة الإزالة الآمنة.', points: 5 },
        { id: 'p1_l3_s2', stepNum: 2, title: 'فك ضغط ملف تثبيت قبل تشغيل SETUP.EXE', instruction: 'فك ضغط ملف .zip في مجلد تجريبي وتعرّف على ملف التشغيل SETUP.EXE.', points: 5 },
        { id: 'p1_l3_s3', stepNum: 3, title: 'تمييز Plug and Play وتعريف الطابعة', instruction: 'افتح Printers & Scanners وتعرف على الفرق بين Local Printer و Network Printer وطباعة Test Page.', points: 10 }
      ]
    },
    {
      lessonId: 'p1_t1_u1_l5',
      gradeKey: 'prep1',
      gradeLabel: 'الصف الأول الإعدادي',
      term: 1,
      lessonTitle: 'الدرس 5 & 6: البريد الإلكتروني والحوسبة السحابية (Drive)',
      toolName: 'Gmail / Google Drive (حساب الطالب)',
      ageLevelLabel: '12-13 سنة (مهارات السحابة)',
      durationMinutes: 25,
      steps: [
        { id: 'p1_l5_s1', stepNum: 1, title: 'إنشاء رسالة بريد إلكتروني احترافية', instruction: 'اضغط Compose واكتب عنوان المستلم وعنوان الرسالة Subject ثم أرفق ملفاً عبر زر Attach.', points: 5 },
        { id: 'p1_l5_s2', stepNum: 2, title: 'إنشاء مجلد مشروع على Google Drive', instruction: 'أنشئ مجلد "المشروع الرقمي" على Drive وارفع ملفاً داخله.', points: 5 },
        { id: 'p1_l5_s3', stepNum: 3, title: 'ضبط صلاحيات المشاركة (Viewer / Commenter / Editor)', instruction: 'اضغط Share وامنح زميلك صلاحية Editor والمعلم صلاحية Viewer ثم انسخ الرابط.', points: 10 }
      ]
    },
    {
      lessonId: 'p1_t1_u2_l3',
      gradeKey: 'prep1',
      gradeLabel: 'الصف الأول الإعدادي',
      term: 1,
      lessonTitle: 'الدرس 8: تصميم قواعد البيانات (Tables, Forms & Queries)',
      toolName: 'Microsoft Access',
      ageLevelLabel: '12-13 سنة (قواعد بيانات عملية)',
      durationMinutes: 30,
      steps: [
        { id: 'p1_db_s1', stepNum: 1, title: 'تصميم جدول في Design View وتعيين المفتاح الأساسي', instruction: 'أنشئ جدول Students بحقول: StudentID (AutoNumber/Primary Key)، StudentName (Short Text)، Arabic (Number)، English (Number).', points: 10 },
        { id: 'p1_db_s2', stepNum: 2, title: 'إنشاء نموذج إدخال Form وإضافة 3 سجلات', instruction: 'من تبويب Create اختر Form وأدخل 3 طلاب بدرجاتهم (مثل سارة وعمر ومنى).', points: 5 },
        { id: 'p1_db_s3', stepNum: 3, title: 'بناء استعلام بشروط Criteria وتشغيله Run', instruction: 'افتح Create -> Query Design وضع في صف Criteria شرط English > 45 And Arabic < 45 ثم اضغط Run.', points: 10 }
      ]
    },
    {
      lessonId: 'p1_t2_u4_l2',
      gradeKey: 'prep1',
      gradeLabel: 'الصف الأول الإعدادي',
      term: 2,
      lessonTitle: 'التيرم الثاني: مقدمة بايثون (المتغيرات والإدخال والإخراج)',
      toolName: 'Python IDLE / OnlineGDB',
      ageLevelLabel: '12-13 سنة (برمجة بايثون)',
      durationMinutes: 30,
      steps: [
        { id: 'p1_py_s1', stepNum: 1, title: 'استقبال اسم الطالب بـ input()', instruction: 'اكتب كود يقرأ الاسم والدرجة باستخدام input() و int(input()).', points: 5 },
        { id: 'p1_py_s2', stepNum: 2, title: 'حساب النسبة المئوية بالمعاملات الحسابية', instruction: 'احسب مجموع مادتين واقسمه على المجموع الكلي ثم اطبعه بـ print().', points: 10 },
        { id: 'p1_py_s3', stepNum: 3, title: 'تشغيل البرنامج وتصحيح الأخطاء', instruction: 'شغّل الكود بالضغط على F5 وجرب إدخال أرقام صحيحة للتأكد من المخرجات.', points: 5 }
      ]
    }
  ],

  prep3: [
    {
      lessonId: 'p3_t1_u1_l1',
      gradeKey: 'prep3',
      gradeLabel: 'الصف الثالث الإعدادي',
      term: 1,
      lessonTitle: 'الدرس 1 & 2: التفكير الحاسوبي وخوارزميات الذكاء الاصطناعي',
      toolName: 'Draw.io / مخطط تدفق Flowchart + Notebook',
      ageLevelLabel: '14-15 سنة (تفكير خوارزمي)',
      durationMinutes: 25,
      steps: [
        { id: 'p3_l1_s1', stepNum: 1, title: 'تطبيق ركائز التفكير الحاسوبي الأربعة', instruction: 'حلّل مشكلة حساب التقدير العام للطالب إلى: Decomposition -> Pattern Recognition -> Abstraction -> Algorithm.', points: 5 },
        { id: 'p3_l1_s2', stepNum: 2, title: 'رسم خريطة تدفق Flowchart واضحة', instruction: 'ارسم خطوات البداية، الإدخال، الشرط (Decision Diamond)، والمخرجات والنهاية.', points: 10 },
        { id: 'p3_l1_s3', stepNum: 3, title: 'تمييز أنواع التعلم الآلي (Supervised vs Unsupervised)', instruction: 'اكتب مثالاً عملياً لكل من التصنيف Classification والتجميع Clustering.', points: 5 }
      ]
    },
    {
      lessonId: 'p3_t1_u1_l3',
      gradeKey: 'prep3',
      gradeLabel: 'الصف الثالث الإعدادي',
      term: 1,
      lessonTitle: 'الدرس 3: السلاسل النصية والقوائم في بايثون (Strings & Lists)',
      toolName: 'Python IDLE / VS Code',
      ageLevelLabel: '14-15 سنة (Python Coding)',
      durationMinutes: 30,
      steps: [
        { id: 'p3_l3_s1', stepNum: 1, title: 'إنشاء قائمة وتعديل عناصرها', instruction: 'أنشئ قائمة scores = [85, 92, 78] واستخدم append() لإضافة درجة جديدة ثم اطبع len(scores).', points: 5 },
        { id: 'p3_l3_s2', stepNum: 2, title: 'التقطيع Slicing ومعالجة النصوص', instruction: 'أنشئ نصاً student = "ahmed_nagah" وطبّق .upper() و .replace("_", " ") ثم اطبع أول 5 أحرف [:5].', points: 10 },
        { id: 'p3_l3_s3', stepNum: 3, title: 'حساب أعلى وأقل درجة والمرور بحلقة for', instruction: 'استخدم حلقة for لطباعة الدرجات أكبر من أو تساوي 80 مع إيجاد max() و sum().', points: 10 }
      ]
    },
    {
      lessonId: 'p3_t1_u1_l4',
      gradeKey: 'prep3',
      gradeLabel: 'الصف الثالث الإعدادي',
      term: 1,
      lessonTitle: 'الدرس 4: الدوال ذات المعاملات في بايثون (Functions with Parameters)',
      toolName: 'Python IDLE / VS Code',
      ageLevelLabel: '14-15 سنة (Python Functions)',
      durationMinutes: 30,
      steps: [
        { id: 'p3_l4_s1', stepNum: 1, title: 'تعريف دالة بـ def ومعاملات', instruction: 'عرّف دالة def calc_grade(score, max_score=100): تعيد النسبة المئوية باستخدام return.', points: 10 },
        { id: 'p3_l4_s2', stepNum: 2, title: 'استدعاء الدالة لـ 3 طلاب مختلفين', instruction: 'استدعِ calc_grade() بثلاث درجات مختلفة وخزن القيمة العائدة في متغير.', points: 5 },
        { id: 'p3_l4_s3', stepNum: 3, title: 'تحديد التقدير داخل الدالة', instruction: 'أضف if/elif/else لإرجاع التقدير ("Excellent", "Very Good", "Pass") وطباعته.', points: 10 }
      ]
    },
    {
      lessonId: 'p3_t1_u1_l5',
      gradeKey: 'prep3',
      gradeLabel: 'الصف الثالث الإعدادي',
      term: 1,
      lessonTitle: 'الدرس 5: معالجة أخطاء المدخلات بـ (try / except)',
      toolName: 'Python IDLE / VS Code',
      ageLevelLabel: '14-15 سنة (Error Handling)',
      durationMinutes: 30,
      steps: [
        { id: 'p3_l5_s1', stepNum: 1, title: 'حماية قراءة الرقم بـ try / except ValueError', instruction: 'اكتب كتلة try لقراءة العمر كـ int(input()) والتقاط ValueError برسالة واضحة عند كتابة حروف.', points: 10 },
        { id: 'p3_l5_s2', stepNum: 2, title: 'منع القسمة على صفر ZeroDivisionError', instruction: 'أضف كتلة except ZeroDivisionError عند حساب المتوسط وتجربتها بإدخال 0.', points: 10 },
        { id: 'p3_l5_s3', stepNum: 3, title: 'استخدام حلقة while True للتحقق المستمر', instruction: 'كرر السؤال حتى يدخل المستخدم رقماً صحيحاً ثم break.', points: 5 }
      ]
    },
    {
      lessonId: 'p3_t1_u2_l1',
      gradeKey: 'prep3',
      gradeLabel: 'الصف الثالث الإعدادي',
      term: 1,
      lessonTitle: 'الوحدة الثانية: التنبؤ بنماذج AI والأمان والملكية الفكرية',
      toolName: 'Python / محاكاة جدول التدريب والاختبار',
      ageLevelLabel: '14-15 سنة (AI Prediction & Ethics)',
      durationMinutes: 25,
      steps: [
        { id: 'p3_u2_s1', stepNum: 1, title: 'تقسيم البيانات Training Set vs Test Set', instruction: 'قسّم قائمة من 10 قراءات إلى 8 للتدريب (80%) و 2 للاختبار (20%) في بايثون.', points: 5 },
        { id: 'p3_u2_s2', stepNum: 2, title: 'بناء قاعدة تنبؤ خطية بسيطة', instruction: 'اكتب دالة تتنبأ بالدرجة المتوقعة بناءً على ساعات المذاكرة (مثلاً y = 10*hours + 40).', points: 10 },
        { id: 'p3_u2_s3', stepNum: 3, title: 'فحص التحيز وحقوق الملكية الفكرية', instruction: 'اكتب 3 ضوابط لعدم استخدام بيانات مسروقة أو متحيزة أثناء تدريب النموذج.', points: 5 }
      ]
    }
  ],

  sec2: [
    {
      lessonId: 's2_t1_u1_l1',
      gradeKey: 'sec2',
      gradeLabel: 'الصف الثاني الثانوي (٢ بكالوريا لغات)',
      term: 1,
      lessonTitle: 'Unit 1 (1-1..1-4): Cloud/Edge AI, Bias & XAI Ethics',
      toolName: 'Python Notebook / Decision Audit Sheet',
      ageLevelLabel: '16-17 سنة (Baccalaureate Track)',
      durationMinutes: 30,
      steps: [
        { id: 's2_u1_s1', stepNum: 1, title: 'مقارنة معالجة Cloud vs Edge AI بزمن الاستجابة', instruction: 'أنشئ جدول مقارنة عملي لتطبيق ذاتي القيادة (Edge) وتطبيق ترجمة سحابية (Cloud) مع حساب Latency.', points: 5 },
        { id: 's2_u1_s2', stepNum: 2, title: 'اكتشاف Proxy Variables والتحيز الخوارزمي', instruction: 'افحص مجموعة بيانات قبول وظائف محددة واكتشف المتغير الوكيل المسبب للتحيز ثم احذفه.', points: 10 },
        { id: 's2_u1_s3', stepNum: 3, title: 'تحويل نموذج Black-box إلى Explainable AI', instruction: 'اكتب كود بايثون بسيطاً يطبع سبب كل قرار قبول/رفض (Feature Weights) لضمان الشفافية XAI.', points: 10 }
      ]
    },
    {
      lessonId: 's2_t1_u2_l1',
      gradeKey: 'sec2',
      gradeLabel: 'الصف الثاني الثانوي (٢ بكالوريا لغات)',
      term: 1,
      lessonTitle: 'Unit 2 (2-1): Cryptography, Digital Signature & Hashing',
      toolName: 'Python (hashlib) + Browser TLS Inspector',
      ageLevelLabel: '16-17 سنة (Cybersecurity Lab)',
      durationMinutes: 30,
      steps: [
        { id: 's2_c1_s1', stepNum: 1, title: 'فحص شهادة HTTPS / TLS في المتصفح', instruction: 'افتح أداة المطور (Security Tab) لأي موقع بنكي/تعليمي واستخرج اسم الـ CA وتاريخ صلاحية الشهادة.', points: 5 },
        { id: 's2_c1_s2', stepNum: 2, title: 'توليد Hash SHA-256 بالبايثون وكشف التلاعب', instruction: 'استخدم hashlib.sha256() لعمل Hash لرسالة ثم غيّر حرفاً واحداً ولاحظ تغير الـ Digest بالكامل.', points: 10 },
        { id: 's2_c1_s3', stepNum: 3, title: 'محاكاة التحقق بالمفتاح العام والخاص', instruction: 'اشرح بخطوات عملية كيف يضمن التوقيع الرقمي: Integrity + Authentication + Non-repudiation.', points: 5 }
      ]
    },
    {
      lessonId: 's2_t1_u2_l2',
      gradeKey: 'sec2',
      gradeLabel: 'الصف الثاني الثانوي (٢ بكالوريا لغات)',
      term: 1,
      lessonTitle: 'Unit 2 (2-2 & 2-3): Defense in Depth, DMZ & Risk Matrix',
      toolName: 'Excel Risk Calculator + Architecture Sketch',
      ageLevelLabel: '16-17 سنة (Network Security & Risk)',
      durationMinutes: 30,
      steps: [
        { id: 's2_c2_s1', stepNum: 1, title: 'تخطيط منطقة DMZ في الشبكة', instruction: 'ضع خادم الويب العام في DMZ وخادم قاعدة البيانات في الشبكة الداخلية مع تحديد قواعد Firewall.', points: 10 },
        { id: 's2_c2_s2', stepNum: 2, title: 'حساب مصفوفة المخاطر (Risk = Impact × Likelihood)', instruction: 'ابنِ جدولاً في Excel لـ 4 مخاطر سيبرانية واحسب Risk Score وحدد أولوية الاستجابة (Mitigate/Transfer).', points: 10 },
        { id: 's2_c2_s3', stepNum: 3, title: 'ترتيب مراحل الاستجابة للحوادث الستة', instruction: 'رتب خطوات Incident Response عملياً لسيناريو تسريب بيانات أو هجوم DDoS.', points: 5 }
      ]
    },
    {
      lessonId: 's2_t1_u3_l1',
      gradeKey: 'sec2',
      gradeLabel: 'الصف الثاني الثانوي (٢ بكالوريا لغات)',
      term: 1,
      lessonTitle: 'Unit 3 (3-1..3-3): Three-Tier Architecture, HTTP & Frontend',
      toolName: 'Browser DevTools (Network Tab) + HTML/CSS/JS',
      ageLevelLabel: '16-17 سنة (Web Engineering Lab)',
      durationMinutes: 35,
      steps: [
        { id: 's2_w1_s1', stepNum: 1, title: 'تتبع طلبات GET و POST وحالات 200/404 في DevTools', instruction: 'افتح Network Tab، نفذ بحثاً في صفحة ويب، والتقط Status Code 200 وبيانات JSON المسترجعة.', points: 10 },
        { id: 's2_w1_s2', stepNum: 2, title: 'بناء واجهة دلالية متجاوبة (Semantic HTML + Mobile-First)', instruction: 'اكتب صفحة بها <header>, <main>, <article>, <footer> مع قواعد CSS متجاوبة للهاتف.', points: 10 },
        { id: 's2_w1_s3', stepNum: 3, title: 'ربط سلوك JavaScript وتفاعل المستخدم', instruction: 'أضف حدث click يتحقق من مدخلات نموذج ويحدث DOM دون إعادة تحميل الصفحة.', points: 10 }
      ]
    },
    {
      lessonId: 's2_t1_u4_l2',
      gradeKey: 'sec2',
      gradeLabel: 'الصف الثاني الثانوي (٢ بكالوريا لغات)',
      term: 1,
      lessonTitle: 'Unit 4 (4-1..4-4): UX Wireframe, CRAP & A/B Testing',
      toolName: 'Figma / Excalidraw + Google Analytics KPI Sheet',
      ageLevelLabel: '16-17 سنة (UX & Product Lab)',
      durationMinutes: 30,
      steps: [
        { id: 's2_ux_s1', stepNum: 1, title: 'تصميم Persona + Wireframe وتطبيق مبادئ CRAP', instruction: 'صمم Wireframe لصفحة تسجيل دورة مطبقاً Contrast, Repetition, Alignment, Proximity.', points: 10 },
        { id: 's2_ux_s2', stepNum: 2, title: 'حساب KPIs الكمية (Bounce Rate & CVR)', instruction: 'احسب Conversion Rate = (Conversions / Visits) × 100 وقارن بين النسختين في تجربة A/B Testing.', points: 10 },
        { id: 's2_ux_s3', stepNum: 3, title: 'تطبيق دورة التحسين التكرارية PDCA', instruction: 'حدّد عنصراً واحداً للتغيير (Button Color/Copy) وصغ خطة PDCA لاختبار التحسن.', points: 5 }
      ]
    }
  ]
};

/**
 * Resolves the closest curriculum gradeKey for practical labs from group/course names.
 */
export function resolvePracticalLabGradeKey(hintText?: string): 'grade4' | 'grade5' | 'grade6' | 'prep1' | 'prep3' | 'sec2' {
  const norm = String(hintText || '')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');

  if (/بكالوريا|ثانوي|ثانيه ثانوي|ثاني ثانوي|2 ثانوي|sec2|sec 2|baccalaureate/.test(norm)) {
    return 'sec2';
  }
  if (/ثالث اعدادي|تالته اعدادي|ثالثه اعدادي|3 اعدادي|prep 3|prep3|grade 9/.test(norm)) {
    return 'prep3';
  }
  if (/اول اعدادي|اولي اعدادي|1 اعدادي|prep 1|prep1|grade 7/.test(norm)) {
    return 'prep1';
  }
  if (/سادس|سادسه|6 ابتدائي|grade 6/.test(norm)) {
    return 'grade6';
  }
  if (/خامس|خامسه|5 ابتدائي|grade 5/.test(norm)) {
    return 'grade5';
  }
  return 'grade4';
}

export function getPracticalLabsForGrade(gradeKey: string): PracticalLabLesson[] {
  return PRACTICAL_LABS_BY_GRADE[gradeKey] || PRACTICAL_LABS_BY_GRADE.grade4;
}
