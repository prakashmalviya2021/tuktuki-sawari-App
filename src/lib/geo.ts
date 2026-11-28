// Google Maps Platform: Places autocomplete, Geocoding and Routes (key: VITE_GOOGLE_MAPS_API_KEY).
/* eslint-disable @typescript-eslint/no-explicit-any */
import { lib } from '@/lib/google-maps';

export type LatLng = [number, number];
export type Place = { label: string; pos: LatLng };
export type Suggestion = { label: string; id: string; pos?: LatLng };
export type RoadRoute = { km: number; minutes: number; line: LatLng[] };

const EARTH_RADIUS_METERS = 6_371_008.8;

export function distanceToRouteMeters(point: LatLng, line: LatLng[]): number {
  if (line.length < 2) return Number.POSITIVE_INFINITY;
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const latitude = radians(point[0]);
  let closest = Number.POSITIVE_INFINITY;

  for (let index = 0; index < line.length - 1; index += 1) {
    const start = line[index];
    const end = line[index + 1];
    if (!start || !end) continue;

    const project = (coordinate: LatLng): [number, number] => [
      radians(coordinate[1] - point[1]) * Math.cos(latitude) * EARTH_RADIUS_METERS,
      radians(coordinate[0] - point[0]) * EARTH_RADIUS_METERS,
    ];
    const a = project(start);
    const b = project(end);
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const lengthSquared = dx * dx + dy * dy;
    const fraction = lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, -(a[0] * dx + a[1] * dy) / lengthSquared));
    closest = Math.min(closest, Math.hypot(a[0] + fraction * dx, a[1] + fraction * dy));
  }

  return closest;
}

let session: any = null;

export async function searchPlaces(q: string, near?: LatLng | null, signal?: AbortSignal): Promise<Suggestion[]> {
  if (q.trim().length < 3) return [];
  const places = await lib('places');
  if (!session) session = new places.AutocompleteSessionToken();
  const req: any = { input: q, includedRegionCodes: ['in'], sessionToken: session, language: 'en' };
  if (near) req.locationBias = { center: { lat: near[0], lng: near[1] }, radius: 50000 };
  const { suggestions } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions(req);
  if (signal?.aborted) return [];
  return (suggestions ?? []).filter((s: any) => s.placePrediction).slice(0, 6)
    .map((s: any) => ({ label: s.placePrediction.text.toString(), id: s.placePrediction.placeId }));
}

export async function resolvePlace(s: Suggestion): Promise<Place> {
  if (s.pos) return { label: s.label, pos: s.pos };
  const places = await lib('places');
  const place = new places.Place({ id: s.id });
  await place.fetchFields({ fields: ['location', 'formattedAddress'] });
  session = null;
  return { label: s.label, pos: [place.location.lat(), place.location.lng()] };
}

export async function reverseGeocode(pos: LatLng): Promise<string> {
  const fallback = `${pos[0].toFixed(5)}, ${pos[1].toFixed(5)}`;
  try {
    const { Geocoder } = await lib('geocoding');
    const { results } = await new Geocoder().geocode({ location: { lat: pos[0], lng: pos[1] } });
    return results?.[0]?.formatted_address ?? fallback;
  } catch { return fallback; }
}

export async function roadRoute(a: LatLng, b: LatLng): Promise<RoadRoute | null> {
  try {
    const { Route } = await lib('routes');
    const { routes } = await Route.computeRoutes({
      origin: { lat: a[0], lng: a[1] }, destination: { lat: b[0], lng: b[1] }, travelMode: 'DRIVING',
      fields: ['distanceMeters', 'durationMillis', 'path'],
    });
    const r = routes?.[0]; if (!r) return null;
    return { km: (r.distanceMeters ?? 0) / 1000, minutes: Math.max(1, Math.round((r.durationMillis ?? 0) / 60000)), line: (r.path ?? []).map((p: any) => [p.lat, p.lng] as LatLng) };
  } catch {
    try {
      const { DirectionsService } = await lib('routes');
      const res = await new DirectionsService().route({ origin: { lat: a[0], lng: a[1] }, destination: { lat: b[0], lng: b[1] }, travelMode: 'DRIVING' });
      const leg = res.routes?.[0]?.legs?.[0]; if (!leg) return null;
      return { km: leg.distance.value / 1000, minutes: Math.max(1, Math.round(leg.duration.value / 60)), line: res.routes[0].overview_path.map((p: any) => [p.lat(), p.lng()] as LatLng) };
    } catch { return null; }
  }
}

export function currentPosition(): Promise<LatLng> {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('no gps'));
    navigator.geolocation.getCurrentPosition(p => res([p.coords.latitude, p.coords.longitude]), rej, { enableHighAccuracy: true, timeout: 15000 });
  });
}

export function watchPosition(cb: (p: LatLng) => void): () => void {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return () => {};
  const id = navigator.geolocation.watchPosition(p => cb([p.coords.latitude, p.coords.longitude]), () => {}, { enableHighAccuracy: true });
  return () => navigator.geolocation.clearWatch(id);
}
