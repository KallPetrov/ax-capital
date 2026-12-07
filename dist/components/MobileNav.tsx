'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, CandlestickChart, Home, Newspaper } from 'lucide-react';
import { useLang } from '@/lib/i18n';

export default function MobileNav() {
  const pathname = usePathname();
  const { t } = useLang();

  const links = [
    { href: '/', label: t('nav.home'), icon: Home },
    { href: '/markets', label: t('nav.markets'), icon: BarChart3 },
    { href: '/blog', label: t('nav.blog'), icon: Newspaper },
    { href: '/terminal', label: t('nav.terminal'), icon: CandlestickChart },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-border/60 bg-card/90 backdrop-blur-md md:hidden">
      <div className="grid grid-cols-4">
        {links.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium transition-colors ${
                active ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
