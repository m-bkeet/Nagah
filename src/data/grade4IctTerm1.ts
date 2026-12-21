import { ExamQuestion, QuestionBankItem } from '../types';

export interface Grade4LessonSummary {
  lessonId: string;
  unitNumber: 1 | 2;
  lessonNumber: number;
  titleEn: string;
  titleAr: string;
  keyPointsEn: string[];
  keyPointsAr: string[];
  keyTerms: { term: string; meaningAr: string }[];
}

export interface Grade4BankQuestion {
  id: string;
  unitNumber: 1 | 2;
  lessonId: string;
  lessonTitle: string;
  questionType: 'mcq' | 'true_false' | 'fill_blanks' | 'short_answer';
  difficulty: 'easy' | 'medium' | 'hard';
  questionText: string;
  options?: string[];
  correctAnswer: string;
  keywords?: string[];
  marks: number;
  explanation: string;
}

export const GRADE4_UNIT1_SUMMARIES: Grade4LessonSummary[] = [
  {
    lessonId: 'g4_t1_u1_l1',
    unitNumber: 1,
    lessonNumber: 1,
    titleEn: 'Scientific Exploration Tools',
    titleAr: 'الدرس 1: أدوات الاستكشافات العلمية',
    keyPointsEn: [
      'Scientists and archaeologists use modern technological tools to explore sites without digging.',
      'Satellites & Drones capture high-resolution photographs of Earth from above to locate sites.',
      'GPS (Global Positioning System) relies on satellites to determine exact places and locations.',
      'GPR (Ground Penetrating Radar) finds buried objects under the surface of the Earth.',
      'Magnetometer measures the magnetic field to detect underground minerals and metallic objects.'
    ],
    keyPointsAr: [
      'يستخدم العلماء والمستكشفون أدوات تكنولوجية حديثة لاستكشاف المواقع دون الحاجة للحفر.',
      'الأقمار الصناعية والطائرات بدون طيار (Drones) تلتقط صوراً دقيقة لسطح الأرض.',
      'نظام تحديد المواقع GPS يعتمد على الأقمار الصناعية لتحديد الأماكن.',
      'الرادار المخترق للأرض GPR يكتشف الأجسام المدفونة تحت سطح الأرض.',
      'مقياس المغناطيسية Magnetometer يقيس المجال المغناطيسي لاكتشاف المعادن تحت الأرض.'
    ],
    keyTerms: [
      { term: 'GPS', meaningAr: 'نظام تحديد المواقع العالمي عبر الأقمار الصناعية' },
      { term: 'GPR', meaningAr: 'الرادار المخترق للأرض لاكتشاف الأجسام المدفونة' },
      { term: 'Magnetometer', meaningAr: 'مقياس المغناطيسية لاكتشاف المعادن تحت الأرض' }
    ]
  },
  {
    lessonId: 'g4_t1_u1_l2',
    unitNumber: 1,
    lessonNumber: 2,
    titleEn: 'Evolution of Technology',
    titleAr: 'الدرس 2: التكنولوجيا وتطورها التاريخي',
    keyPointsEn: [
      'Pre-Mechanical Age (3000 BCE – 1450 CE): people communicated using pictures, hieroglyphs, pens, paper, and Abacus.',
      'Mechanical Age (1450 – 1840): Printing press made books easier to produce; Pascaline was an early mechanical calculator.',
      'Electro-Mechanical Age (1840 – 1940): Electricity introduced the Telegraph, Telephone, and early Record/Play machines.',
      'Electronic Age (1940 – Present): Computers, Laptops, Smartphones, GPS, and Satellites connected the world.'
    ],
    keyPointsAr: [
      'عصر ما قبل الثورة الميكانيكية: الصور والهيروغليفية والأقلام والأوراق والعداد الرقمي (Abacus).',
      'عصر الثورة الميكانيكية: آلة الطباعة وآلة باسكالين للحساب (Pascaline).',
      'عصر الثورة الكهروميكانيكية: استخدام الكهرباء وظهور التلغراف والهاتف.',
      'عصر الثورة الإلكترونية (الحاضر): الكمبيوتر والمحمول والهواتف الذكية والأقمار الصناعية.'
    ],
    keyTerms: [
      { term: 'Pascaline', meaningAr: 'أول آلة حاسبة ميكانيكية' },
      { term: 'Telegraph', meaningAr: 'أول جهاز تواصل بالكهرباء عبر الشفرات' }
    ]
  },
  {
    lessonId: 'g4_t1_u1_l3',
    unitNumber: 1,
    lessonNumber: 3,
    titleEn: 'Components of Computer Systems',
    titleAr: 'الدرس 3: مكونات جهاز الكمبيوتر',
    keyPointsEn: [
      'Input devices enter data into the computer: Keyboard, Mouse, Microphone, Scanner, Camera, Touch Screen.',
      'Output devices show processed information: Monitor (Screen), Printer, Speakers, Speech Synthesizer, Braille Terminal.',
      'The CPU (Central Processing Unit) processes data inside the hardware components.',
      'Hardware refers to the physical parts you can touch (Keyboard, CPU, Monitor); Software refers to programs.'
    ],
    keyPointsAr: [
      'وحدات الإدخال تدخل البيانات: لوحة المفاتيح، الفأرة، الميكروفون، الماسح الضوئي، الكاميرا.',
      'وحدات الإخراج تعرض المعلومات: الشاشة، الطابعة، السماعات، نظام برايل.',
      'وحدة المعالجة المركزية (CPU) هي المسؤولة عن معالجة البيانات.',
      'المكونات المادية (Hardware) هي الأجزاء الملموسة، بينما البرمجيات (Software) هي البرامج.'
    ],
    keyTerms: [
      { term: 'CPU', meaningAr: 'وحدة المعالجة المركزية — عقل الكمبيوتر' },
      { term: 'Braille Terminal', meaningAr: 'جهاز إخراج يساعد المكفوفين على القراءة باللمس' }
    ]
  },
  {
    lessonId: 'g4_t1_u1_l4',
    unitNumber: 1,
    lessonNumber: 4,
    titleEn: 'Software, Operating Systems & Assistive Technology',
    titleAr: 'الدرس 4: البرمجيات وأنظمة التشغيل والتكنولوجيا المساعدة',
    keyPointsEn: [
      'Computer cycle: User types in Word -> Operating System (Windows) sends data to CPU -> CPU processes and returns to OS -> OS displays on Screen.',
      'Common software: Microsoft Word (typing reports), Excel (tables & charts), PowerPoint (presentations), Browser (surfing web).',
      'Assistive Technology helps People of Determination: Screen magnification software (low vision), Screen readers (blind), Hearing aids, Alternative communication software, Sport tools (paracycling / prosthetic legs).',
      'Stephen Hawking used a speech synthesizer attached to his wheelchair to communicate.'
    ],
    keyPointsAr: [
      'دورة التشغيل: المستخدم يكتب -> نظام التشغيل يرسل للمعالج CPU -> يعالج ويرسل لنظام التشغيل -> يعرض على الشاشة.',
      'البرامج: Word للكتابة، PowerPoint للعروض التقديمية، المتصفح للإنترنت.',
      'التكنولوجيا المساعدة لذوي الهمم: مكبرات الشاشة، قارئات الشاشة، سماعات الأذن، الأطراف الصناعية.',
      'استخدم ستيفن هوكينج مركّب الكلام للتواصل مع الآخرين.'
    ],
    keyTerms: [
      { term: 'Operating System', meaningAr: 'نظام التشغيل (مثل Windows) — الوسيط بين المستخدم والكمبيوتر' },
      { term: 'Screen Magnification', meaningAr: 'برمجيات تكبير الشاشة لضعاف البصر' },
      { term: 'Screen Reader', meaningAr: 'قارئ الشاشة لتحويل النص لصوت لمساعدة المكفوفين' }
    ]
  },
  {
    lessonId: 'g4_t1_u1_l5',
    unitNumber: 1,
    lessonNumber: 5,
    titleEn: 'Collecting, Analyzing Data & Bar Graphs',
    titleAr: 'الدرس 5: جمع البيانات وتحليلها والتعبير عنها برسم بياني',
    keyPointsEn: [
      'Researchers collect data from books, articles, surveys, and experiments.',
      'Analysis means reviewing and interpreting the collected data to look for patterns and trends.',
      'A Bar Graph is the most common graph used to clearly display and compare different categories of information.',
      'Microsoft Excel is used to create bar graphs easily.'
    ],
    keyPointsAr: [
      'جمع البيانات يتم من الكتب والمقالات والاستطلاعات والتجارب.',
      'تحليل البيانات يشمل مراجعة وتفسير البيانات المجمعة لاكتشاف الأنماط والاتجاهات.',
      'الرسم البياني العمودي (Bar Graph) هو الأكثر شيوعاً لعرض ومقارنة المعلومات.',
      'يُستخدم برنامج Excel لرسم المخططات البيانية بسهولة.'
    ],
    keyTerms: [
      { term: 'Analysis', meaningAr: 'مراجعة وتفسير البيانات المجمعة' },
      { term: 'Bar Graph', meaningAr: 'الرسم البياني العمودي الأكثر شيوعاً' }
    ]
  },
  {
    lessonId: 'g4_t1_u1_l6',
    unitNumber: 1,
    lessonNumber: 6,
    titleEn: 'Common ICT Problems & Troubleshooting',
    titleAr: 'الدرس 6: مشكلات شائعة لتكنولوجيا المعلومات والحلول',
    keyPointsEn: [
      'An app does not open: Restart device, check for software updates, or uninstall and reinstall the app.',
      'Mouse cursor is not working: Check cable connection, replace batteries if wireless, then restart the PC.',
      'Cannot find a downloaded file: Check the Downloads folder (Documents / Pictures depending on type) or use the Search box.',
      'Screen freezes: Press Ctrl + Alt + Del together to open Task Manager, or hold the power button for a restart.',
      'If you have tried all steps and still cannot solve the problem, ask your teacher or a family member for help.'
    ],
    keyPointsAr: [
      'توقف تطبيق عن الفتح: أعد تشغيل الجهاز، حدّث البرنامج، أو احذفه وأعد تثبيته.',
      'مؤشر الفأرة لا يعمل: تأكد من توصيل الكابل في اللوحة الأم وأعد التشغيل.',
      'عدم العثور على ملف: ابحث في مجلد Downloads أو استخدم مربع البحث Search.',
      'توقف الشاشة (Screen Freeze): اضغط Ctrl + Alt + Del معاً.',
      'إذا جربت كل الحلول ولم تُحل المشكلة: اطلب المساعدة من معلمك أو أحد أفراد أسرتك.'
    ],
    keyTerms: [
      { term: 'Ctrl + Alt + Del', meaningAr: 'اختصار حل مشكلة تجمد الشاشة' },
      { term: 'Downloads Folder', meaningAr: 'المجلد الافتراضي للملفات المحملة من الإنترنت' }
    ]
  }
];

export const GRADE4_UNIT2_SUMMARIES: Grade4LessonSummary[] = [
  {
    lessonId: 'g4_t1_u2_l1',
    unitNumber: 2,
    lessonNumber: 1,
    titleEn: 'Protection from Internet Risks & Reliable Sources',
    titleAr: 'الدرس 1: الحماية من مخاطر شبكة الإنترنت والمصادر الموثوقة',
    keyPointsEn: [
      'Always protect yourself from online risks such as spam, malware, untrusted links, and unsafe downloads.',
      'Always verify sources: check who wrote the article, when it was published, and avoid sites full of spelling mistakes or personal opinions.',
      'Trusted Egyptian digital library: Egyptian Knowledge Bank (EKB) provides accurate, safe educational content.'
    ],
    keyPointsAr: [
      'احمِ نفسك دائماً من مخاطر الإنترنت مثل الرسائل المزعجة والبرمجيات الضارة والروابط غير الموثوقة.',
      'يجب تدقيق المصادر وتجنب المواقع ذات الأخطاء الإملائية أو الآراء الشخصية.',
      'بنك المعرفة المصري (EKB) مصدر مجاني وموثوق للمعلومات العلمية.'
    ],
    keyTerms: [
      { term: 'EKB', meaningAr: 'بنك المعرفة المصري — مصدر موثوق للمعلومات' }
    ]
  },
  {
    lessonId: 'g4_t1_u2_l2',
    unitNumber: 2,
    lessonNumber: 2,
    titleEn: 'Online Dangers & Staying Safe',
    titleAr: 'الدرس 2: المخاطر المرتبطة بشبكة الإنترنت ووسائل الأمان',
    keyPointsEn: [
      'Never share personal data (full name, address, school name, password, phone number) with strangers online.',
      'Avoid clicking suspicious links or downloading files from unknown websites (risk of malware/viruses).',
      'Block unwanted people and ignore spam messages or pop-up ads offering fake prizes.'
    ],
    keyPointsAr: [
      'عدم مشاركة البيانات الشخصية (العنوان، المدرسة، كلمة المرور) مع الغرباء.',
      'تجنب الروابط المشبوهة والملفات من مواقع غير موثوقة لحماية الجهاز من الفيروسات.',
      'حظر الأشخاص المزعجين وتجاهل الرسائل المزعجة (Spam).'
    ],
    keyTerms: [
      { term: 'Block', meaningAr: 'منع الشخص من التواصل معك أو رؤية منشوراتك' },
      { term: 'Malware / Virus', meaningAr: 'برمجيات ضارة تصيب الجهاز عند تحميل ملفات غير آمنة' }
    ]
  },
  {
    lessonId: 'g4_t1_u2_l3',
    unitNumber: 2,
    lessonNumber: 3,
    titleEn: 'Using ICT Tools Ethically & Tagging',
    titleAr: 'الدرس 3: استخدام أدوات التكنولوجيا بطريقة أخلاقية',
    keyPointsEn: [
      'Ask permission from friends before tagging them in a photo or post online.',
      'Always credit the source when you quote information or share someone else’s work.',
      'Think carefully before posting: a digital footprint stays online permanently.'
    ],
    keyPointsAr: [
      'استئذان الأصدقاء قبل الإشارة إليهم (Tag) في الصور أو المنشورات.',
      'ذكر المصدر عند استخدام معلومات أو أعمال الآخرين.',
      'البصمة الرقمية تبقى مسجلة على الإنترنت، لذا فكر قبل النشر.'
    ],
    keyTerms: [
      { term: 'Tagging', meaningAr: 'الإشارة لصديق في منشور أو صورة' },
      { term: 'Crediting Sources', meaningAr: 'ذكر اسم صاحب المعلومة الأصلي' }
    ]
  },
  {
    lessonId: 'g4_t1_u2_l4',
    unitNumber: 2,
    lessonNumber: 4,
    titleEn: 'Smart & Safe Internet Searching',
    titleAr: 'الدرس 4: كيفية البحث بذكاء وأمان على الإنترنت',
    keyPointsEn: [
      'Use child-safe browsers and search engines designed for students.',
      'Search Tips: Put exact phrases inside quotation marks (" ") to narrow results.',
      'Use the (+) sign to include a required word, and the (-) sign to exclude unwanted results.'
    ],
    keyPointsAr: [
      'استخدام متصفحات ومحركات بحث آمنة للأطفال.',
      'وضع الجملة بين علامتي تنصيص (" ") للحصول على نتائج مطابقة تماماً.',
      'استخدام (+) لتضمين كلمة، و(-) لاستبعاد كلمة غير مرغوبة من نتائج البحث.'
    ],
    keyTerms: [
      { term: '"Exact Phrase"', meaningAr: 'البحث عن جملة محددة بدقة' },
      { term: '+ / - Operators', meaningAr: 'رموز لتضمين أو استبعاد كلمات في البحث' }
    ]
  },
  {
    lessonId: 'g4_t1_u2_l5',
    unitNumber: 2,
    lessonNumber: 5,
    titleEn: 'Cyberbullying, Identity Theft & Digital Security Plan',
    titleAr: 'الدرس 5–7: التنمر الإلكتروني وسرقة الهوية وخطة الأمان الرقمي',
    keyPointsEn: [
      'Cyberbullying is repeated unkind behavior online via posts, texts, or messages. Always tell a parent/teacher, take a screenshot, and block the bully.',
      'Identity Theft happens when someone steals your personal info or accounts. Prevent it with strong, unique passwords (8+ characters: upper/lower letters, numbers, symbols).',
      'Use Antivirus software and keep passwords secret for each website.',
      'Domain endings: .gov (Government), .edu (Education), .org (Non-profit), .com (Commercial).'
    ],
    keyPointsAr: [
      'التنمر الإلكتروني هو سلوك عدائي عبر الإنترنت — أبلغ والديك أو معلمك واحظر المتنمر.',
      'سرقة الهوية تُمنع بكلمات مرور قوية ومختلفة لكل حساب (حروف كبيرة وصغيرة وأرقام ورموز).',
      'استخدم برنامج مكافحة الفيروسات (Antivirus) ولا تستخدم نفس كلمة المرور لجميع المواقع.',
      'نطاقات المواقع: .gov حكومي، .edu تعليمي، .org غير ربحي، .com تجاري.'
    ],
    keyTerms: [
      { term: 'Cyberbullying', meaningAr: 'التنمر الإلكتروني عبر الرسائل والمنشورات' },
      { term: 'Strong Password', meaningAr: 'كلمة مرور تحتوي على حروف وأرقام ورموز (8 خانات فأكثر)' },
      { term: '.edu / .gov', meaningAr: 'نطاقات موثوقة تعليمية وحكومية' }
    ]
  }
];

export const GRADE4_ICT_TERM1_BANK: Grade4BankQuestion[] = [
  // ================= SECTION 1: CHOOSE (MCQ) =================
  {
    id: 'g4-mcq-1',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l1',
    lessonTitle: 'Lesson 1: Scientific Exploration Tools',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'GPS relies on ........... to determine places and locations.',
    options: ['Satellite', 'GPR', 'Magnetometer', 'Keyboard'],
    correctAnswer: 'Satellite',
    marks: 2,
    explanation: 'GPS (Global Positioning System) uses satellites orbiting Earth to pinpoint exact locations.'
  },
  {
    id: 'g4-mcq-2',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l3',
    lessonTitle: 'Lesson 3: Computer Components',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '........... is considered from the hardware components of the computer.',
    options: ['PowerPoint', 'Browser', 'The CPU', 'Windows'],
    correctAnswer: 'The CPU',
    marks: 2,
    explanation: 'The CPU (Central Processing Unit) is a physical hardware component; PowerPoint, Browser, and Windows are software.'
  },
  {
    id: 'g4-mcq-3',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l5',
    lessonTitle: 'Lesson 5: Collecting & Analyzing Data',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'A common graph is a ........... graph.',
    options: ['Bar', 'Table', 'Art', 'Word'],
    correctAnswer: 'Bar',
    marks: 2,
    explanation: 'A Bar graph is the most common chart used to display and compare different sets of collected data.'
  },
  {
    id: 'g4-mcq-4',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l4',
    lessonTitle: 'Lesson 4: Assistive Technology',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '........... helps visually impaired people interact with and enlarge the computer screen.',
    options: ['Screen reader', 'Screen magnification', 'GPS', 'Printer'],
    correctAnswer: 'Screen magnification',
    marks: 2,
    explanation: 'Screen magnification software enlarges everything on a computer screen so people with poor vision can see clearly.'
  },
  {
    id: 'g4-mcq-5',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l1',
    lessonTitle: 'Lesson 1: Scientific Exploration Tools',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'The ........... device is used to detect metallic coins and minerals buried underground.',
    options: ['Magnetometer', 'GPS', 'Printer', 'Microphone'],
    correctAnswer: 'Magnetometer',
    marks: 2,
    explanation: 'A Magnetometer measures magnetic fields to find underground metals.'
  },
  {
    id: 'g4-mcq-6',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l1',
    lessonTitle: 'Lesson 1: Scientific Exploration Tools',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'Archaeologists use ........... to discover buried non-metallic objects beneath the Earth surface without digging.',
    options: ['GPR (Ground Penetrating Radar)', 'Speakers', 'Scanner', 'Pascaline'],
    correctAnswer: 'GPR (Ground Penetrating Radar)',
    marks: 2,
    explanation: 'Ground Penetrating Radar (GPR) sends waves underground to locate buried structures and objects.'
  },
  {
    id: 'g4-mcq-7',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l2',
    lessonTitle: 'Lesson 2: Evolution of Technology',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'The ........... machine was an early mechanical calculator invented during the Mechanical Age.',
    options: ['Pascaline', 'Abacus', 'Laptop', 'Telegraph'],
    correctAnswer: 'Pascaline',
    marks: 2,
    explanation: 'Pascaline is an early mechanical calculator from the Mechanical Age (1450–1840).'
  },
  {
    id: 'g4-mcq-8',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l2',
    lessonTitle: 'Lesson 2: Evolution of Technology',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'Electricity was first used for communication during the ........... Age.',
    options: ['Pre-Mechanical', 'Mechanical', 'Electro-Mechanical', 'Stone'],
    correctAnswer: 'Electro-Mechanical',
    marks: 2,
    explanation: 'The Electro-Mechanical Age (1840–1940) saw the invention of the Telegraph and Telephone using electricity.'
  },
  {
    id: 'g4-mcq-9',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l3',
    lessonTitle: 'Lesson 3: Computer Components',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Which of the following is an OUTPUT device?',
    options: ['Keyboard', 'Mouse', 'Printer', 'Microphone'],
    correctAnswer: 'Printer',
    marks: 2,
    explanation: 'A Printer outputs text and images onto paper, while Keyboard, Mouse, and Microphone are input devices.'
  },
  {
    id: 'g4-mcq-10',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l4',
    lessonTitle: 'Lesson 4: Operating Systems',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'The ........... manages computer hardware and lets the user run programs like Word and PowerPoint.',
    options: ['Operating System (Windows)', 'Keyboard', 'Scanner', 'Speaker'],
    correctAnswer: 'Operating System (Windows)',
    marks: 2,
    explanation: 'The Operating System (OS) acts as the essential bridge between software, CPU, and the user.'
  },
  {
    id: 'g4-mcq-11',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l1',
    lessonTitle: 'Lesson 1: Digital Safety & Sources',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Which of the following is a trusted Egyptian digital library for students?',
    options: ['Egyptian Knowledge Bank (EKB)', 'Unknown Pop-up Ads', 'Spam Emails', 'Random Social Posts'],
    correctAnswer: 'Egyptian Knowledge Bank (EKB)',
    marks: 2,
    explanation: 'EKB is an official, reliable source of verified educational knowledge.'
  },
  {
    id: 'g4-mcq-12',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l4',
    lessonTitle: 'Lesson 4: Internet Search',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'To search for an exact phrase on the Internet without changing word order, put it inside ........... .',
    options: ['Quotation marks (" ")', 'Minus sign (-)', 'Question mark (?)', 'Brackets [ ]'],
    correctAnswer: 'Quotation marks (" ")',
    marks: 2,
    explanation: 'Wrapping keywords in quotation marks (" ") narrows search results to that exact phrase.'
  },
  {
    id: 'g4-mcq-13',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l4',
    lessonTitle: 'Lesson 4: Internet Search',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'To exclude unwanted words from your search engine results, put the ........... symbol before the word.',
    options: ['-', '+', '*', '@'],
    correctAnswer: '-',
    marks: 2,
    explanation: 'Using (-) before a word tells the search engine to ignore pages containing that word.'
  },
  {
    id: 'g4-mcq-14',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l5',
    lessonTitle: 'Lesson 5-7: Digital Security Plan',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'A strong password should contain at least ........... characters including letters, numbers, and symbols.',
    options: ['8', '2', '3', '4'],
    correctAnswer: '8',
    marks: 2,
    explanation: 'Strong passwords have at least 8 mixed characters and should never include your birthday or name.'
  },
  {
    id: 'g4-mcq-15',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l5',
    lessonTitle: 'Lesson 5: Website Domains',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'Websites ending with ........... belong to trusted educational institutions such as schools and universities.',
    options: ['.edu', '.com', '.game', '.ads'],
    correctAnswer: '.edu',
    marks: 2,
    explanation: '.edu stands for Education and .gov stands for Government.'
  },
  {
    id: 'g4-mcq-16',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l3',
    lessonTitle: 'Lesson 3: Ethics & Tagging',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Before tagging your friend in a photo on social media, you must ........... .',
    options: ['ask their permission first', 'share their password', 'ignore them', 'post it secretly'],
    correctAnswer: 'ask their permission first',
    marks: 2,
    explanation: 'Asking permission respects your friends’ privacy and digital rights.'
  },

  // ================= SECTION 2: TRUE / FALSE =================
  {
    id: 'g4-tf-1',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l3',
    lessonTitle: 'Lesson 3: Computer Components',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Software refers to the physical parts of the computer.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 1.5,
    explanation: 'False — Hardware refers to the physical parts; Software refers to programs and applications.'
  },
  {
    id: 'g4-tf-2',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l6',
    lessonTitle: 'Lesson 6: Troubleshooting',
    questionType: 'true_false',
    difficulty: 'medium',
    questionText: 'When the mouse cursor isn’t working, uninstall and reinstall the app.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 1.5,
    explanation: 'False — Check that the mouse cable is connected to the motherboard (or check batteries) and restart the device.'
  },
  {
    id: 'g4-tf-3',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l1',
    lessonTitle: 'Lesson 1: Scientific Exploration Tools',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'The GPR device is used to find objects under the surface of the Earth.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 1.5,
    explanation: 'True — Ground Penetrating Radar scans underground without digging.'
  },
  {
    id: 'g4-tf-4',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l5',
    lessonTitle: 'Lesson 5: Collecting & Analyzing Data',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'The best way to interpret a lot of data is to look for trends in the information.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 1.5,
    explanation: 'True — Spotting trends helps researchers understand large datasets clearly.'
  },
  {
    id: 'g4-tf-5',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l4',
    lessonTitle: 'Lesson 4: Assistive Tech',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Braille terminals allow blind people to read text through touch.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 1.5,
    explanation: 'True — Braille converts digital text into raised dots that blind users feel with their fingers.'
  },
  {
    id: 'g4-tf-6',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l6',
    lessonTitle: 'Lesson 6: Troubleshooting',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Downloaded files from the Internet are usually found inside the Downloads folder.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 1.5,
    explanation: 'True — Browsers save downloaded PDFs, images, and installers into Downloads by default.'
  },
  {
    id: 'g4-tf-7',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l2',
    lessonTitle: 'Lesson 2: Online Safety',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'It is safe to share your home address and password with people you meet online.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 1.5,
    explanation: 'False — Never share personal information or passwords with strangers online.'
  },
  {
    id: 'g4-tf-8',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l5',
    lessonTitle: 'Lesson 5: Cyberbullying',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'If someone bullies you online, you should block them and tell a trusted adult such as your parent or teacher.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 1.5,
    explanation: 'True — Never respond angrily; block the bully and inform a parent or teacher immediately.'
  },
  {
    id: 'g4-tf-9',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l5',
    lessonTitle: 'Lesson 6: Passwords',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Using the same password for all your online accounts keeps your data safer.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 1.5,
    explanation: 'False — If one account is hacked, all accounts using that same password become vulnerable.'
  },
  {
    id: 'g4-tf-10',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l1',
    lessonTitle: 'Lesson 1: Credible Information',
    questionType: 'true_false',
    difficulty: 'medium',
    questionText: 'Articles written with many spelling errors and personal opinions are always reliable sources.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 1.5,
    explanation: 'False — Reliable scientific sources are accurate, well-written, and based on verified facts.'
  },

  // ================= SECTION 3: READ AND COMPLETE =================
  {
    id: 'g4-comp-1',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l1',
    lessonTitle: 'Lesson 1: Scientific Exploration Tools',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: 'A ........... is a metal detector used to locate buried minerals underground.',
    options: ['Magnetometer', 'Screen reader', 'Ctrl + Alt + Del', 'Data analysis'],
    correctAnswer: 'Magnetometer',
    keywords: ['magnetometer', 'gpr'],
    marks: 2,
    explanation: 'A Magnetometer detects metals and minerals underground without digging.'
  },
  {
    id: 'g4-comp-2',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l4',
    lessonTitle: 'Lesson 4: Assistive Tech',
    questionType: 'fill_blanks',
    difficulty: 'easy',
    questionText: '........... allows blind people to use computers by turning screen text into audio.',
    options: ['Magnetometer', 'Screen reader', 'Ctrl + Alt + Del', 'Data analysis'],
    correctAnswer: 'Screen reader',
    keywords: ['screen reader', 'screen readers', 'braille'],
    marks: 2,
    explanation: 'Screen readers convert written text on the screen into spoken words for blind users.'
  },
  {
    id: 'g4-comp-3',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l6',
    lessonTitle: 'Lesson 6: Troubleshooting',
    questionType: 'fill_blanks',
    difficulty: 'easy',
    questionText: 'If your screen freezes press ........... + ........... + ........... .',
    options: ['Magnetometer', 'Screen reader', 'Ctrl + Alt + Del', 'Data analysis'],
    correctAnswer: 'Ctrl + Alt + Del',
    keywords: ['ctrl', 'alt', 'del', 'delete'],
    marks: 2,
    explanation: 'Pressing Ctrl + Alt + Del opens system options / Task Manager to unfreeze the computer.'
  },
  {
    id: 'g4-comp-4',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l5',
    lessonTitle: 'Lesson 5: Collecting & Analyzing Data',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '........... includes reviewing and interpreting the collected data.',
    options: ['Magnetometer', 'Screen reader', 'Ctrl + Alt + Del', 'Data analysis'],
    correctAnswer: 'Data analysis',
    keywords: ['analysis', 'analyzing', 'data analysis'],
    marks: 2,
    explanation: 'Analysis is the step where collected data is reviewed and interpreted to find patterns.'
  },
  {
    id: 'g4-comp-5',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l3',
    lessonTitle: 'Lesson 3: Computer Components',
    questionType: 'fill_blanks',
    difficulty: 'easy',
    questionText: 'The ........... is used to enter letters and numbers into the computer.',
    options: ['Keyboard', 'Cyberbullying', 'Antivirus', 'Egyptian Knowledge Bank (EKB)'],
    correctAnswer: 'Keyboard',
    keywords: ['keyboard'],
    marks: 2,
    explanation: 'The Keyboard is the primary text input hardware device.'
  },
  {
    id: 'g4-comp-6',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l5',
    lessonTitle: 'Lesson 5: Cyberbullying',
    questionType: 'fill_blanks',
    difficulty: 'easy',
    questionText: '........... is repeated unkind behavior toward someone via online posts or messages.',
    options: ['Keyboard', 'Cyberbullying', 'Antivirus', 'Egyptian Knowledge Bank (EKB)'],
    correctAnswer: 'Cyberbullying',
    keywords: ['cyberbullying', 'bullying'],
    marks: 2,
    explanation: 'Cyberbullying means harming or harassing others using digital communication tools.'
  },
  {
    id: 'g4-comp-7',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l5',
    lessonTitle: 'Lesson 6: Digital Security',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: 'Software that protects your computer from harmful files and viruses is called ........... .',
    options: ['Keyboard', 'Cyberbullying', 'Antivirus', 'Egyptian Knowledge Bank (EKB)'],
    correctAnswer: 'Antivirus',
    keywords: ['antivirus', 'anti-virus'],
    marks: 2,
    explanation: 'Antivirus programs scan, detect, and remove viruses before they damage your files.'
  },
  {
    id: 'g4-comp-8',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l1',
    lessonTitle: 'Lesson 1: Digital Libraries',
    questionType: 'fill_blanks',
    difficulty: 'easy',
    questionText: 'The ........... is a reliable Egyptian online source full of free educational materials.',
    options: ['Keyboard', 'Cyberbullying', 'Antivirus', 'Egyptian Knowledge Bank (EKB)'],
    correctAnswer: 'Egyptian Knowledge Bank (EKB)',
    keywords: ['ekb', 'egyptian knowledge bank'],
    marks: 2,
    explanation: 'Egyptian Knowledge Bank (EKB) gives students access to trusted digital books and videos.'
  },

  // ================= SECTION 4: ANSWER THE FOLLOWING QUESTIONS =================
  {
    id: 'g4-ans-1',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l4',
    lessonTitle: 'Lesson 4: Assistive Technology',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: 'Define assistive technology and give an example.',
    correctAnswer: 'Technology that helps People of Determination perform daily tasks easily. Examples: Screen readers, Screen magnification software, Hearing aids, or Braille terminal.',
    keywords: ['people of determination', 'helps', 'screen reader', 'magnification', 'hearing', 'braille'],
    marks: 2.5,
    explanation: 'Assistive technology empowers people with disabilities (People of Determination) to learn, communicate, and work independently.'
  },
  {
    id: 'g4-ans-2',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l3',
    lessonTitle: 'Lesson 3: Computer Components',
    questionType: 'short_answer',
    difficulty: 'easy',
    questionText: 'Who is the most important element of the computer system?',
    correctAnswer: 'The User (Human) is the most important element of the computer system.',
    keywords: ['user', 'human', 'person'],
    marks: 2.5,
    explanation: 'Without the User giving instructions and entering data, hardware and software cannot work meaningfully.'
  },
  {
    id: 'g4-ans-3',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l6',
    lessonTitle: 'Lesson 6: Troubleshooting',
    questionType: 'short_answer',
    difficulty: 'easy',
    questionText: 'What should you do if you have tried all steps but still cannot solve a computer problem?',
    correctAnswer: 'Ask your teacher or a family member for help.',
    keywords: ['teacher', 'family', 'parent', 'adult', 'help'],
    marks: 2.5,
    explanation: 'Never force hardware or download random programs; consult your teacher or parent.'
  },
  {
    id: 'g4-ans-4',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l4',
    lessonTitle: 'Lesson 4: Operating Systems',
    questionType: 'short_answer',
    difficulty: 'hard',
    questionText: 'How does the operating system interact with the CPU when it receives data?',
    correctAnswer: 'The operating system sends the entered data to the CPU to be processed, receives the processed information back from the CPU, and displays it on the screen.',
    keywords: ['sends', 'cpu', 'process', 'screen', 'displays', 'information'],
    marks: 2.5,
    explanation: 'OS sends raw data -> CPU processes it -> CPU returns info -> OS displays it to the user.'
  },
  {
    id: 'g4-ans-5',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l5',
    lessonTitle: 'Lesson 6: Passwords',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: 'Mention two rules for creating a strong password.',
    correctAnswer: '1) At least 8 characters long. 2) Include uppercase letters, lowercase letters, numbers, and symbols. (Never use your name or birthday.)',
    keywords: ['8', 'letters', 'numbers', 'symbols', 'name'],
    marks: 2.5,
    explanation: 'Combining length (8+ characters) and character variety prevents unauthorized logins.'
  },
  {
    id: 'g4-ans-6',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l2',
    lessonTitle: 'Lesson 2: Online Safety',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: 'Why should you avoid downloading files from untrusted websites?',
    correctAnswer: 'Because they may contain viruses or malware that harm your computer or steal your personal data.',
    keywords: ['virus', 'viruses', 'malware', 'harm', 'steal', 'data'],
    marks: 2.5,
    explanation: 'Unknown websites often bundle viruses inside fake downloads.'
  },
  {
    id: 'g4-ans-7',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l4',
    lessonTitle: 'Lesson 4: Smart Searching',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: 'How can you make your online search more accurate?',
    correctAnswer: 'By using exact keywords inside quotation marks (" "), using (+) to include words, and (-) to exclude unwanted words.',
    keywords: ['quotation', '+', '-', 'exact', 'keywords'],
    marks: 2.5,
    explanation: 'Search operators save time and filter out irrelevant results.'
  },
  {
    id: 'g4-ans-8',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l1',
    lessonTitle: 'Lesson 1: Credible Sources',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: 'Mention two signs that help you check if an online source is reliable.',
    correctAnswer: '1) Check the domain ending (.edu, .gov, or EKB). 2) Check author name, recent date, and absence of spelling mistakes.',
    keywords: ['edu', 'gov', 'ekb', 'author', 'date', 'spelling'],
    marks: 2.5,
    explanation: 'Always check authority, accuracy, and objectivity before trusting web content.'
  },

  // ================= OFFICIAL MINISTRY WEEKLY ASSESSMENTS (WEEKS 1–12) =================
  // Extracted from uploaded Grade 4 ICT Languages Term 1 Assessments PDF (24 pages)
  {
    id: 'g4-w1-mcq-1',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l1',
    lessonTitle: 'Week 1: Exploration Tools (Ministry Assessment)',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'You can take aerial photographs of Earth using a ........... .',
    options: ['magnetometer', 'GPS', 'ground penetrating radar', 'drone'],
    correctAnswer: 'drone',
    marks: 2,
    explanation: 'Drones capture aerial photos and videos from above to help scientists survey locations.'
  },
  {
    id: 'g4-w2-mcq-1',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l3',
    lessonTitle: 'Week 2: Input & Output Devices (Ministry Assessment)',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'The ........... is used to output sounds from the computer and help nonverbal people communicate.',
    options: ['speech synthesizer', 'microphone', 'keyboard', 'printer'],
    correctAnswer: 'speech synthesizer',
    marks: 2,
    explanation: 'A speech synthesizer converts text into spoken sound to help nonverbal users communicate.'
  },
  {
    id: 'g4-w2-mcq-2',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l3',
    lessonTitle: 'Week 2: Input & Output Devices (Ministry Assessment)',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'The ........... is used to display data, photos, and videos.',
    options: ['screen', 'sound', 'keyboard', 'printer'],
    correctAnswer: 'screen',
    marks: 2,
    explanation: 'The screen (monitor) displays visual information including text, photos, and videos.'
  },
  {
    id: 'g4-w2-mcq-3',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l3',
    lessonTitle: 'Week 2: Input & Output Devices (Ministry Assessment)',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Which of the following is from the input units?',
    options: ['microphone', 'speech synthesizer', 'screen', 'printer'],
    correctAnswer: 'microphone',
    marks: 2,
    explanation: 'A microphone enters sound/audio into the computer, making it an input device.'
  },
  {
    id: 'g4-w2-mcq-4',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l3',
    lessonTitle: 'Week 2: Input & Output Devices (Ministry Assessment)',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'The ........... is used to enter text and photos from paper into the computer.',
    options: ['scanner', 'microphone', 'mouse', 'printer'],
    correctAnswer: 'scanner',
    marks: 2,
    explanation: 'A scanner digitizes printed text and images from paper into the computer.'
  },
  {
    id: 'g4-w3-mcq-1',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l4',
    lessonTitle: 'Week 3: OS & CPU (Ministry Assessment)',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'The ........... receives data from the operating system to process it.',
    options: ['keyboard', 'central processing unit (CPU)', 'screen', 'Word program'],
    correctAnswer: 'central processing unit (CPU)',
    marks: 2,
    explanation: 'The OS sends entered data to the CPU, which processes it and returns information.'
  },
  {
    id: 'g4-w3-mcq-2',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l4',
    lessonTitle: 'Week 3: OS & Software (Ministry Assessment)',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'The ........... program is used to type, format text, and insert photos.',
    options: ['Google Chrome', 'Word', 'Windows', 'PowerPoint'],
    correctAnswer: 'Word',
    marks: 2,
    explanation: 'Microsoft Word is a word processor used for typing and formatting text documents.'
  },
  {
    id: 'g4-w3-mcq-3',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l4',
    lessonTitle: 'Week 3: Browsers (Ministry Assessment)',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'The ........... application is one of the programs used to browse the Internet.',
    options: ['Windows', 'Google Chrome', 'PowerPoint', 'Word'],
    correctAnswer: 'Google Chrome',
    marks: 2,
    explanation: 'Google Chrome is a web browser used to open websites and search the Internet.'
  },
  {
    id: 'g4-w4-tf-1',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l4',
    lessonTitle: 'Week 4: Assistive Technology (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Hearing aids help people who have poor vision.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 1.5,
    explanation: 'False — Hearing aids help people with trouble hearing; screen magnification helps poor vision.'
  },
  {
    id: 'g4-w4-tf-2',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l4',
    lessonTitle: 'Week 4: Assistive Technology (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Screen magnification software helps people with trouble hearing interact with computers.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 1.5,
    explanation: 'False — Screen magnification enlarges the screen for people with poor vision.'
  },
  {
    id: 'g4-w4-tf-3',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l4',
    lessonTitle: 'Week 4: Assistive Technology (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Alternative communication software helps People of Determination communicate verbally and linguistically.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 1.5,
    explanation: 'True — Alternative communication software supports speech and language communication.'
  },
  {
    id: 'g4-w5-tf-1',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l6',
    lessonTitle: 'Week 5: ICT Troubleshooting (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Software update is one suggested solution when an app does not open.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 1.5,
    explanation: 'True — Updating software fixes bugs that can stop an app from opening.'
  },
  {
    id: 'g4-w5-tf-2',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l6',
    lessonTitle: 'Week 5: ICT Troubleshooting (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'To solve the problem of a mouse not working, you should buy a new keyboard.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 1.5,
    explanation: 'False — Check the mouse cable or batteries and restart the computer.'
  },
  {
    id: 'g4-w5-mcq-1',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l6',
    lessonTitle: 'Week 5: ICT Troubleshooting (Ministry Assessment)',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'To solve the problem of a keyboard not typing, you should ........... .',
    options: ['make sure to connect the printer', 'connect hearing aids', 'change the mouse', 'make sure the keyboard cable is connected'],
    correctAnswer: 'make sure the keyboard cable is connected',
    marks: 2,
    explanation: 'Always check that the keyboard cable is firmly connected to the computer first.'
  },
  {
    id: 'g4-w6-tf-1',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l5',
    lessonTitle: 'Week 6: Collecting Data & Charts (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Surveys, books, and articles are reliable sources for collecting data.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 1.5,
    explanation: 'True — Books, articles, surveys, and experiments are reliable sources of data.'
  },
  {
    id: 'g4-w6-tf-2',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l5',
    lessonTitle: 'Week 6: Collecting Data & Charts (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Entertainment videos are reliable sources for collecting scientific data.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 1.5,
    explanation: 'False — Entertainment videos and random social posts are not reliable scientific sources.'
  },
  {
    id: 'g4-w6-tf-3',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l5',
    lessonTitle: 'Week 6: Collecting Data & Charts (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Microsoft Paint is the best program used to express data in charts.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 1.5,
    explanation: 'False — Microsoft Excel is the best program for organizing data and creating charts.'
  },
  {
    id: 'g4-w6-mcq-1',
    unitNumber: 1,
    lessonId: 'g4_t1_u1_l5',
    lessonTitle: 'Week 6: Collecting Data & Charts (Ministry Assessment)',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Which of the following programs is best for representing data in a chart?',
    options: ['PowerPoint', 'Paint', 'Word', 'Excel'],
    correctAnswer: 'Excel',
    marks: 2,
    explanation: 'Microsoft Excel creates bar graphs and other charts accurately from collected data.'
  },
  {
    id: 'g4-w8-tf-1',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l2',
    lessonTitle: 'Week 8: Online Safety & Spam (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Spam messages are unwanted messages that often include advertisements from unknown addresses.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 1.5,
    explanation: 'True — Spam refers to unwanted promotional or suspicious messages from unknown senders.'
  },
  {
    id: 'g4-w8-tf-2',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l2',
    lessonTitle: 'Week 8: Online Safety (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Use the download feature to block people you do not want to communicate with on social media.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 1.5,
    explanation: 'False — Use the Block feature (not download) to stop unwanted contacts.'
  },
  {
    id: 'g4-w8-mcq-1',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l2',
    lessonTitle: 'Week 8: Online Safety (Ministry Assessment)',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'If you receive an unknown video from someone you do not know on social media, you must ........... .',
    options: ['download the file to see it', 'tell your parents and do not open the file', 'send it to all your friends', 'open the file then tell your parents'],
    correctAnswer: 'tell your parents and do not open the file',
    marks: 2,
    explanation: 'Never open or download unknown files; inform a parent or trusted adult immediately.'
  },
  {
    id: 'g4-w9-tf-1',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l3',
    lessonTitle: 'Week 9: ICT Ethics & Effects (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Using electronic devices for too long can cause eye strain and headaches.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 1.5,
    explanation: 'True — Excessive screen time is a negative effect that causes eye strain and headaches.'
  },
  {
    id: 'g4-w9-tf-2',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l3',
    lessonTitle: 'Week 9: ICT Ethics (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'It is not important to credit sources when sharing information on social media.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 1.5,
    explanation: 'False — You must always credit the original source when sharing information online.'
  },
  {
    id: 'g4-w9-mcq-1',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l3',
    lessonTitle: 'Week 9: ICT Ethics (Ministry Assessment)',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'The ........... feature is used to mention a friend on social media.',
    options: ['Tag', 'Send', 'Share', 'Like'],
    correctAnswer: 'Tag',
    marks: 2,
    explanation: 'Tagging links and mentions your friend in a post or photo (ask permission first!).'
  },
  {
    id: 'g4-w10-tf-1',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l4',
    lessonTitle: 'Week 10: Safe Searching (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Specialized kids browsers include parental controls and display age-appropriate results.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 1.5,
    explanation: 'True — Kids browsers protect children and help parents monitor safe browsing.'
  },
  {
    id: 'g4-w10-tf-2',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l4',
    lessonTitle: 'Week 10: Safe Searching (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'medium',
    questionText: 'Safe browsers send warnings to users when they attempt to enter an unsafe website.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 1.5,
    explanation: 'True — Security alerts warn you before opening harmful or suspicious websites.'
  },
  {
    id: 'g4-w10-tf-3',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l4',
    lessonTitle: 'Week 10: Safe Searching (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'medium',
    questionText: 'You can search for information using an image instead of words.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 1.5,
    explanation: 'True — Reverse image search lets you look up information using a picture.'
  },
  {
    id: 'g4-w12-tf-1',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l5',
    lessonTitle: 'Week 12: Cyberbullying & Identity Theft (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Identity theft means using someone else’s accounts or personal information online without permission.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 1.5,
    explanation: 'True — Identity theft happens when personal details or accounts are stolen and misused.'
  },
  {
    id: 'g4-w12-tf-2',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l5',
    lessonTitle: 'Week 12: Cyberbullying & Identity Theft (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Cooperation means repeated bad behavior towards someone online.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 1.5,
    explanation: 'False — Repeated unkind behavior is bullying (cyberbullying), not cooperation.'
  },
  {
    id: 'g4-w12-tf-3',
    unitNumber: 2,
    lessonId: 'g4_t1_u2_l5',
    lessonTitle: 'Week 12: Cyberbullying & Identity Theft (Ministry Assessment)',
    questionType: 'true_false',
    difficulty: 'medium',
    questionText: 'You can ask for help from the General Department for Combating Internet Crimes in Egypt if your personal information or account is stolen.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 1.5,
    explanation: 'True — In Egypt, citizens can report online theft and cybercrimes to the General Department for Combating Internet Crimes.'
  }
];

export interface StandardizedModelExamPreset {
  id: string;
  titleAr: string;
  titleEn: string;
  gradeLabel: string;
  totalMarks: number;
  durationMinutes: number;
  choose: Grade4BankQuestion[];
  trueFalse: Grade4BankQuestion[];
  complete: Grade4BankQuestion[];
  answer: Grade4BankQuestion[];
}

export function buildGrade4StandardizedModelExam(
  variant: 'model1' | 'model2' = 'model1',
  mode: '16q_15m' | '15q_10m' = '16q_15m'
): StandardizedModelExamPreset {
  const answerLimit = mode === '15q_10m' ? 3 : 4;
  const durationMinutes = mode === '15q_10m' ? 10 : 15;

  if (variant === 'model1') {
    // Matches the exact questions from Dr. Mohamed Ramadan's attached "2026 اختبار 4 رقم 1.pdf"
    return {
      id: 'g4-model-1',
      titleAr: 'اختبار الصف الرابع الابتدائي — نموذج (1)',
      titleEn: 'Grade 4 ICT — Model Exam 1 (Unit 1)',
      gradeLabel: '4',
      totalMarks: 30,
      durationMinutes,
      choose: GRADE4_ICT_TERM1_BANK.filter(q => ['g4-mcq-1', 'g4-mcq-2', 'g4-mcq-3', 'g4-mcq-4'].includes(q.id)),
      trueFalse: GRADE4_ICT_TERM1_BANK.filter(q => ['g4-tf-1', 'g4-tf-2', 'g4-tf-3', 'g4-tf-4'].includes(q.id)),
      complete: GRADE4_ICT_TERM1_BANK.filter(q => ['g4-comp-1', 'g4-comp-2', 'g4-comp-3', 'g4-comp-4'].includes(q.id)),
      answer: GRADE4_ICT_TERM1_BANK.filter(q => ['g4-ans-1', 'g4-ans-2', 'g4-ans-3', 'g4-ans-4'].includes(q.id)).slice(0, answerLimit)
    };
  }

  return {
    id: 'g4-model-2',
    titleAr: 'اختبار الصف الرابع الابتدائي — نموذج (2) الشامل',
    titleEn: 'Grade 4 ICT — Model Exam 2 (Unit 2 & Final Review)',
    gradeLabel: '4',
    totalMarks: 30,
    durationMinutes,
    choose: GRADE4_ICT_TERM1_BANK.filter(q => ['g4-mcq-11', 'g4-mcq-12', 'g4-mcq-14', 'g4-mcq-15'].includes(q.id)),
    trueFalse: GRADE4_ICT_TERM1_BANK.filter(q => ['g4-tf-7', 'g4-tf-8', 'g4-tf-9', 'g4-tf-10'].includes(q.id)),
    complete: GRADE4_ICT_TERM1_BANK.filter(q => ['g4-comp-5', 'g4-comp-6', 'g4-comp-7', 'g4-comp-8'].includes(q.id)),
    answer: GRADE4_ICT_TERM1_BANK.filter(q => ['g4-ans-5', 'g4-ans-6', 'g4-ans-7', 'g4-ans-8'].includes(q.id)).slice(0, answerLimit)
  };
}

export function getGrade4ExamQuestions(examId: string = 'g4-term1', unitNumber?: number, limit: number = 16): ExamQuestion[] {
  const pool = unitNumber
    ? GRADE4_ICT_TERM1_BANK.filter(q => q.unitNumber === unitNumber)
    : GRADE4_ICT_TERM1_BANK;

  return pool.slice(0, limit).map((q, idx) => ({
    id: `g4-${examId}-${idx + 1}`,
    examId,
    questionType: q.questionType,
    questionText: q.questionText,
    options: q.options ? [...q.options] : [],
    correctAnswer: q.correctAnswer,
    keywords: q.keywords ? [...q.keywords] : undefined,
    lessonId: q.lessonId,
    lessonTitle: q.lessonTitle,
    unitNumber: q.unitNumber,
    difficulty: q.difficulty,
    marks: q.marks,
    explanation: q.explanation
  }));
}

export function getGrade4QuestionBankItems(): QuestionBankItem[] {
  return GRADE4_ICT_TERM1_BANK.map(q => ({
    id: q.id,
    courseId: 'ict-primary-4-en',
    courseName: 'ICT Grade 4 — Languages (Term 1)',
    topic: q.lessonTitle,
    gradeLevel: 'الصف الرابع الابتدائي',
    unitNumber: q.unitNumber,
    lessonId: q.lessonId,
    lessonTitle: q.lessonTitle,
    difficulty: q.difficulty,
    questionType: q.questionType,
    questionText: q.questionText,
    options: q.options,
    correctAnswer: q.correctAnswer,
    keywords: q.keywords,
    explanation: q.explanation,
    marks: q.marks
  }));
}
