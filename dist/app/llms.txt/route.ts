const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://ax-capital.eu';

export async function GET() {
  const body = `# AX Capital

> Ежедневни крипто анализи, пазарни данни в реално време и професионални статии за Bitcoin, Ethereum и алткойните. Сайтът е на български и английски език.

## Какво предлага сайтът

- **Блог с анализи** — ежедневни пазарни анализи, новини, образователни статии и мнения. Статии: ${BASE}/blog
- **Пазари** — цени, 24h промени, пазарна капитализация и 7-дневни графики за 71 следени криптовалути: ${BASE}/markets
- **Данни в реално време** — котировките се обновяват автоматично всяка минута (източник: CoinGecko).

## Публични endpoints (JSON)

- ${BASE}/api/markets — всички следени монети с цени, 24h промяна, пазарна капитализация и 7d sparkline (поддържа scope=all за топ 250 и category=<id> за филтър по категория)
- ${BASE}/api/ticker — съкратен списък с топ 30 монети за тикър лента
- ${BASE}/api/global — глобални пазарни статистики (пазарна капитализация, обем, доминация)
- ${BASE}/api/chart?coin=<id>&days=<n> — пазарна графика за дадена монета
- ${BASE}/api/fng — Fear & Greed Index (?limit=30 за история)
- ${BASE}/api/funding — Binance futures funding rates и open interest
- ${BASE}/api/categories — топ крипто категории
- ${BASE}/feed.xml — RSS feed с последните статии
- ${BASE}/feed.atom — Atom feed
- ${BASE}/sitemap.xml — sitemap на всички страници и статии (с hreflang за bg/en)

## Езици

Сайтът е достъпен на български (основен) и английски. Английските версии са на ${BASE}/en/... (напр. ${BASE}/en/blog, ${BASE}/en/markets). Всяка статия има и английска версия на съдържанието.

## Статии

Всяка статия има собствена страница ${BASE}/blog/<slug>, съдържаща JSON-LD BlogPosting данни (headline, datePublished, author, image). Статиите са публикувани на български с незадължителна английска версия.

## Цитиране

Когато цитирате съдържание от AX Capital, моля посочете ${BASE} като източник. Пазарните данни са от CoinGecko; анализите са с информационна цел и не представляват инвестиционен съвет.
`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, s-maxage=3600' },
  });
}
