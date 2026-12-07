'use client';

import { useLang } from '@/lib/i18n';
import type { OhlcPoint } from '@/lib/gecko';

const W = 800;
const PAD_T = 8;
const PAD_B = 20;

export default function CandleChart({ candles, height = 288 }: { candles: OhlcPoint[]; height?: number }) {
  const { lang } = useLang();
  if (candles.length === 0) return null;

  const H = height;

  const highs = candles.map((c) => c[2]);
  const lows = candles.map((c) => c[3]);
  const min = Math.min(...lows);
  const max = Math.max(...highs);
  const range = max - min || 1;

  const slot = W / candles.length;
  const bodyW = Math.max(2, Math.min(14, slot * 0.6));
  const locale = lang === 'bg' ? 'bg-BG' : 'en-US';

  const y = (p: number) => PAD_T + (1 - (p - min) / range) * (H - PAD_T - PAD_B);

  const upColor = '#34d399';
  const downColor = '#f87171';

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }} preserveAspectRatio="none">
      {/* grid */}
      {[0.25, 0.5, 0.75].map((f) => (
        <line
          key={f}
          x1={0}
          x2={W}
          y1={PAD_T + f * (H - PAD_T - PAD_B)}
          y2={PAD_T + f * (H - PAD_T - PAD_B)}
          stroke="hsl(218 18% 16%)"
          strokeDasharray="3 3"
        />
      ))}
      {candles.map(([t, o, h, l, c], i) => {
        const x = i * slot + slot / 2;
        const up = c >= o;
        const color = up ? upColor : downColor;
        const yO = y(o);
        const yC = y(c);
        const top = Math.min(yO, yC);
        const height = Math.max(1, Math.abs(yC - yO));
        return (
          <g key={t}>
            <line x1={x} x2={x} y1={y(h)} y2={y(l)} stroke={color} strokeWidth={1} />
            <rect x={x - bodyW / 2} y={top} width={bodyW} height={height} fill={color} rx={1} />
          </g>
        );
      })}
      {/* last price label */}
      <text
        x={W - 4}
        y={y(candles[candles.length - 1][4]) - 4}
        textAnchor="end"
        fontSize={11}
        fill={candles[candles.length - 1][4] >= candles[candles.length - 1][1] ? upColor : downColor}
      >
        ${candles[candles.length - 1][4].toLocaleString('en-US', { maximumFractionDigits: 2 })}
      </text>
      {/* time labels */}
      {(() => {
        const step = Math.ceil(candles.length / 5);
        return candles
          .map((c, i) => ({ c, i }))
          .filter(({ i }) => i % step === 0 || i === candles.length - 1)
          .map(({ c, i }) => (
            <text
              key={c[0]}
              x={i * slot + slot / 2}
              y={H - 4}
              textAnchor="middle"
              fontSize={10}
              fill="hsl(215 15% 62%)"
            >
              {new Date(c[0]).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}
            </text>
          ));
      })()}
    </svg>
  );
}
