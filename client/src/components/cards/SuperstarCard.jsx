import { Link } from 'react-router-dom';
import { Award, ArrowRight, Trophy, Calendar } from 'lucide-react';
import { SuperstarCardArt } from '../graphics/ArenaGraphics';
import Badge from '../common/Badge';

export default function SuperstarCard({ superstar }) {
  const alignmentVariant =
    superstar.alignment === 'Face'
      ? 'face'
      : superstar.alignment === 'Heel'
        ? 'heel'
        : 'tweener';

  const championshipCount = Number(superstar.total_reigns || 0);
  const resolvedGender =
    superstar.gender || (superstar.division === "Women's" ? 'Female' : 'Male');

  return (
    <article className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-800/90 bg-arena-charcoal/90 transition duration-300 hover:-translate-y-1 hover:border-red-600/70 hover:shadow-crimson">
      <div>
        <Link to={`/superstars/${superstar.slug}`} className="relative block">
          <SuperstarCardArt
            name={superstar.name}
            archetype={superstar.archetype}
            accentColor={superstar.accent_color}
            alignment={superstar.alignment}
            imageUrl={superstar.image_url}
            className="h-56 w-full"
          />
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <Badge variant={resolvedGender === 'Female' ? 'female' : 'male'}>
              {resolvedGender === 'Female' ? 'Female' : 'Male'}
            </Badge>
            <Badge variant={alignmentVariant}>{superstar.alignment}</Badge>
            <Badge
              variant={
                superstar.status === 'Active'
                  ? 'face'
                  : superstar.status === 'Retired'
                    ? 'retired'
                    : 'gold'
              }
            >
              {superstar.status === 'Hall of Fame' && <Award className="h-3 w-3" />}
              {superstar.status}
            </Badge>
          </div>
          {superstar.active_titles_count > 0 && (
            <div className="absolute right-3 top-3">
              <Badge variant="gold">Current Champ</Badge>
            </div>
          )}
        </Link>

        <div className="p-5">
          {/* Nickname */}
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-red-400">
            {superstar.moniker || superstar.division}
          </p>

          {/* Ring Name */}
          <Link to={`/superstars/${superstar.slug}`}>
            <h3 className="mt-1 font-arena text-3xl tracking-wider text-white transition group-hover:text-amber-300">
              {superstar.name}
            </h3>
          </Link>

          {/* Full Name */}
          {superstar.full_name && (
            <p className="mt-0.5 text-xs font-medium text-zinc-400">
              Full Name: <span className="text-zinc-200">{superstar.full_name}</span>
            </p>
          )}

          {/* Debut Year & Number of Championships */}
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-arena-obsidian px-2.5 py-1 text-zinc-300">
              <Calendar className="h-3.5 w-3.5 text-red-400" />
              Debut: <strong className="text-white">{superstar.debut_year}</strong>
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-amber-700/40 bg-amber-950/30 px-2.5 py-1 text-amber-300">
              <Trophy className="h-3.5 w-3.5 text-amber-400" />
              <strong>{championshipCount}</strong>{' '}
              {championshipCount === 1 ? 'Championship' : 'Championships'}
            </span>
          </div>

          {/* Short Biography */}
          <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-zinc-400">
            {superstar.bio}
          </p>
        </div>
      </div>

      <div className="px-5 pb-5 pt-1">
        <Link
          to={`/superstars/${superstar.slug}`}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-arena-obsidian py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-red-600 hover:bg-red-600"
        >
          View Profile <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
