import type { Metadata } from 'next';
import MarketsClient from '@/components/MarketsClient';
import { SITE } from '@/lib/site';
import { fetchTrackedMarkets } from '@/lib/gecko';
import type { Coin } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Пазари',
  description: 'Живи цени и пазарни данни за топ криптовалутите в реално време от CoinGecko.',
  alternates: { canonical: `${SITE.url}/markets` },
};

export const revalidate = 60;

export default async function MarketsPage() {
  // SSR the tracked markets so crawlers and first-time visitors get real
  // content in the initial HTML; the client keeps polling for updates.
  const coins = await fetchTrackedMarkets('usd', true).catch((e) => {
    console.error('SSR markets fetch failed:', e);
    return [] as Coin[];
  });
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-bold">Пазари</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Цени, пазарна капитализация и 7-дневни графики за топ 50 криптовалути. Данните се
          обновяват автоматично всяка минута.
        </p>
      </div>
      <MarketsClient initialCoins={coins} />
    </div>
  );
}
