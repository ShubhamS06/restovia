import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowDownRight, ArrowUpRight, ChevronRight, CircleAlert, LifeBuoy, RefreshCw, Settings2, ShoppingBasket, Utensils, Users } from 'lucide-react';
import { apiGet, ApiError } from './services/api';
import { useAuth } from './features/auth/auth-context';

type Branch = { _id: string; name: string };
type Order = { _id: string; orderNumber: string; createdAt: string; status: string; orderType: string; totalPaise: number; items: Array<{ name: string; quantity: number }> };
type DiningTable = { _id: string; active: boolean; state: string };
type DailySale = { date: string; orders: number; revenuePaise: number };
type Report = { orderCount: number; revenuePaise: number; grossCollectedPaise: number; averageOrderPaise: number; topItems: Array<{ name: string; quantity: number; revenuePaise: number }>; analytics: { salesByDay: DailySale[] } };
const money = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const dayKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
function reportRange(days: number, offset = 0) {
  const today = new Date();
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1 - offset * days);
  const start = new Date(end); start.setDate(start.getDate() - days);
  return { from: start.toISOString(), to: end.toISOString() };
}
function blankDays(report: Report | null, days: number): DailySale[] {
  const data = new Map((report?.analytics.salesByDay ?? []).map((item) => [item.date, item]));
  const start = new Date(reportRange(days).from);
  return Array.from({ length: days }, (_, index) => { const date = new Date(start); date.setDate(date.getDate() + index); const key = dayKey(date); return data.get(key) ?? { date: key, orders: 0, revenuePaise: 0 }; });
}
const change = (current: number, previous: number) => previous > 0 ? Math.round((current - previous) / previous * 1000) / 10 : null;

export function LiveDashboard({ themeSettings }: { themeSettings: ReactNode }) {
  const { user } = useAuth();
  const [days, setDays] = useState(7);
  const [branchId, setBranchId] = useState('all');
  const [branches, setBranches] = useState<Branch[]>([]);
  const [report, setReport] = useState<Report | null>(null);
  const [previous, setPrevious] = useState<Report | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    apiGet<Branch[]>('/branches').then((items) => { if (!active) return; setBranches(items); if (user?.branchIds.length && !user.allBranches) setBranchId(user.branchIds[0]!); }).catch(() => { if (active) setNotice('Showing data from branches available to your role.'); });
    return () => { active = false; };
  }, [user?.allBranches, user?.branchIds]);

  const load = useCallback(async (background = false) => {
    if (background) setRefreshing(true); else setLoading(true);
    setError('');
    const branchQuery = branchId === 'all' ? '' : `&branchId=${encodeURIComponent(branchId)}`;
    const reportPath = (range: { from: string; to: string }) => `/reports/operations?from=${encodeURIComponent(range.from)}&to=${encodeURIComponent(range.to)}${branchQuery}`;
    const [current, prior, recent, dining] = await Promise.allSettled([
      apiGet<Report>(reportPath(reportRange(days))), apiGet<Report>(reportPath(reportRange(days, 1))),
      apiGet<Order[]>(`/orders${branchId === 'all' ? '' : `?branchId=${encodeURIComponent(branchId)}`}`),
      apiGet<DiningTable[]>(`/tables${branchId === 'all' ? '' : `?branchId=${encodeURIComponent(branchId)}`}`),
    ]);
    if (current.status === 'fulfilled') setReport(current.value); else setError(current.reason instanceof ApiError ? current.reason.message : 'Could not load live dashboard data.');
    if (prior.status === 'fulfilled') setPrevious(prior.value);
    if (recent.status === 'fulfilled') setOrders(recent.value); else setNotice('Recent orders are unavailable for this role.');
    if (dining.status === 'fulfilled') setTables(dining.value); else setNotice('Table occupancy is unavailable for this role.');
    setLoading(false); setRefreshing(false);
  }, [branchId, days]);

  useEffect(() => { void load(); const timer = window.setInterval(() => void load(true), 60_000); return () => window.clearInterval(timer); }, [load]);
  const daily = useMemo(() => blankDays(report, days), [report, days]);
  const maxSales = Math.max(1, ...daily.map((item) => item.revenuePaise));
  const chartPath = daily.map((item, index) => `${index ? 'L' : 'M'} ${(index / Math.max(1, daily.length - 1) * 680).toFixed(1)} ${(158 - item.revenuePaise / maxSales * 142).toFixed(1)}`).join(' ');
  const areaPath = `${chartPath} L 680 170 L 0 170 Z`;
  const occupied = tables.filter((table) => table.active && table.state === 'occupied').length;
  const activeTables = tables.filter((table) => table.active).length;
  const salesChange = change(report?.grossCollectedPaise ?? 0, previous?.grossCollectedPaise ?? 0);
  const orderChange = change(report?.orderCount ?? 0, previous?.orderCount ?? 0);
  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening';
  const dateLabel = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()).toUpperCase();
  const delta = (amount: number | null) => amount === null ? '—' : <>{amount < 0 ? <ArrowDownRight size={13}/> : <ArrowUpRight size={13}/>} {amount > 0 ? '+' : ''}{amount}%</>;
  return <main className="overview-page"><div className="content">
    <div className="page-heading"><div><div className="eyebrow">{dateLabel} <span className="eyebrow-dot"/> YOUR BUSINESS AT A GLANCE</div><h1>{greeting}, {user?.name.split(' ')[0] ?? 'there'} <span>✳</span></h1><p>{user?.currentTenant.name ?? 'Your workspace'} · live activity, refreshed every minute</p></div><div className="dashboard-controls">{branches.length > 0 && <label className="dashboard-branch"><span>Branch</span><select aria-label="Dashboard branch" value={branchId} onChange={(event) => setBranchId(event.target.value)}><option value="all">All accessible branches</option>{branches.map((branch) => <option key={branch._id} value={branch._id}>{branch.name}</option>)}</select></label>}<select className="date-button" aria-label="Report date range" value={days} onChange={(event) => setDays(Number(event.target.value))}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option></select><button className="dashboard-refresh" onClick={() => void load(true)} disabled={refreshing} aria-label="Refresh dashboard"><RefreshCw size={15} className={refreshing ? 'spin' : ''}/></button></div></div>
    {error && <div className="form-error dashboard-error" role="alert"><CircleAlert size={16}/><span>{error}</span><button onClick={() => void load()}>Try again</button></div>}{notice && <div className="dashboard-notice" role="status">{notice}</div>}
    <section className="metric-grid" aria-label="Live business metrics">{[
      { label: 'Gross sales', value: money(report?.grossCollectedPaise ?? 0), delta: salesChange, caption: `vs. previous ${days} days` },
      { label: 'Paid orders', value: String(report?.orderCount ?? 0), delta: orderChange, caption: `vs. previous ${days} days` },
      { label: 'Average order value', value: money(report?.averageOrderPaise ?? 0), delta: null, caption: 'for selected period' },
      { label: 'Occupied tables', value: `${occupied} / ${activeTables}`, delta: activeTables ? Math.round(occupied / activeTables * 100) : 0, caption: 'current occupancy' },
    ].map((item) => <article className="metric-card" key={item.label}><div className="metric-top"><span>{item.label}</span><Activity size={15}/></div><strong>{loading ? '—' : item.value}</strong><div className="metric-foot"><span className="change-pill">{item.label === 'Occupied tables' ? `${item.delta}%` : delta(item.delta)}</span><span>{item.caption}</span></div><svg className="spark" viewBox="0 0 100 32" preserveAspectRatio="none"><path d="M2 27 L98 6"/></svg></article>)}</section>
    <section className="middle-grid"><article className="panel sales-panel"><div className="panel-heading"><div><h2>Sales overview</h2><p>Net sales by day · {days} day view</p></div><Link className="subtle-button" to="/operations">View report <ChevronRight size={14}/></Link></div><div className="chart-total"><strong>{loading ? '—' : money(report?.revenuePaise ?? 0)}</strong><span className="change-pill">{delta(change(report?.revenuePaise ?? 0, previous?.revenuePaise ?? 0))}</span><small>previous period</small></div>{daily.some((item) => item.revenuePaise > 0) ? <div className="chart-wrap"><div className="chart-labels"><span>{money(maxSales)}</span><span>{money(maxSales * .75)}</span><span>{money(maxSales * .5)}</span><span>{money(maxSales * .25)}</span><span>₹0</span></div><div className="chart"><div className="grid-line g1"/><div className="grid-line g2"/><div className="grid-line g3"/><div className="grid-line g4"/><svg viewBox="0 0 680 170" preserveAspectRatio="none"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity=".18"/><stop offset="100%" stopColor="var(--primary)" stopOpacity="0"/></linearGradient></defs><path className="area-path" d={areaPath}/><path className="line-path" d={chartPath}/></svg><div className="chart-days">{daily.map((item, index) => <span key={item.date} className={days > 7 && index % 5 !== 0 && index !== days - 1 ? 'chart-day-hidden' : ''}>{new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(new Date(`${item.date}T12:00:00`))}</span>)}</div></div></div> : <div className="dashboard-empty"><Activity size={20}/><b>No completed sales in this period</b><span>Sales appear here after invoices are paid.</span></div>}</article>
      <article className="panel orders-panel"><div className="panel-heading"><div><h2>Recent orders</h2><p>Latest tickets for accessible branches.</p></div><Link className="more-button" to="/orders" aria-label="Open all orders"><ChevronRight size={16}/></Link></div><div className="order-list">{orders.slice(0, 5).map((order) => <div className="order-row" key={order._id}><div className="customer-avatar">{order.orderType === 'takeaway' ? '↗' : 'D'}</div><div className="order-info"><b>{order.orderNumber}</b><small>{order.items.slice(0, 2).map((item) => `${item.name} × ${item.quantity}`).join(', ') || order.orderType} · {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></div><div className="order-meta"><b>{money(order.totalPaise)}</b><span className={`status ${order.status === 'paid' ? 'green' : order.status === 'open' ? 'orange' : 'gray'}`}>{order.status}</span></div></div>)}{!loading && !orders.length && <div className="dashboard-empty compact"><span>No orders yet.</span></div>}{loading && <div className="dashboard-loading-row">Loading recent orders…</div>}</div><Link className="all-orders" to="/orders">View all orders <ChevronRight size={14}/></Link></article></section>
    <section className="lower-grid"><article className="panel popular-panel"><div className="panel-heading"><div><h2>Popular items</h2><p>Best sellers for this period.</p></div><Link className="subtle-button" to="/catalog">Full menu <ChevronRight size={14}/></Link></div><div className="popular-list">{(report?.topItems ?? []).slice(0, 4).map((item, index) => { const max = Math.max(1, report?.topItems[0]?.quantity ?? 1); return <div className="popular-row" key={item.name}><span className="rank">{String(index + 1).padStart(2, '0')}</span><span className={`dish-emoji ${['salmon', 'gold', 'blue', 'mint'][index]}`}>{['🍛', '🥘', '🫓', '🍽️'][index]}</span><div className="dish-info"><b>{item.name}</b><small>{money(item.revenuePaise)} revenue</small></div><div className="pop-bar"><i style={{ width: `${Math.max(4, item.quantity / max * 100)}%` }}/></div><span className="sold-count">{item.quantity} sold</span></div>; })}{!loading && !report?.topItems.length && <div className="dashboard-empty compact"><span>Popular items appear after a paid order.</span></div>}</div></article><article className="panel quick-panel"><div className="panel-heading"><div><h2>Quick actions</h2><p>Open a workspace workflow.</p></div></div><div className="quick-actions">{[{ icon: ShoppingBasket, title: 'Open POS', desc: 'Start a new order', color: 'terracotta', to: '/pos' }, { icon: Utensils, title: 'Manage menu', desc: 'Products & categories', color: 'mint', to: '/catalog' }, { icon: Users, title: 'Invite team', desc: 'Team & permissions', color: 'lavender', to: '/team' }].map(({ icon: Icon, title, desc, color, to }) => <Link key={title} to={to}><span className={`quick-icon ${color}`}><Icon size={17}/></span><span><b>{title}</b><small>{desc}</small></span><ChevronRight size={15}/></Link>)}</div></article></section>
    {themeSettings}
    <footer className="footer"><span>© {new Date().getFullYear()} Restrovia</span><span><Link to="/integrations"><LifeBuoy size={13}/> Integrations & support</Link><Link to="/organization"><Settings2 size={13}/> Organization settings</Link></span></footer>
  </div></main>;
}
