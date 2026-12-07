export const BLOG_PAGE_SIZE = 3;

type Localized = {
  title: string;
  title_en: string | null;
  excerpt?: string | null;
  excerpt_en?: string | null;
  content?: string;
  content_en?: string | null;
};

const pick = (bg: string | null | undefined, en: string | null | undefined, lang: string) =>
  lang === 'en' && en ? en : (bg ?? '');

export function postTitle(p: Localized, lang: string): string {
  return pick(p.title, p.title_en, lang);
}

export function postExcerpt(p: Localized, lang: string): string {
  return pick(p.excerpt, p.excerpt_en, lang);
}

export function postContent(p: Localized, lang: string): string {
  return pick(p.content, p.content_en, lang);
}

export function postCover(p: { cover_image_url?: string | null; slug: string }): string {
  return p.cover_image_url || `/cover/${p.slug}`;
}

const WORDS_PER_MINUTE = 200;

export function readingTimeMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}
