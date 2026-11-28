import { z } from 'zod';

const mobile = z.string().trim().regex(/^[0-9]{10}$/, 'Enter a 10-digit mobile number.');
export const profileEditSchema = z.object({
  first_name: z.string().trim().min(1, 'Enter your first name.').max(100),
  last_name: z.string().trim().max(100).default(''),
  phone: mobile,
  emergency_phone: z.union([mobile, z.literal('')]),
  gender: z.string().optional().nullable(),
  dob: z.string().optional().nullable(),
}).strict();
export type ProfileEdit = z.infer<typeof profileEditSchema>;
export function isDuplicateMobile(error: { code?: string | undefined; message?: string | undefined }) {
  return ['23505', 'email_exists', 'email_already_exists', 'user_already_exists'].includes(error.code ?? '') || /already.*(registered|exists)|duplicate key|profiles_phone_key/i.test(error.message ?? '');
}/** Accounts not signed in by mobile (e.g. admin email login) send an empty phone; the server keeps their phone unchanged. */
export const profileSaveSchema = profileEditSchema.extend({ phone: z.union([mobile, z.literal('')]) }).strict();
export type ProfileSave = z.infer<typeof profileSaveSchema>;
export const isPhoneLogin = (email?: string | null) => /^[0-9]{10}@tuktuki\.local$/.test(email ?? '');
