import { Course, Group } from '../types';

export interface GroupOptSection {
  key: string;
  label: string;
  order: number;
  groups: Group[];
}

const SECTION_ORDER: Array<{ key: string; label: string; pattern: RegExp }> = [
  { key: 'ict4', label: 'ICT 4', pattern: /(ict\s*4|رابع|رابعة|4\s*ابتدائ|grade\s*4|\bg4\b|prim\.?\s*4|4th)/i },
  { key: 'ict5', label: 'ICT 5', pattern: /(ict\s*5|خامس|خامسة|5\s*ابتدائ|grade\s*5|\bg5\b|prim\.?\s*5|5th)/i },
  { key: 'ict6', label: 'ICT 6', pattern: /(ict\s*6|سادس|سادسة|6\s*ابتدائ|grade\s*6|\bg6\b|prim\.?\s*6|6th)/i },
  { key: 'ictp1', label: 'ICT P1', pattern: /(ict\s*p\s*1|أول(?:ى|ي)?\s*إ?عداد|اول(?:ى|ي)?\s*عداد|الأول\s*الإعدادي|الاول\s*الاعدادي|1\s*إ?عداد|prep\.?\s*1|\bp1\b|1st\s*prep|grade\s*7|\bg7\b)/i },
  { key: 'ictp2', label: 'ICT P2', pattern: /(ict\s*p\s*2|ثان(?:ي|ية)\s*إ?عداد|تاني(?:ة)?\s*عداد|الثاني\s*الإعدادي|2\s*إ?عداد|prep\.?\s*2|\bp2\b|2nd\s*prep|grade\s*8|\bg8\b)/i },
  { key: 'ictp3', label: 'ICT P3', pattern: /(ict\s*p\s*3|ثالث(?:ة)?\s*إ?عداد|تالت(?:ة)?\s*عداد|الثالث\s*الإعدادي|3\s*إ?عداد|prep\.?\s*3|\bp3\b|3rd\s*prep|grade\s*9|\bg9\b)/i },
  { key: 'icts1', label: 'ICT S1', pattern: /(ict\s*s\s*1|أول(?:ى|ي)?\s*ثانو|1\s*ثانو|sec\.?\s*1|\bs1\b|grade\s*10)/i },
  { key: 'icts2', label: 'ICT S2', pattern: /(ict\s*s\s*2|ثان(?:ي|ية)\s*ثانو|تاني(?:ة)?\s*ثانو|2\s*ثانو|sec\.?\s*2|\bs2\b|grade\s*11)/i },
  { key: 'icts3', label: 'ICT S3', pattern: /(ict\s*s\s*3|ثالث(?:ة)?\s*ثانو|تالت(?:ة)?\s*ثانو|3\s*ثانو|sec\.?\s*3|\bs3\b|grade\s*12)/i },
  { key: 'coding', label: 'البرمجة والذكاء الاصطناعي', pattern: /(برمج|coding|python|scratch|web|html|css|js|javascript|flutter|ai|ذكاء|روبوت|robot)/i },
];

export function detectGroupSectionMeta(text: string): { key: string; label: string; order: number } {
  for (let i = 0; i < SECTION_ORDER.length; i++) {
    if (SECTION_ORDER[i].pattern.test(text)) {
      return { key: SECTION_ORDER[i].key, label: SECTION_ORDER[i].label, order: i };
    }
  }
  return { key: 'other', label: 'دورات ومجموعات أخرى', order: SECTION_ORDER.length };
}

/**
 * ترتيب ذكي للمجموعات داخل كل صف: الأرقام أولاً (1، 2، 3...) ثم B1 ثم A1.
 */
function getGroupSortRank(name: string): { bucket: number; num: number; raw: string } {
  const s = String(name || '').trim();
  if (/\bA\s*1\b|عربي/i.test(s)) return { bucket: 3, num: 1, raw: s };
  if (/\bA\s*(\d+)\b/i.test(s)) {
    const m = s.match(/\bA\s*(\d+)\b/i);
    return { bucket: 3, num: Number(m?.[1] || 99), raw: s };
  }
  if (/\bB\s*1\b|لغات/i.test(s)) return { bucket: 2, num: 1, raw: s };
  if (/\bB\s*(\d+)\b/i.test(s)) {
    const m = s.match(/\bB\s*(\d+)\b/i);
    return { bucket: 2, num: Number(m?.[1] || 99), raw: s };
  }
  const trailingNum = s.match(/[-–_\s]+(\d+)\s*$/);
  if (trailingNum) return { bucket: 1, num: Number(trailingNum[1]), raw: s };
  return { bucket: 1, num: 999, raw: s };
}

export function buildStructuredGroupOptgroups(
  groups: Group[],
  courses: Course[] = []
): GroupOptSection[] {
  const map = new Map<string, GroupOptSection>();
  const courseById = new Map<string, Course>();
  courses.forEach((c) => courseById.set(c.id, c));

  groups.forEach((g) => {
    const crs = g.courseId ? courseById.get(g.courseId) : undefined;
    const hint = `${g.name || ''} ${(g as any).grade || ''} ${(g as any).gradeLabel || ''} ${crs?.name || ''} ${(crs as any)?.title || ''} ${crs?.grade || ''}`;
    const meta = detectGroupSectionMeta(hint);
    let section = map.get(meta.key);
    if (!section) {
      section = { key: meta.key, label: meta.label, order: meta.order, groups: [] };
      map.set(meta.key, section);
    }
    section.groups.push(g);
  });

  const sections = Array.from(map.values()).sort((a, b) => a.order - b.order);
  sections.forEach((sec) => {
    sec.groups.sort((a, b) => {
      const ra = getGroupSortRank(a.name || '');
      const rb = getGroupSortRank(b.name || '');
      if (ra.bucket !== rb.bucket) return ra.bucket - rb.bucket;
      if (ra.num !== rb.num) return ra.num - rb.num;
      return ra.raw.localeCompare(rb.raw, 'ar');
    });
  });

  return sections;
}

/**
 * يتحقق مما إذا كانت المجموعة أو العنوان ينتمي لمسار اللغة العربية (مثل A1 أو عربي).
 */
export function isArabicTrackGroup(text?: string | null): boolean {
  if (!text) return false;
  return /(\bA\s*1\b|\bA\s*2\b|-A1\b|_A1\b|عربي|مسار\s*عربي|حكومي)/i.test(String(text));
}

export function getGradeShortCode(gradeKey?: string | null): string {
  switch (String(gradeKey || '').toLowerCase()) {
    case 'grade4':
      return 'ICT 4';
    case 'grade5':
      return 'ICT 5';
    case 'grade6':
      return 'ICT 6';
    case 'prep1':
      return 'ICT P1';
    case 'prep2':
      return 'ICT P2';
    case 'prep3':
      return 'ICT P3';
    case 'sec1':
      return 'ICT S1';
    case 'sec2':
      return 'ICT S2';
    case 'sec3':
      return 'ICT S3';
    default:
      return String(gradeKey || 'ICT').toUpperCase();
  }
}
