import { Link } from 'react-router-dom';
import { Plus, Edit3, Trash2, ExternalLink, Shield } from 'lucide-react';
import Badge from '../../common/Badge';

const DIVISION_STYLES = {
  Male: {
    border: 'border-sky-800/60',
    headerBg: 'bg-sky-950/35 border-b border-sky-900/50',
    accentText: 'text-sky-300',
    badgeVariant: 'male',
    buttonBg: 'bg-sky-600 hover:bg-sky-500 text-white',
    title: 'MALE SUPERSTARS DIVISION',
    addLabel: 'Add Male Superstar',
  },
  Female: {
    border: 'border-pink-800/60',
    headerBg: 'bg-pink-950/35 border-b border-pink-900/50',
    accentText: 'text-pink-300',
    badgeVariant: 'female',
    buttonBg: 'bg-pink-600 hover:bg-pink-500 text-white',
    title: 'FEMALE SUPERSTARS DIVISION',
    addLabel: 'Add Female Superstar',
  },
};

export default function SuperstarDivisionTable({
  division = 'Male',
  superstars = [],
  onAdd,
  onEdit,
  onDelete,
}) {
  const theme = DIVISION_STYLES[division] || DIVISION_STYLES.Male;

  return (
    <section
      aria-label={theme.title}
      className={`overflow-hidden rounded-2xl border ${theme.border} bg-arena-charcoal/85 shadow-arena`}
    >
      <div className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${theme.headerBg}`}>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-black/40">
            <Shield className={`h-4 w-4 ${theme.accentText}`} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-arena text-2xl tracking-wider text-white">{theme.title}</h3>
              <Badge variant={theme.badgeVariant}>{superstars.length}</Badge>
            </div>
            <p className="text-[11px] uppercase tracking-widest text-zinc-400">
              Folder: /images/wrestlers/{division.toLowerCase()}/ &bull; /audio/{division.toLowerCase()}/
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onAdd(division)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${theme.buttonBg}`}
        >
          <Plus className="h-4 w-4" /> {theme.addLabel}
        </button>
      </div>

      {superstars.length === 0 ? (
        <div className="px-6 py-10 text-center text-sm text-zinc-400">
          No {division.toLowerCase()} superstars match the current search filter.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-arena-obsidian text-[11px] uppercase tracking-widest text-zinc-400">
              <tr>
                <th className="px-4 py-3">Superstar</th>
                <th className="px-4 py-3">Status &amp; Verification</th>
                <th className="px-4 py-3">Featured</th>
                <th className="px-4 py-3">Titles</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {superstars.map((s) => (
                <tr key={s.id} className="transition hover:bg-black/20">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {s.image_url ? (
                        <img
                          src={s.image_url}
                          alt={s.name}
                          loading="lazy"
                          className="h-11 w-11 shrink-0 rounded-xl border border-zinc-700 object-cover bg-arena-obsidian"
                        />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-arena-obsidian text-xs font-bold text-zinc-500">
                          {s.name?.slice(0, 2)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <Link
                          to={`/superstars/${s.slug}`}
                          className="inline-flex items-center gap-1 font-semibold text-white hover:text-amber-300"
                        >
                          {s.name} <ExternalLink className="h-3 w-3 text-zinc-500" />
                        </Link>
                        <p className="truncate text-xs text-zinc-500">
                          {s.full_name} &bull; {s.finisher}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      <Badge variant={theme.badgeVariant}>{s.gender || division}</Badge>
                      <Badge variant={s.status === 'Active' ? 'face' : 'gold'}>{s.status}</Badge>
                      {s.verification_status === 'pending_verification' && (
                        <Badge variant="retired">Pending</Badge>
                      )}
                      {s.is_published === false && <Badge variant="crimson">Hidden</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {s.featured ? <span className="font-bold text-amber-300">Yes</span> : 'No'}
                  </td>
                  <td className="px-4 py-3 font-semibold text-amber-400">{s.total_reigns}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        aria-label={`Edit ${s.name}`}
                        onClick={() => onEdit(s)}
                        className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:border-amber-400 hover:text-amber-300"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${s.name}`}
                        onClick={() => onDelete(`/superstars/${s.id}`, s.name)}
                        className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:border-red-500 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
