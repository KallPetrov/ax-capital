'use client';

import { useEffect } from 'react';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <h1 className="font-heading text-3xl font-bold">Нещо се обърка</h1>
      <p className="mt-3 max-w-md text-sm text-muted-foreground">
        Възникна неочаквана грешка. Моля, опитайте отново.
      </p>
      <button
        onClick={reset}
        className="mt-6 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90"
      >
        Опитай отново
      </button>
    </div>
  );
}
