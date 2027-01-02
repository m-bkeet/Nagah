export interface RevisionSlideSection {
  heading: string;
  headingAr?: string;
  bullets: string[];
  accent?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet';
}

export interface RevisionSlideTable {
  headers: string[];
  rows: string[][];
}

export interface RevisionSlideRadialNode {
  title: string;
  subtitle?: string;
  color?: string;
}

export interface RevisionSlideRadialHub {
  centerEn: string;
  centerAr?: string;
  nodes: RevisionSlideRadialNode[];
}

export interface RevisionSlide {
  id: string;
  unitNumber: number;
  lessonNumber: number;
  slideIndexInLesson: number;
  titleEn: string;
  titleAr: string;
  subtitle?: string;
  themeColor: string;
  keyTakeawayAr: string;
  sections: RevisionSlideSection[];
  table?: RevisionSlideTable;
  radialHub?: RevisionSlideRadialHub;
  layout?: 'auto' | 'two-column' | 'radial' | 'table' | 'cards';
}

export interface RevisionQuestion {
  id: string;
  sourceNo: number;
  type: 'mcq' | 'true_false' | 'scientific_term' | 'correct_underlined' | 'short_answer';
  unit: number;
  lesson: number;
  text: string;
  textAr: string;
  options: string[];
  optionsAr: string[];
  correctAnswer: string;
  correctAnswerEn?: string;
  correctAnswerAr?: string;
  underlinedWord?: string;
  underlinedWordAr?: string;
  keywords?: string[];
  explanationAr: string;
  explanationEn?: string;
  thinkingSeconds: number;
  keepInLessonPool?: boolean;
}

export interface RevisionLesson {
  id: string;
  unitNumber: number;
  lessonNumber: number;
  titleEn: string;
  titleAr: string;
  slides: RevisionSlide[];
  questions: RevisionQuestion[];
}

export interface RevisionUnit {
  unitNumber: number;
  id: string;
  titleEn: string;
  titleAr: string;
  lectureLabelAr: string;
  lessons: RevisionLesson[];
  allSlides: RevisionSlide[];
}

export interface RevisionExamModel {
  id: string;
  deterministicId?: string;
  category?: 'guided' | 'revision';
  categoryLabelAr?: string;
  modelNumber: number;
  title: string;
  titleAr: string;
  description: string;
  gradeKey: string;
  gradeLabel: string;
  subject: string;
  durationMinutes: number;
  questions: RevisionQuestion[];
}

export interface RevisionPack {
  id: string;
  gradeKey: string;
  gradeLabel: string;
  termLabel: string;
  subject: string;
  title: string;
  titleAr: string;
  sourcePdfUrl: string;
  units: RevisionUnit[];
  allQuestions: RevisionQuestion[];
  models: RevisionExamModel[];
}

export const GRADE6_ICT_SOURCE_PDF_URL = '/assets/aistudio/ict_6_Final_Revision_d95dc626.pdf';

// ============================================================================
// VISUAL SUMMARY SLIDES — UNIT 1 (6 LESSONS) & UNIT 2 (6 LESSONS)
// 1–2 high-clarity slides per lesson covering 100% of PDF pages 2–12
// ============================================================================
export const GRADE6_ICT_SLIDES: RevisionSlide[] = [
  // ---------- UNIT 1, LESSON 1 ----------
  {
    id: 'u1-l1-s1',
    unitNumber: 1,
    lessonNumber: 1,
    slideIndexInLesson: 1,
    titleEn: 'Computer Networks & Network Devices',
    titleAr: 'شبكات الكمبيوتر وأجهزة الشبكة',
    subtitle: 'Unit 1 · Lesson 1 (Part 1)',
    themeColor: '#2563eb',
    keyTakeawayAr: 'الشبكة تربط الأجهزة لتبادل البيانات: المودم يحوّل إشارة ISP لإشارة رقمية، والسويتش ذكي يرسل لجهاز محدد.',
    sections: [
      {
        heading: 'Computer Networks',
        headingAr: 'شبكات الكمبيوتر',
        accent: 'sky',
        bullets: [
          'Groups of computer devices connected together to communicate and share information.',
          'Types: Wired networks (use Ethernet cables plugged into ports) & Wireless networks (connect without wires via Wi-Fi).'
        ]
      },
      {
        heading: 'Essential Network Devices',
        headingAr: 'أجهزة الشبكة الأساسية',
        accent: 'indigo',
        bullets: [
          'Modem: Connects the Internet to your home; converts ISP signal → Digital Signal.',
          'Switches (Intelligent devices): Send data to a specific device over a network (easier & faster).',
          'Router: Provides Internet throughout home, sends data between devices (wired or Wi-Fi).',
          'LAN (Local Area Network): Connects devices via cables (wired) — Example: School computer lab.'
        ]
      }
    ]
  },
  {
    id: 'u1-l1-s2',
    unitNumber: 1,
    lessonNumber: 1,
    slideIndexInLesson: 2,
    titleEn: 'Artificial Intelligence (AI) & Its Applications',
    titleAr: 'الذكاء الاصطناعي (AI) وتطبيقاته',
    subtitle: 'Unit 1 · Lesson 1 (Part 2)',
    themeColor: '#4f46e5',
    keyTakeawayAr: 'الذكاء الاصطناعي يحاكي تفكير الإنسان ويتعلم ويستنتج ويتنبأ بأعطال الشبكات.',
    sections: [
      {
        heading: 'What is Artificial Intelligence (AI)?',
        headingAr: 'ما هو الذكاء الاصطناعي؟',
        accent: 'violet',
        bullets: [
          'A comprehensive term for computer applications that perform complex tasks simulating human thinking and performance (learn & reason).'
        ]
      },
      {
        heading: '5 Key Applications of AI',
        headingAr: 'أهم 5 تطبيقات للذكاء الاصطناعي',
        accent: 'emerald',
        bullets: [
          '1. Learn and deduce (التعلم والاستنتاج).',
          '2. Write an article on a topic (كتابة مقال حول موضوع).',
          '3. Imitate sounds with natural human tone (تقليد الأصوات).',
          '4. Create videos (إنشاء الفيديوهات).',
          '5. Predict faults that may occur in networks (التنبؤ بأعطال الشبكات).'
        ]
      }
    ]
  },

  // ---------- UNIT 1, LESSON 2 ----------
  {
    id: 'u1-l2-s1',
    unitNumber: 1,
    lessonNumber: 2,
    slideIndexInLesson: 1,
    titleEn: 'Augmented Reality (AR) vs Virtual Reality (VR)',
    titleAr: 'الواقع المعزز (AR) والواقع الافتراضي (VR)',
    subtitle: 'Unit 1 · Lesson 2 (Part 1)',
    themeColor: '#0284c7',
    keyTakeawayAr: 'AR يدمج الحقيقي بالافتراضي (مثل ألعاب الموبايل)، بينما VR بيئة ثلاثية الأبعاد كاملة تحتاج نظارة VR.',
    sections: [
      {
        heading: 'Augmented Reality (AR)',
        headingAr: 'الواقع المعزز (AR)',
        accent: 'sky',
        bullets: [
          'Combines the real world with a virtual world by displaying 3D models that look real.',
          'Examples: Phone games placing cartoon characters in real places, or viewing how new furniture looks in your house.'
        ]
      },
      {
        heading: 'Virtual Reality (VR)',
        headingAr: 'الواقع الافتراضي (VR)',
        accent: 'indigo',
        bullets: [
          'A virtual 3D environment allowing users to explore and interact as if it were reality.',
          'Users wear a VR headset that blocks out the real world for immersive views.',
          'Applications: Visit far museums / ancient sites virtually, see giant atoms/insects, or play flight/space games.'
        ]
      }
    ]
  },
  {
    id: 'u1-l2-s2',
    unitNumber: 1,
    lessonNumber: 2,
    slideIndexInLesson: 2,
    titleEn: 'AI in Everyday Life',
    titleAr: 'الذكاء الاصطناعي في حياتنا اليومية',
    subtitle: 'Unit 1 · Lesson 2 (Part 2)',
    themeColor: '#7c3aed',
    keyTakeawayAr: 'الذكاء الاصطناعي يتوقع الكلمة التالية، يفتح هاتفك بالتعرف على الوجه، ويدير روبوتات المصانع.',
    sections: [
      {
        heading: 'Core Definition',
        headingAr: 'التعريف المختصر',
        accent: 'violet',
        bullets: [
          'AI is the ability of the computer to think, learn, and deduce.'
        ]
      },
      {
        heading: '3 Daily AI Examples',
        headingAr: 'أمثلة يومية للذكاء الاصطناعي',
        accent: 'emerald',
        bullets: [
          '1. Predicts the word you will write from previously written words.',
          '2. Unlocks your phone using facial recognition.',
          '3. Robots that manufacture products in factories.'
        ]
      }
    ]
  },

  // ---------- UNIT 1, LESSON 3 ----------
  {
    id: 'u1-l3-s1',
    unitNumber: 1,
    lessonNumber: 3,
    slideIndexInLesson: 1,
    titleEn: 'Assistive Technology & User Experience',
    titleAr: 'التكنولوجيا المساعدة وتجربة المستخدم',
    subtitle: 'Unit 1 · Lesson 3',
    themeColor: '#059669',
    keyTakeawayAr: 'التكنولوجيا المساعدة تعزّز استقلالية ذوي الهمم، وتجربة المستخدم قد تكون إيجابية أو سلبية وتُقيَّم بـ 4 معايير.',
    sections: [
      {
        heading: 'Assistive Technology Goals & Tools',
        headingAr: 'أهداف وأدوات التكنولوجيا المساعدة',
        accent: 'emerald',
        bullets: [
          'Goals: (1) Improve independence of individuals. (2) Improve the lives of people of determination.',
          'Smartphones: Enlarge text or voice commands for poor vision or hand difficulty.',
          'Braille terminal & scanning/reading machines: Help blind/visually impaired read and write.',
          'Smart gloves: Translate signs for deaf people into speech or text immediately.'
        ]
      },
      {
        heading: 'User Experience (UX)',
        headingAr: 'تجربة المستخدم',
        accent: 'amber',
        bullets: [
          'Describes how people use and interact with a product and evaluate it (Positive or Negative).',
          '4 Evaluation Factors: Useful & easy to use · Desirable · Accessible · Developed.'
        ]
      }
    ]
  },

  // ---------- UNIT 1, LESSON 4 ----------
  {
    id: 'u1-l4-s1',
    unitNumber: 1,
    lessonNumber: 4,
    slideIndexInLesson: 1,
    titleEn: 'Digital Research Tools & Databases',
    titleAr: 'أدوات البحث الرقمي وقواعد البيانات',
    subtitle: 'Unit 1 · Lesson 4 (Part 1)',
    themeColor: '#0d9488',
    keyTakeawayAr: 'بنك المعرفة EKB وفهرس مكتبة الإسكندرية قواعد بيانات موثوقة، بينما نتائج جوجل قد تكون غير موثوقة.',
    sections: [
      {
        heading: 'Databases vs Search Engines',
        headingAr: 'قواعد البيانات ومحركات البحث',
        accent: 'sky',
        bullets: [
          'Database: Very organized collection of information stored on a computer system, easy to access using keywords.',
          'Egyptian Knowledge Bank (EKB): A very large public database.',
          'Library Catalog (e.g. Alexandria Library Catalog): A database including all books & items owned by a library.',
          'Internet Search (Google): Be careful! May give unreliable information — verify credibility & accuracy.'
        ]
      }
    ]
  },
  {
    id: 'u1-l4-s2',
    unitNumber: 1,
    lessonNumber: 4,
    slideIndexInLesson: 2,
    titleEn: 'Essential Word Processing Shortcuts',
    titleAr: 'اختصارات معالجة النصوص الأساسية',
    subtitle: 'Unit 1 · Lesson 4 (Part 2)',
    themeColor: '#0f766e',
    keyTakeawayAr: 'النسخ Ctrl+C (يبقي الأصل)، القص Ctrl+X (ينقل الأصل)، واللصق Ctrl+V (يضع المحتوى في مكان جديد).',
    sections: [
      {
        heading: 'Copy, Cut & Paste Commands',
        headingAr: 'أوامر النسخ والقص واللصق',
        accent: 'emerald',
        bullets: [
          'Most commonly used commands in word processing programs (like Word) to edit and organize text quickly.'
        ]
      }
    ],
    table: {
      headers: ['Command', 'Shortcut', 'Function'],
      rows: [
        ['Copy (نسخ)', 'Ctrl + C', 'Makes a copy of the selected item without removing the original.'],
        ['Cut (قص)', 'Ctrl + X', 'Moves (removes) the selected item from its original place.'],
        ['Paste (لصق)', 'Ctrl + V', 'Places the copied or cut item in a new place.']
      ]
    }
  },

  // ---------- UNIT 1, LESSON 5 ----------
  {
    id: 'u1-l5-s1',
    unitNumber: 1,
    lessonNumber: 5,
    slideIndexInLesson: 1,
    titleEn: 'Operating Systems (Computers & Mobile)',
    titleAr: 'أنظمة التشغيل للكمبيوتر والموبايل',
    subtitle: 'Unit 1 · Lesson 5 (Part 1)',
    themeColor: '#2563eb',
    keyTakeawayAr: 'نظام التشغيل يدير وظائف الجهاز والمكونات والبرامج. Windows وiOS وmacOS مغلقة المصدر، بينما Android وROS مفتوحة المصدر.',
    sections: [
      {
        heading: 'Operating System (OS)',
        headingAr: 'ما هو نظام التشغيل؟',
        accent: 'indigo',
        bullets: [
          'The software that manages and controls a computer’s functions, hardware, and software.'
        ]
      }
    ],
    table: {
      headers: ['OS', 'Devices', 'Key Facts'],
      rows: [
        ['Microsoft Windows', 'PCs / Laptops', 'Most popular worldwide · Closed-source software.'],
        ['macOS', 'Apple MacBook & iMac', 'Runs exclusively on Apple computers · Closed-source.'],
        ['Android', 'Most Smartphones', 'Most popular mobile OS · Open-source software.'],
        ['Apple iOS', 'iPhone & iPad', 'Very safe · Closed-source software.']
      ]
    }
  },
  {
    id: 'u1-l5-s2',
    unitNumber: 1,
    lessonNumber: 5,
    slideIndexInLesson: 2,
    titleEn: 'Open-Source vs Closed-Source & Advanced OS',
    titleAr: 'البرمجيات مفتوحة ومغلقة المصدر والأنظمة المتطورة',
    subtitle: 'Unit 1 · Lesson 5 (Part 2)',
    themeColor: '#4338ca',
    keyTakeawayAr: 'المفتوحة يمكن قراءة وتعديل كودها، المغلقة للمالك فقط. نظام ROS مفتوح المصدر لبناء تطبيقات الروبوت.',
    sections: [
      {
        heading: 'Open-Source vs Closed-Source',
        headingAr: 'الفرق بين مفتوح المصدر ومغلق المصدر',
        accent: 'sky',
        bullets: [
          'Open-source Software: Anyone can read and modify the programming code (e.g., Android, ROS).',
          'Closed-source Software: No one can see or modify the code except the owner (e.g., Windows, Apple iOS).'
        ]
      },
      {
        heading: 'Advanced Operating Systems',
        headingAr: 'أنظمة التشغيل المتطورة',
        accent: 'violet',
        bullets: [
          '1. Robot Operating System (ROS): Open-source OS used to build robotic applications.',
          '2. Self-driving Cars Operating Systems.'
        ]
      }
    ]
  },

  // ---------- UNIT 1, LESSON 6 ----------
  {
    id: 'u1-l6-s1',
    unitNumber: 1,
    lessonNumber: 6,
    slideIndexInLesson: 1,
    titleEn: 'HTML Language & Basic Page Structure',
    titleAr: 'لغة HTML وهيكلة صفحات الويب',
    subtitle: 'Unit 1 · Lesson 6 (Part 1)',
    themeColor: '#ea580c',
    keyTakeawayAr: 'HTML هي لغة إنشاء صفحات الويب وتُحفظ بامتداد .html وتتكون الوسوم من 3 أجزاء: وسم بداية + محتوى + وسم نهاية.',
    sections: [
      {
        heading: 'HTML Essentials',
        headingAr: 'أساسيات HTML',
        accent: 'amber',
        bullets: [
          'Hyper Text Markup Language (HTML): Standard programming/markup language that describes the structure of web pages.',
          'Save HTML files with the extension ".html".',
          'HTML tags have 3 main parts: Opening tag, Content, and Closing tag.'
        ]
      }
    ],
    table: {
      headers: ['HTML Tag', 'Usage'],
      rows: [
        ['<html> ... </html>', 'Main tag; defines the start and end of the HTML page.'],
        ['<head> ... </head>', 'Important info about the page not shown in content (like title).'],
        ['<title> ... </title>', 'Defines the page title shown on the browser tab.'],
        ['<body> ... </body>', 'Contains all visible content (text, images, etc.).']
      ]
    }
  },
  {
    id: 'u1-l6-s2',
    unitNumber: 1,
    lessonNumber: 6,
    slideIndexInLesson: 2,
    titleEn: 'HTML Headings, Text Formatting & Images',
    titleAr: 'وسوم العناوين والفقرات وتنسيق النصوص والصور في HTML',
    subtitle: 'Unit 1 · Lesson 6 (Part 2)',
    themeColor: '#c2410c',
    keyTakeawayAr: '<h1> أكبر عنوان، <h6> أصغر عنوان، <p> فقرة، <strong> خط عريض، <i> خط مائل، <img> إدراج صورة.',
    sections: [
      {
        heading: 'Quick Exam Tip',
        headingAr: 'نصيحة سريعة للامتحان',
        accent: 'rose',
        bullets: [
          'Subheadings (<h2>) make text easy to scan and read on a web page.'
        ]
      }
    ],
    table: {
      headers: ['HTML Tag', 'Function'],
      rows: [
        ['<h1> ... </h1>', 'Largest heading (أكبر عنوان).'],
        ['<h2> ... </h2>', 'Subheading (عنوان فرعي يسهل القراءة).'],
        ['<h6> ... </h6>', 'Smallest heading (أصغر عنوان).'],
        ['<p> ... </p>', 'Writes a paragraph of text (فقرة نصية).'],
        ['<strong> ... </strong>', 'Makes text BOLD (خط عريض).'],
        ['<i> ... </i>', 'Makes text ITALIC (خط مائل).'],
        ['<img>', 'Inserts an image (إدراج صورة).']
      ]
    }
  },

  // ---------- UNIT 2, LESSON 1 ----------
  {
    id: 'u2-l1-s1',
    unitNumber: 2,
    lessonNumber: 1,
    slideIndexInLesson: 1,
    titleEn: 'Disadvantages of Online Games',
    titleAr: 'مخاطر الألعاب الإلكترونية (بدنية، نفسية، أمنية)',
    subtitle: 'Unit 2 · Lesson 1 (Part 1)',
    themeColor: '#dc2626',
    keyTakeawayAr: 'فرّق جيداً: ألم الظهر والعين والسمنة = مخاطر بدنية؛ التنمر والقلق والعدوانية = مخاطر نفسية؛ الغرباء والروابط = مخاطر أمنية.',
    sections: [
      {
        heading: '1. Physical Dangers (مخاطر بدنية)',
        accent: 'rose',
        bullets: ['Back and neck problems.', 'Eye dryness, eye strain & blurry vision.', 'Weight gain (lack of exercise).']
      },
      {
        heading: '2. Psychological Dangers (مخاطر نفسية)',
        accent: 'amber',
        bullets: [
          'Cyberbullying (large gaming communities have cyberbullies — do not respond, tell your family).',
          'Anxiety, depression, stress, isolation, and aggressive feelings / violence.',
          'Negatively affects sleep, study, and family time.'
        ]
      },
      {
        heading: '3. Security Dangers (مخاطر أمنية)',
        accent: 'indigo',
        bullets: ['Chatting with strangers & sharing personal info.', 'Clicking unknown links (steals personal info or spreads viruses).']
      }
    ]
  },
  {
    id: 'u2-l1-s2',
    unitNumber: 2,
    lessonNumber: 1,
    slideIndexInLesson: 2,
    titleEn: 'Responsible Gaming Practices',
    titleAr: 'ممارسات اللعب المسؤول والآمن',
    subtitle: 'Unit 2 · Lesson 1 (Part 2)',
    themeColor: '#16a34a',
    keyTakeawayAr: 'استراحات ورياضة (بدنية)، وقت محدد واستشارة الوالدين (نفسية)، عدم مشاركة البيانات وإعدادات الخصوصية (أمنية).',
    sections: [
      {
        heading: 'How to Stay Safe While Gaming',
        headingAr: 'كيف تحمي نفسك أثناء اللعب؟',
        accent: 'emerald',
        bullets: [
          'Avoid Physical Dangers: Take breaks from the screen · Stay active and exercise.',
          'Avoid Psychological Dangers: Set fixed play times · Do not use games to escape problems · Turn to parents if you face risks.',
          'Avoid Security Dangers: Never share personal info (or put it in username) · Play only with people you know · Use privacy settings.'
        ]
      }
    ]
  },

  // ---------- UNIT 2, LESSON 2 ----------
  {
    id: 'u2-l2-s1',
    unitNumber: 2,
    lessonNumber: 2,
    slideIndexInLesson: 1,
    titleEn: 'Protecting Yourself & Your Data',
    titleAr: 'حماية نفسك وبياناتك (كلمات المرور، MFA، والتشفير)',
    subtitle: 'Unit 2 · Lesson 2',
    themeColor: '#2563eb',
    keyTakeawayAr: 'كلمة المرور القوية ≥ 8 رموز عشوائية، MFA يحتاج طريقتين على الأقل، التشفير الكامل يحول البيانات لشفرة لا يفتحها سواك.',
    sections: [
      {
        heading: 'Identity & Device Protection',
        headingAr: 'طرق تأكيد الهوية وحماية الجهاز',
        accent: 'indigo',
        bullets: [
          'Strong Passwords: At least 8 random characters (letters, numbers, and symbols), hard to guess.',
          'Multi-Factor Authentication (MFA): Requires at least TWO ways to identify yourself.',
          'Fingerprint Authentication: Scans your finger for confirmation.',
          'Facial Recognition: Uses device camera + AI to recognize your face.',
          'Full Encryption: Converts data into a code so only YOU can access it.'
        ]
      },
      {
        heading: 'If Your Data Is Exposed to Risk',
        headingAr: 'ماذا تفعل عند تعرض بياناتك للخطر؟',
        accent: 'rose',
        bullets: [
          '1. Inform your parents or a trusted adult immediately.',
          '2. Report data theft to the responsible authorities.'
        ]
      }
    ]
  },

  // ---------- UNIT 2, LESSON 3 ----------
  {
    id: 'u2-l3-s1',
    unitNumber: 2,
    lessonNumber: 3,
    slideIndexInLesson: 1,
    titleEn: 'Cyber Security & Online Safety Precautions',
    titleAr: 'الأمن السيبراني واحتياطات الأمان عبر الإنترنت',
    subtitle: 'Unit 2 · Lesson 3 (Part 1)',
    themeColor: '#0284c7',
    keyTakeawayAr: 'الأمن السيبراني يحمي أجهزتك وبياناتك. غيّر كلمة المرور كل 3 شهور، ولا تشارك معلوماتك الشخصية، واستخدم مضاد فيروسات.',
    sections: [
      {
        heading: 'Cyber Security',
        headingAr: 'الأمن السيبراني',
        accent: 'sky',
        bullets: ['Protection of our devices and personal information from online threats such as hackers or viruses.']
      },
      {
        heading: '4 Online Safety Precautions',
        headingAr: 'احتياطات الأمان الأربعة',
        accent: 'emerald',
        bullets: [
          'Strong Passwords: Hard to guess & change every 3 months.',
          'Safe Sharing: Never post photos, phone numbers, home address, or school name; share positive ideas/hobbies instead.',
          'Strangers: Do not communicate with unknown people; avoid anyone making you uncomfortable.',
          'Security Software: Use antivirus software and secure web browsers (avoid unsecured Wi-Fi).'
        ]
      }
    ]
  },
  {
    id: 'u2-l3-s2',
    unitNumber: 2,
    lessonNumber: 3,
    slideIndexInLesson: 2,
    titleEn: 'Types of Cyber Security Threats',
    titleAr: 'أنواع التهديدات السيبرانية (البرمجيات الخبيثة والانتحال)',
    subtitle: 'Unit 2 · Lesson 3 (Part 2)',
    themeColor: '#be123c',
    keyTakeawayAr: 'Scareware نوع من Malware يدّعي وجود فيروس، وSpoofing ينتحل اسم شركة أو مشهور لسرقة بياناتك.',
    sections: [
      {
        heading: '1. Malware & Scareware (البرمجيات الخبيثة وبرمجيات التخويف)',
        accent: 'rose',
        bullets: [
          'Malware: One of the most dangerous cyber threats (includes viruses & scareware).',
          'Scareware: Fake messages pretending to be a virus alert asking you to click a link.',
          'Solution: Ignore the message, NEVER click unknown links, and verify the source.'
        ]
      },
      {
        heading: '2. Spoofing (الانتحال / الاحتيال)',
        accent: 'amber',
        bullets: [
          'Problem: Fake domain, email, or request pretending to be a trusted company or famous person asking for personal info.',
          'Solution: Never share personal info to avoid theft or money loss.'
        ]
      }
    ]
  },

  // ---------- UNIT 2, LESSON 4 ----------
  {
    id: 'u2-l4-s1',
    unitNumber: 2,
    lessonNumber: 4,
    slideIndexInLesson: 1,
    titleEn: 'Intellectual Property, Copyright & Creative Commons',
    titleAr: 'الملكية الفكرية وحقوق النشر والمشاع الإبداعي',
    subtitle: 'Unit 2 · Lesson 4 (Part 1)',
    themeColor: '#7c3aed',
    keyTakeawayAr: 'حقوق النشر جزء من الملكية الفكرية تحمي الكتب والأفلام، والمشاع الإبداعي أعمال سُمح بمشاركتها، وتصبح ملكية عامة بعد 50 سنة من وفاة المؤلف في مصر.',
    sections: [
      {
        heading: 'Protecting Creative Works',
        headingAr: 'حماية الأعمال الإبداعية',
        accent: 'violet',
        bullets: [
          'Intellectual Property: Protects new & creative works (game, story, painting) by law from being copied.',
          'Copyright: Part of Intellectual Property Rights; protects artistic & literary works (books, songs, movies, videos, web materials) and encourages creators.',
          'Creative Commons: Works granted permission by the creator to be shared.',
          'Public Domain in Egypt: Works become public property 50 years after the author’s death.'
        ]
      }
    ]
  },
  {
    id: 'u2-l4-s2',
    unitNumber: 2,
    lessonNumber: 4,
    slideIndexInLesson: 2,
    titleEn: 'Stock Exchange, E-Trading & Robo-Advisors',
    titleAr: 'البورصة والتداول الإلكتروني والمستشارون الآليون',
    subtitle: 'Unit 2 · Lesson 4 (Part 2)',
    themeColor: '#059669',
    keyTakeawayAr: 'السهم (Share) حصة صغيرة في ملكية شركة، والتداول الإلكتروني يتيح الاستثمار من أي مكان، والمستشار الآلي يقدم نصيحة ولا يتخذ القرار.',
    sections: [
      {
        heading: 'Stock Exchange & E-Trading',
        headingAr: 'البورصة والتداول المالي الإلكتروني',
        accent: 'emerald',
        bullets: [
          'Stock Exchange: A market for buying and selling company stocks (shares).',
          'Stock (Share): A small portion of ownership in a company.',
          'E-Trading: Internet apps allow trading from anywhere with independence and easy-to-use alternatives.'
        ]
      },
      {
        heading: 'Robo-Advisors (المستشارون الآليون)',
        accent: 'sky',
        bullets: [
          'Online applications that provide financial guidance and advice.',
          '1. Analyze thousands of company news in seconds · 2. Give simple advice · 3. Do NOT make decisions for the user.'
        ]
      }
    ]
  },

  // ---------- UNIT 2, LESSON 5 ----------
  {
    id: 'u2-l5-s1',
    unitNumber: 2,
    lessonNumber: 5,
    slideIndexInLesson: 1,
    titleEn: 'Cloud Computing: Concept, Pros, Cons & Providers',
    titleAr: 'الحوسبة السحابية: المفهوم والمميزات والعيوب ومزودو الخدمة',
    subtitle: 'Unit 2 · Lesson 5',
    themeColor: '#0284c7',
    keyTakeawayAr: 'الحوسبة السحابية تخزّن ملفاتك على خوادم عبر الإنترنت للوصول من أي جهاز، وعيبها الأساسي الحاجة للإنترنت ومخاطر الأمان والتكلفة الإضافية.',
    sections: [
      {
        heading: 'What is Cloud Computing?',
        headingAr: 'مفهوم الحوسبة السحابية',
        accent: 'sky',
        bullets: [
          'Technology storing data & software on remote servers over the Internet for access anytime, anywhere, from any device.',
          'Service Providers: Google Drive · Microsoft OneDrive · Dropbox.'
        ]
      },
      {
        heading: 'Advantages vs Disadvantages',
        headingAr: 'المميزات مقابل العيوب',
        accent: 'emerald',
        bullets: [
          '5 Advantages: Never losing files (protects from loss/damage) · Easy sharing · Saving device space · Easy access · Data encryption.',
          '3 Disadvantages: Requires Internet connection · Security risks (data theft possibility) · Additional cost.'
        ]
      }
    ]
  },

  // ---------- UNIT 2, LESSON 6 ----------
  {
    id: 'u2-l6-s1',
    unitNumber: 2,
    lessonNumber: 6,
    slideIndexInLesson: 1,
    titleEn: 'Microsoft 365, OneDrive & Uploading Files',
    titleAr: 'مايكروسوفت 365 وتطبيق OneDrive وخطوات رفع الملفات',
    subtitle: 'Unit 2 · Lesson 6',
    themeColor: '#2563eb',
    keyTakeawayAr: 'OneDrive هو تطبيق التخزين السحابي في Microsoft 365 وOutlook للبريد وWord للكتابة؛ ارفع ملفاتك عبر زر Upload أعلى الشاشة.',
    sections: [
      {
        heading: 'Sharing & Microsoft 365 Suite',
        headingAr: 'المشاركة وحزمة Microsoft 365',
        accent: 'indigo',
        bullets: [
          'Cloud apps (like WhatsApp) send photos/files to friends abroad easily; safer than traditional device-only storage.',
          'Microsoft 365 Suite: Teams · Word (writing schoolwork) · Excel · PowerPoint (presentations) · Outlook (email) · OneDrive (cloud storage).'
        ]
      },
      {
        heading: '6 Steps to Upload to OneDrive',
        headingAr: 'خطوات رفع الملفات أو المجلدات على OneDrive',
        accent: 'emerald',
        bullets: [
          '1. Open OneDrive app/website (requires Microsoft Account).',
          '2. Click "Upload" or "Add" (usually at the TOP of the screen).',
          '3. Select file, folder, or sub-folder to save in the cloud.',
          '4. Wait for upload → 5. Check confirmation sign → 6. Access from any device!'
        ]
      }
    ]
  }
];

// ============================================================================
// ALL 200 OFFICIAL PDF QUESTIONS (100 MCQ + 100 TRUE/FALSE)
// Verified 100% against Page 30 Official Answer Key (incl. Q79 d. "all of them")
// With 100% offline pre-baked Arabic translations & smart thinking time (5–10s)
// ============================================================================
type McqTuple = [
  no: number,
  unit: 1 | 2,
  lesson: 1 | 2 | 3 | 4 | 5 | 6,
  text: string,
  textAr: string,
  options: string[],
  optionsAr: string[],
  ansIdx: number, // 0=a, 1=b, 2=c, 3=d
  explanationAr: string,
  keepInPool?: boolean
];

const RAW_MCQ: McqTuple[] = [
  [1, 1, 1, '……………… perform(s) complex tasks that mimic the human element in thinking and performance.', '……………… تؤدي مهام معقدة تحاكي العنصر البشري في التفكير والأداء.', ['Artificial Intelligence', 'Switches', 'Digital footprint', 'Wired networks'], ['الذكاء الاصطناعي', 'المحولات (Switches)', 'البصمة الرقمية', 'الشبكات السلكية'], 0, 'الذكاء الاصطناعي (AI) هو تطبيقات حاسوبية تحاكي تفكير الإنسان وأداءه.', true],
  [2, 1, 2, '……………… is the ability of the computer to think, learn and deduce.', '……………… هو قدرة الكمبيوتر على التفكير والتعلم والاستنتاج.', ['Artificial Intelligence', 'Augmented reality', 'Virtual reality', 'Game'], ['الذكاء الاصطناعي', 'الواقع المعزز', 'الواقع الافتراضي', 'لعبة'], 0, 'الذكاء الاصطناعي هو قدرة الكمبيوتر على التفكير والتعلم والاستنتاج.', true],
  [3, 1, 1, 'The technology of ……………… helps to imitate sounds by providing them with the tone of a natural human voice.', 'تساعد تكنولوجيا ……………… في تقليد الأصوات بإعطائها نبرة صوت بشري طبيعي.', ['Artificial Intelligence', 'Speakers', 'Bluetooth', 'Assistive technology'], ['الذكاء الاصطناعي', 'مكبرات الصوت', 'البلوتوث', 'التكنولوجيا المساعدة'], 0, 'من تطبيقات الذكاء الاصطناعي تقليد الأصوات البشرية بنبرة طبيعية.', true],
  [4, 1, 1, 'A ……………… is a group of computer devices connected together to communicate and exchange data.', '……………… هي مجموعة من أجهزة الكمبيوتر المتصلة معاً للتواصل وتبادل البيانات.', ['Digital fingerprint', 'Computer network', 'Word processor', 'Software'], ['البصمة الرقمية', 'شبكة الكمبيوتر', 'معالج النصوص', 'البرمجيات'], 1, 'شبكة الكمبيوتر تربط الأجهزة معاً للتواصل وتبادل المعلومات.', true],
  [5, 1, 1, 'A school computer lab connected with cables is an example of a ……………… .', 'معمل الكمبيوتر المدرسي المتصل بالكابلات هو مثال على ……………… .', ['service provider', 'Wi-Fi', 'global network', 'LAN (Wired network)'], ['مزود خدمة', 'واي فاي', 'شبكة عالمية', 'شبكة محلية LAN (شبكة سلكية)'], 3, 'معمل المدرسة المتصل بكابلات هو مثال على الشبكة المحلية السلكية LAN.', true],
  [6, 1, 1, 'Wired networks connect devices using ……………… .', 'تربط الشبكات السلكية الأجهزة باستخدام ……………… .', ['Wi-Fi', 'cables', 'switches', 'GPS'], ['واي فاي', 'الكابلات', 'المحولات', 'نظام تحديد المواقع'], 1, 'الشبكات السلكية تستخدم كابلات وأسلاكاً فعلية للتوصيل.', true],
  [7, 1, 1, 'Types of wireless networks connect devices using ……………… .', 'تربط أنواع الشبكات اللاسلكية الأجهزة باستخدام ……………… .', ['wired', 'Wi-Fi (Wireless)', 'cable', 'ports'], ['سلكي', 'واي فاي (لاسلكي)', 'كابل', 'منافذ'], 1, 'الشبكات اللاسلكية تربط الأجهزة بدون أسلاك عبر الواي فاي.', true],
  [8, 1, 1, 'The cables and wires in wired networks are connected to places called ……………… .', 'تتصل الكابلات والأسلاك في الشبكات السلكية بأماكن تُسمى ……………… .', ['ports', 'Wi-Fi', 'modem', 'switches'], ['المنافذ (Ports)', 'واي فاي', 'المودم', 'المحولات'], 0, 'تُوصَّل كابلات الإيثرنت في فتحات تُسمى المنافذ (Ports).', true],
  [9, 1, 1, 'A ……………… sends data to a specific device over a network easily and smoothly.', 'يرسل ……………… البيانات إلى جهاز محدد عبر الشبكة بسهولة وسلاسة.', ['modem', 'cable', 'switch', 'router'], ['المودم', 'الكابل', 'المحول (Switch)', 'الراوتر'], 2, 'المحول (Switch) جهاز ذكي يرسل البيانات لجهاز محدد فقط.', true],
  [10, 1, 1, 'Internet Service Provider is known by the abbreviation ……………… .', 'يُعرف مزود خدمة الإنترنت بالاختصار ……………… .', ['GPR', 'USP', 'ISP', 'GPS'], ['GPR', 'USP', 'ISP', 'GPS'], 2, 'اختصار Internet Service Provider هو ISP.', true],
  [11, 1, 1, '……………… is used to convert the signal received from the ISP into a digital signal.', 'يُستخدم ……………… لتحويل الإشارة الواردة من مزود خدمة الإنترنت إلى إشارة رقمية.', ['modem', 'ports', 'switches', 'wi-fi'], ['المودم', 'المنافذ', 'المحولات', 'واي فاي'], 0, 'المودم يحوّل إشارة ISP إلى إشارة رقمية تفهمها الأجهزة.', true],
  [12, 1, 1, 'The ……………… is a device that connects a local area network (LAN) to the Internet.', '……………… هو جهاز يربط الشبكة المحلية (LAN) بالإنترنت.', ['modem', 'laptop', 'mobile', 'HDMI'], ['المودم', 'اللابتوب', 'الموبايل', 'كابل HDMI'], 0, 'المودم هو الجهاز الذي يربط الشبكة المحلية LAN بالإنترنت.', true],
  [13, 1, 2, '……………… is a 3D environment that allows you to treat what you see and hear as if it were real.', '……………… هو بيئة ثلاثية الأبعاد تتيح لك التعامل مع ما تراه وتسمعه وكأنه حقيقي.', ['Virtual reality', 'Augmented reality', 'Switch', 'LAN'], ['الواقع الافتراضي (VR)', 'الواقع المعزز (AR)', 'المحول', 'شبكة محلية'], 0, 'الواقع الافتراضي VR بيئة ثلاثية الأبعاد افتراضية كاملة.', true],
  [14, 1, 2, 'You can go to an ancient archaeological site and go back thousands of years using ……………… technology.', 'يمكنك زيارة موقع أثري قديم والعودة آلاف السنين باستخدام تكنولوجيا ……………… .', ['Virtual reality', 'Modem', 'Bluetooth', 'Router'], ['الواقع الافتراضي', 'المودم', 'البلوتوث', 'الراوتر'], 0, 'الواقع الافتراضي يتيح زيارة المتاحف والمواقع الأثرية افتراضياً.', true],
  [15, 1, 2, 'To experience virtual reality, users often wear ……………… .', 'لتجربة الواقع الافتراضي، يرتدي المستخدمون غالباً ……………… .', ['3D glasses', 'smart gloves', 'AR glasses', 'VR headsets'], ['نظارات 3D', 'قفازات ذكية', 'نظارات AR', 'سماعات/نظارات الواقع الافتراضي (VR headsets)'], 3, 'نظارة الواقع الافتراضي VR headset تحجب العالم الحقيقي وتمنح تجربة غامرة.', true],
  [16, 1, 2, 'Technology of ……………… combines the real world and virtual reality.', 'تجمع تكنولوجيا ……………… بين العالم الحقيقي والواقع الافتراضي.', ['augmented reality', 'router', 'Bluetooth', 'digital footprint'], ['الواقع المعزز (AR)', 'الراوتر', 'البلوتوث', 'البصمة الرقمية'], 0, 'الواقع المعزز AR يدمج العالم الحقيقي مع مجسمات افتراضية ثلاثية الأبعاد.', true],
  [17, 1, 2, '……………… technology helps in teaching interactively and consolidating information.', 'تساعد تكنولوجيا ……………… في التعليم التفاعلي وترسيخ المعلومات.', ['Digital footprint', 'Switch', 'Modem', 'Augmented reality'], ['البصمة الرقمية', 'المحول', 'المودم', 'الواقع المعزز (AR)'], 3, 'الواقع المعزز يجعل التعلم تفاعلياً ويساعد على ترسيخ المعلومات.', true],
  [18, 1, 2, 'You can see atoms and insects larger than you using ……………… technology.', 'يمكنك رؤية الذرات والحشرات أكبر من حجمك باستخدام تكنولوجيا ……………… .', ['virtual reality', 'switches', 'modem', 'router'], ['الواقع الافتراضي (VR)', 'المحولات', 'المودم', 'الراوتر'], 0, 'الواقع الافتراضي يسمح باستكشاف الذرات والحشرات بحجم عملاق.', true],
  [19, 1, 2, '……………… technology is used to unlock the phone using the facial recognition system.', 'تُستخدم تكنولوجيا ……………… لفتح الهاتف باستخدام نظام التعرف على الوجه.', ['Assistive technology', 'Artificial intelligence', 'Virtual reality', 'Switch'], ['التكنولوجيا المساعدة', 'الذكاء الاصطناعي', 'الواقع الافتراضي', 'المحول'], 1, 'الذكاء الاصطناعي يُستخدم في التعرف على الوجه لفتح الهاتف.', true],
  [20, 1, 3, '……………… technology is the latest and most advanced version of services and products.', 'التكنولوجيا ……………… هي أحدث وأكثر النسخ تطوراً من الخدمات والمنتجات.', ['Advanced', 'Old', 'Past', 'Traditional'], ['المتطورة (Advanced)', 'القديمة', 'السابقة', 'التقليدية'], 0, 'التكنولوجيا المتطورة (Cutting-edge / Advanced) هي أحدث إصدارات الخدمات والمنتجات.', true],
  [21, 1, 3, 'The ……………… machine helps the visually impaired to read.', 'تساعد آلة ……………… ضعاف البصر على القراءة.', ['scanning and reading', 'printing', 'artificial leg', 'photography'], ['المسح والقراءة', 'الطباعة', 'الساق الاصطناعية', 'التصوير'], 0, 'آلة المسح والقراءة تساعد ضعاف البصر على قراءة النصوص.', true],
  [22, 1, 3, '……………… helped in the immediate interpretation of signs for deaf people.', 'ساعدت ……………… في الترجمة الفورية للإشارات للأشخاص الصم.', ['Screen enlargement programs', 'Bell ball', 'Artificial leg', 'Smart gloves'], ['برامج تكبير الشاشة', 'كرة الجرس', 'الساق الاصطناعية', 'القفازات الذكية'], 3, 'القفازات الذكية تترجم لغة الإشارة فوراً إلى كلام أو نص.', true],
  [23, 1, 3, '……………… technology has helped people with disabilities to enlarge the screen and audio, and convert speech to text and vice versa.', 'ساعدت التكنولوجيا ……………… ذوي الإعاقة في تكبير الشاشة والصوت وتحويل الكلام لنص والعكس.', ['Traditional', 'Past', 'Assistive', 'The pirate'], ['التقليدية', 'الماضية', 'المساعدة (Assistive)', 'القرصان'], 2, 'التكنولوجيا المساعدة تدعم ذوي الهمم بتكبير الشاشة وتحويل الكلام لنص.', true],
  [24, 1, 3, '……………… improves the lives of people with disabilities.', 'تُحسّن ……………… حياة الأشخاص ذوي الإعاقة.', ['Assistive technology', 'Old technology', 'Traditional technology', 'Complex technology'], ['التكنولوجيا المساعدة', 'التكنولوجيا القديمة', 'التكنولوجيا التقليدية', 'التكنولوجيا المعقدة'], 0, 'الهدف الأساسي للتكنولوجيا المساعدة هو تحسين حياة ذوي الهمم.', false],
  [25, 1, 3, 'One of the most important goals of assistive technology is ……………… .', 'أحد أهم أهداف التكنولوجيا المساعدة هو ……………… .', ['difficulty in use', "improving someone's independence", 'not useful to others', 'difficulty reaching'], ['صعوبة الاستخدام', 'تحسين استقلالية الفرد', 'غير مفيدة للآخرين', 'صعوبة الوصول'], 1, 'تهدف التكنولوجيا المساعدة إلى تعزيز استقلالية الأفراد.', true],
  [26, 1, 3, '……………… describes how people use and interact with technological devices.', 'تصف ……………… كيف يستخدم الناس الأجهزة التكنولوجية ويتفاعلون معها.', ['HTML', 'Evaluation', 'User Experience', 'Interface'], ['HTML', 'التقييم', 'تجربة المستخدم (User Experience)', 'الواجهة'], 2, 'تجربة المستخدم (UX) تصف تفاعل الناس مع المنتج وتقييمهم له.', true],
  [27, 1, 3, 'One of the points to consider when buying a good product is ……………… .', 'إحدى النقاط التي يجب مراعاتها عند شراء منتج جيد هي ……………… .', ['the usability', 'the difficulty in use', 'not needed', 'the manufacturing country'], ['سهولة الاستخدام (القابلية للاستخدام)', 'صعوبة الاستخدام', 'عدم الحاجة إليه', 'بلد التصنيع'], 0, 'من عوامل تقييم المنتج الجيد أن يكون مفيداً وسهل الاستخدام.', true],
  [28, 1, 3, 'One of the elements of good product evaluation is ……………… .', 'أحد عناصر التقييم الجيد للمنتج هو ……………… .', ['the high-cost', 'the poor manufacturing', 'the ability to find a solution', 'the manufacturing country'], ['التكلفة العالية', 'سوء التصنيع', 'القدرة على إيجاد حل (مفيد)', 'بلد التصنيع'], 2, 'المنتج الجيد يكون مفيداً ويساعد في حل مشكلة للمستخدم.', true],
  [29, 1, 4, '……………… are a collection of information, usually stored in a computer system.', '……………… هي مجموعة من المعلومات تُخزَّن عادةً في نظام كمبيوتر.', ['Paper books', 'Search engines', 'Databases', 'Digital search tools'], ['الكتب الورقية', 'محركات البحث', 'قواعد البيانات', 'أدوات البحث الرقمي'], 2, 'قواعد البيانات مجموعة منظمة من المعلومات مخزنة على الكمبيوتر لسهولة الوصول.', true],
  [30, 1, 4, 'The Egyptian Knowledge Bank (EKB) is a type of ……………… .', 'بنك المعرفة المصري (EKB) هو نوع من ……………… .', ['games applications', 'search engine', 'database', 'none of them'], ['تطبيقات الألعاب', 'محرك بحث', 'قاعدة بيانات', 'لا شيء مما سبق'], 2, 'بنك المعرفة المصري قاعدة بيانات عامة ضخمة وموثوقة.', true],
  [31, 1, 4, '……………… is a database that contains all the sources and items owned by a library.', '……………… هو قاعدة بيانات تحتوي على جميع المصادر والعناصر التي تملكها المكتبة.', ['Library catalog', 'Internet', 'Paint program', 'Search engine'], ['فهرس المكتبة', 'الإنترنت', 'برنامج الرسام', 'محرك البحث'], 0, 'فهرس المكتبة قاعدة بيانات تضم كل الكتب والمصادر بالمكتبة.', true],
  [32, 1, 4, 'You can also search for information from magazines and newspapers through ……………… .', 'يمكنك أيضاً البحث عن معلومات من المجلات والصحف من خلال ……………… .', ['Operating system', 'database', 'library catalog', 'none of them'], ['نظام التشغيل', 'قاعدة البيانات', 'فهرس المكتبة', 'لا شيء مما سبق'], 1, 'قواعد البيانات العامة مثل EKB تتيح البحث في المجلات والصحف.', true],
  [33, 1, 4, 'When you search online, make sure the result you get is ……………… .', 'عندما تبحث عبر الإنترنت، تأكد أن النتيجة التي تحصل عليها ……………… .', ['credible', 'accurate', 'biased', 'both a and b'], ['موثوقة', 'دقيقة', 'متحيزة', 'كلاهما (أ) و (ب)'], 3, 'يجب التأكد من أن نتائج البحث عبر الإنترنت موثوقة ودقيقة.', true],
  [34, 1, 4, 'To move content from one place to another, use the ……………… command.', 'لنقل محتوى من مكان إلى آخر، نستخدم أمر ……………… .', ['copy', 'cut', 'paste', 'delete'], ['نسخ (copy)', 'قص (cut)', 'لصق (paste)', 'حذف (delete)'], 1, 'أمر القص (Cut) ينقل العنصر من مكانه الأصلي إلى مكان جديد.', true],
  [35, 1, 4, 'To paste a copied text, use the shortcut ……………… .', 'للصق نص منسوخ، نستخدم الاختصار ……………… .', ['Ctrl + X', 'Ctrl + V', 'Ctrl + C', 'Ctrl + P'], ['Ctrl + X', 'Ctrl + V', 'Ctrl + C', 'Ctrl + P'], 1, 'الاختصار Ctrl + V يُستخدم للصق النص المنسوخ أو المقصوص.', true],
  [36, 1, 4, 'Copy, cut, and paste are commonly used ……………… commands.', 'النسخ والقص واللصق هي أوامر شائعة الاستخدام في ……………… .', ['drawing', 'music', 'word processing', 'gaming'], ['الرسم', 'الموسيقى', 'معالجة النصوص', 'الألعاب'], 2, 'أوامر النسخ والقص واللصق من أكثر الأوامر استخداماً في برامج معالجة النصوص.', true],
  [37, 2, 6, '……………… is a program used to make presentations.', '……………… هو برنامج يُستخدم لعمل العروض التقديمية.', ['Excel', 'PowerPoint', 'Word', 'Database'], ['إكسل', 'باوربوينت', 'وورد', 'قاعدة بيانات'], 1, 'برنامج PowerPoint يُستخدم لإنشاء العروض التقديمية.', true],
  [38, 1, 5, 'The ……………… is the software that manages and controls a computer’s functions.', '……………… هو البرنامج الذي يدير ويتحكم في وظائف الكمبيوتر.', ['operating system', 'hacking', 'shareware', 'encryption'], ['نظام التشغيل', 'الاختراق', 'البرامج التجريبية', 'التشفير'], 0, 'نظام التشغيل يدير وظائف الجهاز والمكونات المادية والبرمجيات.', true],
  [39, 1, 5, 'The most popular mobile OS is/are ……………… .', 'أشهر نظام تشغيل للهواتف المحمولة هو ……………… .', ['Android', 'Apple iOS', 'macOS', 'windows'], ['أندرويد (Android)', 'آبل iOS', 'ماك macOS', 'ويندوز'], 0, 'نظام Android هو أشهر نظام تشغيل للهواتف المحمولة وتستخدمه شركات كثيرة.', true],
  [40, 1, 5, 'The ……………… operating system is an open-source software used to build robotic applications.', 'نظام التشغيل ……………… هو برنامج مفتوح المصدر يُستخدم لبناء تطبيقات الروبوتات.', ['Microsoft Windows', 'Robot Operating System (ROS)', 'Android', 'Apple iOS'], ['مايكروسوفت ويندوز', 'نظام تشغيل الروبوت (ROS)', 'أندرويد', 'آبل iOS'], 1, 'نظام ROS مفتوح المصدر مخصص لبناء تطبيقات الروبوتات.', true],
  [41, 1, 6, 'HTML describes the ……………… of a web page.', 'تصف لغة HTML ……………… صفحة الويب.', ['color', 'structure', 'style', 'size'], ['لون', 'بنية / هيكل (structure)', 'نمط', 'حجم'], 1, 'لغة HTML تصف البنية والهيكل الأساسي لصفحة الويب.', true],
  [42, 1, 6, 'The HTML language consists of three main parts and there is at the beginning and the end ……………… .', 'تتكون لغة HTML من ثلاثة أجزاء رئيسية، ويوجد في البداية والنهاية ……………… .', ['word', 'paragraph', 'drawing', 'tag'], ['كلمة', 'فقرة', 'رسم', 'وسم (tag)'], 3, 'يتكون عنصر HTML من وسم بداية ومحتوى ووسم نهاية.', true],
  [43, 1, 6, 'To write the largest heading on a web page, we use the tag ……………… .', 'لكتابة أكبر عنوان في صفحة الويب، نستخدم الوسم ……………… .', ['<strong></strong>', '<h1></h1>', '<h6></h6>', '<p>'], ['<strong></strong>', '<h1></h1>', '<h6></h6>', '<p>'], 1, 'الوسم <h1></h1> يُستخدم لكتابة أكبر عنوان رئيسي في الصفحة.', true],
  [44, 1, 6, '……………… is a tag used to make the font bold on a web page.', '……………… هو وسم يُستخدم لجعل الخط عريضاً في صفحة الويب.', ['<font size>', '<strong>', '<p>', '<i>'], ['<font size>', '<strong>', '<p>', '<i>'], 1, 'الوسم <strong> يجعل النص عريضاً (Bold).', true],
  [45, 1, 6, '……………… makes the text easy to scan and read in a web page.', 'يجعل ……………… النص سهل المسح والقراءة في صفحة الويب.', ['Image', 'Music', 'Video', 'Subheading'], ['الصورة', 'الموسيقى', 'الفيديو', 'العنوان الفرعي (Subheading)'], 3, 'العناوين الفرعية (Subheadings) تقسّم النص وتسهل قراءته.', true],
  [46, 1, 6, '……………… is the standard programming language used to create web pages.', '……………… هي لغة البرمجة القياسية المستخدمة لإنشاء صفحات الويب.', ['Microsoft Windows', 'Word', 'Android', 'HTML'], ['مايكروسوفت ويندوز', 'وورد', 'أندرويد', 'HTML'], 3, 'HTML هي اللغة القياسية لإنشاء صفحات الويب.', true],
  [47, 1, 6, 'The tag ……………… is used to create a paragraph.', 'يُستخدم الوسم ……………… لإنشاء فقرة نصية.', ['<p>', '<h1>', '<i>', '<strong>'], ['<p>', '<h1>', '<i>', '<strong>'], 0, 'الوسم <p> يُستخدم لكتابة فقرة نصية (Paragraph).', true],
  [48, 2, 1, 'Video games are mainly based on ……………… .', 'تعتمد ألعاب الفيديو بشكل أساسي على ……………… .', ['toys', 'books', 'real playgrounds', 'virtual worlds'], ['الألعاب اليدوية', 'الكتب', 'الملاعب الحقيقية', 'العوالم الافتراضية'], 3, 'ألعاب الفيديو تعتمد على العوالم الافتراضية.', true],
  [49, 2, 1, 'One of the dangers of electronic games is ……………… because you may not be exercising.', 'من مخاطر الألعاب الإلكترونية ……………… لأنك قد لا تمارس الرياضة.', ['hacking', 'gaining weight', 'security', 'bullying'], ['الاختراق', 'زيادة الوزن', 'الأمان', 'التنمر'], 1, 'الجلوس الطويل دون حركة أثناء اللعب يسبب زيادة الوزن (خطر بدني).', true],
  [50, 2, 1, 'The psychological risks are a result of the electronic games such as ……………… .', 'تنتج المخاطر النفسية عن الألعاب الإلكترونية مثل ……………… .', ['strengthening memory', 'weight gain', 'feelings of anxiety and depression', 'neck pain'], ['تقوية الذاكرة', 'زيادة الوزن', 'مشاعر القلق والاكتئاب', 'آلام الرقبة'], 2, 'القلق والاكتئاب من المخاطر النفسية للألعاب الإلكترونية.', true],
  [51, 2, 1, 'Electronic games can cause some psychological risks such as ……………… .', 'يمكن أن تسبب الألعاب الإلكترونية بعض المخاطر النفسية مثل ……………… .', ['improved memory', 'feelings of stress and isolation', 'neck pain', 'weight gain'], ['تحسين الذاكرة', 'مشاعر التوتر والعزلة', 'آلام الرقبة', 'زيادة الوزن'], 1, 'التوتر والعزلة من المخاطر النفسية للإفراط في الألعاب.', true],
  [52, 2, 1, 'Some electronic games generate feelings of aggression in some people, and this is one of the ……………… risks.', 'تولّد بعض الألعاب الإلكترونية مشاعر العدوانية لدى البعض، وهذا من المخاطر ……………… .', ['physical', 'security', 'psychological', 'environmental'], ['البدنية', 'الأمنية', 'النفسية', 'البيئية'], 2, 'العدوانية تُصنف ضمن المخاطر النفسية للألعاب.', true],
  [53, 2, 1, 'One of the psychological dangers of electronic games is that they promote ……………… .', 'من المخاطر النفسية للألعاب الإلكترونية أنها تروّج لـ ……………… .', ['entertainment', 'violence', 'education', 'all of them'], ['الترفيه', 'العنف', 'التعليم', 'كل ما سبق'], 1, 'بعض الألعاب تروّج للعنف وتولّد مشاعر عدوانية.', true],
  [54, 2, 1, 'Playing electronic games too much can affect your ……………… .', 'الإفراط في لعب الألعاب الإلكترونية قد يؤثر على ……………… .', ['sleep', 'study', 'family', 'all of them'], ['نومك', 'دراستك', 'عائلتك', 'كل ما سبق'], 3, 'إدمان الألعاب يؤثر سلباً على النوم والدراسة والوقت مع العائلة.', true],
  [55, 2, 1, 'Some of the physical risks of video games are ……………… .', 'بعض المخاطر البدنية لألعاب الفيديو هي ……………… .', ['bullying', 'back pain', 'lack of sleep', 'information theft'], ['التنمر', 'آلام الظهر', 'قلة النوم', 'سرقة المعلومات'], 1, 'آلام الظهر والرقبة وجفاف العين من المخاطر البدنية.', true],
  [56, 2, 2, 'In facial recognition you must use ……………… of the user to open your device or applications on your device.', 'في التعرف على الوجه يجب استخدام ……………… المستخدم لفتح الجهاز أو التطبيقات.', ['password', 'face', 'finger', 'name'], ['كلمة المرور', 'الوجه', 'الإصبع', 'الاسم'], 1, 'التعرف على الوجه يستخدم كاميرا الجهاز للتعرف على وجه المستخدم.', true],
  [57, 2, 2, 'MFA requires at least ……………… ways of identify yourself.', 'تتطلب المصادقة متعددة العوامل (MFA) على الأقل ……………… طرق لإثبات هويتك.', ['two', 'three', 'four', 'one'], ['طريقتين (اثنتين)', 'ثلاث', 'أربع', 'واحدة'], 0, 'المصادقة متعددة العوامل تتطلب طريقتين على الأقل لتأكيد الهوية.', true],
  [58, 2, 2, '……………… protects your information so that only you can access.', 'يحمي ……………… معلوماتك بحيث يمكنك أنت فقط الوصول إليها.', ['Word processor', 'Full encryption', 'Ports', 'Virus'], ['معالج النصوص', 'التشفير الكامل', 'المنافذ', 'الفيروس'], 1, 'التشفير الكامل يحمي بياناتك فلا يستطيع غيرك الاطلاع عليها.', true],
  [59, 2, 2, "Data ……………… converts it into a code to prevent unauthorized user's access.", '……………… البيانات يحوّلها إلى شفرة لمنع وصول المستخدمين غير المصرح لهم.', ['copying', 'encryption', 'saving', 'breach'], ['نسخ', 'تشفير', 'حفظ', 'اختراق'], 1, 'التشفير يحول البيانات لشفرة سرية لحمايتها من الاختراق.', true],
  [60, 2, 3, "What do you do if you receive a strange link from someone you don't know?", 'ماذا تفعل إذا استلمت رابطاً غريباً من شخص لا تعرفه؟', ['Click on it immediately.', 'Send it to your friends.', 'Click on it to see what happens.', "Ignore it and don't click on it."], ['أضغط عليه فوراً.', 'أرسله لأصدقائي.', 'أضغط عليه لأرى ماذا يحدث.', 'أتجاهله ولا أضغط عليه.'], 3, 'الروابط المجهولة قد تسرق بياناتك أو تنشر فيروسات؛ تجاهلها ولا تضغط عليها.', true],
  [61, 2, 2, 'What is one security feature that makes a password stronger?', 'ما هي الميزة الأمنية التي تجعل كلمة المرور أقوى؟', ['It must be just your name.', 'It must be your date of birth.', 'It must be short.', 'It must be a combination of letters, numbers, and symbols.'], ['أن تكون اسمك فقط.', 'أن تكون تاريخ ميلادك.', 'أن تكون قصيرة.', 'أن تكون مزيجاً من الحروف والأرقام والرموز.'], 3, 'كلمة المرور القوية تتكون من 8 خانات عشوائية على الأقل من حروف وأرقام ورموز.', true],
  [62, 2, 3, '……………… is one of the most dangerous cyber threats.', '……………… هي واحدة من أخطر التهديدات السيبرانية.', ['Scanner', 'Printing', 'Malware', 'Security'], ['الماسح الضوئي', 'الطباعة', 'البرمجيات الخبيثة (Malware)', 'الأمان'], 2, 'البرمجيات الخبيثة Malware من أخطر التهديدات السيبرانية.', true],
  [63, 2, 3, '……………… is/are malicious program(s) that may harm the computer.', '……………… هي برامج ضارة قد تؤذي الكمبيوتر.', ['Downloads', 'Viruses', 'Software', 'Word'], ['التنزيلات', 'الفيروسات', 'البرمجيات', 'وورد'], 1, 'الفيروسات برامج خبيثة تضر الجهاز والبيانات.', true],
  [64, 2, 3, '……………… is a type of malware that pretend to be a virus alert.', '……………… هو نوع من البرمجيات الخبيثة يتظاهر بأنه تنبيه فيروس.', ['Browser', 'Website', 'Scareware', 'Spoofing'], ['المتصفح', 'موقع ويب', 'برمجيات التخويف (Scareware)', 'الانتحال (Spoofing)'], 2, 'برمجيات التخويف (Scareware) ترسل رسائل وهمية تدّعي وجود فيروس لتضغط على رابط.', true],
  [65, 2, 3, 'A fake domain pretending to be a business or an email account that has the name of a trusted service is an example of ……………… .', 'نطاق مزيف يتظاهر بأنه شركة أو بريد إلكتروني يحمل اسم خدمة موثوقة هو مثال على ……………… .', ['malware', 'spoofing', 'antivirus', 'Scareware'], ['برمجيات خبيثة', 'الانتحال (Spoofing)', 'مضاد فيروسات', 'برمجيات تخويف'], 1, 'الانتحال (Spoofing) هو التظاهر بشركة أو شخص مشهور لسرقة بياناتك.', true],
  [66, 2, 1, 'What should you do if you see someone bullying your friend online?', 'ماذا يجب أن تفعل إذا رأيت شخصاً يتنمر على صديقك عبر الإنترنت؟', ['Ignore it completely.', 'Tell a trusted adult.', 'Bully them too.', 'Encourage the bully.'], ['أتجاهله تماماً.', 'أخبر شخصاً بالغاً موثوقاً به.', 'أتنمر عليه أيضاً.', 'أشجع المتنمر.'], 1, 'عند رؤية تنمر إلكتروني يجب إبلاغ شخص بالغ موثوق (الوالدين أو المعلم).', true],
  [67, 2, 3, 'One of the Internet safety precautions is to ……………… .', 'من احتياطات الأمان عبر الإنترنت ……………… .', ['share your personal information online', 'use secure Internet browsers', "connect with people you don't know", 'use weak passwords'], ['مشاركة معلوماتك الشخصية', 'استخدام متصفحات إنترنت آمنة', 'التواصل مع غرباء', 'استخدام كلمات مرور ضعيفة'], 1, 'من احتياطات الأمان استخدام متصفحات آمنة وبرامج مضادة للفيروسات.', true],
  [68, 2, 2, 'One of the best secure methods to confirm your identity is ……………… .', 'من أفضل الطرق الآمنة لتأكيد هويتك ……………… .', ['to write the name of your school', 'fingerprint authentication', 'to type the name', 'to write the date of birth'], ['كتابة اسم مدرستك', 'المصادقة ببصمة الإصبع', 'كتابة الاسم', 'كتابة تاريخ الميلاد'], 1, 'بصمة الإصبع طريقة آمنة جداً لتأكيد الهوية.', true],
  [69, 2, 3, 'Cyber security is the protection of ……………… .', 'الأمن السيبراني هو حماية ……………… .', ['devices', 'data', 'both a and b', 'none of them'], ['الأجهزة', 'البيانات', 'كلاهما (أ) و (ب)', 'لا شيء مما سبق'], 2, 'الأمن السيبراني يحمي كلاً من الأجهزة والبيانات الشخصية.', true],
  [70, 2, 5, 'When you use cloud computing, your files are stored ……………… .', 'عندما تستخدم الحوسبة السحابية، تُخزَّن ملفاتك ……………… .', ['only on your computer', 'on an external hard drive', 'only on your phone', 'on servers over the Internet'], ['على كمبيوترك فقط', 'على قرص صلب خارجي', 'على هاتفك فقط', 'على خوادم عبر الإنترنت'], 3, 'الحوسبة السحابية تخزّن الملفات على خوادم بعيدة عبر الإنترنت.', true],
  [71, 2, 5, 'One of the drawbacks (disadvantages) of using cloud computing is ……………… .', 'من عيوب استخدام الحوسبة السحابية ……………… .', ['to save space on your device', 'to ease of sharing files', 'the need for an Internet connection', 'to complete security for files'], ['توفير مساحة على جهازك', 'سهولة مشاركة الملفات', 'الحاجة للاتصال بالإنترنت', 'الأمان الكامل للملفات'], 2, 'من عيوب الحوسبة السحابية ضرورة وجود اتصال دائم بالإنترنت.', true],
  [72, 2, 5, 'Service providers such as app OneDrive™ and app Google Drive™ are examples of ……………… .', 'مزودو الخدمات مثل OneDrive وGoogle Drive أمثلة على ……………… .', ['Google services', 'cloud computing', 'hard drives', 'phone'], ['خدمات جوجل', 'الحوسبة السحابية', 'الأقراص الصلبة', 'الهاتف'], 1, 'OneDrive وGoogle Drive وDropbox من أشهر مزودي الحوسبة السحابية.', true],
  [73, 2, 6, 'The storage application in Microsoft 365 is named ……………… .', 'يُسمى تطبيق التخزين في حزمة Microsoft 365 باسم ……………… .', ['Excel', 'OneDrive', 'Google', 'Word'], ['إكسل', 'OneDrive', 'جوجل', 'وورد'], 1, 'تطبيق التخزين السحابي في Microsoft 365 هو OneDrive.', true],
  [74, 2, 6, 'Microsoft 365 provides a set of productivity application, such as ……………… .', 'توفر حزمة Microsoft 365 مجموعة تطبيقات إنتاجية مثل ……………… .', ['HTML', 'Viruses', 'Microsoft Teams', 'servers'], ['HTML', 'الفيروسات', 'Microsoft Teams', 'الخوادم'], 2, 'Microsoft Teams وWord وExcel وPowerPoint وOutlook ضمن Microsoft 365.', true],
  [75, 2, 5, '……………… is a technology that enables the storage of data and software and gives access to them through the Internet.', '……………… هي تكنولوجيا تتيح تخزين البيانات والبرامج والوصول إليها عبر الإنترنت.', ['Cloud computing', 'Operating system', 'Database', 'Hard drive'], ['الحوسبة السحابية', 'نظام التشغيل', 'قاعدة البيانات', 'القرص الصلب'], 0, 'الحوسبة السحابية توفر تخزين البيانات والبرامج والوصول لها عبر الإنترنت.', true],
  [76, 2, 4, 'In stock exchange, stocks are called ……………… .', 'في البورصة، تُسمى الأسهم بـ ……………… .', ['parts', 'pieces', 'brokers', 'shares'], ['أجزاء', 'قطع', 'وسطاء', 'حصص/أسهم (shares)'], 3, 'في البورصة تُعرف Stocks باسم Shares (الأسهم).', true],
  [77, 2, 4, '……………… is a component of intellectual property rights and pertain to artistic and literary works.', '……………… هي جزء من حقوق الملكية الفكرية وتختص بالأعمال الفنية والأدبية.', ['Malicious software (malware)', 'Electronic financial trading', 'Copyright', 'Programming languages'], ['البرمجيات الخبيثة', 'التداول المالي الإلكتروني', 'حقوق النشر (Copyright)', 'لغات البرمجة'], 2, 'حقوق النشر جزء من الملكية الفكرية تحمي الأعمال الأدبية والفنية.', true],
  [78, 2, 4, 'What does a "share" (stock) mean in the stock market?', 'ماذا يعني "السهم" (share/stock) في سوق البورصة؟', ['Down payment for a car', 'A sum of money received as a gift', 'A small portion of ownership in a company', 'A type of electronic game'], ['مقدم لشراء سيارة', 'مبلغ مالي كهدية', 'حصة صغيرة من ملكية شركة', 'نوع من الألعاب الإلكترونية'], 2, 'السهم هو جزء صغير من ملكية الشركة.', true],
  [79, 2, 4, 'Copyright protects ……………… .', 'تحمي حقوق النشر ……………… .', ['videos', 'books', 'movies', 'all of them'], ['الفيديوهات', 'الكتب', 'الأفلام', 'كل ما سبق'], 3, 'حقوق النشر تحمي الكتب والأغاني والأفلام والفيديوهات والمحتوى الرقمي.', true],
  [80, 2, 4, '……………… includes written, visual, audio, video, and Internet materials.', 'تشمل ……………… المواد المكتوبة والمرئية والصوتية والفيديو ومواد الإنترنت.', ['Copyright', 'Malware', 'Electronic financial trading', 'Programming language'], ['حقوق النشر (Copyright)', 'البرمجيات الخبيثة', 'التداول المالي الإلكتروني', 'لغة البرمجة'], 0, 'تشمل حقوق النشر المواد المكتوبة والمرئية والصوتية والفيديو والإنترنت.', true],
  [81, 2, 4, '……………… protects creators and gives them ownership of them.', 'تحمي ……………… المبدعين وتمنحهم ملكية أعمالهم.', ['Spoofing', 'Anti-virus', 'Copyright'], ['الانتحال', 'مضاد الفيروسات', 'حقوق النشر (Copyright)'], 2, 'حقوق النشر تحمي المبدعين وتثبت ملكيتهم لأعمالهم وتشجعهم على الإنتاج.', true],
  [82, 2, 4, '……………… refers to work that has been granted permission to share by creator.', 'يشير ……………… إلى الأعمال التي منح مبدعها إذناً بمشاركتها.', ['Stock exchange', 'Copyright', 'Creative commons'], ['البورصة', 'حقوق النشر', 'المشاع الإبداعي (Creative Commons)'], 2, 'المشاع الإبداعي أعمال سمح أصحابها بمشاركتها.', true],
  [83, 1, 2, 'Headset are worn to handle the technology of ……………… .', 'تُرتدى النظارة/السماعة للتعامل مع تكنولوجيا ……………… .', ['virtual reality', 'digital footprint', 'the pirate', 'scanner'], ['الواقع الافتراضي', 'البصمة الرقمية', 'القرصان', 'الماسح الضوئي'], 0, 'نرتدي نظارة VR للاستمتاع بالواقع الافتراضي.', false],
  [84, 1, 3, 'One of the goals of ……………… technology is to meet the needs of people with disabilities.', 'من أهداف التكنولوجيا ……………… تلبية احتياجات ذوي الإعاقة.', ['assistive', 'traditional', 'digital footprint', 'the pirate'], ['المساعدة (assistive)', 'التقليدية', 'البصمة الرقمية', 'القرصان'], 0, 'التكنولوجيا المساعدة تلبي احتياجات ذوي الهمم وتزيد استقلاليتهم.', false],
  [85, 1, 6, 'Programmers use Hypertext Markup Language ……………… to create web pages.', 'يستخدم المبرمجون لغة ترميز النص التشعبي ……………… لإنشاء صفحات الويب.', ['Automotive', 'macOS', 'HTML', 'Apple iOS'], ['السيارات', 'ماك', 'HTML', 'آبل iOS'], 2, 'اختصار Hypertext Markup Language هو HTML.', false],
  [86, 2, 2, '……………… requires at least two ways to verify your identity.', 'تتطلب ……………… طريقتين على الأقل للتحقق من هويتك.', ['Password', 'Full encryption', 'Fingerprint authentication', 'Multi-factor authentication (MFA)'], ['كلمة المرور', 'التشفير الكامل', 'بصمة الإصبع', 'المصادقة متعددة العوامل (MFA)'], 3, 'المصادقة متعددة العوامل MFA تتطلب طريقتين على الأقل لإثبات الهوية.', false],
  [87, 2, 3, '……………… is one of malware.', '……………… هي واحدة من البرمجيات الخبيثة.', ['Scareware', 'Library programs', 'Operating systems', 'Spoofing'], ['برمجيات التخويف (Scareware)', 'برامج المكتبات', 'أنظمة التشغيل', 'الانتحال'], 0, 'برمجيات التخويف Scareware نوع من البرمجيات الخبيثة.', false],
  [88, 2, 3, 'Which of the following information should not be posted online?', 'أي من المعلومات التالية يجب عدم نشرها عبر الإنترنت؟', ['Your hobbies', 'Your phone numbers and home address', 'Your drawings', 'Your positive thoughts'], ['هواياتك', 'أرقام هاتفك وعنوان منزلك', 'رسوماتك', 'أفكارك الإيجابية'], 1, 'لا تنشر أبداً معلوماتك الشخصية مثل رقم الهاتف والعنوان واسم المدرسة.', true],
  [89, 2, 3, 'Which of the following is an online safety precaution?', 'أي مما يلي يُعد من احتياطات الأمان عبر الإنترنت؟', ['Talking to strangers', 'Posting your personal information online', 'Not using a password', 'Using anti-virus software'], ['التحدث مع غرباء', 'نشر معلوماتك الشخصية', 'عدم استخدام كلمة مرور', 'استخدام برامج مكافحة الفيروسات'], 3, 'استخدام مضاد الفيروسات من أهم احتياطات الأمان الرقمي.', true],
  [90, 2, 5, '……………… is one of the disadvantages of using cloud computing.', '……………… هو أحد عيوب استخدام الحوسبة السحابية.', ['Improve storage capacity on devices', 'Ability to access your files from multiple devices', 'Data theft possibility', 'Ability to share files with authorized users'], ['تحسين سعة التخزين على الأجهزة', 'إمكانية الوصول للملفات من عدة أجهزة', 'احتمالية سرقة البيانات (مخاطر أمنية)', 'مشاركة الملفات مع المصرح لهم'], 2, 'المخاطر الأمنية واحتمالية سرقة البيانات من عيوب الحوسبة السحابية.', true],
  [91, 2, 5, 'Cloud computing protects files from ……………… .', 'تحمي الحوسبة السحابية الملفات من ……………… .', ['loss', 'damage', 'duplications', 'both a and b'], ['الفقدان', 'التلف', 'التكرار', 'كلاهما (أ) و (ب)'], 3, 'الحوسبة السحابية تحفظ الملفات الهامة من الفقدان والتلف.', true],
  [92, 2, 5, 'OneDrive is a cloud service provided by ……………… .', 'OneDrive هي خدمة سحابية مقدمة من شركة ……………… .', ['Microsoft', 'Apple', 'Dropbox', 'Google'], ['مايكروسوفت', 'آبل', 'دروب بوكس', 'جوجل'], 0, 'OneDrive هي خدمة التخزين السحابي الخاصة بشركة مايكروسوفت.', true],
  [93, 2, 6, 'Traditional storage saves data only on ……………… .', 'التخزين التقليدي يحفظ البيانات فقط على ……………… .', ['the cloud', 'the Internet', 'the servers', 'your device'], ['السحابة', 'الإنترنت', 'الخوادم', 'جهازك فقط'], 3, 'التخزين التقليدي يقتصر على جهازك فقط عكس السحابة.', true],
  [94, 2, 6, 'Sending a photo to a friend abroad can be done via ……………… .', 'إرسال صورة لصديق في دولة أخرى يمكن أن يتم عبر ……………… .', ['traditional storage', 'cloud apps', 'a network cable', 'fax'], ['التخزين التقليدي', 'التطبيقات السحابية', 'كابل شبكة', 'الفاكس'], 1, 'التطبيقات السحابية مثل واتساب تتيح إرسال الصور والملفات لأي مكان.', true],
  [95, 2, 6, '……………… is used to help you write down your schoolwork.', 'يُستخدم ……………… لمساعدتك في كتابة واجباتك المدرسية.', ['PowerPoint', 'Excel', 'MS Teams', 'Word'], ['باوربوينت', 'إكسل', 'تيمز', 'وورد (Word)'], 3, 'برنامج Word ضمن Microsoft 365 يُستخدم لكتابة النصوص والواجبات.', true],
  [96, 2, 6, 'The "Upload" or "Add" button is usually found at the ……………… of the screen.', 'يوجد زر "Upload" أو "Add" عادةً في ……………… الشاشة.', ['bottom', 'right side', 'middle', 'top'], ['أسفل', 'الجانب الأيمن', 'منتصف', 'أعلى (top)'], 3, 'زر Upload / Add يظهر عادة في الجزء العلوي من شاشة OneDrive.', true],
  [97, 2, 6, 'To upload files or folders to OneDrive, select ……………… .', 'لرفع الملفات أو المجلدات إلى OneDrive، نختار ……………… .', ['Upload', 'Save As', 'Download', 'Share'], ['رفع (Upload)', 'حفظ باسم', 'تنزيل', 'مشاركة'], 0, 'نضغط على Upload لرفع الملفات والمجلدات إلى OneDrive.', true],
  [98, 2, 6, 'To access uploaded files on OneDrive from another device, you need ……………… .', 'للوصول إلى الملفات المرفوعة على OneDrive من جهاز آخر، تحتاج إلى ……………… .', ['a webcam', 'Windows OS', 'a Microsoft Account', 'a Google Account'], ['كاميرا ويب', 'نظام ويندوز', 'حساب مايكروسوفت', 'حساب جوجل'], 2, 'تحتاج إلى تسجيل الدخول بحساب Microsoft Account الخاص بك.', true],
  [99, 2, 6, 'Microsoft 365 suite includes ……………… .', 'تتضمن حزمة Microsoft 365 برامج ……………… .', ['Word', 'Excel', 'PowerPoint', 'all of them'], ['وورد', 'إكسل', 'باوربوينت', 'كل ما سبق'], 3, 'حزمة Microsoft 365 تشمل Word وExcel وPowerPoint وTeams وOutlook وOneDrive.', true],
  [100, 2, 6, 'In the OneDrive platform, you can upload ……………… .', 'في منصة OneDrive، يمكنك رفع ……………… .', ['folders', 'files', 'sub-folders', 'all of them'], ['مجلدات', 'ملفات', 'مجلدات فرعية', 'كل ما سبق'], 3, 'يمكنك رفع ملفات ومجلدات ومجلدات فرعية على OneDrive.', true]
];

type TfTuple = [
  no: number,
  unit: 1 | 2,
  lesson: 1 | 2 | 3 | 4 | 5 | 6,
  text: string,
  textAr: string,
  isTrue: boolean,
  explanationAr: string,
  keepInPool?: boolean
];

const RAW_TF: TfTuple[] = [
  [1, 1, 1, 'Artificial intelligence performs complex tasks that mimic the human element in thinking and performance.', 'يؤدي الذكاء الاصطناعي مهام معقدة تحاكي العنصر البشري في التفكير والأداء.', true, 'صحيح: الذكاء الاصطناعي يحاكي تفكير الإنسان وأداءه.', false],
  [2, 1, 2, 'Artificial intelligence is the ability of a computer to think and learn.', 'الذكاء الاصطناعي هو قدرة الكمبيوتر على التفكير والتعلم.', true, 'صحيح: AI هو قدرة الكمبيوتر على التفكير والتعلم والاستنتاج.', false],
  [3, 1, 1, 'Wireless networks connect devices via cables.', 'تربط الشبكات اللاسلكية الأجهزة عبر الكابلات.', false, 'خطأ: الشبكات اللاسلكية تربط الأجهزة بدون أسلاك (عبر Wi-Fi)، أما السلكية فتستخدم الكابلات.', true],
  [4, 1, 1, 'Devices can be connected without wiring (wireless or Wi-Fi).', 'يمكن توصيل الأجهزة بدون أسلاك (لاسلكياً أو عبر الواي فاي).', true, 'صحيح: الشبكات اللاسلكية تعتمد على الواي فاي بدون أسلاك.', false],
  [5, 1, 1, 'A switch sends data randomly to all devices.', 'يرسل المحول (Switch) البيانات عشوائياً إلى جميع الأجهزة.', false, 'خطأ: المحول جهاز ذكي يرسل البيانات إلى جهاز محدد فقط.', true],
  [6, 1, 1, 'Router works as a gateway that connects your device to the ISP.', 'يعمل الراوتر كبوابة تربط جهازك بمزود خدمة الإنترنت (ISP).', true, 'صحيح: الراوتر يوزع الإنترنت بالمنزل ويعمل كبوابة للاتصال بالإنترنت.', true],
  [7, 1, 1, 'The Internet Service Provider (ISP) is a company that provides access to the Internet.', 'مزود خدمة الإنترنت (ISP) هو شركة توفر الاتصال بالإنترنت.', true, 'صحيح: ISP هي الشركة التي تزودنا بخدمة الإنترنت.', true],
  [8, 1, 1, 'A modem converts the signal from the ISP into a digital signal that can be read by devices.', 'يحوّل المودم الإشارة القادمة من مزود خدمة الإنترنت إلى إشارة رقمية تقرؤها الأجهزة.', true, 'صحيح: هذه هي الوظيفة الأساسية للمودم.', false],
  [9, 1, 2, 'Technology of augmented reality combines the real world and virtual reality.', 'تجمع تكنولوجيا الواقع المعزز بين العالم الحقيقي والواقع الافتراضي.', true, 'صحيح: الواقع المعزز AR يدمج الحقيقي مع الافتراضي.', false],
  [10, 1, 2, 'An AR app shows you how new furniture will look in your house.', 'يُظهر لك تطبيق الواقع المعزز (AR) كيف سيبدو الأثاث الجديد في منزلك.', true, 'صحيح: من أمثلة AR عرض مجسمات أثاث داخل غرفتك الحقيقية.', true],
  [11, 1, 2, 'Bluetooth is a technology that combines real world with a virtual world.', 'البلوتوث هو تكنولوجيا تجمع بين العالم الحقيقي والعالم الافتراضي.', false, 'خطأ: الواقع المعزز (AR) هو الذي يجمع العالم الحقيقي بالافتراضي وليس البلوتوث.', true],
  [12, 1, 2, 'Future technology can improve daily life.', 'يمكن لتكنولوجيا المستقبل أن تُحسّن الحياة اليومية.', true, 'صحيح: التكنولوجيا المستقبلية والمتطورة تسهل الحياة اليومية.', true],
  [13, 1, 3, 'A home robot is desirable because it saves time and effort.', 'الروبوت المنزلي مرغوب فيه لأنه يوفر الوقت والجهد.', true, 'صحيح: من عوامل تجربة المستخدم الجيدة أن يكون المنتج مرغوباً ومفيداً.', true],
  [14, 1, 3, 'Assistive technology aims to enhance the independence of someone.', 'تهدف التكنولوجيا المساعدة إلى تعزيز استقلالية الفرد.', true, 'صحيح: تعزيز الاستقلالية من أهم أهداف التكنولوجيا المساعدة.', false],
  [15, 1, 3, 'Smart gloves empower deaf people to translate their signs in real time spoken or text output.', 'تمكّن القفازات الذكية الصم من ترجمة إشاراتهم فوراً إلى كلام منطوق أو نص.', true, 'صحيح: القفازات الذكية تترجم لغة الإشارة لحظياً.', true],
  [16, 1, 3, 'Hearing aids empower deaf people to translate their signs.', 'تُمكّن سماعات الأذن الطبية الصم من ترجمة إشاراتهم.', false, 'خطأ: القفازات الذكية هي التي تترجم الإشارات، أما السماعات فتقوّي الصوت.', true],
  [17, 1, 3, 'User experience is always positive.', 'تجربة المستخدم تكون إيجابية دائماً.', false, 'خطأ: تجربة المستخدم قد تكون إيجابية أو سلبية.', true],
  [18, 1, 3, 'User experience explains how people use and interact with technology.', 'توضح تجربة المستخدم كيف يستخدم الناس التكنولوجيا ويتفاعلون معها.', true, 'صحيح: هذا هو تعريف تجربة المستخدم UX.', false],
  [19, 1, 4, 'The Egyptian Knowledge Bank (EKB) is an example of a public database.', 'بنك المعرفة المصري (EKB) مثال على قاعدة بيانات عامة.', true, 'صحيح: EKB قاعدة بيانات عامة ضخمة ومجانية.', false],
  [20, 1, 4, 'Specialized search engines help in searching for the required information.', 'تساعد محركات البحث المتخصصة في البحث عن المعلومات المطلوبة.', true, 'صحيح: محركات البحث تساعد في الوصول للمعلومات المطلوبة.', true],
  [21, 1, 4, 'The library catalog is a type of search engine.', 'فهرس المكتبة هو نوع من محركات البحث.', false, 'خطأ: فهرس المكتبة هو قاعدة بيانات (Database) تضم محتويات المكتبة.', true],
  [22, 1, 4, "You can use the Alexandria Library catalog through the library's website.", 'يمكنك استخدام فهرس مكتبة الإسكندرية من خلال موقع المكتبة الإلكتروني.', true, 'صحيح: فهرس مكتبة الإسكندرية متاح عبر موقعها الإلكتروني.', true],
  [23, 1, 4, 'You can use keywords to search inside the database.', 'يمكنك استخدام الكلمات المفتاحية للبحث داخل قاعدة البيانات.', true, 'صحيح: الكلمات المفتاحية تساعدك في البحث الدقيق داخل قواعد البيانات.', true],
  [24, 1, 4, 'Google search is an example of a database.', 'بحث جوجل هو مثال على قاعدة بيانات.', false, 'خطأ: جوجل هو محرك بحث (Search engine) وليس قاعدة بيانات.', true],
  [25, 1, 4, 'Internet search results are always reliable.', 'نتائج البحث عبر الإنترنت تكون موثوقة دائماً.', false, 'خطأ: قد تعطي نتائج الإنترنت معلومات غير موثوقة ويجب التحقق منها.', true],
  [26, 1, 5, 'Operating system is a software that controls all the computer functions.', 'نظام التشغيل هو برنامج يتحكم في جميع وظائف الكمبيوتر.', true, 'صحيح: نظام التشغيل يدير كل وظائف الجهاز.', false],
  [27, 1, 5, 'The operating system manages computer software and hardware.', 'يدير نظام التشغيل برمجيات الكمبيوتر ومكوناته المادية.', true, 'صحيح: يدير كل من البرمجيات والمكونات المادية (Hardware & Software).', true],
  [28, 1, 5, 'The most popular mobile operating system is Windows.', 'أشهر نظام تشغيل للهواتف المحمولة هو ويندوز.', false, 'خطأ: أشهر نظام تشغيل للهواتف هو Android (ويليه iOS).', true],
  [29, 1, 5, 'Apple computers run only on Microsoft Windows.', 'تعمل أجهزة كمبيوتر آبل على نظام مايكروسوفت ويندوز فقط.', false, 'خطأ: أجهزة آبل (MacBook وiMac) تعمل بنظام macOS.', true],
  [30, 1, 5, 'The Android operating system is "closed source" software.', 'نظام التشغيل أندرويد هو برنامج "مغلق المصدر".', false, 'خطأ: أندرويد نظام مفتوح المصدر (Open-source).', true],
  [31, 1, 5, 'The Android operating system is used in iPhone and iPad devices.', 'يُستخدم نظام أندرويد في أجهزة آيفون وآيباد.', false, 'خطأ: أجهزة iPhone وiPad تعمل بنظام Apple iOS.', true],
  [32, 1, 5, 'Apple iOS is considered an "open source" operating system.', 'يُعتبر نظام Apple iOS نظام تشغيل "مفتوح المصدر".', false, 'خطأ: نظام Apple iOS مغلق المصدر (Closed-source).', true],
  [33, 1, 5, 'Anyone can read and modify the code in closed-source software.', 'يمكن لأي شخص قراءة وتعديل الكود في البرمجيات مغلقة المصدر.', false, 'خطأ: لا أحد يستطيع رؤية أو تعديل كود البرمجيات مغلقة المصدر إلا مالكها.', true],
  [34, 1, 5, 'The ROS is the open-source software used for building robot applications.', 'نظام ROS هو برنامج مفتوح المصدر يُستخدم لبناء تطبيقات الروبوتات.', true, 'صحيح: ROS هو نظام تشغيل الروبوتات وهو مفتوح المصدر.', false],
  [35, 1, 5, 'The robot\'s operating system is "closed source" software.', 'نظام تشغيل الروبوت هو برنامج "مغلق المصدر".', false, 'خطأ: نظام ROS مفتوح المصدر (Open-source).', true],
  [36, 1, 4, 'Cut, copy and paste commands are among the most used commands in word processing programs.', 'أوامر القص والنسخ واللصق من أكثر الأوامر استخداماً في برامج معالجة النصوص.', true, 'صحيح: هي من أكثر الأوامر استخداماً في Word ومعالجة النصوص.', false],
  [37, 1, 4, 'To repeat a statement in word processing file choose copy and paste.', 'لتكرار جملة في ملف معالجة نصوص نختار النسخ واللصق.', true, 'صحيح: Copy + Paste يكرران النص دون حذف الأصل.', true],
  [38, 1, 4, 'CONTROL + C removes the text from the document.', 'الاختصار CTRL + C يزيل النص من المستند.', false, 'خطأ: Ctrl+C ينسخ النص مع بقائه، أما Ctrl+X (القص) فهو الذي يزيله لينقله.', true],
  [39, 1, 4, 'Using the font formatting commands, you can choose to copy or cut text in a word processing file.', 'باستخدام أوامر تنسيق الخط يمكنك اختيار نسخ أو قص النص في ملف معالجة النصوص.', false, 'خطأ: النسخ والقص من أوامر التحرير/الحافظة وليس تنسيق الخط.', true],
  [40, 1, 4, 'Digital tools are used when copying, pasting or cutting information.', 'تُستخدم الأدوات الرقمية عند نسخ أو لصق أو قص المعلومات.', true, 'صحيح: أوامر النسخ والقص واللصق جزء أساسي من الأدوات الرقمية.', false],
  [41, 1, 6, 'To write the largest title on a web page, we use the <h1></h1> tag.', 'لكتابة أكبر عنوان على صفحة ويب نستخدم الوسم <h1></h1>.', true, 'صحيح: <h1> لأكبر عنوان.', false],
  [42, 1, 6, 'To make the text bold on a web page, we use the <strong></strong> tag.', 'لجعل النص عريضاً في صفحة ويب نستخدم الوسم <strong></strong>.', true, 'صحيح: <strong> يجعل الخط عريضاً.', false],
  [43, 1, 6, '<i> tag is used to create a paragraph of text in HTML.', 'يُستخدم الوسم <i> لإنشاء فقرة نصية في HTML.', false, 'خطأ: <i> يجعل النص مائلاً (Italic)، أما الفقرة فنستخدم لها <p>.', true],
  [44, 1, 6, 'HTML is the standard markup language used to create web pages.', 'HTML هي لغة الترميز القياسية المستخدمة لإنشاء صفحات الويب.', true, 'صحيح: HTML تنشئ صفحات الويب.', false],
  [45, 1, 6, 'To write the largest title on a web page, we use the <h6></h6> tag.', 'لكتابة أكبر عنوان على صفحة ويب نستخدم الوسم <h6></h6>.', false, 'خطأ: <h6> لأصغر عنوان، بينما <h1> لأكبر عنوان.', true],
  [46, 1, 6, 'Microsoft Windows is the standard programming language used to create web pages.', 'مايكروسوفت ويندوز هو لغة البرمجة القياسية لإنشاء صفحات الويب.', false, 'خطأ: ويندوز نظام تشغيل، أما لغة صفحات الويب فهي HTML.', true],
  [47, 1, 6, 'The HTML file must be saved with the (.txt) extension.', 'يجب حفظ ملف HTML بامتداد (.txt).', false, 'خطأ: يجب حفظ ملف HTML بامتداد (.html).', true],
  [48, 1, 6, 'In a web page, to create a paragraph we use the <font size="1"> tag.', 'في صفحة الويب، لإنشاء فقرة نستخدم الوسم <font size="1">.', false, 'خطأ: لإنشاء فقرة نستخدم الوسم <p> ... </p>.', true],
  [49, 2, 1, "Being bullied online is one of the physical electronic game's dangers.", 'التعرض للتنمر الإلكتروني هو أحد المخاطر البدنية للألعاب الإلكترونية.', false, 'خطأ: التنمر من المخاطر النفسية (Psychological) وليس البدنية.', true],
  [50, 2, 1, 'To reduce the risks of electronic games, use personal information in the username.', 'لتقليل مخاطر الألعاب الإلكترونية، استخدم معلوماتك الشخصية في اسم المستخدم.', false, 'خطأ: يجب عدم استخدام أي معلومات شخصية في اسم المستخدم.', true],
  [51, 2, 1, 'It is necessary to refuse the rules that your parents set on playing games online.', 'من الضروري رفض القواعد التي يضعها والداك للعب عبر الإنترنت.', false, 'خطأ: يجب الالتزام بقواعد الوالدين وأوقات اللعب المحددة لحمايتك.', true],
  [52, 2, 1, 'Anxiety and depression are among the physical risks of excessive video game playing.', 'القلق والاكتئاب من المخاطر البدنية للإفراط في ألعاب الفيديو.', false, 'خطأ: القلق والاكتئاب من المخاطر النفسية وليس البدنية.', true],
  [53, 2, 1, 'Playing for long hours in front of a screen does not affect eye health.', 'اللعب لساعات طويلة أمام الشاشة لا يؤثر على صحة العين.', false, 'خطأ: يسبب جفاف العين وإجهادها وضبابية الرؤية.', true],
  [54, 2, 1, 'If you encounter risks in video games, you should turn to your parents.', 'إذا واجهت مخاطر في ألعاب الفيديو، يجب أن تلجأ إلى والديك.', true, 'صحيح: إبلاغ الوالدين أو شخص موثوق هو التصرف الصحيح.', true],
  [55, 2, 1, 'Eye strain and back problems are considered safety risks of excessive video game playing.', 'إجهاد العين ومشاكل الظهر تُعد من المخاطر الأمنية للإفراط في ألعاب الفيديو.', false, 'خطأ: هي مخاطر بدنية (Physical) وليست أمنية (Security).', true],
  [56, 2, 1, 'Large online gaming communities are teeming with cyberbullies.', 'المجتمعات الكبيرة للألعاب عبر الإنترنت مليئة بالمتنمرين إلكترونياً.', true, 'صحيح: لذلك يُنصح باللعب فقط مع أشخاص تعرفهم.', true],
  [57, 2, 2, 'Fingerprint authentication involves scanning your face using your camera.', 'المصادقة ببصمة الإصبع تتضمن مسح وجهك باستخدام الكاميرا.', false, 'خطأ: بصمة الإصبع تمسح إصبعك، أما مسح الوجه فهو Facial Recognition.', true],
  [58, 2, 2, 'Artificial Intelligence technology is used to unlock the phone using the facial recognition system.', 'تُستخدم تكنولوجيا الذكاء الاصطناعي لفتح الهاتف بنظام التعرف على الوجه.', true, 'صحيح: الذكاء الاصطناعي يشغّل نظام التعرف على الوجه.', false],
  [59, 2, 2, 'Passwords that consist of at least eight letters, numbers, and one or more random symbols are the most secure.', 'كلمات المرور المكونة من 8 حروف وأرقام ورمز عشوائي واحد على الأقل هي الأكثر أماناً.', true, 'صحيح: كلمة المرور القوية لا تقل عن 8 خانات متنوعة.', false],
  [60, 2, 2, 'Strong password contains at least eight characters.', 'كلمة المرور القوية تحتوي على ثمانية أحرف/رموز على الأقل.', true, 'صحيح: الحد الأدنى لكلمة المرور القوية 8 خانات.', false],
  [61, 2, 2, 'Multi-factor authentication requires only one method to verify your identity.', 'المصادقة متعددة العوامل تتطلب طريقة واحدة فقط للتحقق من هويتك.', false, 'خطأ: MFA تتطلب طريقتين على الأقل لتأكيد الهوية.', true],
  [62, 2, 2, 'MFA provides at least two ways of identifying yourself.', 'توفر المصادقة متعددة العوامل (MFA) طريقتين على الأقل للتعريف بنفسك.', true, 'صحيح: طريقتان على الأقل مثل كلمة المرور + رمز على الهاتف.', false],
  [63, 2, 2, 'Full encryption protects your information so that only you can access it.', 'التشفير الكامل يحمي معلوماتك بحيث يمكنك أنت فقط الوصول إليها.', true, 'صحيح: التشفير الكامل يحمي البيانات من غير المصرح لهم.', false],
  [64, 2, 2, 'It is my personal responsibility to ensure that my device is locked with a password.', 'من مسؤوليتي الشخصية التأكد من قفل جهازي بكلمة مرور.', true, 'صحيح: حماية جهازك بكلمة مرور مسؤولية شخصية أساسية.', true],
  [65, 2, 2, 'If your data has been compromised, you should tell one of your parents or a trusted adult.', 'إذا تعرضت بياناتك للاختراق، يجب إخبار أحد والديك أو شخص بالغ موثوق.', true, 'صحيح: مع الإبلاغ للجهات المختصة عند سرقة البيانات.', true],
  [66, 2, 3, 'Scareware is a type of malware that pretends to be a virus alert.', 'برمجيات التخويف (Scareware) نوع من البرمجيات الخبيثة تتظاهر بأنها تنبيه فيروس.', true, 'صحيح: تدّعي وجود فيروس لتخدعك وتضغط على رابط ضار.', false],
  [67, 2, 3, 'Clicking unknown links online is safe.', 'الضغط على الروابط المجهولة عبر الإنترنت أمر آمن.', false, 'خطأ: الروابط المجهولة خطيرة وقد تسرق بياناتك أو تنشر فيروسات.', true],
  [68, 2, 2, "If you've been a victim of data theft, there is no need to report the theft.", 'إذا كنت ضحية لسرقة البيانات، فلا داعي للإبلاغ عن السرقة.', false, 'خطأ: يجب الإبلاغ فوراً للوالدين والجهات المسؤولة.', true],
  [69, 2, 3, 'It is not important to report the threat that you face to trusted person.', 'ليس من المهم الإبلاغ عن التهديد الذي تواجهه لشخص موثوق.', false, 'خطأ: من الضروري جداً إخبار شخص موثوق فور مواجهة أي تهديد.', true],
  [70, 2, 3, 'Malware is one of the most dangerous cyber threats.', 'البرمجيات الخبيثة من أخطر التهديدات السيبرانية.', true, 'صحيح: البرمجيات الخبيثة خطر سيبراني كبير.', false],
  [71, 2, 3, 'Scareware is known as a type of friendly software.', 'تُعرف برمجيات التخويف (Scareware) بأنها نوع من البرامج الصديقة.', false, 'خطأ: هي نوع من البرمجيات الخبيثة (Malware).', true],
  [72, 2, 3, 'One of the safety precautions on the Internet is communicating with people you do not know.', 'من احتياطات الأمان على الإنترنت التواصل مع أشخاص لا تعرفهم.', false, 'خطأ: يجب عدم التواصل مع الغرباء عبر الإنترنت.', true],
  [73, 2, 3, 'One of the precautions for online security is to use antivirus software.', 'من احتياطات الأمان عبر الإنترنت استخدام برامج مكافحة الفيروسات.', true, 'صحيح: مضاد الفيروسات يحمي جهازك من البرمجيات الخبيثة.', false],
  [74, 2, 3, 'One of the online safety precautions is sharing your personal information online.', 'من احتياطات الأمان عبر الإنترنت مشاركة معلوماتك الشخصية على الإنترنت.', false, 'خطأ: يجب عدم مشاركة المعلومات الشخصية عبر الإنترنت أبداً.', true],
  [75, 2, 3, 'Cybersecurity is the protection of our devices and information from online threats.', 'الأمن السيبراني هو حماية أجهزتنا ومعلوماتنا من التهديدات عبر الإنترنت.', true, 'صحيح: هذا هو التعريف الدقيق للأمن السيبراني.', false],
  [76, 2, 4, 'Robo-advisors are online applications that provide financial guidance and services.', 'المستشارون الآليون هم تطبيقات عبر الإنترنت تقدم الإرشاد والخدمات المالية.', true, 'صحيح: يحللون الأخبار ويقدمون نصائح مالية بسيطة.', true],
  [77, 2, 4, 'Intellectual property is an invention, creation, or idea of a person that is protected by law from being copied by another person.', 'الملكية الفكرية هي اختراع أو إبداع أو فكرة لشخص يحميها القانون من النسخ.', true, 'صحيح: الملكية الفكرية تحمي الأعمال الإبداعية بقوة القانون.', true],
  [78, 2, 4, 'The stock exchange is known as a knowledge bank in which members exchange their ideas.', 'تُعرف البورصة بأنها بنك معرفة يتبادل فيه الأعضاء أفكارهم.', false, 'خطأ: البورصة سوق لبيع وشراء أسهم الشركات (Stocks/Shares).', true],
  [79, 2, 4, '"Creative Commons" are works that the creator has given permission to share.', '"المشاع الإبداعي" هي أعمال أعطى مبدعها الإذن بمشاركتها.', true, 'صحيح: المشاع الإبداعي يسمح بمشاركة العمل بإذن المبدع.', false],
  [80, 2, 4, 'Electronic financial trading provides investors with independence and easy-to-use alternatives.', 'يوفر التداول المالي الإلكتروني للمستثمرين الاستقلالية وبدائل سهلة الاستخدام.', true, 'صحيح: تطبيقات التداول تتيح البيع والشراء بسهولة من أي مكان.', true],
  [81, 2, 4, 'Egypt considers works to be public property if the author has been dead for at least 50 years.', 'تعتبر مصر الأعمال ملكية عامة إذا مرّ على وفاة المؤلف 50 عاماً على الأقل.', true, 'صحيح: القانون المصري يعتبر العمل ملكاً عاماً بعد 50 سنة من وفاة مؤلفه.', true],
  [82, 2, 4, 'The Egyptian Stock Exchange provides citizens with the opportunity to invest in various sectors.', 'توفر البورصة المصرية للمواطنين فرصة الاستثمار في قطاعات متنوعة.', true, 'صحيح: البورصة تتيح الاستثمار في أسهم شركات متنوعة.', true],
  [83, 2, 5, 'Google is one of the cloud computing service providers.', 'جوجل هي إحدى شركات تقديم خدمات الحوسبة السحابية.', true, 'صحيح: من خلال خدمة Google Drive.', true],
  [84, 2, 6, 'You cannot upload your files to OneDrive.', 'لا يمكنك رفع ملفاتك إلى OneDrive.', false, 'خطأ: يمكنك بسهولة رفع الملفات والمجلدات عبر زر Upload.', true],
  [85, 2, 6, 'OneDrive is complicated and difficult to use.', 'تطبيق OneDrive معقّد وصعب الاستخدام.', false, 'خطأ: OneDrive عملي وسهل الاستخدام وآمن.', true],
  [86, 2, 6, 'Microsoft 365™ is one of the most popular software that deals with cloud computing applications.', 'مايكروسوفت 365 من أشهر البرامج التي تتعامل مع تطبيقات الحوسبة السحابية.', true, 'صحيح: Microsoft 365 حزمة سحابية متكاملة.', true],
  [87, 2, 6, 'The E-mail platform of Microsoft 365 is Outlook.', 'منصة البريد الإلكتروني في Microsoft 365 هي Outlook.', true, 'صحيح: Outlook هو تطبيق البريد الإلكتروني في الحزمة.', true],
  [88, 2, 5, 'Cloud storage allows access to the files without Internet.', 'يتيح التخزين السحابي الوصول إلى الملفات بدون إنترنت.', false, 'خطأ: الوصول للملفات السحابية يتطلب اتصالاً بالإنترنت.', true],
  [89, 2, 5, 'One of the advantages of cloud computing is that it provides an Internet-based service.', 'من مميزات الحوسبة السحابية أنها توفر خدمة قائمة على الإنترنت.', true, 'صحيح: تتيح الوصول والمشاركة عبر الإنترنت من أي مكان.', true],
  [90, 2, 5, 'Cloud computing helps you save a lot of storage space on your device.', 'تساعدك الحوسبة السحابية على توفير مساحة تخزين كبيرة على جهازك.', true, 'صحيح: توفير المساحة من أهم 5 مميزات للحوسبة السحابية.', true],
  [91, 2, 5, 'One of the disadvantages of using cloud computing is the need to provide backups of your files.', 'من عيوب الحوسبة السحابية الحاجة إلى عمل نسخ احتياطية لملفاتك.', false, 'خطأ: الحوسبة السحابية نفسها تحفظ ملفاتك كنسخة آمنة؛ عيوبها الإنترنت والأمان والتكلفة.', true],
  [92, 1, 6, 'HTML tags usually consist of three parts.', 'تتكون وسوم HTML عادةً من ثلاثة أجزاء.', true, 'صحيح: وسم بداية + المحتوى + وسم نهاية.', true],
  [93, 2, 2, 'Data protection law require companies to use strict security standards and principles.', 'يُلزم قانون حماية البيانات الشركات باستخدام معايير ومبادئ أمنية صارمة.', true, 'صحيح: لحماية خصوصية وبيانات المستخدمين.', true],
  [94, 2, 3, 'Using unsecured Wi-Fi networks exposes you to malware threats.', 'استخدام شبكات الواي فاي غير المؤمّنة يعرّضك لتهديدات البرمجيات الخبيثة.', true, 'صحيح: الشبكات العامة غير الآمنة قد تعرّض جهازك للاختراق والفيروسات.', true],
  [95, 1, 1, 'Artificial intelligence applications perform complex and difficult tasks that emulate human capabilities.', 'تؤدي تطبيقات الذكاء الاصطناعي مهام معقدة وصعبة تحاكي القدرات البشرية.', true, 'صحيح: تحاكي التفكير والتعلم والاستنتاج البشري.', false],
  [96, 2, 5, 'Cloud computing allows the user to access files and data anytime, anywhere, easily and conveniently.', 'تتيح الحوسبة السحابية للمستخدم الوصول إلى الملفات والبيانات في أي وقت ومن أي مكان بسهولة.', true, 'صحيح: سهولة الوصول من أي جهاز وفي أي وقت أهم ميزة.', true],
  [97, 2, 5, 'Remote servers allow users to access their files over the Internet.', 'تتيح الخوادم البعيدة للمستخدمين الوصول إلى ملفاتهم عبر الإنترنت.', true, 'صحيح: السحابة تعتمد على خوادم بعيدة عبر الإنترنت.', true],
  [98, 2, 6, 'Microsoft 365 is one of a cloud computing service provider through OneDrive application.', 'مايكروسوفت 365 من مزودي خدمات الحوسبة السحابية من خلال تطبيق OneDrive.', true, 'صحيح: OneDrive هو الذراع السحابي في Microsoft 365.', false],
  [99, 2, 5, 'One of the advantages of using cloud computing is that there is no need for a constant Internet connection.', 'من مميزات الحوسبة السحابية أنه لا حاجة لاتصال دائم بالإنترنت.', false, 'خطأ: الحوسبة السحابية تحتاج لاتصال بالإنترنت وهذا من عيوبها.', true],
  [100, 2, 6, 'Outlook email platform lets you store, share, and access your files from any device.', 'تتيح لك منصة البريد Outlook تخزين ومشاركة والوصول إلى ملفاتك من أي جهاز.', false, 'خطأ: OneDrive هو الذي يخزن ويشارك الملفات، أما Outlook فهو للبريد الإلكتروني.', true]
];

function computeThinkingSeconds(type: 'mcq' | 'true_false', text: string): number {
  const words = text.trim().split(/\s+/).length;
  if (type === 'true_false') {
    if (words <= 11) return 5;
    if (words <= 16) return 6;
    return 7;
  }
  if (words <= 11) return 6;
  if (words <= 16) return 8;
  return 10;
}

export const GRADE6_ICT_MCQ_QUESTIONS: RevisionQuestion[] = RAW_MCQ.map(
  ([no, unit, lesson, text, textAr, options, optionsAr, ansIdx, explanationAr, keepInPool = true]) => ({
    id: `g6-ict-t1-mcq-${no}`,
    sourceNo: no,
    type: 'mcq',
    unit,
    lesson,
    text,
    textAr,
    options,
    optionsAr,
    correctAnswer: options[ansIdx] || options[0],
    explanationAr,
    thinkingSeconds: computeThinkingSeconds('mcq', text),
    keepInLessonPool: keepInPool
  })
);

export const GRADE6_ICT_TF_QUESTIONS: RevisionQuestion[] = RAW_TF.map(
  ([no, unit, lesson, text, textAr, isTrue, explanationAr, keepInPool = true]) => ({
    id: `g6-ict-t1-tf-${no}`,
    sourceNo: no,
    type: 'true_false',
    unit,
    lesson,
    text,
    textAr,
    options: ['True', 'False'],
    optionsAr: ['صح (✓)', 'خطأ (✗)'],
    correctAnswer: isTrue ? 'True' : 'False',
    explanationAr,
    thinkingSeconds: computeThinkingSeconds('true_false', text),
    keepInLessonPool: keepInPool
  })
);

export const GRADE6_ICT_ALL_QUESTIONS: RevisionQuestion[] = [
  ...GRADE6_ICT_MCQ_QUESTIONS,
  ...GRADE6_ICT_TF_QUESTIONS
];

// ============================================================================
// 10 INTERACTIVE EXAM MODELS (ICT 6 Term 1 - Model 1 .. Model 10)
// Each model = 20 questions (10 MCQ + 10 True/False) distributed evenly across
// the entire syllabus (strided across 1..100 so every model covers Units 1 & 2!)
// ============================================================================
export const GRADE6_ICT_FINAL_MODELS: RevisionExamModel[] = Array.from({ length: 10 }, (_, idx) => {
  const modelNumber = idx + 1;
  const modelMcq: RevisionQuestion[] = [];
  const modelTf: RevisionQuestion[] = [];
  for (let k = 0; k < 10; k++) {
    const qIdx = k * 10 + idx; // Strided distribution across all 100 MCQ & 100 T/F
    if (GRADE6_ICT_MCQ_QUESTIONS[qIdx]) modelMcq.push(GRADE6_ICT_MCQ_QUESTIONS[qIdx]);
    if (GRADE6_ICT_TF_QUESTIONS[qIdx]) modelTf.push(GRADE6_ICT_TF_QUESTIONS[qIdx]);
  }
  return {
    id: `ict-6-term1-model-${modelNumber}`,
    modelNumber,
    title: `ICT 6 Term 1 - Model ${modelNumber}`,
    titleAr: `نموذج مراجعة نهائية ${modelNumber} — ICT الصف السادس (الترم الأول)`,
    description: `النموذج الرسمي رقم ${modelNumber} من المراجعة النهائية للصف السادس الابتدائي (10 أسئلة اختيار من متعدد + 10 أسئلة صح وخطأ مع ترجمة فورية بالوقوف على السؤال بدون إنترنت).`,
    gradeKey: 'grade6',
    gradeLabel: 'الصف السادس الابتدائي',
    subject: 'ICT (تكنولوجيا المعلومات)',
    durationMinutes: 20,
    questions: [...modelMcq, ...modelTf]
  };
});

// ============================================================================
// UNITS & LESSONS METADATA + CURATED NON-DUPLICATE LESSON QUESTION POOLS
// ============================================================================
const LESSON_TITLES: Record<1 | 2, Array<{ lesson: 1 | 2 | 3 | 4 | 5 | 6; titleEn: string; titleAr: string }>> = {
  1: [
    { lesson: 1, titleEn: 'Computer Networks & AI', titleAr: 'شبكات الكمبيوتر والذكاء الاصطناعي' },
    { lesson: 2, titleEn: 'AR, VR & Daily AI', titleAr: 'الواقع المعزز والافتراضي والذكاء الاصطناعي' },
    { lesson: 3, titleEn: 'Assistive Technology & UX', titleAr: 'التكنولوجيا المساعدة وتجربة المستخدم' },
    { lesson: 4, titleEn: 'Databases, EKB & Shortcuts', titleAr: 'قواعد البيانات وبنك المعرفة والاختصارات' },
    { lesson: 5, titleEn: 'Operating Systems (OS)', titleAr: 'أنظمة التشغيل (الكمبيوتر والموبايل والروبوت)' },
    { lesson: 6, titleEn: 'HTML Web Page Design', titleAr: 'لغة HTML وتصميم صفحات الويب' }
  ],
  2: [
    { lesson: 1, titleEn: 'Online Games Risks & Safe Play', titleAr: 'مخاطر الألعاب الإلكترونية واللعب المسؤول' },
    { lesson: 2, titleEn: 'Passwords, MFA & Encryption', titleAr: 'كلمات المرور والمصادقة متعددة العوامل والتشفير' },
    { lesson: 3, titleEn: 'Cyber Security & Threats', titleAr: 'الأمن السيبراني والتهديدات (Malware & Spoofing)' },
    { lesson: 4, titleEn: 'Copyright, Stock Exchange & E-Trading', titleAr: 'حقوق النشر والبورصة والتداول الإلكتروني' },
    { lesson: 5, titleEn: 'Cloud Computing', titleAr: 'الحوسبة السحابية ومميزاتها وعيوبها' },
    { lesson: 6, titleEn: 'Microsoft 365 & OneDrive', titleAr: 'حزمة Microsoft 365 وتطبيق OneDrive' }
  ]
};

function buildUnit(unitNumber: 1 | 2): RevisionUnit {
  const lessons: RevisionLesson[] = LESSON_TITLES[unitNumber].map(({ lesson, titleEn, titleAr }) => {
    const slides = GRADE6_ICT_SLIDES.filter(
      (s) => s.unitNumber === unitNumber && s.lessonNumber === lesson
    );
    const pool = GRADE6_ICT_ALL_QUESTIONS.filter(
      (q) => q.unit === unitNumber && q.lesson === lesson && q.keepInLessonPool !== false
    );
    // Cap at 15 most distinct important questions per lesson while preserving tricky variants
    const curatedQuestions = pool.slice(0, 15);
    return {
      id: `g6-u${unitNumber}-l${lesson}`,
      unitNumber,
      lessonNumber: lesson,
      titleEn,
      titleAr,
      slides,
      questions: curatedQuestions
    };
  });

  return {
    unitNumber,
    id: `g6-unit-${unitNumber}`,
    titleEn: unitNumber === 1 ? 'Unit 1: The Role of Technology in Our Lives' : 'Unit 2: Digital Safety and Security Precautions',
    titleAr: unitNumber === 1 ? 'الوحدة الأولى: دور تكنولوجيا المعلومات في حياتنا' : 'الوحدة الثانية: احتياطات الأمن والسلامة الرقمية',
    lectureLabelAr: unitNumber === 1 ? 'المحاضرة الأولى (الوحدة الأولى — 6 دروس)' : 'المحاضرة الثانية (الوحدة الثانية — 6 دروس)',
    lessons,
    allSlides: lessons.flatMap((l) => l.slides)
  };
}

export const GRADE6_ICT_UNITS: RevisionUnit[] = [buildUnit(1), buildUnit(2)];

export const GRADE6_ICT_REVISION_PACK: RevisionPack = {
  id: 'grade6-ict-term1-final-revision',
  gradeKey: 'grade6',
  gradeLabel: 'الصف السادس الابتدائي',
  termLabel: 'الترم الأول',
  subject: 'ICT',
  title: 'Grade 6 ICT — First Term Final Revision',
  titleAr: 'المراجعة النهائية الشاملة — الصف السادس الابتدائي (ICT الترم الأول)',
  sourcePdfUrl: GRADE6_ICT_SOURCE_PDF_URL,
  units: GRADE6_ICT_UNITS,
  allQuestions: GRADE6_ICT_ALL_QUESTIONS,
  models: GRADE6_ICT_FINAL_MODELS
};

/**
 * Helper: convert a RevisionExamModel into the exact `{ exam, questions }` payload expected by
 * `POST /api/exams/create-full` with pre-baked offline Arabic translations (`questionTranslationAr`).
 */
export function buildInteractiveExamPayloadForModel(
  model: RevisionExamModel,
  opts: {
    courseId: string;
    groupId?: string;
    branchId?: string;
    trainerId?: string;
  }
) {
  return {
    exam: {
      title: model.title,
      courseId: opts.courseId,
      groupId: opts.groupId || undefined,
      branchId: opts.branchId || 'branch-1',
      trainerId: opts.trainerId || undefined,
      durationMinutes: model.durationMinutes,
      totalMarks: model.questions.length,
      passingMarks: Math.ceil(model.questions.length * 0.6),
      status: 'active',
      examType: 'online',
      language: 'en',
      paperStyle: 'booklet',
      grade: model.gradeLabel,
      gradeLabel: model.gradeLabel,
      gradeKey: model.gradeKey,
      ...(model.category ? { modelCategory: model.category } : {}),
      ...(model.categoryLabelAr ? { categoryLabelAr: model.categoryLabelAr } : {}),
      isFinalRevision: true,
      instructions: `${model.description} — مرّر الماوس على شارة الترجمة بجانب السؤال لرؤية الترجمة العربية فوراً بدون إنترنت.`,
      policy: {
        shuffleQuestions: false,
        shuffleOptions: false,
        lockdownLabMode: false,
        instantResults: true,
        issueCertificateOnPass: true,
        singleAttemptOnly: true,
        allowRetake: false
      }
    },
    questions: model.questions.map((q) => {
      const optsEn = Array.isArray(q.options) ? q.options : [];
      const optsAr = Array.isArray(q.optionsAr) ? q.optionsAr : [];
      const canonicalAns = q.correctAnswerEn || q.correctAnswer || '';
      const ansIdx = optsEn.findIndex(
        (o) => String(o || '').trim().toLowerCase() === String(canonicalAns).trim().toLowerCase()
      );
      const correctAnswerAr =
        q.correctAnswerAr ||
        (q.type === 'true_false'
          ? (/^true$/i.test(String(canonicalAns).trim()) ? 'صح' : 'خطأ')
          : (ansIdx >= 0 && optsAr[ansIdx] ? optsAr[ansIdx] : canonicalAns));

      const qType =
        q.type === 'true_false' ||
        q.type === 'scientific_term' ||
        q.type === 'correct_underlined' ||
        q.type === 'short_answer'
          ? q.type
          : 'mcq';

      return {
        questionType: qType,
        questionText: q.text,
        questionTextEn: q.text,
        questionTranslationAr: q.textAr,
        questionTextAr: q.textAr,
        options: optsEn,
        optionsEn: optsEn,
        optionsAr: optsAr.length > 0 ? optsAr : (q.type === 'true_false' ? ['صح', 'خطأ'] : []),
        correctAnswer: canonicalAns,
        correctAnswerEn: canonicalAns,
        correctAnswerAr,
        ...(q.underlinedWord ? { underlinedWord: q.underlinedWord } : {}),
        ...(q.underlinedWordAr ? { underlinedWordAr: q.underlinedWordAr } : {}),
        ...(Array.isArray(q.keywords) && q.keywords.length > 0 ? { keywords: q.keywords } : {}),
        explanation: q.explanationAr,
        explanationAr: q.explanationAr,
        explanationEn: q.explanationEn || q.explanationAr,
        marks: 1,
        unitNumber: q.unit,
        lessonTitle: `Part ${q.unit} · Lesson ${q.lesson}`,
        sourceRef: `${model.subject} · ${model.gradeLabel} · U${q.unit} L${q.lesson}`
      };
    })
  };
}
