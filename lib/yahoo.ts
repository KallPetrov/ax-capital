// Yahoo Finance unofficial chart API — fallback when CoinGecko rate-limits us.
// Docs: https://finance.yahoo.com/quote/BTC-USD (chart endpoint used by many OSS libs)

export type OhlcPoint = [number, number, number, number, number]; // [t, o, h, l, c]

type YahooChart = {
  chart?: {
    result?: {
      timestamp?: number[];
      indicators?: {
        quote?: {
          open?: (number | null)[];
          high?: (number | null)[];
          low?: (number | null)[];
          close?: (number | null)[];
        }[];
      };
    }[];
    error?: { code?: string; description?: string };
  };
};

const RANGES: Record<number, { range: string; interval: string; sliceHours?: number }> = {
  1: { range: '1d', interval: '30m', sliceHours: 24 },
  7: { range: '1mo', interval: '1h', sliceHours: 24 * 7 },
  30: { range: '1mo', interval: '1h', sliceHours: 24 * 30 },
  90: { range: '3mo', interval: '1d' },
  365: { range: '1y', interval: '1d' },
};

// Some CoinGecko ids differ from Yahoo tickers
const SYMBOL_OVERRIDES: Record<string, string> = {
  TON: 'GRAM',
  SHIB: 'SHIB',
  PEPE: 'PEPE',
};

export function yahooSymbol(symbol: string): string {
  const s = SYMBOL_OVERRIDES[symbol.toUpperCase()] ?? symbol.toUpperCase();
  return `${s}-USD`;
}

export async function fetchYahooOhlc(symbol: string, days: number): Promise<OhlcPoint[]> {
  const cfg = RANGES[days] ?? RANGES[7];
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${yahooSymbol(symbol)}?range=${cfg.range}&interval=${cfg.interval}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AXCapital/1.0)' },
    next: { revalidate: 300 },
  });
  if (!res.ok) throw new Error(`Yahoo API error (${res.status})`);
  const json = (await res.json()) as YahooChart;
  const result = json.chart?.result?.[0];
  const q = result?.indicators?.quote?.[0];
  const ts = result?.timestamp;
  if (!ts || !q?.close) return [];

  let points: OhlcPoint[] = ts
    .map((t, i) => {
      const o = q.open?.[i];
      const h = q.high?.[i];
      const l = q.low?.[i];
      const c = q.close?.[i];
      if (o == null || h == null || l == null || c == null) return null;
      return [t * 1000, o, h, l, c] as OhlcPoint;
    })
    .filter((p): p is OhlcPoint => p !== null);

  if (cfg.sliceHours) {
    const cutoff = Date.now() - cfg.sliceHours * 3600_000;
    points = points.filter((p) => p[0] >= cutoff);
  }
  return points;
}
