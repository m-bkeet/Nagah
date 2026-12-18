# Security Summary

**Reviewed Files**: 14
**Issues Resolved**: 13

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Middleware Order | `server.ts` | 159–162 | `authMiddleware` was mounted after `domainRouter` and `apiRouter`, so bearer tokens were not attached to `req.user` on `/api/*` handlers. | High | Fixed | Mounted `app.use("/api", authMiddleware)` before both `domainRouter` and `apiRouter`. |
| CORS Policy | `server.ts`, `server/securityMiddleware.ts` | 36–54, 120–127 | Wildcard CORS on `/api/*` and blanket `*.vercel.app` / `*.run.app` subdomain matching allowed arbitrary cross-origin preview sites. | Medium | Fixed | Restricted API CORS to exact matching host, `localhost`/`127.0.0.1`, `ngah.vercel.app`, and explicit `ALLOWED_CORS_ORIGINS`. |
| Wall Settings Protection | `server/routes.ts`, `src/components/PublicExcellenceWall.tsx` | 11162, 299 | `POST /api/wall/settings` allowed unauthenticated callers to overwrite center cover theme, tagline, and cover image URL without role verification or image URL validation. | High | Fixed | Added `requireRole(STAFF_ROLES)`, allowed theme allowlist, validated image URLs (`http:`/`https:`/relative/`data:image/(png\|jpeg\|webp\|gif)`), and sent staff Bearer tokens from the UI. |
| Wall Post Role Spoofing | `server/routes.ts`, `src/components/PublicExcellenceWall.tsx` | 11185, 338 | `POST /api/wall/posts` trusted client-supplied `authorRole` (allowing anonymous posts to display `إعلان رسمي` admin badges) and did not validate image/avatar URLs. | High | Fixed | Derived `authorRole` strictly from the verified signed Bearer token (`req.user`), sanitized content/names, and validated `imageUrl` and `authorPhoto`. |
| Lab File & URL Injection Guard | `server/routes.ts` | 11824, 11857 | `POST /api/agent/push-file` and `POST /api/agent/open-url` accepted unvalidated URL schemes (`javascript:`, `data:text/html`) when pushing links/files to lab devices. | High | Fixed | Restricted `open-url` strictly to `http:`/`https:` and restricted `push-file` to `http:`/`https:`, `/api/media/`, or safe PDF/image/text base64 MIME types. |
| Screenshot Archive Auth | `server/routes.ts` | 11882 | `GET /api/devices/screenshots/archive` lacked role authorization. | Low | Fixed | Added `requireRole(LAB_OPERATIONAL_ROLES)`. |
| Missing Auth & Ownership Checks | `server/routes.ts` | Multiple | Student/parent portal routes and staff/lab routes lacked ownership/role checks (resolved in prior audit pass). | High | Fixed | Enforced `requireAuth`, `requireRole`, and `requirePortalOrStaff` across protected endpoints. |
| Device Enrollment Verification | `server/routes.ts` | 12680–12734 | Device enrollment accepted predictable static token strings (resolved in prior audit pass). | High | Fixed | Verified enrollment key in constant time and issued HMAC-signed tokens. |
| Fallback Passcodes | `server/routes.ts` | 1782, 1804 | Admin/trainer PIN checks fall back to `'2026'` / `'1234'` when `ADMIN_PASSCODE` / `TRAINER_PASSCODE` env vars or DB settings are unset. | Medium | Needs Follow-Up | Kept working to prevent preview lockout; configure strong custom `ADMIN_PASSCODE` and `TRAINER_PASSCODE` in Settings/Secrets before production sharing. |
| Dependency Advisories | `package.json` | — | `npm audit --omit=dev` flagged updates available for `vite`, `ws`, and `source-map-js` (8 advisories total: 2 critical in Vite dev-server tooling, 4 high, 2 moderate). | Medium | Needs Follow-Up | Plan a controlled upgrade of `vite` and `ws` after verifying build compatibility. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server/gemini.ts`, `server/securityMiddleware.ts` | Gemini keys and session secrets remain strictly server-side (`process.env`), never bundled into browser code. |
| Signed Sessions | `server/securityMiddleware.ts` | Tokens use HMAC-SHA256 signatures verified via `crypto.timingSafeEqual` with expiration checks and fail-closed `401`/`403` responses. |
| Rate Limiting | `server/routes.ts`, `server/securityMiddleware.ts` | Login and verification endpoints use sliding-window IP rate limiters to prevent brute-force guessing. |
| Hidden Admin Entry | `src/views/PublicHomeView.tsx` | Zero visible admin login buttons on public pages; access uses the hidden 5-tap logo gesture plus server-verified PIN. |

---

## PoC Verification

### 1. Unauthorized Wall Cover Edit & SVG/Script URL Injection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Role Check & Unsafe URL Handling |
| Impact | High |
| Affected File | `server/routes.ts:11162` |
| Test Scenario | Unauthenticated `POST /api/wall/settings` with `{ "coverImage": "javascript:alert(1)", "tagline": "defaced" }` |

#### How It Was Fixed
Added `requireRole(STAFF_ROLES)` to `POST /api/wall/settings`, restricted `coverTheme`/`accentColor` to an allowlist, and validated `coverImage` with `isSafeWallImageUrl`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unauthenticated request hits `POST /api/wall/settings` | Enters route guard |
| 2 | `requireRole(STAFF_ROLES)` finds `req.user` undefined | Returns HTTP `401 Unauthorized` |
| 3 | Even for a signed-in staff member, `javascript:alert(1)` fails `isSafeWallImageUrl` | Returns HTTP `400 Bad Request` |

#### Conclusion
**Fix Verified** - Only signed-in staff can update center wall settings, and unsafe image URLs are rejected.

### 2. Fake Official Admin Badge on Public Wall Posts
#### Summary
| Field | Value |
|---|---|
| Issue Type | Client-Side Role Spoofing |
| Impact | High |
| Affected File | `server/routes.ts:11185` |
| Test Scenario | Anonymous `POST /api/wall/posts` with `{ "authorRole": "admin", "content": "إعلان مزيف" }` |

#### How It Was Fixed
Stopped reading `authorRole: 'admin' | 'trainer'` from the request body and derived `effectiveRole` exclusively from the verified HMAC Bearer token (`req.user`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Anonymous caller sends `authorRole: "admin"` | Enters `POST /api/wall/posts` |
| 2 | `req.user` is undefined so `effectiveRole` resolves to `'visitor'` (or `'student'` with valid code) | Privileged tag stripped |
| 3 | Post is saved with `tag: "زائر"`, never `"إعلان رسمي"` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Anonymous visitors can no longer impersonate center administrators or trainers on the public wall.

### 3. Unsafe URL / File Scheme Broadcast to Lab Computers
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe URL Scheme Handling |
| Impact | High |
| Affected File | `server/routes.ts:11824, 11857` |
| Test Scenario | `POST /api/agent/open-url` with `{ "url": "javascript:alert(1)" }` or `POST /api/agent/push-file` with `fileBase64: "data:text/html;base64,..."` |

#### How It Was Fixed
Parsed and restricted remote lab URLs strictly to `http:` / `https:` schemes and restricted pushed files to safe URL origins or PDF/image/text MIME prefixes.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Trainer request submits `javascript:alert(1)` or `data:text/html` | Enters validation |
| 2 | `parsed.protocol` check and base64 MIME regex reject disallowed scheme | Returns HTTP `400 Bad Request` before queuing command |
| 3 | No device command is queued | **Handled Safely** |

#### Conclusion
**Fix Verified** - Only safe web links and allowed document/image payloads can be broadcast to lab devices.
