import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState, useRef, useEffect, type FormEvent } from 'react';
import { 
  Pencil, Save, X, LogOut, Trash2, AlertTriangle, Loader2, 
  HelpCircle, MessageSquarePlus, Clock, ChevronRight, Star, 
  User, ArrowLeft, Camera, Image as ImageIcon, Lock, ShieldCheck,
  Settings, Bell, KeyRound
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/components/language';
import { profileSaveSchema, isPhoneLogin, type ProfileSave as ProfileEdit } from '@/lib/profile-rules';
import { updateMyProfile } from '@/lib/profile.functions';
import { ChangePassword } from '@/components/profile-extras';
import { compressImage } from '@/lib/image-compress';

export const Route = createFileRoute('/_authenticated/app/profile')({
  head: () => ({ meta: [
    { title: 'My Profile | Tuktuki' },
    { name: 'description', content: 'Manage your Tuktuki profile, settings, and support.' },
    { property: 'og:title', content: 'My Profile | Tuktuki' },
    { property: 'og:description', content: 'Manage your Tuktuki profile and settings.' },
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
          className="relative h-28 w-28 rounded-full bg-emerald-700 text-white text-3xl font-bold flex items-center justify-center overflow-hidden ring-4 ring-emerald-500/20 shadow-md hover:opacity-95 transition"
        >
          {url ? (
            <img src={url} alt={name} className="h-full w-full object-cover" />
          ) : (
            initials
          )}
          <span className="absolute bottom-1 right-1 rounded-full bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 p-2 shadow-md border border-zinc-200 dark:border-zinc-700">
            {busy ? <Loader2 size={16} className="animate-spin text-emerald-600" /> : <Camera size={16} />}
          </span>
        </button>
      </div>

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

      {msg && <p role="status" className="text-xs text-center text-emerald-600 font-medium mt-1">{msg}</p>}
    </div>
  );
}

function ProfilePage() {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const saveProfile = useServerFn(updateMyProfile);

  // views: 'main' = मुख्य कार्ड्स, 'details' = नाम/प्रोफ़ाइल एडिट, 'settings' = पासवर्ड/डिलीट/नोटिफिकेशन
  const [view, setView] = useState<'main' | 'details' | 'settings'>('main');

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // नोटिफिकेशन टॉगल
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  // फॉर्म वैल्यूज
  const [values, setValues] = useState<ProfileEdit & { email?: string }>({ 
    first_name: '', 
    last_name: '', 
    phone: '', 
    emergency_phone: '',
    email: ''
  });

  // सहायता और शिकायत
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
      const { data: p, error: pErr } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
      if (pErr) throw new Error('Unable to load profile.');
      const email = u.user.email ?? '';
      const cleanEmail = email.endsWith('@tuktuki.local') ? '' : email;
      return { 
        id, 
        p, 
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
    <div className="list-row flex justify-between py-2 border-b border-zinc-100 dark:border-zinc-800 text-sm">
      <span className="text-zinc-500 dark:text-zinc-400">{label}</span>
      <strong className="text-zinc-900 dark:text-zinc-100">{value || '—'}</strong>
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
    
    const parsed = profileSaveSchema.safeParse({
      first_name: values.first_name,
      last_name: values.last_name || '',
      phone: x?.p?.phone || '', 
      emergency_phone: values.emergency_phone || ''
    });

    if (!parsed.success) {
      setError(t('Please enter a valid first and last name.', 'कृपया सही नाम और उपनाम भरें।'));
      return;
    }

    setSaving(true);
    try {
      // 1. सीधे क्लाइंट साइड Supabase से नाम और इमरजेंसी नंबर अपडेट करें (RLS ऑथराइज्ड)
      const { error: directErr } = await supabase
        .from('profiles')
        .update({
          first_name: values.first_name.trim(),
          last_name: (values.last_name || '').trim(),
          emergency_phone: values.emergency_phone?.trim() || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', x?.id);

      if (directErr) {
        // अगर क्लाइंट साइड अनुमति न हो तो बैकएंड सर्वर फ़ंक्शन चलाएं
        const result = await saveProfile({ data: parsed.data });
        if (!result.saved) {
          setError(t('Profile could not be saved. Please try again.', 'प्रोफ़ाइल सेव नहीं हुई। कृपया फिर कोशिश करें।'));
          return;
        }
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
    <section className="app-page max-w-xl mx-auto p-4">
      {/* ======================================================== */}
      {/* 1. मुख्य स्क्रीन (फ़ोटो 2 जैसा साफ़ सुथरा Rapido स्टाइल व्यू) */}
      {/* ======================================================== */}
      {view === 'main' && (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold">{t('Profile', 'प्रोफ़ाइल')}</h1>

          {/* प्रोफ़ाइल + रेटिंग बॉक्स (रेड लाइन वाला कार्ड) */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden">
            {/* ऊपर वाला हिस्सा (नाम, फ़ोन, तीर) */}
            <button
              type="button"
              onClick={() => { setView('details'); setEditing(false); }}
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
            <div className="p-4 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-900/50">
              <div className="flex items-center gap-2.5">
                <Star size={18} className="fill-amber-400 text-amber-400" />
                <span className="font-semibold text-sm text-zinc-800 dark:text-zinc-200">
                  4.85 {t('My Rating', 'मेरी रेटिंग')}
                </span>
              </div>
              <ChevronRight size={18} className="text-zinc-300 dark:text-zinc-600" />
            </div>
          </div>

          {/* दूसरा बॉक्स: Help & Complaints (फ़ोटो 3 जैसा) */}
          <div className="rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/20 p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                  <HelpCircle size={22} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-blue-950 dark:text-blue-200">
                    {t('Help & Complaints', 'Help & Complaints')}
                  </h3>
                  <p className="text-xs text-blue-800/80 dark:text-blue-300/80">
                    {t('Payment issues, lost items, or app support.', 'Payment issues, lost items, or app support.')}
                  </p>
                </div>
              </div>
              <Button 
                variant="default"
                size="sm"
                className="bg-emerald-800 hover:bg-emerald-900 text-white font-medium px-4 h-9 rounded-lg shrink-0"
                onClick={() => { setShowSupport(s => !s); setTicketMsg(''); }}
              >
                {showSupport ? t('Close', 'Close') : t('Open', 'Open')}
              </Button>
            </div>

            {/* शिकायत फॉर्म */}
            {showSupport && (
              <div className="mt-4 pt-4 border-t border-blue-200/80 dark:border-blue-900/50">
                <form onSubmit={handleTicketSubmit} className="space-y-3">
                  <h4 className="font-semibold text-sm text-blue-950 dark:text-blue-200 flex items-center gap-1.5">
                    <MessageSquarePlus size={16} />
                    {t('Submit New Complaint', 'नई शिकायत या मदद दर्ज करें')}
                  </h4>

                  <div>
                    <label className="text-xs text-zinc-600 dark:text-zinc-400 block mb-1">
                      {t('Select Problem Category', 'समस्या की श्रेणी चुनें')}
                    </label>
                    <select
                      className="w-full text-sm p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                      value={ticketCategory}
                      onChange={e => setTicketCategory(e.target.value)}
                    >
                      {TICKET_CATEGORIES.map(c => (
                        <option key={c.value} value={c.value}>{c.hi}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs text-zinc-600 dark:text-zinc-400 block mb-1">
                      {t('Subject / Short Summary', 'विषय (शीर्षक)')}
                    </label>
                    <Input
                      placeholder={t('e.g. Fare deducted but ride cancelled', 'उदा. पैसे कट गए पर ट्रिप शुरू नहीं हुई')}
                      value={ticketSubject}
                      onChange={e => setTicketSubject(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs text-zinc-600 dark:text-zinc-400 block mb-1">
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
                    <p className={`p-2.5 rounded-lg text-xs font-medium ${
                      ticketMsg.includes('सफलतापूर्वक') ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {ticketMsg}
                    </p>
                  )}

                  <Button type="submit" disabled={ticketSubmitting} className="bg-emerald-800 hover:bg-emerald-900 text-white">
                    {ticketSubmitting ? <Loader2 size={16} className="animate-spin" /> : <MessageSquarePlus size={16} />}
                    {t('Submit Complaint', 'शिकायत दर्ज करें')}
                  </Button>
                </form>

                {/* पुरानी शिकायतें */}
                <div className="mt-4 pt-3 border-t border-blue-200/60 dark:border-blue-900/40">
                  <h4 className="text-xs font-bold text-blue-900 dark:text-blue-300 flex items-center gap-1.5 mb-2">
                    <Clock size={14} />
                    {t('My Past Complaints', 'मेरी दर्ज शिकायतें')}
                  </h4>
                  {myTickets.data?.length === 0 ? (
                    <p className="text-xs text-zinc-500">{t('No complaints submitted yet.', 'कोई शिकायत दर्ज नहीं है।')}</p>
                  ) : (
                    <div className="space-y-2">
                      {myTickets.data?.map(tk => (
                        <div key={tk.id} className="p-2.5 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs">
                          <div className="flex justify-between font-semibold">
                            <span>{tk.subject}</span>
                            <span className={tk.status === 'resolved' ? 'text-emerald-600' : 'text-amber-600'}>
                              {tk.status === 'resolved' ? 'हल हो गई' : 'लंबित'}
                            </span>
                          </div>
                          <p className="text-zinc-600 dark:text-zinc-400 mt-1">{tk.description}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* तीसरा बॉक्स: Settings (सेटिंग्स) बटन */}
          <button
            type="button"
            onClick={() => setView('settings')}
            className="w-full p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm flex items-center justify-between text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="h-10 w-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-300">
                <Settings size={22} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-tight">
                  {t('Settings', 'सेटिंग्स (Settings)')}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {t('Password, notifications & account management', 'पासवर्ड, नोटिफिकेशन और अकाउंट सेटिंग्स')}
                </p>
              </div>
            </div>
            <ChevronRight size={20} className="text-zinc-400 dark:text-zinc-500" />
          </button>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. सेटिंग्स स्क्रीन (फ़ोटो 4, 5, पासवर्ड, डिलीट, नोटिफिकेशन) */}
      {/* ======================================================== */}
      {view === 'settings' && (
        <div className="space-y-4">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setView('main')} 
            className="gap-1.5 -ml-2 text-zinc-600 dark:text-zinc-400"
          >
            <ArrowLeft size={16} />
            {t('Back to Profile', 'वापस जाएं')}
          </Button>

          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Settings size={24} className="text-zinc-700 dark:text-zinc-300" />
            {t('Settings', 'सेटिंग्स')}
          </h1>

          {/* A. नोटिफिकेशन टॉगल बटन */}
          <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center">
                <Bell size={20} />
              </div>
              <div>
                <strong className="text-sm text-zinc-900 dark:text-zinc-100 block">
                  {t('Ride & App Notifications', 'राइड एवं ऐप नोटिफिकेशन')}
                </strong>
                <p className="text-xs text-zinc-500">
                  {notificationsEnabled ? t('Notifications are enabled', 'नोटिफिकेशन चालू है') : t('Notifications muted', 'नोटिफिकेशन बंद है')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setNotificationsEnabled(n => !n)}
              className={`w-12 h-6 flex items-center rounded-full p-1 transition duration-300 cursor-pointer ${
                notificationsEnabled ? 'bg-emerald-600 justify-end' : 'bg-zinc-300 dark:bg-zinc-700 justify-start'
              }`}
            >
              <div className="bg-white w-4 h-4 rounded-full shadow-md transform transition" />
            </button>
          </div>

          {/* B. पासवर्ड बदलें (फ़ोटो 4 जैसा) */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm p-4">
            <div className="flex items-center gap-2 mb-3">
              <KeyRound size={20} className="text-emerald-700" />
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                {t('Change password', 'Change password')}
              </h2>
            </div>
            {x?.p ? <ChangePassword phone={x.p.phone} /> : null}
          </div>

          {/* C. लॉग आउट बटन */}
          <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm flex items-center justify-between">
            <div>
              <strong className="text-sm text-zinc-900 dark:text-zinc-100 block">
                {t('Log out of account', 'खाते से लॉग आउट करें')}
              </strong>
              <p className="text-xs text-zinc-500 mt-0.5">
                {t('Switch accounts or sign in later.', 'दूसरे नंबर से लॉग इन करने के लिए यहाँ से लॉग आउट करें।')}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleLogout} disabled={loggingOut}>
              {loggingOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
              {t('Log out', 'लॉग आउट')}
            </Button>
          </div>

          {/* D. खाता डिलीट करें (फ़ोटो 5 जैसा लाल रंग का चेतावनी बॉक्स) */}
          <div className="rounded-2xl border border-red-200 dark:border-red-950/50 bg-red-50/40 dark:bg-red-950/10 p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <AlertTriangle size={20} className="text-red-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <strong className="text-sm font-bold text-red-600 block">
                  {t('Delete Account', 'Delete Account')}
                </strong>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 mb-3">
                  {t('Once deleted, all your profile data and wallet records will be permanently removed.', 'Once deleted, all your profile data and wallet records will be permanently removed.')}
                </p>

                {deleteError && <p className="text-xs text-red-600 font-medium mb-2">{deleteError}</p>}

                {!confirmDelete ? (
                  <Button 
                    variant="destructive" 
                    size="sm" 
                    className="bg-red-600 hover:bg-red-700 text-white font-medium gap-1.5"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 size={15} />
                    {t('Delete My Account', 'Delete My Account')}
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs text-red-700 dark:text-red-300 font-semibold">
                      {t('Are you sure? This cannot be undone.', 'क्या आप वाकई खाता हटाना चाहते हैं? यह वापस नहीं हो सकता।')}
                    </p>
                    <div className="flex gap-2">
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        className="bg-red-700 hover:bg-red-800 text-white"
                        onClick={handleDeleteAccount} 
                        disabled={deleting}
                      >
                        {deleting ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                        {t('Yes, Delete Permanently', 'हाँ, हमेशा के लिए हटाएं')}
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => { setConfirmDelete(false); setDeleteError(''); }} 
                        disabled={deleting}
                      >
                        {t('Cancel', 'रद्द करें')}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. प्रोफ़ाइल डिटेल्स व एडिट स्क्रीन (फ़ोटो 1 जैसा)            */}
      {/* ======================================================== */}
      {view === 'details' && (
        <div className="space-y-4">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => { setView('main'); setEditing(false); }} 
            className="gap-1.5 -ml-2 text-zinc-600 dark:text-zinc-400"
          >
            <ArrowLeft size={16} />
            {t('Back to Profile', 'वापस जाएं')}
          </Button>

          <h1 className="text-2xl font-bold">{t('My Profile', 'मेरी प्रोफ़ाइल')}</h1>

          {/* कैमरा व गैलरी से फ़ोटो अपलोड */}
          {x?.p && (
            <AvatarWithPicker
              userId={x.p.id}
              path={x.p.photo_path}
              name={fullName}
              onSaved={() => void qc.invalidateQueries({ queryKey: ['my-profile'] })}
            />
          )}

          {error && <p className="text-xs p-2.5 rounded-lg bg-red-100 text-red-700 font-medium">{error}</p>}
          {success && <p className="text-xs p-2.5 rounded-lg bg-emerald-100 text-emerald-700 font-medium">{success}</p>}

          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm p-4">
            {editing ? (
              <form onSubmit={submit} className="space-y-3" noValidate>
                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
                  <ShieldCheck size={16} className="shrink-0 text-amber-600" />
                  <span>{t('Mobile number, DOB, and Gender are permanently locked for security.', 'Mobile number, DOB, and Gender are permanently locked for security.')}</span>
                </div>

                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  {t('First name', 'First name')}
                  <Input 
                    type="text" 
                    required 
                    className="mt-1"
                    value={values.first_name} 
                    disabled={saving} 
                    onChange={e => setValues(v => ({ ...v, first_name: e.target.value }))} 
                  />
                </label>

                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  {t('Last name', 'Last name')}
                  <Input 
                    type="text" 
                    className="mt-1"
                    value={values.last_name} 
                    disabled={saving} 
                    onChange={e => setValues(v => ({ ...v, last_name: e.target.value }))} 
                  />
                </label>

                {/* लॉक जेंडर */}
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  <div className="flex items-center justify-between mb-1">
                    <span>{t('Gender', 'Gender')}</span>
                    <span className="text-xs text-zinc-400 flex items-center gap-1"><Lock size={12} /> {t('Locked', 'Locked')}</span>
                  </div>
                  <Input 
                    type="text" 
                    disabled 
                    value={x?.p?.gender === 'female' ? t('Female', 'महिला') : x?.p?.gender === 'male' ? t('Male', 'पुरुष') : x?.p?.gender || '—'} 
                    className="bg-zinc-100 dark:bg-zinc-800 cursor-not-allowed opacity-75" 
                  />
                </label>

                {/* लॉक DOB */}
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  <div className="flex items-center justify-between mb-1">
                    <span>{t('Date of birth', 'Date of birth')}</span>
                    <span className="text-xs text-zinc-400 flex items-center gap-1"><Lock size={12} /> {t('Locked', 'Locked')}</span>
                  </div>
                  <Input 
                    type="text" 
                    disabled 
                    value={x?.p?.dob || '—'} 
                    className="bg-zinc-100 dark:bg-zinc-800 cursor-not-allowed opacity-75" 
                  />
                </label>

                {/* लॉक मोबाइल */}
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  <div className="flex items-center justify-between mb-1">
                    <span>{t('Mobile', 'Mobile')}</span>
                    <span className="text-xs text-zinc-400 flex items-center gap-1"><Lock size={12} /> {t('Locked', 'Locked')}</span>
                  </div>
                  <Input 
                    type="tel" 
                    disabled 
                    value={x?.p?.phone || '—'} 
                    className="bg-zinc-100 dark:bg-zinc-800 cursor-not-allowed opacity-75" 
                  />
                </label>

                {/* आपातकालीन संपर्क (Editable) */}
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  {t('Emergency mobile', 'Emergency mobile')}
                  <Input 
                    type="tel" 
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10 digit number"
                    className="mt-1"
                    value={values.emergency_phone} 
                    disabled={saving} 
                    onChange={e => setValues(v => ({ ...v, emergency_phone: e.target.value }))} 
                  />
                </label>

                <div className="flex gap-2 pt-2">
                  <Button type="submit" disabled={saving} className="bg-emerald-800 hover:bg-emerald-900 text-white">
                    <Save size={15} />
                    {saving ? t('Saving…', 'सेव हो रहा है…') : t('Save changes', 'Save changes')}
                  </Button>
                  <Button type="button" variant="outline" disabled={saving} onClick={() => { setEditing(false); setError(''); }}>
                    <X size={15} />
                    {t('Cancel', 'Cancel')}
                  </Button>
                </div>
              </form>
            ) : (
              <div>
                <div className="flex justify-end mb-3">
                  <Button variant="outline" size="sm" onClick={startEdit} disabled={!x?.p} className="gap-1.5 text-xs">
                    <Pencil size={14} />
                    {t('Edit profile', 'Edit profile')}
                  </Button>
                </div>
                {row(t('Name', 'Name'), fullName)}
                {row(t('Gender', 'Gender'), x?.p?.gender === 'female' ? t('Female', 'महिला') : x?.p?.gender === 'male' ? t('Male', 'पुरुष') : x?.p?.gender || '—')}
                {row(t('Date of birth', 'Date of birth'), x?.p?.dob || '—')}
                {row(t('Mobile', 'Mobile'), x?.p?.phone)}
                {row(t('Emergency mobile', 'Emergency mobile'), x?.p?.emergency_phone || '—')}
                {row(t('Member since', 'Member since'), x?.p?.created_at ? new Date(x.p.created_at).toLocaleDateString('hi-IN', { month: 'short', year: 'numeric' }) : '—')}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
