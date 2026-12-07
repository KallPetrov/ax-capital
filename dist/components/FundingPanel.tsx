'use client';

import { useEffect, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { useCurrency, fmtPriceCur } from '@/lib/currency';

type Row = {
  symbol: string;
  fundingRate: number;
  fundingPct: number;
  markPrice: number;
  nextFundingTime: number;
};

type Data = {
  rows: Row[];
  openInterest: { BTC?: number | null; ETH?: number | null };
};

export default function FundingPanel() {
  const { lang } = useLang();
  useCurrency();
  const en = lang === 'en';
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    let active = true;
    const load = () =>
      fetch('/api/funding')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => active && d && setData(d))
        .catch(() => {});
    load();
    const id = setInterval(load, 300_000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  if (!data || data.rows.length === 0) return null;

  const fmtUsd = (v?: number | null) =>
    v == null ? '—' : `$${(v / 1e9).toFixed(2)}B`;
  const nextIn = (ts: number) => {
    const ms = ts - Date.now();
    if (ms <= 0) return en ? 'soon' : 'скоро';
    const h = Math.floor(ms / 3600_000);
    return h >= 1 ? `${h}h` : `${Math.max(1, Math.floor(ms / 60_000))}m`;
  };

  return (
    <div className="mb-6 rounded-2xl border border-border/60 bg-card/50 p-4 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-base font-semibold">
            {en ? 'Derivatives sentiment' : 'Сентимент на деривативите'}
          </h2>
          <p className="text-xs text-muted-foreground">
            {en
              ? 'Binance USDⓈ-M perpetual funding rates · positive = longs pay shorts'
              : 'Фандинг рейтове на перпетуални фючърси Binance USDⓈ-M · положителен = лонговете плащат на шортовете'}
          </p>
        </div>
        <div className="flex gap-4 text-xs text-muted-foreground">
          <span>
            BTC OI: <span className="font-mono text-foreground">{fmtUsd(data.openInterest.BTC)}</span>
          </span>
          <span>
            ETH OI: <span className="font-mono text-foreground">{fmtUsd(data.openInterest.ETH)}</span>
          </span>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <th className="py-2 pr-4 font-medium">{en ? 'Asset' : 'Актив'}</th>
              <th className="py-2 pr-4 font-medium">{en ? 'Mark price' : 'Маркирана цена'}</th>
              <th className="py-2 pr-4 font-medium">{en ? 'Funding' : 'Фандинг'}</th>
              <th className="py-2 font-medium">{en ? 'Next funding' : 'Следващ фандинг'}</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((r) => (
              <tr key={r.symbol} className="border-b border-border/40 last:border-0">
                <td className="py-2 pr-4 font-semibold">{r.symbol}</td>
                <td className="py-2 pr-4 font-mono text-muted-foreground">
                  {fmtPriceCur(r.markPrice)}
                </td>
                <td
                  className={`py-2 pr-4 font-mono font-semibold ${
                    r.fundingPct >= 0 ? 'up-color' : 'down-color'
                  }`}
                >
                  {r.fundingPct >= 0 ? '+' : ''}
                  {r.fundingPct.toFixed(4)}%
                </td>
                <td className="py-2 font-mono text-muted-foreground">{nextIn(r.nextFundingTime)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
