'use client';

import { Globe } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useLang } from '@/lib/i18n';

export default function LanguageSwitch() {
  const { lang, setLang } = useLang();
  const pathname = usePathname();
  const router = useRouter();

  const switchTo = (l: 'bg' | 'en') => {
    setLang(l);
    const onEn = pathname === '/en' || pathname.startsWith('/en/');
    if (l === 'en' && !onEn) {
      router.replace(`/en${pathname === '/' ? '' : pathname}`);
    } else if (l === 'bg' && onEn) {
      router.replace(pathname === '/en' ? '/' : pathname.slice(3));
    }
  };

  return (
    <div className="flex items-center gap-1 rounded-lg border border-border/60 bg-secondary/50 p-1">
      <Globe className="ml-1 h-3.5 w-3.5 text-muted-foreground" />
      {(['bg', 'en'] as const).map((l) => (
        <button
          key={l}
          onClick={() => switchTo(l)}
          className={`rounded-md px-2 py-0.5 text-xs font-semibold uppercase transition-colors ${
            lang === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
