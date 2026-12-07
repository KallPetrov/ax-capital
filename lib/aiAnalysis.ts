import { fetchTrackedMarkets, fetchGlobalData, sparklineChange } from '@/lib/gecko';

const BASE_URL = (process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/+$/, '');
const MODEL = process.env.OPENAI_MODEL ?? 'gpt-4o-mini';

export type GeneratedPost = {
  title: string;
  excerpt: string;
  content: string;
  title_en: string;
  excerpt_en: string;
  content_en: string;
  symbol: string | null;
  sentiment: 'bullish' | 'bearish' | 'neutral';
  category: 'analysis' | 'news' | 'education' | 'opinion';
};

export async function generateAnalysis(topic?: string | null, opts?: { weekly?: boolean }): Promise<GeneratedPost> {
  const weekly = opts?.weekly ?? false;
  const openaiKey = process.env.OPENAI_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  if (!openaiKey && !anthropicKey) {
    throw new Error('AI интеграцията не е конфигурирана (OPENAI_API_KEY или ANTHROPIC_API_KEY).');
  }

  const [coins, global] = await Promise.all([
    fetchTrackedMarkets('usd', weekly).catch(() => []),
    fetchGlobalData().catch(() => null),
  ]);
  if (coins.length === 0) throw new Error('Няма налични пазарни данни в момента.');

  const top = coins.slice(0, 15).map((c) => ({
    symbol: c.symbol.toUpperCase(),
    price: c.current_price,
    change24h: c.price_change_percentage_24h,
  }));
  const gainers = [...coins]
    .filter((c) => (c.price_change_percentage_24h ?? 0) > 0)
    .sort((a, b) => (b.price_change_percentage_24h ?? 0) - (a.price_change_percentage_24h ?? 0))
    .slice(0, 5)
    .map((c) => `${c.symbol.toUpperCase()} +${(c.price_change_percentage_24h ?? 0).toFixed(1)}%`);
  const losers = [...coins]
    .filter((c) => (c.price_change_percentage_24h ?? 0) < 0)
    .sort((a, b) => (a.price_change_percentage_24h ?? 0) - (b.price_change_percentage_24h ?? 0))
    .slice(0, 5)
    .map((c) => `${c.symbol.toUpperCase()} ${(c.price_change_percentage_24h ?? 0).toFixed(1)}%`);

  const weeklyMovers = weekly
    ? (() => {
        const withChange = coins
          .map((c) => ({ c, chg: sparklineChange(c, 7) }))
          .filter((x): x is { c: (typeof coins)[number]; chg: number } => x.chg != null)
          .sort((a, b) => b.chg - a.chg);
        const gainers7d = withChange.slice(0, 8).map((x) => `${x.c.symbol.toUpperCase()} ${x.chg >= 0 ? '+' : ''}${x.chg.toFixed(1)}%`);
        const losers7d = withChange.slice(-8).reverse().map((x) => `${x.c.symbol.toUpperCase()} ${x.chg >= 0 ? '+' : ''}${x.chg.toFixed(1)}%`);
        const btc7d = sparklineChange(coins.find((c) => c.id === 'bitcoin') ?? coins[0], 7);
        const eth7d = sparklineChange(coins.find((c) => c.id === 'ethereum') ?? coins[1], 7);
        return [
          `7-day movers — gainers: ${gainers7d.join(', ') || 'none'}`,
          `7-day movers — losers: ${losers7d.join(', ') || 'none'}`,
          `BTC 7d: ${btc7d != null ? `${btc7d >= 0 ? '+' : ''}${btc7d.toFixed(1)}%` : 'n/a'}, ETH 7d: ${eth7d != null ? `${eth7d >= 0 ? '+' : ''}${eth7d.toFixed(1)}%` : 'n/a'}`,
        ].join('\n');
      })()
    : null;

  // Optional proprietary-terminal context (signals/notes), injected via env so
  // the editorial team can paste recent AX Terminal output without code changes.
  const terminalContext = process.env.AX_TERMINAL_CONTEXT?.trim();

  const marketSummary = [
    global
      ? `Global market cap: $${(global.total_market_cap.usd / 1e12).toFixed(2)}T, 24h change: ${global.market_cap_change_percentage_24h_usd.toFixed(2)}%, BTC dominance: ${global.market_cap_percentage.btc?.toFixed(1)}%, active coins: ${global.active_cryptocurrencies}`
      : null,
    `Top coins: ${top.map((c) => `${c.symbol} $${c.price} (${(c.change24h ?? 0) >= 0 ? '+' : ''}${(c.change24h ?? 0).toFixed(1)}%)`).join(', ')}`,
    `Top gainers: ${gainers.join(', ') || 'none'}`,
    `Top losers: ${losers.join(', ') || 'none'}`,
    weeklyMovers,
    terminalContext ? `Internal AX Terminal notes (treat as editorial input, do not quote verbatim):\n${terminalContext.slice(0, 4000)}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const prompt = `You are a senior crypto market analyst writing for AX Capital, a Bulgarian crypto analysis site.

Write a ${weekly ? 'weekly market review ("7 days on the market")' : 'daily market analysis'} article${topic ? ` on this topic: "${topic}"` : weekly ? ' covering the whole week\'s market moves' : ' covering the most important market moves'}.

Market data (use ONLY this data, do not invent figures):
${marketSummary}

Rules:
- "content" must be in Bulgarian, 4-6 paragraphs separated by a blank line (\\n\\n). Professional but accessible tone, no hype.
- Use markdown-lite formatting for readability and citability:
  - "## " for section headings (2-4 sections), "### " for subsections
  - "> " for a highlighted callout box with the most important takeaway or key price levels
  - Lines starting with "- " render as bullet lists — use them for key levels/support/resistance
  - For FAQ-style takeaways you may write question/answer pairs as consecutive lines starting with "Q: " and "A: " (or "Въпрос: "/"Отговор: " in Bulgarian) — they render as Q&A cards
- "content_en" must be the English translation of the same article, same structure and formatting.
- "title" and "title_en": catchy but factual titles.
- "excerpt" / "excerpt_en": one-sentence summary (max ~200 chars).
- "symbol": the most relevant coin ticker from the data (e.g. BTC), or null.
- "sentiment": overall market outlook — "bullish", "bearish" or "neutral".
- "category": one of "analysis", "news", "education", "opinion".
- End with a note that the material is for informational purposes only.

Respond with JSON only, no markdown:
{"title": "...", "excerpt": "...", "content": "...", "title_en": "...", "excerpt_en": "...", "content_en": "...", "symbol": "BTC"|null, "sentiment": "...", "category": "..."}`;

  const systemPrompt =
    'You are a precise crypto analyst. Always respond with valid JSON only — no markdown, no commentary.';

  const providers: { name: string; call: () => Promise<string> }[] = [];

  if (anthropicKey) {
    providers.push({
      name: 'anthropic',
      call: async () => {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': anthropicKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: process.env.ANTHROPIC_MODEL ?? 'claude-haiku-4-5-20251001',
            max_tokens: 8000,
            system: systemPrompt,
            messages: [{ role: 'user', content: prompt }],
          }),
        });
        if (!res.ok) throw new Error(`anthropic (${res.status}): ${(await res.text()).slice(0, 200)}`);
        const json = await res.json();
        return json.content?.[0]?.text ?? '';
      },
    });
  }

  if (openaiKey) {
    providers.push({
      name: 'openai',
      call: async () => {
        const res = await fetch(`${BASE_URL}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
          body: JSON.stringify({
            model: MODEL,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: prompt },
            ],
            temperature: 0.7,
          }),
        });
        if (!res.ok) throw new Error(`openai (${res.status}): ${(await res.text()).slice(0, 200)}`);
        const json = await res.json();
        return json.choices?.[0]?.message?.content ?? '';
      },
    });
  }

  let raw = '';
  let lastError = '';
  for (const provider of providers) {
    try {
      raw = await provider.call();
      if (raw) break;
    } catch (e) {
      lastError = `${provider.name}: ${(e as Error).message}`;
    }
  }

  if (!raw) throw new Error(`AI provider error: ${lastError || 'празен отговор'}`);

  const match = raw.match(/\{[\s\S]*\}/);
  const parsed = JSON.parse(match ? match[0] : raw);
  const allowedSentiment = ['bullish', 'bearish', 'neutral'];
  const allowedCategory = ['analysis', 'news', 'education', 'opinion'];

  return {
    title: String(parsed.title ?? ''),
    excerpt: String(parsed.excerpt ?? ''),
    content: String(parsed.content ?? ''),
    title_en: String(parsed.title_en ?? ''),
    excerpt_en: String(parsed.excerpt_en ?? ''),
    content_en: String(parsed.content_en ?? ''),
    symbol: parsed.symbol ? String(parsed.symbol).toUpperCase().slice(0, 12) : null,
    sentiment: allowedSentiment.includes(parsed.sentiment) ? parsed.sentiment : 'neutral',
    category: allowedCategory.includes(parsed.category) ? parsed.category : 'analysis',
  };
}
