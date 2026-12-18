# Security Summary

**Reviewed Files**: 9
**Issues Resolved**: 8

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Middleware Order | `server.ts` | 159–162 | `authMiddleware` was mounted after `domainRouter` and `apiRouter`, so bearer tokens were not attached to `req.user` on `/api/*` handlers. | High | Fixed | Mounted `app.use("/api", authMiddleware)` before both `domainRouter` and `apiRouter`. |
| CORS Policy | `server.ts` | 36–54 | Wildcard `Access-Control-Allow-Origin: *` was returned on all `/api/*` endpoints. | Medium | Fixed | Restricted `/api/*` CORS responses to verified origins via `getAllowedCorsOrigin` while keeping wildcard headers strictly on public static PWA manifests/icons. |
| Missing Auth & Ownership Checks | `server/routes.ts` | 914, 964, 2458, 13084, 13990, 14042 | Student/parent portal endpoints (`submit-homework`, `update-photo`, `send-message`) and AI endpoints lacked server-side session and ownership checks. | High | Fixed | Enforced `requireAuth` on AI tutor routes and `requirePortalOrStaff` ownership guards on student/parent portal routes; updated frontend portal callers to pass signed Bearer tokens. |
| Staff & Lab Route Access Control | `server/routes.ts` | 3566, 3828, 5088, 12155, 12499, 12515, 12616, 12735, 12757, 12813 | Trainee preview, attendance restore, lab reset/diagnostics/exam-policy, social posts, and notifications routes lacked role authorization. | High | Fixed | Added `requireRole(STAFF_ROLES)` for administrative routes, `requireRole(LAB_OPERATIONAL_ROLES)` for trainer/lab operations, and `requireAuth` for notification reads. |
| Device Enrollment Verification | `server/routes.ts` | 12680–12734 | Device enrollment accepted arbitrary registrations without verifying the enrollment key and returned a predictable static token string. | High | Fixed | Verified enrollment key via constant-time comparison against `process.env.DEVICE_ENROLLMENT_KEY` (or active staff session) and issued HMAC-signed session tokens. |
| Environment Variable Declarations | `.env.example` | 1–7 | Required server-side secrets had no `.env.example` template. | Low | Fixed | Created `.env.example` declaring `GEMINI_API_KEY`, `ADMIN_PASSCODE`, `TRAINER_PASSCODE`, `DEVICE_ENROLLMENT_KEY`, `ALLOWED_CORS_ORIGINS`, `DATABASE_URL`, and `APP_URL`. |
| Shadowed Duplicate Routes | `server.ts` | 226–4041 | Over 3,700 lines of legacy duplicated auth, student, and migration routes duplicated `/api/*` paths. | Medium | Fixed | Removed all shadowed/dead routes so every request passes through the hardened single `apiRouter` pipeline. |
| Duplicate Portal Client Token Gaps | `src/services/api.ts`, `src/components/SmartWhiteboardModal.tsx`, `src/views/PublicStudentPortalView.tsx`, `src/views/PublicParentPortalView.tsx` | Multiple | Direct `fetch` calls for homework submission, whiteboard posts, and portal messages omitted Bearer headers. | Medium | Fixed | Attached portal or staff Bearer headers on all authenticated API calls. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server/gemini.ts`, `server/securityMiddleware.ts` | Gemini keys and session secrets remain strictly server-side (`process.env`), never bundled into browser code. |
| Signed Sessions | `server/securityMiddleware.ts` | Tokens use HMAC-SHA256 signatures verified via `crypto.timingSafeEqual` with expiration checks and fail-closed `401`/`403` responses. |
| Rate Limiting | `server/routes.ts`, `server/securityMiddleware.ts` | Login and verification endpoints use sliding-window IP rate limiters to prevent brute-force guessing. |
| Multi-Page Uploads | `server/gemini.ts`, `server/routes.ts` | Multi-page image payloads are compressed client-side, capped safely, and AI vision calls enforce bounded timeouts. |

---

## PoC Verification

### 1. Missing Auth Middleware Order & Protected Route Bypass
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Authentication / Access Control Check |
| Impact | High |
| Affected File | `server.ts:159`, `server/routes.ts:13084` |
| Test Scenario | Unauthenticated `POST /api/student/submit-homework` and `GET /api/trainees` without `Authorization` header |

#### How It Was Fixed
Moved `app.use("/api", authMiddleware)` ahead of `domainRouter` and `apiRouter` in `server.ts`, and added `requirePortalOrStaff('student', (req) => req.body?.traineeId || req.body?.studentId)` and `requireRole(...)` guards to previously open endpoints.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request without a valid `Bearer nagah_v1...` token hits `POST /api/student/submit-homework` or `POST /api/devices/diagnostics` | Enters `/api` pipeline |
| 2 | `authMiddleware` (`server.ts:158`) finds no valid HMAC token, leaving `req.user` undefined | Unauthenticated request |
| 3 | `requirePortalOrStaff` / `requireRole` (`server/routes.ts:13084`, `12497`) rejects with HTTP `401 Unauthorized` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Unauthenticated requests and cross-student portal submissions are blocked with HTTP `401`/`403` before reaching any business logic or database mutation.

### 2. Unverified Device Enrollment & Predictable Token
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Authentication & Weak Token Generation |
| Impact | High |
| Affected File | `server/routes.ts:12659-12718` |
| Test Scenario | `POST /api/devices/enroll` with `{ "enrollmentKey": "wrong-key", "pcName": "LAB-1", "branchId": "branch-1" }` |

#### How It Was Fixed
Added constant-time comparison against `process.env.DEVICE_ENROLLMENT_KEY` (or verified staff role via `isStaffUser`) and replaced the static `NAGAH_DEV_TOKEN_...` string with `signSessionToken(...)`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Caller sends `POST /api/devices/enroll` without staff token and with mismatched `enrollmentKey` | Enters enrollment handler |
| 2 | `constantTimeEqual` (`server/routes.ts:12662`) returns `false` and `!isStaffUser(req)` is `true` | Rejected before DB write |
| 3 | Endpoint returns HTTP `401 Unauthorized` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Unauthorized lab device enrollment attempts are rejected, and valid enrollments receive cryptographically signed session tokens.
