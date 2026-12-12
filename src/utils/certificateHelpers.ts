export interface ExamCertificateTextInput {
  examTitle: string;
  score: number;
  totalMarks: number;
  rank?: number;
  courseName?: string;
}

export interface ExamCertificateTextOutput {
  awardTitle: string;
  awardTitleEn: string;
  customPraise: string;
  customPraiseEn: string;
  isFullScore: boolean;
  isFirstPlace: boolean;
  points: number;
  stars: number;
}

/**
 * Standard competition ranking ("1224"):
 * Tied scores ALWAYS receive the exact same rank (e.g. two tied top scorers both receive rank 1).
 */
export function assignTraineeExamRanks<
  T extends { traineeId: string; score: number | string | null | undefined }
>(items: T[]): { rankMap: Record<string, number>; topScore: number | null } {
  const valid = items
    .map((item) => ({
      traineeId: item.traineeId,
      score: Number(item.score)
    }))
    .filter((item) => item.traineeId && !isNaN(item.score))
    .sort((a, b) => b.score - a.score);

  const rankMap: Record<string, number> = {};
  let currentRank = 1;
  for (let i = 0; i < valid.length; i++) {
    if (i > 0 && valid[i].score < valid[i - 1].score) {
      currentRank = i + 1;
    }
    rankMap[valid[i].traineeId] = currentRank;
  }

  return {
    rankMap,
    topScore: valid.length > 0 ? valid[0].score : null
  };
}

export function buildExamCertificateText(input: ExamCertificateTextInput): ExamCertificateTextOutput {
  const rawTitle = (input.examTitle || 'الاختبار التقييمي')
    .replace(/^اختبار(\s+التقييم)?:\s*/i, '')
    .trim();
  const displayExamName = rawTitle.startsWith('اختبار') ? rawTitle : `اختبار ${rawTitle}`;
  const totalMarks = Math.max(Number(input.totalMarks) || 100, 1);
  const score = Number(input.score) || 0;
  const pct = Math.round((score / totalMarks) * 100);
  const isFullScore = score >= totalMarks || pct >= 100;
  // Anyone achieving full marks is guaranteed first place even if multiple trainees tied at 100%
  const isFirstPlace = input.rank === 1 || isFullScore;

  if (isFullScore && isFirstPlace) {
    return {
      isFullScore: true,
      isFirstPlace: true,
      awardTitle: `الدرجة النهائية والمركز الأول في ${displayExamName}`,
      awardTitleEn: `Full Score & First Place — ${rawTitle || 'Assessment Exam'}`,
      customPraise: `تقديراً له بمناسبة تفوقه وحصوله على الدرجة النهائية (${score} من ${totalMarks}) في ${displayExamName} والمركز الأول في ${displayExamName}`,
      customPraiseEn: `In recognition of achieving the Full Score (${score}/${totalMarks}) and First Place in ${rawTitle || 'the Assessment Exam'}`,
      points: 40,
      stars: 5
    };
  }

  if (isFirstPlace) {
    return {
      isFullScore: false,
      isFirstPlace: true,
      awardTitle: `المركز الأول في ${displayExamName}`,
      awardTitleEn: `First Place — ${rawTitle || 'Assessment Exam'}`,
      customPraise: `تقديراً له بمناسبة تفوقه وحصوله على المركز الأول في ${displayExamName} بدرجة (${score} من ${totalMarks})`,
      customPraiseEn: `In recognition of achieving First Place in ${rawTitle || 'the Assessment Exam'} with a score of (${score}/${totalMarks})`,
      points: 30,
      stars: 5
    };
  }

  if (input.rank && input.rank <= 3) {
    const rankWordAr = input.rank === 2 ? 'المركز الثاني' : 'المركز الثالث';
    const rankWordEn = input.rank === 2 ? 'Second Place' : 'Third Place';
    return {
      isFullScore: false,
      isFirstPlace: false,
      awardTitle: `${rankWordAr} في ${displayExamName}`,
      awardTitleEn: `${rankWordEn} — ${rawTitle || 'Assessment Exam'}`,
      customPraise: `تقديراً لتفوقه وتميزه وحصوله على ${rankWordAr} في ${displayExamName} بدرجة (${score} من ${totalMarks})`,
      customPraiseEn: `In recognition of achieving ${rankWordEn} in ${rawTitle || 'the Assessment Exam'} with a score of (${score}/${totalMarks})`,
      points: 25,
      stars: 5
    };
  }

  return {
    isFullScore: false,
    isFirstPlace: false,
    awardTitle: `اجتياز وتفوق في ${displayExamName}`,
    awardTitleEn: `Excellence & Achievement — ${rawTitle || 'Assessment Exam'}`,
    customPraise: `تقديراً لتفوقه واجتيازه ${displayExamName} بنجاح بدرجة (${score} من ${totalMarks}) في ${input.courseName || 'البرنامج التدريبي'}`,
    customPraiseEn: `In recognition of successfully passing ${rawTitle || 'the Assessment Exam'} with distinction (${score}/${totalMarks})`,
    points: 20,
    stars: 4
  };
}

export const transliterateArabicToEnglish = (arabicName: string): string => {
  if (!arabicName) return '';

  const nameMap: { [key: string]: string } = {
    'محمد': 'Mohamed',
    'احمد': 'Ahmed',
    'أحمد': 'Ahmed',
    'محمود': 'Mahmoud',
    'علي': 'Ali',
    'حسن': 'Hassan',
    'حسين': 'Hussein',
    'ابراهيم': 'Ibrahim',
    'إبراهيم': 'Ibrahim',
    'نجيب': 'Nagib',
    'محمد نجيب': 'Mohamed Nagib',
    'عبد': 'Abdel',
    'الرحمن': 'Rahman',
    'الرحيم': 'Rahim',
    'الله': 'Allah',
    'خالد': 'Khaled',
    'عمر': 'Omar',
    'عمرو': 'Amr',
    'يوسف': 'Youssef',
    'مصطفى': 'Mostafa',
    'سعيد': 'Said',
    'سعد': 'Saad',
    'طه': 'Taha',
    'ياسر': 'Yasser',
    'هاني': 'Hany',
    'هشام': 'Hisham',
    'طارق': 'Tarek',
    'شريف': 'Sherif',
    'رائد': 'Raed',
    'عماد': 'Emad',
    'رفيف': 'Rafif',
    'محمد رمضان بخيت': 'Mohamed Ramadan Bkeet',
    'رمضان': 'Ramadan',
    'بخيت': 'Bkeet',
    'وليد': 'Waleed',
    'جمال': 'Gamal',
    'سامح': 'Sameh',
    'سيد': 'Sayed',
    'أيمن': 'Ayman',
    'ايمن': 'Ayman',
    'كريم': 'Karim',
    'مجدي': 'Magdy',
    'مريم': 'Maryam',
    'نور': 'Nour',
    'سارة': 'Sarah',
    'فاطمة': 'Fatma',
    'زينب': 'Zainab',
    'منى': 'Mona',
    'رنا': 'Rana',
    'ندى': 'Nada',
    'أميرة': 'Amira',
    'اميرة': 'Amira',
    'هدى': 'Hoda',
    'آية': 'Aya',
    'ايه': 'Aya',
    'دعاء': 'Doaa',
    'شيماء': 'Shaimaa',
    'إيمان': 'Eman',
    'ايمان': 'Eman',
    'منار': 'Manar',
    'منة': 'Menna',
    'منة الله': 'Menna Allah',
    'شروق': 'Shorouk',
    'أسماء': 'Asmaa',
    'نهى': 'Noha',
    'ريهام': 'Reham',
    'سلوى': 'Salwa'
  };

  const words = arabicName.trim().split(/\s+/);
  const englishWords = words.map(word => {
    if (nameMap[word]) return nameMap[word];
    const cleanedWord = word.replace(/[أإآ]/g, 'ا').replace(/ة$/g, 'ه');
    if (nameMap[cleanedWord]) return nameMap[cleanedWord];

    let eng = word;
    eng = eng.replace(/ش/g, 'sh');
    eng = eng.replace(/خ/g, 'kh');
    eng = eng.replace(/غ/g, 'gh');
    eng = eng.replace(/ع/g, 'a');
    eng = eng.replace(/ح/g, 'h');
    eng = eng.replace(/ج/g, 'g');
    eng = eng.replace(/ق/g, 'q');
    eng = eng.replace(/ص/g, 's');
    eng = eng.replace(/ض/g, 'd');
    eng = eng.replace(/ط/g, 't');
    eng = eng.replace(/ظ/g, 'z');
    eng = eng.replace(/ث/g, 'th');
    eng = eng.replace(/ذ/g, 'th');
    eng = eng.replace(/ف/g, 'f');
    eng = eng.replace(/ب/g, 'b');
    eng = eng.replace(/ت/g, 't');
    eng = eng.replace(/د/g, 'd');
    eng = eng.replace(/ر/g, 'r');
    eng = eng.replace(/ز/g, 'z');
    eng = eng.replace(/س/g, 's');
    eng = eng.replace(/ك/g, 'k');
    eng = eng.replace(/ل/g, 'l');
    eng = eng.replace(/م/g, 'm');
    eng = eng.replace(/ن/g, 'n');
    eng = eng.replace(/ه/g, 'h');
    eng = eng.replace(/و/g, 'w');
    eng = eng.replace(/ي/g, 'y');
    eng = eng.replace(/[أإآا]/g, 'a');
    eng = eng.replace(/[ُ]/g, 'u');
    eng = eng.replace(/[ِ]/g, 'i');
    eng = eng.replace(/[َ]/g, 'a');

    return eng.charAt(0).toUpperCase() + eng.slice(1);
  });

  return englishWords.join(' ');
};

export const translateGradeToEnglish = (grade?: string): string => {
  if (!grade) return 'Distinction (A+)';
  const g = grade.trim();
  if (g.includes('مرتبة الشرف') || g.includes('A+')) return 'Distinction with Honors (A+)';
  if (g.includes('ممتاز') || g.includes('Excellent') || g.includes('(A)')) return 'Excellent (Grade A)';
  if (g.includes('مرتفع') || g.includes('B+')) return 'Very Good with Merit (B+)';
  if (g.includes('جيد جداً') || g.includes('جيد جدا') || g.includes('Very Good') || g.includes('(B)')) return 'Very Good (Grade B)';
  if (g.includes('جيد') || g.includes('Good') || g.includes('(C)')) return 'Good (Grade C)';
  if (g.includes('وسام')) return 'Medal of Excellence';
  if (g.includes('الدرجة النهائية')) return 'Full Score (100%)';
  if (g.includes('المركز الأول')) return 'First Place';
  return 'Distinction';
};

export const translateCourseToEnglish = (arName: string): string => {
  if (!arName) return 'IC3 Digital Literacy Certification Program';
  let text = arName.trim();

  // If there's a delimiter like " - " or " / " or " | ", translate each part cleanly
  if (text.includes(' - ') || text.includes(' – ') || text.includes(' — ')) {
    const parts = text.split(/\s*[-–—]\s*/);
    return parts.map(p => translateCourseToEnglish(p)).join(' - ');
  }
  if (text.includes(' / ')) {
    const parts = text.split(/\s*\/\s*/);
    return parts.map(p => translateCourseToEnglish(p)).join(' / ');
  }

  const lower = text.toLowerCase();

  // Scratch & Game Programming combinations
  if (lower.includes('سكراتش') || lower.includes('scratch')) {
    if (lower.includes('ألعاب') || lower.includes('العاب') || lower.includes('game')) {
      if (lower.includes('بالسكراتش') || lower.includes('بـ سكراتش') || lower.includes('بـسكراتش')) {
        return 'Game Programming with Scratch';
      }
      return 'Game Programming - Scratch';
    }
    return 'Scratch Coding & Interactive Programming';
  }

  // General Game Programming
  if (lower.includes('برمجة ألعاب') || lower.includes('برمجة الالعاب') || lower.includes('برمجة الألعاب') || lower.includes('تطوير الألعاب')) {
    return 'Game Programming & Game Development';
  }

  // Web Development & HTML/CSS
  if (lower.includes('ويب') || lower.includes('web') || lower.includes('مواقع') || lower.includes('html')) {
    if (lower.includes('html') || lower.includes('اتش تي ام ال') || lower.includes('اتش تي إم إل')) {
      return 'Web Programming with HTML & CSS';
    }
    if (lower.includes('تطوير') || lower.includes('برمجة')) {
      return 'Full-Stack Web Development';
    }
    return 'Web Design & Front-End Development';
  }

  // Python
  if (lower.includes('بايثون') || lower.includes('python')) {
    if (lower.includes('مبتدئ') || lower.includes('أساسيات')) {
      return 'Python Programming Fundamentals';
    }
    if (lower.includes('متقدم') || lower.includes('مهندس')) {
      return 'Advanced Python & Software Engineering';
    }
    return 'Python Programming & Software Development';
  }

  // IC3
  if (lower.includes('ic3') || lower.includes('اي سي ثري') || lower.includes('اي سي 3')) {
    return 'IC3 Digital Literacy Certification Program';
  }

  // ICDL
  if (lower.includes('icdl') || lower.includes('اي سي دي ال') || lower.includes('رخصة دولية')) {
    return 'ICDL International Computer Driving License';
  }

  // ICT Primary & School Grades
  if (lower.includes('ict-p1') || lower.includes('p1')) {
    return 'Information & Communication Technology (ICT - P1)';
  }
  if (lower.includes('ict 6') || lower.includes('ict6') || (lower.includes('ict') && (lower.includes('سادس') || lower.includes('السادس')))) {
    return 'Information & Communication Technology (ICT 6)';
  }
  if (lower.includes('ict 5') || lower.includes('ict5') || (lower.includes('ict') && (lower.includes('خامس') || lower.includes('الخامس')))) {
    return 'Information & Communication Technology (ICT 5)';
  }
  if (lower.includes('ict 4') || lower.includes('ict4') || (lower.includes('ict') && (lower.includes('رابع') || lower.includes('الرابع')))) {
    return 'Information & Communication Technology (ICT 4)';
  }
  if (lower.includes('ict') || lower.includes('تكنولوجيا المعلومات')) {
    return 'Information & Communication Technology (ICT)';
  }

  // AI & Data Science
  if (lower.includes('ذكاء اصطناعي') || lower.includes('ai')) {
    if (lower.includes('بيانات') || lower.includes('data')) {
      return 'Artificial Intelligence & Data Analytics';
    }
    return 'Artificial Intelligence & Machine Learning';
  }
  if (lower.includes('تحليل البيانات') || lower.includes('علم البيانات')) {
    return 'Data Science & Analytics Program';
  }

  // Robotics
  if (lower.includes('روبوت') || lower.includes('الروبوت') || lower.includes('robot')) {
    return 'Robotics & Embedded Systems';
  }

  // Graphic Design & Photoshop
  if (lower.includes('فوتوشوب') || lower.includes('photoshop')) {
    if (lower.includes('تصميم') || lower.includes('جرافيك')) {
      return 'Graphic Design with Adobe Photoshop';
    }
    return 'Adobe Photoshop Mastery';
  }
  if (lower.includes('تصميم') || lower.includes('جرافيك') || lower.includes('graphic')) {
    return 'Graphic Design & Digital Media';
  }
  if (lower.includes('مونتاج') || lower.includes('فيديو') || lower.includes('video')) {
    return 'Video Editing & Content Creation';
  }

  // Cybersecurity & Networks
  if (lower.includes('أمن سيبراني') || lower.includes('امن سيبراني') || lower.includes('cyber')) {
    return 'Cybersecurity & Ethical Hacking';
  }
  if (lower.includes('شبكات') || lower.includes('network')) {
    return 'Computer Networking & Systems Administration';
  }

  // General programming / coding
  if (lower.includes('برمجة') || lower.includes('كود') || lower.includes('coding')) {
    return 'Computer Programming & Software Development';
  }

  // Phrase translations
  let res = text
    .replace(/^دورة\s+/i, 'Course in ')
    .replace(/^برنامج\s+/i, 'Program in ')
    .replace(/^تدريب\s+/i, 'Training in ')
    .replace(/دورة/g, 'Course')
    .replace(/برنامج/g, 'Program')
    .replace(/تدريب/g, 'Training')
    .replace(/معتمد/g, 'Accredited')
    .replace(/دولي/g, 'International')
    .replace(/الحاسب الآلي|الكمبيوتر/g, 'Computer')
    .replace(/الإنترنت/g, 'Internet');

  return transliterateArabicToEnglish(res);
};

export const translateTrainerToEnglish = (arTrainer: string): string => {
  if (!arTrainer) return 'Eng. Mohamed Nagib';
  let t = arTrainer.trim();
  if (t.includes('محمد نجيب') || t.includes('Mohamed Nagib')) return 'Eng. Mohamed Nagib';
  if (t.includes('محمد رمضان بخيت') || t.includes('Mohamed Ramadan Bkeet')) return 'Dr. Mohamed Ramadan Bkeet';
  if (t.includes('عماد حامد') || t.includes('عماد مصطفى')) return 'Dr. Emad Hamed';

  let prefix = '';
  if (/^(مهندس|م\.)\s*/i.test(t)) {
    prefix = 'Eng. ';
    t = t.replace(/^(مهندس|م\.)\s*/i, '');
  } else if (/^(دكتور|د\.)\s*/i.test(t)) {
    prefix = 'Dr. ';
    t = t.replace(/^(دكتور|د\.)\s*/i, '');
  } else if (/^(المدرب|أستاذ|أ\.)\s*/i.test(t)) {
    prefix = 'Instructor ';
    t = t.replace(/^(المدرب|أستاذ|أ\.)\s*/i, '');
  }

  return `${prefix}${transliterateArabicToEnglish(t)}`;
};

export const translateHoursToEnglish = (arHours: string): string => {
  if (!arHours) return '30 Accredited Training Hours';
  const numMatch = arHours.match(/\d+/);
  const num = numMatch ? numMatch[0] : '30';
  if (arHours.includes('معتمد')) {
    return `${num} Accredited Training Hours`;
  }
  return `${num} Training Hours`;
};

