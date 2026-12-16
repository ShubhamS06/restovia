# Progress

## Phase 1 — Foundation: complete

- Created npm workspaces for React web, Express API, and shared packages.
- Added Tailwind CSS v4, Shadcn configuration/utilities, and a dynamic CSS-variable theme token system.
- Added Docker Compose for MongoDB, Redis, API, and web, plus Nginx routing.
- Documented architecture and product reference analysis.

## Phase 2 — Identity and workspace foundations: implemented

- Added account registration, email verification, login, password reset, session listing/revocation, logout, and rotating opaque refresh tokens in HttpOnly cookies.
- Added tenant workspaces and switching, membership-backed authorization, branch CRUD and branch assignments.
- Added permission catalog, protected system roles, tenant custom roles, invitation and acceptance flows.
- Added plans, trial subscriptions, branch/staff limits, cancel/change foundations; paid upgrades remain pending until a provider confirms payment.
- Added React routes and forms for authentication, overview, branches, team/access, organization, and subscription management.
- Added request validation, API error envelopes, rate limits, and tenant/branch scope tests.

### Verification

- `npm run build`: passed for web and API.
- `npm run lint`: passed with React state-effect/export warnings (no lint errors).
- `npm test`: passed; tenant-scope unit tests pass. Mongo-backed integration tests skip when the MongoDB Memory Server runtime cannot start.
- MongoDB Memory Server could not launch in this Windows environment because its downloaded `mongod` binary exits with a missing Visual C++ runtime dependency. Integration tests remain in the suite and run automatically where the runtime is available.
- Docker Compose could not be executed here because Docker Desktop/CLI is unavailable in the environment.

## Next milestone

## Phase 3 — Catalog, POS, and billing: implemented

- Added tenant-scoped categories, products, and branch menus with validation and menu availability enforcement.
- Added branch-scoped dining tables with plan limits and occupancy transitions on open/cancelled/paid orders.
- Added POS order creation/edit/cancel, server price snapshots, paise-based discounts, GST calculations, and branch daily order numbering.
- Added exact split tenders, invoice number/seller/line/tax/tender snapshots, invoice listing, browser print, and ESC/POS thermal payload abstraction.
- Added catalog, floor management, POS, order history, and invoice pages connected to the API.
- Added Mongo integration tests for tenant isolation, menu constraints, intra/inter-state GST, split payments, invoices, thermal payload, and table release.

### Verification

- `npm run build --workspace @restovia/server`: passed.
- `npm run build --workspace @restovia/web`: passed.
- Integration tests: executed against a separate local MongoDB database (`restovia_phase3_tests`); all 3 Phase 3 scenarios passed. Run with `$env:TEST_MONGODB_URI='mongodb://127.0.0.1:27017/restovia_phase3_tests'; npm run test --workspace @restovia/server -- tests/phase3.integration.test.ts`.
- The test suite drops only the database named by `TEST_MONGODB_URI` when finished.

## Next milestone

Phase 4 can add kitchen tickets, realtime order updates, stock deduction, and payment gateway/webhook integrations.
