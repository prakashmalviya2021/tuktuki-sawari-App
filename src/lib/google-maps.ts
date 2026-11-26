// Loads the Google Maps JavaScript API once, using the key from VITE_GOOGLE_MAPS_API_KEY.
/* eslint-disable @typescript-eslint/no-explicit-any */
let loading: Promise<any> | null = null;

export function mapsKey(): string {
  return (import.meta.env['VITE_GOOGLE_MAPS_API_KEY'] as string | undefined) ?? '';
}

export function loadGoogleMaps(): Promise<any> {
  if (typeof window === 'undefined') return Promise.reject(new Error('browser only'));
  const w = window as any;
  if (w.google?.maps?.importLibrary) return Promise.resolve(w.google);
  if (loading) return loading;
  const key = mapsKey();
  if (!key) return Promise.reject(new Error('Google Maps API key missing (VITE_GOOGLE_MAPS_API_KEY)'));
  loading = new Promise((res, rej) => {
    w.__tuktukiMapsReady = () => res(w.google);
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&loading=async&callback=__tuktukiMapsReady&language=en&region=IN&v=weekly`;
    s.async = true;
    s.onerror = () => { loading = null; rej(new Error('Google Maps failed to load')); };
    document.head.appendChild(s);
  });
  return loading;
}

export async function lib(name: string): Promise<any> {
  const g = await loadGoogleMaps();
  return g.maps.importLibrary(name);
}
