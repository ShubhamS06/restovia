import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, CircleAlert, QrCode, RefreshCw, Users, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { apiDelete, apiGet, apiPatch, apiPost, ApiError } from '@/services/api';
import './tables-page.css';

type Branch = { _id: string; name: string };
type TableState = 'available' | 'occupied' | 'reserved';
type Table = { _id: string; branchId: string; name: string; section: string; capacity: number; state: TableState; active: boolean };
const stateLabels: Record<TableState, string> = { available: 'Available', occupied: 'Occupied', reserved: 'Reserved / held' };

export function TablesPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState('');
  const [tables, setTables] = useState<Table[]>([]);
  const [name, setName] = useState('');
  const [section, setSection] = useState('');
  const [capacity, setCapacity] = useState('2');
  const [qrUrl, setQrUrl] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [savingTableId, setSavingTableId] = useState('');

  const loadBranches = useCallback(async () => {
    try {
      const list = await apiGet<Branch[]>('/branches');
      setBranches(list);
      if (!branchId && list[0]) setBranchId(list[0]._id);
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not load branches.'); }
  }, [branchId]);
  useEffect(() => { void loadBranches(); }, [loadBranches]);

  const loadTables = useCallback(async () => {
    if (!branchId) { setTables([]); return; }
    try { setTables(await apiGet<Table[]>(`/tables?branchId=${encodeURIComponent(branchId)}`)); setError(''); }
    catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not load tables.'); }
  }, [branchId]);
  useEffect(() => { void loadTables(); }, [loadTables]);

  const create = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      await apiPost('/tables', { branchId, name, section, capacity: Number(capacity) });
      setName(''); setSection(''); setCapacity('2'); setNotice('Table added.'); await loadTables();
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not add table.'); }
    finally { setBusy(false); }
  };

  const updateState = async (table: Table, state: TableState) => {
    if (state === table.state) return;
    setSavingTableId(table._id); setError(''); setNotice('');
    try {
      const updated = await apiPatch<Table>(`/tables/${table._id}`, { state });
      setTables((current) => current.map((entry) => entry._id === table._id ? updated : entry));
      setNotice(`${table.name} is now ${stateLabels[state].toLowerCase()}.`);
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not update table status.'); }
    finally { setSavingTableId(''); }
  };

  const makeQr = async (tableId: string) => {
    try { const result = await apiPost<{ url: string }>(`/tables/${tableId}/qr-link`, {}); setQrUrl(result.url); }
    catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not generate a QR ordering link.'); }
  };
  const remove = async (table: Table) => {
    if (!window.confirm(`Remove ${table.name}? This is only available while the table is free.`)) return;
    try { await apiDelete(`/tables/${table._id}`); setNotice(`${table.name} removed.`); await loadTables(); }
    catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not remove table.'); }
  };

  const count = (state: TableState) => tables.filter((table) => table.active && table.state === state).length;
  return <main className="management-page phase3-page tables-workspace">
    <div className="management-heading"><div><span className="management-eyebrow">FLOOR MANAGEMENT</span><h1>Tables & QR</h1><p>Manage table availability, reservations and customer ordering links.</p></div><div className="tables-heading-actions"><label className="branch-filter-label"><span>Branch</span><select className="branch-filter" value={branchId} onChange={(event) => setBranchId(event.target.value)} aria-label="Select branch">{branches.map((branch) => <option key={branch._id} value={branch._id}>{branch.name}</option>)}</select></label><button className="orders-icon-button" onClick={() => void loadTables()} aria-label="Refresh tables"><RefreshCw size={16}/></button></div></div>
    {error && <div className="form-error page-error" role="alert"><CircleAlert size={16}/>{error}</div>}{notice && <div className="form-notice tables-notice" role="status"><Check size={16}/>{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message"><X size={14}/></button></div>}
    <div className="table-state-summary"><article><span>Available</span><strong>{count('available')}</strong></article><article><span>Occupied</span><strong>{count('occupied')}</strong></article><article><span>Reserved / held</span><strong>{count('reserved')}</strong></article></div>
    <section className="management-panel tables-floor"><div className="management-panel-head"><div><h2>Floor layout</h2><p>Open orders control occupied tables. Update availability or place a manual hold here.</p></div><span className="tables-count">{tables.filter((table) => table.active).length} active</span></div>
      {tables.length ? <div className="table-grid">{tables.map((table) => <article className={`table-card table-${table.state}`} key={table._id}><div className="table-top"><span className="table-number">{table.name}</span><span className={`table-state state-${table.state}`}>{stateLabels[table.state]}</span></div><p className="table-card-meta"><span>{table.section || 'Main floor'}</span><span><Users size={14}/> {table.capacity} seats</span></p>
        <label className="table-status-label">Table status<select className="table-state-control" value={table.state} disabled={savingTableId === table._id || table.state === 'occupied'} onChange={(event) => void updateState(table, event.target.value as TableState)} aria-label={`Update ${table.name} status`}><option value="available">Available</option><option value="reserved">Reserved / held</option><option value="occupied">Occupied by open order</option></select></label>
        <p className="table-state-help">{table.state === 'occupied' ? 'This clears when its order is completed or cancelled.' : 'A reservation may prevent freeing this table.'}</p>
        <div className="table-card-actions"><button className="secondary-action" onClick={() => void makeQr(table._id)}><QrCode size={15}/> QR ordering</button>{table.state === 'available' && <button className="text-button danger-text" onClick={() => void remove(table)}>Remove</button>}</div>
      </article>)}</div> : <div className="orders-empty"><span><Users size={20}/></span><h3>No tables in this branch yet</h3><p>Add a table below to start tracking floor availability and creating QR ordering links.</p></div>}
    </section>
    <section className="management-panel"><div className="management-panel-head"><div><h2>Add table</h2><p>Choose a short label that staff can call out.</p></div></div><form className="management-form-grid" onSubmit={create}><label>Table name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="T01" maxLength={40} required/></label><label>Section<input value={section} onChange={(event) => setSection(event.target.value)} placeholder="Patio" maxLength={60}/></label><label>Seats<input type="number" min="1" max="100" value={capacity} onChange={(event) => setCapacity(event.target.value)} required/></label><button className="primary-action" disabled={busy || !branchId}>{busy ? 'Adding…' : 'Add table'}</button></form></section>
    {qrUrl && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setQrUrl(''); }}><section className="management-panel qr-modal" role="dialog" aria-modal="true" aria-labelledby="table-qr-title"><button className="text-button" onClick={() => setQrUrl('')}>Close</button><h2 id="table-qr-title">Customer table ordering</h2><QRCodeSVG value={qrUrl} size={240} level="M"/><p>{qrUrl}</p><button className="secondary-action" onClick={() => void navigator.clipboard.writeText(qrUrl)}>Copy link</button><button className="primary-action" onClick={() => window.print()}>Print QR</button></section></div>}
  </main>;
}
