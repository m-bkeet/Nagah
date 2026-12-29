/**
 * Optional Google OAuth "Desktop app" loopback flow (RFC 8252) + PKCE for Electron.
 *
 * - Fully opt-in: returns { ok:false, error:'not_configured' } unless a Desktop-type OAuth
 *   Client ID is provided via NAGAH_DESKTOP_GOOGLE_CLIENT_ID (or `googleDesktopClientId` in desktop config).
 * - Independent of the web GIS client and of Vercel. Redirect is http://127.0.0.1:<random-port>/oauth2callback
 *   (Desktop clients accept any loopback port; nothing to register in "Authorized redirect URIs").
 * - Access token only (kept in the renderer session by googleDrive.ts); no refresh token is persisted.
 */
const http = require('http');
const https = require('https');
const crypto = require('crypto');

const ALLOWED_SCOPES = new Set([
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile'
]);
const FLOW_TIMEOUT_MS = 120000;
let activeFlow = null;

function b64url(buf) {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function postForm(urlStr, form) {
  return new Promise((resolve, reject) => {
    const body = new URLSearchParams(form).toString();
    const u = new URL(urlStr);
    const req = https.request(
      {
        method: 'POST',
        hostname: u.hostname,
        path: u.pathname,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(body) },
        timeout: 15000
      },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, json: JSON.parse(data || '{}') });
          } catch {
            resolve({ status: res.statusCode, json: {} });
          }
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('token_exchange_timeout')));
    req.write(body);
    req.end();
  });
}

/**
 * @param {{ clientId?: string, clientSecret?: string, scopes?: string[], openExternal: (url:string)=>any }} opts
 */
async function runGoogleOAuthLoopback(opts) {
  const clientId = String(opts.clientId || '').trim();
  if (!clientId || !/\.apps\.googleusercontent\.com$/i.test(clientId)) {
    return { ok: false, error: 'not_configured' };
  }
  if (activeFlow) return { ok: false, error: 'flow_in_progress' };

  const scopes = (Array.isArray(opts.scopes) ? opts.scopes : []).filter((s) => ALLOWED_SCOPES.has(String(s)));
  if (scopes.length === 0) return { ok: false, error: 'invalid_scopes' };

  const state = b64url(crypto.randomBytes(16));
  const verifier = b64url(crypto.randomBytes(48));
  const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());

  return new Promise((resolve) => {
    let finished = false;
    let server = null;
    let timer = null;
    const finish = (result) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      activeFlow = null;
      try { server && server.close(); } catch {}
      resolve(result);
    };
    activeFlow = true;

    server = http.createServer(async (req, res) => {
      try {
        const u = new URL(req.url || '/', 'http://127.0.0.1');
        if (u.pathname !== '/oauth2callback') {
          res.writeHead(404).end();
          return;
        }
        const reply = (msg) => {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`<!doctype html><meta charset="utf-8"><body style="font-family:Segoe UI,Tahoma;text-align:center;padding:48px" dir="rtl"><h2>${msg}</h2><p>يمكنك إغلاق هذه النافذة والعودة إلى تطبيق النجاح.</p></body>`);
        };
        const err = u.searchParams.get('error');
        if (err) {
          reply('تم إلغاء ربط Google Drive');
          return finish({ ok: false, error: String(err).slice(0, 80) });
        }
        if (u.searchParams.get('state') !== state) {
          reply('طلب غير صالح');
          return finish({ ok: false, error: 'state_mismatch' });
        }
        const code = u.searchParams.get('code');
        if (!code) {
          reply('لم يتم استلام رمز التفويض');
          return finish({ ok: false, error: 'missing_code' });
        }
        const redirectUri = `http://127.0.0.1:${server.address().port}/oauth2callback`;
        const form = {
          code,
          client_id: clientId,
          code_verifier: verifier,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code'
        };
        if (opts.clientSecret) form.client_secret = String(opts.clientSecret);
        const tokenRes = await postForm('https://oauth2.googleapis.com/token', form);
        if (tokenRes.status === 200 && tokenRes.json.access_token) {
          reply('تم ربط Google Drive بنجاح ✅');
          return finish({
            ok: true,
            accessToken: tokenRes.json.access_token,
            expiresIn: Number(tokenRes.json.expires_in) || 3600
          });
        }
        reply('تعذر إتمام الربط');
        return finish({ ok: false, error: String(tokenRes.json.error || 'token_exchange_failed').slice(0, 80) });
      } catch (e) {
        try { res.writeHead(500).end(); } catch {}
        finish({ ok: false, error: String((e && e.message) || e).slice(0, 80) });
      }
    });

    server.on('error', (e) => finish({ ok: false, error: String((e && e.message) || e).slice(0, 80) }));
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      const authUrl =
        'https://accounts.google.com/o/oauth2/v2/auth?' +
        new URLSearchParams({
          client_id: clientId,
          redirect_uri: `http://127.0.0.1:${port}/oauth2callback`,
          response_type: 'code',
          scope: scopes.join(' '),
          state,
          code_challenge: challenge,
          code_challenge_method: 'S256',
          access_type: 'online',
          prompt: 'select_account'
        }).toString();
      timer = setTimeout(() => finish({ ok: false, error: 'timeout' }), FLOW_TIMEOUT_MS);
      try {
        opts.openExternal(authUrl);
      } catch (e) {
        finish({ ok: false, error: 'open_browser_failed' });
      }
    });
  });
}

function isLoopbackOAuthConfigured(clientId) {
  return /\.apps\.googleusercontent\.com$/i.test(String(clientId || '').trim());
}

module.exports = { runGoogleOAuthLoopback, isLoopbackOAuthConfigured };
