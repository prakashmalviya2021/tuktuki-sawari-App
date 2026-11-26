export type SignupField = { field_key: string; label_en: string; label_hi: string | null; field_type: string; options: unknown; step: string; is_active: boolean; is_required: boolean; is_custom: boolean };
export function phoneEmail(phone: string) {
  const normalized = phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
  if (!/^\d{10}$/.test(normalized)) throw new Error('Enter a 10-digit mobile number.');
  return `${normalized}@tuktuki.local`;
}
export function vehicleYearAllowed(year: number, currentYear: number) { return Number.isInteger(year) && year >= currentYear - 10 && year <= currentYear; }
export function missingFields(fields: SignupField[], values: Record<string, string>) { return fields.filter(f => f.is_active && f.is_required && !values[f.field_key]?.trim()); }
export const documentGroups: { type:'RC'|'Aadhaar'|'Driving License'|'Insurance'|'PAN'|'Fitness'|'Permit';file?:string;number?:string;expiry?:string }[] = [
  { type: 'RC' as const, file: 'rc_photo' },
  { type: 'Aadhaar' as const, file: 'aadhaar_photo', number: 'aadhaar_number' },
  { type: 'Driving License' as const, file: 'dl_photo', number: 'dl_number', expiry: 'dl_expiry' },
  { type: 'Insurance' as const, file: 'insurance_photo', expiry: 'insurance_expiry' },
  { type: 'PAN' as const, file: 'pan_photo', number: 'pan_number' },
  { type: 'Fitness' as const, expiry: 'fitness_expiry' },
  { type: 'Permit' as const, expiry: 'permit_expiry' },
];