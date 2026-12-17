export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="py-10">
      <p className="font-mono text-[12px] uppercase tracking-wide text-muted">Memuat</p>
      <div className="mt-4 space-y-3" aria-hidden>
        <div className="h-7 w-2/3 rounded bg-line/50" />
        <div className="h-4 w-1/2 rounded bg-line/40" />
        <div className="h-16 w-full rounded bg-line/30" />
      </div>
      <span className="sr-only">Memuat halaman...</span>
    </div>
  );
}
