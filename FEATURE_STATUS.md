# Feature status

| Area | Status | Notes |
|---|---|---|
| Phase 1 foundation | Done | TypeScript MERN workspaces, dynamic token styling, Docker Compose, architecture docs |
| Authentication and tenant security | Done | Verification, refresh rotation/replay revocation, sessions, tenant/branch scoped RBAC |
| Catalog, dining and POS | Done | Products, menus, tables, order lifecycle, GST, split billing and invoices |
| Real-time waiter/kitchen | Done | Table workflow, KOT routing, Socket.IO tenant/branch channels |
| Inventory and operations | Done | Recipes, stock ledger/deductions, CRM/loyalty, staff/attendance, shifts, expenses and reporting |
| QR ordering and offline POS | Done | Rotating table QR tokens, idempotent public orders, IndexedDB offline cash queue/sync |
| Integrations | Done | Razorpay, WhatsApp Cloud API and ESC/POS network provider boundaries; development and isolated live-adapter tests |
| Subscription enforcement | Done | Expired/inactive subscriptions block operational APIs; trial/active/cancelled-period states checked; branch/table quotas enforced |
| Theme customization | Done | Server tenant-scoped theme persistence plus browser local preference fallback |
| Super Admin | Foundation complete | Token-guarded, rate-limited tenant listing and suspend/activate APIs plus `/platform-admin` console; platform admin uses a shared secret, not federated identity/MFA |
| Security | Improved | Production secret/origin requirements, security headers, guarded admin, validated theme schemas; external security review still advised before launch |
| Security audit log | Done | Tenant suspension/reactivation changes are persisted with target, status, IP and actor label |
| Tests | Done | Unit/provider and MongoDB-backed lifecycle/isolation suites; CI runs build, lint and tests |
| Docker and CI | Done | Development Compose, production Compose using external managed MongoDB, non-root API, GitHub Actions workflow |
| Responsive UI verification | Done | Playwright layout checks at 1440×900, 768×1024 and 390×844 for POS and kitchen; QR mobile and waiter desktop audited |
| Deployment documentation | Done | Production environment, deployment, backup and operations requirements documented |
| Phase 8 visual enhancement | Done | Product image upload/URL support, POS/QR/waiter redesign, demo menu with 30 dishes, image fallbacks and audit reports |
| Overview analytics | In progress | Overview still contains illustrative sample figures; operational report page uses persisted business data |
