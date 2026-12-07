'use client';

import { useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useLang } from '@/lib/i18n';
import type { Coin } from '@/lib/types';

type Mode = 'cap' | 'dom';

// Approximation: historical mcap of each coin ≈ sparkline price × current mcap/price ratio
// (circulating supply changes slowly). Clearly labeled as "tracked assets" basket.
export default function GlobalMarketChart({ coins }: { coins: Coin[] }) {
  const { lang } = useLang();
  const [mode, setMode] = useState<Mode>('cap');

  const series = useMemo(() => {
    const withSpark = coins.filter(
      (c) => c.sparkline_in_7d?.price?.length && c.current_price > 0 && c.market_cap > 0,
    );
    const len = Math.min(...withSpark.map((c) => c.sparkline_in_7d!.price.length));
    if (len < 2) return [];

    const end = Date.now();
    const stepMs = (7 * 24 * 3600 * 1000) / (len - 1);
    const start = end - 7 * 24 * 3600 * 1000;

    const btc = withSpark.find((c) => c.id === 'bitcoin');
    const btcIdx = btc ? withSpark.indexOf(btc) : -1;

    const out: { t: number; cap: number; dom: number }[] = [];
    for (let i = 0; i < len; i++) {
      let total = 0;
      let btcCap = 0;
      for (let j = 0; j < withSpark.length; j++) {
        const c = withSpark[j];
        const prices = c.sparkline_in_7d!.price;
        // Tail-align: all sparklines end "now"; use each coin's last `len` points.
        const p = prices[prices.length - len + i];
        const mcap = p * (c.market_cap / c.current_price);
        total += mcap;
        if (j === btcIdx) btcCap = mcap;
      }
      const t = start + (i / (len - 1)) * (end - start);
      out.push({ t, cap: total / 1e12, dom: total > 0 ? (btcCap / total) * 100 : 0 });
    }
    return out;
  }, [coins]);

  if (series.length < 2) return null;

  const en = lang === 'en';
  const isCap = mode === 'cap';
  const color = isCap ? 'hsl(262 83% 66%)' : 'hsl(38 92% 55%)';
  const fmt = (v: number) => (isCap ? `$${v.toFixed(2)}T` : `${v.toFixed(1)}%`);
  const last = series[series.length - 1];
  const first = series[0];
  const delta = isCap ? ((last.cap - first.cap) / first.cap) * 100 : last.dom - first.dom;

  return (
    <div className="mb-6 rounded-2xl border border-border/60 bg-card/50 p-4 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-base font-semibold">
            {en ? 'Global market — 7 days' : 'Глобален пазар — 7 дни'}
          </h2>
          <p className="text-xs text-muted-foreground">
            {en
              ? 'Tracked assets basket (top coins) · approx. from price history'
              : 'Кошница от следените активи (топ монети) · приблизително от ценовата история'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`font-mono text-sm font-semibold ${delta >= 0 ? 'up-color' : 'down-color'}`}>
            {delta >= 0 ? '+' : ''}{isCap ? delta.toFixed(2) : delta.toFixed(1)}{isCap ? '%' : ' п.п.'}
          </span>
          <div className="flex gap-1 rounded-lg border border-border/60 bg-secondary/50 p-1">
            {(
              [
                { m: 'cap' as Mode, label: en ? 'Mkt cap' : 'Капитализация' },
                { m: 'dom' as Mode, label: en ? 'BTC dom.' : 'BTC дом.' },
              ]
            ).map(({ m, label }) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  mode === m ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="gmcFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.25} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(218 18% 16%)" vertical={false} />
            <XAxis
              dataKey="t"
              tick={{ fill: 'hsl(215 15% 62%)', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(t: number) =>
                new Date(t).toLocaleDateString(en ? 'en-US' : 'bg-BG', { day: 'numeric', month: 'short' })
              }
              minTickGap={48}
            />
            <YAxis
              domain={['auto', 'auto']}
              tick={{ fill: 'hsl(215 15% 62%)', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={56}
              tickFormatter={(v: number) => fmt(v)}
            />
            <Tooltip
              cursor={{ stroke: 'hsl(215 15% 62%)', strokeDasharray: '3 3' }}
              contentStyle={{
                backgroundColor: 'hsl(220 22% 8%)',
                border: '1px solid hsl(218 18% 16%)',
                borderRadius: '12px',
                fontSize: '12px',
              }}
              labelFormatter={(t) => new Date(t).toLocaleDateString(en ? 'en-US' : 'bg-BG', { day: 'numeric', month: 'short' })}
              formatter={(v) => [fmt(Number(v)), isCap ? (en ? 'Tracked mcap' : 'Следена капитализация') : 'BTC dominance']}
            />
            <Area
              type="monotone"
              dataKey={isCap ? 'cap' : 'dom'}
              stroke={color}
              strokeWidth={2}
              fill="url(#gmcFill)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
