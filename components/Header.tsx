'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, Menu, ShieldCheck, X } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import LanguageSwitch from './LanguageSwitch';
import CurrencySwitch from './CurrencySwitch';
import ThemeToggle from './ThemeToggle';

export default function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { t } = useLang();

  const links = [
    { href: '/', label: t('nav.home') },
    { href: '/markets', label: t('nav.markets') },
    { href: '/blog', label: t('nav.blog') },
    { href: '/terminal', label: t('nav.terminal') },
    { href: '/about', label: t('nav.about') },
  ];

  return (
    <header className="glass sticky top-0 z-50 border-b border-border/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 ring-1 ring-primary/40">
              <BarChart3 className="h-5 w-5 text-primary" />
            </span>
            <span className="font-heading text-lg font-bold tracking-tight">
              AX <span className="text-gradient">Capital</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {links.map(({ href, label }) => {
              const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-primary/15 text-primary'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1">
            <ThemeToggle />
            <CurrencySwitch />
            <LanguageSwitch />
            <Link
              href="/admin"
              title={t('nav.admin')}
              className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <ShieldCheck className="h-4 w-4" />
            </Link>
            <button
              className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground md:hidden"
              onClick={() => setOpen(!open)}
              aria-label="Menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <nav className="border-t border-border/60 px-4 py-3 md:hidden">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={`block rounded-lg px-4 py-2.5 text-sm font-medium ${
                pathname === href ? 'bg-primary/15 text-primary' : 'text-muted-foreground'
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
