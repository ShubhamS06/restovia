# API documentation

Base path: `/api/v1`. Success responses use `{ success, message, data }`; errors use `{ success: false, error: { code, message, requestId } }`. JSON request schemas are Zod-validated. Protected routes require `Authorization: Bearer <access-token>`. Refresh tokens are sent in the HttpOnly `restovia_refresh` cookie and are scoped to `/api/v1/auth`.

## Authentication

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public, rate-limited | Create user, workspace, main branch and trial; sends/returns verification link |
| POST | `/auth/verify-email` | Public, rate-limited | Consume one-time email token |
| POST | `/auth/resend-verification` | Public, rate-limited | Resend verification without account enumeration |
| POST | `/auth/login` | Public, rate-limited | Create session and set refresh cookie; requires verified email |
| POST | `/auth/refresh` | Refresh cookie, rate-limited | Rotate the opaque refresh token and issue a short-lived access token |
| POST | `/auth/logout` | Refresh cookie | Revoke the cookie session and clear cookie |
| POST | `/auth/logout-all` | Authenticated | Revoke all active sessions |
| POST | `/auth/forgot-password` | Public, rate-limited | Request one-time reset link without account enumeration |
| POST | `/auth/reset-password` | Public, rate-limited | Set password and revoke sessions |
| GET | `/auth/me` | Authenticated | Current user, workspace, role permissions and branches |
| GET | `/auth/sessions` | Authenticated | List active sessions |
| DELETE | `/auth/sessions/:sessionId` | Authenticated | Revoke one session belonging to the caller |

## Workspace and access management

- `GET /tenants/mine` — caller's active memberships.
- `GET /tenants/current`, `PATCH /tenants/current` — current workspace and profile settings.
- `POST /tenants/:tenantId/switch` — switch to a workspace in which the caller has active membership; returns a new access token.
- `GET|POST /branches`, `GET|PATCH|DELETE /branches/:branchId` — branch CRUD, scoped to authenticated tenant and assigned branches.
- `GET /rbac/permissions`; `GET|POST /rbac/roles`; `PATCH|DELETE /rbac/roles/:roleId` — catalog and tenant roles. System roles are protected; role grants cannot exceed the actor's grants.
- `GET /users`; `GET /users/invitations/preview?token=...`; `POST /users/invitations`; `POST /users/invitations/accept` — tenant staff and invitation flows.

## Catalog, floor, POS and billing

- `GET|POST /categories`, `PATCH|DELETE /categories/:categoryId` — tenant product categories.
- `GET|POST /products`, `PATCH|DELETE /products/:productId` — tenant catalog; delete marks a product unavailable so old order snapshots remain intact.
- `GET|POST /menus`, `PATCH|DELETE /menus/:menuId` — menu composition and optional branch availability. POS only offers active-menu items, and the API rejects items outside active menus.
- `GET|POST /tables`, `PATCH|DELETE /tables/:tableId` — branch-scoped floor plan. Table counts are plan-limited; open dine-in orders occupy a table and checkout/cancel releases it.
- `GET|POST /orders`, `GET|PATCH /orders/:orderId`, `POST /orders/:orderId/cancel` — branch-scoped POS tickets. Prices and taxes are recalculated from the server catalog.
- `POST /orders/:orderId/checkout` — accepts 1–10 tenders (`cash`, `card`, `upi`, `other`) whose paise sum must exactly match the due amount; issues a unique invoice once.
- `GET /invoices`, `GET /invoices/:invoiceId` — branch-scoped invoice history/details.
- `GET /orders/:orderId/receipt` — returns a base64 ESC/POS receipt payload. Browser invoice printing works with thermal paper; `ThermalPrinterAdapter` defines the device integration boundary.

Product prices are stored in paise exclusive of tax. GST is calculated server-side by line after proportionally allocating order discount. Intra-state supply splits tax between CGST/SGST; inter-state supply applies IGST. The invoice preserves seller and optional buyer details, line/rate snapshots, tax totals, and tender splits.

## Waiter, reservations, kitchen and realtime

- `GET|POST /reservations`; `POST /reservations/:reservationId/seat`, `/cancel`, `/complete` — branch/table scoped guest reservations, overlap prevention, seating and completion.
- `GET|POST /kitchen/stations`; `PATCH /kitchen/stations/:stationId` — configure active branch stations and their category routing.
- `GET /kitchen/tickets?branchId=...&status=...&stationId=...`; `PATCH /kitchen/tickets/:ticketId/status` — list KOTs and move tickets through queued → preparing → ready → served.
- `GET /waiter` and `/kitchen` are authenticated web views. Waiter floor actions create reservations and orders; the KDS can filter stations and advance tickets.
- Socket.IO uses the same origin/API host and authenticated access token. Clients connect with `auth: { token }`; the server authorizes tenant/branch/channel rooms and emits `orders:event`, `kitchen:event`, and `tables:event` updates. The Vite and Nginx configs proxy websocket upgrades.

Creating an order creates KOT snapshots routed by item category to an active station, falling back to the branch default station. Kitchen ticket progress rolls up to order `kitchenStatus`. Cancelling an open order cancels its active KOTs; checkout records the invoice and releases the table/reservation.

## Inventory, customers, staff, expenses and reports

- `GET /inventory/items?branchId=...` and `GET /inventory/items/master` — branch stock balances and workspace ingredient catalog.
- `POST /inventory/items` — create an ingredient with optional opening balance; `POST /inventory/items/:ingredientId/stock` — configure opening stock at another branch.
- `GET|POST /inventory/movements` — inspect or record purchase, return, waste and adjustment movements.
- `GET /inventory/recipes`; `PUT /inventory/recipes` — retrieve or upsert per-product ingredient quantities, using each ingredient's selected unit.
- Paid checkout consumes recipe ingredients, rejects shortages with `409 INSUFFICIENT_INVENTORY`, and writes idempotent order/ingredient sale entries.
- `GET|POST /customers`, `PATCH /customers/:customerId`, `GET /customers/:customerId/loyalty`, `POST /customers/:customerId/loyalty/redeem` — customer profiles and points. POS orders with a phone award one point per ₹100 paid, once per order.
- `GET|POST /staff`, `PATCH /staff/:staffId`; `GET|POST /shifts`, `PATCH /shifts/:shiftId`; `GET /attendance`, `POST /attendance/clock-in`, `POST /attendance/:attendanceId/clock-out` — branch staff, overlap-checked shifts and attendance.
- `GET|POST /expenses` — branch expenses stored in integer paise.
- `GET /reports/operations?branchId=...&from=ISO&to=ISO` — net sales before GST, gross collected, tax, discounts, order count/average ticket, recipe COGS, expenses, estimated labor, operating profit, stock valuation, low stock, usage and top items. Operating profit excludes GST collected. `from` is inclusive and `to` is exclusive.
- `POST /tables/:tableId/qr-link`; public `GET /public/qr/:token` and `POST /public/qr/:token/orders` — rotate a table QR credential, load its sanitized menu, and submit idempotent customer orders.
- `GET /integrations/adapters`; `POST /payments/session`; `POST /payments/development/:attemptId/confirm`; `POST /payments/razorpay/confirm`; provider webhook `POST /payments/razorpay/webhook` — provider-backed online payment with server verification.
- `POST /integrations/whatsapp/messages`; `GET|POST /integrations/whatsapp/webhook`; `POST /printers/invoices/:invoiceId/print` — provider template messaging and ESC/POS printer adapter.

Web views are `/inventory`, `/customers`, `/staff` and `/operations`; navigation follows the matching RBAC permissions.

## Subscriptions

- `GET /subscriptions/plans` — active plan catalog.
- `GET /subscriptions/current` — workspace subscription, limits and pending plan.
- `POST /subscriptions/change-plan` — immediate free/trial plan changes or record a paid change as pending checkout.
- `POST /subscriptions/cancel` — cancel at period end.

No payment confirmation endpoint exists until a payment provider is integrated. A pending paid plan does not change the current entitlement.

## Foundation

- `GET /health`, `GET /api/v1/health` — liveness.
- `GET /ready` — configured dependency readiness.

All tenant/branch ownership comes from the validated session and membership, never from a client-selected tenant ID. See [workflows](workflows.md) for detailed flow behavior.
