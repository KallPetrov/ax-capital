'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { postTitle } from '@/lib/blog';
import { useLang } from '@/lib/i18n';
import type { Post } from '@/lib/types';

type RelatedPost = Pick<Post, 'id' | 'title' | 'title_en' | 'slug' | 'published_at'>;

export default function RelatedPosts({ posts }: { posts: RelatedPost[] }) {
  const { lang, t } = useLang();
  if (posts.length === 0) return null;

  return (
    <section className="mx-auto mt-14 max-w-3xl border-t border-border/60 px-4 pt-10 sm:px-6">
      <h2 className="font-heading text-xl font-bold">{t('blog.related')}</h2>
      <div className="mt-4 space-y-3">
        {posts.map((p) => (
          <Link
            key={p.id}
            href={`/blog/${p.slug}`}
            className="group flex items-center justify-between gap-4 rounded-xl border border-border/60 bg-card/50 px-4 py-3 transition-colors hover:border-primary/40"
          >
            <span className="font-medium leading-snug group-hover:text-primary">{postTitle(p, lang)}</span>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
          </Link>
        ))}
      </div>
    </section>
  );
}
