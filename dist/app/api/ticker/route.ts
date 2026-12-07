import { NextResponse } from 'next/server';
import { fetchTrackedMarkets } from '@/lib/gecko';

export const revalidate = 60;

export async function GET() {
  try {
    // Reuse the sparkline variant so it shares the fetchTrackedMarkets cache
    // with /api/markets — halves upstream CoinGecko calls.
    const coins = (await fetchTrackedMarkets('usd', true)).slice(0, 30);
    const trimmed = coins.map((c) => ({
      id: c.id,
      symbol: c.symbol,
      name: c.name,
      image: c.image,
      current_price: c.current_price,
      price_change_percentage_24h: c.price_change_percentage_24h,
      sparkline_in_7d: c.sparkline_in_7d,
    }));
    return NextResponse.json(trimmed, {
      headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch market data' }, { status: 502 });
  }
}
