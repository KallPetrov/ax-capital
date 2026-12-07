import type { Metadata } from 'next';
import JsonLd from '@/components/JsonLd';
import CompareClient from '@/components/CompareClient';
import { breadcrumbSchema } from '@/lib/schema';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Сравнение на криптовалути',
  description:
    'Сравнете две криптовалути до една друга — цена, 24h/7d промяна, пазарна капитализация, обем и нормализирана ценова графика.',
  alternates: { canonical: `${SITE.url}/compare` },
};

export default function ComparePage() {
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: 'AX Capital', url: SITE.url },
          { name: 'Сравнение', url: `${SITE.url}/compare` },
        ])}
      />
      <CompareClient />
    </>
  );
}
