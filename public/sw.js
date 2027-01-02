/**
 * Progressive Web App Service Worker for Nagah Training Center Portal
 * Full offline support for static shell & assets; network-only for /api/* (never caches sensitive API data).
 */

const CACHE_NAME = 'nagah-pwa-v29-legal-bypass';
const OFFLINE_FALLBACK_URL = '/index.html';

// Always hand event.respondWith a real Response object (never undefined/null), preventing "TypeError: Failed to convert value to 'Response'".
function makeOfflineResponse(kind = 'text', status = 504) {
  if (kind === 'json') {
    return new Response(
      JSON.stringify({
        success: false,
        offline: true,
        error: 'تعذر الاتصال بالخادم (وضع عدم الاتصال)',
        message: 'تعذر الاتصال بالخادم حالياً — يرجى المحاولة عند عودة الاتصال'
      }),
      { status: 503, headers: { 'Content-Type': 'application/json; charset=utf-8' } }
    );
  }
  if (kind === 'empty') {
    return new Response('', { status, statusText: 'Offline' });
  }
  const offlineHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>النجاح للتدريب والاستشارات — إعادة الاتصال</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{
      min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px;
      font-family:system-ui,-apple-system,"Segoe UI","Cairo","Tajawal",Tahoma,sans-serif;
      background:radial-gradient(circle at 80% 15%,rgba(16,185,129,.16),transparent 42%),
                 radial-gradient(circle at 18% 85%,rgba(245,158,11,.18),transparent 45%),
                 linear-gradient(135deg,#f8fafc 0%,#ecfdf5 50%,#fffbeb 100%);
      color:#0f172a;
    }
    .card{
      width:100%;max-width:440px;background:rgba(255,255,255,.94);
      border:1px solid rgba(245,158,11,.35);border-radius:28px;padding:34px 28px;
      box-shadow:0 24px 60px -18px rgba(15,23,42,.18);text-align:center;
      backdrop-filter:blur(12px);
    }
    .logo-ring{
      width:96px;height:96px;margin:0 auto 18px;border-radius:24px;padding:4px;
      background:linear-gradient(135deg,#f59e0b,#10b981,#0284c7);
      box-shadow:0 12px 28px -8px rgba(16,185,129,.35);
    }
    .logo-inner{
      width:100%;height:100%;border-radius:20px;background:#ffffff;
      display:flex;align-items:center;justify-content:center;overflow:hidden;padding:8px;
    }
    .logo-inner img{width:100%;height:100%;object-fit:contain;display:block}
    .brand{font-size:21px;font-weight:900;color:#0f172a;letter-spacing:-.01em;margin-bottom:4px}
    .slogan{font-size:12px;font-weight:700;color:#059669;margin-bottom:18px}
    .status{
      display:inline-flex;align-items:center;gap:6px;padding:6px 14px;border-radius:999px;
      background:#fef3c7;border:1px solid #fcd34d;color:#92400e;font-size:12px;font-weight:800;margin-bottom:14px;
    }
    .desc{font-size:13.5px;line-height:1.75;color:#475569;margin-bottom:24px}
    .actions{display:flex;flex-direction:column;gap:10px}
    .btn{
      display:inline-flex;align-items:center;justify-content:center;gap:8px;width:100%;
      padding:12px 18px;border-radius:16px;font-size:14px;font-weight:800;text-decoration:none;
      cursor:pointer;border:none;transition:transform .15s ease,opacity .15s ease;
    }
    .btn:active{transform:scale(.98)}
    .btn-primary{
      background:linear-gradient(135deg,#059669,#0d9488);color:#ffffff;
      box-shadow:0 10px 20px -8px rgba(5,150,105,.5);
    }
    .btn-secondary{
      background:#f1f5f9;color:#1e293b;border:1px solid #e2e8f0;
    }
    .hint{margin-top:16px;font-size:11.5px;color:#64748b;font-weight:600}
    @media (prefers-color-scheme:dark){
      body{background:radial-gradient(circle at 80% 15%,rgba(16,185,129,.16),transparent 42%),linear-gradient(135deg,#020617,#0f172a,#022c22);color:#f8fafc}
      .card{background:rgba(15,23,42,.92);border-color:rgba(245,158,11,.28)}
      .brand{color:#f8fafc}.desc{color:#cbd5e1}.btn-secondary{background:#1e293b;color:#f1f5f9;border-color:#334155}
      .hint{color:#94a3b8}
    }
  </style>
</head>
<body>
  <main class="card">
    <div class="logo-ring">
      <div class="logo-inner">
        <img src="/logo.png" alt="شعار النجاح للتدريب والاستشارات" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" />
        <div style="display:none;width:100%;height:100%;align-items:center;justify-content:center;font-weight:900;font-size:26px;color:#059669">ن</div>
      </div>
    </div>
    <h1 class="brand">النجاح للتدريب والاستشارات</h1>
    <p class="slogan">منصة التعليم الذكي والمتابعة التفاعلية</p>
    <div class="status">تعذر الاتصال بالخادم مؤقتاً</div>
    <p class="desc">
      حدث انقطاع لحظي في الإنترنت أو تأخر استجابة الشبكة. تأكد من اتصالك ثم اضغط إعادة المحاولة، أو انتظر قليلاً وسيتم تحديث الصفحة تلقائياً فور عودة الاتصال.
    </p>
    <div class="actions">
      <button class="btn btn-primary" onclick="location.reload()">إعادة المحاولة الآن</button>
      <a class="btn btn-secondary" href="/">العودة للصفحة الرئيسية</a>
    </div>
    <p class="hint" id="connHint">جاري مراقبة حالة الاتصال تلقائياً...</p>
  </main>
  <script>
    window.addEventListener('online', function() {
      var h = document.getElementById('connHint');
      if (h) h.textContent = 'عاد الاتصال بالإنترنت! جاري فتح المنصة...';
      setTimeout(function() { location.reload(); }, 400);
    });
  </script>
</body>
</html>`;
  return new Response(offlineHtml, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}

function safeCachePut(requestKey, response) {
  try {
    if (!response || !response.ok) return Promise.resolve();
    const clone = response.clone();
    return caches
      .open(CACHE_NAME)
      .then((cache) => cache.put(requestKey, clone))
      .catch(() => {});
  } catch {
    return Promise.resolve();
  }
}

const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json?v=5',
  '/manifest-kiosk.json?v=5',
  '/manifest-admin.json?v=5',
  '/manifest-trainer.json?v=5',
  '/manifest-student.json?v=5',
  '/manifest-parent.json?v=5',
  '/logo.png',
  '/icon-192.png?v=4',
  '/icon-512.png?v=4',
  '/icon-maskable-192.png?v=4',
  '/icon-maskable-512.png?v=4',
  '/favicon.ico?v=4'
];

function isPreviewOrigin() {
  try {
    const host = (self.location && self.location.hostname ? self.location.hostname : '').toLowerCase();
    return host.includes('ais-dev-') || host.includes('ais-pre-');
  } catch {
    return false;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(PRECACHE_ASSETS.map((url) => cache.add(url)));
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (!event.request || event.request.method !== 'GET') return;
  if (!event.request.url || !event.request.url.startsWith('http')) return;
  if (isPreviewOrigin()) return;

  const requestUrl = new URL(event.request.url);
  // Never intercept third-party / cross-origin requests (Firestore, fonts CDN, Cloud analytics...)
  if (requestUrl.origin !== self.location.origin) return;

  // Skip Vite HMR websocket and internal dev reload queries
  if (
    requestUrl.pathname.includes('/@vite/') ||
    requestUrl.pathname.includes('/@react-refresh')
  ) {
    return;
  }

  // 1. API Requests -> Strictly Network-Only with bounded timeout and HTML-fallback guard
  // (never cache sensitive API payloads; never hang forever on slow/dead API or treat SPA index.html as data)
  if (requestUrl.pathname.startsWith('/api/') || requestUrl.pathname === '/api') {
    event.respondWith(
      (async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        try {
          const response = await fetch(event.request, { signal: controller.signal });
          const ct = String((response && response.headers && response.headers.get('content-type')) || '').toLowerCase();
          if (!response) return makeOfflineResponse('json');
          if (response.ok && ct.includes('text/html')) return makeOfflineResponse('json');
          return response;
        } catch {
          return makeOfflineResponse('json');
        } finally {
          clearTimeout(timer);
        }
      })()
    );
    return;
  }

  // 1b. Standalone legal pages (/privacy, /terms, /data-deletion) -> Always direct network, never touch app shell cache
  if (
    /^\/(privacy|privacy-policy|terms|terms-of-service|data-deletion)(?:\.html)?\/?$/i.test(
      requestUrl.pathname
    )
  ) {
    event.respondWith(fetch(event.request));
    return;
  }

  // 2. Navigation / Document requests -> Network-First with generous 12s timeout so cold starts never trigger false offline
  if (event.request.mode === 'navigate' || event.request.destination === 'document') {
    event.respondWith(
      (async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 12000);
        try {
          const response = await fetch(event.request, { signal: controller.signal });
          clearTimeout(timer);
          if (response && response.ok) {
            safeCachePut(event.request, response);
            safeCachePut(OFFLINE_FALLBACK_URL, response);
            return response;
          }
          // Try cached shell before giving up on 5xx errors
          try {
            const cachedDoc =
              (await caches.match(event.request)) ||
              (await caches.match(event.request, { ignoreSearch: true })) ||
              (await caches.match('/')) ||
              (await caches.match(OFFLINE_FALLBACK_URL));
            if (cachedDoc) return cachedDoc;
          } catch {}
          return response || makeOfflineResponse('html');
        } catch {
          clearTimeout(timer);
          try {
            const cachedDoc =
              (await caches.match(event.request)) ||
              (await caches.match(event.request, { ignoreSearch: true })) ||
              (await caches.match('/')) ||
              (await caches.match(OFFLINE_FALLBACK_URL));
            if (cachedDoc) return cachedDoc;
          } catch {}
          return makeOfflineResponse('html');
        }
      })()
    );
    return;
  }

  // 3. Immutable hashed Vite /assets/*.js and /assets/*.css -> Cache-First (instant repeat boots, always fresh via HTML hash)
  if (requestUrl.pathname.startsWith('/assets/') && requestUrl.pathname.match(/\.(js|css|mjs)$/)) {
    event.respondWith(
      caches
        .match(event.request)
        .catch(() => null)
        .then((cached) => {
          if (cached) {
            const cachedCt = String(cached.headers.get('content-type') || '').toLowerCase();
            const isExpectedType =
              (requestUrl.pathname.endsWith('.css') && cachedCt.includes('text/css')) ||
              ((requestUrl.pathname.endsWith('.js') || requestUrl.pathname.endsWith('.mjs')) && cachedCt.includes('javascript'));
            if (isExpectedType) return cached;
          }
          return fetch(event.request)
            .then((networkResponse) => {
              const netCt = String((networkResponse && networkResponse.headers && networkResponse.headers.get('content-type')) || '').toLowerCase();
              if (networkResponse && networkResponse.status === 200 && !netCt.includes('text/html')) {
                safeCachePut(event.request, networkResponse);
              }
              return networkResponse || makeOfflineResponse('empty');
            })
            .catch(() => cached || makeOfflineResponse('empty'));
        })
    );
    return;
  }

  // 3b. Non-hashed Scripts & CSS (including /pdfjs/pdf.worker.min.mjs) -> Network-First with MIME-checked Cache Fallback
  if (requestUrl.pathname.match(/\.(js|css|mjs)$/)) {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          const netCt = String((networkResponse && networkResponse.headers && networkResponse.headers.get('content-type')) || '').toLowerCase();
          if (networkResponse && networkResponse.status === 200 && !netCt.includes('text/html')) {
            safeCachePut(event.request, networkResponse);
          }
          return networkResponse || makeOfflineResponse('empty');
        })
        .catch(() =>
          caches
            .match(event.request)
            .catch(() => null)
            .then((cached) => {
              if (!cached) return makeOfflineResponse('empty');
              const cachedCt = String(cached.headers.get('content-type') || '').toLowerCase();
              if (cachedCt.includes('text/html')) return makeOfflineResponse('empty');
              return cached;
            })
        )
    );
    return;
  }

  // 4. Media & Static images/fonts -> Cache First with background refresh
  if (
    requestUrl.pathname.match(/\.(png|jpg|jpeg|svg|gif|ico|webp|woff2|woff|ttf)$/)
  ) {
    event.respondWith(
      caches
        .match(event.request)
        .catch(() => null)
        .then((cachedResponse) => {
          if (cachedResponse) {
            fetch(event.request)
              .then((networkResponse) => {
                if (networkResponse && networkResponse.status === 200) {
                  safeCachePut(event.request, networkResponse);
                }
              })
              .catch(() => {});
            return cachedResponse;
          }
          return fetch(event.request)
            .then((networkResponse) => {
              if (networkResponse && networkResponse.status === 200) {
                safeCachePut(event.request, networkResponse);
              }
              return networkResponse || makeOfflineResponse('empty');
            })
            .catch(() => makeOfflineResponse('empty'));
        })
    );
    return;
  }
});
