import express, { Request, Response } from 'express';
import { db, hashPassword } from '../db';
import {
  TraineeRepo,
  CourseRepo,
  GroupRepo,
  TrainerRepo,
  AttendanceRepo,
  ExamRepo,
  PaymentRepo,
  SettingRepo
} from '../data/index.ts';
import { syncAttendanceDeltaToFirestore, allocateNextTraineeCode } from '../firestoreStorage';
import {
  signSessionToken,
  isTraineeOwnedByTrainer,
  isGroupOwnedByTrainer,
  requirePortalOrStaff,
  sanitizeTraineeDTO
} from '../securityMiddleware';
import { resolvePaymentNextDueDate } from '../utils/monthDueDate';

export interface TrainerPortalRouterDeps {
  portalAuthRateLimiter: express.RequestHandler;
  stripTrainerSecrets: (trainer: any) => any;
  ensureDefaultPortalMessages: (data: any) => void;
  awardTraineePoints: (
    studentIdentifier: string,
    pointsToAdd: number,
    reason: string,
    meta?: {
      addedByUserId?: string;
      addedByUserName?: string;
      ruleId?: string;
      action?: string;
    }
  ) => Promise<any>;
  syncCourseToGroups: (courseId: string, courseData: any) => Promise<void>;
}

function normalizeTrainerDigits(v: string): string {
  return String(v || '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[\s\-+]/g, '')
    .trim();
}

function buildTrainerFeeSnapshot(trainee: any, allCourses: any[]) {
  const course = (allCourses || []).find(
    (c: any) => c.id === trainee.courseId || (trainee.courseName && c.name === trainee.courseName)
  );
  const feeAmount = Number(trainee.feeAmount || course?.price || course?.feeAmount || 200);
  const discountAmount = Number(trainee.discountAmount || 0);
  const isExempt = Boolean(trainee.isExempt);
  const netAmount = isExempt ? 0 : Math.max(0, Number(trainee.netAmount ?? (feeAmount - discountAmount)));
  const paidAmount = Number(trainee.paidAmount || 0);
  const remainingAmount = isExempt ? 0 : Math.max(0, Number(trainee.remainingAmount ?? (netAmount - paidAmount)));
  return {
    feeAmount,
    discountAmount,
    netAmount,
    paidAmount,
    remainingAmount,
    isExempt,
    paidMonths: Array.isArray(trainee.paidMonths) ? trainee.paidMonths : [],
    lastPaymentDate: trainee.lastPaymentDate || '',
    lastReceiptNumber: trainee.lastReceiptNumber || '',
    nextPaymentDueDate: trainee.nextPaymentDueDate || ''
  };
}

function isPaymentCollectedByTrainer(p: any, trainerId: string): boolean {
  if (!p || !trainerId) return false;
  if (p.status === 'rejected') return false;
  return (
    p.collectedByTrainerId === trainerId ||
    p.receivedByUserId === trainerId ||
    (p.collectedVia === 'trainer_portal' && p.trainerId === trainerId)
  );
}

export function createTrainerPortalRouter(deps: TrainerPortalRouterDeps): express.Router {
  const router = express.Router();
  const {
    portalAuthRateLimiter,
    stripTrainerSecrets,
    ensureDefaultPortalMessages,
    awardTraineePoints,
    syncCourseToGroups
  } = deps;

  // Trainer Portal Login Endpoint (Rate-limited + First-Login Phone Auth + Hashed Password)
  router.post('/trainer-portal/login', portalAuthRateLimiter, async (req: Request, res: Response) => {
    try {
      const { identifier, phoneOrCode, password } = req.body;
      const rawInput = (identifier || phoneOrCode || '').trim();
      const input = rawInput.toLowerCase();
      const normalizedInputDigits = normalizeTrainerDigits(rawInput);
      if (!input) {
        return res.status(400).json({ success: false, error: 'يرجى إدخال رقم الهاتف أو الكود أو البريد الإلكتروني للمدرب' });
      }

      const trainers = await TrainerRepo.getAll();
      const trainer = trainers.find(t => {
        const p = (t.phone || '').trim().toLowerCase();
        const pNorm = normalizeTrainerDigits(t.phone || '');
        const e = (t.email || '').trim().toLowerCase();
        const c = (t.id || '').trim().toLowerCase();
        const tc = (t.code || '').trim().toLowerCase();
        return p === input || (normalizedInputDigits && pNorm === normalizedInputDigits) || e === input || c === input || tc === input;
      });

      if (!trainer) {
        return res.status(404).json({ success: false, error: 'بيانات الدخول غير صحيحة أو المدرب غير مسجل بالنظام' });
      }

      const storedHash = (trainer as any).portalPasswordHash ? String((trainer as any).portalPasswordHash).trim() : '';
      const legacyPlain = trainer.portalPassword ? String(trainer.portalPassword).trim() : '';
      const hasConfiguredPassword = Boolean(storedHash || legacyPlain);
      const pwdInput = String(password || '').trim();

      let mustChangePassword = false;

      if (hasConfiguredPassword) {
        if (!pwdInput) {
          return res.status(401).json({
            success: false,
            requiresPassword: true,
            error: 'يرجى إدخال كلمة المرور الخاصة بك للدخول إلى بوابة المدرب.'
          });
        }
        const matchesHash = storedHash && hashPassword(pwdInput) === storedHash;
        const matchesLegacy = legacyPlain && pwdInput === legacyPlain;
        if (!matchesHash && !matchesLegacy) {
          return res.status(401).json({
            success: false,
            requiresPassword: true,
            error: 'كلمة السر غير صحيحة. يرجى التأكد من الرقم السري أو التواصل مع الإدارة لإعادة تعيينه.'
          });
        }
        // Seamless migration from legacy plaintext to SHA-256 hash
        if (!storedHash && matchesLegacy) {
          await TrainerRepo.update(trainer.id, {
            portalPasswordHash: hashPassword(pwdInput),
            portalPassword: ''
          } as any).catch(() => {});
        }
      } else {
        // First-time login: registered phone number is required as initial passcode
        const trainerPhoneDigits = normalizeTrainerDigits(trainer.phone || '');
        const pwdDigits = normalizeTrainerDigits(pwdInput);
        if (!pwdInput || !trainerPhoneDigits || pwdDigits !== trainerPhoneDigits) {
          return res.status(401).json({
            success: false,
            isFirstTimeLogin: true,
            requiresPassword: true,
            error: 'لتسجيل الدخول لأول مرة، يرجى كتابة رقم هاتفك المسجل في خانة كلمة المرور، وسيُطلب منك تعيين كلمة سر جديدة فوراً.'
          });
        }
        mustChangePassword = true;
      }

      const trainerToken = signSessionToken({
        id: trainer.id,
        username: trainer.code || trainer.phone || trainer.id,
        role: 'trainer',
        branchId: (trainer as any).branchId || 'all',
        trainerId: trainer.id,
        fullName: trainer.name || 'مدرب معتمد'
      });

      res.json({
        success: true,
        token: trainerToken,
        mustChangePassword,
        trainer: { ...stripTrainerSecrets(trainer), mustChangePassword }
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Change / Set Trainer Portal Password (Mandatory on First Login)
  router.post('/trainer-portal/change-password', requirePortalOrStaff('trainer', req => req.body?.trainerId), async (req: Request, res: Response) => {
    try {
      const { trainerId, currentPassword, newPassword } = req.body;
      if (!trainerId) {
        return res.status(400).json({ success: false, error: 'معرف المدرب مطلوب' });
      }
      const newPwd = String(newPassword || '').trim();
      if (newPwd.length < 4) {
        return res.status(400).json({ success: false, error: 'يجب أن تتكون كلمة المرور الجديدة من 4 أحرف أو أرقام على الأقل' });
      }

      const trainer = await TrainerRepo.getById(trainerId);
      if (!trainer) {
        return res.status(404).json({ success: false, error: 'المدرب غير موجود' });
      }

      const storedHash = (trainer as any).portalPasswordHash ? String((trainer as any).portalPasswordHash).trim() : '';
      const legacyPlain = trainer.portalPassword ? String(trainer.portalPassword).trim() : '';
      const hasConfiguredPassword = Boolean(storedHash || legacyPlain);
      const curPwd = String(currentPassword || '').trim();

      if (hasConfiguredPassword) {
        const okHash = storedHash && hashPassword(curPwd) === storedHash;
        const okLegacy = legacyPlain && curPwd === legacyPlain;
        if (!okHash && !okLegacy) {
          return res.status(401).json({ success: false, error: 'كلمة المرور الحالية غير صحيحة' });
        }
      } else {
        // First-time change: verify phone number OR accept active first-login session while rejecting keeping phone as new password
        const phoneDigits = normalizeTrainerDigits(trainer.phone || '');
        if (curPwd && phoneDigits && normalizeTrainerDigits(curPwd) !== phoneDigits) {
          return res.status(401).json({ success: false, error: 'كلمة المرور المبدئية يجب أن تطابق رقم الهاتف المسجل' });
        }
        if (phoneDigits && normalizeTrainerDigits(newPwd) === phoneDigits) {
          return res.status(400).json({ success: false, error: 'لا يمكن استخدام رقم الهاتف ككلمة مرور دائمة. يرجى اختيار كلمة سر جديدة خاصة بك.' });
        }
      }

      const updated = await TrainerRepo.update(trainerId, {
        portalPasswordHash: hashPassword(newPwd),
        portalPassword: '',
        passwordChangedAt: new Date().toISOString()
      } as any);

      const safeUpdated = { ...stripTrainerSecrets(updated || trainer), hasPassword: true, mustChangePassword: false };
      res.json({
        success: true,
        hasPassword: true,
        mustChangePassword: false,
        trainer: safeUpdated,
        message: 'تم تعيين كلمة المرور الجديدة وتأمين حسابك بنجاح 🔐'
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Trainer Portal Data Fetch Endpoint (IDOR + Strict Per-Trainer Isolation)
  router.get('/trainer-portal/data/:trainerId', requirePortalOrStaff('trainer', req => req.params.trainerId), async (req: Request, res: Response) => {
    try {
      const { trainerId } = req.params;
      const trainers = await TrainerRepo.getAll();
      const trainer = trainers.find(t =>
        t.id === trainerId ||
        (t.phone && t.phone.trim() === trainerId.trim()) ||
        (t.email && t.email.trim().toLowerCase() === trainerId.trim().toLowerCase())
      );

      if (!trainer) {
        return res.status(404).json({ success: false, error: 'المدرب غير موجود بالنظام' });
      }

      const [allGroups, allCourses, allTrainees, allAttendance, allExams, allPayments, settingsObj] = await Promise.all([
        GroupRepo.getAll().catch(() => []),
        CourseRepo.getAll().catch(() => []),
        TraineeRepo.getAll().catch(() => []),
        AttendanceRepo.getAll().catch(() => []),
        ExamRepo.getAll().catch(() => []),
        PaymentRepo.getAll().catch(() => []),
        SettingRepo.get().catch(() => ({}))
      ]);

      // Groups belonging strictly to this trainer
      const trainerGroups = allGroups.filter(g => isGroupOwnedByTrainer(trainer.id, g));
      const trainerGroupIds = new Set(trainerGroups.map(g => g.id));

      // Courses for these groups or directly assigned to trainer
      const trainerCourseIds = new Set([
        ...trainerGroups.map(g => g.courseId),
        ...allCourses.filter(c => c.trainerId === trainer.id).map(c => c.id)
      ]);
      const trainerCourses = allCourses.filter(c => trainerCourseIds.has(c.id));

      // Strict Isolation: ONLY trainees assigned to this trainer or inside trainer's groups (unless reassigned elsewhere)
      const trainerTrainees = allTrainees.filter(t => isTraineeOwnedByTrainer(trainer.id, t, allGroups));
      const trainerTraineeIds = new Set(trainerTrainees.map(t => t.id));
      const trainerTraineeCodes = new Set(trainerTrainees.map(t => (t.code || '').trim().toLowerCase()).filter(Boolean));

      // Attendance records for trainer's groups OR trainer's direct trainees
      const trainerAttendance = allAttendance.filter(a =>
        (a.groupId && trainerGroupIds.has(a.groupId)) ||
        trainerTraineeIds.has(a.traineeId) ||
        trainerTraineeIds.has((a as any).studentId)
      );

      // Exams for trainer or trainer's courses
      const trainerExams = allExams.filter(e => e.trainerId === trainer.id || trainerCourseIds.has(e.courseId));

      // Exam results strictly for trainer's trainees
      const allExamResults = db.getData().examResults || [];
      const trainerExamResults = allExamResults.filter((er: any) =>
        trainerTraineeIds.has(er.traineeId) ||
        (er.traineeCode && trainerTraineeCodes.has(String(er.traineeCode).trim().toLowerCase()))
      );

      // Homework submissions strictly for trainer's trainees or groups (NEVER fallback to all students)
      const allHW = db.getData().homeworkSubmissions || [];
      const trainerHomeworks = allHW.filter((h: any) =>
        (h.traineeId && trainerTraineeIds.has(h.traineeId)) ||
        (h.studentId && trainerTraineeIds.has(h.studentId)) ||
        (h.traineeCode && trainerTraineeCodes.has(String(h.traineeCode).trim().toLowerCase())) ||
        (h.studentCode && trainerTraineeCodes.has(String(h.studentCode).trim().toLowerCase())) ||
        (h.groupId && trainerGroupIds.has(h.groupId))
      );

      // Messages strictly for trainer's trainees or directed to this trainer
      ensureDefaultPortalMessages(db.getData());
      const allMsgs = db.getData().portalMessages || [];
      const trainerMessages = allMsgs.filter((m: any) =>
        (m.traineeId && trainerTraineeIds.has(m.traineeId)) ||
        (m.traineeCode && trainerTraineeCodes.has(String(m.traineeCode).trim().toLowerCase())) ||
        m.recipientId === trainer.id
      );

      const safeSettings: any = { ...(settingsObj || {}) };
      delete safeSettings.adminPasscode;
      delete safeSettings.trainerPasscode;
      delete safeSettings.vercelApiToken;
      delete safeSettings.serviceAccountJson;

      const safeTrainer = stripTrainerSecrets(trainer);
      const trainerCollectedPayments = (allPayments || [])
        .filter((p: any) => isPaymentCollectedByTrainer(p, trainer.id))
        .sort((a: any, b: any) =>
          String(b.createdAt || b.date || '').localeCompare(String(a.createdAt || a.date || ''))
        );

      res.json({
        success: true,
        trainer: { ...safeTrainer, mustChangePassword: !safeTrainer.hasPassword },
        groups: trainerGroups,
        courses: trainerCourses,
        trainees: trainerTrainees.map(t => ({
          ...sanitizeTraineeDTO(t, 'trainer'),
          ...buildTrainerFeeSnapshot(t, allCourses)
        })),
        attendance: trainerAttendance,
        homeworkSubmissions: trainerHomeworks,
        exams: trainerExams,
        examResults: trainerExamResults,
        portalMessages: trainerMessages,
        collectedPayments: trainerCollectedPayments,
        settlements: [],
        settings: safeSettings
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Isolated Student Academic Profile for Trainer (NO Financial / National ID Data)
  router.get('/trainer-portal/student-profile/:trainerId/:traineeId', requirePortalOrStaff('trainer', req => req.params.trainerId), async (req: Request, res: Response) => {
    try {
      const { trainerId, traineeId } = req.params;
      const allGroups = db.getData().groups || [];
      const trainee = await TraineeRepo.getById(traineeId);
      if (!trainee) {
        return res.status(404).json({ success: false, error: 'الطالب غير موجود' });
      }
      if (!isTraineeOwnedByTrainer(trainerId, trainee, allGroups)) {
        return res.status(403).json({ success: false, error: 'غير مصرح للمدرب بالاطلاع على ملف طالب غير ملحق به' });
      }

      const keys = new Set<string>();
      if (trainee.id) keys.add(String(trainee.id).trim().toLowerCase());
      if (trainee.code) keys.add(String(trainee.code).trim().toLowerCase());
      if ((trainee as any).studentCode) keys.add(String((trainee as any).studentCode).trim().toLowerCase());

      const matchRecord = (cand: any) => cand && keys.has(String(cand).trim().toLowerCase());

      const attendance = (db.getData().attendance || [])
        .filter((a: any) => matchRecord(a.traineeId) || matchRecord(a.studentId) || matchRecord(a.traineeCode))
        .sort((a: any, b: any) => String(b.date || '').localeCompare(String(a.date || '')));

      const activePoints = (db.getData().pointTransactions || [])
        .filter((pt: any) => matchRecord(pt.traineeId) || matchRecord(pt.studentId) || matchRecord(pt.traineeCode));
      const archivedPoints = db.getArchivedPointTransactions(
        (pt: any) => matchRecord(pt.traineeId) || matchRecord(pt.studentId) || matchRecord(pt.traineeCode)
      );
      const pointsMap = new Map<string, any>();
      for (const pt of [...activePoints, ...archivedPoints]) {
        if (pt && pt.id && !pointsMap.has(pt.id)) pointsMap.set(pt.id, pt);
      }
      const points = Array.from(pointsMap.values())
        .sort((a: any, b: any) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

      const allExams = db.getData().exams || [];
      const examTitleMap = new Map(allExams.map((e: any) => [e.id, e.title]));
      const exams = (db.getData().examResults || [])
        .filter((er: any) => matchRecord(er.traineeId) || matchRecord(er.studentId) || matchRecord(er.traineeCode))
        .map((er: any) => ({
          ...er,
          examTitle: er.examTitle || examTitleMap.get(er.examId) || 'اختبار تدريبي'
        }))
        .sort((a: any, b: any) => new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime());

      const homeworks = (db.getData().homeworkSubmissions || [])
        .filter((h: any) => matchRecord(h.traineeId) || matchRecord(h.studentId) || matchRecord(h.traineeCode) || matchRecord(h.studentCode))
        .sort((a: any, b: any) => new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime());

      const certificates = (db.getData().certificates || [])
        .filter((c: any) => matchRecord(c.traineeId) || matchRecord(c.studentId) || matchRecord(c.traineeCode) || matchRecord(c.studentCode));

      const badges = (db.getData().badges || [])
        .filter((b: any) => matchRecord(b.traineeId) || matchRecord(b.studentId) || matchRecord(b.traineeCode));

      res.json({
        success: true,
        trainee: sanitizeTraineeDTO(trainee, 'trainer'),
        attendance,
        points,
        exams,
        homeworks,
        certificates,
        badges
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Trainer-scoped Group Metadata Update (Room, WhatsApp, Notes ONLY)
  router.post('/trainer-portal/update-group-info', requirePortalOrStaff('trainer', req => req.body?.trainerId), async (req: Request, res: Response) => {
    try {
      const { trainerId, groupId, roomName, hallName, whatsappGroupLink, notes } = req.body;
      if (!trainerId || !groupId) {
        return res.status(400).json({ success: false, error: 'معرف المدرب والمجموعة مطلوبان' });
      }
      const group = await GroupRepo.getById(groupId);
      if (!group) {
        return res.status(404).json({ success: false, error: 'المجموعة غير موجودة' });
      }
      if (!isGroupOwnedByTrainer(trainerId, group, db.getData().courses)) {
        return res.status(403).json({ success: false, error: 'غير مصرح للمدرب بتعديل مجموعة لا تتبع له' });
      }
      const updates: any = {};
      if (roomName !== undefined) updates.roomName = String(roomName).trim();
      if (hallName !== undefined) updates.hallName = String(hallName).trim();
      if (whatsappGroupLink !== undefined) updates.whatsappGroupLink = String(whatsappGroupLink).trim();
      if (notes !== undefined) updates.notes = String(notes).trim();

      const updated = await GroupRepo.update(groupId, updates);
      res.json({ success: true, group: updated });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Trainer-scoped Student Transfer (Between Trainer's Own Groups ONLY)
  router.post('/trainer-portal/transfer-student', requirePortalOrStaff('trainer', req => req.body?.trainerId), async (req: Request, res: Response) => {
    try {
      const { trainerId, traineeId, targetGroupId, reason } = req.body;
      if (!trainerId || !traineeId || !targetGroupId) {
        return res.status(400).json({ success: false, error: 'بيانات نقل الطالب غير مكتملة' });
      }
      const allGroups = db.getData().groups || [];
      const trainee = await TraineeRepo.getById(traineeId);
      if (!trainee) {
        return res.status(404).json({ success: false, error: 'الطالب غير موجود' });
      }
      if (!isTraineeOwnedByTrainer(trainerId, trainee, allGroups)) {
        return res.status(403).json({ success: false, error: 'غير مصرح بنقل طالب لا يتبع لك' });
      }
      const targetGroup = await GroupRepo.getById(targetGroupId);
      if (!targetGroup || !isGroupOwnedByTrainer(trainerId, targetGroup, db.getData().courses)) {
        return res.status(403).json({ success: false, error: 'المجموعة المستهدفة لا تتبع للمدرب الحالي' });
      }
      const transferTag = `[تم النقل بواسطة المدرب إلى ${targetGroup.name}${reason ? ` (${reason})` : ''} بتاريخ ${new Date().toLocaleDateString('ar-EG')}]`;
      const updated = await TraineeRepo.update(traineeId, {
        groupId: targetGroup.id,
        groupName: targetGroup.name,
        notes: trainee.notes ? `${trainee.notes} ${transferTag}` : transferTag
      });
      res.json({ success: true, trainee: sanitizeTraineeDTO(updated, 'trainer') });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Trainer-scoped Course Ministry Link Update
  router.post('/trainer-portal/update-course-ministry-url', requirePortalOrStaff('trainer', req => req.body?.trainerId), async (req: Request, res: Response) => {
    try {
      const { trainerId, courseId, ministryAssessmentUrl } = req.body;
      if (!trainerId || !courseId) {
        return res.status(400).json({ success: false, error: 'معرف المدرب والدورة مطلوبان' });
      }
      const course = await CourseRepo.getById(courseId);
      if (!course) {
        return res.status(404).json({ success: false, error: 'الدورة غير موجودة' });
      }
      const trainerGroups = (db.getData().groups || []).filter(g => isGroupOwnedByTrainer(trainerId, g));
      const teachesCourse = course.trainerId === trainerId || trainerGroups.some(g => g.courseId === courseId);
      if (!teachesCourse) {
        return res.status(403).json({ success: false, error: 'غير مصرح للمدرب بتعديل دورة غير مسندة له' });
      }
      const updated = await CourseRepo.update(courseId, {
        ministryAssessmentUrl: String(ministryAssessmentUrl || '').trim()
      });
      await syncCourseToGroups(courseId, updated);
      res.json({ success: true, course: updated });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Update Trainer Credentials & Password (IDOR Protected)
  router.post('/trainer-portal/update-credentials', requirePortalOrStaff('trainer', req => req.body?.trainerId), async (req: Request, res: Response) => {
    try {
      const { trainerId, name, phone, email, portalPassword } = req.body;
      if (!trainerId) {
        return res.status(400).json({ success: false, error: 'معرف المدرب مطلوب' });
      }
      const trainer = await TrainerRepo.getById(trainerId);
      if (!trainer) {
        return res.status(404).json({ success: false, error: 'المدرب غير موجود' });
      }
      const updates: Partial<any> = {};
      if (name) updates.name = name;
      if (phone) updates.phone = phone;
      if (email !== undefined) updates.email = email;
      if (portalPassword && String(portalPassword).trim() !== '') {
        updates.portalPasswordHash = hashPassword(String(portalPassword).trim());
        updates.portalPassword = '';
        updates.passwordChangedAt = new Date().toISOString();
      }

      const updated = await TrainerRepo.update(trainerId, updates);
      res.json({ success: true, trainer: stripTrainerSecrets(updated || { ...trainer, ...updates }) });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Record Group Attendance (IDOR + Ownership Protected)
  router.post('/trainer-portal/attendance', requirePortalOrStaff('trainer', req => req.body?.trainerId), async (req: Request, res: Response) => {
    try {
      const { trainerId, groupId, date, records } = req.body;
      if (!groupId || !date || !Array.isArray(records)) {
        return res.status(400).json({ success: false, error: 'بيانات الحضور غير مكتملة' });
      }

      const data = db.getData();
      const targetGroup = (data.groups || []).find(g => g.id === groupId);
      if (trainerId && targetGroup && !isGroupOwnedByTrainer(trainerId, targetGroup, data.courses)) {
        return res.status(403).json({ success: false, error: 'غير مصرح بتسجيل حضور مجموعة أخرى' });
      }

      if (!Array.isArray(data.attendance)) data.attendance = [];
      const savedRecords: any[] = [];
      for (const rec of records) {
        const sid = rec.studentId || rec.traineeId;
        if (!sid) continue;
        const attId = `att-${groupId}-${sid}-${date}`;
        const entry = {
          id: attId,
          groupId,
          traineeId: sid,
          studentId: sid,
          date,
          status: rec.status,
          notes: rec.notes || '',
          recordedBy: trainerId || 'trainer',
          recordedAt: new Date().toISOString()
        };
        data.attendance = data.attendance.filter((a: any) => !(a.id === attId || (a.traineeId === sid && a.date === date)));
        data.attendance.unshift(entry as any);
        savedRecords.push(entry);
      }
      await db.saveLocalOnly();
      // Single compact batch delta sync (1 write for the whole group instead of N writes!)
      if (savedRecords.length > 0) {
        await syncAttendanceDeltaToFirestore(savedRecords).catch(() => {});
      }

      res.json({ success: true, count: savedRecords.length });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Review Homework Submission (IDOR + Ownership Protected)
  router.post('/trainer-portal/review-homework', requirePortalOrStaff('trainer', req => req.body?.trainerId), async (req: Request, res: Response) => {
    try {
      const { submissionId, trainerId, grade, trainerFeedback, pointsToAward, trainerNotes, stars } = req.body;
      const data = db.getData();
      if (!Array.isArray(data.homeworkSubmissions)) data.homeworkSubmissions = [];

      const sub = data.homeworkSubmissions.find((s: any) => s.id === submissionId);
      if (!sub) {
        return res.status(404).json({ success: false, error: 'تسليم الواجب غير موجود بالنظام' });
      }

      const trainee = (data.trainees || []).find((t: any) =>
        t.id === sub.traineeId ||
        t.id === sub.studentId ||
        (t.code && sub.traineeCode && String(t.code).trim() === String(sub.traineeCode).trim())
      );
      if (trainerId && trainee && !isTraineeOwnedByTrainer(trainerId, trainee, data.groups)) {
        return res.status(403).json({ success: false, error: 'غير مصرح بتقييم واجب طالب غير ملحق بك' });
      }

      if (grade !== undefined && grade !== null && grade !== '') {
        sub.grade = Number(grade);
        sub.percentage = Math.round((sub.grade / (sub.maxGrade || 100)) * 100);
      }
      if (trainerFeedback) sub.generalFeedback = trainerFeedback;
      if (trainerNotes) sub.trainerNotes = trainerNotes;
      if (stars !== undefined) sub.stars = Number(stars);
      sub.status = 'reviewed';
      sub.reviewedAt = new Date().toISOString();
      sub.reviewedByTrainerId = trainerId;

      // Auto-purge heavy base64 image data after review to keep database ultra-lightweight
      delete sub.imageBase64;
      delete sub.fileData;
      if (sub.attachmentUrl && sub.attachmentUrl.startsWith('data:image')) {
        sub.attachmentUrl = '';
        sub.isImageArchived = true;
      }

      if (pointsToAward && Number(pointsToAward) > 0) {
        const pts = Number(pointsToAward);
        sub.pointsAwarded = (sub.pointsAwarded || 0) + pts;
        const tid = sub.traineeId || sub.studentId || sub.traineeCode;
        if (tid) {
          await awardTraineePoints(tid, pts, `🌟 نقاط تميز إضافية معتمدة من المدرب للواجب: (${sub.taskTitle || 'الواجب المباشر'})`, {
            addedByUserId: trainerId || 'trainer',
            addedByUserName: 'المدرب المشرف'
          });
        }
      }

      if (!Array.isArray(data.notifications)) data.notifications = [];
      data.notifications.unshift({
        id: 'notif-tr-rev-' + Date.now(),
        type: 'system',
        title: `✨ تم مراجعة واجب المتدرب: ${sub.traineeName || sub.studentName || trainee?.fullName || 'طالب'}`,
        message: `قام المدرب بمراجعة واعتماد التقييم بدرجة ${sub.grade}/${sub.maxGrade || 100} وإضافة النقاط لسجله الأكاديمي.`,
        linkView: 'homeworks',
        createdAt: new Date().toISOString(),
        read: false,
        metadata: { traineeId: trainee?.id || sub.traineeId, submissionId: sub.id, grade: sub.grade }
      });

      await db.saveLocalOnly();
      await db.markCollectionsDirty(['homeworkSubmissions'], true);
      res.json({ success: true, submission: sub, message: 'تم حفظ اعتماد الواجب ورصد النقاط والتقارير بنجاح' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Upload Trainer Photo (IDOR Protected)
  router.post('/trainer-portal/upload-photo', requirePortalOrStaff('trainer', req => req.body?.trainerId), async (req: Request, res: Response) => {
    try {
      const { trainerId, photoUrl } = req.body;
      if (!trainerId || !photoUrl) {
        return res.status(400).json({ success: false, error: 'الصورة ومعرف المدرب مطلوبان' });
      }
      await TrainerRepo.update(trainerId, { photoUrl });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Add Student Assigned to Trainer & Existing Group (Auto-generates official student code)
  router.post('/trainer-portal/add-student', requirePortalOrStaff('trainer', req => req.body?.trainerId), async (req: Request, res: Response) => {
    try {
      const {
        trainerId,
        fullName,
        phone,
        parentPhone,
        groupId,
        grade,
        gender,
        notes
      } = req.body || {};

      if (!trainerId || !fullName || !String(fullName).trim() || !groupId) {
        return res.status(400).json({
          success: false,
          error: 'يرجى إدخال اسم الطالب بالكامل واختيار المجموعة المخصصة'
        });
      }

      const data = db.getData();
      const trainer = (data.trainers || []).find((t: any) => t.id === trainerId);
      if (!trainer) {
        return res.status(404).json({ success: false, error: 'بيانات المدرب غير موجودة' });
      }

      const targetGroup = (data.groups || []).find((g: any) => g.id === groupId);
      if (!targetGroup || !isGroupOwnedByTrainer(trainer.id, targetGroup, data.courses)) {
        return res.status(403).json({
          success: false,
          error: 'لا يمكنك إضافة طلاب إلا داخل المجموعات المخصصة لك فقط'
        });
      }

      const targetCourse = (data.courses || []).find((c: any) => c.id === targetGroup.courseId);
      const effectiveBranchId = targetGroup.branchId || targetCourse?.branchId || trainer.branchId || 'b1';

      const cleanPhone = phone ? normalizeTrainerDigits(String(phone)) : '';
      const cleanParentPhone = parentPhone ? normalizeTrainerDigits(String(parentPhone)) : '';
      const cleanName = String(fullName).trim();

      const duplicate = (data.trainees || []).find((t: any) =>
        t.groupId === targetGroup.id &&
        String(t.fullName || '').trim() === cleanName &&
        (!cleanPhone || normalizeTrainerDigits(String(t.phone || '')) === cleanPhone)
      );
      if (duplicate) {
        return res.status(409).json({
          success: false,
          error: `الطالب "${cleanName}" مسجل بالفعل في هذه المجموعة بكود (${duplicate.code || '-'})`
        });
      }

      let prefix = 'A';
      try {
        prefix = db.getPrefixForGradeOrCourse(
          targetCourse?.grade || grade || targetCourse?.name || targetGroup.name || ''
        );
      } catch {}
      prefix = (prefix || 'A').toUpperCase();

      const freedList = (data as any).freedTraineeCodes || [];
      const generatedCode = await allocateNextTraineeCode(
        prefix,
        data.trainees || [],
        targetGroup.id,
        freedList
      );

      if (Array.isArray((data as any).freedTraineeCodes)) {
        (data as any).freedTraineeCodes = (data as any).freedTraineeCodes.filter(
          (f: any) => f && f.code && String(f.code).toUpperCase() !== String(generatedCode).toUpperCase()
        );
      }

      const newId = 'trn-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);
      const nowIso = new Date().toISOString();
      const newTrainee: any = {
        id: newId,
        code: generatedCode,
        fullName: cleanName,
        name: cleanName,
        phone: cleanPhone || cleanParentPhone || '',
        parentPhone: cleanParentPhone || cleanPhone || '',
        branchId: effectiveBranchId,
        courseId: targetGroup.courseId || '',
        courseName: targetCourse?.name || '',
        groupId: targetGroup.id,
        groupName: targetGroup.name,
        trainerId: trainer.id,
        trainerName: trainer.name,
        addedByTrainerId: trainer.id,
        addedByTrainerName: trainer.name,
        grade: grade || targetGroup.grade || '',
        gender: gender || 'male',
        notes: notes ? String(notes).trim() : '',
        status: 'active',
        totalPoints: 0,
        points: 0,
        joinDate: nowIso.split('T')[0],
        registrationDate: nowIso.split('T')[0],
        createdAt: nowIso,
        updatedAt: nowIso
      };

      await TraineeRepo.create(newId, newTrainee);

      const existingIds = Array.isArray((targetGroup as any).traineeIds) ? [...(targetGroup as any).traineeIds] : [];
      if (!existingIds.includes(newId)) {
        existingIds.push(newId);
        await GroupRepo.update(targetGroup.id, { traineeIds: existingIds } as any);
      }

      if (!Array.isArray(data.notifications)) data.notifications = [];
      data.notifications.unshift({
        id: 'notif-tr-add-st-' + Date.now(),
        type: 'system',
        title: `👤 أضاف المدرب ${trainer.name} طالباً جديداً`,
        message: `تم تسجيل الطالب "${cleanName}" بكود (${generatedCode}) في مجموعة "${targetGroup.name}" وتثبيته ضمن طلاب المدرب.`,
        linkView: 'trainees',
        createdAt: nowIso,
        read: false,
        metadata: { traineeId: newId, traineeCode: generatedCode, groupId: targetGroup.id, trainerId: trainer.id }
      });

      await db.saveLocalOnly();
      await db.markCollectionsDirty(['trainees', 'groups'], true);

      res.json({
        success: true,
        trainee: sanitizeTraineeDTO(newTrainee, 'trainer'),
        code: generatedCode,
        message: `تم تسجيل الطالب "${cleanName}" وإصدار كوده (${generatedCode}) بنجاح!`
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Update Group Academic Calendar Overrides (Scoped strictly to Trainer's Assigned Groups)
  router.post('/trainer-portal/update-group-schedule', requirePortalOrStaff('trainer', req => req.body?.trainerId), async (req: Request, res: Response) => {
    try {
      const { trainerId, groupId, monthlyScheduleOverrides } = req.body || {};
      if (!trainerId || !groupId || !monthlyScheduleOverrides) {
        return res.status(400).json({ success: false, error: 'بيانات الجدول أو المجموعة غير مكتملة' });
      }
      const data = db.getData();
      const targetGroup = (data.groups || []).find((g: any) => g.id === groupId);
      if (!targetGroup || !isGroupOwnedByTrainer(trainerId, targetGroup, data.courses)) {
        return res.status(403).json({ success: false, error: 'غير مصرح لك بتعديل جدول هذه المجموعة' });
      }
      const updated = await GroupRepo.update(groupId, { monthlyScheduleOverrides });
      await db.saveLocalOnly();
      await db.markCollectionsDirty(['groups'], true);
      res.json({ success: true, group: updated });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Collect Subscription from Trainer's Own Student & Issue Official Receipt
  router.post(
    '/trainer-portal/collect-subscription',
    requirePortalOrStaff('trainer', req => req.body?.trainerId),
    async (req: Request, res: Response) => {
      try {
        const {
          trainerId,
          traineeId,
          amount,
          paymentMethod,
          targetMonth,
          notes,
          nextDueDate
        } = req.body || {};

        const payAmount = Number(amount);
        if (!trainerId || !traineeId || !Number.isFinite(payAmount) || payAmount <= 0) {
          return res.status(400).json({
            success: false,
            error: 'بيانات المدرب والطالب والمبلغ (أكبر من صفر) مطلوبة لتسجيل التحصيل'
          });
        }

        const data = db.getData();
        const trainer = await TrainerRepo.getById(trainerId);
        if (!trainer) {
          return res.status(404).json({ success: false, error: 'بيانات المدرب غير موجودة' });
        }

        const trainee = await TraineeRepo.getById(traineeId);
        if (!trainee) {
          return res.status(404).json({ success: false, error: 'بيانات الطالب غير موجودة' });
        }

        if (!isTraineeOwnedByTrainer(trainer.id, trainee, data.groups || [])) {
          return res.status(403).json({
            success: false,
            error: 'غير مصرح للمدرب بتحصيل اشتراك من طالب غير مسجل ضمن مجموعاته'
          });
        }

        const allowedMethods = ['cash', 'vodafone_cash', 'instapay', 'bank_transfer', 'visa'];
        const cleanMethod = allowedMethods.includes(String(paymentMethod || 'cash'))
          ? String(paymentMethod || 'cash')
          : 'cash';

        const group = trainee.groupId ? await GroupRepo.getById(trainee.groupId).catch(() => null) : null;
        const allCourses = await CourseRepo.getAll().catch(() => data.courses || []);
        const course = allCourses.find(
          (c: any) => c.id === (trainee.courseId || group?.courseId) || (trainee.courseName && c.name === trainee.courseName)
        );

        let receiptNumber = `TR${Date.now().toString().slice(-7)}`;
        try {
          const studentPayments = await PaymentRepo.getByTraineeId(trainee.id);
          const nextNum = studentPayments.length + 1;
          if (group?.code && trainee.code) {
            const cleanGroupCode = String(group.code).replace(/-/g, '');
            const cleanTraineeCode = String(trainee.code).replace(/-/g, '');
            receiptNumber = `REC${cleanGroupCode}${cleanTraineeCode}${nextNum}`;
          } else if (trainee.code) {
            const cleanTraineeCode = String(trainee.code).replace(/-/g, '');
            receiptNumber = `RECTR${cleanTraineeCode}${nextNum}`;
          }
        } catch {}

        const now = new Date();
        const currentDateStr = now.toISOString().split('T')[0];
        const currentTimeStr = now.toLocaleTimeString('ar-EG', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true
        });

        const defaultArabicMonth = now.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' });
        const currentTargetMonth = String(targetMonth || defaultArabicMonth).trim();
        const calculatedNextDueDate = resolvePaymentNextDueDate(
          currentTargetMonth,
          [currentTargetMonth],
          nextDueDate,
          now
        );

        const isStudentExempt = Boolean(trainee.isExempt);
        const currentFee = isStudentExempt ? 0 : Number(trainee.netAmount || trainee.feeAmount || course?.price || course?.feeAmount || payAmount);
        const newPaid = Number(trainee.paidAmount || 0) + payAmount;
        const newRemaining = isStudentExempt ? 0 : Math.max(0, currentFee - newPaid);

        const payment: any = {
          id: 'pay-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5),
          receiptNumber,
          date: currentDateStr,
          time: currentTimeStr,
          traineeId: trainee.id,
          traineeName: trainee.fullName,
          traineeCode: trainee.code,
          trainerId: trainer.id,
          trainerName: trainer.name,
          trainerCode: trainer.code,
          courseId: trainee.courseId || group?.courseId || '',
          courseName: course?.name || trainee.courseName || 'دورة تدريبية',
          branchId: trainee.branchId || group?.branchId || trainer.branchId || 'branch-1',
          groupName: group?.name || trainee.groupName || '',
          groupId: trainee.groupId || group?.id || '',
          amount: payAmount,
          paymentMethod: cleanMethod,
          receivedByUserId: trainer.id,
          receivedByUserName: `تحصيل المدرب: ${trainer.name}`,
          collectedVia: 'trainer_portal',
          collectedByTrainerId: trainer.id,
          collectedByTrainerName: trainer.name,
          targetMonth: currentTargetMonth,
          parentPhone: trainee.parentPhone || trainee.phone || '',
          traineePhone: trainee.phone || '',
          previousDebt: newRemaining,
          discountAmount: Number(trainee.discountAmount || 0),
          isExempt: isStudentExempt,
          nextDueDate: calculatedNextDueDate,
          paidMonths: [currentTargetMonth],
          notes: notes ? String(notes).trim() : `تحصيل اشتراك ${currentTargetMonth} عبر بوابة المدرب`,
          createdAt: now.toISOString(),
          status: 'approved',
          gdriveSyncStatus: 'synced'
        };

        await PaymentRepo.create(payment.id, payment);

        const existingMonths = Array.isArray(trainee.paidMonths) ? trainee.paidMonths : [];
        const updatedPaidMonths = Array.from(new Set([...existingMonths, currentTargetMonth]));
        const traineeUpdates: any = {
          paidAmount: newPaid,
          remainingAmount: newRemaining,
          nextPaymentDueDate: calculatedNextDueDate,
          lastPaymentDate: currentDateStr,
          lastReceiptNumber: receiptNumber,
          paidMonths: updatedPaidMonths
        };
        if (!trainee.feeAmount && course?.feeAmount) {
          traineeUpdates.feeAmount = Number(course.feeAmount);
        }

        const updatedTrainee = await TraineeRepo.update(trainee.id, traineeUpdates);

        if (!Array.isArray(data.notifications)) data.notifications = [];
        data.notifications.unshift({
          id: 'notif-tr-pay-' + Date.now(),
          type: 'system',
          title: `💰 تحصيل اشتراك جديد عبر بوابة المدرب (${trainer.name})`,
          message: `قام المدرب ${trainer.name} بتحصيل مبلغ ${payAmount} ج.م من الطالب "${trainee.fullName}" (${trainee.code || '-'}) عن ${currentTargetMonth} - إيصال رقم (${receiptNumber}).`,
          linkView: 'finance',
          createdAt: now.toISOString(),
          read: false,
          metadata: {
            paymentId: payment.id,
            receiptNumber,
            traineeId: trainee.id,
            trainerId: trainer.id,
            amount: payAmount
          }
        });

        await db.saveLocalOnly();

        db.logAudit({
          userId: trainer.id,
          userName: `المدرب: ${trainer.name}`,
          action: 'تحصيل اشتراك طالب وإصدار إيصال (بوابة المدرب)',
          entity: 'الخزينة',
          entityId: payment.id,
          branchId: payment.branchId,
          details: `حصل المدرب ${trainer.name} مبلغ ${payAmount} ج.م من الطالب ${trainee.fullName} (${trainee.code}) عن ${currentTargetMonth} بسند ${receiptNumber}`
        });

        res.json({
          success: true,
          payment,
          trainee: {
            ...sanitizeTraineeDTO(updatedTrainee || { ...trainee, ...traineeUpdates }, 'trainer'),
            ...buildTrainerFeeSnapshot(updatedTrainee || { ...trainee, ...traineeUpdates }, allCourses)
          },
          message: `تم تسجيل تحصيل ${payAmount} ج.م وإصدار الإيصال رقم (${receiptNumber}) بنجاح ✅`
        });
      } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
      }
    }
  );

  // Trainer Collection Report Endpoint (Today / Yesterday / Week / Month / Custom Date Range)
  router.get(
    '/trainer-portal/collections-report/:trainerId',
    requirePortalOrStaff('trainer', req => req.params.trainerId),
    async (req: Request, res: Response) => {
      try {
        const { trainerId } = req.params;
        const trainers = await TrainerRepo.getAll();
        const trainer = trainers.find(
          (t: any) => t.id === trainerId || (t.code && t.code.toLowerCase() === trainerId.toLowerCase())
        );
        if (!trainer) {
          return res.status(404).json({ success: false, error: 'المدرب غير موجود' });
        }

        const period = String(req.query.period || 'today');
        const groupId = String(req.query.groupId || 'all');
        const paymentMethod = String(req.query.paymentMethod || 'all');
        let fromDate = String(req.query.fromDate || '');
        let toDate = String(req.query.toDate || '');

        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];

        if (period === 'today') {
          fromDate = todayStr;
          toDate = todayStr;
        } else if (period === 'yesterday') {
          const y = new Date(today);
          y.setDate(y.getDate() - 1);
          fromDate = y.toISOString().split('T')[0];
          toDate = fromDate;
        } else if (period === 'week') {
          const w = new Date(today);
          w.setDate(w.getDate() - 6);
          fromDate = w.toISOString().split('T')[0];
          toDate = todayStr;
        } else if (period === 'month') {
          fromDate = todayStr.slice(0, 7) + '-01';
          toDate = todayStr;
        } else if (period === 'all') {
          fromDate = '';
          toDate = '';
        }

        const allPayments = await PaymentRepo.getAll().catch(() => []);
        let filtered = (allPayments || []).filter((p: any) => isPaymentCollectedByTrainer(p, trainer.id));

        if (fromDate) filtered = filtered.filter((p: any) => String(p.date || '') >= fromDate);
        if (toDate) filtered = filtered.filter((p: any) => String(p.date || '') <= toDate);
        if (groupId && groupId !== 'all') filtered = filtered.filter((p: any) => p.groupId === groupId);
        if (paymentMethod && paymentMethod !== 'all') {
          filtered = filtered.filter((p: any) => p.paymentMethod === paymentMethod);
        }

        filtered.sort((a: any, b: any) =>
          String(b.createdAt || b.date || '').localeCompare(String(a.createdAt || a.date || ''))
        );

        const byMethod: Record<string, number> = {
          cash: 0,
          vodafone_cash: 0,
          instapay: 0,
          bank_transfer: 0,
          visa: 0
        };
        const byGroupMap: Record<string, { groupName: string; count: number; total: number }> = {};
        let totalAmount = 0;

        for (const p of filtered) {
          const amt = Number(p.amount) || 0;
          totalAmount += amt;
          const m = p.paymentMethod || 'cash';
          byMethod[m] = (byMethod[m] || 0) + amt;
          const gKey = p.groupId || 'general';
          if (!byGroupMap[gKey]) {
            byGroupMap[gKey] = {
              groupName: p.groupName || 'تحصيلات عامة',
              count: 0,
              total: 0
            };
          }
          byGroupMap[gKey].count += 1;
          byGroupMap[gKey].total += amt;
        }

        res.json({
          success: true,
          trainerId: trainer.id,
          trainerName: trainer.name,
          period,
          dateRange: { fromDate, toDate },
          summary: {
            totalAmount,
            count: filtered.length,
            byMethod,
            byGroup: Object.values(byGroupMap)
          },
          payments: filtered
        });
      } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
      }
    }
  );

  return router;
}
