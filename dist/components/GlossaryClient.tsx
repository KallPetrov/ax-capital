'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { GLOSSARY_TERMS } from '@/lib/glossary';


export default function GlossaryClient() {
  const { lang } = useLang();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GLOSSARY_TERMS;
    return GLOSSARY_TERMS.filter(
      (t) =>
        t.term.toLowerCase().includes(q) ||
        t.bg.toLowerCase().includes(q) ||
        t.en.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-heading text-3xl font-bold">{lang === 'en' ? 'Crypto terms' : 'Крипто термини'}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {lang === 'en'
          ? `${GLOSSARY_TERMS.length} essential terms, explained simply.`
          : `${GLOSSARY_TERMS.length} основни термина, обяснени просто.`}
      </p>

      <div className="relative mt-6">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={lang === 'en' ? 'Search terms…' : 'Търси термин…'}
          className="w-full rounded-xl border border-border/60 bg-card/50 py-2.5 pl-9 pr-4 text-sm outline-none focus:border-primary/50"
        />
      </div>

      <dl className="mt-6 space-y-3">
        {filtered.map((t) => (
          <div key={t.term} className="rounded-2xl border border-border/60 bg-card/50 p-4">
            <dt className="font-heading text-base font-semibold text-primary">{t.term}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {lang === 'en' ? t.en : t.bg}
            </dd>
          </div>
        ))}
      </dl>
      {filtered.length === 0 && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {lang === 'en' ? 'No terms found.' : 'Няма намерени термини.'}
        </p>
      )}
    </div>
  );
}
