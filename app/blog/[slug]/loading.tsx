export default function PostLoading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="h-5 w-32 animate-pulse rounded bg-secondary/60" />
      <div className="mt-6 aspect-video animate-pulse rounded-2xl bg-secondary/40" />
      <div className="mt-8 flex gap-2">
        <div className="h-6 w-20 animate-pulse rounded-full bg-secondary/60" />
        <div className="h-6 w-24 animate-pulse rounded-full bg-secondary/60" />
      </div>
      <div className="mt-4 h-10 w-3/4 animate-pulse rounded-lg bg-secondary/60" />
      <div className="mt-3 h-4 w-1/3 animate-pulse rounded bg-secondary/60" />
      <div className="mt-8 space-y-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-4 animate-pulse rounded bg-secondary/50" style={{ width: `${85 - (i % 3) * 15}%` }} />
        ))}
      </div>
    </div>
  );
}
