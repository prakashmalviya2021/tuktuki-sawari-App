import { createFileRoute } from "@tanstack/react-router";
import { Link } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { ArrowRight, ShieldCheck, MapPin, Heart, CarFront, MoveUpRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/components/language';
import { getSignupData } from '@/lib/onboarding.functions';
import road from '@/assets/tuktuki-road.jpg';
import vehicles from '@/assets/vehicles.png';
import { useEffect, useState } from 'react';
import { adsNear } from '@/lib/ad-geo';
import { useAdVisibility } from '@/components/ad-visibility';
import { supabase } from '@/integrations/supabase/client';

const homeOptions = queryOptions({
  queryKey: ['signup-data'],
  queryFn: () => getSignupData(),
  staleTime: 15_000,
  refetchInterval: 20_000,
});

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>) => ({
    role: search['role'] === 'rider' ? 'rider' as const : undefined,
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(homeOptions),
  head: () => ({
    meta: [
      { title: 'Tuktuki · Your town. Your ride.' },
      { name: 'description', content: 'Local rides and new opportunities in Malwa. Join Tuktuki as a rider or driver.' },
      { property: 'og:title', content: 'Tuktuki · Your town. Your ride.' },
      { property: 'og:description', content: 'Ride with your community. Join Tuktuki with your mobile number.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: Index,
});

function Index() {
  const { t } = useLanguage();
  const { role: urlRole } = Route.useSearch();
  const { data } = useSuspenseQuery(homeOptions);
  const { adsHidden, setAdsHidden } = useAdVisibility();

  // 1. सवारी / ड्राइवर रोल पहचान (URL -> LocalStorage -> Logged In Session)
  const [activeRole, setActiveRole] = useState<'rider' | 'driver' | 'both'>('rider');
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    if (urlRole === 'rider') {
      try {
        localStorage.setItem('tuktuki_app_role', 'rider');
      } catch {}
      setActiveRole('rider');
      return;
    }

    try {
      const saved = localStorage.getItem('tuktuki_app_role');
      if (saved === 'rider') {
        setActiveRole('rider');
        return;
      }
    } catch {}

    if (!import.meta.env['VITE_SUPABASE_URL'] || !import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY']) return;
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) setIsLoggedIn(true);
    }).catch(() => {});
  }, [urlRole]);

  // 2. फोन में सेव GPS लोकेशन
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);

  // 3. सटीक GPS लोकेशन प्राप्त करें
  useEffect(() => {
    try {
      const saved = localStorage.getItem('tuktuki_user_pos');
      if (saved) setPos(JSON.parse(saved) as { lat: number; lng: number });
    } catch {}
    setAdsHidden(false);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (p) => {
          const loc = { lat: p.coords.latitude, lng: p.coords.longitude };
          setPos(loc);
          try {
            localStorage.setItem("tuktuki_user_pos", JSON.stringify(loc));
          } catch {}
        },
        () => {},
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 300000 }
      );
    }
  }, [setAdsHidden]);

  // 4. रोल अनुसार (सवारी को सवारी, ड्राइवर को ड्राइवर) और GPS दूरी अनुसार विज्ञापन फ़िल्टर
  const nearAds = adsHidden
    ? []
    : adsNear(
        data.ads.filter((a) => {
          if (activeRole === 'driver') return a.target_app === 'both' || a.target_app === 'driver';
          if (activeRole === 'rider') return a.target_app === 'both' || a.target_app === 'rider';
          return true; // सामान्य वेब विज़िटर को दोनों
        }),
        pos
      );

  const [idx, setIdx] = useState(0);

  // 5. नीचे की पट्टी के विज्ञापन 12 सेकंड में बदलेंगे
  useEffect(() => {
    if (nearAds.length < 2) return;
    const id = setInterval(() => setIdx((i) => i + 1), 18000);
    return () => clearInterval(id);
  }, [nearAds.length]);

  const ad = nearAds.length ? nearAds[idx % nearAds.length] : undefined;

  // 5 गाड़ियों के पीछे 5 अलग-अलग विज्ञापन दिखाने का हेल्पर
  const getAdForVehicle = (adIndex: number) => {
    if (!nearAds.length) return null;
    return nearAds[adIndex % nearAds.length];
  };

  // गाड़ी के पीछे खिंचने वाली बड़ी विज्ञापन ट्रॉली (Towed Trailer Billboard)
  const renderTowedAd = (adItem: ReturnType<typeof getAdForVehicle>, keyId: string) => {
    return (
      <div key={keyId} style={{ display: 'flex', alignItems: 'flex-end', height: '100%', flex: 'none', paddingBottom: '8px' }}>
        {adItem?.banner_url && adItem.banner_url !== 'text' ? (
          <a 
            href={safeLink(adItem.destination_link)} 
            target="_blank" 
            rel="noreferrer"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textDecoration: 'none',
              flex: 'none'
            }}
          >
            {/* बड़ा इमेज विज्ञापन बोर्ड */}
            <div 
              style={{
                height: '140px',
                width: '220px',
                background: 'var(--card, #fff)',
                border: '2.5px solid var(--primary, #16a34a)',
                borderRadius: '10px',
                overflow: 'hidden',
                boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '4px'
              }}
            >
              <img 
                src={adItem.banner_url} 
                alt={adItem.headline ?? 'Offer'} 
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>
            {/* ट्रॉली के पहिए */}
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '75%', marginTop: '-4px' }}>
              <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#222', border: '2px solid #999', display: 'inline-block', boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }} />
              <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#222', border: '2px solid #999', display: 'inline-block', boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }} />
            </div>
          </a>
        ) : (
          <div 
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              flex: 'none'
            }}
          >
            {/* बड़ा टेक्स्ट विज्ञापन बोर्ड (मोबाइल पर साफ़ पढ़ने लायक) */}
            <div 
              style={{
                height: '140px',
                width: '220px',
                background: 'var(--card, #fff)',
                border: '2.5px solid var(--primary, #16a34a)',
                borderRadius: '10px',
                padding: '8px 8px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.18)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                overflow: 'hidden'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '3px' }}>
                <Sparkles size={14} style={{ color: 'var(--primary, #16a34a)', flex: 'none' }} />
                <strong style={{ fontSize: '13px', fontWeight: 800, color: 'var(--primary, #16a34a)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {adItem?.headline || t('Special Offer', 'विशेष ऑफ़र')}
                </strong>
              </div>
              <span style={{ fontSize: '11px', color: 'var(--foreground, #222)', lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontWeight: 500 }}>
                {adItem?.details || t('Promote your local shop with Tuktuki', 'टुकटुकी पर अपनी दुकान का प्रचार करें')}
              </span>
            </div>
            {/* ट्रॉली के पहिए */}
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '75%', marginTop: '-4px' }}>
              <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#222', border: '2px solid #999', display: 'inline-block', boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }} />
              <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#222', border: '2px solid #999', display: 'inline-block', boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }} />
            </div>
          </div>
        )}
      </div>
    );
  };

  // गाड़ी और ट्रॉली को जोड़ने वाली मजबूत टॉइंग रॉड (हुक)
  const renderTowingRod = () => (
    <div 
      style={{
        width: '18px',
        height: '5px',
        background: 'linear-gradient(90deg, #888, #444)',
        marginBottom: '26px',
        borderRadius: '2px',
        flex: 'none',
        marginLeft: '2px',
        marginRight: '2px'
      }} 
    />
  );

  // 1 कफ़िले में 5 गाड़ियाँ + 5 खींची जाने वाली ट्रॉली (क्रम: ट्रॉली -> रॉड -> गाड़ी)
  const renderConvoySet = (prefix: string) => (
    <>
      {/* 1. बाइक ट्रॉली + टॉइंग रॉड + बाइक */}
      {renderTowedAd(getAdForVehicle(0), `${prefix}-bike-ad`)}
      {renderTowingRod()}
      <svg viewBox="20 0 330 257" style={{ height: 'calc(100% - 15px)', width: 'auto', flex: 'none', marginRight: '35px' }}>
        <image href={vehicles} width="1920" height="257" x="0" y="0" />
      </svg>

      {/* 2. ऑटो ट्रॉली + टॉइंग रॉड + ऑटो */}
      {renderTowedAd(getAdForVehicle(1), `${prefix}-auto-ad`)}
      {renderTowingRod()}
      <svg viewBox="370 0 310 257" style={{ height: 'calc(100% - 15px)', width: 'auto', flex: 'none', marginRight: '35px' }}>
        <image href={vehicles} width="1920" height="257" x="0" y="0" />
      </svg>

      {/* 3. ई-रिक्शा ट्रॉली + टॉइंग रॉड + ई-रिक्शा */}
      {renderTowedAd(getAdForVehicle(2), `${prefix}-erick-ad`)}
      {renderTowingRod()}
      <svg viewBox="730 0 325 257" style={{ height: 'calc(100% - 15px)', width: 'auto', flex: 'none', marginRight: '35px' }}>
        <image href={vehicles} width="1920" height="257" x="0" y="0" />
      </svg>

      {/* 4. टैक्सी ट्रॉली + टॉइंग रॉड + टैक्सी */}
      {renderTowedAd(getAdForVehicle(3), `${prefix}-taxi-ad`)}
      {renderTowingRod()}
      <svg viewBox="1080 0 420 257" style={{ height: 'calc(100% - 15px)', width: 'auto', flex: 'none', marginRight: '35px' }}>
        <image href={vehicles} width="1920" height="257" x="0" y="0" />
      </svg>

      {/* 5. मालवाहक ट्रक ट्रॉली + टॉइंग रॉड + ट्रक */}
      {renderTowedAd(getAdForVehicle(4), `${prefix}-truck-ad`)}
      {renderTowingRod()}
      <svg viewBox="1520 0 395 257" style={{ height: 'calc(100% - 15px)', width: 'auto', flex: 'none', marginRight: '35px' }}>
        <image href={vehicles} width="1920" height="257" x="0" y="0" />
      </svg>
    </>
  );

  return (
    <main>
      <section className="home-hero">
        <img
          className="hero-background"
          src={road}
          alt="Local vehicles on a road in Malwa"
          width={1536}
          height={1024}
        />
        <div className="hero-content">
          <span className="eyebrow">
            <span className="live-dot" />
            {t('LOCAL ROADS. LOCAL PEOPLE.', 'अपनी राह। अपने लोग।')}
          </span>
          <h1>Tuktuki<span>.</span></h1>
          <h2>{t('Your town. Your ride.', 'अपना शहर। अपना सफ़र।')}</h2>
          <p className="malvi-slogan">
            रास्ते पे टकटकी लगा कर गाड़ी का इंतज़ार करने से अच्छा है टुकटुकी बुक कर लो!
          </p>
          <div className="hero-actions">
            {/* सवारी बटन - ड्राइवर ऐप में 100% छुपा रहेगा */}
            {activeRole !== 'driver' && (
              <Button size="lg" asChild>
                {isLoggedIn ? (
                  <Link to="/app">
                    {t('Book Ride Now', 'सफ़र शुरू करें')}
                    <ArrowRight />
                  </Link>
                ) : (
                  <Link to="/auth" search={{ role: 'rider' }}>
                    {t('I am a Sawari (Passenger)', 'मैं सवारी हूँ')}
                    <ArrowRight />
                  </Link>
                )}
              </Button>
            )}
          </div>
          <div className="hero-note">
            <MapPin size={14} />
            {t('Made for the everyday journeys of Malwa', 'मालवा के रोज़मर्रा के सफ़र के लिए')}
          </div>
        </div>
      </section>

      {/* 3 फ़ीचर वाली पट्टी */}
      <div className="benefits-band">
        {[
          { icon: MapPin, en: 'Local at heart', hi: 'दिल से स्थानीय' },
          { icon: ShieldCheck, en: 'A safer journey', hi: 'सुरक्षित सफ़र' },
          { icon: Heart, en: 'Moving together', hi: 'साथ मिलकर चलें' },
        ].map((x) => (
          <div key={x.en}>
            <x.icon />
            <span>{t(x.en, x.hi)}</span>
          </div>
        ))}
      </div>

      {/* सड़क और गाड़ियाँ विज्ञापनों को पीछे खींचती हुईं */}
      <section className="journey-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">{t('ONE TOWN. MANY WAYS TO MOVE.', 'एक शहर। सफ़र के कई रास्ते।')}</span>
            <h2>{t('A ride for your everyday.', 'हर दिन के लिए एक सवारी।')}</h2>
          </div>
          <span className="journey-label">{t('Two wheels to four. We’re with you.', 'दो पहिए से चार तक। हम आपके साथ हैं।')}</span>
        </div>

        {/* 160px ऊँचाई ताकि मोबाइल में भी बैनर और गाड़ियाँ साफ़ व बड़े दिखें */}
        <div className="moving-road" aria-label="Moving motorcycle, auto, e-rickshaw, taxi and cargo truck" style={{ height: '160px' }}>
          <div className="vehicle-convoy" style={{ width: '400%' }}>
            {/* पहला सेट */}
            {renderConvoySet('set1')}
            
            {/* दूसरा सेट: लगातार बिना रुके एनीमेशन के लिए */}
            {renderConvoySet('set2')}
          </div>
        </div>

        <div className="vehicle-labels">
          {['Bike', 'Auto', 'E-rickshaw', 'Taxi', 'Cargo'].map((v, i) => (
            <span key={v}>{t(v, ['बाइक', 'ऑटो', 'ई-रिक्शा', 'टैक्सी', 'मालवाहक'][i] ?? v)}</span>
          ))}
        </div>
      </section>

      <footer className="home-footer">
        <Link to="/" search={{ role: undefined }} className="brand">tuktuki.</Link>
        <span>{t('A little more local. A little more together.', 'थोड़ा और अपना। थोड़ा और साथ।')}</span>
        <span>© 2026 Tuktuki</span>
      </footer>

      {/* नीचे की विज्ञापन पट्टी */}
      <aside className="ad-banner">
        {ad ? (
          <a href={safeLink(ad.destination_link)} target="_blank" rel="noreferrer">
            {ad.banner_url && ad.banner_url !== 'text' && (
              <img src={ad.banner_url} alt={ad.headline ?? t('Advertisement', 'विज्ञापन')} height={65} loading="lazy" />
            )}
            {(ad.headline || ad.details) && (
              <span className="ad-text">
                <span className="ad-tag">{t('LOCAL OFFER', 'स्थानीय ऑफ़र')}</span>
                <strong>{ad.headline}</strong>
                {ad.details && <span>— {ad.details}</span>}
              </span>
            )}
          </a>
        ) : (
          <span>{t('Local journeys in Malwa with Tuktuki', 'टुकटुकी के साथ मालवा में अपना सफ़र')}</span>
        )}
      </aside>
    </main>
  );
}

function safeLink(link: string | null) {
  if (!link) return undefined;
  try {
    const url = new URL(link);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}
