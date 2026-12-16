# Frontend Route Inventory

Routes are from `apps/web/src/App.tsx`; access describes the React route guard. API-level RBAC remains authoritative and is inventoried separately. Except `/` and API health probes, routes were not browsed with an authenticated user in this audit.

## Explicit routes

| URL | Page/component | Access | Main interactive controls / forms | Main API/data dependencies | Phase 10 result |
|---|---|---|---|---|---|
| `/` | Marketing LandingPage | Public | Product/Solutions/Pricing/Resources dropdowns, mobile drawer, anchors, CTA links, FAQ accordions | No business API; AuthProvider may refresh session | HTTP 200; rendered UI NOT TESTED |
| `/login` | LoginPage | Public | Login form: email, password, optional workspace slug; submit; register/forgot links | `POST /auth/login`; refresh/me | NOT TESTED |
| `/register` | RegisterPage | Public | Registration form: name/email/password/restaurant/workspace slug; submit | `POST /auth/register` | NOT TESTED |
| `/verify-email` | VerifyEmailPage | Public | URL token; auto-submit verification; login link | `POST /auth/verify-email` | NOT TESTED |
| `/resend-verification` | ResendVerificationPage | Public | Email form, submit, development verification URL | `POST /auth/resend-verification` | NOT TESTED |
| `/forgot-password` | ForgotPasswordPage | Public | Email form, submit, development reset URL | `POST /auth/forgot-password` | NOT TESTED |
| `/reset-password` | ResetPasswordPage | Public | URL token, new password form, submit | `POST /auth/reset-password` | NOT TESTED |
| `/accept-invitation` | AcceptInvitationPage | Public invite token | Invite details, invitee name/password form, accept | `GET /users/invitations/:token`, `POST /users/invitations/accept` | NOT TESTED |
| `/qr/:token` | PublicOrderPage | Public opaque table token | Menu/category controls, product detail/customize dialog, quantity/cart, customer name/phone/notes form, submit | `GET /public/qr/:token`, `POST /public/qr/:token/orders` | NOT TESTED |
| `/platform-admin` | PlatformAdminPage | Page public; API requires shared platform admin token | Password token form; Load workspaces; Activate/Suspend tenant buttons | `GET /platform-admin/tenants`, `PATCH /platform-admin/tenants/:id/status` | NOT TESTED |
| `/app` | OverviewPage | Protected; no sidebar permission key | Date-range placeholder; metric more; report; recent orders/view all; full menu; quick actions; theme mode/color/settings/reset; Help/Settings placeholders | Theme GET/PUT only; business metrics are local constants | NOT TESTED; multiple inert placeholder controls identified |
| `/pos` | PosPage | Protected `order.create` navigation; route shell itself uses general protected guard | Branch, category, search, dietary filter, card/list/compact switches; add/remove quantities; dine-in/takeaway; table/customer/phone/GSTIN/state; discount; clear; payment tender(s); online payment; print/receipt; offline sync status | Catalog, tables, orders, invoices/receipt, payment/printer, IndexedDB | NOT TESTED |
| `/orders` | OrdersPage | Protected `order.read` nav | Branch selector; orders/invoices tabs; refresh; cancel open order; invoice details modal; print/download receipt | Orders/invoices/receipt/printer | NOT TESTED |
| `/waiter` | WaiterPage | Protected `order.create` nav | Branch selector; table map/select; seat/cancel reservation; reservation form; item quantities; cooking notes; Send KOT | Tables/reservations/orders/products/KOT; Socket.IO | NOT TESTED |
| `/kitchen` | KitchenPage | Protected `kitchen.read` nav | Branch and station filters; refresh; station form/category checkboxes; ticket status actions | Kitchen station/ticket APIs; Socket.IO | NOT TESTED |
| `/catalog` | CatalogPage | Protected `catalog.read` nav | Product/menu tabs; category add/delete; product form; image upload/URL/preview/replace/remove; availability; menu form/time/branch/product selections/delete | Categories/products/menus/image API/branches | NOT TESTED |
| `/tables` | TablesPage | Protected `table.read` nav | Branch filter; create/edit/delete table; QR link create/rotate and QR display/download | Tables and QR link APIs; DiningTable | NOT TESTED |
| `/inventory` | InventoryPage | Protected `inventory.read` nav | Branch selector; ingredient create; stock create/configure; movements form; recipes form/product/ingredient/unit quantities | Inventory items/master, stock, movements, recipes APIs | NOT TESTED |
| `/customers` | CustomersPage | Protected `customer.read` nav | Customer add form; customer list/select; loyalty history; points redeem form | Customer, loyalty GET/redeem APIs | NOT TESTED |
| `/staff` | StaffPage | Protected `staff.read` nav | Branch selector; staff add/deactivate/reactivate; clock-in/out; shift schedule/status; attendance list | Staff/shifts/attendance APIs | NOT TESTED |
| `/operations` | OperationsPage | Protected `report.read` nav | Branch/date filters; expense add form; report sections/totals | Expenses and operations report API | NOT TESTED |
| `/integrations` | IntegrationsPage | Protected `integration.manage` nav | Provider status/adapters; WhatsApp template/recipient form; online payment actions | `/integrations/adapters`, payment and WhatsApp APIs | NOT TESTED; real services BLOCKED |
| `/branches` | BranchesPage | Protected `branch.read` nav | Create branch form; inline edit/save/cancel; archive confirm | Branch CRUD | NOT TESTED |
| `/team` | AccessPage | Protected `user.read` nav | Member list; role list/create with permission checkboxes; delete custom role; invite form with role/branch selectors | Users/invitations/RBAC/branches | NOT TESTED |
| `/organization` | TenantPage | Protected `tenant.read` nav | Tenant name/timezone form; immutable slug/currency | Tenant current GET/PATCH | NOT TESTED |
| `/subscription` | SubscriptionPage | Protected `subscription.read` nav | Plan cards/change request; cancel-at-period-end | Plans/current/change-plan/cancel | NOT TESTED; paid purchase BLOCKED/incomplete |
| `*` | LoginPage fallback | Public fallback | Displays login page for any unmatched URL; not an explicit 404 page | Auth refresh may run | NOT TESTED; unknown route behavior should be product decision |

## Shared shell and cross-route interactions

`WorkspaceLayout` renders permission-filtered sidebar links, active route label, workspace picker, user identity, desktop/mobile sign-out controls and offline-sync banner. Workspace switching posts to `/tenants/:tenantId/switch`; sign out posts to `/auth/logout`. Route change scrolls to page top. The active link on `/app` is represented by Overview. Page-route protection requires an authenticated profile; individual page/API access must also be checked for the current role.

## Route-to-menu authorization

| Route | Sidebar permission |
|---|---|
| `/app` | None in nav (general authenticated workspace) |
| `/pos`, `/waiter` | `order.create` |
| `/orders` | `order.read` |
| `/kitchen` | `kitchen.read` |
| `/catalog` | `catalog.read` |
| `/tables` | `table.read` |
| `/inventory` | `inventory.read` |
| `/customers` | `customer.read` |
| `/staff` | `staff.read` |
| `/operations` | `report.read` |
| `/integrations` | `integration.manage` |
| `/branches` | `branch.read` |
| `/team` | `user.read` |
| `/organization` | `tenant.read` |
| `/subscription` | `subscription.read` |

The route wrapper itself does not map each URL to a permission; sidebar visibility is not authorization. Direct route/API denial must be tested separately.
