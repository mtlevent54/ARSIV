import { MemoryType, RamComponent } from '../types/pc';
import { extractAkakcePrId } from './akakceMotherboardParser';

const KNOWN_RAM_BRANDS: Array<[RegExp, string]> = [
  [/\bg[\.\s-]?skill\b/i, 'G.Skill'],
  [/\bkingston\b|\bfury\b/i, 'Kingston'],
  [/\bcorsair\b/i, 'Corsair'],
  [/\bxpg\b/i, 'XPG'],
  [/\badata\b/i, 'ADATA'],
  [/\bcrucial\b/i, 'Crucial'],
  [/\bpatriot\b|\bviper\b/i, 'Patriot'],
  [/\blexar\b/i, 'Lexar'],
  [/\bteam\s*group\b|\bt-?force\b|\bteam\b/i, 'Team'],
  [/\bapacer\b|\bpanther\b/i, 'Apacer'],
  [/\btwinmos\b/i, 'TwinMOS'],
  [/\bhiksemi\b/i, 'Hiksemi'],
  [/\bhikvision\b/i, 'Hikvision'],
  [/\bgoodram\b|\birdm\b/i, 'Goodram'],
  [/\bsilicon\s*power\b/i, 'Silicon Power'],
  [/\bgeil\b/i, 'GeIL'],
  [/\bpny\b/i, 'PNY'],
  [/\bklevv\b/i, 'Klevv'],
  [/\bv-?color\b/i, 'V-Color'],
  [/\bbiwin\b/i, 'Biwin'],
  [/\bthermaltake\b/i, 'Thermaltake'],
  [/\bgigabyte\b|\baorus\b/i, 'Gigabyte'],
  [/\bacer\b|\bpredator\b/i, 'Acer'],
  [/\bnetac\b/i, 'Netac'],
  [/\bkingspec\b/i, 'KingSpec'],
  [/\blongline\b/i, 'Longline'],
  [/\bhi-?level\b/i, 'Hi-Level'],
  [/\bsamsung\b/i, 'Samsung'],
  [/\bsk\s*hynix\b|\bhynix\b/i, 'SK Hynix'],
  [/\bmicron\b/i, 'Micron'],
  [/\bdragos\b/i, 'Dragos'],
  [/\bturbox\b/i, 'Turbox'],
  [/\bdahua\b/i, 'Dahua'],
  [/\basus\b|\brog\b/i, 'ASUS'],
  [/\bmsi\b/i, 'MSI'],
  [/\bnzxt\b/i, 'NZXT'],
  [/\bcolorful\b/i, 'Colorful'],
  [/\bmaxsun\b/i, 'Maxsun'],
];

const EXCLUDED_RAM_REGEX =
  /\b(so-?dimm|sodimm|notebook|laptop|dizüstü|macbook|imac|nb|fury\s*impact|server|sunucu|rdimm|lrdimm|udimm\s+ecc|ecc\s+reg|registered|load\s*reduced|ddr3l?|ddr2|ddr1|sdram|m471[a-z0-9]+|m425r[a-z0-9]+|cmsx\d+[a-z0-9]*|ld[45]s[a-z0-9-]+|ct(?:\dk)?\d+g\d+c\d+s[45][a-z0-9-]*|gr\d+s\d+[a-z0-9-]*|kvr\d+s\d+[a-z0-9/-]*|kf[45]\d{2}s\d+[a-z0-9-]*|tmd\d+gb\d+s[a-z0-9-]*|b\d+d[45]sc\d+[a-z0-9/-]*)\b/i;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, ' ')
    .trim();
}

function detectRamBrand(title: string): string {
  for (const [regex, canonical] of KNOWN_RAM_BRANDS) {
    if (regex.test(title)) return canonical;
  }
  const firstWord = title.split(/\s+/)[0] || 'Diğer';
  return firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
}

function detectRamMemoryType(title: string, href: string, hintType?: MemoryType): MemoryType | null {
  const combined = `${title} ${href}`;
  if (/\bddr5\b|ddr5/i.test(combined)) return 'DDR5';
  if (/\bddr4\b|ddr4/i.test(combined)) return 'DDR4';
  return hintType ?? null;
}

function detectCapacityAndModules(title: string): { capacityGb: number; modules: number } | null {
  // Pattern 1: "32 GB (2x16GB)" or "32 GB 2x16" or "32GB (2 x 16 GB)"
  const fullKit = title.match(/(\d+)\s*gb\s*\(?\s*(\d+)\s*x\s*(\d+)\s*(?:gb)?\)?/i);
  if (fullKit) {
    const total = parseInt(fullKit[1], 10);
    const mod = parseInt(fullKit[2], 10);
    const per = parseInt(fullKit[3], 10);
    if (mod >= 1 && mod <= 8 && per >= 2 && total === mod * per) {
      return { capacityGb: total, modules: mod };
    }
    if (mod >= 1 && mod <= 8 && per >= 2) {
      return { capacityGb: mod * per, modules: mod };
    }
  }

  // Pattern 2: "2x16GB" or "2x16 GB" or "2x8"
  const nxm = title.match(/\b([1248])\s*x\s*(\d+)\s*(?:gb)?\b/i);
  if (nxm) {
    const mod = parseInt(nxm[1], 10);
    const per = parseInt(nxm[2], 10);
    if (per >= 2 && per <= 128) {
      return { capacityGb: mod * per, modules: mod };
    }
  }

  // Pattern 3: single capacity e.g. "16 GB" or "32GB"
  const capMatch = title.match(/\b(4|8|12|16|24|32|48|64|96|128|192|256)\s*gb\b/i);
  if (capMatch) {
    const cap = parseInt(capMatch[1], 10);
    const isDual = /\bdual\s*kit\b|2\s*li\s*kit|\(2\s*adet\)/i.test(title);
    const isQuad = /\bquad\s*kit\b|4\s*lü\s*kit|\(4\s*adet\)/i.test(title);
    return {
      capacityGb: cap,
      modules: isQuad ? 4 : isDual ? 2 : 1,
    };
  }

  return null;
}

function detectSpeedMhz(title: string, memoryType: MemoryType): number | null {
  const mhzMatch = title.match(/\b(\d{4,5})\s*(?:mhz|mt\/s)\b/i);
  if (mhzMatch) {
    const spd = parseInt(mhzMatch[1], 10);
    if (memoryType === 'DDR4' && spd >= 1866 && spd <= 5333) return spd;
    if (memoryType === 'DDR5' && spd >= 4400 && spd <= 10000) return spd;
  }

  const ddrDashMatch = title.match(/\bddr[45][-\s]?(\d{4,5})\b/i);
  if (ddrDashMatch) {
    const spd = parseInt(ddrDashMatch[1], 10);
    if (memoryType === 'DDR4' && spd >= 1866 && spd <= 5333) return spd;
    if (memoryType === 'DDR5' && spd >= 4400 && spd <= 10000) return spd;
  }

  // Model part number fallback e.g. 6000C30 / 3200C16 / 5600U46 / 6000J30
  const partMatch = title.match(/\b(2133|2400|2666|3000|3200|3600|4000|4800|5200|5600|6000|6200|6400|6600|6800|7000|7200|7600|8000|8200|8400)[cjuz]/i);
  if (partMatch) {
    return parseInt(partMatch[1], 10);
  }

  return null;
}

function detectCasLatency(title: string, memoryType: MemoryType, speedMhz: number): number {
  const clMatch = title.match(/\bcl\s*[-]?\s*(\d{2})\b/i);
  if (clMatch) {
    const cl = parseInt(clMatch[1], 10);
    if (cl >= 10 && cl <= 64) return cl;
  }

  const partCl = title.match(/\d{4}[cj](\d{2})/i);
  if (partCl) {
    const cl = parseInt(partCl[1], 10);
    if (cl >= 10 && cl <= 64) return cl;
  }

  if (memoryType === 'DDR4') {
    return speedMhz <= 3200 ? 16 : 18;
  }
  return speedMhz >= 6000 ? 30 : 36;
}

function cleanRamModelTitle(rawTitle: string, brand: string): string {
  let cleaned = decodeHtmlEntities(rawTitle);
  const brandPrefix = new RegExp(
    `^${brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s+`,
    'i'
  );
  cleaned = cleaned.replace(brandPrefix, '');
  cleaned = cleaned
    .replace(/\b(?:Masaüstü|Desktop)\s+(?:Bilgisayar\s+)?(?:Bellek|Ram)\b/gi, '')
    .replace(/\bPC\s+Ram\b/gi, '')
    .replace(/\b(?:Ram|Bellek)\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || decodeHtmlEntities(rawTitle);
}

export function buildRamFromRaw(params: {
  prId: string;
  href: string;
  rawTitle: string;
  price: number;
  imageUrl?: string;
  hintMemoryType?: MemoryType;
}): RamComponent | null {
  const { prId, href, rawTitle, price, imageUrl, hintMemoryType } = params;
  if (!href.includes('/ram/en-ucuz-') || !Number.isFinite(price) || price <= 0) {
    return null;
  }

  const title = decodeHtmlEntities(rawTitle);
  if (EXCLUDED_RAM_REGEX.test(title) || EXCLUDED_RAM_REGEX.test(href)) {
    return null;
  }

  const memoryType = detectRamMemoryType(title, href, hintMemoryType);
  if (!memoryType) return null;

  const capInfo = detectCapacityAndModules(title);
  if (!capInfo) return null;

  const speedMhz = detectSpeedMhz(title, memoryType);
  if (!speedMhz) return null;

  const casLatency = detectCasLatency(title, memoryType, speedMhz);
  const brand = detectRamBrand(title);
  const model = cleanRamModelTitle(title, brand);

  const perModuleGb = Math.max(1, Math.round(capInfo.capacityGb / Math.max(1, capInfo.modules)));
  const kitSummary =
    capInfo.modules >= 4
      ? 'Dörtlü Kanal'
      : capInfo.modules === 2
        ? 'Çift Kanal'
        : 'Tek Modül';

  let perfScore = memoryType === 'DDR5' ? 44 : 26;
  perfScore += Math.min(26, Math.round((speedMhz - (memoryType === 'DDR5' ? 4800 : 2400)) / 140));
  perfScore += capInfo.capacityGb >= 64 ? 20 : capInfo.capacityGb >= 32 ? 14 : capInfo.capacityGb >= 16 ? 7 : 2;
  if (capInfo.modules >= 2) perfScore += 5;
  if (memoryType === 'DDR5' && casLatency <= 32) perfScore += 4;
  if (memoryType === 'DDR4' && casLatency <= 16) perfScore += 3;
  perfScore = Math.max(15, Math.min(99, perfScore));

  const fullUrl = href.startsWith('http') ? href : `https://www.akakce.com${href}`;
  const isAiGamingRecommended =
    (memoryType === 'DDR5' && capInfo.capacityGb >= 32 && speedMhz >= 6000 && casLatency <= 36) ||
    (memoryType === 'DDR4' && capInfo.capacityGb >= 32 && speedMhz >= 3600);

  return {
    id: `akakce-ram-${prId}`,
    category: 'ram',
    brand,
    model,
    price: Math.round(price),
    performanceScore: perfScore,
    memoryType,
    capacityGb: capInfo.capacityGb,
    modules: capInfo.modules,
    speedMhz,
    casLatency,
    akakceUrl: fullUrl,
    imageUrl: imageUrl || `/assets/products/ram/akakce-ram-${prId}.jpg`,
    isAiGamingRecommended,
    specsSummary: `${memoryType} · ${capInfo.capacityGb}GB (${capInfo.modules}x${perModuleGb}GB) · ${speedMhz} MHz · CL${casLatency} · ${kitSummary}`,
  };
}

export function parseAkakceRamsFromHtml(
  html: string,
  hintMemoryType?: MemoryType
): RamComponent[] {
  if (!html || html.includes('Just a moment')) return [];

  const results: RamComponent[] = [];
  const seenPrIds = new Set<string>();

  const liRegex = /<li[^>]*data-pr="(\d+)"[^>]*>([\s\S]*?)<\/li>/gi;
  let match: RegExpExecArray | null;
  while ((match = liRegex.exec(html)) !== null) {
    const prId = match[1];
    if (seenPrIds.has(prId)) continue;
    const body = match[2];

    const hrefMatch = body.match(/href="(\/ram\/en-ucuz-[^"]+\.html[^"]*)"/i);
    if (!hrefMatch?.[1]) continue;

    const titleMatch =
      body.match(/title="([^"]+)"/i) ||
      body.match(/alt="([^"]+)"/i) ||
      body.match(/<h3[^>]*>([^<]+)<\/h3>/i);
    if (!titleMatch?.[1]) continue;

    const priceMatch = body.match(/<span class="pt_v[89][^"]*">(?:\s|<!--[^>]*-->)*([\d.]+)/i);
    if (!priceMatch?.[1]) continue;

    const price = parseInt(priceMatch[1].replace(/\./g, ''), 10);
    if (!Number.isFinite(price) || price <= 0) continue;

    const parsed = buildRamFromRaw({
      prId,
      href: hrefMatch[1],
      rawTitle: titleMatch[1],
      price,
      hintMemoryType,
    });

    if (parsed) {
      seenPrIds.add(prId);
      results.push(parsed);
    }
  }

  return results;
}

export function extractAkakcePrIdSafe(url?: string): string | null {
  return url ? extractAkakcePrId(url) : null;
}
