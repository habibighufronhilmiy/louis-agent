export default function AppLoading() {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className="space-y-8">
      <span className="sr-only">Memuat halaman...</span>

      <div className="max-w-2xl space-y-3">
        <div className="h-9 w-72 max-w-full animate-pulse rounded bg-line/70" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded bg-line/50" />
      </div>

      <div className="border-t border-line pt-5">
        <div className="mb-4 h-4 w-40 animate-pulse rounded bg-line/60" />
        <div className="space-y-0">
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="flex items-center justify-between gap-4 border-t border-line/70 py-4"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-4 w-2/3 animate-pulse rounded bg-line/70" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-line/50" />
              </div>
              <div className="h-4 w-20 shrink-0 animate-pulse rounded bg-line/60" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
