import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { profileSaveSchema, isDuplicateMobile, isPhoneLogin } from '@/lib/profile-rules';

export const updateMyProfile = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(profileSaveSchema)
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    const email = authUser?.user?.email;
    const phoneLogin = isPhoneLogin(email);
    const currentPhone = phoneLogin && typeof email === 'string' ? email.split('@')[0] : null;
    const { data: row } = await supabaseAdmin.from('profiles').select('phone').eq('id', context.userId).maybeSingle();
    const names = { first_name: data.first_name.trim(), last_name: data.last_name.trim(), emergency_phone: data.emergency_phone || null, updated_at: new Date().toISOString() };
    const fail = (msg: string, dup = false) => { console.error('profile save failed', msg); return { saved: false, error: dup ? 'duplicate_mobile' : 'unavailable' } as const; };

    // Mobile change for phone-login accounts: move the Auth login first so phone sign-in keeps working.
    if (phoneLogin && data.phone && data.phone !== currentPhone) {
      const { data: existing } = await supabaseAdmin.from('profiles').select('id').eq('phone', data.phone).neq('id', context.userId).maybeSingle();
      if (existing) return fail('duplicate', true);
      const edit = { ...data, last_name: names.last_name || '-', revision: crypto.randomUUID() };
      const { error } = await supabaseAdmin.auth.admin.updateUserById(context.userId, { email: `${data.phone}@tuktuki.local`, email_confirm: true, user_metadata: { ...authUser?.user?.user_metadata, profile_edit: edit } });
      if (error) return fail(error.message, isDuplicateMobile(error));
    }
    const phone = phoneLogin ? (data.phone || currentPhone || 'admin') : (row?.phone ?? 'admin');
    const { error } = await supabaseAdmin.from('profiles').upsert({ id: context.userId, phone, ...names });
    if (error) return fail(error.message, isDuplicateMobile(error));
    return { saved: true } as const;
  });
