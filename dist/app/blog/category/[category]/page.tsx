import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createPublicClient } from '@/lib/supabasePublic';
import BlogClient from '@/components/BlogClient';
import { BLOG_PAGE_SIZE } from '@/lib/blog';
import { categoryLabels, type PostCategory } from '@/lib/categories';
import type { Post } from '@/lib/types';

export const revalidate = 60;

const VALID = new Set(['analysis', 'news', 'education', 'opinion']);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const label = categoryLabels[category as PostCategory] ?? category;
  return {
    title: `${label} — Блог`,
    description: `Статии в категория „${label}" от AX Capital — ежедневни крипто анализи.`,
    alternates: { canonical: `/blog/category/${category}` },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ page?: string; q?: string }>;
}) {
  const { category } = await params;
  if (!VALID.has(category)) notFound();

  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? '1', 10) || 1);
  const q = sp.q?.trim().replace(/[",()]/g, ' ').slice(0, 100) || null;

  const supabase = createPublicClient();
  let query = supabase
    .from('posts')
    .select('id, title, title_en, slug, excerpt, excerpt_en, cover_image_url, symbol, sentiment, category, published_at', { count: 'exact' })
    .eq('published', true)
    .eq('category', category)
    .order('published_at', { ascending: false });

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

  return (
    <BlogClient
      posts={posts}
      total={count ?? 0}
      page={page}
      category={category}
      query={q}
      basePath={`/blog/category/${category}`}
    />
  );
}
