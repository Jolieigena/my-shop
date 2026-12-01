import './ResetPassword.css';
import {FormEvent,useState} from 'react';
import {Link,Navigate,useSearchParams} from 'react-router-dom';
import {forgotPassword,resetPassword} from '../api/session';
import {authConfig} from '../auth-config';
// Password reset (--password-reset). Reset links (by email, or created by an administrator) open this page with ?token=.
// Without a token: --password-reset=email asks for the email address; --password-reset=admin explains who to ask.
export default function ResetPassword(){
 const [params]=useSearchParams();const token=params.get('token')||'';
 const [error,setError]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false);
 if(authConfig.reset==='off')return <Navigate to="/login" replace/>;
 async function choose(e:FormEvent<HTMLFormElement>){e.preventDefault();const data=new FormData(e.currentTarget);const password=String(data.get('password')),confirm=String(data.get('confirm'));if(password!==confirm){setError('The passwords do not match.');return;}setBusy(true);setError('');try{await resetPassword(token,password);setDone(true);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 async function request(e:FormEvent<HTMLFormElement>){e.preventDefault();const data=new FormData(e.currentTarget);setBusy(true);setError('');try{await forgotPassword(String(data.get('email')));setDone(true);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 const back=<p className="reset-switch"><Link className="reset-link" to="/login">Back to sign in</Link></p>;
 if(token)return <main className="reset"><h1 className="reset-title">Choose a new password</h1>{done?<p className="reset-done" role="status">Your password has been changed. Sign in with your new password.</p>:<form className="reset-form" onSubmit={choose}><label className="reset-label">New password<input className="reset-input" name="password" type="password" autoComplete="new-password" required minLength={15} maxLength={128}/></label><label className="reset-label">Confirm new password<input className="reset-input" name="confirm" type="password" autoComplete="new-password" required minLength={15} maxLength={128}/></label>{error&&<p className="reset-error" role="alert">{error}</p>}<button className="reset-submit" disabled={busy}>Change password</button></form>}{back}</main>;
 if(authConfig.reset==='email')return <main className="reset"><h1 className="reset-title">Forgot your password?</h1>{done?<p className="reset-done" role="status">If an account uses that address, we have sent it a link to choose a new password. The link works for one hour.</p>:<form className="reset-form" onSubmit={request}><p className="reset-help">Enter the email address you sign in with. We will send you a link to choose a new password.</p><label className="reset-label">Email<input className="reset-input" name="email" type="email" autoComplete="email" required maxLength={254}/></label>{error&&<p className="reset-error" role="alert">{error}</p>}<button className="reset-submit" disabled={busy}>Send reset link</button></form>}{back}</main>;
 return <main className="reset"><h1 className="reset-title">Forgot your password?</h1><p className="reset-help">Ask an administrator of this system for a password reset link. Open the link they send you to choose a new password.</p>{back}</main>;
}
