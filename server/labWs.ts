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

interface LabClientMeta {
  ws: WebSocket;
  role: 'trainer' | 'student';
  studentCode?: string;
  studentName?: string;
  branchId: string;
  authenticated: boolean;
  connectedAt: number;
  isAlive?: boolean;
}

export interface LabScreenState {
  isSharing: boolean;
  sourceType: 'screen' | 'powerpoint' | 'pdf' | 'browser' | null;
  title: string;
  trainerName: string;
  slideIndex?: number;
  totalSlides?: number;
  updatedAt: number;
}

export type NagahHootAssistLevel = 'training' | 'exam_open' | 'exam_strict';
export type NagahHootGameMode = 'accuracy' | 'balanced' | 'speed' | 'teams' | 'mastery' | 'trainer_paced';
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
}

export interface NagahHootQuestion {
  id: string;
  type: 'mcq' | 'true_false' | 'short_answer' | 'fill_blank' | 'matching' | 'ordering' | 'puzzle' | 'poll';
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
  timeLimit: number;
  pointsType: 'normal' | 'double' | 'no_points';
  useSpeed?: boolean;
  explanation: string;
  explanationAr?: string;
  explanationEn?: string;
  emojiOrTheme?: string;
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
  starsEarned?: number;
  isBot?: boolean;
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
  players: Record<string, NagahHootPlayer>;
  answeredThisQuestion: Record<string, number>;
  answerBreakdown: number[];
  cupStandings: GroupCupStanding[];
  activeGroupCupRank?: GroupCupStanding | null;
  matchRecorded: boolean;
  highlightedWordIndices: number[];
  answerKeyColor: string;
  laserPos: { x: number; y: number } | null;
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
  courseName?: string;
  groupId?: string;
  groupName?: string;
  recapId?: string;
  openImmediately?: boolean;
  timestamp: number;
}
let currentPushedFile: LabPushedFileEntry | null = null;
const pushedFilesHistory: LabPushedFileEntry[] = [];
let currentActiveUrl: {
  url: string;
  title?: string;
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
  return preview;
}

export function stopStudentScreenHttp(studentCode: string): boolean {
  const code = String(studentCode || '').trim().toUpperCase();
  if (!code) return false;
  const existed = labStudentScreens.delete(code);
  if (existed) {
    broadcastLabEvent('lab:student_screen_stop', { studentCode: code }, 'trainer');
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
  activeCeremony: any;
  labStatus: any;
}) | null = null;

let cupCatalogProvider: (() => { groups: any[]; courses: any[] }) | null = null;

let examProgressHandler: ((payload: any, clientMeta: { studentCode?: string; studentName?: string }) => void) | null = null;

export function registerLabStateProvider(provider: typeof stateProvider) {
  stateProvider = provider;
}

export function registerNagahHootCatalogProvider(provider: typeof cupCatalogProvider) {
  cupCatalogProvider = provider;
}

export function registerExamProgressHandler(handler: typeof examProgressHandler) {
  examProgressHandler = handler;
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
  phaseDurations: { readQuestion: 15, readOptions: 15, answer: 15, reveal: 15 },
  maxStarsPerMatch: DEFAULT_MAX_STARS_PER_MATCH,
  autoAdvance: false,
  defaultTimeLimit: 15,
  currentQuestionIndex: 0,
  questionEpoch: 0,
  timerSeconds: 15,
  questionStartedAt: 0,
  questions: [],
  players: {},
  answeredThisQuestion: {},
  answerBreakdown: [0, 0, 0, 0],
  cupStandings: [],
  activeGroupCupRank: null,
  matchRecorded: false,
  highlightedWordIndices: [],
  answerKeyColor: '#fde047',
  laserPos: null,
  stageStartedAt: 0,
  updatedAt: 0
};

let nhTimerInterval: ReturnType<typeof setInterval> | null = null;
let nhPhaseTimeout: ReturnType<typeof setTimeout> | null = null;
let nhAllAnsweredTimeout: ReturnType<typeof setTimeout> | null = null;
let nhBotTimeouts: ReturnType<typeof setTimeout>[] = [];
const prevPlayerAnswerSnapshots = new Map<
  string,
  { score: number; streak: number; correctCount: number; answeredCount: number; breakdownSlot: number }
>();

function touchNagahHootUpdatedAt() {
  nagahHootRoom.updatedAt = Math.max(Date.now(), (nagahHootRoom.updatedAt || 0) + 1);
}

function bumpQuestionEpoch(): number {
  nagahHootRoom.questionEpoch = (nagahHootRoom.questionEpoch || 0) + 1;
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
  if (!r.isActive) return { isActive: false };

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
      pointsType: currentQ.pointsType,
      useSpeed: currentQ.useSpeed,
      emojiOrTheme: currentQ.emojiOrTheme,
      correctIndex: role === 'trainer' || isRevealedOrBeyond ? currentQ.correctIndex : undefined,
      acceptedAnswers: role === 'trainer' || isRevealedOrBeyond ? currentQ.acceptedAnswers : undefined,
      pairs: role === 'trainer' || isRevealedOrBeyond ? currentQ.pairs : undefined,
      leftItems: Array.isArray(currentQ.pairs) ? currentQ.pairs.map((p) => p.left) : undefined,
      rightPool: Array.isArray(currentQ.pairs) ? rotateArr(currentQ.pairs.map((p) => p.right), currentQ.id) : undefined,
      orderItems: role === 'trainer' || isRevealedOrBeyond ? currentQ.orderItems : undefined,
      orderPool: Array.isArray(currentQ.orderItems) ? rotateArr([...currentQ.orderItems], currentQ.id) : undefined,
      explanation: role === 'trainer' || isRevealedOrBeyond || !hideExplanation ? currentQ.explanation : undefined,
      explanationAr: role === 'trainer' || isRevealedOrBeyond || !hideExplanation ? currentQ.explanationAr : undefined,
      explanationEn: role === 'trainer' || isRevealedOrBeyond || !hideExplanation ? currentQ.explanationEn : undefined
    };
  }

  const playersArray = Object.values(r.players).sort((a, b) => b.score - a.score);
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

  return {
    isActive: r.isActive,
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
    totalQuestions: r.questions.length,
    timerSeconds: r.timerSeconds,
    currentQuestion: safeQuestion,
    players: playersArray,
    teamStandings,
    responsesCount: Object.keys(r.answeredThisQuestion).length,
    answeredPlayerIds: Object.keys(r.answeredThisQuestion),
    answerBreakdown: role === 'trainer' || isRevealedOrBeyond ? r.answerBreakdown : [0, 0, 0, 0],
    cupStandings: r.stage === 'podium' ? r.cupStandings : undefined,
    activeGroupCupRank: r.stage === 'podium' ? r.activeGroupCupRank : undefined,
    highlightedWordIndices: r.highlightedWordIndices || [],
    answerKeyColor: r.answerKeyColor || '#fde047',
    laserPos: r.laserPos || null,
    updatedAt: r.updatedAt
  };
}

function broadcastNagahHootState() {
  const trainerPayload = JSON.stringify({ event: 'nagahhoot:state', data: sanitizeNagahHootState('trainer'), ts: Date.now() });
  const studentPayload = JSON.stringify({ event: 'nagahhoot:state', data: sanitizeNagahHootState('student'), ts: Date.now() });
  clients.forEach((c) => {
    if (c.ws.readyState !== WebSocket.OPEN) return;
    try {
      c.ws.send(c.role === 'trainer' ? trainerPayload : studentPayload);
    } catch {}
  });
}

function finalizeMatchCupStandingsIfNeeded() {
  const r = nagahHootRoom;
  if (!r.matchRecorded) {
    r.matchRecorded = true;
    const playersList = Object.values(r.players);
    const totalTeamPoints = playersList.reduce((acc, p) => acc + (Number(p.score) || 0), 0);
    const totalQ = Math.max(1, r.questions.length);
    const avgScorePct =
      playersList.length > 0
        ? Math.min(
            100,
            Math.round(
              (playersList.reduce((acc, p) => acc + ((p.correctCount || 0) / totalQ) * 100, 0) / playersList.length)
            )
          )
        : 0;
    const topPlayer = [...playersList].sort((a, b) => b.score - a.score)[0];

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

    recordNagahHootMatch({
      title: r.title || 'تحدي نجاح هوت المباشر',
      groupId: r.groupId || 'general',
      groupName: r.groupName || 'المجموعة النشطة',
      courseId: r.courseId,
      courseName: r.courseName || r.subject,
      grade: r.grade,
      track: r.track,
      questionsCount: r.questions.length,
      playersCount: playersList.length,
      totalTeamPoints,
      avgScorePct,
      topPlayerName: topPlayer?.realName || topPlayer?.nickname,
      topPlayerScore: topPlayer?.score || 0
    });
  }
  const { groups, courses } = getCatalogForCup();
  const standings = computeCenterGroupCupStandings(groups, courses);
  r.cupStandings = standings;
  r.activeGroupCupRank =
    standings.find((s) => s.groupId === r.groupId || (r.groupName && s.groupName === r.groupName)) ||
    standings[0] ||
    null;
}

function triggerRevealAnswerServer() {
  clearNagahHootTimers();
  if (!nagahHootRoom.isActive || nagahHootRoom.stage !== 'question') return;
  const epoch = bumpQuestionEpoch();
  nagahHootRoom.stage = 'reveal_answer';
  nagahHootRoom.timerSeconds = 0;
  nagahHootRoom.stageStartedAt = Date.now();
  touchNagahHootUpdatedAt();
  broadcastNagahHootState();

  if (nagahHootRoom.autoAdvance) {
    nhPhaseTimeout = setTimeout(() => {
      if (nagahHootRoom.isActive && nagahHootRoom.questionEpoch === epoch && nagahHootRoom.stage === 'reveal_answer') {
        advanceFromRevealOrLeaderboard();
      }
    }, 3800);
  }
}

function openAnswerPhaseServer(qIndex: number) {
  clearNagahHootTimers();
  const r = nagahHootRoom;
  const q = r.questions[qIndex];
  if (!q) return;
  const epoch = bumpQuestionEpoch();
  const limit = Number(r.phaseDurations?.answer) || Number(q.timeLimit) || r.defaultTimeLimit || 15;
  const nowTs = Date.now();
  r.currentQuestionIndex = qIndex;
  r.stage = 'question';
  r.timerSeconds = limit;
  r.activeStageDurationSec = undefined;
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
        questionIndex: qIndex,
        questionId: q.id,
        questionEpoch: epoch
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
      r.timerSeconds = Math.max(0, r.timerSeconds - 1);
      touchNagahHootUpdatedAt();
      if (r.timerSeconds <= 0) {
        triggerRevealAnswerServer();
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

function startReadOptionsPhaseServer(qIndex: number) {
  clearNagahHootTimers();
  const r = nagahHootRoom;
  const q = r.questions[qIndex];
  if (!q) return;
  const epoch = bumpQuestionEpoch();
  const readOptsSec = Math.max(3, Number(r.phaseDurations?.readOptions) || 15);
  const nowTs = Date.now();
  r.currentQuestionIndex = qIndex;
  r.stage = 'read_options';
  r.timerSeconds = readOptsSec;
  r.activeStageDurationSec = undefined;
  r.stageStartedAt = nowTs;
  touchNagahHootUpdatedAt();
  broadcastNagahHootState();

  if (r.gameMode !== 'trainer_paced') {
    nhTimerInterval = setInterval(() => {
      if (!r.isActive || r.questionEpoch !== epoch || r.stage !== 'read_options') {
        clearNagahHootTimers();
        return;
      }
      r.timerSeconds = Math.max(0, r.timerSeconds - 1);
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
    bumpQuestionEpoch();
    r.stage = 'podium';
    finalizeMatchCupStandingsIfNeeded();
    r.stageStartedAt = Date.now();
    touchNagahHootUpdatedAt();
    broadcastNagahHootState();
    return;
  }

  r.currentQuestionIndex = qIndex;
  r.answeredThisQuestion = {};
  r.answerBreakdown = [0, 0, 0, 0];
  prevPlayerAnswerSnapshots.clear();
  r.highlightedWordIndices = [];
  r.laserPos = null;
  Object.values(r.players).forEach((p) => {
    p.lastAnswerIndex = undefined;
    p.lastEarnedPoints = undefined;
    p.lastAnswerCorrect = undefined;
  });

  if (!r.phasedModeEnabled) {
    openAnswerPhaseServer(qIndex);
    return;
  }

  const epoch = bumpQuestionEpoch();
  const readQSec = Math.max(3, Number(r.phaseDurations?.readQuestion) || 15);
  const nowTs = Date.now();
  r.stage = 'read_question';
  r.timerSeconds = readQSec;
  r.activeStageDurationSec = undefined;
  r.stageStartedAt = nowTs;
  touchNagahHootUpdatedAt();
  broadcastNagahHootState();

  if (r.gameMode !== 'trainer_paced') {
    nhTimerInterval = setInterval(() => {
      if (!r.isActive || r.questionEpoch !== epoch || r.stage !== 'read_question') {
        clearNagahHootTimers();
        return;
      }
      r.timerSeconds = Math.max(0, r.timerSeconds - 1);
      touchNagahHootUpdatedAt();
      if (r.timerSeconds <= 0) {
        startReadOptionsPhaseServer(qIndex);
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

function advanceFromRevealOrLeaderboard() {
  clearNagahHootTimers();
  const r = nagahHootRoom;
  if (!r.isActive) return;

  if (r.stage === 'read_question') {
    startReadOptionsPhaseServer(r.currentQuestionIndex);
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
      r.stage = 'podium';
      finalizeMatchCupStandingsIfNeeded();
      r.stageStartedAt = Date.now();
      r.updatedAt = Date.now();
      broadcastNagahHootState();
    } else {
      r.stage = 'leaderboard';
      r.stageStartedAt = Date.now();
      r.updatedAt = Date.now();
      broadcastNagahHootState();
      if (r.autoAdvance) {
        nhPhaseTimeout = setTimeout(() => {
          advanceFromRevealOrLeaderboard();
        }, 3200);
      }
    }
  } else if (r.stage === 'leaderboard') {
    if (r.currentQuestionIndex < r.questions.length - 1) {
      startQuestionServer(r.currentQuestionIndex + 1);
    } else {
      r.stage = 'podium';
      finalizeMatchCupStandingsIfNeeded();
      r.stageStartedAt = Date.now();
      r.updatedAt = Date.now();
      broadcastNagahHootState();
    }
  }
}

function applyPlayerAnswerServer(
  playerKey: string,
  payload: {
    optionIndex?: number;
    textAnswer?: string;
    pairs?: Record<string, string>;
    order?: string[];
    questionIndex?: number;
    questionId?: string;
    questionEpoch?: number;
  }
) {
  const r = nagahHootRoom;
  // STRICT LOCK: reject any answer before Go signal (read_question / read_options) or after close!
  if (!r.isActive || r.stage !== 'question') return false;
  const player = r.players[playerKey];
  if (!player) return false;

  const q = r.questions[r.currentQuestionIndex];
  if (!q) return false;

  // Reject delayed/stale packets from a previous question or phase so answers NEVER collide across questions
  if (typeof payload.questionIndex === 'number' && Number.isFinite(payload.questionIndex) && payload.questionIndex !== r.currentQuestionIndex) {
    return false;
  }
  if (payload.questionId && q.id && String(payload.questionId) !== String(q.id)) {
    return false;
  }
  if (typeof payload.questionEpoch === 'number' && Number.isFinite(payload.questionEpoch) && payload.questionEpoch !== (r.questionEpoch || 0)) {
    return false;
  }

  // Allow student to freely change their answer before the question closes (clean rollback without double-counting)
  const existingSnap = prevPlayerAnswerSnapshots.get(playerKey);
  if (existingSnap) {
    player.score = existingSnap.score;
    player.streak = existingSnap.streak;
    player.correctCount = existingSnap.correctCount;
    player.answeredCount = existingSnap.answeredCount;
    r.answerBreakdown[existingSnap.breakdownSlot] = Math.max(
      0,
      (r.answerBreakdown[existingSnap.breakdownSlot] || 0) - 1
    );
  }

  const baseScore = player.score;
  const baseStreak = player.streak;
  const baseCorrect = player.correctCount;
  const baseAnswered = player.answeredCount;

  let isCorrect = false;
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
    r.answerBreakdown[breakdownSlot] = (r.answerBreakdown[breakdownSlot] || 0) + 1;
  } else if (q.type === 'matching' && Array.isArray(q.pairs) && q.pairs.length > 0) {
    const graded = gradeMatchingPairs(payload.pairs || {}, q.pairs, true);
    scoreRatio = graded.scoreRatio;
    isCorrect = graded.scoreRatio >= 0.5;
    recordedIndex = isCorrect ? 0 : 1;
    breakdownSlot = recordedIndex;
    r.answerBreakdown[breakdownSlot] = (r.answerBreakdown[breakdownSlot] || 0) + 1;
  } else if (q.type === 'ordering' && Array.isArray(q.orderItems) && q.orderItems.length > 0) {
    const submitted = Array.isArray(payload.order) ? payload.order : [];
    const total = q.orderItems.length;
    let exactPos = 0;
    for (let i = 0; i < total; i++) {
      if (normalizeAnswerText(submitted[i] || '') === normalizeAnswerText(q.orderItems[i] || '')) {
        exactPos++;
      }
    }
    scoreRatio = total > 0 ? exactPos / total : 0;
    isCorrect = exactPos === total;
    recordedIndex = isCorrect ? 0 : 1;
    breakdownSlot = recordedIndex;
    r.answerBreakdown[breakdownSlot] = (r.answerBreakdown[breakdownSlot] || 0) + 1;
  } else {
    const cleanIdx = Math.max(0, Math.min(Number(payload.optionIndex) || 0, Math.max(1, q.options.length) - 1));
    recordedIndex = cleanIdx;
    breakdownSlot = cleanIdx % 4;
    r.answerBreakdown[breakdownSlot] = (r.answerBreakdown[breakdownSlot] || 0) + 1;
    isCorrect = cleanIdx === Number(q.correctIndex);
    scoreRatio = isCorrect ? 1 : 0;
  }

  prevPlayerAnswerSnapshots.set(playerKey, {
    score: baseScore,
    streak: baseStreak,
    correctCount: baseCorrect,
    answeredCount: baseAnswered,
    breakdownSlot
  });
  r.answeredThisQuestion[playerKey] = recordedIndex;

  const limit = Math.max(5, Number(r.phaseDurations?.answer) || Number(q.timeLimit) || r.defaultTimeLimit || 15);
  const elapsedSec = Math.min(limit, Math.max(0, (Date.now() - r.questionStartedAt) / 1000));
  const speedRatio = Math.max(0, 1 - elapsedSec / limit);
  const mult = q.pointsType === 'double' ? 2 : q.pointsType === 'no_points' ? 0 : 1;

  let earned = 0;
  if (scoreRatio > 0) {
    if (isCorrect) {
      player.streak += 1;
      player.correctCount += 1;
    } else {
      player.streak = 0;
    }
    const streakBonus = Math.min(400, Math.max(0, player.streak - 1) * 100);
    if (q.useSpeed === false) {
      // Per-question accuracy-only mode: no speed penalty
      earned = Math.round(1000 * scoreRatio * mult);
    } else if (q.useSpeed === true) {
      // Per-question speed mode: counted strictly from Go signal
      earned = Math.round((600 + 400 * speedRatio + streakBonus) * scoreRatio * mult);
    } else if (r.gameMode === 'accuracy') {
      earned = Math.round(1000 * scoreRatio * mult);
    } else if (r.gameMode === 'balanced' || r.gameMode === 'teams' || r.gameMode === 'trainer_paced') {
      earned = Math.round((800 + 200 * speedRatio) * scoreRatio * mult);
    } else if (r.gameMode === 'mastery') {
      earned = Math.round((750 + Math.min(500, Math.max(0, player.streak - 1) * 125)) * scoreRatio * mult);
    } else {
      // 'speed' — counted strictly from Go signal after reading phases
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
  r.updatedAt = Math.max(Date.now(), (r.updatedAt || 0) + 1);

  const totalPlayers = Object.keys(r.players).length;
  const answeredCount = Object.keys(r.answeredThisQuestion).length;
  broadcastNagahHootState();
  if (totalPlayers > 0 && answeredCount >= totalPlayers) {
    // Auto-reveal quickly (~1.8s grace) when ALL players have answered so students can still fix a mis-tap
    if (nhAllAnsweredTimeout) clearTimeout(nhAllAnsweredTimeout);
    const activeQIdx = r.currentQuestionIndex;
    const activeRoomId = r.roomId;
    const activeEpoch = r.questionEpoch || 0;
    nhAllAnsweredTimeout = setTimeout(() => {
      if (
        nagahHootRoom.isActive &&
        nagahHootRoom.roomId === activeRoomId &&
        nagahHootRoom.stage === 'question' &&
        nagahHootRoom.currentQuestionIndex === activeQIdx &&
        (nagahHootRoom.questionEpoch || 0) === activeEpoch
      ) {
        triggerRevealAnswerServer();
      }
    }, 1800);
  }
  return true;
}

export function syncNagahHootClockIfNeeded(nowMs = Date.now()): boolean {
  const r = nagahHootRoom;
  if (!r.isActive || r.gameMode === 'trainer_paced') return false;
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
          if (!r.phasedModeEnabled) {
            const ansSec = Math.max(5, Number(r.phaseDurations?.answer) || Number(q.timeLimit) || r.defaultTimeLimit || 15);
            r.stage = 'question';
            r.timerSeconds = ansSec;
            r.questionStartedAt = startMs + 2000;
            r.stageStartedAt = startMs + 2000;
          } else {
            const readQSec = Math.max(3, Number(r.phaseDurations?.readQuestion) || 15);
            r.stage = 'read_question';
            r.timerSeconds = readQSec;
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
      const durSec = Math.max(3, Number(r.activeStageDurationSec) || Number(r.phaseDurations?.readQuestion) || 15);
      const durMs = durSec * 1000;
      if (elapsedMs >= durMs) {
        const readOptsSec = Math.max(3, Number(r.phaseDurations?.readOptions) || 15);
        r.stage = 'read_options';
        r.timerSeconds = readOptsSec;
        r.stageStartedAt = startMs + durMs;
        r.updatedAt = r.stageStartedAt;
        mutated = true;
        continue;
      }
      const nextTimer = Math.max(1, Math.ceil((durMs - elapsedMs) / 1000));
      if (nextTimer !== r.timerSeconds) r.timerSeconds = nextTimer;
      break;
    }

    if (r.stage === 'read_options') {
      const durSec = Math.max(3, Number(r.activeStageDurationSec) || Number(r.phaseDurations?.readOptions) || 15);
      const durMs = durSec * 1000;
      if (elapsedMs >= durMs) {
        const q = r.questions[r.currentQuestionIndex];
        const ansSec = Math.max(5, Number(r.phaseDurations?.answer) || Number(q?.timeLimit) || r.defaultTimeLimit || 15);
        r.stage = 'question';
        r.timerSeconds = ansSec;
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
      const durSec = Math.max(3, Number(r.activeStageDurationSec) || Number(r.phaseDurations?.answer) || Number(q?.timeLimit) || r.defaultTimeLimit || 15);
      const durMs = durSec * 1000;
      if (elapsedMs >= durMs) {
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
      if (elapsedMs >= 3800) {
        if (r.currentQuestionIndex >= r.questions.length - 1) {
          r.stage = 'podium';
          finalizeMatchCupStandingsIfNeeded();
        } else {
          r.stage = 'leaderboard';
        }
        r.stageStartedAt = startMs + 3800;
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
          r.highlightedWordIndices = [];
          r.laserPos = null;
          Object.values(r.players).forEach((p) => {
            p.lastAnswerIndex = undefined;
            p.lastEarnedPoints = undefined;
            p.lastAnswerCorrect = undefined;
          });
          if (!r.phasedModeEnabled) {
            const ansSec = Math.max(5, Number(r.phaseDurations?.answer) || Number(nextQ.timeLimit) || r.defaultTimeLimit || 15);
            r.stage = 'question';
            r.timerSeconds = ansSec;
            r.questionStartedAt = nextStart;
            r.stageStartedAt = nextStart;
          } else {
            const readQSec = Math.max(3, Number(r.phaseDurations?.readQuestion) || 15);
            r.stage = 'read_question';
            r.timerSeconds = readQSec;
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
    return r.updatedAt ? { isActive: false, roomId: r.roomId || '', updatedAt: r.updatedAt } : null;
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
    timerSeconds: r.timerSeconds,
    questionStartedAt: r.questionStartedAt,
    stageStartedAt: r.stageStartedAt,
    questions: (r.questions || []).slice(0, 60),
    players: r.players || {},
    answeredThisQuestion: r.answeredThisQuestion || {},
    answerBreakdown: Array.isArray(r.answerBreakdown) ? r.answerBreakdown : [0, 0, 0, 0],
    highlightedWordIndices: Array.isArray(r.highlightedWordIndices) ? r.highlightedWordIndices : [],
    answerKeyColor: r.answerKeyColor || '#fde047',
    laserPos: r.laserPos || null,
    matchRecorded: Boolean(r.matchRecorded),
    updatedAt: r.updatedAt || Date.now()
  };
}

export function importNagahHootSnapshot(snap: any): boolean {
  if (!snap || typeof snap !== 'object') return false;
  const remoteUpdated = Number(snap.updatedAt || 0);
  const localUpdated = Number(nagahHootRoom.updatedAt || 0);
  if (remoteUpdated < localUpdated) return false;
  if (
    remoteUpdated === localUpdated &&
    snap.roomId === nagahHootRoom.roomId &&
    snap.stage === nagahHootRoom.stage &&
    Number(snap.currentQuestionIndex || 0) === Number(nagahHootRoom.currentQuestionIndex || 0)
  ) {
    return false;
  }

  if (!snap.isActive) {
    if (nagahHootRoom.isActive || remoteUpdated > localUpdated) {
      const wasActive = nagahHootRoom.isActive;
      clearNagahHootTimers();
      nagahHootRoom.isActive = false;
      nagahHootRoom.stage = 'lobby';
      nagahHootRoom.roomId = '';
      nagahHootRoom.players = {};
      nagahHootRoom.answeredThisQuestion = {};
      nagahHootRoom.answerBreakdown = [0, 0, 0, 0];
      nagahHootRoom.stageStartedAt = 0;
      nagahHootRoom.updatedAt = remoteUpdated || Date.now();
      if (wasActive) {
        broadcastNagahHootState();
      }
      return true;
    }
    return false;
  }

  // Merge players if same active roomId & question index so concurrent serverless joins don't drop players
  const sameRoom = snap.roomId && snap.roomId === nagahHootRoom.roomId;
  const mergedPlayers: Record<string, NagahHootPlayer> = { ...(snap.players || {}) };
  if (sameRoom) {
    for (const [k, lp] of Object.entries(nagahHootRoom.players || {})) {
      if (!mergedPlayers[k]) {
        mergedPlayers[k] = lp;
      } else if ((lp.answeredCount || 0) > (mergedPlayers[k].answeredCount || 0)) {
        mergedPlayers[k] = lp;
      }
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
    phaseDurations: snap.phaseDurations || { readQuestion: 15, readOptions: 15, answer: 15, reveal: 15 },
    maxStarsPerMatch: Number(snap.maxStarsPerMatch || DEFAULT_MAX_STARS_PER_MATCH),
    autoAdvance: Boolean(snap.autoAdvance),
    defaultTimeLimit: Number(snap.defaultTimeLimit) || 20,
    currentQuestionIndex: Number(snap.currentQuestionIndex) || 0,
    timerSeconds: Number(snap.timerSeconds) || 0,
    questionStartedAt: Number(snap.questionStartedAt) || 0,
    stageStartedAt: Number(snap.stageStartedAt) || Number(snap.questionStartedAt) || remoteUpdated,
    questions: Array.isArray(snap.questions) ? snap.questions : [],
    players: mergedPlayers,
    answeredThisQuestion:
      sameRoom && Number(snap.currentQuestionIndex || 0) === nagahHootRoom.currentQuestionIndex
        ? { ...(nagahHootRoom.answeredThisQuestion || {}), ...(snap.answeredThisQuestion || {}) }
        : (snap.answeredThisQuestion || {}),
    answerBreakdown: Array.isArray(snap.answerBreakdown) ? snap.answerBreakdown : [0, 0, 0, 0],
    highlightedWordIndices: Array.isArray(snap.highlightedWordIndices) ? snap.highlightedWordIndices : [],
    answerKeyColor: snap.answerKeyColor || '#fde047',
    laserPos: snap.laserPos || null,
    matchRecorded: Boolean(snap.matchRecorded),
    updatedAt: remoteUpdated
  };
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
  const rawId = String(d.traineeId || d.playerId || rawCode || `player-${fallbackMeta?.connectedAt || Date.now()}`).trim();
  const playerKey = rawCode || rawId;
  if (!playerKey) return null;

  const existing = nagahHootRoom.players[playerKey];
  nagahHootRoom.players[playerKey] = {
    id: playerKey,
    nickname: String(d.nickname || d.realName || fallbackMeta?.studentName || 'بطل النجاح').trim().slice(0, 36),
    avatar: String(d.avatar || existing?.avatar || '🚀').slice(0, 10),
    hat: d.hat !== undefined ? String(d.hat || '').slice(0, 10) : (existing?.hat || ''),
    useRealPhoto: d.useRealPhoto !== undefined ? Boolean(d.useRealPhoto) : Boolean(existing?.useRealPhoto),
    realName: d.realName ? String(d.realName).slice(0, 60) : existing?.realName,
    realPhotoUrl: d.realPhotoUrl && /^(https?:\/\/|\/|data:image\/)/i.test(String(d.realPhotoUrl))
      ? String(d.realPhotoUrl)
      : existing?.realPhotoUrl,
    traineeId: d.traineeId ? String(d.traineeId) : existing?.traineeId,
    traineeCode: rawCode || existing?.traineeCode,
    groupId: d.groupId ? String(d.groupId) : existing?.groupId,
    groupName: d.groupName ? String(d.groupName) : existing?.groupName,
    score: existing ? existing.score : 0,
    streak: existing ? existing.streak : 0,
    correctCount: existing ? existing.correctCount : 0,
    answeredCount: existing ? existing.answeredCount : 0,
    lastAnswerIndex: existing?.lastAnswerIndex,
    lastEarnedPoints: existing?.lastEarnedPoints,
    lastAnswerCorrect: existing?.lastAnswerCorrect,
    isBot: false
  };
  touchNagahHootUpdatedAt();
  broadcastNagahHootState();
  return { playerKey, state: sanitizeNagahHootState('student') };
}

export function handleNagahHootPlayerAnswer(
  playerKeyRaw: string,
  payload: {
    optionIndex?: number;
    textAnswer?: string;
    pairs?: Record<string, string>;
    order?: string[];
    questionIndex?: number;
    questionId?: string;
    questionEpoch?: number;
  }
) {
  const cleanKey = String(playerKeyRaw || '').trim();
  if (!cleanKey) return false;
  const resolvedKey = nagahHootRoom.players[cleanKey]
    ? cleanKey
    : nagahHootRoom.players[cleanKey.toUpperCase()]
    ? cleanKey.toUpperCase()
    : cleanKey.toUpperCase();
  return applyPlayerAnswerServer(resolvedKey, payload);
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
          timeLimit: Number(q.timeLimit) || Number(d.defaultTimeLimit) || 20,
          pointsType: q.pointsType || 'normal',
          useSpeed: typeof q.useSpeed === 'boolean' ? q.useSpeed : undefined,
          explanation: String(q.explanation || ''),
          explanationAr: q.explanationAr,
          explanationEn: q.explanationEn,
          emojiOrTheme: q.emojiOrTheme
        }))
      : [];

    const resetScores = Boolean(d.resetPlayers);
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
      const onlineStudents = getLabConnectedStudents(targetBranch);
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
      gameMode: ['accuracy', 'balanced', 'speed', 'teams', 'mastery', 'trainer_paced'].includes(d.gameMode)
        ? d.gameMode
        : nagahHootRoom.gameMode || 'balanced',
      phasedModeEnabled: typeof d.phasedModeEnabled === 'boolean'
        ? d.phasedModeEnabled
        : nagahHootRoom.phasedModeEnabled ?? true,
      phaseDurations: d.phaseDurations
        ? {
            readQuestion: Math.max(3, Math.min(60, Number(d.phaseDurations.readQuestion) || 15)),
            readOptions: Math.max(3, Math.min(60, Number(d.phaseDurations.readOptions) || 15)),
            answer: Math.max(5, Math.min(120, Number(d.phaseDurations.answer) || 15)),
            reveal: Math.max(3, Math.min(60, Number(d.phaseDurations.reveal) || 15))
          }
        : nagahHootRoom.phaseDurations || { readQuestion: 15, readOptions: 15, answer: 15, reveal: 15 },
      maxStarsPerMatch: nagahHootRoom.maxStarsPerMatch || DEFAULT_MAX_STARS_PER_MATCH,
      autoAdvance: Boolean(d.autoAdvance),
      defaultTimeLimit: Number(d.phaseDurations?.answer) || Number(d.defaultTimeLimit) || 20,
      currentQuestionIndex: 0,
      timerSeconds: Number(d.phaseDurations?.answer) || Number(d.defaultTimeLimit) || 20,
      questionStartedAt: 0,
      questions: incomingQuestions,
      players: preservedPlayers,
      answeredThisQuestion: {},
      answerBreakdown: [0, 0, 0, 0],
      cupStandings: [],
      activeGroupCupRank: null,
      highlightedWordIndices: [],
      answerKeyColor: nagahHootRoom.answerKeyColor || '#fde047',
      laserPos: null,
      matchRecorded: false,
      stageStartedAt: Date.now(),
      updatedAt: Date.now()
    };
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
      timeLimit: Number(q.timeLimit) || nagahHootRoom.defaultTimeLimit || 20,
      pointsType: q.pointsType || 'normal',
      explanation: String(q.explanation || ''),
      explanationAr: q.explanationAr,
      explanationEn: q.explanationEn,
      emojiOrTheme: q.emojiOrTheme
    }));
    nagahHootRoom.updatedAt = Date.now();
    broadcastNagahHootState();
    return true;
  }

  if (event === 'nagahhoot:start') {
    if (!nagahHootRoom.isActive || nagahHootRoom.questions.length === 0) return false;
    clearNagahHootTimers();
    Object.values(nagahHootRoom.players).forEach((p) => {
      p.score = 0;
      p.streak = 0;
      p.correctCount = 0;
      p.answeredCount = 0;
      p.lastAnswerIndex = undefined;
      p.lastEarnedPoints = undefined;
      p.lastAnswerCorrect = undefined;
    });
    nagahHootRoom.matchRecorded = false;
    nagahHootRoom.currentQuestionIndex = 0;
    nagahHootRoom.stage = 'get_ready';
    nagahHootRoom.stageStartedAt = Date.now();
    nagahHootRoom.updatedAt = Date.now();
    broadcastNagahHootState();

    nhPhaseTimeout = setTimeout(() => {
      startQuestionServer(0);
    }, 2000);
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
      nagahHootRoom.stage = 'reveal_answer';
      nagahHootRoom.timerSeconds = 0;
      nagahHootRoom.stageStartedAt = Date.now();
      nagahHootRoom.updatedAt = Date.now();
      broadcastNagahHootState();
      return true;
    }
    if (nagahHootRoom.stage === 'podium') {
      const lastIdx = Math.max(0, nagahHootRoom.questions.length - 1);
      nagahHootRoom.currentQuestionIndex = lastIdx;
      nagahHootRoom.stage = 'reveal_answer';
      nagahHootRoom.timerSeconds = 0;
      nagahHootRoom.stageStartedAt = Date.now();
      nagahHootRoom.updatedAt = Date.now();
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
    nagahHootRoom.updatedAt = Date.now();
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
      nagahHootRoom.updatedAt = Date.now();
      broadcastNagahHootState();
    }
    return true;
  }

  if (event === 'nagahhoot:set_auto_advance') {
    nagahHootRoom.autoAdvance = Boolean(data?.autoAdvance);
    nagahHootRoom.updatedAt = Date.now();
    broadcastNagahHootState();
    return true;
  }

  if (event === 'nagahhoot:set_game_mode' && data?.gameMode) {
    if (['accuracy', 'balanced', 'speed', 'teams', 'mastery', 'trainer_paced'].includes(data.gameMode)) {
      nagahHootRoom.gameMode = data.gameMode;
      if (typeof data?.phasedModeEnabled === 'boolean') {
        nagahHootRoom.phasedModeEnabled = data.phasedModeEnabled;
      }
      nagahHootRoom.updatedAt = Date.now();
      broadcastNagahHootState();
    }
    return true;
  }

  if (event === 'nagahhoot:set_phase_durations' && data?.phaseDurations) {
    const pd = data.phaseDurations;
    const nextAnswer = Math.max(5, Math.min(180, Number(pd.answer) || 15));
    nagahHootRoom.phaseDurations = {
      readQuestion: Math.max(3, Math.min(60, Number(pd.readQuestion) || 15)),
      readOptions: Math.max(3, Math.min(60, Number(pd.readOptions) || 15)),
      answer: nextAnswer,
      reveal: Math.max(3, Math.min(60, Number(pd.reveal) || 15))
    };
    nagahHootRoom.defaultTimeLimit = nextAnswer;
    nagahHootRoom.updatedAt = Date.now();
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
    nagahHootRoom.updatedAt = Date.now();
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
    nagahHootRoom.updatedAt = Date.now();
    broadcastNagahHootState();
    return true;
  }

  if (event === 'nagahhoot:close') {
    clearNagahHootTimers();
    prevPlayerAnswerSnapshots.clear();
    nagahHootRoom.isActive = false;
    nagahHootRoom.stage = 'lobby';
    nagahHootRoom.roomId = '';
    nagahHootRoom.players = {};
    nagahHootRoom.answeredThisQuestion = {};
    nagahHootRoom.answerBreakdown = [0, 0, 0, 0];
    nagahHootRoom.laserPos = null;
    nagahHootRoom.highlightedWordIndices = [];
    nagahHootRoom.stageStartedAt = 0;
    nagahHootRoom.updatedAt = Math.max(Date.now(), (nagahHootRoom.updatedAt || 0) + 1);
    broadcastNagahHootState();
    return true;
  }

  return false;
}

function safeSend(ws: WebSocket, payload: Record<string, any>) {
  if (ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {}
  }
}

export function getLabConnectedStudents(branchId?: string) {
  const byKey = new Map<string, { studentCode: string; studentName: string; branchId: string; connectedAt: number }>();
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
      byKey.set(code, {
        studentCode: code,
        studentName: c.studentName || code,
        branchId: clientBranch,
        connectedAt: c.connectedAt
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
  broadcastLabStatsByBranch();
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

export function getLabCurrentActiveUrl() {
  return currentActiveUrl;
}

export function broadcastLabEvent(event: string, data: any, targetRole?: 'trainer' | 'student') {
  const msg = JSON.stringify({ event, data, ts: Date.now() });
  clients.forEach(c => {
    if (targetRole && c.role !== targetRole) return;
    if (c.ws.readyState === WebSocket.OPEN) {
      try {
        c.ws.send(msg);
      } catch {}
    }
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
    safeSend(c.ws, {
      event: 'lab:question',
      data: c.role === 'trainer' ? rawQuestion : maskedForStudents,
      ts: Date.now()
    });
  });
}

export function setLabPushedFile(file: LabPushedFileEntry | null) {
  currentPushedFile = file;
  if (file && file.id) {
    const existingIdx = pushedFilesHistory.findIndex((f) => f.id === file.id);
    if (existingIdx !== -1) pushedFilesHistory.splice(existingIdx, 1);
    const { fileBase64: _b64, ...lightCopy } = file;
    pushedFilesHistory.unshift(lightCopy);
    if (pushedFilesHistory.length > 15) pushedFilesHistory.length = 15;
  }
  broadcastLabEvent('lab:file_push', file);
}

export function setLabPushedFileSilent(file: LabPushedFileEntry | null) {
  currentPushedFile = file;
  if (file && file.id) {
    const existingIdx = pushedFilesHistory.findIndex((f) => f.id === file.id);
    if (existingIdx !== -1) pushedFilesHistory.splice(existingIdx, 1);
    const { fileBase64: _b64, ...lightCopy } = file;
    pushedFilesHistory.unshift(lightCopy);
    if (pushedFilesHistory.length > 15) pushedFilesHistory.length = 15;
  }
}

export function setLabActiveUrl(link: typeof currentActiveUrl) {
  currentActiveUrl = link;
  broadcastLabEvent('lab:url_open', link);
}

export function setLabActiveUrlSilent(link: typeof currentActiveUrl) {
  currentActiveUrl = link;
}

export function setLabScreenState(state: Partial<LabScreenState>) {
  currentScreenState = {
    ...currentScreenState,
    ...state,
    updatedAt: Date.now()
  };
  if (!currentScreenState.isSharing) {
    latestScreenFrame = '';
  }
  broadcastLabEvent('lab:screen_state', currentScreenState);
}

export function setLabScreenStateSilent(state: Partial<LabScreenState>) {
  currentScreenState = {
    ...currentScreenState,
    ...state,
    updatedAt: state.updatedAt || Date.now()
  };
  if (!currentScreenState.isSharing) {
    latestScreenFrame = '';
  }
}

export function setLabLatestScreenFrameSilent(frameDataUrl: string) {
  latestScreenFrame = frameDataUrl || '';
}

export function getLabBrowseControl() {
  return labBrowseControl;
}

export function setLabBrowseControl(next: Partial<typeof labBrowseControl>) {
  labBrowseControl = {
    mode: next.mode === 'trainer' ? 'trainer' : 'student',
    currentPage: Math.max(1, Number(next.currentPage) || labBrowseControl.currentPage || 1),
    totalPages: Math.max(1, Number(next.totalPages) || labBrowseControl.totalPages || 1),
    scrollRatio: Math.max(0, Math.min(1, Number(next.scrollRatio) || 0)),
    zoom: Math.max(50, Math.min(250, Number(next.zoom) || labBrowseControl.zoom || 100)),
    updatedAt: next.updatedAt || Date.now()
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
  latestScreenFrame = frameDataUrl;
  const msg = JSON.stringify({ event: 'lab:screen_frame', data: { frame: frameDataUrl }, ts: Date.now() });
  clients.forEach(c => {
    if (c.role === 'student' && c.ws.readyState === WebSocket.OPEN) {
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

    const verified = token ? verifySessionToken(token) : null;
    const isTrainerAuth = Boolean(
      verified && (STAFF_ROLES.includes(verified.role) || verified.role === 'trainer')
    );

    const meta: LabClientMeta = {
      ws,
      role: requestedRole === 'trainer' && isTrainerAuth ? 'trainer' : 'student',
      studentCode: studentCode || undefined,
      studentName: studentName || undefined,
      branchId,
      authenticated: isTrainerAuth,
      connectedAt: Date.now(),
      isAlive: true
    };

    clients.add(meta);
    ws.on('pong', () => {
      meta.isAlive = true;
    });

    const snapshot = stateProvider?.() || {
      quickQuestion: null,
      externalActivity: null,
      activeCeremony: null,
      labStatus: { isOpen: true }
    };
    const safeQuestion =
      snapshot.quickQuestion && meta.role !== 'trainer' && !snapshot.quickQuestion.revealed
        ? {
            ...snapshot.quickQuestion,
            correctAnswer: undefined,
            correctAnswers: undefined,
            answers: Object.fromEntries(
              Object.entries(snapshot.quickQuestion.answers || {}).map(([k, v]: [string, any]) => [
                k,
                { ...v, isCorrect: undefined }
              ])
            )
          }
        : snapshot.quickQuestion;

    safeSend(ws, {
      event: 'lab:init',
      data: {
        role: meta.role,
        screenState: currentScreenState,
        latestFrame: currentScreenState.isSharing ? latestScreenFrame : '',
        pushedFile: currentPushedFile,
        pushedFilesList: getLabPushedFilesHistory(),
        activeUrl: currentActiveUrl,
        quickQuestion: safeQuestion,
        externalActivity: snapshot.externalActivity,
        activeCeremony: snapshot.activeCeremony,
        labStatus: snapshot.labStatus,
        nagahhootState: sanitizeNagahHootState(meta.role),
        browseControl: labBrowseControl,
        stats: getLabWsStats(meta.branchId),
        ...(meta.role === 'trainer'
          ? {
              raisedHands: getLabRaisedHands(),
              labMessages: labEphemeralMessages.slice(-40),
              studentScreens: getLabStudentScreens()
            }
          : {
              handRaised: meta.studentCode ? labRaisedHands.has(meta.studentCode) : false,
              labMessages: meta.studentCode ? getLabEphemeralMessages(meta.studentCode) : [],
              screenShareRequestedBy: meta.studentCode ? (getPendingScreenRequest(meta.studentCode)?.trainerName || null) : null
            })
      },
      ts: Date.now()
    });

    broadcastLabStatsByBranch();

    ws.on('message', (raw) => {
      let msg: any = null;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (!msg || typeof msg.event !== 'string') return;

      if (msg.event === 'ping') {
        safeSend(ws, { event: 'pong', ts: Date.now() });
        return;
      }

      if (msg.event === 'student:identify') {
        const nextCode = String(msg.data?.studentCode || '').trim().toUpperCase();
        const nextName = String(msg.data?.studentName || '').trim();
        const nextBranch = String(msg.data?.branchId || '').trim();
        if (nextCode) meta.studentCode = nextCode;
        if (nextName) meta.studentName = nextName;
        if (nextBranch && nextBranch !== 'all') meta.branchId = nextBranch;
        broadcastLabStatsByBranch();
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

      if (msg.event === 'trainer:broadcast_hint' && msg.data) {
        broadcastLabEvent('lab:question_hint', msg.data);
        return;
      }

      // ====================================================
      // NagahHoot Student Real-Time Actions (Zero-Quota LAN)
      // ====================================================
      if (msg.event === 'nagahhoot:join' && msg.data) {
        const d = msg.data;
        const rawCode = String(d.traineeCode || meta.studentCode || '').trim().toUpperCase();
        if (rawCode && !meta.studentCode) meta.studentCode = rawCode;
        if (d.realName && !meta.studentName) meta.studentName = String(d.realName).slice(0, 60);
        handleNagahHootPlayerJoin(d, {
          studentCode: meta.studentCode,
          studentName: meta.studentName,
          connectedAt: meta.connectedAt
        });
        return;
      }

      if (msg.event === 'nagahhoot:answer' && msg.data) {
        const playerKey =
          String(msg.data.playerId || msg.data.traineeCode || meta.studentCode || '').trim() || '';
        handleNagahHootPlayerAnswer(playerKey, {
          optionIndex: msg.data.optionIndex !== undefined ? Number(msg.data.optionIndex) : undefined,
          textAnswer: typeof msg.data.textAnswer === 'string' ? msg.data.textAnswer : undefined,
          pairs: msg.data.pairs && typeof msg.data.pairs === 'object' ? msg.data.pairs : undefined,
          order: Array.isArray(msg.data.order) ? msg.data.order.map(String) : undefined,
          questionIndex: msg.data.questionIndex !== undefined ? Number(msg.data.questionIndex) : undefined,
          questionId: typeof msg.data.questionId === 'string' ? msg.data.questionId : undefined,
          questionEpoch: msg.data.questionEpoch !== undefined ? Number(msg.data.questionEpoch) : undefined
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
        }
        return;
      }

      // Only verified trainer/staff sockets may control screen, files, or host NagahHoot
      if (!meta.authenticated || meta.role !== 'trainer') {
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

      if (msg.event === 'trainer:screen_start') {
        setLabScreenState({
          isSharing: true,
          sourceType: msg.data?.sourceType || 'screen',
          title: String(msg.data?.title || 'شاشة المدرب المباشرة').slice(0, 120),
          trainerName: String(msg.data?.trainerName || 'المحاضر').slice(0, 80),
          slideIndex: msg.data?.slideIndex,
          totalSlides: msg.data?.totalSlides
        });
      } else if (msg.event === 'trainer:screen_frame') {
        const frame = typeof msg.data?.frame === 'string' ? msg.data.frame : '';
        if (frame.startsWith('data:image/jpeg;base64,') || frame.startsWith('data:image/webp;base64,') || frame.startsWith('data:image/png;base64,')) {
          if (!currentScreenState.isSharing) {
            setLabScreenState({ isSharing: true });
          }
          relayLabScreenFrame(frame);
        }
      } else if (msg.event === 'trainer:screen_laser') {
        const rawPos = msg.data?.pos;
        const pos =
          rawPos && typeof rawPos.x === 'number' && typeof rawPos.y === 'number' &&
          Number.isFinite(rawPos.x) && Number.isFinite(rawPos.y)
            ? {
                x: Math.max(0, Math.min(100, rawPos.x)),
                y: Math.max(0, Math.min(100, rawPos.y))
              }
            : null;
        broadcastLabEvent('lab:screen_laser', { pos }, 'student');
      } else if (msg.event === 'trainer:screen_stop') {
        setLabScreenState({ isSharing: false, sourceType: null, title: '', slideIndex: undefined, totalSlides: undefined });
        broadcastLabEvent('lab:screen_laser', { pos: null }, 'student');
      } else if (msg.event === 'trainer:file_clear') {
        setLabPushedFile(null);
      } else if (msg.event === 'trainer:url_clear') {
        setLabActiveUrl(null);
      } else if (msg.event === 'trainer:slide_annotation') {
        broadcastLabEvent('lab:slide_annotation', msg.data, 'student');
      } else if (msg.event === 'trainer:browse_control' && msg.data) {
        const d = msg.data;
        labBrowseControl = {
          mode: d.mode === 'trainer' ? 'trainer' : 'student',
          currentPage: Math.max(1, Number(d.currentPage) || labBrowseControl.currentPage || 1),
          totalPages: Math.max(1, Number(d.totalPages) || labBrowseControl.totalPages || 1),
          scrollRatio: Math.max(0, Math.min(1, Number(d.scrollRatio) || 0)),
          zoom: Math.max(50, Math.min(250, Number(d.zoom) || labBrowseControl.zoom || 100)),
          updatedAt: Date.now()
        };
        broadcastLabEvent('lab:browse_control', labBrowseControl);
      }
    });

    ws.on('close', () => {
      clients.delete(meta);
      // Keep raised hands & screenshots alive across brief WS reconnects/tab updates
      broadcastLabStatsByBranch();
    });

    ws.on('error', () => {
      clients.delete(meta);
    });
  });

  const heartbeat = setInterval(() => {
    clients.forEach(c => {
      if (c.ws.readyState !== WebSocket.OPEN || c.isAlive === false) {
        clients.delete(c);
        try { c.ws.terminate(); } catch {}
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
