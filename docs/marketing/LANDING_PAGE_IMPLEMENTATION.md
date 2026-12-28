# Restrovia Premium Landing Page

## Delivered

The public `/` page now has a premium hospitality-led visual system using Restrovia forest green, champagne, warm ivory and mint. Marketing tokens and styles remain scoped under `.marketing-page`; authenticated screens, tenant themes, APIs and business workflows were not changed.

- Floating responsive navbar with existing product, solution, feature and pricing navigation, login and registration actions.
- Cinematic hero with locally stored restaurant photography, the requested headline and supporting copy, CTAs and a real POS screen preview.
- Six photo-led solution cards for restaurants, cafés, bakeries, cloud kitchens, quick-service restaurants and restaurant groups.
- Interactive product screen selector for POS, kitchen, waiter and QR ordering using existing local application screenshots.
- Asymmetric bento features, five-step restaurant workflow, and owner operations section.
- Reporting preview is clearly labelled illustrative. The audit screenshot set did not contain a signed-in owner dashboard capture, so the page does not present a login screen or invented report data as an actual dashboard screenshot.
- Monthly/yearly selector showing current plan prices and limits from the subscription catalog, followed by FAQ, CTA and footer.
- Page-scoped reduced-motion behavior, mobile/tablet layouts and local WebP image assets.
- Landing-page title, description and social metadata use Restrovia copy and the local hero image.
- A consistent plate-and-R monogram is shared by marketing, sign-in, workspace navigation, QR ordering and the SVG favicon.

## Pricing source

Prices and limits match `apps/server/src/modules/subscriptions/catalog.ts`: Solo Lite ₹499/month or ₹4,990/year, Starter ₹899/month or ₹8,990/year, Growth ₹1,499/month or ₹14,990/year, and Pro / Chain custom pricing. Each plan’s displayed branch, staff and table limits are from the same catalog. Plan buttons continue to use the existing `/register` flow and do not make a paid plan selection.

## Relevant files

- `apps/web/src/marketing/hero-section.tsx`
- `apps/web/src/marketing/marketing-content.tsx`
- `apps/web/src/marketing/marketing-navbar.tsx`
- `apps/web/src/marketing/marketing-footer.tsx`
- `apps/web/src/marketing/landing.css`
- `apps/web/src/components/brand-mark.tsx`
- `apps/web/src/features/qr/public-order-page.tsx`
- `apps/web/src/index.css` and `apps/web/public/favicon.svg`
- `apps/web/src/marketing/assets/` and `apps/web/public/marketing/hero-restaurant.webp`
- `apps/web/index.html`
- `tests/ui-audit/landing-stage1.spec.ts`
- `docs/marketing/screenshots/`

## Validation

See [LANDING_PAGE_TEST_REPORT.md](LANDING_PAGE_TEST_REPORT.md) for build and Playwright results, viewport coverage and before/after screenshots.
