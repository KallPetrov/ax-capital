'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Plus, Trash2, Wallet } from 'lucide-react';
import { addHolding, clearPortfolio, getPortfolio, removeHolding, type Holding } from '@/lib/portfolio';
import { useCurrency, fmtUsd, fmtPriceCur } from '@/lib/currency';
import { useLang } from '@/lib/i18n';
import AlertsSection from '@/components/AlertsSection';
import type { Coin } from '@/lib/types';

export default function PortfolioClient() {
  const { lang } = useLang();
  useCurrency();
  const en = lang === 'en';
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [coins, setCoins] = useState<Coin[]>([]);
  const [coinId, setCoinId] = useState('');
  const [amount, setAmount] = useState('');
  const [buyPrice, setBuyPrice] = useState('');

  useEffect(() => {
    const refresh = () => setHoldings(getPortfolio());
    refresh();
    window.addEventListener('ax-portfolio-change', refresh);
    window.addEventListener('storage', refresh);
    fetch('/api/markets')
      .then((r) => (r.ok ? r.json() : []))
      .then(setCoins)
      .catch(() => {});
    return () => {
      window.removeEventListener('ax-portfolio-change', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const coinById = useMemo(() => new Map(coins.map((c) => [c.id, c])), [coins]);

  const rows = holdings.map((h) => {
    const coin = coinById.get(h.id);
    const price = coin?.current_price ?? 0;
    const value = price * h.amount;
    const cost = h.buyPrice != null ? h.buyPrice * h.amount : null;
    const pnl = cost != null && cost > 0 ? ((value - cost) / cost) * 100 : null;
    return { ...h, coin, price, value, cost, pnl };
  });

  const totalValue = rows.reduce((s, r) => s + r.value, 0);
  const totalCost = rows.reduce((s, r) => s + (r.cost ?? 0), 0);
  const hasCost = rows.some((r) => r.cost != null);
  const totalPnl = hasCost && totalCost > 0 ? ((totalValue - totalCost) / totalCost) * 100 : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const coin = coinById.get(coinId);
    const amt = parseFloat(amount);
    if (!coin || !amt || amt <= 0) return;
    const bp = parseFloat(buyPrice);
    addHolding({
      id: coin.id,
      symbol: coin.symbol.toUpperCase(),
      amount: amt,
      buyPrice: bp > 0 ? bp : undefined,
    });
    setCoinId('');
    setAmount('');
    setBuyPrice('');
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="font-heading text-3xl font-bold">
        {en ? 'My portfolio' : 'Моят портфейл'}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {en
          ? 'Track your crypto holdings in real time. Data is stored only in your browser — nothing is sent to a server.'
          : 'Следете стойността на холдингите си на живо. Данните се съхраняват само във вашия браузър — нищо не се изпраща към сървър.'}
      </p>

      {rows.length > 0 && (
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-border/60 bg-card/50 p-4 text-center">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">{en ? 'Total value' : 'Обща стойност'}</p>
            <p className="mt-1 font-mono text-xl font-bold">{fmtUsd(totalValue)}</p>
          </div>
          {hasCost && (
            <div className="rounded-2xl border border-border/60 bg-card/50 p-4 text-center">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">{en ? 'Invested' : 'Инвестирано'}</p>
              <p className="mt-1 font-mono text-xl font-bold">{fmtUsd(totalCost)}</p>
            </div>
          )}
          {totalPnl != null && (
            <div className="rounded-2xl border border-border/60 bg-card/50 p-4 text-center">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">P/L</p>
              <p className={`mt-1 font-mono text-xl font-bold ${totalPnl >= 0 ? 'up-color' : 'down-color'}`}>
                {totalPnl >= 0 ? '+' : ''}{totalPnl.toFixed(2)}%
              </p>
            </div>
          )}
        </div>
      )}

      <form onSubmit={submit} className="mt-6 flex flex-wrap items-end gap-3 rounded-2xl border border-border/60 bg-card/50 p-4">
        <div className="min-w-[160px] flex-1">
          <label className="mb-1 block text-xs font-medium text-muted-foreground">{en ? 'Coin' : 'Монета'}</label>
          <select
            value={coinId}
            onChange={(e) => setCoinId(e.target.value)}
            className="w-full rounded-lg border border-border/60 bg-secondary/50 px-3 py-2 text-sm"
            required
          >
            <option value="">—</option>
            {coins.map((c) => (
              <option key={c.id} value={c.id}>
                {c.symbol.toUpperCase()} — {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="w-32">
          <label className="mb-1 block text-xs font-medium text-muted-foreground">{en ? 'Amount' : 'Количество'}</label>
          <input
            type="number"
            step="any"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.5"
            className="w-full rounded-lg border border-border/60 bg-secondary/50 px-3 py-2 font-mono text-sm"
            required
          />
        </div>
        <div className="w-36">
          <label className="mb-1 block text-xs font-medium text-muted-foreground">
            {en ? 'Buy price (opt.)' : 'Цена на покупка (опц.)'}
          </label>
          <input
            type="number"
            step="any"
            min="0"
            value={buyPrice}
            onChange={(e) => setBuyPrice(e.target.value)}
            placeholder="$"
            className="w-full rounded-lg border border-border/60 bg-secondary/50 px-3 py-2 font-mono text-sm"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          {en ? 'Add' : 'Добави'}
        </button>
      </form>

      {rows.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          <Wallet className="mx-auto mb-2 h-8 w-8 opacity-50" />
          {en ? 'Your portfolio is empty. Add your first holding above.' : 'Портфейлът ви е празен. Добавете първия си холдинг по-горе.'}
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-border/60">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/60 bg-card/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3 font-medium">{en ? 'Coin' : 'Монета'}</th>
                <th className="px-4 py-3 text-right font-medium">{en ? 'Amount' : 'Количество'}</th>
                <th className="hidden px-4 py-3 text-right font-medium sm:table-cell">{en ? 'Price' : 'Цена'}</th>
                <th className="px-4 py-3 text-right font-medium">{en ? 'Value' : 'Стойност'}</th>
                <th className="hidden px-4 py-3 text-right font-medium md:table-cell">P/L</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-border/40 last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/markets/${r.id}`} className="flex items-center gap-2 hover:opacity-80">
                      {r.coin?.image && <Image src={r.coin.image} alt={r.symbol} width={24} height={24} className="h-6 w-6 rounded-full" />}
                      <span className="font-medium">{r.symbol}</span>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-right font-mono">{r.amount}</td>
                  <td className="hidden px-4 py-3 text-right font-mono text-muted-foreground sm:table-cell">
                    {r.price ? fmtPriceCur(r.price) : '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold">{fmtUsd(r.value)}</td>
                  <td className="hidden px-4 py-3 text-right font-mono md:table-cell">
                    {r.pnl != null ? (
                      <span className={r.pnl >= 0 ? 'up-color' : 'down-color'}>
                        {r.pnl >= 0 ? '+' : ''}{r.pnl.toFixed(2)}%
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => removeHolding(r.id)}
                      className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      aria-label="Remove"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AlertsSection />

      {holdings.length > 0 && (
        <button
          onClick={() => {
            if (confirm(en ? 'Clear the whole portfolio?' : 'Изчистване на целия портфейл?')) clearPortfolio();
          }}
          className="mt-4 text-xs text-muted-foreground underline hover:text-destructive"
        >
          {en ? 'Clear portfolio' : 'Изчисти портфейла'}
        </button>
      )}
    </div>
  );
}
