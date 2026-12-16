# Phase 10 — Restrovia Master QA Plan

**Audit type:** repository discovery and controlled QA execution  
**Audit date:** 2026-12-16  
**Environment observed:** frontend `http://localhost:5174/`, API `http://localhost:4000`  
**Outcome:** Discovery and safe regression checks completed; write-heavy business workflows remain unqualified.

## Executive assessment

The repository contains broad restaurant SaaS functionality across identity, workspace access, catalog, POS, kitchen, QR, inventory, customers, staff, reporting and provider adapters. Source presence and historical test files are not treated as proof that current production behavior passes.

Runtime smoke checks passed: the frontend root returned HTTP 200; `/health`, `/api/v1/health` and `/ready` returned HTTP 200, with MongoDB and Redis marked ready. Controlled regression execution then passed all eight server test files (6 tests passed; 12 skipped) and one Playwright landing-page desktop/mobile test. The server suites ran with their built-in memory database fixtures and without `TEST_MONGODB_URI`; the 12 DB-dependent cases were skipped. No application database was targeted. We did not log in, submit forms, create business orders in the running app, or contact external providers. All authenticated and business workflows therefore remain **NOT TESTED** unless explicitly listed as a regression check below.

The biggest readiness findings from source inspection are: the owner overview displays fixed sample business data and several toast-only actions; subscription plan changes have no subscription payment checkout lifecycle; the customer QR flow creates an order but has no customer-facing payment/checkout step; user/team lifecycle management is limited; platform administration is a shared-token foundation without MFA/federated identity; and the existing audit event model is used for platform tenant status changes only. See [Business Readiness Gaps](BUSINESS_READINESS_GAPS.md).

## Audit scope and boundaries

Reviewed frontend routes/components, Express route mounts and endpoint declarations, Mongoose models, Zod schemas, auth/permission/branch/subscription middleware, integration adapter implementations, seed scripts, Docker files, CI workflow files, test configuration, existing test source and product documentation. Runtime probes were read-only HTTP GETs. Automated tests were limited to server suites that use in-memory fixtures and a read-only landing-page browser test. No application source or runtime state was changed. The Playwright test refreshed the generated landing screenshots linked below.

All repository files are currently reported by Git as untracked at the repository root. This prevents an authoritative baseline/diff review; see gap G-01. Secrets were not read or copied into this report.

## Status vocabulary

| Status | Meaning in this audit |
|---|---|
| **PASS** | The exact behavior was executed and the acceptance result observed. Source or a test file alone is insufficient. |
| **FAIL** | An executed check contradicted its acceptance criteria. No business workflow failure was asserted without execution. |
| **PARTIALLY IMPLEMENTED** | Source shows only part of the described workflow, or a user-facing control is explicitly a placeholder. |
| **NOT IMPLEMENTED** | No implementation was found for the stated capability after route/source discovery. |
| **NOT TESTED** | Implementation may exist, but this audit did not execute the behavior. |
| **BLOCKED** | Execution requires unavailable credentials, a controlled account, provider sandbox, dedicated test database or a product decision. |

Separate **implementation evidence** from **execution result**. The report uses PARTIALLY IMPLEMENTED / NOT IMPLEMENTED for source-scope findings and NOT TESTED / BLOCKED for runtime test status.

## Application map

- **Frontend:** React 19, TypeScript, Vite, React Router, Tailwind v4/Shadcn primitives, Lucide icons, Socket.IO client, IndexedDB offline service.
- **Backend:** Node.js/Express, TypeScript, Zod request validation, Mongoose, Socket.IO, JWT access tokens and opaque rotating refresh cookies.
- **Persistence:** MongoDB collections cover identity, tenants, plans, restaurant workflows, inventory, loyalty, staff, integrations, settings and audit events.
- **Cache/queue:** Redis is provisioned in development Compose and readiness-checked when configured. No Redis-backed app cache, queue or distributed rate-limit store is wired into the inspected request paths.
- **Runtime routes:** 26 explicit React pages plus wildcard fallback; see [Route Inventory](ROUTE_INVENTORY.md).
- **API:** versioned REST API plus Socket.IO channels; see [API Inventory](API_INVENTORY.md).

## Critical restaurant workflows to qualify

1. Registration → email verification → login → session refresh/replay rejection → workspace switch/logout.
2. Invite staff → accept one-time invitation → role and branch scope → revoke/disable access (last step lacks a corresponding user-management API today).
3. Configure tenant/branch GST details → category/product/tax/menu setup → branch menu visibility.
4. Dine-in POS ticket → table claim → server totals/GST → KOT routing → kitchen state transitions → split/full tenders → invoice/print → table release.
5. Takeaway ticket → kitchen ticket → payment/invoice → loyalty earn.
6. Customer QR scan → live menu/token revocation/availability → idempotent order submission → KOT → payment and invoice (customer-facing settlement step not implemented in the QR UI).
7. Recipe setup → opening stock/purchase → sale consumption once → insufficient-stock rejection → return/waste/adjustment → stock report.
8. Reservation conflict prevention → seat guests → order placement → checkout/release or reservation cancellation.
9. Staff/shift schedule → overlap rules → clock-in/out → attendance/labor report.
10. Expense capture → branch/date report reconciliation with invoice, GST, inventory and labor totals.
11. Online payment development and Razorpay modes → signature/status validation → duplicate webhook/idempotency behavior → invoice once.
12. WhatsApp development and Cloud API modes → template/recipient validation → accepted/failure log → webhook verification.
13. Printer development spool and ESC/POS TCP modes → byte payload/timeout/failure handling.
14. Subscription trial → free-plan change → paid plan request/payment → cancellation at period end → expired/suspended enforcement.
15. Tenant theme edit → local preview → API persistence → reload/workspace switch → dark/system mode.
16. Offline POS queue → browser restart → tenant-scoped replay → duplicate retry → conflict/partial network/payment outcomes.

## Existing test capability and coverage limits

| Layer | Existing assets | What the source indicates | Phase 10 execution |
|---|---|---|---|
| Backend | Vitest, Supertest, MongoDB Memory Server dependency, eight server test files | Phase 2–8 integration/provider/isolation test suites; Mongo suites require `TEST_MONGODB_URI` and skip when unavailable | **8 files passed; 6 tests passed, 12 skipped** with no `TEST_MONGODB_URI`; no live DB used |
| Frontend | Playwright Chromium, three UI audit specs | Smoke/routing/responsive, Phase 8 POS/QR/waiter/KDS lifecycle, landing interactions | **Landing test passed (1/1)** at desktop/mobile sizes; screenshot artifacts refreshed. Full app audit and POS lifecycle not run. |
| CI | `.github/workflows/ci.yml` | GitHub Actions installs Node dependencies, then runs `npm run build`, `npm run lint` and `npm test` with MongoDB service and `TEST_MONGODB_URI` | Not run in Phase 10 |
| External providers | injected `fetch` in Razorpay/WhatsApp adapters; development adapters; local TCP printer test | Provider HTTP is mocked in adapter tests; printer test targets an ephemeral local TCP server | No external provider or physical hardware contacted; suite result is included in the backend pass count |
| Accessibility/performance | no dedicated Axe/Lighthouse test dependency found in package manifests | No automated WCAG/keyboard/screen-reader/Web Vitals qualification found | Not run |

`docs/audit/TEST_COVERAGE.md` records earlier smoke results. They are historical evidence, not a Phase 10 retest. Integration test files may skip when no dedicated Mongo test URI is available; inspect runner output for skipped tests rather than relying only on a zero exit code.

## Master testing matrix

The required case-by-case matrix, including the requested fields, is [TEST_CASE_MATRIX.csv](TEST_CASE_MATRIX.csv). It covers critical flows and page/module checks. Regression rows REG-001 and REG-002 record the executed automated checks. Business workflow rows remain NOT TESTED or BLOCKED unless their actual result says otherwise.

## Executed regression evidence

- `npm run test --workspace @restovia/server`: exit code 0; 8 test files passed, 6 tests passed, 12 skipped; 31.55 seconds. The skipped tests require a dedicated `TEST_MONGODB_URI`, which was not configured. No live restaurant database or provider account was used.
- `npx playwright test tests/ui-audit/landing-stage1.spec.ts --workers=1`: exit code 0; 1 test passed covering landing content, navigation and desktop/mobile layout (17.7 seconds).
- [Desktop landing screenshot](../marketing/screenshots/landing-desktop.png) and [mobile landing screenshot](../marketing/screenshots/landing-mobile.png) were generated by the passing Playwright test.
- The Phase 8 end-to-end browser fixture was deliberately not run: it connects to the development API and directly writes a tenant fixture to the configured application database. A safe isolated API/database setup is required first.
- The all-routes browser audit was not run because its existing test writes into the existing `docs/audit/screenshots` evidence directory. Existing audit screenshots were preserved.

## Recommended execution order

1. Establish source control and isolated environments (G-01), record commit/build IDs, seed dedicated test tenant data, and snapshot/restore strategy.
2. Run API unit/integration suites against a dedicated disposable MongoDB replica set; fail CI when required suites skip unexpectedly.
3. Run role/tenant/branch authorization negatives before CRUD. Include owner, manager, restricted custom role, wrong tenant, unauthorized branch, suspended member/tenant, expired subscription and anonymous QR cases.
4. Run menu → POS → KOT → payment → invoice → stock/customer effects, then QR/waiter variants. Reconcile integer-paise tax/tender totals and assert exactly-once side effects.
5. Run inventory/staff/expense/report calculation properties across date, branch and timezone boundaries.
6. Run development adapters, then Razorpay test account, Meta test number and printer fixture independently. No production credentials in QA.
7. Run browser tests across desktop/tablet/mobile for each role and the full set of routes; exercise errors, empty/loading states, keyboard access and offline reconnect.
8. Run production container/CI deployment smoke, backup restore, observability and security review.

## Release exit criteria

- All P0/P1 cases PASS with attached evidence and no unexplained skips.
- All routes and API endpoints have an owner, authorized role matrix and error/empty/loading behavior.
- Cross-tenant and cross-branch negative tests pass for every tenant/branch-owned collection and Socket.IO room.
- Payment, invoicing, GST, refunds/void policy, stock deductions and reports reconcile with documented rules.
- Subscription purchase/change/cancel/expiry behavior is end-to-end or explicitly removed from the launch offer.
- No production page presents fabricated operational figures as live data; placeholder controls are removed or complete.
- Provider tests use isolated sandbox accounts; webhook signatures, retries, duplicate delivery and outages are evidenced.
- Docker readiness, secure secrets, database backups/restore and CI release protections are exercised.
- Source baseline is committed and reviewable; generated reports/screenshots and secrets are properly excluded/versioned.

## Evidence links

- [Feature Inventory](FEATURE_INVENTORY.md)
- [Route Inventory](ROUTE_INVENTORY.md)
- [API Inventory](API_INVENTORY.md)
- [RBAC Matrix](RBAC_MATRIX.md)
- [Business Readiness Gaps](BUSINESS_READINESS_GAPS.md)
- [Existing Phase 8 audit tests](../../tests/ui-audit/phase8-ui.spec.ts)
- [Historical test coverage notes](../audit/TEST_COVERAGE.md)
