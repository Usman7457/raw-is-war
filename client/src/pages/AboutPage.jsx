import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Sparkles, Star } from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import SeoMeta from '../components/common/SeoMeta';
import { LoadingState, ErrorState } from '../components/common/StatusStates';
import {
  WrestlingRingGraphic,
  SteelCageGraphic,
  LadderGraphic,
  FoldingChairGraphic,
  ChampionshipBeltGraphic,
  ArenaLightsGraphic,
  EntranceStageGraphic,
} from '../components/graphics/ArenaGraphics';
import { formatDate, formatNumber } from '../utils/formatters';

export default function AboutPage() {
  const [aboutData, setAboutData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAbout = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/about');
      setAboutData(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load archive editorial overview.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAbout();
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        <LoadingState label="Loading RAW IS WAR manifesto..." rows={3} />
      </div>
    );
  }

  if (error || !aboutData) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        <ErrorState message={error} onRetry={fetchAbout} />
      </div>
    );
  }

  const { stats, eras, classicMatches } = aboutData;

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
      <SeoMeta
        title="About RAW IS WAR"
        description="Learn about the RAW IS WAR archival mission, historical eras, and original copyright-free arena graphics."
      />

      {/* Editorial Mission */}
      <section className="rounded-3xl border border-zinc-800 bg-gradient-to-br from-red-950/40 via-arena-charcoal to-arena-obsidian p-8 shadow-arena sm:p-12">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-950/30 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
          <ShieldCheck className="h-4 w-4" />
          Independent Historical Archive
        </div>
        <h1 className="mt-4 font-arena text-5xl tracking-wider text-white sm:text-6xl">
          PRESERVING THE ART &amp; FURY OF THE SQUARED CIRCLE
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-zinc-300">
          <strong>RAW IS WAR (rawiswar.com)</strong> documents the athletes, championship
          lineages, arena venues, and multi-year rivalries that shaped modern professional
          wrestling. Every record is stored relationally in PostgreSQL and illustrated with
          original, copyright-safe vector graphics and Web Audio synthesized entrance ambience.
        </p>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-zinc-800 bg-arena-black/70 p-4">
            <p className="font-arena text-3xl text-white">{stats.superstars_count}</p>
            <p className="text-xs uppercase tracking-wider text-zinc-400">Superstars</p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-arena-black/70 p-4">
            <p className="font-arena text-3xl text-red-400">{stats.rivalries_count}</p>
            <p className="text-xs uppercase tracking-wider text-zinc-400">Rivalries</p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-arena-black/70 p-4">
            <p className="font-arena text-3xl text-amber-400">{stats.reigns_count}</p>
            <p className="text-xs uppercase tracking-wider text-zinc-400">Title Reigns</p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-arena-black/70 p-4">
            <p className="font-arena text-3xl text-white">
              {formatNumber(stats.total_attendance)}
            </p>
            <p className="text-xs uppercase tracking-wider text-zinc-400">Fans Witnessed</p>
          </div>
        </div>
      </section>

      {/* Historical Eras Breakdown */}
      <section className="mt-14">
        <h2 className="font-arena text-4xl tracking-wider text-white">ARCHIVED ERAS</h2>
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          {eras.map((era) => (
            <div
              key={era.id}
              className="rounded-2xl border border-zinc-800 bg-arena-charcoal/80 p-6"
            >
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
                {era.years_label}
              </p>
              <h3 className="mt-1 font-arena text-3xl text-white">{era.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{era.description}</p>
              <div className="mt-4 flex gap-4 text-xs text-zinc-300">
                <span>{era.superstar_count} Superstars</span>
                <span>&bull;</span>
                <span>{era.rivalry_count} Rivalries</span>
                <span>&bull;</span>
                <span>{era.event_count} Events</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Highest Rated Classics */}
      <section className="mt-14">
        <h2 className="font-arena text-4xl tracking-wider text-white">
          HIGHEST-RATED ARCHIVE MATCHES
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
          {classicMatches.map((m) => (
            <Link
              key={m.id}
              to={`/events/${m.event_slug}`}
              className="rounded-2xl border border-zinc-800 bg-arena-charcoal/80 p-5 transition hover:border-amber-500/60"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-red-400">{m.event_name}</span>
                <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {Number(m.rating).toFixed(1)}
                </span>
              </div>
              <h3 className="mt-2 font-arena text-2xl text-white">{m.match_type}</h3>
              <p className="mt-1 text-xs text-zinc-400">{m.stipulation}</p>
              <p className="mt-3 text-xs text-zinc-500">
                {formatDate(m.event_date)} &bull; {m.duration_minutes} mins
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Original Arena Visual Arsenal Showcase */}
      <section className="mt-14">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-amber-400" />
          <h2 className="font-arena text-4xl tracking-wider text-white">
            ORIGINAL ARENA VISUAL SYSTEM
          </h2>
        </div>
        <p className="mt-2 text-sm text-zinc-400">
          Every graphic on rawiswar.com is custom-crafted in-house—zero third-party promotion
          logos or trademarked photography.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-zinc-800 bg-arena-obsidian p-5 text-center">
            <WrestlingRingGraphic className="h-40 w-full" />
            <p className="mt-2 font-arena text-xl text-white">Squared Circle Ring</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-arena-obsidian p-5 text-center">
            <SteelCageGraphic className="h-40 w-full" />
            <p className="mt-2 font-arena text-xl text-white">Forged Steel Cage</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-arena-obsidian p-5 text-center">
            <EntranceStageGraphic className="h-40 w-full" />
            <p className="mt-2 font-arena text-xl text-white">Pyro Entrance Stage</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-arena-obsidian p-5 text-center">
            <ArenaLightsGraphic className="h-36 w-full" />
            <p className="mt-2 font-arena text-xl text-white">Overhead Arena Rig</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-arena-obsidian p-5 text-center">
            <ChampionshipBeltGraphic tier="world" className="h-36 w-full" />
            <p className="mt-2 font-arena text-xl text-white">Championship Belt</p>
          </div>
          <div className="flex items-center justify-around rounded-2xl border border-zinc-800 bg-arena-obsidian p-5 text-center">
            <div>
              <LadderGraphic className="mx-auto h-32 w-24" />
              <p className="mt-2 font-arena text-xl text-white">Steel Ladder</p>
            </div>
            <div>
              <FoldingChairGraphic className="mx-auto h-32 w-24" />
              <p className="mt-2 font-arena text-xl text-white">Folding Chair</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
