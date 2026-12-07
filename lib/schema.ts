const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://ax-capital.eu';

export const SITE_NAME = 'AX Capital';
export const SITE_DESCRIPTION =
  'Ежедневни крипто анализи, пазарни данни в реално време и професионални статии за Bitcoin, Ethereum и алткойните.';

export function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: BASE,
    logo: `${BASE}/icon.svg`,
    description: SITE_DESCRIPTION,
  };
}

export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: BASE,
    inLanguage: ['bg', 'en'],
    potentialAction: {
      '@type': 'SearchAction',
      target: `${BASE}/blog?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function breadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}

export function articleSchema(post: {
  title: string;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  published_at: string | null;
  updated_at?: string | null;
  slug: string;
  symbol: string | null;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt ?? undefined,
    image: post.cover_image_url ?? `${BASE}/cover/${post.slug}`,
    datePublished: post.published_at ?? undefined,
    dateModified: post.updated_at ?? post.published_at ?? undefined,
    mainEntityOfPage: `${BASE}/blog/${post.slug}`,
    author: { '@type': 'Organization', name: SITE_NAME, url: BASE },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: BASE,
      logo: { '@type': 'ImageObject', url: `${BASE}/icon.svg` },
    },
    about: post.symbol ? { '@type': 'Thing', name: post.symbol } : undefined,
    inLanguage: 'bg',
  };
}

export function faqSchema(questions: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: questions.map((it) => ({
      '@type': 'Question',
      name: it.q,
      acceptedAnswer: { '@type': 'Answer', text: it.a },
    })),
  };
}
