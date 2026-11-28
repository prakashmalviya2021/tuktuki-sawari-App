import { createFileRoute, useRouter } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState, useRef, useEffect, type FormEvent } from 'react';
import { 
  Pencil, Save, X, LogOut, Trash2, AlertTriangle, Loader2, 
  HelpCircle, MessageSquarePlus, Clock, ChevronRight, Star, 
  User, ArrowLeft, Camera, Image as ImageIcon, Lock, ShieldCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAppMode } from '@/lib/mode';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/components/language';
import { profileSaveSchema, isPhoneLogin, type ProfileSave as ProfileEdit } from '@/lib/profile-rules';
import { updateMyProfile } from '@/lib/profile.functions';
import { ChangePassword } from '@/components/profile-extras';
import { DriverUpiCard } from '@/components/trip-extras';
import { DocReupload } from '@/components/doc-reupload';
import { compressImage } from '@/lib/image-compress';

export const Route = createFileRoute('/_authenticated/app/profile')({
  head: () => ({ meta: [
    { title: 'My Profile | Tuktuki' },
    { name: 'description', content: 'Manage your Tuktuki name, mobile number, support and vehicle details.' },
    { property: 'og:title', content: 'My Profile | Tuktuki' },
    { property: 'og:description', content: 'Manage your Tuktuki profile and vehicle details.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  component: ProfilePage,
});

const TICKET_CATEGORIES = [
  { value: 'payment', hi: '💳 किराया / ऑनलाइन पेमेंट समस्या', en: 'Payment / Fare Issue' },
  { value: 'lost_item', hi: '🎒 गाड़ी में सामान छूट गया (खोया सामान)', en: 'Lost Item in Vehicle' },
  { value: 'dispute', hi: '🚗 सवारी / ड्राइवर संबंधी विवाद', en: 'Driver / Trip Dispute' },
  { value: 'app_issue', hi: '📱 ऐप में तकनीकी समस्या या बग', en: 'App Technical Issue' },
  { value: 'other', hi: '❓ अन्य पूछताछ या सहायता', en: 'Other Help / Inquiry' },
];

/**
 * प्रोफ़ाइल फ़ोटो अपलोड करने वाला कंपोनेंट जिसमें कैमरा और गैलरी दोनों का सीधा विकल्प मिलता है
 */
function AvatarWithPicker({
  userId,
  path,
  name,
  onSaved,
}: {
  userId: string;
  path: string | null;
  name: string;
  onSaved: () => void;
}) {
  const { t } = useLanguage();
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [showPicker, setShowPicker] = useState(false);

  useEffect(() => {
    setUrl(null);
    if (path) {
      void supabase.storage
        .from('profile-photos')
        .createSignedUrl(path, 3600)
        .then((r) => setUrl(r.data?.signedUrl ?? null));
    }
  }, [path]);

  const initials =
    name
      .split(' ')
      .filter(Boolean)
      .map((s) => s[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?';

  async function pick(file?: File) {
    if (!file) return;
    setBusy(true);
    setMsg('');
    setShowPicker(false);
    try {
      const small = await compressImage(file, 600, 0.8);
      const p = `${userId}/avatar/${Date.now()}.jpg`;
      const { error } = await supabase.storage
        .from('profile-photos')
        .upload(p, small, { contentType: small.type });
      if (error) throw error;
      const { error: e2 } = await supabase
        .from('profiles')
        .update({ photo_path: p })
        .eq('id', userId);
      if (e2) throw e2;
      setMsg(t('Photo updated successfully!', 'फ़ोटो सफलतापूर्वक बदल गई!'));
      onSaved();
    } catch {
      setMsg(t('Could not save photo. Try again.', 'फ़ोटो सेव नहीं हो सकी। फिर कोशिश करें।'));
    } finally {
      setBusy(false);
      if (cameraInput.current) cameraInput.current.value = '';
      if (galleryInput.current) galleryInput.current.value = '';
    }
  }

  return (
    <div className="flex flex-col items-center gap-2 py-3">
      <div className="relative">
        <button
          type="button"
          aria-label={t('Change photo', 'फ़ोटो बदलें')}
          onClick={() => setShowPicker(true)}
          className="relative h-28 w-28 rounded-full bg-primary text-primary-foreground text-3xl font-bold flex items-center justify-center overflow-hidden ring-4 ring-primary/20 shadow-md hover:opacity-95 transition"
        >
          {url ? (
            <img src={url} alt={name} className="h-full w-full object-cover" />
          ) : (
            initials
          )}
          <span className="absolute bottom-1 right-1 rounded-full bg-background text-foreground p-2 shadow-md border border-border">
            {busy ? <Loader2 size={16} className="animate-spin text-primary" /> : <Camera size={16} />}
          </span>
        </button>
      </div>

      {/* Camera और Gallery के लिए अलग-अलग इनपुट */}
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="user"
        hidden
        onChange={(e) => void pick(e.target.files?.[0])}
      />
      <input
        ref={galleryInput}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => void pick(e.target.files?.[0])}
      />

      {/* कैमरा या गैलरी चुनने का पॉपअप (Modal Sheet) */}
      {showPicker && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4"
          onClick={() => setShowPicker(false)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 rounded-2xl p-5 shadow-2xl border border-zinc-200 dark:border-zinc-800"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-center mb-1">
              {t('Select Profile Photo', 'प्रोफ़ाइल फ़ोटो चुनें')}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 text-center mb-4">
              {t('Choose how you want to upload', 'फ़ोटो कहाँ से लेना चाहते हैं चुनें')}
            </p>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => cameraInput.current?.click()}
                className="w-full flex items-center gap-3.5 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/60 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
              >
                <div className="h-10 w-10 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Camera size={20} />
                </div>
                <div className="text-left">
                  <div className="font-semibold text-sm">{t('Take photo with Camera', '📸 कैमरा से नई फ़ोटो खींचें')}</div>
                  <div className="text-xs text-zinc-500">{t('Open phone camera directly', 'फ़ोन का कैमरा चालू होगा')}</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => galleryInput.current?.click()}
                className="w-full flex items-center gap-3.5 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/60 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
              >
                <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <ImageIcon size={20} />
                </div>
                <div className="text-left">
                  <div className="font-semibold text-sm">{t('Choose from Gallery', '🖼️ गैलरी / फ़ाइल्स से चुनें')}</div>
                  <div className="text-xs text-zinc-500">{t('Open saved photos', 'फ़ोन में पहले से मौजूद फ़ोटो')}</div>
                </div>
              </button>

              <Button
                type="button"
                variant="outline"
                className="w-full mt-2"
                onClick={() => setShowPicker(false)}
              >
                {t('Cancel', 'रद्द करें')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {msg && <p role="status" className="text-xs text-center text-primary font-medium mt-1">{msg}</p>}
    </div>
  );
}

function ProfilePage() {
  const { t } = useLanguage();
  const router = useRouter();
  const qc = useQueryClient();
  const saveProfile = useServerFn(updateMyProfile);

  // 'main' = रैपिडो जैसा कार्ड व्यू, 'details' = पहले फ़ोटो जैसा फुल प्रोफ़ाइल पेज
  const [view, setView] = useState<'main' | 'details'>('main');

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // फॉर्म की वैल्यूज
  const [values, setValues] = useState<ProfileEdit & { email?: string }>({ 
    first_name: '', 
    last_name: '', 
    phone: '', 
    emergency_phone: '',
    email: ''
  });

  // सहायता और शिकायत स्टेट
  const [showSupport, setShowSupport] = useState(false);
  const [ticketCategory, setTicketCategory] = useState('payment');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketSubmitting, setTicketSubmitting] = useState(false);
  const [ticketMsg, setTicketMsg] = useState('');

  const q = useQuery({ 
    queryKey: ['my-profile'], 
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error('Sign in to view your profile.');
      const id = u.user.id;
      const [p, d] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', id).maybeSingle(),
        supabase.from('driver_profiles').select('*').eq('user_id', id).maybeSingle(),
      ]);
      if (p.error || d.error) throw new Error('Unable to load profile.');
      const email = u.user.email ?? '';
      const cleanEmail = email.endsWith('@tuktuki.local') ? '' : email;
      return { 
        id, 
        driver: Boolean(d.data), 
        p: p.data, 
        d: d.data, 
        phoneLogin: isPhoneLogin(u.user.email), 
        email: cleanEmail 
      };
    } 
  });

  const myTickets = useQuery({
    queryKey: ['my-support-tickets', q.data?.id],
    enabled: !!q.data?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('support_tickets')
        .select('*')
        .eq('user_id', q.data!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    }
  });

  const x = q.data;
  const fullName = x?.p ? `${x.p.first_name ?? ''} ${x.p.last_name ?? ''}`.trim() : '';

  const row = (label: string, value?: string | number | null) => (
    <div className="list-row">
      <span className="muted">{label}</span>
      <strong>{value || '—'}</strong>
    </div>
  );

  function startEdit() {
    if (!x?.p) return;
    setValues({ 
      first_name: x.p.first_name, 
      last_name: x.p.last_name, 
      phone: x.p.phone, 
      emergency_phone: x.p.emergency_phone ?? '',
      email: x.email || ''
    });
    setError(''); 
    setSuccess(''); 
    setEditing(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(''); 
    setSuccess('');
    
    // केवल नाम और इमरजेंसी नंबर अपडेट किए जाएंगे
    const parsed = profileSaveSchema.safeParse({
      first_name: values.first_name,
      last_name: values.last_name,
      phone: x?.p?.phone || '', // मोबाइल नंबर वही रहेगा, बदला नहीं जाएगा
      emergency_phone: values.emergency_phone || ''
    });

    if (!parsed.success) {
      setError(t('Please enter a valid first and last name.', 'कृपया सही नाम और उपनाम भरें।'));
      return;
    }

    setSaving(true);
    try {
      const result = await saveProfile({ data: parsed.data });
      if (!result.saved) {
        setError(t('Profile could not be saved. Please try again.', 'प्रोफ़ाइल सेव नहीं हुई। कृपया फिर कोशिश करें।'));
        return;
      }

      // अगर ईमेल बदला गया है तो यूज़र्स टेबल में अपडेट कर दें
      if (values.email && values.email !== x?.email) {
        await supabase.from('users').update({ email: values.email }).eq('id', x?.id);
      }

      await qc.invalidateQueries({ queryKey: ['my-profile'] });
      setEditing(false);
      setSuccess(t('Profile updated successfully.', 'प्रोफ़ाइल सफलतापूर्वक अपडेट हो गई।'));
    } catch {
      setError(t('Profile could not be saved. Please try again.', 'प्रोफ़ाइल सेव नहीं हुई। कृपया फिर कोशिश करें।'));
    } finally { 
      setSaving(false); 
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await qc.cancelQueries();
      qc.clear();
      await supabase.auth.signOut();
      window.location.href = '/auth';
    } catch {
      setLoggingOut(false);
    }
  }

  async function handleDeleteAccount() {
    setDeleting(true);
    setDeleteError('');
    try {
      const { error: rpcError } = await supabase.rpc('delete_my_account');
      if (rpcError) throw rpcError;
      await qc.cancelQueries();
      qc.clear();
      await supabase.auth.signOut();
      window.location.href = '/';
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error';
      setDeleteError(message || t('Failed to delete account. Please try again.', 'अकाउंट नहीं हटाया जा सका। कृपया पुनः प्रयास करें।'));
      setDeleting(false);
    }
  }

  async function handleTicketSubmit(e: FormEvent) {
    e.preventDefault();
    if (!x?.p) return;
    if (!ticketSubject.trim() || !ticketDesc.trim()) {
      setTicketMsg(t('Please enter both subject and details.', 'कृपया विषय और समस्या का विवरण दोनों भरें।'));
      return;
    }
    setTicketSubmitting(true);
    setTicketMsg('');
    try {
      const { error: insertErr } = await supabase.from('support_tickets').insert({
        user_id: x.id,
        user_name: fullName,
        phone: x.p.phone,
        role: 'rider',
        category: ticketCategory,
        subject: ticketSubject.trim(),
        description: ticketDesc.trim(),
        status: 'open'
      });
      if (insertErr) throw insertErr;
      setTicketMsg(t('Your complaint has been submitted!', 'आपकी शिकायत सफलतापूर्वक दर्ज हो गई है! जल्द ही समाधान किया जाएगा।'));
      setTicketSubject('');
      setTicketDesc('');
      void myTickets.refetch();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error';
      setTicketMsg(t('Failed to submit: ', 'दर्ज करने में समस्या आई: ') + msg);
    } finally {
      setTicketSubmitting(false);
    }
  }

  return (
    <section className="app-page">
      {/* ======================================================== */}
      {/* 1. दूसरे फ़ोटो जैसा मुख्य पेज (Rapido Style Main Card)      */}
      {/* ======================================================== */}
      {view === 'main' && (
        <>
          <h1 className="text-2xl font-bold mb-4">{t('Profile', 'प्रोफ़ाइल')}</h1>

          {/* रेड बॉक्स में बना हुआ प्रोफ़ाइल कार्ड */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden mb-6">
            {/* ऊपर वाला हिस्सा (नाम, मोबाइल नंबर और तीर) */}
            <button
              type="button"
              onClick={() => setView('details')}
              className="w-full p-4 flex items-center justify-between text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <div className="h-12 w-12 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/20 flex items-center justify-center overflow-hidden text-emerald-700 dark:text-emerald-400 font-bold text-base">
                  <User size={24} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 leading-tight">
                    {fullName || t('User', 'उपयोगकर्ता')}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {x?.p?.phone || '—'}
                  </p>
                </div>
              </div>
              <ChevronRight size={20} className="text-zinc-400 dark:text-zinc-500" />
            </button>

            {/* बीच की डिवाइडर लाइन */}
            <div className="border-t border-zinc-100 dark:border-zinc-800" />

            {/* नीचे वाला हिस्सा (रेटिंग) */}
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Star size={18} className="fill-amber-400 text-amber-400" />
                <span className="font-semibold text-sm text-zinc-800 dark:text-zinc-200">
                  4.85 {t('My Rating', 'मेरी रेटिंग')}
                </span>
              </div>
              <ChevronRight size={18} className="text-zinc-300 dark:text-zinc-600" />
            </div>
          </div>
        </>
      )}

      {/* ======================================================== */}
      {/* 2. पहले फ़ोटो जैसा फुल प्रोफ़ाइल डिटेल्स पेज (Detailed View) */}
      {/* ======================================================== */}
      {view === 'details' && (
        <>
          <div className="mb-4">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => { setView('main'); setEditing(false); }} 
              className="gap-1.5 -ml-2 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              <ArrowLeft size={16} />
              {t('Back to Profile', 'वापस जाएं')}
            </Button>
          </div>

          <h1 className="text-2xl font-bold mb-2">{t('My Profile', 'मेरी प्रोफ़ाइल')}</h1>

          {/* प्रोफ़ाइल फ़ोटो (कैमरा व गैलरी सपोर्ट के साथ) */}
          {x?.p && (
            <AvatarWithPicker
              userId={x.p.id}
              path={x.p.photo_path}
              name={fullName}
              onSaved={() => void qc.invalidateQueries({ queryKey: ['my-profile'] })}
            />
          )}

          {q.isPending && <p role="status">{t('Loading profile…', 'प्रोफ़ाइल खुल रही है…')}</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          {success && <p className="text-primary font-medium" role="status">{success}</p>}

          <div className="panel mt-4">
            {editing ? (
              /* एडिट फॉर्म (मोबाइल, जन्मतिथि और लिंग लॉक रहेंगे) */
              <form onSubmit={submit} className="signup-fields" noValidate>
                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg text-xs text-amber-800 dark:text-amber-200 mb-3 flex items-center gap-2">
                  <ShieldCheck size={16} className="shrink-0 text-amber-600" />
                  <span>{t('Mobile number, DOB, and Gender are permanently locked for security.', 'सुरक्षा कारणों से मोबाइल नंबर, जन्मतिथि और लिंग नहीं बदले जा सकते।')}</span>
                </div>

                <label className="field" htmlFor="profile-first_name">
                  {t('First name', 'पहला नाम')}
                  <Input 
                    id="profile-first_name" 
                    type="text" 
                    required 
                    value={values.first_name} 
                    disabled={saving} 
                    onChange={e => setValues(v => ({ ...v, first_name: e.target.value }))} 
                  />
                </label>

                <label className="field" htmlFor="profile-last_name">
                  {t('Last name', 'उपनाम')}
                  <Input 
                    id="profile-last_name" 
                    type="text" 
                    value={values.last_name} 
                    disabled={saving} 
                    onChange={e => setValues(v => ({ ...v, last_name: e.target.value }))} 
                  />
                </label>

                {/* लॉक किया हुआ लिंग (Gender) */}
                <label className="field">
                  <div className="flex items-center justify-between">
                    <span>{t('Gender', 'लिंग')}</span>
                    <span className="text-xs text-muted flex items-center gap-1"><Lock size={12} /> {t('Locked', 'लॉक')}</span>
                  </div>
                  <Input 
                    type="text" 
                    disabled 
                    value={x?.p?.gender === 'female' ? t('Female', 'महिला') : x?.p?.gender === 'male' ? t('Male', 'पुरुष') : x?.p?.gender || '—'} 
                    className="bg-zinc-100 dark:bg-zinc-800 cursor-not-allowed opacity-75" 
                  />
                </label>

                {/* लॉक की हुई जन्मतिथि (Date of Birth) */}
                <label className="field">
                  <div className="flex items-center justify-between">
                    <span>{t('Date of birth', 'जन्मतिथि')}</span>
                    <span className="text-xs text-muted flex items-center gap-1"><Lock size={12} /> {t('Locked', 'लॉक')}</span>
                  </div>
                  <Input 
                    type="text" 
                    disabled 
                    value={x?.p?.dob || '—'} 
                    className="bg-zinc-100 dark:bg-zinc-800 cursor-not-allowed opacity-75" 
                  />
                </label>

                {/* ईमेल (Editable) */}
                <label className="field" htmlFor="profile-email">
                  {t('Email', 'ईमेल')}
                  <Input 
                    id="profile-email" 
                    type="email" 
                    placeholder="example@mail.com"
                    value={values.email} 
                    disabled={saving} 
                    onChange={e => setValues(v => ({ ...v, email: e.target.value }))} 
                  />
                </label>

                {/* लॉक किया हुआ मोबाइल नंबर (Mobile Number) */}
                <label className="field">
                  <div className="flex items-center justify-between">
                    <span>{t('Mobile', 'मोबाइल')}</span>
                    <span className="text-xs text-muted flex items-center gap-1"><Lock size={12} /> {t('Locked', 'लॉक')}</span>
                  </div>
                  <Input 
                    type="tel" 
                    disabled 
                    value={x?.p?.phone || '—'} 
                    className="bg-zinc-100 dark:bg-zinc-800 cursor-not-allowed opacity-75" 
                  />
                </label>

                {/* आपातकालीन मोबाइल (Emergency Mobile) */}
                <label className="field" htmlFor="profile-emergency">
                  {t('Emergency mobile', 'आपातकालीन मोबाइल')}
                  <Input 
                    id="profile-emergency" 
                    type="tel" 
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10 digit number"
                    value={values.emergency_phone} 
                    disabled={saving} 
                    onChange={e => setValues(v => ({ ...v, emergency_phone: e.target.value }))} 
                  />
                </label>

                <div className="flex flex-wrap gap-2 pt-2">
                  <Button type="submit" disabled={saving}>
                    <Save size={16} />
                    {saving ? t('Saving…', 'सेव हो रहा है…') : t('Save changes', 'बदलाव सेव करें')}
                  </Button>
                  <Button type="button" variant="outline" disabled={saving} onClick={() => { setEditing(false); setError(''); }}>
                    <X size={16} />
                    {t('Cancel', 'रद्द करें')}
                  </Button>
                </div>
              </form>
            ) : (
              /* व्यू मोड (View Details - जैसा पहले फ़ोटो में था) */
              <>
                <div className="flex justify-end mb-2">
                  <Button variant="outline" size="sm" onClick={startEdit} disabled={!x?.p}>
                    <Pencil size={15} />
                    {t('Edit profile', 'प्रोफ़ाइल बदलें')}
                  </Button>
                </div>
                {row(t('Name', 'नाम'), fullName)}
                {row(t('Gender', 'लिंग'), x?.p?.gender === 'female' ? t('Female', 'महिला') : x?.p?.gender === 'male' ? t('Male', 'पुरुष') : x?.p?.gender || '—')}
                {row(t('Date of birth', 'जन्मतिथि'), x?.p?.dob || '—')}
                {row(t('Email', 'ईमेल'), x?.email || '—')}
                {row(t('Mobile', 'मोबाइल'), x?.p?.phone)}
                {row(t('Emergency mobile', 'आपातकालीन मोबाइल'), x?.p?.emergency_phone || '—')}
                {row(t('Member since', 'सदस्य बने'), x?.p?.created_at ? new Date(x.p.created_at).toLocaleDateString('hi-IN', { month: 'short', year: 'numeric' }) : '—')}
              </>
            )}
          </div>
        </>
      )}

      {/* ======================================================== */}
      {/* 3. अन्य सेटिंग्स: पासवर्ड, सहायता, लॉग आउट, अकाउंट डिलीट    */}
      {/* ======================================================== */}
      {x?.p && <ChangePassword phone={x.p.phone} />}

      {/* सहायता एवं शिकायत (Help & Support) */}
      <div className="panel" style={{ marginTop: '1.5rem', border: '1px solid #bfdbfe', background: '#eff6ff' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <HelpCircle size={22} style={{ color: '#2563eb' }} />
            <div>
              <strong style={{ fontSize: '1.05rem', color: '#1e3a8a' }}>
                {t('Help & Complaints', 'सहायता एवं शिकायत')}
              </strong>
              <p className="muted small" style={{ margin: '0.15rem 0 0' }}>
                {t('Payment issues, lost items, or app support.', 'पेमेंट समस्या, खोया सामान या कोई भी शिकायत दर्ज करें।')}
              </p>
            </div>
          </div>
          <Button 
            variant={showSupport ? 'outline' : 'default'}
            size="sm"
            onClick={() => { setShowSupport(s => !s); setTicketMsg(''); }}
          >
            {showSupport ? t('Close', 'बंद करें') : t('Open', 'खोलें')}
          </Button>
        </div>

        {showSupport && (
          <div style={{ marginTop: '1.25rem', paddingTop: '1.25rem', borderTop: '1px solid #dbeafe' }}>
            <form onSubmit={handleTicketSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <h3 style={{ margin: 0, fontSize: '0.95rem', color: '#1e40af' }}>
                <MessageSquarePlus size={16} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '4px' }} />
                {t('Submit New Complaint', 'नई शिकायत या मदद दर्ज करें')}
              </h3>

              <div>
                <label className="small muted" style={{ display: 'block', marginBottom: '4px' }}>
                  {t('Select Problem Category', 'समस्या की श्रेणी चुनें')}
                </label>
                <select
                  className="input"
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff' }}
                  value={ticketCategory}
                  onChange={e => setTicketCategory(e.target.value)}
                >
                  {TICKET_CATEGORIES.map(c => (
                    <option key={c.value} value={c.value}>{c.hi}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="small muted" style={{ display: 'block', marginBottom: '4px' }}>
                  {t('Subject / Short Summary', 'विषय (छोटा शीर्षक)')}
                </label>
                <Input
                  placeholder={t('e.g. Fare deducted but ride cancelled', 'उदा. पैसे कट गए पर ट्रिप शुरू नहीं हुई')}
                  value={ticketSubject}
                  onChange={e => setTicketSubject(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="small muted" style={{ display: 'block', marginBottom: '4px' }}>
                  {t('Description (Details)', 'समस्या का पूरा विवरण लिखें')}
                </label>
                <Textarea
                  rows={3}
                  placeholder={t('Write your problem in detail', 'तारीख, समय, गाड़ी नंबर या जो भी बात हो विस्तार से लिखें...')}
                  value={ticketDesc}
                  onChange={e => setTicketDesc(e.target.value)}
                  required
                />
              </div>

              {ticketMsg && (
                <p style={{
                  margin: '0.25rem 0',
                  padding: '0.5rem 0.75rem',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  background: ticketMsg.includes('सफलतापूर्वक') ? '#dcfce7' : '#fee2e2',
                  color: ticketMsg.includes('सफलतापूर्वक') ? '#166534' : '#991b1b',
                }}>
                  {ticketMsg}
                </p>
              )}

              <Button type="submit" disabled={ticketSubmitting} style={{ alignSelf: 'flex-start' }}>
                {ticketSubmitting ? <Loader2 size={16} className="animate-spin" /> : <MessageSquarePlus size={16} />}
                {t('Submit Complaint', 'शिकायत दर्ज करें')}
              </Button>
            </form>

            {/* पिछली शिकायतें */}
            <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid #dbeafe' }}>
              <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.95rem', color: '#1e40af' }}>
                <Clock size={16} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '4px' }} />
                {t('My Past Complaints & Status', 'मेरी दर्ज शिकायतें व स्टेटस')}
              </h3>

              {myTickets.isLoading && <p className="small muted">{t('Loading tickets…', 'शिकायतें लोड हो रही हैं…')}</p>}
              
              {myTickets.data && myTickets.data.length === 0 && (
                <p className="small muted">{t('No complaints submitted yet.', 'आपने अभी तक कोई शिकायत दर्ज नहीं की है।')}</p>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {myTickets.data?.map(tk => {
                  const isResolved = tk.status === 'resolved';
                  const isProgress = tk.status === 'in_progress';
                  return (
                    <div key={tk.id} style={{
                      background: '#fff',
                      borderRadius: '8px',
                      padding: '0.75rem 1rem',
                      border: `1px solid ${isResolved ? '#bbf7d0' : isProgress ? '#bfdbfe' : '#fef08a'}`
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                        <strong style={{ fontSize: '0.9rem' }}>{tk.subject}</strong>
                        <span style={{
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '12px',
                          background: isResolved ? '#dcfce7' : isProgress ? '#dbeafe' : '#fef9c3',
                          color: isResolved ? '#15803d' : isProgress ? '#1d4ed8' : '#854d0e',
                        }}>
                          {isResolved ? '🟢 हल हो गई (Resolved)' : isProgress ? '🔵 प्रक्रिया में (In Progress)' : '🟡 लंबित (Open)'}
                        </span>
                      </div>

                      <p className="small" style={{ margin: '0.25rem 0 0.5rem', color: '#475569' }}>
                        {tk.description}
                      </p>

                      <div style={{ fontSize: '0.75rem', color: '#94a3b8', display: 'flex', justifyContent: 'space-between' }}>
                        <span>श्रेणी: {TICKET_CATEGORIES.find(c => c.value === tk.category)?.hi || tk.category}</span>
                        <span>{new Date(tk.created_at).toLocaleDateString('hi-IN')}</span>
                      </div>

                      {tk.admin_notes && (
                        <div style={{
                          marginTop: '0.5rem',
                          padding: '0.5rem 0.75rem',
                          background: '#f8fafc',
                          borderRadius: '6px',
                          borderLeft: '3px solid #2563eb',
                          fontSize: '0.8rem',
                          color: '#1e293b'
                        }}>
                          <strong>{t('Admin Reply: ', 'एडमिन का समाधान/उत्तर: ')}</strong>
                          {tk.admin_notes}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* लॉग आउट सेक्शन */}
      <div className="panel" style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <strong>{t('Log out of account', 'खाते से लॉग आउट करें')}</strong>
          <p className="muted small" style={{ margin: '0.25rem 0 0' }}>{t('Switch accounts or sign in later.', 'दूसरे नंबर से लॉग इन करने के लिए यहाँ से लॉग आउट करें।')}</p>
        </div>
        <Button variant="outline" onClick={handleLogout} disabled={loggingOut}>
          {loggingOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
          {t('Log out', 'लॉग आउट')}
        </Button>
      </div>

      {/* अकाउंट डिलीट सेक्शन */}
      <div className="panel" style={{ marginTop: '1rem', borderColor: 'hsl(var(--destructive) / 0.3)', background: 'hsl(var(--destructive) / 0.04)' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
          <AlertTriangle size={20} className="text-destructive" style={{ flexShrink: 0, marginTop: '2px' }} />
          <div style={{ flex: 1 }}>
            <strong className="text-destructive">{t('Delete Account', 'खाता हमेशा के लिए हटाएं')}</strong>
            <p className="muted small" style={{ margin: '0.25rem 0 0.75rem' }}>
              {t('Once deleted, all your profile data and wallet records will be permanently removed.', 'खाता डिलीट होने पर आपकी प्रोफ़ाइल और डेटा हमेशा के लिए मिट जाएँगे।')}
            </p>

            {deleteError && <p className="form-error" role="alert" style={{ marginBottom: '0.5rem' }}>{deleteError}</p>}

            {!confirmDelete ? (
              <Button variant="destructive" size="sm" onClick={() => setConfirmDelete(true)}>
                <Trash2 size={16} />
                {t('Delete My Account', 'मेरा खाता डिलीट करें')}
              </Button>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                <span className="small text-destructive" style={{ fontWeight: 600 }}>
                  {t('Are you sure? This cannot be undone.', 'क्या आप वाकई खाता हटाना चाहते हैं? यह वापस नहीं हो सकता।')}
                </span>
                <Button variant="destructive" size="sm" onClick={handleDeleteAccount} disabled={deleting}>
                  {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                  {t('Yes, Delete Permanently', 'हाँ, हमेशा के लिए हटाएं')}
                </Button>
                <Button variant="outline" size="sm" onClick={() => { setConfirmDelete(false); setDeleteError(''); }} disabled={deleting}>
                  {t('Cancel', 'रद्द करें')}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
