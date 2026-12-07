'use client';

import { useEffect, useState } from 'react';
import { Activity, DollarSign, Globe, Percent, TrendingDown, TrendingUp } from 'lucide-react';
import { formatUsd } from '@/lib/gecko';
import { useLang } from '@/lib/i18n';

const CURRENCIES = [
  { code: 'usd', symbol: '$', label: 'USD' },
  { code: 'eur', symbol: '€', label: 'EUR' },
] as const;

type CurrencyCode = (typeof CURRENCIES)[number]['code'];

type GlobalData = {
  total_market_cap: Record<string, number>;
  total_volume: Record<string, number>;
  market_cap_change_percentage_24h_usd: number;
  market_cap_percentage: Record<string, number>;
  active_cryptocurrencies: number;
};

function formatMoney(value: number, cur: CurrencyCode): string {
  const c = CURRENCIES.find((x) => x.code === cur)!;
  const suffix = value >= 1_000_000_000 ? `${(value / 1_000_000_000).toFixed(2)}B` : `${(value / 1_000_000).toFixed(2)}M`;
  return `${c.symbol}${suffix}`;
}

export default function GlobalStats() {
  const { t } = useLang();
  const [data, setData] = useState<GlobalData | null>(null);
  const [currency, setCurrency] = useState<CurrencyCode>('usd');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch('/api/global');
        if (!res.ok) return;
        const d = await res.json();
        if (active) setData(d);
      } catch {
        // keep previous values
      }
    };
    load();
    const interval = setInterval(load, 120_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const marketChange = data?.market_cap_change_percentage_24h_usd ?? 0;
  const up = marketChange >= 0;
  const cap = data?.total_market_cap[currency];
  const volume = data?.total_volume[currency];
  const btcDom = data?.market_cap_percentage.btc;
  const ethDom = data?.market_cap_percentage.eth;

  const stats = [
    {
      icon: Globe,
      label: t('stats.marketCap'),
      value: cap != null ? formatMoney(cap, currency) : '—',
    },
    {
      icon: DollarSign,
      label: t('stats.volume24h'),
      value: volume != null ? formatMoney(volume, currency) : '—',
    },
    {
      icon: Percent,
      label: t('stats.btcDominance'),
      value: btcDom != null ? `${btcDom.toFixed(1)}%` : '—',
    },
    {
      icon: Activity,
      label: t('stats.ethDominance'),
      value: ethDom != null ? `${ethDom.toFixed(1)}%` : '—',
    },
    {
      icon: Activity,
      label: t('stats.activeCoins'),
      value: data ? data.active_cryptocurrencies.toLocaleString('en-US') : '—',
    },
    {
      icon: up ? TrendingUp : TrendingDown,
      label: t('stats.change24h'),
      value: `${up ? '+' : ''}${marketChange.toFixed(2)}%`,
      change: marketChange,
    },
  ];

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <div className="flex gap-1 rounded-lg border border-border/60 bg-secondary/50 p-1">
          {CURRENCIES.map((c) => (
            <button
              key={c.code}
              onClick={() => setCurrency(c.code)}
              className={`rounded-md px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                currency === c.code
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {stats.map(({ icon: Icon, label, value, change }, i) => (
          <div key={i} className="flex flex-col items-center rounded-2xl border border-border/60 bg-card/50 p-4 text-center">
            {!data ? (
              <>
                <div className="h-4 w-20 animate-pulse rounded bg-secondary/70" />
                <div className="mt-3 h-8 w-24 animate-pulse rounded bg-secondary/70" />
              </>
            ) : (
              <>
                <div className="flex h-10 items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${change != null ? (change >= 0 ? 'up-color' : 'down-color') : 'text-primary'}`} />
                  <span className="leading-tight">{label}</span>
                </div>
                <div className="mt-1">
                  <span
                    className={`font-mono text-2xl font-bold sm:text-3xl ${
                      change != null ? (change >= 0 ? 'up-color' : 'down-color') : ''
                    }`}
                  >
                    {value}
                  </span>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
