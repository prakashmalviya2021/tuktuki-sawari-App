import { createMiddleware } from '@tanstack/react-start';
import { supabase } from '@/integrations/supabase/client';
export const attachAuthToken=createMiddleware({type:'function'}).client(async({next})=>{
 if(!import.meta.env['VITE_SUPABASE_URL']||!import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY']) return next({headers:{}});
 const {data}=await supabase.auth.getSession();
 return next({headers:data.session?{Authorization:`Bearer ${data.session.access_token}`}:{}});
});