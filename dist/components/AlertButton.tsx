'use client';

import { useEffect, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { getAlerts, upsertAlert } from '@/lib/alerts';
import { useLang } from '@/lib/i18n';
import type { Coin } from '@/lib/types';

export default function AlertButton({ coin }: { coin: Coin }) {
  const { lang } = useLang();
  const en = lang === 'en';
  const [alert, setAlert] = useState<{ target: number; direction: 'above' | 'below' } | null>(null);
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState('');
  const [dir, setDir] = useState<'above' | 'below'>('above');

  useEffect(() => {
    const refresh = () => {
      const found = getAlerts().find((a) => a.id === coin.id);
      setAlert(found ? { target: found.target, direction: found.direction } : null);
    };
    refresh();
    window.addEventListener('ax-alerts-change', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('ax-alerts-change', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [coin.id]);

  const price = coin.current_price;

  const save = async () => {
    const t = parseFloat(target);
    if (!t || t <= 0) return;
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
    upsertAlert({
      id: coin.id,
      symbol: coin.symbol.toUpperCase(),
      target: t,
      direction: dir,
      createdAt: Date.now(),
    });
    setOpen(false);
    setTarget('');
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
          alert
            ? 'border-amber-500/50 bg-amber-500/10 text-amber-400'
            : 'border-border/60 bg-card/60 text-muted-foreground hover:text-foreground'
        }`}
      >
        {alert ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
        {alert
          ? `${coin.symbol.toUpperCase()} ${alert.direction === 'above' ? '≥' : '≤'} $${alert.target.toLocaleString('en-US', { maximumFractionDigits: price < 1 ? 4 : 2 })}`
          : en ? 'Alert' : 'Известие'}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-border/60 bg-card p-4 shadow-xl">
          <p className="text-xs font-semibold">{en ? 'Price alert' : 'Известие за цена'}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {en ? `Current: ${price.toLocaleString('en-US')}` : `Текуща: ${price.toLocaleString('en-US')}`}
          </p>
          <div className="mt-3 flex gap-1">
            {(['above', 'below'] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDir(d)}
                className={`flex-1 rounded-md px-2 py-1 text-xs font-medium ${
                  dir === d ? 'bg-primary text-primary-foreground' : 'bg-secondary/60 text-muted-foreground'
                }`}
              >
                {d === 'above' ? (en ? 'rises above' : 'над') : en ? 'falls below' : 'под'}
              </button>
            ))}
          </div>
          <input
            type="number"
            step="any"
            min="0"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder={en ? 'Target price' : 'Целева цена'}
            className="mt-2 w-full rounded-lg border border-border/60 bg-secondary/50 px-3 py-1.5 font-mono text-sm"
          />
          <button
            onClick={save}
            className="mt-2 w-full rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
            {en ? 'Set alert' : 'Задай известие'}
          </button>
        </div>
      )}
    </div>
  );
}
