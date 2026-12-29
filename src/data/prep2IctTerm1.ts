/**
 * Official Prep 2 (الصف الثاني الإعدادي) ICT Term 1 Curriculum Pack
 * Aligned 100% with MOE_CURRICULA.prep2 in src/domain/curriculumRegistry.ts
 * 7 Lessons (Unit 1: 4 lessons, Unit 2: 3 lessons) + 35 Bilingual Exam Questions
 */

export interface Prep2LessonSummary {
  lessonId: string;
  unitNumber: 1 | 2;
  lessonNumber: number;
  titleEn: string;
  titleAr: string;
  keyPointsEn: string[];
  keyPointsAr: string[];
  keyTerms: Array<{ term: string; meaningAr: string }>;
}

export interface Prep2QuestionItem {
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

export const PREP2_ICT_TERM1_SUMMARIES: Prep2LessonSummary[] = [
  {
    lessonId: 'p2_t1_u1_l1',
    unitNumber: 1,
    lessonNumber: 1,
    titleEn: 'Lesson 1: Smart Systems & Climate Change Impact',
    titleAr: 'الدرس 1: الأنظمة الذكية وتأثيرها على التغيرات المناخية',
    keyPointsEn: [
      'Smart systems combine IoT sensors, Artificial Intelligence (AI), and Robotics to monitor and respond automatically to environmental changes.',
      'Smart irrigation and precision agriculture sensors measure soil moisture and weather data to save water and energy.',
      'AI-powered early warning systems analyze satellite and weather sensor data to predict floods, droughts, and extreme heatwaves.'
    ],
    keyPointsAr: [
      'تدمج الأنظمة الذكية مستشعرات إنترنت الأشياء (IoT) والذكاء الاصطناعي والروبوتات لمراقبة التغيرات البيئية والاستجابة لها تلقائياً.',
      'تقيس أنظمة الري الذكي والزراعة الدقيقة رطوبة التربة وبيانات الطقس لتقليل هدر المياه والطاقة.',
      'تحلل أنظمة الإنذار المبكر بالذكاء الاصطناعي صور الأقمار الصناعية وبيانات المستشعرات للتنبؤ بالفيضانات والجفاف وموجات الحر.'
    ],
    keyTerms: [
      { term: 'Smart Systems', meaningAr: 'الأنظمة الذكية (مستشعرات + ذكاء اصطناعي + تحكم آلي)' },
      { term: 'IoT Sensors', meaningAr: 'مستشعرات إنترنت الأشياء لجمع البيانات البيئية' },
      { term: 'Smart Agriculture', meaningAr: 'الزراعة الذكية والري الآلي الموفر للمياه' }
    ]
  },
  {
    lessonId: 'p2_t1_u1_l2',
    unitNumber: 1,
    lessonNumber: 2,
    titleEn: 'Lesson 2: Advanced Cyber Threats',
    titleAr: 'الدرس 2: التهديدات السيبرانية المتقدمة وطرق مواجهتها',
    keyPointsEn: [
      'Ransomware encrypts a victim’s files and demands money for the decryption key; regular offline backups are the strongest defense.',
      'Distributed Denial of Service (DDoS) attacks flood a server with fake traffic from botnets to make websites unavailable.',
      'Advanced Social Engineering (spear phishing, pretexting, and baiting) manipulates human trust to steal credentials; MFA and Zero Trust mitigate risk.'
    ],
    keyPointsAr: [
      'برمجيات الفدية (Ransomware) تشفّر ملفات الضحية وتطلب فدية لفكها؛ وأقوى حماية ضدها هي النسخ الاحتياطي المنتظم غير المتصل.',
      'هجمات حجب الخدمة الموزعة (DDoS) تغمر الخادم بطلبات وهمية ضخمة لتعطيل المواقع عن المستخدمين الشرعيين.',
      'الهندسة الاجتماعية المتقدمة (التصيد الموجه والاحتيال) تستغل الثقة البشرية لسرقة كلمات المرور؛ وتقلل المصادقة متعددة العوامل (MFA) مخاطرها.'
    ],
    keyTerms: [
      { term: 'Ransomware', meaningAr: 'برمجيات الفدية الخبيثة لتشفير الملفات' },
      { term: 'DDoS Attack', meaningAr: 'هجوم حجب الخدمة الموزع لتعطيل الخوادم' },
      { term: 'Social Engineering', meaningAr: 'الهندسة الاجتماعية وخداع المستخدمين' },
      { term: 'MFA', meaningAr: 'المصادقة متعددة العوامل' }
    ]
  },
  {
    lessonId: 'p2_t1_u1_l3',
    unitNumber: 1,
    lessonNumber: 3,
    titleEn: 'Lesson 3: Big Data (5Vs & Sources)',
    titleAr: 'الدرس 3: البيانات الضخمة (Big Data) وخصائصها ومصادرها',
    keyPointsEn: [
      'Big Data refers to extremely large, fast-growing datasets that traditional spreadsheets and databases cannot process efficiently.',
      'The 5Vs of Big Data are Volume (huge size), Velocity (high speed), Variety (structured/unstructured types), Veracity (accuracy/trust), and Value (useful insight).',
      'Major Big Data sources include social media platforms, IoT smart sensors, financial transactions, satellites, and hospital medical records.'
    ],
    keyPointsAr: [
      'البيانات الضخمة هي مجموعات بيانات هائلة وسريعة النمو تعجز الجداول التقليدية وقواعد البيانات العادية عن معالجتها بكفاءة.',
      'خصائص البيانات الضخمة الخمس (5Vs): الحجم (Volume)، السرعة (Velocity)، التنوع (Variety)، المصداقية (Veracity)، والقيمة (Value).',
      'من أهم مصادر البيانات الضخمة: منصات التواصل الاجتماعي، مستشعرات إنترنت الأشياء، المعاملات المالية، الأقمار الصناعية، والسجلات الطبية.'
    ],
    keyTerms: [
      { term: 'Big Data', meaningAr: 'البيانات الضخمة' },
      { term: '5Vs (Volume, Velocity, Variety, Veracity, Value)', meaningAr: 'خصائص البيانات الضخمة الخمس' },
      { term: 'Unstructured Data', meaningAr: 'بيانات غير مهيكلة (صور، فيديو، نصوص حرة)' }
    ]
  },
  {
    lessonId: 'p2_t1_u1_l4',
    unitNumber: 1,
    lessonNumber: 4,
    titleEn: 'Lesson 4: Big Data & Artificial Intelligence',
    titleAr: 'الدرس 4: البيانات الضخمة وعلاقتها بالذكاء الاصطناعي',
    keyPointsEn: [
      'Big Data is the fuel that trains Machine Learning and AI models: more clean, diverse data improves prediction accuracy.',
      'AI extracts hidden patterns and insights from Big Data in healthcare diagnostics, smart traffic routing, personalized learning, and e-commerce recommendations.',
      'Data cleaning and removing bias before training are essential because biased or inaccurate data leads to unfair AI decisions.'
    ],
    keyPointsAr: [
      'البيانات الضخمة هي الوقود الأساسي لتدريب نماذج الذكاء الاصطناعي وتعلم الآلة؛ فكلما كانت البيانات نظيفة ومتنوعة زادت دقة التنبؤ.',
      'يستخرج الذكاء الاصطناعي الأنماط الخفية من البيانات الضخمة في التشخيص الطبي، وتنظيم المرور الذكي، والتعلم المخصص، وتوصيات التجارة الإلكترونية.',
      'تنظيف البيانات وإزالة التحيز قبل التدريب خطوة حاسمة لأن البيانات غير الدقيقة أو المتحيزة تنتج قرارات ذكاء اصطناعي غير عادلة.'
    ],
    keyTerms: [
      { term: 'Machine Learning', meaningAr: 'تعلم الآلة (استخراج الأنماط من البيانات)' },
      { term: 'Data Cleaning', meaningAr: 'تنظيف البيانات وإزالة الأخطاء قبل التدريب' },
      { term: 'Predictive Analytics', meaningAr: 'التحليلات التنبؤية بالذكاء الاصطناعي' }
    ]
  },
  {
    lessonId: 'p2_t1_u2_l1',
    unitNumber: 2,
    lessonNumber: 1,
    titleEn: 'Lesson 5: Professional Website UI/UX Design Principles',
    titleAr: 'الدرس 5: مبادئ تصميم واجهات احترافية شيقة للمواقع الإلكترونية (UI/UX)',
    keyPointsEn: [
      'User Interface (UI) focuses on visual elements (colors, typography, buttons, layout), while User Experience (UX) focuses on ease of use, navigation clarity, and user satisfaction.',
      'Core website design principles include simplicity, visual hierarchy, color contrast, consistency across pages, and responsive mobile-friendly layout.',
      'Planning a website starts with defining the target audience, drawing a wireframe sketch, organizing clear navigation menus, and ensuring accessibility.'
    ],
    keyPointsAr: [
      'واجهة المستخدم (UI) تهتم بالعناصر البصرية (الألوان، الخطوط، الأزرار، التخطيط)، بينما تجربة المستخدم (UX) تهتم بسهولة الاستخدام ووضوح التنقل ورضا الزائر.',
      'من مبادئ التصميم الاحترافي: البساطة، التدرج البصري، تباين الألوان، الاتساق بين الصفحات، والتصميم المتجاوب مع الهواتف (Responsive).',
      'يبدأ التخطيط للموقع بتحديد الجمهور المستهدف، ورسم مخطط هيكلي (Wireframe)، وتنظيم قوائم تنقل واضحة، ومراعاة إتاحة الوصول (Accessibility).'
    ],
    keyTerms: [
      { term: 'UI (User Interface)', meaningAr: 'واجهة المستخدم البصرية' },
      { term: 'UX (User Experience)', meaningAr: 'تجربة المستخدم وسهولة التفاعل' },
      { term: 'Wireframe', meaningAr: 'المخطط الهيكلي الأولي لصفحة الويب' },
      { term: 'Responsive Design', meaningAr: 'التصميم المتجاوب مع جميع الشاشات' }
    ]
  },
  {
    lessonId: 'p2_t1_u2_l2',
    unitNumber: 2,
    lessonNumber: 2,
    titleEn: 'Lesson 6: Styling Webpages (HTML & CSS)',
    titleAr: 'الدرس 6: تنسيق صفحات الويب (HTML & CSS)',
    keyPointsEn: [
      'HTML defines webpage structure and content (<h1>, <p>, <a>, <img>, <div>), while CSS controls visual styling (colors, fonts, spacing, layout).',
      'CSS can be applied in three ways: Inline (style attribute), Internal (<style> inside <head>), and External (<link rel="stylesheet" href="style.css">) — External is best for multi-page sites.',
      'A CSS rule consists of a selector and declaration block: selector { property: value; } — e.g., body { background-color: #f8fafc; font-family: Arial; }.'
    ],
    keyPointsAr: [
      'تحدد لغة HTML بنية الصفحة ومحتواها (العناوين والفقرات والصور والروابط)، بينما تتحكم لغة CSS في التنسيق والمظهر (الألوان والخطوط والهوامش والتخطيط).',
      'يمكن تطبيق CSS بثلاث طرق: مضمّن داخل الوسم (Inline)، داخلي داخل <style>، أو ملف خارجي (External) عبر <link> وهي الطريقة الأفضل للمواقع متعددة الصفحات.',
      'تتكوّن قاعدة CSS من محدد (Selector) وخصائص وقيم: selector { property: value; } مثل تغيير لون النص color أو الخلفية background-color.'
    ],
    keyTerms: [
      { term: 'CSS (Cascading Style Sheets)', meaningAr: 'أوراق الأنماط المتتالية لتنسيق صفحات الويب' },
      { term: 'External CSS', meaningAr: 'ملف CSS خارجي يُربط بوسم <link>' },
      { term: 'Selector & Property', meaningAr: 'المحدد والخاصية في قاعدة CSS' }
    ]
  },
  {
    lessonId: 'p2_t1_u2_l3',
    unitNumber: 2,
    lessonNumber: 3,
    titleEn: 'Lesson 7: My Digital Project for My School',
    titleAr: 'الدرس 7: مشروعي الرقمي لمدرستي',
    keyPointsEn: [
      'Building a complete school website follows 4 structured stages: Planning & Wireframing, Content Collection, HTML/CSS Implementation, and Testing & Publishing.',
      'Consistent navigation links (Home, Activities, Timetable, Contact) and RTL Arabic support (dir="rtl" lang="ar") make the school site clear and accessible.',
      'Testing checks broken links, image alt text, contrast readability, and responsiveness on both desktop and smartphone screens before launch.'
    ],
    keyPointsAr: [
      'يمر بناء موقع المدرسة الرقمي بأربع مراحل منظمة: التخطيط ورسم الهيكل، جمع المحتوى، التنفيذ بـ HTML وCSS، ثم الاختبار والنشر.',
      'تسهّل قائمة التنقل الثابتة (الرئيسية، الأنشطة، الجدول، التواصل) وتحديد اتجاه العربية dir="rtl" تصفح الموقع بوضوح.',
      'يشمل الاختبار قبل الإطلاق فحص الروابط المعطلة، والنص البديل للصور alt، ووضوح تباين الألوان، وتجاوب الصفحات على الكمبيوتر والموبايل.'
    ],
    keyTerms: [
      { term: 'dir="rtl"', meaningAr: 'توجيه النص من اليمين إلى اليسار للغة العربية' },
      { term: 'alt attribute', meaningAr: 'النص البديل للصورة لدعم إتاحة الوصول' },
      { term: 'Website Testing', meaningAr: 'اختبار الروابط والتجاوب قبل النشر' }
    ]
  }
];

export const PREP2_ICT_TERM1_BANK: Prep2QuestionItem[] = [
  // Lesson 1: Smart Systems & Climate Change
  {
    id: 'p2-l1-q1',
    lessonId: 'p2_t1_u1_l1',
    unitNumber: 1,
    questionType: 'mcq',
    questionText: 'Which combination makes a smart environmental monitoring system work automatically?',
    questionTextAr: 'ما المزيج الذي يجعل نظام مراقبة البيئة الذكي يعمل تلقائياً؟',
    options: ['IoT Sensors + AI + Automated Control', 'Only printed charts', 'Manual paper logs', 'Offline calculators'],
    optionsAr: ['مستشعرات إنترنت الأشياء + الذكاء الاصطناعي + التحكم الآلي', 'الرسوم الورقية فقط', 'السجلات الورقية اليدوية', 'الآلات الحاسبة غير المتصلة'],
    correctAnswer: 'IoT Sensors + AI + Automated Control',
    correctAnswerAr: 'مستشعرات إنترنت الأشياء + الذكاء الاصطناعي + التحكم الآلي',
    marks: 1,
    difficulty: 'easy',
    explanation: 'Smart systems pair IoT sensors with AI analytics and automated actuators.',
    explanationAr: 'الأنظمة الذكية تجمع بين مستشعرات IoT وتحليلات الذكاء الاصطناعي والاستجابة الآلية.'
  },
  {
    id: 'p2-l1-q2',
    lessonId: 'p2_t1_u1_l1',
    unitNumber: 1,
    questionType: 'mcq',
    questionText: 'How do smart irrigation systems help face climate change?',
    questionTextAr: 'كيف تساعد أنظمة الري الذكي في مواجهة التغيرات المناخية؟',
    options: ['Measure soil moisture and irrigate only when needed', 'Run water pumps 24 hours continuously', 'Increase fossil fuel consumption', 'Replace all soil with plastic'],
    optionsAr: ['قياس رطوبة التربة والري فقط عند الحاجة لتوفير المياه', 'تشغيل المضخات 24 ساعة باستمرار', 'زيادة استهلاك الوقود الأحفوري', 'استبدال التربة بالبلاستيك'],
    correctAnswer: 'Measure soil moisture and irrigate only when needed',
    correctAnswerAr: 'قياس رطوبة التربة والري فقط عند الحاجة لتوفير المياه',
    marks: 1,
    difficulty: 'easy',
    explanation: 'Soil moisture sensors prevent water waste and optimize crop growth.',
    explanationAr: 'تقيس مستشعرات الرطوبة حاجة النبات الفعلية للماء فتمنع الهدر.'
  },
  {
    id: 'p2-l1-q3',
    lessonId: 'p2_t1_u1_l1',
    unitNumber: 1,
    questionType: 'true_false',
    questionText: 'AI early warning systems can analyze satellite and weather sensor data to predict floods and heatwaves.',
    questionTextAr: 'تستطيع أنظمة الإنذار المبكر بالذكاء الاصطناعي تحليل بيانات الأقمار الصناعية والمستشعرات للتنبؤ بالفيضانات وموجات الحر.',
    options: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswer: 'True',
    correctAnswerAr: 'صح',
    marks: 1,
    difficulty: 'easy',
    explanation: 'AI models detect extreme weather patterns early to protect communities.',
    explanationAr: 'يكتشف الذكاء الاصطناعي أنماط الطقس المتطرف مبكراً لحماية السكان.'
  },
  {
    id: 'p2-l1-q4',
    lessonId: 'p2_t1_u1_l1',
    unitNumber: 1,
    questionType: 'fill_blanks',
    questionText: 'Devices connected to the internet that collect environmental readings like temperature and humidity are called ______ sensors.',
    questionTextAr: 'الأجهزة المتصلة بالإنترنت التي تجمع قراءات بيئية مثل الحرارة والرطوبة تُسمى مستشعرات ______.',
    correctAnswer: 'IoT',
    correctAnswerAr: 'إنترنت الأشياء (IoT)',
    keywords: ['iot', 'internet of things', 'إنترنت الأشياء', 'انترنت الاشياء'],
    marks: 1,
    difficulty: 'medium',
    explanation: 'IoT (Internet of Things) sensors continuously stream environmental telemetry.',
    explanationAr: 'مستشعرات إنترنت الأشياء (IoT) تنقل القياسات البيئية باستمرار.'
  },
  {
    id: 'p2-l1-q5',
    lessonId: 'p2_t1_u1_l1',
    unitNumber: 1,
    questionType: 'short_answer',
    questionText: 'Mention two ways smart systems reduce negative climate change impacts.',
    questionTextAr: 'اذكر طريقتين تساعد بهما الأنظمة الذكية في تقليل آثار التغيرات المناخية.',
    correctAnswer: 'Smart irrigation saves water; smart energy grids and AI early warning systems cut emissions and predict disasters.',
    correctAnswerAr: 'الري الذكي لتوفير المياه، والشبكات الذكية لترشيد الطاقة، وأنظمة الإنذار المبكر للتنبؤ بالكوارث المناخية.',
    keywords: ['irrigation', 'water', 'energy', 'warning', 'ري', 'مياه', 'طاقة', 'إنذار'],
    marks: 2,
    difficulty: 'medium',
    explanation: 'Smart agriculture, smart grids, and AI disaster forecasting are key climate tools.',
    explanationAr: 'الزراعة الذكية والشبكات الذكية والإنذار المبكر أبرز تطبيقات مواجهة التغير المناخي.'
  },

  // Lesson 2: Advanced Cyber Threats
  {
    id: 'p2-l2-q1',
    lessonId: 'p2_t1_u1_l2',
    unitNumber: 1,
    questionType: 'mcq',
    questionText: 'Which cyber threat encrypts your files and demands money to unlock them?',
    questionTextAr: 'أي تهديد سيبراني يقوم بتشفير ملفاتك ويطلب مبلغاً مالياً لفك التشفير؟',
    options: ['Ransomware', 'Firewall', 'Antivirus update', 'Search engine'],
    optionsAr: ['برمجيات الفدية (Ransomware)', 'جدار الحماية', 'تحديث مضاد الفيروسات', 'محرك البحث'],
    correctAnswer: 'Ransomware',
    correctAnswerAr: 'برمجيات الفدية (Ransomware)',
    marks: 1,
    difficulty: 'easy',
    explanation: 'Ransomware locks or encrypts victim data and demands ransom.',
    explanationAr: 'برمجيات الفدية تشفر البيانات وتطلب فدية لفكها.'
  },
  {
    id: 'p2-l2-q2',
    lessonId: 'p2_t1_u1_l2',
    unitNumber: 1,
    questionType: 'mcq',
    questionText: 'What is the main goal of a DDoS (Distributed Denial of Service) attack?',
    questionTextAr: 'ما الهدف الرئيسي من هجوم حجب الخدمة الموزع (DDoS)؟',
    options: ['Overwhelming a server with fake traffic to make it unavailable', 'Making a website load faster', 'Backing up user documents', 'Improving Wi-Fi range'],
    optionsAr: ['إغراق الخادم بحركة مرور وهمية لتعطيل الخدمة عن المستخدمين', 'تسريع تحميل الموقع', 'نسخ ملفات المستخدمين احتياطياً', 'زيادة مدى شبكة الواي فاي'],
    correctAnswer: 'Overwhelming a server with fake traffic to make it unavailable',
    correctAnswerAr: 'إغراق الخادم بحركة مرور وهمية لتعطيل الخدمة عن المستخدمين',
    marks: 1,
    difficulty: 'medium',
    explanation: 'DDoS floods target servers with traffic from many compromised devices.',
    explanationAr: 'هجوم DDoS يغرق الخادم بطلبات ضخمة من أجهزة متعددة حتى تتوقف الخدمة.'
  },
  {
    id: 'p2-l2-q3',
    lessonId: 'p2_t1_u1_l2',
    unitNumber: 1,
    questionType: 'true_false',
    questionText: 'Keeping regular offline backups is one of the strongest defenses against ransomware.',
    questionTextAr: 'يُعد الاحتفاظ بنسخ احتياطية منتظمة غير متصلة بالإنترنت من أقوى وسائل الحماية ضد برمجيات الفدية.',
    options: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswer: 'True',
    correctAnswerAr: 'صح',
    marks: 1,
    difficulty: 'easy',
    explanation: 'Offline backups allow full recovery without paying ransom.',
    explanationAr: 'النسخ الاحتياطي غير المتصل يمكّن من استعادة الملفات دون دفع فدية.'
  },
  {
    id: 'p2-l2-q4',
    lessonId: 'p2_t1_u1_l2',
    unitNumber: 1,
    questionType: 'fill_blanks',
    questionText: 'Manipulating people psychologically to reveal passwords or click fake links is called ______ engineering.',
    questionTextAr: 'خداع الأشخاص نفسياً للكشف عن كلمات المرور أو الضغط على روابط مزيفة يُسمى الهندسة ______.',
    correctAnswer: 'Social',
    correctAnswerAr: 'الاجتماعية',
    keywords: ['social', 'الاجتماعية', 'اجتماعية', 'الاجتماعيه'],
    marks: 1,
    difficulty: 'easy',
    explanation: 'Social engineering targets human trust rather than technical flaws.',
    explanationAr: 'الهندسة الاجتماعية تستغل الثقة البشرية بدلاً من الثغرات التقنية.'
  },
  {
    id: 'p2-l2-q5',
    lessonId: 'p2_t1_u1_l2',
    unitNumber: 1,
    questionType: 'short_answer',
    questionText: 'Give two practical steps to defend against advanced cyber threats.',
    questionTextAr: 'اذكر خطوتين عمليتين للوقاية من التهديدات السيبرانية المتقدمة.',
    correctAnswer: 'Enable Multi-Factor Authentication (MFA), keep software updated, verify links before clicking, and maintain offline backups.',
    correctAnswerAr: 'تفعيل المصادقة متعددة العوامل (MFA)، تحديث البرامج باستمرار، التحقق من الروابط، والاحتفاظ بنسخ احتياطية غير متصلة.',
    keywords: ['mfa', 'backup', 'update', 'password', 'مصادقة', 'نسخ', 'تحديث', 'كلمة مرور'],
    marks: 2,
    difficulty: 'medium',
    explanation: 'Layered security (MFA + updates + backups + awareness) stops most attacks.',
    explanationAr: 'تعدد طبقات الحماية يمنع معظم الهجمات السيبرانية.'
  },

  // Lesson 3: Big Data
  {
    id: 'p2-l3-q1',
    lessonId: 'p2_t1_u1_l3',
    unitNumber: 1,
    questionType: 'mcq',
    questionText: 'Which of the 5Vs of Big Data refers to the speed at which data is generated and processed?',
    questionTextAr: 'أي خاصية من خصائص البيانات الضخمة الخمس (5Vs) تشير إلى سرعة توليد البيانات ومعالجتها؟',
    options: ['Velocity', 'Volume', 'Variety', 'Veracity'],
    optionsAr: ['السرعة (Velocity)', 'الحجم (Volume)', 'التنوع (Variety)', 'المصداقية (Veracity)'],
    correctAnswer: 'Velocity',
    correctAnswerAr: 'السرعة (Velocity)',
    marks: 1,
    difficulty: 'easy',
    explanation: 'Velocity measures how fast new data arrives and must be processed.',
    explanationAr: 'السرعة (Velocity) تعبّر عن معدل تدفق البيانات ومعالجتها الفورية.'
  },
  {
    id: 'p2-l3-q2',
    lessonId: 'p2_t1_u1_l3',
    unitNumber: 1,
    questionType: 'mcq',
    questionText: 'Which of the following is an example of unstructured data inside Big Data?',
    questionTextAr: 'أي مما يلي يُعد مثالاً على البيانات غير المهيكلة (Unstructured Data) ضمن البيانات الضخمة؟',
    options: ['Social media videos and voice clips', 'A simple Excel attendance table with fixed columns', 'Student ID numbers in a SQL table', 'Dates in YYYY-MM-DD format'],
    optionsAr: ['مقاطع الفيديو والصوت على منصات التواصل', 'جدول حضور منظم بأعمدة ثابتة في Excel', 'أرقام تعريف الطلاب في جدول SQL', 'تواريخ بصيغة ثابتة'],
    correctAnswer: 'Social media videos and voice clips',
    correctAnswerAr: 'مقاطع الفيديو والصوت على منصات التواصل',
    marks: 1,
    difficulty: 'medium',
    explanation: 'Videos, images, and free-form text have no fixed tabular schema.',
    explanationAr: 'الفيديو والصور والصوت والنصوص الحرة لا تتبع بنية جدولية ثابتة.'
  },
  {
    id: 'p2-l3-q3',
    lessonId: 'p2_t1_u1_l3',
    unitNumber: 1,
    questionType: 'true_false',
    questionText: 'Veracity in Big Data refers to the trustworthiness, accuracy, and quality of the data.',
    questionTextAr: 'تشير خاصية المصداقية (Veracity) في البيانات الضخمة إلى موثوقية البيانات ودقتها وجودتها.',
    options: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswer: 'True',
    correctAnswerAr: 'صح',
    marks: 1,
    difficulty: 'easy',
    explanation: 'Veracity ensures data is reliable and free from major noise or errors.',
    explanationAr: 'المصداقية تعني دقة البيانات وخلوها من الأخطاء والتضليل.'
  },
  {
    id: 'p2-l3-q4',
    lessonId: 'p2_t1_u1_l3',
    unitNumber: 1,
    questionType: 'fill_blanks',
    questionText: 'The Big Data property that measures the huge size of collected datasets (terabytes and petabytes) is called ______.',
    questionTextAr: 'خاصية البيانات الضخمة التي تعبر عن الحجم الهائل للبيانات (تيرابايت وبيتابايت) تُسمى ______.',
    correctAnswer: 'Volume',
    correctAnswerAr: 'الحجم (Volume)',
    keywords: ['volume', 'الحجم', 'حجم'],
    marks: 1,
    difficulty: 'easy',
    explanation: 'Volume represents the massive scale of Big Data.',
    explanationAr: 'الحجم (Volume) يشير إلى ضخامة كمية البيانات المخزنة.'
  },
  {
    id: 'p2-l3-q5',
    lessonId: 'p2_t1_u1_l3',
    unitNumber: 1,
    questionType: 'short_answer',
    questionText: 'List the 5Vs of Big Data.',
    questionTextAr: 'اذكر خصائص البيانات الضخمة الخمس (5Vs).',
    correctAnswer: 'Volume, Velocity, Variety, Veracity, and Value.',
    correctAnswerAr: 'الحجم (Volume)، السرعة (Velocity)، التنوع (Variety)، المصداقية (Veracity)، القيمة (Value).',
    keywords: ['volume', 'velocity', 'variety', 'veracity', 'value', 'الحجم', 'السرعة', 'التنوع', 'المصداقية', 'القيمة'],
    marks: 2,
    difficulty: 'medium',
    explanation: 'All five Vs define Big Data challenges and benefits.',
    explanationAr: 'الخصائص الخمس هي الإطار المعتمد لوصف البيانات الضخمة.'
  },

  // Lesson 4: Big Data & AI
  {
    id: 'p2-l4-q1',
    lessonId: 'p2_t1_u1_l4',
    unitNumber: 1,
    questionType: 'mcq',
    questionText: 'Why is Big Data essential for Artificial Intelligence and Machine Learning?',
    questionTextAr: 'لماذا تُعد البيانات الضخمة ضرورية للذكاء الاصطناعي وتعلم الآلة؟',
    options: ['It provides large diverse examples needed to train accurate models', 'It turns off the CPU to save power', 'It replaces the need for software', 'It deletes internet connections'],
    optionsAr: ['لأنها توفر أمثلة ضخمة ومتنوعة لتدريب نماذج دقيقة', 'لأنها تطفئ المعالج لتوفير الطاقة', 'لأنها تلغي الحاجة للبرامج', 'لأنها تحذف الاتصال بالإنترنت'],
    correctAnswer: 'It provides large diverse examples needed to train accurate models',
    correctAnswerAr: 'لأنها توفر أمثلة ضخمة ومتنوعة لتدريب نماذج دقيقة',
    marks: 1,
    difficulty: 'easy',
    explanation: 'Machine learning models discover patterns from large volumes of training examples.',
    explanationAr: 'تتعلم نماذج الذكاء الاصطناعي الأنماط من كميات كبيرة ومتنوعة من البيانات.'
  },
  {
    id: 'p2-l4-q2',
    lessonId: 'p2_t1_u1_l4',
    unitNumber: 1,
    questionType: 'mcq',
    questionText: 'What happens if an AI model is trained on biased or uncleaned Big Data?',
    questionTextAr: 'ماذا يحدث إذا دُرّب نموذج ذكاء اصطناعي على بيانات ضخمة متحيزة أو غير نظيفة؟',
    options: ['It produces inaccurate or unfair predictions', 'It automatically fixes all errors perfectly', 'It uses zero memory', 'It becomes immune to bias'],
    optionsAr: ['ينتج تنبؤات غير دقيقة أو قرارات متحيزة غير عادلة', 'يصلح جميع الأخطاء تلقائياً دون تدخل', 'لا يستخدم أي ذاكرة', 'يصبح محصناً ضد التحيز'],
    correctAnswer: 'It produces inaccurate or unfair predictions',
    correctAnswerAr: 'ينتج تنبؤات غير دقيقة أو قرارات متحيزة غير عادلة',
    marks: 1,
    difficulty: 'medium',
    explanation: 'Garbage in, garbage out: data quality directly controls AI fairness and accuracy.',
    explanationAr: 'جودة البيانات تحدد مباشرة دقة وعدالة قرارات الذكاء الاصطناعي.'
  },
  {
    id: 'p2-l4-q3',
    lessonId: 'p2_t1_u1_l4',
    unitNumber: 1,
    questionType: 'true_false',
    questionText: 'Combining Big Data and AI helps hospitals analyze medical images and detect diseases earlier.',
    questionTextAr: 'يساعد دمج البيانات الضخمة والذكاء الاصطناعي المستشفيات في تحليل الصور الطبية واكتشاف الأمراض مبكراً.',
    options: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswer: 'True',
    correctAnswerAr: 'صح',
    marks: 1,
    difficulty: 'easy',
    explanation: 'AI medical imaging models trained on vast datasets assist doctors in early detection.',
    explanationAr: 'تدعم نماذج الذكاء الاصطناعي الأطباء في قراءة الأشعة والكشف المبكر.'
  },
  {
    id: 'p2-l4-q4',
    lessonId: 'p2_t1_u1_l4',
    unitNumber: 1,
    questionType: 'fill_blanks',
    questionText: 'Removing errors, duplicates, and missing entries from data before training AI is called data ______.',
    questionTextAr: 'إزالة الأخطاء والتكرار والقيم الناقصة من البيانات قبل تدريب الذكاء الاصطناعي تُسمى ______ البيانات.',
    correctAnswer: 'cleaning',
    correctAnswerAr: 'تنظيف',
    keywords: ['cleaning', 'cleansing', 'تنظيف', 'تنقية'],
    marks: 1,
    difficulty: 'medium',
    explanation: 'Data cleaning ensures high veracity before training models.',
    explanationAr: 'تنظيف البيانات يرفع جودتها قبل مرحلة التدريب.'
  },
  {
    id: 'p2-l4-q5',
    lessonId: 'p2_t1_u1_l4',
    unitNumber: 1,
    questionType: 'short_answer',
    questionText: 'Name two real-world fields where Big Data and AI work together.',
    questionTextAr: 'اذكر مجالين عمليين يتكامل فيهما الذكاء الاصطناعي والبيانات الضخمة.',
    correctAnswer: 'Healthcare diagnostics, smart traffic navigation, personalized education, and e-commerce recommendations.',
    correctAnswerAr: 'التشخيص الطبي، وتنظيم المرور الذكي، والتعليم المخصص، وتوصيات التجارة الإلكترونية.',
    keywords: ['health', 'medical', 'traffic', 'education', 'commerce', 'طبي', 'مرور', 'تعليم', 'تجارة'],
    marks: 2,
    difficulty: 'easy',
    explanation: 'Healthcare, traffic, education, and finance heavily combine AI and Big Data.',
    explanationAr: 'الطب والمرور والتعليم والتجارة الإلكترونية من أبرز مجالات التكامل.'
  },

  // Lesson 5: UI/UX Design Principles
  {
    id: 'p2-l5-q1',
    lessonId: 'p2_t1_u2_l1',
    unitNumber: 2,
    questionType: 'mcq',
    questionText: 'What is the main difference between UI and UX in web design?',
    questionTextAr: 'ما الفرق الأساسي بين واجهة المستخدم (UI) وتجربة المستخدم (UX) في تصميم المواقع؟',
    options: ['UI is the visual look and elements; UX is the overall ease of use and user journey', 'UI is only backend code; UX is only hardware', 'UI and UX mean deleting colors', 'UX only applies to printers'],
    optionsAr: ['UI هي المظهر والعناصر البصرية، بينما UX هي سهولة الاستخدام وتجربة الزائر الكاملة', 'UI كود خادم فقط وUX عتاد فقط', 'كلاهما يعني حذف الألوان', 'UX خاص بالطابعات فقط'],
    correctAnswer: 'UI is the visual look and elements; UX is the overall ease of use and user journey',
    correctAnswerAr: 'UI هي المظهر والعناصر البصرية، بينما UX هي سهولة الاستخدام وتجربة الزائر الكاملة',
    marks: 1,
    difficulty: 'easy',
    explanation: 'UI covers visual layout/buttons/colors; UX covers usability, clarity, and satisfaction.',
    explanationAr: 'تهتم UI بالشكل البصري، وتهتم UX بسهولة التفاعل ووضوح الرحلة داخل الموقع.'
  },
  {
    id: 'p2-l5-q2',
    lessonId: 'p2_t1_u2_l1',
    unitNumber: 2,
    questionType: 'mcq',
    questionText: 'What is a Wireframe used for before writing HTML and CSS code?',
    questionTextAr: 'فيمَ يُستخدم المخطط الهيكلي (Wireframe) قبل كتابة كود HTML وCSS؟',
    options: ['Sketching the page layout and section placement early', 'Encrypting user passwords', 'Hosting files on a cloud server', 'Compiling Python scripts'],
    optionsAr: ['رسم تخطيط أولي لمواقع الأقسام والعناصر داخل الصفحة قبل التنفيذ', 'تشفير كلمات مرور المستخدمين', 'استضافة الملفات على خادم سحابي', 'ترجمة أكواد بايثون'],
    correctAnswer: 'Sketching the page layout and section placement early',
    correctAnswerAr: 'رسم تخطيط أولي لمواقع الأقسام والعناصر داخل الصفحة قبل التنفيذ',
    marks: 1,
    difficulty: 'medium',
    explanation: 'Wireframes map page structure cleanly before coding begins.',
    explanationAr: 'يساعد المخطط الهيكلي في ترتيب عناصر الصفحة وتجربتها قبل البرمجة.'
  },
  {
    id: 'p2-l5-q3',
    lessonId: 'p2_t1_u2_l1',
    unitNumber: 2,
    questionType: 'true_false',
    questionText: 'Responsive web design allows a website to adapt cleanly to desktop, tablet, and smartphone screens.',
    questionTextAr: 'يتيح التصميم المتجاوب (Responsive Design) تكيّف الموقع بوضوح مع شاشات الكمبيوتر والتابلت والهواتف الذكية.',
    options: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswer: 'True',
    correctAnswerAr: 'صح',
    marks: 1,
    difficulty: 'easy',
    explanation: 'Responsive layouts adjust columns, font sizes, and images for every viewport.',
    explanationAr: 'يضبط التصميم المتجاوب التخطيط وحجم العناصر تلقائياً حسب حجم الشاشة.'
  },
  {
    id: 'p2-l5-q4',
    lessonId: 'p2_t1_u2_l1',
    unitNumber: 2,
    questionType: 'fill_blanks',
    questionText: 'Good color ______ between text and background makes website content easy to read for all users.',
    questionTextAr: 'تحقيق ______ جيد بين لون النص ولون الخلفية يجعل محتوى الموقع سهل القراءة لجميع المستخدمين.',
    correctAnswer: 'contrast',
    correctAnswerAr: 'تباين',
    keywords: ['contrast', 'تباين', 'التباين'],
    marks: 1,
    difficulty: 'easy',
    explanation: 'Strong visual contrast improves readability and accessibility.',
    explanationAr: 'التباين البصري الواضح يسهّل القراءة ويدعم إتاحة الوصول.'
  },
  {
    id: 'p2-l5-q5',
    lessonId: 'p2_t1_u2_l1',
    unitNumber: 2,
    questionType: 'short_answer',
    questionText: 'Mention three principles of an attractive, user-friendly website.',
    questionTextAr: 'اذكر ثلاثة مبادئ لتصميم موقع إلكتروني احترافي وجذاب.',
    correctAnswer: 'Simplicity, consistent navigation/colors, high readability contrast, visual hierarchy, and responsive design.',
    correctAnswerAr: 'البساطة، الاتساق في الألوان والقوائم، وضوح تباين النص، التدرج البصري، والتصميم المتجاوب.',
    keywords: ['simplicity', 'consistent', 'contrast', 'responsive', 'بساطة', 'اتساق', 'تباين', 'متجاوب'],
    marks: 2,
    difficulty: 'easy',
    explanation: 'Clear hierarchy, consistency, contrast, and responsiveness define strong UI/UX.',
    explanationAr: 'البساطة والاتساق والتباين والتجاوب أسس واجهة المستخدم الاحترافية.'
  },

  // Lesson 6: HTML & CSS
  {
    id: 'p2-l6-q1',
    lessonId: 'p2_t1_u2_l2',
    unitNumber: 2,
    questionType: 'mcq',
    questionText: 'Which CSS method is best for styling an entire multi-page website consistently from one file?',
    questionTextAr: 'ما أفضل طريقة لكتابة CSS لتنسيق موقع كامل متعدد الصفحات باتساق من ملف واحد؟',
    options: ['External CSS linked via <link rel="stylesheet">', 'Inline style on every single tag', 'Writing CSS inside an image file', 'Renaming .html to .jpg'],
    optionsAr: ['ملف CSS خارجي مربوط بوسم <link rel="stylesheet">', 'تنسيق مضمّن Inline على كل وسم على حدة', 'كتابة CSS داخل ملف صورة', 'تغيير امتداد الصفحة إلى .jpg'],
    correctAnswer: 'External CSS linked via <link rel="stylesheet">',
    correctAnswerAr: 'ملف CSS خارجي مربوط بوسم <link rel="stylesheet">',
    marks: 1,
    difficulty: 'easy',
    explanation: 'External stylesheets let one CSS file control dozens of HTML pages cleanly.',
    explanationAr: 'يتيح ملف CSS الخارجي تعديل تنسيق جميع صفحات الموقع من مكان واحد.'
  },
  {
    id: 'p2-l6-q2',
    lessonId: 'p2_t1_u2_l2',
    unitNumber: 2,
    questionType: 'mcq',
    questionText: 'In the CSS rule `h1 { color: navy; font-size: 28px; }`, what is `h1` called?',
    questionTextAr: 'في قاعدة CSS التالية `h1 { color: navy; font-size: 28px; }` ماذا يُسمى الجزء `h1`؟',
    options: ['Selector', 'Value', 'Browser URL', 'Comment'],
    optionsAr: ['المحدد (Selector)', 'القيمة (Value)', 'عنوان الرابط', 'تعليق'],
    correctAnswer: 'Selector',
    correctAnswerAr: 'المحدد (Selector)',
    marks: 1,
    difficulty: 'easy',
    explanation: 'The selector targets which HTML elements receive the CSS declarations.',
    explanationAr: 'المحدد (Selector) يحدد عناصر HTML التي ستُطبّق عليها خصائص التنسيق.'
  },
  {
    id: 'p2-l6-q3',
    lessonId: 'p2_t1_u2_l2',
    unitNumber: 2,
    questionType: 'true_false',
    questionText: 'HTML defines the structure and content of a webpage, whereas CSS defines its visual styling.',
    questionTextAr: 'تحدد لغة HTML بنية الصفحة ومحتواها، بينما تحدد لغة CSS مظهرها وتنسيقها البصري.',
    options: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswer: 'True',
    correctAnswerAr: 'صح',
    marks: 1,
    difficulty: 'easy',
    explanation: 'Separating content (HTML) from presentation (CSS) is a core web standard.',
    explanationAr: 'فصل المحتوى (HTML) عن التنسيق (CSS) مبدأ أساسي في تطوير الويب.'
  },
  {
    id: 'p2-l6-q4',
    lessonId: 'p2_t1_u2_l2',
    unitNumber: 2,
    questionType: 'fill_blanks',
    questionText: 'The CSS property used to change the background color of an element is ______.',
    questionTextAr: 'خاصية CSS المستخدمة لتغيير لون خلفية العنصر هي ______.',
    correctAnswer: 'background-color',
    correctAnswerAr: 'background-color',
    keywords: ['background-color', 'background'],
    marks: 1,
    difficulty: 'easy',
    explanation: 'background-color sets the fill color behind an element.',
    explanationAr: 'تضبط خاصية background-color لون خلفية العنصر.'
  },
  {
    id: 'p2-l6-q5',
    lessonId: 'p2_t1_u2_l2',
    unitNumber: 2,
    questionType: 'short_answer',
    questionText: 'Write a CSS rule that makes all paragraphs (<p>) dark blue with font size 18px.',
    questionTextAr: 'اكتب قاعدة CSS تجعل جميع الفقرات (<p>) باللون الأزرق الداكن وبحجم خط 18px.',
    correctAnswer: 'p { color: darkblue; font-size: 18px; }',
    correctAnswerAr: 'p { color: darkblue; font-size: 18px; }',
    keywords: ['p', 'color', 'font-size', '18px'],
    marks: 2,
    difficulty: 'medium',
    explanation: 'Use selector p with color and font-size declarations inside braces.',
    explanationAr: 'نستخدم المحدد p وبداخله الخاصيتان color وfont-size.'
  },

  // Lesson 7: My Digital Project for My School
  {
    id: 'p2-l7-q1',
    lessonId: 'p2_t1_u2_l3',
    unitNumber: 2,
    questionType: 'mcq',
    questionText: 'Which HTML attribute ensures proper Right-to-Left layout for an Arabic school website?',
    questionTextAr: 'أي سمة (Attribute) في HTML تضمن عرض موقع المدرسة العربي بشكل صحيح من اليمين إلى اليسار؟',
    options: ['dir="rtl"', 'dir="ltr"', 'align="bottom"', 'type="hidden"'],
    optionsAr: ['dir="rtl"', 'dir="ltr"', 'align="bottom"', 'type="hidden"'],
    correctAnswer: 'dir="rtl"',
    correctAnswerAr: 'dir="rtl"',
    marks: 1,
    difficulty: 'easy',
    explanation: 'dir="rtl" tells the browser to render Arabic text and layout right-to-left.',
    explanationAr: 'توجّه السمة dir="rtl" النصوص والتخطيط من اليمين إلى اليسار للعربية.'
  },
  {
    id: 'p2-l7-q2',
    lessonId: 'p2_t1_u2_l3',
    unitNumber: 2,
    questionType: 'mcq',
    questionText: 'Why should every <img> tag in a school website include an alt attribute?',
    questionTextAr: 'لماذا يجب إضافة سمة النص البديل (alt) لكل صورة <img> في موقع المدرسة؟',
    options: ['To describe the image for screen readers and when the image fails to load', 'To slow down page speed', 'To hide the image permanently', 'To delete CSS rules'],
    optionsAr: ['لوصف الصورة لقارئات الشاشة وعند تعذر تحميل الصورة', 'لإبطاء سرعة الصفحة', 'لإخفاء الصورة نهائياً', 'لحذف قواعد CSS'],
    correctAnswer: 'To describe the image for screen readers and when the image fails to load',
    correctAnswerAr: 'لوصف الصورة لقارئات الشاشة وعند تعذر تحميل الصورة',
    marks: 1,
    difficulty: 'easy',
    explanation: 'alt text is vital for accessibility and graceful fallback.',
    explanationAr: 'النص البديل alt ضروري لذوي الإعاقة البصرية وعند عدم تحميل الصورة.'
  },
  {
    id: 'p2-l7-q3',
    lessonId: 'p2_t1_u2_l3',
    unitNumber: 2,
    questionType: 'true_false',
    questionText: 'Testing a school website before publishing includes checking broken links and mobile screen layout.',
    questionTextAr: 'يشمل اختبار موقع المدرسة قبل النشر فحص الروابط المعطلة والتأكد من ملاءمة العرض على شاشات الهواتف.',
    options: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswer: 'True',
    correctAnswerAr: 'صح',
    marks: 1,
    difficulty: 'easy',
    explanation: 'Pre-launch testing prevents broken navigation and unreadable mobile pages.',
    explanationAr: 'الاختبار قبل النشر يكتشف الروابط المعطلة ومشكلات العرض على الموبايل.'
  },
  {
    id: 'p2-l7-q4',
    lessonId: 'p2_t1_u2_l3',
    unitNumber: 2,
    questionType: 'fill_blanks',
    questionText: 'The HTML tag used to create a clickable navigation hyperlink to another school page is ______.',
    questionTextAr: 'الوسم المستخدم في HTML لإنشاء رابط تشعبي للانتقال إلى صفحة أخرى في الموقع هو ______.',
    correctAnswer: '<a>',
    correctAnswerAr: '<a>',
    keywords: ['<a>', 'a', 'href'],
    marks: 1,
    difficulty: 'easy',
    explanation: 'The anchor tag <a href="..."> creates navigation links.',
    explanationAr: 'وسم الرابط <a href="..."> يربط صفحات الموقع ببعضها.'
  },
  {
    id: 'p2-l7-q5',
    lessonId: 'p2_t1_u2_l3',
    unitNumber: 2,
    questionType: 'short_answer',
    questionText: 'Order the four main stages of building your school digital website project.',
    questionTextAr: 'رتّب المراحل الأربع الأساسية لبناء مشروع موقع مدرستك الرقمي.',
    correctAnswer: '1) Planning & Wireframing, 2) Gathering Content, 3) Implementation with HTML & CSS, 4) Testing & Publishing.',
    correctAnswerAr: '1) التخطيط ورسم الهيكل، 2) جمع المحتوى والوسائط، 3) التنفيذ بلغة HTML وCSS، 4) الاختبار والنشر.',
    keywords: ['plan', 'content', 'html', 'css', 'test', 'تخطيط', 'محتوى', 'تنفيذ', 'اختبار'],
    marks: 2,
    difficulty: 'easy',
    explanation: 'Structured stages produce clean, reliable websites.',
    explanationAr: 'الالتزام بالمراحل الأربع يضمن موقعاً منظماً وخالياً من الأخطاء.'
  }
];

export function getPrep2ExamQuestions(unitFilter?: 1 | 2): Prep2QuestionItem[] {
  if (!unitFilter) return [...PREP2_ICT_TERM1_BANK];
  return PREP2_ICT_TERM1_BANK.filter((q) => q.unitNumber === unitFilter);
}
