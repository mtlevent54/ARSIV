import { useState } from 'react';
import {
  Bell,
  Bookmark,
  Lock,
  RotateCcw,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { CATEGORY_META } from '../data/catalog';
import { EXTRA_CATEGORY_META, getExtraPromoDiscountRate } from '../data/peripheralsCatalog';
import {
  AnyCategory,
  BuildEvaluation,
  CpuComponent,
  ExtraCategory,
  ExtraSelections,
  PcBuild,
} from '../types/pc';
import { formatTry } from '../utils/format';
import {
  FREE_SHIPPING_THRESHOLD_TRY,
  getAnchoredOriginalPrice,
  getPartTrustMetrics,
} from '../utils/pricing';
import { ProductModelText } from './ProductModelText';

interface BuildSummaryPanelProps {
  build: PcBuild;
  extras?: ExtraSelections;
  evaluation: BuildEvaluation;
  targetBudget: number | null;
  onJumpToCategory?: (category: AnyCategory) => void;
  onSaveBuild: (name: string) => void;
  onResetBuild: () => void;
  onOpenExport: () => void;
  onOpenCheckout: () => void;
  onOpenRecovery: () => void;
}

export function BuildSummaryPanel({
  build,
  extras = {},
  evaluation,
  targetBudget,
  onJumpToCategory,
  onSaveBuild,
  onResetBuild,
  onOpenExport,
  onOpenCheckout,
  onOpenRecovery,
}: BuildSummaryPanelProps) {
  const [showSaveInput, setShowSaveInput] = useState(false);
  const [buildName, setBuildName] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const hasPcBuild = evaluation.selectedCount > 0;
  const selectedExtraEntries = EXTRA_CATEGORY_META.map((meta) => {
    const item = extras[meta.key as ExtraCategory];
    if (!item) return null;
    const rate = getExtraPromoDiscountRate(meta.key, hasPcBuild, extras);
    const effectivePrice = Math.round(item.price * (1 - rate));
    return { meta, item, effectivePrice, rate };
  }).filter(Boolean) as Array<{
    meta: (typeof EXTRA_CATEGORY_META)[number];
    item: NonNullable<ExtraSelections[ExtraCategory]>;
    effectivePrice: number;
    rate: number;
  }>;

  const extrasOriginalTotal = selectedExtraEntries.reduce((sum, e) => sum + e.item.price, 0);
  const extrasTotal = selectedExtraEntries.reduce((sum, e) => sum + e.effectivePrice, 0);
  const extrasSavings = extrasOriginalTotal - extrasTotal;
  const combinedTotalPrice = evaluation.totalPrice + extrasTotal;

  const budgetDiff = targetBudget !== null ? targetBudget - combinedTotalPrice : null;
  const budgetPercent =
    targetBudget !== null && targetBudget > 0
      ? Math.min(100, Math.round((combinedTotalPrice / targetBudget) * 100))
      : 0;

  // Free Shipping Threshold Progress (Build Grow Scale +15-22% AOV)
  const isFreeShipping = combinedTotalPrice >= FREE_SHIPPING_THRESHOLD_TRY;
  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_TRY - combinedTotalPrice
  );
  const shippingProgressPercent = Math.min(
    100,
    Math.round((combinedTotalPrice / FREE_SHIPPING_THRESHOLD_TRY) * 100)
  );

  // Price Anchoring across selected discounted parts
  const { anchoredListTotal, totalSavings } = CATEGORY_META.reduce(
    (acc, cat) => {
      const part = build[cat.key];
      if (!part || part.price <= 0) return acc;
      const isDisc = Boolean(part.isDiscounted || (cat.key === 'cpu' && part.price < 10000));
      const anchor = getAnchoredOriginalPrice(part.price, isDisc);
      if (anchor && anchor > part.price) {
        acc.anchoredListTotal += anchor;
        acc.totalSavings += anchor - part.price;
      } else {
        acc.anchoredListTotal += part.price;
      }
      return acc;
    },
    { anchoredListTotal: 0, totalSavings: 0 }
  );

  const combinedSavings = totalSavings + extrasSavings;
  const combinedAnchoredTotal = anchoredListTotal + extrasOriginalTotal;

  // Check if any selected component has genuine low stock urgency
  const lowStockSelected = CATEGORY_META.map((cat) => {
    const part = build[cat.key];
    if (!part) return null;
    const m = getPartTrustMetrics(part);
    return m.stockState === 'low-stock'
      ? { model: `${part.brand} ${part.model}`, count: m.stockCount }
      : null;
  }).filter(Boolean) as Array<{ model: string; count: number }>;

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = buildName.trim() || `Sistem (${evaluation.detectedMemoryType ?? 'Özel'})`;
    onSaveBuild(trimmed);
    setBuildName('');
    setShowSaveInput(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <aside
      id="build-summary-panel"
      aria-label="Sistem Özeti ve Uyumluluk"
      className="bg-white border border-zinc-200 rounded-xl"
    >
      {/* Header Strip Matching Left & Center Panels */}
      <div className="px-4 py-2 border-b border-zinc-200 bg-white rounded-t-xl flex items-center justify-between gap-2">
        <h2 className="font-h2 text-sm sm:text-base text-zinc-950">Sistem Özeti</h2>
        <span className="text-xs font-mono-tabular text-zinc-500">
          {evaluation.selectedCount} / 8 parça
          {evaluation.detectedMemoryType ? ` · ${evaluation.detectedMemoryType}` : ''}
        </span>
      </div>

      <div className="p-3.5 space-y-3">
        {/* Total Price + Anchoring */}
        <div className="pb-2.5 border-b border-zinc-200">
          <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-body text-zinc-500">Toplam Tutar</span>
          <div className="text-right">
            {combinedSavings > 0 && combinedTotalPrice > 0 && (
              <span className="block text-xs font-price-regular text-zinc-400 line-through">
                {formatTry(combinedAnchoredTotal)}
              </span>
            )}
            <span className="text-2xl font-price-regular tracking-tight text-zinc-950">
              {evaluation.selectedCount > 0 && combinedTotalPrice === 0
                ? 'Teklif Al'
                : formatTry(combinedTotalPrice)}
            </span>
          </div>
        </div>

        {combinedSavings > 0 && combinedTotalPrice > 0 && (
          <p className="mt-1 text-[11px] font-price-discount text-[#DC2626] text-right">
            İndirimli parça avantajı: {formatTry(combinedSavings)} tasarruf
          </p>
        )}

        {/* Free Shipping Progress Bar (AOV +15-22%) */}
        <div className="mt-3 p-2.5 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-1.5">
          <div className="flex items-center justify-between gap-1.5 text-[11px] font-trust">
            <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-800">
              <Truck className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
              {combinedTotalPrice === 0 ? (
                <span>₺25.000 üzeri ücretsiz sigortalı kargo</span>
              ) : isFreeShipping ? (
                <span className="text-emerald-700">
                  Ücretsiz Sigortalı Kargo Kazanıldı ✓
                </span>
              ) : (
                <span>
                  Ücretsiz kargo için{' '}
                  <strong className="text-[#1D4ED8]">
                    {formatTry(remainingForFreeShipping)}
                  </strong>{' '}
                  ekle
                </span>
              )}
            </span>
          </div>
          <div className="w-full h-1.5 bg-zinc-200 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                isFreeShipping ? 'bg-emerald-600' : 'bg-[#1D4ED8]'
              }`}
              style={{ width: `${shippingProgressPercent}%` }}
            />
          </div>
        </div>

        {/* Budget Meter */}
        {targetBudget !== null && (
          <div className="mt-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-zinc-500">
                Hedef:{' '}
                <span className="font-mono-tabular text-zinc-800">{formatTry(targetBudget)}</span>
              </span>
              {budgetDiff !== null && budgetDiff >= 0 ? (
                <span className="font-mono-tabular font-medium text-[#15803D]">
                  Kalan: {formatTry(budgetDiff)}
                </span>
              ) : (
                <span className="font-mono-tabular font-medium text-[#DC2626]">
                  Aşım: {formatTry(Math.abs(budgetDiff ?? 0))}
                </span>
              )}
            </div>
            <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${
                  budgetDiff !== null && budgetDiff < 0 ? 'bg-[#DC2626]' : 'bg-[#1D4ED8]'
                }`}
                style={{ width: `${budgetPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Compact Itemized Parts List */}
      <div className="space-y-2">
        <h3 className="text-xs font-tech text-zinc-500 uppercase tracking-wide">
          Seçili Bileşenler
        </h3>
        <ul className="space-y-1">
          {CATEGORY_META.map((cat) => {
            const item = build[cat.key];
            const qty =
              cat.key === 'ram' && item ? Math.max(1, (item as { quantity?: number }).quantity ?? 1) : 1;
            return (
              <li key={cat.key}>
                <button
                  type="button"
                  onClick={() => onJumpToCategory?.(cat.key)}
                  className="w-full flex items-baseline justify-between gap-2 text-xs py-0.5 hover:bg-zinc-50 rounded px-1 -mx-1 transition-colors text-left cursor-pointer"
                >
                  <span className="text-zinc-500 shrink-0">{cat.shortLabel}</span>
                  <span className="truncate flex-1 text-right font-medium text-zinc-900">
                    {item ? (
                      <>
                        {qty > 1 ? `${qty}× ` : ''}
                        {item.brand}{' '}
                        <ProductModelText
                          model={item.model}
                          packageOption={
                            cat.key === 'cpu'
                              ? (item as CpuComponent).packageType
                              : undefined
                          }
                          smallClassName="text-[10.5px] font-normal text-zinc-500"
                        />
                      </>
                    ) : (
                      '—'
                    )}
                  </span>
                  <span className="font-price-regular text-zinc-700 shrink-0 w-20 text-right">
                    {item ? (item.price > 0 ? formatTry(item.price) : 'Teklif Al') : '—'}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {selectedExtraEntries.length > 0 && (
          <div className="pt-2 border-t border-zinc-100 space-y-1">
            <h4 className="text-[10.5px] font-tech text-zinc-500 uppercase tracking-wide">
              Ekipman &amp; Ekstralar
            </h4>
            <ul className="space-y-0.5 max-h-28 overflow-y-auto pr-0.5">
              {selectedExtraEntries.map(({ meta, item, effectivePrice, rate }) => (
                <li key={meta.key}>
                  <button
                    type="button"
                    onClick={() => onJumpToCategory?.(meta.key)}
                    className="w-full flex items-baseline justify-between gap-2 text-xs py-1 hover:bg-zinc-50 rounded px-1 -mx-1 transition-colors text-left cursor-pointer"
                  >
                    <span className="text-zinc-500 shrink-0 truncate max-w-[92px]">
                      {meta.shortLabel}
                    </span>
                    <span className="truncate flex-1 text-right font-medium text-zinc-900">
                      {item.brand} {item.model}
                    </span>
                    <span className="font-price-regular text-zinc-700 shrink-0 w-20 text-right">
                      {rate > 0 && effectivePrice > 0 && (
                        <span className="text-[9.5px] text-[#DC2626] font-bold mr-1">
                          -%{Math.round(rate * 100)}
                        </span>
                      )}
                      {effectivePrice > 0 ? formatTry(effectivePrice) : 'Teklif Al'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Near-CTA Trust Signals + Scarcity + Primary Checkout Action */}
      <div className="pt-3 border-t border-zinc-200 space-y-2.5 no-print">
        {lowStockSelected.length > 0 && (
          <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-trust text-amber-900">
            <strong>Kritik Stok:</strong> {lowStockSelected[0].model} için depoda{' '}
            <strong>sadece {lowStockSelected[0].count} adet kaldı</strong>.
          </div>
        )}

        {/* Trust Badges Positioned Directly Above Checkout CTA */}
        <div className="p-2 rounded-xl bg-zinc-50 border border-zinc-200 space-y-1 text-[11px] font-trust text-zinc-700">
          <div className="flex items-center gap-1.5 font-semibold text-zinc-900">
            <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>256-Bit SSL · Misafir Hızlı Ödeme</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
            <span>60 Gün Koşulsuz İade · 24s Test Garantisi</span>
          </div>
          <p className="text-[10px] text-zinc-500">
            Apple Pay · Google Pay · BNPL 6 Taksit · Visa · Troy
          </p>
        </div>

        <button
          type="button"
          disabled={evaluation.selectedCount === 0}
          onClick={onOpenCheckout}
          className="w-full h-10 px-4 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 disabled:bg-zinc-200 disabled:text-zinc-400 disabled:shadow-none disabled:cursor-not-allowed text-white font-cta text-xs sm:text-sm shadow-sm shadow-blue-600/20 hover:shadow-md hover:shadow-blue-600/25 active:scale-[0.985] transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4 shrink-0" />
          <span>Sistemi Satın Al · Hızlı Ödeme</span>
        </button>

        {evaluation.selectedCount > 0 && (
          <button
            type="button"
            onClick={onOpenRecovery}
            className="w-full h-9 px-3 rounded-lg border border-zinc-200 hover:border-[#1D4ED8] text-xs font-trust text-zinc-700 hover:text-[#1D4ED8] active:scale-[0.985] transition-all duration-150 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5 shrink-0" />
            <span>Fiyat Düşünce &amp; Stokta Bildir</span>
          </button>
        )}

        {showSaveInput ? (
          <form onSubmit={handleSaveSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={buildName}
              onChange={(e) => setBuildName(e.target.value)}
              placeholder="Sistem adı"
              autoFocus
              className="flex-1 h-9 px-3 text-xs bg-zinc-50 border border-zinc-300 rounded-lg focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
            />
            <button
              type="submit"
              className="h-9 px-3 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.98] rounded-lg transition-all whitespace-nowrap cursor-pointer"
            >
              Kaydet
            </button>
            <button
              type="button"
              onClick={() => setShowSaveInput(false)}
              className="h-9 px-2 text-xs text-zinc-600 hover:text-zinc-900 cursor-pointer"
            >
              İptal
            </button>
          </form>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={evaluation.selectedCount === 0}
              onClick={() => setShowSaveInput(true)}
              className="h-9 px-3 text-xs font-medium text-zinc-900 bg-zinc-100 hover:bg-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Kaydet</span>
            </button>

            <button
              type="button"
              disabled={evaluation.selectedCount === 0}
              onClick={onOpenExport}
              className="h-9 px-3 text-xs font-medium text-white bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Dışa Aktar</span>
            </button>
          </div>
        )}

        {savedNotice && (
          <p className="text-xs font-medium text-[#15803D] text-center">
            Sistem kayıtlı listeye eklendi.
          </p>
        )}

        {evaluation.selectedCount > 0 && (
          <button
            type="button"
            onClick={onResetBuild}
            className="w-full h-8 text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Seçimleri Sıfırla</span>
          </button>
        )}
      </div>
      </div>
    </aside>
  );
}
