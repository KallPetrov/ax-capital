'use client';

import { useEffect, useState } from 'react';
import { Share2, Link2, Check, Facebook } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { SITE } from '@/lib/site';

export default function ReadingProgress() {
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const { lang } = useLang();

  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const total = el.scrollHeight - el.clientHeight;
      setProgress(total > 0 ? Math.min(1, el.scrollTop / total) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ url });
        return;
      } catch {}
    }
    copyLink();
  };

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-[60] h-0.5 bg-transparent">
        <div
          className="h-full bg-primary transition-[width] duration-150"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
      <div className="mt-8 flex items-center gap-2">
        <button
          onClick={share}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-card/60 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <Share2 className="h-3.5 w-3.5" />
          {lang === 'en' ? 'Share' : 'Сподели'}
        </button>
        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(typeof window !== 'undefined' ? window.location.href : SITE.url)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-card/60 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <Facebook className="h-3.5 w-3.5" />
          Facebook
        </a>
        <button
          onClick={copyLink}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-card/60 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Link2 className="h-3.5 w-3.5" />}
          {copied ? (lang === 'en' ? 'Copied' : 'Копирано') : lang === 'en' ? 'Copy link' : 'Копирай линк'}
        </button>
      </div>
    </>
  );
}
