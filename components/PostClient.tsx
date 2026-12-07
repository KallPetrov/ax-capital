'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useLang, formatDate } from '@/lib/i18n';
import { categoryLabels, categoryStyles, type PostCategory } from '@/lib/categories';
import { postContent, postCover, postExcerpt, postTitle, readingTimeMinutes } from '@/lib/blog';
import RelatedPosts from '@/components/RelatedPosts';
import ReadingProgress from '@/components/ReadingProgress';
import BookmarkButton from '@/components/BookmarkButton';
import Breadcrumbs from '@/components/Breadcrumbs';
import { extractQA } from '@/lib/qa';
import type { Post } from '@/lib/types';

type RelatedPost = Pick<Post, 'id' | 'title' | 'title_en' | 'slug' | 'published_at'>;

const sentimentStyles: Record<string, { key: 'sent.bullish' | 'sent.bearish' | 'sent.neutral'; class: string }> = {
  bullish: { key: 'sent.bullish', class: 'bg-emerald-500/15 text-emerald-400' },
  bearish: { key: 'sent.bearish', class: 'bg-red-500/15 text-red-400' },
  neutral: { key: 'sent.neutral', class: 'bg-secondary text-muted-foreground' },
};

export default function PostClient({ post, related = [] }: { post: Post; related?: RelatedPost[] }) {
  const { t, lang } = useLang();
  const title = postTitle(post, lang);
  const excerpt = postExcerpt(post, lang);
  const content = postContent(post, lang);
  const s = sentimentStyles[post.sentiment] ?? sentimentStyles.neutral;
  const cat = (post.category ?? 'analysis') as PostCategory;

  type Block =
    | { type: 'h2' | 'h3'; text: string; id: string }
    | { type: 'callout'; text: string }
    | { type: 'list'; items: string[] }
    | { type: 'qa'; items: { q: string; a: string }[] }
    | { type: 'p'; text: string };

  const QA_LINE = /^(?:q\s*[:\-–.]|q\.\s|a\s*[:\-–.]|a\.\s|въпрос\s*[:\-–.]|въпрос\s*\.|отговор\s*[:\-–.]|отговор\s*\.|о\s*[:\-–.]|в\s*[:\-–.])/i;

  const slugifyHeading = (text: string) =>
    text.toLowerCase().replace(/[^a-z0-9а-я]+/gi, '-').replace(/^-+|-+$/g, '');

  const blocks: Block[] = [];
  for (const raw of content.split(/\n{2,}/)) {
    const p = raw.trim();
    if (!p) continue;
    if (p.startsWith('### ')) {
      const text = p.slice(4).trim();
      blocks.push({ type: 'h3', text, id: `h-${slugifyHeading(text)}` });
    } else if (p.startsWith('## ')) {
      const text = p.slice(3).trim();
      blocks.push({ type: 'h2', text, id: `h-${slugifyHeading(text)}` });
    } else if (p.startsWith('> ')) {
      blocks.push({ type: 'callout', text: p.replace(/^>\s?/gm, '').trim() });
    } else if (p.split('\n').every((l) => l.trim().startsWith('- '))) {
      blocks.push({ type: 'list', items: p.split('\n').map((l) => l.trim().replace(/^-\s+/, '')) });
    } else if (
      p.split('\n').filter((l) => l.trim()).length >= 2 &&
      p.split('\n').every((l) => !l.trim() || QA_LINE.test(l.trim()))
    ) {
      const items = extractQA(p);
      if (items.length > 0) blocks.push({ type: 'qa', items });
      else blocks.push({ type: 'p', text: p });
    } else {
      blocks.push({ type: 'p', text: p });
    }
  }

  const headings = blocks.filter((b): b is Extract<Block, { type: 'h2' | 'h3' }> => b.type === 'h2' || b.type === 'h3');

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <ReadingProgress />
      <div className="flex items-center gap-2">
        <BookmarkButton
          post={{
            slug: post.slug,
            title,
            title_en: post.title_en,
            cover_image_url: post.cover_image_url,
            symbol: post.symbol,
            published_at: post.published_at,
          }}
        />
      </div>
      <Breadcrumbs
        items={[
          { label: t('nav.blog'), href: '/blog' },
          { label: t(`cat.${cat}` as 'cat.analysis'), href: `/blog/category/${cat}` },
          { label: title },
        ]}
      />

      <div className="relative mt-6 aspect-video w-full overflow-hidden rounded-2xl">
        <Image
          src={postCover(post)}
          alt={title}
          fill
          sizes="(max-width: 768px) 100vw, 768px"
          className="object-cover"
          priority
        />
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2 text-xs">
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

      <h1 className="mt-4 font-heading text-3xl font-bold leading-tight sm:text-4xl">{title}</h1>
      <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
        <span>{formatDate(post.published_at, lang)}</span>
        <span aria-hidden>·</span>
        <span>
          {readingTimeMinutes(content)} {lang === 'en' ? 'min read' : 'мин четене'}
        </span>
      </p>

      {excerpt && (
        <p className="mt-6 border-l-2 border-primary/50 pl-4 text-lg leading-relaxed text-muted-foreground">
          {excerpt}
        </p>
      )}

      <div className="mt-8 flex gap-10">
        {/* Table of contents */}
        {headings.length >= 2 && (
          <aside className="sticky top-24 hidden h-fit w-52 shrink-0 xl:block">
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              {lang === 'en' ? 'Contents' : 'Съдържание'}
            </p>
            <nav className="space-y-1.5 border-l border-border/60">
              {headings.map((h) => (
                <a
                  key={h.id}
                  href={`#${h.id}`}
                  className={`block border-l-2 py-0.5 pl-3 text-xs leading-snug transition-colors hover:border-primary hover:text-foreground ${
                    h.type === 'h3' ? 'ml-3 border-transparent text-muted-foreground/70' : 'border-transparent text-muted-foreground'
                  }`}
                >
                  {h.text}
                </a>
              ))}
            </nav>
          </aside>
        )}

        <div className="min-w-0 flex-1 space-y-5 leading-relaxed">
          {blocks.map((b, i) => {
            if (b.type === 'h2') {
              return (
                <h2 key={i} id={b.id} className="scroll-mt-24 pt-4 font-heading text-2xl font-bold">
                  {b.text}
                </h2>
              );
            }
            if (b.type === 'h3') {
              return (
                <h3 key={i} id={b.id} className="scroll-mt-24 pt-2 font-heading text-lg font-semibold">
                  {b.text}
                </h3>
              );
            }
            if (b.type === 'callout') {
              return (
                <div
                  key={i}
                  className="rounded-xl border-l-4 border-primary bg-primary/5 p-4 text-sm leading-relaxed"
                >
                  {b.text}
                </div>
              );
            }
            if (b.type === 'list') {
              return (
                <ul key={i} className="list-disc space-y-1.5 pl-6">
                  {b.items.map((item, j) => (
                    <li key={j}>{item}</li>
                  ))}
                </ul>
              );
            }
            if (b.type === 'qa') {
              return (
                <div key={i} className="space-y-3">
                  {b.items.map((item, j) => (
                    <div key={j} className="rounded-xl border border-border/60 bg-card/50 p-4">
                      <p className="flex items-start gap-2 text-sm font-semibold">
                        <span className="mt-0.5 shrink-0 rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary">
                          {lang === 'en' ? 'Q' : 'В'}
                        </span>
                        {item.q}
                      </p>
                      <p className="mt-2 flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
                        <span className="mt-0.5 shrink-0 rounded bg-secondary px-1.5 py-0.5 text-[10px] font-bold uppercase text-muted-foreground">
                          {lang === 'en' ? 'A' : 'О'}
                        </span>
                        {item.a}
                      </p>
                    </div>
                  ))}
                </div>
              );
            }
            return <p key={i}>{b.text}</p>;
          })}
        </div>
      </div>

      <div className="mt-10 flex items-center gap-4 rounded-2xl border border-border/60 bg-card/50 p-5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/15 font-heading text-base font-bold text-primary ring-1 ring-primary/40">
          AX
        </span>
        <div>
          <p className="text-sm font-semibold">{lang === 'en' ? 'AX Capital Team' : 'Екипът на AX Capital'}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {lang === 'en'
              ? 'Daily crypto market analysis and data-driven insights. Learn more about us on the About page.'
              : 'Ежедневни крипто анализи и пазарни данни. Научете повече за нас на страницата „За нас".'}
          </p>
          <Link href="/about" className="mt-1 inline-block text-xs font-medium text-primary hover:underline">
            {lang === 'en' ? 'About AX Capital →' : 'За AX Capital →'}
          </Link>
        </div>
      </div>

      <p className="mt-6 rounded-xl border border-border/60 bg-card/50 p-4 text-xs text-muted-foreground">
        {t('blog.disclaimer')}
      </p>

      <RelatedPosts posts={related} />
    </article>
  );
}

// keep categoryLabels import used for potential future label override
void categoryLabels;
