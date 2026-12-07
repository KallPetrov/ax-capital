import type { Coin } from './types';

const BASE = 'https://api.coingecko.com/api/v3';

const headers: Record<string, string> = {};
if (process.env.COINGECKO_API_KEY) {
  headers['x-cg-demo-api-key'] = process.env.COINGECKO_API_KEY;
}

// Retry on rate-limit / transient errors with linear backoff.
async function fetchCg(url: string, init?: RequestInit & { next?: { revalidate: number } }): Promise<Response> {
  let last: Response | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, init);
    if (res.ok) return res;
    last = res;
    if (res.status !== 429 && res.status < 500) return res;
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
  }
  return last!;
}

// In-memory cache to stay within CoinGecko rate limits.
// Next.js fetch cache alone is not enough in dev / across route handlers.
const memCache = new Map<string, { data: unknown; expires: number }>();

async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = memCache.get(key);
  if (hit && hit.expires > Date.now()) return hit.data as T;
  const data = await fn();
  memCache.set(key, { data, expires: Date.now() + ttlMs });
  // opportunistic cleanup
  if (memCache.size > 500) {
    const now = Date.now();
    for (const [k, v] of memCache) if (v.expires <= now) memCache.delete(k);
  }
  return data;
}

export const TRACKED_SYMBOLS = new Set([
  'BTC', 'ETH', 'USDT', 'XRP', 'BNB', 'SOL', 'USDC', 'DOGE', 'ADA', 'TRX',
  'AVAX', 'LINK', 'SUI', 'SHIB', 'LTC', 'DOT', 'BCH', 'XLM', 'HBAR', 'TON',
  'NEAR', 'UNI', 'APT', 'ICP', 'ETC', 'ATOM', 'FIL', 'ARB', 'OP', 'INJ',
  'AAVE', 'MKR', 'ALGO', 'VET', 'RENDER', 'FET', 'TAO', 'SEI', 'PEPE', 'BONK',
  'WIF', 'FLOKI', 'CRO', 'XMR', 'EOS', 'XTZ', 'SAND', 'MANA', 'AXS', 'GRT',
  'THETA', 'FTM', 'RUNE', 'LDO', 'CRV', 'SNX', 'COMP', '1INCH', 'CHZ', 'ENJ',
  'GALA', 'IMX', 'STX', 'KAVA', 'ZEC', 'DASH', 'NEO', 'IOTA', 'EGLD', 'FLOW',
  'QNT',
]);

export function fetchMarkets(vsCurrency = 'usd', perPage = 50, page = 1, withSparkline = false): Promise<Coin[]> {
  return cached(`markets:${vsCurrency}:${perPage}:${page}:${withSparkline}`, 60_000, async () => {
    const params = new URLSearchParams({
      vs_currency: vsCurrency,
      order: 'market_cap_desc',
      per_page: String(perPage),
      page: String(page),
      sparkline: withSparkline ? 'true' : 'false',
    });
    const res = await fetchCg(`${BASE}/coins/markets?${params.toString()}`, { next: { revalidate: 60 }, headers });
    if (!res.ok) throw new Error(`CoinGecko API error (${res.status})`);
    return res.json();
  });
}

// Coins tracked by CoinGecko id instead of symbol: TON trades as GRAM,
// KAVA/FLOW rank below the fetched window, EOS/MKR/FTM have no market rank.
const TRACKED_IDS = ['the-open-network', 'kava', 'flow', 'eos', 'maker', 'fantom'];

function fetchMarketsByIds(vsCurrency: string, ids: string[], withSparkline: boolean): Promise<Coin[]> {
  return cached(`markets-ids:${vsCurrency}:${ids.join(',')}:${withSparkline}`, 60_000, async () => {
    const params = new URLSearchParams({
      vs_currency: vsCurrency,
      ids: ids.join(','),
      per_page: String(ids.length),
      sparkline: withSparkline ? 'true' : 'false',
    });
    const res = await fetchCg(`${BASE}/coins/markets?${params.toString()}`, { next: { revalidate: 60 }, headers });
    if (!res.ok) throw new Error(`CoinGecko API error (${res.status})`);
    return res.json();
  });
}

export function fetchTrackedMarkets(vsCurrency = 'usd', withSparkline = false): Promise<Coin[]> {
  return cached(`tracked:${vsCurrency}:${withSparkline}`, 60_000, async () => {
    const perPage = 250;
    const [page1, page2, extra] = await Promise.all([
      fetchMarkets(vsCurrency, perPage, 1, withSparkline),
      fetchMarkets(vsCurrency, perPage, 2, withSparkline),
      fetchMarketsByIds(vsCurrency, TRACKED_IDS, withSparkline).catch(() => [] as Coin[]),
    ]);
    const seen = new Set<string>();
    return [...page1, ...page2, ...extra]
      .filter((c) => {
        const tracked = TRACKED_SYMBOLS.has(c.symbol.toUpperCase()) || TRACKED_IDS.includes(c.id);
        if (!tracked) return false;
        if (seen.has(c.id)) return false;
        seen.add(c.id);
        return true;
      })
      .sort((a, b) => (a.market_cap_rank ?? Infinity) - (b.market_cap_rank ?? Infinity));
  });
}

export function fetchMarketsPage(vsCurrency = 'usd', perPage = 250, page = 1, withSparkline = false, category?: string): Promise<Coin[]> {
  return cached(`markets-page:${vsCurrency}:${perPage}:${page}:${withSparkline}:${category ?? ''}`, 60_000, async () => {
    const params = new URLSearchParams({
      vs_currency: vsCurrency,
      order: 'market_cap_desc',
      per_page: String(perPage),
      page: String(page),
      sparkline: withSparkline ? 'true' : 'false',
    });
    if (category) params.set('category', category);
    const res = await fetchCg(`${BASE}/coins/markets?${params.toString()}`, { next: { revalidate: 60 }, headers });
    if (!res.ok) throw new Error(`CoinGecko API error (${res.status})`);
    return res.json();
  });
}

export type CoinCategory = { id: string; name: string; market_cap: number | null };

export function fetchTopCategories(limit = 40): Promise<CoinCategory[]> {
  return cached('categories', 3_600_000, async () => {
    const res = await fetchCg(`${BASE}/coins/categories`, { next: { revalidate: 3600 }, headers });
    if (!res.ok) throw new Error(`CoinGecko API error (${res.status})`);
    const json = (await res.json()) as { id: string; name: string; market_cap: number | null }[];
    return json
      .filter((c) => c.market_cap != null && c.market_cap > 0)
      .sort((a, b) => (b.market_cap ?? 0) - (a.market_cap ?? 0))
      .slice(0, limit)
      .map((c) => ({ id: c.id, name: c.name, market_cap: c.market_cap }));
  });
}

export function fetchGlobalData() {
  return cached('global', 300_000, async () => {
    const res = await fetchCg(`${BASE}/global`, { next: { revalidate: 300 }, headers });
    if (!res.ok) throw new Error(`CoinGecko API error (${res.status})`);
    const json = await res.json();
    return json.data as {
      total_market_cap: Record<string, number>;
      total_volume: Record<string, number>;
      market_cap_change_percentage_24h_usd: number;
      market_cap_percentage: Record<string, number>;
      active_cryptocurrencies: number;
    };
  });
}

export async function fetchTrending() {
  const res = await fetchCg(`${BASE}/search/trending`, { next: { revalidate: 300 }, headers });
  if (!res.ok) throw new Error(`CoinGecko API error (${res.status})`);
  const json = await res.json();
  return json.coins as { item: { id: string; name: string; symbol: string; thumb: string; market_cap_rank: number | null; data: { price: number; price_change_percentage_24h: { usd: number } } } }[];
}

export function fetchMarketChart(coinId: string, days = 7, vsCurrency = 'usd') {
  return cached(`chart:${coinId}:${days}:${vsCurrency}`, 300_000, async () => {
    const res = await fetchCg(`${BASE}/coins/${coinId}/market_chart?vs_currency=${vsCurrency}&days=${days}`, { next: { revalidate: 300 }, headers });
    if (!res.ok) throw new Error(`CoinGecko API error (${res.status})`);
    return (await res.json()) as { prices: [number, number][] };
  });
}

export type OhlcPoint = [number, number, number, number, number]; // [t, open, high, low, close]

export function fetchOhlc(coinId: string, days = 7, vsCurrency = 'usd'): Promise<OhlcPoint[]> {
  return cached(`ohlc:${coinId}:${days}:${vsCurrency}`, 300_000, async () => {
    const res = await fetchCg(`${BASE}/coins/${coinId}/ohlc?vs_currency=${vsCurrency}&days=${days}`, { next: { revalidate: 300 }, headers });
    if (!res.ok) throw new Error(`CoinGecko API error (${res.status})`);
    return (await res.json()) as OhlcPoint[];
  });
}

// % change over `hours` computed from the 7d sparkline (~168 hourly points).
// Captures short-term moves the 24h field misses.
export function sparklineChangeHours(coin: Coin, hours: number): number | null {
  const prices = coin.sparkline_in_7d?.price;
  if (!prices || prices.length < 2) return null;
  const window = Math.min(prices.length - 1, hours);
  const last = prices[prices.length - 1];
  const base = prices[prices.length - 1 - window];
  if (!last || !base) return null;
  return ((last - base) / base) * 100;
}

// % change over `days` computed from the 7d sparkline.
// Captures multi-day moves the 24h field misses (e.g. ALGO's rally).
export function sparklineChange(coin: Coin, days = 7): number | null {
  return sparklineChangeHours(coin, days * 24);
}

export function formatUsd(value: number): string {
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
}

export function formatPrice(value: number): string {
  if (value >= 1) return `$${value.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  return `$${value.toFixed(6).replace(/0+$/, '')}`;
}
