export type GeoAd = {
  target_latitude: number | null;
  target_longitude: number | null;
  target_radius_km: number | null;
};

export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(bLat - aLat),
    dLng = r(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** 
 * अगर GPS मिला और दायरे में विज्ञापन हैं, तो वही दिखेंगे।
 * अगर GPS नहीं मिला या यूज़र शहर से दूर है, तो सभी सक्रिय विज्ञापन दिखेंगे ताकि खाली डमी बॉक्स न आए।
 */
export function adsNear<T extends GeoAd>(ads: T[], pos: { lat: number; lng: number } | null): T[] {
  if (!pos) {
    return ads;
  }
  const inRange = ads.filter((a) => {
    if (a.target_latitude == null || a.target_longitude == null) return true;
    const dist = distanceKm(pos.lat, pos.lng, a.target_latitude, a.target_longitude);
    const radius = a.target_radius_km ?? 50;
    return dist <= radius;
  });
  return inRange.length > 0 ? inRange : ads;
}
