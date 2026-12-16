# Restovia

Restovia is a multi-tenant restaurant operations SaaS foundation built with React, Express, MongoDB, and Redis. It includes account/session management, tenant-scoped access, catalog and menu management, waiter floor workflows, reservations, a kitchen display system with category-routed KOTs, branch inventory and recipes, customer loyalty, staff attendance and shifts, expenses, POS orders, GST billing, split tender recording, invoices, thermal receipt output, operational reporting, and branch-scoped Socket.IO updates.

## Requirements

- Node.js 20.19+ (Node 22 recommended) and npm 10+
- Docker Desktop for the local MongoDB and Redis services (or your own compatible services)

## Run locally

1. Copy `apps/server/.env.example` to `apps/server/.env`. The defaults point at local Compose services. If Redis is not running, remove/blank `REDIS_URL`; Phase 3 POS flows do not currently use Redis.
2. Start MongoDB and Redis: `docker compose up -d mongo redis`.
3. From the repository root, install dependencies: `npm install`.
4. Start the API in one terminal: `npm run dev:server`.
5. Start the web app in another terminal: `npm run dev:web`.
6. Open [http://localhost:5173](http://localhost:5173), register a workspace, then follow the verification link returned during local development. API health is at [http://localhost:4000/api/v1/health](http://localhost:4000/api/v1/health); dependency readiness is [http://localhost:4000/ready](http://localhost:4000/ready).

Without SMTP settings, development returns one-time verification, reset, and invitation links in the API response. Configure all of `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASSWORD` together to send mail. After registering, verify the account, sign in, edit the Main branch and set its state before opening GST orders. Never use the development JWT secret or development links in production.

To start the full container stack instead, run `docker compose up --build` and open [http://localhost:8080](http://localhost:8080). Stop it with `docker compose down`.

## Commands

- `npm run dev:web` / `npm run dev:server` — local development servers.
- `npm run build` — build web and API workspaces.
- `npm run lint` — lint the web workspace.
- `npm test` — server unit and MongoDB integration tests.
- To run the Phase 4 lifecycle test on Windows with local MongoDB, use `$env:TEST_MONGODB_URI='mongodb://127.0.0.1:27017/restovia_phase4_tests'; npm run test --workspace @restovia/server -- tests/phase4.integration.test.ts`. The suite covers reservation seating, waiter order creation, station routing, real-time socket events, KOT transitions, checkout/invoice generation, and table release. Tests drop only the isolated database named in that URI after completion.
- To run the Phase 5 lifecycle test on Windows with local MongoDB, use `$env:TEST_MONGODB_URI='mongodb://127.0.0.1:27017/restovia_phase5_tests'; npm run test --workspace @restovia/server -- tests/phase5.integration.test.ts`. It checks recipe deductions, duplicate checkout idempotency, insufficient-stock rejection, loyalty awards, shift conflicts, attendance, expenses, and report totals. Tests drop only the isolated database named in that URI after completion.
- To run the Phase 6 QR/payment lifecycle test, use `$env:TEST_MONGODB_URI='mongodb://127.0.0.1:27017/restovia_phase6_tests'; npm run test --workspace @restovia/server -- tests/phase3.integration.test.ts`. It includes QR menu privacy, idempotent public ordering and a simulated online payment. Provider adapter checks run without accounts or devices: `npm run test --workspace @restovia/server -- tests/phase6-adapters.test.ts`.

See [docs/architecture.md](docs/architecture.md), [docs/api-documentation.md](docs/api-documentation.md), [docs/database-schema.md](docs/database-schema.md), [Phase 6 integrations](docs/phase6-integrations.md), and [deployment](docs/deployment.md) documentation for implementation and API details. Product reference findings and limits are in [docs/reference-analysis.md](docs/reference-analysis.md). Phase progress is summarized in [FEATURE_STATUS.md](FEATURE_STATUS.md).

## Current product limits

The overview still includes illustrative analytics. Paid plan changes are pending until a payment provider confirms them. POS supports online payment through Razorpay Checkout when configured; offline checkout accepts cash or other tender and syncs through an idempotent IndexedDB queue after reconnect. WhatsApp Cloud API and network ESC/POS printing are optional server adapters. Development adapters simulate those services and must not be used in production. See [Phase 6 integrations](docs/phase6-integrations.md) for configuration and limitations.
