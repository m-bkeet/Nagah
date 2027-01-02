import crypto from 'crypto';
import type { Request, Response } from 'express';

export type SocialOAuthProvider = 'meta' | 'linkedin' | 'youtube';

export const SOCIAL_STATE_COOKIE_NAME = 'nagah_social_oauth_nonce';
const STATE_TTL_MS = 10 * 60 * 1000;
const MAX_PENDING_STATES = 64;

interface PendingOAuthState {
  provider: SocialOAuthProvider;
  nonceHash: string;
  origin: string;
  expiresAt: number;
  adminId?: string;
}

const globalRef = globalThis as typeof globalThis & {
  __nagahSocialOAuthStates?: Map<string, PendingOAuthState>;
};

function getStateStore(): Map<string, PendingOAuthState> {
  if (!globalRef.__nagahSocialOAuthStates) {
    globalRef.__nagahSocialOAuthStates = new Map<string, PendingOAuthState>();
  }
  return globalRef.__nagahSocialOAuthStates;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function pruneExpiredStates(store: Map<string, PendingOAuthState>): void {
  const now = Date.now();
  for (const [k, v] of store.entries()) {
    if (!v || v.expiresAt <= now) store.delete(k);
  }
  while (store.size > MAX_PENDING_STATES) {
    const oldestKey = store.keys().next().value;
    if (!oldestKey) break;
    store.delete(oldestKey);
  }
}

export function getAppBaseUrl(req?: Request): string {
  const envUrl = String(process.env['APP_URL'] || '').trim().replace(/\/+$/, '');
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl;
  }
  if (req) {
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
      .split(',')[0]
      .trim();
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim();
    if (host) return `${proto}://${host}`.replace(/\/+$/, '');
  }
  return 'https://t.nagah.workers.dev';
}

export function getSocialRedirectUri(req?: Request): string {
  return `${getAppBaseUrl(req)}/auth/callback`;
}

export function isTrustedRequestOrigin(origin: string | undefined, req: Request): boolean {
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    const appOrigin = new URL(getAppBaseUrl(req)).origin;
    if (parsed.origin === appOrigin) return true;
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    if (host && parsed.host === host) return true;
    if (parsed.hostname.endsWith('.run.app')) return true;
    if (parsed.hostname === 't.nagah.workers.dev') return true;
    if (/^(localhost|127\.0\.0\.1)$/i.test(parsed.hostname)) return true;
  } catch {}
  return false;
}

export function parseCookiesHeader(cookieHeader?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

export function setStateNonceCookie(res: Response, nonce: string): void {
  res.setHeader(
    'Set-Cookie',
    `${SOCIAL_STATE_COOKIE_NAME}=${encodeURIComponent(nonce)}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=None`
  );
}

export function clearStateNonceCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SOCIAL_STATE_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None`
  );
}

export function createSocialOAuthState(
  provider: SocialOAuthProvider,
  origin: string,
  adminId?: string
): { state: string; nonce: string } {
  const store = getStateStore();
  pruneExpiredStates(store);
  const state = crypto.randomBytes(24).toString('base64url');
  const nonce = crypto.randomBytes(24).toString('base64url');
  store.set(state, {
    provider,
    nonceHash: sha256Hex(nonce),
    origin,
    expiresAt: Date.now() + STATE_TTL_MS,
    adminId
  });
  return { state, nonce };
}

export function consumeSocialOAuthState(
  state: string,
  cookieNonce: string | undefined
): PendingOAuthState | null {
  const store = getStateStore();
  pruneExpiredStates(store);
  const entry = store.get(state);
  if (!entry) return null;
  store.delete(state);
  if (entry.expiresAt <= Date.now()) return null;
  if (!cookieNonce) return null;
  const incomingHash = sha256Hex(cookieNonce);
  const a = Buffer.from(incomingHash, 'hex');
  const b = Buffer.from(entry.nonceHash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return entry;
}

function escapeHtmlText(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderSocialOAuthCallbackHtml(payload: {
  ok: boolean;
  provider?: SocialOAuthProvider;
  targetOrigin: string;
  message: string;
  metaPagesCount?: number;
  selectedName?: string;
}): string {
  const safeJson = JSON.stringify({
    type: 'NAGAH_SOCIAL_OAUTH_RESULT',
    ok: payload.ok,
    provider: payload.provider || '',
    message: payload.message,
    metaPagesCount: payload.metaPagesCount ?? 0,
    selectedName: payload.selectedName || ''
  }).replace(/</g, '\\u003c');
  const safeOrigin = JSON.stringify(payload.targetOrigin || '*').replace(/</g, '\\u003c');
  const safeTitle = escapeHtmlText(payload.ok ? 'تم الربط بنجاح' : 'تعذّر إتمام الربط');
  const safeMsg = escapeHtmlText(payload.message);

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${safeTitle}</title>
  <style>
    body{font-family:system-ui,-apple-system,Segoe UI,Tahoma,sans-serif;background:#f8fafc;color:#0f172a;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center}
    .card{background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:24px 28px;max-width:420px;box-shadow:0 12px 30px rgba(15,23,42,.08)}
    h1{font-size:18px;margin:0 0 8px;color:${payload.ok ? '#059669' : '#be123c'}}
    p{font-size:13px;line-height:1.7;margin:0 0 14px;color:#334155}
    button{background:#0f172a;color:#fff;border:0;border-radius:10px;padding:9px 18px;font-weight:700;cursor:pointer}
  </style>
</head>
<body>
  <div class="card">
    <h1>${safeTitle}</h1>
    <p>${safeMsg}</p>
    <button type="button" onclick="window.close()">إغلاق النافذة</button>
  </div>
  <script>
    (function () {
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(${safeJson}, ${safeOrigin});
        }
      } catch (e) {}
      setTimeout(function () { try { window.close(); } catch (e) {} }, 1200);
    })();
  </script>
</body>
</html>`;
}
