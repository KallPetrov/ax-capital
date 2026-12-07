'use client';

import { useEffect, useRef, useState } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { useCurrency, fmtPriceCur } from '@/lib/currency';
import type { Coin } from '@/lib/types';

function binanceCandidates(symbol: string): string[] {
  const s = symbol.toLowerCase();
  return [`${s}usdt`, `1000${s}usdt`];
}

export default function TickerBar() {
  useCurrency();
  const [coins, setCoins] = useState<Coin[]>([]);
  const coinsRef = useRef<Coin[]>([]);
  coinsRef.current = coins;

  useEffect(() => {
    let active = true;
    let ws: WebSocket | null = null;
    let retry: ReturnType<typeof setTimeout> | null = null;

    const load = async () => {
      try {
        const res = await fetch('/api/ticker');
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data)) setCoins(data);
      } catch {
        // keep previous values
      }
    };
    load();
    const interval = setInterval(load, 60_000);

    const connect = () => {
      const current = coinsRef.current;
      if (!active || current.length === 0 || typeof WebSocket === 'undefined') return;

      // stream name -> coin index
      const streamToCoin = new Map<string, number>();
      const streams: string[] = [];
      current.forEach((c, i) => {
        for (const cand of binanceCandidates(c.symbol)) {
          const name = `${cand}@miniTicker`;
          if (!streamToCoin.has(name)) {
            streamToCoin.set(name, i);
            streams.push(name);
          }
        }
      });
      // TON trades as GRAM on Binance futures
      const tonIdx = current.findIndex((c) => c.symbol.toUpperCase() === 'TON');
      if (tonIdx >= 0) {
        streamToCoin.set('gramusdt@miniTicker', tonIdx);
        streams.push('gramusdt@miniTicker');
      }
      if (streams.length === 0) return;

      const url = `wss://stream.binance.com:9443/stream?streams=${streams.join('/')}`;
      ws = new WebSocket(url);
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          const data = msg?.data;
          if (!data || data.e !== '24hrMiniTicker') return;
          const idx = streamToCoin.get(msg.stream);
          if (idx == null) return;
          const price = parseFloat(data.c);
          const open = parseFloat(data.o);
          if (!Number.isFinite(price) || !Number.isFinite(open) || open === 0) return;
          setCoins((prev) => {
            if (!prev[idx]) return prev;
            const next = [...prev];
            next[idx] = {
              ...next[idx],
              current_price: price,
              price_change_percentage_24h: ((price - open) / open) * 100,
            };
            return next;
          });
        } catch {
          // ignore malformed frames
        }
      };
      ws.onclose = () => {
        ws = null;
        if (active) retry = setTimeout(connect, 5000);
      };
      ws.onerror = () => ws?.close();
    };

    // Connect once the initial REST payload arrives.
    const kick = setInterval(() => {
      if (coinsRef.current.length > 0) {
        clearInterval(kick);
        connect();
      }
    }, 500);

    return () => {
      active = false;
      clearInterval(interval);
      clearInterval(kick);
      if (retry) clearTimeout(retry);
      ws?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (coins.length === 0) {
    return (
      <div className="flex h-9 items-center gap-6 overflow-hidden border-b border-border/50 bg-card/60 px-5">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="h-3 w-24 animate-pulse rounded bg-secondary/70" />
        ))}
      </div>
    );
  }

  const items = [...coins, ...coins];

  return (
    <div className="border-b border-border/50 bg-card/60 overflow-hidden">
      <div className="flex w-max animate-ticker">
        {items.map((coin, i) => {
          const change = coin.price_change_percentage_24h ?? 0;
          const up = change >= 0;
          return (
            <div key={`${coin.id}-${i}`} className="flex items-center gap-2 px-5 py-2 whitespace-nowrap text-xs">
              <span className="font-medium text-muted-foreground uppercase">{coin.symbol}</span>
              <span className="font-mono">{fmtPriceCur(coin.current_price)}</span>
              <span className={`flex items-center gap-0.5 font-mono ${up ? 'up-color' : 'down-color'}`}>
                {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                {up ? '+' : ''}{change.toFixed(2)}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
