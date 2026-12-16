# Functional audit

## Verified

- Frontend route loading and protected-route redirects.
- API liveness, API health, readiness and Socket.IO polling endpoint.
- Login and registration forms render with email/password/workspace inputs.
- Platform-admin route renders without being inside the authenticated workspace wrapper.

## Not verified

The demo account password was not present in the user-provided brief, environment example, or source configuration. No credentials were guessed, fetched from the database, or written into source. Authenticated navigation and data-changing workflows were therefore not exercised.

| Module | Status | Reason |
|---|---|---|
| Owner dashboard | NOT VERIFIED | Redirected to login |
| Super Admin | PARTIAL | Route loaded; secret-token list/status actions not tested |
| POS, waiter, kitchen | NOT VERIFIED | Auth required |
| Tables and reservations | NOT VERIFIED | Auth required |
| Products, categories, menus | NOT VERIFIED | Auth required |
| Orders, billing, payments/refunds | NOT VERIFIED | Auth required; no transaction attempted |
| Inventory and recipes | NOT VERIFIED | Auth required |
| Suppliers and purchase orders | NOT IMPLEMENTED / NOT FOUND | No user-facing route was found in current route map |
| Customers and loyalty | NOT VERIFIED | Auth required |
| Staff, attendance, shifts | NOT VERIFIED | Auth required |
| Expenses, reports, analytics | NOT VERIFIED | Auth required; operations route redirects |
| Branches, subscriptions | NOT VERIFIED | Auth required |
| Integrations and notifications | NOT VERIFIED | Auth required; live providers intentionally not contacted |
| Theme settings | NOT VERIFIED | Embedded under authenticated dashboard; tenant persistence not exercised |
| Profile and restaurant settings | NOT VERIFIED | Auth required; no standalone profile/notifications route found |

## API/browser issues observed

The multi-route unauthenticated sweep caused repeated `POST /api/v1/auth/refresh` responses with status 401, followed by 429 Too Many Requests. Browser console recorded matching errors. This may be amplified by React StrictMode in the development build and by repeatedly opening fresh app documents; it needs a focused reproduction after credentials are available. It is recorded as a functional risk, not diagnosed as a production-only defect.

No CRUD, persistence, order lifecycle, refund, inventory calculation, customer history, permissions, or data isolation claims can be made from this browser audit.
