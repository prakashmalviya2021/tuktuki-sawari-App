import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
export const Route=createFileRoute('/_authenticated')({ssr:false,beforeLoad:async()=>{if(!import.meta.env['VITE_SUPABASE_URL']||!import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'])throw redirect({to:'/auth',search:{role:'rider'}});const {data}=await supabase.auth.getUser();if(!data.user)throw redirect({to:'/auth',search:{role:'rider'}});},component:()=> <Outlet/>});
