import {useEffect,useState} from 'react';
import {authorizedFetch,baseUrl} from '../api/session';
import './Connections.css';
// Connected accounts (--connect=github,gitlab). Calls the API directly so the page also compiles when the
// routes are not in this project's typed schema.
type Link={configured:boolean;connected:boolean;login?:string;scopes?:string;connected_at?:number;url?:string};
const labels:Record<string,string>={github:'GitHub',gitlab:'GitLab'};
const call=async(method:string,path:string)=>(await authorizedFetch(new Request(baseUrl+path,{method,headers:{'Content-Type':'application/json'},body:method==='GET'?undefined:'{}'}))).json();
export default function Connections(){const [links,setLinks]=useState<Record<string,Link>|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState('');
 async function load(){try{setLinks(await call('GET','/auth/connections'));}catch(e){setError((e as Error).message);}}
 useEffect(()=>{void load();},[]);
 async function connect(provider:string){setBusy(provider);setError('');try{const {authorize_url}=await call('POST',`/auth/connections/${provider}/start`);window.location.assign(authorize_url);}catch(e){setError((e as Error).message);setBusy('');}}
 async function disconnect(provider:string){setBusy(provider);setError('');try{setLinks(await call('DELETE',`/auth/connections/${provider}`));}catch(e){setError((e as Error).message);}finally{setBusy('');}}
 return <section className="connections-page"><h1 className="connections-title">Connected accounts</h1><p className="connections-help">Connect an account so this system can create repositories and push code for you. Tokens are stored encrypted and are never shown in the browser.</p>{error&&<p className="connections-error" role="alert">{error}</p>}
 {links===null?<p className="connections-status" role="status">Loading…</p>:Object.entries(links).map(([provider,link])=>{const label=labels[provider]||provider;return <div className="connections-row" key={provider}><h2 className="connections-provider">{label}{link.url&&<span className="connections-server"> ({link.url.replace(/^https?:\/\//,'')})</span>}</h2>{!link.configured?<p className="connections-status">{label} connection is not configured on this system yet.</p>:link.connected?<><p className="connections-status">Connected as <strong className="connections-login">@{link.login}</strong></p><button className="connections-disconnect" onClick={()=>disconnect(provider)} disabled={busy===provider}>Disconnect</button></>:<><p className="connections-status">Not connected</p><button className="connections-connect" onClick={()=>connect(provider)} disabled={busy===provider}>Connect {label}</button></>}</div>;})}
 </section>;}
