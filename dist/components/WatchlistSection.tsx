'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Star, TrendingDown, TrendingUp } from 'lucide-react';
import { getWatchlist } from '@/lib/watchlist';
import { useCurrency, fmtPriceCur } from '@/lib/currency';
import { useLang } from '@/lib/i18n';
import type { Coin } from '@/lib/types';

export default function WatchlistSection() {
  const { lang } = useLang();
  useCurrency();
  const [coins, setCoins] = useState<Coin[]>([]);
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    const refresh = () => setIds(getWatchlist());
    refresh();
    window.addEventListener('ax-watchlist-change', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('ax-watchlist-change', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  useEffect(() => {
    if (ids.length === 0) {
      setCoins([]);
      return;
    }
    let active = true;
    fetch('/api/markets')
      .then((r) => (r.ok ? r.json() : []))
      .then((data: Coin[]) => {
        if (active) setCoins(data.filter((c) => ids.includes(c.id)));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [ids]);

  if (coins.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 pb-4 sm:px-6">
      <div className="mb-3 flex items-center gap-2">
        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
        <h2 className="font-heading text-lg font-semibold">
          {lang === 'en' ? 'My watchlist' : 'Моят списък'}
        </h2>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {coins.map((coin) => {
          const change = coin.price_change_percentage_24h ?? 0;
          const up = change >= 0;
          return (
            <Link
              key={coin.id}
              href={`/markets/${coin.id}`}
              className="flex min-w-[160px] items-center gap-3 rounded-xl border border-border/60 bg-card/50 px-4 py-3 transition-all hover:border-primary/40"
            >
              <Image src={coin.image} alt={coin.name} width={28} height={28} className="h-7 w-7 rounded-full" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{coin.symbol.toUpperCase()}</p>
                <p className="font-mono text-xs">{fmtPriceCur(coin.current_price)}</p>
              </div>
              <span className={`ml-auto font-mono text-xs ${up ? 'up-color' : 'down-color'}`}>
                {up ? <TrendingUp className="inline h-3 w-3" /> : <TrendingDown className="inline h-3 w-3" />}
                {up ? '+' : ''}{change.toFixed(1)}%
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
