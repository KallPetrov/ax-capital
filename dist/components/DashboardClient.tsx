'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Wallet } from 'lucide-react';
import WatchlistSection from '@/components/WatchlistSection';
import BookmarksSection from '@/components/BookmarksSection';
import AlertsSection from '@/components/AlertsSection';
import { getPortfolio, type Holding } from '@/lib/portfolio';
import { useCurrency, fmtUsd } from '@/lib/currency';
import { useLang } from '@/lib/i18n';
import type { Coin } from '@/lib/types';

export default function DashboardClient() {
  const { lang } = useLang();
  useCurrency();
  const en = lang === 'en';
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [coins, setCoins] = useState<Coin[]>([]);

  useEffect(() => {
    const refresh = () => setHoldings(getPortfolio());
    refresh();
    window.addEventListener('ax-portfolio-change', refresh);
    window.addEventListener('storage', refresh);
    fetch('/api/markets')
      .then((r) => (r.ok ? r.json() : []))
      .then(setCoins)
      .catch(() => {});
    return () => {
      window.removeEventListener('ax-portfolio-change', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const priceById = new Map(coins.map((c) => [c.id, c.current_price]));
  const totalValue = holdings.reduce((s, h) => s + (priceById.get(h.id) ?? 0) * h.amount, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl font-bold">{en ? 'Preferences' : 'Предпочитания'}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {en
              ? 'Your watchlist, portfolio, saved articles and price alerts — all in one place.'
              : 'Вашият списък, портфейл, запазени статии и ценови известия — всичко на едно място.'}
          </p>
        </div>
        <Link
          href="/portfolio"
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          <Wallet className="h-4 w-4" />
          {en ? 'Portfolio' : 'Портфейл'}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {holdings.length > 0 && (
        <div className="mt-6 rounded-2xl border border-primary/30 bg-primary/5 p-5">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            {en ? 'Portfolio value' : 'Стойност на портфейла'}
          </p>
          <p className="mt-1 font-mono text-3xl font-bold">{fmtUsd(totalValue)}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {en ? `${holdings.length} holdings` : `${holdings.length} холдинга`}
          </p>
        </div>
      )}

      <div className="mt-8 space-y-8">
        <WatchlistSection />
        <BookmarksSection />
        <AlertsSection />
      </div>
    </div>
  );
}
