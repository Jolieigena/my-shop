import './SignInCallback.css';
import {useEffect,useRef,useState} from 'react';
import {Link,useNavigate,useSearchParams} from 'react-router-dom';
import {finishSignIn} from '../api/session';
import type {Provider} from '../auth-config';
// GitHub or GitLab sends people back here after "Sign in with …" (--connect-signin=on). It shares the callback
// address with connecting an account; App.tsx shows this page only when this tab started a sign-in.
const labels:Record<Provider,string>={github:'GitHub',gitlab:'GitLab'};
export default function SignInCallback({provider}:{provider:Provider}){const [params]=useSearchParams();const navigate=useNavigate();const [error,setError]=useState('');const sent=useRef(false);const label=labels[provider];
 useEffect(()=>{if(sent.current)return;sent.current=true;
  if(params.get('error')){sessionStorage.removeItem('huza.provider-signin');setError(params.get('error')==='access_denied'?`You cancelled signing in with ${label}.`:`${label} could not complete the sign-in.`);return;}
  const code=params.get('code'),state=params.get('state');if(!code||!state){setError(`This page needs the code ${label} sends back. Start again from the sign-in page.`);return;}
  // The state is single use, so this request must run once (the ref guards against a double effect).
  finishSignIn(provider,code,state).then(()=>navigate('/',{replace:true})).catch(e=>setError((e as Error).message));},[params,navigate,provider,label]);
 return <main className="signin-callback">{error?<><h1 className="signin-callback-title">Not signed in</h1><p className="signin-callback-error" role="alert">{error}</p><Link className="signin-callback-back" to="/login">Back to sign in</Link></>:<p className="signin-callback-status" role="status">Signing you in with {label}…</p>}</main>;}
