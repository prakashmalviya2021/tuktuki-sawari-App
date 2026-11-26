import { describe, expect, it } from 'vitest';
import { phoneEmail, vehicleYearAllowed, missingFields, type SignupField } from '@/lib/signup-rules';
describe('Signup rules', () => {
  it('uses phone-only hidden login addresses', () => { expect(phoneEmail('+91 9876543210')).toBe('9876543210@tuktuki.local'); expect(() => phoneEmail('123')).toThrow(); });
  it('blocks vehicles over 10 years old', () => { expect(vehicleYearAllowed(2016,2026)).toBe(true); expect(vehicleYearAllowed(2015,2026)).toBe(false); expect(vehicleYearAllowed(2027,2026)).toBe(false); });
  it('does not require paused fields', () => { const field = { field_key: 'dl_photo', is_active: false, is_required: true } as SignupField; expect(missingFields([field],{})).toHaveLength(0); expect(missingFields([{...field,is_active:true}],{})).toHaveLength(1); });
});