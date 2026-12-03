import { createFileRoute } from '@tanstack/react-router';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, MapPin, Flag, LocateFixed, Route as RouteIcon, Navigation } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/components/language';
import { useAdVisibility } from '@/components/ad-visibility';
import { upfrontFare } from '@/lib/fare';
import { currentPosition, reverseGeocode, roadRoute, type RoadRoute } from '@/lib/geo';
import { PlaceInput } from '@/components/place-input';
import { RiderActiveTrip, useRiderTrip, useTripRealtime } from '@/components/trip-flow';
import bike from '@/assets/v-bike.jpg';
import auto from '@/assets/v-auto.jpg';
import car from '@/assets/v-car.jpg';
import truck from '@/assets/v-truck.jpg';

const RideMap = lazy(() => import('@/components/ride-map'));

const photos: Record<string, { img: string; en: string; hi: string }> = {
  bike: { img: bike, en: 'Bike / E-bike', hi: 'बाइक' },
  auto: { img: auto, en: 'Auto / E-rickshaw', hi: 'ऑटो' },
  car: { img: car, en: 'Taxi / Cab', hi: 'टैक्सी' },
  loading: { img: truck, en: 'Loading', hi: 'लोडिंग' },
};

export const Route = createFileRoute('/_authenticated/app/')({
  head: () => ({
    meta: [
      { title: 'Book a Ride | Tuktuki' },
      { name: 'description', content: 'Find local Tuktuki rides and upfront fares.' },
      { property: 'og:title', content: 'Book a Ride | Tuktuki' },
      { property: 'og:description', content: 'Find local Tuktuki rides and upfront fares.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: BookRide,
});

const DEFAULT_FARES = [
  { category: 'bike', label: 'Bike / E-bike', base_fare: 20, per_km: 7 },
  { category: 'auto', label: 'Auto / E-rickshaw', base_fare: 25, per_km: 10 },
  { category: 'car', label: 'Taxi', base_fare: 40, per_km: 14 },
  { category: 'loading', label: 'Loading Vehicle', base_fare: 80, per_km: 18 },
];

type P = [number, number];

export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) throw new Error('Sign in to continue.');
      return { id: data.user.id };
    },
  });
}

function BookRide() {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const { setAdsHidden } = useAdVisibility();
  useEffect(() => {
    setAdsHidden(true);
    return () => setAdsHidden(false);
  }, [setAdsHidden]);

  const me = useMe();
  useTripRealtime();
  const active = useRiderTrip();

  const fares = useQuery({
    queryKey: ['fares'],
    staleTime: 0,
    refetchInterval: 20000,
    refetchOnWindowFocus: true,
    refetchOnMount: 'always',
    queryFn: async () => {
      const { data, error } = await supabase.from('fare_settings').select('*');
      if (error) throw error;
      return data;
    },
  });

  const fareList = fares.data && fares.data.length > 0 ? fares.data : DEFAULT_FARES;

  const [field, setField] = useState<'pickup' | 'drop'>('pickup');
  const [pickup, setPickup] = useState<P | null>(null);
  const [drop, setDrop] = useState<P | null>(null);
  const [pa, setPa] = useState('');
  const [da, setDa] = useState('');
  const [gps, setGps] = useState<P | null>(null);
  const [locating, setLocating] = useState(false);
  const [route, setRoute] = useState<RoadRoute | null>(null);
  const [routing, setRouting] = useState(false);
  const [cat, setCat] = useState('auto');
  const [pay, setPay] = useState<'cash' | 'online'>('cash');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setRoute(null);
  }, [pickup, drop]);

  const km = route?.km ?? 0;

  async function useMyLocation(which: 'pickup' | 'drop') {
    setLocating(true);
    setMsg('');
    const setPos = which === 'pickup' ? setPickup : setDrop;
    const setTxt = which === 'pickup' ? setPa : setDa;
    try {
      const p = await currentPosition();
      setGps(p);
      setPos(p);
      setTxt(t('Finding address…', 'पता ढूँढ रहे हैं…'));
      setTxt(await reverseGeocode(p));
    } catch {
      setMsg(t('Please turn on location (GPS) and allow it.', 'कृपया लोकेशन (GPS) चालू करें और अनुमति दें।'));
    }
    setLocating(false);
  }

  useEffect(() => {
    currentPosition().then(setGps).catch(() => {});
  }, []);

  async function tap(p: P) {
    const label = await reverseGeocode(p);
    if (!pickup || drop) {
      setPickup(p);
      setPa(label);
      setDrop(null);
      setDa('');
    } else {
      setDrop(p);
      setDa(label);
    }
  }

  async function findRoute() {
    if (!pickup || !drop) return;
    setRouting(true);
    setMsg('');
    const r = await roadRoute(pickup, drop);
    setRouting(false);
    if (!r) setMsg(t('Could not find a road route. Try again.', 'सड़क रास्ता नहीं मिला। फिर कोशिश करें।'));
    setRoute(r);
  }

  async function book() {
    if (!pickup || !drop || !me.data || !route) return;
    const targetFare = fareList.find(x => x.category === cat);
    if (!targetFare) return;
    setBusy(true);
    setMsg('');
    const { error } = await supabase.from('trips').insert({
      rider_id: me.data.id,
      vehicle_category: cat,
      pickup_address: pa,
      pickup_lat: pickup[0],
      pickup_lng: pickup[1],
      drop_address: da,
      drop_lat: drop[0],
      drop_lng: drop[1],
      distance_km: Number(km.toFixed(2)),
      fare: upfrontFare(targetFare.base_fare, targetFare.per_km, km),
      payment_mode: pay,
    });
    setBusy(false);
    if (error) setMsg(error.message);
    else {
      setPickup(null);
      setDrop(null);
      setPa('');
      setDa('');
      void qc.invalidateQueries({ queryKey: ['my-trips'] });
    }
  }

  // अगर लाइव ट्रिप एक्टिव है तो एक्टिव ट्रिप स्क्रीन दिखाएं
  if (active.data) {
    return (
      <section className="app-page">
        <RiderActiveTrip />
      </section>
    );
  }

  return (
    <div className="relative w-full h-[calc(100vh-68px-75px)] min-h-[560px] overflow-hidden flex flex-col justify-between">
      {/* 🗺️ असली फुल-स्क्रीन Google Map */}
      <div className="absolute inset-0 z-0">
        <Suspense fallback={<div className="w-full h-full bg-muted flex items-center justify-center text-xs text-muted-foreground">मैप लोड हो रहा है...</div>}>
          <RideMap pickup={pickup} drop={drop} route={route?.line} me={gps} onPick={tap} />
        </Suspense>
      </div>

      {/* 📍 ऊपर फ़्लोटिंग सर्च कार्ड (Google / Uber स्टाइल) */}
      <div className="relative z-10 m-3 max-w-md mx-auto w-[calc(100%-24px)] bg-card/95 backdrop-blur-md rounded-2xl shadow-xl border border-border p-3 flex flex-col gap-2">
        <div onFocusCapture={() => setField('pickup')}>
          <PlaceInput
            icon={<MapPin size={15} className="text-emerald-500" />}
            label={t('Pickup', 'पिकअप')}
            placeholder={t('Search pickup place', 'पिकअप जगह खोजें')}
            value={pa}
            onText={setPa}
            onSelect={p => { setPickup(p.pos); setPa(p.label); }}
            near={gps}
          />
        </div>

        <div onFocusCapture={() => setField('drop')}>
          <PlaceInput
            icon={<Flag size={15} className="text-rose-500" />}
            label={t('Drop', 'ड्रॉप')}
            placeholder={t('Search drop place', 'ड्रॉप जगह खोजें')}
            value={da}
            onText={setDa}
            onSelect={p => { setDrop(p.pos); setDa(p.label); }}
            near={gps ?? pickup}
          />
        </div>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            className="flex-1 text-xs py-1.5 px-2 bg-muted/80 hover:bg-muted rounded-xl flex items-center justify-center gap-1.5 font-medium text-foreground transition"
            onClick={() => useMyLocation(field)}
            disabled={locating}
          >
            {locating ? <Loader2 size={13} className="animate-spin" /> : <LocateFixed size={13} className="text-primary" />}
            {field === 'pickup' ? t('My location as Pickup', 'मेरी लोकेशन पिकअप में') : t('My location as Drop', 'मेरी लोकेशन ड्रॉप में')}
          </button>

          <Button
            size="sm"
            variant="default"
            className="rounded-xl px-3 text-xs font-semibold"
            disabled={!pickup || !drop || routing}
            onClick={findRoute}
          >
            {routing ? <Loader2 size={13} className="animate-spin" /> : <RouteIcon size={13} />}
            {t('Find route', 'रास्ता खोजें')}
          </Button>
        </div>

        {msg && <div role="status" className="text-xs text-rose-500 font-medium px-1">{msg}</div>}
      </div>

      {/* 🛺 नीचे फ़्लोटिंग बॉटम-शीट कार्ड (गाड़ियाँ, किराया, और बुकिंग) */}
      <div className="relative z-10 m-3 max-w-md mx-auto w-[calc(100%-24px)] bg-card/95 backdrop-blur-md rounded-2xl shadow-2xl border border-border p-3 flex flex-col gap-2.5">
        {route && (
          <div className="flex items-center justify-between px-2 py-1 bg-primary/10 rounded-xl text-xs font-semibold text-primary">
            <span>🛣️ दूरी: {route.km.toFixed(1)} km</span>
            <span>⏱️ समय: {route.minutes} {t('min', 'मिनट')}</span>
          </div>
        )}

        {/* कॉम्पैक्ट गाड़ियों की ग्रिड (छोटे व साफ़ कार्ड) */}
        <div className="grid grid-cols-4 gap-1.5">
          {fareList.map(f => {
            const p = photos[f.category];
            const isSelected = cat === f.category;
            return (
              <button
                key={f.category}
                type="button"
                className={`flex flex-col items-center justify-center p-1.5 rounded-xl border text-center transition ${
                  isSelected ? 'border-primary bg-primary/10 shadow-sm' : 'border-border/60 bg-card hover:bg-muted/50'
                }`}
                onClick={() => setCat(f.category)}
              >
                {p && (
                  <img
                    src={p.img}
                    alt={t(p.en, p.hi)}
                    className="w-10 h-7 object-contain rounded-md"
                    loading="lazy"
                  />
                )}
                <span className="text-[10px] font-semibold text-foreground truncate w-full mt-1">
                  {p ? t(p.en, p.hi) : f.label}
                </span>
                <span className="text-[11px] font-bold text-foreground">
                  ₹{km ? upfrontFare(f.base_fare, f.per_km, km) : f.base_fare}{km ? '' : '+'}
                </span>
              </button>
            );
          })}
        </div>

        {/* पेमेंट और बुकिंग बटन */}
        <div className="flex items-center gap-2 pt-1">
          <div className="flex bg-muted rounded-xl p-0.5 border border-border text-xs font-semibold">
            <button
              type="button"
              className={`px-2.5 py-1.5 rounded-lg transition ${pay === 'cash' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}
              onClick={() => setPay('cash')}
            >
              {t('Cash', 'नकद')}
            </button>
            <button
              type="button"
              className={`px-2.5 py-1.5 rounded-lg transition ${pay === 'online' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}
              onClick={() => setPay('online')}
            >
              {t('Online', 'ऑनलाइन')}
            </button>
          </div>

          <Button
            size="default"
            className="flex-1 rounded-xl font-bold shadow-md text-sm"
            disabled={!route || !pa || !da || busy}
            onClick={book}
          >
            {busy && <Loader2 size={15} className="animate-spin mr-1" />}
            {route ? t('Book Ride', 'सवारी बुक करें') : t('Find route first', 'पहले रास्ता खोजें')}
          </Button>
        </div>
      </div>
    </div>
  );
}
