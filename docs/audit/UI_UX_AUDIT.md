# UI/UX audit

**Scope verified:** unauthenticated login/register surfaces and responsive login layout. Workspace pages require credentials and are not visually certified.

## Findings

### UI-001 — Typography is too small on 1920×1080

- **Severity/Priority:** P2 / P1
- **Evidence:** [login screenshot](screenshots/login-1920x1080.png). At native 1920×1080, the centered card is roughly 430px wide and labels, helper copy, links, and button text appear tiny compared with the screen. CSS also uses 8–12px text across nav, management forms, POS/payment controls and report labels (see `apps/web/src/index.css`). The CSS root body size is 16px, but that default does not prevent component-level 8–12px overrides.
- **Expected:** comfortable readable text at the user’s native desktop resolution without browser zoom.
- **Actual:** many controls are styled below 12px and the login form is visually underscaled in a 1920×1080 viewport.
- **Recommendation:** establish responsive type tokens with a readable minimum (for example 14px control/body text and 12px secondary text), scale headings and form width at wide viewports, then review every authenticated page at 100% zoom.

### UI-002 — Desktop login page has excessive unused space

- **Severity/Priority:** P3 / P2
- **Evidence:** [1920×1080 screenshot](screenshots/login-1920x1080.png).
- **Actual:** the small form is centered in a mostly empty canvas. The structure is not broken, but the composition makes the controls harder to scan.
- **Recommendation:** increase card width/padding modestly and use a responsive max-width and typography scale; avoid stretching the form across the screen.

### UI-003 — Responsive checks cover only unauthenticated screens

- **Severity/Priority:** P2 / P2
- **Evidence:** viewport screenshots in `screenshots/`.
- **Actual:** login has no horizontal overflow at 1920×1080, 1440×900, 1366×768, 768×1024, and 390×844. POS tables, dialogs, workspace sidebar, data grids, and kitchen cards were not accessible without login.
- **Recommendation:** rerun viewport checks with an authorized demo account before signing off on the full application.

## Component observations

Buttons and inputs on login rendered and accepted layout; their behavior was not submitted. No inaccessible focus sequence or keyboard trap was tested because no credentials were available. Contrast ratios, screen-reader semantics, menus/dropdowns, theme consistency, and chart legibility remain NOT VERIFIED.
