import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Upload, CheckCircle, ShieldCheck, Car } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/components/language';
import { compressImage } from '@/lib/image-compress';

// 233 गाड़ियों का संपूर्ण कैटलॉग (161 Bikes + 72 Commercial 3W/4W)
const VEHICLE_CATALOG: Record<string, Record<string, string[]>> = {
  bike: {
    "Hero Motocorp": [
      "Splendor Plus", "Splendor Plus XTEC", "Splendor Pro", "Super Splendor", "Super Splendor XTEC",
      "HF Deluxe", "HF 100", "Passion Pro", "Passion XTEC", "Passion Plus", "Glamour", "Glamour XTEC",
      "Xtreme 125R", "Xtreme 160R 4V", "Xtreme 200S 4V", "Xpulse 200 4V", "Xpulse 200T 4V", "Mavrick 440",
      "Karizma XMR", "Pleasure Plus", "Pleasure Plus XTEC", "Destini 125", "Destini Prime", "Xoom 110",
      "Vida V1 Plus", "Vida V1 Pro", "Vida V1 Lite"
    ],
    "Bajaj Auto": [
      "Pulsar 125", "Pulsar NS125", "Pulsar 150", "Pulsar NS160", "Pulsar N160", "Pulsar N150",
      "Pulsar NS200", "Pulsar RS200", "Pulsar N250", "Pulsar F250", "Pulsar NS400Z", "Platina 100",
      "Platina 110", "CT 110X", "CT 125X", "Avenger Street 160", "Avenger Cruise 220", "Dominar 250",
      "Dominar 400", "Freedom 125 (CNG)", "Chetak Premium", "Chetak Urbane", "Chetak 2901",
      "Discover 125", "Discover 150", "V15"
    ],
    "Honda": [
      "Activa 6G", "Activa 125", "Dio", "Dio 125", "Shine 100", "Shine 125", "SP 125", "SP 160",
      "Unicorn", "Hornet 2.0", "CB200X", "CB300F", "CB300R", "Hness CB350", "CB350RS", "CB350", "Livo"
    ],
    "TVS Motor": [
      "Jupiter 110", "Jupiter 125", "Ntorq 125", "Scooty Pep Plus", "Scooty Zest 110", "iQube Standard",
      "iQube S", "iQube ST", "TVS X", "XL100 Comfort", "XL100 Heavy Duty", "Radeon", "Sport", "Star City Plus",
      "Raider 125", "Apache RTR 160", "Apache RTR 160 4V", "Apache RTR 180", "Apache RTR 200 4V",
      "Apache RR 310", "Apache RTR 310", "Ronin"
    ],
    "Yamaha": [
      "YZF-R15 V4", "YZF-R15M", "R15S", "MT-15 V2", "FZ-S FI V4", "FZ-S FI V3", "FZ FI", "FZ-X",
      "Aerox 155", "RayZR 125 Fi Hybrid"
    ],
    "Suzuki": [
      "Access 125", "Burgman Street 125", "Avenis 125", "Gixxer 150", "Gixxer SF 150", "Gixxer 250",
      "Gixxer SF 250", "V-Strom SX 250"
    ],
    "Royal Enfield": [
      "Classic 350", "Bullet 350", "Hunter 350", "Meteor 350", "Himalayan 450", "Guerrilla 450",
      "Scram 411", "Interceptor 650", "Continental GT 650", "Super Meteor 650", "Shotgun 650"
    ],
    "Ola Electric": [
      "S1 Pro Gen 2", "S1 Air", "S1 X (2 kWh)", "S1 X (3 kWh)", "S1 X (4 kWh)", "S1 X Plus",
      "Roadster Pro", "Roadster", "Roadster X"
    ],
    "Ather Energy": [
      "Ather 450X (2.9 kWh)", "Ather 450X (3.7 kWh)", "Ather 450S", "Ather 450 Apex", "Rizta S", "Rizta Z"
    ],
    "Revolt Motors": [
      "RV400", "RV400 BRZ", "RV1", "RV1 Plus"
    ],
    "Okinawa": [
      "PraisePro", "i-Praise Plus", "Ridge Plus"
    ],
    "Ampere": [
      "Nexus", "Magnus EX", "Reo Li Plus"
    ],
    "Yulu": [
      "Wynn", "Miracle GR"
    ],
    "KTM": [
      "Duke 125", "Duke 200", "Duke 250", "Duke 390", "RC 125", "RC 200", "RC 390"
    ],
    "Jawa": [
      "Jawa 350", "Jawa 42", "Jawa 42 Bobber"
    ],
    "Yezdi": [
      "Roadster", "Scrambler", "Adventure"
    ]
  },
  auto: {
    "Bajaj Auto": ["RE Compact", "RE E-Tec", "RE Optima"],
    "Piaggio": ["Ape City Plus", "Ape E-City FX"],
    "Mahindra": ["Treo Yaari", "E-Alfa Mini"],
    "TVS Motor": ["King Duramax", "King Deluxe"]
  },
  car: {
    "Maruti Suzuki": ["Dzire Tour S", "WagonR", "Ertiga Tour M", "Swift", "Celerio", "Alto K10", "Baleno", "Brezza", "Eeco 5-Seater", "Eeco 7-Seater", "Dzire (Personal)", "Ertiga (Personal)", "XL6"],
    "Tata": ["Tigor EV", "Tiago EV", "Tigor Tour", "Tiago", "Altroz", "Nexon", "Punch", "Punch EV", "Nexon EV"],
    "Hyundai": ["Aura", "Grand i10 Nios", "Exter", "i20", "Venue"],
    "Honda": ["Amaze", "City"],
    "Toyota": ["Innova Crysta", "Innova Hycross", "Rumion"],
    "Mahindra": ["Bolero Neo", "Scorpio Classic"],
    "MG Motor": ["ZS EV", "Comet EV"],
    "Kia": ["Carens"],
    "Renault": ["Triber"],
    "Force Motors": ["Trax Toofan"]
  },
  loading: {
    "Tata": ["Ace Gold (Chota Hathi)", "Ace EV", "Intra V10", "Intra V20", "Intra V30", "Intra V50", "407 Gold SFC", "Yodha 2.0"],
    "Mahindra": ["Bolero Pik-Up FB", "Bolero Maxx Pik-Up", "Bolero Camper", "Jeeto Strong", "Zeo EV", "Treo Zor (3W)", "Alfa Load (3W)"],
    "Ashok Leyland": ["DOST Lite", "DOST Strong", "BADA DOST i1", "BADA DOST i2", "BADA DOST i4"],
    "Bajaj Auto": ["Maxima C (3W)", "Maxima XL E-Tec (3W)"],
    "Piaggio": ["Ape Xtra LDX (3W)", "Ape E-Xtra FX (3W)"],
    "TVS Motor": ["King Kargo (3W)"],
    "Euler Motors": ["HiLoad EV (3W)"],
    "Altigreen": ["neEV Cargo (3W)"],
    "Atul Auto": ["Gem Cargo (3W)"],
    "Maruti Suzuki": ["Super Carry"]
  }
};

const categories = [
  { id: 'bike', hi: 'बाइक / ई-बाइक', en: 'Bike / E-bike' },
  { id: 'auto', hi: 'ई-रिक्शा / रिक्शा', en: 'E-rickshaw / Auto' },
  { id: 'car', hi: 'टैक्सी / कार', en: 'Taxi / Car' },
  { id: 'loading', hi: 'लोडिंग वाहन', en: 'Loading Vehicle' },
];

export function DocReupload({ userId }: { userId: string }) {
  const { t } = useLanguage();
  const qc = useQueryClient();

  const driverQuery = useQuery({
    queryKey: ['driver-profile', userId],
    queryFn: async () => {
      const { data } = await supabase.from('driver_profiles').select('*').eq('user_id', userId).maybeSingle();
      return data;
    },
  });

  const docs = useQuery({
    queryKey: ['my-docs', userId],
    queryFn: async () => {
      const { data, error } = await supabase.from('driver_documents').select('id,document_type,status,rejection_reason').eq('driver_id', userId);
      if (error) throw error;
      return data;
    },
  });

  const [category, setCategory] = useState<string>('bike');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [selectedMake, setSelectedMake] = useState('');
  const [customMake, setCustomMake] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [customModel, setCustomModel] = useState('');
  const [regYear, setRegYear] = useState(new Date().getFullYear().toString());

  // Documents
  const [rcFile, setRcFile] = useState<File | null>(null);
  const [dlFile, setDlFile] = useState<File | null>(null);
  const [aadhaarFile, setAadhaarFile] = useState<File | null>(null);

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const d = driverQuery.data;

  // Selected category makes list
  const availableMakes = useMemo(() => {
    const list = VEHICLE_CATALOG[category];
    return list ? Object.keys(list) : [];
  }, [category]);

  // Selected make models list
  const availableModels = useMemo(() => {
    if (!selectedMake || selectedMake === 'other') return [];
    return VEHICLE_CATALOG[category]?.[selectedMake] ?? [];
  }, [category, selectedMake]);

  // When category changes, reset make and model
  const handleCategoryChange = (catId: string) => {
    setCategory(catId);
    setSelectedMake('');
    setCustomMake('');
    setSelectedModel('');
    setCustomModel('');
  };

  const handleMakeChange = (val: string) => {
    setSelectedMake(val);
    setSelectedModel('');
    setCustomModel('');
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!vehicleNumber.trim()) {
      setMsg({ ok: false, text: t('Please enter vehicle number', 'गाड़ी नंबर दर्ज करें') });
      return;
    }

    const finalMake = selectedMake === 'other' ? customMake.trim() : selectedMake.trim();
    const finalModel = selectedModel === 'other' ? customModel.trim() : selectedModel.trim();

    if (!finalMake || !finalModel) {
      setMsg({ ok: false, text: t('Please select vehicle company and model', 'कंपनी और मॉडल चुनें') });
      return;
    }

    setSaving(true);
    setMsg(null);

    try {
      // 1. Update vehicle details in driver_profiles
      const { error: pErr } = await supabase.from('driver_profiles').update({
        vehicle_category: category,
        vehicle_number: vehicleNumber.trim().toUpperCase(),
        vehicle_make: finalMake,
        vehicle_model: finalModel,
        registration_year: parseInt(regYear, 10) || null,
      }).eq('user_id', userId);

      if (pErr) throw pErr;

      // 2. Upload any selected documents
      const uploads = [
        { type: 'RC' as const, file: rcFile },
        { type: 'Driving License' as const, file: dlFile },
        { type: 'Aadhaar' as const, file: aadhaarFile },
      ].filter((x) => x.file !== null);

      for (const item of uploads) {
        if (!item.file) continue;
        const small = await compressImage(item.file, 1600, 0.8);
        const ext = small.name.split('.').pop()?.toLowerCase() ?? 'jpg';
        const path = `${userId}/onboarding/${crypto.randomUUID()}.${ext}`;
        const up = await supabase.storage.from('driver-documents').upload(path, small);
        if (up.error) throw up.error;

        const existing = docs.data?.find((x) => x.document_type === item.type);
        if (existing) {
          await supabase.from('driver_documents').update({ file_url: path, status: 'pending', rejection_reason: null }).eq('id', existing.id);
        } else {
          await supabase.from('driver_documents').insert({ driver_id: userId, document_type: item.type, file_url: path, status: 'pending' });
        }
      }

      setMsg({ ok: true, text: t('Details & documents saved successfully!', 'गाड़ी की जानकारी व कागज़ात सफलतापूर्वक सेव हो गए!') });
      void qc.invalidateQueries({ queryKey: ['driver-profile', userId] });
      void qc.invalidateQueries({ queryKey: ['my-profile'] });
      void docs.refetch();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : t('Save failed', 'सेव नहीं हुआ') });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Current status if registered */}
      {d?.vehicle_number && (
        <div className="panel bg-emerald-50 border-emerald-200 text-xs">
          <p className="font-semibold text-emerald-800 flex items-center gap-1.5">
            <CheckCircle size={15} /> {t('Vehicle Registered:', 'दर्ज गाड़ी:')} {d.vehicle_number} ({d.vehicle_category})
          </p>
          <p className="text-emerald-700 mt-0.5">{[d.vehicle_make, d.vehicle_model].filter(Boolean).join(' ')}</p>
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="panel space-y-3">
        <strong className="flex items-center gap-1.5 text-sm">
          <Car size={18} /> {t('Driver & Vehicle Registration', 'गाड़ी व कागज़ात पंजीकरण')}
        </strong>
        <p className="muted text-xs">
          {t('Fill vehicle details and upload documents for admin verification.', 'गाड़ी की जानकारी भरें और सत्यापन के लिए फोटो अपलोड करें।')}
        </p>

        {/* 1. Vehicle Category */}
        <label className="field">
          <span>{t('Vehicle Category', 'गाड़ी की श्रेणी')} *</span>
          <select value={category} onChange={(e) => handleCategoryChange(e.target.value)} className="w-full">
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{t(c.en, c.hi)}</option>
            ))}
          </select>
        </label>

        {/* 2. Vehicle Plate Number */}
        <label className="field">
          <span>{t('Vehicle Number (e.g. MP 09 AB 1234)', 'गाड़ी नंबर (उदा. MP 09 AB 1234)')} *</span>
          <Input
            value={vehicleNumber}
            onChange={(e) => setVehicleNumber(e.target.value)}
            placeholder="MP09AB1234"
            required
          />
        </label>

        {/* 3. Company / Make Dropdown */}
        <div className="grid grid-cols-2 gap-2">
          <label className="field">
            <span>{t('Company / Make', 'कंपनी')} *</span>
            <select
              value={selectedMake}
              onChange={(e) => handleMakeChange(e.target.value)}
              className="w-full border rounded px-2 py-1.5 text-sm"
              required
            >
              <option value="">{t('-- Select Company --', '-- कंपनी चुनें --')}</option>
              {availableMakes.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
              <option value="other">{t('Other / Not in list', 'अन्य (लिस्ट में नहीं है)')}</option>
            </select>
            {selectedMake === 'other' && (
              <Input
                className="mt-1"
                placeholder={t('Type company name', 'कंपनी का नाम लिखें')}
                value={customMake}
                onChange={(e) => setCustomMake(e.target.value)}
                required
              />
            )}
          </label>

          {/* 4. Model Dropdown */}
          <label className="field">
            <span>{t('Model', 'मॉडल')} *</span>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="w-full border rounded px-2 py-1.5 text-sm"
              disabled={!selectedMake}
              required
            >
              <option value="">{t('-- Select Model --', '-- मॉडल चुनें --')}</option>
              {availableModels.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
              <option value="other">{t('Other / Not in list', 'अन्य (मॉडल लिखें)')}</option>
            </select>
            {selectedModel === 'other' && (
              <Input
                className="mt-1"
                placeholder={t('Type model name', 'मॉडल का नाम लिखें')}
                value={customModel}
                onChange={(e) => setCustomModel(e.target.value)}
                required
              />
            )}
          </label>
        </div>

        {/* 5. Registration Year */}
        <label className="field">
          <span>{t('Registration Year', 'रजिस्ट्रेशन वर्ष')}</span>
          <Input
            type="number"
            value={regYear}
            onChange={(e) => setRegYear(e.target.value)}
            min="2005"
            max={new Date().getFullYear().toString()}
          />
        </label>

        {/* 6. Document Uploads */}
        <div className="border-t pt-3 mt-3 space-y-2">
          <strong className="text-xs flex items-center gap-1">
            <ShieldCheck size={16} /> {t('Upload Documents (RC, License, Aadhaar)', 'कागज़ात फ़ोटो (RC, लाइसेंस, आधार)')}
          </strong>

          {/* Existing Document Statuses */}
          {docs.data && docs.data.length > 0 && (
            <div className="space-y-1 mb-2 bg-slate-50 p-2 rounded text-xs">
              {docs.data.map((doc) => (
                <div key={doc.id} className="flex justify-between border-b last:border-b-0 py-0.5">
                  <span className="font-medium">{doc.document_type}</span>
                  <span className={doc.status === 'approved' ? 'text-emerald-600' : doc.status === 'rejected' ? 'text-red-500' : 'text-amber-600'}>
                    {doc.status === 'approved' ? '✓ स्वीकृत' : doc.status === 'rejected' ? `खारिज: ${doc.rejection_reason}` : 'जाँच जारी'}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* RC Upload */}
          <label className="field">
            <span className="text-xs">{t('1. Vehicle RC Photo', '1. आर.सी. (RC) फ़ोटो')}</span>
            <input type="file" accept="image/*" onChange={(e) => setRcFile(e.target.files?.[0] ?? null)} />
          </label>

          {/* DL Upload */}
          <label className="field">
            <span className="text-xs">{t('2. Driving License Photo', '2. ड्राइविंग लाइसेंस फ़ोटो')}</span>
            <input type="file" accept="image/*" onChange={(e) => setDlFile(e.target.files?.[0] ?? null)} />
          </label>

          {/* Aadhaar Upload */}
          <label className="field">
            <span className="text-xs">{t('3. Aadhaar Card Photo', '3. आधार कार्ड फ़ोटो')}</span>
            <input type="file" accept="image/*" onChange={(e) => setAadhaarFile(e.target.files?.[0] ?? null)} />
          </label>
        </div>

        {/* Submit Button */}
        <Button type="submit" className="w-full mt-2" disabled={saving}>
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
          {saving ? t('Saving…', 'सेव हो रहा है…') : t('Submit Details & Documents', 'जानकारी व कागज़ात सेव करें')}
        </Button>

        {msg && (
          <p className={msg.ok ? 'form-note text-emerald-600' : 'form-error'}>{msg.text}</p>
        )}
      </form>
    </div>
  );
}
