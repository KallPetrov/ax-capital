'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeftRight } from 'lucide-react';
import { sparklineChange } from '@/lib/gecko';
import { useCurrency, fmtUsd, fmtPriceCur } from '@/lib/currency';
import { useLang } from '@/lib/i18n';
import type { Coin } from '@/lib/types';

type ChartPoint = { t: number; a: number | null; b: number | null };

export default function CompareClient() {
  const { lang } = useLang();
  useCurrency();
  const en = lang === 'en';
  const [coins, setCoins] = useState<Coin[]>([]);
  const [idA, setIdA] = useState('bitcoin');
  const [idB, setIdB] = useState('ethereum');
  const [chart, setChart] = useState<ChartPoint[]>([]);
  const [loadingChart, setLoadingChart] = useState(false);

  useEffect(() => {
    fetch('/api/markets')
      .then((r) => (r.ok ? r.json() : []))
      .then(setCoins)
      .catch(() => {});
  }, []);

  const coinA = coins.find((c) => c.id === idA);
  const coinB = coins.find((c) => c.id === idB);

  useEffect(() => {
    if (!idA || !idB || idA === idB) {
      setChart([]);
      return;
    }
    let active = true;
    setLoadingChart(true);
    Promise.all([
      fetch(`/api/chart?coin=${idA}&days=30&sym=${coinA?.symbol ?? ''}`).then((r) => (r.ok ? r.json() : null)),
      fetch(`/api/chart?coin=${idB}&days=30&sym=${coinB?.symbol ?? ''}`).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([ja, jb]) => {
        if (!active) return;
        const pa: [number, number][] = ja?.prices ?? [];
        const pb: [number, number][] = jb?.prices ?? [];
        const baseA = pa[0]?.[1];
        const baseB = pb[0]?.[1];
        if (!baseA || !baseB) {
          setChart([]);
          return;
        }
        // Merge by timestamp (nearest) — both are ~daily/hourly series
        const mapB = new Map(pb.map(([t, p]) => [t, p]));
        const bTimes = pb.map(([t]) => t);
        const merged: ChartPoint[] = pa.map(([t, p]) => {
          // find closest B timestamp within 2h
          let best: number | null = null;
          let bestDiff = Infinity;
          for (const bt of bTimes) {
            const d = Math.abs(bt - t);
            if (d < bestDiff) {
              bestDiff = d;
              best = bt;
            }
            if (bt > t + 7_200_000) break;
          }
          const bp = best != null && bestDiff <= 7_200_000 ? mapB.get(best) : undefined;
          return {
            t,
            a: baseA ? ((p - baseA) / baseA) * 100 : null,
            b: bp != null ? ((bp - baseB) / baseB) * 100 : null,
          };
        });
        setChart(merged.filter((p) => p.a != null));
      })
      .catch(() => active && setChart([]))
      .finally(() => active && setLoadingChart(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idA, idB]);

  const selectCls =
    'w-full rounded-lg border border-border/60 bg-secondary/50 px-3 py-2 text-sm font-medium';

  const statRows: { label: string; a?: string; b?: string }[] = useMemo(() => {
    const fmt = (c?: Coin) => {
      if (!c) return undefined;
      return {
        price: fmtPriceCur(c.current_price),
        chg24: `${(c.price_change_percentage_24h ?? 0) >= 0 ? '+' : ''}${(c.price_change_percentage_24h ?? 0).toFixed(2)}%`,
        chg7: sparklineChange(c, 7) != null ? `${sparklineChange(c, 7)! >= 0 ? '+' : ''}${sparklineChange(c, 7)!.toFixed(2)}%` : '—',
        mcap: fmtUsd(c.market_cap),
        vol: fmtUsd(c.total_volume),
        rank: c.market_cap_rank ? `#${c.market_cap_rank}` : '—',
      };
    };
    const fa = fmt(coinA);
    const fb = fmt(coinB);
    return [
      { label: en ? 'Price' : 'Цена', a: fa?.price, b: fb?.price },
      { label: '24h', a: fa?.chg24, b: fb?.chg24 },
      { label: '7d', a: fa?.chg7, b: fb?.chg7 },
      { label: en ? 'Market cap' : 'Пазарна капитализация', a: fa?.mcap, b: fb?.mcap },
      { label: en ? '24h volume' : 'Обем 24ч', a: fa?.vol, b: fb?.vol },
      { label: en ? 'Rank' : 'Ранг', a: fa?.rank, b: fb?.rank },
    ];
  }, [coinA, coinB, en]);

  const colorA = '#38bdf8';
  const colorB = '#f472b6';

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-heading text-3xl font-bold">{en ? 'Compare coins' : 'Сравнение на монети'}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {en
          ? 'Pick two cryptocurrencies and compare their performance over the last 30 days.'
          : 'Изберете две криптовалути и ги сравнете по представянето им за последните 30 дни.'}
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">{en ? 'Coin A' : 'Монета А'}</label>
          <select value={idA} onChange={(e) => setIdA(e.target.value)} className={selectCls}>
            {coins.map((c) => (
              <option key={c.id} value={c.id}>
                {c.symbol.toUpperCase()} — {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">{en ? 'Coin B' : 'Монета Б'}</label>
          <select value={idB} onChange={(e) => setIdB(e.target.value)} className={selectCls}>
            {coins.map((c) => (
              <option key={c.id} value={c.id}>
                {c.symbol.toUpperCase()} — {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {idA === idB && (
        <p className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-400">
          {en ? 'Choose two different coins to compare.' : 'Изберете две различни монети за сравнение.'}
        </p>
      )}

      {/* Stats */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-border/60">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border/60 bg-card/60">
              <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-muted-foreground">{en ? 'Metric' : 'Показател'}</th>
              <th className="px-4 py-3 text-right text-xs uppercase tracking-wider" style={{ color: colorA }}>
                <span className="inline-flex items-center gap-1.5">
                  {coinA?.image && <Image src={coinA.image} alt="" width={16} height={16} className="h-4 w-4 rounded-full" />}
                  {coinA?.symbol?.toUpperCase() ?? 'A'}
                </span>
              </th>
              <th className="px-4 py-3 text-right text-xs uppercase tracking-wider" style={{ color: colorB }}>
                <span className="inline-flex items-center gap-1.5">
                  {coinB?.image && <Image src={coinB.image} alt="" width={16} height={16} className="h-4 w-4 rounded-full" />}
                  {coinB?.symbol?.toUpperCase() ?? 'B'}
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {statRows.map((r) => (
              <tr key={r.label} className="border-b border-border/40 last:border-0">
                <td className="px-4 py-2.5 text-muted-foreground">{r.label}</td>
                <td className="px-4 py-2.5 text-right font-mono">{r.a ?? '—'}</td>
                <td className="px-4 py-2.5 text-right font-mono">{r.b ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Chart */}
      <div className="mt-6 rounded-2xl border border-border/60 bg-card/50 p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <ArrowLeftRight className="h-4 w-4 text-primary" />
          <h2 className="font-heading text-lg font-semibold">
            {en ? '30-day performance (%)' : 'Представяне за 30 дни (%)'}
          </h2>
        </div>
        {loadingChart ? (
          <div className="h-72 animate-pulse rounded-xl bg-secondary/60" />
        ) : chart.length === 0 ? (
          <div className="flex h-72 items-center justify-center text-sm text-muted-foreground">
            {en ? 'No chart data available.' : 'Няма налични данни за графиката.'}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={288}>
            <LineChart data={chart} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(218 18% 16%)" vertical={false} />
              <XAxis
                dataKey="t"
                tick={{ fill: 'hsl(215 15% 62%)', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(t: number) => new Date(t).toLocaleDateString(lang === 'bg' ? 'bg-BG' : 'en-US', { day: 'numeric', month: 'short' })}
                minTickGap={48}
              />
              <YAxis
                tick={{ fill: 'hsl(215 15% 62%)', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={50}
                tickFormatter={(v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(0)}%`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(220 22% 8%)',
                  border: '1px solid hsl(218 18% 16%)',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
                labelFormatter={(t) => new Date(t).toLocaleDateString(lang === 'bg' ? 'bg-BG' : 'en-US', { day: 'numeric', month: 'short' })}
                formatter={(value, name) => [`${Number(value).toFixed(2)}%`, name === 'a' ? coinA?.symbol?.toUpperCase() : coinB?.symbol?.toUpperCase()]}
              />
              <Legend formatter={(v) => (v === 'a' ? coinA?.symbol?.toUpperCase() : coinB?.symbol?.toUpperCase())} />
              <Line type="monotone" dataKey="a" stroke={colorA} strokeWidth={2} dot={false} connectNulls />
              <Line type="monotone" dataKey="b" stroke={colorB} strokeWidth={2} dot={false} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
