/**
 * Shared fail-closed broadcast target scoping utility.
 * Used by both server (`server/labWs.ts`, `server/routes.ts`) and client views
 * (`StudentKioskView`, `PublicStudentPortalView`) so exams, live challenges,
 * assignments, and classroom broadcasts ONLY reach their intended group,
 * course, grade level, or specific students.
 */

export type BroadcastDeliveryChannel = 'all' | 'lab' | 'online';

export function normalizeBroadcastDeliveryChannel(raw?: unknown): BroadcastDeliveryChannel {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'lab' || val === 'lab_local' || val === 'lan' || val === 'local') return 'lab';
  if (val === 'online' || val === 'remote_online' || val === 'home' || val === 'remote') return 'online';
  if (val === 'all' || val === 'both') return 'all';
  return 'all';
}

export interface BroadcastTargetScope {
  groupId?: string;
  groupName?: string;
  targetGroupIds?: string[];
  courseId?: string;
  courseName?: string;
  gradeKey?: string;
  gradeLabel?: string;
  gradeLevel?: string;
  targetStudentIds?: string[];
  mode?: string;
  title?: string;
  broadcastToAllLab?: boolean;
  allowUnassignedLab?: boolean;
  deliveryChannel?: BroadcastDeliveryChannel | 'lab_local' | 'remote_online' | 'both' | string;
}

export interface StudentBroadcastScope {
  traineeId?: string;
  studentCode?: string;
  studentName?: string;
  groupId?: string;
  groupName?: string;
  courseId?: string;
  gradeKey?: string;
  isLabLan?: boolean;
  networkScope?: 'lab_lan' | 'home_online';
  portalSource?: 'lab_kiosk' | 'exam_portal' | 'student_portal' | string;
}

export function normalizeBroadcastText(raw?: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ');
}

export function normalizeBroadcastGradeKey(raw?: string): string {
  const s = normalizeBroadcastText(raw);
  if (!s) return '';
  if (/(الصف الرابع|سنه رابعه|الرابع الابتدائي|رابعه ابتدائي|\bgrade\s*4\b|\bprimary\s*4\b|\bg4\b|\bp4\b|\b4th\b)/i.test(s)) return 'grade4';
  if (/(الصف الخامس|سنه خامسه|الخامس الابتدائي|خامسه ابتدائي|\bgrade\s*5\b|\bprimary\s*5\b|\bg5\b|\bp5\b|\b5th\b)/i.test(s)) return 'grade5';
  if (/(الصف السادس|سنه سادسه|السادس الابتدائي|سادسه ابتدائي|\bgrade\s*6\b|\bprimary\s*6\b|\bg6\b|\bp6\b|\b6th\b)/i.test(s)) return 'grade6';
  if (/(اولي اعدادي|الاول الاعدادي|الصف الاول الاعدادي|\bprep\s*1\b|\b1st\s*prep\b)/i.test(s)) return 'prep1';
  if (/(تانيه اعدادي|ثانيه اعدادي|الثاني الاعدادي|الصف الثاني الاعدادي|\bprep\s*2\b|\b2nd\s*prep\b)/i.test(s)) return 'prep2';
  if (/(تالته اعدادي|ثالثه اعدادي|الثالث الاعدادي|الصف الثالث الاعدادي|\bprep\s*3\b|\b3rd\s*prep\b)/i.test(s)) return 'prep3';
  if (/(اولي ثانوي|الاول الثانوي|الصف الاول الثانوي|\bsec\s*1\b|\b1st\s*sec\b)/i.test(s)) return 'sec1';
  if (/(تانيه ثانوي|ثانيه ثانوي|الثاني الثانوي|الصف الثاني الثانوي|\bsec\s*2\b|\b2nd\s*sec\b)/i.test(s)) return 'sec2';
  if (/(تالته ثانوي|ثالثه ثانوي|الثالث الثانوي|الصف الثالث الثانوي|\bsec\s*3\b|\b3rd\s*sec\b)/i.test(s)) return 'sec3';
  if (/(\bpython\b|بايثون)/i.test(s)) return 'python';
  if (/(\bscratch\b|سكراتش)/i.test(s)) return 'scratch';
  if (/(\brobotics\b|روبوت)/i.test(s)) return 'robotics';
  return '';
}

function cleanStringArray(arr: unknown): string[] {
  if (!Array.isArray(arr)) return [];
  return arr.map((v) => String(v || '').trim()).filter(Boolean);
}

/**
 * Returns true if the broadcast specifies ANY target restriction
 * (specific students, groups, course, or grade).
 */
export function hasBroadcastTargetScope(target: BroadcastTargetScope | null | undefined): boolean {
  if (!target || target.broadcastToAllLab) return false;
  const tStudentIds = cleanStringArray(target.targetStudentIds);
  if (tStudentIds.length > 0) return true;
  const tGroupIds = cleanStringArray(target.targetGroupIds);
  if (tGroupIds.length > 0) return true;
  if (String(target.groupId || '').trim()) return true;
  if (normalizeBroadcastText(target.groupName)) return true;
  if (String(target.courseId || '').trim()) return true;
  const tGradeKey =
    normalizeBroadcastGradeKey(target.gradeKey) ||
    normalizeBroadcastGradeKey(target.gradeLabel) ||
    normalizeBroadcastGradeKey(target.gradeLevel) ||
    normalizeBroadcastGradeKey(target.courseName);
  return Boolean(tGradeKey);
}

/**
 * Strict target matching with deliveryChannel (lab / online / all) and explicit classroom override.
 * - `deliveryChannel` is ALWAYS enforced first (even when `broadcastToAllLab` is true):
 *   - `'lab'` / `'lab_local'` delivers strictly to Center Lab LAN PCs (rejects home/online portal students).
 *   - `'online'` / `'remote_online'` delivers strictly to Home/Online portal students (rejects Lab LAN PCs).
 *   - `'all'` / `'both'` delivers to both Lab LAN and Online students.
 * - If `broadcastToAllLab` is true (after channel check passes), delivers immediately.
 * - Otherwise enforces specific student, group, course, or grade scope.
 */
export function doesBroadcastTargetMatchStudent(
  target: BroadcastTargetScope | null | undefined,
  student: StudentBroadcastScope | null | undefined
): boolean {
  if (!target) return false;

  // 0. Always enforce deliveryChannel first (lab vs online vs all)
  if (target.deliveryChannel) {
    const channel = normalizeBroadcastDeliveryChannel(target.deliveryChannel);
    const isHomeOnline =
      student?.networkScope === 'home_online' ||
      student?.isLabLan === false ||
      student?.portalSource === 'student_portal' ||
      student?.portalSource === 'exam_portal';
    const isLabLan =
      !isHomeOnline &&
      (student?.networkScope === 'lab_lan' ||
        student?.isLabLan === true ||
        student?.portalSource === 'lab_kiosk');

    if (channel === 'lab') {
      if (isHomeOnline) return false;
      if (student && student.isLabLan === false) return false;
    } else if (channel === 'online') {
      if (isLabLan) return false;
      if (student && student.isLabLan === true) return false;
    }
  }

  if (target.broadcastToAllLab) return true;

  const tStudentIds = cleanStringArray(target.targetStudentIds).map((v) => v.toUpperCase());
  const tGroupIds = cleanStringArray(target.targetGroupIds);
  const tGroupId = String(target.groupId || '').trim();
  const tGroupName = normalizeBroadcastText(target.groupName);
  const tCourseId = String(target.courseId || '').trim();
  const tGradeKey =
    normalizeBroadcastGradeKey(target.gradeKey) ||
    normalizeBroadcastGradeKey(target.gradeLabel) ||
    normalizeBroadcastGradeKey(target.gradeLevel) ||
    normalizeBroadcastGradeKey(target.courseName);

  // Global broadcast: allowed ONLY when NO explicit target scope is set
  if (
    tStudentIds.length === 0 &&
    tGroupIds.length === 0 &&
    !tGroupId &&
    !tGroupName &&
    !tCourseId &&
    !tGradeKey
  ) {
    return true;
  }

  // If a classroom broadcast allows unassigned lab PCs (e.g. guest/unlinked student sitting in the room)
  const studentHasNoScope =
    !student ||
    (!String(student.groupId || '').trim() &&
      !normalizeBroadcastText(student.groupName) &&
      !String(student.courseId || '').trim() &&
      !normalizeBroadcastGradeKey(student.gradeKey));
  if (target.allowUnassignedLab && tStudentIds.length === 0 && studentHasNoScope) {
    return true;
  }

  // Fail closed when target is scoped and student identity/scope is missing
  if (!student) return false;

  const sIdUpper = String(student.traineeId || '').trim().toUpperCase();
  const sCodeUpper = String(student.studentCode || '').trim().toUpperCase();
  const sGroupId = String(student.groupId || '').trim();
  const sGroupName = normalizeBroadcastText(student.groupName);
  const sCourseId = String(student.courseId || '').trim();
  const sGradeKey = normalizeBroadcastGradeKey(student.gradeKey);

  // 1. Specific student target list (e.g. makeup / single-student push)
  if (tStudentIds.length > 0) {
    if (!sIdUpper && !sCodeUpper) return false;
    return tStudentIds.some((t) => (sIdUpper && t === sIdUpper) || (sCodeUpper && t === sCodeUpper));
  }

  // 2. Multi-group target list (e.g. assignments)
  if (tGroupIds.length > 0) {
    if (!sGroupId) return false;
    return tGroupIds.includes(sGroupId);
  }

  // 3. Single specific group target
  if (tGroupId) {
    if (sGroupId) return sGroupId === tGroupId;
    if (tGroupName && sGroupName) return sGroupName === tGroupName;
    return false;
  }

  // 4. Group name target
  if (tGroupName) {
    if (!sGroupName) return false;
    return sGroupName === tGroupName;
  }

  // 5. Course target (with same-grade fallback when student's courseId is missing)
  if (tCourseId) {
    if (sCourseId) return sCourseId === tCourseId;
    if (tGradeKey && sGradeKey) return sGradeKey === tGradeKey;
    return false;
  }

  // 6. Grade target
  if (tGradeKey) {
    if (!sGradeKey) return false;
    return sGradeKey === tGradeKey;
  }

  return false;
}

/**
 * Helper to extract a normalized StudentBroadcastScope from a client-side trainee / portal student object.
 */
export function buildClientStudentScope(
  studentObj: any,
  fallbackCode?: string,
  extraMeta?: {
    isLabLan?: boolean;
    networkScope?: 'lab_lan' | 'home_online';
    portalSource?: 'lab_kiosk' | 'exam_portal' | 'student_portal' | string;
  }
): StudentBroadcastScope | null {
  if (!studentObj && !fallbackCode && !extraMeta) return null;
  const traineeId = String(studentObj?.id || '').trim() || undefined;
  const studentCode = String(studentObj?.code || studentObj?.studentCode || fallbackCode || '').trim() || undefined;
  const groupId = String(studentObj?.groupDetails?.id || studentObj?.groupId || '').trim() || undefined;
  const groupName = String(studentObj?.groupDetails?.name || studentObj?.groupName || '').trim() || undefined;
  const courseId = String(studentObj?.courseDetails?.id || studentObj?.groupDetails?.courseId || studentObj?.courseId || '').trim() || undefined;
  const gradeKey =
    normalizeBroadcastGradeKey(
      studentObj?.groupDetails?.gradeLevel ||
      studentObj?.grade ||
      studentObj?.gradeLevel ||
      studentObj?.groupDetails?.name ||
      studentObj?.groupName ||
      studentObj?.courseDetails?.name ||
      studentObj?.courseName ||
      ''
    ) || undefined;

  if (!traineeId && !studentCode && !groupId && !groupName && !courseId && !gradeKey && !extraMeta) {
    return null;
  }
  return {
    traineeId,
    studentCode,
    groupId,
    groupName,
    courseId,
    gradeKey,
    ...(extraMeta?.isLabLan !== undefined ? { isLabLan: extraMeta.isLabLan } : {}),
    ...(extraMeta?.networkScope ? { networkScope: extraMeta.networkScope } : {}),
    ...(extraMeta?.portalSource ? { portalSource: extraMeta.portalSource } : {})
  };
}

/**
 * Build a human-readable Arabic scope label for toasts/banners.
 */
export function formatBroadcastScopeLabel(target: {
  groupName?: string;
  courseName?: string;
  gradeLabel?: string;
}): string {
  if (target.groupName && String(target.groupName).trim()) {
    return `مجموعة "${String(target.groupName).trim()}"`;
  }
  if (target.gradeLabel && String(target.gradeLabel).trim()) {
    return String(target.gradeLabel).trim();
  }
  if (target.courseName && String(target.courseName).trim()) {
    return `دورة "${String(target.courseName).trim()}"`;
  }
  return 'المجموعة المحددة';
}
