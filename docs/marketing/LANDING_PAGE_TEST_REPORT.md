# Restrovia Premium Landing Page Test Report

## Summary

The public landing page redesign builds successfully and the Playwright landing audit passes. The audit verifies public-page content, menu and tab interactions, billing interval changes, responsive widths, local image loading, and anonymous route behavior. It mocks only the anonymous refresh request and does not call payment or messaging providers.

## Coverage and result

| Check | Result |
| --- | --- |
| `npm run build --workspace @restovia/web` | Passed. Vite reports the existing main application chunk above 500 kB; landing assets are emitted separately. |
| `npx playwright test tests/ui-audit/landing-stage1.spec.ts --reporter=list` | Passed, 1 test. |
| Viewports: 1920×1080, 1440×900, 1024×900, 768×1024, 390×844 and 360×780 | Passed without horizontal overflow. |
| Product tabs, pricing toggle, navigation menus and mobile drawer | Passed. |
| Restrovia wordmark and SVG mark on landing and login screens | Passed. |
| Local image load and browser/API error checks | Passed. |
| Public registration route and anonymous redirects from `/app` and `/pos` | Passed. |

The app’s protected workflows were not modified or exercised with an authenticated session during this marketing-page audit. The reporting illustration is labelled as illustrative and does not display invented live figures.

## Screenshots

Before redesign:

- [Desktop, 1920 px](screenshots/before-landing-desktop.png)
- [Mobile, 390 px](screenshots/before-landing-mobile.png)

After redesign:

- [Desktop, 1920 px](screenshots/landing-logo-final-desktop.png)
- [Mobile, 390 px](screenshots/landing-logo-final-mobile.png)
- [Login screen logo](screenshots/brand-login-final.png)
