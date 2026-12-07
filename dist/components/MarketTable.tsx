'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, TrendingDown, TrendingUp } from 'lucide-react';
import { sparklineChangeHours } from '@/lib/gecko';
import { useCurrency, fmtUsd, fmtPriceCur } from '@/lib/currency';
import { useLang } from '@/lib/i18n';
import CoinCandlePreview from '@/components/CoinCandlePreview';
import type { Coin } from '@/lib/types';

function Sparkline({ prices, up }: { prices: number[]; up: boolean }) {
  if (prices.length < 2) return null;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  const points = prices
    .map((p, i) => `${(i / (prices.length - 1)) * 100},${28 - ((p - min) / range) * 24}`)
    .join(' ');
  const color = up ? 'hsl(160 84% 45%)' : 'hsl(0 72% 56%)';
  return (
    <svg viewBox="0 0 100 32" className="h-8 w-24" preserveAspectRatio="none">
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" />
    </svg>
  );
}

export default function MarketTable({
  limit,
  coins: coinsProp,
  loading: loadingProp,
  initialCoins,
  changeHours,
}: {
  limit?: number;
  coins?: Coin[];
  loading?: boolean;
  // SSR-seeded coins: rendered in the initial HTML, then refreshed by polling.
  initialCoins?: Coin[];
  // When set, the change column shows sparkline change over this many hours
  // instead of the 24h field (used by the mover tabs).
  changeHours?: number;
}) {
  const { t, lang } = useLang();
  useCurrency();
  const [coins, setCoins] = useState<Coin[]>(coinsProp ?? initialCoins ?? []);
  const [loading, setLoading] = useState(loadingProp ?? !(coinsProp?.length || initialCoins?.length));
  const [error, setError] = useState<string | null>(null);
  const [hoveredCoin, setHoveredCoin] = useState<string | null>(null);
  const prevPrices = useRef<Map<string, number>>(new Map());
  const [flashes, setFlashes] = useState<Map<string, 'up' | 'down'>>(new Map());

  useEffect(() => {
    if (coinsProp) {
      setCoins(coinsProp);
      setLoading(loadingProp ?? false);
      return;
    }
    let active = true;
    const load = async () => {
      try {
        const res = await fetch('/api/markets');
        if (!res.ok) throw new Error('fail');
        const data = await res.json();
        if (active) {
          const prev = prevPrices.current;
          const next = new Map<string, number>();
          const nextFlashes = new Map<string, 'up' | 'down'>();
          for (const c of data as Coin[]) {
            next.set(c.id, c.current_price);
            const old = prev.get(c.id);
            if (old != null && old !== c.current_price) {
              nextFlashes.set(c.id, c.current_price > old ? 'up' : 'down');
            }
          }
          prevPrices.current = next;
          setFlashes(nextFlashes);
          setTimeout(() => setFlashes(new Map()), 1300);
          setCoins(data);
          setError(null);
        }
      } catch {
        if (active) setError(lang === 'bg' ? 'Не успяхме да заредим пазарните данни. Опитайте отново.' : "We couldn't load market data. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 60_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [coinsProp, loadingProp, lang]);

  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-14 animate-pulse rounded-xl bg-secondary/60" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        {error}
      </div>
    );
  }

  const rows = limit ? coins.slice(0, limit) : coins;

  return (
    <div className="rounded-2xl border border-border/60 bg-card/50">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <th className="px-4 py-3 font-medium">#</th>
            <th className="px-4 py-3 font-medium">{t('markets.coin')}</th>
            <th className="hidden px-4 py-3 text-right font-medium sm:table-cell">{t('markets.price')}</th>
            <th className="hidden px-4 py-3 text-right font-medium md:table-cell">
              {changeHours
                ? changeHours < 48
                  ? lang === 'en' ? `${changeHours}h` : `${changeHours}ч`
                  : lang === 'en' ? `${changeHours / 24}d` : `${changeHours / 24}д`
                : t('markets.change24')}
            </th>
            <th className="hidden px-4 py-3 text-right font-medium lg:table-cell">{t('markets.marketCap')}</th>
            <th className="hidden px-4 py-3 text-right font-medium lg:table-cell">{t('markets.days7')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((coin) => {
            const change = changeHours
              ? (sparklineChangeHours(coin, changeHours) ?? coin.price_change_percentage_24h ?? 0)
              : (coin.price_change_percentage_24h ?? 0);
            const up = change >= 0;
            return (
              <tr key={coin.id} className="border-b border-border/40 transition-colors last:border-0 hover:bg-secondary/40">
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{coin.market_cap_rank}</td>
                <td className="px-4 py-3">
                  <Link href={`/markets/${coin.id}`} className="flex items-center gap-3 hover:opacity-80">
                    <Image src={coin.image} alt={coin.name} width={28} height={28} className="h-7 w-7 rounded-full" />
                    <div className="flex flex-col">
                      <span className="font-medium">{coin.name}</span>
                      <span className="text-xs uppercase text-muted-foreground">{coin.symbol}</span>
                    </div>
                  </Link>
                </td>
                <td className={`px-4 py-3 text-right font-mono ${flashes.get(coin.id) === 'up' ? 'price-flash-up' : flashes.get(coin.id) === 'down' ? 'price-flash-down' : ''}`}>
                  {fmtPriceCur(coin.current_price)}
                </td>
                <td className={`hidden px-4 py-3 text-right font-mono sm:table-cell ${up ? 'up-color' : 'down-color'}`}>
                  <span className="inline-flex items-center gap-1">
                    {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    {up ? '+' : ''}{change.toFixed(2)}%
                  </span>
                </td>
                <td className="hidden px-4 py-3 text-right font-mono text-muted-foreground lg:table-cell">
                  {fmtUsd(coin.market_cap)}
                </td>
                <td className="hidden px-4 py-3 text-right lg:table-cell">
                  <div
                    className="group/cell relative flex justify-end"
                    onMouseEnter={() => setHoveredCoin(coin.id)}
                    onMouseLeave={() => setHoveredCoin((h) => (h === coin.id ? null : h))}
                  >
                    {coin.sparkline_in_7d?.price?.length ? (
                      <>
                        <Sparkline prices={coin.sparkline_in_7d.price} up={up} />
                        {hoveredCoin === coin.id && (
                          <div className="absolute bottom-full right-0 z-50 mb-2">
                            <CoinCandlePreview coinId={coin.id} symbol={coin.symbol} />
                          </div>
                        )}
                      </>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {limit && !coinsProp && coins.length > limit && (
        <div className="border-t border-border/40 p-3 text-center">
          <Link href="/markets" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            {t('markets.title')} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </div>
  );
}
