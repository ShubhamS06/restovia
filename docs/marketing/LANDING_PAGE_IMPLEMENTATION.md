# Restrovia Landing Page Implementation

## Delivered

The public home page now presents the complete Restrovia product story using the section flow of the BillBytes reference and Restrovia's own visual system and copy.

- Sticky responsive header with Product, Solutions, Features, Pricing and Resources navigation, plus login and free-trial actions.
- Restaurant-focused hero with POS screenshot, food photography, kitchen-ticket callout and GST invoice callout.
- Three-step order-to-kitchen-to-bill workflow.
- Detailed capabilities for POS/GST billing, kitchen/KOT routing, QR orders, inventory/recipes, customers/loyalty, staff/roles/shifts, branches, reports/expenses, offline POS and provider integrations.
- Product access links for the existing POS, kitchen and waiter screens.
- Restaurant, café/bakery, cloud-kitchen and multi-branch use cases.
- Operations preview, catalog-based plans and limits, supported device/integration notes, trust details, eight FAQs, final trial CTA and complete footer.
- Search/social metadata describing the actual product capabilities.
- Existing `/login`, `/register`, protected workspace and QR routes remain connected to the existing application flows.

## Pricing source

The page displays current INR prices and limits from `apps/server/src/modules/subscriptions/catalog.ts`: Solo Lite ₹499/month, Starter ₹899/month, Growth ₹1,499/month and Pro / Chain with custom price; annual catalog values are shown alongside. New workspaces begin with the 14-day Solo Lite trial. The plan buttons lead to signup and do not select a paid plan. Keep these cards aligned with the backend catalog if pricing changes.

Provider integrations and printing require compatible setup and credentials. Offline support is described only for the implemented local cash-order queue/sync path. Reporting preview values are illustrative and labeled as such.

## Added files

- `apps/web/src/marketing/marketing-content.tsx`
- `apps/web/src/marketing/marketing-footer.tsx`

## Updated files

- `apps/web/src/marketing/landing-page.tsx`: includes complete product story and footer.
- `apps/web/src/marketing/marketing-navbar.tsx`: section links for workflow, plans and FAQ.
- `apps/web/src/marketing/hero-section.tsx`: demo CTA points to the product workflow preview.
- `apps/web/src/marketing/landing.css`: section, pricing, FAQ, CTA and footer layouts with tablet/mobile behavior.
- `apps/web/index.html`: expanded product metadata.
- `tests/ui-audit/landing-stage1.spec.ts`: checks content, footer, plan anchor and updated feature navigation.
- `docs/marketing/LANDING_PAGE_ARCHITECTURE.md`, `LANDING_PAGE_IMPLEMENTATION.md` and `LANDING_PAGE_TEST_REPORT.md`.

## Screenshots

- [Desktop landing page](screenshots/landing-desktop.png)
- [Mobile landing page](screenshots/landing-mobile.png)
