export const distanceKmBetween=(a:[number,number],b:[number,number])=>{const r=(d:number)=>d*Math.PI/180;const dLat=r(b[0]-a[0]),dLng=r(b[1]-a[1]);const h=Math.sin(dLat/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dLng/2)**2;return 12742*Math.asin(Math.sqrt(h));};
/** Upfront fare = base fare + per-km rate × distance, rounded to whole rupees. */
export const upfrontFare=(base:number,perKm:number,km:number)=>Math.round(base+perKm*km);
