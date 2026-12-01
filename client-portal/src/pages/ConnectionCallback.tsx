import {useEffect,useRef,useState} from 'react';
import {Link,useNavigate,useSearchParams} from 'react-router-dom';
import {authorizedFetch,baseUrl} from '../api/session';
import type {Provider} from '../auth-config';
import './ConnectionCallback.css';
// GitHub or GitLab sends people back here after they approve (or cancel) the connection.
const labels:Record<Provider,string>={github:'GitHub',gitlab:'GitLab'};
export default function ConnectionCallback({provider}:{provider:Provider}){const [params]=useSearchParams();const navigate=useNavigate();const [error,setError]=useState('');const sent=useRef(false);const label=labels[provider];
 useEffect(()=>{if(sent.current)return;sent.current=true;
  if(params.get('error')){setError(params.get('error')==='access_denied'?`You cancelled the ${label} connection.`:`${label} could not complete the connection.`);return;}
  const code=params.get('code'),state=params.get('state');if(!code||!state){setError(`This page needs the code ${label} sends back. Start again from Connected accounts.`);return;}
  // The state is single use, so this request must run once (the ref guards against a double effect).
  authorizedFetch(new Request(baseUrl+`/auth/connections/${provider}/callback`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,state})})).then(()=>navigate('/connections',{replace:true})).catch(e=>setError((e as Error).message));},[params,navigate,provider,label]);
 return <section className="connection-callback">{error?<><h1 className="connection-callback-title">{label} not connected</h1><p className="connection-callback-error" role="alert">{error}</p><Link className="connection-callback-back" to="/connections">Back to connected accounts</Link></>:<p className="connection-callback-status" role="status">Connecting your {label} account…</p>}</section>;}
