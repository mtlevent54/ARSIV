export type ComponentCategory =
  | 'cpu'
  | 'motherboard'
  | 'ram'
  | 'gpu'
  | 'storage'
  | 'psu'
  | 'cooler'
  | 'case';

export type ExtraCategory =
  | 'monitor'
  | 'gaming-gear'
  | 'gaming-furniture'
  | 'accessories'
  | 'keyboard'
  | 'mouse'
  | 'headset'
  | 'mousepad'
  | 'headset-stand'
  | 'microphone'
  | 'wireless-adapter'
  | 'hdd'
  | 'external-drive'
  | 'case-fan'
  | 'ups'
  | 'os';

export type AnyCategory = ComponentCategory | ExtraCategory;

export type MemoryType = 'DDR4' | 'DDR5';
export type MemoryPreference = 'ALL' | 'DDR4' | 'DDR5';
export type SocketType =
  | 'AM4'
  | 'AM5'
  | 'LGA1151'
  | 'LGA1200'
  | 'LGA1700'
  | 'LGA1851'
  | 'LGA1954';
export type FormFactor = 'ATX' | 'mATX' | 'ITX';
export type UsageProfile = 'gaming' | 'workstation' | 'office';
export type CpuSeries =
  | 'Ryzen 3'
  | 'Ryzen 5'
  | 'Ryzen 7'
  | 'Ryzen 9'
  | 'Core i3'
  | 'Core i5'
  | 'Core i7'
  | 'Core i9'
  | 'Core Ultra';
export type CpuPackageType = 'Kutulu' | 'Kutusuz';

export interface BaseComponent {
  id: string;
  category: AnyCategory;
  brand: string;
  model: string;
  price: number; // Base TRY
  performanceScore: number; // 1 - 100 relative tier score for smart matching
  specsSummary: string;
  akakceUrl?: string;
  imageUrl?: string;
  isDiscounted?: boolean;
  isAiGamingRecommended?: boolean;
}

export interface CpuComponent extends BaseComponent {
  category: 'cpu';
  socket: SocketType;
  series: CpuSeries;
  supportedMemory: MemoryType[];
  cores: number;
  threads: number;
  baseClockGhz: number;
  boostClockGhz: number;
  l3CacheMb: number;
  tdpWatts: number;
  integratedGraphics: boolean;
  includesStockCooler: boolean;
  packageType?: CpuPackageType;
}

export interface MotherboardComponent extends BaseComponent {
  category: 'motherboard';
  socket: SocketType;
  memoryType: MemoryType;
  formFactor: FormFactor;
  chipset: string;
  memorySlots: number;
  maxMemoryGb: number;
  m2Slots: number;
  pcieGen: 3 | 4 | 5;
  wifi: boolean;
}

export interface RamComponent extends BaseComponent {
  category: 'ram';
  memoryType: MemoryType;
  capacityGb: number;
  modules: number;
  speedMhz: number;
  casLatency: number;
  quantity?: number;
}

export interface GpuComponent extends BaseComponent {
  category: 'gpu';
  chipsetVendor: 'NVIDIA' | 'AMD' | 'Intel';
  vramGb: number;
  vramType: string;
  tdpWatts: number;
  recommendedPsuWatts: number;
  lengthMm: number;
  pcieGen: 4 | 5;
}

export interface StorageComponent extends BaseComponent {
  category: 'storage';
  capacityGb: number;
  interfaceType: 'NVMe PCIe 3.0' | 'NVMe PCIe 4.0' | 'NVMe PCIe 5.0';
  readSpeedMb: number;
  writeSpeedMb: number;
}

export interface PsuComponent extends BaseComponent {
  category: 'psu';
  wattage: number;
  efficiency: '80+ Bronze' | '80+ Gold' | '80+ Platinum' | '80+ Titanium';
  modular: 'Tam Modüler' | 'Yarı Modüler' | 'Sabit Kablolu';
  atx3Standard: boolean;
}

export interface CoolerComponent extends BaseComponent {
  category: 'cooler';
  coolerType: 'Hava Soğutma' | 'Sıvı Soğutma';
  heightMm: number;
  radiatorMm: number;
  supportedSockets: SocketType[];
  maxTdpWatts: number;
}

export interface CaseComponent extends BaseComponent {
  category: 'case';
  supportedFormFactors: FormFactor[];
  maxGpuLengthMm: number;
  maxCoolerHeightMm: number;
  maxRadiatorMm: number;
  includedFans: number;
}

export interface ExtraComponent extends BaseComponent {
  category: ExtraCategory;
  specCol1: string;
  specCol2: string;
  specCol3: string;
}

export type PcComponent =
  | CpuComponent
  | MotherboardComponent
  | RamComponent
  | GpuComponent
  | StorageComponent
  | PsuComponent
  | CoolerComponent
  | CaseComponent;

export type AnyComponent = PcComponent | ExtraComponent;

export type ExtraSelections = Partial<Record<ExtraCategory, ExtraComponent>>;

export interface PcBuild {
  cpu: CpuComponent | null;
  motherboard: MotherboardComponent | null;
  ram: RamComponent | null;
  gpu: GpuComponent | null;
  storage: StorageComponent | null;
  psu: PsuComponent | null;
  cooler: CoolerComponent | null;
  case: CaseComponent | null;
}

export interface CompatibilityCheckItem {
  compatible: boolean;
  reasons: string[];
  warnings: string[];
}

export interface CompatibilityCheckRule {
  id: string;
  label: string;
  status: 'pass' | 'warning' | 'error' | 'pending';
  detail: string;
}

export interface BuildEvaluation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  rules: CompatibilityCheckRule[];
  totalPrice: number;
  estimatedWattage: number;
  recommendedPsuWatts: number;
  selectedCount: number;
  detectedMemoryType: MemoryType | null;
}

export interface SavedBuild {
  id: string;
  name: string;
  createdAt: string;
  memoryType: MemoryType | 'Karışık' | 'Belirsiz';
  totalPrice: number;
  estimatedWattage: number;
  componentIds: Partial<Record<ComponentCategory, string>>;
  ramQuantity?: number;
}
