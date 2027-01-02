import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import os from "os";
import { versionRouter } from './versionRouter';
import { domainRouter } from '../src/server/domainRoutes';
import { usbRouter } from './routes/usbRoutes';
import { secureDb } from './secureDbConnection';
import { migrationManager } from './migrationManager';
import { db } from './db';
import { getSystemQuotaStatus } from './systemQuotaService';
import { registerOgPreviewRoutes } from './ogPreviewService';
import { getCloudQuotaStatus, hasFirestoreServiceAccountCredentials } from './firestoreStorage';
import { getD1RuntimeStatus } from './cloudflareD1';

import { authMiddleware, requireRole, getAllowedCorsOrigin, STAFF_ROLES } from './securityMiddleware';
import {
  socialRouter,
  handleMetaWebhookVerify,
  handleMetaWebhookReceive
} from './routes/socialRoutes';

const app = express();

// Global trailing slash removal middleware
app.use((req, res, next) => {
  if (req.url && req.url.length > 1) {
    const qIndex = req.url.indexOf('?');
    if (qIndex !== -1) {
      const pathPart = req.url.substring(0, qIndex);
      const queryPart = req.url.substring(qIndex);
      if (pathPart.endsWith('/') && pathPart.length > 1) {
        req.url = pathPart.replace(/\/+$/, '') + queryPart;
      }
    } else {
      if (req.url.endsWith('/') && req.url.length > 1) {
        req.url = req.url.replace(/\/+$/, '');
      }
    }
  }
  next();
});

// Verify secure database connection & integrity on startup (guarded for serverless & Cloudflare Workers)
const isCloudflareWorker = Boolean(
  process.env.CLOUDFLARE_WORKERS ||
  process.env.CF_PAGES ||
  typeof (globalThis as any).WebSocketPair !== 'undefined' ||
  (typeof navigator !== 'undefined' && /Cloudflare-Workers/i.test(navigator.userAgent || ''))
);
const isServerless = Boolean(
  isCloudflareWorker ||
  process.env.VERCEL ||
  process.env.AWS_LAMBDA_FUNCTION_NAME ||
  process.env.VERCEL_ENV
);
if (!isServerless) {
  try {
    secureDb.verifyIntegrity();
    migrationManager.runInitialMigrations();
  } catch (e: any) {
    console.warn('[Serverless Startup Notice]', e?.message || e);
  }
}

// Fast zero-hydration pulse endpoint for connectivity probes and Cloudflare Worker verification
app.get(['/pulse', '/api/pulse'], (_req, res) => {
  const data = db.getData() || ({} as any);
  res.json({
    success: true,
    ok: true,
    service: 'Nagah Core Backend',
    runtime: isCloudflareWorker ? 'cloudflare-workers' : isServerless ? 'serverless' : 'node',
    hydrated: db.isHydrated(),
    hasRealData: db.hasRealData(),
    traineesCount: Array.isArray(data.trainees) ? data.trainees.length : 0,
    examsCount: Array.isArray(data.exams) ? data.exams.length : 0,
    primaryDatabase: getD1RuntimeStatus().enabled ? 'cloudflare-d1' : 'local-disk+firestore',
    d1: getD1RuntimeStatus(),
    firestoreServiceAccountConfigured: hasFirestoreServiceAccountCredentials(),
    quota: getCloudQuotaStatus(),
    timestamp: new Date().toISOString()
  });
});

// Health check endpoints
app.get(['/health', '/api/health'], async (_req, res) => {
  let hasBundledData = false;
  let hasTmpData = false;
  let tmpDataSize = 0;
  let bundledDataSize = 0;
  let memDataKeys: string[] = [];
  let traineesCount = 0;
  let examsCount = 0;

  try {
    if (!isCloudflareWorker) {
      const bPath = path.join(process.cwd(), 'data', 'database.json');
      const tPath = path.join(os.tmpdir(), 'nagah_data', 'database.json');
      if (fs.existsSync(bPath)) { hasBundledData = true; bundledDataSize = fs.statSync(bPath).size; }
      if (fs.existsSync(tPath)) { hasTmpData = true; tmpDataSize = fs.statSync(tPath).size; }
    }

    if (getD1RuntimeStatus().enabled && !db.isHydrated()) {
      await db.ensureHydrated(false).catch(() => {});
    }

    if (db) {
      const data = db.getData() || ({} as any);
      memDataKeys = Object.keys(data);
      traineesCount = Array.isArray(data.trainees) ? data.trainees.length : 0;
      examsCount = Array.isArray(data.exams) ? data.exams.length : 0;
    }
  } catch {
    // ignore
  }

  const hasRealData = db.hasRealData();
  const d1Runtime = getD1RuntimeStatus();

  res.json({
    status: 'ok',
    service: 'Nagah Management System',
    environment: process.env.NODE_ENV || 'production',
    runtime: isCloudflareWorker ? 'cloudflare-workers' : isServerless ? 'serverless' : 'node',
    serverless: isServerless,
    database: 'active',
    hydrated: db.isHydrated(),
    hasRealData,
    degradedSeedFallback: !hasRealData,
    authoritativeProductionUrl: 'https://t.nagah.workers.dev',
    traineesCount,
    examsCount,
    primaryDatabase: d1Runtime.enabled ? 'cloudflare-d1' : 'local-disk+firestore',
    d1: d1Runtime,
    firestoreServiceAccountConfigured: hasFirestoreServiceAccountCredentials(),
    quota: getCloudQuotaStatus(),
    hasBundledData,
    bundledDataSize,
    hasTmpData,
    tmpDataSize,
    memDataKeys,
    timestamp: new Date().toISOString()
  });
});

// Unified 4-tier smart storage health report (D1 -> Firestore -> Local Disk -> Google Drive)
// Zero secrets or student PII exposed — safe for automated monitoring & GitHub checks.
app.get('/api/system/storage-health', async (_req, res) => {
  try {
    await db.ensureHydrated(false).catch(() => {});
    res.json({
      success: true,
      ...db.getSmartStorageHealthReport()
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Storage health check failed'
    });
  }
});

// Scoped CORS for allowed origins only (prevents untrusted cross-origin credential reflection)
app.use((req, res, next) => {
  const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
  const hostHeader = typeof req.headers.host === 'string' ? req.headers.host : undefined;
  const allowedOrigin = getAllowedCorsOrigin(originHeader, hostHeader);
  cors({
    origin: allowedOrigin ? allowedOrigin : false,
    credentials: Boolean(allowedOrigin),
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Idempotency-Key', 'x-user-role', 'x-user-id', 'x-branch-id', 'x-trainer-id', 'x-trainee-id', 'x-fresh', 'X-Requested-With']
  })(req, res, next);
});

// Meta Page Webhook (zero-polling event-driven sync) — must capture exact rawBody BEFORE global express.json()
app.get(['/api/social/webhooks/meta', '/social/webhooks/meta'], handleMetaWebhookVerify);
app.post(
  ['/api/social/webhooks/meta', '/social/webhooks/meta'],
  express.json({
    limit: '5mb',
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    }
  }),
  handleMetaWebhookReceive
);

app.use(express.json({ limit: '15mb' }));
app.use(express.text({ limit: '15mb', type: ['application/json', 'text/plain', '*/*'] }));

app.use((req: any, res: any, next: any) => {
  if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
    if (typeof req.body === 'string' && req.body.trim().startsWith('{')) {
      try {
        req.body = JSON.parse(req.body);
      } catch (e) {
        // Leave as string or let route handle it
      }
    }
  }
  next();
});

app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Public Dynamic OpenGraph Social Preview Images & /share/* landing pages for WhatsApp & Facebook
registerOgPreviewRoutes(app);

// Verify cryptographic session tokens before protected handlers
app.use(authMiddleware);

// Dedicated Quota & Cloud Health Endpoints for Cloud (Protected: Staff / Super Admin)
app.get(['/system/quota-status', '/api/system/quota-status'], requireRole(STAFF_ROLES), async (req, res) => {
  try {
    const forceRefresh = req.query.forceRefresh === 'true' || req.query.fresh === 'true';
    const status = await getSystemQuotaStatus(forceRefresh);
    res.json(status);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retrieve quota status: ' + err.message });
  }
});

app.post(['/system/quota-refresh', '/api/system/quota-refresh'], requireRole(STAFF_ROLES), async (_req, res) => {
  try {
    const status = await getSystemQuotaStatus(true);
    res.json({ success: true, status });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post(['/system/quota-config', '/api/system/quota-config'], requireRole(['super_admin', 'admin']), async (req, res) => {
  try {
    const { token, projectId, teamId } = req.body || {};
    const curDb = db.getData();
    if (!curDb.settings) curDb.settings = {} as any;

    curDb.settings.vercelApiToken = (token || '').trim();
    if (projectId) curDb.settings.vercelProjectId = (projectId || '').trim();
    if (teamId !== undefined) curDb.settings.vercelTeamId = (teamId || '').trim();

    await db.saveLocalOnly();
    const updatedStatus = await getSystemQuotaStatus(true);
    res.json({
      success: true,
      message: updatedStatus.Cloud.connected
        ? 'تم ربط حساب Cloud بنجاح وقراءة الاستهلاك اللحظي!'
        : 'تم حفظ الإعدادات بنجاح.',
      Cloud: updatedStatus.Cloud,
      status: updatedStatus
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'تعذر حفظ إعدادات Cloud: ' + err.message });
  }
});

// Ensure clients and edge proxies always receive up-to-date financial and academic state
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.url.includes('/export') && !req.url.includes('/backup')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  }
  next();
});

// Ensure database state is hydrated from cloud Firestore (skips local-only real-time routes to eliminate cold quota waste)
app.use(async (req, res, next) => {
  if (req.method === 'OPTIONS') {
    return next();
  }
  try {
    const urlPath = (req.url || '').replace(/^\/api/, '');
    const needsColdHydrationForLab =
      urlPath.startsWith('/agent/student-login') ||
      urlPath.startsWith('/agent/student-refresh') ||
      urlPath.startsWith('/lab/trainer-preview-accounts') ||
      urlPath.startsWith('/lab/trainer-student-portal-login') ||
      urlPath.startsWith('/lab/active-activity/broadcast') ||
      urlPath.startsWith('/public/exams/') ||
      urlPath.startsWith('/public/trainees/');
    const isLocalOnlyRoute =
      !needsColdHydrationForLab && (
        urlPath.startsWith('/health') ||
        urlPath.startsWith('/pulse') ||
        urlPath.startsWith('/lab/') ||
        urlPath.startsWith('/lab-agents/') ||
        urlPath.startsWith('/devices') ||
        urlPath.startsWith('/kiosk/') ||
        urlPath.startsWith('/agent/') ||
        urlPath.startsWith('/classroom/') ||
        urlPath.startsWith('/rtc/') ||
        urlPath.startsWith('/system/quota') ||
        urlPath.startsWith('/system/network-context') ||
        urlPath.startsWith('/audit-logs') ||
        urlPath.startsWith('/backup') ||
        urlPath.startsWith('/notifications') ||
        urlPath.startsWith('/student/messages/')
      );

    if ((!isLocalOnlyRoute && (!db.isHydrated() || req.method === 'GET')) || (needsColdHydrationForLab && !db.isHydrated())) {
      // Only honor force-fresh when authenticated; ensureHydrated still enforces 30s cooldown & 1-doc sync_meta check
      const isAuthenticatedStaff = Boolean((req as any).user && (req as any).user.role && (req as any).user.role !== 'student');
      const isFresh = isAuthenticatedStaff && (req.query?.fresh === 'true' || req.headers?.['x-fresh'] === 'true');
      const hydratePromise = db.ensureHydrated(isFresh).catch((err) => {
        console.warn('[Hydration Background Notice]', err?.message || err);
      });
      if (isServerless) {
        // Hard 4.5s cap on serverless so slow Firestore cold starts never trigger invocation timeout
        let timer: ReturnType<typeof setTimeout> | null = null;
        await Promise.race([
          hydratePromise,
          new Promise<void>((resolve) => {
            timer = setTimeout(resolve, 4500);
          })
        ]);
        if (timer) clearTimeout(timer);
      } else {
        await hydratePromise;
      }
    }
  } catch (e) {
    console.warn('[Hydration Middleware Notice]', e);
  }
  next();
});

app.use(['/api/social', '/social'], socialRouter);
app.use(['/api/domain', '/domain'], domainRouter);
app.use(['/api/usb', '/usb'], usbRouter);
app.use('/api', versionRouter);
app.use('/', versionRouter);

// JSON 404 Handler for all unhandled API requests so clients never receive unexpected HTML
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `API endpoint not found: ${req.method} ${req.originalUrl || req.url}`,
    code: 404
  });
});

// Global Express error handler for serverless resilience
app.use((err: any, req: any, res: any, next: any) => {
  console.error('[EXPRESS ERROR HANDLER]', err);
  if (res.headersSent) {
    return next(err);
  }
  res.status(500).json({
    success: false,
    error: err?.message || 'Internal Server Error'
  });
});

export default app;

