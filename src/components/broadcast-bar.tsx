import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Megaphone, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const KEY = 'tuktuki-dismissed-broadcasts';

export function BroadcastBar() {
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => { try { setHidden(JSON.parse(localStorage.getItem(KEY) ?? '[]')); } catch { /* ignore */ } }, []);
  const q = useQuery({
    queryKey: ['broadcasts'],
    refetchInterval: 20000,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const [b, r] = await Promise.all([
        supabase.from('broadcasts').select('id,message,audience').eq('is_active', true).order('created_at', { ascending: false }).limit(5),
        supabase.from('user_roles').select('role').eq('user_id', u.user?.id ?? ''),
      ]);
      const roles = (r.data ?? []).map(x => x.role as string);
      return (b.data ?? []).filter(x => x.audience === 'both' || roles.includes(x.audience) || roles.includes('admin'));
    },
  });
  const list = (q.data ?? []).filter(x => !hidden.includes(x.id));
  if (!list.length) return null;
  const dismiss = (id: string) => { const n = [...hidden, id]; setHidden(n); localStorage.setItem(KEY, JSON.stringify(n)); };
  return <div className="broadcast-list" role="status">{list.map(x => <div key={x.id} className="broadcast-item"><Megaphone size={16} /><p>{x.message}</p><button type="button" aria-label="Close" onClick={() => dismiss(x.id)}><X size={16} /></button></div>)}</div>;
}
