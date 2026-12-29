import { 
  EnrolledCourseItem, 
  StudentAssignment, 
  AttendanceRecordItem, 
  ExcuseRequestItem, 
  FinancialInstallmentItem, 
  OfficialPaymentReceipt, 
  StudentExamItem, 
  VerifiedCertificateItem, 
  GamificationLeaderboardEntry, 
  RewardCatalogItem, 
  PortalNotificationItem 
} from '../types/studentPortalTypes';

export const MOCK_ENROLLED_COURSES: EnrolledCourseItem[] = [
  {
    id: 'CRS-PY-01',
    code: 'CS-PY-101',
    nameArabic: 'أساسيات علوم الحاسب ولغة بايثون المتقدمة',
    trainerNameArabic: 'د. محمد رمضان بخيت',
    trainerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    branchNameArabic: 'فرع النجاح الرئيسي',
    roomOrLabArabic: 'معمل الحاسب الرئيسي 07 (PC-LAB-07)',
    groupNameArabic: 'المجموعة الأولى (A1)',
    progressPercent: 78,
    completedLectures: 14,
    totalLectures: 18,
    scheduleWeeklyArabic: 'السبت والثلاثاء (05:00 م - 07:00 م)',
    nextLectureDateArabic: 'الثلاثاء القادم، 05:00 مساءً',
    nextLectureCountdownSeconds: 7420,
    status: 'ACTIVE',
    resources: [
      {
        id: 'RES-01',
        titleArabic: 'الحقيبة التدريبية: أساسيات بايثون والدوال الرياضية (PDF)',
        type: 'PDF',
        sizeOrDuration: '4.8 MB',
        addedAt: '2026-08-20',
      },
      {
        id: 'RES-02',
        titleArabic: 'سلايدات المحاضرة 14: معالجة البيانات باستخدام Pandas و Numpy',
        type: 'PPTX',
        sizeOrDuration: '12.4 MB',
        addedAt: '2026-08-24',
      },
      {
        id: 'RES-03',
        titleArabic: 'تسجيل الفيديو عالي الدقة: بناء مشروع تحليل البيانات المصغر',
        type: 'VIDEO',
        sizeOrDuration: '45 دقيقة',
        addedAt: '2026-08-25',
      },
      {
        id: 'RES-04',
        titleArabic: 'حزمة الأمثلة البرمجية والشفرات الجاهزة (Python Starter Kit.zip)',
        type: 'CODE_ZIP',
        sizeOrDuration: '1.2 MB',
        addedAt: '2026-08-26',
      }
    ]
  },
  {
    id: 'CRS-AI-02',
    code: 'AI-ML-201',
    nameArabic: 'تطبيقات الذكاء الاصطناعي وهندسة الأوامر (Prompt Engineering)',
    trainerNameArabic: 'م. أحمد علاء عبد الله',
    trainerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    branchNameArabic: 'فرع النجاح الرئيسي',
    roomOrLabArabic: 'قاعة الابتكار 02 - الذكية',
    groupNameArabic: 'المجموعة المسائية (B2)',
    progressPercent: 45,
    completedLectures: 6,
    totalLectures: 14,
    scheduleWeeklyArabic: 'الأحد والأربعاء (06:30 م - 08:30 م)',
    nextLectureDateArabic: 'الأحد القادم، 06:30 مساءً',
    nextLectureCountdownSeconds: 86400 * 2 + 3600,
    status: 'ACTIVE',
    resources: [
      {
        id: 'RES-AI-01',
        titleArabic: 'دليل النماذج التوليدية وهندسة الأوامر المتقدمة (Gemini 2.0 & GPT)',
        type: 'PDF',
        sizeOrDuration: '6.2 MB',
        addedAt: '2026-08-15',
      },
      {
        id: 'RES-AI-02',
        titleArabic: 'رابط أدوات النمذجة السريعة ونماذج HuggingFace التفاعلية',
        type: 'LINK',
        sizeOrDuration: 'رابط خارجي',
        addedAt: '2026-08-18',
      }
    ]
  },
  {
    id: 'CRS-ICDL-00',
    code: 'ICDL-COMP',
    nameArabic: 'مهارات الحاسب الآلي المتقدمة وتطبيقات السحابية',
    trainerNameArabic: 'أ. سامح عبد الفتاح',
    trainerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
    branchNameArabic: 'فرع مدينة بدر',
    roomOrLabArabic: 'معمل الحاسب 01',
    groupNameArabic: 'مجموعة الصيف المكثفة',
    progressPercent: 100,
    completedLectures: 12,
    totalLectures: 12,
    scheduleWeeklyArabic: 'تم إتمام الدورة بنجاح',
    nextLectureDateArabic: 'دورة منتهية',
    nextLectureCountdownSeconds: 0,
    status: 'COMPLETED',
    resources: [
      {
        id: 'RES-ICDL-01',
        titleArabic: 'الحقيبة التدريبية المعتمدة الكاملة لاختبارات ICDL (PDF)',
        type: 'PDF',
        sizeOrDuration: '18.5 MB',
        addedAt: '2026-06-01',
      }
    ]
  }
];

export const MOCK_ASSIGNMENTS: StudentAssignment[] = [
  {
    id: 'HW-PY-04',
    courseId: 'CRS-PY-01',
    courseNameArabic: 'أساسيات علوم الحاسب ولغة بايثون المتقدمة',
    titleArabic: 'واجب بايثون 04: كتابة دالة حساب المتوسط وحلقة التحقق',
    descriptionArabic: 'قم بكتابة سكربت بايثون يستقبل قائمة درجات الطلاب ويحسب المتوسط الحسابي، مع استبعاد القيم الشاذة ومعالجة استثناءات إدخال البيانات غير الرقمية.',
    dueDate: '2026-08-30 (خلال 48 ساعة)',
    deadlineTimestamp: Date.now() + 48 * 3600 * 1000,
    maxScore: 100,
    status: 'PENDING',
  },
  {
    id: 'HW-PY-03',
    courseId: 'CRS-PY-01',
    courseNameArabic: 'أساسيات علوم الحاسب ولغة بايثون المتقدمة',
    titleArabic: 'واجب بايثون 03: البرمجة كائنية التوجه (OOP Class Design)',
    descriptionArabic: 'تصميم فئة الطالب (Student Class) مع دوال إدارة الدرجات وطباعة التقرير الأكاديمي.',
    dueDate: '2026-08-22',
    deadlineTimestamp: Date.now() - 6 * 86400 * 1000,
    maxScore: 100,
    status: 'GRADED',
    submittedAt: '2026-08-21 09:30 م',
    submittedFileOrLink: 'student_oop_solution.py',
    score: 96,
    rubricFeedback: {
      logicAndAccuracy: 38,
      codeStructure: 29,
      timeliness: 20,
      creativity: 9,
      trainerCommentArabic: 'حل رائع واحترافي، استخدام مثالي لمبدأ التغليف (Encapsulation) والتوثيق التعليقي للدوال. أحسنت!'
    }
  },
  {
    id: 'HW-AI-01',
    courseId: 'CRS-AI-02',
    courseNameArabic: 'تطبيقات الذكاء الاصطناعي وهندسة الأوامر',
    titleArabic: 'تحدي صياغة الأوامر الهيكلية للنماذج اللغوية (JSON Schema Extraction)',
    descriptionArabic: 'بناء System Prompt قوي يستخرج بيانات الفواتير من النصوص غير المهيكلة ويعيدها بصيغة JSON متوافقة.',
    dueDate: '2026-09-02',
    deadlineTimestamp: Date.now() + 5 * 86400 * 1000,
    maxScore: 100,
    status: 'PENDING',
  }
];

export const MOCK_ATTENDANCE_RECORDS: AttendanceRecordItem[] = [
  {
    id: 'ATT-01',
    dateArabic: 'السبت 22 أغسطس 2026',
    courseNameArabic: 'أساسيات علوم الحاسب ولغة بايثون',
    lectureTitleArabic: 'المحاضرة 14: هياكل البيانات المتقدمة والقواميس',
    trainerNameArabic: 'د. محمد رمضان بخيت',
    roomNameArabic: 'معمل الحاسب 07',
    status: 'PRESENT',
    checkInTime: '04:55 م',
    notes: 'حضور مبكر وتسجيل عبر ماسح الكشك الذكي'
  },
  {
    id: 'ATT-02',
    dateArabic: 'الثلاثاء 18 أغسطس 2026',
    courseNameArabic: 'أساسيات علوم الحاسب ولغة بايثون',
    lectureTitleArabic: 'المحاضرة 13: التعامل مع الملفات واستثناءات النظام (Try/Except)',
    trainerNameArabic: 'د. محمد رمضان بخيت',
    roomNameArabic: 'معمل الحاسب 07',
    status: 'PRESENT',
    checkInTime: '05:02 م',
  },
  {
    id: 'ATT-03',
    dateArabic: 'الأربعاء 12 أغسطس 2026',
    courseNameArabic: 'تطبيقات الذكاء الاصطناعي',
    lectureTitleArabic: 'المحاضرة 05: نماذج التضمين اللغوي (Embeddings & Vectors)',
    trainerNameArabic: 'م. أحمد علاء',
    roomNameArabic: 'قاعة الابتكار 02',
    status: 'EXCUSED',
    checkInTime: '-',
    notes: 'تم قبول العذر الطبي الرسمي المرفق'
  },
  {
    id: 'ATT-04',
    dateArabic: 'السبت 08 أغسطس 2026',
    courseNameArabic: 'أساسيات علوم الحاسب ولغة بايثون',
    lectureTitleArabic: 'المحاضرة 10: مبادئ البرمجة كائنية التوجه (OOP)',
    trainerNameArabic: 'د. محمد رمضان بخيت',
    roomNameArabic: 'معمل الحاسب 07',
    status: 'LATE',
    checkInTime: '05:22 م',
    notes: 'تأخر 22 دقيقة بعلم المدرب'
  },
  {
    id: 'ATT-05',
    dateArabic: 'الأحد 02 أغسطس 2026',
    courseNameArabic: 'تطبيقات الذكاء الاصطناعي',
    lectureTitleArabic: 'المحاضرة 03: مقدمة في التعلم العميق والشبكات العصبية',
    trainerNameArabic: 'م. أحمد علاء',
    roomNameArabic: 'قاعة الابتكار 02',
    status: 'PRESENT',
    checkInTime: '06:28 م',
  }
];

export const MOCK_EXCUSES: ExcuseRequestItem[] = [
  {
    id: 'EXC-2026-08',
    courseNameArabic: 'تطبيقات الذكاء الاصطناعي',
    lectureDateArabic: 'الأربعاء 12 أغسطس 2026',
    reasonCategory: 'MEDICAL',
    reasonDetailsArabic: 'إجراء فحص طبي طارئ في المستشفى التخصصي يمنع الحضور المباشر.',
    attachmentFileName: 'تقرير_طبي_معتمد_مستشفى_الصفا.pdf',
    submittedAt: '2026-08-11 11:20 م',
    status: 'APPROVED',
    adminFeedbackArabic: 'تم قبول العذر ومراعاة نسبة الحضور وتسليم تسجيل المحاضرة للطالب.',
    reviewedByArabic: 'إدارة الشؤون الأكاديمية (أ. سامح)'
  },
  {
    id: 'EXC-2026-09',
    courseNameArabic: 'أساسيات علوم الحاسب ولغة بايثون',
    lectureDateArabic: 'السبت 29 أغسطس 2026',
    reasonCategory: 'OFFICIAL',
    reasonDetailsArabic: 'التزام باختبار جامعي فصلي في نفس توقيت المحاضرة.',
    attachmentFileName: 'جدول_امتحانات_الجامعة_الرسمي.pdf',
    submittedAt: '2026-08-27 02:15 م',
    status: 'PENDING',
    adminFeedbackArabic: 'الطلب قيد مراجعة مشرف المسار الأكاديمي'
  }
];

export const MOCK_FINANCIAL_STATEMENT = {
  totalCoursesFeeEgp: 3200,
  grantedDiscountsEgp: 400, // منحة التميز وتفوق
  netTotalEgp: 2800,
  totalPaidEgp: 2000,
  remainingBalanceEgp: 800,
  nextInstallmentDueDateArabic: '05 سبتمبر 2026',
  installments: [
    {
      id: 'INST-01',
      installmentNumber: 1,
      titleArabic: 'الدفعة الأولى (مقدم حجز الدورة وتأكيد التسجيل)',
      amountEgp: 1000,
      dueDateArabic: '01 يوليو 2026',
      status: 'PAID',
      paidAt: '2026-07-01',
      receiptNumber: 'REC-2026-0789',
      paymentMethod: 'نقداً بالخزينة'
    },
    {
      id: 'INST-02',
      installmentNumber: 2,
      titleArabic: 'القسط الثاني (منتصف المسار التدريبي)',
      amountEgp: 1000,
      dueDateArabic: '01 أغسطس 2026',
      status: 'PAID',
      paidAt: '2026-08-01',
      receiptNumber: 'REC-2026-1142',
      paymentMethod: 'فودافون كاش / إنستاباي'
    },
    {
      id: 'INST-03',
      installmentNumber: 3,
      titleArabic: 'القسط النهائي (المتبقي قبل إصدار الشهادة المعتمدة)',
      amountEgp: 800,
      dueDateArabic: '05 سبتمبر 2026',
      status: 'DUE',
      paymentMethod: 'في انتظار السداد'
    }
  ] as FinancialInstallmentItem[]
};

export const MOCK_OFFICIAL_RECEIPTS: OfficialPaymentReceipt[] = [
  {
    receiptNumber: 'REC-2026-1142',
    invoiceId: 'INV-NGH-8821',
    dateArabic: '01 أغسطس 2026',
    timeArabic: '04:15 مساءً',
    studentNameArabic: 'محمد أحمد فتحي',
    studentCode: 'A001',
    courseNameArabic: 'أساسيات علوم الحاسب ولغة بايثون المتقدمة',
    branchNameArabic: 'فرع النجاح الرئيسي - المقر الإداري',
    amountPaidEgp: 1000,
    remainingBalanceEgp: 800,
    paymentMethodArabic: 'تحويل إلكتروني فوري (InstaPay / Vodafone Cash)',
    treasuryOfficerArabic: 'كابتن / محمد السيد (أمين الخزينة)',
    notesArabic: 'سداد القسط الثاني لدورة بايثون A1. صالح وموثق إلكترونياً.',
    digitalSealHash: 'NAGAH-SEAL-88F9-2A41-C8E9'
  },
  {
    receiptNumber: 'REC-2026-0789',
    invoiceId: 'INV-NGH-7104',
    dateArabic: '01 يوليو 2026',
    timeArabic: '05:40 مساءً',
    studentNameArabic: 'محمد أحمد فتحي',
    studentCode: 'A001',
    courseNameArabic: 'أساسيات علوم الحاسب ولغة بايثون المتقدمة',
    branchNameArabic: 'فرع النجاح الرئيسي',
    amountPaidEgp: 1000,
    remainingBalanceEgp: 1800,
    paymentMethodArabic: 'نقداً بخزينة الفرع',
    treasuryOfficerArabic: 'أ / إبراهيم عبد الرحمن (المالية)',
    notesArabic: 'دفعة تأكيد التسجيل وحجز المقعد في المعمل.',
    digitalSealHash: 'NAGAH-SEAL-71A2-99B3-F104'
  }
];

export const MOCK_STUDENT_EXAMS: StudentExamItem[] = [
  {
    id: 'EXAM-PY-MID',
    courseId: 'CRS-PY-01',
    courseNameArabic: 'أساسيات علوم الحاسب ولغة بايثون المتقدمة',
    titleArabic: 'الاختبار النصفي الشامل (Midterm Exam) - بايثون والخوارزميات',
    descriptionArabic: 'اختبار تقييمي فوري يتضمن أسئلة اختيار من متعدد في الدوال، هياكل البيانات، ومفاهيم OOP الأساسية.',
    totalQuestions: 5,
    durationMinutes: 15,
    passingScorePercent: 70,
    maxScore: 100,
    status: 'AVAILABLE',
    questions: [
      {
        id: 1,
        questionArabic: 'ما هو الناتج الصحيح للتعليمة البرمجية: type([1, 2, 3]) في لغة بايثون؟',
        optionsArabic: ['<class "tuple">', '<class "list">', '<class "set">', '<class "dict">'],
        correctOptionIndex: 1,
        topicArabic: 'هياكل البيانات والأنواع (Data Structures)'
      },
      {
        id: 2,
        questionArabic: 'أي من الكلمات المحجوزة التالية تُستخدم لتعريف دالة (Function) في بايثون؟',
        optionsArabic: ['function', 'func', 'def', 'define'],
        correctOptionIndex: 2,
        topicArabic: 'الدوال والوظائف (Functions)'
      },
      {
        id: 3,
        questionArabic: 'ما وظيفة الكلمة المحجوزة "break" داخل حلقة التكرار (Loop)؟',
        optionsArabic: [
          'تخطي التكرار الحالي والانتقال للتالي',
          'إنهاء وإيقاف حلقة التكرار فوراً والخروج منها',
          'إعادة تشغيل الحلقة من البداية',
          'طباعة رسالة خطأ'
        ],
        correctOptionIndex: 1,
        topicArabic: 'حلقات التكرار والتحكم (Flow Control)'
      },
      {
        id: 4,
        questionArabic: 'في البرمجة الكائنية (OOP)، ما هو المعامل الافتراضي الذي يشير إلى الكائن نفسه داخل دوال الفئة؟',
        optionsArabic: ['this', 'self', 'me', 'object'],
        correctOptionIndex: 1,
        topicArabic: 'البرمجة كائنية التوجه (OOP)'
      },
      {
        id: 5,
        questionArabic: 'ما ناتج التعبير المنطقي التالي: (5 > 3) and (2 == 4 or not False) ؟',
        optionsArabic: ['True', 'False', 'None', 'SyntaxError'],
        correctOptionIndex: 0,
        topicArabic: 'العمليات المنطقية والشرطية (Boolean Logic)'
      }
    ]
  },
  {
    id: 'EXAM-ICDL-FINAL',
    courseId: 'CRS-ICDL-00',
    courseNameArabic: 'مهارات الحاسب الآلي المتقدمة وتطبيقات السحابية',
    titleArabic: 'الاختبار النهائي المعتمد لمهارات الحاسب وتطبيقات السحابة',
    descriptionArabic: 'الاختبار الشامل لنيل شهادة إتمام الدورة واجتياز المعايير الدولية.',
    totalQuestions: 20,
    durationMinutes: 45,
    passingScorePercent: 75,
    maxScore: 100,
    status: 'COMPLETED',
    score: 94,
    scorePercent: 94,
    gradeArabic: 'امتياز مع مرتبة الشرف (A+)',
    completedAt: '2026-06-28',
    strengthsArabic: ['إدارة الملفات وأمن المعلومات', 'جداول البيانات والصيغ المتقدمة Excel', 'التعاون السحابي'],
    improvementsArabic: ['قواعد البيانات وإعداد التقارير المعقدة Access'],
    questions: []
  }
];

export const MOCK_VERIFIED_CERTIFICATES: VerifiedCertificateItem[] = [
  {
    id: 'CERT-2026-0941',
    certificateCode: 'NGH-CERT-2026-0941',
    studentNameArabic: 'محمد أحمد فتحي',
    courseNameArabic: 'دورة مهارات الحاسب الآلي المتقدمة وتطبيقات السحابية (ICDL & Cloud Tools)',
    trackArabic: 'المسار التقني والتأهيل المهني',
    trainerNameArabic: 'أ. سامح عبد الفتاح',
    branchNameArabic: 'فرع مدينة بدر',
    issueDateArabic: '30 يونيو 2026',
    hoursCount: 36,
    gradeArabic: 'امتياز (94%)',
    verificationUrl: 'https://nagah-center.edu.eg/verify/NGH-CERT-2026-0941',
    qrPayload: 'https://nagah-center.edu.eg/verify/NGH-CERT-2026-0941?id=A001&auth=NGH88F9',
    digitalHash: 'SHA256:7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069'
  }
];

export const MOCK_LEADERBOARD: GamificationLeaderboardEntry[] = [
  {
    rank: 1,
    studentCode: 'A004',
    nameArabic: 'سارة خالد المنشاوي',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
    courseNameArabic: 'بايثون والذكاء الاصطناعي',
    xpPoints: 4120,
    streakDays: 24,
    badgesCount: 7
  },
  {
    rank: 2,
    studentCode: 'A001',
    nameArabic: 'محمد أحمد فتحي (أنت)',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
    courseNameArabic: 'بايثون والذكاء الاصطناعي',
    xpPoints: 3420,
    streakDays: 14,
    badgesCount: 5,
    isCurrentUser: true
  },
  {
    rank: 3,
    studentCode: 'A002',
    nameArabic: 'عمر ياسر الحسيني',
    avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&auto=format&fit=crop&q=80',
    courseNameArabic: 'بايثون والذكاء الاصطناعي',
    xpPoints: 3180,
    streakDays: 11,
    badgesCount: 4
  },
  {
    rank: 4,
    studentCode: 'A005',
    nameArabic: 'يوسف محمود الديب',
    avatarUrl: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=100&auto=format&fit=crop&q=80',
    courseNameArabic: 'تصميم واجهات المستخدم UI/UX',
    xpPoints: 2950,
    streakDays: 8,
    badgesCount: 4
  },
  {
    rank: 5,
    studentCode: 'A003',
    nameArabic: 'مريم علي عبد العال',
    avatarUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&auto=format&fit=crop&q=80',
    courseNameArabic: 'تطوير تطبيقات الويب React',
    xpPoints: 2790,
    streakDays: 9,
    badgesCount: 3
  }
];

export const MOCK_REWARDS_CATALOG: RewardCatalogItem[] = [
  {
    id: 'REW-01',
    titleArabic: 'قسيمة خصم 15% على أي دورة تدريبية قادمة',
    descriptionArabic: 'يمكن تطبيق هذا الخصم عند التسجيل في دورات المستوى المتقدم أو المسارات الجديدة.',
    category: 'DISCOUNT',
    costXp: 2000,
    iconName: 'Percent'
  },
  {
    id: 'REW-02',
    titleArabic: 'تذكرة حضور مجانية لورشة عمل الذكاء الاصطناعي التوليدي',
    descriptionArabic: 'ورشة عمل تطبيقية مكثفة لمدة يومين مع خبراء التكنولوجيا والصناعة.',
    category: 'WORKSHOP',
    costXp: 1500,
    iconName: 'Sparkles'
  },
  {
    id: 'REW-03',
    titleArabic: 'ترقية معمل الحاسب: حجز محطة عمل VIP مع شاشتين إضافيتين',
    descriptionArabic: 'صلاحية العمل في معمل الابتكار المتقدم لجلسات المشاريع التخرجية لمدة أسبوعين.',
    category: 'LAB_PRIVILEGE',
    costXp: 1200,
    iconName: 'Monitor'
  },
  {
    id: 'REW-04',
    titleArabic: 'طباعة شهادة فاخرة مغلفة وموثقة مع درع التميز الأكاديمي',
    descriptionArabic: 'طباعة تذكارية راقية باللون الذهبي لشهادة التخرج مع شعار المركز المائي البارز.',
    category: 'CERTIFICATE',
    costXp: 2500,
    iconName: 'Award'
  }
];

export const MOCK_PORTAL_NOTIFICATIONS: PortalNotificationItem[] = [
  {
    id: 'NOTIF-01',
    titleArabic: 'تم رصد وتصحيح واجب بايثون 03 بنجاح 🎉',
    bodyArabic: 'حصلت على درجة 96/100 مع ملاحظات مميزة من د. محمد رمضان واكتساب +200 XP.',
    timestampArabic: 'منذ ساعتين',
    category: 'GRADE',
    isRead: false,
    actionTab: 'COURSES'
  },
  {
    id: 'NOTIF-02',
    titleArabic: 'تنبيه المحاضرة القادمة ⏳',
    bodyArabic: 'معمل بايثون والتفكير المنطقي سيبدأ خلال ساعتين في معمل الحاسب 07.',
    timestampArabic: 'منذ 3 ساعات',
    category: 'SCHEDULE',
    isRead: false,
    actionTab: 'COURSES'
  },
  {
    id: 'NOTIF-03',
    titleArabic: 'مادة تعليمية جديدة متاحة للتحميل 📥',
    bodyArabic: 'تمت إضافة سلايدات معالجة البيانات وأمثلة Pandas إلى مستودع المادة.',
    timestampArabic: 'أمس',
    category: 'RESOURCE',
    isRead: true,
    actionTab: 'COURSES'
  },
  {
    id: 'NOTIF-04',
    titleArabic: 'تذكير موعد القسط القادم 💳',
    bodyArabic: 'القسط النهائي مستحق بتاريخ 05 سبتمبر 2026 بقيمة 800 ج.م.',
    timestampArabic: 'منذ 3 أيام',
    category: 'FINANCE',
    isRead: true,
    actionTab: 'FINANCIAL'
  }
];
