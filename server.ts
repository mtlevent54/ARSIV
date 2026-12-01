import 'dotenv/config';
import { execFile } from 'child_process';
import dns from 'dns';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  ALL_COMPONENTS,
  MOTHERBOARDS,
  RAMS,
} from './src/data/catalog.ts';
import { EXTRA_COMPONENTS } from './src/data/peripheralsCatalog.ts';

dns.setDefaultResultOrder('ipv4first');
import { getPlatformBySocket } from './src/data/chipsetTaxonomy.ts';
import { MotherboardComponent, SocketType } from './src/types/pc.ts';
import {
  AKAKCE_CHIPSET_CATEGORY_SLUGS,
  AKAKCE_SOCKET_CATEGORY_SLUGS,
  ALL_TARGET_CHIPSETS,
  extractAkakcePrId,
  parseAkakceMotherboardsFromHtml,
} from './src/utils/akakceMotherboardParser.ts';
import { parseAkakceRamsFromHtml } from './src/utils/akakceRamParser.ts';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const REFRESH_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
const REQUEST_GAP_MS = 3000; // Single serialized pacing avoids Cloudflare 429
const CF_COOLDOWN_MS = 35000;
const MB_CACHE_FILE = '/tmp/akakce_motherboards_cache.json';

interface CachedLookup {
  price: number | null;
  link: string;
  timestamp: number;
}

const lookupCache = new Map<string, CachedLookup>();
const latestBasePrices: Record<string, number> = {};
const latestProductLinks: Record<string, string> = {};
let lastUpdatedAt = Date.now();
let isRefreshing = false;

// Live motherboard store (keyed by id, also indexed by Akakçe prId)
const liveMotherboardsById = new Map<string, MotherboardComponent>();
const mbIdByPrId = new Map<string, string>();
const syncedChipsets = new Set<string>();
const syncedUrls = new Set<string>();
let isMbSyncing = false;
let currentSyncTarget: string | null = null;
let mbLastUpdatedAt = Date.now();
let rateLimitedUntil = 0;

function buildSearchUrl(query: string): string {
  return `https://www.akakce.com/arama/?q=${encodeURIComponent(query)}`;
}

const ALL_TRACKED_COMPONENTS = [...ALL_COMPONENTS, ...EXTRA_COMPONENTS];

for (const item of ALL_TRACKED_COMPONENTS) {
  latestBasePrices[item.id] = item.price;
  latestProductLinks[item.id] =
    item.akakceUrl || buildSearchUrl(`${item.brand} ${item.model}`);
}

for (const mb of MOTHERBOARDS) {
  liveMotherboardsById.set(mb.id, { ...mb });
  const prId = mb.akakceUrl ? extractAkakcePrId(mb.akakceUrl) : null;
  if (prId) mbIdByPrId.set(prId, mb.id);
}

const ramIdByPrId = new Map<string, string>();
for (const ram of RAMS) {
  const prId = ram.akakceUrl ? extractAkakcePrId(ram.akakceUrl) : null;
  if (prId) ramIdByPrId.set(prId, ram.id);
}

function loadMotherboardCacheFromDisk(): void {
  try {
    if (!fs.existsSync(MB_CACHE_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(MB_CACHE_FILE, 'utf8')) as {
      items?: MotherboardComponent[];
      syncedChipsets?: string[];
      syncedUrls?: string[];
      lastUpdatedAt?: number;
    };
    if (Array.isArray(raw.items)) {
      mergeScrapedMotherboards(raw.items, false);
    }
    if (Array.isArray(raw.syncedChipsets)) {
      raw.syncedChipsets.forEach((c) => syncedChipsets.add(c));
    }
    if (Array.isArray(raw.syncedUrls)) {
      raw.syncedUrls.forEach((u) => syncedUrls.add(u));
    }
    if (typeof raw.lastUpdatedAt === 'number') {
      mbLastUpdatedAt = raw.lastUpdatedAt;
    }
  } catch {
    // ignore corrupt temp cache
  }
}

function persistMotherboardCacheToDisk(): void {
  try {
    const payload = {
      items: Array.from(liveMotherboardsById.values()),
      syncedChipsets: Array.from(syncedChipsets),
      syncedUrls: Array.from(syncedUrls),
      lastUpdatedAt: mbLastUpdatedAt,
    };
    fs.writeFileSync(MB_CACHE_FILE, JSON.stringify(payload), 'utf8');
  } catch {
    // ignore tmp write errors
  }
}

function mergeScrapedMotherboards(
  scraped: MotherboardComponent[],
  persist = true
): number {
  let addedOrUpdated = 0;
  for (const item of scraped) {
    const prId = item.akakceUrl ? extractAkakcePrId(item.akakceUrl) : null;
    const existingId = (prId && mbIdByPrId.get(prId)) || item.id;
    const existing = liveMotherboardsById.get(existingId);

    if (existing) {
      if (item.price > 0 && existing.price !== item.price) {
        existing.price = item.price;
        latestBasePrices[existing.id] = item.price;
        addedOrUpdated++;
      }
      if (item.akakceUrl && !existing.akakceUrl) {
        existing.akakceUrl = item.akakceUrl;
      }
      if (existing.akakceUrl) {
        latestProductLinks[existing.id] = existing.akakceUrl;
      }
    } else {
      liveMotherboardsById.set(item.id, item);
      if (prId) mbIdByPrId.set(prId, item.id);
      latestBasePrices[item.id] = item.price;
      if (item.akakceUrl) {
        latestProductLinks[item.id] = item.akakceUrl;
      }
      addedOrUpdated++;
    }
  }

  if (addedOrUpdated > 0) {
    mbLastUpdatedAt = Date.now();
    if (persist) persistMotherboardCacheToDisk();
  }
  return addedOrUpdated;
}

loadMotherboardCacheFromDisk();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Unified serialized priority queue for all outbound Akakçe HTTP calls
interface QueueTask<T> {
  priority: number; // 1 = interactive high, 2 = background low
  run: () => Promise<T>;
  resolve: (val: T) => void;
  reject: (err: unknown) => void;
}

const akakceQueue: QueueTask<unknown>[] = [];
let queueRunning = false;
let lastAkakceRequestAt = 0;

function enqueueAkakceRequest<T>(priority: 1 | 2, run: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const task: QueueTask<T> = { priority, run, resolve, reject };
    if (priority === 1) {
      const insertAt = akakceQueue.findIndex((t) => t.priority > 1);
      if (insertAt === -1) {
        akakceQueue.push(task as QueueTask<unknown>);
      } else {
        akakceQueue.splice(insertAt, 0, task as QueueTask<unknown>);
      }
    } else {
      akakceQueue.push(task as QueueTask<unknown>);
    }
    void drainAkakceQueue();
  });
}

async function drainAkakceQueue(): Promise<void> {
  if (queueRunning) return;
  queueRunning = true;

  try {
    while (akakceQueue.length > 0) {
      const now = Date.now();
      if (rateLimitedUntil > now) {
        await sleep(rateLimitedUntil - now);
      }
      const elapsed = Date.now() - lastAkakceRequestAt;
      if (elapsed < REQUEST_GAP_MS) {
        await sleep(REQUEST_GAP_MS - elapsed);
      }

      const task = akakceQueue.shift();
      if (!task) break;

      lastAkakceRequestAt = Date.now();
      try {
        const result = await task.run();
        task.resolve(result);
      } catch (err) {
        task.reject(err);
      }
    }
  } finally {
    queueRunning = false;
  }
}

const execFileAsync = promisify(execFile);
const AKAKCE_COOKIE_JAR = '/tmp/akakce_server_cookies.txt';

async function fetchHtmlViaJina(url: string): Promise<string | null> {
  try {
    const jinaUrl = `https://r.jina.ai/${url}`;
    const { stdout } = await execFileAsync(
      'curl',
      ['-sS', '-L', '--max-time', '20', '-H', 'X-Return-Format: html', jinaUrl],
      { maxBuffer: 10 * 1024 * 1024, timeout: 22000 }
    );
    if (
      stdout &&
      stdout.length > 5000 &&
      !stdout.includes('Just a moment') &&
      !stdout.includes('Attention Required!') &&
      !stdout.includes('Sorry, you have been blocked')
    ) {
      return stdout;
    }
  } catch {
    // ignore fallback fetch errors
  }
  return null;
}

async function fetchAkakceHtml(
  url: string,
  priority: 1 | 2
): Promise<{ html: string | null; status: number; rateLimited: boolean }> {
  return enqueueAkakceRequest(priority, async () => {
    try {
      const { stdout } = await execFileAsync(
        'curl',
        [
          '-sS',
          '-L',
          '--max-time',
          '12',
          '-b',
          AKAKCE_COOKIE_JAR,
          '-c',
          AKAKCE_COOKIE_JAR,
          '-A',
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          '-H',
          'Accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          '-H',
          'Accept-Language: tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
          '-w',
          '\n__HTTP_CODE__:%{http_code}',
          url,
        ],
        { maxBuffer: 8 * 1024 * 1024, timeout: 14000 }
      );

      const markerIdx = stdout.lastIndexOf('__HTTP_CODE__:');
      const html = markerIdx >= 0 ? stdout.slice(0, markerIdx) : stdout;
      const status =
        markerIdx >= 0
          ? parseInt(stdout.slice(markerIdx + '__HTTP_CODE__:'.length).trim(), 10) || 0
          : 200;

      const isBlocked =
        status === 429 ||
        status === 403 ||
        html.includes('Just a moment') ||
        html.includes('Attention Required!') ||
        html.includes('Sorry, you have been blocked');

      if (!isBlocked && status >= 200 && status < 400 && html) {
        return { html, status, rateLimited: false };
      }

      const fallbackHtml = await fetchHtmlViaJina(url);
      if (fallbackHtml) {
        return { html: fallbackHtml, status: 200, rateLimited: false };
      }

      if (isBlocked) {
        rateLimitedUntil = Date.now() + CF_COOLDOWN_MS;
        return { html: null, status, rateLimited: true };
      }
      return { html: null, status, rateLimited: false };
    } catch {
      const fallbackHtml = await fetchHtmlViaJina(url);
      if (fallbackHtml) {
        return { html: fallbackHtml, status: 200, rateLimited: false };
      }
      return { html: null, status: 0, rateLimited: false };
    }
  });
}

function parseDirectProductPrice(html: string): number | null {
  if (html.includes('Just a moment') || html.includes('aradığınız ürünü bulamadık')) {
    return null;
  }

  const pbMatch = html.match(/<span class="pb_v8"[\s\S]*?<span class="pt_v8[^"]*">([\d.]+)/);
  if (pbMatch?.[1]) {
    const parsed = parseInt(pbMatch[1].replace(/\./g, ''), 10);
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  }

  const metaMatch = html.match(/([\d.]+),\d{2}\s*TL.den başlayan fırsatları yakala/);
  if (metaMatch?.[1]) {
    const parsed = parseInt(metaMatch[1].replace(/\./g, ''), 10);
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  }

  return null;
}

function parseSearchLowestResult(html: string): { price: number | null; link: string | null } {
  if (html.includes('Just a moment') || html.includes('aradığınız ürünü bulamadık')) {
    return { price: null, link: null };
  }

  const liMatch = html.match(/<li[^>]*data-pr="\d+"[^>]*>([\s\S]*?)<\/li>/i);
  if (liMatch?.[1]) {
    const body = liMatch[1];
    const priceMatch = body.match(/<span class="pt_v[89][^"]*">(?:\s|<!--[^>]*-->)*([\d.]+)/i);
    const hrefMatch = body.match(/href="(\/[^"]*en-ucuz-[^"]+\.html[^"]*)"/i);
    const parsedPrice = priceMatch?.[1]
      ? parseInt(priceMatch[1].replace(/\./g, ''), 10)
      : NaN;
    return {
      price: !Number.isNaN(parsedPrice) && parsedPrice > 0 ? parsedPrice : null,
      link: hrefMatch?.[1] ? `https://www.akakce.com${hrefMatch[1]}` : null,
    };
  }

  return { price: null, link: null };
}

async function fetchProductPagePrice(
  productUrl: string,
  fallbackPrice: number,
  forceRefresh = false,
  priority: 1 | 2 = 2
): Promise<{ price: number | null; link: string }> {
  const cached = lookupCache.get(productUrl);
  if (!forceRefresh && cached && Date.now() - cached.timestamp < REFRESH_INTERVAL_MS) {
    return { price: cached.price, link: cached.link };
  }

  const { html } = await fetchAkakceHtml(productUrl, priority);
  if (!html) {
    return { price: cached?.price ?? fallbackPrice, link: productUrl };
  }

  if (productUrl.includes('/arama/')) {
    const searchRes = parseSearchLowestResult(html);
    if (searchRes.price !== null) {
      const resolvedLink = searchRes.link ?? productUrl;
      lookupCache.set(productUrl, {
        price: searchRes.price,
        link: resolvedLink,
        timestamp: Date.now(),
      });
      return { price: searchRes.price, link: resolvedLink };
    }
    return { price: cached?.price ?? fallbackPrice, link: searchRes.link ?? productUrl };
  }

  const parsedPrice = parseDirectProductPrice(html);
  if (parsedPrice !== null) {
    lookupCache.set(productUrl, {
      price: parsedPrice,
      link: productUrl,
      timestamp: Date.now(),
    });
    return { price: parsedPrice, link: productUrl };
  }

  // If page loaded cleanly without rate-limit but has no active price box, item is out of stock (0)
  if (!html.includes('Just a moment') && html.includes('<h1')) {
    lookupCache.set(productUrl, {
      price: 0,
      link: productUrl,
      timestamp: Date.now(),
    });
    return { price: 0, link: productUrl };
  }

  return { price: cached?.price ?? fallbackPrice, link: productUrl };
}

async function syncRamPricesSilently(): Promise<void> {
  const sections: Array<{
    baseSlug: string;
    memoryType?: 'DDR4' | 'DDR5';
    maxPages: number;
  }> = [
    { baseSlug: '/ram/pc-ram', maxPages: 30 },
    { baseSlug: '/ram/ddr5', memoryType: 'DDR5', maxPages: 12 },
  ];

  for (const section of sections) {
    for (let page = 1; page <= section.maxPages; page++) {
      const url =
        page === 1
          ? `https://www.akakce.com${section.baseSlug}.html`
          : `https://www.akakce.com${section.baseSlug},${page}.html`;
      const { html, rateLimited } = await fetchAkakceHtml(url, 2);
      if (rateLimited || !html) break;

      const parsed = parseAkakceRamsFromHtml(html, section.memoryType);
      for (const ram of parsed) {
        const prId = ram.akakceUrl ? extractAkakcePrId(ram.akakceUrl) : null;
        const targetId = (prId && ramIdByPrId.get(prId)) || ram.id;
        if (latestBasePrices[targetId] !== undefined && ram.price > 0) {
          latestBasePrices[targetId] = ram.price;
          if (ram.akakceUrl && !latestProductLinks[targetId]) {
            latestProductLinks[targetId] = ram.akakceUrl;
          }
        }
      }

      const nextPageMarker = `${section.baseSlug},${page + 1}.html`;
      if (!html.includes(nextPageMarker)) break;
    }
  }
}

async function refreshAllPricesInBackground(): Promise<void> {
  if (isRefreshing) return;
  isRefreshing = true;

  try {
    // Silently refresh RAM prices from Akakçe category listings every 5 minutes (images stay cached locally)
    await syncRamPricesSilently();

    // Only synchronize non-seeded individual product prices in the background every 5 minutes
    for (const item of ALL_TRACKED_COMPONENTS) {
      if (
        !item.akakceUrl ||
        item.id.startsWith('akakce-mb-') ||
        item.id.startsWith('akakce-ram-') ||
        item.akakceUrl.includes('/arama/')
      ) {
        continue;
      }
      const { price, link } = await fetchProductPagePrice(item.akakceUrl, item.price, true, 2);
      if (price !== null) {
        latestBasePrices[item.id] = price;
      }
      latestProductLinks[item.id] = link;
    }
    lastUpdatedAt = Date.now();
  } finally {
    isRefreshing = false;
  }
}

async function crawlMotherboardUrl(
  url: string,
  hintChipset: string | undefined,
  priority: 1 | 2
): Promise<{ parsedCount: number; addedCount: number; rateLimited: boolean }> {
  const { html, rateLimited } = await fetchAkakceHtml(url, priority);
  if (!html) {
    return { parsedCount: 0, addedCount: 0, rateLimited };
  }

  const parsed = parseAkakceMotherboardsFromHtml(html, hintChipset);
  const addedCount = mergeScrapedMotherboards(parsed, true);
  syncedUrls.add(url);
  return { parsedCount: parsed.length, addedCount, rateLimited: false };
}

async function fetchChipsetMotherboardsOnDemand(
  chipset: string,
  socket?: SocketType
): Promise<{
  addedCount: number;
  rateLimited: boolean;
}> {
  const matchedEntry = ALL_TARGET_CHIPSETS.find(
    (entry) => entry.chipset.toLowerCase() === chipset.trim().toLowerCase()
  );
  if (!matchedEntry) {
    return { addedCount: 0, rateLimited: false };
  }

  const canonicalChipset = matchedEntry.chipset;
  const resolvedSocket = socket || matchedEntry.socket;
  const platform = getPlatformBySocket(resolvedSocket);

  let totalAdded = 0;
  let sawRateLimit = false;

  const categorySlug = AKAKCE_CHIPSET_CATEGORY_SLUGS[canonicalChipset];
  if (categorySlug) {
    const categoryUrl = `https://www.akakce.com${categorySlug}`;
    const res1 = await crawlMotherboardUrl(categoryUrl, canonicalChipset, 1);
    totalAdded += res1.addedCount;
    if (res1.rateLimited) sawRateLimit = true;

    if (!res1.rateLimited && res1.parsedCount >= 28) {
      const page2Url = categoryUrl.replace(/\.html$/, ',2.html');
      const res2 = await crawlMotherboardUrl(page2Url, canonicalChipset, 1);
      totalAdded += res2.addedCount;
      if (res2.rateLimited) sawRateLimit = true;
    }
  }

  if (!sawRateLimit) {
    const searchUrl = buildSearchUrl(`${platform} ${canonicalChipset} anakart`);
    const searchRes = await crawlMotherboardUrl(searchUrl, canonicalChipset, 1);
    totalAdded += searchRes.addedCount;
    if (searchRes.rateLimited) sawRateLimit = true;
  }

  if (!sawRateLimit) {
    syncedChipsets.add(canonicalChipset);
    persistMotherboardCacheToDisk();
  }

  return { addedCount: totalAdded, rateLimited: sawRateLimit };
}

async function fetchSocketMotherboardsOnDemand(socket: SocketType): Promise<{
  addedCount: number;
  rateLimited: boolean;
}> {
  const slug = AKAKCE_SOCKET_CATEGORY_SLUGS[socket];
  if (!slug) return { addedCount: 0, rateLimited: false };
  const url = slug.startsWith('http') ? slug : `https://www.akakce.com${slug}`;
  const res1 = await crawlMotherboardUrl(url, undefined, 1);
  let totalAdded = res1.addedCount;
  let rateLimited = res1.rateLimited;

  if (!rateLimited && slug.endsWith('.html') && res1.parsedCount >= 28) {
    const page2 = `https://www.akakce.com${slug.replace(/\.html$/, ',2.html')}`;
    const res2 = await crawlMotherboardUrl(page2, undefined, 1);
    totalAdded += res2.addedCount;
    if (res2.rateLimited) rateLimited = true;
  }

  return { addedCount: totalAdded, rateLimited };
}

async function syncAllMotherboardsInBackground(forceRefresh = false): Promise<void> {
  if (isMbSyncing) return;
  isMbSyncing = true;

  try {
    // 1. Socket overview pages first (yields large batches across AM4/AM5/LGA1700/1200/1151/1851)
    for (const [sock, slug] of Object.entries(AKAKCE_SOCKET_CATEGORY_SLUGS)) {
      const url = slug.startsWith('http') ? slug : `https://www.akakce.com${slug}`;
      if (forceRefresh || !syncedUrls.has(url)) {
        currentSyncTarget = `${sock} soket anakartları`;
        const res = await crawlMotherboardUrl(url, undefined, 2);
        if (!res.rateLimited && slug.endsWith('.html') && res.parsedCount >= 30) {
          const p2 = `https://www.akakce.com${slug.replace(/\.html$/, ',2.html')}`;
          if (forceRefresh || !syncedUrls.has(p2)) {
            await crawlMotherboardUrl(p2, undefined, 2);
          }
        }
      }
    }

    // 2. General motherboard pages 1..8
    for (let page = 1; page <= 8; page++) {
      const url =
        page === 1
          ? 'https://www.akakce.com/anakart.html'
          : `https://www.akakce.com/anakart,${page}.html`;
      if (!forceRefresh && syncedUrls.has(url)) continue;
      currentSyncTarget = `Senkronizasyon · Anakart Sayfa ${page}`;
      const res = await crawlMotherboardUrl(url, undefined, 2);
      if (res.parsedCount === 0 && !res.rateLimited) break;
    }

    // 3. Every remaining chipset in the 61-chipset taxonomy
    for (const { chipset, socket } of ALL_TARGET_CHIPSETS) {
      if (!forceRefresh && syncedChipsets.has(chipset)) continue;
      currentSyncTarget = `${socket} · ${chipset}`;
      const platform = getPlatformBySocket(socket);
      const categorySlug = AKAKCE_CHIPSET_CATEGORY_SLUGS[chipset];
      let sawRateLimit = false;

      if (categorySlug) {
        const catUrl = `https://www.akakce.com${categorySlug}`;
        const res1 = await crawlMotherboardUrl(catUrl, chipset, 2);
        if (res1.rateLimited) sawRateLimit = true;
      }

      if (!sawRateLimit) {
        const searchUrl = buildSearchUrl(`${platform} ${chipset} anakart`);
        const resSearch = await crawlMotherboardUrl(searchUrl, chipset, 2);
        if (resSearch.rateLimited) sawRateLimit = true;
      }

      if (!sawRateLimit) {
        syncedChipsets.add(chipset);
        persistMotherboardCacheToDisk();
      }
    }
  } finally {
    isMbSyncing = false;
    currentSyncTarget = null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/prices', (_req, res) => {
    res.json({
      prices: latestBasePrices,
      links: latestProductLinks,
      updatedAt: lastUpdatedAt,
    });
  });

  app.get('/api/motherboards/live', (_req, res) => {
    res.json({
      items: Array.from(liveMotherboardsById.values()),
      syncedChipsets: Array.from(syncedChipsets),
      totalChipsets: ALL_TARGET_CHIPSETS.length,
      isSyncing: isMbSyncing,
      currentTarget: currentSyncTarget,
      lastUpdatedAt: mbLastUpdatedAt,
      rateLimitedUntil,
    });
  });

  app.get('/api/motherboards/fetch', async (req, res) => {
    const chipsetParam = typeof req.query.chipset === 'string' ? req.query.chipset.trim() : '';
    const socketParam = typeof req.query.socket === 'string' ? (req.query.socket.trim() as SocketType) : undefined;

    if (!chipsetParam && !socketParam) {
      res.status(400).json({ error: 'socket veya chipset parametresi gerekli.' });
      return;
    }

    const fetchPromise = chipsetParam
      ? fetchChipsetMotherboardsOnDemand(chipsetParam, socketParam)
      : socketParam && AKAKCE_SOCKET_CATEGORY_SLUGS[socketParam]
        ? fetchSocketMotherboardsOnDemand(socketParam)
        : Promise.resolve({ addedCount: 0, rateLimited: false });

    const { addedCount, rateLimited } = await Promise.race([
      fetchPromise,
      new Promise<{ addedCount: number; rateLimited: boolean }>((resolve) =>
        setTimeout(() => resolve({ addedCount: 0, rateLimited: false }), 15000)
      ),
    ]);

    const allItems = Array.from(liveMotherboardsById.values());
    const matchedChipsetItems = chipsetParam
      ? allItems.filter((mb) => mb.chipset.toLowerCase() === chipsetParam.toLowerCase())
      : socketParam
        ? allItems.filter((mb) => mb.socket === socketParam)
        : allItems;

    res.json({
      items: allItems,
      matchedCount: matchedChipsetItems.length,
      addedCount,
      syncedChipsets: Array.from(syncedChipsets),
      totalChipsets: ALL_TARGET_CHIPSETS.length,
      isSyncing: isMbSyncing,
      rateLimited,
      lastUpdatedAt: mbLastUpdatedAt,
    });
  });

  app.post('/api/motherboards/sync-all', (_req, res) => {
    if (!isMbSyncing) {
      void syncAllMotherboardsInBackground();
    }
    res.json({
      started: true,
      isSyncing: true,
      syncedChipsets: Array.from(syncedChipsets),
      totalChipsets: ALL_TARGET_CHIPSETS.length,
      currentTarget: currentSyncTarget,
    });
  });

  app.get('/api/price-lookup', async (req, res) => {
    const id = typeof req.query.id === 'string' ? req.query.id : '';
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const fallback = Number(req.query.fallback) || 0;
    const forceLive = req.query.live === '1';

    const matchedById = id
      ? ALL_TRACKED_COMPONENTS.find((c) => c.id === id) ?? liveMotherboardsById.get(id)
      : undefined;
    const matchedByQuery =
      !matchedById && q
        ? ALL_TRACKED_COMPONENTS.find(
            (c) => `${c.brand} ${c.model}`.toLowerCase() === q.trim().toLowerCase()
          ) ??
          Array.from(liveMotherboardsById.values()).find(
            (c) => `${c.brand} ${c.model}`.toLowerCase() === q.trim().toLowerCase()
          )
        : undefined;
    const targetItem = matchedById || matchedByQuery;

    if (targetItem) {
      const cachedPrice = latestBasePrices[targetItem.id] ?? targetItem.price;
      const cachedLink =
        latestProductLinks[targetItem.id] ||
        targetItem.akakceUrl ||
        buildSearchUrl(`${targetItem.brand} ${targetItem.model}`);

      if (!forceLive || !targetItem.akakceUrl) {
        res.json({
          query: q || `${targetItem.brand} ${targetItem.model}`,
          basePrice: cachedPrice,
          link: cachedLink,
          live: Boolean(latestBasePrices[targetItem.id]),
        });
        return;
      }

      const liveResult = await Promise.race([
        fetchProductPagePrice(targetItem.akakceUrl, cachedPrice, false, 1),
        new Promise<{ price: number | null; link: string }>((resolve) =>
          setTimeout(() => resolve({ price: cachedPrice, link: cachedLink }), 5000)
        ),
      ]);

      if (liveResult.price !== null) {
        latestBasePrices[targetItem.id] = liveResult.price;
      }
      latestProductLinks[targetItem.id] = liveResult.link;
      res.json({
        query: q || `${targetItem.brand} ${targetItem.model}`,
        basePrice: liveResult.price ?? cachedPrice,
        link: liveResult.link,
        live: liveResult.price !== null,
      });
      return;
    }

    if (!q.trim()) {
      res.status(400).json({ error: 'Eksik ürün sorgusu' });
      return;
    }

    res.json({
      query: q,
      basePrice: fallback,
      link: buildSearchUrl(q),
      live: false,
    });
  });

  app.get('/api/export-project.zip', async (_req, res) => {
    const zipOutputPath = '/tmp/parcakur-proje.zip';
    const pyScript = [
      'import os, zipfile',
      'root = os.getcwd()',
      'out_path = "/tmp/parcakur-proje.zip"',
      'exclude_dirs = {"node_modules", "dist", ".git", "coverage", "build"}',
      'exclude_files = {"firebase-applet-config.json", "bun.lock"}',
      'with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED) as zf:',
      '    for dirpath, dirnames, filenames in os.walk(root):',
      '        rel_dir = os.path.relpath(dirpath, root)',
      '        if rel_dir == ".": rel_dir = ""',
      '        dirnames[:] = [d for d in dirnames if d not in exclude_dirs and not (rel_dir == "public/assets" and d == "aistudio")]',
      '        for fn in filenames:',
      '            if fn in exclude_files or fn.endswith(".zip") or (fn.startswith(".env") and fn != ".env.example"):',
      '                continue',
      '            full_path = os.path.join(dirpath, fn)',
      '            arcname = os.path.join(rel_dir, fn) if rel_dir else fn',
      '            zf.write(full_path, arcname)',
    ].join('\n');

    try {
      await execFileAsync('python3', ['-c', pyScript], { cwd: __dirname, timeout: 20000 });
      if (!fs.existsSync(zipOutputPath)) {
        res.status(500).json({ error: 'ZIP arşivi oluşturulamadı.' });
        return;
      }
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="parcakur-proje.zip"');
      res.sendFile(zipOutputPath);
    } catch {
      res.status(500).json({ error: 'ZIP arşivi hazırlanırken bir hata oluştu.' });
    }
  });

  app.get('/api/export-project.json', async (_req, res) => {
    const jsonOutputPath = '/tmp/parcakur-proje.json';
    const pyScript = [
      'import os, json',
      'root = os.getcwd()',
      'out_path = "/tmp/parcakur-proje.json"',
      'exclude_dirs = {"node_modules", "dist", ".git", "coverage", "build"}',
      'exclude_files = {"firebase-applet-config.json", "bun.lock"}',
      'files_list = []',
      'for dirpath, dirnames, filenames in os.walk(root):',
      '    rel_dir = os.path.relpath(dirpath, root)',
      '    if rel_dir == ".": rel_dir = ""',
      '    dirnames[:] = [d for d in dirnames if d not in exclude_dirs and not (rel_dir == "public/assets" and d == "aistudio")]',
      '    for fn in filenames:',
      '        if fn in exclude_files or fn.endswith(".zip") or fn.endswith(".tar.gz") or (fn.startswith(".env") and fn != ".env.example"):',
      '            continue',
      '        full_path = os.path.join(dirpath, fn)',
      '        arcname = os.path.join(rel_dir, fn) if rel_dir else fn',
      '        try:',
      '            with open(full_path, "r", encoding="utf-8") as f:',
      '                content = f.read()',
      '            files_list.append({"path": arcname, "content": content})',
      '        except Exception:',
      '            pass',
      'meta = {}',
      'if os.path.exists("metadata.json"):',
      '    try:',
      '        with open("metadata.json", "r", encoding="utf-8") as f:',
      '            meta = json.load(f)',
      '    except Exception:',
      '        pass',
      'bundle = {"name": meta.get("name", "ParçaKur"), "description": meta.get("description", ""), "files": files_list}',
      'with open(out_path, "w", encoding="utf-8") as f:',
      '    json.dump(bundle, f, ensure_ascii=False, indent=2)',
    ].join('\n');

    try {
      await execFileAsync('python3', ['-c', pyScript], { cwd: __dirname, timeout: 20000 });
      if (!fs.existsSync(jsonOutputPath)) {
        res.status(500).json({ error: 'JSON dosyası oluşturulamadı.' });
        return;
      }
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename="parcakur-proje.json"');
      res.sendFile(jsonOutputPath);
    } catch {
      res.status(500).json({ error: 'JSON dosyası hazırlanırken bir hata oluştu.' });
    }
  });

  app.get('/api/export-project.tar.gz', async (_req, res) => {
    const tgzOutputPath = '/tmp/parcakur-proje.tar.gz';
    const pyScript = [
      'import os, tarfile',
      'root = os.getcwd()',
      'out_path = "/tmp/parcakur-proje.tar.gz"',
      'exclude_dirs = {"node_modules", "dist", ".git", "coverage", "build"}',
      'exclude_files = {"firebase-applet-config.json", "bun.lock"}',
      'with tarfile.open(out_path, "w:gz") as tar:',
      '    for dirpath, dirnames, filenames in os.walk(root):',
      '        rel_dir = os.path.relpath(dirpath, root)',
      '        if rel_dir == ".": rel_dir = ""',
      '        dirnames[:] = [d for d in dirnames if d not in exclude_dirs and not (rel_dir == "public/assets" and d == "aistudio")]',
      '        for fn in filenames:',
      '            if fn in exclude_files or fn.endswith(".zip") or fn.endswith(".tar.gz") or (fn.startswith(".env") and fn != ".env.example"):',
      '                continue',
      '            full_path = os.path.join(dirpath, fn)',
      '            arcname = os.path.join(rel_dir, fn) if rel_dir else fn',
      '            tar.add(full_path, arcname)',
    ].join('\n');

    try {
      await execFileAsync('python3', ['-c', pyScript], { cwd: __dirname, timeout: 20000 });
      if (!fs.existsSync(tgzOutputPath)) {
        res.status(500).json({ error: 'TAR.GZ arşivi oluşturulamadı.' });
        return;
      }
      res.setHeader('Content-Type', 'application/gzip');
      res.setHeader('Content-Disposition', 'attachment; filename="parcakur-proje.tar.gz"');
      res.sendFile(tgzOutputPath);
    } catch {
      res.status(500).json({ error: 'TAR.GZ arşivi hazırlanırken bir hata oluştu.' });
    }
  });

  app.post('/api/rabai/chat', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY ayarlı değil. Lütfen Ayarlar > Gizli Anahtarlar (Secrets) panelinden API anahtarınızı kontrol edin.',
      });
      return;
    }

    const body = req.body as {
      messages?: Array<{ role?: string; text?: string }>;
      buildSummary?: string;
      totalPrice?: number;
      targetBudget?: number | null;
      usageProfile?: string;
    };

    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
    const sanitized = rawMessages
      .filter(
        (m): m is { role: 'user' | 'model'; text: string } =>
          (m?.role === 'user' || m?.role === 'model') &&
          typeof m?.text === 'string' &&
          m.text.trim().length > 0
      )
      .slice(-16);

    const firstUserIdx = sanitized.findIndex((m) => m.role === 'user');
    if (firstUserIdx === -1) {
      res.status(400).json({ error: 'Lütfen geçerli bir soru yazın.' });
      return;
    }

    const contents = sanitized.slice(firstUserIdx).map((m) => ({
      role: m.role,
      parts: [{ text: m.text.trim() }],
    }));

    const buildSummary =
      typeof body?.buildSummary === 'string' && body.buildSummary.trim()
        ? body.buildSummary.trim()
        : 'Henüz parça seçilmedi.';
    const totalPrice =
      typeof body?.totalPrice === 'number' && body.totalPrice > 0
        ? `${body.totalPrice.toLocaleString('tr-TR')} TL`
        : 'Belirlenmedi';
    const targetBudget =
      typeof body?.targetBudget === 'number' && body.targetBudget > 0
        ? `${body.targetBudget.toLocaleString('tr-TR')} TL`
        : 'Bütçe sınırı yok';
    const usageProfile =
      typeof body?.usageProfile === 'string' && body.usageProfile.trim()
        ? body.usageProfile.trim()
        : 'Genel / Oyun';

    const systemInstruction = [
      'Sen RABAI, ParçaKur PC Toplama Sihirbazının Türkçe konuşan kıdemli donanım ve FPS optimizasyon uzmanısın.',
      'Görevin: Kullanıcının seçili sistemini, hedef bütçesini ve oynadığı oyunları analiz ederek net, pratik ve ölçülebilir FPS tavsiyeleri vermektir.',
      'Yanıtlarını kısa, okunaklı maddeler halinde tut (gereksiz uzun girişlerden kaçın).',
      'Kapsayacağın teknik noktalar: 1080p/1440p/4K tahmini FPS aralıkları, CPU/GPU darboğaz kontrolü, NVIDIA (DLSS, Frame Generation, Reflex) ve AMD (FSR, Anti-Lag, Radeon Chill/Boost) sürücü ayarları, BIOS XMP/EXPO ve ReBAR tavsiyeleri.',
      'Eğer sistemde parça eksikse, kullanıcının hedefine uygun DDR4 veya DDR5 mantıklı bir CPU + GPU ikilisi öner.',
      '',
      `Aktif Kullanım Profili: ${usageProfile}`,
      `Hedef Bütçe: ${targetBudget}`,
      `Mevcut Toplam Fiyat: ${totalPrice}`,
      `Seçili Sistem Parçaları:\n${buildSummary}`,
    ].join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'RABAI boş yanıt döndürdü. Lütfen sorunuzu biraz değiştirip tekrar deneyin.',
        });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const status =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      const rawMessage = err instanceof Error ? err.message : String(err);

      if (
        status === 403 ||
        status === 400 ||
        rawMessage.includes('PERMISSION_DENIED') ||
        rawMessage.includes('API_KEY_INVALID')
      ) {
        res.status(status === 400 ? 400 : 403).json({
          error:
            'Gemini API anahtarı geçersiz veya yetkisiz görünüyor. Lütfen Ayarlar > Gizli Anahtarlar (Secrets) panelinden GEMINI_API_KEY değerini kontrol edin.',
        });
        return;
      }

      if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error:
            'API kullanım kotası doldu. Lütfen kısa süre sonra tekrar deneyin veya Ayarlar > Gizli Anahtarlar panelinden faturalandırmalı bir anahtar seçin.',
        });
        return;
      }

      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: `RABAI servisine erişilemedi: ${rawMessage}`,
      });
    }
  });

  setTimeout(() => {
    void refreshAllPricesInBackground();
  }, 15000);

  setTimeout(() => {
    void syncAllMotherboardsInBackground(false);
  }, 30000);

  setInterval(() => {
    void refreshAllPricesInBackground();
    void syncAllMotherboardsInBackground(true);
  }, REFRESH_INTERVAL_MS);

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build bulunamadı');
      }
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
