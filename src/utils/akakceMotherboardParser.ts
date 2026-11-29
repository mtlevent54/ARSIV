import { CHIPSETS_BY_SOCKET } from '../data/chipsetTaxonomy';
import { FormFactor, MemoryType, MotherboardComponent, SocketType } from '../types/pc';

interface ChipsetEntry {
  chipset: string;
  socket: SocketType;
  regex: RegExp;
}

const CHIPSET_ENTRIES: ChipsetEntry[] = (
  Object.entries(CHIPSETS_BY_SOCKET) as [SocketType, string[]][]
)
  .flatMap(([socket, chipsets]) =>
    chipsets.map((chipset) => ({
      chipset,
      socket,
      // Match whole chipset token with optional M/I form suffix (e.g. B650M, H610M-K, B760I)
      // while preventing B650 matching B650E or H610 matching H6100.
      regex: new RegExp(
        `(?:^|[^a-z0-9])(${chipset})(?![e0-9])(?:[mi](?=[\\s\\-\\/0-9]|$)|(?=$|[^a-z0-9]))`,
        'i'
      ),
    }))
  )
  .sort((a, b) => b.chipset.length - a.chipset.length);

export const ALL_TARGET_CHIPSETS: Array<{ chipset: string; socket: SocketType }> = (
  Object.entries(CHIPSETS_BY_SOCKET) as [SocketType, string[]][]
).flatMap(([socket, chipsets]) => chipsets.map((chipset) => ({ chipset, socket })));

export const AKAKCE_CHIPSET_CATEGORY_SLUGS: Record<string, string> = {
  A320: '/anakart/amd-a320.html',
  B450: '/anakart/amd-b450.html',
  B550: '/anakart/amd-b550.html',
  X570: '/anakart/amd-x570.html',
  X670: '/anakart/amd-x670.html',
  B850: '/anakart/amd-b850.html',
  H610: '/anakart/intel-h610.html',
  B760: '/anakart/intel-b760.html',
  H770: '/anakart/intel-h770.html',
  Z790: '/anakart/intel-z790.html',
};

export const AKAKCE_SOCKET_CATEGORY_SLUGS: Record<SocketType, string> = {
  AM4: '/anakart/am4.html',
  AM5: '/anakart/am5.html',
  LGA1151: '/anakart/lga1151.html',
  LGA1200: '/anakart/lga1200-anakart.html',
  LGA1700: '/anakart/lga1700.html',
  LGA1851: '/arama/?q=LGA1851+anakart',
  LGA1954: '/arama/?q=LGA1954+anakart',
};

const KNOWN_BRANDS: Array<[RegExp, string]> = [
  [/\basus\b/i, 'ASUS'],
  [/\bmsi\b/i, 'MSI'],
  [/\bgigabyte\b/i, 'Gigabyte'],
  [/\basrock\b/i, 'ASRock'],
  [/\bbiostar\b/i, 'Biostar'],
  [/\bnzxt\b/i, 'NZXT'],
  [/\bcolorful\b/i, 'Colorful'],
  [/\bsapphire\b/i, 'Sapphire'],
  [/\bmaxsun\b/i, 'Maxsun'],
  [/\bturbox\b/i, 'Turbox'],
  [/\bdragos\b/i, 'Dragos'],
  [/\bbugatek\b/i, 'Bugatek'],
  [/\besonic\b/i, 'Esonic'],
  [/\bseclife\b/i, 'Seclife'],
  [/\bhi-?level\b/i, 'Hi-Level'],
  [/\bzeiron\b/i, 'Zeiron'],
  [/\bizoly\b/i, 'Izoly'],
  [/\bafox\b/i, 'Afox'],
  [/\bhuananzhi\b/i, 'Huananzhi'],
  [/\bmachinist\b/i, 'Machinist'],
  [/\bevga\b/i, 'EVGA'],
  [/\bfujitsu\b/i, 'Fujitsu'],
  [/\bsupermicro\b/i, 'Supermicro'],
];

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

export function extractAkakcePrId(url: string): string | null {
  const match = url.match(/,(\d+)\.html(?:\?|$)/);
  return match?.[1] ?? null;
}

function detectBrand(title: string): string {
  for (const [regex, canonical] of KNOWN_BRANDS) {
    if (regex.test(title)) return canonical;
  }
  const firstWord = title.split(/\s+/)[0] || 'Diğer';
  return firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
}

function detectChipsetAndSocket(
  title: string,
  hintChipset?: string
): { chipset: string; socket: SocketType } | null {
  for (const entry of CHIPSET_ENTRIES) {
    if (entry.regex.test(title)) {
      return { chipset: entry.chipset, socket: entry.socket };
    }
  }
  if (hintChipset) {
    const entry = CHIPSET_ENTRIES.find(
      (c) => c.chipset.toLowerCase() === hintChipset.trim().toLowerCase()
    );
    if (entry && new RegExp(entry.chipset, 'i').test(title)) {
      return { chipset: entry.chipset, socket: entry.socket };
    }
  }
  return null;
}

function detectMemoryType(title: string, socket: SocketType): MemoryType {
  if (/ddr5/i.test(title)) return 'DDR5';
  if (/ddr4/i.test(title)) return 'DDR4';
  if (socket === 'AM5' || socket === 'LGA1851' || socket === 'LGA1954') return 'DDR5';
  return 'DDR4';
}

function detectFormFactor(title: string): FormFactor {
  if (/mini[\s-]?itx|\bitx\b|[a-z]\d{3}i(?:[-\s]|$)/i.test(title)) return 'ITX';
  if (
    /micro[\s-]?atx|mikro[\s-]?atx|\bm-?atx\b|(?:^|[^a-z0-9])[a-z]\d{3}m(?:[-\s0-9]|$)|\b(?:s2h|ds3h|hdv)\b/i.test(
      title
    )
  ) {
    return 'mATX';
  }
  return 'ATX';
}

function cleanModelTitle(rawTitle: string, brand: string): string {
  let cleaned = decodeHtmlEntities(rawTitle);
  const brandPrefix = new RegExp(`^${brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s+`, 'i');
  cleaned = cleaned.replace(brandPrefix, '');
  cleaned = cleaned
    .replace(/\b(?:Intel|AMD)\s+(?:AM4|AM5|LGA\s*\d+)\s+(?:DDR[345]\s+)?(?:Micro|Mikro|Mini|E)?\s*-?\s*ATX\s+Anakart$/i, '')
    .replace(/\b(?:Micro|Mikro|Mini|E)?\s*-?\s*ATX\s+Anakart$/i, '')
    .replace(/\bAnakart$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || decodeHtmlEntities(rawTitle);
}

function normalizeAkakceImageUrl(rawSrc?: string): string | undefined {
  if (!rawSrc) return undefined;
  const trimmed = rawSrc.trim();
  if (!trimmed || trimmed.startsWith('data:') || /blank|spacer|placeholder|1x1/i.test(trimmed)) {
    return undefined;
  }
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  if (trimmed.startsWith('/')) return `https://cdn.akakce.com${trimmed}`;
  return trimmed;
}

function buildMotherboardFromRaw(params: {
  prId: string;
  href: string;
  rawTitle: string;
  price: number;
  imageUrl?: string;
  hintChipset?: string;
}): MotherboardComponent | null {
  const { prId, href, rawTitle, price, imageUrl, hintChipset } = params;
  if (!href.includes('/anakart/en-ucuz-') || !Number.isFinite(price) || price <= 0) {
    return null;
  }

  const title = decodeHtmlEntities(rawTitle);
  // Exclude obsolete DDR3-only boards unless they mention DDR4/DDR5
  if (/ddr3/i.test(title) && !/ddr4|ddr5/i.test(title)) {
    return null;
  }

  const matched = detectChipsetAndSocket(title, hintChipset);
  if (!matched) return null;

  const { chipset, socket } = matched;
  const brand = detectBrand(title);
  const memoryType = detectMemoryType(title, socket);
  const formFactor = detectFormFactor(title);
  const wifi = /wi-?fi|wifi\s*[567]e?/i.test(title);
  const entryTierChipsets = new Set([
    'A320',
    'A520',
    'A620',
    'H110',
    'H310',
    'H410',
    'H510',
    'H610',
    'H810',
  ]);
  const memorySlots =
    formFactor === 'ITX' || entryTierChipsets.has(chipset) || /\b(?:s2h|hdv|-k\b|-e\b)\b/i.test(title)
      ? 2
      : 4;
  const maxMemoryGb =
    memoryType === 'DDR5' ? (memorySlots === 4 ? 192 : 96) : memorySlots === 4 ? 128 : 64;

  const pcie5Chipsets = new Set(['X870E', 'X870', 'B850', 'B650E', 'X670E', 'Z890', 'W880', 'Z790']);
  const pcieGen: 3 | 4 | 5 =
    pcie5Chipsets.has(chipset) || /pcie\s*5\.0/i.test(title)
      ? 5
      : socket === 'AM5' ||
          socket === 'LGA1851' ||
          socket === 'LGA1700' ||
          socket === 'LGA1200' ||
          chipset === 'B550' ||
          chipset === 'X570'
        ? 4
        : 3;

  const m2Slots = pcieGen === 5 ? 3 : entryTierChipsets.has(chipset) ? 1 : 2;

  const isFlagshipChipset = /^(?:Z|X|W)/.test(chipset);
  const isMidChipset = /^(?:B|H[678]70|Q)/.test(chipset);
  let performanceScore = isFlagshipChipset ? 78 : isMidChipset ? 56 : 34;
  if (memoryType === 'DDR5') performanceScore += 10;
  if (wifi) performanceScore += 4;
  if (pcieGen === 5) performanceScore += 4;
  performanceScore = Math.min(98, performanceScore);

  const fullUrl = href.startsWith('http') ? href : `https://www.akakce.com${href}`;
  const model = cleanModelTitle(title, brand);
  const specsParts = [
    socket,
    chipset,
    memoryType,
    formFactor,
    wifi ? 'Wi-Fi' : null,
    `${memorySlots} RAM Slotu`,
    `${m2Slots}x M.2 PCIe ${pcieGen}.0`,
  ].filter(Boolean);

  return {
    id: `akakce-mb-${prId}`,
    category: 'motherboard',
    brand,
    model,
    price: Math.round(price),
    performanceScore,
    socket,
    memoryType,
    formFactor,
    chipset,
    memorySlots,
    maxMemoryGb,
    m2Slots,
    pcieGen,
    wifi,
    akakceUrl: fullUrl,
    ...(imageUrl ? { imageUrl } : {}),
    isAiGamingRecommended: (socket === 'AM5' || socket === 'LGA1700' || socket === 'LGA1851') && (isFlagshipChipset || chipset === 'B650' || chipset === 'B850' || chipset === 'B760') && wifi,
    specsSummary: specsParts.join(' · '),
  };
}

export function parseAkakceMotherboardsFromHtml(
  html: string,
  hintChipset?: string
): MotherboardComponent[] {
  if (!html || html.includes('Just a moment')) return [];

  const results: MotherboardComponent[] = [];
  const seenPrIds = new Set<string>();

  // 1. Parse all product <li> tiles (works on both category listings & search pages)
  const liRegex = /<li[^>]*data-pr="(\d+)"[^>]*>([\s\S]*?)<\/li>/gi;
  let match: RegExpExecArray | null;
  while ((match = liRegex.exec(html)) !== null) {
    const prId = match[1];
    if (seenPrIds.has(prId)) continue;
    const body = match[2];

    const hrefMatch = body.match(/href="(\/anakart\/en-ucuz-[^"]+\.html[^"]*)"/i);
    if (!hrefMatch?.[1]) continue;

    const titleMatch =
      body.match(/title="([^"]+)"/i) ||
      body.match(/alt="([^"]+)"/i) ||
      body.match(/<h3[^>]*>([^<]+)<\/h3>/i);
    if (!titleMatch?.[1]) continue;

    const priceMatch = body.match(/<span class="pt_v[89][^"]*">(?:\s|<!--[^>]*-->)*([\d.]+)/i);
    if (!priceMatch?.[1]) continue;

    const price = parseInt(priceMatch[1].replace(/\./g, ''), 10);
    const imgMatch =
      body.match(/<img[^>]+data-src="([^"]+)"/i) ||
      body.match(/<img[^>]+src="([^"]+)"/i);
    const imageUrl = normalizeAkakceImageUrl(imgMatch?.[1]);

    const parsed = buildMotherboardFromRaw({
      prId,
      href: hrefMatch[1],
      rawTitle: titleMatch[1],
      price,
      imageUrl,
      hintChipset,
    });

    if (parsed) {
      seenPrIds.add(prId);
      results.push(parsed);
    }
  }

  return results;
}
