import { useEffect, useState } from 'react';
import { Clock, CreditCard, Lock, RotateCcw, ShieldCheck, Star, Truck } from 'lucide-react';

export function TrustAuthorityBar() {
  const [secondsLeft, setSecondsLeft] = useState(5 * 3600 + 42 * 60 + 18);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 5 * 3600 + 42 * 60 + 18));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const hours = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  return (
    <section
      aria-label="Güven Sinyalleri, Kurucu Sözümüz ve Kampanya Süresi"
      className="no-print bg-white border border-zinc-200 rounded-xl overflow-hidden"
    >
      {/* 5-Signal Conversion Trust Strip (PDF: Header'da kalıcı trust bar) */}
      <div className="px-3.5 py-1.5 bg-zinc-50/90 border-b border-zinc-200/80 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] font-trust text-zinc-700">
        <span className="inline-flex items-center gap-1.5 text-zinc-800">
          <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>256-Bit SSL Güvenli Ödeme</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <RotateCcw className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
          <span>60 Gün Koşulsuz İade</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
          <span>
            <strong className="text-zinc-950">4.8 / 5.0</strong> · 427 Değerlendirme
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Truck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>₺25.000+ Ücretsiz Sigortalı Kargo</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <CreditCard className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
          <span>Apple Pay · Google Pay · BNPL 6 Taksit · Havale</span>
        </span>
      </div>

      <div className="px-3.5 py-2 sm:px-4 sm:py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Founder Pledge + Visual Signature — Compact */}
        <div className="flex items-start gap-3 max-w-4xl">
          <div className="w-9 h-9 rounded-xl bg-zinc-950 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
            <ShieldCheck className="w-4.5 h-4.5 text-emerald-400" />
          </div>
          <div className="space-y-1">
            <p className="font-body text-xs sm:text-[13px] text-zinc-700 leading-snug">
              <span className="font-h2 text-zinc-950 mr-1.5">Kurucu Sözümüz:</span>
              0 uyumsuzluk hedefiyle günümüz teknolojisini kullanarak üretime ve teste dayalı
              yapay zekalı makinelerle her parçanın testini yapıyor; birleştirmelerini
              gerçekleştirip topladığınız her bilgisayarı test makinelerimizden onaylı,
              doğrulanmış performans sertifikaları ile müşterilerimize teslim ediyoruz.
            </p>

            {/* Compact Executive Visual Calligraphic Signature */}
            <div className="flex items-center gap-2.5">
              <svg
                viewBox="0 0 240 46"
                className="w-32 sm:w-36 h-7 text-zinc-900 overflow-visible shrink-0"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M8 33 C13 11, 21 8, 23 29 C25 14, 34 11, 36 28 C38 20, 44 19, 46 26 C50 28, 55 21, 59 14 C62 8, 60 28, 66 28 C72 28, 76 19, 82 24 C86 27, 92 20, 96 15 C101 8, 99 30, 106 27 C112 25, 115 20, 120 25 C124 29, 130 17, 135 24 C140 28, 146 12, 152 10 C158 8, 149 32, 160 29 C168 27, 174 18, 181 24 C188 29, 196 14, 206 19 C214 23, 222 19, 230 16"
                  stroke="url(#signatureInk)"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M12 39 C64 34, 142 33, 224 37"
                  stroke="#1D4ED8"
                  strokeOpacity="0.45"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <defs>
                  <linearGradient id="signatureInk" x1="8" y1="10" x2="230" y2="33" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#09090B" />
                    <stop offset="65%" stopColor="#1E3A8A" />
                    <stop offset="100%" stopColor="#1D4ED8" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="flex items-center gap-1.5">
                <span className="font-premium-serif italic text-sm tracking-tight text-zinc-950">
                  Murat Levent ŞAFAK
                </span>
                <span className="text-[10px] font-trust uppercase tracking-wider text-zinc-500">
                  · Kurucu &amp; Sistem Mühendisi
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Urgency Countdown */}
        <div className="shrink-0 flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200">
          <Clock className="w-4 h-4 text-amber-700 shrink-0" />
          <div className="leading-tight">
            <span className="block font-trust text-[10px] font-semibold uppercase tracking-wider text-amber-800">
              Haftalık Donanım Kampanyası
            </span>
            <span className="font-mono-tabular text-sm font-bold text-zinc-950">
              {hours}sa {minutes}dk {seconds}sn
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
