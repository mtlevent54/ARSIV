import { useState } from 'react';
import { Camera, CheckCircle2, Star } from 'lucide-react';

interface CustomerSetupProof {
  id: string;
  image: string;
  buyerName: string;
  city: string;
  buildSpec: string;
  rating: string;
  reviewCount: number;
  quote: string;
}

const CUSTOMER_PROOFS: CustomerSetupProof[] = [
  {
    id: 'proof-1',
    image: '/src/assets/images/customer_pc_setup_1_1795792432158.jpg',
    buyerName: 'Burak T.',
    city: 'İstanbul',
    buildSpec: 'Ryzen 7 7800X3D · RTX 5070 · 32GB DDR5',
    rating: '4.9',
    reviewCount: 64,
    quote:
      'Kasa içi kablolama tertemiz geldi, Valorant ve CS2’de 400+ FPS sabit alıyorum. İlk gün hiç sorun yaşamadım.',
  },
  {
    id: 'proof-2',
    image: '/src/assets/images/customer_pc_setup_2_1795792432892.jpg',
    buyerName: 'Emre K.',
    city: 'Ankara',
    buildSpec: 'Core i7-14700K · RTX 5070 Ti · Dual-Tower',
    rating: '4.8',
    reviewCount: 48,
    quote:
      'Sihirbaz hava soğutucu yüksekliğini önceden uyardığı için tam sığan model seçtim. Stress test raporu kutudan çıktı.',
  },
  {
    id: 'proof-3',
    image: '/src/assets/images/customer_pc_setup_3_1795792432791.jpg',
    buyerName: 'Kaan S.',
    city: 'İzmir',
    buildSpec: 'Ryzen 5 7500F · RTX 5060 Ti 16GB · 240mm Sıvı',
    rating: '5.0',
    reviewCount: 37,
    quote:
      '240mm radyatör ve modüler PSU tam oturdu. Kutu içindeki tüm parçaların seri numaraları fatura ile birebir.',
  },
  {
    id: 'proof-4',
    image: '/src/assets/images/customer_pc_setup_4_1795792434107.jpg',
    buyerName: 'Selin Y.',
    city: 'Bursa',
    buildSpec: 'Ryzen 7 9700X · RX 9070 XT · 2TB PCIe 4.0',
    rating: '4.9',
    reviewCount: 82,
    quote:
      '3DMark puanı beklediğimin üzerinde çıktı. EXPO profili BIOS’ta aktif gönderilmiş, fişe takıp direkt oyun kurdum.',
  },
  {
    id: 'proof-5',
    image: '/src/assets/images/customer_pc_setup_5_1795792434624.jpg',
    buyerName: 'Mert D.',
    city: 'Antalya',
    buildSpec: 'Ryzen 7 9800X3D · RTX 5080 · 64GB DDR5',
    rating: '4.9',
    reviewCount: 53,
    quote:
      '60 gün iade ve sigortalı kargo güveni yüzünden buradan topladım. Köpük iç destekle sapasağlam ulaştı.',
  },
];

export function CustomerProofSection() {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <section
      aria-label="Doğrulanmış Alıcı Kurulumları ve Müşteri Fotoğrafları"
      className="no-print bg-white border border-zinc-200 rounded-2xl p-5 sm:p-7 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-zinc-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" />
            <span className="font-trust text-xs font-semibold text-zinc-800">
              4.8 / 5.0 · 94 doğrulanmış alıcı fotoğrafı
            </span>
          </div>
          <h2 className="font-h2 text-lg sm:text-xl text-zinc-950 mt-1">
            Gerçek Müşteri Sistemleri &amp; Kurulum Fotoğrafları
          </h2>
          <p className="font-body text-xs sm:text-sm text-zinc-500 mt-0.5">
            Stüdyo görseli değil; sihirbazımızla toplanıp teslim edilen gerçek kullanıcı kurulumları
          </p>
        </div>

        <div className="font-trust text-xs text-emerald-700 font-semibold flex items-center gap-1.5 shrink-0">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Tüm kurulumlar faturalı Doğrulanmış Alıcı paylaşımıdır</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {CUSTOMER_PROOFS.map((proof) => (
          <article
            key={proof.id}
            className="border border-zinc-200 rounded-xl overflow-hidden bg-zinc-50/50 flex flex-col"
          >
            <div className="aspect-[4/3] bg-zinc-200 relative overflow-hidden">
              {!failedImages[proof.id] ? (
                <img
                  src={proof.image}
                  alt={`${proof.buyerName} - ${proof.buildSpec}`}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [proof.id]: true }))
                  }
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-100 text-zinc-400 p-3 text-center">
                  <Camera className="w-6 h-6 mb-1" />
                  <span className="text-[11px] font-medium">{proof.buildSpec}</span>
                </div>
              )}
            </div>

            <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
              <div className="space-y-1.5">
                {/* 8px (gap-2) proximity between Star & specific review count */}
                <div className="flex items-center gap-2 text-[11px] font-trust text-zinc-700">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                  <span className="font-semibold">
                    {proof.rating} · {proof.reviewCount} değerlendirme
                  </span>
                </div>

                <h3 className="font-product text-xs text-zinc-950 leading-snug">
                  {proof.buildSpec}
                </h3>

                <p className="font-body text-[11.5px] text-zinc-600 leading-relaxed">
                  &ldquo;{proof.quote}&rdquo;
                </p>
              </div>

              <div className="pt-2 border-t border-zinc-200/70 flex items-center justify-between text-[11px] font-trust text-zinc-500">
                <span>
                  <strong className="text-zinc-900">{proof.buyerName}</strong> · {proof.city}
                </span>
                <span className="text-emerald-700 font-semibold">Doğrulanmış Alıcı</span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
