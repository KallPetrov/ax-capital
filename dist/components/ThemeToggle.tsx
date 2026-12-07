'use client';

import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';

type Theme = 'dark' | 'light' | 'system';
const ORDER: Theme[] = ['dark', 'light', 'system'];

function apply(theme: Theme) {
  const light =
    theme === 'light' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: light)').matches);
  document.documentElement.classList.toggle('light', light);
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('dark');

  useEffect(() => {
    const saved = window.localStorage.getItem('ax-theme');
    const initial: Theme = saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
    setTheme(initial);
    apply(initial);
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = () => {
      if (window.localStorage.getItem('ax-theme') === 'system') apply('system');
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const cycle = () => {
    const next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length];
    setTheme(next);
    apply(next);
    window.localStorage.setItem('ax-theme', next);
  };

  const Icon = theme === 'light' ? Sun : theme === 'system' ? Monitor : Moon;

  return (
    <button
      onClick={cycle}
      aria-label={`Theme: ${theme}`}
      title={`Theme: ${theme}`}
      className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
