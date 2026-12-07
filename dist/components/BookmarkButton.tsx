'use client';

import { useEffect, useState } from 'react';
import { Bookmark as BookmarkIcon } from 'lucide-react';
import { isBookmarked, toggleBookmark, type Bookmark } from '@/lib/bookmarks';
import { useLang } from '@/lib/i18n';
import { postTitle } from '@/lib/blog';

export default function BookmarkButton({ post }: { post: Bookmark }) {
  const { lang } = useLang();
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(isBookmarked(post.slug));
    const onChange = () => setSaved(isBookmarked(post.slug));
    window.addEventListener('ax-bookmarks-change', onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener('ax-bookmarks-change', onChange);
      window.removeEventListener('storage', onChange);
    };
  }, [post.slug]);

  const title = postTitle(post, lang);

  return (
    <button
      onClick={() =>
        setSaved(
          toggleBookmark({
            slug: post.slug,
            title,
            title_en: post.title_en,
            cover_image_url: post.cover_image_url,
            symbol: post.symbol,
            published_at: post.published_at,
          }).some((b) => b.slug === post.slug),
        )
      }
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
        saved
          ? 'border-primary/50 bg-primary/10 text-primary'
          : 'border-border/60 bg-card/60 text-muted-foreground hover:text-foreground'
      }`}
    >
      <BookmarkIcon className={`h-3.5 w-3.5 ${saved ? 'fill-primary' : ''}`} />
      {saved ? (lang === 'en' ? 'Saved' : 'Запазено') : lang === 'en' ? 'Save' : 'Запази'}
    </button>
  );
}
