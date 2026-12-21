import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Store } from 'lucide-react';
import { apiGet, apiPost, ApiError } from '@/services/api';
import { useAuth } from './auth-context';
import { BrandMark } from '@/components/brand-mark';

function AuthFrame({ title, description, greeting, variant, children }: { title: string; description: string; greeting?: string; variant?: 'register'; children: ReactNode }) {
  return <main className="auth-page"><section className={`auth-shell${variant ? ` auth-${variant}-shell` : ''}`}>
    <aside className="auth-story" aria-label="Restrovia restaurant operations platform">
      <Link className="auth-brand" to="/login"><BrandMark size={40}/><span>restro<span>via</span></span></Link>
      <div className="auth-story-copy"><span className="auth-story-kicker">A calmer way to run service</span><h2>Good service<br/><em>starts behind</em><br/>the scenes.</h2><p>One clear view of your menu, team, tables and daily numbers — built for the pace of a real restaurant.</p></div>
      <div className="auth-visual" aria-hidden="true"><div className="auth-orbit auth-orbit-one"/><div className="auth-orbit auth-orbit-two"/><div className="auth-plate"><span className="auth-plate-ring"/><span className="auth-food food-one"/><span className="auth-food food-two"/><span className="auth-food food-three"/><span className="auth-herb">✦</span></div><div className="auth-ticket auth-ticket-top"><span>TABLE 08</span><b>Service is flowing</b><i><i/></i></div><div className="auth-ticket auth-ticket-bottom"><span>TONIGHT'S PACE</span><b>Orders, in sync <span>↗</span></b></div><span className="auth-spark auth-spark-a">✳</span><span className="auth-spark auth-spark-b">✦</span></div>
      <div className="auth-story-foot"><span className="auth-live-dot"/>Built for the people who make every meal matter</div>
    </aside>
    <div className="auth-panel"><div className="auth-mobile-brand"><BrandMark size={34}/><b>restro<span>via</span></b></div><div className="auth-card"><div className="auth-card-heading"><span className="auth-kicker">YOUR RESTAURANT, IN RHYTHM</span>{greeting && <span className="auth-greeting">{greeting}</span>}<h1>{title}</h1><p>{description}</p></div>{children}</div><p className="auth-footnote">Protected workspace access <span>·</span> Made for hospitality</p></div>
  </section></main>;
}
function ErrorMessage({ message }: { message: string }) { return message ? <div className="form-error" role="alert">{message}</div> : null; }

export function LoginPage() {
  const { user, loading, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tenantSlug, setTenantSlug] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  return <AuthFrame greeting={`Hello! ${greeting}`} title="Sign in to your account" description="Your restaurant workspace is ready when you are."><form className="auth-form login-form" onSubmit={submit}>
    <label className="login-field"><span>Email address</span><div className="login-input-wrap"><Mail size={17} aria-hidden="true"/><input type="email" autoComplete="email" required value={email} onChange={(event)=>setEmail(event.target.value)} placeholder="you@restaurant.com"/></div></label>
    <label className="login-field"><span className="login-label-row"><span>Password</span><Link to="/forgot-password">Forgot password?</Link></span><div className="login-input-wrap"><LockKeyhole size={17} aria-hidden="true"/><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(event)=>setPassword(event.target.value)} placeholder="Enter your password"/><button className="password-visibility" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={()=>setShowPassword((visible)=>!visible)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label>
    <details className="login-workspace-details"><summary><Store size={15}/> Sign in to a specific workspace <span>Optional</span></summary><label className="login-field login-workspace-field"><span>Workspace URL</span><div className="login-input-wrap"><Store size={17} aria-hidden="true"/><input value={tenantSlug} onChange={(event)=>setTenantSlug(event.target.value)} placeholder="e.g. urban-table"/></div></label></details>
    <ErrorMessage message={error}/><button className="auth-submit login-submit" disabled={busy}><span>{busy?'Signing in…':'Sign in to workspace'}</span>{!busy && <ArrowRight size={17}/>}</button>
    <div className="login-create"><span>New to Restrovia?</span><Link to="/register">Create a workspace <ArrowRight size={14}/></Link></div>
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
  return <AuthFrame variant="register" title="Create your workspace" description="Set up your restaurant and owner account."><form className="auth-form register-form" onSubmit={submit}>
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
