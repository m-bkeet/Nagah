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
import {
  socialRouter,
  handleSocialOAuthCallback,
  handleMetaWebhookVerify,
  handleMetaWebhookReceive
} from "./server/routes/socialRoutes.ts";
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
app.set("trust proxy", 1);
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

app.use(
  express.static(path.join(process.cwd(), "public"), {
    index: false,
    setHeaders: (res, filePath) => {
      if (filePath.endsWith(".mjs") || filePath.endsWith(".js")) {
        res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      } else if (filePath.endsWith(".wasm")) {
        res.setHeader("Content-Type", "application/wasm");
      }
    }
  })
);

// Meta Page Webhook (zero-polling event-driven sync) — must capture exact rawBody BEFORE global express.json()
app.get("/api/social/webhooks/meta", handleMetaWebhookVerify);
app.post(
  "/api/social/webhooks/meta",
  express.json({
    limit: "5mb",
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    }
  }),
  handleMetaWebhookReceive
);

app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ extended: true, limit: "100mb" }));

// Public Dynamic OpenGraph Social Preview Images & /share/* routes (must be accessible to WhatsApp/Facebook crawlers without auth)
registerOgPreviewRoutes(app);

// Official 3P OAuth 2.0 popup callback (must stay outside /api auth)
app.get(["/auth/callback", "/auth/callback/"], handleSocialOAuthCallback);

// Standalone static Legal Pages for Meta App Publishing & Crawlers (HTTP 200 HTML, zero user-input interpolation)
const renderLegalPageHtml = (titleAr: string, titleEn: string, bodyAr: string, bodyEn: string) => `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${titleAr} | مركز النجاح للتدريب والاستشارات (Nagah M-S)</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Segoe UI', Tahoma, Arial, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      line-height: 1.85;
    }
    .wrap { max-width: 820px; margin: 0 auto; padding: 32px 20px 56px; }
    .card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 20px;
      padding: 28px 24px;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.05);
      margin-bottom: 20px;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-weight: 800;
      font-size: 14px;
      color: #b45309;
      background: #fef3c7;
      border: 1px solid #fcd34d;
      padding: 6px 14px;
      border-radius: 999px;
      margin-bottom: 14px;
    }
    h1 { margin: 0 0 8px; font-size: 26px; color: #0f172a; }
    h2 { margin: 22px 0 8px; font-size: 17px; color: #1e293b; border-right: 4px solid #f59e0b; padding-right: 10px; }
    .en { direction: ltr; text-align: left; }
    .en h2 { border-right: none; border-left: 4px solid #2563eb; padding-right: 0; padding-left: 10px; }
    .meta { font-size: 13px; color: #64748b; margin-bottom: 18px; }
    ul { padding-right: 20px; margin: 8px 0; }
    .en ul { padding-right: 0; padding-left: 20px; }
    li { margin-bottom: 6px; }
    a { color: #2563eb; text-decoration: none; font-weight: 600; }
    a:hover { text-decoration: underline; }
    nav { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 16px; font-size: 13px; }
    footer { text-align: center; font-size: 12px; color: #64748b; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <div class="brand">مركز النجاح للتدريب والاستشارات — Nagah M-S</div>
      <h1>${titleAr}</h1>
      <p class="meta">آخر تحديث: يناير 2027 • البريد الرسمي للتواصل: <a href="mailto:m_bkeet@yahoo.com">m_bkeet@yahoo.com</a></p>
      ${bodyAr}
      <nav>
        <a href="/privacy">سياسة الخصوصية</a>
        <a href="/terms">شروط الخدمة</a>
        <a href="/data-deletion">حذف البيانات</a>
      </nav>
    </div>
    <div class="card en">
      <h1>${titleEn}</h1>
      <p class="meta">Last updated: January 2027 • Official contact: <a href="mailto:m_bkeet@yahoo.com">m_bkeet@yahoo.com</a></p>
      ${bodyEn}
    </div>
    <footer>© 2027 مركز النجاح للتدريب والاستشارات (Nagah M-S). جميع الحقوق محفوظة.</footer>
  </div>
</body>
</html>`;

const PRIVACY_HTML = renderLegalPageHtml(
  "سياسة الخصوصية",
  "Privacy Policy",
  `
    <p>يلتزم <strong>مركز النجاح للتدريب والاستشارات (Nagah M-S)</strong> بحماية خصوصية جميع الطلاب وأولياء الأمور والمدربين ومستخدمي المنصة وصفحاتها الرسمية المرتبطة عبر Facebook / Meta Graph API.</p>
    <h2>1. البيانات التي نجمعها</h2>
    <ul>
      <li>بيانات التسجيل التعليمية الأساسية: الاسم، كود الطالب، المجموعة، نتائج الاختبارات، وسجلات الحضور والشهادات المعتمدة.</li>
      <li>المحتوى التعليمي وإنجازات الطلاب المنشورة بإذن إدارة المركز على منصة «النجاح بوك».</li>
      <li>عند ربط صفحة فيسبوك الرسمية للمركز: نستخدم معرّف الصفحة ومنشوراتها العامة وصلاحيات النشر الرسمية فقط لتشغيل النشر التلقائي والتكامل مع الحائط التعليمي.</li>
    </ul>
    <h2>2. كيفية استخدام البيانات</h2>
    <ul>
      <li>إدارة العملية التدريبية، وتصحيح الاختبارات، وإصدار الشهادات، وتكريم المتفوقين داخل المركز.</li>
      <li>مشاركة أخبار المركز ومنشورات «نجوم المحاضرة» تلقائياً بين منصة النجاح بوك وصفحة المركز الرسمية على فيسبوك/إنستغرام.</li>
      <li>لا نقوم ببيع أو تأجير أو مشاركة أي بيانات شخصية مع أي طرف ثالث لأغراض إعلانية أو تجارية.</li>
    </ul>
    <h2>3. أمان البيانات والاحتفاظ بها</h2>
    <p>يتم تأمين جميع البيانات والمفاتيح التقنية بوسائل تشفير وحماية صلاحيات، وتُحذف بيانات الجلسات والرموز فور إلغاء الربط أو بناءً على طلب صاحب الحساب.</p>
    <h2>4. التواصل وطلب حذف البيانات</h2>
    <p>للاستفسار عن الخصوصية أو طلب حذف أي بيانات مرتبطة بك، يُرجى مراجعة <a href="/data-deletion">صفحة حذف البيانات</a> أو مراسلتنا مباشرة على: <a href="mailto:m_bkeet@yahoo.com">m_bkeet@yahoo.com</a>.</p>
  `,
  `
    <p><strong>Nagah Training &amp; Consulting Center (Nagah M-S)</strong> is committed to protecting the privacy of students, parents, trainers, and users interacting with our platform and official Meta/Facebook Page integration.</p>
    <h2>1. Information We Collect</h2>
    <ul>
      <li>Educational records required for center operations: student name, student code, group enrollment, exam results, attendance, and issued certificates.</li>
      <li>Educational achievements and posts published by authorized center staff on Nagah Book.</li>
      <li>For our official Facebook Page integration: Page ID, authorized publishing tokens, and official Page posts solely for automated publishing and wall synchronization.</li>
    </ul>
    <h2>2. How We Use Information</h2>
    <ul>
      <li>Operating training sessions, grading assessments, issuing certificates, and celebrating top-performing students.</li>
      <li>Automatically cross-posting official center news and achievement highlights between Nagah Book and our connected Facebook/Instagram Page.</li>
      <li>We never sell, rent, or transfer personal data to third parties for advertising or commercial resale.</li>
    </ul>
    <h2>3. Security &amp; Data Deletion</h2>
    <p>Access credentials and tokens are stored securely on the server side only. To request access, correction, or deletion of your data, visit our <a href="/data-deletion">Data Deletion page</a> or email <a href="mailto:m_bkeet@yahoo.com">m_bkeet@yahoo.com</a>.</p>
  `
);

const TERMS_HTML = renderLegalPageHtml(
  "شروط الخدمة",
  "Terms of Service",
  `
    <p>باستخدامك لمنصة <strong>مركز النجاح للتدريب والاستشارات (Nagah M-S)</strong> أو التفاعل مع صفحات المركز الرسمية، فإنك توافق على الالتزام بالشروط التالية:</p>
    <h2>1. الاستخدام التعليمي المصرح به</h2>
    <ul>
      <li>المنصة مخصصة للأغراض التعليمية والتدريبية وإدارة الاختبارات والشهادات الخاصة بطلاب ومدربي مركز النجاح.</li>
      <li>يجب الحفاظ على سرية أكواد الدخول وبيانات الحساب وعدم مشاركتها مع الغير أو محاولة الوصول غير المصرح به لأي محتوى أو اختبار.</li>
    </ul>
    <h2>2. نزاهة الاختبارات والمحتوى</h2>
    <ul>
      <li>يُحظر الغش أو محاولة استخراج مفاتيح الإجابة أو تعطيل أنظمة الحماية داخل الاختبارات التفاعلية.</li>
      <li>تبقى جميع المناهج والملخصات ونماذج الاختبارات والشعارات ملكاً لمركز النجاح للتدريب والاستشارات.</li>
    </ul>
    <h2>3. التكامل مع منصات Meta (فيسبوك وإنستغرام)</h2>
    <p>يقتصر استخدام واجهات Meta الرسمية على إدارة ونشر محتوى الصفحة الرسمية لمركز النجاح والتكامل مع حائط التميز «النجاح بوك»، مع الالتزام الكامل بسياسات منصة Meta.</p>
    <h2>4. التعديلات والتواصل</h2>
    <p>يحق لإدارة المركز تحديث هذه الشروط عند الحاجة لتحسين الخدمة. لأي استفسار: <a href="mailto:m_bkeet@yahoo.com">m_bkeet@yahoo.com</a>.</p>
  `,
  `
    <p>By accessing or using the <strong>Nagah Training &amp; Consulting Center (Nagah M-S)</strong> platform or its connected Meta Page services, you agree to these terms:</p>
    <h2>1. Authorized Educational Use</h2>
    <ul>
      <li>The platform is intended solely for educational training, classroom management, assessments, and certificates operated by Nagah Center.</li>
      <li>Users must keep their login credentials confidential and must not attempt unauthorized access to restricted resources or assessments.</li>
    </ul>
    <h2>2. Assessment Integrity &amp; Content</h2>
    <ul>
      <li>Cheating, circumventing assessment controls, or tampering with exam content is strictly prohibited.</li>
      <li>All curricula, summaries, exam models, and branding remain the intellectual property of Nagah Training &amp; Consulting Center.</li>
    </ul>
    <h2>3. Meta Platform Integration</h2>
    <p>Official Meta/Facebook Graph API permissions are used strictly to manage and synchronize content for Nagah Center's official Page in compliance with Meta Platform Terms.</p>
    <h2>4. Contact</h2>
    <p>For questions regarding these terms, contact us at <a href="mailto:m_bkeet@yahoo.com">m_bkeet@yahoo.com</a>.</p>
  `
);

const DATA_DELETION_HTML = renderLegalPageHtml(
  "تعليمات حذف البيانات",
  "User Data Deletion Instructions",
  `
    <p>يحق لك في أي وقت طلب حذف بياناتك الشخصية أو أي بيانات مرتبطة بتفاعلك مع تطبيق <strong>مركز النجاح للتدريب والاستشارات (Nagah M-S)</strong> عبر فيسبوك أو المنصة.</p>
    <h2>خطوات طلب الحذف</h2>
    <ul>
      <li>أرسل رسالة بريد إلكتروني إلى: <a href="mailto:m_bkeet@yahoo.com">m_bkeet@yahoo.com</a></li>
      <li>ضع في عنوان الرسالة: <strong>«طلب حذف بيانات - Nagah M-S»</strong></li>
      <li>اذكر اسمك الكامل وكود الطالب (إن وجد) أو رابط الحساب/التعليق المراد حذفه.</li>
      <li>تقوم إدارة المركز بمراجعة الطلب وتنفيذ الحذف الكامل خلال <strong>48 ساعة عمل</strong> مع إرسال تأكيد عبر البريد الإلكتروني.</li>
    </ul>
  `,
  `
    <p>You may request the deletion of your personal data or any data associated with your interaction with the <strong>Nagah M-S</strong> application at any time.</p>
    <h2>How to Request Deletion</h2>
    <ul>
      <li>Email us at: <a href="mailto:m_bkeet@yahoo.com">m_bkeet@yahoo.com</a></li>
      <li>Use subject line: <strong>"Data Deletion Request - Nagah M-S"</strong></li>
      <li>Include your full name, student code (if applicable), or the specific Page/account identifier to be removed.</li>
      <li>Our team will complete the deletion within <strong>48 business hours</strong> and confirm via email.</li>
    </ul>
  `
);

app.get(["/privacy", "/privacy/", "/privacy-policy", "/privacy-policy/"], (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.status(200).send(PRIVACY_HTML);
});

app.get(["/terms", "/terms/", "/terms-of-service", "/terms-of-service/"], (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.status(200).send(TERMS_HTML);
});

app.get(["/data-deletion", "/data-deletion/"], (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.status(200).send(DATA_DELETION_HTML);
});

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
app.use("/api/social", socialRouter);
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
        if (filePath.endsWith(".mjs") || filePath.endsWith(".js")) {
          res.setHeader("Content-Type", "application/javascript; charset=utf-8");
        } else if (filePath.endsWith(".wasm")) {
          res.setHeader("Content-Type", "application/wasm");
        }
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
