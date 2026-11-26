/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from 'react';
import { loadGoogleMaps } from '@/lib/google-maps';
type P = [number, number];
const ll = (p: P) => ({ lat: p[0], lng: p[1] });

export default function RideMap({ pickup, drop, route, me, driver, onPick }: { pickup: P | null; drop: P | null; route?: P[] | null | undefined; me?: P | null | undefined; driver?: P | null | undefined; onPick?: ((p: P) => void) | undefined }) {
  const el = useRef<HTMLDivElement>(null); const map = useRef<any>(null); const items = useRef<any[]>([]);
  const cb = useRef(onPick); cb.current = onPick; const [satOn, setSatOn] = useState(false); const [ready, setReady] = useState(false); const [err, setErr] = useState('');
  useEffect(() => {
    let off = false;
    loadGoogleMaps().then(g => {
      if (off || !el.current) return;
      const m = new g.maps.Map(el.current, { center: { lat: 22.7196, lng: 75.8577 }, zoom: 13, clickableIcons: false, mapTypeControl: false, streetViewControl: false, fullscreenControl: false, gestureHandling: 'greedy' });
      m.addListener('click', (e: any) => cb.current?.([e.latLng.lat(), e.latLng.lng()]));
      map.current = m; setReady(true);
    }).catch(e => setErr(String(e.message ?? e)));
    return () => { off = true; };
  }, []);
  useEffect(() => { map.current?.setMapTypeId(satOn ? 'hybrid' : 'roadmap'); }, [satOn, ready]);
  useEffect(() => {
    const m = map.current; const g = (window as any).google; if (!m || !g) return;
    items.current.forEach(i => i.setMap(null)); items.current = [];
    const add = (i: any) => items.current.push(i);
    const b = new g.maps.LatLngBounds(); let n = 0; const ext = (p: P) => { b.extend(ll(p)); n++; };
    if (route && route.length > 1) { add(new g.maps.Polyline({ map: m, path: route.map(ll), strokeColor: '#1a73e8', strokeWeight: 6, strokeOpacity: 0.9 })); route.forEach(ext); }
    else if (pickup && drop) add(new g.maps.Polyline({ map: m, path: [ll(pickup), ll(drop)], strokeColor: '#1a73e8', strokeOpacity: 0, icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 3 }, offset: '0', repeat: '14px' }] }));
    if (me) { add(new g.maps.Marker({ map: m, position: ll(me), icon: { path: g.maps.SymbolPath.CIRCLE, scale: 8, fillColor: '#1a73e8', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 3 }, title: 'You' })); ext(me); }
    if (driver) { add(new g.maps.Marker({ map: m, position: ll(driver), label: { text: '🛺', fontSize: '22px' }, icon: { path: g.maps.SymbolPath.CIRCLE, scale: 0 }, title: 'Driver' })); ext(driver); }
    if (pickup) { add(new g.maps.Marker({ map: m, position: ll(pickup), label: 'A', title: 'Pickup' })); ext(pickup); }
    if (drop) { add(new g.maps.Marker({ map: m, position: ll(drop), label: 'B', title: 'Drop' })); ext(drop); }
    if (n > 1) m.fitBounds(b, 40); else if (n === 1) { m.setCenter(b.getCenter()); m.setZoom(15); }
  }, [pickup, drop, route, me, driver, ready]);
  return <div className="ride-map-wrap"><div ref={el} className="ride-map" role="application" aria-label="Map">{err && <p className="muted small" style={{ padding: 16 }}>{err}</p>}</div><button type="button" className="map-toggle" onClick={() => setSatOn(s => !s)}>{satOn ? 'Map' : 'Satellite'}</button></div>;
}
