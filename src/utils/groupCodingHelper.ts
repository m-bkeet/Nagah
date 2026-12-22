/**
 * Shared smart coding helpers for Nagah MS courses & groups.
 * Matches existing center naming/coding conventions:
 *  - Program: ICT (مادة الكمبيوتر)
 *  - Languages Courses: ICT4, ICT5, ICT6, ICT-P1, ICT-P2, ICT-P3, ICT-S1, ICT-S2, ICT-S3
 *  - Arabic Curriculum Courses: ICT4-A, ICT5-A, ICT6-A, ICT-P1-A, ICT-P2-A, ICT-P3-A, ICT-S1-A...
 *  - Groups:
 *      Branch 1 (النجاح): "<COURSE_KEY> - <N>"  | Code: "<COURSE_KEY>-<N>"  (e.g. ICT4 - 4 | ICT4-4)
 *      Branch 2 (بدر):    "<COURSE_KEY> - B<N>" | Code: "<COURSE_KEY>-B<N>" (e.g. ICT4 - B2 | ICT4-B2)
 */

export type CurriculumTrack = 'languages' | 'arabic';

export function resolveShortCourseKey(course: { name?: string; code?: string; grade?: string }, track?: CurriculumTrack): string {
  const rawName = String(course?.name || '').trim();
  const rawCode = String(course?.code || '').trim().toUpperCase();

  // Prefer short ICT family identifier from course.name when course.code is generic CRS-xxx
  let baseKey = '';
  if (/^ICT/i.test(rawName)) {
    baseKey = rawName.toUpperCase().replace(/\s+/g, '');
  } else if (rawCode && !/^CRS-\d+$/i.test(rawCode)) {
    baseKey = rawCode.replace(/\s+/g, '');
  } else {
    const grade = String(course?.grade || rawName || '');
    if (/رابع|4/.test(grade)) baseKey = 'ICT4';
    else if (/خامس|5/.test(grade)) baseKey = 'ICT5';
    else if (/سادس|6/.test(grade)) baseKey = 'ICT6';
    else if (/أول.*إعدادي|اول.*اعدادي|p1/i.test(grade)) baseKey = 'ICT-P1';
    else if (/ثان.*إعدادي|تان.*اعدادي|p2/i.test(grade)) baseKey = 'ICT-P2';
    else if (/ثالث.*إعدادي|تالت.*اعدادي|p3/i.test(grade)) baseKey = 'ICT-P3';
    else if (/أول.*ثانوي|اول.*ثانوي|s1/i.test(grade)) baseKey = 'ICT-S1';
    else if (/ثان.*ثانوي|تان.*ثانوي|s2/i.test(grade)) baseKey = 'ICT-S2';
    else if (/ثالث.*ثانوي|تالت.*ثانوي|s3/i.test(grade)) baseKey = 'ICT-S3';
    else baseKey = rawCode || rawName.slice(0, 8).toUpperCase().replace(/\s+/g, '') || 'ICT';
  }

  // Strip trailing -A if switching to languages, or ensure -A suffix for arabic curriculum
  const cleanWithoutArabicSuffix = baseKey.replace(/-A$/i, '');
  if (track === 'arabic') {
    return `${cleanWithoutArabicSuffix}-A`;
  }
  return track === 'languages' ? cleanWithoutArabicSuffix : baseKey;
}

export function resolveBranchGroupPrefix(branch?: { id?: string; name?: string; code?: string } | null): string {
  const bId = String(branch?.id || '').toLowerCase();
  const bName = String(branch?.name || '');
  const bCode = String(branch?.code || '').trim().toUpperCase();

  // Branch 1 (النجاح) uses plain numbering (1, 2, 3...)
  // Branch 2 (بدر) uses B prefix (B1, B2, B3...) matching existing "ICT4 - B1", "ICT5 - B1"
  if (bId === 'branch-2' || bId.includes('badr') || bName.includes('بدر')) {
    return 'B';
  }
  if (bId === 'branch-1' || bId.includes('najah') || bName.includes('النجاح')) {
    return '';
  }
  if (bCode && bCode !== 'MAIN' && bCode !== 'B1' && !bCode.includes('1')) {
    return bCode.replace(/[^A-Z0-9]/g, '').slice(0, 2);
  }
  return '';
}

export function computeNextGroupIdentity(params: {
  course: { id: string; name?: string; code?: string; grade?: string; track?: string };
  branch?: { id?: string; name?: string; code?: string } | null;
  existingGroups: Array<{ id?: string; courseId?: string; branchId?: string; name?: string; code?: string }>;
  track?: CurriculumTrack;
}): {
  courseKey: string;
  groupNumber: number;
  groupName: string;
  groupCode: string;
  branchPrefix: string;
} {
  const effectiveTrack: CurriculumTrack | undefined =
    params.track || (params.course.track === 'arabic' || /-A$/i.test(String(params.course.name || '')) ? 'arabic' : undefined);
  const courseKey = resolveShortCourseKey(params.course, effectiveTrack);
  const branchPrefix = resolveBranchGroupPrefix(params.branch);
  const targetBranchId = params.branch?.id || '';

  // Count existing groups in same course & branch AND scan highest trailing number to avoid collisions
  const sameCourseBranchGroups = (params.existingGroups || []).filter((g) => {
    const sameCourse = g.courseId === params.course.id;
    const sameBranch = !targetBranchId || g.branchId === targetBranchId;
    return sameCourse && sameBranch;
  });

  let maxNum = 0;
  const allNamesAndCodes = new Set(
    (params.existingGroups || []).flatMap((g) => [
      String(g.name || '').trim().toUpperCase(),
      String(g.code || '').trim().toUpperCase()
    ])
  );

  for (const g of sameCourseBranchGroups) {
    const mName = String(g.name || '').match(/(\d+)\s*$/);
    const mCode = String(g.code || '').match(/(\d+)\s*$/);
    if (mName) maxNum = Math.max(maxNum, Number(mName[1]) || 0);
    if (mCode) maxNum = Math.max(maxNum, Number(mCode[1]) || 0);
  }

  let groupNumber = Math.max(sameCourseBranchGroups.length + 1, maxNum + 1);
  let suffix = `${branchPrefix}${groupNumber}`;
  let groupName = `${courseKey} - ${suffix}`;
  let groupCode = `${courseKey}-${suffix}`;

  while (
    allNamesAndCodes.has(groupName.toUpperCase()) ||
    allNamesAndCodes.has(groupCode.toUpperCase())
  ) {
    groupNumber += 1;
    suffix = `${branchPrefix}${groupNumber}`;
    groupName = `${courseKey} - ${suffix}`;
    groupCode = `${courseKey}-${suffix}`;
  }

  return {
    courseKey,
    groupNumber,
    groupName,
    groupCode,
    branchPrefix
  };
}
