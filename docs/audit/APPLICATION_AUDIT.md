# Restovia application audit

**Run date:** 2026-12-16  
**Target:** `http://localhost:5174/`  
**Mode:** Initial audit only. No product behavior or business logic was changed. Playwright and its test configuration were added per the audit brief.

## Executive summary

The frontend, backend health routes, readiness endpoint, and Socket.IO Engine.IO polling handshake responded successfully. Protected routes redirected to `/login`. The supplied demo email did not include a password in the brief or repository instructions, so authenticated workflow testing was not performed. The audit deliberately did not create demo data or alter tenant records.

The unauthenticated multi-route sweep produced repeated `POST /api/v1/auth/refresh` 401 responses and then 429 rate-limit responses. At 1920×1080, the login screen occupies a small centered card and its labels/helper text are visibly undersized. No horizontal overflow was detected on the login route at the five requested viewport sizes.

## Health checks

| Check | Result | Evidence |
|---|---|---|
| Frontend | PASS | HTTP 200 at target URL; Vite app loaded |
| Backend liveness | PASS | `GET http://localhost:4000/health` → 200 |
| API health | PASS | `GET http://localhost:4000/api/v1/health` → 200 |
| Backend readiness | PASS | `GET http://localhost:4000/ready` → 200; configured Mongo dependency reported ready |
| MongoDB | PASS (indirect) | `/ready` returned ready with configured `MONGODB_URI`; database was not independently inspected |
| Redis | NOT CONFIGURED | `REDIS_URL` is absent from local `.env`; readiness skips an unconfigured Redis dependency |
| Socket.IO | PARTIAL | Engine.IO polling request returned 200; WebSocket upgrade and authenticated room events not verified |
| Browser runtime | PARTIAL | No uncaught JS page exceptions observed in the route sweep; auth refresh responses generated console errors |
| Network/assets | PARTIAL | Several Google Fonts requests were aborted while pages were being navigated repeatedly; no local image assets were found missing |
| Authentication | NOT VERIFIED | Demo password unavailable; no sign-in attempt was made |

The backend address was detected from `apps/web/vite.config.ts` (`localhost:4000` proxy). No provider payment or external message operation was attempted.

## Route sweep

| Requested route | Observed route | Status |
|---|---|---|
| `/` | `/login` | PASS: unauthenticated redirect |
| `/login` | `/login` | PASS: page loaded |
| `/register` | `/register` | PASS: page loaded |
| `/pos`, `/waiter`, `/kitchen`, `/tables`, `/operations` | `/login` | NOT VERIFIED: auth required |
| `/platform-admin` | `/platform-admin` | PARTIAL: page route loads; admin token-gated actions not tested |

## Browser artifacts

- [Playwright HTML report](../../playwright-report/index.html)
- [1920×1080 login screenshot](screenshots/login-1920x1080.png)
- [1440×900 login screenshot](screenshots/login-1440x900.png)
- [1366×768 login screenshot](screenshots/login-1366x768.png)
- [768×1024 login screenshot](screenshots/login-768x1024.png)
- [390×844 login screenshot](screenshots/login-390x844.png)
- Route screenshots are in [screenshots](screenshots/).

Detailed findings are split across [UI/UX](UI_UX_AUDIT.md), [functional](FUNCTIONAL_AUDIT.md), [breaking changes](BREAKING_CHANGES.md), [performance](PERFORMANCE_AUDIT.md), and [coverage](TEST_COVERAGE.md).
