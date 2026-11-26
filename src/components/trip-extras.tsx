import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/components/language';
import { isValidUpi, upiLink } from '@/lib/upi';

const RIDER_REASONS: [string, string][] = [
  ['Driver is taking too long', 'ड्राइवर बहुत देर कर रहा है'],
  ['Wrong pickup location', 'गलत पिकअप जगह'],
  ['Driver not answering phone', 'ड्राइवर फ़ोन नहीं उठा रहा'],
  ['Driver asked for extra money', 'ड्राइवर ज़्यादा पैसे माँग रहा है'],
  ['My plans changed', 'मेरा प्लान बदल गया'],
];
const DRIVER_REASONS: [string, string][] = [
  ['Rider not answering phone', 'सवारी फ़ोन नहीं उठा रही'],
  ['Vehicle problem', 'गाड़ी में खराबी'],
  ['Rider refused pickup', 'सवारी ने आने से मना किया'],
  ['Pickup point too difficult', 'पिकअप जगह पहुँचना मुश्किल'],
];

/** Cancel button that asks for a reason before cancelling. */
export function CancelWithReason({ tripId, who, onDone }: { tripId: string; who: 'rider' | 'driver'; onDone: () => void }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [other, setOther] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const list = who === 'rider' ? RIDER_REASONS : DRIVER_REASONS;
  async function submit() {
    const r = reason === 'Other' ? `Other: ${other.trim()}` : reason;
    setBusy(true); setErr('');
    const { error } = await supabase.rpc('cancel_trip_with_reason' as never, { _trip_id: tripId, _reason: r } as never);
    setBusy(false);
    if (error) { setErr(t('Could not cancel. Please try again.', 'रद्द नहीं हो पाया। फिर से कोशिश करें।')); return; }
    setOpen(false); onDone();
  }
  if (!open) return <Button variant="outline" className="w-full" onClick={() => setOpen(true)}>{t('Cancel ride', 'सवारी रद्द करें')}</Button>;
  return <div className="cash-box" role="dialog" aria-label={t('Why are you cancelling?', 'रद्द करने का कारण')}>
    <p><strong>{t('Why are you cancelling?', 'रद्द करने का कारण चुनें')}</strong></p>
    {[...list, ['Other', 'अन्य'] as [string, string]].map(([en, hi]) => (
      <label key={en} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '4px 0' }}>
        <input type="radio" name={`cr-${tripId}`} checked={reason === en} onChange={() => setReason(en)} /> {t(en, hi)}
      </label>
    ))}
    {reason === 'Other' && <Input placeholder={t('Write the reason', 'कारण लिखें')} value={other} maxLength={150} onChange={e => setOther(e.target.value)} />}
    {err && <div role="alert" className="form-error">{err}</div>}
    <div className="trip-actions">
      <Button variant="outline" onClick={() => setOpen(false)}>{t('Back', 'वापस')}</Button>
      <Button variant="destructive" disabled={busy || !reason || (reason === 'Other' && !other.trim())} onClick={submit}>{busy ? <Loader2 className="animate-spin" /> : t('Confirm cancel', 'रद्द करें')}</Button>
    </div>
  </div>;
}

/** Round driver photo shown to the rider. */
export function DriverPhoto({ path, name }: { path?: string | null | undefined; name: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { setUrl(null); if (path) void supabase.storage.from('profile-photos').createSignedUrl(path, 3600).then(r => setUrl(r.data?.signedUrl ?? null)); }, [path]);
  const initials = name.split(' ').filter(Boolean).map(s => s[0]).join('').slice(0, 2).toUpperCase() || '?';
  return <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-lg font-bold text-primary-foreground">
    {url ? <img src={url} alt={name} className="h-full w-full object-cover" /> : initials}
  </span>;
}

export function UpiQr({ upi, name, amount }: { upi: string; name: string; amount?: number }) {
  const [src, setSrc] = useState('');
  useEffect(() => { void QRCode.toDataURL(upiLink(upi, name, amount), { width: 220, margin: 1 }).then(setSrc); }, [upi, name, amount]);
  return src ? <img src={src} alt={`UPI QR ${upi}`} width={220} height={220} className="mx-auto rounded-md border" /> : null;
}

/** Driver saves UPI ID; QR is generated for free on the phone. */
export function DriverUpiCard({ userId, name }: { userId: string; name: string }) {
  const { t } = useLanguage();
  const [upi, setUpi] = useState('');
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => { void supabase.from('driver_upi' as never).select('upi_id').eq('user_id', userId).maybeSingle().then(({ data }) => { const v = (data as { upi_id: string } | null)?.upi_id ?? ''; setUpi(v); setSaved(v); }); }, [userId]);
  async function save() {
    const v = upi.trim();
    if (!isValidUpi(v)) { setMsg(t('Enter a valid UPI ID, e.g. 9826012345@ybl', 'सही UPI ID डालें, जैसे 9826012345@ybl')); return; }
    setBusy(true); setMsg('');
    const { error } = await supabase.from('driver_upi' as never).upsert({ user_id: userId, upi_id: v } as never);
    setBusy(false);
    if (error) setMsg(t('Could not save. Try again.', 'सेव नहीं हुआ। फिर कोशिश करें।')); else { setSaved(v); setMsg(t('UPI ID saved.', 'UPI ID सेव हो गई।')); }
  }
  return <section className="trip-card">
    <h2>{t('My UPI for payments', 'पेमेंट के लिए मेरी UPI')}</h2>
    <label className="field"><span>UPI ID</span><Input value={upi} onChange={e => setUpi(e.target.value)} placeholder="9826012345@ybl" /></label>
    {msg && <p role="status" className="muted">{msg}</p>}
    <Button className="w-full" disabled={busy} onClick={save}><Save size={16} /> {t('Save UPI', 'UPI सेव करें')}</Button>
    {saved && <div style={{ marginTop: 12, textAlign: 'center' }}><UpiQr upi={saved} name={name} /><p className="muted">{saved}</p></div>}
  </section>;
}
