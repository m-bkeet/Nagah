/**
 * Nagah Standalone Cloudflare Worker (Frontend Static Assets + Full Express Backend)
 *
 * Runs the complete Nagah Express backend (/api/*, /share/*, /health, /pulse)
 * natively inside Cloudflare Workers using cloudflare:node httpServerHandler,
 * while serving the Vite-built React SPA from env.ASSETS.
 *
 * Zero external API_ORIGIN server required!
 * (If env.API_ORIGIN is explicitly configured, requests will still proxy to it.)
 */

import http from 'node:http';
import { httpServerHandler } from 'cloudflare:node';
import app from '../server/api-entry';
import { setCloudflareD1Binding, setCloudflareExecutionCtx } from '../server/cloudflareD1';

// Mark runtime before first request so server/db.ts uses Cloudflare D1 primary storage
if (typeof process !== 'undefined' && process.env) {
  process.env.CLOUDFLARE_WORKERS = '1';
}

const INTERNAL_PORT = 3000;
const server = http.createServer(app);
server.listen(INTERNAL_PORT);
const expressHandler = httpServerHandler({ port: INTERNAL_PORT });

const BACKEND_PREFIXES = ['/api/', '/share/'];
const BACKEND_EXACT = new Set(['/api', '/share', '/health', '/pulse']);

function isBackendPath(pathname: string): boolean {
  if (BACKEND_EXACT.has(pathname)) return true;
  return BACKEND_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function isWebSocketPath(pathname: string): boolean {
  return pathname === '/ws' || pathname.startsWith('/ws/');
}

function syncWorkerEnvToProcessEnv(env: Record<string, any> | undefined): void {
  if (!env || typeof process === 'undefined' || !process.env) return;
  process.env.CLOUDFLARE_WORKERS = '1';
  for (const [key, value] of Object.entries(env)) {
    if (typeof value === 'string' && value.length > 0 && process.env[key] !== value) {
      process.env[key] = value;
    }
  }
}

function buildCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('Origin') || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers':
      request.headers.get('Access-Control-Request-Headers') ||
      'Content-Type, Authorization, X-Requested-With, X-Nagah-Client, X-Idempotency-Key, x-user-role, x-user-id, x-branch-id, x-trainer-id, x-trainee-id, x-fresh',
    'Vary': 'Origin'
  };
}

export default {
  async fetch(request: Request, env: Record<string, any>, ctx: any): Promise<Response> {
    syncWorkerEnvToProcessEnv(env);
    setCloudflareD1Binding(env?.DB);
    setCloudflareExecutionCtx(ctx);

    const url = new URL(request.url);
    const { pathname } = url;

    // 1. Optional WebSocket endpoint notice (Lab WebSockets run locally inside the center LAN)
    if (isWebSocketPath(pathname)) {
      const rawOrigin = String(env?.API_ORIGIN || '').trim().replace(/\/+$/, '');
      if (rawOrigin && /^https?:\/\//i.test(rawOrigin)) {
        const upstreamUrl = new URL(`${rawOrigin}${pathname}${url.search}`);
        return fetch(new Request(upstreamUrl.toString(), request));
      }
      return new Response(
        JSON.stringify({
          success: false,
          mode: 'cloud',
          message: 'بث المعمل اللحظي يعمل على الشبكة المحلية داخل المعمل فقط.'
        }),
        {
          status: 426,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            ...buildCorsHeaders(request)
          }
        }
      );
    }

    // 2. Backend API, OpenGraph /share/*, /health, and /pulse routes
    if (isBackendPath(pathname)) {
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: buildCorsHeaders(request)
        });
      }

      // Optional explicit proxy override if user sets API_ORIGIN manually
      const rawOrigin = String(env?.API_ORIGIN || '').trim().replace(/\/+$/, '');
      if (rawOrigin && /^https?:\/\//i.test(rawOrigin)) {
        const upstreamUrl = new URL(`${rawOrigin}${pathname}${url.search}`);
        const headers = new Headers(request.headers);
        headers.set('X-Forwarded-Host', url.host);
        headers.set('X-Forwarded-Proto', url.protocol.replace(':', ''));
        const upstreamReq = new Request(upstreamUrl.toString(), {
          method: request.method,
          headers,
          body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
          redirect: 'manual'
        });
        const upstreamRes = await fetch(upstreamReq);
        const resHeaders = new Headers(upstreamRes.headers);
        Object.entries(buildCorsHeaders(request)).forEach(([k, v]) => resHeaders.set(k, v));
        return new Response(upstreamRes.body, {
          status: upstreamRes.status,
          statusText: upstreamRes.statusText,
          headers: resHeaders
        });
      }

      // Default: run full Nagah Express backend directly inside Cloudflare Workers!
      try {
        return await expressHandler.fetch(request, env, ctx);
      } catch (err: any) {
        return new Response(
          JSON.stringify({
            success: false,
            error: err?.message || 'Cloudflare Worker backend error'
          }),
          {
            status: 500,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              ...buildCorsHeaders(request)
            }
          }
        );
      }
    }

    // 3. Static SPA assets + client-side route fallback to /index.html
    if (env?.ASSETS && typeof env.ASSETS.fetch === 'function') {
      const assetRes = await env.ASSETS.fetch(request);
      if (assetRes.status !== 404) {
        return assetRes;
      }
      const indexUrl = new URL('/index.html', url.origin);
      return env.ASSETS.fetch(new Request(indexUrl.toString(), { method: 'GET', headers: request.headers }));
    }

    return new Response('Nagah Cloud Platform Active', { status: 200 });
  }
};
