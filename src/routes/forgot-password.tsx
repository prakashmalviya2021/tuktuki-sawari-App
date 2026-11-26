import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useState, type FormEvent } from 'react';
import { Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/components/language';
import { resetPasswordWithDob } from '@/lib/account.functions';

export const Route = createFileRoute('/forgot-password')({
  head: () => ({ meta: [
    { title: 'Forgot password · Tuktuki' },
    { name: 'description', content: 'Reset your Tuktuki password with your mobile number and date of birth.' },
    { property: 'og:title', content: 'Reset your Tuktuki password' },
    { property: 'og:description', content: 'Free password reset with mobile number and date of birth.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  component: ForgotPage,
});

function ForgotPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const reset = useServerFn(resetPasswordWithDob);
  const [phone, setPhone] = useState(''); const [dob, setDob] = useState('');
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [ok, setOk] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setErr('');
    if (!/^\d{10}$/.test(phone)) return setErr(t('Enter a 10-digit mobile number.', '10 अंकों का मोबाइल नंबर डालें।'));
    if (!dob) return setErr(t('Enter your date of birth.', 'अपनी जन्मतिथि डालें।'));
    if (pw.length < 6) return setErr(t('Password must be at least 6 characters.', 'पासवर्ड कम से कम 6 अक्षर का हो।'));
    if (pw !== pw2) return setErr(t('Both passwords must match.', 'दोनों पासवर्ड एक जैसे होने चाहिए।'));
    setBusy(true);
    try {
      const r = await reset({ data: { phone, dob, password: pw } });
      if (!r.ok) { setErr(t('Mobile number and date of birth do not match.', 'मोबाइल नंबर और जन्मतिथि मेल नहीं खाते।')); return; }
      setOk(true); setTimeout(() => void navigate({ to: '/auth', search: { role: 'rider' } }), 2000);
    } catch { setErr(t('Please try again.', 'कृपया दोबारा प्रयास करें।')); }
    finally { setBusy(false); }
  }
  return <main className="auth-page">
    <span className="eyebrow">{t('FORGOT PASSWORD', 'पासवर्ड भूल गए')}</span>
    <h1>{t('Set a new password', 'नया पासवर्ड बनाएँ')}</h1>
    {ok ? <p role="status" className="text-primary">{t('✅ Your new password is saved. You can now sign in.', '✅ आपका नया पासवर्ड सेव हो गया है! अब आप लॉगिन कर सकते हैं।')}</p> :
    <form onSubmit={submit} className="signup-fields">
      <label className="field"><span>{t('Mobile number', 'मोबाइल नंबर')}</span><input type="tel" inputMode="numeric" maxLength={10} value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, ''))} required /></label>
      <label className="field"><span>{t('Date of birth', 'जन्मतिथि')}</span><input type="date" value={dob} onChange={e => setDob(e.target.value)} required /></label>
      <label className="field"><span>{t('New password', 'नया पासवर्ड')}</span><input type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} required /></label>
      <label className="field"><span>{t('Confirm new password', 'नया पासवर्ड दोबारा')}</span><input type="password" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} required /></label>
      {err && <div role="alert" className="form-error">{err}</div>}
      <Button disabled={busy} size="lg">{busy ? <Loader2 className="animate-spin" /> : <Save />}{busy ? t('Saving…', 'सेव हो रहा है…') : t('Save new password', 'नया पासवर्ड सेव करें')}</Button>
    </form>}
    <Link to="/auth" search={{ role: 'rider' }} className="register-card"><span>{t('Back to sign in', 'लॉगिन पर वापस')}</span></Link>
  </main>;
}
