import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Plus, Search, ShieldCheck, Star, XCircle } from 'lucide-react';
import {
  CASES,
  CATEGORY_META,
  COOLERS,
  CPUS,
  GPUS,
  PSUS,
  RAMS,
  STORAGES,
} from '../data/catalog';
import {
  ComponentCategory,
  CpuComponent,
  MemoryPreference,
  MotherboardComponent,
  PcBuild,
  PcComponent,
} from '../types/pc';
import {
  checkCandidateCompatibility,
  matchesMemoryPreference,
} from '../utils/compatibility';
import { calculateEffectivePrice, getPartTrustMetrics } from '../utils/pricing';
import { PriceCouponBox } from './PriceCouponBox';
import { ProductModelText } from './ProductModelText';
import { ProductThumbnail } from './ProductThumbnail';

interface FullCatalogViewProps {
  build: PcBuild;
  memoryPreference: MemoryPreference;
  fetchedBasePrices: Record<string, number>;
  productLinks: Record<string, string>;
  liveMotherboards: MotherboardComponent[];
  onChangeMemoryPreference: (pref: MemoryPreference) => void;
  onSelectPart: (category: ComponentCategory, item: PcComponent) => void;
  onGoToWizard: () => void;
}

export function FullCatalogView({
  build,
  memoryPreference,
  fetchedBasePrices,
  productLinks,
  liveMotherboards,
  onChangeMemoryPreference,
  onSelectPart,
  onGoToWizard,
}: FullCatalogViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<ComponentCategory | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [onlyCompatible, setOnlyCompatible] = useState(false);
  const [onlyDiscounted, setOnlyDiscounted] = useState(false);
  const [onlyAiGaming, setOnlyAiGaming] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(60);
  const listScrollRef = useRef<HTMLDivElement | null>(null);

  const allComponents = useMemo<PcComponent[]>(
    () => [
      ...CPUS,
      ...liveMotherboards,
      ...RAMS,
      ...GPUS,
      ...STORAGES,
      ...PSUS,
      ...COOLERS,
      ...CASES,
    ],
    [liveMotherboards]
  );

  const categoryLabels = useMemo(() => {
    const map = new Map<ComponentCategory, string>();
    CATEGORY_META.forEach((c) => map.set(c.key, c.shortLabel));
    return map;
  }, []);

  const filtered = useMemo(() => {
    return allComponents.filter((item) =>
      selectedCategory === 'ALL' ? true : item.category === selectedCategory
    )
      .filter((item) => matchesMemoryPreference(item.category, item, memoryPreference))
      .filter((item) => {
        if (onlyAiGaming && !item.isAiGamingRecommended) return false;
        return true;
      })
      .map((item) => {
        const base = fetchedBasePrices[item.id] ?? item.price;
        const { finalPrice, isUnder10kDiscountedCpu } = calculateEffectivePrice(
          item.category,
          item,
          base,
          item.category === 'cpu' ? (item as CpuComponent).packageType : undefined
        );
        const isDiscountedRow =
          finalPrice > 0 && Boolean(item.isDiscounted || isUnder10kDiscountedCpu);
        return {
          item: { ...item, price: finalPrice },
          displayPrice: finalPrice,
          isDiscountedRow,
          compat: checkCandidateCompatibility(item.category, item, build),
        };
      })
      .filter(({ isDiscountedRow }) => (onlyDiscounted ? isDiscountedRow : true))
      .filter(({ displayPrice }) =>
        maxPrice !== null ? displayPrice > 0 && displayPrice <= maxPrice : true
      )
      .filter(({ item }) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          item.brand.toLowerCase().includes(q) ||
          item.model.toLowerCase().includes(q) ||
          item.specsSummary.toLowerCase().includes(q)
        );
      })
      .filter(({ compat }) => (onlyCompatible ? compat.compatible : true))
      .sort((a, b) => {
        if ((a.displayPrice > 0) !== (b.displayPrice > 0)) {
          return a.displayPrice > 0 ? -1 : 1;
        }
        return 0;
      });
  }, [
    allComponents,
    selectedCategory,
    memoryPreference,
    onlyAiGaming,
    fetchedBasePrices,
    build,
    onlyDiscounted,
    maxPrice,
    search,
    onlyCompatible,
  ]);

  useEffect(() => {
    const el = listScrollRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      const maxScroll = el.scrollHeight - el.clientHeight;
      if (maxScroll <= 0) {
        e.preventDefault();
        window.scrollBy({ top: e.deltaY, behavior: 'auto' });
        return;
      }

      const atTop = el.scrollTop <= 0;
      const atBottom = el.scrollTop >= maxScroll - 1;

      if ((e.deltaY < 0 && atTop) || (e.deltaY > 0 && atBottom)) {
        e.preventDefault();
        window.scrollBy({ top: e.deltaY, behavior: 'auto' });
        return;
      }

      if (e.deltaY < 0 && el.scrollTop + e.deltaY < 0) {
        e.preventDefault();
        const leftover = el.scrollTop + e.deltaY;
        el.scrollTop = 0;
        window.scrollBy({ top: leftover, behavior: 'auto' });
      } else if (e.deltaY > 0 && el.scrollTop + e.deltaY > maxScroll) {
        e.preventDefault();
        const remaining = maxScroll - el.scrollTop;
        const leftover = e.deltaY - remaining;
        el.scrollTop = maxScroll;
        if (leftover > 0) {
          window.scrollBy({ top: leftover, behavior: 'auto' });
        }
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [filtered.length, selectedCategory]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-zinc-950">
              DDR4 & DDR5 Tüm Ürün Listesi
            </h1>
            <p className="text-xs text-zinc-500 mt-0.5">
              Katalogdaki {allComponents.length} donanımı filtreleyin, mevcut sisteminizle uyumluluğunu görün ve doğrudan ekleyin.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToWizard}
            className="px-3.5 py-2 text-xs font-medium text-zinc-900 bg-zinc-100 hover:bg-zinc-200 rounded-lg whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Sihirbaza Dön
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('ALL');
              setVisibleLimit(60);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === 'ALL'
                ? 'bg-zinc-900 text-white'
                : 'bg-zinc-100 text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Tümü ({allComponents.length})
          </button>
          {CATEGORY_META.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setSelectedCategory(cat.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                selectedCategory === cat.key
                  ? 'bg-zinc-900 text-white'
                  : 'bg-zinc-100 text-zinc-600 hover:text-zinc-950'
              }`}
            >
              {cat.shortLabel}
            </button>
          ))}
        </div>

        <div className="p-2 bg-[#F4F6F9] border border-zinc-200/90 rounded-xl flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[240px] sm:min-w-[320px]">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Parça, marka veya soket ara..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-zinc-200 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 bg-white border border-zinc-200 rounded-lg h-9 shrink-0">
            {(['ALL', 'DDR4', 'DDR5'] as MemoryPreference[]).map((pref) => (
              <button
                key={pref}
                type="button"
                onClick={() => onChangeMemoryPreference(pref)}
                className={`px-2.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  memoryPreference === pref
                    ? 'bg-[#1D4ED8] text-white shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {pref === 'ALL' ? 'Tümü' : pref}
              </button>
            ))}
          </div>

          <div className="relative w-44 shrink-0">
            <input
              type="number"
              min={1000}
              step={500}
              placeholder="Maks. Fiyat (₺)"
              value={maxPrice ?? ''}
              onChange={(e) => {
                const v = e.target.value;
                if (!v) {
                  setMaxPrice(null);
                  return;
                }
                const parsed = parseInt(v, 10);
                if (!Number.isNaN(parsed)) setMaxPrice(parsed);
              }}
              className="w-full h-9 px-3 text-xs sm:text-sm font-mono-tabular bg-white border border-zinc-200 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 px-1">
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyCompatible}
                onChange={(e) => setOnlyCompatible(e.target.checked)}
                className="w-4 h-4 rounded border-zinc-300 accent-[#1D4ED8]"
              />
              <span>Uyumlular</span>
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DC2626] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyDiscounted}
                onChange={(e) => setOnlyDiscounted(e.target.checked)}
                className="w-4 h-4 rounded border-zinc-300 accent-[#DC2626]"
              />
              <span>İndirimli</span>
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyAiGaming}
                onChange={(e) => setOnlyAiGaming(e.target.checked)}
                className="w-4 h-4 rounded border-zinc-300 accent-[#1D4ED8]"
              />
              <span>Gaming / AI Önerisi</span>
            </label>
          </div>
        </div>
      </div>

      {/* Compact Tabular Product List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-xl py-10 text-center px-4">
          <p className="text-sm font-medium text-zinc-900">
            Filtrelere uyan donanım bulunamadı.
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            Arama terimini, DDR seçimini veya maksimum fiyat sınırını değiştirmeyi deneyin.
          </p>
        </div>
      ) : (
        <div
          ref={listScrollRef}
          className="bg-white border border-zinc-200 rounded-xl overflow-hidden max-h-[620px] xl:max-h-[660px] overflow-y-auto overscroll-auto"
        >
          <div className="hidden md:flex items-center gap-4 px-4 py-2 sticky top-0 z-10 bg-zinc-100/95 backdrop-blur-xs border-b border-zinc-200 text-[11.5px] font-semibold text-zinc-600">
            <div className="flex-1 min-w-0 pl-[108px] sm:pl-[124px]">Ürün Adı &amp; Değerlendirme</div>
            <div className="md:w-[340px] xl:w-[460px] shrink-0">Teknik Özellikler</div>
            <div className="w-28 shrink-0 text-center">İşlem</div>
            <div className="w-44 sm:w-48 shrink-0 text-right pr-1">Stok, Fiyat &amp; Kupon</div>
          </div>

          <div className="divide-y divide-zinc-200">
            {filtered.slice(0, visibleLimit).map(({ item, displayPrice, isDiscountedRow, compat }) => {
              const isSelected = build[item.category]?.id === item.id;
              const trust = getPartTrustMetrics(item);
              const hasTopBadges = isDiscountedRow || Boolean(item.isAiGamingRecommended);

              return (
                <div
                  key={item.id}
                  className={`px-4 py-2.5 flex flex-col md:flex-row md:items-center gap-3 md:gap-4 transition-colors ${
                    isSelected
                      ? 'bg-blue-50/45 ring-1 ring-inset ring-[#1D4ED8]'
                      : 'bg-white hover:bg-zinc-50/90'
                  }`}
                >
                  <div className="min-w-0 flex-1 flex items-center gap-3">
                    <ProductThumbnail
                      item={item}
                      size="2xl"
                      frameless
                    />
                    <div className="min-w-0 flex-1">
                    {hasTopBadges && (
                      <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 mb-0.5 leading-none">
                        {isDiscountedRow && (
                          <span className="animate-flash-badge text-[10.5px] font-extrabold tracking-wide text-[#DC2626] uppercase">
                            İNDİRİMLİ!
                          </span>
                        )}
                        {item.isAiGamingRecommended && (
                          <span className="text-[10.5px] font-extrabold tracking-wide text-[#1D4ED8] uppercase">
                            TAVSİYE EDİLEN · GAMİNG / AI
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5 leading-snug">
                      <span className="text-[11px] font-medium text-zinc-500">
                        {categoryLabels.get(item.category)} ·
                      </span>
                      <span className="text-[11.5px] font-tech uppercase tracking-wide text-zinc-500">
                        {item.brand}
                      </span>
                      <span
                        className={`text-zinc-950 ${
                          trust.isFlagshipSerif
                            ? 'font-premium-serif text-[14.5px]'
                            : 'font-product text-[13.5px]'
                        }`}
                      >
                        <ProductModelText
                          model={item.model}
                          packageOption={
                            item.category === 'cpu'
                              ? (item as CpuComponent).packageType
                              : undefined
                          }
                          isFlagshipSerif={trust.isFlagshipSerif}
                        />
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-trust leading-tight">
                      <span className="inline-flex items-center gap-1.5 text-zinc-700">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />
                        <span>
                          <strong>{trust.rating}</strong> · {trust.reviewCount} değerlendirme
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <ShieldCheck className="w-3 h-3 shrink-0" />
                        <span>Doğrulanmış Alıcı</span>
                      </span>
                    </div>

                    {!compat.compatible && compat.reasons.length > 0 && (
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#DC2626]">
                        <XCircle className="w-3 h-3 shrink-0" />
                        <span>{compat.reasons[0]}</span>
                      </p>
                    )}
                    </div>
                  </div>

                  <div className="md:w-[340px] xl:w-[460px] shrink-0 text-xs font-body text-zinc-700 leading-snug">
                    {item.specsSummary}
                  </div>

                  <div className="md:w-28 shrink-0 flex md:justify-center">
                    <button
                      type="button"
                      onClick={() => onSelectPart(item.category, item)}
                      className={`h-8 px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer ${
                        isSelected
                          ? 'bg-[#1D4ED8] text-white'
                          : compat.compatible
                            ? 'bg-zinc-900 text-white hover:bg-zinc-800'
                            : 'bg-white text-zinc-700 border border-zinc-300 hover:bg-zinc-100'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Seçili</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Ekle</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="self-end md:self-center shrink-0">
                    <PriceCouponBox
                      itemId={item.id}
                      brand={item.brand}
                      model={item.model}
                      basePrice={fetchedBasePrices[item.id] ?? item.price}
                      displayPrice={displayPrice}
                      stockState={trust.stockState}
                      stockCount={trust.stockCount}
                      isSelected={isSelected}
                      isDiscounted={isDiscountedRow}
                      knownLink={productLinks[item.id] || item.akakceUrl}
                      onCardClick={() => onSelectPart(item.category, item)}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {filtered.length > visibleLimit && (
            <div className="py-3 px-4 border-t border-zinc-200 bg-zinc-50/70 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + 60)}
                className="px-4 py-1.5 text-xs font-semibold text-zinc-900 bg-white border border-zinc-300 hover:border-zinc-500 rounded-lg cursor-pointer"
              >
                Daha Fazla Göster ({visibleLimit} / {filtered.length})
              </button>
              <button
                type="button"
                onClick={() => setVisibleLimit(filtered.length)}
                className="px-4 py-1.5 text-xs font-medium text-[#1D4ED8] bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
              >
                Tümünü Göster
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
