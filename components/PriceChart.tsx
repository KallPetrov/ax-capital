'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, CandlestickChart, Download, GitCompare, Maximize2, X } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import CandleChart from '@/components/CandleChart';
import type { OhlcPoint } from '@/lib/gecko';
import type { Coin } from '@/lib/types';

const RANGES = [
  { days: '1', label: '24ч', labelEn: '24h' },
  { days: '7', label: '7д', labelEn: '7d' },
  { days: '30', label: '30д', labelEn: '30d' },
  { days: '90', label: '90д', labelEn: '90d' },
  { days: '365', label: '1г', labelEn: '1y' },
];

type Mode = 'line' | 'candle';

export default function PriceChart({ coin }: { coin: Coin }) {
  const { t, lang } = useLang();
  const [days, setDays] = useState('7');
  const [mode, setMode] = useState<Mode>('line');
  const [data, setData] = useState<{ t: number; p: number }[]>([]);
  const [candles, setCandles] = useState<OhlcPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [compare, setCompare] = useState<{ id: string; symbol: string; name: string } | null>(null);
  const [comparePrices, setComparePrices] = useState<{ t: number; p: number }[] | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [coinOptions, setCoinOptions] = useState<Coin[]>([]);
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const url =
      mode === 'candle'
        ? `/api/chart?coin=${coin.id}&days=${days}&type=ohlc&sym=${coin.symbol}`
        : `/api/chart?coin=${coin.id}&days=${days}&sym=${coin.symbol}`;
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error('fail');
        return res.json();
      })
      .then((json) => {
        if (!active) return;
        if (mode === 'candle') {
          if (Array.isArray(json.candles)) {
            setCandles(json.candles);
          } else {
            // OHLC unavailable for this coin/range — fall back to line
            setMode('line');
          }
        } else if (Array.isArray(json.prices)) {
          setData(json.prices.map(([t, p]: [number, number]) => ({ t, p })));
        }
      })
      .catch(() => {
        if (active && mode === 'candle') setMode('line');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [coin.id, coin.symbol, days, mode]);

  // Overlay comparison series (normalized to % change from first point).
  useEffect(() => {
    if (!compare || mode !== 'line') {
      setComparePrices(null);
      return;
    }
    let active = true;
    fetch(`/api/chart?coin=${compare.id}&days=${days}&sym=${compare.symbol}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && Array.isArray(json?.prices)) {
          setComparePrices(json.prices.map(([t, p]: [number, number]) => ({ t, p })));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [compare, days, mode]);

  const openPicker = () => {
    setPickerOpen((v) => !v);
    if (coinOptions.length === 0) {
      fetch('/api/ticker')
        .then((r) => (r.ok ? r.json() : []))
        .then((d) => Array.isArray(d) && setCoinOptions(d.filter((c: Coin) => c.id !== coin.id)))
        .catch(() => {});
    }
  };

  const merged = useMemo(() => {
    if (!comparePrices || comparePrices.length < 2 || data.length < 2) return null;
    const N = 120;
    const t0 = Math.min(data[0].t, comparePrices[0].t);
    const t1 = Math.max(data[data.length - 1].t, comparePrices[comparePrices.length - 1].t);
    const sample = (pts: { t: number; p: number }[]) => {
      const base = pts[0].p || 1;
      const out: number[] = [];
      for (let i = 0; i < N; i++) {
        const target = t0 + ((t1 - t0) * i) / (N - 1);
        let lo = 0;
        let hi = pts.length - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (pts[mid].t < target) lo = mid + 1;
          else hi = mid;
        }
        const a = pts[Math.max(0, lo - 1)];
        const b = pts[lo];
        const p =
          a && b && b.t > a.t ? a.p + ((b.p - a.p) * (target - a.t)) / (b.t - a.t) : (b?.p ?? base);
        out.push((p / base) * 100);
      }
      return out;
    };
    const a = sample(data);
    const b = sample(comparePrices);
    return Array.from({ length: N }, (_, i) => ({
      t: Math.round(t0 + ((t1 - t0) * i) / (N - 1)),
      p: a[i],
      c: b[i],
    }));
  }, [data, comparePrices]);

  const up = mode === 'candle'
    ? candles.length > 1 && candles[candles.length - 1][4] >= candles[0][1]
    : data.length > 1 && data[data.length - 1].p >= data[0].p;
  const color = up ? 'hsl(160 84% 45%)' : 'hsl(0 72% 56%)';
  const locale = lang === 'bg' ? 'bg-BG' : 'en-US';

  const compareColor = 'hsl(38 92% 55%)';

  const mergedChart = (height: number) => (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={merged ?? []} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id="cmpFillA" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.2} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="cmpFillB" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={compareColor} stopOpacity={0.2} />
            <stop offset="100%" stopColor={compareColor} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(218 18% 16%)" vertical={false} />
        <XAxis
          dataKey="t"
          tick={{ fill: 'hsl(215 15% 62%)', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(t: number) => new Date(t).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}
          minTickGap={48}
        />
        <YAxis
          domain={['auto', 'auto']}
          tick={{ fill: 'hsl(215 15% 62%)', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          width={56}
          tickFormatter={(v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(0)}%`}
        />
        <Tooltip
          cursor={{ stroke: 'hsl(215 15% 62%)', strokeDasharray: '3 3' }}
          contentStyle={{
            backgroundColor: 'hsl(220 22% 8%)',
            border: '1px solid hsl(218 18% 16%)',
            borderRadius: '12px',
            fontSize: '12px',
          }}
          labelFormatter={(t) => new Date(t).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
          formatter={(value, name) => [
            `${Number(value) >= 0 ? '+' : ''}${Number(value).toFixed(2)}%`,
            name === 'p' ? coin.symbol.toUpperCase() : (compare?.symbol.toUpperCase() ?? ''),
          ]}
        />
        <Area type="monotone" dataKey="p" stroke={color} strokeWidth={2} fill="url(#cmpFillA)" name="p" />
        <Area type="monotone" dataKey="c" stroke={compareColor} strokeWidth={2} fill="url(#cmpFillB)" name="c" />
      </AreaChart>
    </ResponsiveContainer>
  );

  const lineChart = (height: number) => (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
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
          tickFormatter={(t: number) => new Date(t).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}
          minTickGap={48}
        />
        <YAxis
          domain={['auto', 'auto']}
          tick={{ fill: 'hsl(215 15% 62%)', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          width={70}
          tickFormatter={(p: number) => '$' + p.toLocaleString('en-US', { maximumFractionDigits: p < 1 ? 4 : 0 })}
        />
        <Tooltip
          cursor={{ stroke: 'hsl(215 15% 62%)', strokeDasharray: '3 3' }}
          contentStyle={{
            backgroundColor: 'hsl(220 22% 8%)',
            border: '1px solid hsl(218 18% 16%)',
            borderRadius: '12px',
            fontSize: '12px',
          }}
          labelFormatter={(t) => new Date(t).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
          formatter={(value) => ['$' + Number(value).toLocaleString('en-US', { maximumFractionDigits: 6 }), t('markets.price')]}
        />
        <Area type="monotone" dataKey="p" stroke={color} strokeWidth={2} fill="url(#priceFill)" />
      </AreaChart>
    </ResponsiveContainer>
  );

  const exportPng = () => {
    const svg = chartRef.current?.querySelector('svg.recharts-surface');
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width * 2;
      canvas.height = img.height * 2;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#0b0f1a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const a = document.createElement('a');
      a.download = `${coin.id}-${days}d.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  };

  const body = (height: number) =>
    loading ? (
      <div className="animate-pulse rounded-xl bg-secondary/60" style={{ height }} />
    ) : mode === 'candle' ? (
      candles.length === 0 ? (
        <div className="flex items-center justify-center text-sm text-muted-foreground" style={{ height }}>
          {t('coin.noData')}
        </div>
      ) : (
        <CandleChart candles={candles} height={height} />
      )
    ) : data.length === 0 ? (
      <div className="flex items-center justify-center text-sm text-muted-foreground" style={{ height }}>
        {t('coin.noData')}
      </div>
    ) : compare && merged ? (
      mergedChart(height)
    ) : (
      lineChart(height)
    );

  return (
    <div className="rounded-2xl border border-border/60 bg-card/50 p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-semibold">{t('coin.chart')}</h2>
        <div className="flex items-center gap-2">
          <div className="flex gap-1 rounded-lg border border-border/60 bg-secondary/50 p-1">
            {(
              [
                { m: 'line' as Mode, icon: BarChart3, label: lang === 'en' ? 'Line' : 'Линия' },
                { m: 'candle' as Mode, icon: CandlestickChart, label: lang === 'en' ? 'Candles' : 'Свещи' },
              ]
            ).map(({ m, icon: Icon, label }) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  mode === m ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
          <div className="flex gap-1 rounded-lg border border-border/60 bg-secondary/50 p-1">
            {RANGES.map((r) => (
              <button
                key={r.days}
                onClick={() => setDays(r.days)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  days === r.days ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {lang === 'bg' ? r.label : r.labelEn}
              </button>
            ))}
          </div>
          <div className="relative">
            <button
              onClick={() => {
                if (mode === 'candle') setMode('line');
                if (compare) {
                  setCompare(null);
                  setComparePrices(null);
                }
                openPicker();
              }}
              title={lang === 'en' ? 'Compare with another coin' : 'Сравни с друга монета'}
              className={`rounded-lg border p-2 transition-colors ${
                compare
                  ? 'border-primary/50 bg-primary/10 text-primary'
                  : 'border-border/60 bg-secondary/50 text-muted-foreground hover:text-foreground'
              }`}
            >
              <GitCompare className="h-4 w-4" />
            </button>
            {pickerOpen && (
              <div className="absolute right-0 top-full z-40 mt-1 max-h-64 w-56 overflow-y-auto rounded-xl border border-border/60 bg-card p-1 shadow-xl">
                {coinOptions.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-muted-foreground">{t('coin.noData')}</p>
                ) : (
                  coinOptions.slice(0, 30).map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        setCompare({ id: c.id, symbol: c.symbol, name: c.name });
                        setComparePrices(null);
                        setPickerOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm hover:bg-secondary"
                    >
                      <span className="font-medium">{c.name}</span>
                      <span className="text-xs uppercase text-muted-foreground">{c.symbol}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
          <div className="flex gap-1">
            <button
              onClick={exportPng}
              disabled={loading || (mode === 'line' ? data.length === 0 : candles.length === 0)}
              title={lang === 'en' ? 'Export PNG' : 'Изтегли PNG'}
              className="rounded-lg border border-border/60 bg-secondary/50 p-2 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
            </button>
            <button
              onClick={() => setFullscreen(true)}
              title={lang === 'en' ? 'Fullscreen' : 'Цял екран'}
              className="rounded-lg border border-border/60 bg-secondary/50 p-2 text-muted-foreground transition-colors hover:text-foreground"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {compare && mode === 'line' && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted-foreground">{lang === 'en' ? 'Comparing (indexed to 100):' : 'Сравнение (индексирано до 100):'}</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 px-2.5 py-1">
            <span className="h-2 w-2 rounded-full" style={{ background: color }} />
            {coin.symbol.toUpperCase()}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 px-2.5 py-1">
            <span className="h-2 w-2 rounded-full" style={{ background: compareColor }} />
            {compare.symbol.toUpperCase()}
            <button
              onClick={() => {
                setCompare(null);
                setComparePrices(null);
              }}
              className="text-muted-foreground hover:text-foreground"
              aria-label="Remove comparison"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        </div>
      )}

      <div ref={chartRef}>{body(288)}</div>

      {fullscreen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-background p-4 sm:p-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-lg font-semibold">
              {coin.name} — {coin.symbol.toUpperCase()}
            </h2>
            <button
              onClick={() => setFullscreen(false)}
              className="rounded-lg border border-border/60 bg-secondary/50 p-2 text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1">
            {body(typeof window !== 'undefined' ? window.innerHeight - 140 : 600)}
          </div>
        </div>
      )}
    </div>
  );
}
