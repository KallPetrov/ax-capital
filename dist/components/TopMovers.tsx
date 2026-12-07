'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, TrendingDown, TrendingUp } from 'lucide-react';
import { sparklineChange } from '@/lib/gecko';
import { useCurrency, fmtPriceCur } from '@/lib/currency';
import { useLang } from '@/lib/i18n';
import type { Coin } from '@/lib/types';

export default function TopMovers() {
  const { t, lang } = useLang();
  useCurrency();
  const [coins, setCoins] = useState<Coin[]>([]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch('/api/markets');
        if (!res.ok) return;
        const data: Coin[] = await res.json();
        if (active) setCoins(data);
      } catch {}
    };
    load();
    const interval = setInterval(load, 60_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  if (coins.length === 0) return null;

  const movers = coins
    .map((coin) => ({ coin, change: sparklineChange(coin, 3) ?? coin.price_change_percentage_24h ?? 0 }))
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
    .slice(0, 6);

  return (
    <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-heading text-2xl font-bold">
          {lang === 'en' ? 'Top movers' : 'Топ движения'}
        </h2>
        <Link href="/markets" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
          {t('home.viewAll')} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {movers.map(({ coin, change }) => {
          const up = change >= 0;
          return (
            <Link
              key={coin.id}
              href={`/markets/${coin.id}`}
              className="group rounded-2xl border border-border/60 bg-card/50 p-4 transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5"
            >
              <div className="flex items-center gap-2">
                <Image src={coin.image} alt={coin.name} width={24} height={24} className="h-6 w-6 rounded-full" />
                <span className="truncate text-sm font-semibold">{coin.symbol.toUpperCase()}</span>
              </div>
              <p className="mt-2 font-mono text-sm">{fmtPriceCur(coin.current_price)}</p>
              <p className={`mt-1 inline-flex items-center gap-1 font-mono text-xs ${up ? 'up-color' : 'down-color'}`}>
                {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                {up ? '+' : ''}{change.toFixed(2)}%
                <span className="ml-1 text-[10px] opacity-70">3д</span>
              </p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
