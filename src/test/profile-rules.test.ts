import { describe, expect, it } from 'vitest';
import { profileEditSchema, isDuplicateMobile } from '@/lib/profile-rules';

const valid = { first_name: 'Prakash', last_name: 'Malviya', phone: '9876543210', emergency_phone: '9123456780' };
describe('Profile editing rules', () => {
  it('accepts a name, 10-digit mobile and emergency number', () => {
    expect(profileEditSchema.parse(valid)).toEqual(valid);
    expect(profileEditSchema.safeParse({ ...valid, phone: '123' }).success).toBe(false);
  });
  it('allows no emergency number but rejects invalid emergency numbers', () => {
    expect(profileEditSchema.safeParse({ ...valid, emergency_phone: '' }).success).toBe(true);
    expect(profileEditSchema.safeParse({ ...valid, emergency_phone: '123' }).success).toBe(false);
  });
  it('rejects blank names and unauthorized fields', () => {
    expect(profileEditSchema.safeParse({ ...valid, first_name: ' ' }).success).toBe(false);
    expect(profileEditSchema.safeParse({ ...valid, role: 'admin' }).success).toBe(false);
  });
  it('recognizes duplicate mobile errors without treating other failures as duplicates', () => {
    expect(isDuplicateMobile({ code: '23505' })).toBe(true);
    expect(isDuplicateMobile({ code: 'email_exists' })).toBe(true);
    expect(isDuplicateMobile({ message: 'A user with this email address has already been registered' })).toBe(true);
    expect(isDuplicateMobile({ message: 'Network unavailable' })).toBe(false);
  });
});
import { profileSaveSchema, isPhoneLogin } from '@/lib/profile-rules';
describe('admin/email account profile save', () => {
  it('accepts a name-only save with empty phone', () => expect(profileSaveSchema.safeParse({ first_name: 'Prakash', last_name: 'Malviya', phone: '', emergency_phone: '' }).success).toBe(true));
  it('accepts an empty surname', () => expect(profileSaveSchema.safeParse({ first_name: 'Harpal', last_name: '', phone: '9876543210', emergency_phone: '' }).success).toBe(true));
  it('detects phone logins only for 10-digit tuktuki emails', () => { expect(isPhoneLogin('7974349997@tuktuki.local')).toBe(true); expect(isPhoneLogin('pm6269768@gmail.com')).toBe(false); });
});
