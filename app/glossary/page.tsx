import type { Metadata } from 'next';
import JsonLd from '@/components/JsonLd';
import GlossaryClient from '@/components/GlossaryClient';
import { GLOSSARY_TERMS } from '@/lib/glossary';
import { breadcrumbSchema } from '@/lib/schema';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Крипто термини и речник',
  description:
    'Речник на най-важните крипто термини: HODL, FDV, TVL, funding rate, пазарна капитализация, ликвидации и още. Бързи и ясни дефиниции.',
  alternates: { canonical: `${SITE.url}/glossary` },
};

const glossarySchema = {
  '@context': 'https://schema.org',
  '@type': 'DefinedTermSet',
  name: 'Крипто термини — AX Capital',
  url: `${SITE.url}/glossary`,
  hasDefinedTerm: GLOSSARY_TERMS.map((t) => ({
    '@type': 'DefinedTerm',
    name: t.term,
    description: t.bg,
  })),
};

export default function GlossaryPage() {
  return (
    <>
      <JsonLd
        data={[
          glossarySchema,
          breadcrumbSchema([
            { name: 'AX Capital', url: SITE.url },
            { name: 'Термини', url: `${SITE.url}/glossary` },
          ]),
        ]}
      />
      <GlossaryClient />
    </>
  );
}
