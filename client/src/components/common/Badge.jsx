export default function Badge({ children, variant = 'default', className = '' }) {
  const styles = {
    default: 'border-zinc-700 bg-zinc-900/90 text-zinc-300',
    crimson: 'border-red-700/70 bg-red-950/70 text-red-300',
    gold: 'border-amber-600/70 bg-amber-950/50 text-amber-300',
    face: 'border-emerald-700/60 bg-emerald-950/50 text-emerald-300',
    heel: 'border-red-700/70 bg-red-950/70 text-red-300',
    tweener: 'border-amber-600/60 bg-amber-950/50 text-amber-300',
    retired: 'border-zinc-700 bg-zinc-800/70 text-zinc-400',
    male: 'border-sky-600/60 bg-sky-950/55 text-sky-300',
    female: 'border-pink-600/60 bg-pink-950/55 text-pink-300',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
        styles[variant] || styles.default
      } ${className}`}
    >
      {children}
    </span>
  );
}
