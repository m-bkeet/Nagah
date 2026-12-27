import type {
  RevisionSlide,
  RevisionQuestion,
  RevisionLesson,
  RevisionUnit,
  RevisionExamModel,
  RevisionPack
} from './grade6IctFinalRevision';

export const GRADE5_ICT_SOURCE_PDF_URL = '/assets/aistudio/ict_5_Final_Pony_Revision_5043c1ec.pdf';

// ============================================================================
// VISUAL SUMMARY SLIDES — PRIMARY 5 ICT TERM 1 (PONY 2027)
// Unit 1: Lessons 1–6 | Unit 2: Lessons 1–6 (100% of PDF Pages 2–10)
// ============================================================================
export const GRADE5_ICT_SLIDES: RevisionSlide[] = [
  // ---------- UNIT 1, LESSON 1 (Hardware, Ports & Data Units) ----------
  {
    id: 'g5-u1-l1-s1',
    unitNumber: 1,
    lessonNumber: 1,
    slideIndexInLesson: 1,
    titleEn: 'Computer Accessories & Measurement Units',
    titleAr: 'ملحقات الكمبيوتر ووحدات القياس',
    subtitle: 'Unit 1 · Lesson 1 (Part 1)',
    themeColor: '#059669',
    keyTakeawayAr: 'كابل Ethernet أسرع وأكثر ثباتاً من Wi-Fi، وHDMI ينقل الصوت والصورة. أصغر وحدة بيانات هي Bit، وكل 1 Byte = 8 bits = حرف واحد.',
    layout: 'table',
    table: {
      headers: ['Unit (الوحدة)', 'Value (القيمة)', 'Example / Note'],
      rows: [
        ['1. Bit', 'Smallest unit of data', '0 or 1'],
        ['2. Byte', '1 Byte = 8 bits = 1 character', '"Cat" = 3 letters = 3 bytes'],
        ['3. Kilobyte (KB)', '1 KB = 1,024 Bytes', 'Small text file'],
        ['4. Megabyte (MB)', '1 MB = 1,024 KB', 'Photo or short audio'],
        ['5. Gigabyte (GB)', '1 GB = 1,024 MB', 'HD video or app'],
        ['6. Terabyte (TB)', '1 TB = 1,024 GB', 'Hard drive storage']
      ]
    },
    sections: [
      {
        heading: 'Key Hardware & Speed Units',
        headingAr: 'أهم الملحقات ووحدات السرعة',
        accent: 'emerald',
        bullets: [
          'External Hard Drive: Like HDD but much faster; connects directly to computer ports.',
          'Ethernet Cable & Port: Connects PC/laptop to Router (more stable & faster than Wi-Fi).',
          'HDMI: Transmits audio and video from/to devices.',
          'Mbps: Measures network/Internet speed | Hertz (Hz/GHz): Measures CPU cycles per second.'
        ]
      }
    ]
  },
  {
    id: 'g5-u1-l1-s2',
    unitNumber: 1,
    lessonNumber: 1,
    slideIndexInLesson: 2,
    titleEn: 'Hardware & Connection Troubleshooting Table',
    titleAr: 'جدول أعطال التوصيل والتخزين وحلولها',
    subtitle: 'Unit 1 · Lesson 1 (Part 2)',
    themeColor: '#0d9488',
    keyTakeawayAr: 'لا صورة على الشاشة ← تحقق من كابل HDMI. لا مساحة ← انقل الملفات لهارد خارجي. اتصال ضعيف ← استخدم كابل Ethernet.',
    layout: 'table',
    table: {
      headers: ['Problem (المشكلة)', 'Reason (السبب)', 'Solution (الحل)'],
      rows: [
        ['Connected to screen, no image', 'HDMI cable loose or damaged', 'Reconnect HDMI securely or try another cable'],
        ['Not able to store files', 'Not enough storage space', 'Move old files to an external drive'],
        ['Poor video-conference quality', 'Slow wireless Internet (Wi-Fi)', 'Try an Ethernet wired connection'],
        ['Home Internet not working', 'Connection interrupted', 'Use Ethernet or contact your ISP']
      ]
    },
    sections: [
      {
        heading: 'Exam Tip',
        headingAr: 'نصيحة للامتحان',
        accent: 'amber',
        bullets: [
          'ISP = Internet Service Provider (مزوّد خدمة الإنترنت).',
          'Ethernet always beats Wi-Fi in stability and speed during video conferences.'
        ]
      }
    ]
  },

  // ---------- UNIT 1, LESSON 2 (Computer Networks) ----------
  {
    id: 'g5-u1-l2-s1',
    unitNumber: 1,
    lessonNumber: 2,
    slideIndexInLesson: 1,
    titleEn: 'Computer Networks: LAN, Internet & Intranet',
    titleAr: 'شبكات الكمبيوتر: المحلية والإنترنت والإنترانت',
    subtitle: 'Unit 1 · Lesson 2',
    themeColor: '#2563eb',
    keyTakeawayAr: 'الـ LAN شبكة محلية (بيت أو مكتب أو معمل). الإنترنت شبكة مفتوحة تربط العالم وتحتاج بوابة (Router). والإنترانت شبكة مغلقة وآمنة.',
    radialHub: {
      centerEn: 'Computer\nNetworks',
      centerAr: 'الشبكات',
      nodes: [
        { title: 'LAN', subtitle: 'Local Area Network (home/lab)', color: '#0284c7' },
        { title: 'Router (Gateway)', subtitle: 'Connects PC to ISP/Internet', color: '#2563eb' },
        { title: 'ISP', subtitle: 'Provides Internet service', color: '#7c3aed' },
        { title: 'Open Network', subtitle: 'Internet & WWW (public)', color: '#059669' },
        { title: 'Closed Network', subtitle: 'Intranet / School lab (private)', color: '#d97706' }
      ]
    },
    sections: [
      {
        heading: 'Definitions',
        headingAr: 'تعريفات أساسية',
        accent: 'sky',
        bullets: [
          'Computer Network: Connects computers together to exchange information.',
          'LAN: Connects computers inside a house, school lab, or small office (plus printer & router).',
          'Internet: Connects millions of computers worldwide; WWW is part of the Internet.'
        ]
      },
      {
        heading: 'Open vs Closed & Useful Sites',
        headingAr: 'المفتوحة والمغلقة والمواقع المفيدة',
        accent: 'indigo',
        bullets: [
          'Open Network: Accessible to all (Internet, WWW) — shares public info.',
          'Closed Network: Private (Intranet, School computer lab) — shares private info securely.',
          'EKB (Egyptian Knowledge Bank): Available free of charge to all Egyptians on the WWW.'
        ]
      }
    ]
  },

  // ---------- UNIT 1, LESSON 3 (IoT & People of Determination) ----------
  {
    id: 'g5-u1-l3-s1',
    unitNumber: 1,
    lessonNumber: 3,
    slideIndexInLesson: 1,
    titleEn: 'Internet of Things (IoT) & Bluetooth',
    titleAr: 'إنترنت الأشياء (IoT) والبلوتوث وذوي الهمم',
    subtitle: 'Unit 1 · Lesson 3',
    themeColor: '#7c3aed',
    keyTakeawayAr: 'إنترنت الأشياء (IoT) يربط الأجهزة الرقمية بالإنترنت عبر Wi-Fi للتحكم فيها عن بُعد (مثل سماعات البلوتوث)، ويفيد ذوي الهمم كثيراً.',
    sections: [
      {
        heading: 'Open vs Closed & IoT',
        headingAr: 'إنترنت الأشياء والبلوتوث',
        accent: 'violet',
        bullets: [
          'Closed networks share PRIVATE info (e.g., banks); Open networks share PUBLIC info.',
          'Internet of Things (IoT): Connects digital devices to the Internet via Wi-Fi.',
          'Allows controlling devices (e.g., Bluetooth speakers, home appliances) from anywhere.',
          'Bluetooth: Short-distance wireless technology to transfer data between mobile devices.'
        ]
      },
      {
        heading: 'Networks for People with Disabilities',
        headingAr: 'أهمية الشبكات لذوي الهمم',
        accent: 'emerald',
        bullets: [
          'Provide greater independence and boost self-confidence.',
          'Help access information and shop online (E-commerce).',
          'Support visually impaired students using Screen Readers and Braille.'
        ]
      }
    ]
  },

  // ---------- UNIT 1, LESSON 4 (Digital Communication & 5 Steps) ----------
  {
    id: 'g5-u1-l4-s1',
    unitNumber: 1,
    lessonNumber: 4,
    slideIndexInLesson: 1,
    titleEn: '5 Problem-Solving Steps & Troubleshooting',
    titleAr: 'خطوات حل المشكلات الخمس وأعطال الشبكة',
    subtitle: 'Unit 1 · Lesson 4',
    themeColor: '#e11d48',
    keyTakeawayAr: 'الخطوات الخمس بالترتيب: 1) حدد المشكلة 2) خطط للحلول 3) جرّب الحلول 4) راجع 5) اطلب المساعدة من معلمك أو أسرتك.',
    layout: 'table',
    table: {
      headers: ['Problem (المشكلة)', 'Recommended Solutions (الحلول)'],
      rows: [
        ['PC slows down opening an app', 'Shut down & restart · Check software updates · Delete unwanted apps'],
        ['Browser / Search engine is slow', 'Check Wi-Fi signal · Make sure apps are up-to-date'],
        ['No Internet connection', 'Troubleshoot Wi-Fi · Check & restart router · New Ethernet cable · Contact ISP'],
        ['Slow to download', 'Restart computer & router · Check Internet speed']
      ]
    },
    sections: [
      {
        heading: 'Scientists & 5 Steps',
        headingAr: 'العلماء وخطوات الحل الخمس',
        accent: 'sky',
        bullets: [
          'Scientists use Office programs, email, AND video conferences to share discoveries.',
          '1) Identify problem  2) Plan solutions  3) Try solutions  4) Review  5) Ask for help.'
        ]
      }
    ]
  },

  // ---------- UNIT 1, LESSON 5 (Managing Digital Files) ----------
  {
    id: 'g5-u1-l5-s1',
    unitNumber: 1,
    lessonNumber: 5,
    slideIndexInLesson: 1,
    titleEn: 'QR Codes, Storage Devices & File Management',
    titleAr: 'رموز QR وأجهزة التخزين وتنظيم الملفات',
    subtitle: 'Unit 1 · Lesson 5',
    themeColor: '#0284c7',
    keyTakeawayAr: 'القرص الصلب (HDD) للتخزين الرئيسي الكبير، والفلاش ميموري لنقل الملفات (وافحصها بمكافح فيروسات أولاً). أنشئ مجلداً بـ Right-click → New → Folder.',
    sections: [
      {
        heading: 'Finding Info, Inputs & Storage',
        headingAr: 'الوصول للمعلومات والتخزين',
        accent: 'sky',
        bullets: [
          'Find information using QR Codes, libraries, and trusted websites.',
          'Input devices: Keyboard, Microphone, Scanner, Web Camera.',
          'Hard Disk Drive (HDD): Main storage inside PC with very large capacity.',
          'Flash Memory: Small portable device to save & transfer files — scan unknown USBs with antivirus first!'
        ]
      },
      {
        heading: 'File Management (Organizing Folders)',
        headingAr: 'إدارة وتنظيم الملفات',
        accent: 'emerald',
        bullets: [
          'Creating folders keeps each file type in the right place so you find files quickly.',
          'Create main folder: Right-click → New → Folder → type a name.',
          'A main folder can contain one or more subfolders (supported by the Operating System).'
        ]
      }
    ]
  },

  // ---------- UNIT 1, LESSON 6 (Intranet & Excel Formulas) ----------
  {
    id: 'g5-u1-l6-s1',
    unitNumber: 1,
    lessonNumber: 6,
    slideIndexInLesson: 1,
    titleEn: 'Intranet vs Internet & Excel Formulas',
    titleAr: 'الإنترانت والإنترنت وصيغ برنامج Excel',
    subtitle: 'Unit 1 · Lesson 6',
    themeColor: '#059669',
    keyTakeawayAr: 'في Excel نكتب (=) لبدء أي صيغة حسابية: (+) للجمع، (-) للطرح، (*) للضرب، (/) للقسمة. واسم الخلية حرف العمود ثم رقم الصف مثل B3.',
    sections: [
      {
        heading: 'Intranet vs Internet',
        headingAr: 'مقارنة الإنترانت والإنترنت',
        accent: 'indigo',
        bullets: [
          'Intranet: Closed private network (school/home) — MORE secure.',
          'Internet: Open public web network — LESS secure.',
          'Never share personal info (full name, home address, phone number) publicly online.'
        ]
      },
      {
        heading: 'Microsoft Excel Basics',
        headingAr: 'أساسيات Excel والفرز والصيغ',
        accent: 'emerald',
        bullets: [
          'Sorting alphabetically: Toolbar → Data → Sort.',
          'Cell naming: Column letter (top) + Row number (left), e.g., B3 = Column B, Row 3.',
          'Creating formulas: Start with (=). Operators: (+) add, (-) subtract, (*) multiply, (/) divide.',
          'Example: Sum row 3 (A,B,C) → =A3+B3+C3 | Multiply A8 & B8 → =A8*B8.'
        ]
      }
    ]
  },

  // ---------- UNIT 2, LESSON 1 (Protecting Data & Backups) ----------
  {
    id: 'g5-u2-l1-s1',
    unitNumber: 2,
    lessonNumber: 1,
    slideIndexInLesson: 1,
    titleEn: 'Protecting Personal Info & Data Backups',
    titleAr: 'حماية البيانات الشخصية والنسخ الاحتياطي',
    subtitle: 'Unit 2 · Lesson 1',
    themeColor: '#ea580c',
    keyTakeawayAr: 'استخدم كلمات مرور قوية ومختلفة، وبرنامج مكافحة فيروسات، وحدث أجهزتك باستمرار، واعمل نسخاً احتياطية على فلاش ميموري أو هارد خارجي.',
    sections: [
      {
        heading: 'Personal Info & 3 Protection Rules',
        headingAr: 'حماية البيانات الشخصية (PII)',
        accent: 'rose',
        bullets: [
          'Personal info: Name, address, date of birth, and passwords — share less online!',
          '1) Use strong, different passwords (letters + numbers + special signs like Am#28$ira37).',
          '2) Install antivirus software on all your devices.',
          '3) Update devices regularly (automatically or manually).'
        ]
      },
      {
        heading: 'How to Back Up Your Data',
        headingAr: 'النسخ الاحتياطي للبيانات (Backup)',
        accent: 'emerald',
        bullets: [
          'Protects files from viruses, software problems, and human errors.',
          'Automatic backup: Some apps back up files automatically.',
          'Manual backup: Flash memory or External hard drive (hard disk has more space than flash memory).'
        ]
      }
    ]
  },

  // ---------- UNIT 2, LESSON 2 (Phishing, Smishing & MFA) ----------
  {
    id: 'g5-u2-l2-s1',
    unitNumber: 2,
    lessonNumber: 2,
    slideIndexInLesson: 1,
    titleEn: 'Phishing, Smishing, Password Manager & MFA',
    titleAr: 'التصيد والرسائل الاحتيالية ومدير كلمات المرور و MFA',
    subtitle: 'Unit 2 · Lesson 2',
    themeColor: '#dc2626',
    keyTakeawayAr: 'التصيد (Phishing) بالإيميل أو السوشيال، وSmishing برسالة نصية SMS. المصادقة متعددة العوامل (MFA) تطلب طريقتين على الأقل للتحقق.',
    sections: [
      {
        heading: 'Phishing vs Smishing Clues',
        headingAr: 'التصيد الاحتيالي وعلاماته',
        accent: 'rose',
        bullets: [
          'Phishing: Fake message via email or social media that looks real.',
          'Smishing: Same as phishing, sent as a TEXT MESSAGE (SMS).',
          'Clues: Misspelled words, bad grammar, and requesting too much personal data.'
        ]
      },
      {
        heading: 'Password Manager & MFA',
        headingAr: 'مدير كلمات المرور و MFA',
        accent: 'indigo',
        bullets: [
          'Password Manager: Creates strong unique passwords, flags weak/reused ones, and alerts if stolen online.',
          'Multi-Factor Authentication (MFA): Strengthens passwords by asking for at least TWO ways to identify yourself.'
        ]
      }
    ]
  },

  // ---------- UNIT 2, LESSON 3 (Scam Websites & URL Parts) ----------
  {
    id: 'g5-u2-l3-s1',
    unitNumber: 2,
    lessonNumber: 3,
    slideIndexInLesson: 1,
    titleEn: 'Scam Websites & Three Parts of a URL',
    titleAr: 'مواقع الاحتيال والأجزاء الثلاثة للرابط (URL)',
    subtitle: 'Unit 2 · Lesson 3',
    themeColor: '#d97706',
    keyTakeawayAr: 'أنواع الاحتيال: التسوق الوهمي، Scareware (تحذير كاذب)، Sweepstakes (جائزة وهمية). والرابط URL له 3 أجزاء: البروتوكول + اسم المصدر + مسار الملف.',
    sections: [
      {
        heading: 'Types of Scam Websites',
        headingAr: 'أنواع المواقع الاحتيالية',
        accent: 'rose',
        bullets: [
          'Online shopping scams: Never send you the correct items you bought.',
          'Scareware scams: Fake warnings that your PC has a problem & ask you to download software.',
          'Sweepstakes scams: Offer a fake prize that never comes.'
        ]
      },
      {
        heading: 'Safety & 3 URL Parts',
        headingAr: 'الحماية وأجزاء الرابط الثلاثة',
        accent: 'sky',
        bullets: [
          'If victim: Tell a trusted adult + Child Helpline / Dept. for Combating Internet Crimes.',
          'URL Part 1: Protocol (starts the URL, e.g., https://).',
          'URL Part 2: Resource name (website domain).',
          'URL Part 3: File path (ends the URL).'
        ]
      }
    ]
  },

  // ---------- UNIT 2, LESSON 4 (Copyright & Creative Commons) ----------
  {
    id: 'g5-u2-l4-s1',
    unitNumber: 2,
    lessonNumber: 4,
    slideIndexInLesson: 1,
    titleEn: 'Copyright (©), Public Domain & Creative Commons',
    titleAr: 'حقوق النشر والملك العام والمشاع الإبداعي',
    subtitle: 'Unit 2 · Lesson 4',
    themeColor: '#7c3aed',
    keyTakeawayAr: 'رمز حقوق النشر © يحمي أعمال المبدعين، ويستثنى: الملك العام، الحقائق، الوثائق الرسمية، الاكتشافات، والأعمال بعد وفاة صاحبها بـ 50 عاماً.',
    sections: [
      {
        heading: 'Copyright Protection',
        headingAr: 'حماية حقوق النشر (©)',
        accent: 'violet',
        bullets: [
          'Protects creators\' printed and digital work (international symbol: ©, usually at page bottom).',
          'When using copyrighted work: 1) Ask permission  2) Credit the source.',
          'Two ways to use others\' writing: Direct quotation (" ") OR Paraphrasing in your own words.'
        ]
      },
      {
        heading: 'NOT Covered by Copyright',
        headingAr: 'أعمال غير مشمولة بحقوق النشر',
        accent: 'emerald',
        bullets: [
          'Public Domain & Creative Commons (creator allows reuse anytime/anywhere).',
          'Facts, Discoveries, and Official Documents (such as laws).',
          'Creative works whose author has been dead for 50 years (under Egyptian law).'
        ]
      }
    ]
  },

  // ---------- UNIT 2, LESSON 5 & 6 (Facts vs Opinions & Citing Sources) ----------
  {
    id: 'g5-u2-l5-s1',
    unitNumber: 2,
    lessonNumber: 5,
    slideIndexInLesson: 1,
    titleEn: 'Preventive Security, Facts vs Opinions',
    titleAr: 'الأمن الوقائي والفرق بين الحقائق والآراء',
    subtitle: 'Unit 2 · Lesson 5',
    themeColor: '#0284c7',
    keyTakeawayAr: 'الحقائق تأتي من البحث والملاحظة ويمكن إثباتها ولا تقبل الجدل. الآراء تعبّر عن وجهة نظر شخصية ولا يمكن إثباتها وتقبل الجدل.',
    layout: 'table',
    table: {
      headers: ['Facts (الحقائق)', 'Opinions (الآراء)'],
      rows: [
        ['Come from research & observations', 'Based on someone\'s views & experiences'],
        ['Can be proven', 'Cannot be proven'],
        ['Cannot be debated', 'Can be debated'],
        ['True for everyone', 'Not true for everyone']
      ]
    },
    sections: [
      {
        heading: 'Preventive Security & Reliable Sources',
        headingAr: 'الأمن الوقائي والمصادر الموثوقة',
        accent: 'sky',
        bullets: [
          'Preventive security: Measures taken in advance to protect devices, data & people.',
          'Always verify websites, check URL & padlock icon, avoid unknown links.',
          'Use multiple reliable sources — EKB is the best way to find trusted digital sources.'
        ]
      }
    ]
  },
  {
    id: 'g5-u2-l6-s1',
    unitNumber: 2,
    lessonNumber: 6,
    slideIndexInLesson: 1,
    titleEn: 'Paraphrasing, Quotes & Citing Sources',
    titleAr: 'إعادة الصياغة والاقتباس وتوثيق المصادر',
    subtitle: 'Unit 2 · Lesson 6',
    themeColor: '#4f46e5',
    keyTakeawayAr: 'في نهاية البحث نضع صفحة المصادر (Works Cited) مرتبة أبجدياً. وعند الاستشهاد بفيديو YouTube نكتب اسم مَن رفع الفيديو (Uploader) كمؤلف.',
    sections: [
      {
        heading: 'Notes, Paraphrasing & Quotes',
        headingAr: 'الملاحظات وإعادة الصياغة والاقتباس',
        accent: 'indigo',
        bullets: [
          'Write notes in your own words with author\'s name & URL at the top.',
          'Copy exact words? Put them inside quotation marks " " and state the source + reason.',
          '3 ways to paraphrase: 1) Change vocabulary  2) Change idea order  3) Change sentence structure.'
        ]
      },
      {
        heading: 'Citing Sources (Works Cited Page)',
        headingAr: 'توثيق المصادر في نهاية البحث',
        accent: 'amber',
        bullets: [
          'List sources at the END of your research in ALPHABETICAL order.',
          'Has author? Order by author\'s last name | No author? Order by article title.',
          'Always include: Source name, publication date (year), and URL (or Permalink).',
          'YouTube video citation: Use the UPLOADER\'s name as the author!'
        ]
      }
    ]
  }
];

// ============================================================================
// OFFICIAL QUESTION BANK — PRIMARY 5 PONY 2027 (Pages 11–25)
// Verified strictly against Official Answer Key on Page 26
// ============================================================================
type RawMcq = [number, number, number, string, string, string[], number, string, number?];
type RawTf = [number, number, number, string, string, boolean, string, number?];

const RAW_GRADE5_MCQ: RawMcq[] = [
  [1, 1, 1, '________ is a cable that connects the computers to the router.', '________ كابل يربط أجهزة الكمبيوتر بالراوتر.', ['Ethernet cable', 'Wi-Fi', 'USB', 'Flash memory'], 0, 'كابل الإيثرنت (Ethernet) يربط الكمبيوتر بالراوتر.'],
  [2, 1, 1, '________ is similar to a hard drive, but it works faster.', '________ يشبه القرص الصلب لكنه يعمل أسرع.', ['External hard drive', 'Screen', 'Keyboard', 'Ethernet cable'], 0, 'القرص الصلب الخارجي (External hard drive) أسرع من الـ HDD التقليدي.'],
  [3, 1, 1, 'To solve the problem of lack of space for drawings on the computer, you can ________.', 'لحل مشكلة نقص المساحة للرسومات على الكمبيوتر يمكنك ________.', ['Delete some programs', 'Download more programs', 'Shut down the computer', 'Download the Word program'], 0, 'حذف بعض البرامج أو نقل الملفات يوفّر مساحة تخزين.'],
  [4, 1, 1, '________ is a device that connects a computer to the Internet.', '________ جهاز يربط الكمبيوتر بالإنترنت.', ['Router', 'Flash memory', 'Microphone', 'Gigahertz'], 0, 'الراوتر (Router) يربط الكمبيوتر بالإنترنت.'],
  [5, 1, 1, 'The unit of measurement used to measure the number of cycles executed by the CPU is ________.', 'وحدة قياس عدد الدورات التي ينفذها المعالج CPU هي ________.', ['Gigahertz (GHz)', 'Bit', 'Megabits per second (Mbps)', 'Gigabyte (GB)'], 0, 'الجيجاهرتز (GHz / Hz) يقيس سرعة دورات المعالج.'],
  [6, 1, 1, 'The smallest unit of data is considered to be ________.', 'أصغر وحدة للبيانات هي ________.', ['Bit', 'Byte', 'Megabytes (MB)', 'Terabyte (TB)'], 0, 'البت (Bit) هو أصغر وحدة بيانات (0 أو 1).'],
  [7, 1, 1, 'To solve the problem of inability of file storage with a computer, you can:', 'لحل مشكلة عدم القدرة على تخزين الملفات يمكنك:', ['transfer old files to an external hard drive', 'move the computer to another location', 'connect the computer to the Internet', 'connect the computer to the router'], 0, 'نقل الملفات القديمة إلى قرص صلب خارجي يفرّغ مساحة.'],
  [8, 1, 1, '________ is the unit of measurement used to measure network speed or Internet connection.', '________ وحدة قياس سرعة الشبكة أو الإنترنت.', ['Megabits per second (Mbps)', 'Gigabyte (GB)', 'Gigahertz (GHz)', 'Bit'], 0, 'ميجابت في الثانية (Mbps) تقيس سرعة الشبكة.'],
  [9, 1, 2, 'A group of computers connected to each other to exchange information is called ________.', 'مجموعة أجهزة كمبيوتر متصلة لتبادل المعلومات تُسمى ________.', ['digital fingerprint', 'computer network', 'word processor', 'calculation table'], 1, 'شبكة الكمبيوتر (Computer network).'],
  [10, 1, 2, 'When you connect a computer to another computer in the same location, you have ________.', 'عند توصيل كمبيوتر بآخر في نفس المكان يكون لديك ________.', ['scanner', 'local network (LAN)', 'CPU', 'ISP'], 1, 'الشبكة المحلية (LAN).'],
  [11, 1, 2, '________ is the network that connects computers and their users around the world.', '________ شبكة تربط أجهزة الكمبيوتر والمستخدمين حول العالم.', ['Local', 'Internet', 'Closed', 'Digital fingerprint'], 1, 'الإنترنت يربط ملايين الأجهزة حول العالم.'],
  [12, 1, 2, 'The network restricted to people with a working relationship in a specific organization is called ________.', 'الشبكة المقتصرة على العاملين داخل مؤسسة معينة تُسمى ________.', ['World Wide Web (WWW)', 'Intranet', 'computer applications', 'driver programs'], 1, 'الإنترانت (Intranet) شبكة خاصة مغلقة.'],
  [13, 1, 2, 'The school\'s computer lab network is ________.', 'شبكة معمل الكمبيوتر بالمدرسة تُعد ________.', ['Open network', 'Closed network', 'World Wide Web (WWW)', 'none of them'], 1, 'شبكة معمل المدرسة شبكة مغلقة (Closed network).'],
  [14, 1, 2, 'Egyptian Knowledge Bank website (EKB) is available on ________ free of charge to all Egyptians.', 'موقع بنك المعرفة المصري متاح مجاناً للمصريين على ________.', ['various applications', 'The World Wide Web', 'presentation', 'tables calculation'], 1, 'متاح عبر الشبكة العنكبوتية العالمية (WWW).'],
  [15, 1, 2, '________ is part of the Internet.', '________ جزء من الإنترنت.', ['Closed computer network', 'World Wide Web (WWW)', 'Spam messages', 'Router'], 1, 'الشبكة العنكبوتية (WWW) جزء من الإنترنت.'],
  [16, 1, 3, 'Banks use ________ to share their private information.', 'تستخدم البنوك ________ لمشاركة معلوماتها الخاصة.', ['open networks', 'social media', 'closed networks', 'graphics programs'], 2, 'الشبكات المغلقة (Closed networks) تحمي المعلومات الخاصة.'],
  [17, 1, 3, 'We use ________ to communicate with each other.', 'نستخدم ________ للتواصل مع بعضنا البعض.', ['scanner', 'the mouse', 'computer networks', 'the printer'], 2, 'شبكات الكمبيوتر تتيح التواصل وتبادل المعلومات.'],
  [18, 1, 3, '________ give people with disabilities more independence and increase their self-confidence.', 'تمنح ________ ذوي الهمم استقلالية وثقة أكبر بالنفس.', ['Printers', 'Routers', 'Computer networks', 'Cameras'], 2, 'شبكات الكمبيوتر تدعم ذوي الهمم في الدراسة والتسوق والتواصل.'],
  [19, 1, 3, 'People with ________ use screen reader software to complete schoolwork online.', 'يستخدم ذوو ________ برامج قراءة الشاشة لإنجاز واجباتهم عبر الإنترنت.', ['physical disabilities', 'Hearing impairments', 'visual impairments', 'Mobility impairments'], 2, 'ذوو الإعاقة البصرية (Visual impairments).'],
  [20, 1, 3, '________ help visually impaired people write research papers on a computer.', 'تساعد ________ ضعاف البصر على كتابة الأبحاث على الكمبيوتر.', ['Printers', 'Scanner', 'Screen readers', 'Microphone'], 2, 'برامج قراءة الشاشة (Screen readers).'],
  [21, 1, 3, 'Online shopping is called ________.', 'التسوق عبر الإنترنت يُسمى ________.', ['search', 'router', 'E-commerce', 'speakers'], 2, 'التجارة الإلكترونية (E-commerce).'],
  [22, 1, 3, 'The ________ allows you to control devices connected to the Internet through Wi-Fi.', 'يتيح لك ________ التحكم في الأجهزة المتصلة بالإنترنت عبر Wi-Fi.', ['Email', 'search engines', 'Internet of Things (IoT)', 'social media'], 2, 'إنترنت الأشياء (IoT).'],
  [23, 1, 3, 'To transfer data between wireless mobile devices, ________ technology is used.', 'لنقل البيانات بين الأجهزة المحمولة لاسلكياً تُستخدم تقنية ________.', ['scanner', 'Index', 'Bluetooth', 'Control panel'], 2, 'تقنية البلوتوث (Bluetooth).'],
  [24, 1, 4, 'Step 1 of the problem-solving steps is to ________.', 'الخطوة الأولى في حل المشكلات هي ________.', ['determine the problem', 'study possible solutions', 'find the appropriate solution', 'seek help from your teacher'], 0, 'تحديد المشكلة هي الخطوة الأولى دائماً.'],
  [25, 1, 4, 'One suggested solution in case of a slow search engine is to ________.', 'أحد الحلول عند بطء محرك البحث هو ________.', ['check the Wi-Fi connection', 'buy a screen', 'change keyboard', 'buy a printer'], 0, 'التأكد من اتصال وإشارة الـ Wi-Fi.'],
  [26, 1, 5, 'One method of saving and storing information is ________.', 'إحدى طرق حفظ وتخزين المعلومات هي ________.', ['keyboard', 'printer', 'screen', 'flash memory'], 3, 'ذاكرة الفلاش (Flash memory) وحدة تخزين محمولة.'],
  [27, 1, 5, 'The folder on your computer can contain ________.', 'المجلد على الكمبيوتر يمكن أن يحتوي على ________.', ['image and video files', 'paper books', 'paper letters', 'pens and printed pictures'], 0, 'يحتوي المجلد على ملفات رقمية كالصور والفيديوهات.'],
  [28, 1, 6, 'To add the values in columns A, B, C in row 3, type the formula ________.', 'لجمع القيم في الأعمدة A, B, C بالصف 3 نكتب الصيغة ________.', ['=A1+B2+C3', '=A3+B3+C3', '=A1+B2', '=A1+A2+A3'], 1, 'كلها في الصف 3 فتكون =A3+B3+C3.'],
  [29, 1, 6, 'Sharing information through the intranet is considered ________.', 'مشاركة المعلومات عبر الإنترانت تُعد ________.', ['less safe', 'more safe', 'less reliable', 'less accurate'], 1, 'الإنترانت شبكة مغلقة وأكثر أماناً (More safe).'],
  [30, 1, 6, 'To add cells A8 and B8, we type the formula ________.', 'لجمع الخليتين A8 و B8 نكتب الصيغة ________.', ['=A8+B8', '=A8-B8', '=A8+B9', '=C8+B8'], 0, 'صيغة الجمع تبدأ بعلامة = ثم A8+B8.'],
  [31, 1, 6, 'The ________ helps in mathematical operations.', 'يساعد ________ في إجراء العمليات الحسابية.', ['Paint program', 'Excel program', 'Anti-virus software', 'Operating system'], 1, 'برنامج Excel مخصص للجداول والعمليات الحسابية.'],
  [32, 1, 6, 'To make a formula inside Excel, you must start by ________ in the cell.', 'لإنشاء صيغة في Excel يجب أن تبدأ بـ ________.', ['&', '$', '@', '='], 3, 'علامة يساوي (=) تخبر Excel أننا نكتب صيغة حسابية.'],
  [33, 1, 6, 'To multiply the values in cells A8 and B8, we use the formula ________.', 'لضرب القيم في الخليتين A8 و B8 نكتب ________.', ['=A4+B4', '=A4/B4', '=A8*B8', '=A8-B8+C4'], 2, 'رمز الضرب في Excel هو النجمة (*).'],
  [34, 1, 6, 'The ________ program helps to perform calculations.', 'برنامج ________ يساعد في تنفيذ الحسابات.', ['Paint program', 'Excel program', 'Anti-virus software', 'Operating system'], 1, 'برنامج Microsoft Excel.'],
  [35, 1, 4, 'The last step in problem solving is to ________.', 'آخر خطوة في حل المشكلات هي ________.', ['determine the problem', 'study possible solutions', 'find appropriate solution', 'request help from your teacher or family member'], 3, 'طلب المساعدة من المعلم أو أحد أفراد الأسرة هو الخطوة الخامسة والأخيرة.'],
  [36, 1, 6, 'To add the values in columns A, B, C in row 2, we use the formula ________.', 'لجمع القيم في الأعمدة A, B, C بالصف 2 نستخدم ________.', ['=A1+B2+C3', '=A2+B2+C2', '=A1+B2', '=A1+A2+A3'], 1, 'تكون الصيغة =A2+B2+C2.'],
  [37, 1, 6, 'You can create a website using ________.', 'يمكنك إنشاء موقع إلكتروني باستخدام ________.', ['Word-press', 'Excel', 'PowerPoint', 'Word'], 0, 'برنامج WordPress لإنشاء المواقع الإلكترونية.'],
  [38, 2, 5, 'We must be sure that the site is ________.', 'يجب التأكد أن الموقع ________.', ['accurate and safe', 'without content', 'unknown', 'difficult to use'], 0, 'تأكد دائماً أن الموقع دقيق وآمن وموثوق.'],
  [39, 2, 1, '________ is one of the computer accessories used to save files in a safe way.', '________ من ملحقات الكمبيوتر لحفظ الملفات بأمان.', ['Hard disk', 'Keyboard', 'Mouse', 'Screen'], 0, 'القرص الصلب (Hard disk) لحفظ الملفات بأمان.'],
  [40, 2, 1, 'Flash memory is used to ________.', 'تُستخدم ذاكرة الفلاش لـ ________.', ['print files', 'make a backup of your files', 'capture your files', 'delete files'], 1, 'لعمل نسخة احتياطية ونقل الملفات.'],
  [41, 2, 3, 'The Scareware software sites ________.', 'مواقع برمجيات التخويف (Scareware) ________.', ['include fake warnings about a computer problem', 'show websites offering you a fake prize', 'are online shopping sites', 'are reliable websites'], 0, 'تعرض تحذيرات وهمية بوجود عطل بالكمبيوتر وتدفعك لتحميل ملف.'],
  [42, 2, 3, 'If you have become a victim of a scam website, ________.', 'إذا وقعت ضحية موقع احتيالي ________.', ['don\'t tell anyone about that', 'you must report that', 'deal with them widely', 'you must trust them'], 1, 'يجب الإبلاغ عن الموقع وإخبار شخص بالغ موثوق.'],
  [43, 2, 2, 'Multi-Factor Authentication (MFA) ________.', 'المصادقة متعددة العوامل (MFA) ________.', ['provides one way to introduce yourself', 'offers at least two ways to identify yourself', 'is not identifying yourself', 'provides a weak password'], 1, 'توفر طريقتين على الأقل للتحقق من هويتك.'],
  [44, 2, 2, 'Phishing is to ________.', 'التصيد الاحتيالي (Phishing) هو ________.', ['send a text message', 'send a message via email and social media', 'communicate with calls', 'spy on the calls'], 1, 'يُرسل عبر البريد الإلكتروني أو مواقع التواصل.'],
  [45, 2, 4, 'Public domain and Creative Commons ________.', 'الملك العام والمشاع الإبداعي ________.', ['are online sources that are not protected by copyright', 'cannot be used without the owner\'s permission', 'fall under copyright law', 'take the international copyright symbol'], 0, 'كلاهما غير مشمول بحقوق النشر ويمكن استخدامهما بحرية.'],
  [46, 2, 4, 'All of the following are not covered by copyright, except ________.', 'كل ما يلي لا يشمله قانون حقوق النشر ما عدا ________.', ['works classified as Public Domain', 'facts and realities', 'creative works whose author has been dead for 50 years', 'works that have obtained the International Copyright symbol'], 3, 'الأعمال التي تحمل رمز © محمية بحقوق النشر.'],
  [47, 2, 5, 'Facts ________.', 'الحقائق ________.', ['come from research and observation', 'cannot be proven', 'based on someone\'s views and experiences', 'cannot be valid'], 0, 'الحقائق تأتي من البحث والملاحظة ويمكن إثباتها.'],
  [48, 2, 5, 'Opinions ________.', 'الآراء ________.', ['cannot be debated', 'come from research and observation and can be proven', 'based on someone\'s views and experiences', 'can be proven'], 2, 'الآراء مبنية على وجهات نظر وتجارب شخصية.'],
  [49, 1, 1, 'A common solution for poor video conference quality is to use the ________.', 'حل شائع لضعف جودة مؤتمرات الفيديو هو استخدام ________.', ['Wireless', 'Bluetooth', 'Ethernet', 'Wi-Fi'], 2, 'كابل Ethernet أسرع وأكثر استقراراً.'],
  [50, 1, 4, 'A weak Wi-Fi signal affects the ________.', 'إشارة Wi-Fi الضعيفة تؤثر على ________.', ['video conference', 'storage space', 'graphics storage', 'keyboard speed'], 0, 'تؤثر على جودة مؤتمرات الفيديو وسرعة الإنترنت.'],
  [51, 1, 2, 'To use the Internet in your home, you need ________.', 'لاستخدام الإنترنت في المنزل تحتاج إلى ________.', ['a computer or mobile phone', 'a router', 'a service provider', 'all of them'], 3, 'تحتاج الجهاز والراوتر ومزود الخدمة ISP.'],
  [52, 1, 5, 'Select ________ from the shortcut menu to create a new folder.', 'اختر ________ من القائمة المختصرة لإنشاء مجلد جديد.', ['Paste', 'Copy', 'New', 'Open'], 2, 'Right-click ← New ← Folder.'],
  [53, 1, 3, 'Smart systems are used when we ________.', 'تُستخدم الأنظمة الذكية عندما ________.', ['watch TV', 'send messages', 'sleep', 'eat'], 1, 'وفق مفتاح الإجابة الرسمي في كتاب Pony 2027 (صفحة 26).'],
  [54, 2, 6, 'You can use ________ to write the author\'s exact words.', 'يمكنك استخدام ________ لكتابة كلمات المؤلف الدقيقة.', ['bold font', 'underlining', 'quotation mark', 'number sign'], 2, 'علامات التنصيص (" ") للاقتباس المباشر.'],
  [55, 2, 6, 'When writing your research, you must ________.', 'عند كتابة بحثك يجب عليك ________.', ['include your sources on a Works Cited page', 'not include the sources', 'use no references', 'none of them'], 0, 'أدرج المصادر في صفحة Works Cited في نهاية البحث.'],
  [56, 2, 6, 'Some online sources include ________ to use if the website changes.', 'تتضمن بعض المصادر ________ لاستخدامه إذا تغيّر الموقع.', ['Write', 'Permalink', 'Save', 'Internet of Things'], 1, 'الرابط الدائم (Permalink) يبقى ثابتاً حتى لو تغير الموقع.'],
  [57, 1, 6, 'The letters A, B, and C in Excel refer to ________.', 'تشير الحروف A و B و C في Excel إلى ________.', ['row titles', 'column headings', 'cell titles', 'keyboard keys'], 1, 'الحروف تمثل رؤوس الأعمدة (Column headings).'],
  [58, 1, 1, 'The word "Cat" has three letters and would need ________.', 'كلمة "Cat" بها 3 حروف وتحتاج إلى ________.', ['5 bits', '5 Kbytes', '3 bytes', '6 bytes'], 2, 'كل حرف = 1 بايت، إذن 3 حروف = 3 بايت.'],
  [59, 2, 4, '________ gives creators legal protection for the things they create.', '________ تمنح المبدعين حماية قانونية لأعمالهم.', ['Hybrid backup', 'Hard disk', 'Copyright', 'Creating'], 2, 'حقوق النشر (Copyright ©).'],
  [60, 2, 3, 'A URL (Uniform Resource Locator) starts with the ________.', 'يبدأ الرابط URL بـ ________.', ['protocol', 'file path', 'resource name', 'MFA'], 0, 'أول جزء في الرابط هو البروتوكول (مثل https://).'],
  [61, 2, 3, 'You can check a website by the ________, which is the address of the website.', 'يمكن التحقق من الموقع عبر ________ وهو عنوان الموقع.', ['Fact', 'URL', 'PII', 'MFA'], 1, 'الرابط (URL) هو عنوان الموقع الإلكتروني.'],
  [62, 1, 6, 'Which Excel feature is used to arrange information alphabetically?', 'أي ميزة في Excel تُستخدم لترتيب المعلومات أبجدياً؟', ['Sort', 'Paint', 'Zoom', 'Save'], 0, 'ميزة الفرز (Data ← Sort).'],
  [63, 1, 5, 'A QR code helps in ________ information.', 'يساعد رمز الاستجابة السريعة QR في ________ المعلومات.', ['accessing', 'deleting', 'printing', 'storing'], 0, 'يسهل الوصول السريع للمعلومات والروابط.'],
  [64, 1, 1, 'To solve nothing displayed on the screen after connecting the PC, you can ________.', 'لحل مشكلة عدم ظهور صورة على الشاشة بعد توصيل الكمبيوتر يمكنك ________.', ['change the Ethernet cable', 'use another HDMI cable', 'shut down the computer', 'download the Word program'], 1, 'تحقق من كابل HDMI أو جرّب كابل HDMI آخر.'],
  [65, 2, 1, 'To keep your data safe, use ________ programs on all your devices.', 'لحماية بياناتك استخدم برامج ________ على كل أجهزتك.', ['social media', 'Anti-virus', 'browser', 'Paint'], 1, 'مكافح الفيروسات (Anti-virus).'],
  [66, 2, 1, 'Which of the following is considered a strong password?', 'أي مما يلي يُعد كلمة مرور قوية؟', ['Ahmed1213', 'abc895', 'ictbook896', 'Am#28$ira37'], 3, 'لأنها تجمع حروفاً كبيرة وصغيرة وأرقاماً ورموزاً خاصة.'],
  [67, 2, 6, 'When documenting a source cited from YouTube, we use ________ as the author.', 'عند توثيق مصدر من يوتيوب نستخدم ________ كمؤلف.', ['the name of the person who uploaded the video', 'the name of the YouTube owner', 'the name of the person who watched the video', 'the name of the person who deleted the video'], 0, 'اسم صاحب القناة أو مَن رفع الفيديو (Uploader).'],
  [68, 1, 1, 'The ________ is a cable that transfers audio and video between devices.', 'كابل ________ ينقل الصوت والصورة بين الأجهزة.', ['Ethernet cable', 'HDD', 'router', 'HDMI cable'], 3, 'كابل HDMI ينقل الصوت والصورة.'],
  [69, 1, 1, 'A kilobyte = ________ bytes.', 'الكيلوبايت يساوي ________ بايت.', ['2,024', '5,000', '1,024', '2,048'], 2, '1 KB = 1,024 Bytes.'],
  [70, 1, 2, '________ is the abbreviation of Internet Service Provider.', '________ هو اختصار مزوّد خدمة الإنترنت.', ['SPI', 'PIS', 'SIP', 'ISP'], 3, 'ISP = Internet Service Provider.'],
  [71, 1, 1, 'The reason your home Internet connection is not working is because ________.', 'سبب توقف الإنترنت المنزلي قد يكون ________.', ['there is not enough space', 'there is not enough graphic storage', 'the connection was interrupted', 'none of them'], 2, 'انقطاع الاتصال (Connection interrupted).'],
  [72, 1, 1, 'One measurement unit is the megabyte (MB), which is equal to ________.', 'الميجابايت (MB) تساوي ________.', ['1,024 bytes', '1,024 kilobytes', '1,024 megabytes', '1,024 gigabytes'], 1, '1 MB = 1,024 KB.'],
  [73, 1, 4, 'One solution when the Internet connection is not working is to ________.', 'أحد الحلول عند انقطاع الإنترنت هو ________.', ['restart your router', 'not enough space', 'replace the keyboard', 'connect new printer'], 0, 'إعادة تشغيل الراوتر (Restart router).'],
  [74, 1, 2, '________ are groups of people or devices that are connected to each other.', '________ مجموعات من الأشخاص أو الأجهزة المتصلة ببعضها.', ['Computers', 'Information', 'Gateways', 'Networks'], 3, 'الشبكات (Networks).'],
  [75, 1, 3, '________ networks share public information.', 'تشارك الشبكات ________ المعلومات العامة.', ['Open', 'Closed', 'School', 'None of them'], 0, 'الشبكات المفتوحة (Open networks).'],
  [76, 1, 4, 'One possible solution when the computer slows down opening an app is to ________.', 'أحد الحلول عند بطء الكمبيوتر في فتح تطبيق هو ________.', ['check for software updates', 'check the Wi-Fi', 'restart the router', 'all of the previous'], 0, 'التحقق من تحديثات البرامج وإعادة تشغيل الجهاز وحذف غير المطلوب.'],
  [77, 1, 4, 'The ________ program is used to write texts, format them, and insert images.', 'يُستخدم برنامج ________ لكتابة النصوص وتنسيقها وإدراج الصور.', ['Google Chrome', 'Word Program', 'Windows', 'none of them'], 1, 'برنامج Word.'],
  [78, 1, 4, 'Slow downloads may be due to low ________ speed.', 'بطء التنزيل قد يكون بسبب انخفاض سرعة ________.', ['monitor', 'Internet', 'memory', 'keyboard'], 1, 'بطء سرعة الإنترنت.'],
  [79, 1, 6, 'A cell in column B and the third row is called ________.', 'الخلية في العمود B والصف الثالث تُسمى ________.', ['A3', '3B', 'B3', '5B'], 2, 'حرف العمود أولاً ثم رقم الصف: B3.'],
  [80, 1, 6, 'A cell in Excel can contain texts or ________.', 'الخلية في Excel يمكن أن تحتوي على نصوص أو ________.', ['numbers', 'equations', 'a and b', 'prizes'], 2, 'تحتوي على نصوص أو أرقام أو معادلات/صيغ.'],
  [81, 2, 1, 'Your name, address, date of birth, and password are called ________.', 'اسمك وعنوانك وتاريخ ميلادك وكلمة مرورك تُسمى ________.', ['personal identification information', 'backups', 'computer hackers', 'email'], 0, 'معلومات التعريف الشخصية (PII).'],
  [82, 2, 1, 'Passwords must be ________ for each website you register on.', 'يجب أن تكون كلمات المرور ________ لكل موقع.', ['similar', 'weak', 'easy', 'different'], 3, 'مختلفة وقوية لكل حساب.'],
  [83, 2, 1, '________ means making another copy of your work to keep it safe.', 'يعني ________ عمل نسخة أخرى من عملك لحفظه بأمان.', ['Copyright', 'Backup', 'Save', 'PII'], 1, 'النسخ الاحتياطي (Backup).'],
  [84, 2, 2, 'Smishing is the same thing as phishing, but it is sent by ________.', 'الـ Smishing مثل التصيد لكنه يُرسل عبر ________.', ['an email', 'a text message', 'Facebook', 'none of them'], 1, 'يُرسل برسالة نصية (Text message / SMS).'],
  [85, 2, 2, '________ tells you if one of your passwords has been stolen online.', 'يخبرك ________ إذا سُرقت إحدى كلمات مرورك عبر الإنترنت.', ['A password manager', 'MFA', 'PIN', 'A scam'], 0, 'مدير كلمات المرور (Password manager).'],
  [86, 2, 2, 'Passwords are reinforced and strengthened through ________.', 'تُعزز وتُقوى كلمات المرور من خلال ________.', ['phishing', 'multi-factor authentication', 'deleting programs', 'creating an account'], 1, 'المصادقة متعددة العوامل (MFA).'],
  [87, 2, 2, 'You can identify phishing messages by the presence of ________.', 'تتعرف على رسائل التصيد من خلال ________.', ['bad grammar', 'misspelling', 'requesting personal data', 'all of them'], 3, 'جميعها من علامات رسائل التصيد.'],
  [88, 2, 3, '________ are scam websites that offer you a prize that never comes.', '________ مواقع احتيالية تعرض جائزة وهمية لا تأتي أبداً.', ['Online shopping', 'Scarewares', 'Protocols', 'Sweepstakes'], 3, 'مواقع اليانصيب والجوائز الوهمية (Sweepstakes).'],
  [89, 2, 3, '________ can be a scam website that never sends you the correct items you bought.', '________ موقع احتيالي لا يرسل أبداً السلع الصحيحة التي اشتريتها.', ['Sweepstakes', 'Scareware', 'Online shopping', 'A hacker'], 2, 'مواقع التسوق الوهمية (Online shopping scams).'],
  [90, 2, 3, 'The URL (address of website) ends with the ________.', 'ينتهي الرابط URL بـ ________.', ['file path', 'protocol', 'resource name', 'hacker'], 0, 'مسار الملف (File path) هو الجزء الثالث والأخير من الرابط.'],
  [91, 2, 4, 'Copyright protects all the following, except ________.', 'تحمي حقوق النشر كل ما يلي ما عدا ________.', ['books', 'websites', 'images', 'discoveries'], 3, 'الاكتشافات والحقائق غير مشمولة بحقوق النشر.'],
  [92, 2, 4, 'Egyptian law gives freedom to use a creator\'s work ________ years after their death.', 'القانون المصري يجيز استخدام العمل بعد وفاة صاحبه بـ ________ عاماً.', ['20', '30', '40', '50'], 3, '50 عاماً بعد وفاة المؤلف.'],
  [93, 2, 5, '________ is considered one of the reliable sources.', 'يُعد ________ أحد المصادر الموثوقة.', ['Facebook', 'Application X (Twitter)', 'Data and information', 'EKB'], 3, 'بنك المعرفة المصري (EKB) مصدر موثوق.'],
  [94, 2, 5, '________ cannot be proven, but they can be debated.', '________ لا يمكن إثباتها ولكنها تقبل الجدل والنقاش.', ['Problems', 'Opinions', 'Facts', 'Limited spaces'], 1, 'الآراء (Opinions).'],
  [95, 2, 5, 'It\'s a good decision to use ________ source(s) in your research.', 'من الجيد استخدام ________ من المصادر في بحثك.', ['multiple', 'one', 'face', 'unreliable'], 0, 'استخدام مصادر متعددة موثوقة (Multiple sources).'],
  [96, 2, 6, '________ is a highlighted word or picture you click on to take you to another web page.', '________ كلمة أو صورة مميزة تنقر عليها لتنتقل لصفحة أخرى.', ['URL', 'A quote', 'A permalink', 'Home page'], 2, 'وفق مفتاح الإجابة الرسمي في كتاب Pony 2027 (صفحة 26).']
];

const RAW_GRADE5_TF: RawTf[] = [
  [1, 1, 4, 'Identifying the problem is the first step of solving problems.', 'تحديد المشكلة أول خطوة لحل المشكلات.', true, 'صحيح.'],
  [2, 1, 4, 'One solution to solve a slow computer is checking the Wi-Fi connection.', 'أحد حلول بطء الكمبيوتر هو فحص Wi-Fi.', false, 'خطأ: فحص Wi-Fi حل لبطء المتصفح وليس بطء الجهاز.'],
  [3, 1, 4, 'Studying proposed solutions is the second step of problem solving.', 'دراسة الحلول المقترحة الخطوة الثانية لحل المشكلات.', true, 'صحيح.'],
  [4, 1, 4, 'Checking Wi-Fi is a solution when the search engine is slow.', 'فحص Wi-Fi حل عندما يكون محرك البحث بطيئاً.', true, 'صحيح.'],
  [5, 1, 4, 'One possible solution when Internet is interrupted is changing the Ethernet wire.', 'تغيير كابل الإيثرنت أحد الحلول عند انقطاع الإنترنت.', true, 'صحيح.'],
  [6, 1, 4, 'If you cannot solve a problem, ask your teacher or a family member.', 'إذا لم تجد حلاً أخبر معلمك أو أسرتك.', true, 'صحيح.'],
  [7, 1, 5, 'The scanner is used to input images into the computer.', 'يُستخدم الماسح الضوئي لإدخال الصور إلى الكمبيوتر.', true, 'صحيح.'],
  [8, 1, 5, 'We use folders to organize files on a computer.', 'نستخدم المجلدات لتنظيم الملفات على الكمبيوتر.', true, 'صحيح.'],
  [9, 1, 5, 'Flash memory is one way to store information.', 'الفلاش ميموري إحدى طرق تخزين المعلومات.', true, 'صحيح.'],
  [10, 1, 5, 'Using files helps you organize your information.', 'استخدام الملفات يساعد في تنظيم معلوماتك.', true, 'صحيح.'],
  [11, 1, 5, 'Data and information are stored within files.', 'تُخزن البيانات والمعلومات داخل الملفات.', true, 'صحيح.'],
  [12, 1, 5, 'The main folder can contain one or more subfolders.', 'المجلد الرئيسي يمكن أن يضم مجلداً فرعياً أو أكثر.', true, 'صحيح.'],
  [13, 2, 1, 'Hackers use personal info (name, address, DOB) to break into your system.', 'يستخدم القراصنة بياناتك الشخصية لاختراق جهازك.', true, 'صحيح.'],
  [14, 2, 1, 'One way to keep PII secure is limiting personal info shared online.', 'تقليل مشاركة بياناتك الشخصية يحميها.', true, 'صحيح.'],
  [15, 2, 1, 'Hacking means using your email and password to send viruses to contacts.', 'الاختراق قد يشمل استخدام بريدك لإرسال فيروسات.', true, 'صحيح.'],
  [16, 2, 1, 'It is preferable to subscribe to websites that ask for lots of personal info.', 'يفضّل الاشتراك بمواقع تطلب الكثير من البيانات الشخصية.', false, 'خطأ: تجنب المواقع التي تطلب بيانات شخصية زائدة.'],
  [17, 2, 1, 'A hacker can use an adult\'s bank account number to steal their money.', 'يستطيع المخترق استخدام رقم الحساب البنكي لسرقة المال.', true, 'صحيح.'],
  [18, 2, 1, 'You must use weak passwords to keep your personal info secure.', 'يجب استخدام كلمات مرور ضعيفة لحماية بياناتك.', false, 'خطأ: يجب استخدام كلمات مرور قوية ومختلفة.'],
  [19, 2, 1, 'You can use flash memory to back up your files and save them.', 'يمكن استخدام الفلاش ميموري لعمل نسخة احتياطية.', true, 'صحيح.'],
  [20, 2, 1, 'Some apps and programs automatically make a backup of files.', 'بعض البرامج تقوم بنسخ احتياطي تلقائي للملفات.', true, 'صحيح.'],
  [21, 2, 1, 'You can use an external hard disk to back up your files.', 'يمكن استخدام قرص صلب خارجي للنسخ الاحتياطي.', true, 'صحيح.'],
  [22, 2, 1, 'Flash memory and hard disks are safer ways to save and copy files.', 'الفلاش والقرص الصلب طرق آمنة لحفظ ونسخ الملفات.', true, 'صحيح.'],
  [23, 2, 1, 'The external hard disk is an accessory used to store files safely.', 'القرص الصلب الخارجي ملحق لتخزين الملفات بأمان.', true, 'صحيح.'],
  [24, 2, 1, 'You must back up important files to prevent their loss on your device.', 'يجب نسخ الملفات المهمة احتياطياً لتجنب فقدها.', true, 'صحيح.'],
  [25, 2, 3, 'Scareware includes fake warnings about a problem in the computer.', 'تتضمن Scareware تحذيرات وهمية عن مشكلة بالكمبيوتر.', true, 'صحيح.'],
  [26, 2, 3, 'One online scam method is offering fake rewards or prizes.', 'إحدى طرق الاحتيال عرض جوائز ومكافآت وهمية.', true, 'صحيح.'],
  [27, 2, 3, 'Scam websites try to obtain your personal information.', 'تحاول مواقع الاحتيال سرقة بياناتك الشخصية.', true, 'صحيح.'],
  [28, 2, 3, 'To avoid phishing websites, search online to check their accuracy.', 'لتجنب مواقع التصيد ابحث عنها للتأكد من موثوقيتها.', true, 'صحيح.'],
  [29, 2, 3, 'To avoid scam websites, you must check the website\'s URL.', 'لتجنب الاحتيال يجب فحص رابط الموقع URL.', true, 'صحيح.'],
  [30, 2, 3, 'An accurate website contains spelling errors.', 'الموقع الموثوق يحتوي على أخطاء إملائية.', false, 'خطأ: المواقع الاحتيالية هي التي تحتوي أخطاء إملائية ونحوية.'],
  [31, 2, 2, 'Phishing is one way hackers get your password.', 'التصيد إحدى طرق سرقة كلمات المرور.', true, 'صحيح.'],
  [32, 2, 2, 'Password managers generate weak passwords.', 'مدير كلمات المرور ينشئ كلمات مرور ضعيفة.', false, 'خطأ: ينشئ كلمات مرور قوية وفريدة.'],
  [33, 2, 3, 'If you get a prize message, send your bank account details to receive it.', 'إذا جاءتك رسالة جائزة فأرسل رقم حسابك البنكي.', false, 'خطأ: هذه عملية احتيال (Sweepstakes scam).'],
  [34, 2, 2, 'Multi-factor authentication (MFA) offers only one way to identify yourself.', 'المصادقة متعددة العوامل توفر طريقة واحدة فقط.', false, 'خطأ: توفر طريقتين على الأقل.'],
  [35, 2, 2, 'In phishing, email is used.', 'في التصيد الاحتيالي يُستخدم البريد الإلكتروني.', true, 'صحيح.'],
  [36, 2, 2, 'One MFA method is accessing accounts from someone else\'s device.', 'إحدى طرق MFA الدخول من جهاز شخص آخر.', false, 'خطأ: هذا أمر غير آمن تماماً.'],
  [37, 2, 4, 'Copyright law protects both printed and digital content.', 'قانون حقوق النشر يحمي المحتوى المطبوع والرقمي.', true, 'صحيح.'],
  [38, 2, 4, 'When using copyrighted images, you must not credit the original link.', 'عند استخدام صور محمية لا تذكر رابطها الأصلي.', false, 'خطأ: يجب الاستئذان وتوثيق المصدر.'],
  [39, 2, 4, 'The international copyright symbol is C inside a circle (©).', 'رمز حقوق النشر الدولي هو ©.', true, 'صحيح.'],
  [40, 2, 4, 'Works classified as public domain and facts are protected by copyright.', 'الملك العام والحقائق محمية بحقوق النشر.', false, 'خطأ: مستثناة من حقوق النشر.'],
  [41, 2, 4, 'Creative Commons means the creator allows reusing their work anytime.', 'المشاع الإبداعي يعني إذن المبدع بإعادة استخدام عمله.', true, 'صحيح.'],
  [42, 2, 4, 'Copyright info for a website is usually at the bottom of the home page.', 'حقوق النشر تكون عادةً أسفل الصفحة الرئيسية للموقع.', true, 'صحيح.'],
  [43, 2, 3, 'To reach a website, we type the URL in the browser.', 'للوصول لموقع نكتب الـ URL في المتصفح.', true, 'صحيح.'],
  [44, 2, 5, 'The best way to find reliable sites is teacher-recommended ones like EKB.', 'أفضل طريقة للمصادر الموثوقة مواقع مثل بنك المعرفة المصري.', true, 'صحيح.'],
  [45, 2, 5, 'Opinions come from research and observation and can be proven.', 'الآراء تأتي من البحث والملاحظة ويمكن إثباتها.', false, 'خطأ: هذه هي الحقائق (Facts).'],
  [46, 2, 5, 'Use multiple sources in your research to know all important facts.', 'استخدم عدة مصادر موثوقة في بحثك.', true, 'صحيح.'],
  [47, 2, 5, 'Maps, tables, and charts are useful to get measurable facts.', 'الخرائط والجداول والرسوم تفيد في الحصول على حقائق قابلة للقياس.', true, 'صحيح.'],
  [48, 2, 5, 'Facts are based on someone\'s views and experiences.', 'الحقائق تعتمد على وجهات نظر وتجارب شخصية.', false, 'خطأ: هذه هي الآراء (Opinions).'],
  [49, 1, 2, 'The Internet and WWW are examples of closed networks.', 'الإنترنت و WWW أمثلة على الشبكات المغلقة.', false, 'خطأ: أمثلة على الشبكات المفتوحة (Open networks).'],
  [50, 1, 1, 'One terabyte equals 1,024 megabytes.', 'التيرابايت تساوي 1,024 ميجابايت.', false, 'خطأ: 1 تيرابايت = 1,024 جيجابايت (GB).'],
  [51, 1, 2, 'A LAN may consist of a computer connected to a printer.', 'قد تتكون شبكة LAN من كمبيوتر متصل بطابعة.', true, 'صحيح.'],
  [52, 1, 1, 'An external hard disk is faster than an HDD.', 'القرص الصلب الخارجي أسرع من HDD الداخلي.', true, 'صحيح.'],
  [53, 1, 2, 'The intranet is a public and open network.', 'الإنترانت شبكة عامة ومفتوحة.', false, 'خطأ: الإنترانت شبكة خاصة ومغلقة وأكثر أماناً.'],
  [54, 1, 3, 'A Bluetooth speaker is an example of the Internet of Things.', 'سماعة البلوتوث مثال على إنترنت الأشياء.', true, 'صحيح.'],
  [55, 1, 5, 'A webcam is an input device used to capture images and videos.', 'كاميرا الويب وحدة إدخال للصور والفيديو.', true, 'صحيح.'],
  [56, 1, 4, 'Outdated apps never affect your device.', 'التطبيقات القديمة لا تؤثر أبداً على جهازك.', false, 'خطأ: قد تبطئ الجهاز وتسبب ثغرات أمنية.'],
  [57, 1, 5, 'File management on a computer is limited to video only.', 'تنظيم الملفات يقتصر على الفيديو فقط.', false, 'خطأ: يشمل كل أنواع الملفات (صور، نصوص، صوت، فيديو).'],
  [58, 1, 6, 'Email is used to create tables and graphs.', 'البريد الإلكتروني يُستخدم لإنشاء الجداول والرسوم البيانية.', false, 'خطأ: برنامج Excel هو المخصص لذلك.'],
  [59, 1, 2, 'A LAN is a network that connects computers from all over the world.', 'شبكة LAN تربط أجهزة من كل أنحاء العالم.', false, 'خطأ: هذا تعريف الإنترنت.'],
  [60, 1, 4, 'Scientists use emails only to share research.', 'يستخدم العلماء البريد الإلكتروني فقط لمشاركة الأبحاث.', false, 'خطأ: يستخدمون أيضاً برامج Office ومؤتمرات الفيديو.'],
  [61, 2, 2, 'If you click a link of a phishing site, it can access your device.', 'النقر على رابط تصيد قد يسمح بالوصول لجهازك.', true, 'صحيح.'],
  [62, 1, 5, 'File management is supported by the operating system.', 'إدارة وتنظيم الملفات يدعمها نظام التشغيل.', true, 'صحيح.'],
  [63, 2, 2, 'A password manager helps create unique passwords.', 'مدير كلمات المرور يساعد في إنشاء كلمات فريدة.', true, 'صحيح.'],
  [64, 2, 2, 'A PIN means you provide at least two ways to identify yourself.', 'رمز PIN يعني تقديم طريقتين للتحقق.', false, 'خطأ: هذا تعريف MFA.'],
  [65, 2, 1, 'Strong passwords contain letters, numbers, and special signs.', 'كلمات المرور القوية تضم حروفاً وأرقاماً ورموزاً خاصة.', true, 'صحيح.'],
  [66, 2, 6, 'Research papers should be written in your own words.', 'يجب كتابة الأبحاث بأسلوبك الخاص.', true, 'صحيح.'],
  [67, 1, 6, 'In Excel, we can create a simple formula and a graph.', 'في Excel يمكن إنشاء صيغة بسيطة ورسم بياني.', true, 'صحيح.'],
  [68, 2, 3, 'All websites are scams.', 'جميع المواقع الإلكترونية احتيالية.', false, 'خطأ: توجد مواقع موثوقة كثيرة مثل EKB.'],
  [69, 2, 3, 'Scam shopping websites never send you the correct items you bought.', 'مواقع التسوق الوهمية لا ترسل السلع الصحيحة.', true, 'صحيح.'],
  [70, 2, 1, 'It is difficult to back up your photos to an external hard drive.', 'من الصعب نسخ صورك على هارد خارجي.', false, 'خطأ: بل هو سهل وآمن جداً.'],
  [71, 2, 1, 'An anti-virus program helps create a strong password.', 'مكافح الفيروسات ينشئ كلمة مرور قوية.', false, 'خطأ: هذا دور مدير كلمات المرور.'],
  [72, 2, 1, 'To keep your data safe, update your devices regularly.', 'لحماية بياناتك حدّث أجهزتك بانتظام.', true, 'صحيح.'],
  [73, 2, 3, 'You should be careful when you visit new websites.', 'يجب الحذر عند زيارة مواقع جديدة.', true, 'صحيح.'],
  [74, 2, 1, 'Your personal information includes your name and password.', 'تتضمن بياناتك الشخصية اسمك وكلمة مرورك.', true, 'صحيح.'],
  [75, 2, 6, 'Paraphrasing means using your own style to explain the writer\'s idea.', 'إعادة الصياغة تعني شرح فكرة الكاتب بأسلوبك.', true, 'صحيح.'],
  [76, 2, 6, 'At the beginning of a research report, sources are listed on Works Cited.', 'توضع المصادر في بداية البحث.', false, 'خطأ: توضع في نهاية البحث.'],
  [77, 2, 6, 'Changing vocabulary, order of ideas, and sentence structure is paraphrasing.', 'تغيير المفردات وترتيب الأفكار وبنية الجملة يُعد إعادة صياغة.', true, 'صحيح.'],
  [78, 2, 6, 'When using a quote, state its source and reason for using it.', 'عند الاقتباس اذكر المصدر وسبب الاستخدام.', true, 'صحيح.'],
  [79, 2, 6, 'When citing YouTube, the author is the person who uploaded the video.', 'عند توثيق YouTube المؤلف هو مَن رفع الفيديو.', true, 'صحيح.'],
  [80, 1, 1, 'The Ethernet is more stable and faster than Wi-Fi.', 'الإيثرنت أسرع وأكثر ثباتاً من Wi-Fi.', true, 'صحيح.'],
  [81, 1, 1, 'To solve lack of space, you must shut down your computer.', 'لحل مشكلة المساحة يجب إغلاق الكمبيوتر.', false, 'خطأ: ننقل الملفات لهارد خارجي أو نحذف غير الضروري.'],
  [82, 1, 1, 'It is possible to connect to the Internet without an Ethernet cable.', 'يمكن الاتصال بالإنترنت بدون كابل إيثرنت.', true, 'صحيح (عبر Wi-Fi).'],
  [83, 1, 1, '1 gigabyte (GB) = 1,024 bytes.', '1 جيجابايت = 1,024 بايت.', false, 'خطأ: 1 GB = 1,024 MB.'],
  [84, 1, 4, 'If the Internet is not working, you can contact customer service.', 'عند انقطاع الإنترنت يمكنك الاتصال بخدمة العملاء (ISP).', true, 'صحيح.'],
  [85, 1, 2, 'The ISP is made up of web pages that people can navigate.', 'يتكون الـ ISP من صفحات ويب يتصفحها الناس.', false, 'خطأ: هذا تعريف WWW، أما ISP فمزود خدمة الإنترنت.'],
  [86, 1, 2, 'WWW is a short form for the World Wide Web.', 'WWW اختصار للشبكة العنكبوتية العالمية.', true, 'صحيح.'],
  [87, 1, 3, 'Bluetooth is a short distance wireless technology.', 'البلوتوث تقنية لاسلكية قصيرة المدى.', true, 'صحيح.'],
  [88, 1, 6, 'PowerPoint is a Microsoft program for making presentations.', 'PowerPoint برنامج لإنشاء العروض التقديمية.', true, 'صحيح.'],
  [89, 2, 4, 'Using copyrighted content never requires permission.', 'استخدام محتوى محمي لا يتطلب إذناً أبداً.', false, 'خطأ: يتطلب الاستئذان وتوثيق المصدر.'],
  [90, 2, 1, 'You should limit the personal information you share online.', 'يجب تقليل مشاركة البيانات الشخصية عبر الإنترنت.', true, 'صحيح.'],
  [91, 2, 1, 'There is only one way to back up data using a flash memory.', 'لا توجد إلا طريقة واحدة للنسخ الاحتياطي وهي الفلاش ميموري.', false, 'خطأ: يوجد أيضاً الهارد الخارجي والنسخ التلقائي.'],
  [92, 2, 1, 'To protect our devices, we must download games programs.', 'لحماية أجهزتنا يجب تحميل الألعاب.', false, 'خطأ: نحمل برامج مكافحة الفيروسات والتحديثات.'],
  [93, 2, 6, 'For each source, add the URL and author\'s name at the top of your notes.', 'أضف الرابط واسم المؤلف أعلى ملاحظاتك لكل مصدر.', true, 'صحيح.'],
  [94, 2, 2, 'Phishing messages are free from grammar errors.', 'رسائل التصيد خالية من الأخطاء النحوية.', false, 'خطأ: غالباً تحتوي أخطاء إملائية ونحوية.'],
  [95, 2, 3, 'Government websites are examples of fraudulent websites.', 'المواقع الحكومية أمثلة على المواقع الاحتيالية.', false, 'خطأ: المواقع الحكومية مواقع موثوقة.'],
  [96, 2, 3, 'Sweepstakes are websites that tell you your computer has a problem to download a fix.', 'مواقع Sweepstakes تخبرك بوجود مشكلة بالكمبيوتر لتحميل برنامج.', false, 'خطأ: هذا تعريف Scareware وليس Sweepstakes.']
];

export const GRADE5_ICT_QUESTIONS: RevisionQuestion[] = [
  ...RAW_GRADE5_MCQ.map(
    ([sourceNo, unit, lesson, text, textAr, options, correctIdx, explanationAr, thinkingSeconds = 6]): RevisionQuestion => ({
      id: `g5-mcq-${sourceNo}`,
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
  ...RAW_GRADE5_TF.map(
    ([sourceNo, unit, lesson, text, textAr, isTrue, explanationAr, thinkingSeconds = 5]): RevisionQuestion => ({
      id: `g5-tf-${sourceNo}`,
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

// Build 10 Balanced Interactive Models (19–20 questions each covering all 192 questions!)
export const GRADE5_ICT_FINAL_MODELS: RevisionExamModel[] = Array.from({ length: 10 }, (_, idx) => {
  const modelNumber = idx + 1;
  const mcqs = GRADE5_ICT_QUESTIONS.filter((q) => q.type === 'mcq').filter((_, i) => i % 10 === idx);
  const tfs = GRADE5_ICT_QUESTIONS.filter((q) => q.type === 'true_false').filter((_, i) => i % 10 === idx);
  const modelQuestions = [...mcqs, ...tfs];
  return {
    id: `ict-g5-t1-model-${modelNumber}`,
    modelNumber,
    title: `ICT Grade 5 Term 1 - Model ${modelNumber}`,
    titleAr: `نموذج ${modelNumber} — المراجعة النهائية ICT الصف الخامس الابتدائي (PONY 2027)`,
    description: `نموذج اختبار تفاعلي رسمي (${modelQuestions.length} سؤال: ${mcqs.length} اختياري + ${tfs.length} صح وخطأ) معتمد من نموذج إجابة Pony 2027 مع ترجمة فورية بالتمرير بدون إنترنت.`,
    gradeKey: 'grade5',
    gradeLabel: 'الصف الخامس الابتدائي',
    subject: 'ICT',
    durationMinutes: 20,
    questions: modelQuestions
  };
});

const GRADE5_LESSON_TITLES: Record<number, { unit: number; titleEn: string; titleAr: string }> = {
  1: { unit: 1, titleEn: 'Accessories & Data Units', titleAr: 'ملحقات الكمبيوتر ووحدات القياس' },
  2: { unit: 1, titleEn: 'Computer Networks', titleAr: 'شبكات الكمبيوتر' },
  3: { unit: 1, titleEn: 'IoT & Accessibility', titleAr: 'إنترنت الأشياء وذوي الهمم' },
  4: { unit: 1, titleEn: '5 Problem-Solving Steps', titleAr: 'خطوات حل المشكلات الخمس' },
  5: { unit: 1, titleEn: 'Managing Digital Files', titleAr: 'إدارة وتنظيم الملفات' },
  6: { unit: 1, titleEn: 'Intranet & Excel Formulas', titleAr: 'الإنترانت وصيغ Excel' },
  7: { unit: 2, titleEn: 'Protecting Data & Backups', titleAr: 'حماية البيانات والنسخ الاحتياطي' },
  8: { unit: 2, titleEn: 'Phishing, Smishing & MFA', titleAr: 'التصيد والمصادقة متعددة العوامل' },
  9: { unit: 2, titleEn: 'Scam Websites & URLs', titleAr: 'المواقع الاحتيالية وأجزاء الرابط' },
  10: { unit: 2, titleEn: 'Copyright & Creative Commons', titleAr: 'حقوق النشر والمشاع الإبداعي' },
  11: { unit: 2, titleEn: 'Preventive Security & Facts', titleAr: 'الأمن الوقائي والحقائق والآراء' },
  12: { unit: 2, titleEn: 'Paraphrasing & Citations', titleAr: 'إعادة الصياغة وتوثيق المصادر' }
};

function buildGrade5Unit(unitNumber: 1 | 2): RevisionUnit {
  const lessonNums = [1, 2, 3, 4, 5, 6];
  const lessons: RevisionLesson[] = lessonNums.map((lessonNumber) => {
    const key = unitNumber === 1 ? lessonNumber : lessonNumber + 6;
    const meta = GRADE5_LESSON_TITLES[key];
    const slides = GRADE5_ICT_SLIDES.filter((s) => s.unitNumber === unitNumber && s.lessonNumber === lessonNumber);
    const questions = GRADE5_ICT_QUESTIONS.filter((q) => q.unit === unitNumber && q.lesson === lessonNumber);
    return {
      id: `g5-u${unitNumber}-l${lessonNumber}`,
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
    id: `g5-unit-${unitNumber}`,
    titleEn: unitNumber === 1 ? 'Unit 1: The Role of Technology in Our Lives' : 'Unit 2: Digital Safety and Security Precautions',
    titleAr: unitNumber === 1 ? 'المحاضرة 1 — الوحدة الأولى: دور التكنولوجيا في حياتنا (6 دروس)' : 'المحاضرة 2 — الوحدة الثانية: احتياطات السلامة والأمان الرقمي (6 دروس)',
    lectureLabelAr: unitNumber === 1 ? 'المحاضرة الأولى (الوحدة 1 — 6 دروس)' : 'المحاضرة الثانية (الوحدة 2 — 6 دروس)',
    lessons,
    allSlides: lessons.flatMap((l) => l.slides)
  };
}

export const GRADE5_ICT_REVISION_PACK: RevisionPack = {
  id: 'ict-grade5-term1-final-revision',
  gradeKey: 'grade5',
  gradeLabel: 'الصف الخامس الابتدائي',
  termLabel: 'الترم الأول',
  subject: 'ICT',
  title: 'ICT Grade 5 — First Term Final Revision (PONY 2027)',
  titleAr: 'المراجعة النهائية — الصف الخامس الابتدائي ICT (PONY 2027)',
  sourcePdfUrl: GRADE5_ICT_SOURCE_PDF_URL,
  units: [buildGrade5Unit(1), buildGrade5Unit(2)],
  allQuestions: GRADE5_ICT_QUESTIONS,
  models: GRADE5_ICT_FINAL_MODELS
};
