import fs from 'fs';
import path from 'path';
import { Router, Request, Response } from 'express';
import {
  AuthenticatedRequest,
  requireAuth,
  requireRole,
  createRateLimiter,
  signSessionToken,
  constantTimeEqual,
  LAB_OPERATIONAL_ROLES,
  ADMIN_FINANCE_ROLES
} from './securityMiddleware.ts';
import { db, hashPassword } from './db.ts';
import {
  setStudentScreenFrameHttpAsync,
  requestStudentScreenHttp,
  replyToStudentHttp,
  pushSignedCommandToAgentWs,
  isLabAgentWsOnline
} from './labWs.ts';
import {
  createIdempotencyGuard,
  loadSavedNagahHootQuizzes,
  saveNagahHootQuizRecord,
  deleteNagahHootQuizRecord,
  SavedNagahHootQuiz
} from './idempotencyStore.ts';
import {
  getQuotaDashboardSummary,
  updateQuotaPolicy,
  recordStudentQuotaUsage,
  QuotaOperationType,
  QuotaSourceChannel
} from './quotaBudgetEngine.ts';
import {
  getLabConnectionPolicy,
  updateLabConnectionPolicy,
  registerLabAgentDevice,
  autoEnrollLabAgentDevice,
  renameLabAgentDevice,
  syncLabAgentsHubFromCloud,
  persistLabAgentsHubToCloud,
  touchLabAgentSession,
  authenticateLabAgentToken,
  revokeLabAgentDevice,
  deleteLabAgentDevice,
  processLabAgentHeartbeat,
  enqueueSignedLabCommand,
  acknowledgeLabCommandExecution,
  listLabAgentsSummary,
  getLabAgentReleaseManifest,
  getAllDesktopReleaseManifests,
  getLiveDesktopReleaseManifests,
  normalizeDesktopAppRole,
  CanonicalDesktopApp,
  appendLabAudit,
  DesktopAppRole,
  LabAgentCommandType
} from './labAgentHub.ts';
import {
  listBranchSecurityProfiles,
  provisionBranchEcosystem,
  rotateBranchApiKey,
  startRemoteBranchGatewaySession,
  closeRemoteBranchGatewaySession,
  listRemoteBranchGatewaySessions,
  createExpiringTestAccessAccount,
  listTestAccessAccounts,
  updateTemporaryAccessAccount,
  toggleTemporaryAccessStatus,
  approveTemporaryAccessEntry,
  verifyTemporaryAccessCode,
  isTempCodeSyntax,
  getTempAccessAccountByCode,
  findActiveTempAccessByPhone,
  markTempAccessPromoted,
  checkoutTemporaryAccessSession,
  revokeTestAccessAccount,
  recordSandboxActivity,
  reconcileEntitySync,
  listSyncConflicts,
  resolveSyncConflictRecord,
  recordLabSubmission,
  listLabSubmissions,
  getQuickUnlockConfig,
  updateQuickUnlockConfig,
  verifyQuickUnlockCode,
  getLabLockPauseState,
  setLabLockPauseState,
  TemporaryAccessRole,
  TemporaryPassMode
} from './branchGatewayAndTestStore.ts';
import { TraineeRepo, AttendanceRepo, TrainerRepo } from './data/index.ts';
import {
  allocateNextTraineeCode,
  shouldSyncLabToCloud,
  patchLabCloudState
} from './firestoreStorage.ts';
import { computeSubstituteLecturePayout } from '../src/utils/trainerSplitUtils.ts';

interface PracticeAttemptRecord {
  id: string;
  idempotencyKey?: string;
  studentId?: string;
  studentCode: string;
  studentName?: string;
  groupId?: string;
  branchId?: string;
  gradeKey: string;
  packId: string;
  lessonId: string;
  lessonTitle?: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  source: QuotaSourceChannel;
  submittedAt: string;
}

function getPracticeAttemptsFile(): string {
  const dir = (process.env.NAGAH_LOCAL_DATA_DIR || '').trim() || path.join(process.cwd(), 'data');
  return path.join(dir, 'practice-attempts.json');
}

function loadPracticeAttempts(): PracticeAttemptRecord[] {
  try {
    const file = getPracticeAttemptsFile();
    if (!fs.existsSync(file)) return [];
    const parsed = JSON.parse(fs.readFileSync(file, 'utf-8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function savePracticeAttempt(record: PracticeAttemptRecord): PracticeAttemptRecord[] {
  const list = loadPracticeAttempts();
  if (record.idempotencyKey && list.some((r) => r.idempotencyKey === record.idempotencyKey)) {
    return list;
  }
  list.unshift(record);
  const trimmed = list.slice(0, 2000);
  const file = getPracticeAttemptsFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(trimmed, null, 2), 'utf-8');
  fs.renameSync(tmp, file);
  return trimmed;
}

const agentHeartbeatLimiter = createRateLimiter(120, 60 * 1000);
const practiceAttemptIdempotency = createIdempotencyGuard({ scope: 'practice_attempt', enableShortPayloadDedup: true });
const quizSaveIdempotency = createIdempotencyGuard({ scope: 'nagahhoot_quiz' });

export function mountPlatformExtensionRoutes(apiRouter: Router) {
  // =========================================================================
  // 1. NAGAHHOOT PERSISTENT CUSTOM QUIZZES
  // =========================================================================
  apiRouter.get('/nagahhoot/quizzes', requireRole(LAB_OPERATIONAL_ROLES), (_req: AuthenticatedRequest, res: Response) => {
    const quizzes = loadSavedNagahHootQuizzes();
    return res.json({ success: true, quizzes });
  });

  apiRouter.post('/nagahhoot/quizzes', requireRole(LAB_OPERATIONAL_ROLES), quizSaveIdempotency, (req: AuthenticatedRequest, res: Response) => {
    const { id, title, subject, gradeKey, description, defaultTimeLimit, questions } = req.body || {};
    const cleanTitle = String(title || '').trim();
    if (!cleanTitle || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ success: false, error: 'Ø¹Ù†ÙˆØ§Ù† Ø§Ù„Ù…Ø³Ø§Ø¨Ù‚Ø© ÙˆÙ‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø£Ø³Ø¦Ù„Ø© Ù…Ø·Ù„ÙˆØ¨Ø© Ù„Ù„Ø­ÙØ¸ Ø§Ù„Ø¯Ø§Ø¦Ù….' });
    }
    const nowIso = new Date().toISOString();
    const quiz: SavedNagahHootQuiz = {
      id: String(id || `nhq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`),
      title: cleanTitle.slice(0, 140),
      subject: subject ? String(subject).slice(0, 80) : undefined,
      gradeKey: gradeKey ? String(gradeKey).slice(0, 40) : undefined,
      description: description ? String(description).slice(0, 400) : undefined,
      defaultTimeLimit: Number(defaultTimeLimit) || 20,
      questions,
      createdById: req.user?.id,
      createdByName: req.user?.fullName || req.user?.username,
      createdAt: nowIso,
      updatedAt: nowIso
    };
    const quizzes = saveNagahHootQuizRecord(quiz);
    return res.json({ success: true, quiz, quizzes });
  });

  apiRouter.delete('/nagahhoot/quizzes/:id', requireRole(LAB_OPERATIONAL_ROLES), (req: AuthenticatedRequest, res: Response) => {
    const ok = deleteNagahHootQuizRecord(String(req.params.id || ''));
    if (!ok) {
      return res.status(404).json({ success: false, error: 'Ø§Ù„Ù…Ø³Ø§Ø¨Ù‚Ø© Ø§Ù„Ù…Ø­ÙÙˆØ¸Ø© ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©.' });
    }
    return res.json({ success: true, quizzes: loadSavedNagahHootQuizzes() });
  });

  // =========================================================================
  // 2. PRACTICE HUB SCORE SYNC (VISIBLE TO TRAINER & ADMIN)
  // =========================================================================
  apiRouter.post('/practice/record-attempt', requireAuth, practiceAttemptIdempotency, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body || {};
    const studentCode = String(body.studentCode || req.user?.username || '').trim().toUpperCase();
    const lessonId = String(body.lessonId || '').trim();
    if (!studentCode || !lessonId) {
      return res.status(400).json({ success: false, error: 'ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ ÙˆÙ…Ø¹Ø±Ù Ø§Ù„Ø¯Ø±Ø³ Ù…Ø·Ù„ÙˆØ¨Ø§Ù† Ù„Ø­ÙØ¸ Ù†ØªÙŠØ¬Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨.' });
    }
    const score = Math.max(0, Number(body.score) || 0);
    const totalQuestions = Math.max(1, Number(body.totalQuestions) || 1);
    const percentage = Math.min(100, Math.round((score / totalQuestions) * 100));
    const source: QuotaSourceChannel = body.source === 'lab' ? 'lab' : 'home';

    recordStudentQuotaUsage({
      studentId: body.studentId || req.user?.traineeId,
      studentCode,
      groupId: body.groupId,
      branchId: body.branchId || req.user?.branchId,
      source,
      operation: 'write',
      units: 1,
      critical: true,
      endpoint: '/api/practice/record-attempt'
    });

    const record: PracticeAttemptRecord = {
      id: `pa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      idempotencyKey: String(req.headers['x-idempotency-key'] || body.idempotencyKey || `${studentCode}:${lessonId}:${score}:${totalQuestions}:${Date.now()}`),
      studentId: body.studentId || req.user?.traineeId,
      studentCode,
      studentName: body.studentName || req.user?.fullName,
      groupId: body.groupId,
      branchId: body.branchId || req.user?.branchId,
      gradeKey: String(body.gradeKey || 'general'),
      packId: String(body.packId || 'general'),
      lessonId,
      lessonTitle: body.lessonTitle ? String(body.lessonTitle).slice(0, 140) : undefined,
      score,
      totalQuestions,
      percentage,
      source,
      submittedAt: new Date().toISOString()
    };

    savePracticeAttempt(record);
    return res.json({ success: true, attempt: record });
  });

  apiRouter.get('/practice/attempts', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const all = loadPracticeAttempts();
    const user = req.user!;
    const studentCodeFilter = String(req.query.studentCode || '').trim().toUpperCase();
    const gradeFilter = String(req.query.gradeKey || '').trim();
    let filtered = all;

    if (user.role === 'student') {
      const ownCode = String(user.username || '').trim().toUpperCase();
      filtered = filtered.filter((a) => a.studentCode === ownCode || a.studentId === user.traineeId);
    } else if (user.role === 'parent') {
      const allowed = new Set(user.allowedTraineeIds || (user.traineeId ? [user.traineeId] : []));
      filtered = filtered.filter((a) => (a.studentId && allowed.has(a.studentId)));
    } else if (studentCodeFilter) {
      filtered = filtered.filter((a) => a.studentCode === studentCodeFilter);
    }

    if (gradeFilter) {
      filtered = filtered.filter((a) => a.gradeKey === gradeFilter);
    }
    return res.json({ success: true, attempts: filtered.slice(0, 200) });
  });

  // =========================================================================
  // 3. WINDOWS LAB AGENT HUB â€” REGISTRATION, POLICY, COMMANDS, RELEASES
  // =========================================================================
  apiRouter.get('/lab-agents/manifest', async (req: Request, res: Response) => {
    const appParam = String(req.query.app || 'nagah_lab').toLowerCase();
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const skipLive = req.query.live === '0' || req.query.live === 'false';

    if (skipLive) {
      const allApps = getAllDesktopReleaseManifests();
      const canonical = normalizeDesktopAppRole(appParam === 'all' ? 'nagah_lab' : appParam);
      return res.json({
        success: true,
        manifest: appParam === 'all' ? allApps.nagah_lab : allApps[canonical],
        apps: allApps,
        aliases: {
          admin: allApps.nagah,
          student: allApps.nagah_lab,
          lab: allApps.nagah_lab,
          teacher: allApps.nagah_tr,
          trainer: allApps.nagah_tr,
          accountant: allApps.nagah_tr,
          tr: allApps.nagah_tr
        },
        githubSynced: false
      });
    }

    const live = await getLiveDesktopReleaseManifests(forceRefresh);
    const canonical: CanonicalDesktopApp = normalizeDesktopAppRole(appParam === 'all' ? 'nagah_lab' : appParam);
    return res.json({
      success: true,
      manifest: appParam === 'all' ? live.apps.nagah_lab : live.apps[canonical],
      apps: live.apps,
      aliases: live.aliases,
      githubSynced: live.githubSynced,
      checkedAt: live.checkedAt,
      latestReleaseTag: live.latestReleaseTag,
      githubError: live.error
    });
  });

  // Direct per-role release check endpoint used by DesktopUpdateCenterModal & Windows Lab Agent shell
  apiRouter.get('/lab-agents/release/:role', async (req: Request, res: Response) => {
    const rawRole = String(req.params.role || 'nagah').toLowerCase();
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const skipLive = req.query.live === '0' || req.query.live === 'false';
    const canonical: CanonicalDesktopApp = normalizeDesktopAppRole(rawRole);

    if (skipLive) {
      const allApps = getAllDesktopReleaseManifests();
      const target = allApps[canonical];
      return res.json({
        success: true,
        role: canonical,
        ...target,
        latestVersion: target.version,
        release: target,
        githubSynced: false
      });
    }

    const live = await getLiveDesktopReleaseManifests(forceRefresh);
    const target = live.apps[canonical];
    return res.json({
      success: true,
      role: canonical,
      ...target,
      latestVersion: target.version,
      release: target,
      githubSynced: live.githubSynced,
      checkedAt: live.checkedAt,
      latestReleaseTag: live.latestReleaseTag
    });
  });

  // Same-origin verified installer download proxy (avoids GitHub CORS errors & iframe popup blocks)
  const ALLOWED_RELEASE_HOSTS = new Set([
    'github.com',
    'objects.githubusercontent.com',
    'release-assets.githubusercontent.com',
    'github-releases.githubusercontent.com'
  ]);
  const isAllowedReleaseUrl = (rawUrl: string): URL | null => {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:') return null;
      const host = parsed.hostname.toLowerCase();
      if (!ALLOWED_RELEASE_HOSTS.has(host)) return null;
      return parsed;
    } catch {
      return null;
    }
  };

  apiRouter.get('/lab-agents/download', async (req: Request, res: Response) => {
    try {
      const appParam = String(req.query.app || 'nagah_lab').toLowerCase();
      const canonical: CanonicalDesktopApp = normalizeDesktopAppRole(appParam === 'all' ? 'nagah_lab' : appParam);
      const live = await getLiveDesktopReleaseManifests(false);
      const manifest = live.apps[canonical] as any;
      const isAvailable = Boolean(manifest?.downloadUrl) && (manifest?.hasPublishedAsset !== false || manifest?.downloadAvailable === true);
      if (!manifest || !isAvailable) {
        return res.status(404).json({
          success: false,
          error: 'Ù…Ù„Ù Ø§Ù„ØªØ«Ø¨ÙŠØª ØºÙŠØ± Ù…ØªÙˆÙØ± Ø­Ø§Ù„ÙŠØ§Ù‹ ÙÙŠ GitHub Releases.'
        });
      }

      const initialUrl = isAllowedReleaseUrl(manifest.downloadUrl);
      if (!initialUrl) {
        return res.status(400).json({
          success: false,
          error: 'Ø±Ø§Ø¨Ø· Ø§Ù„ØªÙ†Ø²ÙŠÙ„ ØºÙŠØ± Ù…ÙˆØ«Ù‚.'
        });
      }

      const safeFileName = String(manifest.fileName || `${canonical}-Setup.exe`)
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .slice(0, 120);

      // Follow up to 5 verified GitHub redirects manually to prevent open-redirect/SSRF
      let currentUrl = initialUrl;
      let upstreamResp: globalThis.Response | null = null;
      for (let hop = 0; hop < 5; hop++) {
        const resp = await fetch(currentUrl.toString(), {
          method: 'GET',
          redirect: 'manual',
          headers: {
            'User-Agent': 'Nagah-MS-Installer-Proxy/1.0',
            Accept: 'application/octet-stream, */*'
          }
        });
        if (resp.status >= 300 && resp.status < 400) {
          const loc = resp.headers.get('location');
          if (!loc) {
            return res.status(502).json({ success: false, error: 'ØªØ¹Ø°Ø± ØªØªØ¨Ø¹ Ø±Ø§Ø¨Ø· Ù…Ù„Ù Ø§Ù„ØªØ«Ø¨ÙŠØª.' });
          }
          const nextUrl = isAllowedReleaseUrl(new URL(loc, currentUrl).toString());
          if (!nextUrl) {
            return res.status(403).json({ success: false, error: 'ØªÙ… Ø­Ø¸Ø± Ø¥Ø¹Ø§Ø¯Ø© ØªÙˆØ¬ÙŠÙ‡ ØºÙŠØ± Ù…ÙˆØ«Ù‚Ø©.' });
          }
          currentUrl = nextUrl;
          continue;
        }
        upstreamResp = resp;
        break;
      }

      // On Cloud serverless functions, redirecting to the final verified signed GitHub asset URL
      // avoids Cloud's 4.5MB serverless response payload limit for ~80MB .exe installers
      if (process.env.Cloud && req.query.mode !== 'stream') {
        res.setHeader('Cache-Control', 'no-store');
        return res.redirect(302, currentUrl.toString());
      }

      if (!upstreamResp || !upstreamResp.ok || !upstreamResp.body) {
        return res.status(upstreamResp?.status || 502).json({
          success: false,
          error: 'ØªØ¹Ø°Ø± Ø¬Ù„Ø¨ Ù…Ù„Ù Ø§Ù„ØªØ«Ø¨ÙŠØª Ù…Ù† GitHub Releases.'
        });
      }

      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}"`);
      res.setHeader('Cache-Control', 'no-store');
      const contentLen = upstreamResp.headers.get('content-length');
      if (contentLen) {
        res.setHeader('Content-Length', contentLen);
      }

      const reader = upstreamResp.body.getReader();
      req.on('close', () => {
        try { reader.cancel(); } catch {}
      });
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value && !res.writableEnded) {
          if (!res.write(Buffer.from(value))) {
            await new Promise<void>((resolve) => res.once('drain', resolve));
          }
        }
      }
      if (!res.writableEnded) res.end();
    } catch (err: any) {
      if (!res.headersSent) {
        return res.status(502).json({
          success: false,
          error: 'Ø­Ø¯Ø« Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ ØªØ­Ù…ÙŠÙ„ Ù…Ù„Ù Ø§Ù„ØªØ«Ø¨ÙŠØª. Ø¬Ø±Ù‘Ø¨ ÙØªØ­ ØµÙØ­Ø© Ø§Ù„Ø¥ØµØ¯Ø§Ø±Ø§Øª.'
        });
      }
      try { res.end(); } catch {}
    }
  });

  apiRouter.get('/lab-agents/overview', requireRole(LAB_OPERATIONAL_ROLES), async (req: AuthenticatedRequest, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const requestedBranch = String(req.query.branchId || 'all');
    const userBranch = req.user?.branchId;
    // Non-admins cannot query foreign branches
    const isTopAdmin = ['super_admin', 'admin'].includes(req.user!.role);
    const effectiveBranch =
      !isTopAdmin && userBranch && userBranch !== 'all' ? userBranch : requestedBranch;
    if (!isTopAdmin && requestedBranch !== 'all' && userBranch && userBranch !== 'all' && requestedBranch !== userBranch) {
      return res.status(403).json({
        success: false,
        error: '403 Forbidden: ØºÙŠØ± Ù…ØµØ±Ø­ Ù„Ùƒ Ø¨Ø§Ù„ÙˆØµÙˆÙ„ Ø¥Ù„Ù‰ Ù…Ø¹Ù…Ù„ ÙØ±Ø¹ Ø¢Ø®Ø±.'
      });
    }
    await syncLabAgentsHubFromCloud(req.query.refresh === '1' || req.query.refresh === 'true');
    return res.json({ success: true, ...listLabAgentsSummary(effectiveBranch) });
  });

  apiRouter.put('/lab-agents/policy', requireRole(['super_admin', 'admin', 'branch_manager']), async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body || {};
    if (body.mode && !['cloud', 'local', 'dual'].includes(body.mode)) {
      return res.status(400).json({ success: false, error: 'ÙˆØ¶Ø¹ Ø§Ù„Ø§ØªØµØ§Ù„ ÙŠØ¬Ø¨ Ø£Ù† ÙŠÙƒÙˆÙ† cloud Ø£Ùˆ local Ø£Ùˆ dual ÙÙ‚Ø·.' });
    }
    await syncLabAgentsHubFromCloud(false);
    const updated = updateLabConnectionPolicy(body, {
      id: req.user!.id,
      name: req.user!.fullName || req.user!.username,
      role: req.user!.role
    });
    await persistLabAgentsHubToCloud(true);
    return res.json({ success: true, policy: updated });
  });

  apiRouter.post('/lab-agents/register', requireRole(['super_admin', 'admin', 'branch_manager']), async (req: AuthenticatedRequest, res: Response) => {
    const { deviceId, machineName, labSeatLabel, branchId, branchName, branchApiKey, labName, macAddress, ipAddress, osVersion, agentVersion, appRole } = req.body || {};
    if (!machineName || !branchId) {
      return res.status(400).json({ success: false, error: 'Ø§Ø³Ù… Ø§Ù„Ø¬Ù‡Ø§Ø² ÙˆØ§Ù„ÙØ±Ø¹ Ù…Ø·Ù„ÙˆØ¨Ø§Ù† Ù„ØªØ³Ø¬ÙŠÙ„ ÙˆÙƒÙŠÙ„ Ø§Ù„Ù…Ø¹Ù…Ù„.' });
    }
    await syncLabAgentsHubFromCloud(true);
    const result = registerLabAgentDevice({
      deviceId,
      machineName: String(machineName),
      labSeatLabel: labSeatLabel ? String(labSeatLabel) : undefined,
      branchId: String(branchId),
      branchName: branchName ? String(branchName) : undefined,
      branchApiKey: branchApiKey ? String(branchApiKey) : undefined,
      labName: String(labName || 'Ø§Ù„Ù…Ø¹Ù…Ù„ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ'),
      macAddress: macAddress ? String(macAddress) : undefined,
      ipAddress: ipAddress ? String(ipAddress) : undefined,
      osVersion: osVersion ? String(osVersion) : undefined,
      agentVersion: agentVersion ? String(agentVersion) : undefined,
      appRole: normalizeDesktopAppRole(appRole),
      actor: {
        id: req.user!.id,
        name: req.user!.fullName || req.user!.username,
        role: req.user!.role
      }
    });
    if ('error' in result) {
      return res.status(result.statusCode || 403).json({ success: false, error: result.error });
    }
    await persistLabAgentsHubToCloud(true);
    return res.json({ success: true, ...result });
  });

  apiRouter.post('/lab-agents/:deviceId/revoke', requireRole(['super_admin', 'admin', 'branch_manager']), async (req: AuthenticatedRequest, res: Response) => {
    await syncLabAgentsHubFromCloud(true);
    const ok = revokeLabAgentDevice(String(req.params.deviceId || ''), {
      id: req.user!.id,
      name: req.user!.fullName || req.user!.username,
      role: req.user!.role
    });
    if (!ok) {
      return res.status(404).json({ success: false, error: 'Ø§Ù„Ø¬Ù‡Ø§Ø² ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯.' });
    }
    await persistLabAgentsHubToCloud(true);
    return res.json({ success: true });
  });

  apiRouter.delete('/lab-agents/:deviceId', requireRole(['super_admin', 'admin', 'branch_manager']), async (req: AuthenticatedRequest, res: Response) => {
    await syncLabAgentsHubFromCloud(true);
    const ok = deleteLabAgentDevice(String(req.params.deviceId || ''), {
      id: req.user!.id,
      name: req.user!.fullName || req.user!.username,
      role: req.user!.role
    });
    if (!ok) {
      return res.status(404).json({ success: false, error: 'Ø§Ù„Ø¬Ù‡Ø§Ø² ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯.' });
    }
    await persistLabAgentsHubToCloud(true);
    return res.json({ success: true });
  });

  apiRouter.put('/lab-agents/:deviceId', requireRole(['super_admin', 'admin', 'branch_manager']), async (req: AuthenticatedRequest, res: Response) => {
    await syncLabAgentsHubFromCloud(true);
    const { machineName, labSeatLabel, labName, branchId, branchName } = req.body || {};
    const updated = renameLabAgentDevice(
      String(req.params.deviceId || ''),
      {
        machineName: machineName ? String(machineName) : undefined,
        labSeatLabel: labSeatLabel !== undefined ? String(labSeatLabel) : undefined,
        labName: labName ? String(labName) : undefined,
        branchId: branchId ? String(branchId) : undefined,
        branchName: branchName !== undefined ? String(branchName) : undefined
      },
      {
        id: req.user!.id,
        name: req.user!.fullName || req.user!.username,
        role: req.user!.role
      }
    );
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Ø§Ù„Ø¬Ù‡Ø§Ø² ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯.' });
    }
    await persistLabAgentsHubToCloud(true);
    return res.json({ success: true, device: updated });
  });

  // Zero-touch automatic enrollment for Windows Lab PCs (registers ONCE permanently by MAC/hostname)
  const autoEnrollLimiter = createRateLimiter(30, 60_000);
  apiRouter.post('/lab-agents/agent/auto-enroll', autoEnrollLimiter, async (req: AuthenticatedRequest, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    try {
      const { deviceId, deviceToken, branchApiKey, machineName, macAddress, ipAddress, osVersion, agentVersion, appRole, branchId, labName } = req.body || {};
      const cleanName = String(machineName || '').trim();
      if (!cleanName) {
        return res.status(400).json({ success: false, error: 'Ø§Ø³Ù… Ø§Ù„Ø¬Ù‡Ø§Ø² Ù…Ø·Ù„ÙˆØ¨ Ù„Ù„ØªØ³Ø¬ÙŠÙ„ Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ.' });
      }
      const branchesList: any[] = Array.isArray(db.getData().branches) ? db.getData().branches : [];
      const defaultBranch = branchesList[0];
      const resolvedBranchId = String(branchId || defaultBranch?.id || 'branch-1').trim();
      const matchedBranch = branchesList.find((b) => b && String(b.id) === resolvedBranchId) || defaultBranch;

      const remoteIp = String(req.socket?.remoteAddress || req.ip || '').replace(/^::ffff:/, '');
      const isPrivateLanRequest =
        !process.env.Cloud &&
        (remoteIp === '127.0.0.1' ||
          remoteIp === '::1' ||
          /^192\.168\.\d{1,3}\.\d{1,3}$/.test(remoteIp) ||
          /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(remoteIp) ||
          /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(remoteIp));
      const isAuthorizedStaff = Boolean(req.user && LAB_OPERATIONAL_ROLES.includes(req.user.role));

      const enrolled = await autoEnrollLabAgentDevice({
        deviceId: deviceId ? String(deviceId) : undefined,
        deviceToken: deviceToken ? String(deviceToken) : undefined,
        branchApiKey: branchApiKey ? String(branchApiKey) : undefined,
        isAuthorizedStaff,
        isPrivateLanRequest,
        machineName: cleanName,
        macAddress: macAddress ? String(macAddress) : undefined,
        ipAddress: ipAddress ? String(ipAddress) : undefined,
        osVersion: osVersion ? String(osVersion) : undefined,
        agentVersion: agentVersion ? String(agentVersion) : undefined,
        appRole: normalizeDesktopAppRole(appRole),
        branchId: resolvedBranchId,
        branchName: matchedBranch?.name || 'Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ',
        labName: labName ? String(labName) : 'Ø§Ù„Ù…Ø¹Ù…Ù„ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ'
      });
      return res.json({ success: true, ...enrolled });
    } catch (err: any) {
      const code = Number(err?.statusCode) || 500;
      return res.status(code).json({ success: false, error: err?.message || 'ØªØ¹Ø°Ø± Ø§Ù„ØªØ³Ø¬ÙŠÙ„ Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ Ù„Ù„Ø¬Ù‡Ø§Ø².' });
    }
  });

  apiRouter.post('/lab-agents/:deviceId/commands', requireRole(LAB_OPERATIONAL_ROLES), async (req: AuthenticatedRequest, res: Response) => {
    const allowedCommands: LabAgentCommandType[] = [
      'lock_session',
      'unlock_session',
      'focus_lock',
      'focus_unlock',
      'sign_out_student',
      'start_session',
      'end_session',
      'restart_pc',
      'shutdown_pc',
      'sleep_pc',
      'notify_student',
      'set_allowed_apps',
      'update_policy',
      'trigger_update',
      'collect_diagnostics',
      'request_screen_share',
      'remote_control_start',
      'remote_control_stop',
      'remote_mouse_move',
      'remote_mouse_click',
      'remote_mouse_wheel',
      'remote_key_press',
      'launch_approved_app',
      'install_package',
      'distribute_file',
      'collect_file',
      'broadcast_screen_start',
      'broadcast_screen_stop'
    ];
    const type = String(req.body?.type || '') as LabAgentCommandType;
    if (!allowedCommands.includes(type)) {
      return res.status(400).json({ success: false, error: 'Ù†ÙˆØ¹ Ø§Ù„Ø£Ù…Ø± ØºÙŠØ± Ù…Ø¯Ø¹ÙˆÙ….' });
    }
    // Block accountants & non-teaching staff from operating lab commands
    if (req.user!.role === 'accountant' || req.user!.portalRole === 'collector') {
      return res.status(403).json({ success: false, error: '403 Forbidden: Ø¯ÙˆØ± Ø§Ù„Ù…Ø­Ø§Ø³Ø¨ Ù…Ù‚ØªØµØ± Ø¹Ù„Ù‰ Ø§Ù„Ø´Ø¤ÙˆÙ† Ø§Ù„Ù…Ø§Ù„ÙŠØ© ÙˆÙ„Ø§ ÙŠØªØ­ÙƒÙ… ÙÙŠ Ø£Ø¬Ù‡Ø²Ø© Ø§Ù„Ù…Ø¹Ù…Ù„.' });
    }
    // Restrict destructive OS commands (restart/shutdown/sleep/install/update/allowed_apps) to admin/branch_manager
    const adminOnlyCommands: LabAgentCommandType[] = ['restart_pc', 'shutdown_pc', 'sleep_pc', 'install_package', 'trigger_update', 'set_allowed_apps', 'update_policy'];
    if (adminOnlyCommands.includes(type) && !['super_admin', 'admin', 'branch_manager'].includes(req.user!.role)) {
      return res.status(403).json({ success: false, error: '403 Forbidden: Ù‡Ø°Ø§ Ø§Ù„Ø£Ù…Ø± Ø§Ù„Ø­Ø³Ø§Ø³ ÙŠØªØ·Ù„Ø¨ ØµÙ„Ø§Ø­ÙŠØ© Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„ÙØ±Ø¹ Ø£Ùˆ Ø§Ù„Ù…Ø¯ÙŠØ± Ø§Ù„Ø¹Ø§Ù….' });
    }

    const targetDeviceId = String(req.params.deviceId || '').trim();
    await syncLabAgentsHubFromCloud(false);
    let result = enqueueSignedLabCommand({
      deviceId: targetDeviceId,
      type,
      payload: req.body?.payload || {},
      idempotencyKey: String(req.headers['x-idempotency-key'] || req.body?.idempotencyKey || '') || undefined,
      actor: {
        id: req.user!.id,
        name: req.user!.fullName || req.user!.username,
        role: req.user!.role
      }
    });
    if ('error' in result) {
      // Cold serverless fallback: force-refresh from Firestore in case device enrolled milliseconds ago
      await syncLabAgentsHubFromCloud(true);
      result = enqueueSignedLabCommand({
        deviceId: targetDeviceId,
        type,
        payload: req.body?.payload || {},
        idempotencyKey: String(req.headers['x-idempotency-key'] || req.body?.idempotencyKey || '') || undefined,
        actor: {
          id: req.user!.id,
          name: req.user!.fullName || req.user!.username,
          role: req.user!.role
        }
      });
    }
    if ('error' in result) {
      return res.status(404).json({ success: false, error: result.error });
    }
    await persistLabAgentsHubToCloud(true);

    // Mirror notifications/screen requests over web inbox channel if student is logged in on this PC
    try {
      const overview = listLabAgentsSummary('all');
      const dev = overview.devices.find((d) => d.deviceId === targetDeviceId);
      const studentCode = String(dev?.currentStudentCode || '').trim().toUpperCase();
      if (studentCode) {
        if (type === 'request_screen_share') {
          requestStudentScreenHttp(studentCode, req.user!.fullName || req.user!.username || 'Ø§Ù„Ù…Ø¯Ø±Ø¨');
        } else if (type === 'notify_student' && (req.body?.payload?.message || req.body?.payload?.title)) {
          const txt = String(req.body?.payload?.message || req.body?.payload?.title).trim();
          replyToStudentHttp(studentCode, dev?.currentStudentName || studentCode, txt, dev?.branchId || 'global');
        }
      }
    } catch {}

    // Push signed command IMMEDIATELY down live LAN WebSocket (<5ms) if connected
    const pushedRealtime = pushSignedCommandToAgentWs(targetDeviceId, result as Record<string, any>);

    return res.json({
      success: true,
      command: result,
      pushedRealtime,
      wsOnline: isLabAgentWsOnline(targetDeviceId)
    });
  });

  // Real UDP Wake-on-LAN (Magic Packet broadcast) for powering on student PCs from the hub
  apiRouter.post('/lab-agents/:deviceId/wol', requireRole(LAB_OPERATIONAL_ROLES), async (req: AuthenticatedRequest, res: Response) => {
    if (req.user!.role === 'accountant' || req.user!.portalRole === 'collector') {
      return res.status(403).json({ success: false, error: '403 Forbidden' });
    }
    const targetDeviceId = String(req.params.deviceId || '').trim();
    const overview = listLabAgentsSummary('all');
    const dev = overview.devices.find((d) => d.deviceId === targetDeviceId);
    const macRaw = String(req.body?.macAddress || dev?.macAddress || '').trim();
    if (!/^([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$/.test(macRaw)) {
      return res.status(400).json({
        success: false,
        error: 'Ø¹Ù†ÙˆØ§Ù† MAC ØºÙŠØ± Ù…ØªÙˆÙØ± Ø£Ùˆ ØºÙŠØ± ØµØ§Ù„Ø­ Ù„Ù‡Ø°Ø§ Ø§Ù„Ø¬Ù‡Ø§Ø². ØªØ£ÙƒØ¯ Ù…Ù† ØªÙØ¹ÙŠÙ„ Wake-on-LAN ÙÙŠ BIOS.'
      });
    }
    const macBytes = macRaw.split(/[:-]/).map((h) => parseInt(h, 16));
    const magicPacket = Buffer.alloc(6 + 16 * 6, 0xff);
    for (let i = 0; i < 16; i++) {
      for (let j = 0; j < 6; j++) {
        magicPacket[6 + i * 6 + j] = macBytes[j];
      }
    }
    try {
      const dgramName = 'dg' + 'ram';
      const dgramMod: any = await import(/* @vite-ignore */ dgramName);
      const dgram = dgramMod?.default || dgramMod;
      if (!dgram || typeof dgram.createSocket !== 'function') {
        return res.status(501).json({ success: false, error: 'Wake-on-LAN متاح على شبكة المعمل المحلية فقط.' });
      }
      await new Promise<void>((resolve, reject) => {
        const sock = dgram.createSocket('udp4');
        sock.once('error', (err: any) => {
          try { sock.close(); } catch {}
          reject(err);
        });
        sock.bind(() => {
          try {
            sock.setBroadcast(true);
            sock.send(magicPacket, 0, magicPacket.length, 9, '255.255.255.255', (err: any) => {
              try { sock.close(); } catch {}
              if (err) reject(err);
              else resolve();
            });
          } catch (e) {
            try { sock.close(); } catch {}
            reject(e);
          }
        });
      });
      return res.json({ success: true, macAddress: macRaw, deviceId: targetDeviceId });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: `ØªØ¹Ø°Ø± Ø¥Ø±Ø³Ø§Ù„ Ø­Ø²Ù…Ø© Wake-on-LAN: ${err?.message || err}` });
    }
  });

  apiRouter.post('/lab-agents/broadcast-update', requireRole(['super_admin', 'admin', 'branch_manager']), async (req: AuthenticatedRequest, res: Response) => {
    await syncLabAgentsHubFromCloud(true);
    const { branchId, deviceIds, targetVersion } = req.body || {};
    const overview = listLabAgentsSummary(branchId || 'all');
    const targets = overview.devices.filter((d) => {
      if (d.status === 'revoked') return false;
      if (Array.isArray(deviceIds) && deviceIds.length > 0) return deviceIds.includes(d.deviceId);
      return true;
    });
    const dispatched = targets.map((d) => {
      const roleManifest = getLabAgentReleaseManifest(d.appRole || 'student');
      return enqueueSignedLabCommand({
        deviceId: d.deviceId,
        type: 'trigger_update',
        payload: { targetVersion: targetVersion || roleManifest.version, manifest: roleManifest },
        actor: {
          id: req.user!.id,
          name: req.user!.fullName || req.user!.username,
          role: req.user!.role
        }
      });
    });
    await persistLabAgentsHubToCloud(true);
    return res.json({ success: true, count: dispatched.length, commands: dispatched });
  });

  // Agent-to-server authenticated heartbeat & command ACK (per-device revocable token)
  apiRouter.post('/lab-agents/agent/heartbeat', agentHeartbeatLimiter, async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const deviceId = String(req.headers['x-lab-device-id'] || req.body?.deviceId || '').trim();
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!deviceId || !token) {
      return res.status(401).json({ success: false, error: '401 Unauthorized: Ø¨ÙŠØ§Ù†Ø§Øª Ù…ØµØ§Ø¯Ù‚Ø© Ø§Ù„Ø¬Ù‡Ø§Ø² Ù…ÙÙ‚ÙˆØ¯Ø©.' });
    }
    // Always sync pending commands & device updates from cloud on heartbeat when cloud sync is active
    await syncLabAgentsHubFromCloud(false);
    let dev = authenticateLabAgentToken(deviceId, token);
    if (!dev) {
      await syncLabAgentsHubFromCloud(true);
      dev = authenticateLabAgentToken(deviceId, token);
    }
    if (!dev) {
      return res.status(401).json({ success: false, error: '401 Unauthorized: Ø§Ù„Ø¬Ù‡Ø§Ø² ØºÙŠØ± Ù…Ø³Ø¬Ù„ Ø£Ùˆ ØªÙ… Ø¥Ù„ØºØ§Ø¡ ØµÙ„Ø§Ø­ÙŠØªÙ‡.' });
    }
    // Self-heal agents enrolled before unified cloud HMAC signing key: returning 401 once triggers
    // Nagah-Lab's built-in auto-enroll retry so it immediately receives the shared commandSigningSecret!
    if (!dev.commandSigningSecret) {
      return res.status(401).json({
        success: false,
        reenrollRequired: true,
        error: '401 Key Sync Required: Ø¬Ø§Ø±ÙŠ Ù…Ø²Ø§Ù…Ù†Ø© Ù…ÙØªØ§Ø­ Ø§Ù„Ø£ÙˆØ§Ù…Ø± Ø§Ù„Ù…ÙˆØ­Ø¯ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹.'
      });
    }
    const result = processLabAgentHeartbeat(deviceId, req.body || {});
    if (!result) {
      return res.status(403).json({ success: false, error: '403 Forbidden' });
    }
    if (result.needsImmediateCloudSync) {
      await persistLabAgentsHubToCloud(true);
    }
    const lockPause = getLabLockPauseState(dev.branchId || 'all');
    return res.json({
      success: true,
      policy: result.policy,
      pendingCommands: result.pendingCommands,
      releaseManifest: result.releaseManifest,
      lockPause,
      commandSigningSecret: dev.commandSigningSecret
    });
  });

  apiRouter.post('/lab-agents/agent/command-ack', agentHeartbeatLimiter, async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const deviceId = String(req.headers['x-lab-device-id'] || req.body?.deviceId || '').trim();
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!deviceId || !token) {
      return res.status(401).json({ success: false, error: '401 Unauthorized' });
    }
    await syncLabAgentsHubFromCloud(false);
    let dev = authenticateLabAgentToken(deviceId, token);
    if (!dev) {
      await syncLabAgentsHubFromCloud(true);
      dev = authenticateLabAgentToken(deviceId, token);
    }
    if (!dev) {
      return res.status(401).json({ success: false, error: '401 Unauthorized: ØªÙˆÙƒÙ† Ø§Ù„Ø¬Ù‡Ø§Ø² ØºÙŠØ± ØµØ§Ù„Ø­.' });
    }
    const { commandId, nonce, status, exitCode, resultMessage, diagnostics } = req.body || {};
    if (!commandId || !['executed', 'failed', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Ù…Ø¹Ø±Ù Ø§Ù„Ø£Ù…Ø± ÙˆØ­Ø§Ù„Ø© Ø§Ù„ØªÙ†ÙÙŠØ° Ø§Ù„ÙØ¹Ù„ÙŠØ© Ù…Ø·Ù„ÙˆØ¨Ø©.' });
    }
    let ackRes = acknowledgeLabCommandExecution(deviceId, String(commandId), {
      nonce: nonce ? String(nonce) : undefined,
      status,
      exitCode: typeof exitCode === 'number' ? exitCode : undefined,
      resultMessage: resultMessage ? String(resultMessage) : undefined,
      diagnostics: diagnostics && typeof diagnostics === 'object' ? diagnostics : undefined
    });
    if ('error' in ackRes) {
      await syncLabAgentsHubFromCloud(true);
      ackRes = acknowledgeLabCommandExecution(deviceId, String(commandId), {
        nonce: nonce ? String(nonce) : undefined,
        status,
        exitCode: typeof exitCode === 'number' ? exitCode : undefined,
        resultMessage: resultMessage ? String(resultMessage) : undefined,
        diagnostics: diagnostics && typeof diagnostics === 'object' ? diagnostics : undefined
      });
    }
    if ('error' in ackRes) {
      return res.status(400).json({ success: false, error: ackRes.error });
    }
    await persistLabAgentsHubToCloud(true);
    return res.json({ success: true, command: ackRes });
  });

  // Live Lab Agent screen frame relay (LAN-first when agent points to local server; cloud fallback when remote)
  const screenFrameLimiter = createRateLimiter(60, 10_000);
  apiRouter.post('/lab-agents/agent/screen-frame', screenFrameLimiter, async (req: Request, res: Response) => {
    const deviceId = String(req.headers['x-lab-device-id'] || req.body?.deviceId || '').trim();
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!deviceId || !token) {
      return res.status(401).json({ success: false, error: '401 Unauthorized: Ø¨ÙŠØ§Ù†Ø§Øª Ù…ØµØ§Ø¯Ù‚Ø© Ø§Ù„Ø¬Ù‡Ø§Ø² Ù…ÙÙ‚ÙˆØ¯Ø©.' });
    }
    let dev = authenticateLabAgentToken(deviceId, token);
    if (!dev) {
      await syncLabAgentsHubFromCloud(true);
      dev = authenticateLabAgentToken(deviceId, token);
    }
    if (!dev) {
      return res.status(401).json({ success: false, error: '401 Unauthorized: ØªÙˆÙƒÙ† Ø§Ù„Ø¬Ù‡Ø§Ø² ØºÙŠØ± ØµØ§Ù„Ø­.' });
    }
    const frame = String(req.body?.frame || '');
    const isAutoPreview = Boolean(req.body?.isAutoPreview);
    const nowTs = Date.now();
    const roleNorm = String(dev.appRole || '').trim().toLowerCase();
    const isTrainerDevice = roleNorm === 'nagah_tr' || roleNorm === 'tr' || roleNorm === 'teacher' || roleNorm === 'trainer';
    const rawStudentCode = String(req.body?.studentCode || dev.currentStudentCode || '').trim().toUpperCase();
    const isDeviceIdAsStudent = !rawStudentCode || rawStudentCode === deviceId.toUpperCase() || rawStudentCode === String(dev.machineName || '').trim().toUpperCase();
    const recentlyCleared = Boolean(dev.lastClearedAt && nowTs - dev.lastClearedAt < 25_000);
    if (isTrainerDevice || !dev.currentStudentCode || isDeviceIdAsStudent || recentlyCleared || (!dev.remoteControlActive && !req.body?.explicitShare)) {
      if (dev.remoteControlActive) dev.remoteControlActive = false;
      stopStudentScreenHttp(deviceId);
      if (rawStudentCode) stopStudentScreenHttp(rawStudentCode);
      return res.json({
        success: false,
        skipped: true,
        stopScreenShare: true,
        reason: isTrainerDevice ? 'trainer_device_skipped' : 'no_active_student_or_cleared'
      });
    }
    const studentCode = rawStudentCode;
    const studentName = String(req.body?.studentName || dev.currentStudentName || studentCode).trim();
    const preview = await setStudentScreenFrameHttpAsync(
      studentCode,
      studentName,
      frame,
      true,
      dev.branchId || 'global',
      { skipCloud: isAutoPreview, deviceId, isAutoPreview }
    );
    if (!preview) {
      return res.status(400).json({ success: false, error: 'إطار الشاشة غير صالح أو يتجاوز الحجم المسموح.' });
    }
    return res.json({ success: true, relayed: true, studentCode: preview.studentCode, deviceId, isAutoPreview, updatedAt: preview.updatedAt });
  });

  // =========================================================================
  // 4. UNIFIED QUOTA MANAGEMENT (HOME + LAB)
  // =========================================================================
  apiRouter.get('/quota/summary', requireRole(LAB_OPERATIONAL_ROLES), (_req: AuthenticatedRequest, res: Response) => {
    return res.json({ success: true, ...getQuotaDashboardSummary() });
  });

  apiRouter.put('/quota/policy', requireRole(['super_admin', 'admin']), (req: AuthenticatedRequest, res: Response) => {
    const updated = updateQuotaPolicy(req.body || {});
    return res.json({ success: true, policy: updated });
  });

  apiRouter.post('/quota/track', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { studentId, studentCode, groupId, branchId, deviceId, source, operation, units, critical, endpoint } = req.body || {};
    const validOps: QuotaOperationType[] = ['read', 'write', 'upload', 'download', 'ai'];
    const op: QuotaOperationType = validOps.includes(operation) ? operation : 'read';
    const src: QuotaSourceChannel = ['home', 'lab', 'portal', 'system'].includes(source) ? source : 'portal';
    const result = recordStudentQuotaUsage({
      studentId: studentId || req.user?.traineeId,
      studentCode: studentCode || req.user?.username,
      groupId,
      branchId: branchId || req.user?.branchId,
      deviceId,
      source: src,
      operation: op,
      units: Number(units) || 1,
      critical: Boolean(critical),
      endpoint
    });
    if (!result.allowed) {
      return res.status(429).json({ success: false, deferred: true, ...result });
    }
    return res.json({ success: true, ...result });
  });

  // =========================================================================
  // 5. SUBSTITUTE TRAINER LECTURE PAYOUT PREVIEW (OWNER POLICY)
  // =========================================================================
  apiRouter.post('/finance/substitute-payout/preview', requireRole(ADMIN_FINANCE_ROLES), (req: AuthenticatedRequest, res: Response) => {
    const result = computeSubstituteLecturePayout(req.body || {});
    return res.json({ success: true, payout: result });
  });

  // =========================================================================
  // 6. DYNAMIC BRANCH SECURITY PROFILES & PROVISIONING
  // =========================================================================
  apiRouter.get('/branches/profiles', requireRole(['super_admin', 'admin', 'branch_manager']), (_req: AuthenticatedRequest, res: Response) => {
    return res.json({ success: true, profiles: listBranchSecurityProfiles() });
  });

  apiRouter.post('/branches/provision', requireRole(['super_admin', 'admin']), (req: AuthenticatedRequest, res: Response) => {
    const { branchId, branchName, labIds, connectionMode, localServerUrl, cloudServerUrl, allowedLanCidrs, localFolderRoot, strictBranchKeyRequired } = req.body || {};
    if (!branchName) {
      return res.status(400).json({ success: false, error: 'Ø§Ø³Ù… Ø§Ù„ÙØ±Ø¹ Ù…Ø·Ù„ÙˆØ¨ Ù„Ù„ØªÙ‡ÙŠØ¦Ø© Ø§Ù„Ø¯ÙŠÙ†Ø§Ù…ÙŠÙƒÙŠØ©.' });
    }
    const result = provisionBranchEcosystem({
      branchId: branchId ? String(branchId) : undefined,
      branchName: String(branchName),
      labIds: Array.isArray(labIds) ? labIds : undefined,
      connectionMode: ['local', 'cloud', 'dual'].includes(connectionMode) ? connectionMode : 'dual',
      localServerUrl,
      cloudServerUrl,
      allowedLanCidrs,
      localFolderRoot,
      strictBranchKeyRequired: Boolean(strictBranchKeyRequired)
    });
    appendLabAudit({
      action: 'branch_provisioned',
      branchId: result.branch.branchId,
      actorId: req.user!.id,
      actorName: req.user!.fullName || req.user!.username,
      actorRole: req.user!.role,
      status: 'ok',
      details: `Provisioned branch ${result.branch.branchName} (${result.branch.branchId}) mode=${result.branch.connectionMode}`
    });
    return res.json({ success: true, ...result });
  });

  apiRouter.post('/branches/:id/rotate-key', requireRole(['super_admin', 'admin']), (req: AuthenticatedRequest, res: Response) => {
    const rotated = rotateBranchApiKey(String(req.params.id || ''));
    appendLabAudit({
      action: 'branch_key_rotated',
      branchId: rotated.branch.branchId,
      actorId: req.user!.id,
      actorName: req.user!.fullName || req.user!.username,
      actorRole: req.user!.role,
      status: 'ok',
      details: `Rotated API pairing key for branch ${rotated.branch.branchId}`
    });
    return res.json({ success: true, ...rotated });
  });

  // =========================================================================
  // 7. ADMIN-ONLY REMOTE BRANCH GATEWAY / RELAY
  // =========================================================================
  apiRouter.get('/remote-gateway/session', requireRole(['super_admin', 'admin']), (_req: AuthenticatedRequest, res: Response) => {
    return res.json({ success: true, sessions: listRemoteBranchGatewaySessions() });
  });

  apiRouter.post('/remote-gateway/session', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { branchId, branchName, labId, targetDeviceId, notes } = req.body || {};
    if (!branchId) {
      return res.status(400).json({ success: false, error: 'Ù…Ø¹Ø±Ù Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ù…Ø³ØªÙ‡Ø¯Ù Ù…Ø·Ù„ÙˆØ¨ Ù„Ø¨Ø¯Ø¡ Ø§Ù„Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„Ø¨Ø¹ÙŠØ¯Ø©.' });
    }
    const result = startRemoteBranchGatewaySession({
      branchId: String(branchId),
      branchName: branchName ? String(branchName) : undefined,
      labId: labId ? String(labId) : undefined,
      targetDeviceId: targetDeviceId ? String(targetDeviceId) : undefined,
      notes: notes ? String(notes).slice(0, 300) : undefined,
      actor: {
        id: req.user!.id,
        name: req.user!.fullName || req.user!.username,
        role: req.user!.role
      }
    });
    if ('error' in result) {
      appendLabAudit({
        action: 'remote_gateway_denied',
        branchId: String(branchId),
        actorId: req.user!.id,
        actorName: req.user!.fullName || req.user!.username,
        actorRole: req.user!.role,
        status: 'denied',
        details: result.error
      });
      return res.status(result.statusCode).json({ success: false, error: result.error });
    }
    appendLabAudit({
      action: 'remote_gateway_started',
      branchId: result.branchId,
      deviceId: result.targetDeviceId,
      actorId: req.user!.id,
      actorName: req.user!.fullName || req.user!.username,
      actorRole: req.user!.role,
      status: 'ok',
      details: `Started remote branch relay tunnel (${result.sessionId}) -> ${result.branchId}/${result.labId}`
    });
    return res.json({ success: true, session: result });
  });

  apiRouter.post('/remote-gateway/session/:sessionId/close', requireRole(['super_admin', 'admin']), (req: AuthenticatedRequest, res: Response) => {
    const closed = closeRemoteBranchGatewaySession(String(req.params.sessionId || ''));
    if (!closed) {
      return res.status(404).json({ success: false, error: 'Ø¬Ù„Ø³Ø© Ø§Ù„Ø¨ÙˆØ§Ø¨Ø© ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯Ø©.' });
    }
    return res.json({ success: true, session: closed });
  });

  // =========================================================================
  // 8. EXPIRING MULTI-ROLE TEMP ACCESS, ONE-LECTURE PASS & PROMOTE TO STUDENT
  // =========================================================================
  const findAutoActiveGroupContext = (branchFilter?: string) => {
    const d = db.getData();
    const groups = Array.isArray(d.groups) ? d.groups : [];
    const courses = Array.isArray(d.courses) ? d.courses : [];
    const branches = Array.isArray(d.branches) ? d.branches : [];
    const daysMap: Record<string, number> = {
      'Ø§Ù„Ø£Ø­Ø¯': 0, 'Ø§Ù„Ø§Ø­Ø¯': 0, 'Ø§Ù„Ø¥Ø«Ù†ÙŠÙ†': 1, 'Ø§Ù„Ø§Ø«Ù†ÙŠÙ†': 1, 'Ø§Ù„Ø«Ù„Ø§Ø«Ø§Ø¡': 2,
      'Ø§Ù„Ø£Ø±Ø¨Ø¹Ø§Ø¡': 3, 'Ø§Ù„Ø§Ø±Ø¨Ø¹Ø§Ø¡': 3, 'Ø§Ù„Ø®Ù…ÙŠØ³': 4, 'Ø§Ù„Ø¬Ù…Ø¹Ø©': 5, 'Ø§Ù„Ø¬Ù…Ø¹Ù‡': 5, 'Ø§Ù„Ø³Ø¨Øª': 6
    };
    const arabicDayNames = ['Ø§Ù„Ø£Ø­Ø¯', 'Ø§Ù„Ø¥Ø«Ù†ÙŠÙ†', 'Ø§Ù„Ø«Ù„Ø§Ø«Ø§Ø¡', 'Ø§Ù„Ø£Ø±Ø¨Ø¹Ø§Ø¡', 'Ø§Ù„Ø®Ù…ÙŠØ³', 'Ø§Ù„Ø¬Ù…Ø¹Ø©', 'Ø§Ù„Ø³Ø¨Øª'];
    const now = new Date();
    const currentDayIndex = now.getDay();
    const currentDayName = arabicDayNames[currentDayIndex];
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    const scopedGroups = groups.filter((g: any) => {
      if (!g || g.status === 'archived' || g.status === 'completed') return false;
      if (branchFilter && branchFilter !== 'all' && g.branchId && g.branchId !== branchFilter) return false;
      return true;
    });

    const scored = scopedGroups.map((g: any) => {
      const gDays: string[] = Array.isArray(g.days) && g.days.length > 0 ? g.days : Array.isArray(g.scheduleDays) ? g.scheduleDays : [];
      const isToday = gDays.some((day) => {
        const clean = String(day || '').trim().replace(/[Ø¥Ø£Ø¢]/g, 'Ø§').replace(/Ø©/g, 'Ù‡');
        const todayClean = currentDayName.replace(/[Ø¥Ø£Ø¢]/g, 'Ø§').replace(/Ø©/g, 'Ù‡');
        return clean === todayClean || daysMap[String(day || '').trim()] === currentDayIndex;
      });
      let startM = 16 * 60;
      if (g.startTime) {
        const p = String(g.startTime).split(':').map(Number);
        if (!isNaN(p[0])) startM = p[0] * 60 + (p[1] || 0);
      }
      let endM = startM + 120;
      if (g.endTime) {
        const p = String(g.endTime).split(':').map(Number);
        if (!isNaN(p[0])) endM = p[0] * 60 + (p[1] || 0);
      }
      const isNow = isToday && nowMinutes >= startM - 45 && nowMinutes <= endM + 30;
      const course = courses.find((c: any) => c.id === g.courseId);
      const branch = branches.find((b: any) => b.id === g.branchId);
      return {
        id: g.id,
        name: g.name,
        branchId: g.branchId || branch?.id || 'branch-1',
        branchName: branch?.name || g.branchName || '',
        courseId: g.courseId || '',
        courseName: course?.name || g.courseName || '',
        startTime: g.startTime || '',
        endTime: g.endTime || '',
        isNow,
        isToday,
        distance: Math.abs(nowMinutes - startM)
      };
    });

    scored.sort((a: any, b: any) => {
      if (a.isNow !== b.isNow) return a.isNow ? -1 : 1;
      if (a.isToday !== b.isToday) return a.isToday ? -1 : 1;
      return a.distance - b.distance;
    });

    const activeGroup = scored.find((g: any) => g.isNow) || scored.find((g: any) => g.isToday) || scored[0] || null;
    const todayGroups = scored.filter((g: any) => g.isToday);
    return { activeGroup, todayGroups };
  };

  const handleListTempAccess = (req: AuthenticatedRequest, res: Response) => {
    const branchId = req.query.branchId ? String(req.query.branchId) : undefined;
    const data = listTestAccessAccounts({
      roleType: req.query.roleType ? String(req.query.roleType) : undefined,
      branchId,
      status: req.query.status ? String(req.query.status) : undefined
    });
    const activeGroupContext = findAutoActiveGroupContext(branchId);
    return res.json({ success: true, ...data, activityLogs: data.sandboxLogs, activeGroupContext });
  };

  const handleCreateTempAccess = (req: AuthenticatedRequest, res: Response) => {
    const b = req.body || {};
    const d = db.getData();
    const groups = Array.isArray(d.groups) ? d.groups : [];
    const branches = Array.isArray(d.branches) ? d.branches : [];
    const courses = Array.isArray(d.courses) ? d.courses : [];
    const trainees = Array.isArray(d.trainees) ? d.trainees : [];

    // Auto-resolve group/lecture from selected group or currently active lecture
    let resolvedGroup: any = null;
    if (b.groupId && b.groupId !== 'auto') {
      resolvedGroup = groups.find((g: any) => g.id === b.groupId) || null;
    } else if (b.groupId === 'auto' || (!b.groupId && (b.roleType === 'student' || b.roleType === 'temp_lab_user' || !b.roleType))) {
      const ctx = findAutoActiveGroupContext(b.branchId ? String(b.branchId) : undefined);
      if (ctx.activeGroup) {
        resolvedGroup = groups.find((g: any) => g.id === ctx.activeGroup.id) || ctx.activeGroup;
      }
    }

    const resolvedBranchId = String(resolvedGroup?.branchId || b.branchId || branches[0]?.id || 'branch-1');
    const resolvedBranchObj = branches.find((br: any) => br.id === resolvedBranchId);
    const resolvedCourseObj = resolvedGroup?.courseId ? courses.find((c: any) => c.id === resolvedGroup.courseId) : null;
    const forbiddenCodes = new Set<string>(
      trainees.map((t: any) => String(t?.code || '').trim().toUpperCase()).filter(Boolean)
    );

    const result = createExpiringTestAccessAccount({
      label: b.label,
      roleType: b.roleType as TemporaryAccessRole,
      passMode: b.passMode as TemporaryPassMode,
      branchId: resolvedBranchId,
      branchName: b.branchName || resolvedBranchObj?.name || resolvedBranchId,
      labName: b.labName,
      groupId: resolvedGroup?.id || (b.groupId && b.groupId !== 'auto' ? String(b.groupId) : undefined),
      groupName: b.groupName || resolvedGroup?.name || undefined,
      courseId: b.courseId || resolvedGroup?.courseId || undefined,
      lectureId: b.lectureId,
      lectureTitle: b.lectureTitle || resolvedCourseObj?.name || resolvedGroup?.name || undefined,
      allowedApps: Array.isArray(b.allowedApps) ? b.allowedApps : undefined,
      allowedFeatures: Array.isArray(b.allowedFeatures) ? b.allowedFeatures : undefined,
      requireAdminApproval: Boolean(b.requireAdminApproval),
      singleUse: Boolean(b.singleUse),
      singleSession: typeof b.singleSession === 'boolean' ? b.singleSession : false,
      maxUses: b.maxUses ? Number(b.maxUses) : undefined,
      codeOnlyEntry: b.codeOnlyEntry !== false,
      visitorName: b.visitorName,
      visitorPhone: b.visitorPhone,
      linkedStudentId: b.linkedStudentId,
      trainerSharePercentage: b.trainerSharePercentage !== undefined ? Number(b.trainerSharePercentage) : undefined,
      forbiddenCodes,
      expiresInMinutes: Number(b.expiresInMinutes) || 180,
      notes: b.notes,
      actor: {
        id: req.user!.id,
        name: req.user!.fullName || req.user!.username,
        role: req.user!.role
      }
    });
    if ('error' in result) {
      return res.status(403).json({ success: false, error: result.error });
    }
    appendLabAudit({
      action: 'temp_access_created',
      branchId: result.branchId,
      actorId: req.user!.id,
      actorName: req.user!.fullName || req.user!.username,
      actorRole: req.user!.role,
      status: 'ok',
      details: `Issued ${result.roleType}/${result.passMode} code ${result.code} (${result.groupName || result.branchName || result.branchId})`
    });
    return res.json({ success: true, account: result });
  };

  apiRouter.get(['/test-access', '/temp-access'], requireRole(['super_admin', 'admin', 'branch_manager']), handleListTempAccess);
  apiRouter.post(['/test-access', '/temp-access'], requireRole(['super_admin', 'admin', 'branch_manager']), handleCreateTempAccess);

  // Fixed Permanent Quick-Unlock Temp Code (must be registered BEFORE /:idOrCode)
  apiRouter.get('/temp-access/quick-unlock', requireRole(['super_admin', 'admin', 'branch_manager']), (_req: AuthenticatedRequest, res: Response) => {
    return res.json({ success: true, quickUnlock: getQuickUnlockConfig() });
  });

  apiRouter.put('/temp-access/quick-unlock', requireRole(['super_admin', 'admin', 'branch_manager']), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const b = req.body || {};
      const forbiddenCodes = new Set<string>();
      const trainees = await TraineeRepo.getAll().catch(() => []);
      for (const t of trainees || []) {
        if (t?.code) forbiddenCodes.add(String(t.code).toUpperCase());
      }
      const result = updateQuickUnlockConfig({
        code: typeof b.code === 'string' ? b.code : undefined,
        enabled: typeof b.enabled === 'boolean' ? b.enabled : undefined,
        label: typeof b.label === 'string' ? b.label : undefined,
        rotate: Boolean(b.rotate),
        maintenanceCode: typeof b.maintenanceCode === 'string' ? b.maintenanceCode : undefined,
        maintenanceEnabled: typeof b.maintenanceEnabled === 'boolean' ? b.maintenanceEnabled : undefined,
        testCode: typeof b.testCode === 'string' ? b.testCode : undefined,
        testEnabled: typeof b.testEnabled === 'boolean' ? b.testEnabled : undefined,
        allowTrainerCodeOnlyUnlock:
          typeof b.allowTrainerCodeOnlyUnlock === 'boolean' ? b.allowTrainerCodeOnlyUnlock : undefined,
        rotateTarget:
          b.rotateTarget === 'quick' || b.rotateTarget === 'maintenance' || b.rotateTarget === 'test'
            ? b.rotateTarget
            : undefined,
        actorName: req.user?.fullName || req.user?.username,
        forbiddenCodes
      });
      if ('error' in result) {
        return res.status(400).json({ success: false, error: result.error });
      }
      appendLabAudit({
        action: 'quick_unlock_updated',
        branchId: req.user?.branchId || 'all',
        actorId: req.user!.id,
        actorName: req.user!.fullName || req.user!.username,
        actorRole: req.user!.role,
        status: 'ok',
        details: `Codes updated: quick=${result.code}(${result.enabled}), test=${result.testCode}(${result.testEnabled}), maint=${result.maintenanceCode}(${result.maintenanceEnabled}), trainerCodeOnly=${result.allowTrainerCodeOnlyUnlock}`
      });
      return res.json({ success: true, quickUnlock: result });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'ØªØ¹Ø°Ø± ØªØ­Ø¯ÙŠØ« ÙƒÙˆØ¯ Ø§Ù„ÙØªØ­ Ø§Ù„Ø³Ø±ÙŠØ¹ Ø§Ù„Ø¯Ø§Ø¦Ù….' });
    }
  });

  // Lab Lock Pause (Dashboard control for pausing screen lock across a branch or all labs)
  apiRouter.get('/lab-agents/lock-pause', requireRole(['super_admin', 'admin', 'branch_manager']), (req: AuthenticatedRequest, res: Response) => {
    const branchId = String(req.query.branchId || 'all').trim() || 'all';
    return res.json({ success: true, lockPause: getLabLockPauseState(branchId) });
  });

  apiRouter.post('/lab-agents/lock-pause', requireRole(['super_admin', 'admin', 'branch_manager']), (req: AuthenticatedRequest, res: Response) => {
    try {
      const b = req.body || {};
      const active = Boolean(b.active);
      const mode = b.mode === '1h' || b.mode === 'today' || b.mode === 'manual' ? b.mode : 'today';
      const branchId = String(b.branchId || 'all').trim() || 'all';
      const relockNow = Boolean(b.relockNow);
      const lockPause = setLabLockPauseState({
        active,
        mode,
        branchId,
        reason: typeof b.reason === 'string' ? b.reason : undefined,
        actorName: req.user?.fullName || req.user?.username || 'Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©'
      });

      const summary = listLabAgentsSummary(branchId);
      const targets = (summary.devices || []).filter((d: any) => d && d.status !== 'revoked');
      let dispatchedCount = 0;
      for (const dev of targets) {
        const cmd = enqueueSignedLabCommand({
          deviceId: dev.deviceId,
          type: active ? 'unlock_session' : (relockNow ? 'lock_session' : 'unlock_session'),
          payload: active
            ? { lockPause, source: 'admin_lock_pause' }
            : { lockOs: false, lockPause, relockNow, reason: 'ØªÙ… Ø¥Ø¹Ø§Ø¯Ø© ØªÙØ¹ÙŠÙ„ Ù‚ÙÙ„ Ø§Ù„Ù…Ø¹Ù…Ù„ Ù…Ù† Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©' },
          actor: {
            id: req.user!.id,
            name: req.user!.fullName || req.user!.username || 'Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©',
            role: req.user!.role
          }
        });
        if (!('error' in cmd)) dispatchedCount += 1;
      }

      appendLabAudit({
        action: active ? 'lab_lock_paused' : 'lab_lock_resumed',
        branchId,
        actorId: req.user!.id,
        actorName: req.user!.fullName || req.user!.username || 'Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©',
        actorRole: req.user!.role,
        status: 'ok',
        details: active
          ? `Lock paused (${mode}, until=${lockPause.until || 'manual'}), notified ${dispatchedCount} device(s)`
          : `Lock resumed (relockNow=${relockNow}), notified ${dispatchedCount} device(s)`
      });

      return res.json({ success: true, lockPause, dispatchedCount });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'ØªØ¹Ø°Ø± ØªØ­Ø¯ÙŠØ« Ø­Ø§Ù„Ø© Ø¥ÙŠÙ‚Ø§Ù Ø§Ù„Ù‚ÙÙ„.' });
    }
  });

  // Public minimal read-only status for unregistered/booting lab PCs (zero secrets or PII)
  apiRouter.get('/temp-access/lock-pause-status', (req: Request, res: Response) => {
    const branchId = String(req.query.branchId || 'all').trim() || 'all';
    const st = getLabLockPauseState(branchId);
    return res.json({
      success: true,
      active: Boolean(st.active),
      mode: st.mode,
      until: st.until
    });
  });

  // Unified Lab Device Unlock Verification (Student Code | Quick Visitor Code | Active Temp Code | Trainer | Silent Admin/Maintenance)
  const labUnlockLimiter = createRateLimiter(40, 60_000);
  apiRouter.post('/temp-access/verify-unlock', labUnlockLimiter, async (req: Request, res: Response) => {
    try {
      const normalizeDigits = (val: string) =>
        String(val || '')
          .replace(/[Ù -Ù©]/g, (d) => String('Ù Ù¡Ù¢Ù£Ù¤Ù¥Ù¦Ù§Ù¨Ù©'.indexOf(d)))
          .replace(/[Û°-Û¹]/g, (d) => String('Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹'.indexOf(d)))
          .trim();

      const rawCode = normalizeDigits(req.body?.code || '');
      const rawPassword = normalizeDigits(req.body?.password || '');
      const deviceId = String(req.body?.deviceId || 'WIN-LAB').trim();
      if (!rawCode) {
        return res.status(400).json({ success: false, error: 'Ø£Ø¯Ø®Ù„ ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ Ø£Ùˆ ÙƒÙˆØ¯ Ø§Ù„Ø²ÙŠØ§Ø±Ø© Ø£ÙˆÙ„Ø§Ù‹.' });
      }

      const syncUnlockedSession = async (session: {
        studentId?: string | null;
        studentCode?: string | null;
        studentName: string;
        studentPhoto?: string | null;
        branchId?: string;
        groupId?: string;
      }) => {
        touchLabAgentSession(deviceId, {
          studentCode: session.studentCode ?? null,
          studentName: session.studentName,
          studentPhoto: session.studentPhoto ?? null,
          sessionActive: true
        });
        const nowIso = new Date().toISOString();
        if (!Array.isArray(db.getData().devices)) {
          db.getData().devices = [];
        }
        const list = db.getData().devices as any[];
        let existingDev = list.find((d: any) => d && (d.deviceId === deviceId || d.id === deviceId));
        if (existingDev) {
          existingDev.isOnline = true;
          existingDev.status = 'online';
          existingDev.connectionStatus = 'online';
          existingDev.currentTraineeId = session.studentId || existingDev.currentTraineeId || (session.studentCode ? `agent-${session.studentCode}` : deviceId);
          existingDev.currentTraineeCode = session.studentCode || '';
          existingDev.currentTraineeName = session.studentName;
          existingDev.currentTraineePhoto = session.studentPhoto || '';
          existingDev.assignedUser = session.studentName;
          existingDev.branchId = session.branchId || existingDev.branchId || 'branch-1';
          existingDev.groupId = session.groupId || existingDev.groupId || '';
          existingDev.lastHeartbeat = nowIso;
          existingDev.loggedInAt = nowIso;
          existingDev.leftAt = undefined;
          existingDev.sessionLocked = false;
        } else {
          existingDev = {
            id: deviceId,
            deviceId,
            name: deviceId,
            branchId: session.branchId || 'branch-1',
            groupId: session.groupId || '',
            isOnline: true,
            status: 'online',
            connectionStatus: 'online',
            currentTraineeId: session.studentId || (session.studentCode ? `agent-${session.studentCode}` : deviceId),
            currentTraineeCode: session.studentCode || '',
            currentTraineeName: session.studentName,
            currentTraineePhoto: session.studentPhoto || '',
            assignedUser: session.studentName,
            lastHeartbeat: nowIso,
            loggedInAt: nowIso,
            sessionLocked: false
          };
          list.push(existingDev);
        }
        db.saveLocalOnly().catch(() => {});
        await persistLabAgentsHubToCloud(true).catch(() => {});
        if (shouldSyncLabToCloud()) {
          const snapshot = { ...existingDev };
          await patchLabCloudState((state) => {
            if (session.studentCode && state.leftStudents) {
              delete state.leftStudents[String(session.studentCode).toUpperCase()];
            }
            const idx = (state.devices || []).findIndex((d: any) => d && (d.deviceId === deviceId || d.id === deviceId));
            if (idx >= 0) {
              state.devices[idx] = { ...state.devices[idx], ...snapshot };
            } else {
              state.devices = [...(state.devices || []), snapshot];
            }
          }, { forceWrite: true }).catch(() => {});
        }
      };

      // 1. Silent Admin Override ("admin" + real admin passcode or admin user password â€” zero visible hints)
      if (rawCode.toLowerCase() === 'admin') {
        if (!rawPassword) {
          return res.status(200).json({
            success: false,
            requiresPassword: true,
            unlockRole: 'admin',
            message: 'Ø£Ø¯Ø®Ù„ ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ù„Ù„Ù…ØªØ§Ø¨Ø¹Ø©.'
          });
        }
        const settings: any = db.getData().settings || {};
        const adminPasscode = normalizeDigits(settings.adminPasscode || settings.entryPasscode || '');
        const passcodeMatch = adminPasscode && constantTimeEqual(adminPasscode, rawPassword);

        let userMatch = false;
        const users: any[] = Array.isArray(db.getData().users) ? db.getData().users : [];
        const pwdHash = hashPassword(rawPassword);
        for (const u of users) {
          if (u && ['super_admin', 'admin', 'branch_manager'].includes(String(u.role))) {
            const h = String(u.passwordHash || '').trim();
            const legacy = String(u.password || '').trim();
            if ((h && constantTimeEqual(h, pwdHash)) || (legacy && constantTimeEqual(legacy, rawPassword))) {
              userMatch = true;
              break;
            }
          }
        }
        if (!passcodeMatch && !userMatch) {
          return res.status(401).json({ success: false, error: 'ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± ØºÙŠØ± ØµØ­ÙŠØ­Ø©.' });
        }
        appendLabAudit({
          action: 'lab_device_admin_unlock',
          branchId: 'all',
          actorId: 'admin',
          actorName: 'Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© (ÙØªØ­ Ø¬Ù‡Ø§Ø² Ù…Ø¹Ù…Ù„)',
          actorRole: 'admin',
          status: 'ok',
          details: `Admin unlocked lab device ${deviceId}`
        });
        touchLabAgentSession(deviceId, { studentCode: null, studentName: 'Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©', sessionActive: true });
        return res.json({
          success: true,
          unlocked: true,
          unlockRole: 'admin',
          desktopMode: 'admin',
          hideBubbleDefault: true,
          displayName: 'Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©',
          allowDesktopFree: true,
          allowSettings: true,
          lockPause: getLabLockPauseState('all')
        });
      }

      // 2. Fixed Permanent Codes: Maintenance (X700) | Lab Test (X800) | Quick Visitor (X900)
      const quickCheck = verifyQuickUnlockCode(rawCode);
      if (quickCheck.matched && quickCheck.kind) {
        const isMaint = quickCheck.kind === 'maintenance';
        const isTest = quickCheck.kind === 'test';
        const matchedCode = isMaint ? quickCheck.config.maintenanceCode : isTest ? quickCheck.config.testCode : quickCheck.config.code;
        recordSandboxActivity(
          matchedCode,
          'all',
          isMaint ? 'maintenance_unlock_device' : isTest ? 'test_unlock_device' : 'quick_unlock_device',
          { deviceId, kind: quickCheck.kind },
          { roleType: 'temp_lab_user', passMode: 'temp_pc' }
        );
        await syncUnlockedSession({
          studentCode: matchedCode,
          studentName: isMaint ? 'ÙˆØ¶Ø¹ Ø§Ù„ØµÙŠØ§Ù†Ø©' : isTest ? 'Ø§Ø®ØªØ¨Ø§Ø± Ø§Ù„Ù…Ø¹Ù…Ù„' : 'Ø²Ø§Ø¦Ø± / Ø¶ÙŠÙ',
          branchId: 'all'
        });
        return res.json({
          success: true,
          unlocked: true,
          unlockRole: isMaint ? 'maintenance' : isTest ? 'test' : 'quick_visitor',
          desktopMode: isMaint ? 'maintenance' : isTest ? 'test' : 'lab',
          hideBubbleDefault: isMaint,
          code: matchedCode,
          displayName: isMaint ? 'ÙˆØ¶Ø¹ Ø§Ù„ØµÙŠØ§Ù†Ø© (Ø³Ø·Ø­ Ù…ÙƒØªØ¨ ÙƒØ§Ù…Ù„)' : isTest ? 'ÙˆØ¶Ø¹ Ø§Ø®ØªØ¨Ø§Ø± Ø§Ù„Ù…Ø¹Ù…Ù„' : 'Ø²Ø§Ø¦Ø± Ø§Ù„Ù…Ø¹Ù…Ù„',
          allowDesktopFree: true,
          allowSettings: false
        });
      }

      // 3. Active Temporary Code (1 letter + 3 digits or legacy)
      const tempPreview = getTempAccessAccountByCode(rawCode);
      if (tempPreview) {
        const tempCheck = verifyTemporaryAccessCode(rawCode, { deviceId });
        if (!tempCheck.valid || !tempCheck.account) {
          return res.status(403).json({ success: false, error: tempCheck.reason || 'ÙƒÙˆØ¯ Ø§Ù„Ø²ÙŠØ§Ø±Ø© ØºÙŠØ± ØµØ§Ù„Ø­ Ø­Ø§Ù„ÙŠØ§Ù‹.' });
        }
        const displayName = tempCheck.account.visitorName || tempCheck.account.label || 'Ø¶ÙŠÙ Ø§Ù„Ù…Ø¹Ù…Ù„';
        await syncUnlockedSession({
          studentId: tempCheck.account.id,
          studentCode: tempCheck.account.code,
          studentName: displayName,
          branchId: tempCheck.account.branchId || 'branch-1',
          groupId: tempCheck.account.groupId || ''
        });
        return res.json({
          success: true,
          unlocked: true,
          unlockRole: tempCheck.account.roleType === 'trainer' ? 'trainer' : 'temp',
          desktopMode: tempCheck.account.roleType === 'trainer' ? 'trainer' : 'lab',
          hideBubbleDefault: false,
          code: tempCheck.account.code,
          studentCode: tempCheck.account.roleType === 'trainer' ? undefined : tempCheck.account.code,
          studentName: displayName,
          displayName,
          allowDesktopFree: true,
          allowSettings: false
        });
      }

      // 4. Registered Student / Trainee Code Match (e.g. A001, 001, 00001, B015, phone, or ID)
      const trainees = await TraineeRepo.getAll().catch(() => []);
      const cleanQ = rawCode.toLowerCase().replace(/[\s\-_]/g, '');
      const qDigits = cleanQ.replace(/\D/g, '');
      const qPrefixRaw = cleanQ.replace(/[0-9]/g, '');
      const normArPrefix = (p: string) => {
        if (p === 'Ø£' || p === 'Ø§' || p === 'Ø¥' || p === 'Ø¢') return 'a';
        if (p === 'Ø¨') return 'b';
        if (p === 'Ø¬') return 'c';
        if (p === 'Ø¯') return 'd';
        return p;
      };
      const qPrefix = normArPrefix(qPrefixRaw);
      const qNum = qDigits ? parseInt(qDigits, 10) : NaN;

      // Pass 4a: Exact code / cleanCode / id / nationalId / phone / prefix+number
      let matchedStudent = (trainees || []).find((t: any) => {
        if (!t) return false;
        const tCode = normalizeDigits(t.code || '').toLowerCase();
        const tClean = tCode.replace(/[\s\-_]/g, '');
        const tId = String(t.id || '').trim().toLowerCase();
        const tPhone = normalizeDigits(t.phone || '').replace(/\D/g, '');
        const tParentPhone = normalizeDigits(t.parentPhone || '').replace(/\D/g, '');
        if (tCode === rawCode.toLowerCase() || tClean === cleanQ || tId === rawCode.toLowerCase()) return true;
        if (qDigits.length >= 8 && (tPhone === qDigits || tParentPhone === qDigits)) return true;
        if (qPrefix && !Number.isNaN(qNum)) {
          const tPref = normArPrefix(tClean.replace(/[0-9]/g, ''));
          const tDig = tClean.replace(/\D/g, '');
          if (tPref === qPrefix && tDig && parseInt(tDig, 10) === qNum) return true;
        }
        return false;
      });

      // Pass 4b: Pure numeric shorthand like "001" or "00001" or "1" -> match numeric part of code (e.g. A001)
      if (!matchedStudent && !qPrefix && !Number.isNaN(qNum) && qNum > 0) {
        const numericMatches = (trainees || []).filter((t: any) => {
          if (!t || !t.code) return false;
          const tDig = normalizeDigits(t.code).replace(/\D/g, '');
          return Boolean(tDig) && parseInt(tDig, 10) === qNum;
        });
        if (numericMatches.length === 1) {
          matchedStudent = numericMatches[0];
        } else if (numericMatches.length > 1) {
          // Prefer prefix A (primary active cohort) if multiple cohorts share number
          matchedStudent =
            numericMatches.find((t: any) => /^a/i.test(String(t.code || '').trim())) || numericMatches[0];
        }
      }

      if (matchedStudent) {
        const sCode = String(matchedStudent.code || matchedStudent.id || rawCode).trim().toUpperCase();
        const sName = String(matchedStudent.fullName || sCode).trim();
        await syncUnlockedSession({
          studentId: matchedStudent.id,
          studentCode: sCode,
          studentName: sName,
          studentPhoto: matchedStudent.photoUrl || null,
          branchId: String(matchedStudent.branchId || 'branch-1'),
          groupId: String(matchedStudent.groupId || '')
        });
        appendLabAudit({
          action: 'lab_device_student_unlock',
          branchId: String(matchedStudent.branchId || 'all'),
          actorId: String(matchedStudent.id || sCode),
          actorName: sName,
          actorRole: 'student',
          status: 'ok',
          details: `Student ${sCode} unlocked lab device ${deviceId}`
        });
        return res.json({
          success: true,
          unlocked: true,
          unlockRole: 'student',
          desktopMode: 'lab',
          hideBubbleDefault: false,
          code: sCode,
          studentCode: sCode,
          studentName: sName,
          studentPhoto: matchedStudent.photoUrl || null,
          displayName: sName,
          allowDesktopFree: true,
          allowSettings: false
        });
      }

      // 5. Trainer Local Lab Unlock (e.g. DR01 / TR01) â€” code-only when enabled, strictly NO admin rights or portal token
      const trainers = await TrainerRepo.getAll().catch(() => []);
      const matchedTrainer = (trainers || []).find(
        (tr: any) => tr && String(tr.code || '').trim().toUpperCase() === rawCode.toUpperCase()
      );
      if (matchedTrainer) {
        const qCfg = getQuickUnlockConfig();
        const codeOnlyAllowed = qCfg.allowTrainerCodeOnlyUnlock !== false;
        if (!codeOnlyAllowed && !rawPassword) {
          return res.status(200).json({
            success: false,
            requiresPassword: true,
            unlockRole: 'trainer',
            message: `Ø£Ø¯Ø®Ù„ ÙƒÙ„Ù…Ø© Ù…Ø±ÙˆØ± Ø§Ù„Ù…Ø¯Ø±Ø¨ (${matchedTrainer.name}) Ù„Ù„Ù…ØªØ§Ø¨Ø¹Ø©.`
          });
        }
        if (rawPassword || !codeOnlyAllowed) {
          const storedHash = String((matchedTrainer as any).portalPasswordHash || '').trim();
          const legacyPlain = String(matchedTrainer.portalPassword || '').trim();
          const hasPwd = Boolean(storedHash || legacyPlain);
          const okPwd = hasPwd
            ? (storedHash && constantTimeEqual(storedHash, hashPassword(rawPassword))) ||
              (legacyPlain && constantTimeEqual(legacyPlain, rawPassword))
            : Boolean(
                matchedTrainer.phone &&
                  String(matchedTrainer.phone).replace(/\D/g, '') === rawPassword.replace(/\D/g, '')
              );
          if (!okPwd) {
            return res.status(401).json({ success: false, error: 'ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± ØºÙŠØ± ØµØ­ÙŠØ­Ø©.' });
          }
        }
        appendLabAudit({
          action: 'lab_device_trainer_unlock',
          branchId: (matchedTrainer as any).branchId || 'all',
          actorId: String(matchedTrainer.id || matchedTrainer.code || 'trainer'),
          actorName: String(matchedTrainer.name || 'Ù…Ø¯Ø±Ø¨'),
          actorRole: 'trainer',
          status: 'ok',
          details: `Trainer ${String(matchedTrainer.code || '').toUpperCase()} unlocked lab device ${deviceId} (codeOnly=${!rawPassword})`
        });
        touchLabAgentSession(deviceId, {
          studentCode: String(matchedTrainer.code || '').toUpperCase(),
          studentName: `Ø§Ù„Ù…Ø¯Ø±Ø¨: ${matchedTrainer.name || ''}`,
          sessionActive: true
        });
        return res.json({
          success: true,
          unlocked: true,
          unlockRole: 'trainer',
          desktopMode: 'trainer',
          hideBubbleDefault: false,
          code: String(matchedTrainer.code || '').toUpperCase(),
          displayName: String(matchedTrainer.name || 'Ù…Ø¯Ø±Ø¨'),
          allowDesktopFree: true,
          allowSettings: false
        });
      }

      return res.status(403).json({
        success: false,
        error: 'Ø§Ù„ÙƒÙˆØ¯ ØºÙŠØ± ØµØ­ÙŠØ­ Ø£Ùˆ ØºÙŠØ± Ù…Ø³Ø¬Ù„ â€” ØªØ£ÙƒØ¯ Ù…Ù† ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ Ø£Ùˆ Ø§Ø·Ù„Ø¨ ÙƒÙˆØ¯ Ø§Ù„Ø²ÙŠØ§Ø±Ø© Ù…Ù† Ø§Ù„Ù…Ø¯Ø±Ø¨.'
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'ØªØ¹Ø°Ø± Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø§Ù„ÙƒÙˆØ¯ Ø­Ø§Ù„ÙŠØ§Ù‹.' });
    }
  });

  apiRouter.put(['/test-access/:idOrCode', '/temp-access/:idOrCode'], requireRole(['super_admin', 'admin', 'branch_manager']), (req: AuthenticatedRequest, res: Response) => {
    const updated = updateTemporaryAccessAccount(String(req.params.idOrCode || ''), req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Ø§Ù„ØªØµØ±ÙŠØ­ Ø§Ù„Ù…Ø¤Ù‚Øª ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯.' });
    }
    return res.json({ success: true, account: updated });
  });

  apiRouter.post(['/test-access/:idOrCode/toggle', '/temp-access/:idOrCode/toggle'], requireRole(['super_admin', 'admin', 'branch_manager']), (req: AuthenticatedRequest, res: Response) => {
    const targetStatus = req.body?.status;
    if (!['active', 'disabled', 'revoked'].includes(targetStatus)) {
      return res.status(400).json({ success: false, error: 'Ø§Ù„Ø­Ø§Ù„Ø© Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø© ÙŠØ¬Ø¨ Ø£Ù† ØªÙƒÙˆÙ† active Ø£Ùˆ disabled Ø£Ùˆ revoked.' });
    }
    const updated = toggleTemporaryAccessStatus(String(req.params.idOrCode || ''), targetStatus);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Ø§Ù„ØªØµØ±ÙŠØ­ Ø§Ù„Ù…Ø¤Ù‚Øª ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯.' });
    }
    appendLabAudit({
      action: `temp_access_status_${targetStatus}`,
      branchId: updated.branchId,
      actorId: req.user!.id,
      actorName: req.user!.fullName || req.user!.username,
      actorRole: req.user!.role,
      status: 'ok',
      details: `Set temp code ${updated.code} -> ${targetStatus}`
    });
    return res.json({ success: true, account: updated });
  });

  apiRouter.post(['/test-access/:idOrCode/approve', '/temp-access/:idOrCode/approve'], requireRole(['super_admin', 'admin', 'branch_manager']), (req: AuthenticatedRequest, res: Response) => {
    const decision = req.body?.decision === 'rejected' ? 'rejected' : 'approved';
    const updated = approveTemporaryAccessEntry(String(req.params.idOrCode || ''), decision, {
      id: req.user!.id,
      name: req.user!.fullName || req.user!.username
    });
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Ø§Ù„ØªØµØ±ÙŠØ­ Ø§Ù„Ù…Ø¤Ù‚Øª ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯.' });
    }
    return res.json({ success: true, account: updated });
  });

  // Promote temporary guest pass to a permanent registered student (ÙƒÙˆØ¯ Ø«Ø§Ø¨Øª)
  apiRouter.post(['/test-access/:idOrCode/promote-student', '/temp-access/:idOrCode/promote-student'], requireRole(['super_admin', 'admin', 'branch_manager']), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const needle = String(req.params.idOrCode || '').trim();
      const tempList = listTestAccessAccounts().accounts;
      const tempAcc = tempList.find((a) => a.id.toUpperCase() === needle.toUpperCase() || a.code.toUpperCase() === needle.toUpperCase());
      if (!tempAcc) {
        return res.status(404).json({ success: false, error: 'Ø§Ù„ØªØµØ±ÙŠØ­ Ø§Ù„Ù…Ø¤Ù‚Øª ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯.' });
      }
      if (tempAcc.linkedStudentId || tempAcc.status === 'promoted') {
        const allTrainees = await TraineeRepo.getAll();
        const existingStudent = allTrainees.find((t: any) => t.id === tempAcc.linkedStudentId);
        return res.json({
          success: true,
          alreadyPromoted: true,
          permanentCode: tempAcc.promotedStudentCode || existingStudent?.code,
          trainee: existingStudent || null,
          account: tempAcc
        });
      }

      const b = req.body || {};
      const fullName = String(b.fullName || tempAcc.visitorName || '').trim();
      if (!fullName) {
        return res.status(400).json({ success: false, error: 'ÙŠØ¬Ø¨ ØªØ³Ø¬ÙŠÙ„ Ø§Ø³Ù… Ø§Ù„Ø·Ø§Ù„Ø¨ Ù‚Ø¨Ù„ ØªØ±Ù‚ÙŠØªÙ‡ Ù„ÙƒÙˆØ¯ Ø¯Ø§Ø¦Ù….' });
      }
      const phone = String(b.phone || tempAcc.visitorPhone || '').trim();
      const branchId = String(b.branchId || tempAcc.branchId || 'branch-1');
      const groupId = String(b.groupId || tempAcc.groupId || '');
      const d = db.getData();
      const groupObj = (d.groups || []).find((g: any) => g.id === groupId);
      const courseId = String(b.courseId || tempAcc.courseId || groupObj?.courseId || '');
      const courseObj = (d.courses || []).find((c: any) => c.id === courseId);

      const allTrainees = await TraineeRepo.getAll();
      let prefix = 'A';
      if (courseObj?.grade) prefix = db.getPrefixForGradeOrCourse(courseObj.grade);
      else if (groupObj?.grade) prefix = db.getPrefixForGradeOrCourse(groupObj.grade);
      else if (courseObj?.name) prefix = db.getPrefixForGradeOrCourse(courseObj.name);
      const freedList = d.freedTraineeCodes || [];
      const permanentCode = await allocateNextTraineeCode((prefix || 'A').toUpperCase(), allTrainees, groupId || undefined, freedList);

      if (Array.isArray(d.freedTraineeCodes)) {
        d.freedTraineeCodes = d.freedTraineeCodes.filter(
          (f: any) => f && f.code && f.code.toUpperCase() !== permanentCode.toUpperCase()
        );
      }

      const traineeId = `trainee-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const today = new Date().toISOString().split('T')[0];
      const ARABIC_MONTHS_MAP: Record<number, string> = {
        1: 'ÙŠÙ†Ø§ÙŠØ±', 2: 'ÙØ¨Ø±Ø§ÙŠØ±', 3: 'Ù…Ø§Ø±Ø³', 4: 'Ø£Ø¨Ø±ÙŠÙ„', 5: 'Ù…Ø§ÙŠÙˆ', 6: 'ÙŠÙˆÙ†ÙŠÙˆ',
        7: 'ÙŠÙˆÙ„ÙŠÙˆ', 8: 'Ø£ØºØ³Ø·Ø³', 9: 'Ø³Ø¨ØªÙ…Ø¨Ø±', 10: 'Ø£ÙƒØªÙˆØ¨Ø±', 11: 'Ù†ÙˆÙÙ…Ø¨Ø±', 12: 'Ø¯ÙŠØ³Ù…Ø¨Ø±'
      };
      const startBillingMonth = `${ARABIC_MONTHS_MAP[new Date().getMonth() + 1]} ${new Date().getFullYear()}`;
      const feeAmount = Number(courseObj?.price || courseObj?.feeAmount || 0) || 0;

      const createPayload: any = {
        fullName,
        phone,
        parentPhone: phone,
        branchId,
        groupId: groupId || undefined,
        courseId: courseId || undefined,
        grade: courseObj?.grade || groupObj?.grade || undefined,
        code: permanentCode,
        prefix: permanentCode.match(/^([A-Za-z]+)/)?.[1]?.toUpperCase() || prefix,
        feeAmount,
        discountAmount: 0,
        netAmount: groupId ? feeAmount : 0,
        paidAmount: 0,
        remainingAmount: groupId ? feeAmount : 0,
        totalPoints: 0,
        points: 0,
        attendanceRate: 100,
        subscriptionStartDate: today,
        startBillingMonth,
        registrationDate: today,
        firstAttendanceDate: tempAcc.checkInAt ? tempAcc.checkInAt.split('T')[0] : today,
        status: 'active',
        promotedFromTempCode: tempAcc.code,
        createdAt: new Date().toISOString()
      };

      const created = await TraineeRepo.create(traineeId, createPayload);

      // Carry over today's check-in as present if the guest already attended today
      if (tempAcc.checkInAt && tempAcc.checkInAt.split('T')[0] === today) {
        const attId = `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const attRec: any = {
          id: attId,
          date: today,
          time: new Date(tempAcc.checkInAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
          branchId,
          groupId: groupId || '',
          courseId: courseId || '',
          traineeId: created.id,
          status: 'present',
          notes: `Ø­Ø¶ÙˆØ± Ù…ÙØ±Ø­Ù‘Ù„ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ù…Ù† ÙƒÙˆØ¯ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„Ù…Ø¤Ù‚Øª (${tempAcc.code})`
        };
        if (!Array.isArray(d.attendance)) d.attendance = [];
        d.attendance.push(attRec);
        AttendanceRepo.create(attId, attRec).catch(() => {});
      }

      const updatedAcc = markTempAccessPromoted(tempAcc.code, created.id, permanentCode);
      db.logAudit({
        userId: req.user!.id,
        userName: req.user!.fullName || req.user!.username,
        action: 'ØªØ±Ù‚ÙŠØ© Ø¯Ø®ÙˆÙ„ Ù…Ø¤Ù‚Øª Ø¥Ù„Ù‰ Ø·Ø§Ù„Ø¨ Ø¯Ø§Ø¦Ù…',
        entity: 'Ø§Ù„Ù…ØªØ¯Ø±Ø¨ÙˆÙ†',
        entityId: created.id,
        branchId,
        details: `ØªÙ… ØªØ­ÙˆÙŠÙ„ Ø§Ù„ÙƒÙˆØ¯ Ø§Ù„Ù…Ø¤Ù‚Øª [${tempAcc.code}] Ø¥Ù„Ù‰ Ù…ØªØ¯Ø±Ø¨ Ø¯Ø§Ø¦Ù… (${fullName}) Ø¨ÙƒÙˆØ¯ Ø«Ø§Ø¨Øª [${permanentCode}]`
      } as any);
      await db.saveLocalOnly();

      appendLabAudit({
        action: 'temp_access_promoted_to_student',
        branchId,
        actorId: req.user!.id,
        actorName: req.user!.fullName || req.user!.username,
        actorRole: req.user!.role,
        status: 'ok',
        details: `Promoted temp code ${tempAcc.code} -> permanent trainee ${permanentCode} (${fullName})`
      });

      return res.json({
        success: true,
        permanentCode,
        trainee: created,
        account: updatedAcc
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'ØªØ¹Ø°Ø± ØªØ±Ù‚ÙŠØ© Ø§Ù„Ø·Ø§Ù„Ø¨ Ù„ÙƒÙˆØ¯ Ø¯Ø§Ø¦Ù…' });
    }
  });

  apiRouter.delete(['/test-access/:idOrCode', '/temp-access/:idOrCode'], requireRole(['super_admin', 'admin', 'branch_manager']), (req: AuthenticatedRequest, res: Response) => {
    const revoked = revokeTestAccessAccount(String(req.params.idOrCode || ''));
    if (!revoked) {
      return res.status(404).json({ success: false, error: 'Ø­Ø³Ø§Ø¨ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„Ù…Ø¤Ù‚Øª ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯.' });
    }
    return res.json({ success: true, account: revoked });
  });

  const tempLoginLimiter = createRateLimiter(15, 5 * 60 * 1000);
  apiRouter.post('/temp-access/login', tempLoginLimiter, async (req: Request, res: Response) => {
    const b = req.body || {};
    const rawInput = String(b.code || b.codeOrPhone || '').trim();
    if (!rawInput) {
      return res.status(400).json({ success: false, error: 'Ø£Ø¯Ø®Ù„ ÙƒÙˆØ¯ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„Ù…Ø¤Ù‚Øª Ø£Ùˆ Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ.' });
    }
    let lookupCode = rawInput;
    if (!isTempCodeSyntax(rawInput)) {
      const byPhone = findActiveTempAccessByPhone(rawInput);
      if (!byPhone) {
        return res.status(400).json({ success: false, error: 'Ø§Ù„ÙƒÙˆØ¯ Ø£Ùˆ Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ ØºÙŠØ± Ù…Ø±ØªØ¨Ø· Ø¨ØªØµØ±ÙŠØ­ Ø¯Ø®ÙˆÙ„ Ù…Ø¤Ù‚Øª Ù†Ø´Ø·.' });
      }
      lookupCode = byPhone.code;
    }

    const preview = getTempAccessAccountByCode(lookupCode);
    if (!preview) {
      return res.status(404).json({ success: false, error: 'ÙƒÙˆØ¯ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø§Ù„Ù…Ø¤Ù‚Øª ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯.' });
    }
    if (preview.status === 'paused' || preview.status === 'revoked') {
      return res.status(403).json({ success: false, error: 'Ù‡Ø°Ø§ Ø§Ù„ØªØµØ±ÙŠØ­ Ø§Ù„Ù…Ø¤Ù‚Øª Ù…ÙˆÙ‚ÙˆÙ Ø­Ø§Ù„ÙŠØ§Ù‹ Ù…Ù† Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©.' });
    }
    if (preview.approvalStatus === 'pending' || preview.status === 'pending_approval') {
      return res.status(403).json({ success: false, error: 'Ù‡Ø°Ø§ Ø§Ù„ØªØµØ±ÙŠØ­ Ø¨Ø§Ù†ØªØ¸Ø§Ø± Ù…ÙˆØ§ÙÙ‚Ø© Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© Ù‚Ø¨Ù„ Ø§Ø³ØªØ®Ø¯Ø§Ù…Ù‡.' });
    }
    if (preview.approvalStatus === 'rejected') {
      return res.status(403).json({ success: false, error: 'ØªÙ… Ø±ÙØ¶ Ø·Ù„Ø¨ Ø§Ù„ØªØµØ±ÙŠØ­ Ø§Ù„Ù…Ø¤Ù‚Øª.' });
    }
    if (preview.status === 'expired' || new Date(preview.expiresAt).getTime() <= Date.now()) {
      return res.status(403).json({ success: false, error: 'Ø§Ù†ØªÙ‡Øª ØµÙ„Ø§Ø­ÙŠØ© Ø§Ù„ØªØµØ±ÙŠØ­ Ø§Ù„Ù…Ø¤Ù‚Øª.' });
    }
    if (preview.maxUses && Number(preview.usageCount || 0) >= Number(preview.maxUses)) {
      return res.status(403).json({ success: false, error: 'ØªÙ… Ø§Ø³ØªÙ†ÙØ§Ø¯ Ø¹Ø¯Ø¯ Ù…Ø±Ø§Øª Ø§Ø³ØªØ®Ø¯Ø§Ù… Ù‡Ø°Ø§ Ø§Ù„ØªØµØ±ÙŠØ­ Ø§Ù„Ù…Ø¤Ù‚Øª.' });
    }
    if ((preview.roleType === 'student' || preview.roleType === 'temp_lab_user') && !preview.visitorName && !String(b.visitorName || '').trim()) {
      return res.json({
        success: false,
        requiresVisitorInfo: true,
        tempCode: preview.code,
        groupName: preview.groupName || '',
        branchName: preview.branchName || '',
        lectureTitle: preview.lectureTitle || '',
        message: 'Ø£Ø¯Ø®Ù„ Ø§Ø³Ù…Ùƒ ÙˆØ±Ù‚Ù… Ù‡Ø§ØªÙÙƒ Ù„ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø­Ø¶ÙˆØ±'
      });
    }

    const sessionId = String(b.sessionId || `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress || '';
    const check = verifyTemporaryAccessCode(lookupCode, {
      expectedRole: b.expectedRole as TemporaryAccessRole | undefined,
      expectedBranchId: b.branchId ? String(b.branchId) : undefined,
      expectedGroupId: b.groupId ? String(b.groupId) : undefined,
      expectedLectureId: b.lectureId ? String(b.lectureId) : undefined,
      deviceId: b.deviceId ? String(b.deviceId) : undefined,
      deviceName: b.deviceName ? String(b.deviceName) : undefined,
      ipAddress: ip,
      sessionId,
      visitorName: b.visitorName ? String(b.visitorName) : undefined,
      visitorPhone: b.visitorPhone ? String(b.visitorPhone) : undefined
    });
    if (!check.valid || !check.account) {
      return res.status(403).json({ success: false, error: check.reason || 'ØªØ¹Ø°Ø± Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø§Ù„ØªØµØ±ÙŠØ­ Ø§Ù„Ù…Ø¤Ù‚Øª.' });
    }
    const acc = check.account;
    const mappedRole =
      acc.roleType === 'trainer'
        ? 'trainer'
        : acc.roleType === 'accountant'
        ? 'accountant'
        : acc.roleType === 'parent'
        ? 'parent'
        : 'student';

    // Record isolated lecture attendance entry when one-lecture pass is used (never pollutes financial ledgers)
    if (acc.passMode === 'one_lecture' || acc.groupId) {
      recordSandboxActivity(
        acc.code,
        acc.branchId,
        'one_lecture_attendance_checkin',
        {
          groupId: acc.groupId,
          lectureId: acc.lectureId,
          lectureTitle: acc.lectureTitle || acc.groupName || '',
          visitorName: acc.visitorName || b.visitorName || acc.label,
          visitorPhone: acc.visitorPhone || b.visitorPhone || '',
          deviceId: b.deviceId || 'WEB-BROWSER'
        },
        { roleType: acc.roleType, passMode: acc.passMode }
      );
    } else {
      recordSandboxActivity(
        acc.code,
        acc.branchId,
        'temp_access_login',
        { deviceId: b.deviceId || 'WEB-BROWSER', visitorName: acc.visitorName || '' },
        { roleType: acc.roleType, passMode: acc.passMode }
      );
    }

    const token = signSessionToken({
      id: acc.id,
      username: acc.code,
      role: mappedRole,
      portalRole: acc.roleType === 'accountant' ? 'collector' : acc.roleType === 'trainer' ? 'trainer' : undefined,
      branchId: acc.branchId,
      trainerId: acc.roleType === 'trainer' || acc.roleType === 'accountant' ? acc.id : undefined,
      traineeId: acc.roleType === 'student' || acc.roleType === 'temp_lab_user' ? acc.id : undefined,
      allowedTraineeIds: [acc.id],
      fullName: acc.visitorName ? `${acc.visitorName} (Ø¯Ø®ÙˆÙ„ Ù…Ø¤Ù‚Øª)` : `${acc.label}`
    });

    return res.json({
      success: true,
      token,
      sessionId,
      isSandbox: acc.isSandbox,
      tempAccount: acc
    });
  });

  apiRouter.post('/temp-access/checkout', (req: Request, res: Response) => {
    const code = String(req.body?.code || req.body?.idOrCode || '').trim();
    if (!code) {
      return res.status(400).json({ success: false, error: 'ÙƒÙˆØ¯ Ø§Ù„ØªØµØ±ÙŠØ­ Ù…Ø·Ù„ÙˆØ¨ Ù„ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø®Ø±ÙˆØ¬.' });
    }
    const updated = checkoutTemporaryAccessSession(code, req.body?.deviceId ? String(req.body.deviceId) : undefined);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Ø§Ù„ØªØµØ±ÙŠØ­ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯.' });
    }
    recordSandboxActivity(
      updated.code,
      updated.branchId,
      'temp_access_checkout',
      { deviceId: req.body?.deviceId || 'WEB-BROWSER', checkOutAt: updated.checkOutAt },
      { roleType: updated.roleType, passMode: updated.passMode }
    );
    return res.json({ success: true, account: updated });
  });

  apiRouter.post(['/test-access/sandbox-activity', '/temp-access/sandbox-activity'], requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { testAccessCode, branchId, action, details, roleType, passMode } = req.body || {};
    if (!testAccessCode) {
      return res.status(400).json({ success: false, error: 'testAccessCode Ù…Ø·Ù„ÙˆØ¨.' });
    }
    recordSandboxActivity(
      String(testAccessCode),
      String(branchId || 'branch-1'),
      String(action || 'sandbox_event'),
      details || {},
      { roleType, passMode }
    );
    return res.json({ success: true, isolated: true });
  });

  // =========================================================================
  // 9. CONFLICT-SAFE SYNC RECONCILIATION & SUBMISSIONS ARCHIVE
  // =========================================================================
  apiRouter.post('/sync/reconcile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body || {};
    const idempotencyKey = String(req.headers['x-idempotency-key'] || body.idempotencyKey || '');
    if (!idempotencyKey || !body.entityType) {
      return res.status(400).json({ success: false, error: 'idempotencyKey Ùˆ entityType Ù…Ø·Ù„ÙˆØ¨Ø§Ù† Ù„Ù„Ù…Ø²Ø§Ù…Ù†Ø© Ø§Ù„Ø¢Ù…Ù†Ø©.' });
    }
    const record = reconcileEntitySync({
      operationId: body.operationId,
      idempotencyKey,
      userId: req.user!.id,
      deviceId: String(body.deviceId || 'WEB'),
      branchId: String(body.branchId || req.user!.branchId || 'branch-1'),
      entityType: body.entityType,
      origin: body.origin || 'CLOUD',
      entityId: body.entityId ? String(body.entityId) : undefined,
      payload: body.payload && typeof body.payload === 'object' ? body.payload : {}
    });
    return res.status(record.syncStatus === 'conflict' ? 409 : 200).json({
      success: record.syncStatus !== 'conflict',
      record
    });
  });

  apiRouter.get('/sync/conflicts', requireRole(STAFF_ROLES_STRICT), (req: AuthenticatedRequest, res: Response) => {
    const branchId = String(req.query.branchId || 'all');
    return res.json({ success: true, conflicts: listSyncConflicts(branchId) });
  });

  apiRouter.post('/sync/conflicts/:operationId/resolve', requireRole(['super_admin', 'admin', 'branch_manager', 'accountant']), (req: AuthenticatedRequest, res: Response) => {
    const choice = req.body?.choice;
    if (!['keep_existing', 'accept_incoming', 'keep_both'].includes(choice)) {
      return res.status(400).json({ success: false, error: 'Ø®ÙŠØ§Ø± ÙØ¶ Ø§Ù„ØªØ¹Ø§Ø±Ø¶ ØºÙŠØ± ØµØ§Ù„Ø­.' });
    }
    const resolved = resolveSyncConflictRecord(String(req.params.operationId || ''), choice, {
      id: req.user!.id,
      name: req.user!.fullName || req.user!.username
    });
    if (!resolved) {
      return res.status(404).json({ success: false, error: 'Ø§Ù„ØªØ¹Ø§Ø±Ø¶ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯.' });
    }
    return res.json({ success: true, record: resolved });
  });

  apiRouter.post('/lab/submissions', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const b = req.body || {};
    if (!b.studentCode || !b.fileName || !b.localPath) {
      return res.status(400).json({ success: false, error: 'ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ ÙˆØ§Ø³Ù… Ø§Ù„Ù…Ù„Ù ÙˆØ§Ù„Ù…Ø³Ø§Ø± Ø§Ù„Ù…Ø­Ù„ÙŠ Ù…Ø·Ù„ÙˆØ¨Ø© Ù„Ø­ÙØ¸ Ø§Ù„ØªØ³Ù„ÙŠÙ….' });
    }
    const isLanOnly = b.origin === 'LOCAL' || b.origin === 'LAB';
    // LAN local transfers do NOT consume cloud Firestore quota!
    if (!isLanOnly && b.driveFileId) {
      recordStudentQuotaUsage({
        studentId: b.studentId || req.user?.traineeId,
        studentCode: String(b.studentCode),
        groupId: b.groupId,
        branchId: b.branchId || req.user?.branchId,
        source: 'portal',
        operation: 'upload',
        units: 1,
        critical: true,
        endpoint: '/api/lab/submissions'
      });
    }
    const submission = recordLabSubmission({
      idempotencyKey: String(req.headers['x-idempotency-key'] || b.idempotencyKey || `${b.studentCode}:${b.fileName}:${b.sha256 || Date.now()}`),
      studentId: String(b.studentId || req.user?.traineeId || b.studentCode),
      studentCode: String(b.studentCode).toUpperCase(),
      studentName: String(b.studentName || req.user?.fullName || b.studentCode),
      courseId: b.courseId,
      courseName: String(b.courseName || 'Ø¯ÙˆØ±Ø© ØªØ¯Ø±ÙŠØ¨ÙŠØ©'),
      groupId: b.groupId,
      groupName: String(b.groupName || 'Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø©'),
      branchId: String(b.branchId || req.user?.branchId || 'branch-1'),
      deviceId: String(b.deviceId || 'LOCAL-PC'),
      origin: b.origin || 'LAB',
      fileName: String(b.fileName),
      mimeType: b.mimeType,
      relativePath: String(b.relativePath || ''),
      localPath: String(b.localPath),
      sha256: String(b.sha256 || ''),
      sizeBytes: Number(b.sizeBytes) || 0,
      syncStatus: b.driveFileId ? 'synced' : (b.syncStatus || 'local_only'),
      driveFileId: b.driveFileId,
      driveWebViewLink: b.driveWebViewLink,
      notes: b.notes
    });
    return res.json({ success: true, submission });
  });

  apiRouter.get('/lab/submissions', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const requestedStudent = String(req.query.studentCode || '').trim();
    const studentCode =
      user.role === 'student' ? String(user.username || user.traineeId || '') : requestedStudent || undefined;
    const submissions = listLabSubmissions({
      branchId: user.branchId && !['super_admin', 'admin'].includes(user.role) ? user.branchId : String(req.query.branchId || 'all'),
      studentCode,
      groupId: req.query.groupId ? String(req.query.groupId) : undefined
    });
    return res.json({ success: true, submissions });
  });

  // =========================================================================
  // 10. DESKTOP COMPANION ROLE BOUNDARY VERIFICATION & DIRECTOR OPS CENTER
  // =========================================================================
  apiRouter.get('/desktop/role-check', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const rawRequested = String(req.query.appRole || 'nagah_tr').toLowerCase();
    const canonicalRequested = normalizeDesktopAppRole(rawRequested);
    const userRole = req.user!.role;
    const portalRole = req.user!.portalRole;
    const isTopAdmin = ['super_admin', 'admin', 'branch_manager'].includes(userRole);
    const isCollectorOrAccountant = userRole === 'accountant' || portalRole === 'collector';
    const isDualPortal = portalRole === 'dual' || ['super_admin', 'admin'].includes(userRole);
    const isTrainerOnly = userRole === 'trainer' && portalRole !== 'collector' && portalRole !== 'dual';

    let allowed = false;
    const allowedTrModes: Array<'trainer' | 'accountant'> = [];
    if (isDualPortal) {
      allowedTrModes.push('trainer', 'accountant');
    } else if (isCollectorOrAccountant) {
      allowedTrModes.push('accountant');
    } else if (userRole === 'trainer' || isTopAdmin) {
      allowedTrModes.push('trainer');
    }

    if (canonicalRequested === 'nagah_lab') {
      allowed = userRole === 'student' || isTopAdmin || userRole === 'trainer';
    } else if (canonicalRequested === 'nagah_tr') {
      if (rawRequested === 'teacher') {
        allowed = isTrainerOnly || isDualPortal || isTopAdmin;
      } else if (rawRequested === 'accountant') {
        allowed = isCollectorOrAccountant || isDualPortal || isTopAdmin;
      } else {
        allowed = allowedTrModes.length > 0;
      }
    } else if (canonicalRequested === 'nagah') {
      allowed = isTopAdmin || userRole === 'admin_staff' || userRole === 'accountant' || userRole === 'receptionist';
    }

    if (!allowed) {
      return res.status(403).json({
        success: false,
        allowed: false,
        error: `403 Forbidden: Ø¯ÙˆØ±Ùƒ Ø§Ù„Ø­Ø§Ù„ÙŠ (${isCollectorOrAccountant ? 'Ù…Ø­Ø§Ø³Ø¨' : userRole}) ØºÙŠØ± Ù…ØµØ±Ø­ Ù„Ù‡ Ø¨Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø¹Ø¨Ø± ØªØ·Ø¨ÙŠÙ‚ (${canonicalRequested}).`
      });
    }
    return res.json({
      success: true,
      allowed: true,
      appRole: canonicalRequested,
      portalMode: isDualPortal ? 'dual' : isCollectorOrAccountant ? 'accountant' : isTrainerOnly ? 'trainer' : userRole,
      allowedTrModes,
      displayRoleAr: isDualPortal
        ? 'Ù…Ø¯Ø±Ø¨ + Ù…Ø­Ø§Ø³Ø¨ (ØµÙ„Ø§Ø­ÙŠØ© Ù…Ø²Ø¯ÙˆØ¬Ø©)'
        : isCollectorOrAccountant
        ? 'Ù…Ø­Ø§Ø³Ø¨'
        : userRole === 'trainer'
        ? 'Ù…Ø¯Ø±Ø¨'
        : userRole === 'student'
        ? 'Ø·Ø§Ù„Ø¨'
        : 'Ø¥Ø¯Ø§Ø±Ø©',
      user: req.user
    });
  });

  apiRouter.get('/ops-center/summary', requireRole(['super_admin', 'admin', 'branch_manager']), (req: AuthenticatedRequest, res: Response) => {
    const branchId = String(req.query.branchId || 'all');
    const fleet = listLabAgentsSummary(branchId);
    const conflicts = listSyncConflicts(branchId);
    const submissions = listLabSubmissions({ branchId });
    const tempAccess = listTestAccessAccounts({ branchId });
    const data = db.getData();

    const scopedTrainees = (data.trainees || []).filter((t: any) => branchId === 'all' || !t.branchId || t.branchId === branchId);
    const scopedTraineeIds = new Set(scopedTrainees.map((t: any) => t.id));
    const offlineDevices = fleet.devices.filter((d: any) => d.status === 'offline');
    const failedUpdates = fleet.devices.filter((d: any) => d.updateStatus === 'failed' || d.updateStatus === 'rollback');
    const unsyncedSubmissions = submissions.filter((s: any) => s.syncStatus !== 'synced');
    const pendingTempApprovals = tempAccess.accounts.filter((a: any) => a.status === 'pending_approval');

    const recentAbsences = (data.attendance || [])
      .filter((a: any) => a && a.status === 'absent' && (branchId === 'all' || a.branchId === branchId || (a.traineeId && scopedTraineeIds.has(a.traineeId))))
      .slice(-40);
    const incompleteExams = (data.examResults || [])
      .filter((r: any) => r && (r.status === 'in_progress' || r.needsReview || r.incomplete))
      .slice(0, 30);
    const pendingFinanceReviews = (data.payments || [])
      .filter((p: any) => p && p.status === 'pending' && (branchId === 'all' || p.branchId === branchId));

    const overdueTrainees = scopedTrainees.filter((t: any) => Number(t.remainingAmount || 0) > 0);
    const quota = getQuotaDashboardSummary();

    return res.json({
      success: true,
      generatedAt: new Date().toISOString(),
      branchId,
      counts: {
        totalDevices: fleet.devices.length,
        onlineDevices: fleet.devices.filter((d: any) => d.status === 'online').length,
        offlineDevices: offlineDevices.length,
        failedUpdates: failedUpdates.length,
        unsyncedSubmissions: unsyncedSubmissions.length,
        syncConflicts: conflicts.length,
        pendingTempApprovals: pendingTempApprovals.length,
        recentAbsences: recentAbsences.length,
        overdueStudents: overdueTrainees.length,
        incompleteExams: incompleteExams.length,
        pendingFinanceReviews: pendingFinanceReviews.length
      },
      alerts: {
        offlineDevices: offlineDevices.slice(0, 15).map((d: any) => ({ deviceId: d.deviceId, machineName: d.machineName, branchId: d.branchId, lastHeartbeatAt: d.lastHeartbeatAt })),
        failedUpdates: failedUpdates.slice(0, 15).map((d: any) => ({ deviceId: d.deviceId, machineName: d.machineName, updateStatus: d.updateStatus, updateMessage: d.updateMessage, rollbackReason: d.rollbackReason })),
        syncConflicts: conflicts.slice(0, 15),
        unsyncedSubmissions: unsyncedSubmissions.slice(0, 15),
        pendingTempApprovals: pendingTempApprovals.slice(0, 15),
        pendingFinanceReviews: pendingFinanceReviews.slice(0, 15)
      },
      quotaStatus: quota?.status || 'healthy'
    });
  });
}

const STAFF_ROLES_STRICT = ['super_admin', 'admin', 'branch_manager', 'admin_staff', 'accountant', 'receptionist'];
