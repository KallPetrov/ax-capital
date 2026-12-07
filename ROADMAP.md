# AX Capital — Пътна карта

Цел: перфектен сайт с ежедневни крипто анализи, отлична SEO и GEO (видимост в Google + AI търсачки).

Легенда: `[ ]` не е започнато · `[~]` в процес · `[x]` готово

---

## Фаза 1 — SEO/GEO основи (висок ефект, малко време)

- [x] JSON-LD structured data: `Article`/`BlogPosting` за статии, `Organization` + `WebSite` за началната
- [x] RSS auto-discovery `<link rel="alternate">` в `<head>`
- [x] Custom 404 страница с линкове към основните секции
- [x] `llms.txt` — описание на сайта за AI crawlers (data, endpoints, как да се цитира)
- [x] E-E-A-T: авторски блок в статии + страница „За нас"/„Екип"
- [x] `title` мета с номер на страница в пагинацията на блога
- [x] Canonical URLs навсякъде
- [x] Reading time (X мин четене) в картите и статии

## Фаза 2 — Съдържание и UX

- [x] „Top movers" секция на началната (най-големи гейнъри/лозъри)
- [x] Reading progress bar в статията
- [x] „Сподели" бутони + авторски блок в края на статията
- [x] Избрана статия (hero card) на `/blog`
- [x] Gainers/Losers сортиране в `/markets`
- [x] Heatmap на топ монетите в `/markets`
- [x] Candlestick графика + timeframes на страницата на монета
- [x] Static category routes `/blog/category/[cat]` (по-добър SEO от `?category=`)
- [x] Keyboard shortcut: `/` фокусира търсачката в блога
- [x] Фавикон (`app/icon.svg`) + OG изображение (`app/opengraph-image.tsx`)

## Фаза 3 — AI и автоматизация

- [x] AI генериране на анализ — `lib/aiAnalysis.ts` + `/api/generate-analysis` + бутон в админ (**чака API ключ**: Gemini/Groq/OpenAI)
- [x] Cron endpoint `/api/daily-draft` — генерира и записва чернова (`published: false`) в Supabase; защитен с `CRON_SECRET` (вече е в `.env.local`). Настрой cron в Netlify/Vercel или Supabase pg_cron след deploy.
- [x] Email известия при публикуване — `/api/notify-publish` през Resend, извиква се автоматично от админ панела при `published: true`. Чака `RESEND_API_KEY` + `NOTIFY_EMAIL` в `.env.local` (resend.com — безплатно).
- [x] Абонамент за новини — таблица `subscribers` в Supabase, `/api/subscribe` (subscribe/unsubscribe, honeypot защита, GET confirm страница), форма във footer-а (BG/EN), welcome имейл + известие до всички активни абонати при публикуване на статия (Resend, cap 500/публикация). Чака `RESEND_API_KEY`.

## Фаза 4 — Техническо високо ниво

- [x] `next/image` оптимизация — махнат `unoptimized`, remotePatterns за Supabase/CoinGecko са настроени
- [x] CoinGecko заявки — `/api/markets` е кеширан (s-maxage=60), `fetchTrackedMarkets` ползва Next data cache (revalidate=60)
- [ ] Next.js 16 миграция (за останалите 6 vulnerabilities — след стабилизация; изисква `next lint`→ESLint CLI и др.)
- [x] Custom `not-found.tsx` с навигация (root — покрива всички роути)
- [x] Core Web Vitals — next/font (Inter + Space Grotesk), light/dark без FOUC, image optimization
- [ ] A/B тестване на CTA бутони (по избор)

## Фаза 5 — Визуално обогатяване (одобрено от потребителя)

- [x] Live цена + sparkline в hero-то (BTC/ETH/SOL карти с 24h промяна) — `HeroLive.tsx`
- [x] Пълна статистика на coin страницата (ATH/ATL, 7d/30d, supply) — `CoinStats.tsx`
- [x] Watchlist — любими монети в localStorage + секция на началната — `lib/watchlist.ts`, `WatchlistButton`, `WatchlistSection`
- [x] Crosshair tooltip на графиката (recharts Tooltip cursor)
- [x] Candle preview (24h OHLC) при hover върху sparkline в таблицата — `CoinCandlePreview.tsx`
- [x] Авто cover изображения — `/cover/[slug]` генерира PNG от заглавието/символа/категорията; fallback навсякъде + OG/JSON-LD
- [x] Table of contents в статии (sticky, от `##`/`###` заглавия)
- [x] Callout кутии (`> `), bullet lists (`- `) и headings в съдържанието; AI prompt-ът генерира този формат
- [x] Skeleton loaders — GlobalStats, TickerBar, MarketTable, PriceChart, loading.tsx
- [x] Micro-interactions — price flash при промяна на цената, hover ефекти
- [x] „Last updated" timestamp в `/markets`
- [x] Theme опция „system" — ThemeToggle циклира dark → light → system
- [x] Любими статии — bookmarks в localStorage + бутон в статия + секция на началната

## Фаза 6 — Разширяване (21 точки, одобрени от потребителя)

### Данни и точност
- [x] Още източници — режим „всички" с топ 250 + филтри по категории (DeFi, L2, AI, memes)
- [x] Глобални пазарни данни по-дълбоко — графика на total market cap, BTC dominance trend
- [x] Fear & Greed Index widget (alternative.me API) на началната
- [x] Funding rates / open interest секция за напреднали (Binance публичен API)

### Блог и съдържание
- [x] Daily-draft cron с реални данни/сигнали от AX Terminal в prompt-а (`AX_TERMINAL_CONTEXT` env + `?type=weekly`)
- [x] Седмичен автоматичен пазарен преглед („7 дни на пазара")
- [x] Глосарий `/glossary` — крипто термини (HODL, TVL, FDV, funding...) за SEO дълга опашка
- [x] Q&A формат статии (Q:/A: и Въпрос:/Отговор: блокове + FAQPage schema) („Въпрос → Отговор") — лесни за цитиране от AI

### Функционалност
- [x] Портфолио tracker — произволни холдинги + P&L, localStorage (без регистрация)
- [x] Price alerts — известие при пресичане на ниво (Notification API)
- [x] Сравнение на монети — `/compare/btc-vs-eth` страница
- [x] „Моят терминал" — агрегира watchlist + bookmarks + alerts на едно място

### SEO/GEO
- [x] Езикови URL-и `/en/blog/...` (middleware rewrite + ax-lang cookie + hreflang)
- [x] FAQ блокове в статиите + `FAQPage` JSON-LD
- [x] Breadcrumbs (визуални + `BreadcrumbList` schema)
- [x] Sitemap images — cover изображения в sitemap
- [x] Atom feed (по избор)

### Визуално/UX
- [x] Сравнение на 2 монети в графиката (overlay, индексирано до 100)
- [x] Fullscreen режим на графиката
- [x] Експорт на графиката като PNG
- [x] Mobile bottom navigation (Пазари/Блог/Начало/Търсене)

### Допълнително след одита на данните
- [x] Мулти-периодни табове в `/markets` — Всички / Ръст 1ч / Ръст 24ч / Топ победители (7д) / Губещи (7д) / Най-търгувани; sparklineChangeHours helper; колоната за промяна следва периода на таба; heatmap следва таба
- [x] Точност на данните — CoinStats с реални 7д/30д стойности, двуезични етикети
- [x] `/terminal` — продуктова страница за AX Terminal (вътрешен софтуер, без технически детайли) + screenshots + SoftwareApplication schema
- [x] Facebook страница на AX Capital — footer, share бутон в статии, CTA в /terminal

- [x] Real-time WS ticker — Binance `miniTicker` WebSocket в TickerBar (live цени + 24h промяна, REST fallback)
- [x] PWA — `app/manifest.ts` + PNG icons (192/512) + theme-color
- [x] Мулти-валута — USD/EUR/GBP превключвател в header-а (open.er-api.com курсове, localStorage), всички ценови дисплеи обновени

---

## Вече направено (за референция)

- [x] AX Capital ребрандиране
- [x] 71 следени крипто валути (CoinGecko)
- [x] BG/EN двуезични статии + EN преводи на съществуващите
- [x] Admin панел с CRUD, EN табове, ъpload на изображения (Supabase Storage)
- [x] AI генериране на анализ (route + бутон — чака API ключ)
- [x] RSS feed `/feed.xml`
- [x] Търсачка в блога
- [x] Related posts
- [x] SEO: generateMetadata, sitemap, robots, metadataBase
- [x] next/image навсякъде
- [x] loading.tsx + error.tsx
- [x] Umami аналитика (env-gated)
- [x] CoinGecko API key поддръжка
- [x] Light/dark режим
- [x] Toast известия в админ
- [x] Next.js 15.5.29 + typecheck/lint чисти

---

## Външни зависимости (не код)

- [ ] Gemini/Groq/OpenAI API ключ → `.env.local` (`OPENAI_API_KEY`/`OPENAI_BASE_URL`)
- [ ] Umami website ID + script src (по избор)
- [ ] `NEXT_PUBLIC_SITE_URL` с реалния домейн при deploy
- [ ] JetHost: Node.js среда за Next.js или Netlify/Vercel deploy
