import type { Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { verifySessionToken, STAFF_ROLES } from './securityMiddleware.ts';
import {
  recordNagahHootMatch,
  computeCenterGroupCupStandings,
  claimMatchStarAwardsOnce,
  DEFAULT_MAX_STARS_PER_MATCH,
  GroupCupStanding
} from './nagahHootCupStore.ts';
import {
  gradeFlexibleShortAnswer,
  gradeMatchingPairs,
  normalizeAnswerText
} from '../src/utils/flexibleAnswerGrader.ts';
import {
  buildNagahHootRoundId,
  gradeWordBankAnswer,
  resolveEffectiveAnswerSeconds
} from '../src/utils/nagahHootHelpers.ts';
import { computeSmartQuestionSeconds } from '../src/utils/smartQuestionTimer.ts';

import {
  BroadcastTargetScope,
  StudentBroadcastScope,
  BroadcastDeliveryChannel,
  normalizeBroadcastDeliveryChannel,
  normalizeBroadcastGradeKey,
  doesBroadcastTargetMatchStudent,
  hasBroadcastTargetScope
} from '../src/utils/broadcastScope.ts';

export type { BroadcastTargetScope, StudentBroadcastScope, BroadcastDeliveryChannel };
export {
  normalizeBroadcastDeliveryChannel,
  normalizeBroadcastGradeKey,
  doesBroadcastTargetMatchStudent,
  hasBroadcastTargetScope
};

function extractWsClientIp(req: any): string {
  const fwd = String(req?.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  const raw = fwd || String(req?.socket?.remoteAddress || '');
  return raw.replace(/^::ffff:/, '').trim();
}

function isPrivateLanIp(ip: string): boolean {
  if (!ip) return false;
  const clean = ip.replace(/^::ffff:/i, '').replace(/%.+$/, '').trim().toLowerCase();
  if (!clean) return false;
  if (clean === '127.0.0.1' || clean === '::1' || clean === 'localhost' || clean === '0:0:0:0:0:0:0:1') return true;
  if (/^10\./.test(clean)) return true;
  if (/^192\.168\./.test(clean)) return true;
  if (/^169\.254\./.test(clean)) return true;
  const m172 = clean.match(/^172\.(\d+)\./);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  // IPv6 link-local (fe80::/10) and unique-local (fc00::/7) are strictly LAN addresses
  if (/^fe[89ab][0-9a-f]:/i.test(clean) || /^f[cd][0-9a-f]{2}:/i.test(clean)) return true;
  return false;
}

function resolveWsClientNetworkMeta(
  req: any,
  rawPortalSource?: string
): {
  clientIp: string;
  isLabLan: boolean;
  networkScope: 'lab_lan' | 'home_online';
  portalSource: 'lab_kiosk' | 'exam_portal' | 'student_portal';
} {
  const clientIp = extractWsClientIp(req);
  const srcNorm = String(rawPortalSource || '').trim().toLowerCase();
  const portalSource: 'lab_kiosk' | 'exam_portal' | 'student_portal' =
    srcNorm === 'student_portal'
      ? 'student_portal'
      : srcNorm === 'exam_portal'
      ? 'exam_portal'
      : 'lab_kiosk';
  const isCloudRuntime = Boolean(process.env.Cloud || process.env.VERCEL_ENV || process.env.K_SERVICE);
  const wsHost = String(req?.headers?.host || '').split(':')[0].toLowerCase();
  const isLocalHostHeader = wsHost === 'localhost' || wsHost === '127.0.0.1' || wsHost === 'nagah.local' || isPrivateLanIp(wsHost);
  const isPrivateIp = isPrivateLanIp(clientIp);
  const hasExternalIp = Boolean(clientIp) && !isPrivateIp;
  // Student portal & external exam portal are ALWAYS home_online; lab_kiosk is lab_lan on private LAN or local desktop server
  const isLabLan =
    portalSource === 'lab_kiosk' &&
    !hasExternalIp &&
    (isPrivateIp || isLocalHostHeader || !isCloudRuntime);
  return {
    clientIp,
    isLabLan,
    networkScope: isLabLan ? 'lab_lan' : 'home_online',
    portalSource
  };
}

import { shouldSyncLabToCloud, patchLabCloudState } from './firestoreStorage.ts';
import { authenticateLabAgentToken, signLabPayload, deriveDeviceCommandKey, findLabAgentByStudentOrId, normalizeDesktopAppRole } from './labAgentHub.ts';

interface LabAgentSocketEntry {
  ws: WebSocket;
  deviceId: string;
  branchId: string;
  connectedAt: number;
}

const labAgentSockets = new Map<string, LabAgentSocketEntry>();

export function isLabAgentWsOnline(deviceId: string): boolean {
  const entry = labAgentSockets.get(String(deviceId || '').trim().toUpperCase());
  return Boolean(entry && entry.ws.readyState === WebSocket.OPEN);
}

export function getOnlineLabAgentWsDeviceIds(): string[] {
  const out: string[] = [];
  labAgentSockets.forEach((entry, key) => {
    if (entry.ws.readyState === WebSocket.OPEN) out.push(key);
  });
  return out;
}

export function pushSignedCommandToAgentWs(deviceId: string, command: Record<string, any>): boolean {
  const entry = labAgentSockets.get(String(deviceId || '').trim().toUpperCase());
  if (!entry || entry.ws.readyState !== WebSocket.OPEN) return false;
  try {
    entry.ws.send(JSON.stringify({ event: 'agent:command', data: command, ts: Date.now() }));
    return true;
  } catch {
    return false;
  }
}

interface LabClientMeta {
  ws: WebSocket;
  peerId: string;
  role: 'trainer' | 'student';
  traineeId?: string;
  studentCode?: string;
  studentName?: string;
  groupId?: string;
  groupName?: string;
  courseId?: string;
  gradeKey?: string;
  branchId: string;
  authenticated: boolean;
  connectedAt: number;
  isAlive?: boolean;
  latencyMs?: number;
  lastPingAt?: number;
  agentDeviceId?: string;
  clientIp?: string;
  isLabLan?: boolean;
  networkScope?: 'lab_lan' | 'home_online';
  portalSource?: 'lab_kiosk' | 'exam_portal' | 'student_portal';
}

export interface FinalRevisionQuestionPayload {
  id: string;
  text: string;
  textAr: string;
  type: 'mcq' | 'true_false' | 'complete' | 'short_answer';
  options: Array<{ key: string; label: string; labelAr?: string }>;
  correctAnswer: string;
  acceptedAnswers?: string[];
  difficulty?: string;
  explanationAr?: string;
  thinkingSeconds: number;
}

export interface FinalRevisionCheerEntry {
  id: string;
  fromCode: string;
  fromName: string;
  emoji: string;
  giftPoints?: number;
  ts: number;
}

export interface FinalRevisionRescueAnswer {
  studentCode: string;
  studentName: string;
  answer: string;
  isCorrect: boolean;
  ts: number;
}

export interface FinalRevisionGroupProgress {
  groupTotalPoints: number;
  todayTotalPoints: number;
  studentTodayPoints: number;
  studentRank: number | null;
  totalRankedStudents: number;
  gapToFirst: number;
  leaderName?: string;
  leaderPoints?: number;
}

export interface FinalRevisionRoomState {
  isActive: boolean;
  roomId: string;
  unitTitle: string;
  lessonTitle: string;
  lessonTitleAr?: string;
  stage:
    | 'idle'
    | 'wheel_ready'
    | 'spinning'
    | 'picked'
    | 'spotlight_celebrate'
    | 'spotlight_question'
    | 'question_spotlight'
    | 'spotlight_correct'
    | 'rescue_countdown'
    | 'rescue_open'
    | 'round_summary';
  wheelStudents: Array<{ code: string; name: string }>;
  wheelRotation: number;
  wheelSpinDurationMs: number;
  spotlightStudent: { code: string; name: string } | null;
  question: FinalRevisionQuestionPayload | null;
  spotlightPoints: number;
  rescuePoints: number;
  rescueCountdownSec: number;
  rescueEndsAt: number;
  rescueAnswerDurationSec?: number;
  rescueAnswerCountdownSec?: number;
  rescueAnswerEndsAt?: number;
  autoFlow?: boolean;
  questionDurationSec?: number;
  questionCountdownSec?: number;
  questionEndsAt?: number;
  groupProgress?: FinalRevisionGroupProgress | null;
  spotlightAnswer: { answer: string; isCorrect: boolean; ts: number } | null;
  cheers: FinalRevisionCheerEntry[];
  rescueAnswers: Record<string, FinalRevisionRescueAnswer>;
  helpersAwarded: boolean;
  displayLang?: 'en' | 'ar';
  autoRead?: boolean;
  readPulseAt?: number;
  updatedAt: number;
}

let revisionRoom: FinalRevisionRoomState = {
  isActive: false,
  roomId: '',
  unitTitle: '',
  lessonTitle: '',
  lessonTitleAr: '',
  stage: 'idle',
  wheelStudents: [],
  wheelRotation: 0,
  wheelSpinDurationMs: 3200,
  spotlightStudent: null,
  question: null,
  spotlightPoints: 10,
  rescuePoints: 5,
  rescueCountdownSec: 0,
  rescueEndsAt: 0,
  rescueAnswerDurationSec: 0,
  rescueAnswerCountdownSec: 0,
  rescueAnswerEndsAt: 0,
  autoFlow: false,
  questionDurationSec: 0,
  questionCountdownSec: 0,
  questionEndsAt: 0,
  groupProgress: null,
  spotlightAnswer: null,
  cheers: [],
  rescueAnswers: {},
  helpersAwarded: false,
  displayLang: 'en',
  autoRead: false,
  readPulseAt: 0,
  updatedAt: 0
};

// ====================================================
// WebRTC Live Broadcast + 5 Innovative Lab Features State
// ====================================================
let activeWebrtcTrainerPeerId: string | null = null;

interface LabConfusionEntry {
  studentCode: string;
  studentName: string;
  slideKey: string;
  ts: number;
}
const labConfusionMap = new Map<string, LabConfusionEntry>();

interface StudentSpotlightState {
  active: boolean;
  studentCode: string;
  studentName: string;
  deviceId?: string;
  startedAt: number;
  latestFrame: string;
}
let studentSpotlightState: StudentSpotlightState = {
  active: false,
  studentCode: '',
  studentName: '',
  startedAt: 0,
  latestFrame: ''
};

interface ActiveWhisperState {
  active: boolean;
  trainerPeerId: string;
  trainerName: string;
  targetStudentCode: string;
  targetPeerId: string;
  startedAt: number;
}
let activeWhisperState: ActiveWhisperState = {
  active: false,
  trainerPeerId: '',
  trainerName: '',
  targetStudentCode: '',
  targetPeerId: '',
  startedAt: 0
};

function getConfusionSnapshot() {
  const entries = Array.from(labConfusionMap.values()).sort((a, b) => b.ts - a.ts);
  const bySlide: Record<string, number> = {};
  entries.forEach((e) => {
    const k = e.slideKey || 'current';
    bySlide[k] = (bySlide[k] || 0) + 1;
  });
  return {
    count: entries.length,
    entries,
    bySlide,
    updatedAt: Date.now()
  };
}

function broadcastConfusionState() {
  broadcastLabEvent('lab:confusion_state', getConfusionSnapshot(), 'trainer');
}

function broadcastStudentSpotlightState() {
  broadcastLabEvent('lab:student_spotlight_state', {
    active: studentSpotlightState.active,
    studentCode: studentSpotlightState.studentCode,
    studentName: studentSpotlightState.studentName,
    deviceId: studentSpotlightState.deviceId,
    startedAt: studentSpotlightState.startedAt,
    latestFrame: studentSpotlightState.active ? studentSpotlightState.latestFrame : ''
  });
}

let revisionCountdownTimer: ReturnType<typeof setInterval> | null = null;

function clearRevisionCountdownTimer() {
  if (revisionCountdownTimer) {
    clearInterval(revisionCountdownTimer);
    revisionCountdownTimer = null;
  }
}

function normalizeRevisionPhase(stage: FinalRevisionRoomState['stage']): string {
  if (stage === 'spotlight_celebrate') return 'picked';
  if (stage === 'spotlight_question') return 'question_spotlight';
  return stage || 'idle';
}

function normalizeQuestionPayload(raw: any): FinalRevisionQuestionPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const q = raw.question && typeof raw.question === 'object' ? raw.question : raw;
  const text = String(q.text || '').trim();
  const textAr = String(q.textAr || '').trim();
  if (!text && !textAr) return null;
  const rawOptions = Array.isArray(q.options) ? q.options : [];
  const rawOptionsAr = Array.isArray(q.optionsAr) ? q.optionsAr : [];
  const normalizedOptions = rawOptions.map((opt: any, idx: number) => {
    if (typeof opt === 'string') {
      return {
        key: String.fromCharCode(65 + idx),
        label: opt,
        labelAr: typeof rawOptionsAr[idx] === 'string' ? rawOptionsAr[idx] : undefined
      };
    }
    return {
      key: String(opt?.key || String.fromCharCode(65 + idx)),
      label: String(opt?.label || ''),
      labelAr: opt?.labelAr ? String(opt.labelAr) : (typeof rawOptionsAr[idx] === 'string' ? rawOptionsAr[idx] : undefined)
    };
  });
  const rawType = String(q.type || 'mcq').toLowerCase().trim();
  const normalizedType: FinalRevisionQuestionPayload['type'] =
    rawType === 'true_false' || rawType === 'tf'
      ? 'true_false'
      : rawType === 'complete' || rawType === 'fill_blank' || rawType === 'fill_blanks'
      ? 'complete'
      : rawType === 'short_answer'
      ? 'short_answer'
      : 'mcq';

  return {
    id: String(q.id || q.questionId || `q_${Date.now()}`),
    text,
    textAr,
    type: normalizedType,
    options: normalizedOptions,
    correctAnswer: String(q.correctAnswer || '').trim(),
    acceptedAnswers: Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers.map((a: any) => String(a || '').trim()).filter(Boolean) : undefined,
    difficulty: q.difficulty ? String(q.difficulty) : undefined,
    explanationAr: q.explanationAr ? String(q.explanationAr) : undefined,
    thinkingSeconds: Math.max(3, Math.min(20, Number(q.thinkingSeconds) || 5))
  };
}

function sanitizeRevisionStateForRole(role: 'trainer' | 'student') {
  // Deterministically transition question_spotlight timeout -> immediate rescue_open on serverless polls
  if (
    revisionRoom.isActive &&
    (revisionRoom.stage === 'question_spotlight' || revisionRoom.stage === 'spotlight_question') &&
    revisionRoom.questionEndsAt &&
    revisionRoom.questionEndsAt > 0
  ) {
    const remQ = Math.ceil((revisionRoom.questionEndsAt - Date.now()) / 1000);
    if (remQ <= 0 && revisionRoom.question) {
      clearRevisionCountdownTimer();
      revisionRoom.questionCountdownSec = 0;
      revisionRoom.questionEndsAt = 0;
      revisionRoom.rescuePoints = getHalfRescuePoints(revisionRoom.spotlightPoints);
      const rescueSec = Math.max(10, Math.min(25, Math.round((Number(revisionRoom.questionDurationSec || 20)) * 0.7)));
      revisionRoom.stage = 'rescue_open';
      revisionRoom.rescueCountdownSec = 0;
      revisionRoom.rescueEndsAt = 0;
      revisionRoom.rescueAnswerDurationSec = rescueSec;
      revisionRoom.rescueAnswerCountdownSec = rescueSec;
      revisionRoom.rescueAnswerEndsAt = Date.now() + rescueSec * 1000;
      revisionRoom.rescueAnswers = {};
      revisionRoom.helpersAwarded = false;
    } else {
      revisionRoom.questionCountdownSec = Math.max(0, remQ);
    }
  }

  // Deterministically transition rescue_countdown -> rescue_open on serverless polls if countdown elapsed
  if (
    revisionRoom.isActive &&
    revisionRoom.stage === 'rescue_countdown' &&
    revisionRoom.rescueEndsAt > 0 &&
    Date.now() >= revisionRoom.rescueEndsAt
  ) {
    clearRevisionCountdownTimer();
    const rescueSec = Math.max(10, Math.min(25, Math.round((Number(revisionRoom.questionDurationSec || 20)) * 0.7)));
    revisionRoom.stage = 'rescue_open';
    revisionRoom.rescueCountdownSec = 0;
    revisionRoom.rescueEndsAt = 0;
    revisionRoom.rescueAnswerDurationSec = rescueSec;
    revisionRoom.rescueAnswerCountdownSec = rescueSec;
    revisionRoom.rescueAnswerEndsAt = Date.now() + rescueSec * 1000;
  } else if (revisionRoom.stage === 'rescue_countdown' && revisionRoom.rescueEndsAt > 0) {
    revisionRoom.rescueCountdownSec = Math.max(0, Math.ceil((revisionRoom.rescueEndsAt - Date.now()) / 1000));
  }

  // Deterministically transition rescue_open timeout -> round_summary on serverless polls
  if (
    revisionRoom.isActive &&
    revisionRoom.stage === 'rescue_open' &&
    revisionRoom.rescueAnswerEndsAt &&
    revisionRoom.rescueAnswerEndsAt > 0
  ) {
    const remR = Math.ceil((revisionRoom.rescueAnswerEndsAt - Date.now()) / 1000);
    if (remR <= 0) {
      clearRevisionCountdownTimer();
      revisionRoom.stage = 'round_summary';
      revisionRoom.rescueAnswerCountdownSec = 0;
      revisionRoom.rescueAnswerEndsAt = 0;
    } else {
      revisionRoom.rescueAnswerCountdownSec = Math.max(0, remR);
    }
  }

  const phase = normalizeRevisionPhase(revisionRoom.stage);
  const revealCorrect =
    role === 'trainer' ||
    phase === 'spotlight_correct' ||
    phase === 'round_summary';

  const giftedPointsTotal = revisionRoom.cheers.reduce((sum, c) => sum + (Number(c.giftPoints) || 0), 0);
  const spotlightObj = revisionRoom.spotlightStudent
    ? {
        code: revisionRoom.spotlightStudent.code,
        name: revisionRoom.spotlightStudent.name,
        studentCode: revisionRoom.spotlightStudent.code,
        studentName: revisionRoom.spotlightStudent.name
      }
    : null;

  const q = revisionRoom.question;
  const serializedQuestion = q
    ? {
        ...q,
        // Provide flat string arrays as well so BOTH legacy and new student/trainer UIs render effortlessly
        options: q.options.map((o) => o.label),
        optionsAr: q.options.map((o) => o.labelAr || ''),
        optionObjects: q.options,
        correctAnswer: revealCorrect ? q.correctAnswer : undefined
      }
    : null;

  return {
    ...revisionRoom,
    phase,
    stage: phase,
    lessonTitleAr: revisionRoom.lessonTitleAr || revisionRoom.lessonTitle || '',
    spotlightStudent: spotlightObj,
    question: serializedQuestion,
    // NEVER reveal what spotlight student picked to students while round is active/rescue_open (prevents spoiling True/False!)
    spotlightAnswer: revealCorrect && revisionRoom.spotlightAnswer ? revisionRoom.spotlightAnswer.answer : null,
    spotlightAnswerDetails: revealCorrect ? revisionRoom.spotlightAnswer : null,
    spotlightAnsweredWrong: Boolean(revisionRoom.spotlightAnswer && !revisionRoom.spotlightAnswer.isCorrect),
    peerRescueAnswers: revisionRoom.rescueAnswers,
    rescueAnswers: revisionRoom.rescueAnswers,
    giftedPointsTotal,
    displayLang: revisionRoom.displayLang || 'en',
    autoRead: Boolean(revisionRoom.autoRead),
    readPulseAt: Number(revisionRoom.readPulseAt || 0),
    cheers: revisionRoom.cheers.slice(-28)
  };
}

export function getRevisionStateForRole(role: 'trainer' | 'student' = 'student') {
  return sanitizeRevisionStateForRole(role);
}

export function getRawRevisionRoomState() {
  return revisionRoom;
}

export function setRevisionStateFromCloud(remote: any, fallbackUpdatedAt = 0) {
  if (!remote || typeof remote !== 'object') {
    const closeTs = Number(fallbackUpdatedAt || 0);
    if (closeTs > Number(revisionRoom.updatedAt || 0) && (revisionRoom.isActive || revisionRoom.stage !== 'idle')) {
      clearRevisionCountdownTimer();
      revisionRoom = {
        ...revisionRoom,
        isActive: false,
        roomId: '',
        stage: 'idle',
        wheelStudents: [],
        spotlightStudent: null,
        question: null,
        spotlightAnswer: null,
        rescueAnswers: {},
        cheers: [],
        updatedAt: closeTs
      };
      broadcastRevisionState(closeTs);
    }
    return;
  }
  const remoteTs = Number(remote.updatedAt || fallbackUpdatedAt || 0);
  if (remoteTs <= Number(revisionRoom.updatedAt || 0)) return;
  clearRevisionCountdownTimer();
  const rawSpot = remote.spotlightStudent;
  const normalizedSpot = rawSpot
    ? {
        code: String(rawSpot.code || rawSpot.studentCode || '').trim().toUpperCase(),
        name: String(rawSpot.name || rawSpot.studentName || '').trim().slice(0, 80)
      }
    : null;
  const rawAns = remote.spotlightAnswerDetails || remote.spotlightAnswer;
  const normalizedAns =
    rawAns && typeof rawAns === 'object' && 'answer' in rawAns
      ? rawAns
      : typeof rawAns === 'string' && rawAns
      ? { answer: rawAns, isCorrect: remote.stage === 'spotlight_correct', ts: remoteTs }
      : null;

  revisionRoom = {
    isActive: Boolean(remote.isActive),
    roomId: String(remote.roomId || ''),
    unitTitle: String(remote.unitTitle || ''),
    lessonTitle: String(remote.lessonTitle || ''),
    lessonTitleAr: String(remote.lessonTitleAr || remote.lessonTitle || ''),
    stage: (remote.stage || remote.phase || 'idle') as FinalRevisionRoomState['stage'],
    wheelStudents: Array.isArray(remote.wheelStudents) ? remote.wheelStudents.slice(0, 80) : [],
    wheelRotation: Number(remote.wheelRotation || 0),
    wheelSpinDurationMs: Number(remote.wheelSpinDurationMs || 3200),
    spotlightStudent: normalizedSpot,
    question: remote.question ? normalizeQuestionPayload(remote.question) : null,
    spotlightPoints: Number(remote.spotlightPoints || 10),
    rescuePoints: Number(remote.rescuePoints || getHalfRescuePoints(remote.spotlightPoints)),
    rescueCountdownSec: Number(remote.rescueCountdownSec || 0),
    rescueEndsAt: Number(remote.rescueEndsAt || 0),
    rescueAnswerDurationSec: Number(remote.rescueAnswerDurationSec || 0),
    rescueAnswerCountdownSec: Number(remote.rescueAnswerCountdownSec || 0),
    rescueAnswerEndsAt: Number(remote.rescueAnswerEndsAt || 0),
    autoFlow: Boolean(remote.autoFlow),
    questionDurationSec: Number(remote.questionDurationSec || 0),
    questionCountdownSec: Number(remote.questionCountdownSec || 0),
    questionEndsAt: Number(remote.questionEndsAt || 0),
    groupProgress: remote.groupProgress || null,
    spotlightAnswer: normalizedAns,
    cheers: Array.isArray(remote.cheers) ? remote.cheers.slice(-40) : [],
    rescueAnswers: (remote.rescueAnswers || remote.peerRescueAnswers || {}) as Record<string, FinalRevisionRescueAnswer>,
    helpersAwarded: Boolean(remote.helpersAwarded),
    displayLang: remote.displayLang === 'ar' ? 'ar' : 'en',
    autoRead: Boolean(remote.autoRead),
    readPulseAt: Number(remote.readPulseAt || 0),
    updatedAt: remoteTs
  };
  broadcastRevisionState(remoteTs);
}

function broadcastRevisionState(preserveTs?: number) {
  revisionRoom.updatedAt = preserveTs && preserveTs > 0 ? preserveTs : Date.now();
  const trainerMsg = JSON.stringify({ event: 'revision:state', data: sanitizeRevisionStateForRole('trainer'), ts: revisionRoom.updatedAt });
  const studentMsg = JSON.stringify({ event: 'revision:state', data: sanitizeRevisionStateForRole('student'), ts: revisionRoom.updatedAt });
  clients.forEach((c) => {
    if (c.ws.readyState !== WebSocket.OPEN) return;
    try {
      c.ws.send(c.role === 'trainer' ? trainerMsg : studentMsg);
    } catch {}
  });
}

// Peer rescue ALWAYS awards strictly HALF of the question's spotlight points (e.g. 10 -> 5, 20 -> 10)
function getHalfRescuePoints(spotlightPoints?: number): number {
  const base = Math.max(2, Math.min(100, Number(spotlightPoints) || 10));
  return Math.max(1, Math.round(base / 2));
}

function startRevisionQuestionCountdown(seconds: number) {
  clearRevisionCountdownTimer();
  const clamped = Math.max(10, Math.min(90, Math.round(seconds || 20)));
  revisionRoom.questionDurationSec = clamped;
  revisionRoom.questionCountdownSec = clamped;
  revisionRoom.questionEndsAt = Date.now() + clamped * 1000;
  revisionCountdownTimer = setInterval(() => {
    if (!revisionRoom.isActive || (revisionRoom.stage !== 'question_spotlight' && revisionRoom.stage !== 'spotlight_question')) {
      clearRevisionCountdownTimer();
      return;
    }
    const rem = Math.max(0, Math.ceil(((revisionRoom.questionEndsAt || 0) - Date.now()) / 1000));
    revisionRoom.questionCountdownSec = rem;
    if (rem <= 0) {
      clearRevisionCountdownTimer();
      revisionRoom.questionEndsAt = 0;
      if (revisionRoom.question) {
        // Spotlight timed out (0 points) -> transfer immediately to classmates for half points!
        openRevisionRescueImmediately();
      } else {
        broadcastRevisionState();
      }
    } else {
      broadcastLabEvent('revision:tick', { questionCountdownSec: rem, stage: revisionRoom.stage });
    }
  }, 1000);
}

function openRevisionRescueImmediately(customDurationSec?: number) {
  clearRevisionCountdownTimer();
  const baseQ = Number(revisionRoom.questionDurationSec || 20);
  const rescueSec = Math.max(10, Math.min(25, Math.round(customDurationSec || baseQ * 0.7)));
  revisionRoom.rescuePoints = getHalfRescuePoints(revisionRoom.spotlightPoints);
  revisionRoom.stage = 'rescue_open';
  revisionRoom.rescueCountdownSec = 0;
  revisionRoom.rescueEndsAt = 0;
  revisionRoom.rescueAnswerDurationSec = rescueSec;
  revisionRoom.rescueAnswerCountdownSec = rescueSec;
  revisionRoom.rescueAnswerEndsAt = Date.now() + rescueSec * 1000;
  revisionRoom.rescueAnswers = {};
  revisionRoom.helpersAwarded = false;
  broadcastRevisionState();

  revisionCountdownTimer = setInterval(() => {
    if (!revisionRoom.isActive || revisionRoom.stage !== 'rescue_open') {
      clearRevisionCountdownTimer();
      return;
    }
    const rem = Math.max(0, Math.ceil(((revisionRoom.rescueAnswerEndsAt || 0) - Date.now()) / 1000));
    revisionRoom.rescueAnswerCountdownSec = rem;
    if (rem <= 0) {
      clearRevisionCountdownTimer();
      revisionRoom.stage = 'round_summary';
      revisionRoom.rescueAnswerCountdownSec = 0;
      revisionRoom.rescueAnswerEndsAt = 0;
      broadcastRevisionState();
    } else {
      broadcastLabEvent('revision:tick', { rescueAnswerCountdownSec: rem, stage: revisionRoom.stage });
    }
  }, 1000);
}

export function applyRevisionTrainerAction(event: string, rawData: any = {}) {
  const data = rawData && typeof rawData === 'object' ? rawData : {};

  if (event === 'revision:open_wheel') {
    clearRevisionCountdownTimer();
    const list = Array.isArray(data.wheelStudents)
      ? data.wheelStudents
          .map((s: any) => ({
            code: String(s?.code || s?.studentCode || '').trim().toUpperCase(),
            name: String(s?.name || s?.fullName || s?.studentName || '').trim().slice(0, 60)
          }))
          .filter((s: any) => s.code || s.name)
      : revisionRoom.wheelStudents;
    revisionRoom = {
      ...revisionRoom,
      isActive: true,
      roomId: revisionRoom.roomId || `rev_${Date.now()}`,
      unitTitle: String(data.unitTitle || revisionRoom.unitTitle || '').slice(0, 120),
      lessonTitle: String(data.lessonTitle || data.lessonTitleAr || revisionRoom.lessonTitle || '').slice(0, 120),
      lessonTitleAr: String(data.lessonTitleAr || data.lessonTitle || revisionRoom.lessonTitleAr || '').slice(0, 120),
      stage: 'wheel_ready',
      wheelStudents: list,
      wheelRotation: Number(data.wheelRotation ?? revisionRoom.wheelRotation ?? 0),
      wheelSpinDurationMs: Number(data.spinDurationMs || 3200),
      spotlightStudent: null,
      question: null,
      spotlightAnswer: null,
      rescueAnswers: {},
      cheers: [],
      helpersAwarded: false,
      autoFlow: typeof data.autoFlow === 'boolean' ? data.autoFlow : Boolean(revisionRoom.autoFlow),
      questionDurationSec: 0,
      questionCountdownSec: 0,
      questionEndsAt: 0,
      groupProgress: data.groupProgress && typeof data.groupProgress === 'object' ? data.groupProgress : revisionRoom.groupProgress,
      displayLang: data.displayLang === 'ar' ? 'ar' : data.displayLang === 'en' ? 'en' : revisionRoom.displayLang || 'en',
      autoRead: typeof data.autoRead === 'boolean' ? data.autoRead : Boolean(revisionRoom.autoRead),
      readPulseAt: Number(revisionRoom.readPulseAt || 0),
      updatedAt: Date.now()
    };
    broadcastRevisionState();
    return sanitizeRevisionStateForRole('trainer');
  }

  if (event === 'revision:spin_start') {
    clearRevisionCountdownTimer();
    const list = Array.isArray(data.wheelStudents)
      ? data.wheelStudents
          .map((s: any) => ({
            code: String(s?.code || s?.studentCode || '').trim().toUpperCase(),
            name: String(s?.name || s?.fullName || s?.studentName || '').trim().slice(0, 60)
          }))
          .filter((s: any) => s.code || s.name)
      : revisionRoom.wheelStudents;
    revisionRoom = {
      ...revisionRoom,
      isActive: true,
      roomId: revisionRoom.roomId || `rev_${Date.now()}`,
      unitTitle: String(data.unitTitle || revisionRoom.unitTitle || '').slice(0, 120),
      lessonTitle: String(data.lessonTitle || data.lessonTitleAr || revisionRoom.lessonTitle || '').slice(0, 120),
      lessonTitleAr: String(data.lessonTitleAr || data.lessonTitle || revisionRoom.lessonTitleAr || '').slice(0, 120),
      stage: 'spinning',
      wheelStudents: list,
      wheelRotation: Number(data.wheelRotation ?? (revisionRoom.wheelRotation + 1800)),
      wheelSpinDurationMs: Math.max(1500, Math.min(6000, Number(data.spinDurationMs) || 3200)),
      spotlightStudent: null,
      question: null,
      spotlightAnswer: null,
      rescueAnswers: {},
      cheers: [],
      helpersAwarded: false,
      autoFlow: typeof data.autoFlow === 'boolean' ? data.autoFlow : Boolean(revisionRoom.autoFlow),
      groupProgress: data.groupProgress && typeof data.groupProgress === 'object' ? data.groupProgress : revisionRoom.groupProgress,
      updatedAt: Date.now()
    };
    broadcastRevisionState();
    return sanitizeRevisionStateForRole('trainer');
  }

  if (event === 'revision:spin_pick') {
    clearRevisionCountdownTimer();
    const sObj = data.student && typeof data.student === 'object' ? data.student : data;
    const code = String(sObj.code || sObj.studentCode || '').trim().toUpperCase();
    const name = String(sObj.name || sObj.studentName || sObj.fullName || code).trim().slice(0, 80);
    if (!code && !name) return sanitizeRevisionStateForRole('trainer');
    const list = Array.isArray(data.wheelStudents)
      ? data.wheelStudents.map((s: any) => ({
          code: String(s?.code || s?.studentCode || '').trim().toUpperCase(),
          name: String(s?.name || s?.fullName || s?.studentName || '').trim().slice(0, 60)
        }))
      : revisionRoom.wheelStudents;
    revisionRoom = {
      isActive: true,
      roomId: revisionRoom.roomId || `rev_${Date.now()}`,
      unitTitle: String(data.unitTitle || revisionRoom.unitTitle || '').slice(0, 120),
      lessonTitle: String(data.lessonTitle || data.lessonTitleAr || revisionRoom.lessonTitle || '').slice(0, 120),
      lessonTitleAr: String(data.lessonTitleAr || data.lessonTitle || revisionRoom.lessonTitleAr || '').slice(0, 120),
      stage: 'picked',
      wheelStudents: list,
      wheelRotation: Number(data.wheelRotation ?? revisionRoom.wheelRotation ?? 0),
      wheelSpinDurationMs: revisionRoom.wheelSpinDurationMs || 3200,
      spotlightStudent: { code, name },
      question: data.question ? normalizeQuestionPayload(data.question) : null,
      spotlightPoints: Math.max(1, Math.min(100, Number(data.spotlightPoints) || 10)),
      rescuePoints: Math.max(1, Math.min(50, Number(data.rescuePoints) || 5)),
      rescueCountdownSec: 0,
      rescueEndsAt: 0,
      autoFlow: typeof data.autoFlow === 'boolean' ? data.autoFlow : Boolean(revisionRoom.autoFlow),
      questionDurationSec: 0,
      questionCountdownSec: 0,
      questionEndsAt: 0,
      groupProgress: data.groupProgress && typeof data.groupProgress === 'object' ? data.groupProgress : revisionRoom.groupProgress,
      spotlightAnswer: null,
      cheers: [],
      rescueAnswers: {},
      helpersAwarded: false,
      displayLang: revisionRoom.displayLang || 'en',
      autoRead: Boolean(revisionRoom.autoRead),
      readPulseAt: Number(revisionRoom.readPulseAt || 0),
      updatedAt: Date.now()
    };
    broadcastRevisionState();
    return sanitizeRevisionStateForRole('trainer');
  }

  if (event === 'revision:show_question') {
    const normalizedQ = normalizeQuestionPayload(data);
    if (!normalizedQ) return sanitizeRevisionStateForRole('trainer');
    clearRevisionCountdownTimer();
    revisionRoom.isActive = true;
    revisionRoom.roomId = revisionRoom.roomId || `rev_${Date.now()}`;
    if (data.lessonTitleAr || data.lessonTitle) {
      revisionRoom.lessonTitleAr = String(data.lessonTitleAr || data.lessonTitle).slice(0, 120);
      revisionRoom.lessonTitle = revisionRoom.lessonTitleAr;
    }
    if (data.studentCode || data.studentName || data.student) {
      const sObj = data.student && typeof data.student === 'object' ? data.student : data;
      const code = String(sObj.code || sObj.studentCode || '').trim().toUpperCase();
      const name = String(sObj.name || sObj.studentName || code).trim().slice(0, 80);
      if (code || name) revisionRoom.spotlightStudent = { code, name };
    }
    revisionRoom.question = normalizedQ;
    revisionRoom.stage = 'question_spotlight';
    revisionRoom.spotlightPoints = Math.max(2, Math.min(100, Number(data.spotlightPoints) || revisionRoom.spotlightPoints || 10));
    revisionRoom.rescuePoints = getHalfRescuePoints(revisionRoom.spotlightPoints);
    revisionRoom.rescueCountdownSec = 0;
    revisionRoom.rescueEndsAt = 0;
    revisionRoom.rescueAnswerDurationSec = 0;
    revisionRoom.rescueAnswerCountdownSec = 0;
    revisionRoom.rescueAnswerEndsAt = 0;
    revisionRoom.spotlightAnswer = null;
    revisionRoom.rescueAnswers = {};
    revisionRoom.cheers = [];
    revisionRoom.helpersAwarded = false;
    if (typeof data.autoFlow === 'boolean') {
      revisionRoom.autoFlow = data.autoFlow;
    }
    if (data.groupProgress && typeof data.groupProgress === 'object') {
      revisionRoom.groupProgress = data.groupProgress;
    }
    if (data.displayLang === 'ar' || data.displayLang === 'en') {
      revisionRoom.displayLang = data.displayLang;
    }
    if (typeof data.autoRead === 'boolean') {
      revisionRoom.autoRead = data.autoRead;
    }
    if (revisionRoom.autoRead) {
      revisionRoom.readPulseAt = Date.now();
    }
    const smartSec = Math.max(
      10,
      Math.min(
        90,
        Number(data.smartDurationSec) ||
          computeSmartQuestionSeconds({
            prompt: revisionRoom.displayLang === 'ar' && normalizedQ.textAr ? normalizedQ.textAr : normalizedQ.text || normalizedQ.textAr,
            options: normalizedQ.options.map((o) => (revisionRoom.displayLang === 'ar' && o.labelAr ? o.labelAr : o.label)),
            type: normalizedQ.type,
            difficulty: normalizedQ.difficulty
          })
      )
    );
    startRevisionQuestionCountdown(smartSec);
    broadcastRevisionState();
    return sanitizeRevisionStateForRole('trainer');
  }

  if (event === 'revision:set_options') {
    if (data.displayLang === 'ar' || data.displayLang === 'en') {
      revisionRoom.displayLang = data.displayLang;
    }
    if (typeof data.autoRead === 'boolean') {
      revisionRoom.autoRead = data.autoRead;
    }
    if (typeof data.autoFlow === 'boolean') {
      revisionRoom.autoFlow = data.autoFlow;
    }
    if (data.groupProgress && typeof data.groupProgress === 'object') {
      revisionRoom.groupProgress = data.groupProgress;
    }
    broadcastRevisionState();
    return sanitizeRevisionStateForRole('trainer');
  }

  if (event === 'revision:read_question') {
    const lang = data.displayLang === 'ar' || data.displayLang === 'en' ? data.displayLang : (revisionRoom.displayLang || 'en');
    revisionRoom.displayLang = lang;
    revisionRoom.readPulseAt = Date.now();
    const textToRead =
      String(data.text || '').trim() ||
      (lang === 'ar' && revisionRoom.question?.textAr ? revisionRoom.question.textAr : revisionRoom.question?.text || '');
    if (textToRead) {
      broadcastLabEvent('revision:read_now', {
        text: textToRead,
        lang,
        questionId: revisionRoom.question?.id || '',
        ts: revisionRoom.readPulseAt
      });
    }
    broadcastRevisionState();
    return sanitizeRevisionStateForRole('trainer');
  }

  if (event === 'revision:force_rescue') {
    if (revisionRoom.isActive && revisionRoom.question) {
      openRevisionRescueImmediately(Number(data.rescueDurationSec) || undefined);
    }
    return sanitizeRevisionStateForRole('trainer');
  }

  if (event === 'revision:finish_round') {
    clearRevisionCountdownTimer();
    if (revisionRoom.isActive) {
      if (Array.isArray(data.wheelStudents) && data.wheelStudents.length > 0) {
        revisionRoom.wheelStudents = data.wheelStudents
          .map((s: any) => ({
            code: String(s?.code || s?.studentCode || '').trim().toUpperCase(),
            name: String(s?.name || s?.studentName || s?.fullName || '').trim().slice(0, 80)
          }))
          .filter((s: { code: string; name: string }) => Boolean(s.code || s.name));
      }
      if (typeof data.wheelRotation === 'number') {
        revisionRoom.wheelRotation = data.wheelRotation;
      }
      revisionRoom.stage = revisionRoom.wheelStudents.length > 0 ? 'wheel_ready' : 'round_summary';
      revisionRoom.spotlightStudent = null;
      revisionRoom.question = null;
      revisionRoom.spotlightAnswer = null;
      revisionRoom.rescueAnswers = {};
      revisionRoom.cheers = [];
      revisionRoom.questionCountdownSec = 0;
      revisionRoom.questionEndsAt = 0;
      revisionRoom.rescueCountdownSec = 0;
      revisionRoom.rescueEndsAt = 0;
      revisionRoom.rescueAnswerCountdownSec = 0;
      revisionRoom.rescueAnswerEndsAt = 0;
      revisionRoom.helpersAwarded = Boolean(data.helpersAwarded ?? revisionRoom.helpersAwarded);
      broadcastRevisionState();
    }
    return sanitizeRevisionStateForRole('trainer');
  }

  if (event === 'revision:close') {
    clearRevisionCountdownTimer();
    const closeTs = Date.now();
    revisionRoom = {
      isActive: false,
      roomId: '',
      unitTitle: '',
      lessonTitle: '',
      lessonTitleAr: '',
      stage: 'idle',
      wheelStudents: [],
      wheelRotation: 0,
      wheelSpinDurationMs: 3200,
      spotlightStudent: null,
      question: null,
      spotlightPoints: 10,
      rescuePoints: 5,
      rescueCountdownSec: 0,
      rescueEndsAt: 0,
      spotlightAnswer: null,
      cheers: [],
      rescueAnswers: {},
      helpersAwarded: false,
      displayLang: revisionRoom.displayLang || 'en',
      autoRead: Boolean(revisionRoom.autoRead),
      readPulseAt: 0,
      updatedAt: closeTs
    };
    broadcastRevisionState(closeTs);
    broadcastLabEvent('lab:wheel', null);
    if (data?.stopScreen) {
      setLabScreenState({
        isSharing: false,
        sourceType: null,
        title: '',
        slideIndex: undefined,
        totalSlides: undefined,
        groupId: undefined,
        groupName: undefined,
        courseId: undefined,
        courseName: undefined,
        gradeKey: undefined,
        allowStudentAnnotations: false,
        updatedAt: closeTs
      });
      broadcastLabEvent('lab:screen_laser', { pos: null }, 'student');
    } else if (currentScreenState.isSharing) {
      broadcastLabEvent('lab:screen_state', { ...currentScreenState, updatedAt: closeTs }, 'student');
      if (latestScreenFrame) {
        broadcastLabEvent(
          'lab:screen_frame',
          {
            frame: latestScreenFrame,
            sourceType: currentScreenState.sourceType,
            slideIndex: currentScreenState.slideIndex,
            totalSlides: currentScreenState.totalSlides,
            restoreFromWheel: true
          },
          'student'
        );
      }
    }
    return sanitizeRevisionStateForRole('trainer');
  }

  return sanitizeRevisionStateForRole('trainer');
}

export function syncRevisionWheelWithCodes(leftCodes?: string[], opts?: { resetAll?: boolean }) {
  if (opts?.resetAll || !Array.isArray(leftCodes)) {
    if (revisionRoom.isActive || revisionRoom.stage !== 'idle' || revisionRoom.wheelStudents.length > 0) {
      applyRevisionTrainerAction('revision:close', {});
    }
    return;
  }
  const normalizedLeft = new Set(
    leftCodes.map((c) => String(c || '').trim().toUpperCase()).filter(Boolean)
  );
  if (normalizedLeft.size === 0) return;

  const beforeLen = revisionRoom.wheelStudents.length;
  const remaining = revisionRoom.wheelStudents.filter(
    (s) => !normalizedLeft.has(String(s?.code || '').trim().toUpperCase())
  );
  const spotCode = String(revisionRoom.spotlightStudent?.code || '').trim().toUpperCase();
  const spotlightLeft = Boolean(spotCode && normalizedLeft.has(spotCode));

  if (remaining.length === beforeLen && !spotlightLeft) return;

  revisionRoom.wheelStudents = remaining;
  if (spotlightLeft && revisionRoom.stage === 'picked') {
    revisionRoom.spotlightStudent = null;
    revisionRoom.stage = remaining.length > 0 ? 'wheel_ready' : 'idle';
  }
  if (remaining.length === 0) {
    applyRevisionTrainerAction('revision:close', {});
    return;
  }
  if (revisionRoom.isActive) {
    broadcastRevisionState();
  }
}

export function applyRevisionStudentAction(
  event: string,
  rawData: any = {},
  fallback?: { studentCode?: string; studentName?: string }
) {
  const data = rawData && typeof rawData === 'object' ? rawData : {};
  const phase = normalizeRevisionPhase(revisionRoom.stage);

  if (event === 'revision:cheer') {
    if (!revisionRoom.isActive) return sanitizeRevisionStateForRole('student');
    const fromCode = String(data.studentCode || fallback?.studentCode || 'GUEST').trim().toUpperCase();
    const fromName = String(data.studentName || fallback?.studentName || fromCode).trim().slice(0, 60);
    const emoji = String(data.emoji || '👍').slice(0, 8);
    const cleanEmoji = emoji === '❤️' || emoji === '❤' ? '🌹' : emoji;
    const rawGift = Number(data.giftPoints || 0);
    let giftPoints: 1 | 2 | 3 | undefined =
      rawGift === 1 || rawGift === 2 || rawGift === 3 ? rawGift : undefined;
    // Item 2: lock BOTH «التشجيع» (plain cheer) and «مكافأة الزملاء» (point gift)
    // to a single send per sender per question round (cheers reset each new round).
    const alreadySentFromSender = revisionRoom.cheers.some((c) => c.fromCode === fromCode);
    if (alreadySentFromSender) {
      return sanitizeRevisionStateForRole('student');
    }
    const entry: FinalRevisionCheerEntry = {
      id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      fromCode,
      fromName,
      emoji: cleanEmoji,
      giftPoints,
      ts: Date.now()
    };
    revisionRoom.cheers.push(entry);
    if (revisionRoom.cheers.length > 40) revisionRoom.cheers.shift();
    broadcastLabEvent('revision:cheer_burst', {
      ...entry,
      fromStudentName: fromName,
      toStudentName: revisionRoom.spotlightStudent?.name || ''
    });
    broadcastRevisionState();
    return sanitizeRevisionStateForRole('student');
  }

  if (event === 'revision:spotlight_answer') {
    if (!revisionRoom.isActive || phase !== 'question_spotlight' || !revisionRoom.question || !revisionRoom.spotlightStudent) {
      return sanitizeRevisionStateForRole('student');
    }
    const senderCode = String(data.studentCode || fallback?.studentCode || '').trim().toUpperCase();
    const spotlightCode = String(revisionRoom.spotlightStudent.code || '').trim().toUpperCase();
    if (!senderCode || (spotlightCode && senderCode !== spotlightCode)) {
      return sanitizeRevisionStateForRole('student');
    }
    const chosen = String(data.answer || '').trim();
    const acceptedList = Array.from(
      new Set(
        [
          String(revisionRoom.question.correctAnswer || '').trim(),
          ...(Array.isArray(revisionRoom.question.acceptedAnswers) ? revisionRoom.question.acceptedAnswers : [])
        ].filter(Boolean)
      )
    );
    const isCorrect =
      revisionRoom.question.type === 'complete' || revisionRoom.question.type === 'short_answer'
        ? gradeFlexibleShortAnswer(chosen, acceptedList).isCorrect
        : acceptedList.some((a) => chosen.toLowerCase() === a.toLowerCase());
    revisionRoom.spotlightAnswer = { answer: chosen, isCorrect, ts: Date.now() };
    clearRevisionCountdownTimer();
    revisionRoom.questionCountdownSec = 0;
    revisionRoom.questionEndsAt = 0;
    if (isCorrect) {
      revisionRoom.stage = 'spotlight_correct';
      broadcastRevisionState();
    } else {
      // Wrong answer: chosen student earns ZERO points (never +5!) -> IMMEDIATELY open question for classmates at exact HALF points!
      openRevisionRescueImmediately();
    }
    return sanitizeRevisionStateForRole('student');
  }

  if (event === 'revision:peer_answer') {
    // Allow peer answer if rescue_open OR legacy rescue_countdown already elapsed
    if (
      revisionRoom.isActive &&
      revisionRoom.stage === 'rescue_countdown' &&
      revisionRoom.rescueEndsAt > 0 &&
      Date.now() >= revisionRoom.rescueEndsAt
    ) {
      openRevisionRescueImmediately();
    }
    if (!revisionRoom.isActive || normalizeRevisionPhase(revisionRoom.stage) !== 'rescue_open' || !revisionRoom.question) {
      return sanitizeRevisionStateForRole('student');
    }
    const senderCode = String(data.studentCode || fallback?.studentCode || '').trim().toUpperCase();
    const senderName = String(data.studentName || fallback?.studentName || senderCode).trim().slice(0, 60);
    const spotlightCode = String(revisionRoom.spotlightStudent?.code || '').trim().toUpperCase();
    const spotlightName = String(revisionRoom.spotlightStudent?.name || '').trim().toLowerCase();
    // STRICT GUARD: The student who answered wrong can NEVER submit a peer-rescue answer or get half-points!
    if (
      !senderCode ||
      (spotlightCode && senderCode === spotlightCode) ||
      (spotlightName && senderName.toLowerCase() === spotlightName)
    ) {
      return sanitizeRevisionStateForRole('student');
    }
    if (revisionRoom.rescueAnswers[senderCode]) {
      return sanitizeRevisionStateForRole('student');
    }
    const chosen = String(data.answer || '').trim();
    const acceptedList = Array.from(
      new Set(
        [
          String(revisionRoom.question.correctAnswer || '').trim(),
          ...(Array.isArray(revisionRoom.question.acceptedAnswers) ? revisionRoom.question.acceptedAnswers : [])
        ].filter(Boolean)
      )
    );
    const isCorrect =
      revisionRoom.question.type === 'complete' || revisionRoom.question.type === 'short_answer'
        ? gradeFlexibleShortAnswer(chosen, acceptedList).isCorrect
        : acceptedList.some((a) => chosen.toLowerCase() === a.toLowerCase());
    revisionRoom.rescueAnswers[senderCode] = {
      studentCode: senderCode,
      studentName: senderName,
      answer: chosen,
      isCorrect,
      ts: Date.now()
    };
    // If all other classmates in the wheel have answered, speed up transition to round_summary (2s remaining)
    const eligiblePeers = Math.max(0, revisionRoom.wheelStudents.length - 1);
    const answeredPeers = Object.keys(revisionRoom.rescueAnswers).length;
    if (eligiblePeers > 0 && answeredPeers >= eligiblePeers && revisionRoom.rescueAnswerEndsAt) {
      const quickEnd = Date.now() + 2000;
      if (revisionRoom.rescueAnswerEndsAt > quickEnd) {
        revisionRoom.rescueAnswerEndsAt = quickEnd;
        revisionRoom.rescueAnswerCountdownSec = 2;
      }
    }
    broadcastRevisionState();
    return sanitizeRevisionStateForRole('student');
  }

  return sanitizeRevisionStateForRole('student');
}

export interface LabScreenState {
  isSharing: boolean;
  sourceType: 'screen' | 'powerpoint' | 'pdf' | 'browser' | 'whiteboard' | null;
  title: string;
  trainerName: string;
  slideIndex?: number;
  totalSlides?: number;
  groupId?: string;
  allowUnassignedLab?: boolean;
  broadcastToAllLab?: boolean;
  deliveryChannel?: BroadcastDeliveryChannel | string;
  allowStudentAnnotations?: boolean;
  studyMode?: boolean;
  groupName?: string;
  courseId?: string;
  courseName?: string;
  gradeKey?: string;
  updatedAt: number;
}

export type NagahHootAssistLevel = 'training' | 'exam_open' | 'exam_strict';
export type NagahHootGameMode = 'accuracy' | 'balanced' | 'speed' | 'teams' | 'mastery' | 'trainer_paced' | 'millionaire';

export const MILLIONAIRE_PRIZE_LADDER = [
  100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 1000000
];

export function resolveMillionaireRung(qIndex: number, totalQuestions: number) {
  const total = Math.max(1, Number(totalQuestions) || 1);
  const clamped = Math.max(0, Math.min(total - 1, Number(qIndex) || 0));
  const ladderIdx =
    total === MILLIONAIRE_PRIZE_LADDER.length
      ? clamped
      : total <= 1
      ? 0
      : Math.min(
          MILLIONAIRE_PRIZE_LADDER.length - 1,
          Math.round((clamped / (total - 1)) * (MILLIONAIRE_PRIZE_LADDER.length - 1))
        );
  const stepNumber = clamped + 1;
  return {
    stepNumber,
    prize: MILLIONAIRE_PRIZE_LADDER[ladderIdx],
    isSafeCheckpoint: stepNumber % 3 === 0
  };
}

export type NagahHootStage =
  | 'lobby'
  | 'get_ready'
  | 'read_question'
  | 'read_options'
  | 'question'
  | 'reveal_answer'
  | 'leaderboard'
  | 'podium';

export interface NagahHootPhaseDurations {
  readQuestion: number;
  readOptions: number;
  answer: number;
  reveal: number;
  allAnsweredGraceSec?: number;
}

export interface NagahHootQuestion {
  id: string;
  type: 'mcq' | 'true_false' | 'short_answer' | 'fill_blank' | 'word_bank' | 'matching' | 'ordering' | 'puzzle' | 'poll';
  question: string;
  questionAr?: string;
  questionEn?: string;
  options: string[];
  optionsAr?: string[];
  optionsEn?: string[];
  correctIndex: number;
  acceptedAnswers?: string[];
  pairs?: Array<{ left: string; right: string }>;
  orderItems?: string[];
  wordBankWords?: string[];
  wordBankAnswers?: string[];
  timeLimit: number;
  timeLimitCustomized?: boolean;
  pointsType: 'normal' | 'double' | 'no_points';
  useSpeed?: boolean;
  explanation: string;
  explanationAr?: string;
  explanationEn?: string;
  hintAr?: string;
  sourceLabel?: string;
  unitLabel?: string;
  lessonLabel?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  emojiOrTheme?: string;
  draftByType?: Record<string, any>;
}

export interface NagahHootPlayer {
  id: string;
  nickname: string;
  avatar: string;
  hat?: string;
  useRealPhoto?: boolean;
  realName?: string;
  realPhotoUrl?: string;
  traineeId?: string;
  traineeCode?: string;
  groupId?: string;
  groupName?: string;
  score: number;
  streak: number;
  correctCount: number;
  answeredCount: number;
  lastAnswerIndex?: number;
  lastEarnedPoints?: number;
  lastAnswerCorrect?: boolean;
  lastAnswerPartial?: boolean;
  lastResponseMs?: number;
  maxStreak?: number;
  totalResponseMs?: number;
  timedAnswersCount?: number;
  prevRank?: number;
  rankDelta?: number;
  starsEarned?: number;
  isBot?: boolean;
  safeScore?: number;
  lifelinesUsed?: { fiftyFifty?: boolean; audience?: boolean; skip?: boolean };
  activeLifelineResult?: {
    questionIndex: number;
    hiddenOptions?: number[];
    audienceVotes?: number[];
    skipped?: boolean;
  };
  missedTopics?: string[];
  missedQuestions?: Array<{ questionText: string; topic?: string }>;
}

export interface NagahHootQuestionStat {
  questionId: string;
  questionIndex: number;
  questionText: string;
  correctOptionText?: string;
  lessonLabel?: string;
  unitLabel?: string;
  sourceLabel?: string;
  attempts: number;
  correct: number;
  wrong: number;
  accuracyPct: number;
}

export interface NagahHootSuspiciousActivity {
  id: string;
  reasonCode: 'inhuman_speed' | 'rapid_answer_flips' | 'suspicious_fast_streak';
  playerId: string;
  playerName: string;
  reason: string;
  severity: 'low' | 'medium' | 'high';
  questionIndex: number;
  reactionMs?: number;
  timestamp: number;
  reviewed?: boolean;
}

export interface NagahHootLessonAnalytic {
  topicLabel: string;
  sourceTagType: 'lessonLabel' | 'unitLabel' | 'sourceLabel';
  totalQuestions: number;
  attempts: number;
  correct: number;
  wrong: number;
  accuracyPct: number;
}

interface NagahHootRoom {
  isActive: boolean;
  roomId: string;
  pin: string;
  title: string;
  subject: string;
  grade: string;
  courseId?: string;
  courseName?: string;
  groupId?: string;
  groupName?: string;
  track: 'languages' | 'arabic';
  stage: NagahHootStage;
  assistLevel: NagahHootAssistLevel;
  gameMode: NagahHootGameMode;
  phasedModeEnabled: boolean;
  phaseDurations: NagahHootPhaseDurations;
  maxStarsPerMatch: number;
  autoAdvance: boolean;
  defaultTimeLimit: number;
  currentQuestionIndex: number;
  questionEpoch?: number;
  timerSeconds: number;
  activeStageDurationSec?: number;
  questionStartedAt: number;
  questions: NagahHootQuestion[];
  originalQuestions?: NagahHootQuestion[];
  questionStats: Record<string, NagahHootQuestionStat>;
  suspiciousActivity: NagahHootSuspiciousActivity[];
  masteryRoundCount: number;
  players: Record<string, NagahHootPlayer>;
  playerMissedByQuestion?: Record<string, Record<string, { questionText: string; topic?: string }>>;
  answeredThisQuestion: Record<string, number>;
  answerBreakdown: number[];
  cupStandings: GroupCupStanding[];
  activeGroupCupRank?: GroupCupStanding | null;
  matchRecorded: boolean;
  endedEarly?: boolean;
  questionsPlayed?: number;
  highlightedWordIndices: number[];
  answerKeyColor: string;
  laserPos: { x: number; y: number } | null;
  showLiveScoresDuringQuestion?: boolean;
  kickedPlayerIds?: string[];
  closedByHost?: boolean;
  stageStartedAt: number;
  updatedAt: number;
}

let wss: WebSocketServer | null = null;
const clients = new Set<LabClientMeta>();

// Lightweight in-RAM state for 0-quota instant sync on new socket connection
let currentScreenState: LabScreenState = {
  isSharing: false,
  sourceType: null,
  title: '',
  trainerName: '',
  updatedAt: 0
};
let latestScreenFrame: string = '';
export interface LabPushedFileEntry {
  id: string;
  fileName: string;
  fileUrl?: string;
  fileBase64?: string;
  fileType?: string;
  courseId?: string;
  courseName?: string;
  groupId?: string;
  groupName?: string;
  gradeKey?: string;
  recapId?: string;
  openImmediately?: boolean;
  allowUnassignedLab?: boolean;
  broadcastToAllLab?: boolean;
  deliveryChannel?: BroadcastDeliveryChannel | string;
  timestamp: number;
}
let currentPushedFile: LabPushedFileEntry | null = null;
const pushedFilesHistory: LabPushedFileEntry[] = [];
let currentActiveUrl: {
  url: string;
  title?: string;
  groupId?: string;
  groupName?: string;
  courseId?: string;
  gradeKey?: string;
  allowUnassignedLab?: boolean;
  broadcastToAllLab?: boolean;
  deliveryChannel?: BroadcastDeliveryChannel | string;
  timestamp: number;
} | null = null;
export interface LabBrowseControlState {
  mode: 'trainer' | 'student';
  currentPage: number;
  totalPages: number;
  scrollRatio: number;
  zoom: number;
  updatedAt: number;
}
let labBrowseControl: LabBrowseControlState = {
  mode: 'student',
  currentPage: 1,
  totalPages: 1,
  scrollRatio: 0,
  zoom: 100,
  updatedAt: 0
};

// Zero-Firestore Ephemeral LAN Student Interaction Hub (RAM only — never touches database)
export interface LabRaisedHand {
  studentCode: string;
  studentName: string;
  reason: string;
  raisedAt: number;
  branchId: string;
}

export interface LabEphemeralMessage {
  id: string;
  fromRole: 'student' | 'trainer';
  studentCode: string;
  studentName: string;
  text: string;
  screenshot?: string;
  createdAt: number;
  branchId: string;
  acked?: boolean;
}

export interface LabStudentScreenPreview {
  studentCode: string;
  studentName: string;
  frame: string;
  isLive: boolean;
  updatedAt: number;
  branchId: string;
}

const labRaisedHands = new Map<string, LabRaisedHand>();
const labEphemeralMessages: LabEphemeralMessage[] = [];
const labStudentScreens = new Map<string, LabStudentScreenPreview>();
const labPendingScreenRequests = new Map<string, { trainerName: string; requestedAt: number }>();

function broadcastRaisedHandsToTrainers() {
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [k, v] of labRaisedHands.entries()) {
    if (v.raisedAt < cutoff) labRaisedHands.delete(k);
  }
  const list = Array.from(labRaisedHands.values()).sort((a, b) => a.raisedAt - b.raisedAt);
  broadcastLabEvent('lab:raised_hands', list, 'trainer');
}

export function getLabRaisedHands(): LabRaisedHand[] {
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [k, v] of labRaisedHands.entries()) {
    if (v.raisedAt < cutoff) labRaisedHands.delete(k);
  }
  return Array.from(labRaisedHands.values()).sort((a, b) => a.raisedAt - b.raisedAt);
}

export function getLabStudentScreens(): LabStudentScreenPreview[] {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [k, v] of labStudentScreens.entries()) {
    if (v.updatedAt < cutoff) labStudentScreens.delete(k);
  }
  return Array.from(labStudentScreens.values()).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function syncStudentScreensFromCloud(
  cloudScreens?: Record<string, LabStudentScreenPreview> | null
) {
  if (!cloudScreens || typeof cloudScreens !== 'object') return;
  const now = Date.now();
  const cutoff = now - 3 * 60 * 1000;
  for (const [rawCode, remote] of Object.entries(cloudScreens)) {
    if (!remote || typeof remote.frame !== 'string' || !remote.frame.startsWith('data:image/')) continue;
    const code = String(remote.studentCode || rawCode || '').trim().toUpperCase();
    const remoteTs = Number(remote.updatedAt || 0);
    if (!code || remoteTs < cutoff) continue;
    const existing = labStudentScreens.get(code);
    if (!existing || remoteTs > existing.updatedAt) {
      const merged: LabStudentScreenPreview = {
        studentCode: code,
        studentName: String(remote.studentName || code).trim().slice(0, 60),
        frame: remote.frame,
        isLive: Boolean(remote.isLive),
        updatedAt: remoteTs,
        branchId: remote.branchId || 'global'
      };
      labStudentScreens.set(code, merged);
      broadcastLabEvent('lab:student_screen_frame', merged, 'trainer');
    }
  }
}

export function syncPendingScreenRequestsFromCloud(
  cloudRequests?: Record<string, { trainerName: string; requestedAt: number }> | null
) {
  if (!cloudRequests || typeof cloudRequests !== 'object') return;
  const now = Date.now();
  const cutoff = now - 3 * 60 * 1000;
  for (const [rawCode, req] of Object.entries(cloudRequests)) {
    if (!req || typeof req !== 'object') continue;
    const code = String(rawCode || '').trim().toUpperCase();
    const reqTs = Number(req.requestedAt || 0);
    if (!code || reqTs < cutoff) continue;
    const existing = labPendingScreenRequests.get(code);
    if (!existing || reqTs > existing.requestedAt) {
      labPendingScreenRequests.set(code, {
        trainerName: String(req.trainerName || 'المدرب').trim().slice(0, 60),
        requestedAt: reqTs
      });
    }
  }
}

export function setStudentScreenFrameHttp(
  studentCode: string,
  studentName: string,
  frame: string,
  isLive = true,
  branchId = 'global'
): LabStudentScreenPreview | null {
  const code = String(studentCode || '').trim().toUpperCase();
  if (!code || typeof frame !== 'string' || !frame.startsWith('data:image/') || frame.length > 2_500_000) {
    return null;
  }
  const preview: LabStudentScreenPreview = {
    studentCode: code,
    studentName: String(studentName || code).trim().slice(0, 60),
    frame,
    isLive: Boolean(isLive),
    updatedAt: Date.now(),
    branchId: branchId || 'global'
  };
  labStudentScreens.set(code, preview);
  labPendingScreenRequests.delete(code);
  broadcastLabEvent('lab:student_screen_frame', preview, 'trainer');
  // Base64 screen frames travel over LAN WebSockets only (0 Firestore writes).
  return preview;
}

export async function setStudentScreenFrameHttpAsync(
  studentCode: string,
  studentName: string,
  frame: string,
  isLive = true,
  branchId = 'global',
  options?: { skipCloud?: boolean; deviceId?: string; isAutoPreview?: boolean }
): Promise<LabStudentScreenPreview | null> {
  const code = String(studentCode || '').trim().toUpperCase();
  if (!code || typeof frame !== 'string' || !frame.startsWith('data:image/') || frame.length > 2_500_000) {
    return null;
  }
  const preview: LabStudentScreenPreview & { deviceId?: string; isAutoPreview?: boolean } = {
    studentCode: code,
    studentName: String(studentName || code).trim().slice(0, 60),
    frame,
    isLive: Boolean(isLive),
    updatedAt: Date.now(),
    branchId: branchId || 'global',
    ...(options?.deviceId ? { deviceId: String(options.deviceId).trim() } : {}),
    ...(options?.isAutoPreview ? { isAutoPreview: true } : {})
  };
  const wasMissingInRam = !labStudentScreens.has(code);
  labStudentScreens.set(code, preview);
  if (!options?.isAutoPreview) {
    labPendingScreenRequests.delete(code);
  }
  broadcastLabEvent('lab:student_screen_frame', preview, 'trainer');
  // Base64 screen frames travel over LAN WebSockets only (0 Firestore writes).
  return preview;
}

export function stopStudentScreenHttp(studentCode: string): boolean {
  const code = String(studentCode || '').trim().toUpperCase();
  if (!code) return false;
  const existed = labStudentScreens.delete(code);
  if (existed) {
    broadcastLabEvent('lab:student_screen_stop', { studentCode: code }, 'trainer');
    if (shouldSyncLabToCloud()) {
      patchLabCloudState((state) => {
        if (state.studentScreens) {
          delete state.studentScreens[code];
        }
      }, { forceWrite: true }).catch(() => {});
    }
  }
  return existed;
}

export async function stopStudentScreenHttpAsync(studentCode: string): Promise<boolean> {
  const code = String(studentCode || '').trim().toUpperCase();
  if (!code) return false;
  const existed = labStudentScreens.delete(code);
  broadcastLabEvent('lab:student_screen_stop', { studentCode: code }, 'trainer');
  if (shouldSyncLabToCloud()) {
    await patchLabCloudState((state) => {
      if (state.studentScreens) {
        delete state.studentScreens[code];
      }
    }, { forceWrite: true }).catch(() => false);
  }
  return existed;
}

export function requestStudentScreenHttp(studentCode: string, trainerName = 'المدرب') {
  const code = String(studentCode || '').trim().toUpperCase();
  if (!code) return;
  const cleanTrainer = String(trainerName || 'المدرب').trim().slice(0, 60);
  labPendingScreenRequests.set(code, { trainerName: cleanTrainer, requestedAt: Date.now() });
  sendToStudentByCode(code, 'lab:request_screen_share', {
    trainerName: cleanTrainer,
    ts: Date.now()
  });
}

export function getPendingScreenRequest(studentCode: string): { trainerName: string; requestedAt: number } | null {
  const code = String(studentCode || '').trim().toUpperCase();
  if (!code) return null;
  const req = labPendingScreenRequests.get(code);
  if (!req) return null;
  if (Date.now() - req.requestedAt > 3 * 60 * 1000) {
    labPendingScreenRequests.delete(code);
    return null;
  }
  return req;
}

export function clearPendingScreenRequest(studentCode: string) {
  const code = String(studentCode || '').trim().toUpperCase();
  if (code) labPendingScreenRequests.delete(code);
}

export function getLabEphemeralMessages(studentCode?: string): LabEphemeralMessage[] {
  if (!studentCode) return labEphemeralMessages.slice(-40);
  const codeUpper = String(studentCode).trim().toUpperCase();
  return labEphemeralMessages.filter((m) => m.studentCode.toUpperCase() === codeUpper).slice(-30);
}

export function isStudentHandRaised(studentCode: string): boolean {
  const codeUpper = String(studentCode || '').trim().toUpperCase();
  return Boolean(codeUpper && labRaisedHands.has(codeUpper));
}

export function setStudentHandRaisedHttp(
  studentCode: string,
  studentName: string,
  raised: boolean,
  reason = 'طلب مساعدة من المعمل',
  branchId = 'global'
): LabRaisedHand[] {
  const code = String(studentCode || '').trim().toUpperCase();
  if (!code) return getLabRaisedHands();
  const name = String(studentName || code).trim().slice(0, 60);
  if (raised) {
    labRaisedHands.set(code, {
      studentCode: code,
      studentName: name,
      reason: String(reason || 'طلب مساعدة من المعمل').trim().slice(0, 120),
      raisedAt: Date.now(),
      branchId: branchId || 'global'
    });
  } else {
    labRaisedHands.delete(code);
  }
  broadcastRaisedHandsToTrainers();
  sendToStudentByCode(code, 'lab:hand_status', { raised });
  return getLabRaisedHands();
}

export function addLabHelpMessageHttp(
  studentCode: string,
  studentName: string,
  text: string,
  screenshot?: string,
  branchId = 'global'
): LabEphemeralMessage | null {
  const code = String(studentCode || '').trim().toUpperCase();
  const cleanText = String(text || '').trim().slice(0, 500);
  const cleanShot =
    typeof screenshot === 'string' && screenshot.startsWith('data:image/') && screenshot.length < 2_500_000
      ? screenshot
      : undefined;
  if (!code || (!cleanText && !cleanShot)) return null;
  const name = String(studentName || code).trim().slice(0, 60);
  const entry: LabEphemeralMessage = {
    id: `lm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    fromRole: 'student',
    studentCode: code,
    studentName: name,
    text: cleanText || '📸 لقطة شاشة للمساعدة',
    screenshot: cleanShot,
    createdAt: Date.now(),
    branchId: branchId || 'global',
    acked: false
  };
  labEphemeralMessages.push(entry);
  if (labEphemeralMessages.length > 60) {
    labEphemeralMessages.splice(0, labEphemeralMessages.length - 60);
  }
  if (cleanShot) {
    labStudentScreens.set(code, {
      studentCode: code,
      studentName: name,
      frame: cleanShot,
      isLive: false,
      updatedAt: Date.now(),
      branchId: branchId || 'global'
    });
    broadcastLabEvent('lab:student_screen_frame', labStudentScreens.get(code), 'trainer');
  }
  broadcastLabEvent('lab:student_message', entry, 'trainer');
  sendToStudentByCode(code, 'lab:message_sent', entry);
  return entry;
}

export function ackStudentHandHttp(
  studentCode: string,
  studentName?: string,
  reply?: string,
  branchId = 'global'
): { raisedHands: LabRaisedHand[]; replyEntry?: LabEphemeralMessage } {
  const code = String(studentCode || '').trim().toUpperCase();
  if (!code) return { raisedHands: getLabRaisedHands() };
  labRaisedHands.delete(code);
  const replyText = String(reply || '').trim().slice(0, 300);
  let replyEntry: LabEphemeralMessage | undefined;
  if (replyText) {
    replyEntry = {
      id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      fromRole: 'trainer',
      studentCode: code,
      studentName: String(studentName || code).slice(0, 60),
      text: replyText,
      createdAt: Date.now(),
      branchId: branchId || 'global',
      acked: true
    };
    labEphemeralMessages.push(replyEntry);
    if (labEphemeralMessages.length > 60) labEphemeralMessages.shift();
    sendToStudentByCode(code, 'lab:trainer_reply', replyEntry);
    broadcastLabEvent('lab:student_message', replyEntry, 'trainer');
  }
  sendToStudentByCode(code, 'lab:hand_status', { raised: false, acked: true, reply: replyText || 'تم الاستلام 👍' });
  broadcastRaisedHandsToTrainers();
  return { raisedHands: getLabRaisedHands(), replyEntry };
}

export function replyToStudentHttp(
  studentCode: string,
  studentName: string,
  text: string,
  branchId = 'global'
): LabEphemeralMessage | null {
  const code = String(studentCode || '').trim().toUpperCase();
  const cleanText = String(text || '').trim().slice(0, 400);
  if (!code || !cleanText) return null;
  const replyEntry: LabEphemeralMessage = {
    id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    fromRole: 'trainer',
    studentCode: code,
    studentName: String(studentName || code).slice(0, 60),
    text: cleanText,
    createdAt: Date.now(),
    branchId: branchId || 'global',
    acked: true
  };
  labEphemeralMessages.push(replyEntry);
  if (labEphemeralMessages.length > 60) labEphemeralMessages.shift();
  sendToStudentByCode(code, 'lab:trainer_reply', replyEntry);
  broadcastLabEvent('lab:student_message', replyEntry, 'trainer');
  return replyEntry;
}

export function clearLabInboxHttp() {
  labRaisedHands.clear();
  labEphemeralMessages.length = 0;
  labStudentScreens.clear();
  labPendingScreenRequests.clear();
  broadcastRaisedHandsToTrainers();
  broadcastLabEvent('lab:inbox_cleared', {}, 'trainer');
}

export function syncLabInboxFromCloud(
  cloudHands?: Array<{ studentCode: string; studentName: string; reason: string; raisedAt: number; branchId?: string }>,
  cloudMessages?: Array<{ id: string; fromRole: 'student' | 'trainer'; studentCode: string; studentName: string; text: string; createdAt: number; branchId?: string; acked?: boolean }>
) {
  if (Array.isArray(cloudHands)) {
    labRaisedHands.clear();
    for (const h of cloudHands) {
      const code = String(h?.studentCode || '').trim().toUpperCase();
      if (!code) continue;
      labRaisedHands.set(code, {
        studentCode: code,
        studentName: String(h.studentName || code).slice(0, 60),
        reason: String(h.reason || 'طلب مساعدة').slice(0, 120),
        raisedAt: Number(h.raisedAt || Date.now()),
        branchId: h.branchId || 'global'
      });
    }
  }
  if (Array.isArray(cloudMessages)) {
    const byId = new Map<string, LabEphemeralMessage>();
    for (const m of cloudMessages) {
      if (!m?.id || !m?.studentCode) continue;
      byId.set(String(m.id), {
        id: String(m.id),
        fromRole: m.fromRole === 'trainer' ? 'trainer' : 'student',
        studentCode: String(m.studentCode).trim().toUpperCase(),
        studentName: String(m.studentName || m.studentCode).slice(0, 60),
        text: String(m.text || '').slice(0, 400),
        createdAt: Number(m.createdAt || Date.now()),
        branchId: m.branchId || 'global',
        acked: Boolean(m.acked)
      });
    }
    const merged = Array.from(byId.values()).sort((a, b) => a.createdAt - b.createdAt).slice(-60);
    labEphemeralMessages.length = 0;
    labEphemeralMessages.push(...merged);
  }
}

function sendToStudentByCode(studentCode: string, event: string, data: any) {
  const target = String(studentCode || '').trim().toUpperCase();
  if (!target) return;
  const payload = JSON.stringify({ event, data, ts: Date.now() });
  clients.forEach((c) => {
    if (c.role === 'student' && (c.studentCode || '').toUpperCase() === target && c.ws.readyState === WebSocket.OPEN) {
      try { c.ws.send(payload); } catch {}
    }
  });
}

let stateProvider: (() => {
  quickQuestion: any;
  externalActivity: any;
  externalActivityCancel?: any;
  activeCeremony: any;
  activeWheel?: any;
  labStatus: any;
}) | null = null;

let cupCatalogProvider: (() => { groups: any[]; courses: any[] }) | null = null;

let examProgressHandler: ((payload: any, clientMeta: { studentCode?: string; studentName?: string }) => void) | null = null;

let studentContextProvider: ((studentCode: string) => StudentBroadcastScope | null) | null = null;
let studentPresenceHook: ((info: {
  studentCode: string;
  studentName?: string;
  branchId?: string;
  connectedAt: number;
  isLabLan?: boolean;
  networkScope?: 'lab_lan' | 'home_online';
  portalSource?: 'lab_kiosk' | 'exam_portal' | 'student_portal';
  clientIp?: string;
}) => void) | null = null;

export function registerLabStateProvider(provider: typeof stateProvider) {
  stateProvider = provider;
}

export function registerNagahHootCatalogProvider(provider: typeof cupCatalogProvider) {
  cupCatalogProvider = provider;
}

export function registerExamProgressHandler(handler: typeof examProgressHandler) {
  examProgressHandler = handler;
}

export function registerStudentContextProvider(provider: typeof studentContextProvider) {
  studentContextProvider = provider;
}

export function registerStudentPresenceHook(hook: typeof studentPresenceHook) {
  studentPresenceHook = hook;
}

// ====================================================
// Server-Authoritative NagahHoot Zero-Quota RAM Engine
// ====================================================
let nagahHootRoom: NagahHootRoom = {
  isActive: false,
  roomId: '',
  pin: '849 201',
  title: '',
  subject: '',
  grade: '',
  track: 'languages',
  stage: 'lobby',
  assistLevel: 'exam_open',
  gameMode: 'balanced',
  phasedModeEnabled: true,
  phaseDurations: { readQuestion: 5, readOptions: 0, answer: 20, reveal: 4, allAnsweredGraceSec: 0 },
  maxStarsPerMatch: DEFAULT_MAX_STARS_PER_MATCH,
  autoAdvance: false,
  defaultTimeLimit: 20,
  currentQuestionIndex: 0,
  questionEpoch: 0,
  timerSeconds: 20,
  questionStartedAt: 0,
  questions: [],
  originalQuestions: [],
  questionStats: {},
  suspiciousActivity: [],
  masteryRoundCount: 0,
  players: {},
  playerMissedByQuestion: {},
  answeredThisQuestion: {},
  answerBreakdown: [0, 0, 0, 0],
  cupStandings: [],
  activeGroupCupRank: null,
  matchRecorded: false,
  endedEarly: false,
  questionsPlayed: 0,
  highlightedWordIndices: [],
  answerKeyColor: '#fde047',
  laserPos: null,
  showLiveScoresDuringQuestion: false,
  kickedPlayerIds: [],
  stageStartedAt: 0,
  updatedAt: 0
};

const playerAnswerFlipCounts = new Map<string, number>();

let nhTimerInterval: ReturnType<typeof setInterval> | null = null;
let nhPhaseTimeout: ReturnType<typeof setTimeout> | null = null;
let nhAllAnsweredTimeout: ReturnType<typeof setTimeout> | null = null;
let nhBotTimeouts: ReturnType<typeof setTimeout>[] = [];
const prevPlayerAnswerSnapshots = new Map<
  string,
  {
    score: number;
    safeScore: number;
    streak: number;
    correctCount: number;
    answeredCount: number;
    maxStreak: number;
    totalResponseMs: number;
    timedAnswersCount: number;
    breakdownSlot: number;
  }
>();
const currQuestionOutcomeMap = new Map<string, boolean>();
const currQuestionSlotMap = new Map<string, number>();

function recomputeAnswerBreakdown(r: NagahHootRoom) {
  const next = [0, 0, 0, 0];
  currQuestionSlotMap.forEach((slot) => {
    const safeSlot = Math.max(0, Math.min(3, Number(slot) || 0));
    next[safeSlot] = (next[safeSlot] || 0) + 1;
  });
  r.answerBreakdown = next;
}

function getAvgResponseMs(p: NagahHootPlayer): number {
  const cnt = Number(p.timedAnswersCount || 0);
  if (cnt <= 0) return Number.MAX_SAFE_INTEGER;
  return Math.round(Number(p.totalResponseMs || 0) / cnt);
}

function sortNagahHootPlayers<T extends NagahHootPlayer>(list: T[]): T[] {
  return [...list].sort((a, b) => {
    if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
    if ((b.correctCount || 0) !== (a.correctCount || 0)) return (b.correctCount || 0) - (a.correctCount || 0);
    const bMax = Math.max(b.maxStreak || 0, b.streak || 0);
    const aMax = Math.max(a.maxStreak || 0, a.streak || 0);
    if (bMax !== aMax) return bMax - aMax;
    const aAvg = getAvgResponseMs(a);
    const bAvg = getAvgResponseMs(b);
    if (aAvg !== bAvg) return aAvg - bAvg;
    return String(a.nickname || '').localeCompare(String(b.nickname || ''), 'ar');
  });
}

function snapshotRanksBeforeAdvance(r: NagahHootRoom) {
  const ordered = sortNagahHootPlayers(Object.values(r.players));
  ordered.forEach((p, idx) => {
    p.prevRank = idx + 1;
  });
}

function updateRankDeltas(r: NagahHootRoom) {
  const ordered = sortNagahHootPlayers(Object.values(r.players));
  ordered.forEach((p, idx) => {
    const currRank = idx + 1;
    if (typeof p.prevRank === 'number' && p.prevRank > 0) {
      p.rankDelta = p.prevRank - currRank; // positive = climbed up
    } else {
      p.rankDelta = 0;
    }
  });
}

function computeSpecialAwards(players: NagahHootPlayer[], questionsPlayed: number) {
  if (!players.length) return [];
  const totalQ = Math.max(1, questionsPlayed || 1);
  const awards: Array<{ key: string; title: string; emoji: string; playerId: string; nickname: string; avatar: string; detail: string }> = [];

  const streakLeader = [...players]
    .filter((p) => (p.maxStreak || p.streak || 0) >= 2)
    .sort((a, b) => Math.max(b.maxStreak || 0, b.streak || 0) - Math.max(a.maxStreak || 0, a.streak || 0) || b.score - a.score)[0];
  if (streakLeader) {
    const st = Math.max(streakLeader.maxStreak || 0, streakLeader.streak || 0);
    awards.push({
      key: 'streak',
      title: 'أطول سلسلة متتالية',
      emoji: '🔥',
      playerId: streakLeader.id,
      nickname: streakLeader.nickname,
      avatar: streakLeader.avatar,
      detail: `${st} إجابات صحيحة متتالية`
    });
  }

  const speedLeader = [...players]
    .filter((p) => (p.correctCount || 0) >= 1 && (p.timedAnswersCount || 0) >= 1)
    .sort((a, b) => getAvgResponseMs(a) - getAvgResponseMs(b) || b.correctCount - a.correctCount)[0];
  if (speedLeader) {
    const sec = (getAvgResponseMs(speedLeader) / 1000).toFixed(1);
    awards.push({
      key: 'speed',
      title: 'أسرع إجابة ذكية',
      emoji: 'âš¡',
      playerId: speedLeader.id,
      nickname: speedLeader.nickname,
      avatar: speedLeader.avatar,
      detail: `متوسط ${sec} ثانية للسؤال`
    });
  }

  const accuracyLeader = [...players]
    .filter((p) => (p.correctCount || 0) >= 1 && (p.answeredCount || 0) >= 1)
    .sort((a, b) => {
      const aPct = Math.min(1, (a.correctCount || 0) / Math.max(1, a.answeredCount || totalQ));
      const bPct = Math.min(1, (b.correctCount || 0) / Math.max(1, b.answeredCount || totalQ));
      return bPct - aPct || (b.correctCount || 0) - (a.correctCount || 0) || b.score - a.score;
    })[0];
  if (accuracyLeader) {
    const pct = Math.min(100, Math.round(((accuracyLeader.correctCount || 0) / Math.max(1, accuracyLeader.answeredCount || totalQ)) * 100));
    awards.push({
      key: 'accuracy',
      title: 'قناص الدقة',
      emoji: '🎯',
      playerId: accuracyLeader.id,
      nickname: accuracyLeader.nickname,
      avatar: accuracyLeader.avatar,
      detail: `دقة ${pct}% (${accuracyLeader.correctCount}/${Math.max(1, accuracyLeader.answeredCount || totalQ)})`
    });
  }

  const climber = [...players]
    .filter((p) => (p.rankDelta || 0) >= 1)
    .sort((a, b) => (b.rankDelta || 0) - (a.rankDelta || 0) || b.score - a.score)[0];
  if (climber) {
    awards.push({
      key: 'climber',
      title: 'الأكثر صعوداً',
      emoji: '🚀',
      playerId: climber.id,
      nickname: climber.nickname,
      avatar: climber.avatar,
      detail: `تقدم +${climber.rankDelta} مراكز`
    });
  }

  return awards;
}

function getEffectiveQuestionsPlayed(r: NagahHootRoom): number {
  const statsCount = Object.values(r.questionStats || {}).filter((s) => s && s.attempts > 0).length;
  const maxAnswered = Object.values(r.players || {}).reduce((mx, p) => Math.max(mx, p.answeredCount || 0), 0);
  if (r.endedEarly) {
    return Math.max(1, Math.min(r.questions.length || 1, Math.max(statsCount, maxAnswered, r.questionsPlayed || 0)));
  }
  return Math.max(1, r.questions.length || statsCount || maxAnswered || 1);
}

function getLatencyMapByStudentCode(): Map<string, number> {
  const map = new Map<string, number>();
  clients.forEach((c) => {
    if (c.role !== 'student' || c.ws.readyState !== WebSocket.OPEN) return;
    const code = String(c.studentCode || '').trim().toUpperCase();
    if (code && typeof c.latencyMs === 'number' && Number.isFinite(c.latencyMs)) {
      map.set(code, c.latencyMs);
    }
  });
  return map;
}

function getConnectedStudentCodes(): Set<string> {
  const set = new Set<string>();
  clients.forEach((c) => {
    if (c.role !== 'student' || c.ws.readyState !== WebSocket.OPEN) return;
    const code = String(c.studentCode || '').trim().toUpperCase();
    if (code) set.add(code);
  });
  return set;
}

function snapshotCurrentQuestionStats(r: NagahHootRoom) {
  const q = r.questions[r.currentQuestionIndex];
  if (!q) return;
  if (!r.questionStats || typeof r.questionStats !== 'object') {
    r.questionStats = {};
  }
  const attempts = currQuestionOutcomeMap.size;
  let correct = 0;
  currQuestionOutcomeMap.forEach((ok) => {
    if (ok) correct++;
  });
  const wrong = Math.max(0, attempts - correct);
  const accuracyPct = attempts > 0 ? Math.round((correct / attempts) * 100) : 100;
  const correctOptionText =
    q.type === 'fill_blank' || q.type === 'short_answer'
      ? ((Array.isArray(q.acceptedAnswers) && q.acceptedAnswers[0]) || q.options?.[q.correctIndex] || '')
      : q.type === 'word_bank'
      ? (Array.isArray(q.wordBankAnswers) ? q.wordBankAnswers.join(' â† ') : '')
      : q.type === 'ordering' || q.type === 'puzzle'
      ? (Array.isArray(q.orderItems) ? q.orderItems.join(' â† ') : '')
      : q.type === 'poll'
      ? 'استطلاع رأي'
      : (q.options?.[q.correctIndex] || '');
  r.questionStats[q.id] = {
    questionId: q.id,
    questionIndex: r.currentQuestionIndex,
    questionText: String(q.question || ''),
    correctOptionText: String(correctOptionText || ''),
    lessonLabel: q.lessonLabel ? String(q.lessonLabel).trim() : undefined,
    unitLabel: q.unitLabel ? String(q.unitLabel).trim() : undefined,
    sourceLabel: q.sourceLabel ? String(q.sourceLabel).trim() : undefined,
    attempts,
    correct,
    wrong,
    accuracyPct
  };
}

function recordSuspiciousAnomaly(
  r: NagahHootRoom,
  entry: Omit<NagahHootSuspiciousActivity, 'id' | 'timestamp'>
) {
  if (!Array.isArray(r.suspiciousActivity)) r.suspiciousActivity = [];
  const exists = r.suspiciousActivity.some(
    (a) => a.playerId === entry.playerId && a.questionIndex === entry.questionIndex && a.reasonCode === entry.reasonCode
  );
  if (exists) return;
  r.suspiciousActivity.unshift({
    ...entry,
    id: `nha-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    reviewed: false
  });
  if (r.suspiciousActivity.length > 120) {
    r.suspiciousActivity = r.suspiciousActivity.slice(0, 120);
  }
}

function computeLessonAnalytics(r: NagahHootRoom): {
  lessonAnalytics: NagahHootLessonAnalytic[];
  unlinkedQuestionCount: number;
} {
  const byTopic = new Map<
    string,
    { topicLabel: string; sourceTagType: 'lessonLabel' | 'unitLabel' | 'sourceLabel'; questionIds: Set<string>; attempts: number; correct: number; wrong: number }
  >();
  let unlinkedQuestionCount = 0;

  for (const q of r.questions || []) {
    const lesson = q.lessonLabel ? String(q.lessonLabel).trim() : '';
    const unit = q.unitLabel ? String(q.unitLabel).trim() : '';
    const source = q.sourceLabel ? String(q.sourceLabel).trim() : '';
    const topicLabel = lesson || unit || source;
    if (!topicLabel) {
      unlinkedQuestionCount += 1;
      continue;
    }
    const sourceTagType: 'lessonLabel' | 'unitLabel' | 'sourceLabel' = lesson
      ? 'lessonLabel'
      : unit
      ? 'unitLabel'
      : 'sourceLabel';
    const stat = r.questionStats?.[q.id];
    const bucket = byTopic.get(topicLabel) || {
      topicLabel,
      sourceTagType,
      questionIds: new Set<string>(),
      attempts: 0,
      correct: 0,
      wrong: 0
    };
    bucket.questionIds.add(q.id);
    if (stat && stat.attempts > 0) {
      bucket.attempts += stat.attempts;
      bucket.correct += stat.correct;
      bucket.wrong += stat.wrong;
    }
    byTopic.set(topicLabel, bucket);
  }

  const lessonAnalytics: NagahHootLessonAnalytic[] = Array.from(byTopic.values())
    .map((b) => ({
      topicLabel: b.topicLabel,
      sourceTagType: b.sourceTagType,
      totalQuestions: b.questionIds.size,
      attempts: b.attempts,
      correct: b.correct,
      wrong: b.wrong,
      accuracyPct: b.attempts > 0 ? Math.round((b.correct / b.attempts) * 100) : 100
    }))
    .sort((a, b) => a.accuracyPct - b.accuracyPct || b.wrong - a.wrong);

  return { lessonAnalytics, unlinkedQuestionCount };
}

function touchNagahHootUpdatedAt() {
  nagahHootRoom.updatedAt = Math.max(Date.now(), (nagahHootRoom.updatedAt || 0) + 1);
}

function bumpQuestionEpoch(): number {
  nagahHootRoom.questionEpoch = (nagahHootRoom.questionEpoch || 0) + 1;
  playerAnswerFlipCounts.clear();
  return nagahHootRoom.questionEpoch;
}

function clearNagahHootTimers() {
  if (nhTimerInterval) {
    clearInterval(nhTimerInterval);
    nhTimerInterval = null;
  }
  if (nhPhaseTimeout) {
    clearTimeout(nhPhaseTimeout);
    nhPhaseTimeout = null;
  }
  if (nhAllAnsweredTimeout) {
    clearTimeout(nhAllAnsweredTimeout);
    nhAllAnsweredTimeout = null;
  }
  if (nhBotTimeouts.length > 0) {
    nhBotTimeouts.forEach((t) => clearTimeout(t));
    nhBotTimeouts = [];
  }
}

function getCatalogForCup() {
  try {
    return cupCatalogProvider?.() || { groups: [], courses: [] };
  } catch {
    return { groups: [], courses: [] };
  }
}

function sanitizeNagahHootState(role: 'trainer' | 'student') {
  const r = nagahHootRoom;
  if (!r.isActive) {
    return {
      isActive: false,
      roomId: r.roomId || '',
      closedByHost: Boolean(r.closedByHost),
      updatedAt: Number(r.updatedAt || 0)
    };
  }

  const currentQ = r.questions[r.currentQuestionIndex] || null;
  const isRevealedOrBeyond = r.stage === 'reveal_answer' || r.stage === 'leaderboard' || r.stage === 'podium';

  let safeQuestion: any = null;
  if (currentQ) {
    const hideExplanation = role === 'student' && r.assistLevel === 'exam_strict' && !isRevealedOrBeyond;
    const hideTranslation = role === 'student' && r.assistLevel === 'exam_strict' && !isRevealedOrBeyond;
    const rotateArr = <T,>(arr: T[], seed: string): T[] => {
      if (arr.length <= 1) return arr;
      let h = 7;
      for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
      const shift = (Math.abs(h) % (arr.length - 1)) + 1;
      return [...arr.slice(shift), ...arr.slice(0, shift)];
    };
    const wbPoolSource = Array.isArray(currentQ.wordBankWords) && currentQ.wordBankWords.length > 0
      ? currentQ.wordBankWords
      : Array.isArray(currentQ.wordBankAnswers)
      ? currentQ.wordBankAnswers
      : [];
    safeQuestion = {
      id: currentQ.id,
      type: currentQ.type,
      question: currentQ.question,
      questionAr: hideTranslation ? undefined : currentQ.questionAr,
      questionEn: hideTranslation ? undefined : currentQ.questionEn,
      options: currentQ.options,
      optionsAr: hideTranslation ? undefined : currentQ.optionsAr,
      optionsEn: hideTranslation ? undefined : currentQ.optionsEn,
      timeLimit: currentQ.timeLimit,
      timeLimitCustomized: currentQ.timeLimitCustomized,
      pointsType: currentQ.pointsType,
      useSpeed: currentQ.useSpeed,
      emojiOrTheme: currentQ.emojiOrTheme,
      hintAr: role === 'trainer' || (!hideExplanation && r.assistLevel === 'training') ? currentQ.hintAr : undefined,
      sourceLabel: role === 'trainer' ? currentQ.sourceLabel : undefined,
      unitLabel: role === 'trainer' ? currentQ.unitLabel : undefined,
      lessonLabel: role === 'trainer' ? currentQ.lessonLabel : undefined,
      difficulty: currentQ.difficulty,
      correctIndex: role === 'trainer' || isRevealedOrBeyond ? currentQ.correctIndex : undefined,
      acceptedAnswers: role === 'trainer' || isRevealedOrBeyond ? currentQ.acceptedAnswers : undefined,
      pairs: role === 'trainer' || isRevealedOrBeyond ? currentQ.pairs : undefined,
      leftItems: Array.isArray(currentQ.pairs) ? currentQ.pairs.map((p) => p.left) : undefined,
      rightPool: Array.isArray(currentQ.pairs) ? rotateArr(currentQ.pairs.map((p) => p.right), currentQ.id) : undefined,
      orderItems: role === 'trainer' || isRevealedOrBeyond ? currentQ.orderItems : undefined,
      orderPool: Array.isArray(currentQ.orderItems) ? rotateArr([...currentQ.orderItems], currentQ.id) : undefined,
      wordBankAnswers: role === 'trainer' || isRevealedOrBeyond ? currentQ.wordBankAnswers : undefined,
      wordBankPool: wbPoolSource.length > 0 ? rotateArr([...wbPoolSource], `${currentQ.id}-wb`) : undefined,
      wordBankSlotCount: Array.isArray(currentQ.wordBankAnswers) ? currentQ.wordBankAnswers.length : undefined,
      explanation: role === 'trainer' || isRevealedOrBeyond || !hideExplanation ? currentQ.explanation : undefined,
      explanationAr: role === 'trainer' || isRevealedOrBeyond || !hideExplanation ? currentQ.explanationAr : undefined,
      explanationEn: role === 'trainer' || isRevealedOrBeyond || !hideExplanation ? currentQ.explanationEn : undefined
    };
  }

  const latencyMap = getLatencyMapByStudentCode();
  const effectivePlayed = getEffectiveQuestionsPlayed(r);
  const isActiveQuestionPhase =
    r.stage === 'read_question' || r.stage === 'read_options' || r.stage === 'question';
  const showLiveScores = Boolean(r.showLiveScoresDuringQuestion);
  const maskCurrentQuestionPoints = isActiveQuestionPhase && !showLiveScores;
  const hidePeerAnswersForStudent =
    role === 'student' &&
    r.stage !== 'reveal_answer' &&
    r.stage !== 'leaderboard' &&
    r.stage !== 'podium';

  const getMaskedBasePlayer = (p: NagahHootPlayer) => {
    const answeredCurr = r.answeredThisQuestion[p.id] !== undefined;
    if (!maskCurrentQuestionPoints || !answeredCurr) {
      return p;
    }
    const prevSnap = prevPlayerAnswerSnapshots.get(p.id);
    const heldScore = prevSnap
      ? prevSnap.score
      : Math.max(0, (Number(p.score) || 0) - (Number(p.lastEarnedPoints) || 0));
    const heldCorrect = prevSnap
      ? prevSnap.correctCount
      : Math.max(0, (Number(p.correctCount) || 0) - (p.lastAnswerCorrect ? 1 : 0));
    const heldStreak = prevSnap ? prevSnap.streak : p.streak;
    return {
      ...p,
      score: heldScore,
      correctCount: heldCorrect,
      streak: heldStreak,
      lastEarnedPoints: undefined,
      lastAnswerCorrect: undefined,
      lastAnswerPartial: undefined
    };
  };

  const rawPlayersForView = Object.values(r.players).map(getMaskedBasePlayer);
  const orderedPlayersForView = maskCurrentQuestionPoints
    ? [...rawPlayersForView].sort((a, b) => {
        const aAns = r.answeredThisQuestion[a.id] !== undefined ? 0 : 1;
        const bAns = r.answeredThisQuestion[b.id] !== undefined ? 0 : 1;
        if (aAns !== bAns) return aAns - bAns;
        return String(a.nickname || '').localeCompare(String(b.nickname || ''), 'ar') || String(a.id).localeCompare(String(b.id));
      })
    : sortNagahHootPlayers(rawPlayersForView);

  const playersArray = orderedPlayersForView.map((p, idx) => {
    const lookupCode = String(p.traineeCode || p.id || '').trim().toUpperCase();
    const liveLatency = lookupCode ? latencyMap.get(lookupCode) : undefined;
    const avgResponseMs = (p.timedAnswersCount || 0) > 0 ? getAvgResponseMs(p) : undefined;
    const denom = Math.max(1, r.stage === 'podium' ? effectivePlayed : (p.answeredCount || effectivePlayed));
    const accuracyPct = p.answeredCount > 0 ? Math.min(100, Math.round(((p.correctCount || 0) / denom) * 100)) : 0;
    const missedMap = r.playerMissedByQuestion?.[p.id] || {};
    const playerMissedEntries = Object.values(missedMap);
    const missedTopics = Array.from(
      new Set(
        playerMissedEntries
          .map((m) => String(m.topic || '').trim())
          .filter(Boolean)
      )
    );
    const exposeCoaching = r.stage === 'podium' || role === 'trainer';
    const basePlayer: any = {
      ...p,
      rank: maskCurrentQuestionPoints ? undefined : idx + 1,
      avgResponseMs,
      accuracyPct,
      maxStreak: Math.max(p.maxStreak || 0, p.streak || 0),
      latencyMs: p.isBot ? 4 : liveLatency,
      wsOnline: p.isBot ? true : lookupCode ? latencyMap.has(lookupCode) : false,
      answeredCurrent: role === 'trainer' || isRevealedOrBeyond ? r.answeredThisQuestion[p.id] !== undefined : undefined,
      ...(exposeCoaching
        ? {
            missedTopics,
            missedQuestions: playerMissedEntries.slice(0, 5)
          }
        : {})
    };
    if (hidePeerAnswersForStudent || maskCurrentQuestionPoints) {
      delete basePlayer.lastAnswerCorrect;
      delete basePlayer.lastEarnedPoints;
      delete basePlayer.lastAnswerPartial;
    }
    if (hidePeerAnswersForStudent) {
      delete basePlayer.lastAnswerIndex;
      delete basePlayer.lastAnswerText;
      delete basePlayer.lastSubmittedAnswer;
    }
    return basePlayer;
  });
  const teamMap = new Map<string, { teamName: string; totalScore: number; playersCount: number; correctCount: number }>();
  playersArray.forEach((p) => {
    const teamName = (p.groupName || r.groupName || 'فريق النجاح').trim();
    const prev = teamMap.get(teamName) || { teamName, totalScore: 0, playersCount: 0, correctCount: 0 };
    prev.totalScore += Number(p.score) || 0;
    prev.playersCount += 1;
    prev.correctCount += Number(p.correctCount) || 0;
    teamMap.set(teamName, prev);
  });
  const teamStandings = Array.from(teamMap.values()).sort((a, b) => b.totalScore - a.totalScore);
  const missedQuestions = Object.values(r.questionStats || {})
    .filter((qs) => qs.attempts > 0 && qs.wrong > 0)
    .sort((a, b) => a.accuracyPct - b.accuracyPct || b.wrong - a.wrong);
  const easiestQuestion =
    Object.values(r.questionStats || {})
      .filter((qs) => qs.attempts > 0 && qs.accuracyPct >= 50)
      .sort((a, b) => b.accuracyPct - a.accuracyPct || b.attempts - a.attempts)[0] || null;
  const currentMaxDurationSec =
    r.stage === 'read_question'
      ? Math.max(1, Number(r.activeStageDurationSec) || Number(r.phaseDurations?.readQuestion) || 5)
      : r.stage === 'read_options'
      ? Math.max(1, Number(r.activeStageDurationSec) || Number(r.phaseDurations?.readOptions) || 5)
      : r.stage === 'question'
      ? Math.max(
          5,
          Number(r.activeStageDurationSec) ||
            resolveEffectiveAnswerSeconds(currentQ, r.phaseDurations?.answer, r.defaultTimeLimit)
        )
      : 0;
  const currentRoundId = buildNagahHootRoundId(r.roomId, r.currentQuestionIndex, r.questionEpoch || 0);

  const { lessonAnalytics, unlinkedQuestionCount } = computeLessonAnalytics(r);

  return {
    isActive: r.isActive,
    roomId: r.roomId,
    roundId: currentRoundId,
    pin: r.pin,
    title: r.title,
    subject: r.subject,
    grade: r.grade,
    courseId: r.courseId,
    courseName: r.courseName,
    groupId: r.groupId,
    groupName: r.groupName,
    track: r.track,
    stage: r.stage,
    assistLevel: r.assistLevel,
    gameMode: r.gameMode,
    millionaireLadder:
      r.gameMode === 'millionaire'
        ? r.questions.map((_, qIdx) => resolveMillionaireRung(qIdx, r.questions.length))
        : undefined,
    currentMillionaireRung:
      r.gameMode === 'millionaire'
        ? resolveMillionaireRung(r.currentQuestionIndex, r.questions.length)
        : undefined,
    phasedModeEnabled: r.phasedModeEnabled,
    phaseDurations: r.phaseDurations,
    maxStarsPerMatch: r.maxStarsPerMatch,
    autoAdvance: r.autoAdvance,
    defaultTimeLimit: r.defaultTimeLimit,
    currentQuestionIndex: r.currentQuestionIndex,
    questionEpoch: r.questionEpoch || 0,
    questionStartedAt: r.questionStartedAt || 0,
    stageStartedAt: r.stageStartedAt || 0,
    totalQuestions: r.questions.length,
    questionsPlayed: r.stage === 'podium' ? effectivePlayed : Math.min(r.questions.length, r.currentQuestionIndex + 1),
    endedEarly: Boolean(r.endedEarly),
    timerSeconds: r.timerSeconds,
    currentMaxDurationSec,
    currentQuestion: safeQuestion,
    questions: role === 'trainer' ? r.questions : undefined,
    players: playersArray,
    teamStandings,
    totalPlayersCount: playersArray.length,
    responsesCount: Object.keys(r.answeredThisQuestion).length,
    remainingCount: Math.max(0, playersArray.length - Object.keys(r.answeredThisQuestion).length),
    answeredPlayerIds: Object.keys(r.answeredThisQuestion),
    answerBreakdown: role === 'trainer' || isRevealedOrBeyond ? r.answerBreakdown : [0, 0, 0, 0],
    questionStats: role === 'trainer' || r.stage === 'podium' ? r.questionStats || {} : undefined,
    missedQuestions: role === 'trainer' || r.stage === 'podium' ? missedQuestions : undefined,
    easiestQuestion: role === 'trainer' || r.stage === 'podium' ? easiestQuestion : undefined,
    lessonAnalytics: role === 'trainer' || r.stage === 'podium' ? lessonAnalytics : undefined,
    unlinkedQuestionCount: role === 'trainer' || r.stage === 'podium' ? unlinkedQuestionCount : undefined,
    suspiciousActivity: role === 'trainer' ? r.suspiciousActivity || [] : undefined,
    specialAwards: r.stage === 'podium' ? computeSpecialAwards(playersArray, effectivePlayed) : undefined,
    masteryRoundCount: r.masteryRoundCount || 0,
    cupStandings: r.stage === 'podium' ? r.cupStandings : undefined,
    activeGroupCupRank: r.stage === 'podium' ? r.activeGroupCupRank : undefined,
    highlightedWordIndices: r.highlightedWordIndices || [],
    answerKeyColor: r.answerKeyColor || '#fde047',
    laserPos: r.laserPos || null,
    showLiveScoresDuringQuestion: showLiveScores,
    kickedPlayerIds: Array.isArray(r.kickedPlayerIds) ? r.kickedPlayerIds : [],
    closedByHost: Boolean(r.closedByHost),
    updatedAt: r.updatedAt
  };
}

export type NagahHootStateChangeHook = (snapshot: any, reason: string) => void;
let nagahHootStateChangeHook: NagahHootStateChangeHook | null = null;

export function registerNagahHootStateChangeHook(hook: NagahHootStateChangeHook | null) {
  nagahHootStateChangeHook = hook;
}

function broadcastNagahHootState(reason = 'state_change', syncCloud = true) {
  const trainerPayload = JSON.stringify({ event: 'nagahhoot:state', data: sanitizeNagahHootState('trainer'), ts: Date.now() });
  const studentPayload = JSON.stringify({ event: 'nagahhoot:state', data: sanitizeNagahHootState('student'), ts: Date.now() });
  clients.forEach((c) => {
    if (c.ws.readyState !== WebSocket.OPEN) return;
    try {
      c.ws.send(c.role === 'trainer' ? trainerPayload : studentPayload);
    } catch {}
  });
  if (syncCloud && nagahHootStateChangeHook) {
    try {
      nagahHootStateChangeHook(exportNagahHootSnapshot(), reason);
    } catch {}
  }
}

function finalizeMatchCupStandingsIfNeeded() {
  const r = nagahHootRoom;
  if (!r.matchRecorded) {
    r.matchRecorded = true;
    const playersList = sortNagahHootPlayers(Object.values(r.players));
    const totalTeamPoints = playersList.reduce((acc, p) => acc + (Number(p.score) || 0), 0);
    const totalQ = getEffectiveQuestionsPlayed(r);
    r.questionsPlayed = totalQ;
    const avgScorePct =
      playersList.length > 0
        ? Math.min(
            100,
            Math.round(
              (playersList.reduce((acc, p) => acc + (Math.min(p.correctCount || 0, totalQ) / totalQ) * 100, 0) /
                playersList.length)
            )
          )
        : 0;
    const topPlayer = playersList[0];

    const awards = claimMatchStarAwardsOnce(
      r.roomId || `match-${Date.now()}`,
      playersList.map((p) => ({
        id: p.id,
        traineeCode: p.traineeCode,
        correctCount: p.correctCount || 0,
        answeredCount: p.answeredCount || 0
      })),
      totalQ,
      r.maxStarsPerMatch || DEFAULT_MAX_STARS_PER_MATCH
    );
    playersList.forEach((p) => {
      if (awards[p.id]) {
        p.starsEarned = awards[p.id].starsEarned;
      }
    });

    if (playersList.some((p) => (p.answeredCount || 0) > 0 || (p.score || 0) > 0)) {
      recordNagahHootMatch({
        title: r.endedEarly ? `${r.title || 'تحدي نجاح هوت'} (إنهاء مبكر)` : (r.title || 'تحدي نجاح هوت المباشر'),
        groupId: r.groupId || 'general',
        groupName: r.groupName || 'المجموعة النشطة',
        courseId: r.courseId,
        courseName: r.courseName || r.subject,
        grade: r.grade,
        track: r.track,
        questionsCount: totalQ,
        playersCount: playersList.length,
        totalTeamPoints,
        avgScorePct,
        topPlayerName: topPlayer?.realName || topPlayer?.nickname,
        topPlayerScore: topPlayer?.score || 0
      });
    }
  }
  const { groups, courses } = getCatalogForCup();
  const standings = computeCenterGroupCupStandings(groups, courses);
  r.cupStandings = standings;
  r.activeGroupCupRank =
    standings.find((s) => s.groupId === r.groupId || (r.groupName && s.groupName === r.groupName)) ||
    standings[0] ||
    null;
}

function finishMatchToPodiumServer(endedEarly: boolean) {
  clearNagahHootTimers();
  const r = nagahHootRoom;
  if (!r.isActive) return false;
  if (r.stage === 'question' || Object.keys(r.answeredThisQuestion || {}).length > 0) {
    snapshotCurrentQuestionStats(r);
  }
  updateRankDeltas(r);
  bumpQuestionEpoch();
  r.endedEarly = endedEarly;
  r.questionsPlayed = getEffectiveQuestionsPlayed(r);
  r.stage = 'podium';
  r.timerSeconds = 0;
  r.laserPos = null;
  finalizeMatchCupStandingsIfNeeded();
  r.stageStartedAt = Date.now();
  touchNagahHootUpdatedAt();
  broadcastNagahHootState();
  return true;
}

function triggerRevealAnswerServer() {
  clearNagahHootTimers();
  if (!nagahHootRoom.isActive || nagahHootRoom.stage !== 'question') return;
  snapshotCurrentQuestionStats(nagahHootRoom);
  updateRankDeltas(nagahHootRoom);
  const epoch = bumpQuestionEpoch();
  const activeRoomId = nagahHootRoom.roomId;
  nagahHootRoom.stage = 'reveal_answer';
  nagahHootRoom.timerSeconds = 0;
  nagahHootRoom.stageStartedAt = Date.now();
  touchNagahHootUpdatedAt();
  broadcastNagahHootState();

  if (nagahHootRoom.autoAdvance) {
    const revealMs = Math.max(2000, Math.min(15000, (Number(nagahHootRoom.phaseDurations?.reveal) || 4) * 1000));
    nhPhaseTimeout = setTimeout(() => {
      if (
        nagahHootRoom.isActive &&
        nagahHootRoom.roomId === activeRoomId &&
        nagahHootRoom.questionEpoch === epoch &&
        nagahHootRoom.stage === 'reveal_answer'
      ) {
        advanceFromRevealOrLeaderboard();
      }
    }, revealMs);
  }
}

function openAnswerPhaseServer(qIndex: number) {
  clearNagahHootTimers();
  const r = nagahHootRoom;
  const q = r.questions[qIndex];
  if (!q) return;
  const epoch = bumpQuestionEpoch();
  const roundId = buildNagahHootRoundId(r.roomId, qIndex, epoch);
  const limit = resolveEffectiveAnswerSeconds(q, r.phaseDurations?.answer, r.defaultTimeLimit);
  const nowTs = Date.now();
  r.currentQuestionIndex = qIndex;
  r.stage = 'question';
  r.timerSeconds = limit;
  r.activeStageDurationSec = limit;
  r.questionStartedAt = nowTs;
  r.stageStartedAt = nowTs;
  touchNagahHootUpdatedAt();
  broadcastNagahHootState();

  const bots = Object.values(r.players).filter((p) => p.isBot);
  bots.forEach((bot) => {
    const delayMs = Math.floor(900 + Math.random() * Math.max(1200, (limit - 2) * 1000));
    const bt = setTimeout(() => {
      if (!r.isActive || r.questionEpoch !== epoch || r.stage !== 'question' || r.currentQuestionIndex !== qIndex) return;
      const optCount = Math.max(2, q.options.length);
      const chosen = Math.random() < 0.72 ? q.correctIndex : Math.floor(Math.random() * optCount);
      applyPlayerAnswerServer(bot.id, {
        optionIndex: chosen,
        wordBank: q.type === 'word_bank' ? (q.wordBankAnswers || []) : undefined,
        order: q.type === 'ordering' || q.type === 'puzzle' ? (q.orderItems || []) : undefined,
        questionIndex: qIndex,
        questionId: q.id,
        questionEpoch: epoch,
        roundId
      });
    }, delayMs);
    nhBotTimeouts.push(bt);
  });

  if (r.gameMode !== 'trainer_paced') {
    nhTimerInterval = setInterval(() => {
      if (!r.isActive || r.questionEpoch !== epoch || r.stage !== 'question') {
        clearNagahHootTimers();
        return;
      }
      const durMs = Math.max(1000, limit * 1000);
      const elapsedMs = Math.max(0, Date.now() - nowTs);
      r.timerSeconds = Math.max(0, Math.ceil((durMs - elapsedMs) / 1000));
      touchNagahHootUpdatedAt();
      if (r.timerSeconds <= 0) {
        triggerRevealAnswerServer();
      } else {
        broadcastLabEvent('nagahhoot:tick', {
          timerSeconds: r.timerSeconds,
          stage: r.stage,
          questionIndex: r.currentQuestionIndex,
          questionEpoch: epoch,
          roundId
        });
      }
    }, 1000);
  }
}

function startReadOptionsPhaseServer(qIndex: number) {
  clearNagahHootTimers();
  const r = nagahHootRoom;
  const q = r.questions[qIndex];
  if (!q) return;
  const rawReadOpts = Number(r.phaseDurations?.readOptions ?? 0);
  if (!Number.isFinite(rawReadOpts) || rawReadOpts <= 0) {
    openAnswerPhaseServer(qIndex);
    return;
  }
  const epoch = bumpQuestionEpoch();
  const readOptsSec = Math.max(1, Math.min(60, Math.round(rawReadOpts)));
  const nowTs = Date.now();
  r.currentQuestionIndex = qIndex;
  r.stage = 'read_options';
  r.timerSeconds = readOptsSec;
  r.activeStageDurationSec = readOptsSec;
  r.stageStartedAt = nowTs;
  touchNagahHootUpdatedAt();
  broadcastNagahHootState();

  if (r.gameMode !== 'trainer_paced') {
    nhTimerInterval = setInterval(() => {
      if (!r.isActive || r.questionEpoch !== epoch || r.stage !== 'read_options') {
        clearNagahHootTimers();
        return;
      }
      const durMs = Math.max(1000, readOptsSec * 1000);
      const elapsedMs = Math.max(0, Date.now() - nowTs);
      r.timerSeconds = Math.max(0, Math.ceil((durMs - elapsedMs) / 1000));
      touchNagahHootUpdatedAt();
      if (r.timerSeconds <= 0) {
        openAnswerPhaseServer(qIndex);
      } else {
        broadcastLabEvent('nagahhoot:tick', {
          timerSeconds: r.timerSeconds,
          stage: r.stage,
          questionIndex: r.currentQuestionIndex,
          questionEpoch: epoch
        });
      }
    }, 1000);
  }
}

function startQuestionServer(qIndex: number) {
  clearNagahHootTimers();
  const r = nagahHootRoom;
  const q = r.questions[qIndex];
  if (!q) {
    finishMatchToPodiumServer(false);
    return;
  }

  snapshotRanksBeforeAdvance(r);
  r.currentQuestionIndex = qIndex;
  r.answeredThisQuestion = {};
  r.answerBreakdown = [0, 0, 0, 0];
  prevPlayerAnswerSnapshots.clear();
  currQuestionOutcomeMap.clear();
  currQuestionSlotMap.clear();
  r.highlightedWordIndices = [];
  r.laserPos = null;
  Object.values(r.players).forEach((p) => {
    p.lastAnswerIndex = undefined;
    p.lastEarnedPoints = undefined;
    p.lastAnswerCorrect = undefined;
    p.lastAnswerPartial = undefined;
    p.lastResponseMs = undefined;
    p.activeLifelineResult = undefined;
  });

  const rawReadQ = Number(r.phaseDurations?.readQuestion ?? 4);
  if (r.gameMode === 'trainer_paced' || !r.phasedModeEnabled || !Number.isFinite(rawReadQ) || rawReadQ <= 0) {
    openAnswerPhaseServer(qIndex);
    return;
  }

  const epoch = bumpQuestionEpoch();
  const readQSec = Math.max(1, Math.min(60, Math.round(rawReadQ)));
  const nowTs = Date.now();
  r.stage = 'read_question';
  r.timerSeconds = readQSec;
  r.activeStageDurationSec = readQSec;
  r.stageStartedAt = nowTs;
  touchNagahHootUpdatedAt();
  broadcastNagahHootState();

  // Note: trainer_paced already returned above, so this branch always schedules the timer.
  nhTimerInterval = setInterval(() => {
    if (!r.isActive || r.questionEpoch !== epoch || r.stage !== 'read_question') {
      clearNagahHootTimers();
      return;
    }
    const durMs = Math.max(1000, readQSec * 1000);
    const elapsedMs = Math.max(0, Date.now() - nowTs);
    r.timerSeconds = Math.max(0, Math.ceil((durMs - elapsedMs) / 1000));
    touchNagahHootUpdatedAt();
    if (r.timerSeconds <= 0) {
      const nextReadOpts = Number(r.phaseDurations?.readOptions ?? 0);
      if (nextReadOpts > 0) {
        startReadOptionsPhaseServer(qIndex);
      } else {
        openAnswerPhaseServer(qIndex);
      }
    } else {
      broadcastLabEvent('nagahhoot:tick', {
        timerSeconds: r.timerSeconds,
        stage: r.stage,
        questionIndex: r.currentQuestionIndex,
        questionEpoch: epoch
      });
    }
  }, 1000);
}

function advanceFromRevealOrLeaderboard() {
  clearNagahHootTimers();
  const r = nagahHootRoom;
  if (!r.isActive) return;

  if (r.stage === 'get_ready') {
    startQuestionServer(r.currentQuestionIndex || 0);
    return;
  }

  if (r.stage === 'read_question') {
    const nextReadOpts = Number(r.phaseDurations?.readOptions ?? 0);
    if (nextReadOpts > 0) {
      startReadOptionsPhaseServer(r.currentQuestionIndex);
    } else {
      openAnswerPhaseServer(r.currentQuestionIndex);
    }
    return;
  }
  if (r.stage === 'read_options') {
    openAnswerPhaseServer(r.currentQuestionIndex);
    return;
  }
  if (r.stage === 'question') {
    triggerRevealAnswerServer();
    return;
  }

  if (r.stage === 'reveal_answer') {
    if (r.currentQuestionIndex >= r.questions.length - 1) {
      finishMatchToPodiumServer(false);
    } else {
      const epoch = bumpQuestionEpoch();
      const activeRoomId = r.roomId;
      r.stage = 'leaderboard';
      r.stageStartedAt = Date.now();
      touchNagahHootUpdatedAt();
      broadcastNagahHootState();
      if (r.autoAdvance) {
        nhPhaseTimeout = setTimeout(() => {
          if (
            nagahHootRoom.isActive &&
            nagahHootRoom.roomId === activeRoomId &&
            nagahHootRoom.questionEpoch === epoch &&
            nagahHootRoom.stage === 'leaderboard'
          ) {
            advanceFromRevealOrLeaderboard();
          }
        }, 3800);
      }
    }
  } else if (r.stage === 'leaderboard') {
    if (r.currentQuestionIndex < r.questions.length - 1) {
      startQuestionServer(r.currentQuestionIndex + 1);
    } else {
      finishMatchToPodiumServer(false);
    }
  }
}

function isPlayerKickedFromRoom(r: NagahHootRoom, ...candidates: Array<string | undefined>): boolean {
  const kickedList = Array.isArray(r.kickedPlayerIds) ? r.kickedPlayerIds : [];
  if (kickedList.length === 0) return false;
  const set = new Set(kickedList.map((s) => String(s).trim().toUpperCase()).filter(Boolean));
  return candidates.some((c) => {
    const norm = String(c || '').trim().toUpperCase();
    return Boolean(norm && set.has(norm));
  });
}

function applyPlayerAnswerServer(
  playerKey: string,
  payload: {
    optionIndex?: number;
    textAnswer?: string;
    pairs?: Record<string, string>;
    order?: string[];
    wordBank?: string[];
    questionIndex?: number;
    questionId?: string;
    questionEpoch?: number;
    roundId?: string;
  }
) {
  const r = nagahHootRoom;
  const player = r.players[playerKey];
  if (!r.isActive || !player) return false;
  if (isPlayerKickedFromRoom(r, playerKey, player.id, player.traineeCode, player.traineeId)) {
    return false;
  }
  const inGraceRevealWindow =
    r.stage === 'reveal_answer' &&
    r.answeredThisQuestion[playerKey] === undefined &&
    Date.now() - Number(r.stageStartedAt || 0) <= 2500;
  // Reject answers before Go signal (read_question / read_options) or after close/grace window
  if (r.stage !== 'question' && !inGraceRevealWindow) return false;

  const q = r.questions[r.currentQuestionIndex];
  if (!q) return false;

  const currentRoundId = buildNagahHootRoundId(r.roomId, r.currentQuestionIndex, r.questionEpoch || 0);

  // Guard against answers from another room or another question index/id while allowing slight epoch skew within the active question
  if (payload.roundId && r.roomId && !String(payload.roundId).startsWith(`${r.roomId}:`)) {
    return false;
  }
  if (typeof payload.questionIndex === 'number' && Number.isFinite(payload.questionIndex) && payload.questionIndex !== r.currentQuestionIndex) {
    return false;
  }
  if (payload.questionId && q.id && String(payload.questionId) !== String(q.id)) {
    return false;
  }

  // Allow student to freely change their answer before the question closes (clean rollback without double-counting)
  const existingSnap = prevPlayerAnswerSnapshots.get(playerKey);
  if (existingSnap) {
    player.score = existingSnap.score;
    player.safeScore = existingSnap.safeScore;
    player.streak = existingSnap.streak;
    player.correctCount = existingSnap.correctCount;
    player.answeredCount = existingSnap.answeredCount;
    player.maxStreak = existingSnap.maxStreak;
    player.totalResponseMs = existingSnap.totalResponseMs;
    player.timedAnswersCount = existingSnap.timedAnswersCount;
  }

  const baseScore = player.score;
  const baseSafeScore = Number(player.safeScore || 0);
  const baseStreak = player.streak;
  const baseCorrect = player.correctCount;
  const baseAnswered = player.answeredCount;
  const baseMaxStreak = player.maxStreak || 0;
  const baseTotalResponseMs = player.totalResponseMs || 0;
  const baseTimedAnswersCount = player.timedAnswersCount || 0;

  let isCorrect = false;
  let isPartial = false;
  let scoreRatio = 0;
  let recordedIndex = 0;
  let breakdownSlot = 0;

  if (q.type === 'fill_blank' || q.type === 'short_answer') {
    const accepted = Array.isArray(q.acceptedAnswers) && q.acceptedAnswers.length > 0
      ? q.acceptedAnswers
      : [q.options?.[q.correctIndex] || ''].filter(Boolean);
    const graded = gradeFlexibleShortAnswer(String(payload.textAnswer || ''), accepted);
    isCorrect = graded.isCorrect;
    scoreRatio = graded.scoreRatio;
    recordedIndex = isCorrect ? 0 : 1;
    breakdownSlot = recordedIndex;
  } else if (q.type === 'word_bank' && Array.isArray(q.wordBankAnswers) && q.wordBankAnswers.length > 0) {
    const submittedWords = Array.isArray(payload.wordBank) ? payload.wordBank.map(String) : [];
    const graded = gradeWordBankAnswer(submittedWords, q.wordBankAnswers, true);
    scoreRatio = graded.scoreRatio;
    isCorrect = graded.isCorrect;
    isPartial = graded.isPartial;
    recordedIndex = isCorrect ? 0 : 1;
    breakdownSlot = recordedIndex;
  } else if (q.type === 'matching' && Array.isArray(q.pairs) && q.pairs.length > 0) {
    const graded = gradeMatchingPairs(payload.pairs || {}, q.pairs, true);
    scoreRatio = graded.scoreRatio;
    isCorrect = graded.isComplete && graded.scoreRatio >= 0.999;
    isPartial = !isCorrect && scoreRatio > 0;
    recordedIndex = isCorrect ? 0 : 1;
    breakdownSlot = recordedIndex;
  } else if ((q.type === 'ordering' || q.type === 'puzzle') && Array.isArray(q.orderItems) && q.orderItems.length > 0) {
    const submitted = Array.isArray(payload.order) ? payload.order : [];
    const total = q.orderItems.length;
    let exactPos = 0;
    for (let i = 0; i < total; i++) {
      if (normalizeAnswerText(submitted[i] || '') === normalizeAnswerText(q.orderItems[i] || '')) {
        exactPos++;
      }
    }
    scoreRatio = total > 0 ? exactPos / total : 0;
    isCorrect = exactPos === total && total > 0;
    isPartial = !isCorrect && scoreRatio >= 0.5;
    recordedIndex = isCorrect ? 0 : 1;
    breakdownSlot = recordedIndex;
  } else if (q.type === 'poll') {
    const parsedIdx = Number(payload.optionIndex);
    if (!Number.isInteger(parsedIdx) || parsedIdx < 0 || parsedIdx >= Math.max(1, q.options.length)) {
      return false;
    }
    recordedIndex = parsedIdx;
    breakdownSlot = parsedIdx % 4;
    isCorrect = true;
    scoreRatio = q.pointsType === 'no_points' ? 0 : 0.5;
  } else {
    const parsedIdx = Number(payload.optionIndex);
    if (!Number.isInteger(parsedIdx) || parsedIdx < 0 || parsedIdx >= Math.max(1, q.options.length)) {
      return false;
    }
    recordedIndex = parsedIdx;
    breakdownSlot = parsedIdx % 4;
    isCorrect = parsedIdx === Number(q.correctIndex);
    scoreRatio = isCorrect ? 1 : 0;
  }

  prevPlayerAnswerSnapshots.set(playerKey, {
    score: baseScore,
    safeScore: baseSafeScore,
    streak: baseStreak,
    correctCount: baseCorrect,
    answeredCount: baseAnswered,
    maxStreak: baseMaxStreak,
    totalResponseMs: baseTotalResponseMs,
    timedAnswersCount: baseTimedAnswersCount,
    breakdownSlot
  });
  currQuestionSlotMap.set(playerKey, breakdownSlot);
  recomputeAnswerBreakdown(r);
  r.answeredThisQuestion[playerKey] = recordedIndex;

  const limit = Math.max(
    5,
    Number(r.activeStageDurationSec) || resolveEffectiveAnswerSeconds(q, r.phaseDurations?.answer, r.defaultTimeLimit)
  );
  const rawElapsedMs = Math.max(0, Date.now() - (r.questionStartedAt || Date.now()));
  const elapsedMsClamped = Math.min(limit * 1000, rawElapsedMs);
  const elapsedSec = elapsedMsClamped / 1000;
  const speedRatio = Math.max(0, 1 - elapsedSec / limit);
  const mult = q.pointsType === 'double' ? 2 : q.pointsType === 'no_points' ? 0 : 1;

  let earned = 0;
  if (q.type === 'poll') {
    // Poll: acknowledge participation without penalizing streak or inflating quiz points
    earned = q.pointsType === 'no_points' ? 0 : Math.round(250 * mult);
    player.score += earned;
    player.correctCount += 1;
  } else if (r.gameMode === 'millionaire') {
    const rung = resolveMillionaireRung(r.currentQuestionIndex, r.questions.length);
    if (scoreRatio > 0) {
      if (isCorrect) {
        player.streak += 1;
        player.correctCount += 1;
        player.maxStreak = Math.max(player.maxStreak || 0, player.streak);
      } else {
        player.streak = 0;
      }
      const nextScore = Math.max(baseScore, Math.round(rung.prize * (isCorrect ? 1 : scoreRatio)));
      earned = nextScore - baseScore;
      player.score = nextScore;
      if (isCorrect && rung.isSafeCheckpoint) {
        player.safeScore = Math.max(baseSafeScore, nextScore);
      }
    } else {
      player.streak = 0;
      const rollback = Math.max(0, baseSafeScore);
      earned = rollback - baseScore;
      player.score = rollback;
      player.safeScore = rollback;
    }
  } else if (scoreRatio > 0) {
    if (isCorrect) {
      player.streak += 1;
      player.correctCount += 1;
      player.maxStreak = Math.max(player.maxStreak || 0, player.streak);
    } else {
      player.streak = 0;
    }
    const streakBonus = Math.min(400, Math.max(0, player.streak - 1) * 100);
    if (q.useSpeed === false) {
      earned = Math.round(1000 * scoreRatio * mult);
    } else if (q.useSpeed === true) {
      earned = Math.round((600 + 400 * speedRatio + streakBonus) * scoreRatio * mult);
    } else if (r.gameMode === 'accuracy') {
      earned = Math.round(1000 * scoreRatio * mult);
    } else if (r.gameMode === 'balanced' || r.gameMode === 'teams' || r.gameMode === 'trainer_paced') {
      earned = Math.round((800 + 200 * speedRatio) * scoreRatio * mult);
    } else if (r.gameMode === 'mastery') {
      earned = Math.round((750 + Math.min(500, Math.max(0, player.streak - 1) * 125)) * scoreRatio * mult);
    } else {
      earned = Math.round((600 + 400 * speedRatio + streakBonus) * scoreRatio * mult);
    }
    player.score += earned;
  } else {
    player.streak = 0;
  }
  player.answeredCount += 1;
  player.lastAnswerIndex = recordedIndex;
  player.lastEarnedPoints = earned;
  player.lastAnswerCorrect = isCorrect;
  player.lastAnswerPartial = isPartial;
  player.lastResponseMs = Math.round(elapsedMsClamped);
  if (isCorrect && q.type !== 'poll') {
    player.totalResponseMs = (player.totalResponseMs || 0) + Math.round(elapsedMsClamped);
    player.timedAnswersCount = (player.timedAnswersCount || 0) + 1;
  }
  currQuestionOutcomeMap.set(playerKey, Boolean(isCorrect));
  if (q.type !== 'poll') {
    if (!r.playerMissedByQuestion || typeof r.playerMissedByQuestion !== 'object') {
      r.playerMissedByQuestion = {};
    }
    if (!r.playerMissedByQuestion[playerKey]) {
      r.playerMissedByQuestion[playerKey] = {};
    }
    if (isCorrect) {
      delete r.playerMissedByQuestion[playerKey][q.id];
    } else {
      const topicTag = String(q.lessonLabel || q.unitLabel || q.sourceLabel || '').trim() || undefined;
      r.playerMissedByQuestion[playerKey][q.id] = {
        questionText: String(q.question || '').trim(),
        ...(topicTag ? { topic: topicTag } : {})
      };
    }
  }

  // Non-destructive anti-cheat anomaly detection (flagged for trainer review; NEVER deletes scores automatically)
  if (!player.isBot && q.type !== 'poll') {
    const nextFlips = (playerAnswerFlipCounts.get(playerKey) || 0) + 1;
    playerAnswerFlipCounts.set(playerKey, nextFlips);
    if (nextFlips >= 3) {
      recordSuspiciousAnomaly(r, {
        reasonCode: 'rapid_answer_flips',
        playerId: player.id,
        playerName: player.realName || player.nickname,
        reason: `تغيير متكرر للإجابة (${nextFlips} مرات) في نفس السؤال`,
        severity: 'medium',
        questionIndex: r.currentQuestionIndex,
        reactionMs: Math.round(rawElapsedMs)
      });
    }
    if (rawElapsedMs < 350) {
      recordSuspiciousAnomaly(r, {
        reasonCode: 'inhuman_speed',
        playerId: player.id,
        playerName: player.realName || player.nickname,
        reason: `استجابة فائقة السرعة أقل من 350ms (${Math.round(rawElapsedMs)}ms)`,
        severity: 'high',
        questionIndex: r.currentQuestionIndex,
        reactionMs: Math.round(rawElapsedMs)
      });
    } else if (isCorrect && player.streak >= 3 && rawElapsedMs < 500) {
      recordSuspiciousAnomaly(r, {
        reasonCode: 'suspicious_fast_streak',
        playerId: player.id,
        playerName: player.realName || player.nickname,
        reason: `تتابع ${player.streak} إجابات صحيحة بسرعة ${Math.round(rawElapsedMs)}ms`,
        severity: 'medium',
        questionIndex: r.currentQuestionIndex,
        reactionMs: Math.round(rawElapsedMs)
      });
    }
  }

  touchNagahHootUpdatedAt();

  // Direct instant ACK to the student so their UI confirms server-side lock immediately
  const ackTarget = String(player.traineeCode || player.id || playerKey).trim().toUpperCase();
  sendToStudentByCode(ackTarget, 'nagahhoot:answer_ack', {
    accepted: true,
    playerId: player.id,
    recordedIndex,
    questionIndex: r.currentQuestionIndex,
    questionId: q.id,
    questionEpoch: r.questionEpoch || 0,
    roundId: currentRoundId,
    receivedAt: Date.now()
  });

  // Early-close check: count ALL non-bot players registered in the room (both local WS and remote HTTP/Cloud students)
  // so remote students on Cloud / Desktop / AI Studio are NEVER cut off early when 1 local student answers!
  const allActivePlayerKeys = Object.keys(r.players);
  const allPlayersAnswered =
    allActivePlayerKeys.length > 0 &&
    allActivePlayerKeys.every((k) => r.answeredThisQuestion[k] !== undefined);

  if (inGraceRevealWindow) {
    snapshotCurrentQuestionStats(r);
    updateRankDeltas(r);
    broadcastNagahHootState();
    return true;
  }

  broadcastNagahHootState();
  // Never auto-close in Manual (trainer_paced) mode; in Auto mode require ALL players in room + safe grace delay (>= 2s)
  // Item 13: also require a minimum question window so a very fast answer (or a student who
  // joins mid-question) never locks the question early for the rest of the group.
  if (allPlayersAnswered && r.gameMode !== 'trainer_paced' && r.autoAdvance) {
    if (nhAllAnsweredTimeout) clearTimeout(nhAllAnsweredTimeout);
    const activeQIdx = r.currentQuestionIndex;
    const activeRoomId = r.roomId;
    const activeEpoch = r.questionEpoch || 0;
    const rawGrace = Number(r.phaseDurations?.allAnsweredGraceSec ?? 3);
    const graceSec = Math.max(2, Math.min(10, Number.isFinite(rawGrace) && rawGrace > 0 ? rawGrace : 3));
    const graceMs = graceSec * 1000;
    const minWindowMs = 2500;
    const elapsedSinceStartMs = Math.max(0, Date.now() - Number(r.questionStartedAt || Date.now()));
    const closeDelayMs = Math.max(graceMs, minWindowMs - elapsedSinceStartMs, 500);
    nhAllAnsweredTimeout = setTimeout(() => {
      if (
        !nagahHootRoom.isActive ||
        nagahHootRoom.roomId !== activeRoomId ||
        nagahHootRoom.stage !== 'question' ||
        nagahHootRoom.currentQuestionIndex !== activeQIdx ||
        (nagahHootRoom.questionEpoch || 0) !== activeEpoch ||
        nagahHootRoom.gameMode === 'trainer_paced' ||
        !nagahHootRoom.autoAdvance
      ) {
        return;
      }
      // Re-verify every registered player is still answered at fire time (guards against
      // a player who joined/registered after the timer was scheduled).
      const keysNow = Object.keys(nagahHootRoom.players || {});
      if (keysNow.length === 0) return;
      const allStillAnswered = keysNow.every((k) => nagahHootRoom.answeredThisQuestion[k] !== undefined);
      if (!allStillAnswered) return;
      triggerRevealAnswerServer();
    }, closeDelayMs);
  }
  return true;
}

export function isNagahHootTimerRunningLocally(): boolean {
  return Boolean(nagahHootRoom.isActive && (nhTimerInterval || nhPhaseTimeout));
}

export function syncNagahHootClockIfNeeded(nowMs = Date.now()): boolean {
  const r = nagahHootRoom;
  if (!r.isActive || r.gameMode === 'trainer_paced') return false;
  // Never fight an actively ticking local LAN WebSocket interval/timeout
  if (nhTimerInterval || nhPhaseTimeout) return false;
  let mutated = false;
  let guard = 0;

  while (guard++ < 12) {
    const startMs = Number(r.stageStartedAt || r.updatedAt || 0);
    if (!startMs) break;
    const elapsedMs = Math.max(0, nowMs - startMs);

    if (r.stage === 'get_ready') {
      if (elapsedMs >= 2000) {
        const q = r.questions[0];
        if (!q) {
          r.stage = 'podium';
          r.stageStartedAt = startMs + 2000;
          r.updatedAt = r.stageStartedAt;
        } else {
          r.currentQuestionIndex = 0;
          r.answeredThisQuestion = {};
          r.answerBreakdown = [0, 0, 0, 0];
          r.highlightedWordIndices = [];
          r.laserPos = null;
          const rawReadQ = Number(r.phaseDurations?.readQuestion ?? 5);
          if (!r.phasedModeEnabled || rawReadQ <= 0) {
            const ansSec = resolveEffectiveAnswerSeconds(q, r.phaseDurations?.answer, r.defaultTimeLimit);
            r.stage = 'question';
            r.timerSeconds = ansSec;
            r.activeStageDurationSec = ansSec;
            r.questionStartedAt = startMs + 2000;
            r.stageStartedAt = startMs + 2000;
          } else {
            const readQSec = Math.max(1, Math.min(60, Math.round(rawReadQ)));
            r.stage = 'read_question';
            r.timerSeconds = readQSec;
            r.activeStageDurationSec = readQSec;
            r.stageStartedAt = startMs + 2000;
          }
          r.updatedAt = r.stageStartedAt;
        }
        mutated = true;
        continue;
      }
      break;
    }

    if (r.stage === 'read_question') {
      const durSec = Math.max(1, Number(r.activeStageDurationSec) || Number(r.phaseDurations?.readQuestion) || 5);
      const durMs = durSec * 1000;
      if (elapsedMs >= durMs) {
        const rawReadOpts = Number(r.phaseDurations?.readOptions ?? 0);
        if (rawReadOpts > 0) {
          const readOptsSec = Math.max(1, Math.min(60, Math.round(rawReadOpts)));
          r.stage = 'read_options';
          r.timerSeconds = readOptsSec;
          r.activeStageDurationSec = readOptsSec;
          r.stageStartedAt = startMs + durMs;
          r.updatedAt = r.stageStartedAt;
        } else {
          const q = r.questions[r.currentQuestionIndex];
          const ansSec = resolveEffectiveAnswerSeconds(q, r.phaseDurations?.answer, r.defaultTimeLimit);
          r.stage = 'question';
          r.timerSeconds = ansSec;
          r.activeStageDurationSec = ansSec;
          r.questionStartedAt = startMs + durMs;
          r.stageStartedAt = startMs + durMs;
          r.updatedAt = r.stageStartedAt;
        }
        mutated = true;
        continue;
      }
      const nextTimer = Math.max(1, Math.ceil((durMs - elapsedMs) / 1000));
      if (nextTimer !== r.timerSeconds) r.timerSeconds = nextTimer;
      break;
    }

    if (r.stage === 'read_options') {
      const durSec = Math.max(1, Number(r.activeStageDurationSec) || Number(r.phaseDurations?.readOptions) || 5);
      const durMs = durSec * 1000;
      if (elapsedMs >= durMs) {
        const q = r.questions[r.currentQuestionIndex];
        const ansSec = resolveEffectiveAnswerSeconds(q, r.phaseDurations?.answer, r.defaultTimeLimit);
        r.stage = 'question';
        r.timerSeconds = ansSec;
        r.activeStageDurationSec = ansSec;
        r.questionStartedAt = startMs + durMs;
        r.stageStartedAt = startMs + durMs;
        r.updatedAt = r.stageStartedAt;
        mutated = true;
        continue;
      }
      const nextTimer = Math.max(1, Math.ceil((durMs - elapsedMs) / 1000));
      if (nextTimer !== r.timerSeconds) r.timerSeconds = nextTimer;
      break;
    }

    if (r.stage === 'question') {
      const q = r.questions[r.currentQuestionIndex];
      const durSec = Math.max(
        5,
        Number(r.activeStageDurationSec) || resolveEffectiveAnswerSeconds(q, r.phaseDurations?.answer, r.defaultTimeLimit)
      );
      const durMs = durSec * 1000;
      if (elapsedMs >= durMs) {
        snapshotCurrentQuestionStats(r);
        r.stage = 'reveal_answer';
        r.timerSeconds = 0;
        r.stageStartedAt = startMs + durMs;
        r.updatedAt = r.stageStartedAt;
        mutated = true;
        continue;
      }
      const nextTimer = Math.max(1, Math.ceil((durMs - elapsedMs) / 1000));
      if (nextTimer !== r.timerSeconds) r.timerSeconds = nextTimer;
      break;
    }

    if (r.stage === 'reveal_answer' && r.autoAdvance) {
      const revealMs = Math.max(2000, Math.min(15000, (Number(r.phaseDurations?.reveal) || 4) * 1000));
      if (elapsedMs >= revealMs) {
        if (r.currentQuestionIndex >= r.questions.length - 1) {
          r.stage = 'podium';
          finalizeMatchCupStandingsIfNeeded();
        } else {
          r.stage = 'leaderboard';
        }
        r.stageStartedAt = startMs + revealMs;
        r.updatedAt = r.stageStartedAt;
        mutated = true;
        continue;
      }
      break;
    }

    if (r.stage === 'leaderboard' && r.autoAdvance) {
      if (elapsedMs >= 3200) {
        const nextIdx = r.currentQuestionIndex + 1;
        const nextQ = r.questions[nextIdx];
        const nextStart = startMs + 3200;
        if (!nextQ) {
          r.stage = 'podium';
          finalizeMatchCupStandingsIfNeeded();
          r.stageStartedAt = nextStart;
          r.updatedAt = nextStart;
        } else {
          r.currentQuestionIndex = nextIdx;
          r.answeredThisQuestion = {};
          r.answerBreakdown = [0, 0, 0, 0];
          prevPlayerAnswerSnapshots.clear();
          currQuestionOutcomeMap.clear();
          r.highlightedWordIndices = [];
          r.laserPos = null;
          Object.values(r.players).forEach((p) => {
            p.lastAnswerIndex = undefined;
            p.lastEarnedPoints = undefined;
            p.lastAnswerCorrect = undefined;
          });
          const rawReadQ = Number(r.phaseDurations?.readQuestion ?? 5);
          if (!r.phasedModeEnabled || rawReadQ <= 0) {
            const ansSec = Math.max(5, Number(r.phaseDurations?.answer) || Number(nextQ.timeLimit) || r.defaultTimeLimit || 20);
            r.stage = 'question';
            r.timerSeconds = ansSec;
            r.activeStageDurationSec = ansSec;
            r.questionStartedAt = nextStart;
            r.stageStartedAt = nextStart;
          } else {
            const readQSec = Math.max(1, Math.min(60, Math.round(rawReadQ)));
            r.stage = 'read_question';
            r.timerSeconds = readQSec;
            r.activeStageDurationSec = readQSec;
            r.stageStartedAt = nextStart;
          }
          r.updatedAt = nextStart;
        }
        mutated = true;
        continue;
      }
      break;
    }

    break;
  }
  return mutated;
}

export function exportNagahHootSnapshot() {
  const r = nagahHootRoom;
  if (!r.isActive) {
    return r.updatedAt
      ? { isActive: false, roomId: r.roomId || '', closedByHost: Boolean(r.closedByHost), updatedAt: r.updatedAt }
      : null;
  }
  return {
    isActive: true,
    roomId: r.roomId,
    pin: r.pin,
    title: r.title,
    subject: r.subject,
    grade: r.grade,
    courseId: r.courseId,
    courseName: r.courseName,
    groupId: r.groupId,
    groupName: r.groupName,
    track: r.track,
    stage: r.stage,
    assistLevel: r.assistLevel,
    gameMode: r.gameMode,
    phasedModeEnabled: r.phasedModeEnabled,
    phaseDurations: r.phaseDurations,
    maxStarsPerMatch: r.maxStarsPerMatch,
    autoAdvance: r.autoAdvance,
    defaultTimeLimit: r.defaultTimeLimit,
    currentQuestionIndex: r.currentQuestionIndex,
    questionEpoch: r.questionEpoch || 0,
    timerSeconds: r.timerSeconds,
    activeStageDurationSec: r.activeStageDurationSec,
    questionStartedAt: r.questionStartedAt,
    stageStartedAt: r.stageStartedAt,
    questions: (r.questions || []).slice(0, 60),
    questionStats: r.questionStats || {},
    masteryRoundCount: r.masteryRoundCount || 0,
    players: r.players || {},
    answeredThisQuestion: r.answeredThisQuestion || {},
    answerBreakdown: Array.isArray(r.answerBreakdown) ? r.answerBreakdown : [0, 0, 0, 0],
    highlightedWordIndices: Array.isArray(r.highlightedWordIndices) ? r.highlightedWordIndices : [],
    answerKeyColor: r.answerKeyColor || '#fde047',
    laserPos: r.laserPos || null,
    showLiveScoresDuringQuestion: Boolean(r.showLiveScoresDuringQuestion),
    kickedPlayerIds: Array.isArray(r.kickedPlayerIds) ? r.kickedPlayerIds : [],
    matchRecorded: Boolean(r.matchRecorded),
    endedEarly: Boolean(r.endedEarly),
    questionsPlayed: r.questionsPlayed || 0,
    updatedAt: r.updatedAt || Date.now()
  };
}

function isRemotePlayerFresher(remote: NagahHootPlayer, local?: NagahHootPlayer): boolean {
  if (!local) return true;
  const rAns = Number(remote.answeredCount || 0);
  const lAns = Number(local.answeredCount || 0);
  if (rAns !== lAns) return rAns > lAns;
  const rScore = Number(remote.score || 0);
  const lScore = Number(local.score || 0);
  if (rScore !== lScore) return rScore > lScore;
  const rCorr = Number(remote.correctCount || 0);
  const lCorr = Number(local.correctCount || 0);
  if (rCorr !== lCorr) return rCorr > lCorr;
  if (remote.lastAnswerIndex !== undefined && local.lastAnswerIndex === undefined) return true;
  return false;
}

export function mergeRemoteNagahHootPlayers(snap: any, emitLocal = true): boolean {
  if (!snap || typeof snap !== 'object' || !snap.isActive || !nagahHootRoom.isActive) return false;
  if (!snap.roomId || snap.roomId !== nagahHootRoom.roomId) return false;

  const kickedSet = new Set(
    [
      ...(Array.isArray(nagahHootRoom.kickedPlayerIds) ? nagahHootRoom.kickedPlayerIds : []),
      ...(Array.isArray(snap.kickedPlayerIds) ? snap.kickedPlayerIds : [])
    ]
      .map((s) => String(s).trim().toUpperCase())
      .filter(Boolean)
  );

  let changed = false;
  const remotePlayers = snap.players && typeof snap.players === 'object' ? snap.players : {};
  for (const [rk, rawRp] of Object.entries(remotePlayers)) {
    const rp = rawRp as NagahHootPlayer;
    if (!rp || typeof rp !== 'object') continue;
    const rpCode = String(rp.traineeCode || '').trim().toUpperCase();
    if (kickedSet.has(rk.toUpperCase()) || (rpCode && kickedSet.has(rpCode))) continue;

    // Match existing local player key by exact key, uppercase key, traineeCode, or traineeId
    let localKey = '';
    if (nagahHootRoom.players[rk]) {
      localKey = rk;
    } else {
      for (const [lk, lp] of Object.entries(nagahHootRoom.players)) {
        const lCode = String(lp.traineeCode || '').trim().toUpperCase();
        if (
          lk.toUpperCase() === rk.toUpperCase() ||
          (rpCode && (lk.toUpperCase() === rpCode || lCode === rpCode)) ||
          (rp.traineeId && (lk === rp.traineeId || lp.traineeId === rp.traineeId))
        ) {
          localKey = lk;
          break;
        }
      }
    }

    const targetKey = localKey || rk;
    const existing = localKey ? nagahHootRoom.players[localKey] : undefined;
    if (!existing) {
      nagahHootRoom.players[targetKey] = { ...rp, id: targetKey };
      changed = true;
    } else if (isRemotePlayerFresher(rp, existing)) {
      nagahHootRoom.players[targetKey] = {
        ...existing,
        ...rp,
        id: targetKey,
        score: Math.max(Number(existing.score || 0), Number(rp.score || 0)),
        answeredCount: Math.max(Number(existing.answeredCount || 0), Number(rp.answeredCount || 0)),
        correctCount: Math.max(Number(existing.correctCount || 0), Number(rp.correctCount || 0)),
        maxStreak: Math.max(Number(existing.maxStreak || 0), Number(rp.maxStreak || 0))
      };
      changed = true;
    }
  }

  const sameQuestion =
    Number(snap.currentQuestionIndex || 0) === Number(nagahHootRoom.currentQuestionIndex || 0) &&
    Number(snap.masteryRoundCount || 0) === Number(nagahHootRoom.masteryRoundCount || 0);
  if (sameQuestion && snap.answeredThisQuestion && typeof snap.answeredThisQuestion === 'object') {
    let ansChanged = false;
    for (const [ak, av] of Object.entries(snap.answeredThisQuestion)) {
      if (av === undefined || av === null) continue;
      if (kickedSet.has(ak.toUpperCase())) continue;
      // Normalize key to match local player key if present
      let targetAnsKey = ak;
      if (!nagahHootRoom.players[targetAnsKey]) {
        const matchedLocal = Object.keys(nagahHootRoom.players).find(
          (lk) =>
            lk.toUpperCase() === ak.toUpperCase() ||
            String(nagahHootRoom.players[lk]?.traineeCode || '').trim().toUpperCase() === ak.toUpperCase()
        );
        if (matchedLocal) targetAnsKey = matchedLocal;
      }
      if (nagahHootRoom.answeredThisQuestion[targetAnsKey] === undefined) {
        nagahHootRoom.answeredThisQuestion[targetAnsKey] = Number(av);
        ansChanged = true;
        changed = true;
      }
    }
    if (ansChanged) {
      recomputeAnswerBreakdown(nagahHootRoom);
    }
  }

  if (changed) {
    updateRankDeltas(nagahHootRoom);
    if (emitLocal) {
      broadcastNagahHootState('cloud_player_merge', false);
    }
  }
  return changed;
}

export function importNagahHootSnapshot(snap: any): boolean {
  if (!snap || typeof snap !== 'object') return false;
  // When local timer is ticking, NEVER roll back stage/timer, BUT ALWAYS merge remote student joins & answers/scores!
  if (isNagahHootTimerRunningLocally() && snap.isActive) {
    return mergeRemoteNagahHootPlayers(snap, true);
  }

  const remoteUpdated = Number(snap.updatedAt || 0);
  const localUpdated = Number(nagahHootRoom.updatedAt || 0);
  if (remoteUpdated < localUpdated) {
    // Even if remote timestamp is slightly older than our local tick, still merge any remote student answers/scores!
    if (snap.isActive && nagahHootRoom.isActive && snap.roomId === nagahHootRoom.roomId) {
      return mergeRemoteNagahHootPlayers(snap, true);
    }
    return false;
  }
  if (
    remoteUpdated === localUpdated &&
    snap.roomId === nagahHootRoom.roomId &&
    snap.stage === nagahHootRoom.stage &&
    Number(snap.currentQuestionIndex || 0) === Number(nagahHootRoom.currentQuestionIndex || 0)
  ) {
    return false;
  }

  if (!snap.isActive) {
    // NEVER close an active room due to a cold/empty/transient cloud snapshot (updatedAt === 0 or no explicit host close)
    const explicitHostClose = Boolean(snap.closedByHost);
    if (nagahHootRoom.isActive) {
      if (remoteUpdated === 0) return false;
      if (!explicitHostClose && remoteUpdated <= localUpdated) return false;
      if (!explicitHostClose && !snap.roomId && remoteUpdated - localUpdated < 500) return false;
    } else if (remoteUpdated === 0 && !explicitHostClose) {
      return false;
    }
    if (nagahHootRoom.isActive || remoteUpdated > localUpdated || explicitHostClose) {
      const wasActive = nagahHootRoom.isActive;
      clearNagahHootTimers();
      nagahHootRoom.isActive = false;
      nagahHootRoom.closedByHost = explicitHostClose || Boolean(nagahHootRoom.closedByHost);
      nagahHootRoom.stage = 'lobby';
      nagahHootRoom.roomId = '';
      nagahHootRoom.players = {};
      nagahHootRoom.kickedPlayerIds = [];
      nagahHootRoom.answeredThisQuestion = {};
      nagahHootRoom.answerBreakdown = [0, 0, 0, 0];
      nagahHootRoom.laserPos = null;
      nagahHootRoom.highlightedWordIndices = [];
      nagahHootRoom.stageStartedAt = 0;
      nagahHootRoom.updatedAt = remoteUpdated || Date.now();
      if (wasActive) {
        broadcastNagahHootState('cloud_close', false);
      }
      return true;
    }
    return false;
  }

  // Merge players if same active roomId & prevent question index / epoch rollback
  const sameRoom = Boolean(snap.roomId && snap.roomId === nagahHootRoom.roomId);
  if (sameRoom && nagahHootRoom.isActive) {
    const localMastery = Number(nagahHootRoom.masteryRoundCount || 0);
    const remoteMastery = Number(snap.masteryRoundCount || 0);
    const localEpoch = Number(nagahHootRoom.questionEpoch || 0);
    const remoteEpoch = Number(snap.questionEpoch || 0);
    const localQIdx = Number(nagahHootRoom.currentQuestionIndex || 0);
    const remoteQIdx = Number(snap.currentQuestionIndex || 0);
    if (remoteMastery < localMastery) return false;
    if (remoteMastery === localMastery && remoteEpoch < localEpoch) return false;
    if (remoteMastery === localMastery && remoteEpoch === localEpoch && remoteQIdx < localQIdx) return false;
    if (remoteMastery === localMastery && snap.stage === 'lobby' && nagahHootRoom.stage !== 'lobby') return false;
  }

  const mergedKicked = Array.from(
    new Set([
      ...(sameRoom && Array.isArray(nagahHootRoom.kickedPlayerIds) ? nagahHootRoom.kickedPlayerIds : []),
      ...(Array.isArray(snap.kickedPlayerIds) ? snap.kickedPlayerIds : [])
    ].map((s) => String(s).trim().toUpperCase()).filter(Boolean))
  );
  const kickedSet = new Set(mergedKicked);

  const mergedPlayers: Record<string, NagahHootPlayer> = { ...(snap.players || {}) };
  if (sameRoom) {
    for (const [k, lp] of Object.entries(nagahHootRoom.players || {})) {
      if (kickedSet.has(k.toUpperCase()) || (lp.traineeCode && kickedSet.has(lp.traineeCode.toUpperCase()))) {
        continue;
      }
      if (!mergedPlayers[k]) {
        mergedPlayers[k] = lp;
      } else if (isRemotePlayerFresher(lp, mergedPlayers[k])) {
        mergedPlayers[k] = {
          ...mergedPlayers[k],
          ...lp,
          score: Math.max(Number(mergedPlayers[k].score || 0), Number(lp.score || 0)),
          answeredCount: Math.max(Number(mergedPlayers[k].answeredCount || 0), Number(lp.answeredCount || 0)),
          correctCount: Math.max(Number(mergedPlayers[k].correctCount || 0), Number(lp.correctCount || 0))
        };
      }
    }
  }
  for (const k of Object.keys(mergedPlayers)) {
    const mp = mergedPlayers[k];
    if (kickedSet.has(k.toUpperCase()) || (mp?.traineeCode && kickedSet.has(mp.traineeCode.toUpperCase()))) {
      delete mergedPlayers[k];
    }
  }

  nagahHootRoom = {
    ...nagahHootRoom,
    isActive: true,
    roomId: String(snap.roomId || nagahHootRoom.roomId || ''),
    pin: String(snap.pin || nagahHootRoom.pin || '849 201'),
    title: String(snap.title || 'تحدي نجاح هوت المباشر'),
    subject: String(snap.subject || ''),
    grade: String(snap.grade || ''),
    courseId: snap.courseId,
    courseName: snap.courseName,
    groupId: snap.groupId,
    groupName: snap.groupName,
    track: snap.track === 'arabic' ? 'arabic' : 'languages',
    stage: snap.stage || 'lobby',
    assistLevel: snap.assistLevel || 'exam_open',
    gameMode: snap.gameMode || 'balanced',
    phasedModeEnabled: typeof snap.phasedModeEnabled === 'boolean' ? snap.phasedModeEnabled : true,
    phaseDurations: snap.phaseDurations || { readQuestion: 5, readOptions: 0, answer: 20, reveal: 4, allAnsweredGraceSec: 0 },
    maxStarsPerMatch: Number(snap.maxStarsPerMatch || DEFAULT_MAX_STARS_PER_MATCH),
    autoAdvance: Boolean(snap.autoAdvance),
    defaultTimeLimit: Number(snap.defaultTimeLimit) || 20,
    currentQuestionIndex: Number(snap.currentQuestionIndex) || 0,
    questionEpoch: sameRoom
      ? Math.max(Number(nagahHootRoom.questionEpoch || 0), Number(snap.questionEpoch || 0))
      : Number(snap.questionEpoch || 0),
    timerSeconds: Number(snap.timerSeconds) || 0,
    activeStageDurationSec: snap.activeStageDurationSec ? Number(snap.activeStageDurationSec) : undefined,
    questionStartedAt: Number(snap.questionStartedAt) || 0,
    stageStartedAt: Number(snap.stageStartedAt) || Number(snap.questionStartedAt) || remoteUpdated,
    questions:
      Array.isArray(snap.questions) && snap.questions.length > 0
        ? snap.questions
        : sameRoom && Array.isArray(nagahHootRoom.questions)
        ? nagahHootRoom.questions
        : [],
    questionStats: snap.questionStats && typeof snap.questionStats === 'object' ? snap.questionStats : {},
    masteryRoundCount: Number(snap.masteryRoundCount) || 0,
    players: mergedPlayers,
    kickedPlayerIds: mergedKicked,
    closedByHost: false,
    showLiveScoresDuringQuestion:
      typeof snap.showLiveScoresDuringQuestion === 'boolean'
        ? snap.showLiveScoresDuringQuestion
        : Boolean(nagahHootRoom.showLiveScoresDuringQuestion),
    answeredThisQuestion:
      sameRoom && Number(snap.currentQuestionIndex || 0) === nagahHootRoom.currentQuestionIndex
        ? { ...(nagahHootRoom.answeredThisQuestion || {}), ...(snap.answeredThisQuestion || {}) }
        : (snap.answeredThisQuestion || {}),
    answerBreakdown: Array.isArray(snap.answerBreakdown) ? snap.answerBreakdown : [0, 0, 0, 0],
    highlightedWordIndices: Array.isArray(snap.highlightedWordIndices) ? snap.highlightedWordIndices : [],
    answerKeyColor: snap.answerKeyColor || '#fde047',
    laserPos: snap.laserPos || null,
    matchRecorded: Boolean(snap.matchRecorded),
    endedEarly: Boolean(snap.endedEarly),
    questionsPlayed: Number(snap.questionsPlayed || 0),
    updatedAt: remoteUpdated
  };
  broadcastNagahHootState('cloud_import', false);
  return true;
}

export function getNagahHootStateForApi() {
  return sanitizeNagahHootState('trainer');
}

export function getNagahHootStateForRole(role: 'trainer' | 'student') {
  return sanitizeNagahHootState(role);
}

export function handleNagahHootPlayerJoin(
  d: any,
  fallbackMeta?: { studentCode?: string; studentName?: string; connectedAt?: number }
) {
  if (!nagahHootRoom.isActive || !d) return null;
  const rawCode = String(d.traineeCode || fallbackMeta?.studentCode || '').trim().toUpperCase();
  const rawTraineeId = String(d.traineeId || '').trim();
  const rawPlayerId = String(d.playerId || '').trim();

  if (isPlayerKickedFromRoom(nagahHootRoom, rawCode, rawTraineeId, rawPlayerId)) {
    return { kicked: true, roomId: nagahHootRoom.roomId } as any;
  }

  // Deduplicate: find any existing player matching code, traineeId, or playerId so students never split into ghosts
  let playerKey = '';
  let existing: NagahHootPlayer | undefined;
  for (const [k, p] of Object.entries(nagahHootRoom.players)) {
    const kUpper = k.toUpperCase();
    const pCode = String(p.traineeCode || '').trim().toUpperCase();
    if (
      (rawCode && (kUpper === rawCode || pCode === rawCode)) ||
      (rawTraineeId && (k === rawTraineeId || p.traineeId === rawTraineeId)) ||
      (rawPlayerId && k === rawPlayerId)
    ) {
      playerKey = k;
      existing = p;
      break;
    }
  }
  if (!playerKey) {
    playerKey = rawCode || rawTraineeId || rawPlayerId || `player-${fallbackMeta?.connectedAt || Date.now()}`;
  }
  if (!playerKey) return null;

  const isBrandNew = !existing;
  const enrichedJoin = rawCode ? studentContextProvider?.(rawCode) : null;
  const authFullName = enrichedJoin?.studentName ? String(enrichedJoin.studentName).trim() : '';
  const clientRealName = d.realName ? String(d.realName).trim() : '';
  const clientNick = d.nickname ? String(d.nickname).trim() : '';
  // Guard against shared-PC stale nicknames from a previous student:
  // If DB has an authoritative name for this studentCode and clientRealName is missing or mismatched, force authoritative name!
  const authShortName = authFullName ? authFullName.split(/\s+/).slice(0, 2).join(' ') : '';
  const safeNickname = authFullName
    ? (clientRealName && clientRealName === authFullName && clientNick
        ? clientNick
        : authShortName)
    : (clientNick || clientRealName || existing?.nickname || fallbackMeta?.studentName || 'بطل النجاح');

  nagahHootRoom.players[playerKey] = {
    id: playerKey,
    nickname: String(safeNickname).trim().slice(0, 36),
    avatar: String(d.avatar || existing?.avatar || '🚀').slice(0, 10),
    hat: d.hat !== undefined ? String(d.hat || '').slice(0, 10) : (existing?.hat || ''),
    useRealPhoto: d.useRealPhoto !== undefined ? Boolean(d.useRealPhoto) : Boolean(existing?.useRealPhoto),
    realName: (authFullName || clientRealName || existing?.realName || '').slice(0, 60) || undefined,
    realPhotoUrl: d.realPhotoUrl && /^(https?:\/\/|\/|data:image\/)/i.test(String(d.realPhotoUrl))
      ? String(d.realPhotoUrl)
      : existing?.realPhotoUrl,
    traineeId: enrichedJoin?.traineeId || rawTraineeId || existing?.traineeId,
    traineeCode: enrichedJoin?.studentCode || rawCode || existing?.traineeCode,
    groupId: enrichedJoin?.groupId || (d.groupId ? String(d.groupId) : existing?.groupId),
    groupName: enrichedJoin?.groupName || (d.groupName ? String(d.groupName) : existing?.groupName),
    score: existing ? existing.score : 0,
    streak: existing ? existing.streak : 0,
    maxStreak: existing ? (existing.maxStreak || 0) : 0,
    correctCount: existing ? existing.correctCount : 0,
    answeredCount: existing ? existing.answeredCount : 0,
    totalResponseMs: existing ? (existing.totalResponseMs || 0) : 0,
    timedAnswersCount: existing ? (existing.timedAnswersCount || 0) : 0,
    prevRank: existing?.prevRank,
    rankDelta: existing?.rankDelta,
    lastAnswerIndex: existing?.lastAnswerIndex,
    lastEarnedPoints: existing?.lastEarnedPoints,
    lastAnswerCorrect: existing?.lastAnswerCorrect,
    lastAnswerPartial: existing?.lastAnswerPartial,
    lastResponseMs: existing?.lastResponseMs,
    starsEarned: existing?.starsEarned,
    isBot: false
  };

  // If a late student joins while all-answered grace timer is counting down, give them a chance to answer
  if (isBrandNew && nagahHootRoom.stage === 'question' && nhAllAnsweredTimeout) {
    clearTimeout(nhAllAnsweredTimeout);
    nhAllAnsweredTimeout = null;
  }

  touchNagahHootUpdatedAt();
  broadcastNagahHootState();
  return {
    playerKey,
    reconnected: !isBrandNew,
    restoredScore: nagahHootRoom.players[playerKey].score,
    restoredAnsweredCurrent: nagahHootRoom.answeredThisQuestion[playerKey] !== undefined,
    state: sanitizeNagahHootState('student')
  };
}

export function handleNagahHootPlayerAnswer(
  playerKeyRaw: string,
  payload: {
    optionIndex?: number;
    textAnswer?: string;
    pairs?: Record<string, string>;
    order?: string[];
    wordBank?: string[];
    questionIndex?: number;
    questionId?: string;
    questionEpoch?: number;
    roundId?: string;
    traineeCode?: string;
    traineeId?: string;
    nickname?: string;
    avatar?: string;
    hat?: string;
  }
) {
  const r = nagahHootRoom;
  if (!r.isActive) return false;
  const cleanKey = String(playerKeyRaw || '').trim();
  const upperKey = cleanKey.toUpperCase();
  const upperCode = String(payload.traineeCode || '').trim().toUpperCase();
  const traineeId = String(payload.traineeId || '').trim();

  if (isPlayerKickedFromRoom(r, cleanKey, upperKey, upperCode, traineeId)) {
    return false;
  }

  const inGraceRevealWindow =
    r.stage === 'reveal_answer' &&
    Date.now() - Number(r.stageStartedAt || 0) <= 2500;
  if (r.stage !== 'question' && !inGraceRevealWindow) return false;

  let resolvedKey = '';
  if (cleanKey && r.players[cleanKey]) resolvedKey = cleanKey;
  else if (upperKey && r.players[upperKey]) resolvedKey = upperKey;
  else if (upperCode && r.players[upperCode]) resolvedKey = upperCode;
  else {
    for (const [k, p] of Object.entries(r.players)) {
      const kUp = k.toUpperCase();
      const pCode = String(p.traineeCode || '').trim().toUpperCase();
      if (
        (upperCode && (kUp === upperCode || pCode === upperCode)) ||
        (upperKey && pCode === upperKey) ||
        (traineeId && (k === traineeId || p.traineeId === traineeId))
      ) {
        resolvedKey = k;
        break;
      }
    }
  }

  // Auto-bind student if their answer arrived slightly before join completed (eliminates race drops!)
  if (!resolvedKey && (upperCode || cleanKey)) {
    const newKey = upperCode || cleanKey;
    r.players[newKey] = {
      id: newKey,
      nickname: String(payload.nickname || upperCode || 'بطل النجاح').trim().slice(0, 36),
      avatar: String(payload.avatar || '🚀').slice(0, 10),
      hat: String(payload.hat || '').slice(0, 10),
      traineeId: traineeId || undefined,
      traineeCode: upperCode || undefined,
      score: 0,
      streak: 0,
      maxStreak: 0,
      correctCount: 0,
      answeredCount: 0,
      totalResponseMs: 0,
      timedAnswersCount: 0,
      isBot: false
    };
    resolvedKey = newKey;
  }

  if (!resolvedKey) return false;
  return applyPlayerAnswerServer(resolvedKey, payload);
}

export function handleNagahHootPlayerLifeline(
  playerKeyRaw: string,
  payload: {
    lifeline: 'fiftyFifty' | 'audience' | 'skip';
    questionIndex?: number;
    traineeCode?: string;
    traineeId?: string;
  }
) {
  const r = nagahHootRoom;
  if (!r.isActive || r.gameMode !== 'millionaire' || r.stage !== 'question') return null;
  const q = r.questions[r.currentQuestionIndex];
  if (!q) return null;
  if (typeof payload.questionIndex === 'number' && payload.questionIndex !== r.currentQuestionIndex) {
    return null;
  }

  const cleanKey = String(playerKeyRaw || '').trim();
  const upperKey = cleanKey.toUpperCase();
  const upperCode = String(payload.traineeCode || '').trim().toUpperCase();
  const traineeId = String(payload.traineeId || '').trim();

  let resolvedKey = '';
  if (cleanKey && r.players[cleanKey]) resolvedKey = cleanKey;
  else if (upperKey && r.players[upperKey]) resolvedKey = upperKey;
  else if (upperCode && r.players[upperCode]) resolvedKey = upperCode;
  else {
    for (const [k, p] of Object.entries(r.players)) {
      const kUp = k.toUpperCase();
      const pCode = String(p.traineeCode || '').trim().toUpperCase();
      if (
        (upperCode && (kUp === upperCode || pCode === upperCode)) ||
        (upperKey && pCode === upperKey) ||
        (traineeId && (k === traineeId || p.traineeId === traineeId))
      ) {
        resolvedKey = k;
        break;
      }
    }
  }
  const player = resolvedKey ? r.players[resolvedKey] : undefined;
  if (!player) return null;

  const lifeline = payload.lifeline;
  if (!['fiftyFifty', 'audience', 'skip'].includes(lifeline)) return null;
  const used = player.lifelinesUsed || {};
  if (used[lifeline]) return null;
  if (r.answeredThisQuestion[resolvedKey] !== undefined) return null;

  player.lifelinesUsed = { ...used, [lifeline]: true };
  const prevRes =
    player.activeLifelineResult && player.activeLifelineResult.questionIndex === r.currentQuestionIndex
      ? player.activeLifelineResult
      : { questionIndex: r.currentQuestionIndex };

  if (lifeline === 'fiftyFifty') {
    const optCount = Math.max(0, Array.isArray(q.options) ? q.options.length : 0);
    const wrongIndices: number[] = [];
    for (let i = 0; i < optCount; i++) {
      if (i !== Number(q.correctIndex)) wrongIndices.push(i);
    }
    for (let i = wrongIndices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [wrongIndices[i], wrongIndices[j]] = [wrongIndices[j], wrongIndices[i]];
    }
    const removeCount = Math.min(2, Math.max(0, wrongIndices.length - (optCount <= 2 ? 1 : 0)));
    prevRes.hiddenOptions = wrongIndices.slice(0, removeCount);
  } else if (lifeline === 'audience') {
    const optCount = Math.max(2, Array.isArray(q.options) ? q.options.length : 4);
    const correctIdx = Math.max(0, Math.min(optCount - 1, Number(q.correctIndex) || 0));
    const weights = Array.from({ length: optCount }, (_, idx) => {
      const liveVotes = Number(r.answerBreakdown?.[idx] || 0);
      return idx === correctIdx ? 58 + liveVotes * 8 + Math.random() * 14 : 10 + liveVotes * 4 + Math.random() * 12;
    });
    const sumW = weights.reduce((a, b) => a + b, 0) || 1;
    const pcts = weights.map((w) => Math.round((w / sumW) * 100));
    const diff = 100 - pcts.reduce((a, b) => a + b, 0);
    pcts[correctIdx] = Math.max(0, pcts[correctIdx] + diff);
    prevRes.audienceVotes = pcts;
  } else if (lifeline === 'skip') {
    prevRes.skipped = true;
    r.answeredThisQuestion[resolvedKey] = -2;
    player.answeredCount += 1;
    player.lastEarnedPoints = 0;
    player.lastAnswerCorrect = true;
    player.lastAnswerPartial = false;
  }

  player.activeLifelineResult = prevRes;
  touchNagahHootUpdatedAt();

  const targetCode = String(player.traineeCode || player.id || resolvedKey).trim().toUpperCase();
  const lifelinePayload = {
    lifeline,
    questionIndex: r.currentQuestionIndex,
    lifelinesUsed: player.lifelinesUsed,
    activeLifelineResult: prevRes
  };
  sendToStudentByCode(targetCode, 'nagahhoot:lifeline_result', lifelinePayload);
  broadcastNagahHootState();
  return lifelinePayload;
}

export function handleNagahHootHostCommand(event: string, data: any = {}, branchId = 'global'): boolean {
  if (event === 'nagahhoot:host_open' && data) {
    clearNagahHootTimers();
    const d = data;
    const incomingQuestions: NagahHootQuestion[] = Array.isArray(d.questions)
      ? d.questions.map((q: any, idx: number) => ({
          id: String(q.id || `nh-q-${idx + 1}`),
          type: q.type || 'mcq',
          question: String(q.question || ''),
          questionAr: q.questionAr,
          questionEn: q.questionEn,
          options: Array.isArray(q.options) ? q.options.map(String) : ['A', 'B', 'C', 'D'],
          optionsAr: Array.isArray(q.optionsAr) ? q.optionsAr.map(String) : undefined,
          optionsEn: Array.isArray(q.optionsEn) ? q.optionsEn.map(String) : undefined,
          correctIndex: Number(q.correctIndex) || 0,
          acceptedAnswers: Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers.map(String).filter(Boolean) : undefined,
          pairs: Array.isArray(q.pairs)
            ? q.pairs.filter((p: any) => p && p.left && p.right).map((p: any) => ({ left: String(p.left), right: String(p.right) }))
            : undefined,
          orderItems: Array.isArray(q.orderItems) ? q.orderItems.map(String).filter(Boolean) : undefined,
          wordBankWords: Array.isArray(q.wordBankWords) ? q.wordBankWords.map(String).filter(Boolean) : undefined,
          wordBankAnswers: Array.isArray(q.wordBankAnswers) ? q.wordBankAnswers.map(String).filter(Boolean) : undefined,
          timeLimit: Number(q.timeLimit) || Number(d.defaultTimeLimit) || 20,
          timeLimitCustomized: Boolean(q.timeLimitCustomized),
          pointsType: q.pointsType || 'normal',
          useSpeed: typeof q.useSpeed === 'boolean' ? q.useSpeed : undefined,
          explanation: String(q.explanation || ''),
          explanationAr: q.explanationAr,
          explanationEn: q.explanationEn,
          hintAr: q.hintAr,
          sourceLabel: q.sourceLabel,
          unitLabel: q.unitLabel,
          lessonLabel: q.lessonLabel,
          difficulty: q.difficulty,
          emojiOrTheme: q.emojiOrTheme,
          draftByType: q.draftByType
        }))
      : [];

    // Default to clean room on fresh open so students from previous sessions/groups never accumulate
    const resetScores = d.resetPlayers !== false;
    const preservedPlayers: Record<string, NagahHootPlayer> = resetScores
      ? {}
      : Object.fromEntries(
          Object.entries(nagahHootRoom.players)
            .filter(([, p]) => !p.isBot)
            .map(([k, p]) => [
              k,
              {
                ...p,
                score: 0,
                streak: 0,
                correctCount: 0,
                answeredCount: 0,
                lastAnswerIndex: undefined,
                lastEarnedPoints: undefined,
                lastAnswerCorrect: undefined
              }
            ])
        );

    const avatarPool = ['🚀', '🦁', '🦊', '🦉', '🐼', '🐉', '🤖', '🦄', '🐯', '🦅', '🐱', '🐺', '🦖', '🐙', '🧠', '⚡'];
    const hatPool = ['👑', '🎓', '🕶️', '🎧', '🎩', '🧢', '⭐', '🔥', ''];
    const autoPull = d.autoPullConnected !== false;
    if (autoPull) {
      const targetBranch = d.branchId && d.branchId !== 'all' ? String(d.branchId) : branchId;
      const useScopedOnly = Boolean(d.scopedExtraStudentsOnly);
      const onlineStudents = useScopedOnly ? [] : getLabConnectedStudents(targetBranch);
      onlineStudents.forEach((st, idx) => {
        const key = st.studentCode.toUpperCase();
        if (!preservedPlayers[key]) {
          const firstTwo = (st.studentName || key).trim().split(/\s+/).slice(0, 2).join(' ');
          preservedPlayers[key] = {
            id: key,
            nickname: firstTwo.slice(0, 36),
            realName: st.studentName,
            traineeCode: key,
            avatar: avatarPool[idx % avatarPool.length],
            hat: hatPool[idx % hatPool.length],
            score: 0,
            streak: 0,
            correctCount: 0,
            answeredCount: 0,
            isBot: false
          };
        }
      });
      if (Array.isArray(d.extraStudents)) {
        d.extraStudents.forEach((st: any, idx: number) => {
          const key = String(st?.studentCode || st?.code || '').trim().toUpperCase();
          if (!key || preservedPlayers[key]) return;
          const rawName = String(st?.studentName || st?.name || key).trim();
          const firstTwo = rawName.split(/\s+/).slice(0, 2).join(' ');
          preservedPlayers[key] = {
            id: key,
            nickname: firstTwo.slice(0, 36),
            realName: rawName,
            traineeCode: key,
            avatar: avatarPool[(onlineStudents.length + idx) % avatarPool.length],
            hat: hatPool[(onlineStudents.length + idx) % hatPool.length],
            score: 0,
            streak: 0,
            correctCount: 0,
            answeredCount: 0,
            isBot: false
          };
        });
      }
    }

    nagahHootRoom = {
      isActive: true,
      roomId: d.roomId || `nh-${Date.now()}`,
      pin: String(d.pin || nagahHootRoom.pin || '849 201'),
      title: String(d.title || 'تحدي نجاح هوت المباشر'),
      subject: String(d.subject || 'تكنولوجيا المعلومات ICT'),
      grade: String(d.grade || 'عام'),
      courseId: d.courseId,
      courseName: d.courseName,
      groupId: d.groupId,
      groupName: d.groupName,
      track: d.track === 'arabic' ? 'arabic' : 'languages',
      stage: 'lobby',
      assistLevel: ['training', 'exam_open', 'exam_strict'].includes(d.assistLevel)
        ? d.assistLevel
        : 'exam_open',
      gameMode: ['accuracy', 'balanced', 'speed', 'teams', 'mastery', 'trainer_paced', 'millionaire'].includes(d.gameMode)
        ? d.gameMode
        : nagahHootRoom.gameMode || 'trainer_paced',
      phasedModeEnabled: typeof d.phasedModeEnabled === 'boolean'
        ? d.phasedModeEnabled
        : nagahHootRoom.phasedModeEnabled ?? true,
      phaseDurations: d.phaseDurations
        ? {
            readQuestion: Math.max(1, Math.min(60, Number(d.phaseDurations.readQuestion) || 4)),
            readOptions: Math.max(0, Math.min(60, Number(d.phaseDurations.readOptions ?? 0))),
            answer: Math.max(5, Math.min(180, Number(d.phaseDurations.answer) || 30)),
            reveal: Math.max(2, Math.min(60, Number(d.phaseDurations.reveal) || 4)),
            allAnsweredGraceSec: Math.max(0, Math.min(10, Number(d.phaseDurations.allAnsweredGraceSec ?? 3)))
          }
        : nagahHootRoom.phaseDurations || { readQuestion: 4, readOptions: 0, answer: 30, reveal: 4, allAnsweredGraceSec: 3 },
      maxStarsPerMatch: nagahHootRoom.maxStarsPerMatch || DEFAULT_MAX_STARS_PER_MATCH,
      autoAdvance: Boolean(d.autoAdvance),
      defaultTimeLimit: Number(d.phaseDurations?.answer) || Number(d.defaultTimeLimit) || 30,
      currentQuestionIndex: 0,
      timerSeconds: Number(d.phaseDurations?.answer) || Number(d.defaultTimeLimit) || 30,
      questionStartedAt: 0,
      questions: incomingQuestions,
      originalQuestions: incomingQuestions.map((q) => ({ ...q })),
      questionStats: {},
      suspiciousActivity: [],
      masteryRoundCount: 0,
      players: preservedPlayers,
      answeredThisQuestion: {},
      answerBreakdown: [0, 0, 0, 0],
      cupStandings: [],
      activeGroupCupRank: null,
      highlightedWordIndices: [],
      playerMissedByQuestion: {},
      answerKeyColor: nagahHootRoom.answerKeyColor || '#fde047',
      laserPos: null,
      showLiveScoresDuringQuestion:
        typeof d.showLiveScoresDuringQuestion === 'boolean'
          ? d.showLiveScoresDuringQuestion
          : (nagahHootRoom.showLiveScoresDuringQuestion ?? true),
      kickedPlayerIds: [],
      closedByHost: false,
      matchRecorded: false,
      endedEarly: false,
      questionsPlayed: 0,
      stageStartedAt: Date.now(),
      updatedAt: Math.max(Date.now(), (nagahHootRoom.updatedAt || 0) + 1)
    };
    prevPlayerAnswerSnapshots.clear();
    currQuestionOutcomeMap.clear();
    currQuestionSlotMap.clear();
    broadcastNagahHootState();
    return true;
  }

  if (event === 'nagahhoot:pull_connected_students') {
    if (!nagahHootRoom.isActive) return false;
    const avatarPool = ['🚀', '🦁', '🦊', '🦉', '🐼', '🐉', '🤖', '🦄', '🐯', '🦅', '🐱', '🐺', '🦖', '🐙', '🧠', '⚡'];
    const hatPool = ['👑', '🎓', '🕶️', '🎧', '🎩', '🧢', '⭐', '🔥', ''];
    const targetBranch = data?.branchId && data.branchId !== 'all' ? String(data.branchId) : branchId;
    const onlineStudents = getLabConnectedStudents(targetBranch);
    let added = 0;
    const existingCount = Object.keys(nagahHootRoom.players).length;
    onlineStudents.forEach((st, idx) => {
      const key = st.studentCode.toUpperCase();
      if (!nagahHootRoom.players[key]) {
        const firstTwo = (st.studentName || key).trim().split(/\s+/).slice(0, 2).join(' ');
        nagahHootRoom.players[key] = {
          id: key,
          nickname: firstTwo.slice(0, 36),
          realName: st.studentName,
          traineeCode: key,
          avatar: avatarPool[(existingCount + idx) % avatarPool.length],
          hat: hatPool[(existingCount + idx) % hatPool.length],
          score: 0,
          streak: 0,
          correctCount: 0,
          answeredCount: 0,
          isBot: false
        };
        added++;
      }
    });
    if (Array.isArray(data?.extraStudents)) {
      data.extraStudents.forEach((st: any, idx: number) => {
        const key = String(st?.code || st?.studentCode || '').trim().toUpperCase();
        if (!key || nagahHootRoom.players[key]) return;
        const rawName = String(st?.name || st?.studentName || key).trim();
        const firstTwo = rawName.split(/\s+/).slice(0, 2).join(' ');
        nagahHootRoom.players[key] = {
          id: key,
          nickname: firstTwo.slice(0, 36),
          realName: rawName,
          traineeCode: key,
          avatar: avatarPool[(existingCount + added + idx) % avatarPool.length],
          hat: hatPool[(existingCount + added + idx) % hatPool.length],
          score: 0,
          streak: 0,
          correctCount: 0,
          answeredCount: 0,
          isBot: false
        };
        added++;
      });
    }
    nagahHootRoom.updatedAt = Date.now();
    broadcastNagahHootState();
    return true;
  }

  if (event === 'nagahhoot:update_questions' && Array.isArray(data?.questions)) {
    if (!nagahHootRoom.isActive) return false;
    nagahHootRoom.questions = data.questions.map((q: any, idx: number) => ({
      id: String(q.id || `nh-q-${idx + 1}`),
      type: q.type || 'mcq',
      question: String(q.question || ''),
      questionAr: q.questionAr,
      questionEn: q.questionEn,
      options: Array.isArray(q.options) ? q.options.map(String) : ['A', 'B', 'C', 'D'],
      optionsAr: Array.isArray(q.optionsAr) ? q.optionsAr.map(String) : undefined,
      optionsEn: Array.isArray(q.optionsEn) ? q.optionsEn.map(String) : undefined,
      correctIndex: Number(q.correctIndex) || 0,
      acceptedAnswers: Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers.map(String).filter(Boolean) : undefined,
      pairs: Array.isArray(q.pairs)
        ? q.pairs.filter((p: any) => p && p.left && p.right).map((p: any) => ({ left: String(p.left), right: String(p.right) }))
        : undefined,
      orderItems: Array.isArray(q.orderItems) ? q.orderItems.map(String).filter(Boolean) : undefined,
      wordBankWords: Array.isArray(q.wordBankWords) ? q.wordBankWords.map(String).filter(Boolean) : undefined,
      wordBankAnswers: Array.isArray(q.wordBankAnswers) ? q.wordBankAnswers.map(String).filter(Boolean) : undefined,
      timeLimit: Number(q.timeLimit) || nagahHootRoom.defaultTimeLimit || 20,
      timeLimitCustomized: Boolean(q.timeLimitCustomized),
      pointsType: q.pointsType || 'normal',
      useSpeed: typeof q.useSpeed === 'boolean' ? q.useSpeed : undefined,
      explanation: String(q.explanation || ''),
      explanationAr: q.explanationAr,
      explanationEn: q.explanationEn,
      hintAr: q.hintAr,
      sourceLabel: q.sourceLabel,
      unitLabel: q.unitLabel,
      lessonLabel: q.lessonLabel,
      difficulty: q.difficulty,
      emojiOrTheme: q.emojiOrTheme,
      draftByType: q.draftByType
    }));
    nagahHootRoom.updatedAt = Date.now();
    broadcastNagahHootState();
    return true;
  }

  if (event === 'nagahhoot:start') {
    if (!nagahHootRoom.isActive || nagahHootRoom.questions.length === 0) return false;
    clearNagahHootTimers();
    prevPlayerAnswerSnapshots.clear();
    currQuestionOutcomeMap.clear();
    currQuestionSlotMap.clear();
    Object.values(nagahHootRoom.players).forEach((p) => {
      p.score = 0;
      p.safeScore = 0;
      p.lifelinesUsed = {};
      p.activeLifelineResult = undefined;
      p.streak = 0;
      p.maxStreak = 0;
      p.correctCount = 0;
      p.answeredCount = 0;
      p.totalResponseMs = 0;
      p.timedAnswersCount = 0;
      p.prevRank = undefined;
      p.rankDelta = 0;
      p.lastAnswerIndex = undefined;
      p.lastEarnedPoints = undefined;
      p.lastAnswerCorrect = undefined;
      p.lastAnswerPartial = undefined;
      p.lastResponseMs = undefined;
      p.starsEarned = undefined;
    });
    const epoch = bumpQuestionEpoch();
    const activeRoomId = nagahHootRoom.roomId;
    nagahHootRoom.questionStats = {};
    nagahHootRoom.playerMissedByQuestion = {};
    nagahHootRoom.suspiciousActivity = [];
    nagahHootRoom.masteryRoundCount = 0;
    nagahHootRoom.matchRecorded = false;
    nagahHootRoom.endedEarly = false;
    nagahHootRoom.questionsPlayed = 0;
    nagahHootRoom.currentQuestionIndex = 0;
    nagahHootRoom.stage = 'get_ready';
    nagahHootRoom.stageStartedAt = Date.now();
    touchNagahHootUpdatedAt();
    broadcastNagahHootState();

    nhPhaseTimeout = setTimeout(() => {
      if (
        nagahHootRoom.isActive &&
        nagahHootRoom.roomId === activeRoomId &&
        nagahHootRoom.questionEpoch === epoch &&
        nagahHootRoom.stage === 'get_ready'
      ) {
        startQuestionServer(0);
      }
    }, 2000);
    return true;
  }

  if (event === 'nagahhoot:start_mastery_guard') {
    if (!nagahHootRoom.isActive) return false;
    const statsList = Object.values(nagahHootRoom.questionStats || {}).filter(
      (qs) => qs.attempts > 0 && qs.wrong > 0
    );
    if (statsList.length === 0) return false;
    const missedIds = new Set(statsList.map((s) => s.questionId));
    const sourcePool =
      Array.isArray(nagahHootRoom.questions) && nagahHootRoom.questions.length > 0
        ? nagahHootRoom.questions
        : nagahHootRoom.originalQuestions || [];
    const missedQs = sourcePool
      .filter((q) => missedIds.has(q.id))
      .map((q) => ({ ...q, pointsType: 'double' as const }));
    if (missedQs.length === 0) return false;

    clearNagahHootTimers();
    prevPlayerAnswerSnapshots.clear();
    currQuestionOutcomeMap.clear();
    currQuestionSlotMap.clear();
    Object.values(nagahHootRoom.players).forEach((p) => {
      p.lastAnswerIndex = undefined;
      p.lastEarnedPoints = undefined;
      p.lastAnswerCorrect = undefined;
      p.lastAnswerPartial = undefined;
      p.lastResponseMs = undefined;
    });
    const epoch = bumpQuestionEpoch();
    const activeRoomId = nagahHootRoom.roomId;
    nagahHootRoom.questions = missedQs;
    nagahHootRoom.questionStats = {};
    nagahHootRoom.playerMissedByQuestion = {};
    nagahHootRoom.masteryRoundCount = (nagahHootRoom.masteryRoundCount || 0) + 1;
    nagahHootRoom.gameMode = 'mastery';
    nagahHootRoom.matchRecorded = false;
    nagahHootRoom.endedEarly = false;
    nagahHootRoom.questionsPlayed = 0;
    nagahHootRoom.currentQuestionIndex = 0;
    nagahHootRoom.stage = 'get_ready';
    nagahHootRoom.stageStartedAt = Date.now();
    touchNagahHootUpdatedAt();
    broadcastNagahHootState();

    nhPhaseTimeout = setTimeout(() => {
      if (
        nagahHootRoom.isActive &&
        nagahHootRoom.roomId === activeRoomId &&
        nagahHootRoom.questionEpoch === epoch &&
        nagahHootRoom.stage === 'get_ready'
      ) {
        startQuestionServer(0);
      }
    }, 2000);
    return true;
  }

  if (event === 'nagahhoot:finish_early') {
    return finishMatchToPodiumServer(true);
  }

  if (event === 'nagahhoot:update_pin' && data?.pin) {
    if (!nagahHootRoom.isActive) return false;
    nagahHootRoom.pin = String(data.pin).trim().slice(0, 16);
    touchNagahHootUpdatedAt();
    broadcastNagahHootState();
    return true;
  }

  if (event === 'nagahhoot:reveal') {
    triggerRevealAnswerServer();
    return true;
  }

  if (event === 'nagahhoot:next') {
    advanceFromRevealOrLeaderboard();
    return true;
  }

  if (event === 'nagahhoot:prev') {
    if (!nagahHootRoom.isActive || nagahHootRoom.questions.length === 0) return false;
    clearNagahHootTimers();
    if (nagahHootRoom.stage === 'leaderboard') {
      bumpQuestionEpoch();
      nagahHootRoom.stage = 'reveal_answer';
      nagahHootRoom.timerSeconds = 0;
      nagahHootRoom.stageStartedAt = Date.now();
      touchNagahHootUpdatedAt();
      broadcastNagahHootState();
      return true;
    }
    if (nagahHootRoom.stage === 'podium') {
      bumpQuestionEpoch();
      const lastIdx = Math.max(0, nagahHootRoom.questions.length - 1);
      nagahHootRoom.currentQuestionIndex = lastIdx;
      nagahHootRoom.stage = 'reveal_answer';
      nagahHootRoom.timerSeconds = 0;
      nagahHootRoom.stageStartedAt = Date.now();
      touchNagahHootUpdatedAt();
      broadcastNagahHootState();
      return true;
    }
    const targetIdx = Math.max(0, nagahHootRoom.currentQuestionIndex - 1);
    startQuestionServer(targetIdx);
    return true;
  }

  if (event === 'nagahhoot:reopen_current') {
    if (!nagahHootRoom.isActive || nagahHootRoom.questions.length === 0) return false;
    clearNagahHootTimers();
    const targetIdx = Math.max(0, Math.min(nagahHootRoom.currentQuestionIndex, nagahHootRoom.questions.length - 1));
    startQuestionServer(targetIdx);
    return true;
  }

  if (event === 'nagahhoot:adjust_timer') {
    if (!nagahHootRoom.isActive) return false;
    const isTimedStage =
      nagahHootRoom.stage === 'question' ||
      nagahHootRoom.stage === 'read_question' ||
      nagahHootRoom.stage === 'read_options';
    if (!isTimedStage) return false;
    const delta = Number(data?.deltaSeconds);
    const explicit = Number(data?.setSeconds);
    const nextSec = Number.isFinite(explicit) && explicit > 0
      ? Math.max(3, Math.min(180, Math.round(explicit)))
      : Math.max(3, Math.min(180, nagahHootRoom.timerSeconds + (Number.isFinite(delta) ? Math.round(delta) : 10)));
    nagahHootRoom.timerSeconds = nextSec;
    nagahHootRoom.activeStageDurationSec = nextSec;
    if (nagahHootRoom.stage === 'question') {
      nagahHootRoom.questionStartedAt = Date.now();
    }
    nagahHootRoom.stageStartedAt = Date.now();
    touchNagahHootUpdatedAt();
    broadcastLabEvent('nagahhoot:tick', {
      timerSeconds: nagahHootRoom.timerSeconds,
      stage: nagahHootRoom.stage,
      questionIndex: nagahHootRoom.currentQuestionIndex,
      questionEpoch: nagahHootRoom.questionEpoch || 0
    });
    broadcastNagahHootState();
    return true;
  }

  if (event === 'nagahhoot:set_assist_level' && data?.assistLevel) {
    if (['training', 'exam_open', 'exam_strict'].includes(data.assistLevel)) {
      nagahHootRoom.assistLevel = data.assistLevel;
      touchNagahHootUpdatedAt();
      broadcastNagahHootState();
    }
    return true;
  }

  if (event === 'nagahhoot:set_auto_advance') {
    nagahHootRoom.autoAdvance = Boolean(data?.autoAdvance);
    touchNagahHootUpdatedAt();
    broadcastNagahHootState();
    return true;
  }

  if (event === 'nagahhoot:set_live_score_visibility') {
    nagahHootRoom.showLiveScoresDuringQuestion = Boolean(data?.showLiveScoresDuringQuestion);
    touchNagahHootUpdatedAt();
    broadcastNagahHootState();
    return true;
  }

  if (event === 'nagahhoot:kick_player') {
    if (!nagahHootRoom.isActive) return false;
    const rawId = String(data?.playerId || '').trim();
    const rawCode = String(data?.traineeCode || '').trim().toUpperCase();
    const matchedKeys: string[] = [];
    const kickedTokens = new Set<string>(nagahHootRoom.kickedPlayerIds || []);
    if (rawId) kickedTokens.add(rawId.toUpperCase());
    if (rawCode) kickedTokens.add(rawCode);

    const notifiedCodes = new Set<string>();
    for (const [k, p] of Object.entries(nagahHootRoom.players)) {
      const kUp = k.toUpperCase();
      const pCode = String(p.traineeCode || '').trim().toUpperCase();
      const pIdUp = String(p.id || '').trim().toUpperCase();
      if (
        (rawId && (k === rawId || p.id === rawId || kUp === rawId.toUpperCase() || pIdUp === rawId.toUpperCase())) ||
        (rawCode && (kUp === rawCode || pCode === rawCode || pIdUp === rawCode))
      ) {
        matchedKeys.push(k);
        kickedTokens.add(kUp);
        if (pCode) {
          kickedTokens.add(pCode);
          notifiedCodes.add(pCode);
        }
        if (pIdUp) {
          kickedTokens.add(pIdUp);
          notifiedCodes.add(pIdUp);
        }
        if (p.traineeId) kickedTokens.add(String(p.traineeId).trim().toUpperCase());
      }
    }

    matchedKeys.forEach((k) => {
      delete nagahHootRoom.players[k];
      delete nagahHootRoom.answeredThisQuestion[k];
      prevPlayerAnswerSnapshots.delete(k);
      currQuestionOutcomeMap.delete(k);
      currQuestionSlotMap.delete(k);
      playerAnswerFlipCounts.delete(k);
      if (nagahHootRoom.playerMissedByQuestion) {
        delete nagahHootRoom.playerMissedByQuestion[k];
      }
    });
    nagahHootRoom.kickedPlayerIds = Array.from(kickedTokens);
    recomputeAnswerBreakdown(nagahHootRoom);
    touchNagahHootUpdatedAt();

    const kickPayload = {
      roomId: nagahHootRoom.roomId,
      playerId: rawId || rawCode,
      traineeCode: rawCode || rawId,
      message: 'تم إخراجك من مسابقة نجاح هوت بواسطة المدرب'
    };
    notifiedCodes.forEach((code) => {
      sendToStudentByCode(code, 'nagahhoot:kicked', kickPayload);
    });
    if (rawCode && !notifiedCodes.has(rawCode)) {
      sendToStudentByCode(rawCode, 'nagahhoot:kicked', kickPayload);
    }

    broadcastNagahHootState();
    return true;
  }

  // Item 8: pick a specific student from the group and send a targeted quiz to them only
  if (event === 'nagahhoot:send_quiz_to_student') {
    const targetCode = String(data?.studentCode || data?.traineeCode || '').trim().toUpperCase();
    const targetName = String(data?.studentName || targetCode).trim().slice(0, 60);
    if (!targetCode) return false;
    const quizTitle = String(data?.quizTitle || data?.title || 'اختبار نجاح هوت المخصص').trim().slice(0, 120);
    const quizQuestions = Array.isArray(data?.questions) ? data.questions : [];
    const payload = {
      id: `tq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      roomId: nagahHootRoom.roomId,
      studentCode: targetCode,
      studentName: targetName,
      title: quizTitle,
      questions: quizQuestions,
      timeLimitSec: Number(data?.timeLimitSec || 0) || undefined,
      message: String(data?.message || `أرسل لك المدرب اختبار «${quizTitle}» خصيصاً لك`).slice(0, 200),
      sentByHost: true,
      ts: Date.now()
    };
    // Direct realtime delivery to the selected student's device only
    sendToStudentByCode(targetCode, 'nagahhoot:targeted_quiz', payload);
    // Also persist as a targeted trainer message in the lab inbox as a reliable fallback
    try {
      labEphemeralMessages.push({
        id: payload.id,
        fromRole: 'trainer',
        studentCode: targetCode,
        studentName: targetName,
        text: `📝 اختبار مخصص: ${quizTitle} (${quizQuestions.length || 1} سؤال) — ${payload.message}`,
        createdAt: Date.now(),
        branchId: 'global',
        acked: false
      });
      if (labEphemeralMessages.length > 120) labEphemeralMessages.shift();
    } catch {}
    return true;
  }

  if (event === 'nagahhoot:set_game_mode' && data?.gameMode) {
    if (['accuracy', 'balanced', 'speed', 'teams', 'mastery', 'trainer_paced', 'millionaire'].includes(data.gameMode)) {
      const prevMode = nagahHootRoom.gameMode;
      nagahHootRoom.gameMode = data.gameMode;
      if (typeof data?.phasedModeEnabled === 'boolean') {
        nagahHootRoom.phasedModeEnabled = data.phasedModeEnabled;
      }
      if (typeof data?.autoAdvance === 'boolean') {
        nagahHootRoom.autoAdvance = data.autoAdvance;
      } else if (data.gameMode === 'trainer_paced') {
        nagahHootRoom.autoAdvance = false;
      }

      if (data.gameMode === 'trainer_paced') {
        // Switching to Manual Mode mid-question MUST immediately stop any running auto-countdown!
        clearNagahHootTimers();
        if (nagahHootRoom.isActive && (nagahHootRoom.stage === 'read_question' || nagahHootRoom.stage === 'read_options')) {
          openAnswerPhaseServer(nagahHootRoom.currentQuestionIndex);
          return true;
        }
      } else if (prevMode === 'trainer_paced' && nagahHootRoom.isActive && nagahHootRoom.stage === 'question' && !nhTimerInterval) {
        // Switching FROM Manual Mode to Auto/Timed Mode mid-question -> start clean countdown now!
        const q = nagahHootRoom.questions[nagahHootRoom.currentQuestionIndex];
        const limit = Math.max(
          5,
          Number(nagahHootRoom.timerSeconds) || resolveEffectiveAnswerSeconds(q, nagahHootRoom.phaseDurations?.answer, nagahHootRoom.defaultTimeLimit)
        );
        const nowTs = Date.now();
        const epoch = nagahHootRoom.questionEpoch || 0;
        const roundId = buildNagahHootRoundId(nagahHootRoom.roomId, nagahHootRoom.currentQuestionIndex, epoch);
        nagahHootRoom.timerSeconds = limit;
        nagahHootRoom.activeStageDurationSec = limit;
        nagahHootRoom.stageStartedAt = nowTs;
        nhTimerInterval = setInterval(() => {
          if (!nagahHootRoom.isActive || (nagahHootRoom.questionEpoch || 0) !== epoch || nagahHootRoom.stage !== 'question') {
            clearNagahHootTimers();
            return;
          }
          const durMs = Math.max(1000, limit * 1000);
          const elapsedMs = Math.max(0, Date.now() - nowTs);
          nagahHootRoom.timerSeconds = Math.max(0, Math.ceil((durMs - elapsedMs) / 1000));
          touchNagahHootUpdatedAt();
          if (nagahHootRoom.timerSeconds <= 0) {
            triggerRevealAnswerServer();
          } else {
            broadcastLabEvent('nagahhoot:tick', {
              timerSeconds: nagahHootRoom.timerSeconds,
              stage: nagahHootRoom.stage,
              questionIndex: nagahHootRoom.currentQuestionIndex,
              questionEpoch: epoch,
              roundId
            });
          }
        }, 1000);
      }

      touchNagahHootUpdatedAt();
      broadcastNagahHootState();
    }
    return true;
  }

  if (event === 'nagahhoot:set_phase_durations' && data?.phaseDurations) {
    const pd = data.phaseDurations;
    const nextAnswer = Math.max(5, Math.min(180, Number(pd.answer) || 20));
    nagahHootRoom.phaseDurations = {
      readQuestion: Math.max(1, Math.min(60, Number(pd.readQuestion ?? nagahHootRoom.phaseDurations?.readQuestion ?? 5))),
      readOptions: Math.max(0, Math.min(60, Number(pd.readOptions ?? nagahHootRoom.phaseDurations?.readOptions ?? 0))),
      answer: nextAnswer,
      reveal: Math.max(2, Math.min(60, Number(pd.reveal ?? nagahHootRoom.phaseDurations?.reveal ?? 4))),
      allAnsweredGraceSec: Math.max(
        0,
        Math.min(10, Number(pd.allAnsweredGraceSec ?? nagahHootRoom.phaseDurations?.allAnsweredGraceSec ?? 0))
      )
    };
    nagahHootRoom.defaultTimeLimit = nextAnswer;
    touchNagahHootUpdatedAt();
    broadcastNagahHootState();
    return true;
  }

  if (event === 'nagahhoot:toggle_highlight') {
    const idx = Number(data?.wordIndex);
    if (data?.clear) {
      nagahHootRoom.highlightedWordIndices = [];
    } else if (Number.isInteger(idx) && idx >= 0 && idx < 200) {
      const set = new Set(nagahHootRoom.highlightedWordIndices || []);
      if (set.has(idx)) set.delete(idx);
      else set.add(idx);
      nagahHootRoom.highlightedWordIndices = Array.from(set).sort((a, b) => a - b);
    }
    if (typeof data?.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.color)) {
      nagahHootRoom.answerKeyColor = data.color;
    }
    touchNagahHootUpdatedAt();
    broadcastNagahHootState();
    return true;
  }

  if (event === 'nagahhoot:laser') {
    const pos = data?.pos;
    if (pos && typeof pos.x === 'number' && typeof pos.y === 'number') {
      nagahHootRoom.laserPos = {
        x: Math.max(0, Math.min(100, pos.x)),
        y: Math.max(0, Math.min(100, pos.y))
      };
    } else {
      nagahHootRoom.laserPos = null;
    }
    broadcastLabEvent('nagahhoot:laser', { pos: nagahHootRoom.laserPos }, 'student');
    return true;
  }

  if (event === 'nagahhoot:add_demo_bots') {
    if (!nagahHootRoom.isActive) return false;
    const botPresets = [
      { nickname: 'أحمد العبقري', avatar: '🦊', hat: '👑' },
      { nickname: 'مريم المبرمجة', avatar: '🦉', hat: '🎓' },
      { nickname: 'عمر الصاروخ', avatar: '🚀', hat: '🕶️' },
      { nickname: 'سارة السريعة', avatar: '🐱', hat: '🎧' }
    ];
    botPresets.forEach((b, idx) => {
      const id = `BOT-${Date.now()}-${idx}`;
      nagahHootRoom.players[id] = {
        id,
        nickname: b.nickname,
        avatar: b.avatar,
        hat: b.hat,
        score: 0,
        streak: 0,
        correctCount: 0,
        answeredCount: 0,
        isBot: true
      };
    });
    touchNagahHootUpdatedAt();
    broadcastNagahHootState();
    return true;
  }

  if (event === 'nagahhoot:review_anomaly' && data?.anomalyId) {
    if (!nagahHootRoom.isActive) return false;
    const item = (nagahHootRoom.suspiciousActivity || []).find((a) => a.id === String(data.anomalyId));
    if (!item) return false;
    item.reviewed = true;
    touchNagahHootUpdatedAt();
    broadcastNagahHootState();
    return true;
  }

  if (event === 'nagahhoot:clear_players') {
    if (!nagahHootRoom.isActive) return false;
    nagahHootRoom.players = {};
    nagahHootRoom.kickedPlayerIds = [];
    nagahHootRoom.answeredThisQuestion = {};
    nagahHootRoom.answerBreakdown = [0, 0, 0, 0];
    prevPlayerAnswerSnapshots.clear();
    currQuestionOutcomeMap.clear();
    currQuestionSlotMap.clear();
    playerAnswerFlipCounts.clear();
    touchNagahHootUpdatedAt();
    broadcastNagahHootState();
    return true;
  }

  if (event === 'nagahhoot:close') {
    closeNagahHootRoom();
    return true;
  }

  return false;
}

export function closeNagahHootRoom(): boolean {
  const wasActive = Boolean(nagahHootRoom.isActive);
  clearNagahHootTimers();
  prevPlayerAnswerSnapshots.clear();
  currQuestionOutcomeMap.clear();
  currQuestionSlotMap.clear();
  playerAnswerFlipCounts.clear();
  nagahHootRoom.isActive = false;
  nagahHootRoom.closedByHost = true;
  nagahHootRoom.stage = 'lobby';
  nagahHootRoom.roomId = '';
  nagahHootRoom.players = {};
  nagahHootRoom.kickedPlayerIds = [];
  nagahHootRoom.answeredThisQuestion = {};
  nagahHootRoom.answerBreakdown = [0, 0, 0, 0];
  nagahHootRoom.questionStats = {};
  nagahHootRoom.suspiciousActivity = [];
  nagahHootRoom.masteryRoundCount = 0;
  nagahHootRoom.endedEarly = false;
  nagahHootRoom.questionsPlayed = 0;
  nagahHootRoom.laserPos = null;
  nagahHootRoom.highlightedWordIndices = [];
  nagahHootRoom.stageStartedAt = 0;
  nagahHootRoom.updatedAt = Math.max(Date.now(), (nagahHootRoom.updatedAt || 0) + 1);
  broadcastNagahHootState();
  broadcastLabEvent('nagahhoot:closed', { ts: nagahHootRoom.updatedAt, closedByHost: true }, 'student');
  return wasActive;
}

function safeSend(ws: WebSocket, payload: Record<string, any>) {
  if (ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {}
  }
}

export function getLabConnectedStudents(branchId?: string) {
  const byKey = new Map<
    string,
    {
      studentCode: string;
      studentName: string;
      branchId: string;
      connectedAt: number;
      latencyMs?: number;
      lastPingAt?: number;
      wsOnline: boolean;
      isLabLan: boolean;
      networkScope: 'lab_lan' | 'home_online';
      portalSource: 'lab_kiosk' | 'exam_portal' | 'student_portal';
      clientIp?: string;
    }
  >();
  clients.forEach(c => {
    if (c.role !== 'student' || c.ws.readyState !== WebSocket.OPEN) return;
    const code = (c.studentCode || '').trim().toUpperCase();
    if (!code) return;
    const clientBranch = c.branchId || 'global';
    if (branchId && branchId !== 'global' && branchId !== 'all' && clientBranch !== 'global' && clientBranch !== branchId) {
      return;
    }
    const prev = byKey.get(code);
    if (!prev || c.connectedAt > prev.connectedAt) {
      const isLabLan = c.isLabLan === true && c.portalSource !== 'student_portal' && c.portalSource !== 'exam_portal';
      byKey.set(code, {
        studentCode: code,
        studentName: c.studentName || code,
        branchId: clientBranch,
        connectedAt: c.connectedAt,
        latencyMs: c.latencyMs,
        lastPingAt: c.lastPingAt || c.connectedAt,
        wsOnline: true,
        isLabLan,
        networkScope: isLabLan ? 'lab_lan' : 'home_online',
        portalSource: c.portalSource || (isLabLan ? 'lab_kiosk' : 'student_portal'),
        clientIp: c.clientIp
      });
    }
  });
  return Array.from(byKey.values());
}

export function clearLabConnectedStudents(branchId?: string) {
  const normalizedBranch = branchId && branchId !== 'global' && branchId !== 'all' ? String(branchId).trim() : '';
  const toRemove: LabClientMeta[] = [];
  clients.forEach(c => {
    if (c.role !== 'student') return;
    if (normalizedBranch && c.branchId && c.branchId !== 'global' && c.branchId !== normalizedBranch) return;
    toRemove.push(c);
  });
  toRemove.forEach(c => {
    try {
      safeSend(c.ws, { event: 'lab:hourly_reset', data: { manualReset: true, ts: Date.now() }, ts: Date.now() });
    } catch {}
    c.studentCode = undefined;
    c.studentName = undefined;
  });
  syncRevisionWheelWithCodes(undefined, { resetAll: true });
  broadcastLabStatsByBranch();
}

export function evictLabStudentByCode(studentCode: string, reason = 'seat_replaced') {
  const targetUpper = String(studentCode || '').trim().toUpperCase();
  if (!targetUpper) return;
  let removedAny = false;
  clients.forEach((c) => {
    if (c.role !== 'student') return;
    const cCode = String(c.studentCode || '').trim().toUpperCase();
    if (cCode === targetUpper) {
      try {
        safeSend(c.ws, {
          event: 'lab:hourly_reset',
          data: { manualReset: true, replaced: true, reason, ts: Date.now() },
          ts: Date.now()
        });
      } catch {}
      c.studentCode = undefined;
      c.studentName = undefined;
      removedAny = true;
    }
  });
  syncRevisionWheelWithCodes([targetUpper]);
  if (removedAny) {
    broadcastLabStatsByBranch();
  }
}

export function getLabWsStats(branchId?: string) {
  let trainers = 0;
  let students = 0;
  clients.forEach(c => {
    const clientBranch = c.branchId || 'global';
    const matchesBranch = !branchId || branchId === 'global' || branchId === 'all' || clientBranch === 'global' || clientBranch === branchId;
    if (!matchesBranch) return;
    if (c.role === 'trainer') trainers++;
    else students++;
  });
  return {
    total: clients.size,
    trainers,
    students,
    isSharing: currentScreenState.isSharing,
    connectedStudents: getLabConnectedStudents(branchId)
  };
}

export function getLabScreenState(): LabScreenState {
  return currentScreenState;
}

let lastLocalScreenFrameAt = 0;
let lastScreenStoppedAt = 0;

export function getLabLastLocalScreenFrameAt(): number {
  return lastLocalScreenFrameAt;
}

export function getLastScreenStoppedAt(): number {
  return lastScreenStoppedAt;
}

export function getLabLatestScreenFrame(): string {
  return currentScreenState.isSharing ? latestScreenFrame : '';
}

export function getLabCurrentPushedFile() {
  return currentPushedFile;
}

export function getLabPushedFilesHistory() {
  return pushedFilesHistory.map(({ fileBase64: _b64, ...meta }) => meta);
}

export function deleteLabPushedFile(fileId: string, fileNameHint?: string): { deleted: LabPushedFileEntry | null; deletedIds: string[]; remaining: ReturnType<typeof getLabPushedFilesHistory> } {
  const targetEntry = pushedFilesHistory.find((f) => f.id === fileId) ||
    (currentPushedFile && currentPushedFile.id === fileId ? currentPushedFile : null);
  const targetNameNorm = String(targetEntry?.fileName || fileNameHint || '').trim().toLowerCase();

  const deletedIds: string[] = [];
  let deleted: LabPushedFileEntry | null = targetEntry;

  for (let i = pushedFilesHistory.length - 1; i >= 0; i--) {
    const f = pushedFilesHistory[i];
    const matchesId = f.id === fileId;
    const matchesName = Boolean(targetNameNorm && String(f.fileName || '').trim().toLowerCase() === targetNameNorm);
    if (matchesId || matchesName) {
      if (!deleted) deleted = f;
      deletedIds.push(f.id);
      pushedFilesHistory.splice(i, 1);
    }
  }

  if (
    currentPushedFile &&
    (currentPushedFile.id === fileId ||
      (targetNameNorm && String(currentPushedFile.fileName || '').trim().toLowerCase() === targetNameNorm))
  ) {
    if (!deleted) deleted = currentPushedFile;
    if (!deletedIds.includes(currentPushedFile.id)) deletedIds.push(currentPushedFile.id);
    currentPushedFile = pushedFilesHistory[0] || null;
  }

  broadcastLabEvent('lab:file_deleted', {
    id: fileId,
    deletedIds,
    fileName: deleted?.fileName || fileNameHint || '',
    recapId: deleted?.recapId || undefined,
    remaining: getLabPushedFilesHistory()
  });
  return { deleted, deletedIds, remaining: getLabPushedFilesHistory() };
}

export function clearAllLabPushedFiles(): { clearedCount: number; deletedFileNames: string[]; deletedRecapIds: string[] } {
  const deletedFileNames = Array.from(
    new Set(
      [...pushedFilesHistory, ...(currentPushedFile ? [currentPushedFile] : [])]
        .map((f) => String(f?.fileName || '').trim())
        .filter(Boolean)
    )
  );
  const deletedRecapIds = Array.from(
    new Set(
      [...pushedFilesHistory, ...(currentPushedFile ? [currentPushedFile] : [])]
        .map((f) => String(f?.recapId || '').trim())
        .filter(Boolean)
    )
  );
  const clearedCount = Math.max(pushedFilesHistory.length, currentPushedFile ? 1 : 0);
  pushedFilesHistory.length = 0;
  currentPushedFile = null;
  broadcastLabEvent('lab:files_cleared', {
    clearedCount,
    deletedFileNames,
    remaining: []
  });
  return { clearedCount, deletedFileNames, deletedRecapIds };
}

export function broadcastSessionEndedCelebration(payload: {
  trainerName?: string;
  roomName?: string;
  branchId?: string;
  message?: string;
  endedAt?: number;
}) {
  broadcastLabEvent(
    'lab:session_ended_celebration',
    {
      trainerName: payload.trainerName || 'المحاضر',
      roomName: payload.roomName || 'المعمل',
      branchId: payload.branchId || 'global',
      message: payload.message || 'أحسنتم يا أبطال النجاح! انتهت الحصة بنجاح وتفوق 🌟🎉',
      endedAt: payload.endedAt || Date.now()
    },
    'student'
  );
}

export function resetAllLabBroadcastsWs(opts?: { clearPushedFileHistory?: boolean; preserveActiveExam?: boolean }) {
  const ts = Date.now();
  currentScreenState = {
    isSharing: false,
    sourceType: null,
    title: '',
    trainerName: '',
    slideIndex: undefined,
    totalSlides: undefined,
    groupId: undefined,
    groupName: undefined,
    courseId: undefined,
    courseName: undefined,
    gradeKey: undefined,
    updatedAt: ts
  };
  latestScreenFrame = '';
  lastScreenStoppedAt = ts;
  currentPushedFile = null;
  if (opts?.clearPushedFileHistory) {
    pushedFilesHistory.length = 0;
  }
  currentActiveUrl = null;
  if (nagahHootRoom.isActive) {
    closeNagahHootRoom();
  }
  if (revisionRoom.isActive || revisionRoom.stage !== 'idle') {
    applyRevisionTrainerAction('revision:close', {});
  }
  broadcastLabEvent('lab:screen_state', currentScreenState);
  broadcastLabEvent('lab:screen_laser', { pos: null }, 'student');
  broadcastLabEvent('lab:file_push', null);
  broadcastLabEvent('lab:url_open', null);
  broadcastLabEvent('lab:wheel', null);
  broadcastLabEvent('lab:ceremony', null);
  broadcastLabEvent('lab:quick_question', null);
  broadcastLabEvent('lab:broadcast_reset', {
    ts,
    clearPushedFileHistory: Boolean(opts?.clearPushedFileHistory),
    preserveActiveExam: opts?.preserveActiveExam !== false
  });
}

export function getLabCurrentActiveUrl() {
  return currentActiveUrl;
}

const SCOPED_STUDENT_BROADCAST_EVENTS = new Set([
  'lab:file_push',
  'lab:screen_state',
  'lab:url_open',
  'lab:quick_question',
  'lab:external_activity',
  'lab:recap_updated',
  'lab:exam_time_update',
  'lab:question_hint'
]);

export function broadcastLabEvent(event: string, data: any, targetRole?: 'trainer' | 'student') {
  const msg = JSON.stringify({ event, data, ts: Date.now() });
  const isScopedEvent = SCOPED_STUDENT_BROADCAST_EVENTS.has(event);
  clients.forEach(c => {
    if (targetRole && c.role !== targetRole) return;
    if (c.ws.readyState !== WebSocket.OPEN) return;
    if (isScopedEvent && c.role === 'student' && data && typeof data === 'object') {
      // Null/stop events always deliver to all students so active viewers close cleanly
      const isStopScreen = event === 'lab:screen_state' && data.isSharing === false;
      if (!isStopScreen && !doesBroadcastTargetMatchStudent(data, c)) {
        return;
      }
    }
    try {
      c.ws.send(msg);
    } catch {}
  });
}

export function broadcastLabStatsByBranch() {
  const ts = Date.now();
  clients.forEach(c => {
    if (c.role !== 'trainer' || c.ws.readyState !== WebSocket.OPEN) return;
    safeSend(c.ws, {
      event: 'lab:stats',
      data: getLabWsStats(c.branchId),
      ts
    });
  });
}

export function broadcastLabQuestion(rawQuestion: any) {
  if (!rawQuestion) {
    broadcastLabEvent('lab:question', null);
    return;
  }
  const maskedForStudents = rawQuestion.revealed
    ? rawQuestion
    : {
        ...rawQuestion,
        correctAnswer: undefined,
        correctAnswers: undefined,
        answers: Object.fromEntries(
          Object.entries(rawQuestion.answers || {}).map(([k, v]: [string, any]) => [
            k,
            { ...v, isCorrect: undefined }
          ])
        )
      };

  clients.forEach(c => {
    if (c.role === 'student' && !doesBroadcastTargetMatchStudent(rawQuestion, c)) {
      return;
    }
    safeSend(c.ws, {
      event: 'lab:question',
      data: c.role === 'trainer' ? rawQuestion : maskedForStudents,
      ts: Date.now()
    });
  });
}

export function setLabPushedFile(file: LabPushedFileEntry | null) {
  const normalized = file
    ? {
        ...file,
        allowUnassignedLab: file.allowUnassignedLab !== undefined ? Boolean(file.allowUnassignedLab) : true,
        broadcastToAllLab: file.broadcastToAllLab !== undefined ? Boolean(file.broadcastToAllLab) : true,
        deliveryChannel: file.deliveryChannel ? normalizeBroadcastDeliveryChannel(file.deliveryChannel) : 'all'
      }
    : null;
  currentPushedFile = normalized;
  if (normalized && normalized.id) {
    const existingIdx = pushedFilesHistory.findIndex((f) => f.id === normalized.id);
    if (existingIdx !== -1) pushedFilesHistory.splice(existingIdx, 1);
    const { fileBase64: _b64, ...lightCopy } = normalized;
    pushedFilesHistory.unshift(lightCopy);
    if (pushedFilesHistory.length > 15) pushedFilesHistory.length = 15;
  }
  broadcastLabEvent('lab:file_push', normalized);
}

export function setLabPushedFileSilent(file: LabPushedFileEntry | null) {
  const normalized = file
    ? {
        ...file,
        allowUnassignedLab: file.allowUnassignedLab !== undefined ? Boolean(file.allowUnassignedLab) : true,
        broadcastToAllLab: file.broadcastToAllLab !== undefined ? Boolean(file.broadcastToAllLab) : true,
        deliveryChannel: file.deliveryChannel ? normalizeBroadcastDeliveryChannel(file.deliveryChannel) : 'all'
      }
    : null;
  currentPushedFile = normalized;
  if (normalized && normalized.id) {
    const existingIdx = pushedFilesHistory.findIndex((f) => f.id === normalized.id);
    if (existingIdx !== -1) pushedFilesHistory.splice(existingIdx, 1);
    const { fileBase64: _b64, ...lightCopy } = normalized;
    pushedFilesHistory.unshift(lightCopy);
    if (pushedFilesHistory.length > 15) pushedFilesHistory.length = 15;
  }
}

export function setLabActiveUrl(link: typeof currentActiveUrl) {
  const normalized = link
    ? {
        ...link,
        allowUnassignedLab: link.allowUnassignedLab !== undefined ? Boolean(link.allowUnassignedLab) : true,
        broadcastToAllLab: link.broadcastToAllLab !== undefined ? Boolean(link.broadcastToAllLab) : true,
        deliveryChannel: link.deliveryChannel ? normalizeBroadcastDeliveryChannel(link.deliveryChannel) : 'all'
      }
    : null;
  currentActiveUrl = normalized;
  broadcastLabEvent('lab:url_open', normalized);
}

export function setLabActiveUrlSilent(link: typeof currentActiveUrl) {
  currentActiveUrl = link
    ? {
        ...link,
        allowUnassignedLab: link.allowUnassignedLab !== undefined ? Boolean(link.allowUnassignedLab) : true,
        broadcastToAllLab: link.broadcastToAllLab !== undefined ? Boolean(link.broadcastToAllLab) : true,
        deliveryChannel: link.deliveryChannel ? normalizeBroadcastDeliveryChannel(link.deliveryChannel) : 'all'
      }
    : null;
}

export function setLabScreenState(state: Partial<LabScreenState>) {
  currentScreenState = {
    ...currentScreenState,
    ...state,
    allowUnassignedLab: state.allowUnassignedLab !== undefined ? state.allowUnassignedLab : true,
    broadcastToAllLab: state.broadcastToAllLab !== undefined ? state.broadcastToAllLab : true,
    deliveryChannel: state.deliveryChannel
      ? normalizeBroadcastDeliveryChannel(state.deliveryChannel)
      : currentScreenState.deliveryChannel || 'all',
    updatedAt: Date.now()
  };
  if (!currentScreenState.isSharing) {
    latestScreenFrame = '';
    lastScreenStoppedAt = Date.now();
  } else {
    lastScreenStoppedAt = 0;
  }
  broadcastLabEvent('lab:screen_state', currentScreenState);
}

export function setLabScreenStateSilent(state: Partial<LabScreenState>) {
  currentScreenState = {
    ...currentScreenState,
    ...state,
    allowUnassignedLab: state.allowUnassignedLab !== undefined ? state.allowUnassignedLab : true,
    broadcastToAllLab: state.broadcastToAllLab !== undefined ? state.broadcastToAllLab : true,
    deliveryChannel: state.deliveryChannel
      ? normalizeBroadcastDeliveryChannel(state.deliveryChannel)
      : currentScreenState.deliveryChannel || 'all',
    updatedAt: state.updatedAt || Date.now()
  };
  if (!currentScreenState.isSharing) {
    latestScreenFrame = '';
    lastScreenStoppedAt = Math.max(lastScreenStoppedAt, Number(currentScreenState.updatedAt || Date.now()));
  }
}

export function setLabLatestScreenFrameSilent(frameDataUrl: string) {
  latestScreenFrame = frameDataUrl || '';
}

export function getLabBrowseControl() {
  return labBrowseControl;
}

export function setLabBrowseControl(next: Partial<typeof labBrowseControl>) {
  const monotonicTs = Math.max(Date.now(), (labBrowseControl.updatedAt || 0) + 1);
  const incomingTs = Number(next.updatedAt || 0);
  labBrowseControl = {
    mode: next.mode === 'trainer' ? 'trainer' : 'student',
    currentPage: Math.max(1, Number(next.currentPage) || labBrowseControl.currentPage || 1),
    totalPages: Math.max(1, Number(next.totalPages) || labBrowseControl.totalPages || 1),
    scrollRatio: Math.max(0, Math.min(1, Number(next.scrollRatio) || 0)),
    zoom: Math.max(50, Math.min(250, Number(next.zoom) || labBrowseControl.zoom || 100)),
    updatedAt: incomingTs > (labBrowseControl.updatedAt || 0) ? incomingTs : monotonicTs
  };
  broadcastLabEvent('lab:browse_control', labBrowseControl);
  return labBrowseControl;
}

export function setLabBrowseControlSilent(next: Partial<typeof labBrowseControl>) {
  labBrowseControl = {
    mode: next.mode === 'trainer' ? 'trainer' : 'student',
    currentPage: Math.max(1, Number(next.currentPage) || labBrowseControl.currentPage || 1),
    totalPages: Math.max(1, Number(next.totalPages) || labBrowseControl.totalPages || 1),
    scrollRatio: Math.max(0, Math.min(1, Number(next.scrollRatio) || 0)),
    zoom: Math.max(50, Math.min(250, Number(next.zoom) || labBrowseControl.zoom || 100)),
    updatedAt: next.updatedAt || Date.now()
  };
}

export function relayLabScreenFrame(frameDataUrl: string) {
  const now = Date.now();
  if (!currentScreenState.isSharing) return;
  if (lastScreenStoppedAt > 0 && now - lastScreenStoppedAt < 1500) return;
  latestScreenFrame = frameDataUrl;
  lastLocalScreenFrameAt = now;
  const msg = JSON.stringify({ event: 'lab:screen_frame', data: { frame: frameDataUrl }, ts: lastLocalScreenFrameAt });
  clients.forEach(c => {
    if (c.role === 'student' && c.ws.readyState === WebSocket.OPEN) {
      if (!doesBroadcastTargetMatchStudent(currentScreenState, c)) return;
      try {
        if (c.ws.bufferedAmount < 512 * 1024) {
          c.ws.send(msg);
        }
      } catch {}
    }
  });
}

export function initLabWebSocket(server: HttpServer) {
  if (wss) return wss;

  wss = new WebSocketServer({
    server,
    path: '/ws/lab',
    maxPayload: 20 * 1024 * 1024
  });

  wss.on('connection', (ws: WebSocket, req) => {
    let urlObj: URL | null = null;
    try {
      urlObj = new URL(req.url || '/ws/lab', 'http://localhost');
    } catch {}

    const token = urlObj?.searchParams.get('token') || '';
    const requestedRole = urlObj?.searchParams.get('role') === 'trainer' ? 'trainer' : 'student';
    const branchId = urlObj?.searchParams.get('branchId') || 'global';
    const studentCode = (urlObj?.searchParams.get('code') || '').trim().toUpperCase();
    const studentName = (urlObj?.searchParams.get('name') || '').trim();
    const rawPortalSource = (urlObj?.searchParams.get('portalSource') || '').trim();
    const netMeta = resolveWsClientNetworkMeta(req, rawPortalSource);

    const verified = token ? verifySessionToken(token) : null;
    const isTrainerAuth = Boolean(
      verified && (STAFF_ROLES.includes(verified.role) || verified.role === 'trainer')
    );

    const initialStudentScope =
      requestedRole === 'student' && studentCode && studentContextProvider
        ? studentContextProvider(studentCode)
        : null;

    const peerId = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const meta: LabClientMeta = {
      ws,
      peerId,
      role: requestedRole === 'trainer' && isTrainerAuth ? 'trainer' : 'student',
      traineeId: initialStudentScope?.traineeId,
      studentCode: initialStudentScope?.studentCode || studentCode || undefined,
      studentName: studentName || undefined,
      groupId: initialStudentScope?.groupId,
      groupName: initialStudentScope?.groupName,
      courseId: initialStudentScope?.courseId,
      gradeKey: initialStudentScope?.gradeKey,
      branchId,
      authenticated: isTrainerAuth,
      connectedAt: Date.now(),
      isAlive: true,
      clientIp: netMeta.clientIp,
      isLabLan: netMeta.isLabLan,
      networkScope: netMeta.networkScope,
      portalSource: netMeta.portalSource
    };

    const evictDuplicateStudentSockets = (code: string | undefined, keepMeta: LabClientMeta) => {
      if (!code) return;
      const upper = code.trim().toUpperCase();
      if (!upper) return;
      clients.forEach((other) => {
        if (other === keepMeta || other.role !== 'student') return;
        if (String(other.studentCode || '').trim().toUpperCase() === upper) {
          clients.delete(other);
          try { other.ws.close(4001, 'Replaced by newer connection'); } catch {}
        }
      });
    };

    if (meta.role === 'student' && meta.studentCode) {
      evictDuplicateStudentSockets(meta.studentCode, meta);
      try {
        studentPresenceHook?.({
          studentCode: meta.studentCode,
          studentName: meta.studentName,
          branchId: meta.branchId,
          connectedAt: meta.connectedAt,
          isLabLan: meta.isLabLan,
          networkScope: meta.networkScope,
          portalSource: meta.portalSource,
          clientIp: meta.clientIp
        });
      } catch {}
    }

    clients.add(meta);
    ws.on('pong', () => {
      meta.isAlive = true;
      meta.lastPingAt = Date.now();
    });

    const snapshot = stateProvider?.() || {
      quickQuestion: null,
      externalActivity: null,
      activeCeremony: null,
      labStatus: { isOpen: true }
    };
    const scopedQuickQuestion =
      meta.role === 'trainer' || !snapshot.quickQuestion || doesBroadcastTargetMatchStudent(snapshot.quickQuestion, meta)
        ? snapshot.quickQuestion
        : null;
    const safeQuestion =
      scopedQuickQuestion && meta.role !== 'trainer' && !scopedQuickQuestion.revealed
        ? {
            ...scopedQuickQuestion,
            correctAnswer: undefined,
            correctAnswers: undefined,
            answers: Object.fromEntries(
              Object.entries(scopedQuickQuestion.answers || {}).map(([k, v]: [string, any]) => [
                k,
                { ...v, isCorrect: undefined }
              ])
            )
          }
        : scopedQuickQuestion;

    const scopedScreenState =
      meta.role === 'trainer' || !currentScreenState.isSharing || doesBroadcastTargetMatchStudent(currentScreenState, meta)
        ? currentScreenState
        : { isSharing: false, sourceType: null, title: '', trainerName: '', updatedAt: currentScreenState.updatedAt || 0 };
    const scopedPushedFile =
      meta.role === 'trainer' || !currentPushedFile || doesBroadcastTargetMatchStudent(currentPushedFile, meta)
        ? currentPushedFile
        : null;
    const scopedPushedFilesList =
      meta.role === 'trainer'
        ? getLabPushedFilesHistory()
        : getLabPushedFilesHistory().filter((f) => doesBroadcastTargetMatchStudent(f, meta));
    const scopedActiveUrl =
      meta.role === 'trainer' || !currentActiveUrl || doesBroadcastTargetMatchStudent(currentActiveUrl, meta)
        ? currentActiveUrl
        : null;
    const scopedExternalActivity =
      meta.role === 'trainer' || !snapshot.externalActivity || doesBroadcastTargetMatchStudent(snapshot.externalActivity, meta)
        ? snapshot.externalActivity
        : null;

    const scopedActiveWheel =
      meta.role === 'trainer' ||
      !snapshot.activeWheel ||
      snapshot.activeWheel.broadcastToAllLab !== false ||
      doesBroadcastTargetMatchStudent(snapshot.activeWheel, meta)
        ? (snapshot.activeWheel || null)
        : null;

    safeSend(ws, {
      event: 'lab:init',
      data: {
        peerId: meta.peerId,
        role: meta.role,
        screenState: scopedScreenState,
        latestFrame: scopedScreenState.isSharing ? latestScreenFrame : '',
        pushedFile: scopedPushedFile,
        pushedFilesList: scopedPushedFilesList,
        activeUrl: scopedActiveUrl,
        quickQuestion: safeQuestion,
        externalActivity: scopedExternalActivity,
        activeCeremony: snapshot.activeCeremony,
        activeWheel: scopedActiveWheel,
        labStatus: snapshot.labStatus,
        nagahhootState: sanitizeNagahHootState(meta.role),
        revisionState: sanitizeRevisionStateForRole(meta.role),
        webrtcTrainerPeerId: scopedScreenState.isSharing ? activeWebrtcTrainerPeerId : null,
        studentSpotlight: studentSpotlightState.active
          ? {
              active: true,
              studentCode: studentSpotlightState.studentCode,
              studentName: studentSpotlightState.studentName,
              deviceId: studentSpotlightState.deviceId,
              startedAt: studentSpotlightState.startedAt,
              latestFrame: studentSpotlightState.latestFrame
            }
          : { active: false, studentCode: '', studentName: '', startedAt: 0, latestFrame: '' },
        browseControl: labBrowseControl,
        stats: getLabWsStats(meta.branchId),
        ...(meta.role === 'trainer'
          ? {
              raisedHands: getLabRaisedHands(),
              labMessages: labEphemeralMessages.slice(-40),
              studentScreens: getLabStudentScreens(),
              onlineAgentDeviceIds: getOnlineLabAgentWsDeviceIds(),
              confusionState: getConfusionSnapshot()
            }
          : {
              handRaised: meta.studentCode ? labRaisedHands.has(meta.studentCode) : false,
              confusedActive: meta.studentCode ? labConfusionMap.has(meta.studentCode) : false,
              labMessages: meta.studentCode ? getLabEphemeralMessages(meta.studentCode) : [],
              screenShareRequestedBy: meta.studentCode ? (getPendingScreenRequest(meta.studentCode)?.trainerName || null) : null,
              webrtcTrainerPeerId: activeWebrtcTrainerPeerId || null
            })
      },
      ts: Date.now()
    });

    // If a trainer WebRTC screen broadcast is already running, immediately notify newly connected student if channel matches!
    if (meta.role === 'student' && activeWebrtcTrainerPeerId && doesBroadcastTargetMatchStudent(currentScreenState, meta)) {
      safeSend(ws, {
        event: 'webrtc:screen_available',
        data: { trainerPeerId: activeWebrtcTrainerPeerId, active: true },
        ts: Date.now()
      });
    }

    broadcastLabStatsByBranch();

    ws.on('message', (raw) => {
      // Any inbound traffic proves the socket is alive (resilient to proxies that drop RFC ping/pong frames)
      meta.isAlive = true;
      meta.lastPingAt = Date.now();
      let msg: any = null;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (!msg || typeof msg.event !== 'string') return;

      if (msg.event === 'ping') {
        safeSend(ws, {
          event: 'pong',
          clientTs: typeof msg.clientTs === 'number' ? msg.clientTs : undefined,
          ts: Date.now()
        });
        return;
      }

      if (msg.event === 'client:latency') {
        const val = Number(msg.data?.latencyMs);
        if (Number.isFinite(val) && val >= 0 && val <= 9999) {
          const rounded = Math.round(val);
          const changedMaterially =
            meta.latencyMs === undefined || Math.abs(rounded - meta.latencyMs) >= 8;
          meta.latencyMs = rounded;
          meta.lastPingAt = Date.now();
          if (changedMaterially && meta.role === 'student') {
            broadcastLabStatsByBranch();
          }
        }
        return;
      }

      if (msg.event === 'student:identify') {
        const prevCode = String(meta.studentCode || '').trim().toUpperCase();
        const nextCode = String(msg.data?.studentCode || '').trim().toUpperCase();
        const nextName = String(msg.data?.studentName || '').trim();
        const nextBranch = String(msg.data?.branchId || '').trim();
        // When a different student sits at the same shared Lab PC, wipe stale metadata immediately
        if (nextCode && prevCode && prevCode !== nextCode) {
          meta.traineeId = undefined;
          meta.studentName = undefined;
          meta.groupId = undefined;
          meta.groupName = undefined;
          meta.courseId = undefined;
          meta.gradeKey = undefined;
        }
        let authStudentName = '';
        if (nextCode) {
          meta.studentCode = nextCode;
          evictDuplicateStudentSockets(nextCode, meta);
          const enriched = studentContextProvider?.(nextCode);
          if (enriched) {
            meta.traineeId = enriched.traineeId;
            meta.studentCode = enriched.studentCode || nextCode;
            meta.groupId = enriched.groupId;
            meta.groupName = enriched.groupName;
            meta.courseId = enriched.courseId;
            meta.gradeKey = enriched.gradeKey;
            if (enriched.studentName) {
              authStudentName = String(enriched.studentName).trim();
            }
          }
        }
        if (msg.data?.groupId && !meta.groupId) meta.groupId = String(msg.data.groupId).trim();
        if (msg.data?.groupName && !meta.groupName) meta.groupName = String(msg.data.groupName).trim();
        if (msg.data?.courseId && !meta.courseId) meta.courseId = String(msg.data.courseId).trim();
        if (msg.data?.gradeKey && !meta.gradeKey) meta.gradeKey = normalizeBroadcastGradeKey(String(msg.data.gradeKey)) || String(msg.data.gradeKey);
        // Authoritative DB studentName ALWAYS wins over any stale client-cached name on shared Lab PCs
        if (authStudentName) {
          meta.studentName = authStudentName;
        } else if (nextName) {
          meta.studentName = nextName;
        }
        if (msg.data?.portalSource) {
          const nextSrc = String(msg.data.portalSource).trim().toLowerCase();
          if (nextSrc === 'student_portal' || nextSrc === 'exam_portal' || nextSrc === 'lab_kiosk') {
            meta.portalSource = nextSrc;
            if (nextSrc === 'student_portal' || nextSrc === 'exam_portal') {
              meta.isLabLan = false;
              meta.networkScope = 'home_online';
            }
          }
        }
        if (nextBranch && nextBranch !== 'all') meta.branchId = nextBranch;
        if (meta.role === 'student' && meta.studentCode) {
          try {
            studentPresenceHook?.({
              studentCode: meta.studentCode,
              studentName: meta.studentName,
              branchId: meta.branchId,
              connectedAt: meta.connectedAt,
              isLabLan: meta.isLabLan,
              networkScope: meta.networkScope,
              portalSource: meta.portalSource,
              clientIp: meta.clientIp
            });
          } catch {}
        }
        broadcastLabStatsByBranch();

        // Immediately catch up newly identified student with ALL active classroom broadcasts!
        const snapNow = stateProvider?.() || { quickQuestion: null, externalActivity: null, activeCeremony: null, labStatus: { isOpen: true } };
        if (currentScreenState.isSharing && doesBroadcastTargetMatchStudent(currentScreenState, meta)) {
          safeSend(ws, { event: 'lab:screen_state', data: currentScreenState, ts: Date.now() });
          if (latestScreenFrame) {
            safeSend(ws, { event: 'lab:screen_frame', data: { frame: latestScreenFrame }, ts: Date.now() });
          }
        }
        if (currentPushedFile && doesBroadcastTargetMatchStudent(currentPushedFile, meta)) {
          safeSend(ws, { event: 'lab:file_push', data: currentPushedFile, ts: Date.now() });
        }
        if (currentActiveUrl && doesBroadcastTargetMatchStudent(currentActiveUrl, meta)) {
          safeSend(ws, { event: 'lab:url_open', data: currentActiveUrl, ts: Date.now() });
        }
        if (snapNow.quickQuestion && doesBroadcastTargetMatchStudent(snapNow.quickQuestion, meta)) {
          const sq = snapNow.quickQuestion.revealed
            ? snapNow.quickQuestion
            : { ...snapNow.quickQuestion, correctAnswer: undefined, correctAnswers: undefined };
          safeSend(ws, { event: 'lab:question', data: sq, ts: Date.now() });
        }
        if (snapNow.externalActivity && doesBroadcastTargetMatchStudent(snapNow.externalActivity, meta)) {
          safeSend(ws, { event: 'lab:external_activity', data: snapNow.externalActivity, ts: Date.now() });
        }
        const nhSnap = sanitizeNagahHootState('student');
        if (nhSnap?.isActive) {
          safeSend(ws, { event: 'nagahhoot:state', data: nhSnap, ts: Date.now() });
        }
        if (revisionRoom.isActive) {
          safeSend(ws, { event: 'revision:state', data: sanitizeRevisionStateForRole('student'), ts: Date.now() });
        }
        if (activeWebrtcTrainerPeerId && currentScreenState.isSharing && doesBroadcastTargetMatchStudent(currentScreenState, meta)) {
          safeSend(ws, {
            event: 'webrtc:screen_available',
            data: { trainerPeerId: activeWebrtcTrainerPeerId, active: true },
            ts: Date.now()
          });
        }
        if (studentSpotlightState.active) {
          safeSend(ws, {
            event: 'lab:student_spotlight_state',
            data: {
              active: true,
              studentCode: studentSpotlightState.studentCode,
              studentName: studentSpotlightState.studentName,
              deviceId: studentSpotlightState.deviceId,
              startedAt: studentSpotlightState.startedAt,
              latestFrame: studentSpotlightState.latestFrame
            },
            ts: Date.now()
          });
        }
        return;
      }

      // ====================================================
      // WebRTC P2P Video Signaling Relay (Zero-Quota LAN Video)
      // ====================================================
      if (msg.event === 'webrtc:request_stream' && meta.role === 'student') {
        const requestedTrainerPeer = String(msg.data?.toPeerId || msg.data?.targetPeerId || '').trim();
        clients.forEach((c) => {
          if (
            c.role === 'trainer' &&
            c.ws.readyState === WebSocket.OPEN &&
            (!requestedTrainerPeer || c.peerId === requestedTrainerPeer)
          ) {
            safeSend(c.ws, {
              event: 'webrtc:request_stream',
              data: { fromPeerId: meta.peerId, studentCode: meta.studentCode, studentName: meta.studentName },
              ts: Date.now()
            });
          }
        });
        return;
      }

      if ((msg.event === 'webrtc:answer' || msg.event === 'webrtc:ice') && meta.role === 'student') {
        const targetPeer = String(msg.data?.targetPeerId || msg.data?.toPeerId || '').trim();
        if (!targetPeer) return;
        clients.forEach((c) => {
          if (c.peerId === targetPeer && c.ws.readyState === WebSocket.OPEN) {
            safeSend(c.ws, {
              event: msg.event,
              data: { ...msg.data, fromPeerId: meta.peerId },
              ts: Date.now()
            });
          }
        });
        return;
      }

      // ====================================================
      // Feature 1: Live Confusion Heatmap (Silent Student Signal)
      // ====================================================
      if (msg.event === 'lab:confusion_toggle' && meta.role === 'student') {
        const code = String(msg.data?.studentCode || meta.studentCode || '').trim().toUpperCase();
        const name = String(msg.data?.studentName || meta.studentName || code || 'طالب').trim().slice(0, 60);
        const slideKey = String(msg.data?.slideKey || currentScreenState.title || 'current').trim().slice(0, 80);
        if (!code) return;
        const explicitState = typeof msg.data?.active === 'boolean' ? msg.data.active : !labConfusionMap.has(code);
        if (explicitState) {
          labConfusionMap.set(code, { studentCode: code, studentName: name, slideKey, ts: Date.now() });
        } else {
          labConfusionMap.delete(code);
        }
        safeSend(ws, { event: 'lab:confusion_ack', data: { active: explicitState }, ts: Date.now() });
        broadcastConfusionState();
        return;
      }

      // ====================================================
      // Feature 2: Student Spotlight Mirror (Student Frame Upload)
      // ====================================================
      if (msg.event === 'student:spotlight_frame' && meta.role === 'student') {
        const frame = typeof msg.data?.frame === 'string' ? msg.data.frame : '';
        const senderCode = String(msg.data?.studentCode || meta.studentCode || '').trim().toUpperCase();
        if (
          studentSpotlightState.active &&
          senderCode &&
          senderCode === studentSpotlightState.studentCode &&
          (frame.startsWith('data:image/jpeg;base64,') || frame.startsWith('data:image/webp;base64,') || frame.startsWith('data:image/png;base64,'))
        ) {
          studentSpotlightState.latestFrame = frame;
          const payloadStr = JSON.stringify({
            event: 'lab:student_spotlight_frame',
            data: {
              studentCode: studentSpotlightState.studentCode,
              studentName: studentSpotlightState.studentName,
              frame
            },
            ts: Date.now()
          });
          clients.forEach((c) => {
            if (c.ws.readyState === WebSocket.OPEN && c !== meta) {
              try { c.ws.send(payloadStr); } catch {}
            }
          });
        }
        return;
      }

      // ====================================================
      // Feature 3: Private Audio Whisper — Student Answer / ICE
      // ====================================================
      if ((msg.event === 'whisper:answer' || msg.event === 'whisper:ice') && meta.role === 'student') {
        const targetPeer = String(msg.data?.targetPeerId || msg.data?.toPeerId || activeWhisperState.trainerPeerId || '').trim();
        if (!targetPeer) return;
        clients.forEach((c) => {
          if (c.peerId === targetPeer && c.role === 'trainer' && c.ws.readyState === WebSocket.OPEN) {
            safeSend(c.ws, {
              event: msg.event,
              data: { ...msg.data, fromPeerId: meta.peerId, studentCode: meta.studentCode },
              ts: Date.now()
            });
          }
        });
        return;
      }

      // ====================================================
      // Feature 5: One-Click Lab Portfolio Snapshot — Student Reply
      // ====================================================
      if (msg.event === 'student:portfolio_snapshot_reply' && meta.role === 'student') {
        const frame = typeof msg.data?.frame === 'string' ? msg.data.frame : '';
        const requestId = String(msg.data?.requestId || '').trim();
        const code = String(msg.data?.studentCode || meta.studentCode || '').trim().toUpperCase();
        const name = String(msg.data?.studentName || meta.studentName || code).trim().slice(0, 60);
        if (code && frame.startsWith('data:image/')) {
          broadcastLabEvent(
            'lab:portfolio_snapshot_item',
            { requestId, studentCode: code, studentName: name, frame, capturedAt: Date.now() },
            'trainer'
          );
        }
        return;
      }

      // ====================================================
      // Final Revision Live Wheel Arena — Student Actions
      // ====================================================
      if (
        (msg.event === 'revision:cheer' ||
          msg.event === 'revision:spotlight_answer' ||
          msg.event === 'revision:peer_answer') &&
        msg.data
      ) {
        applyRevisionStudentAction(msg.event, msg.data, {
          studentCode: meta.studentCode,
          studentName: meta.studentName
        });
        return;
      }

      if (msg.event === 'student:exam_progress' && msg.data) {
        const reportedCode = String(msg.data?.studentCode || meta.studentCode || '').trim().toUpperCase();
        const reportedName = String(msg.data?.studentName || meta.studentName || '').trim();
        if (reportedCode && !meta.studentCode) meta.studentCode = reportedCode;
        if (reportedName && !meta.studentName) meta.studentName = reportedName;
        try {
          examProgressHandler?.(msg.data, { studentCode: meta.studentCode, studentName: meta.studentName });
        } catch {}
        return;
      }

      // NOTE: trainer:broadcast_hint moved below the verified trainer auth guard!

      // ====================================================
      // NagahHoot Student Real-Time Actions (Zero-Quota LAN)
      // ====================================================
      if (msg.event === 'nagahhoot:join' && msg.data) {
        const d = msg.data;
        const rawCode = String(d.traineeCode || meta.studentCode || '').trim().toUpperCase();
        if (rawCode && !meta.studentCode) meta.studentCode = rawCode;
        if (d.realName && !meta.studentName) meta.studentName = String(d.realName).slice(0, 60);
        const joinRes: any = handleNagahHootPlayerJoin(d, {
          studentCode: meta.studentCode,
          studentName: meta.studentName,
          connectedAt: meta.connectedAt
        });
        if (joinRes?.kicked) {
          safeSend(ws, {
            event: 'nagahhoot:kicked',
            data: {
              roomId: joinRes.roomId || nagahHootRoom.roomId,
              traineeCode: rawCode,
              message: 'تم إخراجك من مسابقة نجاح هوت بواسطة المدرب'
            },
            ts: Date.now()
          });
        }
        return;
      }

      if (msg.event === 'nagahhoot:answer' && msg.data) {
        const playerKey =
          String(msg.data.playerId || msg.data.traineeCode || meta.studentCode || '').trim() || '';
        const accepted = handleNagahHootPlayerAnswer(playerKey, {
          optionIndex: msg.data.optionIndex !== undefined ? Number(msg.data.optionIndex) : undefined,
          textAnswer: typeof msg.data.textAnswer === 'string' ? msg.data.textAnswer : undefined,
          pairs: msg.data.pairs && typeof msg.data.pairs === 'object' ? msg.data.pairs : undefined,
          order: Array.isArray(msg.data.order) ? msg.data.order.map(String) : undefined,
          wordBank: Array.isArray(msg.data.wordBank) ? msg.data.wordBank.map(String) : undefined,
          questionIndex: msg.data.questionIndex !== undefined ? Number(msg.data.questionIndex) : undefined,
          questionId: typeof msg.data.questionId === 'string' ? msg.data.questionId : undefined,
          questionEpoch: msg.data.questionEpoch !== undefined ? Number(msg.data.questionEpoch) : undefined,
          roundId: typeof msg.data.roundId === 'string' ? msg.data.roundId : undefined,
          traineeCode: msg.data.traineeCode || meta.studentCode,
          traineeId: msg.data.traineeId,
          nickname: msg.data.nickname || meta.studentName,
          avatar: msg.data.avatar,
          hat: msg.data.hat
        });
        if (!accepted) {
          safeSend(ws, {
            event: 'nagahhoot:answer_ack',
            data: {
              accepted: false,
              questionIndex: msg.data.questionIndex,
              questionEpoch: msg.data.questionEpoch
            },
            ts: Date.now()
          });
        }
        return;
      }

      if (msg.event === 'nagahhoot:use_lifeline' && msg.data?.lifeline) {
        const playerKey =
          String(msg.data.playerId || msg.data.traineeCode || meta.studentCode || '').trim() || '';
        const res = handleNagahHootPlayerLifeline(playerKey, {
          lifeline: msg.data.lifeline,
          questionIndex: msg.data.questionIndex !== undefined ? Number(msg.data.questionIndex) : undefined,
          traineeCode: msg.data.traineeCode || meta.studentCode,
          traineeId: msg.data.traineeId
        });
        if (res) {
          safeSend(ws, { event: 'nagahhoot:lifeline_result', data: res, ts: Date.now() });
        }
        return;
      }

      if (msg.event === 'nagahhoot:react' && msg.data?.emoji) {
        if (!nagahHootRoom.isActive) return;
        const allowed = ['👏', '🎉', '🔥', '🏆', '⭐', '💪', '❤️'];
        const emoji = String(msg.data.emoji).trim();
        if (!allowed.includes(emoji)) return;
        const fromName = String(msg.data.nickname || meta.studentName || 'بطل النجاح').trim().slice(0, 24);
        broadcastLabEvent('nagahhoot:reaction', {
          id: `rx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          emoji,
          fromName
        });
        return;
      }

      // ====================================================
      // Zero-Firestore LAN Student Help, Raise Hand & Screen Share
      // ====================================================
      if (msg.event === 'student:raise_hand' && msg.data) {
        const code = String(msg.data.studentCode || meta.studentCode || '').trim().toUpperCase();
        const name = String(msg.data.studentName || meta.studentName || code || 'طالب').trim().slice(0, 60);
        if (!code) return;
        if (!meta.studentCode) meta.studentCode = code;
        if (!meta.studentName) meta.studentName = name;
        const raised = Boolean(msg.data.raised);
        if (raised) {
          labRaisedHands.set(code, {
            studentCode: code,
            studentName: name,
            reason: String(msg.data.reason || 'طلب مساعدة').trim().slice(0, 120),
            raisedAt: Date.now(),
            branchId: meta.branchId
          });
        } else {
          labRaisedHands.delete(code);
        }
        broadcastRaisedHandsToTrainers();
        safeSend(ws, { event: 'lab:hand_status', data: { raised }, ts: Date.now() });
        return;
      }

      if (msg.event === 'student:help_message' && msg.data) {
        const code = String(msg.data.studentCode || meta.studentCode || '').trim().toUpperCase();
        const name = String(msg.data.studentName || meta.studentName || code || 'طالب').trim().slice(0, 60);
        const text = String(msg.data.text || '').trim().slice(0, 500);
        const screenshot =
          typeof msg.data.screenshot === 'string' &&
          msg.data.screenshot.startsWith('data:image/') &&
          msg.data.screenshot.length < 2_500_000
            ? msg.data.screenshot
            : undefined;
        if (!code || (!text && !screenshot)) return;
        if (!meta.studentCode) meta.studentCode = code;
        if (!meta.studentName) meta.studentName = name;

        const entry: LabEphemeralMessage = {
          id: `lm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          fromRole: 'student',
          studentCode: code,
          studentName: name,
          text: text || '📸 لقطة شاشة للمساعدة',
          screenshot,
          createdAt: Date.now(),
          branchId: meta.branchId,
          acked: false
        };
        labEphemeralMessages.push(entry);
        if (labEphemeralMessages.length > 60) {
          labEphemeralMessages.splice(0, labEphemeralMessages.length - 60);
        }
        if (screenshot) {
          labStudentScreens.set(code, {
            studentCode: code,
            studentName: name,
            frame: screenshot,
            isLive: false,
            updatedAt: Date.now(),
            branchId: meta.branchId
          });
          broadcastLabEvent('lab:student_screen_frame', labStudentScreens.get(code), 'trainer');
        }
        broadcastLabEvent('lab:student_message', entry, 'trainer');
        safeSend(ws, { event: 'lab:message_sent', data: entry, ts: Date.now() });
        return;
      }

      if (msg.event === 'student:screen_frame' && msg.data) {
        const code = String(msg.data.studentCode || meta.studentCode || '').trim().toUpperCase();
        const name = String(msg.data.studentName || meta.studentName || code || 'طالب').trim().slice(0, 60);
        const frame = typeof msg.data.frame === 'string' ? msg.data.frame : '';
        if (!code || !frame.startsWith('data:image/') || frame.length > 2_500_000) return;
        const preview: LabStudentScreenPreview = {
          studentCode: code,
          studentName: name,
          frame,
          isLive: Boolean(msg.data.isLive),
          updatedAt: Date.now(),
          branchId: meta.branchId
        };
        labStudentScreens.set(code, preview);
        broadcastLabEvent('lab:student_screen_frame', preview, 'trainer');
        return;
      }

      if (msg.event === 'student:screen_stop') {
        const code = String(msg.data?.studentCode || meta.studentCode || '').trim().toUpperCase();
        if (code && labStudentScreens.has(code)) {
          labStudentScreens.delete(code);
          broadcastLabEvent('lab:student_screen_stop', { studentCode: code }, 'trainer');
          if (shouldSyncLabToCloud()) {
            patchLabCloudState((state) => {
              if (state.studentScreens) {
                delete state.studentScreens[code];
              }
            }, { forceWrite: true }).catch(() => {});
          }
        }
        return;
      }

      // Real-time Windows Lab Agent WS channel (token-verified independently via authenticateLabAgentToken)
      if (msg.event === 'agent:register' && msg.data?.deviceId && msg.data?.deviceToken) {
        const devId = String(msg.data.deviceId || '').trim();
        const devToken = String(msg.data.deviceToken || '').trim();
        const devRecord = authenticateLabAgentToken(devId, devToken);
        if (!devRecord) {
          safeSend(ws, { event: 'agent:registered', data: { ok: false, error: 'Unauthorized agent token' }, ts: Date.now() });
          return;
        }
        const key = devRecord.deviceId.toUpperCase();
        const prev = labAgentSockets.get(key);
        if (prev && prev.ws !== ws) {
          try { prev.ws.close(4001, 'Replaced by newer agent socket'); } catch {}
        }
        meta.agentDeviceId = devRecord.deviceId;
        meta.branchId = devRecord.branchId || meta.branchId;
        labAgentSockets.set(key, {
          ws,
          deviceId: devRecord.deviceId,
          branchId: meta.branchId,
          connectedAt: Date.now()
        });
        safeSend(ws, { event: 'agent:registered', data: { ok: true, deviceId: devRecord.deviceId }, ts: Date.now() });
        broadcastLabEvent('lab:agent_ws_status', { deviceId: devRecord.deviceId, online: true }, 'trainer');
        return;
      }

      if (msg.event === 'agent:screen_frame' && msg.data?.frame && meta.agentDeviceId) {
        const frame = String(msg.data.frame);
        if (!frame.startsWith('data:image/') || frame.length > 1_200_000) return;
        const devId = meta.agentDeviceId;
        const devAgent = findLabAgentByStudentOrId(devId);
        const nowTs = Date.now();
        const roleNorm = normalizeDesktopAppRole(devAgent?.appRole);
        const activeCode = String(msg.data.studentCode || devAgent?.currentStudentCode || '').trim().toUpperCase();
        const recentlyCleared = Boolean(devAgent?.lastClearedAt && nowTs - devAgent.lastClearedAt < 25_000);
        if (
          roleNorm === 'nagah_tr' ||
          !activeCode ||
          activeCode === devId.toUpperCase() ||
          recentlyCleared ||
          (devAgent && !devAgent.currentStudentCode && !devAgent.remoteControlActive)
        ) {
          safeSend(ws, { event: 'lab:stop_screen_share', data: { reason: 'no_active_student_or_cleared' }, ts: nowTs });
          return;
        }
        const preview: LabStudentScreenPreview = {
          studentCode: activeCode,
          studentName: String(msg.data.studentName || devAgent?.currentStudentName || activeCode).trim().slice(0, 60),
          frame,
          isLive: true,
          deviceId: devId,
          isAutoPreview: Boolean(msg.data.isAutoPreview),
          updatedAt: nowTs
        };
        labStudentScreens.set(activeCode, preview);
        broadcastLabEvent('lab:student_screen_frame', preview, 'trainer');
        return;
      }

      if (msg.event === 'agent:command_ack' && msg.data && meta.agentDeviceId) {
        broadcastLabEvent('lab:agent_command_result', {
          deviceId: meta.agentDeviceId,
          commandId: msg.data.commandId,
          type: msg.data.type,
          status: msg.data.status,
          resultMessage: msg.data.resultMessage,
          diagnostics: msg.data.diagnostics
        }, 'trainer');
        return;
      }

      // Only verified trainer/staff sockets may control screen, files, remote input, or host NagahHoot
      if (!meta.authenticated || meta.role !== 'trainer') {
        return;
      }

      if (msg.event === 'trainer:broadcast_hint' && msg.data) {
        const activeExt = stateProvider?.()?.externalActivity;
        const hintPayload = {
          ...msg.data,
          ...(activeExt && (!msg.data.examId || String(activeExt.examId || '') === String(msg.data.examId))
            ? {
                groupId: msg.data.groupId || activeExt.groupId,
                groupName: msg.data.groupName || activeExt.groupName,
                courseId: msg.data.courseId || activeExt.courseId,
                gradeKey: msg.data.gradeKey || activeExt.gradeKey,
                targetGroupIds: msg.data.targetGroupIds || activeExt.targetGroupIds,
                targetStudentIds: msg.data.targetStudentIds || activeExt.targetStudentIds
              }
            : {})
        };
        broadcastLabEvent('lab:question_hint', hintPayload);
        return;
      }

      if (msg.event === 'trainer:ack_hand' && msg.data?.studentCode) {
        const code = String(msg.data.studentCode).trim().toUpperCase();
        labRaisedHands.delete(code);
        const replyText = String(msg.data.reply || '').trim().slice(0, 300);
        if (replyText) {
          const replyEntry: LabEphemeralMessage = {
            id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            fromRole: 'trainer',
            studentCode: code,
            studentName: String(msg.data.studentName || code).slice(0, 60),
            text: replyText,
            createdAt: Date.now(),
            branchId: meta.branchId,
            acked: true
          };
          labEphemeralMessages.push(replyEntry);
          if (labEphemeralMessages.length > 60) labEphemeralMessages.shift();
          sendToStudentByCode(code, 'lab:trainer_reply', replyEntry);
          broadcastLabEvent('lab:student_message', replyEntry, 'trainer');
        }
        sendToStudentByCode(code, 'lab:hand_status', { raised: false, acked: true, reply: replyText || 'تم الاستلام 👍' });
        broadcastRaisedHandsToTrainers();
        return;
      }

      if (msg.event === 'trainer:reply_student' && msg.data?.studentCode) {
        const code = String(msg.data.studentCode).trim().toUpperCase();
        const text = String(msg.data.text || '').trim().slice(0, 400);
        if (!code || !text) return;
        const replyEntry: LabEphemeralMessage = {
          id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          fromRole: 'trainer',
          studentCode: code,
          studentName: String(msg.data.studentName || code).slice(0, 60),
          text,
          createdAt: Date.now(),
          branchId: meta.branchId,
          acked: true
        };
        labEphemeralMessages.push(replyEntry);
        if (labEphemeralMessages.length > 60) labEphemeralMessages.shift();
        sendToStudentByCode(code, 'lab:trainer_reply', replyEntry);
        broadcastLabEvent('lab:student_message', replyEntry, 'trainer');
        return;
      }

      if (msg.event === 'trainer:request_student_screen' && msg.data?.studentCode) {
        requestStudentScreenHttp(
          String(msg.data.studentCode),
          String(msg.data.trainerName || 'المدرب')
        );
        return;
      }

      if (msg.event === 'trainer:clear_lab_inbox') {
        clearLabInboxHttp();
        return;
      }



      if (msg.event.startsWith('nagahhoot:')) {
        handleNagahHootHostCommand(msg.event, msg.data, meta.branchId);
        return;
      }

      if (msg.event === 'trainer:remote_input' && msg.data?.deviceId) {
        const targetId = String(msg.data.deviceId || '').trim().toUpperCase();
        const inputType = String(msg.data.type || '').trim();
        const allowedInputs = new Set(['remote_mouse_move', 'remote_mouse_click', 'remote_mouse_wheel', 'remote_key_press']);
        if (!allowedInputs.has(inputType)) return;
        const target = labAgentSockets.get(targetId);
        if (!target || target.ws.readyState !== WebSocket.OPEN) {
          safeSend(ws, { event: 'lab:remote_input_fallback', data: { deviceId: targetId, type: inputType }, ts: Date.now() });
          return;
        }
        const nonce = `ws_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
        const payload = msg.data.payload && typeof msg.data.payload === 'object' ? msg.data.payload : {};
        const cmdObj: Record<string, any> = {
          commandId: nonce,
          deviceId: target.deviceId,
          type: inputType,
          payload,
          nonce,
          issuedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 10_000).toISOString(),
          issuedByName: meta.studentName || 'المدرب',
          fastWs: true
        };
        cmdObj.signature = signLabPayload(
          {
            commandId: cmdObj.commandId,
            deviceId: cmdObj.deviceId,
            type: cmdObj.type,
            payload: cmdObj.payload,
            nonce: cmdObj.nonce,
            issuedAt: cmdObj.issuedAt,
            expiresAt: cmdObj.expiresAt
          },
          deriveDeviceCommandKey(target.deviceId)
        );
        try {
          target.ws.send(JSON.stringify({ event: 'agent:remote_input', data: cmdObj, ts: Date.now() }));
        } catch {}
        return;
      }

      if (msg.event === 'trainer:screen_start') {
        setLabScreenState({
          isSharing: true,
          sourceType: msg.data?.sourceType || 'screen',
          title: String(msg.data?.title || 'شاشة المدرب المباشرة').slice(0, 120),
          trainerName: String(msg.data?.trainerName || 'المحاضر').slice(0, 80),
          slideIndex: msg.data?.slideIndex,
          totalSlides: msg.data?.totalSlides,
          groupId: msg.data?.groupId ? String(msg.data.groupId) : undefined,
          groupName: msg.data?.groupName ? String(msg.data.groupName).slice(0, 100) : undefined,
          courseId: msg.data?.courseId ? String(msg.data.courseId) : undefined,
          courseName: msg.data?.courseName ? String(msg.data.courseName).slice(0, 100) : undefined,
          gradeKey: msg.data?.gradeKey ? normalizeBroadcastGradeKey(String(msg.data.gradeKey)) : undefined,
          allowUnassignedLab: msg.data?.allowUnassignedLab !== undefined ? Boolean(msg.data.allowUnassignedLab) : true,
          broadcastToAllLab: msg.data?.broadcastToAllLab !== undefined ? Boolean(msg.data.broadcastToAllLab) : true,
          deliveryChannel: msg.data?.deliveryChannel ? normalizeBroadcastDeliveryChannel(msg.data.deliveryChannel) : 'all',
          allowStudentAnnotations:
            msg.data?.allowStudentAnnotations !== undefined
              ? Boolean(msg.data.allowStudentAnnotations)
              : Boolean(currentScreenState.allowStudentAnnotations),
          studyMode:
            msg.data?.studyMode !== undefined
              ? Boolean(msg.data.studyMode)
              : msg.data?.allowStudentAnnotations !== undefined
              ? Boolean(msg.data.allowStudentAnnotations)
              : Boolean(currentScreenState.studyMode)
        });
      } else if (msg.event === 'trainer:screen_student_tools') {
        const allow = Boolean(msg.data?.allowStudentAnnotations);
        const study = msg.data?.studyMode !== undefined ? Boolean(msg.data.studyMode) : allow;
        setLabScreenState({
          allowStudentAnnotations: allow,
          studyMode: study
        });
      } else if (msg.event === 'trainer:screen_frame') {
        const frame = typeof msg.data?.frame === 'string' ? msg.data.frame : '';
        if (
          currentScreenState.isSharing &&
          !(lastScreenStoppedAt > 0 && Date.now() - lastScreenStoppedAt < 1500) &&
          (frame.startsWith('data:image/jpeg;base64,') || frame.startsWith('data:image/webp;base64,') || frame.startsWith('data:image/png;base64,'))
        ) {
          relayLabScreenFrame(frame);
        }
      } else if (msg.event === 'trainer:screen_laser') {
        const rawPos = msg.data?.pos;
        const modeVal = msg.data?.mode === 'cursor' || msg.data?.mode === 'spotlight' ? msg.data.mode : 'laser';
        const pos =
          rawPos && typeof rawPos.x === 'number' && typeof rawPos.y === 'number' &&
          Number.isFinite(rawPos.x) && Number.isFinite(rawPos.y)
            ? {
                x: Math.max(0, Math.min(100, rawPos.x)),
                y: Math.max(0, Math.min(100, rawPos.y)),
                mode: modeVal,
                clicking: Boolean(rawPos.clicking || msg.data?.clicking)
              }
            : null;
        broadcastLabEvent('lab:screen_laser', { pos }, 'student');
      } else if (msg.event === 'trainer:webrtc_announce') {
        const isActive = Boolean(msg.data?.active);
        activeWebrtcTrainerPeerId = isActive ? meta.peerId : null;
        broadcastLabEvent('webrtc:screen_available', { trainerPeerId: meta.peerId, active: isActive }, 'student');
      } else if (msg.event === 'webrtc:offer' || msg.event === 'webrtc:ice') {
        const targetPeer = String(msg.data?.targetPeerId || msg.data?.toPeerId || '').trim();
        if (targetPeer) {
          clients.forEach((c) => {
            if (c.peerId === targetPeer && c.ws.readyState === WebSocket.OPEN) {
              safeSend(c.ws, {
                event: msg.event,
                data: { ...msg.data, fromPeerId: meta.peerId },
                ts: Date.now()
              });
            }
          });
        }
      } else if (msg.event === 'lab:confusion_clear') {
        labConfusionMap.clear();
        broadcastConfusionState();
        broadcastLabEvent('lab:confusion_ack', { active: false }, 'student');
      } else if (msg.event === 'trainer:spotlight_student_start' && msg.data?.studentCode) {
        const targetCode = String(msg.data.studentCode).trim().toUpperCase();
        const targetName = String(msg.data.studentName || targetCode).trim().slice(0, 80);
        const deviceId = msg.data.deviceId ? String(msg.data.deviceId).trim() : undefined;
        const initialFrame = typeof msg.data.initialFrame === 'string' && msg.data.initialFrame.startsWith('data:image/')
          ? msg.data.initialFrame
          : '';
        studentSpotlightState = {
          active: true,
          studentCode: targetCode,
          studentName: targetName,
          deviceId,
          startedAt: Date.now(),
          latestFrame: initialFrame
        };
        broadcastStudentSpotlightState();
      } else if (msg.event === 'trainer:spotlight_student_frame' && typeof msg.data?.frame === 'string') {
        // Allows trainer hub to mirror an agent-captured student frame to all classmates in real time!
        if (studentSpotlightState.active && msg.data.frame.startsWith('data:image/')) {
          studentSpotlightState.latestFrame = msg.data.frame;
          const payloadStr = JSON.stringify({
            event: 'lab:student_spotlight_frame',
            data: {
              studentCode: studentSpotlightState.studentCode,
              studentName: studentSpotlightState.studentName,
              frame: msg.data.frame
            },
            ts: Date.now()
          });
          clients.forEach((c) => {
            if (c.role === 'student' && c.ws.readyState === WebSocket.OPEN) {
              try { c.ws.send(payloadStr); } catch {}
            }
          });
        }
      } else if (msg.event === 'trainer:spotlight_student_stop') {
        studentSpotlightState = {
          active: false,
          studentCode: '',
          studentName: '',
          startedAt: 0,
          latestFrame: ''
        };
        broadcastStudentSpotlightState();
      } else if (msg.event === 'whisper:start' && msg.data?.studentCode) {
        const targetCode = String(msg.data.studentCode).trim().toUpperCase();
        const trainerLabel = String(msg.data.trainerName || 'المدرب').trim().slice(0, 60);
        let matchedPeerId = '';
        clients.forEach((c) => {
          if (c.role === 'student' && c.studentCode === targetCode && c.ws.readyState === WebSocket.OPEN) {
            matchedPeerId = c.peerId;
            safeSend(c.ws, {
              event: 'whisper:incoming',
              data: { active: true, trainerPeerId: meta.peerId, trainerName: trainerLabel },
              ts: Date.now()
            });
          }
        });
        activeWhisperState = {
          active: Boolean(matchedPeerId),
          trainerPeerId: meta.peerId,
          trainerName: trainerLabel,
          targetStudentCode: targetCode,
          targetPeerId: matchedPeerId,
          startedAt: Date.now()
        };
        safeSend(ws, {
          event: 'whisper:target_ready',
          data: {
            studentCode: targetCode,
            targetPeerId: matchedPeerId,
            online: Boolean(matchedPeerId)
          },
          ts: Date.now()
        });
      } else if (msg.event === 'whisper:offer' || msg.event === 'whisper:ice') {
        const targetPeer = String(msg.data?.targetPeerId || msg.data?.toPeerId || activeWhisperState.targetPeerId || '').trim();
        if (targetPeer) {
          clients.forEach((c) => {
            if (c.peerId === targetPeer && c.role === 'student' && c.ws.readyState === WebSocket.OPEN) {
              safeSend(c.ws, {
                event: msg.event,
                data: { ...msg.data, fromPeerId: meta.peerId },
                ts: Date.now()
              });
            }
          });
        }
      } else if (msg.event === 'whisper:stop') {
        const prevTargetPeer = String(msg.data?.targetPeerId || msg.data?.toPeerId || activeWhisperState.targetPeerId || '').trim();
        const prevTargetCode = String(msg.data?.studentCode || activeWhisperState.targetStudentCode || '').trim().toUpperCase();
        clients.forEach((c) => {
          if (
            c.role === 'student' &&
            c.ws.readyState === WebSocket.OPEN &&
            ((prevTargetPeer && c.peerId === prevTargetPeer) || (prevTargetCode && c.studentCode === prevTargetCode))
          ) {
            safeSend(c.ws, {
              event: 'whisper:incoming',
              data: { active: false, trainerPeerId: meta.peerId },
              ts: Date.now()
            });
          }
        });
        activeWhisperState = {
          active: false,
          trainerPeerId: '',
          trainerName: '',
          targetStudentCode: '',
          targetPeerId: '',
          startedAt: 0
        };
      } else if (msg.event === 'trainer:portfolio_snapshot_request') {
        const requestId = String(msg.data?.requestId || `snap_${Date.now()}`);
        broadcastLabEvent('lab:portfolio_snapshot_request', { requestId, requestedAt: Date.now() }, 'student');
      } else if (
        msg.event === 'revision:open_wheel' ||
        msg.event === 'revision:spin_start' ||
        msg.event === 'revision:spin_pick' ||
        msg.event === 'revision:show_question' ||
        msg.event === 'revision:force_rescue' ||
        msg.event === 'revision:finish_round' ||
        msg.event === 'revision:set_options' ||
        msg.event === 'revision:read_question' ||
        msg.event === 'revision:close'
      ) {
        applyRevisionTrainerAction(msg.event, msg.data || {});
      } else if (msg.event === 'trainer:screen_stop') {
        setLabScreenState({
          isSharing: false,
          sourceType: null,
          title: '',
          slideIndex: undefined,
          totalSlides: undefined,
          groupId: undefined,
          groupName: undefined,
          courseId: undefined,
          courseName: undefined,
          gradeKey: undefined,
          allowStudentAnnotations: false,
          studyMode: false
        });
        broadcastLabEvent('lab:screen_laser', { pos: null }, 'student');
        if (activeWebrtcTrainerPeerId === meta.peerId) {
          activeWebrtcTrainerPeerId = null;
        }
        broadcastLabEvent('webrtc:screen_available', { trainerPeerId: meta.peerId, active: false }, 'student');
      } else if (msg.event === 'trainer:file_clear') {
        setLabPushedFile(null);
      } else if (msg.event === 'trainer:url_clear') {
        setLabActiveUrl(null);
      } else if (msg.event === 'trainer:slide_annotation') {
        const payload = msg.data;
        const msgStr = JSON.stringify({ event: 'lab:slide_annotation', data: payload, ts: Date.now() });
        clients.forEach(c => {
          if (c.role === 'student' && c.ws.readyState === WebSocket.OPEN && doesBroadcastTargetMatchStudent(currentScreenState, c)) {
            try { c.ws.send(msgStr); } catch {}
          }
        });
      } else if (msg.event === 'trainer:browse_control' && msg.data) {
        const d = msg.data;
        const monotonicTs = Math.max(Date.now(), (labBrowseControl.updatedAt || 0) + 1);
        labBrowseControl = {
          mode: d.mode === 'trainer' ? 'trainer' : 'student',
          currentPage: Math.max(1, Number(d.currentPage) || labBrowseControl.currentPage || 1),
          totalPages: Math.max(1, Number(d.totalPages) || labBrowseControl.totalPages || 1),
          scrollRatio: Math.max(0, Math.min(1, Number(d.scrollRatio) || 0)),
          zoom: Math.max(50, Math.min(250, Number(d.zoom) || labBrowseControl.zoom || 100)),
          updatedAt: monotonicTs
        };
        broadcastLabEvent('lab:browse_control', labBrowseControl);
      }
    });

    ws.on('close', () => {
      clients.delete(meta);
      if (activeWebrtcTrainerPeerId && meta.peerId === activeWebrtcTrainerPeerId) {
        activeWebrtcTrainerPeerId = null;
        broadcastLabEvent('webrtc:screen_available', { trainerPeerId: meta.peerId, active: false }, 'student');
      }
      if (activeWhisperState.active && (meta.peerId === activeWhisperState.trainerPeerId || meta.peerId === activeWhisperState.targetPeerId)) {
        const notifyPeer = meta.peerId === activeWhisperState.trainerPeerId ? activeWhisperState.targetPeerId : activeWhisperState.trainerPeerId;
        clients.forEach((c) => {
          if (c.peerId === notifyPeer && c.ws.readyState === WebSocket.OPEN) {
            safeSend(c.ws, { event: 'whisper:incoming', data: { active: false }, ts: Date.now() });
          }
        });
        activeWhisperState = { active: false, trainerPeerId: '', trainerName: '', targetStudentCode: '', targetPeerId: '', startedAt: 0 };
      }
      if (meta.agentDeviceId) {
        const key = meta.agentDeviceId.toUpperCase();
        const cur = labAgentSockets.get(key);
        if (cur && cur.ws === ws) {
          labAgentSockets.delete(key);
          broadcastLabEvent('lab:agent_ws_status', { deviceId: meta.agentDeviceId, online: false }, 'trainer');
        }
      }
      // Keep raised hands & screenshots alive across brief WS reconnects/tab updates
      if (meta.role === 'student' && meta.studentCode) {
        const departed = String(meta.studentCode).trim().toUpperCase();
        const stillOnline = Array.from(clients).some(
          (other) =>
            other.role === 'student' &&
            other.ws.readyState === WebSocket.OPEN &&
            String(other.studentCode || '').trim().toUpperCase() === departed
        );
        if (!stillOnline) {
          syncRevisionWheelWithCodes([departed]);
        }
      }
      broadcastLabStatsByBranch();
    });

    ws.on('error', () => {
      clients.delete(meta);
      if (meta.agentDeviceId) {
        const key = meta.agentDeviceId.toUpperCase();
        const cur = labAgentSockets.get(key);
        if (cur && cur.ws === ws) labAgentSockets.delete(key);
      }
    });
  });

  const heartbeat = setInterval(() => {
    clients.forEach(c => {
      if (c.ws.readyState !== WebSocket.OPEN || c.isAlive === false) {
        clients.delete(c);
        try { c.ws.terminate(); } catch {}
        if (c.role === 'student' && c.studentCode) {
          const departed = String(c.studentCode).trim().toUpperCase();
          const stillOnline = Array.from(clients).some(
            (other) =>
              other.role === 'student' &&
              other.ws.readyState === WebSocket.OPEN &&
              String(other.studentCode || '').trim().toUpperCase() === departed
          );
          if (!stillOnline) syncRevisionWheelWithCodes([departed]);
        }
        broadcastLabStatsByBranch();
        return;
      }
      c.isAlive = false;
      try {
        c.ws.ping();
      } catch {
        clients.delete(c);
        broadcastLabStatsByBranch();
      }
    });
  }, 20000);

  wss.on('close', () => clearInterval(heartbeat));

  console.log('[LabWS] Zero-quota real-time classroom + NagahHoot hub listening on /ws/lab');
  return wss;
}
