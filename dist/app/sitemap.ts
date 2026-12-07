import type { MetadataRoute } from 'next';
import { createPublicClient } from '@/lib/supabasePublic';

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://ax-capital.eu';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE, changeFrequency: 'daily', priority: 1, alternates: { languages: { bg: BASE, en: `${BASE}/en` } } },
    { url: `${BASE}/markets`, changeFrequency: 'hourly', priority: 0.9, alternates: { languages: { bg: `${BASE}/markets`, en: `${BASE}/en/markets` } } },
    { url: `${BASE}/blog`, changeFrequency: 'daily', priority: 0.8, alternates: { languages: { bg: `${BASE}/blog`, en: `${BASE}/en/blog` } } },
    { url: `${BASE}/about`, changeFrequency: 'monthly', priority: 0.5, alternates: { languages: { bg: `${BASE}/about`, en: `${BASE}/en/about` } } },
    { url: `${BASE}/terminal`, changeFrequency: 'monthly', priority: 0.7, alternates: { languages: { bg: `${BASE}/terminal`, en: `${BASE}/en/terminal` } } },
    // /portfolio and /dashboard are personal tools — noindex, so not in sitemap.
    { url: `${BASE}/glossary`, changeFrequency: 'monthly', priority: 0.6, alternates: { languages: { bg: `${BASE}/glossary`, en: `${BASE}/en/glossary` } } },
    { url: `${BASE}/compare`, changeFrequency: 'monthly', priority: 0.5, alternates: { languages: { bg: `${BASE}/compare`, en: `${BASE}/en/compare` } } },
  ];

  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('posts')
      .select('slug, published_at, updated_at')
      .eq('published', true);

    const posts: MetadataRoute.Sitemap = (data ?? []).map((p) => ({
      url: `${BASE}/blog/${p.slug}`,
      lastModified: p.updated_at ?? p.published_at ?? undefined,
      changeFrequency: 'weekly',
      priority: 0.7,
      images: [`${BASE}/cover/${p.slug}`],
      alternates: {
        languages: {
          bg: `${BASE}/blog/${p.slug}`,
          en: `${BASE}/en/blog/${p.slug}`,
        },
      },
    }));

    return [...staticRoutes, ...posts];
  } catch {
    return staticRoutes;
  }
}
