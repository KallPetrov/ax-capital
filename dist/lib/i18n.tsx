'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Lang = 'bg' | 'en';

const bg = {
  'nav.home': 'Начало',
  'nav.markets': 'Пазари',
  'nav.blog': 'Блог',
  'nav.terminal': 'Терминал',
  'nav.about': 'За нас',
  'nav.admin': 'Админ',

  'hero.badge': 'Данни в реално време от CoinGecko',
  'hero.title1': 'Крипто анализи, които ви държат',
  'hero.title2': 'крачка напред',
  'hero.subtitle':
    'Ежедневни пазарни анализи, живи котировки и професионален поглед към Bitcoin, Ethereum и алткойните. Всичко на едно място — бързо, точно и на български език.',
  'hero.cta1': 'Чети анализите',
  'hero.cta2': 'Разгледай пазарите',

  'stats.marketCap': 'Глобална пазарна капитализация',
  'stats.volume24h': 'Обем за 24 часа',
  'stats.btcDominance': 'Доминация на Bitcoin',
  'stats.ethDominance': 'Доминация на Ethereum',
  'stats.activeCoins': 'Активни криптовалути',
  'stats.change24h': 'Промяна на пазара за 24ч',
  'stats.updating': 'Обновява се на минута',

  'home.topCoins': 'Топ криптовалути',
  'home.latest': 'Последни анализи',
  'home.viewAll': 'Всички статии',
  'home.noPosts': 'Още няма публикувани статии. Очаквайте първия анализ съвсем скоро!',

  'feature.realtime.title': 'Данни в реално време',
  'feature.realtime.text': 'Котировките се теглят директно от CoinGecko и се обновяват автоматично всяка минута.',
  'feature.daily.title': 'Ежедневни анализи',
  'feature.daily.text': 'Всеки ден нови статии с технически и фундаментален поглед към пазара.',
  'feature.trust.title': 'Достоверност',
  'feature.trust.text': 'Анализите са с образователна цел, базирани на публични пазарни данни и ясна методология.',

  'cta.title': 'Не пропускай движението на пазара',
  'cta.text': 'Всяка сутрин — актуален анализ на най-важните движения в крипто пространството.',
  'cta.button': 'Към блога',

  'markets.title': 'Пазари',
  'markets.subtitle': 'Цени, пазарна капитализация и 7-дневни графики за топ 50 криптовалути. Данните се обновяват автоматично всяка минута.',
  'markets.search': 'Търси криптовалута...',
  'markets.noResults': 'Няма резултати за',
  'markets.rank': 'Ранг',
  'markets.coin': 'Криптовалута',
  'markets.price': 'Цена',
  'markets.change24': '24ч',
  'markets.marketCap': 'Пазарна капитализация',
  'markets.days7': '7 дни',
  'markets.noData': 'Няма данни.',

  'coin.back': 'Обратно към пазарите',
  'coin.rank': 'Ранг в пазара',
  'coin.chart': 'Графика на цената',
  'coin.volume24h': 'Обем за 24 часа',
  'coin.stat7d': '7 дни',
  'coin.stat30d': '30 дни',
  'coin.statMarketCap': 'Пазарна капитализация',
  'coin.statVolume': 'Обем за 24 часа',
  'coin.error': 'Не успяхме да заредим данните за тази монета. Опитайте отново по-късно.',
  'coin.noData': 'Няма налични данни за избрания период.',

  'blog.title': 'Блог и анализи',
  'blog.subtitle': 'Ежедневни статии, диаграми и пазарни анализи от нашия екип.',
  'blog.all': 'Всички',
  'blog.noneInCategory': 'Няма статии в тази категория засега.',
  'blog.noPosts': 'Още няма публикувани статии. Очаквайте скоро!',
  'blog.back': 'Обратно към блога',
  'blog.search': 'Търси в статиите...',
  'blog.searching': 'Търсене в:',
  'blog.related': 'Подобни статии',
  'blog.disclaimer':
    'Този материал е с информационна цел и не представлява инвестиционен съвет. Пазарните данни са предоставени от CoinGecko.',

  'cat.analysis': 'Анализ',
  'cat.news': 'Новини',
  'cat.education': 'Обучения',
  'cat.opinion': 'Мнение',

  'sent.bullish': 'Оптимистично',
  'sent.bearish': 'Песимистично',
  'sent.neutral': 'Неутрално',

  'footer.disclaimer':
    'Данните за пазара се предоставят от CoinGecko. Съдържанието е с информационна цел и не представлява инвестиционен съвет.',
};

const en: typeof bg = {
  'nav.home': 'Home',
  'nav.markets': 'Markets',
  'nav.blog': 'Blog',
  'nav.terminal': 'Terminal',
  'nav.about': 'About',
  'nav.admin': 'Admin',

  'hero.badge': 'Real-time data from CoinGecko',
  'hero.title1': 'Crypto analysis that keeps you',
  'hero.title2': 'one step ahead',
  'hero.subtitle':
    'Daily market analysis, live quotes and a professional view on Bitcoin, Ethereum and altcoins. Everything in one place — fast, accurate and reliable.',
  'hero.cta1': 'Read the analysis',
  'hero.cta2': 'Explore the markets',

  'stats.marketCap': 'Global market capitalization',
  'stats.volume24h': '24h volume',
  'stats.btcDominance': 'Bitcoin dominance',
  'stats.ethDominance': 'Ethereum dominance',
  'stats.activeCoins': 'Active cryptocurrencies',
  'stats.change24h': '24h market change',
  'stats.updating': 'Updates every minute',

  'home.topCoins': 'Top cryptocurrencies',
  'home.latest': 'Latest analysis',
  'home.viewAll': 'All articles',
  'home.noPosts': 'No published articles yet. The first analysis is coming soon!',

  'feature.realtime.title': 'Real-time data',
  'feature.realtime.text': 'Quotes are pulled directly from CoinGecko and refresh automatically every minute.',
  'feature.daily.title': 'Daily analysis',
  'feature.daily.text': 'New articles every day with technical and fundamental market insights.',
  'feature.trust.title': 'Reliability',
  'feature.trust.text': 'Our analysis is for educational purposes, based on public market data and a clear methodology.',

  'cta.title': "Don't miss the market's next move",
  'cta.text': 'Every morning — an up-to-date analysis of the most important moves in crypto.',
  'cta.button': 'Go to the blog',

  'markets.title': 'Markets',
  'markets.subtitle': 'Prices, market cap and 7-day charts for the top 50 cryptocurrencies. Data refreshes automatically every minute.',
  'markets.search': 'Search cryptocurrency...',
  'markets.noResults': 'No results for',
  'markets.rank': 'Rank',
  'markets.coin': 'Cryptocurrency',
  'markets.price': 'Price',
  'markets.change24': '24h',
  'markets.marketCap': 'Market cap',
  'markets.days7': '7 days',
  'markets.noData': 'No data.',

  'coin.back': 'Back to markets',
  'coin.rank': 'Market rank',
  'coin.chart': 'Price chart',
  'coin.volume24h': '24h volume',
  'coin.stat7d': '7 days',
  'coin.stat30d': '30 days',
  'coin.statMarketCap': 'Market cap',
  'coin.statVolume': '24h volume',
  'coin.error': "We couldn't load data for this coin. Please try again later.",
  'coin.noData': 'No data available for the selected period.',

  'blog.title': 'Blog & analysis',
  'blog.subtitle': 'Daily articles, charts and market analysis from our team.',
  'blog.all': 'All',
  'blog.noneInCategory': 'No articles in this category yet.',
  'blog.noPosts': 'No published articles yet. Stay tuned!',
  'blog.back': 'Back to the blog',
  'blog.search': 'Search articles...',
  'blog.searching': 'Searching:',
  'blog.related': 'Related articles',
  'blog.disclaimer':
    'This material is for informational purposes only and does not constitute investment advice. Market data is provided by CoinGecko.',

  'cat.analysis': 'Analysis',
  'cat.news': 'News',
  'cat.education': 'Education',
  'cat.opinion': 'Opinion',

  'sent.bullish': 'Bullish',
  'sent.bearish': 'Bearish',
  'sent.neutral': 'Neutral',

  'footer.disclaimer':
    'Market data is provided by CoinGecko. Content is for informational purposes only and does not constitute investment advice.',
};

const dictionaries: Record<Lang, typeof bg> = { bg, en };

type I18n = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: keyof typeof bg) => string;
};

const I18nContext = createContext<I18n | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('bg');

  useEffect(() => {
    const cookie = document.cookie.match(/(?:^|;\s*)ax-lang=(en|bg)/)?.[1];
    const saved = cookie ?? window.localStorage.getItem('ax-lang');
    if (saved === 'en' || saved === 'bg') setLangState(saved);
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    window.localStorage.setItem('ax-lang', l);
    document.cookie = `ax-lang=${l};path=/;max-age=${60 * 60 * 24 * 365}`;
  };

  const t = (key: keyof typeof bg) => dictionaries[lang][key] ?? key;

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export function useLang(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useLang must be used within LanguageProvider');
  return ctx;
}

export function formatDate(d: string | null, lang: Lang): string {
  if (!d) return '';
  return new Date(d).toLocaleDateString(lang === 'bg' ? 'bg-BG' : 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
