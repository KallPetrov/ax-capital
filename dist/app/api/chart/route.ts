import { NextResponse } from 'next/server';
import { fetchMarketChart, fetchOhlc } from '@/lib/gecko';
import { fetchYahooOhlc } from '@/lib/yahoo';

export const maxDuration = 60;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const coin = searchParams.get('coin');
  const days = searchParams.get('days') ?? '7';
  const type = searchParams.get('type') ?? 'line';
  const sym = searchParams.get('sym');

  if (!coin || !/^[a-z0-9-]+$/i.test(coin) || !/^\d+$/.test(days)) {
    return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 });
  }

  const nDays = Number(days);
  const headers = { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' };
  const symParam = sym && /^[a-z0-9]{2,12}$/i.test(sym) ? sym.toUpperCase() : null;

  try {
    if (type === 'ohlc') {
      try {
        const candles = await fetchOhlc(coin, nDays);
        return NextResponse.json({ candles }, { headers });
      } catch (e) {
        console.error('[api/chart] coingecko ohlc failed, trying yahoo:', (e as Error).message);
        if (!symParam) throw e;
        const candles = await fetchYahooOhlc(symParam, nDays);
        if (candles.length === 0) throw new Error('no data');
        return NextResponse.json({ candles, source: 'yahoo' }, { headers });
      }
    }

    try {
      const data = await fetchMarketChart(coin, nDays);
      return NextResponse.json(data, { headers });
    } catch (e) {
      console.error('[api/chart] coingecko line failed, trying yahoo:', (e as Error).message);
      if (!symParam) throw e;
      const candles = await fetchYahooOhlc(symParam, nDays);
      if (candles.length === 0) throw new Error('no data');
      const prices = candles.map((c) => [c[0], c[4]] as [number, number]);
      return NextResponse.json({ prices, source: 'yahoo' }, { headers });
    }
  } catch (e) {
    console.error('[api/chart]', coin, days, type, (e as Error).message);
    return NextResponse.json({ error: 'Failed to fetch chart data' }, { status: 502 });
  }
}
