import { ImageResponse } from 'next/og';

export const alt = 'AX Capital — ежедневни крипто анализи';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          background: 'linear-gradient(135deg, #0b1120 0%, #111a2e 60%, #0d1526 100%)',
          color: '#e6edf7',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <svg width="72" height="72" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="14" fill="#16233d" />
            <polyline
              points="10,44 22,30 30,38 42,20 54,26"
              fill="none"
              stroke="#34d399"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="54" cy="26" r="4" fill="#34d399" />
          </svg>
          <div style={{ display: 'flex', alignItems: 'baseline', fontSize: 44, fontWeight: 800, letterSpacing: '-1px' }}>
            AX <span style={{ color: '#34d399' }}>Capital</span>
          </div>
        </div>
        <div style={{ marginTop: 48, fontSize: 56, fontWeight: 800, lineHeight: 1.15, maxWidth: 900 }}>
          Ежедневни крипто анализи и пазарни данни в реално време
        </div>
        <div style={{ marginTop: 28, fontSize: 26, color: '#9fb0c8' }}>
          71 следени валути · Анализи на BG и EN · CoinGecko данни
        </div>
      </div>
    ),
    size,
  );
}
