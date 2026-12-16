# Roles, Permissions and Isolation Matrix

**Source of truth:** `apps/server/src/modules/rbac/permission.model.ts`, registration role setup in `auth.service.ts`, `authenticate` middleware, route-level `requirePermission`, and branch service guards. Menu visibility is a client convenience; server checks are authoritative. No role-based workflow was executed during Phase 10.

## Roles discovered

| Role | Scope | Effective grants | Assignment/management |
|---|---|---|---|
| Owner (built-in) | Tenant; `allBranches=true` | `*` wildcard, all catalogued permissions | Created at workspace registration; system role cannot be edited/deleted |
| Manager (built-in) | Tenant with assigned branch IDs; `allBranches=false` | Explicit 26 permission keys listed below | Created at registration; system role protected; permission list receives Phase 5 additions on bootstrap |
| Custom tenant roles | Tenant-defined, selected permissions and `allBranches` setting | Explicit permission strings, constrained to grants held by actor | Owner/custom authorized role may create/update/delete unused custom roles; UI exposes create/delete but not role update |
| Platform administrator | Platform-wide, separate from tenant membership | Shared `PLATFORM_ADMIN_TOKEN` header, not tenant RBAC | Token-gated tenant list and tenant status change only; no role identity, MFA or federated access |
| Waiter/cashier/cook/stock-manager | No named built-in role found | Must be created as custom role; route permission design can combine duties | Product should define least-privilege templates before onboarding |

## Built-in Manager permission set

`tenant.read`, `branch.read`, `branch.update`, `role.read`, `subscription.read`, `user.read`, `catalog.read`, `table.read`, `table.reserve`, `table.seat`, `order.read`, `order.create`, `order.manage`, `integration.manage`, `kitchen.read`, `kitchen.manage`, `inventory.read`, `inventory.manage`, `customer.read`, `customer.manage`, `staff.read`, `staff.manage`, `attendance.manage`, `expense.read`, `expense.manage`, `report.read`.

The Manager role does **not** receive `catalog.manage`, `table.manage`, `branch.create`, `branch.delete`, `subscription.manage`, `user.invite`, `user.manage`, or role create/update/delete. This may leave a manager able to operate inventory and staff but unable to maintain products, tables or team membership; confirm intended product policy.

## Permission catalog

| Resource | Permission keys |
|---|---|
| Tenant | `tenant.read`, `tenant.update` |
| Branch | `branch.read`, `branch.create`, `branch.update`, `branch.delete` |
| Role | `role.read`, `role.create`, `role.update`, `role.delete` |
| Subscription | `subscription.read`, `subscription.manage` |
| User | `user.read`, `user.invite`, `user.manage` |
| Catalog | `catalog.read`, `catalog.manage` |
| Table | `table.read`, `table.manage`, `table.reserve`, `table.seat` |
| Order | `order.read`, `order.create`, `order.manage` |
| Kitchen | `kitchen.read`, `kitchen.manage` |
| Inventory | `inventory.read`, `inventory.manage` |
| Customer | `customer.read`, `customer.manage` |
| Staff | `staff.read`, `staff.manage` |
| Attendance | `attendance.manage` |
| Expense | `expense.read`, `expense.manage` |
| Report | `report.read` |
| Integration | `integration.manage` |

## Route and action requirements

| Page/action family | Read permission | Mutation permission(s) | Additional controls |
|---|---|---|---|
| Overview | Authenticated | Theme write requires `tenant.update` | Overview has no API-side dashboard read permission because metrics are static |
| Organization / theme | `tenant.read` | `tenant.update` | Tenant scope from verified session |
| Branches | `branch.read` | `branch.create/update/delete` | Subscription and assigned-branch rules |
| Team & roles | `user.read`, `role.read` | `user.invite`; `role.create/update/delete` | Actor cannot delegate grants it does not hold; invitations bound to tenant/branch |
| Subscription | `subscription.read` | `subscription.manage` | Route authorization independent from checkout completeness |
| Menu & products | `catalog.read` | `catalog.manage` | Tenant scope; menu branch access; subscription gate |
| Tables/reservations | `table.read` | `table.manage`, `table.reserve`, `table.seat` | Branch access; table quota; subscription gate |
| POS/orders/invoices | `order.read` | `order.create`, `order.manage` | Branch access, active subscription, exact tender total |
| Waiter | Orders + table actions | `order.create`, `table.reserve/seat` as used | UI is visible by `order.create`, API still enforces table-specific permission |
| Kitchen | `kitchen.read` | `kitchen.manage` | Branch/channel scope; active subscription |
| Inventory | `inventory.read` | `inventory.manage` | Tenant and branch stock ownership |
| Customers/loyalty | `customer.read` | `customer.manage` | Tenant-wide profiles; avoid cross-branch exposure decision |
| Staff/shifts | `staff.read` | `staff.manage`, `attendance.manage` | Branch-scoped staff/shift/attendance |
| Expenses | `expense.read` | `expense.manage` | Branch scope |
| Operations reports | `report.read` | Expense write separately requires `expense.manage` | Branch/date selection must not leak other branches |
| Integrations | `integration.manage` | `integration.manage`; order provider payment also `order.manage` | Secrets remain server-side |
| Public QR | Opaque rotating token | Public order submit; no user permission | Rate limited; tenant/branch/table token checks and subscription behavior need specific testing |
| Platform admin | Separate shared header token | Same token for tenant status | Rate limiter, server secret, audit event; no tenant role |

## Tenant and branch isolation rules

1. Access JWT carries user/session/tenant identifiers, but middleware rechecks the session, active verified account, active membership, active tenant and role from MongoDB on each authenticated request.
2. Tenant ID must be taken from `request.auth`; user-supplied tenant IDs must not become query scope. Switching workspace checks membership and issues a new tenant-scoped access token/session context.
3. Membership branch IDs and role `allBranches` control branch access. `assertBranchAccess` validates object ID, requires assigned ID unless all-branch, then queries active branch with both `_id` and authenticated `tenantId`.
4. Tenant-scoped operational queries should include tenant ID and, where applicable, branch ID. Branches, dining tables, reservations, orders, invoices, kitchen stations/tickets, stock, staff, shifts, attendance and expenses are branch-scoped. Catalog, roles, settings, customers and subscription are tenant-scoped.
5. Owner all-branch requests still include tenant ID. Public QR uses a hashed, rotating opaque table token, resolves active table/branch/tenant and uses a constrained synthetic order context.
6. Socket.IO validates the access token/session/membership/role, joins only tenant+branch+channel rooms allowed by permissions, and periodically disconnects expired/revoked sessions.
7. Focused isolation test exists for `branchScope` and owner branch list query. `phase2.integration.test.ts` also has auth/tenant tests; the coverage breadth across all collections and socket rooms is not established by the narrow helper test and no suites were run in Phase 10.

## Highest-value RBAC negative tests

- Custom role with no permission cannot read/mutate endpoint through direct HTTP, even if it manually visits URL.
- `order.create` without `table.reserve` cannot reserve; `order.create` alone cannot advance kitchen ticket; `kitchen.read` alone cannot mutate status.
- User assigned Branch A cannot read or mutate Branch B object IDs, and gets the documented non-disclosing error.
- Tenant A owner cannot use Tenant B branch/product/order/invoice/customer/role/session IDs.
- Revoked membership, disabled/unverified user, suspended tenant, expired session and revoked session invalidate HTTP and Socket.IO immediately within defined TTL.
- Custom role cannot grant wildcard or permissions outside actor grants; system role edits/deletes fail.
- `user.manage` has no obvious current route consumer and member lifecycle endpoints are missing; clarify/remove the unused capability.
