'use client';

import { useEffect, useRef, useState } from 'react';
import type { OhlcPoint } from '@/lib/gecko';
import { useCurrency, fmtPriceCur } from '@/lib/currency';
import { useLang } from '@/lib/i18n';

const W = 220;
const H = 64;

const cache = new Map<string, OhlcPoint[]>();

export default function CoinCandlePreview({ coinId, symbol }: { coinId: string; symbol: string }) {
  const { lang } = useLang();
  useCurrency();
  const [candles, setCandles] = useState<OhlcPoint[] | null>(cache.get(coinId) ?? null);
  const fetched = useRef(false);

  useEffect(() => {
    if (fetched.current) return;
    fetched.current = true;
    if (cache.has(coinId)) return;
    fetch(`/api/chart?coin=${coinId}&days=1&type=ohlc&sym=${symbol}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (Array.isArray(j?.candles)) {
          cache.set(coinId, j.candles);
          setCandles(j.candles);
        }
      })
      .catch(() => {});
  }, [coinId, symbol]);

  if (!candles || candles.length === 0) return null;

  const highs = candles.map((c) => c[2]);
  const lows = candles.map((c) => c[3]);
  const min = Math.min(...lows);
  const max = Math.max(...highs);
  const range = max - min || 1;
  const slot = W / candles.length;
  const bodyW = Math.max(1.5, Math.min(8, slot * 0.6));
  const locale = lang === 'bg' ? 'bg-BG' : 'en-US';
  const y = (p: number) => 4 + (1 - (p - min) / range) * (H - 24);

  return (
    <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-[240px] -translate-x-1/2 rounded-xl border border-border bg-card p-2 shadow-xl">
      <svg viewBox={`0 0 ${W} ${H + 14}`} className="h-20 w-full">
        {candles.map(([t, o, h, l, c], i) => {
          const x = i * slot + slot / 2;
          const up = c >= o;
          const color = up ? '#34d399' : '#f87171';
          const top = Math.min(y(o), y(c));
          return (
            <g key={t}>
              <line x1={x} x2={x} y1={y(h)} y2={y(l)} stroke={color} strokeWidth={0.8} />
              <rect x={x - bodyW / 2} y={top} width={bodyW} height={Math.max(1, Math.abs(y(c) - y(o)))} fill={color} rx={0.5} />
            </g>
          );
        })}
        <text x={W - 2} y={H + 10} textAnchor="end" fontSize={9} fill="hsl(215 15% 62%)">
          {new Date(candles[candles.length - 1][0]).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
        </text>
      </svg>
      <p className="mt-1 text-center font-mono text-[10px] text-muted-foreground">
        {fmtPriceCur(candles[candles.length - 1][4])}
      </p>
    </div>
  );
}
