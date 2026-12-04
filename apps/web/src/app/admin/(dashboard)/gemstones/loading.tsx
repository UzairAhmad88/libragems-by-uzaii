export default function AdminGemstonesLoading() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-8 w-56 rounded-lg bg-beige" />
          <div className="h-4 w-80 rounded bg-beige/70" />
        </div>
        <div className="h-10 w-36 rounded-full bg-beige" />
      </div>

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-20 rounded-xl border border-border bg-white p-3.5" />
        ))}
      </div>

      <div className="h-16 rounded-xl border border-border bg-white" />

      <div className="rounded-xl border border-border bg-white p-6 space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-12 rounded-lg bg-ivory" />
        ))}
      </div>
    </div>
  );
}
