'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type CurrencyCode = 'usd' | 'eur' | 'gbp';

export const CURRENCIES: { code: CurrencyCode; symbol: string; label: string }[] = [
  { code: 'usd', symbol: '$', label: 'USD' },
  { code: 'eur', symbol: '€', label: 'EUR' },
  { code: 'gbp', symbol: '£', label: 'GBP' },
];

type FxState = { rates: Partial<Record<CurrencyCode, number>>; date: string } | null;

// Module-level mirror so plain helper functions (called during render) see the
// current currency without prop drilling. Components subscribe via useCurrency().
const state = { currency: 'usd' as CurrencyCode, rate: 1, symbol: '$' };

function applyState(currency: CurrencyCode, rates: Partial<Record<CurrencyCode, number>>) {
  state.currency = currency;
  state.rate = currency === 'usd' ? 1 : (rates[currency] ?? 1);
  state.symbol = CURRENCIES.find((c) => c.code === currency)?.symbol ?? '$';
}

async function loadRates(): Promise<Partial<Record<CurrencyCode, number>>> {
  try {
    const cached = window.localStorage.getItem('ax-fx');
    if (cached) {
      const parsed = JSON.parse(cached) as FxState;
      if (parsed && parsed.date === new Date().toISOString().slice(0, 10)) {
        return parsed.rates;
      }
    }
  } catch {}
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD');
    if (res.ok) {
      const json = await res.json();
      const rates = { usd: 1, eur: json.rates?.EUR, gbp: json.rates?.GBP } as Partial<
        Record<CurrencyCode, number>
      >;
      try {
        window.localStorage.setItem(
          'ax-fx',
          JSON.stringify({ rates, date: new Date().toISOString().slice(0, 10) } satisfies FxState),
        );
      } catch {}
      return rates;
    }
  } catch {}
  return {};
}

function fmtCompact(v: number): string {
  const n = v * state.rate;
  if (Math.abs(n) >= 1_000_000_000) return `${state.symbol}${(n / 1_000_000_000).toFixed(2)}B`;
  if (Math.abs(n) >= 1_000_000) return `${state.symbol}${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1000) return `${state.symbol}${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  return `${state.symbol}${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

function fmtPrice(v: number): string {
  const n = v * state.rate;
  if (n >= 1) return `${state.symbol}${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  return `${state.symbol}${n.toFixed(6).replace(/0+$/, '')}`;
}

// Drop-in replacements for lib/gecko formatUsd/formatPrice that respect the
// user's currency selection. Pair with useCurrency() in the component.
export function fmtUsd(v: number): string {
  return fmtCompact(v);
}

export function fmtPriceCur(v: number): string {
  return fmtPrice(v);
}

type Ctx = { currency: CurrencyCode; setCurrency: (c: CurrencyCode) => void };
const CurrencyContext = createContext<Ctx>({ currency: 'usd', setCurrency: () => {} });

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>('usd');
  const [rates, setRates] = useState<Partial<Record<CurrencyCode, number>>>({});

  useEffect(() => {
    const saved = window.localStorage.getItem('ax-currency');
    if (saved === 'eur' || saved === 'gbp' || saved === 'usd') setCurrencyState(saved);
    loadRates().then(setRates);
  }, []);

  useEffect(() => {
    applyState(currency, rates);
  }, [currency, rates]);

  const setCurrency = (c: CurrencyCode) => {
    setCurrencyState(c);
    try {
      window.localStorage.setItem('ax-currency', c);
    } catch {}
  };

  return <CurrencyContext.Provider value={{ currency, setCurrency }}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): Ctx {
  return useContext(CurrencyContext);
}
