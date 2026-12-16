# Database schema plan

All tenant-owned records have required `tenantId`, created/updated timestamps, and appropriate soft-delete fields where recovery/audit matters. Branch-bound records add `branchId`. Avoid relying on populate chains for access control; scope in each repository query.

| Entity | Scope | Core references / indexes |
|---|---|---|
| Tenant | platform | unique slug, status |
| User | identity | normalized unique email; memberships scoped by tenant |
| Role / Permission | platform or tenant | unique role key and permission key |
| Branch | tenant | `{tenantId, code}` unique |
| Subscription / Plan | tenant / platform | `{tenantId, status}`, plan key unique |
| Category / Product / Menu | tenant and optional branch | tenant/branch, active/sort; SKU unique in tenant |
| Order / OrderItem | tenant + branch | idempotency key, `{tenantId, branchId, createdAt}`, status |
| Table / Reservation | tenant + branch | branch/label unique, branch/status, reservation time |
| Invoice / Payment / Refund | tenant + branch | invoice number unique per tenant/year; provider references unique |
| KitchenTicket | tenant + branch | branch/station/status/createdAt |
| InventoryItem / Recipe / StockMovement | tenant + branch | item SKU, branch/item/time, source idempotency key |
| Supplier / PurchaseOrder | tenant + branch | supplier name, PO number unique per tenant |
| Customer / LoyaltyTransaction | tenant | normalized phone/email, customer/time |
| Employee / Attendance / Shift | tenant + branch | employee code, employee/date, branch/date |
| Expense | tenant + branch | branch/category/date |
| ThemeConfiguration | tenant | unique tenantId |
| Invitation | tenant | unique token hash; expiry/status |
| Category / Product / Menu | tenant | tenant/name and tenant/SKU unique; menu branch/product references |
| DiningTable | tenant + branch | unique tenant/branch/name; occupied/reserved state |
| Order | tenant + branch | unique tenant/branch/order number; line price/tax snapshots |
| Invoice | tenant + branch | unique tenant/invoice number and tenant/order; seller, GST, payment snapshots |
| OrderCounter | tenant + branch | unique tenant/branch/business day |
| IntegrationConfiguration | tenant + optional branch | tenant/provider unique; encrypted credentials |
| Notification / AuditLog | tenant | tenant/time, actor/time, action |

Use MongoDB transactions for coupled financial and inventory writes when running on a replica set. Schema validators enforce business invariants in addition to request validation. Store money in paise or decimal-safe types, never binary floating point.

## Phase 2 models

- **User** stores normalized unique email, password hash, verification/reset token hashes and expiry, and membership subdocuments. Membership contains tenant, role, assigned branches, and status.
- **Session** stores user and current tenant, a unique refresh-token hash, expiry, revocation/replacement metadata, and request metadata. Raw refresh tokens are returned only as secure HttpOnly cookies.
- **Tenant** stores unique slug, owner, profile settings, currency/time zone, and active/suspended status.
- **Role** stores tenant-scoped key, permissions, branch-wide grant, and system-role protection. **Permission** is a seeded platform catalog.
- **Branch** has a compound unique tenant/code key and soft delete timestamp.
- **Plan** is a seeded platform catalog with limits/features. **Subscription** is unique per tenant and stores trial/current/pending plan, billing period, cancellation, and history.
- **Invitation** stores tenant, normalized email, role/branch assignments, hashed one-time token, expiry, and accepted/revoked status.

Authorization-critical filters include tenant IDs directly. Branch reads/writes include tenant ID and, unless all-branch access is explicitly granted by role, the membership's allowed branch IDs. The `tenant-isolation.test.ts` tests assert these filters directly; API integration coverage is in `phase2.integration.test.ts`.
