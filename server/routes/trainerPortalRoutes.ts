import express, { Request, Response, NextFunction } from 'express';
import { db, hashPassword } from '../db';
import { recordPortalActivity } from '../portalActivityStore.ts';
import { broadcastLabEvent } from '../labWs.ts';
import { syncNotificationDeltaToFirestore } from '../firestoreStorage.ts';
import {
  TraineeRepo,
  CourseRepo,
  ProgramRepo,
  GroupRepo,
  TrainerRepo,
  AttendanceRepo,
  ExamRepo,
  PaymentRepo,
  SettingRepo,
  BranchRepo
} from '../data/index.ts';
import { computeNextGroupIdentity, resolveShortCourseKey, CurriculumTrack } from '../../src/utils/groupCodingHelper';
import { syncAttendanceDeltaToFirestore, allocateNextTraineeCode, saveMediaToFirestore, syncProfileDeltaToFirestore } from '../firestoreStorage';
import { extractBase64ToMediaDetailed } from '../mediaStorage';
import { broadcastLabEvent } from '../labWs';
import {
  signSessionToken,
  constantTimeEqual,
  isTraineeOwnedByTrainer,
  isGroupOwnedByTrainer,
  registerSubstituteLookup,
  getActiveSubstituteAssignmentsForTrainer,
  SubstituteAssignmentRecord,
  requirePortalOrStaff,
  sanitizeTraineeDTO,
  AuthenticatedRequest
} from '../securityMiddleware';
import {
  isTemporaryCodePattern,
  getTempAccessAccountByCode,
  verifyTemporaryAccessCode,
  listTestAccessAccounts,
  recordSandboxActivity
} from '../branchGatewayAndTestStore.ts';
import {
  resolvePaymentNextDueDate,
  getActiveBillingMonthKey,
  formatYearMonthNameServer,
  extractAllYearMonthKeys,
  computeTraineeMonthlyLedgerServer
} from '../utils/monthDueDate';
import {
  buildGroupSessionCountsByTrainer,
  computePaymentTrainerAllocation
} from '../../src/utils/trainerSplitUtils';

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
    .replace(/[Ù -Ù©]/g, (d) => String('Ù Ù¡Ù¢Ù£Ù¤Ù¥Ù¦Ù§Ù¨Ù©'.indexOf(d)))
    .replace(/[Û°-Û¹]/g, (d) => String('Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹'.indexOf(d)))
    .replace(/[\s\-+]/g, '')
    .trim();
}

function buildTrainerFeeSnapshot(
  trainee: any,
  allCourses: any[],
  allGroups: any[] = [],
  traineePayments?: any[] | null
) {
  const ledger = computeTraineeMonthlyLedgerServer(trainee, allCourses, allGroups, traineePayments, new Date());
  return {
    feeAmount: ledger.monthlyFee,
    discountAmount: ledger.discountAmount,
    netAmount: ledger.monthlyNet,
    paidAmount: ledger.totalApprovedPaid,
    remainingAmount: ledger.totalDue,
    isExempt: ledger.isExempt,
    paidMonths: ledger.paidMonthNames.length > 0 ? ledger.paidMonthNames : (Array.isArray(trainee.paidMonths) ? trainee.paidMonths : []),
    unpaidMonthKeys: ledger.unpaidMonthKeys,
    unpaidMonthNames: ledger.unpaidMonthNames,
    startBillingMonth: ledger.startMonthKey,
    lastPaymentDate: trainee.lastPaymentDate || '',
    lastReceiptNumber: trainee.lastReceiptNumber || '',
    nextPaymentDueDate: ledger.nextPaymentDueDate || trainee.nextPaymentDueDate || ''
  };
}

function isPaymentCollectedByTrainer(p: any, trainerId: string): boolean {
  if (!p || !trainerId) return false;
  if (p.status === 'rejected') return false;
  return (
    p.collectedByTrainerId === trainerId ||
    p.receivedByUserId === trainerId ||
    ((p.collectedVia === 'trainer_portal' || p.collectedVia === 'collector_portal') && p.trainerId === trainerId)
  );
}

/**
 * Blocks collector / finance-only accounts from accessing or modifying academic endpoints
 * (attendance, homework review, adding/transferring students, schedules, student academic profiles).
 */
function requireTrainerAcademic(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (req.user?.portalRole === 'collector') {
    return res.status(403).json({
      success: false,
      error: '403 Forbidden: Ù‡Ø°Ø§ Ø§Ù„Ø­Ø³Ø§Ø¨ Ù…Ø®ØµØµ Ù„Ù„ØªØ­ØµÙŠÙ„ ÙˆØ§Ù„ØªÙ‚Ø§Ø±ÙŠØ± Ø§Ù„Ù…Ø§Ù„ÙŠØ© ÙÙ‚Ø· ÙˆÙ„Ø§ ÙŠÙ…Ù„Ùƒ ØµÙ„Ø§Ø­ÙŠØ© Ø§Ù„Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª Ø§Ù„Ø£ÙƒØ§Ø¯ÙŠÙ…ÙŠØ©'
    });
  }
  return next();
}

export function createTrainerPortalRouter(deps: TrainerPortalRouterDeps): express.Router {
  const router = express.Router();
  const getSubstituteList = (): SubstituteAssignmentRecord[] => {
    const settingsObj = db.getData().settings as any;
    return Array.isArray(settingsObj?.substituteAssignments) ? settingsObj.substituteAssignments : [];
  };
  const saveSubstituteList = async (nextList: SubstituteAssignmentRecord[]) => {
    const data = db.getData();
    if (!data.settings) (data as any).settings = {};
    (data.settings as any).substituteAssignments = nextList;
    await db.saveLocalOnly().catch(() => {});
    await db.markCollectionsDirty(['settings'], true).catch(() => {});
  };
  registerSubstituteLookup(getSubstituteList);

  const {
    portalAuthRateLimiter,
    stripTrainerSecrets,
    ensureDefaultPortalMessages,
    awardTraineePoints,
    syncCourseToGroups
  } = deps;

  // Trainer & Accountant Unified Portal Login Endpoint (Ù†Ø¬Ø§Ø­ TR: Trainer + Collector/Accountant + Dual + Temp Codes)
  router.post('/trainer-portal/login', portalAuthRateLimiter, async (req: Request, res: Response) => {
    try {
      const { identifier, phoneOrCode, password, requestedMode } = req.body;
      const rawInput = (identifier || phoneOrCode || '').trim();
      const input = rawInput.toLowerCase();
      const normalizedInputDigits = normalizeTrainerDigits(rawInput);
      if (!input) {
        return res.status(400).json({ success: false, error: 'ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ Ø£Ùˆ Ø§Ù„ÙƒÙˆØ¯ Ø£Ùˆ Ø§Ø³Ù… Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…' });
      }

      // 0. Check Admin-issued Expiring Temporary Code (1L+3D e.g. T123 / M456 + legacy TMPTR-* / TMPAC-* / NTRN / NMHS)
      if (isTemporaryCodePattern(rawInput)) {
        const upperCode = rawInput.toUpperCase();
        const existingTemp = getTempAccessAccountByCode(rawInput);
        const expectedRole =
          existingTemp?.roleType === 'accountant' || upperCode.startsWith('NMHS') || upperCode.startsWith('TMPAC-')
            ? 'accountant'
            : existingTemp?.roleType === 'trainer' || upperCode.startsWith('NTRN') || upperCode.startsWith('TMPTR-')
            ? 'trainer'
            : undefined;
        const check = verifyTemporaryAccessCode(rawInput, {
          expectedRole,
          expectedBranchId: req.body?.branchId ? String(req.body.branchId) : undefined,
          deviceId: req.body?.deviceId ? String(req.body.deviceId) : undefined,
          deviceName: req.body?.deviceName ? String(req.body.deviceName) : undefined
        });
        if (!check.valid || !check.account) {
          return res.status(403).json({
            success: false,
            error: check.reason || 'ÙƒÙˆØ¯ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„Ù…Ø¤Ù‚Øª ØºÙŠØ± ØµØ§Ù„Ø­ Ø£Ùˆ Ù…Ù†ØªÙ‡ÙŠ Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ©.'
          });
        }
        const acc = check.account;
        if (!['trainer', 'accountant'].includes(acc.roleType)) {
          return res.status(403).json({
            success: false,
            error: `Ù‡Ø°Ø§ Ø§Ù„ÙƒÙˆØ¯ Ù…Ø®ØµØµ Ù„Ø¯ÙˆØ± (${acc.roleType}) ÙˆÙ„Ø§ ÙŠÙØ³Ù…Ø­ Ø¨Ø¯Ø®ÙˆÙ„Ù‡ Ù…Ù† Ø¨ÙˆØ§Ø¨Ø© Ù†Ø¬Ø§Ø­ TR.`
          });
        }
        const tempPortalRole: 'trainer' | 'collector' = acc.roleType === 'accountant' ? 'collector' : 'trainer';
        const allowedModes: Array<'trainer' | 'accountant'> =
          tempPortalRole === 'collector' ? ['accountant'] : ['trainer'];
        recordSandboxActivity(
          acc.code,
          acc.branchId,
          'trainer_portal_temp_login',
          { roleType: acc.roleType, branchId: acc.branchId },
          { roleType: acc.roleType, passMode: acc.passMode }
        );
        const tempToken = signSessionToken({
          id: acc.id,
          username: acc.code,
          role: acc.roleType === 'accountant' ? 'accountant' : 'trainer',
          portalRole: tempPortalRole,
          branchId: acc.branchId,
          trainerId: acc.id,
          fullName: `${acc.label} (Ø¯Ø®ÙˆÙ„ Ù…Ø¤Ù‚Øª)`
        });
        return res.json({
          success: true,
          token: tempToken,
          isSandboxTest: true,
          sandboxExpiresAt: acc.expiresAt,
          mustChangePassword: false,
          trainer: {
            id: acc.id,
            code: acc.code,
            name: `${acc.label} [Ø¯Ø®ÙˆÙ„ Ù…Ø¤Ù‚Øª]`,
            title: tempPortalRole === 'collector' ? 'Ù…Ø­Ø§Ø³Ø¨ (ØªØµØ±ÙŠØ­ Ù…Ø¤Ù‚Øª)' : 'Ù…Ø¯Ø±Ø¨ (ØªØµØ±ÙŠØ­ Ù…Ø¤Ù‚Øª)',
            branchId: acc.branchId,
            portalRole: tempPortalRole,
            allowedModes,
            isSandboxTest: true,
            sandboxExpiresAt: acc.expiresAt,
            mustChangePassword: false,
            hasPassword: true
          }
        });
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

      // Fallback: allow staff Accountants / Admins / Managers / Trainers in `users` collection to sign into Ù†Ø¬Ø§Ø­ TR
      if (!trainer) {
        const staffUsers = (db.getData()?.users || []) as any[];
        const staffUser = staffUsers.find(
          (u) =>
            u &&
            u.status === 'active' &&
            ['super_admin', 'admin', 'branch_manager', 'accountant', 'trainer'].includes(u.role) &&
            u.username &&
            u.username.toLowerCase() === input
        );

        if (staffUser) {
          const pwdInput = String(password || '').trim();
          const storedStaffHash = db.getPasswordHash(staffUser.id);
          const allowInsecureDefaults =
            process.env.ALLOW_DEFAULT_PASSWORDS === 'true' ||
            (process.env.NODE_ENV !== 'production' && !process.env.Cloud);
          const isValidStaff = storedStaffHash
            ? constantTimeEqual(storedStaffHash, hashPassword(pwdInput))
            : allowInsecureDefaults && pwdInput === '1234';
          if (!isValidStaff) {
            return res.status(401).json({
              success: false,
              requiresPassword: true,
              error: 'ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± ØºÙŠØ± ØµØ­ÙŠØ­Ø© Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ù…ÙˆØ¸Ù/Ø§Ù„Ù…Ø­Ø§Ø³Ø¨.'
            });
          }
          const isTopAdmin = ['super_admin', 'admin', 'branch_manager'].includes(staffUser.role);
          const resolvedPortalRole: 'trainer' | 'collector' | 'dual' = isTopAdmin
            ? 'dual'
            : staffUser.role === 'accountant'
            ? 'collector'
            : 'trainer';
          const allowedModes: Array<'trainer' | 'accountant'> =
            resolvedPortalRole === 'dual'
              ? ['trainer', 'accountant']
              : resolvedPortalRole === 'collector'
              ? ['accountant']
              : ['trainer'];

          if (requestedMode === 'trainer' && !allowedModes.includes('trainer')) {
            return res.status(403).json({
              success: false,
              error: '403 Forbidden: Ø­Ø³Ø§Ø¨Ùƒ Ù…Ø®ØµØµ Ù„Ø¯ÙˆØ± Ø§Ù„Ù…Ø­Ø§Ø³Ø¨ ÙÙ‚Ø· ÙˆÙ„Ø§ ÙŠÙ…Ù„Ùƒ ØµÙ„Ø§Ø­ÙŠØ© ÙˆØ¶Ø¹ Ø§Ù„Ù…Ø¯Ø±Ø¨.'
            });
          }
          if (requestedMode === 'accountant' && !allowedModes.includes('accountant')) {
            return res.status(403).json({
              success: false,
              error: '403 Forbidden: Ø­Ø³Ø§Ø¨Ùƒ Ù…Ø®ØµØµ Ù„Ø¯ÙˆØ± Ø§Ù„Ù…Ø¯Ø±Ø¨ ÙÙ‚Ø· ÙˆÙ„Ø§ ÙŠÙ…Ù„Ùƒ ØµÙ„Ø§Ø­ÙŠØ© Ø§Ù„Ù…Ø­Ø§Ø³Ø¨ Ø§Ù„Ø¹Ø§Ù….'
            });
          }

          const token = signSessionToken({
            id: staffUser.id,
            username: staffUser.username,
            role: staffUser.role,
            portalRole: resolvedPortalRole,
            branchId: staffUser.branchId || 'all',
            trainerId: staffUser.id,
            fullName: staffUser.fullName || staffUser.username
          });

          return res.json({
            success: true,
            token,
            mustChangePassword: false,
            trainer: {
              id: staffUser.id,
              code: staffUser.username.toUpperCase(),
              name: staffUser.fullName || staffUser.username,
              title:
                resolvedPortalRole === 'dual'
                  ? 'ØµÙ„Ø§Ø­ÙŠØ© Ù…Ø²Ø¯ÙˆØ¬Ø© (Ù…Ø¯Ø±Ø¨ + Ù…Ø­Ø§Ø³Ø¨)'
                  : resolvedPortalRole === 'collector'
                  ? 'Ù…Ø­Ø§Ø³Ø¨ Ù…Ø§Ù„ÙŠ'
                  : 'Ù…Ø¯Ø±Ø¨ Ù…Ø¹ØªÙ…Ø¯',
              branchId: staffUser.branchId || 'all',
              portalRole: resolvedPortalRole,
              allowedModes,
              staffRole: staffUser.role,
              mustChangePassword: false,
              hasPassword: true
            }
          });
        }

        return res.status(404).json({ success: false, error: 'Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¯Ø®ÙˆÙ„ ØºÙŠØ± ØµØ­ÙŠØ­Ø© Ø£Ùˆ Ø§Ù„Ø­Ø³Ø§Ø¨ ØºÙŠØ± Ù…Ø³Ø¬Ù„ Ø¨Ø§Ù„Ù†Ø¸Ø§Ù…' });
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
            error: 'ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø®Ø§ØµØ© Ø¨Ùƒ Ù„Ù„Ø¯Ø®ÙˆÙ„ Ø¥Ù„Ù‰ Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ù…Ø¯Ø±Ø¨.'
          });
        }
        const matchesHash = storedHash && hashPassword(pwdInput) === storedHash;
        const matchesLegacy = legacyPlain && pwdInput === legacyPlain;
        if (!matchesHash && !matchesLegacy) {
          return res.status(401).json({
            success: false,
            requiresPassword: true,
            error: 'ÙƒÙ„Ù…Ø© Ø§Ù„Ø³Ø± ØºÙŠØ± ØµØ­ÙŠØ­Ø©. ÙŠØ±Ø¬Ù‰ Ø§Ù„ØªØ£ÙƒØ¯ Ù…Ù† Ø§Ù„Ø±Ù‚Ù… Ø§Ù„Ø³Ø±ÙŠ Ø£Ùˆ Ø§Ù„ØªÙˆØ§ØµÙ„ Ù…Ø¹ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© Ù„Ø¥Ø¹Ø§Ø¯Ø© ØªØ¹ÙŠÙŠÙ†Ù‡.'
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
            error: 'Ù„ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ù„Ø£ÙˆÙ„ Ù…Ø±Ø©ØŒ ÙŠØ±Ø¬Ù‰ ÙƒØªØ§Ø¨Ø© Ø±Ù‚Ù… Ù‡Ø§ØªÙÙƒ Ø§Ù„Ù…Ø³Ø¬Ù„ ÙÙŠ Ø®Ø§Ù†Ø© ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±ØŒ ÙˆØ³ÙŠÙØ·Ù„Ø¨ Ù…Ù†Ùƒ ØªØ¹ÙŠÙŠÙ† ÙƒÙ„Ù…Ø© Ø³Ø± Ø¬Ø¯ÙŠØ¯Ø© ÙÙˆØ±Ø§Ù‹.'
          });
        }
        mustChangePassword = true;
      }

      const rawPortalRole = (trainer as any).portalRole;
      const isDual =
        rawPortalRole === 'dual' ||
        (Array.isArray((trainer as any).allowedPortalRoles) &&
          (trainer as any).allowedPortalRoles.includes('trainer') &&
          (trainer as any).allowedPortalRoles.includes('collector'));
      const resolvedPortalRole: 'trainer' | 'collector' | 'dual' = isDual
        ? 'dual'
        : rawPortalRole === 'collector'
        ? 'collector'
        : 'trainer';
      const allowedModes: Array<'trainer' | 'accountant'> =
        resolvedPortalRole === 'dual'
          ? ['trainer', 'accountant']
          : resolvedPortalRole === 'collector'
          ? ['accountant']
          : ['trainer'];

      const trainerToken = signSessionToken({
        id: trainer.id,
        username: trainer.code || trainer.phone || trainer.id,
        role: resolvedPortalRole === 'collector' ? 'accountant' : 'trainer',
        portalRole: resolvedPortalRole,
        branchId: (trainer as any).branchId || 'all',
        trainerId: trainer.id,
        fullName: trainer.name || 'Ù…Ø¯Ø±Ø¨ Ù…Ø¹ØªÙ…Ø¯'
      });

      try {
        recordPortalActivity({
          type: 'login',
          actorRole: 'trainer',
          actorId: trainer.id,
          actorName: trainer.name || 'Ù…Ø¯Ø±Ø¨',
          actorCode: trainer.code,
          detail: `Ø¯Ø®ÙˆÙ„ Ø¨ÙˆØ§Ø¨Ø© Ù†Ø¬Ø§Ø­ TR (${trainer.code || ''}) [${resolvedPortalRole}]`,
          linkView: 'messages'
        });
      } catch {}

      res.json({
        success: true,
        token: trainerToken,
        mustChangePassword,
        trainer: {
          ...stripTrainerSecrets(trainer),
          portalRole: resolvedPortalRole,
          allowedModes,
          mustChangePassword
        }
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
        return res.status(400).json({ success: false, error: 'Ù…Ø¹Ø±Ù Ø§Ù„Ù…Ø¯Ø±Ø¨ Ù…Ø·Ù„ÙˆØ¨' });
      }
      const newPwd = String(newPassword || '').trim();
      if (newPwd.length < 4) {
        return res.status(400).json({ success: false, error: 'ÙŠØ¬Ø¨ Ø£Ù† ØªØªÙƒÙˆÙ† ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø© Ù…Ù† 4 Ø£Ø­Ø±Ù Ø£Ùˆ Ø£Ø±Ù‚Ø§Ù… Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„' });
      }

      const trainer = await TrainerRepo.getById(trainerId);
      if (!trainer) {
        return res.status(404).json({ success: false, error: 'Ø§Ù„Ù…Ø¯Ø±Ø¨ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯' });
      }

      const storedHash = (trainer as any).portalPasswordHash ? String((trainer as any).portalPasswordHash).trim() : '';
      const legacyPlain = trainer.portalPassword ? String(trainer.portalPassword).trim() : '';
      const hasConfiguredPassword = Boolean(storedHash || legacyPlain);
      const curPwd = String(currentPassword || '').trim();

      if (hasConfiguredPassword) {
        const okHash = storedHash && hashPassword(curPwd) === storedHash;
        const okLegacy = legacyPlain && curPwd === legacyPlain;
        if (!okHash && !okLegacy) {
          return res.status(401).json({ success: false, error: 'ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø­Ø§Ù„ÙŠØ© ØºÙŠØ± ØµØ­ÙŠØ­Ø©' });
        }
      } else {
        // First-time change: verify phone number OR accept active first-login session while rejecting keeping phone as new password
        const phoneDigits = normalizeTrainerDigits(trainer.phone || '');
        if (curPwd && phoneDigits && normalizeTrainerDigits(curPwd) !== phoneDigits) {
          return res.status(401).json({ success: false, error: 'ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ù…Ø¨Ø¯Ø¦ÙŠØ© ÙŠØ¬Ø¨ Ø£Ù† ØªØ·Ø§Ø¨Ù‚ Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ Ø§Ù„Ù…Ø³Ø¬Ù„' });
        }
        if (phoneDigits && normalizeTrainerDigits(newPwd) === phoneDigits) {
          return res.status(400).json({ success: false, error: 'Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø§Ø³ØªØ®Ø¯Ø§Ù… Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ ÙƒÙƒÙ„Ù…Ø© Ù…Ø±ÙˆØ± Ø¯Ø§Ø¦Ù…Ø©. ÙŠØ±Ø¬Ù‰ Ø§Ø®ØªÙŠØ§Ø± ÙƒÙ„Ù…Ø© Ø³Ø± Ø¬Ø¯ÙŠØ¯Ø© Ø®Ø§ØµØ© Ø¨Ùƒ.' });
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
        message: 'ØªÙ… ØªØ¹ÙŠÙŠÙ† ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø© ÙˆØªØ£Ù…ÙŠÙ† Ø­Ø³Ø§Ø¨Ùƒ Ø¨Ù†Ø¬Ø§Ø­ ðŸ”'
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Trainer & Accountant Portal Data Fetch Endpoint (IDOR + Strict Per-Trainer / Collector / Dual Isolation + Temp Sandbox)
  router.get('/trainer-portal/data/:trainerId', requirePortalOrStaff('trainer', req => req.params.trainerId), async (req: Request, res: Response) => {
    try {
      const { trainerId } = req.params;

      // Isolated Temporary Sandbox Account for Trainer/Accountant evaluation (zero production DB leaks)
      if (trainerId.startsWith('tst-')) {
        const tempList = listTestAccessAccounts();
        const tempAcc = tempList.accounts.find((a) => a.id === trainerId);
        if (!tempAcc || !['trainer', 'accountant'].includes(tempAcc.roleType)) {
          return res.status(404).json({ success: false, error: 'Ø§Ù„ØªØµØ±ÙŠØ­ Ø§Ù„Ù…Ø¤Ù‚Øª ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯ Ø£Ùˆ ØºÙŠØ± Ù…Ø®ØµØµ Ù„Ù‡Ø°Ù‡ Ø§Ù„Ø¨ÙˆØ§Ø¨Ø©.' });
        }
        const safeSettings: any = { ...(db.getData().settings || {}) };
        delete safeSettings.adminPasscode;
        delete safeSettings.trainerPasscode;
        delete safeSettings.labPasscode;
        delete safeSettings.vercelApiToken;
        delete safeSettings.serviceAccountJson;
        const allBranches = await BranchRepo.getAll().catch(() => db.getData().branches || []);
        const isTempAcc = tempAcc.roleType === 'accountant';
        return res.json({
          success: true,
          isSandbox: true,
          trainer: {
            id: tempAcc.id,
            code: tempAcc.code,
            name: `${tempAcc.label} [Ø¨ÙŠØ¦Ø© ØªØ¬Ø±Ø¨Ø© Ù…Ø¤Ù‚ØªØ©]`,
            title: isTempAcc ? 'Ù…Ø­Ø§Ø³Ø¨ (Ù…Ø¤Ù‚Øª Ù…Ø¹Ø²ÙˆÙ„)' : 'Ù…Ø¯Ø±Ø¨ (Ù…Ø¤Ù‚Øª Ù…Ø¹Ø²ÙˆÙ„)',
            branchId: tempAcc.branchId,
            portalRole: isTempAcc ? 'collector' : 'trainer',
            allowedModes: isTempAcc ? ['accountant'] : ['trainer'],
            isSandboxTest: true,
            sandboxExpiresAt: tempAcc.expiresAt,
            mustChangePassword: false,
            hasPassword: true
          },
          groups: [],
          courses: [],
          trainees: [],
          trainers: [],
          branches: allBranches,
          attendance: [],
          homeworkSubmissions: [],
          exams: [],
          examResults: [],
          portalMessages: [],
          collectedPayments: [],
          allBranchPayments: [],
          settlements: [],
          settings: safeSettings,
          allCoursesCatalog: [],
          allPrograms: []
        });
      }

      const trainers = await TrainerRepo.getAll();
      let trainer: any = trainers.find(t =>
        t.id === trainerId ||
        (t.phone && t.phone.trim() === trainerId.trim()) ||
        (t.email && t.email.trim().toLowerCase() === trainerId.trim().toLowerCase())
      );

      // Fallback to Staff Users (Accountant / Admin) using Ù†Ø¬Ø§Ø­ TR
      let isStaffBackedDual = false;
      if (!trainer) {
        const staffUsers = (db.getData()?.users || []) as any[];
        const staff = staffUsers.find((u) => u && (u.id === trainerId || u.username === trainerId));
        if (staff && ['super_admin', 'admin', 'branch_manager', 'accountant', 'trainer'].includes(staff.role)) {
          const isTop = ['super_admin', 'admin', 'branch_manager'].includes(staff.role);
          isStaffBackedDual = isTop;
          trainer = {
            id: staff.id,
            code: String(staff.username || staff.id).toUpperCase(),
            name: staff.fullName || staff.username,
            title: isTop ? 'Ø¥Ø¯Ø§Ø±Ø© (ØµÙ„Ø§Ø­ÙŠØ© Ù…Ø²Ø¯ÙˆØ¬Ø©)' : staff.role === 'accountant' ? 'Ù…Ø­Ø§Ø³Ø¨ Ù…Ø§Ù„ÙŠ' : 'Ù…Ø¯Ø±Ø¨',
            branchId: staff.branchId || 'all',
            portalRole: isTop ? 'dual' : staff.role === 'accountant' ? 'collector' : 'trainer',
            allowedPortalRoles: isTop ? ['trainer', 'collector'] : undefined,
            hasPassword: true
          };
        }
      }

      if (!trainer) {
        return res.status(404).json({ success: false, error: 'Ø§Ù„Ø­Ø³Ø§Ø¨ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯ Ø¨Ø§Ù„Ù†Ø¸Ø§Ù…' });
      }

      const [allGroups, allCourses, allPrograms, allTrainees, allAttendance, allExams, allPayments, settingsObj, allBranches, allTrainers] = await Promise.all([
        GroupRepo.getAll().catch(() => []),
        CourseRepo.getAll().catch(() => []),
        ProgramRepo.getAll().catch(() => []),
        TraineeRepo.getAll().catch(() => []),
        AttendanceRepo.getAll().catch(() => []),
        ExamRepo.getAll().catch(() => []),
        PaymentRepo.getAll().catch(() => []),
        SettingRepo.get().catch(() => ({})),
        BranchRepo.getAll().catch(() => db.getData().branches || []),
        TrainerRepo.getAll().catch(() => db.getData().trainers || [])
      ]);
      const allCoursesCatalog = (allCourses || []).map((c: any) => ({
        id: c.id,
        name: c.name,
        code: c.code,
        grade: c.grade || '',
        programId: c.programId || '',
        category: c.category || '',
        branchId: c.branchId || '',
        feeAmount: Number(c.feeAmount || 0),
        track: c.track || (/-A$/i.test(String(c.name || '')) || /-A$/i.test(String(c.code || '')) ? 'arabic' : 'languages')
      }));

      const rawPortalRole = (trainer as any).portalRole;
      const isDual =
        isStaffBackedDual ||
        rawPortalRole === 'dual' ||
        (Array.isArray((trainer as any).allowedPortalRoles) &&
          (trainer as any).allowedPortalRoles.includes('trainer') &&
          (trainer as any).allowedPortalRoles.includes('collector'));
      const isCollector = !isDual && rawPortalRole === 'collector';
      const branchScope = trainer.branchId && trainer.branchId !== 'all' ? trainer.branchId : 'all';

      // Group valid payments by trainee for dynamic ledger computation
      const validPayments = (allPayments || []).filter((p: any) => p && p.status !== 'rejected' && p.status !== 'pending');
      const paymentsByTrainee = new Map<string, any[]>();
      for (const p of validPayments) {
        if (p.traineeId) {
          const list = paymentsByTrainee.get(p.traineeId) || [];
          list.push(p);
          paymentsByTrainee.set(p.traineeId, list);
        }
      }

      const safeSettings: any = { ...(settingsObj || {}) };
      delete safeSettings.adminPasscode;
      delete safeSettings.trainerPasscode;
      delete safeSettings.labPasscode;
      delete safeSettings.vercelApiToken;
      delete safeSettings.serviceAccountJson;

      const safeTrainer = stripTrainerSecrets(trainer);
      const trainerCollectedPayments = (allPayments || [])
        .filter((p: any) => isPaymentCollectedByTrainer(p, trainer.id))
        .sort((a: any, b: any) =>
          String(b.createdAt || b.date || '').localeCompare(String(a.createdAt || a.date || ''))
        );

      const allSettlements = db.getData().trainerSettlements || [];

      if (isCollector) {
        const scopedGroups = branchScope === 'all' ? allGroups : allGroups.filter(g => g.branchId === branchScope);
        const scopedGroupIds = new Set(scopedGroups.map(g => g.id));
        const scopedCourses =
          branchScope === 'all'
            ? allCourses
            : allCourses.filter(c => c.branchId === branchScope || scopedGroups.some(g => g.courseId === c.id));
        const scopedTrainees =
          branchScope === 'all'
            ? allTrainees
            : allTrainees.filter(t => t.branchId === branchScope || (t.groupId && scopedGroupIds.has(t.groupId)));

        const scopedTraineeIds = new Set(scopedTrainees.map(t => t.id));
        const scopedPayments = validPayments
          .filter((p: any) => branchScope === 'all' || p.branchId === branchScope || scopedTraineeIds.has(p.traineeId))
          .sort((a: any, b: any) =>
            String(b.createdAt || b.date || '').localeCompare(String(a.createdAt || a.date || ''))
          );
        const scopedSettlements = allSettlements.filter(
          (s: any) => branchScope === 'all' || s.branchId === branchScope
        );
        const sanitizedTrainers = trainers
          .filter((t: any) => t.portalRole !== 'collector' && (branchScope === 'all' || t.branchId === branchScope || !t.branchId))
          .map((t: any) => {
            const st = stripTrainerSecrets(t);
            return {
              id: st.id,
              name: st.name,
              code: st.code,
              title: st.title,
              branchId: st.branchId,
              percentage: st.percentage ?? st.commissionRate ?? st.commissionValue ?? 50,
              commissionType: st.commissionType,
              commissionValue: st.commissionValue,
              totalEarned: st.totalEarned || 0,
              totalPaid: st.totalPaid || 0,
              balanceDue: st.balanceDue || 0
            };
          });

        return res.json({
          success: true,
          trainer: {
            ...safeTrainer,
            portalRole: 'collector',
            allowedModes: ['accountant'],
            mustChangePassword: !safeTrainer.hasPassword
          },
          groups: scopedGroups,
          courses: scopedCourses,
          trainees: scopedTrainees.map(t => ({
            ...sanitizeTraineeDTO(t, 'collector'),
            ...buildTrainerFeeSnapshot(t, allCourses, allGroups, paymentsByTrainee.get(t.id) || [])
          })),
          trainers: sanitizedTrainers,
          branches: allBranches,
          attendance: [],
          homeworkSubmissions: [],
          exams: [],
          examResults: [],
          portalMessages: [],
          collectedPayments: trainerCollectedPayments,
          allBranchPayments: scopedPayments,
          settlements: scopedSettlements,
          settings: safeSettings,
          allCoursesCatalog,
          allPrograms
        });
      }

      // Regular Teaching Trainer Isolation
      const trainerGroups = allGroups.filter(g => isGroupOwnedByTrainer(trainer.id, g));
      const trainerGroupIds = new Set(trainerGroups.map(g => g.id));

      const trainerCourseIds = new Set([
        ...trainerGroups.map(g => g.courseId),
        ...allCourses.filter(c => c.trainerId === trainer.id).map(c => c.id)
      ]);
      const trainerCourses = allCourses.filter(c => trainerCourseIds.has(c.id));

      const trainerTrainees = allTrainees.filter(t => isTraineeOwnedByTrainer(trainer.id, t, allGroups));
      const trainerTraineeIds = new Set(trainerTrainees.map(t => t.id));
      const trainerTraineeCodes = new Set(trainerTrainees.map(t => (t.code || '').trim().toLowerCase()).filter(Boolean));

      const trainerAttendance = allAttendance.filter(a =>
        (a.groupId && trainerGroupIds.has(a.groupId)) ||
        trainerTraineeIds.has(a.traineeId) ||
        trainerTraineeIds.has((a as any).studentId)
      );

      const trainerExams = allExams.filter(e => e.trainerId === trainer.id || trainerCourseIds.has(e.courseId));

      const allExamResults = db.getData().examResults || [];
      const trainerExamResults = allExamResults.filter((er: any) =>
        trainerTraineeIds.has(er.traineeId) ||
        (er.traineeCode && trainerTraineeCodes.has(String(er.traineeCode).trim().toLowerCase()))
      );

      const allHW = db.getData().homeworkSubmissions || [];
      const trainerHomeworks = allHW.filter((h: any) =>
        (h.traineeId && trainerTraineeIds.has(h.traineeId)) ||
        (h.studentId && trainerTraineeIds.has(h.studentId)) ||
        (h.traineeCode && trainerTraineeCodes.has(String(h.traineeCode).trim().toLowerCase())) ||
        (h.studentCode && trainerTraineeCodes.has(String(h.studentCode).trim().toLowerCase())) ||
        (h.groupId && trainerGroupIds.has(h.groupId))
      );

      ensureDefaultPortalMessages(db.getData());
      const allMsgs = db.getData().portalMessages || [];
      const trainerMessages = allMsgs.filter((m: any) =>
        (m.traineeId && trainerTraineeIds.has(m.traineeId)) ||
        (m.traineeCode && trainerTraineeCodes.has(String(m.traineeCode).trim().toLowerCase())) ||
        m.recipientId === trainer.id ||
        m.trainerId === trainer.id
      );

      const trainerGroupPayments = validPayments
        .filter((p: any) => p.trainerId === trainer.id || (p.groupId && trainerGroupIds.has(p.groupId)) || trainerTraineeIds.has(p.traineeId))
        .sort((a: any, b: any) => String(b.createdAt || b.date || '').localeCompare(String(a.createdAt || a.date || '')));

      const trainerSettlements = allSettlements.filter((s: any) => s.trainerId === trainer.id);

      const todayStr = new Date().toISOString().slice(0, 10);
      const activeIncomingSubs = getActiveSubstituteAssignmentsForTrainer(trainer.id);
      const substituteGroupMeta: Record<string, any> = {};
      for (const a of activeIncomingSubs) {
        const isFollowUpGrading = Boolean(a.endDate && todayStr > a.endDate && a.allowReopenLater !== false);
        for (const gid of (a.groupIds || [])) {
          substituteGroupMeta[gid] = {
            assignmentId: a.id,
            scope: a.scope,
            startDate: a.startDate,
            endDate: a.endDate,
            sessionTitle: a.sessionTitle || '',
            notes: a.notes || '',
            originalTrainerName: a.originalTrainerName || 'Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© / Ø§Ù„Ù…Ø¯Ø±Ø¨ Ø§Ù„Ø£Ø³Ø§Ø³ÙŠ',
            allowReopenLater: a.allowReopenLater !== false,
            isFollowUpGrading
          };
        }
      }
      const allSubs = getSubstituteList();
      const outgoingSubstitutes = allSubs.filter(
        (a) => a.originalTrainerId === trainer.id || a.substituteTrainerId === trainer.id
      );
      const allTrainersCatalog = allTrainers.map((t: any) => ({
        id: t.id,
        name: t.name || t.fullName || 'Ù…Ø¯Ø±Ø¨',
        specialty: t.specialty || t.specialization || '',
        phone: t.phone || ''
      }));

      // When user holds Dual permission (trainer + accountant / staff admin), also include branch-wide finance view cleanly
      const dualBranchTrainees = isDual
        ? (branchScope === 'all' ? allTrainees : allTrainees.filter((t) => t.branchId === branchScope))
        : [];
      const dualBranchTraineeIds = new Set(dualBranchTrainees.map((t) => t.id));
      const dualBranchPayments = isDual
        ? validPayments
            .filter((p: any) => branchScope === 'all' || p.branchId === branchScope || dualBranchTraineeIds.has(p.traineeId))
            .sort((a: any, b: any) => String(b.createdAt || b.date || '').localeCompare(String(a.createdAt || a.date || '')))
        : trainerGroupPayments;
      const dualEffectiveGroups = isDual ? (branchScope === 'all' ? allGroups : allGroups.filter((g) => g.branchId === branchScope)) : trainerGroups;
      const dualEffectiveTrainees = isDual ? dualBranchTrainees : trainerTrainees;

      res.json({
        success: true,
        trainer: {
          ...safeTrainer,
          portalRole: isDual ? 'dual' : 'trainer',
          allowedModes: isDual ? ['trainer', 'accountant'] : ['trainer'],
          mustChangePassword: !safeTrainer.hasPassword
        },
        groups: isDual ? dualEffectiveGroups : trainerGroups,
        courses: isDual ? allCourses : trainerCourses,
        trainees: dualEffectiveTrainees.map(t => ({
          ...sanitizeTraineeDTO(t, isDual ? 'collector' : 'trainer'),
          ...buildTrainerFeeSnapshot(t, allCourses, allGroups, paymentsByTrainee.get(t.id) || [])
        })),
        trainers: isDual
          ? trainers.filter((t: any) => t.portalRole !== 'collector').map((t: any) => stripTrainerSecrets(t))
          : undefined,
        branches: allBranches,
        attendance: trainerAttendance,
        homeworkSubmissions: trainerHomeworks,
        exams: trainerExams,
        examResults: trainerExamResults,
        portalMessages: trainerMessages,
        collectedPayments: trainerCollectedPayments,
        allBranchPayments: dualBranchPayments,
        settlements: isDual ? allSettlements.filter((s: any) => branchScope === 'all' || s.branchId === branchScope) : trainerSettlements,
        settings: safeSettings,
        allCoursesCatalog,
        allPrograms,
        allCenterGroupsCount: allGroups.length,
        substituteGroupMeta,
        outgoingSubstitutes,
        allTrainersCatalog
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Isolated Student Academic Profile for Trainer (Blocked for Collector role)
  router.get('/trainer-portal/student-profile/:trainerId/:traineeId', requirePortalOrStaff('trainer', req => req.params.trainerId), requireTrainerAcademic, async (req: Request, res: Response) => {
    try {
      const { trainerId, traineeId } = req.params;
      const allGroups = db.getData().groups || [];
      const trainee = await TraineeRepo.getById(traineeId);
      if (!trainee) {
        return res.status(404).json({ success: false, error: 'Ø§Ù„Ø·Ø§Ù„Ø¨ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯' });
      }
      if (!isTraineeOwnedByTrainer(trainerId, trainee, allGroups)) {
        return res.status(403).json({ success: false, error: 'ØºÙŠØ± Ù…ØµØ±Ø­ Ù„Ù„Ù…Ø¯Ø±Ø¨ Ø¨Ø§Ù„Ø§Ø·Ù„Ø§Ø¹ Ø¹Ù„Ù‰ Ù…Ù„Ù Ø·Ø§Ù„Ø¨ ØºÙŠØ± Ù…Ù„Ø­Ù‚ Ø¨Ù‡' });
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
          examTitle: er.examTitle || examTitleMap.get(er.examId) || 'Ø§Ø®ØªØ¨Ø§Ø± ØªØ¯Ø±ÙŠØ¨ÙŠ'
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

  // Trainer-scoped Group Metadata Update (Blocked for Collector role)
  router.post('/trainer-portal/update-group-info', requirePortalOrStaff('trainer', req => req.body?.trainerId), requireTrainerAcademic, async (req: Request, res: Response) => {
    try {
      const { trainerId, groupId, roomName, hallName, whatsappGroupLink, notes } = req.body;
      if (!trainerId || !groupId) {
        return res.status(400).json({ success: false, error: 'Ù…Ø¹Ø±Ù Ø§Ù„Ù…Ø¯Ø±Ø¨ ÙˆØ§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ù…Ø·Ù„ÙˆØ¨Ø§Ù†' });
      }
      const group = await GroupRepo.getById(groupId);
      if (!group) {
        return res.status(404).json({ success: false, error: 'Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©' });
      }
      if (!isGroupOwnedByTrainer(trainerId, group, db.getData().courses)) {
        return res.status(403).json({ success: false, error: 'ØºÙŠØ± Ù…ØµØ±Ø­ Ù„Ù„Ù…Ø¯Ø±Ø¨ Ø¨ØªØ¹Ø¯ÙŠÙ„ Ù…Ø¬Ù…ÙˆØ¹Ø© Ù„Ø§ ØªØªØ¨Ø¹ Ù„Ù‡' });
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

  // Trainer-scoped Student Transfer (Blocked for Collector role)
  router.post('/trainer-portal/transfer-student', requirePortalOrStaff('trainer', req => req.body?.trainerId), requireTrainerAcademic, async (req: Request, res: Response) => {
    try {
      const { trainerId, traineeId, targetGroupId, reason } = req.body;
      if (!trainerId || !traineeId || !targetGroupId) {
        return res.status(400).json({ success: false, error: 'Ø¨ÙŠØ§Ù†Ø§Øª Ù†Ù‚Ù„ Ø§Ù„Ø·Ø§Ù„Ø¨ ØºÙŠØ± Ù…ÙƒØªÙ…Ù„Ø©' });
      }
      const allGroups = db.getData().groups || [];
      const trainee = await TraineeRepo.getById(traineeId);
      if (!trainee) {
        return res.status(404).json({ success: false, error: 'Ø§Ù„Ø·Ø§Ù„Ø¨ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯' });
      }
      if (!isTraineeOwnedByTrainer(trainerId, trainee, allGroups)) {
        return res.status(403).json({ success: false, error: 'ØºÙŠØ± Ù…ØµØ±Ø­ Ø¨Ù†Ù‚Ù„ Ø·Ø§Ù„Ø¨ Ù„Ø§ ÙŠØªØ¨Ø¹ Ù„Ùƒ' });
      }
      const targetGroup = await GroupRepo.getById(targetGroupId);
      if (!targetGroup || !isGroupOwnedByTrainer(trainerId, targetGroup, db.getData().courses)) {
        return res.status(403).json({ success: false, error: 'Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø§Ù„Ù…Ø³ØªÙ‡Ø¯ÙØ© Ù„Ø§ ØªØªØ¨Ø¹ Ù„Ù„Ù…Ø¯Ø±Ø¨ Ø§Ù„Ø­Ø§Ù„ÙŠ' });
      }
      const transferTag = `[ØªÙ… Ø§Ù„Ù†Ù‚Ù„ Ø¨ÙˆØ§Ø³Ø·Ø© Ø§Ù„Ù…Ø¯Ø±Ø¨ Ø¥Ù„Ù‰ ${targetGroup.name}${reason ? ` (${reason})` : ''} Ø¨ØªØ§Ø±ÙŠØ® ${new Date().toLocaleDateString('ar-EG')}]`;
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

  // Trainer-scoped Course Ministry Link Update (Blocked for Collector role)
  router.post('/trainer-portal/update-course-ministry-url', requirePortalOrStaff('trainer', req => req.body?.trainerId), requireTrainerAcademic, async (req: Request, res: Response) => {
    try {
      const { trainerId, courseId, ministryAssessmentUrl } = req.body;
      if (!trainerId || !courseId) {
        return res.status(400).json({ success: false, error: 'Ù…Ø¹Ø±Ù Ø§Ù„Ù…Ø¯Ø±Ø¨ ÙˆØ§Ù„Ø¯ÙˆØ±Ø© Ù…Ø·Ù„ÙˆØ¨Ø§Ù†' });
      }
      const course = await CourseRepo.getById(courseId);
      if (!course) {
        return res.status(404).json({ success: false, error: 'Ø§Ù„Ø¯ÙˆØ±Ø© ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©' });
      }
      const trainerGroups = (db.getData().groups || []).filter(g => isGroupOwnedByTrainer(trainerId, g));
      const teachesCourse = course.trainerId === trainerId || trainerGroups.some(g => g.courseId === courseId);
      if (!teachesCourse) {
        return res.status(403).json({ success: false, error: 'ØºÙŠØ± Ù…ØµØ±Ø­ Ù„Ù„Ù…Ø¯Ø±Ø¨ Ø¨ØªØ¹Ø¯ÙŠÙ„ Ø¯ÙˆØ±Ø© ØºÙŠØ± Ù…Ø³Ù†Ø¯Ø© Ù„Ù‡' });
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

  // Update Trainer / Collector Credentials & Password (IDOR Protected)
  router.post('/trainer-portal/update-credentials', requirePortalOrStaff('trainer', req => req.body?.trainerId), async (req: Request, res: Response) => {
    try {
      const { trainerId, name, phone, email, portalPassword } = req.body;
      if (!trainerId) {
        return res.status(400).json({ success: false, error: 'Ù…Ø¹Ø±Ù Ø§Ù„Ù…Ø¯Ø±Ø¨ Ù…Ø·Ù„ÙˆØ¨' });
      }
      const trainer = await TrainerRepo.getById(trainerId);
      if (!trainer) {
        return res.status(404).json({ success: false, error: 'Ø§Ù„Ù…Ø¯Ø±Ø¨ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯' });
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

  // Record Group Attendance (Blocked for Collector role)
  router.post('/trainer-portal/attendance', requirePortalOrStaff('trainer', req => req.body?.trainerId), requireTrainerAcademic, async (req: Request, res: Response) => {
    try {
      const { trainerId, groupId, date, records } = req.body;
      if (!groupId || !date || !Array.isArray(records)) {
        return res.status(400).json({ success: false, error: 'Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø­Ø¶ÙˆØ± ØºÙŠØ± Ù…ÙƒØªÙ…Ù„Ø©' });
      }

      const data = db.getData();
      const targetGroup = (data.groups || []).find(g => g.id === groupId);
      if (trainerId && targetGroup && !isGroupOwnedByTrainer(trainerId, targetGroup, data.courses)) {
        return res.status(403).json({ success: false, error: 'ØºÙŠØ± Ù…ØµØ±Ø­ Ø¨ØªØ³Ø¬ÙŠÙ„ Ø­Ø¶ÙˆØ± Ù…Ø¬Ù…ÙˆØ¹Ø© Ø£Ø®Ø±Ù‰' });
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
      const actingTrainer = (data.trainers || []).find((t: any) => t.id === trainerId);
      if (savedRecords.length > 0) {
        if (!Array.isArray(data.notifications)) data.notifications = [];
        data.notifications.unshift({
          id: 'notif-tr-att-' + Date.now(),
          type: 'attendance' as any,
          title: `ðŸ“‹ ØªØ³Ø¬ÙŠÙ„ Ø­Ø¶ÙˆØ± Ù…Ø¬Ù…ÙˆØ¹Ø© (${targetGroup?.name || groupId})`,
          message: `Ù‚Ø§Ù… Ø§Ù„Ù…Ø¯Ø±Ø¨ ${actingTrainer?.name || 'Ø§Ù„Ù…Ø¯Ø±Ø¨'} Ø¨ØªØ³Ø¬ÙŠÙ„ Ø­Ø¶ÙˆØ± ÙˆØºÙŠØ§Ø¨ ${savedRecords.length} Ø·Ø§Ù„Ø¨ Ù„ØªØ§Ø±ÙŠØ® ${date}.`,
          linkView: 'groups',
          branchId: targetGroup?.branchId || actingTrainer?.branchId || 'branch-1',
          createdAt: new Date().toISOString(),
          read: false,
          metadata: { trainerId, groupId, date, count: savedRecords.length }
        });
      }

      await db.saveLocalOnly();
      if (savedRecords.length > 0) {
        await Promise.all([
          syncAttendanceDeltaToFirestore(savedRecords).catch(() => {}),
          db.markCollectionsDirty(['notifications'], true).catch(() => {})
        ]);
      }

      res.json({ success: true, count: savedRecords.length });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Review Homework Submission (Blocked for Collector role)
  router.post('/trainer-portal/review-homework', requirePortalOrStaff('trainer', req => req.body?.trainerId), requireTrainerAcademic, async (req: Request, res: Response) => {
    try {
      const { submissionId, trainerId, grade, trainerFeedback, pointsToAward, trainerNotes, stars } = req.body;
      const data = db.getData();
      if (!Array.isArray(data.homeworkSubmissions)) data.homeworkSubmissions = [];

      const sub = data.homeworkSubmissions.find((s: any) => s.id === submissionId);
      if (!sub) {
        return res.status(404).json({ success: false, error: 'ØªØ³Ù„ÙŠÙ… Ø§Ù„ÙˆØ§Ø¬Ø¨ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯ Ø¨Ø§Ù„Ù†Ø¸Ø§Ù…' });
      }

      const trainee = (data.trainees || []).find((t: any) =>
        t.id === sub.traineeId ||
        t.id === sub.studentId ||
        (t.code && sub.traineeCode && String(t.code).trim() === String(sub.traineeCode).trim())
      );
      if (trainerId && trainee && !isTraineeOwnedByTrainer(trainerId, trainee, data.groups)) {
        return res.status(403).json({ success: false, error: 'ØºÙŠØ± Ù…ØµØ±Ø­ Ø¨ØªÙ‚ÙŠÙŠÙ… ÙˆØ§Ø¬Ø¨ Ø·Ø§Ù„Ø¨ ØºÙŠØ± Ù…Ù„Ø­Ù‚ Ø¨Ùƒ' });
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
          await awardTraineePoints(tid, pts, `ðŸŒŸ Ù†Ù‚Ø§Ø· ØªÙ…ÙŠØ² Ø¥Ø¶Ø§ÙÙŠØ© Ù…Ø¹ØªÙ…Ø¯Ø© Ù…Ù† Ø§Ù„Ù…Ø¯Ø±Ø¨ Ù„Ù„ÙˆØ§Ø¬Ø¨: (${sub.taskTitle || 'Ø§Ù„ÙˆØ§Ø¬Ø¨ Ø§Ù„Ù…Ø¨Ø§Ø´Ø±'})`, {
            addedByUserId: trainerId || 'trainer',
            addedByUserName: 'Ø§Ù„Ù…Ø¯Ø±Ø¨ Ø§Ù„Ù…Ø´Ø±Ù'
          });
        }
      }

      if (!Array.isArray(data.notifications)) data.notifications = [];
      data.notifications.unshift({
        id: 'notif-tr-rev-' + Date.now(),
        type: 'system',
        title: `âœ¨ ØªÙ… Ù…Ø±Ø§Ø¬Ø¹Ø© ÙˆØ§Ø¬Ø¨ Ø§Ù„Ù…ØªØ¯Ø±Ø¨: ${sub.traineeName || sub.studentName || trainee?.fullName || 'Ø·Ø§Ù„Ø¨'}`,
        message: `Ù‚Ø§Ù… Ø§Ù„Ù…Ø¯Ø±Ø¨ Ø¨Ù…Ø±Ø§Ø¬Ø¹Ø© ÙˆØ§Ø¹ØªÙ…Ø§Ø¯ Ø§Ù„ØªÙ‚ÙŠÙŠÙ… Ø¨Ø¯Ø±Ø¬Ø© ${sub.grade}/${sub.maxGrade || 100} ÙˆØ¥Ø¶Ø§ÙØ© Ø§Ù„Ù†Ù‚Ø§Ø· Ù„Ø³Ø¬Ù„Ù‡ Ø§Ù„Ø£ÙƒØ§Ø¯ÙŠÙ…ÙŠ.`,
        linkView: 'homeworks',
        branchId: trainee?.branchId || 'branch-1',
        createdAt: new Date().toISOString(),
        read: false,
        metadata: { traineeId: trainee?.id || sub.traineeId, trainerId, groupId: trainee?.groupId || sub.groupId, submissionId: sub.id, grade: sub.grade }
      });

      await db.saveLocalOnly();
      await db.markCollectionsDirty(['homeworkSubmissions', 'notifications'], true);
      res.json({ success: true, submission: sub, message: 'ØªÙ… Ø­ÙØ¸ Ø§Ø¹ØªÙ…Ø§Ø¯ Ø§Ù„ÙˆØ§Ø¬Ø¨ ÙˆØ±ØµØ¯ Ø§Ù„Ù†Ù‚Ø§Ø· ÙˆØ§Ù„ØªÙ‚Ø§Ø±ÙŠØ± Ø¨Ù†Ø¬Ø§Ø­' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Upload Trainer Photo (IDOR Protected + Cloud Media Sync)
  router.post('/trainer-portal/upload-photo', requirePortalOrStaff('trainer', req => req.body?.trainerId), async (req: Request, res: Response) => {
    try {
      const { trainerId, photoUrl } = req.body;
      if (!trainerId || !photoUrl) {
        return res.status(400).json({ success: false, error: 'Ø§Ù„ØµÙˆØ±Ø© ÙˆÙ…Ø¹Ø±Ù Ø§Ù„Ù…Ø¯Ø±Ø¨ Ù…Ø·Ù„ÙˆØ¨Ø§Ù†' });
      }
      const extracted = extractBase64ToMediaDetailed(photoUrl, 512);
      const resolvedPhotoUrl = extracted.url || String(photoUrl).trim();
      if (extracted.filename && extracted.buffer && extracted.mimeType) {
        await saveMediaToFirestore(extracted.filename, extracted.buffer, extracted.mimeType).catch(() => false);
      }
      await TrainerRepo.update(trainerId, { photoUrl: resolvedPhotoUrl });
      const data = db.getData();
      const idx = (data.trainers || []).findIndex((t: any) => t.id === trainerId);
      if (idx >= 0) {
        data.trainers[idx] = { ...data.trainers[idx], photoUrl: resolvedPhotoUrl, updatedAt: new Date().toISOString() };
      }
      await db.saveImmediate();
      await syncProfileDeltaToFirestore('trainers', trainerId, { photoUrl: resolvedPhotoUrl });
      broadcastLabEvent('profile:avatar_updated', { role: 'trainer', id: trainerId, photoUrl: resolvedPhotoUrl });
      res.json({ success: true, photoUrl: resolvedPhotoUrl });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Add Student Assigned to Trainer & Existing Group (Blocked for Collector role)
  router.post('/trainer-portal/add-student', requirePortalOrStaff('trainer', req => req.body?.trainerId), requireTrainerAcademic, async (req: Request, res: Response) => {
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
          error: 'ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ Ø§Ø³Ù… Ø§Ù„Ø·Ø§Ù„Ø¨ Ø¨Ø§Ù„ÙƒØ§Ù…Ù„ ÙˆØ§Ø®ØªÙŠØ§Ø± Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø§Ù„Ù…Ø®ØµØµØ©'
        });
      }

      const data = db.getData();
      const trainer = (data.trainers || []).find((t: any) => t.id === trainerId);
      if (!trainer) {
        return res.status(404).json({ success: false, error: 'Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…Ø¯Ø±Ø¨ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©' });
      }

      const targetGroup = (data.groups || []).find((g: any) => g.id === groupId);
      if (!targetGroup || !isGroupOwnedByTrainer(trainer.id, targetGroup, data.courses)) {
        return res.status(403).json({
          success: false,
          error: 'Ù„Ø§ ÙŠÙ…ÙƒÙ†Ùƒ Ø¥Ø¶Ø§ÙØ© Ø·Ù„Ø§Ø¨ Ø¥Ù„Ø§ Ø¯Ø§Ø®Ù„ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø§Øª Ø§Ù„Ù…Ø®ØµØµØ© Ù„Ùƒ ÙÙ‚Ø·'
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
          error: `Ø§Ù„Ø·Ø§Ù„Ø¨ "${cleanName}" Ù…Ø³Ø¬Ù„ Ø¨Ø§Ù„ÙØ¹Ù„ ÙÙŠ Ù‡Ø°Ù‡ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø¨ÙƒÙˆØ¯ (${duplicate.code || '-'})`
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
        title: `ðŸ‘¤ Ø£Ø¶Ø§Ù Ø§Ù„Ù…Ø¯Ø±Ø¨ ${trainer.name} Ø·Ø§Ù„Ø¨Ø§Ù‹ Ø¬Ø¯ÙŠØ¯Ø§Ù‹`,
        message: `ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø·Ø§Ù„Ø¨ "${cleanName}" Ø¨ÙƒÙˆØ¯ (${generatedCode}) ÙÙŠ Ù…Ø¬Ù…ÙˆØ¹Ø© "${targetGroup.name}" ÙˆØªØ«Ø¨ÙŠØªÙ‡ Ø¶Ù…Ù† Ø·Ù„Ø§Ø¨ Ø§Ù„Ù…Ø¯Ø±Ø¨.`,
        linkView: 'trainees',
        branchId: effectiveBranchId,
        createdAt: nowIso,
        read: false,
        metadata: { traineeId: newId, traineeCode: generatedCode, groupId: targetGroup.id, trainerId: trainer.id }
      });

      await db.saveLocalOnly();
      await db.markCollectionsDirty(['trainees', 'groups', 'notifications'], true);

      res.json({
        success: true,
        trainee: sanitizeTraineeDTO(newTrainee, 'trainer'),
        code: generatedCode,
        message: `ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø·Ø§Ù„Ø¨ "${cleanName}" ÙˆØ¥ØµØ¯Ø§Ø± ÙƒÙˆØ¯Ù‡ (${generatedCode}) Ø¨Ù†Ø¬Ø§Ø­!`
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Trainer Creates New Group Under an Existing Course (with Automatic Center Coding + Arabic Course Support)
  router.post('/trainer-portal/create-group', requirePortalOrStaff('trainer', req => req.body?.trainerId), requireTrainerAcademic, async (req: Request, res: Response) => {
    try {
      const {
        trainerId,
        courseId,
        branchId,
        track,
        days,
        scheduleDays,
        startTime,
        endTime,
        roomName,
        whatsappGroupLink,
        notes
      } = req.body || {};

      if (!trainerId || !courseId) {
        return res.status(400).json({ success: false, error: 'ÙŠØ±Ø¬Ù‰ ØªØ­Ø¯ÙŠØ¯ Ø§Ù„Ù…Ø¯Ø±Ø¨ ÙˆØ§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©' });
      }

      const data = db.getData();
      const trainer = (data.trainers || []).find((t: any) => t.id === trainerId);
      if (!trainer) {
        return res.status(404).json({ success: false, error: 'Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…Ø¯Ø±Ø¨ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©' });
      }

      const allCourses = data.courses || [];
      let targetCourse = allCourses.find((c: any) => c.id === courseId || c.code === courseId);
      if (!targetCourse) {
        return res.status(404).json({ success: false, error: 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ© ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©' });
      }

      const requestedTrack: CurriculumTrack = track === 'arabic' ? 'arabic' : 'languages';
      let createdArabicCourse: any = null;

      // If Arabic curriculum track is requested and selected course is Languages, find or auto-create clean ICT*-A course
      if (requestedTrack === 'arabic') {
        const expectedArabicCode = resolveShortCourseKey(targetCourse, 'arabic');
        const existingArabicCourse = allCourses.find(
          (c: any) =>
            String(c.name || '').trim().toUpperCase() === expectedArabicCode ||
            String(c.code || '').trim().toUpperCase() === expectedArabicCode ||
            (c.grade && targetCourse.grade && c.grade === targetCourse.grade && c.track === 'arabic')
        );
        if (existingArabicCourse) {
          targetCourse = existingArabicCourse;
        } else {
          const newCourseId = 'crs-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5);
          createdArabicCourse = {
            id: newCourseId,
            name: expectedArabicCode,
            code: expectedArabicCode,
            category: targetCourse.category || 'Ù…Ø§Ø¯Ø© Ø§Ù„ÙƒÙ…Ø¨ÙŠÙˆØªØ±',
            grade: targetCourse.grade || '',
            programId: (targetCourse as any).programId || '',
            track: 'arabic',
            description: `${targetCourse.grade || targetCourse.name} â€” Ø§Ù„Ù…Ù†Ù‡Ø¬ Ø§Ù„Ø¹Ø±Ø¨ÙŠ`,
            hoursCount: targetCourse.hoursCount || 30,
            lecturesCount: targetCourse.lecturesCount || 10,
            feeAmount: targetCourse.feeAmount || 0,
            billingType: targetCourse.billingType || 'monthly',
            maxCapacity: targetCourse.maxCapacity || 12,
            trainerSharePercentage: targetCourse.trainerSharePercentage ?? 50,
            centerSharePercentage: targetCourse.centerSharePercentage ?? (100 - (targetCourse.trainerSharePercentage ?? 50)),
            branchId: branchId || targetCourse.branchId || trainer.branchId || 'branch-1',
            status: 'active'
          };
          await CourseRepo.create(newCourseId, createdArabicCourse);
          targetCourse = createdArabicCourse;
        }
      }

      const allBranches = data.branches || [];
      const effectiveBranchId =
        branchId ||
        (trainer.branchId && trainer.branchId !== 'all' ? trainer.branchId : '') ||
        targetCourse.branchId ||
        allBranches[0]?.id ||
        'branch-1';
      const branchObj = allBranches.find((b: any) => b.id === effectiveBranchId) || null;

      const coding = computeNextGroupIdentity({
        course: targetCourse,
        branch: branchObj,
        existingGroups: data.groups || [],
        track: requestedTrack
      });

      const cleanDays = Array.isArray(scheduleDays) && scheduleDays.length > 0
        ? scheduleDays
        : Array.isArray(days) && days.length > 0
        ? days
        : ['Ø§Ù„Ø³Ø¨Øª', 'Ø§Ù„Ø«Ù„Ø§Ø«Ø§Ø¡'];
      const cleanStart = String(startTime || '16:00').trim();
      const cleanEnd = String(endTime || '18:00').trim();
      const maxCap = branchObj?.name?.includes('Ø§Ù„Ù†Ø¬Ø§Ø­') ? 11 : 12;

      const newGroupId = 'grp-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5);
      const nowIso = new Date().toISOString();
      const newGroup: any = {
        id: newGroupId,
        code: coding.groupCode,
        name: coding.groupName,
        courseId: targetCourse.id,
        courseName: targetCourse.name,
        branchId: effectiveBranchId,
        grade: targetCourse.grade || '',
        track: requestedTrack,
        trainerId: trainer.id,
        trainerIds: [trainer.id],
        trainerName: trainer.name,
        trainerNames: [trainer.name],
        days: cleanDays,
        scheduleDays: cleanDays,
        startTime: cleanStart,
        endTime: cleanEnd,
        roomName: String(roomName || (branchObj?.name?.includes('Ø¨Ø¯Ø±') ? 'Ù…Ø¹Ù…Ù„ Ø¨Ø¯Ø±' : 'Ù…Ø¹Ù…Ù„ Ø§Ù„Ù†Ø¬Ø§Ø­')).trim(),
        hallName: String(roomName || (branchObj?.name?.includes('Ø¨Ø¯Ø±') ? 'Ù…Ø¹Ù…Ù„ Ø¨Ø¯Ø±' : 'Ù…Ø¹Ù…Ù„ Ø§Ù„Ù†Ø¬Ø§Ø­')).trim(),
        maxCapacity: maxCap,
        maxStudents: maxCap,
        whatsappGroupLink: String(whatsappGroupLink || '').trim(),
        notes: notes ? String(notes).trim() : `ØªÙ… ÙØªØ­ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© Ø¨ÙˆØ§Ø³Ø·Ø© Ø§Ù„Ù…Ø¯Ø±Ø¨ ${trainer.name}`,
        status: 'active',
        traineeIds: [],
        createdAt: nowIso,
        updatedAt: nowIso
      };

      await GroupRepo.create(newGroupId, newGroup);

      if (!Array.isArray(data.notifications)) data.notifications = [];
      data.notifications.unshift({
        id: 'notif-tr-grp-' + Date.now(),
        type: 'system',
        title: `ðŸ§© ÙØªØ­ Ø§Ù„Ù…Ø¯Ø±Ø¨ ${trainer.name} Ù…Ø¬Ù…ÙˆØ¹Ø© Ø¬Ø¯ÙŠØ¯Ø© (${coding.groupName})`,
        message: `ØªÙ… ØªÙƒÙˆÙŠØ¯ ÙˆØ¥Ø¶Ø§ÙØ© Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© "${coding.groupName}" Ø¨ÙƒÙˆØ¯ (${coding.groupCode}) Ø¹Ù„Ù‰ Ø¯ÙˆØ±Ø© ${targetCourse.name} (${requestedTrack === 'arabic' ? 'Ù…Ù†Ù‡Ø¬ Ø¹Ø±Ø¨ÙŠ' : 'Ù…Ù†Ù‡Ø¬ Ù„ØºØ§Øª'}).`,
        linkView: 'groups',
        branchId: effectiveBranchId,
        createdAt: nowIso,
        read: false,
        metadata: { groupId: newGroupId, groupCode: coding.groupCode, courseId: targetCourse.id, trainerId: trainer.id }
      });

      await db.saveLocalOnly();
      await db.markCollectionsDirty(
        createdArabicCourse ? ['courses', 'groups', 'notifications'] : ['groups', 'notifications'],
        true
      );

      res.json({
        success: true,
        group: newGroup,
        course: targetCourse,
        createdArabicCourse,
        coding,
        message: `ØªÙ… ÙØªØ­ ÙˆØªÙƒÙˆÙŠØ¯ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© (${coding.groupName} Â· ${coding.groupCode}) Ø¨Ù†Ø¬Ø§Ø­!`
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Update Group Academic Calendar Overrides (Blocked for Collector role)
  router.post('/trainer-portal/update-group-schedule', requirePortalOrStaff('trainer', req => req.body?.trainerId), requireTrainerAcademic, async (req: Request, res: Response) => {
    try {
      const { trainerId, groupId, monthlyScheduleOverrides } = req.body || {};
      if (!trainerId || !groupId || !monthlyScheduleOverrides) {
        return res.status(400).json({ success: false, error: 'Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¬Ø¯ÙˆÙ„ Ø£Ùˆ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø© ØºÙŠØ± Ù…ÙƒØªÙ…Ù„Ø©' });
      }
      const data = db.getData();
      const targetGroup = (data.groups || []).find((g: any) => g.id === groupId);
      if (!targetGroup || !isGroupOwnedByTrainer(trainerId, targetGroup, data.courses)) {
        return res.status(403).json({ success: false, error: 'ØºÙŠØ± Ù…ØµØ±Ø­ Ù„Ùƒ Ø¨ØªØ¹Ø¯ÙŠÙ„ Ø¬Ø¯ÙˆÙ„ Ù‡Ø°Ù‡ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø©' });
      }
      const updated = await GroupRepo.update(groupId, { monthlyScheduleOverrides });
      await db.saveLocalOnly();
      await db.markCollectionsDirty(['groups'], true);
      res.json({ success: true, group: updated });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Collect Subscription from Student (Trainer OR Branch Collector) & Issue Official Receipt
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
          selectedMonths,
          notes,
          nextDueDate,
          expectedMonthAmount,
          isPartialPayment,
          remainderAction,
          waivedAmount
        } = req.body || {};

        const payAmount = Number(amount);
        if (!trainerId || !traineeId || !Number.isFinite(payAmount) || payAmount <= 0) {
          return res.status(400).json({
            success: false,
            error: 'Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø­Ø³Ø§Ø¨ ÙˆØ§Ù„Ø·Ø§Ù„Ø¨ ÙˆØ§Ù„Ù…Ø¨Ù„Øº (Ø£ÙƒØ¨Ø± Ù…Ù† ØµÙØ±) Ù…Ø·Ù„ÙˆØ¨Ø© Ù„ØªØ³Ø¬ÙŠÙ„ Ø§Ù„ØªØ­ØµÙŠÙ„'
          });
        }

        const data = db.getData();
        const trainer = await TrainerRepo.getById(trainerId);
        if (!trainer) {
          return res.status(404).json({ success: false, error: 'Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…Ø¯Ø±Ø¨ Ø£Ùˆ Ø§Ù„Ù…Ø­Ø§Ø³Ø¨ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©' });
        }

        const isCollector = (trainer as any).portalRole === 'collector';
        const trainee = await TraineeRepo.getById(traineeId);
        if (!trainee) {
          return res.status(404).json({ success: false, error: 'Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø·Ø§Ù„Ø¨ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©' });
        }

        const allGroups = await GroupRepo.getAll().catch(() => data.groups || []);
        const allCourses = await CourseRepo.getAll().catch(() => data.courses || []);
        const allTrainers = await TrainerRepo.getAll().catch(() => data.trainers || []);

        if (isCollector) {
          const branchScope = trainer.branchId && trainer.branchId !== 'all' ? trainer.branchId : 'all';
          if (branchScope !== 'all' && trainee.branchId && trainee.branchId !== branchScope) {
            return res.status(403).json({
              success: false,
              error: 'ØºÙŠØ± Ù…ØµØ±Ø­ Ù„Ù„Ù…Ø­Ø§Ø³Ø¨ Ø¨ØªØ­ØµÙŠÙ„ Ø§Ø´ØªØ±Ø§Ùƒ Ø·Ø§Ù„Ø¨ Ù…Ù† ÙØ±Ø¹ Ø®Ø§Ø±Ø¬ Ù†Ø·Ø§Ù‚ ØµÙ„Ø§Ø­ÙŠØªÙ‡'
            });
          }
        } else if (!isTraineeOwnedByTrainer(trainer.id, trainee, allGroups)) {
          return res.status(403).json({
            success: false,
            error: 'ØºÙŠØ± Ù…ØµØ±Ø­ Ù„Ù„Ù…Ø¯Ø±Ø¨ Ø¨ØªØ­ØµÙŠÙ„ Ø§Ø´ØªØ±Ø§Ùƒ Ù…Ù† Ø·Ø§Ù„Ø¨ ØºÙŠØ± Ù…Ø³Ø¬Ù„ Ø¶Ù…Ù† Ù…Ø¬Ù…ÙˆØ¹Ø§ØªÙ‡'
          });
        }

        const allowedMethods = ['cash', 'vodafone_cash', 'instapay', 'bank_transfer', 'visa'];
        const cleanMethod = allowedMethods.includes(String(paymentMethod || 'cash'))
          ? String(paymentMethod || 'cash')
          : 'cash';

        const group = trainee.groupId ? allGroups.find((g: any) => g.id === trainee.groupId) : null;
        const course = allCourses.find(
          (c: any) => c.id === (trainee.courseId || group?.courseId) || (trainee.courseName && c.name === trainee.courseName)
        );

        // Determine teaching trainer so trainer % share ALWAYS goes to the teaching instructor (not collector!)
        let actualTrainerId: string | undefined =
          (trainee as any).trainerId || group?.trainerId || course?.trainerId || (!isCollector ? trainer.id : undefined);
        if (actualTrainerId === trainer.id && isCollector) {
          actualTrainerId = group?.trainerId || course?.trainerId || undefined;
        }
        const actualTrainer = actualTrainerId
          ? allTrainers.find((x: any) => x.id === actualTrainerId && x.portalRole !== 'collector')
          : undefined;
        if (!actualTrainer && isCollector) {
          actualTrainerId = undefined;
        }

        let receiptNumber = `${isCollector ? 'ACC' : 'TR'}${Date.now().toString().slice(-7)}`;
        try {
          const studentPayments = await PaymentRepo.getByTraineeId(trainee.id);
          const nextNum = studentPayments.length + 1;
          if (group?.code && trainee.code) {
            const cleanGroupCode = String(group.code).replace(/-/g, '');
            const cleanTraineeCode = String(trainee.code).replace(/-/g, '');
            receiptNumber = `REC${cleanGroupCode}${cleanTraineeCode}${nextNum}`;
          } else if (trainee.code) {
            const cleanTraineeCode = String(trainee.code).replace(/-/g, '');
            receiptNumber = `REC${isCollector ? 'AC' : 'TR'}${cleanTraineeCode}${nextNum}`;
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

        const defaultBillingLabel = formatYearMonthNameServer(getActiveBillingMonthKey(now));
        const rawMonths: string[] = Array.isArray(selectedMonths) && selectedMonths.length > 0
          ? selectedMonths
          : [targetMonth || defaultBillingLabel];
        const requestedKeys = extractAllYearMonthKeys(rawMonths, now);
        const paymentPaidMonths = requestedKeys.length > 0
          ? requestedKeys.map(formatYearMonthNameServer)
          : [String(targetMonth || defaultBillingLabel).trim()];
        const currentTargetMonth = paymentPaidMonths.length > 1
          ? paymentPaidMonths.join(' + ')
          : String(targetMonth || paymentPaidMonths[0] || defaultBillingLabel).trim();

        const calculatedNextDueDate = resolvePaymentNextDueDate(
          currentTargetMonth,
          paymentPaidMonths,
          nextDueDate,
          now
        );

        const isStudentExempt = Boolean(trainee.isExempt);
        const cleanRemainderAction: 'waive' | 'carry_debt' | undefined =
          remainderAction === 'waive' || remainderAction === 'carry_debt' ? remainderAction : undefined;
        const cleanIsPartial = Boolean(isPartialPayment || cleanRemainderAction);
        const cleanWaivedAmount = cleanRemainderAction === 'waive' ? Math.max(0, Number(waivedAmount) || 0) : 0;
        const cleanExpectedMonthAmount =
          expectedMonthAmount !== undefined ? Math.max(0, Number(expectedMonthAmount) || 0) : undefined;

        const payment: any = {
          id: 'pay-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5),
          receiptNumber,
          date: currentDateStr,
          time: currentTimeStr,
          traineeId: trainee.id,
          traineeName: trainee.fullName,
          traineeCode: trainee.code,
          trainerId: actualTrainer?.id || actualTrainerId || undefined,
          trainerName: actualTrainer?.name || (trainee as any).trainerName || '',
          trainerCode: actualTrainer?.code || (trainee as any).trainerCode || '',
          courseId: trainee.courseId || group?.courseId || '',
          courseName: course?.name || trainee.courseName || 'Ø¯ÙˆØ±Ø© ØªØ¯Ø±ÙŠØ¨ÙŠØ©',
          branchId: trainee.branchId || group?.branchId || (trainer.branchId !== 'all' ? trainer.branchId : 'branch-1'),
          groupName: group?.name || trainee.groupName || '',
          groupId: trainee.groupId || group?.id || '',
          amount: payAmount,
          paymentMethod: cleanMethod,
          receivedByUserId: trainer.id,
          receivedByUserName: isCollector ? `ØªØ­ØµÙŠÙ„ Ù…Ø§Ù„ÙŠ: ${trainer.name}` : `ØªØ­ØµÙŠÙ„ Ø§Ù„Ù…Ø¯Ø±Ø¨: ${trainer.name}`,
          collectedVia: isCollector ? 'collector_portal' : 'trainer_portal',
          collectedByTrainerId: trainer.id,
          collectedByTrainerName: trainer.name,
          targetMonth: currentTargetMonth,
          parentPhone: trainee.parentPhone || trainee.phone || '',
          traineePhone: trainee.phone || '',
          previousDebt: 0,
          discountAmount: Number(trainee.discountAmount || 0),
          isExempt: isStudentExempt,
          nextDueDate: calculatedNextDueDate,
          paidMonths: paymentPaidMonths,
          ...(cleanExpectedMonthAmount !== undefined ? { expectedMonthAmount: cleanExpectedMonthAmount } : {}),
          ...(cleanIsPartial ? { isPartialPayment: true } : {}),
          ...(cleanRemainderAction ? { remainderAction: cleanRemainderAction } : {}),
          ...(cleanWaivedAmount > 0 ? { waivedAmount: cleanWaivedAmount } : {}),
          notes: notes
            ? String(notes).trim()
            : `ØªØ­ØµÙŠÙ„ Ø§Ø´ØªØ±Ø§Ùƒ ${currentTargetMonth} Ø¹Ø¨Ø± ${isCollector ? 'Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ù…Ø­Ø§Ø³Ø¨ Ø§Ù„Ù…Ø§Ù„ÙŠ' : 'Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ù…Ø¯Ø±Ø¨'}`,
          createdAt: now.toISOString(),
          status: 'approved',
          gdriveSyncStatus: 'synced'
        };

        await PaymentRepo.create(payment.id, payment);

        const existingKeys = extractAllYearMonthKeys(trainee.paidMonths || [], now);
        const isCarryDebtPartial =
          cleanRemainderAction === 'carry_debt' || (cleanIsPartial && cleanRemainderAction !== 'waive');
        const mergedKeys = isCarryDebtPartial
          ? existingKeys
          : Array.from(new Set([...existingKeys, ...requestedKeys])).sort();
        const updatedPaidMonths = mergedKeys.length > 0
          ? mergedKeys.map(formatYearMonthNameServer)
          : isCarryDebtPartial
          ? [...(trainee.paidMonths || [])]
          : Array.from(new Set([...(trainee.paidMonths || []), ...paymentPaidMonths]));

        const newPaid = Number(trainee.paidAmount || 0) + payAmount;
        const studentAllPayments = await PaymentRepo.getByTraineeId(trainee.id).catch(() => [payment]);
        const ledger = computeTraineeMonthlyLedgerServer(
          { ...trainee, paidAmount: newPaid, paidMonths: updatedPaidMonths },
          allCourses,
          allGroups,
          studentAllPayments,
          now
        );

        const traineeUpdates: any = {
          paidAmount: newPaid,
          remainingAmount: isStudentExempt ? 0 : ledger.totalDue,
          nextPaymentDueDate: ledger.nextPaymentDueDate || calculatedNextDueDate,
          lastPaymentDate: currentDateStr,
          lastReceiptNumber: receiptNumber,
          paidMonths: ledger.paidMonthNames
        };
        if (!trainee.feeAmount && course?.feeAmount) {
          traineeUpdates.feeAmount = Number(course.feeAmount);
        }

        const updatedTrainee = await TraineeRepo.update(trainee.id, traineeUpdates);
        db.recalculateTrainerFinances();

        if (!Array.isArray(data.notifications)) data.notifications = [];
        data.notifications.unshift({
          id: 'notif-tr-pay-' + Date.now(),
          type: 'system',
          title: `ðŸ’° ${isCollector ? 'ØªØ­ØµÙŠÙ„ Ù…Ø§Ù„ÙŠ Ø¬Ø¯ÙŠØ¯' : 'ØªØ­ØµÙŠÙ„ Ø§Ø´ØªØ±Ø§Ùƒ Ø¹Ø¨Ø± Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ù…Ø¯Ø±Ø¨'} (${trainer.name})`,
          message: `Ù‚Ø§Ù… ${isCollector ? 'Ø§Ù„Ù…Ø­Ø§Ø³Ø¨' : 'Ø§Ù„Ù…Ø¯Ø±Ø¨'} ${trainer.name} Ø¨ØªØ­ØµÙŠÙ„ Ù…Ø¨Ù„Øº ${payAmount} Ø¬.Ù… Ù…Ù† Ø§Ù„Ø·Ø§Ù„Ø¨ "${trainee.fullName}" (${trainee.code || '-'}) Ø¹Ù† ${currentTargetMonth} - Ø¥ÙŠØµØ§Ù„ Ø±Ù‚Ù… (${receiptNumber}).`,
          linkView: 'finance',
          branchId: payment.branchId,
          createdAt: now.toISOString(),
          read: false,
          metadata: {
            paymentId: payment.id,
            receiptNumber,
            traineeId: trainee.id,
            groupId: trainee.groupId,
            trainerId: payment.trainerId || trainer.id,
            collectedByTrainerId: trainer.id,
            amount: payAmount
          }
        });

        await db.saveLocalOnly();
        await db.markCollectionsDirty(['notifications'], true).catch(() => {});

        db.logAudit({
          userId: trainer.id,
          userName: isCollector ? `Ø§Ù„Ù…Ø­ØµÙ„: ${trainer.name}` : `Ø§Ù„Ù…Ø¯Ø±Ø¨: ${trainer.name}`,
          action: isCollector ? 'ØªØ­ØµÙŠÙ„ Ø§Ø´ØªØ±Ø§Ùƒ Ø·Ø§Ù„Ø¨ ÙˆØ¥ØµØ¯Ø§Ø± Ø¥ÙŠØµØ§Ù„ (Ø­Ø³Ø§Ø¨ Ø§Ù„ØªØ­ØµÙŠÙ„)' : 'ØªØ­ØµÙŠÙ„ Ø§Ø´ØªØ±Ø§Ùƒ Ø·Ø§Ù„Ø¨ ÙˆØ¥ØµØ¯Ø§Ø± Ø¥ÙŠØµØ§Ù„ (Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ù…Ø¯Ø±Ø¨)',
          entity: 'Ø§Ù„Ø®Ø²ÙŠÙ†Ø©',
          entityId: payment.id,
          branchId: payment.branchId,
          details: `Ø­ØµÙ„ ${trainer.name} Ù…Ø¨Ù„Øº ${payAmount} Ø¬.Ù… Ù…Ù† Ø§Ù„Ø·Ø§Ù„Ø¨ ${trainee.fullName} (${trainee.code}) Ø¹Ù† ${currentTargetMonth} Ø¨Ø³Ù†Ø¯ ${receiptNumber}`
        });

        res.json({
          success: true,
          payment,
          trainee: {
            ...sanitizeTraineeDTO(updatedTrainee || { ...trainee, ...traineeUpdates }, isCollector ? 'collector' : 'trainer'),
            ...buildTrainerFeeSnapshot(updatedTrainee || { ...trainee, ...traineeUpdates }, allCourses, allGroups, studentAllPayments)
          },
          message: `ØªÙ… ØªØ³Ø¬ÙŠÙ„ ØªØ­ØµÙŠÙ„ ${payAmount} Ø¬.Ù… Ø¹Ù† (${currentTargetMonth}) ÙˆØ¥ØµØ¯Ø§Ø± Ø§Ù„Ø¥ÙŠØµØ§Ù„ Ø±Ù‚Ù… (${receiptNumber}) Ø¨Ù†Ø¬Ø§Ø­ âœ…`
        });
      } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
      }
    }
  );

  // Trainer & Collector Collection Report Endpoint (Today / Yesterday / Week / Month / Custom Date Range + Share Split)
  router.get(
    '/trainer-portal/collections-report/:trainerId',
    requirePortalOrStaff('trainer', req => req.params.trainerId),
    async (req: Request, res: Response) => {
      try {
        const { trainerId } = req.params;
        const trainers = await TrainerRepo.getAll();
        let trainer: any = trainers.find(
          (t: any) => t.id === trainerId || (t.code && t.code.toLowerCase() === trainerId.toLowerCase())
        );
        if (!trainer) {
          const staffUsers = (db.getData()?.users || []) as any[];
          const staff = staffUsers.find((u) => u && (u.id === trainerId || u.username === trainerId));
          if (staff) {
            const isTop = ['super_admin', 'admin', 'branch_manager'].includes(staff.role);
            trainer = {
              id: staff.id,
              name: staff.fullName || staff.username,
              branchId: staff.branchId || 'all',
              portalRole: isTop ? 'dual' : staff.role === 'accountant' ? 'collector' : 'trainer'
            };
          }
        }
        if (!trainer) {
          return res.status(404).json({ success: false, error: 'Ø§Ù„Ø­Ø³Ø§Ø¨ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯' });
        }

        const authUser = (req as AuthenticatedRequest).user;
        const isDual =
          (trainer as any).portalRole === 'dual' ||
          authUser?.portalRole === 'dual' ||
          ['super_admin', 'admin'].includes(authUser?.role || '');
        const isCollector = isDual || (trainer as any).portalRole === 'collector' || authUser?.portalRole === 'collector';
        const branchScope = trainer.branchId && trainer.branchId !== 'all' ? trainer.branchId : 'all';
        // Enforce RBAC: regular trainer-only user CANNOT request 'all' branch financial reports
        const requestedScope = String(req.query.scope || (isCollector ? 'all' : 'mine'));
        if (requestedScope === 'all' && !isCollector) {
          return res.status(403).json({
            success: false,
            error: '403 Forbidden: Ø¹Ø±Ø¶ Ø§Ù„ØªØ­ØµÙŠÙ„ Ø§Ù„Ø¹Ø§Ù… Ù„Ù„ÙØ±Ø¹ Ù…Ù‚ØªØµØ± Ø¹Ù„Ù‰ Ø§Ù„Ù…Ø­Ø§Ø³Ø¨ Ø£Ùˆ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© ÙÙ‚Ø·.'
          });
        }
        const scopeMode = isCollector ? requestedScope : 'mine';

        const period = String(req.query.period || 'today');
        const groupId = String(req.query.groupId || 'all');
        const paymentMethod = String(req.query.paymentMethod || 'all');
        const filterTrainerId = String(req.query.filterTrainerId || 'all');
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

        const [allPayments, allGroups, allCourses, allAttendance, allTrainees] = await Promise.all([
          PaymentRepo.getAll().catch(() => []),
          GroupRepo.getAll().catch(() => db.getData().groups || []),
          CourseRepo.getAll().catch(() => db.getData().courses || []),
          AttendanceRepo.getAll().catch(() => db.getData().attendance || []),
          TraineeRepo.getAll().catch(() => db.getData().trainees || [])
        ]);
        const sessionCountsByGroup = buildGroupSessionCountsByTrainer(allAttendance);

        let filtered = (allPayments || []).filter((p: any) => {
          if (!p || p.status === 'rejected' || p.status === 'pending') return false;
          if (isCollector && scopeMode === 'all') {
            return branchScope === 'all' || p.branchId === branchScope;
          }
          return isPaymentCollectedByTrainer(p, trainer.id);
        });

        if (fromDate) filtered = filtered.filter((p: any) => String(p.date || '') >= fromDate);
        if (toDate) filtered = filtered.filter((p: any) => String(p.date || '') <= toDate);
        if (groupId && groupId !== 'all') filtered = filtered.filter((p: any) => p.groupId === groupId);
        if (paymentMethod && paymentMethod !== 'all') {
          filtered = filtered.filter((p: any) => p.paymentMethod === paymentMethod);
        }
        if (filterTrainerId && filterTrainerId !== 'all') {
          filtered = filtered.filter((p: any) => {
            if (p.trainerId === filterTrainerId) return true;
            const alloc = computePaymentTrainerAllocation(p, {
              groups: allGroups,
              courses: allCourses,
              trainers,
              trainees: allTrainees,
              sessionCountsByGroup
            });
            return alloc.shares.some((s) => s.trainerId === filterTrainerId);
          });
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
        const byTrainerMap: Record<string, {
          trainerId: string;
          trainerName: string;
          trainerCode: string;
          percentage: number;
          collectedTotal: number;
          trainerShare: number;
          centerShare: number;
          count: number;
        }> = {};
        let totalAmount = 0;

        for (const p of filtered) {
          const amt = Number(p.amount) || 0;
          totalAmount += amt;
          const m = p.paymentMethod || 'cash';
          byMethod[m] = (byMethod[m] || 0) + amt;
          const gKey = p.groupId || 'general';
          if (!byGroupMap[gKey]) {
            byGroupMap[gKey] = {
              groupName: p.groupName || 'ØªØ­ØµÙŠÙ„Ø§Øª Ø¹Ø§Ù…Ø©',
              count: 0,
              total: 0
            };
          }
          byGroupMap[gKey].count += 1;
          byGroupMap[gKey].total += amt;

          const alloc = computePaymentTrainerAllocation(p, {
            groups: allGroups,
            courses: allCourses,
            trainers,
            trainees: allTrainees,
            sessionCountsByGroup
          });

          if (alloc.shares.length === 0) {
            const unKey = 'unassigned';
            if (!byTrainerMap[unKey]) {
              byTrainerMap[unKey] = {
                trainerId: unKey,
                trainerName: p.trainerName || 'Ø¥ÙŠØ±Ø§Ø¯ Ù…Ø¨Ø§Ø´Ø± Ù„Ù„Ù…Ø±ÙƒØ²',
                trainerCode: p.trainerCode || 'â€”',
                percentage: 0,
                collectedTotal: 0,
                trainerShare: 0,
                centerShare: 0,
                count: 0
              };
            }
            byTrainerMap[unKey].collectedTotal += amt;
            byTrainerMap[unKey].centerShare += amt;
            byTrainerMap[unKey].count += 1;
          } else {
            const totalPoolPct = alloc.shares.reduce((s, x) => s + x.pct, 0) || 1;
            let runningCollected = 0;
            let runningCenter = 0;
            alloc.shares.forEach((share, idx) => {
              const resolvedTr = trainers.find((t: any) => t.id === share.trainerId);
              if (!byTrainerMap[share.trainerId]) {
                byTrainerMap[share.trainerId] = {
                  trainerId: share.trainerId,
                  trainerName: share.trainerName,
                  trainerCode: share.trainerCode || resolvedTr?.code || 'â€”',
                  percentage: share.pct,
                  collectedTotal: 0,
                  trainerShare: 0,
                  centerShare: 0,
                  count: 0
                };
              }
              const isLast = idx === alloc.shares.length - 1;
              const ratio = alloc.shares.length === 1 ? 1 : share.pct / totalPoolPct;
              const partCollected = isLast ? Math.max(0, amt - runningCollected) : Math.round(amt * ratio);
              const partCenter = isLast ? Math.max(0, alloc.centerShare - runningCenter) : Math.round(alloc.centerShare * ratio);
              runningCollected += partCollected;
              runningCenter += partCenter;

              byTrainerMap[share.trainerId].collectedTotal += partCollected;
              byTrainerMap[share.trainerId].trainerShare += share.amount;
              byTrainerMap[share.trainerId].centerShare += partCenter;
              byTrainerMap[share.trainerId].count += 1;
            });
          }
        }

        res.json({
          success: true,
          trainerId: trainer.id,
          trainerName: trainer.name,
          portalRole: isCollector ? 'collector' : 'trainer',
          scope: scopeMode,
          period,
          dateRange: { fromDate, toDate },
          summary: {
            totalAmount,
            count: filtered.length,
            byMethod,
            byGroup: Object.values(byGroupMap),
            byTrainer: Object.values(byTrainerMap)
          },
          payments: filtered
        });
      } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
      }
    }
  );

  // Direct Trainer -> Admin messaging (0 Firestore quota, instant bell notification)
  router.post(
    '/trainer-portal/send-admin-message',
    requirePortalOrStaff('trainer', (req) => req.body?.trainerId),
    async (req: Request, res: Response) => {
      try {
        const { trainerId, message } = req.body || {};
        if (!trainerId || !String(message || '').trim()) {
          return res.status(400).json({ success: false, error: 'Ù†Øµ Ø§Ù„Ø±Ø³Ø§Ù„Ø© ÙˆÙ…Ø¹Ø±Ù Ø§Ù„Ù…Ø¯Ø±Ø¨ Ù…Ø·Ù„ÙˆØ¨Ø§Ù†' });
        }
        const data = db.getData();
        if (!Array.isArray(data.portalMessages)) data.portalMessages = [];
        const trainer = (data.trainers || []).find((t: any) => t.id === trainerId || t.code === trainerId);
        const nowIso = new Date().toISOString();
        const newMsg = {
          id: 'msg-tr-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
          traineeId: '',
          trainerId: trainer?.id || trainerId,
          trainerName: trainer?.name || 'Ù…Ø¯Ø±Ø¨',
          recipientId: 'admin',
          recipientType: 'admin',
          portalSource: 'trainer',
          senderRole: 'trainer',
          senderName: trainer?.name || 'Ù…Ø¯Ø±Ø¨',
          message: String(message).trim(),
          messageType: 'message',
          read: false,
          isRead: false,
          createdAt: nowIso
        };
        data.portalMessages.push(newMsg);

        if (!Array.isArray(data.notifications)) data.notifications = [];
        const notif = {
          id: 'notif-trmsg-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
          type: 'message',
          title: `ðŸ‘¨â€ðŸ« Ø±Ø³Ø§Ù„Ø© Ù…Ù† Ø§Ù„Ù…Ø¯Ø±Ø¨: ${newMsg.trainerName}`,
          message: newMsg.message.slice(0, 120),
          linkView: 'messages',
          createdAt: nowIso,
          read: false,
          isRead: false,
          metadata: { trainerId: newMsg.trainerId }
        };
        data.notifications.unshift(notif);
        if (data.notifications.length > 100) data.notifications = data.notifications.slice(0, 100);
        await db.saveLocalOnly().catch(() => {});
        await db.markCollectionsDirty(['portalMessages'], true).catch(() => {});
        syncNotificationDeltaToFirestore({ notification: notif }).catch(() => false);
        broadcastLabEvent('notif:updated', { notification: notif });
        recordPortalActivity({
          type: 'message',
          actorRole: 'trainer',
          actorId: newMsg.trainerId,
          actorName: newMsg.trainerName,
          actorCode: trainer?.code,
          detail: `Ø±Ø³Ø§Ù„Ø© Ø¥Ù„Ù‰ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©: ${newMsg.message.slice(0, 80)}`,
          linkView: 'messages'
        });

        res.json({ success: true, message: newMsg });
      } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
      }
    }
  );

  // ==========================================
  // Substitute / Backup Trainer Assignments (Ù…Ø¯Ø±Ø¨ Ø§Ø­ØªÙŠØ§Ø·ÙŠ / Ø¨Ø¯ÙŠÙ„)
  // Full academic permissions for 1 session, full day, or date range + optional follow-up grading access
  // ==========================================
  router.get(
    '/trainer-portal/substitute-assignments',
    requirePortalOrStaff('trainer'),
    (req: AuthenticatedRequest, res: Response) => {
      try {
        const list = getSubstituteList();
        const role = req.user?.role || '';
        const isStaff = ['super_admin', 'admin', 'branch_manager', 'admin_staff', 'accountant', 'receptionist'].includes(role);
        const requestedTrainerId = isStaff
          ? String(req.query.trainerId || '').trim()
          : String(req.user?.trainerId || '').trim();
        const filtered = isStaff && !requestedTrainerId
          ? list
          : list.filter(
              (a) => a.substituteTrainerId === requestedTrainerId || a.originalTrainerId === requestedTrainerId
            );
        res.json({ success: true, assignments: filtered });
      } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
      }
    }
  );

  router.post(
    '/trainer-portal/substitute-assignments',
    requirePortalOrStaff('trainer'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const {
          substituteTrainerId,
          originalTrainerId,
          groupIds,
          scope,
          startDate,
          endDate,
          sessionTitle,
          notes,
          allowReopenLater,
          expiresAt
        } = req.body || {};

        if (!substituteTrainerId || !Array.isArray(groupIds) || groupIds.length === 0) {
          return res.status(400).json({
            success: false,
            error: 'ÙŠØ±Ø¬Ù‰ Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ù…Ø¯Ø±Ø¨ Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠ ÙˆØªØ­Ø¯ÙŠØ¯ Ù…Ø¬Ù…ÙˆØ¹Ø© ÙˆØ§Ø­Ø¯Ø© Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„'
          });
        }

        const role = req.user?.role || '';
        const isStaff = ['super_admin', 'admin', 'branch_manager', 'admin_staff'].includes(role);
        const actingTrainerId = req.user?.trainerId || '';
        const data = db.getData();
        const allGroups = data.groups || [];
        const allTrainers = data.trainers || [];

        const cleanGroupIds = Array.from(new Set(groupIds.map((g: any) => String(g).trim()).filter(Boolean)));
        if (!isStaff) {
          // A regular trainer may only delegate groups they own
          const unauthorized = cleanGroupIds.some((gid) => {
            const grp = allGroups.find((g: any) => g.id === gid);
            return !grp || !isGroupOwnedByTrainer(actingTrainerId, grp, data.courses);
          });
          if (unauthorized) {
            return res.status(403).json({
              success: false,
              error: 'ÙŠÙ…ÙƒÙ†Ùƒ ÙÙ‚Ø· ØªÙƒÙ„ÙŠÙ Ù…Ø¯Ø±Ø¨ Ø¨Ø¯ÙŠÙ„ Ù„Ù„Ù…Ø¬Ù…ÙˆØ¹Ø§Øª Ø§Ù„Ù…Ø³Ù†Ø¯Ø© Ø¥Ù„ÙŠÙƒ'
            });
          }
        }

        const subTrainer = allTrainers.find((t: any) => t.id === substituteTrainerId);
        if (!subTrainer) {
          return res.status(404).json({ success: false, error: 'Ø§Ù„Ù…Ø¯Ø±Ø¨ Ø§Ù„Ø¨Ø¯ÙŠÙ„ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯' });
        }
        const resolvedOriginalId = String(originalTrainerId || (!isStaff ? actingTrainerId : '') || '').trim();
        const origTrainer = resolvedOriginalId
          ? allTrainers.find((t: any) => t.id === resolvedOriginalId)
          : null;

        const todayStr = new Date().toISOString().slice(0, 10);
        const safeStart = /^\d{4}-\d{2}-\d{2}$/.test(String(startDate || '')) ? String(startDate) : todayStr;
        const safeEnd = /^\d{4}-\d{2}-\d{2}$/.test(String(endDate || '')) ? String(endDate) : safeStart;
        const safeScope = scope === 'full_day' || scope === 'date_range' ? scope : 'single_session';

        const newAssignment: SubstituteAssignmentRecord = {
          id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          substituteTrainerId: subTrainer.id,
          substituteTrainerName: subTrainer.name || subTrainer.fullName || 'Ù…Ø¯Ø±Ø¨',
          originalTrainerId: resolvedOriginalId || undefined,
          originalTrainerName: origTrainer?.name || origTrainer?.fullName || (isStaff ? 'Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø±ÙƒØ²' : undefined),
          groupIds: cleanGroupIds,
          scope: safeScope,
          startDate: safeStart,
          endDate: safeEnd >= safeStart ? safeEnd : safeStart,
          sessionTitle: String(sessionTitle || '').trim().slice(0, 160),
          notes: String(notes || '').trim().slice(0, 500),
          allowGradingAndPoints: true,
          allowReopenLater: allowReopenLater !== false,
          status: 'active',
          expiresAt: /^\d{4}-\d{2}-\d{2}$/.test(String(expiresAt || '')) ? String(expiresAt) : undefined,
          createdByName: req.user?.name || origTrainer?.name || 'Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©',
          createdAt: new Date().toISOString()
        };

        const current = getSubstituteList();
        const nextList = [newAssignment, ...current].slice(0, 300);
        await saveSubstituteList(nextList);

        // Notify the substitute trainer in portal messages / notifications
        try {
          const groupNames = cleanGroupIds
            .map((gid) => allGroups.find((g: any) => g.id === gid)?.name || gid)
            .slice(0, 4)
            .join('ØŒ ');
          if (!data.notifications) data.notifications = [];
          const notif = {
            id: `notif_sub_${Date.now()}`,
            type: 'system',
            title: `ðŸ”„ ØªÙƒÙ„ÙŠÙ Ø§Ø­ØªÙŠØ§Ø·ÙŠ Ø¬Ø¯ÙŠØ¯: ${newAssignment.substituteTrainerName}`,
            message: `ØªÙ… ØªÙƒÙ„ÙŠÙÙ‡ Ø¨ØªØºØ·ÙŠØ© (${groupNames}) Ù…Ù† ${newAssignment.startDate}${newAssignment.endDate !== newAssignment.startDate ? ` Ø¥Ù„Ù‰ ${newAssignment.endDate}` : ''}${newAssignment.sessionTitle ? ` â€” ${newAssignment.sessionTitle}` : ''}`,
            linkView: 'trainers',
            createdAt: new Date().toISOString(),
            read: false,
            isRead: false
          };
          data.notifications.unshift(notif);
          syncNotificationDeltaToFirestore({ notification: notif }).catch(() => false);
          broadcastLabEvent('notif:updated', { notification: notif });
        } catch {}

        res.json({ success: true, assignment: newAssignment });
      } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
      }
    }
  );

  router.patch(
    '/trainer-portal/substitute-assignments/:id',
    requirePortalOrStaff('trainer'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { id } = req.params;
        const list = getSubstituteList();
        const idx = list.findIndex((a) => a.id === id);
        if (idx === -1) {
          return res.status(404).json({ success: false, error: 'Ø§Ù„ØªÙƒÙ„ÙŠÙ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯' });
        }
        const existing = list[idx];
        const role = req.user?.role || '';
        const isStaff = ['super_admin', 'admin', 'branch_manager', 'admin_staff'].includes(role);
        if (!isStaff && existing.originalTrainerId !== req.user?.trainerId) {
          return res.status(403).json({ success: false, error: 'Ù„ÙŠØ³ Ù„Ø¯ÙŠÙƒ ØµÙ„Ø§Ø­ÙŠØ© ØªØ¹Ø¯ÙŠÙ„ Ù‡Ø°Ø§ Ø§Ù„ØªÙƒÙ„ÙŠÙ' });
        }

        const { status, allowReopenLater, endDate, expiresAt, notes, sessionTitle } = req.body || {};
        const updated: SubstituteAssignmentRecord = {
          ...existing,
          status: status === 'revoked' || status === 'completed' || status === 'active' ? status : existing.status,
          allowReopenLater: typeof allowReopenLater === 'boolean' ? allowReopenLater : existing.allowReopenLater,
          endDate: /^\d{4}-\d{2}-\d{2}$/.test(String(endDate || '')) ? String(endDate) : existing.endDate,
          expiresAt: expiresAt === '' ? undefined : (/^\d{4}-\d{2}-\d{2}$/.test(String(expiresAt || '')) ? String(expiresAt) : existing.expiresAt),
          notes: typeof notes === 'string' ? notes.trim().slice(0, 500) : existing.notes,
          sessionTitle: typeof sessionTitle === 'string' ? sessionTitle.trim().slice(0, 160) : existing.sessionTitle
        };
        const nextList = [...list];
        nextList[idx] = updated;
        await saveSubstituteList(nextList);
        res.json({ success: true, assignment: updated });
      } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
      }
    }
  );

  router.delete(
    '/trainer-portal/substitute-assignments/:id',
    requirePortalOrStaff('trainer'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { id } = req.params;
        const list = getSubstituteList();
        const existing = list.find((a) => a.id === id);
        if (!existing) {
          return res.status(404).json({ success: false, error: 'Ø§Ù„ØªÙƒÙ„ÙŠÙ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯' });
        }
        const role = req.user?.role || '';
        const isStaff = ['super_admin', 'admin', 'branch_manager', 'admin_staff'].includes(role);
        if (!isStaff && existing.originalTrainerId !== req.user?.trainerId) {
          return res.status(403).json({ success: false, error: 'Ù„ÙŠØ³ Ù„Ø¯ÙŠÙƒ ØµÙ„Ø§Ø­ÙŠØ© Ø­Ø°Ù Ù‡Ø°Ø§ Ø§Ù„ØªÙƒÙ„ÙŠÙ' });
        }
        const nextList = list.filter((a) => a.id !== id);
        await saveSubstituteList(nextList);
        res.json({ success: true });
      } catch (err: any) {
        res.status(500).json({ success: false, error: err.message });
      }
    }
  );

  return router;
}
