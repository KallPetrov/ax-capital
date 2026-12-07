'use client';

const KEY = 'ax-watchlist';

export function getWatchlist(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function toggleWatchlist(id: string): string[] {
  const list = getWatchlist();
  const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  window.localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('ax-watchlist-change'));
  return next;
}

export function isWatched(id: string): boolean {
  return getWatchlist().includes(id);
}
