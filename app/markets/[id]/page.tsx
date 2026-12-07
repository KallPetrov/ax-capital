import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TrendingDown, TrendingUp } from 'lucide-react';
import PriceChart from '@/components/PriceChart';
import CoinStats from '@/components/CoinStats';
import WatchlistButton from '@/components/WatchlistButton';
import AlertButton from '@/components/AlertButton';
import Breadcrumbs from '@/components/Breadcrumbs';
import CoinFAQ from '@/components/CoinFAQ';
import CoinPrice from '@/components/CoinPrice';
import JsonLd from '@/components/JsonLd';
import { breadcrumbSchema, faqSchema } from '@/lib/schema';
import { SITE } from '@/lib/site';
import { fetchMarketChart, fetchTrackedMarkets, formatUsd, sparklineChange, sparklineChangeHours } from '@/lib/gecko';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try {
    const coins = await fetchTrackedMarkets('usd', false);
    const coin = coins.find((c) => c.id === id);
    if (!coin) return {};
    const sym = coin.symbol.toUpperCase();
    const price = `$${coin.current_price.toLocaleString('en-US', { maximumFractionDigits: coin.current_price < 1 ? 6 : 2 })}`;
    const chg = coin.price_change_percentage_24h;
    const desc = `${coin.name} (${sym}) цена: ${price}${chg != null ? `, 24h ${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%` : ''}. Пазарна капитализация, обем, 7/30-дневна промяна, ATH/ATL и графика — на AX Capital.`;
    return {
      title: `${coin.name} (${sym}) — цена и анализ`,
      description: desc,
      alternates: {
        canonical: `${SITE.url}/markets/${coin.id}`,
        languages: {
          bg: `${SITE.url}/markets/${coin.id}`,
          en: `${SITE.url}/en/markets/${coin.id}`,
        },
      },
      openGraph: {
        title: `${coin.name} (${sym}) — ${price}`,
        description: desc,
        type: 'website',
      },
    };
  } catch {
    return {};
  }
}

export default async function CoinPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let coins;
  try {
    coins = await fetchTrackedMarkets('usd', true);
  } catch {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-muted-foreground">
        Не успяхме да заредим данните за тази монета. Опитайте отново по-късно.
      </div>
    );
  }

  const coin = coins.find((c) => c.id === id);
  if (!coin) notFound();

  // 30d change is not part of /coins/markets — derive it from the cached chart.
  let change30d: number | null = null;
  try {
    const chart = await fetchMarketChart(id, 30);
    const prices = chart.prices;
    if (prices.length > 1) {
      change30d = ((prices[prices.length - 1][1] - prices[0][1]) / prices[0][1]) * 100;
    }
  } catch {}

  const change = coin.price_change_percentage_24h ?? 0;
  const up = change >= 0;

  const fmtPct = (v: number | null) => (v == null ? '—' : `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`);
  const chg7 = sparklineChange(coin, 7);
  const chg1h = sparklineChangeHours(coin, 1);
  const price = `$${coin.current_price.toLocaleString('en-US', { maximumFractionDigits: coin.current_price < 1 ? 6 : 2 })}`;
  const sym = coin.symbol.toUpperCase();
  const faqs = [
    {
      q: `Колко струва ${coin.name} (${sym}) в момента?`,
      a: `${coin.name} се търгува на ${price} и е #${coin.market_cap_rank} по пазарна капитализация. През последните 24 часа промяната е ${fmtPct(change)} (1ч: ${fmtPct(chg1h)}, 7д: ${fmtPct(chg7)}).`,
    },
    {
      q: `Каква е пазарната капитализация на ${coin.name}?`,
      a: `Пазарната капитализация на ${coin.name} е ${formatUsd(coin.market_cap)}, а 24-часовият обем на търговия — ${formatUsd(coin.total_volume)}.`,
    },
    {
      q: `Расте или пада ${coin.name} в момента?`,
      a: `През последните 24 часа ${coin.name} е ${change >= 0 ? 'нагоре' : 'надолу'} ${fmtPct(change)}, а за 7 дни — ${chg7 != null && chg7 >= 0 ? 'нагоре' : 'надолу'} ${fmtPct(chg7)}${change30d != null ? `, за 30 дни — ${change30d >= 0 ? 'нагоре' : 'надолу'} ${fmtPct(change30d)}` : ''}. Краткосрочната посока може да се промени бързо — проверявайте живата графика.`,
    },
    {
      q: `Къде да следя цената и анализа на ${sym}?`,
      a: `Можете да следите живата графика, статистиката и пазарните данни на страницата за пазари в AX Capital, както и най-новите анализи в блога.`,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: 'AX Capital', url: SITE.url },
            { name: 'Пазари', url: `${SITE.url}/markets` },
            { name: coin.name, url: `${SITE.url}/markets/${coin.id}` },
          ]),
          faqSchema(faqs),
        ]}
      />
      <Breadcrumbs items={[{ label: 'Пазари', href: '/markets' }, { label: coin.name }]} />

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Image src={coin.image} alt={coin.name} width={56} height={56} className="h-14 w-14 rounded-full" />
        <div>
          <h1 className="font-heading text-3xl font-bold">
            {coin.name}
            <span className="ml-2 text-base font-normal uppercase text-muted-foreground">{coin.symbol}</span>
          </h1>
          <p className="text-xs text-muted-foreground">Ранг в пазара: #{coin.market_cap_rank}</p>
        </div>
        <div className="ml-auto flex items-center gap-3 text-right">
          <WatchlistButton coinId={coin.id} />
          <AlertButton coin={coin} />
          <div>
          <div className="font-mono text-3xl font-bold">
            <CoinPrice usd={coin.current_price} />
          </div>
          <div className={`flex items-center justify-end gap-1 font-mono text-sm ${up ? 'up-color' : 'down-color'}`}>
            {up ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
            {up ? '+' : ''}{change.toFixed(2)}% (24ч)
          </div>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <CoinStats coin={coin} change30d={change30d} />
      </div>

      <div className="mt-8">
        <PriceChart coin={coin} />
      </div>

      <CoinFAQ coin={coin} change30d={change30d} />
    </div>
  );
}
