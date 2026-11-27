import { Link, useRouter } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { MoveUpRight, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from './language';
export function SiteHeader({signedIn}:{signedIn:boolean}){
 const {language,setLanguage,t}=useLanguage(); const router=useRouter(); const queryClient=useQueryClient();
 return <header className="site-header"><Link to="/" search={{role:undefined}} className="brand" aria-label="Tuktuki home"><span className="brand-symbol"><MoveUpRight /></span>tuktuki<span className="brand-dot">.</span></Link><div className="header-right"><div className="language-switch" aria-label="Language"><Button variant={language==='en'?'secondary':'ghost'} size="sm" onClick={()=>setLanguage('en')}>EN</Button><Button variant={language==='hi'?'secondary':'ghost'} size="sm" onClick={()=>setLanguage('hi')}>हिंदी</Button></div>{signedIn?<><Button variant="ghost" asChild><Link to="/app">{t('My Tuktuki','मेरा टुकटुकी')}</Link></Button><Button variant="ghost" onClick={async()=>{ await queryClient.cancelQueries();queryClient.clear();await supabase.auth.signOut();await router.navigate({to:'/auth',search:{role:'rider'},replace:true}); }}><LogOut />{t('Sign out','लॉग आउट')}</Button></>:<Button variant="ghost" asChild><Link to="/auth" search={{role:'rider'}}>{t('Sign in','लॉग इन')}<MoveUpRight /></Link></Button>}</div></header>;
}