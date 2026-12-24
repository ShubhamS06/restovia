# Restrovia Marketing Landing Page Architecture

## Scope and reference

The public landing page follows the information flow of [BillBytes](https://billbytes.in/): product introduction, service workflow, capability overview, use cases, plans, device/integration details, FAQs, conversion action and footer. Restrovia keeps its own branding, content, application routes and implementation. It does not reuse BillBytes assets or source code.

## Application routing

The app is a React 19 + TypeScript Vite frontend inside the MERN monorepo. React Router and the existing authentication provider remain in place.

| Route | Purpose | Access |
| --- | --- | --- |
| `/` | Public marketing landing page | Public |
| `/login`, `/register` | Existing authentication flows | Public |
| `/app` | Existing owner overview/dashboard | Protected |
| `/pos`, `/orders`, `/waiter`, `/kitchen`, `/catalog`, `/tables`, `/inventory`, and other existing workspace paths | Existing restaurant modules | Protected |
| `/qr/:token` | Existing table QR ordering | Public, token-scoped |

`App.tsx` lazy-loads the marketing route. The dashboard remains at `/app`; all other protected module URLs and authorization guards remain unchanged.

## Marketing module

`apps/web/src/marketing/` contains:

- `landing-page.tsx`: page composition, navigation, content, footer and scoped stylesheet.
- `marketing-navbar.tsx`: sticky responsive navigation, product/solution menus, plan and resource anchors, login and trial actions.
- `hero-section.tsx`: cinematic headline, calls to action, local restaurant photography, POS screenshot and KOT/GST callouts.
- `marketing-content.tsx`: photo-led solutions, interactive POS/KDS/waiter/QR screens, bento features, five-step workflow, illustrative reporting preview, subscription catalog, integration notes, FAQ and final CTA.
- `marketing-footer.tsx`: product, use-case, workspace and help links with copyright and return-to-top action.
- `landing.css`: private `--mk-*` design tokens, section layouts, interaction states, responsive breakpoints and reduced-motion handling.
- `assets/`: optimized local WebP restaurant photography and captures of existing POS, kitchen, waiter and QR application screens. The hero image also lives at `public/marketing/hero-restaurant.webp` for preload and social metadata.

## Application details represented

The feature descriptions are based on current app modules and subscription catalog: POS and GST-aware invoicing; split payments; tables, waiter workflow, kitchen display/KOT routing and live order updates; public table QR ordering; inventory, recipes and stock ledger; customers and loyalty; staff, roles, attendance and shifts; branches; expenses and persisted reports; tenant theme settings; supported offline cash-order queue and sync; and provider-based Razorpay, WhatsApp and network ESC/POS integrations.

Integration/provider notes are described as configuration-dependent. Offline support is scoped to the implemented cash-order queue and sync. The overview analytics figures are not represented as live data. Subscription prices and limits currently mirror `apps/server/src/modules/subscriptions/catalog.ts`; keep the marketing cards synchronized when that server catalog changes.

## Theme boundary

The marketing module uses private `--mk-*` colors and its own typography declarations. It does not read or write tenant theme values. Existing tenant theme variables and controls remain intact for workspace routes.

## Navigation and destination behavior

- Product links point to existing protected POS, kitchen and workspace routes or scroll to the QR ordering feature.
- Features, solutions, pricing, workflow and FAQ links scroll to sections on `/`.
- Create workspace and trial actions use the existing `/register` flow; login actions use `/login`.
- The plan menu scrolls to the current plan catalog. It does not apply a plan selection directly.
- Mobile navigation uses a keyboard-focusable drawer; Escape closes open menus. Page anchors use native browser navigation.

## Visual assets and metadata

Restaurant photography and product previews are local WebP assets. `index.html` preloads the hero image and contains title, description, Open Graph and Twitter metadata; no canonical host is assumed because a production domain has not been supplied. The owner reporting panel is an explicitly illustrative layout because the available QA screenshots did not include an authenticated dashboard capture.

## Validation

The landing Playwright audit covers six viewport sizes, section presence, navigation menu interaction, plan anchor, signup/login routes, protected route redirects, screenshot output, local POS image loading, horizontal overflow and browser/API errors. See [LANDING_PAGE_TEST_REPORT.md](LANDING_PAGE_TEST_REPORT.md).
