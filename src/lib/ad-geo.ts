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
 * अगर GPS लोकेशन मौजूद है: केवल वही विज्ञापन दिखेंगे जो उस शहर की दूरी (radius) के अंदर हों।
 * अगर GPS नहीं मिला: तो केवल वो विज्ञापन दिखेंगे जिनका कोई शहर तय न हो (All-city)। सीमित शहर वाले विज्ञापन दूर के लोगों को नहीं दिखेंगे।
 */
export function adsNear<T extends GeoAd>(ads: T[], pos: { lat: number; lng: number } | null): T[] {
  if (!pos) {
    // अगर फोन की लोकेशन अभी नहीं मिली है, तो किसी खास शहर के 10-50km वाले विज्ञापन न दिखाएँ
    return ads.filter((a) => a.target_latitude == null || a.target_longitude == null);
  }
  return ads.filter((a) => {
    if (a.target_latitude == null || a.target_longitude == null) return true;
    const dist = distanceKm(pos.lat, pos.lng, a.target_latitude, a.target_longitude);
    const radius = a.target_radius_km ?? 50;
    return dist <= radius;
  });
}
