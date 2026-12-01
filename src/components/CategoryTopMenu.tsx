import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Trash2, XCircle } from 'lucide-react';
import { CATEGORY_META } from '../data/catalog';
import {
  EXTRA_CATEGORY_META,
  getExtraPromoDiscountRate,
  isExtraCategory,
} from '../data/peripheralsCatalog';
import { AnyCategory, ExtraSelections, PcBuild } from '../types/pc';
import { checkCandidateCompatibility } from '../utils/compatibility';
import { formatTry } from '../utils/format';
import { CategoryLogo } from './CategoryLogo';

interface CategoryTopMenuProps {
  build: PcBuild;
  extras: ExtraSelections;
  hasPcBuild: boolean;
  activeCategory: AnyCategory | null;
  activeView: 'wizard' | 'catalog' | 'saved';
  savedBuildsCount: number;
  onSelectCategory: (category: AnyCategory) => void;
  onRemoveCorePart: (category: keyof PcBuild) => void;
  onRemoveExtraPart: (category: keyof ExtraSelections) => void;
  onSelectView: (view: 'wizard' | 'catalog' | 'saved') => void;
  onOpenRabai: () => void;
}

export function CategoryTopMenu({
  build,
  extras,
  hasPcBuild,
  activeCategory,
  activeView,
  savedBuildsCount,
  onSelectCategory,
  onRemoveCorePart,
  onRemoveExtraPart,
  onSelectView,
  onOpenRabai,
}: CategoryTopMenuProps) {
  const headerRef = useRef<HTMLElement | null>(null);
  const menuWheelRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [scrollMetrics, setScrollMetrics] = useState({
    thumbWidthPct: 50,
    thumbLeftPct: 0,
    canScroll: true,
    isDragging: false,
  });

  const updateScrollMetrics = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 1) {
      setScrollMetrics((prev) => ({
        ...prev,
        thumbWidthPct: 100,
        thumbLeftPct: 0,
        canScroll: false,
      }));
      return;
    }
    const widthPct = Math.max(14, Math.min(92, (el.clientWidth / el.scrollWidth) * 100));
    const leftPct = (el.scrollLeft / maxScroll) * (100 - widthPct);
    setScrollMetrics((prev) => ({
      ...prev,
      thumbWidthPct: widthPct,
      thumbLeftPct: leftPct,
      canScroll: true,
    }));
  }, []);

  useEffect(() => {
    const headerEl = headerRef.current;
    const listEl = scrollRef.current;
    if (!headerEl) return;

    const updateAll = () => {
      document.documentElement.style.setProperty(
        '--top-menu-height',
        `${Math.ceil(headerEl.getBoundingClientRect().height)}px`
      );
      updateScrollMetrics();
    };

    updateAll();
    const ro = new ResizeObserver(updateAll);
    ro.observe(headerEl);
    if (listEl) ro.observe(listEl);
    window.addEventListener('resize', updateAll);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateAll);
    };
  }, [updateScrollMetrics]);

  // Horizontal mouse-wheel scroll whenever cursor hovers over the top category menu strip
  useEffect(() => {
    const menuEl = menuWheelRef.current;
    const listEl = scrollRef.current;
    if (!menuEl || !listEl) return;

    const handleWheel = (e: WheelEvent) => {
      const maxScroll = listEl.scrollWidth - listEl.clientWidth;
      if (maxScroll <= 0) return;

      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (delta === 0) return;

      e.preventDefault();
      listEl.scrollLeft = Math.max(0, Math.min(maxScroll, listEl.scrollLeft + delta));
    };

    menuEl.addEventListener('wheel', handleWheel, { passive: false });
    return () => menuEl.removeEventListener('wheel', handleWheel);
  }, []);

  const scrollHorizontal = (dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.55));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  const handleTrackMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    const track = trackRef.current;
    if (!el || !track || !scrollMetrics.canScroll) return;

    if ((e.target as HTMLElement).dataset.scrollThumb === 'true') return;

    const rect = track.getBoundingClientRect();
    const clickRatio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const maxScroll = el.scrollWidth - el.clientWidth;
    const thumbHalfRatio = scrollMetrics.thumbWidthPct / 200;
    const adjustedRatio = Math.max(
      0,
      Math.min(1, (clickRatio - thumbHalfRatio) / Math.max(0.01, 1 - thumbHalfRatio * 2))
    );
    el.scrollTo({ left: adjustedRatio * maxScroll, behavior: 'smooth' });
  };

  const handleThumbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const el = scrollRef.current;
    const track = trackRef.current;
    if (!el || !track) return;

    const startX = e.clientX;
    const startScrollLeft = el.scrollLeft;
    const trackWidth = track.getBoundingClientRect().width;
    const maxScroll = el.scrollWidth - el.clientWidth;
    const movableTrackPx = trackWidth * (1 - scrollMetrics.thumbWidthPct / 100);

    setScrollMetrics((prev) => ({ ...prev, isDragging: true }));

    const handleMove = (moveEvent: PointerEvent) => {
      if (movableTrackPx <= 0 || maxScroll <= 0) return;
      const deltaX = moveEvent.clientX - startX;
      const scrollDelta = (deltaX / movableTrackPx) * maxScroll;
      el.scrollLeft = Math.max(0, Math.min(maxScroll, startScrollLeft + scrollDelta));
    };

    const handleUp = () => {
      setScrollMetrics((prev) => ({ ...prev, isDragging: false }));
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const allItems: Array<{
    key: AnyCategory;
    shortLabel: string;
    promoKind?: 'gaming-gear-50' | 'furniture-20' | 'accessories-20';
  }> = [
    ...CATEGORY_META.map((c) => ({ key: c.key as AnyCategory, shortLabel: c.shortLabel })),
    ...EXTRA_CATEGORY_META.map((c) => ({
      key: c.key as AnyCategory,
      shortLabel: c.shortLabel,
      promoKind: c.promoKind,
    })),
  ];

  return (
    <header
      ref={headerRef}
      className="no-print sticky top-0 z-50 w-full bg-white/95 backdrop-blur border-b border-zinc-200 shadow-xs"
    >
      <div className="w-full px-2 sm:px-4 pt-1 pb-1.5 space-y-1">
        {/* Top Title & Action Bar Above Scrollbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-1 border-b border-zinc-100">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
            <button
              type="button"
              onClick={() => onSelectView('wizard')}
              className="text-left cursor-pointer"
            >
              <h1 className="font-h1 text-base sm:text-lg tracking-tight text-zinc-950 [text-wrap:balance]">
                En İyi PC Toplama Sihirbazı
              </h1>
            </button>
            <p className="hidden xl:inline font-body text-[11.5px] text-zinc-500 truncate">
              DDR4 ve DDR5 parçaları filtreleyin; soket, bellek, kasa ölçüsü ve güç uyumluluğu otomatik denetlensin.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onSelectView('catalog')}
              className={`px-2.5 py-1 text-xs font-product rounded-lg border active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
                activeView === 'catalog'
                  ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                  : 'text-zinc-700 hover:text-zinc-950 bg-white border-zinc-200 hover:border-zinc-300'
              }`}
            >
              Tüm Parça Listesi
            </button>
            <button
              type="button"
              onClick={() => onSelectView('saved')}
              className={`px-2.5 py-1 text-xs font-product rounded-lg border active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
                activeView === 'saved'
                  ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                  : 'text-zinc-700 hover:text-zinc-950 bg-white border-zinc-200 hover:border-zinc-300'
              }`}
            >
              Kayıtlı Sistemler{savedBuildsCount > 0 ? ` (${savedBuildsCount})` : ''}
            </button>
            <button
              type="button"
              onClick={onOpenRabai}
              className="px-3 py-1 text-xs font-cta text-white bg-[#1D4ED8] hover:bg-blue-700 rounded-lg shadow-xs shadow-blue-600/20 hover:shadow-sm active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
            >
              En İyi FPS İçin Yapay Zeka İle Konuş · RABAI
            </button>
          </div>
        </div>

        {/* Scrollable Category Strip + Top Full-Width Oval Scrollbar Track */}
        <div ref={menuWheelRef} className="space-y-1.5">
          <div
            ref={trackRef}
            onMouseDown={handleTrackMouseDown}
            role="scrollbar"
            aria-controls="top-category-tablist"
            aria-orientation="horizontal"
            aria-valuenow={Math.round(scrollMetrics.thumbLeftPct)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="relative w-full h-3.5 rounded-full bg-slate-200/90 border border-slate-300/60 cursor-pointer select-none overflow-hidden"
          >
            <div
              data-scroll-thumb="true"
              onPointerDown={handleThumbPointerDown}
              style={{
                width: `${scrollMetrics.thumbWidthPct}%`,
                left: `${scrollMetrics.thumbLeftPct}%`,
              }}
              className={`absolute top-0.5 bottom-0.5 rounded-full transition-colors cursor-grab active:cursor-grabbing ${
                scrollMetrics.isDragging
                  ? 'bg-[#1D4ED8]'
                  : 'bg-slate-400 hover:bg-[#1D4ED8]'
              }`}
            />
          </div>

          {/* Category Strip with Left & Right Menu Navigation Arrows */}
          <div className="w-full flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollHorizontal(-1)}
            aria-label="Kategorileri sola kaydır"
            className="hidden sm:flex w-6 h-14 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 hover:border-zinc-300 text-zinc-600 hover:text-zinc-950 active:scale-95 transition-all cursor-pointer outline-none"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            id="top-category-tablist"
            ref={scrollRef}
            onScroll={updateScrollMetrics}
            role="tablist"
            aria-label="PC Parça ve Ekipman Kategorileri"
            className="flex-1 min-w-0 flex items-stretch gap-1.5 overflow-x-auto no-native-scrollbar"
          >
            {allItems.map((cat, idx) => {
              const isExtra = isExtraCategory(cat.key);
              const selected = isExtra
                ? extras[cat.key as keyof ExtraSelections]
                : build[cat.key as keyof PcBuild];
              const isActive = activeCategory === cat.key;
              const compat =
                !isExtra && selected
                  ? checkCandidateCompatibility(
                      cat.key as keyof PcBuild,
                      build[cat.key as keyof PcBuild]!,
                      build
                    )
                  : null;

              const displaySelectedPrice = selected
                ? isExtra
                  ? Math.round(
                      selected.price *
                        (1 -
                          getExtraPromoDiscountRate(
                            cat.key as keyof ExtraSelections,
                            hasPcBuild,
                            extras
                          ))
                    )
                  : selected.price
                : 0;

              return (
                <div
                  key={cat.key}
                  onClick={() => onSelectCategory(cat.key)}
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={0}
                  title={cat.shortLabel}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectCategory(cat.key);
                    }
                  }}
                  className={`relative shrink-0 w-[118px] sm:w-[124px] lg:w-[calc((100%-66px)/12)] px-1.5 py-1.5 rounded-xl border text-center cursor-pointer transition-all duration-150 flex flex-col items-center gap-1 min-h-[92px] outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/60 active:scale-[0.985] ${
                    isActive
                      ? 'border-[#1D4ED8] bg-gradient-to-b from-[#2563EB] to-[#1D4ED8] text-white shadow-sm shadow-blue-600/20'
                      : selected
                        ? compat && !compat.compatible
                          ? 'border-red-300 bg-red-50/60 text-zinc-900 hover:border-red-400'
                          : 'border-emerald-300 bg-emerald-50/45 text-zinc-900 hover:border-emerald-400'
                        : 'border-zinc-200 bg-zinc-50/75 text-zinc-800 hover:bg-white hover:border-zinc-400 hover:shadow-xs'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1.5 text-[9px] font-mono-tabular font-semibold leading-none ${
                      isActive ? 'text-blue-200' : 'text-zinc-400'
                    }`}
                  >
                    {idx + 1}
                  </span>

                  {selected && (
                    <div className="absolute top-1 right-1 flex items-center gap-0.5">
                      {compat && !compat.compatible ? (
                        <XCircle
                          className={`w-3 h-3 ${isActive ? 'text-red-200' : 'text-[#DC2626]'}`}
                        />
                      ) : (
                        <Check
                          className={`w-3 h-3 ${isActive ? 'text-emerald-200' : 'text-[#16A34A]'}`}
                          strokeWidth={2.5}
                        />
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isExtra) {
                            onRemoveExtraPart(cat.key as keyof ExtraSelections);
                          } else {
                            onRemoveCorePart(cat.key as keyof PcBuild);
                          }
                        }}
                        aria-label={`${cat.shortLabel} kaldır`}
                        className={`p-0.5 rounded transition-colors cursor-pointer ${
                          isActive
                            ? 'text-blue-100 hover:text-white'
                            : 'text-zinc-400 hover:text-[#DC2626]'
                        }`}
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  )}

                  {/* Aligned Icon Slot */}
                  <div
                    className={`w-6 h-6 rounded-md flex items-center justify-center transition-transform duration-150 shrink-0 ${
                      isActive
                        ? 'bg-white shadow-xs scale-105'
                        : 'bg-white border border-zinc-200/80 shadow-[0_1px_1px_rgba(0,0,0,0.03)]'
                    }`}
                  >
                    <CategoryLogo category={cat.key} className="w-4.5 h-4.5" />
                  </div>

                  {/* Aligned Category Title Slot (Poppins 600 matching product & section typography) */}
                  <div className="h-[24px] flex items-center justify-center w-full px-0.5">
                    <span
                      className={`text-[10px] font-product leading-[1.15] text-center line-clamp-2 ${
                        isActive ? 'text-white' : 'text-zinc-900'
                      }`}
                    >
                      {cat.shortLabel}
                    </span>
                  </div>

                  {/* Bottom Status / Promo Slot */}
                  <div className="mt-auto w-full flex flex-col items-center justify-end">
                    {selected ? (
                      <div className="w-full flex flex-col items-center leading-none">
                        <span
                          title={`${selected.brand} ${selected.model}`}
                          className={`max-w-full text-[8.5px] font-body truncate ${
                            isActive ? 'text-blue-100' : 'text-zinc-600'
                          }`}
                        >
                          {!isExtra &&
                          cat.key === 'ram' &&
                          ((selected as { quantity?: number }).quantity ?? 1) > 1
                            ? `${(selected as { quantity?: number }).quantity}× ${selected.model}`
                            : selected.model}
                        </span>
                        <span
                          className={`text-[9.5px] font-price-regular mt-0.5 ${
                            isActive ? 'text-white' : 'text-zinc-900'
                          }`}
                        >
                          {displaySelectedPrice > 0 ? formatTry(displaySelectedPrice) : 'Teklif Al'}
                        </span>
                      </div>
                    ) : cat.promoKind === 'gaming-gear-50' ? (
                      <div className="w-full flex flex-col items-center gap-0.5 leading-tight">
                        <span
                          className={`text-[8.5px] font-body ${
                            isActive ? 'text-blue-100' : 'text-zinc-600'
                          }`}
                        >
                          Bilgisayarını Topla
                        </span>
                        <span
                          className={`inline-flex items-center justify-center gap-1 px-1.5 py-0.5 rounded-full text-[8.5px] leading-none ${
                            isActive
                              ? 'bg-white text-zinc-900 shadow-xs'
                              : 'bg-red-50 border border-red-200/90 text-zinc-900'
                          }`}
                        >
                          <span className="font-price-discount text-[10.5px] text-[#DC2626] animate-flash-badge">
                            %50
                          </span>
                          <span className="font-product">İndirimi Al !</span>
                        </span>
                      </div>
                    ) : cat.promoKind === 'furniture-20' ? (
                      <div className="w-full flex flex-col items-center gap-0.5 leading-[1.12]">
                        <span
                          className={`text-[8px] font-body ${
                            isActive ? 'text-blue-100' : 'text-zinc-600'
                          }`}
                        >
                          Bilgisayarını Topla · Gaming Gear Seç
                        </span>
                        <span
                          className={`inline-flex items-center justify-center gap-1 px-1.5 py-0.5 rounded-full text-[8.5px] leading-none ${
                            isActive
                              ? 'bg-white text-zinc-900 shadow-xs'
                              : 'bg-red-50 border border-red-200/90 text-zinc-900'
                          }`}
                        >
                          <span className="font-price-discount text-[10px] text-[#DC2626] animate-flash-badge">
                            %20
                          </span>
                          <span className="font-product">İndirimi Al !</span>
                        </span>
                      </div>
                    ) : cat.promoKind === 'accessories-20' ? (
                      <div className="w-full flex flex-col items-center gap-0.5 leading-[1.1]">
                        <span
                          className={`text-[8px] font-body ${
                            isActive ? 'text-blue-100' : 'text-zinc-600'
                          }`}
                        >
                          Koltuğunu ve Ekipmanını Seç
                        </span>
                        <span
                          className={`inline-flex flex-col items-center px-1.5 py-0.5 rounded-lg text-[8px] leading-[1.14] ${
                            isActive
                              ? 'bg-white text-zinc-900 shadow-xs'
                              : 'bg-red-50 border border-red-200/90 text-zinc-900'
                          }`}
                        >
                          <span>
                            <span className="font-price-discount text-[9.5px] text-[#DC2626] animate-flash-badge">
                              1000₺ &apos;lik
                            </span>{' '}
                            <span className="font-product">Ücretsiz Hediyeni</span>
                          </span>
                          <span className="font-product text-zinc-800">
                            veya İndirim Kodunu Al!
                          </span>
                        </span>
                      </div>
                    ) : (
                      <span
                        className={`text-[8.5px] font-body leading-none pb-0.5 ${
                          isActive ? 'text-blue-100' : 'text-zinc-400'
                        }`}
                      >
                        Seçim yapın
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => scrollHorizontal(1)}
            aria-label="Kategorileri sağa kaydır"
            className="hidden sm:flex w-6 h-14 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 hover:border-zinc-300 text-zinc-600 hover:text-zinc-950 active:scale-95 transition-all cursor-pointer outline-none"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          </div>
        </div>
      </div>
    </header>
  );
}
