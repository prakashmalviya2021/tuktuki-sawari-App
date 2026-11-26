import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

// Public: forgot password via mobile + date of birth (no SMS cost).
export const resetPasswordWithDob = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ phone: z.string().regex(/^\d{10}$/), dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), password: z.string().min(6).max(72) }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: p } = await supabaseAdmin.from('profiles').select('id,dob').eq('phone', data.phone).maybeSingle();
    if (!p || !p.dob || p.dob !== data.dob) return { ok: false as const };
    const { error } = await supabaseAdmin.auth.admin.updateUserById(p.id, { password: data.password });
    return { ok: !error } as const;
  });

// Admin: recharge a user's wallet by mobile number.
export const adminTopupWallet = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ phone: z.string().regex(/^\d{10}$/), amount: z.number().positive().max(50000) }))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (!isAdmin) throw new Error('Not allowed');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: bal, error } = await supabaseAdmin.rpc('admin_topup_wallet' as never, { _admin: context.userId, _phone: data.phone, _amount: data.amount } as never);
    if (error) throw new Error(error.message.includes('not found') ? 'No user with this mobile number' : 'Recharge failed');
    return { balance: Number(bal) };
  });
