# Phase 8 Regression Tests

## Results

| Check | Result | Evidence |
| --- | --- | --- |
| Web and API production build | Passed | `npm run build` |
| Existing server suite | Passed: 14 tests; 4 skipped | Full suite run against the isolated `restovia-phase8-qa` test database, one worker. Skipped tests follow existing suite skip conditions. |
| Product image API integration | Passed: 1 test | `tests/phase8-images.integration.test.ts`, isolated MongoDB test database. |
| Browser audit: POS, QR, waiter, images and breakpoints | Passed: 1 Playwright test | `tests/ui-audit/phase8-ui.spec.ts`, against the running local API and web client. |
| Kitchen display and KOT lifecycle | Passed | Browser audit advances a KOT from New KOT into Preparing and captures the responsive board. |
| POS viewport widths | Passed | 1440×900, 768×1024 and 390×844; no horizontal overflow. |
| QR viewport widths | Passed | Desktop and mobile; mobile has no horizontal overflow. |
| Browser network and console | Passed | No API responses >=400 and no non-image-host console/page errors during the audited flows. |
| Product images | Passed | Browser confirms image elements resolve to a loaded image or category fallback; demo image URLs were checked for HTTP success. |
| Lint | Completed with warnings | `npm run lint` exits successfully; it reports existing React hook/accessibility warnings in legacy screens. |

## Workflow coverage

The Playwright audit creates a uniquely named temporary restaurant and deletes its tenant data after the test. It does not use or mutate the demo restaurant or a real restaurant workspace.

1. Seed 30 temporary catalog products, a menu, dining tables, a recipe and stock.
2. Load POS and assert all 30 products render. Check desktop, tablet and mobile geometry.
3. Open a dine-in ticket and collect payment. Verify the invoice appears, the kitchen receives a ticket, and the recipe deducts 0.25 kg from 40 kg of stock (39.75 kg remains).
4. Load the QR menu, customise a dish with a mild-spice preference, submit a guest order and verify the kitchen ticket count increases.
5. Load the waiter floor and verify the table reflects the QR order. Confirm product images render or use a loaded fallback.
6. Load the kitchen board and advance the QR KOT into Preparing.
7. Capture the before/after evidence in `docs/audit/screenshots/`.

The focused image API test uploads and replaces an image, serves it, rejects cross-tenant upload and invalid image bytes, then removes the image and verifies the old URLs return 404.

## Commands

```powershell
npm run build
npm run lint
$env:TEST_MONGODB_URI='mongodb://127.0.0.1:27017/restovia-phase8-images-qa'
$env:PLATFORM_ADMIN_TOKEN='phase7-test-platform-admin-token-0123456789'
npm test --workspace @restovia/server -- --maxWorkers=1 --minWorkers=1 tests/phase8-images.integration.test.ts
npx playwright test tests/ui-audit/phase8-ui.spec.ts --workers=1
```

The full existing server suite also passed against the separate `restovia-phase8-qa` database. Test databases are isolated from the local demo database. The local browser audit needs the API on port 4000, the web app on port 5174, and the configured development MongoDB. Its fixture is removed after the test.

## Screenshot evidence

- Before: [POS reference](screenshots/phase8-before-pos.png)
- After: [POS desktop](screenshots/phase8-pos-desktop.png), [POS tablet](screenshots/phase8-pos-tablet.png), [POS mobile](screenshots/phase8-pos-mobile.png)
- After: [QR desktop](screenshots/phase8-qr-desktop.png), [QR mobile menu](screenshots/phase8-qr-mobile.png), [QR mobile checkout](screenshots/phase8-qr-checkout-mobile.png)
- After: [Waiter floor](screenshots/phase8-waiter-desktop.png)
- After: [Kitchen display](screenshots/phase8-kitchen-desktop.png)

## Notes

The server test output includes existing Mongoose `new` option deprecation warnings. The UI lint command has existing warnings not introduced by the Phase 8 flows. Neither changes the passing build or regression test result.
