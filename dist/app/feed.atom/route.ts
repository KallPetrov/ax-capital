import { createPublicClient } from '@/lib/supabasePublic';
import type { Post } from '@/lib/types';

export const revalidate = 300;

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://ax-capital.eu';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const stripParas = (content: string) =>
  content
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p.trim())}</p>`)
    .join('\n');

export async function GET() {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('posts')
    .select('id, title, slug, excerpt, content, cover_image_url, published_at')
    .eq('published', true)
    .order('published_at', { ascending: false })
    .limit(30);

  const posts = (data ?? []) as Pick<Post, 'id' | 'title' | 'slug' | 'excerpt' | 'content' | 'cover_image_url' | 'published_at'>[];

  const entries = posts
    .map((p) => {
      const url = `${BASE}/blog/${p.slug}`;
      const updated = p.published_at ?? '';
      return `  <entry>
    <title>${esc(p.title)}</title>
    <link href="${url}"/>
    <id>${url}</id>
    ${updated ? `<updated>${new Date(updated).toISOString()}</updated>` : ''}
    ${p.excerpt ? `<summary>${esc(p.excerpt)}</summary>` : ''}
    <content type="html">${esc(stripParas(p.content))}</content>
  </entry>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>AX Capital — Блог и анализи</title>
  <link href="${BASE}/blog"/>
  <link href="${BASE}/feed.atom" rel="self" type="application/atom+xml"/>
  <id>${BASE}/blog</id>
  <updated>${new Date().toISOString()}</updated>
${entries}
</feed>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/atom+xml; charset=utf-8', 'Cache-Control': 'public, s-maxage=300' },
  });
}
