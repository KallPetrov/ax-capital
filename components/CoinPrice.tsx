'use client';

import { useCurrency, fmtPriceCur } from '@/lib/currency';

export default function CoinPrice({ usd }: { usd: number }) {
  useCurrency();
  return <>{fmtPriceCur(usd)}</>;
}
