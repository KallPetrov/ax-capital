import { createPublicClient } from '@/lib/supabasePublic';
import { fetchTrackedMarkets } from '@/lib/gecko';
import HomeClient from '@/components/HomeClient';
import JsonLd from '@/components/JsonLd';
import { organizationSchema, websiteSchema } from '@/lib/schema';
import type { Coin, Post } from '@/lib/types';

export const revalidate = 60;

export default async function HomePage() {
  const supabase = createPublicClient();
  const [postsRes, coins] = await Promise.all([
    supabase
      .from('posts')
      .select('id, title, title_en, slug, excerpt, excerpt_en, cover_image_url, symbol, sentiment, category, published_at')
      .eq('published', true)
      .order('published_at', { ascending: false })
      .limit(3),
    fetchTrackedMarkets('usd', true).catch(() => [] as Coin[]),
  ]);
  const data = postsRes.data;

  const posts = (data ?? []) as Pick<
    Post,
    'id' | 'title' | 'title_en' | 'slug' | 'excerpt' | 'excerpt_en' | 'cover_image_url' | 'symbol' | 'sentiment' | 'category' | 'published_at'
  >[];

  return (
    <>
      <JsonLd data={[organizationSchema(), websiteSchema()]} />
      <HomeClient posts={posts} coins={coins} />
    </>
  );
}
