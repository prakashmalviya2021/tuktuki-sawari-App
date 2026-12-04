/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from 'react';
import { loadGoogleMaps } from '@/lib/google-maps';
import type { LatLng } from '@/lib/geo';
import { Navigation, LocateFixed, Layers, Car, Gauge, MapPin } from 'lucide-react';

const toMapPoint = (point: LatLng) => ({ lat: point[0], lng: point[1] });

// दो बिंदुओं के बीच मीटर में सटीक दूरी
function haversineMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLng = ((b[1] - a[1]) * Math.PI) / 180;
  const lat1 = (a[0] * Math.PI) / 180;
  const lat2 = (b[0] * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLng / 2) * Math.sin(dLng / 2) * Math.cos(lat1) * Math.cos(lat2);
  return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

// गाड़ी की दिशा (Heading/Bearing)
function computeHeading(from: LatLng, to: LatLng): number {
  const lat1 = (from[0] * Math.PI) / 180;
  const lat2 = (to[0] * Math.PI) / 180;
  const dLng = ((to[1] - from[1]) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

// गाड़ी का आइकन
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
  speed?: number | null | undefined; // ड्राइवर ऐप के लिए सीधी स्पीड (km/h)
  onPick?: ((point: LatLng) => void) | undefined;
};

export default function RideMap({
  pickup,
  drop,
  route,
  me,
  driver,
  vehicleCategory,
  followDriver = false,
  speed: initialSpeed,
  onPick,
}: RideMapProps) {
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
  const prevDriverPos = useRef<LatLng | null>(null);
  const prevDriverTime = useRef<number>(Date.now());
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  const [satOn, setSatOn] = useState(false);
  const [trafficOn, setTrafficOn] = useState(true); // नेविगेशन में ट्रैफ़िक हमेशा ऑन रहेगा
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState('');

  // लाइव स्पीड और बची हुई दूरी/समय की स्टेट
  const [currentSpeed, setCurrentSpeed] = useState<number>(0);
  const [remainingKm, setRemainingKm] = useState<number | null>(null);
  const [remainingMins, setRemainingMins] = useState<number | null>(null);
  const [etaTime, setEtaTime] = useState<string>('');

  // 1. Google Maps शुरू करना (असली 3D नेविगेशन सेटिंग्स)
  useEffect(() => {
    let cancelled = false;
    void loadGoogleMaps()
      .then(g => {
        if (cancelled || !element.current) return;
        const initialCenter = driver ?? me ?? pickup ?? [22.7196, 75.8577];
        const instance = new g.maps.Map(element.current, {
          center: toMapPoint(initialCenter),
          zoom: followDriver ? 17.5 : 14,
          tilt: followDriver ? 45 : 0,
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

        // लाइव ट्रैफ़िक लेयर (Google Maps Live Traffic)
        trafficLayer.current = new g.maps.TrafficLayer();
        if (trafficOn) trafficLayer.current.setMap(instance);

        map.current = instance;
        setReady(true);
      })
      .catch(error => setErr(String(error?.message ?? error)));

    return () => {
      cancelled = true;
      if (driverAnimation.current !== null) cancelAnimationFrame(driverAnimation.current);
      [pickupMarker, dropMarker, meMarker, driverMarker, routeLineBorder, routeLineInner, dottedLine].forEach(
        ref => ref.current?.setMap(null)
      );
      trafficLayer.current?.setMap(null);
      map.current = null;
    };
  }, []);

  // सैटेलाइट और ट्रैफ़िक टॉगल
  useEffect(() => {
    map.current?.setMapTypeId(satOn ? 'hybrid' : 'roadmap');
  }, [satOn, ready]);

  useEffect(() => {
    if (!map.current || !trafficLayer.current) return;
    trafficLayer.current.setMap(trafficOn ? map.current : null);
  }, [trafficOn, ready]);

  // री-सेंटर (My Location / Driver बटन)
  const handleRecenter = () => {
    if (!map.current) return;
    const target = (followDriver && driver) ? driver : (me ?? pickup ?? [22.7196, 75.8577]);
    map.current.panTo(toMapPoint(target));
    map.current.setZoom(followDriver ? 17.5 : 16);
    if (followDriver && map.current.setTilt) {
      map.current.setTilt(45);
      map.current.setHeading(lastHeading.current);
    }
  };

  // 2. लाइव स्पीड और बची हुई दूरी/समय की डायनामिक गणना
  useEffect(() => {
    if (initialSpeed != null) {
      setCurrentSpeed(Math.max(0, Math.round(initialSpeed)));
    } else if (driver) {
      const now = Date.now();
      if (prevDriverPos.current) {
        const distMeters = haversineMeters(prevDriverPos.current, driver);
        const timeSec = (now - prevDriverTime.current) / 1000;
        if (timeSec > 0.5 && timeSec < 30) {
          const calculatedSpeed = Math.round((distMeters / timeSec) * 3.6);
          if (calculatedSpeed >= 0 && calculatedSpeed < 120) {
            setCurrentSpeed(prev => (prev === 0 ? calculatedSpeed : Math.round(prev * 0.4 + calculatedSpeed * 0.6)));
          }
        }
      }
      prevDriverPos.current = driver;
      prevDriverTime.current = now;
    }
  }, [driver, initialSpeed]);

  // बची हुई दूरी (Remaining Distance) और समय (Dynamic ETA) का घटना
  useEffect(() => {
    const currentLoc = driver ?? me;
    const destination = drop ?? pickup;
    if (!currentLoc || !destination) {
      setRemainingKm(null);
      setRemainingMins(null);
      return;
    }

    let leftMeters = 0;
    if (route && route.length > 1) {
      // रूट पर ड्राइवर का सबसे नज़दीकी बिंदु ढूंढें
      let closestIdx = 0;
      let minDistance = Infinity;
      for (let i = 0; i < route.length; i++) {
        const d = haversineMeters(currentLoc, route[i]);
        if (d < minDistance) {
          minDistance = d;
          closestIdx = i;
        }
      }
      // वहाँ से गंतव्य तक की बची हुई दूरी जोड़ें
      for (let i = closestIdx; i < route.length - 1; i++) {
        leftMeters += haversineMeters(route[i], route[i + 1]);
      }
      if (leftMeters === 0) leftMeters = haversineMeters(currentLoc, destination);
    } else {
      leftMeters = haversineMeters(currentLoc, destination);
    }

    const kmLeft = Math.max(0.1, leftMeters / 1000);
    setRemainingKm(kmLeft);

    // गति के आधार पर समय का घटना (कम से कम 25 km/h की औसत गति)
    const effectiveSpeed = currentSpeed > 10 ? currentSpeed : 25;
    const minsLeft = Math.max(1, Math.round((kmLeft / effectiveSpeed) * 60));
    setRemainingMins(minsLeft);

    // पहुंचने का समय (ETA Clock)
    const etaDate = new Date(Date.now() + minsLeft * 60000);
    const hours = etaDate.getHours();
    const minutes = etaDate.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const formattedHours = hours % 12 || 12;
    setEtaTime(`${formattedHours}:${String(minutes).padStart(2, '0')} ${ampm}`);
  }, [driver, me, drop, pickup, route, currentSpeed]);

  // 3. मार्कर अपडेट और स्मूथ ड्राइविंग एनिमेशन
  useEffect(() => {
    const instance = map.current;
    const g = (window as any).google;
    if (!instance || !g) return;

    // A (Pickup Pin)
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

    // B (Drop Pin)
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

    // आपकी लोकेशन (Blue Pulse Pin)
    if (me && !followDriver) {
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
    } else {
      meMarker.current?.setMap(null);
      meMarker.current = null;
    }

    // ड्राइवर गाड़ी मार्कर (स्मूथ रोड मूवमेंट + 3D कैमरा रोटेशन)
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
        label: { text: vehicleIcon(vehicleCategory), fontSize: '28px' },
        title: 'Vehicle',
      });
    } else {
      driverMarker.current.setLabel({ text: vehicleIcon(vehicleCategory), fontSize: '28px' });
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
        const duration = 9_000;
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
            } catch {
              /* old engine fallback */
            }
          }

          if (progress < 1) driverAnimation.current = requestAnimationFrame(animate);
          else driverAnimation.current = null;
        };
        driverAnimation.current = requestAnimationFrame(animate);
      }
    }
  }, [pickup, drop, me, driver, vehicleCategory, followDriver, ready]);

  // 4. रास्ता (Google Maps 2-Layer Road Line)
  useEffect(() => {
    const instance = map.current;
    const g = (window as any).google;
    if (!instance || !g) return;

    if (route && route.length > 1) {
      dottedLine.current?.setMap(null);
      dottedLine.current = null;

      const path = route.map(toMapPoint);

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

  // 5. ऑटो-फ़िट बाउंड्स (जब नेविगेशन मोड न हो)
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
    else {
      extend(pickup);
      extend(drop);
    }
    extend(me);
    extend(driver);

    if (count > 1) instance.fitBounds(bounds, { top: 120, right: 30, bottom: 250, left: 30 });
    else if (count === 1) {
      instance.setCenter(bounds.getCenter());
      instance.setZoom(15);
    }
  }, [pickup, drop, route, me, driver, followDriver, ready]);

  // ट्रैफ़िक स्थिति (Traffic condition)
  const isHeavyTraffic = currentSpeed > 0 && currentSpeed < 15;
  const isModerateTraffic = currentSpeed >= 15 && currentSpeed < 30;

  return (
    <div className="relative w-full h-full overflow-hidden bg-muted">
      {/* 🗺️ असली फुल स्क्रीन Google Map */}
      <div ref={element} className="w-full h-full min-h-[500px]" role="application" aria-label="Map" />
      {err && (
        <div className="absolute top-20 left-4 right-4 bg-destructive/90 text-white p-3 rounded-xl text-xs z-30">
          {err}
        </div>
      )}

      {/* 🚦 साफ़-सुथरे गूगल मैप्स फ़्लोटिंग कंट्रोल्स (दाहिनी तरफ) */}
      <div className="absolute right-3 top-3 z-20 flex flex-col gap-2">
        {/* लाइव ट्रैफ़िक लेयर टॉगल */}
        <button
          type="button"
          title="Live Traffic"
          className={`w-9 h-9 flex items-center justify-center rounded-xl shadow-lg border transition ${
            trafficOn ? 'bg-amber-500 text-white border-amber-600' : 'bg-card/95 text-foreground border-border hover:bg-card'
          }`}
          onClick={() => setTrafficOn(v => !v)}
        >
          <Car size={17} />
        </button>

        {/* सैटेलाइट टॉगल */}
        <button
          type="button"
          title="Satellite View"
          className={`w-9 h-9 flex items-center justify-center rounded-xl shadow-lg border transition ${
            satOn ? 'bg-primary text-primary-foreground border-primary' : 'bg-card/95 text-foreground border-border hover:bg-card'
          }`}
          onClick={() => setSatOn(v => !v)}
        >
          <Layers size={17} />
        </button>

        {/* री-सेंटर (My Location / Driver) */}
        <button
          type="button"
          title="Re-center"
          className="w-9 h-9 flex items-center justify-center rounded-xl shadow-lg border bg-card/95 text-foreground border-border hover:bg-card active:scale-95 transition"
          onClick={handleRecenter}
        >
          <LocateFixed size={17} />
        </button>
      </div>

      {/* 🟢 ऑनगोइंग राइड: Google Maps डार्क ग्रीन नेविगेशन बैनर (Top Header) */}
      {followDriver && driver && (
        <div className="absolute top-3 left-3 right-14 z-20 flex items-center gap-3 bg-[#0f5132] text-white px-3.5 py-2.5 rounded-2xl shadow-xl backdrop-blur-md bg-opacity-95 border border-emerald-600/40">
          <div className="bg-white/20 p-2 rounded-xl flex items-center justify-center shrink-0">
            <Navigation size={18} className="rotate-45 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[10px] font-bold tracking-wider uppercase text-emerald-200">
              लाइव नेविगेशन जारी है
            </div>
            <div className="text-xs font-semibold truncate text-white">
              गंतव्य की ओर (Heading to destination)
            </div>
          </div>
        </div>
      )}

      {/* 🏎️ Google Maps Navigation Bottom HUD: स्पीडोमीटर + घटता हुआ समय/दूरी + ट्रैफ़िक */}
      {followDriver && driver && (
        <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center gap-2.5">
          {/* ⭕ गूगल मैप्स स्पीडोमीटर (Circular Speedometer Badge) */}
          <div className="w-16 h-16 rounded-full bg-card/95 backdrop-blur-md shadow-2xl border-2 border-border flex flex-col items-center justify-center shrink-0">
            <span className="text-lg font-black tracking-tighter text-foreground leading-none">
              {currentSpeed}
            </span>
            <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground mt-0.5">
              km/h
            </span>
          </div>

          {/* 📊 लाइव ईटीए + दूरी + समय कार्ड */}
          <div className="flex-1 bg-card/95 backdrop-blur-md px-3.5 py-2.5 rounded-2xl shadow-2xl border border-border flex items-center justify-between min-w-0">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-extrabold text-[#0F9D58] leading-none">
                  {remainingMins != null ? `${remainingMins} min` : 'रास्ते में'}
                </span>
                {etaTime && (
                  <span className="text-xs font-medium text-muted-foreground">
                    • {etaTime}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground font-semibold mt-1">
                <span>
                  {remainingKm != null
                    ? remainingKm < 1
                      ? `${Math.round(remainingKm * 1000)} m`
                      : `${remainingKm.toFixed(1)} km`
                    : ''}
                </span>

                {/* 🚦 ट्रैफ़िक स्टेटस इंडिकेटर */}
                <span className="text-[10px] px-1.5 py-0.5 rounded-md font-bold flex items-center gap-1 bg-muted">
                  {isHeavyTraffic ? (
                    <span className="text-rose-500">🔴 भारी ट्रैफ़िक</span>
                  ) : isModerateTraffic ? (
                    <span className="text-amber-500">🟡 धीमा ट्रैफ़िक</span>
                  ) : (
                    <span className="text-emerald-500">🟢 सामान्य ट्रैफ़िक</span>
                  )}
                </span>
              </div>
            </div>

            <div className="p-2 bg-primary/10 text-primary rounded-xl shrink-0">
              <MapPin size={18} className="text-rose-500" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
