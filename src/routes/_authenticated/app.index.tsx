import { createFileRoute } from '@tanstack/react-router';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, MapPin, Flag, LocateFixed, Route as RouteIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/components/language';
import { useAdVisibility } from '@/components/ad-visibility';
import { upfrontFare } from '@/lib/fare';
import { currentPosition, reverseGeocode, roadRoute, type RoadRoute } from '@/lib/geo';
import { useAppMode } from '@/lib/mode';
import { PlaceInput } from '@/components/place-input';
import { RiderActiveTrip, useRiderTrip, useTripRealtime } from '@/components/trip-flow';
import bike from '@/assets/v-bike.jpg'; import auto from '@/assets/v-auto.jpg'; import car from '@/assets/v-car.jpg'; import truck from '@/assets/v-truck.jpg';
const RideMap = lazy(() => import('@/components/ride-map'));
const photos: Record<string, { img: string; en: string; hi: string }> = { bike: { img: bike, en: 'Bike / E-bike', hi: 'बाइक / ई-बाइक' }, auto: { img: auto, en: 'E-rickshaw / Rickshaw', hi: 'ई-रिक्शा / रिक्शा' }, car: { img: car, en: 'Taxi', hi: 'टैक्सी' }, loading: { img: truck, en: 'Loading Vehicle', hi: 'लोडिंग वाहन' } };
export const Route = createFileRoute('/_authenticated/app/')({ head:()=>({meta:[{title:'Book a Ride | Tuktuki'},{name:'description',content:'Find local Tuktuki rides and upfront fares.'},{property:'og:title',content:'Book a Ride | Tuktuki'},{property:'og:description',content:'Find local Tuktuki rides and upfront fares.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}), component: BookRide });
const DEFAULT_FARES = [
  { category: 'bike', label: 'Bike / E-bike', base_fare: 20, per_km: 7 },
  { category: 'auto', label: 'E-rickshaw / Rickshaw', base_fare: 25, per_km: 10 },
  { category: 'car', label: 'Taxi', base_fare: 40, per_km: 14 },
  { category: 'loading', label: 'Loading Vehicle', base_fare: 80, per_km: 18 },
];

type P = [number, number];

export function useMe() {
  return useQuery({ queryKey: ['me'], queryFn: async () => { const { data, error } = await supabase.auth.getUser(); if (error || !data.user) throw new Error('Sign in to continue.'); return { id: data.user.id }; } });
}

function BookRide() {
  const { t } = useLanguage(); const qc = useQueryClient(); const { setAdsHidden } = useAdVisibility(); useEffect(() => { setAdsHidden(true); return () => setAdsHidden(false); }, [setAdsHidden]);
  const me = useMe(); useTripRealtime();
  const active = useRiderTrip();
  const fares = useQuery({ queryKey: ['fares'], staleTime: 0, refetchInterval: 20000, refetchOnWindowFocus: true, refetchOnMount: 'always', queryFn: async () => { const { data, error } = await supabase.from('fare_settings').select('*'); if (error) throw error; return data; } });
  const [field, setField] = useState<'pickup' | 'drop'>('pickup');
  const fareList = (fares.data && fares.data.length > 0) ? fares.data : DEFAULT_FARES;
  const [pickup, setPickup] = useState<P | null>(null); const [drop, setDrop] = useState<P | null>(null); const [pa, setPa] = useState(''); const [da, setDa] = useState('');
  const [gps, setGps] = useState<P | null>(null); const [locating, setLocating] = useState(false);
  const [route, setRoute] = useState<RoadRoute | null>(null); const [routing, setRouting] = useState(false);
  const [cat, setCat] = useState('auto'); const [pay, setPay] = useState<'cash' | 'online'>('cash'); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  // पुराना: const f = fares.data?.find(x => x.category === cat);
// नया:
const f = fareList.find(x => x.category === cat);

  const km = route?.km ?? 0;

  async function useMyLocation(which: 'pickup' | 'drop') { setLocating(true); setMsg(''); const setPos = which === 'pickup' ? setPickup : setDrop; const setTxt = which === 'pickup' ? setPa : setDa; try { const p = await currentPosition(); setGps(p); setPos(p); setTxt(t('Finding address…', 'पता ढूँढ रहे हैं…')); setTxt(await reverseGeocode(p)); } catch { setMsg(t('Please turn on location (GPS) and allow it.', 'कृपया लोकेशन (GPS) चालू करें और अनुमति दें।')); } setLocating(false); }
  useEffect(() => { currentPosition().then(setGps).catch(() => {}); }, []);
  async function tap(p: P) { const label = await reverseGeocode(p); if (!pickup || drop) { setPickup(p); setPa(label); setDrop(null); setDa(''); } else { setDrop(p); setDa(label); } }
  async function findRoute() { if (!pickup || !drop) return; setRouting(true); setMsg(''); const r = await roadRoute(pickup, drop); setRouting(false); if (!r) setMsg(t('Could not find a road route. Try again.', 'सड़क रास्ता नहीं मिला। फिर कोशिश करें।')); setRoute(r); }
  async function book() {
    if (!pickup || !drop || !me.data || !route) return; const f = fares.data?.find(x => x.category === cat); if (!f) return;
    setBusy(true); setMsg('');
    const { error } = await supabase.from('trips').insert({ rider_id: me.data.id, vehicle_category: cat, pickup_address: pa, pickup_lat: pickup[0], pickup_lng: pickup[1], drop_address: da, drop_lat: drop[0], drop_lng: drop[1], distance_km: Number(km.toFixed(2)), fare: upfrontFare(f.base_fare, f.per_km, km), payment_mode: pay });
    setBusy(false); if (error) setMsg(error.message); else { setPickup(null); setDrop(null); setPa(''); setDa(''); void qc.invalidateQueries({ queryKey: ['my-trips'] }); }
  }
  return <section className="app-page">
    {active.data ? <RiderActiveTrip /> : <>
      <h1>{t('Where to?', 'कहाँ जाना है?')}</h1>
      // पुराना: {(fares.data ?? []).map(f => ...)}
// नया:
<div className="vehicle-cards">{fareList.map(f => { 
  const p = photos[f.category]; 
  return (
    <button key={f.category} type="button" className={'vehicle-card' + (cat === f.category ? ' selected' : '')} onClick={() => setCat(f.category)}>
      {p && <img src={p.img} alt={t(p.en, p.hi)} width={992} height={672} loading="lazy" />}
      <strong>{p ? t(p.en, p.hi) : f.label}</strong>
      <span>₹{km ? upfrontFare(f.base_fare, f.per_km, km) : f.base_fare}{km ? '' : '+'}</span>
    </button>
  ); 
})}</div>

      <Button className="w-full" variant="secondary" disabled={!pickup || !drop || routing} onClick={findRoute}>{routing ? <Loader2 className="animate-spin" /> : <RouteIcon />}{t('Find route & fare', 'रास्ता खोजें और किराया देखें')}</Button>
      {route && <p className="route-info">🛣️ {route.km.toFixed(1)} km · ⏱ {route.minutes} {t('min', 'मिनट')}</p>}
      <p className="muted small">{t('Or tap the map: first pickup, then drop.', 'या मैप पर टैप करें: पहले पिकअप, फिर ड्रॉप।')}</p>
      <Suspense fallback={<div className="ride-map" />}><RideMap pickup={pickup} drop={drop} route={route?.line} me={gps} onPick={tap} /></Suspense>
      <div className="vehicle-cards">{(fares.data ?? []).map(f => { const p = photos[f.category]; return <button key={f.category} type="button" className={'vehicle-card' + (cat === f.category ? ' selected' : '')} onClick={() => setCat(f.category)}>{p && <img src={p.img} alt={t(p.en, p.hi)} width={992} height={672} loading="lazy" />}<strong>{p ? t(p.en, p.hi) : f.label}</strong><span>₹{km ? upfrontFare(f.base_fare, f.per_km, km) : f.base_fare}{km ? '' : '+'}</span></button>; })}</div>
      <div className="pay-row">{(['cash', 'online'] as const).map(m => <Button key={m} type="button" variant={pay === m ? 'default' : 'outline'} onClick={() => setPay(m)}>{m === 'cash' ? t('Cash', 'नकद') : t('Online', 'ऑनलाइन')}</Button>)}</div>
      {msg && <div role="status" className="form-note">{msg}</div>}
      <Button size="lg" className="w-full" disabled={!route || !pa || !da || busy} onClick={book}>{busy && <Loader2 className="animate-spin" />}{route ? t('Book Ride', 'सवारी बुक करें') : t('Find route first', 'पहले रास्ता खोजें')}</Button>
    </>}
  </section>;
}
