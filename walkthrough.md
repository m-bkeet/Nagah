# Security Summary

## Audit Scope
- Backend Express API routes, session management, CORS, rate limiting, and Firestore REST sync (`server/securityMiddleware.ts`, `server/routes.ts`, `server/firestoreStorage.ts`, `server/db.ts`).
- Frontend DOM rendering, offline cache/service worker lifecycle, and interactive teaching overlay (`src/components/FloatingTeachingToolsOverlay.tsx`, `src/main.tsx`, `public/sw.js`).
- Firestore security rules (`firestore.rules`) and npm/Bun dependency tree (`package.json`, `bun audit`).

## Findings & Remediation Status

| Severity | Finding | Location | Status | Remediation |
| :--- | :--- | :--- | :--- | :--- |
| High | Vulnerable WebSocket dependency (`ws@8.21.3`) subject to memory exhaustion DoS | `package.json` | Fixed | Upgraded `ws` to latest patched release (`>= 8.23.0`) via package manager and re-verified with `bun audit`. |
| High | Predictable serverless HMAC session secret fallback derived from public Firebase client config when `SESSION_SECRET` is unset | `server/securityMiddleware.ts` | Fixed | Removed fallback derivation from public `firebase-applet-config.json` values; now uses `SESSION_SECRET`, private server entropy, or `crypto.randomBytes(48)` CSPRNG bytes. |
| High | Raw DOM string cloning (`clone.innerHTML`) injected into `dangerouslySetInnerHTML` in magnifier lens overlay | `src/components/FloatingTeachingToolsOverlay.tsx` | Fixed | Removed `clone.innerHTML` and `dangerouslySetInnerHTML` completely; replaced with safe CSS optical highlight reticle without raw HTML injection. |
| Medium | Backend Firestore REST sync relies on open `nagah_store` document access due to AI Studio Starter Tier IAM restrictions | `firestore.rules` | Needs Follow-Up | Core domain collections (19 collections) enforce strict admin checks, key bounds, and field validation. `nagah_store` remains accessible for Starter-Tier server REST persistence until a dedicated Firebase Admin service account or authenticated server token flow is enabled. |
| Low | Stale Service Worker re-registration on `ais-pre` shared preview URL prevented clients from loading updated code and security patches | `src/main.tsx` | Fixed | Excluded `ais-pre`, `ais-dev`, `localhost`, and `127.0.0.1` from SW registration and added automatic SW unregister + Cache Storage purge on preview origins. |

## PoC Verification

### 1. Predictable Serverless Session Secret Fallback (`server/securityMiddleware.ts`)
- **Vulnerability Scenario:** In a serverless environment where `SESSION_SECRET`, `ADMIN_PASSCODE`, and `GEMINI_API_KEY` were unset, the previous code computed the HMAC-SHA256 signing key exclusively from `projectId`, `firestoreDatabaseId`, and `appId` stored in `firebase-applet-config.json` (which is bundled publicly to the browser), allowing an attacker to reconstruct the signing key and forge an `admin` session token.
- **Verification After Fix:** Confirmed `server/securityMiddleware.ts` no longer reads or hashes `firebase-applet-config.json`. When no private server secret is provided, it generates 48 cryptographically random bytes (`crypto.randomBytes(48)`), making offline key reconstruction infeasible.

### 2. Raw HTML Injection Sink in Magnifier Lens (`src/components/FloatingTeachingToolsOverlay.tsx`)
- **Vulnerability Scenario:** Activating the `lens` tool cloned the live DOM (`rootEl.cloneNode(true)`), serialized `clone.innerHTML`, and injected it via `dangerouslySetInnerHTML={{ __html: lensDomHtml }}`. Any unexpected markup/SVG/attribute edge case surviving the manual strip loop would execute inside the overlay context.
- **Verification After Fix:** Removed `lensDomHtml`, `clone.innerHTML`, and `dangerouslySetInnerHTML` entirely from `FloatingTeachingToolsOverlay.tsx`. Confirmed via code inspection that zero `dangerouslySetInnerHTML` sinks remain in the teaching overlay.

### 3. Vulnerable Direct Dependency `ws` (`package.json`)
- **Vulnerability Scenario:** `ws@8.21.3` had a high-severity memory exhaustion advisory (`GHSA-37g9-w4hg-h9qr`) reachable on the local lab WebSocket server (`server/labWs.ts`).
- **Verification After Fix:** Upgraded `ws` via `install_applet_package` (`ws@latest`) and verified zero direct high-severity `ws` advisories remain in `bun audit`.
