# Phase 6 integrations

## Customer QR ordering

Create or rotate a table link using `POST /api/v1/tables/:tableId/qr-link`. The returned URL contains a random token; the database stores only its SHA-256 hash. Rotation invalidates the old URL. The public menu and order endpoints are `GET /api/v1/public/qr/:token` and `POST /api/v1/public/qr/:token/orders`. Public orders are rate limited and use a required UUID `clientRequestId` to make retries idempotent. Menu responses include public catalog fields only.

## Offline POS

The web client caches the authenticated user profile and the branch/product/category/menu/table GET responses in IndexedDB. Pending orders use a tenant-scoped queue and a stable client request ID. When the browser reconnects, order creation and any saved cash/other payment are replayed. Server order creation is idempotent on that ID. Offline payments must equal the locally calculated total; card and UPI cannot be confirmed offline. A queued invoice is marked `PENDING-*` until the server syncs and assigns its official invoice number. The service worker caches the application shell, not API data. Offline access requires signing in once and loading the POS catalog while online on that browser/device.

## Provider configuration

`PAYMENT_ADAPTER=development|razorpay` selects simulated payments or Razorpay Orders/Checkout. Live mode requires `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`. The server validates the Checkout signature and queries the payment status before creating an invoice. Configure the Razorpay webhook to `POST /api/v1/payments/razorpay/webhook` and subscribe to captured/failed payment events.

`WHATSAPP_ADAPTER=development|cloud-api` selects simulated messages or WhatsApp Cloud API. Cloud mode requires access token, phone number ID, app secret, and verify token. The Graph API version is configurable with `WHATSAPP_API_VERSION`. Use the integration screen to submit an approved template name and recipient. The webhook route supports Meta challenge verification and HMAC signature validation.

`PRINTER_ADAPTER=development|escpos-network` selects an in-memory development spool or raw TCP ESC/POS output. Configure `PRINTER_HOST` and optionally `PRINTER_PORT` (default `9100`). The POS invoice can be sent to the configured adapter, downloaded as ESC/POS bytes, or browser printed.

Secrets belong in the server environment and must not be added to frontend variables. Development adapters report simulated results and production startup rejects development payment, messaging, or printer adapters.

## Reports

`GET /api/v1/reports/operations` returns daily India Standard Time sales, payment method mix, best sellers, and operational totals over an inclusive `from` and exclusive `to` range. Data is derived from persisted invoices, inventory movements, attendance, stock, and expenses.

## Verification

`apps/server/tests/phase6-adapters.test.ts` exercises development adapters directly and separately runs the Razorpay/WhatsApp live-adapter code against mocked HTTP responses and the network printer against an ephemeral local TCP server. No real provider account or printer is contacted by those tests. The QR ordering and development-payment lifecycle is covered in `apps/server/tests/phase3.integration.test.ts` and requires an isolated MongoDB test database.
