/**
 * Bilingual ICT Exam Translator & Answer Canonicalizer
 * Enables seamless 100% Arabic <-> English curriculum switching for built-in
 * Grade 4, Grade 5, and Grade 6 exams while keeping grading keys 100% aligned.
 */

import {
  lookupPrebakedBilingual,
  cleanRedundantExplanation,
  normBilingualStemKey
} from '../data/prebakedBilingualExams';

export interface BilingualQuestionPair {
  questionTextEn: string;
  questionTextAr: string;
  optionsEn?: string[];
  optionsAr?: string[];
  correctAnswerEn?: string;
  correctAnswerAr?: string;
  keywordsEn?: string[];
  keywordsAr?: string[];
  explanationEn?: string;
  explanationAr?: string;
  wordBankEn?: string[];
  wordBankAr?: string[];
}

export const BILINGUAL_QUESTION_BANK: Record<string, BilingualQuestionPair> = {
  // =========================================================================
  // BUILT-IN EXAM: Grade 5 ICT Term 1 (exam-1787446743699) — 20 Questions
  // =========================================================================
  'q-1787446743699-0-m40': {
    questionTextAr: 'يتم استخدام حرف ........ داخل دائرة وهو الرمز الدولي لحماية حقوق النشر.',
    questionTextEn: 'The letter ........ inside a circle is the international symbol used to protect copyright.',
    optionsAr: ['A', 'B', 'C', 'D'],
    optionsEn: ['A', 'B', 'C', 'D'],
    correctAnswerAr: 'C',
    correctAnswerEn: 'C',
    explanationAr: 'الرمز © (حرف C داخل دائرة) هو الرمز الدولي لحقوق النشر (Copyright).',
    explanationEn: 'The symbol © (letter C inside a circle) stands for Copyright.'
  },
  'q-1787446743699-1-0ij': {
    questionTextAr: '..... هي بوابة تستخدم لتوصيل جهاز الكمبيوتر بالإنترنت.',
    questionTextEn: 'A .......... is a gateway device used to connect a computer to the Internet.',
    optionsAr: ['word', 'الراوتر', 'بنك المعرفة المصري', 'لوحة المفاتيح'],
    optionsEn: ['Microsoft Word', 'Router', 'Egyptian Knowledge Bank (EKB)', 'Keyboard'],
    correctAnswerAr: 'الراوتر',
    correctAnswerEn: 'Router',
    explanationAr: 'الراوتر (Router) يعمل كبوابة لربط جهاز الكمبيوتر والشبكة المنزلية بشبكة الإنترنت.',
    explanationEn: 'A Router acts as a gateway connecting your computer and local network to the Internet.'
  },
  'q-1787446743699-2-rg3': {
    questionTextAr: '........ وحدة قياس لعدد الدورات التي تنفذها وحدة المعالجة المركزية في الثانية.',
    questionTextEn: '.......... is the unit that measures the number of cycles the CPU executes per second.',
    optionsAr: ['ميجابايت في الثانية', 'جيجا هرتز', 'بايت', 'كيلوبايت'],
    optionsEn: ['Megabits per second (Mbps)', 'Gigahertz (GHz)', 'Byte', 'Kilobyte'],
    correctAnswerAr: 'جيجا هرتز',
    correctAnswerEn: 'Gigahertz (GHz)',
    explanationAr: 'تُقاس سرعة المعالج (CPU) بوحدة الجيجا هرتز (GHz)، أي مليارات الدورات في الثانية.',
    explanationEn: 'CPU speed is measured in Gigahertz (GHz), meaning billions of cycles per second.'
  },
  'q-1787446743699-3-van': {
    questionTextAr: 'لحل مشكلة بطء التحميل.............',
    questionTextEn: 'To fix a slow download problem, you should:',
    optionsAr: ['أعد تشغيل الكمبيوتر والراوتر', 'حذف برنامج word', 'تحديث النظام', 'إيقاف تشغيل الشاشة'],
    optionsEn: ['Restart your computer and router', 'Delete Microsoft Word', 'Reinstall the operating system', 'Turn off the monitor'],
    correctAnswerAr: 'أعد تشغيل الكمبيوتر والراوتر',
    correctAnswerEn: 'Restart your computer and router',
    explanationAr: 'إعادة تشغيل الكمبيوتر والراوتر والتحقق من سرعة الإنترنت هما الخطوة الأولى لحل بطء التحميل.',
    explanationEn: 'Restarting the computer and router clears temporary network congestion and restores speed.'
  },
  'q-1787446743699-4-v64': {
    questionTextAr: 'يستخدم ............. لمشاركة المعلومات عبر شبكة مغلقة، وهو أكثر أماناً.',
    questionTextEn: 'An ............. is used to share information over a closed private network and is more secure.',
    optionsAr: ['الإنترنت', 'الإنترانت', 'الويب', 'وسائل التواصل الاجتماعي'],
    optionsEn: ['Internet', 'Intranet', 'World Wide Web', 'Social media'],
    correctAnswerAr: 'الإنترانت',
    correctAnswerEn: 'Intranet',
    explanationAr: 'الإنترانت (Intranet) شبكة خاصة مغلقة داخل مدرسة أو شركة، لذا فهي أكثر أماناً من الإنترنت العام.',
    explanationEn: 'An Intranet is a private network restricted to one organization, making it safer than the public Internet.'
  },
  'q-1787446743699-5-ppk': {
    questionTextAr: 'WWW هو اختصار لـ world wide web.',
    questionTextEn: 'WWW stands for World Wide Web.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'عبارة صحيحة: WWW تعني الشبكة العنكبوتية العالمية (World Wide Web).',
    explanationEn: 'True: WWW is the abbreviation for World Wide Web.'
  },
  'q-1787446743699-6-pyf': {
    questionTextAr: 'مواقع التسوق المزيفة ترسل لك العناصر الصحيحة التي قمت بشرائها.',
    questionTextEn: 'Fake phishing shopping websites send you the real items that you purchased.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'خطأ',
    correctAnswerEn: 'False',
    explanationAr: 'عبارة خاطئة: المواقع المزيفة تخدع المستخدم لسرقة أمواله وبياناته ولا ترسل المنتجات الحقيقية.',
    explanationEn: 'False: Scam shopping sites trick users to steal money or personal data and do not deliver real goods.'
  },
  'q-1787446743699-7-22x': {
    questionTextAr: 'واحدة من المشكلات الشائعة التي تواجهها عند استخدام الكمبيوتر والإنترنت هي بطء التحميل.',
    questionTextEn: 'One common problem faced when using a computer and the Internet is slow downloads.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'عبارة صحيحة: بطء التحميل أو ضعف الإنترنت من أشهر مشكلات الشبكة والحاسوب.',
    explanationEn: 'True: Slow downloading is one of the most common computer and network issues.'
  },
  'q-1787446743699-8-xpd': {
    questionTextAr: 'يمكننا ترتيب المعلومات أبجدياً في برنامج Excel باستخدام خاصية Sort.',
    questionTextEn: 'We can arrange information alphabetically in Microsoft Excel using the Sort feature.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'عبارة صحيحة: أداة الفرز (Sort) في Excel ترتب النصوص أبجدياً والأرقام تصاعدياً أو تنازلياً.',
    explanationEn: 'True: The Sort tool in Excel arranges text alphabetically or numbers in ascending/descending order.'
  },
  'q-1787446743699-9-n8l': {
    questionTextAr: 'مواقع الجوائز والمكافآت تقدم عروضاً مالية كبيرة وجوائز غير حقيقية.',
    questionTextEn: 'Fake prize and reward scam websites offer huge cash deals and unreal prizes.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'عبارة صحيحة: مواقع الجوائز الوهمية تهدف لخداع المستخدم بعروض مبالغ فيها للحصول على بياناته.',
    explanationEn: 'True: Phishing reward sites lure victims with fake cash prizes to steal personal information.'
  },
  'q-1787446743699-10-7gz': {
    questionTextAr: 'البايت هو وحدة قياس مساحة ............ بجهاز الكمبيوتر.',
    questionTextEn: 'A Byte is a unit used to measure .......... space on a computer.',
    correctAnswerAr: 'التخزين',
    correctAnswerEn: 'Storage',
    keywordsAr: ['التخزين', 'تخزين', 'البيانات'],
    keywordsEn: ['storage', 'data', 'memory', 'التخزين'],
    explanationAr: 'البايت (Byte) هو الوحدة الأساسية لقياس مساحة التخزين (Storage) ويساوي 8 بت.',
    explanationEn: 'A Byte is the basic unit for measuring data storage capacity (1 Byte = 8 Bits).'
  },
  'q-1787446743699-11-8lm': {
    questionTextAr: 'يستخدم برنامج ................ لكتابة التقارير.',
    questionTextEn: 'Microsoft ................ is used to write formal research reports and documents.',
    correctAnswerAr: 'Word',
    correctAnswerEn: 'Word',
    keywordsAr: ['word', 'وورد', 'معالجة النصوص'],
    keywordsEn: ['word', 'microsoft word', 'وورد'],
    explanationAr: 'برنامج Microsoft Word يُستخدم في كتابة وتنسيق التقارير والمستندات النصية.',
    explanationEn: 'Microsoft Word is the word processing program used to write and format reports.'
  },
  'q-1787446743699-12-9c7': {
    questionTextAr: 'يستخدم ................ الإنترنت لاقتحام أنظمة الكمبيوتر وسرقة المعلومات.',
    questionTextEn: '................ use the Internet to break into computer systems and steal private information.',
    correctAnswerAr: 'المخترقون',
    correctAnswerEn: 'Hackers',
    keywordsAr: ['المخترقون', 'مخترق', 'الهاكرز', 'hackers'],
    keywordsEn: ['hackers', 'hacker', 'attackers', 'المخترقون'],
    explanationAr: 'المخترقون (Hackers) يستغلون الإنترنت لاقتحام الأنظمة وسرقة البيانات الشخصية.',
    explanationEn: 'Hackers exploit network vulnerabilities to break into computer systems and steal data.'
  },
  'q-1787446743699-13-khg': {
    questionTextAr: 'تستند الآراء إلى وجهة ............ الشخص وخبراته.',
    questionTextEn: 'Opinions are based on a person\'s ............ and personal experiences.',
    correctAnswerAr: 'نظر',
    correctAnswerEn: 'Point of view',
    keywordsAr: ['نظر', 'وجهة نظر', 'رأي', 'view', 'point of view'],
    keywordsEn: ['point of view', 'view', 'perspective', 'opinion', 'نظر'],
    explanationAr: 'الرأي يعبر عن وجهة نظر الشخص وخبراته وقد يختلف من شخص لآخر، بعكس الحقيقة المثبتة.',
    explanationEn: 'Opinions reflect a person\'s point of view and experiences, whereas facts can be proven true for everyone.'
  },
  'q-1787446743699-14-jvs': {
    questionTextAr: 'يستخدم برنامج ................ لعمل الجداول الحسابية.',
    questionTextEn: 'Microsoft ................ is used to create spreadsheets and perform calculations.',
    correctAnswerAr: 'Excel',
    correctAnswerEn: 'Excel',
    keywordsAr: ['excel', 'اكسل', 'إكسل'],
    keywordsEn: ['excel', 'microsoft excel', 'اكسل'],
    explanationAr: 'برنامج Microsoft Excel مخصص للجداول الحسابية والمعادلات والرسوم البيانية.',
    explanationEn: 'Microsoft Excel is designed to create spreadsheets, formulas, and charts.'
  },
  'q-1787446743699-15-k02': {
    questionTextAr: '1 جيجابايت تساوي:',
    questionTextEn: '1 Gigabyte (GB) equals:',
    optionsAr: ['1024 ميجابايت', '1000 بايت', '1024 كيلوبايت', '8 بت'],
    optionsEn: ['1024 Megabytes (MB)', '1000 Bytes', '1024 Kilobytes (KB)', '8 Bits'],
    correctAnswerAr: '1024 ميجابايت',
    correctAnswerEn: '1024 Megabytes (MB)',
    explanationAr: 'كل وحدة تخزين أكبر تساوي 1024 من الوحدة الأصغر منها مباشرة: 1 جيجابايت = 1024 ميجابايت.',
    explanationEn: '1 Gigabyte (GB) = 1024 Megabytes (MB).'
  },
  'q-1787446743699-16-2lq': {
    questionTextAr: 'سلك إيثرنت (Ethernet):',
    questionTextEn: 'An Ethernet cable is used to:',
    optionsAr: [
      'هو سلك يربط جهاز الكمبيوتر بجهاز التوجيه (الراوتر)',
      'هي خدمة الإنترنت التي تقدمها الشركات المصرية',
      'تساعد المكفوفين على القراءة',
      'إدخال الصور والرسوم للكمبيوتر'
    ],
    optionsEn: [
      'Connect a computer or laptop to the router via wire',
      'Provide Internet service from telecom companies',
      'Help blind people read text',
      'Input printed photos and drawings into the computer'
    ],
    correctAnswerAr: 'هو سلك يربط جهاز الكمبيوتر بجهاز التوجيه (الراوتر)',
    correctAnswerEn: 'Connect a computer or laptop to the router via wire',
    explanationAr: 'كابل الإيثرنت (Ethernet) سلك يوصل الكمبيوتر بالراوتر لاتصال إنترنت سريع ومستقر.',
    explanationEn: 'An Ethernet cable connects a computer to the router for a fast, stable wired connection.'
  },
  'q-1787446743699-17-1qr': {
    questionTextAr: 'مزود خدمة الإنترنت (ISP):',
    questionTextEn: 'An Internet Service Provider (ISP) refers to:',
    optionsAr: [
      'هي خدمة الإنترنت التي تقدمها الشركات للمستخدمين',
      'إدخال الصور والرسوم للكمبيوتر',
      'تساعد المكفوفين على القراءة',
      'وحدة قياس سرعة المعالج'
    ],
    optionsEn: [
      'Companies that provide Internet service to users',
      'Inputting printed photos and drawings into a computer',
      'Helping blind people read text',
      'A unit for measuring CPU speed'
    ],
    correctAnswerAr: 'هي خدمة الإنترنت التي تقدمها الشركات للمستخدمين',
    correctAnswerEn: 'Companies that provide Internet service to users',
    explanationAr: 'مزود خدمة الإنترنت (ISP) هي الشركات التي توفر خدمة الاتصال بالإنترنت للمنازل والشركات.',
    explanationEn: 'An ISP (Internet Service Provider) is a company that gives Egyptian and global users access to the Internet.'
  },
  'q-1787446743699-18-blv': {
    questionTextAr: 'طريقة برايل (Braille):',
    questionTextEn: 'The Braille system is a tool that:',
    optionsAr: [
      'تساعد المكفوفين على القراءة',
      'إدخال الصور والرسوم للكمبيوتر',
      'سلك لربط الأجهزة',
      'برنامج للجداول الحسابية'
    ],
    optionsEn: [
      'Helps blind and visually impaired people read',
      'Inputs photos and drawings into a computer',
      'Connects computers to a router',
      'Creates spreadsheet tables'
    ],
    correctAnswerAr: 'تساعد المكفوفين على القراءة',
    correctAnswerEn: 'Helps blind and visually impaired people read',
    explanationAr: 'طريقة برايل (Braille) تحوّل الحروف إلى نقاط بارزة تساعد ذوي الإعاقة البصرية على القراءة باللمس.',
    explanationEn: 'Braille uses raised dots so visually impaired and blind users can read by touch.'
  },
  'q-1787446743699-19-e3v': {
    questionTextAr: 'الماسح الضوئي (Scanner):',
    questionTextEn: 'A Scanner is an input device used to:',
    optionsAr: [
      'إدخال الصور والرسوم للكمبيوتر',
      'تساعد المكفوفين على القراءة',
      'خدمة تزويد الإنترنت',
      'وحدة تخزين للبيانات'
    ],
    optionsEn: [
      'Input photos, papers, and drawings into the computer',
      'Help blind people read',
      'Provide Internet access from telecom companies',
      'Store data permanently inside the CPU'
    ],
    correctAnswerAr: 'إدخال الصور والرسوم للكمبيوتر',
    correctAnswerEn: 'Input photos, papers, and drawings into the computer',
    explanationAr: 'الماسح الضوئي (Scanner) وحدة إدخال تحوّل الصور والأوراق المطبوعة إلى ملفات رقمية داخل الكمبيوتر.',
    explanationEn: 'A Scanner is an input device that converts printed pictures and documents into digital files on the computer.'
  },

  // =========================================================================
  // GRADE 5 ICT BANK (ict_g5_2026 — g5-q1 to g5-q17)
  // =========================================================================
  'g5-q1': {
    questionTextEn: 'Which program is used to write formal research reports?',
    questionTextAr: 'أي برنامج يُستخدم لكتابة تقارير البحث الرسمية والمستندات النصية؟',
    optionsEn: ['Microsoft Word', 'Microsoft Paint', 'Adobe Photoshop', 'Calculator'],
    optionsAr: ['مايكروسوفت وورد (Microsoft Word)', 'برنامج الرسام (Paint)', 'فوتوشوب (Photoshop)', 'الآلة الحاسبة (Calculator)'],
    correctAnswerEn: 'Microsoft Word',
    correctAnswerAr: 'مايكروسوفت وورد (Microsoft Word)',
    explanationEn: 'Word is used for writing formal reports; Excel is used for graphs; PowerPoint for presentations.',
    explanationAr: 'يُستخدم برنامج Microsoft Word لكتابة التقارير الرسمية، بينما Excel للجداول الحسابية وPowerPoint للعروض التقديمية.'
  },
  'g5-q2': {
    questionTextEn: 'Which cable transmits both high-definition audio and video between a laptop and a screen?',
    questionTextAr: 'أي كابل ينقل الصوت والصورة عالية الدقة معاً بين اللابتوب والشاشة؟',
    optionsEn: ['HDMI cable', 'Ethernet cable', 'USB power cable', 'Audio jack only'],
    optionsAr: ['كابل HDMI', 'كابل الإيثرنت (Ethernet)', 'كابل طاقة USB', 'وصلة صوت فقط'],
    correctAnswerEn: 'HDMI cable',
    correctAnswerAr: 'كابل HDMI',
    explanationEn: 'HDMI (High-Definition Multimedia Interface) transmits audio and video simultaneously.',
    explanationAr: 'كابل HDMI ينقل الصوت والصورة عالية الدقة معاً في نفس الوقت بين الأجهزة والشاشات.'
  },
  'g5-q3': {
    questionTextEn: '1 Byte equals .......... bits, which is enough to store one character.',
    questionTextAr: '1 بايت يساوي .......... بت، وهي تكفي لتخزين حرف واحد.',
    optionsEn: ['8', 'Multi-Factor', 'Copyright', 'Bluetooth'],
    optionsAr: ['8', 'المصادقة متعددة العوامل', 'حقوق النشر', 'البلوتوث'],
    correctAnswerEn: '8',
    correctAnswerAr: '8',
    keywordsEn: ['8', 'eight'],
    keywordsAr: ['8', 'ثمانية', 'ثماني'],
    explanationEn: 'Each Byte consists of 8 Bits (binary digits 0 or 1).',
    explanationAr: 'كل 1 بايت (Byte) يتكون من 8 بت (Bits) لتخزين حرف أو رقم واحد.'
  },
  'g5-q4': {
    questionTextEn: 'A wired Ethernet connection is generally faster and more stable than a wireless Wi-Fi connection.',
    questionTextAr: 'يُعد الاتصال السلكي بكابل Ethernet أسرع وأكثر استقراراً بشكل عام من الاتصال اللاسلكي Wi-Fi.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Ethernet cables deliver stable, interference-free network speeds compared to Wi-Fi.',
    explanationAr: 'عبارة صحيحة: كابلات الإيثرنت توفر سرعة مستقرة دون تشويش لاسلكي مقارنة بالواي فاي.'
  },
  'g5-q5': {
    questionTextEn: 'A private network restricted exclusively to people inside a single school or company is called an:',
    questionTextAr: 'شبكة خاصة تقتصر حصرياً على الأشخاص داخل مدرسة أو شركة واحدة تُسمى:',
    optionsEn: ['Intranet', 'Internet', 'World Wide Web', 'Router'],
    optionsAr: ['الإنترانت (Intranet)', 'الإنترنت (Internet)', 'الشبكة العنكبوتية (WWW)', 'الراوتر (Router)'],
    correctAnswerEn: 'Intranet',
    correctAnswerAr: 'الإنترانت (Intranet)',
    explanationEn: 'An Intranet is a closed private network, whereas the Internet is open to the entire world.',
    explanationAr: 'الإنترانت (Intranet) شبكة خاصة ومغلقة لمؤسسة أو مدرسة واحدة، بخلاف الإنترنت العام.'
  },
  'g5-q6': {
    questionTextEn: 'Which technology connects smart household devices (like a smart fridge or speaker) via Wi-Fi?',
    questionTextAr: 'أي تقنية تربط الأجهزة المنزلية الذكية (مثل الثلاجة الذكية أو مكبر الصوت) عبر شبكة Wi-Fi؟',
    optionsEn: ['Internet of Things (IoT)', 'HDMI cable', 'Flash Memory', 'Scanner'],
    optionsAr: ['إنترنت الأشياء (IoT)', 'كابل HDMI', 'ذاكرة الفلاش', 'الماسح الضوئي'],
    correctAnswerEn: 'Internet of Things (IoT)',
    correctAnswerAr: 'إنترنت الأشياء (IoT)',
    explanationEn: 'IoT links everyday physical devices to the network so they can be controlled remotely.',
    explanationAr: 'تقنية إنترنت الأشياء (IoT) تربط الأجهزة اليومية بالإنترنت للتحكم فيها عن بُعد.'
  },
  'g5-q7': {
    questionTextEn: 'What is the purpose of creating sub-folders inside a main folder on your computer?',
    questionTextAr: 'ما الغرض من إنشاء مجلدات فرعية (Sub-folders) داخل المجلد الرئيسي على جهاز الكمبيوتر؟',
    correctAnswerEn: 'To organize, categorize, and find digital files quickly and easily.',
    correctAnswerAr: 'تنظيم الملفات الرقمية وتصنيفها والوصول إليها بسرعة وسهولة.',
    keywordsEn: ['organize', 'find', 'categorize', 'sort', 'easy'],
    keywordsAr: ['تنظيم', 'تصنيف', 'ترتيب', 'بسرعة', 'بسهولة', 'ايجاد'],
    explanationEn: 'Folders and sub-folders keep documents, images, and school projects structured.',
    explanationAr: 'المجلدات الفرعية تساعد على ترتيب المستندات والصور والعثور عليها بسرعة.'
  },
  'g5-q8': {
    questionTextEn: 'A QR code can be scanned by a smartphone camera to access a webpage or digital information quickly.',
    questionTextAr: 'يمكن مسح رمز الاستجابة السريعة (QR Code) بكاميرا الهاتف للوصول إلى صفحة ويب أو معلومات رقمية بسرعة.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'QR (Quick Response) codes convert links and information into scannable square matrices.',
    explanationAr: 'عبارة صحيحة: رمز الاستجابة السريعة QR Code يتيح فتح الروابط والمعلومات فور مسحه بالكاميرا.'
  },
  'g5-q9': {
    questionTextEn: 'Phishing attempts sent via text messages (SMS) instead of email are known as:',
    questionTextAr: 'محاولات التصيد الاحتيالي المرسلة عبر الرسائل النصية (SMS) بدلاً من البريد الإلكتروني تُعرف باسم:',
    optionsEn: ['Smishing', 'Copyright', 'Intranet', 'Bluetooth'],
    optionsAr: ['التصيد عبر الرسائل النصية (Smishing)', 'حقوق النشر', 'الإنترانت', 'البلوتوث'],
    correctAnswerEn: 'Smishing',
    correctAnswerAr: 'التصيد عبر الرسائل النصية (Smishing)',
    explanationEn: 'Smishing = SMS + Phishing, where attackers trick victims through fake mobile text messages.',
    explanationAr: 'مصطلح Smishing يجمع بين SMS وPhishing ويعني التصيد الاحتيالي عبر رسائل الهاتف النصية.'
  },
  'g5-q10': {
    questionTextEn: 'Using at least two methods to confirm your identity when logging in is called .......... Authentication.',
    questionTextAr: 'استخدام طريقتين على الأقل لتأكيد هويتك عند تسجيل الدخول يُسمى المصادقة .......... .',
    optionsEn: ['8', 'Multi-Factor', 'Copyright', 'Bluetooth'],
    optionsAr: ['8', 'متعددة العوامل (Multi-Factor)', 'حقوق النشر', 'البلوتوث'],
    correctAnswerEn: 'Multi-Factor',
    correctAnswerAr: 'متعددة العوامل (Multi-Factor)',
    keywordsEn: ['multi-factor', 'multi factor', 'mfa', 'two-factor'],
    keywordsAr: ['متعددة العوامل', 'ثنائية', 'mfa', 'multi-factor'],
    explanationEn: 'Multi-Factor Authentication (MFA) adds a second layer such as an SMS code on top of a password.',
    explanationAr: 'المصادقة متعددة العوامل (MFA) تضيف طبقة حماية ثانية مثل رمز الهاتف بجانب كلمة المرور.'
  },
  'g5-q11': {
    questionTextEn: 'You should use the exact same password for all your online accounts so you do not forget it.',
    questionTextAr: 'يجب عليك استخدام نفس كلمة المرور لجميع حساباتك على الإنترنت حتى لا تنساها.',
    optionsEn: ['False', 'True'],
    optionsAr: ['خطأ', 'صح'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationEn: 'Each account should have a unique strong password managed safely via a password manager.',
    explanationAr: 'عبارة خاطئة: استخدام نفس كلمة المرور يعرّض جميع حساباتك للاختراق؛ يجب تخصيص كلمة مرور قوية لكل حساب.'
  },
  'g5-q12': {
    questionTextEn: 'Mention two signs that help you identify a fake scam website.',
    questionTextAr: 'اذكر علامتين تساعدانك في التعرف على مواقع الويب المزيفة والاحتيالية.',
    correctAnswerEn: 'Spelling/grammar mistakes, suspicious URLs without HTTPS, and fake urgent prize offers.',
    correctAnswerAr: 'الأخطاء الإملائية والنحوية، الروابط المشبوهة بدون HTTPS، وعروض الجوائز المالية الوهمية.',
    keywordsEn: ['spelling', 'grammar', 'url', 'https', 'prize', 'fake'],
    keywordsAr: ['أخطاء', 'إملائية', 'رابط', 'https', 'جوائز', 'مزيفة'],
    explanationEn: 'Scam sites often feature typos, lookalike URLs, and unrealistic rewards asking for personal data.',
    explanationAr: 'المواقع المزيفة تحتوي غالباً على أخطاء إملائية وروابط غريبة وعروض جوائز خيالية لسرقة بياناتك.'
  },
  'g5-q13': {
    questionTextEn: 'Which Egyptian digital library provides free, trusted scientific and educational sources for students?',
    questionTextAr: 'أي مكتبة رقمية مصرية توفر مصادر علمية وتعليمية مجانية وموثوقة للطلاب؟',
    optionsEn: ['Egyptian Knowledge Bank (EKB)', 'Random social blogs', 'Unverified torrent sites', 'Spam links'],
    optionsAr: ['بنك المعرفة المصري (EKB)', 'المدونات العشوائية', 'مواقع التورنت غير الموثوقة', 'روابط الرسائل المزعجة'],
    correctAnswerEn: 'Egyptian Knowledge Bank (EKB)',
    correctAnswerAr: 'بنك المعرفة المصري (EKB)',
    explanationEn: 'The EKB is Egypt\'s official peer-reviewed digital knowledge portal.',
    explanationAr: 'بنك المعرفة المصري (EKB) هو المنصة المصرية الرسمية الموثوقة والمجانية للمصادر العلمية.'
  },
  'g5-q14': {
    questionTextEn: 'Which unit measures the speed of a network or internet connection?',
    questionTextAr: 'أي وحدة تُستخدم لقياس سرعة الشبكة أو الاتصال بالإنترنت؟',
    optionsEn: ['Mbps (Megabits per second)', 'Kilobyte (KB)', 'Hertz (Hz)', 'Pixel'],
    optionsAr: ['ميجابت في الثانية (Mbps)', 'كيلوبايت (KB)', 'هرتز (Hz)', 'بكسل (Pixel)'],
    correctAnswerEn: 'Mbps (Megabits per second)',
    correctAnswerAr: 'ميجابت في الثانية (Mbps)',
    explanationEn: 'Mbps measures how many megabits of data travel across the network each second.',
    explanationAr: 'تُقاس سرعة نقل البيانات عبر الإنترنت بوحدة ميجابت في الثانية (Mbps).'
  },
  'g5-q15': {
    questionTextEn: 'In MS Excel, which formula calculates the total of cells A1 to A5?',
    questionTextAr: 'في برنامج Excel، ما هي الصيغة الحسابية التي تحسب مجموع الخلايا من A1 إلى A5؟',
    correctAnswerEn: '=SUM(A1:A5)',
    correctAnswerAr: '=SUM(A1:A5)',
    keywordsEn: ['=sum', 'sum', 'a1:a5'],
    keywordsAr: ['=sum', 'sum', 'a1:a5'],
    explanationEn: 'Formulas in Excel begin with = followed by the function name SUM and range (A1:A5).',
    explanationAr: 'في Excel تبدأ أي معادلة بعلامة يساوي (=) ثم اسم الدالة SUM ثم نطاق الخلايا (A1:A5).'
  },
  'g5-q16': {
    questionTextEn: 'The international legal protection given to creators over their digital works is called .......... .',
    questionTextAr: 'الحماية القانونية الدولية الممنوحة للمبدعين على أعمالهم الرقمية تُسمى .......... .',
    optionsEn: ['8', 'Multi-Factor', 'Copyright', 'Bluetooth'],
    optionsAr: ['8', 'المصادقة متعددة العوامل', 'حقوق النشر (Copyright)', 'البلوتوث'],
    correctAnswerEn: 'Copyright',
    correctAnswerAr: 'حقوق النشر (Copyright)',
    keywordsEn: ['copyright'],
    keywordsAr: ['حقوق النشر', 'الملكية الفكرية', 'copyright'],
    explanationEn: 'Copyright protects original written, artistic, and software works from unauthorized copying.',
    explanationAr: 'حقوق النشر (Copyright) تحمي الأعمال المكتوبة والبرمجيات والصور من النسخ دون إذن صاحبها.'
  },
  'g5-q17': {
    questionTextEn: '.......... is a short-range wireless technology used to link mobile devices like headphones.',
    questionTextAr: '.......... تقنية لاسلكية قصيرة المدى تُستخدم لربط الأجهزة المحمولة مثل سماعات الرأس.',
    optionsEn: ['8', 'Multi-Factor', 'Copyright', 'Bluetooth'],
    optionsAr: ['8', 'المصادقة متعددة العوامل', 'حقوق النشر', 'البلوتوث (Bluetooth)'],
    correctAnswerEn: 'Bluetooth',
    correctAnswerAr: 'البلوتوث (Bluetooth)',
    keywordsEn: ['bluetooth'],
    keywordsAr: ['البلوتوث', 'بلوتوث', 'bluetooth'],
    explanationEn: 'Bluetooth connects nearby wireless peripherals over short distances.',
    explanationAr: 'البلوتوث (Bluetooth) يربط الأجهزة اللاسلكية القريبة مثل السماعات أو الهواتف عبر مسافات قصيرة.'
  },

  // =========================================================================
  // PRE-TEST EXAM (exam-1787463526231 — q-pre-ict4-01..10)
  // =========================================================================
  'q-pre-ict4-01': {
    questionTextAr: 'يستخدم علماء الآثار جهاز ............ للبحث عن المعادن والأجسام المعدنية المدفونة تحت الأرض.',
    questionTextEn: 'Archaeologists use a ............ device to locate buried metals and metallic objects underground.',
    optionsAr: ['مقياس المغناطيسية (Magnetometer)', 'نظام تحديد المواقع العالمي (GPS)', 'الرادار المخترق للأرض (GPR)', 'الطابعة ثلاثية الأبعاد'],
    optionsEn: ['Magnetometer', 'Global Positioning System (GPS)', 'Ground Penetrating Radar (GPR)', '3D Printer'],
    correctAnswerAr: 'مقياس المغناطيسية (Magnetometer)',
    correctAnswerEn: 'Magnetometer',
    explanationAr: 'مقياس المغناطيسية يقيس المجال المغناطيسي ويكشف عن المعادن المدفونة في الأرض.',
    explanationEn: 'A Magnetometer measures magnetic fields to detect buried metals underground.'
  },
  'q-pre-ict4-02': {
    questionTextAr: 'تعتبر ............ هي بمثابة العقل المتحكم في جهاز الكمبيوتر وتقوم بمعالجة كافة البيانات والتعليمات.',
    questionTextEn: 'The ............ acts as the brain of the computer and processes all data and instructions.',
    optionsAr: ['وحدة المعالجة المركزية (CPU)', 'لوحة المفاتيح (Keyboard)', 'الشاشة (Monitor)', 'السماعات (Speakers)'],
    optionsEn: ['Central Processing Unit (CPU)', 'Keyboard', 'Monitor', 'Speakers'],
    correctAnswerAr: 'وحدة المعالجة المركزية (CPU)',
    correctAnswerEn: 'Central Processing Unit (CPU)',
    explanationAr: 'وحدة المعالجة المركزية CPU هي العقل المدبر للحاسوب لمعالجة البيانات والعمليات.',
    explanationEn: 'The CPU (Central Processing Unit) is the brain of the computer that processes data.'
  },
  'q-pre-ict4-03': {
    questionTextAr: 'نظام تحديد المواقع العالمي (GPS) يعتمد على الاتصال المباشر بـ ............ لتحديد الأماكن بدقة فائقة.',
    questionTextEn: 'The Global Positioning System (GPS) relies on direct communication with ............ to pinpoint locations.',
    optionsAr: ['الأقمار الصناعية (Satellites)', 'جهاز الراوتر المنزلي', 'أبراج الكهرباء', 'الماسح الضوئي'],
    optionsEn: ['Satellites', 'Home Router', 'Power Towers', 'Scanner'],
    correctAnswerAr: 'الأقمار الصناعية (Satellites)',
    correctAnswerEn: 'Satellites',
    explanationAr: 'يعتمد GPS على شبكة من الأقمار الصناعية حول الأرض لتحديد الإحداثيات.',
    explanationEn: 'GPS uses orbiting satellites to determine exact geographic coordinates.'
  },
  'q-pre-ict4-04': {
    questionTextAr: 'أي من البرامج التالية يُستخدم في إعداد وتقديم العروض التقديمية وتصميم الشرائح والمؤثرات البصرية؟',
    questionTextEn: 'Which program is used to prepare and deliver presentations with slides and visual effects?',
    optionsAr: ['Microsoft PowerPoint', 'Microsoft Excel', 'آلة حاسبة Calculator', 'مفكرة النصوص Notepad'],
    optionsEn: ['Microsoft PowerPoint', 'Microsoft Excel', 'Calculator', 'Notepad'],
    correctAnswerAr: 'Microsoft PowerPoint',
    correctAnswerEn: 'Microsoft PowerPoint',
    explanationAr: 'برنامج الباوربوينت مخصص لإعداد العروض التقديمية والشرائح التفاعلية.',
    explanationEn: 'Microsoft PowerPoint is designed for creating slides and interactive presentations.'
  },
  'q-pre-ict4-05': {
    questionTextAr: 'أي من الأجهزة التالية يُعتبر من أجهزة الإخراج (Output Unit) في الكمبيوتر؟',
    questionTextEn: 'Which of the following hardware devices is considered an Output Unit?',
    optionsAr: ['مكبرات الصوت (Speakers)', 'الفأرة (Mouse)', 'لوحة المفاتيح (Keyboard)', 'الماسح الضوئي (Scanner)'],
    optionsEn: ['Speakers', 'Mouse', 'Keyboard', 'Scanner'],
    correctAnswerAr: 'مكبرات الصوت (Speakers)',
    correctAnswerEn: 'Speakers',
    explanationAr: 'السماعات تخرج الصوت للمستخدم بينما الفأرة ولوحة المفاتيح أجهزة إدخال.',
    explanationEn: 'Speakers output sound to the user, whereas mouse, keyboard, and scanner are input devices.'
  },
  'q-pre-ict4-06': {
    questionTextAr: 'تتكون كلمة المرور القوية والآمنة من 8 خانات على الأقل وتجمع بين حروف وأرقام ورموز خاصة.',
    questionTextEn: 'A strong and secure password consists of at least 8 characters combining letters, numbers, and special symbols.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'كلمات المرور المعقدة تحمي الحسابات من الاختراق وسرقة البيانات الشخصية.',
    explanationEn: 'True: Strong mixed passwords protect accounts against guessing and unauthorized access.'
  },
  'q-pre-ict4-07': {
    questionTextAr: 'التنمر عبر الإنترنت (Cyberbullying) ونشر الشائعات سلوك مقبول ومسموح به في شبكات التواصل.',
    questionTextEn: 'Cyberbullying and spreading rumors online are acceptable behaviors on social media.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'خطأ',
    correctAnswerEn: 'False',
    explanationAr: 'التنمر الإلكتروني سلوك ضار وغير قانوني يجب الإبلاغ عنه وتجنبه تماماً.',
    explanationEn: 'False: Cyberbullying is harmful and unethical behavior that should be reported and avoided.'
  },
  'q-pre-ict4-08': {
    questionTextAr: 'عند مواجهة تجمد الشاشة أو عدم استجابة أحد البرامج، يمكن استخدام اختصار (Ctrl + Alt + Delete).',
    questionTextEn: 'When facing a frozen screen or unresponsive app, you can press (Ctrl + Alt + Delete).',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'يفتح هذا الاختصار مدير المهام Task Manager لإنهاء البرامج العالقة وإعادة التنشيط.',
    explanationEn: 'True: Pressing Ctrl+Alt+Delete opens Task Manager to close frozen programs.'
  },
  'q-pre-ict4-09': {
    questionTextAr: 'للبحث بدقة عن جملة محددة بالنص في محركات البحث مثل Google، نضع الجملة بين: ............ ',
    questionTextEn: 'To search for an exact phrase in search engines like Google, place the phrase between: ............',
    optionsAr: ['علامتي تنصيص " "', 'أقواس مربعة [ ]', 'علامة النجمة * *', 'إشارة الجمع +'],
    optionsEn: ['Quotation marks " "', 'Square brackets [ ]', 'Asterisks * *', 'Plus sign +'],
    correctAnswerAr: 'علامتي تنصيص " "',
    correctAnswerEn: 'Quotation marks " "',
    explanationAr: 'علامتا التنصيص تحصر محرك البحث في إيجاد التطابق التام للجملة المكتوبة.',
    explanationEn: 'Quotation marks " " force search engines to look for that exact phrase.'
  },
  'q-pre-ict4-10': {
    questionTextAr: 'يجب استئذان صاحب المنشور أو الصورة وتوثيق المصدر قبل استخدامها تقديراً لحقوق الملكية الفكرية.',
    questionTextEn: 'You must ask permission and credit the owner before reusing someone else\'s photo or post.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'احترام حقوق الملكية الفكرية وقوانين النشر واجب أخلاقي وقانوني في العالم الرقمي.',
    explanationEn: 'True: Crediting creators and asking permission respects copyright laws.'
  }
};

const TITLE_TRANSLATIONS: Array<{ arMatch: RegExp; enTitle: string; arTitle: string; enSub?: string; arSub?: string }> = [
  {
    arMatch: /تكنولوجيا المعلومات والاتصالات.*خامس|خامس.*تكنولوجيا المعلومات|ict.*grade\s*5|grade\s*5.*ict|مهارات الحاسب.*خامس/i,
    enTitle: 'ICT Assessment — Primary Grade 5 (Term 1)',
    arTitle: 'امتحان مادة تكنولوجيا المعلومات والاتصالات — الصف الخامس الابتدائي (الترم الأول)',
    enSub: 'Grade 5 · Information & Communication Technology',
    arSub: 'الصف الخامس الابتدائي · تكنولوجيا المعلومات والاتصالات'
  },
  {
    arMatch: /الاختبار القبلي/i,
    enTitle: 'Course Diagnostic Pre-Assessment (ICT)',
    arTitle: 'الاختبار القبلي للدورة — تكنولوجيا المعلومات',
    enSub: 'Baseline Skills Evaluation',
    arSub: 'تقييم المهارات الأساسي'
  },
  {
    arMatch: /رابع|grade\s*4/i,
    enTitle: 'ICT Final Revision — Primary Grade 4',
    arTitle: 'مراجعة تكنولوجيا المعلومات — الصف الرابع الابتدائي',
    enSub: 'Grade 4 · Information & Communication Technology',
    arSub: 'الصف الرابع الابتدائي · تكنولوجيا المعلومات والاتصالات'
  },
  {
    arMatch: /سادس|grade\s*6/i,
    enTitle: 'ICT Final Revision — Primary Grade 6',
    arTitle: 'مراجعة تكنولوجيا المعلومات — الصف السادس الابتدائي',
    enSub: 'Grade 6 · Information & Communication Technology',
    arSub: 'الصف السادس الابتدائي · تكنولوجيا المعلومات والاتصالات'
  },
  {
    arMatch: /أول\s*إعدادي|الاول\s*الاعدادي|prep\s*1/i,
    enTitle: 'ICT Final Revision — Prep 1',
    arTitle: 'مراجعة تكنولوجيا المعلومات — الصف الأول الإعدادي',
    enSub: 'Prep 1 · Information & Communication Technology',
    arSub: 'الصف الأول الإعدادي · تكنولوجيا المعلومات والاتصالات'
  },
  {
    arMatch: /ثاني\s*إعدادي|الثاني\s*الاعدادي|prep\s*2/i,
    enTitle: 'ICT Final Revision — Prep 2',
    arTitle: 'مراجعة تكنولوجيا المعلومات — الصف الثاني الإعدادي',
    enSub: 'Prep 2 · Information & Communication Technology',
    arSub: 'الصف الثاني الإعدادي · تكنولوجيا المعلومات والاتصالات'
  },
  {
    arMatch: /ثالث\s*إعدادي|الثالث\s*الاعدادي|prep\s*3/i,
    enTitle: 'ICT Final Revision — Prep 3',
    arTitle: 'مراجعة تكنولوجيا المعلومات — الصف الثالث الإعدادي',
    enSub: 'Prep 3 · Programming & Information Technology',
    arSub: 'الصف الثالث الإعدادي · البرمجة وتكنولوجيا المعلومات'
  },
  {
    arMatch: /أول\s*ثانوي|الاول\s*الثانوي|sec\s*1|برمجة.*أول/i,
    enTitle: 'Programming & AI Assessment — Secondary 1',
    arTitle: 'اختبار البرمجة والذكاء الاصطناعي — الصف الأول الثانوي',
    enSub: 'Secondary 1 · Programming & AI',
    arSub: 'الصف الأول الثانوي · البرمجة والذكاء الاصطناعي'
  },
  {
    arMatch: /ثاني\s*ثانوي|الثاني\s*الثانوي|sec\s*2|بكالوريا/i,
    enTitle: 'Baccalaureate ICT & Informatics — Secondary 2',
    arTitle: 'اختبار التكنولوجيا والمعلوماتية — الصف الثاني الثانوي (بكالوريا)',
    enSub: 'Secondary 2 · Baccalaureate Curriculum',
    arSub: 'الصف الثاني الثانوي · منهج البكالوريا'
  }
];

function translateTitleForLang(rawTitle: string, targetLang: 'en' | 'ar'): string {
  const title = String(rawTitle || '').trim();
  if (!title) return targetLang === 'en' ? 'Interactive Assessment' : 'اختبار تفاعلي';
  const modelMatch = title.match(/(?:نموذج|model)\s*(?:رقم\s*)?(\d+)/i);
  const modelSuffixEn = modelMatch ? ` — Model ${modelMatch[1]}` : '';
  const modelSuffixAr = modelMatch ? ` — نموذج ${modelMatch[1]}` : '';

  const matchedMeta = TITLE_TRANSLATIONS.find(m => m.arMatch.test(title));
  if (matchedMeta) {
    const base = targetLang === 'en' ? matchedMeta.enTitle : matchedMeta.arTitle;
    if (modelMatch && !base.toLowerCase().includes('model') && !base.includes('نموذج')) {
      return `${base}${targetLang === 'en' ? modelSuffixEn : modelSuffixAr}`;
    }
    return base;
  }

  if (targetLang === 'en' && /[\u0600-\u06FF]/.test(title)) {
    return title
      .replace(/مراجعة\s*نهائية/gi, 'Final Revision')
      .replace(/امتحان\s*شامل|اختبار\s*شامل/gi, 'Comprehensive Exam')
      .replace(/اختبار\s*تفاعلي/gi, 'Interactive Exam')
      .replace(/نموذج\s*(?:رقم\s*)?(\d+)/gi, 'Model $1')
      .replace(/الصف\s*الرابع(?:\s*الابتدائي)?/gi, 'Grade 4')
      .replace(/الصف\s*الخامس(?:\s*الابتدائي)?/gi, 'Grade 5')
      .replace(/الصف\s*السادس(?:\s*الابتدائي)?/gi, 'Grade 6')
      .replace(/الصف\s*الأول\s*الإعدادي/gi, 'Prep 1')
      .replace(/الصف\s*الثاني\s*الإعدادي/gi, 'Prep 2')
      .replace(/الصف\s*الثالث\s*الإعدادي/gi, 'Prep 3')
      .replace(/الصف\s*الأول\s*الثانوي/gi, 'Sec 1')
      .replace(/الصف\s*الثاني\s*الثانوي/gi, 'Sec 2')
      .replace(/الترم\s*الأول/gi, 'Term 1')
      .replace(/الترم\s*الثاني/gi, 'Term 2')
      .trim();
  }
  if (targetLang === 'ar' && !/[\u0600-\u06FF]/.test(title)) {
    return title
      .replace(/Final\s*Revision/gi, 'المراجعة النهائية')
      .replace(/Comprehensive\s*Exam/gi, 'اختبار شامل')
      .replace(/Interactive\s*Exam/gi, 'اختبار تفاعلي')
      .replace(/Model\s*(\d+)/gi, 'نموذج $1')
      .replace(/Grade\s*4/gi, 'الصف الرابع الابتدائي')
      .replace(/Grade\s*5/gi, 'الصف الخامس الابتدائي')
      .replace(/Grade\s*6/gi, 'الصف السادس الابتدائي')
      .replace(/Prep\s*1/gi, 'الأول الإعدادي')
      .replace(/Prep\s*2/gi, 'الثاني الإعدادي')
      .replace(/Prep\s*3/gi, 'الثالث الإعدادي')
      .replace(/Sec\s*1/gi, 'الأول الثانوي')
      .replace(/Sec\s*2/gi, 'الثاني الثانوي')
      .replace(/Term\s*1/gi, 'الترم الأول')
      .replace(/Term\s*2/gi, 'الترم الثاني')
      .trim();
  }
  return title;
}

function stripMixedParentheticalTermsForLang(text: string, targetLang: 'en' | 'ar'): string {
  if (!text) return text;
  if (targetLang === 'en') {
    // Strip trailing/leading Arabic explanations only if pure English text is already present
    return text.trim();
  }
  return text.trim();
}

const TECHNICAL_PHRASE_MAP_EN_TO_AR: Array<[RegExp, string]> = [
  [/\bAccording to Moore's Law,?\b/gi, 'وفقاً لقانون مور،'],
  [/\bWhich of the following\b/gi, 'أي مما يلي'],
  [/\bWhat is the main purpose of\b/gi, 'ما الغرض الرئيسي من'],
  [/\bWhat is the function of\b/gi, 'ما وظيفة'],
  [/\bWhat does\b/gi, 'ماذا يعني'],
  [/\bstands for\b/gi, 'يرمز إلى'],
  [/\bis used to\b/gi, 'يُستخدم لـ'],
  [/\bare used to\b/gi, 'تُستخدم لـ'],
  [/\bis responsible for\b/gi, 'مسؤول عن'],
  [/\brefers to\b/gi, 'يشير إلى'],
  [/\boccurs when\b/gi, 'يحدث عندما'],
  [/\bTrue or False\b/gi, 'صح أم خطأ'],
  [/\bComplete the following\b/gi, 'أكمل ما يلي'],
  [/\bChoose the correct answer\b/gi, 'اختر الإجابة الصحيحة'],
  [/\bArtificial Intelligence\b/gi, 'الذكاء الاصطناعي (AI)'],
  [/\bMachine Learning\b/gi, 'تعلم الآلة (ML)'],
  [/\bDeep Learning\b/gi, 'التعلم العميق (DL)'],
  [/\bNeural Network(s)?\b/gi, 'الشبكات العصبية'],
  [/\bSupervised Learning\b/gi, 'التعلم الخاضع للإشراف'],
  [/\bUnsupervised Learning\b/gi, 'التعلم غير الخاضع للإشراف'],
  [/\bReinforcement Learning\b/gi, 'التعلم بالتعزيز'],
  [/\bComputer Vision\b/gi, 'الرؤية الحاسوبية'],
  [/\bNatural Language Processing\b/gi, 'معالجة اللغات الطبيعية (NLP)'],
  [/\bEdge Computing\b/gi, 'الحوسبة الطرفية'],
  [/\bCloud Computing\b/gi, 'الحوسبة السحابية'],
  [/\bSymmetric encryption\b/gi, 'التشفير المتماثل'],
  [/\bAsymmetric encryption\b/gi, 'التشفير غير المتماثل'],
  [/\bZero Trust\b/gi, 'معمارية الثقة الصفرية (Zero Trust)'],
  [/\bOperating System\b/gi, 'نظام التشغيل'],
  [/\bCentral Processing Unit\b/gi, 'وحدة المعالجة المركزية (CPU)'],
  [/\bInput device(s)?\b/gi, 'وحدات الإدخال'],
  [/\bOutput device(s)?\b/gi, 'وحدات الإخراج'],
  [/\bAlgorithmic bias\b/gi, 'التحيز الخوارزمي'],
  [/\bCyberbullying\b/gi, 'التنمر الإلكتروني'],
  [/\bPhishing\b/gi, 'التصيد الاحتيالي'],
  [/\bFirewall\b/gi, 'الجدار الناري (Firewall)'],
  [/\bDatabase\b/gi, 'قاعدة البيانات'],
  [/\bPrimary Key\b/gi, 'المفتاح الأساسي'],
  [/\bWeb Application(s)?\b/gi, 'تطبيقات الويب'],
  [/\bUser Experience\b/gi, 'تجربة المستخدم (UX)'],
  [/\bUser Interface\b/gi, 'واجهة المستخدم (UI)'],
  [/\bResponsive Design\b/gi, 'التصميم المتجاوب'],
  [/\bLossless compression\b/gi, 'الضغط غير الفاقد'],
  [/\bLossy compression\b/gi, 'الضغط الفاقد'],
  [/\bComputational Thinking\b/gi, 'التفكير الحاسوبي'],
  [/\bDecomposition\b/gi, 'تقسيم المشكلة (Decomposition)'],
  [/\bPattern Recognition\b/gi, 'التعرف على الأنماط'],
  [/\bAbstraction\b/gi, 'التجريد (Abstraction)'],
  [/\bAlgorithm(s)?\b/gi, 'الخوارزميات'],
  [/\bInternet Service Provider\b/gi, 'مزود خدمة الإنترنت (ISP)'],
  [/\bRouter\b/gi, 'الراوتر (جهاز التوجيه)'],
  [/\bPassword\b/gi, 'كلمة المرور'],
  [/\bEncryption\b/gi, 'التشفير'],
  [/\bLocal\s+(?:Area\s+)?Network(?:\s*\(LAN\))?/gi, 'الشبكة المحلية (LAN)'],
  [/\bGlobal\s+Network\b/gi, 'الشبكة العالمية (الإنترنت)'],
  [/\bWired\s+Network\b/gi, 'شبكة سلكية'],
  [/\bWireless\s+Network\b/gi, 'شبكة لاسلكية'],
  [/\bNetwork\b/gi, 'الشبكة'],
  [/\bSoftware\b/gi, 'البرمجيات'],
  [/\bHardware\b/gi, 'المكونات المادية'],
  [/\bVariable\b/gi, 'المتغير'],
  [/\bFunction\b/gi, 'الدالة'],
  [/\bScreen\s+reader(s)?\b/gi, 'قارئ الشاشة (لضعاف البصر)'],
  [/\bScreen\s+zoom\b/gi, 'برنامج تكبير الشاشة'],
  [/\bSpeech\s+synthesizer(s)?\b/gi, 'مركب الكلام (محول النص إلى صوت)'],
  [/\bHearing\s+aids?\b/gi, 'سماعات الأذن الطبية (مساعدات السمع)'],
  [/\bAssistive\s+technology\b/gi, 'التكنولوجيا المساعدة (لذوي الهمم)'],
  [/\bSport(?:ing)?\s+tools?\b/gi, 'الأدوات الرياضية'],
  [/\bCommunication\s+tools?\b/gi, 'أدوات التواصل'],
  [/\bVideo\s+conference\b/gi, 'مؤتمر الفيديو'],
  [/\bKeyboard\s+speed\b/gi, 'سرعة لوحة المفاتيح'],
  [/\bMake\s+a\s+backup\s+of\s+your\s+files\b/gi, 'عمل نسخة احتياطية من ملفاتك'],
  [/\bPrint\s+files\b/gi, 'طباعة الملفات'],
  [/\bCapture\s+your\s+files\b/gi, 'التقاط ملفاتك'],
  [/\bDelete\s+files\b/gi, 'حذف الملفات'],
  [/\bStorage\s+space\b/gi, 'مساحة التخزين'],
  [/\bGraphics\s+storage\b/gi, 'تخزين الرسومات'],
  [/\bScanner\b/gi, 'الماسح الضوئي (Scanner)'],
  [/\bPrinters?\b/gi, 'الطابعة (Printer)'],
  [/\bKeyboard\b/gi, 'لوحة المفاتيح'],
  [/\bMouse\b/gi, 'الفأرة'],
  [/\bMonitor\b|\bDisplay\s+Screen\b/gi, 'شاشة العرض'],
  [/\bSpeakers\b/gi, 'مكبرات الصوت'],
  [/\bMicrophone\b/gi, 'الميكروفون'],
  [/\bHeadphones\b/gi, 'سماعات الرأس'],
  [/\bFlash\s+Memory\b/gi, 'ذاكرة الفلاش (Flash Memory)'],
  [/\bExternal\s+Hard\s+Drive\b/gi, 'القرص الصلب الخارجي'],
  [/\bHard\s+Disk\b/gi, 'القرص الصلب'],
  [/\bEthernet\s+cable\b|\bEthernet\b/gi, 'كابل الإيثرنت (Ethernet)'],
  [/\bHDMI\s+cable\b|\bHDMI\b/gi, 'كابل HDMI (للصوت والصورة)'],
  [/\bBluetooth\b/gi, 'البلوتوث'],
  [/\bWi-Fi\b|\bWiFi\b/gi, 'الواي فاي (Wi-Fi)'],
  [/\bIntranet\b/gi, 'الإنترانت (شبكة داخلية مغلقة)'],
  [/\bInternet\b/gi, 'الإنترنت'],
  [/\bBraille\b/gi, 'طريقة برايل (للمكفوفين)'],
  [/\bMagnetometer\b/gi, 'مقياس المغناطيسية'],
  [/\bGround\s+Penetrating\s+Radar\b|\bGPR\b/gi, 'الرادار المخترق للأرض (GPR)'],
  [/\bGlobal\s+Positioning\s+System\b|\bGPS\b/gi, 'نظام تحديد المواقع العالمي (GPS)'],
  [/\bEgyptian\s+Knowledge\s+Bank\b|\bEKB\b/gi, 'بنك المعرفة المصري'],
  [/\bCopyright\b/gi, 'حقوق النشر'],
  [/\bBackup\b/gi, 'النسخ الاحتياطي'],
  [/\bSpreadsheet(s)?\b/gi, 'الجداول الحسابية'],
  [/\bGigabyte(s)?\b/gi, 'جيجابايت'],
  [/\bMegabyte(s)?\b/gi, 'ميجابايت'],
  [/\bKilobyte(s)?\b/gi, 'كيلوبايت'],
  [/\bTerabyte(s)?\b/gi, 'تيرابايت'],
  [/\bGigahertz\b|\bGHz\b/gi, 'جيجاهرتز (GHz)'],
  [/\bMbps\b/gi, 'ميجابت في الثانية (Mbps)'],
  [/\bBytes?\b/gi, 'بايت'],
  [/\bBits?\b/gi, 'بت'],
  [/\bStorage\b/gi, 'التخزين'],
  [/\bFolder(s)?\b/gi, 'مجلد'],
  [/\bDownload(s)?\b/gi, 'تحميل'],
  [/\bUpload(s)?\b/gi, 'رفع الملفات'],
  [/\bSmishing\b/gi, 'التصيد عبر الرسائل النصية'],
  [/\bSpam\b/gi, 'الرسائل المزعجة (Spam)'],
  [/\bMulti-Factor\b/gi, 'متعددة العوامل'],
  [/\bShare\s+them\s+online\s+with\s+others\b/gi, 'مشاركتها عبر الإنترنت مع الآخرين'],
  [/\bAnalyze\s+them\b/gi, 'تحليلها'],
  [/\bRemove\s+them\b/gi, 'إزالتها'],
  [/\bDelete\s+them\b/gi, 'حذفها'],
  [/\bCheck\s+the\s+cables\b/gi, 'فحص الكابلات والتوصيلات'],
  [/\bRestart\s+the\s+computer\b/gi, 'إعادة تشغيل الكمبيوتر'],
  [/\bConnecting\s+headphone(s)?\b/gi, 'توصيل سماعات الرأس'],
  [/\bAll\s+of\s+the\s+above\b/gi, 'جميع ما سبق'],
  [/\bAll\s+(?:the\s+)?previous\b/gi, 'جميع ما سبق'],
  [/\bNone\s+of\s+(?:them|the\s+above)\b/gi, 'لا شيء مما سبق'],
  [/\bBoth\s+a\s+and\s+b\b/gi, 'كل من (أ) و (ب) معاً'],
  [/\ba\s+and\s+b\b/gi, 'الإجابتان (أ) و (ب) معاً'],
  [/\bFile\s+path\b/gi, 'مسار الملف'],
  [/\bResource\s+name\b/gi, 'اسم المورد'],
  [/\bProtocol\b/gi, 'البروتوكول (Protocol)'],
  [/\bDomain\s+name\b/gi, 'اسم النطاق (Domain)'],
  [/\bNumbers\b/gi, 'أرقام'],
  [/\bEquations\b/gi, 'معادلات حسابية'],
  [/\bTexts?\b/gi, 'نصوص'],
  [/\bPrizes?\b/gi, 'جوائز'],
  [/\bSatellites?\b/gi, 'الأقمار الصناعية'],
  [/\bDrone(s)?\b/gi, 'الطائرات بدون طيار (Drone)'],
  [/\bSurveys\s+and\s+experiments\b/gi, 'الاستطلاعات والتجارب'],
  [/\bSocial\s+networks?\b/gi, 'شبكات التواصل الاجتماعي'],
  [/\bEntertainment\s+videos\b/gi, 'مقاطع الفيديو الترفيهية'],
  [/\bFictional\s+stories\b/gi, 'القصص الخيالية'],
  [/\bMS\s+PowerPoint\b|\bMicrosoft\s+PowerPoint\b|\bPowerPoint\b/gi, 'برنامج العروض التقديمية (PowerPoint)'],
  [/\bMS\s+Excel\b|\bMicrosoft\s+Excel\b|\bExcel\b/gi, 'برنامج الجداول الحسابية (Excel)'],
  [/\bMS\s+Word\b|\bMicrosoft\s+Word\b|\bWord\b/gi, 'برنامج معالجة النصوص (Word)'],
  [/\bA\s+browser\b|\bBrowser\b/gi, 'متصفح الإنترنت'],
  [/\bA\s+poster\b|\bPoster\b/gi, 'ملصق إعلاني (Poster)'],
  [/\bA\s+screen\b|\bScreen\b/gi, 'الشاشة'],
  [/\bBrainstorming\b/gi, 'العصف الذهني'],
  [/\bExchange\s+experience(s)?\b/gi, 'تبادل الخبرات'],
  [/\bCooperation\b/gi, 'التعاون'],
  [/\bAnti-?virus\b/gi, 'برنامج مكافحة الفيروسات'],
  [/\bFilters?\b/gi, 'مرشحات / فلاتر الحماية'],
  [/\bUnreliable\b/gi, 'غير موثوق'],
  [/\bReliable\b/gi, 'موثوق'],
  [/\bFake\b/gi, 'مزيف / وهمي'],
  [/\bUnknown\b/gi, 'مجهول'],
  [/\bGraphing\b/gi, 'الرسم البياني'],
  [/\bCollecting\b/gi, 'جمع البيانات'],
  [/\bAnalyzing\b/gi, 'تحليل البيانات'],
  [/\bReviewing\b/gi, 'مراجعة البيانات'],
  [/\bDocuments?\b/gi, 'المستندات'],
  [/\bPictures?\b|\bImages?\b/gi, 'الصور'],
  [/\bReports?\b/gi, 'التقارير'],
  [/\bVideos?\b/gi, 'مقاطع الفيديو'],
  [/\bGames?\b/gi, 'الألعاب'],
  [/\bMusic\b/gi, 'الموسيقى'],
  [/\bRecords?\b/gi, 'السجلات'],
  [/\bSurveys?\b/gi, 'الاستبيانات'],
  [/\bInterviews?\b/gi, 'المقابلات الشخصية'],
  [/\bLinks?\b/gi, 'الروابط'],
  [/\bInformation\b/gi, 'المعلومات'],
  [/\bData\b/gi, 'البيانات'],
  [/\bCPU\b/g, 'وحدة المعالجة المركزية (CPU)'],
  [/\bISP\b/g, 'مزود خدمة الإنترنت (ISP)'],
  [/\bURL\b/g, 'عنوان الموقع الإلكتروني (URL)'],
  [/\bMFA\b/g, 'المصادقة متعددة العوامل (MFA)'],
  [/\bTrue\b/g, 'صح'],
  [/\bFalse\b/g, 'خطأ']
];

const SEC2_CONCEPT_GLOSSARY_AR: Array<[RegExp, string]> = [
  [/Moore'?s\s+Law/i, 'قانون مور (مضاعفة عدد الترانزستورات كل عامين تقريباً)'],
  [/Edge\s+Computing/i, 'الحوسبة الطرفية (المعالجة قرب مصدر البيانات لتقليل زمن الاستجابة)'],
  [/Cloud\s+Computing/i, 'الحوسبة السحابية'],
  [/Narrow\s+AI/i, 'الذكاء الاصطناعي الضيق (المخصص لمهمة واحدة)'],
  [/Generative\s+AI/i, 'الذكاء الاصطناعي التوليدي'],
  [/Hallucination/i, 'الهلوسة (توليد معلومات غير صحيحة بثقة)'],
  [/Predictive\s+Maintenance/i, 'الصيانة التنبؤية للأعطال'],
  [/Black[- ]box/i, 'مشكلة الصندوق الأسود (صعوبة تفسير قرار النموذج)'],
  [/Proxy\s+variable/i, 'المتغيرات البديلة المسببة للتحيز'],
  [/HTTPS|TLS\s+Handshake/i, 'بروتوكول HTTPS ومصافحة TLS للتشفير'],
  [/Public[- ]key|Asymmetric/i, 'التشفير بالمفتاح العام (غير المتماثل)'],
  [/Common[- ]key|Symmetric/i, 'التشفير بالمفتاح المشترك (المتماثل)'],
  [/MFA|Multi[- ]Factor/i, 'المصادقة متعددة العوامل (MFA)'],
  [/VPN/i, 'الشبكة الخاصة الافتراضية (VPN)'],
  [/Defense\s+in\s+Depth/i, 'الدفاع متعدد الطبقات (4 طبقات حماية)'],
  [/Incident\s+Response/i, 'مراحل الاستجابة للحوادث السيبرانية (6 مراحل)'],
  [/Risk\s*=|Risk\s+Evaluation/i, 'تقييم المخاطر (المخاطرة = الأثر × الاحتمالية)'],
  [/Three[- ]Tier/i, 'المعمارية ثلاثية الطبقات (العرض، التطبيق، قاعدة البيانات)'],
  [/Client[- ]Server/i, 'نموذج العميل والخادم (Client-Server)'],
  [/GET\s+vs\s+POST|\bGET\b.*\bPOST\b/i, 'الفرق بين طلبي HTTP (GET لجلب البيانات وPOST لإرسالها)'],
  [/React|Vue|Next\.js|Framework/i, 'أطر عمل تطوير الويب الحديثة'],
  [/Media\s+Mixing/i, 'مزج الوسائط الرقمية'],
  [/Persona/i, 'شخصية المستخدم المستهدف (Persona)'],
  [/Wireframe/i, 'المخطط الهيكلي الأولي (Wireframe)'],
  [/CRAP\s+Principles/i, 'مبادئ التصميم الأربعة (التباين، التكرار، المحاذاة، التقارب)'],
  [/UCD|User[- ]Centered/i, 'التصميم المتمحور حول المستخدم (UCD)'],
  [/Qualitative|Quantitative/i, 'التحليل النوعي مقابل التحليل الكمي'],
  [/\bPV\b|\bCVR\b|Conversion\s+Rate/i, 'مؤشرات الأداء (عدد المشاهدات PV ومعدل التحويل CVR)'],
  [/Design\s+Thinking/i, 'التفكير التصميمي (5 مراحل)'],
  [/A\/B\s+Testing/i, 'اختبار A/B للمقارنة بين نسختين'],
  [/Statistical\s+Significance/i, 'الدلالة الإحصائية للنتائج'],
  [/\bIoT\b|Internet\s+of\s+Things/i, 'إنترنت الأشياء (IoT)'],
  [/\bAR\b|\bVR\b/i, 'الواقع المعزز (AR) والواقع الافتراضي (VR)'],
  [/\bBias\b/i, 'التحيز في بيانات وتدريب الذكاء الاصطناعي'],
  [/Firewall/i, 'جدار الحماية (Firewall)'],
  [/Phishing/i, 'التصيد الإلكتروني (Phishing)'],
  [/Ransomware/i, 'برمجيات الفدية (Ransomware)']
];

/**
 * Strips any legacy prepended Arabic meta-headers or inline [Lesson ...] tags from a question stem,
 * extracting source citation cleanly for hover-only display on the question number badge.
 */
export function extractQuestionSourceMeta(q: {
  questionText?: string;
  sourceRef?: string;
  bookTitle?: string;
  curriculumSource?: string;
  lessonTitle?: string;
  lessonId?: string;
  unitNumber?: number | string;
  pageNumber?: number | string;
} | string): { cleanQuestionText: string; sourceLabel: string } {
  const obj = typeof q === 'string' ? { questionText: q } : (q || {});
  let text = String(obj.questionText || '').trim();

  const sourceParts: string[] = [];
  if (obj.sourceRef && String(obj.sourceRef).trim()) {
    sourceParts.push(String(obj.sourceRef).trim());
  } else {
    if (obj.bookTitle) sourceParts.push(String(obj.bookTitle).trim());
    if (obj.curriculumSource) sourceParts.push(String(obj.curriculumSource).trim());
    if (obj.unitNumber !== undefined && obj.unitNumber !== null && String(obj.unitNumber).trim()) {
      sourceParts.push(`الوحدة ${obj.unitNumber}`);
    }
    if (obj.lessonTitle) sourceParts.push(String(obj.lessonTitle).trim());
    if (obj.pageNumber !== undefined && obj.pageNumber !== null && String(obj.pageNumber).trim()) {
      sourceParts.push(`صفحة ${obj.pageNumber}`);
    }
  }

  // Strip legacy prepended headers if stored or localized earlier
  text = text
    .replace(/^سؤال\s+منهج\s+اللغات\s*\(بالنص\s+الإنجليزي\s+المعتمد\)\s*:\s*\n?/i, '')
    .replace(/^المفهوم\s+بالعربية\s*:[^\n]*\n?/i, '')
    .trim();

  const bracketSourceMatch = text.match(/^【([^】]+)】\s*(.*)$/s);
  if (bracketSourceMatch) {
    if (sourceParts.length === 0) sourceParts.push(bracketSourceMatch[1].trim());
    text = bracketSourceMatch[2].trim();
  }

  const lessonMatch = text.match(/^\[Lesson\s+([^\]|]+)(?:\|\s*p\.?\s*([^\]]+))?\]\s*(.*)$/is);
  if (lessonMatch) {
    const lessonPart = `Lesson ${lessonMatch[1].trim()}`;
    const pagePart = lessonMatch[2] ? `p. ${lessonMatch[2].trim()}` : '';
    const combined = [lessonPart, pagePart].filter(Boolean).join(' · ');
    if (sourceParts.length === 0) sourceParts.push(combined);
    text = lessonMatch[3].trim();
  }

  return {
    cleanQuestionText: text,
    sourceLabel: sourceParts.join(' — ')
  };
}

export function parseDualExplanation(
  rawExplanation?: string,
  explicitTranslation?: string,
  questionTextAr?: string,
  questionTextEn?: string
): { translationPart: string; explanationPart: string } {
  const exp = String(rawExplanation || '').trim();
  let translationPart = String(explicitTranslation || '').trim();
  let explanationPart = cleanRedundantExplanation(exp, questionTextAr, questionTextEn);

  if (exp) {
    // Extract standalone explanation without repeating the question stem
    const splitMatch = exp.match(
      /(?:الترجمة(?:\s+الكاملة)?(?:\s+للسؤال)?\s*[:：]\s*)([\s\S]+?)(?:\s*(?:\||—|\n)+\s*(?:الشرح(?:\s+والتوضيح)?|التوضيح|تفسير\s+الإجابة)\s*[:：]\s*)([\s\S]+)/i
    );
    if (splitMatch) {
      if (!translationPart) translationPart = splitMatch[1].trim();
      explanationPart = cleanRedundantExplanation(splitMatch[2].trim(), questionTextAr, questionTextEn);
    } else {
      const onlyTransMatch = exp.match(/^(?:ترجمة\s+السؤال|الترجمة(?:\s+الكاملة)?)\s*[:：]\s*([\s\S]+)$/i);
      if (onlyTransMatch) {
        if (!translationPart) translationPart = onlyTransMatch[1].trim();
        explanationPart = '';
      }
    }
  }

  // Never repeat the verbatim question translation as the explanation
  if (translationPart && explanationPart && normBilingualStemKey(translationPart) === normBilingualStemKey(explanationPart)) {
    translationPart = '';
  }

  return { translationPart, explanationPart };
}

export function translateTechnicalEnglishToArabic(rawText?: string): string {
  const text = String(rawText || '').trim();
  if (!text) return '';
  const arChars = (text.match(/[\u0600-\u06FF]/g) || []).length;
  const enChars = (text.match(/[A-Za-z]/g) || []).length;
  if (arChars >= enChars || enChars < 3) return text;

  const trimmed = text.trim();
  if (/^true$/i.test(trimmed)) return 'صح';
  if (/^false$/i.test(trimmed)) return 'خطأ';

  for (const [pattern, arLabel] of SEC2_CONCEPT_GLOSSARY_AR) {
    if (trimmed.length <= 50 && pattern.test(trimmed)) {
      return arLabel;
    }
  }

  let translated = extractQuestionSourceMeta(text).cleanQuestionText;
  for (const [pattern, arLabel] of TECHNICAL_PHRASE_MAP_EN_TO_AR) {
    translated = translated.replace(pattern, arLabel);
  }
  return translated.replace(/\s+/g, ' ').trim();
}

export function translateTechnicalArabicToEnglish(rawText?: string): string {
  const text = String(rawText || '').trim();
  if (!text) return '';
  const arChars = (text.match(/[\u0600-\u06FF]/g) || []).length;
  if (arChars === 0) return text;

  if (/^(صح|صواب)$/i.test(text)) return 'True';
  if (/^(خطأ|خطا)$/i.test(text)) return 'False';

  let out = extractQuestionSourceMeta(text).cleanQuestionText;
  const arToEn: Array<[RegExp, string]> = [
    [/الذكاء الاصطناعي/gi, 'Artificial Intelligence (AI)'],
    [/تعلم الآلة/gi, 'Machine Learning (ML)'],
    [/التعلم العميق/gi, 'Deep Learning (DL)'],
    [/الشبكات العصبية/gi, 'Neural Networks'],
    [/الحوسبة السحابية/gi, 'Cloud Computing'],
    [/الحوسبة الطرفية/gi, 'Edge Computing'],
    [/الراوتر|جهاز التوجيه/gi, 'Router'],
    [/بنك المعرفة المصري/gi, 'Egyptian Knowledge Bank (EKB)'],
    [/وحدة المعالجة المركزية/gi, 'CPU'],
    [/لوحة المفاتيح/gi, 'Keyboard'],
    [/الفأرة/gi, 'Mouse'],
    [/الشاشة/gi, 'Monitor'],
    [/الماسح الضوئي/gi, 'Scanner'],
    [/الطابعة/gi, 'Printer'],
    [/مكبرات الصوت/gi, 'Speakers'],
    [/الميكروفون/gi, 'Microphone'],
    [/نظام تحديد المواقع العالمي/gi, 'GPS'],
    [/الرادار المخترق للأرض/gi, 'GPR'],
    [/مقياس المغناطيسية/gi, 'Magnetometer'],
    [/طريقة برايل/gi, 'Braille system'],
    [/التنمر الإلكتروني/gi, 'Cyberbullying'],
    [/التصيد الاحتيالي/gi, 'Phishing'],
    [/الرسائل المزعجة/gi, 'Spam'],
    [/حقوق النشر|الملكية الفكرية/gi, 'Copyright'],
    [/كلمة المرور/gi, 'Password'],
    [/جدار الحماية/gi, 'Firewall'],
    [/التشفير/gi, 'Encryption'],
    [/قاعدة البيانات/gi, 'Database'],
    [/المفتاح الأساسي/gi, 'Primary Key'],
    [/النسخ الاحتياطي/gi, 'Backup'],
    [/الإنترانت/gi, 'Intranet'],
    [/الإنترنت/gi, 'Internet'],
    [/البلوتوث/gi, 'Bluetooth'],
    [/كابل الإيثرنت/gi, 'Ethernet cable'],
    [/ذاكرة الوصول العشوائي/gi, 'RAM'],
    [/القرص الصلب/gi, 'Hard Disk'],
    [/نظام التشغيل/gi, 'Operating System'],
    [/ذاكرة الفلاش/gi, 'Flash Memory'],
    [/القرص الصلب الخارجي/gi, 'External Hard Drive'],
    [/الواي فاي/gi, 'Wi-Fi'],
    [/ميجابت في الثانية/gi, 'Mbps'],
    [/جيجاهرتز|جيجا هرتز/gi, 'Gigahertz (GHz)'],
    [/جيجابايت|جيجا بايت/gi, 'Gigabyte (GB)'],
    [/ميجابايت|ميجا بايت/gi, 'Megabyte (MB)'],
    [/كيلوبايت|كيلو بايت/gi, 'Kilobyte (KB)'],
    [/تيرابايت|تيرا بايت/gi, 'Terabyte (TB)'],
    [/التخزين/gi, 'Storage'],
    [/المخترقون/gi, 'Hackers'],
    [/متعددة العوامل/gi, 'Multi-Factor'],
    [/مجلد فرعي|مجلدات فرعية/gi, 'Sub-folder'],
    [/مجلد/gi, 'Folder'],
    [/التصيد عبر الرسائل النصية/gi, 'Smishing'],
    [/الوسائط المتعددة/gi, 'Multimedia'],
    [/سلكي/gi, 'Wired'],
    [/لاسلكي/gi, 'Wireless'],
    [/إدخال/gi, 'Input'],
    [/إخراج/gi, 'Output'],
    [/برامج|برنامج/gi, 'Software'],
    [/مكونات مادية/gi, 'Hardware']
  ];
  for (const [pat, en] of arToEn) {
    out = out.replace(pat, en);
  }
  return out;
}

function resolveBilingualFieldsForQuestion(q: any) {
  const qId = String(q?.id || '').trim();
  const legacyPair = BILINGUAL_QUESTION_BANK[qId];
  const prebakedPair = lookupPrebakedBilingual(q);

  const rawText = String(q?.questionText || '').trim();
  const isRawAr = /[\u0600-\u06FF]/.test(rawText);

  const questionTextAr = String(
    q?.questionTextAr ||
    q?.questionTranslationAr ||
    legacyPair?.questionTextAr ||
    prebakedPair?.questionTextAr ||
    (isRawAr ? rawText : translateTechnicalEnglishToArabic(rawText))
  ).trim();

  const questionTextEn = String(
    q?.questionTextEn ||
    legacyPair?.questionTextEn ||
    prebakedPair?.questionTextEn ||
    (!isRawAr ? rawText : translateTechnicalArabicToEnglish(rawText))
  ).trim();

  const isTf = String(q?.questionType || '').toLowerCase() === 'true_false';
  const rawOptions = Array.isArray(q?.options) ? q.options.map((o: any) => String(o || '').trim()) : [];

  const hasArabicText = (arr?: any[]) =>
    Array.isArray(arr) && arr.length > 0 && arr.some((x) => /[\u0600-\u06FF]/.test(String(x || '')));
  const hasEnglishText = (arr?: any[]) =>
    Array.isArray(arr) && arr.length > 0 && arr.some((x) => /[A-Za-z]{2,}/.test(String(x || '')));
  const rawNeedsArTranslation = rawOptions.some((o: string) => /[A-Za-z]{2,}/.test(o) && !/[\u0600-\u06FF]/.test(o));

  const optionsAr: string[] = isTf
    ? ['صح', 'خطأ']
    : hasArabicText(q?.optionsAr)
      ? q.optionsAr
      : hasArabicText(legacyPair?.optionsAr)
        ? legacyPair!.optionsAr!
        : hasArabicText(prebakedPair?.optionsAr)
          ? prebakedPair!.optionsAr!
          : rawNeedsArTranslation
            ? rawOptions.map((o: string) => translateTechnicalEnglishToArabic(o))
            : (Array.isArray(q?.optionsAr) && q.optionsAr.length > 0 ? q.optionsAr : rawOptions);

  const optionsEn: string[] = isTf
    ? ['True', 'False']
    : hasEnglishText(q?.optionsEn)
      ? q.optionsEn
      : hasEnglishText(legacyPair?.optionsEn)
        ? legacyPair!.optionsEn!
        : hasEnglishText(prebakedPair?.optionsEn)
          ? prebakedPair!.optionsEn!
          : rawOptions.map((o: string) => translateTechnicalArabicToEnglish(o));

  const correctAnswerAr = String(
    q?.correctAnswerAr ||
    legacyPair?.correctAnswerAr ||
    prebakedPair?.correctAnswerAr ||
    (isTf && /^true$/i.test(String(q?.correctAnswer || '').trim()) ? 'صح'
      : isTf && /^false$/i.test(String(q?.correctAnswer || '').trim()) ? 'خطأ'
      : q?.correctAnswer || '')
  ).trim();

  const correctAnswerEn = String(
    q?.correctAnswerEn ||
    legacyPair?.correctAnswerEn ||
    prebakedPair?.correctAnswerEn ||
    (isTf && /^(صح|صواب)$/i.test(String(q?.correctAnswer || '').trim()) ? 'True'
      : isTf && /^(خطأ|خطا)$/i.test(String(q?.correctAnswer || '').trim()) ? 'False'
      : q?.correctAnswer || '')
  ).trim();

  const explanationAr = cleanRedundantExplanation(
    q?.explanationAr || legacyPair?.explanationAr || prebakedPair?.explanationAr || (q?.explanation && /[\u0600-\u06FF]/.test(String(q.explanation)) ? q.explanation : ''),
    questionTextAr,
    questionTextEn
  );
  const explanationEn = cleanRedundantExplanation(
    q?.explanationEn || legacyPair?.explanationEn || prebakedPair?.explanationEn || (q?.explanation && !/[\u0600-\u06FF]/.test(String(q.explanation)) ? q.explanation : ''),
    questionTextAr,
    questionTextEn
  );

  return {
    legacyPair,
    prebakedPair,
    questionTextAr,
    questionTextEn,
    optionsAr,
    optionsEn,
    correctAnswerAr,
    correctAnswerEn,
    explanationAr,
    explanationEn,
    keywordsAr: q?.keywordsAr || legacyPair?.keywordsAr || prebakedPair?.keywordsAr || q?.keywords,
    keywordsEn: q?.keywordsEn || legacyPair?.keywordsEn || prebakedPair?.keywordsEn || q?.keywords
  };
}

export function localizeSingleQuestion(q: any, targetLang: 'en' | 'ar'): any {
  if (!q) return q;
  const resolved = resolveBilingualFieldsForQuestion(q);

  const localizedText = targetLang === 'en'
    ? (resolved.questionTextEn || stripMixedParentheticalTermsForLang(q.questionText, 'en'))
    : (resolved.questionTextAr || stripMixedParentheticalTermsForLang(q.questionText, 'ar'));

  const localizedOpts = targetLang === 'en'
    ? (resolved.optionsEn.length > 0 ? resolved.optionsEn : (q.options || []))
    : (resolved.optionsAr.length > 0 ? resolved.optionsAr : (q.options || []));

  const localizedCorrect = targetLang === 'en'
    ? (resolved.correctAnswerEn || q.correctAnswer)
    : (resolved.correctAnswerAr || q.correctAnswer);

  const localizedKeywords = targetLang === 'en' ? resolved.keywordsEn : resolved.keywordsAr;

  const localizedExp = targetLang === 'en'
    ? (resolved.explanationEn || resolved.explanationAr || cleanRedundantExplanation(q.explanation, resolved.questionTextAr, resolved.questionTextEn))
    : (resolved.explanationAr || resolved.explanationEn || cleanRedundantExplanation(q.explanation, resolved.questionTextAr, resolved.questionTextEn));

  return {
    ...q,
    questionText: localizedText,
    questionTextAr: resolved.questionTextAr,
    questionTextEn: resolved.questionTextEn,
    questionTranslationAr: resolved.questionTextAr,
    options: localizedOpts,
    optionsAr: resolved.optionsAr,
    optionsEn: resolved.optionsEn,
    correctAnswer: q.correctAnswer ? localizedCorrect : q.correctAnswer,
    correctAnswerAr: q.correctAnswer ? resolved.correctAnswerAr : q.correctAnswerAr,
    correctAnswerEn: q.correctAnswer ? resolved.correctAnswerEn : q.correctAnswerEn,
    keywords: localizedKeywords,
    explanation: localizedExp,
    explanationAr: resolved.explanationAr,
    explanationEn: resolved.explanationEn,
    _bilingualPair: resolved.legacyPair || resolved.prebakedPair
  };
}

export function localizeExamQuestionsAndMeta<T extends any>(
  examData: any,
  questions: T[],
  targetLang: 'en' | 'ar'
): {
  title: string;
  subtitle: string;
  instructions: string;
  questions: T[];
  wordBank?: string[];
  wordBankTranslations?: Record<string, string>;
} {
  const rawTitle = String(examData?.title || '');
  const matchedMeta = TITLE_TRANSLATIONS.find(m => m.arMatch.test(rawTitle));
  const title = translateTitleForLang(rawTitle, targetLang);
  const subtitle = matchedMeta
    ? (targetLang === 'en' ? (matchedMeta.enSub || examData?.courseName || '') : (matchedMeta.arSub || examData?.courseName || ''))
    : String(examData?.courseName || '');
  const instructions =
    targetLang === 'en'
      ? 'Read every question carefully and answer all sections (Choose, True/False, Complete, Answer).'
      : (examData?.instructions && /[\u0600-\u06FF]/.test(String(examData.instructions)))
        ? examData.instructions
        : 'يرجى قراءة كل سؤال بعناية والإجابة عن جميع الأقسام بدقة.';

  const localizedQuestions = (questions || []).map(q => localizeSingleQuestion(q, targetLang)) as T[];

  // Build localized wordBank + exact counterpart translations map for hover tooltips
  const wbSet = new Set<string>();
  const wordBankTranslations: Record<string, string> = {};
  const addBankTranslation = (primaryWord?: string, counterpartWord?: string) => {
    const p = String(primaryWord || '').trim();
    const c = String(counterpartWord || '').trim();
    if (!p || p.length > 50) return;
    wbSet.add(p);
    if (c && c.toLowerCase() !== p.toLowerCase()) {
      wordBankTranslations[p] = c;
      wordBankTranslations[p.toLowerCase()] = c;
    }
  };

  for (const lq of localizedQuestions as any[]) {
    const qt = String(lq?.questionType || '').toLowerCase();
    const isBlank = qt === 'fill_blanks' || qt === 'fill_in_blanks' || qt === 'short_answer' || /(\.{3,}|_{2,})/.test(String(lq?.questionText || ''));
    if (!isBlank) continue;

    const optsAr: string[] = Array.isArray(lq?.optionsAr) ? lq.optionsAr : [];
    const optsEn: string[] = Array.isArray(lq?.optionsEn) ? lq.optionsEn : [];
    const caAr = String(lq?.correctAnswerAr || '').trim();
    const caEn = String(lq?.correctAnswerEn || '').trim();

    if (caAr || caEn) {
      const p = targetLang === 'en' ? caEn : caAr;
      const c = targetLang === 'en' ? caAr : caEn;
      if (p && !/model answer|إجابة مقالية/i.test(p)) {
        addBankTranslation(p, c);
      }
    }
    if (Array.isArray(lq?.options)) {
      lq.options.forEach((o: string, idx: number) => {
        const primary = String(o || '').trim();
        const counter = targetLang === 'en' ? (optsAr[idx] || '') : (optsEn[idx] || '');
        if (primary) addBankTranslation(primary, counter || (targetLang === 'en' ? translateTechnicalEnglishToArabic(primary) : translateTechnicalArabicToEnglish(primary)));
      });
    }
  }

  return {
    title,
    subtitle,
    instructions,
    questions: localizedQuestions,
    wordBank: wbSet.size > 0 ? Array.from(wbSet) : examData?.wordBank,
    wordBankTranslations
  };
}

/**
 * Remaps student answers cleanly when toggling EN <-> AR so selections remain intact across ALL exams!
 */
export function translateStudentAnswersForLang(
  answers: Record<string, string>,
  targetLang: 'en' | 'ar',
  questions?: any[]
): Record<string, string> {
  const qById = new Map<string, any>((questions || []).map(q => [String(q?.id || ''), q]));
  const next: Record<string, string> = {};
  for (const [qId, rawVal] of Object.entries(answers || {})) {
    const val = String(rawVal || '').trim();
    if (!val) {
      next[qId] = val;
      continue;
    }

    const low = val.toLowerCase();
    if (['true', 'صح', 'صواب'].includes(low)) {
      next[qId] = targetLang === 'en' ? 'True' : 'صح';
      continue;
    }
    if (['false', 'خطأ', 'خطا'].includes(low)) {
      next[qId] = targetLang === 'en' ? 'False' : 'خطأ';
      continue;
    }

    const origQ = qById.get(qId);
    const resolved = resolveBilingualFieldsForQuestion(origQ || { id: qId });

    if (resolved.optionsAr.length > 0 && resolved.optionsEn.length > 0) {
      const fromArr = targetLang === 'en' ? resolved.optionsAr : resolved.optionsEn;
      const toArr = targetLang === 'en' ? resolved.optionsEn : resolved.optionsAr;
      const idx = fromArr.findIndex(o => String(o || '').trim().toLowerCase() === low);
      if (idx >= 0 && toArr[idx]) {
        next[qId] = toArr[idx];
        continue;
      }
      // Also check counterpart array in case the answer wasn't converted previously
      const alreadyIdx = toArr.findIndex(o => String(o || '').trim().toLowerCase() === low);
      if (alreadyIdx >= 0 && toArr[alreadyIdx]) {
        next[qId] = toArr[alreadyIdx];
        continue;
      }
    }

    const fromAns = targetLang === 'en' ? resolved.correctAnswerAr : resolved.correctAnswerEn;
    const toAns = targetLang === 'en' ? resolved.correctAnswerEn : resolved.correctAnswerAr;
    if (fromAns && toAns && fromAns.trim().toLowerCase() === low) {
      next[qId] = toAns;
      continue;
    }

    next[qId] = val;
  }
  return next;
}

/**
 * Maps student's answers back to the exam's stored canonical language before server grading,
 * so whether the student answered in EN or AR on a bilingual paper, grading is 100% accurate.
 */
function stripGlossaryArPrefix(val: string): string {
  const s = String(val || '').trim();
  const parts = s.split(/\s+[—–]\s+/);
  if (parts.length === 2) {
    const leftHasAr = /[\u0600-\u06FF]/.test(parts[0]);
    const rightHasEn = /[A-Za-z]{2,}/.test(parts[1]);
    if (leftHasAr && rightHasEn) return parts[1].trim();
  }
  return s;
}

export function mapAnswersToServerCanonical(
  answers: Record<string, string>,
  originalQuestions: any[]
): Record<string, string> {
  const qById = new Map<string, any>((originalQuestions || []).map(q => [String(q.id), q]));
  const mapped: Record<string, string> = {};

  for (const [qId, rawVal] of Object.entries(answers || {})) {
    const val = String(rawVal || '').trim();
    if (!val) {
      mapped[qId] = val;
      continue;
    }

    const strippedVal = stripGlossaryArPrefix(val);
    const valLow = val.toLowerCase();
    const strippedLow = strippedVal.toLowerCase();

    const origQ = qById.get(qId);
    const resolved = resolveBilingualFieldsForQuestion(origQ || { id: qId });
    const origTextHasAr = origQ ? /[\u0600-\u06FF]/.test(String(origQ.questionText || '')) : false;
    const origOptsHasAr = origQ && Array.isArray(origQ.options)
      ? origQ.options.some((o: any) => /[\u0600-\u06FF]/.test(String(o || '')))
      : false;
    const origIsAr = origTextHasAr || origOptsHasAr;
    const targetIsAr = origQ
      ? origIsAr
      : (String(qId).startsWith('q-1787') || String(qId).startsWith('q-pre-'));

    if (resolved.optionsEn.length > 0 && resolved.optionsAr.length > 0) {
      const sourceOpts = targetIsAr ? resolved.optionsEn : resolved.optionsAr;
      const targetOpts = targetIsAr ? resolved.optionsAr : resolved.optionsEn;
      const idx = sourceOpts.findIndex(o => {
        const ol = String(o || '').trim().toLowerCase();
        return ol === valLow || ol === strippedLow;
      });
      if (idx >= 0 && targetOpts[idx]) {
        mapped[qId] = targetOpts[idx];
        continue;
      }
    }

    if (targetIsAr && resolved.correctAnswerEn && resolved.correctAnswerAr) {
      const ce = resolved.correctAnswerEn.trim().toLowerCase();
      if (ce === valLow || ce === strippedLow) {
        mapped[qId] = resolved.correctAnswerAr;
        continue;
      }
    }
    if (!targetIsAr && resolved.correctAnswerAr && resolved.correctAnswerEn) {
      const ca = resolved.correctAnswerAr.trim().toLowerCase();
      if (ca === valLow || ca === strippedLow) {
        mapped[qId] = resolved.correctAnswerEn;
        continue;
      }
    }

    if (origQ && Array.isArray(origQ.options) && origQ.options.length > 0) {
      const exactOrig = origQ.options.find((o: any) => {
        const ol = String(o || '').trim().toLowerCase();
        return ol === valLow || ol === strippedLow;
      });
      if (exactOrig !== undefined) {
        mapped[qId] = String(exactOrig).trim();
        continue;
      }

      if (Array.isArray(origQ.optionsAr) && origQ.optionsAr.length === origQ.options.length) {
        const arIdx = origQ.optionsAr.findIndex((o: any) => {
          const ol = String(o || '').trim().toLowerCase();
          return ol === valLow || ol === strippedLow;
        });
        if (arIdx >= 0) {
          mapped[qId] = String(origQ.options[arIdx]).trim();
          continue;
        }
      }
      if (Array.isArray(origQ.optionsEn) && origQ.optionsEn.length === origQ.options.length) {
        const enIdx = origQ.optionsEn.findIndex((o: any) => {
          const ol = String(o || '').trim().toLowerCase();
          return ol === valLow || ol === strippedLow;
        });
        if (enIdx >= 0) {
          mapped[qId] = String(origQ.options[enIdx]).trim();
          continue;
        }
      }
    }

    mapped[qId] = strippedVal || val;
  }

  return mapped;
}
