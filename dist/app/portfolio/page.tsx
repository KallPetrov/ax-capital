import type { Metadata } from 'next';
import JsonLd from '@/components/JsonLd';
import PortfolioClient from '@/components/PortfolioClient';
import { breadcrumbSchema } from '@/lib/schema';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Моят портфейл',
  description:
    'Следете стойността на вашето крипто портфолио на живо — придобита цена, текуща цена и печалба/загуба. Данните се съхраняват само във вашия браузър.',
  alternates: { canonical: `${SITE.url}/portfolio` },
  robots: { index: false, follow: false },
};

export default function PortfolioPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: 'AX Capital', url: SITE.url },
          { name: 'Моят портфейл', url: `${SITE.url}/portfolio` },
        ])}
      />
      <PortfolioClient />
    </>
  );
}
