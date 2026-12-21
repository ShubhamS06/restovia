import { useCallback, useEffect, useState } from 'react';
import { apiGet, apiPost, ApiError } from '@/services/api';

type Branch = { _id: string; name: string };
type Order = { _id: string; orderNumber: string; branchId: string; status: string; orderType: string; createdAt: string; items: Array<{ name: string; quantity: number }>; subtotalPaise: number; discountPaise: number; cgstPaise: number; sgstPaise: number; igstPaise: number; totalPaise: number };
type Invoice = { _id: string; orderId: string; invoiceNumber: string; branchId: string; issuedAt: string; seller: { name: string; gstin: string; address: string }; buyer: { name: string; phone: string; gstin: string; supplyState: string }; items: Array<{ name: string; quantity: number; unitPricePaise: number; gstRateBps: number; totalPaise: number }>; subtotalPaise: number; discountPaise: number; cgstPaise: number; sgstPaise: number; igstPaise: number; totalPaise: number; payments: Array<{ method: string; amountPaise: number }> };
const money = (value: number) => `₹${(value / 100).toFixed(2)}`;

export function OrdersPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [tab, setTab] = useState<'orders' | 'invoices'>('orders');
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const query = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
      const [branchList, orderList, invoiceList] = await Promise.all([
        apiGet<Branch[]>('/branches'), apiGet<Order[]>(`/orders${query}`), apiGet<Invoice[]>(`/invoices${query}`),
      ]);
      setBranches(branchList); setOrders(orderList); setInvoices(invoiceList);
      if (!branchId && branchList[0]) setBranchId(branchList[0]._id);
      setError('');
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not load orders.'); }
  }, [branchId]);
  useEffect(() => { void load(); }, [load]);

  const cancel = async (order: Order) => {
    if (!window.confirm(`Cancel order ${order.orderNumber}?`)) return;
    try { await apiPost(`/orders/${order._id}/cancel`); setNotice('Order cancelled and table released.'); await load(); }
    catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not cancel order.'); }
  };
  const print = () => window.print();
  const downloadEscpos = async (item: Invoice) => {
    try {
      const receipt = await apiGet<{ data: string; encoding: string }>(`/orders/${item.orderId}/receipt`);
      const bytes = Uint8Array.from(atob(receipt.data), (character) => character.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.restovia.escpos' }));
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${item.invoiceNumber}.escpos`; anchor.click(); URL.revokeObjectURL(url);
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not prepare thermal receipt.'); }
  };

  return <main className="management-page phase3-page">
    <div className="management-heading"><div><span className="management-eyebrow">SERVICE HISTORY</span><h1>Orders & invoices</h1><p>Review branch tickets, void open orders, and reprint tax invoices.</p></div><select className="branch-filter" value={branchId} onChange={(event) => setBranchId(event.target.value)}>{branches.map((branch) => <option key={branch._id} value={branch._id}>{branch.name}</option>)}</select></div>
    {error && <div className="form-error page-error">{error}</div>}{notice && <div className="form-notice">{notice}</div>}
    <div className="phase3-tabs"><button className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>Orders ({orders.length})</button><button className={tab === 'invoices' ? 'active' : ''} onClick={() => setTab('invoices')}>Invoices ({invoices.length})</button><button className="text-button" onClick={() => void load()}>Refresh</button></div>
    {tab === 'orders' ? <section className="management-panel"><div className="orders-list">{orders.map((order) => <article className="order-row" key={order._id}><div className="order-number"><b>{order.orderNumber}</b><small>{new Date(order.createdAt).toLocaleString()} · {order.orderType}</small></div><div className="order-items-preview">{order.items.map((item) => `${item.name} × ${item.quantity}`).join(', ')}</div><span className={`status-chip status-${order.status}`}>{order.status}</span><strong>{money(order.totalPaise)}</strong>{order.status === 'open' && <button className="text-button danger-text" onClick={() => void cancel(order)}>Cancel</button>}</article>)}{!orders.length && <div className="empty-state">No orders for this branch yet.</div>}</div></section>
      : <section className="management-panel"><div className="orders-list">{invoices.map((item) => <article className="order-row" key={item._id}><div className="order-number"><b>{item.invoiceNumber}</b><small>{new Date(item.issuedAt).toLocaleString()}</small></div><span>{item.seller.name}</span><div className="order-items-preview">{item.items.length} line items · GST {money(item.cgstPaise + item.sgstPaise + item.igstPaise)}</div><strong>{money(item.totalPaise)}</strong><button className="text-button" onClick={() => setInvoice(item)}>View / print</button></article>)}{!invoices.length && <div className="empty-state">No invoices have been issued at this branch.</div>}</div></section>}
    {invoice && <div className="modal-backdrop invoice-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setInvoice(null); }}><section className="invoice-modal" role="dialog" aria-modal="true" aria-labelledby="invoice-dialog-title"><div className="invoice-modal-heading no-print"><div><span className="invoice-modal-icon"><span>₹</span></span><div><span className="management-eyebrow">INVOICE PREVIEW</span><h2 id="invoice-dialog-title">Ready to review</h2><p>Check the details before printing or sending to the receipt printer.</p></div></div><button className="invoice-close" aria-label="Close invoice preview" onClick={() => setInvoice(null)}>×</button></div>
      <div className="invoice-paper"><header><div className="invoice-merchant"><span className="invoice-document-label">TAX INVOICE</span><h2>{invoice.seller.name}</h2><p>{invoice.seller.address}</p>{invoice.seller.gstin && <p className="invoice-gstin">GSTIN <b>{invoice.seller.gstin}</b></p>}</div><div className="invoice-number-block"><span>INVOICE NUMBER</span><b>{invoice.invoiceNumber}</b><small>{new Date(invoice.issuedAt).toLocaleString()}</small></div></header>
      <div className="invoice-parties"><div><span>Bill to</span><b>{invoice.buyer.name || 'Walk-in customer'}</b>{invoice.buyer.phone && <small>{invoice.buyer.phone}</small>}{invoice.buyer.gstin && <small>GSTIN {invoice.buyer.gstin}</small>}</div><div><span>Place of supply</span><b>{invoice.buyer.supplyState || '—'}</b></div></div>
      <div className="invoice-lines-wrap"><table><thead><tr><th>Item description</th><th>Qty</th><th>Unit price</th><th>GST</th><th>Amount</th></tr></thead><tbody>{invoice.items.map((line, index) => <tr key={index}><td>{line.name}</td><td>{line.quantity}</td><td>{money(line.unitPricePaise)}</td><td>{line.gstRateBps / 100}%</td><td>{money(line.totalPaise)}</td></tr>)}</tbody></table></div>
      <div className="invoice-totals"><span>Subtotal</span><b>{money(invoice.subtotalPaise)}</b>{invoice.discountPaise > 0 && <><span>Discount</span><b>-{money(invoice.discountPaise)}</b></>}{invoice.cgstPaise > 0 && <><span>CGST</span><b>{money(invoice.cgstPaise)}</b><span>SGST</span><b>{money(invoice.sgstPaise)}</b></>}{invoice.igstPaise > 0 && <><span>IGST</span><b>{money(invoice.igstPaise)}</b></>}<strong>Total paid</strong><strong>{money(invoice.totalPaise)}</strong></div><footer>{invoice.payments.map((payment, index) => <span key={index}>{payment.method.toUpperCase()} · {money(payment.amountPaise)}</span>)}</footer></div>
      <div className="invoice-actions no-print"><button className="secondary-action" onClick={() => void downloadEscpos(invoice)}>Download thermal data</button><button className="primary-action" onClick={print}>Print invoice</button></div>
    </section></div>}
  </main>;
}
