import type { Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { verifySessionToken, STAFF_ROLES } from './securityMiddleware.ts';

interface LabClientMeta {
  ws: WebSocket;
  role: 'trainer' | 'student';
  studentCode?: string;
  studentName?: string;
  branchId: string;
  authenticated: boolean;
  connectedAt: number;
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
let stateProvider: (() => {
  quickQuestion: any;
  externalActivity: any;
  activeCeremony: any;
  labStatus: any;
}) | null = null;

let examProgressHandler: ((payload: any, clientMeta: { studentCode?: string; studentName?: string }) => void) | null = null;

export function registerLabStateProvider(provider: typeof stateProvider) {
  stateProvider = provider;
}

export function registerExamProgressHandler(handler: typeof examProgressHandler) {
  examProgressHandler = handler;
}

function safeSend(ws: WebSocket, payload: Record<string, any>) {
  if (ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {}
  }
}

export function getLabConnectedStudents() {
  const byKey = new Map<string, { studentCode: string; studentName: string; branchId: string; connectedAt: number }>();
  clients.forEach(c => {
    if (c.role !== 'student' || c.ws.readyState !== WebSocket.OPEN) return;
    const code = (c.studentCode || '').trim().toUpperCase();
    if (!code) return;
    const prev = byKey.get(code);
    if (!prev || c.connectedAt > prev.connectedAt) {
      byKey.set(code, {
        studentCode: code,
        studentName: c.studentName || code,
        branchId: c.branchId || 'global',
        connectedAt: c.connectedAt
      });
    }
  });
  return Array.from(byKey.values());
}

export function getLabWsStats() {
  let trainers = 0;
  let students = 0;
  clients.forEach(c => {
    if (c.role === 'trainer') trainers++;
    else students++;
  });
  return {
    total: clients.size,
    trainers,
    students,
    isSharing: currentScreenState.isSharing,
    connectedStudents: getLabConnectedStudents()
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
        // Avoid overwhelming slow student connections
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
    maxPayload: 20 * 1024 * 1024 // 20MB max for LAN PDF/frame relay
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
      connectedAt: Date.now()
    };

    clients.add(meta);

    // Send instant initial zero-quota RAM snapshot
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
        stats: getLabWsStats()
      },
      ts: Date.now()
    });

    // Notify trainers of live online count
    broadcastLabEvent('lab:stats', getLabWsStats(), 'trainer');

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
        if (nextCode) meta.studentCode = nextCode;
        if (nextName) meta.studentName = nextName;
        broadcastLabEvent('lab:stats', getLabWsStats(), 'trainer');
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

      // Only verified trainer/staff sockets may broadcast screen frames or annotations
      if (!meta.authenticated || meta.role !== 'trainer') {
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
      }
    });

    ws.on('close', () => {
      clients.delete(meta);
      broadcastLabEvent('lab:stats', getLabWsStats(), 'trainer');
    });

    ws.on('error', () => {
      clients.delete(meta);
    });
  });

  // Periodic keep-alive ping every 30s to clean stale sockets
  const heartbeat = setInterval(() => {
    clients.forEach(c => {
      if (c.ws.readyState === WebSocket.OPEN) {
        try {
          c.ws.ping();
        } catch {}
      } else {
        clients.delete(c);
      }
    });
  }, 30000);

  wss.on('close', () => clearInterval(heartbeat));

  console.log('[LabWS] Zero-quota real-time classroom hub listening on /ws/lab');
  return wss;
}
