'use client';

import { useCurrency, CURRENCIES } from '@/lib/currency';

export default function CurrencySwitch() {
  const { currency, setCurrency } = useCurrency();

  return (
    <div className="flex items-center gap-1 rounded-lg border border-border/60 bg-secondary/50 p-1">
      {CURRENCIES.map((c) => (
        <button
          key={c.code}
          onClick={() => setCurrency(c.code)}
          title={c.label}
          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
            currency === c.code ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          {c.symbol}
        </button>
      ))}
    </div>
  );
}
