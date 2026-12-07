import { NextResponse } from 'next/server';
import { TRACKED_SYMBOLS } from '@/lib/gecko';

export const revalidate = 300;

const STABLES = new Set(['USDT', 'USDC']);
const BASE = 'https://fapi.binance.com';

type PremiumIndex = {
  symbol: string;
  markPrice: string;
  lastFundingRate: string;
  nextFundingTime: number;
};

async function cachedJson<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const g = globalThis as { __fundingCache?: Map<string, { data: T; expires: number }> };
  g.__fundingCache ??= new Map();
  const hit = g.__fundingCache.get(key);
  if (hit && hit.expires > Date.now()) return hit.data;
  const data = await fn();
  g.__fundingCache.set(key, { data, expires: Date.now() + ttlMs });
  return data;
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { next: { revalidate: 300 } });
  if (!res.ok) throw new Error(`binance ${res.status}`);
  return res.json();
}

export async function GET() {
  try {
    const data = await cachedJson('funding', 300_000, async () => {
      const [premium, btcOi, ethOi] = await Promise.all([
        getJson<PremiumIndex[]>(`${BASE}/fapi/v1/premiumIndex`),
        getJson<{ symbol: string; openInterest: string }>(`${BASE}/fapi/v1/openInterest?symbol=BTCUSDT`).catch(() => null),
        getJson<{ symbol: string; openInterest: string }>(`${BASE}/fapi/v1/openInterest?symbol=ETHUSDT`).catch(() => null),
      ]);

      // Map our tracked tickers onto Binance USDⓈ-M futures symbols.
      const bySymbol = new Map(premium.map((p) => [p.symbol, p]));
      const all = [...TRACKED_SYMBOLS]
        .filter((s) => !STABLES.has(s))
        .map((sym) => {
          const candidates = [`${sym}USDT`, `1000${sym}USDT`, `${sym}USD_PERP`];
          const hit = candidates.map((c) => bySymbol.get(c)).find(Boolean);
          if (!hit) return null;
          const funding = parseFloat(hit.lastFundingRate);
          const mark = parseFloat(hit.markPrice);
          return {
            symbol: sym,
            fundingRate: funding,
            fundingPct: funding * 100,
            markPrice: mark,
            nextFundingTime: hit.nextFundingTime,
          };
        })
        .filter((r): r is NonNullable<typeof r> => r !== null);

      const rows = [...all]
        .sort((a, b) => Math.abs(b.fundingPct) - Math.abs(a.fundingPct))
        .slice(0, 15);

      const avgFundingPct =
        all.length > 0 ? all.reduce((s, r) => s + r.fundingPct, 0) / all.length : null;
      const longSharePct =
        all.length > 0 ? (all.filter((r) => r.fundingRate > 0).length / all.length) * 100 : null;

      const oi = (d: { openInterest: string } | null, mark?: number) =>
        d ? parseFloat(d.openInterest) * (mark ?? 0) : null;
      const btcMark = rows.find((r) => r.symbol === 'BTC')?.markPrice;
      const ethMark = rows.find((r) => r.symbol === 'ETH')?.markPrice;

      return {
        rows,
        avgFundingPct,
        longSharePct,
        openInterest: {
          BTC: oi(btcOi, btcMark),
          ETH: oi(ethOi, ethMark),
        },
        fetchedAt: Date.now(),
      };
    });

    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
    });
  } catch {
    return NextResponse.json({ rows: [], openInterest: {} }, { status: 502 });
  }
}
