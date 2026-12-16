# Architecture

## Monorepo boundaries

- `apps/web`: React client, route/layout composition, feature pages, API client, theme provider.
- `apps/server`: versioned REST API, auth/context middleware, tenant/branch modules, and MongoDB models.
- `apps/customer-ordering`: isolated public QR ordering client with narrowly scoped table/order tokens.
- `packages/shared-types`: public request/response and domain contracts.
- `packages/validation`: shared Zod schemas where server/client reuse is safe.
- `packages/shared-utils`: pure helpers such as money and date formatting.

## Backend request path

HTTP request → security middleware → authentication → tenant membership and branch scope → permission check → Zod validation → controller → service (business rules/transaction) → tenant-filtered persistence → standard response. Controllers remain transport adapters; business rules belong in services. Services receive trusted tenant and branch context created by middleware.

## Tenant and branch boundaries

Every tenant-owned document carries `tenantId`; branch-scoped records also carry `branchId`. Repository methods require context and include it in every read/update/delete filter. Client-provided IDs are selectors only and must be checked against authenticated membership. Compound indexes begin with tenant and branch keys. Cross-tenant super-admin behavior is explicit and audited.

## Realtime

After authentication and context resolution, sockets join server-derived tenant, permitted branch, and RBAC-authorized channel rooms (`orders`, `kitchen`, `tables`). Access tokens and active sessions are checked at handshake and periodically. Events contain minimal identifiers and state changes. Public QR sessions use constrained room capabilities, not staff rooms. The waiter and kitchen clients reload their branch-scoped views after relevant events.

## Financial and stock integrity

Represent currency in integer paise or Decimal128 at persistence boundaries. Calculate totals in shared server-side billing services. Persist idempotency keys for payment/order requests and stock-deduction source events. Use MongoDB transactions for order/payment/inventory changes where deployment supports replica sets; otherwise require an explicit compensating workflow.

Phase 5 stock is stored per ingredient and branch using the ingredient's selected unit. Recipes define usage per sold product unit. On successful checkout, the server preflights recipe quantities, conditionally decrements balances, and writes sale movements keyed by order and ingredient. Insufficient stock rejects checkout and compensates the invoice/order payment claim. Repeated checkout returns the existing invoice without a second deduction. Customers earn one point per ₹100 paid; order-linked loyalty entries prevent duplicate awards.

Operational reports use invoice issue time for net revenue (taxable subtotal less discounts), gross amount collected, tax, discounts and item sales; stock sale movements for recipe COGS; expense timestamps for costs; attendance intervals and staff hourly rates for labor; and current branch balances times unit cost for inventory value. Operating profit uses net revenue, COGS, expenses and estimated labor; it excludes GST collected. Report ranges include `from` and exclude `to`.

## Theme management

Components consume semantic CSS variables that map to Tailwind v4 and Shadcn semantic utilities. The client ThemeProvider supports light/dark/system palettes, brand and semantic colors, typography, radius, density, sidebar, and button styles. A tenant-unique Mongoose theme model is present. Theme settings currently remain preview-only; authenticated persistence endpoints are still pending.

## Initial dependency direction

Shared contracts/utilities have no application imports. Web and server may import shared packages. Shared packages do not import apps. Infrastructure config is environment-driven and secrets stay server-side. The API uses short-lived signed access tokens and opaque refresh tokens stored only as hashes. Refresh rotation consumes each token once; replay of a consumed token revokes active sessions for that user.
