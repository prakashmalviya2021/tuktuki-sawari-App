import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Camera, Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/components/language';
import { compressImage } from '@/lib/image-compress';

export function ProfileAvatar({ userId, path, name, onSaved }: { userId: string; path: string | null; name: string; onSaved: () => void }) {
  const { t } = useLanguage();
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    setUrl(null);
    if (path) void supabase.storage.from('profile-photos').createSignedUrl(path, 3600).then(r => setUrl(r.data?.signedUrl ?? null));
  }, [path]);
  const initials = name.split(' ').filter(Boolean).map(s => s[0]).join('').slice(0, 2).toUpperCase() || '?';
  async function pick(file?: File) {
    if (!file) return;
    setBusy(true); setMsg('');
    try {
      const small = await compressImage(file, 600, 0.8);
      const p = `${userId}/avatar/${Date.now()}.jpg`;
      const { error } = await supabase.storage.from('profile-photos').upload(p, small, { contentType: small.type });
      if (error) throw error;
      const { error: e2 } = await supabase.from('profiles').update({ photo_path: p }).eq('id', userId);
      if (e2) throw e2;
      setMsg(t('Photo saved.', 'फ़ोटो सेव हो गई।')); onSaved();
    } catch { setMsg(t('Photo could not be saved. Try again.', 'फ़ोटो सेव नहीं हुई। फिर कोशिश करें।')); }
    finally { setBusy(false); if (input.current) input.current.value = ''; }
  }
  return <div className="flex flex-col items-center gap-2 py-2">
    <button type="button" aria-label={t('Change photo', 'फ़ोटो बदलें')} onClick={() => input.current?.click()} className="relative h-28 w-28 rounded-full bg-primary text-primary-foreground text-3xl font-bold flex items-center justify-center overflow-hidden ring-4 ring-primary/30">
      {url ? <img src={url} alt={name} className="h-full w-full object-cover" /> : initials}
      <span className="absolute bottom-1 right-1 rounded-full bg-background text-foreground p-1.5 shadow">{busy ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}</span>
    </button>
    <input ref={input} type="file" accept="image/*" hidden onChange={e => void pick(e.target.files?.[0])} />
    {msg && <p role="status" className="muted small">{msg}</p>}
  </div>;
}

export function ChangePassword({ phone }: { phone: string }) {
  const { t } = useLanguage();
  const [cur, setCur] = useState(''); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [ok, setOk] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault(); setErr(''); setOk('');
    if (pw.length < 6) return setErr(t('New password must be at least 6 characters.', 'नया पासवर्ड कम से कम 6 अक्षर का हो।'));
    if (pw !== pw2) return setErr(t('Both passwords must match.', 'दोनों पासवर्ड एक जैसे होने चाहिए।'));
    setBusy(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      const email = u.user?.email ?? `${phone}@tuktuki.local`;
      const { error: signErr } = await supabase.auth.signInWithPassword({ email, password: cur });
      if (signErr) { setErr(t('Current password is wrong.', 'वर्तमान पासवर्ड ग़लत है।')); return; }
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) { setErr(t('Password could not be saved. Try again.', 'पासवर्ड सेव नहीं हुआ। फिर कोशिश करें।')); return; }
      setCur(''); setPw(''); setPw2(''); setOk(t('✅ New password saved.', '✅ नया पासवर्ड सेव हो गया।'));
    } finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="panel signup-fields">
    <h2>{t('Change password', 'पासवर्ड बदलें')}</h2>
    <label className="field">{t('Current password', 'वर्तमान पासवर्ड')}<Input type="password" autoComplete="current-password" value={cur} onChange={e => setCur(e.target.value)} required /></label>
    <label className="field">{t('New password', 'नया पासवर्ड')}<Input type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} required /></label>
    <label className="field">{t('Confirm new password', 'नया पासवर्ड दोबारा')}<Input type="password" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} required /></label>
    {err && <p role="alert" className="form-error">{err}</p>}
    {ok && <p role="status" className="text-primary">{ok}</p>}
    <Button type="submit" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Save size={16} />}{busy ? t('Saving…', 'सेव हो रहा है…') : t('Save password', 'पासवर्ड सेव करें')}</Button>
  </form>;
}
