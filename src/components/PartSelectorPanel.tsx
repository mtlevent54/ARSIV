import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bell,
  Check,
  ChevronDown,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  XCircle,
} from 'lucide-react';
import { ALL_COMPONENTS_BY_CATEGORY, CATEGORY_META } from '../data/catalog';
import {
  ALL_TARGET_CHIPSETS,
} from '../utils/akakceMotherboardParser';
import {
  CHIPSETS_BY_SOCKET,
  getPlatformBySocket,
  PlatformBrand,
  SOCKET_BY_PLATFORM,
} from '../data/chipsetTaxonomy';
import {
  EXTRA_CATEGORY_META,
  EXTRA_COMPONENTS_BY_CATEGORY,
  ExtraCategoryMeta,
  getExtraPromoDiscountRate,
  isExtraCategory,
} from '../data/peripheralsCatalog';
import {
  AnyCategory,
  AnyComponent,
  CaseComponent,
  CoolerComponent,
  CpuComponent,
  CpuPackageType,
  CpuSeries,
  ExtraComponent,
  ExtraSelections,
  GpuComponent,
  MemoryPreference,
  MotherboardComponent,
  PcBuild,
  PcComponent,
  PsuComponent,
  RamComponent,
  SocketType,
  StorageComponent,
} from '../types/pc';
import {
  checkCandidateCompatibility,
  matchesMemoryPreference,
} from '../utils/compatibility';
import { formatTry } from '../utils/format';
import { calculateEffectivePrice, getPartTrustMetrics } from '../utils/pricing';
import { AmdLogo, IntelLogo } from './BrandLogos';
import { PriceCouponBox } from './PriceCouponBox';
import { ProductModelText } from './ProductModelText';
import { ProductThumbnail } from './ProductThumbnail';

interface PartSelectorPanelProps {
  category: AnyCategory;
  build: PcBuild;
  extras: ExtraSelections;
  hasPcBuild: boolean;
  memoryPreference: MemoryPreference;
  remainingBudget: number | null;
  fetchedBasePrices: Record<string, number>;
  productLinks: Record<string, string>;
  liveMotherboards: MotherboardComponent[];
  syncedChipsets: string[];
  isMbSyncing: boolean;
  mbSyncTarget: string | null;
  isFetchingChipset: boolean;
  onFetchMotherboards: (params: { socket?: SocketType; chipset?: string }) => void;
  onSyncAllMotherboards: () => void;
  onFetchedBasePrices: (updates: Record<string, number>) => void;
  onSelect: (category: AnyCategory, item: AnyComponent, advanceCategory?: boolean) => void;
}

type SortOption = 'recommended' | 'popular' | 'price-asc' | 'price-desc' | 'perf-desc';
type ColumnSortKey = 'col-0' | 'col-1' | 'col-2' | 'col-3' | 'col-4' | 'col-5' | 'price';
type PriceRangeFilter = 'all' | '0-5000' | '5000-15000' | '15000-35000' | '35000+';
type StockFilter = 'all' | 'in-stock' | 'low-stock';

const SORT_LABELS: Record<SortOption, string> = {
  recommended: 'Önerilen',
  popular: 'En Popüler',
  'price-asc': 'Fiyat: Artan',
  'price-desc': 'Fiyat: Azalan',
  'perf-desc': 'Performans: Yüksek',
};

const AMD_SERIES: CpuSeries[] = ['Ryzen 3', 'Ryzen 5', 'Ryzen 7', 'Ryzen 9'];
const INTEL_SERIES: CpuSeries[] = ['Core i3', 'Core i5', 'Core i7', 'Core i9', 'Core Ultra'];

function extractSpecCells(
  category: AnyCategory,
  isExtra: boolean,
  item: AnyComponent,
  packageOption?: CpuPackageType,
  quantity = 1
): string[] {
  if (isExtra) {
    const ex = item as ExtraComponent;
    return [ex.specCol1, ex.specCol2, ex.specCol3];
  }
  switch (category) {
    case 'cpu': {
      const c = item as CpuComponent;
      return [
        c.socket,
        `${c.series}${packageOption ? ` · ${packageOption}` : ''}`,
        `${c.cores}C/${c.threads}T`,
        `${c.baseClockGhz.toFixed(1)} GHz`,
        `${c.boostClockGhz.toFixed(1)} GHz`,
        `${c.l3CacheMb} MB`,
      ];
    }
    case 'motherboard': {
      const m = item as MotherboardComponent;
      return [
        m.socket,
        `${m.chipset} · ${m.formFactor}`,
        m.memoryType,
        `${m.memorySlots} Slot`,
      ];
    }
    case 'ram': {
      const r = item as RamComponent;
      const qty = Math.max(1, quantity);
      const totalModules = r.modules * qty;
      const totalCapacity = r.capacityGb * qty;
      const perModuleGb = Math.max(1, Math.round(r.capacityGb / Math.max(1, r.modules)));
      const kitLabel =
        totalModules >= 4
          ? `Quad Kanal (${totalModules} Adet)`
          : totalModules === 3
            ? `3 Modül (${totalModules} Adet)`
            : totalModules === 2
              ? 'Dual Kanal (2 Adet)'
              : 'Single Kanal (1 Adet)';
      return [
        r.memoryType,
        `${totalCapacity} GB (${totalModules}x${perModuleGb}GB)`,
        `${r.speedMhz} MHz · CL${r.casLatency}`,
        kitLabel,
      ];
    }
    case 'gpu': {
      const g = item as GpuComponent;
      return [
        g.chipsetVendor,
        `${g.vramGb} GB ${g.vramType}`,
        `${g.tdpWatts}W · ${g.lengthMm} mm`,
        `${g.recommendedPsuWatts}W`,
      ];
    }
    case 'storage': {
      const s = item as StorageComponent;
      const cap = s.capacityGb >= 1000 ? `${s.capacityGb / 1000} TB` : `${s.capacityGb} GB`;
      return [cap, s.interfaceType, `${s.readSpeedMb} / ${s.writeSpeedMb} MB/s`];
    }
    case 'psu': {
      const p = item as PsuComponent;
      return [
        `${p.wattage}W`,
        p.efficiency,
        p.modular,
        p.atx3Standard ? 'ATX 3.0+' : 'Standart',
      ];
    }
    case 'cooler': {
      const cl = item as CoolerComponent;
      return [
        cl.coolerType,
        cl.radiatorMm > 0 ? `${cl.radiatorMm} mm Rad.` : `${cl.heightMm} mm`,
        `${cl.maxTdpWatts}W TDP`,
      ];
    }
    case 'case': {
      const cs = item as CaseComponent;
      return [
        cs.supportedFormFactors.join(' / '),
        `${cs.maxGpuLengthMm} mm`,
        `${cs.maxCoolerHeightMm} / ${cs.maxRadiatorMm} mm`,
        `${cs.includedFans} Fan`,
      ];
    }
    default:
      return [];
  }
}

function getColumnSortMetric(
  category: AnyCategory,
  isExtra: boolean,
  item: AnyComponent,
  packageOption: CpuPackageType | undefined,
  colIdx: number
): number | string {
  if (category === 'cpu') {
    const c = item as CpuComponent;
    if (colIdx === 0) return c.socket;
    if (colIdx === 1) return `${c.series} ${c.model} ${packageOption ?? ''}`;
    if (colIdx === 2) return c.cores * 1000 + c.threads;
    if (colIdx === 3) return Math.round(c.baseClockGhz * 1000);
    if (colIdx === 4) return Math.round(c.boostClockGhz * 1000);
    if (colIdx === 5) return c.l3CacheMb;
  }
  if (category === 'ram') {
    const r = item as RamComponent;
    if (colIdx === 0) return r.memoryType;
    if (colIdx === 1) return r.capacityGb * 100 + r.modules;
    if (colIdx === 2) return r.speedMhz * 100 + r.casLatency;
    if (colIdx === 3) return r.modules;
  }
  const cells = extractSpecCells(category, isExtra, item, packageOption);
  const raw = (cells[colIdx] ?? '').trim();
  const numMatch = raw.match(
    /^(\d+(?:[.,]\d+)?)\s*(TB|GB|MHz|GHz|W|mm|Hz|ms|Slot|VA|Fan|\/)/i
  );
  if (numMatch) {
    const n = parseFloat(numMatch[1].replace(',', '.'));
    const unit = numMatch[2].toUpperCase();
    if (unit === 'TB') return n * 1000;
    return n;
  }
  return raw;
}

export function PartSelectorPanel({
  category,
  build,
  extras,
  hasPcBuild,
  memoryPreference,
  remainingBudget,
  fetchedBasePrices,
  productLinks,
  liveMotherboards,
  syncedChipsets,
  isMbSyncing,
  mbSyncTarget,
  isFetchingChipset,
  onFetchMotherboards,
  onSyncAllMotherboards,
  onFetchedBasePrices,
  onSelect,
}: PartSelectorPanelProps) {
  const [search, setSearch] = useState('');
  const [onlyCompatible, setOnlyCompatible] = useState<boolean>(true);
  const [onlyWithinRemaining, setOnlyWithinRemaining] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [columnSort, setColumnSort] = useState<{
    key: ColumnSortKey;
    dir: 'asc' | 'desc';
  } | null>(null);

  // Universal special filters
  const [onlyDiscounted, setOnlyDiscounted] = useState<boolean>(false);
  const [onlyAiGaming, setOnlyAiGaming] = useState<boolean>(false);

  // Category-specific checkbox filters
  const [cpuBrands, setCpuBrands] = useState<string[]>([]);
  const [cpuSeries, setCpuSeries] = useState<CpuSeries[]>([]);
  const [cpuSockets, setCpuSockets] = useState<string[]>([]);
  const [cpuCores, setCpuCores] = useState<number[]>([]);
  const [cpuBaseClocks, setCpuBaseClocks] = useState<string[]>([]);
  const [cpuBoostClocks, setCpuBoostClocks] = useState<string[]>([]);
  const [cpuL3Caches, setCpuL3Caches] = useState<string[]>([]);
  const [cpuPackages, setCpuPackages] = useState<CpuPackageType[]>([]);

  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedMbPlatforms, setSelectedMbPlatforms] = useState<PlatformBrand[]>([]);
  const [selectedSockets, setSelectedSockets] = useState<string[]>([]);
  const [selectedChipsets, setSelectedChipsets] = useState<string[]>([]);
  const [selectedDdrTypes, setSelectedDdrTypes] = useState<string[]>([]);
  const [selectedFormFactors, setSelectedFormFactors] = useState<string[]>([]);
  const [selectedCapacities, setSelectedCapacities] = useState<string[]>([]);
  const [selectedRamSpeeds, setSelectedRamSpeeds] = useState<string[]>([]);
  const [selectedRamKits, setSelectedRamKits] = useState<string[]>([]);
  const [selectedGpuVendors, setSelectedGpuVendors] = useState<string[]>([]);
  const [selectedCoolerTypes, setSelectedCoolerTypes] = useState<string[]>([]);
  const [selectedWattRanges, setSelectedWattRanges] = useState<string[]>([]);
  const [onlyWifi, setOnlyWifi] = useState<boolean>(false);
  const [onlyModular, setOnlyModular] = useState<boolean>(false);
  const [priceRange, setPriceRange] = useState<PriceRangeFilter>('all');
  const [minRating, setMinRating] = useState<number>(0);
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [ramQuantities, setRamQuantities] = useState<Record<string, number>>({});
  const [notifyRowKey, setNotifyRowKey] = useState<string | null>(null);
  const [notifyEmail, setNotifyEmail] = useState<string>('');
  const [notifiedRows, setNotifiedRows] = useState<Record<string, boolean>>({});
  const [visibleLimit, setVisibleLimit] = useState<number>(60);

  useEffect(() => {
    if (build.ram) {
      const q = Math.max(1, build.ram.quantity ?? 1);
      setRamQuantities((prev) =>
        prev[build.ram!.id] === q ? prev : { ...prev, [build.ram!.id]: q }
      );
    }
  }, [build.ram]);

  const requestedSocketsRef = useRef<Set<string>>(new Set());
  const filterBarRef = useRef<HTMLDivElement | null>(null);
  const listScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (filterBarRef.current && !filterBarRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenDropdown(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const isExtra = isExtraCategory(category);

  const categoryMeta = useMemo(() => {
    if (isExtra) {
      return EXTRA_CATEGORY_META.find((c) => c.key === category)!;
    }
    return CATEGORY_META.find((c) => c.key === category)!;
  }, [category, isExtra]);

  const items = useMemo<AnyComponent[]>(() => {
    if (isExtra) {
      return EXTRA_COMPONENTS_BY_CATEGORY[category];
    }
    if (category === 'motherboard') {
      return liveMotherboards;
    }
    return ALL_COMPONENTS_BY_CATEGORY[category];
  }, [category, isExtra, liveMotherboards]);

  const currentSelected = isExtra ? extras[category] : build[category];

  // Reset per-category filters when switching category tab
  useEffect(() => {
    setSearch('');
    setOnlyDiscounted(false);
    setOnlyAiGaming(false);
    setOnlyWithinRemaining(false);
    setCpuBrands([]);
    setCpuSeries([]);
    setCpuSockets([]);
    setCpuCores([]);
    setCpuBaseClocks([]);
    setCpuBoostClocks([]);
    setCpuPackages([]);
    setSelectedBrands([]);
    setSelectedMbPlatforms([]);
    setSelectedSockets([]);
    setSelectedChipsets([]);
    setSelectedDdrTypes([]);
    setSelectedFormFactors([]);
    setSelectedCapacities([]);
    setSelectedRamSpeeds([]);
    setSelectedRamKits([]);
    setSelectedGpuVendors([]);
    setSelectedCoolerTypes([]);
    setSelectedWattRanges([]);
    setOnlyWifi(false);
    setOnlyModular(false);
    setPriceRange('all');
    setMinRating(0);
    setStockFilter('all');
    setColumnSort(null);
    setOpenDropdown(null);
    setVisibleLimit(60);
    if (listScrollRef.current) {
      listScrollRef.current.scrollTop = 0;
    }
  }, [category]);

  // All component base prices are kept fresh via App-level /api/prices 5-minute sync
  void onFetchedBasePrices;

  const toggleColumnSort = (key: ColumnSortKey) => {
    setColumnSort((prev) => {
      if (prev?.key === key) {
        return { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' };
      }
      return { key, dir: 'asc' };
    });
  };

  const toggleInList = <T extends string | number>(
    list: T[],
    setter: (next: T[]) => void,
    value: T
  ) => {
    if (list.includes(value)) {
      setter(list.filter((v) => v !== value));
    } else {
      setter([...list, value]);
    }
  };

  const resetCategoryFilters = () => {
    setSearch('');
    setOnlyDiscounted(false);
    setOnlyAiGaming(false);
    setOnlyWithinRemaining(false);
    setCpuBrands([]);
    setCpuSeries([]);
    setCpuSockets([]);
    setCpuCores([]);
    setCpuBaseClocks([]);
    setCpuBoostClocks([]);
    setCpuPackages([]);
    setSelectedBrands([]);
    setSelectedMbPlatforms([]);
    setSelectedSockets([]);
    setSelectedChipsets([]);
    setSelectedDdrTypes([]);
    setSelectedFormFactors([]);
    setSelectedCapacities([]);
    setSelectedRamSpeeds([]);
    setSelectedRamKits([]);
    setSelectedGpuVendors([]);
    setSelectedCoolerTypes([]);
    setSelectedWattRanges([]);
    setOnlyWifi(false);
    setOnlyModular(false);
    setPriceRange('all');
    setMinRating(0);
    setStockFilter('all');
    setColumnSort(null);
    setOpenDropdown(null);
  };

  const availableBrands = useMemo(() => {
    return Array.from(new Set(items.map((i) => i.brand))).sort();
  }, [items]);

  const ramFilterOptions = useMemo(() => {
    if (category !== 'ram') {
      return {
        capacities: ['16 GB', '32 GB', '64 GB'],
        speeds: ['3200 MHz', '3600 MHz', '5600 MHz', '6000 MHz', '6400 MHz'],
        kits: ['Single Kanal (1 Adet)', 'Dual Kanal (2 Adet)'],
      };
    }
    const rams = items as RamComponent[];
    const capNums = Array.from(new Set(rams.map((r) => r.capacityGb))).sort((a, b) => a - b);
    const spdNums = Array.from(new Set(rams.map((r) => r.speedMhz))).sort((a, b) => a - b);
    const kitOrder = ['Single Kanal (1 Adet)', 'Dual Kanal (2 Adet)', 'Quad Kanal (4 Adet)'];
    const presentKits = new Set<string>(
      rams.map((r) =>
        r.modules >= 4
          ? 'Quad Kanal (4 Adet)'
          : r.modules === 2
            ? 'Dual Kanal (2 Adet)'
            : 'Single Kanal (1 Adet)'
      )
    );
    return {
      capacities: capNums.map((c) => `${c} GB`),
      speeds: spdNums.map((s) => `${s} MHz`),
      kits: kitOrder.filter((k) => presentKits.has(k)),
    };
  }, [category, items]);

  const visibleCpuSeriesOptions = useMemo(() => {
    if (cpuBrands.length === 1 && cpuBrands[0] === 'AMD') return AMD_SERIES;
    if (cpuBrands.length === 1 && cpuBrands[0] === 'Intel') return INTEL_SERIES;
    return [...AMD_SERIES, ...INTEL_SERIES];
  }, [cpuBrands]);

  const cpuFilterOptions = useMemo(() => {
    if (category !== 'cpu') {
      return {
        sockets: [] as string[],
        cores: [] as number[],
        baseClocks: [] as string[],
        boostClocks: [] as string[],
        l3Caches: [] as string[],
      };
    }
    const cpus = items as CpuComponent[];
    const sockets = Array.from(new Set(cpus.map((c) => c.socket))).sort((a, b) =>
      a.localeCompare(b, 'en', { numeric: true })
    );
    const cores = Array.from(new Set(cpus.map((c) => c.cores))).sort((a, b) => a - b);
    const baseClocks = Array.from(
      new Set(cpus.map((c) => c.baseClockGhz.toFixed(1)))
    ).sort((a, b) => parseFloat(a) - parseFloat(b));
    const boostClocks = Array.from(
      new Set(cpus.map((c) => c.boostClockGhz.toFixed(1)))
    ).sort((a, b) => parseFloat(a) - parseFloat(b));
    const l3Caches = Array.from(
      new Set(cpus.map((c) => `${c.l3CacheMb} MB`))
    ).sort((a, b) => parseInt(a) - parseInt(b));
    return { sockets, cores, baseClocks, boostClocks, l3Caches };
  }, [category, items]);

  const visibleMbSockets = useMemo<SocketType[]>(() => {
    if (selectedMbPlatforms.length === 0) {
      return [...SOCKET_BY_PLATFORM.AMD, ...SOCKET_BY_PLATFORM.Intel];
    }
    return selectedMbPlatforms.flatMap((platform) => SOCKET_BY_PLATFORM[platform]);
  }, [selectedMbPlatforms]);

  const visibleMbChipsets = useMemo<string[]>(() => {
    if (selectedSockets.length === 0) return [];
    return Array.from(
      new Set(
        selectedSockets.flatMap(
          (sock) => CHIPSETS_BY_SOCKET[sock as SocketType] ?? []
        )
      )
    );
  }, [selectedSockets]);

  const handleToggleMbPlatform = (platform: PlatformBrand) => {
    const nextPlatforms = selectedMbPlatforms.includes(platform)
      ? selectedMbPlatforms.filter((p) => p !== platform)
      : [...selectedMbPlatforms, platform];
    setSelectedMbPlatforms(nextPlatforms);

    const allowedSockets: SocketType[] =
      nextPlatforms.length === 0
        ? [...SOCKET_BY_PLATFORM.AMD, ...SOCKET_BY_PLATFORM.Intel]
        : nextPlatforms.flatMap((p) => SOCKET_BY_PLATFORM[p]);

    const nextSockets = selectedSockets.filter((s) =>
      allowedSockets.includes(s as SocketType)
    );
    setSelectedSockets(nextSockets);

    const allowedChipsets = new Set(
      nextSockets.flatMap((s) => CHIPSETS_BY_SOCKET[s as SocketType] ?? [])
    );
    setSelectedChipsets((prev) => prev.filter((c) => allowedChipsets.has(c)));
  };

  const handleToggleMbSocket = (socket: SocketType) => {
    const isAdding = !selectedSockets.includes(socket);
    const nextSockets = isAdding
      ? [...selectedSockets, socket]
      : selectedSockets.filter((s) => s !== socket);
    setSelectedSockets(nextSockets);
    setVisibleLimit(60);

    if (isAdding && !requestedSocketsRef.current.has(socket)) {
      requestedSocketsRef.current.add(socket);
      onFetchMotherboards({ socket });
    }

    const allowedChipsets = new Set(
      nextSockets.flatMap((s) => CHIPSETS_BY_SOCKET[s as SocketType] ?? [])
    );
    setSelectedChipsets((prev) => prev.filter((c) => allowedChipsets.has(c)));
  };

  const handleToggleMbChipset = (chipset: string) => {
    const isAdding = !selectedChipsets.includes(chipset);
    toggleInList(selectedChipsets, setSelectedChipsets, chipset);
    setVisibleLimit(60);

    if (isAdding && !syncedChipsets.includes(chipset)) {
      const targetSocket = (
        Object.entries(CHIPSETS_BY_SOCKET) as [SocketType, string[]][]
      ).find(([, list]) => list.includes(chipset))?.[0];
      onFetchMotherboards({ socket: targetSocket, chipset });
    }
  };

  const handleRamQuantityChange = (
    ram: RamComponent,
    nextQty: number,
    unitDisplayPrice: number
  ) => {
    const clampedQty = Math.max(1, Math.min(4, nextQty));
    setRamQuantities((prev) => ({ ...prev, [ram.id]: clampedQty }));
    if (currentSelected?.id === ram.id) {
      onSelect(
        'ram',
        {
          ...ram,
          quantity: clampedQty,
          price: unitDisplayPrice * clampedQty,
        },
        false
      );
    }
  };

  interface DisplayRow {
    rowKey: string;
    item: AnyComponent;
    packageOption?: CpuPackageType;
    quantity: number;
    unitBasePrice: number;
    unitDisplayPrice: number;
    displayPrice: number;
    isDiscountedRow: boolean;
    isBoxedRecommended: boolean;
    promoBadgeLabel?: string;
    unitCompat: ReturnType<typeof checkCandidateCompatibility>;
    compat: ReturnType<typeof checkCandidateCompatibility>;
  }

  const evaluatedRows = useMemo<DisplayRow[]>(() => {
    const filteredBase = items
      .filter((item) =>
        isExtra ? true : matchesMemoryPreference(category, item as PcComponent, memoryPreference)
      )
      .filter((item) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          item.brand.toLowerCase().includes(q) ||
          item.model.toLowerCase().includes(q) ||
          item.specsSummary.toLowerCase().includes(q)
        );
      })
      .filter((item) => {
        if (onlyAiGaming && !item.isAiGamingRecommended) return false;
        return true;
      })
      .filter((item) => {
        if (category === 'cpu') {
          const cpu = item as CpuComponent;
          if (cpuBrands.length > 0 && !cpuBrands.includes(cpu.brand)) return false;
          if (cpuSeries.length > 0 && !cpuSeries.includes(cpu.series)) return false;
          if (cpuSockets.length > 0 && !cpuSockets.includes(cpu.socket)) return false;
          if (cpuCores.length > 0 && !cpuCores.includes(cpu.cores)) return false;
          if (
            cpuBaseClocks.length > 0 &&
            !cpuBaseClocks.includes(cpu.baseClockGhz.toFixed(1))
          )
            return false;
          if (
            cpuBoostClocks.length > 0 &&
            !cpuBoostClocks.includes(cpu.boostClockGhz.toFixed(1))
          )
            return false;
          if (
            cpuL3Caches.length > 0 &&
            !cpuL3Caches.includes(`${cpu.l3CacheMb} MB`)
          )
            return false;
          return true;
        }
        if (selectedBrands.length > 0 && !selectedBrands.includes(item.brand)) return false;

        if (category === 'motherboard') {
          const mb = item as MotherboardComponent;
          if (
            selectedMbPlatforms.length > 0 &&
            !selectedMbPlatforms.includes(getPlatformBySocket(mb.socket))
          )
            return false;
          if (selectedSockets.length > 0 && !selectedSockets.includes(mb.socket)) return false;
          if (selectedChipsets.length > 0 && !selectedChipsets.includes(mb.chipset)) return false;
          if (selectedDdrTypes.length > 0 && !selectedDdrTypes.includes(mb.memoryType))
            return false;
          if (selectedFormFactors.length > 0 && !selectedFormFactors.includes(mb.formFactor))
            return false;
          if (onlyWifi && !mb.wifi) return false;
        }
        if (category === 'ram') {
          const ram = item as RamComponent;
          if (selectedDdrTypes.length > 0 && !selectedDdrTypes.includes(ram.memoryType))
            return false;
          if (
            selectedCapacities.length > 0 &&
            !selectedCapacities.includes(`${ram.capacityGb} GB`)
          )
            return false;
          if (
            selectedRamSpeeds.length > 0 &&
            !selectedRamSpeeds.includes(`${ram.speedMhz} MHz`)
          )
            return false;
          if (selectedRamKits.length > 0) {
            const kitLabel =
              ram.modules >= 4
                ? 'Quad Kanal (4 Adet)'
                : ram.modules === 2
                  ? 'Dual Kanal (2 Adet)'
                  : 'Single Kanal (1 Adet)';
            if (!selectedRamKits.includes(kitLabel)) return false;
          }
        }
        if (category === 'gpu') {
          const gpu = item as GpuComponent;
          if (selectedGpuVendors.length > 0 && !selectedGpuVendors.includes(gpu.chipsetVendor))
            return false;
          if (
            selectedCapacities.length > 0 &&
            !selectedCapacities.includes(`${gpu.vramGb} GB`)
          )
            return false;
        }
        if (category === 'storage') {
          const ssd = item as StorageComponent;
          const capLabel =
            ssd.capacityGb >= 1000 ? `${ssd.capacityGb / 1000} TB` : `${ssd.capacityGb} GB`;
          if (selectedCapacities.length > 0 && !selectedCapacities.includes(capLabel))
            return false;
          if (
            selectedDdrTypes.length > 0 &&
            !selectedDdrTypes.some((iface) => ssd.interfaceType.includes(iface))
          )
            return false;
        }
        if (category === 'psu') {
          const psu = item as PsuComponent;
          if (selectedWattRanges.length > 0) {
            const match = selectedWattRanges.some((range) => {
              if (range === '550W-650W') return psu.wattage <= 650;
              if (range === '750W') return psu.wattage === 750;
              if (range === '850W+') return psu.wattage >= 850;
              return false;
            });
            if (!match) return false;
          }
          if (onlyModular && psu.modular !== 'Tam Modüler') return false;
        }
        if (category === 'cooler') {
          const cooler = item as CoolerComponent;
          if (selectedCoolerTypes.length > 0 && !selectedCoolerTypes.includes(cooler.coolerType))
            return false;
        }
        if (category === 'case') {
          const pcCase = item as CaseComponent;
          if (
            selectedFormFactors.length > 0 &&
            !selectedFormFactors.some((ff) =>
              pcCase.supportedFormFactors.includes(ff as 'ATX' | 'mATX' | 'ITX')
            )
          )
            return false;
        }
        return true;
      });

    const matchesPriceAndTrust = (item: AnyComponent, finalPrice: number): boolean => {
      if (priceRange !== 'all' && finalPrice <= 0) return false;
      if (priceRange === '0-5000' && finalPrice > 5000) return false;
      if (priceRange === '5000-15000' && (finalPrice < 5000 || finalPrice > 15000)) return false;
      if (priceRange === '15000-35000' && (finalPrice < 15000 || finalPrice > 35000)) return false;
      if (priceRange === '35000+' && finalPrice < 35000) return false;

      if (minRating > 0 || stockFilter !== 'all') {
        const trust = getPartTrustMetrics({ ...item, price: finalPrice });
        if (minRating > 0 && Number(trust.rating) < minRating) return false;
        if (stockFilter === 'in-stock' && trust.stockState === 'out-of-stock') return false;
        if (stockFilter === 'low-stock' && trust.stockState !== 'low-stock') return false;
      }
      return true;
    };

    const rows: DisplayRow[] = [];

    for (const item of filteredBase) {
      const rowQty =
        category === 'ram'
          ? Math.max(
              1,
              (currentSelected?.id === item.id
                ? (currentSelected as RamComponent).quantity
                : undefined) ??
                ramQuantities[item.id] ??
                1
            )
          : 1;

      const candidateForUnitCompat =
        category === 'ram'
          ? ({ ...(item as RamComponent), quantity: 1 } as PcComponent)
          : (item as PcComponent);

      const unitCompat = isExtra
        ? { compatible: true, reasons: [], warnings: [] }
        : checkCandidateCompatibility(category, candidateForUnitCompat, build);

      const candidateForCompat =
        category === 'ram'
          ? ({ ...(item as RamComponent), quantity: rowQty } as PcComponent)
          : (item as PcComponent);

      const compat =
        category === 'ram' && rowQty > 1
          ? checkCandidateCompatibility(category, candidateForCompat, build)
          : unitCompat;

      // If user bumped Adet > 1 on a RAM row (or already selected it), keep row visible so slot warnings display
      const keepExpandedRamForWarning =
        category === 'ram' && (rowQty > 1 || currentSelected?.id === item.id);
      if (onlyCompatible && !compat.compatible && !keepExpandedRamForWarning) continue;

      if (category === 'cpu') {
        const cpu = item as CpuComponent;
        const basePrice = fetchedBasePrices[cpu.id] ?? cpu.price;
        const packagesToShow: CpuPackageType[] =
          cpuPackages.length > 0 ? cpuPackages : ['Kutusuz', 'Kutulu'];

        for (const pkg of packagesToShow) {
          const { finalPrice, isUnder10kDiscountedCpu } = calculateEffectivePrice(
            'cpu',
            cpu,
            basePrice,
            pkg
          );
          const isDiscountedRow =
            finalPrice > 0 && Boolean(cpu.isDiscounted || isUnder10kDiscountedCpu);

          if (onlyDiscounted && !isDiscountedRow) continue;
          if (onlyWithinRemaining && remainingBudget !== null) {
            const effectiveAllowance = remainingBudget + (currentSelected?.price ?? 0);
            if (finalPrice > effectiveAllowance) continue;
          }
          if (!matchesPriceAndTrust(cpu, finalPrice)) continue;

          rows.push({
            rowKey: `${cpu.id}-${pkg}`,
            item: { ...cpu, price: finalPrice, packageType: pkg },
            packageOption: pkg,
            quantity: 1,
            unitBasePrice: basePrice,
            unitDisplayPrice: finalPrice,
            displayPrice: finalPrice,
            isDiscountedRow,
            isBoxedRecommended: pkg === 'Kutulu',
            unitCompat,
            compat,
          });
        }
      } else {
        const basePrice = fetchedBasePrices[item.id] ?? item.price;
        const { finalPrice: unitFinalPrice } = calculateEffectivePrice(
          category,
          item,
          basePrice,
          undefined,
          hasPcBuild,
          extras
        );
        const totalDisplayPrice = unitFinalPrice * rowQty;
        const promoRate = isExtra ? getExtraPromoDiscountRate(category, hasPcBuild, extras) : 0;
        const promoBadgeLabel =
          isExtra && category === 'gaming-gear'
            ? hasPcBuild
              ? 'BİLGİSAYARINI TOPLAYANA %50 İNDİRİM UYGULANDI'
              : 'BİLGİSAYARINI TOPLA · %50 İNDİRİMİ AL!'
            : isExtra && category === 'gaming-furniture'
              ? hasPcBuild && extras['gaming-gear']
                ? 'PC + GAMİNG GEAR SEÇENE %20 İNDİRİM UYGULANDI'
                : 'BİLGİSAYARINI TOPLA · GAMİNG GEAR SEÇ · %20 İNDİRİMİ AL!'
              : isExtra && category === 'accessories'
                ? extras['gaming-furniture'] && extras['gaming-gear']
                  ? "1000₺'LİK HEDİYE / İNDİRİM KODU KAZANILDI!"
                  : "KOLTUĞUNU VE EKİPMANINI SEÇ · 1000₺ 'LİK ÜCRETSİZ HEDİYENİ VEYA İNDİRİM KODUNU AL!"
                : undefined;
        const isDiscountedRow =
          totalDisplayPrice > 0 && Boolean(item.isDiscounted || promoRate > 0);

        if (onlyDiscounted && !isDiscountedRow) continue;
        if (onlyWithinRemaining && remainingBudget !== null && !keepExpandedRamForWarning) {
          const effectiveAllowance = remainingBudget + (currentSelected?.price ?? 0);
          if (totalDisplayPrice > effectiveAllowance) continue;
        }
        if (!matchesPriceAndTrust(item, unitFinalPrice)) continue;

        rows.push({
          rowKey: item.id,
          item:
            category === 'ram'
              ? { ...(item as RamComponent), price: totalDisplayPrice, quantity: rowQty }
              : { ...item, price: totalDisplayPrice },
          quantity: rowQty,
          unitBasePrice: basePrice,
          unitDisplayPrice: unitFinalPrice,
          displayPrice: totalDisplayPrice,
          isDiscountedRow,
          isBoxedRecommended: false,
          promoBadgeLabel,
          unitCompat,
          compat,
        });
      }
    }

    return rows.sort((a, b) => {
      if (columnSort) {
        const mult = columnSort.dir === 'asc' ? 1 : -1;
        if (columnSort.key === 'price') {
          if ((a.unitDisplayPrice > 0) !== (b.unitDisplayPrice > 0)) {
            return a.unitDisplayPrice > 0 ? -1 : 1;
          }
          if (a.unitDisplayPrice !== b.unitDisplayPrice) {
            return (a.unitDisplayPrice - b.unitDisplayPrice) * mult;
          }
        } else {
          const colIdx = Number(columnSort.key.split('-')[1]);
          const va = getColumnSortMetric(
            category,
            isExtra,
            a.item,
            a.packageOption,
            colIdx
          );
          const vb = getColumnSortMetric(
            category,
            isExtra,
            b.item,
            b.packageOption,
            colIdx
          );
          if (typeof va === 'number' && typeof vb === 'number') {
            if (va !== vb) return (va - vb) * mult;
          } else {
            const cmp = String(va).localeCompare(String(vb), 'tr', {
              numeric: true,
              sensitivity: 'base',
            });
            if (cmp !== 0) return cmp * mult;
          }
          // Secondary stable tie-breaker by unit price
          if ((a.unitDisplayPrice > 0) !== (b.unitDisplayPrice > 0)) {
            return a.unitDisplayPrice > 0 ? -1 : 1;
          }
          return a.unitDisplayPrice - b.unitDisplayPrice;
        }
      }

      if (sortBy === 'price-asc') {
        if ((a.unitDisplayPrice > 0) !== (b.unitDisplayPrice > 0)) {
          return a.unitDisplayPrice > 0 ? -1 : 1;
        }
        return a.unitDisplayPrice - b.unitDisplayPrice;
      }
      if (sortBy === 'price-desc') return b.unitDisplayPrice - a.unitDisplayPrice;
      if (sortBy === 'perf-desc') {
        return b.item.performanceScore - a.item.performanceScore;
      }
      if (sortBy === 'popular') {
        return (
          getPartTrustMetrics(b.item).reviewCount -
          getPartTrustMetrics(a.item).reviewCount
        );
      }
      if (a.unitCompat.compatible !== b.unitCompat.compatible) {
        return a.unitCompat.compatible ? -1 : 1;
      }
      if ((a.unitDisplayPrice > 0) !== (b.unitDisplayPrice > 0)) {
        return a.unitDisplayPrice > 0 ? -1 : 1;
      }
      return a.unitDisplayPrice - b.unitDisplayPrice;
    });
  }, [
    items,
    category,
    memoryPreference,
    search,
    onlyAiGaming,
    cpuBrands,
    cpuSeries,
    cpuSockets,
    cpuCores,
    cpuBaseClocks,
    cpuBoostClocks,
    cpuL3Caches,
    cpuPackages,
    selectedBrands,
    selectedMbPlatforms,
    selectedSockets,
    selectedChipsets,
    selectedDdrTypes,
    selectedFormFactors,
    selectedCapacities,
    selectedRamSpeeds,
    selectedRamKits,
    selectedGpuVendors,
    selectedCoolerTypes,
    selectedWattRanges,
    onlyWifi,
    onlyModular,
    priceRange,
    minRating,
    stockFilter,
    build,
    onlyCompatible,
    fetchedBasePrices,
    onlyDiscounted,
    onlyWithinRemaining,
    remainingBudget,
    currentSelected,
    sortBy,
    columnSort,
    isExtra,
    hasPcBuild,
    extras,
    ramQuantities,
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
  }, [evaluatedRows.length, category]);

  const filterPillClass = (active: boolean, activeAccent = 'blue') =>
    `h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border text-xs font-medium cursor-pointer select-none transition-colors whitespace-nowrap ${
      active
        ? activeAccent === 'red'
          ? 'border-[#DC2626] bg-red-50/70 text-[#DC2626]'
          : 'border-[#1D4ED8] bg-blue-50/60 text-zinc-950'
        : 'border-zinc-200 bg-white hover:border-zinc-300 text-zinc-700'
    }`;

  const specColumns = useMemo<string[]>(() => {
    if (isExtra) {
      return (categoryMeta as ExtraCategoryMeta).specColumns;
    }
    switch (category) {
      case 'cpu':
        return ['Soket', 'Model / Seri', 'Çekirdek', 'Temel Hız', 'Turbo Hız', 'L3 Önbellek'];
      case 'motherboard':
        return ['Soket', 'Yonga / Boyut', 'RAM Tipi', 'RAM Slot'];
      case 'ram':
        return ['RAM Tipi', 'Mevcut Bellek', 'RAM Hızı', 'Kit'];
      case 'gpu':
        return ['Çipset', 'VRAM', 'TDP / Uzunluk', 'Önerilen PSU'];
      case 'storage':
        return ['Kapasite', 'Arayüz', 'Okuma / Yazma'];
      case 'psu':
        return ['Güç', 'Verimlilik', 'Kablo Yapısı', 'Standart'];
      case 'cooler':
        return ['Tip', 'Ölçü / Radyatör', 'Max TDP'];
      case 'case':
        return ['Anakart Desteği', 'Max GPU', 'Soğutucu / Rad', 'Fan'];
    }
  }, [category, isExtra, categoryMeta]);

  const getSpecCells = (
    item: AnyComponent,
    packageOption?: CpuPackageType,
    quantity = 1
  ): string[] => extractSpecCells(category, isExtra, item, packageOption, quantity);

  const dropdownBtnClass = (active: boolean) =>
    `h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors shadow-[0_1px_1px_rgba(0,0,0,0.02)] ${
      active
        ? 'border-[#1D4ED8] bg-blue-50/70 text-[#1D4ED8]'
        : 'border-zinc-200 bg-white hover:border-zinc-300 text-zinc-800'
    }`;

  return (
    <div className="bg-white border border-zinc-200 rounded-xl">
      {/* Sticky Stage Title & Filter Bar aligned cleanly right below CategoryTopMenu */}
      <div className="lg:sticky lg:top-[calc(var(--top-menu-height,84px)+8px)] z-30 bg-white rounded-t-xl">
      {/* Compact Stage Title & Live Akakçe Motherboard Bar */}
      <div className="px-4 py-2 border-b border-zinc-200 rounded-t-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <h2 className="font-h2 text-sm sm:text-base text-zinc-950">
            {categoryMeta.label} Seçimi
          </h2>
          <p className="font-body text-[11.5px] text-zinc-500">{categoryMeta.description}</p>
        </div>

        {category === 'motherboard' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono-tabular font-semibold text-[#1D4ED8]">
              {liveMotherboards.length} model
            </span>
            <span className="text-zinc-400">·</span>
            <span className="text-zinc-600">
              {syncedChipsets.length}/{ALL_TARGET_CHIPSETS.length} yonga seti
            </span>
            {(isMbSyncing || isFetchingChipset) && (
              <span className="inline-flex items-center gap-1 text-[#1D4ED8] font-medium">
                <RefreshCw className="w-3 h-3 animate-spin" />
                <span>{isFetchingChipset ? 'Çekiliyor...' : mbSyncTarget ?? 'Taranıyor...'}</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Horizontal Dropdown Filter Bar Above Özel Filtre + Special Filters Strip */}
      <div
        ref={filterBarRef}
        className="px-3.5 py-2.5 bg-[#FAFAFA] border-b border-zinc-200 space-y-2.5"
      >
        <div className="p-2 bg-[#F4F6F9] border border-zinc-200/90 rounded-xl flex flex-wrap items-center gap-2">
          {/* Search Input (compact width so category filters stay aligned on one row) */}
          <div className="relative flex-1 min-w-[165px] sm:min-w-[200px] lg:max-w-[235px]">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Model, marka veya özellik ara..."
              className="w-full h-9 pl-9 pr-3 text-xs sm:text-sm bg-white border border-zinc-200 rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:outline-none shadow-[0_1px_1px_rgba(0,0,0,0.02)]"
            />
          </div>

          {/* 1. Brand Dropdown (CPU or Other Categories) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenDropdown((p) => (p === 'brand' ? null : 'brand'))}
              className={dropdownBtnClass(
                category === 'cpu' ? cpuBrands.length > 0 : selectedBrands.length > 0
              )}
            >
              <span>
                Marka
                {(category === 'cpu' ? cpuBrands.length : selectedBrands.length) > 0
                  ? ` (${category === 'cpu' ? cpuBrands.length : selectedBrands.length})`
                  : ''}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            </button>

            {openDropdown === 'brand' && (
              <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[210px] max-h-[280px] overflow-y-auto bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                {category === 'cpu' ? (
                  <>
                    <label className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cpuBrands.includes('Intel')}
                        onChange={() => {
                          toggleInList(cpuBrands, setCpuBrands, 'Intel');
                          setCpuSeries([]);
                        }}
                        className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                      />
                      <IntelLogo className="h-3.5 w-auto" />
                    </label>
                    <label className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cpuBrands.includes('AMD')}
                        onChange={() => {
                          toggleInList(cpuBrands, setCpuBrands, 'AMD');
                          setCpuSeries([]);
                        }}
                        className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                      />
                      <AmdLogo className="h-3.5 w-auto" />
                    </label>
                  </>
                ) : (
                  availableBrands.map((brand) => (
                    <label
                      key={brand}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedBrands.includes(brand)}
                        onChange={() => toggleInList(selectedBrands, setSelectedBrands, brand)}
                        className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                      />
                      <span>{brand}</span>
                    </label>
                  ))
                )}
              </div>
            )}
          </div>

          {/* CPU Specific Dropdowns: Seri, Soket, Çekirdek, Temel Frekans, Turbo Frekans & Paket Tipi */}
          {category === 'cpu' && (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((p) => (p === 'cpu-series' ? null : 'cpu-series'))}
                  className={dropdownBtnClass(cpuSeries.length > 0)}
                >
                  <span>Seri{cpuSeries.length > 0 ? ` (${cpuSeries.length})` : ''}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
                {openDropdown === 'cpu-series' && (
                  <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[190px] bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                    {visibleCpuSeriesOptions.map((series) => (
                      <label
                        key={series}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={cpuSeries.includes(series)}
                          onChange={() => toggleInList(cpuSeries, setCpuSeries, series)}
                          className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                        />
                        <span>{series}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((p) => (p === 'cpu-socket' ? null : 'cpu-socket'))}
                  className={dropdownBtnClass(cpuSockets.length > 0)}
                >
                  <span>Soket{cpuSockets.length > 0 ? ` (${cpuSockets.length})` : ''}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
                {openDropdown === 'cpu-socket' && (
                  <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[170px] max-h-[260px] overflow-y-auto bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                    {cpuFilterOptions.sockets.map((sock) => (
                      <label
                        key={sock}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={cpuSockets.includes(sock)}
                          onChange={() => toggleInList(cpuSockets, setCpuSockets, sock)}
                          className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                        />
                        <span>{sock}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((p) => (p === 'cpu-cores' ? null : 'cpu-cores'))}
                  className={dropdownBtnClass(cpuCores.length > 0)}
                >
                  <span>Çekirdek{cpuCores.length > 0 ? ` (${cpuCores.length})` : ''}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
                {openDropdown === 'cpu-cores' && (
                  <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[170px] max-h-[260px] overflow-y-auto bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                    {cpuFilterOptions.cores.map((coreCount) => (
                      <label
                        key={coreCount}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={cpuCores.includes(coreCount)}
                          onChange={() => toggleInList(cpuCores, setCpuCores, coreCount)}
                          className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                        />
                        <span>{coreCount} Çekirdek</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((p) => (p === 'cpu-base' ? null : 'cpu-base'))}
                  className={dropdownBtnClass(cpuBaseClocks.length > 0)}
                >
                  <span>
                    Temel Frekans{cpuBaseClocks.length > 0 ? ` (${cpuBaseClocks.length})` : ''}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
                {openDropdown === 'cpu-base' && (
                  <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[170px] max-h-[260px] overflow-y-auto bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                    {cpuFilterOptions.baseClocks.map((ghz) => (
                      <label
                        key={ghz}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={cpuBaseClocks.includes(ghz)}
                          onChange={() => toggleInList(cpuBaseClocks, setCpuBaseClocks, ghz)}
                          className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                        />
                        <span>{ghz} GHz</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((p) => (p === 'cpu-boost' ? null : 'cpu-boost'))}
                  className={dropdownBtnClass(cpuBoostClocks.length > 0)}
                >
                  <span>
                    Turbo Frekans{cpuBoostClocks.length > 0 ? ` (${cpuBoostClocks.length})` : ''}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
                {openDropdown === 'cpu-boost' && (
                  <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[170px] max-h-[260px] overflow-y-auto bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                    {cpuFilterOptions.boostClocks.map((ghz) => (
                      <label
                        key={ghz}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={cpuBoostClocks.includes(ghz)}
                          onChange={() => toggleInList(cpuBoostClocks, setCpuBoostClocks, ghz)}
                          className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                        />
                        <span>{ghz} GHz</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((p) => (p === 'cpu-pkg' ? null : 'cpu-pkg'))}
                  className={dropdownBtnClass(cpuPackages.length > 0)}
                >
                  <span>Paket Tipi{cpuPackages.length > 0 ? ` (${cpuPackages.length})` : ''}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
                {openDropdown === 'cpu-pkg' && (
                  <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[170px] bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                    {(['Kutulu', 'Kutusuz'] as CpuPackageType[]).map((pkg) => (
                      <label
                        key={pkg}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={cpuPackages.includes(pkg)}
                          onChange={() => toggleInList(cpuPackages, setCpuPackages, pkg)}
                          className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                        />
                        <span>{pkg}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* Motherboard Specific Dropdowns: Platform -> Soket -> Yonga Seti -> RAM/Boyut */}
          {category === 'motherboard' && (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((p) => (p === 'mb-platform' ? null : 'mb-platform'))}
                  className={dropdownBtnClass(selectedMbPlatforms.length > 0)}
                >
                  <span>
                    Platform{selectedMbPlatforms.length > 0 ? ` (${selectedMbPlatforms.length})` : ''}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
                {openDropdown === 'mb-platform' && (
                  <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[180px] bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                    <label className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedMbPlatforms.includes('Intel')}
                        onChange={() => handleToggleMbPlatform('Intel')}
                        className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                      />
                      <IntelLogo className="h-3.5 w-auto" />
                    </label>
                    <label className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedMbPlatforms.includes('AMD')}
                        onChange={() => handleToggleMbPlatform('AMD')}
                        className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                      />
                      <AmdLogo className="h-3.5 w-auto" />
                    </label>
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((p) => (p === 'mb-socket' ? null : 'mb-socket'))}
                  className={dropdownBtnClass(selectedSockets.length > 0)}
                >
                  <span>
                    Soket{selectedSockets.length > 0 ? ` (${selectedSockets.length})` : ''}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
                {openDropdown === 'mb-socket' && (
                  <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[190px] bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                    {visibleMbSockets.map((sock) => (
                      <label
                        key={sock}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedSockets.includes(sock)}
                          onChange={() => handleToggleMbSocket(sock)}
                          className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                        />
                        <span>{sock}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {selectedSockets.length > 0 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenDropdown((p) => (p === 'mb-chipset' ? null : 'mb-chipset'))}
                    className={dropdownBtnClass(selectedChipsets.length > 0)}
                  >
                    <span>
                      Yonga Seti{selectedChipsets.length > 0 ? ` (${selectedChipsets.length})` : ''}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                  </button>
                  {openDropdown === 'mb-chipset' && (
                    <div className="absolute left-0 top-full mt-1.5 z-30 w-[260px] max-h-[280px] overflow-y-auto bg-white border border-zinc-200 rounded-xl shadow-xl p-2 grid grid-cols-2 gap-1">
                      {visibleMbChipsets.map((chipset) => {
                        const countForChipset = liveMotherboards.filter(
                          (mb) => mb.chipset === chipset
                        ).length;
                        return (
                          <label
                            key={chipset}
                            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={selectedChipsets.includes(chipset)}
                              onChange={() => handleToggleMbChipset(chipset)}
                              className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                            />
                            <span className="truncate">{chipset}</span>
                            {countForChipset > 0 && (
                              <span className="text-[10px] font-mono-tabular text-zinc-400">
                                ({countForChipset})
                              </span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((p) => (p === 'mb-specs' ? null : 'mb-specs'))}
                  className={dropdownBtnClass(
                    selectedDdrTypes.length > 0 || selectedFormFactors.length > 0 || onlyWifi
                  )}
                >
                  <span>Bellek / Boyut</span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
                {openDropdown === 'mb-specs' && (
                  <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[200px] bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                    {['DDR4', 'DDR5'].map((ddr) => (
                      <label
                        key={ddr}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedDdrTypes.includes(ddr)}
                          onChange={() => toggleInList(selectedDdrTypes, setSelectedDdrTypes, ddr)}
                          className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                        />
                        <span>{ddr}</span>
                      </label>
                    ))}
                    {['ATX', 'mATX'].map((ff) => (
                      <label
                        key={ff}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedFormFactors.includes(ff)}
                          onChange={() => toggleInList(selectedFormFactors, setSelectedFormFactors, ff)}
                          className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                        />
                        <span>{ff}</span>
                      </label>
                    ))}
                    <label className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={onlyWifi}
                        onChange={(e) => setOnlyWifi(e.target.checked)}
                        className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                      />
                      <span>Wi-Fi Dahili</span>
                    </label>
                  </div>
                )}
              </div>
            </>
          )}

          {/* RAM Separate Dropdowns: RAM Tipi, Kapasite, RAM Hızı, Kit */}
          {category === 'ram' && (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((p) => (p === 'ram-type' ? null : 'ram-type'))}
                  className={dropdownBtnClass(selectedDdrTypes.length > 0)}
                >
                  <span>
                    RAM Tipi{selectedDdrTypes.length > 0 ? ` (${selectedDdrTypes.length})` : ''}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
                {openDropdown === 'ram-type' && (
                  <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[160px] bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                    {['DDR4', 'DDR5'].map((ddr) => (
                      <label
                        key={ddr}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedDdrTypes.includes(ddr)}
                          onChange={() => toggleInList(selectedDdrTypes, setSelectedDdrTypes, ddr)}
                          className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                        />
                        <span>{ddr}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((p) => (p === 'ram-cap' ? null : 'ram-cap'))}
                  className={dropdownBtnClass(selectedCapacities.length > 0)}
                >
                  <span>
                    Kapasite{selectedCapacities.length > 0 ? ` (${selectedCapacities.length})` : ''}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
                {openDropdown === 'ram-cap' && (
                  <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[160px] max-h-[260px] overflow-y-auto bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                    {ramFilterOptions.capacities.map((cap) => (
                      <label
                        key={cap}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedCapacities.includes(cap)}
                          onChange={() =>
                            toggleInList(selectedCapacities, setSelectedCapacities, cap)
                          }
                          className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                        />
                        <span>{cap}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((p) => (p === 'ram-speed' ? null : 'ram-speed'))}
                  className={dropdownBtnClass(selectedRamSpeeds.length > 0)}
                >
                  <span>
                    RAM Hızı{selectedRamSpeeds.length > 0 ? ` (${selectedRamSpeeds.length})` : ''}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
                {openDropdown === 'ram-speed' && (
                  <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[170px] max-h-[260px] overflow-y-auto bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                    {ramFilterOptions.speeds.map((spd) => (
                      <label
                        key={spd}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedRamSpeeds.includes(spd)}
                          onChange={() =>
                            toggleInList(selectedRamSpeeds, setSelectedRamSpeeds, spd)
                          }
                          className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                        />
                        <span>{spd}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((p) => (p === 'ram-kit' ? null : 'ram-kit'))}
                  className={dropdownBtnClass(selectedRamKits.length > 0)}
                >
                  <span>Kit{selectedRamKits.length > 0 ? ` (${selectedRamKits.length})` : ''}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>
                {openDropdown === 'ram-kit' && (
                  <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[200px] bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                    {ramFilterOptions.kits.map((kit) => (
                      <label
                        key={kit}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedRamKits.includes(kit)}
                          onChange={() => toggleInList(selectedRamKits, setSelectedRamKits, kit)}
                          className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                        />
                        <span>{kit}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* GPU Dropdowns */}
          {category === 'gpu' && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((p) => (p === 'gpu-specs' ? null : 'gpu-specs'))}
                className={dropdownBtnClass(
                  selectedGpuVendors.length > 0 || selectedCapacities.length > 0
                )}
              >
                <span>Çipset / VRAM</span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </button>
              {openDropdown === 'gpu-specs' && (
                <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[190px] bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                  {['NVIDIA', 'AMD', 'Intel'].map((v) => (
                    <label
                      key={v}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedGpuVendors.includes(v)}
                        onChange={() => toggleInList(selectedGpuVendors, setSelectedGpuVendors, v)}
                        className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                      />
                      <span>{v}</span>
                    </label>
                  ))}
                  {['8 GB', '12 GB', '16 GB', '32 GB'].map((vram) => (
                    <label
                      key={vram}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCapacities.includes(vram)}
                        onChange={() => toggleInList(selectedCapacities, setSelectedCapacities, vram)}
                        className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                      />
                      <span>{vram} VRAM</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Storage Dropdown */}
          {category === 'storage' && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((p) => (p === 'ssd-specs' ? null : 'ssd-specs'))}
                className={dropdownBtnClass(
                  selectedCapacities.length > 0 || selectedDdrTypes.length > 0
                )}
              >
                <span>Kapasite / Arayüz</span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </button>
              {openDropdown === 'ssd-specs' && (
                <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[190px] bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                  {['500 GB', '1 TB', '2 TB'].map((cap) => (
                    <label
                      key={cap}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCapacities.includes(cap)}
                        onChange={() => toggleInList(selectedCapacities, setSelectedCapacities, cap)}
                        className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                      />
                      <span>{cap}</span>
                    </label>
                  ))}
                  {['PCIe 3.0', 'PCIe 4.0', 'PCIe 5.0'].map((pcie) => (
                    <label
                      key={pcie}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedDdrTypes.includes(pcie)}
                        onChange={() => toggleInList(selectedDdrTypes, setSelectedDdrTypes, pcie)}
                        className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                      />
                      <span>{pcie}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PSU Dropdown */}
          {category === 'psu' && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((p) => (p === 'psu-specs' ? null : 'psu-specs'))}
                className={dropdownBtnClass(selectedWattRanges.length > 0 || onlyModular)}
              >
                <span>Güç / Modüler</span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </button>
              {openDropdown === 'psu-specs' && (
                <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[190px] bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                  {['550W-650W', '750W', '850W+'].map((w) => (
                    <label
                      key={w}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedWattRanges.includes(w)}
                        onChange={() => toggleInList(selectedWattRanges, setSelectedWattRanges, w)}
                        className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                      />
                      <span>{w}</span>
                    </label>
                  ))}
                  <label className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyModular}
                      onChange={(e) => setOnlyModular(e.target.checked)}
                      className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                    />
                    <span>Tam Modüler</span>
                  </label>
                </div>
              )}
            </div>
          )}

          {/* Cooler Dropdown */}
          {category === 'cooler' && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((p) => (p === 'cooler-specs' ? null : 'cooler-specs'))}
                className={dropdownBtnClass(selectedCoolerTypes.length > 0)}
              >
                <span>Soğutma Tipi</span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </button>
              {openDropdown === 'cooler-specs' && (
                <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[190px] bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                  {['Hava Soğutma', 'Sıvı Soğutma'].map((t) => (
                    <label
                      key={t}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCoolerTypes.includes(t)}
                        onChange={() =>
                          toggleInList(selectedCoolerTypes, setSelectedCoolerTypes, t)
                        }
                        className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                      />
                      <span>{t}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Case Dropdown */}
          {category === 'case' && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((p) => (p === 'case-specs' ? null : 'case-specs'))}
                className={dropdownBtnClass(selectedFormFactors.length > 0)}
              >
                <span>Anakart Boyutu</span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </button>
              {openDropdown === 'case-specs' && (
                <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[170px] bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-1">
                  {['ATX', 'mATX', 'ITX'].map((ff) => (
                    <label
                      key={ff}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-zinc-50 text-xs text-zinc-800 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedFormFactors.includes(ff)}
                        onChange={() =>
                          toggleInList(selectedFormFactors, setSelectedFormFactors, ff)
                        }
                        className="w-3.5 h-3.5 rounded accent-[#1D4ED8]"
                      />
                      <span>{ff}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Universal Dropdown: Fiyat */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenDropdown((p) => (p === 'price' ? null : 'price'))}
              className={dropdownBtnClass(priceRange !== 'all')}
            >
              <span>Fiyat</span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            </button>
            {openDropdown === 'price' && (
              <div className="absolute right-0 sm:left-0 sm:right-auto top-full mt-1.5 z-30 min-w-[210px] bg-white border border-zinc-200 rounded-xl shadow-xl p-1.5 space-y-0.5">
                {(
                  [
                    ['all', 'Tüm Fiyatlar'],
                    ['0-5000', "₺5.000'e kadar"],
                    ['5000-15000', '₺5.000 – ₺15.000'],
                    ['15000-35000', '₺15.000 – ₺35.000'],
                    ['35000+', '₺35.000 ve üzeri'],
                  ] as [PriceRangeFilter, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setPriceRange(val);
                      setOpenDropdown(null);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer ${
                      priceRange === val
                        ? 'bg-blue-50 text-[#1D4ED8] font-semibold'
                        : 'text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    <span>{label}</span>
                    {priceRange === val && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Special Filters + Compatibility + Rating / Stock / Sort + Clear */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-zinc-500 mr-0.5">Özel Filtre:</span>

            <label className={filterPillClass(onlyCompatible)}>
              <input
                type="checkbox"
                checked={onlyCompatible}
                onChange={(e) => setOnlyCompatible(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#1D4ED8]"
              />
              <span>Yalnızca Uyumlular</span>
            </label>

            <label className={filterPillClass(onlyDiscounted, 'red')}>
              <input
                type="checkbox"
                checked={onlyDiscounted}
                onChange={(e) => setOnlyDiscounted(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#DC2626]"
              />
              <span>İndirimli Ürünler</span>
            </label>

            <label className={filterPillClass(onlyAiGaming)}>
              <input
                type="checkbox"
                checked={onlyAiGaming}
                onChange={(e) => setOnlyAiGaming(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#1D4ED8]"
              />
              <span>Gaming / Yapay Zeka Tavsiye Edilen</span>
            </label>

            {/* Değerlendirme */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((p) => (p === 'rating' ? null : 'rating'))}
                className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors shadow-[0_1px_1px_rgba(0,0,0,0.02)] ${
                  minRating > 0
                    ? 'border-[#1D4ED8] bg-blue-50/70 text-[#1D4ED8]'
                    : 'border-zinc-200 bg-white hover:border-zinc-300 text-zinc-800'
                }`}
              >
                <span>Değerlendirme</span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </button>
              {openDropdown === 'rating' && (
                <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[190px] bg-white border border-zinc-200 rounded-xl shadow-xl p-1.5 space-y-0.5">
                  {(
                    [
                      [0, 'Tüm Puanlar'],
                      [4.5, '4.5 ★ ve üzeri'],
                      [4.7, '4.7 ★ ve üzeri'],
                      [4.8, '4.8 ★ ve üzeri'],
                    ] as [number, string][]
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setMinRating(val);
                        setOpenDropdown(null);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer ${
                        minRating === val
                          ? 'bg-blue-50 text-[#1D4ED8] font-semibold'
                          : 'text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      <span>{label}</span>
                      {minRating === val && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Stok Durumu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((p) => (p === 'stock' ? null : 'stock'))}
                className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors shadow-[0_1px_1px_rgba(0,0,0,0.02)] ${
                  stockFilter !== 'all'
                    ? 'border-[#1D4ED8] bg-blue-50/70 text-[#1D4ED8]'
                    : 'border-zinc-200 bg-white hover:border-zinc-300 text-zinc-800'
                }`}
              >
                <span>Stok Durumu</span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </button>
              {openDropdown === 'stock' && (
                <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[200px] bg-white border border-zinc-200 rounded-xl shadow-xl p-1.5 space-y-0.5">
                  {(
                    [
                      ['all', 'Tümü'],
                      ['in-stock', 'Yalnızca Stoktakiler'],
                      ['low-stock', 'Son Stok Fırsatları'],
                    ] as [StockFilter, string][]
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setStockFilter(val);
                        setOpenDropdown(null);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer ${
                        stockFilter === val
                          ? 'bg-blue-50 text-[#1D4ED8] font-semibold'
                          : 'text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      <span>{label}</span>
                      {stockFilter === val && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Sırala */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((p) => (p === 'sort' ? null : 'sort'))}
                className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors shadow-[0_1px_1px_rgba(0,0,0,0.02)] ${
                  sortBy !== 'recommended'
                    ? 'border-[#1D4ED8] bg-blue-50/70 text-[#1D4ED8]'
                    : 'border-zinc-200 bg-white hover:border-zinc-300 text-zinc-800'
                }`}
              >
                <span>Sırala: {SORT_LABELS[sortBy]}</span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </button>
              {openDropdown === 'sort' && (
                <div className="absolute right-0 sm:left-0 sm:right-auto top-full mt-1.5 z-30 min-w-[200px] bg-white border border-zinc-200 rounded-xl shadow-xl p-1.5 space-y-0.5">
                  {(Object.entries(SORT_LABELS) as [SortOption, string][]).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setSortBy(val);
                        setColumnSort(null);
                        setOpenDropdown(null);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer ${
                        sortBy === val
                          ? 'bg-blue-50 text-[#1D4ED8] font-semibold'
                          : 'text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      <span>{label}</span>
                      {sortBy === val && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 ml-auto">
            {remainingBudget !== null && (
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={onlyWithinRemaining}
                  onChange={(e) => setOnlyWithinRemaining(e.target.checked)}
                  className="w-4 h-4 rounded border-zinc-300 accent-[#1D4ED8]"
                />
                <span>Bütçeye sığanlar</span>
              </label>
            )}

            <button
              type="button"
              onClick={resetCategoryFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-950 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Sıfırla</span>
            </button>

            <span className="text-xs font-mono-tabular text-zinc-400">
              {evaluatedRows.length} ürün
            </span>
          </div>
        </div>
      </div>
      </div>

      {/* Internally Scrollable Tabular Comparison List */}
      <div className="rounded-b-xl overflow-hidden">
        {evaluatedRows.length === 0 ? (
          <div className="py-8 px-4 text-center">
            <p className="text-sm font-medium text-zinc-900">
              {isFetchingChipset
                ? 'Seçili yonga setine ait anakartlar senkronize ediliyor...'
                : 'Seçili filtrelere uygun parça bulunamadı.'}
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              {onlyCompatible && build.cpu && category === 'motherboard'
                ? `Seçili işlemciniz (${build.cpu.brand} ${build.cpu.model} · ${build.cpu.socket}) nedeniyle uyumsuz soketler gizleniyor olabilir.`
                : 'Filtreleri veya uyumluluk seçimini değiştirerek diğer seçenekleri görebilirsiniz.'}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              {onlyCompatible && (
                <button
                  type="button"
                  onClick={() => setOnlyCompatible(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-[#1D4ED8] bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                >
                  Uyumluluk Filtresini Kaldır (Tümünü Göster)
                </button>
              )}
              <button
                type="button"
                onClick={resetCategoryFilters}
                className="px-3.5 py-1.5 text-xs font-medium text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer"
              >
                Filtreleri Temizle
              </button>
            </div>
          </div>
        ) : (
          <div
            ref={listScrollRef}
            className="@container max-h-[520px] lg:max-h-[calc(100vh-280px)] min-h-[360px] overflow-y-auto overscroll-auto"
          >
            {/* Sticky Table Column Header Row with Sort Arrows */}
            <div className="hidden @xl:flex items-center gap-3 @3xl:gap-4 px-3.5 @3xl:px-4 py-2 sticky top-0 z-10 bg-zinc-100/95 backdrop-blur-xs border-b border-zinc-200 text-[11.5px] font-semibold text-zinc-600">
              <div
                className={`flex-1 min-w-0 ${
                  category === 'ram'
                    ? 'pl-[158px] sm:pl-[174px]'
                    : 'pl-[124px] sm:pl-[140px]'
                }`}
              >
                Ürün Adı
              </div>
              <div
                className={`grid gap-2 @3xl:gap-4 shrink-0 ${
                  category === 'cpu'
                    ? 'w-[400px] @2xl:w-[480px] @3xl:w-[560px] @4xl:w-[650px] @5xl:w-[740px] grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_minmax(0,0.75fr)_minmax(0,0.85fr)_minmax(0,0.85fr)_minmax(0,0.85fr)]'
                    : specColumns.length === 4
                      ? 'w-[270px] @2xl:w-[330px] @3xl:w-[390px] @4xl:w-[460px] @5xl:w-[540px] grid-cols-4'
                      : 'w-[220px] @2xl:w-[270px] @3xl:w-[320px] @4xl:w-[380px] @5xl:w-[450px] grid-cols-3'
                }`}
              >
                {specColumns.map((col, idx) => {
                  const colKey = `col-${idx}` as ColumnSortKey;
                  const isActiveCol = columnSort?.key === colKey;
                  const justifyClass =
                    category === 'cpu' && (idx === 2 || idx === 3 || idx === 4 || idx === 5)
                      ? 'justify-center'
                      : 'justify-start';
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => toggleColumnSort(colKey)}
                      title={`${col} sütununa göre artan/azalan sırala`}
                      className={`inline-flex items-center gap-1 min-w-0 ${justifyClass} cursor-pointer select-none transition-colors ${
                        isActiveCol ? 'text-[#1D4ED8]' : 'text-zinc-600 hover:text-zinc-950'
                      }`}
                    >
                      <span className="truncate">{col}</span>
                      {isActiveCol ? (
                        columnSort.dir === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 shrink-0 text-[#1D4ED8]" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 shrink-0 text-[#1D4ED8]" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 shrink-0 text-zinc-400" />
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="w-44 sm:w-48 shrink-0 flex justify-end pr-1">
                <button
                  type="button"
                  onClick={() => toggleColumnSort('price')}
                  title="Fiyata göre artan/azalan sırala"
                  className={`inline-flex items-center gap-1 cursor-pointer select-none transition-colors ${
                    columnSort?.key === 'price'
                      ? 'text-[#1D4ED8]'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  <span>Stok, Fiyat &amp; Kupon</span>
                  {columnSort?.key === 'price' ? (
                    columnSort.dir === 'asc' ? (
                      <ArrowUp className="w-3.5 h-3.5 shrink-0 text-[#1D4ED8]" />
                    ) : (
                      <ArrowDown className="w-3.5 h-3.5 shrink-0 text-[#1D4ED8]" />
                    )
                  ) : (
                    <ArrowUpDown className="w-3 h-3 shrink-0 text-zinc-400" />
                  )}
                </button>
              </div>
            </div>

            <div className="divide-y divide-zinc-200">
              {evaluatedRows.slice(0, visibleLimit).map(
                ({
                  rowKey,
                  item,
                  packageOption,
                  quantity,
                  unitBasePrice,
                  unitDisplayPrice,
                  displayPrice,
                  isDiscountedRow,
                  isBoxedRecommended,
                  promoBadgeLabel,
                  compat,
                }) => {
                  const isSelected =
                    currentSelected?.id === item.id &&
                    (category !== 'cpu' ||
                      (currentSelected as CpuComponent).packageType === packageOption ||
                      (!(currentSelected as CpuComponent).packageType &&
                        packageOption === 'Kutusuz'));

                  const trust = getPartTrustMetrics({
                    ...item,
                    price: unitDisplayPrice,
                  });
                  const cells = getSpecCells(item, packageOption, quantity);
                  const hasTopBadges =
                    isDiscountedRow ||
                    isBoxedRecommended ||
                    Boolean(promoBadgeLabel) ||
                    Boolean(item.isAiGamingRecommended);

                  return (
                    <div
                      key={rowKey}
                      onClick={() => onSelect(category, item, false)}
                      onDoubleClick={() => onSelect(category, item, true)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelect(category, item, false);
                        }
                      }}
                      className={`px-3.5 @3xl:px-4 py-2.5 flex flex-col @xl:flex-row @xl:items-center gap-2.5 @3xl:gap-4 cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-blue-50/45 ring-1 ring-inset ring-[#1D4ED8]'
                          : compat.compatible
                            ? 'bg-white hover:bg-zinc-50/90'
                            : 'bg-zinc-50/60 hover:bg-zinc-100/60'
                      }`}
                    >
                      {/* Left: [RAM Sayı/Adet] + Checkbox + Product Thumbnail + Top Badges + Brand & Model + Trust Line */}
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        {category === 'ram' && (
                          <div
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                            onDoubleClick={(e) => e.stopPropagation()}
                            className="flex flex-col items-center shrink-0 select-none"
                          >
                            <span className="text-[8.5px] font-semibold uppercase tracking-wider text-zinc-400 leading-none mb-0.5">
                              Adet
                            </span>
                            <div className="flex flex-col items-center w-6 border border-zinc-300 rounded-md bg-white overflow-hidden shadow-[0_1px_1px_rgba(0,0,0,0.02)]">
                              <button
                                type="button"
                                disabled={quantity >= 4}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRamQuantityChange(
                                    item as RamComponent,
                                    quantity + 1,
                                    unitDisplayPrice
                                  );
                                }}
                                aria-label={`${item.brand} ${item.model} adet artır`}
                                className="w-6 h-5 flex items-center justify-center text-xs font-bold text-zinc-700 hover:bg-zinc-100 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer leading-none"
                              >
                                +
                              </button>
                              <span
                                aria-label="RAM Adet"
                                className="w-6 h-5 flex items-center justify-center border-y border-zinc-200 bg-zinc-50/70 text-[11px] font-mono-tabular font-semibold text-zinc-950 leading-none"
                              >
                                {quantity}
                              </span>
                              <button
                                type="button"
                                disabled={quantity <= 1}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRamQuantityChange(
                                    item as RamComponent,
                                    quantity - 1,
                                    unitDisplayPrice
                                  );
                                }}
                                aria-label={`${item.brand} ${item.model} adet azalt`}
                                className="w-6 h-5 flex items-center justify-center text-xs font-bold text-zinc-700 hover:bg-zinc-100 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer leading-none"
                              >
                                −
                              </button>
                            </div>
                          </div>
                        )}

                        <button
                          type="button"
                          aria-label={`${item.brand} ${item.model} seç ve sonraki parçaya geç`}
                          aria-pressed={isSelected}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelect(category, item, true);
                          }}
                          className={`w-4.5 h-4.5 rounded border flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                              : 'bg-white border-zinc-300 hover:border-[#1D4ED8] hover:ring-2 hover:ring-blue-100'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3" strokeWidth={2.5} />}
                        </button>

                        <ProductThumbnail
                          item={item}
                          size="2xl"
                          frameless
                        />

                        <div className="min-w-0 flex-1">
                          {hasTopBadges && (
                            <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 mb-0.5 leading-none">
                              {promoBadgeLabel ? (
                                <span className="animate-flash-badge text-[10.5px] font-extrabold tracking-wide text-[#DC2626] uppercase">
                                  {promoBadgeLabel}
                                </span>
                              ) : (
                                isDiscountedRow && (
                                  <span className="animate-flash-badge text-[10.5px] font-extrabold tracking-wide text-[#DC2626] uppercase">
                                    İNDİRİMLİ!
                                  </span>
                                )
                              )}
                              {isBoxedRecommended && (
                                <span className="animate-flash-badge text-[10.5px] font-extrabold tracking-wide text-[#1D4ED8] uppercase">
                                  TAVSİYE EDİLEN!
                                </span>
                              )}
                              {item.isAiGamingRecommended && (
                                <span className="text-[10.5px] font-extrabold tracking-wide text-[#1D4ED8] uppercase">
                                  {isBoxedRecommended
                                    ? 'GAMİNG / AI'
                                    : 'TAVSİYE EDİLEN · GAMİNG / AI'}
                                </span>
                              )}
                            </div>
                          )}

                          <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5 leading-snug">
                            <span className="text-[11.5px] font-tech text-zinc-500 uppercase tracking-wide">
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
                                packageOption={packageOption}
                                isFlagshipSerif={trust.isFlagshipSerif}
                              />
                            </span>
                          </div>

                          {/* Compact inline spec cells when center container is narrow */}
                          <div className="@xl:hidden mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] text-zinc-600">
                            {cells.map((val, idx) => (
                              <span key={idx}>
                                <strong className="text-zinc-500 font-medium">
                                  {specColumns[idx]}:
                                </strong>{' '}
                                {val}
                              </span>
                            ))}
                          </div>

                          {/* Compact Trust / Review / Verified / Stock Row */}
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-trust leading-tight">
                            <span className="inline-flex items-center gap-2 text-zinc-700">
                              <Star className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />
                              <span>
                                <strong>{trust.rating}</strong> · {trust.reviewCount} değerlendirme
                              </span>
                            </span>

                            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                              <ShieldCheck className="w-3 h-3 shrink-0" />
                              <span>Doğrulanmış Alıcı</span>
                            </span>

                            {trust.stockState === 'out-of-stock' && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setNotifyRowKey((prev) => (prev === rowKey ? null : rowKey));
                                }}
                                className="inline-flex items-center gap-1 font-semibold text-[#DC2626] hover:underline cursor-pointer"
                              >
                                <Bell className="w-3 h-3 shrink-0" />
                                <span>
                                  {notifiedRows[rowKey]
                                    ? 'Stok Bildirilecek ✓'
                                    : 'Stok Tükendi — Bildir'}
                                </span>
                              </button>
                            )}
                          </div>

                          {/* Back-in-Stock Email Demand Collector */}
                          {notifyRowKey === rowKey && !notifiedRows[rowKey] && (
                            <form
                              onClick={(e) => e.stopPropagation()}
                              onSubmit={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                if (!notifyEmail.includes('@')) return;
                                setNotifiedRows((prev) => ({ ...prev, [rowKey]: true }));
                                setNotifyRowKey(null);
                                setNotifyEmail('');
                              }}
                              className="mt-1.5 flex items-center gap-2 max-w-sm"
                            >
                              <input
                                type="email"
                                required
                                value={notifyEmail}
                                onChange={(e) => setNotifyEmail(e.target.value)}
                                placeholder="Stok bildirimi için e-posta..."
                                className="flex-1 h-7 px-2.5 text-xs bg-white border border-zinc-300 rounded focus:border-[#1D4ED8] focus:outline-none"
                              />
                              <button
                                type="submit"
                                className="h-7 px-2.5 text-[11px] font-bold bg-zinc-900 text-white rounded hover:bg-[#1D4ED8] cursor-pointer"
                              >
                                Bildir
                              </button>
                            </form>
                          )}

                          {!compat.compatible && compat.reasons.length > 0 && (
                            <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#DC2626]">
                              <XCircle className="w-3 h-3 shrink-0" />
                              <span>{compat.reasons[0]}</span>
                            </p>
                          )}

                          {compat.compatible && compat.warnings.length > 0 && (
                            compat.warnings[0].includes('soğutucu çıkmaz') ? (
                              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] leading-tight">
                                <AlertTriangle className="w-6 h-6 text-[#D97706] shrink-0" />
                                <div className="flex flex-col leading-tight">
                                  <span className="font-medium text-[#B45309] whitespace-nowrap">
                                    Bu işlemci kutusundan soğutucu çıkmaz.
                                  </span>
                                  <span className="animate-flash-badge font-bold text-[#DC2626] mt-0.5">
                                    Soğutucu Eklemelisiniz
                                  </span>
                                </div>
                              </div>
                            ) : compat.warnings[0].includes('adedi 2 yapın') ? (
                              <div className="mt-1 flex items-start gap-1.5 text-[11px] leading-snug">
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#D97706] mt-0.5" />
                                <div className="flex flex-col leading-snug">
                                  <span className="font-medium text-[#B45309]">
                                    Tek kanal (1 adet):
                                  </span>
                                  <span className="font-medium text-[#B45309]">
                                    Çift kanal için adedi{' '}
                                    <strong className="text-[#DC2626] font-bold">2</strong> yapın!
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#B45309]">
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                <span>{compat.warnings[0]}</span>
                              </p>
                            )
                          )}
                        </div>
                      </div>

                      {/* Middle: Widened Structured Tabular Spec Columns */}
                      <div
                        className={`hidden @xl:grid gap-2 @3xl:gap-4 shrink-0 text-xs text-zinc-700 ${
                          category === 'cpu'
                            ? 'w-[400px] @2xl:w-[480px] @3xl:w-[560px] @4xl:w-[650px] @5xl:w-[740px] grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_minmax(0,0.75fr)_minmax(0,0.85fr)_minmax(0,0.85fr)_minmax(0,0.85fr)]'
                            : cells.length === 4
                              ? 'w-[270px] @2xl:w-[330px] @3xl:w-[390px] @4xl:w-[460px] @5xl:w-[540px] grid-cols-4'
                              : 'w-[220px] @2xl:w-[270px] @3xl:w-[320px] @4xl:w-[380px] @5xl:w-[450px] grid-cols-3'
                        }`}
                      >
                        {cells.map((val, idx) => {
                          const alignClass =
                            category === 'cpu'
                              ? idx === 2 || idx === 3 || idx === 4 || idx === 5
                                ? 'text-center'
                                : 'text-left'
                              : '';
                          return (
                            <span
                              key={idx}
                              title={val}
                              className={`truncate font-medium text-zinc-800 ${alignClass}`}
                            >
                              {val}
                            </span>
                          );
                        })}
                      </div>

                      {/* Right: Compact 3-Part Price & Coupon Area */}
                      <div className="self-end @xl:self-center shrink-0">
                        <PriceCouponBox
                          itemId={item.id}
                          brand={item.brand}
                          model={item.model}
                          basePrice={unitBasePrice * quantity}
                          displayPrice={displayPrice}
                          quantity={quantity}
                          stockState={trust.stockState}
                          stockCount={trust.stockCount}
                          isSelected={isSelected}
                          isDiscounted={isDiscountedRow}
                          knownLink={productLinks[item.id] || item.akakceUrl}
                          onCardClick={() => onSelect(category, item, false)}
                        />
                      </div>
                    </div>
                  );
                }
              )}
            </div>

            {evaluatedRows.length > visibleLimit && (
              <div className="py-3 px-4 border-t border-zinc-200 bg-zinc-50/70 flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((prev) => prev + 60)}
                  className="px-4 py-1.5 text-xs font-semibold text-zinc-900 bg-white border border-zinc-300 hover:border-zinc-500 rounded-lg cursor-pointer"
                >
                  Daha Fazla Göster ({visibleLimit} / {evaluatedRows.length})
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleLimit(evaluatedRows.length)}
                  className="px-4 py-1.5 text-xs font-medium text-[#1D4ED8] bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                >
                  Tümünü Göster ({evaluatedRows.length})
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
