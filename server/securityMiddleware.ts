import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { Request, Response, NextFunction } from 'express';
import { TraineeRepo } from './data/index.ts';

export interface AuthenticatedUser {
  id: string;
  username: string;
  role: 'super_admin' | 'admin' | 'branch_manager' | 'admin_staff' | 'accountant' | 'receptionist' | 'trainer' | 'student' | 'parent' | 'general_manager';
  portalRole?: 'trainer' | 'collector' | 'dual';
  branchId?: string;
  trainerId?: string;
  traineeId?: string;
  allowedTraineeIds?: string[];
  fullName?: string;
  scope?: 'lab_student_portal_preview';
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

function isCloudflareWorkerRuntime(): boolean {
  return Boolean(
    process.env.CLOUDFLARE_WORKERS ||
    process.env.CF_PAGES ||
    typeof (globalThis as any).WebSocketPair !== 'undefined' ||
    (typeof navigator !== 'undefined' && /Cloudflare-Workers/i.test(navigator.userAgent || ''))
  );
}

let cachedFallbackSessionSecret: string | null = null;

// Lazy HMAC session secret (safe for Cloudflare Workers global scope & picks up runtime Worker secrets dynamically)
function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 24) {
    return process.env.SESSION_SECRET;
  }
  if (cachedFallbackSessionSecret) {
    return cachedFallbackSessionSecret;
  }

  const isCfWorker = isCloudflareWorkerRuntime();
  const secretCandidates = isCfWorker
    ? []
    : [
        path.join(process.cwd(), 'data', '.session_secret'),
        path.join(os.tmpdir(), 'nagah_session_secret')
      ];
  for (const p of secretCandidates) {
    try {
      if (fs.existsSync(p)) {
        const existing = fs.readFileSync(p, 'utf-8').trim();
        if (existing.length >= 32) {
          cachedFallbackSessionSecret = existing;
          return existing;
        }
      }
    } catch {}
  }

  // Never derive HMAC session signing keys solely from public client-side Firebase config values.
  const isServerlessRuntime = Boolean(
    isCfWorker || process.env.VERCEL || process.env.Cloud || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.VERCEL_ENV
  );
  const privateEnvEntropy = process.env.ADMIN_PASSCODE || process.env.GEMINI_API_KEY || process.env.FIREBASE_PRIVATE_KEY || '';

  if (isServerlessRuntime && !process.env.SESSION_SECRET) {
    console.warn('[Security] SESSION_SECRET environment variable is not set in serverless runtime. Configure SESSION_SECRET (>= 24 chars) in project Secrets for stable multi-instance sessions.');
  }

  // Only derive deterministically on serverless when a genuine private server secret exists; otherwise use CSPRNG bytes.
  const generated =
    isServerlessRuntime && privateEnvEntropy.length >= 16
      ? crypto
          .createHmac('sha256', privateEnvEntropy)
          .update(`nagah_session_v3:${process.env.VERCEL_PROJECT_ID || 'prod'}`)
          .digest('hex') +
        crypto
          .createHmac('sha256', `nagah_salt_v3:${privateEnvEntropy}`)
          .update(process.env.VERCEL_GIT_REPO_ID || 'serverless_v3')
          .digest('hex')
      : crypto.randomBytes(48).toString('hex');

  for (const p of secretCandidates) {
    try {
      const dir = path.dirname(p);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(p, generated, { mode: 0o600 });
      break;
    } catch {}
  }
  cachedFallbackSessionSecret = generated;
  return generated;
}

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

export function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isValidPrivateLanIpv4(hostname: string): boolean {
  const parts = hostname.split('.');
  if (parts.length !== 4) return false;
  const nums = parts.map((p) => (/^\d{1,3}$/.test(p) ? Number(p) : -1));
  if (nums.some((n) => n < 0 || n > 255)) return false;
  if (nums[0] === 192 && nums[1] === 168) return true;
  if (nums[0] === 10) return true;
  if (nums[0] === 172 && nums[1] >= 16 && nums[1] <= 31) return true;
  return false;
}

export function getAllowedCorsOrigin(originHeader?: string, requestHost?: string): string | null {
  if (!originHeader || typeof originHeader !== 'string') return null;
  let parsed: URL;
  try {
    parsed = new URL(originHeader);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;

  const normalizedOrigin = parsed.origin.toLowerCase();
  const explicitEnv = [
    process.env.ALLOWED_CORS_ORIGINS || '',
    process.env.APP_URL || '',
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : ''
  ]
    .join(',')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (explicitEnv.includes(normalizedOrigin)) return originHeader;

  if (requestHost && parsed.host.toLowerCase() === String(requestHost).toLowerCase()) {
    return originHeader;
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname === '[::1]' ||
    isValidPrivateLanIpv4(hostname)
  ) {
    return originHeader;
  }

  // Explicitly allow verified Cloudflare Worker & Vercel production origins (never wildcard '*' with credentials)
  const explicitAllowedHosts = new Set([
    'ngah.vercel.app',
    't.nagah.workers.dev',
    'nagah.workers.dev'
  ]);
  for (const envKey of ['CLOUDFLARE_WORKER_URL', 'PUBLIC_APP_URL', 'APP_URL', 'VERCEL_URL']) {
    const rawVal = String(process.env[envKey] || '').trim();
    if (!rawVal) continue;
    try {
      const normalized = rawVal.startsWith('http') ? rawVal : `https://${rawVal}`;
      explicitAllowedHosts.add(new URL(normalized).hostname.toLowerCase());
    } catch {}
  }

  if (parsed.protocol === 'https:' && explicitAllowedHosts.has(hostname)) {
    return originHeader;
  }

  return null;
}

function toBase64Url(str: string): string {
  return Buffer.from(str, 'utf8').toString('base64url');
}

function fromBase64Url(b64: string): string {
  return Buffer.from(b64, 'base64url').toString('utf8');
}

function normalizeRole(role: string | undefined): AuthenticatedUser['role'] {
  const r = String(role || '').toLowerCase().trim();
  if (r === 'super_admin' || r === 'admin' || r === 'general_manager') return 'super_admin';
  if (r === 'branch_manager') return 'branch_manager';
  if (r === 'admin_staff') return 'admin_staff';
  if (r === 'accountant') return 'accountant';
  if (r === 'receptionist') return 'receptionist';
  if (r === 'trainer') return 'trainer';
  if (r === 'student' || r === 'trainee') return 'student';
  if (r === 'parent') return 'parent';
  return 'student';
}

export function signSessionToken(user: {
  id: string;
  username?: string;
  role: string;
  portalRole?: 'trainer' | 'collector' | 'dual';
  branchId?: string;
  trainerId?: string;
  traineeId?: string;
  allowedTraineeIds?: string[];
  fullName?: string;
  scope?: 'lab_student_portal_preview' | 'lab_kiosk_only';
}): string {
  const now = Date.now();
  const payload = {
    id: String(user.id || ''),
    username: String(user.username || user.id || ''),
    role: normalizeRole(user.role),
    portalRole:
      user.portalRole === 'collector' || user.portalRole === 'trainer' || user.portalRole === 'dual'
        ? user.portalRole
        : undefined,
    branchId: user.branchId || 'all',
    trainerId: user.trainerId || undefined,
    traineeId: user.traineeId || undefined,
    allowedTraineeIds: Array.isArray(user.allowedTraineeIds) ? user.allowedTraineeIds : undefined,
    fullName: user.fullName || 'Ù…Ø³ØªØ®Ø¯Ù… Ø§Ù„Ù†Ø¸Ø§Ù…',
    scope:
      user.scope === 'lab_student_portal_preview' || user.scope === 'lab_kiosk_only'
        ? user.scope
        : undefined,
    iat: now,
    exp: now + TOKEN_TTL_MS
  };
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`nagah_v1.${encodedPayload}`)
    .digest('base64url');
  return `nagah_v1.${encodedPayload}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): AuthenticatedUser | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'nagah_v1') return null;

  const [, encodedPayload, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`nagah_v1.${encodedPayload}`)
    .digest('base64url');

  try {
    const a = Buffer.from(providedSig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    const parsed = JSON.parse(fromBase64Url(encodedPayload));
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.exp === 'number' && Date.now() > parsed.exp) {
      return null;
    }
    return {
      id: String(parsed.id || ''),
      username: String(parsed.username || parsed.id || ''),
      role: normalizeRole(parsed.role),
      portalRole:
        parsed.portalRole === 'collector' || parsed.portalRole === 'trainer' || parsed.portalRole === 'dual'
          ? parsed.portalRole
          : undefined,
      branchId: parsed.branchId || 'all',
      trainerId: parsed.trainerId,
      traineeId: parsed.traineeId,
      allowedTraineeIds: Array.isArray(parsed.allowedTraineeIds) ? parsed.allowedTraineeIds : undefined,
      fullName: parsed.fullName || 'Ù…Ø³ØªØ®Ø¯Ù… Ø§Ù„Ù†Ø¸Ø§Ù…',
      scope:
        parsed.scope === 'lab_student_portal_preview' || parsed.scope === 'lab_kiosk_only'
          ? parsed.scope
          : undefined
    };
  } catch {
    return null;
  }
}

/**
 * Cryptographic Auth Middleware:
 * - Verifies HMAC-SHA256 Bearer token.
 * - NEVER defaults unauthenticated requests to super_admin.
 * - NEVER trusts raw spoofable x-user-role headers.
 */
export function authMiddleware(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    const verified = verifySessionToken(token);
    if (verified) {
      req.user = verified;
    }
  }
  next();
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø£ÙˆÙ„Ø§Ù‹ Ù„Ù„ÙˆØµÙˆÙ„ Ø¥Ù„Ù‰ Ù‡Ø°Ù‡ Ø§Ù„Ø®Ø¯Ù…Ø© (401 Unauthorized)'
    });
  }
  return next();
}

export function requireRole(allowedRoles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: '401 Unauthorized: ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø£ÙˆÙ„Ø§Ù‹'
      });
    }
    if (req.user.scope === 'lab_student_portal_preview' || req.user.scope === 'lab_kiosk_only') {
      return res.status(403).json({
        success: false,
        error: '403 Forbidden: Ø¬Ù„Ø³Ø© Ø§Ù„Ù…Ø¹Ù…Ù„ Ù…Ø¹Ø²ÙˆÙ„Ø© ÙˆÙ„Ø§ ÙŠÙ…ÙƒÙ†Ù‡Ø§ Ø§Ù„ÙˆØµÙˆÙ„ Ù„Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù†Ø¸Ø§Ù…'
      });
    }
    const normalizedAllowed = allowedRoles.map(r => r.toLowerCase());
    if (
      normalizedAllowed.includes('all') ||
      req.user.role === 'super_admin' ||
      normalizedAllowed.includes(req.user.role)
    ) {
      return next();
    }
    return res.status(403).json({
      success: false,
      error: '403 Forbidden: Ù„ÙŠØ³ Ù„Ø¯ÙŠÙƒ ØµÙ„Ø§Ø­ÙŠØ© Ù„Ù„ÙˆØµÙˆÙ„ Ø¥Ù„Ù‰ Ù‡Ø°Ø§ Ø§Ù„Ù…ÙˆØ±Ø¯'
    });
  };
}

export const STAFF_ROLES = ['super_admin', 'admin', 'branch_manager', 'admin_staff', 'accountant', 'receptionist'];
export const LAB_OPERATIONAL_ROLES = [...STAFF_ROLES, 'trainer'];
export const ADMIN_FINANCE_ROLES = ['super_admin', 'admin', 'branch_manager', 'accountant'];

export function isStaffUser(req: AuthenticatedRequest): boolean {
  return Boolean(req.user && STAFF_ROLES.includes(req.user.role));
}

export interface SubstituteAssignmentRecord {
  id: string;
  substituteTrainerId: string;
  substituteTrainerName?: string;
  originalTrainerId?: string;
  originalTrainerName?: string;
  groupIds: string[];
  scope: 'single_session' | 'full_day' | 'date_range';
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  sessionTitle?: string;
  notes?: string;
  allowGradingAndPoints?: boolean;
  allowReopenLater?: boolean;
  status: 'active' | 'revoked' | 'completed';
  expiresAt?: string; // optional YYYY-MM-DD
  createdByName?: string;
  createdAt: string;
}

let substituteAssignmentsLookup: (() => SubstituteAssignmentRecord[]) | null = null;

export function registerSubstituteLookup(fn: () => SubstituteAssignmentRecord[]) {
  substituteAssignmentsLookup = fn;
}

export function isSubstituteAssignmentCurrentlyActive(a: SubstituteAssignmentRecord, todayStr?: string): boolean {
  if (!a || a.status !== 'active') return false;
  const today = todayStr || new Date().toISOString().slice(0, 10);
  if (a.startDate && today < a.startDate) return false;
  if (a.expiresAt && today > a.expiresAt) return false;
  if (a.endDate && today > a.endDate) {
    return a.allowReopenLater !== false;
  }
  return true;
}

export function getActiveSubstituteAssignmentsForTrainer(trainerId: string): SubstituteAssignmentRecord[] {
  if (!trainerId || !substituteAssignmentsLookup) return [];
  const all = substituteAssignmentsLookup() || [];
  const today = new Date().toISOString().slice(0, 10);
  return all.filter(
    (a) => a && a.substituteTrainerId === trainerId && isSubstituteAssignmentCurrentlyActive(a, today)
  );
}

export function getActiveSubstituteGroupIdsForTrainer(trainerId: string): Set<string> {
  const ids = new Set<string>();
  for (const a of getActiveSubstituteAssignmentsForTrainer(trainerId)) {
    if (Array.isArray(a.groupIds)) {
      for (const gid of a.groupIds) {
        if (gid) ids.add(String(gid));
      }
    }
  }
  return ids;
}

export function isGroupOwnedByTrainer(trainerId: string, group: any, courses?: any[]): boolean {
  if (!trainerId || !group) return false;
  if (group.trainerId === trainerId) return true;
  if (Array.isArray(group.trainerIds) && group.trainerIds.includes(trainerId)) return true;
  if (group.id && getActiveSubstituteGroupIdsForTrainer(trainerId).has(String(group.id))) return true;
  if (Array.isArray(courses)) {
    const course = courses.find(c => c.id === group.courseId);
    if (course && course.trainerId === trainerId) return true;
  }
  return false;
}

export function isTraineeOwnedByTrainer(trainerId: string, trainee: any, groups?: any[]): boolean {
  if (!trainerId || !trainee) return false;
  if (trainee.trainerId === trainerId) return true;
  const subGroupIds = getActiveSubstituteGroupIdsForTrainer(trainerId);
  const trainerGroupIds = new Set(
    (groups || [])
      .filter(g => g.trainerId === trainerId || (Array.isArray(g.trainerIds) && g.trainerIds.includes(trainerId)) || (g.id && subGroupIds.has(String(g.id))))
      .map(g => g.id)
  );
  for (const gid of subGroupIds) trainerGroupIds.add(gid);
  if (trainee.groupId && trainerGroupIds.has(trainee.groupId)) return true;
  if (Array.isArray(trainee.groupIds) && trainee.groupIds.some((gid: string) => trainerGroupIds.has(gid))) return true;
  // Reject explicit single-trainer assignment outside shared/substitute trainer groups
  if (trainee.trainerId && trainee.trainerId !== trainerId) return false;
  return false;
}

/**
 * Portal Ownership Guard (Prevents IDOR across Student / Parent / Trainer Portals):
 * - Allows authenticated staff roles (super_admin, admin, branch_manager, etc.).
 * - Allows portal users ONLY when their signed token matches the expected portal role
 *   AND owns the target traineeId/trainerId (when getTargetId returns a non-empty ID).
 */
export function requirePortalOrStaff(
  expectedRole: 'student' | 'parent' | 'trainer',
  getTargetId?: (req: Request) => string | undefined
) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        error: '401 Unauthorized: Ø§Ù†ØªÙ‡Øª Ø¬Ù„Ø³Ø© Ø§Ù„Ø¨ÙˆØ§Ø¨Ø©ØŒ ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ù…Ø¬Ø¯Ø¯Ø§Ù‹'
      });
    }

    // Hard isolation: lab kiosk passwordless check-in tokens cannot change passwords, edit profiles, or access full portal refresh
    if (user.scope === 'lab_kiosk_only') {
      const blockedKioskPaths = ['change-password', 'update-profile', 'session-refresh', 'link-child'];
      if (expectedRole !== 'student' || blockedKioskPaths.some((seg) => req.path.includes(seg))) {
        return res.status(403).json({
          success: false,
          error: '403 Forbidden: Ø¬Ù„Ø³Ø© Ø¬Ù‡Ø§Ø² Ø§Ù„Ù…Ø¹Ù…Ù„ Ù…Ø®ØµØµØ© Ù„Ø£Ù†Ø´Ø·Ø© Ø§Ù„Ø­ØµØ© ÙÙ‚Ø· â€” ÙŠØ±Ø¬Ù‰ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø¨ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ù…Ù† Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ø·Ø§Ù„Ø¨ Ù„Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ø­Ø³Ø§Ø¨'
        });
      }
    }

    // Hard isolation: lab student-portal preview tokens are strictly scoped to read-only student preview inside /lab
    if (user.scope === 'lab_student_portal_preview') {
      if (expectedRole !== 'student' || (req.method !== 'GET' && !req.path.includes('trainer-student-portal-switch'))) {
        return res.status(403).json({
          success: false,
          error: '403 Forbidden: Ù‡Ø°Ù‡ Ø§Ù„Ø¬Ù„Ø³Ø© Ù„Ù„Ù…Ø¹Ø§ÙŠÙ†Ø© Ø¯Ø§Ø®Ù„ Ø§Ù„Ù…Ø¹Ù…Ù„ ÙÙ‚Ø· ÙˆÙ„Ø§ ÙŠÙØ³Ù…Ø­ Ø¨Ø§Ù„ØªØ¹Ø¯ÙŠÙ„ Ø£Ùˆ Ø§Ù„Ø§Ù†ØªÙ‚Ø§Ù„ Ù„Ø¨ÙˆØ§Ø¨Ø§Øª Ø£Ø®Ø±Ù‰'
        });
      }
    }

    // Admin/staff members have authorized access
    if (STAFF_ROLES.includes(user.role)) {
      return next();
    }

    if (user.role !== expectedRole) {
      return res.status(403).json({
        success: false,
        error: '403 Forbidden: Ù„ÙŠØ³ Ù„Ø¯ÙŠÙƒ ØµÙ„Ø§Ø­ÙŠØ© Ù„Ù„ÙˆØµÙˆÙ„ Ø¥Ù„Ù‰ Ù‡Ø°Ø§ Ø§Ù„Ø­Ø³Ø§Ø¨'
      });
    }

    const targetId = getTargetId ? String(getTargetId(req) || '').trim() : '';
    if (targetId) {
      if (expectedRole === 'student') {
        const owns =
          user.traineeId === targetId ||
          user.id === targetId ||
          user.username.toLowerCase() === targetId.toLowerCase() ||
          Boolean(user.allowedTraineeIds?.includes(targetId));
        if (!owns) {
          return res.status(403).json({
            success: false,
            error: '403 Forbidden: Ù„Ø§ ÙŠÙ…ÙƒÙ†Ùƒ ØªØ¹Ø¯ÙŠÙ„ Ø£Ùˆ Ø¹Ø±Ø¶ Ø¨ÙŠØ§Ù†Ø§Øª Ø·Ø§Ù„Ø¨ Ø¢Ø®Ø±'
          });
        }
      } else if (expectedRole === 'parent') {
        const owns =
          user.traineeId === targetId ||
          Boolean(user.allowedTraineeIds?.includes(targetId));
        if (!owns) {
          return res.status(403).json({
            success: false,
            error: '403 Forbidden: Ù‡Ø°Ø§ Ø§Ù„Ø·Ø§Ù„Ø¨ ØºÙŠØ± Ù…Ø±ØªØ¨Ø· Ø¨Ø­Ø³Ø§Ø¨ ÙˆÙ„ÙŠ Ø§Ù„Ø£Ù…Ø± Ø§Ù„Ø­Ø§Ù„ÙŠ'
          });
        }
      } else if (expectedRole === 'trainer') {
        const owns =
          user.trainerId === targetId ||
          user.id === targetId ||
          user.username.toLowerCase() === targetId.toLowerCase();
        if (!owns) {
          return res.status(403).json({
            success: false,
            error: '403 Forbidden: Ù„Ø§ ÙŠÙ…ÙƒÙ†Ùƒ Ø§Ù„ÙˆØµÙˆÙ„ Ø¥Ù„Ù‰ Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ø¯Ø±Ø¨ Ø¢Ø®Ø±'
          });
        }
      }
    }

    return next();
  };
}

// Lightweight in-memory sliding window rate limiter for auth / passcode brute-force protection
export function createRateLimiter(maxRequests = 12, windowMs = 5 * 60 * 1000) {
  const buckets = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
      req.socket?.remoteAddress ||
      'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || now > existing.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      // Periodic cleanup to avoid unbounded memory growth
      if (buckets.size > 2000) {
        for (const [k, v] of buckets.entries()) {
          if (now > v.resetAt) buckets.delete(k);
        }
      }
      return next();
    }

    existing.count += 1;
    if (existing.count > maxRequests) {
      const retrySec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      return res.status(429).json({
        success: false,
        error: `ØªÙ… ØªØ¬Ø§ÙˆØ² Ø¹Ø¯Ø¯ Ø§Ù„Ù…Ø­Ø§ÙˆÙ„Ø§Øª Ø§Ù„Ù…Ø³Ù…ÙˆØ­ Ø¨Ù‡Ø§. ÙŠØ±Ø¬Ù‰ Ø§Ù„Ø§Ù†ØªØ¸Ø§Ø± ${retrySec} Ø«Ø§Ù†ÙŠØ© ÙˆØ§Ù„Ù…Ø­Ø§ÙˆÙ„Ø© Ù…Ø¬Ø¯Ø¯Ø§Ù‹.`
      });
    }
    return next();
  };
}

export function normalizePortalDigits(str: string): string {
  if (!str) return '';
  const arabicNumbers = ['Ù ', 'Ù¡', 'Ù¢', 'Ù£', 'Ù¤', 'Ù¥', 'Ù¦', 'Ù§', 'Ù¨', 'Ù©'];
  const persianNumbers = ['Û°', 'Û±', 'Û²', 'Û³', 'Û´', 'Ûµ', 'Û¶', 'Û·', 'Û¸', 'Û¹'];
  return String(str)
    .replace(/[Ù -Ù©]/g, d => String(arabicNumbers.indexOf(d)))
    .replace(/[Û°-Û¹]/g, d => String(persianNumbers.indexOf(d)))
    .trim();
}

export function cleanPortalPhoneDigits(phone: string): string {
  if (!phone) return '';
  let digits = normalizePortalDigits(phone).replace(/\D/g, '');
  if (digits.startsWith('0020')) digits = digits.slice(4);
  else if (digits.startsWith('20') && digits.length >= 11) digits = digits.slice(2);
  return digits;
}

export function portalPhonesMatch(a: string, b: string): boolean {
  const da = cleanPortalPhoneDigits(a);
  const dbDigits = cleanPortalPhoneDigits(b);
  if (da.length < 8 || dbDigits.length < 8) return false;
  return (
    da === dbDigits ||
    da.slice(-10) === dbDigits.slice(-10) ||
    da.endsWith(dbDigits) ||
    dbDigits.endsWith(da)
  );
}

export function hashPortalSecret(secret: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(secret).trim(), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPortalSecret(
  provided: string,
  storedHash?: string,
  legacyPlain?: string
): { valid: boolean; needsUpgrade: boolean } {
  const candidate = normalizePortalDigits(String(provided || '')).trim();
  const rawCandidate = String(provided || '').trim();
  if (!rawCandidate) return { valid: false, needsUpgrade: false };

  const hash = String(storedHash || '').trim();
  if (hash) {
    if (hash.startsWith('scrypt$')) {
      const parts = hash.split('$');
      if (parts.length === 3) {
        const [, salt, expectedHex] = parts;
        try {
          const derived = crypto.scryptSync(rawCandidate, salt, 64);
          const expected = Buffer.from(expectedHex, 'hex');
          if (derived.length === expected.length && crypto.timingSafeEqual(derived, expected)) {
            return { valid: true, needsUpgrade: false };
          }
          if (candidate !== rawCandidate) {
            const derivedNorm = crypto.scryptSync(candidate, salt, 64);
            if (derivedNorm.length === expected.length && crypto.timingSafeEqual(derivedNorm, expected)) {
              return { valid: true, needsUpgrade: false };
            }
          }
        } catch {}
      }
      return { valid: false, needsUpgrade: false };
    }
    const shaHash = crypto.createHash('sha256').update(rawCandidate + '_success_v7_salt').digest('hex');
    if (constantTimeEqual(shaHash, hash)) {
      return { valid: true, needsUpgrade: true };
    }
  }

  const plain = String(legacyPlain || '').trim();
  if (plain && (constantTimeEqual(rawCandidate, plain) || constantTimeEqual(candidate, normalizePortalDigits(plain)))) {
    return { valid: true, needsUpgrade: true };
  }

  return { valid: false, needsUpgrade: false };
}

export function sanitizeTraineeDTO(trainee: any, role: string) {
  if (!trainee) return null;
  const hasPassword = Boolean(
    (trainee.portalPasswordHash && String(trainee.portalPasswordHash).trim()) ||
    (trainee.portalPassword && String(trainee.portalPassword).trim())
  );
  const hasParentPassword = Boolean(
    (trainee.parentPortalPasswordHash && String(trainee.parentPortalPasswordHash).trim()) ||
    (trainee.parentPortalPassword && String(trainee.parentPortalPassword).trim())
  );
  const sanitized = {
    ...trainee,
    hasPassword,
    hasParentPassword
  };

  delete sanitized.portalPassword;
  delete sanitized.portalPasswordHash;
  delete sanitized.parentPortalPassword;
  delete sanitized.parentPortalPasswordHash;
  delete sanitized.portalResetOtpHash;
  delete sanitized.portalResetOtpExpiresAt;
  delete sanitized.parentResetOtpHash;
  delete sanitized.parentResetOtpExpiresAt;

  if (role === 'student' || role === 'parent' || role === 'trainer' || role === 'collector') {
    delete sanitized.nationalId;
    delete sanitized.parentNationalId;
    delete sanitized.careNotes;
    if (role === 'trainer' || role === 'collector') {
      delete sanitized.feeAmount;
      delete sanitized.discountAmount;
      delete sanitized.netAmount;
      delete sanitized.paidAmount;
      delete sanitized.remainingAmount;
      delete sanitized.creditBalance;
      delete sanitized.payments;
      delete sanitized.paidMonths;
      delete sanitized.paymentMethod;
      delete sanitized.receiptNumber;
    }
  }
  return sanitized;
}

export async function runDataIntegrityAudit() {
  try {
    const trainees = await TraineeRepo.getAll();
    let testCount = 0;
    let reviewCount = 0;
    let financialDiscrepancies = 0;
    let validCount = 0;

    for (const t of trainees) {
      let needsReview = false;
      let isTest = false;
      let reviewReason = '';

      const nameStr = (t.fullName || '').toLowerCase();
      const codeStr = (t.code || t.studentCode || '').toLowerCase();
      if (
        nameStr.includes('test') ||
        nameStr.includes('ØªØ¬Ø±ÙŠØ¨ÙŠ') ||
        nameStr.includes('demo') ||
        nameStr.includes('sample') ||
        nameStr.includes('Cloud') ||
        codeStr.includes('test')
      ) {
        isTest = true;
        testCount++;
      }

      const fee = Number(t.feeAmount) || 0;
      const discount = Number(t.discountAmount) || 0;
      const net = Math.max(0, fee - discount);
      const paid = Number(t.paidAmount) || 0;
      let remaining = net - paid;
      let creditBalance = 0;

      if (paid > net) {
        creditBalance = paid - net;
        remaining = 0;
      }

      if (Math.abs((t.netAmount ?? net) - net) > 1 || Math.abs((t.remainingAmount ?? remaining) - remaining) > 1) {
        financialDiscrepancies++;
        needsReview = true;
        reviewReason += 'financial_discrepancy; ';
      }

      if (t.birthDate) {
        const birthYear = new Date(t.birthDate).getFullYear();
        const currentYear = new Date().getFullYear();
        const age = currentYear - birthYear;
        const gradeName = (t.grade || '').toLowerCase();
        if ((gradeName.includes('Ø§Ù„Ø±Ø§Ø¨Ø¹') && (age < 8 || age > 13)) || (gradeName.includes('Ø§Ù„Ø«Ø§Ù†ÙˆÙŠ') && age < 13)) {
          needsReview = true;
          reviewReason += 'birth_date_age_grade_mismatch; ';
        }
      }

      if (needsReview) {
        reviewCount++;
      } else if (!isTest) {
        validCount++;
      }

      await TraineeRepo.update(t.id, {
        isTestRecord: isTest,
        creditBalance,
        dataValidationStatus: needsReview ? 'needs_review' : 'verified',
        reviewReason: reviewReason || undefined,
        netAmount: net,
        remainingAmount: remaining
      });
    }

    return {
      total: trainees.length,
      validCount,
      testCount,
      reviewCount,
      financialDiscrepancies
    };
  } catch (err) {
    console.error('[DataIntegrityAudit] Error:', err);
    return null;
  }
}
