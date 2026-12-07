import { NextResponse } from 'next/server';
import { fetchMarketsPage, fetchTrackedMarkets } from '@/lib/gecko';

export const revalidate = 60;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const scope = searchParams.get('scope');
  const category = searchParams.get('category');
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1);

  try {
    if (category) {
      const coins = await fetchMarketsPage('usd', 100, page, true, category);
      return NextResponse.json(coins, {
        headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' },
      });
    }
    const coins = scope === 'all' ? await fetchMarketsPage('usd', 250, page, true) : await fetchTrackedMarkets('usd', true);
    return NextResponse.json(coins, {
      headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch market data' }, { status: 502 });
  }
}
