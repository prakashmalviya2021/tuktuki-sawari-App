/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from 'react';
import { loadGoogleMaps } from '@/lib/google-maps';
import type { LatLng } from '@/lib/geo';
import { Navigation, Clock, MapPin, LocateFixed, Layers, Car } from 'lucide-react';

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
  route?: LatLng[] | null | undefined;
  me?: LatLng | null | undefined;
  driver?: LatLng | null | undefined;
  vehicleCategory?: string | undefined;
  followDriver?: boolean | undefined;
  onPick?: ((point: LatLng) => void) | undefined;
};

export default function RideMap({ pickup, drop, route, me, driver, vehicleCategory, followDriver = false, onPick }: RideMapProps) {
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const pickupMarker = useRef<any>(null);
  const dropMarker = useRef<any>(null);
  const meMarker = useRef<any>(null);
  const driverMarker = useRef<any>(null);
  const routeLineBorder = useRef<any>(null);
  const routeLineInner = useRef<any>(null);
  const dottedLine = useRef<any>(null);
  const trafficLayer = useRef<any>(null);
  const driverAnimation = useRef<number | null>(null);
  const lastFitKey = useRef('');
  const lastHeading = useRef(0);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  const [satOn, setSatOn] = useState(false);
  const [trafficOn, setTrafficOn] = useState(false);
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState('');

  // 1. Google Maps शुरू करना (असली Google Maps सेटिंग्स के साथ)
  useEffect(() => {
    let cancelled = false;
    void loadGoogleMaps().then(g => {
      if (cancelled || !element.current) return;
      const initialCenter = me ?? pickup ?? driver ?? [22.7196, 75.8577];
      const instance = new g.maps.Map(element.current, {
        center: toMapPoint(initialCenter),
        zoom: 14,
        tilt: 0,
        heading: 0,
        clickableIcons: true,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        zoomControl: false,
        gestureHandling: 'greedy',
      });

      instance.addListener('click', (event: any) => {
        if (event.latLng) onPickRef.current?.([event.latLng.lat(), event.latLng.lng()]);
      });

      // मुफ़्त Live Traffic लेयर
      trafficLayer.current = new g.maps.TrafficLayer();

      map.current = instance;
      setReady(true);
    }).catch(error => setErr(String(error?.message ?? error)));

    return () => {
      cancelled = true;
      if (driverAnimation.current !== null) cancelAnimationFrame(driverAnimation.current);
      [pickupMarker, dropMarker, meMarker, driverMarker, routeLineBorder, routeLineInner, dottedLine].forEach(ref => ref.current?.setMap(null));
      trafficLayer.current?.setMap(null);
      map.current = null;
    };
  }, []);

  // सैटेलाइट और ट्रैफ़िक टॉगल (100% Free)
  useEffect(() => { map.current?.setMapTypeId(satOn ? 'hybrid' : 'roadmap'); }, [satOn, ready]);
  useEffect(() => {
    if (!map.current || !trafficLayer.current) return;
    trafficLayer.current.setMap(trafficOn ? map.current : null);
  }, [trafficOn, ready]);

  // री-सेंटर (My Location बटन)
  const handleRecenter = () => {
    if (!map.current) return;
    const target = me ?? pickup ?? [22.7196, 75.8577];
    map.current.panTo(toMapPoint(target));
    map.current.setZoom(16);
  };

  // 2. मार्कर अपडेट (Google-Style Pins & Driver Animation)
  useEffect(() => {
    const instance = map.current;
    const g = (window as any).google;
    if (!instance || !g) return;

    // A (Pickup) - हरा Google पिन
    if (pickup) {
      if (!pickupMarker.current) {
        pickupMarker.current = new g.maps.Marker({
          map: instance,
          position: toMapPoint(pickup),
          title: 'Pickup Location',
          icon: {
            path: g.maps.SymbolPath.CIRCLE,
            scale: 9,
            fillColor: '#0F9D58',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 3,
          },
          label: { text: 'A', color: '#ffffff', fontSize: '11px', fontWeight: 'bold' },
        });
      } else {
        pickupMarker.current.setPosition(toMapPoint(pickup));
      }
    } else {
      pickupMarker.current?.setMap(null);
      pickupMarker.current = null;
    }

    // B (Drop) - लाल Google पिन
    if (drop) {
      if (!dropMarker.current) {
        dropMarker.current = new g.maps.Marker({
          map: instance,
          position: toMapPoint(drop),
          title: 'Drop Destination',
          icon: {
            path: g.maps.SymbolPath.CIRCLE,
            scale: 9,
            fillColor: '#EA4335',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 3,
          },
          label: { text: 'B', color: '#ffffff', fontSize: '11px', fontWeight: 'bold' },
        });
      } else {
        dropMarker.current.setPosition(toMapPoint(drop));
      }
    } else {
      dropMarker.current?.setMap(null);
      dropMarker.current = null;
    }

    // आपकी लोकेशन (Blue Pulse Marker)
    if (me) {
      if (!meMarker.current) {
        meMarker.current = new g.maps.Marker({
          map: instance,
          position: toMapPoint(me),
          title: 'You are here',
          icon: {
            path: g.maps.SymbolPath.CIRCLE,
            scale: 8,
            fillColor: '#4285F4',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 3,
          },
        });
      } else {
        meMarker.current.setPosition(toMapPoint(me));
      }
    }

    // ड्राइवर गाड़ी मार्कर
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

          if (followDriver) {
            instance.setCenter(position);
            if (instance.getZoom() < 17) instance.setZoom(17.5);
            try {
              if (instance.setTilt) instance.setTilt(45);
              if (instance.setHeading) instance.setHeading(lastHeading.current);
            } catch { /* old engine fallback */ }
          }

          if (progress < 1) driverAnimation.current = requestAnimationFrame(animate);
          else driverAnimation.current = null;
        };
        driverAnimation.current = requestAnimationFrame(animate);
      }
    }
  }, [pickup, drop, me, driver, vehicleCategory, followDriver, ready]);

  // 3. रास्ता (Google Maps 2-Layer 3D Road Line)
  useEffect(() => {
    const instance = map.current;
    const g = (window as any).google;
    if (!instance || !g) return;

    if (route && route.length > 1) {
      dottedLine.current?.setMap(null);
      dottedLine.current = null;

      const path = route.map(toMapPoint);

      // आउटर बॉर्डर लाइन (Dark Navy Blue)
      if (!routeLineBorder.current) {
        routeLineBorder.current = new g.maps.Polyline({
          map: instance,
          strokeColor: '#1967D2',
          strokeWeight: 8,
          strokeOpacity: 0.9,
          zIndex: 1,
        });
      }
      routeLineBorder.current.setPath(path);

      // इनर कोर लाइन (Google Vibrant Blue)
      if (!routeLineInner.current) {
        routeLineInner.current = new g.maps.Polyline({
          map: instance,
          strokeColor: '#4285F4',
          strokeWeight: 5,
          strokeOpacity: 1.0,
          zIndex: 2,
        });
      }
      routeLineInner.current.setPath(path);
    } else {
      routeLineBorder.current?.setMap(null);
      routeLineBorder.current = null;
      routeLineInner.current?.setMap(null);
      routeLineInner.current = null;

      if (pickup && drop) {
        if (!dottedLine.current) {
          dottedLine.current = new g.maps.Polyline({
            map: instance,
            strokeColor: '#4285F4',
            strokeOpacity: 0,
            icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 3 }, offset: '0', repeat: '14px' }],
            zIndex: 1,
          });
        }
        dottedLine.current.setPath([toMapPoint(pickup), toMapPoint(drop)]);
      } else {
        dottedLine.current?.setMap(null);
        dottedLine.current = null;
      }
    }
  }, [pickup, drop, route, ready]);

  // 4. मैप ऑटो-फ़िट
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

    if (count > 1) instance.fitBounds(bounds, { top: 120, right: 30, bottom: 250, left: 30 });
    else if (count === 1) { instance.setCenter(bounds.getCenter()); instance.setZoom(15); }
  }, [pickup, drop, route, me, driver, followDriver, ready]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-muted">
      {/* 🗺️ असली फुल स्क्रीन मैप */}
      <div ref={element} className="w-full h-full min-h-[500px]" role="application" aria-label="Map" />
      {err && <div className="absolute top-20 left-4 right-4 bg-destructive/90 text-white p-3 rounded-xl text-xs z-30">{err}</div>}

      {/* 🚦 गूगल मैप्स फ़्लोटिंग कंट्रोल्स (दाहिनी तरफ) */}
      <div className="absolute right-3 top-3 z-20 flex flex-col gap-2">
        {/* लाइव ट्रैफ़िक लेयर बटन */}
        <button
          type="button"
          title="Live Traffic"
          className={`w-10 h-10 flex items-center justify-center rounded-xl shadow-lg border transition ${
            trafficOn ? 'bg-amber-500 text-white border-amber-600' : 'bg-card/95 text-foreground border-border hover:bg-card'
          }`}
          onClick={() => setTrafficOn(v => !v)}
        >
          <Car size={18} />
        </button>

        {/* सैटेलाइट टॉगल */}
        <button
          type="button"
          title="Satellite View"
          className={`w-10 h-10 flex items-center justify-center rounded-xl shadow-lg border transition ${
            satOn ? 'bg-primary text-primary-foreground border-primary' : 'bg-card/95 text-foreground border-border hover:bg-card'
          }`}
          onClick={() => setSatOn(v => !v)}
        >
          <Layers size={18} />
        </button>

        {/* री-सेंटर (My Location) */}
        <button
          type="button"
          title="My Location"
          className="w-10 h-10 flex items-center justify-center rounded-xl shadow-lg border bg-card/95 text-foreground border-border hover:bg-card active:scale-95 transition"
          onClick={handleRecenter}
        >
          <LocateFixed size={18} />
        </button>
      </div>

      {/* 🟢 ऑनगोइंग राइड नेविगेशन बैनर */}
      {followDriver && driver && (
        <div className="absolute top-3 left-3 right-16 z-20 flex items-center gap-3 bg-[#0f766e] text-white px-4 py-3 rounded-2xl shadow-xl backdrop-blur-md bg-opacity-95">
          <div className="bg-white/20 p-2 rounded-xl flex items-center justify-center">
            <Navigation size={20} className="rotate-45 text-white" />
          </div>
          <div className="flex-1">
            <div className="text-[11px] font-medium tracking-wide uppercase text-teal-100">सवारी जारी है</div>
            <div className="text-sm font-semibold leading-tight">गंतव्य की ओर (Heading to destination)</div>
          </div>
        </div>
      )}

      {/* ⏱️ ईटीए कार्ड */}
      {followDriver && driver && drop && (
        <div className="absolute bottom-4 left-3 right-3 z-20 flex items-center justify-between bg-card/95 backdrop-blur-md px-4 py-3 rounded-2xl shadow-xl border border-border">
          <div className="flex items-center gap-2.5">
            <div className="bg-emerald-500/10 p-2 rounded-xl text-emerald-600 dark:text-emerald-400">
              <Clock size={18} />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">अनुमानित समय (ETA)</div>
              <div className="text-sm font-bold text-foreground">रास्ते में (En route)</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 bg-muted rounded-lg text-foreground">
            <MapPin size={14} className="text-rose-500" />
            ड्रॉप पॉइंट
          </div>
        </div>
      )}
    </div>
  );
}
