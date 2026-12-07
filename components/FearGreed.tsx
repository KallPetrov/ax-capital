'use client';

import { useEffect, useState } from 'react';
import { Gauge } from 'lucide-react';
import { useLang } from '@/lib/i18n';

type Fng = { value: number; classification: string };

function colorFor(v: number): string {
  if (v <= 25) return '#f87171';
  if (v <= 45) return '#fb923c';
  if (v <= 55) return '#facc15';
  if (v <= 75) return '#4ade80';
  return '#34d399';
}

// Semicircle gauge 0-100
function GaugeArc({ value }: { value: number }) {
  const r = 42;
  const cx = 50;
  const cy = 55;
  const start = Math.PI;
  const end = 0;
  const angle = start + (value / 100) * (end - start);
  const x = cx + r * Math.cos(angle);
  const y = cy + r * Math.sin(angle);
  const largeArc = value > 50 ? 1 : 0;
  return (
    <svg viewBox="0 0 100 60" className="h-16 w-full">
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        fill="none"
        stroke="hsl(218 18% 20%)"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 ${largeArc} 1 ${x} ${y}`}
        fill="none"
        stroke={colorFor(value)}
        strokeWidth="8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function FearGreed() {
  const { lang } = useLang();
  const [data, setData] = useState<Fng | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/fng')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.value != null) setData(d);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!data) {
    return (
      <div className="h-[104px] w-40 animate-pulse rounded-2xl border border-border/60 bg-card/50" />
    );
  }

  const label =
    lang === 'en'
      ? data.classification
      : ({
          'Extreme Fear': 'Липса на страх',
          Fear: 'Страх',
          Neutral: 'Неутрално',
          Greed: 'Алчност',
          'Extreme Greed': 'Крайна алчност',
        } as Record<string, string>)[data.classification] ?? data.classification;

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border/60 bg-card/50 px-5 py-3">
      <div className="w-24 shrink-0">
        <GaugeArc value={data.value} />
        <p className="-mt-1 text-center font-mono text-lg font-bold" style={{ color: colorFor(data.value) }}>
          {data.value}
        </p>
      </div>
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <Gauge className="h-3.5 w-3.5 text-primary" />
          {lang === 'en' ? 'Fear & Greed' : 'Страх и алчност'}
        </p>
        <p className="mt-0.5 truncate text-sm font-semibold" style={{ color: colorFor(data.value) }}>
          {label}
        </p>
        <p className="text-[11px] text-muted-foreground">
          {lang === 'en' ? 'Crypto market sentiment' : 'Пазарен сентимент'}
        </p>
      </div>
    </div>
  );
}
