'use client';

import { useEffect, useRef } from 'react';
import { getAlerts, removeAlert } from '@/lib/alerts';
import type { Coin } from '@/lib/types';

// Polls /api/markets and fires a browser notification when a price alert
// condition is met. Alerts are one-shot: they are removed after firing.
export default function AlertWatcher() {
  const lastPrices = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    if (typeof Notification === 'undefined') return;

    const check = async () => {
      try {
        const res = await fetch('/api/markets');
        if (!res.ok) return;
        const coins: Coin[] = await res.json();
        const priceById = new Map(coins.map((c) => [c.id, c.current_price]));
        const prev = lastPrices.current;

        for (const alert of getAlerts()) {
          const price = priceById.get(alert.id);
          if (price == null) continue;
          const old = prev.get(alert.id);
          const crossed =
            alert.direction === 'above'
              ? price >= alert.target && (old == null || old < alert.target)
              : price <= alert.target && (old == null || old > alert.target);
          if (crossed && Notification.permission === 'granted') {
            new Notification(`AX Capital — ${alert.symbol}`, {
              body:
                alert.direction === 'above'
                  ? `Цена на ${alert.symbol} достигна $${alert.target.toLocaleString('en-US')} (сега $${price.toLocaleString('en-US')})`
                  : `Цена на ${alert.symbol} падна до $${alert.target.toLocaleString('en-US')} (сега $${price.toLocaleString('en-US')})`,
            });
            removeAlert(alert.id);
          }
        }

        lastPrices.current = priceById;
      } catch {}
    };

    check();
    const interval = setInterval(check, 60_000);
    return () => clearInterval(interval);
  }, []);

  return null;
}
