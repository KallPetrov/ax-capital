'use client';

export type Bookmark = {
  slug: string;
  title: string;
  title_en: string | null;
  cover_image_url: string | null;
  symbol: string | null;
  published_at: string | null;
};

const KEY = 'ax-bookmarks';

export function getBookmarks(): Bookmark[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function isBookmarked(slug: string): boolean {
  return getBookmarks().some((b) => b.slug === slug);
}

export function toggleBookmark(post: Bookmark): Bookmark[] {
  const list = getBookmarks();
  const next = list.some((b) => b.slug === post.slug)
    ? list.filter((b) => b.slug !== post.slug)
    : [post, ...list];
  window.localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('ax-bookmarks-change'));
  return next;
}
