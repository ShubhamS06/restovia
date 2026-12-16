# Improvement roadmap

## P1 — Before product sign-off

1. Provide a dedicated test tenant and authorized demo login using a secure local secret source. Rerun every protected route and realistic CRUD/order workflow without touching production data.
2. Investigate the 401 refresh burst and subsequent 429 rate limit under a single browser load; verify both development StrictMode and production behavior.
3. Increase application typography for 1920×1080 usability. Set body/control/secondary minimums and review POS density before rollout.

## P2 — Complete UX and workflow audit

1. Capture authenticated dashboard, POS, kitchen, tables, reports and forms at desktop/tablet/mobile breakpoints.
2. Test menus, filters, pagination, keyboard navigation, accessible names, focus visibility and contrast.
3. Verify offline sync, tenant isolation, subscription guards and audit events using isolated fixtures.
4. Add user-facing supplier/purchase-order/refund/notification/profile workflows if they remain in product scope.

## P3 — Performance and deployment readiness

1. Run Lighthouse and Web Vitals on representative authenticated pages.
2. Confirm the Google Fonts aborts are only navigation cancellation; self-host fonts if deterministic offline/production rendering is required.
3. Configure Redis locally if it is expected to be a required dependency and validate actual Redis readiness.

## Gate

No fixes were implemented during this audit-only pass. The issue register and this roadmap are ready for prioritization; authenticated claims remain provisional until the credential/access blocker is resolved.
