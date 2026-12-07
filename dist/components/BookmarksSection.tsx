'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Bookmark as BookmarkIcon } from 'lucide-react';
import { getBookmarks, type Bookmark } from '@/lib/bookmarks';
import { formatDate } from '@/lib/i18n';
import { useLang } from '@/lib/i18n';
import { postCover, postTitle } from '@/lib/blog';

export default function BookmarksSection() {
  const { lang } = useLang();
  const [items, setItems] = useState<Bookmark[]>([]);

  useEffect(() => {
    const refresh = () => setItems(getBookmarks().slice(0, 6));
    refresh();
    window.addEventListener('ax-bookmarks-change', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('ax-bookmarks-change', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 pb-4 sm:px-6">
      <div className="mb-3 flex items-center gap-2">
        <BookmarkIcon className="h-4 w-4 text-primary" />
        <h2 className="font-heading text-lg font-semibold">
          {lang === 'en' ? 'Saved articles' : 'Запазени статии'}
        </h2>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {items.map((b) => (
          <Link
            key={b.slug}
            href={`/blog/${b.slug}`}
            className="group flex w-56 shrink-0 flex-col overflow-hidden rounded-xl border border-border/60 bg-card/50 transition-all hover:border-primary/40"
          >
            <div className="relative aspect-video w-full overflow-hidden">
              <Image
                src={postCover(b)}
                alt={postTitle(b, lang)}
                fill
                sizes="224px"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
            <div className="p-3">
              <p className="line-clamp-2 text-sm font-semibold leading-snug group-hover:text-primary">
                {postTitle(b, lang)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{formatDate(b.published_at, lang)}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
