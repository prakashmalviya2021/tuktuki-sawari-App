import { describe, it, expect } from 'vitest';
import { adsNear } from '@/lib/ad-geo';
const indore={target_latitude:22.7196,target_longitude:75.8577,target_radius_km:50};
describe('ad radius',()=>{
 it('shows an Indore ad in Dewas (~35 km)',()=>expect(adsNear([indore],{lat:22.9676,lng:76.0534})).toHaveLength(1));
 it('hides an Indore ad in Ujjain (~52 km)',()=>expect(adsNear([indore],{lat:23.1765,lng:75.7885})).toHaveLength(0));
 it('shows all ads to everyone when device location is unavailable',()=>expect(adsNear([indore],null)).toHaveLength(1));
});
