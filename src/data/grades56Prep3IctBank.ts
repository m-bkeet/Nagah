import { ExamQuestion, QuestionBankItem } from '../types';

export interface CurriculumLessonSummary {
  lessonId: string;
  gradeKey: 'grade5' | 'grade6' | 'prep3';
  unitNumber: number;
  lessonNumber: number;
  titleEn: string;
  titleAr: string;
  keyPointsEn: string[];
  keyPointsAr: string[];
  keyTerms: { term: string; meaningAr: string }[];
}

export interface CurriculumBankQuestion {
  id: string;
  gradeKey: 'grade5' | 'grade6' | 'prep3';
  unitNumber: number;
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

// =========================================================================
// GRADE 5 ICT (LANGUAGES - PONY / MOE 2026/2027)
// =========================================================================
export const GRADE5_ICT_SUMMARIES: CurriculumLessonSummary[] = [
  {
    lessonId: 'g5_t1_u1_l1',
    gradeKey: 'grade5',
    unitNumber: 1,
    lessonNumber: 1,
    titleEn: 'Lesson 1: Digital Research & Office Tools',
    titleAr: 'الدرس 1: أدوات البحث والتوثيق الرقمي وبرامج الأوفيس',
    keyPointsEn: [
      'Researchers and students use MS Word (reports), MS Excel (graphs & tables), and PowerPoint (presentations).',
      'Formal communication uses Email & Letters; quick team collaboration uses Zoom and WhatsApp.',
      'Virtual tours and online educational platforms help students explore historical sites and museums worldwide.'
    ],
    keyPointsAr: [
      'يستخدم الطلاب والباحثون برامج Word للتقارير وExcel للجداول والرسوم وPowerPoint للعروض.',
      'التواصل الرسمي يتم عبر البريد الإلكتروني والرسائل، والتعاون السريع عبر Zoom وWhatsApp.',
      'الجولات الافتراضية تساعد الطلاب على استكشاف المواقع الأثرية والمتاحف عن بُعد.'
    ],
    keyTerms: [
      { term: 'MS PowerPoint', meaningAr: 'برنامج إعداد العروض التقديمية والشرائح' },
      { term: 'Zoom / WhatsApp', meaningAr: 'أدوات تواصل واجتماعات افتراضية سريعة' }
    ]
  },
  {
    lessonId: 'g5_t1_u1_l2',
    gradeKey: 'grade5',
    unitNumber: 1,
    lessonNumber: 2,
    titleEn: 'Lesson 2: Computer Accessories & Storage Units',
    titleAr: 'الدرس 2: الملحقات الرقمية ووحدات قياس البيانات',
    keyPointsEn: [
      'Accessories: Flash Memory, External Hard Drive, Ethernet Cable (wired connection), Ethernet Port, HDMI Cable (audio & video).',
      'Data size ladder: Bit (0 or 1) -> Byte (8 bits = 1 character) -> KB (1024 B) -> MB (1024 KB) -> GB (1024 MB) -> TB (1024 GB).',
      'Internet speed is measured in Mbps (Megabits per second); CPU speed is measured in GHz (Gigahertz).'
    ],
    keyPointsAr: [
      'الملحقات: الفلاشة، الهارد الخارجي، كابل الإيثرنت، منفذ الإيثرنت، وكابل HDMI لنقل الصوت والصورة.',
      'وحدات التخزين: Bit ثم Byte (8 بت) ثم KB ثم MB ثم GB ثم TB.',
      'سرعة الإنترنت تقاس بالميجابت في الثانية (Mbps) وسرعة المعالج بالجيجاهرتز (GHz).'
    ],
    keyTerms: [
      { term: 'HDMI', meaningAr: 'كابل ينقل الصوت والصورة عالية الجودة' },
      { term: 'Mbps', meaningAr: 'وحدة قياس سرعة اتصال الإنترنت' }
    ]
  },
  {
    lessonId: 'g5_t1_u1_l3',
    gradeKey: 'grade5',
    unitNumber: 1,
    lessonNumber: 3,
    titleEn: 'Lesson 3: Computer Networks, Internet & Intranet',
    titleAr: 'الدرس 3: الشبكات والإنترنت والإنترانت وإنترنت الأشياء',
    keyPointsEn: [
      'A computer network connects devices to share files and peripherals (like printers).',
      'LAN (Local Area Network) connects devices in a small area (home/school lab); Internet is a global open network; Intranet is a private closed network for an organization.',
      'IoT (Internet of Things) connects smart home devices (smart fridge, speakers) over Wi-Fi; Bluetooth works over short wireless ranges.'
    ],
    keyPointsAr: [
      'الشبكة المحلية LAN تربط أجهزة معمل أو منزل؛ والإنترنت شبكة عالمية مفتوحة؛ والإنترانت شبكة داخلية مغلقة.',
      'إنترنت الأشياء IoT يربط الأجهزة المنزلية الذكية بالإنترنت عبر الواي فاي.',
      'البلوتوث تقنية لاسلكية قصيرة المدى لربط الهواتف بالسماعات.'
    ],
    keyTerms: [
      { term: 'Intranet', meaningAr: 'شبكة خاصة مغلقة تقتصر على موظفي مؤسسة أو طلاب مدرسة' },
      { term: 'IoT', meaningAr: 'إنترنت الأشياء: تحكم ذكي في الأجهزة عبر الشبكة' }
    ]
  },
  {
    lessonId: 'g5_t1_u1_l4',
    gradeKey: 'grade5',
    unitNumber: 1,
    lessonNumber: 4,
    titleEn: 'Lesson 4: Troubleshooting Connection & File Management',
    titleAr: 'الدرس 4–5: حل مشكلات الإنترنت وإدارة الملفات الرقمية',
    keyPointsEn: [
      'Troubleshooting steps: 1) Identify problem, 2) Plan possible ways, 3) Test each solution until solved, 4) Ask adult/teacher if unresolved.',
      'Digital files come from Scanners, Digital Cameras, QR codes, or Downloads; organize them in clear Sub-folders inside main Folders.',
      'Information sharing: Intranet is safer for internal team files; Internet/Excel shares visual charts with wider audiences.'
    ],
    keyPointsAr: [
      'خطوات حل المشكلة: تحديد المشكلة -> اقتراح حلول -> تجربة الحلول -> استشارة المعلم إذا استمرت.',
      'تنظيم الملفات الرقمية داخل مجلدات رئيسية وفرعية يسهل الوصول إليها وحمايتها.',
      'استخدام كابل Ethernet يمنح استقراراً أعلى من Wi-Fi عند بطء الإنترنت.'
    ],
    keyTerms: [
      { term: 'Folder / Sub-folder', meaningAr: 'مجلدات لتصنيف وترتيب الملفات الرقمية' },
      { term: 'Scanner', meaningAr: 'جهاز إدخال يحول الورق والصور إلى ملف رقمي' }
    ]
  },
  {
    lessonId: 'g5_t1_u2_l1',
    gradeKey: 'grade5',
    unitNumber: 2,
    lessonNumber: 1,
    titleEn: 'Lesson 5–6: Digital Safety, MFA, Scam Sites & Copyright',
    titleAr: 'الوحدة الثانية: حماية البيانات، كلمات المرور، المواقع الاحتيالية وحقوق النشر',
    keyPointsEn: [
      'Protect personal info (PII: address, birthday, passwords) and back up files regularly on external HDD or Cloud.',
      'Multi-Factor Authentication (MFA) requires 2+ verification ways; strong passwords contain 8+ mixed letters, numbers, and symbols.',
      'Phishing steals data via fake emails/sites; Smishing sends fake SMS. Copyright protects creators, while Public Domain / Creative Commons allow free licensed use with citation.'
    ],
    keyPointsAr: [
      'حماية البيانات الشخصية PII وأخذ نسخ احتياطية منتظمة على هارد خارجي أو السحابة.',
      'المصادقة متعددة العوامل MFA وكلمة المرور القوية تحمي الحسابات من الاختراق.',
      'التصيد Phishing يتم عبر البريد/المواقع المزيفة، وحقوق النشر تحفظ ملكية المؤلف مع وجوب ذكر المصدر (Citation).'
    ],
    keyTerms: [
      { term: 'Phishing / Smishing', meaningAr: 'التصيد الاحتيالي عبر البريد أو الرسائل النصية' },
      { term: 'Copyright', meaningAr: 'حقوق النشر التي تحمي أعمال المبدعين رقمياً' }
    ]
  }
];

export const GRADE5_ICT_BANK: CurriculumBankQuestion[] = [
  {
    id: 'g5-q1',
    gradeKey: 'grade5',
    unitNumber: 1,
    lessonId: 'g5_t1_u1_l1',
    lessonTitle: 'Lesson 1: Digital Research & Office Tools',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Which program is used to write formal research reports?',
    options: ['Microsoft Word', 'Microsoft Paint', 'Adobe Photoshop', 'Calculator'],
    correctAnswer: 'Microsoft Word',
    marks: 2,
    explanation: 'Word is used for writing formal reports; Excel is used for graphs; PowerPoint for presentations.'
  },
  {
    id: 'g5-q2',
    gradeKey: 'grade5',
    unitNumber: 1,
    lessonId: 'g5_t1_u1_l2',
    lessonTitle: 'Lesson 2: Computer Accessories & Storage Units',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Which cable transmits both high-definition audio and video between a laptop and a screen?',
    options: ['HDMI cable', 'Ethernet cable', 'USB power cable', 'Audio jack only'],
    correctAnswer: 'HDMI cable',
    marks: 2,
    explanation: 'HDMI (High-Definition Multimedia Interface) transmits audio and video simultaneously.'
  },
  {
    id: 'g5-q3',
    gradeKey: 'grade5',
    unitNumber: 1,
    lessonId: 'g5_t1_u1_l2',
    lessonTitle: 'Lesson 2: Computer Accessories & Storage Units',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '1 Byte equals .......... bits, which is enough to store one character.',
    options: ['8', 'Multi-Factor', 'Copyright', 'Bluetooth'],
    correctAnswer: '8',
    keywords: ['8', 'eight'],
    marks: 2,
    explanation: 'Each Byte consists of 8 Bits (binary digits 0 or 1).'
  },
  {
    id: 'g5-q4',
    gradeKey: 'grade5',
    unitNumber: 1,
    lessonId: 'g5_t1_u1_l2',
    lessonTitle: 'Lesson 2: Computer Accessories & Storage Units',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'A wired Ethernet connection is generally faster and more stable than a wireless Wi-Fi connection.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 2,
    explanation: 'Ethernet cables deliver stable, interference-free network speeds compared to Wi-Fi.'
  },
  {
    id: 'g5-q5',
    gradeKey: 'grade5',
    unitNumber: 1,
    lessonId: 'g5_t1_u1_l3',
    lessonTitle: 'Lesson 3: Computer Networks, Internet & Intranet',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'A private network restricted exclusively to people inside a single school or company is called an:',
    options: ['Intranet', 'Internet', 'World Wide Web', 'Router'],
    correctAnswer: 'Intranet',
    marks: 2,
    explanation: 'An Intranet is a closed private network, whereas the Internet is open to the entire world.'
  },
  {
    id: 'g5-q6',
    gradeKey: 'grade5',
    unitNumber: 1,
    lessonId: 'g5_t1_u1_l3',
    lessonTitle: 'Lesson 3: Computer Networks, Internet & Intranet',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'Which technology connects smart household devices (like a smart fridge or speaker) via Wi-Fi?',
    options: ['Internet of Things (IoT)', 'HDMI cable', 'Flash Memory', 'Scanner'],
    correctAnswer: 'Internet of Things (IoT)',
    marks: 2,
    explanation: 'IoT links everyday physical devices to the network so they can be controlled remotely.'
  },
  {
    id: 'g5-q7',
    gradeKey: 'grade5',
    unitNumber: 1,
    lessonId: 'g5_t1_u1_l4',
    lessonTitle: 'Lesson 4: Troubleshooting & File Management',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: 'What is the purpose of creating sub-folders inside a main folder on your computer?',
    correctAnswer: 'To organize, categorize, and find digital files quickly and easily.',
    keywords: ['organize', 'find', 'categorize', 'sort', 'easy'],
    marks: 3,
    explanation: 'Folders and sub-folders keep documents, images, and school projects structured.'
  },
  {
    id: 'g5-q8',
    gradeKey: 'grade5',
    unitNumber: 1,
    lessonId: 'g5_t1_u1_l4',
    lessonTitle: 'Lesson 4: Troubleshooting & File Management',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'A QR code can be scanned by a smartphone camera to access a webpage or digital information quickly.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 2,
    explanation: 'QR (Quick Response) codes convert links and information into scannable square matrices.'
  },
  {
    id: 'g5-q9',
    gradeKey: 'grade5',
    unitNumber: 2,
    lessonId: 'g5_t1_u2_l1',
    lessonTitle: 'Unit 2: Digital Safety, MFA & Copyright',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Phishing attempts sent via text messages (SMS) instead of email are known as:',
    options: ['Smishing', 'Copyright', 'Intranet', 'Bluetooth'],
    correctAnswer: 'Smishing',
    marks: 2,
    explanation: 'Smishing = SMS + Phishing, where attackers trick victims through fake mobile text messages.'
  },
  {
    id: 'g5-q10',
    gradeKey: 'grade5',
    unitNumber: 2,
    lessonId: 'g5_t1_u2_l1',
    lessonTitle: 'Unit 2: Digital Safety, MFA & Copyright',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: 'Using at least two methods to confirm your identity when logging in is called .......... Authentication.',
    options: ['8', 'Multi-Factor', 'Copyright', 'Bluetooth'],
    correctAnswer: 'Multi-Factor',
    keywords: ['multi-factor', 'multi factor', 'mfa', 'two-factor'],
    marks: 2,
    explanation: 'Multi-Factor Authentication (MFA) adds a second layer such as an SMS code on top of a password.'
  },
  {
    id: 'g5-q11',
    gradeKey: 'grade5',
    unitNumber: 2,
    lessonId: 'g5_t1_u2_l1',
    lessonTitle: 'Unit 2: Digital Safety, MFA & Copyright',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'You should use the exact same password for all your online accounts so you do not forget it.',
    options: ['False', 'True'],
    correctAnswer: 'False',
    marks: 2,
    explanation: 'Each account should have a unique strong password managed safely via a password manager.'
  },
  {
    id: 'g5-q12',
    gradeKey: 'grade5',
    unitNumber: 2,
    lessonId: 'g5_t1_u2_l1',
    lessonTitle: 'Unit 2: Digital Safety, MFA & Copyright',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: 'Mention two signs that help you identify a fake scam website.',
    correctAnswer: 'Spelling/grammar mistakes, suspicious URLs without HTTPS, and fake urgent prize offers.',
    keywords: ['spelling', 'grammar', 'url', 'https', 'prize', 'fake'],
    marks: 3,
    explanation: 'Scam sites often feature typos, lookalike URLs, and unrealistic rewards asking for personal data.'
  },
  {
    id: 'g5-q13',
    gradeKey: 'grade5',
    unitNumber: 2,
    lessonId: 'g5_t1_u2_l1',
    lessonTitle: 'Unit 2: Digital Safety, MFA & Copyright',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'Which Egyptian digital library provides free, trusted scientific and educational sources for students?',
    options: ['Egyptian Knowledge Bank (EKB)', 'Random social blogs', 'Unverified torrent sites', 'Spam links'],
    correctAnswer: 'Egyptian Knowledge Bank (EKB)',
    marks: 2,
    explanation: 'The EKB is Egypt\'s official peer-reviewed digital knowledge portal.'
  },
  {
    id: 'g5-q14',
    gradeKey: 'grade5',
    unitNumber: 1,
    lessonId: 'g5_t1_u1_l2',
    lessonTitle: 'Lesson 2: Computer Accessories & Storage Units',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'Which unit measures the speed of a network or internet connection?',
    options: ['Mbps (Megabits per second)', 'Kilobyte (KB)', 'Hertz (Hz)', 'Pixel'],
    correctAnswer: 'Mbps (Megabits per second)',
    marks: 2,
    explanation: 'Mbps measures how many megabits of data travel across the network each second.'
  },
  {
    id: 'g5-q15',
    gradeKey: 'grade5',
    unitNumber: 1,
    lessonId: 'g5_t1_u1_l4',
    lessonTitle: 'Lesson 4: Troubleshooting & File Management',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: 'In MS Excel, which formula calculates the total of cells A1 to A5?',
    correctAnswer: '=SUM(A1:A5)',
    keywords: ['=sum', 'sum', 'a1:a5'],
    marks: 3,
    explanation: 'Formulas in Excel begin with = followed by the function name SUM and range (A1:A5).'
  },
  {
    id: 'g5-q16',
    gradeKey: 'grade5',
    unitNumber: 2,
    lessonId: 'g5_t1_u2_l1',
    lessonTitle: 'Unit 2: Digital Safety, MFA & Copyright',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: 'The international legal protection given to creators over their digital works is called .......... .',
    options: ['8', 'Multi-Factor', 'Copyright', 'Bluetooth'],
    correctAnswer: 'Copyright',
    keywords: ['copyright'],
    marks: 2,
    explanation: 'Copyright protects original written, artistic, and software works from unauthorized copying.'
  },
  {
    id: 'g5-q17',
    gradeKey: 'grade5',
    unitNumber: 1,
    lessonId: 'g5_t1_u1_l3',
    lessonTitle: 'Lesson 3: Computer Networks, Internet & Intranet',
    questionType: 'fill_blanks',
    difficulty: 'easy',
    questionText: '.......... is a short-range wireless technology used to link mobile devices like headphones.',
    options: ['8', 'Multi-Factor', 'Copyright', 'Bluetooth'],
    correctAnswer: 'Bluetooth',
    keywords: ['bluetooth'],
    marks: 2,
    explanation: 'Bluetooth connects nearby wireless peripherals over short distances.'
  }
];

// =========================================================================
// GRADE 6 ICT (LANGUAGES - PONY / MOE 2026/2027)
// =========================================================================
export const GRADE6_ICT_SUMMARIES: CurriculumLessonSummary[] = [
  {
    lessonId: 'g6_t1_u1_l1',
    gradeKey: 'grade6',
    unitNumber: 1,
    lessonNumber: 1,
    titleEn: 'Lesson 1: Assistive Tech & Audio Graphs',
    titleAr: 'الدرس 1: التكنولوجيا المساعدة وتحويل الرسوم البيانية للصوت',
    keyPointsEn: [
      'Modern assistive technology converts complex STEM graphs and charts into audio frequencies for visually impaired learners.',
      'Inclusive educational platforms connect People of Determination with employment, mentorship, and STEM education.'
    ],
    keyPointsAr: [
      'تُحوّل التكنولوجيا المساعدة الحديثة الرسوم البيانية والمعادلات إلى ترددات صوتية لدعم ضعاف البصر والمكفوفين.',
      'تساعد المنصات الرقمية الشاملة ذوي الهمم في التعليم والتوظيف.'
    ],
    keyTerms: [
      { term: 'I-Stem', meaningAr: 'منصة شاملة لدعم ذوي الهمم في المجالات التقنية' },
      { term: 'Audio Graphs', meaningAr: 'تحويل المنحنيات البيانية إلى نغمات صوتية' }
    ]
  },
  {
    lessonId: 'g6_t1_u1_l2',
    gradeKey: 'grade6',
    unitNumber: 1,
    lessonNumber: 2,
    titleEn: 'Lesson 2: Computer Network Devices (Modem, Switch, Router)',
    titleAr: 'الدرس 2: أجهزة الشبكات (المودم والمحول والراوتر)',
    keyPointsEn: [
      'Wired networks use Ethernet cables; Wireless networks connect via Wi-Fi radio waves.',
      'Modem converts ISP signals into digital signals; Switch intelligently sends data ONLY to a specific destination device; Router connects local networks to the Internet.'
    ],
    keyPointsAr: [
      'الشبكات السلكية تستخدم كابلات Ethernet واللاسلكية تعتمد على Wi-Fi.',
      'المودم يحول إشارة مزود الخدمة، المحول Switch يرسل البيانات للجهاز المقصود فقط، والراوتر يربط الشبكة بالإنترنت.'
    ],
    keyTerms: [
      { term: 'Modem', meaningAr: 'جهاز يحول إشارة الإنترنت من مزود الخدمة إلى بيانات رقمية' },
      { term: 'Switch', meaningAr: 'جهاز ذكي يرسل البيانات إلى جهاز محدد داخل الشبكة' }
    ]
  },
  {
    lessonId: 'g6_t1_u1_l3',
    gradeKey: 'grade6',
    unitNumber: 1,
    lessonNumber: 3,
    titleEn: 'Lesson 3–4: AI, VR, AR & Futuristic Technology',
    titleAr: 'الدرس 3–4: الذكاء الاصطناعي والواقع الافتراضي والمعزز',
    keyPointsEn: [
      'AI (Artificial Intelligence) enables machines to learn, predict, and solve problems like humans (voice assistants, face unlock).',
      'VR (Virtual Reality) creates a completely simulated 3D digital world using a VR headset; AR (Augmented Reality) overlays 3D digital objects onto the real world using a phone camera.'
    ],
    keyPointsAr: [
      'الذكاء الاصطناعي AI يحاكي القدرات البشرية في التعلم وحل المشكلات.',
      'الواقع الافتراضي VR بيئة رقمية كاملة عبر نظارة خاصة، والواقع المعزز AR يدمج مجسمات رقمية مع الواقع الحقيقي.'
    ],
    keyTerms: [
      { term: 'Virtual Reality (VR)', meaningAr: 'بيئة افتراضية محاكاة بالكامل عبر نظارة VR' },
      { term: 'Augmented Reality (AR)', meaningAr: 'إضافة عناصر رقمية ثلاثية الأبعاد فوق العالم الحقيقي' }
    ]
  },
  {
    lessonId: 'g6_t1_u1_l6',
    gradeKey: 'grade6',
    unitNumber: 1,
    lessonNumber: 6,
    titleEn: 'Lesson 6–7: Operating Systems (Windows, Linux, Android, iOS) & HTML',
    titleAr: 'الدرس 6–8: أنظمة التشغيل ولغة تصميم المواقع HTML',
    keyPointsEn: [
      'Desktop OS: Windows (proprietary/closed source), macOS (Apple computers), Linux (Open Source). Mobile OS: Android (open-source base), iOS (Apple phones).',
      'HTML (HyperText Markup Language) structures web pages using tags: <h1> (largest heading), <p> (paragraph), <strong> (bold), <a> (hyperlink), <img> (image).'
    ],
    keyPointsAr: [
      'أنظمة الحاسوب: Windows وmacOS وLinux مفتوح المصدر؛ والهواتف: Android وiOS.',
      'لغة HTML تبني صفحات الويب عبر الوسوم مثل <h1> للعناوين و<p> للفقرات و<a> للروابط.'
    ],
    keyTerms: [
      { term: 'Open Source', meaningAr: 'برمجيات مفتوحة المصدر يمكن قراءة وتعديل كودها مثل Linux' },
      { term: '<h1> ... <h6>', meaningAr: 'وسوم العناوين الرئيسية والفرعية في HTML' }
    ]
  },
  {
    lessonId: 'g6_t1_u2_l1',
    gradeKey: 'grade6',
    unitNumber: 2,
    lessonNumber: 1,
    titleEn: 'Unit 2: Cybersecurity, Malware, Copyright & Cloud Storage',
    titleAr: 'الوحدة الثانية: الأمن السيبراني والبرمجيات الخبيثة والحوسبة السحابية',
    keyPointsEn: [
      'Malware threats: Ransomware (locks files for money), Scareware (fake virus warnings), Spoofing (impersonating trusted senders).',
      'Cloud Computing (Microsoft 365 / OneDrive / Google Drive) stores and shares files online with anytime, anywhere access.'
    ],
    keyPointsAr: [
      'التهديدات: فيروس الفدية Ransomware وبرامج التخويف Scareware والانتحال Spoofing.',
      'الحوسبة السحابية (OneDrive / Google Drive) تتيح تخزين ومشاركة الملفات بأمان من أي مكان.'
    ],
    keyTerms: [
      { term: 'Ransomware', meaningAr: 'برنامج خبيث يشفر الملفات ويطلب فدية مالية لفتحها' },
      { term: 'OneDrive', meaningAr: 'خدمة التخزين السحابي من مايكروسوفت ضمن Microsoft 365' }
    ]
  }
];

export const GRADE6_ICT_BANK: CurriculumBankQuestion[] = [
  {
    id: 'g6-q1',
    gradeKey: 'grade6',
    unitNumber: 1,
    lessonId: 'g6_t1_u1_l1',
    lessonTitle: 'Lesson 1: Assistive Tech & Audio Graphs',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Advanced assistive software for visually impaired students converts STEM graphs into:',
    options: ['Audio frequencies', 'Printed posters only', 'Video games', 'Paper maps'],
    correctAnswer: 'Audio frequencies',
    marks: 2,
    explanation: 'His software allows blind and visually impaired students to hear changes in mathematical graphs.'
  },
  {
    id: 'g6-q2',
    gradeKey: 'grade6',
    unitNumber: 1,
    lessonId: 'g6_t1_u1_l2',
    lessonTitle: 'Lesson 2: Computer Network Devices',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Which network device sends data directly ONLY to the specific target computer on a LAN?',
    options: ['Switch', 'Hub', 'Modem', 'Scanner'],
    correctAnswer: 'Switch',
    marks: 2,
    explanation: 'Unlike a Hub, a Switch directs packets only to the intended destination port, reducing network congestion.'
  },
  {
    id: 'g6-q3',
    gradeKey: 'grade6',
    unitNumber: 1,
    lessonId: 'g6_t1_u1_l2',
    lessonTitle: 'Lesson 2: Computer Network Devices',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: 'A .......... converts signals from the Internet Service Provider (ISP) into digital data usable by devices.',
    options: ['Modem', '<p>', 'Router', 'OneDrive'],
    correctAnswer: 'Modem',
    keywords: ['modem'],
    marks: 2,
    explanation: 'Modem stands for Modulator-Demodulator and bridges your ISP line with your local router/network.'
  },
  {
    id: 'g6-q4',
    gradeKey: 'grade6',
    unitNumber: 1,
    lessonId: 'g6_t1_u1_l3',
    lessonTitle: 'Lesson 3: AI, VR & AR',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Which technology blocks out the real world and places the user inside a complete 3D computer-generated environment?',
    options: ['Virtual Reality (VR)', 'Augmented Reality (AR)', 'HTML', 'Ethernet'],
    correctAnswer: 'Virtual Reality (VR)',
    marks: 2,
    explanation: 'VR headsets immerse users completely in a simulated 3D virtual world.'
  },
  {
    id: 'g6-q5',
    gradeKey: 'grade6',
    unitNumber: 1,
    lessonId: 'g6_t1_u1_l3',
    lessonTitle: 'Lesson 3: AI, VR & AR',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Augmented Reality (AR) combines digital 3D objects with the real physical world using a smartphone camera.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 2,
    explanation: 'AR overlays virtual elements onto live camera views of the real environment.'
  },
  {
    id: 'g6-q6',
    gradeKey: 'grade6',
    unitNumber: 1,
    lessonId: 'g6_t1_u1_l6',
    lessonTitle: 'Lesson 6–7: Operating Systems & HTML',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'Which desktop operating system is Open-Source, allowing programmers to inspect and modify its source code?',
    options: ['Linux', 'Windows', 'macOS', 'iOS'],
    correctAnswer: 'Linux',
    marks: 2,
    explanation: 'Linux is a well-known open-source operating system, whereas Windows and macOS are closed/proprietary.'
  },
  {
    id: 'g6-q7',
    gradeKey: 'grade6',
    unitNumber: 1,
    lessonId: 'g6_t1_u1_l6',
    lessonTitle: 'Lesson 6–7: Operating Systems & HTML',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'In HTML, which tag creates the largest main heading on a web page?',
    options: ['<h1>', '<h6>', '<p>', '<strong>'],
    correctAnswer: '<h1>',
    marks: 2,
    explanation: '<h1> defines the highest-level, largest heading in an HTML document.'
  },
  {
    id: 'g6-q8',
    gradeKey: 'grade6',
    unitNumber: 1,
    lessonId: 'g6_t1_u1_l6',
    lessonTitle: 'Lesson 6–7: Operating Systems & HTML',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: 'In HTML, the .......... tag is used to write a standard paragraph of text.',
    options: ['Modem', '<p>', 'Router', 'OneDrive'],
    correctAnswer: '<p>',
    keywords: ['<p>', 'p'],
    marks: 2,
    explanation: 'The <p> element stands for Paragraph.'
  },
  {
    id: 'g6-q9',
    gradeKey: 'grade6',
    unitNumber: 2,
    lessonId: 'g6_t1_u2_l1',
    lessonTitle: 'Unit 2: Cybersecurity & Cloud Storage',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'A dangerous type of malware that locks or encrypts your files and demands money to unlock them is called:',
    options: ['Ransomware', 'Scareware', 'Firewall', 'Antivirus'],
    correctAnswer: 'Ransomware',
    marks: 2,
    explanation: 'Ransomware holds user files hostage until a ransom payment is demanded.'
  },
  {
    id: 'g6-q10',
    gradeKey: 'grade6',
    unitNumber: 2,
    lessonId: 'g6_t1_u2_l1',
    lessonTitle: 'Unit 2: Cybersecurity & Cloud Storage',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Cloud computing allows users to access their OneDrive or Google Drive files from multiple devices.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 2,
    explanation: 'Cloud storage synchronizes files online so they are accessible anywhere with Internet access.'
  },
  {
    id: 'g6-q11',
    gradeKey: 'grade6',
    unitNumber: 2,
    lessonId: 'g6_t1_u2_l1',
    lessonTitle: 'Unit 2: Cybersecurity & Cloud Storage',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: 'What is Multi-Factor Authentication (MFA), and give one example of a second factor?',
    correctAnswer: 'Verifying identity with two or more factors, such as a password plus a one-time SMS code (OTP) or fingerprint.',
    keywords: ['two', 'password', 'otp', 'sms', 'fingerprint', 'biometric', 'factor'],
    marks: 3,
    explanation: 'MFA combines something you know (password) with something you have (OTP) or are (biometrics).'
  },
  {
    id: 'g6-q12',
    gradeKey: 'grade6',
    unitNumber: 1,
    lessonId: 'g6_t1_u1_l6',
    lessonTitle: 'Lesson 6–7: Operating Systems & HTML',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: 'Explain the difference between Closed-Source and Open-Source software with an example.',
    correctAnswer: 'Closed-source code cannot be viewed or edited by users (e.g., Windows), while open-source code can be freely viewed and modified (e.g., Linux).',
    keywords: ['code', 'modified', 'linux', 'windows', 'view', 'edit'],
    marks: 3,
    explanation: 'Open-source licenses allow community inspection and customization of the source code.'
  },
  {
    id: 'g6-q13',
    gradeKey: 'grade6',
    unitNumber: 2,
    lessonId: 'g6_t1_u2_l1',
    lessonTitle: 'Unit 2: Cybersecurity & Cloud Storage',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Which HTML tag makes enclosed text appear in BOLD?',
    options: ['<strong>', '<i>', '<a>', '<h6>'],
    correctAnswer: '<strong>',
    marks: 2,
    explanation: '<strong> emphasizes important text and displays it in bold.'
  },
  {
    id: 'g6-q14',
    gradeKey: 'grade6',
    unitNumber: 2,
    lessonId: 'g6_t1_u2_l1',
    lessonTitle: 'Unit 2: Cybersecurity & Cloud Storage',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Fake warnings claiming your computer is infected to trick you into downloading a bogus program are called Scareware.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 2,
    explanation: 'Scareware uses fear tactics to manipulate users into installing malware or paying for fake tools.'
  },
  {
    id: 'g6-q15',
    gradeKey: 'grade6',
    unitNumber: 1,
    lessonId: 'g6_t1_u1_l2',
    lessonTitle: 'Lesson 2: Computer Network Devices',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: 'A .......... acts as a gateway that connects different networks and directs Internet traffic.',
    options: ['Modem', '<p>', 'Router', 'OneDrive'],
    correctAnswer: 'Router',
    keywords: ['router'],
    marks: 2,
    explanation: 'A Router connects local networks to the wider Internet.'
  },
  {
    id: 'g6-q16',
    gradeKey: 'grade6',
    unitNumber: 2,
    lessonId: 'g6_t1_u2_l1',
    lessonTitle: 'Unit 2: Cybersecurity & Cloud Storage',
    questionType: 'fill_blanks',
    difficulty: 'easy',
    questionText: 'Microsoft .......... is a cloud storage service included in Microsoft 365 to save and share files online.',
    options: ['Modem', '<p>', 'Router', 'OneDrive'],
    correctAnswer: 'OneDrive',
    keywords: ['onedrive', 'one drive'],
    marks: 2,
    explanation: 'OneDrive stores user files safely in the cloud for access across devices.'
  }
];

// =========================================================================
// PREP 3 ICT & AI (LANGUAGES - OFFICIAL 2026/2027 CURRICULUM)
// Computational Thinking, AI Algorithms, Python & Cybersecurity
// =========================================================================
export const PREP3_ICT_2027_SUMMARIES: CurriculumLessonSummary[] = [
  {
    lessonId: 'p3_t1_u1_l1',
    gradeKey: 'prep3',
    unitNumber: 1,
    lessonNumber: 1,
    titleEn: 'Lesson 1: Computational Thinking and Problem Solving',
    titleAr: 'الدرس 1: التفكير الحاسوبي وحل المشكلات',
    keyPointsEn: [
      'Four Pillars of Computational Thinking: 1) Decomposition (breaking big problems into small parts), 2) Pattern Recognition (finding similarities/trends), 3) Abstraction (focusing on essential details and ignoring noise), 4) Algorithm Design (step-by-step logical instructions).',
      'Problem-solving steps: Understand problem -> Identify Inputs & Outputs -> Write Algorithm -> Convert to Python Code -> Test & Debug.'
    ],
    keyPointsAr: [
      'ركائز التفكير الحاسوبي الأربع: التجزئة (Decomposition)، التعرف على الأنماط (Pattern Recognition)، التجريد (Abstraction)، وتصميم الخوارزميات (Algorithms).',
      'خطوات حل المشكلة: فهم المسألة -> تحديد المدخلات والمخرجات -> الخوارزمية -> الكود -> الاختبار.'
    ],
    keyTerms: [
      { term: 'Decomposition', meaningAr: 'تقسيم المشكلة المعقدة إلى أجزاء صغيرة يسهل حلها' },
      { term: 'Abstraction', meaningAr: 'التركيز على التفاصيل الأساسية وإهمال التفاصيل غير المهمة' }
    ]
  },
  {
    lessonId: 'p3_t1_u1_l2',
    gradeKey: 'prep3',
    unitNumber: 1,
    lessonNumber: 2,
    titleEn: 'Lesson 2: AI Algorithms (Traditional vs Machine Learning)',
    titleAr: 'الدرس 2: خوارزميات الذكاء الاصطناعي وتعلم الآلة',
    keyPointsEn: [
      'Traditional Programming: Data + Hardcoded Rules -> Answers. Machine Learning (AI): Data + Answers -> Discovered Rules/Model.',
      'AI Datasets: Training Dataset (~70-80% to teach model), Validation Dataset (to tune & prevent overfitting), Testing Dataset (unseen data to measure accuracy).'
    ],
    keyPointsAr: [
      'البرمجة التقليدية: بيانات + قواعد = نتائج؛ بينما تعلم الآلة: بيانات + أمثلة = يستنتج النموذج القواعد.',
      'تقسيم البيانات: مجموعة التدريب Training ومجموعة التحقق Validation ومجموعة الاختبار Testing.'
    ],
    keyTerms: [
      { term: 'Training Dataset', meaningAr: 'مجموعة البيانات الكبرى التي يتعلم منها نموذج الذكاء الاصطناعي' },
      { term: 'Overfitting', meaningAr: 'حفظ النموذج لبيانات التدريب بدلاً من التعميم' }
    ]
  },
  {
    lessonId: 'p3_t1_u1_l3',
    gradeKey: 'prep3',
    unitNumber: 1,
    lessonNumber: 3,
    titleEn: 'Lesson 3: Strings and Lists in Python',
    titleAr: 'الدرس 3: السلاسل النصية (Strings) والقوائم (Lists) في Python',
    keyPointsEn: [
      'Strings (str) use single or double quotes; indexing ALWAYS starts at 0 (word[0] gives first character); len(word) returns length; + joins strings.',
      'Lists ([]) are ordered, changeable collections. Common methods: .append(x) adds to end, .remove(x) deletes value, .sort() sorts ascending.'
    ],
    keyPointsAr: [
      'السلاسل النصية Strings يبدأ فهرسها Index من الصفر 0، والدالة len() تعيد عدد الأحرف.',
      'القوائم Lists مرنة وقابلة للتعديل: append للإضافة، remove للحذف، وsort للترتيب.'
    ],
    keyTerms: [
      { term: 'Zero-based Indexing', meaningAr: 'بداية ترقيم العناصر في بايثون دائماً من 0' },
      { term: 'list.append()', meaningAr: 'دالة تضيف عنصراً جديداً في نهاية القائمة' }
    ]
  },
  {
    lessonId: 'p3_t1_u1_l4',
    gradeKey: 'prep3',
    unitNumber: 1,
    lessonNumber: 4,
    titleEn: 'Lesson 4: Functions with Parameters in Python',
    titleAr: 'الدرس 4: الدوال ذات المعاملات (Functions with Parameters) في Python',
    keyPointsEn: [
      'Functions are defined with the def keyword: def greet(name): followed by indented code.',
      'Parameters are variable names inside the function definition; Arguments are actual values passed during the call; return sends a value back.'
    ],
    keyPointsAr: [
      'تُعرّف الدالة بكلمة def مع مراعاة المسافات البادئة Indentation.',
      'المعاملات Parameters تستقبل القيم عند استدعاء الدالة، وكلمة return ترجع النتيجة.'
    ],
    keyTerms: [
      { term: 'def keyword', meaningAr: 'كلمة مفتاحية لتعريف الدوال في لغة Python' },
      { term: 'return', meaningAr: 'تعيد ناتج الدالة إلى موضع استدعائها' }
    ]
  },
  {
    lessonId: 'p3_t1_u1_l5',
    gradeKey: 'prep3',
    unitNumber: 1,
    lessonNumber: 5,
    titleEn: 'Lesson 5: Handling User Input Errors in Python (try / except)',
    titleAr: 'الدرس 5: معالجة أخطاء مدخلات المستخدم والاستثناءات (try / except)',
    keyPointsEn: [
      'Programs can crash when users enter invalid data (e.g. typing text into int(input()), causing ValueError, or dividing by 0 -> ZeroDivisionError).',
      'try / except blocks catch runtime errors gracefully so the program shows a helpful message instead of crashing.'
    ],
    keyPointsAr: [
      'أخطاء الإدخال مثل كتابة نص بدلاً من رقم (ValueError) أو القسمة على صفر (ZeroDivisionError).',
      'كتلة try / except تلتقط الأخطاء بأمان وتمنع توقف البرنامج المفاجئ.'
    ],
    keyTerms: [
      { term: 'try / except', meaningAr: 'بنية لالتقاط ومعالجة أخطاء التشغيل في Python' },
      { term: 'ValueError', meaningAr: 'خطأ يحدث عند إدخال قيمة بنوع بيانات غير مناسب' }
    ]
  },
  {
    lessonId: 'p3_t1_u2_l1',
    gradeKey: 'prep3',
    unitNumber: 2,
    lessonNumber: 1,
    titleEn: 'Unit 2 Lesson 1: Prediction Using an AI Model',
    titleAr: 'الوحدة 2 الدرس 1: التنبؤ باستخدام نماذج الذكاء الاصطناعي',
    keyPointsEn: [
      'AI models learn from historical Features (inputs) and Labels (outcomes) to predict future trends (Classification = category, Regression = number).',
      'Clean, accurate training data improves prediction accuracy ("Garbage In, Garbage Out").'
    ],
    keyPointsAr: [
      'تتعلم نماذج الذكاء الاصطناعي من الخصائص Features لتتوقع فئة (Classification) أو قيمة رقمية (Regression).',
      'جودة البيانات النظيفة شرط أساسي لدقة التنبؤات.'
    ],
    keyTerms: [
      { term: 'Classification vs Regression', meaningAr: 'التصنيف (توقع فئة) مقابل الانحدار (توقع رقم مستمر)' }
    ]
  },
  {
    lessonId: 'p3_t1_u2_l2',
    gradeKey: 'prep3',
    unitNumber: 2,
    lessonNumber: 2,
    titleEn: 'Unit 2 Lesson 2: AI, Cybersecurity & Intellectual Property',
    titleAr: 'الوحدة 2 الدرس 2: الذكاء الاصطناعي وحقوق الملكية الفكرية والأمن السيبراني',
    keyPointsEn: [
      'Intellectual Property (IP) protects original writing, code, art, and inventions; training AI on copyrighted works raises legal and ethical questions.',
      'Deepfakes and AI phishing require strong cybersecurity verification, source checking, and responsible human oversight.'
    ],
    keyPointsAr: [
      'الملكية الفكرية تحمي الأكواد والأعمال الإبداعية عند تدريب أو استخدام الذكاء الاصطناعي.',
      'مخاطر التزييف العميق Deepfakes تتطلب التحقق من المصادر والأمن السيبراني.'
    ],
    keyTerms: [
      { term: 'Intellectual Property', meaningAr: 'الحقوق القانونية لحماية الإبداعات والبرمجيات والأفكار' },
      { term: 'Deepfake', meaningAr: 'محتوى صوتي أو مرئي مزيف بدقة عالية بالذكاء الاصطناعي' }
    ]
  }
];

export const PREP3_ICT_2027_BANK: CurriculumBankQuestion[] = [
  {
    id: 'p3-q1',
    gradeKey: 'prep3',
    unitNumber: 1,
    lessonId: 'p3_t1_u1_l1',
    lessonTitle: 'Lesson 1: Computational Thinking and Problem Solving',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Which Computational Thinking pillar means breaking down a complex problem into smaller, easier parts?',
    options: ['Decomposition', 'Abstraction', 'Pattern Recognition', 'Debugging'],
    correctAnswer: 'Decomposition',
    marks: 2,
    explanation: 'Decomposition breaks large problems into manageable sub-tasks.'
  },
  {
    id: 'p3-q2',
    gradeKey: 'prep3',
    unitNumber: 1,
    lessonId: 'p3_t1_u1_l1',
    lessonTitle: 'Lesson 1: Computational Thinking and Problem Solving',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'Filtering out unnecessary details and focusing ONLY on essential information is called:',
    options: ['Abstraction', 'Decomposition', 'Concatenation', 'Overfitting'],
    correctAnswer: 'Abstraction',
    marks: 2,
    explanation: 'Abstraction removes irrelevant noise to highlight the core logic of the problem.'
  },
  {
    id: 'p3-q3',
    gradeKey: 'prep3',
    unitNumber: 1,
    lessonId: 'p3_t1_u1_l2',
    lessonTitle: 'Lesson 2: AI Algorithms',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'How does Machine Learning differ from Traditional Programming?',
    options: [
      'Machine Learning takes Data + Answers to discover Rules',
      'Machine Learning takes Rules + Hardcoded If statements only',
      'Traditional Programming needs zero rules',
      'Machine Learning cannot process numbers'
    ],
    correctAnswer: 'Machine Learning takes Data + Answers to discover Rules',
    marks: 2,
    explanation: 'Traditional code applies human-written rules; ML discovers rules by analyzing training data and answers.'
  },
  {
    id: 'p3-q4',
    gradeKey: 'prep3',
    unitNumber: 1,
    lessonId: 'p3_t1_u1_l2',
    lessonTitle: 'Lesson 2: AI Algorithms',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: 'In an AI workflow, the unseen dataset used to evaluate final model accuracy is the .......... dataset.',
    correctAnswer: 'Testing',
    keywords: ['testing', 'test'],
    marks: 2,
    explanation: 'Testing data is kept unseen during training to honestly measure accuracy.'
  },
  {
    id: 'p3-q5',
    gradeKey: 'prep3',
    unitNumber: 1,
    lessonId: 'p3_t1_u1_l3',
    lessonTitle: 'Lesson 3: Strings and Lists in Python',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'In Python, if word = "Python", what is the output of print(word[0])?',
    options: ['P', 'y', 'n', '0'],
    correctAnswer: 'P',
    marks: 2,
    explanation: 'Python strings are zero-indexed, so index [0] returns the very first character ("P").'
  },
  {
    id: 'p3-q6',
    gradeKey: 'prep3',
    unitNumber: 1,
    lessonId: 'p3_t1_u1_l3',
    lessonTitle: 'Lesson 3: Strings and Lists in Python',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Which Python list method adds a new item to the end of a list?',
    options: ['append()', 'remove()', 'sort()', 'len()'],
    correctAnswer: 'append()',
    marks: 2,
    explanation: 'list.append(item) appends a new element to the end of the list.'
  },
  {
    id: 'p3-q7',
    gradeKey: 'prep3',
    unitNumber: 1,
    lessonId: 'p3_t1_u1_l3',
    lessonTitle: 'Lesson 3: Strings and Lists in Python',
    questionType: 'fill_blanks',
    difficulty: 'easy',
    questionText: 'In Python, the .......... function returns the number of characters in a string or items in a list.',
    correctAnswer: 'len()',
    keywords: ['len', 'len()'],
    marks: 2,
    explanation: 'len(sequence) returns the integer length of strings, lists, and tuples.'
  },
  {
    id: 'p3-q8',
    gradeKey: 'prep3',
    unitNumber: 1,
    lessonId: 'p3_t1_u1_l4',
    lessonTitle: 'Lesson 4: Functions with Parameters in Python',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: 'Which Python keyword is used to define a new function?',
    options: ['def', 'func', 'function', 'define'],
    correctAnswer: 'def',
    marks: 2,
    explanation: 'Every custom function in Python begins with def function_name(parameters):'
  },
  {
    id: 'p3-q9',
    gradeKey: 'prep3',
    unitNumber: 1,
    lessonId: 'p3_t1_u1_l4',
    lessonTitle: 'Lesson 4: Functions with Parameters in Python',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Indentation is mandatory in Python to indicate the body of a function or loop.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 2,
    explanation: 'Python uses consistent whitespace indentation instead of curly braces to define code blocks.'
  },
  {
    id: 'p3-q10',
    gradeKey: 'prep3',
    unitNumber: 1,
    lessonId: 'p3_t1_u1_l5',
    lessonTitle: 'Lesson 5: Handling User Input Errors in Python',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: 'Which Python statement block catches user input errors safely without crashing the program?',
    options: ['try ... except', 'if ... loop', 'def ... return', 'for ... in'],
    correctAnswer: 'try ... except',
    marks: 2,
    explanation: 'Code that might raise an error runs inside try, and errors are caught inside except.'
  },
  {
    id: 'p3-q11',
    gradeKey: 'prep3',
    unitNumber: 1,
    lessonId: 'p3_t1_u1_l5',
    lessonTitle: 'Lesson 5: Handling User Input Errors in Python',
    questionType: 'true_false',
    difficulty: 'medium',
    questionText: 'Entering letters such as "abc" into int(input()) triggers a ValueError in Python.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 2,
    explanation: 'int() cannot convert non-numeric letters into an integer, so it raises a ValueError.'
  },
  {
    id: 'p3-q12',
    gradeKey: 'prep3',
    unitNumber: 2,
    lessonId: 'p3_t1_u2_l1',
    lessonTitle: 'Unit 2 Lesson 1: Prediction Using an AI Model',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: 'Explain the difference between Classification and Regression in AI prediction.',
    correctAnswer: 'Classification predicts a discrete category (e.g., spam/not spam), while Regression predicts a continuous numeric value (e.g., house price or temperature).',
    keywords: ['category', 'class', 'number', 'numeric', 'continuous', 'discrete'],
    marks: 3,
    explanation: 'Classification outputs categories/labels, whereas Regression outputs continuous numbers.'
  },
  {
    id: 'p3-q13',
    gradeKey: 'prep3',
    unitNumber: 2,
    lessonId: 'p3_t1_u2_l2',
    lessonTitle: 'Unit 2 Lesson 2: AI & Intellectual Property',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: 'What is a Deepfake, and why is it a cybersecurity risk?',
    correctAnswer: 'AI-generated realistic fake audio or video that impersonates real people to spread misinformation or commit fraud.',
    keywords: ['fake', 'ai', 'video', 'audio', 'impersonate', 'fraud', 'misinformation'],
    marks: 3,
    explanation: 'Deepfakes manipulate media to deceive victims or bypass voice/face trust.'
  },
  {
    id: 'p3-q14',
    gradeKey: 'prep3',
    unitNumber: 2,
    lessonId: 'p3_t1_u2_l2',
    lessonTitle: 'Unit 2 Lesson 2: AI & Intellectual Property',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: 'Intellectual Property laws protect creative works, software code, and inventions against unauthorized copying.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 2,
    explanation: 'IP law safeguards creators\' rights over original code, art, text, and inventions.'
  },
  {
    id: 'p3-q15',
    gradeKey: 'prep3',
    unitNumber: 1,
    lessonId: 'p3_t1_u1_l4',
    lessonTitle: 'Lesson 4: Functions with Parameters in Python',
    questionType: 'short_answer',
    difficulty: 'hard',
    questionText: 'Write a 2-line Python function named square(n) that returns n * n.',
    correctAnswer: 'def square(n):\n    return n * n',
    keywords: ['def', 'square', 'return', 'n * n'],
    marks: 3,
    explanation: 'Define with def square(n): and return n * n using proper indentation.'
  }
];

function mapBankToExamQuestions(
  bank: CurriculumBankQuestion[],
  examId: string,
  count?: number
): ExamQuestion[] {
  const sliced = typeof count === 'number' && count > 0 ? bank.slice(0, count) : bank;
  return sliced.map((q, idx) => ({
    id: `q-${examId}-${idx + 1}`,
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

export function getGrade5ExamQuestions(examId: string, count: number = 17, lessonId?: string): ExamQuestion[] {
  const filtered = lessonId && lessonId !== 'all'
    ? GRADE5_ICT_BANK.filter(q => q.lessonId === lessonId)
    : GRADE5_ICT_BANK;
  return mapBankToExamQuestions(filtered.length > 0 ? filtered : GRADE5_ICT_BANK, examId, count);
}

export function getGrade6ExamQuestions(examId: string, count: number = 16, lessonId?: string): ExamQuestion[] {
  const filtered = lessonId && lessonId !== 'all'
    ? GRADE6_ICT_BANK.filter(q => q.lessonId === lessonId)
    : GRADE6_ICT_BANK;
  return mapBankToExamQuestions(filtered.length > 0 ? filtered : GRADE6_ICT_BANK, examId, count);
}

export function getPrep3ExamQuestions(examId: string, count: number = 15, lessonId?: string): ExamQuestion[] {
  const filtered = lessonId && lessonId !== 'all'
    ? PREP3_ICT_2027_BANK.filter(q => q.lessonId === lessonId)
    : PREP3_ICT_2027_BANK;
  return mapBankToExamQuestions(filtered.length > 0 ? filtered : PREP3_ICT_2027_BANK, examId, count);
}

export function toQuestionBankItems(bank: CurriculumBankQuestion[], prefix: string): QuestionBankItem[] {
  return bank.map((q) => ({
    id: `${prefix}-${q.id}`,
    questionType: q.questionType,
    questionText: q.questionText,
    options: q.options ? [...q.options] : [],
    correctAnswer: q.correctAnswer,
    keywords: q.keywords ? [...q.keywords] : undefined,
    lessonId: q.lessonId,
    lessonTitle: q.lessonTitle,
    difficulty: q.difficulty,
    marks: q.marks,
    explanation: q.explanation
  }));
}
