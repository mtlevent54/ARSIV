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
  l3CacheMb?: number;
  tdp: number;
  price: number;
  score: number;
  igpu?: boolean;
  cooler?: boolean;
  ai?: boolean;
  disc?: boolean;
  akakceUrl?: string;
  note?: string;
}

function makeCpu(seed: CpuSpecSeed): CpuComponent {
  const igpu = Boolean(seed.igpu);
  const cooler = Boolean(seed.cooler);
  const query = `${seed.brand} ${seed.model} islemci`;
  const l3 =
    seed.l3CacheMb ??
    (seed.note?.includes('100MB')
      ? 100
      : seed.note?.includes('208 MB')
        ? 208
        : seed.note?.includes('120 MB')
          ? 120
          : seed.series.includes('9') || seed.series.includes('900') || seed.cores >= 16
            ? 64
            : seed.cores >= 8
              ? 32
              : 16);
  const parts = [
    seed.socket,
    seed.supportedMemory.join('/'),
    `${seed.cores}C/${seed.threads}T`,
    `${seed.base.toFixed(1)} GHz`,
    `${seed.boost.toFixed(1)} GHz`,
    `${l3} MB L3`,
    seed.note ?? null,
    igpu ? 'Dahili GPU' : null,
    `${seed.tdp}W`,
  ].filter(Boolean);

  const imageUrl = `/assets/products/cpu/${seed.id}.jpg`;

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
    l3CacheMb: l3,
    tdpWatts: seed.tdp,
    integratedGraphics: igpu,
    includesStockCooler: cooler,
    ...(seed.disc && seed.price > 0 ? { isDiscounted: true } : {}),
    ...(seed.ai ? { isAiGamingRecommended: true } : {}),
    akakceUrl: seed.akakceUrl ?? `https://www.akakce.com/arama/?q=${encodeURIComponent(query)}`,
    imageUrl,
    specsSummary: parts.join(' · '),
  };
}

const CPU_SEEDS: CpuSpecSeed[] = [
  // ===================== AMD > AM4 > Ryzen 3 =====================
  { id: 'cpu-r3-1200', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 1200', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 4, base: 3.1, boost: 3.4, tdp: 65, price: 3563, score: 14, cooler: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-3-1200-dort-cekirdek-3-10-ghz-fiyati,95664103.html' },
  { id: 'cpu-r3-1300x', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 1300X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 4, base: 3.5, boost: 3.7, tdp: 65, price: 0, score: 16, cooler: true },
  { id: 'cpu-r3-2200g', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 2200G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 4, base: 3.5, boost: 3.7, tdp: 65, price: 0, score: 17, igpu: true, cooler: true },
  { id: 'cpu-r3-2300x', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 2300X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 4, base: 3.5, boost: 4.0, tdp: 65, price: 0, score: 18, cooler: true },
  { id: 'cpu-r3-3100', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 3100', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.6, boost: 3.9, tdp: 65, price: 0, score: 21, cooler: true, disc: true },
  { id: 'cpu-r3-3300x', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 3300X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.8, boost: 4.3, tdp: 65, price: 13950, score: 25, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-3-3300x-dort-cekirdek-3-80-ghz-fiyati,710752248.html' },
  { id: 'cpu-r3-4300g', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 4300G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.8, boost: 4.0, tdp: 65, price: 33400, score: 24, igpu: true, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-3-4300g-dort-cekirdek-3-80-ghz-fiyati,389019927.html' },
  { id: 'cpu-r3-5300g', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 5300G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 4.0, boost: 4.2, tdp: 65, price: 0, score: 28, igpu: true, cooler: true },

  // ===================== AMD > AM4 > Ryzen 5 =====================
  { id: 'cpu-r5-1400', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 1400', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.2, boost: 3.4, tdp: 65, price: 0, score: 19, cooler: true },
  { id: 'cpu-r5-1500x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 1500X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.5, boost: 3.7, tdp: 65, price: 0, score: 21, cooler: true },
  { id: 'cpu-r5-1600', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 1600', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.2, boost: 3.6, tdp: 65, price: 13570, score: 25, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-5-1600-alti-cekirdek-3-20-ghz-kutusuz-fiyati,672755116.html' },
  { id: 'cpu-r5-1600x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 1600X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.6, boost: 4.0, tdp: 95, price: 0, score: 27 },
  { id: 'cpu-r5-2400g', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 2400G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.6, boost: 3.9, tdp: 65, price: 0, score: 22, igpu: true, cooler: true },
  { id: 'cpu-r5-2500x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 2500X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.6, boost: 4.0, tdp: 65, price: 0, score: 23, cooler: true },
  { id: 'cpu-r5-2600', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 2600', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.4, boost: 3.9, tdp: 65, price: 2950, score: 28, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-5-2600-alti-cekirdek-3-40-ghz-kutusuz-fiyati,658568809.html' },
  { id: 'cpu-r5-2600x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 2600X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.6, boost: 4.2, tdp: 95, price: 29479, score: 30, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-5-2600x-alti-cekirdek-3-60-ghz-fiyati,253512039.html' },
  { id: 'cpu-r5-3400g', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 3400G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.7, boost: 4.2, tdp: 65, price: 3169, score: 25, igpu: true, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-5-3400g-dort-cekirdek-3-70-ghz-fiyati,505108704.html' },
  { id: 'cpu-r5-3500', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 3500', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 6, base: 3.6, boost: 4.1, tdp: 65, price: 0, score: 28, cooler: true },
  { id: 'cpu-r5-3500x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 3500X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 6, base: 3.6, boost: 4.1, tdp: 65, price: 14816, score: 30, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-5-3500x-alti-cekirdek-3-6-ghz-fiyati,640847496.html' },
  { id: 'cpu-r5-3600', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 3600', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.6, boost: 4.2, tdp: 65, price: 5050, score: 34, cooler: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-5-3600-alti-cekirdek-3-60-ghz-fiyati,505108780.html' },
  { id: 'cpu-r5-3600x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 3600X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.8, boost: 4.4, tdp: 95, price: 0, score: 36, cooler: true },
  { id: 'cpu-r5-3600xt', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 3600XT', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.8, boost: 4.5, tdp: 95, price: 0, score: 38, cooler: true },
  { id: 'cpu-r5-4600g', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 4600G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.7, boost: 4.2, tdp: 65, price: 34975, score: 33, igpu: true, cooler: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-5-4600g-alti-cekirdek-3-7-ghz-fiyati,1881952331.html' },
  { id: 'cpu-r5-5600x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 5600X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.7, boost: 4.6, tdp: 65, price: 6719, score: 48, cooler: true, ai: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-5-5600x-alti-cekirdek-3-70-ghz-fiyati,874451068.html' },
  { id: 'cpu-r5-5600g', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 5600G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.9, boost: 4.4, tdp: 65, price: 12230, score: 42, igpu: true, cooler: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-5-5600g-alti-cekirdek-3-90-ghz-kutusuz-fanli-fiyati,632272258.html' },
  { id: 'cpu-r5-5600gt', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 5600GT', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.6, boost: 4.6, tdp: 65, price: 19199, score: 44, igpu: true, cooler: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-5-5600gt-alti-cekirdek-3-6-ghz-fiyati,534117236.html' },
  { id: 'cpu-r5-5600x3d', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 5600X3D', socket: 'AM4', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.3, boost: 4.4, tdp: 105, price: 0, score: 63, ai: true, note: '3D V-Cache' },

  // ===================== AMD > AM4 > Ryzen 7 =====================
  { id: 'cpu-r7-1700', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 1700', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.0, boost: 3.7, tdp: 65, price: 3950, score: 30, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-7-1700-sekiz-cekirdek-3-00-ghz-fiyati,53436945.html' },
  { id: 'cpu-r7-1700x', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 1700X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.4, boost: 3.8, tdp: 95, price: 14850, score: 32, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-7-1700x-sekiz-cekirdek-3-40-ghz-kutusuz-fiyati,53436940.html' },
  { id: 'cpu-r7-1800x', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 1800X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.6, boost: 4.0, tdp: 95, price: 0, score: 34 },
  { id: 'cpu-r7-2700', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 2700', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.2, boost: 4.1, tdp: 65, price: 30844, score: 36, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-7-2700-sekiz-cekirdek-3-2ghz-fiyati,253558034.html' },
  { id: 'cpu-r7-2700x', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 2700X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.7, boost: 4.3, tdp: 105, price: 41475, score: 39, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-7-2700x-sekiz-cekirdek-3-7-ghz-fiyati,253214179.html' },
  { id: 'cpu-r7-3700x', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 3700X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.6, boost: 4.4, tdp: 65, price: 7768, score: 48, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-7-3700x-sekiz-cekirdek-3-60-ghz-kutulu-fiyati,676131272.html' },
  { id: 'cpu-r7-3800x', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 3800X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.9, boost: 4.5, tdp: 105, price: 0, score: 50, cooler: true },
  { id: 'cpu-r7-3800xt', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 3800XT', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.9, boost: 4.7, tdp: 105, price: 29176, score: 52, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-7-3800xt-sekiz-cekirdek-3-90-ghz-fiyati,749006734.html' },
  { id: 'cpu-r7-4700g', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 4700G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.6, boost: 4.4, tdp: 65, price: 0, score: 46, igpu: true, cooler: true },
  { id: 'cpu-r7-5700', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 5700', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.7, boost: 4.6, tdp: 65, price: 6466, score: 56, cooler: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-7-5700-8-cekirdek-3-7-ghz-fiyati,534389886.html' },
  { id: 'cpu-r7-5700g', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 5700G', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.8, boost: 4.6, tdp: 65, price: 11717, score: 55, igpu: true, cooler: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-7-5700g-sekiz-cekirdek-3-80-ghz-fiyati,1313735481.html' },
  { id: 'cpu-r7-5700x3d', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 5700X3D', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.0, boost: 4.1, tdp: 105, price: 0, score: 74, ai: true, disc: true, note: '3D V-Cache' },
  { id: 'cpu-r7-5800x', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 5800X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.8, boost: 4.7, tdp: 105, price: 12899, score: 66, ai: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-7-5800x-sekiz-cekirdek-3-80-ghz-kutulu-fiyati,1006192056.html' },
  { id: 'cpu-r7-5800x3d', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 5800X3D', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.4, boost: 4.5, tdp: 105, price: 20899, score: 78, ai: true, note: '3D V-Cache', akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-7-5800x3d-3-40ghz-8-cekirdek-100mb-onbellek-soket-am4-fiyati,1863582320.html' },
  { id: 'cpu-r7-5800xt', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 5800XT', socket: 'AM4', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.8, boost: 4.8, tdp: 105, price: 17440, score: 68, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-7-5800xt-sekiz-cekirdek-3-8-ghz-fiyati,741960618.html' },

  // ===================== AMD > AM4 > Ryzen 9 =====================
  { id: 'cpu-r9-3900x', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 3900X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 12, threads: 24, base: 3.8, boost: 4.6, tdp: 105, price: 0, score: 64, cooler: true },
  { id: 'cpu-r9-3900xt', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 3900XT', socket: 'AM4', supportedMemory: ['DDR4'], cores: 12, threads: 24, base: 3.8, boost: 4.7, tdp: 105, price: 0, score: 66 },
  { id: 'cpu-r9-3950x', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 3950X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 16, threads: 32, base: 3.5, boost: 4.7, tdp: 105, price: 0, score: 73 },
  { id: 'cpu-r9-5900x', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 5900X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 12, threads: 24, base: 3.7, boost: 4.8, tdp: 105, price: 31999, score: 79, ai: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-9-5900x-on-iki-cekirdek-3-70-ghz-fiyati,886166250.html' },
  { id: 'cpu-r9-5900xt', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 5900XT', socket: 'AM4', supportedMemory: ['DDR4'], cores: 16, threads: 32, base: 3.3, boost: 4.8, tdp: 105, price: 0, score: 83 },
  { id: 'cpu-r9-5950x', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 5950X', socket: 'AM4', supportedMemory: ['DDR4'], cores: 16, threads: 32, base: 3.4, boost: 4.9, tdp: 105, price: 33750, score: 86, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-9-5950x-on-alti-cekirdek-3-40-ghz-fiyati,883497473.html' },

  // ===================== AMD > AM5 > Ryzen 3 / 5 / 7 / 9 =====================
  { id: 'cpu-r3-8300g', brand: 'AMD', series: 'Ryzen 3', model: 'Ryzen 3 8300G', socket: 'AM5', supportedMemory: ['DDR5'], cores: 4, threads: 8, base: 3.4, boost: 4.9, tdp: 65, price: 0, score: 42, igpu: true, cooler: true, disc: true },
  { id: 'cpu-r5-7600x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 7600X', socket: 'AM5', supportedMemory: ['DDR5'], cores: 6, threads: 12, base: 4.7, boost: 5.3, tdp: 105, price: 8094, score: 69, igpu: true, ai: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-5-7600x-alti-cekirdek-4-7-ghz-fiyati,2120992208.html' },
  { id: 'cpu-r5-8500g', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 8500G', socket: 'AM5', supportedMemory: ['DDR5'], cores: 6, threads: 12, base: 3.5, boost: 5.0, tdp: 65, price: 8178, score: 52, igpu: true, cooler: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-5-8500g-alti-cekirdek-3-5-ghz-fiyati,534505061.html' },
  { id: 'cpu-r5-8600g', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 8600G', socket: 'AM5', supportedMemory: ['DDR5'], cores: 6, threads: 12, base: 4.3, boost: 5.0, tdp: 65, price: 8999, score: 58, igpu: true, cooler: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-5-8600g-alti-cekirdek-4-30-ghz-fiyati,534506497.html' },
  { id: 'cpu-r5-9600x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 9600X', socket: 'AM5', supportedMemory: ['DDR5'], cores: 6, threads: 12, base: 3.9, boost: 5.4, tdp: 65, price: 9582, score: 75, igpu: true, ai: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-5-9600x-alti-cekirdek-3-9-ghz-fiyati,706819130.html' },
  { id: 'cpu-r5-9600x3d', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 9600X3D', socket: 'AM5', supportedMemory: ['DDR5'], cores: 6, threads: 12, base: 3.9, boost: 5.1, tdp: 65, price: 0, score: 84, igpu: true, ai: true, note: '3D V-Cache' },
  { id: 'cpu-r5-9650x', brand: 'AMD', series: 'Ryzen 5', model: 'Ryzen 5 9650X', socket: 'AM5', supportedMemory: ['DDR5'], cores: 6, threads: 12, base: 4.1, boost: 5.5, tdp: 65, price: 0, score: 77, igpu: true },
  { id: 'cpu-r7-7700', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 7700', socket: 'AM5', supportedMemory: ['DDR5'], cores: 8, threads: 16, base: 3.8, boost: 5.3, tdp: 65, price: 10440, score: 74, igpu: true, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-7-7000-sekiz-cekirdek-3-8-ghz-fiyati,247437843.html' },
  { id: 'cpu-r7-8700g', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 8700G', socket: 'AM5', supportedMemory: ['DDR5'], cores: 8, threads: 16, base: 4.2, boost: 5.1, tdp: 65, price: 14999, score: 68, igpu: true, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-7-8700g-sekiz-cekirdek-4-20-ghz-kutusuz-fansiz-fiyati,877036871.html' },
  { id: 'cpu-r7-9700x', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 9700X', socket: 'AM5', supportedMemory: ['DDR5'], cores: 8, threads: 16, base: 3.8, boost: 5.5, tdp: 65, price: 12899, score: 85, igpu: true, ai: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-7-9700x-sekiz-cekirdek-3-8-ghz-fiyati,706818645.html' },
  { id: 'cpu-r7-9750x', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 9750X', socket: 'AM5', supportedMemory: ['DDR5'], cores: 8, threads: 16, base: 4.0, boost: 5.6, tdp: 105, price: 0, score: 87, igpu: true },
  { id: 'cpu-r7-9850x3d', brand: 'AMD', series: 'Ryzen 7', model: 'Ryzen 7 9850X3D', socket: 'AM5', supportedMemory: ['DDR5'], cores: 8, threads: 16, base: 4.7, boost: 5.6, tdp: 120, price: 25901, score: 99, igpu: true, ai: true, note: '3D V-Cache', akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-7-9850x3d-sekiz-cekirdek-4-7-ghz-fiyati,1332274979.html' },
  { id: 'cpu-r9-7900', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 7900', socket: 'AM5', supportedMemory: ['DDR5'], cores: 12, threads: 24, base: 3.7, boost: 5.4, tdp: 65, price: 16695, score: 86, igpu: true, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-9-7900-on-iki-cekirdek-3-70-ghz-kutusuz-fansiz-fiyati,632253033.html' },
  { id: 'cpu-r9-7900x', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 7900X', socket: 'AM5', supportedMemory: ['DDR5'], cores: 12, threads: 24, base: 4.7, boost: 5.6, tdp: 170, price: 18561, score: 89, igpu: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-9-7900x-on-iki-cekirdek-4-7-ghz-fiyati,2120992270.html' },
  { id: 'cpu-r9-7900x3d', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 7900X3D', socket: 'AM5', supportedMemory: ['DDR5'], cores: 12, threads: 24, base: 4.4, boost: 5.6, tdp: 120, price: 26841, score: 92, igpu: true, ai: true, note: '3D V-Cache', akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-9-7900x3d-on-iki-cekirdek-4-4-ghz-fiyati,333997429.html' },
  { id: 'cpu-r9-7950x', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 7950X', socket: 'AM5', supportedMemory: ['DDR5'], cores: 16, threads: 32, base: 4.5, boost: 5.7, tdp: 170, price: 20999, score: 95, igpu: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-9-7950x-on-alti-cekirdek-4-5-ghz-fiyati,2120992294.html' },
  { id: 'cpu-r9-7950x3d', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 7950X3D', socket: 'AM5', supportedMemory: ['DDR5'], cores: 16, threads: 32, base: 4.2, boost: 5.7, tdp: 120, price: 34569, score: 97, igpu: true, ai: true, note: '3D V-Cache', akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-9-7950x3d-on-alti-cekirdek-4-2-ghz-fiyati,333710487.html' },
  { id: 'cpu-r9-9900x', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 9900X', socket: 'AM5', supportedMemory: ['DDR5'], cores: 12, threads: 24, base: 4.4, boost: 5.6, tdp: 120, price: 21317, score: 93, igpu: true, ai: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-9-9900x-on-iki-cekirdek-4-4-ghz-fiyati,706805215.html' },
  { id: 'cpu-r9-9900x3d', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 9900X3D', socket: 'AM5', supportedMemory: ['DDR5'], cores: 12, threads: 24, base: 4.4, boost: 5.5, tdp: 120, price: 29517, score: 96, igpu: true, ai: true, note: '3D V-Cache', akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-9-9900x3d-on-iki-cekirdek-4-4-ghz-kutusuz-fansiz-fiyati,1033411243.html' },
  { id: 'cpu-r9-9950x3d', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 9950X3D', socket: 'AM5', supportedMemory: ['DDR5'], cores: 16, threads: 32, base: 4.3, boost: 5.7, tdp: 170, price: 35831, score: 100, igpu: true, ai: true, note: '3D V-Cache', akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-9-9950x3d-on-alti-cekirdek-4-3-ghz-fiyati,904043816.html' },
  { id: 'cpu-r9-9950x3d2', brand: 'AMD', series: 'Ryzen 9', model: 'Ryzen 9 9950X3D2 Dual Edition', socket: 'AM5', supportedMemory: ['DDR5'], cores: 16, threads: 32, base: 4.3, boost: 5.7, tdp: 170, price: 51424, score: 100, igpu: true, ai: true, note: '208 MB Dual 3D V-Cache', akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-amd-ryzen-9-9950x3d2-dual-edition-on-alti-cekirdek-4-3-ghz-fiyati,1456879025.html' },

  // ===================== Intel > Core i3 =====================
  { id: 'cpu-i3-8100', brand: 'Intel', series: 'Core i3', model: 'Core i3-8100', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 4, threads: 4, base: 3.6, boost: 3.6, tdp: 65, price: 1100, score: 14, igpu: true, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i3-8100-dort-cekirdek-3-60-ghz-fiyati,100907621.html' },
  { id: 'cpu-i3-8350k', brand: 'Intel', series: 'Core i3', model: 'Core i3-8350K', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 4, threads: 4, base: 4.0, boost: 4.0, tdp: 91, price: 0, score: 17, igpu: true },
  { id: 'cpu-i3-9100f', brand: 'Intel', series: 'Core i3', model: 'Core i3-9100F', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 4, threads: 4, base: 3.6, boost: 4.2, tdp: 65, price: 1908, score: 18, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i3-9100f-dort-cekirdek-3-60-ghz-fiyati,486552610.html' },
  { id: 'cpu-i3-10100f', brand: 'Intel', series: 'Core i3', model: 'Core i3-10100F', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 4, threads: 8, base: 3.6, boost: 4.3, tdp: 65, price: 2799, score: 24, cooler: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i3-10100f-dort-cekirdek-3-60-ghz-fiyati,866391099.html' },
  { id: 'cpu-i3-13100f', brand: 'Intel', series: 'Core i3', model: 'Core i3-13100F', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 4, threads: 8, base: 3.4, boost: 4.5, tdp: 58, price: 5289, score: 36, cooler: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i3-13100f-dort-cekirdek-3-4-ghz-fiyati,226497769.html' },
  { id: 'cpu-i3-14100f', brand: 'Intel', series: 'Core i3', model: 'Core i3-14100F', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 4, threads: 8, base: 3.5, boost: 4.7, tdp: 58, price: 5139, score: 40, cooler: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i3-14100f-dort-cekirdek-3-5-ghz-fiyati,502047966.html' },

  // ===================== Intel > Core i5 =====================
  { id: 'cpu-i5-8400', brand: 'Intel', series: 'Core i5', model: 'Core i5-8400', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 6, threads: 6, base: 2.8, boost: 4.0, tdp: 65, price: 3206, score: 22, igpu: true, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i5-8400-alti-cekirdek-2-80-ghz-kutusuz-fiyati,474149843.html' },
  { id: 'cpu-i5-8500', brand: 'Intel', series: 'Core i5', model: 'Core i5-8500', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 6, threads: 6, base: 3.0, boost: 4.1, tdp: 65, price: 3679, score: 24, igpu: true, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i5-8500-alti-cekirdek-3-0-ghz-kutusuz-fiyati,474183971.html' },
  { id: 'cpu-i5-8600', brand: 'Intel', series: 'Core i5', model: 'Core i5-8600', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 6, threads: 6, base: 3.1, boost: 4.3, tdp: 65, price: 18030, score: 25, igpu: true, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i5-8600-alti-cekirdek-3-10-ghz-fiyati,254345282.html' },
  { id: 'cpu-i5-8600k', brand: 'Intel', series: 'Core i5', model: 'Core i5-8600K', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 6, threads: 6, base: 3.6, boost: 4.3, tdp: 95, price: 43985, score: 27, igpu: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i5-8600k-alti-cekirdek-3-60-ghz-fiyati,100907618.html' },
  { id: 'cpu-i5-9400f', brand: 'Intel', series: 'Core i5', model: 'Core i5-9400F', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 6, threads: 6, base: 2.9, boost: 4.1, tdp: 65, price: 4360, score: 26, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i5-9400f-alti-cekirdek-2-90-ghz-kutusuz-fiyati,896448329.html' },
  { id: 'cpu-i5-9600k', brand: 'Intel', series: 'Core i5', model: 'Core i5-9600K', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 6, threads: 6, base: 3.7, boost: 4.6, tdp: 95, price: 16560, score: 31, igpu: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i5-9600k-alti-cekirdek-3-7-ghz-fiyati,353098225.html' },
  { id: 'cpu-i5-10400f', brand: 'Intel', series: 'Core i5', model: 'Core i5-10400F', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 2.9, boost: 4.3, tdp: 65, price: 8575, score: 34, cooler: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i5-10400f-alti-cekirdek-2-90-ghz-kutusuz-fiyati,783842571.html' },
  { id: 'cpu-i5-10600k', brand: 'Intel', series: 'Core i5', model: 'Core i5-10600K', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 4.1, boost: 4.8, tdp: 125, price: 40827, score: 40, igpu: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i5-10600k-alti-cekirdek-4-10-ghz-fiyati,713588260.html' },
  { id: 'cpu-i5-11400f', brand: 'Intel', series: 'Core i5', model: 'Core i5-11400F', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 2.6, boost: 4.4, tdp: 65, price: 9331, score: 42, cooler: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i5-11400f-alti-cekirdek-2-60-ghz-fiyati,1115621795.html' },
  { id: 'cpu-i5-11600k', brand: 'Intel', series: 'Core i5', model: 'Core i5-11600K', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.9, boost: 4.9, tdp: 125, price: 0, score: 46, igpu: true },
  { id: 'cpu-i5-12600k', brand: 'Intel', series: 'Core i5', model: 'Core i5-12600K', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 10, threads: 16, base: 3.7, boost: 4.9, tdp: 125, price: 9162, score: 62, igpu: true, ai: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i5-12600k-on-cekirdek-3-70-ghz-fiyati,1491736079.html' },
  { id: 'cpu-i5-13400f', brand: 'Intel', series: 'Core i5', model: 'Core i5-13400F', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 10, threads: 16, base: 2.5, boost: 4.6, tdp: 65, price: 11438, score: 56, cooler: true, disc: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i5-13400f-on-cekirdek-1-80-ghz-fiyati,226504427.html' },
  { id: 'cpu-i5-13600k', brand: 'Intel', series: 'Core i5', model: 'Core i5-13600K', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 14, threads: 20, base: 3.5, boost: 5.1, tdp: 125, price: 22499, score: 72, igpu: true, ai: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i5-13600k-on-dort-cekirdek-3-5-ghz-fiyati,65766.html' },

  // ===================== Intel > Core i7 =====================
  { id: 'cpu-i7-8700', brand: 'Intel', series: 'Core i7', model: 'Core i7-8700', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.2, boost: 4.6, tdp: 65, price: 6478, score: 33, igpu: true, cooler: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i7-8700-alti-cekirdek-3-20-ghz-fiyati,100904499.html' },
  { id: 'cpu-i7-8700k', brand: 'Intel', series: 'Core i7', model: 'Core i7-8700K', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 6, threads: 12, base: 3.7, boost: 4.7, tdp: 95, price: 0, score: 36, igpu: true },
  { id: 'cpu-i7-9700k', brand: 'Intel', series: 'Core i7', model: 'Core i7-9700K', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 8, threads: 8, base: 3.6, boost: 4.9, tdp: 95, price: 19800, score: 42, igpu: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i7-9700k-sekiz-cekirdek-3-6-ghz-fiyati,363799946.html' },
  { id: 'cpu-i7-10700k', brand: 'Intel', series: 'Core i7', model: 'Core i7-10700K', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.8, boost: 5.1, tdp: 125, price: 0, score: 52, igpu: true },
  { id: 'cpu-i7-11700k', brand: 'Intel', series: 'Core i7', model: 'Core i7-11700K', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.6, boost: 5.0, tdp: 125, price: 39470, score: 56, igpu: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i7-11700k-sekiz-cekirdek-3-60-ghz-fiyati,1110247215.html' },
  { id: 'cpu-i7-12700k', brand: 'Intel', series: 'Core i7', model: 'Core i7-12700K', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 12, threads: 20, base: 3.6, boost: 5.0, tdp: 125, price: 14341, score: 74, igpu: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i7-12700k-on-iki-cekirdek-3-60-ghz-kutusuz-fiyati,1565496908.html' },
  { id: 'cpu-i7-13700k', brand: 'Intel', series: 'Core i7', model: 'Core i7-13700K', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 16, threads: 24, base: 3.4, boost: 5.4, tdp: 125, price: 18499, score: 83, igpu: true, ai: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i7-13700k-on-alti-cekirdek-3-4-ghz-fiyati,65762.html' },

  // ===================== Intel > Core i9 =====================
  { id: 'cpu-i9-9900k', brand: 'Intel', series: 'Core i9', model: 'Core i9-9900K', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.6, boost: 5.0, tdp: 95, price: 33660, score: 52, igpu: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i9-9900k-sekiz-cekirdek-3-6-ghz-fiyati,366258326.html' },
  { id: 'cpu-i9-9900ks', brand: 'Intel', series: 'Core i9', model: 'Core i9-9900KS', socket: 'LGA1151', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 4.0, boost: 5.0, tdp: 127, price: 0, score: 54, igpu: true },
  { id: 'cpu-i9-10900k', brand: 'Intel', series: 'Core i9', model: 'Core i9-10900K', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 10, threads: 20, base: 3.7, boost: 5.3, tdp: 125, price: 0, score: 62, igpu: true },
  { id: 'cpu-i9-11900k', brand: 'Intel', series: 'Core i9', model: 'Core i9-11900K', socket: 'LGA1200', supportedMemory: ['DDR4'], cores: 8, threads: 16, base: 3.5, boost: 5.3, tdp: 125, price: 70535, score: 61, igpu: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i9-11900k-sekiz-cekirdek-3-50-ghz-fiyati,1184766932.html' },
  { id: 'cpu-i9-12900k', brand: 'Intel', series: 'Core i9', model: 'Core i9-12900K', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 16, threads: 24, base: 3.2, boost: 5.2, tdp: 125, price: 38876, score: 82, igpu: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i9-12900k-on-alti-cekirdek-3-20-ghz-fiyati,1543271025.html' },
  { id: 'cpu-i9-13900k', brand: 'Intel', series: 'Core i9', model: 'Core i9-13900K', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 24, threads: 32, base: 3.0, boost: 5.8, tdp: 125, price: 47000, score: 90, igpu: true, ai: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i9-13900k-yirmi-dort-cekirdek-3-0-ghz-fiyati,65758.html' },
  { id: 'cpu-i9-13900ks', brand: 'Intel', series: 'Core i9', model: 'Core i9-13900KS', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 24, threads: 32, base: 3.2, boost: 6.0, tdp: 150, price: 53544, score: 92, igpu: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i9-13900ks-yirmi-dort-cekirdek-3-20-ghz-fiyati,238919755.html' },
  { id: 'cpu-i9-14900k', brand: 'Intel', series: 'Core i9', model: 'Core i9-14900K', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 24, threads: 32, base: 3.2, boost: 6.0, tdp: 125, price: 22899, score: 93, igpu: true, ai: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i9-14900k-yirmi-dort-cekirdek-3-20-ghz-fiyati,331595001.html' },
  { id: 'cpu-i9-14900ks', brand: 'Intel', series: 'Core i9', model: 'Core i9-14900KS', socket: 'LGA1700', supportedMemory: ['DDR4', 'DDR5'], cores: 24, threads: 32, base: 3.2, boost: 6.2, tdp: 150, price: 36899, score: 96, igpu: true, ai: true, akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-i9-14900ks-yirmi-dort-cekirdek-3-20-ghz-fiyati,619074736.html' },

  // ===================== Intel > Core Ultra (LGA1851) =====================
  { id: 'cpu-u5-250k-plus', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 5 250K Plus', socket: 'LGA1851', supportedMemory: ['DDR5'], cores: 14, threads: 14, base: 4.2, boost: 5.3, tdp: 125, price: 12599, score: 80, igpu: true, note: 'NPU', akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-ultra-5-250k-plus-on-sekiz-cekirdek-4-2-ghz-fiyati,1456231576.html' },
  { id: 'cpu-u7-270k-plus', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 7 270K Plus', socket: 'LGA1851', supportedMemory: ['DDR5'], cores: 20, threads: 20, base: 3.9, boost: 5.6, tdp: 125, price: 18789, score: 93, igpu: true, ai: true, note: 'NPU', akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-ultra-7-270k-plus-yirmi-dort-cekirdek-3-7-ghz-fiyati,1456232677.html' },
  { id: 'cpu-u9-285k', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 9 285K', socket: 'LGA1851', supportedMemory: ['DDR5'], cores: 24, threads: 24, base: 3.7, boost: 5.7, tdp: 125, price: 29999, score: 97, igpu: true, ai: true, note: 'NPU', akakceUrl: 'https://www.akakce.com/islemci/en-ucuz-intel-ultra-9-285k-yirmi-dort-cekirdek-3-7-ghz-fiyati,802066973.html' },
  { id: 'cpu-u9-290k-plus', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 9 290K Plus', socket: 'LGA1851', supportedMemory: ['DDR5'], cores: 24, threads: 24, base: 3.8, boost: 5.8, tdp: 125, price: 0, score: 99, igpu: true, ai: true, note: 'NPU' },

  // ===================== Intel > Core Ultra (LGA1954) =====================
  { id: 'cpu-u5-4650k', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 5 4650K', socket: 'LGA1954', supportedMemory: ['DDR5'], cores: 22, threads: 22, base: 3.9, boost: 5.1, tdp: 125, price: 0, score: 86, igpu: true, note: '30 MB L3 · DDR5-8000' },
  { id: 'cpu-u5-4650kf', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 5 4650KF', socket: 'LGA1954', supportedMemory: ['DDR5'], cores: 22, threads: 22, base: 3.9, boost: 5.1, tdp: 125, price: 0, score: 86, igpu: false, note: '30 MB L3 · DDR5-8000' },
  { id: 'cpu-u7-4850k', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 7 4850K', socket: 'LGA1954', supportedMemory: ['DDR5'], cores: 28, threads: 28, base: 3.8, boost: 5.5, tdp: 125, price: 0, score: 94, igpu: true, ai: true, note: '36 MB L3 · DDR5-8000' },
  { id: 'cpu-u7-4870k-bfc', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 7 4870K BFC', socket: 'LGA1954', supportedMemory: ['DDR5'], cores: 28, threads: 28, base: 3.8, boost: 5.6, tdp: 125, price: 0, score: 96, igpu: true, ai: true, note: 'BFC · DDR5-8000' },
  { id: 'cpu-u9-4900-bfc', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 9 4900 BFC', socket: 'LGA1954', supportedMemory: ['DDR5'], cores: 22, threads: 22, base: 3.6, boost: 5.4, tdp: 65, price: 0, score: 95, igpu: true, ai: true, cooler: true, note: '120 MB L3 · BFC · DDR5-8000' },
  { id: 'cpu-u9-4950k', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 9 4950K', socket: 'LGA1954', supportedMemory: ['DDR5'], cores: 36, threads: 36, base: 3.7, boost: 5.7, tdp: 125, price: 0, score: 99, igpu: true, ai: true, note: '48 MB L3 · DDR5-8000' },
  { id: 'cpu-u9-4970k-bfc', brand: 'Intel', series: 'Core Ultra', model: 'Core Ultra 9 4970K BFC', socket: 'LGA1954', supportedMemory: ['DDR5'], cores: 36, threads: 36, base: 3.7, boost: 5.8, tdp: 150, price: 0, score: 100, igpu: true, ai: true, note: 'BFC · DDR5-8000' },
];

export const EXTRA_CPUS: CpuComponent[] = CPU_SEEDS.map(makeCpu);
