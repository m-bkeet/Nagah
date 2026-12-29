import { GRADE4_ICT_REVISION_PACK } from './grade4IctFinalRevision';
import { GRADE5_ICT_REVISION_PACK } from './grade5IctFinalRevision';
import {
  GRADE6_ICT_REVISION_PACK,
  type RevisionPack,
  type RevisionExamModel,
  type RevisionQuestion,
  type RevisionUnit,
  type RevisionLesson,
  buildInteractiveExamPayloadForModel,
} from './grade6IctFinalRevision';
import { PREP1_ICT_REVISION_PACK } from './prep1IctFinalRevision';

export type {
  RevisionPack,
  RevisionExamModel,
  RevisionQuestion,
  RevisionUnit,
  RevisionLesson,
};

export {
  GRADE4_ICT_REVISION_PACK,
  GRADE5_ICT_REVISION_PACK,
  GRADE6_ICT_REVISION_PACK,
  PREP1_ICT_REVISION_PACK,
  buildInteractiveExamPayloadForModel,
};

/**
 * السجل الموحد لحزم الملخصات والمراجعة النهائية لجميع الصفوف والدورات.
 * جاهز لاستقبال باقي الصفوف (ثاني إعدادي، ثالث إعدادي، ثانوي، والدورات المهنية) دون أي تعديل في الواجهة.
 */
export const ALL_REVISION_PACKS: RevisionPack[] = [
  GRADE4_ICT_REVISION_PACK,
  GRADE5_ICT_REVISION_PACK,
  GRADE6_ICT_REVISION_PACK,
  PREP1_ICT_REVISION_PACK,
];

const GRADE_MATCH_PATTERNS: Record<string, RegExp> = {
  grade4: /(رابع|رابعة|رابعه|4\s*ابتدائ|الصف\s*الرابع|صف\s*4|grade\s*4|\bg4\b|\bp4\b|prim\.?\s*4|4th\s*prim|\bict\s*[-–_]?\s*4\b)/i,
  grade5: /(خامس|خامسة|خامسه|5\s*ابتدائ|الصف\s*الخامس|صف\s*5|grade\s*5|\bg5\b|\bp5\b|prim\.?\s*5|5th\s*prim|\bict\s*[-–_]?\s*5\b)/i,
  grade6: /(سادس|سادسة|سادسه|سنة\s*ست[ةه]|ست[ةه]\s*ابتدائ|6\s*ابتدائ|الصف\s*السادس|صف\s*6|الصف\s*6|grade\s*6|\bg6\b|\bp6\b|prim\.?\s*6|6th\s*(?:prim|grade)?|\bict\s*[-–_]?\s*6\b)/i,
  prep1: /(أول(?:ى|ي)?\s*إ?عداد|اول(?:ى|ي)?\s*إ?عداد|الأول\s*الإعدادي|الاول\s*الاعدادي|1\s*إ?عداد|prep\.?\s*1|\bp1\b|1st\s*prep|grade\s*7|\bg7\b|الصف\s*الأول\s*الإعدادي|\bict\s*[-–_]?\s*p\s*1\b|\bict\s*[-–_]?\s*b\s*1\b)/i,
  prep2: /(ثان(?:ي|ية|يه)\s*إ?عداد|تاني(?:ة|ه)?\s*إ?عداد|الثاني\s*الإعدادي|2\s*إ?عداد|prep\.?\s*2|\bp2\b|2nd\s*prep|grade\s*8|\bg8\b|\bict\s*[-–_]?\s*p\s*2\b)/i,
  prep3: /(ثالث(?:ة|ه)?\s*إ?عداد|تالت(?:ة|ه)?\s*إ?عداد|الثالث\s*الإعدادي|3\s*إ?عداد|prep\.?\s*3|\bp3\b|3rd\s*prep|grade\s*9|\bg9\b|\bict\s*[-–_]?\s*p\s*3\b)/i,
  sec1: /(أول(?:ى|ي)?\s*ثانو|اول(?:ى|ي)?\s*ثانو|1\s*ثانو|sec\.?\s*1|\bs1\b|grade\s*10|\bict\s*[-–_]?\s*s\s*1\b)/i,
  sec2: /(ثان(?:ي|ية|يه)\s*ثانو|تاني(?:ة|ه)?\s*ثانو|2\s*ثانو|sec\.?\s*2|\bs2\b|grade\s*11|\bict\s*[-–_]?\s*s\s*2\b)/i,
  sec3: /(ثالث(?:ة|ه)?\s*ثانو|تالت(?:ة|ه)?\s*ثانو|3\s*ثانو|sec\.?\s*3|\bs3\b|grade\s*12|\bict\s*[-–_]?\s*s\s*3\b)/i,
};

/**
 * يتحقق مما إذا كان اسم المجموعة أو الكورس يطابق صف الحزمة بدقة (فلترة صارمة لمنع تداخل الصفوف).
 */
export function matchesRevisionPackGrade(gradeKey: string, text?: string | null): boolean {
  if (!text) return false;
  const pattern = GRADE_MATCH_PATTERNS[gradeKey];
  if (!pattern) {
    return text.toLowerCase().includes(gradeKey.toLowerCase());
  }
  return pattern.test(text);
}

/**
 * يكتشف حزمة المراجعة المطابقة تلقائياً بناءً على اسم المجموعة أو الكورس النشط.
 * يعيد null إذا كانت المجموعة لا تنتمي لأي حزمة مراجعة حالية (حتى لا تظهر مراجعة صف آخر بالخطأ).
 */
export function detectRevisionPackForContext(text?: string | null): RevisionPack | null {
  if (!text) return null;
  for (const pack of ALL_REVISION_PACKS) {
    if (matchesRevisionPackGrade(pack.gradeKey, text)) {
      return pack;
    }
  }
  return null;
}

/**
 * يجلب حزمة المراجعة بالمعرّف أو يعيد أول حزمة متاحة كافتراضي.
 */
export function getRevisionPackById(id?: string | null): RevisionPack {
  if (!id) return ALL_REVISION_PACKS[0];
  return (
    ALL_REVISION_PACKS.find((p) => p.id === id || p.gradeKey === id) ||
    ALL_REVISION_PACKS[0]
  );
}
