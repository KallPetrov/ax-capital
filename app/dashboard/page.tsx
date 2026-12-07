import type { Metadata } from 'next';
import JsonLd from '@/components/JsonLd';
import DashboardClient from '@/components/DashboardClient';
import { breadcrumbSchema } from '@/lib/schema';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Предпочитания',
  description:
    'Лични предпочитания: портфейл, любими монети, запазени статии и ценови известия — всичко на едно място.',
  alternates: { canonical: `${SITE.url}/dashboard` },
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: 'AX Capital', url: SITE.url },
          { name: 'Предпочитания', url: `${SITE.url}/dashboard` },
        ])}
      />
      <DashboardClient />
    </>
  );
}
