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
  timerSeconds: number;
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
let currentPushedFile: {
  id: string;
  fileName: string;
  fileUrl?: string;
  fileBase64?: string;
  fileType?: string;
  courseName?: string;
  openImmediately?: boolean;
  timestamp: number;
} | null = null;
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
  updatedAt: 0
};

let nhTimerInterval: ReturnType<typeof setInterval> | null = null;
let nhPhaseTimeout: ReturnType<typeof setTimeout> | null = null;

function clearNagahHootTimers() {
  if (nhTimerInterval) {
    clearInterval(nhTimerInterval);
    nhTimerInterval = null;
  }
  if (nhPhaseTimeout) {
    clearTimeout(nhPhaseTimeout);
    nhPhaseTimeout = null;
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
  nagahHootRoom.stage = 'reveal_answer';
  nagahHootRoom.timerSeconds = 0;
  nagahHootRoom.updatedAt = Date.now();
  broadcastNagahHootState();

  if (nagahHootRoom.autoAdvance) {
    nhPhaseTimeout = setTimeout(() => {
      advanceFromRevealOrLeaderboard();
    }, 3800);
  }
}

function openAnswerPhaseServer(qIndex: number) {
  clearNagahHootTimers();
  const r = nagahHootRoom;
  const q = r.questions[qIndex];
  if (!q) return;
  const limit = Number(r.phaseDurations?.answer) || Number(q.timeLimit) || r.defaultTimeLimit || 15;
  r.currentQuestionIndex = qIndex;
  r.stage = 'question';
  r.timerSeconds = limit;
  r.questionStartedAt = Date.now();
  r.updatedAt = Date.now();
  broadcastNagahHootState();

  const bots = Object.values(r.players).filter((p) => p.isBot);
  bots.forEach((bot) => {
    const delayMs = Math.floor(900 + Math.random() * Math.max(1200, (limit - 2) * 1000));
    setTimeout(() => {
      if (!r.isActive || r.stage !== 'question' || r.currentQuestionIndex !== qIndex) return;
      const optCount = Math.max(2, q.options.length);
      const chosen = Math.random() < 0.72 ? q.correctIndex : Math.floor(Math.random() * optCount);
      applyPlayerAnswerServer(bot.id, chosen);
    }, delayMs);
  });

  if (r.gameMode !== 'trainer_paced') {
    nhTimerInterval = setInterval(() => {
      if (!r.isActive || r.stage !== 'question') {
        clearNagahHootTimers();
        return;
      }
      r.timerSeconds = Math.max(0, r.timerSeconds - 1);
      r.updatedAt = Date.now();
      if (r.timerSeconds <= 0) {
        triggerRevealAnswerServer();
      } else {
        broadcastLabEvent('nagahhoot:tick', { timerSeconds: r.timerSeconds });
      }
    }, 1000);
  }
}

function startReadOptionsPhaseServer(qIndex: number) {
  clearNagahHootTimers();
  const r = nagahHootRoom;
  const q = r.questions[qIndex];
  if (!q) return;
  const readOptsSec = Math.max(3, Number(r.phaseDurations?.readOptions) || 15);
  r.currentQuestionIndex = qIndex;
  r.stage = 'read_options';
  r.timerSeconds = readOptsSec;
  r.updatedAt = Date.now();
  broadcastNagahHootState();

  if (r.gameMode !== 'trainer_paced') {
    nhTimerInterval = setInterval(() => {
      if (!r.isActive || r.stage !== 'read_options') {
        clearNagahHootTimers();
        return;
      }
      r.timerSeconds = Math.max(0, r.timerSeconds - 1);
      r.updatedAt = Date.now();
      if (r.timerSeconds <= 0) {
        openAnswerPhaseServer(qIndex);
      } else {
        broadcastLabEvent('nagahhoot:tick', { timerSeconds: r.timerSeconds });
      }
    }, 1000);
  }
}

function startQuestionServer(qIndex: number) {
  clearNagahHootTimers();
  const r = nagahHootRoom;
  const q = r.questions[qIndex];
  if (!q) {
    r.stage = 'podium';
    finalizeMatchCupStandingsIfNeeded();
    r.updatedAt = Date.now();
    broadcastNagahHootState();
    return;
  }

  r.currentQuestionIndex = qIndex;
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
    openAnswerPhaseServer(qIndex);
    return;
  }

  const readQSec = Math.max(3, Number(r.phaseDurations?.readQuestion) || 15);
  r.stage = 'read_question';
  r.timerSeconds = readQSec;
  r.updatedAt = Date.now();
  broadcastNagahHootState();

  if (r.gameMode !== 'trainer_paced') {
    nhTimerInterval = setInterval(() => {
      if (!r.isActive || r.stage !== 'read_question') {
        clearNagahHootTimers();
        return;
      }
      r.timerSeconds = Math.max(0, r.timerSeconds - 1);
      r.updatedAt = Date.now();
      if (r.timerSeconds <= 0) {
        startReadOptionsPhaseServer(qIndex);
      } else {
        broadcastLabEvent('nagahhoot:tick', { timerSeconds: r.timerSeconds });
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
      r.updatedAt = Date.now();
      broadcastNagahHootState();
    } else {
      r.stage = 'leaderboard';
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
  }
) {
  const r = nagahHootRoom;
  // STRICT LOCK: reject any answer before Go signal (read_question / read_options) or after close!
  if (!r.isActive || r.stage !== 'question') return false;
  const player = r.players[playerKey];
  if (!player) return false;
  if (r.answeredThisQuestion[playerKey] !== undefined) return false;

  const q = r.questions[r.currentQuestionIndex];
  if (!q) return false;

  let isCorrect = false;
  let scoreRatio = 0;
  let recordedIndex = 0;

  if (q.type === 'fill_blank' || q.type === 'short_answer') {
    const accepted = Array.isArray(q.acceptedAnswers) && q.acceptedAnswers.length > 0
      ? q.acceptedAnswers
      : [q.options?.[q.correctIndex] || ''].filter(Boolean);
    const graded = gradeFlexibleShortAnswer(String(payload.textAnswer || ''), accepted);
    isCorrect = graded.isCorrect;
    scoreRatio = graded.scoreRatio;
    recordedIndex = isCorrect ? 0 : 1;
    r.answerBreakdown[recordedIndex] = (r.answerBreakdown[recordedIndex] || 0) + 1;
  } else if (q.type === 'matching' && Array.isArray(q.pairs) && q.pairs.length > 0) {
    const graded = gradeMatchingPairs(payload.pairs || {}, q.pairs, true);
    scoreRatio = graded.scoreRatio;
    isCorrect = graded.scoreRatio >= 0.5;
    recordedIndex = isCorrect ? 0 : 1;
    r.answerBreakdown[recordedIndex] = (r.answerBreakdown[recordedIndex] || 0) + 1;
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
    r.answerBreakdown[recordedIndex] = (r.answerBreakdown[recordedIndex] || 0) + 1;
  } else {
    const cleanIdx = Math.max(0, Math.min(Number(payload.optionIndex) || 0, Math.max(1, q.options.length) - 1));
    recordedIndex = cleanIdx;
    r.answerBreakdown[cleanIdx % 4] = (r.answerBreakdown[cleanIdx % 4] || 0) + 1;
    isCorrect = cleanIdx === Number(q.correctIndex);
    scoreRatio = isCorrect ? 1 : 0;
  }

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
    if (r.gameMode === 'accuracy') {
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
  r.updatedAt = Date.now();

  const totalPlayers = Object.keys(r.players).length;
  const answeredCount = Object.keys(r.answeredThisQuestion).length;
  if (totalPlayers > 0 && answeredCount >= totalPlayers && r.gameMode !== 'trainer_paced') {
    triggerRevealAnswerServer();
  } else {
    broadcastNagahHootState();
  }
  return true;
}

export function getNagahHootStateForApi() {
  return sanitizeNagahHootState('trainer');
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

export function setLabPushedFile(file: typeof currentPushedFile) {
  currentPushedFile = file;
  broadcastLabEvent('lab:file_push', file);
}

export function setLabActiveUrl(link: typeof currentActiveUrl) {
  currentActiveUrl = link;
  broadcastLabEvent('lab:url_open', link);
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
        activeUrl: currentActiveUrl,
        quickQuestion: safeQuestion,
        externalActivity: snapshot.externalActivity,
        activeCeremony: snapshot.activeCeremony,
        labStatus: snapshot.labStatus,
        nagahhootState: sanitizeNagahHootState(meta.role),
        browseControl: labBrowseControl,
        stats: getLabWsStats(meta.branchId)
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

      // ====================================================
      // NagahHoot Student Real-Time Actions (Zero-Quota LAN)
      // ====================================================
      if (msg.event === 'nagahhoot:join' && msg.data) {
        if (!nagahHootRoom.isActive) return;
        const d = msg.data;
        const rawCode = String(d.traineeCode || meta.studentCode || '').trim().toUpperCase();
        const rawId = String(d.traineeId || d.playerId || rawCode || `player-${meta.connectedAt}`).trim();
        const playerKey = rawCode || rawId;
        if (rawCode && !meta.studentCode) meta.studentCode = rawCode;
        if (d.realName && !meta.studentName) meta.studentName = String(d.realName).slice(0, 60);

        const existing = nagahHootRoom.players[playerKey];
        nagahHootRoom.players[playerKey] = {
          id: playerKey,
          nickname: String(d.nickname || d.realName || meta.studentName || 'بطل النجاح').trim().slice(0, 36),
          avatar: String(d.avatar || '🚀').slice(0, 10),
          hat: String(d.hat || '').slice(0, 10),
          useRealPhoto: Boolean(d.useRealPhoto),
          realName: d.realName ? String(d.realName).slice(0, 60) : existing?.realName,
          realPhotoUrl: d.realPhotoUrl ? String(d.realPhotoUrl) : existing?.realPhotoUrl,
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
        nagahHootRoom.updatedAt = Date.now();
        broadcastNagahHootState();
        return;
      }

      if (msg.event === 'nagahhoot:answer' && msg.data) {
        const playerKey = String(
          msg.data.playerId || msg.data.traineeCode || meta.studentCode || ''
        )
          .trim()
          .toUpperCase() || String(msg.data.playerId || '');
        applyPlayerAnswerServer(playerKey, {
          optionIndex: msg.data.optionIndex !== undefined ? Number(msg.data.optionIndex) : undefined,
          textAnswer: typeof msg.data.textAnswer === 'string' ? msg.data.textAnswer : undefined,
          pairs: msg.data.pairs && typeof msg.data.pairs === 'object' ? msg.data.pairs : undefined,
          order: Array.isArray(msg.data.order) ? msg.data.order.map(String) : undefined
        });
        return;
      }

      // Only verified trainer/staff sockets may control screen, files, or host NagahHoot
      if (!meta.authenticated || meta.role !== 'trainer') {
        return;
      }

      if (msg.event === 'nagahhoot:host_open' && msg.data) {
        clearNagahHootTimers();
        const d = msg.data;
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

        // Automatically pull currently connected lab students so they appear immediately with avatars (zero PIN needed!)
        const avatarPool = ['🚀', '🦁', '🦊', '🦉', '🐼', '🐉', '🤖', '🦄', '🐯', '🦅', '🐱', '🐺', '🦖', '🐙', '🧠', '⚡'];
        const hatPool = ['👑', '🎓', '🕶️', '🎧', '🎩', '🧢', '⭐', '🔥', ''];
        const autoPull = d.autoPullConnected !== false;
        if (autoPull) {
          const targetBranch = d.branchId && d.branchId !== 'all' ? String(d.branchId) : meta.branchId;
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
          defaultTimeLimit: Number(d.defaultTimeLimit) || 20,
          currentQuestionIndex: 0,
          timerSeconds: Number(d.defaultTimeLimit) || 20,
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
          updatedAt: Date.now()
        };
        broadcastNagahHootState();
        return;
      }

      if (msg.event === 'nagahhoot:pull_connected_students') {
        if (!nagahHootRoom.isActive) return;
        const avatarPool = ['🚀', '🦁', '🦊', '🦉', '🐼', '🐉', '🤖', '🦄', '🐯', '🦅', '🐱', '🐺', '🦖', '🐙', '🧠', '⚡'];
        const hatPool = ['👑', '🎓', '🕶️', '🎧', '🎩', '🧢', '⭐', '🔥', ''];
        const targetBranch = msg.data?.branchId && msg.data.branchId !== 'all' ? String(msg.data.branchId) : meta.branchId;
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
        // Also allow pulling a provided list of active lab device students from client fallback
        if (Array.isArray(msg.data?.extraStudents)) {
          msg.data.extraStudents.forEach((st: any, idx: number) => {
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
        return;
      }

      if (msg.event === 'nagahhoot:update_questions' && Array.isArray(msg.data?.questions)) {
        if (!nagahHootRoom.isActive) return;
        nagahHootRoom.questions = msg.data.questions.map((q: any, idx: number) => ({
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
        return;
      }

      if (msg.event === 'nagahhoot:start') {
        if (!nagahHootRoom.isActive || nagahHootRoom.questions.length === 0) return;
        clearNagahHootTimers();
        // Reset scores for clean match start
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
        nagahHootRoom.updatedAt = Date.now();
        broadcastNagahHootState();

        nhPhaseTimeout = setTimeout(() => {
          startQuestionServer(0);
        }, 2000);
        return;
      }

      if (msg.event === 'nagahhoot:reveal') {
        triggerRevealAnswerServer();
        return;
      }

      if (msg.event === 'nagahhoot:next') {
        advanceFromRevealOrLeaderboard();
        return;
      }

      if (msg.event === 'nagahhoot:set_assist_level' && msg.data?.assistLevel) {
        if (['training', 'exam_open', 'exam_strict'].includes(msg.data.assistLevel)) {
          nagahHootRoom.assistLevel = msg.data.assistLevel;
          nagahHootRoom.updatedAt = Date.now();
          broadcastNagahHootState();
        }
        return;
      }

      if (msg.event === 'nagahhoot:set_auto_advance') {
        nagahHootRoom.autoAdvance = Boolean(msg.data?.autoAdvance);
        nagahHootRoom.updatedAt = Date.now();
        broadcastNagahHootState();
        return;
      }

      if (msg.event === 'nagahhoot:set_game_mode' && msg.data?.gameMode) {
        if (['accuracy', 'balanced', 'speed', 'teams', 'mastery', 'trainer_paced'].includes(msg.data.gameMode)) {
          nagahHootRoom.gameMode = msg.data.gameMode;
          if (typeof msg.data?.phasedModeEnabled === 'boolean') {
            nagahHootRoom.phasedModeEnabled = msg.data.phasedModeEnabled;
          }
          nagahHootRoom.updatedAt = Date.now();
          broadcastNagahHootState();
        }
        return;
      }

      if (msg.event === 'nagahhoot:set_phase_durations' && msg.data?.phaseDurations) {
        const pd = msg.data.phaseDurations;
        nagahHootRoom.phaseDurations = {
          readQuestion: Math.max(3, Math.min(60, Number(pd.readQuestion) || 15)),
          readOptions: Math.max(3, Math.min(60, Number(pd.readOptions) || 15)),
          answer: Math.max(5, Math.min(120, Number(pd.answer) || 15)),
          reveal: Math.max(3, Math.min(60, Number(pd.reveal) || 15))
        };
        nagahHootRoom.updatedAt = Date.now();
        broadcastNagahHootState();
        return;
      }

      if (msg.event === 'nagahhoot:toggle_highlight') {
        const idx = Number(msg.data?.wordIndex);
        if (msg.data?.clear) {
          nagahHootRoom.highlightedWordIndices = [];
        } else if (Number.isInteger(idx) && idx >= 0 && idx < 200) {
          const set = new Set(nagahHootRoom.highlightedWordIndices || []);
          if (set.has(idx)) set.delete(idx);
          else set.add(idx);
          nagahHootRoom.highlightedWordIndices = Array.from(set).sort((a, b) => a - b);
        }
        if (typeof msg.data?.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(msg.data.color)) {
          nagahHootRoom.answerKeyColor = msg.data.color;
        }
        nagahHootRoom.updatedAt = Date.now();
        broadcastNagahHootState();
        return;
      }

      if (msg.event === 'nagahhoot:laser') {
        const pos = msg.data?.pos;
        if (pos && typeof pos.x === 'number' && typeof pos.y === 'number') {
          nagahHootRoom.laserPos = {
            x: Math.max(0, Math.min(100, pos.x)),
            y: Math.max(0, Math.min(100, pos.y))
          };
        } else {
          nagahHootRoom.laserPos = null;
        }
        broadcastLabEvent('nagahhoot:laser', { pos: nagahHootRoom.laserPos }, 'student');
        return;
      }

      if (msg.event === 'nagahhoot:add_demo_bots') {
        if (!nagahHootRoom.isActive) return;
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
        return;
      }

      if (msg.event === 'nagahhoot:close') {
        clearNagahHootTimers();
        nagahHootRoom.isActive = false;
        nagahHootRoom.updatedAt = Date.now();
        broadcastNagahHootState();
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
      } else if (msg.event === 'trainer:screen_stop') {
        setLabScreenState({ isSharing: false, sourceType: null, title: '', slideIndex: undefined, totalSlides: undefined });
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
