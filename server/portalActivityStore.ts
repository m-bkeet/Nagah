import fs from 'fs';
import path from 'path';
import os from 'os';

export type PortalActivityType =
  | 'login'
  | 'exit'
  | 'homework'
  | 'exam'
  | 'message'
  | 'attendance'
  | 'report';

export type PortalActorRole = 'student' | 'parent' | 'trainer' | 'admin' | 'system';

export interface PortalActivityEvent {
  id: string;
  type: PortalActivityType;
  actorRole: PortalActorRole;
  actorId: string;
  actorName: string;
  actorCode?: string;
  detail: string;
  timestamp: string;
  cairoDate: string;
  linkView?: string;
}

const MAX_EVENTS = 600;

const isServerlessRuntime = Boolean(
  process.env.Cloud ||
  process.env.AWS_LAMBDA_FUNCTION_NAME ||
  process.env.VERCEL_ENV ||
  process.cwd().startsWith('/var/task') ||
  process.cwd() === '/'
);

const ACTIVITY_FILE = isServerlessRuntime
  ? path.join(os.tmpdir(), 'nagah_data', 'portal_activity.json')
  : path.join(process.cwd(), 'data', 'portal_activity.json');

let eventsCache: PortalActivityEvent[] | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

export function getCairoDateString(value?: string | Date): string {
  try {
    const d = value ? new Date(value) : new Date();
    if (Number.isNaN(d.getTime())) return new Date().toISOString().split('T')[0];
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(d);
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

function ensureLoaded(): PortalActivityEvent[] {
  if (eventsCache) return eventsCache;
  try {
    if (fs.existsSync(ACTIVITY_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ACTIVITY_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        eventsCache = parsed.slice(0, MAX_EVENTS);
        return eventsCache;
      }
    }
  } catch {}
  eventsCache = [];
  return eventsCache;
}

function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      const dir = path.dirname(ACTIVITY_FILE);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(ACTIVITY_FILE, JSON.stringify(eventsCache || []), 'utf-8');
    } catch {}
  }, 500);
}

/**
 * Zero-Firestore-quota local disk activity log for logins, exits, homework, exams, messages, and reports.
 */
export function recordPortalActivity(input: {
  type: PortalActivityType;
  actorRole: PortalActorRole;
  actorId?: string;
  actorName: string;
  actorCode?: string;
  detail: string;
  linkView?: string;
}): PortalActivityEvent {
  const list = ensureLoaded();
  const nowIso = new Date().toISOString();
  const evt: PortalActivityEvent = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: input.type,
    actorRole: input.actorRole,
    actorId: String(input.actorId || ''),
    actorName: String(input.actorName || 'Ù…Ø³ØªØ®Ø¯Ù…').slice(0, 80),
    actorCode: input.actorCode ? String(input.actorCode).slice(0, 32) : undefined,
    detail: String(input.detail || '').slice(0, 220),
    timestamp: nowIso,
    cairoDate: getCairoDateString(nowIso),
    linkView: input.linkView
  };
  list.unshift(evt);
  if (list.length > MAX_EVENTS) {
    list.length = MAX_EVENTS;
  }
  scheduleSave();
  return evt;
}

export function getStudentEntryExitLogs(traineeId: string, traineeCode?: string): Array<{
  type: 'login' | 'exit' | 'attendance';
  actorRole: PortalActorRole;
  detail: string;
  timestamp: string;
}> {
  const list = ensureLoaded();
  const idLower = String(traineeId || '').trim().toLowerCase();
  const codeLower = String(traineeCode || '').trim().toLowerCase();
  return list
    .filter((e) => {
      if (e.type !== 'login' && e.type !== 'exit' && e.type !== 'attendance') return false;
      const eId = String(e.actorId || '').trim().toLowerCase();
      const eCode = String(e.actorCode || '').trim().toLowerCase();
      return (idLower && eId === idLower) || (codeLower && eCode === codeLower);
    })
    .slice(0, 20)
    .map((e) => ({
      type: e.type as 'login' | 'exit' | 'attendance',
      actorRole: e.actorRole,
      detail: e.detail,
      timestamp: e.timestamp
    }));
}

export function buildActivityDashboard(dbData: any) {
  const list = ensureLoaded();
  const todayCairo = getCairoDateString();

  const trainees: any[] = Array.isArray(dbData?.trainees) ? dbData.trainees : [];
  const trainers: any[] = Array.isArray(dbData?.trainers) ? dbData.trainers : [];
  const portalMessages: any[] = Array.isArray(dbData?.portalMessages) ? dbData.portalMessages : [];
  const notifications: any[] = Array.isArray(dbData?.notifications) ? dbData.notifications : [];
  const homeworks: any[] = Array.isArray(dbData?.homeworkSubmissions) ? dbData.homeworkSubmissions : [];
  const examResults: any[] = Array.isArray(dbData?.examResults) ? dbData.examResults : [];
  const attendance: any[] = Array.isArray(dbData?.attendance) ? dbData.attendance : [];
  const pointTx: any[] = Array.isArray(dbData?.pointTransactions) ? dbData.pointTransactions : [];
  const auditLogs: any[] = Array.isArray(dbData?.auditLogs) ? dbData.auditLogs : [];

  const isToday = (val?: string) => {
    if (!val) return false;
    return getCairoDateString(val) === todayCairo || String(val).startsWith(todayCairo);
  };

  // Deduplicated today logins from portal activity store
  const todayLogins = list.filter((e) => e.type === 'login' && e.cairoDate === todayCairo);
  const uniqueLoginKeys = new Set(todayLogins.map((e) => `${e.actorRole}:${e.actorId || e.actorName}`));

  const todayExits = list.filter((e) => e.type === 'exit' && e.cairoDate === todayCairo);
  const todayAttendance = attendance.filter((a) => isToday(a?.date || a?.createdAt || a?.recordedAt));
  const todayHomeworks = homeworks.filter((h) => isToday(h?.submittedAt || h?.createdAt || h?.date));
  const pendingHomeworks = homeworks
    .filter((h) => h && (h.status === 'pending' || h.status === 'submitted' || h.status === 'under_review' || (!h.status && !h.score)))
    .sort((a, b) => new Date(b.submittedAt || b.createdAt || 0).getTime() - new Date(a.submittedAt || a.createdAt || 0).getTime())
    .slice(0, 15)
    .map((h) => ({
      id: h.id,
      traineeId: h.traineeId || h.studentId || '',
      traineeName: h.traineeName || h.studentName || 'Ø·Ø§Ù„Ø¨',
      traineeCode: h.traineeCode || h.studentCode || '',
      title: h.assignmentTitle || h.title || 'ÙˆØ§Ø¬Ø¨ Ù…Ù†Ø²Ù„Ù€ÙŠ',
      status: h.status || 'pending',
      score: h.score,
      submittedAt: h.submittedAt || h.createdAt || ''
    }));

  const recentHomeworks = [...homeworks]
    .sort((a, b) => new Date(b.submittedAt || b.createdAt || 0).getTime() - new Date(a.submittedAt || a.createdAt || 0).getTime())
    .slice(0, 12)
    .map((h) => ({
      id: h.id,
      traineeId: h.traineeId || h.studentId || '',
      traineeName: h.traineeName || h.studentName || 'Ø·Ø§Ù„Ø¨',
      traineeCode: h.traineeCode || h.studentCode || '',
      title: h.assignmentTitle || h.title || 'ÙˆØ§Ø¬Ø¨ Ù…Ù†Ø²Ù„Ù€ÙŠ',
      status: h.status || 'submitted',
      score: h.score,
      submittedAt: h.submittedAt || h.createdAt || ''
    }));

  const todayExams = examResults.filter((er) => isToday(er?.submittedAt || er?.createdAt || er?.date));
  const todayPoints = pointTx.filter((pt) => isToday(pt?.createdAt || pt?.date));
  const todayMessages = portalMessages.filter((m) => isToday(m?.createdAt || m?.date));

  const unreadMessages = portalMessages.filter((m) => {
    if (!m) return false;
    const isRead = m.read === true || m.isRead === true;
    return !isRead && m.senderRole !== 'admin';
  });
  const unreadNotifs = notifications.filter((n) => n && !n.read && n.isRead !== true);

  // Merge rich unified timeline (live portal events + latest homeworks + exams + messages + audit logs)
  const timeline: PortalActivityEvent[] = [...list.slice(0, 40)];
  const existingKeys = new Set(timeline.map((t) => `${t.type}:${t.actorId}:${t.timestamp.slice(0, 16)}`));

  for (const h of recentHomeworks.slice(0, 10)) {
    const ts = h.submittedAt || new Date().toISOString();
    const key = `homework:${h.traineeId}:${String(ts).slice(0, 16)}`;
    if (!existingKeys.has(key)) {
      timeline.push({
        id: `hw-${h.id}`,
        type: 'homework',
        actorRole: 'student',
        actorId: h.traineeId,
        actorName: h.traineeName,
        actorCode: h.traineeCode,
        detail: `ØªØ³Ù„ÙŠÙ… ÙˆØ§Ø¬Ø¨: ${h.title}${h.score !== undefined ? ` (Ø§Ù„Ø¯Ø±Ø¬Ø©: ${h.score})` : ' (Ø¨Ø§Ù†ØªØ¸Ø§Ø± Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø©)'}`,
        timestamp: ts,
        cairoDate: getCairoDateString(ts),
        linkView: 'homeworks'
      });
    }
  }

  const recentExams = [...examResults]
    .sort((a, b) => new Date(b.submittedAt || b.createdAt || 0).getTime() - new Date(a.submittedAt || a.createdAt || 0).getTime())
    .slice(0, 8);
  for (const er of recentExams) {
    const ts = er.submittedAt || er.createdAt || '';
    if (!ts) continue;
    const key = `exam:${er.traineeId}:${String(ts).slice(0, 16)}`;
    if (!existingKeys.has(key)) {
      timeline.push({
        id: `ex-${er.id}`,
        type: 'exam',
        actorRole: 'student',
        actorId: er.traineeId || '',
        actorName: er.traineeName || 'Ø·Ø§Ù„Ø¨',
        actorCode: er.traineeCode,
        detail: `Ø£Ø¯Ø§Ø¡ Ø§Ø®ØªØ¨Ø§Ø±: ${er.examTitle || 'Ø§Ø®ØªØ¨Ø§Ø± Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ'} (Ø§Ù„Ø¯Ø±Ø¬Ø©: ${er.score ?? '-'}${er.totalMarks ? `/${er.totalMarks}` : ''})`,
        timestamp: ts,
        cairoDate: getCairoDateString(ts),
        linkView: 'exams'
      });
    }
  }

  for (const log of auditLogs.slice(0, 8)) {
    if (!log?.timestamp) continue;
    timeline.push({
      id: `aud-${log.id}`,
      type: 'report',
      actorRole: 'admin',
      actorId: log.userId || 'admin',
      actorName: log.userName || 'Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©',
      detail: `${log.action || ''}${log.details ? ` â€” ${String(log.details).slice(0, 90)}` : ''}`,
      timestamp: log.timestamp,
      cairoDate: getCairoDateString(log.timestamp)
    });
  }

  timeline.sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());

  // Trainer unread stats for Admin â†” Trainer messaging
  const trainerSummaries = trainers.map((tr) => {
    const unreadFromTrainer = portalMessages.filter(
      (m) => m && m.senderRole === 'trainer' && (m.trainerId === tr.id || m.senderId === tr.id) && !(m.read === true || m.isRead === true)
    ).length;
    return {
      id: tr.id,
      name: tr.name || 'Ù…Ø¯Ø±Ø¨',
      code: tr.code || '',
      phone: tr.phone || '',
      unreadCount: unreadFromTrainer
    };
  });

  return {
    dateCairo: todayCairo,
    counts: {
      uniqueLoginsToday: uniqueLoginKeys.size,
      totalLoginEventsToday: todayLogins.length,
      exitsToday: todayExits.length,
      attendanceToday: todayAttendance.length,
      homeworksToday: todayHomeworks.length,
      pendingHomeworks: pendingHomeworks.length,
      examsToday: todayExams.length,
      pointsToday: todayPoints.length,
      messagesToday: todayMessages.length,
      unreadMessages: unreadMessages.length,
      unreadNotifications: unreadNotifs.length,
      totalTrainees: trainees.length,
      totalTrainers: trainers.length
    },
    recentLogins: list.filter((e) => e.type === 'login' || e.type === 'exit').slice(0, 20),
    pendingHomeworks,
    recentHomeworks,
    timeline: timeline.slice(0, 50),
    trainers: trainerSummaries
  };
}
