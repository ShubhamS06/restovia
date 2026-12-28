import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import OverviewPage from './OverviewPage';
import { AuthProvider } from './features/auth/auth-context';
import { ProtectedRoute } from './features/auth/protected-route';
import { AcceptInvitationPage, ForgotPasswordPage, LoginPage, RegisterPage, ResendVerificationPage, ResetPasswordPage, VerifyEmailPage } from './features/auth/auth-pages';
import { AccessPage } from './features/access/access-page';
import { BranchesPage } from './features/branches/branches-page';
import { SubscriptionPage } from './features/subscriptions/subscription-page';
import { TenantPage } from './features/tenants/tenant-page';
import { CatalogPage } from './features/catalog/catalog-page';
import { TablesPage } from './features/dining/tables-page';
import { PosPage } from './features/pos/pos-page';
import { OrdersPage } from './features/orders/orders-page';
import { WorkspaceLayout } from './layouts/workspace-layout';
import { InventoryPage } from './features/inventory/inventory-page';
import { CustomersPage } from './features/customers/customers-page';
import { StaffPage } from './features/staff/staff-page';
import { OperationsPage } from './features/reports/operations-page';
import { WaiterPage } from './features/waiter/waiter-page';
import { KitchenPage } from './features/kitchen/kitchen-page';
import { PublicOrderPage } from './features/qr/public-order-page';
import { IntegrationsPage } from './features/integrations/integrations-page';
import { PlatformAdminPage } from './features/admin/platform-admin-page';
import { ProfilePage } from './features/auth/profile-page';
import { ThemeProvider } from './themes/theme-provider';
const LandingPage = lazy(() => import('./marketing/landing-page').then((module) => ({ default: module.LandingPage })));

export default function App() {
  return <BrowserRouter><AuthProvider><ThemeProvider><Routes>
    <Route path="/" element={<Suspense fallback={<main className="marketing-page marketing-loading"/>}><LandingPage/></Suspense>}/>
    <Route path="/login" element={<LoginPage/>}/>
    <Route path="/register" element={<RegisterPage/>}/>
    <Route path="/verify-email" element={<VerifyEmailPage/>}/>
    <Route path="/resend-verification" element={<ResendVerificationPage/>}/>
    <Route path="/forgot-password" element={<ForgotPasswordPage/>}/>
    <Route path="/reset-password" element={<ResetPasswordPage/>}/>
    <Route path="/accept-invitation" element={<AcceptInvitationPage/>}/>
    <Route path="/qr/:token" element={<PublicOrderPage/>}/>
    <Route path="/platform-admin" element={<PlatformAdminPage/>}/>
    <Route element={<ProtectedRoute/>}>
      <Route element={<WorkspaceLayout/>}>
        <Route path="app" element={<OverviewPage/>}/>
        <Route path="branches" element={<BranchesPage/>}/>
        <Route path="team" element={<AccessPage/>}/>
        <Route path="organization" element={<TenantPage/>}/>
        <Route path="subscription" element={<SubscriptionPage/>}/>
        <Route path="profile" element={<ProfilePage/>}/>
        <Route path="catalog" element={<CatalogPage/>}/>
        <Route path="tables" element={<TablesPage/>}/>
        <Route path="pos" element={<PosPage/>}/>
        <Route path="orders" element={<OrdersPage/>}/>
        <Route path="waiter" element={<WaiterPage/>}/>
        <Route path="kitchen" element={<KitchenPage/>}/>
        <Route path="inventory" element={<InventoryPage/>}/>
        <Route path="customers" element={<CustomersPage/>}/>
        <Route path="staff" element={<StaffPage/>}/>
        <Route path="operations" element={<OperationsPage/>}/>
        <Route path="integrations" element={<IntegrationsPage/>}/>
      </Route>
    </Route>
    <Route path="*" element={<LoginPage/>}/>
  </Routes></ThemeProvider></AuthProvider></BrowserRouter>;
}
