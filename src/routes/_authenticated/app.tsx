import { createFileRoute, Link, Outlet } from '@tanstack/react-router';
import { CarFront, Wallet, User } from 'lucide-react';
import { useLanguage } from '@/components/language';
import { BroadcastBar } from '@/components/broadcast-bar';
export const Route=createFileRoute('/_authenticated/app')({head:()=>({meta:[{title:'My Tuktuki'},{name:'description',content:'Book rides, check your wallet and manage your Tuktuki profile.'},{property:'og:title',content:'My Tuktuki'},{property:'og:description',content:'Book rides, wallet and profile.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),component:AppLayout});
function AppLayout(){const {t}=useLanguage();const tabs=[{to:'/app' as const,icon:CarFront,l:t('Book Ride','सफर')},{to:'/app/wallet' as const,icon:Wallet,l:t('My Wallet','बटुआ')},{to:'/app/profile' as const,icon:User,l:t('My Profile','मेरी प्रोफ़ाइल')}];
return <div className="app-shell"><div className="app-content"><BroadcastBar/><Outlet/></div><nav className="bottom-nav" aria-label="Main">{tabs.map(x=><Link key={x.to} to={x.to} activeOptions={{exact:true}} activeProps={{className:'active'}}><x.icon/><span>{x.l}</span></Link>)}</nav></div>;}
