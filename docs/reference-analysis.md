# Reference analysis

## Inspection scope and caveat

The prompt names `https://billbytes.in/`. Direct page inspection was unavailable in the browser tool. Public search surfaced and allowed inspection of `https://www.billbyte.co.in/`, which may be a related product surface, but the relationship between the two domains is unverified. This analysis distinguishes visible marketing claims from inaccessible authenticated product screens. No source code, brand assets, or proprietary imagery were copied.

## Page inventory

Publicly indexed BillByte page (`billbyte.co.in`):

1. Hero/value proposition and trial/contact calls to action.
2. Product feature overview.
3. Role-based product value sections.
4. Setup/how-it-works workflow.
5. Traditional POS comparison.
6. Pricing plans (Starter, Pro, Chain).
7. FAQ.
8. Contact CTA and footer with product, company, and legal links.
9. Login link to a separate application host.

The supplied brief additionally names authenticated POS, owner dashboard, waiter, kitchen, QR ordering, menu, inventory, billing, and reports. These were not inspectable through the public page, so they are treated as requested workflows, not verified reference screens.

## Component inventory

- Marketing: header/navigation, hero, feature cards, persona sections, workflow steps, comparison table, pricing cards, FAQ accordion, CTA, footer.
- Product concepts visible in the public copy: billing/KOT, table map, inventory alerts, online order intake, loyalty, analytics, role-specific access, multi-outlet controls.
- Restovia foundation: workspace switcher, collapsible sidebar, global search, branch selector, notification affordance, metric cards, revenue trend, order activity, best-seller list, quick actions, theme controls, responsive layout.

## Feature inventory

Public claims include fast billing and KOT, table maps with status, inventory deduction/alerts, supplier and expiry tracking, online orders from delivery platforms, customer loyalty, exportable reports, role-focused interfaces for owner/cashier/waiter/kitchen, and multi-outlet administration on higher plans. Specific integrations and operational guarantees require provider validation and are not inferred as working in Restovia.

The user-provided brief defines the target feature inventory in detail; see `FEATURE_STATUS.md` for implementation status.

## User roles

Public role sections name Owner, Cashier, Waiter, and Kitchen. The implementation brief expands these to Super Admin, Restaurant Owner, Branch Manager, Restaurant Admin, Cashier, Waiter, Chef, Kitchen Manager, Accountant, and Inventory Manager.

## Workflows

1. Sign up, configure restaurant and menu, begin using the system.
2. Cashier selects items/order type/table, sends KOT, collects cash/UPI/card, and prints or shares receipt.
3. Waiter selects table and items on a mobile/tablet, dispatches KOT, and tracks active order.
4. Kitchen receives live ticket and marks items ready.
5. Owner monitors sales, menu/staff/tables, inventory alerts, and exports reports.
6. Chain operator views outlet performance and manages a central menu.

These summarize public product copy and requested flows. Restovia has not implemented these transaction workflows yet.

## Design system observations

Public copy positions the product as straightforward, India-oriented restaurant software, prioritizing rapid setup, all-device access, and operational clarity. Full visual inspection was unavailable, so no precise reference color, typeface, spacing, or component measurement is claimed. Restovia establishes an original warm-neutral surface, dark ink, terracotta default accent, quiet borders, compact data layouts, and responsive navigation. Colors, radius, density, and mode are CSS-token driven.

## Navigation hierarchy

Requested product navigation is organized around: Overview; POS; Orders and KDS; Tables and reservations; Menu; Inventory and recipes; Customers and loyalty; Staff and shifts; Expenses; Reports; Branches; Integrations; Settings. Super Admin navigation is a distinct platform scope for tenant, subscription, plan, and platform configuration management. The current sidebar only lays groundwork for core workspace sections.
