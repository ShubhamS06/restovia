# Product workflows

## Account and workspace bootstrap

Owner submits registration → API creates the account, tenant, owner/manager roles, main branch, and 14-day trial → API sends a verification link (or returns a development link if SMTP is not configured) → owner verifies email → login creates a session, short-lived access token, and HttpOnly refresh cookie. Password reset links are single-use and reset revokes active sessions.

## Refresh and workspace switching

Client sends the refresh cookie to `/auth/refresh` when the access token expires → API atomically consumes the stored token hash and issues a replacement cookie and access token. Reuse of a consumed refresh token revokes the user's active sessions. Workspace switching checks active membership server-side, updates the session's tenant context, and returns a newly signed access token.

## Tenant authorization

Authentication middleware validates the access JWT and backing active session, reloads the user's active membership for the session tenant, and loads its role permissions and branch assignments. Permission middleware gates protected routes. Tenant IDs come from this trusted context; branch queries also include assigned branch IDs unless the role grants all-branch access. Client-supplied IDs are only selectors, and update/delete queries include tenant scope.

## Staff invitation

Workspace owner/authorized manager selects a tenant role and branch assignments → API validates that the requested grants are within the inviter's authority and checks subscription staff limits → invitation token hash is stored and a link is sent/returned for development → invited person accepts with the one-time token, creating or joining a user membership → API issues the new session and cookie. Invitation preview exposes only safe workspace/role details.

## Subscription change

Registration starts the configured trial plan → API returns plan catalog and current limits → eligible free/trial changes update entitlement → paid changes are recorded as pending checkout and do not change entitlements until a payment provider confirms them. Cancellation is scheduled for the end of the current period.

## Menu to POS to GST invoice

Manager creates categories and tax-rated products → composes one or more menus and assigns them to branches → POS loads active products for the selected branch → staff builds a dine-in/takeaway order → API snapshots current product names/prices, allocates discount, and calculates line GST in paise → dine-in table is claimed atomically → cashier submits one or more exact-value tenders → API closes the order and stores an invoice with seller, tax, line, and tender snapshots → table is released → staff can print the invoice from the browser or download a device-ready ESC/POS receipt payload. Canceling an open order releases its table; a paid order cannot be edited or paid twice.

## Theme preview and save

Theme settings update local preview tokens immediately → authenticated owner submits validated theme configuration → server verifies tenant scope and persists it → clients refresh tenant theme. A browser preview alone is not proof that settings were saved.

## Order to kitchen to payment (planned)

An authorized waiter/cashier selects a branch and table/order type → server validates current menu and prices → order is created with a client idempotency key → KOT ticket and room event are emitted after persistence → kitchen advances item/ticket state → cashier requests a server-calculated bill → payment provider or cash record is verified → invoice and payment are persisted → inventory effects are recorded once against the order completion event.

## QR ordering (planned)

Customer scans a signed, revocable table token → public menu endpoint exposes active branch items → customer submits cart and unique submission key → API validates token, menu availability, quantities, and modifiers → pending order is persisted and announced to permitted staff rooms → payment remains pending until provider verification.

## Phase 2 owner overview

The owner screen demonstrates layout and theme behavior. Sales, orders, and menu rows are illustrative static presentation data, not live analytics.
