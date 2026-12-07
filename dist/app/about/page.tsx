import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BarChart3, Newspaper, ShieldCheck } from 'lucide-react';

import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'За нас',
  description:
    'AX Capital — ежедневни крипто анализи и пазарни данни в реално време. Научете повече за екипа и мисията ни.',
  alternates: { canonical: `${SITE.url}/about` },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-widest text-primary">За нас</p>
      <h1 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">AX Capital</h1>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
        AX Capital е независим източник за ежедневни крипто анализи, пазарни данни в реално време и
        професионални статии. Следим 71 от най-значимите криптовалути — от Bitcoin и Ethereum до
        DeFi, Layer-2 и AI токени — и превръщаме суровите пазарни данни в разбираеми анализи.
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5">
          <Newspaper className="h-6 w-6 text-primary" />
          <h2 className="mt-3 font-heading text-base font-semibold">Анализи всеки ден</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Ежедневни пазарни анализи, новини и образователно съдържание на български и английски.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <BarChart3 className="h-6 w-6 text-primary" />
          <h2 className="mt-3 font-heading text-base font-semibold">71 монети</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Цени, пазарна капитализация и графики за следените валути, обновявани всяка минута.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <ShieldCheck className="h-6 w-6 text-primary" />
          <h2 className="mt-3 font-heading text-base font-semibold">Обективност</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Анализите са с информационна цел и не представляват инвестиционен съвет.
          </p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          Към блога <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href="/markets"
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card/60 px-5 py-2.5 text-sm font-semibold hover:bg-secondary"
        >
          Към пазарите
        </Link>
      </div>
    </div>
  );
}
