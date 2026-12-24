import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { CalendarClock, Check, CircleAlert, Clock3, RefreshCw, Search, Users, Utensils, X } from 'lucide-react';
import { apiGet, apiPatch, apiPost, ApiError } from '@/services/api';
import { useBranchRealtime } from '@/realtime/use-branch-realtime';
import { ProductImage } from '@/features/catalog/product-image';
import './waiter-page.css';

type Branch = { _id: string; name: string };
type Category = { _id: string; name: string };
type Product = { _id: string; name: string; description?: string; imageUrl?: string; foodType: string; pricePaise: number; gstRateBps: number; categoryId: string; available: boolean };
type Table = { _id: string; name: string; section: string; capacity: number; state: 'available' | 'occupied' | 'reserved' };
type Reservation = { _id: string; tableId: string | { _id: string; name: string; section: string }; guestName: string; phone: string; guestCount: number; startsAt: string; endsAt: string; status: 'reserved' | 'seated' | 'cancelled' | 'completed' };
type Order = { _id: string; orderNumber: string; tableId: string | null; kitchenStatus: string; status: string; items: Array<{ productId: string; name: string; quantity: number }>; totalPaise: number; notes?: string };
type TableFilter = 'all' | Table['state'];
const tableIdOf = (reservation: Reservation) => typeof reservation.tableId === 'string' ? reservation.tableId : reservation.tableId._id;
const money = (value: number) => `₹${(value / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const time = (value: string) => new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit' }).format(new Date(value));
const localDateTimeValue = (date: Date) => new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

export function WaiterPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState('');
  const [tables, setTables] = useState<Table[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedTable, setSelectedTable] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [cookingNotes, setCookingNotes] = useState('');
  const [guestName, setGuestName] = useState('');
  const [phone, setPhone] = useState('');
  const [guestCount, setGuestCount] = useState('2');
  const [startsAt, setStartsAt] = useState(() => localDateTimeValue(new Date(Date.now() + 60 * 60_000)));
  const [endsAt, setEndsAt] = useState(() => localDateTimeValue(new Date(Date.now() + 2 * 60 * 60_000)));
  const [reserveTable, setReserveTable] = useState('');
  const [tableFilter, setTableFilter] = useState<TableFilter>('all');
  const [productSearch, setProductSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [releasingTableId, setReleasingTableId] = useState('');

  const load = useCallback(async (quiet = false) => {
    if (!branchId) return;
    if (quiet) setRefreshing(true); else setLoading(true);
    try {
      const [tableData, productData, categoryData, reservationData, orderData, menuData] = await Promise.all([
        apiGet<Table[]>(`/tables?branchId=${encodeURIComponent(branchId)}`), apiGet<Product[]>('/products'), apiGet<Category[]>('/categories'),
        apiGet<Reservation[]>(`/reservations?branchId=${encodeURIComponent(branchId)}`), apiGet<Order[]>(`/orders?branchId=${encodeURIComponent(branchId)}&status=open`),
        apiGet<Array<{ active: boolean; productIds: string[] }>>(`/menus?branchId=${encodeURIComponent(branchId)}`),
      ]);
      const activeMenus = menuData.filter((menu) => menu.active);
      const allowed = activeMenus.length ? new Set(activeMenus.flatMap((menu) => menu.productIds.map(String))) : null;
      // An open dine-in ticket is authoritative: keep its table visibly occupied
      // even if a table-state write or realtime event was delayed.
      const openTableIds = new Set(orderData.flatMap((order) => order.status === 'open' && order.tableId ? [String(order.tableId)] : []));
      setTables(tableData.map((table) => openTableIds.has(table._id) ? { ...table, state: 'occupied' } : table));
      setProducts(productData.filter((product) => product.available && (!allowed || allowed.has(product._id))));
      setCategories(categoryData); setReservations(reservationData); setOrders(orderData); setError('');
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not load floor and order data.'); }
    finally { setLoading(false); setRefreshing(false); }
  }, [branchId]);

  const onEvent = useCallback(() => { void load(true); }, [load]);
  const liveTables = useBranchRealtime('tables', branchId, onEvent);
  useBranchRealtime('orders', branchId, onEvent);
  useEffect(() => {
    if (!branchId || liveTables) return;
    const timer = window.setInterval(() => { void load(true); }, 15_000);
    return () => window.clearInterval(timer);
  }, [branchId, liveTables, load]);
  useEffect(() => {
    void apiGet<Branch[]>('/branches').then((list) => { setBranches(list); if (list[0]) setBranchId(list[0]._id); })
      .catch((reason) => setError(reason instanceof ApiError ? reason.message : 'Could not load branches.'));
  }, []);
  useEffect(() => { void load(); }, [load]);

  const openOrderByTable = useMemo(() => new Map(orders.filter((order) => order.status === 'open' && order.tableId).map((order) => [String(order.tableId), order])), [orders]);
  const activeReservations = useMemo(() => reservations.filter((reservation) => reservation.status === 'seated' || (reservation.status === 'reserved' && new Date(reservation.endsAt).getTime() > Date.now())).sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()), [reservations]);
  const reservationByTable = useMemo(() => {
    const map = new Map<string, Reservation>();
    for (const reservation of activeReservations) if (!map.has(tableIdOf(reservation))) map.set(tableIdOf(reservation), reservation);
    return map;
  }, [activeReservations]);
  const selectedOrder = orders.find((order) => order._id === selectedOrderId);
  const selectedProducts = products.filter((product) => quantities[product._id]);
  const subtotal = selectedProducts.reduce((sum, product) => sum + product.pricePaise * quantities[product._id], 0);
  const filteredTables = tables.filter((table) => tableFilter === 'all' || table.state === tableFilter);
  const filteredProducts = products.filter((product) => {
    const matchesSearch = `${product.name} ${product.description ?? ''}`.toLocaleLowerCase().includes(productSearch.trim().toLocaleLowerCase());
    return matchesSearch && (categoryFilter === 'all' || product.categoryId === categoryFilter);
  });
  const counts = { all: tables.length, available: tables.filter((table) => table.state === 'available').length, reserved: tables.filter((table) => table.state === 'reserved').length, occupied: tables.filter((table) => table.state === 'occupied').length };

  const selectTable = (table: Table) => {
    setSelectedTable(table._id); setError('');
    const order = openOrderByTable.get(table._id);
    const reservation = reservationByTable.get(table._id);
    setSelectedOrderId(order?._id ?? '');
    setQuantities(order ? Object.fromEntries(order.items.map((item) => [item.productId, item.quantity])) : {});
    setCookingNotes(order?.notes ?? '');
    if (!order && reservation?.status === 'seated') setNotice(`${reservation.guestName} is seated. Add items to start their order.`);
  };
  const seat = async (reservation: Reservation) => {
    setBusy(true); setError('');
    try {
      await apiPost(`/reservations/${reservation._id}/seat`);
      const table = tables.find((entry) => entry._id === tableIdOf(reservation));
      if (table) selectTable({ ...table, state: 'reserved' });
      setNotice(`${reservation.guestName} seated. Add items to start their order.`); await load(true);
    }
    catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not seat reservation.'); }
    finally { setBusy(false); }
  };
  const reserve = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    const startTime = new Date(startsAt).getTime(); const endTime = new Date(endsAt).getTime();
    if (!Number.isFinite(startTime) || startTime <= Date.now()) { setError('Choose a reservation start time in the future.'); setBusy(false); return; }
    if (!Number.isFinite(endTime) || endTime <= startTime) { setError('Choose an end time after the start time.'); setBusy(false); return; }
    try {
      const result = await apiPost<Reservation>('/reservations', { branchId, tableId: reserveTable, guestName, phone, guestCount: Number(guestCount), startsAt: new Date(startsAt).toISOString(), endsAt: new Date(endsAt).toISOString() });
      setNotice(`Reservation saved for ${result.guestName}.`); setGuestName(''); setPhone(''); await load(true);
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not save reservation.'); }
    finally { setBusy(false); }
  };
  const cancelReservation = async (reservation: Reservation) => {
    setBusy(true); setError('');
    try { await apiPost(`/reservations/${reservation._id}/cancel`); setNotice(`Reservation for ${reservation.guestName} cancelled.`); await load(true); }
    catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not cancel reservation.'); }
    finally { setBusy(false); }
  };
  const releaseTable = async (table: Table) => {
    setReleasingTableId(table._id); setError(''); setNotice('');
    try {
      await apiPatch(`/tables/${table._id}`, { state: 'available' });
      if (selectedTable === table._id) { setSelectedTable(''); setSelectedOrderId(''); setQuantities({}); setCookingNotes(''); }
      setNotice(`${table.name} is now available.`);
      await load(true);
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not make this table available.'); }
    finally { setReleasingTableId(''); }
  };
  const changeQuantity = (productId: string, change: number) => setQuantities((current) => {
    const next = { ...current }; const quantity = (next[productId] ?? 0) + change;
    if (quantity < 1) delete next[productId]; else next[productId] = quantity;
    return next;
  });
  const placeOrder = async () => {
    if (!selectedTable || !selectedProducts.length) return;
    setBusy(true); setError(''); setNotice('');
    try {
      let saved: Order;
      if (selectedOrder) {
        const lines = new Map(selectedOrder.items.map((item) => [item.productId, item.quantity]));
        for (const product of products) {
          const quantity = quantities[product._id] ?? 0;
          if (quantity) lines.set(product._id, quantity); else lines.delete(product._id);
        }
        saved = await apiPatch<Order>(`/orders/${selectedOrder._id}`, { items: [...lines].map(([productId, quantity]) => ({ productId, quantity })), notes: cookingNotes });
      } else {
        const reservation = reservationByTable.get(selectedTable);
        saved = await apiPost<Order>('/orders', { branchId, tableId: selectedTable, ...(reservation?.status === 'seated' ? { reservationId: reservation._id } : {}), orderType: 'dine-in', items: selectedProducts.map((product) => ({ productId: product._id, quantity: quantities[product._id] })), discountPaise: 0, notes: cookingNotes });
      }
      setNotice(`Order ${saved.orderNumber} sent to kitchen.`); setSelectedTable(''); setSelectedOrderId(''); setQuantities({}); setCookingNotes(''); await load(true);
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not send items to the kitchen.'); }
    finally { setBusy(false); }
  };

  return <main className="management-page phase4-page waiter-page waiter-floor-page">
    <div className="management-heading waiter-floor-heading"><div><span className="management-eyebrow">WAITER APPLICATION</span><h1>Floor & tables</h1><p>Seat guests, manage table tickets, and send orders to the kitchen.</p></div><div className="waiter-toolbar"><span className="live-indicator"><i className={liveTables ? 'live-dot' : 'live-dot offline'}/>{liveTables ? 'Live floor' : 'Reconnecting'}</span><select className="branch-filter" value={branchId} onChange={(event) => { setBranchId(event.target.value); setSelectedTable(''); setSelectedOrderId(''); setQuantities({}); }} aria-label="Select branch">{branches.map((branch) => <option key={branch._id} value={branch._id}>{branch.name}</option>)}</select><button className="waiter-refresh" onClick={() => void load(true)} disabled={refreshing} aria-label="Refresh floor"><RefreshCw size={16}/></button></div></div>
    {error && <div className="form-error page-error waiter-message" role="alert"><CircleAlert size={16}/>{error}</div>}{notice && <div className="form-notice waiter-message" role="status"><Check size={16}/>{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message"><X size={15}/></button></div>}
    <section className="waiter-floor-summary" aria-label="Table status summary"><article><span>All tables</span><strong>{counts.all}</strong></article><article><span>Available</span><strong>{counts.available}</strong></article><article><span>Reserved</span><strong>{counts.reserved}</strong></article><article><span>Occupied</span><strong>{counts.occupied}</strong></article><article><span>Open tickets</span><strong>{orders.length}</strong></article></section>
    <section className="management-panel waiter-floor-panel"><div className="management-panel-head waiter-floor-panel-head"><div><h2>Floor map</h2><p>Select an available table, seat a reservation, or continue an open ticket.</p></div><div className="waiter-floor-filters" role="group" aria-label="Filter tables">{(['all', 'available', 'reserved', 'occupied'] as const).map((filter) => <button key={filter} className={tableFilter === filter ? 'active' : ''} onClick={() => setTableFilter(filter)}>{filter === 'all' ? 'All' : filter} <span>{counts[filter]}</span></button>)}</div></div>
      {loading ? <div className="waiter-loading"><div/><div/><div/><div/></div> : <div className="waiter-table-grid">{filteredTables.map((table) => {
        const reservation = reservationByTable.get(table._id); const order = openOrderByTable.get(table._id); const selectable = table.state === 'available' || (table.state === 'reserved' && reservation?.status === 'seated') || Boolean(order);
        return <article className={`waiter-table waiter-${table.state} ${selectedTable === table._id ? 'selected' : ''}`} key={table._id}>
          <div className="waiter-table-top"><div><span className="waiter-table-section">{table.section || 'Main floor'}</span><h3>{table.name}</h3></div><span className={`waiter-state-pill ${table.state}`}><i/>{table.state}</span></div>
          <div className="waiter-table-seats"><Users size={14}/>{table.capacity} seats</div>
          {reservation && <div className={`waiter-reservation waiter-reservation-${reservation.status}`}><CalendarClock size={15}/><div><b>{reservation.guestName}</b><span>{reservation.guestCount} guests · {time(reservation.startsAt)} {reservation.status === 'seated' ? '· Seated' : ''}</span></div>{reservation.status === 'reserved' ? <button disabled={busy} onClick={() => void seat(reservation)}>Seat</button> : <button className="waiter-cancel-reservation" disabled={busy} onClick={() => void cancelReservation(reservation)} aria-label={`Cancel ${reservation.guestName} reservation`}><X size={14}/></button>}</div>}
          {order && <div className="waiter-ticket-preview"><div><span><Utensils size={13}/> {order.orderNumber}</span><b>{money(order.totalPaise)}</b></div><small>{order.items.reduce((sum, item) => sum + item.quantity, 0)} items · Kitchen {order.kitchenStatus.replaceAll('_', ' ')}</small></div>}
          <div className="waiter-table-actions"><button className={`waiter-table-action ${selectedTable === table._id ? 'chosen' : ''}`} disabled={!selectable} onClick={() => selectTable(table)}>{order ? 'Continue open ticket' : table.state === 'reserved' && reservation?.status === 'seated' ? 'Start order' : table.state === 'available' ? 'Take order' : 'Table in service'}</button>{table.state !== 'available' && <button className="waiter-release-table" disabled={releasingTableId === table._id} onClick={() => void releaseTable(table)}>{releasingTableId === table._id ? 'Updating…' : 'Mark available'}</button>}</div>
        </article>;
      })}{filteredTables.length === 0 && <div className="waiter-empty"><span><Users size={20}/></span><b>{tables.length ? 'No tables match this filter' : 'No tables set up yet'}</b><p>{tables.length ? 'Choose another table status to see more of the floor.' : 'Ask a manager to add dining tables in Tables & QR.'}</p></div>}</div>}
    </section>
    <div className="waiter-floor-workspace">
      <section className="management-panel waiter-order-panel"><div className="management-panel-head"><div><span className="management-eyebrow">{selectedOrder ? 'OPEN TICKET' : 'NEW TICKET'}</span><h2>{selectedOrder ? `Continue ${selectedOrder.orderNumber}` : 'Take an order'}</h2><p>{selectedTable ? `Table ${tables.find((table) => table._id === selectedTable)?.name}` : 'Select a table above to enable ordering.'}</p></div><strong className="waiter-subtotal">{money(subtotal)}</strong></div>
        <div className="waiter-menu-toolbar"><label className="waiter-product-search"><Search size={16}/><input value={productSearch} onChange={(event) => setProductSearch(event.target.value)} placeholder="Search menu" aria-label="Search menu items"/></label><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="Filter by category"><option value="all">All categories</option>{categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}</select></div>
        <div className="waiter-products">{filteredProducts.map((product) => { const category = categories.find((item) => item._id === product.categoryId)?.name ?? 'Menu'; const quantity = quantities[product._id] ?? 0; return <article className={`waiter-product ${quantity ? 'in-ticket' : ''}`} key={product._id}><ProductImage src={product.imageUrl} category={category} name={product.name} className="waiter-dish-image"/><div className="waiter-product-copy"><b>{product.name}</b><small>{category} · GST {product.gstRateBps / 100}%</small><strong>{money(product.pricePaise)}</strong></div><div className="waiter-quantity">{quantity ? <div className="quantity-control"><button disabled={!selectedTable} aria-label={`Remove one ${product.name}`} onClick={() => changeQuantity(product._id, -1)}>−</button><span>{quantity}</span><button disabled={!selectedTable} aria-label={`Add one ${product.name}`} onClick={() => changeQuantity(product._id, 1)}>+</button></div> : <button className="waiter-add-button" disabled={!selectedTable} onClick={() => changeQuantity(product._id, 1)}>+ Add</button>}</div></article>; })}{filteredProducts.length === 0 && <div className="waiter-empty waiter-menu-empty"><span><Search size={18}/></span><b>{products.length ? 'No menu items found' : 'No available menu items'}</b><p>{products.length ? 'Try another search or category.' : 'Available products from this branch menu appear here.'}</p></div>}</div>
        {selectedProducts.length > 0 && <div className="waiter-cart"><label className="waiter-cooking-note">Cooking instructions<textarea value={cookingNotes} onChange={(event) => setCookingNotes(event.target.value)} placeholder="Less spicy, sauce on the side…" maxLength={500}/></label><div className="waiter-cart-footer"><span>{selectedProducts.reduce((sum, product) => sum + quantities[product._id], 0)} items · {money(subtotal)}</span><button className="primary-action" disabled={busy || !selectedTable} onClick={() => void placeOrder()}>{busy ? 'Sending…' : selectedOrder ? 'Update ticket & send KOT' : 'Send KOT to kitchen'}</button></div></div>}
      </section>
      <section className="management-panel waiter-reserve-panel"><div className="management-panel-head"><div><span className="management-eyebrow">GUEST BOOKINGS</span><h2>Reserve a table</h2><p>Reservations are branch-scoped and prevent overlapping bookings.</p></div></div><form className="stack-form" onSubmit={reserve}><label>Table<select value={reserveTable} onChange={(event) => setReserveTable(event.target.value)} required><option value="">Choose table</option>{tables.filter((table) => table.state !== 'occupied').map((table) => <option key={table._id} value={table._id}>{table.name} · {table.capacity} seats</option>)}</select></label><div className="waiter-reserve-fields"><label>Guest name<input value={guestName} onChange={(event) => setGuestName(event.target.value)} required maxLength={120}/></label><label>Phone<input value={phone} onChange={(event) => setPhone(event.target.value)} required maxLength={30}/></label><label>Party size<input type="number" min="1" max="100" value={guestCount} onChange={(event) => setGuestCount(event.target.value)} required/></label></div><div className="waiter-reserve-fields"><label><span><Clock3 size={13}/> From</span><input type="datetime-local" value={startsAt} min={localDateTimeValue(new Date(Date.now() + 60_000))} onChange={(event) => { const value = event.target.value; setStartsAt(value); const nextEnd = new Date(value).getTime() + 60 * 60_000; if (new Date(endsAt).getTime() <= new Date(value).getTime()) setEndsAt(localDateTimeValue(new Date(nextEnd))); }} required/></label><label><span><Clock3 size={13}/> Until</span><input type="datetime-local" value={endsAt} min={startsAt} onChange={(event) => setEndsAt(event.target.value)} required/></label></div><button className="primary-action" disabled={busy || !branchId}>{busy ? 'Saving…' : 'Save reservation'}</button></form></section>
    </div>
  </main>;
}
