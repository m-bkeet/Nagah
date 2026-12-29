import type {
  RevisionSlide,
  RevisionQuestion,
  RevisionLesson,
  RevisionUnit,
  RevisionExamModel,
  RevisionPack
} from './grade6IctFinalRevision';

export const PREP1_ICT_SOURCE_PDF_URL = '/assets/aistudio/ict_prep_1__Final_Revision_6143fef8.pdf';

// ============================================================================
// VISUAL SUMMARY SLIDES — PREP 1 ICT TERM 1 (9 LESSONS SPLIT INTO 2 LECTURES)
// Lecture 1 (Part 1): Lessons 1–5 | Lecture 2 (Part 2): Lessons 6–9
// 1–2 crisp visual slides per lesson covering 100% of PDF Pages 2–14
// ============================================================================
export const PREP1_ICT_SLIDES: RevisionSlide[] = [
  // ---------- PART 1, LESSON 1 (Green Technology) ----------
  {
    id: 'p1-l1-s1',
    unitNumber: 1,
    lessonNumber: 1,
    slideIndexInLesson: 1,
    titleEn: 'Green Technology & Renewable Energy',
    titleAr: 'التكنولوجيا الخضراء ومصادر الطاقة المتجددة',
    subtitle: 'Prep 1 · Lesson 1 (Part 1)',
    themeColor: '#059669',
    keyTakeawayAr: 'التكنولوجيا الخضراء (المستدامة / النظيفة) تحمي البيئة وترشّد الموارد مثل السيارات الكهربائية ومصادر الطاقة المتجددة الخمسة.',
    radialHub: {
      centerEn: '5 Renewable\nEnergy Fields',
      centerAr: 'الطاقة المتجددة',
      nodes: [
        { title: 'Solar Energy', subtitle: 'Sunlight -> Solar panels', color: '#f59e0b' },
        { title: 'Wind Power', subtitle: 'Wind -> Turbines', color: '#0284c7' },
        { title: 'Hydropower', subtitle: 'Water movement -> Dams', color: '#2563eb' },
        { title: 'Geothermal', subtitle: 'Earth’s internal heat', color: '#dc2626' },
        { title: 'Bioenergy', subtitle: 'Soybeans & corn (organic)', color: '#16a34a' }
      ]
    },
    sections: [
      {
        heading: 'Definition & Electric Vehicles in Egypt',
        headingAr: 'التعريف والسيارات الكهربائية',
        accent: 'emerald',
        bullets: [
          'Green Technology (Sustainable / Clean Tech): Tools that protect the environment & optimize natural resources.',
          'Electric Vehicles Aim: Reduce harmful emissions & fuel consumption.',
          'Operation: Use rechargeable batteries & charging stations.'
        ]
      },
      {
        heading: 'Energy Consumption Rationalization',
        headingAr: 'ترشيد استهلاك الطاقة',
        accent: 'sky',
        bullets: [
          'Green Buildings: Eco-friendly materials, better ventilation & insulation.',
          'Energy-Efficient Appliances: High-efficiency computers & devices.',
          'Smart Transportation: Electric vehicles to boost energy efficiency.'
        ]
      }
    ]
  },
  {
    id: 'p1-l1-s2',
    unitNumber: 1,
    lessonNumber: 1,
    slideIndexInLesson: 2,
    titleEn: 'Recycling, Water Treatment & Smart Sensors',
    titleAr: 'إعادة التدوير ومعالجة المياه والمستشعرات الذكية',
    subtitle: 'Prep 1 · Lesson 1 (Part 2)',
    themeColor: '#047857',
    keyTakeawayAr: 'المستشعرات ترشّد الماء والكهرباء وتنظم الحرارة والإضاءة وتكتشف دخان الحرائق، والسماد العضوي (Compost) ينتج من المخلفات العضوية.',
    radialHub: {
      centerEn: 'Benefits &\nSmart Sensors',
      centerAr: 'الفوائد والمستشعرات',
      nodes: [
        { title: 'Less CO2 & Warming', subtitle: 'Environmental preservation', color: '#059669' },
        { title: 'Body Sensors', subtitle: 'Stop water taps automatically', color: '#0284c7' },
        { title: 'Photovoltaic Panels', subtitle: 'Convert sunlight to electricity', color: '#d97706' },
        { title: 'Temperature Control', subtitle: 'Smart thermal regulation', color: '#ea580c' },
        { title: 'Lighting Control', subtitle: 'Auto energy-saving lights', color: '#7c3aed' },
        { title: 'Fire Smoke Detection', subtitle: 'Instant safety warning', color: '#e11d48' }
      ]
    },
    sections: [
      {
        heading: 'Field 3: Waste Recycling',
        headingAr: 'إعادة تدوير المخلفات',
        accent: 'amber',
        bullets: [
          'Material Recycling: Turn paper, plastic & metals into new products.',
          'Organic Waste -> Compost: Enhances soil fertility naturally.',
          'Waste Reduction: Reusing and repairing products instead of throwing them away.'
        ]
      },
      {
        heading: 'Field 4: Water Treatment',
        headingAr: 'معالجة وترشيد المياه',
        accent: 'indigo',
        bullets: [
          'Purification: Cleaning contaminated water to be reused or drunk.',
          'Efficient Irrigation: Smart systems like drip irrigation.',
          'Water-Saving Devices: Repairing water leaks & installing tap sensors.'
        ]
      }
    ]
  },

  // ---------- PART 1, LESSON 2 (Digital Transformation) ----------
  {
    id: 'p1-l2-s1',
    unitNumber: 1,
    lessonNumber: 2,
    slideIndexInLesson: 1,
    titleEn: 'Digital Transformation: Concept, Benefits & Tools',
    titleAr: 'التحول الرقمي: المفهوم والفوائد والأدوات',
    subtitle: 'Prep 1 · Lesson 2 (Part 1)',
    themeColor: '#2563eb',
    keyTakeawayAr: 'التحول الرقمي يدمج التكنولوجيا في كل الأعمال: منصة مصر الرقمية، الدفع الإلكتروني (ميزة وإنستاباي)، وZoom/Google Meet، ويتطلب بريداً إلكترونياً.',
    radialHub: {
      centerEn: '8 Benefits of\nDigital\nTransformation',
      centerAr: 'أهمية وفوائد التحول الرقمي',
      nodes: [
        { title: 'Efficiency & Productivity', color: '#2563eb' },
        { title: 'Quality Enhancement', color: '#0891b2' },
        { title: 'Sales & Revenues', color: '#059669' },
        { title: 'Innovation & Creativity', color: '#7c3aed' },
        { title: 'Competitiveness', color: '#db2777' },
        { title: 'Better Decisions', color: '#ea580c' },
        { title: 'Less Energy & Resources', color: '#16a34a' },
        { title: 'New Job Opportunities', color: '#d97706' }
      ]
    },
    sections: [
      {
        heading: 'Core Definition',
        headingAr: 'التعريف والمشروع القومي',
        accent: 'indigo',
        bullets: [
          'Digital Transformation: Combining digital technology into all business aspects to boost efficiency, lower costs & innovate.',
          'National Project: Links all government agencies so citizens get services online.'
        ]
      },
      {
        heading: 'Tools Used in Digital Transformation',
        headingAr: 'أدوات التحول الرقمي',
        accent: 'sky',
        bullets: [
          'Work-flow Management: "Digital Egypt" platform (PC & mobile).',
          'Electronic Payment: Meeza cards & InstaPay app (Central Bank of Egypt).',
          'Communication: Zoom & Google Meet + E-learning, AI, Cloud & Cybersecurity.',
          'Important Note: An Email Address is required to access any digital service.'
        ]
      }
    ]
  },
  {
    id: 'p1-l2-s2',
    unitNumber: 1,
    lessonNumber: 2,
    slideIndexInLesson: 2,
    titleEn: 'Integrating Green Tech & Digital Transformation',
    titleAr: 'التكامل بين التكنولوجيا الخضراء والتحول الرقمي',
    subtitle: 'Prep 1 · Lesson 2 (Part 2)',
    themeColor: '#0891b2',
    keyTakeawayAr: 'الأهداف المشتركة: كفاءة الموارد + تقليل الانبعاثات + الاستدامة. وتطبيقات التكامل الخمسة تشمل الشبكات الذكية والزراعة الدقيقة والمدن الذكية.',
    radialHub: {
      centerEn: '5 Integration\nApplications',
      centerAr: 'تطبيقات التكامل',
      nodes: [
        { title: 'Smart Energy Grids', subtitle: 'Optimize electricity flow', color: '#f59e0b' },
        { title: 'Precision Farming', subtitle: 'Smart agriculture', color: '#16a34a' },
        { title: 'Smart Buildings', subtitle: 'Eco-efficient automation', color: '#0284c7' },
        { title: 'Smart Transportation', subtitle: 'Electric & clean transit', color: '#7c3aed' },
        { title: 'Smart Cities', subtitle: 'Connected sustainable cities', color: '#e11d48' }
      ]
    },
    sections: [
      {
        heading: '3 Common Goals',
        headingAr: 'الأهداف المشتركة الثلاثة',
        accent: 'emerald',
        bullets: [
          '1. Enhancing resource utilization efficiency.',
          '2. Reducing harmful emissions.',
          '3. Supporting environmental sustainability.'
        ]
      },
      {
        heading: '4 Key Benefits of Integration',
        headingAr: 'فوائد التكامل الأربع',
        accent: 'violet',
        bullets: [
          '1. Speeding up digital transformation.',
          '2. Enhancing the efficiency of green technology.',
          '3. Creating new employment opportunities.',
          '4. Improving the overall quality of life.'
        ]
      }
    ]
  },

  // ---------- PART 1, LESSON 3 (Operating Systems) ----------
  {
    id: 'p1-l3-s1',
    unitNumber: 1,
    lessonNumber: 3,
    slideIndexInLesson: 1,
    titleEn: 'Operating Systems Across Modern Devices',
    titleAr: 'أنظمة التشغيل عبر الأجهزة الحديثة',
    subtitle: 'Prep 1 · Lesson 3 (Part 1)',
    themeColor: '#4f46e5',
    keyTakeawayAr: 'نظام التشغيل هو الواجهة بين المستخدم والأجهزة والبرامج، ولكل فئة أجهزة نظام تشغيل مناسب (حواسيب، هواتف، خوادم، تلفزيونات، سيارات، ماكينات ATM).',
    sections: [
      {
        heading: 'Definition & Core Functions',
        headingAr: 'التعريف والوظائف الأساسية',
        accent: 'indigo',
        bullets: [
          'Interface between user, hardware, and software; manages hardware, memory, file system, runs software, and provides security.'
        ]
      }
    ],
    table: {
      headers: ['Device Category', 'Operating Systems / Role'],
      rows: [
        ['Personal Computers (PCs)', 'Microsoft Windows, macOS, Linux distributions'],
        ['Mobile Devices', 'Google Android, Apple iOS'],
        ['Servers', 'Linux distributions, Microsoft Windows Server'],
        ['Gaming Consoles', 'Exclusive OS for PlayStation, Xbox, Nintendo Switch'],
        ['Smart TVs & Wearables', 'Android TV, Tizen, webOS · Smartwatches & Fitness trackers'],
        ['Network & Automotive', 'Routers/Switches (management & security) · Cars (infotainment & navigation)'],
        ['Embedded Systems', 'ATMs & Point of Sale (POS) electronic payment terminals']
      ]
    }
  },
  {
    id: 'p1-l3-s2',
    unitNumber: 1,
    lessonNumber: 3,
    slideIndexInLesson: 2,
    titleEn: 'Industrial Control Systems (ICS) & Desktop Screen',
    titleAr: 'أنظمة التحكم الصناعي وشاشة بدء التشغيل (Desktop)',
    subtitle: 'Prep 1 · Lesson 3 (Part 2)',
    themeColor: '#7c3aed',
    keyTakeawayAr: 'شاشة بدء التشغيل تضم الأيقونات والأشرطة وتختلف حسب نوع وإصدار نظام التشغيل، وأنظمة ICS تتحكم وتراقب العمليات الصناعية وتضمن السلامة.',
    sections: [
      {
        heading: 'Industrial Control Systems (ICS)',
        headingAr: 'أنظمة التحكم الصناعي (ICS)',
        accent: 'rose',
        bullets: [
          'Functions: Control & monitor industrial processes, increase productivity, improve product quality, ensure health & operational safety.',
          'Sectors: Energy, transportation, food production, petrochemicals, electronics, and medical industries.'
        ]
      },
      {
        heading: 'OS Startup Screen (Desktop)',
        headingAr: 'شاشة بدء التشغيل (سطح المكتب)',
        accent: 'sky',
        bullets: [
          'Icons: Symbols representing software and system settings arranged on a background image or color.',
          'Bars: Contain icons for installed software and system settings (date, time, sound, network).',
          'Note: Startup screens vary across different operating systems and versions (NOT identical).'
        ]
      }
    ]
  },

  // ---------- PART 1, LESSON 4 (Installing & Removing Software & Peripherals) ----------
  {
    id: 'p1-l4-s1',
    unitNumber: 1,
    lessonNumber: 4,
    slideIndexInLesson: 1,
    titleEn: 'Installing & Uninstalling Software',
    titleAr: 'تثبيت وإزالة البرامج من الكمبيوتر',
    subtitle: 'Prep 1 · Lesson 4 (Part 1)',
    themeColor: '#ea580c',
    keyTakeawayAr: 'الملف المضغوط يُفك ضغطه (Unzip) قبل تشغيل SETUP.EXE، وإزالة البرامج غير المستخدمة توفّر المساحة وتحسّن الأداء عبر Control Panel.',
    sections: [
      {
        heading: '3 Ways to Install Software',
        headingAr: 'طرق تثبيت البرامج',
        accent: 'amber',
        bullets: [
          'From CD/DVD: Insert disc -> AutoPlay appears -> Click Run SETUP.EXE -> Follow instructions.',
          'Internet-Downloaded File: Open via "This PC" -> Double-click installer (if compressed, unzip first!).',
          'From Compressed File: Extract compressed files -> Double-click installation file -> Follow instructions.'
        ]
      },
      {
        heading: 'Removing / Uninstalling Software',
        headingAr: 'إزالة البرامج وفوائدها',
        accent: 'rose',
        bullets: [
          'Deletes all program-related files from the device -> saves disk space and improves performance.',
          'Method 1: Use the program’s own Uninstallation Command.',
          'Method 2: Control Panel -> Uninstall a program -> Select program -> Click Uninstall.'
        ]
      }
    ]
  },
  {
    id: 'p1-l4-s2',
    unitNumber: 1,
    lessonNumber: 4,
    slideIndexInLesson: 2,
    titleEn: 'Hardware Setup, Plug & Play & Printers',
    titleAr: 'إعداد الأجهزة والتوصيل والتشغيل (Plug & Play) والطابعات',
    subtitle: 'Prep 1 · Lesson 4 (Part 2)',
    themeColor: '#d97706',
    keyTakeawayAr: 'Plug & Play يثبّت التعريف تلقائياً، وإن لم يتوفر يشغّل معالج (Wizard). الطابعات القديمة تستخدم منفذ LPT1 والحديثة تستخدم USB.',
    sections: [
      {
        heading: 'Plug and Play Device Installation',
        headingAr: 'ميزة التوصيل والتشغيل التلقائي',
        accent: 'emerald',
        bullets: [
          'Modern OS includes a built-in list of drivers for many peripherals.',
          'If OS includes the driver -> installs automatically. If NOT -> runs a Wizard program to find it.'
        ]
      },
      {
        heading: 'Installing Local vs Non-Plug-and-Play Printer',
        headingAr: 'تثبيت الطابعة التلقائية وغير التلقائية',
        accent: 'sky',
        bullets: [
          'Local Plug & Play Printer: Installed automatically when plugged into USB.',
          'Non-Plug & Play Printer: Control Panel -> Hardware and Sound -> Devices and Printers -> Add a printer -> Choose Port (LPT1 older / USB modern) -> Have Disk / Windows Update -> Name printer -> Print a Test Page.'
        ]
      }
    ]
  },

  // ---------- PART 1, LESSON 5 (Electronic Mail) ----------
  {
    id: 'p1-l5-s1',
    unitNumber: 1,
    lessonNumber: 5,
    slideIndexInLesson: 1,
    titleEn: 'Electronic Mail (Email) & Google Account',
    titleAr: 'البريد الإلكتروني (Email) وحساب جوجل',
    subtitle: 'Prep 1 · Lesson 5',
    themeColor: '#e11d48',
    keyTakeawayAr: 'البريد الإلكتروني أداة تواصل غير مباشر وحوسبة سحابية، يتكوّن من 3 أجزاء (Username + @ + Domain name)، وتسجيل الخروج يكون من أيقونة الصورة الشخصية.',
    sections: [
      {
        heading: 'Definition, 3 Components & Providers',
        headingAr: 'التعريف والمكونات ومقدمو الخدمة',
        accent: 'rose',
        bullets: [
          'Digital indirect communication & cloud computing tool to send/receive messages, files & images over the Internet.',
          '3 Components: (1) Unique Username + (2) @ Symbol (separator) + (3) Domain name (email server).',
          'Providers: Gmail, Yahoo Mail, Hotmail/Outlook.'
        ]
      },
      {
        heading: 'Advantages, Drawbacks & Gmail Usage',
        headingAr: 'المميزات والعيوب واستخدام Gmail',
        accent: 'indigo',
        bullets: [
          'Advantages: Speed, Ease, Free cost in most cases, Diversity, Reliability, Digital services (can send to multiple people!).',
          'Drawbacks: Hacking, Spam messages, Fraud, Viruses, Privacy risks.',
          'Google Account (username + password) unlocks Gmail, Meet, Docs, Drive, YouTube. Language: Settings -> General tab. Sign out: Profile picture -> Sign out.'
        ]
      }
    ]
  },

  // ---------- PART 2, LESSON 6 (Cloud Computing) ----------
  {
    id: 'p1-l6-s1',
    unitNumber: 2,
    lessonNumber: 6,
    slideIndexInLesson: 1,
    titleEn: 'Cloud Computing: Concept, Benefits & Providers',
    titleAr: 'الحوسبة السحابية: المفهوم والفوائد ومقدمو الخدمة',
    subtitle: 'Prep 1 · Lesson 6 (Part 1)',
    themeColor: '#0284c7',
    keyTakeawayAr: 'الحوسبة السحابية توفّر تخزيناً وبرامج ومشاركة عبر الإنترنت دون أجهزة عالية المواصفات أو شراء تراخيص، وأشهر مقدميها AWS وAzure وGCP.',
    radialHub: {
      centerEn: 'Cloud\nBenefits &\nProviders',
      centerAr: 'الفوائد والمزودون',
      nodes: [
        { title: 'Ease of Access', subtitle: 'No high-spec hardware', color: '#0284c7' },
        { title: 'Service Availability', subtitle: 'Anytime & anywhere', color: '#2563eb' },
        { title: 'Lower Costs', subtitle: 'No software licenses', color: '#059669' },
        { title: 'Resource Sharing', subtitle: 'Share digital files', color: '#7c3aed' },
        { title: 'Amazon AWS', subtitle: 'Cloud Provider #1', color: '#ea580c' },
        { title: 'Microsoft Azure', subtitle: 'Cloud Provider #2', color: '#0891b2' },
        { title: 'Google Cloud (GCP)', subtitle: 'Cloud Provider #3', color: '#dc2626' }
      ]
    },
    sections: [
      {
        heading: 'Core Definition & 3 Services',
        headingAr: 'المفهوم والخدمات الثلاث',
        accent: 'sky',
        bullets: [
          'Cloud Storage: Storing files & folders online safely.',
          'Software Service: Using apps directly over the Internet.',
          'Resource Sharing: Sharing & exchanging files easily.'
        ]
      },
      {
        heading: '4 Requirements to Access Cloud Services',
        headingAr: 'المتطلبات الأربعة',
        accent: 'emerald',
        bullets: [
          '1. A computer or mobile phone.',
          '2. An Internet browser or application.',
          '3. An active Internet connection.',
          '4. An account with a Cloud Service Provider.'
        ]
      }
    ]
  },
  {
    id: 'p1-l6-s2',
    unitNumber: 2,
    lessonNumber: 6,
    slideIndexInLesson: 2,
    titleEn: 'Daily Life Uses & 6 Cloud Data Processing Steps',
    titleAr: 'مجالات الاستخدام اليومي وخطوات معالجة البيانات سحابياً',
    subtitle: 'Prep 1 · Lesson 6 (Part 2)',
    themeColor: '#0369a1',
    keyTakeawayAr: 'المعالجة والتخزين تتم داخل مراكز بيانات سحابية عبر 6 خطوات: جمع -> نقل -> معالجة -> تخزين -> إدارة -> وصول.',
    radialHub: {
      centerEn: '6 Cloud Data\nProcessing\nStages',
      centerAr: 'مراحل معالجة البيانات',
      nodes: [
        { title: '1. Data Collection', color: '#0284c7' },
        { title: '2. Data Transfer', subtitle: 'To cloud data centers', color: '#2563eb' },
        { title: '3. Data Processing', color: '#7c3aed' },
        { title: '4. Data Storage', color: '#059669' },
        { title: '5. Data Management', color: '#d97706' },
        { title: '6. Data Access', subtitle: 'From any device', color: '#e11d48' }
      ]
    },
    sections: [
      {
        heading: '6 Daily Life Areas of Cloud Computing',
        headingAr: 'مجالات الاستخدام اليومي',
        accent: 'indigo',
        bullets: [
          'Communication: Gmail, Outlook, Facebook, WhatsApp, Telegram.',
          'Cloud Storage: Google Drive, OneDrive & Cloud Data Backup.',
          'Projects: Google Docs/Sheets, Word/Excel Online.',
          'Education: Ministry Platform, Google Classroom, MS Teams.',
          'Entertainment: YouTube, cloud games & music services.',
          'Other Areas: Online shopping, Online banking & Healthcare records.'
        ]
      }
    ]
  },

  // ---------- PART 2, LESSON 7 (Google Meet) ----------
  {
    id: 'p1-l7-s1',
    unitNumber: 2,
    lessonNumber: 7,
    slideIndexInLesson: 1,
    titleEn: 'Google Meet & Managing Collaborative Projects',
    titleAr: 'جوجل ميت (Google Meet) وإدارة مشروعك عن بُعد',
    subtitle: 'Prep 1 · Lesson 7',
    themeColor: '#16a34a',
    keyTakeawayAr: 'Google Meet أداة تواصل مباشر لاجتماعات الفيديو ومشاركة الشاشة (الشاشة كاملة أو نافذة أو تبويب)، وتحتاج حساب جوجل.',
    sections: [
      {
        heading: 'Access & Creating Meetings',
        headingAr: 'الدخول وإنشاء الاجتماعات',
        accent: 'emerald',
        bullets: [
          'Direct video conferencing & real-time collaboration service by Google (requires a Google Account).',
          'Access: PC via https://meet.google.com · Mobile via Google Play Store.',
          'Instant Meeting: New meeting -> Start an instant meeting. Scheduled (e.g., next week): Create a meeting for a later time.',
          'Joining: Click meeting link & wait for organizer approval (do NOT share link without owner permission).'
        ]
      },
      {
        heading: 'Meeting Etiquette & Screen Sharing',
        headingAr: 'آداب الاجتماع ومشاركة الشاشة',
        accent: 'sky',
        bullets: [
          'Mute microphone when not speaking · Click Raise Hand to ask permission to speak · Use In-call messages for chat.',
          'Share Screen: Choose Entire Screen, Window, or Tab -> Click "Stop presenting" when finished.'
        ]
      }
    ]
  },

  // ---------- PART 2, LESSON 8 (Database Design) ----------
  {
    id: 'p1-l8-s1',
    unitNumber: 2,
    lessonNumber: 8,
    slideIndexInLesson: 1,
    titleEn: 'Databases, Big Data & Microsoft Access',
    titleAr: 'تصميم قواعد البيانات والبيانات الضخمة وبرنامج Access',
    subtitle: 'Prep 1 · Lesson 8',
    themeColor: '#7c3aed',
    keyTakeawayAr: 'جدول البيانات (صفوف=سجلات، أعمدة=حقول) هو المصدر الوحيد للبيانات، والمفتاح الأساسي (Primary Key) فريد لا يتكرر أبداً داخل الجدول.',
    sections: [
      {
        heading: 'Key Definitions',
        headingAr: 'المفاهيم الأساسية',
        accent: 'violet',
        bullets: [
          'Database: Organized, linked collection of data (like a library) to store & retrieve info efficiently.',
          'Big Data: Huge diverse sets of structured, unstructured & semi-structured data growing rapidly via AI & IoT.',
          'Data Table: Basic element & ONLY source of data in a database; Rows = Records, Columns = Fields.',
          'Primary Key: Field that uniquely identifies each record and NEVER repeats (e.g., ID field with AutoNumber type).'
        ]
      },
      {
        heading: 'Excel vs Microsoft Access & Creation Steps',
        headingAr: 'متى نستخدم Access وخطوات إنشاء قاعدة البيانات',
        accent: 'indigo',
        bullets: [
          'Excel creates simple tables & sorts grades; use Microsoft Access for large complex data, relations, custom apps & higher security.',
          'Create DB in Access: 1. Open Access -> 2. Blank Desktop Database -> 3. Name it -> 4. Click Create.',
          'Design View defines field names, Data Types (Text for names, Number for marks, AutoNumber for ID) & Primary Key; use View to switch between Design & Datasheet View.'
        ]
      }
    ]
  },

  // ---------- PART 2, LESSON 9 (Forms and Queries) ----------
  {
    id: 'p1-l9-s1',
    unitNumber: 2,
    lessonNumber: 9,
    slideIndexInLesson: 1,
    titleEn: 'Forms & Queries in Microsoft Access',
    titleAr: 'النماذج (Forms) والاستعلامات (Queries) في Access',
    subtitle: 'Prep 1 · Lesson 9',
    themeColor: '#be123c',
    keyTakeawayAr: 'النموذج واجهة رسومية لإدخال/تعديل البيانات (تظهر تلقائياً في الجدول)، والاستعلام يستخرج البيانات وفق شروط محددة (Criteria).',
    sections: [
      {
        heading: 'Creating & Using Forms',
        headingAr: 'إنشاء النماذج واستخدامها',
        accent: 'rose',
        bullets: [
          'Form: Graphical interface to display, enter, modify, or delete database records cleanly (changes reflect automatically in the related table).',
          'Quick Form: Select table -> Create tab -> Form (or Form Wizard for custom layout & name).',
          'Layout View displays each student record individually with Navigation icons.'
        ]
      },
      {
        heading: 'Query Design, Hiding Fields & Criteria',
        headingAr: 'تصميم الاستعلام وإخفاء الحقول وإضافة الشروط',
        accent: 'amber',
        bullets: [
          'Query: Obtains data based on specific criteria/conditions. Create -> Query Design (greater control) -> Add table -> Drag fields -> Click Run -> Save.',
          'Query Design Window has 2 parts: Upper part = Data source tables · Lower part = Query Design Grid.',
          'Hide Fields: Open in Design View -> Uncheck "Show" checkbox -> Run.',
          'Add Criteria: Open in Design View -> Type condition in Criteria row (e.g., ="Yasmine") -> Run.'
        ]
      }
    ]
  }
];

// ============================================================================
// QUESTION BUILDERS — 100% VERIFIED AGAINST OFFICIAL PAGE 37–50 ANSWER KEYS
// 44 Official MCQ + 34 Official T/F + 58 Official Complete + 24 Key Concept = 160 Questions
// ============================================================================
type RawMcqTuple = [
  number, // sourceNo
  number, // unit (1 = Part 1 L1–5, 2 = Part 2 L6–9)
  number, // lesson (1..9)
  string, // text
  string, // textAr
  [string, string, string, string], // 4 options
  0 | 1 | 2 | 3, // correctIdx
  string, // explanationAr
  number? // thinkingSec
];

type RawTfTuple = [
  number, // sourceNo
  number, // unit
  number, // lesson
  string, // text
  string, // textAr
  boolean, // isTrue
  string, // explanationAr
  number? // thinkingSec
];

const RAW_PREP1_MCQ: RawMcqTuple[] = [
  // Official Section 1 — Choose the correct answer (Q1–Q44, Pages 15–19 -> Page 37)
  [1, 1, 1, 'Electric vehicles use ……………… to operate.', 'تستخدم السيارات الكهربائية ……………… للعمل.', ['gas', 'batteries', 'the sun', 'wind'], 1, 'السيارات الكهربائية تعمل بالبطاريات ومحطات الشحن بدلاً من الوقود.', 5],
  [2, 1, 2, 'You can make electronic payments through the ……………… application.', 'يمكنك إجراء المدفوعات الإلكترونية من خلال تطبيق ……………… .', ['InstaPay', 'Google Meet', 'WhatsApp', 'Electronic Mail (Email)'], 0, 'تطبيق إنستاباي (InstaPay) هو تطبيق الدفع الإلكتروني المرخّص من البنك المركزي.', 5],
  [3, 1, 3, 'The Android operating system was developed by ……………… .', 'تم تطوير نظام التشغيل أندرويد (Android) بواسطة شركة ……………… .', ['Apple', 'Google', 'Amazon', 'Microsoft'], 1, 'شركة Google هي المطوّرة لنظام التشغيل Android.', 5],
  [4, 1, 4, 'If you download a compressed file, you must first ……………… the file to be able to use it.', 'إذا قمت بتنزيل ملف مضغوط، يجب أولاً ……………… الملف لتتمكن من استخدامه.', ['unzip', 'install', 'download', 'save'], 0, 'يجب فك ضغط الملف (Unzip / Extract) أولاً قبل تشغيل ملف التثبيت.', 5],
  [5, 1, 5, 'Email is one of the ……………… tools.', 'البريد الإلكتروني هو أحد أدوات ……………… .', ['manual communication', 'cloud computing', 'operating systems', 'database'], 1, 'البريد الإلكتروني يُعد أداة تواصل غير مباشر وأحد أدوات الحوسبة السحابية.', 6],
  [6, 2, 6, '……………… is a feature of cloud storage to protect data from loss in case of device damage.', '……………… هي ميزة في التخزين السحابي تحمي البيانات من الفقدان عند تلف الجهاز.', ['Data backup', 'Communication', 'Both a and b', 'None of them'], 0, 'النسخ الاحتياطي للبيانات (Data backup) يحمي ملفاتك من الفقدان عند تلف جهازك.', 6],
  [7, 2, 7, 'After clicking on the “Share screen” icon, you can select ……………… .', 'بعد النقر على أيقونة «مشاركة الشاشة» في Google Meet، يمكنك اختيار ……………… .', ['entire screen', 'window', 'tab', 'all of the above'], 3, 'يمكنك مشاركة الشاشة بالكامل أو نافذة محددة أو تبويب واحد.', 6],
  [8, 2, 8, '……………… refers to very large and diverse sets of data that continue to grow significantly over time.', 'تشير ……………… إلى مجموعات ضخمة ومتنوعة من البيانات تنمو باستمرار بمرور الوقت.', ['Data table', 'Big Data', 'Primary key', 'Data field'], 1, 'البيانات الضخمة (Big Data) هي مجموعات هائلة ومتنوعة تنمو باستمرار.', 6],
  [9, 2, 9, 'The ……………… displays the data for each record separately in a form.', 'يعرض ……………… بيانات كل سجل بشكل منفصل داخل النموذج.', ['Design View', 'Layout View', 'Query Design', 'Datasheet View'], 1, 'طريقة عرض التخطيط (Layout View) تعرض بيانات كل سجل طالب على حدة.', 7],
  [10, 1, 1, 'Geothermal energy uses ……………… to produce electricity.', 'تستخدم الطاقة الحرارية الأرضية ……………… لتوليد الكهرباء.', ['sunlight', "the Earth's internal heat", 'water movement', 'wind movement'], 1, 'الطاقة الحرارية الأرضية تعتمد على حرارة باطن الأرض الداخلية.', 6],
  [11, 1, 2, '……………… is a tool used for collaboration and communication with others.', '……………… هي أداة تُستخدم للتعاون والتواصل مع الآخرين.', ['Word', 'Zoom', 'Excel', 'Access'], 1, 'تطبيق Zoom (وكذلك Google Meet) يُستخدم للتعاون والتواصل عبر الفيديو.', 5],
  [12, 1, 3, "The operating system's startup screen includes ……………… .", 'تشتمل شاشة بدء التشغيل لنظام التشغيل على ……………… .', ['icons and bars', 'videos and games', 'only text', 'website links'], 0, 'شاشة سطح المكتب تضم الأيقونات (Icons) والأشرطة (Bars).', 5],
  [13, 1, 4, 'What does removing a program mean?', 'ماذا يعني إزالة (حذف) برنامج من الكمبيوتر؟', ['Copying all the program files to your computer.', 'Deleting all program-related files from your computer.', 'Pasting all the program files onto your computer.', 'Saving all program files to your computer.'], 1, 'إزالة البرنامج تعني حذف جميع الملفات المرتبطة بالبرنامج من جهازك.', 6],
  [14, 1, 5, 'An email address consists of ……………… main components.', 'يتكون عنوان البريد الإلكتروني من ……………… مكونات رئيسية.', ['one', 'two', 'three', 'four'], 2, 'يتكون من 3 مكونات: اسم المستخدم (Username) وعلامة @ واسم النطاق (Domain name).', 5],
  [15, 2, 6, 'We use cloud spreadsheets such as ……………… .', 'نستخدم جداول البيانات السحابية مثل ……………… .', ['Google Docs', 'Google Sheets', 'Google Classroom', 'Google Cloud Platform'], 1, 'Google Sheets هو تطبيق جداول البيانات السحابية من جوجل.', 5],
  [16, 2, 7, 'When you finish showing your screen during the meeting, you should ……………… .', 'عند الانتهاء من عرض شاشتك أثناء الاجتماع، يجب عليك ……………… .', ['not send the meeting link to others', 'talk without permission', 'click “Stop presenting”', 'share the screen'], 2, 'نضغط على Stop presenting لإيقاف مشاركة الشاشة.', 5],
  [17, 2, 8, 'Big Data includes ……………… data.', 'تشمل البيانات الضخمة (Big Data) بيانات ……………… .', ['structured', 'unstructured', 'semi-structured', 'all of the above'], 3, 'البيانات الضخمة تشمل البيانات المهيكلة وغير المهيكلة وشبه المهيكلة.', 6],
  [18, 2, 9, '……………… are tools used to obtain data from the database according to specific criteria or conditions.', '……………… هي أدوات تُستخدم للحصول على بيانات من قاعدة البيانات وفق معايير أو شروط محددة.', ['Forms', 'Tables', 'Reports', 'Queries'], 3, 'الاستعلامات (Queries) تستخرج البيانات حسب شروط محددة.', 6],
  [19, 1, 1, '……………… uses water movement to generate electricity.', 'تستخدم ……………… حركة المياه لتوليد الكهرباء.', ['Geothermal energy', 'Wind power', 'Hydropower', 'Bioenergy'], 2, 'الطاقة الكهرومائية (Hydropower) تولّد الكهرباء من حركة المياه عبر السدود.', 5],
  [20, 1, 2, '……………… is an example of an electronic payment card.', '……………… هي مثال على بطاقة الدفع الإلكتروني.', ['InstaPay', 'Zoom', 'Meeza', 'Google Meet'], 2, 'بطاقة ميزة (Meeza) هي بطاقة دفع إلكتروني، بينما InstaPay تطبيق دفع.', 6],
  [21, 1, 4, 'If the operating system cannot find the matching driver for a new peripheral device, it ……………… .', 'إذا لم يجد نظام التشغيل التعريف المناسب لجهاز طرفي جديد، فإنه ……………… .', ['stops the installation', 'installs the wrong driver', 'runs a wizard', 'disconnects the device'], 2, 'يشغّل نظام التشغيل برنامج معالج (Wizard) للمساعدة في العثور على التعريف.', 7],
  [22, 1, 5, 'The domain name is the name of the ……………… to store your emails.', 'اسم النطاق (Domain name) هو اسم ……………… الذي يخزّن رسائل بريدك الإلكتروني.', ['username', 'email server', '@ symbol', 'ISP'], 1, 'اسم النطاق يدل على خادم البريد الإلكتروني (email server) مثل gmail.com.', 6],
  [23, 2, 6, 'We use cloud collaboration tools such as ……………… .', 'نستخدم أدوات التعاون السحابية في التعليم مثل ……………… .', ['Google Docs', 'Google Sheets', 'Google Classroom', 'Google Cloud Platform'], 2, 'Google Classroom و Microsoft Teams من أدوات التعاون التعليمي السحابية.', 6],
  [24, 2, 8, 'Big Data is increasing rapidly due to the development of ……………… .', 'تتزايد البيانات الضخمة بسرعة نتيجة تطور ……………… .', ['Artificial Intelligence (AI)', 'Internet of Things (IoT)', 'both a and b', 'none of the above'], 2, 'تطور الذكاء الاصطناعي وإنترنت الأشياء (IoT) يزيد حجم البيانات الضخمة بسرعة.', 7],
  [25, 2, 9, 'Use the ……………… when creating a query to have greater control over the design details.', 'استخدم ……………… عند إنشاء استعلام للحصول على تحكم أكبر في تفاصيل التصميم.', ['Query Wizard', 'Form Design', 'Report Design', 'Query Design'], 3, 'طريقة Query Design تمنحك تحكماً كاملاً في تفاصيل تصميم الاستعلام.', 6],
  [26, 1, 1, 'Recycling organic waste produces ……………… .', 'ينتج عن إعادة تدوير المخلفات العضوية ……………… .', ['compost', 'plastic', 'glass', 'petroleum'], 0, 'تحويل المخلفات العضوية ينتج السماد العضوي (Compost) لتحسين خصوبة التربة.', 5],
  [27, 1, 2, 'To access any digital services or products, you must have ……………… .', 'للوصول إلى أي خدمات أو منتجات رقمية، يجب أن تمتلك ……………… .', ['a bank account', 'a postal address', 'an email address', 'a printer'], 2, 'وجود عنوان بريد إلكتروني (email address) شرط أساسي للوصول للخدمات الرقمية.', 5],
  [28, 1, 4, 'To install a printer that does not support Plug and Play, we open ……………… .', 'لتثبيت طابعة لا تدعم ميزة Plug and Play، نفتح ……………… .', ['Privacy', 'Control Panel', 'Documents', 'YouTube'], 1, 'نفتح لوحة التحكم (Control Panel) ثم الأجهزة والطابعات لتثبيتها يدوياً.', 5],
  [29, 1, 5, 'One of the most important uses of email is to ……………… .', 'من أهم استخدامات البريد الإلكتروني ……………… .', ['scan papers', 'share information', 'cyberbully', 'delete files on your device'], 1, 'يُستخدم البريد الإلكتروني في تبادل ومشاركة الرسائل والمعلومات والملفات.', 5],
  [30, 2, 6, 'Online shopping is an example of using cloud computing in ……………… .', 'التسوق عبر الإنترنت هو مثال على استخدام الحوسبة السحابية في مجال ……………… .', ['e-commerce', 'education', 'communication', 'data backup'], 0, 'التسوق عبر الإنترنت يندرج تحت التجارة الإلكترونية (e-commerce).', 5],
  [31, 2, 8, 'MS ……………… is used to create a simple table.', 'يُستخدم برنامج MS ……………… لإنشاء جدول بيانات بسيط.', ['Excel', 'Access', 'Teams', 'Paint'], 0, 'يُستخدم Excel للجداول البسيطة، بينما Access لقواعد البيانات الكبيرة والمعقدة.', 6],
  [32, 2, 9, 'The upper part of the Query Design window shows the ……………… .', 'يعرض الجزء العلوي من نافذة تصميم الاستعلام (Query Design) ……………… .', ['query design grid', 'data source tables', 'query results', 'navigation icons'], 1, 'الجزء العلوي يعرض جداول مصدر البيانات، بينما السفلي يعرض شبكة تصميم الاستعلام.', 7],
  [33, 1, 2, 'Which of the following is an application of integrating green technology with digital transformation?', 'أي مما يلي يُعد تطبيقاً للتكامل بين التكنولوجيا الخضراء والتحول الرقمي؟', ['Smart energy grids', 'Traditional transportation', 'Manual processes', 'Paper documents'], 0, 'شبكات الطاقة الذكية (Smart energy grids) من أبرز تطبيقات التكامل.', 6],
  [34, 1, 4, 'During the printer installation process, select the correct ……………… .', 'أثناء عملية تثبيت الطابعة، اختر ……………… الصحيح.', ['port', 'color', 'paper size', 'brightness'], 0, 'يجب اختيار المنفذ الصحيح (Port) مثل LPT1 للقديمة أو USB للحديثة.', 6],
  [35, 1, 5, 'You can change the interface language in Gmail from the settings icon, then open the ……………… .', 'يمكنك تغيير لغة واجهة Gmail من أيقونة الإعدادات ثم فتح ……………… .', ['Trash folder', 'Inbox', 'General tab', 'Profile picture'], 2, 'تغيير لغة Gmail يتم من الإعدادات ثم تبويب عام (General tab).', 6],
  [36, 2, 6, 'Cloud data processing and storage occur in ……………… .', 'تتم معالجة وتخزين البيانات السحابية في ……………… .', ['personal computers', 'cloud data centers', 'local devices', 'Internet browsers'], 1, 'تُنقل البيانات وتُعالج وتُخزّن داخل مراكز البيانات السحابية (cloud data centers).', 6],
  [37, 2, 8, 'Microsoft Excel enables users to ……………… .', 'يمكّن برنامج Microsoft Excel المستخدمين من ……………… .', ['create operating systems', "arrange and sort students' grades", 'manage computer peripherals', 'create video conferences'], 1, 'يتيح Excel تنظيم وترتيب وفرز درجات الطلاب في جداول بسهولة.', 6],
  [38, 2, 9, 'The lower part of the Query Design window contains the ……………… .', 'يحتوي الجزء السفلي من نافذة تصميم الاستعلام على ……………… .', ['Data source table', 'Navigation Pane', 'Query design grid', 'Results group'], 2, 'الجزء السفلي يحتوي على شبكة تصميم الاستعلام (Query design grid).', 6],
  [39, 1, 4, 'Older printers usually connect to the computer through the ……………… .', 'تتصل الطابعات القديمة عادةً بالكمبيوتر من خلال منفذ ……………… .', ['USB port', 'LPT1 port', 'HDMI port', 'Audio port'], 1, 'الطابعات القديمة تستخدم منفذ LPT1 والحديثة تستخدم منفذ USB.', 6],
  [40, 2, 6, '……………… is one of the requirements of cloud computing services.', 'يُعد ……………… أحد متطلبات الحصول على خدمات الحوسبة السحابية.', ['A printer', 'InstaPay', 'Software', 'An Internet browser'], 3, 'من متطلبات الحوسبة السحابية: جهاز، متصفح أو تطبيق، إنترنت، وحساب لدى مزوّد الخدمة.', 6],
  [41, 2, 8, 'To quickly create a table named “Student Degree” in a database, select Create, then select ……………… .', 'لإنشاء جدول باسم «Student Degree» في قاعدة البيانات، نختار Create ثم ……………… .', ['Table Design', 'Form', 'Blank', 'Query'], 0, 'نختار تبويب Create ثم Table Design لتصميم حقول الجدول.', 6],
  [42, 2, 9, 'The Criteria row in a query is used to ……………… .', 'يُستخدم صف المعايير (Criteria) في الاستعلام لـ ……………… .', ['rename fields', 'specify conditions for obtaining data', 'create new tables', 'modify the table structure'], 1, 'صف Criteria يُستخدم لكتابة الشروط المطلوبة لاستخراج سجلات محددة.', 6],
  [43, 2, 8, 'The appropriate data type for the ID field in the “Students Degree” table is ……………… .', 'نوع البيانات المناسب لحقل الرقم التعريفي (ID) في جدول درجات الطلاب هو ……………… .', ['Short Text', 'Date', 'AutoNumber', 'Long Text'], 2, 'نوع البيانات AutoNumber يولّد رقماً تلقائياً فريداً لا يتكرر لحقل ID.', 7],
  [44, 2, 8, 'To switch between Design View and Datasheet View, select ……………… .', 'للتبديل بين طريقة عرض التصميم وعرض ورقة البيانات، نختار ……………… .', ['Create', 'View', 'Save', 'File'], 1, 'نستخدم زر View للتبديل بين Design View و Datasheet View.', 6],

  // Official Section 3 — Complete (Q1–Q58, Pages 21–23 -> Exact Page 37 Official Answer Key!)
  [45, 1, 1, '[Complete] ……………… is called clean and sustainable technology.', '[أكمل] تُسمى ……………… بالتكنولوجيا النظيفة والمستدامة.', ['Green technology', 'Big Data', 'Query Design', 'Spam'], 0, 'التكنولوجيا الخضراء (Green technology) تُعرف أيضاً بالتكنولوجيا المستدامة أو النظيفة.', 5],
  [46, 1, 2, '[Complete] ……………… refers to the integration of digital technology into all aspects of work.', '[أكمل] يشير ……………… إلى دمج التكنولوجيا الرقمية في جميع جوانب العمل.', ['Waste recycling', 'Digital transformation', 'Plug and Play', 'Data backup'], 1, 'التحول الرقمي (Digital transformation) هو دمج التكنولوجيا الرقمية في كل جوانب العمل.', 5],
  [47, 1, 3, '[Complete] The ……………… is responsible for managing the hardware components.', '[أكمل] يُعد ……………… مسؤولاً عن إدارة المكونات المادية للكمبيوتر.', ['operating system', 'word processor', 'email server', 'primary key'], 0, 'نظام التشغيل (operating system) يدير المكونات المادية ويشغّل البرامج.', 5],
  [48, 1, 4, '[Complete] The ……………… Panel is used to uninstall programs.', '[أكمل] تُستخدم لوحة ……………… لإزالة البرامج.', ['Navigation', 'Control', 'Design', 'Layout'], 1, 'لوحة التحكم (Control Panel) تُستخدم لإلغاء تثبيت البرامج.', 5],
  [49, 1, 5, '[Complete] ……………… is used to send and receive messages over the Internet.', '[أكمل] يُستخدم ……………… لإرسال واستقبال الرسائل عبر الإنترنت.', ['Microsoft Access', 'Email', 'Hydropower', 'AutoPlay'], 1, 'البريد الإلكتروني (Email) يُستخدم لإرسال واستقبال الرسائل والملفات عبر الإنترنت.', 5],
  [50, 2, 6, '[Complete] ……………… provides file storage, sharing, and access services anytime and anywhere.', '[أكمل] يوفّر ……………… خدمات تخزين ومشاركة والوصول للملفات في أي وقت ومن أي مكان.', ['Cloud storage', 'Local hard drive', 'LPT1 port', 'Control Panel'], 0, 'التخزين السحابي (Cloud storage) يتيح تخزين ومشاركة الملفات والوصول إليها من أي مكان.', 6],
  [51, 2, 7, '[Complete] ……………… is used for video conferencing.', '[أكمل] يُستخدم ……………… لعقد مؤتمرات الفيديو.', ['Google Docs', 'Google Sheets', 'Google Meet', 'Microsoft Access'], 2, 'Google Meet خدمة مخصصة لمكالمات ومؤتمرات الفيديو الجماعية.', 5],
  [52, 2, 8, '[Complete] The ……………… program is used when you have large amounts of complex data.', '[أكمل] يُستخدم برنامج ……………… عند وجود كميات كبيرة من البيانات المعقدة.', ['Microsoft Paint', 'Microsoft Access', 'Notepad', 'Calculator'], 1, 'Microsoft Access هو البرنامج المخصص لقواعد البيانات الكبيرة والمعقدة.', 5],
  [53, 2, 9, '[Complete] A ……………… is a graphical interface designed specifically to interact with the data stored in a database.', '[أكمل] ……………… هو واجهة رسومية مصممة خصيصاً للتفاعل مع البيانات المخزنة في قاعدة البيانات.', ['form', 'driver', 'modem', 'domain'], 0, 'النموذج (form) واجهة رسومية تسهل عرض وإدخال وتعديل وحذف البيانات.', 6],
  [54, 1, 1, '[Complete] ……………… is an example of renewable energy sources.', '[أكمل] تُعد ……………… مثالاً على مصادر الطاقة المتجددة.', ['Solar energy', 'Coal', 'Petroleum', 'Natural gas'], 0, 'الطاقة الشمسية (Solar energy) والرياح والكهرومائية والحرارية الأرضية والحيوية كلها متجددة.', 5],
  [55, 1, 2, '[Complete] Electronic payment applications such as ……………… can be used within the app.', '[أكمل] يمكن استخدام تطبيقات الدفع الإلكتروني مثل ……………… .', ['InstaPay', 'Google Docs', 'MS Paint', 'Linux'], 0, 'إنستاباي (InstaPay) تطبيق دفع إلكتروني سريع وآمن.', 5],
  [56, 1, 3, '[Complete] The startup screen of the operating system includes a set of symbols called ……………… .', '[أكمل] تشتمل شاشة بدء التشغيل لنظام التشغيل على مجموعة رموز تُسمى ……………… .', ['queries', 'icons', 'records', 'ports'], 1, 'الأيقونات (icons) هي رموز تمثّل البرامج وإعدادات النظام على سطح المكتب.', 5],
  [57, 1, 4, '[Complete] Modern operating systems include a list of ……………… for many attached devices.', '[أكمل] تتضمن أنظمة التشغيل الحديثة قائمة من ……………… للعديد من الأجهزة المتصلة.', ['drivers', 'emails', 'slides', 'queries'], 0, 'التعريفات (drivers) تساعد نظام التشغيل على التعرف على الأجهزة وتشغيلها.', 6],
  [58, 1, 5, '[Complete] ……………… is an email service provider.', '[أكمل] يُعد ……………… أحد مقدمي خدمة البريد الإلكتروني.', ['Gmail', 'MS Access', 'LPT1', 'Tizen'], 0, 'Gmail و Yahoo و Hotmail/Outlook من أشهر مقدمي خدمة البريد الإلكتروني.', 5],
  [59, 2, 6, '[Complete] ……………… is one of the cloud computing service providers.', '[أكمل] تُعد ……………… أحد مزودي خدمات الحوسبة السحابية.', ['Google Cloud Platform', 'Control Panel', 'AutoPlay', 'LPT1'], 0, 'أشهر مزودي الحوسبة السحابية: Google Cloud Platform و AWS و Microsoft Azure.', 6],
  [60, 2, 7, '[Complete] To use Google Meet, you need to have a ……………… .', '[أكمل] لاستخدام Google Meet، تحتاج إلى امتلاك ……………… .', ['Google account', 'printer driver', 'CD drive', 'LPT1 cable'], 0, 'حساب جوجل (Google account) أساسي للوصول إلى Google Meet وباقي خدمات جوجل.', 5],
  [61, 2, 8, '[Complete] ……………… is the only source of data in the database and is a basic element in the database.', '[أكمل] يُعد ……………… المصدر الوحيد للبيانات وهو العنصر الأساسي في قاعدة البيانات.', ['Data table', 'Query', 'Form', 'Report'], 0, 'جدول البيانات (Data table) هو المصدر الوحيد للبيانات داخل قاعدة البيانات.', 6],
  [62, 2, 9, '[Complete] You can create a new form through ……………… .', '[أكمل] يمكنك إنشاء نموذج جديد من خلال ……………… .', ['Form Wizard', 'Control Panel', 'Windows Update', 'AutoPlay'], 0, 'يمكن إنشاء النموذج عبر Form أو معالج النماذج (Form Wizard).', 6],
  [63, 1, 1, '[Complete] ……………… devices are used to conserve water and electricity.', '[أكمل] تُستخدم أجهزة ……………… لترشيد استهلاك المياه والكهرباء.', ['Body sensors', 'Printers', 'Keyboards', 'Modems'], 0, 'مستشعرات الجسم (Body sensors) تتحكم في تدفق المياه وترشد الكهرباء.', 6],
  [64, 1, 2, '[Complete] ……………… is a governmental digital platform offering various electronic services to citizens.', '[أكمل] ……………… هي منصة رقمية حكومية تقدم خدمات إلكترونية متنوعة للمواطنين.', ['Digital Egypt', 'YouTube', 'Google Sheets', 'MS Paint'], 0, 'منصة مصر الرقمية (Digital Egypt) تقدم الخدمات الحكومية للمواطنين عبر الإنترنت.', 5],
  [65, 1, 3, '[Complete] Android TV operating system is used with ……………… devices.', '[أكمل] يُستخدم نظام التشغيل Android TV مع أجهزة ……………… .', ['Smart TV', 'ATM', 'Router', 'Printer'], 0, 'Android TV و Tizen و webOS أنظمة تشغيل للتلفزيونات الذكية (Smart TV).', 5],
  [66, 1, 4, '[Complete] You must open ……………… to install a non-Plug-and-Play printer.', '[أكمل] يجب فتح ……………… لتثبيت طابعة لا تدعم Plug-and-Play.', ['Control Panel', 'Google Meet', 'MS Word', 'Gmail'], 0, 'نفتح Control Panel لتثبيت الطابعات غير المدعومة تلقائياً.', 5],
  [67, 1, 5, '[Complete] To log out of your Gmail account, click on the ……………… icon.', '[أكمل] لتسجيل الخروج من حساب Gmail، انقر على أيقونة ……………… .', ['profile picture', 'trash', 'compose', 'star'], 0, 'نضغط على صورة الملف الشخصي (profile picture) ثم نختار Sign out.', 5],
  [68, 2, 6, '[Complete] ……………… is the storage of files and folders over the Internet.', '[أكمل] ……………… هو تخزين الملفات والمجلدات عبر الإنترنت.', ['Cloud storage', 'Local storage', 'Email spam', 'Primary key'], 0, 'التخزين السحابي (Cloud storage) يعني حفظ الملفات والمجلدات عبر الإنترنت.', 5],
  [69, 2, 7, '[Complete] Google Meet is primarily used for ……………… .', '[أكمل] يُستخدم Google Meet بشكل أساسي في ……………… .', ['video conferencing', 'building databases', 'printing test pages', 'unzipping files'], 0, 'يُستخدم Google Meet لعقد مؤتمرات الفيديو والتعاون الفوري.', 5],
  [70, 2, 8, '[Complete] In a spreadsheet, each ……………… represents one record of data.', '[أكمل] في جدول البيانات، يمثل كل ……………… سجلاً واحداً للبيانات.', ['Row', 'Column', 'Icon', 'Port'], 0, 'الصف (Row) يمثل سجلاً (Record)، بينما العمود (Column) يمثل حقلاً (Field).', 6],
  [71, 2, 9, '[Complete] The ……………… in Access provides greater control over query details.', '[أكمل] يمنحك ……………… في Access تحكماً أكبر في تفاصيل الاستعلام.', ['Query Design', 'Layout View', 'Navigation Pane', 'AutoPlay'], 0, 'تصميم الاستعلام (Query Design) يمنح تحكماً كاملاً في الحقول والشروط.', 6],
  [72, 1, 1, '[Complete] Electric cars use ……………… instead of fuel.', '[أكمل] تستخدم السيارات الكهربائية ……………… بدلاً من الوقود.', ['Batteries', 'Coal', 'Steam', 'Gasoline'], 0, 'السيارات الكهربائية تعتمد على البطاريات (Batteries) بدلاً من الوقود الأحفوري.', 5],
  [73, 1, 2, '[Complete] One of the common goals of Green technology and digital transformation is ……………… .', '[أكمل] أحد الأهداف المشتركة بين التكنولوجيا الخضراء والتحول الرقمي هو ……………… .', ['enhance resource utilization efficiency', 'increase fuel usage', 'increase paper waste', 'stop automation'], 0, 'الأهداف المشتركة: تعزيز كفاءة استخدام الموارد، تقليل الانبعاثات، ودعم الاستدامة.', 7],
  [74, 1, 3, '[Complete] ……………… is the opening screen of the operating system and includes a set of symbols called icons.', '[أكمل] ……………… هي الشاشة الافتتاحية لنظام التشغيل وتضم مجموعة رموز تسمى أيقونات.', ['Desktop', 'Control Panel', 'Query Grid', 'Gmail'], 0, 'سطح المكتب (Desktop) هو الشاشة الافتتاحية لنظام التشغيل.', 5],
  [75, 1, 4, '[Complete] When downloading a program from the Internet, the program is in the form of a ……………… .', '[أكمل] عند تنزيل برنامج من الإنترنت، يكون البرنامج على شكل ……………… .', ['file', 'printer', 'router', 'sensor'], 0, 'يُنزل البرنامج على هيئة ملف (تثبيت أو ملف مضغوط).', 5],
  [76, 1, 5, '[Complete] ……………… is used to exchange messages and attachments.', '[أكمل] يُستخدم ……………… لتبادل الرسائل والمرفقات.', ['Email', 'Solar panel', 'MS Access', 'LPT1'], 0, 'البريد الإلكتروني (Email) يُستخدم لتبادل الرسائل والمرفقات بسرعة.', 5],
  [77, 2, 6, '[Complete] The Internet is one of the requirements for ……………… .', '[أكمل] يُعد الاتصال بالإنترنت أحد متطلبات الحصول على ……………… .', ['cloud computing services', 'local printing', 'uninstalling apps', 'green buildings'], 0, 'لا تعمل خدمات الحوسبة السحابية (cloud computing services) بدون اتصال بالإنترنت.', 5],
  [78, 2, 7, '[Complete] To create a meeting next week through "Google Meet", choose ……………… .', '[أكمل] لإنشاء اجتماع للأسبوع القادم عبر Google Meet، نختار ……………… .', ['Create a meeting for later', 'Start an instant meeting', 'Stop presenting', 'Sign out'], 0, 'لجدولة اجتماع مستقبلي نختار Create a meeting for later.', 6],
  [79, 2, 8, '[Complete] The value of the ……………… in a database is never repeated within the same table.', '[أكمل] لا تتكرر قيمة ……………… أبداً داخل نفس الجدول في قاعدة البيانات.', ['primary key', 'student name', 'grade', 'layout'], 0, 'المفتاح الأساسي (primary key) قيمته فريدة لا تتكرر داخل الجدول.', 6],
  [80, 2, 9, '[Complete] To create a form in MS Access, from the ……………… tab, choose Form.', '[أكمل] لإنشاء نموذج في MS Access، من تبويب ……………… نختار Form.', ['Create', 'File', 'View', 'Help'], 0, 'إنشاء الجداول والنماذج والاستعلامات يتم من تبويب إنشاء (Create).', 5],
  [81, 1, 1, '[Complete] Buildings that can rationalize their resource consumption are called ……………… buildings.', '[أكمل] تُسمى المباني التي ترشّد استهلاك الموارد بالمباني ……………… .', ['green', 'traditional', 'closed', 'manual'], 0, 'المباني الخضراء (green buildings) تستخدم مواد صديقة للبيئة وعزلاً وتهوية جيدة.', 5],
  [82, 1, 2, '[Complete] ……………… is a licensed electronic payment application approved by the Central Bank of Egypt.', '[أكمل] ……………… هو تطبيق دفع إلكتروني مرخّص ومعتمد من البنك المركزي المصري.', ['InstaPay', 'Zoom', 'WhatsApp', 'OneDrive'], 0, 'تطبيق InstaPay معتمد من البنك المركزي المصري للتحويل والدفع الفوري.', 5],
  [83, 1, 3, '[Complete] ……………… terminals are electronic devices that enable customers to pay for products they purchased.', '[أكمل] محطات ……………… هي أجهزة إلكترونية تمكّن العملاء من الدفع مقابل مشترياتهم.', ['Point of Sale (POS)', 'GPS', 'Router', 'Solar'], 0, 'نقاط البيع (Point of Sale / POS) من أمثلة الأنظمة المدمجة للدفع في المتاجر.', 6],
  [84, 1, 4, '[Complete] The program can be uninstalled through the ……………… .', '[أكمل] يمكن إلغاء تثبيت البرنامج من خلال ……………… .', ['Control Panel', 'Inbox', 'Design View', 'Meet'], 0, 'يتم حذف البرامج عبر لوحة التحكم (Control Panel) أو أمر Uninstall الخاص بالبرنامج.', 5],
  [85, 1, 5, '[Complete] One of the disadvantages of using email is ……………… messages.', '[أكمل] أحد عيوب استخدام البريد الإلكتروني هو الرسائل ……………… .', ['Spam', 'Fast', 'Free', 'Reliable'], 0, 'الرسائل المزعجة (Spam) والاختراق والاحتيال والفيروسات من عيوب البريد الإلكتروني.', 5],
  [86, 2, 6, '[Complete] We use cloud computing in the field of education through the ……………… app.', '[أكمل] نستخدم الحوسبة السحابية في مجال التعليم عبر تطبيق ……………… .', ['Google Classroom', 'InstaPay', 'Paint', 'AutoPlay'], 0, 'Google Classroom و Microsoft Teams من تطبيقات الحوسبة السحابية في التعليم.', 5],
  [87, 2, 7, '[Complete] When you stop speaking in a Google Meet, you should turn off ……………… .', '[أكمل] عندما تتوقف عن التحدث في Google Meet، يجب إغلاق ……………… .', ['microphone', 'monitor', 'Internet', 'computer'], 0, 'من آداب الاجتماع كتم الميكروفون (microphone) عند عدم التحدث.', 5],
  [88, 2, 8, '[Complete] The ……………… field is used to uniquely identify each record in the table.', '[أكمل] يُستخدم حقل ……………… لتمييز وتحديد كل سجل بشكل فريد في الجدول.', ['primary key', 'text', 'layout', 'show'], 0, 'حقل المفتاح الأساسي (primary key) يميّز كل سجل بشكل فريد.', 5],
  [89, 2, 9, '[Complete] To add Criteria to a query, you must open the query in ……………… .', '[أكمل] لإضافة معايير (شروط) إلى استعلام، يجب فتحه في ……………… .', ['Design View', 'Layout View', 'Control Panel', 'Desktop'], 0, 'نفتح الاستعلام في عرض التصميم (Design View) لكتابة الشروط أو إخفاء الحقول.', 6],
  [90, 1, 1, '[Complete] ……………… help in reducing environmental pollution due to their usage.', '[أكمل] تساعد ……………… في تقليل التلوث البيئي عند استخدامها.', ['Electric vehicles', 'Coal plants', 'Spam emails', 'Viruses'], 0, 'السيارات الكهربائية (Electric vehicles) تقلل الانبعاثات الضارة والتلوث.', 5],
  [91, 1, 3, '[Complete] Smartphones and tablets rely on operating systems such as ………………, developed by Apple.', '[أكمل] تعتمد الهواتف الذكية والأجهزة اللوحية على أنظمة تشغيل مثل ……………… الذي طوّرته شركة Apple.', ['iOS', 'Android', 'Windows', 'Linux'], 0, 'نظام iOS هو نظام التشغيل الذي طورته شركة Apple لأجهزة iPhone و iPad.', 5],
  [92, 1, 5, '[Complete] The ……………… symbol separates the username and domain name in email addresses.', '[أكمل] يفصل الرمز ……………… بين اسم المستخدم واسم النطاق في عناوين البريد الإلكتروني.', ['@', '#', '$', '&'], 0, 'علامة @ هي الفاصل بين اسم المستخدم واسم النطاق في عنوان البريد الإلكتروني.', 5],
  [93, 2, 6, '[Complete] We use cloud spreadsheets like ……………… .', '[أكمل] نستخدم جداول البيانات السحابية مثل ……………… .', ['Google Sheets', 'Google Meet', 'MS Access', 'WhatsApp'], 0, 'Google Sheets و Microsoft Excel Online من جداول البيانات السحابية.', 5],
  [94, 2, 8, '[Complete] ……………… is a set of data and information that is organized and linked together.', '[أكمل] ……………… هي مجموعة من البيانات والمعلومات المنظمة والمرتبطة معاً.', ['Database', 'Email', 'Desktop', 'Driver'], 0, 'قاعدة البيانات (Database) مجموعة منظمة ومترابطة من البيانات لسهولة الحفظ والاسترجاع.', 5],
  [95, 1, 1, '[Complete] ……………… uses electric vehicles to improve energy efficiency in the transportation sector.', '[أكمل] يستخدم ……………… السيارات الكهربائية لتحسين كفاءة الطاقة في قطاع النقل.', ['Smart transportation', 'Waste recycling', 'Cloud backup', 'Video conferencing'], 0, 'النقل الذكي (Smart transportation) يستخدم المركبات الكهربائية لرفع كفاءة الطاقة.', 6],
  [96, 1, 5, '[Complete] ……………… is a unique and distinctive name in the email that is not reserved by anyone else.', '[أكمل] ……………… هو اسم فريد ومميز في البريد الإلكتروني غير محجوز لأي شخص آخر.', ['Username', 'Domain name', 'Password', 'Profile picture'], 0, 'اسم المستخدم (Username) يجب أن يكون فريداً غير مستخدم من قِبل شخص آخر.', 6],
  [97, 2, 6, '[Complete] Storing, sharing, and accessing files services anytime and anywhere is called ……………… .', '[أكمل] تُسمى خدمات تخزين ومشاركة والوصول للملفات في أي وقت ومن أي مكان بـ ……………… .', ['cloud storage', 'local storage', 'plug and play', 'form wizard'], 0, 'التخزين السحابي (cloud storage) يتيح الحفظ والمشاركة والوصول من أي مكان.', 5],
  [98, 2, 8, '[Complete] Click on the ……………… to create a table in the database.', '[أكمل] انقر على ……………… لإنشاء جدول في قاعدة البيانات.', ['Table Design', 'Uninstall', 'Stop presenting', 'Sign out'], 0, 'ننقر على Table Design داخل تبويب Create لإنشاء وتصميم جدول جديد.', 5],
  [99, 1, 1, '[Complete] The design and construction of buildings using eco-friendly, energy-efficient materials is called ……………… .', '[أكمل] يُسمى تصميم وبناء المباني باستخدام مواد صديقة للبيئة وموفرة للطاقة بـ ……………… .', ['green buildings', 'data centers', 'smart grids', 'control panels'], 0, 'المباني الخضراء (green buildings) توفر الطاقة باستخدام مواد صديقة للبيئة.', 6],
  [100, 1, 5, '[Complete] ……………… is a digital communication system used to send and receive messages between users over the Internet.', '[أكمل] ……………… هو نظام تواصل رقمي يُستخدم لإرسال واستقبال الرسائل بين المستخدمين عبر الإنترنت.', ['Email', 'Access', 'Windows', 'Hydropower'], 0, 'البريد الإلكتروني (Email) نظام تواصل رقمي عبر الإنترنت.', 5],
  [101, 1, 1, '[Complete] ……………… are used to detect smoke from fires and regulate temperatures.', '[أكمل] تُستخدم ……………… لاكتشاف دخان الحرائق وتنظيم درجات الحرارة.', ['Sensors', 'Printers', 'Routers', 'Queries'], 0, 'المستشعرات (Sensors) تُستخدم لتنظيم الحرارة والتحكم بالإضاءة واكتشاف دخان الحرائق.', 5],
  [102, 1, 5, '[Complete] ……………… is one of the indirect communication methods and the most commonly used around the world.', '[أكمل] يُعد ……………… أحد وسائل التواصل غير المباشر والأكثر استخداماً حول العالم.', ['Email', 'Google Meet', 'Zoom', 'Phone call'], 0, 'البريد الإلكتروني تواصل غير مباشر (لا يشترط تواجد الطرفين معاً في نفس اللحظة).', 6],

  // 24 High-Yield Concept Questions directly from Official Section 4 Essay Answers (Pages 38–50)
  [103, 1, 1, 'What is the main function of photovoltaic solar panels?', 'ما الوظيفة الأساسية للألواح الشمسية الكهروضوئية؟', ['Converting solar energy into electrical energy', 'Converting wind into heat', 'Purifying contaminated water', 'Storing files on the cloud'], 0, 'تحوّل الألواح الشمسية الطاقة الشمسية إلى طاقة كهربائية (سؤال مقالي 55).', 6],
  [104, 1, 1, 'What is meant by bioenergy?', 'ما المقصود بالطاقة الحيوية (Bioenergy)؟', ['Energy from wind turbines', 'Energy generated from organic materials like soybeans and corn', 'Energy from Earth’s internal heat', 'Energy from water dams'], 1, 'الطاقة الحيوية تُولّد من المواد العضوية مثل فول الصويا والذرة (سؤال مقالي 64).', 6],
  [105, 1, 1, 'Which of the following is an example of smart efficient irrigation to conserve water?', 'أي مما يلي مثال على الري الذكي الفعّال لترشيد استهلاك المياه؟', ['Drip irrigation', 'Flood irrigation', 'Burning fuel', 'Manual watering'], 0, 'الري بالتنقيط (Drip irrigation) وإصلاح التسريبات من طرق ترشيد المياه (سؤال مقالي 101).', 5],
  [106, 1, 1, 'How does green technology help fight global warming?', 'كيف تساعد التكنولوجيا الخضراء في الحد من الاحتباس الحراري؟', ['By increasing CO2 emissions', 'By reducing carbon dioxide emissions and pollution', 'By using more fossil fuel', 'By removing solar panels'], 1, 'تقلل التكنولوجيا الخضراء انبعاثات ثاني أكسيد الكربون والتلوث (سؤال مقالي 109).', 6],
  [107, 1, 2, 'Which of the following are examples of integrating green technology with digital transformation?', 'أي مما يلي أمثلة على التكامل بين التكنولوجيا الخضراء والتحول الرقمي؟', ['Smart cities & precision farming', 'Paper archives only', 'Manual typewriters', 'Gasoline cars'], 0, 'من أمثلة التكامل: المدن الذكية، الزراعة الدقيقة، المباني الذكية، الشبكات الذكية، والنقل الذكي (سؤال 83).', 6],
  [108, 1, 3, 'Which operating systems are used on Smart TVs?', 'أي أنظمة تشغيل تُستخدم في أجهزة التلفزيون الذكية (Smart TVs)؟', ['Android TV, Tizen, and webOS', 'MS-DOS only', 'Microsoft Access', 'Google Sheets'], 0, 'التلفزيونات الذكية تعمل بأنظمة مثل Android TV و Tizen و webOS (سؤال 48).', 6],
  [109, 1, 3, 'Which of the following are examples of wearable devices?', 'أي مما يلي يُعد من أمثلة الأجهزة القابلة للارتداء (Wearable devices)؟', ['Smartwatches and fitness trackers', 'Servers and routers', 'Printers and scanners', 'ATMs and POS terminals'], 0, 'الساعات الذكية وأجهزة تتبع اللياقة البدنية من الأجهزة القابلة للارتداء (سؤال 97).', 5],
  [110, 1, 3, 'What operating systems do network servers commonly use?', 'ما أنظمة التشغيل التي تستخدمها الخوادم (Servers)؟', ['Linux distributions and Microsoft Windows Server', 'iOS and watchOS', 'PlayStation OS', 'webOS only'], 0, 'تستخدم الخوادم توزيعات Linux و Microsoft Windows Server (سؤال 66).', 6],
  [111, 1, 3, 'What is the role of operating systems in modern cars (automotive systems)?', 'ما فائدة استخدام أنظمة التشغيل في السيارات الحديثة؟', ['Controlling infotainment, navigation, and driver assistance', 'Printing paper documents', 'Uninstalling Gmail', 'Creating SQL queries'], 0, 'تتحكم في أنظمة الترفيه والملاحة ومساعدة السائق (سؤال 106).', 6],
  [112, 1, 3, 'Which of the following are examples of gaming consoles?', 'أي مما يلي يُعد من أمثلة أجهزة ألعاب الفيديو (Gaming consoles)؟', ['PlayStation, Xbox, and Nintendo Switch', 'ATMs and POS', 'Google Drive and OneDrive', 'Word and Excel'], 0, 'PlayStation و Xbox و Nintendo Switch لها أنظمة تشغيل حصرية (سؤال 110).', 5],
  [113, 1, 3, 'What are the functions of Industrial Control Systems (ICS)?', 'ما وظائف أنظمة التحكم الصناعي (ICS)؟', ['Controlling industrial processes, improving quality, and ensuring safety', 'Sending spam emails', 'Creating video calls', 'Formatting text'], 0, 'تتحكم في العمليات الصناعية وتزيد الإنتاجية وتحسن الجودة وتضمن السلامة (سؤال 53).', 7],
  [114, 1, 3, 'Is Microsoft Word used to manage the hardware components of a computer?', 'هل يُستخدم Microsoft Word لإدارة المكونات المادية للكمبيوتر؟', ['Yes, always', 'No, Word is a word processor; the operating system manages hardware', 'Only on Smart TVs', 'Only when connected to a printer'], 1, 'لا، فبرنامج Word لمعالجة النصوص، بينما نظام التشغيل هو الذي يدير المكونات المادية (سؤال 57).', 6],
  [115, 1, 4, 'When installing a program from a CD or DVD, which file do you click to run?', 'عند تثبيت برنامج من قرص CD أو DVD، أي ملف تنقر عليه لتشغيل التثبيت؟', ['SETUP.EXE', 'INDEX.HTML', 'TEST.TXT', 'GRADE.XLS'], 0, 'نُدخل القرص ثم نضغط على Run SETUP.EXE ونتبع التعليمات (سؤال 4).', 5],
  [116, 1, 4, 'How can you uninstall a program WITHOUT opening Control Panel?', 'كيف يمكنك إزالة برنامج من الكمبيوتر دون الحاجة لفتح لوحة التحكم (Control Panel)؟', ["Use the program's own Uninstall command", 'Unplug the monitor', 'Open Google Meet', 'Create a database query'], 0, 'كل برنامج له أمر إلغاء تثبيت خاص به (Uninstall command) (سؤال 31).', 6],
  [117, 1, 4, 'What are the two main benefits of removing unused programs from your computer?', 'ما الفائدتان الرئيسيتان لإزالة البرامج غير المستخدمة من الكمبيوتر؟', ['Freeing disk space and improving device performance', 'Deleting the operating system', 'Stopping the Internet', 'Changing Gmail language'], 0, 'إزالة البرامج غير المستخدمة توفّر مساحة التخزين وتحسّن أداء الجهاز (سؤال 76).', 6],
  [118, 1, 4, 'What is the primary role of a hardware driver?', 'ما الدور الأساسي لبرنامج التعريف (Driver) عند توصيل جهاز خارجي جديد؟', ['Enabling communication between the OS and the device so it works properly', 'Sending emails to friends', 'Filtering database records', 'Charging electric cars'], 0, 'يمكّن نظام التشغيل من التعرف على الجهاز المتصل والتواصل معه ليعمل بشكل سليم (سؤال 87).', 6],
  [119, 1, 5, 'What does a Google Account consist of?', 'ممّ يتكون حساب جوجل (Google Account)؟', ['A username and a password', 'A printer and a scanner', 'A table and a query', 'Only a phone number'], 0, 'يتكون حساب جوجل من اسم مستخدم (Username) وكلمة مرور (Password) (سؤال 86).', 5],
  [120, 2, 6, 'What is the difference between cloud storage and local storage?', 'ما الفرق بين التخزين السحابي والتخزين المحلي؟', ['Cloud stores files over the Internet; local stores files on your device', 'Local requires Internet; cloud does not', 'They are identical', 'Cloud only stores emails'], 0, 'التخزين السحابي يحفظ الملفات عبر الإنترنت، بينما المحلي يحفظها على جهازك فقط (سؤال 15).', 6],
  [121, 2, 6, 'Which cloud computing service makes applications available online without installation?', 'أي خدمة حوسبة سحابية تتيح البرامج والتطبيقات عبر الإنترنت دون تثبيت؟', ['Software Service', 'Hardware Driver', 'Plug and Play', 'Primary Key'], 0, 'خدمة البرمجيات (Software Service) تتيح التطبيقات عبر الإنترنت دون تثبيت محلي (سؤال 33).', 6],
  [122, 2, 7, 'Which type of communication does the Google Meet application belong to?', 'إلى أي نوع من أنواع التواصل ينتمي تطبيق Google Meet؟', ['Direct communication', 'Indirect communication', 'Offline storage', 'Waste recycling'], 0, 'Google Meet ينتمي للتواصل المباشر (Direct communication) لأنه فوري ومتزامن (سؤال 34).', 6],
  [123, 2, 7, 'How can you express your opinion in an organized way during a Google Meet session?', 'كيف تعبّر عن رأيك بطريقة منظمة أثناء اجتماع Google Meet؟', ['Click the Raise hand icon and wait for permission to speak', 'Speak over everyone at once', 'Turn off the screen', 'Leave the meeting'], 0, 'نضغط على أيقونة رفع اليد (Raise hand) وننتظر الإذن بالتحدث (سؤال 79).', 5],
  [124, 2, 8, 'What data type must be specified for students’ marks (grades) fields in MS Access?', 'ما نوع البيانات الذي يجب تحديده لحقول درجات الطلاب في قاعدة البيانات؟', ['Number (because marks are numerical values)', 'Text', 'AutoPlay', 'Email'], 0, 'نحدد نوع البيانات Number لأن درجات الطلاب قيم رقمية (سؤال 104).', 6],
  [125, 2, 8, 'Where do you specify field names, data types, and the primary key for a table in Access?', 'أين نحدد أسماء الحقول وأنواع البيانات والمفتاح الأساسي لجدول في Access؟', ['In the Design View of the table', 'In Control Panel', 'In Gmail Settings', 'In Google Meet'], 0, 'يتم تصميم بنية الجدول وتحديد أنواع البيانات والمفتاح الأساسي في عرض التصميم (Design View) (سؤال 88 و 95).', 6],
  [126, 2, 9, 'How do you hide a field from appearing in the query results in MS Access?', 'كيف تخفي حقلاً من الظهور في نتائج الاستعلام في MS Access؟', ['Open Design View, uncheck the Show checkbox for that field, then click Run', 'Delete the entire database', 'Close Access without saving', 'Use Layout View'], 0, 'نفتح الاستعلام في Design View ونزيل علامة الصح من مربع Show ثم نضغط Run (سؤال 81).', 7]
];

const RAW_PREP1_TF: RawTfTuple[] = [
  // Official Section 2 — Put (✓) or (✗) (Q1–Q34, Pages 19–21 -> Exact Page 37 Official Answer Key!)
  [1, 1, 1, 'The idea behind sensors in water taps is simply to stop the water flow automatically.', 'الفكرة وراء المستشعرات في صنابير المياه هي ببساطة إيقاف تدفق المياه تلقائياً.', true, 'صحيح: مستشعرات الجسم تتحكم في تدفق المياه وتوقفه تلقائياً لترشيد الاستهلاك.', 5],
  [2, 1, 2, 'One application of green technology and digital transformation is precision agriculture.', 'أحد تطبيقات التكامل بين التكنولوجيا الخضراء والتحول الرقمي هو الزراعة الدقيقة.', true, 'صحيح: الزراعة الدقيقة (Precision agriculture) من أبرز تطبيقات التكامل.', 5],
  [3, 1, 3, 'Device security and protection are among the features of the operating system.', 'يُعد أمان الجهاز وحمايته من مميزات ووظائف نظام التشغيل.', true, 'صحيح: يوفر نظام التشغيل الأمان والحماية للجهاز والملفات.', 5],
  [4, 1, 4, "Installing any program requires the operating system's permission.", 'يتطلب تثبيت أي برنامج إذن نظام التشغيل.', true, 'صحيح: يشرف نظام التشغيل ويمنح الإذن لتثبيت البرامج على الجهاز.', 5],
  [5, 1, 5, 'The symbol @ separates the username from the domain name.', 'يفصل الرمز @ بين اسم المستخدم واسم النطاق.', true, 'صحيح: يتكون البريد الإلكتروني من username@domain.', 5],
  [6, 2, 6, 'There is no need to buy software licences when using cloud computing services.', 'لا حاجة لشراء تراخيص البرامج عند استخدام خدمات الحوسبة السحابية.', true, 'صحيح: من فوائد الحوسبة السحابية تقليل التكاليف المادية وعدم الحاجة لشراء تراخيص برامج.', 6],
  [7, 2, 7, 'Google Meet allows users to collaborate in real time.', 'يتيح Google Meet للمستخدمين التعاون في الوقت الفعلي (مباشرة).', true, 'صحيح: Google Meet أداة تواصل مباشر للتعاون الجماعي في الوقت الفعلي.', 5],
  [8, 2, 8, 'Databases are difficult to use for data analysis.', 'يصعب استخدام قواعد البيانات في تحليل البيانات.', false, 'خطأ: بل تُعد قواعد البيانات من أفضل وأسهل الأدوات لتحليل البيانات بدقة وكفاءة.', 5],
  [9, 2, 9, 'There are several ways to create a form in Access.', 'توجد عدة طرق لإنشاء نموذج (Form) في برنامج Access.', true, 'صحيح: يمكن الإنشاء عبر زر Form أو معالج النماذج Form Wizard وغيرها.', 5],
  [10, 1, 1, 'Organic waste can be transformed into compost to improve soil fertility.', 'يمكن تحويل المخلفات العضوية إلى سماد عضوي (Compost) لتحسين خصوبة التربة.', true, 'صحيح: تحويل المخلفات العضوية لسماد عضوي يحسّن خصوبة التربة.', 5],
  [11, 1, 2, 'Artificial intelligence and machine learning technologies are among the tools of digital transformation.', 'تُعد تقنيات الذكاء الاصطناعي وتعلم الآلة من أدوات التحول الرقمي.', true, 'صحيح: الذكاء الاصطناعي وتعلم الآلة من الأدوات الأساسية للتحول الرقمي.', 5],
  [12, 1, 3, 'The operating system manages memory and the file system.', 'يدير نظام التشغيل الذاكرة ونظام الملفات.', true, 'صحيح: إدارة الذاكرة ونظام الملفات من الوظائف الأساسية لنظام التشغيل.', 5],
  [13, 1, 4, 'The USB port is typically used for modern printers.', 'يُستخدم منفذ USB عادةً مع الطابعات الحديثة.', true, 'صحيح: الطابعات الحديثة تستخدم USB بينما القديمة تستخدم LPT1.', 5],
  [14, 1, 5, 'One of the most important uses of email is to exchange messages and attachments.', 'من أهم استخدامات البريد الإلكتروني تبادل الرسائل والمرفقات.', true, 'صحيح: يتيح البريد الإلكتروني تبادل النصوص والملفات والصور والمرفقات بسهولة.', 5],
  [15, 2, 6, 'Online banking services are used to transfer money and pay bills.', 'تُستخدم الخدمات المصرفية عبر الإنترنت لتحويل الأموال ودفع الفواتير.', true, 'صحيح: البنوك الإلكترونية (Online banking) تسهل تحويل الأموال وسداد الفواتير.', 5],
  [16, 2, 7, 'The Google Meet app can be downloaded for Android devices from the Google Play Store.', 'يمكن تنزيل تطبيق Google Meet لأجهزة أندرويد من متجر Google Play.', true, 'صحيح: يتوفر التطبيق على متجر Google Play للهواتف.', 5],
  [17, 2, 9, 'The Query Design View window is divided into three parts.', 'تنقسم نافذة عرض تصميم الاستعلام (Query Design View) إلى ثلاثة أجزاء.', false, 'خطأ: تنقسم نافذة تصميم الاستعلام إلى جزأين فقط (علوي للجداول وسفلي لشبكة التصميم).', 6],
  [18, 1, 1, 'Reducing the waste generated through product reuse and repair is called waste recycling.', 'تقليل النفايات من خلال إعادة استخدام المنتجات وإصلاحها يندرج تحت إعادة تدوير المخلفات.', true, 'صحيح (وفق مفتاح الإجابة الرسمي صفحة 37): تقليل النفايات بإعادة الاستخدام والإصلاح جزء من مجال إعادة التدوير.', 6],
  [19, 1, 2, 'Mobile devices cannot access the “Digital Egypt” platform.', 'لا يمكن للأجهزة المحمولة الوصول إلى منصة «مصر الرقمية».', false, 'خطأ: يمكن الوصول لمنصة مصر الرقمية من أجهزة الكمبيوتر والهواتف المحمولة معاً.', 5],
  [20, 1, 3, 'ATMs are an example of automotive systems.', 'تُعد ماكينات الصراف الآلي (ATMs) مثالاً على أنظمة السيارات.', false, 'خطأ: ماكينات الصراف الآلي ونقاط البيع POS من أمثلة الأنظمة المدمجة (Embedded Systems).', 6],
  [21, 1, 4, 'The Plug and Play feature automatically installs a local printer when it is connected to a USB port.', 'تقوم ميزة Plug and Play بتثبيت الطابعة المحلية تلقائياً عند توصيلها بمنفذ USB.', true, 'صحيح: ميزة التوصيل والتشغيل تثبّت الطابعة المحلية تلقائياً فور توصيلها.', 5],
  [22, 1, 5, 'An email cannot be sent to more than one person at a time.', 'لا يمكن إرسال رسالة بريد إلكتروني لأكثر من شخص واحد في نفس الوقت.', false, 'خطأ: يمكن إرسال رسالة البريد الإلكتروني والمرفقات لأكثر من شخص في وقت واحد.', 5],
  [23, 2, 6, 'Cloud computing services require creating an account with a service provider.', 'تتطلب خدمات الحوسبة السحابية إنشاء حساب لدى مزوّد خدمة سحابية.', true, 'صحيح: إنشاء حساب لدى مزود الخدمة أحد المتطلبات الأربعة للحوسبة السحابية.', 5],
  [24, 2, 7, "You can share a meeting link with others without the meeting owner's permission.", 'يمكنك مشاركة رابط الاجتماع مع آخرين دون إذن منظم الاجتماع.', false, 'خطأ: لا يجوز مشاركة رابط الاجتماع دون موافقة وإذن منظم الاجتماع.', 5],
  [25, 2, 9, 'The Query Design window is divided into two parts; the lower part is the data source table.', 'تنقسم نافذة تصميم الاستعلام إلى جزأين؛ الجزء السفلي هو جدول مصدر البيانات.', false, 'خطأ: العكس صحيح — الجزء العلوي هو جدول مصدر البيانات، والسفلي هو شبكة تصميم الاستعلام.', 7],
  [26, 1, 2, 'Collaboration and communication tools enable face-to-face communication with others.', 'تمكّن أدوات التعاون والتواصل من التواصل وجهاً لوجه مع الآخرين.', true, 'صحيح: تطبيقات مثل Zoom و Google Meet تتيح التواصل المرئي وجهاً لوجه.', 5],
  [27, 1, 3, 'Smartphones and tablets use iOS developed by Google.', 'تستخدم الهواتف الذكية والأجهزة اللوحية نظام iOS الذي طوّرته شركة Google.', false, 'خطأ: نظام iOS طوّرته شركة Apple، أما Google فطوّرت نظام Android.', 6],
  [28, 1, 4, 'A test page can be printed after completing the printer installation to check that it is working properly.', 'يمكن طباعة صفحة اختبار بعد الانتهاء من تثبيت الطابعة للتأكد من عملها بشكل سليم.', true, 'صحيح: طباعة صفحة اختبار (Test Page) هي الخطوة الأخيرة للتحقق من سلامة التثبيت.', 5],
  [29, 1, 5, 'An alternative email address is used for account recovery.', 'يُستخدم عنوان بريد إلكتروني بديل لاسترداد الحساب.', true, 'صحيح: البريد البديل يساعد في استعادة حسابك إذا نسيت كلمة المرور.', 5],
  [30, 2, 7, 'During a Google Meet meeting, you should mute the microphone when not speaking.', 'أثناء اجتماع Google Meet، يجب كتم الميكروفون عند عدم التحدث.', true, 'صحيح: كتم الميكروفون يمنع الضوضاء ويحافظ على هدوء الاجتماع.', 5],
  [31, 2, 9, 'We use the Query Design View to display the query results.', 'نستخدم عرض تصميم الاستعلام (Query Design View) لعرض نتائج الاستعلام.', false, 'خطأ: Design View لتصميم الاستعلام، بينما نضغط Run لعرض النتائج في Datasheet View.', 6],
  [32, 1, 3, 'Icons are arranged in a specific order on a background.', 'تُرتّب الأيقونات بنظام معين فوق خلفية الشاشة.', true, 'صحيح: الأيقونات رموز مرتبة فوق صورة أو لون الخلفية على سطح المكتب.', 5],
  [33, 2, 9, 'A query can be modified by deleting unnecessary fields from its design.', 'يمكن تعديل الاستعلام عن طريق حذف الحقول غير الضرورية من تصميمه.', true, 'صحيح: يمكن تعديل الاستعلام وتنقيحه بحذف الحقول غير المطلوبة.', 5],
  [34, 1, 3, 'The startup screen is identical across all operating systems and versions.', 'تتطابق شاشة بدء التشغيل تماماً عبر جميع أنظمة التشغيل والإصدارات.', false, 'خطأ: تختلف شاشة بدء التشغيل باختلاف نظام التشغيل وإصداره.', 5]
];

export const PREP1_ICT_QUESTIONS: RevisionQuestion[] = [
  ...RAW_PREP1_MCQ.map(
    ([sourceNo, unit, lesson, text, textAr, options, correctIdx, explanationAr, thinkingSeconds = 6]): RevisionQuestion => ({
      id: `p1-mcq-${sourceNo}`,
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
  ...RAW_PREP1_TF.map(
    ([sourceNo, unit, lesson, text, textAr, isTrue, explanationAr, thinkingSeconds = 5]): RevisionQuestion => ({
      id: `p1-tf-${sourceNo}`,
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

// Build 10 Official Balanced Booklet Models (16 questions each = 160 total, strided across all 126 MCQ/Complete + 34 T/F)
export const PREP1_ICT_FINAL_MODELS: RevisionExamModel[] = Array.from({ length: 10 }, (_, idx) => {
  const modelNumber = idx + 1;
  const mcqs = PREP1_ICT_QUESTIONS.filter((q) => q.type === 'mcq').filter((_, i) => i % 10 === idx);
  const tfs = PREP1_ICT_QUESTIONS.filter((q) => q.type === 'true_false').filter((_, i) => i % 10 === idx);
  const modelQuestions = [...mcqs, ...tfs];
  return {
    id: `ict-p1-t1-model-${modelNumber}`,
    modelNumber,
    title: `ICT Prep 1 Term 1 - Model ${modelNumber}`,
    titleAr: `نموذج ${modelNumber} — المراجعة النهائية ICT الصف الأول الإعدادي (الترم الأول)`,
    description: `نموذج اختبار تفاعلي رسمي (${modelQuestions.length} سؤال: ${mcqs.length} اختياري/أكمل + ${tfs.length} صح وخطأ) شامل الـ 9 دروس مع ترجمة فورية بالتمرير بدون إنترنت.`,
    gradeKey: 'prep1',
    gradeLabel: 'الصف الأول الإعدادي',
    subject: 'ICT',
    durationMinutes: 20,
    questions: modelQuestions
  };
});

const PREP1_LESSON_TITLES: Record<number, { unit: number; titleEn: string; titleAr: string }> = {
  1: { unit: 1, titleEn: 'Green Technology', titleAr: 'التكنولوجيا الخضراء' },
  2: { unit: 1, titleEn: 'Digital Transformation', titleAr: 'التحول الرقمي في حياتنا اليومية' },
  3: { unit: 1, titleEn: 'Operating Systems', titleAr: 'أنظمة التشغيل' },
  4: { unit: 1, titleEn: 'Installing & Removing Software & Peripherals', titleAr: 'تثبيت وإزالة البرامج والأجهزة الطرفية' },
  5: { unit: 1, titleEn: 'Electronic Mail (Email)', titleAr: 'البريد الإلكتروني (Email)' },
  6: { unit: 2, titleEn: 'Cloud Computing', titleAr: 'الحوسبة السحابية' },
  7: { unit: 2, titleEn: 'Google Meet & Manage Your Project', titleAr: 'جوجل ميت وإدارة مشروعك' },
  8: { unit: 2, titleEn: 'Database Design', titleAr: 'تصميم قواعد البيانات' },
  9: { unit: 2, titleEn: 'Forms and Queries', titleAr: 'النماذج والاستعلامات' }
};

function buildPrep1Unit(unitNumber: 1 | 2, lessonNums: number[]): RevisionUnit {
  const lessons: RevisionLesson[] = lessonNums.map((lessonNumber) => {
    const meta = PREP1_LESSON_TITLES[lessonNumber];
    const slides = PREP1_ICT_SLIDES.filter((s) => s.lessonNumber === lessonNumber);
    const questions = PREP1_ICT_QUESTIONS.filter((q) => q.lesson === lessonNumber);
    return {
      id: `p1-u${unitNumber}-l${lessonNumber}`,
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
    id: `p1-unit-${unitNumber}`,
    titleEn: unitNumber === 1 ? 'Part 1: Green Tech, OS & Email (Lessons 1–5)' : 'Part 2: Cloud, Meet & Databases (Lessons 6–9)',
    titleAr: unitNumber === 1 ? 'المحاضرة 1 — الدروس 1 إلى 5 (التكنولوجيا الخضراء، التحول الرقمي، الأنظمة، البريد)' : 'المحاضرة 2 — الدروس 6 إلى 9 (الحوسبة السحابية، Google Meet، قواعد البيانات، النماذج والاستعلامات)',
    lectureLabelAr: unitNumber === 1 ? 'المحاضرة الأولى (الدروس 1–5)' : 'المحاضرة الثانية (الدروس 6–9)',
    lessons,
    allSlides: lessons.flatMap((l) => l.slides)
  };
}

export const PREP1_ICT_REVISION_PACK: RevisionPack = {
  id: 'ict-prep1-term1-final-revision',
  gradeKey: 'prep1',
  gradeLabel: 'الصف الأول الإعدادي',
  termLabel: 'الترم الأول',
  subject: 'ICT',
  title: 'ICT Prep 1 — First Term Final Revision (PONY 2027)',
  titleAr: 'المراجعة النهائية — الصف الأول الإعدادي ICT (الترم الأول)',
  sourcePdfUrl: PREP1_ICT_SOURCE_PDF_URL,
  units: [buildPrep1Unit(1, [1, 2, 3, 4, 5]), buildPrep1Unit(2, [6, 7, 8, 9])],
  allQuestions: PREP1_ICT_QUESTIONS,
  models: PREP1_ICT_FINAL_MODELS
};
