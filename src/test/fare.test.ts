import { it, expect } from 'vitest';
import { upfrontFare } from '@/lib/fare';
it('auto 5 km = 25 + 10×5 = ₹75',()=>expect(upfrontFare(25,10,5)).toBe(75));
it('chota hathi 2.4 km = 80 + 18×2.4 ≈ ₹123',()=>expect(upfrontFare(80,18,2.4)).toBe(123));
