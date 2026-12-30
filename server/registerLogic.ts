import { Request, Response } from 'express';
import { CourseRepo, GroupRepo, TraineeRepo, BranchRepo, SettingRepo, TrainerRepo } from './data';
import { allocateNextTraineeCode } from './firestoreStorage';
import { Trainee, Course, Group, Trainer } from '../src/types';

export function resolveGradePrefix(gradeOrCourse?: string): string {
  if (!gradeOrCourse) return 'A';
  const clean = String(gradeOrCourse).trim();
  const lower = clean.toLowerCase();

  // 1. Preparatory Grades (Ø§Ù„Ù…Ø±Ø­Ù„Ø© Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ÙŠØ©) -> D, E, F
  if (clean.includes('Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') || clean.includes('Ø§Ø¹Ø¯Ø§Ø¯ÙŠ') || lower.includes('prep') || lower.includes('ict-p') || lower.includes('ictp') || lower.includes('p1') || lower.includes('p2') || lower.includes('p3')) {
    if (clean.includes('Ø£ÙˆÙ„') || clean.includes('Ø§ÙˆÙ„') || clean.includes('1') || lower.includes('p1')) return 'D';
    if (clean.includes('Ø«Ø§Ù†ÙŠ') || clean.includes('ØªØ§Ù†ÙŠ') || clean.includes('2') || lower.includes('p2')) return 'E';
    if (clean.includes('Ø«Ø§Ù„Ø«') || clean.includes('ØªØ§Ù„Øª') || clean.includes('3') || lower.includes('p3')) return 'F';
    return 'D';
  }

  // 2. Secondary Grades (Ø§Ù„Ù…Ø±Ø­Ù„Ø© Ø§Ù„Ø«Ø§Ù†ÙˆÙŠØ©) -> G, H, I
  if (clean.includes('Ø«Ø§Ù†ÙˆÙŠ') || lower.includes('sec') || lower.includes('ict-s') || lower.includes('icts') || lower.includes('s1') || lower.includes('s2') || lower.includes('s3')) {
    if (clean.includes('Ø£ÙˆÙ„') || clean.includes('Ø§ÙˆÙ„') || clean.includes('1') || lower.includes('s1') || lower.includes('sec1')) return 'G';
    if (clean.includes('Ø«Ø§Ù†ÙŠ') || clean.includes('ØªØ§Ù†ÙŠ') || clean.includes('2') || lower.includes('s2') || lower.includes('sec2')) return 'H';
    if (clean.includes('Ø«Ø§Ù„Ø«') || clean.includes('ØªØ§Ù„Øª') || clean.includes('3') || lower.includes('s3') || lower.includes('sec3')) return 'I';
    return 'G';
  }

  // 3. Primary Grades (Ø§Ù„Ù…Ø±Ø­Ù„Ø© Ø§Ù„Ø§Ø¨ØªØ¯Ø§Ø¦ÙŠØ©) -> A, B, C
  if (clean.includes('Ø±Ø§Ø¨Ø¹') || lower.includes('ict4') || clean === '4' || clean.includes('Ø§Ù„Ø±Ø§Ø¨Ø¹')) return 'A';
  if (clean.includes('Ø®Ø§Ù…Ø³') || lower.includes('ict5') || clean === '5' || clean.includes('Ø§Ù„Ø®Ø§Ù…Ø³')) return 'B';
  if (clean.includes('Ø³Ø§Ø¯Ø³') || lower.includes('ict6') || clean === '6' || clean.includes('Ø§Ù„Ø³Ø§Ø¯Ø³')) return 'C';

  return 'A';
}

export function matchCourseForRegistration(allCourses: Course[], grade: string, track: string): Course | null {
  const cleanGrade = (grade || '').trim();
  const isLanguages = track === 'Ù„ØºØ§Øª' || track?.toLowerCase().includes('lang');

  // 1. Grade 4 Primary
  if (cleanGrade.includes('Ø±Ø§Ø¨Ø¹') || cleanGrade.includes('4') || cleanGrade.includes('Ø§Ù„Ø±Ø§Ø¨Ø¹')) {
    const c = allCourses.find(c => {
      const n = (c.name || '').toLowerCase();
      const code = (c.code || '').toLowerCase();
      return n.includes('ict4') || code.includes('ict4') || (n.includes('Ø±Ø§Ø¨Ø¹') && !n.includes('Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') && !n.includes('Ø«Ø§Ù†ÙˆÙŠ'));
    });
    if (c) return c;
  }

  // 2. Grade 5 Primary
  if (cleanGrade.includes('Ø®Ø§Ù…Ø³') || cleanGrade.includes('5') || cleanGrade.includes('Ø§Ù„Ø®Ø§Ù…Ø³')) {
    const c = allCourses.find(c => {
      const n = (c.name || '').toLowerCase();
      const code = (c.code || '').toLowerCase();
      return n.includes('ict5') || code.includes('ict5') || (n.includes('Ø®Ø§Ù…Ø³') && !n.includes('Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') && !n.includes('Ø«Ø§Ù†ÙˆÙŠ'));
    });
    if (c) return c;
  }

  // 3. Grade 6 Primary
  if (cleanGrade.includes('Ø³Ø§Ø¯Ø³') || cleanGrade.includes('6') || cleanGrade.includes('Ø§Ù„Ø³Ø§Ø¯Ø³')) {
    const c = allCourses.find(c => {
      const n = (c.name || '').toLowerCase();
      const code = (c.code || '').toLowerCase();
      return n.includes('ict6') || code.includes('ict6') || (n.includes('Ø³Ø§Ø¯Ø³') && !n.includes('Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') && !n.includes('Ø«Ø§Ù†ÙˆÙŠ'));
    });
    if (c) return c;
  }

  // 4. Prep 1
  if (cleanGrade.includes('Ø£ÙˆÙ„ Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') || cleanGrade.includes('Ø§ÙˆÙ„ Ø§Ø¹Ø¯Ø§Ø¯ÙŠ') || cleanGrade.includes('1 Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') || cleanGrade.includes('Ø§Ù„Ø£ÙˆÙ„ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ')) {
    if (isLanguages) {
      const langCourse = allCourses.find(c => (c.name && c.name.includes('Ø§Ù„Ø£ÙˆÙ„ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') && c.name.includes('Ù„ØºØ§Øª')) || (c.code && (c.code.toLowerCase().includes('p1-l') || c.code.toLowerCase().includes('p1_l'))));
      if (langCourse) return langCourse;
    }
    const c = allCourses.find(c => {
      const n = (c.name || '').toLowerCase();
      const code = (c.code || '').toLowerCase();
      return n.includes('ict-p1') || code.includes('ict-p1') || (n.includes('Ø£ÙˆÙ„ Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') || n.includes('Ø§Ù„Ø£ÙˆÙ„ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') || n.includes('Ø§ÙˆÙ„ Ø§Ø¹Ø¯Ø§Ø¯ÙŠ'));
    });
    if (c) return c;
  }

  // 5. Prep 2
  if (cleanGrade.includes('Ø«Ø§Ù†ÙŠ Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') || cleanGrade.includes('ØªØ§Ù†ÙŠ Ø§Ø¹Ø¯Ø§Ø¯ÙŠ') || cleanGrade.includes('2 Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') || cleanGrade.includes('Ø§Ù„Ø«Ø§Ù†ÙŠ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ')) {
    if (isLanguages) {
      const langCourse = allCourses.find(c => (c.name && c.name.includes('Ø§Ù„Ø«Ø§Ù†ÙŠ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') && c.name.includes('Ù„ØºØ§Øª')) || (c.code && (c.code.toLowerCase().includes('p2-l') || c.code.toLowerCase().includes('p2_l'))));
      if (langCourse) return langCourse;
    }
    const c = allCourses.find(c => {
      const n = (c.name || '').toLowerCase();
      const code = (c.code || '').toLowerCase();
      return n.includes('ict-p2') || code.includes('ict-p2') || (n.includes('Ø«Ø§Ù†ÙŠ Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') || n.includes('Ø§Ù„Ø«Ø§Ù†ÙŠ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') || n.includes('ØªØ§Ù†ÙŠ Ø§Ø¹Ø¯Ø§Ø¯ÙŠ'));
    });
    if (c) return c;
  }

  // 6. Prep 3
  if (cleanGrade.includes('Ø«Ø§Ù„Ø« Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') || cleanGrade.includes('ØªØ§Ù„Øª Ø§Ø¹Ø¯Ø§Ø¯ÙŠ') || cleanGrade.includes('3 Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') || cleanGrade.includes('Ø§Ù„Ø«Ø§Ù„Ø« Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ')) {
    if (isLanguages) {
      const langCourse = allCourses.find(c => (c.name && c.name.includes('Ø§Ù„Ø«Ø§Ù„Ø« Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') && c.name.includes('Ù„ØºØ§Øª')) || (c.code && (c.code.toLowerCase().includes('p3-l') || c.code.toLowerCase().includes('p3_l'))));
      if (langCourse) return langCourse;
    }
    const c = allCourses.find(c => {
      const n = (c.name || '').toLowerCase();
      const code = (c.code || '').toLowerCase();
      return n.includes('ict-p3') || code.includes('ict-p3') || (n.includes('Ø«Ø§Ù„Ø« Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') || n.includes('Ø§Ù„Ø«Ø§Ù„Ø« Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ÙŠ') || n.includes('ØªØ§Ù„Øª Ø§Ø¹Ø¯Ø§Ø¯ÙŠ'));
    });
    if (c) return c;
  }

  // 7. Sec 1
  if (cleanGrade.includes('Ø£ÙˆÙ„ Ø«Ø§Ù†ÙˆÙŠ') || cleanGrade.includes('Ø§ÙˆÙ„ Ø«Ø§Ù†ÙˆÙŠ') || cleanGrade.includes('1 Ø«Ø§Ù†ÙˆÙŠ') || cleanGrade.includes('Ø§Ù„Ø£ÙˆÙ„ Ø§Ù„Ø«Ø§Ù†ÙˆÙŠ')) {
    const c = allCourses.find(c => {
      const n = (c.name || '').toLowerCase();
      const code = (c.code || '').toLowerCase();
      return n.includes('ict-s1') || code.includes('ict-s1') || n.includes('Ø£ÙˆÙ„ Ø«Ø§Ù†ÙˆÙŠ') || n.includes('Ø§Ù„Ø£ÙˆÙ„ Ø§Ù„Ø«Ø§Ù†ÙˆÙŠ');
    });
    if (c) return c;
  }

  // 8. Sec 2
  if (cleanGrade.includes('Ø«Ø§Ù†ÙŠ Ø«Ø§Ù†ÙˆÙŠ') || cleanGrade.includes('ØªØ§Ù†ÙŠ Ø«Ø§Ù†ÙˆÙŠ') || cleanGrade.includes('2 Ø«Ø§Ù†ÙˆÙŠ') || cleanGrade.includes('Ø§Ù„Ø«Ø§Ù†ÙŠ Ø§Ù„Ø«Ø§Ù†ÙˆÙŠ')) {
    const c = allCourses.find(c => {
      const n = (c.name || '').toLowerCase();
      const code = (c.code || '').toLowerCase();
      return n.includes('ict-s2') || code.includes('ict-s2') || n.includes('Ø«Ø§Ù†ÙŠ Ø«Ø§Ù†ÙˆÙŠ') || n.includes('Ø§Ù„Ø«Ø§Ù†ÙŠ Ø§Ù„Ø«Ø§Ù†ÙˆÙŠ');
    });
    if (c) return c;
  }

  // 9. Sec 3
  if (cleanGrade.includes('Ø«Ø§Ù„Ø« Ø«Ø§Ù†ÙˆÙŠ') || cleanGrade.includes('ØªØ§Ù„Øª Ø«Ø§Ù†ÙˆÙŠ') || cleanGrade.includes('3 Ø«Ø§Ù†ÙˆÙŠ') || cleanGrade.includes('Ø§Ù„Ø«Ø§Ù„Ø« Ø§Ù„Ø«Ø§Ù†ÙˆÙŠ')) {
    const c = allCourses.find(c => {
      const n = (c.name || '').toLowerCase();
      const code = (c.code || '').toLowerCase();
      return n.includes('ict-s3') || code.includes('ict-s3') || n.includes('Ø«Ø§Ù„Ø« Ø«Ø§Ù†ÙˆÙŠ') || n.includes('Ø§Ù„Ø«Ø§Ù„Ø« Ø§Ù„Ø«Ø§Ù†ÙˆÙŠ');
    });
    if (c) return c;
  }

  // Fallback: match by course name containing grade name or exact match
  return allCourses.find(c => c.name === cleanGrade || cleanGrade.includes(c.name)) || null;
}

export function normalizeArabicFull(str: string): string {
  if (!str) return '';
  let s = str.trim().toLowerCase();
  s = s.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
  s = s.replace(/[Ø£Ø¥Ø¢Ù±]/g, 'Ø§');
  s = s.replace(/Ø©/g, 'Ù‡');
  s = s.replace(/Ù‰/g, 'ÙŠ');
  s = s.replace(/[Ø¤Ø¦]/g, 'Ø¡');
  s = s.replace(/Ø¹Ø¨Ø¯\s+/g, 'Ø¹Ø¨Ø¯');
  s = s.replace(/Ø§Ø¨Ùˆ\s+/g, 'Ø§Ø¨Ùˆ');
  s = s.replace(/[\s\-_.]+/g, ' ');
  return s.trim();
}

export async function handlePublicRegister(req: Request, res: Response) {
  try {
    const settings = await SettingRepo.get();
    if (settings.allowOnlineRegistration === false) {
      return res.status(403).json({
        success: false,
        registrationClosed: true,
        error: 'Ø¹Ø°Ø±Ø§Ù‹ØŒ Ø¨Ø§Ø¨ Ø§Ù„ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø®Ø§Ø±Ø¬ÙŠ Ù…ØºÙ„Ù‚ Ø­Ø§Ù„ÙŠØ§Ù‹ Ù„Ø§ÙƒØªÙ…Ø§Ù„ Ø§Ù„Ø¹Ø¯Ø¯ Ø§Ù„Ù…Ø·Ù„ÙˆØ¨ Ø£Ùˆ Ø¨Ù‚Ø±Ø§Ø± Ø¥Ø¯Ø§Ø±ÙŠ. ÙŠÙ…ÙƒÙ†Ùƒ Ø§Ù„ØªÙˆØ§ØµÙ„ Ø§Ù„Ù…Ø¨Ø§Ø´Ø± Ù…Ø¹ Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø±ÙƒØ² Ø¹Ø¨Ø± Ø§Ù„ÙˆØ§ØªØ³Ø§Ø¨.'
      });
    }

    const data = req.body;
    if (!data.fullName || (!data.phone && !data.parentPhone)) {
      return res.status(400).json({ success: false, error: 'Ø§Ø³Ù… Ø§Ù„Ø·Ø§Ù„Ø¨ ÙˆØ±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ Ø­Ù‚ÙˆÙ„ Ø¥Ø¬Ø¨Ø§Ø±ÙŠØ©' });
    }

    const cleanFullName = String(data.fullName).trim();
    const cleanPhone = String(data.phone || '').trim();
    const cleanParentPhone = String(data.parentPhone || '').trim();
    const phoneDigits = cleanPhone.replace(/\D/g, '').slice(-10);
    const parentPhoneDigits = cleanParentPhone.replace(/\D/g, '').slice(-10);
    const branchId = data.branchId || 'branch-1';
    const grade = String(data.grade || data.customGrade || 'Ø§Ù„ØµÙ Ø§Ù„Ø±Ø§Ø¨Ø¹ Ø§Ù„Ø§Ø¨ØªØ¯Ø§Ø¦ÙŠ').trim();
    const track = String(data.track || 'Ø¹Ø±Ø¨ÙŠ').trim();

    const normInputName = normalizeArabicFull(cleanFullName);

    // Fetch all records for duplicate check
    const allTrainees = await TraineeRepo.getAll();
    const allCourses = await CourseRepo.getAll();
    const allGroups = await GroupRepo.getAll();
    const allBranches = await BranchRepo.getAll();

    // Sibling-safe and distinct student duplicate check:
    // SIBLINGS share the same parent phone number! They must NOT be blocked!
    // A duplicate ONLY exists if:
    // 1) Exact National ID match (if provided and valid >= 10 digits)
    // OR 2) Exact matching full name (at least 3 words) AND matching student/parent phone number
    const cleanNationalId = String(data.nationalId || '').trim();
    const existingTrainee = allTrainees.find(t => {
      const tPhoneDigits = String(t.phone || '').replace(/\D/g, '').slice(-10);
      const tParentPhoneDigits = String(t.parentPhone || '').replace(/\D/g, '').slice(-10);
      const normExistingName = normalizeArabicFull(t.fullName || '');

      // Check National ID if available (at least 10 digits)
      if (cleanNationalId && cleanNationalId.length >= 10 && t.nationalId && String(t.nationalId).trim() === cleanNationalId) {
        return true;
      }

      const sameName = normInputName && normExistingName && normInputName === normExistingName;
      if (!sameName) return false;

      const samePhone = (phoneDigits && phoneDigits.length >= 8 && (phoneDigits === tPhoneDigits || phoneDigits === tParentPhoneDigits)) ||
                        (parentPhoneDigits && parentPhoneDigits.length >= 8 && (parentPhoneDigits === tPhoneDigits || parentPhoneDigits === tParentPhoneDigits));

      // Must match BOTH full name AND phone number to be considered the same registered student
      return Boolean(sameName && samePhone);
    });

    if (existingTrainee) {
      const existingCourse = allCourses.find(c => c.id === existingTrainee.courseId);
      const existingGroup = allGroups.find(g => g.id === existingTrainee.groupId);
      const existingBranch = allBranches.find(b => b.id === existingTrainee.branchId);

      return res.json({
        success: true,
        alreadyRegistered: true,
        message: 'ØªÙ… Ø§Ù„ØªØ³Ø¬ÙŠÙ„ Ù…Ù† Ù‚Ø¨Ù„! Ø£Ù‡Ù„Ø§Ù‹ Ø¨Ùƒ Ù…Ø¬Ø¯Ø¯Ø§Ù‹ ÙÙŠ Ù…Ø±ÙƒØ² Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª.',
        traineeCode: existingTrainee.code,
        traineeName: existingTrainee.fullName,
        grade: existingTrainee.grade || grade,
        groupName: existingGroup?.name || 'Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø§Ù„Ø£Ø³Ø§Ø³ÙŠØ©',
        courseName: existingCourse?.name || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©',
        branchName: existingBranch?.name || 'Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ',
        phone: existingTrainee.phone,
        parentPhone: existingTrainee.parentPhone,
        parentName: existingTrainee.parentName,
        photoUrl: existingTrainee.photoUrl
      });
    }

    // Match or create course
    let targetCourse: Course | null = null;
    if (data.courseId) {
      targetCourse = allCourses.find(c => c.id === data.courseId) || null;
    }

    if (!targetCourse) {
      targetCourse = matchCourseForRegistration(allCourses, grade, track);
    }

    // If still no course, create a new tailored course
    if (!targetCourse) {
      const prefix = resolveGradePrefix(grade);
      const generatedCode = `CRS-${prefix}-${Date.now().toString().slice(-4)}`;
      const newCourse: Course = {
        id: 'crs-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
        name: `${grade}${track === 'Ù„ØºØ§Øª' ? ' (Ù„ØºØ§Øª)' : ''}`,
        code: generatedCode,
        branchId: branchId,
        category: 'Ø§Ù„Ù…Ø¯Ø§Ø±Ø³',
        hoursCount: 24,
        lecturesCount: 12,
        feeAmount: branchId === 'branch-2' ? 250 : 200,
        price: branchId === 'branch-2' ? 250 : 200,
        status: 'active'
      };
      await CourseRepo.create(newCourse.id, newCourse);
      targetCourse = newCourse;
    }

    // Match or create Group strictly in the selected branch for this target course
    const groupsInBranch = allGroups.filter(g => g.courseId === targetCourse!.id && g.branchId === branchId);
    let targetGroup: Group | null = null;

    for (const g of groupsInBranch) {
      const enrolledCount = allTrainees.filter(t => t.groupId === g.id).length;
      if (enrolledCount < (g.maxCapacity || g.maxStudents || 30)) {
        targetGroup = g;
        break;
      }
    }

    if (!targetGroup) {
      // Create new group in the selected branch for this course
      const groupNum = groupsInBranch.length + 1;
      const isBranch2 = branchId === 'branch-2';
      const groupName = `${targetCourse.name} - ${isBranch2 ? 'B' : ''}${groupNum}`;
      
      const newGroup: Group = {
        id: 'grp-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
        name: groupName,
        courseId: targetCourse.id,
        branchId: branchId,
        maxStudents: 25,
        maxCapacity: 25,
        status: 'active',
        days: ['Ø§Ù„Ø¬Ù…Ø¹Ø©'],
        timeSlot: '04:00 Ù… - 06:00 Ù…'
      };
      await GroupRepo.create(newGroup.id, newGroup);
      targetGroup = newGroup;
    }

    // Generate accurate, persistent, cloud-synchronized code (preventing any duplicate across Cloud serverless containers)
    const expectedPrefix = resolveGradePrefix(grade || targetCourse.name);
    const pfx = expectedPrefix.toUpperCase();
    const newCode = await allocateNextTraineeCode(pfx, allTrainees);

    const branchObj = allBranches.find(b => b.id === branchId);
    const branchName = branchObj ? branchObj.name : branchId;

    const newTrainee: Trainee = {
      id: 'trainee-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      code: newCode,
      fullName: cleanFullName,
      phone: cleanPhone,
      parentPhone: data.parentPhone ? String(data.parentPhone).trim() : cleanPhone,
      parentName: data.parentName ? String(data.parentName).trim() : '',
      nationalId: data.nationalId ? String(data.nationalId).trim() : '',
      grade: grade,
      branchId: branchId,
      courseId: targetCourse.id,
      courseIds: [targetCourse.id],
      groupId: targetGroup.id,
      trainerId: targetGroup.trainerId || targetCourse.trainerId || '',
      gender: data.gender || 'male',
      registrationDate: new Date().toISOString().split('T')[0],
      status: 'active',
      feeAmount: targetCourse.feeAmount || targetCourse.price || 500,
      discountAmount: 0,
      netAmount: targetCourse.feeAmount || targetCourse.price || 500,
      paidAmount: 0,
      remainingAmount: targetCourse.feeAmount || targetCourse.price || 500,
      totalPoints: 0,
      points: 0,
      photoUrl: data.photoUrl || '',
      referralSource: data.source ? String(data.source).trim().slice(0, 60) : undefined,
      notes: `[Ø·Ø§Ù„Ø¨ Ø­Ù‚ÙŠÙ‚ÙŠ - ØªØ³Ø¬ÙŠÙ„ Ø°Ø§ØªÙŠ Ø¹Ø¨Ø± Ø§Ù„Ø±Ø§Ø¨Ø· Ø§Ù„Ø®Ø§Ø±Ø¬ÙŠ${data.source ? ` | Ø§Ù„Ù…ØµØ¯Ø±: ${String(data.source).trim().slice(0, 40)}` : ''}] - Ø§Ù„ØµÙ: (${grade}) - Ø§Ù„Ù…Ø³Ø§Ø±: (${track})`
    } as any;

    await TraineeRepo.create(newTrainee.id, newTrainee);

    return res.json({
      success: true,
      traineeCode: newCode,
      traineeName: newTrainee.fullName,
      groupName: targetGroup.name,
      courseName: targetCourse.name,
      branchName: branchName
    });
  } catch (err: any) {
    console.error('Registration error:', err);
    res.status(500).json({ success: false, error: err.message || 'Internal Server Error' });
  }
}

export async function handlePublicTrainerRegister(req: Request, res: Response) {
  try {
    const settings = await SettingRepo.get();
    if (settings.allowOnlineRegistration === false) {
      return res.status(403).json({
        success: false,
        registrationClosed: true,
        error: 'Ø¹Ø°Ø±Ø§Ù‹ØŒ Ø¨Ø§Ø¨ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ù…Ø¯Ø±Ø¨ÙŠÙ† Ù…ØºÙ„Ù‚ Ø­Ø§Ù„ÙŠØ§Ù‹ Ø¨Ù‚Ø±Ø§Ø± Ø¥Ø¯Ø§Ø±ÙŠ. ÙŠØ±Ø¬Ù‰ Ø§Ù„ØªÙˆØ§ØµÙ„ Ù…Ø¹ Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø±ÙƒØ².'
      });
    }

    const { name, phone, email, branchId, specialty, percentage, notes } = req.body;
    if (!name || !phone || !branchId || !specialty) {
      return res.status(400).json({ success: false, error: 'Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø­Ù‚ÙˆÙ„ Ø§Ù„Ø£Ø³Ø§Ø³ÙŠØ© Ù…Ø·Ù„ÙˆØ¨Ø©' });
    }

    const allTrainers = await TrainerRepo.getAll();
    const cleanPhone = String(phone).trim();
    const existing = allTrainers.find(t => t.phone && t.phone.replace(/\D/g, '').slice(-10) === cleanPhone.replace(/\D/g, '').slice(-10));
    
    if (existing) {
      return res.json({
        success: true,
        alreadyRegistered: true,
        message: 'Ø£Ù‡Ù„Ø§Ù‹ Ø¨Ùƒ! Ø±Ù‚Ù… Ù‡Ø§ØªÙÙƒ Ù…Ø³Ø¬Ù„ Ø¨Ø§Ù„ÙØ¹Ù„ ÙƒÙ…Ø¯Ø±Ø¨ Ù„Ø¯ÙŠÙ†Ø§ ÙÙŠ Ø§Ù„Ù†Ø¸Ø§Ù….',
        trainer: existing
      });
    }

    const code = `TR-${Date.now().toString().slice(-4)}`;
    const newTrainer: Trainer = {
      id: 'trainer-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      code,
      name: String(name).trim(),
      phone: cleanPhone,
      email: email ? String(email).trim() : '',
      branchId: branchId || 'branch-1',
      specialty: String(specialty).trim(),
      percentage: Number(percentage) || 50,
      centerPercentage: 100 - (Number(percentage) || 50),
      notes: notes ? String(notes).trim() : '[ØªØ³Ø¬ÙŠÙ„ Ù…Ø¯Ø±Ø¨ Ø®Ø§Ø±Ø¬ÙŠ Ø¹Ø¨Ø± Ø§Ù„Ø±Ø§Ø¨Ø· Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ]',
      status: 'active'
    };

    await TrainerRepo.create(newTrainer.id, newTrainer);

    return res.json({
      success: true,
      message: 'ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…Ø¯Ø±Ø¨ Ø¨Ù†Ø¬Ø§Ø­!',
      trainer: newTrainer
    });
  } catch (err: any) {
    console.error('Trainer Registration error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Ø®Ø·Ø£ ÙÙŠ Ø§Ù„Ø³ÙŠØ±ÙØ± Ø£Ø«Ù†Ø§Ø¡ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ù…Ø¯Ø±Ø¨' });
  }
}

