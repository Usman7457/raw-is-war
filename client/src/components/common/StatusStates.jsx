import { AlertTriangle, RefreshCw, SearchX } from 'lucide-react';

export function LoadingState({ label = 'Loading archive records...', rows = 3 }) {
  return (
    <div className="space-y-6 py-8" role="status" aria-live="polite">
      <div className="flex items-center justify-center gap-3 text-sm uppercase tracking-[0.2em] text-zinc-400">
        <span className="h-3 w-3 animate-ping rounded-full bg-red-600" />
        <span>{label}</span>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="h-64 animate-pulse rounded-xl border border-zinc-800/80 bg-arena-charcoal/70 p-6"
          >
            <div className="h-32 rounded-lg bg-zinc-900" />
            <div className="mt-4 h-5 w-2/3 rounded bg-zinc-800" />
            <div className="mt-2 h-4 w-1/2 rounded bg-zinc-900" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ErrorState({
  title = 'Arena Transmission Interrupted',
  message = 'Unable to load records from the archive server.',
  onRetry,
}) {
  return (
    <div className="mx-auto my-12 max-w-xl rounded-2xl border border-red-900/60 bg-arena-charcoal/90 p-8 text-center shadow-crimson">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-red-700/60 bg-red-950/60 text-red-500">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h2 className="font-arena text-3xl tracking-wider text-white">{title}</h2>
      <p className="mt-2 text-sm text-zinc-400">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500"
        >
          <RefreshCw className="h-4 w-4" />
          Retry Connection
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title = 'No Records Found',
  message = 'Try adjusting your search keywords or era filters.',
  action,
}) {
  return (
    <div className="my-10 rounded-2xl border border-zinc-800 bg-arena-obsidian/80 p-10 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-amber-400">
        <SearchX className="h-7 w-7" />
      </div>
      <h3 className="font-arena text-3xl tracking-wider text-white">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">{message}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
