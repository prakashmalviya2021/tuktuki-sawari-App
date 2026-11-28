/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from 'react';
import { loadGoogleMaps } from '@/lib/google-maps';
import type { LatLng } from '@/lib/geo';

const toMapPoint = (point: LatLng) => ({ lat: point[0], lng: point[1] });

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
  const followStarted = useRef(false);
  const followRef = useRef(followDriver);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;
  followRef.current = followDriver;
  const [satOn, setSatOn] = useState(false);
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    let cancelled = false;
    void loadGoogleMaps().then(g => {
      if (cancelled || !element.current) return;
      const initialCenter = me ?? pickup ?? driver ?? [22.7196, 75.8577];
      const instance = new g.maps.Map(element.current, {
        center: toMapPoint(initialCenter),
        zoom: 13,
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
        label: { text: vehicleIcon(vehicleCategory), fontSize: '24px' },
        title: 'Driver',
      });
    } else {
      driverMarker.current.setLabel({ text: vehicleIcon(vehicleCategory), fontSize: '24px' });
      if (driverAnimation.current !== null) cancelAnimationFrame(driverAnimation.current);
      const startingPoint = driverMarker.current.getPosition();
      const start: LatLng = startingPoint ? [startingPoint.lat(), startingPoint.lng()] : driver;
      const deltaLat = driver[0] - start[0];
      const deltaLng = driver[1] - start[1];
      if (Math.abs(deltaLat) + Math.abs(deltaLng) < 0.000001 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        driverMarker.current.setPosition(toMapPoint(driver));
        driverAnimation.current = null;
      } else {
        const startedAt = performance.now();
        const duration = 11_000;
        const animate = (now: number) => {
          const progress = Math.min(1, (now - startedAt) / duration);
          const position = {
            lat: start[0] + deltaLat * progress,
            lng: start[1] + deltaLng * progress,
          };
          driverMarker.current?.setPosition(position);
          if (followRef.current) instance.setCenter(position);
          if (progress < 1) driverAnimation.current = requestAnimationFrame(animate);
          else driverAnimation.current = null;
        };
        driverAnimation.current = requestAnimationFrame(animate);
      }
    }
  }, [pickup, drop, me, driver, vehicleCategory, ready]);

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

  useEffect(() => {
    const instance = map.current;
    const g = (window as any).google;
    if (!instance || !g || followDriver) return;
    const fitKey = JSON.stringify([pickup, drop, route?.length, route?.[0], route?.[route.length - 1], !pickup && !drop && !route ? me : null]);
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

  useEffect(() => {
    const instance = map.current;
    if (!ready || !instance || !followDriver || !driver) {
      if (!followDriver) followStarted.current = false;
      return;
    }
    if (!followStarted.current) {
      instance.setCenter(toMapPoint(driver));
      instance.setZoom(16);
      followStarted.current = true;
    }
  }, [driver, followDriver, ready]);

  return <div className="ride-map-wrap"><div ref={element} className="ride-map" role="application" aria-label="Map">{err && <p className="muted small" style={{ padding: 16 }}>{err}</p>}</div><button type="button" className="map-toggle" onClick={() => setSatOn(value => !value)}>{satOn ? 'Map' : 'Satellite'}</button></div>;
}