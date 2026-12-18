/**
 * NAGAH MS - Official Ministry of Education (MOE) Curricula Registry
 * Updated for Academic Years 2025/2026/2027
 * Covers ICT, Computer Science & AI for Primary (4, 5, 6), Preparatory (1, 2, 3) and Secondary (1)
 */

export interface LessonItem {
  id: string;
  lessonNumber: number;
  titleAr: string;
  titleEn: string;
  conceptAr?: string;
  pages?: string;
  keyTerms?: string[];
  summaryEn?: string;
  unitNumber: number;
  unitTitleAr: string;
  unitTitleEn: string;
  term: 1 | 2;
}

export interface UnitItem {
  unitNumber: number;
  unitTitleAr: string;
  unitTitleEn: string;
  pages?: string;
  term: 1 | 2;
  lessons: LessonItem[];
}

export interface GradeCurriculum {
  gradeKey: 'grade4' | 'grade5' | 'grade6' | 'prep1' | 'prep2' | 'prep3' | 'sec1' | 'sec2';
  gradeCodePrefix: string; // 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'
  gradeNameAr: string;
  gradeNameEn: string;
  stageAr: string;
  subjectNameAr: string;
  subjectNameEn: string;
  officialBookUrl?: string;
  officialBookTitle?: string;
  officialBookTitleEn?: string;
  terms: {
    term1: {
      units: UnitItem[];
    };
    term2: {
      units: UnitItem[];
    };
  };
}

export const MOE_CURRICULA: Record<string, GradeCurriculum> = {
  // -------------------------------------------------------------
  // GRADE 4 - الصف الرابع الابتدائي (رمز الكود A)
  // -------------------------------------------------------------
  grade4: {
    gradeKey: 'grade4',
    gradeCodePrefix: 'A',
    gradeNameAr: 'الصف الرابع الابتدائي',
    gradeNameEn: 'Grade 4 (Primary 4)',
    stageAr: 'المرحلة الابتدائية',
    subjectNameAr: 'تكنولوجيا المعلومات والاتصالات (ICT)',
    subjectNameEn: 'Information and Communications Technology (ICT)',
    terms: {
      term1: {
        units: [
          {
            unitNumber: 1,
            unitTitleAr: 'الوحدة الأولى: دور تكنولوجيا المعلومات في حياتنا',
            unitTitleEn: 'Unit 1: The Role of ICT in Our Lives',
            term: 1,
            lessons: [
              { id: 'g4_t1_u1_l1', lessonNumber: 1, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 1: المستكشف النشط (ألبرت لين)', titleEn: 'Lesson 1: Explorer in Action (Albert Lin)' },
              { id: 'g4_t1_u1_l2', lessonNumber: 2, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 2: التكنولوجيا وتطورها التاريخي', titleEn: 'Lesson 2: Technology & Historical Evolution' },
              { id: 'g4_t1_u1_l3', lessonNumber: 3, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 3: مكونات جهاز الكمبيوتر', titleEn: 'Lesson 3: Computer Components' },
              { id: 'g4_t1_u1_l4', lessonNumber: 4, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 4: البرمجيات وأنظمة التشغيل', titleEn: 'Lesson 4: Software & Operating Systems' },
              { id: 'g4_t1_u1_l5', lessonNumber: 5, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 5: جمع البيانات وتحليلها والتعبير عنها برسم بياني', titleEn: 'Lesson 5: Collecting, Analyzing Data & Graphs' },
              { id: 'g4_t1_u1_l6', lessonNumber: 6, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 6: مشكلات شائعة لتكنولوجيا المعلومات والحلول', titleEn: 'Lesson 6: Common ICT Problems & Solutions' },
              { id: 'g4_t1_u1_l7', lessonNumber: 7, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 7: تكنولوجيا المعلومات والاتصالات وخطة جمع البيانات', titleEn: 'Lesson 7: ICT Data Collection Plans' },
              { id: 'g4_t1_u1_l8', lessonNumber: 8, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 8: إعداد التقارير لنتائج الأبحاث', titleEn: 'Lesson 8: Reporting Research Findings' }
            ]
          },
          {
            unitNumber: 2,
            unitTitleAr: 'الوحدة الثانية: احتياطات السلامة الرقمية وحماية البيانات',
            unitTitleEn: 'Unit 2: Digital Safety & Security',
            term: 1,
            lessons: [
              { id: 'g4_t1_u2_l1', lessonNumber: 1, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 1: المستكشف النشط (أنيكا إيه)', titleEn: 'Lesson 1: Explorer in Action (Anika Ih)' },
              { id: 'g4_t1_u2_l2', lessonNumber: 2, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 2: المخاطر المرتبطة بشبكة الإنترنت ووسائل الأمان', titleEn: 'Lesson 2: Internet Risks & Safe Communication' },
              { id: 'g4_t1_u2_l3', lessonNumber: 3, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 3: استخدام أدوات تكنولوجيا المعلومات بطريقة صحيحة وأخلاقية', titleEn: 'Lesson 3: Using ICT Tools Ethically' },
              { id: 'g4_t1_u2_l4', lessonNumber: 4, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 4: كيفية البحث على شبكة الإنترنت وتدقيق المعلومات', titleEn: 'Lesson 4: Effective Internet Search' },
              { id: 'g4_t1_u2_l5', lessonNumber: 5, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 5: كيفية التأكد من صدق وصحة المعلومات', titleEn: 'Lesson 5: Verifying Online Information' },
              { id: 'g4_t1_u2_l6', lessonNumber: 6, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 6: أصحاب الحسابات على الإنترنت وتجنب الاحتيال', titleEn: 'Lesson 6: Online Identity & Phishing' },
              { id: 'g4_t1_u2_l7', lessonNumber: 7, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 7: خطة شخصية للأمان الرقمي', titleEn: 'Lesson 7: Personal Digital Security Plan' },
              { id: 'g4_t1_u2_l8', lessonNumber: 8, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 8: تطبيق عملي: مشروع العرض التقديمي النهائي', titleEn: 'Lesson 8: Final Presentation Project' }
            ]
          }
        ]
      },
      term2: {
        units: [
          {
            unitNumber: 3,
            unitTitleAr: 'الوحدة الثالثة: المواطنة الرقمية والاتصال عبر الإنترنت',
            unitTitleEn: 'Unit 3: Digital Citizenship & Online Communication',
            term: 2,
            lessons: [
              { id: 'g4_t2_u3_l1', lessonNumber: 1, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 1: المستكشف النشط (وليام تاينر)', titleEn: 'Lesson 1: Explorer in Action (William Tyner)' },
              { id: 'g4_t2_u3_l2', lessonNumber: 2, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 2: المواطنة الرقمية وحقوق وواجبات المواطن الرقمي', titleEn: 'Lesson 2: Digital Citizenship Rights & Duties' },
              { id: 'g4_t2_u3_l3', lessonNumber: 3, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 3: الآثار الإيجابية لتكنولوجيا المعلومات في حياتنا', titleEn: 'Lesson 3: Positive Impacts of ICT' },
              { id: 'g4_t2_u3_l4', lessonNumber: 4, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 4: أدوات التواصل المتزامن وغير المتزامن', titleEn: 'Lesson 4: Synchronous vs Asynchronous Communication' },
              { id: 'g4_t2_u3_l5', lessonNumber: 5, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 5: استخدام بيئات التعلم الرقمية وبنك المعرفة المصري EKB', titleEn: 'Lesson 5: Digital Learning Environments & EKB' },
              { id: 'g4_t2_u3_l6', lessonNumber: 6, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 6: التخطيط لبحث رقمي موثوق', titleEn: 'Lesson 6: Planning Digital Research' }
            ]
          },
          {
            unitNumber: 4,
            unitTitleAr: 'الوحدة الرابعة: مشروعات برمجية وتطبيقات رقمية',
            unitTitleEn: 'Unit 4: Digital Software & Projects',
            term: 2,
            lessons: [
              { id: 'g4_t2_u4_l1', lessonNumber: 1, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 1: المستكشف النشط (غوتام شاه)', titleEn: 'Lesson 1: Explorer in Action (Gautam Shah)' },
              { id: 'g4_t2_u4_l2', lessonNumber: 2, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 2: مهارات حل المشكلات والتفكير الخوارزمي', titleEn: 'Lesson 2: Problem Solving & Algorithmic Thinking' },
              { id: 'g4_t2_u4_l3', lessonNumber: 3, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 3: تقديم وتنسيق المعلومات بطريقة جذابة', titleEn: 'Lesson 3: Presenting Information Graphically' },
              { id: 'g4_t2_u4_l4', lessonNumber: 4, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 4: مقدمة إلى البرمجة والأوامر الرقمية (Scratch / Code.org)', titleEn: 'Lesson 4: Introduction to Coding Blocks' },
              { id: 'g4_t2_u4_l5', lessonNumber: 5, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 5: تصميم ملصق إعلاني وعرض تقديمي تفاعلي', titleEn: 'Lesson 5: Designing Digital Posters & Slides' },
              { id: 'g4_t2_u4_l6', lessonNumber: 6, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 6: المشروع النهائي التكاملي', titleEn: 'Lesson 6: Final Integrated Capstone Project' }
            ]
          }
        ]
      }
    }
  },

  // -------------------------------------------------------------
  // GRADE 5 - الصف الخامس الابتدائي (رمز الكود B)
  // -------------------------------------------------------------
  grade5: {
    gradeKey: 'grade5',
    gradeCodePrefix: 'B',
    gradeNameAr: 'الصف الخامس الابتدائي',
    gradeNameEn: 'Grade 5 (Primary 5)',
    stageAr: 'المرحلة الابتدائية',
    subjectNameAr: 'تكنولوجيا المعلومات والاتصالات (ICT)',
    subjectNameEn: 'Information and Communications Technology (ICT)',
    terms: {
      term1: {
        units: [
          {
            unitNumber: 1,
            unitTitleAr: 'الوحدة الأولى: دور تكنولوجيا المعلومات في حياتنا اليومية',
            unitTitleEn: 'Unit 1: ICT in Daily Life',
            term: 1,
            lessons: [
              { id: 'g5_t1_u1_l1', lessonNumber: 1, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 1: المستكشف النشط (فريد هيبرت)', titleEn: 'Lesson 1: Explorer in Action (Fred Hiebert)' },
              { id: 'g5_t1_u1_l2', lessonNumber: 2, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 2: الأدوات والملحقات الرقمية (الأقراص الصلبة، الفلاشة، كابل الإيثرنت)', titleEn: 'Lesson 2: Digital Devices & Accessories' },
              { id: 'g5_t1_u1_l3', lessonNumber: 3, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 3: الشبكات ومفاهيم الإنترنت والإنترانت (Internet & Intranet)', titleEn: 'Lesson 3: Computer Networks & Intranet' },
              { id: 'g5_t1_u1_l4', lessonNumber: 4, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 4: أدوات التواصل الرقمي والعمل الجماعي', titleEn: 'Lesson 4: Digital Collaboration Tools' },
              { id: 'g5_t1_u1_l5', lessonNumber: 5, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 5: إدارة الملفات والمجلدات وتنظيم البيانات', titleEn: 'Lesson 5: Digital File Management' },
              { id: 'g5_t1_u1_l6', lessonNumber: 6, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 6: استراتيجيات البحث عن المعلومات وحل المشكلات', titleEn: 'Lesson 6: Information Search Strategies' },
              { id: 'g5_t1_u1_l7', lessonNumber: 7, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 7: تجميع وتنظيم البيانات باستخدام جداول Excel', titleEn: 'Lesson 7: Data Organization with Excel' },
              { id: 'g5_t1_u1_l8', lessonNumber: 8, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 8: إعداد ومشاركة التقارير الرقمية', titleEn: 'Lesson 8: Sharing Digital Reports' }
            ]
          },
          {
            unitNumber: 2,
            unitTitleAr: 'الوحدة الثانية: احتياطات الأمن الرقمي والسلامة السيبرانية',
            unitTitleEn: 'Unit 2: Digital Security & Cybersecurity',
            term: 1,
            lessons: [
              { id: 'g5_t1_u2_l1', lessonNumber: 1, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 1: المستكشف النشط (جينجر روجرز)', titleEn: 'Lesson 1: Explorer in Action (Ginger Rogers)' },
              { id: 'g5_t1_u2_l2', lessonNumber: 2, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 2: حماية أنفسنا ومعلوماتنا وكلمات المرور القوية', titleEn: 'Lesson 2: Protecting Personal Data & Passwords' },
              { id: 'g5_t1_u2_l3', lessonNumber: 3, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 3: سرقة الهوية ومحاولات التصيد الاحتيالي (Phishing & Smishing)', titleEn: 'Lesson 3: Identity Theft & Phishing' },
              { id: 'g5_t1_u2_l4', lessonNumber: 4, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 4: كيفية التعامل مع المواقع والمصادر الإلكترونية المشبوهة', titleEn: 'Lesson 4: Dealing with Scam Websites' },
              { id: 'g5_t1_u2_l5', lessonNumber: 5, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 5: حقوق الملكية الفكرية وقوانين النشر الرقمي', titleEn: 'Lesson 5: Intellectual Property & Copyright' },
              { id: 'g5_t1_u2_l6', lessonNumber: 6, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 6: استخدام المصادر الرقمية والتوثيق الأكاديمي', titleEn: 'Lesson 6: Using Digital Sources & Documentation' },
              { id: 'g5_t1_u2_l7', lessonNumber: 7, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 7: عمليات البحث المتقدمة وتصفية النتائج', titleEn: 'Lesson 7: Advanced Online Search' },
              { id: 'g5_t1_u2_l8', lessonNumber: 8, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 8: توثيق المعلومات وعرض نتائج البحث', titleEn: 'Lesson 8: Documenting & Presenting Research' }
            ]
          }
        ]
      },
      term2: {
        units: [
          {
            unitNumber: 3,
            unitTitleAr: 'الوحدة الثالثة: المواطنة الرقمية والتجارة الإلكترونية',
            unitTitleEn: 'Unit 3: Digital Citizenship & E-Commerce',
            term: 2,
            lessons: [
              { id: 'g5_t2_u3_l1', lessonNumber: 1, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 1: المستكشف النشط (بيكن هيدجز)', titleEn: 'Lesson 1: Explorer in Action (Beckin Hedges)' },
              { id: 'g5_t2_u3_l2', lessonNumber: 2, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 2: المواطنة الرقمية والمسؤولية الاجتماعية', titleEn: 'Lesson 2: Digital Citizenship & Social Responsibility' },
              { id: 'g5_t2_u3_l3', lessonNumber: 3, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 3: التواصل الفعال عبر الإنترنت وآداب الحوار الرقمي', titleEn: 'Lesson 3: Effective Online Communication' },
              { id: 'g5_t2_u3_l4', lessonNumber: 4, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 4: المواقع التجارية وغير التجارية والمراجعات الرقمية', titleEn: 'Lesson 4: Commercial vs Non-Commercial Sites' },
              { id: 'g5_t2_u3_l5', lessonNumber: 5, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 5: خدمات وحماية المستهلك الرقمي', titleEn: 'Lesson 5: Digital Consumer Rights' },
              { id: 'g5_t2_u3_l6', lessonNumber: 6, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 6: إنشاء صفحة ويب بسيطة باستخدام لغة HTML', titleEn: 'Lesson 6: Simple Webpage with HTML' }
            ]
          },
          {
            unitNumber: 4,
            unitTitleAr: 'الوحدة الرابعة: مشروعات برمجية وخوارزميات تفاعلية',
            unitTitleEn: 'Unit 4: Coding & Algorithmic Projects',
            term: 2,
            lessons: [
              { id: 'g5_t2_u4_l1', lessonNumber: 1, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 1: المستكشف النشط (د. دييغو بونس)', titleEn: 'Lesson 1: Explorer in Action (Dr. Diego Ponce)' },
              { id: 'g5_t2_u4_l2', lessonNumber: 2, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 2: جمع البيانات وتنسيقها وعرضها برمجياً', titleEn: 'Lesson 2: Data Collection & Algorithmic Formatting' },
              { id: 'g5_t2_u4_l3', lessonNumber: 3, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 3: مقدمة إلى الخوارزميات والمنطق البرمجي', titleEn: 'Lesson 3: Introduction to Algorithms' },
              { id: 'g5_t2_u4_l4', lessonNumber: 4, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 4: برمجة الألعاب والمشاريع ببرنامج Scratch', titleEn: 'Lesson 4: Game Programming with Scratch' },
              { id: 'g5_t2_u4_l5', lessonNumber: 5, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 5: أدوات معالجة النصوص المتقدمة والعروض التفاعلية', titleEn: 'Lesson 5: Advanced Presentation Tools' },
              { id: 'g5_t2_u4_l6', lessonNumber: 6, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 6: المشروع التعاوني البرمجي النهائي', titleEn: 'Lesson 6: Final Collaborative Coding Project' }
            ]
          }
        ]
      }
    }
  },

  // -------------------------------------------------------------
  // GRADE 6 - الصف السادس الابتدائي (رمز الكود C)
  // -------------------------------------------------------------
  grade6: {
    gradeKey: 'grade6',
    gradeCodePrefix: 'C',
    gradeNameAr: 'الصف السادس الابتدائي',
    gradeNameEn: 'Grade 6 (Primary 6)',
    stageAr: 'المرحلة الابتدائية',
    subjectNameAr: 'تكنولوجيا المعلومات والاتصالات (ICT)',
    subjectNameEn: 'Information and Communications Technology (ICT)',
    terms: {
      term1: {
        units: [
          {
            unitNumber: 1,
            unitTitleAr: 'الوحدة الأولى: شبكات الحاسوب وأدوات الذكاء الاصطناعي',
            unitTitleEn: 'Unit 1: Computer Networks & AI Tools',
            term: 1,
            lessons: [
              { id: 'g6_t1_u1_l1', lessonNumber: 1, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 1: المستكشف النشط (كارتيك ساو هني)', titleEn: 'Lesson 1: Explorer in Action (Kartik Sawhney)' },
              { id: 'g6_t1_u1_l2', lessonNumber: 2, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 2: تصميم وتوصيل شبكات الحاسوب (Modem, Switch, Router, Hub)', titleEn: 'Lesson 2: Computer Network Devices & Setup' },
              { id: 'g6_t1_u1_l3', lessonNumber: 3, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 3: التكنولوجيا المساعدة والتقنيات الحديثة لدمج ذوي الهمم', titleEn: 'Lesson 3: Assistive Technologies & Innovation' },
              { id: 'g6_t1_u1_l4', lessonNumber: 4, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 4: تطبيقات الذكاء الاصطناعي (AI) والواقع الافتراضي (VR) والمعزز (AR)', titleEn: 'Lesson 4: AI, Virtual Reality & Augmented Reality' },
              { id: 'g6_t1_u1_l5', lessonNumber: 5, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 5: مهارات البحث المتقدمة وتدقيق المحتوى الرقمي', titleEn: 'Lesson 5: Advanced Search & Fact-Checking' },
              { id: 'g6_t1_u1_l6', lessonNumber: 6, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 6: الأجهزة المحمولة وأنظمة التشغيل الذكية (Android, iOS)', titleEn: 'Lesson 6: Mobile Devices & Mobile Operating Systems' },
              { id: 'g6_t1_u1_l7', lessonNumber: 7, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 7: أنظمة التشغيل للحواسيب (Windows, macOS, Linux)', titleEn: 'Lesson 7: Desktop Operating Systems' },
              { id: 'g6_t1_u1_l8', lessonNumber: 8, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 8: تصميم وبرمجة صفحات الويب بلغة HTML', titleEn: 'Lesson 8: Designing Webpages with HTML' }
            ]
          },
          {
            unitNumber: 2,
            unitTitleAr: 'الوحدة الثانية: احتياطات الأمان السيبراني والأمن الرقمي',
            unitTitleEn: 'Unit 2: Cybersecurity & Digital Safety',
            term: 1,
            lessons: [
              { id: 'g6_t1_u2_l1', lessonNumber: 1, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 1: المستكشف النشط (ميريديث هويت)', titleEn: 'Lesson 1: Explorer in Action (Meredith Hoyt)' },
              { id: 'g6_t1_u2_l2', lessonNumber: 2, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 2: التهديدات السيبرانية وأنواع الفيروسات والبرمجيات الخبيثة (Malware)', titleEn: 'Lesson 2: Cyber Threats & Malware Types' },
              { id: 'g6_t1_u2_l3', lessonNumber: 3, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 3: أمن البيانات وطرق المصادقة متعددة العوامل (MFA / 2FA)', titleEn: 'Lesson 3: Multi-Factor Authentication & Data Protection' },
              { id: 'g6_t1_u2_l4', lessonNumber: 4, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 4: الأمن السيبراني وحماية الأجهزة الشخصية وشبكات الواي فاي', titleEn: 'Lesson 4: Device & Wi-Fi Cybersecurity' },
              { id: 'g6_t1_u2_l5', lessonNumber: 5, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 5: حقوق النشر الرقمية ورخص المشاع الإبداعي (Creative Commons)', titleEn: 'Lesson 5: Digital Copyright & Creative Commons' },
              { id: 'g6_t1_u2_l6', lessonNumber: 6, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 6: أدوات حماية الخصوصية الرقمية وإدارة الهوية', titleEn: 'Lesson 6: Privacy Protection & Digital Identity' },
              { id: 'g6_t1_u2_l7', lessonNumber: 7, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 7: البحث الأكاديمي الموثوق وقواعد البيانات الرقمية', titleEn: 'Lesson 7: Academic Databases & Trusted Search' },
              { id: 'g6_t1_u2_l8', lessonNumber: 8, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 8: العرض التقديمي النهائي وإدارة المشاريع الرقمية', titleEn: 'Lesson 8: Final Project Presentation & Management' }
            ]
          }
        ]
      },
      term2: {
        units: [
          {
            unitNumber: 3,
            unitTitleAr: 'الوحدة الثالثة: البرمجة والتطوير الرقمي والذكاء الاصطناعي التوليدي',
            unitTitleEn: 'Unit 3: Coding & Generative AI',
            term: 2,
            lessons: [
              { id: 'g6_t2_u3_l1', lessonNumber: 1, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 1: المستكشف النشط (كيني كوان)', titleEn: 'Lesson 1: Explorer in Action (Kenny Kwan)' },
              { id: 'g6_t2_u3_l2', lessonNumber: 2, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 2: لغات البرمجة وبناء وتنسيق المواقع (HTML & CSS)', titleEn: 'Lesson 2: Web Programming with HTML & CSS' },
              { id: 'g6_t2_u3_l3', lessonNumber: 3, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 3: البرمجة الخوارزمية وحل المشكلات المعقدة', titleEn: 'Lesson 3: Algorithmic Coding & Problem Solving' },
              { id: 'g6_t2_u3_l4', lessonNumber: 4, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 4: الذكاء الاصطناعي التوليدي وتطبيقاته التعليمية', titleEn: 'Lesson 4: Generative AI in Learning & Ethics' },
              { id: 'g6_t2_u3_l5', lessonNumber: 5, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 5: إنتاج الوسائط المتعددة والمحتوى الرقمي التفاعلي', titleEn: 'Lesson 5: Interactive Multimedia Production' },
              { id: 'g6_t2_u3_l6', lessonNumber: 6, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 6: أمن البيانات السحابية والتخزين السحابي (Cloud Storage)', titleEn: 'Lesson 6: Cloud Storage & Cloud Security' }
            ]
          },
          {
            unitNumber: 4,
            unitTitleAr: 'الوحدة الرابعة: تكنولوجيا المستقبل وإنترنت الأشياء والمدن الذكية',
            unitTitleEn: 'Unit 4: Future Technologies & IoT',
            term: 2,
            lessons: [
              { id: 'g6_t2_u4_l1', lessonNumber: 1, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 1: المستكشف النشط (د. مريم مطر)', titleEn: 'Lesson 1: Explorer in Action (Dr. Maryam Matar)' },
              { id: 'g6_t2_u4_l2', lessonNumber: 2, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 2: أجهزة إنترنت الأشياء (IoT) والمدن الذكية والمستشعرات', titleEn: 'Lesson 2: Internet of Things (IoT) & Smart Sensors' },
              { id: 'g6_t2_u4_l3', lessonNumber: 3, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 3: مفاهيم البيانات الضخمة (Big Data) ومعالجتها', titleEn: 'Lesson 3: Big Data Fundamentals' },
              { id: 'g6_t2_u4_l4', lessonNumber: 4, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 4: الروبوتات والتحكم الآلي والأنظمة المدمجة', titleEn: 'Lesson 4: Robotics & Automated Systems' },
              { id: 'g6_t2_u4_l5', lessonNumber: 5, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 5: ريادة الأعمال الرقمية والتسويق الإلكتروني', titleEn: 'Lesson 5: Digital Entrepreneurship' },
              { id: 'g6_t2_u4_l6', lessonNumber: 6, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 6: معرض الابتكار والمشروع الرقمي الشامل', titleEn: 'Lesson 6: Comprehensive Innovation Showcase' }
            ]
          }
        ]
      }
    }
  },

  // -------------------------------------------------------------
  // PREP 1 (GRADE 7) - الصف الأول الإعدادي (رمز الكود D - مثل طالبة دارين D015)
  // المنهج المعتمد رسمياً والمطور من وزارة التربية والتعليم للعام الدراسي 2024 / 2025 / 2026
  // -------------------------------------------------------------
  prep1: {
    gradeKey: 'prep1',
    gradeCodePrefix: 'D',
    gradeNameAr: 'الصف الأول الإعدادي',
    gradeNameEn: '1st Preparatory (Grade 7)',
    stageAr: 'المرحلة الإعدادية',
    subjectNameAr: 'تكنولوجيا المعلومات والاتصالات والحاسب الآلي والذكاء الاصطناعي',
    subjectNameEn: 'Computer Science, ICT & AI (Prep 1)',
    terms: {
      term1: {
        units: [
          {
            unitNumber: 1,
            unitTitleAr: 'المحور الأول: التكنولوجيا الخضراء والتحول الرقمي وأنظمة التشغيل',
            unitTitleEn: 'Unit 1: Green Tech, Digital Transformation & OS',
            term: 1,
            lessons: [
              { id: 'p1_t1_u1_l1', lessonNumber: 1, unitNumber: 1, term: 1, unitTitleAr: 'المحور الأول', unitTitleEn: 'Unit 1', titleAr: 'الدرس 1: التكنولوجيا الخضراء (Green Technology) ومفهومها وأهميتها في الاستدامة', titleEn: 'Lesson 1: Green Technology & Environmental Sustainability' },
              { id: 'p1_t1_u1_l2', lessonNumber: 2, unitNumber: 1, term: 1, unitTitleAr: 'المحور الأول', unitTitleEn: 'Unit 1', titleAr: 'الدرس 2: التحول الرقمي (Digital Transformation) وتطبيقاته في المجتمع', titleEn: 'Lesson 2: Digital Transformation & Applications' },
              { id: 'p1_t1_u1_l3', lessonNumber: 3, unitNumber: 1, term: 1, unitTitleAr: 'المحور الأول', unitTitleEn: 'Unit 1', titleAr: 'الدرس 3: أنظمة التشغيل (Operating Systems: Windows, Android, Linux, iOS) وإدارتها', titleEn: 'Lesson 3: Operating Systems Types & Functions' },
              { id: 'p1_t1_u1_l4', lessonNumber: 4, unitNumber: 1, term: 1, unitTitleAr: 'المحور الأول', unitTitleEn: 'Unit 1', titleAr: 'الدرس 4: تثبيت وإلغاء تثبيت البرامج وإدارة الأجهزة والملحقات الرقمية', titleEn: 'Lesson 4: Software & Hardware Devices Management' },
              { id: 'p1_t1_u1_l5', lessonNumber: 5, unitNumber: 1, term: 1, unitTitleAr: 'المحور الأول', unitTitleEn: 'Unit 1', titleAr: 'الدرس 5: البريد الإلكتروني (Email) والحساب المدرسي الموحد واستخدامه باحترافية', titleEn: 'Lesson 5: Professional Email & Unified Accounts' }
            ]
          },
          {
            unitNumber: 2,
            unitTitleAr: 'المحور الثاني: الحوسبة السحابية وقواعد البيانات والمشروعات الرقمية',
            unitTitleEn: 'Unit 2: Cloud Computing, Databases & Digital Projects',
            term: 1,
            lessons: [
              { id: 'p1_t1_u2_l1', lessonNumber: 6, unitNumber: 2, term: 1, unitTitleAr: 'المحور الثاني', unitTitleEn: 'Unit 2', titleAr: 'الدرس 6: الحوسبة السحابية (Cloud Computing) وخدمات التخزين السحابي (Google Drive, OneDrive)', titleEn: 'Lesson 6: Cloud Computing & Cloud Storage' },
              { id: 'p1_t1_u2_l2', lessonNumber: 7, unitNumber: 2, term: 1, unitTitleAr: 'المحور الثاني', unitTitleEn: 'Unit 2', titleAr: 'الدرس 7: الاجتماعات الافتراضية بـ Google Meet وإدارة المشروعات الرقمية', titleEn: 'Lesson 7: Google Meet & Digital Project Management' },
              { id: 'p1_t1_u2_l3', lessonNumber: 8, unitNumber: 2, term: 1, unitTitleAr: 'المحور الثاني', unitTitleEn: 'Unit 2', titleAr: 'الدرس 8: تصميم قواعد البيانات (Database Design: الجداول، النماذج، الاستعلامات، التقارير)', titleEn: 'Lesson 8: Database Design (Tables, Forms, Queries & Reports)' },
              { id: 'p1_t1_u2_l4', lessonNumber: 9, unitNumber: 2, term: 1, unitTitleAr: 'المحور الثاني', unitTitleEn: 'Unit 2', titleAr: 'الدرس 9: المشروع الرقمي للفصل الدراسي الأول وتطبيقه العملي', titleEn: 'Lesson 9: Term 1 Capstone Digital Project' }
            ]
          }
        ]
      },
      term2: {
        units: [
          {
            unitNumber: 3,
            unitTitleAr: 'المحور الثالث: الذكاء الاصطناعي والروبوتات والأنظمة الذكية',
            unitTitleEn: 'Unit 3: AI Applications, Sensors & Robotics',
            term: 2,
            lessons: [
              { id: 'p1_t2_u3_l1', lessonNumber: 1, unitNumber: 3, term: 2, unitTitleAr: 'المحور الثالث', unitTitleEn: 'Unit 3', titleAr: 'الدرس 1: تطبيقات الذكاء الاصطناعي الحديثة (Artificial Intelligence Applications)', titleEn: 'Lesson 1: Modern AI Applications' },
              { id: 'p1_t2_u3_l2', lessonNumber: 2, unitNumber: 3, term: 2, unitTitleAr: 'المحور الثالث', unitTitleEn: 'Unit 3', titleAr: 'الدرس 2: أجهزة الاستشعار والحساسات (Sensors) في النظم التفاعلية الذكية', titleEn: 'Lesson 2: Sensors & Smart Automation' },
              { id: 'p1_t2_u3_l3', lessonNumber: 3, unitNumber: 3, term: 2, unitTitleAr: 'المحور الثالث', unitTitleEn: 'Unit 3', titleAr: 'الدرس 3: الروبوتات والأنظمة الآلية والتحكم (Robotics & Automation)', titleEn: 'Lesson 3: Robotics & Automated Control' }
            ]
          },
          {
            unitNumber: 4,
            unitTitleAr: 'المحور الرابع: البرمجة بلغة سكراتش ومبادئ لغة بايثون (Scratch to Python)',
            unitTitleEn: 'Unit 4: Programming from Scratch to Python',
            term: 2,
            lessons: [
              { id: 'p1_t2_u4_l1', lessonNumber: 4, unitNumber: 4, term: 2, unitTitleAr: 'المحور الرابع', unitTitleEn: 'Unit 4', titleAr: 'الدرس 4: منطقة الكائنات (Sprites) والمظاهر والأحداث ببرنامج سكراتش', titleEn: 'Lesson 4: Scratch Sprites, Costumes & Events' },
              { id: 'p1_t2_u4_l2', lessonNumber: 5, unitNumber: 4, term: 2, unitTitleAr: 'المحور الرابع', unitTitleEn: 'Unit 4', titleAr: 'الدرس 5: مبادئ وأساسيات لغة البرمجة "البايثون" (Python Programming Basics)', titleEn: 'Lesson 5: Introduction to Python Programming' },
              { id: 'p1_t2_u4_l3', lessonNumber: 6, unitNumber: 4, term: 2, unitTitleAr: 'المحور الرابع', unitTitleEn: 'Unit 4', titleAr: 'الدرس 6: المتغيرات وأنواع البيانات في لغة بايثون (Variables & Data Types in Python)', titleEn: 'Lesson 6: Variables & Data Types in Python' },
              { id: 'p1_t2_u4_l4', lessonNumber: 7, unitNumber: 4, term: 2, unitTitleAr: 'المحور الرابع', unitTitleEn: 'Unit 4', titleAr: 'الدرس 7: العمليات الحسابية والمنطقية وجمل الإدخال والإخراج في بايثون', titleEn: 'Lesson 7: Python Operators, Input/Output Functions' },
              { id: 'p1_t2_u4_l5', lessonNumber: 8, unitNumber: 4, term: 2, unitTitleAr: 'المحور الرابع', unitTitleEn: 'Unit 4', titleAr: 'الدرس 8: المشروع البرمجي النهائي والاختبار العملي لمادة الحاسب', titleEn: 'Lesson 8: Final Practical Programming Project' }
            ]
          }
        ]
      }
    }
  },

  // -------------------------------------------------------------
  // PREP 2 (GRADE 8) - الصف الثاني الإعدادي (رمز الكود E)
  // المنهج المطوّر - تصميم وتطوير مواقع الويب HTML / CSS / JavaScript
  // -------------------------------------------------------------
  prep2: {
    gradeKey: 'prep2',
    gradeCodePrefix: 'E',
    gradeNameAr: 'الصف الثاني الإعدادي',
    gradeNameEn: '2nd Preparatory (Grade 8)',
    stageAr: 'المرحلة الإعدادية',
    subjectNameAr: 'تكنولوجيا المعلومات وتصميم وتطوير مواقع الويب',
    subjectNameEn: 'Web Design & Development (Prep 2)',
    terms: {
      term1: {
        units: [
          {
            unitNumber: 1,
            unitTitleAr: 'الوحدة الأولى: أساسيات مواقع الويب وتصميم الصفحات الثابتة (HTML5)',
            unitTitleEn: 'Unit 1: Web Fundamentals & Static Pages (HTML5)',
            term: 1,
            lessons: [
              { id: 'p2_t1_u1_l1', lessonNumber: 1, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 1: مفاهيم مواقع الويب والصفحة الرئيسية والصفحات الثابتة والتفاعلية', titleEn: 'Lesson 1: Web Concepts & Static vs Dynamic Pages' },
              { id: 'p2_t1_u1_l2', lessonNumber: 2, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 2: مراحل تصميم وإنشاء موقع الويب (التخطيط، التصميم، الإعداد، التنفيذ)', titleEn: 'Lesson 2: Web Development Life Cycle' },
              { id: 'p2_t1_u1_l3', lessonNumber: 3, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 3: الهيكل الأساسي لصفحة الويب بلغة HTML والوسوم الرئيسية', titleEn: 'Lesson 3: HTML Structure & Core Tags' },
              { id: 'p2_t1_u1_l4', lessonNumber: 4, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 4: تنسيق النصوص والفقرات والعناوين والخطوط في HTML', titleEn: 'Lesson 4: Text Formatting & Typography' },
              { id: 'p2_t1_u1_l5', lessonNumber: 5, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 5: إدراج الصور والوسائط والصوت والفيديو وخلفيات الصفحات', titleEn: 'Lesson 5: Media, Images, Audio & Video Embedding' },
              { id: 'p2_t1_u1_l6', lessonNumber: 6, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 6: إنشاء الارتباطات التشعبية والقوائم والجداول (Links & Tables)', titleEn: 'Lesson 6: Hyperlinks, Lists & Tables in HTML' }
            ]
          },
          {
            unitNumber: 2,
            unitTitleAr: 'الوحدة الثانية: لغة تنسيق صفحات الويب (CSS) وتصميم الواجهات المتجاوبة',
            unitTitleEn: 'Unit 2: Styling Webpages with CSS',
            term: 1,
            lessons: [
              { id: 'p2_t1_u2_l1', lessonNumber: 1, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 1: مقدمة إلى لغة CSS وقواعد كتابة الأنماط والمحددات (Selectors)', titleEn: 'Lesson 1: CSS Syntax & Selectors' },
              { id: 'p2_t1_u2_l2', lessonNumber: 2, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 2: الألوان والخلفيات والحدود والتأثيرات البصرية', titleEn: 'Lesson 2: Colors, Backgrounds & Borders' },
              { id: 'p2_t1_u2_l3', lessonNumber: 3, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 3: نموذج الصندوق (CSS Box Model: Margin, Padding, Border)', titleEn: 'Lesson 3: The CSS Box Model' },
              { id: 'p2_t1_u2_l4', lessonNumber: 4, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 4: تنسيق أشرطة التنقل وقوائم الروابط والأزرار التفاعلية', titleEn: 'Lesson 4: Navigation Bars & Button Styling' },
              { id: 'p2_t1_u2_l5', lessonNumber: 5, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 5: التصميم المتجاوب للهواتف والشاشات الذكية (Responsive Web Design)', titleEn: 'Lesson 5: Responsive Web Design Basics' },
              { id: 'p2_t1_u2_l6', lessonNumber: 6, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 6: مشروع بناء موقع متكامل للمدرسة أو المركز التدريبي', titleEn: 'Lesson 6: Complete School/Center Website Project' }
            ]
          }
        ]
      },
      term2: {
        units: [
          {
            unitNumber: 3,
            unitTitleAr: 'الوحدة الثالثة: لغة جافاسكريبت والصفحات التفاعلية (JavaScript Basics)',
            unitTitleEn: 'Unit 3: Interactive Web with JavaScript',
            term: 2,
            lessons: [
              { id: 'p2_t2_u3_l1', lessonNumber: 1, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 1: مقدمة إلى لغة JavaScript والفرق بين الصفحات الثابتة والتفاعلية', titleEn: 'Lesson 1: Introduction to JavaScript' },
              { id: 'p2_t2_u3_l2', lessonNumber: 2, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 2: جمل الإخراج والتفاعل مع المستخدم (alert, confirm, prompt, console)', titleEn: 'Lesson 2: Output Methods & Popups' },
              { id: 'p2_t2_u3_l3', lessonNumber: 3, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 3: المتغيرات وأنواع البيانات والعمليات الحسابية والمنطقية', titleEn: 'Lesson 3: Variables, Data Types & Operators' },
              { id: 'p2_t2_u3_l4', lessonNumber: 4, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 4: الشروط واتخاذ القرار (if, else if, switch)', titleEn: 'Lesson 4: Conditional Statements & Logic' },
              { id: 'p2_t2_u3_l5', lessonNumber: 5, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 5: الدوال (Functions) والأحداث (Events) والتفاعل مع الأزرار', titleEn: 'Lesson 5: Functions & DOM Event Handling' },
              { id: 'p2_t2_u3_l6', lessonNumber: 6, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 6: التحقق من صحة البيانات في نماذج الويب (Form Validation)', titleEn: 'Lesson 6: HTML Form Data Validation' }
            ]
          },
          {
            unitNumber: 4,
            unitTitleAr: 'الوحدة الرابعة: أمان المعلومات والجرائم السيبرانية ونشر المواقع',
            unitTitleEn: 'Unit 4: Information Security & Web Hosting',
            term: 2,
            lessons: [
              { id: 'p2_t2_u4_l1', lessonNumber: 1, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 1: مفاهيم أمن المعلومات وسرية وتكامل البيانات', titleEn: 'Lesson 1: Information Security & Confidentiality' },
              { id: 'p2_t2_u4_l2', lessonNumber: 2, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 2: التهديدات الإلكترونية والبرمجيات الخبيثة وهجمات حجب الخدمة', titleEn: 'Lesson 2: Cyber Threats & Malware Protection' },
              { id: 'p2_t2_u4_l3', lessonNumber: 3, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 3: الأمان في المعاملات الإلكترونية والتجارة الرقمية', titleEn: 'Lesson 3: E-Commerce Security' },
              { id: 'p2_t2_u4_l4', lessonNumber: 4, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 4: الاستخدام الآمن والأخلاقي للذكاء الاصطناعي في تطوير الويب', titleEn: 'Lesson 4: AI Tools & Safe Web Practices' },
              { id: 'p2_t2_u4_l5', lessonNumber: 5, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 5: نشر واستضافة الموقع على خوادم سحابية مجانية (Hosting)', titleEn: 'Lesson 5: Web Hosting & Domain Basics' },
              { id: 'p2_t2_u4_l6', lessonNumber: 6, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 6: المشروع التطبيقي الختامي: موقع ويب تفاعلي مؤمن وشامل', titleEn: 'Lesson 6: Secure Interactive Web Project' }
            ]
          }
        ]
      }
    }
  },

  // -------------------------------------------------------------
  // PREP 3 (GRADE 9) - الصف الثالث الإعدادي (رمز الكود F)
  // المنهج المطور الرسمي 2026/2027: الذكاء الاصطناعي، التفكير الحاسوبي، وبايثون
  // -------------------------------------------------------------
  prep3: {
    gradeKey: 'prep3',
    gradeCodePrefix: 'F',
    gradeNameAr: 'الصف الثالث الإعدادي',
    gradeNameEn: '3rd Preparatory (Grade 9 Languages)',
    stageAr: 'المرحلة الإعدادية',
    subjectNameAr: 'تكنولوجيا المعلومات والاتصالات والذكاء الاصطناعي وبايثون (Prep 3 - 2026/2027)',
    subjectNameEn: 'ICT, Artificial Intelligence & Python Programming (Prep 3)',
    terms: {
      term1: {
        units: [
          {
            unitNumber: 1,
            unitTitleAr: 'الوحدة الأولى: الذكاء الاصطناعي ولغات البرمجة (AI & Programming Languages)',
            unitTitleEn: 'Unit 1: Artificial Intelligence and Programming Languages',
            term: 1,
            lessons: [
              { id: 'p3_t1_u1_l1', lessonNumber: 1, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 1: التفكير الحاسوبي وحل المشكلات (Computational Thinking)', titleEn: 'Lesson 1: Computational Thinking and Problem Solving' },
              { id: 'p3_t1_u1_l2', lessonNumber: 2, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 2: خوارزميات الذكاء الاصطناعي وتعلم الآلة (AI Algorithms)', titleEn: 'Lesson 2: AI Algorithms' },
              { id: 'p3_t1_u1_l3', lessonNumber: 3, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 3: السلاسل النصية والقوائم في بايثون (Strings & Lists)', titleEn: 'Lesson 3: Strings and Lists in Python' },
              { id: 'p3_t1_u1_l4', lessonNumber: 4, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 4: الدوال ذات المعاملات في بايثون (Functions with Parameters)', titleEn: 'Lesson 4: Functions with Parameters in Python' },
              { id: 'p3_t1_u1_l5', lessonNumber: 5, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 5: معالجة أخطاء مدخلات المستخدم والاستثناءات (try / except)', titleEn: 'Lesson 5: Handling User Input Errors in Python' }
            ]
          },
          {
            unitNumber: 2,
            unitTitleAr: 'الوحدة الثانية: الذكاء الاصطناعي والأمن السيبراني (AI & Cybersecurity)',
            unitTitleEn: 'Unit 2: Artificial Intelligence and Cybersecurity',
            term: 1,
            lessons: [
              { id: 'p3_t1_u2_l1', lessonNumber: 1, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 1: التنبؤ باستخدام نماذج الذكاء الاصطناعي (Prediction with AI)', titleEn: 'Lesson 1: Prediction Using an AI Model' },
              { id: 'p3_t1_u2_l2', lessonNumber: 2, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 2: الذكاء الاصطناعي وحقوق الملكية الفكرية والأمان الرقمي', titleEn: 'Lesson 2: Artificial Intelligence and Intellectual Property' }
            ]
          }
        ]
      },
      term2: {
        units: [
          {
            unitNumber: 3,
            unitTitleAr: 'الوحدة الثالثة: مشاريع بايثون المتقدمة وهياكل البيانات',
            unitTitleEn: 'Unit 3: Applied Python & AI Mini-Projects',
            term: 2,
            lessons: [
              { id: 'p3_t2_u3_l1', lessonNumber: 1, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 1: القواميس والحلقات التكرارية المتقدمة في Python', titleEn: 'Lesson 1: Dictionaries & Loops in Python' },
              { id: 'p3_t2_u3_l2', lessonNumber: 2, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 2: بناء مشروع بايثون ذكي والتحقق من صحة البيانات', titleEn: 'Lesson 2: Smart Python App & Data Validation' }
            ]
          }
        ]
      }
    }
  },

  // -------------------------------------------------------------
  // SECONDARY 1 (GRADE 10) - الصف الأول الثانوي (رمز الكود G أو S1)
  // المنهج المطوّر - الحوسبة السحابية، شبكات متقدمة، لغة Python، والذكاء الاصطناعي
  // -------------------------------------------------------------
  sec1: {
    gradeKey: 'sec1',
    gradeCodePrefix: 'G',
    gradeNameAr: 'الصف الأول الثانوي',
    gradeNameEn: '1st Secondary (Grade 10)',
    stageAr: 'المرحلة الثانوية',
    subjectNameAr: 'تكنولوجيا المعلومات والاتصالات والذكاء الاصطناعي والحوسبة السحابية',
    subjectNameEn: 'Advanced ICT, Cloud Computing & AI (Sec 1)',
    terms: {
      term1: {
        units: [
          {
            unitNumber: 1,
            unitTitleAr: 'الوحدة الأولى: البنية التحتية للحوسبة السحابية وهندسة الشبكات والذكاء الاصطناعي',
            unitTitleEn: 'Unit 1: Cloud Infrastructure, Advanced Networking & AI',
            term: 1,
            lessons: [
              { id: 's1_t1_u1_l1', lessonNumber: 1, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 1: الحوسبة السحابية ونماذج الخدمة السحابية (IaaS, PaaS, SaaS)', titleEn: 'Lesson 1: Cloud Computing Service Models (IaaS, PaaS, SaaS)' },
              { id: 's1_t1_u1_l2', lessonNumber: 2, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 2: أمن المعلومات السحابية والتشفير المتقدم (Cloud Security & Cryptography)', titleEn: 'Lesson 2: Cloud Security & Encryption' },
              { id: 's1_t1_u1_l3', lessonNumber: 3, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 3: شبكات الحاسوب المتقدمة وبروتوكولات الإنترنت (TCP/IP, DNS, IPv6)', titleEn: 'Lesson 3: Advanced Protocols & Network Routing' },
              { id: 's1_t1_u1_l4', lessonNumber: 4, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 4: أساسيات الذكاء الاصطناعي التوليدي والتعلم الآلي (Machine Learning Concepts)', titleEn: 'Lesson 4: Generative AI & Machine Learning' },
              { id: 's1_t1_u1_l5', lessonNumber: 5, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 5: النماذج اللغوية الكبيرة واستخداماتها وصياغة الأوامر (LLMs & Prompt Engineering)', titleEn: 'Lesson 5: LLMs & Prompt Engineering' },
              { id: 's1_t1_u1_l6', lessonNumber: 6, unitNumber: 1, term: 1, unitTitleAr: 'الوحدة الأولى', unitTitleEn: 'Unit 1', titleAr: 'الدرس 6: أخلاقيات الذكاء الاصطناعي والمسؤولية القانونية الرقمية', titleEn: 'Lesson 6: AI Ethics & Legal Frameworks' }
            ]
          },
          {
            unitNumber: 2,
            unitTitleAr: 'الوحدة الثانية: حل المشكلات البرمجية بلغة بايثون (Python Programming Fundamentals)',
            unitTitleEn: 'Unit 2: Python Programming Fundamentals',
            term: 1,
            lessons: [
              { id: 's1_t1_u2_l1', lessonNumber: 1, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 1: بيئة لغة Python وأنواع البيانات الأساسية والمدخلات والمخرجات (Input / Output)', titleEn: 'Lesson 1: Python Basics & Input/Output Operations' },
              { id: 's1_t1_u2_l2', lessonNumber: 2, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 2: الهياكل الشرطية والمنطقية والتحكم في سير البرنامج (if, elif, else)', titleEn: 'Lesson 2: Conditional Logic & Branching in Python' },
              { id: 's1_t1_u2_l3', lessonNumber: 3, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 3: حلقات التكرار والقوائم والمصفوفات (Loops, Lists & Tuples)', titleEn: 'Lesson 3: Python Loops, Lists & Tuples' },
              { id: 's1_t1_u2_l4', lessonNumber: 4, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 4: القواميس والمجموعات والتعامل مع النصوص (Dictionaries & Strings)', titleEn: 'Lesson 4: Dictionaries & String Manipulation' },
              { id: 's1_t1_u2_l5', lessonNumber: 5, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 5: الدوال المخصصة والمكتبات البرمجية الأساسية (Functions & Modules)', titleEn: 'Lesson 5: Functions & Modular Python' },
              { id: 's1_t1_u2_l6', lessonNumber: 6, unitNumber: 2, term: 1, unitTitleAr: 'الوحدة الثانية', unitTitleEn: 'Unit 2', titleAr: 'الدرس 6: مشروع برمجي: بناء روبوت محادثة ذكي مبسط (Simple Chatbot in Python)', titleEn: 'Lesson 6: Python Chatbot Capstone Project' }
            ]
          }
        ]
      },
      term2: {
        units: [
          {
            unitNumber: 3,
            unitTitleAr: 'الوحدة الثالثة: تحليل البيانات وتصورها ومكتبات بايثون (Data Analysis with Python)',
            unitTitleEn: 'Unit 3: Data Analytics & Visualization with Python',
            term: 2,
            lessons: [
              { id: 's1_t2_u3_l1', lessonNumber: 1, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 1: مقدمة إلى علم البيانات وهندسة واستكشاف البيانات', titleEn: 'Lesson 1: Introduction to Data Science' },
              { id: 's1_t2_u3_l2', lessonNumber: 2, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 2: استخدام مكتبة NumPy للعمليات الرياضية والمصفوفات العددية', titleEn: 'Lesson 2: Numerical Computing with NumPy' },
              { id: 's1_t2_u3_l3', lessonNumber: 3, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 3: معالجة وتنظيف وتصفية البيانات باستخدام مكتبة Pandas', titleEn: 'Lesson 3: Data Wrangling with Pandas' },
              { id: 's1_t2_u3_l4', lessonNumber: 4, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 4: تصور ورسم البيانات بيانيا باستخدام Matplotlib & Seaborn', titleEn: 'Lesson 4: Data Visualization with Matplotlib' },
              { id: 's1_t2_u3_l5', lessonNumber: 5, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 5: بناء نماذج تنبؤية وتطبيقات عملية على البيانات الحقيقية', titleEn: 'Lesson 5: Predictive Analytics Basics' },
              { id: 's1_t2_u3_l6', lessonNumber: 6, unitNumber: 3, term: 2, unitTitleAr: 'الوحدة الثالثة', unitTitleEn: 'Unit 3', titleAr: 'الدرس 6: مشروع تحليل بيانات شامل وعرض لوحة مؤشرات تفاعلية', titleEn: 'Lesson 6: Interactive Data Analytics Dashboard' }
            ]
          },
          {
            unitNumber: 4,
            unitTitleAr: 'الوحدة الرابعة: الأمن السيبراني المتقدم وتطوير تطبيقات الويب الحديثة',
            unitTitleEn: 'Unit 4: Advanced Cybersecurity & Web App Development',
            term: 2,
            lessons: [
              { id: 's1_t2_u4_l1', lessonNumber: 1, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 1: أمن الويب واختبار الاختراق الأخلاقي واكتشاف الثغرات', titleEn: 'Lesson 1: Web Security & Ethical Hacking Basics' },
              { id: 's1_t2_u4_l2', lessonNumber: 2, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 2: حماية التطبيقات وتأمين واجهات برمجة التطبيقات (API Security & OAuth)', titleEn: 'Lesson 2: API Security & Modern Authentication' },
              { id: 's1_t2_u4_l3', lessonNumber: 3, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 3: تطوير واجهات الويب التفاعلية الحديثة واستخدام أطر العمل', titleEn: 'Lesson 3: Modern Web Framework Architecture' },
              { id: 's1_t2_u4_l4', lessonNumber: 4, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 4: التخزين السحابي وقواعد البيانات غير العلائقية (NoSQL / Cloud DB)', titleEn: 'Lesson 4: Cloud Databases & NoSQL' },
              { id: 's1_t2_u4_l5', lessonNumber: 5, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 5: إدارة المشاريع البرمجية ونظام التحكم في الإصدارات Git / GitHub', titleEn: 'Lesson 5: Version Control with Git & Team Workflows' },
              { id: 's1_t2_u4_l6', lessonNumber: 6, unitNumber: 4, term: 2, unitTitleAr: 'الوحدة الرابعة', unitTitleEn: 'Unit 4', titleAr: 'الدرس 6: المشروع الختامي المتكامل: تطبيق ويب ذكي متصل بالسحابة وقواعد البيانات', titleEn: 'Lesson 6: Cloud-Connected Smart Web Capstone' }
            ]
          }
        ]
      }
    }
  },

  // -------------------------------------------------------------
  // SECONDARY 2 (GRADE 11) - الصف الثاني الثانوي / نظام البكالوريا المصرية (رمز الكود H أو S2)
  // الكتاب الوزاري الرسمي 2026/2027 (لغات): Programming and Artificial Intelligence — Part One
  // -------------------------------------------------------------
  sec2: {
    gradeKey: 'sec2',
    gradeCodePrefix: 'H',
    gradeNameAr: 'الصف الثاني الثانوي (٢ بكالوريا - لغات)',
    gradeNameEn: '2nd Year Egyptian Baccalaureate (Languages)',
    stageAr: 'المرحلة الثانوية - البكالوريا المصرية',
    subjectNameAr: 'البرمجة والذكاء الاصطناعي (الجزء الأول - لغات ٢٠٢٦/٢٠٢٧)',
    subjectNameEn: 'Programming and Artificial Intelligence — Part One: An Introduction to ICT',
    officialBookUrl: '/assets/aistudio/Programming-ArtificialIntelligence-En-EB-part1_f77de121.pdf',
    officialBookTitle: 'كتاب الوزارة الرسمي: البرمجة والذكاء الاصطناعي — الجزء الأول (٢ ثانوي بكالوريا لغات ٢٠٢٦/٢٠٢٧)',
    officialBookTitleEn: 'Programming and Artificial Intelligence — Part One: An Introduction to ICT (Egyptian Baccalaureate, 2nd Year)',
    terms: {
      term1: {
        units: [
          {
            unitNumber: 1,
            unitTitleAr: 'الوحدة 1: تكنولوجيا المعلومات والمجتمع (Information Technology and Society)',
            unitTitleEn: 'Unit 1: Information Technology and Society',
            pages: 'pp. 4–32',
            term: 1,
            lessons: [
              {
                id: 's2_t1_u1_l1',
                lessonNumber: 1,
                unitNumber: 1,
                term: 1,
                unitTitleAr: 'الوحدة 1: تكنولوجيا المعلومات والمجتمع',
                unitTitleEn: 'Unit 1: Information Technology and Society',
                pages: 'pp. 4–11',
                keyTerms: ["Moore's Law", 'Quantum tunneling effect', 'Cloud computing', 'Edge computing', 'AR & VR', 'Quantum computing (Qubit)'],
                titleAr: 'الدرس 1-1: تطور تكنولوجيا المعلومات والتحول الاجتماعي (Development of IT and Social Transformation)',
                titleEn: 'Lesson 1-1: Development of Information Technology and Social Transformation'
              },
              {
                id: 's2_t1_u1_l2',
                lessonNumber: 2,
                unitNumber: 1,
                term: 1,
                unitTitleAr: 'الوحدة 1: تكنولوجيا المعلومات والمجتمع',
                unitTitleEn: 'Unit 1: Information Technology and Society',
                pages: 'pp. 12–18',
                keyTerms: ['Narrow AI', 'Machine Learning', 'Deep Learning', 'Neural Networks', 'Generative AI', 'Hallucination'],
                titleAr: 'الدرس 1-2: كيف يعمل الذكاء الاصطناعي (How AI Works)',
                titleEn: 'Lesson 1-2: How AI Works'
              },
              {
                id: 's2_t1_u1_l3',
                lessonNumber: 3,
                unitNumber: 1,
                term: 1,
                unitTitleAr: 'الوحدة 1: تكنولوجيا المعلومات والمجتمع',
                unitTitleEn: 'Unit 1: Information Technology and Society',
                pages: 'pp. 19–25',
                keyTerms: ['Recommendation systems', 'Voice assistants', 'Predictive maintenance', 'Image diagnosis AI', 'Black-box problem'],
                titleAr: 'الدرس 1-3: الذكاء الاصطناعي في الحياة اليومية والصناعة (AI in Daily Life and Industry)',
                titleEn: 'Lesson 1-3: AI in Daily Life and Industry'
              },
              {
                id: 's2_t1_u1_l4',
                lessonNumber: 4,
                unitNumber: 1,
                term: 1,
                unitTitleAr: 'الوحدة 1: تكنولوجيا المعلومات والمجتمع',
                unitTitleEn: 'Unit 1: Information Technology and Society',
                pages: 'pp. 26–32',
                keyTerms: ['Algorithmic bias', 'Proxy variables', 'Privacy protection', 'Explainable AI (XAI)', 'Fairness', 'Accountability'],
                titleAr: 'الدرس 1-4: القضايا الأخلاقية للذكاء الاصطناعي (Ethical Issues with AI)',
                titleEn: 'Lesson 1-4: Ethical Issues with AI'
              }
            ]
          },
          {
            unitNumber: 2,
            unitTitleAr: 'الوحدة 2: الأمن السيبراني (Cybersecurity)',
            unitTitleEn: 'Unit 2: Cybersecurity',
            pages: 'pp. 33–54',
            term: 1,
            lessons: [
              {
                id: 's2_t1_u2_l1',
                lessonNumber: 1,
                unitNumber: 2,
                term: 1,
                unitTitleAr: 'الوحدة 2: الأمن السيبراني',
                unitTitleEn: 'Unit 2: Cybersecurity',
                pages: 'pp. 33–40',
                keyTerms: ['HTTPS / TLS Handshake', 'Digital Certificate & CA', 'Public-key cryptography', 'Common-key cryptography', 'Digital Signature', 'MFA (Knowledge, Possession, Biometric)'],
                titleAr: 'الدرس 2-1: تقنيات التشفير والمصادقة (Cryptographic Technologies and Authentication)',
                titleEn: 'Lesson 2-1: Cryptographic Technologies and Authentication'
              },
              {
                id: 's2_t1_u2_l2',
                lessonNumber: 2,
                unitNumber: 2,
                term: 1,
                unitTitleAr: 'الوحدة 2: الأمن السيبراني',
                unitTitleEn: 'Unit 2: Cybersecurity',
                pages: 'pp. 41–47',
                keyTerms: ['Firewall', 'VPN', 'DMZ (Demilitarized Zone)', 'Defense in Depth (4 Layers)', 'Perimeter Security', 'Zero Trust'],
                titleAr: 'الدرس 2-2: تصميم أمان الشبكات (Network Security Design)',
                titleEn: 'Lesson 2-2: Network Security Design'
              },
              {
                id: 's2_t1_u2_l3',
                lessonNumber: 3,
                unitNumber: 2,
                term: 1,
                unitTitleAr: 'الوحدة 2: الأمن السيبراني',
                unitTitleEn: 'Unit 2: Cybersecurity',
                pages: 'pp. 48–54',
                keyTerms: ['Security Incident (Leak/Tampering/Outage)', '6 Incident Response Stages', 'Risk Assessment', 'Risk = Impact × Likelihood', 'Risk Evaluation Matrix'],
                titleAr: 'الدرس 2-3: الاستجابة للحوادث وإدارة المخاطر (Incident Response and Risk Management)',
                titleEn: 'Lesson 2-3: Incident Response and Risk Management'
              }
            ]
          },
          {
            unitNumber: 3,
            unitTitleAr: 'الوحدة 3: تطبيقات الويب (Web Applications)',
            unitTitleEn: 'Unit 3: Web Applications',
            pages: 'pp. 55–74',
            term: 1,
            lessons: [
              {
                id: 's2_t1_u3_l1',
                lessonNumber: 1,
                unitNumber: 3,
                term: 1,
                unitTitleAr: 'الوحدة 3: تطبيقات الويب',
                unitTitleEn: 'Unit 3: Web Applications',
                pages: 'pp. 55–61',
                keyTerms: ['Web Application', 'Three-Tier Architecture', 'Frontend', 'Backend', 'Database', '6-Step Request Flow'],
                titleAr: 'الدرس 3-1: البنية العامة لتطبيقات الويب (The Overall Structure of Web Applications)',
                titleEn: 'Lesson 3-1: The Overall Structure of Web Applications'
              },
              {
                id: 's2_t1_u3_l2',
                lessonNumber: 2,
                unitNumber: 3,
                term: 1,
                unitTitleAr: 'الوحدة 3: تطبيقات الويب',
                unitTitleEn: 'Unit 3: Web Applications',
                pages: 'pp. 62–67',
                keyTerms: ['Client-Server Model', 'HTTP vs HTTPS', 'GET vs POST', 'Status Codes (200, 404, 500)', 'API', 'JSON'],
                titleAr: 'الدرس 3-2: طرق اتصال تطبيقات الويب (Web Application Communication Methods)',
                titleEn: 'Lesson 3-2: Web Application Communication Methods'
              },
              {
                id: 's2_t1_u3_l3',
                lessonNumber: 3,
                unitNumber: 3,
                term: 1,
                unitTitleAr: 'الوحدة 3: تطبيقات الويب',
                unitTitleEn: 'Unit 3: Web Applications',
                pages: 'pp. 68–74',
                keyTerms: ['HTML (Structure)', 'CSS (Appearance)', 'JavaScript (Behavior)', 'Semantic HTML & Accessibility/SEO', 'Responsive Design & Mobile-First', 'Frameworks (React/Vue/Next.js)'],
                titleAr: 'الدرس 3-3: أساسيات تقنيات الواجهة الأمامية (Fundamentals of Frontend Technology)',
                titleEn: 'Lesson 3-3: Fundamentals of Frontend Technology'
              }
            ]
          },
          {
            unitNumber: 4,
            unitTitleAr: 'الوحدة 4: تصميم الويب والوسائط (Web and Media Design)',
            unitTitleEn: 'Unit 4: Web and Media Design',
            pages: 'pp. 75–101',
            term: 1,
            lessons: [
              {
                id: 's2_t1_u4_l1',
                lessonNumber: 1,
                unitNumber: 4,
                term: 1,
                unitTitleAr: 'الوحدة 4: تصميم الويب والوسائط',
                unitTitleEn: 'Unit 4: Web and Media Design',
                pages: 'pp. 75–80',
                keyTerms: ['5 Media Types (TV, Radio, Newspaper, Website, SNS)', 'One-way vs Two-way', '5 Website Strengths', '3 Website Constraints', 'Media Mixing'],
                titleAr: 'الدرس 4-1: أنواع الوسائط وخصائصها (Types and Characteristics of Media)',
                titleEn: 'Lesson 4-1: Types and Characteristics of Media'
              },
              {
                id: 's2_t1_u4_l2',
                lessonNumber: 2,
                unitNumber: 4,
                term: 1,
                unitTitleAr: 'الوحدة 4: تصميم الويب والوسائط',
                unitTitleEn: 'Unit 4: Web and Media Design',
                pages: 'pp. 81–87',
                keyTerms: ['Persona', 'Wireframe', 'CRAP Principles (Contrast, Repetition, Alignment, Proximity)', 'User-Centered Design (UCD)', 'Usability & Accessibility'],
                titleAr: 'الدرس 4-2: تصميم المعلومات وتجربة المستخدم للمواقع (Information Design and User Experience for Websites)',
                titleEn: 'Lesson 4-2: Information Design and User Experience for Websites'
              },
              {
                id: 's2_t1_u4_l3',
                lessonNumber: 3,
                unitNumber: 4,
                term: 1,
                unitTitleAr: 'الوحدة 4: تصميم الويب والوسائط',
                unitTitleEn: 'Unit 4: Web and Media Design',
                pages: 'pp. 88–94',
                keyTerms: ['Qualitative vs Quantitative Evaluation', 'Usability Testing & Interviews', 'PV (Page View)', 'Bounce Rate', 'Conversion Rate (CVR)', 'Heuristic Evaluation'],
                titleAr: 'الدرس 4-3: طرق تقييم المواقع الإلكترونية (Methods for Evaluating Websites)',
                titleEn: 'Lesson 4-3: Methods for Evaluating Websites'
              },
              {
                id: 's2_t1_u4_l4',
                lessonNumber: 4,
                unitNumber: 4,
                term: 1,
                unitTitleAr: 'الوحدة 4: تصميم الويب والوسائط',
                unitTitleEn: 'Unit 4: Web and Media Design',
                pages: 'pp. 95–101',
                keyTerms: ['PDCA Cycle (Plan, Do, Check, Act)', 'Design Thinking (Empathize, Define, Ideate, Prototype, Test)', 'A/B Testing (Change 1 Element)', 'Statistical Significance'],
                titleAr: 'الدرس 4-4: عملية التحسين التكراري للمواقع (The Iterative Improvement Process for Websites)',
                titleEn: 'Lesson 4-4: The Iterative Improvement Process for Websites'
              }
            ]
          }
        ]
      },
      term2: {
        units: [
          {
            unitNumber: 5,
            unitTitleAr: 'الجزء الثاني (التيرم الثاني): البرمجة المتقدمة وتطبيقات الذكاء الاصطناعي — قيد الإتاحة من الوزارة',
            unitTitleEn: 'Part Two (Term 2): Dynamic Web, Databases & Applied AI Projects',
            term: 2,
            lessons: [
              { id: 's2_t2_u5_l1', lessonNumber: 1, unitNumber: 5, term: 2, unitTitleAr: 'الجزء الثاني: قواعد البيانات والويب الديناميكي', unitTitleEn: 'Part Two: Dynamic Web & Databases', titleAr: 'الدرس 1: تصميم قواعد البيانات العلائقية والجداول والمفاتيح (Relational Databases & ER)', titleEn: 'Lesson 1: Relational Databases & ER Modeling' },
              { id: 's2_t2_u5_l2', lessonNumber: 2, unitNumber: 5, term: 2, unitTitleAr: 'الجزء الثاني: قواعد البيانات والويب الديناميكي', unitTitleEn: 'Part Two: Dynamic Web & Databases', titleAr: 'الدرس 2: لغة الاستعلامات البنيوية (SQL Queries & CRUD)', titleEn: 'Lesson 2: SQL Queries & Data Manipulation' },
              { id: 's2_t2_u5_l3', lessonNumber: 3, unitNumber: 5, term: 2, unitTitleAr: 'الجزء الثاني: قواعد البيانات والويب الديناميكي', unitTitleEn: 'Part Two: Dynamic Web & Databases', titleAr: 'الدرس 3: ربط الواجهة الخلفية والنماذج التفاعلية بالخادم (Backend APIs & Validation)', titleEn: 'Lesson 3: Backend APIs & Validation' }
            ]
          },
          {
            unitNumber: 6,
            unitTitleAr: 'مشروعات التكامل والذكاء الاصطناعي التوليدي (Part Two Capstone)',
            unitTitleEn: 'Unit 6: Applied AI & Integrated Capstone Project',
            term: 2,
            lessons: [
              { id: 's2_t2_u6_l1', lessonNumber: 1, unitNumber: 6, term: 2, unitTitleAr: 'مشروعات التكامل والذكاء الاصطناعي', unitTitleEn: 'Unit 6: Applied AI & Capstone', titleAr: 'الدرس 1: خطوات بناء نماذج التعلم الآلي وجودة البيانات (ML Data Pipeline)', titleEn: 'Lesson 1: Machine Learning Pipeline & Data Quality' },
              { id: 's2_t2_u6_l2', lessonNumber: 2, unitNumber: 6, term: 2, unitTitleAr: 'مشروعات التكامل والذكاء الاصطناعي', unitTitleEn: 'Unit 6: Applied AI & Capstone', titleAr: 'الدرس 2: النماذج التوليدية وصياغة الأوامر والوكلاء الأذكياء (GenAI & Prompting)', titleEn: 'Lesson 2: Generative AI & Prompt Engineering' },
              { id: 's2_t2_u6_l3', lessonNumber: 3, unitNumber: 6, term: 2, unitTitleAr: 'مشروعات التكامل والذكاء الاصطناعي', unitTitleEn: 'Unit 6: Applied AI & Capstone', titleAr: 'الدرس 3: المشروع التطبيقي المتكامل للبكالوريا (Baccalaureate Capstone)', titleEn: 'Lesson 3: Integrated Baccalaureate Capstone Project' }
            ]
          }
        ]
      }
    }
  }
};

/**
 * Intelligent Grade Detection Engine
 * Accurately determines student's grade and corresponding curriculum based on:
 * 1. Student Code prefix (A -> Grade 4, B -> Grade 5, C -> Grade 6, D -> Prep 1, E -> Prep 2, F -> Prep 3, G/S1 -> Sec 1, H/S2 -> Sec 2)
 * 2. Explicit grade or stage text (e.g. "الأول الإعدادي", "أولى إعدادي", "رابع", "خامس", "سادس", "ثانوي")
 * 3. Course name or group name
 */
export function detectCurriculum(student?: {
  code?: string;
  grade?: string;
  stage?: string;
  courseName?: string;
  groupName?: string;
  courseId?: string;
  academicYear?: string;
}): GradeCurriculum {
  if (!student) {
    return MOE_CURRICULA.grade4;
  }

  const code = (student.code || '').trim().toUpperCase();
  const rawGradeText = `${student.grade || ''} ${student.stage || ''} ${student.courseName || ''} ${student.groupName || ''} ${student.academicYear || ''}`.toLowerCase();
  // Robust Arabic normalization for flexible grade detection
  const gradeText = rawGradeText
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');

  // 1. Direct Student Code Prefix Matching (Highest Authority in NAGAH MS)
  if (code.startsWith('D')) {
    return MOE_CURRICULA.prep1; // Prep 1 (الصف الأول الإعدادي) - e.g. D015
  }
  if (code.startsWith('E')) {
    return MOE_CURRICULA.prep2; // Prep 2 (الصف الثاني الإعدادي)
  }
  if (code.startsWith('F')) {
    return MOE_CURRICULA.prep3; // Prep 3 (الصف الثالث الإعدادي)
  }
  if (code.startsWith('H') || code.startsWith('S2') || code.startsWith('S-2')) {
    return MOE_CURRICULA.sec2;  // Sec 2 (الصف الثاني الثانوي)
  }
  if (code.startsWith('G') || code.startsWith('S1') || code.startsWith('S-1')) {
    return MOE_CURRICULA.sec1;  // Sec 1 (الصف الأول الثانوي)
  }
  if (code.startsWith('A')) {
    return MOE_CURRICULA.grade4; // Grade 4 (الصف الرابع الابتدائي)
  }
  if (code.startsWith('B')) {
    return MOE_CURRICULA.grade5; // Grade 5 (الصف الخامس الابتدائي)
  }
  if (code.startsWith('C')) {
    return MOE_CURRICULA.grade6; // Grade 6 (الصف السادس الابتدائي)
  }

  // 2. Text-Based Fallback Matching (Normalized)
  if (
    gradeText.includes('اول اعدادي') ||
    gradeText.includes('اولي اعدادي') ||
    gradeText.includes('الاول الاعدادي') ||
    gradeText.includes('1 اعدادي') ||
    gradeText.includes('prep 1') ||
    gradeText.includes('prep1') ||
    gradeText.includes('ict-p1') ||
    gradeText.includes('ict p1') ||
    gradeText.includes('grade 7') ||
    gradeText.includes('g7') ||
    gradeText.includes('1st prep')
  ) {
    return MOE_CURRICULA.prep1;
  }

  if (
    gradeText.includes('ثاني اعدادي') ||
    gradeText.includes('تانيه اعدادي') ||
    gradeText.includes('تاني اعدادي') ||
    gradeText.includes('الثاني الاعدادي') ||
    gradeText.includes('2 اعدادي') ||
    gradeText.includes('prep 2') ||
    gradeText.includes('prep2') ||
    gradeText.includes('ict-p2') ||
    gradeText.includes('grade 8') ||
    gradeText.includes('g8') ||
    gradeText.includes('2nd prep')
  ) {
    return MOE_CURRICULA.prep2;
  }

  if (
    gradeText.includes('ثالث اعدادي') ||
    gradeText.includes('تالته اعدادي') ||
    gradeText.includes('تالت اعدادي') ||
    gradeText.includes('الثالث الاعدادي') ||
    gradeText.includes('3 اعدادي') ||
    gradeText.includes('prep 3') ||
    gradeText.includes('prep3') ||
    gradeText.includes('ict-p3') ||
    gradeText.includes('grade 9') ||
    gradeText.includes('g9') ||
    gradeText.includes('3rd prep')
  ) {
    return MOE_CURRICULA.prep3;
  }

  if (
    gradeText.includes('اول ثانوي') ||
    gradeText.includes('اولي ثانوي') ||
    gradeText.includes('الاول الثانوي') ||
    gradeText.includes('1 ثانوي') ||
    gradeText.includes('sec 1') ||
    gradeText.includes('sec1') ||
    gradeText.includes('grade 10') ||
    gradeText.includes('g10')
  ) {
    return MOE_CURRICULA.sec1;
  }

  if (
    gradeText.includes('ثاني ثانوي') ||
    gradeText.includes('تانيه ثانوي') ||
    gradeText.includes('تاني ثانوي') ||
    gradeText.includes('ثانيه ثانوي') ||
    gradeText.includes('الثاني الثانوي') ||
    gradeText.includes('2 ثانوي') ||
    gradeText.includes('٢ ثانوي') ||
    gradeText.includes('بكالوريا') ||
    gradeText.includes('بكلوريا') ||
    gradeText.includes('baccalaureate') ||
    gradeText.includes('sec 2') ||
    gradeText.includes('sec2') ||
    gradeText.includes('ict-s2') ||
    gradeText.includes('ict - s2') ||
    gradeText.includes('crs-796') ||
    gradeText.includes('2nd year') ||
    gradeText.includes('programming and artificial intelligence') ||
    gradeText.includes('grade 11') ||
    gradeText.includes('g11')
  ) {
    return MOE_CURRICULA.sec2;
  }

  if (
    gradeText.includes('رابع') ||
    gradeText.includes('الرابع') ||
    gradeText.includes('grade 4') ||
    gradeText.includes('primary 4') ||
    gradeText.includes('p4')
  ) {
    return MOE_CURRICULA.grade4;
  }

  if (
    gradeText.includes('خامس') ||
    gradeText.includes('الخامس') ||
    gradeText.includes('grade 5') ||
    gradeText.includes('primary 5') ||
    gradeText.includes('p5')
  ) {
    return MOE_CURRICULA.grade5;
  }

  if (
    gradeText.includes('سادس') ||
    gradeText.includes('السادس') ||
    gradeText.includes('grade 6') ||
    gradeText.includes('primary 6') ||
    gradeText.includes('p6')
  ) {
    return MOE_CURRICULA.grade6;
  }

  // Default to Grade 4 if unspecified
  return MOE_CURRICULA.grade4;
}

/**
 * Returns all lessons for a specific grade formatted for UI dropdowns & pickers
 */
export function getGradeLessonsList(
  curriculum: GradeCurriculum,
  selectedTerm: 1 | 2 | 'all' = 'all'
): Array<{
  id: string;
  label: string;
  labelEn: string;
  unitTitle: string;
  pages?: string;
  keyTerms?: string[];
  term: number;
  lessonNumber: number;
}> {
  const result: Array<{
    id: string;
    label: string;
    labelEn: string;
    unitTitle: string;
    pages?: string;
    keyTerms?: string[];
    term: number;
    lessonNumber: number;
  }> = [];

  const includeTerm1 = selectedTerm === 'all' || selectedTerm === 1;
  const includeTerm2 = selectedTerm === 'all' || selectedTerm === 2;

  if (includeTerm1 && curriculum.terms.term1) {
    curriculum.terms.term1.units.forEach(unit => {
      unit.lessons.forEach(l => {
        result.push({
          id: l.id,
          label: l.titleAr,
          labelEn: l.titleEn,
          unitTitle: unit.unitTitleAr,
          pages: l.pages,
          keyTerms: l.keyTerms,
          term: 1,
          lessonNumber: l.lessonNumber
        });
      });
    });
  }

  if (includeTerm2 && curriculum.terms.term2) {
    curriculum.terms.term2.units.forEach(unit => {
      unit.lessons.forEach(l => {
        result.push({
          id: l.id,
          label: l.titleAr,
          labelEn: l.titleEn,
          unitTitle: unit.unitTitleAr,
          pages: l.pages,
          keyTerms: l.keyTerms,
          term: 2,
          lessonNumber: l.lessonNumber
        });
      });
    });
  }

  return result;
}

/**
 * Quick curriculum topics for voice recordings & summaries for a given grade
 */
export function getVoiceSummaryTopicsForGrade(curriculum: GradeCurriculum): Array<{ title: string; category: string }> {
  const list: Array<{ title: string; category: string }> = [];

  // Extract key lessons from Term 1 & 2
  const allLessons = getGradeLessonsList(curriculum, 'all');
  allLessons.slice(0, 6).forEach(les => {
    list.push({
      title: `${les.label} (${les.unitTitle})`,
      category: curriculum.gradeKey
    });
  });

  list.push({
    title: `🚀 ملخص شامل للمحاضرة والتكليف العملي الأخير (${curriculum.gradeNameAr})`,
    category: 'general'
  });

  return list;
}

// =========================================================================
// OFFICIAL 2026/2027 MOE ICT CURRICULUM FOR LANGUAGES (Primary 4, 5, 6 & Prep 1, 2)
// With Interactive Key Elements (العناصر والمفاهيم الأساسية المعتمدة)
// =========================================================================

export interface OfficialLessonConcept {
  id: string;
  nameAr: string;
  nameEn: string;
  category?: 'core' | 'hardware' | 'software' | 'safety' | 'practical';
}

export interface OfficialCurriculumLesson {
  id: string;
  gradeKey: 'grade4' | 'grade5' | 'grade6' | 'prep1' | 'prep2' | 'prep3' | 'sec1' | 'sec2';
  gradeNameAr: string;
  gradeNameEn: string;
  term: 1 | 2;
  unitNumber: number;
  unitTitleAr: string;
  unitTitleEn: string;
  lessonNumber: number;
  pages?: string;
  titleAr: string;
  titleEn: string;
  concepts: OfficialLessonConcept[];
  defaultHomework: string[];
  bonusChallenge: string;
  nextPrep: string[];
}

export const OFFICIAL_ICT_CURRICULUM_2026_2027: Record<string, OfficialCurriculumLesson[]> = {
  // -----------------------------------------------------------------------
  // GRADE 4 (Primary 4 Languages) - ICT 4 (2026/2027)
  // -----------------------------------------------------------------------
  grade4: [
    {
      id: 'g4_t1_l1',
      gradeKey: 'grade4',
      gradeNameAr: 'الصف الرابع الابتدائي',
      gradeNameEn: 'Grade 4 (Primary 4 Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'المحور الأول: دور تكنولوجيا المعلومات في حياتنا',
      unitTitleEn: 'Theme 1: The Role of ICT in Our Lives',
      lessonNumber: 1,
      titleAr: 'الدرس 1: المستكشف النشط (عالم الآثار ألبرت لين)',
      titleEn: 'Lesson 1: Explorer in Action (Archaeologist Albert Lin)',
      concepts: [
        { id: 'g4_l1_c1', nameAr: 'الرادار المخترق للأرض (GPR - Ground Penetrating Radar)', nameEn: 'Ground Penetrating Radar (GPR)', category: 'hardware' },
        { id: 'g4_l1_c2', nameAr: 'مقياس المغناطيسية (Magnetometer) للكشف عن المعادن', nameEn: 'Magnetometer (Detecting Metals)', category: 'hardware' },
        { id: 'g4_l1_c3', nameAr: 'نظام تحديد المواقع العالمي (GPS) واستخدام الأقمار الصناعية', nameEn: 'Global Positioning System (GPS)', category: 'hardware' },
        { id: 'g4_l1_c4', nameAr: 'أدوات الاستكشاف فوق الأرض وتحت الأرض بدون حفر', nameEn: 'Non-invasive Archaeological Surveying', category: 'core' }
      ],
      defaultHomework: [
        'كتابة جدول في الكشكول يوضح وظيفة كل من: (GPS, Magnetometer, GPR) مع رسم توضيحي بسيط.',
        'حل أسئلة كتاب الوزارة المعتمد على الدرس الأول في كشكول الحصة.',
        'تصوير ورقة الإجابة بالكشكول ورفعها عبر بوابة المتدرب للتقييم والتصحيح الذكي.'
      ],
      bonusChallenge: '🌟 بونص تفوق: تخيل أنك مستكشف يبحث عن آثار تحت الأرض، اكتب خطة من 3 أسطر تحدد فيها أي الأدوات ستستخدم أولاً ولماذا!',
      nextPrep: ['التحضير للدرس الثاني: التكنولوجيا وتطورها التاريخي والعصور الأربعة من عصر ما قبل الميكانيكا حتى عصر الإلكترونيات.']
    },
    {
      id: 'g4_t1_l2',
      gradeKey: 'grade4',
      gradeNameAr: 'الصف الرابع الابتدائي',
      gradeNameEn: 'Grade 4 (Primary 4 Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'المحور الأول: دور تكنولوجيا المعلومات في حياتنا',
      unitTitleEn: 'Theme 1: The Role of ICT in Our Lives',
      lessonNumber: 2,
      titleAr: 'الدرس 2: التكنولوجيا وتطورها التاريخي عبر العصور',
      titleEn: 'Lesson 2: Technology and Its Historical Evolution',
      concepts: [
        { id: 'g4_l2_c1', nameAr: 'عصر ما قبل الثورة الميكانيكية (Pre-mechanical Age) - الكتابة والصور والرموز الهيروغليفية', nameEn: 'Pre-mechanical Age (3000 BC - 1450 AD)', category: 'core' },
        { id: 'g4_l2_c2', nameAr: 'عصر الثورة الميكانيكية (Mechanical Age) - الطباعة والآلة الكاتبة وآلة باسكالين', nameEn: 'Mechanical Age (Printing Press, Pascaline)', category: 'core' },
        { id: 'g4_l2_c3', nameAr: 'عصر الثورة الكهروميكانيكية (Electro-mechanical Age) - التلغراف وخطوط الهاتف وبدايات الكمبيوتر', nameEn: 'Electro-mechanical Age (Telegraph, Telephone)', category: 'core' },
        { id: 'g4_l2_c4', nameAr: 'عصر الثورة الإلكترونية والمعلوماتية (Electronic Age) - الحواسيب الشخصية والأقمار الصناعية والإنترنت', nameEn: 'Electronic Age (Personal Computers, Satellites)', category: 'core' }
      ],
      defaultHomework: [
        'رسم خط زمني (Timeline) في الكشكول يضم العصور الأربعة للتكنولوجيا مع ذكر اختراع واحد لكل عصر.',
        'حل أسئلة مراجعة التطور التكنولوجي وتصوير الكشكول ورفعه على البوابة.'
      ],
      bonusChallenge: '🌟 بونص متميز: ابحث عن مخترع آلة "باسكالين Pascaline" واكتب في سطرين كيف ساعدت في علم الحساب.',
      nextPrep: ['التحضير للدرس الثالث: مكونات جهاز الكمبيوتر (وحدات الإدخال والإخراج).']
    },
    {
      id: 'g4_t1_l3',
      gradeKey: 'grade4',
      gradeNameAr: 'الصف الرابع الابتدائي',
      gradeNameEn: 'Grade 4 (Primary 4 Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'المحور الأول: دور تكنولوجيا المعلومات في حياتنا',
      unitTitleEn: 'Theme 1: The Role of ICT in Our Lives',
      lessonNumber: 3,
      titleAr: 'الدرس 3: مكونات جهاز الكمبيوتر (العتاد ووحدات الإدخال والإخراج)',
      titleEn: 'Lesson 3: Components of Computer Systems (Hardware, Input & Output)',
      concepts: [
        { id: 'g4_l3_c1', nameAr: 'وحدات الإدخال (Input Devices): لوحة المفاتيح، الفأرة، الميكروفون، الكاميرا، الماسح الضوئي Scanner', nameEn: 'Input Devices (Keyboard, Mouse, Mic, Camera, Scanner)', category: 'hardware' },
        { id: 'g4_l3_c2', nameAr: 'وحدات الإخراج (Output Devices): الشاشة، مكبرات الصوت Speakers، مركب الكلام Speech Synthesizer، شاشة برايل الطرفية', nameEn: 'Output Devices (Screen, Speakers, Speech Synthesizer, Braille)', category: 'hardware' },
        { id: 'g4_l3_c3', nameAr: 'مكونات الكيسة (Hardware Parts): اللوحة الأم Motherboard، المعالج CPU، مزود الطاقة Power Supply، الذاكرة RAM، القرص الصلب Hard Disk', nameEn: 'Case Hardware (Motherboard, CPU, Power Supply, RAM, HDD)', category: 'hardware' },
        { id: 'g4_l3_c4', nameAr: 'دورة معالجة البيانات: إدخال البيانات Data -> معالجة بالمخيخ CPU -> إخراج المعلومات Information', nameEn: 'Data Processing Cycle (Input Data -> CPU -> Output Information)', category: 'core' }
      ],
      defaultHomework: [
        'كتابة جدول في الكشكول للمقارنة بين وحدات الإدخال (Input) ووحدات الإخراج (Output).',
        'رسم وتوثيق أسماء مكونات الكيسة الخمسة (Power Supply, Motherboard, CPU, RAM, Hard Disk) بالإنجليزي والعربي.',
        'تصوير صفحات الكشكول ورفعها عبر بوابة المتدرب الذكية.'
      ],
      bonusChallenge: '🌟 بونص عملي: تسجيل فويس قصير أو فيديو تشرح فيه بصوتك الفرق بين Data و Information وتسمي 3 وحدات إدخال.',
      nextPrep: ['التحضير للدرس الرابع: البرمجيات وأنظمة التشغيل (Software & Operating Systems).']
    },
    {
      id: 'g4_t1_l4',
      gradeKey: 'grade4',
      gradeNameAr: 'الصف الرابع الابتدائي',
      gradeNameEn: 'Grade 4 (Primary 4 Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'المحور الأول: دور تكنولوجيا المعلومات في حياتنا',
      unitTitleEn: 'Theme 1: The Role of ICT in Our Lives',
      lessonNumber: 4,
      titleAr: 'الدرس 4: البرمجيات وأنظمة التشغيل (Software & Operating Systems)',
      titleEn: 'Lesson 4: Software and Operating Systems',
      concepts: [
        { id: 'g4_l4_c1', nameAr: 'نظام التشغيل (Operating System - Windows) ودوره كوسيط بين المستخدم والعتاد', nameEn: 'Operating System (OS Role & Windows)', category: 'software' },
        { id: 'g4_l4_c2', nameAr: 'وحدة المعالجة المركزية (CPU) عقل الكمبيوتر ومسؤولية معالجة الأوامر', nameEn: 'CPU (Brain of Computer & Command Processing)', category: 'hardware' },
        { id: 'g4_l4_c3', nameAr: 'البرمجيات التطبيقية (Application Software) مثل Word, PowerPoint, المتصفحات والألعاب', nameEn: 'Applications Software (MS Word, PowerPoint, Browsers)', category: 'software' },
        { id: 'g4_l4_c4', nameAr: 'مخطط تدفق الأوامر: المستخدم -> التطبيق -> نظام التشغيل OS -> المعالج CPU -> الشاشة', nameEn: 'Software Execution Flow to CPU', category: 'core' }
      ],
      defaultHomework: [
        'كتابة خطوات ما يحدث عند كتابة حرف في برنامج Word حتى يظهر على الشاشة في الكشكول.',
        'حل تدريبات الدرس الرابع بالكشكول وتصويرها لرفعها على البوابة.'
      ],
      bonusChallenge: '🌟 بونص ذكاء: اذكر اسم نظامي تشغيل غير الويندوز يُستخدمان في الهواتف الذكية.',
      nextPrep: ['التحضير للدرس الخامس: التكنولوجيا المساعدة ودعم ذوي الهمم (Assistive Technology).']
    },
    {
      id: 'g4_t1_l5',
      gradeKey: 'grade4',
      gradeNameAr: 'الصف الرابع الابتدائي',
      gradeNameEn: 'Grade 4 (Primary 4 Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'المحور الأول: دور تكنولوجيا المعلومات في حياتنا',
      unitTitleEn: 'Theme 1: The Role of ICT in Our Lives',
      lessonNumber: 5,
      titleAr: 'الدرس 5: التكنولوجيا المساعدة ودعم أصحاب الهمم (Assistive Technology)',
      titleEn: 'Lesson 5: Supporting People of Determination with Assistive Technology',
      concepts: [
        { id: 'g4_l5_c1', nameAr: 'برمجيات تكبير الشاشة (Screen Magnification Software) لضعاف البصر', nameEn: 'Screen Magnification Software', category: 'software' },
        { id: 'g4_l5_c2', nameAr: 'برمجيات التواصل البديل (Alternative Communication Software) لفاقدي النطق', nameEn: 'Alternative Communication Software', category: 'software' },
        { id: 'g4_l5_c3', nameAr: 'سماعات الأذن الرقمية وبرامج معالجة السمع الذكية', nameEn: 'Digital Hearing Aids', category: 'hardware' },
        { id: 'g4_l5_c4', nameAr: 'الأطراف الاصطناعية الذكية والكراسي المتحركة الكهربائية والمستكشف ألبرت لين', nameEn: 'Smart Prosthetics & Wheelchairs (Albert Lin)', category: 'hardware' }
      ],
      defaultHomework: [
        'كتابة 3 أمثلة للتكنولوجيا المساعدة وكيف تفيد الطلاب في حياتهم اليومية بالكشكول.',
        'تصوير واجب الكشكول ورفعه على بوابة المتدرب.'
      ],
      bonusChallenge: '🌟 بونص ابتكار: اقترح فكرة جهاز ذكي جديد يساعد زميلك الكفيف في المدرسة.',
      nextPrep: ['التحضير للدرس السادس: مشكلات شائعة لتكنولوجيا المعلومات وحلولها الخطوة بخطوة.']
    },
    {
      id: 'g4_t1_l6',
      gradeKey: 'grade4',
      gradeNameAr: 'الصف الرابع الابتدائي',
      gradeNameEn: 'Grade 4 (Primary 4 Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'المحور الأول: دور تكنولوجيا المعلومات في حياتنا',
      unitTitleEn: 'Theme 1: The Role of ICT in Our Lives',
      lessonNumber: 6,
      titleAr: 'الدرس 6: مشكلات شائعة لتكنولوجيا المعلومات وطرق حلها (Troubleshooting)',
      titleEn: 'Lesson 6: Common ICT Problems and Troubleshooting Solutions',
      concepts: [
        { id: 'g4_l6_c1', nameAr: 'مشكلة عدم فتح أحد التطبيقات (إغلاقه عبر إدارة المهام، تحديث البرنامج، إعادة تشغيل الجهاز)', nameEn: 'App Not Opening Troubleshooting', category: 'practical' },
        { id: 'g4_l6_c2', nameAr: 'مشكلة توقف مؤشر الفأرة أو لوحة المفاتيح (فحص كابل USB، إعادة التشغيل، التأكد من البطارية)', nameEn: 'Mouse / Keyboard Not Responding', category: 'practical' },
        { id: 'g4_l6_c3', nameAr: 'مشكلة تجمد الشاشة (Screen Freeze) والضغط على Ctrl + Alt + Delete', nameEn: 'Screen Freeze & Force Quit', category: 'practical' },
        { id: 'g4_l6_c4', nameAr: 'مشكلة انقطاع الإنترنت (فحص اتصال Wi-Fi، كابل الراوتر، إعادة تشغيل جهاز الراوتر)', nameEn: 'No Internet Connection Solutions', category: 'practical' }
      ],
      defaultHomework: [
        'كتابة جدول في الكشكول يضم 3 مشكلات للكمبيوتر والحل المقترح لكل مشكلة خطوة بخطوة.',
        'حل تدريبات كتاب المدرسة وتصوير صفحات الإجابة.'
      ],
      bonusChallenge: '🌟 بونص عملي: طبق خطوة إعادة تشغيل الراوتر في المنزل واكتب ماذا لاحظت في الأضواء.',
      nextPrep: ['التحضير للدرس السابع: جمع البيانات وتحليلها ورسم المخططات البيانية ببرنامج Excel.']
    },
    {
      id: 'g4_t1_l7',
      gradeKey: 'grade4',
      gradeNameAr: 'الصف الرابع الابتدائي',
      gradeNameEn: 'Grade 4 (Primary 4 Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'المحور الأول: دور تكنولوجيا المعلومات في حياتنا',
      unitTitleEn: 'Theme 1: The Role of ICT in Our Lives',
      lessonNumber: 7,
      titleAr: 'الدرس 7: جمع البيانات وتحليلها والتعبير عنها برسم بياني (Data & Graphs)',
      titleEn: 'Lesson 7: Collecting, Analyzing Data and Graphing with Excel',
      concepts: [
        { id: 'g4_l7_c1', nameAr: 'مصادر جمع البيانات (الاستطلاعات Surveys، التجارب، المقابلات الشخصية، الكتب الموثوقة)', nameEn: 'Data Collection Sources (Surveys, Experiments)', category: 'core' },
        { id: 'g4_l7_c2', nameAr: 'تحليل البيانات ومراجعتها واستبعاد المعلومات غير الدقيقة', nameEn: 'Data Analysis & Verification', category: 'core' },
        { id: 'g4_l7_c3', nameAr: 'الرسم البياني العمودي (Bar Chart) للتعبير عن النتائج بوضوح', nameEn: 'Bar Charts Presentation', category: 'software' },
        { id: 'g4_l7_c4', nameAr: 'تطبيق عملي باستخدام برنامج Microsoft Excel لإنشاء جدول ورسم بياني', nameEn: 'Excel Hands-on Chart Creation', category: 'practical' }
      ],
      defaultHomework: [
        'جمع بيانات سريعة عن الأجهزة المفضلة لأفراد أسرتك (موبايل، لابتوب، تابلت) ورسم عمود بياني في الكشكول.',
        'تصوير الرسم البياني بالكشكول ورفعه على البوابة.'
      ],
      bonusChallenge: '🌟 بونص متميز: فتح ملف Excel على الكمبيوتر وتجربة إدراج رسم بياني وتصوير الشاشة.',
      nextPrep: ['التحضير للدرس الثامن: إعداد التقارير لنتائج الأبحاث وعروض PowerPoint.']
    },
    {
      id: 'g4_t1_l8',
      gradeKey: 'grade4',
      gradeNameAr: 'الصف الرابع الابتدائي',
      gradeNameEn: 'Grade 4 (Primary 4 Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'المحور الأول: دور تكنولوجيا المعلومات في حياتنا',
      unitTitleEn: 'Theme 1: The Role of ICT in Our Lives',
      lessonNumber: 8,
      titleAr: 'الدرس 8: إعداد ومشاركة التقارير لنتائج الأبحاث (Reporting Findings)',
      titleEn: 'Lesson 8: Preparing and Reporting Research Findings',
      concepts: [
        { id: 'g4_l8_c1', nameAr: 'العروض التقديمية (PowerPoint Presentations) وتنظيم الشرائح والألوان والخطوط', nameEn: 'PowerPoint Slide Presentations', category: 'software' },
        { id: 'g4_l8_c2', nameAr: 'مقاطع الفيديو التعليمية والتسجيلات الصوتية لشرح النتائج', nameEn: 'Educational Video & Voice Clips', category: 'core' },
        { id: 'g4_l8_c3', nameAr: 'الملصقات الإعلانية الرقمية والورقية (Posters) لجذب الانتباه', nameEn: 'Digital Posters & Visual Aids', category: 'practical' },
        { id: 'g4_l8_c4', nameAr: 'المقالات الرقمية والمدونات (Blogs) ومواقع التواصل لنشر المعرفة باحترافية', nameEn: 'Digital Blogs & Safe Publishing', category: 'core' }
      ],
      defaultHomework: [
        'تصميم ملصق ورقي أو شريحة باوربوينت في الكشكول تعرض فكرة مشروع رقمي صغير.',
        'حل تدريبات مراجعة المحور الأول كاملاً في الكشكول ورفع الصور.'
      ],
      bonusChallenge: '🌟 بونص إبداعي: فتح PowerPoint وعمل شريحة واحدة بها عنوانك وصورة وتنسيق جميل.',
      nextPrep: ['التحضير للمحور الثاني: احتياطات السلامة والأمان الرقمي على شبكة الإنترنت.']
    }
  ],

  // -----------------------------------------------------------------------
  // GRADE 5 (Primary 5 Languages) - ICT 5 (2026/2027)
  // -----------------------------------------------------------------------
  grade5: [
    {
      id: 'g5_t1_l1',
      gradeKey: 'grade5',
      gradeNameAr: 'الصف الخامس الابتدائي',
      gradeNameEn: 'Grade 5 (Primary 5 Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'المحور الأول: دور تكنولوجيا المعلومات في حياتنا اليومية',
      unitTitleEn: 'Theme 1: ICT in Daily Life',
      lessonNumber: 1,
      titleAr: 'الدرس 1: المستكشف النشط (عالم الآثار فريد هيبرت)',
      titleEn: 'Lesson 1: Explorer in Action (Archaeologist Fred Hiebert)',
      concepts: [
        { id: 'g5_l1_c1', nameAr: 'استخدام برامج Microsoft Word و Excel و PowerPoint في توثيق الأبحاث والبعثات', nameEn: 'Office Suite in Archaeological Research', category: 'software' },
        { id: 'g5_l1_c2', nameAr: 'أدوات التواصل الرقمي: البريد الإلكتروني، تطبيق WhatsApp، مكالمات Zoom الافتراضية', nameEn: 'Digital Communication (Zoom, WhatsApp, Email)', category: 'core' },
        { id: 'g5_l1_c3', nameAr: 'الجولات الافتراضية (Virtual Tours) واستكشاف المتاحف عن بُعد', nameEn: 'Virtual Museum Tours', category: 'core' },
        { id: 'g5_l1_c4', nameAr: 'الاستفادة من بنك المعرفة المصري (EKB) في التعليم والتدريب للطلاب', nameEn: 'Egyptian Knowledge Bank (EKB) in Learning', category: 'core' }
      ],
      defaultHomework: [
        'كتابة 3 أدوات رقمية استخدمها فريد هيبرت في التواصل مع زملائه وتوثيق اكتشافاته بالكشكول.',
        'تصوير صفحات الكشكول ورفعها عبر البوابة الذكية.'
      ],
      bonusChallenge: '🌟 بونص متميز: زيارة موقع بنك المعرفة المصري وكتابة اسم كتاب أو درس تصفحته هناك.',
      nextPrep: ['التحضير للدرس الثاني: الأدوات والملحقات الرقمية (Accessories) ووحدات قياس البيانات.']
    },
    {
      id: 'g5_t1_l2',
      gradeKey: 'grade5',
      gradeNameAr: 'الصف الخامس الابتدائي',
      gradeNameEn: 'Grade 5 (Primary 5 Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'المحور الأول: دور تكنولوجيا المعلومات في حياتنا اليومية',
      unitTitleEn: 'Theme 1: ICT in Daily Life',
      lessonNumber: 2,
      titleAr: 'الدرس 2: ملحقات الكمبيوتر وأدوات الشبكات ووحدات القياس (Accessories & Units)',
      titleEn: 'Lesson 2: Computer Network Accessories & Storage Units',
      concepts: [
        { id: 'g5_l2_c1', nameAr: 'الراوتر (Router) وكابل الإيثرنت (Ethernet Cable) ومنفذ الإيثرنت (Ethernet Port)', nameEn: 'Router, Ethernet Cable & Port', category: 'hardware' },
        { id: 'g5_l2_c2', nameAr: 'القرص الصلب الخارجي (External Hard Drive) وذاكرة الفلاشة (Flash Memory)', nameEn: 'External HDD & USB Flash Memory', category: 'hardware' },
        { id: 'g5_l2_c3', nameAr: 'وحدات قياس البيانات: Bit, Byte (8 Bits), KB, MB, GB, TB بالترتيب التصاعدي', nameEn: 'Data Units (Bit, Byte, KB, MB, GB, TB)', category: 'core' },
        { id: 'g5_l2_c4', nameAr: 'وحدة قياس سرعة الإنترنت: ميجابت في الثانية (Mbps - Megabits per second)', nameEn: 'Network Speed Units (Mbps)', category: 'core' }
      ],
      defaultHomework: [
        'كتابة سلم وحدات القياس التصاعدي من Bit إلى TB في الكشكول وتوضيح كم بت في البايت الواحد.',
        'المقارنة بين كابل الإيثرنت وشبكة Wi-Fi اللاسلكية من حيث السرعة والاستقرار.',
        'تصوير الكشكول ورفعه على البوابة.'
      ],
      bonusChallenge: '🌟 بونص حسابي: إذا كانت لديك فلاشة مساحتها 16 جيجابايت، احسب كم ميجابايت تقريبًا بداخلها!',
      nextPrep: ['التحضير للدرس الثالث: الشبكات ومفاهيم الإنترنت والإنترانت (LAN, WAN, Internet vs Intranet).']
    },
    {
      id: 'g5_t1_l3',
      gradeKey: 'grade5',
      gradeNameAr: 'الصف الخامس الابتدائي',
      gradeNameEn: 'Grade 5 (Primary 5 Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'المحور الأول: دور تكنولوجيا المعلومات في حياتنا اليومية',
      unitTitleEn: 'Theme 1: ICT in Daily Life',
      lessonNumber: 3,
      titleAr: 'الدرس 3: شبكات الحاسوب والإنترنت والإنترانت (Networks, Internet & Intranet)',
      titleEn: 'Lesson 3: Computer Networks, Internet, Intranet & IoT',
      concepts: [
        { id: 'g5_l3_c1', nameAr: 'الشبكة المحلية (LAN - Local Area Network) في معمل المدرسة أو المنزل', nameEn: 'Local Area Network (LAN)', category: 'core' },
        { id: 'g5_l3_c2', nameAr: 'شبكة الإنترنت المفتوحة (Internet) مقابل شبكة الإنترانت المغلقة (Intranet)', nameEn: 'Internet vs Intranet Differences', category: 'core' },
        { id: 'g5_l3_c3', nameAr: 'شبكة الويب العالمية (World Wide Web - WWW) ودورها في تصفح المواقع', nameEn: 'World Wide Web (WWW)', category: 'software' },
        { id: 'g5_l3_c4', nameAr: 'إنترنت الأشياء (IoT - Internet of Things) والبلوتوث (Bluetooth) والأجهزة المنزلية الذكية', nameEn: 'Internet of Things (IoT) & Bluetooth', category: 'hardware' }
      ],
      defaultHomework: [
        'كتابة جدول مقارنة دقيق بين Internet و Intranet في الكشكول.',
        'كتابة مثالين على أجهزة تدعم تقنية إنترنت الأشياء (IoT) في المنزل الذكي.',
        'تصوير الكشكول ورفعه على بوابة المتدرب.'
      ],
      bonusChallenge: '🌟 بونص تكنولوجي: كيف تساعد تقنية إنترنت الأشياء الأشخاص ضعاف البصر داخل منازلهم؟',
      nextPrep: ['التحضير للدرس الرابع: أدوات التواصل والعمل الجماعي الرقمي.']
    }
  ],

  // -----------------------------------------------------------------------
  // GRADE 6 (Primary 6 Languages) - ICT 6 (2026/2027)
  // -----------------------------------------------------------------------
  grade6: [
    {
      id: 'g6_t1_l1',
      gradeKey: 'grade6',
      gradeNameAr: 'الصف السادس الابتدائي',
      gradeNameEn: 'Grade 6 (Primary 6 Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'الوحدة الأولى: شبكات الحاسوب وأدوات الذكاء الاصطناعي',
      unitTitleEn: 'Unit 1: Computer Networks & AI Tools',
      lessonNumber: 1,
      titleAr: 'الدرس 1: المستكشف النشط (المطور كارتيك ساوهني)',
      titleEn: 'Lesson 1: Explorer in Action (Developer Kartik Sawhney)',
      concepts: [
        { id: 'g6_l1_c1', nameAr: 'التكنولوجيا المساعدة المتقدمة وتطوير منصات رقمية تدعم فاقدي البصر', nameEn: 'Advanced Assistive Platforms for Visually Impaired', category: 'software' },
        { id: 'g6_l1_c2', nameAr: 'تحويل الرسوم البيانية والمعادلات الرياضية المعقدة إلى رموز صوتية وبرايل', nameEn: 'STEM to Audio & Braille Conversion', category: 'core' },
        { id: 'g6_l1_c3', nameAr: 'استخدام تطبيقات الذكاء الاصطناعي في قراءة النصوص والتعرف على العناصر بالصور', nameEn: 'AI Computer Vision & Screen Readers', category: 'software' },
        { id: 'g6_l1_c4', nameAr: 'ريادة الأعمال التكنولوجية وحلول الدمج الشامل في التعليم والعمل', nameEn: 'Inclusive EdTech & Social Impact', category: 'core' }
      ],
      defaultHomework: [
        'كتابة ملخص في الكشكول يوضح إنجازات كارتيك ساوهني وكيف طوّر أدوات قراءة الرسوم الرياضية للمكفوفين.',
        'تصوير الكشكول ورفعه عبر البوابة للتصحيح الذكي.'
      ],
      bonusChallenge: '🌟 بونص متميز: ابحث عن اسم منصة I-Stem التي شارك كارتيك في تأسيسها واكتب هدفها في سطرين.',
      nextPrep: ['التحضير للدرس الثاني: أجهزة شبكات الكمبيوتر (المودم، المحول، الراوتر، الشبكات السلكية واللاسلكية).']
    },
    {
      id: 'g6_t1_l2',
      gradeKey: 'grade6',
      gradeNameAr: 'الصف السادس الابتدائي',
      gradeNameEn: 'Grade 6 (Primary 6 Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'الوحدة الأولى: شبكات الحاسوب وأدوات الذكاء الاصطناعي',
      unitTitleEn: 'Unit 1: Computer Networks & AI Tools',
      lessonNumber: 2,
      titleAr: 'الدرس 2: أجهزة شبكات الكمبيوتر والتكنولوجيا المتقدمة (Network Hardware & Smart Tech)',
      titleEn: 'Lesson 2: Computer Network Devices (Modem, Switch, Router & Smart Tech)',
      concepts: [
        { id: 'g6_l2_c1', nameAr: 'الشبكات السلكية (Wired Networks - كابلات Ethernet) مقابل اللاسلكية (Wireless Networks - Wi-Fi)', nameEn: 'Wired vs Wireless Networks', category: 'hardware' },
        { id: 'g6_l2_c2', nameAr: 'المودم (Modem) ودوره في تحويل إشارات مزود الخدمة ISP إلى إشارات رقمية', nameEn: 'Modem (ISP Signal Conversion)', category: 'hardware' },
        { id: 'g6_l2_c3', nameAr: 'المحول الذكي (Switch) لإرسال البيانات إلى الجهاز المقصود تحديداً عبر عنوان MAC', nameEn: 'Switch (Intelligent Data Routing via MAC)', category: 'hardware' },
        { id: 'g6_l2_c4', nameAr: 'الراوتر (Router) وتوصيل الأجهزة بشبكة الإنترنت وتوزيع عناوين IP', nameEn: 'Router (IP Distribution & Internet Access)', category: 'hardware' },
        { id: 'g6_l2_c5', nameAr: 'مقدمة في الذكاء الاصطناعي (AI)، الواقع الافتراضي (VR)، والواقع المعزز (AR)', nameEn: 'Emerging Tech: AI, VR & AR Integration', category: 'core' }
      ],
      defaultHomework: [
        'كتابة الفروق الجوهرية بين المودم (Modem) والمحول (Switch) والراوتر (Router) في الكشكول مع رسم توضيحي.',
        'توضيح الفرق بين الشبكة السلكية والشبكة اللاسلكية في جدول.',
        'تصوير صفحات الكشكول ورفعها عبر البوابة للتقييم الفوري.'
      ],
      bonusChallenge: '🌟 بونص تطبيقي: افحص الراوتر والمودم في منزلك واكتب نوع التوصيل (سلكي أم لاسلكي) وعدد المنافذ فيه.',
      nextPrep: ['التحضير للدرس الثالث: التكنولوجيا المتقدمة وتطبيقات الذكاء الاصطناعي والواقع المعزز في حياتنا اليومية.']
    },
    {
      id: 'g6_t1_l7',
      gradeKey: 'grade6',
      gradeNameAr: 'الصف السادس الابتدائي',
      gradeNameEn: 'Grade 6 (Primary 6 Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'الوحدة الأولى: شبكات الحاسوب وأدوات الذكاء الاصطناعي',
      unitTitleEn: 'Unit 1: Computer Networks & AI Tools',
      lessonNumber: 7,
      titleAr: 'الدرس 7: أنظمة تشغيل الحواسيب والهواتف (Operating Systems)',
      titleEn: 'Lesson 7: Desktop & Mobile Operating Systems',
      concepts: [
        { id: 'g6_l7_c1', nameAr: 'أنظمة تشغيل الحواسيب: Windows, macOS, Linux (مفتوح المصدر)', nameEn: 'Desktop OS (Windows, macOS, Open-Source Linux)', category: 'software' },
        { id: 'g6_l7_c2', nameAr: 'أنظمة تشغيل الهواتف الذكية: Android, iOS وإدارة التطبيقات والأذونات', nameEn: 'Mobile OS (Android & Apple iOS)', category: 'software' },
        { id: 'g6_l7_c3', nameAr: 'أنظمة تشغيل أجهزة الروبوت (ROS - Robot Operating System)', nameEn: 'Robot Operating Systems (ROS)', category: 'software' },
        { id: 'g6_l7_c4', nameAr: 'الفرق بين البرمجيات مغلقة المصدر ومفتوحة المصدر (Closed vs Open Source)', nameEn: 'Open Source vs Closed Source Software', category: 'core' }
      ],
      defaultHomework: [
        'كتابة مقارنة بين نظام Windows ونظام Linux من حيث المصدر والترخيص في الكشكول.',
        'تصوير الكشكول ورفعه على البوابة.'
      ],
      bonusChallenge: '🌟 بونص متميز: اذكر 3 مميزات لنظام التشغيل مفتوح المصدر (Open-Source) ولماذا يفضله المبرمجون.',
      nextPrep: ['التحضير للدرس الثامن: تصميم صفحات الويب التفاعلية بلغة ترميز النصوص التشعبية HTML.']
    },
    {
      id: 'g6_t1_l8',
      gradeKey: 'grade6',
      gradeNameAr: 'الصف السادس الابتدائي',
      gradeNameEn: 'Grade 6 (Primary 6 Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'الوحدة الأولى: شبكات الحاسوب وأدوات الذكاء الاصطناعي',
      unitTitleEn: 'Unit 1: Computer Networks & AI Tools',
      lessonNumber: 8,
      titleAr: 'الدرس 8: تصميم وبرمجة صفحات الويب بلغة HTML',
      titleEn: 'Lesson 8: Designing Webpages with HTML',
      concepts: [
        { id: 'g6_l8_c1', nameAr: 'مفهوم لغة HTML (HyperText Markup Language) لهيكلة صفحات الإنترنت', nameEn: 'HTML (HyperText Markup Language) Fundamentals', category: 'software' },
        { id: 'g6_l8_c2', nameAr: 'هيكل الصفحة الأساسي: الوسوم <html> و <head> و <title> و <body>', nameEn: 'Basic Document Structure (html, head, title, body)', category: 'software' },
        { id: 'g6_l8_c3', nameAr: 'وسوم العناوين الرئيسية والفرعية: من <h1> الأكبر حتى <h6> الأصغر', nameEn: 'Heading Tags (h1 through h6)', category: 'software' },
        { id: 'g6_l8_c4', nameAr: 'وسم الفقرة <p> ووسوم التنسيق: <strong> للخط العريض و <em> للخط المائل', nameEn: 'Paragraph <p> & Text Styling (strong, em)', category: 'software' },
        { id: 'g6_l8_c5', nameAr: 'القوائم النقطية <ul> والمرقمة <ol> وعناصر القائمة <li>', nameEn: 'Lists (ul, ol, li elements)', category: 'software' }
      ],
      defaultHomework: [
        'كتابة كود صفحة HTML بسيطة في الكشكول تحتوي على: عنوان h1 باسمك، فقرة p، وقائمة بـ 3 هوايات.',
        'تصوير الكود المكتوب في الكشكول ورفعه عبر بوابة المتدرب للتصحيح والحصول على النجوم.'
      ],
      bonusChallenge: '🌟 بونص برمجي عملي: إنشاء ملف بامتداد .html على جهاز الكمبيوتر وفتحه بمتصفح Chrome وتصوير الشاشة!',
      nextPrep: ['التحضير للوحدة الثانية: الأمن السيبراني وطرق الحماية والمصادقة متعددة العوامل 2FA.']
    }
  ],

  // -----------------------------------------------------------------------
  // PREP 1 (Grade 7 Languages) - ICT & AI (المنهج المعتمد رسمياً 2024-2027)
  // -----------------------------------------------------------------------
  prep1: [
    {
      id: 'p1_t1_l1',
      gradeKey: 'prep1',
      gradeNameAr: 'الصف الأول الإعدادي',
      gradeNameEn: 'Prep 1 (ICT & AI Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'المحور الأول: التكنولوجيا الخضراء والتحول الرقمي وأنظمة التشغيل',
      unitTitleEn: 'Unit 1: Green Tech, Digital Transformation & OS',
      lessonNumber: 1,
      titleAr: 'الدرس 1: التكنولوجيا الخضراء (Green Technology) والاستدامة البيئية',
      titleEn: 'Lesson 1: Green Technology & Environmental Sustainability',
      concepts: [
        { id: 'p1_l1_c1', nameAr: 'مفهوم التكنولوجيا الخضراء (Green Tech) واستخدام التقنيات الصديقة للبيئة', nameEn: 'Green Technology Core Concepts & Sustainability', category: 'core' },
        { id: 'p1_l1_c2', nameAr: 'الحد من النفايات الإلكترونية (E-Waste Management) وإعادة تدوير الأجهزة القديمة', nameEn: 'Electronic Waste (E-Waste) Reduction & Recycling', category: 'safety' },
        { id: 'p1_l1_c3', nameAr: 'ترشيد استهلاك الطاقة في مراكز البيانات والحواسيب الخضراء (Green Computing)', nameEn: 'Energy Efficiency in Data Centers & Green Computing', category: 'hardware' },
        { id: 'p1_l1_c4', nameAr: 'دور الذكاء الاصطناعي وإنترنت الأشياء في مراقبة المناخ وحماية الموارد الطبيعية', nameEn: 'AI & IoT in Climate Monitoring & Resource Optimization', category: 'core' }
      ],
      defaultHomework: [
        'كتابة تقرير قصير في الكشكول يوضح 3 ممارسات يومية لتطبيق التكنولوجيا الخضراء في استخدام الأجهزة الذكية.',
        'تعريف النفايات الإلكترونية (E-Waste) وكيف يمكن التخلص منها بأمان.',
        'تصوير صفحات الكشكول ورفعها عبر البوابة الذكية.'
      ],
      bonusChallenge: '🌟 بونص متميز: ابحث عن مشروع محطة طاقة شمسية ذكية في مصر تعمل بالذكاء الاصطناعي واكتب اسمها في سطرين.',
      nextPrep: ['التحضير للدرس الثاني: التحول الرقمي (Digital Transformation) وتطبيقاته الحكومية والتعليمية.']
    },
    {
      id: 'p1_t1_l2',
      gradeKey: 'prep1',
      gradeNameAr: 'الصف الأول الإعدادي',
      gradeNameEn: 'Prep 1 (ICT & AI Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'المحور الأول: التكنولوجيا الخضراء والتحول الرقمي وأنظمة التشغيل',
      unitTitleEn: 'Unit 1: Green Tech, Digital Transformation & OS',
      lessonNumber: 2,
      titleAr: 'الدرس 2: التحول الرقمي (Digital Transformation) وتطبيقاته في المجتمع',
      titleEn: 'Lesson 2: Digital Transformation & Smart Societal Applications',
      concepts: [
        { id: 'p1_l2_c1', nameAr: 'مفهوم التحول الرقمي والانتقال من الإجراءات الورقية إلى المنصات الرقمية السحابية', nameEn: 'Digital Transformation & Paperless Smart Workflows', category: 'core' },
        { id: 'p1_l2_c2', nameAr: 'منصة مصر الرقمية (Digital Egypt) والخدمات الحكومية الإلكترونية المتكاملة', nameEn: 'Digital Egypt Platform & E-Government Services', category: 'software' },
        { id: 'p1_l2_c3', nameAr: 'منظومة الدفع والتحصيل الإلكتروني (E-Payment, فوري، كروت ميزة، محافظ الهاتف)', nameEn: 'Digital Payments & Fintech (Meeza, E-Wallets, POS)', category: 'core' },
        { id: 'p1_l2_c4', nameAr: 'الأمن الرقمي والشمول المالي وحماية الخصوصية للمواطنين', nameEn: 'Financial Inclusion & Digital Citizen Privacy', category: 'safety' }
      ],
      defaultHomework: [
        'كتابة 3 خدمات حكومية يمكن إنجازها عبر بوابة مصر الرقمية في كشكول التدريب.',
        'مقارنة بين الدفع النقدي التقليدي والدفع الإلكتروني عبر المحافظ الذكية من حيث الأمان والسرعة.',
        'تصوير الكشكول ورفعه على البوابة.'
      ],
      bonusChallenge: '🌟 بونص تقني: اكتب اسم الهيئة الرسمية المسؤولة عن حماية المستهلك والمعاملات المالية الرقمية في مصر.',
      nextPrep: ['التحضير للدرس الثالث: أنظمة التشغيل الحديثة (Windows, Linux, Android, iOS) وإدارتها.']
    },
    {
      id: 'p1_t1_l3',
      gradeKey: 'prep1',
      gradeNameAr: 'الصف الأول الإعدادي',
      gradeNameEn: 'Prep 1 (ICT & AI Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'المحور الأول: التكنولوجيا الخضراء والتحول الرقمي وأنظمة التشغيل',
      unitTitleEn: 'Unit 1: Green Tech, Digital Transformation & OS',
      lessonNumber: 3,
      titleAr: 'الدرس 3: أنظمة التشغيل الحديثة وإدارة موارد الحاسوب (Operating Systems)',
      titleEn: 'Lesson 3: Operating Systems Architecture & Resource Management',
      concepts: [
        { id: 'p1_l3_c1', nameAr: 'وظائف نظام التشغيل الأساسية: إدارة المعالج، الذاكرة، وحدات التخزين، الملحقات، وأمان النظام', nameEn: 'Core OS Functions: CPU, Memory, Storage & Security', category: 'software' },
        { id: 'p1_l3_c2', nameAr: 'مقارنة بين أنظمة تشغيل الحواسيب (Windows, Linux) وأنظمة تشغيل الهواتف (Android, iOS)', nameEn: 'Desktop OS (Windows/Linux) vs Mobile OS (Android/iOS)', category: 'software' },
        { id: 'p1_l3_c3', nameAr: 'واجهة المستخدم الرسومية (GUI) مقابل سطر الأوامر (Command Line Interface - CLI)', nameEn: 'GUI vs Command Line Interface (CLI)', category: 'software' },
        { id: 'p1_l3_c4', nameAr: 'هيكلة نظام الملفات (File Systems) وتنظيم الدلائل والأقراص الصلبة', nameEn: 'File System Hierarchy & Storage Management', category: 'software' }
      ],
      defaultHomework: [
        'عمل جدول مقارنة شامل بين Windows و Android في كشكول الحصة.',
        'كتابة الفرق بين واجهة GUI وسطر الأوامر CLI.',
        'تصوير الكشكول ورفعه عبر البوابة.'
      ],
      bonusChallenge: '🌟 بونص متقدم: افتح موجه الأوامر (CMD أو Terminal) في حاسوبك، اكتب الأمر dir أو ls وشاهد النتيجة!',
      nextPrep: ['التحضير للدرس الرابع: تثبيت وإلغاء البرامج وإدارة التعريفات ومنافذ التوصيل.']
    },
    {
      id: 'p1_t1_l5',
      gradeKey: 'prep1',
      gradeNameAr: 'الصف الأول الإعدادي',
      gradeNameEn: 'Prep 1 (ICT & AI Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'المحور الأول: التكنولوجيا الخضراء والتحول الرقمي وأنظمة التشغيل',
      unitTitleEn: 'Unit 1: Green Tech, Digital Transformation & OS',
      lessonNumber: 5,
      titleAr: 'الدرس 5: البريد الإلكتروني والحساب المدرسي الموحد (Unified School Account & Email)',
      titleEn: 'Lesson 5: Professional Email & MOE Unified School Account',
      concepts: [
        { id: 'p1_l5_c1', nameAr: 'تفعيل واستخدام الحساب المدرسي الموحد (@moe.edu.eg) عبر منصة أوفيس 365', nameEn: 'Activating Unified School Account (@moe.edu.eg)', category: 'software' },
        { id: 'p1_l5_c2', nameAr: 'هيكلة رسالة البريد الإلكتروني الاحترافية: To, Cc, Bcc, Subject, Body, Attachments', nameEn: 'Professional Email Components (To, Cc, Bcc, Subject)', category: 'core' },
        { id: 'p1_l5_c3', nameAr: 'قواعد الإتيكيت واللباقة في المراسلات التعليمية والأكاديمية الرسمية', nameEn: 'Digital Etiquette & Formal Communication', category: 'core' },
        { id: 'p1_l5_c4', nameAr: 'تجنب رسائل التصيد الاحتيالي (Phishing Emails) والملفات المرفقة الخبيثة', nameEn: 'Phishing Detection & Attachment Safety', category: 'safety' }
      ],
      defaultHomework: [
        'تسجيل الدخول بالحساب المدرسي الموحد وتصوير شاشة صفحة الحساب وإرفاقها.',
        'كتابة نموذج لرسالة بريد إلكتروني رسمية إلى معلم المادة في الكشكول موضحة الحقول الأساسية.',
        'تصوير الكشكول ورفعه على البوابة.'
      ],
      bonusChallenge: '🌟 بونص متميز: ما هو الفرق الجوهري بين حقل النسخة الكربونية Cc وحقل النسخة المخفية Bcc؟',
      nextPrep: ['التحضير للمحور الثاني: الحوسبة السحابية (Cloud Computing) و Google Drive وتصميم قواعد البيانات.']
    },
    {
      id: 'p1_t1_l6',
      gradeKey: 'prep1',
      gradeNameAr: 'الصف الأول الإعدادي',
      gradeNameEn: 'Prep 1 (ICT & AI Languages)',
      term: 1,
      unitNumber: 2,
      unitTitleAr: 'المحور الثاني: الحوسبة السحابية وقواعد البيانات والمشروعات الرقمية',
      unitTitleEn: 'Unit 2: Cloud Computing, Databases & Digital Projects',
      lessonNumber: 6,
      titleAr: 'الدرس 6: الحوسبة السحابية وخدمات التخزين السحابي (Cloud Computing & Storage)',
      titleEn: 'Lesson 6: Cloud Computing, Storage Services (Google Drive, OneDrive)',
      concepts: [
        { id: 'p1_l6_c1', nameAr: 'مفهوم الحوسبة السحابية (Cloud Computing) ومميزات حفظ الملفات عبر السحابة', nameEn: 'Cloud Computing Architecture & Advantages', category: 'core' },
        { id: 'p1_l6_c2', nameAr: 'خدمات التخزين السحابي: Google Drive و Microsoft OneDrive والمزامنة التلقائية', nameEn: 'Cloud Storage (Google Drive, OneDrive & Sync)', category: 'software' },
        { id: 'p1_l6_c3', nameAr: 'العمل الجماعي التعاوني والمشاركة التزامنية للمستندات (Real-Time Document Collaboration)', nameEn: 'Real-Time Document Collaboration & Permissions', category: 'software' },
        { id: 'p1_l6_c4', nameAr: 'إدارة أذونات الملفات السحابية: عارض (Viewer)، معلق (Commenter)، محرر (Editor)', nameEn: 'File Sharing Permissions (Viewer, Commenter, Editor)', category: 'safety' }
      ],
      defaultHomework: [
        'كتابة 4 فوائد للحوسبة السحابية مقارنة بحفظ الملفات على الفلاشة أو القرص المحلي في الكشكول.',
        'شرح الفرق بين صلاحية Viewer وصلاحية Editor عند مشاركة ملف سحابي.',
        'تصوير الكشكول ورفعه على البوابة.'
      ],
      bonusChallenge: '🌟 بونص عملي: إنشاء ملف سحابي على Google Drive أو OneDrive ورفع ملف عليه ومشاركته برابط خاص.',
      nextPrep: ['التحضير للدرس السابع: الاجتماعات الافتراضية بـ Google Meet وإدارة المشروعات الرقمية.']
    }
  ],

  // -----------------------------------------------------------------------
  // PREP 3 (Grade 9 Languages) - AI, Computational Thinking & Python (2026/2027)
  // -----------------------------------------------------------------------
  prep3: [
    {
      id: 'p3_t1_u1_l1',
      gradeKey: 'prep3',
      gradeNameAr: 'الصف الثالث الإعدادي',
      gradeNameEn: 'Prep 3 (Grade 9 Languages · AI & Python)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'الوحدة الأولى: الذكاء الاصطناعي ولغات البرمجة',
      unitTitleEn: 'Unit 1: Artificial Intelligence & Programming Languages',
      lessonNumber: 1,
      titleAr: 'الدرس 1: التفكير الحاسوبي وحل المشكلات (Computational Thinking)',
      titleEn: 'Lesson 1: Computational Thinking and Problem Solving',
      concepts: [
        { id: 'p3_l1_c1', nameAr: 'التجزئة (Decomposition): تفكيك المشكلة الكبيرة إلى مهام صغيرة', nameEn: 'Decomposition (Breaking down complex problems)', category: 'core' },
        { id: 'p3_l1_c2', nameAr: 'التعرف على الأنماط (Pattern Recognition) واستخراج المشتركات', nameEn: 'Pattern Recognition', category: 'core' },
        { id: 'p3_l1_c3', nameAr: 'التجريد (Abstraction) والتركيز على المعلومات الأساسية فقط', nameEn: 'Abstraction (Filtering noise)', category: 'core' },
        { id: 'p3_l1_c4', nameAr: 'تصميم الخوارزميات (Algorithm Design) وخطوات الحل المتسلسلة', nameEn: 'Algorithm Design', category: 'software' }
      ],
      defaultHomework: [
        'Write the 4 pillars of Computational Thinking in English with one real-life example for each.',
        'Solve the Lesson 1 worksheet and upload your notebook photo.'
      ],
      bonusChallenge: '🌟 Bonus: Apply Decomposition to divide designing a school website into 4 clear sub-tasks.',
      nextPrep: ['Prepare Lesson 2: AI Algorithms (Machine Learning vs Traditional Programming).']
    },
    {
      id: 'p3_t1_u1_l2',
      gradeKey: 'prep3',
      gradeNameAr: 'الصف الثالث الإعدادي',
      gradeNameEn: 'Prep 3 (Grade 9 Languages · AI & Python)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'الوحدة الأولى: الذكاء الاصطناعي ولغات البرمجة',
      unitTitleEn: 'Unit 1: Artificial Intelligence & Programming Languages',
      lessonNumber: 2,
      titleAr: 'الدرس 2: خوارزميات الذكاء الاصطناعي وتعلم الآلة (AI Algorithms)',
      titleEn: 'Lesson 2: AI Algorithms',
      concepts: [
        { id: 'p3_l2_c1', nameAr: 'الفرق بين البرمجة التقليدية (بيانات + قواعد = نتائج) وتعلم الآلة (بيانات + نتائج = قواعد)', nameEn: 'Traditional Programming vs Machine Learning (Data + Answers -> Rules)', category: 'core' },
        { id: 'p3_l2_c2', nameAr: 'مجموعات البيانات الثلاث: التدريب (Training)، التحقق (Validation)، والاختبار (Testing)', nameEn: 'Training, Validation & Testing Datasets', category: 'core' },
        { id: 'p3_l2_c3', nameAr: 'مشكلة الإفراط في التخصيص (Overfitting) وكيفية تقييم دقة النموذج', nameEn: 'Model Accuracy & Preventing Overfitting', category: 'safety' }
      ],
      defaultHomework: [
        'Compare Traditional Programming vs Machine Learning in a crisp 2-column table.',
        'Explain why the Testing dataset must remain unseen during training.'
      ],
      bonusChallenge: '🌟 Bonus: Explain why an 80% / 20% split works well for training vs testing.',
      nextPrep: ['Prepare Lesson 3: Strings and Lists in Python.']
    },
    {
      id: 'p3_t1_u1_l3',
      gradeKey: 'prep3',
      gradeNameAr: 'الصف الثالث الإعدادي',
      gradeNameEn: 'Prep 3 (Grade 9 Languages · AI & Python)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'الوحدة الأولى: الذكاء الاصطناعي ولغات البرمجة',
      unitTitleEn: 'Unit 1: Artificial Intelligence & Programming Languages',
      lessonNumber: 3,
      titleAr: 'الدرس 3: السلاسل النصية والقوائم في Python (Strings & Lists)',
      titleEn: 'Lesson 3: Strings and Lists in Python',
      concepts: [
        { id: 'p3_l3_c1', nameAr: 'السلاسل النصية Strings والفهرسة الصفرية (word[0]) ودالة len() والدمج (+)', nameEn: 'Python Strings, Zero-based Indexing & len()', category: 'software' },
        { id: 'p3_l3_c2', nameAr: 'القوائم Lists [ ] وتعديل العناصر باستخدام append(), remove(), sort()', nameEn: 'Python Lists: append(), remove(), sort()', category: 'software' }
      ],
      defaultHomework: [
        'Write a Python snippet creating a list of 4 names, appending one name, sorting it, and printing its length.',
        'Upload your notebook or Python IDE screenshot.'
      ],
      bonusChallenge: '🌟 Bonus: Print the first and last character of word = "Artificial" using indexing.',
      nextPrep: ['Prepare Lesson 4: Functions with Parameters in Python.']
    },
    {
      id: 'p3_t1_u1_l4',
      gradeKey: 'prep3',
      gradeNameAr: 'الصف الثالث الإعدادي',
      gradeNameEn: 'Prep 3 (Grade 9 Languages · AI & Python)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'الوحدة الأولى: الذكاء الاصطناعي ولغات البرمجة',
      unitTitleEn: 'Unit 1: Artificial Intelligence & Programming Languages',
      lessonNumber: 4,
      titleAr: 'الدرس 4: الدوال ذات المعاملات في بايثون (Functions & Parameters)',
      titleEn: 'Lesson 4: Functions with Parameters in Python',
      concepts: [
        { id: 'p3_l4_c1', nameAr: 'تعريف الدوال بكلمة def واستخدام المسافات البادئة (Indentation)', nameEn: 'Defining Functions (def) & Mandatory Indentation', category: 'software' },
        { id: 'p3_l4_c2', nameAr: 'تمرير المعاملات (Parameters / Arguments) وإرجاع القيم بـ return', nameEn: 'Parameters, Arguments & return Statement', category: 'software' }
      ],
      defaultHomework: [
        'Write a Python function area(width, height) that returns width * height and test calling it twice.',
        'Upload your notebook photo.'
      ],
      bonusChallenge: '🌟 Bonus: Write a function check_grade(score) returning "Pass" if score >= 50 else "Retry".',
      nextPrep: ['Prepare Lesson 5: Handling User Input Errors (try / except) in Python.']
    },
    {
      id: 'p3_t1_u1_l5',
      gradeKey: 'prep3',
      gradeNameAr: 'الصف الثالث الإعدادي',
      gradeNameEn: 'Prep 3 (Grade 9 Languages · AI & Python)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'الوحدة الأولى: الذكاء الاصطناعي ولغات البرمجة',
      unitTitleEn: 'Unit 1: Artificial Intelligence & Programming Languages',
      lessonNumber: 5,
      titleAr: 'الدرس 5: معالجة أخطاء مدخلات المستخدم والاستثناءات (try / except)',
      titleEn: 'Lesson 5: Handling User Input Errors in Python',
      concepts: [
        { id: 'p3_l5_c1', nameAr: 'أخطاء التشغيل الشائعة: ValueError عند إدخال نص بدل رقم و ZeroDivisionError', nameEn: 'Common Runtime Exceptions (ValueError, ZeroDivisionError)', category: 'safety' },
        { id: 'p3_l5_c2', nameAr: 'حماية البرنامج بكتلة try / except لعرض رسالة واضحة بدلاً من توقفه', nameEn: 'try / except Error Handling Blocks', category: 'software' }
      ],
      defaultHomework: [
        'Write a safe integer age input script using try / except ValueError.',
        'Upload your notebook photo.'
      ],
      bonusChallenge: '🌟 Bonus: Handle both ValueError and ZeroDivisionError inside a division calculator.',
      nextPrep: ['Prepare Unit 2: Prediction Using an AI Model & AI Intellectual Property.']
    },
    {
      id: 'p3_t1_u2_l1',
      gradeKey: 'prep3',
      gradeNameAr: 'الصف الثالث الإعدادي',
      gradeNameEn: 'Prep 3 (Grade 9 Languages · AI & Python)',
      term: 1,
      unitNumber: 2,
      unitTitleAr: 'الوحدة الثانية: الذكاء الاصطناعي والأمن السيبراني',
      unitTitleEn: 'Unit 2: Artificial Intelligence & Cybersecurity',
      lessonNumber: 6,
      titleAr: 'الوحدة 2 الدرس 1: التنبؤ باستخدام نماذج الذكاء الاصطناعي والملكية الفكرية',
      titleEn: 'Unit 2: AI Model Prediction & Intellectual Property',
      concepts: [
        { id: 'p3_l6_c1', nameAr: 'التصنيف (Classification لتوقع فئة) مقابل الانحدار (Regression لتوقع رقم)', nameEn: 'Classification vs Regression in AI Prediction', category: 'core' },
        { id: 'p3_l6_c2', nameAr: 'حماية الملكية الفكرية (IP) ومخاطر التزييف العميق (Deepfakes)', nameEn: 'Intellectual Property & Deepfake Cybersecurity Risks', category: 'safety' }
      ],
      defaultHomework: [
        'Compare Classification vs Regression and mention 2 safety checks against Deepfakes.',
        'Upload your notebook answers.'
      ],
      bonusChallenge: '🌟 Bonus: Explain why "Garbage In, Garbage Out" applies strongly to AI prediction models.',
      nextPrep: ['Comprehensive Python & AI Final Term Review!']
    }
  ],

  // -----------------------------------------------------------------------
  // SECONDARY 2 BACCALAUREATE LANGUAGES (2nd Year / 2026-2027 Official Part 1)
  // Programming and Artificial Intelligence — Part One (pp. 4–101)
  // -----------------------------------------------------------------------
  sec2: [
    {
      id: 's2_t1_u1_l1',
      gradeKey: 'sec2',
      gradeNameAr: 'الصف الثاني الثانوي (٢ بكالوريا - لغات)',
      gradeNameEn: '2nd Year Egyptian Baccalaureate (Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'الوحدة 1: تكنولوجيا المعلومات والمجتمع (Information Technology and Society)',
      unitTitleEn: 'Unit 1: Information Technology and Society',
      lessonNumber: 1,
      pages: 'pp. 4–11',
      titleAr: 'الدرس 1-1: تطور تكنولوجيا المعلومات والتحول الاجتماعي (Development of IT and Social Transformation)',
      titleEn: 'Lesson 1-1: Development of Information Technology and Social Transformation',
      concepts: [
        { id: 's2_u1_l1_c1', nameAr: 'التسلسل الزمني لتطور الحاسوب (1940s-60s ENIAC والأنابيب المفرغة -> 1970s-80s الحواسيب الشخصية -> 1990s الإنترنت والويب -> 2000s الهواتف الذكية -> 2010s+ الحوسبة السحابية)', nameEn: 'IT Evolution Timeline (1940s ENIAC to Cloud Computing "IT as a service")', category: 'core' },
        { id: 's2_u1_l1_c2', nameAr: 'قانون مور (Moore\'s Law) والحدود الفيزيائية للتصغير (تأثير النفق الكمي Quantum Tunneling وتسرب التيار) والحلول (المعالجة المتوازية والحوسبة الكمية Qubit)', nameEn: "Moore's Law, Physical Limits (Quantum Tunneling Effect & Leakage Current), Multicore & Quantum Computing (Qubit Superposition)", category: 'hardware' },
        { id: 's2_u1_l1_c3', nameAr: 'التحولات الاجتماعية الخمسة: الشبكات الاجتماعية (SNS)، التجارة الإلكترونية (EC)، العمل عن بُعد، التعلم الإلكتروني، والدفع غير النقدي', nameEn: '5 Major Social Changes (SNS, E-Commerce, Remote Work, Online Learning, Cashless Payment)', category: 'core' },
        { id: 's2_u1_l1_c4', nameAr: 'التقنيات الناشئة: القيادة الذاتية وحوسبة الحافة (Edge Computing)، الواقع المعزز (AR) مقابل الافتراضي (VR)، والحوسبة الكمية', nameEn: 'Emerging Technologies: Autonomous Driving + Edge Computing, AR vs VR, Quantum Computing', category: 'core' }
      ],
      defaultHomework: [
        'Solve "Try" & Exam-Style Questions on IT Timeline, Moore\'s Law & Quantum Tunneling (Book pp. 4–11).',
        'Write a short comparison table in English distinguishing between Cloud Computing vs Edge Computing and AR vs VR.',
        'Upload clear photos of your notebook answers via the portal.'
      ],
      bonusChallenge: '🌟 Bonus: Explain why autonomous vehicles rely on Edge Computing rather than sending all sensor data to Cloud servers.',
      nextPrep: ['Prepare Lesson 1-2: How AI Works (pp. 12–18) — AI > Machine Learning > Deep Learning > Generative AI.']
    },
    {
      id: 's2_t1_u1_l2',
      gradeKey: 'sec2',
      gradeNameAr: 'الصف الثاني الثانوي (٢ بكالوريا - لغات)',
      gradeNameEn: '2nd Year Egyptian Baccalaureate (Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'الوحدة 1: تكنولوجيا المعلومات والمجتمع (Information Technology and Society)',
      unitTitleEn: 'Unit 1: Information Technology and Society',
      lessonNumber: 2,
      pages: 'pp. 12–18',
      titleAr: 'الدرس 1-2: كيف يعمل الذكاء الاصطناعي (How AI Works)',
      titleEn: 'Lesson 1-2: How AI Works',
      concepts: [
        { id: 's2_u1_l2_c1', nameAr: 'التسلسل الهرمي المتداخل: الذكاء الاصطناعي (AI) > التعلم الآلي (ML) > التعلم العميق (DL) > الذكاء الاصطناعي التوليدي (Generative AI) والفرق عن الذكاء الضيق (Narrow AI)', nameEn: 'Nested Hierarchy (AI > Machine Learning > Deep Learning > Generative AI) & Narrow AI', category: 'core' },
        { id: 's2_u1_l2_c2', nameAr: 'التعلم الآلي (Machine Learning): استخلاص الأنماط والقواعد من البيانات دون برمجة صريحة (مثل فلاتر الرسائل المزعجة وتوصيات المنتجات)', nameEn: 'Machine Learning: Pattern Learning from Data (Spam Filters, Product Recommendations)', category: 'software' },
        { id: 's2_u1_l2_c3', nameAr: 'التعلم العميق والشبكات العصبية الاصطناعية (Deep Learning & Neural Networks): محاكاة خلايا الدماغ لتعلم الأنماط المعقدة من البيانات الضخمة', nameEn: 'Deep Learning & Neural Networks (Brain-inspired Multi-layer Pattern Learning)', category: 'core' },
        { id: 's2_u1_l2_c4', nameAr: 'الذكاء الاصطناعي التوليدي (Generative AI): إنتاج نصوص وصور وصوت وأكواد جديدة مع مخاطر الهلوسة (Hallucination)', nameEn: 'Generative AI (New Content Creation) & Hallucination Risk', category: 'safety' }
      ],
      defaultHomework: [
        'Draw the nested diagram showing AI, Machine Learning, Deep Learning, and Generative AI with one real example for each (Book pp. 12–18).',
        'Answer why Generative AI outputs must always be fact-checked by humans (Hallucination).',
        'Upload your notebook solution on the student portal.'
      ],
      bonusChallenge: '🌟 Bonus: Distinguish between Machine Learning and Deep Learning in terms of data scale and neural networks.',
      nextPrep: ['Prepare Lesson 1-3: AI in Daily Life and Industry (pp. 19–25).']
    },
    {
      id: 's2_t1_u1_l3',
      gradeKey: 'sec2',
      gradeNameAr: 'الصف الثاني الثانوي (٢ بكالوريا - لغات)',
      gradeNameEn: '2nd Year Egyptian Baccalaureate (Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'الوحدة 1: تكنولوجيا المعلومات والمجتمع (Information Technology and Society)',
      unitTitleEn: 'Unit 1: Information Technology and Society',
      lessonNumber: 3,
      pages: 'pp. 19–25',
      titleAr: 'الدرس 1-3: الذكاء الاصطناعي في الحياة اليومية والصناعة (AI in Daily Life and Industry)',
      titleEn: 'Lesson 1-3: AI in Daily Life and Industry',
      concepts: [
        { id: 's2_u1_l3_c1', nameAr: 'تطبيقات الحياة اليومية: أنظمة التوصية، المساعدات الصوتية، الترجمة الآلية، والتعرف على الوجه', nameEn: 'Daily Life AI: Recommendation Systems, Voice Assistants, Machine Translation, Face Recognition', category: 'software' },
        { id: 's2_u1_l3_c2', nameAr: 'الذكاء الاصطناعي في الصناعة: الرعاية الصحية (تشخيص الصور واكتشاف الأدوية)، الزراعة (توقيت الحصاد والآفات)، التصنيع (فحص الجودة والصيانة التنبؤية)، واللوجستيات (تحسين مسارات التوصيل)', nameEn: 'Industry AI: Healthcare (Image Diagnosis & Drug Discovery), Agriculture, Manufacturing (Predictive Maintenance), Logistics (Route Optimization)', category: 'core' },
        { id: 's2_u1_l3_c3', nameAr: 'نقاط قوة الذكاء الاصطناعي مقابل المحاذير (مشكلة الصندوق الأسود Black-box، حقوق النشر، الهلوسة، ومسؤولية الإنسان النهائية)', nameEn: 'AI Strengths vs Cautions (Black-box Problem, Copyright, Hallucination, Final Human Responsibility)', category: 'safety' }
      ],
      defaultHomework: [
        'List 4 industrial applications of AI from Book pp. 19–25 (Healthcare, Agriculture, Manufacturing, Logistics) with concrete examples.',
        'Explain the "Black-box problem" and why humans retain final responsibility when using AI.',
        'Upload your notebook solution via the portal.'
      ],
      bonusChallenge: '🌟 Bonus: Give a real example of Predictive Maintenance in modern factories and its economic benefit.',
      nextPrep: ['Prepare Lesson 1-4: Ethical Issues with AI (pp. 26–32).']
    },
    {
      id: 's2_t1_u1_l4',
      gradeKey: 'sec2',
      gradeNameAr: 'الصف الثاني الثانوي (٢ بكالوريا - لغات)',
      gradeNameEn: '2nd Year Egyptian Baccalaureate (Languages)',
      term: 1,
      unitNumber: 1,
      unitTitleAr: 'الوحدة 1: تكنولوجيا المعلومات والمجتمع (Information Technology and Society)',
      unitTitleEn: 'Unit 1: Information Technology and Society',
      lessonNumber: 4,
      pages: 'pp. 26–32',
      titleAr: 'الدرس 1-4: القضايا الأخلاقية للذكاء الاصطناعي (Ethical Issues with AI)',
      titleEn: 'Lesson 1-4: Ethical Issues with AI',
      concepts: [
        { id: 's2_u1_l4_c1', nameAr: 'التحيز الخوارزمي (Algorithmic Bias) وأسبابه: بيانات متحيزة أو غير كافية، نزعات تاريخية، متغيرات بديلة (Proxy Variables)، وتصميم النموذج', nameEn: 'Algorithmic Bias & Causes (Biased/Insufficient Data, Historical Bias, Proxy Variables, Model Design)', category: 'safety' },
        { id: 's2_u1_l4_c2', nameAr: 'قضايا الخصوصية: تتبع التعرف على الوجه في الأماكن العامة وجمع السلوك الرقمي على نطاق واسع', nameEn: 'Privacy Issues: Public Face Recognition Tracking & Mass Online Behavior Collection', category: 'safety' },
        { id: 's2_u1_l4_c3', nameAr: 'الذكاء الاصطناعي القابل للتفسير (Explainable AI - XAI) وتحديد المسؤولية بين المطور والمشغل والمستخدم', nameEn: 'Explainable AI (XAI) & Accountability (Developer vs Operator vs User)', category: 'core' },
        { id: 's2_u1_l4_c4', nameAr: 'المبادئ الأربعة الأساسية لأخلاقيات الذكاء الاصطناعي: العدالة (Fairness)، الشفافية (Transparency)، حماية الخصوصية (Privacy Protection)، والمساءلة (Accountability)', nameEn: '4 Basic Principles of AI Ethics: Fairness, Transparency, Privacy Protection, Accountability', category: 'core' }
      ],
      defaultHomework: [
        'Solve Unit 1 Ethics exercises (Book pp. 26–32) on Algorithmic Bias & Proxy Variables.',
        'Write and explain the 4 Basic Principles of AI Ethics in English.',
        'Upload your notebook answers.'
      ],
      bonusChallenge: '🌟 Bonus: Why can removing gender/race columns still leave an AI hiring model biased (Proxy Variables)?',
      nextPrep: ['Prepare Unit 2 Lesson 2-1: Cryptographic Technologies and Authentication (pp. 33–40).']
    },
    {
      id: 's2_t1_u2_l1',
      gradeKey: 'sec2',
      gradeNameAr: 'الصف الثاني الثانوي (٢ بكالوريا - لغات)',
      gradeNameEn: '2nd Year Egyptian Baccalaureate (Languages)',
      term: 1,
      unitNumber: 2,
      unitTitleAr: 'الوحدة 2: الأمن السيبراني (Cybersecurity)',
      unitTitleEn: 'Unit 2: Cybersecurity',
      lessonNumber: 1,
      pages: 'pp. 33–40',
      titleAr: 'الدرس 2-1: تقنيات التشفير والمصادقة (Cryptographic Technologies and Authentication)',
      titleEn: 'Lesson 2-1: Cryptographic Technologies and Authentication',
      concepts: [
        { id: 's2_u2_l1_c1', nameAr: 'بروتوكول HTTPS ومصافحة TLS: التشفير، كشف التلاعب، والتحقق من هوية الخادم عبر الشهادة الرقمية وهيئة الشهادات (CA)', nameEn: 'HTTPS & TLS Handshake (Encryption, Tamper Detection, Server Verification via Digital Certificate & CA)', category: 'safety' },
        { id: 's2_u2_l1_c2', nameAr: 'التكامل بين التشفير بالمفتاح العام (Public-key لمشاركة المفتاح بأمان مثل Diffie-Hellman) والتشفير بالمفتاح المشترك (Common-key لنقل البيانات بسرعة)', nameEn: 'TLS Stages: Public-Key Cryptography (Safe Key Exchange) + Common-Key Cryptography (Fast Data Transfer)', category: 'safety' },
        { id: 's2_u2_l1_c3', nameAr: 'المصادقة متعددة العوامل (MFA): المعرفة (Knowledge) + الامتلاك (Possession) + القياس الحيوي (Biometric) — كلمتا مرور ليستا MFA!', nameEn: 'Multi-Factor Authentication (Knowledge, Possession, Biometric) — Two Passwords = NOT MFA', category: 'safety' },
        { id: 's2_u2_l1_c4', nameAr: 'تكامل تقنيات الأمان: التشفير، التوقيع الرقمي (Digital Signature وعدم الإنكار Non-repudiation)، الشهادة الرقمية، والمصادقة', nameEn: 'Security Combinations: Encryption, Digital Signature (Non-repudiation), Digital Certificate, MFA', category: 'core' }
      ],
      defaultHomework: [
        'Explain the 3 stages of HTTPS/TLS connection (Connection & CA verification, Key Exchange via Public-Key, Data Transfer via Common-Key) from Book pp. 33–40.',
        'Solve the Exam-Style Question on why two passwords do NOT qualify as Multi-Factor Authentication (MFA).',
        'Upload your notebook answers.'
      ],
      bonusChallenge: '🌟 Bonus: What is "Non-repudiation" and which security technology guarantees it?',
      nextPrep: ['Prepare Lesson 2-2: Network Security Design (pp. 41–47).']
    },
    {
      id: 's2_t1_u2_l2',
      gradeKey: 'sec2',
      gradeNameAr: 'الصف الثاني الثانوي (٢ بكالوريا - لغات)',
      gradeNameEn: '2nd Year Egyptian Baccalaureate (Languages)',
      term: 1,
      unitNumber: 2,
      unitTitleAr: 'الوحدة 2: الأمن السيبراني (Cybersecurity)',
      unitTitleEn: 'Unit 2: Cybersecurity',
      lessonNumber: 2,
      pages: 'pp. 41–47',
      titleAr: 'الدرس 2-2: تصميم أمان الشبكات (Network Security Design)',
      titleEn: 'Lesson 2-2: Network Security Design',
      concepts: [
        { id: 's2_u2_l2_c1', nameAr: 'جدار الحماية (Firewall)، الشبكة الخاصة الافتراضية (VPN كنفق مشفر)، والمنطقة منزوعة السلاح (DMZ لعزل الخوادم العامة عن الشبكة الداخلية)', nameEn: 'Firewall, VPN (Encrypted Tunnel on Public Wi-Fi/Remote), and DMZ (Isolating Public Servers)', category: 'safety' },
        { id: 's2_u2_l2_c2', nameAr: 'الدفاع في العمق (Defense in Depth - 4 طبقات): 1. مدخل الشبكة (Firewall) -> 2. مسار الاتصال (VPN) -> 3. تموضع الخوادم (DMZ) -> 4. الأجهزة الطرفية (مكافحة الفيروسات وتحديثات النظام)', nameEn: 'Defense in Depth (4 Layers: Firewall -> VPN -> DMZ -> Endpoints/Antivirus & OS Updates)', category: 'core' },
        { id: 's2_u2_l2_c3', nameAr: 'الأمان المحيطي (Perimeter Security) مقابل الثقة المعدومة (Zero Trust: لا تثق أبداً وتحقق دائماً من كل وصول داخلي أو خارجي)', nameEn: 'Perimeter Security vs Zero Trust ("Never trust, always verify" every internal & external access)', category: 'safety' }
      ],
      defaultHomework: [
        'Draw the Defense in Depth 4-layer diagram and explain the role of Firewall, VPN, and DMZ (Book pp. 41–47).',
        'Compare Perimeter Security vs Zero Trust Architecture in a clear table.',
        'Upload your notebook answers.'
      ],
      bonusChallenge: '🌟 Bonus: Why should a company place its public web server inside a DMZ rather than the internal network?',
      nextPrep: ['Prepare Lesson 2-3: Incident Response and Risk Management (pp. 48–54).']
    },
    {
      id: 's2_t1_u2_l3',
      gradeKey: 'sec2',
      gradeNameAr: 'الصف الثاني الثانوي (٢ بكالوريا - لغات)',
      gradeNameEn: '2nd Year Egyptian Baccalaureate (Languages)',
      term: 1,
      unitNumber: 2,
      unitTitleAr: 'الوحدة 2: الأمن السيبراني (Cybersecurity)',
      unitTitleEn: 'Unit 2: Cybersecurity',
      lessonNumber: 3,
      pages: 'pp. 48–54',
      titleAr: 'الدرس 2-3: الاستجابة للحوادث وإدارة المخاطر (Incident Response and Risk Management)',
      titleEn: 'Lesson 2-3: Incident Response and Risk Management',
      concepts: [
        { id: 's2_u2_l3_c1', nameAr: 'أنواع الحوادث الأمنية: تسرب المعلومات (Information Leak)، التلاعب بالبيانات (Data Tampering)، وانقطاع الخدمة (Service Outage)', nameEn: 'Security Incident Types: Information Leak, Data Tampering, Service Outage', category: 'safety' },
        { id: 's2_u2_l3_c2', nameAr: 'المراحل الست المرتبة للاستجابة للحوادث: 1. الإعداد -> 2. الكشف -> 3. الاحتواء -> 4. الاستئصال -> 5. التعافي -> 6. منع التكرار', nameEn: '6 Ordered Incident Response Stages: 1 Preparation -> 2 Detection -> 3 Containment -> 4 Eradication -> 5 Recovery -> 6 Prevention of Recurrence', category: 'core' },
        { id: 's2_u2_l3_c3', nameAr: 'تقييم المخاطر (Risk Assessment): حجم الخطر = الأثر × الاحتمالية (Risk = Impact × Likelihood) ومصفوفة تقييم المخاطر وأولوية المعالجة', nameEn: 'Risk Assessment (Risk = Impact × Likelihood) & Risk Evaluation Matrix (Very Low to Critical)', category: 'core' }
      ],
      defaultHomework: [
        'Write the 6 stages of Incident Response in strict order with one concrete action per stage (Book pp. 48–54).',
        'Solve the Risk Matrix worked problem using Risk = Impact × Likelihood and rank which risk to mitigate first.',
        'Upload your notebook solution.'
      ],
      bonusChallenge: '🌟 Bonus: During an active ransomware attack, why does Containment come BEFORE Eradication and Recovery?',
      nextPrep: ['Prepare Unit 3 Lesson 3-1: The Overall Structure of Web Applications (pp. 55–61).']
    },
    {
      id: 's2_t1_u3_l1',
      gradeKey: 'sec2',
      gradeNameAr: 'الصف الثاني الثانوي (٢ بكالوريا - لغات)',
      gradeNameEn: '2nd Year Egyptian Baccalaureate (Languages)',
      term: 1,
      unitNumber: 3,
      unitTitleAr: 'الوحدة 3: تطبيقات الويب (Web Applications)',
      unitTitleEn: 'Unit 3: Web Applications',
      lessonNumber: 1,
      pages: 'pp. 55–61',
      titleAr: 'الدرس 3-1: البنية العامة لتطبيقات الويب (The Overall Structure of Web Applications)',
      titleEn: 'Lesson 3-1: The Overall Structure of Web Applications',
      concepts: [
        { id: 's2_u3_l1_c1', nameAr: 'تعريف تطبيق الويب (يعمل عبر المتصفح دون تثبيت) مقابل التطبيق التقليدي المثبت محلياً', nameEn: 'Web Application Definition (Browser-based, No Installation Needed)', category: 'software' },
        { id: 's2_u3_l1_c2', nameAr: 'المعمارية ثلاثية الطبقات (Three-Tier Architecture): الواجهة الأمامية (Frontend)، الواجهة الخلفية (Backend)، وقاعدة البيانات (Database)', nameEn: 'Three-Tier Architecture: Frontend (UI), Backend (Server Logic), Database (Storage/Management)', category: 'core' },
        { id: 's2_u3_l1_c3', nameAr: 'تدفق التعاون من 6 خطوات بين المتصفح والخادم وقاعدة البيانات في مواقع الفيديو والـ SNS والتجارة الإلكترونية', nameEn: '6-Step Cooperation Flow (Video Sharing, SNS, E-Commerce)', category: 'core' }
      ],
      defaultHomework: [
        'Diagram the Three-Tier Architecture (Frontend, Backend, Database) and trace the 6-step flow when logging in or watching a video (Book pp. 55–61).',
        'Explain why passwords and payment logic are processed in the Backend rather than the Frontend.',
        'Upload your notebook answers.'
      ],
      bonusChallenge: '🌟 Bonus: Map Frontend, Backend, and Database responsibilities for an E-commerce checkout page.',
      nextPrep: ['Prepare Lesson 3-2: Web Application Communication Methods (pp. 62–67).']
    },
    {
      id: 's2_t1_u3_l2',
      gradeKey: 'sec2',
      gradeNameAr: 'الصف الثاني الثانوي (٢ بكالوريا - لغات)',
      gradeNameEn: '2nd Year Egyptian Baccalaureate (Languages)',
      term: 1,
      unitNumber: 3,
      unitTitleAr: 'الوحدة 3: تطبيقات الويب (Web Applications)',
      unitTitleEn: 'Unit 3: Web Applications',
      lessonNumber: 2,
      pages: 'pp. 62–67',
      titleAr: 'الدرس 3-2: طرق اتصال تطبيقات الويب (Web Application Communication Methods)',
      titleEn: 'Lesson 3-2: Web Application Communication Methods',
      concepts: [
        { id: 's2_u3_l2_c1', nameAr: 'نموذج العميل والخادم (Client vs Server) وبروتوكول HTTP مقابل HTTPS المشفر (SSL/TLS)', nameEn: 'Client-Server Model & HTTP vs HTTPS (https:// with SSL/TLS)', category: 'core' },
        { id: 's2_u3_l2_c2', nameAr: 'طرق HTTP: طريقة GET لجلب/قراءة البيانات مقابل POST لإرسال/تحديث البيانات بأمان', nameEn: 'HTTP Methods: GET (Retrieve Data) vs POST (Send Form/Private Data)', category: 'software' },
        { id: 's2_u3_l2_c3', nameAr: 'أكواد حالة HTTP: 200 (نجاح)، 404 (الصفحة غير موجودة)، 500 (خطأ في الخادم)', nameEn: 'HTTP Status Codes: 200 (Success), 404 (Page Not Found), 500 (Server Error)', category: 'core' },
        { id: 's2_u3_l2_c4', nameAr: 'واجهة برمجة التطبيقات (API) وتنسيق تبادل البيانات (JSON - JavaScript Object Notation)', nameEn: 'API (Application Programming Interface) & JSON (JavaScript Object Notation)', category: 'software' }
      ],
      defaultHomework: [
        'Compare GET vs POST methods and explain HTTP Status Codes 200, 404, and 500 (Book pp. 62–67).',
        'Write an example JSON object representing a student profile (name, code, grade) and explain what an API does.',
        'Upload your notebook answers.'
      ],
      bonusChallenge: '🌟 Bonus: Why should login credentials be sent via HTTPS POST rather than HTTP GET?',
      nextPrep: ['Prepare Lesson 3-3: Fundamentals of Frontend Technology (pp. 68–74).']
    },
    {
      id: 's2_t1_u3_l3',
      gradeKey: 'sec2',
      gradeNameAr: 'الصف الثاني الثانوي (٢ بكالوريا - لغات)',
      gradeNameEn: '2nd Year Egyptian Baccalaureate (Languages)',
      term: 1,
      unitNumber: 3,
      unitTitleAr: 'الوحدة 3: تطبيقات الويب (Web Applications)',
      unitTitleEn: 'Unit 3: Web Applications',
      lessonNumber: 3,
      pages: 'pp. 68–74',
      titleAr: 'الدرس 3-3: أساسيات تقنيات الواجهة الأمامية (Fundamentals of Frontend Technology)',
      titleEn: 'Lesson 3-3: Fundamentals of Frontend Technology',
      concepts: [
        { id: 's2_u3_l3_c1', nameAr: 'التكامل الثلاثي: HTML (الهيكل/الإطار)، CSS (المظهر والألوان والتخطيط)، JavaScript (السلوك والتفاعل)', nameEn: 'Core Trio: HTML (Structure), CSS (Appearance/Layout), JavaScript (Interactivity)', category: 'software' },
        { id: 's2_u3_l3_c2', nameAr: 'وسوم HTML الدلالية (Semantic HTML: <header>, <nav>, <main>, <footer>) ودورها في سهولة الوصول (Accessibility) ومحركات البحث (SEO)', nameEn: 'Semantic HTML (<header>, <nav>, <main>, <footer>) -> Accessibility & SEO', category: 'core' },
        { id: 's2_u3_l3_c3', nameAr: 'التصميم المتجاوب (Responsive Design) وتصميم الهاتف أولاً (Mobile-First) وإطارات العمل الحديثة (React, Vue, Next.js)', nameEn: 'Responsive Design, Mobile-First & Modern Frameworks (React, Vue, Next.js)', category: 'software' }
      ],
      defaultHomework: [
        'Explain the building analogy for HTML, CSS, and JavaScript and give 4 Semantic HTML tags (Book pp. 68–74).',
        'Define Responsive Design, Mobile-First, and name two benefits of using a Frontend framework like React or Vue.',
        'Upload your notebook solution.'
      ],
      bonusChallenge: '🌟 Bonus: Write a clean Semantic HTML5 skeleton containing <header>, <nav>, <main>, and <footer>.',
      nextPrep: ['Prepare Unit 4 Lesson 4-1: Types and Characteristics of Media (pp. 75–80).']
    },
    {
      id: 's2_t1_u4_l1',
      gradeKey: 'sec2',
      gradeNameAr: 'الصف الثاني الثانوي (٢ بكالوريا - لغات)',
      gradeNameEn: '2nd Year Egyptian Baccalaureate (Languages)',
      term: 1,
      unitNumber: 4,
      unitTitleAr: 'الوحدة 4: تصميم الويب والوسائط (Web and Media Design)',
      unitTitleEn: 'Unit 4: Web and Media Design',
      lessonNumber: 1,
      pages: 'pp. 75–80',
      titleAr: 'الدرس 4-1: أنواع الوسائط وخصائصها (Types and Characteristics of Media)',
      titleEn: 'Lesson 4-1: Types and Characteristics of Media',
      concepts: [
        { id: 's2_u4_l1_c1', nameAr: 'مقارنة الوسائط الخمسة (التلفزيون، الراديو، الصحف، المواقع الإلكترونية، منصات التواصل SNS) من حيث نوع المعلومة والتفاعل (أحادي أم ثنائي الاتجاه)', nameEn: 'Comparison of 5 Media (TV, Radio, Newspaper, Website, SNS: One-way vs Two-way)', category: 'core' },
        { id: 's2_u4_l1_c2', nameAr: 'مزايا المواقع الخمسة وقيودها الثلاثة (تتطلب اتصال إنترنت، وصول غير نشط/سلبي، تأثر السرعة بالجهاز والشبكة)', nameEn: '5 Website Strengths & 3 Website Constraints (Requires Internet, Passive Access, Speed Varies)', category: 'core' },
        { id: 's2_u4_l1_c3', nameAr: 'اختيار الوسيط حسب الهدف ودمج الوسائط المتكامل (TV -> Website -> SNS)', nameEn: 'Choosing Media by Purpose & Cross-Media Integration (TV -> Website -> SNS)', category: 'practical' }
      ],
      defaultHomework: [
        'Create the 5-Media comparison table (TV, Radio, Newspaper, Website, SNS) noting one-way vs two-way interaction (Book pp. 75–80).',
        'List the 5 strengths and 3 constraints of Websites and design a combined campaign (TV + Website + SNS) for a school event.',
        'Upload your notebook answers.'
      ],
      bonusChallenge: '🌟 Bonus: Why is a Website still essential even when an organization already has an active SNS account?',
      nextPrep: ['Prepare Lesson 4-2: Information Design and UX for Websites (pp. 81–87).']
    },
    {
      id: 's2_t1_u4_l2',
      gradeKey: 'sec2',
      gradeNameAr: 'الصف الثاني الثانوي (٢ بكالوريا - لغات)',
      gradeNameEn: '2nd Year Egyptian Baccalaureate (Languages)',
      term: 1,
      unitNumber: 4,
      unitTitleAr: 'الوحدة 4: تصميم الويب والوسائط (Web and Media Design)',
      unitTitleEn: 'Unit 4: Web and Media Design',
      lessonNumber: 2,
      pages: 'pp. 81–87',
      titleAr: 'الدرس 4-2: تصميم المعلومات وتجربة المستخدم للمواقع (Information Design and User Experience for Websites)',
      titleEn: 'Lesson 4-2: Information Design and User Experience for Websites',
      concepts: [
        { id: 's2_u4_l2_c1', nameAr: 'الشخصية الافتراضية للمستخدم (Persona: العمر، المهنة، الهدف، التحديات) ومخطط الهيكل (Wireframe: ترتيب الأولويات قبل الألوان والخطوط)', nameEn: 'Persona (Age, Occupation, Purpose, Challenges) & Wireframe (Layout Blueprint)', category: 'core' },
        { id: 's2_u4_l2_c2', nameAr: 'المبادئ الأربعة للتصميم (CRAP): التباين (Contrast)، التكرار (Repetition)، المحاذاة (Alignment)، والتقارب (Proximity)', nameEn: 'Four Principles of Design (CRAP): Contrast, Repetition, Alignment, Proximity', category: 'core' },
        { id: 's2_u4_l2_c3', nameAr: 'التصميم المتمحور حول المستخدم (User-Centered Design - UCD): قابلية الاستخدام (Usability) وإمكانية الوصول (Accessibility)', nameEn: 'User-Centered Design (UCD): Usability & Accessibility', category: 'practical' }
      ],
      defaultHomework: [
        'Create a Persona and draw a Wireframe sketch for a student study portal homepage (Book pp. 81–87).',
        'Define and give one UI example for each of the 4 CRAP principles (Contrast, Repetition, Alignment, Proximity).',
        'Upload your notebook pages.'
      ],
      bonusChallenge: '🌟 Bonus: Explain why a Wireframe should omit final colors and detailed fonts in the early planning stage.',
      nextPrep: ['Prepare Lesson 4-3: Methods for Evaluating Websites (pp. 88–94).']
    },
    {
      id: 's2_t1_u4_l3',
      gradeKey: 'sec2',
      gradeNameAr: 'الصف الثاني الثانوي (٢ بكالوريا - لغات)',
      gradeNameEn: '2nd Year Egyptian Baccalaureate (Languages)',
      term: 1,
      unitNumber: 4,
      unitTitleAr: 'الوحدة 4: تصميم الويب والوسائط (Web and Media Design)',
      unitTitleEn: 'Unit 4: Web and Media Design',
      lessonNumber: 3,
      pages: 'pp. 88–94',
      titleAr: 'الدرس 4-3: طرق تقييم المواقع الإلكترونية (Methods for Evaluating Websites)',
      titleEn: 'Lesson 4-3: Methods for Evaluating Websites',
      concepts: [
        { id: 's2_u4_l3_c1', nameAr: 'التقييم النوعي (Qualitative "لماذا": اختبارات قابلية الاستخدام والمقابلات) مقابل التقييم الكمي (Quantitative "كم": تحليلات الويب واختبارات A/B)', nameEn: 'Qualitative (Why: Usability Testing, Interviews) vs Quantitative (How much: Web Analytics, A/B Testing)', category: 'core' },
        { id: 's2_u4_l3_c2', nameAr: 'مؤشرات تحليلات الويب الرئيسية: مشاهدات الصفحة (PV)، معدل الارتداد (Bounce Rate)، ومعدل التحويل (Conversion Rate - CVR)', nameEn: 'Major Web Analytics Indicators: Page View (PV), Bounce Rate, Conversion Rate (CVR)', category: 'core' },
        { id: 's2_u4_l3_c3', nameAr: 'التقييم الاستدلالي (Heuristic Evaluation): تقييم الخبراء للواجهة وفق قواعد الاستدلال (الاتساق، منع الأخطاء، وضوح حالة النظام)', nameEn: 'Heuristic Evaluation (Experts check Consistency, Error Prevention, Visibility of System Status)', category: 'practical' }
      ],
      defaultHomework: [
        'Compare Qualitative vs Quantitative website evaluation methods and define PV, Bounce Rate, and CVR (Book pp. 88–94).',
        'Calculate CVR if 1,000 visitors reach a signup page and 45 submit the form, and diagnose what a high Bounce Rate means.',
        'Upload your notebook answers.'
      ],
      bonusChallenge: '🌟 Bonus: Perform a mini Heuristic Evaluation on an app you use based on Error Prevention & Consistency.',
      nextPrep: ['Prepare Lesson 4-4: The Iterative Improvement Process for Websites (pp. 95–101).']
    },
    {
      id: 's2_t1_u4_l4',
      gradeKey: 'sec2',
      gradeNameAr: 'الصف الثاني الثانوي (٢ بكالوريا - لغات)',
      gradeNameEn: '2nd Year Egyptian Baccalaureate (Languages)',
      term: 1,
      unitNumber: 4,
      unitTitleAr: 'الوحدة 4: تصميم الويب والوسائط (Web and Media Design)',
      unitTitleEn: 'Unit 4: Web and Media Design',
      lessonNumber: 4,
      pages: 'pp. 95–101',
      titleAr: 'الدرس 4-4: عملية التحسين التكراري للمواقع (The Iterative Improvement Process for Websites)',
      titleEn: 'Lesson 4-4: The Iterative Improvement Process for Websites',
      concepts: [
        { id: 's2_u4_l4_c1', nameAr: 'دورة PDCA للتحسين المستمر: خطط (Plan) -> نفذ (Do) -> افحص (Check) -> تصرف/طوّر (Act)', nameEn: 'PDCA Cycle: Plan -> Do -> Check -> Act (Continuous Improvement Loop)', category: 'core' },
        { id: 's2_u4_l4_c2', nameAr: 'خطوات التفكير التصميمي الخمس غير الخطية (Design Thinking): 1. التعاطف -> 2. التحديد -> 3. توليد الأفكار -> 4. النمذجة الأولية -> 5. الاختبار', nameEn: 'Design Thinking 5 Non-linear Steps: 1 Empathize -> 2 Define -> 3 Ideate -> 4 Prototype -> 5 Test', category: 'core' },
        { id: 's2_u4_l4_c3', nameAr: 'اختبار A/B Testing: مقارنة خيار A مقابل B مع تغيير عنصر واحد فقط في كل مرة والاعتماد على حجم بيانات كافٍ', nameEn: 'A/B Testing (Option A vs B, Change ONLY 1 Element at a Time, Sufficient Data Before Decision)', category: 'practical' }
      ],
      defaultHomework: [
        'Solve Unit 4 Final Exam-Style Questions on PDCA, Design Thinking 5 steps, and A/B Testing (Book pp. 95–101).',
        'Design an A/B test experiment changing only ONE element (e.g., CTA button color or headline) and define how to measure success.',
        'Upload your notebook answers.'
      ],
      bonusChallenge: '🌟 Bonus: Why must an A/B test change ONLY ONE element at a time instead of changing both color and text together?',
      nextPrep: ['Comprehensive Review of Units 1–4 (Part One: pp. 4–101) & Preparation for Part Two!']
    }
  ]
};

/**
 * Returns all official lessons matching a grade query and term
 */
export function getOfficialLessonsForGrade(
  gradeQuery: string,
  term?: 1 | 2 | 'all'
): OfficialCurriculumLesson[] {
  const rawQ = (gradeQuery || '').toLowerCase();
  const q = rawQ.replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  let key: 'grade4' | 'grade5' | 'grade6' | 'prep1' | 'prep2' | 'prep3' | 'sec2' = 'grade4';

  if (
    q.includes('ثاني ثانوي') ||
    q.includes('تانيه ثانوي') ||
    q.includes('تاني ثانوي') ||
    q.includes('ثانيه ثانوي') ||
    q.includes('الثاني الثانوي') ||
    q.includes('2 ثانوي') ||
    q.includes('٢ ثانوي') ||
    q.includes('بكالوريا') ||
    q.includes('بكلوريا') ||
    q.includes('baccalaureate') ||
    q.includes('sec 2') ||
    q.includes('sec2') ||
    q.includes('ict-s2') ||
    q.includes('ict s2') ||
    q.includes('crs-796') ||
    q.includes('2nd year') ||
    q.includes('programming and artificial intelligence') ||
    q.includes('grade 11')
  ) {
    key = 'sec2';
  } else if (
    q.includes('ثالث اعدادي') ||
    q.includes('تالته اعدادي') ||
    q.includes('تالت اعدادي') ||
    q.includes('الثالث الاعدادي') ||
    q.includes('3 اعدادي') ||
    q.includes('prep 3') ||
    q.includes('prep3') ||
    q.includes('ict-p3') ||
    q.includes('p3')
  ) {
    key = 'prep3';
  } else if (q.includes('سادس') || q.includes('grade 6') || q.includes('ict 6') || q.includes('ict6')) {
    key = 'grade6';
  } else if (q.includes('خامس') || q.includes('grade 5') || q.includes('ict 5') || q.includes('ict5')) {
    key = 'grade5';
  } else if (q.includes('رابع') || q.includes('grade 4') || q.includes('ict 4') || q.includes('ict4')) {
    key = 'grade4';
  } else if (
    q.includes('اول اعدادي') ||
    q.includes('اولي اعدادي') ||
    q.includes('الاول الاعدادي') ||
    q.includes('1 اعدادي') ||
    q.includes('prep 1') ||
    q.includes('prep1') ||
    q.includes('ict-p1') ||
    q.includes('p1')
  ) {
    key = 'prep1';
  } else if (
    q.includes('ثاني اعدادي') ||
    q.includes('تانيه اعدادي') ||
    q.includes('تاني اعدادي') ||
    q.includes('الثاني الاعدادي') ||
    q.includes('2 اعدادي') ||
    q.includes('prep 2') ||
    q.includes('prep2') ||
    q.includes('ict-p2')
  ) {
    key = 'prep2';
  }

  const list = OFFICIAL_ICT_CURRICULUM_2026_2027[key] || OFFICIAL_ICT_CURRICULUM_2026_2027.grade4;
  if (!term || term === 'all') return list;
  return list.filter(l => l.term === term);
}

/**
 * Intelligent Synthesis of Official Lesson Concepts + Teacher Spoken/Written Notes
 * Generates instant professional lecture recap & homework assignment tailored to the official curriculum
 */
export function synthesizeOfficialCurriculumRecap(params: {
  lesson: OfficialCurriculumLesson;
  selectedConceptIds: string[];
  teacherNotes?: string;
  teacherVoiceText?: string;
  groupName?: string;
  trainerName?: string;
}): {
  title: string;
  recapSummary: { points: string[]; detailedNotes: string };
  homeworkTasks: { tasks: string[]; bonusChallenge: string; allowMultiPageUpload: boolean };
  nextLecturePrep: { prepPoints: string[]; teaserNotes: string };
  closingMessage: string;
} {
  const { lesson, selectedConceptIds, teacherNotes, teacherVoiceText, groupName, trainerName } = params;

  // Selected concepts
  const chosenConcepts = lesson.concepts.filter(c => selectedConceptIds.includes(c.id));
  const activeConcepts = chosenConcepts.length > 0 ? chosenConcepts : lesson.concepts;

  // Build Recap Points from official concepts + teacher notes
  const points: string[] = [
    `1. مراجعة شاملة وأسئلة تفاعلية استهلالية وتكريم الأبطال المتفوقين في الحصة السابقة.`
  ];

  activeConcepts.forEach((c, idx) => {
    points.push(`${idx + 2}. شرح وتطبيق عملي على مفهوم (${c.nameAr}) - [${c.nameEn}].`);
  });

  if (teacherVoiceText && teacherVoiceText.trim().length > 10) {
    points.push(`${points.length + 1}. ملحوظات وشروحات المدرب الصوتية بالحصة: "${teacherVoiceText.trim()}"`);
  }

  if (teacherNotes && teacherNotes.trim().length > 5 && teacherNotes !== teacherVoiceText) {
    points.push(`${points.length + 1}. تطبيق المعمل والملاحظات الإضافية: ${teacherNotes.trim()}`);
  }

  points.push(`${points.length + 1}. حل تدريبات وتطبيقات عملية بالمعمل والتأكد من إتقان كل بطل لجميع المفاهيم المقررة.`);

  // Build Homework Tasks aligned with curriculum lesson
  const tasks: string[] = [...lesson.defaultHomework];
  if (chosenConcepts.length > 0) {
    tasks.unshift(`كتابة وتلخيص المفاهيم المشروحة في الحصة (${chosenConcepts.map(c => c.nameAr.split('(')[0].trim()).join('، ')}) في كشكول التدريب.`);
  }

  const bonusChallenge = lesson.bonusChallenge || '🌟 بونص متميز: تسجيل فويس قصير بصوتك تلخص فيه أهم فكرة تعلمتها في درس اليوم!';
  const nextPrepPoints = lesson.nextPrep.length > 0 ? lesson.nextPrep : ['إحضار كشكول التدريب والمتابعة والمحافظة على المذاكرة المنتظمة.'];

  const stageName = lesson.gradeNameAr;
  const closingMessage = `أبطال ومبدعو ${stageName} (${groupName || 'مجموعة اللغات المعتمدة'})، تفاعل وفهم راقٍ وتطبيق متميز في درس اليوم! فخور جداً باجتهادكم ومستواكم المتقدم. استمروا في التألق! 🚀⭐💻`;

  const detailedNotes = `تمت تغطية عناصر (${lesson.titleAr}) بنجاح وتطبيق المفاهيم المقررة رسمياً لمنهج 2026/2027 مع تفاعل تطبيقي ملموس ومتابعة كراسات التدريب.`;

  return {
    title: `${lesson.titleAr} - ${lesson.titleEn} 🌐💻`,
    recapSummary: {
      points,
      detailedNotes
    },
    homeworkTasks: {
      tasks,
      bonusChallenge,
      allowMultiPageUpload: true
    },
    nextLecturePrep: {
      prepPoints: nextPrepPoints,
      teaserNotes: `المحاضرة القادمة سننتقل للخطوة التالية في المنهج المعتمد بتطبيقات ومسابقات كاهوت جديدة!`
    },
    closingMessage
  };
}
