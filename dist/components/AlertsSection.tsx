'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, BellOff, Trash2 } from 'lucide-react';
import { getAlerts, removeAlert, type PriceAlert } from '@/lib/alerts';
import { useLang } from '@/lib/i18n';

export default function AlertsSection() {
  const { lang } = useLang();
  const en = lang === 'en';
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const refresh = () => setAlerts(getAlerts());
    refresh();
    window.addEventListener('ax-alerts-change', refresh);
    window.addEventListener('storage', refresh);
    if (typeof Notification !== 'undefined') {
      setEnabled(Notification.permission === 'granted');
    }
    return () => {
      window.removeEventListener('ax-alerts-change', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const requestPermission = async () => {
    if (typeof Notification === 'undefined') return;
    const p = await Notification.requestPermission();
    setEnabled(p === 'granted');
  };

  if (alerts.length === 0 && enabled) return null;

  return (
    <div className="mt-8 rounded-2xl border border-border/60 bg-card/50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-heading text-lg font-semibold">
          <Bell className="h-5 w-5 text-amber-400" />
          {en ? 'Price alerts' : 'Известия за цени'}
        </h2>
        {typeof Notification !== 'undefined' && Notification.permission !== 'granted' && (
          <button
            onClick={requestPermission}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-400 hover:bg-amber-500/20"
          >
            <BellOff className="h-3.5 w-3.5" />
            {en ? 'Enable notifications' : 'Включи известията'}
          </button>
        )}
      </div>

      {alerts.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {en
            ? 'No active alerts. Set one from any coin page.'
            : 'Няма активни известия. Задайте от страницата на всяка монета.'}
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-border/40">
          {alerts.map((a) => (
            <li key={a.id} className="flex items-center justify-between py-2.5">
              <Link href={`/markets/${a.id}`} className="font-mono text-sm font-semibold hover:text-primary">
                {a.symbol}
              </Link>
              <span className="text-sm text-muted-foreground">
                {a.direction === 'above' ? (en ? 'rises above' : 'над') : en ? 'falls below' : 'под'}{' '}
                <span className="font-mono text-foreground">${a.target.toLocaleString('en-US', { maximumFractionDigits: 6 })}</span>
              </span>
              <button
                onClick={() => removeAlert(a.id)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                aria-label="Remove alert"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
