import { NextResponse } from 'next/server';
import { fetchTopCategories } from '@/lib/gecko';

export const revalidate = 3600;

export async function GET() {
  try {
    const categories = await fetchTopCategories(40);
    return NextResponse.json(categories, {
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
    });
  } catch {
    return NextResponse.json([], { status: 502 });
  }
}
