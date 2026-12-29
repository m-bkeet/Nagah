import type {
  RevisionSlide,
  RevisionQuestion,
  RevisionLesson,
  RevisionUnit,
  RevisionExamModel,
  RevisionPack
} from './grade6IctFinalRevision';

export const GRADE4_ICT_SOURCE_PDF_URL = '/assets/aistudio/ict_4__Final_Pony_Revision_04a6abb3.pdf';

// ============================================================================
// VISUAL SUMMARY SLIDES — PRIMARY 4 ICT TERM 1 (PONY 2027)
// Unit 1: Lessons 1–6 | Unit 2: Lessons 1–6 (100% of PDF Pages 2–10)
// ============================================================================
export const GRADE4_ICT_SLIDES: RevisionSlide[] = [
  // ---------- UNIT 1, LESSON 1 (Exploration Tools) ----------
  {
    id: 'g4-u1-l1-s1',
    unitNumber: 1,
    lessonNumber: 1,
    slideIndexInLesson: 1,
    titleEn: 'Important Archaeological Exploration Tools',
    titleAr: 'أدوات الاستكشاف الأثري والتكنولوجي المهمة',
    subtitle: 'Unit 1 · Lesson 1',
    themeColor: '#0284c7',
    keyTakeawayAr: 'الـ GPR بالرادار لاكتشاف المدفون، الماجنيتوميتر للمعادن، الـ GPS بالأقمار الصناعية لتحديد الموقع، وRover C4 ماسح ثلاثي الأبعاد.',
    radialHub: {
      centerEn: 'Exploration\nTools',
      centerAr: 'أدوات الاستكشاف',
      nodes: [
        { title: 'Rover C4', subtitle: '3D ground scanner & metals', color: '#0284c7' },
        { title: 'GPR (Radar)', subtitle: 'Objects buried underground', color: '#2563eb' },
        { title: 'Magnetometer', subtitle: 'Magnetic field & metals', color: '#7c3aed' },
        { title: 'GPS', subtitle: 'Satellites find locations', color: '#059669' },
        { title: 'Drones & Satellites', subtitle: 'Aerial photos from above', color: '#d97706' }
      ]
    },
    sections: [
      {
        heading: 'Underground Detectors',
        headingAr: 'أجهزة الكشف تحت الأرض',
        accent: 'sky',
        bullets: [
          'Rover C4: Developed metal detector & 3D ground scanner to find metals/treasures and show location & depth.',
          'GPR (Ground Penetrating Radar): Uses radar waves to detect objects buried underground.',
          'Magnetometer: Measures the magnetic field to detect metals buried underground.'
        ]
      },
      {
        heading: 'Above-Ground Location & Imaging',
        headingAr: 'تحديد المواقع والتصوير الجوي',
        accent: 'emerald',
        bullets: [
          'GPS (Global Positioning System): Uses satellites to find places and locations above ground.',
          'Satellites & Drones: Capture photos and images of areas from high above.'
        ]
      }
    ]
  },

  // ---------- UNIT 1, LESSON 2 (Computers: Input & Output) ----------
  {
    id: 'g4-u1-l2-s1',
    unitNumber: 1,
    lessonNumber: 2,
    slideIndexInLesson: 1,
    titleEn: 'Computers: Input & Output Devices',
    titleAr: 'الكمبيوتر: وحدات الإدخال ووحدات الإخراج',
    subtitle: 'Unit 1 · Lesson 2',
    themeColor: '#2563eb',
    keyTakeawayAr: 'أهم عنصر في نظام الكمبيوتر هو أنت (المستخدم)! وشاشة اللمس تُعد وحدة إدخال وإخراج معاً.',
    layout: 'table',
    table: {
      headers: ['Input Device (الإدخال)', 'Function', 'Output Device (الإخراج)', 'Function'],
      rows: [
        ['Keyboard', 'Type letters and numbers', 'Screen', 'Shows what you are doing'],
        ['Mouse', 'Select & move items easily', 'Speaker', 'Outputs sound & audio'],
        ['Camera', 'Input images or videos', 'Printer', 'Outputs text/images on paper'],
        ['Microphone', 'Input sound & music', 'Braille terminal', 'Helps blind people use PCs'],
        ['Touch Screen', 'Move items (Input + Output)', 'Speech synthesizer', 'Text → speech for non-verbal']
      ]
    },
    sections: [
      {
        heading: 'Key Exam Notes',
        headingAr: 'ملاحظات مهمة للامتحان',
        accent: 'amber',
        bullets: [
          'Computers are electronic devices that store, process, and restore data into useful information.',
          'A touch screen works as BOTH an input device and an output device.',
          'The most important element of the computer system is YOU (the user).'
        ]
      }
    ]
  },

  // ---------- UNIT 1, LESSON 3 (Hardware & Software) ----------
  {
    id: 'g4-u1-l3-s1',
    unitNumber: 1,
    lessonNumber: 3,
    slideIndexInLesson: 1,
    titleEn: 'Computer Components: Hardware & Software',
    titleAr: 'مكونات الكمبيوتر: المادية (Hardware) والبرمجية (Software)',
    subtitle: 'Unit 1 · Lesson 3',
    themeColor: '#4f46e5',
    keyTakeawayAr: 'الـ CPU مكون مادي يعالج البيانات ويرسلها لنظام التشغيل (Windows) ثم تُعرض على الشاشة. واحفظ عملك باستمرار!',
    radialHub: {
      centerEn: 'Computer\nSystem',
      centerAr: 'مكونات الكمبيوتر',
      nodes: [
        { title: 'Input Devices', subtitle: 'Hardware (Keyboard, Mouse)', color: '#0284c7' },
        { title: 'CPU', subtitle: 'Hardware — processes data', color: '#4f46e5' },
        { title: 'Output Devices', subtitle: 'Hardware (Screen, Printer)', color: '#059669' },
        { title: 'Operating Systems', subtitle: 'Windows, Android (essential)', color: '#7c3aed' },
        { title: 'Programs / Apps', subtitle: 'Word, Excel, PowerPoint', color: '#d97706' }
      ]
    },
    sections: [
      {
        heading: 'Types of Software',
        headingAr: 'أنواع البرمجيات',
        accent: 'indigo',
        bullets: [
          'Operating System (e.g., Windows, Android): Essential software that opens and runs programs.',
          'Programs / Apps: MS Word (write reports), MS Excel (tables & charts), MS PowerPoint (presentations).'
        ]
      },
      {
        heading: 'CPU & Data Flow',
        headingAr: 'وحدة المعالجة المركزية CPU',
        accent: 'emerald',
        bullets: [
          'CPU is a type of HARDWARE used to process data into information.',
          'Flow: Input → OS → CPU (processes) → OS → Output (Screen). Remember to save your work regularly!'
        ]
      }
    ]
  },

  // ---------- UNIT 1, LESSON 4 (Assistive Technology) ----------
  {
    id: 'g4-u1-l4-s1',
    unitNumber: 1,
    lessonNumber: 4,
    slideIndexInLesson: 1,
    titleEn: 'Assistive Technology for People of Determination',
    titleAr: 'التكنولوجيا المساعدة لذوي الهمم',
    subtitle: 'Unit 1 · Lesson 4',
    themeColor: '#059669',
    keyTakeawayAr: 'التكنولوجيا المساعدة تُمكّن ذوي الهمم: تكبير الشاشة لضعاف البصر، سماعات الأذن للسمع، التواصل البديل للنطق، وأدوات التسلق للمفقودة أطرافهم.',
    layout: 'table',
    table: {
      headers: ['Assistive Technology', 'Who it helps & Function (الوظيفة)'],
      rows: [
        ['Screen magnification software', 'Visual impairments — enlarges everything on screen (words & images)'],
        ['Hearing Aids', 'Hearing difficulties — modern ones connect with mobile apps'],
        ['Alternate communication software', 'Speech/language disabilities — e.g., text-to-speech software'],
        ['Paraclimbing tools', 'Lost limbs / mobility impairments — helps climbers climb mountains']
      ]
    },
    sections: [
      {
        heading: 'Why It Matters',
        headingAr: 'أهمية التكنولوجيا المساعدة',
        accent: 'emerald',
        bullets: [
          'Helps people of determination (disabilities) perform daily tasks that are difficult for them.',
          'Builds independence, learning access, and participation in sports and daily life.'
        ]
      }
    ]
  },

  // ---------- UNIT 1, LESSON 5 (Troubleshooting) ----------
  {
    id: 'g4-u1-l5-s1',
    unitNumber: 1,
    lessonNumber: 5,
    slideIndexInLesson: 1,
    titleEn: 'Solving Common Computer Problems',
    titleAr: 'حل الأعطال المؤقتة في الكمبيوتر',
    subtitle: 'Unit 1 · Lesson 5',
    themeColor: '#e11d48',
    keyTakeawayAr: 'إعادة التشغيل تحل معظم المشاكل! وعند تجمد الشاشة اضغط Ctrl + Alt + Del، وللبحث عن ملف استخدم Search Box.',
    layout: 'table',
    table: {
      headers: ['Problem (المشكلة)', 'Solution Steps (خطوات الحل)'],
      rows: [
        ['An app does not open', 'Restart PC → Check for updates → Uninstall & reinstall the app'],
        ['Mouse / Keyboard not working', 'Check cable connection → Restart → Replace with a new one'],
        ['Screen freezes', 'Press Ctrl + Alt + Del → Restart computer'],
        ['Cannot find a file', 'Use the Search Box in the Start menu (Documents / Pictures / Downloads)']
      ]
    },
    sections: [
      {
        heading: 'Golden Troubleshooting Rules',
        headingAr: 'قواعد ذهبية للحل',
        accent: 'rose',
        bullets: [
          'Restarting a device often solves many common ICT problems.',
          'Default folders: Word → Documents | Photos → Pictures | Web → Downloads.',
          'Last step if unsolved: Ask your teacher or family for help.'
        ]
      }
    ]
  },
  {
    id: 'g4-u1-l5-s2',
    unitNumber: 1,
    lessonNumber: 5,
    slideIndexInLesson: 2,
    titleEn: 'Troubleshooting Mind Map',
    titleAr: 'خريطة ذهنية لحل الأعطال والمجلدات',
    subtitle: 'Unit 1 · Lesson 5 · Visual Map',
    themeColor: '#e11d48',
    keyTakeawayAr: 'خطوات سريعة: افحص الكابل ← أعد التشغيل ← جرّب Ctrl+Alt+Del ← استعن بمعلمك أو أسرتك.',
    radialHub: {
      centerEn: 'Fix Common\nICT Issues',
      centerAr: 'مخطط خطوات الحل السريع',
      nodes: [
        { title: '1. Restart PC', subtitle: 'Fixes most glitches', color: '#2563eb' },
        { title: '2. Check Cables', subtitle: 'Mouse / Keyboard / USB', color: '#059669' },
        { title: '3. Ctrl + Alt + Del', subtitle: 'When screen freezes', color: '#e11d48' },
        { title: '4. Update / Reinstall', subtitle: 'When app won’t open', color: '#d97706' },
        { title: '5. Search Box', subtitle: 'Find lost files fast', color: '#7c3aed' },
        { title: '6. Ask for Help', subtitle: 'Teacher or family', color: '#0284c7' }
      ]
    },
    sections: [
      {
        heading: 'Default File Folders',
        headingAr: 'المجلدات الافتراضية للملفات',
        accent: 'indigo',
        bullets: [
          'Word reports & homework → Documents.',
          'Photos & saved images → Pictures.',
          'Files from the Internet → Downloads.'
        ]
      },
      {
        heading: 'Golden Rule',
        headingAr: 'القاعدة الذهبية',
        accent: 'rose',
        bullets: [
          'Always try safe simple steps first (check cable & restart).',
          'Never delete system files when troubleshooting.'
        ]
      }
    ]
  },

  // ---------- UNIT 1, LESSON 6 (Collecting, Analyzing & Graphing Data) ----------
  {
    id: 'g4-u1-l6-s1',
    unitNumber: 1,
    lessonNumber: 6,
    slideIndexInLesson: 1,
    titleEn: 'Collecting, Analyzing & Graphing Data',
    titleAr: 'جمع البيانات وتحليلها وتمثيلها بيانياً',
    subtitle: 'Unit 1 · Lesson 6',
    themeColor: '#0d9488',
    keyTakeawayAr: 'أول خطوة: جمع البيانات من مصادر موثوقة، ثم تحليلها بالبحث عن الأنماط المتكررة (Trends)، ثم تمثيلها برسم بياني (Bar Graph) في Excel.',
    sections: [
      {
        heading: '1. Collecting Data (Reliable Sources)',
        headingAr: 'جمع البيانات من مصادر موثوقة',
        accent: 'sky',
        bullets: [
          'Books (digital or printed) & articles.',
          'Surveys, records, and scientific experiments at labs.',
          'Avoid unreliable sources like entertainment videos or fictional stories.'
        ]
      },
      {
        heading: '2. Analyzing & Graphing Data',
        headingAr: 'التحليل والتمثيل البياني',
        accent: 'emerald',
        bullets: [
          'Review and interpret collected data BEFORE creating charts.',
          'Look for TRENDS (recurring patterns) to interpret large data sets.',
          'Microsoft Excel is best to analyze and draw a Bar (Column) Graph using rectangular bars.'
        ]
      }
    ]
  },

  // ---------- UNIT 2, LESSON 1 (Online Safety & Spam) ----------
  {
    id: 'g4-u2-l1-s1',
    unitNumber: 2,
    lessonNumber: 1,
    slideIndexInLesson: 1,
    titleEn: 'Online Communication, Personal Data & Spam',
    titleAr: 'التواصل عبر الإنترنت والبيانات الشخصية والرسائل المزعجة',
    subtitle: 'Unit 2 · Lesson 1',
    themeColor: '#ea580c',
    keyTakeawayAr: 'لا تشارك بياناتك الشخصية (اسمك، عنوانك، مدرستك، تاريخ ميلادك)، واحظر المسيئين، وتجاهل رسائل الـ Spam، وافحص الموقع قبل التحميل.',
    sections: [
      {
        heading: 'Ways People Communicate',
        headingAr: 'طرق التواصل الرقمي',
        accent: 'sky',
        bullets: [
          'Instant messages, Emails, Direct messages (DMs), and Online forums.',
          'Personal Information includes: Name, address, school name, and date of birth.'
        ]
      },
      {
        heading: 'Staying Safe Online',
        headingAr: 'كيف تحمي نفسك على الإنترنت',
        accent: 'rose',
        bullets: [
          'Block anyone who behaves badly & ignore Spam (unwanted ads from unknown emails).',
          'Check privacy settings on social media so only friends & family see your info.',
          'Inappropriate site? Leave immediately & tell a teacher or family member.',
          'Check website & link before downloading — files may contain viruses that damage/track your PC.'
        ]
      }
    ]
  },

  // ---------- UNIT 2, LESSON 2 (Digital Citizenship & Egyptian Laws) ----------
  {
    id: 'g4-u2-l2-s1',
    unitNumber: 2,
    lessonNumber: 2,
    slideIndexInLesson: 1,
    titleEn: 'Digital Ethics, Tagging & Egyptian Laws',
    titleAr: 'أخلاقيات الإنترنت والإشارة (Tag) والقوانين المصرية',
    subtitle: 'Unit 2 · Lesson 2',
    themeColor: '#7c3aed',
    keyTakeawayAr: 'استأذن صديقك قبل عمل Tag، وانسب المصدر لصاحبه. قانون 175/2018 لمكافحة جرائم الإنترنت وقانون 151/2020 لحماية البيانات الشخصية.',
    sections: [
      {
        heading: 'Respect & Credit Online',
        headingAr: 'الاحترام والتوثيق',
        accent: 'violet',
        bullets: [
          'Tagging identifies a friend in a post — always ask permission BEFORE tagging.',
          'Always credit the sources of information you share online.',
          'Banned sites publish inaccurate, immoral, and harmful content — avoid them completely.'
        ]
      },
      {
        heading: 'Egyptian Laws & ICT Effects',
        headingAr: 'القوانين المصرية وتأثيرات التكنولوجيا',
        accent: 'amber',
        bullets: [
          'Cybercrime Law (No. 175 of 2018): Punishes hacking accounts/websites, stealing data, fake news.',
          'Personal Data Protection Law (No. 151 of 2020): Protects privacy & stops collecting data without permission.',
          'Positive effect: Easy access to info. Negative effects: Upsetting content, eye strain & headaches, inaccurate search results.'
        ]
      }
    ]
  },

  // ---------- UNIT 2, LESSON 3 (Smart Safe Search & Screen Time) ----------
  {
    id: 'g4-u2-l3-s1',
    unitNumber: 2,
    lessonNumber: 3,
    slideIndexInLesson: 1,
    titleEn: 'Safe Browsers, Smart Search & Screen Time',
    titleAr: 'المتصفحات الآمنة والبحث الذكي وتقليل وقت الشاشة',
    subtitle: 'Unit 2 · Lesson 3',
    themeColor: '#0284c7',
    keyTakeawayAr: 'علامة (+) لإضافة كلمة، علامة (-) لاستبعاد كلمة، وعلامتا التنصيص " " للبحث عن جملة مطابقة بالضبط.',
    layout: 'table',
    table: {
      headers: ['Smart Search Symbol / Feature', 'Purpose (الغرض)'],
      rows: [
        ['+ (plus sign)', 'INCLUDE this word in search results'],
        ['- (minus sign)', 'AVOID / EXCLUDE this word from results'],
        ['" " (quotation marks)', 'Search for the EXACT phrase/sentence'],
        ['Image / Camera button', 'Search using an image instead of words'],
        ['Children search engines', 'Age-appropriate results, parental control, safety tips & filters']
      ]
    },
    sections: [
      {
        heading: 'Benefits of Limiting Screen Time',
        headingAr: 'فوائد تقليل وقت الشاشة',
        accent: 'emerald',
        bullets: [
          'Reduces eye strain & headaches, keeps you active, and improves concentration.',
          'Gives more time for reading, exercising, and daily life activities.'
        ]
      }
    ]
  },

  // ---------- UNIT 2, LESSON 4 (Bullying & Online Scams) ----------
  {
    id: 'g4-u2-l4-s1',
    unitNumber: 2,
    lessonNumber: 4,
    slideIndexInLesson: 1,
    titleEn: 'Online Bullying, Phishing & Identity Theft',
    titleAr: 'التنمر الإلكتروني والتصيد وسرقة وانتحال الهوية',
    subtitle: 'Unit 2 · Lesson 4',
    themeColor: '#dc2626',
    keyTakeawayAr: 'احظر المتنمر وأخبر أسرتك أو معلمك، وتواصل مع الإدارة العامة لمكافحة جرائم الإنترنت في مصر عند سرقة حساباتك.',
    sections: [
      {
        heading: 'Online Bullying',
        headingAr: 'التنمر عبر الإنترنت',
        accent: 'rose',
        bullets: [
          'Repeatedly posting or sending hurtful/nasty messages about someone.',
          'Response: 1) Block the bully  2) Tell your teacher/family  3) Contact Dept. of Combating Internet Crimes.'
        ]
      },
      {
        heading: 'Common Online Scams',
        headingAr: 'أساليب الاحتيال الإلكتروني',
        accent: 'amber',
        bullets: [
          'Phishing: Fake messages/emails that look trusted to steal passwords or bank card details.',
          'Identity Theft: Stealing and using your personal info (email, phone, address, social account).',
          'Identity Impersonation: Pretending to be another person or trusted org to trick you.'
        ]
      }
    ]
  },

  // ---------- UNIT 2, LESSON 5 (Strong Passwords & Antivirus) ----------
  {
    id: 'g4-u2-l5-s1',
    unitNumber: 2,
    lessonNumber: 5,
    slideIndexInLesson: 1,
    titleEn: 'Strong Passwords & Antivirus Protection',
    titleAr: 'كلمات المرور القوية وبرامج مكافحة الفيروسات',
    subtitle: 'Unit 2 · Lesson 5',
    themeColor: '#059669',
    keyTakeawayAr: 'كلمة المرور القوية 8 أحرف على الأقل (حروف + أرقام + رموز خاصة مثل @#) بدون بيانات شخصية، ومختلفة لكل حساب.',
    sections: [
      {
        heading: '5 Rules for a Strong Password',
        headingAr: 'قواعد كلمة المرور القوية',
        accent: 'emerald',
        bullets: [
          'Use different passwords for each account.',
          'Use a password manager or safe list to remember them.',
          'Never include personal details (name, birth date, school).',
          'Include at least 8 characters with letters, numbers, and special symbols (#, @).'
        ]
      },
      {
        heading: 'Antivirus Software',
        headingAr: 'برامج مكافحة الفيروسات',
        accent: 'indigo',
        bullets: [
          'Catches (detects) viruses and harmful programs before they harm your PC.',
          'Can also fix damaged files and keep personal data safe.'
        ]
      }
    ]
  },

  // ---------- UNIT 2, LESSON 6 (Digital Reports: PowerPoint, Video, Poster) ----------
  {
    id: 'g4-u2-l6-s1',
    unitNumber: 2,
    lessonNumber: 6,
    slideIndexInLesson: 1,
    titleEn: 'Creating Digital Reports & Posters',
    titleAr: 'إعداد التقارير الرقمية (PowerPoint والفيديو والملصقات)',
    subtitle: 'Unit 2 · Lesson 6',
    themeColor: '#6366f1',
    keyTakeawayAr: 'يمكن تقديم التقارير عبر PowerPoint (نصوص وصور وأصوات)، أو مؤتمرات الفيديو (كاميرا وميكروفون)، أو Poster بخط واضح ومصادر موثقة.',
    sections: [
      {
        heading: 'PowerPoint & Video Conferences',
        headingAr: 'العروض التقديمية ومؤتمرات الفيديو',
        accent: 'indigo',
        bullets: [
          'PowerPoint: Creates attractive presentations with text, pictures, and fun sound effects.',
          'Video Conference: Real-time communication using a camera & microphone (built into laptops/tablets/phones).'
        ]
      },
      {
        heading: 'Poster Design Rules',
        headingAr: 'قواعد تصميم الملصق (Poster)',
        accent: 'amber',
        bullets: [
          'Choose fun colors, drawings, photos, and cutouts.',
          'Make sure text is easy to read and headings/subheadings have consistent font sizes.',
          'Always remember to credit the sources of your information.'
        ]
      }
    ]
  }
];

// ============================================================================
// OFFICIAL QUESTION BANK — PRIMARY 4 PONY 2027 (Pages 11–23)
// Verified strictly against Official Answer Key on Page 24
// ============================================================================
type RawMcq = [number, number, number, string, string, string[], number, string, number?];
type RawTf = [number, number, number, string, string, boolean, string, number?];

const RAW_GRADE4_MCQ: RawMcq[] = [
  [1, 1, 1, 'The ________ device is used to discover coins under the ground.', 'يُستخدم جهاز ________ لاكتشاف العملات المعدنية تحت الأرض.', ['satellite', 'global positioning system (GPS)', 'drone', 'ground penetrating radar'], 3, 'الرادار المخترق للأرض (GPR) يكتشف الأجسام المدفونة تحت الأرض.'],
  [2, 1, 1, 'The ________ depends on satellites to determine the places of things.', 'يعتمد جهاز ________ على الأقمار الصناعية لتحديد أماكن الأشياء.', ['magnetometer', 'ground penetrating radar', 'drone', 'global positioning system (GPS)'], 3, 'نظام تحديد المواقع العالمي GPS يعتمد على الأقمار الصناعية.'],
  [3, 1, 1, 'You can take photos by using ________.', 'يمكنك التقاط الصور باستخدام ________.', ['magnetometer', 'global positioning system (GPS)', 'ground penetrating radar', 'drone'], 3, 'الطائرة بدون طيار (Drone) تُستخدم للتصوير الجوي.'],
  [4, 1, 1, 'You can use ________ to discover magnetic things buried under the ground.', 'يمكنك استخدام ________ لاكتشاف الأشياء المغناطيسية المدفونة تحت الأرض.', ['ground penetrating radar', 'satellite', 'drone', 'magnetometer'], 3, 'المقياس المغناطيسي (Magnetometer) يقيس المجال المغناطيسي ويكتشف المعادن.'],
  [5, 1, 1, 'Global positioning system (GPS) depends on ________ to determine places and locations.', 'يعتمد نظام تحديد المواقع العالمي GPS على ________ لتحديد الأماكن والمواقع.', ['magnetometer', 'ground penetrating radar', 'drone', 'satellite'], 3, 'يعتمد الـ GPS على الأقمار الصناعية.'],
  [6, 1, 1, 'You can use ________ to determine things under the ground.', 'يمكنك استخدام ________ لاكتشاف الأشياء تحت الأرض.', ['drone', 'photography', 'global positioning system (GPS)', 'ground penetrating radar'], 3, 'الرادار المخترق للأرض GPR لاكتشاف الأجسام المدفونة.'],
  [7, 1, 1, 'The GPS depends on satellite to discover places ________ ground.', 'يعتمد الـ GPS على الأقمار الصناعية لاكتشاف الأماكن ________ الأرض.', ['above', 'under', 'metals', 'coins'], 0, 'الـ GPS يحدد المواقع فوق سطح الأرض.'],
  [8, 1, 1, 'The archaeologists depend on ________ to search for metals under the ground.', 'يعتمد علماء الآثار على ________ للبحث عن المعادن تحت الأرض.', ['drone', 'photography', 'global positioning system (GPS)', 'magnetometer'], 3, 'الماجنيتوميتر للبحث عن المعادن تحت الأرض.'],
  [9, 1, 2, '________ is used to output sounds from the computer.', '________ يُستخدم لإخراج الأصوات من الكمبيوتر.', ['Speech synthesizer', 'Microphone', 'Keyboard', 'Printer'], 0, 'مركب الكلام (Speech synthesizer) يحول النص إلى صوت مسموع (وفق مفتاح الإجابة الرسمي).'],
  [10, 1, 2, 'The ________ is used to display data, photos and videos.', 'تُستخدم ________ لعرض البيانات والصور والفيديوهات.', ['screen', 'sound', 'keyboard', 'printer'], 0, 'الشاشة (Screen) تعرض البيانات والصور والفيديوهات.'],
  [11, 1, 2, '________ is from input units.', '________ من وحدات الإدخال.', ['Microphone', 'Speech synthesizer', 'Screen', 'Printer'], 0, 'الميكروفون وحدة إدخال لإدخال الصوت إلى الكمبيوتر.'],
  [12, 1, 2, 'The ________ is used to help nonverbal people to use computer.', 'يُستخدم ________ لمساعدة غير الناطقين على استخدام الكمبيوتر.', ['speech synthesizer', 'microphone', 'speaker', 'printer'], 0, 'مركب الكلام يحوّل النص إلى كلام لمساعدة غير الناطقين.'],
  [13, 1, 2, '________ helps blind people to use the computer.', '________ يساعد المكفوفين على استخدام الكمبيوتر.', ['Braille terminal', 'Mouse', 'Keyboard', 'Printer'], 0, 'طرفية برايل (Braille terminal) تساعد المكفوفين.'],
  [14, 1, 2, 'The ________ is used to enter text and photos from paper to computer.', 'يُستخدم ________ لإدخال النصوص والصور من الورق إلى الكمبيوتر.', ['scanner', 'microphone', 'mouse', 'printer'], 0, 'الماسح الضوئي (Scanner) يدخل الصور والنصوص الورقية إلى الكمبيوتر.'],
  [15, 1, 2, 'The keyboard is used to enter ________ to the computer.', 'تُستخدم لوحة المفاتيح لإدخال ________ إلى الكمبيوتر.', ['letters and numbers', 'images', 'sound', 'videos'], 0, 'لوحة المفاتيح لإدخال الحروف والأرقام.'],
  [16, 1, 2, 'Braille terminal allows ________ people to use the computer.', 'تتيح طرفية برايل لـ ________ استخدام الكمبيوتر.', ['blind', 'non-verbal', 'deaf', 'none of them'], 0, 'تُستخدم طريقة برايل للمكفوفين.'],
  [17, 1, 3, 'The ________ receives data from the operating system.', 'تستقبل ________ البيانات من نظام التشغيل.', ['keyboard', 'central processing unit (CPU)', 'screen', 'word program'], 1, 'وحدة المعالجة المركزية CPU تستقبل البيانات من نظام التشغيل وتعالجها.'],
  [18, 1, 3, 'The ________ is considered one of the operating systems.', 'يُعد ________ أحد أنظمة التشغيل.', ['Google', 'Windows', 'PowerPoint', 'Word'], 1, 'Windows من أشهر أنظمة التشغيل.'],
  [19, 1, 3, '________ program is used to type and format text and insert photos.', 'يُستخدم برنامج ________ لكتابة وتنسيق النصوص وإدراج الصور.', ['Google chrome', 'Word', 'Windows', 'PowerPoint'], 1, 'MS Word هو برنامج معالجة النصوص.'],
  [20, 1, 3, '________ is from the essential programs to run the computer.', '________ من البرامج الأساسية لتشغيل الكمبيوتر.', ['Google chrome', 'Operating system', 'Microsoft word', 'PowerPoint'], 1, 'نظام التشغيل أساسي لتشغيل الكمبيوتر وباقي البرامج.'],
  [21, 1, 3, 'The central processing unit (CPU) is used to process ________.', 'تُستخدم وحدة المعالجة المركزية CPU لمعالجة ________.', ['keyboard', 'data', 'screen', 'mouse'], 1, 'تعالج الـ CPU البيانات (Data) لتحويلها إلى معلومات.'],
  [22, 1, 3, 'The operating system receives ________ from CPU then displays them on screen.', 'يستقبل نظام التشغيل ________ من الـ CPU ثم يعرضها على الشاشة.', ['keyboard', 'information', 'mouse', 'printer'], 1, 'المعلومات (Information) هي نتيجة معالجة البيانات.'],
  [23, 1, 4, '________ helps people of determination in their daily life.', 'تساعد ________ ذوي الهمم في حياتهم اليومية.', ['A keyboard', 'A screen', 'Assistive technology', 'A mouse'], 2, 'التكنولوجيا المساعدة صُممت لدعم ذوي الهمم.'],
  [24, 1, 4, '________ help(s) visually impaired people interact with the computer screen and enlarge it.', 'تساعد ________ ضعاف البصر على التفاعل مع الشاشة وتكبيرها.', ['Hearing aids', 'Screen enlargement (zoom) software', 'Sport tools', 'Communication tools'], 1, 'برامج تكبير الشاشة تساعد ضعاف البصر.'],
  [25, 1, 4, 'People who have trouble hearing can use ________.', 'يمكن للأشخاص الذين يعانون من صعوبة في السمع استخدام ________.', ['hearing aids', 'screen zoom', 'sporting tools', 'none of them'], 0, 'سماعات الأذن (Hearing aids) تساعد ذوي الإعاقة السمعية.'],
  [26, 1, 4, 'The ________ software helps people with poor vision.', 'تساعد برامج ________ ذوي الرؤية الضعيفة.', ['keyboard', 'mouse', 'screen magnification', 'sporting tools'], 2, 'برامج تكبير الشاشة لضعاف البصر.'],
  [27, 1, 4, 'Alternative communication software helps people with ________ disabilities.', 'تساعد برامج التواصل البديل الأشخاص ذوي إعاقات ________.', ['speech', 'movement', 'seeing', 'vision'], 0, 'تساعد ذوي صعوبات النطق واللغة.'],
  [28, 1, 4, '________ enlarge(s) everything on the computer screen from words to images.', 'تقوم ________ بتكبير كل شيء على شاشة الكمبيوتر.', ['Screen magnification', 'Hearing aids', 'Sporting tools', 'Alternate communication'], 0, 'برامج تكبير الشاشة تكبّر النصوص والصور.'],
  [29, 1, 4, '________ allow climbers with limb differences to climb mountains.', 'تسمح ________ للمتسلقين ذوي الأطراف المفقودة بتسلق الجبال.', ['Running blades', 'Paraclimbing tools', 'Hearing aids', 'Both a and b'], 1, 'أدوات التسلق البارالمبي (Paraclimbing tools) مخصصة للتسلق.'],
  [30, 1, 4, 'The assistive technology is a type of technology that helps people with ________.', 'التكنولوجيا المساعدة نوع من التكنولوجيا يساعد الأشخاص ذوي ________.', ['mental problems', 'physical injuries', 'disabilities', 'both a and b'], 2, 'تساعد ذوي الهمم (Disabilities).'],
  [31, 1, 5, 'One suggested solution for not being able to write using a keyboard is ________.', 'أحد الحلول المقترحة لعدم القدرة على الكتابة بلوحة المفاتيح هو ________.', ['making sure the printer is connected', 'connecting headphone', 'changing the mouse', 'making sure the keyboard cable is connected'], 3, 'التأكد من توصيل كابل لوحة المفاتيح جيداً.'],
  [32, 1, 5, 'When an application won\'t open, you should ________.', 'عندما لا يفتح أحد التطبيقات، يجب عليك ________.', ['remove the mouse', 'replace the keyboard', 'check the cables', 'restart the computer'], 3, 'أول خطوة: إعادة تشغيل الكمبيوتر.'],
  [33, 1, 5, 'You can use ________ to write school reports and homework.', 'يمكنك استخدام ________ لكتابة التقارير والواجبات المدرسية.', ['MS PowerPoint', 'MS Word', 'MS Excel', 'a browser'], 1, 'MS Word مخصص لكتابة التقارير والنصوص.'],
  [34, 1, 5, 'Press and hold the "Ctrl + Alt + Del" buttons when ________.', 'اضغط على "Ctrl + Alt + Del" عندما ________.', ['you can\'t find a file', 'the screen freezes', 'an app can\'t open', 'none of them'], 1, 'نستخدم Ctrl + Alt + Del عند تجمد الشاشة.'],
  [35, 1, 5, 'You can look for a Microsoft Word file inside the ________ folder.', 'يمكنك البحث عن ملف Word داخل مجلد ________.', ['Documents', 'Pictures', 'Games', 'Music'], 0, 'ملفات Word تُحفظ افتراضياً في مجلد Documents.'],
  [36, 1, 5, 'If you can\'t find a picture, search in the ________ folder.', 'إذا لم تجد صورة، ابحث في مجلد ________.', ['Documents', 'Pictures', 'Videos', 'Downloads'], 1, 'الصور تُحفظ افتراضياً في مجلد Pictures.'],
  [37, 1, 5, 'If you want to find a file in your PC, you should ________.', 'إذا أردت العثور على ملف في جهازك، يجب عليك ________.', ['restart the device', 'press on Del + Alt + Tab', 'use the Search Box', 'data theft'], 2, 'استخدم مربع البحث (Search Box) في قائمة Start.'],
  [38, 1, 5, 'When you are unable to solve a problem on your computer, you must ________.', 'عندما تعجز عن حل مشكلة بالكمبيوتر، يجب عليك ________.', ['delete some files', 'leave your computer for a while', 'ask your teacher or a family member for help', 'none of them'], 2, 'الخطوة الأخيرة هي طلب المساعدة من المعلم أو أحد أفراد الأسرة.'],
  [39, 1, 5, 'If you downloaded a file from the Internet to your PC, you can find it in the ________ folder.', 'إذا حمّلت ملفاً من الإنترنت تجده في مجلد ________.', ['Downloads', 'Pictures', 'Documents', 'Music'], 0, 'الملفات المحمّلة من الإنترنت تُحفظ في Downloads.'],
  [40, 1, 6, 'Which of the following programs is the best to express data in a chart?', 'أي برنامج هو الأفضل لعرض البيانات في رسم بياني؟', ['PowerPoint', 'Paint', 'Word', 'Excel'], 3, 'Microsoft Excel الأفضل لتحليل البيانات ورسم المخططات البيانية.'],
  [41, 1, 6, '________ are from reliable sources to collect data.', '________ من المصادر الموثوقة لجمع البيانات.', ['Surveys and experiments', 'Social networks', 'Entertainment videos', 'Fictional stories'], 0, 'الاستطلاعات والتجارب العلمية مصادر موثوقة.'],
  [42, 1, 6, 'The first step of solving any problem is ________ the data.', 'أول خطوة لحل أي مشكلة هي ________ البيانات.', ['graphing', 'collecting', 'analyzing', 'reviewing'], 1, 'جمع البيانات (Collecting) هو الخطوة الأولى.'],
  [43, 1, 6, 'Before you show your results on charts, you should ________.', 'قبل عرض نتائجك في رسوم بيانية، يجب عليك ________.', ['share them online with others', 'analyze them', 'remove them', 'delete them'], 1, 'يجب تحليل البيانات قبل تمثيلها بيانياً.'],
  [44, 1, 6, 'When collecting data, be sure to use ________ sources.', 'عند جمع البيانات، تأكد من استخدام مصادر ________.', ['unreliable', 'reliable', 'fake', 'unknown'], 1, 'يجب الاعتماد دائماً على مصادر موثوقة (Reliable).'],
  [45, 1, 6, 'The best way to interpret a lot of data is to look for ________.', 'أفضل طريقة لتفسير الكثير من البيانات هي البحث عن ________.', ['records', 'surveys', 'trends', 'interviews'], 2, 'الأنماط المتكررة أو الاتجاهات (Trends).'],
  [46, 1, 6, 'A ________ uses rectangular bars to present and compare information.', 'يستخدم ________ أعمدة مستطيلة لعرض ومقارنة المعلومات.', ['Line graph', 'circle graph', 'bar graph', 'pie graph'], 2, 'الرسم البياني بالأعمدة (Bar graph).'],
  [47, 1, 6, 'You can use ________ whether they are printed or digital to collect data.', 'يمكنك استخدام ________ سواءً كانت مطبوعة أو رقمية لجمع البيانات.', ['books', 'interviews', 'experiments', 'none of them'], 0, 'الكتب المطبوعة والرقمية من مصادر جمع البيانات.'],
  [48, 2, 1, 'You received an unknown video from someone you don\'t know; you must ________.', 'وصلك فيديو من شخص مجهول، يجب عليك ________.', ['download the file to see it', 'tell your parents and don\'t open the file', 'tell all your friends', 'open the file then tell your parents'], 1, 'لا تفتح الملف وأخبر والديك فوراً.'],
  [49, 2, 1, 'One of your friends sent you a scary and strange photo; you must ________.', 'أرسل لك أحدهم صورة مخيفة وغريبة، يجب عليك ________.', ['send photo to all your friends', 'tell your parents to help you', 'copy the photo to your device', 'send thanks to the sender'], 1, 'أخبر والديك أو معلمك لمساعدتك.'],
  [50, 2, 1, 'You should make sure that only ________ can view your information.', 'يجب التأكد أن ________ فقط يمكنهم رؤية معلوماتك.', ['your friends', 'your family', 'strangers', 'both a and b'], 3, 'اضبط الخصوصية ليراها الأصدقاء والعائلة فقط.'],
  [51, 2, 1, 'Some individuals communicate online to steal your ________.', 'يتواصل بعض الأشخاص عبر الإنترنت لسرقة ________.', ['personal information', 'reports', 'pictures', 'games'], 0, 'يستهدف المحتالون سرقة البيانات الشخصية.'],
  [52, 2, 1, 'If you view an inappropriate site, what should you do?', 'إذا ظهر لك موقع غير لائق، ماذا تفعل؟', ['Stop using technology.', 'Keep the site open.', 'Open the site again.', 'Leave the site.'], 3, 'غادر الموقع فوراً وأخبر شخصاً بالغاً.'],
  [53, 2, 1, 'Your ________ includes your name, address, and your date of birth.', 'تتضمن ________ اسمك وعنوانك وتاريخ ميلادك.', ['personal data', 'link', 'download', 'spam'], 0, 'هذه كلها بيانات شخصية (Personal data).'],
  [54, 2, 1, 'Be careful when downloading a file because viruses can ________.', 'احذر عند تحميل الملفات لأن الفيروسات قد ________.', ['protect your information', 'track your information', 'clean your computer', 'improve your device speed'], 1, 'قد تتتبع الفيروسات معلوماتك أو تدمر جهازك.'],
  [55, 2, 1, 'Saving a file from the Internet to your computer is called ________.', 'يُسمى حفظ ملف من الإنترنت على جهازك ________.', ['share', 'download', 'upload', 'block'], 1, 'التنزيل (Download).'],
  [56, 2, 1, 'Before downloading any file, always check the ________ is trusted.', 'قبل تحميل أي ملف، تأكد دائماً أن ________ موثوق.', ['file size', 'website', 'speed', 'file name'], 1, 'تأكد من موثوقية الموقع والرابط.'],
  [57, 2, 1, 'Some files on the Internet may have ________ that can damage your computer.', 'قد تحتوي بعض الملفات على ________ تضر جهازك.', ['information', 'viruses', 'data', 'photos'], 1, 'الفيروسات (Viruses) تضر الأجهزة والملفات.'],
  [58, 2, 3, 'You can use ________ to search for information online.', 'يمكنك استخدام ________ للبحث عن المعلومات على الإنترنت.', ['results', 'Excel', 'a search engine', 'books'], 2, 'محرك البحث (Search engine).'],
  [59, 2, 3, 'You should choose browsers that ________ you before entering unsafe sites.', 'اختر متصفحات ________ قبل دخول مواقع غير آمنة.', ['block', 'allow', 'search', 'warn'], 3, 'المتصفح الآمن يحذرك (Warn) قبل دخول المواقع الخطرة.'],
  [60, 2, 3, 'Using ________ is one of the methods for children to search online.', 'استخدام ________ من طرق البحث الآمن للأطفال.', ['unsafe sites', 'unknown sites', 'search engines for children', 'search engines for adults'], 2, 'محركات البحث المخصصة للأطفال تعرض نتائج مناسبة لأعمارهم.'],
  [61, 2, 3, 'You can search using ________ if you are searching for information on an image.', 'يمكنك البحث باستخدام ________ إذا أردت معلومات عن صورة.', ['videos', 'images', 'links', 'none of them'], 1, 'البحث بالصور (Image search).'],
  [62, 2, 3, 'The sign ________ is used while searching before words you want to ignore (exclude).', 'تُستخدم علامة ________ لاستبعاد كلمة من نتائج البحث.', ['–', '+', '#', '/'], 0, 'علامة الطرح (-) تستبعد الكلمة من النتائج.'],
  [63, 2, 3, 'To search for an exact sentence, we put the sentence between ________.', 'للبحث عن جملة محددة تماماً نضعها بين ________.', ['+', '–', '" "', '@'], 2, 'علامتا التنصيص " " للبحث عن العبارة المطابقة تماماً.'],
  [64, 2, 3, 'Some websites may include ________ to avoid seeing inappropriate videos.', 'تحتوي بعض المواقع على ________ لتجنب الفيديوهات غير اللائقة.', ['anti-virus', 'personal data', 'filters', 'hardware'], 2, 'الفلاتر (Filters) تمنع المحتوى غير اللائق.'],
  [65, 2, 3, 'Search engines set up for children show ________ results.', 'محركات البحث للأطفال تعرض نتائج ________.', ['inappropriate', 'random', 'adult', 'age-appropriate'], 3, 'نتائج مناسبة للعمر (Age-appropriate).'],
  [66, 2, 3, 'You can search online using ________.', 'يمكنك البحث عبر الإنترنت باستخدام ________.', ['words', 'images', 'both a and b', 'none of them'], 2, 'يمكن البحث بالكلمات أو بالصور.'],
  [67, 2, 3, 'Use the ________ button to search using an image.', 'استخدم زر ________ للبحث باستخدام صورة.', ['camera', 'microphone', 'mouse', 'printer'], 0, 'أيقونة الكاميرا مخصصة للبحث بالصورة.'],
  [68, 2, 3, 'To access websites online, you can use ________.', 'للوصول للمواقع عبر الإنترنت نستخدم ________.', ['Excel', 'Word', 'PowerPoint', 'a browser'], 3, 'المتصفح (Browser) مثل Chrome أو Edge.'],
  [69, 2, 3, 'The + sign before a word tells the search engine to ________ that word in results.', 'علامة + قبل كلمة تخبر محرك البحث بـ ________ الكلمة في النتائج.', ['avoid', 'include', 'ignore', 'neglect'], 1, 'علامة (+) لتضمين الكلمة (Include) في النتائج.'],
  [70, 2, 2, '________ is from the negative effects of using ICT tools.', '________ من الآثار السلبية لاستخدام أدوات التكنولوجيا.', ['Get the information easily', 'Connect with friends anytime', 'Strain eyes and headache', 'Read the news'], 2, 'إجهاد العين والصداع من الآثار السلبية.'],
  [71, 2, 2, '________ is a feature used to mention one of your friends in social media.', '________ ميزة تُستخدم للإشارة لأحد أصدقائك على مواقع التواصل.', ['Tag', 'Send', 'Share', 'Like'], 0, 'الإشارة (Tag) تُستخدم لذكر صديق في منشور.'],
  [72, 2, 2, 'When an unknown person sends you a warning message online, you must ________.', 'عندما يرسل لك مجهول رسالة تحذيرية، يجب ________.', ['ask your parents for help', 'open the message', 'add him as friend', 'share the message'], 0, 'أخبر والديك أو معلمك فوراً.'],
  [73, 2, 3, 'The ________ symbol is used before words you want to include in your search.', 'يُستخدم رمز ________ قبل الكلمات التي تريد تضمينها في البحث.', ['( - )', '( + )', '( # )', '( / )'], 1, 'علامة (+) لتضمين الكلمة.'],
  [74, 2, 4, '________ is a repeated bad behavior towards someone.', '________ سلوك سيئ متكرر تجاه شخص ما.', ['Brainstorming', 'Bullying', 'Cooperation', 'Exchange experience'], 1, 'التنمر (Bullying) هو إيذاء متكرر لشخص.'],
  [75, 2, 4, 'If you feel uncomfortable, you can ________ the one who bullies you.', 'إذا شعرت بعدم الارتياح يمكنك ________ المتنمر.', ['block', 'share', 'send', 'like'], 0, 'حظر (Block) المتنمر لمنعه من التواصل معك.'],
  [76, 2, 4, '________ means that someone can access your computer through the Internet.', 'يعني ________ أن شخصاً يمكنه اختراق جهازك عبر الإنترنت.', ['Curiosity', 'Hacking', 'Sharing', 'Bullying'], 1, 'القرصنة / الاختراق (Hacking).'],
  [77, 2, 5, 'You can protect your personal accounts online by creating a ________.', 'تحمي حساباتك بإنشاء ________.', ['strong password', 'personal data', 'home', 'birth date'], 0, 'كلمة مرور قوية (Strong password).'],
  [78, 2, 6, 'You can prepare digital reports about your studies using ________.', 'يمكنك إعداد تقارير رقمية باستخدام ________.', ['PowerPoint', 'a video conference', 'posters', 'all of them'], 3, 'جميعها وسائل لعرض التقارير الرقمية.'],
  [79, 2, 6, 'Use the ________ program to prepare an interesting and attractive presentation.', 'استخدم برنامج ________ لإعداد عرض تقديمي جذاب.', ['Word', 'PowerPoint', 'Excel', 'Paint'], 1, 'PowerPoint للعروض التقديمية.'],
  [80, 2, 6, 'A ________ is required to conduct a video conference.', 'نحتاج إلى ________ لإجراء مؤتمر فيديو.', ['printer', 'camera', 'scanner', 'none of them'], 1, 'الكاميرا والميكروفون أساسيان لمؤتمرات الفيديو.'],
  [81, 2, 6, '________ is a fun way to create a digital report as sound effects can be added.', '________ طريقة ممتعة لإعداد تقرير مع إضافة مؤثرات صوتية.', ['Word', 'Excel', 'PowerPoint', 'A poster'], 2, 'PowerPoint يتيح إضافة النصوص والصور والمؤثرات الصوتية.'],
  [82, 2, 6, 'When you are creating a poster, make sure the text is ________.', 'عند تصميم ملصق (Poster)، تأكد أن النص ________.', ['too big', 'too small', 'easy to read', 'none of them'], 2, 'يجب أن يكون النص واضحاً وسهل القراءة.']
];

const RAW_GRADE4_TF: RawTf[] = [
  [1, 1, 1, 'The Rover C4 device is used to create 2D images of scanned areas.', 'جهاز Rover C4 ينشئ صوراً ثنائية الأبعاد للمناطق الممسوحة.', false, 'خطأ: ينشئ صوراً ثلاثية الأبعاد (3D) وليس ثنائية الأبعاد.'],
  [2, 1, 1, 'GPS is used mainly to measure the magnetic field.', 'يُستخدم الـ GPS بشكل أساسي لقياس المجال المغناطيسي.', false, 'خطأ: الماجنيتوميتر هو الذي يقيس المجال المغناطيسي.'],
  [3, 1, 1, 'Satellites are used underground.', 'تُستخدم الأقمار الصناعية تحت الأرض.', false, 'خطأ: تدور الأقمار الصناعية في الفضاء فوق الأرض.'],
  [4, 1, 1, 'The magnetometer is used to find the location of something using satellites.', 'المقياس المغناطيسي يحدد الموقع بالأقمار الصناعية.', false, 'خطأ: هذا هو دور الـ GPS.'],
  [5, 1, 1, 'Tourists can use GPS to determine locations while traveling.', 'يستطيع السياح استخدام GPS لتحديد المواقع أثناء السفر.', true, 'صحيح.'],
  [6, 1, 1, 'The Ground Penetrating Radar is used to detect underground bodies.', 'الرادار المخترق للأرض يكتشف الأجسام تحت الأرض.', true, 'صحيح.'],
  [7, 1, 1, 'GPS uses the radar to find objects buried underground.', 'يستخدم الـ GPS الرادار للعثور على الأجسام المدفونة.', false, 'خطأ: الـ GPR هو الذي يستخدم الرادار.'],
  [8, 1, 1, 'The Global Positioning System (GPS) relies on satellites to determine locations.', 'يعتمد نظام GPS على الأقمار الصناعية لتحديد الأماكن.', true, 'صحيح.'],
  [9, 1, 1, 'The Rover C4 device is used to determine places via satellite.', 'جهاز Rover C4 يحدد الأماكن عبر الأقمار الصناعية.', false, 'خطأ: Rover C4 ماسح أرضي ثلاثي الأبعاد للمعادن والكنوز.'],
  [10, 1, 2, 'The computer is an electronic device for storing and processing data.', 'الكمبيوتر جهاز إلكتروني لتخزين ومعالجة البيانات.', true, 'صحيح.'],
  [11, 1, 2, 'Input devices in computers work on processing data.', 'وحدات الإدخال تعمل على معالجة البيانات.', false, 'خطأ: وحدة المعالجة CPU هي التي تعالج البيانات.'],
  [12, 1, 2, 'Computers are used to create presentations.', 'تُستخدم أجهزة الكمبيوتر لإنشاء العروض التقديمية.', true, 'صحيح.'],
  [13, 1, 2, 'Personal computer and laptop are from ICT tools.', 'الكمبيوتر الشخصي واللابتوب من أدوات تكنولوجيا المعلومات.', true, 'صحيح.'],
  [14, 1, 2, 'The keyboard is used to enter letters and numbers to computer.', 'لوحة المفاتيح تُستخدم لإدخال الحروف والأرقام.', true, 'صحيح.'],
  [15, 1, 2, 'Information is the final result we get after processing the data.', 'المعلومات هي النتيجة النهائية بعد معالجة البيانات.', true, 'صحيح.'],
  [16, 1, 2, 'All computer devices have the same shape.', 'كل أجهزة الكمبيوتر لها نفس الشكل.', false, 'خطأ: تأتي بأشكال وأحجام مختلفة.'],
  [17, 1, 2, 'The most important element of the computer system is you.', 'أهم عنصر في نظام الكمبيوتر هو أنت (المستخدم).', true, 'صحيح.'],
  [18, 1, 2, 'The speech synthesizer is responsible for outputting visual information.', 'مركب الكلام مسؤول عن إخراج معلومات مرئية.', false, 'خطأ: يخرج صوتاً (يحول النص إلى كلام).'],
  [19, 1, 2, 'Scanner is used to print images from the computer onto paper.', 'يُستخدم الماسح الضوئي لطباعة الصور على الورق.', false, 'خطأ: الطابعة (Printer) هي التي تطبع على الورق.'],
  [20, 1, 2, 'Braille terminal helps blind people to use the computer.', 'طرفية برايل تساعد المكفوفين على استخدام الكمبيوتر.', true, 'صحيح.'],
  [21, 1, 2, 'A computer first outputs data, then processes it.', 'الكمبيوتر يخرج البيانات أولاً ثم يعالجها.', false, 'خطأ: يدخل البيانات ثم يعالجها ثم يخرج المعلومات.'],
  [22, 1, 2, 'Printers and speakers are examples of output devices.', 'الطابعات والسماعات من أمثلة وحدات الإخراج.', true, 'صحيح.'],
  [23, 1, 2, 'We use microphones in chat programs to input the sound.', 'نستخدم الميكروفون في برامج المحادثة لإدخال الصوت.', true, 'صحيح.'],
  [24, 1, 3, 'The CPU is a type of software responsible for processing data.', 'وحدة CPU نوع من البرمجيات.', false, 'خطأ: CPU مكون مادي (Hardware).'],
  [25, 1, 3, 'Microsoft Word is an example of an operating system.', 'برنامج Word مثال على نظام التشغيل.', false, 'خطأ: Word برنامج تطبيقي، وليس نظام تشغيل.'],
  [26, 1, 3, 'Windows is one of the most famous computer operating systems.', 'Windows من أشهر أنظمة التشغيل.', true, 'صحيح.'],
  [27, 1, 3, 'Microsoft Excel is a type of software.', 'Microsoft Excel نوع من البرمجيات.', true, 'صحيح.'],
  [28, 1, 3, 'The operating system is not necessary to deal with the computer.', 'نظام التشغيل غير ضروري للتعامل مع الكمبيوتر.', false, 'خطأ: نظام التشغيل أساسي جداً لتشغيل الجهاز.'],
  [29, 1, 3, 'The hardware refers to the programs that run on a computer.', 'المكونات المادية (Hardware) تشير إلى البرامج.', false, 'خطأ: البرامج هي Software.'],
  [30, 1, 3, 'The CPU sends information to the operating system to be displayed on screen.', 'ترسل الـ CPU المعلومات لنظام التشغيل لعرضها على الشاشة.', true, 'صحيح.'],
  [31, 1, 3, 'The data entry process is the last stage of accessing information.', 'إدخال البيانات هو المرحلة الأخيرة للوصول للمعلومات.', false, 'خطأ: هي المرحلة الأولى.'],
  [32, 1, 3, 'The screen helps in processing data.', 'الشاشة تساعد في معالجة البيانات.', false, 'خطأ: الشاشة وحدة إخراج فقط.'],
  [33, 1, 4, 'Assistive technology allows people of determination to do their tasks.', 'التكنولوجيا المساعدة تمكّن ذوي الهمم من أداء مهامهم.', true, 'صحيح.'],
  [34, 1, 4, 'The magnification software is an assistive technology.', 'برامج التكبير من التكنولوجيا المساعدة.', true, 'صحيح.'],
  [35, 1, 4, 'Modern hearing aids can be connected to mobile devices.', 'سماعات الأذن الحديثة يمكن ربطها بالهواتف المحمولة.', true, 'صحيح.'],
  [36, 1, 4, 'Screen magnification software allows people with trouble hearing to use PCs.', 'برامج تكبير الشاشة مخصصة لذوي صعوبات السمع.', false, 'خطأ: مخصصة لضعاف البصر.'],
  [37, 1, 4, 'Alternative communication software helps people communicate verbally and linguistically.', 'برامج التواصل البديل تساعد على التواصل اللفظي واللغوي.', true, 'صحيح.'],
  [38, 1, 4, 'Hearing aids help people with poor vision.', 'سماعات الأذن تساعد ضعاف البصر.', false, 'خطأ: تساعد ذوي صعوبات السمع.'],
  [39, 1, 5, 'Updating programs is one suggested solution when an app cannot open.', 'تحديث البرامج حل مقترح عندما لا يفتح التطبيق.', true, 'صحيح.'],
  [40, 1, 5, 'If you can\'t find a file, you should restart your computer.', 'إذا لم تجد ملفاً يجب إعادة تشغيل الجهاز.', false, 'خطأ: يجب استخدام مربع البحث Search Box.'],
  [41, 1, 5, 'If the screen freezes, press and hold "Ctrl, Alt, and Home".', 'عند تجمد الشاشة اضغط Ctrl + Alt + Home.', false, 'خطأ: الاختصار الصحيح Ctrl + Alt + Del.'],
  [42, 1, 5, 'Using the Search Box helps you find any file on your PC.', 'يساعد مربع البحث في إيجاد أي ملف على جهازك.', true, 'صحيح.'],
  [43, 1, 5, 'If you are looking for a Word file, look in the Documents folder.', 'للبحث عن ملف Word ابحث في مجلد Documents.', true, 'صحيح.'],
  [44, 1, 5, 'Restarting the device helps to solve most problems.', 'إعادة تشغيل الجهاز تحل معظم المشاكل.', true, 'صحيح.'],
  [45, 1, 5, 'To solve a malfunctioning mouse, a new keyboard is purchased.', 'لحل عطل الفأرة نشتري لوحة مفاتيح جديدة.', false, 'خطأ: نتحقق من كابل الفأرة أو نستبدل الفأرة نفسها.'],
  [46, 1, 6, 'One of the common sources to collect data is survey.', 'الاستطلاع (Survey) من مصادر جمع البيانات الشائعة.', true, 'صحيح.'],
  [47, 1, 6, 'Entertainment videos and press interviews are reliable sources to collect data.', 'الفيديوهات الترفيهية والمقابلات مصادر موثوقة لجمع البيانات.', false, 'خطأ: ليست مصادر علمية موثوقة.'],
  [48, 1, 6, 'You must be sure about the accuracy of information you collected.', 'يجب التأكد من دقة المعلومات التي جمعتها.', true, 'صحيح.'],
  [49, 1, 6, 'Paint program is from useful tools to collect and express data.', 'برنامج الرسام Paint من أدوات جمع وتحليل البيانات.', false, 'خطأ: Excel هو البرنامج المخصص لذلك.'],
  [50, 1, 6, 'It is preferable to express collected data by chart before analyzing them.', 'يُفضل رسم البيانات بيانياً قبل تحليلها.', false, 'خطأ: نحلل البيانات أولاً ثم نمثلها بيانياً.'],
  [51, 1, 6, 'Books and articles are from reliable sources when collecting data.', 'الكتب والمقالات من المصادر الموثوقة لجمع البيانات.', true, 'صحيح.'],
  [52, 1, 6, 'The best way to interpret a lot of data is to look for recurring patterns.', 'أفضل طريقة لتفسير البيانات البحث عن الأنماط المتكررة.', true, 'صحيح.'],
  [53, 1, 6, 'There are two types of books: printed and digital.', 'يوجد نوعان من الكتب: مطبوعة ورقمية.', true, 'صحيح.'],
  [54, 1, 6, 'Word is the program used to graph data on computers.', 'برنامج Word يُستخدم لتمثيل البيانات بيانياً.', false, 'خطأ: Excel هو البرنامج المستخدم.'],
  [55, 1, 6, 'Collecting data is the last step to solve problems.', 'جمع البيانات آخر خطوة لحل المشكلات.', false, 'خطأ: هو الخطوة الأولى.'],
  [56, 2, 1, 'Computers and cell phones are used to communicate through the Internet.', 'تُستخدم أجهزة الكمبيوتر والهواتف للتواصل عبر الإنترنت.', true, 'صحيح.'],
  [57, 2, 1, 'You must share your personal data to all users to see and save them.', 'يجب مشاركة بياناتك الشخصية مع جميع المستخدمين.', false, 'خطأ: البيانات الشخصية يجب حمايتها وعدم مشاركتها.'],
  [58, 2, 1, 'Text messages and instant messages are used to communicate with friends.', 'تُستخدم الرسائل النصية والفورية للتواصل مع الأصدقاء.', true, 'صحيح.'],
  [59, 2, 1, 'Spam messages are unwanted advertisements from unknown addresses.', 'رسائل الـ Spam إعلانات غير مرغوب فيها من عناوين مجهولة.', true, 'صحيح.'],
  [60, 2, 1, 'You must know who you are chatting with through the Internet.', 'يجب أن تعرف هوية الشخص الذي تدردش معه عبر الإنترنت.', true, 'صحيح.'],
  [61, 2, 1, 'Use download feature to block people on social media.', 'نستخدم ميزة التحميل لحظر الأشخاص.', false, 'خطأ: نستخدم ميزة الحظر (Block).'],
  [62, 2, 1, 'It\'s not necessary to know the identity of who you communicate with online.', 'ليس ضرورياً معرفة هوية من تتواصل معه عبر الإنترنت.', false, 'خطأ: يجب معرفة هوية من تتحدث معه.'],
  [63, 2, 1, 'Computers and smartphones are not used to communicate via the Internet.', 'لا تُستخدم الهواتف والكمبيوتر للتواصل عبر الإنترنت.', false, 'خطأ.'],
  [64, 2, 1, 'It is safe to click on links that you are unsure of.', 'من الآمن النقر على روابط غير متأكد منها.', false, 'خطأ: قد تحتوي على فيروسات أو تصيد.'],
  [65, 2, 1, 'You must check the privacy settings in social networking sites.', 'يجب مراجعة إعدادات الخصوصية على مواقع التواصل.', true, 'صحيح.'],
  [66, 2, 1, 'You cannot see a video after downloading it without the Internet.', 'لا يمكنك مشاهدة فيديو بعد تحميله بدون إنترنت.', false, 'خطأ: بعد تحميله يمكنك مشاهدته بدون إنترنت.'],
  [67, 2, 3, 'Some popular browsers have search engines set up just for children.', 'بعض المتصفحات لديها محركات بحث مخصصة للأطفال.', true, 'صحيح.'],
  [68, 2, 3, 'To exclude unwanted results, you can add the sign (+).', 'لاستبعاد النتائج غير المرغوبة نضيف علامة (+).', false, 'خطأ: نستخدم علامة (-) للاستبعاد.'],
  [69, 2, 3, 'To search for an exact sentence, we put it between quotation marks " ".', 'للبحث عن جملة محددة نضعها بين علامتي تنصيص " ".', true, 'صحيح.'],
  [70, 2, 3, 'You can use the (-) sign before words you want to avoid from results.', 'تستخدم علامة (-) قبل الكلمات التي تريد استبعادها.', true, 'صحيح.'],
  [71, 2, 3, 'You should proceed to the site if you receive a warning message.', 'يجب الاستمرار ودخول الموقع إذا ظهرت رسالة تحذير.', false, 'خطأ: يجب تجنب الموقع فوراً.'],
  [72, 2, 3, 'We have to choose browsers that don\'t warn users about harmful apps.', 'يجب اختيار متصفحات لا تحذر من التطبيقات الضارة.', false, 'خطأ: يجب اختيار متصفحات تحذر المستخدم.'],
  [73, 2, 2, 'ICT tools help search about information through the Internet.', 'أدوات التكنولوجيا تساعد في البحث عن المعلومات.', true, 'صحيح.'],
  [74, 2, 2, 'You can mention your friend on social media using (Tag) feature.', 'يمكن الإشارة لصديقك باستخدام ميزة Tag.', true, 'صحيح.'],
  [75, 2, 2, 'It isn\'t important to credit sources when sharing on social media.', 'ليس مهماً توثيق المصادر عند المشاركة.', false, 'خطأ: يجب دائماً ذكر وتوثيق المصدر.'],
  [76, 2, 2, 'You can post information about friends without their permission.', 'يمكنك نشر معلومات عن أصدقائك دون إذنهم.', false, 'خطأ: يجب الاستئذان أولاً احتراماً لخصوصيتهم.'],
  [77, 2, 2, 'You must use ICT tools in an ethical way.', 'يجب استخدام أدوات التكنولوجيا بطريقة أخلاقية.', true, 'صحيح.'],
  [78, 2, 2, 'You must credit the sources when sharing information online.', 'يجب ذكر المصادر عند مشاركة المعلومات عبر الإنترنت.', true, 'صحيح.'],
  [79, 2, 3, 'Safety browsers send alerts when users try to enter an unsafe site.', 'المتصفحات الآمنة ترسل تنبيهات عند محاولة دخول موقع غير آمن.', true, 'صحيح.'],
  [80, 2, 3, 'To get good search results, use accurate keywords.', 'للحصول على نتائج بحث جيدة استخدم كلمات مفتاحية دقيقة.', true, 'صحيح.'],
  [81, 2, 3, 'Specialized kids browsers display age-appropriate results.', 'متصفحات الأطفال تعرض نتائج مناسبة لأعمارهم.', true, 'صحيح.'],
  [82, 2, 3, 'You can search using an image instead of words.', 'يمكن البحث باستخدام صورة بدلاً من الكلمات.', true, 'صحيح.'],
  [83, 2, 3, 'Specialized kids browsers include parental control to monitor children.', 'تضم متصفحات الأطفال أدوات رقابة أبوية.', true, 'صحيح.'],
  [84, 2, 2, 'You must not share your personal data on social media.', 'يجب عدم مشاركة بياناتك الشخصية على مواقع التواصل.', true, 'صحيح.'],
  [85, 2, 2, 'You can tag your friend on social media sites without permission.', 'يمكنك عمل Tag لصديقك بدون إذن.', false, 'خطأ: يجب الاستئذان قبل عمل Tag.'],
  [86, 2, 2, 'Using electronic devices too much can cause eye strain and headache.', 'الاستخدام المفرط للأجهزة يسبب إجهاد العين والصداع.', true, 'صحيح.'],
  [87, 2, 3, 'Use (-) symbol before the word you don\'t want to include in search.', 'استخدم رمز (-) قبل الكلمة التي لا تريدها في نتائج البحث.', true, 'صحيح.'],
  [88, 2, 3, 'Safety browsers warn users when attempting to access safe sites.', 'المتصفحات الآمنة تحذر المستخدم عند دخول مواقع آمنة.', false, 'خطأ: تحذر عند المواقع غير الآمنة فقط.'],
  [89, 2, 4, 'Bullying is repeated unkind behavior towards someone.', 'التنمر سلوك غير لطيف ومتكرر تجاه شخص ما.', true, 'صحيح.'],
  [90, 2, 4, 'Identity theft means using your accounts and personal info without permission.', 'سرقة الهوية تعني استخدام حساباتك وبياناتك دون إذن.', true, 'صحيح.'],
  [91, 2, 4, 'Nasty posts are considered a type of bullying through the Internet.', 'المنشورات المؤذية نوع من التنمر الإلكتروني.', true, 'صحيح.'],
  [92, 2, 4, 'You can ask your teacher to help solve problems you face online.', 'يمكنك طلب مساعدة معلمك لحل مشاكل الإنترنت.', true, 'صحيح.'],
  [93, 2, 4, 'Cooperation means repeated bad behavior towards someone.', 'التعاون يعني سلوكاً سيئاً متكرراً.', false, 'خطأ: هذا تعريف التنمر (Bullying).'],
  [94, 2, 4, 'You can contact the Dept. of Combating Internet Crimes in Egypt if accounts are stolen.', 'يمكن التواصل مع مباحث الإنترنت عند سرقة حساباتك.', true, 'صحيح.'],
  [95, 2, 5, 'It is important to have strong passwords to secure electronic accounts.', 'من المهم استخدام كلمات مرور قوية لحماية الحسابات.', true, 'صحيح.'],
  [96, 2, 5, '(abc123) is considered a strong password that you can use.', 'كلمة (abc123) تُعد كلمة مرور قوية.', false, 'خطأ: سهلة وقصيرة ولا تحتوي على رموز خاصة.'],
  [97, 2, 5, 'Anti-virus is used to protect your files from damage.', 'مكافح الفيروسات يحمي ملفاتك من التلف.', true, 'صحيح.'],
  [98, 2, 5, 'The password (756QdvL!@VtM) is a strong password.', 'كلمة المرور (756QdvL!@VtM) قوية.', true, 'صحيح: تحتوي حروفاً كبيرة وصغيرة وأرقاماً ورموزاً خاصة.'],
  [99, 2, 5, 'Email is a form of viruses that are sent to your device.', 'البريد الإلكتروني نوع من الفيروسات.', false, 'خطأ: البريد وسيلة تواصل، لكن قد تُرسل الفيروسات عبره.'],
  [100, 2, 6, 'Excel is a Microsoft program that creates presentations.', 'برنامج Excel يُنشئ عروضاً تقديمية.', false, 'خطأ: PowerPoint هو برنامج العروض التقديمية.'],
  [101, 2, 6, 'When designing a poster, there is no need to credit the sources.', 'عند تصميم ملصق لا داعي لذكر المصادر.', false, 'خطأ: يجب دائماً توثيق المصادر.'],
  [102, 2, 6, 'Laptops often have built-in cameras for video communication.', 'اللابتوب غالباً يحتوي كاميرا مدمجة لمؤتمرات الفيديو.', true, 'صحيح.'],
  [103, 2, 6, 'Always make sure that the text is small enough in your poster.', 'اجعل النص صغيراً قدر الإمكان في الملصق.', false, 'خطأ: يجب أن يكون النص واضحاً وسهل القراءة.'],
  [104, 2, 6, 'When creating a poster, always make sure the text is easy to read.', 'عند تصميم ملصق تأكد أن النص سهل القراءة.', true, 'صحيح.']
];

export const GRADE4_ICT_QUESTIONS: RevisionQuestion[] = [
  ...RAW_GRADE4_MCQ.map(
    ([sourceNo, unit, lesson, text, textAr, options, correctIdx, explanationAr, thinkingSeconds = 6]): RevisionQuestion => ({
      id: `g4-mcq-${sourceNo}`,
      sourceNo,
      type: 'mcq',
      unit,
      lesson,
      text,
      textAr,
      options: [...options],
      optionsAr: [...options],
      correctAnswer: options[correctIdx],
      explanationAr,
      thinkingSeconds,
      keepInLessonPool: true
    })
  ),
  ...RAW_GRADE4_TF.map(
    ([sourceNo, unit, lesson, text, textAr, isTrue, explanationAr, thinkingSeconds = 5]): RevisionQuestion => ({
      id: `g4-tf-${sourceNo}`,
      sourceNo,
      type: 'true_false',
      unit,
      lesson,
      text,
      textAr,
      options: ['True', 'False'],
      optionsAr: ['صح (✓)', 'خطأ (✗)'],
      correctAnswer: isTrue ? 'True' : 'False',
      explanationAr,
      thinkingSeconds,
      keepInLessonPool: true
    })
  )
];

// Build 10 Balanced Interactive Models (18–19 questions each covering all 186 questions!)
export const GRADE4_ICT_FINAL_MODELS: RevisionExamModel[] = Array.from({ length: 10 }, (_, idx) => {
  const modelNumber = idx + 1;
  const mcqs = GRADE4_ICT_QUESTIONS.filter((q) => q.type === 'mcq').filter((_, i) => i % 10 === idx);
  const tfs = GRADE4_ICT_QUESTIONS.filter((q) => q.type === 'true_false').filter((_, i) => i % 10 === idx);
  const modelQuestions = [...mcqs, ...tfs];
  return {
    id: `ict-g4-t1-model-${modelNumber}`,
    modelNumber,
    title: `ICT Grade 4 Term 1 - Model ${modelNumber}`,
    titleAr: `نموذج ${modelNumber} — المراجعة النهائية ICT الصف الرابع الابتدائي (PONY 2027)`,
    description: `نموذج اختبار تفاعلي رسمي (${modelQuestions.length} سؤال: ${mcqs.length} اختياري + ${tfs.length} صح وخطأ) معتمد من نموذج إجابة Pony 2027 مع ترجمة فورية بالتمرير بدون إنترنت.`,
    gradeKey: 'grade4',
    gradeLabel: 'الصف الرابع الابتدائي',
    subject: 'ICT',
    durationMinutes: 20,
    questions: modelQuestions
  };
});

const GRADE4_LESSON_TITLES: Record<number, { unit: number; titleEn: string; titleAr: string }> = {
  1: { unit: 1, titleEn: 'Exploration Tools', titleAr: 'أدوات الاستكشاف الأثري' },
  2: { unit: 1, titleEn: 'Computers: Input & Output', titleAr: 'أجهزة الكمبيوتر (الإدخال والإخراج)' },
  3: { unit: 1, titleEn: 'Hardware & Software', titleAr: 'المكونات المادية والبرمجية' },
  4: { unit: 1, titleEn: 'Assistive Technology', titleAr: 'التكنولوجيا المساعدة لذوي الهمم' },
  5: { unit: 1, titleEn: 'Common ICT Problems', titleAr: 'الأعطال الشائعة وحلولها' },
  6: { unit: 1, titleEn: 'Collecting & Graphing Data', titleAr: 'جمع البيانات وتمثيلها بيانياً' },
  7: { unit: 2, titleEn: 'Online Safety & Spam', titleAr: 'الأمان عبر الإنترنت والرسائل المزعجة' },
  8: { unit: 2, titleEn: 'Digital Ethics & Laws', titleAr: 'أخلاقيات الإنترنت والقوانين المصرية' },
  9: { unit: 2, titleEn: 'Safe Search & Screen Time', titleAr: 'المتصفحات الآمنة والبحث الذكي' },
  10: { unit: 2, titleEn: 'Bullying & Online Scams', titleAr: 'التنمر والاحتيال الإلكتروني' },
  11: { unit: 2, titleEn: 'Strong Passwords & Antivirus', titleAr: 'كلمات المرور ومكافحة الفيروسات' },
  12: { unit: 2, titleEn: 'Digital Reports & Posters', titleAr: 'التقارير الرقمية والملصقات' }
};

function buildGrade4Unit(unitNumber: 1 | 2): RevisionUnit {
  const lessonNums = [1, 2, 3, 4, 5, 6];
  const lessons: RevisionLesson[] = lessonNums.map((lessonNumber) => {
    const key = unitNumber === 1 ? lessonNumber : lessonNumber + 6;
    const meta = GRADE4_LESSON_TITLES[key];
    const slides = GRADE4_ICT_SLIDES.filter((s) => s.unitNumber === unitNumber && s.lessonNumber === lessonNumber);
    const questions = GRADE4_ICT_QUESTIONS.filter((q) => q.unit === unitNumber && q.lesson === lessonNumber);
    return {
      id: `g4-u${unitNumber}-l${lessonNumber}`,
      unitNumber,
      lessonNumber,
      titleEn: meta.titleEn,
      titleAr: meta.titleAr,
      slides,
      questions
    };
  });
  return {
    unitNumber,
    id: `g4-unit-${unitNumber}`,
    titleEn: unitNumber === 1 ? 'Unit 1: The Role of Technology in Our Lives' : 'Unit 2: Digital Safety and Security Precautions',
    titleAr: unitNumber === 1 ? 'المحاضرة 1 — الوحدة الأولى: دور التكنولوجيا في حياتنا (6 دروس)' : 'المحاضرة 2 — الوحدة الثانية: احتياطات السلامة والأمان الرقمي (6 دروس)',
    lectureLabelAr: unitNumber === 1 ? 'المحاضرة الأولى (الوحدة 1 — 6 دروس)' : 'المحاضرة الثانية (الوحدة 2 — 6 دروس)',
    lessons,
    allSlides: lessons.flatMap((l) => l.slides)
  };
}

export const GRADE4_ICT_REVISION_PACK: RevisionPack = {
  id: 'ict-grade4-term1-final-revision',
  gradeKey: 'grade4',
  gradeLabel: 'الصف الرابع الابتدائي',
  termLabel: 'الترم الأول',
  subject: 'ICT',
  title: 'ICT Grade 4 — First Term Final Revision (PONY 2027)',
  titleAr: 'المراجعة النهائية — الصف الرابع الابتدائي ICT (PONY 2027)',
  sourcePdfUrl: GRADE4_ICT_SOURCE_PDF_URL,
  units: [buildGrade4Unit(1), buildGrade4Unit(2)],
  allQuestions: GRADE4_ICT_QUESTIONS,
  models: GRADE4_ICT_FINAL_MODELS
};
