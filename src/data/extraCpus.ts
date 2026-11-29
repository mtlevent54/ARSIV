import { CpuComponent, CpuSeries, MemoryType, SocketType } from '../types/pc';

interface CpuSpecSeed {
  id: string;
  brand: 'AMD' | 'Intel';
  series: CpuSeries;
  model: string;
  socket: SocketType;
  supportedMemory: MemoryType[];
  cores: number;
  threads: number;
  base: number;
  boost: number;
  tdp: number;
  price: number;
  score: number;
  igpu?: boolean;
  cooler?: boolean;
  ai?: boolean;
  disc?: boolean;
  note?: string;
}

function makeCpu(seed: CpuSpecSeed): CpuComponent {
  const igpu = Boolean(seed.igpu);
  const cooler = Boolean(seed.cooler);
  const query = `${seed.brand} ${seed.model} islemci`;
  const parts = [
    seed.socket,
    seed.supportedMemory.join('/'),
    `${seed.cores}C/${seed.threads}T`,
    `${seed.base.toFixed(1)} / ${seed.boost.toFixed(1)} GHz`,
    seed.note ?? null,
    igpu ? 'Dahili GPU' : null,
    `${seed.tdp}W`,
  ].filter(Boolean);

  return {
    id: seed.id,
    category: 'cpu',
    brand: seed.brand,
    series: seed.series,
    model: seed.model,
    price: seed.price,
    performanceScore: seed.score,
    socket: seed.socket,
    supportedMemory: seed.supportedMemory,
    cores: seed.cores,
    threads: seed.threads,
    baseClockGhz: seed.base,
    boostClockGhz: seed.boost,
    tdpWatts: seed.tdp,
    integratedGraphics: igpu,
    includesStockCooler: cooler,
    ...(seed.disc ? { isDiscounted: true } : {}),
    ...(seed.ai ? { isAiGamingRecommended: true } : {}),
    akakceUrl: `https://www.akakce.com/arama/?q=${encodeURIComponent(query)}`,
    specsSummary: parts.join(' · '),
  };
}

const CPU_SEEDS: CpuSpecSeed[] = [
  // ===================== AMD > AM4 > Ryzen 3 =====================
  { id: 'cpu-r3-1200', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 1200', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 4, base: 3.1, boost: 3.4, tdp: 65, price: 1499, score: 14, cooler: true, disc: true },
  { id: 'cpu-r3-1300x', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 1300X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 4, base: 3.5, boost: 3.7, tdp: 65, price: 1699, score: 16, cooler: true },
  { id: 'cpu-r3-2200g', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 2200G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 4, base: 3.5, boost: 3.7, tdp: 65, price: 1849, score: 17, igpu: true, cooler: true },
  { id: 'cpu-r3-2300x', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 2300X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 4, base: 3.5, boost: 4.0, tdp: 65, price: 1949, score: 18, cooler: true },
  { id: 'cpu-r3-3100', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 3100', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.6, boost: 3.9, tdp: 65, price: 2149, score: 21, cooler: true, disc: true },
  { id: 'cpu-r3-3300x', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 3300X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.8, boost: 4.3, tdp: 65, price: 2499, score: 25, cooler: true },
  { id: 'cpu-r3-4300g', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 4300G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.8, boost: 4.0, tdp: 65, price: 2690, score: 24, igpu: true, cooler: true },
  { id: 'cpu-r3-5300g', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 5300G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 4.0, boost: 4.2, tdp: 65, price: 3190, score: 28, igpu: true, cooler: true },

  // ===================== AMD > AM4 > Ryzen 5 =====================
  { id: 'cpu-r5-1400', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 1400', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.2, boost: 3.4, tdp: 65, price: 1899, score: 19, cooler: true },
  { id: 'cpu-r5-1500x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 1500X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.5, boost: 3.7, tdp: 65, price: 2099, score: 21, cooler: true },
  { id: 'cpu-r5-1600', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 1600', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.2, boost: 3.6, tdp: 65, price: 2390, score: 25, cooler: true },
  { id: 'cpu-r5-1600x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 1600X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.6, boost: 4.0, tdp: 95, price: 2590, score: 27 },
  { id: 'cpu-r5-2400g', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 2400G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.6, boost: 3.9, tdp: 65, price: 2290, score: 22, igpu: true, cooler: true },
  { id: 'cpu-r5-2500x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 2500X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.6, boost: 4.0, tdp: 65, price: 2349, score: 23, cooler: true },
  { id: 'cpu-r5-2600', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 2600', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.4, boost: 3.9, tdp: 65, price: 2790, score: 28, cooler: true },
  { id: 'cpu-r5-2600x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 2600X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.6, boost: 4.2, tdp: 95, price: 3090, score: 30, cooler: true },
  { id: 'cpu-r5-3400g', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 3400G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.7, boost: 4.2, tdp: 65, price: 2890, score: 25, igpu: true, cooler: true },
  { id: 'cpu-r5-3500', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 3500', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 6, base: 3.6, boost: 4.1, tdp: 65, price: 2849, score: 28, cooler: true },
  { id: 'cpu-r5-3500x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 3500X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 6, base: 3.6, boost: 4.1, tdp: 65, price: 3049, score: 30, cooler: true },
  { id: 'cpu-r5-3600', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 3600', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.6, boost: 4.2, tdp: 65, price: 3590, score: 34, cooler: true, disc: true },
  { id: 'cpu-r5-3600x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 3600X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.8, boost: 4.4, tdp: 95, price: 3990, score: 36, cooler: true },
  { id: 'cpu-r5-3600xt', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 3600XT', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.8, boost: 4.5, tdp: 95, price: 4290, score: 38, cooler: true },
  { id: 'cpu-r5-4600g', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 4600G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.7, boost: 4.2, tdp: 65, price: 3890, score: 33, igpu: true, cooler: true, disc: true },
  { id: 'cpu-r5-5600x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 5600X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.7, boost: 4.6, tdp: 65, price: 6290, score: 48, cooler: true, ai: true, disc: true },
  { id: 'cpu-r5-5600g', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 5600G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.9, boost: 4.4, tdp: 65, price: 5490, score: 42, igpu: true, cooler: true, disc: true },
  { id: 'cpu-r5-5600gt', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 5600GT', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.6, boost: 4.6, tdp: 65, price: 5790, score: 44, igpu: true, cooler: true, disc: true },
  { id: 'cpu-r5-5600x3d', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 5600X3D', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.3, boost: 4.4, tdp: 105, price: 8990, score: 63, ai: true, note: '3D V-Cache' },

  // ===================== AMD > AM4 > Ryzen 7 =====================
  { id: 'cpu-r7-1700', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 1700', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.0, boost: 3.7, tdp: 65, price: 2890, score: 30, cooler: true },
  { id: 'cpu-r7-1700x', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 1700X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.4, boost: 3.8, tdp: 95, price: 3090, score: 32 },
  { id: 'cpu-r7-1800x', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 1800X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.6, boost: 4.0, tdp: 95, price: 3390, score: 34 },
  { id: 'cpu-r7-2700', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 2700', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.2, boost: 4.1, tdp: 65, price: 3490, score: 36, cooler: true },
  { id: 'cpu-r7-2700x', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 2700X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.7, boost: 4.3, tdp: 105, price: 3890, score: 39, cooler: true },
  { id: 'cpu-r7-3700x', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 3700X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.6, boost: 4.4, tdp: 65, price: 5190, score: 48, cooler: true },
  { id: 'cpu-r7-3800x', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 3800X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.9, boost: 4.5, tdp: 105, price: 5590, score: 50, cooler: true },
  { id: 'cpu-r7-3800xt', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 3800XT', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.9, boost: 4.7, tdp: 105, price: 5990, score: 52 },
  { id: 'cpu-r7-4700g', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 4700G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.6, boost: 4.4, tdp: 65, price: 5390, score: 46, igpu: true, cooler: true },
  { id: 'cpu-r7-5700', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 5700', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.7, boost: 4.6, tdp: 65, price: 6690, score: 56, cooler: true, disc: true },
  { id: 'cpu-r7-5700g', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 5700G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.8, boost: 4.6, tdp: 65, price: 6890, score: 55, igpu: true, cooler: true, disc: true },
  { id: 'cpu-r7-5700x3d', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 5700X3D', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.0, boost: 4.1, tdp: 105, price: 9890, score: 74, ai: true, disc: true, note: '3D V-Cache' },
  { id: 'cpu-r7-5800x', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 5800X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.8, boost: 4.7, tdp: 105, price: 8990, score: 66, ai: true },
  { id: 'cpu-r7-5800x3d', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 5800X3D', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.4, boost: 4.5, tdp: 105, price: 13490, score: 78, ai: true, note: '3D V-Cache' },
  { id: 'cpu-r7-5800xt', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 5800XT', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.8, boost: 4.8, tdp: 105, price: 9690, score: 68 },

  // ===================== AMD > AM4 > Ryzen 9 =====================
  { id: 'cpu-r9-3900x', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 3900X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 12, threads: 24, base: 3.8, boost: 4.6, tdp: 105, price: 8490, score: 64, cooler: true },
  { id: 'cpu-r9-3900xt', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 3900XT', socket: 'AM4', supportedMemory: ['DDR4'], cores: 12, threads: 24, base: 3.8, boost: 4.7, tdp: 105, price: 9190, score: 66 },
  { id: 'cpu-r9-3950x', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 3950X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 16, threads: 32, base: 3.5, boost: 4.7, tdp: 105, price: 11490, score: 73 },
  { id: 'cpu-r9-5900x', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 5900X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 12, threads: 24, base: 3.7, boost: 4.8, tdp: 105, price: 11790, score: 79, ai: true },
  { id: 'cpu-r9-5900xt', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 5900XT', socket: 'AM4', supportedMemory: ['DDR4'], cores: 16, threads: 32, base: 3.3, boost: 4.8, tdp: 105, price: 13290, score: 83 },
  { id: 'cpu-r9-5950x', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 5950X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 16, threads: 32, base: 3.4, boost: 4.9, tdp: 105, price: 15890, score: 86 },

  // ===================== AMD > AM5 > Ryzen 3 / 5 / 7 / 9 =====================
  { id: 'cpu-r3-8300g', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 8300G', socket: 'AM5', supportedMemory: ['DDR5'], cores: 4, threads: 8, base: 3.4, boost: 4.9, tdp: 65, price: 5490, score: 42, igpu: true, cooler: true, disc: true },
  { id: 'cpu-r5-7600x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 7600X', socket: 'AM5', supportedMemory: ['DDR5'], cores: 6, threads: 12, base: 4.7, boost: 5.3, tdp: 105, price: 8290, score: 69, igpu: true, ai: true, disc: true },
  { id: 'cpu-r5-8500g', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 8500G', socket: 'AM5', supportedMemory: ['DDR5'], cores: 6, threads: 12, base: 3.5, boost: 5.0, tdp: 65, price: 6490, score: 52, igpu: true, cooler: true, disc: true },
  { id: 'cpu-r5-8600g', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 8600G', socket: 'AM5', supportedMemory: ['DDR5'], cores: 6, threads: 12, base: 4.3, boost: 5.0, tdp: 65, price: 7890, score: 58, igpu: true, cooler: true, disc: true },
  { id: 'cpu-r5-9600x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 9600X', socket: 'AM5', supportedMemory: ['DDR5'], cores: 6, threads: 12, base: 3.9, boost: 5.4, tdp: 65, price: 9690, score: 75, igpu: true, ai: true, disc: true },
  { id: 'cpu-r5-9600x3d', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 9600X3D', socket: 'AM5', supportedMemory: ['DDR5'], cores: 6, threads: 12, base: 3.9, boost: 5.1, tdp: 65, price: 13490, score: 84, igpu: true, ai: true, note: '3D V-Cache' },
  { id: 'cpu-r5-9650x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 9650X', socket: 'AM5', supportedMemory: ['DDR5'], cores: 6, threads: 12, base: 4.1, boost: 5.5, tdp: 65, price: 10990, score: 77, igpu: true },
  { id: 'cpu-r7-7700', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 7700', socket: 'AM5', supportedMemory: ['DDR5'], cores: 8, threads: 16, base: 3.8, boost: 5.3, tdp: 65, price: 10690, score: 74, igpu: true, cooler: true },
  { id: 'cpu-r7-8700g', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 8700G', socket: 'AM5', supportedMemory: ['DDR5'], cores: 8, threads: 16, base: 4.2, boost: 5.1, tdp: 65, price: 11890, score: 68, igpu: true, cooler: true },
  { id: 'cpu-r7-9700x', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 9700X', socket: 'AM5', supportedMemory: ['DDR5'], cores: 8, threads: 16, base: 3.8, boost: 5.5, tdp: 65, price: 13990, score: 85, igpu: true, ai: true },
  { id: 'cpu-r7-9750x', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 9750X', socket: 'AM5', supportedMemory: ['DDR5'], cores: 8, threads: 16, base: 4.0, boost: 5.6, tdp: 105, price: 15890, score: 87, igpu: true },
  { id: 'cpu-r7-9850x3d', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 9850X3D', socket: 'AM5', supportedMemory: ['DDR5'], cores: 8, threads: 16, base: 4.7, boost: 5.6, tdp: 120, price: 24990, score: 99, igpu: true, ai: true, note: '3D V-Cache' },
  { id: 'cpu-r9-7900', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 7900', socket: 'AM5', supportedMemory: ['DDR5'], cores: 12, threads: 24, base: 3.7, boost: 5.4, tdp: 65, price: 14790, score: 86, igpu: true, cooler: true },
  { id: 'cpu-r9-7900x', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 7900X', socket: 'AM5', supportedMemory: ['DDR5'], cores: 12, threads: 24, base: 4.7, boost: 5.6, tdp: 170, price: 15690, score: 89, igpu: true },
  { id: 'cpu-r9-7900x3d', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 7900X3D', socket: 'AM5', supportedMemory: ['DDR5'], cores: 12, threads: 24, base: 4.4, boost: 5.6, tdp: 120, price: 18490, score: 92, igpu: true, ai: true, note: '3D V-Cache' },
  { id: 'cpu-r9-7950x', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 7950X', socket: 'AM5', supportedMemory: ['DDR5'], cores: 16, threads: 32, base: 4.5, boost: 5.7, tdp: 170, price: 20490, score: 95, igpu: true },
  { id: 'cpu-r9-7950x3d', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 7950X3D', socket: 'AM5', supportedMemory: ['DDR5'], cores: 16, threads: 32, base: 4.2, boost: 5.7, tdp: 120, price: 23490, score: 97, igpu: true, ai: true, note: '3D V-Cache' },
  { id: 'cpu-r9-9900x', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 9900X', socket: 'AM5', supportedMemory: ['DDR5'], cores: 12, threads: 24, base: 4.4, boost: 5.6, tdp: 120, price: 18990, score: 93, igpu: true, ai: true },
  { id: 'cpu-r9-9900x3d', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 9900X3D', socket: 'AM5', supportedMemory: ['DDR5'], cores: 12, threads: 24, base: 4.4, boost: 5.5, tdp: 120, price: 24490, score: 96, igpu: true, ai: true, note: '3D V-Cache' },
  { id: 'cpu-r9-9950x3d', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 9950X3D', socket: 'AM5', supportedMemory: ['DDR5'], cores: 16, threads: 32, base: 4.3, boost: 5.7, tdp: 170, price: 31490, score: 100, igpu: true, ai: true, note: '3D V-Cache' },
  { id: 'cpu-r9-9950x3d2', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 9950X3D2 Dual Edition', socket: 'AM5', supportedMemory: ['DDR5'], cores: 16, threads: 32, base: 4.3, boost: 5.7, tdp: 170, price: 37990, score: 100, igpu: true, ai: true, note: '208 MB Dual 3D V-Cache' },

  // ===================== Intel > Core i3 =====================
  { id: 'cpu-i3-8100', brand: 'Intel', series: 'Core i3', model: 'Core i3-8100', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 4, threads: 4, base: 3.6, boost: 3.6, tdp: 65, price: 1490, score: 14, igpu: true, cooler: true },
  { id: 'cpu-i3-8350k', brand: 'Intel', series: 'Core i3', model: 'Core i3-8350K', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 4, threads: 4, base: 4.0, boost: 4.0, tdp: 91, price: 1790, score: 17, igpu: true },
  { id: 'cpu-i3-9100f', brand: 'Intel', series: 'Core i3', model: 'Core i3-9100F', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 4, threads: 4, base: 3.6, boost: 4.2, tdp: 65, price: 1690, score: 18, cooler: true },
  { id: 'cpu-i3-10100f', brand: 'Intel', series: 'Core i3', model: 'Core i3-10100F', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.6, boost: 4.3, tdp: 65, price: 2290, score: 24, cooler: true, disc: true },
  { id: 'cpu-i3-13100f', brand: 'Intel', series: 'Core i3', model: 'Core i3-13100F', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 4, threads: 8, base: 3.4, boost: 4.5, tdp: 58, price: 4390, score: 36, cooler: true, disc: true },
  { id: 'cpu-i3-14100f', brand: 'Intel', series: 'Core i3', model: 'Core i3-14100F', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 4, threads: 8, base: 3.5, boost: 4.7, tdp: 58, price: 4790, score: 40, cooler: true, disc: true },

  // ===================== Intel > Core i5 =====================
  { id: 'cpu-i5-8400', brand: 'Intel', series: 'Core i5', model: 'Core i5-8400', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 6, threads: 6, base: 2.8, boost: 4.0, tdp: 65, price: 2190, score: 22, igpu: true, cooler: true },
  { id: 'cpu-i5-8500', brand: 'Intel', series: 'Core i5', model: 'Core i5-8500', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 6, threads: 6, base: 3.0, boost: 4.1, tdp: 65, price: 2390, score: 24, igpu: true, cooler: true },
  { id: 'cpu-i5-8600', brand: 'Intel', series: 'Core i5', model: 'Core i5-8600', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 6, threads: 6, base: 3.1, boost: 4.3, tdp: 65, price: 2590, score: 25, igpu: true, cooler: true },
  { id: 'cpu-i5-8600k', brand: 'Intel', series: 'Core i5', model: 'Core i5-8600K', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 6, threads: 6, base: 3.6, boost: 4.3, tdp: 95, price: 2890, score: 27, igpu: true },
  { id: 'cpu-i5-9400f', brand: 'Intel', series: 'Core i5', model: 'Core i5-9400F', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 6, threads: 6, base: 2.9, boost: 4.1, tdp: 65, price: 2490, score: 26, cooler: true },
  { id: 'cpu-i5-9600k', brand: 'Intel', series: 'Core i5', model: 'Core i5-9600K', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 6, threads: 6, base: 3.7, boost: 4.6, tdp: 95, price: 3190, score: 31, igpu: true },
  { id: 'cpu-i5-10400f', brand: 'Intel', series: 'Core i5', model: 'Core i5-10400F', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 2.9, boost: 4.3, tdp: 65, price: 3290, score: 34, cooler: true, disc: true },
  { id: 'cpu-i5-10600k', brand: 'Intel', series: 'Core i5', model: 'Core i5-10600K', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 4.1, boost: 4.8, tdp: 125, price: 4290, score: 40, igpu: true },
  { id: 'cpu-i5-11400f', brand: 'Intel', series: 'Core i5', model: 'Core i5-11400F', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 2.6, boost: 4.4, tdp: 65, price: 3990, score: 42, cooler: true, disc: true },
  { id: 'cpu-i5-11600k', brand: 'Intel', series: 'Core i5', model: 'Core i5-11600K', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.9, boost: 4.9, tdp: 125, price: 4990, score: 46, igpu: true },
  { id: 'cpu-i5-12600k', brand: 'Intel', series: 'Core i5', model: 'Core i5-12600K', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 10, threads: 16, base: 3.7, boost: 4.9, tdp: 125, price: 7890, score: 62, igpu: true, ai: true, disc: true },
  { id: 'cpu-i5-13400f', brand: 'Intel', series: 'Core i5', model: 'Core i5-13400F', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 10, threads: 16, base: 2.5, boost: 4.6, tdp: 65, price: 6290, score: 56, cooler: true, disc: true },
  { id: 'cpu-i5-13600k', brand: 'Intel', series: 'Core i5', model: 'Core i5-13600K', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 14, threads: 20, base: 3.5, boost: 5.1, tdp: 125, price: 10790, score: 72, igpu: true, ai: true },

  // ===================== Intel > Core i7 =====================
  { id: 'cpu-i7-8700', brand: 'Intel', series: 'Core i7', model: 'Core i7-8700', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.2, boost: 4.6, tdp: 65, price: 3490, score: 33, igpu: true, cooler: true },
  { id: 'cpu-i7-8700k', brand: 'Intel', series: 'Core i7', model: 'Core i7-8700K', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.7, boost: 4.7, tdp: 95, price: 3890, score: 36, igpu: true },
  { id: 'cpu-i7-9700k', brand: 'Intel', series: 'Core i7', model: 'Core i7-9700K', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 8, threads: 8, base: 3.6, boost: 4.9, tdp: 95, price: 4790, score: 42, igpu: true },
  { id: 'cpu-i7-10700k', brand: 'Intel', series: 'Core i7', model: 'Core i7-10700K', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.8, boost: 5.1, tdp: 125, price: 6490, score: 52, igpu: true },
  { id: 'cpu-i7-11700k', brand: 'Intel', series: 'Core i7', model: 'Core i7-11700K', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.6, boost: 5.0, tdp: 125, price: 7290, score: 56, igpu: true },
  { id: 'cpu-i7-12700k', brand: 'Intel', series: 'Core i7', model: 'Core i7-12700K', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 12, threads: 20, base: 3.6, boost: 5.0, tdp: 125, price: 11290, score: 74, igpu: true },
  { id: 'cpu-i7-13700k', brand: 'Intel', series: 'Core i7', model: 'Core i7-13700K', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 16, threads: 24, base: 3.4, boost: 5.4, tdp: 125, price: 14990, score: 83, igpu: true, ai: true },

  // ===================== Intel > Core i9 =====================
  { id: 'cpu-i9-9900k', brand: 'Intel', series: 'Core i9', model: 'Core i9-9900K', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.6, boost: 5.0, tdp: 95, price: 6990, score: 52, igpu: true },
  { id: 'cpu-i9-9900ks', brand: 'Intel', series: 'Core i9', model: 'Core i9-9900KS', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 4.0, boost: 5.0, tdp: 127, price: 7890, score: 54, igpu: true },
  { id: 'cpu-i9-10900k', brand: 'Intel', series: 'Core i9', model: 'Core i9-10900K', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 10, threads: 20, base: 3.7, boost: 5.3, tdp: 125, price: 8990, score: 62, igpu: true },
  { id: 'cpu-i9-11900k', brand: 'Intel', series: 'Core i9', model: 'Core i9-11900K', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.5, boost: 5.3, tdp: 125, price: 8690, score: 61, igpu: true },
  { id: 'cpu-i9-12900k', brand: 'Intel', series: 'Core i9', model: 'Core i9-12900K', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 16, threads: 24, base: 3.2, boost: 5.2, tdp: 125, price: 14990, score: 82, igpu: true },
  { id: 'cpu-i9-13900k', brand: 'Intel', series: 'Core i9', model: 'Core i9-13900K', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 24, threads: 32, base: 3.0, boost: 5.8, tdp: 125, price: 19990, score: 90, igpu: true, ai: true },
  { id: 'cpu-i9-13900ks', brand: 'Intel', series: 'Core i9', model: 'Core i9-13900KS', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 24, threads: 32, base: 3.2, boost: 6.0, tdp: 150, price: 22990, score: 92, igpu: true },
  { id: 'cpu-i9-14900k', brand: 'Intel', series: 'Core i9', model: 'Core i9-14900K', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 24, threads: 32, base: 3.2, boost: 6.0, tdp: 125, price: 21490, score: 93, igpu: true, ai: true },
  { id: 'cpu-i9-14900ks', brand: 'Intel', series: 'Core i9', model: 'Core i9-14900KS', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 24, threads: 32, base: 3.2, boost: 6.2, tdp: 150, price: 26990, score: 96, igpu: true, ai: true },

  // ===================== Intel > Core Ultra (LGA1851) =====================
  { id: 'cpu-u5-250k-plus', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 5 250K Plus', socket: 'LGA1851', supportedMemory: ['DDR5'], cores: 14, threads: 14, base: 4.2, boost: 5.3, tdp: 125, price: 11890, score: 80, igpu: true, note: 'NPU' },
  { id: 'cpu-u7-270k-plus', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 7 270K Plus', socket: 'LGA1851', supportedMemory: ['DDR5'], cores: 20, threads: 20, base: 3.9, boost: 5.6, tdp: 125, price: 18290, score: 93, igpu: true, ai: true, note: 'NPU' },
  { id: 'cpu-u9-285k', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 9 285K', socket: 'LGA1851', supportedMemory: ['DDR5'], cores: 24, threads: 24, base: 3.7, boost: 5.7, tdp: 125, price: 24990, score: 97, igpu: true, ai: true, note: 'NPU' },
  { id: 'cpu-u9-290k-plus', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 9 290K Plus', socket: 'LGA1851', supportedMemory: ['DDR5'], cores: 24, threads: 24, base: 3.8, boost: 5.8, tdp: 125, price: 27990, score: 99, igpu: true, ai: true, note: 'NPU' },

  // ===================== Intel > Core Ultra (LGA1954) =====================
  { id: 'cpu-u5-4650k', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 5 4650K', socket: 'LGA1954', supportedMemory: ['DDR5'], cores: 22, threads: 22, base: 3.9, boost: 5.1, tdp: 125, price: 12990, score: 86, igpu: true, note: '30 MB L3 · DDR5-8000' },
  { id: 'cpu-u5-4650kf', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 5 4650KF', socket: 'LGA1954', supportedMemory: ['DDR5'], cores: 22, threads: 22, base: 3.9, boost: 5.1, tdp: 125, price: 12190, score: 86, igpu: false, note: '30 MB L3 · DDR5-8000' },
  { id: 'cpu-u7-4850k', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 7 4850K', socket: 'LGA1954', supportedMemory: ['DDR5'], cores: 28, threads: 28, base: 3.8, boost: 5.5, tdp: 125, price: 19490, score: 94, igpu: true, ai: true, note: '36 MB L3 · DDR5-8000' },
  { id: 'cpu-u7-4870k-bfc', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 7 4870K BFC', socket: 'LGA1954', supportedMemory: ['DDR5'], cores: 28, threads: 28, base: 3.8, boost: 5.6, tdp: 125, price: 21490, score: 96, igpu: true, ai: true, note: 'BFC · DDR5-8000' },
  { id: 'cpu-u9-4900-bfc', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 9 4900 BFC', socket: 'LGA1954', supportedMemory: ['DDR5'], cores: 22, threads: 22, base: 3.6, boost: 5.4, tdp: 65, price: 24990, score: 95, igpu: true, ai: true, cooler: true, note: '120 MB L3 · BFC · DDR5-8000' },
  { id: 'cpu-u9-4950k', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 9 4950K', socket: 'LGA1954', supportedMemory: ['DDR5'], cores: 36, threads: 36, base: 3.7, boost: 5.7, tdp: 125, price: 29990, score: 99, igpu: true, ai: true, note: '48 MB L3 · DDR5-8000' },
  { id: 'cpu-u9-4970k-bfc', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 9 4970K BFC', socket: 'LGA1954', supportedMemory: ['DDR5'], cores: 36, threads: 36, base: 3.7, boost: 5.8, tdp: 150, price: 33990, score: 100, igpu: true, ai: true, note: 'BFC · DDR5-8000' },
];

export const EXTRA_CPUS: CpuComponent[] = CPU_SEEDS.map(makeCpu);
