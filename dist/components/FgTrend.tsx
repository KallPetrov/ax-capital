'use client';

import { useEffect, useState } from 'react';
import { Line, LineChart, ResponsiveContainer, Tooltip, YAxis } from 'recharts';
import { useLang } from '@/lib/i18n';

type Point = { t: number; v: number };

export default function FgTrend() {
  const { lang } = useLang();
  const [data, setData] = useState<Point[]>([]);

  useEffect(() => {
    let active = true;
    fetch('/api/fng?limit=30')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && Array.isArray(d?.history)) {
          setData(d.history.map((h: { value: number; timestamp: number }) => ({ t: h.timestamp * 1000, v: h.value })));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (data.length < 2) {
    return <div className="h-[104px] animate-pulse rounded-2xl border border-border/60 bg-card/50" />;
  }

  const last = data[data.length - 1].v;
  const weekAgo = data[Math.max(0, data.length - 8)].v;
  const delta = last - weekAgo;
  const color = last <= 25 ? '#f87171' : last <= 45 ? '#fb923c' : last <= 55 ? '#facc15' : last <= 75 ? '#4ade80' : '#34d399';
  const en = lang === 'en';

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border/60 bg-card/50 px-5 py-3">
      <div className="h-16 w-28 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <YAxis domain={[0, 100]} hide />
            <Tooltip
              cursor={{ stroke: 'hsl(215 15% 62%)', strokeDasharray: '3 3' }}
              contentStyle={{
                backgroundColor: 'hsl(220 22% 8%)',
                border: '1px solid hsl(218 18% 16%)',
                borderRadius: '12px',
                fontSize: '12px',
              }}
              labelFormatter={(t) => new Date(t).toLocaleDateString(en ? 'en-US' : 'bg-BG', { day: 'numeric', month: 'short' })}
              formatter={(v) => [v, en ? 'F&G' : 'Страх/Алчност']}
            />
            <Line type="monotone" dataKey="v" stroke={color} strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {en ? 'F&G — 30 days' : 'Страх/Алчност — 30 дни'}
        </p>
        <p className="mt-0.5 font-mono text-lg font-bold" style={{ color }}>
          {last}
          <span className={`ml-1.5 text-xs font-semibold ${delta >= 0 ? 'up-color' : 'down-color'}`}>
            {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(0)}
          </span>
        </p>
        <p className="text-[11px] text-muted-foreground">
          {en ? 'vs a week ago' : 'спрямо преди седмица'}
        </p>
      </div>
    </div>
  );
}
