import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiGet, apiPatch, ApiError } from '@/services/api';
import { useAuth } from '@/features/auth/auth-context';

type Tenant = { name: string; slug: string; status: string; timeZone: string; currency: string; updatedAt: string };
export function TenantPage() {
  const { reloadProfile }=useAuth();const [tenant,setTenant]=useState<Tenant|null>(null);const [name,setName]=useState('');const [timeZone,setTimeZone]=useState('Asia/Kolkata');const [error,setError]=useState('');const [notice,setNotice]=useState('');const [busy,setBusy]=useState(false);
  const load=useCallback(async()=>{try{const data=await apiGet<Tenant>('/tenants/current');setTenant(data);setName(data.name);setTimeZone(data.timeZone);setError('');}catch(reason){setError(reason instanceof ApiError?reason.message:'Could not load the workspace.');}},[]);
  useEffect(()=>{void load();},[load]);
  const submit=async(event:FormEvent)=>{event.preventDefault();setBusy(true);setError('');try{await apiPatch('/tenants/current',{name,timeZone});await reloadProfile();setNotice('Workspace settings saved.');await load();}catch(reason){setError(reason instanceof ApiError?reason.message:'Could not save workspace settings.');}finally{setBusy(false);}};
  return <main className="management-page"><div className="management-heading"><div><span className="management-eyebrow">WORKSPACE ADMIN</span><h1>Organization</h1><p>Manage your restaurant workspace profile and regional settings.</p></div><span className={`status-chip ${tenant?.status==='active'?'good':''}`}>{tenant?.status??'Loading'}</span></div>
    {error&&<div className="form-error page-error">{error}</div>}{notice&&<div className="form-notice">{notice}</div>}
    {tenant&&<><section className="management-panel"><div className="management-panel-head"><div><h2>Restaurant profile</h2><p>Workspace URL is fixed at creation and can be changed after verification.</p></div></div><form className="management-form-grid" onSubmit={submit}><label>Restaurant name<input required minLength={2} value={name} onChange={(event)=>setName(event.target.value)}/></label><label>Workspace URL<input disabled value={tenant.slug}/></label><label>Time zone<input required value={timeZone} onChange={(event)=>setTimeZone(event.target.value)}/></label><label>Currency<input disabled value={tenant.currency}/></label><button className="primary-action" disabled={busy}>{busy?'Saving…':'Save workspace'}</button></form></section>
      <section className="management-panel"><div className="management-panel-head"><div><h2>Workspace details</h2><p>Current tenant-scoped profile.</p></div></div><div className="detail-grid"><div><span>Workspace ID</span><code>{tenant.slug}</code></div><div><span>Account status</span><b>{tenant.status}</b></div><div><span>Last updated</span><b>{new Date(tenant.updatedAt).toLocaleString()}</b></div></div></section></>}
  </main>;
}
