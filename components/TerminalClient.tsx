'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  CandlestickChart,
  Facebook,
  FlaskConical,
  LineChart,
  Lock,
  Timer,
} from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { SITE } from '@/lib/site';

const CAPABILITIES = [
  {
    icon: LineChart,
    title: { bg: 'Пазарни прогнози', en: 'Market forecasts' },
    desc: {
      bg: 'AX Terminal генерира прогнози за ценовото движение на следените от нас активи и ясен търговски сигнал за всяка от тях.',
      en: 'AX Terminal generates forecasts for the price movement of the assets we track, with a clear trading signal for each of them.',
    },
  },
  {
    icon: FlaskConical,
    title: { bg: 'Историческа проверка', en: 'Historical validation' },
    desc: {
      bg: 'Всяка стратегия минава през историческа проверка, преди да бъде използвана — без реални пари и без риск.',
      en: 'Every strategy goes through historical validation before being used — no real money, no risk.',
    },
  },
  {
    icon: Timer,
    title: { bg: 'Автоматичен анализ', en: 'Automated analysis' },
    desc: {
      bg: 'Софтуерът работи по график и поддържа анализа на пазара актуален без ръчна намеса.',
      en: 'The software runs on a schedule and keeps market analysis up to date without manual effort.',
    },
  },
];

export default function TerminalClient() {
  const { lang } = useLang();
  const bg_ = lang === 'bg';

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      {/* Hero */}
      <div className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary">
          <CandlestickChart className="h-3.5 w-3.5" />
          {bg_ ? 'Собствен продукт на AX Capital' : 'Built by AX Capital'}
        </span>
        <h1 className="mt-6 font-heading text-4xl font-bold tracking-tight sm:text-5xl">
          AX <span className="text-gradient">Terminal</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {bg_
            ? 'AX Terminal е специализиран софтуер за крипто пазарен анализ, разработен от екипа на AX Capital. Използва се изключително вътрешно — не се предлага за продажба, наемане или външен достъп.'
            : 'AX Terminal is specialized crypto market analysis software developed by the AX Capital team. It is used exclusively internally — it is not offered for sale, rental or external access.'}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            {bg_ ? 'Вижте нашите анализи' : 'See our analysis'}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href={SITE.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card/60 px-6 py-3 text-sm font-semibold transition-colors hover:bg-secondary"
          >
            <Facebook className="h-4 w-4" />
            Facebook
          </a>
        </div>
      </div>

      {/* Internal use notice */}
      <div className="mt-12 flex items-start gap-3 rounded-2xl border border-border/60 bg-card/50 p-5">
        <Lock className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <p className="text-sm leading-relaxed text-muted-foreground">
          {bg_
            ? 'AX Terminal е вътрешен инструмент на AX Capital. Той не е софтуер за продажба и не предоставя достъп до външни потребители. Резултатите от анализите, които публикуваме на сайта, са продукт на този инструмент и на работата на нашия екип.'
            : 'AX Terminal is an internal AX Capital tool. It is not software for sale and does not provide access to external users. The analysis results we publish on this site are a product of this tool and the work of our team.'}
        </p>
      </div>

      {/* Capabilities — high level only */}
      <div className="mt-14">
        <h2 className="text-center font-heading text-2xl font-bold sm:text-3xl">
          {bg_ ? 'С какво се занимава' : 'What it does'}
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {CAPABILITIES.map(({ icon: Icon, title, desc }) => (
            <div
              key={title.en}
              className="rounded-2xl border border-border/60 bg-card/50 p-5 transition-colors hover:border-primary/40"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 ring-1 ring-primary/40">
                <Icon className="h-5 w-5 text-primary" />
              </span>
              <h3 className="mt-4 font-heading text-base font-semibold">{bg_ ? title.bg : title.en}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{bg_ ? desc.bg : desc.en}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Inside look */}
      <div className="mt-14">
        <h2 className="text-center font-heading text-2xl font-bold sm:text-3xl">
          {bg_ ? 'Поглед отвътре' : 'A look inside'}
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <figure className="overflow-hidden rounded-2xl border border-border/60 bg-card/50">
            <Image
              src="/terminal/signals.png"
              alt="AX Terminal — Преглед и сигнали"
              width={1916}
              height={1026}
              className="h-auto w-full"
            />
            <figcaption className="border-t border-border/60 px-4 py-3 text-sm text-muted-foreground">
              {bg_
                ? 'Преглед и сигнали — всички следени активи на едно място'
                : 'Review & signals — all tracked assets in one place'}
            </figcaption>
          </figure>
          <figure className="overflow-hidden rounded-2xl border border-border/60 bg-card/50">
            <Image
              src="/terminal/analysis.png"
              alt="AX Terminal — Анализ на валута"
              width={1917}
              height={1027}
              className="h-auto w-full"
            />
            <figcaption className="border-t border-border/60 px-4 py-3 text-sm text-muted-foreground">
              {bg_
                ? 'Анализ на отделна валута — прогноза, сигнал и ключови нива'
                : 'Single-coin analysis — forecast, signal and key levels'}
            </figcaption>
          </figure>
          <figure className="overflow-hidden rounded-2xl border border-border/60 bg-card/50">
            <Image
              src="/terminal/sources.png"
              alt="AX Terminal — Източници на данни"
              width={1916}
              height={1026}
              className="h-auto w-full"
            />
            <figcaption className="border-t border-border/60 px-4 py-3 text-sm text-muted-foreground">
              {bg_
                ? 'Диагностика на източниците на данни и тяхната наличност'
                : 'Data-source diagnostics and availability status'}
            </figcaption>
          </figure>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="mt-14 rounded-3xl border border-border/60 bg-card/40 p-6 text-center sm:p-8">
        <h2 className="font-heading text-xl font-bold">
          {bg_ ? 'Важно да знаете' : 'Please note'}
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {bg_
            ? 'Цялото съдържание на AX Capital — включително анализите, генерирани с помощта на AX Terminal — е с информационна цел и не представлява инвестиционен, финансов или търговски съвет. Миналите резултати не гарантират бъдеща доходност. Винаги провеждайте собствено проучване и се консултирайте с лицензиран финансов съветник преди да вземате инвестиционни решения.'
            : 'All AX Capital content — including analysis generated with the help of AX Terminal — is for informational purposes only and does not constitute investment, financial or trading advice. Past results do not guarantee future returns. Always do your own research and consult a licensed financial advisor before making investment decisions.'}
        </p>
      </div>
    </div>
  );
}
