import type { Metadata } from 'next';
import JsonLd from '@/components/JsonLd';
import TerminalClient from '@/components/TerminalClient';
import { SITE_NAME } from '@/lib/schema';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'AX Terminal — собствен софтуер за крипто анализ',
  description:
    'AX Terminal е специализиран софтуер за крипто пазарен анализ, разработен от екипа на AX Capital. Използва се вътрешно от нашия екип и не се предлага за продажба или наемане.',
  alternates: { canonical: `${SITE.url}/terminal` },
};

const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'AX Terminal',
  applicationCategory: 'FinanceApplication',
  operatingSystem: 'Windows, Linux, macOS',
  description:
    'Специализиран софтуер за крипто пазарен анализ, разработен от AX Capital. Използва се вътрешно и не се предлага за продажба или наемане.',
  author: { '@type': 'Organization', name: SITE_NAME, url: SITE.url },
  featureList: [
    'Анализ на крипто пазари',
    'Пазарни прогнози и търговски сигнали',
    'Историческа проверка на стратегиите',
    'Автоматизиран периодичен анализ',
  ],
};

export default function TerminalPage() {
  return (
    <>
      <JsonLd data={softwareSchema} />
      <TerminalClient />
    </>
  );
}
