export default function BlogLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 h-9 w-48 animate-pulse rounded-lg bg-secondary/60" />
      <div className="mb-6 h-10 max-w-md animate-pulse rounded-lg bg-secondary/60" />
      <div className="mb-8 flex gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-8 w-24 animate-pulse rounded-full bg-secondary/60" />
        ))}
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-border/60 bg-card/50">
            <div className="aspect-video animate-pulse bg-secondary/40" />
            <div className="space-y-3 p-5">
              <div className="h-4 w-32 animate-pulse rounded bg-secondary/60" />
              <div className="h-5 w-full animate-pulse rounded bg-secondary/60" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-secondary/60" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
