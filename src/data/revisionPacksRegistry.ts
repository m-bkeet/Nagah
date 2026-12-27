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
  GRADE6_ICT_REVISION_PACK,
  PREP1_ICT_REVISION_PACK,
  buildInteractiveExamPayloadForModel,
};

/**
 * السجل الموحد لحزم الملخصات والمراجعة النهائية لجميع الصفوف والدورات.
 * جاهز لاستقبال باقي الصفوف (رابع، خامس، ثاني إعدادي، ثالث إعدادي، ثانوي، والدورات المهنية) دون أي تعديل في الواجهة.
 */
export const ALL_REVISION_PACKS: RevisionPack[] = [
  GRADE6_ICT_REVISION_PACK,
  PREP1_ICT_REVISION_PACK,
];

const GRADE_MATCH_PATTERNS: Record<string, RegExp> = {
  grade4: /(رابع|رابعة|4\s*ابتدائ|grade\s*4|\bg4\b|prim\.?\s*4|4th\s*prim)/i,
  grade5: /(خامس|خامسة|5\s*ابتدائ|grade\s*5|\bg5\b|prim\.?\s*5|5th\s*prim)/i,
  grade6: /(سادس|سادسة|6\s*ابتدائ|grade\s*6|\bg6\b|prim\.?\s*6|6th\s*(?:prim|grade)?|الصف\s*السادس)/i,
  prep1: /(أول(?:ى|ي)?\s*إ?عداد|اول(?:ى|ي)?\s*عداد|الأول\s*الإعدادي|الاول\s*الاعدادي|1\s*إ?عداد|prep\.?\s*1|\bp1\b|1st\s*prep|grade\s*7|\bg7\b|الصف\s*الأول\s*الإعدادي)/i,
  prep2: /(ثان(?:ي|ية)\s*إ?عداد|تاني(?:ة)?\s*عداد|الثاني\s*الإعدادي|2\s*إ?عداد|prep\.?\s*2|\bp2\b|2nd\s*prep|grade\s*8|\bg8\b)/i,
  prep3: /(ثالث(?:ة)?\s*إ?عداد|تالت(?:ة)?\s*عداد|الثالث\s*الإعدادي|3\s*إ?عداد|prep\.?\s*3|\bp3\b|3rd\s*prep|grade\s*9|\bg9\b)/i,
  sec1: /(أول(?:ى|ي)?\s*ثانو|1\s*ثانو|sec\.?\s*1|grade\s*10)/i,
  sec2: /(ثان(?:ي|ية)\s*ثانو|تاني(?:ة)?\s*ثانو|2\s*ثانو|sec\.?\s*2|grade\s*11)/i,
  sec3: /(ثالث(?:ة)?\s*ثانو|تالت(?:ة)?\s*ثانو|3\s*ثانو|sec\.?\s*3|grade\s*12)/i,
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
