import { ExamQuestion } from '../types';
import { localizeSingleQuestion } from '../utils/bilingualExamTranslator';
import {
  SEC2_BACCALAUREATE_BANK,
  SEC2_LESSONS_META,
  buildSec2QuickReviewQuiz,
  getSec2LessonQuestions,
  getSec2UnitQuestions
} from './sec2BaccalaureateQuestionBank';
import {
  GRADE4_ICT_TERM1_BANK,
  getGrade4ExamQuestions,
  getGrade4QuestionBankItems,
  buildGrade4StandardizedModelExam
} from './grade4IctTerm1';
import {
  PREP1_ICT_TERM1_BANK,
  getPrep1ExamQuestions,
  getPrep1QuestionBankItems
} from './prep1IctTerm1';
import {
  GRADE5_ICT_BANK,
  GRADE6_ICT_BANK,
  PREP3_ICT_2027_BANK,
  getGrade5ExamQuestions,
  getGrade6ExamQuestions,
  getPrep3ExamQuestions,
  toQuestionBankItems
} from './grades56Prep3IctBank';
import {
  PREP2_ICT_TERM1_BANK,
  PREP2_ICT_TERM1_SUMMARIES,
  getPrep2ExamQuestions
} from './prep2IctTerm1';
import {
  SEC1_ICT_TERM1_BANK,
  SEC1_ICT_TERM1_SUMMARIES,
  getSec1ExamQuestions
} from './sec1IctTerm1';

export {
  SEC2_BACCALAUREATE_BANK,
  SEC2_LESSONS_META,
  buildSec2QuickReviewQuiz,
  getSec2LessonQuestions,
  getSec2UnitQuestions,
  GRADE4_ICT_TERM1_BANK,
  getGrade4ExamQuestions,
  getGrade4QuestionBankItems,
  buildGrade4StandardizedModelExam,
  PREP1_ICT_TERM1_BANK,
  getPrep1ExamQuestions,
  getPrep1QuestionBankItems,
  PREP2_ICT_TERM1_BANK,
  PREP2_ICT_TERM1_SUMMARIES,
  getPrep2ExamQuestions,
  GRADE5_ICT_BANK,
  GRADE6_ICT_BANK,
  PREP3_ICT_2027_BANK,
  getGrade5ExamQuestions,
  getGrade6ExamQuestions,
  getPrep3ExamQuestions,
  SEC1_ICT_TERM1_BANK,
  SEC1_ICT_TERM1_SUMMARIES,
  getSec1ExamQuestions,
  toQuestionBankItems
};

export interface ICTCurriculumPackage {
  id: string;
  grade: string;
  subjectName: string;
  language: 'ar' | 'en';
  topics: string[];
  questions: Omit<ExamQuestion, 'examId'>[];
}

export const ICT_CURRICULUM_DATA: ICTCurriculumPackage[] = [
  // ----------------------------------------------------
  // الصف السادس الابتدائي - عربي (منهج وزارة التربية والتعليم المصرية)
  // ----------------------------------------------------
  {
    id: 'ict-primary-6-ar',
    grade: 'الصف السادس الابتدائي',
    subjectName: 'تكنولوجيا المعلومات والاتصالات (ICT)',
    language: 'ar',
    topics: ['أجهزة الشبكات والاتصال', 'الذكاء الاصطناعي والتكنولوجيا المستقبلية', 'الأمن السيبراني والمصادقة', 'تصميم الويب بلغة HTML', 'جداول البيانات Excel'],
    questions: [
      {
        id: 'p6-q1',
        questionType: 'mcq',
        questionText: 'أي من أجهزة الشبكة التالية يقوم بإرسال البيانات إلى جهاز محدد فقط داخل الشبكة لتقليل الازدحام؟',
        options: ['المحول (Switch)', 'المودم (Modem)', 'الموجّه (Router)', 'كابل الإيثرنت (Ethernet)'],
        correctAnswer: 'المحول (Switch)',
        marks: 10,
        explanation: 'المحوّل (Switch) جهاز ذكي يرسل البيانات إلى الجهاز المحدد فقط بناءً على عنوانه، بخلاف الأجهزة التقليدية.'
      },
      {
        id: 'p6-q2',
        questionType: 'mcq',
        questionText: 'يربط جهاز ........... شبكة الكمبيوتر المحلية (LAN) بشبكة الإنترنت العالمية عبر مزود الخدمة (ISP).',
        options: ['المودم (Modem)', 'الشاشة (Monitor)', 'الطابعة (Printer)', 'الماسح الضوئي (Scanner)'],
        correctAnswer: 'المودم (Modem)',
        marks: 10,
        explanation: 'المودم يحول الإشارات من مزود خدمة الإنترنت إلى بيانات رقمية تفهمها أجهزة الكمبيوتر.'
      },
      {
        id: 'p6-q3',
        questionType: 'true_false',
        questionText: 'تتطلب المصادقة متعددة العوامل (MFA) طريقتين على الأقل لتأكيد هوية المستخدم وحماية حسابه من الاختراق.',
        options: ['صح', 'خطأ'],
        correctAnswer: 'صح',
        marks: 10,
        explanation: 'المصادقة متعددة العوامل (MFA) تجمع بين كلمة المرور ورمز يرسل للهاتف أو البصمة لتعزيز الأمان.'
      },
      {
        id: 'p6-q4',
        questionType: 'mcq',
        questionText: 'في لغة ترميز النص التشعبي (HTML)، ما هو الوسم المستخدم لإنشاء أكبر عنوان رئيسي في الصفحة؟',
        options: ['<h1>', '<p>', '<h6>', '<title>'],
        correctAnswer: '<h1>',
        marks: 10,
        explanation: 'الوسم <h1> يمثل العنوان الأكبر والأهم في صفحة الويب، بينما <h6> هو الأصغر.'
      },
      {
        id: 'p6-q5',
        questionType: 'mcq',
        questionText: 'في برنامج جداول البيانات Microsoft Excel، يجب أن تبدأ أي صيغة حسابية أو دالة بعلامة:',
        options: ['=', '+', '*', '#'],
        correctAnswer: '=',
        marks: 10,
        explanation: 'علامة يساوي (=) تخبر البرنامج بأن المدخل التالي هو معادلة حسابية وليس مجرد نص أو رقم عادي.'
      },
      {
        id: 'p6-q6',
        questionType: 'mcq',
        questionText: 'تقنية تُسقط مجسمات ومعلومات افتراضية على العالم الحقيقي الذي نراه أمامنا تسمى:',
        options: ['الواقع المعزز (AR)', 'الواقع الافتراضي (VR)', 'الذكاء الاصطناعي (AI)', 'الحوسبة السحابية'],
        correctAnswer: 'الواقع المعزز (AR)',
        marks: 10,
        explanation: 'الواقع المعزز (Augmented Reality) يدمج العالم الحقيقي مع العناصر الرقمية مثل كاميرا الهاتف.'
      },
      {
        id: 'p6-q7',
        questionType: 'true_false',
        questionText: 'تتيح الحوسبة السحابية (Cloud Computing) تخزين الملفات ومشاركتها والوصول إليها من أي مكان عبر الإنترنت.',
        options: ['صح', 'خطأ'],
        correctAnswer: 'صح',
        marks: 10,
        explanation: 'خدمات التخزين السحابي مثل OneDrive وGoogle Drive تتيح الوصول الآمن للملفات عبر أي جهاز.'
      },
      {
        id: 'p6-q8',
        questionType: 'short_answer',
        questionText: 'ما هو الوسم (Tag) المستخدم في لغة HTML لكتابة فقرة نصية عادية؟',
        options: [],
        correctAnswer: '<p>',
        marks: 10,
        explanation: 'وسم الفقرة النصية في HTML هو <p> اختصاراً لكلمة Paragraph.'
      },
      {
        id: 'p6-q9',
        questionType: 'mcq',
        questionText: 'لحماية حسابك وبياناتك الشخصية، يجب أن تتكون كلمة المرور القوية من:',
        options: ['8 خانات على الأقل تشمل حروفاً كبيرة وصغيرة وأرقاماً ورموزاً', 'اسمك وسنة ميلادك فقط', 'أرقام متسلسلة مثل 12345678', 'رقم الهاتف المحمول'],
        correctAnswer: '8 خانات على الأقل تشمل حروفاً كبيرة وصغيرة وأرقاماً ورموزاً',
        marks: 10,
        explanation: 'كلمات المرور المعقدة المتنوعة تصعّب من تخمينها أو اختراقها عبر برامج التخمين الآلي.'
      },
      {
        id: 'p6-q10',
        questionType: 'mcq',
        questionText: 'في برنامج Excel، تُستخدم الدالة SUM لحساب:',
        options: ['مجموع القيم في نطاق محدد', 'المتوسط الحسابي للقيم', 'أعلى قيمة في الجدول', 'عدد الخلايا الفارغة'],
        correctAnswer: 'مجموع القيم في نطاق محدد',
        marks: 10,
        explanation: 'دالة SUM هي الدالة القياسية لجمع الأرقام في مجموعة من الخلايا المحددة.'
      },
      {
        id: 'p6-q11',
        questionType: 'fill_blanks',
        questionText: 'يربط جهاز ........... الشبكة المحلية بالإنترنت عبر مزود الخدمة (ISP).',
        options: ['المودم', 'الراوتر', 'الواقع الافتراضي', 'OneDrive'],
        correctAnswer: 'المودم',
        keywords: ['مودم', 'المودم', 'modem'],
        marks: 10,
        explanation: 'المودم يحول إشارات مزود الخدمة إلى بيانات رقمية.'
      },
      {
        id: 'p6-q12',
        questionType: 'fill_blanks',
        questionText: 'يستخدم جهاز ........... لتوجيه البيانات وربط الشبكات المختلفة بالإنترنت.',
        options: ['المودم', 'الراوتر', 'الواقع الافتراضي', 'OneDrive'],
        correctAnswer: 'الراوتر',
        keywords: ['راوتر', 'الراوتر', 'router'],
        marks: 10,
        explanation: 'الراوتر يعمل كبوابة لربط الشبكة بالإنترنت.'
      },
      {
        id: 'p6-q13',
        questionType: 'fill_blanks',
        questionText: 'يضع ........... المستخدم داخل بيئة ثلاثية الأبعاد كاملة عبر نظارة خاصة.',
        options: ['المودم', 'الراوتر', 'الواقع الافتراضي', 'OneDrive'],
        correctAnswer: 'الواقع الافتراضي',
        keywords: ['الواقع الافتراضي', 'vr'],
        marks: 10,
        explanation: 'الواقع الافتراضي (VR) يحاكي عالماً رقمياً متكاملاً.'
      },
      {
        id: 'p6-q14',
        questionType: 'fill_blanks',
        questionText: 'تُعد خدمة ........... من مايكروسوفت أشهر تطبيقات التخزين السحابي لحفظ ومشاركة الملفات.',
        options: ['المودم', 'الراوتر', 'الواقع الافتراضي', 'OneDrive'],
        correctAnswer: 'OneDrive',
        keywords: ['onedrive', 'ون درايف'],
        marks: 10,
        explanation: 'تتيح خدمة OneDrive حفظ الملفات على السحابة والوصول إليها من أي مكان.'
      }
    ]
  },

  // ----------------------------------------------------
  // الصف السادس الابتدائي - لغات (ICT Grade 6 - Languages 2026/2027)
  // ----------------------------------------------------
  {
    id: 'ict-primary-6-en',
    grade: 'الصف السادس الابتدائي (لغات)',
    subjectName: 'ICT Grade 6 — Languages (Units 1 & 2 · 2026/2027)',
    language: 'en',
    topics: ['Computer Networks (Modem, Switch & Router)', 'Future Tech (AI, VR & AR)', 'Assistive Tech', 'Operating Systems & Linux', 'HTML Web Design', 'Cybersecurity & Cloud Storage'],
    questions: GRADE6_ICT_BANK.map(q => ({
      id: q.id,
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
    }))
  },

  // ----------------------------------------------------
  // الصف الخامس الابتدائي - لغات (ICT Grade 5 - Languages 2026/2027)
  // ----------------------------------------------------
  {
    id: 'ict-primary-5-en',
    grade: 'الصف الخامس الابتدائي (لغات)',
    subjectName: 'ICT Grade 5 — Languages (Units 1 & 2 · 2026/2027)',
    language: 'en',
    topics: ['Computer Accessories & Storage Units (Bit–TB)', 'LAN, Internet, Intranet & IoT', 'Smart Communication', 'Troubleshooting & File Management', 'Passwords, MFA & Copyright'],
    questions: GRADE5_ICT_BANK.map(q => ({
      id: q.id,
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
    }))
  },

  // ----------------------------------------------------
  // الصف الرابع والخامس الابتدائي - تكنولوجيا المعلومات والاتصالات
  // ----------------------------------------------------
  {
    id: 'ict-primary-4-5-ar',
    grade: 'الصف الرابع والخامس الابتدائي',
    subjectName: 'تكنولوجيا المعلومات والاتصالات - المبادئ والأساسيات',
    language: 'ar',
    topics: ['مكونات الكمبيوتر', 'وحدات الإدخال والإخراج', 'المستكشف النشط', 'العروض التقديمية PowerPoint', 'الأمان الرقمي والتنمر الإلكتروني'],
    questions: [
      {
        id: 'p45-q1',
        questionType: 'mcq',
        questionText: 'أي من الأجهزة التالية يُعد من وحدات إدخال البيانات إلى جهاز الكمبيوتر؟',
        options: ['لوحة المفاتيح (Keyboard)', 'الشاشة (Monitor)', 'الطابعة (Printer)', 'السماعات (Speakers)'],
        correctAnswer: 'لوحة المفاتيح (Keyboard)',
        marks: 10,
        explanation: 'لوحة المفاتيح تُستخدم لإدخال الحروف والأرقام والأوامر إلى جهاز الكمبيوتر.'
      },
      {
        id: 'p45-q2',
        questionType: 'mcq',
        questionText: 'الوحدة المسؤولة عن إخراج نتائج معالجة البيانات على الورق هي:',
        options: ['الطابعة (Printer)', 'الماسح الضوئي (Scanner)', 'الفأرة (Mouse)', 'الميكروفون (Microphone)'],
        correctAnswer: 'الطابعة (Printer)',
        marks: 10,
        explanation: 'الطابعة هي وحدة إخراج تقوم بطباعة النصوص والصور على الورق.'
      },
      {
        id: 'p45-q3',
        questionType: 'true_false',
        questionText: 'يُعتبر بنك المعرفة المصري (EKB) من المصادر الرقمية الموثوقة والآمنة للبحث عن المعلومات العلمية.',
        options: ['صح', 'خطأ'],
        correctAnswer: 'صح',
        marks: 10,
        explanation: 'بنك المعرفة المصري مكتبة رقمية وطنية موثوقة تقدم مراجع علمية معتمدة لجميع الطلاب والباحثين.'
      },
      {
        id: 'p45-q4',
        questionType: 'mcq',
        questionText: 'البرنامج المخصص لتصميم وإنشاء العروض التقديمية والشرائح التفاعلية هو:',
        options: ['Microsoft PowerPoint', 'Microsoft Excel', 'Notepad', 'Google Chrome'],
        correctAnswer: 'Microsoft PowerPoint',
        marks: 10,
        explanation: 'برنامج PowerPoint يُستخدم لإنشاء عروض تقديمية تتضمن نصوصاً وصوراً ومؤثرات حركية.'
      },
      {
        id: 'p45-q5',
        questionType: 'mcq',
        questionText: 'إذا تعرضت للتنمر أو المضايقة عبر الإنترنت، فإن التصرف الصحيح هو:',
        options: ['إخبار ولي الأمر أو المعلم وحظر الشخص المتنمر', 'الرد عليه بنفس الأسلوب', 'مشاركة بياناتك الشخصية معه', 'التزام الصمت وعدم إخبار أحد'],
        correctAnswer: 'إخبار ولي الأمر أو المعلم وحظر الشخص المتنمر',
        marks: 10,
        explanation: 'يجب دائماً استشارة الكبار الموثوقين وحظر الحساب المتنمر لحماية سلامتك النفسية والرقمية.'
      },
      {
        id: 'p45-q6',
        questionType: 'fill_blanks',
        questionText: 'تُقاس سعة التخزين الأساسية للحرف الواحد بوحدة ........... .',
        options: ['البايت', 'الإنترانت', 'Word', 'Excel'],
        correctAnswer: 'البايت',
        keywords: ['بايت', 'البايت', 'byte'],
        marks: 10,
        explanation: 'البايت الواحد يساوي 8 بت ويخزن حرفاً واحداً.'
      },
      {
        id: 'p45-q7',
        questionType: 'fill_blanks',
        questionText: 'تُستخدم شبكة ........... لمشاركة الملفات بأمان داخل مدرسة أو مؤسسة مغلقة.',
        options: ['البايت', 'الإنترانت', 'Word', 'Excel'],
        correctAnswer: 'الإنترانت',
        keywords: ['إنترانت', 'انترانت', 'الإنترانت', 'intranet'],
        marks: 10,
        explanation: 'الإنترانت شبكة خاصة مغلقة على أفراد مؤسسة محددة.'
      },
      {
        id: 'p45-q8',
        questionType: 'fill_blanks',
        questionText: 'يُستخدم برنامج ........... لكتابة التقارير والأبحاث الرسمية وتنسيق النصوص.',
        options: ['البايت', 'الإنترانت', 'Word', 'Excel'],
        correctAnswer: 'Word',
        keywords: ['word', 'وورد'],
        marks: 10,
        explanation: 'برنامج Microsoft Word مخصص لمعالجة الكلمات وكتابة التقارير.'
      },
      {
        id: 'p45-q9',
        questionType: 'fill_blanks',
        questionText: 'يُستخدم برنامج ........... لإنشاء الجداول الحسابية والرسوم البيانية.',
        options: ['البايت', 'الإنترانت', 'Word', 'Excel'],
        correctAnswer: 'Excel',
        keywords: ['excel', 'إكسل', 'اكسل'],
        marks: 10,
        explanation: 'برنامج Excel مخصص للجداول الحسابية والمعادلات والمخططات.'
      }
    ]
  },

  // ----------------------------------------------------
  // المرحلة الإعدادية - تكنولوجيا المعلومات والاتصالات
  // ----------------------------------------------------
  {
    id: 'ict-prep-ar',
    grade: 'المرحلة الإعدادية',
    subjectName: 'تكنولوجيا المعلومات والاتصالات - المفاهيم وقواعد البيانات',
    language: 'ar',
    topics: ['البرمجيات وقواعد البيانات', 'حل المشكلات وخرائط التدفق', 'الأمن السيبراني والجرائم الإلكترونية'],
    questions: [
      {
        id: 'prep-q1',
        questionType: 'mcq',
        questionText: 'التمثيل التخطيطي الذي يعتمد على أشكال هندسية قياسية لتوضيح خطوات حل مسألة محددة يُسمى:',
        options: ['خريطة التدفق (Flowchart)', 'قاعدة البيانات (Database)', 'الجدول الحسابي', 'الشفرة المصدرية'],
        correctAnswer: 'خريطة التدفق (Flowchart)',
        marks: 10,
        explanation: 'خرائط التدفق تمثل خطوات الخوارزمية بيانياً باستخدام أشكال هندسية متعارف عليها دولياً.'
      },
      {
        id: 'prep-q2',
        questionType: 'true_false',
        questionText: 'في خرائط التدفق، يُستخدم الشكل البيضاوي (Oval) للتعبير عن نقطة البداية أو النهاية (Start / End).',
        options: ['صح', 'خطأ'],
        correctAnswer: 'صح',
        marks: 10,
        explanation: 'الشكل البيضاوي يُعرف بالرمز الطرفي (Terminal) ويعبر عن بداية أو نهاية الخريطة.'
      },
      {
        id: 'prep-q3',
        questionType: 'mcq',
        questionText: 'أي البرمجيات التالية يُستخدم لإدارة وتنظيم قواعد البيانات العلائقية الضخمة؟',
        options: ['Microsoft Access / SQL', 'Paint الرسام', 'Calculator الآلة الحاسبة', 'VLC Media Player'],
        correctAnswer: 'Microsoft Access / SQL',
        marks: 10,
        explanation: 'أنظمة إدارة قواعد البيانات (DBMS) مثل Access و SQL متخصصة في حفظ واستعلام كميات ضخمة من البيانات المنظمة.'
      }
    ]
  },

  // ----------------------------------------------------
  // الصف الثاني الثانوي - بكالوريا لغات (Part One: Programming & AI 2026/2027)
  // ----------------------------------------------------
  {
    id: 'ict-sec2-baccalaureate-en',
    grade: 'الصف الثاني الثانوي (٢ بكالوريا - لغات)',
    subjectName: 'Programming and Artificial Intelligence — Part One (2026/2027 - 14 Lessons)',
    language: 'en',
    topics: [
      'Unit 1 (Lessons 1-1 to 1-4): IT & Society, How AI Works, AI in Daily Life, AI Ethics (pp. 4–32)',
      'Unit 2 (Lessons 2-1 to 2-3): Crypto & MFA, Network Security Design, Incident Response & Risk (pp. 33–54)',
      'Unit 3 (Lessons 3-1 to 3-3): Web App Structure, HTTP/HTTPS & APIs, Frontend Fundamentals (pp. 55–74)',
      'Unit 4 (Lessons 4-1 to 4-4): Media Types, UX & CRAP Design, Website Evaluation, Iterative PDCA & A/B Testing (pp. 75–101)'
    ],
    questions: SEC2_BACCALAUREATE_BANK.map(q => ({
      id: q.id,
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
    }))
  },

  // ----------------------------------------------------
  // الصف الرابع الابتدائي - لغات (ICT Grade 4 - Term 1 2026/2027)
  // ----------------------------------------------------
  {
    id: 'ict-primary-4-en',
    grade: 'الصف الرابع الابتدائي (لغات)',
    subjectName: 'ICT Grade 4 — Languages (Term 1 · Units 1 & 2)',
    language: 'en',
    topics: [
      'Unit 1: Scientific Exploration Tools (GPS/GPR/Magnetometer), Computer Devices & Components, OS, Assistive Tech, Troubleshooting, Data & Bar Graphs',
      'Unit 2: Protection from Internet Risks, Ethical Use of ICT, Internet Search Operations, Entities Solving Internet Problems, Digital Safety & Applied Project'
    ],
    questions: GRADE4_ICT_TERM1_BANK.map(q => ({
      id: q.id,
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
    }))
  },

  // ----------------------------------------------------
  // الصف الأول الإعدادي - لغات (ICT Prep 1 - Term 1 Final Review)
  // ----------------------------------------------------
  {
    id: 'ict-prep1-en',
    grade: 'الصف الأول الإعدادي (لغات)',
    subjectName: 'ICT First Preparatory — Final Review (Lessons 1–10)',
    language: 'en',
    topics: [
      'Lessons 1–4: Green Technology, Digital Transformation, Operating Systems, Software & Peripherals',
      'Lessons 5–10: Email, Cloud Computing, Google Meet, MS Access Database Design, Forms & Queries, Digital Project'
    ],
    questions: PREP1_ICT_TERM1_BANK.map(q => ({
      id: q.id,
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
    }))
  },

  // ----------------------------------------------------
  // الصف الثالث الإعدادي - لغات (Prep 3 ICT & AI 2026/2027)
  // ----------------------------------------------------
  {
    id: 'ict-prep3-en',
    grade: 'الصف الثالث الإعدادي (لغات)',
    subjectName: 'ICT Prep 3 — AI, Computational Thinking & Python (2026/2027)',
    language: 'en',
    topics: [
      'Unit 1: Computational Thinking, AI Algorithms, Python Strings & Lists, Functions, Error Handling (try/except)',
      'Unit 2: AI Prediction Models (Classification/Regression) & Intellectual Property / Deepfakes'
    ],
    questions: PREP3_ICT_2027_BANK.map(q => ({
      id: q.id,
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
    }))
  }
];

export function getCurriculumExamQuestions(
  grade?: string,
  language: 'ar' | 'en' = 'ar',
  examId: string = 'exam-demo',
  opts?: { lessonId?: string; unitNumber?: number; questionCount?: number }
): ExamQuestion[] {
  const gLower = (grade || '').toLowerCase();
  let targetPkg = ICT_CURRICULUM_DATA.find(pkg => {
    if (
      gLower.includes('ثاني ثانوي') ||
      gLower.includes('تاني ثانوي') ||
      gLower.includes('بكالوريا') ||
      gLower.includes('بكلوريا') ||
      gLower.includes('sec2') ||
      gLower.includes('sec 2') ||
      gLower.includes('ict-s2') ||
      gLower.includes('s2') ||
      gLower.includes('2nd year') ||
      gLower.includes('grade 11')
    ) {
      return pkg.id === 'ict-sec2-baccalaureate-en';
    }
    if (
      gLower.includes('ثالث إعدادي') ||
      gLower.includes('ثالث اعدادي') ||
      gLower.includes('تالتة إعدادي') ||
      gLower.includes('تالته اعدادي') ||
      gLower.includes('prep 3') ||
      gLower.includes('prep3') ||
      gLower.includes('ict-p3') ||
      gLower.includes('ict p3') ||
      gLower.includes('p3')
    ) {
      return pkg.id === 'ict-prep3-en';
    }
    if (
      gLower.includes('أول إعدادي') ||
      gLower.includes('اول اعدادي') ||
      gLower.includes('prep 1') ||
      gLower.includes('prep1') ||
      gLower.includes('ictp1') ||
      gLower.includes('ict-p1') ||
      gLower.includes('p1') ||
      gLower.includes('أولى إعدادي') ||
      gLower.includes('اولى اعدادي')
    ) {
      return pkg.id === 'ict-prep1-en';
    }
    if (
      gLower.includes('رابع') ||
      gLower.includes('grade 4') ||
      gLower.includes('primary 4') ||
      gLower.includes('ict4') ||
      gLower.includes('p4')
    ) {
      return pkg.id === 'ict-primary-4-en';
    }
    if (
      gLower.includes('خامس') ||
      gLower.includes('grade 5') ||
      gLower.includes('primary 5') ||
      gLower.includes('ict5') ||
      gLower.includes('ict 5') ||
      gLower.includes('p5')
    ) {
      return pkg.id === 'ict-primary-5-en';
    }
    if (
      gLower.includes('سادس') ||
      gLower.includes('grade 6') ||
      gLower.includes('primary 6') ||
      gLower.includes('ict6') ||
      gLower.includes('ict 6') ||
      gLower.includes('p6')
    ) {
      return language === 'ar' && !gLower.includes('لغات') && !gLower.includes('ict')
        ? pkg.id === 'ict-primary-6-ar'
        : pkg.id === 'ict-primary-6-en';
    }
    if (language === 'en') return pkg.language === 'en' && pkg.id === 'ict-primary-6-en';
    if (grade && (grade.includes('إعدادي') || grade.includes('اعدادي'))) return pkg.id === 'ict-prep-ar';
    return pkg.id === 'ict-primary-6-ar';
  });

  if (!targetPkg) {
    targetPkg = ICT_CURRICULUM_DATA[0];
  }

  if (targetPkg.id === 'ict-primary-4-en') {
    return getGrade4ExamQuestions(examId, opts?.unitNumber, opts?.questionCount || 16);
  }
  if (targetPkg.id === 'ict-primary-5-en') {
    const baseG5 = getGrade5ExamQuestions(examId, opts?.questionCount || 17, opts?.lessonId);
    return language === 'ar' ? baseG5.map(q => localizeSingleQuestion(q, 'ar')) : baseG5;
  }
  if (targetPkg.id === 'ict-primary-6-en') {
    return getGrade6ExamQuestions(examId, opts?.questionCount || 16, opts?.lessonId);
  }
  if (targetPkg.id === 'ict-prep1-en') {
    return getPrep1ExamQuestions(examId, opts?.questionCount || 16);
  }
  if (targetPkg.id === 'ict-prep3-en') {
    return getPrep3ExamQuestions(examId, opts?.questionCount || 15, opts?.lessonId);
  }

  if (targetPkg.id === 'ict-sec2-baccalaureate-en') {
    if (opts?.lessonId && opts.lessonId !== 'all') {
      return getSec2LessonQuestions(opts.lessonId, examId);
    }
    if (opts?.unitNumber && opts.unitNumber > 0 && !opts?.questionCount) {
      return buildSec2QuickReviewQuiz({ unitNumber: opts.unitNumber, questionCount: 10, examId });
    }
    return buildSec2QuickReviewQuiz({
      lessonId: opts?.lessonId,
      unitNumber: opts?.unitNumber,
      questionCount: opts?.questionCount || 10,
      examId
    });
  }

  return targetPkg.questions.map((q, idx) => ({
    ...q,
    id: `q-${examId}-${idx + 1}`,
    examId
  }));
}
