import { useState, useEffect } from 'react';
import {
  Camera,
  Check,
  Crown,
  Gamepad2,
  Heart,
  Megaphone,
  Monitor,
  Sparkles,
  Trophy,
  UserPlus,
  X,
} from 'lucide-react';
import { PcBuild } from '../types/pc';
import { CATEGORY_META } from '../data/catalog';
import { formatTry } from '../utils/format';

interface CommunityRaffleEntry {
  id: string;
  author: string;
  systemTitle: string;
  gpuVendor: 'NVIDIA' | 'AMD';
  gameName: string;
  fpsConfigText: string;
  screenshotPreview?: string;
  commentOnExisting: string;
  socialLikesCount: number;
  createdAt: string;
}

interface MonthlyRaffleBannerProps {
  build: PcBuild;
  totalPrice: number;
}

const RAFFLE_STORAGE_KEY = 'parcakurs_raffle_entries_v1';

const DEFAULT_COMMUNITY_ENTRIES: CommunityRaffleEntry[] = [
  {
    id: 'ref-expert-1',
    author: 'EmreK_FPS',
    systemTitle: 'Ryzen 5 7500F + RTX 5070 12GB DDR5',
    gpuVendor: 'NVIDIA',
    gameName: 'Counter-Strike 2 (1440p Rekabetçi)',
    fpsConfigText: 'DLSS Kapalı + Reflex On+Boost · 340+ FPS Sabit · 1% Low 225 FPS',
    commentOnExisting: 'DDR5 6000MHz CL30 RAM ile %1 low değerleri çok stabil.',
    socialLikesCount: 3,
    createdAt: 'Ayın Adayı',
  },
  {
    id: 'ref-expert-2',
    author: 'MertRender',
    systemTitle: 'Ryzen 7 9800X3D + RX 9070 XT 16GB',
    gpuVendor: 'AMD',
    gameName: 'Cyberpunk 2077 (1440p Ultra)',
    fpsConfigText: 'AMD Adrenalin Anti-Lag 2 + FSR 4 Quality · 148 FPS Ortalama',
    commentOnExisting: '9800X3D ile şehir içi yoğun sahnelerde bile akıcılık mükemmel.',
    socialLikesCount: 3,
    createdAt: 'Ayın Adayı',
  },
];

const SOCIAL_ACCOUNTS = [
  { id: 'yt', name: 'YouTube — Rabicon Bilişim', tag: '@rabiconbilisim' },
  { id: 'ig', name: 'Instagram — @rabiconbilisim', tag: '@rabiconbilisim' },
  { id: 'fb', name: 'Facebook — Rabicon Bilişim', tag: 'Rabicon Bilişim Sistemleri' },
];

export function MonthlyRaffleBanner({ build, totalPrice }: MonthlyRaffleBannerProps) {
  const [showModal, setShowModal] = useState(false);
  const [entries, setEntries] = useState<CommunityRaffleEntry[]>(() => {
    try {
      const raw = localStorage.getItem(RAFFLE_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore storage errors
    }
    return DEFAULT_COMMUNITY_ENTRIES;
  });

  const [author, setAuthor] = useState('');
  const [commentOnExisting, setCommentOnExisting] = useState('');
  const [gpuVendor, setGpuVendor] = useState<'NVIDIA' | 'AMD'>('NVIDIA');
  const [gameName, setGameName] = useState('');
  const [fpsConfigText, setFpsConfigText] = useState('');
  const [screenshotPreview, setScreenshotPreview] = useState<string | undefined>(undefined);
  const [likedSocials, setLikedSocials] = useState<string[]>([]);
  const [sharedTagged, setSharedTagged] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(RAFFLE_STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // ignore quota errors
    }
  }, [entries]);

  const activeBuildTitle =
    CATEGORY_META.filter((c) => build[c.key])
      .slice(0, 3)
      .map((c) => `${build[c.key]!.brand} ${build[c.key]!.model}`)
      .join(' + ') || 'Önerilen Özel Toplama PC';

  const handleScreenshotUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setScreenshotPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleSocialLike = (id: string) => {
    setLikedSocials((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmitEntry = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);

    if (!author.trim()) {
      setSubmitError('Kayıt için adınızı veya kullanıcı adınızı girin.');
      return;
    }
    if (!commentOnExisting.trim()) {
      setSubmitError('1. Kural: Paylaşılan sistemlerden biri hakkında yorumunuzu yazın.');
      return;
    }
    if (!gameName.trim() || (!fpsConfigText.trim() && !screenshotPreview)) {
      setSubmitError(
        '2. Kural: Oyun adını ve NVIDIA/AMD FPS konfigürasyonunuzu yazı veya fotoğraf olarak ekleyin.'
      );
      return;
    }
    if (likedSocials.length < 3 || !sharedTagged) {
      setSubmitError(
        '3. Kural: Sosyal medya hesaplarından 3’ünü beğenin ve etiketleyerek paylaşımı onaylayın.'
      );
      return;
    }

    const newEntry: CommunityRaffleEntry = {
      id: `entry-${Date.now()}`,
      author: author.trim(),
      systemTitle:
        totalPrice > 0 ? `${activeBuildTitle} (${formatTry(totalPrice)})` : activeBuildTitle,
      gpuVendor,
      gameName: gameName.trim(),
      fpsConfigText: fpsConfigText.trim() || 'FPS ekran görüntüsü yüklendi',
      screenshotPreview,
      commentOnExisting: commentOnExisting.trim(),
      socialLikesCount: likedSocials.length,
      createdAt: 'Az önce',
    };

    setEntries((prev) => [newEntry, ...prev]);
    setSubmitSuccess(
      'Tebrikler! Başvurun onaylandı, önerilen sistemin yayınlandı ve Ayın Çekilişi listesine eklendin!'
    );
    setCommentOnExisting('');
    setGameName('');
    setFpsConfigText('');
    setScreenshotPreview(undefined);
  };

  return (
    <section
      aria-label="Rabicon Bilişim Sistemleri Ayın Çekilişi Kampanyası"
      className="no-print w-full flex justify-center"
    >
      {/* 1360px x 450px Desktop Hero Campaign Banner */}
      <div
        className="relative w-full max-w-[1360px] xl:w-[1360px] xl:h-[450px] rounded-2xl overflow-hidden text-white border border-blue-400/35 shadow-2xl"
        style={{
          background:
            'radial-gradient(circle at 20% 25%, #0D359A 0%, #061854 45%, #030926 100%)',
        }}
      >
        {/* Dynamic Diagonal Light Beams & Confetti Accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(ellipse at 78% 22%, rgba(56, 189, 248, 0.24) 0%, transparent 46%), radial-gradient(ellipse at 50% 35%, rgba(251, 191, 36, 0.16) 0%, transparent 50%), radial-gradient(ellipse at 12% 85%, rgba(139, 92, 246, 0.34) 0%, transparent 45%)',
          }}
        />
        {/* Confetti Ribbons */}
        <span
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute left-[28%] top-7 w-3 h-1.5 bg-amber-400 rotate-45 rounded-[1px] opacity-85"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute left-[64%] top-8 w-3 h-1.5 bg-rose-500 -rotate-12 rounded-[1px] opacity-85"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute left-[62%] top-[54%] w-2.5 h-1.5 bg-amber-300 rotate-12 rounded-[1px] opacity-80"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute right-[7%] top-[44%] w-3 h-1.5 bg-rose-400 rotate-45 rounded-[1px] opacity-85"
        />

        {/* Banner Inner Layout */}
        <div className="relative h-full px-4 py-4 sm:px-6 sm:py-5 xl:px-7 xl:py-3.5 flex flex-col justify-between gap-2.5">
          {/* TOP HERO ZONE */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 xl:gap-4 items-center">
            {/* Left: RABICON Logo + RGB Gaming Rig Artwork */}
            <div className="lg:col-span-3 flex flex-col justify-between gap-2">
              {/* Brand Mark */}
              <div className="flex items-center gap-2.5">
                <svg
                  viewBox="0 0 40 40"
                  className="w-9 h-9 shrink-0 drop-shadow-[0_2px_10px_rgba(56,189,248,0.45)]"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="rabiconR" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#38BDF8" />
                      <stop offset="100%" stopColor="#1D4ED8" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M7 6h16.5c6.2 0 10.5 3.6 10.5 9.2 0 4.3-2.5 7.4-6.5 8.5L34 34h-8.5l-5.6-9.4H14.5V34H7V6zm7.5 6.4v6.3h8.3c2.4 0 3.9-1.2 3.9-3.1 0-2-1.5-3.2-3.9-3.2h-8.3z"
                    fill="url(#rabiconR)"
                  />
                </svg>
                <div className="leading-none">
                  <div className="text-[19px] font-extrabold tracking-tight text-white">
                    RABICON
                  </div>
                  <div className="text-[9px] font-semibold tracking-[0.22em] text-sky-300 mt-0.5 uppercase">
                    BİLİŞİM SİSTEMLERİ
                  </div>
                </div>
              </div>

              {/* Stylized RGB Gaming PC & Esports Setup Illustration */}
              <div className="hidden lg:flex items-end gap-3 pt-1">
                <div className="relative w-28 h-[132px] rounded-xl bg-gradient-to-b from-slate-900 to-slate-950 border border-sky-400/40 p-2 shadow-[0_0_24px_rgba(56,189,248,0.28)] flex flex-col justify-between items-center">
                  <div className="w-full flex justify-between items-center px-1">
                    <span className="text-[8px] font-bold tracking-wider text-sky-300">
                      PRO RIG
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                  </div>
                  {[0, 1, 2].map((fan) => (
                    <div
                      key={fan}
                      className="w-8 h-8 rounded-full border-2 border-cyan-400/80 bg-gradient-to-tr from-blue-600/50 via-purple-500/40 to-cyan-300/60 flex items-center justify-center shadow-[0_0_12px_rgba(56,189,248,0.45)]"
                    >
                      <div className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-cyan-300" />
                    </div>
                  ))}
                </div>
                <div className="space-y-1.5 pb-1">
                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-[10px] font-bold text-sky-200">
                    <span>{entries.length} Önerilen Sistem</span>
                  </div>
                  <p className="text-[11px] font-medium text-blue-100/90 leading-snug max-w-[140px]">
                    Topluluğun en yüksek FPS konfigürasyonunu paylaş!
                  </p>
                </div>
              </div>
            </div>

            {/* Center: Crown + Tilted "AYIN ÇEKİLİŞİ" Ribbon + Sub-headlines */}
            <div className="lg:col-span-5 flex flex-col items-center text-center">
              <div className="relative inline-flex flex-col items-center">
                {/* Crown */}
                <Crown
                  className="w-8 h-8 text-amber-300 fill-amber-400 -rotate-12 -mb-2.5 -ml-28 drop-shadow-[0_2px_8px_rgba(251,191,36,0.75)] relative z-20"
                  strokeWidth={2}
                />

                {/* "AYIN" */}
                <div
                  className="text-4xl sm:text-[44px] font-black tracking-tight leading-none text-white uppercase -rotate-2 drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)] relative z-10"
                  style={{
                    textShadow: '0 3px 0 #1e3a8a, 0 6px 14px rgba(0,0,0,0.55)',
                  }}
                >
                  AYIN
                </div>

                {/* Golden Metallic Ribbon "ÇEKİLİŞİ" */}
                <div className="relative -mt-1.5 -rotate-2 z-20">
                  <div className="px-7 py-1.5 rounded-md bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 border-2 border-amber-200 shadow-[0_6px_20px_rgba(245,158,11,0.55)]">
                    <span className="text-2xl sm:text-[32px] font-black tracking-wide leading-none text-[#071130] uppercase">
                      ÇEKİLİŞİ
                    </span>
                  </div>
                </div>
              </div>

              {/* Gold Strip: Ayın Sistem Uzmanı Seçil */}
              <div className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-0.5 rounded bg-gradient-to-r from-amber-500/20 via-amber-400/30 to-amber-500/20 border border-amber-300/45 text-amber-200 text-xs font-extrabold tracking-wide shadow-sm">
                <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Ayın Sistem Uzmanı Seçil</span>
              </div>

              <p className="mt-1.5 text-xs sm:text-[13.5px] font-semibold text-white leading-snug max-w-md drop-shadow">
                Adını Yayınlat ve Hem Sana Özel{' '}
                <span className="text-amber-300 font-extrabold">%50 Ekipman İndirimini</span> Al
                <br className="hidden sm:inline" /> Hem de{' '}
                <span className="text-amber-300 font-extrabold">Hediyeni Kazan!</span>
              </p>
            </div>

            {/* Right: Script Tagline + %50 Red Sticker + Black/Gold Gift Box + Trophy CTA */}
            <div className="lg:col-span-4 flex flex-col items-center lg:items-end justify-between gap-2.5">
              {/* Top-Right Handwritten-Feel Tagline */}
              <div className="text-center lg:text-right leading-tight">
                <div className="text-sm sm:text-base font-bold italic text-white">
                  Sende Sistem Topla
                </div>
                <div className="text-base sm:text-lg font-extrabold italic text-amber-300 border-b-2 border-amber-400/70 pb-0.5">
                  En İyi Yorumları Sen Al!
                </div>
              </div>

              {/* Red %50 Sticker + Gift Box + CTA */}
              <div className="flex flex-wrap items-center justify-center lg:justify-end gap-2.5">
                {/* Red Tilted %50 Sticker */}
                <button
                  type="button"
                  onClick={() => setShowModal(true)}
                  className="-rotate-3 px-3.5 py-2 rounded-xl bg-gradient-to-br from-red-500 via-red-600 to-rose-700 border-2 border-white/90 shadow-[0_6px_18px_rgba(220,38,38,0.55)] text-center hover:scale-105 transition-transform cursor-pointer"
                >
                  <div className="text-2xl font-black leading-none text-amber-300 font-mono-tabular drop-shadow">
                    %50
                  </div>
                  <div className="text-[11px] font-extrabold leading-tight text-white mt-0.5">
                    Ekipman
                    <br />
                    İndirimi
                  </div>
                </button>

                {/* Gold Gift Box + HEDİYE KAZAN! */}
                <button
                  type="button"
                  onClick={() => setShowModal(true)}
                  className="rotate-2 px-3 py-2 rounded-xl bg-gradient-to-b from-zinc-900 to-black border-2 border-amber-400/80 shadow-[0_6px_18px_rgba(251,191,36,0.35)] text-center hover:scale-105 transition-transform cursor-pointer"
                >
                  <div className="px-2 py-0.5 rounded bg-gradient-to-b from-amber-300 to-amber-500 text-[#071130] text-[11px] font-black leading-tight uppercase">
                    HEDİYE
                    <br />
                    KAZAN!
                  </div>
                  <div className="text-[10px] font-semibold text-amber-200 mt-1">
                    Hemen Katıl →
                  </div>
                </button>

                {/* Trophy Accent */}
                <button
                  type="button"
                  onClick={() => setShowModal(true)}
                  aria-label="Ayın Sistem Uzmanı Çekilişine Katıl"
                  className="hidden sm:flex flex-col items-center justify-center w-14 h-[68px] rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-300/35 transition-colors cursor-pointer"
                >
                  <Trophy className="w-7 h-7 text-amber-300 fill-amber-400/30 drop-shadow" />
                  <span className="text-[9px] font-bold text-amber-200 mt-1 uppercase">
                    Uzman
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* BOTTOM RULES SECTION ("KURALLAR" + 3 NUMBERED CARDS) */}
          <div className="relative pt-1">
            {/* Centered Blue "KURALLAR" Ribbon with Glowing Horizontal Line */}
            <div className="relative flex items-center justify-center mb-3">
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-gradient-to-r from-transparent via-sky-400/80 to-transparent"
              />
              <div className="relative z-10 inline-flex items-center gap-2 px-6 py-1 rounded-md bg-gradient-to-r from-blue-600 via-sky-500 to-blue-600 border border-sky-200/70 shadow-[0_0_16px_rgba(56,189,248,0.55)]">
                <Megaphone className="w-4 h-4 text-white -rotate-12 shrink-0" />
                <span className="text-xs sm:text-sm font-black tracking-widest text-white uppercase">
                  KURALLAR
                </span>
              </div>
            </div>

            {/* 3 Numbered Rule Boxes */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1.5">
              {/* Rule 1 */}
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="relative group text-left px-4 pt-5 pb-3 rounded-xl bg-[#040F34]/90 hover:bg-[#071952] border border-sky-400/60 hover:border-sky-300 transition-all flex flex-col items-center justify-center text-center cursor-pointer shadow-lg xl:h-[132px]"
              >
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 border-2 border-white text-white text-xs font-black flex items-center justify-center shadow">
                  1
                </span>
                <UserPlus className="w-6 h-6 text-white mb-1.5 shrink-0 group-hover:scale-110 transition-transform" />
                <p className="text-xs font-semibold text-white leading-snug">
                  Kayıt Ol, Paylaşılan bir sisteme yorum yap
                </p>
              </button>

              {/* Rule 2 */}
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="relative group text-left px-3.5 pt-5 pb-2.5 rounded-xl bg-[#040F34]/90 hover:bg-[#071952] border border-sky-400/60 hover:border-sky-300 transition-all flex flex-col items-center justify-center text-center cursor-pointer shadow-lg xl:h-[132px]"
              >
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 border-2 border-white text-white text-xs font-black flex items-center justify-center shadow">
                  2
                </span>
                <div className="flex items-center gap-1 text-white mb-1 shrink-0 group-hover:scale-110 transition-transform">
                  <Monitor className="w-5 h-5" />
                  <Gamepad2 className="w-4 h-4 text-sky-300" />
                </div>
                <p className="text-[11px] font-medium text-blue-50 leading-[1.35]">
                  Önerdiğin Sistemi Topla, Seçtiğin bir oyuna ait bilgisayarındaki şu anki
                  NVIDIA / AMD Ekran Kartı FPS Konfigürasyonunu Fotoğraf veya Yazı Olarak
                  Sitede Paylaş
                </p>
              </button>

              {/* Rule 3 */}
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="relative group text-left px-4 pt-5 pb-2.5 rounded-xl bg-[#040F34]/90 hover:bg-[#071952] border border-sky-400/60 hover:border-sky-300 transition-all flex flex-col items-center justify-center text-center cursor-pointer shadow-lg xl:h-[132px]"
              >
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 border-2 border-white text-white text-xs font-black flex items-center justify-center shadow">
                  3
                </span>
                {/* YouTube, Instagram, Facebook Badges */}
                <div className="flex items-center gap-2 mb-1.5 shrink-0 group-hover:scale-105 transition-transform">
                  {/* YouTube */}
                  <span className="w-7 h-5 rounded bg-[#FF0000] flex items-center justify-center shadow-sm">
                    <span className="w-0 h-0 border-y-[4px] border-y-transparent border-l-[7px] border-l-white ml-0.5" />
                  </span>
                  {/* Instagram */}
                  <span
                    className="w-5 h-5 rounded-md flex items-center justify-center shadow-sm"
                    style={{
                      background:
                        'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)',
                    }}
                  >
                    <span className="w-2.5 h-2.5 rounded-full border-[1.5px] border-white" />
                  </span>
                  {/* Facebook */}
                  <span className="w-5 h-5 rounded-md bg-[#1877F2] text-white font-black text-xs flex items-center justify-center leading-none shadow-sm">
                    f
                  </span>
                </div>
                <p className="text-[11.5px] font-medium text-blue-50 leading-snug">
                  Sosyal Medya Hesaplarından üçünü beğen, marka sayfalarımızı etiketleyerek
                  önerdiğin sistemi paylaş
                </p>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Participation & Community Showcase Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/65 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="raffle-modal-title"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-3xl bg-white text-zinc-950 rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#061854] text-white flex items-center justify-between gap-4">
              <div>
                <h3 id="raffle-modal-title" className="text-base font-bold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>RABICON Ayın Çekilişi · 3 Adımda Sistemini Yayınla (%50 İndirim + Hediye)</span>
                </h3>
                <p className="text-xs text-blue-200 mt-0.5">
                  Aktif sistemin: {activeBuildTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Kapat"
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <form onSubmit={handleSubmitEntry} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      1. Kayıt Adı / Kullanıcı Adın
                    </label>
                    <input
                      type="text"
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder="Örn: AhmetPro99"
                      className="w-full h-10 px-3 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      1. Paylaşılan Bir Sisteme Yorumun
                    </label>
                    <input
                      type="text"
                      value={commentOnExisting}
                      onChange={(e) => setCommentOnExisting(e.target.value)}
                      placeholder="Örn: CS2 için çok dengeli bir sistem olmuş!"
                      className="w-full h-10 px-3 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-zinc-800">
                      2. Seçili Oyun & Şu Anki NVIDIA / AMD Ekran Kartı FPS Konfigürasyonun
                    </span>
                    <div className="flex items-center gap-2">
                      {(['NVIDIA', 'AMD'] as const).map((vendor) => (
                        <button
                          key={vendor}
                          type="button"
                          onClick={() => setGpuVendor(vendor)}
                          className={`px-3 py-1 text-xs font-bold rounded-md border cursor-pointer ${
                            gpuVendor === vendor
                              ? 'bg-zinc-900 text-white border-zinc-900'
                              : 'bg-white text-zinc-700 border-zinc-300'
                          }`}
                        >
                          {vendor}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={gameName}
                      onChange={(e) => setGameName(e.target.value)}
                      placeholder="Oyun adı (ör: CS2, Valorant, Cyberpunk)"
                      className="h-10 px-3 text-sm bg-white border border-zinc-200 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                    />
                    <label className="h-10 px-3 bg-white border border-dashed border-zinc-300 hover:border-[#1D4ED8] rounded-lg flex items-center justify-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
                      <Camera className="w-4 h-4 text-[#1D4ED8]" />
                      <span>
                        {screenshotPreview
                          ? 'FPS Fotoğrafı Seçildi (Değiştir)'
                          : 'FPS Konfigürasyon Fotoğrafı Yükle'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleScreenshotUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <textarea
                    rows={2}
                    value={fpsConfigText}
                    onChange={(e) => setFpsConfigText(e.target.value)}
                    placeholder="FPS ayarlarını yazı olarak ekle (ör: 1440p Yüksek, DLSS Kalite / FSR, ortalama 240 FPS)..."
                    className="w-full p-3 text-sm bg-white border border-zinc-200 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                  />

                  {screenshotPreview && (
                    <img
                      src={screenshotPreview}
                      alt="Yüklenen FPS konfigürasyonu"
                      className="max-h-36 rounded-lg border border-zinc-200 object-contain"
                    />
                  )}
                </div>

                <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3">
                  <span className="block text-xs font-bold text-zinc-800">
                    3. Sosyal Medya Hesaplarından Üçünü Beğen & Marka Sayfalarımızı Etiketleyerek Paylaş
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {SOCIAL_ACCOUNTS.map((acc) => {
                      const liked = likedSocials.includes(acc.id);
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => toggleSocialLike(acc.id)}
                          className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            liked
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                              : 'bg-white border-zinc-200 text-zinc-700 hover:border-zinc-400'
                          }`}
                        >
                          <span className="truncate">{acc.name}</span>
                          <Heart
                            className={`w-3.5 h-3.5 shrink-0 ${
                              liked ? 'fill-emerald-600 text-emerald-600' : 'text-zinc-400'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <label className="flex items-center gap-2.5 text-xs text-zinc-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sharedTagged}
                      onChange={(e) => setSharedTagged(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#1D4ED8]"
                    />
                    <span>
                      Önerdiğim sistemi marka sayfalarımızı (<strong>@rabiconbilisim</strong>) etiketleyerek paylaştım.
                    </span>
                  </label>
                </div>

                {submitError && (
                  <p className="text-xs font-semibold text-[#DC2626]">{submitError}</p>
                )}
                {submitSuccess && (
                  <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                    <Check className="w-4 h-4" />
                    <span>{submitSuccess}</span>
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white text-sm font-bold transition-colors cursor-pointer"
                >
                  Sistemimi Önerilenlerde Yayınla & Çekilişe Katıl
                </button>
              </form>

              {/* Published Community Systems */}
              <div className="space-y-3 pt-2 border-t border-zinc-200">
                <h4 className="text-sm font-bold text-zinc-900">
                  Yayındaki Önerilen Sistemler & FPS Konfigürasyonları
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {entries.map((entry) => (
                    <div
                      key={entry.id}
                      className="p-3.5 rounded-xl border border-zinc-200 bg-zinc-50/70 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-zinc-950">{entry.author}</span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-100 text-[#1D4ED8]">
                          {entry.gpuVendor} · {entry.createdAt}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-zinc-800">{entry.systemTitle}</p>
                      <p className="text-xs text-zinc-600">
                        <strong>Oyun:</strong> {entry.gameName} — {entry.fpsConfigText}
                      </p>
                      <p className="text-[11px] text-zinc-500 italic">
                        &ldquo;{entry.commentOnExisting}&rdquo;
                      </p>
                      {entry.screenshotPreview && (
                        <img
                          src={entry.screenshotPreview}
                          alt={`${entry.author} FPS ayarı`}
                          className="mt-1.5 max-h-28 rounded border border-zinc-200 object-contain"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
