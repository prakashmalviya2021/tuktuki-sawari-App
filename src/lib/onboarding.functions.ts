import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Database } from '@/integrations/supabase/types';

export const getSignupData = createServerFn({ method: 'GET' }).handler(async () => {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'] || process.env['VITE_SUPABASE_PUBLISHABLE_KEY'];
  const url = process.env['SUPABASE_URL'] || process.env['VITE_SUPABASE_URL'];
  if (!key || !url) return { fields: [], catalog: [], ads: [] };
  
  const client = createClient<Database>(url, key, { 
    auth: { persistSession: false, autoRefreshToken: false }, 
    global: { 
      fetch: (input, init) => { 
        const headers = new Headers(init?.headers); 
        if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization'); 
        headers.set('apikey', key); 
        return fetch(input, { ...init, headers }); 
      } 
    } 
  });

  const [fields, catalog, ads] = await Promise.all([
    client.from('form_field_config').select('*').order('sort_order'),
    client.from('vehicle_catalog').select('*').order('make').range(0, 999),
    client.from('advertisements').select('id,banner_url,headline,details,destination_link,target_app,target_city,target_latitude,target_longitude,target_radius_km').eq('status', 'active').order('sort_order').order('created_at', { ascending: false })
  ]);

  if (fields.error || catalog.error || ads.error) {
    console.error('Data load error:', fields.error || catalog.error || ads.error);
    return { fields: [], catalog: [], ads: [] };
  }

  // इमेज URL तैयार करना (पब्लिक बकेट और साइन्ड दोनों का सपोर्ट)
  const resolvedAds = await Promise.all((ads.data ?? []).map(async (a) => {
    if (!a.banner_url || a.banner_url === 'text' || /^https?:\/\//.test(a.banner_url)) return a;
    try {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const { data: s } = await supabaseAdmin.storage.from('ad-banners').createSignedUrl(a.banner_url, 86400);
      if (s?.signedUrl) return { ...a, banner_url: s.signedUrl };
    } catch {}
    const { data: p } = client.storage.from('ad-banners').getPublicUrl(a.banner_url);
    return { ...a, banner_url: p?.publicUrl || a.banner_url };
  }));

  return { 
    fields: fields.data ?? [], 
    catalog: catalog.data ?? [], 
    ads: resolvedAds.filter((a): a is NonNullable<typeof a> => a !== null) 
  };
});

export const saveDriverSignup = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ values: z.record(z.string(),z.string()), terms: z.boolean(), documents: z.array(z.object({ document_type: z.enum(['RC','Aadhaar','Driving License','Insurance','PAN','Fitness','Permit']), document_number: z.string().optional(), file_url: z.string().optional(), expiry_date: z.string().optional() })) })).handler(async ({ data, context }) => {
  const { data: driver, error: roleError } = await context.supabase.rpc('has_role',{ _user_id: context.userId, _role: 'driver' });
  if (roleError || !driver) throw new Error('Driver account required');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { error } = await supabaseAdmin.rpc('submit_driver_onboarding', { driver_user_id: context.userId, payload: data });
  if (error) throw new Error(error.message);
  return { saved: true };
});
