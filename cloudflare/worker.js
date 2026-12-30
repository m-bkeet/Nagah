/**
 * Nagah Cloudflare Worker Reverse Proxy & Static SPA Gateway
 *
 * Connects the public Cloudflare Workers frontend (e.g. https://t.nagah.workers.dev)
 * to the live Express/Firestore backend server (env.API_ORIGIN), eliminating HTTP 405
 * Method Not Allowed errors on POST /api/student/login, /api/parent/login,
 * /api/system/flush-pending-sync, /ws/*, and /share/*.
 *
 * Required Cloudflare Worker Secret/Env Variable:
 *   API_ORIGIN = "https://<your-live-backend-or-tunnel-origin>"
 */

const PROXIED_PREFIXES = ['/api/', '/ws/', '/share/'];
const PROXIED_EXACT = new Set(['/api', '/ws', '/share']);

function isProxiedPath(pathname) {
  if (PROXIED_EXACT.has(pathname)) return true;
  return PROXIED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function buildCorsHeaders(request) {
  const origin = request.headers.get('Origin') || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers':
      request.headers.get('Access-Control-Request-Headers') ||
      'Content-Type, Authorization, X-Requested-With, X-Nagah-Client',
    'Vary': 'Origin'
  };
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;

    // 1. Proxy /api/*, /ws/*, and /share/* directly to env.API_ORIGIN (preserving method, body, cookies & WebSockets)
    if (isProxiedPath(pathname)) {
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: buildCorsHeaders(request)
        });
      }

      const rawOrigin = String(env?.API_ORIGIN || '').trim().replace(/\/+$/, '');
      if (!rawOrigin || !/^https?:\/\//i.test(rawOrigin)) {
        return new Response(
          JSON.stringify({
            success: false,
            error:
              'لم يتم ضبط متغير API_ORIGIN في إعدادات Cloudflare Worker — يرجى ربط Worker بعنوان الخادم الخلفي لتمرير /api/* و /ws/* و /share/*.'
          }),
          {
            status: 503,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              ...buildCorsHeaders(request)
            }
          }
        );
      }

      const upstreamUrl = new URL(`${rawOrigin}${pathname}${url.search}`);
      const headers = new Headers(request.headers);
      headers.set('X-Forwarded-Host', url.host);
      headers.set('X-Forwarded-Proto', url.protocol.replace(':', ''));

      // Pass through WebSocket upgrade requests cleanly
      const isWebSocket = (request.headers.get('Upgrade') || '').toLowerCase() === 'websocket';
      const upstreamReq = new Request(upstreamUrl.toString(), {
        method: request.method,
        headers,
        body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
        redirect: 'manual'
      });

      const upstreamRes = await fetch(upstreamReq);
      if (isWebSocket) {
        return upstreamRes;
      }

      const resHeaders = new Headers(upstreamRes.headers);
      const cors = buildCorsHeaders(request);
      Object.entries(cors).forEach(([k, v]) => resHeaders.set(k, v));

      return new Response(upstreamRes.body, {
        status: upstreamRes.status,
        statusText: upstreamRes.statusText,
        headers: resHeaders
      });
    }

    // 2. Serve static frontend assets + SPA fallback to /index.html for clean portal routes
    if (env?.ASSETS && typeof env.ASSETS.fetch === 'function') {
      const assetRes = await env.ASSETS.fetch(request);
      if (assetRes.status !== 404) {
        return assetRes;
      }
      const indexUrl = new URL('/index.html', url.origin);
      return env.ASSETS.fetch(new Request(indexUrl.toString(), request));
    }

    return new Response('Nagah Cloudflare Gateway Active', { status: 200 });
  }
};
