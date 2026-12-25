import { ExamQuestion, QuestionBankItem } from '../types';

export interface Sec2LessonMeta {
  lessonId: string;
  unitNumber: number;
  lessonNumber: number;
  code: string;
  titleEn: string;
  titleAr: string;
  pages: string;
}

export interface Sec2BankQuestion {
  id: string;
  unitNumber: number;
  lessonId: string;
  lessonTitle: string;
  pages: string;
  questionType: 'mcq' | 'true_false' | 'fill_blanks' | 'short_answer';
  difficulty: 'easy' | 'medium' | 'hard';
  questionText: string;
  options?: string[];
  correctAnswer: string;
  keywords?: string[];
  marks: number;
  explanation: string;
}

export const SEC2_LESSONS_META: Sec2LessonMeta[] = [
  // Unit 1: Information Technology and Society (pp. 4-32)
  {
    lessonId: 's2_t1_u1_l1',
    unitNumber: 1,
    lessonNumber: 1,
    code: '1-1',
    titleEn: 'Lesson 1-1: Development of IT and Social Transformation',
    titleAr: 'الدرس 1-1: تطور تكنولوجيا المعلومات والتحول الاجتماعي',
    pages: 'pp. 4–11'
  },
  {
    lessonId: 's2_t1_u1_l2',
    unitNumber: 1,
    lessonNumber: 2,
    code: '1-2',
    titleEn: 'Lesson 1-2: How AI Works',
    titleAr: 'الدرس 1-2: كيف يعمل الذكاء الاصطناعي',
    pages: 'pp. 12–18'
  },
  {
    lessonId: 's2_t1_u1_l3',
    unitNumber: 1,
    lessonNumber: 3,
    code: '1-3',
    titleEn: 'Lesson 1-3: AI in Daily Life and Industry',
    titleAr: 'الدرس 1-3: الذكاء الاصطناعي في الحياة اليومية والصناعة',
    pages: 'pp. 19–25'
  },
  {
    lessonId: 's2_t1_u1_l4',
    unitNumber: 1,
    lessonNumber: 4,
    code: '1-4',
    titleEn: 'Lesson 1-4: Ethical Issues with AI',
    titleAr: 'الدرس 1-4: القضايا الأخلاقية للذكاء الاصطناعي',
    pages: 'pp. 26–32'
  },
  // Unit 2: Cybersecurity (pp. 33-54)
  {
    lessonId: 's2_t1_u2_l1',
    unitNumber: 2,
    lessonNumber: 1,
    code: '2-1',
    titleEn: 'Lesson 2-1: Cryptographic Technologies and Authentication',
    titleAr: 'الدرس 2-1: تقنيات التشفير والمصادقة',
    pages: 'pp. 33–40'
  },
  {
    lessonId: 's2_t1_u2_l2',
    unitNumber: 2,
    lessonNumber: 2,
    code: '2-2',
    titleEn: 'Lesson 2-2: Network Security Design',
    titleAr: 'الدرس 2-2: تصميم أمان الشبكات',
    pages: 'pp. 41–47'
  },
  {
    lessonId: 's2_t1_u2_l3',
    unitNumber: 2,
    lessonNumber: 3,
    code: '2-3',
    titleEn: 'Lesson 2-3: Incident Response and Risk Management',
    titleAr: 'الدرس 2-3: الاستجابة للحوادث وإدارة المخاطر',
    pages: 'pp. 48–54'
  },
  // Unit 3: Web Applications (pp. 55-74)
  {
    lessonId: 's2_t1_u3_l1',
    unitNumber: 3,
    lessonNumber: 1,
    code: '3-1',
    titleEn: 'Lesson 3-1: The Overall Structure of Web Applications',
    titleAr: 'الدرس 3-1: البنية العامة لتطبيقات الويب',
    pages: 'pp. 55–61'
  },
  {
    lessonId: 's2_t1_u3_l2',
    unitNumber: 3,
    lessonNumber: 2,
    code: '3-2',
    titleEn: 'Lesson 3-2: Web Application Communication Methods',
    titleAr: 'الدرس 3-2: طرق اتصال تطبيقات الويب',
    pages: 'pp. 62–67'
  },
  {
    lessonId: 's2_t1_u3_l3',
    unitNumber: 3,
    lessonNumber: 3,
    code: '3-3',
    titleEn: 'Lesson 3-3: Fundamentals of Frontend Technology',
    titleAr: 'الدرس 3-3: أساسيات تقنيات الواجهة الأمامية',
    pages: 'pp. 68–74'
  },
  // Unit 4: Web and Media Design (pp. 75-101)
  {
    lessonId: 's2_t1_u4_l1',
    unitNumber: 4,
    lessonNumber: 1,
    code: '4-1',
    titleEn: 'Lesson 4-1: Types and Characteristics of Media',
    titleAr: 'الدرس 4-1: أنواع الوسائط وخصائصها',
    pages: 'pp. 75–80'
  },
  {
    lessonId: 's2_t1_u4_l2',
    unitNumber: 4,
    lessonNumber: 2,
    code: '4-2',
    titleEn: 'Lesson 4-2: Information Design and User Experience for Websites',
    titleAr: 'الدرس 4-2: تصميم المعلومات وتجربة المستخدم للمواقع',
    pages: 'pp. 81–87'
  },
  {
    lessonId: 's2_t1_u4_l3',
    unitNumber: 4,
    lessonNumber: 3,
    code: '4-3',
    titleEn: 'Lesson 4-3: Methods for Evaluating Websites',
    titleAr: 'الدرس 4-3: طرق تقييم المواقع الإلكترونية',
    pages: 'pp. 88–94'
  },
  {
    lessonId: 's2_t1_u4_l4',
    unitNumber: 4,
    lessonNumber: 4,
    code: '4-4',
    titleEn: 'Lesson 4-4: The Iterative Improvement Process for Websites',
    titleAr: 'الدرس 4-4: عملية التحسين التكراري للمواقع',
    pages: 'pp. 95–101'
  }
];

export interface Sec2BilingualLine {
  en: string;
  ar: string;
}

export interface Sec2BilingualLessonSummary {
  lessonId: string;
  unitNumber: number;
  code: string;
  titleEn: string;
  titleAr: string;
  pages: string;
  lines: Sec2BilingualLine[];
  keyTerms: Array<{ term: string; meaningAr: string }>;
}

export const SEC2_BILINGUAL_LESSON_SUMMARIES: Sec2BilingualLessonSummary[] = [
  {
    lessonId: 's2_t1_u1_l1',
    unitNumber: 1,
    code: '1-1',
    titleEn: 'Lesson 1-1: Development of IT and Social Transformation',
    titleAr: 'الدرس 1-1: تطور تكنولوجيا المعلومات والتحول الاجتماعي',
    pages: 'pp. 4–11',
    lines: [
      {
        en: "Moore's Law states that transistors on an integrated circuit approximately double every 2 years.",
        ar: 'ينص قانون مور على أن عدد الترانزستورات داخل الدائرة المتكاملة يتضاعف تقريباً كل سنتين.'
      },
      {
        en: 'Edge Computing processes data close to IoT devices to reduce latency, while Cloud Computing centralizes scalable resources.',
        ar: 'الحوسبة الطرفية تعالج البيانات قرب أجهزة إنترنت الأشياء لتقليل التأخير، بينما تركز الحوسبة السحابية الموارد القابلة للتوسع.'
      },
      {
        en: 'Quantum computers use qubits (superposition of 0 and 1) to solve complex optimization and cryptography problems.',
        ar: 'تستخدم الحواسيب الكمومية الكيوبت (حالة تراكب 0 و1) لحل مسائل التحسين والتشفير المعقدة.'
      }
    ],
    keyTerms: [
      { term: "Moore's Law", meaningAr: 'قانون مور لتضاعف الترانزستورات' },
      { term: 'Edge Computing', meaningAr: 'الحوسبة الطرفية لتقليل زمن الاستجابة' },
      { term: 'Qubit', meaningAr: 'الوحدة الكمومية للمعلومات' }
    ]
  },
  {
    lessonId: 's2_t1_u1_l2',
    unitNumber: 1,
    code: '1-2',
    titleEn: 'Lesson 1-2: How AI Works',
    titleAr: 'الدرس 1-2: كيف يعمل الذكاء الاصطناعي',
    pages: 'pp. 12–18',
    lines: [
      {
        en: 'AI encompasses Machine Learning (ML), which encompasses Deep Learning (DL) built on multi-layer neural networks.',
        ar: 'يشمل الذكاء الاصطناعي تعلم الآلة، الذي يشمل بدوره التعلم العميق المبني على الشبكات العصبية متعددة الطبقات.'
      },
      {
        en: 'Supervised learning trains on labeled datasets, unsupervised learning discovers hidden clusters, and reinforcement learning learns via rewards.',
        ar: 'التعلم الخاضع للإشراف يتدرب على بيانات مصنفة، وغير الخاضع يكتشف الأنماط الخفية، والتعلم بالتعزيز يتعلم عبر المكافآت.'
      },
      {
        en: 'Overfitting occurs when a model memorizes training data and performs poorly on new unseen test data.',
        ar: 'يحدث فرط التخصيص عندما يحفظ النموذج بيانات التدريب فيفشل في التعميم على بيانات الاختبار الجديدة.'
      }
    ],
    keyTerms: [
      { term: 'Supervised Learning', meaningAr: 'التعلم الخاضع للإشراف (بيانات مصنفة)' },
      { term: 'Neural Network', meaningAr: 'شبكة عصبية اصطناعية' },
      { term: 'Overfitting', meaningAr: 'فرط التخصيص وضعف التعميم' }
    ]
  },
  {
    lessonId: 's2_t1_u1_l3',
    unitNumber: 1,
    code: '1-3',
    titleEn: 'Lesson 1-3: AI in Daily Life and Industry',
    titleAr: 'الدرس 1-3: الذكاء الاصطناعي في الحياة اليومية والصناعة',
    pages: 'pp. 19–25',
    lines: [
      {
        en: 'Computer Vision enables medical imaging analysis, autonomous vehicle perception, and automated factory quality inspection.',
        ar: 'تتيح الرؤية الحاسوبية تحليل الأشعة الطبية وإدراك السيارات ذاتية القيادة وفحص الجودة الآلي في المصانع.'
      },
      {
        en: 'Natural Language Processing (NLP) powers translation, voice assistants, sentiment analysis, and conversational agents.',
        ar: 'تشغّل معالجة اللغات الطبيعية الترجمة الآلية والمساعدات الصوتية وتحليل المشاعر وأنظمة المحادثة.'
      },
      {
        en: 'Recommendation engines personalize e-commerce and learning content by analyzing user behavior patterns.',
        ar: 'تخصص محركات التوصية محتوى التجارة الإلكترونية والتعلم عبر تحليل أنماط سلوك المستخدمين.'
      }
    ],
    keyTerms: [
      { term: 'Computer Vision', meaningAr: 'الرؤية الحاسوبية لتحليل الصور والفيديو' },
      { term: 'NLP', meaningAr: 'معالجة اللغات الطبيعية' }
    ]
  },
  {
    lessonId: 's2_t1_u1_l4',
    unitNumber: 1,
    code: '1-4',
    titleEn: 'Lesson 1-4: Ethical Issues with AI',
    titleAr: 'الدرس 1-4: القضايا الأخلاقية للذكاء الاصطناعي',
    pages: 'pp. 26–32',
    lines: [
      {
        en: 'Algorithmic bias happens when training datasets underrepresent groups or reflect historical prejudices.',
        ar: 'يحدث التحيز الخوارزمي عندما تكون بيانات التدريب غير متوازنة أو تعكس تحيزات تاريخية سابقة.'
      },
      {
        en: 'Explainable AI (XAI) and transparency ensure humans can understand and audit high-stakes automated decisions.',
        ar: 'يضمن الذكاء الاصطناعي القابل للتفسير والشفافية قدرة البشر على فهم ومراجعة القرارات الآلية الحساسة.'
      },
      {
        en: 'Privacy protection, copyright respect, and human accountability remain mandatory in every AI deployment.',
        ar: 'تظل حماية الخصوصية واحترام حقوق الملكية والمساءلة البشرية التزامات أساسية عند تطبيق الذكاء الاصطناعي.'
      }
    ],
    keyTerms: [
      { term: 'Algorithmic Bias', meaningAr: 'التحيز الخوارزمي في النتائج' },
      { term: 'Explainable AI (XAI)', meaningAr: 'الذكاء الاصطناعي القابل للتفسير' }
    ]
  },
  {
    lessonId: 's2_t1_u2_l1',
    unitNumber: 2,
    code: '2-1',
    titleEn: 'Lesson 2-1: Cryptographic Technologies and Authentication',
    titleAr: 'الدرس 2-1: تقنيات التشفير والمصادقة',
    pages: 'pp. 33–40',
    lines: [
      {
        en: 'Symmetric encryption (e.g., AES) uses one shared secret key for both encryption and decryption, making it very fast.',
        ar: 'التشفير المتماثل (مثل AES) يستخدم مفتاحاً سرياً مشتركاً واحداً للتشفير وفك التشفير مما يجعله سريعاً جداً.'
      },
      {
        en: 'Asymmetric encryption (e.g., RSA) uses a public key to encrypt and a private key to decrypt, enabling digital signatures.',
        ar: 'التشفير غير المتماثل (مثل RSA) يستخدم مفتاحاً عاماً للتشفير ومفتاحاً خاصاً لفك التشفير ويتيح التوقيع الرقمي.'
      },
      {
        en: 'Cryptographic hash functions (e.g., SHA-256) are one-way digests used to verify data integrity and store salted passwords.',
        ar: 'دوال التجزئة التشفيرية (مثل SHA-256) أحادية الاتجاه وتُستخدم للتحقق من سلامة البيانات وحفظ كلمات المرور بأمان.'
      }
    ],
    keyTerms: [
      { term: 'AES / Symmetric', meaningAr: 'تشفير متماثل بمفتاح واحد مشترك' },
      { term: 'RSA / Asymmetric', meaningAr: 'تشفير غير متماثل بمفتاح عام وخاص' },
      { term: 'SHA-256 Hash', meaningAr: 'تجزئة أحادية الاتجاه للتحقق من السلامة' }
    ]
  },
  {
    lessonId: 's2_t1_u2_l2',
    unitNumber: 2,
    code: '2-2',
    titleEn: 'Lesson 2-2: Network Security Design',
    titleAr: 'الدرس 2-2: تصميم أمان الشبكات',
    pages: 'pp. 41–47',
    lines: [
      {
        en: 'Firewalls filter incoming and outgoing traffic based on security rules, while IDS/IPS detect and block intrusions.',
        ar: 'تقوم الجدران النارية بتصفية حركة المرور وفق قواعد أمنية، بينما تكتشف أنظمة IDS/IPS الاختراقات وتمنعها.'
      },
      {
        en: 'Zero Trust architecture follows "never trust, always verify" by authenticating every user, device, and request.',
        ar: 'تعتمد معمارية الثقة الصفرية مبدأ "لا تثق أبداً وتحقق دائماً" لكل مستخدم وجهاز وطلب داخل الشبكة.'
      },
      {
        en: 'Network segmentation (VLANs & DMZ) isolates public servers from internal databases to contain lateral attacks.',
        ar: 'يعزل تقسيم الشبكة (VLAN وDMZ) الخوادم العامة عن قواعد البيانات الداخلية لمنع انتشار الهجمات.'
      }
    ],
    keyTerms: [
      { term: 'Zero Trust', meaningAr: 'معمارية الثقة الصفرية' },
      { term: 'DMZ', meaningAr: 'المنطقة منزوعة السلاح لعزل الخوادم العامة' }
    ]
  },
  {
    lessonId: 's2_t1_u2_l3',
    unitNumber: 2,
    code: '2-3',
    titleEn: 'Lesson 2-3: Incident Response and Risk Management',
    titleAr: 'الدرس 2-3: الاستجابة للحوادث وإدارة المخاطر',
    pages: 'pp. 48–54',
    lines: [
      {
        en: 'The Incident Response lifecycle comprises Preparation, Detection & Analysis, Containment, Eradication, Recovery, and Lessons Learned.',
        ar: 'تشمل دورة الاستجابة للحوادث: الاستعداد، الاكتشاف والتحليل، الاحتواء، الاستئصال، التعافي، والدروس المستفادة.'
      },
      {
        en: 'Risk management evaluates Asset Value, Threat likelihood, and Vulnerability impact to prioritize security controls.',
        ar: 'تقيم إدارة المخاطر قيمة الأصول واحتمالية التهديد وأثر الثغرات لترتيب أولويات الضوابط الأمنية.'
      },
      {
        en: 'Verified 3-2-1 backups and Business Continuity Plans ensure rapid recovery from ransomware or hardware failures.',
        ar: 'تضمن النسخ الاحتياطية المختبرة وخطط استمرارية الأعمال استعادة سريعة بعد هجمات الفدية أو أعطال الأجهزة.'
      }
    ],
    keyTerms: [
      { term: 'Incident Response', meaningAr: 'خطة الاستجابة للحوادث السيبرانية' },
      { term: 'Containment', meaningAr: 'عزل واحتواء الاختراق لمنع انتشاره' }
    ]
  },
  {
    lessonId: 's2_t1_u3_l1',
    unitNumber: 3,
    code: '3-1',
    titleEn: 'Lesson 3-1: The Overall Structure of Web Applications',
    titleAr: 'الدرس 3-1: البنية العامة لتطبيقات الويب',
    pages: 'pp. 55–61',
    lines: [
      {
        en: 'Modern web apps follow a 3-tier architecture: Presentation (Browser/Frontend), Application Logic (Server), and Data Layer (Database).',
        ar: 'تعتمد تطبيقات الويب الحديثة على البنية ثلاثية الطبقات: واجهة العرض، خادم منطق التطبيق، وطبقة قاعدة البيانات.'
      },
      {
        en: 'The Client sends requests and renders UI, while the Server validates permissions, executes business rules, and persists records.',
        ar: 'يرسل العميل الطلبات ويعرض الواجهة، بينما يتحقق الخادم من الصلاحيات وينفذ القواعد ويحفظ السجلات.'
      },
      {
        en: 'Separating concerns improves maintainability, scalability, and security across web applications.',
        ar: 'فصل المسؤوليات بين الطبقات يرفع قابلية الصيانة والتوسع ومستوى الأمان في تطبيقات الويب.'
      }
    ],
    keyTerms: [
      { term: '3-Tier Architecture', meaningAr: 'البنية ثلاثية الطبقات (واجهة/منطق/بيانات)' },
      { term: 'Client-Server', meaningAr: 'نموذج العميل والخادم' }
    ]
  },
  {
    lessonId: 's2_t1_u3_l2',
    unitNumber: 3,
    code: '3-2',
    titleEn: 'Lesson 3-2: Web Application Communication Methods',
    titleAr: 'الدرس 3-2: طرق اتصال تطبيقات الويب',
    pages: 'pp. 62–67',
    lines: [
      {
        en: 'HTTP/HTTPS is a stateless request-response protocol using methods like GET (read), POST (create), PUT (update), and DELETE.',
        ar: 'بروتوكول HTTP/HTTPS عديم الحالة يعتمد على الطلب والاستجابة باستخدام أوامر GET وPOST وPUT وDELETE.'
      },
      {
        en: 'REST APIs exchange structured JSON data and return standard status codes (200 OK, 201 Created, 401 Unauthorized, 404 Not Found, 500 Error).',
        ar: 'تتبادل واجهات REST بيانات JSON المنظمة وتُرجع رموز حالة قياسية مثل 200 للنجاح و401 لعدم التصريح و404 لعدم الوجود.'
      },
      {
        en: 'WebSockets provide full-duplex persistent connections ideal for real-time classrooms, live quizzes, and chat.',
        ar: 'توفر تقنية WebSockets اتصالاً ثنائي الاتجاه مستمراً ومثالياً للفصول الحية والمسابقات الفورية والمحادثات.'
      }
    ],
    keyTerms: [
      { term: 'REST API & JSON', meaningAr: 'واجهات برمجية لتبادل بيانات JSON' },
      { term: 'WebSocket', meaningAr: 'اتصال فوري ثنائي الاتجاه ومستمر' }
    ]
  },
  {
    lessonId: 's2_t1_u3_l3',
    unitNumber: 3,
    code: '3-3',
    titleEn: 'Lesson 3-3: Fundamentals of Frontend Technology',
    titleAr: 'الدرس 3-3: أساسيات تقنيات الواجهة الأمامية',
    pages: 'pp. 68–74',
    lines: [
      {
        en: 'HTML defines semantic document structure, CSS controls visual layout and responsive design, and JavaScript adds interactivity.',
        ar: 'تحدد لغة HTML البنية الدلالية للصفحة، وتتحكم CSS في التنسيق والتصميم المتجاوب، وتضيف JavaScript التفاعل الديناميكي.'
      },
      {
        en: 'The DOM (Document Object Model) represents the web page as a tree of nodes that JavaScript can read and update dynamically.',
        ar: 'يمثل نموذج كائن المستند (DOM) صفحة الويب كشجرة عناصر يمكن لـ JavaScript قراءتها وتحديثها فورياً.'
      },
      {
        en: 'Responsive design uses Flexbox, CSS Grid, and media queries so layouts adapt smoothly from mobile to desktop screens.',
        ar: 'يعتمد التصميم المتجاوب على Flexbox وCSS Grid واستعلامات الوسائط لتتكيف الواجهة بسلاسة بين الهاتف والشاشة الكبيرة.'
      }
    ],
    keyTerms: [
      { term: 'DOM', meaningAr: 'نموذج كائن المستند الشجري للصفحة' },
      { term: 'Responsive Design', meaningAr: 'التصميم المتجاوب لمختلف الشاشات' }
    ]
  },
  {
    lessonId: 's2_t1_u4_l1',
    unitNumber: 4,
    code: '4-1',
    titleEn: 'Lesson 4-1: Types and Characteristics of Media',
    titleAr: 'الدرس 4-1: أنواع الوسائط وخصائصها',
    pages: 'pp. 75–80',
    lines: [
      {
        en: 'Raster images (PNG, JPEG, WebP) are pixel-based, whereas Vector graphics (SVG) use mathematical paths that scale infinitely without blur.',
        ar: 'الصور النقطية (PNG/JPEG/WebP) تعتمد على البكسلات، بينما الرسوم المتجهة (SVG) تعتمد على معادلات رياضية تقبل التكبير بلا تشويش.'
      },
      {
        en: 'Lossless compression preserves every bit of original quality, while Lossy compression shrinks file size by discarding imperceptible detail.',
        ar: 'يحافظ الضغط غير الفاقد على كامل الجودة الأصلية، بينما يقلل الضغط الفاقد الحجم بحذف تفاصيل غير ملحوظة للعين أو الأذن.'
      },
      {
        en: 'Choosing proper media formats and compression balances visual clarity against fast web page loading times.',
        ar: 'اختيار صيغة الوسائط والضغط المناسب يحقق التوازن بين جودة العرض وسرعة تحميل صفحات الويب.'
      }
    ],
    keyTerms: [
      { term: 'Raster vs Vector (SVG)', meaningAr: 'الصور النقطية مقابل الرسوم المتجهة' },
      { term: 'Lossy vs Lossless', meaningAr: 'الضغط الفاقد مقابل غير الفاقد' }
    ]
  },
  {
    lessonId: 's2_t1_u4_l2',
    unitNumber: 4,
    code: '4-2',
    titleEn: 'Lesson 4-2: Information Design and User Experience for Websites',
    titleAr: 'الدرس 4-2: تصميم المعلومات وتجربة المستخدم للمواقع',
    pages: 'pp. 81–87',
    lines: [
      {
        en: 'Information Architecture (IA) organizes navigation, sitemaps, and content hierarchy so users find answers effortlessly.',
        ar: 'تنظّم هندسة المعلومات القوائم وخريطة الموقع وتدرج المحتوى ليصل المستخدم لهدفه بأقل مجهود.'
      },
      {
        en: 'UX (User Experience) focuses on usability, flow, and satisfaction, while UI (User Interface) focuses on visual styling and typography.',
        ar: 'تركز تجربة المستخدم (UX) على سهولة الاستخدام وتدفق المهام، بينما تركز الواجهة (UI) على الألوان والخطوط والتنسيق.'
      },
      {
        en: 'Web Accessibility (WCAG) ensures high contrast, alt text for images, keyboard navigation, and readable font sizes for all users.',
        ar: 'تضمن إتاحة الويب (WCAG) تبايناً واضحاً ونصاً بديلاً للصور والتنقل بلوحة المفاتيح وخطوطاً واضحة لجميع المستخدمين.'
      }
    ],
    keyTerms: [
      { term: 'UX vs UI', meaningAr: 'تجربة المستخدم مقابل واجهة المستخدم' },
      { term: 'WCAG Accessibility', meaningAr: 'معايير إتاحة الويب للجميع' }
    ]
  },
  {
    lessonId: 's2_t1_u4_l3',
    unitNumber: 4,
    code: '4-3',
    titleEn: 'Lesson 4-3: Methods for Evaluating Websites',
    titleAr: 'الدرس 4-3: طرق تقييم المواقع الإلكترونية',
    pages: 'pp. 88–94',
    lines: [
      {
        en: 'Usability testing observes real users completing tasks to uncover navigation friction and confusing labels.',
        ar: 'يرصد اختبار قابلية الاستخدام مستخدمين حقيقيين أثناء تنفيذ المهام لاكتشاف العقبات والعناوين غير الواضحة.'
      },
      {
        en: 'Heuristic evaluation inspects an interface against established usability principles, while A/B testing compares two live variants.',
        ar: 'يفحص التقييم الاستدلالي الواجهة وفق مبادئ الاستخدام القياسية، بينما يقارن اختبار A/B بين نسختين فعليتين بالبيانات.'
      },
      {
        en: 'Performance metrics (load speed, bounce rate, task completion rate) provide quantitative evidence of website quality.',
        ar: 'توفر مؤشرات الأداء (سرعة التحميل ومعدل الارتداد وإتمام المهام) دليلاً رقمياً على جودة الموقع.'
      }
    ],
    keyTerms: [
      { term: 'Usability Testing', meaningAr: 'اختبار قابلية الاستخدام مع مستخدمين حقيقيين' },
      { term: 'A/B Testing', meaningAr: 'اختبار المقارنة بين تصميمين' }
    ]
  },
  {
    lessonId: 's2_t1_u4_l4',
    unitNumber: 4,
    code: '4-4',
    titleEn: 'Lesson 4-4: The Iterative Improvement Process for Websites',
    titleAr: 'الدرس 4-4: عملية التحسين التكراري للمواقع',
    pages: 'pp. 95–101',
    lines: [
      {
        en: 'The PDCA cycle (Plan → Do → Check → Act) drives continuous, evidence-based website improvement.',
        ar: 'تقود دورة PDCA (خطط ← نفذ ← تحقق ← حسّن) عملية التطوير المستمر للمواقع استناداً إلى القياس الفعلي.'
      },
      {
        en: 'Prototyping and wireframing validate layout changes early before spending engineering time on full builds.',
        ar: 'تساعد النماذج الأولية والمخططات السلكية على اختبار التعديلات مبكراً قبل استهلاك وقت التطوير الكامل.'
      },
      {
        en: 'Collecting ongoing user feedback and analytics turns every release into a measurable quality upgrade.',
        ar: 'يحوّل جمع ملاحظات المستخدمين وتحليلات الاستخدام كل إصدار جديد إلى نقلة نوعية قابلة للقياس.'
      }
    ],
    keyTerms: [
      { term: 'PDCA Cycle', meaningAr: 'دورة التحسين المستمر (خطط-نفذ-تحقق-حسّن)' },
      { term: 'Wireframe / Prototype', meaningAr: 'المخطط السلكي والنموذج الأولي' }
    ]
  }
];

export const SEC2_BACCALAUREATE_BANK: Sec2BankQuestion[] = [
  // =========================================================================
  // UNIT 1 — LESSON 1-1: Development of IT and Social Transformation (pp. 4-11)
  // =========================================================================
  {
    id: 's2-u1l1-mcq1',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l1',
    lessonTitle: 'Lesson 1-1: Development of IT and Social Transformation',
    pages: 'p. 4',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 1-1 | p. 4] According to Moore\'s Law, the number of transistors inside an integrated circuit approximately doubles every:',
    options: ['2 years', '5 years', '6 months', '10 years'],
    correctAnswer: '2 years',
    marks: 5,
    explanation: 'Moore\'s Law (1965) states that integrated circuit density and processing capability double roughly every 2 years.'
  },
  {
    id: 's2-u1l1-mcq2',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l1',
    lessonTitle: 'Lesson 1-1: Development of IT and Social Transformation',
    pages: 'p. 5',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 1-1 | p. 5] Which computing model processes data locally near sensors or user devices instead of sending all data to a remote cloud?',
    options: ['Edge computing', 'Cloud computing', 'Parallel batching', 'Optical archiving'],
    correctAnswer: 'Edge computing',
    marks: 5,
    explanation: 'Edge computing performs processing closer to the user or IoT sensor, minimizing latency and bandwidth overhead.'
  },
  {
    id: 's2-u1l1-mcq3',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l1',
    lessonTitle: 'Lesson 1-1: Development of IT and Social Transformation',
    pages: 'p. 9',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 1-1 | p. 9] What is the basic unit of information in Quantum Computing that can represent 0 and 1 simultaneously?',
    options: ['Qubit', 'Classical Bit', 'Byte', 'Register'],
    correctAnswer: 'Qubit',
    marks: 5,
    explanation: 'Unlike classical bits (0 or 1), a quantum bit (Qubit) uses superposition to represent combinations of 0 and 1 simultaneously.'
  },
  {
    id: 's2-u1l1-tf1',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l1',
    lessonTitle: 'Lesson 1-1: Development of IT and Social Transformation',
    pages: 'p. 4',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 1-1 | p. 4] The quantum tunneling effect makes further miniaturization of silicon transistors more difficult when circuit widths approach the atomic scale.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 5,
    explanation: 'True. As silicon circuits shrink near atomic dimensions, electrons can leak through thin barriers due to quantum tunneling.'
  },
  {
    id: 's2-u1l1-tf2',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l1',
    lessonTitle: 'Lesson 1-1: Development of IT and Social Transformation',
    pages: 'p. 6',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 1-1 | p. 6] Virtual Reality (VR) overlays digital graphics onto the real physical environment through transparent lenses or camera feeds.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 5,
    explanation: 'False. Overlaying digital objects onto the real world describes Augmented Reality (AR), whereas VR immerses the user in a fully virtual environment.'
  },
  {
    id: 's2-u1l1-comp1',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l1',
    lessonTitle: 'Lesson 1-1: Development of IT and Social Transformation',
    pages: 'p. 5',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 1-1 | p. 5] Complete: Delivering servers, storage, and applications over the Internet on demand is called ________ computing.',
    correctAnswer: 'Cloud | Cloud computing',
    keywords: ['cloud'],
    marks: 5,
    explanation: 'Cloud computing delivers shared computing resources over the Internet on demand.'
  },
  {
    id: 's2-u1l1-comp2',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l1',
    lessonTitle: 'Lesson 1-1: Development of IT and Social Transformation',
    pages: 'p. 6',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 1-1 | p. 6] Complete: Connecting physical home appliances, wearables, and sensors to the Internet to exchange data is known as ________ (IoT).',
    correctAnswer: 'Internet of Things | IoT',
    keywords: ['internet of things', 'iot'],
    marks: 5,
    explanation: 'The Internet of Things (IoT) links everyday objects and sensors to exchange real-time data over networks.'
  },
  {
    id: 's2-u1l1-ans1',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l1',
    lessonTitle: 'Lesson 1-1: Development of IT and Social Transformation',
    pages: 'pp. 4–10',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: '[Lesson 1-1 | pp. 4–10] Answer briefly: Mention ONE physical limit facing Moore\'s Law today and ONE advantage of Edge Computing over sending everything to the Cloud.',
    correctAnswer: 'Limit: Quantum tunneling effect or heat dissipation; Edge advantage: Low latency / fast real-time response / less bandwidth.',
    keywords: ['tunneling/quantum/heat/atomic', 'latency/fast/speed/bandwidth/local'],
    marks: 10,
    explanation: 'Answer Keys accepted: quantum tunneling / heat / atomic scale, AND lower latency / faster response / reduced network bandwidth.'
  },

  // =========================================================================
  // UNIT 1 — LESSON 1-2: How AI Works (pp. 12-18)
  // =========================================================================
  {
    id: 's2-u1l2-mcq1',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l2',
    lessonTitle: 'Lesson 1-2: How AI Works',
    pages: 'p. 12',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 1-2 | p. 12] Which hierarchy order correctly shows specialization from the broadest field to the most advanced multi-layer neural approach?',
    options: [
      'Artificial Intelligence -> Machine Learning -> Deep Learning',
      'Deep Learning -> Machine Learning -> Artificial Intelligence',
      'Machine Learning -> Artificial Intelligence -> Deep Learning',
      'Generative AI -> Rule-Based AI -> Machine Learning'
    ],
    correctAnswer: 'Artificial Intelligence -> Machine Learning -> Deep Learning',
    marks: 5,
    explanation: 'Deep Learning is a specialized subset of Machine Learning using multi-layered neural networks, which itself is a subset of Artificial Intelligence.'
  },
  {
    id: 's2-u1l2-mcq2',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l2',
    lessonTitle: 'Lesson 1-2: How AI Works',
    pages: 'p. 14',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 1-2 | p. 14] In Machine Learning, training a model using labeled examples (such as emails tagged "Spam" or "Not Spam") is called:',
    options: ['Supervised Learning', 'Unsupervised Learning', 'Reinforcement Learning', 'Symbolic Logic'],
    correctAnswer: 'Supervised Learning',
    marks: 5,
    explanation: 'Supervised Learning uses labeled training datasets (inputs paired with known target labels).'
  },
  {
    id: 's2-u1l2-mcq3',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l2',
    lessonTitle: 'Lesson 1-2: How AI Works',
    pages: 'p. 17',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 1-2 | p. 17] When a Generative AI model confidently produces false or fabricated facts, this phenomenon is called:',
    options: ['Hallucination', 'Overfitting', 'Tokenization', 'Compilation'],
    correctAnswer: 'Hallucination',
    marks: 5,
    explanation: 'Hallucination occurs when Large Language Models predict plausible-sounding words that are factually incorrect.'
  },
  {
    id: 's2-u1l2-tf1',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l2',
    lessonTitle: 'Lesson 1-2: How AI Works',
    pages: 'p. 13',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 1-2 | p. 13] Most modern AI systems used today—such as translation apps and chess engines—are examples of Narrow AI (Weak AI) rather than General AI.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 5,
    explanation: 'True. Today\'s deployed AI systems excel at specific tasks (Narrow AI), whereas human-level General AI (AGI) remains hypothetical.'
  },
  {
    id: 's2-u1l2-tf2',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l2',
    lessonTitle: 'Lesson 1-2: How AI Works',
    pages: 'p. 15',
    questionType: 'true_false',
    difficulty: 'medium',
    questionText: '[Lesson 1-2 | p. 15] Deep Learning relies on Artificial Neural Networks composed of only a single layer with no hidden layers.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 5,
    explanation: 'False. Deep Learning specifically refers to multi-layered neural networks containing many hidden layers that extract hierarchical features.'
  },
  {
    id: 's2-u1l2-comp1',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l2',
    lessonTitle: 'Lesson 1-2: How AI Works',
    pages: 'p. 14',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 1-2 | p. 14] Complete: ________ Learning trains an agent through trial and error using rewards and penalties.',
    correctAnswer: 'Reinforcement | Reinforcement learning',
    keywords: ['reinforcement'],
    marks: 5,
    explanation: 'Reinforcement Learning uses trial, error, rewards, and penalties to optimize sequential decisions.'
  },
  {
    id: 's2-u1l2-comp2',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l2',
    lessonTitle: 'Lesson 1-2: How AI Works',
    pages: 'p. 16',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 1-2 | p. 16] Complete: Neural networks compute outputs using input values, connection ________, and an activation function.',
    correctAnswer: 'weights | weight',
    keywords: ['weight/weights'],
    marks: 5,
    explanation: 'Training adjusts the numerical weights on connections between artificial neurons.'
  },
  {
    id: 's2-u1l2-ans1',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l2',
    lessonTitle: 'Lesson 1-2: How AI Works',
    pages: 'pp. 14–17',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: '[Lesson 1-2 | pp. 14–17] Answer briefly: Compare Supervised Learning and Unsupervised Learning in terms of training data labels.',
    correctAnswer: 'Supervised learning uses labeled data (known answers), while unsupervised learning uses unlabeled data to discover hidden patterns or clusters.',
    keywords: ['labeled/labelled/tags', 'unlabeled/unlabelled/no labels/patterns/clusters'],
    marks: 10,
    explanation: 'Key concept: Supervised = labeled data; Unsupervised = unlabeled data / finding patterns or clusters.'
  },

  // =========================================================================
  // UNIT 1 — LESSON 1-3: AI in Daily Life and Industry (pp. 19-25)
  // =========================================================================
  {
    id: 's2-u1l3-mcq1',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l3',
    lessonTitle: 'Lesson 1-3: AI in Daily Life and Industry',
    pages: 'p. 19',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 1-3 | p. 19] Streaming platforms suggesting movies based on viewing history rely primarily on:',
    options: ['Recommendation systems', 'Computer Vision diagnostics', 'Autonomous braking', 'Firewall rules'],
    correctAnswer: 'Recommendation systems',
    marks: 5,
    explanation: 'Recommendation systems analyze user preferences and behavior to suggest relevant content or products.'
  },
  {
    id: 's2-u1l3-mcq2',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l3',
    lessonTitle: 'Lesson 1-3: AI in Daily Life and Industry',
    pages: 'p. 21',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 1-3 | p. 21] In smart manufacturing, analyzing vibration and temperature sensor streams to repair machines BEFORE they break down is known as:',
    options: ['Predictive maintenance', 'Reactive maintenance', 'Data anonymization', 'Edge pruning'],
    correctAnswer: 'Predictive maintenance',
    marks: 5,
    explanation: 'Predictive maintenance forecasts potential equipment failure early using sensor analytics, reducing unplanned downtime.'
  },
  {
    id: 's2-u1l3-mcq3',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l3',
    lessonTitle: 'Lesson 1-3: AI in Daily Life and Industry',
    pages: 'p. 24',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 1-3 | p. 24] What does the "Black-box problem" in deep-learning applications mean?',
    options: [
      'Humans cannot easily see how or why the model reached a specific decision',
      'The server hardware turns black when overheated',
      'Data is stored only on magnetic tape drives',
      'The AI refuses all user prompts without an internet cable'
    ],
    correctAnswer: 'Humans cannot easily see how or why the model reached a specific decision',
    marks: 5,
    explanation: 'Complex neural networks contain millions of parameters, making their internal reasoning opaque to human observers.'
  },
  {
    id: 's2-u1l3-tf1',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l3',
    lessonTitle: 'Lesson 1-3: AI in Daily Life and Industry',
    pages: 'p. 20',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 1-3 | p. 20] Voice assistants use Natural Language Processing (NLP) and Speech Recognition to understand spoken commands.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 5,
    explanation: 'True. Speech recognition turns audio into text, and NLP extracts user intent.'
  },
  {
    id: 's2-u1l3-tf2',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l3',
    lessonTitle: 'Lesson 1-3: AI in Daily Life and Industry',
    pages: 'p. 22',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 1-3 | p. 22] Medical Image Diagnosis AI completely replaces human doctors and carries zero risk of misdiagnosis.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 5,
    explanation: 'False. AI serves as a clinical decision-support tool; doctors remain legally and medically responsible for final diagnosis.'
  },
  {
    id: 's2-u1l3-comp1',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l3',
    lessonTitle: 'Lesson 1-3: AI in Daily Life and Industry',
    pages: 'p. 22',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 1-3 | p. 22] Complete: Automated visual inspection of X-rays, MRI scans, or factory defects uses Computer ________.',
    correctAnswer: 'Vision | Computer Vision',
    keywords: ['vision'],
    marks: 5,
    explanation: 'Computer Vision enables AI systems to interpret and classify visual images and video frames.'
  },
  {
    id: 's2-u1l3-comp2',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l3',
    lessonTitle: 'Lesson 1-3: AI in Daily Life and Industry',
    pages: 'p. 20',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 1-3 | p. 20] Complete: Translating and understanding human text or speech is the branch of AI called ________ Language Processing (NLP).',
    correctAnswer: 'Natural | Natural Language Processing',
    keywords: ['natural'],
    marks: 5,
    explanation: 'Natural Language Processing (NLP) allows computers to analyze, understand, and generate human language.'
  },
  {
    id: 's2-u1l3-ans1',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l3',
    lessonTitle: 'Lesson 1-3: AI in Daily Life and Industry',
    pages: 'pp. 21–24',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: '[Lesson 1-3 | pp. 21–24] Answer briefly: Why is the Black-box problem dangerous in healthcare or autonomous driving, and who remains accountable?',
    correctAnswer: 'Because if an error occurs, we cannot trace the reasoning behind the decision; human experts/operators must review and stay accountable.',
    keywords: ['explain/reason/understand/trace/how', 'human/doctor/accountable/responsible'],
    marks: 10,
    explanation: 'Accepted Answer Keys: inability to trace/explain the AI decision + human oversight/accountability.'
  },

  // =========================================================================
  // UNIT 1 — LESSON 1-4: Ethical Issues with AI (pp. 26-32)
  // =========================================================================
  {
    id: 's2-u1l4-mcq1',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l4',
    lessonTitle: 'Lesson 1-4: Ethical Issues with AI',
    pages: 'p. 27',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 1-4 | p. 27] When an AI system still discriminates against a group even after removing sensitive columns (like gender) because another field correlates with it (like postal code), that correlated field is called a:',
    options: ['Proxy variable', 'Primary key', 'Hyperparameter', 'Symmetric key'],
    correctAnswer: 'Proxy variable',
    marks: 5,
    explanation: 'Proxy variables (e.g., ZIP code or school name) indirectly represent protected attributes and can perpetuate algorithmic bias.'
  },
  {
    id: 's2-u1l4-mcq2',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l4',
    lessonTitle: 'Lesson 1-4: Ethical Issues with AI',
    pages: 'p. 29',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 1-4 | p. 29] Which research field specifically aims to make AI outputs transparent and understandable to humans?',
    options: ['Explainable AI (XAI)', 'Deepfake Synthesis', 'Web Scraping', 'Port Scanning'],
    correctAnswer: 'Explainable AI (XAI)',
    marks: 5,
    explanation: 'Explainable AI (XAI) develops methods so users and auditors can see which factors influenced an AI prediction.'
  },
  {
    id: 's2-u1l4-mcq3',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l4',
    lessonTitle: 'Lesson 1-4: Ethical Issues with AI',
    pages: 'p. 30',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 1-4 | p. 30] Collecting only the minimum personal data strictly needed for an AI task follows the ethical principle of:',
    options: ['Privacy protection & data minimization', 'Algorithmic escalation', 'Unrestricted profiling', 'Data hoarding'],
    correctAnswer: 'Privacy protection & data minimization',
    marks: 5,
    explanation: 'Privacy protection requires informed consent, encryption/anonymization, and minimizing unnecessary personal data collection.'
  },
  {
    id: 's2-u1l4-tf1',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l4',
    lessonTitle: 'Lesson 1-4: Ethical Issues with AI',
    pages: 'p. 26',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 1-4 | p. 26] Biased historical training data will cause an AI model to learn and amplify unfair patterns unless developers audit and balance the data.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 5,
    explanation: 'True. "Garbage in, garbage out": if training data reflects historical bias, AI predictions inherit and scale that bias.'
  },
  {
    id: 's2-u1l4-tf2',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l4',
    lessonTitle: 'Lesson 1-4: Ethical Issues with AI',
    pages: 'p. 31',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 1-4 | p. 31] Deepfake technology poses no risk to privacy, copyright, or public trust because generated media is always watermarked automatically.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 5,
    explanation: 'False. Deepfakes can impersonate people or spread misinformation, raising serious copyright, fraud, and ethical concerns.'
  },
  {
    id: 's2-u1l4-comp1',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l4',
    lessonTitle: 'Lesson 1-4: Ethical Issues with AI',
    pages: 'p. 26',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 1-4 | p. 26] Complete: Unfair or prejudiced outcomes produced by an AI model due to skewed training data are called Algorithmic ________.',
    correctAnswer: 'bias',
    keywords: ['bias'],
    marks: 5,
    explanation: 'Algorithmic bias happens when training datasets or design assumptions systematically favor or disadvantage specific groups.'
  },
  {
    id: 's2-u1l4-comp2',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l4',
    lessonTitle: 'Lesson 1-4: Ethical Issues with AI',
    pages: 'p. 30',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 1-4 | p. 30] Complete: Making sure organizations or developers can be held responsible when an AI harms someone is the ethical principle of ________.',
    correctAnswer: 'Accountability | transparency',
    keywords: ['accountability/responsible/responsibility'],
    marks: 5,
    explanation: 'Accountability guarantees clear human/organizational ownership over AI harm or failure.'
  },
  {
    id: 's2-u1l4-ans1',
    unitNumber: 1,
    lessonId: 's2_t1_u1_l4',
    lessonTitle: 'Lesson 1-4: Ethical Issues with AI',
    pages: 'pp. 27–31',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: '[Lesson 1-4 | pp. 27–31] Answer briefly: State TWO ways to reduce algorithmic bias or protect user privacy when building an AI system.',
    correctAnswer: 'Balance/audit diverse training datasets, remove proxy variables, anonymize personal data, or use Explainable AI (XAI).',
    keywords: ['data/diverse/audit/balance/proxy', 'privacy/anonymize/consent/xai/explainable'],
    marks: 10,
    explanation: 'Answer Keys accepted: auditing/balancing data or removing proxies + anonymization/consent/XAI.'
  },

  // =========================================================================
  // UNIT 2 — LESSON 2-1: Cryptographic Technologies & Authentication (pp. 33-40)
  // =========================================================================
  {
    id: 's2-u2l1-mcq1',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l1',
    lessonTitle: 'Lesson 2-1: Cryptographic Technologies and Authentication',
    pages: 'pp. 34–36',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 2-1 | pp. 34–36] During an HTTPS TLS Handshake, which encryption type is used to safely exchange the session key first, and which is used for fast bulk data encryption afterward?',
    options: [
      'Public-key cryptography first -> Common-key (Symmetric) cryptography for data',
      'Common-key cryptography first -> Plaintext HTTP for bulk data',
      'Hash-only encoding first -> Public-key for bulk data',
      'DNS lookup first -> Digital signature only'
    ],
    correctAnswer: 'Public-key cryptography first -> Common-key (Symmetric) cryptography for data',
    marks: 5,
    explanation: 'Hybrid encryption combines Public-key (asymmetric) cryptography to exchange the shared secret safely, then Common-key (symmetric) cryptography for high-speed encryption.'
  },
  {
    id: 's2-u2l1-mcq2',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l1',
    lessonTitle: 'Lesson 2-1: Cryptographic Technologies and Authentication',
    pages: 'p. 35',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 2-1 | p. 35] In HTTPS, which trusted third party issues Digital Certificates to verify that a website\'s public key genuinely belongs to that domain?',
    options: ['Certificate Authority (CA)', 'Internet Service Provider (ISP)', 'DNS Resolver', 'DHCP Server'],
    correctAnswer: 'Certificate Authority (CA)',
    marks: 5,
    explanation: 'A trusted Certificate Authority (CA) digitally signs certificates so browsers can verify server identity.'
  },
  {
    id: 's2-u2l1-mcq3',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l1',
    lessonTitle: 'Lesson 2-1: Cryptographic Technologies and Authentication',
    pages: 'p. 39',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 2-1 | p. 39] Which login combination is a true example of Multi-Factor Authentication (MFA)?',
    options: [
      'Password + One-Time Code sent to your smartphone',
      'Account password + 4-digit PIN code',
      'Username + Security question ("mother\'s maiden name")',
      'Two separate email passwords'
    ],
    correctAnswer: 'Password + One-Time Code sent to your smartphone',
    marks: 5,
    explanation: 'Password (Knowledge factor) + Phone/Hardware token (Possession factor) combines two different authentication factors.'
  },
  {
    id: 's2-u2l1-tf1',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l1',
    lessonTitle: 'Lesson 2-1: Cryptographic Technologies and Authentication',
    pages: 'p. 37',
    questionType: 'true_false',
    difficulty: 'medium',
    questionText: '[Lesson 2-1 | p. 37] A Digital Signature guarantees both message integrity (no tampering) and sender authenticity (non-repudiation).',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 5,
    explanation: 'True. Encrypting the hash with the sender\'s private key proves the sender authored the document and that it was not altered.'
  },
  {
    id: 's2-u2l1-tf2',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l1',
    lessonTitle: 'Lesson 2-1: Cryptographic Technologies and Authentication',
    pages: 'p. 39',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 2-1 | p. 39] Using a password plus a security question qualifies as Two-Factor Authentication because two inputs are entered.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 5,
    explanation: 'False. Both belong to the same "Knowledge" factor ("something you know").'
  },
  {
    id: 's2-u2l1-comp1',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l1',
    lessonTitle: 'Lesson 2-1: Cryptographic Technologies and Authentication',
    pages: 'p. 39',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 2-1 | p. 39] Complete: The three categories of authentication factors are Knowledge, Possession, and ________ (e.g., fingerprint or face scan).',
    correctAnswer: 'Biometric | Inherence | Biometrics',
    keywords: ['biometric/inherence/fingerprint'],
    marks: 5,
    explanation: 'MFA draws from three independent factor types: Knowledge (something you know), Possession (something you have), and Biometric (something you are).'
  },
  {
    id: 's2-u2l1-comp2',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l1',
    lessonTitle: 'Lesson 2-1: Cryptographic Technologies and Authentication',
    pages: 'p. 36',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 2-1 | p. 36] Complete: Common-key (symmetric) cryptography uses the ________ key for both encryption and decryption.',
    correctAnswer: 'same | shared | identical | single',
    keywords: ['same/shared/one/single'],
    marks: 5,
    explanation: 'Symmetric (common-key) encryption shares one identical secret key between sender and receiver.'
  },
  {
    id: 's2-u2l1-ans1',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l1',
    lessonTitle: 'Lesson 2-1: Cryptographic Technologies and Authentication',
    pages: 'pp. 35–38',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: '[Lesson 2-1 | pp. 35–38] Answer briefly: Explain why HTTPS uses BOTH Public-key and Common-key cryptography instead of Public-key alone.',
    correctAnswer: 'Public-key is slow for large data so it only exchanges the shared key securely; Common-key is fast and encrypts the actual communication data.',
    keywords: ['public/asymmetric', 'common/symmetric', 'fast/speed/exchange/key'],
    marks: 10,
    explanation: 'Key concept: Public-key safely shares the secret key; Common-key runs much faster for bulk data transfer.'
  },

  // =========================================================================
  // UNIT 2 — LESSON 2-2: Network Security Design (pp. 41-47)
  // =========================================================================
  {
    id: 's2-u2l2-mcq1',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l2',
    lessonTitle: 'Lesson 2-2: Network Security Design',
    pages: 'pp. 42–46',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 2-2 | pp. 42–46] Which security philosophy assumes threats exist both inside and outside the network and enforces "Never trust, always verify"?',
    options: ['Zero Trust', 'Perimeter-Only Security', 'Air-Gap Isolation', 'Open Access'],
    correctAnswer: 'Zero Trust',
    marks: 5,
    explanation: 'Zero Trust verifies every user, device, and request continuously regardless of network location.'
  },
  {
    id: 's2-u2l2-mcq2',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l2',
    lessonTitle: 'Lesson 2-2: Network Security Design',
    pages: 'p. 43',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 2-2 | p. 43] Public-facing web servers are placed in an isolated buffer subnet between the Internet and the internal network called a:',
    options: ['DMZ (Demilitarized Zone)', 'LAN Core', 'BIOS Partition', 'Loopback Interface'],
    correctAnswer: 'DMZ (Demilitarized Zone)',
    marks: 5,
    explanation: 'A DMZ separates public servers from sensitive internal databases so compromising a web server does not expose the internal LAN.'
  },
  {
    id: 's2-u2l2-mcq3',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l2',
    lessonTitle: 'Lesson 2-2: Network Security Design',
    pages: 'p. 42',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 2-2 | p. 42] What creates an encrypted communication tunnel over a public network so remote employees can access internal company resources safely?',
    options: ['VPN (Virtual Private Network)', 'HTTP GET Cache', 'Plaintext Telnet', 'Broadcast Hub'],
    correctAnswer: 'VPN (Virtual Private Network)',
    marks: 5,
    explanation: 'A VPN encrypts traffic over untrusted public networks between a user and an internal network.'
  },
  {
    id: 's2-u2l2-tf1',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l2',
    lessonTitle: 'Lesson 2-2: Network Security Design',
    pages: 'p. 44',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 2-2 | p. 44] Defense in Depth means relying exclusively on one very strong Firewall without any endpoint protection or access controls.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 5,
    explanation: 'False. Defense in Depth places multiple overlapping layers of security (perimeter, network, host/endpoint, and data/application).'
  },
  {
    id: 's2-u2l2-tf2',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l2',
    lessonTitle: 'Lesson 2-2: Network Security Design',
    pages: 'p. 41',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 2-2 | p. 41] A Firewall monitors incoming and outgoing network traffic and blocks or allows packets based on security rules.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 5,
    explanation: 'True. Firewalls filter traffic according to configured IP, port, and protocol policies.'
  },
  {
    id: 's2-u2l2-comp1',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l2',
    lessonTitle: 'Lesson 2-2: Network Security Design',
    pages: 'p. 44',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 2-2 | p. 44] Complete: Combining multiple independent layers of security controls so that if one fails another stops the attack is called Defense in ________.',
    correctAnswer: 'Depth',
    keywords: ['depth'],
    marks: 5,
    explanation: 'Defense in Depth layers controls across perimeter, network, endpoints, and data.'
  },
  {
    id: 's2-u2l2-comp2',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l2',
    lessonTitle: 'Lesson 2-2: Network Security Design',
    pages: 'p. 46',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 2-2 | p. 46] Complete: Under the Principle of ________ Privilege, each user is granted only the minimum permissions required for their job.',
    correctAnswer: 'Least | Least Privilege',
    keywords: ['least', 'minimum'],
    marks: 5,
    explanation: 'Least Privilege limits damage if an account is compromised.'
  },
  {
    id: 's2-u2l2-ans1',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l2',
    lessonTitle: 'Lesson 2-2: Network Security Design',
    pages: 'pp. 43–46',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: '[Lesson 2-2 | pp. 43–46] Answer briefly: What is the difference between traditional Perimeter Security and Zero Trust architecture?',
    correctAnswer: 'Perimeter security trusts everything inside the network boundary once past the firewall; Zero Trust trusts nothing automatically and verifies every user and device continuously.',
    keywords: ['perimeter/boundary/inside/trust', 'zero trust/verify/always/never'],
    marks: 10,
    explanation: 'Key concept: Perimeter trusts internal traffic; Zero Trust continuously verifies every request inside and outside.'
  },

  // =========================================================================
  // UNIT 2 — LESSON 2-3: Incident Response & Risk Management (pp. 48-54)
  // =========================================================================
  {
    id: 's2-u2l3-mcq1',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l3',
    lessonTitle: 'Lesson 2-3: Incident Response and Risk Management',
    pages: 'pp. 49–50',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 2-3 | pp. 49–50] Which is the correct order of the 6 Incident Response Stages?',
    options: [
      'Preparation -> Detection -> Containment -> Eradication -> Recovery -> Prevention of recurrence',
      'Detection -> Eradication -> Preparation -> Containment -> Prevention -> Recovery',
      'Containment -> Preparation -> Detection -> Recovery -> Eradication -> Prevention',
      'Recovery -> Detection -> Containment -> Preparation -> Eradication -> Prevention'
    ],
    correctAnswer: 'Preparation -> Detection -> Containment -> Eradication -> Recovery -> Prevention of recurrence',
    marks: 5,
    explanation: 'Teams prepare first, detect anomalies, contain spread, eradicate root malware/flaws, recover services, and apply lessons learned.'
  },
  {
    id: 's2-u2l3-mcq2',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l3',
    lessonTitle: 'Lesson 2-3: Incident Response and Risk Management',
    pages: 'p. 52',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 2-3 | p. 52] In Risk Assessment, Risk Size is calculated using the formula:',
    options: ['Risk = Impact × Likelihood', 'Risk = Impact + Bandwidth', 'Risk = Likelihood ÷ Impact', 'Risk = Assets × Passwords'],
    correctAnswer: 'Risk = Impact × Likelihood',
    marks: 5,
    explanation: 'Multiplying potential business Impact by probability/Likelihood ranks threats in the Risk Evaluation Matrix.'
  },
  {
    id: 's2-u2l3-mcq3',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l3',
    lessonTitle: 'Lesson 2-3: Incident Response and Risk Management',
    pages: 'p. 50',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 2-3 | p. 50] Disconnecting an infected computer from the office LAN immediately after malware is spotted belongs to which stage?',
    options: ['Containment', 'Eradication', 'Preparation', 'Prevention of recurrence'],
    correctAnswer: 'Containment',
    marks: 5,
    explanation: 'Containment isolates affected hosts right away so ransomware or malware cannot spread across the network.'
  },
  {
    id: 's2-u2l3-tf1',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l3',
    lessonTitle: 'Lesson 2-3: Incident Response and Risk Management',
    pages: 'p. 48',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 2-3 | p. 48] Security incidents include information leaks, unauthorized data tampering, and system outages (service disruption).',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 5,
    explanation: 'True. These correspond directly to breaches of Confidentiality, Integrity, and Availability (CIA).'
  },
  {
    id: 's2-u2l3-tf2',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l3',
    lessonTitle: 'Lesson 2-3: Incident Response and Risk Management',
    pages: 'p. 53',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 2-3 | p. 53] Risks with Low Impact and Low Likelihood must always receive the same urgent budget as Critical (High Impact × High Likelihood) risks.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 5,
    explanation: 'False. The Risk Matrix prioritizes Critical/High risks first so limited budgets address the biggest dangers.'
  },
  {
    id: 's2-u2l3-comp1',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l3',
    lessonTitle: 'Lesson 2-3: Incident Response and Risk Management',
    pages: 'p. 50',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 2-3 | p. 50] Complete: Removing malware and fixing the root security vulnerability occurs in the ________ stage of incident response.',
    correctAnswer: 'Eradication',
    keywords: ['eradication/remove'],
    marks: 5,
    explanation: 'Eradication removes the attacker\'s tools and patches root vulnerabilities before Recovery.'
  },
  {
    id: 's2-u2l3-comp2',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l3',
    lessonTitle: 'Lesson 2-3: Incident Response and Risk Management',
    pages: 'p. 52',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 2-3 | p. 52] Complete: To calculate overall risk priority, organizations multiply potential ________ by Likelihood.',
    correctAnswer: 'Impact',
    keywords: ['impact/damage/severity'],
    marks: 5,
    explanation: 'Risk = Impact × Likelihood.'
  },
  {
    id: 's2-u2l3-ans1',
    unitNumber: 2,
    lessonId: 's2_t1_u2_l3',
    lessonTitle: 'Lesson 2-3: Incident Response and Risk Management',
    pages: 'pp. 50–53',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: '[Lesson 2-3 | pp. 50–53] Answer briefly: Mention ONE risk response option (how companies handle a risk) and explain what happens in the final stage "Prevention of recurrence".',
    correctAnswer: 'Risk options: Avoid, Mitigate/Reduce, Transfer (insurance), or Accept. Prevention of recurrence analyzes root causes and updates policies/training so the incident does not happen again.',
    keywords: ['avoid/mitigate/reduce/transfer/accept', 'analyze/root/update/prevent/again/training'],
    marks: 10,
    explanation: 'Key terms: Avoid / Mitigate / Transfer / Accept + root cause review / policy update to prevent repeat incidents.'
  },

  // =========================================================================
  // UNIT 3 — LESSON 3-1: Overall Structure of Web Applications (pp. 55-61)
  // =========================================================================
  {
    id: 's2-u3l1-mcq1',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l1',
    lessonTitle: 'Lesson 3-1: The Overall Structure of Web Applications',
    pages: 'pp. 56–59',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 3-1 | pp. 56–59] In Three-Tier Web Application Architecture, which tier runs business logic, validates input safely, and checks authentication on the server?',
    options: ['Backend (Application Server)', 'Frontend (Browser UI)', 'CSS Stylesheet', 'Static JPEG Image'],
    correctAnswer: 'Backend (Application Server)',
    marks: 5,
    explanation: 'The Backend executes protected server-side rules and coordinates between the Frontend and Database.'
  },
  {
    id: 's2-u3l1-mcq2',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l1',
    lessonTitle: 'Lesson 3-1: The Overall Structure of Web Applications',
    pages: 'p. 56',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 3-1 | p. 56] Which statement distinguishes a Web Application from a traditional static Website?',
    options: [
      'A Web Application processes user input dynamically and saves/updates data interactively',
      'A Web Application can only display plain unchangeable text',
      'A Web Application cannot run inside a browser',
      'A Web Application never uses a server or database'
    ],
    correctAnswer: 'A Web Application processes user input dynamically and saves/updates data interactively',
    marks: 5,
    explanation: 'Static websites deliver fixed pages, whereas web applications allow dynamic interaction, accounts, and persistent data.'
  },
  {
    id: 's2-u3l1-mcq3',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l1',
    lessonTitle: 'Lesson 3-1: The Overall Structure of Web Applications',
    pages: 'p. 60',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 3-1 | p. 60] In the 6-Step Request Flow, right after the Backend receives a login request, what does the Backend ask the Database to do?',
    options: [
      'Query and return the matching user record/data',
      'Render CSS gradients on the user screen',
      'Delete the user\'s web browser history',
      'Compile a new operating system kernel'
    ],
    correctAnswer: 'Query and return the matching user record/data',
    marks: 5,
    explanation: '1) User clicks -> 2) Frontend sends request -> 3) Backend queries Database -> 4) Database returns records -> 5) Backend responds -> 6) Frontend updates UI.'
  },
  {
    id: 's2-u3l1-tf1',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l1',
    lessonTitle: 'Lesson 3-1: The Overall Structure of Web Applications',
    pages: 'p. 58',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 3-1 | p. 58] The Frontend tier is responsible for everything the user sees and interacts with directly inside the web browser.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 5,
    explanation: 'True. The Frontend displays the user interface and captures user actions.'
  },
  {
    id: 's2-u3l1-tf2',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l1',
    lessonTitle: 'Lesson 3-1: The Overall Structure of Web Applications',
    pages: 'p. 59',
    questionType: 'true_false',
    difficulty: 'medium',
    questionText: '[Lesson 3-1 | p. 59] For strong security, web browsers should connect directly to the main Database server bypassing the Backend altogether.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 5,
    explanation: 'False. The Backend acts as the secure gatekeeper validating authentication, permissions, and inputs before querying the Database.'
  },
  {
    id: 's2-u3l1-comp1',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l1',
    lessonTitle: 'Lesson 3-1: The Overall Structure of Web Applications',
    pages: 'p. 57',
    questionType: 'fill_blanks',
    difficulty: 'easy',
    questionText: '[Lesson 3-1 | p. 57] Complete: The three tiers of a modern Web Application are Frontend, ________, and Database.',
    correctAnswer: 'Backend | Application Server',
    keywords: ['backend/server'],
    marks: 5,
    explanation: 'Three-tier architecture consists of Frontend (Presentation), Backend (Logic), and Database (Data).'
  },
  {
    id: 's2-u3l1-comp2',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l1',
    lessonTitle: 'Lesson 3-1: The Overall Structure of Web Applications',
    pages: 'p. 59',
    questionType: 'fill_blanks',
    difficulty: 'easy',
    questionText: '[Lesson 3-1 | p. 59] Complete: The third tier that permanently stores, organizes, and retrieves user accounts and records is the ________.',
    correctAnswer: 'Database',
    keywords: ['database/db'],
    marks: 5,
    explanation: 'The Database tier provides organized persistent storage.'
  },
  {
    id: 's2-u3l1-ans1',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l1',
    lessonTitle: 'Lesson 3-1: The Overall Structure of Web Applications',
    pages: 'pp. 57–60',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: '[Lesson 3-1 | pp. 57–60] Answer briefly: Explain the role of each of the Three Tiers (Frontend, Backend, Database) in a Web Application.',
    correctAnswer: 'Frontend shows the browser UI; Backend runs server logic and security checks; Database stores and retrieves data.',
    keywords: ['frontend/ui/browser/display', 'backend/logic/server/security', 'database/store/save/data'],
    marks: 10,
    explanation: 'Key roles: Frontend = UI/display; Backend = logic/server; Database = data storage.'
  },

  // =========================================================================
  // UNIT 3 — LESSON 3-2: Web Application Communication Methods (pp. 62-67)
  // =========================================================================
  {
    id: 's2-u3l2-mcq1',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l2',
    lessonTitle: 'Lesson 3-2: Web Application Communication Methods',
    pages: 'p. 65',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 3-2 | p. 65] Which HTTP Status Code tells the browser that the requested page or resource was NOT found on the server?',
    options: ['404', '200', '500', '301'],
    correctAnswer: '404',
    marks: 5,
    explanation: '200 = OK (Success), 404 = Not Found, 500 = Internal Server Error.'
  },
  {
    id: 's2-u3l2-mcq2',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l2',
    lessonTitle: 'Lesson 3-2: Web Application Communication Methods',
    pages: 'p. 64',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 3-2 | p. 64] Which HTTP method should be used when submitting sensitive form data like passwords or creating a new record in the request body?',
    options: ['POST', 'GET', 'PING', 'TRACE'],
    correctAnswer: 'POST',
    marks: 5,
    explanation: 'GET appends parameters openly to the URL (best for searching/reading), whereas POST sends payload data in the request body.'
  },
  {
    id: 's2-u3l2-mcq3',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l2',
    lessonTitle: 'Lesson 3-2: Web Application Communication Methods',
    pages: 'p. 66',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 3-2 | p. 66] What lightweight, human-readable text format using key-value pairs is most commonly returned by modern Web APIs?',
    options: ['JSON (JavaScript Object Notation)', 'BMP Image', 'Assembly Code', 'EXE Binary'],
    correctAnswer: 'JSON (JavaScript Object Notation)',
    marks: 5,
    explanation: 'JSON is the standard data exchange format between Frontend clients and Backend APIs.'
  },
  {
    id: 's2-u3l2-tf1',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l2',
    lessonTitle: 'Lesson 3-2: Web Application Communication Methods',
    pages: 'p. 63',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 3-2 | p. 63] HTTPS encrypts HTTP requests and responses using TLS/SSL so third parties on Wi-Fi cannot read passwords in transit.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 5,
    explanation: 'True. HTTPS wraps HTTP inside an encrypted TLS channel.'
  },
  {
    id: 's2-u3l2-tf2',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l2',
    lessonTitle: 'Lesson 3-2: Web Application Communication Methods',
    pages: 'p. 65',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 3-2 | p. 65] HTTP Status Code 500 means the request succeeded perfectly with zero errors.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 5,
    explanation: 'False. 200 means OK/Success, while 500 indicates an Internal Server Error.'
  },
  {
    id: 's2-u3l2-comp1',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l2',
    lessonTitle: 'Lesson 3-2: Web Application Communication Methods',
    pages: 'p. 66',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 3-2 | p. 66] Complete: An interface that defines rules for how different software applications or frontend and backend talk to each other is called an ________.',
    correctAnswer: 'API | Application Programming Interface',
    keywords: ['api', 'application programming interface'],
    marks: 5,
    explanation: 'API stands for Application Programming Interface.'
  },
  {
    id: 's2-u3l2-comp2',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l2',
    lessonTitle: 'Lesson 3-2: Web Application Communication Methods',
    pages: 'p. 62',
    questionType: 'fill_blanks',
    difficulty: 'easy',
    questionText: '[Lesson 3-2 | p. 62] Complete: In the Client-Server model, the web browser acts as the ________ that sends a Request and waits for a Response.',
    correctAnswer: 'Client',
    keywords: ['client'],
    marks: 5,
    explanation: 'The Client initiates requests; the Server processes them and sends back responses.'
  },
  {
    id: 's2-u3l2-ans1',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l2',
    lessonTitle: 'Lesson 3-2: Web Application Communication Methods',
    pages: 'pp. 64–66',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: '[Lesson 3-2 | pp. 64–66] Answer briefly: Differentiate between HTTP GET and HTTP POST requests, and state what status code 200 means.',
    correctAnswer: 'GET retrieves data with parameters visible in the URL; POST sends data inside the request body (better for login/saving). Status 200 means OK/Success.',
    keywords: ['get/read/url/retrieve', 'post/body/send/submit', '200/ok/success'],
    marks: 10,
    explanation: 'Key terms: GET = URL/read; POST = body/submit data; 200 = OK/Success.'
  },

  // =========================================================================
  // UNIT 3 — LESSON 3-3: Fundamentals of Frontend Technology (pp. 68-74)
  // =========================================================================
  {
    id: 's2-u3l3-mcq1',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l3',
    lessonTitle: 'Lesson 3-3: Fundamentals of Frontend Technology',
    pages: 'pp. 68–70',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 3-3 | pp. 68–70] Which core frontend web technology controls colors, fonts, spacing, and visual layout of a webpage?',
    options: ['CSS', 'HTML', 'SQL', 'TLS'],
    correctAnswer: 'CSS',
    marks: 5,
    explanation: 'HTML defines structure, CSS defines visual appearance/styling, and JavaScript defines interactive behavior.'
  },
  {
    id: 's2-u3l3-mcq2',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l3',
    lessonTitle: 'Lesson 3-3: Fundamentals of Frontend Technology',
    pages: 'p. 71',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 3-3 | p. 71] Using Semantic HTML tags like <header>, <nav>, <main>, and <footer> primarily improves:',
    options: [
      'Accessibility for screen readers and Search Engine Optimization (SEO)',
      'CPU clock overclocking',
      'Database primary key encryption',
      'Wi-Fi signal strength'
    ],
    correctAnswer: 'Accessibility for screen readers and Search Engine Optimization (SEO)',
    marks: 5,
    explanation: 'Semantic tags describe the meaning of each section for assistive screen readers and search engines.'
  },
  {
    id: 's2-u3l3-mcq3',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l3',
    lessonTitle: 'Lesson 3-3: Fundamentals of Frontend Technology',
    pages: 'p. 73',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 3-3 | p. 73] Which of the following is a modern component-based JavaScript Frontend framework/library?',
    options: ['React / Vue.js / Next.js', 'SQLite', 'SMTP', 'Wireshark'],
    correctAnswer: 'React / Vue.js / Next.js',
    marks: 5,
    explanation: 'React, Vue.js, and Next.js help developers build reusable interactive frontend UI components.'
  },
  {
    id: 's2-u3l3-tf1',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l3',
    lessonTitle: 'Lesson 3-3: Fundamentals of Frontend Technology',
    pages: 'p. 72',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 3-3 | p. 72] Responsive Web Design ensures a webpage automatically adapts cleanly to smartphones, tablets, and desktop monitors.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 5,
    explanation: 'True. Using flexible grids and CSS media queries makes layouts adapt smoothly across screen sizes.'
  },
  {
    id: 's2-u3l3-tf2',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l3',
    lessonTitle: 'Lesson 3-3: Fundamentals of Frontend Technology',
    pages: 'p. 69',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 3-3 | p. 69] JavaScript is responsible only for setting static background colors and cannot handle button clicks or form validation.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 5,
    explanation: 'False. JavaScript drives interactive behavior, DOM updates, form validation, and API requests.'
  },
  {
    id: 's2-u3l3-comp1',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l3',
    lessonTitle: 'Lesson 3-3: Fundamentals of Frontend Technology',
    pages: 'p. 68',
    questionType: 'fill_blanks',
    difficulty: 'easy',
    questionText: '[Lesson 3-3 | p. 68] Complete: In Frontend development, ________ builds the content structure, CSS styles the appearance, and JavaScript adds interactivity.',
    correctAnswer: 'HTML',
    keywords: ['html'],
    marks: 5,
    explanation: 'HTML (HyperText Markup Language) forms the structural skeleton of every webpage.'
  },
  {
    id: 's2-u3l3-comp2',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l3',
    lessonTitle: 'Lesson 3-3: Fundamentals of Frontend Technology',
    pages: 'p. 72',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 3-3 | p. 72] Complete: Designing the smartphone layout first and then scaling up for tablets and desktops is called the ________-First approach.',
    correctAnswer: 'Mobile | Mobile-First',
    keywords: ['mobile'],
    marks: 5,
    explanation: 'Mobile-First prioritizes small-screen usability and speed before progressively enhancing desktop screens.'
  },
  {
    id: 's2-u3l3-ans1',
    unitNumber: 3,
    lessonId: 's2_t1_u3_l3',
    lessonTitle: 'Lesson 3-3: Fundamentals of Frontend Technology',
    pages: 'pp. 68–72',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: '[Lesson 3-3 | pp. 68–72] Answer briefly: Distinguish between HTML, CSS, and JavaScript, and give one reason why Responsive Design is important.',
    correctAnswer: 'HTML builds structure, CSS styles appearance, JavaScript handles behavior/interactivity. Responsive design ensures usability across mobile phones and desktops.',
    keywords: ['html/structure', 'css/style/appearance', 'javascript/behavior/interactive', 'responsive/mobile/screen/device'],
    marks: 10,
    explanation: 'Key concepts: HTML=structure, CSS=style, JS=behavior/interactivity, Responsive=fits mobile & desktop screens.'
  },

  // =========================================================================
  // UNIT 4 — LESSON 4-1: Types & Characteristics of Media (pp. 75-80)
  // =========================================================================
  {
    id: 's2-u4l1-mcq1',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l1',
    lessonTitle: 'Lesson 4-1: Types and Characteristics of Media',
    pages: 'p. 76',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 4-1 | p. 76] Among the 5 major media types (TV, Radio, Newspapers/Magazines, Websites, SNS), which ones support interactive TWO-WAY communication?',
    options: ['Websites and SNS (Social Networking Services)', 'Television and Radio only', 'Newspapers and Radio', 'Billboards and Printed Flyers'],
    correctAnswer: 'Websites and SNS (Social Networking Services)',
    marks: 5,
    explanation: 'Mass media like TV, Radio, and Newspapers are primarily one-way broadcasts, whereas Websites and SNS support two-way interaction.'
  },
  {
    id: 's2-u4l1-mcq2',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l1',
    lessonTitle: 'Lesson 4-1: Types and Characteristics of Media',
    pages: 'p. 78',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 4-1 | p. 78] Which of the following is one of the key CONSTRAINTS of Websites compared to TV or social viral feeds?',
    options: [
      'Passive waiting: users usually have to search or click a link to visit',
      'No ability to update information quickly',
      'Restricted only to local radio frequencies',
      'Inability to include hyperlinks or images'
    ],
    correctAnswer: 'Passive waiting: users usually have to search or click a link to visit',
    marks: 5,
    explanation: 'Websites have 5 strengths (interactivity, fast updates, multimedia, reach, analytics) and 3 constraints (passive waiting, digital literacy gap, credibility screening).'
  },
  {
    id: 's2-u4l1-mcq3',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l1',
    lessonTitle: 'Lesson 4-1: Types and Characteristics of Media',
    pages: 'p. 79',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 4-1 | p. 79] Combining TV ads or QR flyers to attract awareness and directing users to a Website for detailed registration and action is called:',
    options: ['Media Mixing', 'Single-Channel Isolation', 'Server Clustering', 'Zero Trust'],
    correctAnswer: 'Media Mixing',
    marks: 5,
    explanation: 'Media Mixing combines complementary strengths of multiple media channels (e.g., SNS/TV awareness -> Website deep action).'
  },
  {
    id: 's2-u4l1-tf1',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l1',
    lessonTitle: 'Lesson 4-1: Types and Characteristics of Media',
    pages: 'p. 77',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 4-1 | p. 77] Websites enable real-time content updates, multimedia presentation, and two-way user interaction anytime globally.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 5,
    explanation: 'True. These are core strengths of Websites over traditional printed newspapers.'
  },
  {
    id: 's2-u4l1-tf2',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l1',
    lessonTitle: 'Lesson 4-1: Types and Characteristics of Media',
    pages: 'p. 76',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 4-1 | p. 76] Traditional broadcast Television and Radio provide personalized two-way interactive forms for each individual viewer.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 5,
    explanation: 'False. Traditional TV and Radio are one-way mass-broadcast media.'
  },
  {
    id: 's2-u4l1-comp1',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l1',
    lessonTitle: 'Lesson 4-1: Types and Characteristics of Media',
    pages: 'p. 76',
    questionType: 'fill_blanks',
    difficulty: 'easy',
    questionText: '[Lesson 4-1 | p. 76] Complete: Social platforms that let individuals share updates, comment, and spread content rapidly are called ________ (Social Networking Services).',
    correctAnswer: 'SNS | Social Media',
    keywords: ['sns', 'social'],
    marks: 5,
    explanation: 'SNS stands for Social Networking Services.'
  },
  {
    id: 's2-u4l1-comp2',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l1',
    lessonTitle: 'Lesson 4-1: Types and Characteristics of Media',
    pages: 'p. 79',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 4-1 | p. 79] Complete: Strategically combining different channels like SNS, print, and websites to maximize impact is known as Media ________.',
    correctAnswer: 'Mixing | Mix',
    keywords: ['mixing/mix/combination'],
    marks: 5,
    explanation: 'Media Mixing coordinates strengths across different communication channels.'
  },
  {
    id: 's2-u4l1-ans1',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l1',
    lessonTitle: 'Lesson 4-1: Types and Characteristics of Media',
    pages: 'pp. 77–79',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: '[Lesson 4-1 | pp. 77–79] Answer briefly: Mention TWO strengths of a Website and explain how Media Mixing helps overcome the Website\'s passive-waiting constraint.',
    correctAnswer: 'Website strengths: fast updates, two-way interaction, multimedia, detailed info. Media mixing uses SNS/ads/QR codes to reach people actively and drive them to the website.',
    keywords: ['update/interactive/multimedia/detail/global', 'sns/social/ad/drive/traffic/reach'],
    marks: 10,
    explanation: 'Key concepts: Website strengths (fast updates / interactive / multimedia) + using SNS/ads/TV in Media Mixing to bring visitors.'
  },

  // =========================================================================
  // UNIT 4 — LESSON 4-2: Information Design & UX for Websites (pp. 81-87)
  // =========================================================================
  {
    id: 's2-u4l2-mcq1',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l2',
    lessonTitle: 'Lesson 4-2: Information Design and User Experience for Websites',
    pages: 'pp. 82–86',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 4-2 | pp. 82–86] In Website Information Design, what do the Four Principles of Design (CRAP) stand for?',
    options: [
      'Contrast, Repetition, Alignment, Proximity',
      'Color, Resolution, Animation, Padding',
      'Create, Read, Alter, Publish',
      'Client, Request, API, Protocol'
    ],
    correctAnswer: 'Contrast, Repetition, Alignment, Proximity',
    marks: 5,
    explanation: 'CRAP stands for Contrast, Repetition, Alignment, and Proximity.'
  },
  {
    id: 's2-u4l2-mcq2',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l2',
    lessonTitle: 'Lesson 4-2: Information Design and User Experience for Websites',
    pages: 'p. 82',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 4-2 | p. 82] A fictional yet realistic profile representing a target user (age, goals, habits, frustrations) created in User-Centered Design is called a:',
    options: ['Persona', 'Wireframe', 'Server Log', 'Domain Name'],
    correctAnswer: 'Persona',
    marks: 5,
    explanation: 'Personas keep the design team focused on real user needs rather than developer assumptions.'
  },
  {
    id: 's2-u4l2-mcq3',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l2',
    lessonTitle: 'Lesson 4-2: Information Design and User Experience for Websites',
    pages: 'p. 84',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 4-2 | p. 84] Grouping related UI items close together and adding whitespace between unrelated groups illustrates which design principle?',
    options: ['Proximity', 'Contrast', 'Repetition', 'Encryption'],
    correctAnswer: 'Proximity',
    marks: 5,
    explanation: 'Proximity organizes visual relationships by placing related elements together.'
  },
  {
    id: 's2-u4l2-tf1',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l2',
    lessonTitle: 'Lesson 4-2: Information Design and User Experience for Websites',
    pages: 'p. 83',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 4-2 | p. 83] A Wireframe is a simple low-fidelity blueprint showing page layout and element placement before adding final colors and graphics.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 5,
    explanation: 'True. Wireframes plan structure and hierarchy rapidly before detailed visual styling.'
  },
  {
    id: 's2-u4l2-tf2',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l2',
    lessonTitle: 'Lesson 4-2: Information Design and User Experience for Websites',
    pages: 'p. 86',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 4-2 | p. 86] Web Accessibility means designing websites exclusively for young users with high-speed fiber internet.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 5,
    explanation: 'False. Accessibility ensures everyone—including older adults and users with visual, hearing, or motor disabilities—can use the site.'
  },
  {
    id: 's2-u4l2-comp1',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l2',
    lessonTitle: 'Lesson 4-2: Information Design and User Experience for Websites',
    pages: 'p. 85',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 4-2 | p. 85] Complete: Making important buttons or headings visually stand out using distinct size, weight, or color applies the principle of ________.',
    correctAnswer: 'Contrast',
    keywords: ['contrast'],
    marks: 5,
    explanation: 'Contrast guides the viewer\'s eye immediately toward key elements and actions.'
  },
  {
    id: 's2-u4l2-comp2',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l2',
    lessonTitle: 'Lesson 4-2: Information Design and User Experience for Websites',
    pages: 'p. 81',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 4-2 | p. 81] Complete: Placing users\' needs, goals, and ease of use at the heart of every design step is called User-________ Design (UCD).',
    correctAnswer: 'Centered | Centred',
    keywords: ['centered/centred'],
    marks: 5,
    explanation: 'User-Centered Design (UCD) aligns information architecture with real user expectations.'
  },
  {
    id: 's2-u4l2-ans1',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l2',
    lessonTitle: 'Lesson 4-2: Information Design and User Experience for Websites',
    pages: 'pp. 82–86',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: '[Lesson 4-2 | pp. 82–86] Answer briefly: Define a Wireframe and explain TWO of the CRAP design principles.',
    correctAnswer: 'A Wireframe is a basic layout sketch of a page. Contrast highlights important items; Proximity groups related items; Alignment lines up elements cleanly; Repetition keeps styles consistent.',
    keywords: ['sketch/blueprint/layout/structure', 'contrast/repetition/alignment/proximity'],
    marks: 10,
    explanation: 'Answer Keys: Wireframe = layout sketch/blueprint + any two CRAP principles clearly stated.'
  },

  // =========================================================================
  // UNIT 4 — LESSON 4-3: Methods for Evaluating Websites (pp. 88-94)
  // =========================================================================
  {
    id: 's2-u4l3-mcq1',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l3',
    lessonTitle: 'Lesson 4-3: Methods for Evaluating Websites',
    pages: 'p. 90',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 4-3 | p. 90] Which metric measures the percentage of visitors who complete a desired goal (such as submitting a form or purchasing)?',
    options: ['Conversion Rate (CVR)', 'Bounce Rate', 'Page View (PV)', 'CPU Latency'],
    correctAnswer: 'Conversion Rate (CVR)',
    marks: 5,
    explanation: 'CVR (Conversion Rate) measures goal completions divided by total visits/sessions.'
  },
  {
    id: 's2-u4l3-mcq2',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l3',
    lessonTitle: 'Lesson 4-3: Methods for Evaluating Websites',
    pages: 'p. 89',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 4-3 | p. 89] Watching real users attempt realistic tasks on a website while asking them to think aloud is a:',
    options: ['Qualitative evaluation (Usability Testing)', 'Quantitative server log count', 'Firewall penetration test', 'DNS benchmark'],
    correctAnswer: 'Qualitative evaluation (Usability Testing)',
    marks: 5,
    explanation: 'Usability Testing and interviews are Qualitative methods revealing WHY users struggle.'
  },
  {
    id: 's2-u4l3-mcq3',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l3',
    lessonTitle: 'Lesson 4-3: Methods for Evaluating Websites',
    pages: 'p. 91',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 4-3 | p. 91] What does a high "Bounce Rate" indicate on an informational landing page?',
    options: [
      'Many visitors left after viewing only that single page without interacting further',
      'Visitors clicked through five internal pages quickly',
      'The server automatically restarted every hour',
      'Every user completed checkout twice'
    ],
    correctAnswer: 'Many visitors left after viewing only that single page without interacting further',
    marks: 5,
    explanation: 'Bounce rate tracks the share of single-page visits where users exit without viewing additional pages.'
  },
  {
    id: 's2-u4l3-tf1',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l3',
    lessonTitle: 'Lesson 4-3: Methods for Evaluating Websites',
    pages: 'p. 88',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 4-3 | p. 88] Quantitative evaluation uses numerical metrics like Page Views (PV) and Bounce Rate, whereas Qualitative evaluation gathers user feedback and observations.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 5,
    explanation: 'True. Combining Quantitative ("what/how many") with Qualitative ("why") gives complete insight.'
  },
  {
    id: 's2-u4l3-tf2',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l3',
    lessonTitle: 'Lesson 4-3: Methods for Evaluating Websites',
    pages: 'p. 92',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 4-3 | p. 92] Heuristic Evaluation requires recruiting 1,000 random visitors rather than having usability experts inspect the interface against guidelines.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 5,
    explanation: 'False. Heuristic Evaluation is conducted by UI/UX specialists checking a site against established usability principles.'
  },
  {
    id: 's2-u4l3-comp1',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l3',
    lessonTitle: 'Lesson 4-3: Methods for Evaluating Websites',
    pages: 'p. 90',
    questionType: 'fill_blanks',
    difficulty: 'easy',
    questionText: '[Lesson 4-3 | p. 90] Complete: The total number of times a webpage is loaded or viewed in analytics is abbreviated as ________ (Page View).',
    correctAnswer: 'PV | Page View | Page Views',
    keywords: ['pv', 'page view'],
    marks: 5,
    explanation: 'PV stands for Page View.'
  },
  {
    id: 's2-u4l3-comp2',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l3',
    lessonTitle: 'Lesson 4-3: Methods for Evaluating Websites',
    pages: 'p. 92',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 4-3 | p. 92] Complete: An expert inspection of a website against recognized usability checklists is called ________ Evaluation.',
    correctAnswer: 'Heuristic',
    keywords: ['heuristic'],
    marks: 5,
    explanation: 'Heuristic Evaluation catches obvious usability flaws quickly using expert guidelines.'
  },
  {
    id: 's2-u4l3-ans1',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l3',
    lessonTitle: 'Lesson 4-3: Methods for Evaluating Websites',
    pages: 'pp. 88–91',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: '[Lesson 4-3 | pp. 88–91] Answer briefly: Explain the difference between Quantitative and Qualitative website evaluation, giving ONE example of each.',
    correctAnswer: 'Quantitative uses numbers/analytics (e.g., Page Views, Bounce Rate, CVR); Qualitative explores user opinions and behavior (e.g., Usability Testing, interviews).',
    keywords: ['number/metric/analytics/pv/bounce/cvr', 'opinion/observe/interview/usability/why'],
    marks: 10,
    explanation: 'Key concepts: Quantitative = numbers/PV/CVR/Bounce Rate; Qualitative = observations/usability test/interviews.'
  },

  // =========================================================================
  // UNIT 4 — LESSON 4-4: The Iterative Improvement Process (pp. 95-101)
  // =========================================================================
  {
    id: 's2-u4l4-mcq1',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l4',
    lessonTitle: 'Lesson 4-4: The Iterative Improvement Process for Websites',
    pages: 'pp. 96–100',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 4-4 | pp. 96–100] Which rule MUST be followed for a valid A/B Test when improving a webpage?',
    options: [
      'Change ONLY ONE element between Version A and Version B and collect sufficient data before deciding',
      'Change colors, fonts, text, and layout simultaneously in Version B',
      'Choose the winner after just 3 visitors',
      'Guess the winner without measuring metrics'
    ],
    correctAnswer: 'Change ONLY ONE element between Version A and Version B and collect sufficient data before deciding',
    marks: 5,
    explanation: 'Isolating a single variable ensures we know precisely which change affected the Conversion Rate or click rate.'
  },
  {
    id: 's2-u4l4-mcq2',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l4',
    lessonTitle: 'Lesson 4-4: The Iterative Improvement Process for Websites',
    pages: 'p. 95',
    questionType: 'mcq',
    difficulty: 'easy',
    questionText: '[Lesson 4-4 | p. 95] In the PDCA continuous improvement cycle, what do the letters P-D-C-A stand for?',
    options: ['Plan, Do, Check, Act', 'Prepare, Deploy, Code, Archive', 'Preview, Design, Convert, Analyze', 'Prototype, Debug, Compile, Audit'],
    correctAnswer: 'Plan, Do, Check, Act',
    marks: 5,
    explanation: 'PDCA stands for Plan -> Do -> Check -> Act (repeating continuously).'
  },
  {
    id: 's2-u4l4-mcq3',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l4',
    lessonTitle: 'Lesson 4-4: The Iterative Improvement Process for Websites',
    pages: 'p. 97',
    questionType: 'mcq',
    difficulty: 'medium',
    questionText: '[Lesson 4-4 | p. 97] What are the 5 stages of Design Thinking in the correct sequence?',
    options: [
      'Empathize -> Define -> Ideate -> Prototype -> Test',
      'Prototype -> Test -> Empathize -> Ideate -> Define',
      'Define -> Code -> Deploy -> Delete -> Test',
      'Test -> Ideate -> Define -> Empathize -> Prototype'
    ],
    correctAnswer: 'Empathize -> Define -> Ideate -> Prototype -> Test',
    marks: 5,
    explanation: 'Design Thinking starts with Empathy for users, Defines the core problem, Ideates solutions, builds a Prototype, and Tests it.'
  },
  {
    id: 's2-u4l4-tf1',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l4',
    lessonTitle: 'Lesson 4-4: The Iterative Improvement Process for Websites',
    pages: 'p. 98',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 4-4 | p. 98] In A/B testing, statistical significance helps confirm that the observed difference between Version A and Version B is real and not random luck.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    marks: 5,
    explanation: 'True. Sufficient sample size and statistical significance prevent premature wrong conclusions.'
  },
  {
    id: 's2-u4l4-tf2',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l4',
    lessonTitle: 'Lesson 4-4: The Iterative Improvement Process for Websites',
    pages: 'p. 96',
    questionType: 'true_false',
    difficulty: 'easy',
    questionText: '[Lesson 4-4 | p. 96] Once a website is launched publicly, its design should remain frozen forever because iterative updates harm usability.',
    options: ['True', 'False'],
    correctAnswer: 'False',
    marks: 5,
    explanation: 'False. Modern web products improve continuously through PDCA and user-feedback iterations.'
  },
  {
    id: 's2-u4l4-comp1',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l4',
    lessonTitle: 'Lesson 4-4: The Iterative Improvement Process for Websites',
    pages: 'p. 95',
    questionType: 'fill_blanks',
    difficulty: 'easy',
    questionText: '[Lesson 4-4 | p. 95] Complete: In the PDCA cycle, reviewing analytics results and comparing them against goals happens during the ________ phase.',
    correctAnswer: 'Check',
    keywords: ['check'],
    marks: 5,
    explanation: 'Check measures real outcomes after Plan and Do before taking corrective Action.'
  },
  {
    id: 's2-u4l4-comp2',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l4',
    lessonTitle: 'Lesson 4-4: The Iterative Improvement Process for Websites',
    pages: 'p. 97',
    questionType: 'fill_blanks',
    difficulty: 'medium',
    questionText: '[Lesson 4-4 | p. 97] Complete: The first stage of Design Thinking, where designers deeply understand users\' feelings and struggles, is called ________.',
    correctAnswer: 'Empathize | Empathy',
    keywords: ['empathize/empathy'],
    marks: 5,
    explanation: 'Empathize puts real human understanding first.'
  },
  {
    id: 's2-u4l4-ans1',
    unitNumber: 4,
    lessonId: 's2_t1_u4_l4',
    lessonTitle: 'Lesson 4-4: The Iterative Improvement Process for Websites',
    pages: 'pp. 96–100',
    questionType: 'short_answer',
    difficulty: 'medium',
    questionText: '[Lesson 4-4 | pp. 96–100] Answer briefly: Why should an A/B Test change ONLY ONE element at a time, and why must we wait for enough visitors?',
    correctAnswer: 'Changing one element isolates the exact cause of metric changes; waiting for enough visitors achieves statistical reliability/significance rather than luck.',
    keywords: ['one/single/cause/isolate/know', 'enough/sample/significant/reliable/luck/visitors'],
    marks: 10,
    explanation: 'Key terms: isolate exact cause (one change) + sufficient sample / statistical significance.'
  }
];

function toExamQuestion(q: Sec2BankQuestion, examId: string): ExamQuestion {
  return {
    id: `${q.id}-${examId}`,
    examId,
    questionType: q.questionType,
    questionText: q.questionText,
    options: q.options ? [...q.options] : [],
    correctAnswer: q.correctAnswer,
    keywords: q.keywords ? [...q.keywords] : undefined,
    lessonId: q.lessonId,
    lessonTitle: q.lessonTitle,
    unitNumber: q.unitNumber,
    marks: q.marks,
    difficulty: q.difficulty,
    explanation: q.explanation
  };
}

export function getSec2LessonQuestions(lessonId: string, examId: string = 'sec2-lesson'): ExamQuestion[] {
  return SEC2_BACCALAUREATE_BANK.filter(q => q.lessonId === lessonId).map(q => toExamQuestion(q, examId));
}

export function getSec2UnitQuestions(unitNumber: number, examId: string = 'sec2-unit'): ExamQuestion[] {
  return SEC2_BACCALAUREATE_BANK.filter(q => q.unitNumber === unitNumber).map(q => toExamQuestion(q, examId));
}

/**
 * Builds a balanced <= 10 minute Quick Review Quiz (Choose + True/False + Complete + Answer)
 * scoped to either a single lesson, an entire unit, or all units.
 */
export function buildSec2QuickReviewQuiz(options: {
  lessonId?: string;
  unitNumber?: number;
  questionCount?: number;
  examId?: string;
}): ExamQuestion[] {
  const examId = options.examId || 'sec2-quick';
  let pool = SEC2_BACCALAUREATE_BANK;
  if (options.lessonId && options.lessonId !== 'all') {
    pool = pool.filter(q => q.lessonId === options.lessonId);
  } else if (options.unitNumber && options.unitNumber > 0) {
    pool = pool.filter(q => q.unitNumber === options.unitNumber);
  }

  const targetCount = Math.max(4, Math.min(options.questionCount || 8, pool.length || 8));

  // If targeting a single lesson and targetCount === 8, return all 8 questions (all 4 formats!)
  if (pool.length <= targetCount) {
    return pool.map(q => toExamQuestion(q, examId));
  }

  // Balanced draw ensuring Choose + True/False + Complete + Answer are all represented
  const byType: Record<Sec2BankQuestion['questionType'], Sec2BankQuestion[]> = {
    mcq: pool.filter(q => q.questionType === 'mcq'),
    true_false: pool.filter(q => q.questionType === 'true_false'),
    fill_blanks: pool.filter(q => q.questionType === 'fill_blanks'),
    short_answer: pool.filter(q => q.questionType === 'short_answer')
  };

  const picked: Sec2BankQuestion[] = [];
  const usedIds = new Set<string>();
  const pickOne = (arr: Sec2BankQuestion[]) => {
    const candidate = arr.find(x => !usedIds.has(x.id));
    if (candidate) {
      picked.push(candidate);
      usedIds.add(candidate.id);
      return true;
    }
    return false;
  };

  // Guarantee at least 1 of every type first
  (['mcq', 'true_false', 'fill_blanks', 'short_answer'] as const).forEach(t => pickOne(byType[t]));
  // Round-robin remaining until targetCount reached
  const roundOrder: Array<Sec2BankQuestion['questionType']> = ['mcq', 'fill_blanks', 'true_false', 'short_answer'];
  let idx = 0;
  let guard = 0;
  while (picked.length < targetCount && guard < 200) {
    pickOne(byType[roundOrder[idx % roundOrder.length]]);
    idx++;
    guard++;
  }

  return picked.map(q => toExamQuestion(q, examId));
}

export function getSec2QuestionBankItems(): QuestionBankItem[] {
  return SEC2_BACCALAUREATE_BANK.map(q => ({
    id: q.id,
    courseId: 'crs-796',
    courseName: '2nd Sec Baccalaureate — Programming & AI (Languages)',
    topic: q.lessonTitle,
    gradeLevel: 'الثاني الثانوي بكالوريا (لغات)',
    unitNumber: q.unitNumber,
    lessonId: q.lessonId,
    lessonTitle: q.lessonTitle,
    difficulty: q.difficulty,
    questionType: q.questionType,
    questionText: q.questionText,
    options: q.options || [],
    correctAnswer: q.correctAnswer,
    keywords: q.keywords,
    explanation: q.explanation,
    marks: q.marks,
    timeLimitSeconds: q.questionType === 'short_answer' ? 90 : 45,
    tags: [`unit-${q.unitNumber}`, q.lessonId, q.questionType, q.pages]
  }));
}
