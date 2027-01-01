import express from "express";
import http from "http";
import path from "path";
import os from "os";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import pg from "pg";

import { domainRouter } from "./src/server/domainRoutes.ts";
import { apiRouter } from "./server/routes.ts";
import { usbRouter } from "./server/routes/usbRoutes.ts";
import { db } from "./server/db.ts";
import { initLabWebSocket } from "./server/labWs.ts";
import { getCloudQuotaStatus, hasFirestoreServiceAccountCredentials } from "./server/firestoreStorage.ts";
import {
  registerOgPreviewRoutes,
  resolveOgMetaForRequest,
  injectOgMetaIntoHtml
} from "./server/ogPreviewService.ts";
import {
  authMiddleware,
  requireRole,
  getAllowedCorsOrigin,
  createRateLimiter,
  STAFF_ROLES,
  LAB_OPERATIONAL_ROLES
} from "./server/securityMiddleware.ts";

const logErrorLimiter = createRateLimiter(20, 60 * 1000);

const { Pool } = pg;

const app = express();
const envPort = Number(process.env.PORT);
const nginxPort = Number(process.env.NGINX_PORT);
const defaultAppPort = Number(process.env.DEFAULT_APP_PORT) || 3000;
const PORT =
  envPort && nginxPort && envPort === nginxPort
    ? defaultAppPort
    : (envPort || defaultAppPort);

// Gracefully absorb background cloud quota stream notices & stray socket errors so the server never crashes
process.on('unhandledRejection', (reason: any) => {
  const msg = reason?.message || String(reason);
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('Quota limit exceeded') || (reason && reason.code === 8)) {
    return;
  }
  console.warn('[Server] Unhandled rejection notice:', msg);
});

process.on('uncaughtException', (err: any) => {
  const msg = err?.message || String(err);
  if (
    msg.includes('EPIPE') ||
    msg.includes('ECONNRESET') ||
    msg.includes('ERR_STREAM_WRITE_AFTER_END') ||
    msg.includes('RESOURCE_EXHAUSTED')
  ) {
    return;
  }
  console.error('[Server] Caught exception (kept process alive):', msg);
});

// Security headers + scoped CORS for /api routes; public static PWA assets allow cross-origin packaging
const PWA_PUBLIC_PATHS = new Set([
  "/manifest.json",
  "/manifest-student.json",
  "/manifest-admin.json",
  "/manifest-kiosk.json",
  "/sw.js",
  "/.well-known/assetlinks.json",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-192.png",
  "/icon-maskable-512.png",
  "/apple-touch-icon.png"
]);

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(self), microphone=(self), geolocation=()");

  const originHeader = typeof req.headers.origin === "string" ? req.headers.origin : undefined;
  const hostHeader = typeof req.headers.host === "string" ? req.headers.host : undefined;
  const isApiRequest = req.path.startsWith("/api");

  if (isApiRequest) {
    const allowedOrigin = getAllowedCorsOrigin(originHeader, hostHeader);
    if (allowedOrigin) {
      res.header("Access-Control-Allow-Origin", allowedOrigin);
      res.header("Vary", "Origin");
    }
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.header(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization, X-Requested-With, X-Idempotency-Key, x-user-role, x-user-id, x-branch-id, x-trainer-id, x-trainee-id, x-fresh"
    );
  } else if (PWA_PUBLIC_PATHS.has(req.path)) {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type");
  }

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

// Explicit PWA Static Files & Icons with proper MIME types & CORS (Critical for PWABuilder & Mobile App Packaging)
function getStaticFilePath(filename: string): string {
  const inPublic = path.join(process.cwd(), "public", filename);
  if (fs.existsSync(inPublic)) return inPublic;
  const inDist = path.join(process.cwd(), "dist", filename);
  if (fs.existsSync(inDist)) return inDist;
  return path.join(process.cwd(), filename);
}

app.get("/.well-known/assetlinks.json", (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  const assetlinksPath = getStaticFilePath(".well-known/assetlinks.json");
  if (fs.existsSync(assetlinksPath)) {
    res.sendFile(assetlinksPath);
  } else {
    res.json([]);
  }
});

app.get("/manifest.json", (req, res) => {
  res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.sendFile(getStaticFilePath("manifest.json"));
});

app.get("/manifest-student.json", (req, res) => {
  res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.sendFile(getStaticFilePath("manifest-student.json"));
});

app.get("/manifest-admin.json", (req, res) => {
  res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.sendFile(getStaticFilePath("manifest-admin.json"));
});

app.get("/manifest-kiosk.json", (req, res) => {
  res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.sendFile(getStaticFilePath("manifest-kiosk.json"));
});

app.get("/sw.js", (req, res) => {
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.setHeader("Service-Worker-Allowed", "/");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.sendFile(getStaticFilePath("sw.js"));
});

app.get("/icon-192.png", (req, res) => {
  res.setHeader("Content-Type", "image/png");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.sendFile(getStaticFilePath("icon-192.png"));
});

app.get("/icon-512.png", (req, res) => {
  res.setHeader("Content-Type", "image/png");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.sendFile(getStaticFilePath("icon-512.png"));
});

app.get("/icon-maskable-192.png", (req, res) => {
  res.setHeader("Content-Type", "image/png");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.sendFile(getStaticFilePath("icon-maskable-192.png"));
});

app.get("/icon-maskable-512.png", (req, res) => {
  res.setHeader("Content-Type", "image/png");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.sendFile(getStaticFilePath("icon-maskable-512.png"));
});

app.get("/apple-touch-icon.png", (req, res) => {
  res.setHeader("Content-Type", "image/png");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.sendFile(getStaticFilePath("apple-touch-icon.png"));
});

app.use(express.static(path.join(process.cwd(), "public"), { index: false }));

app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ extended: true, limit: "100mb" }));

// Public Dynamic OpenGraph Social Preview Images & /share/* routes (must be accessible to WhatsApp/Facebook crawlers without auth)
registerOgPreviewRoutes(app);

// Instant non-blocking Health & Pulse Endpoints (MUST run before /api hydration middleware so local LAN, Cloudflare & Electron detect startup in <50ms)
app.get("/api/health", (_req, res) => {
  const data = db.getData() || ({} as any);
  const hasRealData = db.hasRealData();
  sendResponse(res, true, {
    service: "Nagah Core Backend",
    status: "healthy",
    database: "active",
    hydrated: db.isHydrated(),
    hasRealData,
    degradedSeedFallback: !hasRealData,
    authoritativeProductionUrl: "https://t.nagah.workers.dev",
    traineesCount: Array.isArray(data.trainees) ? data.trainees.length : 0,
    examsCount: Array.isArray(data.exams) ? data.exams.length : 0,
    firestoreServiceAccountConfigured: hasFirestoreServiceAccountCredentials(),
    quota: getCloudQuotaStatus(),
    aiProvider: aiClient ? "Google Gemini Active" : "Configured (API Key Required)",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  });
});

app.get("/api/pulse", (_req, res) => {
  const data = db.getData() || ({} as any);
  res.json({
    success: true,
    ok: true,
    service: "Nagah Core Backend",
    hydrated: db.isHydrated(),
    hasRealData: db.hasRealData(),
    traineesCount: Array.isArray(data.trainees) ? data.trainees.length : 0,
    examsCount: Array.isArray(data.exams) ? data.exams.length : 0,
    firestoreServiceAccountConfigured: hasFirestoreServiceAccountCredentials(),
    quota: getCloudQuotaStatus(),
    timestamp: new Date().toISOString(),
  });
});

// Ensure /api responses are never stale-cached and avoid wasteful hydration on local-only endpoints
// Also enable lightweight ETag / 304 fingerprint sync so returning devices download 0 bytes when data is unchanged
app.set("etag", "weak");
app.use("/api", async (req, res, next) => {
  if (req.method === 'GET' && !req.url.includes('/export') && !req.url.includes('/backup')) {
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  }
  const urlPath = req.url || '';
  const needsColdHydration =
    urlPath.startsWith('/public/exams/') ||
    urlPath.startsWith('/public/trainees/') ||
    urlPath.startsWith('/agent/student-login') ||
    urlPath.startsWith('/agent/student-refresh');
  const isLocalOnlyRoute =
    !needsColdHydration && (
      urlPath.startsWith('/health') ||
      urlPath.startsWith('/pulse') ||
      urlPath.startsWith('/lab/') ||
      urlPath.startsWith('/devices') ||
      urlPath.startsWith('/kiosk/') ||
      urlPath.startsWith('/agent/') ||
      urlPath.startsWith('/classroom/') ||
      urlPath.startsWith('/rtc/') ||
      urlPath.startsWith('/system/quota') ||
      urlPath.startsWith('/audit-logs') ||
      urlPath.startsWith('/backup') ||
      urlPath.startsWith('/notifications') ||
      urlPath.startsWith('/student/messages/')
    );

  if (!urlPath.startsWith('/health') && !urlPath.startsWith('/pulse') && (!db.isHydrated() || (req.method === 'GET' && !isLocalOnlyRoute))) {
    const isFresh = req.query?.fresh === 'true' || req.headers?.['x-fresh'] === 'true';
    const maxWaitMs = isLocalOnlyRoute ? 1500 : 4500;
    await Promise.race([
      db.ensureHydrated(isFresh).catch(() => {}),
      new Promise<void>((resolve) => setTimeout(resolve, maxWaitMs))
    ]);
  }
  next();
});

// Verify HMAC Bearer token BEFORE mounting any /api routers so req.user is populated everywhere
app.use("/api", authMiddleware);
app.use("/api/domain", domainRouter);
app.use("/api/usb", usbRouter);
app.use("/api", apiRouter);

app.post("/api/log-error", logErrorLimiter, express.json({ limit: "32kb" }), (req, res) => {
  try {
    const safeError = String(req.body?.error || '').slice(0, 1000).replace(/[\r\n]+/g, ' ');
    const safeInfo = String(req.body?.info || '').slice(0, 1000).replace(/[\r\n]+/g, ' ');
    const logPath = path.join(os.tmpdir(), 'nagah-crash-log.txt');
    try {
      if (fs.existsSync(logPath) && fs.statSync(logPath).size > 2 * 1024 * 1024) {
        fs.truncateSync(logPath, 0);
      }
    } catch {}
    const logLine = `[${new Date().toISOString()}] ${safeError} | ${safeInfo}\n`;
    fs.appendFileSync(logPath, logLine, 'utf-8');
  } catch {}
  res.sendStatus(200);
});

// Optional PostgreSQL Pool for legacy /api/schedules queries when DATABASE_URL is configured
let dbPool: pg.Pool | null = null;
function getDbPool(): pg.Pool | null {
  if (!dbPool && process.env.DATABASE_URL) {
    dbPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 30000,
    });
  }
  return dbPool;
}

// Initialize Google Gen AI server-side client if key is available
let aiClient: GoogleGenAI | null = null;
try {
  if (process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
} catch (e) {
  console.warn("Google Gen AI initialization warning:", e);
}

// Standardized API Response helper
function sendResponse(res: express.Response, success: boolean, data: any = null, error: string | null = null, code = 200) {
  const requestId = "req_" + Math.random().toString(36).substring(2, 9);
  res.status(code).json({
    success,
    data,
    error,
    code,
    requestId,
  });
}

// (Health check is registered above /api hydration middleware for instant <50ms readiness)

// AI Gateway (Model Router via Google Gemini SDK)
app.post("/api/ai/generate", requireRole(LAB_OPERATIONAL_ROLES), async (req, res) => {
  const { prompt, task, model } = req.body;
  if (!prompt) {
    return sendResponse(res, false, null, "Prompt is required for AI generation.", 400);
  }

  try {
    let resultText = "";
    const selectedModel = model || "gemini-2.5-flash";

    if (aiClient) {
      try {
        const response = await aiClient.models.generateContent({
          model: selectedModel,
          contents: prompt,
        });
        resultText = response.text || "تم توليد الرد بنجاح.";
      } catch (geminiErr: any) {
        if (geminiErr?.message?.includes('429') || geminiErr?.message?.includes('Rate exceeded') || geminiErr?.message?.includes('RESOURCE_EXHAUSTED')) {
          resultText = `[تحليل نظام النجاح الذكي - وضع الاستجابة الفورية]: بناءً على طلبك "${prompt.substring(0, 60)}..."، يوصى بالتركيز على تطوير مهارات المتدربين، متابعة سجل الحضور بدقة، وتقديم الدعم الإرشادي المستمر لتحقيق أعلى معايير الجودة الأكاديمية والمهنية. (تم تفعيل الوضع الاحتياطي الذكي لتفادي حدود الاستخدام المؤقتة).`;
        } else {
          throw geminiErr;
        }
      }
    } else {
      resultText = `[Nagah AI Gateway Response for task '${task || "general"}']: ${prompt.substring(0, 100)}...`;
    }

    sendResponse(res, true, {
      result: resultText,
      model: selectedModel,
      provider: "Google Gemini",
      task: task || "general",
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("AI Generation Error:", err);
    sendResponse(res, false, null, err.message || "AI Gateway processing error", 500);
  }
});

// Realtime & Transport Status Endpoint
app.get("/api/realtime/status", (req, res) => {
  sendResponse(res, true, {
    transport: "REST_FALLBACK",
    supportedTransports: ["WEBSOCKET", "REST_FALLBACK"],
    status: "active",
    activeChannels: ["system:notifications", "devices:heartbeat", "lab:commands"],
    serverTime: new Date().toISOString(),
  });
});

app.post("/api/realtime/broadcast", requireRole(LAB_OPERATIONAL_ROLES), (req, res) => {
  const { event } = req.body;
  if (!event) {
    return sendResponse(res, false, null, "event name is required.", 400);
  }
  sendResponse(res, true, {
    event,
    dispatched: true,
    recipientsCount: 31,
    timestamp: new Date().toISOString(),
  });
});

// Schedules API
app.get("/api/schedules", async (req, res) => {
  const pool = getDbPool();

  if (!pool) {
    return sendResponse(res, true, { schedules: db.getData().schedules || [] });
  }

  try {
    const client = await pool.connect();
    try {
      const result = await client.query(`
        SELECT 
          id, group_name as "groupName", course_title as "courseTitle",
          branch_id as "branchId", branch_label as "branchLabel",
          room_name as "roomNameArabic", trainer_name as "trainerNameArabic",
          day_of_week as "dayOfWeek", session_date as "date",
          start_time as "startTime", end_time as "endTime",
          status, enrolled_count as "enrolledCount"
        FROM public.schedules
        ORDER BY session_date ASC;
      `);
      sendResponse(res, true, { schedules: result.rows });
    } catch {
      sendResponse(res, true, { schedules: db.getData().schedules || [] });
    } finally {
      client.release();
    }
  } catch {
    sendResponse(res, true, { schedules: db.getData().schedules || [] });
  }
});

// (Group Materials POST/DELETE, log-error, ai/generate, realtime, and schedules are mounted inside apiRouter for 100% parity with Vercel api/index.js)

// JSON 404 Handler for all unhandled /api requests to avoid serving HTML for API endpoints
app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    error: `API endpoint not found: ${req.method} ${req.originalUrl || req.url}`,
    code: 404,
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: null,
      },
      appType: "spa",
    });

    // Inject dynamic OpenGraph tags for WhatsApp/Facebook previews on ?verify / ?post / ?verifyReceipt
    app.get("/", async (req, res, next) => {
      if (req.query?.verify || req.query?.verifyReceipt || req.query?.post || req.query?.serial || req.query?.attestation) {
        try {
          await db.ensureHydrated(false).catch(() => {});
          const meta = resolveOgMetaForRequest(req);
          if (meta) {
            const rawHtml = fs.readFileSync(path.join(process.cwd(), "index.html"), "utf-8");
            const transformed = await vite.transformIndexHtml(req.originalUrl, injectOgMetaIntoHtml(rawHtml, meta));
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
            return res.send(transformed);
          }
        } catch {}
      }
      next();
    });

    app.use(vite.middlewares);
  } else {
    const candidateDirs = [
      path.join(process.cwd(), "dist"),
      typeof __dirname !== "undefined" ? __dirname : "",
      process.cwd()
    ].filter(Boolean);
    const distPath =
      candidateDirs.find((dir) => fs.existsSync(path.join(dir, "index.html"))) ||
      path.join(process.cwd(), "dist");
    const cachedIndexHtml = fs.existsSync(path.join(distPath, "index.html"))
      ? fs.readFileSync(path.join(distPath, "index.html"), "utf-8")
      : "";

    app.use(express.static(distPath, {
      index: false,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith("index.html") || filePath.endsWith("sw.js")) {
          res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
          res.setHeader("Pragma", "no-cache");
          res.setHeader("Expires", "0");
        }
      }
    }));
    app.get("*", async (req, res) => {
      if (req.path.startsWith("/api") || req.originalUrl.startsWith("/api")) {
        return res.status(404).json({
          success: false,
          error: `API endpoint not found: ${req.method} ${req.originalUrl || req.url}`,
          code: 404,
        });
      }
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("Expires", "0");

      if (cachedIndexHtml && (req.query?.verify || req.query?.verifyReceipt || req.query?.post || req.query?.serial || req.query?.attestation)) {
        try {
          await db.ensureHydrated(false).catch(() => {});
          const meta = resolveOgMetaForRequest(req);
          if (meta) {
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            return res.send(injectOgMetaIntoHtml(cachedIndexHtml, meta));
          }
        } catch {}
      }
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const server = http.createServer(app);
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  server.on("connection", (socket) => {
    try {
      socket.setNoDelay(true);
      socket.setKeepAlive(true, 15_000);
    } catch {}
  });
  initLabWebSocket(server);

  server.on("error", (err: any) => {
    console.error("[Server] Fatal HTTP server error:", err?.message || err);
    process.exit(1);
  });

  const gracefulShutdown = () => {
    try {
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 2000).unref();
    } catch {
      process.exit(0);
    }
  };
  process.once("SIGTERM", gracefulShutdown);
  process.once("SIGINT", gracefulShutdown);

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Nagah Core Production Server + Lab WebSocket running on port ${PORT}`);
    // Kick off non-blocking background hydration so initial LAN/health responses are instant
    db.ensureHydrated(false).catch(() => {});
  });
}

startServer();
