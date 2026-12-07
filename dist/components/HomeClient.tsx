'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Newspaper, ShieldCheck, TrendingUp, Zap } from 'lucide-react';
import GlobalStats from '@/components/GlobalStats';
import MarketTable from '@/components/MarketTable';
import TopMovers from '@/components/TopMovers';
import FearGreed from '@/components/FearGreed';
import FgTrend from '@/components/FgTrend';
import MarketBreadth from '@/components/MarketBreadth';
import FundingSentiment from '@/components/FundingSentiment';
import HeroLive from '@/components/HeroLive';
import WatchlistSection from '@/components/WatchlistSection';
import BookmarksSection from '@/components/BookmarksSection';
import { useLang, formatDate } from '@/lib/i18n';
import { categoryLabels, categoryStyles, type PostCategory } from '@/lib/categories';
import { postCover, postExcerpt, postTitle } from '@/lib/blog';
import type { Coin, Post } from '@/lib/types';

type PostCard = Pick<
  Post,
  'id' | 'title' | 'title_en' | 'slug' | 'excerpt' | 'excerpt_en' | 'cover_image_url' | 'symbol' | 'sentiment' | 'category' | 'published_at'
>;

export default function HomeClient({ posts, coins }: { posts: PostCard[]; coins?: Coin[] }) {
  const { t, lang } = useLang();

  const sentimentLabel = (s: string) => {
    const key = s === 'bullish' ? 'sent.bullish' : s === 'bearish' ? 'sent.bearish' : 'sent.neutral';
    const cls =
      s === 'bullish'
        ? 'bg-emerald-500/15 text-emerald-400'
        : s === 'bearish'
          ? 'bg-red-500/15 text-red-400'
          : 'bg-secondary text-muted-foreground';
    return { text: t(key as 'sent.bullish'), class: cls };
  };

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-primary" />
              {t('hero.badge')}
            </span>
            <h1 className="mt-6 font-heading text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
              {t('hero.title1')} <span className="text-gradient">{t('hero.title2')}</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {t('hero.subtitle')}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/blog"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02]"
              >
                <Newspaper className="h-4 w-4" />
                {t('hero.cta1')}
              </Link>
              <Link
                href="/markets"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-card/60 px-6 py-3 text-sm font-semibold transition-colors hover:bg-secondary"
              >
                <TrendingUp className="h-4 w-4 text-primary" />
                {t('hero.cta2')}
              </Link>
            </div>
          </div>
          <HeroLive />
          </div>
        </div>
      </section>

      {/* Global stats */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
        <GlobalStats />
      </section>

      {/* Watchlist + bookmarks */}
      <WatchlistSection />
      <BookmarksSection />

      {/* Market sentiment row */}
      <TopMovers />
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <FearGreed />
          <FgTrend />
          <MarketBreadth />
          <FundingSentiment />
        </div>
      </section>

      {/* Market table */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-heading text-2xl font-bold">{t('home.topCoins')}</h2>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-primary" />
            {t('stats.updating')}
          </span>
        </div>
        <MarketTable limit={10} initialCoins={coins} />
      </section>

      {/* Features */}
      <section className="border-y border-border/60 bg-card/30">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { icon: Zap, title: t('feature.realtime.title'), text: t('feature.realtime.text') },
              { icon: Newspaper, title: t('feature.daily.title'), text: t('feature.daily.text') },
              { icon: ShieldCheck, title: t('feature.trust.title'), text: t('feature.trust.text') },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="group rounded-2xl border border-border/60 bg-card/50 p-6 transition-colors hover:border-primary/40">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 ring-1 ring-primary/30 transition-transform group-hover:scale-110">
                  <Icon className="h-5 w-5 text-primary" />
                </span>
                <h3 className="mt-4 font-heading text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Latest articles */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-heading text-2xl font-bold">{t('home.latest')}</h2>
          <Link href="/blog" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            {t('home.viewAll')} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {posts.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-3">
            {posts.map((post) => {
              const s = sentimentLabel(post.sentiment);
              const cat = (post.category ?? 'analysis') as PostCategory;
              const title = postTitle(post, lang);
              const excerpt = postExcerpt(post, lang);
              return (
                <Link
                  key={post.id}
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
                      <span className={`rounded-full px-2 py-0.5 font-medium ${s.class}`}>{s.text}</span>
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
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            {t('home.noPosts')}
          </div>
        )}
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="glow-border relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-card to-card p-10 text-center sm:p-14">
          <h2 className="font-heading text-3xl font-bold">{t('cta.title')}</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">{t('cta.text')}</p>
          <Link
            href="/blog"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02]"
          >
            {t('cta.button')}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
