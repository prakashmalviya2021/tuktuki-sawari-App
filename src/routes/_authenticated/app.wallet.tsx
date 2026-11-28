import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/components/language';
import { addChangeToRiderWallet } from '@/lib/wallet.functions';
import { Calendar, Filter } from 'lucide-react';

export const Route = createFileRoute('/_authenticated/app/wallet')({
  head: () => ({
    meta: [
      { title: 'My Wallet | Tuktuki' },
      { name: 'description', content: 'View your Tuktuki balance and trip ledger.' },
      { property: 'og:title', content: 'My Wallet | Tuktuki' },
      { property: 'og:description', content: 'View your Tuktuki balance and trip ledger.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: WalletPage,
});

function WalletPage() {
  const { t } = useLanguage();
  const qc = useQueryClient();

  const w = useQuery({
    queryKey: ['wallet'],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const id = u.user!.id;
      const [wal, led, roles, trips] = await Promise.all([
        supabase.from('user_wallets').select('balance').eq('user_id', id).maybeSingle(),
        supabase.from('ledger').select('*').eq('user_id', id).order('created_at', { ascending: false }).limit(200),
        supabase.from('user_roles').select('role').eq('user_id', id),
        supabase
          .from('trips')
          .select('id,pickup_address,drop_address,fare,created_at,status,payment_mode,driver_id,rider_id,vehicle_category')
          .or(`driver_id.eq.${id},rider_id.eq.${id}`)
          .order('created_at', { ascending: false })
          .limit(200),
      ]);
      const all = trips.data ?? [];
      return {
        id,
        history: all,
        balance: Number(wal.data?.balance ?? 0),
        ledger: led.data ?? [],
        driver: !!roles.data?.some((r) => r.role === 'driver'),
        trips: all.filter((x) => x.driver_id === id && x.payment_mode === 'cash' && x.status === 'completed'),
      };
    },
  });

  useEffect(() => {
    const ch = supabase
      .channel(`wallet-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_wallets' }, () =>
        void qc.invalidateQueries({ queryKey: ['wallet'] }),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [qc]);

  const [trip, setTrip] = useState('');
  const [amt, setAmt] = useState('');
  const [msg, setMsg] = useState('');

  // फ़िल्टर स्टेट्स (डिफ़ॉल्ट 'today' है)
  const [filterType, setFilterType] = useState<'today' | 'monthly' | 'yearly' | 'custom' | 'all'>('today');
  const todayStr = new Date().toISOString().split('T')[0] ?? '';
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(todayStr);

  async function adjust() {
    setMsg('');
    try {
      await addChangeToRiderWallet({ data: { tripId: trip, amount: Number(amt) } });
      setMsg(t('Change added to rider wallet.', 'छुट्टे पैसे वॉलेट में डाल दिए।'));
      setAmt('');
      void qc.invalidateQueries({ queryKey: ['wallet'] });
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed');
    }
  }

  const d = w.data;
  const dues = d && d.balance < 0 ? -d.balance : 0;

  // फ़िल्टर लॉजिक
  const filteredHistory = useMemo(() => {
    if (!d?.history) return [];
    const now = new Date();

    return d.history.filter((x) => {
      const tripDate = new Date(x.created_at);
      if (isNaN(tripDate.getTime())) return false;

      if (filterType === 'today') {
        return (
          tripDate.getDate() === now.getDate() &&
          tripDate.getMonth() === now.getMonth() &&
          tripDate.getFullYear() === now.getFullYear()
        );
      }
      if (filterType === 'monthly') {
        return (
          tripDate.getMonth() === now.getMonth() &&
          tripDate.getFullYear() === now.getFullYear()
        );
      }
      if (filterType === 'yearly') {
        return tripDate.getFullYear() === now.getFullYear();
      }
      if (filterType === 'custom') {
        if (!startDate && !endDate) return true;
        const start = startDate ? new Date(`${startDate}T00:00:00`) : new Date(0);
        const end = endDate ? new Date(`${endDate}T23:59:59`) : new Date(8640000000000000);
        return tripDate >= start && tripDate <= end;
      }
      return true; // 'all'
    });
  }, [d?.history, filterType, startDate, endDate]);

  return (
    <section className="app-page">
      <h1>{t('My Wallet', 'बटुआ')}</h1>

            <div className="wallet-cards">
        <div className="rounded-2xl p-4 shadow-sm bg-[#064e3b] dark:bg-[#064e3b] text-white border border-[#047857]/30">
          <span className="block text-xs font-medium text-emerald-100/90">{t('Balance', 'बैलेंस')}</span>
          <strong className="block text-2xl font-bold text-white mt-1">₹{d ? Math.max(d.balance, 0).toFixed(2) : '—'}</strong>
        </div>
        <div className="rounded-2xl p-4 shadow-sm bg-[#991b1b] dark:bg-[#991b1b] text-white border border-[#dc2626]/30">
          <span className="block text-xs font-medium text-rose-100/90">{t('Dues', 'बकाया')}</span>
          <strong className="block text-2xl font-bold text-white mt-1">₹{dues.toFixed(2)}</strong>
        </div>
      </div>

      {d?.driver && (
        <div className="panel">
          <h2>{t('Add Change to Rider Wallet', 'छुट्टे पैसे वॉलेट में डालें')}</h2>
          <label className="field">
            <span>{t('Cash trip', 'नकद सवारी')}</span>
            <select value={trip} onChange={(e) => setTrip(e.target.value)}>
              <option value="">{t('Select trip', 'सवारी चुनें')}</option>
              {d.trips.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.pickup_address} → {x.drop_address} · ₹{x.fare}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('Amount (₹, max 500)', 'राशि (₹, अधिकतम 500)')}</span>
            <input type="number" min={1} max={500} value={amt} onChange={(e) => setAmt(e.target.value)} />
          </label>
          <Button disabled={!trip || !(Number(amt) > 0)} onClick={adjust}>
            {t('Add to wallet', 'वॉलेट में डालें')}
          </Button>
          {msg && <p role="status" className="form-note">{msg}</p>}
        </div>
      )}

      {/* Ride history हेडिंग और फ़िल्टर बार */}
      <div className="flex flex-wrap items-center justify-between gap-2 mt-6 mb-2">
        <div className="flex items-center gap-2">
          <h2 className="!my-0">{t('Ride history', 'सफ़र का इतिहास')}</h2>
          <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-medium">
            {filteredHistory.length}
          </span>
        </div>

        {/* फ़िल्टर ड्रॉपडाउन */}
        <div className="flex items-center gap-1.5">
          <Filter size={14} className="text-muted-foreground" />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as any)}
            className="px-2.5 py-1.5 text-xs font-medium rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-800 text-foreground shadow-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="today">{t('Today (Daily)', 'आज की राइड्स')}</option>
            <option value="custom">{t('Date to Date', 'तारीख़ अनुसार (Date to Date)')}</option>
            <option value="monthly">{t('This Month', 'इस महीने (Monthly)')}</option>
            <option value="yearly">{t('This Year', 'इस साल (Yearly)')}</option>
            <option value="all">{t('All Rides', 'सभी राइड्स (All)')}</option>
          </select>
        </div>
      </div>

      {/* Date to Date इनपुट (जब कस्टम चुना जाए) */}
      {filterType === 'custom' && (
        <div className="flex flex-wrap items-center gap-2 mb-3 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-black/5 dark:border-white/10 text-xs">
          <Calendar size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground">{t('From', 'से')}:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-2 py-1 rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-800 text-foreground text-xs"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground">{t('To', 'तक')}:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-2 py-1 rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-800 text-foreground text-xs"
            />
          </div>
        </div>
      )}

      {/* राइड्स लिस्ट */}
      {filteredHistory.length ? (
        filteredHistory.map((x) => (
          <div key={x.id} className="list-row">
            <div>
              <strong>
                {x.pickup_address} → {x.drop_address}
              </strong>
              <span className="muted">
                {new Date(x.created_at).toLocaleString()} ·{' '}
                {x.driver_id === d?.id ? t('As driver', 'ड्राइवर के रूप में') : t('As rider', 'सवारी के रूप में')} ·{' '}
                {x.vehicle_category} ·{' '}
                {({
                  completed: t('Completed', 'पूरी'),
                  cancelled: t('Cancelled', 'रद्द'),
                  requested: t('Requested', 'अनुरोधित'),
                  accepted: t('Accepted', 'स्वीकृत'),
                  in_progress: t('In progress', 'जारी'),
                } as Record<string, string>)[x.status] ?? x.status}
              </span>
            </div>
            <b>₹{x.fare}</b>
          </div>
        ))
      ) : (
        <p className="muted py-4 text-center">
          {filterType === 'today'
            ? t('No rides today.', 'आज कोई सफ़र नहीं हुआ।')
            : t('No rides found for selected filter.', 'चुने गए फ़िल्टर के अनुसार कोई सफ़र नहीं मिला।')}
        </p>
      )}

      <h2>{t('Ledger history', 'लेन-देन इतिहास')}</h2>
      {d?.ledger.length ? (
        d.ledger.map((l) => (
          <div key={l.id} className="list-row">
            <div>
              <strong>{l.note ?? l.kind}</strong>
              <span className="muted">
                {new Date(l.created_at).toLocaleString()}
                {l.trip_id ? ` · ${t('Trip', 'सवारी')} ${l.trip_id.slice(0, 8)}` : ''}
              </span>
            </div>
            <b className={Number(l.amount) < 0 ? 'neg' : 'pos'}>
              {Number(l.amount) < 0 ? '-' : '+'}₹{Math.abs(Number(l.amount)).toFixed(2)}
            </b>
          </div>
        ))
      ) : (
        <p className="muted">{t('No transactions yet.', 'अभी कोई लेन-देन नहीं।')}</p>
      )}
    </section>
  );
}
