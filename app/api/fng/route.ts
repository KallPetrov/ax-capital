import { NextResponse } from 'next/server';

export const revalidate = 3600; // F&G updates once a day

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const limit = Math.min(365, Math.max(1, parseInt(searchParams.get('limit') ?? '1', 10) || 1));

  try {
    const res = await fetch(`https://api.alternative.me/fng/?limit=${limit}&format=json`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) throw new Error('F&G fetch failed');
    const json = await res.json();
    const data = (json.data ?? []).map((d: { value: string; value_classification: string; timestamp: string }) => ({
      value: Number(d.value),
      classification: d.value_classification,
      timestamp: Number(d.timestamp),
    }));
    if (data.length === 0) throw new Error('no data');
    // alternative.me returns newest first — flip to chronological
    data.reverse();

    const latest = data[data.length - 1];
    if (limit === 1) {
      return NextResponse.json(latest, {
        headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' },
      });
    }
    return NextResponse.json(
      { latest, history: data },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' } },
    );
  } catch {
    return NextResponse.json({ error: 'Failed to fetch Fear & Greed' }, { status: 502 });
  }
}
