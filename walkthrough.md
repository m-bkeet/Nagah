# Security Summary

## Audit Scope
- Backend Express API routes, session management, CORS, rate limiting, media serving, support tickets, cross-device sync, and Firestore/D1 storage (`server/securityMiddleware.ts`, `server/routes.ts`, `server/cloudflareD1.ts`, `server/firestoreStorage.ts`, `server/db.ts`).
- Desktop Electron shell, floating teaching toolbar, settings window, preload bridge, and OS firewall/process helpers (`desktop/main.cjs`, `desktop/preload.cjs`, `desktop/settings.html`).
- Frontend DOM rendering, offline cache/service worker lifecycle, PDF.js worker fallback loading, URL push handling, and interactive teaching overlay (`src/components/FloatingTeachingToolsOverlay.tsx`, `src/components/session/LabPresentationStudio.tsx`, `src/utils/pdfjsReliableLoader.ts`, `src/main.tsx`, `public/sw.js`).
- Firestore security rules (`firestore.rules`) and npm/Bun dependency tree (`package.json`, `bun audit`).

## Findings & Remediation Status

| Severity | Finding | Location | Status | Remediation |
| :--- | :--- | :--- | :--- | :--- |
| High | Vulnerable WebSocket dependency (`ws@8.21.3`) subject to memory exhaustion DoS | `package.json` | Fixed | Upgraded `ws` to latest patched release (`>= 8.23.0`) via package manager and re-verified with `bun audit`. |
| High | Predictable serverless HMAC session secret fallback derived from public Firebase client config when `SESSION_SECRET` is unset | `server/securityMiddleware.ts` | Fixed | Removed fallback derivation from public `firebase-applet-config.json` values; now uses `SESSION_SECRET`, private server entropy, or `crypto.randomBytes(48)` CSPRNG bytes. |
| High | Raw DOM string cloning (`clone.innerHTML`) injected into `dangerouslySetInnerHTML` in magnifier lens overlay | `src/components/FloatingTeachingToolsOverlay.tsx` | Fixed | Removed `clone.innerHTML` and `dangerouslySetInnerHTML` completely; replaced with safe CSS optical highlight reticle without raw HTML injection. |
| High | Unvalidated `fileType` on lab file broadcast (`POST /api/agent/push-file`) served inline with arbitrary MIME types (`GET /api/lab/pushed-file/:id`) | `server/routes.ts` | Fixed | Enforced strict MIME allowlist (`SAFE_LAB_PUSHED_FILE_MIMES`), added `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; sandbox`, attachment disposition for non-PDF/image files, and validated redirect targets to `/api/media/<hash>.<ext>`. |
| Medium | Unauthenticated wall post callers could claim `authorRole: 'student'` without a verified session token | `server/routes.ts` | Fixed | Removed trust in unauthenticated `req.body.authorRole === 'student'` claims; role promotion now relies strictly on verified Bearer tokens or matched database trainee lookups. |
| Medium | Unrate-limited `POST /api/support/tickets` with unbounded string lengths and array growth, plus unverified `mimeType` passthrough in `/api/wall/upload-media-finalize` | `server/routes.ts` | Fixed | Added `supportTicketRateLimiter` (12 req / 10 min), field length caps, and 500-ticket retention limit; forced `resolvedMime` in `upload-media-finalize` to derive strictly from the validated file extension map. |
| Medium | Unsafe protocol schemes (`javascript:`, `data:`, `vbscript:`, `file:`) not blocked client-side before sending links in Live Broadcast | `src/components/session/LabPresentationStudio.tsx` | Fixed | Added client-side URL protocol validation permitting only `http:` and `https:` before dispatch, paired with server-side URL validation. |
| High | Caller-supplied `lanUrl` query parameter on `GET /api/sync/resolve-entity` forwarded the request `Authorization` header to arbitrary private network IP addresses | `server/routes.ts` | Fixed | Removed trust in caller-supplied `req.query.lanUrl`; internal LAN peer resolution now reads exclusively from the server-configured `NAGAH_PEER_LAN_URL` environment variable validated against strict private IP/port syntax. |
| Medium | Unsanitized HTML interpolation (`studentUrlsEl.innerHTML`) when rendering detected network URLs in the Desktop Settings window | `desktop/settings.html` | Fixed | Replaced `innerHTML` string concatenation with `replaceChildren()`, `document.createElement('div')`, and `textContent`. |
| Medium | Unvalidated port/PID values interpolated into Windows firewall (`netsh`) and process cleanup (`netstat`/`taskkill`) commands | `desktop/main.cjs` | Fixed | Added strict `sanitizePort()` (integer `1024..65535`) and `isSafePid()` (positive integer `> 4`) validation enforced on config read/write and before every system command invocation. |
| Low | Firestore `nagah_store` backend document rules | `firestore.rules` | Fixed | Verified `nagah_store/{docId}` is locked down (`allow read, write: if false`) with default-deny catch-all across all collections and strict verified-email admin checks. |
| Low | Stale Service Worker cache or HTML fallback responses breaking `.mjs` PDF worker scripts on desktop/web clients | `src/main.tsx`, `public/sw.js` | Fixed | Excluded preview/localhost origins from SW registration, bumped cache to `nagah-pwa-v28-pdf-worker-fix`, and added MIME verification so cached JS/MJS responses never return `text/html`. |
| Low | Transitive build-tool advisories (`source-map-js`, `minimatch`, `semver`) inside dev/bundler dependencies (`vite`, `eslint`, `write-excel-file`) | `package.json` | Accepted / Dev-Only | Verified via `bun audit` that these advisories reside strictly in build/dev tooling and are not exposed on client or server runtime request paths. |

## PoC Verification

### 1. Predictable Serverless Session Secret Fallback (`server/securityMiddleware.ts`)
- **Vulnerability Scenario:** In a serverless environment where `SESSION_SECRET`, `ADMIN_PASSCODE`, and `GEMINI_API_KEY` were unset, the previous code computed the HMAC-SHA256 signing key exclusively from `projectId`, `firestoreDatabaseId`, and `appId` stored in `firebase-applet-config.json` (which is bundled publicly to the browser), allowing an attacker to reconstruct the signing key and forge an `admin` session token.
- **Verification After Fix:** Confirmed `server/securityMiddleware.ts` no longer reads or hashes `firebase-applet-config.json`. When no private server secret is provided, it generates 48 cryptographically random bytes (`crypto.randomBytes(48)`), making offline key reconstruction infeasible.

### 2. Raw HTML Injection Sink in Magnifier Lens (`src/components/FloatingTeachingToolsOverlay.tsx`)
- **Vulnerability Scenario:** Activating the `lens` tool cloned the live DOM (`rootEl.cloneNode(true)`), serialized `clone.innerHTML`, and injected it via `dangerouslySetInnerHTML={{ __html: lensDomHtml }}`. Any unexpected markup/SVG/attribute edge case surviving the manual strip loop would execute inside the overlay context.
- **Verification After Fix:** Removed `lensDomHtml`, `clone.innerHTML`, and `dangerouslySetInnerHTML` entirely from `FloatingTeachingToolsOverlay.tsx`. Confirmed via code inspection that zero `dangerouslySetInnerHTML` sinks remain in the teaching overlay.

### 3. Arbitrary Inline MIME Serving on Pushed Lab Files (`server/routes.ts`)
- **Vulnerability Scenario:** Sending `POST /api/agent/push-file` with `fileType: 'text/html'` or `'image/svg+xml'` caused `GET /api/lab/pushed-file/:id` to return the payload with `Content-Type: text/html` and `Content-Disposition: inline`, enabling active HTML/script execution inside the application origin if visited directly.
- **Verification After Fix:** Verified `POST /api/agent/push-file` rejects disallowed MIME types with HTTP 400 and `GET /api/lab/pushed-file/:id` normalizes MIME types against `SAFE_LAB_PUSHED_FILE_MIMES`, enforces `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'; sandbox`, and forces `attachment` disposition outside PDF/raster images.

### 4. Unbounded Support Tickets & Dangerous Broadcast Link Protocols (`server/routes.ts`, `LabPresentationStudio.tsx`)
- **Vulnerability Scenario:** Repeated `POST /api/support/tickets` calls with multi-megabyte strings could bloat the local JSON store without rate limits, and pushing `javascript:` URLs in the broadcast bar passed client normalization before server rejection.
- **Verification After Fix:** Tested `POST /api/support/tickets` rate limiting, field length truncation, and validation (`400` on missing/short phone), verified `/api/agent/open-url` rejects `javascript:` URIs with HTTP `400`, and confirmed client-side URL checks reject non-HTTP(S) schemes immediately.

### 5. Vulnerable Direct Dependency `ws` (`package.json`)
- **Vulnerability Scenario:** `ws@8.21.3` had a high-severity memory exhaustion advisory reachable on the local lab WebSocket server (`server/labWs.ts`).
- **Verification After Fix:** Upgraded `ws` (`ws@latest`) and verified zero direct runtime high/critical advisories remain in production server dependencies.

### 6. Internal Network Request Forwarding on `/api/sync/resolve-entity` (`server/routes.ts`)
- **Vulnerability Scenario:** An authenticated staff caller could pass `?lanUrl=http://192.168.x.y:port` to `GET /api/sync/resolve-entity`, causing the backend to issue a server-side HTTP request to that arbitrary private network host while attaching the caller's `Authorization` header.
- **Verification After Fix:** Removed `req.query.lanUrl` completely from `server/routes.ts`. Confirmed outbound LAN peer lookups only read the server-side `NAGAH_PEER_LAN_URL` environment variable after strict IP/port format validation.

### 7. Desktop Settings DOM HTML Sink & Command Input Validation (`desktop/settings.html`, `desktop/main.cjs`)
- **Vulnerability Scenario:** `desktop/settings.html` inserted detected network URL strings via `innerHTML`, and `desktop/main.cjs` passed unvalidated config `port` / process `pid` values into Windows `netsh` / `taskkill` commands.
- **Verification After Fix:** Verified `desktop/settings.html` now uses `createElement('div')` and `textContent` exclusively, and verified `desktop/main.cjs` passes `node --check` with `sanitizePort()` (`1024..65535`) and `isSafePid()` guarding config persistence and every shell command.
