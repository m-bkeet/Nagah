import { AttendanceRecord, Course, Group, Payment, Trainee, Trainer } from '../types';

export const DEFAULT_COURSE_TRAINER_SHARE_PCT = 50;
export const DEFAULT_GUEST_TRAINER_SHARE_PCT = 40;

function toValidPercentage(val: unknown): number | undefined {
  if (val === undefined || val === null || val === '') return undefined;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0 || num > 100) return undefined;
  return num;
}

/**
 * Resolves the effective trainer share percentage using strict canonical precedence:
 *   1. Session / one-day guest-code override (`sessionOrGuestOverridePct`, or 40% if flagged as guest session without custom %)
 *   2. Per-trainer override (`trainer.trainerSharePercentage` / percentage `commissionRate` / `commissionValue`, or 40% if `trainer.isGuestTrainer`)
 *   3. Group / Course default (`course.trainerSharePercentage` -> 50%)
 */
export function resolveEffectiveTrainerSharePercentage(opts: {
  sessionOrGuestOverridePct?: number | null;
  isGuestOrOneDaySession?: boolean;
  trainer?: Partial<Trainer> | null;
  course?: Partial<Course> | null;
  groupCenterSharePct?: number | null;
}): number {
  // 1. Session / one-day guest-code override
  const sessionPct = toValidPercentage(opts.sessionOrGuestOverridePct);
  if (sessionPct !== undefined) {
    return sessionPct;
  }
  const tr = opts.trainer;
  const isGuest =
    Boolean(opts.isGuestOrOneDaySession) ||
    Boolean(tr?.isGuestTrainer) ||
    Boolean(tr?.guestAccessCode) ||
    (typeof tr?.id === 'string' && tr.id.startsWith('tst-'));

  const trainerExplicitPct =
    toValidPercentage(tr?.trainerSharePercentage) ??
    toValidPercentage((tr as any)?.percentage) ??
    ((!tr?.commissionType || tr.commissionType === 'percentage')
      ? (toValidPercentage(tr?.commissionRate) ?? toValidPercentage(tr?.commissionValue))
      : undefined);

  if (isGuest) {
    return trainerExplicitPct ?? DEFAULT_GUEST_TRAINER_SHARE_PCT;
  }

  // 2. Permanent trainer explicit override
  if (trainerExplicitPct !== undefined) {
    return trainerExplicitPct;
  }

  // 3. Group center-share override or Course default (50%)
  const grpCenter = toValidPercentage(opts.groupCenterSharePct);
  if (grpCenter !== undefined) {
    return Math.max(0, 100 - grpCenter);
  }

  const coursePct = toValidPercentage(opts.course?.trainerSharePercentage);
  return coursePct ?? DEFAULT_COURSE_TRAINER_SHARE_PCT;
}

export interface TrainerPaymentShareItem {
  trainerId: string;
  trainerName: string;
  trainerCode: string;
  pct: number;
  amount: number;
}

export interface PaymentTrainerAllocation {
  paymentAmount: number;
  centerShare: number;
  totalTrainerShare: number;
  shares: TrainerPaymentShareItem[];
}

function getUniqueGroupTeachingTrainers(
  group: Group | undefined | null,
  trainersMap: Map<string, Trainer>
): Trainer[] {
  if (!group) return [];
  const rawIds = [
    ...(Array.isArray(group.trainerIds) ? group.trainerIds : []),
    ...(group.trainerId ? [group.trainerId] : [])
  ]
    .map((id) => String(id || '').trim())
    .filter(Boolean);

  const uniqueIds = Array.from(new Set(rawIds));
  return uniqueIds
    .map((id) => trainersMap.get(id))
    .filter((tr): tr is Trainer => Boolean(tr && (tr as any).portalRole !== 'collector'));
}

export function buildGroupSessionCountsByTrainer(
  attendance: AttendanceRecord[] = []
): Record<string, Record<string, number>> {
  // Returns map: groupId -> { trainerId -> distinctSessionCount }
  const seenDatesByGroupTrainer: Record<string, Record<string, Set<string>>> = {};
  for (const rec of attendance || []) {
    if (!rec || !rec.groupId) continue;
    const tid = String(rec.conductedByTrainerId || rec.trainerId || '').trim();
    if (!tid) continue;
    const dateKey = String(rec.date || '').trim() || rec.id;
    if (!seenDatesByGroupTrainer[rec.groupId]) seenDatesByGroupTrainer[rec.groupId] = {};
    if (!seenDatesByGroupTrainer[rec.groupId][tid]) seenDatesByGroupTrainer[rec.groupId][tid] = new Set<string>();
    seenDatesByGroupTrainer[rec.groupId][tid].add(dateKey);
  }
  const counts: Record<string, Record<string, number>> = {};
  for (const [gid, trainerDates] of Object.entries(seenDatesByGroupTrainer)) {
    counts[gid] = {};
    for (const [tid, datesSet] of Object.entries(trainerDates)) {
      counts[gid][tid] = datesSet.size;
    }
  }
  return counts;
}

export function computePaymentTrainerAllocation(
  payment: Partial<Payment>,
  ctx: {
    groups?: Group[];
    courses?: Course[];
    trainers?: Trainer[];
    trainees?: Trainee[];
    sessionCountsByGroup?: Record<string, Record<string, number>>;
  }
): PaymentTrainerAllocation {
  const amt = Math.max(0, Number(payment?.amount) || 0);
  if (amt <= 0) {
    return { paymentAmount: 0, centerShare: 0, totalTrainerShare: 0, shares: [] };
  }

  const groupsList = ctx.groups || [];
  const coursesList = ctx.courses || [];
  const trainersList = ctx.trainers || [];
  const traineesList = ctx.trainees || [];

  const trainersMap = new Map<string, Trainer>();
  for (const tr of trainersList) {
    if (tr?.id) trainersMap.set(tr.id, tr);
  }

  const pTrainee = payment.traineeId
    ? traineesList.find((t) => t.id === payment.traineeId)
    : undefined;
  const resolvedGroupId = payment.groupId || pTrainee?.groupId || '';
  const pGroup = resolvedGroupId ? groupsList.find((g) => g.id === resolvedGroupId) : undefined;
  const resolvedCourseId = payment.courseId || pGroup?.courseId || pTrainee?.courseId || '';
  const pCourse = resolvedCourseId ? coursesList.find((c) => c.id === resolvedCourseId) : undefined;

  const groupTrainers = getUniqueGroupTeachingTrainers(pGroup, trainersMap);
  const explicitTrainerId = payment.trainerId ? String(payment.trainerId).trim() : '';
  const isPaymentLockedToSingleExternalTrainer =
    Boolean(explicitTrainerId) &&
    groupTrainers.length > 0 &&
    !groupTrainers.some((gt) => gt.id === explicitTrainerId);

  // Case 1: Shared group with 2+ teaching co-trainers
  if (groupTrainers.length >= 2 && !isPaymentLockedToSingleExternalTrainer) {
    const centerPctRaw =
      pGroup?.centerSharePercentage !== undefined && pGroup?.centerSharePercentage !== null
        ? Number(pGroup.centerSharePercentage)
        : 50;
    const centerPct = Math.min(100, Math.max(0, Number.isFinite(centerPctRaw) ? centerPctRaw : 50));
    const trainerPoolPct = Math.max(0, 100 - centerPct);
    const splitMode = pGroup?.splitMode || 'equal';
    const customPcts = pGroup?.trainerSplitPercentages || {};

    let rawWeights: number[] = [];

    if (splitMode === 'by_sessions' && pGroup?.id && ctx.sessionCountsByGroup?.[pGroup.id]) {
      const groupCounts = ctx.sessionCountsByGroup[pGroup.id];
      const sessionWeights = groupTrainers.map((tr) => Math.max(0, Number(groupCounts[tr.id] || 0)));
      const totalSess = sessionWeights.reduce((a, b) => a + b, 0);
      if (totalSess > 0) {
        rawWeights = sessionWeights;
      }
    }

    if (rawWeights.length === 0 && (splitMode === 'custom_pct' || Object.keys(customPcts).length > 0)) {
      const pctWeights = groupTrainers.map((tr) => Math.max(0, Number(customPcts[tr.id] ?? 0)));
      const sumPct = pctWeights.reduce((a, b) => a + b, 0);
      if (sumPct > 0) {
        rawWeights = pctWeights;
      }
    }

    if (rawWeights.length === 0) {
      rawWeights = groupTrainers.map(() => 1);
    }

    const totalWeight = rawWeights.reduce((a, b) => a + b, 0) || groupTrainers.length;
    const totalTrainerPoolAmount = Math.round((amt * trainerPoolPct) / 100);
    const centerShare = Math.max(0, amt - totalTrainerPoolAmount);

    let allocatedSum = 0;
    const shares: TrainerPaymentShareItem[] = groupTrainers.map((tr, idx) => {
      const ratio = rawWeights[idx] / totalWeight;
      const effectivePct = Number((trainerPoolPct * ratio).toFixed(2));
      const shareAmt =
        idx === groupTrainers.length - 1
          ? Math.max(0, totalTrainerPoolAmount - allocatedSum)
          : Math.round(totalTrainerPoolAmount * ratio);
      allocatedSum += shareAmt;
      return {
        trainerId: tr.id,
        trainerName: tr.name,
        trainerCode: tr.code || '—',
        pct: effectivePct,
        amount: shareAmt
      };
    });

    return {
      paymentAmount: amt,
      centerShare,
      totalTrainerShare: shares.reduce((s, x) => s + x.amount, 0),
      shares
    };
  }

  // Case 2: Single teaching trainer (from payment -> group -> course, including one-day guest trainers)
  const singleTrainerId =
    explicitTrainerId ||
    groupTrainers[0]?.id ||
    pCourse?.trainerId ||
    '';
  const isGuestPayment =
    Boolean(payment.guestAccessCode) ||
    (Boolean(explicitTrainerId) && explicitTrainerId.startsWith('tst-')) ||
    payment.sessionTrainerSharePercentage !== undefined;
  const singleTrainer = singleTrainerId ? trainersMap.get(singleTrainerId) : undefined;

  if (!singleTrainer && !isGuestPayment) {
    return {
      paymentAmount: amt,
      centerShare: amt,
      totalTrainerShare: 0,
      shares: []
    };
  }
  if (singleTrainer && (singleTrainer as any).portalRole === 'collector') {
    return {
      paymentAmount: amt,
      centerShare: amt,
      totalTrainerShare: 0,
      shares: []
    };
  }

  const pct = resolveEffectiveTrainerSharePercentage({
    sessionOrGuestOverridePct: payment.sessionTrainerSharePercentage,
    isGuestOrOneDaySession: isGuestPayment,
    trainer: singleTrainer,
    course: pCourse,
    groupCenterSharePct: pGroup?.centerSharePercentage
  });

  const trainerAmt = Math.round((amt * pct) / 100);
  const centerShare = Math.max(0, amt - trainerAmt);
  const resolvedId = singleTrainer?.id || explicitTrainerId || `guest-${payment.guestAccessCode || 'session'}`;
  const resolvedName = singleTrainer?.name || payment.trainerName || 'مدرب زائر (تصريح مؤقت)';
  const resolvedCode = singleTrainer?.code || payment.guestAccessCode || payment.trainerCode || 'GUEST';

  return {
    paymentAmount: amt,
    centerShare,
    totalTrainerShare: trainerAmt,
    shares: [
      {
        trainerId: resolvedId,
        trainerName: resolvedName,
        trainerCode: resolvedCode,
        pct,
        amount: trainerAmt
      }
    ]
  };
}

export type SubstitutePayoutMode = 'hourly_scaled' | 'full_primary_share' | 'custom_rate';

export interface SubstituteLecturePayoutInput {
  assignmentId: string;
  lectureDate: string; // YYYY-MM-DD
  groupId: string;
  primaryTrainerId: string;
  substituteTrainerId: string;
  mode: SubstitutePayoutMode;
  actualHours: number; // actual delivered hours (basis of calculation)
  paidStudentsCount: number; // number of paying students for this lecture
  fullGroupStudentsCount?: number; // default 10 per owner policy
  availablePrimaryTrainerShare: number; // primary trainer's available share for this lecture (never alter center share)
  minHourlyRate?: number; // default 50 EGP
  maxHourlyRate?: number; // default 75 EGP (admin may raise to 100 / 125)
  customHourlyRate?: number; // used when mode === 'custom_rate' and customPerLectureAmount is omitted
  customPerLectureAmount?: number; // optional fixed lecture override for mode === 'custom_rate'
  collectedAmount?: number; // actual amount collected so far (separated from dueAmount)
}

export interface SubstituteLecturePayoutResult {
  idempotencyKey: string;
  mode: SubstitutePayoutMode;
  actualHours: number;
  paidStudentsCount: number;
  effectiveHourlyRate: number;
  computedRawAmount: number;
  substituteDueAmount: number;
  primaryRemainingDueAmount: number;
  substituteCollectedAmount: number;
  substituteOutstandingAmount: number;
  cappedByPrimaryShare: boolean;
  centerShareAltered: false;
}

/**
 * Computes substitute vs primary trainer lecture payout according to Nagah Center Policy:
 * - Center share and original subscription distribution formulas are NEVER altered.
 * - Substitute is paid strictly out of the primary trainer's available share for that lecture.
 * - Default hourly scaled formula: maxRate * (paidStudents / fullCount) clamped to [minRate (50), maxRate (75)],
 *   where admin may raise maxRate (e.g. 100 or 125).
 * - Mode 1 ('hourly_scaled'): scaled hourly rate * actualHours (capped at availablePrimaryTrainerShare).
 * - Mode 2 ('full_primary_share'): substitute receives 100% of availablePrimaryTrainerShare; primary gets 0.
 * - Mode 3 ('custom_rate'): custom hourly rate * actualHours or fixed lecture amount (capped at availablePrimaryTrainerShare).
 */
export function computeSubstituteLecturePayout(
  input: SubstituteLecturePayoutInput
): SubstituteLecturePayoutResult {
  const actualHours = Math.max(0, Number(input.actualHours) || 0);
  const paidStudents = Math.max(0, Number(input.paidStudentsCount) || 0);
  const fullBasis = Math.max(1, Number(input.fullGroupStudentsCount) || 10);
  const availablePrimaryShare = Math.max(0, Number(input.availablePrimaryTrainerShare) || 0);
  const minRate = Math.max(0, input.minHourlyRate !== undefined ? Number(input.minHourlyRate) : 50);
  const maxRate = Math.max(minRate, input.maxHourlyRate !== undefined ? Number(input.maxHourlyRate) : 75);

  const idempotencyKey = `sub_payout:${input.assignmentId}:${input.groupId}:${input.lectureDate}:${input.substituteTrainerId}`;

  let effectiveHourlyRate = 0;
  let computedRawAmount = 0;

  if (input.mode === 'full_primary_share') {
    computedRawAmount = availablePrimaryShare;
    effectiveHourlyRate = actualHours > 0 ? Number((availablePrimaryShare / actualHours).toFixed(2)) : availablePrimaryShare;
  } else if (input.mode === 'custom_rate') {
    if (input.customPerLectureAmount !== undefined && Number(input.customPerLectureAmount) >= 0) {
      computedRawAmount = Number(input.customPerLectureAmount);
      effectiveHourlyRate = actualHours > 0 ? Number((computedRawAmount / actualHours).toFixed(2)) : computedRawAmount;
    } else {
      const rate = Math.max(0, Number(input.customHourlyRate) || minRate);
      effectiveHourlyRate = Number(rate.toFixed(2));
      computedRawAmount = Number((effectiveHourlyRate * actualHours).toFixed(2));
    }
  } else {
    // Default 'hourly_scaled': maxRate * (paidStudents / fullBasis), clamped to [minRate, maxRate]
    const rawScaledHourly = maxRate * (paidStudents / fullBasis);
    const clampedHourly = Math.min(maxRate, Math.max(minRate, rawScaledHourly));
    effectiveHourlyRate = Number(clampedHourly.toFixed(2));
    computedRawAmount = Number((effectiveHourlyRate * actualHours).toFixed(2));
  }

  const cappedByPrimaryShare = computedRawAmount > availablePrimaryShare;
  const substituteDueAmount = Number(Math.min(availablePrimaryShare, Math.max(0, computedRawAmount)).toFixed(2));
  const primaryRemainingDueAmount = Number(Math.max(0, availablePrimaryShare - substituteDueAmount).toFixed(2));
  const collected = Math.min(substituteDueAmount, Math.max(0, Number(input.collectedAmount) || 0));
  const outstanding = Number(Math.max(0, substituteDueAmount - collected).toFixed(2));

  return {
    idempotencyKey,
    mode: input.mode,
    actualHours,
    paidStudentsCount: paidStudents,
    effectiveHourlyRate,
    computedRawAmount: Number(computedRawAmount.toFixed(2)),
    substituteDueAmount,
    primaryRemainingDueAmount,
    substituteCollectedAmount: Number(collected.toFixed(2)),
    substituteOutstandingAmount: outstanding,
    cappedByPrimaryShare,
    centerShareAltered: false
  };
}

