'use client';

import { sparklineChange } from '@/lib/gecko';
import { useCurrency, fmtUsd, fmtPriceCur } from '@/lib/currency';
import { useLang } from '@/lib/i18n';
import type { Coin } from '@/lib/types';

function fmtChange(v: number | null | undefined): string {
  if (v == null) return '—';
  return `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;
}

function fmtSupply(v: number | null | undefined): string {
  if (v == null) return '—';
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(2)}B`;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}M`;
  return v.toLocaleString('en-US', { maximumFractionDigits: 0 });
}

export default function CoinStats({ coin, change30d }: { coin: Coin; change30d?: number | null }) {
  const { t, lang } = useLang();
  useCurrency();
  const change7d = sparklineChange(coin, 7);
  const stats: { label: string; value: string; sub?: string; up?: boolean | null }[] = [
    { label: 'ATH', value: coin.ath != null ? fmtPriceCur(coin.ath) : '—', sub: coin.ath_change_percentage != null ? `${fmtChange(coin.ath_change_percentage)} ${lang === 'en' ? 'from ATH' : 'от ATH'}` : undefined },
    { label: 'ATL', value: coin.atl != null ? fmtPriceCur(coin.atl) : '—', sub: coin.atl_change_percentage != null ? `${fmtChange(coin.atl_change_percentage)} ${lang === 'en' ? 'from ATL' : 'от ATL'}` : undefined },
    { label: t('coin.stat7d'), value: fmtChange(change7d), up: change7d == null ? null : change7d >= 0 },
    { label: t('coin.stat30d'), value: fmtChange(change30d), up: change30d == null ? null : change30d >= 0 },
    { label: t('coin.statMarketCap'), value: fmtUsd(coin.market_cap) },
    { label: t('coin.statVolume'), value: fmtUsd(coin.total_volume) },
    { label: 'Circulating supply', value: fmtSupply(coin.circulating_supply) },
    { label: 'Max supply', value: coin.max_supply != null ? fmtSupply(coin.max_supply) : '∞' },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map(({ label, value, sub, up }) => (
        <div key={label} className="rounded-2xl border border-border/60 bg-card/50 p-4 text-center">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="mt-1.5 font-mono text-sm font-bold sm:text-base">{value}</p>
          {sub && (
            <p className={`mt-0.5 font-mono text-[11px] ${up === true ? 'up-color' : up === false ? 'down-color' : 'text-muted-foreground'}`}>
              {sub}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
