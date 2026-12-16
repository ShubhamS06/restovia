# Breaking changes and issue register

No source-level business logic was changed during this initial audit. Findings below are evidence-backed issues or verification blockers; severity follows the supplied P0–P4 scale.

| ID | Module / URL | Description and reproduction | Expected | Actual | Severity / Priority | Evidence / suggested resolution |
|---|---|---|---|---|---|---|
| AUD-001 | Typography / `/login` and shared UI | Open at 1920×1080 at 100% zoom. | Body and controls remain legible at native resolution. | Login labels/helper copy appear very small; shared CSS contains 8–12px component text. | P2 / P1 | [Screenshot](screenshots/login-1920x1080.png). Establish global responsive type tokens and audit module pages. |
| AUD-002 | Auth bootstrap / all routes | With no refresh cookie, open `/`, then navigate across protected routes in fresh browser documents. | One bounded refresh attempt, then settle on login without rate-limit noise. | Many refresh POSTs return 401 and later 429 during the route sweep; console/network record the failures. | P2 / P1 | `apps/web/src/features/auth/auth-context.tsx` boot effect and `apps/web/src/services/api.ts` refresh handling. Reproduce with one page load under StrictMode and inspect request count before changing behavior. |
| AUD-003 | QA access / protected modules | Attempt authorized demo login. | Audit all authenticated workflows. | Demo password was not supplied; no login was attempted. | P2 / P1 | Supply credentials through a secure test fixture or dedicated seeded test tenant, never source code. |
| AUD-004 | Redis readiness / `/ready` | Inspect local `.env` and readiness response. | Redis health is reported if the local stack is intended to include it. | `REDIS_URL` is absent, so Redis is skipped and readiness still returns 200. | P3 / P2 | Configure Redis for the intended local audit environment or explicitly mark it optional. |
| AUD-005 | External fonts / all pages | Repeatedly navigate routes in Playwright while recording request failures. | Fonts load reliably or local fallback is deliberately selected. | Google Fonts requests were observed as `net::ERR_ABORTED` during page changes. | P3 / P2 | Distinguish navigation-canceled fetches from persistent font availability; consider self-hosting for deterministic rendering. |

No P0/P1 business workflow defect was confirmed because authenticated business pages could not be reached. No real payment, refund, or message was triggered.
