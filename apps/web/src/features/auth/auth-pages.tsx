import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { apiGet, apiPost, ApiError } from '@/services/api';
import { useAuth } from './auth-context';

function AuthFrame({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <main className="auth-page"><div className="auth-brand"><span>R</span> restovia</div><section className="auth-card"><div className="auth-card-heading"><span className="auth-kicker">RESTAURANT OPERATIONS</span><h1>{title}</h1><p>{description}</p></div>{children}</section><p className="auth-footnote">Secure workspace access for your restaurant team.</p></main>;
}
function ErrorMessage({ message }: { message: string }) { return message ? <div className="form-error" role="alert">{message}</div> : null; }

export function LoginPage() {
  const { user, loading, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tenantSlug, setTenantSlug] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  if (!loading && user) return <Navigate to="/app" replace/>;
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError('');
    try { await login(email, password, tenantSlug.trim() || undefined); navigate('/app', { replace: true }); }
    catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Unable to sign in. Try again.'); }
    finally { setBusy(false); }
  };
  return <AuthFrame title="Welcome back" description="Sign in to your restaurant workspace."><form className="auth-form" onSubmit={submit}>
    <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(event)=>setEmail(event.target.value)} placeholder="you@restaurant.com"/></label>
    <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(event)=>setPassword(event.target.value)} placeholder="Your password"/></label>
    <label>Workspace URL <span className="optional-label">Optional</span><input value={tenantSlug} onChange={(event)=>setTenantSlug(event.target.value)} placeholder="e.g. urban-table"/></label>
    <ErrorMessage message={error}/><button className="auth-submit" disabled={busy}>{busy?'Signing in…':'Sign in'}</button>
    <div className="auth-links"><Link to="/forgot-password">Forgot password?</Link><span>New to Restovia? <Link to="/register">Create workspace</Link></span></div>
  </form></AuthFrame>;
}

export function RegisterPage() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', tenantName: '', tenantSlug: '' });
  const [error, setError] = useState(''); const [verificationUrl, setVerificationUrl] = useState(''); const [busy, setBusy] = useState(false);
  if (!loading && user) return <Navigate to="/app" replace/>;
  const update = (key: keyof typeof form, value: string) => setForm((current)=>({...current,[key]:value}));
  const submit = async (event: FormEvent) => { event.preventDefault(); setBusy(true); setError(''); try { const result=await register({...form,tenantSlug:form.tenantSlug.trim()||undefined}); setVerificationUrl(result.developmentVerificationUrl??''); } catch(reason) { setError(reason instanceof ApiError?reason.message:'Could not create the workspace.'); } finally { setBusy(false); } };
  if (verificationUrl) return <AuthFrame title="Check your email" description="We created your workspace. Verify your address to sign in."><div className="auth-success"><p>We sent a verification link to <b>{form.email}</b>.</p><a href={verificationUrl}>Open development verification link</a><button className="auth-submit" onClick={()=>navigate('/login')}>Continue to sign in</button></div></AuthFrame>;
  return <AuthFrame title="Create your workspace" description="Set up your restaurant and owner account."><form className="auth-form" onSubmit={submit}>
    <label>Your name<input autoComplete="name" required minLength={2} value={form.name} onChange={(event)=>update('name',event.target.value)}/></label>
    <label>Restaurant name<input required minLength={2} value={form.tenantName} onChange={(event)=>update('tenantName',event.target.value)} placeholder="Urban Table"/></label>
    <label>Workspace URL <span className="optional-label">Optional</span><input pattern="[a-z0-9]+(-[a-z0-9]+)*" value={form.tenantSlug} onChange={(event)=>update('tenantSlug',event.target.value.toLowerCase())} placeholder="urban-table"/></label>
    <label>Work email<input type="email" autoComplete="email" required value={form.email} onChange={(event)=>update('email',event.target.value)}/></label>
    <label>Password<input type="password" autoComplete="new-password" required minLength={12} value={form.password} onChange={(event)=>update('password',event.target.value)}/><small>Use at least 12 characters.</small></label>
    <ErrorMessage message={error}/><button className="auth-submit" disabled={busy}>{busy?'Creating workspace…':'Create workspace'}</button><p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
  </form></AuthFrame>;
}

export function VerifyEmailPage() {
  const [params] = useSearchParams(); const token=params.get('token'); const [message,setMessage]=useState('Verifying your email…'); const [error,setError]=useState(false);
  useEffect(()=>{if(!token){setError(true);setMessage('Verification link is missing.');return;} apiPost('/auth/verify-email',{token}).then(()=>setMessage('Your email is verified. You can now sign in.')).catch((reason)=>{setError(true);setMessage(reason instanceof ApiError?reason.message:'Verification failed.');});},[token]);
  return <AuthFrame title={error?'Link unavailable':'Email verification'} description={message}><div className="auth-success"><Link className="auth-submit link-button" to="/login">Go to sign in</Link><Link to="/resend-verification">Send another verification link</Link></div></AuthFrame>;
}

export function ResendVerificationPage() {
  const [email,setEmail]=useState('');const [url,setUrl]=useState('');const [sent,setSent]=useState(false);const [error,setError]=useState('');
  const submit=async(event:FormEvent)=>{event.preventDefault();setError('');try{const result=await apiPost<{developmentVerificationUrl?:string}>('/auth/resend-verification',{email});setUrl(result.developmentVerificationUrl??'');setSent(true);}catch(reason){setError(reason instanceof ApiError?reason.message:'Could not send the link.');}};
  return <AuthFrame title="Resend verification" description="We’ll send a fresh one-time link if the account needs verification."><form className="auth-form" onSubmit={submit}><label>Email address<input type="email" required value={email} onChange={(event)=>setEmail(event.target.value)}/></label><ErrorMessage message={error}/><button className="auth-submit">Send verification link</button>{sent&&<div className="auth-success"><p>If verification is pending, a link has been sent.</p>{url&&<a href={url}>Open development verification link</a>}</div>}<p className="auth-switch"><Link to="/login">Back to sign in</Link></p></form></AuthFrame>;
}

export function ForgotPasswordPage() {
  const [email,setEmail]=useState('');const [url,setUrl]=useState('');const [sent,setSent]=useState(false);const [error,setError]=useState('');
  const submit=async(event:FormEvent)=>{event.preventDefault();setError('');try{const result=await apiPost<{developmentResetUrl?:string}>('/auth/forgot-password',{email});setUrl(result.developmentResetUrl??'');setSent(true);}catch(reason){setError(reason instanceof ApiError?reason.message:'Could not request a reset.');}};
  return <AuthFrame title="Reset your password" description="We’ll send instructions if the email belongs to an account."><form className="auth-form" onSubmit={submit}><label>Email address<input type="email" required value={email} onChange={(event)=>setEmail(event.target.value)}/></label><ErrorMessage message={error}/><button className="auth-submit">Send reset instructions</button>{sent&&<div className="auth-success"><p>If the account exists, reset instructions have been sent.</p>{url&&<a href={url}>Open development reset link</a>}</div>}<p className="auth-switch"><Link to="/login">Back to sign in</Link></p></form></AuthFrame>;
}

export function ResetPasswordPage() {
  const [params]=useSearchParams();const token=params.get('token')??'';const [password,setPassword]=useState('');const [error,setError]=useState('');const [done,setDone]=useState(false);
  const submit=async(event:FormEvent)=>{event.preventDefault();setError('');try{await apiPost('/auth/reset-password',{token,password});setDone(true);}catch(reason){setError(reason instanceof ApiError?reason.message:'Could not reset the password.');}};
  return <AuthFrame title="Choose a new password" description="Your new password must have at least 12 characters.">{done?<div className="auth-success"><p>Password updated. Sign in with the new password.</p><Link className="auth-submit link-button" to="/login">Sign in</Link></div>:<form className="auth-form" onSubmit={submit}><label>New password<input type="password" required minLength={12} value={password} onChange={(event)=>setPassword(event.target.value)}/></label><ErrorMessage message={error}/><button className="auth-submit" disabled={!token}>Update password</button></form>}</AuthFrame>;
}

export function AcceptInvitationPage() {
  const [params]=useSearchParams();const token=params.get('token')??'';const {acceptInvitation}=useAuth();const navigate=useNavigate();
  const [invitation,setInvitation]=useState<{email:string;tenant:{name:string};role:string}|null>(null);const [name,setName]=useState('');const [password,setPassword]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);
  useEffect(()=>{if(token)apiGet<typeof invitation>(`/users/invitations/${encodeURIComponent(token)}`).then(setInvitation).catch((reason)=>setError(reason instanceof ApiError?reason.message:'This invite is unavailable.'));},[token]);
  const submit=async(event:FormEvent)=>{event.preventDefault();setBusy(true);setError('');try{await acceptInvitation({token,name,password});navigate('/app',{replace:true});}catch(reason){setError(reason instanceof ApiError?reason.message:'Could not accept this invitation.');}finally{setBusy(false);}};
  return <AuthFrame title="Join a restaurant team" description={invitation?`${invitation.tenant.name} invited you as ${invitation.role}.`:'Loading invitation details…'}>{invitation&&<form className="auth-form" onSubmit={submit}><label>Invited email<input type="email" readOnly value={invitation.email}/></label><label>Your name<input required minLength={2} value={name} onChange={(event)=>setName(event.target.value)}/></label><label>Create password<input type="password" required minLength={12} value={password} onChange={(event)=>setPassword(event.target.value)}/></label><ErrorMessage message={error}/><button className="auth-submit" disabled={busy}>{busy?'Joining…':'Accept invitation'}</button></form>}{!invitation&&error&&<ErrorMessage message={error}/>}</AuthFrame>;
}
