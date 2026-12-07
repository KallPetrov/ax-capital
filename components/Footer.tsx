import Link from 'next/link';
import { BarChart3, Facebook } from 'lucide-react';
import NewsletterForm from '@/components/NewsletterForm';
import { SITE } from '@/lib/site';

export default function Footer() {
  return (
    <footer className="border-t border-border/60 bg-card/40">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <NewsletterForm />
        <div className="flex flex-nowrap items-center justify-between gap-4">
          <div className="flex shrink-0 items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 ring-1 ring-primary/40">
              <BarChart3 className="h-4 w-4 text-primary" />
            </span>
            <span className="font-heading font-bold">
              AX <span className="text-gradient">Capital</span>
            </span>
          </div>
          <p className="hidden min-w-0 flex-1 truncate text-center text-xs text-muted-foreground lg:block">
            Данните за пазара са от CoinGecko. Съдържанието е с информационна цел — не е инвестиционен съвет.
          </p>
          <div className="flex shrink-0 items-center gap-3 text-sm text-muted-foreground">
            <a
              href={SITE.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="rounded-lg p-1.5 transition-colors hover:bg-secondary hover:text-foreground"
            >
              <Facebook className="h-4 w-4" />
            </a>
            <Link href="/portfolio" className="hover:text-foreground">{`Портфейл`}</Link>
            <Link href="/glossary" className="hover:text-foreground">Термини</Link>
            <Link href="/compare" className="hover:text-foreground">Сравни</Link>
            <Link href="/dashboard" className="hover:text-foreground">Предпочитания</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
