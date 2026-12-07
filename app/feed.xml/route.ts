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

  const items = posts
    .map((p) => {
      const url = `${BASE}/blog/${p.slug}`;
      const date = p.published_at ? new Date(p.published_at).toUTCString() : '';
      return `    <item>
      <title>${esc(p.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      ${date ? `<pubDate>${date}</pubDate>` : ''}
      ${p.excerpt ? `<description>${esc(p.excerpt)}</description>` : ''}
      <content:encoded><![CDATA[${stripParas(p.content)}]]></content:encoded>
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>AX Capital — Блог и анализи</title>
    <link>${BASE}/blog</link>
    <description>Ежедневни крипто анализи, пазарни обзори и статии за Bitcoin, Ethereum и алткойните.</description>
    <language>bg</language>
    <atom:link href="${BASE}/feed.xml" rel="self" type="application/rss+xml" />
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, s-maxage=300' },
  });
}
