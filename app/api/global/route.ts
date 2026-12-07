import { NextResponse } from 'next/server';
import { fetchGlobalData } from '@/lib/gecko';

export const revalidate = 300;

export async function GET() {
  try {
    const data = await fetchGlobalData();
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch global data' }, { status: 502 });
  }
}
