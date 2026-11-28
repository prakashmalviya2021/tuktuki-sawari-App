/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from 'react';
import { loadGoogleMaps } from '@/lib/google-maps';
import type { LatLng } from '@/lib/geo';
import { Navigation, Clock, MapPin } from 'lucide-react';

const toMapPoint = (point: LatLng) => ({ lat: point[0], lng: point[1] });

function computeHeading(from: LatLng, to: LatLng): number {
  const lat1 = (from[0] * Math.PI) / 180;
  const lat2 = (to[0] * Math.PI) / 180;
  const dLng = ((to[1] - from[1]) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function vehicleIcon(category: string | undefined): string {
  const normalized = category?.toLowerCase() ?? '';
  if (normalized.includes('bike')) return '🏍️';
  if (normalized.includes('load') || normalized.includes('cargo') || normalized.includes('truck')) return '🚚';
  if (normalized.includes('car') || normalized.includes('taxi') || normalized.includes('4w')) return '🚕';
  return '🛺';
}

type RideMapProps = {
  pickup: LatLng | null;
  drop: LatLng | null;
  route?: LatLng[] | null;
  me?: LatLng | null;
  driver?: LatLng | null;
  vehicleCategory?: string;
  followDriver?: boolean;
  onPick?: (point: LatLng) => void;
};

export default function RideMap({ pickup, drop, route, me, driver, vehicleCategory, followDriver = false, onPick }: RideMapProps) {
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const pickupMarker = useRef<any>(null);
  const dropMarker = useRef<any>(null);
  const meMarker = useRef<any>(null);
  const driverMarker = useRef<any>(null);
  const routeLine = useRef<any>(null);
  const dottedLine = useRef<any>(null);
  const driverAnimation = useRef<number | null>(null);
  const lastFitKey = useRef('');
  const lastHeading = useRef(0);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  const [satOn, setSatOn] = useState(false);
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState('');

  // 1. मैप लोड करना
  useEffect(() => {
    let cancelled = false;
    void loadGoogleMaps().then(g => {
      if (cancelled || !element.current) return;
      const initialCenter = me ?? pickup ?? driver ?? [22.7196, 75.8577];
      const instance = new g.maps.Map(element.current, {
        center: toMapPoint(initialCenter),
        zoom: 13,
        tilt: 0,
        heading: 0,
        clickableIcons: false,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        gestureHandling: 'greedy',
      });
      instance.addListener('click', (event: any) => {
        if (event.latLng) onPickRef.current?.([event.latLng.lat(), event.latLng.lng()]);
      });
      map.current = instance;
      setReady(true);
    }).catch(error => setErr(String(error?.message ?? error)));

    return () => {
      cancelled = true;
      if (driverAnimation.current !== null) cancelAnimationFrame(driverAnimation.current);
      [pickupMarker, dropMarker, meMarker, driverMarker, routeLine, dottedLine].forEach(ref => ref.current?.setMap(null));
      map.current = null;
    };
  }, []);

  useEffect(() => { map.current?.setMapTypeId(satOn ? 'hybrid' : 'roadmap'); }, [satOn, ready]);

  // 2. मार्कर अपडेट और 3D ड्राइविंग कैमरा
  useEffect(() => {
    const instance = map.current;
    const g = (window as any).google;
    if (!instance || !g) return;

    const syncMarker = (ref: { current: any }, point: LatLng | null, options: any) => {
      if (!point) {
        ref.current?.setMap(null);
        ref.current = null;
        return;
      }
      if (!ref.current) ref.current = new g.maps.Marker({ map: instance, position: toMapPoint(point), ...options });
      else ref.current.setPosition(toMapPoint(point));
    };

    syncMarker(pickupMarker, pickup, { label: 'A', title: 'Pickup' });
    syncMarker(dropMarker, drop, { label: 'B', title: 'Drop' });
    syncMarker(meMarker, me, {
      title: 'Your location',
      icon: { path: g.maps.SymbolPath.CIRCLE, scale: 8, fillColor: '#1a73e8', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 3 },
    });

    if (!driver) {
      if (driverAnimation.current !== null) cancelAnimationFrame(driverAnimation.current);
      driverAnimation.current = null;
      driverMarker.current?.setMap(null);
      driverMarker.current = null;
    } else if (!driverMarker.current) {
      driverMarker.current = new g.maps.Marker({
        map: instance,
        position: toMapPoint(driver),
        icon: { path: g.maps.SymbolPath.CIRCLE, scale: 0 },
        label: { text: vehicleIcon(vehicleCategory), fontSize: '26px' },
        title: 'Driver',
      });
    } else {
      driverMarker.current.setLabel({ text: vehicleIcon(vehicleCategory), fontSize: '26px' });
      if (driverAnimation.current !== null) cancelAnimationFrame(driverAnimation.current);

      const startingPoint = driverMarker.current.getPosition();
      const start: LatLng = startingPoint ? [startingPoint.lat(), startingPoint.lng()] : driver;
      const deltaLat = driver[0] - start[0];
      const deltaLng = driver[1] - start[1];

      // गाड़ी की दिशा (Heading) निकालना
      if (Math.abs(deltaLat) + Math.abs(deltaLng) > 0.00002) {
        lastHeading.current = computeHeading(start, driver);
      }

      if (Math.abs(deltaLat) + Math.abs(deltaLng) < 0.000001) {
        driverMarker.current.setPosition(toMapPoint(driver));
        driverAnimation.current = null;
      } else {
        const startedAt = performance.now();
        const duration = 10_000;
        const animate = (now: number) => {
          const progress = Math.min(1, (now - startedAt) / duration);
          const position = {
            lat: start[0] + deltaLat * progress,
            lng: start[1] + deltaLng * progress,
          };
          driverMarker.current?.setPosition(position);

          // 🚗 अगर राइड चल रही है: 3D Camera Follow (Zoom 17.5, Tilt 45°, Heading)
          if (followDriver) {
            instance.setCenter(position);
            if (instance.getZoom() < 17) instance.setZoom(17.5);
            try {
              if (instance.setTilt) instance.setTilt(45);
              if (instance.setHeading) instance.setHeading(lastHeading.current);
            } catch { /* old map engines */ }
          }

          if (progress < 1) driverAnimation.current = requestAnimationFrame(animate);
          else driverAnimation.current = null;
        };
        driverAnimation.current = requestAnimationFrame(animate);
      }
    }
  }, [pickup, drop, me, driver, vehicleCategory, followDriver, ready]);

  // 3. रास्ता (Polyline)
  useEffect(() => {
    const instance = map.current;
    const g = (window as any).google;
    if (!instance || !g) return;
    if (route && route.length > 1) {
      dottedLine.current?.setMap(null);
      dottedLine.current = null;
      if (!routeLine.current) routeLine.current = new g.maps.Polyline({ map: instance, strokeColor: '#1a73e8', strokeWeight: 6, strokeOpacity: 0.9 });
      routeLine.current.setPath(route.map(toMapPoint));
    } else {
      routeLine.current?.setMap(null);
      routeLine.current = null;
      if (pickup && drop) {
        if (!dottedLine.current) dottedLine.current = new g.maps.Polyline({
          map: instance,
          strokeColor: '#1a73e8',
          strokeOpacity: 0,
          icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 3 }, offset: '0', repeat: '14px' }],
        });
        dottedLine.current.setPath([toMapPoint(pickup), toMapPoint(drop)]);
      } else {
        dottedLine.current?.setMap(null);
        dottedLine.current = null;
      }
    }
  }, [pickup, drop, route, ready]);

  // 4. सामान्य स्थिति में बाउंड्स फ़िट करना
  useEffect(() => {
    const instance = map.current;
    const g = (window as any).google;
    if (!instance || !g || followDriver) return;
    const fitKey = JSON.stringify([pickup, drop, route?.length, !pickup && !drop && !route ? me : null]);
    if (lastFitKey.current === fitKey) return;
    lastFitKey.current = fitKey;
    const bounds = new g.maps.LatLngBounds();
    let count = 0;
    const extend = (point: LatLng | null | undefined) => {
      if (!point) return;
      bounds.extend(toMapPoint(point));
      count += 1;
    };
    if (route && route.length > 1) route.forEach(extend);
    else { extend(pickup); extend(drop); }
    extend(me);
    extend(driver);
    if (count > 1) instance.fitBounds(bounds, 40);
    else if (count === 1) { instance.setCenter(bounds.getCenter()); instance.setZoom(15); }
  }, [pickup, drop, route, me, driver, followDriver, ready]);

  return (
    <div className="ride-map-wrap relative overflow-hidden">
      <div ref={element} className="ride-map w-full h-full min-h-[350px]" role="application" aria-label="Map">
        {err && <p className="muted small p-4">{err}</p>}
      </div>

      {/* 🟢 ऊपर हरा दिशा-निर्देश बैनर (Turn Navigation Bar) */}
      {followDriver && driver && (
        <div className="absolute top-3 left-3 right-3 z-10 flex items-center gap-3 bg-[#0f766e] text-white px-4 py-3 rounded-2xl shadow-xl backdrop-blur-md bg-opacity-95 animate-in fade-in slide-in-from-top-2">
          <div className="bg-white/20 p-2 rounded-xl flex items-center justify-center">
            <Navigation size={22} className="rotate-45 text-white" />
          </div>
          <div className="flex-1">
            <div className="text-[11px] font-medium tracking-wide uppercase text-teal-100">सवारी जारी है (Live Navigation)</div>
            <div className="text-sm font-semibold leading-tight">गंतव्य की ओर अग्रसर (Heading towards destination)</div>
          </div>
        </div>
      )}

      {/* ⏱️ नीचे ETA कार्ड (समय और दूरी) */}
      {followDriver && driver && drop && (
        <div className="absolute bottom-4 left-3 right-3 z-10 flex items-center justify-between bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md px-4 py-3 rounded-2xl shadow-xl border border-black/5 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="bg-emerald-50 dark:bg-emerald-950/60 p-2 rounded-xl text-emerald-600 dark:text-emerald-400">
              <Clock size={18} />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">अनुमानित समय (ETA)</div>
              <div className="text-sm font-bold text-foreground">रास्ते में (En route)</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-lg text-zinc-700 dark:text-zinc-200">
            <MapPin size={14} className="text-rose-500" />
            ड्रॉप पॉइंट
          </div>
        </div>
      )}

       <button
        type="button"
        className={`absolute right-3 z-20 px-3 py-1.5 text-xs font-semibold bg-white/95 dark:bg-zinc-900/95 text-foreground backdrop-blur-md rounded-xl shadow-md border border-black/10 dark:border-white/10 hover:bg-white dark:hover:bg-zinc-800 transition ${
          followDriver && driver ? 'top-20' : 'top-3'
        }`}
        onClick={() => setSatOn((v) => !v)}
      >
        {satOn ? 'Map' : 'Satellite'}
      </button>
    </div>
  );
}
