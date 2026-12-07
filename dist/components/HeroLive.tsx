'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { useCurrency, fmtPriceCur } from '@/lib/currency';
import { useLang } from '@/lib/i18n';
import type { Coin } from '@/lib/types';

function Spark({ prices, up }: { prices: number[]; up: boolean }) {
  if (prices.length < 2) return null;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  const step = Math.floor(prices.length / 40);
  const sampled = prices.filter((_, i) => i % step === 0 || i === prices.length - 1);
  const points = sampled
    .map((p, i) => `${(i / (sampled.length - 1)) * 100},${30 - ((p - min) / range) * 26}`)
    .join(' ');
  return (
    <svg viewBox="0 0 100 32" className="h-8 w-full" preserveAspectRatio="none">
      <polyline points={points} fill="none" stroke={up ? '#34d399' : '#f87171'} strokeWidth="1.5" />
    </svg>
  );
}

export default function HeroLive() {
  const { lang } = useLang();
  useCurrency();
  const [coins, setCoins] = useState<Coin[]>([]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch('/api/markets');
        if (!res.ok) return;
        const data: Coin[] = await res.json();
        if (active) setCoins(data.filter((c) => ['bitcoin', 'ethereum', 'solana'].includes(c.id)));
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

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {coins.map((coin) => {
        const change = coin.price_change_percentage_24h ?? 0;
        const up = change >= 0;
        return (
          <Link
            key={coin.id}
            href={`/markets/${coin.id}`}
            className="group rounded-2xl border border-border/60 bg-card/50 p-4 backdrop-blur transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5"
          >
            <div className="flex items-center gap-2">
              <Image src={coin.image} alt={coin.name} width={22} height={22} className="h-[22px] w-[22px] rounded-full" />
              <span className="text-sm font-semibold">{coin.name}</span>
              <span className="text-xs uppercase text-muted-foreground">{coin.symbol}</span>
            </div>
            <div className="mt-2 flex items-end justify-between gap-2">
              <div>
                <p className="font-mono text-lg font-bold">{fmtPriceCur(coin.current_price)}</p>
                <p className={`mt-0.5 inline-flex items-center gap-1 font-mono text-xs ${up ? 'up-color' : 'down-color'}`}>
                  {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {up ? '+' : ''}{change.toFixed(2)}%
                </p>
              </div>
              <div className="w-20">
                <Spark prices={coin.sparkline_in_7d?.price ?? []} up={up} />
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
