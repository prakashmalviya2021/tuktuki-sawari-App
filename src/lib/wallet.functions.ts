import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

export const addChangeToRiderWallet = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ tripId: z.string().uuid(), amount: z.number().positive().max(500) }))
  .handler(async ({ data, context }) => {
    const { data: trip } = await context.supabase
      .from('trips')
      .select('id,driver_id')
      .eq('id', data.tripId)
      .maybeSingle();
    if (!trip || trip.driver_id !== context.userId) throw new Error('Not your trip');

    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error } = await supabaseAdmin.rpc('add_change_to_rider_wallet', {
      _trip_id: data.tripId,
      _amount: data.amount,
      _driver_id: context.userId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });