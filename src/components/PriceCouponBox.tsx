import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { formatTry } from '../utils/format';
import { getAnchoredOriginalPrice } from '../utils/pricing';

interface PriceCouponBoxProps {
  itemId: string;
  brand: string;
  model: string;
  basePrice: number;
  displayPrice: number;
  stockState?: 'in-stock' | 'low-stock' | 'out-of-stock';
  stockCount?: number;
  isSelected?: boolean;
  isDiscounted?: boolean;
  knownLink?: string;
  quantity?: number;
  onCardClick?: () => void;
}

export function PriceCouponBox({
  itemId,
  brand,
  model,
  basePrice,
  displayPrice,
  stockState = 'in-stock',
  stockCount = 10,
  isSelected = false,
  isDiscounted = false,
  knownLink,
  quantity = 1,
  onCardClick,
}: PriceCouponBoxProps) {
  const [coupon, setCoupon] = useState('');
  const [revealedLink, setRevealedLink] = useState<string | null>(null);
  const [sikkeOriginalPrice, setSikkeOriginalPrice] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loadingLink, setLoadingLink] = useState(false);

  const anchoredOriginal = getAnchoredOriginalPrice(displayPrice, isDiscounted);

  const openExternalAnchor = (url: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const code = coupon.trim().toLowerCase();
    if (!code) {
      setErrorMsg('Kupon kodu girin');
      setRevealedLink(null);
      setSikkeOriginalPrice(null);
      return;
    }

    if (code === 'look') {
      setErrorMsg(null);
      setSikkeOriginalPrice(null);
      let targetUrl =
        knownLink ||
        `https://www.akakce.com/arama/?q=${encodeURIComponent(`${brand} ${model}`)}`;

      if (!knownLink) {
        setLoadingLink(true);
        try {
          const res = await fetch(
            `/api/price-lookup?id=${encodeURIComponent(itemId)}&q=${encodeURIComponent(`${brand} ${model}`)}&fallback=${basePrice}`
          );
          if (res.ok) {
            const data = (await res.json()) as { link?: string };
            if (data.link) targetUrl = data.link;
          }
        } catch {
          // keep fallback url
        } finally {
          setLoadingLink(false);
        }
      }

      setRevealedLink(targetUrl);
      openExternalAnchor(targetUrl);
      return;
    }

    if (code === 'sikke') {
      setErrorMsg(null);
      const qtyMultiplier = Math.max(1, quantity);
      let resolvedOriginal = Math.round(basePrice);
      let targetUrl =
        knownLink ||
        `https://www.akakce.com/arama/?q=${encodeURIComponent(`${brand} ${model}`)}`;

      setSikkeOriginalPrice(resolvedOriginal);
      setRevealedLink(targetUrl);
      setLoadingLink(true);
      try {
        const res = await fetch(
          `/api/price-lookup?id=${encodeURIComponent(itemId)}&q=${encodeURIComponent(`${brand} ${model}`)}&fallback=${Math.round(basePrice / qtyMultiplier)}&live=1`
        );
        if (res.ok) {
          const data = (await res.json()) as { basePrice?: number; link?: string };
          if (typeof data.basePrice === 'number' && data.basePrice > 0) {
            resolvedOriginal = Math.round(data.basePrice * qtyMultiplier);
            setSikkeOriginalPrice(resolvedOriginal);
          }
          if (data.link) {
            targetUrl = data.link;
            setRevealedLink(targetUrl);
          }
        }
      } catch {
        // keep basePrice fallback
      } finally {
        setLoadingLink(false);
      }
      return;
    }

    setRevealedLink(null);
    setSikkeOriginalPrice(null);
    setErrorMsg('Geçersiz kupon');
  };

  return (
    <div
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('form, a, input, button')) return;
        onCardClick?.();
      }}
      onDoubleClick={(e) => {
        if ((e.target as HTMLElement).closest('form, a, input, button')) {
          e.stopPropagation();
        }
      }}
      className={`shrink-0 w-44 sm:w-48 border rounded-lg overflow-hidden flex flex-col divide-y divide-zinc-200 transition-colors ${
        isSelected
          ? 'border-[#1D4ED8] bg-blue-50/35'
          : 'border-zinc-200 bg-[#F8FAFC] hover:border-zinc-300'
      }`}
    >
      {/* 1. Üst Bölme: Sol STOK sütunu | Dikey Çizgi | Sağ Fiyat sütunu */}
      <div className="flex items-stretch divide-x divide-zinc-200">
        {(() => {
          const isOutOfStock =
            stockState === 'out-of-stock' || stockCount <= 0 || displayPrice <= 0;
          const isLowCritical = isOutOfStock || stockCount <= 3;
          return (
            <div
              className={`w-[68px] shrink-0 px-1 py-1.5 flex flex-col justify-center items-center text-center ${
                isLowCritical
                  ? 'bg-red-50/75'
                  : 'bg-gradient-to-b from-emerald-50/70 to-green-100/50'
              }`}
            >
              <span
                className={`text-[9px] font-trust font-bold tracking-wider uppercase leading-none mb-0.5 ${
                  isLowCritical
                    ? 'text-[#DC2626] animate-flash-badge'
                    : 'bg-gradient-to-r from-[#4ADE80] via-[#16A34A] to-[#14532D] bg-clip-text text-transparent'
                }`}
              >
                STOK
              </span>
              <span
                className={`font-bold leading-tight ${
                  isOutOfStock ? 'text-[10px]' : 'text-[11px] whitespace-nowrap'
                } ${
                  isLowCritical
                    ? 'text-[#DC2626] animate-flash-badge'
                    : 'bg-gradient-to-r from-[#4ADE80] via-[#16A34A] to-[#14532D] bg-clip-text text-transparent'
                }`}
              >
                {isOutOfStock ? 'Stok Tükendi' : `${stockCount} Adet`}
              </span>
            </div>
          );
        })()}

        <div className="flex-1 min-w-0 px-2.5 py-1.5 flex flex-col justify-center items-end">
          {sikkeOriginalPrice !== null ? (
            <>
              <span className="text-[9px] font-trust font-bold tracking-wider text-emerald-700 uppercase leading-none mb-0.5">
                Senkronizasyon
              </span>
              {sikkeOriginalPrice > 0 && displayPrice > 0 && sikkeOriginalPrice !== displayPrice && (
                <span className="text-[10px] font-price-regular text-zinc-400 line-through leading-none mb-0.5">
                  {formatTry(displayPrice)}
                </span>
              )}
              <span className="text-sm sm:text-[15px] font-price-discount text-emerald-700 text-right leading-tight whitespace-nowrap">
                {sikkeOriginalPrice > 0 ? formatTry(sikkeOriginalPrice) : 'Teklif Al'}
              </span>
            </>
          ) : stockState === 'out-of-stock' || stockCount <= 0 || displayPrice <= 0 ? (
            <span className="text-sm sm:text-[15px] font-price-discount text-[#DC2626] text-right leading-tight whitespace-nowrap">
              Teklif Al
            </span>
          ) : (
            <>
              {anchoredOriginal !== null && (
                <span className="text-[10px] font-price-regular text-zinc-400 line-through leading-none mb-0.5">
                  {formatTry(anchoredOriginal)}
                </span>
              )}
              <span
                className={`text-sm sm:text-[15px] text-right leading-tight whitespace-nowrap ${
                  isDiscounted
                    ? 'font-price-discount text-[#DC2626]'
                    : 'font-price-regular text-zinc-950'
                }`}
              >
                {formatTry(displayPrice)}
              </span>
              {quantity > 1 && (
                <span className="text-[9.5px] font-mono-tabular font-semibold text-[#1D4ED8] leading-none mt-0.5">
                  {quantity} Adet Toplam
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* 2. Orta Bölme: İNDİRİM KUPONU Başlığı */}
      <div className="px-2 py-0.5 bg-zinc-100/90 text-center">
        <span className="text-[9.5px] font-trust font-semibold tracking-wider text-zinc-600 uppercase">
          İNDİRİM KUPONU
        </span>
      </div>

      {/* 3. Alt Bölme: Kupon Kodu Girişi + Küçük OK Butonu */}
      <div className="px-1.5 py-1 bg-white">
        <form
          onSubmit={handleSubmit}
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-1"
        >
          <input
            type="text"
            value={coupon}
            onChange={(e) => {
              setCoupon(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Kupon kodu"
            aria-label={`${brand} ${model} indirim kuponu`}
            className="w-full min-w-0 h-7 px-2 text-xs bg-zinc-50 border border-zinc-200 rounded text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loadingLink}
            className="h-7 px-2 text-[11px] font-bold bg-zinc-900 text-white rounded hover:bg-[#1D4ED8] disabled:opacity-50 transition-colors shrink-0 cursor-pointer"
          >
            {loadingLink ? '...' : 'OK'}
          </button>
        </form>

        {errorMsg && (
          <p className="mt-1 text-[10px] font-medium text-[#DC2626]">{errorMsg}</p>
        )}

        {sikkeOriginalPrice !== null && (
          <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5 leading-tight">
            <span>
              Çarpımsız:{' '}
              {sikkeOriginalPrice > 0 ? formatTry(sikkeOriginalPrice) : 'Teklif Al'}
            </span>
            {revealedLink && (
              <a
                href={revealedLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                title="Ürünü İncele"
                className="text-[#1D4ED8] hover:underline shrink-0"
              >
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}

        {sikkeOriginalPrice === null && revealedLink && (
          <a
            href={revealedLink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="mt-1.5 flex items-center gap-1 text-[10px] font-medium text-[#1D4ED8] hover:underline break-all leading-tight"
          >
            <ExternalLink className="w-3 h-3 shrink-0" />
            <span className="truncate">{revealedLink}</span>
          </a>
        )}
      </div>
    </div>
  );
}
