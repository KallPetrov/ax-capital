'use client';

import { useEffect, useState } from 'react';
import { Scale } from 'lucide-react';
import { useLang } from '@/lib/i18n';

type Data = { avgFundingPct: number | null; longSharePct: number | null };

export default function FundingSentiment() {
  const { lang } = useLang();
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/funding')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setData({ avgFundingPct: d.avgFundingPct ?? null, longSharePct: d.longSharePct ?? null });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const en = lang === 'en';
  if (!data || data.avgFundingPct == null) {
    return <div className="h-[104px] animate-pulse rounded-2xl border border-border/60 bg-card/50" />;
  }

  const avg = data.avgFundingPct;
  const color = avg >= 0.01 ? '#f87171' : avg <= -0.01 ? '#34d399' : '#facc15';

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border/60 bg-card/50 px-5 py-3">
      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-secondary/60">
        <Scale className="h-7 w-7" style={{ color }} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {en ? 'Funding sentiment' : 'Фандинг сентимент'}
        </p>
        <p className="mt-0.5 font-mono text-lg font-bold" style={{ color }}>
          {avg >= 0 ? '+' : ''}
          {avg.toFixed(4)}%
        </p>
        <p className="truncate text-[11px] text-muted-foreground">
          {data.longSharePct != null &&
            `${Math.round(data.longSharePct)}% ${en ? 'long' : 'лонг'} · ${Math.round(100 - data.longSharePct)}% ${en ? 'short' : 'шорт'}`}
        </p>
      </div>
    </div>
  );
}
