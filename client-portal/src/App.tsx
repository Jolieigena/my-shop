import {useEffect,useState,ReactNode} from 'react';
import {Navigate,Route,Routes} from 'react-router-dom';
import {pendingSignIn,session} from './api/session';
import Layout from './components/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ResetPassword from './pages/ResetPassword';
import Connections from './pages/Connections';
import ConnectionCallback from './pages/ConnectionCallback';
import SignInCallback from './pages/SignInCallback';
import {authConfig} from './auth-config';
import Access from './pages/Access';
import ApiKeys from './pages/ApiKeys';
import {pageRoutes} from './pages/routes';
import {templateRoutes} from './template-routes';
import './App.css';
function Protected({children}:{children:ReactNode}){const [active,setActive]=useState(!!session());useEffect(()=>{const update=()=>setActive(!!session());window.addEventListener('session-change',update);return ()=>window.removeEventListener('session-change',update);},[]);return active?<Layout>{children}</Layout>:<Navigate to="/login" replace/>;}
export default function App(){return <Routes>{templateRoutes}<Route path="/login" element={<Login/>}/><Route path="/signup" element={<Signup/>}/>{authConfig.reset!=='off'&&<Route path="/reset-password" element={<ResetPassword/>}/>}{authConfig.connect.length>0&&<Route path="/connections" element={<Protected><Connections/></Protected>}/>}{authConfig.connect.map(p=><Route key={p} path={`/${p}/callback`} element={pendingSignIn(p)?<SignInCallback provider={p}/>:<Protected><ConnectionCallback provider={p}/></Protected>}/>)}<Route path="/access" element={<Protected><Access/></Protected>}/><Route path="/integrations" element={<Protected><ApiKeys/></Protected>}/><Route path="/" element={<Protected><Home/></Protected>}/>{pageRoutes.map(({path,Page})=><Route key={path} path={path} element={<Protected><Page/></Protected>}/>)}<Route path="*" element={<Navigate to="/" replace/>}/></Routes>;}
