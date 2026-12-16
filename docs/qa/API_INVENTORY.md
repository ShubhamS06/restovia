# Backend API Inventory

Base URL in the local environment is `http://localhost:4000`; versioned prefix is `/api/v1`. Frontend calls use `VITE_API_URL` or default `/api/v1`. Middleware below reflects route declarations; data ownership checks remain service-layer responsibilities. Zod validation is present on most mutations. Runtime results were not gathered for these business endpoints.

## Health and infrastructure

| Method | Path | Access | Consumer / model | Phase 10 result |
|---|---|---|---|---|
| GET | `/health` | Public | Process liveness | PASS, 200 |
| GET | `/api/v1/health` | Public | Versioned liveness | PASS, 200 |
| GET | `/ready` | Public | Mongo/Redis readiness | PASS, 200; both reported ready |
| GET | `/socket.io/` Engine.IO handshake | Socket handshake auth required for namespace | Realtime transport | NOT TESTED in this phase |
| GET | `/catalog/images/:tenantId/:generatedFileName` | Public static asset path | Serve uploaded product image from configured local image directory | NOT TESTED |

## Authentication and sessions — `/api/v1/auth`

Register, verification, resend, login, refresh and password recovery/reset endpoints are subject to one Express rate limiter configured at 20 requests per 15-minute window. Logout, logout-all, me and session-management routes are not attached to this limiter. The default store is process-local memory keyed by client IP; it is shared across limited auth endpoints in one process.

| Method | Path | Access | Function / models | Frontend |
|---|---|---|---|---|
| POST | `/auth/register` | Public + limiter | Creates User, Tenant, Owner/Manager Roles, main Branch, 14-day Subscription; verification mail/link | `/register` |
| POST | `/auth/verify-email` | Public + limiter | Consumes verification token; User | `/verify-email` |
| POST | `/auth/resend-verification` | Public + limiter | Generic response/resend verification link; User | `/resend-verification` |
| POST | `/auth/login` | Public + limiter | Validates credentials/verification, creates Session, returns JWT and refresh cookie | `/login` |
| POST | `/auth/refresh` | Refresh cookie + limiter | Rotates opaque token; refresh replay can revoke sessions; Session | AuthProvider/API client |
| POST | `/auth/forgot-password` | Public + limiter | Generic password reset request; User | `/forgot-password` |
| POST | `/auth/reset-password` | Public + limiter | Consumes reset token, updates password/revokes sessions; User/Session | `/reset-password` |
| POST | `/auth/logout` | Refresh cookie | Revokes current session/clears cookie; Session | Workspace shell |
| POST | `/auth/logout-all` | Authenticated | Revokes caller sessions; Session | API available; no clear prominent page action found |
| GET | `/auth/me` | Authenticated | Current identity/membership/role/branches; User/Tenant/Role/Branch | AuthProvider |
| GET | `/auth/sessions` | Authenticated | Active sessions; Session | No session-management page observed |
| DELETE | `/auth/sessions/:sessionId` | Authenticated | Revoke caller-owned session; Session | No session-management page observed |

## Workspace, branch and access APIs

| Method | Path | Access | Function / models | Frontend |
|---|---|---|---|---|
| GET | `/tenants/mine` | Authenticated | Caller memberships; User/Tenant | Auth context/workspace switch |
| GET | `/tenants/current` | Auth + `tenant.read` | Current workspace; Tenant | `/organization` |
| PATCH | `/tenants/current` | Auth + `tenant.update` | Update tenant name/time zone; Tenant | `/organization` |
| POST | `/tenants/:tenantId/switch` | Authenticated membership check | Switch session tenant and token; User/Session/Tenant | Workspace picker |
| GET | `/branches` | Auth + `branch.read` + active subscription | List authorized tenant/branch records; Branch | `/branches`, dependent screens |
| GET | `/branches/:branchId` | Auth + `branch.read` + subscription | Read tenant/authorized branch; Branch | API available; no distinct detail route |
| POST | `/branches` | Auth + `branch.create` + subscription | Create branch and enforce plan quota; Branch/SubscriptionPlan | `/branches` |
| PATCH | `/branches/:branchId` | Auth + `branch.update` + subscription | Update authorized branch; Branch | `/branches` |
| DELETE | `/branches/:branchId` | Auth + `branch.delete` + subscription | Archive branch; Branch | `/branches` |
| GET | `/users` | Auth + `user.read` | Tenant members; User/Role/Branch | `/team` |
| POST | `/users/invitations` | Auth + `user.invite` | Create invitation after authority/quota checks; Invitation/Role/Branch/User | `/team` |
| GET | `/users/invitations/:token` | Public one-time token | Safe invitation preview; Invitation/Role/Tenant | `/accept-invitation` |
| POST | `/users/invitations/accept` | Public one-time token | Accept/create membership/session; Invitation/User/Role/Branch | `/accept-invitation` |
| GET | `/rbac/permissions` | Auth + `role.read` | Global permission catalog; Permission | `/team` |
| GET | `/rbac/roles` | Auth + `role.read` | Tenant roles; Role | `/team` |
| POST | `/rbac/roles` | Auth + `role.create` | Create tenant custom role; Role | `/team` |
| PATCH | `/rbac/roles/:roleId` | Auth + `role.update` | Update custom role; Role | API exists; UI edit control absent |
| DELETE | `/rbac/roles/:roleId` | Auth + `role.delete` | Delete unused custom role; Role/User membership reference check | `/team` |

## Subscription and settings APIs

| Method | Path | Access | Function / models | Frontend |
|---|---|---|---|---|
| GET | `/subscriptions/plans` | Auth + `subscription.read` | Active plan catalog; SubscriptionPlan | `/subscription`; public page has separately maintained static cards |
| GET | `/subscriptions/current` | Auth + `subscription.read` | Current plan/limits/pending request; Subscription/SubscriptionPlan | `/subscription` |
| POST | `/subscriptions/change-plan` | Auth + `subscription.manage` | Free/trial plan update or paid change becomes pending; Subscription | `/subscription` |
| POST | `/subscriptions/cancel` | Auth + `subscription.manage` | Schedule end-of-period cancellation; Subscription | `/subscription` |
| GET | `/settings/theme` | Auth + `tenant.read` | Read tenant theme; ThemeConfiguration | Overview theme editor |
| PUT | `/settings/theme` | Auth + `tenant.update` | Validate/save tenant theme; ThemeConfiguration | Overview theme editor |
| GET | `/platform-admin/tenants` | Shared `x-platform-admin-token`, 10 req/min process-local limiter | Tenant listing/subscription summaries; Tenant/Subscription | `/platform-admin` |
| PATCH | `/platform-admin/tenants/:tenantId/status` | Shared token + same 10 req/min limiter | Activate/suspend/archive; Tenant/SecurityAudit | `/platform-admin` |

## Menu, product imagery and floor APIs

| Method | Path | Access | Function / models | Frontend |
|---|---|---|---|---|
| GET/POST | `/categories` | Auth + catalog.read/manage + subscription | List/create category; Category | `/catalog`, POS, QR |
| PATCH/DELETE | `/categories/:categoryId` | Auth + `catalog.manage` + subscription | Update/delete tenant category; Category/Product referential rules | PATCH API has no UI edit form |
| GET/POST | `/products` | Auth + catalog.read/manage + subscription | List/create tenant product; Product/Category | `/catalog`, POS, QR |
| PATCH/DELETE | `/products/:productId` | Auth + `catalog.manage` + subscription | Update/mark unavailable; Product | `/catalog` |
| POST | `/products/:productId/image` | Auth + `catalog.manage` + subscription; raw JPEG/PNG/WebP body ≤4 MB | Upload/replace product image; Product/local image store | `/catalog` |
| DELETE | `/products/:productId/image` | Auth + `catalog.manage` + subscription | Remove product image; Product/local image store | `/catalog` |
| GET/POST | `/menus` | Auth + catalog.read/manage + subscription | List/create branch/time-aware menu; Menu/Product/Branch | `/catalog`, POS |
| PATCH/DELETE | `/menus/:menuId` | Auth + `catalog.manage` + subscription | Update/delete menu; Menu | Delete UI exists; menu update UI absent |
| GET/POST | `/tables` | Auth + table.read/manage + subscription | List/create branch dining table; DiningTable/SubscriptionPlan | `/tables`, POS, waiter |
| PATCH/DELETE | `/tables/:tableId` | Auth + `table.manage` + subscription | Update/remove table; DiningTable | `/tables` |
| POST | `/tables/:tableId/qr-link` | Auth + `table.manage` + subscription | Rotate table QR token; DiningTable stores hash | `/tables` |
| GET/POST | `/reservations` | Auth + table.read/reserve + subscription | List/create overlapping-safe reservations; Reservation/DiningTable | `/waiter` |
| POST | `/reservations/:reservationId/seat` | Auth + `table.seat` + subscription | Seat reservation; Reservation/DiningTable | `/waiter` |
| POST | `/reservations/:reservationId/cancel` | Auth + `table.reserve` + subscription | Cancel reservation; Reservation/DiningTable/Order | `/waiter` |

## Orders, billing and kitchen APIs

| Method | Path | Access | Function / models | Frontend |
|---|---|---|---|---|
| GET/POST | `/orders` | Auth + order.read/create + active subscription | List/create order; validates tenant catalog/branch/menu, snapshots price/tax, idempotency ID; Order/OrderCounter/DiningTable/KitchenTicket | POS, waiter |
| GET | `/orders/:orderId` | Auth + `order.read` + subscription | Read scoped order; Order | POS/orders |
| PATCH | `/orders/:orderId` | Auth + `order.create` + subscription | Update open order; Order/KitchenTicket | POS; confirm whether UI uses edit-after-KOT safely |
| POST | `/orders/:orderId/cancel` | Auth + `order.manage` + subscription | Cancel open order/release table/cancel tickets; Order/DiningTable/KitchenTicket | POS/orders |
| POST | `/orders/:orderId/checkout` | Auth + `order.manage` + subscription | Verify exact tenders, finalize and issue invoice; Inventory/Loyalty effects; Order/Invoice/BranchStock/StockMovement/Customer | POS |
| GET | `/orders/:orderId/receipt` | Auth + `order.read` + subscription | Build ESC/POS receipt payload; Invoice/Order | POS/orders |
| GET | `/invoices` | Auth + `order.read` + subscription | Branch invoice list; Invoice | POS/orders |
| GET | `/invoices/:invoiceId` | Auth + `order.read` + subscription | Scoped invoice details; Invoice | Orders modal |
| GET/POST | `/kitchen/stations` | Auth + kitchen.read/manage + subscription | List/create station/category routes; KitchenStation/Category | `/kitchen` |
| PATCH | `/kitchen/stations/:stationId` | Auth + `kitchen.manage` + subscription | Update station; KitchenStation | API exists; UI has create only |
| GET | `/kitchen/tickets` | Auth + `kitchen.read` + subscription | Filter branch/station/status tickets; KitchenTicket/Order | `/kitchen` |
| PATCH | `/kitchen/tickets/:ticketId/status` | Auth + `kitchen.manage` + subscription | Advance ticket/status rollup; KitchenTicket/Order | `/kitchen` |
| GET | `/public/qr/:token` | Public opaque token + 30 req/min limiter | Sanitized menu/availability; DiningTable/Tenant/Branch/Menu/Category/Product | `/qr/:token` |
| POST | `/public/qr/:token/orders` | Public opaque token + 30 req/min limiter | Validated idempotent QR order; Order/KitchenTicket/DiningTable | `/qr/:token` |

No public QR payment/checkout endpoint was found. `createOrder` from the public QR service is distinct from protected order routes, so expired-subscription enforcement for QR orders must be specifically confirmed; the QR router itself does not mount `requireCurrentSubscription`.

## Inventory, CRM, staff and reporting APIs

All are authenticated, subscription-gated, tenant-owned; branch operations additionally require assigned/all-branch authorization where applicable.

| Method | Path | Permission | Models | Frontend |
|---|---|---|---|---|
| GET | `/inventory/items` | `inventory.read` | BranchStock, Ingredient | `/inventory` |
| GET | `/inventory/items/master` | `inventory.read` | Ingredient | `/inventory` |
| POST | `/inventory/items` | `inventory.manage` | Ingredient + optional BranchStock/StockMovement | `/inventory` |
| POST | `/inventory/items/:ingredientId/stock` | `inventory.manage` | BranchStock/StockMovement | `/inventory` |
| GET/POST | `/inventory/movements` | `inventory.read/manage` | StockMovement/BranchStock | `/inventory` |
| GET/PUT | `/inventory/recipes` | `inventory.read/manage` | Recipe/Product/Ingredient | `/inventory` |
| GET/POST | `/customers` | `customer.read/manage` | Customer | `/customers`, order checkout |
| PATCH | `/customers/:customerId` | `customer.manage` | Customer | API exists; customer edit UI absent |
| GET | `/customers/:customerId/loyalty` | `customer.read` | LoyaltyMovement/Customer | `/customers` |
| POST | `/customers/:customerId/loyalty/redeem` | `customer.manage` | LoyaltyMovement/Customer | `/customers` |
| GET/POST | `/staff` | `staff.read/manage` | Staff | `/staff` |
| PATCH | `/staff/:staffId` | `staff.manage` | Staff | `/staff` |
| GET/POST | `/shifts` | `staff.read/manage` | StaffShift/Staff | `/staff` |
| PATCH | `/shifts/:shiftId` | `staff.manage` | StaffShift | `/staff` |
| GET | `/attendance` | `staff.read` | Attendance/Staff | `/staff` |
| POST | `/attendance/clock-in` | `attendance.manage` | Attendance/Staff/Shift | `/staff` |
| POST | `/attendance/:attendanceId/clock-out` | `attendance.manage` | Attendance/Staff | `/staff` |
| GET/POST | `/expenses` | `expense.read/manage` | Expense | `/operations` |
| GET | `/reports/operations` | `report.read` | Invoice/Order/StockMovement/BranchStock/Attendance/Expense | `/operations`; owner Overview is not wired to this API |

## Payment, printer and messaging APIs

| Method | Path | Access | Function / models | Frontend |
|---|---|---|---|---|
| GET | `/integrations/adapters` | Auth + `integration.manage` | Report active provider modes/config availability | `/integrations` |
| POST | `/printers/invoices/:invoiceId/print` | Auth + `order.read` | Send invoice ESC/POS bytes to configured adapter; Invoice/Printer adapter | POS/orders |
| POST | `/payments/session` | Auth + `order.manage` | Create provider order attempt for restaurant order; PaymentAttempt/Order | POS/integrations |
| POST | `/payments/development/:attemptId/confirm` | Auth + `order.manage`; development adapter only; rejected in production | Simulate captured payment; PaymentAttempt | POS dev testing |
| POST | `/payments/razorpay/confirm` | Auth + `order.manage` | Verify Checkout signature and provider payment status; PaymentAttempt/Order | POS |
| POST | `/payments/razorpay/webhook` | Public webhook signature checked | Process signed provider events; PaymentAttempt/Order | Razorpay |
| POST | `/integrations/whatsapp/messages` | Auth + `integration.manage` | Send approved template, persist provider log; WhatsAppLog | `/integrations` |
| GET | `/integrations/whatsapp/webhook` | Public verification challenge | Meta webhook challenge | WhatsApp Cloud API |
| POST | `/integrations/whatsapp/webhook` | Public signed webhook | Verify/process Meta webhook; provider event | WhatsApp Cloud API |

## Persistence and authorization notes

Mongoose models and collections are itemized in [FEATURE_INVENTORY.md](FEATURE_INVENTORY.md). Most tenant-owned services derive `tenantId` from authenticated `request.auth`; branch services use `assertBranchAccess` and query the tenant and active branch. Owner role has `*` and `allBranches`; manager/custom roles have explicit grants. Public QR is token-scoped and must receive separate expired-subscription, token-rotation, request-replay and branch-isolation tests. Uploaded product image files are intentionally served as public static assets by the pre-router `/api/v1/catalog/images` mount; validate generated keys/path traversal and deployment storage behavior.

## API inventory limitations

No OpenAPI generator/spec was found. API documentation is manually maintained and already has drift: invitation preview is documented as a query parameter but implemented as `:token`; reservation `complete` appears in docs/service but not as a declared public route. Reconcile API docs against route declarations before launch. See the detailed product workflows in [docs/workflows.md](../workflows.md).
