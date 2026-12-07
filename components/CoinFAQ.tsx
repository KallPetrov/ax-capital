'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import type { Coin } from '@/lib/types';
import { sparklineChange, sparklineChangeHours } from '@/lib/gecko';
import { useCurrency, fmtUsd } from '@/lib/currency';

function fmtPct(v: number | null | undefined) {
  if (v == null) return '—';
  return `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;
}

export default function CoinFAQ({ coin, change30d }: { coin: Coin; change30d: number | null }) {
  const { lang } = useLang();
  useCurrency();
  const en = lang === 'en';
  const [open, setOpen] = useState<number | null>(0);

  const price = `$${coin.current_price.toLocaleString('en-US', { maximumFractionDigits: coin.current_price < 1 ? 6 : 2 })}`;
  const chg24 = coin.price_change_percentage_24h ?? 0;
  const chg7 = sparklineChange(coin, 7);
  const chg1h = sparklineChangeHours(coin, 1);
  const dir = (v: number | null) => (v == null ? '' : v >= 0 ? (en ? 'up' : 'нагоре') : (en ? 'down' : 'надолу'));

  const items = en
    ? [
        {
          q: `What is the current ${coin.name} (${coin.symbol.toUpperCase()}) price?`,
          a: `${coin.name} is trading at ${price}, ranked #${coin.market_cap_rank} by market cap. Over the last 24 hours it moved ${fmtPct(chg24)} (1h: ${fmtPct(chg1h)}, 7d: ${fmtPct(chg7)}).`,
        },
        {
          q: `What is the market cap of ${coin.name}?`,
          a: `${coin.name} has a market capitalization of ${fmtUsd(coin.market_cap)} with 24h trading volume of ${fmtUsd(coin.total_volume)}.`,
        },
        {
          q: `Is ${coin.name} going up or down right now?`,
          a: `Over 24h ${coin.name} is ${dir(chg24)} ${fmtPct(chg24)}, over 7 days ${dir(chg7)} ${fmtPct(chg7)}${change30d != null ? `, and over 30 days ${dir(change30d)} ${fmtPct(change30d)}` : ''}. Short-term direction can change quickly — always check the live chart.`,
        },
        {
          q: `Where can I track ${coin.symbol.toUpperCase()} price and analysis?`,
          a: `You can follow the live ${coin.name} chart, statistics and market data on the AX Capital markets page, plus read the latest analysis articles in our blog.`,
        },
      ]
    : [
        {
          q: `Колко струва ${coin.name} (${coin.symbol.toUpperCase()}) в момента?`,
          a: `${coin.name} се търгува на ${price} и е #${coin.market_cap_rank} по пазарна капитализация. През последните 24 часа промяната е ${fmtPct(chg24)} (1ч: ${fmtPct(chg1h)}, 7д: ${fmtPct(chg7)}).`,
        },
        {
          q: `Каква е пазарната капитализация на ${coin.name}?`,
          a: `Пазарната капитализация на ${coin.name} е ${fmtUsd(coin.market_cap)}, а 24-часовият обем на търговия — ${fmtUsd(coin.total_volume)}.`,
        },
        {
          q: `Расте или пада ${coin.name} в момента?`,
          a: `През последните 24 часа ${coin.name} е ${dir(chg24)} ${fmtPct(chg24)}, а за 7 дни — ${dir(chg7)} ${fmtPct(chg7)}${change30d != null ? `, за 30 дни — ${dir(change30d)} ${fmtPct(change30d)}` : ''}. Краткосрочната посока може да се промени бързо — проверявайте живата графика.`,
        },
        {
          q: `Къде да следя цената и анализа на ${coin.symbol.toUpperCase()}?`,
          a: `Можете да следите живата графика, статистиката и пазарните данни на страницата за пазари в AX Capital, както и най-новите анализи в блога.`,
        },
      ];

  return (
    <div className="mt-8 rounded-2xl border border-border/60 bg-card/50 p-4 sm:p-6">
      <h2 className="font-heading text-lg font-semibold">{en ? 'Frequently asked questions' : 'Често задавани въпроси'}</h2>
      <div className="mt-4 divide-y divide-border/60">
        {items.map((it, i) => (
          <div key={i}>
            <button
              onClick={() => setOpen(open === i ? null : i)}
              className="flex w-full items-center justify-between gap-3 py-3 text-left text-sm font-medium hover:text-primary"
            >
              {it.q}
              <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open === i ? 'rotate-180' : ''}`} />
            </button>
            {open === i && <p className="pb-4 text-sm leading-relaxed text-muted-foreground">{it.a}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
