'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { useLang, formatDate } from '@/lib/i18n';
import { categoryLabels, categoryStyles, type PostCategory } from '@/lib/categories';
import { BLOG_PAGE_SIZE, postCover, postExcerpt, postTitle } from '@/lib/blog';
import type { Post } from '@/lib/types';

const PAGE_SIZE = BLOG_PAGE_SIZE;

const sentimentStyles: Record<string, { key: 'sent.bullish' | 'sent.bearish' | 'sent.neutral'; class: string }> = {
  bullish: { key: 'sent.bullish', class: 'bg-emerald-500/15 text-emerald-400' },
  bearish: { key: 'sent.bearish', class: 'bg-red-500/15 text-red-400' },
  neutral: { key: 'sent.neutral', class: 'bg-secondary text-muted-foreground' },
};

type PostCard = Pick<
  Post,
  'id' | 'title' | 'title_en' | 'slug' | 'excerpt' | 'excerpt_en' | 'cover_image_url' | 'symbol' | 'sentiment' | 'category' | 'published_at'
>;

function PostCardView({ post }: { post: PostCard }) {
  const { t, lang } = useLang();
  const title = postTitle(post, lang);
  const excerpt = postExcerpt(post, lang);
  const s = sentimentStyles[post.sentiment] ?? sentimentStyles.neutral;
  const cat = (post.category ?? 'analysis') as PostCategory;
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group overflow-hidden rounded-2xl border border-border/60 bg-card/50 transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5"
    >
      <div className="relative aspect-video w-full overflow-hidden">
        <Image
          src={postCover(post)}
          alt={title}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className={`rounded-full px-2 py-0.5 font-medium ${categoryStyles[cat] ?? categoryStyles.analysis}`}>
            {t(`cat.${cat}` as 'cat.analysis')}
          </span>
          <span className={`rounded-full px-2 py-0.5 font-medium ${s.class}`}>{t(s.key)}</span>
          {post.symbol && (
            <span className="rounded-full bg-secondary px-2 py-0.5 font-mono uppercase text-muted-foreground">
              {post.symbol}
            </span>
          )}
        </div>
        <h3 className="mt-3 font-heading text-lg font-semibold leading-snug group-hover:text-primary">
          {title}
        </h3>
        {excerpt && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{excerpt}</p>}
        <p className="mt-3 text-xs text-muted-foreground">{formatDate(post.published_at, lang)}</p>
      </div>
    </Link>
  );
}

export default function BlogClient({
  posts,
  total,
  page,
  category,
  query,
  basePath = '/blog',
}: {
  posts: PostCard[];
  total: number;
  page: number;
  category: string | null;
  query: string | null;
  basePath?: string;
}) {
  const { t, lang } = useLang();
  const router = useRouter();
  const [search, setSearch] = useState(query ?? '');
  const firstRender = useRef(true);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const inPathCategory = basePath !== '/blog';

  useEffect(() => {
    setSearch(query ?? '');
  }, [query]);

  // "/" focuses the search input
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' ) return;
      const el = document.activeElement as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      e.preventDefault();
      document.getElementById('blog-search')?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const timeout = setTimeout(() => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (!inPathCategory && category) params.set('category', category);
      const qs = params.toString();
      router.push(qs ? `${basePath}?${qs}` : basePath);
    }, 400);
    return () => clearTimeout(timeout);
  }, [search, category, router, basePath, inPathCategory]);

  const qs = (extra: Record<string, string | number | null | undefined>) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(extra)) {
      if (v != null && v !== '') params.set(k, String(v));
    }
    const s = params.toString();
    return `${basePath}${s ? `?${s}` : ''}`;
  };

  const pageHref = (p: number) =>
    qs({ page: p, category: inPathCategory ? null : category, q: query });
  const catHref = (c: string | null) =>
    inPathCategory ? (c ? `/blog/category/${c}` : '/blog') : qs({ category: c ?? 'all', q: query });

  const categories: { value: string | null; key: 'cat.analysis' | 'cat.news' | 'cat.education' | 'cat.opinion' }[] = [
    { value: 'analysis', key: 'cat.analysis' },
    { value: 'news', key: 'cat.news' },
    { value: 'education', key: 'cat.education' },
    { value: 'opinion', key: 'cat.opinion' },
  ];

  const buildPages = (): (number | '…')[] => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages: (number | '…')[] = [1];
    const start = Math.max(2, page - 1);
    const end = Math.min(totalPages - 1, page + 1);
    if (start > 2) pages.push('…');
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < totalPages - 1) pages.push('…');
    pages.push(totalPages);
    return pages;
  };

  const showFeatured = page === 1 && !query && posts.length > 0;
  const featured = showFeatured ? posts[0] : null;
  const gridPosts = featured ? posts.slice(1) : posts;

  const featuredTitle = featured ? postTitle(featured, lang) : '';
  const featuredExcerpt = featured ? postExcerpt(featured, lang) : '';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-bold">{t('blog.title')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t('blog.subtitle')}</p>
      </div>

      {/* Search */}
      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          id="blog-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('blog.search')}
          className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-9 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Category filter */}
      <div className="mb-8 flex flex-wrap gap-2">
        <Link
          href={catHref(null)}
          className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
            !category
              ? 'bg-primary text-primary-foreground'
              : 'border border-border/60 bg-card/50 text-muted-foreground hover:text-foreground'
          }`}
        >
          {t('blog.all')}
        </Link>
        {categories.map(({ value, key }) => (
          <Link
            key={value}
            href={catHref(value)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              category === value
                ? 'bg-primary text-primary-foreground'
                : 'border border-border/60 bg-card/50 text-muted-foreground hover:text-foreground'
            }`}
          >
            {t(key)}
          </Link>
        ))}
      </div>

      {posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-14 text-center">
          <p className="text-muted-foreground">
            {query ? `${t('blog.searching')} "${query}"` : category ? t('blog.noneInCategory') : t('blog.noPosts')}
          </p>
        </div>
      ) : (
        <>
          {featured && featured.slug && (
            <Link
              href={`/blog/${featured.slug}`}
              className="group mb-6 flex flex-col overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 via-card to-card transition-all hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 sm:flex-row"
            >
              <div className="relative aspect-video w-full overflow-hidden sm:aspect-auto sm:w-2/5">
                <Image
                  src={postCover(featured)}
                  alt={featuredTitle}
                  fill
                  sizes="(max-width: 640px) 100vw, 40vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  priority
                />
              </div>
              <div className="flex flex-1 flex-col justify-center p-6 sm:p-8">
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                  {lang === 'en' ? 'Featured' : 'Избрана статия'}
                </p>
                <h2 className="mt-2 font-heading text-2xl font-bold leading-snug group-hover:text-primary sm:text-3xl">
                  {featuredTitle}
                </h2>
                {featuredExcerpt && (
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{featuredExcerpt}</p>
                )}
                <p className="mt-4 text-xs text-muted-foreground">{formatDate(featured.published_at, lang)}</p>
              </div>
            </Link>
          )}
          {gridPosts.length > 0 && (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {gridPosts.map((post) => (
                <PostCardView key={post.id} post={post} />
              ))}
            </div>
          )}
        </>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-12 flex items-center justify-center gap-1.5">
          {page > 1 && (
            <Link
              href={pageHref(page - 1)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border/60 bg-card/50 text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </Link>
          )}
          {buildPages().map((p, i) =>
            p === '…' ? (
              <span key={`dots-${i}`} className="px-1 text-muted-foreground">…</span>
            ) : (
              <Link
                key={p}
                href={pageHref(p)}
                className={`flex h-9 min-w-9 items-center justify-center rounded-lg px-2.5 text-sm font-medium transition-colors ${
                  p === page
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-border/60 bg-card/50 text-muted-foreground hover:text-foreground'
                }`}
              >
                {p}
              </Link>
            ),
          )}
          {page < totalPages && (
            <Link
              href={pageHref(page + 1)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border/60 bg-card/50 text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

export { PAGE_SIZE };

