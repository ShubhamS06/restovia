# Phase 8 UI Enhancements

## Architecture reviewed

Restrovia is a TypeScript MERN monorepo with a Vite/React client in `apps/web` and an Express/Mongoose API in `apps/server`. Workspace pages use authenticated, tenant-scoped APIs; public QR ordering uses a table token and public menu/order endpoints. Catalog products are shared by POS, waiter, QR, kitchen and inventory flows. Existing order, tax, payment, KOT and stock services remain authoritative for calculations and state changes.

The workspace shell and `apps/web/src/index.css` already provide the dynamic tenant theme variables and dark theme. This enhancement keeps those tokens (`--primary`, `--surface`, `--canvas`, `--ink`, `--muted`, `--line`, `--sidebar`) and applies layout and component styling through them. It does not replace tenant branding or introduce a separate theme runtime.

## Product image system

- Product records now carry `imageUrl`, `imageStorageProvider`, `imageStorageKey` and `isBestseller` fields.
- Catalog APIs support tenant-scoped upload/replacement (`POST /api/v1/products/:productId/image`), removal (`DELETE` on the same route), and image delivery (`GET /api/v1/catalog/images/:key`). Existing product create/update APIs continue to accept hosted image URLs and bestseller status.
- Uploads accept PNG, JPEG and WebP with MIME and file-signature checks. The browser accepts images up to 12 MB, resizes to at most 1440 px and compresses to WebP (quality 0.82, max 4 MB); the API enforces its 4 MB storage limit. Upload, replacement, deletion and old-file cleanup are tenant-scoped.
- `IMAGE_STORAGE_PROVIDER=local|url` selects local file storage or URL-managed images. Local images are served from the API and persist in the production Docker named volume mounted at `/app/uploads`. URL mode lets the restaurant use externally hosted image URLs. A cloud object-store adapter is not part of this phase.
- `ProductImage` uses lazy loading, async decoding, fixed aspect ratios and category-specific inline SVG fallbacks so a missing network image does not leave a broken-image icon.

## Experience changes

- **Catalog:** upload, replace, remove and preview a compressed image; manage the hosted image URL; retain product/category/menu management.
- **POS:** food photos, descriptions, dietary and availability indicators, category navigation, search, dietary filtering, grid/list/compact views and quantity controls. The order and billing panel remains sticky on desktop and moves above the products on narrow screens. Existing GST, split payment, invoice, thermal print and order APIs remain in place.
- **QR ordering:** public mobile-first menu with product descriptions, bestseller labels, dietary labels, categories, search, a recommendation row, customisation dialog, sticky mobile cart and checkout. Existing QR token validation and server-side prices/tax remain authoritative.
- **Waiter:** visual table cards with available/reserved/occupied states, compact image-based dishes, quantities, cooking instructions and KOT submission. Existing reservation and real-time table/order updates remain connected.
- **Kitchen display:** clear queued/preparing/ready lanes, legible KOT ticket cards, status-colored actions, category chips, responsive lane scrolling and compact station routing. Workspace navigation now resets the page to its heading; repeated item/ticket notes are shown once.
- **Shared interface:** typography and controls have readable minimum sizes, consistent spacing and focusable targets. Existing theme variables are used for light/dark surfaces. Layouts reflow at desktop, tablet and mobile widths; loading, empty and error states are retained or added where each page loads data.

## Demo menu

`npm run seed:demo:phase8 --workspace @restovia/server` upserts 30 Indian dishes across seven categories for the fixed `Restovia Demo Restaurant` / `Main branch` demo tenant only. Records include Indian rupee prices, descriptions, dietary type, GST rate, availability, bestseller flags and hosted food images. The seed script checks the exact tenant and branch before writing; it only upserts the phase demo SKUs and updates the demo menu. It does not modify records in other restaurants. The 30-item menu was seeded and confirmed. The photo URLs were checked for successful HTTP responses; the shared category fallback remains available if a remote host is offline.

## Modified areas

| Area | Files / APIs |
| --- | --- |
| Catalog schema and services | `apps/server/src/modules/catalog/models.ts`, `validation.ts`, `service.ts`, `controller.ts`, `routes.ts` |
| Image runtime configuration | `apps/server/src/config/env.ts`, `apps/server/src/app.ts`, `apps/server/src/middleware/error-handler.ts`, `apps/server/Dockerfile`, `docker-compose.production.yml` |
| Catalog UI and images | `apps/web/src/features/catalog/catalog-page.tsx`, `product-image.tsx`, `product-image-upload.ts` |
| POS, waiter, kitchen and public QR | `apps/web/src/features/pos/pos-page.tsx`, `apps/web/src/features/waiter/waiter-page.tsx`, `apps/web/src/features/kitchen/kitchen-page.tsx`, `apps/web/src/features/qr/public-order-page.tsx`, `apps/server/src/modules/dining/qr.service.ts` |
| Shared visual system and route scroll behavior | `apps/web/src/index.css`, `apps/web/src/layouts/workspace-layout.tsx` |
| Demo data | `apps/server/scripts/seed-demo-phase8.ts`, `apps/server/package.json` |
| Regression coverage | `apps/server/tests/phase8-images.integration.test.ts`, `tests/ui-audit/phase8-ui.spec.ts`, `playwright.config.ts` |

## Screenshots

The supplied POS screenshot is retained as the before reference. The after captures are saved at desktop (1440 px), tablet (768 px) and mobile (390 px) sizes where applicable.

| Before | After: POS desktop | After: POS mobile |
| --- | --- | --- |
| ![Before POS](screenshots/phase8-before-pos.png) | ![POS desktop](screenshots/phase8-pos-desktop.png) | ![POS mobile](screenshots/phase8-pos-mobile.png) |

Additional evidence: [POS tablet](screenshots/phase8-pos-tablet.png), [QR desktop](screenshots/phase8-qr-desktop.png), [QR mobile](screenshots/phase8-qr-mobile.png), [QR mobile checkout](screenshots/phase8-qr-checkout-mobile.png), [waiter floor](screenshots/phase8-waiter-desktop.png), and [kitchen display](screenshots/phase8-kitchen-desktop.png).

## Known boundaries

- Local uploads require a writable persistent upload directory in deployments. The production compose file provides the named volume.
- Hosted product URLs depend on their remote host and internet access. Category fallbacks keep the menu usable when an image cannot load.
- This phase did not introduce product variants or new pricing rules; QR customisation instructions are carried through the existing order notes field.
