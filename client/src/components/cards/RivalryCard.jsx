import { Link } from 'react-router-dom';
import { Flame, ArrowRight, Calendar } from 'lucide-react';
import Badge from '../common/Badge';
import { SuperstarCardArt } from '../graphics/ArenaGraphics';

export default function RivalryCard({ rivalry }) {
  const participants = Array.isArray(rivalry.participants) ? rivalry.participants : [];
  const sideA = participants.find((p) => p.side === 'A') || participants[0];
  const sideB = participants.find((p) => p.side === 'B') || participants[1];

  return (
    <article className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-800 bg-arena-charcoal/90 p-6 transition duration-300 hover:-translate-y-1 hover:border-red-600/70 hover:shadow-crimson">
      <div>
        {/* Status & Intensity */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant={rivalry.status === 'Ongoing' ? 'crimson' : 'gold'}>
            {rivalry.status}
          </Badge>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400">
            <Flame className="h-3.5 w-3.5 text-red-500" />
            Heat {rivalry.intensity_rating}/10
          </span>
        </div>

        {/* Wrestler A & Wrestler B Photographs */}
        <div className="my-5 grid grid-cols-11 items-center gap-2 rounded-2xl border border-zinc-800/90 bg-arena-obsidian/90 p-3">
          <div className="col-span-5 flex flex-col items-center text-center">
            <div className="h-24 w-24 overflow-hidden rounded-xl border border-amber-500/40 bg-arena-black">
              <SuperstarCardArt
                name={sideA?.name || 'Wrestler A'}
                archetype={sideA?.archetype || 'brawler'}
                accentColor={sideA?.accent_color || '#D4AF37'}
                alignment={sideA?.alignment || 'Face'}
                imageUrl={sideA?.image_url}
                className="h-full w-full"
              />
            </div>
            <span className="mt-2 truncate w-full text-xs font-bold text-zinc-200">
              {sideA?.name || 'Wrestler A'}
            </span>
          </div>

          <div className="col-span-1 flex justify-center">
            <span className="font-arena text-2xl text-red-500">VS</span>
          </div>

          <div className="col-span-5 flex flex-col items-center text-center">
            <div className="h-24 w-24 overflow-hidden rounded-xl border border-red-600/40 bg-arena-black">
              <SuperstarCardArt
                name={sideB?.name || 'Wrestler B'}
                archetype={sideB?.archetype || 'powerhouse'}
                accentColor={sideB?.accent_color || '#DC2626'}
                alignment={sideB?.alignment || 'Heel'}
                imageUrl={sideB?.image_url}
                className="h-full w-full"
              />
            </div>
            <span className="mt-2 truncate w-full text-xs font-bold text-zinc-200">
              {sideB?.name || 'Wrestler B'}
            </span>
          </div>
        </div>

        {/* Start & End Years */}
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
          <Calendar className="h-3.5 w-3.5 text-red-500" />
          <span>
            {rivalry.start_year} – {rivalry.end_year || 'Present'}
          </span>
          {rivalry.era_name && (
            <>
              <span className="text-zinc-600">&bull;</span>
              <span className="text-zinc-400">{rivalry.era_name}</span>
            </>
          )}
        </div>

        {/* Rivalry Title */}
        <Link to={`/rivalries/${rivalry.slug}`}>
          <h3 className="mt-2 font-arena text-3xl tracking-wider text-white transition group-hover:text-red-400">
            {rivalry.title}
          </h3>
        </Link>

        {/* Short Introduction */}
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-zinc-400">
          {rivalry.summary}
        </p>
      </div>

      <div className="mt-5 pt-2">
        <Link
          to={`/rivalries/${rivalry.slug}`}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-500"
        >
          Explore Story <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
