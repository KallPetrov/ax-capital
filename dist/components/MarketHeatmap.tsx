'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useLang } from '@/lib/i18n';
import { sparklineChange, sparklineChangeHours } from '@/lib/gecko';
import { useCurrency, fmtPriceCur } from '@/lib/currency';
import type { Coin } from '@/lib/types';

const MAX_CAP = 1_000_000_000_000;

function heatColor(change: number): string {
  const clamped = Math.max(-15, Math.min(15, change));
  if (clamped >= 0) {
    const alpha = 0.15 + (clamped / 15) * 0.55;
    return `rgba(52, 211, 153, ${alpha})`;
  }
  const alpha = 0.15 + (-clamped / 15) * 0.55;
  return `rgba(248, 113, 113, ${alpha})`;
}

export default function MarketHeatmap({
  coins,
  mode = 'cap',
}: {
  coins: Coin[];
  // 'cap' sorts by market cap; other modes follow the active markets tab
  mode?: 'cap' | 'gainers' | 'losers' | 'h1' | 'h24' | 'volume';
}) {
  const { t, lang } = useLang();
  useCurrency();
  if (coins.length === 0) return null;

  const change7d = (c: Coin) => sparklineChange(c, 7) ?? c.price_change_percentage_24h ?? 0;
  const rankValue = (c: Coin): number => {
    switch (mode) {
      case 'gainers':
        return change7d(c);
      case 'losers':
        return -change7d(c);
      case 'h1':
        return sparklineChangeHours(c, 1) ?? -Infinity;
      case 'h24':
        return sparklineChangeHours(c, 24) ?? -Infinity;
      case 'volume':
        return c.total_volume ?? 0;
      default:
        return c.market_cap ?? 0;
    }
  };
  const top = coins
    .filter((c) => (c.market_cap ?? 0) > 0)
    .sort((a, b) => rankValue(b) - rankValue(a))
    .slice(0, 24);

  if (top.length === 0) return null;

  return (
    <div className="mb-8">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-heading text-lg font-semibold">
          {lang === 'en' ? 'Market heatmap' : 'Топ карта на пазара'}
        </h2>
        <span className="text-xs text-muted-foreground">
          {mode === 'cap'
            ? (lang === 'en' ? 'Sized by market cap · colored by 24h' : 'Размер = пазарна капитализация · Цвят = 24ч')
            : (lang === 'en' ? 'Sorted by active tab · colored by 24h' : 'Сортирано според таба · Цвят = 24ч')}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
        {top.map((coin) => {
          const change = coin.price_change_percentage_24h ?? 0;
          const size = Math.max(1, (coin.market_cap ?? 0) / (MAX_CAP / top.length));
          return (
            <Link
              key={coin.id}
              href={`/markets/${coin.id}`}
              className="group relative flex min-h-[64px] flex-col justify-between overflow-hidden rounded-lg border border-border/40 p-2.5 transition-transform hover:scale-[1.02]"
              style={{ backgroundColor: heatColor(change) }}
            >
              <div className="flex items-center gap-1.5">
                <Image src={coin.image} alt={coin.name} width={18} height={18} className="h-[18px] w-[18px] rounded-full" />
                <span className="truncate text-xs font-semibold uppercase">{coin.symbol}</span>
              </div>
              <div className="mt-1 font-mono text-[11px] text-foreground/90">
                {fmtPriceCur(coin.current_price)}
              </div>
              <div
                className={`font-mono text-[11px] font-semibold ${change >= 0 ? 'text-emerald-300' : 'text-red-300'}`}
              >
                {change >= 0 ? '+' : ''}
                {change.toFixed(2)}%
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
