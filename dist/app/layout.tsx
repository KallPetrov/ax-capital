import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import { LanguageProvider } from '@/lib/i18n';
import { CurrencyProvider } from '@/lib/currency';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import TickerBar from '@/components/TickerBar';
import MobileNav from '@/components/MobileNav';
import AlertWatcher from '@/components/AlertWatcher';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-heading' });

export const viewport: Viewport = {
  themeColor: '#0b0f1a',
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://ax-capital.eu'),
  title: {
    default: 'AX Capital — Крипто анализи и пазарни данни в реално време',
    template: '%s | AX Capital',
  },
  description:
    'Ежедневни крипто анализи, пазарни данни в реално време от CoinGecko, цени, графики и професионални статии за Bitcoin, Ethereum и алткойните.',
  alternates: {
    canonical: '/',
    types: {
      'application/rss+xml': '/feed.xml',
      'application/atom+xml': '/feed.atom',
    },
  },
  openGraph: {
    siteName: 'AX Capital',
    type: 'website',
    locale: 'bg_BG',
  },
  twitter: {
    card: 'summary_large_image',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="bg" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="flex min-h-screen flex-col pb-14 font-sans md:pb-0">
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('ax-theme');var light=t==='light'||((t===null||t==='system')&&window.matchMedia('(prefers-color-scheme: light)').matches);if(light)document.documentElement.classList.add('light')}catch(e){}`,
          }}
        />
        {process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID && process.env.NEXT_PUBLIC_UMAMI_SRC && (
          <script
            defer
            src={process.env.NEXT_PUBLIC_UMAMI_SRC}
            data-website-id={process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID}
          />
        )}
        <LanguageProvider>
          <CurrencyProvider>
          <TickerBar />
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <MobileNav />
          <AlertWatcher />
          </CurrencyProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
