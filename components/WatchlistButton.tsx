'use client';

import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { isWatched, toggleWatchlist } from '@/lib/watchlist';
import { useLang } from '@/lib/i18n';

export default function WatchlistButton({ coinId }: { coinId: string }) {
  const { lang } = useLang();
  const [watched, setWatched] = useState(false);

  useEffect(() => {
    setWatched(isWatched(coinId));
    const onChange = () => setWatched(isWatched(coinId));
    window.addEventListener('ax-watchlist-change', onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener('ax-watchlist-change', onChange);
      window.removeEventListener('storage', onChange);
    };
  }, [coinId]);

  return (
    <button
      onClick={() => setWatched(toggleWatchlist(coinId).includes(coinId))}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
        watched
          ? 'border-amber-400/50 bg-amber-400/10 text-amber-400'
          : 'border-border/60 bg-card/60 text-muted-foreground hover:text-foreground'
      }`}
      aria-label={watched ? (lang === 'en' ? 'Remove from watchlist' : 'Премахни от любими') : (lang === 'en' ? 'Add to watchlist' : 'Добави в любими')}
    >
      <Star className={`h-3.5 w-3.5 ${watched ? 'fill-amber-400' : ''}`} />
      {watched ? (lang === 'en' ? 'Watching' : 'Следиш') : (lang === 'en' ? 'Watch' : 'Следи')}
    </button>
  );
}
