import { ImageResponse } from 'next/og';
import { createPublicClient } from '@/lib/supabasePublic';
import { postTitle, postExcerpt } from '@/lib/blog';
import { categoryStyles } from '@/lib/categories';

const CATEGORY_COLORS: Record<string, string> = {
  analysis: '#34d399',
  news: '#38bdf8',
  education: '#fbbf24',
  opinion: '#fb7185',
};

const SIZE = { width: 1200, height: 630 };

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let title = 'AX Capital';
  let excerpt = '';
  let symbol: string | null = null;
  let category = 'analysis';

  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('posts')
      .select('title, title_en, excerpt, excerpt_en, symbol, category')
      .eq('slug', slug)
      .eq('published', true)
      .maybeSingle();
    if (data) {
      title = postTitle(data, 'bg') || postTitle(data, 'en') || title;
      excerpt = postExcerpt(data, 'bg') || postExcerpt(data, 'en') || '';
      symbol = data.symbol;
      category = data.category ?? 'analysis';
    }
  } catch {}

  const accent = CATEGORY_COLORS[category] ?? '#34d399';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          background: 'linear-gradient(135deg, #0b1120 0%, #111a2e 60%, #0d1526 100%)',
          color: '#e6edf7',
          fontFamily: 'sans-serif',
          position: 'relative',
        }}
      >
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 8, background: accent }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 56,
              height: 56,
              borderRadius: 14,
              background: '#16233d',
              border: `2px solid ${accent}`,
              color: accent,
              fontSize: 26,
              fontWeight: 800,
            }}
          >
            {symbol ?? 'AX'}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', fontSize: 34, fontWeight: 800, letterSpacing: '-0.5px' }}>
            AX <span style={{ color: accent }}>Capital</span>
          </div>
        </div>
        <div style={{ marginTop: 48, fontSize: 52, fontWeight: 800, lineHeight: 1.15, maxWidth: 1000, display: 'flex' }}>
          {title}
        </div>
        {excerpt && (
          <div style={{ marginTop: 24, fontSize: 24, color: '#9fb0c8', lineHeight: 1.4, maxWidth: 1000, display: 'flex' }}>
            {excerpt.length > 180 ? excerpt.slice(0, 180) + '…' : excerpt}
          </div>
        )}
      </div>
    ),
    SIZE,
  );
}
