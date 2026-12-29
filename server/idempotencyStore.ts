import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Request, Response, NextFunction } from 'express';

interface CachedIdempotentResponse {
  status: number;
  body: any;
  createdAt: number;
}

const IDEMPOTENCY_TTL_MS = 1000 * 60 * 15; // 15 minutes for explicit X-Idempotency-Key
const DOUBLE_CLICK_TTL_MS = 5000; // 5 seconds for accidental double-click payload dedup
const keyCache = new Map<string, CachedIdempotentResponse>();
const payloadDedupCache = new Map<string, number>();

function pruneExpired() {
  const now = Date.now();
  if (keyCache.size > 1500) {
    for (const [k, v] of keyCache.entries()) {
      if (now - v.createdAt > IDEMPOTENCY_TTL_MS) keyCache.delete(k);
    }
  }
  if (payloadDedupCache.size > 1500) {
    for (const [k, ts] of payloadDedupCache.entries()) {
      if (now - ts > DOUBLE_CLICK_TTL_MS) payloadDedupCache.delete(k);
    }
  }
}

export function createIdempotencyGuard(options?: {
  scope: string;
  enableShortPayloadDedup?: boolean;
  dedupWindowMs?: number;
}) {
  const scope = options?.scope || 'global';
  const dedupWindowMs = options?.dedupWindowMs ?? DOUBLE_CLICK_TTL_MS;

  return (req: Request, res: Response, next: NextFunction) => {
    pruneExpired();
    const now = Date.now();
    const rawHeaderKey = String(
      req.headers['x-idempotency-key'] ||
        (req.body && typeof req.body === 'object'
          ? req.body.operationId || req.body.idempotencyKey || req.body.clientRequestId || ''
          : '')
    ).trim();

    if (rawHeaderKey) {
      const cacheKey = `${scope}:${req.method}:${rawHeaderKey}`;
      const existing = keyCache.get(cacheKey);
      if (existing && now - existing.createdAt < IDEMPOTENCY_TTL_MS) {
        res.setHeader('X-Idempotent-Replay', 'true');
        return res.status(existing.status).json(existing.body);
      }

      const originalJson = res.json.bind(res);
      res.json = ((body: any) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          keyCache.set(cacheKey, {
            status: res.statusCode,
            body,
            createdAt: Date.now()
          });
        }
        return originalJson(body);
      }) as any;
    }

    if (options?.enableShortPayloadDedup) {
      const actor = String((req as any).user?.id || req.ip || 'anon');
      const payloadDigest = crypto
        .createHash('sha256')
        .update(`${scope}|${actor}|${req.path}|${JSON.stringify(req.body || {})}`)
        .digest('hex')
        .slice(0, 24);
      const lastTs = payloadDedupCache.get(payloadDigest);
      if (lastTs && now - lastTs < dedupWindowMs) {
        return res.status(409).json({
          success: false,
          duplicate: true,
          error: 'تم استلام نفس العملية قبل لحظات؛ تم منع التكرار تلقائياً حفاظاً على سلامة السجلات.'
        });
      }
      payloadDedupCache.set(payloadDigest, now);
    }

    return next();
  };
}

// Persistent NagahHoot Custom Quizzes Store (survives page refreshes and server restarts)
export interface SavedNagahHootQuiz {
  id: string;
  title: string;
  subject?: string;
  gradeKey?: string;
  description?: string;
  defaultTimeLimit?: number;
  questions: any[];
  createdById?: string;
  createdByName?: string;
  createdAt: string;
  updatedAt: string;
}

function resolveDataDir(): string {
  const envDir = (process.env.NAGAH_LOCAL_DATA_DIR || '').trim();
  if (envDir) return envDir;
  return path.join(process.cwd(), 'data');
}

function getQuizzesFilePath(): string {
  return path.join(resolveDataDir(), 'nagahhoot-custom-quizzes.json');
}

export function loadSavedNagahHootQuizzes(): SavedNagahHootQuiz[] {
  try {
    const filePath = getQuizzesFilePath();
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveNagahHootQuizRecord(quiz: SavedNagahHootQuiz): SavedNagahHootQuiz[] {
  const list = loadSavedNagahHootQuizzes();
  const idx = list.findIndex((q) => q.id === quiz.id);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...quiz, updatedAt: new Date().toISOString() };
  } else {
    list.unshift({ ...quiz, createdAt: quiz.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() });
  }
  const filePath = getQuizzesFilePath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(list, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
  return list;
}

export function deleteNagahHootQuizRecord(id: string): boolean {
  const list = loadSavedNagahHootQuizzes();
  const filtered = list.filter((q) => q.id !== id);
  if (filtered.length === list.length) return false;
  const filePath = getQuizzesFilePath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(filtered, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
  return true;
}
