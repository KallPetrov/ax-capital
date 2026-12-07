import { NextResponse } from 'next/server';
import { generateAnalysis } from '@/lib/aiAnalysis';
import { slugify } from '@/lib/slug';

export const maxDuration = 60;

// Called by a cron job (Netlify/Vercel scheduled function, pg_cron, etc.)
// Auth: Authorization: Bearer $CRON_SECRET
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get('authorization');
  const url = new URL(req.url);
  const provided = auth?.startsWith('Bearer ') ? auth.slice(7) : url.searchParams.get('secret');
  if (!secret || provided !== secret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ error: 'Supabase не е конфигуриран.' }, { status: 503 });
  }

  const weekly = url.searchParams.get('type') === 'weekly';

  try {
    const post = await generateAnalysis(null, { weekly });
    const slug = `${weekly ? 'sedmichen-pregled' : slugify(post.title_en || post.title)}-${Date.now().toString(36)}`;

    const res = await fetch(`${supabaseUrl}/rest/v1/posts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Prefer: 'return=representation',
      },
      body: JSON.stringify({
        title: post.title,
        title_en: post.title_en || null,
        slug,
        excerpt: post.excerpt || null,
        excerpt_en: post.excerpt_en || null,
        content: post.content,
        content_en: post.content_en || null,
        symbol: post.symbol,
        sentiment: post.sentiment,
        category: post.category,
        published: false,
        published_at: null,
      }),
    });

    if (!res.ok) {
      return NextResponse.json({ error: `Supabase insert failed (${res.status}): ${(await res.text()).slice(0, 300)}` }, { status: 502 });
    }

    const [row] = await res.json();
    return NextResponse.json({ ok: true, draft: { id: row?.id, slug, title: post.title } });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
