import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BuilderWorkspace } from './components/BuilderWorkspace';
import { CategoryTopMenu } from './components/CategoryTopMenu';
import { CheckoutModal } from './components/CheckoutModal';
import { CustomerProofSection } from './components/CustomerProofSection';
import { ExportModal } from './components/ExportModal';
import { FullCatalogView } from './components/FullCatalogView';
import { RabaiAssistantModal } from './components/RabaiAssistantModal';
import { RecoveryModal } from './components/RecoveryModal';
import { SavedBuildsView } from './components/SavedBuildsView';
import { TrustAuthorityBar } from './components/TrustAuthorityBar';
import {
  CATEGORY_META,
  findComponentById,
  mergeMotherboardCatalog,
  MOTHERBOARDS,
  registerDynamicMotherboards,
} from './data/catalog';
import { isExtraCategory } from './data/peripheralsCatalog';
import {
  AnyCategory,
  AnyComponent,
  CaseComponent,
  ComponentCategory,
  CoolerComponent,
  CpuComponent,
  ExtraCategory,
  ExtraComponent,
  ExtraSelections,
  GpuComponent,
  MemoryPreference,
  MotherboardComponent,
  PcBuild,
  PcComponent,
  PsuComponent,
  RamComponent,
  SavedBuild,
  SocketType,
  StorageComponent,
  UsageProfile,
} from './types/pc';
import {
  EMPTY_BUILD,
  evaluateBuild,
} from './utils/compatibility';
import { calculateEffectivePrice } from './utils/pricing';

const ACTIVE_BUILD_STORAGE_KEY = 'parcakurs_active_build_v1';
const SAVED_BUILDS_STORAGE_KEY = 'parcakurs_saved_builds_v1';
const FIVE_MINUTES_MS = 5 * 60 * 1000;

type ActiveView = 'wizard' | 'catalog' | 'saved';

function serializeBuildIds(
  build: PcBuild
): Partial<Record<ComponentCategory, string>> {
  const result: Partial<Record<ComponentCategory, string>> = {};
  (Object.keys(build) as ComponentCategory[]).forEach((key) => {
    const part = build[key];
    if (part) result[key] = part.id;
  });
  return result;
}

function hydrateBuildIds(
  ids: Partial<Record<ComponentCategory, string>>,
  basePrices?: Record<string, number>
): PcBuild {
  const rawCpu = findComponentById(ids.cpu) as CpuComponent | null;
  let hydratedCpu: CpuComponent | null = null;
  if (rawCpu) {
    const { finalPrice } = calculateEffectivePrice(
      'cpu',
      rawCpu,
      basePrices?.[rawCpu.id],
      rawCpu.packageType ?? 'Kutusuz'
    );
    hydratedCpu = { ...rawCpu, price: finalPrice };
  }

  const rawMb = findComponentById(ids.motherboard) as MotherboardComponent | null;
  let hydratedMb: MotherboardComponent | null = null;
  if (rawMb) {
    const { finalPrice } = calculateEffectivePrice(
      'motherboard',
      rawMb,
      basePrices?.[rawMb.id]
    );
    hydratedMb = { ...rawMb, price: finalPrice };
  }

  const syncPart = <T extends PcComponent>(part: T | null): T | null => {
    if (!part) return null;
    const base = basePrices?.[part.id];
    return base !== undefined ? { ...part, price: Math.round(base) } : part;
  };

  return {
    cpu: hydratedCpu,
    motherboard: hydratedMb,
    ram: syncPart(findComponentById(ids.ram) as RamComponent | null),
    gpu: syncPart(findComponentById(ids.gpu) as GpuComponent | null),
    storage: syncPart(findComponentById(ids.storage) as StorageComponent | null),
    psu: syncPart(findComponentById(ids.psu) as PsuComponent | null),
    cooler: syncPart(findComponentById(ids.cooler) as CoolerComponent | null),
    case: syncPart(findComponentById(ids.case) as CaseComponent | null),
  };
}

function applyPricesToBuild(
  prev: PcBuild,
  basePrices: Record<string, number>
): PcBuild {
  let changed = false;
  const next: PcBuild = { ...prev };

  (Object.keys(prev) as ComponentCategory[]).forEach((cat) => {
    const part = prev[cat];
    if (!part) return;
    const base = basePrices[part.id];
    if (base === undefined) return;

    const { finalPrice } = calculateEffectivePrice(
      cat,
      part,
      base,
      cat === 'cpu' ? (part as CpuComponent).packageType : undefined
    );

    if (part.price !== finalPrice) {
      changed = true;
      (next[cat] as PcComponent) = { ...part, price: finalPrice };
    }
  });

  return changed ? next : prev;
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('wizard');
  const [build, setBuild] = useState<PcBuild>(() => {
    try {
      const raw = localStorage.getItem(ACTIVE_BUILD_STORAGE_KEY);
      if (raw) {
        return hydrateBuildIds(JSON.parse(raw));
      }
    } catch {
      // ignore invalid storage
    }
    return EMPTY_BUILD;
  });

  const [savedBuilds, setSavedBuilds] = useState<SavedBuild[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_BUILDS_STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch {
      // ignore invalid storage
    }
    return [];
  });

  const [activeCategory, setActiveCategory] = useState<AnyCategory | null>('cpu');
  const [extras, setExtras] = useState<ExtraSelections>({});
  const [memoryPreference, setMemoryPreference] = useState<MemoryPreference>('ALL');
  const [targetBudget] = useState<number | null>(null);
  const [usageProfile] = useState<UsageProfile>('gaming');
  const [showExportModal, setShowExportModal] = useState(false);
  const [showRabaiModal, setShowRabaiModal] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [fetchedBasePrices, setFetchedBasePrices] = useState<Record<string, number>>({});
  const [productLinks, setProductLinks] = useState<Record<string, string>>({});
  const [liveMotherboards, setLiveMotherboards] = useState<MotherboardComponent[]>(MOTHERBOARDS);
  const [syncedChipsets, setSyncedChipsets] = useState<string[]>([]);
  const [isMbSyncing, setIsMbSyncing] = useState<boolean>(false);
  const [mbSyncTarget, setMbSyncTarget] = useState<string | null>(null);
  const [isFetchingChipset, setIsFetchingChipset] = useState<boolean>(false);
  const fetchedCpuIdsRef = useRef<Set<string>>(new Set());

  const applyLiveMotherboardsPayload = useCallback(
    (data: {
      items?: MotherboardComponent[];
      syncedChipsets?: string[];
      isSyncing?: boolean;
      currentTarget?: string | null;
    }) => {
      if (Array.isArray(data.items) && data.items.length > 0) {
        registerDynamicMotherboards(data.items);
        setLiveMotherboards(mergeMotherboardCatalog(MOTHERBOARDS, data.items));

        const priceUpdates: Record<string, number> = {};
        const linkUpdates: Record<string, string> = {};
        for (const mb of data.items) {
          if (mb.price > 0) priceUpdates[mb.id] = mb.price;
          if (mb.akakceUrl) linkUpdates[mb.id] = mb.akakceUrl;
        }
        setFetchedBasePrices((prev) => ({ ...prev, ...priceUpdates }));
        setProductLinks((prev) => ({ ...prev, ...linkUpdates }));

        // Rehydrate saved active motherboard if it was dynamically crawled
        try {
          const raw = localStorage.getItem(ACTIVE_BUILD_STORAGE_KEY);
          if (raw) {
            const parsedIds = JSON.parse(raw) as Partial<Record<ComponentCategory, string>>;
            if (parsedIds.motherboard) {
              setBuild((prev) => {
                if (prev.motherboard) return applyPricesToBuild(prev, priceUpdates);
                const found = findComponentById(parsedIds.motherboard) as MotherboardComponent | null;
                if (!found) return prev;
                const { finalPrice } = calculateEffectivePrice(
                  'motherboard',
                  found,
                  priceUpdates[found.id] ?? found.price
                );
                return { ...prev, motherboard: { ...found, price: finalPrice } };
              });
            }
          }
        } catch {
          // ignore storage read error
        }
      }

      if (Array.isArray(data.syncedChipsets)) {
        setSyncedChipsets(data.syncedChipsets);
      }
      if (typeof data.isSyncing === 'boolean') {
        setIsMbSyncing(data.isSyncing);
      }
      if (data.currentTarget !== undefined) {
        setMbSyncTarget(data.currentTarget ?? null);
      }
    },
    []
  );

  // Fetch live Akakçe motherboard catalog + poll every 8s while syncing or every 5 min at steady state
  useEffect(() => {
    let cancelled = false;

    const loadLiveMotherboards = async () => {
      try {
        const res = await fetch('/api/motherboards/live');
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!cancelled) applyLiveMotherboardsPayload(data);
      } catch {
        // ignore transient network error
      }
    };

    void loadLiveMotherboards();
    const pollMs = isMbSyncing ? 8000 : FIVE_MINUTES_MS;
    const pollId = window.setInterval(() => {
      void loadLiveMotherboards();
    }, pollMs);

    return () => {
      cancelled = true;
      window.clearInterval(pollId);
    };
  }, [applyLiveMotherboardsPayload, isMbSyncing]);

  const handleFetchMotherboards = useCallback(
    async (params: { socket?: SocketType; chipset?: string }) => {
      const qs = new URLSearchParams();
      if (params.socket) qs.set('socket', params.socket);
      if (params.chipset) qs.set('chipset', params.chipset);
      if (!qs.toString()) return;

      setIsFetchingChipset(true);
      try {
        const res = await fetch(`/api/motherboards/fetch?${qs.toString()}`);
        if (!res.ok) return;
        const data = await res.json();
        applyLiveMotherboardsPayload(data);
      } catch {
        // ignore network error
      } finally {
        setIsFetchingChipset(false);
      }
    },
    [applyLiveMotherboardsPayload]
  );

  const handleSyncAllMotherboards = useCallback(async () => {
    setIsMbSyncing(true);
    try {
      const res = await fetch('/api/motherboards/sync-all', { method: 'POST' });
      if (!res.ok) return;
      const data = await res.json();
      applyLiveMotherboardsPayload(data);
    } catch {
      // ignore network error
    }
  }, [applyLiveMotherboardsPayload]);

  const handleFetchedBasePrices = useCallback((updates: Record<string, number>) => {
    setFetchedBasePrices((prev) => ({ ...prev, ...updates }));
  }, []);

  // Background 5-minute automatic price & link refresh for all products
  useEffect(() => {
    let cancelled = false;

    const syncAllPrices = async () => {
      try {
        const res = await fetch('/api/prices');
        if (!res.ok) return;
        const data = (await res.json()) as {
          prices?: Record<string, number>;
          links?: Record<string, string>;
        };
        if (cancelled) return;
        if (data?.links) {
          setProductLinks((prev) => ({ ...prev, ...data.links }));
        }
        if (data?.prices) {
          const freshPrices = data.prices;
          setFetchedBasePrices((prev) => ({ ...prev, ...freshPrices }));
          setBuild((prev) => applyPricesToBuild(prev, freshPrices));
        }
      } catch {
        // silent background retry on next 5-minute tick
      }
    };

    void syncAllPrices();
    const intervalId = window.setInterval(() => {
      void syncAllPrices();
    }, FIVE_MINUTES_MS);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, []);

  // Sync newly selected CPU price if not yet in fetchedBasePrices
  useEffect(() => {
    const selectedCpu = build.cpu;
    if (!selectedCpu) return;
    if (Object.keys(fetchedBasePrices).length === 0) return;

    if (fetchedBasePrices[selectedCpu.id] !== undefined) {
      const { finalPrice } = calculateEffectivePrice(
        'cpu',
        selectedCpu,
        fetchedBasePrices[selectedCpu.id],
        selectedCpu.packageType
      );
      if (selectedCpu.price !== finalPrice) {
        setBuild((prev) =>
          prev.cpu && prev.cpu.id === selectedCpu.id
            ? { ...prev, cpu: { ...prev.cpu, price: finalPrice } }
            : prev
        );
      }
      return;
    }

    if (fetchedCpuIdsRef.current.has(selectedCpu.id)) return;
    fetchedCpuIdsRef.current.add(selectedCpu.id);

    let cancelled = false;
    const rawFallback = findComponentById(selectedCpu.id)?.price ?? selectedCpu.price;
    fetch(
      `/api/price-lookup?id=${encodeURIComponent(selectedCpu.id)}&q=${encodeURIComponent(`${selectedCpu.brand} ${selectedCpu.model}`)}&fallback=${rawFallback}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { basePrice?: number } | null) => {
        if (cancelled || !data?.basePrice) return;
        const basePrice = data.basePrice;
        setFetchedBasePrices((prev) => ({ ...prev, [selectedCpu.id]: basePrice }));
        const { finalPrice } = calculateEffectivePrice(
          'cpu',
          selectedCpu,
          basePrice,
          selectedCpu.packageType
        );
        setBuild((prev) =>
          prev.cpu && prev.cpu.id === selectedCpu.id
            ? { ...prev, cpu: { ...prev.cpu, price: finalPrice } }
            : prev
        );
      })
      .catch(() => {
        // fallback silently to existing catalog price
      });

    return () => {
      cancelled = true;
    };
  }, [build.cpu, fetchedBasePrices]);

  useEffect(() => {
    try {
      localStorage.setItem(
        ACTIVE_BUILD_STORAGE_KEY,
        JSON.stringify(serializeBuildIds(build))
      );
    } catch {
      // ignore storage quota errors
    }
  }, [build]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_BUILDS_STORAGE_KEY, JSON.stringify(savedBuilds));
    } catch {
      // ignore storage quota errors
    }
  }, [savedBuilds]);

  const evaluation = useMemo(() => evaluateBuild(build), [build]);

  // Respectful Exit-Intent Recovery (requires >= 12s dwell + selected parts + max 1/session)
  useEffect(() => {
    const SESSION_KEY = 'parcakurs_exit_recovery_shown';
    const mountedAt = Date.now();

    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY > 12) return;
      if (Date.now() - mountedAt < 12000) return;
      if (evaluation.selectedCount === 0 || showCheckoutModal || showRecoveryModal) return;
      try {
        if (sessionStorage.getItem(SESSION_KEY)) return;
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // ignore storage errors
      }
      setShowRecoveryModal(true);
    };

    document.addEventListener('mouseleave', handleMouseLeave);
    return () => document.removeEventListener('mouseleave', handleMouseLeave);
  }, [evaluation.selectedCount, showCheckoutModal, showRecoveryModal]);

  const handleSelectPart = (
    category: AnyCategory,
    item: AnyComponent,
    advanceCategory = false
  ) => {
    if (isExtraCategory(category)) {
      setExtras((prev) => ({
        ...prev,
        [category]: item as ExtraComponent,
      }));
      return;
    }

    const nextBuild: PcBuild = {
      ...build,
      [category]: item as PcComponent,
    };
    setBuild(nextBuild);

    if (!advanceCategory) return;

    const currentIndex = CATEGORY_META.findIndex((c) => c.key === category);
    if (currentIndex >= 0 && currentIndex < CATEGORY_META.length - 1) {
      setActiveCategory(CATEGORY_META[currentIndex + 1].key);
    } else if (currentIndex === CATEGORY_META.length - 1) {
      const firstUnselected = CATEGORY_META.find((c) => !nextBuild[c.key]);
      if (firstUnselected) {
        setActiveCategory(firstUnselected.key);
      }
    }
  };

  const handleRemovePart = (category: AnyCategory) => {
    if (isExtraCategory(category)) {
      setExtras((prev) => {
        const next = { ...prev };
        delete next[category];
        return next;
      });
      return;
    }

    setBuild((prev) => ({
      ...prev,
      [category]: null,
    }));
  };

  const handleResetBuild = () => {
    setBuild(EMPTY_BUILD);
    setExtras({});
    setActiveCategory('cpu');
  };

  const handleSaveBuild = (name: string) => {
    const now = new Date();
    const dateLabel = now.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    const newSaved: SavedBuild = {
      id: `build-${Date.now()}`,
      name,
      createdAt: dateLabel,
      memoryType: evaluation.detectedMemoryType ?? 'Belirsiz',
      totalPrice: evaluation.totalPrice,
      estimatedWattage: evaluation.estimatedWattage,
      componentIds: serializeBuildIds(build),
    };

    setSavedBuilds((prev) => [newSaved, ...prev]);
  };

  const handleLoadBuild = (saved: SavedBuild) => {
    setBuild(hydrateBuildIds(saved.componentIds, fetchedBasePrices));
    setActiveCategory(null);
    setActiveView('wizard');
  };

  const handleDeleteBuild = (id: string) => {
    setSavedBuilds((prev) => prev.filter((b) => b.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-zinc-950">
      <CategoryTopMenu
        build={build}
        extras={extras}
        hasPcBuild={evaluation.selectedCount > 0}
        activeCategory={activeView === 'wizard' ? (activeCategory ?? 'cpu') : null}
        onSelectCategory={(cat) => {
          setActiveCategory(cat);
          setActiveView('wizard');
        }}
        onRemoveCorePart={(cat) => handleRemovePart(cat)}
        onRemoveExtraPart={(cat: ExtraCategory) => handleRemovePart(cat)}
      />

      <main className="flex-1 w-full max-w-[1920px] mx-auto px-3 sm:px-5 py-2.5 sm:py-3 space-y-2.5">
        {activeView === 'wizard' && (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h1 className="font-h1 text-lg sm:text-xl tracking-tight text-zinc-950 [text-wrap:balance]">
                  En İyi PC Toplama Sihirbazı
                </h1>
                <p className="font-body text-xs text-zinc-500">
                  DDR4 ve DDR5 toplama bilgisayar parçalarını filtreleyerek seçin; soket, bellek nesli, kasa ölçüsü ve güç uyumluluğu otomatik denetlensin.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveView('catalog')}
                  className="px-3 py-1.5 text-xs font-product text-zinc-700 hover:text-zinc-950 bg-white border border-zinc-200 hover:border-zinc-300 rounded-lg active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                >
                  Tüm Parça Listesi
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('saved')}
                  className="px-3 py-1.5 text-xs font-product text-zinc-700 hover:text-zinc-950 bg-white border border-zinc-200 hover:border-zinc-300 rounded-lg active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                >
                  Kayıtlı Sistemler{savedBuilds.length > 0 ? ` (${savedBuilds.length})` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => setShowRabaiModal(true)}
                  className="px-3.5 py-1.5 text-xs sm:text-sm font-cta text-white bg-[#1D4ED8] hover:bg-blue-700 rounded-lg shadow-xs shadow-blue-600/20 hover:shadow-sm active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                >
                  En İyi FPS İçin Yapay Zeka İle Konuş · RABAI
                </button>
              </div>
            </div>

            <TrustAuthorityBar />

            <BuilderWorkspace
              build={build}
              extras={extras}
              evaluation={evaluation}
              activeCategory={activeCategory}
              onToggleCategory={setActiveCategory}
              memoryPreference={memoryPreference}
              targetBudget={targetBudget}
              fetchedBasePrices={fetchedBasePrices}
              productLinks={productLinks}
              liveMotherboards={liveMotherboards}
              syncedChipsets={syncedChipsets}
              isMbSyncing={isMbSyncing}
              mbSyncTarget={mbSyncTarget}
              isFetchingChipset={isFetchingChipset}
              onFetchMotherboards={handleFetchMotherboards}
              onSyncAllMotherboards={handleSyncAllMotherboards}
              onFetchedBasePrices={handleFetchedBasePrices}
              onSelectPart={handleSelectPart}
              onRemovePart={handleRemovePart}
              onSaveBuild={handleSaveBuild}
              onResetBuild={handleResetBuild}
              onOpenExport={() => setShowExportModal(true)}
              onOpenCheckout={() => setShowCheckoutModal(true)}
              onOpenRecovery={() => setShowRecoveryModal(true)}
            />

            <CustomerProofSection />

            <section
              aria-label="Bilgisayar Toplama ve Toplama PC Rehberi"
              className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-7 space-y-4"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-zinc-100 pb-4">
                <div>
                  <h2 className="font-h2 text-lg text-zinc-950">
                    Bilgisayar Topla: DDR4 ve DDR5 Toplama PC Rehberi
                  </h2>
                  <p className="font-body text-xs text-zinc-500 mt-0.5">
                    Türkiye’nin en kapsamlı ve uyumluluk garantili bilgisayar toplama aracı
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs sm:text-sm text-zinc-600 leading-relaxed">
                <div>
                  <h3 className="font-semibold text-zinc-900 mb-1">
                    Akıllı Bilgisayar Toplama Denetimi
                  </h3>
                  <p>
                    <strong>Bilgisayar topla</strong> adımlarında AMD AM4/AM5 ile Intel LGA1700/LGA1851 soketleri,
                    DDR4/DDR5 bellek modülleri, kasa ekran kartı uzunluğu ve güç kaynağı watt payı otomatik doğrulanır.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-zinc-900 mb-1">
                    Bütçene Göre Toplama Bilgisayar
                  </h3>
                  <p>
                    Oyun, render veya ofis profilini seçip hedef bütçeni belirleyerek saniyeler içinde fiyat-performans
                    dengesi en yüksek <strong>toplama bilgisayar</strong> yapılandırmasını oluşturabilirsin.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-zinc-900 mb-1">
                    En İyi FPS İçin Toplama PC + RABAI
                  </h3>
                  <p>
                    Kurduğun <strong>toplama PC</strong> için üst bölümdeki <strong>RABAI</strong> yapay zeka asistanına
                    danışarak oyun bazlı FPS tahmini, NVIDIA/AMD sürücü ayarları ve darboğaz tavsiyesi alabilirsin.
                  </p>
                </div>
              </div>
            </section>
          </>
        )}

        {activeView === 'catalog' && (
          <FullCatalogView
            build={build}
            memoryPreference={memoryPreference}
            fetchedBasePrices={fetchedBasePrices}
            productLinks={productLinks}
            liveMotherboards={liveMotherboards}
            onChangeMemoryPreference={setMemoryPreference}
            onSelectPart={handleSelectPart}
            onGoToWizard={() => setActiveView('wizard')}
          />
        )}

        {activeView === 'saved' && (
          <SavedBuildsView
            savedBuilds={savedBuilds}
            onLoadBuild={handleLoadBuild}
            onDeleteBuild={handleDeleteBuild}
            onGoToWizard={() => setActiveView('wizard')}
          />
        )}
      </main>

      <footer className="no-print border-t border-zinc-200 bg-white mt-auto">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
          <span>ParçaKur · En İyi PC Toplama Sihirbazı · Bilgisayar Topla & Toplama PC Rehberi</span>
          <span>Tüm DDR4 / DDR5 uyumluluk kuralları anlık olarak hesaplanır.</span>
        </div>
      </footer>

      {showExportModal && (
        <ExportModal
          build={build}
          evaluation={evaluation}
          onClose={() => setShowExportModal(false)}
        />
      )}

      {showRabaiModal && (
        <RabaiAssistantModal
          build={build}
          totalPrice={evaluation.totalPrice}
          targetBudget={targetBudget}
          usageProfile={usageProfile}
          onClose={() => setShowRabaiModal(false)}
        />
      )}

      {showCheckoutModal && (
        <CheckoutModal
          build={build}
          evaluation={evaluation}
          onClose={() => setShowCheckoutModal(false)}
        />
      )}

      {showRecoveryModal && (
        <RecoveryModal
          selectedCount={evaluation.selectedCount}
          totalPrice={evaluation.totalPrice}
          onClose={() => setShowRecoveryModal(false)}
        />
      )}
    </div>
  );
}
