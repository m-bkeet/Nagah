import { ExamQuestion, QuestionBankItem } from '../types';

export interface Prep1LessonSummary {
  lessonId: string;
  lessonNumber: number;
  titleEn: string;
  titleAr: string;
  keyPointsEn: string[];
  keyPointsAr: string[];
}

export interface Prep1BankQuestion {
  id: string;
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

export const PREP1_TERM1_SUMMARIES: Prep1LessonSummary[] = [
  {
    lessonId: 'p1_t1_l1',
    lessonNumber: 1,
    titleEn: 'Lesson 1: Green Technology',
    titleAr: 'الدرس 1: التكنولوجيا الخضراء',
    keyPointsEn: [
      'Green technology aims to protect the environment, save energy, and reduce pollution and carbon dioxide emissions.',
      'Renewable energy sources: Solar energy (photovoltaic panels -> electricity), Wind turbines (moving air -> electricity), Hydropower (moving water/dams), Geothermal energy (heat from inside the Earth).',
      'Sensors automatically turn taps/lights on and off, regulate temperature, and detect smoke from fires.',
      'Recycling organic waste produces compost; good building insulation reduces energy consumption.'
    ],
    keyPointsAr: [
      'تهدف التكنولوجيا الخضراء لحماية البيئة وتقليل التلوث وانبعاثات ثاني أكسيد الكربون.',
      'مصادر الطاقة المتجددة: الشمسية، طاقة الرياح، الطاقة الكهرومائية، والطاقة الحرارية الأرضية.',
      'أجهزة الاستشعار (Sensors) توفر المياه والكهرباء وتكشف الدخان تلقائياً.',
      'تدوير المخلفات العضوية ينتج السماد العضوي (Compost).'
    ]
  },
  {
    lessonId: 'p1_t1_l2',
    lessonNumber: 2,
    titleEn: 'Lesson 2: Digital Transformation in Daily Lives',
    titleAr: 'الدرس 2: التحول الرقمي وأهميته في حياتنا',
    keyPointsEn: [
      'Digital transformation uses digital technology in all aspects of business to improve workflow efficiency and lower costs.',
      'Egypt digital services: Digital Egypt governmental platform, Meeza electronic payment card, InstaPay licensed by the Central Bank of Egypt.',
      'Video conferences (Zoom, Google Meet) reduce transportation needs; cloud computing stores files remotely; cybersecurity protects accounts.'
    ],
    keyPointsAr: [
      'التحول الرقمي يعني استخدام التكنولوجيا في كافة جوانب العمل لرفع الكفاءة وتقليل التكاليف والورق.',
      'أمثلة في مصر: منصة مصر الرقمية، بطاقة ميزة، وتطبيق إنستاباي المرخص من البنك المركزي.',
      'مؤتمرات الفيديو (Zoom / Google Meet) تقلل المواصلات وتحمي البيئة.'
    ]
  },
  {
    lessonId: 'p1_t1_l3',
    lessonNumber: 3,
    titleEn: 'Lesson 3: Operating Systems',
    titleAr: 'الدرس 3: أنظمة التشغيل',
    keyPointsEn: [
      'An operating system (OS) is the interface between the user, hardware, and software.',
      'PCs use Windows, macOS, Linux; Mobile phones use Android & iOS; Servers use Windows Server & Linux.',
      'Smart TVs use Tizen, webOS, or Android TV; Gaming consoles (PlayStation, Xbox, Nintendo) use exclusive tailored OS.',
      'ATMs and Point of Sale (POS) terminals use embedded systems; Industrial control systems monitor factory production.'
    ],
    keyPointsAr: [
      'نظام التشغيل هو الواجهة الوسيطة بين المستخدم والمكونات المادية والبرمجيات.',
      'أمثلة: Windows / macOS للحاسب، Android / iOS للهواتف، Tizen للتلفاز الذكي، والأنظمة المدمجة (Embedded) لماكينات الصراف ATM.'
    ]
  },
  {
    lessonId: 'p1_t1_l4',
    lessonNumber: 4,
    titleEn: 'Lesson 4: Installing/Removing Software & Peripherals',
    titleAr: 'الدرس 4: تثبيت وإزالة البرامج والملحقات الرقمية',
    keyPointsEn: [
      'Three ways to install software: from CD/DVD (SETUP.EXE), downloaded from trusted Internet sources, or extracted from a compressed file.',
      'Uninstall safely via Control Panel -> Uninstall a program (saves disk space).',
      'Plug and Play devices install automatically when connected; others need a Driver program (found via Windows Update or Have Disk).',
      'Modern printers connect via USB cable (old printers used LPT1); print a Test Page to verify.'
    ],
    keyPointsAr: [
      'طرق تثبيت البرامج: قرص مدمج SETUP.EXE، ملف محمّل من الإنترنت، أو فك ضغط ملف مضغوط.',
      'إزالة البرامج من لوحة التحكم (Control Panel) توفر مساحة القرص.',
      'التشغيل التلقائي (Plug & Play) والتعريفات (Drivers) للطابعات (USB حديثاً وLPT1 قديماً).'
    ]
  },
  {
    lessonId: 'p1_t1_l5',
    lessonNumber: 5,
    titleEn: 'Lesson 5: Electronic Mail (Email)',
    titleAr: 'الدرس 5: البريد الإلكتروني',
    keyPointsEn: [
      'Email format: username@domain.com (e.g., ali@gmail.com). The @ symbol separates username from domain name.',
      'Advantages: Free (cost-effective), fast delivery, easy communication, accessible anytime & anywhere, sending attachments.',
      'Risks: Spam (unwanted ads), phishing/scams, malicious attachments. Always Sign Out on shared devices.'
    ],
    keyPointsAr: [
      'تركيب البريد الإلكتروني: اسم المستخدم + @ + اسم النطاق (Domain).',
      'مزاياه: مجاني (Free)، سريع، سهل التواصل، يمكن قراءته في أي وقت ومكان، وإرسال مرفقات.',
      'مخاطره: الرسائل المزعجة (Spam) والاحتيال الإلكتروني، ويجب تسجيل الخروج من الأجهزة المشتركة.'
    ]
  },
  {
    lessonId: 'p1_t1_l6',
    lessonNumber: 6,
    titleEn: 'Lesson 6: Cloud Computing',
    titleAr: 'الدرس 6: الحوسبة السحابية',
    keyPointsEn: [
      'Cloud Computing provides digital services (storage, apps, backup) over the Internet via remote Data Centers.',
      'Popular platforms: Google Drive, OneDrive, Google Docs, Google Sheets, Google Classroom.',
      'Key benefits: Access files from any device, automatic backup, easy sharing and collaboration.',
      'Disadvantages: Needs an Internet connection; free storage space can be limited.'
    ],
    keyPointsAr: [
      'الحوسبة السحابية توفر خدمات رقمية (تخزين وبرامج ونسخ احتياطي) عبر الإنترنت من خلال مراكز البيانات (Data Centers).',
      'أشهر المنصات: Google Drive وOneDrive وGoogle Docs وSheets وClassroom.',
      'مزاياها: الوصول من أي جهاز، النسخ الاحتياطي التلقائي، والمشاركة الجماعية.'
    ]
  },
  {
    lessonId: 'p1_t1_l7',
    lessonNumber: 7,
    titleEn: 'Lesson 7: Google Meet & Collaborative Work',
    titleAr: 'الدرس 7: الاجتماعات عبر الإنترنت (Google Meet)',
    keyPointsEn: [
      'Google Meet (meet.google.com) enables live video meetings and remote classes.',
      'Organizer creates the meeting link and approves guests. Keep your microphone muted while others speak.',
      'Key controls: Mute (turn off mic), Present Now (share screen), Raise Hand (request to speak), Chat box.'
    ],
    keyPointsAr: [
      'Google Meet يتيح عقد الاجتماعات والحصص المرئية عبر الإنترنت.',
      'المنسق (Organizer) ينشئ الاجتماع ويوافق على دخول الضيوف؛ يجب كتم الميكروفون (Mute) أثناء حديث الآخرين.',
      'أدوات هامة: Present Now لمشاركة الشاشة، وRaise Hand لطلب الحديث.'
    ]
  },
  {
    lessonId: 'p1_t1_l8',
    lessonNumber: 8,
    titleEn: 'Lesson 8: Database Design (Microsoft Access)',
    titleAr: 'الدرس 8: تصميم قواعد البيانات (Access)',
    keyPointsEn: [
      'A Database stores organized, searchable data in Tables (Columns = Fields, Rows = Records).',
      'Primary Key (ID) uniquely identifies every record and can NEVER be repeated inside the same table.',
      'Design View builds table structure (field names & data types); Datasheet View is used to enter actual records.'
    ],
    keyPointsAr: [
      'قاعدة البيانات تخزن بيانات منظمة في جداول: الأعمدة = حقول (Fields)، الصفوف = سجلات (Records).',
      'المفتاح الأساسي (Primary Key) يميز كل سجل ولا يمكن تكراره داخل نفس الجدول.',
      'Design View لتصميم الحقول وأنواع البيانات، وDatasheet View لإدخال البيانات.'
    ]
  },
  {
    lessonId: 'p1_t1_l9',
    lessonNumber: 9,
    titleEn: 'Lesson 9: Forms & Queries in Databases',
    titleAr: 'الدرس 9: النماذج والاستعلامات في قواعد البيانات',
    keyPointsEn: [
      'Forms provide a clean graphical interface that displays one record at a time and reduces data-entry errors.',
      'Queries (Create -> Query Design -> Criteria -> Run) retrieve specific records matching rules/conditions.',
      'Query criteria operators: = (equal), > (greater than), < (less than), And / Or.'
    ],
    keyPointsAr: [
      'النماذج (Forms) واجهة رسومية تعرض سجلاً واحداً في كل مرة وتقلل أخطاء الإدخال.',
      'الاستعلامات (Queries) تستخرج بيانات محددة حسب شروط (Criteria) باستخدام المعاملات (= و > و < و And و Or).'
    ]
  },
  {
    lessonId: 'p1_t1_l10',
    lessonNumber: 10,
    titleEn: 'Lesson 10: Executing Your Digital Project',
    titleAr: 'الدرس 10: مراحل تنفيذ المشروع الرقمي',
    keyPointsEn: [
      'Digital project execution stages in order: 1) Initiation (Start & define goals) -> 2) Planning -> 3) Execution -> 4) Monitoring & Evaluation.',
      'Google Workspace collaboration roles: Viewer (read only), Commenter (add notes/comments), Editor (full editing).',
      'Tools: Google Docs (reports), Google Sheets (data tables & charts), Google Slides (presentations).'
    ],
    keyPointsAr: [
      'مراحل تنفيذ المشروع الرقمي بالترتيب: 1) البدء والتهيئة (Initiation) ← 2) التخطيط (Planning) ← 3) التنفيذ (Execution) ← 4) المتابعة والتقييم.',
      'صلاحيات المشاركة: مشاهد (Viewer)، معلق (Commenter)، محرر (Editor).',
      'الأدوات: Docs للتقارير، Sheets للجداول والرسوم البيانية، وSlides للعروض التقديمية.'
    ]
  }
];

export const PREP1_ICT_TERM1_BANK: Prep1BankQuestion[] = [
  // Lesson 1: Green Technology
  {
    id: 'p1-q1',
    lessonId: 'p1_t1_l1',
    lessonTitle: 'Lesson 1: Green Technology',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Which of the following is a goal of green technology?',
    options: ['protecting the environment', 'increasing pollution', 'using more fuel', 'wasting resources'],
    correctAnswer: 'protecting the environment',
    marks: 2,
    explanation: 'Green technology aims to protect the environment and rationalize resource consumption.'
  },
  {
    id: 'p1-q2',
    lessonId: 'p1_t1_l1',
    lessonTitle: 'Lesson 1: Green Technology',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Electric vehicles help to reduce ........',
    options: ['the size of the battery', 'the number of roads', 'the number of schools', 'carbon dioxide emissions'],
    correctAnswer: 'carbon dioxide emissions',
    marks: 2,
    explanation: 'Electric cars reduce harmful carbon dioxide emissions compared to fuel-powered cars.'
  },
  {
    id: 'p1-q3',
    lessonId: 'p1_t1_l1',
    lessonTitle: 'Lesson 1: Green Technology',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'The renewable energy that depends on heat from inside the Earth is ........',
    options: ['wind power', 'geothermal energy', 'solar energy', 'hydropower'],
    correctAnswer: 'geothermal energy',
    marks: 2,
    explanation: 'Geothermal energy harnesses natural heat from beneath Earth’s surface.'
  },
  {
    id: 'p1-q4',
    lessonId: 'p1_t1_l1',
    lessonTitle: 'Lesson 1: Green Technology',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'A tap that opens when it detects your hands uses a ........',
    options: ['solar panel', 'sensor', 'wind turbine', 'dam'],
    correctAnswer: 'sensor',
    marks: 2,
    explanation: 'Smart taps use proximity sensors to save water automatically.'
  },
  {
    id: 'p1-q5',
    lessonId: 'p1_t1_l1',
    lessonTitle: 'Lesson 1: Green Technology',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Hydropower uses sunlight to produce electricity.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 1.5,
    explanation: 'False — Hydropower uses moving water (dams) to produce electricity.'
  },
  {
    id: 'p1-q6',
    lessonId: 'p1_t1_l1',
    lessonTitle: 'Lesson 1: Green Technology',
    questionType: 'fill_blanks',
    difficulty: 'easy',
    questionText: 'Recycled organic waste can become ........ (used to enrich soil).',
    correctAnswer: 'compost',
    keywords: ['compost'],
    marks: 2,
    explanation: 'Organic waste decomposes into nutrient-rich compost.'
  },

  // Lesson 2: Digital Transformation
  {
    id: 'p1-q7',
    lessonId: 'p1_t1_l2',
    lessonTitle: 'Lesson 2: Digital Transformation',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Which of the following is an electronic payment application licensed by the Central Bank of Egypt?',
    options: ['InstaPay', 'Google Meet', 'Zoom', 'Outlook'],
    correctAnswer: 'InstaPay',
    marks: 2,
    explanation: 'InstaPay is licensed by the Central Bank of Egypt to transfer funds via bank accounts and digital wallets.'
  },
  {
    id: 'p1-q8',
    lessonId: 'p1_t1_l2',
    lessonTitle: 'Lesson 2: Digital Transformation',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'A series of steps needed to finish a task is called a ........',
    options: ['virus', 'compost', 'driver', 'workflow'],
    correctAnswer: 'workflow',
    marks: 2,
    explanation: 'Workflow refers to the structured sequence of steps to complete a business task.'
  },
  {
    id: 'p1-q9',
    lessonId: 'p1_t1_l2',
    lessonTitle: 'Lesson 2: Digital Transformation',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'The Meeza card is a video conference application.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 1.5,
    explanation: 'False — Meeza is a national electronic payment card in Egypt.'
  },

  // Lesson 3: Operating Systems
  {
    id: 'p1-q10',
    lessonId: 'p1_t1_l3',
    lessonTitle: 'Lesson 3: Operating Systems',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'The operating system works as an interface between the user, the hardware, and the ........',
    options: ['software', 'wall', 'pencil', 'paper'],
    correctAnswer: 'software',
    marks: 2,
    explanation: 'An operating system manages hardware and connects it to users and software applications.'
  },
  {
    id: 'p1-q11',
    lessonId: 'p1_t1_l3',
    lessonTitle: 'Lesson 3: Operating Systems',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'ATMs and Point of Sale terminals use ........ systems.',
    options: ['wearable', 'gaming', 'embedded', 'mobile'],
    correctAnswer: 'embedded',
    marks: 2,
    explanation: 'Embedded operating systems run dedicated machines like ATMs and POS payment terminals.'
  },
  {
    id: 'p1-q12',
    lessonId: 'p1_t1_l3',
    lessonTitle: 'Lesson 3: Operating Systems',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'Which operating system is commonly used in smart TVs?',
    options: ['Tizen', 'Paint', 'Excel', 'MS Access'],
    correctAnswer: 'Tizen',
    marks: 2,
    explanation: 'Smart TVs use Android TV, Tizen, or webOS.'
  },

  // Lesson 4: Installing Software & Peripherals
  {
    id: 'p1-q13',
    lessonId: 'p1_t1_l4',
    lessonTitle: 'Lesson 4: Software & Peripherals',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'To run an installation program from a CD, we start the ........ file.',
    options: ['SETUP.EXE', 'SONG.MP3', 'PHOTO.JPG', 'NOTES.TXT'],
    correctAnswer: 'SETUP.EXE',
    marks: 2,
    explanation: 'SETUP.EXE launches the installation wizard from a CD/DVD.'
  },
  {
    id: 'p1-q14',
    lessonId: 'p1_t1_l4',
    lessonTitle: 'Lesson 4: Software & Peripherals',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Before installing a compressed software file, you must first ........',
    options: ['extract it', 'rename it', 'print it', 'delete it'],
    correctAnswer: 'extract it',
    marks: 2,
    explanation: 'Compressed (.zip/.rar) archives must be extracted before running the setup wizard.'
  },
  {
    id: 'p1-q15',
    lessonId: 'p1_t1_l4',
    lessonTitle: 'Lesson 4: Software & Peripherals',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'A device that installs itself automatically when connected is called a ........ device.',
    options: ['Plug and Play', 'compressed', 'local', 'manual'],
    correctAnswer: 'Plug and Play',
    marks: 2,
    explanation: 'Plug and Play lets the OS recognize and configure hardware automatically.'
  },
  {
    id: 'p1-q16',
    lessonId: 'p1_t1_l4',
    lessonTitle: 'Lesson 4: Software & Peripherals',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: 'A ........ helps the operating system communicate with and control a printer.',
    correctAnswer: 'driver',
    keywords: ['driver', 'printer driver'],
    marks: 2,
    explanation: 'A driver is a small program that tells the operating system how to operate a peripheral.'
  },

  // Lesson 5 & 6: Email & Cloud
  {
    id: 'p1-q17',
    lessonId: 'p1_t1_l5',
    lessonTitle: 'Lesson 5: Electronic Mail (Email)',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'In the email address sara@gmail.com, the username is ........',
    options: ['sara', 'gmail.com', '@', 'gmail'],
    correctAnswer: 'sara',
    marks: 2,
    explanation: 'The username always precedes the @ symbol.'
  },
  {
    id: 'p1-q18',
    lessonId: 'p1_t1_l5',
    lessonTitle: 'Lesson 5: Electronic Mail (Email)',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Unwanted advertising emails sent to many users are called ........',
    options: ['spam', 'drafts', 'sent mail', 'subjects'],
    correctAnswer: 'spam',
    marks: 2,
    explanation: 'Junk or unsolicited advertising mail is called Spam.'
  },
  {
    id: 'p1-q19',
    lessonId: 'p1_t1_l6',
    lessonTitle: 'Lesson 6: Cloud Computing',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Saving files on servers accessible over the Internet is called ........',
    options: ['cloud storage', 'recycling', 'compression', 'extraction'],
    correctAnswer: 'cloud storage',
    marks: 2,
    explanation: 'Cloud storage platforms like Google Drive and OneDrive store files in remote data centers.'
  },
  {
    id: 'p1-q20',
    lessonId: 'p1_t1_l6',
    lessonTitle: 'Lesson 6: Cloud Computing',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'A backup is an extra copy of data saved to protect against loss if a device breaks.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 1.5,
    explanation: 'True — Backups allow recovery of important files from the cloud if your PC is lost or damaged.'
  },

  // Lesson 7-10: Meet, Databases, Queries & Digital Projects
  {
    id: 'p1-q21',
    lessonId: 'p1_t1_l7',
    lessonTitle: 'Lesson 7: Google Meet',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'The button used to share your computer screen during a Google Meet session is ........',
    options: ['Present now', 'Leave call', 'Join', 'Mute'],
    correctAnswer: 'Present now',
    marks: 2,
    explanation: 'Clicking Present now lets you share a window, tab, or your entire screen.'
  },
  {
    id: 'p1-q22',
    lessonId: 'p1_t1_l8',
    lessonTitle: 'Lesson 8: Database Design',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'In Microsoft Access, a column in a database table is called a ........ while a row is called a ........',
    options: ['field / record', 'record / field', 'query / form', 'cell / sheet'],
    correctAnswer: 'field / record',
    marks: 2,
    explanation: 'Columns represent Fields (one type of data) and rows represent Records (all data about one item).'
  },
  {
    id: 'p1-q23',
    lessonId: 'p1_t1_l8',
    lessonTitle: 'Lesson 8: Database Design',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'The primary key can repeat for two different records in the same table.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 1.5,
    explanation: 'False — The Primary Key (such as Student ID) must be unique for every single record.'
  },
  {
    id: 'p1-q24',
    lessonId: 'p1_t1_l9',
    lessonTitle: 'Lesson 9: Forms and Queries',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'With the ........ logical operator in a database query, BOTH conditions must be true.',
    options: ['And', 'Or', 'Not', 'None'],
    correctAnswer: 'And',
    marks: 2,
    explanation: 'And requires every condition to match; Or requires at least one condition to match.'
  },
  {
    id: 'p1-q25',
    lessonId: 'p1_t1_l9',
    lessonTitle: 'Lesson 9: Forms and Queries',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: 'The conditions of an Access query are typed inside the ........ row.',
    correctAnswer: 'Criteria',
    keywords: ['criteria'],
    marks: 2,
    explanation: 'In Query Design, filtering rules like > 45 are written in the Criteria row.'
  },
  {
    id: 'p1-q26',
    lessonId: 'p1_t1_l10',
    lessonTitle: 'Lesson 10: Your Digital Project',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Which sharing permission allows a team member only to see a shared Google Drive file without changing it?',
    options: ['Viewer', 'Editor', 'Owner', 'Organizer'],
    correctAnswer: 'Viewer',
    marks: 2,
    explanation: 'Viewer = read only; Commenter = write comments; Editor = edit and change the file.'
  },
  {
    id: 'p1-q27',
    lessonId: 'p1_t1_l10',
    lessonTitle: 'Lesson 10: Your Digital Project',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: 'Your team will make a project "Green School". Write which Google tool you will use for: (a) report, (b) survey chart, (c) presentation, and how to share files.',
    correctAnswer: '(a) Google Docs for the report; (b) Google Sheets for charts; (c) Google Slides for presentation. Save all files in a Google Drive folder and click Share (Editor for team members, Viewer for teacher).',
    keywords: ['docs', 'sheets', 'slides', 'drive', 'share', 'editor', 'viewer'],
    marks: 4,
    explanation: 'From Model Exam 1 Practical Question — Dr. Mohamed Ramadan Prep 1 Review Booklet.'
  },
  {
    id: 'p1-q28',
    lessonId: 'p1_t1_l9',
    lessonTitle: 'Lesson 9: Forms and Queries',
    questionType: 'short_answer',
    difficulty: 'hard',
    questionText: 'A Students table has: Sara (Arabic 42, English 47), Omar (Arabic 39, English 44), Mona (Arabic 46, English 49). (a) Which names appear in "Arabic > 40"? (b) Which names appear in "English > 45 And Arabic < 45"?',
    correctAnswer: '(a) Sara (42) and Mona (46). (b) Only Sara appears because English 47 > 45 AND Arabic 42 < 45 (Mona fails Arabic < 45; Omar fails English > 45).',
    keywords: ['sara', 'mona', '42', '46', '47'],
    marks: 4,
    explanation: 'From Model Exam 2 Practical Question — Dr. Mohamed Ramadan Prep 1 Review Booklet.'
  }
];

export function getPrep1ExamQuestions(examId: string = 'prep1-term1', limit: number = 16): ExamQuestion[] {
  return PREP1_ICT_TERM1_BANK.slice(0, limit).map((q, idx) => ({
    id: `p1-${examId}-${idx + 1}`,
    examId,
    questionType: q.questionType,
    questionText: q.questionText,
    options: q.options ? [...q.options] : [],
    correctAnswer: q.correctAnswer,
    keywords: q.keywords ? [...q.keywords] : undefined,
    lessonId: q.lessonId,
    lessonTitle: q.lessonTitle,
    unitNumber: 1,
    difficulty: q.difficulty,
    marks: q.marks,
    explanation: q.explanation
  }));
}

export function getPrep1QuestionBankItems(): QuestionBankItem[] {
  return PREP1_ICT_TERM1_BANK.map(q => ({
    id: q.id,
    courseId: 'ict-prep1-en',
    courseName: 'ICT First Preparatory — Final Review (Term 1)',
    topic: q.lessonTitle,
    gradeLevel: 'الصف الأول الإعدادي',
    unitNumber: 1,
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
