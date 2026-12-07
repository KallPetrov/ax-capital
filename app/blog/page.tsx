import type { Metadata } from 'next';
import { createPublicClient } from '@/lib/supabasePublic';
import BlogClient from '@/components/BlogClient';
import { BLOG_PAGE_SIZE } from '@/lib/blog';
import type { Post } from '@/lib/types';

export const revalidate = 60;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}): Promise<Metadata> {
  const { page } = await searchParams;
  const n = Math.max(1, parseInt(page ?? '1', 10) || 1);
  return {
    title: n > 1 ? `Блог — страница ${n}` : 'Блог',
    description:
      'Ежедневни крипто анализи, пазарни обзори и статии за Bitcoin, Ethereum и алткойните.',
    alternates: { canonical: n > 1 ? `/blog?page=${n}` : '/blog' },
  };
}

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ page?: string; category?: string; q?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? '1', 10) || 1);
  const category =
    sp.category && ['analysis', 'news', 'education', 'opinion'].includes(sp.category)
      ? sp.category
      : null;
  const q = sp.q?.trim().replace(/[",()]/g, ' ').slice(0, 100) || null;

  const supabase = createPublicClient();
  let query = supabase
    .from('posts')
    .select('id, title, title_en, slug, excerpt, excerpt_en, cover_image_url, symbol, sentiment, category, published_at', { count: 'exact' })
    .eq('published', true)
    .order('published_at', { ascending: false });

  if (category) query = query.eq('category', category);
  if (q) {
    const like = `%${q}%`;
    query = query.or(
      `title.ilike.${like},title_en.ilike.${like},excerpt.ilike.${like},excerpt_en.ilike.${like},content.ilike.${like}`,
    );
  }

  const { data, count } = await query.range((page - 1) * BLOG_PAGE_SIZE, page * BLOG_PAGE_SIZE - 1);

  const posts = (data ?? []) as Pick<
    Post,
    'id' | 'title' | 'title_en' | 'slug' | 'excerpt' | 'excerpt_en' | 'cover_image_url' | 'symbol' | 'sentiment' | 'category' | 'published_at'
  >[];

  return <BlogClient posts={posts} total={count ?? 0} page={page} category={category} query={q} />;
}
