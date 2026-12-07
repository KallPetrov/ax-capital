'use client';

import { useEffect, useState } from 'react';
import { ArrowDownWideNarrow, ArrowUpNarrowWide, LayoutGrid, Search, Table2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import MarketTable from '@/components/MarketTable';
import MarketHeatmap from '@/components/MarketHeatmap';
import GlobalMarketChart from '@/components/GlobalMarketChart';
import FundingPanel from '@/components/FundingPanel';
import { useLang } from '@/lib/i18n';
import { sparklineChange, sparklineChangeHours } from '@/lib/gecko';
import type { Coin } from '@/lib/types';

type SortMode = 'rank' | 'gainers' | 'losers' | 'h1' | 'h24' | 'volume';
type Scope = 'tracked' | 'all';
type Category = { id: string; name: string };

export default function MarketsClient({ initialCoins }: { initialCoins?: Coin[] }) {
  const { t, lang } = useLang();
  const [coins, setCoins] = useState<Coin[]>(initialCoins ?? []);
  const [loading, setLoading] = useState(!initialCoins?.length);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState<SortMode>('rank');
  const [view, setView] = useState<'table' | 'heatmap'>('table');
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [scope, setScope] = useState<Scope>('tracked');
  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    fetch('/api/categories')
      .then((r) => (r.ok ? r.json() : []))
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const params = new URLSearchParams();
        if (category) params.set('category', category);
        else if (scope === 'all') params.set('scope', 'all');
        const qs = params.toString();
        const res = await fetch(`/api/markets${qs ? `?${qs}` : ''}`);
        if (!res.ok) throw new Error('fail');
        const data = await res.json();
        if (active) {
          setCoins(data);
          setUpdatedAt(new Date());
          setError(null);
        }
      } catch {
        if (active)
          setError(
            lang === 'bg'
              ? 'Не успяхме да заредим пазарните данни.'
              : "We couldn't load market data.",
          );
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 60_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [lang, scope, category]);

  const query = filter.trim().toLowerCase();
  let visible = query
    ? coins.filter(
        (c) => c.name.toLowerCase().includes(query) || c.symbol.toLowerCase().includes(query),
      )
    : coins;

  // Gainers/losers rank by the 7-day sparkline change — the 24h field alone
  // misses multi-day moves (e.g. a coin up 50% on the week but flat today).
  const moverChange = (c: Coin) => sparklineChange(c, 7) ?? c.price_change_percentage_24h ?? 0;
  if (sort === 'gainers') {
    visible = [...visible].sort((a, b) => moverChange(b) - moverChange(a));
  } else if (sort === 'losers') {
    visible = [...visible].sort((a, b) => moverChange(a) - moverChange(b));
  } else if (sort === 'h1') {
    visible = [...visible].sort(
      (a, b) => (sparklineChangeHours(b, 1) ?? -Infinity) - (sparklineChangeHours(a, 1) ?? -Infinity),
    );
  } else if (sort === 'h24') {
    visible = [...visible].sort(
      (a, b) => (sparklineChangeHours(b, 24) ?? -Infinity) - (sparklineChangeHours(a, 24) ?? -Infinity),
    );
  } else if (sort === 'volume') {
    visible = [...visible].sort((a, b) => (b.total_volume ?? 0) - (a.total_volume ?? 0));
  }

  const sortTabs: { mode: SortMode; label: string; icon: typeof ArrowUpNarrowWide }[] = [
    { mode: 'rank', label: lang === 'en' ? 'All' : 'Всички', icon: ArrowUpNarrowWide },
    { mode: 'h1', label: lang === 'en' ? '1h gainers' : 'Ръст 1ч', icon: ArrowUpNarrowWide },
    { mode: 'h24', label: lang === 'en' ? '24h gainers' : 'Ръст 24ч', icon: ArrowUpNarrowWide },
    { mode: 'gainers', label: lang === 'en' ? 'Top winners' : 'Топ победители', icon: ArrowUpNarrowWide },
    { mode: 'losers', label: lang === 'en' ? 'Losers' : 'Губещи', icon: ArrowDownWideNarrow },
    { mode: 'volume', label: lang === 'en' ? 'Most traded' : 'Най-търгувани', icon: ArrowDownWideNarrow },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={t('markets.search')}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-lg border border-border/60 bg-secondary/50 p-1">
            {(
              [
                { s: 'tracked' as Scope, label: lang === 'en' ? 'Tracked' : 'Следени' },
                { s: 'all' as Scope, label: lang === 'en' ? 'All coins' : 'Всички' },
              ]
            ).map(({ s, label }) => (
              <button
                key={s}
                onClick={() => {
                  setLoading(true);
                  setScope(s);
                  setCategory('');
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  scope === s && !category ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <select
            value={category}
            onChange={(e) => {
              setLoading(true);
              setCategory(e.target.value);
              if (e.target.value) setScope('all');
            }}
            className="rounded-lg border border-border/60 bg-secondary/50 px-3 py-1.5 text-xs font-medium text-foreground"
          >
            <option value="">{lang === 'en' ? 'All categories' : 'Всички категории'}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-1 rounded-lg border border-border/60 bg-secondary/50 p-1">
          <button
            onClick={() => setView('table')}
            className={`rounded-md p-1.5 transition-colors ${view === 'table' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
            aria-label="Table view"
          >
            <Table2 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setView('heatmap')}
            className={`rounded-md p-1.5 transition-colors ${view === 'heatmap' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
            aria-label="Heatmap view"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>
      </div>

      {!loading && !error && coins.length > 0 && <GlobalMarketChart coins={coins} />}
      <FundingPanel />

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-border/60">
        {sortTabs.map(({ mode, label, icon: Icon }) => (
          <button
            key={mode}
            onClick={() => setSort(mode)}
            className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              sort === mode
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {updatedAt && !loading && (
        <p className="mb-3 text-xs text-muted-foreground">
          {lang === 'en' ? 'Updated' : 'Обновено'}:{' '}
          {updatedAt.toLocaleTimeString(lang === 'bg' ? 'bg-BG' : 'en-US', { hour: '2-digit', minute: '2-digit' })}
        </p>
      )}

      {view === 'heatmap' && !loading ? (
        <MarketHeatmap coins={visible} mode={sort === 'rank' ? 'cap' : sort} />
      ) : null}

      {view === 'table' || loading ? (
        error ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            {error}
          </div>
        ) : !loading && visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            {query ? `${t('markets.noResults')} „${filter}“.` : t('markets.noData')}
          </div>
        ) : (
          <MarketTable
            loading={loading}
            coins={visible}
            changeHours={
              sort === 'rank'
                ? undefined
                : sort === 'h1'
                  ? 1
                  : sort === 'h24' || sort === 'volume'
                    ? 24
                    : 168
            }
          />
        )
      ) : null}
    </div>
  );
}
