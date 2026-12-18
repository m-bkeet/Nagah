import { AttendanceRecord, Course, Group, Payment, Trainee, Trainer } from '../types';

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

  // Case 2: Single teaching trainer (from payment -> group -> course)
  const singleTrainerId =
    explicitTrainerId ||
    groupTrainers[0]?.id ||
    pCourse?.trainerId ||
    '';
  const singleTrainer = singleTrainerId ? trainersMap.get(singleTrainerId) : undefined;
  if (!singleTrainer || (singleTrainer as any).portalRole === 'collector') {
    return {
      paymentAmount: amt,
      centerShare: amt,
      totalTrainerShare: 0,
      shares: []
    };
  }

  const defaultCenterPct =
    pGroup?.centerSharePercentage !== undefined && pGroup?.centerSharePercentage !== null
      ? Math.min(100, Math.max(0, Number(pGroup.centerSharePercentage)))
      : undefined;

  const pct =
    defaultCenterPct !== undefined
      ? Math.max(0, 100 - defaultCenterPct)
      : Number(
          singleTrainer.percentage ??
            (singleTrainer as any).commissionRate ??
            (singleTrainer as any).commissionValue ??
            pCourse?.trainerPercentage ??
            pCourse?.trainerSharePercentage ??
            50
        );

  const trainerAmt = Math.round((amt * pct) / 100);
  const centerShare = Math.max(0, amt - trainerAmt);

  return {
    paymentAmount: amt,
    centerShare,
    totalTrainerShare: trainerAmt,
    shares: [
      {
        trainerId: singleTrainer.id,
        trainerName: singleTrainer.name,
        trainerCode: singleTrainer.code || '—',
        pct,
        amount: trainerAmt
      }
    ]
  };
}
