# Restrovia Landing Page Test Report

## Summary

The production build and Playwright landing-page audit passed after the complete page and footer were added. The test mocks only the anonymous session refresh, uses no customer data, and does not call real payment or messaging services.

## Coverage

- Public root route and hero content.
- Workflow, detailed feature catalogue, plan section and footer presence.
- Product, solutions, pricing and resource menu interactions; Escape dismissal; plan anchor navigation.
- Registration and login navigation; protected `/app` and `/pos` redirects while anonymous.
- Responsive layout without horizontal overflow at 1920×1080, 1440×900, 1024×900, 768×1024, 390×844 and 360×780.
- Mobile drawer and section anchor navigation.
- POS screenshot local asset loading and no unexpected browser or API errors.
- Updated full-page desktop and mobile screenshot captures.

## Results

| Check | Result |
| --- | --- |
| `npm run build` | Passed (web and server TypeScript builds; no large-chunk advisory) |
| `npx playwright test tests/ui-audit/landing-stage1.spec.ts --workers=1` | Passed, 1 test |
| Desktop and mobile screenshots | Captured and visually reviewed |

The screenshot test route mocks only the anonymous refresh response. Protected feature pages are not signed into or exercised by this marketing-page test. The Phase 8 POS/QR/waiter/kitchen regression suite was not rerun during this landing-page content update.

## Screenshots

- [Desktop, 1920 px](screenshots/landing-desktop.png)
- [Mobile, 390 px](screenshots/landing-mobile.png)
