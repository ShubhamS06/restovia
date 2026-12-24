import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDownToLine, CalendarDays, CircleAlert, FileText, Printer, RefreshCw, Search, ShoppingBag, X } from 'lucide-react';
import { apiGet, apiPost, ApiError } from '@/services/api';
import './orders-page.css';

type Branch = { _id: string; name: string };
type Order = { _id: string; orderNumber: string; branchId: string; status: 'open' | 'paid' | 'cancelled'; kitchenStatus?: string; orderType: string; source?: string; tableId?: string | null; customerName?: string; customerPhone?: string; createdAt: string; items: Array<{ name: string; quantity: number; unitPricePaise?: number; totalPaise?: number }>; subtotalPaise: number; discountPaise: number; cgstPaise: number; sgstPaise: number; igstPaise: number; totalPaise: number; notes?: string };
type Invoice = { _id: string; orderId: string; invoiceNumber: string; branchId: string; issuedAt: string; seller: { name: string; gstin: string; address: string }; buyer: { name: string; phone: string; gstin: string; supplyState: string }; items: Array<{ name: string; quantity: number; unitPricePaise: number; gstRateBps: number; subtotalPaise?: number; totalPaise: number }>; subtotalPaise: number; discountPaise: number; cgstPaise: number; sgstPaise: number; igstPaise: number; totalPaise: number; payments: Array<{ method: string; amountPaise: number }> };
type DateRange = 'all' | 'today' | '7d' | '30d';
const money = (value: number) => `₹${(value / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const dateTime = (value: string) => new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
function matchesDate(value: string, range: DateRange) {
  if (range === 'all') return true;
  const date = new Date(value);
  const now = new Date();
  if (range === 'today') return date.toDateString() === now.toDateString();
  const days = range === '7d' ? 7 : 30;
  return date.getTime() >= now.getTime() - days * 86_400_000;
}
function csvCell(value: unknown) { return `"${String(value ?? '').replaceAll('"', '""')}"`; }
function downloadCsv(filename: string, rows: unknown[][]) {
  const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function OrdersPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [tab, setTab] = useState<'orders' | 'invoices'>('orders');
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | Order['status']>('all');
  const [dateRange, setDateRange] = useState<DateRange>('30d');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    setError('');
    try {
      const query = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
      const [branchList, orderList, invoiceList] = await Promise.all([
        apiGet<Branch[]>('/branches'), apiGet<Order[]>(`/orders${query}`), apiGet<Invoice[]>(`/invoices${query}`),
      ]);
      setBranches(branchList); setOrders(orderList); setInvoices(invoiceList);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Could not load orders and invoices.');
    } finally { setLoading(false); setRefreshing(false); }
  }, [branchId]);
  useEffect(() => { void load(); }, [load]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return orders.filter((order) => (status === 'all' || order.status === status) && matchesDate(order.createdAt, dateRange) && (!query || [order.orderNumber, order.customerName, order.customerPhone, order.orderType, order.source, ...order.items.map((item) => item.name)].join(' ').toLocaleLowerCase().includes(query)));
  }, [orders, status, dateRange, search]);
  const filteredInvoices = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return invoices.filter((item) => matchesDate(item.issuedAt, dateRange) && (!query || [item.invoiceNumber, item.buyer.name, item.buyer.phone, item.buyer.gstin, ...item.items.map((line) => line.name)].join(' ').toLocaleLowerCase().includes(query)));
  }, [invoices, dateRange, search]);
  const openCount = orders.filter((order) => order.status === 'open').length;
  const paidCount = orders.filter((order) => order.status === 'paid').length;
  const listedTotal = (tab === 'orders' ? filteredOrders : filteredInvoices).reduce((sum, item) => sum + item.totalPaise, 0);

  const cancel = async (order: Order) => {
    if (!window.confirm(`Cancel order ${order.orderNumber}? This releases its table and restores reserved stock.`)) return;
    setBusyId(order._id); setError(''); setNotice('');
    try { await apiPost(`/orders/${order._id}/cancel`); setNotice(`Order ${order.orderNumber} cancelled. The floor and stock were updated.`); setSelectedOrder(null); await load(true); }
    catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not cancel this order.'); }
    finally { setBusyId(''); }
  };
  const downloadEscpos = async (item: Invoice) => {
    try {
      const receipt = await apiGet<{ data: string; encoding: string }>(`/orders/${item.orderId}/receipt`);
      const bytes = Uint8Array.from(atob(receipt.data), (character) => character.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.restovia.escpos' }));
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${item.invoiceNumber}.escpos`; anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not prepare thermal receipt.'); }
  };
  const exportCurrent = () => {
    if (tab === 'orders') downloadCsv('restrovia-orders.csv', [['Order', 'Date', 'Type', 'Customer', 'Status', 'Items', 'Subtotal INR', 'Discount INR', 'GST INR', 'Total INR'], ...filteredOrders.map((order) => [order.orderNumber, order.createdAt, order.orderType, order.customerName, order.status, order.items.map((item) => `${item.name} x${item.quantity}`).join('; '), order.subtotalPaise / 100, order.discountPaise / 100, (order.cgstPaise + order.sgstPaise + order.igstPaise) / 100, order.totalPaise / 100])]);
    else downloadCsv('restrovia-invoices.csv', [['Invoice', 'Date', 'Buyer', 'Phone', 'Subtotal INR', 'Discount INR', 'GST INR', 'Total INR', 'Payments'], ...filteredInvoices.map((item) => [item.invoiceNumber, item.issuedAt, item.buyer.name, item.buyer.phone, item.subtotalPaise / 100, item.discountPaise / 100, (item.cgstPaise + item.sgstPaise + item.igstPaise) / 100, item.totalPaise / 100, item.payments.map((payment) => `${payment.method} ${money(payment.amountPaise)}`).join('; ')])]);
  };
  const printInvoice = () => window.print();
  const closeInvoice = () => setInvoice(null);
  useEffect(() => {
    if (!invoice && !selectedOrder) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { closeInvoice(); setSelectedOrder(null); } };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [invoice, selectedOrder]);

  return <main className="management-page phase3-page orders-workspace">
    <div className="management-heading orders-heading"><div><span className="management-eyebrow">SERVICE HISTORY</span><h1>Orders & invoices</h1><p>Find tickets, review payments, and reprint customer invoices.</p></div><div className="orders-heading-actions"><label className="branch-filter-label"><span>Branch</span><select className="branch-filter" value={branchId} onChange={(event) => setBranchId(event.target.value)}><option value="">All accessible branches</option>{branches.map((branch) => <option key={branch._id} value={branch._id}>{branch.name}</option>)}</select></label><button className="orders-icon-button" onClick={() => void load(true)} disabled={refreshing} aria-label="Refresh orders and invoices" title="Refresh"><RefreshCw size={16} className={refreshing ? 'spin' : ''}/></button></div></div>
    {error && <div className="form-error page-error" role="alert"><CircleAlert size={16}/>{error}</div>}{notice && <div className="form-notice orders-notice" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message"><X size={14}/></button></div>}
    <section className="orders-summary" aria-label="Order summary"><article><span><ShoppingBag size={15}/> Orders in view</span><strong>{loading ? '—' : orders.length}</strong><small>Up to 200 latest records</small></article><article><span>Open tickets</span><strong>{loading ? '—' : openCount}</strong><small>Awaiting payment</small></article><article><span>Paid tickets</span><strong>{loading ? '—' : paidCount}</strong><small>Completed at POS</small></article><article><span>{tab === 'orders' ? 'Filtered order value' : 'Filtered invoice value'}</span><strong>{loading ? '—' : money(listedTotal)}</strong><small>{tab === 'orders' ? filteredOrders.length : filteredInvoices.length} shown</small></article></section>
    <section className="orders-panel management-panel">
      <div className="orders-toolbar"><div className="orders-tabs" role="tablist" aria-label="Order history"><button role="tab" aria-selected={tab === 'orders'} className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>Orders <span>{orders.length}</span></button><button role="tab" aria-selected={tab === 'invoices'} className={tab === 'invoices' ? 'active' : ''} onClick={() => setTab('invoices')}>Invoices <span>{invoices.length}</span></button></div><button className="orders-export" onClick={exportCurrent} disabled={loading || (tab === 'orders' ? !filteredOrders.length : !filteredInvoices.length)}><ArrowDownToLine size={15}/> Export CSV</button></div>
      <div className="orders-filters"><label className="orders-search"><Search size={16}/><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={tab === 'orders' ? 'Search order, customer or item' : 'Search invoice, buyer or item'} aria-label={tab === 'orders' ? 'Search orders' : 'Search invoices'}/>{search && <button onClick={() => setSearch('')} aria-label="Clear search"><X size={14}/></button>}</label><label className="orders-date-filter"><CalendarDays size={15}/><select value={dateRange} onChange={(event) => setDateRange(event.target.value as DateRange)} aria-label="Filter by date"><option value="today">Today</option><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="all">All dates</option></select></label></div>
      {tab === 'orders' && <div className="orders-status-filter" role="group" aria-label="Filter orders by status">{(['all', 'open', 'paid', 'cancelled'] as const).map((value) => <button key={value} className={status === value ? 'active' : ''} onClick={() => setStatus(value)}>{value === 'all' ? 'All orders' : value[0]!.toUpperCase() + value.slice(1)}{value === 'all' ? <span>{orders.length}</span> : <span>{orders.filter((order) => order.status === value).length}</span>}</button>)}</div>}
      {tab === 'orders' ? <div className="orders-table-scroll"><table className="orders-data-table"><thead><tr><th>Order</th><th>Items</th><th>Service</th><th>Status</th><th>Total</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{filteredOrders.map((order) => <tr key={order._id}><td><button className="order-ref-button" onClick={() => setSelectedOrder(order)}>{order.orderNumber}</button><small>{dateTime(order.createdAt)}</small></td><td className="order-table-items"><b>{order.items.length} {order.items.length === 1 ? 'item' : 'items'}</b><small>{order.items.slice(0, 2).map((item) => `${item.name} × ${item.quantity}`).join(' · ')}{order.items.length > 2 ? ` +${order.items.length - 2} more` : ''}</small></td><td><span className="order-service-type">{order.orderType === 'dine-in' ? 'Dine in' : 'Takeaway'}</span><small>{order.source === 'qr' ? 'QR order' : order.source === 'offline' ? 'Offline POS' : order.tableId ? 'Table service' : 'POS'}</small></td><td><span className={`orders-status-pill ${order.status}`}>{order.status}</span></td><td className="orders-amount">{money(order.totalPaise)}</td><td><div className="orders-row-actions"><button className="orders-action-button" onClick={() => setSelectedOrder(order)} aria-label={`View order ${order.orderNumber}`}>Details</button>{order.status === 'open' && <button className="orders-action-button danger" disabled={busyId === order._id} onClick={() => void cancel(order)}>{busyId === order._id ? 'Cancelling…' : 'Cancel'}</button>}</div></td></tr>)}</tbody></table>{loading && <div className="orders-loading">Loading order history…</div>}{!loading && !filteredOrders.length && <div className="orders-empty"><ShoppingBag size={22}/><b>{orders.length ? 'No orders match these filters' : 'No orders yet'}</b><span>{orders.length ? 'Clear the search or choose a wider date range.' : 'New POS, waiter, and QR tickets will appear here.'}</span>{orders.length > 0 && <button onClick={() => { setSearch(''); setStatus('all'); setDateRange('all'); }}>Clear filters</button>}</div>}</div> : <div className="orders-table-scroll"><table className="orders-data-table"><thead><tr><th>Invoice</th><th>Customer</th><th>Items</th><th>Payment</th><th>Total</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{filteredInvoices.map((item) => <tr key={item._id}><td><button className="order-ref-button" onClick={() => setInvoice(item)}>{item.invoiceNumber}</button><small>{dateTime(item.issuedAt)}</small></td><td><b>{item.buyer.name || 'Walk-in customer'}</b><small>{item.buyer.phone || 'No phone provided'}</small></td><td><b>{item.items.length} {item.items.length === 1 ? 'line' : 'lines'}</b><small>{item.items.slice(0, 2).map((line) => line.name).join(' · ')}{item.items.length > 2 ? ` +${item.items.length - 2} more` : ''}</small></td><td><span className="invoice-payment-methods">{item.payments.map((payment) => payment.method.toUpperCase()).join(' + ') || '—'}</span><small>GST {money(item.cgstPaise + item.sgstPaise + item.igstPaise)}</small></td><td className="orders-amount">{money(item.totalPaise)}</td><td><div className="orders-row-actions"><button className="orders-action-button" onClick={() => setInvoice(item)}>View</button><button className="orders-action-button" onClick={() => void downloadEscpos(item)} aria-label={`Download thermal receipt for ${item.invoiceNumber}`}><Printer size={14}/></button></div></td></tr>)}</tbody></table>{loading && <div className="orders-loading">Loading invoice history…</div>}{!loading && !filteredInvoices.length && <div className="orders-empty"><FileText size={22}/><b>{invoices.length ? 'No invoices match these filters' : 'No invoices yet'}</b><span>{invoices.length ? 'Clear the search or choose a wider date range.' : 'Paid orders will issue tax invoices here.'}</span>{invoices.length > 0 && <button onClick={() => { setSearch(''); setDateRange('all'); }}>Clear filters</button>}</div>}</div>}
      <div className="orders-table-footer"><span>Showing {tab === 'orders' ? filteredOrders.length : filteredInvoices.length} of {tab === 'orders' ? orders.length : invoices.length} records returned for accessible branches</span><button onClick={() => void load(true)} disabled={refreshing}>{refreshing ? 'Refreshing…' : 'Refresh data'}</button></div>
    </section>
    {selectedOrder && <div className="modal-backdrop orders-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedOrder(null); }}><section className="orders-dialog" role="dialog" aria-modal="true" aria-labelledby="order-dialog-title"><header><div><span className="management-eyebrow">ORDER DETAILS</span><h2 id="order-dialog-title">{selectedOrder.orderNumber}</h2><p>{dateTime(selectedOrder.createdAt)} · {selectedOrder.orderType === 'dine-in' ? 'Dine in' : 'Takeaway'}{selectedOrder.tableId ? ' · Table service' : ''}</p></div><button className="orders-dialog-close" onClick={() => setSelectedOrder(null)} aria-label="Close order details"><X size={18}/></button></header><div className="order-detail-meta"><span>Status <b className={`orders-status-pill ${selectedOrder.status}`}>{selectedOrder.status}</b></span><span>Kitchen <b>{selectedOrder.kitchenStatus ?? 'Not sent'}</b></span><span>Customer <b>{selectedOrder.customerName || 'Walk-in customer'}</b></span></div><div className="order-detail-lines">{selectedOrder.items.map((item, index) => <div key={index}><span><b>{item.name}</b><small>Qty {item.quantity}</small></span><strong>{money(item.totalPaise ?? (item.unitPricePaise ?? 0) * item.quantity)}</strong></div>)}</div><div className="order-detail-totals"><span>Subtotal</span><b>{money(selectedOrder.subtotalPaise)}</b>{selectedOrder.discountPaise > 0 && <><span>Discount</span><b>-{money(selectedOrder.discountPaise)}</b></>}{selectedOrder.cgstPaise > 0 && <><span>CGST</span><b>{money(selectedOrder.cgstPaise)}</b><span>SGST</span><b>{money(selectedOrder.sgstPaise)}</b></>}{selectedOrder.igstPaise > 0 && <><span>IGST</span><b>{money(selectedOrder.igstPaise)}</b></>}<strong>Total</strong><strong>{money(selectedOrder.totalPaise)}</strong></div>{selectedOrder.notes && <div className="order-detail-note"><b>Order note</b><p>{selectedOrder.notes}</p></div>}<footer><button className="secondary-action" onClick={() => setSelectedOrder(null)}>Close</button>{selectedOrder.status === 'open' && <button className="danger-action" disabled={busyId === selectedOrder._id} onClick={() => void cancel(selectedOrder)}>{busyId === selectedOrder._id ? 'Cancelling…' : 'Cancel open order'}</button>}</footer></section></div>}
    {invoice && <div className="modal-backdrop invoice-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setInvoice(null); }}><section className="invoice-modal" role="dialog" aria-modal="true" aria-labelledby="invoice-dialog-title"><div className="invoice-modal-heading no-print"><div><span className="invoice-modal-icon"><span>₹</span></span><div><span className="management-eyebrow">TAX INVOICE</span><h2 id="invoice-dialog-title">{invoice.invoiceNumber}</h2><p>{dateTime(invoice.issuedAt)} · GST lines and payment details</p></div></div><button className="invoice-close" aria-label="Close invoice preview" onClick={closeInvoice}>×</button></div>
      <div className="invoice-paper"><header><div className="invoice-merchant"><span className="invoice-document-label">TAX INVOICE</span><h2>{invoice.seller.name}</h2><p>{invoice.seller.address}</p>{invoice.seller.gstin && <p className="invoice-gstin">GSTIN <b>{invoice.seller.gstin}</b></p>}</div><div className="invoice-number-block"><span>INVOICE NUMBER</span><b>{invoice.invoiceNumber}</b><small>{dateTime(invoice.issuedAt)}</small></div></header>
      <div className="invoice-parties"><div><span>Bill to</span><b>{invoice.buyer.name || 'Walk-in customer'}</b>{invoice.buyer.phone && <small>{invoice.buyer.phone}</small>}{invoice.buyer.gstin && <small>GSTIN {invoice.buyer.gstin}</small>}</div><div><span>Place of supply</span><b>{invoice.buyer.supplyState || '—'}</b></div></div>
      <div className="invoice-lines-wrap"><table><thead><tr><th>Item description</th><th>Qty</th><th>Unit price</th><th>GST</th><th>Amount</th></tr></thead><tbody>{invoice.items.map((line, index) => <tr key={index}><td>{line.name}</td><td>{line.quantity}</td><td>{money(line.unitPricePaise)}</td><td>{line.gstRateBps / 100}%</td><td>{money(line.totalPaise)}</td></tr>)}</tbody></table></div>
      <div className="invoice-totals"><span>Subtotal</span><b>{money(invoice.subtotalPaise)}</b>{invoice.discountPaise > 0 && <><span>Discount</span><b>-{money(invoice.discountPaise)}</b></>}{invoice.cgstPaise > 0 && <><span>CGST</span><b>{money(invoice.cgstPaise)}</b><span>SGST</span><b>{money(invoice.sgstPaise)}</b></>}{invoice.igstPaise > 0 && <><span>IGST</span><b>{money(invoice.igstPaise)}</b></>}<strong>Total paid</strong><strong>{money(invoice.totalPaise)}</strong></div><footer>{invoice.payments.map((payment, index) => <span key={index}>{payment.method.toUpperCase()} · {money(payment.amountPaise)}</span>)}</footer></div>
      <div className="invoice-actions no-print"><button className="secondary-action" onClick={() => void downloadEscpos(invoice)}><Printer size={15}/> Download thermal data</button><button className="primary-action" onClick={printInvoice}><Printer size={15}/> Print invoice</button></div>
    </section></div>}
  </main>;
}
