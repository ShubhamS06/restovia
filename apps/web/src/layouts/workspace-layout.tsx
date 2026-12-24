import { useLayoutEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Activity, Archive, Building2, ChefHat, CreditCard, FileBarChart2, GitBranch, Grid2X2, LogOut, MessageSquareText, Package, ShoppingBag, Store, UserRound, Users, Utensils } from 'lucide-react';
import { useAuth } from '@/features/auth/auth-context';
import { ApiError } from '@/services/api';
import { OfflineSyncStatus } from '@/features/pos/offline-sync-status';
import { BrandMark } from '@/components/brand-mark';
import { UserAvatar } from '@/components/user-avatar';

const navigation = [
  { to: '/app', label: 'Overview', permission: null, icon: Activity },
  { to: '/pos', label: 'POS terminal', permission: 'order.create', icon: CreditCard },
  { to: '/orders', label: 'Orders & invoices', permission: 'order.read', icon: ShoppingBag },
  { to: '/waiter', label: 'Waiter app', permission: 'order.create', icon: Utensils },
  { to: '/kitchen', label: 'Kitchen display', permission: 'kitchen.read', icon: ChefHat },
  { to: '/catalog', label: 'Menu & products', permission: 'catalog.read', icon: Store },
  { to: '/tables', label: 'Tables & QR', permission: 'table.read', icon: Grid2X2 },
  { to: '/inventory', label: 'Inventory', permission: 'inventory.read', icon: Archive },
  { to: '/customers', label: 'Customers & loyalty', permission: 'customer.read', icon: UserRound },
  { to: '/staff', label: 'Staff & shifts', permission: 'staff.read', icon: Users },
  { to: '/operations', label: 'Reports & expenses', permission: 'report.read', icon: FileBarChart2 },
  { to: '/integrations', label: 'Integrations', permission: 'integration.manage', icon: MessageSquareText },
  { to: '/branches', label: 'Branches', permission: 'branch.read', icon: GitBranch },
  { to: '/team', label: 'Team & access', permission: 'user.read', icon: Users },
  { to: '/organization', label: 'Organization', permission: 'tenant.read', icon: Building2 },
  { to: '/subscription', label: 'Subscription', permission: 'subscription.read', icon: Package },
];

export function WorkspaceLayout() {
  const { user, logout, switchWorkspace } = useAuth();
  const [error, setError] = useState('');
  const location = useLocation();
  useLayoutEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }, [location.pathname]);
  if (!user) return null;
  const links = navigation.filter((link) => !link.permission || user.permissions.includes('*') || user.permissions.includes(link.permission));
  const active = [...links].sort((a, b) => b.to.length - a.to.length).find((link) => location.pathname === link.to || location.pathname.startsWith(`${link.to}/`));
  const changeWorkspace = async (tenantId: string) => { setError(''); try { await switchWorkspace(tenantId); } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not switch workspace.'); } };
  return <div className="workspace-shell">
    <aside className="workspace-sidebar">
      <NavLink className="workspace-brand" to="/app"><span className="workspace-brand-mark"><BrandMark size={30}/></span><b>restro<span>via</span></b><small>BETA</small></NavLink>
      <div className="workspace-sidebar-caption">WORKSPACE</div>
      <nav className="workspace-side-links" aria-label="Workspace pages">{links.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'} title={label}><Icon size={17}/><span>{label}</span></NavLink>)}</nav>
      <div className="workspace-sidebar-bottom"><NavLink to="/profile" className="workspace-sidebar-user"><UserAvatar name={user.name} imageUrl={user.profileImageUrl} size="small"/><div><b>{user.name}</b><small>{user.email}</small></div></NavLink><button className="workspace-logout" onClick={() => void logout()}><LogOut size={15}/> Sign out</button></div>
    </aside>
    <div className="workspace-main">
      <header className="workspace-bar"><div className="workspace-breadcrumb"><span>Workspace</span><b>{active?.label ?? 'Workspace'}</b></div><div className="workspace-bar-right"><label className="workspace-picker"><span>Restaurant</span><select aria-label="Current restaurant workspace" value={user.currentTenant.id} onChange={(event) => void changeWorkspace(event.target.value)}>{user.memberships.filter((membership) => membership.tenant).map((membership) => <option key={membership.tenantId} value={membership.tenantId}>{membership.tenant!.name}</option>)}</select></label><NavLink to="/profile" className="workspace-profile-link" aria-label="Open my profile"><UserAvatar name={user.name} imageUrl={user.profileImageUrl} size="small"/><span>{user.name}</span></NavLink><button className="workspace-logout compact-logout" onClick={() => void logout()} aria-label="Sign out"><LogOut size={15}/></button></div></header>
      {error && <div className="workspace-alert">{error}</div>}<OfflineSyncStatus/>
      <div className="workspace-outlet"><Outlet/></div>
    </div>
  </div>;
}
