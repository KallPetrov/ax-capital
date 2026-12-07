import Link from 'next/link';
import { ArrowLeft, BarChart3, Newspaper, TrendingUp } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/15 ring-1 ring-primary/40">
        <BarChart3 className="h-8 w-8 text-primary" />
      </span>
      <p className="mt-6 font-mono text-sm font-semibold uppercase tracking-widest text-primary">404</p>
      <h1 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">Страницата не е намерена</h1>
      <p className="mt-3 max-w-md text-sm text-muted-foreground">
        Страницата, която търсиш, не съществува или е преместена. Ето къде можеш да продължиш:
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          <ArrowLeft className="h-4 w-4" /> Начало
        </Link>
        <Link
          href="/markets"
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card/60 px-5 py-2.5 text-sm font-semibold hover:bg-secondary"
        >
          <TrendingUp className="h-4 w-4 text-primary" /> Пазари
        </Link>
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card/60 px-5 py-2.5 text-sm font-semibold hover:bg-secondary"
        >
          <Newspaper className="h-4 w-4 text-primary" /> Блог
        </Link>
      </div>
    </div>
  );
}
