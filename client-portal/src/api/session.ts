import {authConfig} from '../auth-config';
export const baseUrl = (import.meta as ImportMeta & {env:Record<string,string>}).env.VITE_GATEWAY_URL || '';
// The sign-in identifier: an email address with --login=email, otherwise a username.
const identify=(value:string)=>authConfig.login==='email'?{email:value}:{username:value};
type Tokens = {access_token:string};
const key='huza.session';
export function session():Tokens|null {try{return JSON.parse(sessionStorage.getItem(key)||'null');}catch{return null;}}
function clear(){sessionStorage.removeItem(key);window.dispatchEvent(new Event('session-change'));}
function save(tokens:Tokens){sessionStorage.setItem(key,JSON.stringify({access_token:tokens.access_token}));window.dispatchEvent(new Event('session-change'));}
const post=(path:string,body:object)=>fetch(baseUrl+path,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,browser:true})});
export async function logout(){try{const r=await post('/auth/logout',{});if(!r.ok)throw Error('Sign-out failed. Please retry.');clear();}catch(e){window.alert((e as Error).message);}}
export async function login(identifier:string,password:string){const response=await post('/auth/login',{...identify(identifier),password});if(!response.ok)throw Error(response.status===429?'Too many sign-in attempts. Please retry later.':'Login failed');save(await response.json());}
export async function signup(identifier:string,password:string){const response=await post('/auth/signup',{...identify(identifier),password});if(!response.ok){let message='Sign-up failed ('+response.status+')';try{const body=await response.json();message=body.error||message;}catch{}throw Error(response.status===429?'Too many new accounts from this network. Please retry later.':message);}save(await response.json());}
async function failure(response:Response,fallback:string){let message=fallback;try{const body=await response.json();message=body.error||message;}catch{}return Error(response.status===429?'Too many requests. Please retry later.':message);}
// Password reset (--password-reset): ask for a link by email, or use a link's one-time token to set a new password.
export async function forgotPassword(email:string){const response=await post('/auth/forgot-password',{email});if(!response.ok)throw await failure(response,'The request failed ('+response.status+')');}
export async function resetPassword(token:string,password:string){const response=await post('/auth/reset-password',{token,password});if(!response.ok)throw await failure(response,'The password could not be changed ('+response.status+')');}
// Sign in with GitHub or GitLab (--connect-signin=on). The state is kept in this tab, and the callback must bring the
// same one back, so nobody can finish a sign-in this browser did not start.
const pendingKey='huza.provider-signin';
export function pendingSignIn(provider:string){try{return JSON.parse(sessionStorage.getItem(pendingKey)||'null')?.provider===provider;}catch{return false;}}
export async function startSignIn(provider:string){const response=await post(`/auth/connections/${provider}/signin/start`,{});if(!response.ok)throw await failure(response,'Sign-in is not available right now ('+response.status+')');const {authorize_url,state}=await response.json();sessionStorage.setItem(pendingKey,JSON.stringify({provider,state}));window.location.assign(authorize_url);}
export async function finishSignIn(provider:string,code:string,state:string){let pending:{provider?:string;state?:string}|null=null;try{pending=JSON.parse(sessionStorage.getItem(pendingKey)||'null');}catch{}sessionStorage.removeItem(pendingKey);if(!pending||pending.provider!==provider||pending.state!==state)throw Error('This sign-in was not started here. Please try again.');const response=await post(`/auth/connections/${provider}/signin`,{code,state});if(!response.ok)throw await failure(response,'Sign-in failed ('+response.status+')');save(await response.json());}
let refreshing:Promise<void>|null=null;
async function refresh(expectedToken:string){const run=async()=>{
 // A delayed 401 (or a queued lock) may refer to a token already replaced.
 // Rotating again would invalidate the access token used by in-flight retries.
 if(session()?.access_token!==expectedToken)return;
 const response=await post('/auth/refresh',{});if(!response.ok){if(response.status===401)clear();throw Error(response.status===401?'Your session expired. Please sign in.':'Authentication is temporarily unavailable.');}save(await response.json());};if(navigator.locks)await navigator.locks.request('huza-refresh',run);else await run();}
export async function authorizedFetch(input:Request){
 const run=(token?:string)=>{const req=input.clone();const headers=new Headers(req.headers);if(token)headers.set('Authorization','Bearer '+token);return fetch(new Request(req,{headers,credentials:'include'}));};
 const token=session()?.access_token;
 let response=await run(token);
 if(response.status===401&&token&&session()){
  if(session()?.access_token===token){refreshing ||= refresh(token).finally(()=>{refreshing=null;});await refreshing;}
  response=await run(session()?.access_token);
 }
 if(!response.ok){let message='Request failed ('+response.status+')';try{const body=await response.json();message=body.error||body.detail||message;}catch{}throw Error(String(message));}
 return response;
}
