/**
 * Official Sec 1 (الصف الأول الثانوي) Programming & AI 2026/2027 Term 1 Curriculum Pack
 * Aligned 100% with MOE_CURRICULA.sec1 in src/domain/curriculumRegistry.ts
 * 12 Lessons (Unit 1: 6 lessons, Unit 2: 6 lessons) + 36 Bilingual Exam Questions
 */

export interface Sec1LessonSummary {
  lessonId: string;
  unitNumber: 1 | 2;
  lessonNumber: number;
  titleEn: string;
  titleAr: string;
  keyPointsEn: string[];
  keyPointsAr: string[];
  keyTerms: Array<{ term: string; meaningAr: string }>;
}

export interface Sec1QuestionItem {
  id: string;
  lessonId: string;
  unitNumber: 1 | 2;
  questionType: 'mcq' | 'true_false' | 'fill_blanks' | 'short_answer';
  questionText: string;
  questionTextAr: string;
  options?: string[];
  optionsAr?: string[];
  correctAnswer: string;
  correctAnswerAr?: string;
  keywords?: string[];
  marks: number;
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string;
  explanationAr: string;
}

export const SEC1_ICT_TERM1_SUMMARIES: Sec1LessonSummary[] = [
  {
    lessonId: 's1_t1_u1_l1',
    unitNumber: 1,
    lessonNumber: 1,
    titleEn: 'Lesson 1: What is Information & Ethics',
    titleAr: 'الدرس 1: ما هي المعلومات؟ (البيانات والمعلومات والمعرفة وأخلاقيات المعلومات)',
    keyPointsEn: [
      'Data are raw facts; Information is processed data with meaning; Knowledge is actionable understanding built from information.',
      'Primary information comes directly from original sources; secondary information summarizes or analyzes primary sources.',
      'Information ethics require verifying credibility, respecting privacy, avoiding misinformation, and citing sources honestly.'
    ],
    keyPointsAr: [
      'البيانات حقائق خام، والمعلومات بيانات معالجة ذات معنى، والمعرفة فهم عملي يُبنى من المعلومات.',
      'المعلومات الأولية تأتي من المصدر الأصلي مباشرة، بينما المعلومات الثانوية تلخص أو تحلل مصادر أولية.',
      'تتطلب أخلاقيات المعلومات التحقق من المصداقية، واحترام الخصوصية، وتجنب الشائعات، وتوثيق المصادر بأمانة.'
    ],
    keyTerms: [
      { term: 'Data → Information → Knowledge', meaningAr: 'تدرج البيانات إلى معلومات ثم معرفة' },
      { term: 'Information Ethics', meaningAr: 'أخلاقيات تداول المعلومات الرقمية' }
    ]
  },
  {
    lessonId: 's1_t1_u1_l2',
    unitNumber: 1,
    lessonNumber: 2,
    titleEn: 'Lesson 2: Laws & Rights in Information Society',
    titleAr: 'الدرس 2: القوانين والحقوق في مجتمع المعلومات والملكية الفكرية',
    keyPointsEn: [
      'Intellectual Property Rights (IPR) include Copyright (creative works, code, articles) and Industrial Property (patents, trademarks).',
      'Creative Commons (CC) licenses let creators specify how others may share or reuse their work legally.',
      'Personal Data Protection laws regulate collecting, storing, and sharing citizens’ personal records only with clear consent.'
    ],
    keyPointsAr: [
      'تشمل حقوق الملكية الفكرية حقوق النشر (للمؤلفات والأكواد) والملكية الصناعية (كبراءات الاختراع والعلامات التجارية).',
      'تتيح رخص المشاع الإبداعي (Creative Commons) للمؤلفين تحديد شروط مشاركة أعمالهم قانونياً.',
      'تنظّم قوانين حماية البيانات الشخصية جمع وتخزين ومشاركة بيانات الأفراد بموافقة واضحة فقط.'
    ],
    keyTerms: [
      { term: 'Copyright', meaningAr: 'حقوق النشر والتأليف' },
      { term: 'Creative Commons (CC)', meaningAr: 'رخص المشاع الإبداعي' },
      { term: 'Personal Data Protection', meaningAr: 'حماية البيانات الشخصية' }
    ]
  },
  {
    lessonId: 's1_t1_u1_l3',
    unitNumber: 1,
    lessonNumber: 3,
    titleEn: 'Lesson 3: Information Security & Threats',
    titleAr: 'الدرس 3: أمن المعلومات (التهديدات والتدابير المضادة والأمن السيبراني)',
    keyPointsEn: [
      'The CIA Triad of Information Security stands for Confidentiality (secrecy), Integrity (accuracy/no tampering), and Availability (reliable access).',
      'Common threats include malware, phishing, password cracking, and unauthorized network sniffing.',
      'Countermeasures include strong authentication (MFA), encryption, firewalls, least privilege, and regular patching.'
    ],
    keyPointsAr: [
      'مثلث أمن المعلومات (CIA): السرية (Confidentiality)، السلامة (Integrity)، والتوافر (Availability).',
      'من أبرز التهديدات: البرمجيات الخبيثة، التصيد الإلكتروني، كسر كلمات المرور، والتنصت على الشبكات.',
      'التدابير المضادة تشمل المصادقة متعددة العوامل (MFA)، والتشفير، وجدران الحماية، ومبدأ أقل صلاحية، والتحديث المستمر.'
    ],
    keyTerms: [
      { term: 'CIA Triad', meaningAr: 'مثلث أمن المعلومات (السرية، السلامة، التوافر)' },
      { term: 'Least Privilege', meaningAr: 'مبدأ منح أقل صلاحية لازمة' }
    ]
  },
  {
    lessonId: 's1_t1_u1_l4',
    unitNumber: 1,
    lessonNumber: 4,
    titleEn: 'Lesson 4: Binary, Hexadecimal & Data Representation',
    titleAr: 'الدرس 4: النظام الثنائي والسادس عشر وتصميم وتمثيل المعلومات الرقمية',
    keyPointsEn: [
      'Computers store all data in Binary (base 2: digits 0 and 1); 1 Byte = 8 Bits (representing 0 to 255).',
      'Hexadecimal (base 16: 0–9 and A–F) compactly represents binary values where each hex digit equals exactly 4 bits (e.g., #FF0000 in RGB colors).',
      'Characters are encoded using ASCII and Unicode (UTF-8 covers Arabic and all world scripts); images use pixels (RGB) and audio uses sampling.'
    ],
    keyPointsAr: [
      'يخزّن الحاسب كل البيانات بالنظام الثنائي (الأساس 2: صفر وواحد)؛ والبايت الواحد يساوي 8 بت (يمثل من 0 إلى 255).',
      'يختصر النظام السادس عشر (الأساس 16: من 0–9 وA–F) الأعداد الثنائية بحيث يساوي كل رقم سادس عشري 4 بت بالضبط (مثل ألوان RGB).',
      'تُرمّز الحروف بمعيار ASCII وUnicode (يدعم UTF-8 العربية)، وتُمثَّل الصور بالبكسل (RGB) والصوت بأخذ العينات (Sampling).'
    ],
    keyTerms: [
      { term: 'Binary (Base 2)', meaningAr: 'النظام الثنائي (0 و1)' },
      { term: 'Hexadecimal (Base 16)', meaningAr: 'النظام السادس عشر (0–9, A–F)' },
      { term: 'UTF-8 / Unicode', meaningAr: 'معيار ترميز النصوص العالمي الداعم للعربية' }
    ]
  },
  {
    lessonId: 's1_t1_u1_l5',
    unitNumber: 1,
    lessonNumber: 5,
    titleEn: 'Lesson 5: Generative AI & LLMs',
    titleAr: 'الدرس 5: أساسيات الذكاء الاصطناعي التوليدي والنماذج اللغوية الكبيرة (LLMs)',
    keyPointsEn: [
      'Generative AI creates new text, code, images, or audio by learning statistical patterns from massive training datasets.',
      'Large Language Models (LLMs) predict tokens in context; clear structured prompts (role, context, constraints) yield far better outputs.',
      'Always verify AI output against trusted sources because LLMs can hallucinate plausible-sounding but incorrect facts.'
    ],
    keyPointsAr: [
      'يولّد الذكاء الاصطناعي التوليدي نصوصاً وأكواداً وصوراً جديدة اعتماداً على الأنماط التي تعلمها من بيانات ضخمة.',
      'تتنبأ النماذج اللغوية الكبيرة (LLMs) بالتوكنات حسب السياق؛ وتؤدي كتابة الأوامر المنظمة (Prompt Engineering) لنتائج أدق.',
      'يجب دائماً التحقق من مخرجات الذكاء الاصطناعي لأن النماذج قد تعاني من الهلوسة (Hallucination) وتذكر معلومات غير صحيحة.'
    ],
    keyTerms: [
      { term: 'LLM', meaningAr: 'النموذج اللغوي الكبير' },
      { term: 'Hallucination', meaningAr: 'هلوسة الذكاء الاصطناعي (توليد معلومة غير صحيحة بثقة)' }
    ]
  },
  {
    lessonId: 's1_t1_u1_l6',
    unitNumber: 1,
    lessonNumber: 6,
    titleEn: 'Lesson 6: Computer Networks & Cloud Computing',
    titleAr: 'الدرس 6: شبكات الكمبيوتر وبروتوكولات الإنترنت والحوسبة السحابية',
    keyPointsEn: [
      'TCP/IP governs internet communication: IP addresses identify devices while TCP guarantees ordered, reliable packet delivery.',
      'DNS translates human domain names into IP addresses; HTTPS encrypts web requests using TLS.',
      'Cloud Computing models are IaaS (infrastructure), PaaS (platforms), and SaaS (ready software apps over the web).'
    ],
    keyPointsAr: [
      'يحكم بروتوكول TCP/IP الاتصال بالإنترنت: يعرّف IP عنوان الجهاز، ويضمن TCP وصول الحزم بترتيب سليم ودون فقدان.',
      'يحوّل نظام أسماء النطاقات (DNS) اسم الموقع إلى عنوان IP، ويشفّر بروتوكول HTTPS الاتصال عبر TLS.',
      'نماذج الحوسبة السحابية الثلاثة هي: البنية التحتية كخدمة (IaaS)، والمنصة كخدمة (PaaS)، والبرمجيات كخدمة (SaaS).'
    ],
    keyTerms: [
      { term: 'TCP/IP & DNS', meaningAr: 'بروتوكولات الإنترنت ونظام ترجمة أسماء النطاقات' },
      { term: 'IaaS / PaaS / SaaS', meaningAr: 'نماذج خدمات الحوسبة السحابية' }
    ]
  },
  {
    lessonId: 's1_t1_u2_l1',
    unitNumber: 2,
    lessonNumber: 1,
    titleEn: 'Lesson 7: Algorithms, Variables & I/O',
    titleAr: 'الدرس 7: الخوارزميات والمدخلات والمخرجات والمتغيرات',
    keyPointsEn: [
      'An algorithm is a finite, clear step-by-step sequence to solve a problem, visualized with flowcharts or pseudocode.',
      'Variables store typed values in memory (int, float, str, bool); Python uses input() to read text and print() to display output.',
      'Converting input strings with int() or float() is required before performing arithmetic calculations.'
    ],
    keyPointsAr: [
      'الخوارزمية خطوات متسلسلة محددة وواضحة لحل مشكلة، وتُعرض بخرائط التدفق (Flowcharts) أو الكود الوهمي.',
      'تخزن المتغيرات قيماً بأنواع بيانات مختلفة (int, float, str, bool)؛ وتُستخدم input() للإدخال وprint() للإخراج في بايثون.',
      'يلزم تحويل النص المدخل عبر int() أو float() قبل إجراء العمليات الحسابية عليه.'
    ],
    keyTerms: [
      { term: 'Algorithm', meaningAr: 'الخوارزمية (خطوات حل المشكلة)' },
      { term: 'Variable & Data Types', meaningAr: 'المتغير وأنواع البيانات في البرمجة' }
    ]
  },
  {
    lessonId: 's1_t1_u2_l2',
    unitNumber: 2,
    lessonNumber: 2,
    titleEn: 'Lesson 8: Conditional Logic & Branching',
    titleAr: 'الدرس 8: الهياكل الشرطية والمنطقية (if, elif, else)',
    keyPointsEn: [
      'Conditional statements (if, elif, else) execute different code blocks depending on boolean expressions.',
      'Comparison operators (==, !=, >, <, >=, <=) and logical operators (and, or, not) build complex decisions.',
      'Indentation in Python defines code block boundaries — wrong indentation causes an IndentationError.'
    ],
    keyPointsAr: [
      'تُنفذ جمل التفرع الشرطي (if, elif, else) أوامر مختلفة بناءً على تحقق شروط منطقية (True/False).',
      'تُبنى الشروط المركبة باستخدام معاملات المقارنة (==, !=, >, <) والمعاملات المنطقية (and, or, not).',
      'المسافات البادئة (Indentation) في بايثون تحدد نطاق الكتلة البرمجية بدقة.'
    ],
    keyTerms: [
      { term: 'if / elif / else', meaningAr: 'جمل التفرع الشرطي في بايثون' },
      { term: 'Boolean Logic (and/or/not)', meaningAr: 'المعاملات المنطقية' }
    ]
  },
  {
    lessonId: 's1_t1_u2_l3',
    unitNumber: 2,
    lessonNumber: 3,
    titleEn: 'Lesson 9: Loops, Lists & Arrays',
    titleAr: 'الدرس 9: حلقات التكرار والقوائم والمصفوفات',
    keyPointsEn: [
      'for loops iterate over sequences or range(n); while loops repeat as long as a condition remains True.',
      'Lists (e.g., scores = [90, 85, 100]) store ordered mutable collections indexed starting at 0.',
      'break exits a loop early; continue skips the current iteration and moves to the next cycle.'
    ],
    keyPointsAr: [
      'تكرر حلقة for الأوامر عبر قائمة أو نطاق range(n)، بينما تستمر حلقة while طالما الشرط محقق.',
      'تخزن القوائم (Lists) مجموعة مرتبة قابلة للتعديل تبدأ فهرستها من الرقم 0.',
      'تُنهي break الحلقة فوراً، بينما تتخطى continue الدورة الحالية فقط إلى الدورة التالية.'
    ],
    keyTerms: [
      { term: 'for / while Loops', meaningAr: 'حلقات التكرار' },
      { term: 'Zero-based Indexing', meaningAr: 'الفهرسة التي تبدأ من الصفر' }
    ]
  },
  {
    lessonId: 's1_t1_u2_l4',
    unitNumber: 2,
    lessonNumber: 4,
    titleEn: 'Lesson 10: Dictionaries & String Manipulation',
    titleAr: 'الدرس 10: القواميس والتعامل مع النصوص',
    keyPointsEn: [
      'Dictionaries store key-value pairs inside curly braces (e.g., {"name": "Ali", "score": 95}) for fast lookup by key.',
      'Strings support slicing (text[0:4]) and built-in methods like .upper(), .lower(), .strip(), .split(), and .replace().',
      'Strings are immutable in Python, so string methods return a new transformed string.'
    ],
    keyPointsAr: [
      'تخزن القواميس (Dictionaries) أزواج مفتاح وقيمة بين قوسين معقوفين لتسريع البحث عبر المفتاح.',
      'تدعم النصوص التقطيع (Slicing) ودوالاً جاهزة مثل strip() وsplit() وreplace() وlower().',
      'النصوص غير قابلة للتعديل المباشر (Immutable) في بايثون، لذا تُرجع الدوال نصاً جديداً.'
    ],
    keyTerms: [
      { term: 'Dictionary (Key-Value)', meaningAr: 'القاموس (مفتاح : قيمة)' },
      { term: 'String Slicing', meaningAr: 'تقطيع السلاسل النصية' }
    ]
  },
  {
    lessonId: 's1_t1_u2_l5',
    unitNumber: 2,
    lessonNumber: 5,
    titleEn: 'Lesson 11: Functions & Modules',
    titleAr: 'الدرس 11: الدوال المخصصة والمكتبات البرمجية',
    keyPointsEn: [
      'Functions defined with def name(params): encapsulate reusable logic and return results via return.',
      'Breaking large programs into small functions improves readability, testing, and maintenance (modularity).',
      'Built-in modules like math, random, and datetime are imported with import to reuse tested functionality.'
    ],
    keyPointsAr: [
      'تُعرَّف الدوال بكلمة def وتجمع خطوات قابلة لإعادة الاستخدام وتُعيد النتيجة عبر return.',
      'تقسيم البرنامج الكبير إلى دوال صغيرة يحسّن القراءة والاختبار والصيانة.',
      'تُستورد المكتبات الجاهزة مثل math وrandom عبر الأمر import لتوفير الوقت والجهد.'
    ],
    keyTerms: [
      { term: 'def & return', meaningAr: 'تعريف الدالة وإرجاع القيمة' },
      { term: 'import Module', meaningAr: 'استيراد مكتبة برمجية' }
    ]
  },
  {
    lessonId: 's1_t1_u2_l6',
    unitNumber: 2,
    lessonNumber: 6,
    titleEn: 'Lesson 12: Applied Coding Mini-Project',
    titleAr: 'الدرس 12: مشروع برمجي وتطبيق ويب مصغر',
    keyPointsEn: [
      'An applied software project combines input validation, data structures (lists/dicts), functions, and clean user output.',
      'Testing edge cases (empty input, negative numbers, invalid types) prevents runtime crashes.',
      'Clear comments and versioned backups make collaborative coding sustainable.'
    ],
    keyPointsAr: [
      'يدمج المشروع البرمجي التطبيقي التحقق من المدخلات وهياكل البيانات (القوائم والقواميس) والدوال والمخرجات الواضحة.',
      'اختبار الحالات الحدية (إدخال فارغ أو أرقام سالبة) يمنع توقف البرنامج المفاجئ.',
      'التعليقات التوضيحية والنسخ الاحتياطي المنظم تضمن استمرارية تطوير المشروع.'
    ],
    keyTerms: [
      { term: 'Input Validation', meaningAr: 'التحقق من صحة المدخلات' },
      { term: 'Edge Cases Testing', meaningAr: 'اختبار الحالات الحدية والخاصة' }
    ]
  }
];

export const SEC1_ICT_TERM1_BANK: Sec1QuestionItem[] = [
  { id: 's1-l1-q1', lessonId: 's1_t1_u1_l1', unitNumber: 1, questionType: 'mcq', questionText: 'What is processed data that carries clear meaning and context called?', questionTextAr: 'ماذا تُسمى البيانات المعالجة التي تحمل معنى وسياقاً واضحاً؟', options: ['Information', 'Raw noise', 'Hardware', 'Binary glitch'], optionsAr: ['المعلومات (Information)', 'ضوضاء خام', 'عتاد', 'خطأ ثنائي'], correctAnswer: 'Information', correctAnswerAr: 'المعلومات (Information)', marks: 1, difficulty: 'easy', explanation: 'Processing raw data turns it into meaningful information.', explanationAr: 'معالجة البيانات الخام تحولها إلى معلومات ذات معنى.' },
  { id: 's1-l1-q2', lessonId: 's1_t1_u1_l1', unitNumber: 1, questionType: 'true_false', questionText: 'Citing sources and verifying facts before sharing are core principles of information ethics.', questionTextAr: 'يُعد توثيق المصادر والتحقق من الحقائق قبل النشر من المبادئ الأساسية لأخلاقيات المعلومات.', options: ['True', 'False'], optionsAr: ['صح', 'خطأ'], correctAnswer: 'True', correctAnswerAr: 'صح', marks: 1, difficulty: 'easy', explanation: 'Information ethics require honesty, credibility checks, and attribution.', explanationAr: 'أخلاقيات المعلومات تتطلب الأمانة والتحقق وتوثيق المصدر.' },
  { id: 's1-l1-q3', lessonId: 's1_t1_u1_l1', unitNumber: 1, questionType: 'fill_blanks', questionText: 'Raw unorganized numbers or symbols before processing are called ______.', questionTextAr: 'الأرقام أو الرموز الخام غير المعالجة تُسمى ______.', correctAnswer: 'Data', correctAnswerAr: 'البيانات', keywords: ['data', 'البيانات', 'بيانات'], marks: 1, difficulty: 'easy', explanation: 'Data are raw facts before organization or analysis.', explanationAr: 'البيانات هي المادة الخام قبل المعالجة.' },

  { id: 's1-l2-q1', lessonId: 's1_t1_u1_l2', unitNumber: 1, questionType: 'mcq', questionText: 'Which license lets creators specify legal terms for sharing and reusing their digital work?', questionTextAr: 'أي رخصة تتيح للمؤلفين تحديد الشروط القانونية لمشاركة وإعادة استخدام أعمالهم الرقمية؟', options: ['Creative Commons (CC)', 'Phishing License', 'DDoS Permit', 'Binary Mask'], optionsAr: ['المشاع الإبداعي (Creative Commons)', 'رخصة تصيد', 'تصريح حجب خدمة', 'قناع ثنائي'], correctAnswer: 'Creative Commons (CC)', correctAnswerAr: 'المشاع الإبداعي (Creative Commons)', marks: 1, difficulty: 'easy', explanation: 'Creative Commons standardizes open sharing permissions.', explanationAr: 'تنظم رخص المشاع الإبداعي حقوق إعادة الاستخدام القانوني.' },
  { id: 's1-l2-q2', lessonId: 's1_t1_u1_l2', unitNumber: 1, questionType: 'true_false', questionText: 'Personal data protection laws require clear user consent before collecting or sharing private data.', questionTextAr: 'تتطلب قوانين حماية البيانات الشخصية موافقة واضحة قبل جمع أو مشاركة البيانات الخاصة.', options: ['True', 'False'], optionsAr: ['صح', 'خطأ'], correctAnswer: 'True', correctAnswerAr: 'صح', marks: 1, difficulty: 'easy', explanation: 'Consent and purpose limitation protect citizen privacy.', explanationAr: 'الموافقة الواضحة تحمي خصوصية الأفراد.' },
  { id: 's1-l2-q3', lessonId: 's1_t1_u1_l2', unitNumber: 1, questionType: 'fill_blanks', questionText: 'Legal protection for original books, software code, and articles is called ______.', questionTextAr: 'الحماية القانونية للكتب والأكواد والمقالات الأصلية تُسمى حقوق ______.', correctAnswer: 'Copyright', correctAnswerAr: 'النشر والتأليف', keywords: ['copyright', 'النشر', 'التأليف'], marks: 1, difficulty: 'easy', explanation: 'Copyright safeguards creative and software authorship.', explanationAr: 'حقوق النشر تحمي الأعمال الإبداعية والبرمجية.' },

  { id: 's1-l3-q1', lessonId: 's1_t1_u1_l3', unitNumber: 1, questionType: 'mcq', questionText: 'In the CIA Security Triad, which pillar guarantees that data has not been altered without authorization?', questionTextAr: 'في مثلث أمن المعلومات (CIA)، أي عنصر يضمن عدم تعديل البيانات أو العبث بها دون تصريح؟', options: ['Integrity', 'Availability', 'Latency', 'Resolution'], optionsAr: ['السلامة (Integrity)', 'التوافر (Availability)', 'الكمون', 'الدقة البصرية'], correctAnswer: 'Integrity', correctAnswerAr: 'السلامة (Integrity)', marks: 1, difficulty: 'medium', explanation: 'Integrity ensures data stays accurate and untampered.', explanationAr: 'السلامة (Integrity) تعني حماية البيانات من التعديل غير المصرح به.' },
  { id: 's1-l3-q2', lessonId: 's1_t1_u1_l3', unitNumber: 1, questionType: 'true_false', questionText: 'The Principle of Least Privilege means giving every user only the minimum permissions needed for their role.', questionTextAr: 'يعني مبدأ أقل صلاحية (Least Privilege) منح كل مستخدم الحد الأدنى فقط من الصلاحيات اللازمة لدوره.', options: ['True', 'False'], optionsAr: ['صح', 'خطأ'], correctAnswer: 'True', correctAnswerAr: 'صح', marks: 1, difficulty: 'easy', explanation: 'Minimizing privileges limits damage if an account is compromised.', explanationAr: 'تقليل الصلاحيات يحد من الأضرار عند اختراق أي حساب.' },
  { id: 's1-l3-q3', lessonId: 's1_t1_u1_l3', unitNumber: 1, questionType: 'fill_blanks', questionText: 'The C in the CIA Triad stands for ______.', questionTextAr: 'يرمز الحرف C في مثلث أمن المعلومات CIA إلى ______.', correctAnswer: 'Confidentiality', correctAnswerAr: 'السرية (Confidentiality)', keywords: ['confidentiality', 'السرية', 'سريه'], marks: 1, difficulty: 'easy', explanation: 'Confidentiality keeps sensitive information accessible only to authorized users.', explanationAr: 'السرية تمنع اطلاع غير المصرح لهم على المعلومات.' },

  { id: 's1-l4-q1', lessonId: 's1_t1_u1_l4', unitNumber: 1, questionType: 'mcq', questionText: 'What is the decimal value of the binary number 1010?', questionTextAr: 'ما القيمة العشرية للعدد الثنائي 1010؟', options: ['10', '8', '12', '6'], optionsAr: ['10', '8', '12', '6'], correctAnswer: '10', correctAnswerAr: '10', marks: 1, difficulty: 'medium', explanation: '1×8 + 0×4 + 1×2 + 0×1 = 10.', explanationAr: '1×8 + 0×4 + 1×2 + 0×1 = 10.' },
  { id: 's1-l4-q2', lessonId: 's1_t1_u1_l4', unitNumber: 1, questionType: 'mcq', questionText: 'How many bits are represented by a single Hexadecimal digit?', questionTextAr: 'كم عدد البتات (Bits) التي يمثلها رقم واحد في النظام السادس عشر؟', options: ['4 bits', '2 bits', '8 bits', '16 bits'], optionsAr: ['4 بت', '2 بت', '8 بت', '16 بت'], correctAnswer: '4 bits', correctAnswerAr: '4 بت', marks: 1, difficulty: 'medium', explanation: '2^4 = 16, so one hex digit (0–F) maps cleanly to 4 binary bits.', explanationAr: 'بما أن 2 أس 4 = 16 فإن كل رقم سادس عشري يمثل 4 بت بالضبط.' },
  { id: 's1-l4-q3', lessonId: 's1_t1_u1_l4', unitNumber: 1, questionType: 'fill_blanks', questionText: 'One Byte is equal to ______ Bits.', questionTextAr: 'البايت الواحد (1 Byte) يساوي ______ بت (Bits).', correctAnswer: '8', correctAnswerAr: '8', keywords: ['8', 'eight', 'ثمانية'], marks: 1, difficulty: 'easy', explanation: '1 Byte = 8 Bits.', explanationAr: 'كل بايت يتكون من 8 بت.' },

  { id: 's1-l5-q1', lessonId: 's1_t1_u1_l5', unitNumber: 1, questionType: 'mcq', questionText: 'What is it called when a Large Language Model generates confident but factually wrong information?', questionTextAr: 'ماذا تُسمى الظاهرة التي يولّد فيها النموذج اللغوي الكبير معلومة خاطئة بأسلوب واثق؟', options: ['Hallucination', 'Compilation', 'Encryption', 'Pagination'], optionsAr: ['الهلوسة (Hallucination)', 'الترجمة البرمجية', 'التشفير', 'التقسيم لصفحات'], correctAnswer: 'Hallucination', correctAnswerAr: 'الهلوسة (Hallucination)', marks: 1, difficulty: 'easy', explanation: 'AI hallucinations require human fact-checking.', explanationAr: 'الهلوسة تتطلب مراجعة بشرية والتحقق من المصادر الموثوقة.' },
  { id: 's1-l5-q2', lessonId: 's1_t1_u1_l5', unitNumber: 1, questionType: 'true_false', questionText: 'Writing clear, structured prompts with context and constraints improves Generative AI output quality.', questionTextAr: 'تحسّن كتابة الأوامر الواضحة والمنظمة مع السياق والقيود جودة مخرجات الذكاء الاصطناعي التوليدي.', options: ['True', 'False'], optionsAr: ['صح', 'خطأ'], correctAnswer: 'True', correctAnswerAr: 'صح', marks: 1, difficulty: 'easy', explanation: 'Prompt engineering guides the model toward accurate results.', explanationAr: 'هندسة الأوامر توجه النموذج لإنتاج مخرجات أدق.' },
  { id: 's1-l5-q3', lessonId: 's1_t1_u1_l5', unitNumber: 1, questionType: 'fill_blanks', questionText: 'LLM stands for Large ______ Model.', questionTextAr: 'الاختصار LLM يشير إلى النموذج ______ الكبير (Large ______ Model).', correctAnswer: 'Language', correctAnswerAr: 'اللغوي (Language)', keywords: ['language', 'اللغوي', 'لغوي'], marks: 1, difficulty: 'easy', explanation: 'LLM = Large Language Model.', explanationAr: 'LLM تعني النموذج اللغوي الكبير.' },

  { id: 's1-l6-q1', lessonId: 's1_t1_u1_l6', unitNumber: 1, questionType: 'mcq', questionText: 'Which system translates human-readable domain names into numerical IP addresses?', questionTextAr: 'أي نظام يقوم بترجمة أسماء النطاقات المقروءة للبشر إلى عناوين IP رقمية؟', options: ['DNS', 'HTML', 'RGB', 'USB'], optionsAr: ['DNS (نظام أسماء النطاقات)', 'HTML', 'RGB', 'USB'], correctAnswer: 'DNS', correctAnswerAr: 'DNS (نظام أسماء النطاقات)', marks: 1, difficulty: 'easy', explanation: 'Domain Name System (DNS) resolves domains to IP addresses.', explanationAr: 'نظام DNS يربط اسم الموقع بعنوان الـ IP الخاص به.' },
  { id: 's1-l6-q2', lessonId: 's1_t1_u1_l6', unitNumber: 1, questionType: 'mcq', questionText: 'Google Docs and web-based school portals are examples of which Cloud Computing model?', questionTextAr: 'مستندات Google وبوابات المدارس السحابية تُعد مثالاً على أي نموذج حوسبة سحابية؟', options: ['SaaS (Software as a Service)', 'Local BIOS', 'USB Hardware', 'Offline ROM'], optionsAr: ['البرمجيات كخدمة (SaaS)', 'BIOS محلي', 'عتاد USB', 'ذاكرة ROM'], correctAnswer: 'SaaS (Software as a Service)', correctAnswerAr: 'البرمجيات كخدمة (SaaS)', marks: 1, difficulty: 'easy', explanation: 'SaaS delivers ready-to-use applications directly in the browser.', explanationAr: 'نموذج SaaS يقدم تطبيقات جاهزة للاستخدام المباشر عبر المتصفح.' },
  { id: 's1-l6-q3', lessonId: 's1_t1_u1_l6', unitNumber: 1, questionType: 'true_false', questionText: 'HTTPS encrypts communication between browser and web server using TLS.', questionTextAr: 'يقوم بروتوكول HTTPS بتشفير الاتصال بين المتصفح وخادم الويب باستخدام TLS.', options: ['True', 'False'], optionsAr: ['صح', 'خطأ'], correctAnswer: 'True', correctAnswerAr: 'صح', marks: 1, difficulty: 'easy', explanation: 'HTTPS protects data in transit from eavesdropping.', explanationAr: 'يحمي HTTPS البيانات أثناء انتقالها عبر الشبكة.' },

  { id: 's1-l7-q1', lessonId: 's1_t1_u2_l1', unitNumber: 2, questionType: 'mcq', questionText: 'In Python, what data type does input() always return by default?', questionTextAr: 'في لغة بايثون، ما نوع البيانات الذي تُرجعه الدالة input() افتراضياً دائماً؟', options: ['str (string)', 'int', 'float', 'list'], optionsAr: ['نص (str)', 'عدد صحيح (int)', 'عدد عشري (float)', 'قائمة (list)'], correctAnswer: 'str (string)', correctAnswerAr: 'نص (str)', marks: 1, difficulty: 'easy', explanation: 'input() returns a string; wrap with int() or float() for math.', explanationAr: 'ترجع input() نصاً دائماً ويلزم تحويله لرقم قبل الحساب.' },
  { id: 's1-l7-q2', lessonId: 's1_t1_u2_l1', unitNumber: 2, questionType: 'true_false', questionText: 'An algorithm must have clear, finite steps that lead to solving the target problem.', questionTextAr: 'يجب أن تتكوّن الخوارزمية من خطوات واضحة ومنتهية تؤدي إلى حل المشكلة المطلوبة.', options: ['True', 'False'], optionsAr: ['صح', 'خطأ'], correctAnswer: 'True', correctAnswerAr: 'صح', marks: 1, difficulty: 'easy', explanation: 'Finiteness and clarity are essential algorithm properties.', explanationAr: 'الوضوح والتناهي شرطان أساسيان لأي خوارزمية.' },
  { id: 's1-l7-q3', lessonId: 's1_t1_u2_l1', unitNumber: 2, questionType: 'fill_blanks', questionText: 'In Python, the function used to display output on the screen is ______.', questionTextAr: 'في بايثون، الدالة المستخدمة لطباعة المخرجات على الشاشة هي ______.', correctAnswer: 'print()', correctAnswerAr: 'print()', keywords: ['print', 'print()'], marks: 1, difficulty: 'easy', explanation: 'print() outputs values to standard output.', explanationAr: 'تطبع الدالة print() القيم والنصوص على الشاشة.' },

  { id: 's1-l8-q1', lessonId: 's1_t1_u2_l2', unitNumber: 2, questionType: 'mcq', questionText: 'Which operator checks equality between two values in Python?', questionTextAr: 'أي معامل يُستخدم للتحقق من تساوي قيمتين في بايثون؟', options: ['==', '=', ':=', '=>'], optionsAr: ['==', '=', ':=', '=>'], correctAnswer: '==', correctAnswerAr: '==', marks: 1, difficulty: 'easy', explanation: '== compares values, whereas = assigns a variable.', explanationAr: 'المعامل == للمقارنة، بينما = لإسناد القيمة للمتغير.' },
  { id: 's1-l8-q2', lessonId: 's1_t1_u2_l2', unitNumber: 2, questionType: 'mcq', questionText: 'When does `(A and B)` evaluate to True?', questionTextAr: 'متى تكون نتيجة التعبير المنطقي `(A and B)` صحيحة (True)؟', options: ['Only when both A and B are True', 'When at least one is False', 'Always False', 'When both are False'], optionsAr: ['فقط عندما يكون كل من A وB صحيحاً (True)', 'عندما يكون أحدهما خطأ', 'دائماً خطأ', 'عندما يكون كلاهما خطأ'], correctAnswer: 'Only when both A and B are True', correctAnswerAr: 'فقط عندما يكون كل من A وB صحيحاً (True)', marks: 1, difficulty: 'easy', explanation: 'Logical AND requires all conditions to be True.', explanationAr: 'المعامل المنطقي and يشترط تحقق جميع الشروط معاً.' },
  { id: 's1-l8-q3', lessonId: 's1_t1_u2_l2', unitNumber: 2, questionType: 'true_false', questionText: 'In Python, indentation determines which statements belong inside an if block.', questionTextAr: 'تحدد المسافات البادئة (Indentation) في بايثون الأوامر التي تنتمي إلى كتلة if.', options: ['True', 'False'], optionsAr: ['صح', 'خطأ'], correctAnswer: 'True', correctAnswerAr: 'صح', marks: 1, difficulty: 'easy', explanation: 'Python uses indentation instead of curly braces.', explanationAr: 'تعتمد بايثون على المسافات البادئة لتحديد حدود الكتل البرمجية.' },

  { id: 's1-l9-q1', lessonId: 's1_t1_u2_l3', unitNumber: 2, questionType: 'mcq', questionText: 'What numbers does `range(4)` generate in Python?', questionTextAr: 'ما الأرقام التي يولّدها التعبير `range(4)` في بايثون؟', options: ['0, 1, 2, 3', '1, 2, 3, 4', '0, 1, 2, 3, 4', '4, 3, 2, 1'], optionsAr: ['0, 1, 2, 3', '1, 2, 3, 4', '0, 1, 2, 3, 4', '4, 3, 2, 1'], correctAnswer: '0, 1, 2, 3', correctAnswerAr: '0, 1, 2, 3', marks: 1, difficulty: 'easy', explanation: 'range(n) starts at 0 and stops at n-1.', explanationAr: 'تبدأ range(4) من 0 وتتوقف قبل 4.' },
  { id: 's1-l9-q2', lessonId: 's1_t1_u2_l3', unitNumber: 2, questionType: 'mcq', questionText: 'Which keyword exits a loop immediately before it finishes all iterations?', questionTextAr: 'أي كلمة مفتاحية تُنهي حلقة التكرار فوراً قبل إكمال باقي الدورات؟', options: ['break', 'continue', 'def', 'pass'], optionsAr: ['break', 'continue', 'def', 'pass'], correctAnswer: 'break', correctAnswerAr: 'break', marks: 1, difficulty: 'easy', explanation: 'break terminates the enclosing loop immediately.', explanationAr: 'توقف break الحلقة وتخرج منها فوراً.' },
  { id: 's1-l9-q3', lessonId: 's1_t1_u2_l3', unitNumber: 2, questionType: 'fill_blanks', questionText: 'In a Python list, the index of the very first element is ______.', questionTextAr: 'في قوائم بايثون، رقم الفهرس (Index) لأول عنصر هو ______.', correctAnswer: '0', correctAnswerAr: '0', keywords: ['0', 'zero', 'صفر'], marks: 1, difficulty: 'easy', explanation: 'Python lists are zero-indexed.', explanationAr: 'تبدأ فهرسة القوائم في بايثون من الصفر.' },

  { id: 's1-l10-q1', lessonId: 's1_t1_u2_l4', unitNumber: 2, questionType: 'mcq', questionText: 'How does a Python dictionary organize its data?', questionTextAr: 'كيف ينظّم القاموس (Dictionary) البيانات في بايثون؟', options: ['Key-Value pairs', 'Only single integers', 'Binary pixels only', 'Unindexed images'], optionsAr: ['أزواج مفتاح وقيمة (Key-Value)', 'أعداد صحيحة فقط', 'بكسلات ثنائية فقط', 'صور بدون فهرس'], correctAnswer: 'Key-Value pairs', correctAnswerAr: 'أزواج مفتاح وقيمة (Key-Value)', marks: 1, difficulty: 'easy', explanation: 'Dictionaries map unique keys to values.', explanationAr: 'يربط القاموس كل مفتاح فريد بقيمته للوصول السريع.' },
  { id: 's1-l10-q2', lessonId: 's1_t1_u2_l4', unitNumber: 2, questionType: 'true_false', questionText: 'In Python, `"nagah".upper()` returns `"NAGAH"`.', questionTextAr: 'في بايثون، تُرجع الدالة `"nagah".upper()` النص `"NAGAH"`.', options: ['True', 'False'], optionsAr: ['صح', 'خطأ'], correctAnswer: 'True', correctAnswerAr: 'صح', marks: 1, difficulty: 'easy', explanation: '.upper() converts all letters to uppercase.', explanationAr: 'تحول الدالة upper() جميع الحروف إلى حروف كبيرة.' },
  { id: 's1-l10-q3', lessonId: 's1_t1_u2_l4', unitNumber: 2, questionType: 'fill_blanks', questionText: 'The string method that removes leading and trailing spaces in Python is ______.', questionTextAr: 'دالة النصوص التي تزيل المسافات الزائدة من بداية ونهاية النص في بايثون هي ______.', correctAnswer: 'strip()', correctAnswerAr: 'strip()', keywords: ['strip', 'strip()'], marks: 1, difficulty: 'medium', explanation: '.strip() trims outer whitespace cleanly.', explanationAr: 'تزيل strip() المسافات من طرفي النص.' },

  { id: 's1-l11-q1', lessonId: 's1_t1_u2_l5', unitNumber: 2, questionType: 'mcq', questionText: 'Which keyword is used to define a custom function in Python?', questionTextAr: 'أي كلمة مفتاحية تُستخدم لتعريف دالة مخصصة في بايثون؟', options: ['def', 'func', 'loop', 'var'], optionsAr: ['def', 'func', 'loop', 'var'], correctAnswer: 'def', correctAnswerAr: 'def', marks: 1, difficulty: 'easy', explanation: 'Python functions start with the keyword def.', explanationAr: 'تُعرّف الدوال في بايثون باستخدام الكلمة المفتاحية def.' },
  { id: 's1-l11-q2', lessonId: 's1_t1_u2_l5', unitNumber: 2, questionType: 'mcq', questionText: 'Which statement brings a built-in Python library like `math` into your program?', questionTextAr: 'أي أمر يستورد مكتبة جاهزة مثل `math` داخل برنامجك في بايثون؟', options: ['import math', 'include math', 'load math()', 'run math'], optionsAr: ['import math', 'include math', 'load math()', 'run math'], correctAnswer: 'import math', correctAnswerAr: 'import math', marks: 1, difficulty: 'easy', explanation: 'import loads modules for reuse.', explanationAr: 'الأمر import يستورد المكتبات البرمجية في بايثون.' },
  { id: 's1-l11-q3', lessonId: 's1_t1_u2_l5', unitNumber: 2, questionType: 'fill_blanks', questionText: 'To send a computed value back from a function to its caller, Python uses the ______ keyword.', questionTextAr: 'لإعادة قيمة محسوبة من داخل الدالة إلى مكان استدعائها، تستخدم بايثون الكلمة المفتاحية ______.', correctAnswer: 'return', correctAnswerAr: 'return', keywords: ['return'], marks: 1, difficulty: 'easy', explanation: 'return passes the result back to the caller.', explanationAr: 'تُعيد return ناتج الدالة إلى البرنامج.' },

  { id: 's1-l12-q1', lessonId: 's1_t1_u2_l6', unitNumber: 2, questionType: 'mcq', questionText: 'Why is input validation important in a student software project?', questionTextAr: 'لماذا يُعد التحقق من صحة المدخلات (Input Validation) مهماً في المشروع البرمجي؟', options: ['To prevent crashes and reject invalid or empty inputs safely', 'To make the app harder to use', 'To hide all results', 'To delete stored records'], optionsAr: ['لمنع توقف البرنامج المفاجئ ورفض المدخلات غير الصالحة بأمان', 'لجعل البرنامج أصعب', 'لإخفاء النتائج', 'لحذف السجلات'], correctAnswer: 'To prevent crashes and reject invalid or empty inputs safely', correctAnswerAr: 'لمنع توقف البرنامج المفاجئ ورفض المدخلات غير الصالحة بأمان', marks: 1, difficulty: 'easy', explanation: 'Validating user input keeps programs reliable and secure.', explanationAr: 'التحقق من المدخلات يحمي التطبيق من الأخطاء والتوقف المفاجئ.' },
  { id: 's1-l12-q2', lessonId: 's1_t1_u2_l6', unitNumber: 2, questionType: 'true_false', questionText: 'Testing edge cases such as zero, negative numbers, or blank text helps find hidden bugs before release.', questionTextAr: 'يساعد اختبار الحالات الحدية مثل الصفر والأرقام السالبة والنص الفارغ في اكتشاف الأخطاء قبل النشر.', options: ['True', 'False'], optionsAr: ['صح', 'خطأ'], correctAnswer: 'True', correctAnswerAr: 'صح', marks: 1, difficulty: 'easy', explanation: 'Edge-case testing ensures robustness.', explanationAr: 'اختبار الحالات الحدية يكشف العيوب قبل وصول البرنامج للمستخدم.' },
  { id: 's1-l12-q3', lessonId: 's1_t1_u2_l6', unitNumber: 2, questionType: 'short_answer', questionText: 'Mention two best practices when building a collaborative Python mini-project.', questionTextAr: 'اذكر ممارستين جيدتين عند بناء مشروع برمجي تطبيقي ببايثون.',
    correctAnswer: 'Split code into clear functions, validate inputs, write comments, and test edge cases.',
    correctAnswerAr: 'تقسيم الكود إلى دوال واضحة، التحقق من المدخلات، كتابة التعليقات التوضيحية، واختبار الحالات الحدية.',
    keywords: ['function', 'validate', 'comment', 'test', 'دوال', 'مدخلات', 'تعليقات', 'اختبار'],
    marks: 2,
    difficulty: 'easy',
    explanation: 'Clean modular code and testing make projects maintainable.',
    explanationAr: 'التنظيم والاختبار والتوثيق أساس أي مشروع برمجي ناجح.'
  }
];

export function getSec1ExamQuestions(unitFilter?: 1 | 2): Sec1QuestionItem[] {
  if (!unitFilter) return [...SEC1_ICT_TERM1_BANK];
  return SEC1_ICT_TERM1_BANK.filter((q) => q.unitNumber === unitFilter);
}
