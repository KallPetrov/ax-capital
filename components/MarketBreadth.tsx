'use client';

import { useEffect, useState } from 'react';
import { useLang } from '@/lib/i18n';
import type { Coin } from '@/lib/types';

export default function MarketBreadth() {
  const { lang } = useLang();
  const [stats, setStats] = useState<{ up: number; down: number; flat: number } | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/markets')
      .then((r) => (r.ok ? r.json() : null))
      .then((coins: Coin[] | null) => {
        if (!active || !Array.isArray(coins) || coins.length === 0) return;
        let up = 0;
        let down = 0;
        let flat = 0;
        for (const c of coins) {
          const chg = c.price_change_percentage_24h ?? 0;
          if (chg > 0.05) up++;
          else if (chg < -0.05) down++;
          else flat++;
        }
        setStats({ up, down, flat });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const en = lang === 'en';
  const total = stats ? stats.up + stats.down + stats.flat : 0;
  const upPct = stats && total ? Math.round((stats.up / total) * 100) : 0;

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border/60 bg-card/50 px-5 py-3">
      <div className="relative h-16 w-16 shrink-0">
        <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90">
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="hsl(0 72% 56% / 0.25)" strokeWidth="4" />
          <circle
            cx="18"
            cy="18"
            r="15.5"
            fill="none"
            stroke="hsl(160 84% 45%)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={`${upPct} ${100 - upPct}`}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono text-sm font-bold">
          {stats ? `${upPct}%` : '—'}
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {en ? 'Market breadth' : 'Пазарна ширина'}
        </p>
        {stats ? (
          <>
            <p className="mt-0.5 text-sm font-semibold">
              <span className="up-color">{stats.up} ↑</span>
              <span className="mx-1.5 text-muted-foreground">/</span>
              <span className="down-color">{stats.down} ↓</span>
            </p>
            <p className="text-[11px] text-muted-foreground">
              {en ? 'coins up / down (24h)' : 'монети нагоре / надолу (24ч)'}
            </p>
          </>
        ) : (
          <div className="mt-2 h-4 w-24 animate-pulse rounded bg-secondary/70" />
        )}
      </div>
    </div>
  );
}
