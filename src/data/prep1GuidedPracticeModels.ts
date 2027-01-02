import type { RevisionExamModel, RevisionQuestion } from './grade6IctFinalRevision';

export const PREP1_GUIDED_MODELS_PDF_URL = '/assets/aistudio/Prep1_Models_With_Answers_60507ea2.pdf';

type RawMcq = [unit: number, lesson: number, text: string, textAr: string, options: string[], optionsAr: string[], ansIdx: number, expAr: string];
type RawSci = [unit: number, lesson: number, text: string, textAr: string, ansEn: string, ansAr: string, keywords: string[], expAr: string];
type RawCorr = [unit: number, lesson: number, text: string, underlinedEn: string, textAr: string, underlinedAr: string, ansEn: string, ansAr: string, keywords: string[], expAr: string];
type RawShort = [unit: number, lesson: number, text: string, textAr: string, ansEn: string, ansAr: string, keywords: string[], expAr: string];

function makeGuidedModel(
  modelNumber: number,
  mcqs: RawMcq[],
  scis: RawSci[],
  corrs: RawCorr[],
  shorts: RawShort[]
): RevisionExamModel {
  const q1: RevisionQuestion[] = mcqs.map(([unit, lesson, text, textAr, options, optionsAr, ansIdx, expAr], i) => ({
    id: `p1-guided-m${modelNumber}-q${i + 1}`,
    sourceNo: i + 1,
    type: 'mcq',
    unit,
    lesson,
    text,
    textAr,
    options,
    optionsAr,
    correctAnswer: options[ansIdx],
    correctAnswerEn: options[ansIdx],
    correctAnswerAr: optionsAr[ansIdx],
    explanationAr: expAr,
    explanationEn: expAr,
    thinkingSeconds: 8
  }));
  const q2: RevisionQuestion[] = scis.map(([unit, lesson, text, textAr, ansEn, ansAr, keywords, expAr], i) => ({
    id: `p1-guided-m${modelNumber}-q${i + 6}`,
    sourceNo: i + 6,
    type: 'scientific_term',
    unit,
    lesson,
    text,
    textAr,
    options: [],
    optionsAr: [],
    correctAnswer: ansEn,
    correctAnswerEn: ansEn,
    correctAnswerAr: ansAr,
    keywords,
    explanationAr: expAr,
    explanationEn: expAr,
    thinkingSeconds: 10
  }));
  const q3: RevisionQuestion[] = corrs.map(([unit, lesson, text, underlinedWord, textAr, underlinedWordAr, ansEn, ansAr, keywords, expAr], i) => ({
    id: `p1-guided-m${modelNumber}-q${i + 11}`,
    sourceNo: i + 11,
    type: 'correct_underlined',
    unit,
    lesson,
    text,
    textAr,
    underlinedWord,
    underlinedWordAr,
    options: [],
    optionsAr: [],
    correctAnswer: ansEn,
    correctAnswerEn: ansEn,
    correctAnswerAr: ansAr,
    keywords,
    explanationAr: expAr,
    explanationEn: expAr,
    thinkingSeconds: 10
  }));
  const q4: RevisionQuestion[] = shorts.map(([unit, lesson, text, textAr, ansEn, ansAr, keywords, expAr], i) => ({
    id: `p1-guided-m${modelNumber}-q${i + 16}`,
    sourceNo: i + 16,
    type: 'short_answer',
    unit,
    lesson,
    text,
    textAr,
    options: [],
    optionsAr: [],
    correctAnswer: ansEn,
    correctAnswerEn: ansEn,
    correctAnswerAr: ansAr,
    keywords,
    explanationAr: expAr,
    explanationEn: expAr,
    thinkingSeconds: 15
  }));

  return {
    id: `ict-p1-t1-guided-model-${modelNumber}`,
    deterministicId: `rev-prep1-guided-model-${modelNumber}`,
    category: 'guided',
    categoryLabelAr: 'النماذج الاسترشادية (النظام الجديد — 4 أقسام)',
    modelNumber,
    title: `ICT Prep 1 - Guided Practice Model (${modelNumber})`,
    titleAr: `النموذج الاسترشادي (${modelNumber}) — الصف الأول الإعدادي ICT (الترم الأول)`,
    description: `نموذج استرشادي رسمي (20 سؤال: 5 اختياري + 5 مصطلح علمي + 5 تصحيح كلمة تحتها خط + 5 أسئلة مقالية) مطابق لنظام الامتحان الجديد مع ترجمة وتصحيح مرن.`,
    gradeKey: 'prep1',
    gradeLabel: 'الصف الأول الإعدادي',
    subject: 'ICT',
    durationMinutes: 30,
    questions: [...q1, ...q2, ...q3, ...q4]
  };
}

export const PREP1_GUIDED_PRACTICE_MODELS: RevisionExamModel[] = [
  // ==================== MODEL 1 ====================
  makeGuidedModel(
    1,
    [
      [1, 1, 'Green technology is sometimes referred to as .......................... technology.', 'تُسمّى التكنولوجيا الخضراء أحياناً بالتكنولوجيا .......................... .', ['harmful', 'sustainable', 'traditional', 'complex'], ['ضارة', 'مستدامة', 'تقليدية', 'معقدة'], 1, 'التكنولوجيا الخضراء تُعرف أيضاً بالتكنولوجيا المستدامة أو النظيفة.'],
      [1, 2, 'An example of digital services provided by the Egyptian state is .......................... portal.', 'مثال على الخدمات الرقمية التي تقدمها الدولة المصرية بوابة .......................... .', ['Digital Egypt', 'Video Games', 'Social Media', 'Online Shopping'], ['مصر الرقمية', 'ألعاب الفيديو', 'وسائل التواصل', 'التسوق الإلكتروني'], 0, 'منصة مصر الرقمية تقدم الخدمات الحكومية الإلكترونية للمواطنين.'],
      [1, 3, 'The software responsible for managing computer hardware and software is .......................... .', 'البرنامج المسؤول عن إدارة المكونات المادية والبرمجية للكمبيوتر هو .......................... .', ['Word Processor', 'Web Browser', 'Operating System', 'Paint'], ['معالج النصوص', 'متصفح الويب', 'نظام التشغيل', 'الرسام'], 2, 'نظام التشغيل يدير العتاد ويشغّل التطبيقات.'],
      [1, 5, 'One of the most popular free email service providers is .......................... .', 'من أشهر مزودي خدمة البريد الإلكتروني المجانية .......................... .', ['Excel', 'Access', 'Paint', 'Gmail'], ['إكسل', 'أكسس', 'الرسام', 'جيميل Gmail'], 3, 'Gmail من أشهر خدمات البريد الإلكتروني المجانية من جوجل.'],
      [2, 8, 'To store, organize, and retrieve data efficiently, we use database software like .......................... .', 'لتخزين وتنظيم واسترجاع البيانات بكفاءة نستخدم برامج قواعد البيانات مثل .......................... .', ['Microsoft Access', 'Google Meet', 'WinRAR', 'WordPad'], ['مايكروسوفت أكسس', 'جوجل ميت', 'وينرار', 'ووردباد'], 0, 'Microsoft Access مخصص لإنشاء وإدارة قواعد البيانات.']
    ],
    [
      [1, 1, 'Devices used to rationalize water and electricity consumption by detecting objects.', 'أجهزة تُستخدم لترشيد استهلاك المياه والكهرباء عن طريق استشعار الأجسام.', 'Sensors|Body sensors', 'المستشعرات', ['sensor', 'body sensor', 'مستشعر', 'حساس'], 'المستشعرات تتحكم تلقائياً في تدفق المياه والإضاءة.'],
      [1, 2, 'Integrating digital technology into all aspects of work to improve efficiency and services.', 'دمج التكنولوجيا الرقمية في جميع جوانب العمل لتحسين الكفاءة والخدمات.', 'Digital transformation', 'التحول الرقمي', ['digital', 'transformation', 'تحول', 'رقمي'], 'التحول الرقمي يرفع الإنتاجية ويقلل التكلفة.'],
      [1, 4, 'A small program installed automatically by the OS to recognize a new peripheral device.', 'برنامج صغير يثبته نظام التشغيل تلقائياً للتعرف على جهاز طرفي جديد.', 'Driver|Device driver', 'التعريف (Driver)', ['driver', 'تعريف'], 'التعريف يساعد نظام التشغيل على التواصل مع الأجهزة الملحقة.'],
      [2, 6, 'A service that allows storing, sharing, and accessing files online anytime and anywhere.', 'خدمة تتيح تخزين ومشاركة والوصول إلى الملفات عبر الإنترنت في أي وقت ومكان.', 'Cloud storage', 'التخزين السحابي', ['cloud', 'storage', 'تخزين', 'سحابي'], 'التخزين السحابي يحفظ الملفات على خوادم عبر الإنترنت.'],
      [2, 8, 'A field in a database table used to uniquely identify each record without duplication.', 'حقل في جدول قاعدة البيانات يُستخدم لتمييز كل سجل بشكل فريد دون تكرار.', 'Primary Key', 'المفتاح الأساسي', ['primary', 'key', 'مفتاح', 'أساسي', 'اساسي'], 'المفتاح الأساسي لا تتكرر قيمته أبداً داخل الجدول.']
    ],
    [
      [1, 1, 'Traditional cars help reduce environmental pollution and protect the environment.', 'Traditional cars', 'تساعد السيارات التقليدية في تقليل التلوث البيئي وحماية البيئة.', 'السيارات التقليدية', 'Electric cars|Electric vehicles', 'السيارات الكهربائية', ['electric', 'ev', 'كهربائية', 'كهربائيه'], 'السيارات الكهربائية تعمل بالبطاريات وتقلل الانبعاثات الضارة.'],
      [1, 3, 'Smart TVs operate on operating systems such as Windows.', 'Windows', 'تعمل أجهزة التلفزيون الذكية بأنظمة تشغيل مثل Windows.', 'Windows', 'Android TV|Tizen|WebOS', 'Android TV أو Tizen أو WebOS', ['android', 'tizen', 'webos'], 'التلفزيونات الذكية تعمل بأنظمة Android TV و Tizen و WebOS.'],
      [1, 4, 'To uninstall a program in Windows, we use a word processor.', 'word processor', 'لإلغاء تثبيت برنامج في ويندوز نستخدم معالج النصوص.', 'معالج النصوص', 'Control Panel|Settings', 'لوحة التحكم (Control Panel)', ['control panel', 'panel', 'settings', 'لوحة التحكم', 'تحكم', 'إعدادات'], 'يتم حذف البرامج من لوحة التحكم Control Panel.'],
      [1, 5, 'The symbol separating the username and domain name in an email address is #.', '#', 'الرمز الذي يفصل بين اسم المستخدم واسم النطاق في عنوان البريد الإلكتروني هو #.', '#', '@', '@', ['@', 'at'], 'يفصل رمز @ بين اسم المستخدم واسم النطاق.'],
      [2, 7, 'To hold live video meetings and share your screen with classmates, we use Excel.', 'Excel', 'لعقد اجتماعات فيديو مباشرة ومشاركة شاشتك مع زملائك نستخدم برنامج Excel.', 'Excel', 'Google Meet|Zoom', 'Google Meet', ['meet', 'google meet', 'zoom', 'جوجل ميت'], 'Google Meet مخصص لمكالمات الفيديو ومشاركة الشاشة.']
    ],
    [
      [1, 1, 'Mention two fields of using green technology in our daily life.', 'اذكر مجالين لاستخدام التكنولوجيا الخضراء في حياتنا اليومية.', 'Renewable energy, smart transport, green buildings, waste recycling, water treatment.', 'الطاقة المتجددة، النقل الذكي، المباني الخضراء، إعادة تدوير المخلفات، معالجة المياه.', ['renewable', 'energy', 'solar', 'wind', 'transport', 'building', 'recycl', 'water', 'طاقة', 'متجددة', 'نقل', 'مباني', 'تدوير', 'مياه'], 'تشمل المجالات: الطاقة المتجددة، المباني الخضراء، النقل الذكي، إعادة التدوير.'],
      [1, 2, 'What is the importance of digital transformation for organizations and companies? (Mention two points).', 'ما أهمية التحول الرقمي للمؤسسات والشركات؟ (اذكر نقطتين).', 'Improving workflow efficiency and reducing costs and errors.', 'تحسين كفاءة العمل وتقليل التكاليف والأخطاء وزيادة الإنتاجية.', ['efficiency', 'cost', 'error', 'productivity', 'quality', 'innovation', 'كفاءة', 'تكاليف', 'أخطاء', 'إنتاجية', 'جودة', 'ابتكار'], 'يرفع الكفاءة والإنتاجية ويقلل التكلفة والأخطاء البشرية.'],
      [1, 3, 'Mention two functions of an operating system.', 'اذكر وظيفتين من وظائف نظام التشغيل.', 'Managing hardware components, managing memory/files, running software, providing security and user interface.', 'إدارة المكونات المادية والملفات والذاكرة وتشغيل البرامج وتوفير الأمان وواجهة المستخدم.', ['hardware', 'memory', 'file', 'software', 'program', 'security', 'interface', 'مادية', 'ذاكرة', 'ملفات', 'برامج', 'أمان', 'واجهة'], 'نظام التشغيل يدير الجهاز والبرامج ويوفر واجهة للمستخدم.'],
      [1, 5, 'Mention two advantages of using email.', 'اذكر ميزتين لاستخدام البريد الإلكتروني.', 'Fast delivery, low/free cost, ease of use, reliability, sending to multiple people.', 'سرعة الإرسال، التكلفة المنخفضة/المجانية، سهولة الاستخدام، إرسال مرفقات.', ['fast', 'speed', 'cost', 'free', 'easy', 'ease', 'reliable', 'attachment', 'سرعة', 'مجاني', 'سهولة', 'تكلفة', 'مرفق'], 'البريد الإلكتروني سريع وسهل ومجاني في معظم الحالات.'],
      [2, 8, 'What is meant by Big Data?', 'ما المقصود بالبيانات الضخمة (Big Data)؟', 'Extremely large, diverse, complex datasets that grow rapidly and are hard to process with traditional tools.', 'مجموعات ضخمة ومتنوعة ومعقدة جداً من البيانات تنمو بسرعة ويصعب معالجتها بالأدوات التقليدية.', ['large', 'huge', 'diverse', 'complex', 'grow', 'traditional', 'ضخمة', 'كبيرة', 'متنوعة', 'تنمو', 'تقليدية'], 'تشمل البيانات المهيكلة وغير المهيكلة وشبه المهيكلة.']
    ]
  ),

  // ==================== MODEL 2 ====================
  makeGuidedModel(
    2,
    [
      [1, 1, 'Reducing waste through reuse and repairing products is called .......................... .', 'يُسمّى تقليل النفايات من خلال إعادة استخدام وإصلاح المنتجات .......................... .', ['pollution', 'digital transformation', 'waste management', 'cloud storage'], ['التلوث', 'التحول الرقمي', 'إدارة المخلفات', 'التخزين السحابي'], 2, 'إدارة المخلفات تشمل إعادة التدوير وتقليل النفايات.'],
      [1, 2, 'An example of electronic payment tools in digital transformation is .......................... .', 'مثال على أدوات الدفع الإلكتروني في التحول الرقمي .......................... .', ['InstaPay', 'Paint', 'Google Meet', 'Access'], ['إنستاباي InstaPay', 'الرسام', 'جوجل ميت', 'أكسس'], 0, 'InstaPay تطبيق دفع إلكتروني مرخص.'],
      [1, 3, 'Desktop and laptop computers use operating systems such as .......................... .', 'تستخدم أجهزة الكمبيوتر المكتبية والمحمولة أنظمة تشغيل مثل .......................... .', ['Android TV', 'Tizen', 'WebOS', 'Microsoft Windows'], ['أندرويد تي في', 'تايزن', 'ويب أو إس', 'مايكروسوفت ويندوز'], 3, 'Microsoft Windows و macOS و Linux للحواسيب الشخصية.'],
      [2, 6, 'One of the most popular cloud storage services provided by Google is .......................... .', 'من أشهر خدمات التخزين السحابي التي تقدمها Google .......................... .', ['Google Drive', 'OneDrive', 'iCloud', 'Dropbox'], ['جوجل درايف', 'ون درايف', 'آي كلاود', 'دروب بوكس'], 0, 'Google Drive خدمة التخزين السحابي الخاصة بشركة Google.'],
      [2, 9, 'In Access, a .......................... is used to enter and edit data through an easy interface.', 'في Access يُستخدم .......................... لإدخال البيانات وتعديلها عبر واجهة سهلة.', ['query', 'form', 'report', 'primary key'], ['الاستعلام', 'النموذج Form', 'التقرير', 'المفتاح الأساسي'], 1, 'النموذج (Form) واجهة رسومية سهلة للتفاعل مع السجلات.']
    ],
    [
      [1, 1, 'Designing buildings using eco-friendly, energy-saving materials and improved insulation.', 'تصميم المباني باستخدام مواد صديقة للبيئة وموفرة للطاقة وعزل محسّن.', 'Green buildings', 'المباني الخضراء', ['green', 'building', 'مباني', 'خضراء'], 'المباني الخضراء تقلل استهلاك الطاقة والمياه.'],
      [1, 2, 'Technological applications combining green technology and digital transformation to reduce pollution.', 'تطبيقات تكنولوجية تجمع بين التكنولوجيا الخضراء والتحول الرقمي لتقليل التلوث.', 'Smart cities|Precision agriculture|Smart grids', 'المدن الذكية / الزراعة الدقيقة', ['smart', 'city', 'cities', 'precision', 'agriculture', 'grid', 'ذكية', 'زراعة'], 'المدن الذكية والزراعة الدقيقة تدمجان التقنيتين معاً.'],
      [1, 3, 'An open-source operating system used in smartphones and tablets.', 'نظام تشغيل مفتوح المصدر يُستخدم في الهواتف الذكية والأجهزة اللوحية.', 'Android', 'أندرويد Android', ['android', 'أندرويد', 'اندرويد'], 'Android نظام مفتوح المصدر من تطوير Google.'],
      [1, 5, 'The first part of an email address chosen by the user to distinguish it from others.', 'الجزء الأول من عنوان البريد الإلكتروني يختاره المستخدم لتمييزه عن الآخرين.', 'Username', 'اسم المستخدم', ['user', 'username', 'اسم المستخدم', 'مستخدم'], 'يأتي اسم المستخدم قبل رمز @ ويجب أن يكون فريداً.'],
      [2, 9, 'A database tool used to search for specific data according to certain criteria.', 'أداة في قاعدة البيانات تُستخدم للبحث عن بيانات محددة وفق معايير معينة.', 'Query', 'الاستعلام (Query)', ['query', 'queries', 'استعلام'], 'الاستعلام يستخرج البيانات المطابقة للشروط.']
    ],
    [
      [1, 1, 'Smart water faucets rely on speakers to turn water on automatically.', 'speakers', 'تعتمد صنابير المياه الذكية على مكبرات الصوت لتشغيل المياه تلقائياً.', 'مكبرات الصوت', 'sensors|body sensors', 'المستشعرات', ['sensor', 'مستشعر', 'حساس'], 'تعتمد الصنابير الذكية على مستشعرات الحركة والجسم.'],
      [1, 2, 'A shared pillar between green technology and digital transformation is increasing harmful emissions.', 'increasing', 'أحد المحاور المشتركة بين التكنولوجيا الخضراء والتحول الرقمي هو زيادة الانبعاثات الضارة.', 'زيادة', 'reducing|decreasing|lowering', 'تقليل', ['reduc', 'decreas', 'lower', 'تقليل', 'خفض'], 'الهدف المشترك هو تقليل الانبعاثات الضارة.'],
      [1, 4, 'Removing unused programs leads to slowing down computer performance.', 'slowing down', 'يؤدي حذف البرامج غير المستخدمة إلى إبطاء أداء الكمبيوتر.', 'إبطاء', 'speeding up|improving|enhancing', 'تحسين / تسريع', ['speed', 'improv', 'enhanc', 'boost', 'تحسين', 'تسريع', 'زيادة'], 'إزالة البرامج غير الضرورية توفر مساحة وتحسّن الأداء.'],
      [1, 5, 'One of the disadvantages of using email is its high financial cost.', 'high financial cost', 'أحد عيوب استخدام البريد الإلكتروني هو تكلفته المالية العالية.', 'تكلفته المالية العالية', 'free|low cost|spam|hacking', 'مجاني / منخفض التكلفة', ['free', 'low cost', 'cheap', 'spam', 'hack', 'مجاني', 'منخفض', 'مزعجة', 'اختراق'], 'البريد الإلكتروني مجاني أو منخفض التكلفة في معظم الحالات.'],
      [2, 8, 'In Access, Datasheet View is used to define field names and their data types.', 'Datasheet View', 'في Access تُستخدم طريقة عرض ورقة البيانات لتحديد أسماء الحقول وأنواع بياناتها.', 'ورقة البيانات', 'Design View', 'عرض التصميم (Design View)', ['design', 'تصميم'], 'Design View مخصصة لتعريف الحقول وأنواع البيانات والمفتاح الأساسي.']
    ],
    [
      [1, 1, 'What is meant by Green Technology?', 'ما المقصود بالتكنولوجيا الخضراء؟', 'Eco-friendly technology aiming to protect the environment and save resources.', 'تكنولوجيا صديقة للبيئة تهدف إلى حماية البيئة وترشيد الموارد.', ['eco', 'environment', 'protect', 'save', 'resource', 'sustainable', 'clean', 'بيئة', 'حماية', 'موارد', 'صديقة', 'نظيفة'], 'تسمى أيضاً التكنولوجيا النظيفة أو المستدامة.'],
      [1, 2, 'Mention two tools of digital transformation.', 'اذكر أداتين من أدوات التحول الرقمي.', 'Electronic payment apps (InstaPay, Meeza), Digital Egypt portal, Zoom/Google Meet, cloud computing, AI.', 'تطبيقات الدفع الإلكتروني (InstaPay)، منصة مصر الرقمية، Google Meet، الحوسبة السحابية.', ['instapay', 'meeza', 'digital egypt', 'zoom', 'meet', 'cloud', 'ai', 'payment', 'مصر الرقمية', 'دفع', 'سحاب'], 'أمثلة: إنستاباي، مصر الرقمية، جوجل ميت، الذكاء الاصطناعي.'],
      [1, 4, 'How does the operating system handle connecting a new peripheral device (such as a printer)?', 'كيف يتعامل نظام التشغيل عند توصيل جهاز طرفي جديد (مثل طابعة)؟', 'It automatically detects it and installs its suitable driver, or runs a wizard if not found.', 'يتعرف عليه تلقائياً ويثبّت التعريف المناسب (أو يشغّل معالجاً إذا لم يتوفر).', ['auto', 'driver', 'install', 'wizard', 'plug', 'detect', 'تعريف', 'تلقائي', 'معالج', 'تثبيت'], 'ميزة Plug and Play تسهل التعرف التلقائي على الأجهزة.'],
      [2, 6, 'Mention two benefits of cloud computing.', 'اذكر ميزتين من مميزات الحوسبة السحابية.', 'Accessing files anywhere, saving local storage, reducing hardware/license costs, resource sharing.', 'الوصول للملفات من أي مكان، توفير مساحة التخزين المحلية، تقليل التكاليف، مشاركة الموارد.', ['access', 'anywhere', 'storage', 'cost', 'share', 'backup', 'مكان', 'مساحة', 'تخزين', 'تكاليف', 'مشاركة', 'نسخ'], 'تتيح الوصول للبيانات من أي جهاز متصل بالإنترنت.'],
      [2, 8, 'When do we prefer using Microsoft Access instead of Excel?', 'متى نفضّل استخدام Microsoft Access بدلاً من Excel؟', 'When handling large, complex, and relational data requiring higher security and custom apps.', 'عند التعامل مع كميات كبيرة ومعقدة ومترابطة من البيانات.', ['large', 'complex', 'relation', 'security', 'big', 'كبيرة', 'معقدة', 'مترابطة', 'أمان'], 'Excel للجداول البسيطة، وAccess لقواعد البيانات المعقدة.']
    ]
  ),

  // ==================== MODEL 3 ====================
  makeGuidedModel(
    3,
    [
      [1, 1, 'Using electric vehicles to improve energy efficiency in transportation is called .......................... .', 'يُسمّى استخدام السيارات الكهربائية لتحسين كفاءة الطاقة في النقل .......................... .', ['smart transport', 'email', 'databases', 'cloud computing'], ['النقل الذكي', 'البريد الإلكتروني', 'قواعد البيانات', 'الحوسبة السحابية'], 0, 'النقل الذكي يقلل التلوث ويرفع كفاءة الطاقة.'],
      [1, 2, 'Green technology and digital transformation tools work together to .......................... .', 'تعمل أدوات التكنولوجيا الخضراء والتحول الرقمي معاً من أجل .......................... .', ['increase pollution', 'waste energy', 'support sustainability', 'slow services'], ['زيادة التلوث', 'إهدار الطاقة', 'دعم الاستدامة', 'إبطاء الخدمات'], 2, 'من أهدافهما المشتركة دعم الاستدامة وتقليل الانبعاثات.'],
      [1, 3, 'A closed-source operating system dedicated to Apple phones (iPhone) is .......................... .', 'نظام تشغيل مغلق المصدر مخصص لهواتف آبل (iPhone) هو .......................... .', ['Android', 'Linux', 'Windows', 'iOS'], ['أندرويد', 'لينكس', 'ويندوز', 'آي أو إس iOS'], 3, 'نظام iOS حصري لأجهزة iPhone و iPad من Apple.'],
      [1, 4, 'To install a program from a compressed file, you must first .......................... .', 'لتثبيت برنامج من ملف مضغوط يجب أولاً .......................... .', ['delete the file', 'extract the files', 'shut down PC', 'print the file'], ['حذف الملف', 'فك ضغط الملفات', 'إيقاف تشغيل الجهاز', 'طباعة الملف'], 1, 'يجب استخراج (Extract/Unzip) الملفات قبل تشغيل Setup.'],
      [2, 8, 'In Access, a table consists of a set of rows called .......................... .', 'في Access يتكون الجدول من مجموعة صفوف تُسمّى .......................... .', ['fields', 'forms', 'records', 'queries'], ['حقول', 'نماذج', 'سجلات Records', 'استعلامات'], 2, 'الصف = سجل (Record)، العمود = حقل (Field).']
    ],
    [
      [1, 1, 'Technology relying on solar and wind energy to generate electricity without pollution.', 'تكنولوجيا تعتمد على الطاقة الشمسية والرياح لتوليد الكهرباء دون تلوث.', 'Green technology|Renewable energy', 'التكنولوجيا الخضراء / الطاقة المتجددة', ['green', 'renewable', 'clean', 'خضراء', 'متجددة', 'نظيفة'], 'تشمل الطاقة الشمسية والرياح والكهرومائية.'],
      [1, 2, 'A national project transitioning Egypt into an information environment linking government entities.', 'مشروع قومي ينقل مصر إلى بيئة معلوماتية تربط جميع الجهات الحكومية.', 'Digital Egypt|Digital transformation', 'مصر الرقمية / التحول الرقمي', ['digital egypt', 'transformation', 'مصر الرقمية', 'تحول رقمي'], 'يمكّن المواطنين من الحصول على الخدمات الحكومية عبر الإنترنت.'],
      [1, 3, 'An open-source operating system used in servers and personal computers.', 'نظام تشغيل مفتوح المصدر يُستخدم في الخوادم وأجهزة الكمبيوتر الشخصية.', 'Linux', 'لينكس (Linux)', ['linux', 'ubuntu', 'لينكس'], 'توزيعات Linux مفتوحة المصدر وتعمل على الخوادم والحواسيب.'],
      [2, 7, 'A video conferencing service enabling live communication and online project management.', 'خدمة مؤتمرات فيديو تتيح التواصل المباشر وإدارة المشاريع عبر الإنترنت.', 'Google Meet', 'جوجل ميت (Google Meet)', ['google meet', 'meet', 'zoom', 'جوجل ميت'], 'يتيح Google Meet الاجتماعات المرئية ومشاركة الشاشة.'],
      [2, 8, 'An extremely large and diverse collection of data that is hard to process with traditional tools.', 'مجموعة ضخمة ومتنوعة للغاية من البيانات يصعب معالجتها بالأدوات التقليدية.', 'Big Data', 'البيانات الضخمة (Big Data)', ['big data', 'بيانات ضخمة'], 'البيانات الضخمة تنمو باستمرار وتشمل بيانات مهيكلة وغير مهيكلة.']
    ],
    [
      [1, 1, 'An example of eco-friendly non-renewable energy sources is coal.', 'coal', 'من أمثلة مصادر الطاقة النظيفة المتجددة الفحم.', 'الفحم', 'solar|wind|solar energy|wind energy', 'الشمس / الرياح', ['solar', 'wind', 'hydro', 'water', 'geothermal', 'شمس', 'رياح', 'مياه'], 'الفحم ملوث وغير متجدد، بينما الطاقة الشمسية والرياح نظيفتان.'],
      [1, 2, 'Paint is an example of electronic payment applications in Egypt.', 'Paint', 'يُعد برنامج الرسام مثالاً على تطبيقات الدفع الإلكتروني في مصر.', 'الرسام', 'InstaPay|Fawry|Meeza', 'InstaPay / فوري / ميزة', ['instapay', 'fawry', 'meeza', 'إنستاباي', 'فوري', 'ميزة'], 'InstaPay هو تطبيق الدفع الإلكتروني المعتمد.'],
      [1, 3, 'The macOS operating system is used in smartphones manufactured by Samsung.', 'macOS', 'يُستخدم نظام التشغيل macOS في الهواتف الذكية من شركة سامسونج.', 'macOS', 'Android', 'Android', ['android', 'أندرويد', 'اندرويد'], 'هواتف سامسونج الذكية تعمل بنظام Android.'],
      [1, 5, 'The domain name is located before the (@) symbol in an email address.', 'before', 'يقع اسم النطاق قبل رمز (@) في عنوان البريد الإلكتروني.', 'قبل', 'after', 'بعد', ['after', 'بعد'], 'اسم المستخدم قبل @ واسم النطاق بعد @.'],
      [2, 8, 'In a database table, a single column is called a record.', 'record', 'في جدول قاعدة البيانات يُسمّى العمود الواحد سجلاً.', 'سجلاً', 'field', 'حقل (Field)', ['field', 'حقل'], 'العمود الواحد يُسمّى حقلاً (Field) والصف يُسمّى سجلاً (Record).']
    ],
    [
      [1, 1, 'Briefly explain how sensors work in rationalizing water consumption.', 'اشرح بإيجاز كيف تعمل المستشعرات في ترشيد استهلاك المياه.', 'They detect objects (hands) to turn water on and stop it automatically.', 'تكتشف وجود الأجسام (الأيدي) لتشغيل المياه وإيقافها تلقائياً.', ['detect', 'hand', 'object', 'auto', 'stop', 'flow', 'تكتشف', 'أيدي', 'يد', 'تلقائي', 'توقف', 'تدفق'], 'تقلل هدر المياه بإغلاق الصنبور فور إبعاد اليد.'],
      [1, 2, 'Mention two shared pillars between green technology and digital transformation.', 'اذكر محورين مشتركين بين التكنولوجيا الخضراء والتحول الرقمي.', 'Reducing harmful emissions, rationalizing resources, and supporting sustainability.', 'تقليل الانبعاثات الضارة وترشيد الموارد ودعم الاستدامة.', ['emission', 'resource', 'sustain', 'energy', 'pollution', 'انبعاثات', 'موارد', 'استدامة', 'طاقة', 'تلوث'], 'يعملان معاً لتحسين كفاءة الموارد وحماية البيئة.'],
      [1, 4, 'Mention two ways to remove (uninstall) a program in Windows.', 'اذكر طريقتين لإزالة (حذف) برنامج في نظام Windows.', 'Via Control Panel (Uninstall a program) or Windows Settings (Apps) or the program Uninstall command.', 'من خلال لوحة التحكم Control Panel أو الإعدادات (Apps) أو أمر إلغاء التثبيت الخاص بالبرنامج.', ['control panel', 'setting', 'uninstall', 'app', 'command', 'لوحة التحكم', 'إعدادات', 'إلغاء التثبيت', 'أمر'], 'حذف البرامج غير المستخدمة يسرّع الجهاز.'],
      [1, 5, 'Mention two disadvantages of using email.', 'اذكر عيبين لاستخدام البريد الإلكتروني.', 'Phishing emails, spam messages, viruses, hacking, and privacy risks.', 'رسائل الاحتيال والرسائل المزعجة والفيروسات والاختراق ومخاطر الخصوصية.', ['spam', 'phish', 'hack', 'virus', 'privacy', 'fraud', 'مزعجة', 'احتيال', 'اختراق', 'فيروس', 'خصوصية'], 'يجب عدم فتح الروابط أو المرفقات المشبوهة.'],
      [2, 6, 'Mention two fields of using cloud computing applications in daily life.', 'اذكر مجالين لاستخدام تطبيقات الحوسبة السحابية في الحياة اليومية.', 'Google Drive (storage), Google Classroom (education), Gmail (communication), YouTube (entertainment), online shopping.', 'التخزين السحابي، التعليم، التواصل، الترفيه، التجارة الإلكترونية.', ['drive', 'storage', 'classroom', 'education', 'gmail', 'youtube', 'shop', 'backup', 'تخزين', 'تعليم', 'تواصل', 'ترفيه', 'تسوق'], 'تُستخدم الحوسبة السحابية في أغلب أنشطة الحياة الحديثة.']
    ]
  ),

  // ==================== MODEL 4 ====================
  makeGuidedModel(
    4,
    [
      [1, 2, 'An example combining green technology and digital transformation is .......................... .', 'مثال يجمع بين التكنولوجيا الخضراء والتحول الرقمي .......................... .', ['cutting trees', 'precision agriculture', 'burning waste', 'wasting water'], ['قطع الأشجار', 'الزراعة الدقيقة', 'حرق المخلفات', 'إهدار المياه'], 1, 'الزراعة الدقيقة من تطبيقات التكامل بين التقنيتين.'],
      [1, 2, 'A digital communication and collaboration tool for holding online meetings is .......................... .', 'أداة تواصل وتعاون رقمية لعقد الاجتماعات عبر الإنترنت هي .......................... .', ['Calculator', 'Notepad', 'Google Meet', 'Paint'], ['الآلة الحاسبة', 'المفكرة', 'جوجل ميت Google Meet', 'الرسام'], 2, 'Google Meet لعقد اجتماعات الفيديو والتعاون.'],
      [1, 4, 'The software that operates a peripheral device is known as a .......................... .', 'يُعرف البرنامج الذي يشغّل الجهاز الطرفي بـ .......................... .', ['Folder', 'Browser', 'Virus', 'Driver'], ['مجلد', 'متصفح', 'فيروس', 'تعريف Driver'], 3, 'التعريف (Driver) يمكّن النظام من التعامل مع الجهاز.'],
      [1, 5, 'An email address consists of a username, the (@) symbol, and the .......................... .', 'يتكون عنوان البريد الإلكتروني من اسم المستخدم ورمز (@) و .......................... .', ['domain name', 'password', 'phone number', 'home address'], ['اسم النطاق', 'كلمة المرور', 'رقم الهاتف', 'عنوان المنزل'], 0, 'المكونات الثلاثة: Username + @ + Domain name.'],
      [2, 9, 'To create a new query in Access, we select the .......................... tab.', 'لإنشاء استعلام جديد في Access نختار تبويب .......................... .', ['Create', 'File', 'View', 'Help'], ['إنشاء Create', 'ملف', 'عرض', 'مساعدة'], 0, 'كل كائنات Access الجديدة تُنشأ من تبويب Create.']
    ],
    [
      [1, 1, 'Converting electronic and paper waste into new usable products.', 'تحويل المخلفات الإلكترونية والورقية إلى منتجات جديدة قابلة للاستخدام.', 'Recycling|Waste recycling', 'إعادة التدوير', ['recycl', 'تدوير', 'إعادة تدوير'], 'إعادة التدوير تحمي البيئة وتوفر المواد الخام.'],
      [1, 2, 'An Egyptian government platform enabling citizens to access services online easily and safely.', 'منصة حكومية مصرية تمكّن المواطنين من الحصول على الخدمات عبر الإنترنت بسهولة وأمان.', 'Digital Egypt|Digital Egypt portal', 'مصر الرقمية', ['digital egypt', 'مصر الرقمية'], 'توفر المنصة الخدمات الحكومية إلكترونياً من المنزل.'],
      [1, 3, 'The operating system used by Apple computers (Mac).', 'نظام التشغيل المستخدم في أجهزة كمبيوتر آبل (Mac).', 'macOS|Mac OS', 'ماك أو إس (macOS)', ['macos', 'mac'], 'أجهزة كمبيوتر Mac تعمل بنظام macOS.'],
      [1, 5, 'A digital communication tool allowing fast sending and receiving of messages and files online.', 'أداة تواصل رقمية تتيح إرسال واستقبال الرسائل والملفات بسرعة عبر الإنترنت.', 'Email|Electronic mail', 'البريد الإلكتروني', ['email', 'mail', 'بريد'], 'يُستخدم البريد الإلكتروني في التواصل غير المباشر.'],
      [2, 8, 'A collection of related data and information organized into tables.', 'مجموعة من البيانات والمعلومات المرتبطة والمنظمة في جداول.', 'Database', 'قاعدة البيانات', ['database', 'قاعدة البيانات', 'قواعد البيانات'], 'تنظم قواعد البيانات المعلومات لتسهيل البحث والاسترجاع.']
    ],
    [
      [1, 1, 'Green technology helps increase the consumption of natural resources like electricity and water.', 'increase', 'تساعد التكنولوجيا الخضراء في زيادة استهلاك الموارد الطبيعية مثل الكهرباء والمياه.', 'زيادة', 'rationalize|reduce|decrease|save', 'ترشيد / تقليل', ['rationaliz', 'reduc', 'decreas', 'save', 'ترشيد', 'تقليل', 'توفير'], 'تهدف التكنولوجيا الخضراء إلى ترشيد استهلاك الموارد.'],
      [1, 2, 'Digital transformation leads to raising financial costs and increasing human errors.', 'raising', 'يؤدي التحول الرقمي إلى رفع التكاليف المالية وزيادة الأخطاء البشرية.', 'رفع', 'lowering|reducing|decreasing', 'خفض / تقليل', ['lower', 'reduc', 'decreas', 'cut', 'خفض', 'تقليل'], 'التحول الرقمي يقلل التكاليف والأخطاء.'],
      [1, 3, 'The Android operating system is closed-source and its code cannot be modified.', 'Android', 'نظام التشغيل Android مغلق المصدر ولا يمكن تعديل شفرته.', 'Android', 'iOS|Windows|macOS', 'iOS أو Windows', ['ios', 'windows', 'macos'], 'Android مفتوح المصدر بينما iOS و Windows مغلقا المصدر.'],
      [2, 7, 'To share your screen with attendees in Google Meet, click the microphone icon.', 'microphone', 'لمشاركة شاشتك مع الحاضرين في Google Meet انقر على أيقونة الميكروفون.', 'الميكروفون', 'Present now|Share screen', 'مشاركة الشاشة (Present now)', ['share', 'present', 'مشاركة', 'عرض'], 'نستخدم زر مشاركة الشاشة لعرض المحتوى.'],
      [2, 8, 'The value of the primary key field can be repeated for multiple records in the same table.', 'primary key', 'يمكن أن تتكرر قيمة حقل المفتاح الأساسي لعدة سجلات في نفس الجدول.', 'المفتاح الأساسي', 'cannot|never|name', 'لا يمكن (cannot)', ['cannot', 'never', 'non-primary', 'no', 'name', 'لا يمكن', 'لا تتكرر'], 'قيمة المفتاح الأساسي فريدة لا تتكرر أبداً.']
    ],
    [
      [1, 1, 'What is meant by Green Buildings?', 'ما المقصود بالمباني الخضراء؟', 'Buildings constructed with eco-friendly materials and insulation to save energy and water.', 'مبانٍ تُبنى بمواد صديقة للبيئة وعزل جيد لتوفير الطاقة والمياه.', ['eco', 'material', 'insulation', 'energy', 'water', 'save', 'مواد', 'صديقة', 'عزل', 'طاقة', 'مياه'], 'تقلل المباني الخضراء استهلاك الطاقة والموارد.'],
      [1, 2, 'Mention two examples of digital services provided by the Digital Egypt portal.', 'اذكر مثالين للخدمات الرقمية التي تقدمها بوابة مصر الرقمية.', 'Supply (ration) services, traffic and licensing services, notary services, civil status.', 'خدمات التموين، المرور والرخص، التوثيق، الأحوال المدنية.', ['supply', 'ration', 'traffic', 'notary', 'license', 'civil', 'تموين', 'مرور', 'رخص', 'توثيق', 'مدنية'], 'توفر منصة مصر الرقمية عشرات الخدمات الحكومية.'],
      [1, 4, 'Mention the steps to install a program downloaded from the internet (briefly).', 'اذكر خطوات تثبيت برنامج تم تنزيله من الإنترنت (بإيجاز).', 'Open Downloads folder, unzip if compressed, double-click the setup file, and follow the instructions.', 'افتح مجلد Downloads، فك الضغط إن كان مضغوطاً، انقر مرتين على ملف التثبيت واتبع التعليمات.', ['download', 'double', 'setup', 'instruction', 'unzip', 'extract', 'تنزيلات', 'مرتين', 'تعليمات', 'فك الضغط'], 'تثبيت البرامج يتم عبر ملف التنفيذ Setup.exe.'],
      [1, 5, 'Mention the components of an email address with an example.', 'اذكر مكونات عنوان البريد الإلكتروني مع مثال.', 'Username + @ + Domain name (e.g., ali@gmail.com).', 'اسم المستخدم + علامة @ + اسم النطاق (مثال: ali@gmail.com).', ['username', '@', 'domain', 'اسم المستخدم', 'نطاق'], 'يتكون كل عنوان بريد إلكتروني من هذه الأجزاء الثلاثة.'],
      [2, 9, 'What is the benefit of creating Forms in databases?', 'ما فائدة إنشاء النماذج (Forms) في قواعد البيانات؟', 'Providing an easy graphical interface to enter, view, edit, and delete data one record at a time.', 'توفير واجهة رسومية سهلة لإدخال وعرض وتعديل وحذف البيانات.', ['interface', 'enter', 'view', 'edit', 'record', 'easy', 'واجهة', 'إدخال', 'عرض', 'تعديل', 'سهل'], 'تسهّل النماذج التعامل مع الجداول لغير المتخصصين.']
    ]
  ),

  // ==================== MODEL 5 ====================
  makeGuidedModel(
    5,
    [
      [1, 1, 'Renewable energy in green technology relies on .......................... .', 'تعتمد الطاقة المتجددة في التكنولوجيا الخضراء على .......................... .', ['coal', 'natural gas', 'solar energy', 'petroleum'], ['الفحم', 'الغاز الطبيعي', 'الطاقة الشمسية', 'البترول'], 2, 'الطاقة الشمسية مصدر متجدد ونظيف.'],
      [1, 2, 'One benefit of digital transformation is improving workflow and reducing errors, leading to .......................... .', 'من فوائد التحول الرقمي تحسين سير العمل وتقليل الأخطاء مما يؤدي إلى .......................... .', ['higher efficiency', 'wasted time', 'higher cost', 'weak output'], ['كفاءة أعلى', 'إضاعة الوقت', 'تكلفة أعلى', 'إنتاجية ضعيفة'], 0, 'التحول الرقمي يرفع الكفاءة ويقلل الأخطاء.'],
      [1, 3, 'The .......................... operating system is used for Smart TVs.', 'يُستخدم نظام التشغيل .......................... لأجهزة التلفزيون الذكية.', ['Tizen', 'iOS', 'Linux', 'DOS'], ['تايزن Tizen', 'آي أو إس', 'لينكس', 'دوس'], 0, 'Tizen و Android TV و webOS للتلفزيونات الذكية.'],
      [1, 4, 'One of the popular file compression and extraction programs is .......................... .', 'من أشهر برامج ضغط وفك ضغط الملفات .......................... .', ['Access', 'WinRAR', 'Excel', 'Meet'], ['أكسس', 'وينرار WinRAR', 'إكسل', 'ميت'], 1, 'يُستخدم WinRAR لفك ضغط ملفات البرامج المضغوطة.'],
      [2, 8, 'To specify the data type for each field in an Access table, we choose .......................... .', 'لتحديد نوع البيانات لكل حقل في جدول Access نختار .......................... .', ['Datasheet View', 'Report', 'Form', 'Design View'], ['عرض ورقة البيانات', 'التقرير', 'النموذج', 'عرض التصميم Design View'], 3, 'يتم تحديد أنواع البيانات داخل Design View.']
    ],
    [
      [1, 1, 'Technological devices that contribute to protecting the environment and rationalizing resources.', 'أجهزة تكنولوجية تسهم في حماية البيئة وترشيد الموارد.', 'Green technology devices|Green technology', 'أجهزة التكنولوجيا الخضراء', ['green', 'device', 'tech', 'خضراء', 'ترشيد'], 'تشمل الألواح الشمسية والمستشعرات والأجهزة الموفرة للطاقة.'],
      [1, 2, 'Cities relying on digital and green technology to improve quality of life and reduce pollution.', 'مدن تعتمد على التكنولوجيا الرقمية والخضراء لتحسين جودة الحياة وتقليل التلوث.', 'Smart cities', 'المدن الذكية', ['smart', 'city', 'cities', 'مدن', 'ذكية'], 'المدن الذكية توظف التقنية لتحسين الخدمات والاستدامة.'],
      [1, 3, 'An interactive interface connecting the user to hardware and running applications.', 'واجهة تفاعلية تربط المستخدم بالمكونات المادية وتشغّل التطبيقات.', 'Operating system|OS', 'نظام التشغيل', ['operating', 'system', 'os', 'نظام التشغيل'], 'يدير نظام التشغيل جميع مكونات الحاسوب.'],
      [2, 6, 'A cloud service provided by Microsoft to store and share files online.', 'خدمة سحابية تقدمها Microsoft لتخزين ومشاركة الملفات عبر الإنترنت.', 'OneDrive', 'ون درايف (OneDrive)', ['onedrive', 'one drive'], 'OneDrive خدمة التخزين السحابي من مايكروسوفت.'],
      [2, 8, 'A complete row inside a database table containing all data for one entity (e.g., a student).', 'صف كامل داخل جدول قاعدة البيانات يحتوي على جميع بيانات كيان واحد (مثل طالب).', 'Record', 'السجل (Record)', ['record', 'سجل'], 'يمثل الصف الواحد سجلاً كاملاً داخل الجدول.']
    ],
    [
      [1, 1, 'Electric cars cause an increase in harmful gas emissions into the environment.', 'increase', 'تسبب السيارات الكهربائية زيادة في انبعاثات الغازات الضارة في البيئة.', 'زيادة', 'decrease|reduction|reducing', 'انخفاض / تقليل', ['decreas', 'reduc', 'lower', 'cut', 'تقليل', 'خفض', 'انخفاض'], 'السيارات الكهربائية تقلل الانبعاثات الضارة.'],
      [1, 2, 'Green technology helps slow down the digital transformation process.', 'slow down', 'تساعد التكنولوجيا الخضراء في إبطاء عملية التحول الرقمي.', 'إبطاء', 'accelerate|support|speed up', 'تسريع / دعم', ['accelerat', 'support', 'speed', 'enhanc', 'تسريع', 'دعم', 'تطوير'], 'التكنولوجيا الخضراء تسرّع وتدعم التحول الرقمي.'],
      [1, 4, 'Programs can be installed from a compressed file without needing to extract it.', 'without needing to extract', 'يمكن تثبيت البرامج من ملف مضغوط دون الحاجة إلى استخراجه.', 'دون الحاجة إلى استخراجه', 'after extracting|extracting', 'بعد فك ضغطه', ['extract', 'unzip', 'after', 'استخراج', 'فك الضغط', 'بعد'], 'لا بد من فك الضغط قبل تشغيل ملف التثبيت.'],
      [1, 5, 'The domain name must be unique and not repeated among users of the same email provider.', 'domain name', 'يجب أن يكون اسم النطاق فريداً غير مكرر بين مستخدمي نفس مزود البريد.', 'اسم النطاق', 'username', 'اسم المستخدم', ['user', 'اسم المستخدم'], 'اسم المستخدم هو الذي يجب أن يكون فريداً، أما النطاق فمشترك.'],
      [2, 9, 'A form is used to filter data and extract records that meet specific conditions.', 'form', 'يُستخدم النموذج لتصفية البيانات واستخراج السجلات المطابقة لشروط محددة.', 'النموذج', 'query', 'الاستعلام (Query)', ['query', 'استعلام'], 'الاستعلام (Query) يصفّي البيانات وفق المعايير.']
    ],
    [
      [1, 1, 'How does green technology contribute to rationalizing electricity consumption?', 'كيف تسهم التكنولوجيا الخضراء في ترشيد استهلاك الكهرباء؟', 'Using sensors in smart lamps, solar panels, and energy-efficient appliances.', 'باستخدام المستشعرات في المصابيح الذكية والألواح الشمسية والأجهزة الموفرة للطاقة.', ['sensor', 'lamp', 'solar', 'efficient', 'appliance', 'مستشعر', 'مصابيح', 'شمسية', 'موفرة'], 'ترشيد الكهرباء يخفض الفواتير والتلوث.'],
      [1, 2, 'Mention two electronic payment tools used in Egypt.', 'اذكر أداتين من أدوات الدفع الإلكتروني المستخدمة في مصر.', 'InstaPay, Fawry, Meeza card, and e-wallets.', 'إنستاباي InstaPay، فوري Fawry، بطاقة ميزة، والمحافظ الإلكترونية.', ['instapay', 'fawry', 'meeza', 'wallet', 'card', 'إنستاباي', 'فوري', 'ميزة', 'محافظ', 'بطاقة'], 'توفر هذه الأدوات دفعاً سريعاً وآمناً.'],
      [1, 4, 'Why is it recommended to remove unused programs from a computer?', 'لماذا يُنصح بإزالة البرامج غير المستخدمة من جهاز الكمبيوتر؟', 'To free up storage space and speed up computer performance.', 'لتوفير مساحة تخزين وتحسين وسرعة أداء الكمبيوتر.', ['space', 'storage', 'speed', 'performance', 'مساحة', 'تخزين', 'أداء', 'سرعة'], 'البرامج غير الضرورية تستهلك الذاكرة والمساحة.'],
      [2, 7, 'How can you invite your classmates to join a meeting you created on Google Meet?', 'كيف تدعو زملاءك للانضمام إلى اجتماع أنشأته على Google Meet؟', 'Copy the meeting link and share it via email, WhatsApp, or chat.', 'انسخ رابط الاجتماع وشاركه عبر البريد الإلكتروني أو المحادثات.', ['copy', 'link', 'share', 'send', 'email', 'chat', 'رابط', 'نسخ', 'مشاركة', 'إرسال'], 'رابط الاجتماع يمكّن الآخرين من طلب الانضمام.'],
      [2, 8, 'Mention two advantages of using digital databases.', 'اذكر ميزتين لاستخدام قواعد البيانات الرقمية.', 'Fast data retrieval, organization, accuracy, security, and preventing data duplication.', 'سرعة استرجاع البيانات، التنظيم، الدقة، الأمان، ومنع التكرار.', ['fast', 'organiz', 'accuracy', 'security', 'duplicat', 'efficiency', 'سرعة', 'تنظيم', 'دقة', 'أمان', 'تكرار', 'كفاءة'], 'قواعد البيانات توفر الوقت وتقلل الأخطاء.']
    ]
  ),

  // ==================== MODEL 6 ====================
  makeGuidedModel(
    6,
    [
      [1, 1, 'One of the main goals of green technology is protecting the environment and reducing .......................... .', 'من الأهداف الرئيسية للتكنولوجيا الخضراء حماية البيئة وتقليل .......................... .', ['renewable energy', 'harmful emissions', 'device efficiency', 'recycling'], ['الطاقة المتجددة', 'الانبعاثات الضارة', 'كفاءة الأجهزة', 'إعادة التدوير'], 1, 'تهدف التكنولوجيا الخضراء لخفض الانبعاثات الضارة.'],
      [1, 2, '.......................... are digital transformation tools that organize tasks inside institutions.', '.......................... هي أدوات للتحول الرقمي تنظم المهام داخل المؤسسات.', ['Workflow management tools', 'Video games', 'Photo editors', 'Audio players'], ['أدوات إدارة سير العمل', 'ألعاب الفيديو', 'محررات الصور', 'مشغلات الصوت'], 0, 'أدوات إدارة سير العمل مثل منصة مصر الرقمية.'],
      [1, 4, 'When connecting a new printer to a PC, the OS installs the appropriate .......................... .', 'عند توصيل طابعة جديدة بالكمبيوتر يثبت نظام التشغيل .......................... المناسب.', ['browser', 'driver', 'email', 'database'], ['المتصفح', 'التعريف Driver', 'البريد الإلكتروني', 'قاعدة البيانات'], 1, 'يحتاج الجهاز الطرفي إلى تعريف (Driver) ليعمل.'],
      [1, 5, 'One of the risks of using email is the possibility of receiving .......................... .', 'من مخاطر استخدام البريد الإلكتروني احتمالية تلقي .......................... .', ['fast delivery', 'ease of use', 'phishing emails', 'free service'], ['سرعة الإرسال', 'سهولة الاستخدام', 'رسائل احتيالية', 'خدمة مجانية'], 2, 'الاحتيال (Phishing) والرسائل المزعجة من مخاطر البريد.'],
      [2, 8, 'In Access, the .......................... data type is used to store phone numbers or text.', 'في Access يُستخدم نوع البيانات .......................... لتخزين أرقام الهواتف أو النصوص.', ['Short Text', 'Currency', 'Date', 'Yes/No'], ['نص قصير Short Text', 'عملة', 'تاريخ', 'نعم/لا'], 0, 'تُخزّن أرقام الهواتف عادة كـ Short Text للحفاظ على الصفر في البداية.']
    ],
    [
      [1, 2, 'Using modern techniques in irrigation and fertilization to rationalize water and increase crops.', 'استخدام تقنيات حديثة في الري والتسميد لترشيد المياه وزيادة المحاصيل.', 'Precision agriculture|Precision farming', 'الزراعة الدقيقة', ['precision', 'agriculture', 'farming', 'زراعة', 'دقيقة'], 'الزراعة الدقيقة توفر المياه وترفع الإنتاج الزراعي.'],
      [1, 2, 'A digital financial service allowing money transfers and bill payments via mobile phone.', 'خدمة مالية رقمية تتيح تحويل الأموال ودفع الفواتير عبر الهاتف المحمول.', 'Electronic payment|InstaPay|Online banking', 'الدفع الإلكتروني (InstaPay)', ['payment', 'instapay', 'banking', 'wallet', 'دفع', 'إنستاباي'], 'تسهل هذه الخدمات المعاملات المالية بأمان وسرعة.'],
      [1, 4, 'A folder where files downloaded from the internet are usually saved on a computer.', 'مجلد تُحفظ فيه عادةً الملفات التي تم تنزيلها من الإنترنت على الكمبيوتر.', 'Downloads|Downloads folder', 'مجلد التنزيلات (Downloads)', ['download', 'تنزيلات'], 'يمكن الوصول إليه من مستكشف الملفات أو This PC.'],
      [2, 6, 'A cloud computing service allowing use of software online without local installation.', 'خدمة حوسبة سحابية تتيح استخدام البرامج عبر الإنترنت دون تثبيت محلي.', 'Cloud computing|Software service|SaaS', 'الحوسبة السحابية / خدمة البرمجيات', ['cloud', 'software', 'saas', 'حوسبة', 'سحابية', 'برمجيات'], 'مثل Google Docs و Google Sheets.'],
      [2, 8, 'A column in a database table representing a single attribute such as (Student Name).', 'عمود في جدول قاعدة البيانات يمثل سمة واحدة مثل (اسم الطالب).', 'Field', 'الحقل (Field)', ['field', 'حقل'], 'كل عمود في الجدول يُسمّى حقلاً (Field).']
    ],
    [
      [1, 1, 'Green buildings use environmentally harmful materials and increase electricity consumption.', 'environmentally harmful', 'تستخدم المباني الخضراء مواد ضارة بالبيئة وتزيد استهلاك الكهرباء.', 'ضارة بالبيئة', 'eco-friendly|friendly', 'صديقة للبيئة', ['eco', 'friendly', 'green', 'safe', 'صديقة', 'خضراء'], 'المباني الخضراء تستخدم مواد صديقة للبيئة وموفرة للطاقة.'],
      [1, 2, 'Digital transformation helps close markets and reduce new job opportunities.', 'close', 'يساعد التحول الرقمي على إغلاق الأسواق وتقليل فرص العمل الجديدة.', 'إغلاق', 'open new|open|expand', 'فتح أسواق جديدة', ['open', 'expand', 'new', 'فتح', 'توسيع', 'جديدة'], 'يفتح التحول الرقمي أسواقاً جديدة ويخلق فرص عمل.'],
      [1, 4, 'Printers and scanners are considered software connected to a computer.', 'software', 'تُعد الطابعات والماسحات الضوئية برامج متصلة بالكمبيوتر.', 'برامج', 'hardware|peripherals', 'مكونات مادية / أجهزة طرفية', ['hardware', 'peripheral', 'device', 'مادية', 'طرفية', 'أجهزة'], 'الطابعات والماسحات أجهزة مادية ملحقة بالحاسوب.'],
      [2, 6, 'Cloud computing requires having no internet connection to access files.', 'no internet connection', 'تتطلب الحوسبة السحابية عدم وجود اتصال بالإنترنت للوصول إلى الملفات.', 'عدم وجود اتصال بالإنترنت', 'an internet connection|internet connection|internet', 'اتصال بالإنترنت', ['internet', 'connection', 'إنترنت', 'انترنت', 'اتصال'], 'الاتصال بالإنترنت شرط أساسي للخدمات السحابية.'],
      [2, 8, 'To add a new table in Access, we select the File tab.', 'File', 'لإضافة جدول جديد في Access نختار تبويب ملف (File).', 'ملف (File)', 'Create', 'إنشاء (Create)', ['create', 'إنشاء', 'انشاء'], 'الجداول والاستعلامات والنماذج تُنشأ من تبويب Create.']
    ],
    [
      [1, 1, 'Mention two forms of rationalizing energy consumption in green technology.', 'اذكر شكلين لترشيد استهلاك الطاقة في التكنولوجيا الخضراء.', 'Solar panels, smart sensor lighting, green buildings, energy-efficient appliances.', 'الألواح الشمسية، إضاءة المستشعرات الذكية، المباني الخضراء، الأجهزة الموفرة للطاقة.', ['solar', 'sensor', 'light', 'efficient', 'building', 'transport', 'شمسية', 'مستشعر', 'إضاءة', 'موفرة', 'مباني'], 'ترشيد الطاقة يقلل الهدر والتلوث.'],
      [1, 2, 'How does digital transformation support sustainability and environmental protection?', 'كيف يدعم التحول الرقمي الاستدامة وحماية البيئة؟', 'By reducing paper use, minimizing commuting emissions, and optimizing resource usage.', 'بتقليل استخدام الورق وتقليل انبعاثات التنقل وتحسين كفاءة الموارد.', ['paper', 'emission', 'commut', 'resource', 'digital', 'ورق', 'انبعاثات', 'تنقل', 'موارد'], 'الخدمات الإلكترونية تقلل الورق والوقود.'],
      [1, 3, 'Mention two examples of operating systems: one open-source and one closed-source.', 'اذكر مثالين لأنظمة التشغيل: أحدهما مفتوح المصدر والآخر مغلق المصدر.', 'Open-source: Linux / Android. Closed-source: Windows / iOS / macOS.', 'مفتوح المصدر: Linux أو Android. مغلق المصدر: Windows أو iOS.', ['linux', 'android', 'windows', 'ios', 'mac'], 'Linux و Android مفتوحا المصدر بينما Windows و iOS مغلقان.'],
      [1, 5, 'Mention two popular email service providers.', 'اذكر اثنين من أشهر مزودي خدمة البريد الإلكتروني.', 'Gmail, Outlook (Hotmail), and Yahoo Mail.', 'Gmail و Outlook/Hotmail و Yahoo Mail.', ['gmail', 'outlook', 'hotmail', 'yahoo'], 'جميعها توفر حسابات بريد إلكتروني مجانية.'],
      [2, 8, 'What is the importance of setting a Primary Key in a database table?', 'ما أهمية تحديد مفتاح أساسي (Primary Key) في جدول قاعدة البيانات؟', 'It uniquely identifies each record and prevents data duplication.', 'يميز كل سجل بشكل فريد ويمنع تكرار البيانات.', ['unique', 'identify', 'record', 'duplicat', 'repeat', 'فريد', 'يميز', 'سجل', 'تكرار'], 'المفتاح الأساسي يحافظ على سلامة بيانات الجدول.']
    ]
  ),

  // ==================== MODEL 7 (Answer Key is at the bottom of page 12!) ====================
  makeGuidedModel(
    7,
    [
      [1, 1, 'Sensors in smart faucets turn on water flow when detecting .......................... underneath.', 'تُشغّل المستشعرات في الصنابير الذكية تدفق المياه عند استشعار .......................... أسفلها.', ['sunlight', 'an object (hand)', 'sound', 'air'], ['ضوء الشمس', 'جسم (يد)', 'الصوت', 'الهواء'], 1, 'تكتشف مستشعرات الصنابير الذكية وجود اليد لتشغيل المياه.'],
      [1, 2, 'Digital transformation allows citizens to access government services .......................... .', 'يتيح التحول الرقمي للمواطنين الحصول على الخدمات الحكومية .......................... .', ['slower and harder', 'expensively', 'easier and faster', 'on paper only'], ['ببطء وصعوبة', 'بتكلفة عالية', 'بسهولة وسرعة أكبر', 'ورقياً فقط'], 2, 'المنصات الرقمية توفر الوقت والجهد.'],
      [1, 3, "One of the operating system's tasks is protecting the device and data, known as .......................... .", 'من مهام نظام التشغيل حماية الجهاز والبيانات وتُعرف بـ .......................... .', ['device security', 'deleting files', 'data compression', 'table design'], ['أمان الجهاز', 'حذف الملفات', 'ضغط البيانات', 'تصميم الجدول'], 0, 'أمان الجهاز وحمايته من أبرز وظائف نظام التشغيل.'],
      [2, 7, 'To start an instant meeting via Google Meet, click the .......................... button.', 'لبدء اجتماع فوري عبر Google Meet انقر على زر .......................... .', ['New meeting', 'Leave call', 'Mute', 'Turn off camera'], ['اجتماع جديد New meeting', 'مغادرة المكالمة', 'كتم الصوت', 'إغلاق الكاميرا'], 0, 'ننقر New meeting ثم Start an instant meeting.'],
      [2, 8, 'To enter student data into an Access table, we switch to .......................... .', 'لإدخال بيانات الطلاب في جدول Access ننتقل إلى .......................... .', ['Design View', 'Query', 'Layout', 'Datasheet View'], ['عرض التصميم', 'الاستعلام', 'عرض التخطيط', 'عرض ورقة البيانات Datasheet View'], 3, 'يتم إدخال السجلات داخل Datasheet View.']
    ],
    [
      [1, 1, 'The alternative name given to green technology for being eco-friendly.', 'الاسم البديل للتكنولوجيا الخضراء لكونها صديقة للبيئة.', 'Sustainable technology|Clean technology', 'التكنولوجيا المستدامة / النظيفة', ['sustainable', 'clean', 'مستدامة', 'نظيفة'], 'تُعرف التكنولوجيا الخضراء بالمستدامة أو النظيفة.'],
      [1, 2, 'Transitioning from traditional paper transactions to digital electronic transactions.', 'الانتقال من المعاملات الورقية التقليدية إلى المعاملات الرقمية الإلكترونية.', 'Digital transformation', 'التحول الرقمي', ['digital', 'transformation', 'تحول', 'رقمي'], 'يسهل التحول الرقمي الخدمات ويرفع الكفاءة.'],
      [1, 4, 'A tool in Control Panel used to add or remove programs in Windows.', 'أداة في لوحة التحكم تُستخدم لإضافة أو إزالة البرامج في Windows.', 'Programs and Features|Uninstall a program', 'البرامج والميزات (Programs and Features)', ['program', 'feature', 'uninstall', 'برامج', 'ميزات', 'إزالة'], 'تتيح حذف البرامج غير المطلوبة بأمان.'],
      [1, 5, 'The part of an email address identifying the service provider, such as gmail.com.', 'الجزء من عنوان البريد الإلكتروني الذي يحدد مزود الخدمة مثل gmail.com.', 'Domain name', 'اسم النطاق (Domain name)', ['domain', 'نطاق'], 'يأتي اسم النطاق بعد رمز @.'],
      [2, 9, 'A database object used to display and print data in an organized, attractive format.', 'كائن في قاعدة البيانات يُستخدم لعرض وطباعة البيانات بتنسيق منظم وجذاب.', 'Report', 'التقرير (Report)', ['report', 'تقرير'], 'تُستخدم التقارير لإخراج النتائج بشكل مناسب للطباعة.']
    ],
    [
      [1, 1, 'Recycling means disposing of waste by burning it in the open air.', 'disposing', 'إعادة التدوير تعني التخلص من النفايات بحرقها في الهواء الطلق.', 'التخلص من', 'reprocessing|reusing', 'إعادة معالجة / استخدام', ['reprocess', 'reus', 'recycl', 'إعادة', 'تدوير', 'معالجة'], 'إعادة التدوير تحول المخلفات لمنتجات جديدة مفيدة.'],
      [1, 2, 'A home television is one of the electronic payment tools in digital transformation.', 'home television', 'يُعد التلفزيون المنزلي أحد أدوات الدفع الإلكتروني في التحول الرقمي.', 'التلفزيون المنزلي', 'InstaPay|payment card|Meeza', 'InstaPay / بطاقة دفع إلكتروني', ['instapay', 'payment', 'card', 'meeza', 'fawry', 'دفع', 'إنستاباي', 'ميزة', 'بطاقة'], 'الدفع الإلكتروني يتم عبر تطبيقات مثل InstaPay وبطاقات ميزة.'],
      [1, 3, 'The iOS operating system is used on desktop computers produced by Microsoft.', 'iOS', 'يُستخدم نظام التشغيل iOS على أجهزة الكمبيوتر المكتبية من إنتاج Microsoft.', 'iOS', 'Windows|Microsoft Windows', 'Windows', ['windows', 'ويندوز'], 'Microsoft تنتج Windows لأجهزة الكمبيوتر.'],
      [2, 6, 'A feature of cloud computing is the high financial cost of buying huge storage hardware.', 'high', 'من مميزات الحوسبة السحابية التكلفة المالية العالية لشراء أجهزة تخزين ضخمة.', 'العالية', 'low|reduced', 'المنخفضة', ['low', 'reduc', 'less', 'منخفضة', 'قليلة', 'تقليل'], 'الحوسبة السحابية توفر تكاليف شراء العتاد الباهظ.'],
      [2, 8, 'To link two tables in a database, we use a query between common fields.', 'query', 'لربط جدولين في قاعدة البيانات نستخدم استعلاماً بين الحقول المشتركة.', 'استعلاماً', 'relationship', 'علاقة (Relationship)', ['relation', 'علاقة'], 'الروابط بين الجداول تُسمّى العلاقات (Relationships).']
    ],
    [
      [1, 1, 'What is meant by waste management (recycling) in green technology?', 'ما المقصود بإدارة المخلفات (إعادة التدوير) في التكنولوجيا الخضراء؟', 'Reusing and recycling waste to reduce pollution and save natural resources.', 'إعادة استخدام وتدوير المخلفات لتقليل التلوث وحفظ الموارد الطبيعية.', ['reus', 'recycl', 'pollution', 'save', 'resource', 'تدوير', 'إعادة', 'تلوث', 'موارد'], 'تساعد في تحويل المخلفات إلى مواد ومنتجات جديدة.'],
      [1, 2, 'Mention two benefits of digital transformation for citizens.', 'اذكر فائدتين للتحول الرقمي بالنسبة للمواطنين.', 'Saving time and effort, getting faster and easier services online.', 'توفير الوقت والجهد والحصول على خدمات أسرع وأسهل عبر الإنترنت.', ['time', 'effort', 'fast', 'easy', 'online', 'save', 'وقت', 'جهد', 'أسرع', 'أسهل', 'توفير'], 'تمكنهم من إنجاز معاملاتهم من المنزل.'],
      [1, 4, 'Mention two examples of peripheral devices that can be connected to a computer.', 'اذكر مثالين للأجهزة الطرفية التي يمكن توصيلها بالكمبيوتر.', 'Printer, scanner, webcam, keyboard, mouse, speakers.', 'الطابعة، الماسح الضوئي، الكاميرا، لوحة المفاتيح، الفأرة.', ['printer', 'scanner', 'mouse', 'keyboard', 'camera', 'speaker', 'طابعة', 'ماسح', 'فأرة', 'لوحة'], 'تتصل الأجهزة الطرفية بالحاسوب وتحتاج غالباً لتعريفات.'],
      [1, 5, 'What is the difference between a Google Account and Gmail?', 'ما الفرق بين حساب جوجل (Google Account) و Gmail؟', 'A Google Account grants access to all Google services (Drive, Meet, YouTube), while Gmail is the email service.', 'حساب جوجل يتيح الدخول لجميع خدمات Google، بينما Gmail هو خدمة البريد الإلكتروني.', ['all', 'service', 'drive', 'meet', 'email', 'جميع', 'خدمات', 'بريد'], 'حساب واحد يمنحك الوصول إلى منظومة Google بالكامل.'],
      [2, 7, 'Mention one stage of designing your digital research project.', 'اذكر مرحلة واحدة من مراحل تصميم مشروعك البحثي الرقمي.', 'Defining the project idea, collecting data, organizing content, designing and presenting.', 'تحديد فكرة المشروع، أو جمع البيانات، أو تنظيم المحتوى، أو العرض والمشاركة.', ['idea', 'defin', 'collect', 'data', 'organiz', 'present', 'فكرة', 'جمع', 'بيانات', 'تنظيم', 'عرض'], 'تنظيم مراحل المشروع يضمن نتيجة احترافية.']
    ]
  ),

  // ==================== MODEL 8 ====================
  makeGuidedModel(
    8,
    [
      [1, 1, 'Using energy-efficient electrical appliances helps .......................... electricity consumption.', 'يساعد استخدام الأجهزة الكهربائية الموفرة للطاقة في .......................... استهلاك الكهرباء.', ['rationalize', 'increase', 'waste', 'double'], ['ترشيد', 'زيادة', 'إهدار', 'مضاعفة'], 0, 'الأجهزة عالية الكفاءة ترشّد استهلاك الكهرباء.'],
      [1, 2, 'A shared trait between green technology and digital transformation is accessing services .......................... .', 'من السمات المشتركة بين التكنولوجيا الخضراء والتحول الرقمي الوصول للخدمات .......................... .', ['slowly and hard', 'unsafely', 'quickly and safely', 'expensively'], ['ببطء وصعوبة', 'بشكل غير آمن', 'بسرعة وأمان', 'بتكلفة عالية'], 2, 'تتميز الخدمات الرقمية الخضراء بالسرعة والأمان.'],
      [1, 3, 'An open-source operating system widely used in smartphones is .......................... .', 'نظام تشغيل مفتوح المصدر واسع الانتشار في الهواتف الذكية هو .......................... .', ['iOS', 'Windows', 'macOS', 'Android'], ['آي أو إس', 'ويندوز', 'ماك أو إس', 'أندرويد Android'], 3, 'نظام Android مفتوح المصدر من Google.'],
      [2, 6, 'One of the popular cloud storage services provided by Apple is .......................... .', 'من أشهر خدمات التخزين السحابي التي تقدمها شركة Apple .......................... .', ['Google Drive', 'iCloud', 'OneDrive', 'Yahoo Mail'], ['جوجل درايف', 'آي كلاود iCloud', 'ون درايف', 'ياهو ميل'], 1, 'iCloud خدمة التخزين السحابي الخاصة بشركة Apple.'],
      [2, 8, 'In Access, the .......................... data type is used to store numeric student grades.', 'في Access يُستخدم نوع البيانات .......................... لتخزين درجات الطلاب الرقمية.', ['Number', 'Text', 'Attachment', 'Hyperlink'], ['رقمي Number', 'نص', 'مرفق', 'ارتباط تشعبي'], 0, 'الدرجات قيم رقمية لذلك نوعها المناسب هو Number.']
    ],
    [
      [1, 1, 'Vehicles running on electricity instead of fossil fuels to reduce air pollution.', 'مركبات تعمل بالكهرباء بدلاً من الوقود الأحفوري لتقليل تلوث الهواء.', 'Electric vehicles|Electric cars', 'السيارات الكهربائية', ['electric', 'vehicle', 'car', 'ev', 'كهربائية', 'كهربائيه'], 'تعمل بالبطاريات وتقلل الانبعاثات الضارة.'],
      [1, 2, 'Applications helping teams communicate and collaborate remotely in digital transformation.', 'تطبيقات تساعد الفرق على التواصل والتعاون عن بُعد في التحول الرقمي.', 'Communication & collaboration tools|Google Meet|Zoom', 'أدوات التواصل والتعاون', ['communicat', 'collaborat', 'meet', 'zoom', 'تواصل', 'تعاون'], 'تشمل Google Meet و Zoom و Microsoft Teams.'],
      [1, 4, 'Setting up and configuring a new peripheral device to work efficiently with the OS.', 'إعداد وتكوين جهاز طرفي جديد ليعمل بكفاءة مع نظام التشغيل.', 'Device setup|Device installation|Driver installation', 'إعداد وتثبيت الجهاز', ['setup', 'install', 'config', 'driver', 'تثبيت', 'إعداد', 'تعريف'], 'يتطلب غالباً تثبيت التعريف الصحيح.'],
      [2, 7, 'A Google Meet feature allowing you to display your screen content to all participants.', 'ميزة في Google Meet تتيح لك عرض محتوى شاشتك لجميع المشاركين.', 'Share screen|Present now', 'مشاركة الشاشة', ['share', 'present', 'مشاركة', 'عرض'], 'تُستخدم لمشاركة العروض التقديمية والمشاريع.'],
      [2, 8, 'A Microsoft Office program dedicated to creating and managing relational databases.', 'برنامج من Microsoft Office مخصص لإنشاء وإدارة قواعد البيانات العلائقية.', 'Microsoft Access|MS Access|Access', 'مايكروسوفت أكسس', ['access', 'أكسس', 'اكسس'], 'يوفر أدوات متقدمة للجداول والنماذج والاستعلامات والتقارير.']
    ],
    [
      [1, 1, 'Green technology relies on fossil fuels such as petroleum as a clean energy source.', 'petroleum', 'تعتمد التكنولوجيا الخضراء على الوقود الأحفوري مثل البترول كمصدر طاقة نظيف.', 'البترول', 'solar|wind|solar energy|wind energy', 'الشمس / الرياح', ['solar', 'wind', 'hydro', 'water', 'شمس', 'رياح', 'مياه'], 'البترول ملوث للبيئة، بينما الشمس والرياح طاقة نظيفة.'],
      [1, 2, 'Digital transformation reduces the need for the internet in completing government transactions.', 'internet', 'يقلل التحول الرقمي الحاجة إلى الإنترنت في إنجاز المعاملات الحكومية.', 'الإنترنت', 'paper|commuting|manual', 'الورق / التنقل', ['paper', 'commut', 'queue', 'manual', 'ورق', 'تنقل', 'طوابير'], 'التحول الرقمي يقلل المعاملات الورقية والتنقل.'],
      [1, 4, 'Modern operating systems do not include built-in drivers for popular peripheral devices.', 'do not include', 'لا تتضمن أنظمة التشغيل الحديثة تعريفات مدمجة للأجهزة الطرفية الشائعة.', 'لا تتضمن', 'include|contain|have', 'تتضمن', ['includ', 'contain', 'have', 'built-in', 'تتضمن', 'تحتوي'], 'تأتي أنظمة التشغيل الحديثة بقائمة كبيرة من التعريفات المدمجة.'],
      [1, 5, 'Outlook is an email service provided by Google.', 'Google', 'يُعد Outlook خدمة بريد إلكتروني تقدمها شركة Google.', 'Google', 'Microsoft', 'Microsoft', ['microsoft', 'مايكروسوفت'], 'Outlook تابع لـ Microsoft بينما Gmail تابع لـ Google.'],
      [2, 9, 'In Access, a table is used to ask a specific question and retrieve data under conditions.', 'table', 'في Access يُستخدم الجدول لطرح سؤال محدد واسترجاع البيانات وفق شروط.', 'الجدول', 'query', 'الاستعلام (Query)', ['query', 'استعلام'], 'الاستعلام يبحث ويسترجع السجلات المطابقة للشروط.']
    ],
    [
      [1, 1, 'Mention two benefits of using solar energy.', 'اذكر فائدتين لاستخدام الطاقة الشمسية.', 'Clean renewable energy, reduces electricity bills and pollution.', 'طاقة نظيفة متجددة، وتقلل فواتير الكهرباء والتلوث.', ['clean', 'renewable', 'bill', 'pollution', 'electricity', 'نظيفة', 'متجددة', 'فواتير', 'تلوث', 'كهرباء'], 'الطاقة الشمسية لا تنفد وصديقة للبيئة.'],
      [1, 2, 'What is meant by Digital Transformation?', 'ما المقصود بالتحول الرقمي؟', 'Integrating digital technology into all areas of work to improve services and efficiency.', 'دمج التكنولوجيا الرقمية في جميع مجالات العمل لتحسين الخدمات والكفاءة.', ['integrat', 'digital', 'work', 'service', 'efficiency', 'دمج', 'رقمية', 'عمل', 'خدمات', 'كفاءة'], 'يحوّل العمليات التقليدية إلى رقمية حديثة.'],
      [1, 4, 'How do you maintain computer efficiency and speed when dealing with programs?', 'كيف تحافظ على كفاءة وسرعة الكمبيوتر عند التعامل مع البرامج؟', 'By removing unused programs and updating the OS and applications.', 'بإزالة البرامج غير المستخدمة وتحديث نظام التشغيل والتطبيقات.', ['remov', 'uninstall', 'unused', 'updat', 'حذف', 'إزالة', 'غير المستخدمة', 'تحديث'], 'تحرير المساحة يحافظ على سرعة الجهاز.'],
      [2, 7, 'Mention two etiquette rules for participating in Google Meet sessions.', 'اذكر قاعدتين من آداب المشاركة في جلسات Google Meet.', 'Muting the mic when not speaking, raising hand before talking, respecting others.', 'كتم الميكروفون عند عدم التحدث، رفع اليد للاستئذان، احترام الآخرين.', ['mute', 'mic', 'hand', 'respect', 'stop', 'كتم', 'ميكروفون', 'يد', 'احترام'], 'الالتزام بآداب الاجتماع يحافظ على الهدوء والنظام.'],
      [2, 8, 'What is the difference between a Field and a Record in a database table?', 'ما الفرق بين الحقل (Field) والسجل (Record) في جدول قاعدة البيانات؟', 'A Field is a column (single attribute), while a Record is a full row (entity data).', 'الحقل عمود (سمة واحدة)، بينما السجل صف كامل (بيانات كيان واحد).', ['column', 'row', 'attribute', 'entity', 'عمود', 'صف', 'سمة'], 'مثال: اسم الطالب حقل، وبيانات طالب كامل سجل.']
    ]
  ),

  // ==================== MODEL 9 ====================
  makeGuidedModel(
    9,
    [
      [1, 1, 'Improving ventilation and insulation in green buildings helps reduce .......................... consumption.', 'يساعد تحسين التهوية والعزل في المباني الخضراء على تقليل استهلاك .......................... .', ['paper', 'energy', 'food', 'fuel'], ['الورق', 'الطاقة', 'الطعام', 'الوقود'], 1, 'العزل والتهوية الجيدة يوفران الطاقة الكهربائية.'],
      [1, 2, 'Digital transformation in companies aims to foster .......................... and offer innovative services.', 'يهدف التحول الرقمي في الشركات إلى تعزيز .......................... وتقديم خدمات مبتكرة.', ['delays', 'errors', 'innovation', 'costs'], ['التأخير', 'الأخطاء', 'الابتكار', 'التكاليف'], 2, 'التحول الرقمي يعزز الابتكار والإبداع.'],
      [1, 3, 'Smartphones and Smart TVs rely on an .......................... to run applications.', 'تعتمد الهواتف الذكية والتلفزيونات الذكية على .......................... لتشغيل التطبيقات.', ['operating system', 'printer', 'scanner', 'keyboard'], ['نظام تشغيل', 'طابعة', 'ماسح ضوئي', 'لوحة مفاتيح'], 0, 'كل جهاز ذكي يحتاج لنظام تشغيل لإدارة تطبيقاته.'],
      [1, 5, 'A feature of email is the ability to send a single message to .......................... at the same time.', 'من مميزات البريد الإلكتروني إمكانية إرسال رسالة واحدة إلى .......................... في نفس الوقت.', ['one person only', 'multiple people', 'a turned-off PC', 'a printer'], ['شخص واحد فقط', 'عدة أشخاص', 'جهاز مغلق', 'طابعة'], 1, 'يمكن إرسال الرسالة ومرفقاتها لعدة مستلمين معاً.'],
      [2, 9, 'To execute a query and view its results in Access, we click the .......................... icon.', 'لتنفيذ الاستعلام وعرض نتائجه في Access ننقر على أيقونة .......................... .', ['Delete', 'Close', 'Run', 'Save'], ['حذف', 'إغلاق', 'تشغيل Run', 'حفظ'], 2, 'زر Run يشغّل الاستعلام ويعرض النتائج.']
    ],
    [
      [1, 1, 'Natural renewable energy sources that never run out, such as sun, wind, and water.', 'مصادر طاقة طبيعية متجددة لا تنفد مثل الشمس والرياح والمياه.', 'Renewable energy', 'الطاقة المتجددة', ['renewable', 'energy', 'متجددة', 'طاقة'], 'صديقة للبيئة ولا تسبب تلوثاً.'],
      [1, 2, 'Linking all government agencies electronically to deliver services to citizens online.', 'ربط جميع الجهات الحكومية إلكترونياً لتقديم الخدمات للمواطنين عبر الإنترنت.', 'Digital Egypt|E-government|Digital transformation', 'مصر الرقمية / الحكومة الإلكترونية', ['digital egypt', 'e-gov', 'government', 'transformation', 'مصر الرقمية', 'إلكترونية', 'تحول'], 'تسهل الحصول على الخدمات الحكومية دون طوابير.'],
      [1, 3, 'Operating systems whose source code can be viewed, modified, and developed by programmers.', 'أنظمة تشغيل يمكن للمبرمجين الاطلاع على شفرتها المصدرية وتعديلها وتطويرها.', 'Open-source operating systems|Open-source OS', 'أنظمة التشغيل مفتوحة المصدر', ['open', 'source', 'linux', 'android', 'مفتوح', 'مفتوحة', 'مصدر'], 'مثل Linux و Android.'],
      [2, 6, 'Technology allowing access to data and programs stored on remote servers via the internet.', 'تكنولوجيا تتيح الوصول إلى البيانات والبرامج المخزنة على خوادم بعيدة عبر الإنترنت.', 'Cloud computing', 'الحوسبة السحابية', ['cloud', 'computing', 'حوسبة', 'سحابية'], 'تعمل من أي مكان باستخدام متصفح واتصال بالإنترنت.'],
      [2, 9, 'A graphical interface designed to enter and display data for one record at a time easily.', 'واجهة رسومية مصممة لإدخال وعرض بيانات سجل واحد في كل مرة بسهولة.', 'Form', 'النموذج (Form)', ['form', 'نموذج'], 'يعرض النموذج كل سجل بشكل منظم وواضح.']
    ],
    [
      [1, 1, 'Sensors work to increase water waste in public places.', 'increase', 'تعمل المستشعرات على زيادة هدر المياه في الأماكن العامة.', 'زيادة', 'reduce|decrease|prevent', 'تقليل / منع', ['reduc', 'decreas', 'prevent', 'stop', 'save', 'تقليل', 'منع', 'خفض'], 'توقف المستشعرات تدفق المياه تلقائياً لتقليل الهدر.'],
      [1, 2, 'Damaging papers is one of the goals of digital transformation in government institutions.', 'Damaging papers', 'يُعد إتلاف الأوراق من أهداف التحول الرقمي في المؤسسات الحكومية.', 'إتلاف الأوراق', 'saving paper|digitizing|digitalizing', 'توفير الورق / الرقمنة', ['sav', 'digit', 'reduc', 'paperless', 'توفير', 'رقمنة', 'تقليل'], 'التحول الرقمي يحفظ المستندات رقمياً ويوفر الورق.'],
      [1, 4, 'Word is used to compress files and reduce their storage space.', 'Word', 'يُستخدم برنامج Word لضغط الملفات وتقليل مساحتها التخزينية.', 'Word', 'WinRAR|WinZip|7-Zip', 'WinRAR', ['winrar', 'winzip', 'zip', '7-zip', 'rar', 'وينرار'], 'WinRAR متخصص في ضغط وفك ضغط الملفات.'],
      [1, 5, 'Email allows sending text only without the ability to attach files or images.', 'only', 'يسمح البريد الإلكتروني بإرسال النصوص فقط دون إرفاق ملفات أو صور.', 'فقط', 'and attachments|and files|files', 'ومرفقات / وملفات', ['attach', 'file', 'image', 'photo', 'مرفق', 'ملف', 'صور'], 'يمكن إرفاق الصور والمستندات والملفات عبر البريد الإلكتروني.'],
      [2, 8, 'In Access, the Date/Time data type is used to store student names.', 'Date/Time', 'في Access يُستخدم نوع البيانات تاريخ/وقت لتخزين أسماء الطلاب.', 'تاريخ/وقت', 'Short Text|Text', 'نص قصير (Short Text)', ['text', 'short text', 'نص'], 'أسماء الطلاب نصوص لذلك نوعها المناسب هو Short Text.']
    ],
    [
      [1, 1, 'Mention two harms of environmental pollution that green technology seeks to address.', 'اذكر ضررين من أضرار التلوث البيئي تسعى التكنولوجيا الخضراء لمعالجتهما.', 'Air pollution, global warming, climate change, and resource depletion.', 'تلوث الهواء، الاحتباس الحراري، تغير المناخ، واستنزاف الموارد.', ['air', 'warming', 'climate', 'co2', 'emission', 'تلوث', 'احتباس', 'مناخ', 'انبعاثات'], 'تقلل التكنولوجيا الخضراء غاز ثاني أكسيد الكربون والانبعاثات.'],
      [1, 2, 'How does digital transformation help reduce commuting and traffic congestion?', 'كيف يساعد التحول الرقمي في تقليل التنقل والازدحام المروري؟', 'By enabling citizens to complete services online from home.', 'بتمكين المواطنين من إنجاز خدماتهم عبر الإنترنت من المنزل.', ['online', 'home', 'internet', 'remote', 'منزل', 'إنترنت', 'عن بعد', 'إلكترون'], 'الخدمات الإلكترونية تغني عن الذهاب للمصالح الحكومية.'],
      [1, 3, 'What is the difference between open-source and closed-source operating systems?', 'ما الفرق بين أنظمة التشغيل مفتوحة المصدر ومغلقة المصدر؟', 'Open-source code can be viewed and modified; closed-source cannot.', 'مفتوحة المصدر يمكن رؤية شفرتها وتعديلها، أما مغلقة المصدر فلا يمكن تعديلها.', ['view', 'modif', 'code', 'cannot', 'شفرة', 'تعديل', 'رؤية', 'لا يمكن'], 'Linux مفتوح المصدر وWindows مغلق المصدر.'],
      [1, 5, 'Mention two steps to create a new email account.', 'اذكر خطوتين لإنشاء حساب بريد إلكتروني جديد.', 'Visit provider site (Gmail), enter personal info, choose a unique username and strong password.', 'زيارة موقع مزود الخدمة (مثل Gmail)، إدخال البيانات الشخصية، اختيار اسم مستخدم فريد وكلمة مرور قوية.', ['visit', 'gmail', 'info', 'username', 'password', 'موقع', 'بيانات', 'مستخدم', 'كلمة مرور'], 'يلزم وجود حساب Google لاستخدام خدمات Google.'],
      [2, 8, 'Mention two Data Types in Microsoft Access.', 'اذكر نوعين من أنواع البيانات في Microsoft Access.', 'Short Text, Number, Date/Time, Currency, AutoNumber, Yes/No.', 'Short Text، Number، Date/Time، Currency، AutoNumber.', ['text', 'number', 'date', 'currency', 'autonumber', 'yes/no', 'نص', 'رقمي', 'تاريخ', 'عملة', 'ترقيم'], 'يُحدَّد نوع البيانات حسب طبيعة المعلومة المخزنة.']
    ]
  ),

  // ==================== MODEL 10 ====================
  makeGuidedModel(
    10,
    [
      [1, 1, 'An example of devices that rationalize electricity consumption using sensors is .......................... .', 'مثال على الأجهزة التي ترشد استهلاك الكهرباء باستخدام المستشعرات .......................... .', ['smart lamps', 'paper books', 'pens', 'bags'], ['المصابيح الذكية', 'الكتب الورقية', 'الأقلام', 'الحقائب'], 0, 'تُضاء المصابيح الذكية وتنطفئ تلقائياً بالمستشعرات.'],
      [1, 2, 'Approved electronic payment tools in Egypt include payment cards and .......................... .', 'تشمل أدوات الدفع الإلكتروني المعتمدة في مصر بطاقات الدفع و .......................... .', ['e-wallets', 'printers', 'monitors', 'scanners'], ['المحافظ الإلكترونية', 'الطابعات', 'الشاشات', 'الماسحات الضوئية'], 0, 'المحافظ الإلكترونية وتطبيق InstaPay وبطاقات ميزة.'],
      [1, 3, 'A closed-source operating system produced by Microsoft is .......................... .', 'نظام تشغيل مغلق المصدر من إنتاج شركة Microsoft هو .......................... .', ['Linux', 'Android', 'Windows', 'Ubuntu'], ['لينكس', 'أندرويد', 'ويندوز Windows', 'أوبونتو'], 2, 'Microsoft Windows أشهر نظام تشغيل مغلق المصدر للحواسيب.'],
      [2, 6, 'One field of using cloud computing in education is .......................... .', 'من مجالات استخدام الحوسبة السحابية في التعليم .......................... .', ['Google Classroom', 'violent games', 'viruses', 'malware'], ['جوجل كلاس روم', 'الألعاب العنيفة', 'الفيروسات', 'البرمجيات الخبيثة'], 0, 'Google Classroom و Microsoft Teams للتعليم السحابي.'],
      [2, 9, 'When creating a query in Access, we choose the data source from the .......................... dialog.', 'عند إنشاء استعلام في Access نختار مصدر البيانات من مربع حوار .......................... .', ['Show Table', 'Print', 'Exit', 'Cut'], ['إظهار الجدول Show Table', 'طباعة', 'خروج', 'قص'], 0, 'مربع Show Table يتيح إضافة الجداول كمصدر بيانات للاستعلام.']
    ],
    [
      [1, 1, 'Technology aiming to reduce the negative impact of human activities on the environment.', 'تكنولوجيا تهدف إلى تقليل الأثر السلبي للأنشطة البشرية على البيئة.', 'Green technology', 'التكنولوجيا الخضراء', ['green', 'sustainable', 'clean', 'خضراء', 'مستدامة', 'نظيفة'], 'تحمي البيئة وترشّد استخدام مواردها.'],
      [1, 2, 'Integrating digital tools into educational, commercial, and government operations.', 'دمج الأدوات الرقمية في العمليات التعليمية والتجارية والحكومية.', 'Digital transformation', 'التحول الرقمي', ['digital', 'transformation', 'تحول', 'رقمي'], 'يرفع كفاءة وسرعة جميع المعاملات.'],
      [1, 4, 'A hardware device connected to a PC to perform an extra function like printing or scanning.', 'جهاز مادي يُوصَّل بالكمبيوتر لأداء وظيفة إضافية مثل الطباعة أو المسح الضوئي.', 'Peripheral device|Peripheral', 'الجهاز الطرفي', ['peripheral', 'طرفي', 'ملحق'], 'مثل الطابعة والماسح الضوئي والكاميرا.'],
      [1, 5, 'Unwanted or fraudulent electronic messages arriving in an email inbox.', 'رسائل إلكترونية غير مرغوب فيها أو احتيالية تصل إلى صندوق البريد الوارد.', 'Spam|Phishing emails', 'الرسائل المزعجة / الاحتيالية', ['spam', 'phish', 'junk', 'مزعجة', 'احتيال'], 'من أبرز عيوب ومخاطر استخدام البريد الإلكتروني.'],
      [2, 9, 'A database tool used to extract specific information from one or more tables.', 'أداة في قاعدة البيانات تُستخدم لاستخراج معلومات محددة من جدول أو أكثر.', 'Query', 'الاستعلام (Query)', ['query', 'استعلام'], 'يعرض فقط البيانات التي تحقق الشروط المطلوبة.']
    ],
    [
      [1, 1, 'Green technology is sometimes called polluting technology.', 'polluting', 'تُسمّى التكنولوجيا الخضراء أحياناً بالتكنولوجيا الملوثة.', 'الملوثة', 'sustainable|clean|eco-friendly', 'المستدامة / النظيفة', ['sustain', 'clean', 'eco', 'مستدامة', 'نظيفة', 'صديقة'], 'تُعرف التكنولوجيا الخضراء بالنظيفة أو المستدامة.'],
      [1, 2, 'A benefit of digital transformation is increasing human errors in data entry.', 'increasing', 'من فوائد التحول الرقمي زيادة الأخطاء البشرية في إدخال البيانات.', 'زيادة', 'reducing|decreasing|minimizing', 'تقليل', ['reduc', 'decreas', 'minimiz', 'lower', 'تقليل', 'خفض'], 'الأتمتة الرقمية تقلل الأخطاء البشرية.'],
      [1, 4, 'Programs are installed by single-clicking the executable setup file.', 'single-clicking', 'يتم تثبيت البرامج بالنقر مرة واحدة على ملف التثبيت التنفيذي.', 'مرة واحدة', 'double-clicking|double click', 'النقر المزدوج', ['double', 'مزدوج', 'مرتين'], 'ننقر نقراً مزدوجاً (Double-click) لتشغيل Setup.exe.'],
      [2, 7, 'Google Meet is used only for sending text messages and does not support video.', 'Google Meet', 'يُستخدم Google Meet فقط لإرسال الرسائل النصية ولا يدعم الفيديو.', 'Google Meet', 'supports|SMS|chat', 'يدعم الفيديو (supports)', ['support', 'sms', 'text', 'chat', 'يدعم', 'نعم'], 'Google Meet يدعم الفيديو والصوت ومشاركة الشاشة.'],
      [2, 8, 'A database table consists of columns called records and rows called fields.', 'records', 'يتكون جدول قاعدة البيانات من أعمدة تُسمّى سجلات وصفوف تُسمّى حقولاً.', 'سجلات', 'fields / records|fields', 'حقول (fields)', ['field', 'حقول', 'حقل'], 'الأعمدة = حقول (Fields)، والصفوف = سجلات (Records).']
    ],
    [
      [1, 1, 'Mention two examples of green technology applications at home.', 'اذكر مثالين لتطبيقات التكنولوجيا الخضراء في المنزل.', 'Smart LED lamps, water-saving sensor faucets, solar panels, energy-efficient appliances.', 'المصابيح الذكية LED، صنابير المياه بالمستشعرات، الألواح الشمسية، الأجهزة الموفرة.', ['led', 'lamp', 'sensor', 'faucet', 'solar', 'efficient', 'مصابيح', 'مستشعر', 'صنابير', 'شمسية', 'موفرة'], 'ترشد الكهرباء والمياه داخل المنزل.'],
      [1, 2, "Why is digital transformation essential for maintaining companies' competitiveness?", 'لماذا يُعد التحول الرقمي ضرورياً للحفاظ على تنافسية الشركات؟', 'Because it boosts efficiency, lowers costs, improves quality, and reaches new markets.', 'لأنه يرفع الكفاءة ويخفض التكاليف ويحسّن الجودة ويصل لأسواق جديدة.', ['efficiency', 'cost', 'quality', 'market', 'customer', 'innovat', 'كفاءة', 'تكاليف', 'جودة', 'أسواق', 'عملاء', 'ابتكار'], 'يساعد الشركات على مواكبة التطور وجذب عملاء أكثر.'],
      [1, 4, 'What is the function of a Driver?', 'ما وظيفة برنامج التعريف (Driver)؟', 'It enables the operating system to communicate with and operate a peripheral device.', 'يمكّن نظام التشغيل من التواصل مع الجهاز الطرفي وتشغيله بشكل صحيح.', ['communicat', 'operat', 'peripheral', 'device', 'recognize', 'تواصل', 'تشغيل', 'تعرف', 'جهاز', 'طرفي'], 'بدون التعريف قد لا يعمل الجهاز الطرفي بكفاءة.'],
      [2, 7, 'Mention two uses of Google Meet in project management.', 'اذكر استخدامين لبرنامج Google Meet في إدارة المشاريع.', 'Holding remote team meetings, sharing project screens, live chat, real-time collaboration.', 'عقد اجتماعات الفريق عن بُعد، مشاركة شاشات المشروع، الدردشة المباشرة، التعاون الفوري.', ['meeting', 'share', 'screen', 'chat', 'collaborat', 'team', 'اجتماع', 'مشاركة', 'شاشة', 'تعاون', 'فريق'], 'يسهل متابعة العمل الجماعي عن بُعد.'],
      [2, 8, 'Mention two steps to create a new table in Microsoft Access.', 'اذكر خطوتين لإنشاء جدول جديد في Microsoft Access.', 'Click the Create tab, then select Table or Table Design, add fields and set data types.', 'انقر على تبويب Create ثم اختر Table أو Table Design وحدد الحقول وأنواع البيانات.', ['create', 'table', 'design', 'field', 'type', 'إنشاء', 'جدول', 'تصميم', 'حقل', 'نوع'], 'تُنشأ الجداول وتُصمّم من تبويب Create.']
    ]
  )
];
