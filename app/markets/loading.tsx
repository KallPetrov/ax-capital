export default function MarketsLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-6 h-9 w-40 animate-pulse rounded-lg bg-secondary/60" />
      <div className="mb-8 h-10 max-w-md animate-pulse rounded-lg bg-secondary/60" />
      <div className="overflow-hidden rounded-2xl border border-border/60 bg-card/50">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-border/40 px-4 py-4 last:border-0">
            <div className="h-4 w-6 animate-pulse rounded bg-secondary/60" />
            <div className="h-7 w-7 animate-pulse rounded-full bg-secondary/60" />
            <div className="h-4 w-32 animate-pulse rounded bg-secondary/60" />
            <div className="ml-auto h-4 w-20 animate-pulse rounded bg-secondary/60" />
          </div>
        ))}
      </div>
    </div>
  );
}
