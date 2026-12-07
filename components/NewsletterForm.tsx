'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Mail, Send } from 'lucide-react';
import { useLang } from '@/lib/i18n';

export default function NewsletterForm() {
  const { lang } = useLang();
  const en = lang === 'en';
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (state === 'loading') return;
    setState('loading');
    setMessage('');
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, website }),
      });
      const data = await res.json();
      if (!res.ok) {
        setState('error');
        setMessage(data.error ?? 'Error.');
        return;
      }
      setState('done');
    } catch {
      setState('error');
      setMessage(en ? 'Something went wrong. Try again.' : 'Нещо се обърка. Опитайте отново.');
    }
  };

  return (
    <div id="newsletter" className="mb-8 scroll-mt-20 rounded-2xl border border-border/60 bg-card/50 p-6 sm:p-8">
      <div className="flex items-center gap-2">
        <Mail className="h-5 w-5 text-primary" />
        <h3 className="font-heading text-lg font-semibold">
          {en ? 'AX Capital Newsletter' : 'Бюлетин AX Capital'}
        </h3>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        {en
          ? 'Get notified about every new article and analysis — no spam, just content.'
          : 'Абонирайте се за известия при всяка нова статия и анализ — без спам, само съдържание.'}
      </p>

      {state === 'done' ? (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {en
            ? "You're subscribed! Check your inbox for a welcome email."
            : 'Абонирахте се успешно! Проверете пощата за имейл за потвърждение.'}
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={en ? 'Your email address' : 'Вашият имейл адрес'}
                className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <button
              type="submit"
              disabled={state === 'loading'}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {state === 'loading' ? '…' : en ? 'Subscribe' : 'Абонирай се'}
            </button>
          </div>
          {/* honeypot — hidden from humans */}
          <input
            type="text"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            className="hidden"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />
          {state === 'error' && <p className="mt-2 text-xs text-red-400">{message}</p>}
        </form>
      )}
    </div>
  );
}
