export type PostCategory = 'analysis' | 'news' | 'education' | 'opinion';

export const categoryLabels: Record<PostCategory, string> = {
  analysis: 'Анализ',
  news: 'Новини',
  education: 'Обучение',
  opinion: 'Мнение',
};

export const categoryStyles: Record<PostCategory, string> = {
  analysis: 'bg-emerald-500/15 text-emerald-400',
  news: 'bg-sky-500/15 text-sky-400',
  education: 'bg-amber-500/15 text-amber-400',
  opinion: 'bg-rose-500/15 text-rose-400',
};
