import fs from 'fs';
import path from 'path';

export interface NagahHootMatchRecord {
  id: string;
  title: string;
  groupId: string;
  groupName: string;
  courseId?: string;
  courseName?: string;
  grade?: string;
  track?: 'languages' | 'arabic';
  questionsCount: number;
  playersCount: number;
  totalTeamPoints: number;
  avgScorePct: number;
  topPlayerName?: string;
  topPlayerScore?: number;
  createdAt: string;
}

export interface GroupCupStanding {
  groupId: string;
  groupName: string;
  courseId?: string;
  courseName: string;
  grade?: string;
  matchesPlayed: number;
  totalPoints: number;
  avgPct: number;
  bestTopPlayer?: string;
  lastMatchAt?: string;
  rank: number;
  totalCenterGroups: number;
}

const HISTORY_FILE_PATH = path.resolve(process.cwd(), 'data', 'nagahhoot-history.json');

function ensureDataDir() {
  const dir = path.dirname(HISTORY_FILE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function getNagahHootHistory(): NagahHootMatchRecord[] {
  try {
    if (!fs.existsSync(HISTORY_FILE_PATH)) return [];
    const raw = fs.readFileSync(HISTORY_FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordNagahHootMatch(record: Omit<NagahHootMatchRecord, 'id' | 'createdAt'>): NagahHootMatchRecord {
  const entry: NagahHootMatchRecord = {
    ...record,
    id: `nh-match-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString()
  };
  try {
    ensureDataDir();
    const existing = getNagahHootHistory();
    const updated = [entry, ...existing].slice(0, 500);
    fs.writeFileSync(HISTORY_FILE_PATH, JSON.stringify(updated, null, 2), 'utf8');
  } catch (err) {
    console.warn('[NagahHootCupStore] Could not write history file:', (err as any)?.message);
  }
  return entry;
}

export function computeCenterGroupCupStandings(
  groups: any[] = [],
  courses: any[] = []
): GroupCupStanding[] {
  const history = getNagahHootHistory();
  const byGroup = new Map<
    string,
    {
      groupId: string;
      groupName: string;
      courseId?: string;
      courseName: string;
      grade?: string;
      matchesPlayed: number;
      totalPoints: number;
      pctSum: number;
      bestTopPlayer?: string;
      lastMatchAt?: string;
    }
  >();

  // Seed all active center groups so every group is represented on the center leaderboard
  for (const g of groups || []) {
    if (!g?.id) continue;
    const crs = (courses || []).find((c: any) => c.id === g.courseId);
    byGroup.set(String(g.id), {
      groupId: String(g.id),
      groupName: g.name || g.code || String(g.id),
      courseId: g.courseId,
      courseName: crs?.name || g.courseName || 'الدورة التدريبية',
      grade: crs?.grade || g.grade,
      matchesPlayed: 0,
      totalPoints: 0,
      pctSum: 0
    });
  }

  // Accumulate finished local LAN NagahHoot match records
  for (const m of history) {
    const key = String(m.groupId || m.groupName || 'general');
    const prev = byGroup.get(key) || {
      groupId: key,
      groupName: m.groupName || 'مجموعة عامة',
      courseId: m.courseId,
      courseName: m.courseName || 'مسابقة عامة',
      grade: m.grade,
      matchesPlayed: 0,
      totalPoints: 0,
      pctSum: 0
    };
    prev.matchesPlayed += 1;
    prev.totalPoints += Number(m.totalTeamPoints) || 0;
    prev.pctSum += Number(m.avgScorePct) || 0;
    if (!prev.bestTopPlayer && m.topPlayerName) prev.bestTopPlayer = m.topPlayerName;
    if (!prev.lastMatchAt || (m.createdAt && m.createdAt > prev.lastMatchAt)) {
      prev.lastMatchAt = m.createdAt;
    }
    byGroup.set(key, prev);
  }

  const list = Array.from(byGroup.values()).map((item) => ({
    groupId: item.groupId,
    groupName: item.groupName,
    courseId: item.courseId,
    courseName: item.courseName,
    grade: item.grade,
    matchesPlayed: item.matchesPlayed,
    totalPoints: item.totalPoints,
    avgPct: item.matchesPlayed > 0 ? Math.round(item.pctSum / item.matchesPlayed) : 0,
    bestTopPlayer: item.bestTopPlayer,
    lastMatchAt: item.lastMatchAt
  }));

  list.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.avgPct !== a.avgPct) return b.avgPct - a.avgPct;
    return b.matchesPlayed - a.matchesPlayed;
  });

  const totalCenterGroups = list.length;
  return list.map((row, idx) => ({
    ...row,
    rank: idx + 1,
    totalCenterGroups
  }));
}
