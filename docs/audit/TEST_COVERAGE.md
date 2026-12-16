# Audit test coverage

## Playwright setup

Added `@playwright/test`, `playwright.config.ts`, and `tests/ui-audit/application-audit.spec.ts`. Run with `npm run audit:ui`; set `AUDIT_BASE_URL` to override the default `http://localhost:5174`. The test writes screenshots to `docs/audit/screenshots/` and an HTML report to `playwright-report/`.

## Executed checks

| Check | Result |
|---|---|
| HTTP health/readiness endpoints | PASS: 200 responses |
| Socket.IO Engine.IO polling handshake | PASS: 200; WebSocket and event delivery NOT VERIFIED |
| Root/login/register and protected-route behavior | PASS for observed redirects/rendering |
| Desktop, laptop, tablet, mobile login viewport captures | PASS: no horizontal overflow detected |
| Console/page exceptions and failed network response capture | PASS: captured; 401/429 auth refresh and aborted Google Fonts requests recorded |
| Authenticated POS/order/kitchen/stock lifecycle | NOT VERIFIED: no demo password supplied |
| Full module CRUD/role matrix | NOT VERIFIED |
| A11y keyboard/screen-reader audit | NOT VERIFIED |
| Lighthouse/Web Vitals | NOT RUN |

The audit test is intentionally a smoke/evidence test. It does not submit forms, mutate restaurant data, or use payment credentials.
