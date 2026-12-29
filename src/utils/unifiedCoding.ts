/**
 * نظام التكويد الموحد والذكي الشامل (Smart Unified Coding System)
 * مؤسسة النجاح للتدريب والاستشارات - 2026
 */

export interface GradePrefixMap {
  gradeName: string;
  prefix: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I';
  stage: 'PRIMARY' | 'PREPARATORY' | 'SECONDARY';
  description: string;
}

export const APPROVED_GRADE_PREFIXES: GradePrefixMap[] = [
  { gradeName: 'الصف الرابع الابتدائي', prefix: 'A', stage: 'PRIMARY', description: 'الابتدائي - الرابع (A001...)' },
  { gradeName: 'الصف الخامس الابتدائي', prefix: 'B', stage: 'PRIMARY', description: 'الابتدائي - الخامس (B001...)' },
  { gradeName: 'الصف السادس الابتدائي', prefix: 'C', stage: 'PRIMARY', description: 'الابتدائي - السادس (C001...)' },
  { gradeName: 'الصف الأول الإعدادي', prefix: 'D', stage: 'PREPARATORY', description: 'الإعدادي - الأول (D001...)' },
  { gradeName: 'الصف الثاني الإعدادي', prefix: 'E', stage: 'PREPARATORY', description: 'الإعدادي - الثاني (E001...)' },
  { gradeName: 'الصف الثالث الإعدادي', prefix: 'F', stage: 'PREPARATORY', description: 'الإعدادي - الثالث (F001...)' },
  { gradeName: 'الصف الأول الثانوي', prefix: 'G', stage: 'SECONDARY', description: 'الثانوي - الأول (G001...)' },
  { gradeName: 'الصف الثاني الثانوي', prefix: 'H', stage: 'SECONDARY', description: 'الثانوي - الثاني (H001...)' },
  { gradeName: 'الصف الثالث الثانوي', prefix: 'I', stage: 'SECONDARY', description: 'الثانوي - الثالث (I001...)' },
];

/**
 * تنظيف الأكواد وإزالة الرموز والمسافات وتحويلها إلى أحرف كبيرة بدون شرطات
 */
export function cleanCode(code: string): string {
  if (!code) return '';
  return code.toString().replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

/**
 * إزالة الشرطات نهائياً من أي نص أو كود
 */
export function stripHyphens(str: string): string {
  if (!str) return '';
  return str.toString().replace(/[\-_]/g, '').replace(/\s+/g, '').toUpperCase();
}

/**
 * استخراج بادئة الصف الدراسي بناءً على المسمى بالعربية أو الإنجليزية
 */
export function getGradePrefix(gradeLevel?: string, courseName?: string): 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' {
  const text = `${gradeLevel || ''} ${courseName || ''}`.toLowerCase();
  
  if (text.includes('رابع') || text.includes('primary 4') || text.includes('p4') || text.includes('g4') || text.includes('4th') || text.includes('ict4')) {
    return 'A';
  }
  if (text.includes('خامس') || text.includes('primary 5') || text.includes('p5') || text.includes('g5') || text.includes('5th') || text.includes('ict5')) {
    return 'B';
  }
  if (text.includes('سادس') || text.includes('primary 6') || text.includes('p6') || text.includes('g6') || text.includes('6th') || text.includes('ict6')) {
    return 'C';
  }
  if (text.includes('أول إعدادي') || text.includes('اول اعدادي') || text.includes('prep 1') || text.includes('prep1') || text.includes('1st prep') || text.includes('ict-s1')) {
    return 'D';
  }
  if (text.includes('ثاني إعدادي') || text.includes('ثاني اعدادي') || text.includes('prep 2') || text.includes('prep2') || text.includes('2nd prep') || text.includes('ict-s2')) {
    return 'E';
  }
  if (text.includes('ثالث إعدادي') || text.includes('ثالث اعدادي') || text.includes('prep 3') || text.includes('prep3') || text.includes('3rd prep') || text.includes('ict-s3')) {
    return 'F';
  }
  if (text.includes('أول ثانوي') || text.includes('اول ثانوي') || text.includes('sec 1') || text.includes('sec1') || text.includes('1st sec')) {
    return 'G';
  }
  if (text.includes('ثاني ثانوي') || text.includes('sec 2') || text.includes('sec2') || text.includes('2nd sec')) {
    return 'H';
  }
  if (text.includes('ثالث ثانوي') || text.includes('sec 3') || text.includes('sec3') || text.includes('3rd sec')) {
    return 'I';
  }

  // Fallback defaults based on numbers if present
  if (text.includes('4')) return 'A';
  if (text.includes('5')) return 'B';
  if (text.includes('6')) return 'C';
  if (text.includes('7')) return 'D';
  if (text.includes('8')) return 'E';
  if (text.includes('9')) return 'F';
  if (text.includes('10')) return 'G';
  if (text.includes('11')) return 'H';
  if (text.includes('12')) return 'I';

  return 'D'; // Default fallback: 1st Prep (D)
}

/**
 * توليد كود الطالب بنسق: [حرف البادئة] + [رقم متسلسل من 3 أرقام يبدأ بـ 001]
 * مثال: D001
 */
export function formatStudentCode(prefix: string, seqNumber: number): string {
  const cleanPfx = cleanCode(prefix || 'D');
  const seqPadded = String(Math.max(1, seqNumber)).padStart(3, '0');
  return `${cleanPfx}${seqPadded}`;
}

/**
 * التحقق مما إذا كان كود الطالب مطابقاً للقواعد القياسية
 */
export function validateStudentCode(code: string, expectedGradeLevel?: string): { isValid: boolean; expectedPrefix: string; cleanCurrentCode: string } {
  const cleaned = cleanCode(code);
  const expectedPrefix = getGradePrefix(expectedGradeLevel);
  const regex = /^[A-I]\d{3,}$/;

  const isValidFormat = regex.test(cleaned);
  const matchesPrefix = cleaned.startsWith(expectedPrefix);

  return {
    isValid: isValidFormat && matchesPrefix,
    expectedPrefix,
    cleanCurrentCode: cleaned,
  };
}

/**
 * قواعد تكويد المدربين: [بادئة التخصص] + [تسلسلي من رقمين] (مثل DR01, ENG02, TR01)
 */
export function formatTrainerCode(specialty: string, seqNumber: number): { trainerCode: string; defaultPassword: string } {
  let prefix = 'TR';
  const s = (specialty || '').toLowerCase();
  if (s.includes('دكتور') || s.includes('dr') || s.includes('ذباب') || s.includes('ذكاء')) prefix = 'DR';
  else if (s.includes('مهندس') || s.includes('eng') || s.includes('برمج') || s.includes('شبكات')) prefix = 'ENG';
  
  const seqPadded = String(Math.max(1, seqNumber)).padStart(2, '0');
  const trainerCode = `${prefix}${seqPadded}`;
  const defaultPassword = `${trainerCode}${trainerCode}`;

  return { trainerCode, defaultPassword };
}

/**
 * قواعد تكويد إيصالات السداد الحرارية والرسمية (بدون شرطات نهائياً)
 * REC + [كود المجموعة بدون شرطات] + [كود الطالب بدون شرطات] + [الرقم التسلسلي]
 */
export function formatReceiptCode(options: {
  groupCode?: string;
  studentCode?: string;
  sequenceNumber?: number;
  trainerCode?: string;
}): string {
  const cleanGroup = stripHyphens(options.groupCode || '');
  const cleanStudent = stripHyphens(options.studentCode || 'D001');
  const seqPadded = String(options.sequenceNumber || Math.floor(100 + Math.random() * 900)).padStart(3, '0');
  const dateTag = new Date().toISOString().substring(0, 10).replace(/-/g, '');

  if (cleanGroup) {
    return `REC${cleanGroup}${cleanStudent}${seqPadded.substring(seqPadded.length - 2)}`;
  }

  return `REC${dateTag}${seqPadded}`;
}

/**
 * قواعد تكويد الشهادات والإفادات (بدون شرطات نهائياً)
 * CERT + [السنة] + [كود الطالب]
 */
export function formatStudentCertificateCode(studentCode: string, sequenceNumber: number = 1, year: number = 2026): string {
  const cleanStudent = stripHyphens(studentCode || 'D001');
  const seqPadded = String(sequenceNumber).padStart(2, '0');
  return `CERT${year}${cleanStudent}${seqPadded}`;
}

/**
 * قواعد تكويد إفادات وشهادات المدربين الرسمية (بدون شرطات نهائياً)
 * TRCERT + [السنة] + [كود المدرب بدون رموز] + [تسلسلي]
 */
export function formatTrainerCertificateCode(trainerCode: string, sequenceNumber: number = 1, year: number = 2026): string {
  const cleanTrainer = stripHyphens(trainerCode || 'TR01');
  const seqPadded = String(sequenceNumber).padStart(2, '0');
  return `TRCERT${year}${cleanTrainer}${seqPadded}`;
}
