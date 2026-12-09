import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Trophy, Calendar, Star } from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import SeoMeta from '../components/common/SeoMeta';
import { LoadingState, ErrorState } from '../components/common/StatusStates';
import Badge from '../components/common/Badge';
import { ChampionshipBeltGraphic } from '../components/graphics/ArenaGraphics';
import { formatDate } from '../utils/formatters';

export default function ChampionshipDetailsPage() {
  const { slug } = useParams();
  const [championship, setChampionship] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchChampionship = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/championships/${slug}`);
      setChampionship(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Championship record not found.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChampionship();
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        <LoadingState label="Loading championship lineage..." rows={3} />
      </div>
    );
  }

  if (error || !championship) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        <ErrorState message={error} onRetry={fetchChampionship} />
      </div>
    );
  }

  const currentReign = championship.reigns?.find((r) => r.is_current);
  const previousChampions = championship.reigns?.filter((r) => !r.is_current) || [];

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 sm:px-6 lg:px-8 xl:px-10">
      <SeoMeta
        title={championship.name}
        description={championship.description?.slice(0, 155)}
      />

      <Link
        to="/championships"
        className="mb-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Championships
      </Link>

      {/* Championship Showcase */}
      <div className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-zinc-800 bg-gradient-to-br from-amber-950/30 via-arena-charcoal to-arena-obsidian p-6 shadow-arena sm:p-10 lg:grid-cols-12">
        <div className="rounded-2xl border border-zinc-800 bg-arena-black/80 p-6 lg:col-span-5">
          <ChampionshipBeltGraphic tier={championship.belt_tier} slug={championship.slug} className="h-44 w-full" />
          <p className="mt-3 text-center text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">
            Original Editorial Belt Artwork
          </p>
        </div>

        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={championship.status === 'Active' ? 'gold' : 'retired'}>
              {championship.status}
            </Badge>
            <Badge>{championship.division}</Badge>
            <Badge variant="crimson">Prestige {championship.prestige_score}/100</Badge>
          </div>

          <h1 className="mt-4 font-arena text-4xl tracking-wider text-white sm:text-6xl">
            {championship.name}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-zinc-300">
            {championship.championship_history || championship.description}
          </p>
          {championship.legend_story && (
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              {championship.legend_story}
            </p>
          )}

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-zinc-800 bg-arena-black/70 p-3">
              <p className="text-[10px] uppercase tracking-widest text-zinc-500">Established</p>
              <p className="mt-1 font-semibold text-white">{championship.established_year}</p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-arena-black/70 p-3">
              <p className="text-[10px] uppercase tracking-widest text-zinc-500">Weight Class</p>
              <p className="mt-1 font-semibold text-white">{championship.weight_class}</p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-arena-black/70 p-3">
              <p className="text-[10px] uppercase tracking-widest text-zinc-500">Total Reigns</p>
              <p className="mt-1 font-semibold text-amber-400">
                {championship.reigns?.length || 0}
              </p>
            </div>
          </div>

          {currentReign && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-600/50 bg-amber-950/30 p-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                  Current Reigning Champion
                </p>
                <Link
                  to={`/superstars/${currentReign.superstar_slug}`}
                  className="font-arena text-2xl text-white hover:text-amber-300"
                >
                  {currentReign.superstar_name}
                </Link>
              </div>
              <div className="text-right text-xs text-zinc-300">
                <p>Won {formatDate(currentReign.won_date)}</p>
                <p className="font-bold text-amber-300">{currentReign.days_held} Days Held</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Previous Champions Highlights */}
      {previousChampions.length > 0 && (
        <section className="mt-10">
          <h2 className="font-arena text-3xl tracking-wider text-white">
            PREVIOUS CHAMPIONS
          </h2>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {Array.from(
              new Map(
                previousChampions.map((r) => [r.superstar_slug, r])
              ).values()
            ).map((r) => (
              <Link
                key={r.superstar_slug}
                to={`/superstars/${r.superstar_slug}`}
                className="rounded-xl border border-zinc-800 bg-arena-charcoal px-4 py-2 text-xs font-bold text-zinc-200 transition hover:border-amber-500 hover:text-amber-300"
              >
                {r.superstar_name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Complete Championship Reigns Table */}
      <section className="mt-12">
        <h2 className="flex items-center gap-2 font-arena text-3xl tracking-wider text-white">
          <Trophy className="h-6 w-6 text-amber-400" />
          CHAMPIONSHIP REIGNS ({championship.reigns?.length || 0})
        </h2>

        <div className="mt-4 overflow-x-auto rounded-2xl border border-zinc-800 bg-arena-charcoal/90">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-arena-obsidian text-[11px] uppercase tracking-widest text-zinc-400">
              <tr>
                <th className="px-5 py-3.5">Champion</th>
                <th className="px-5 py-3.5">Reign #</th>
                <th className="px-5 py-3.5">Won</th>
                <th className="px-5 py-3.5">Lost</th>
                <th className="px-5 py-3.5">Days</th>
                <th className="px-5 py-3.5">Event Won At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {(championship.reigns || []).map((r) => (
                <tr key={r.id} className="transition hover:bg-white/[0.02]">
                  <td className="px-5 py-4 font-semibold">
                    <Link
                      to={`/superstars/${r.superstar_slug}`}
                      className="text-white hover:text-amber-300 hover:underline"
                    >
                      {r.superstar_name}
                    </Link>
                    {r.is_current && (
                      <span className="ml-2 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                        Current
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-zinc-300">#{r.reign_number}</td>
                  <td className="px-5 py-4 text-zinc-300">{formatDate(r.won_date)}</td>
                  <td className="px-5 py-4 text-zinc-400">
                    {r.lost_date ? formatDate(r.lost_date) : 'Active Reign'}
                  </td>
                  <td className="px-5 py-4 font-bold text-amber-400">{r.days_held}</td>
                  <td className="px-5 py-4 text-zinc-400">{r.won_at_event_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Notable Title Matches */}
      {championship.titleMatches?.length > 0 && (
        <section className="mt-12">
          <h2 className="font-arena text-3xl tracking-wider text-white">
            NOTABLE TITLE DEFENSES
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {championship.titleMatches.map((m) => (
              <Link
                key={m.id}
                to={`/events/${m.event_slug}`}
                className="rounded-2xl border border-zinc-800 bg-arena-charcoal/80 p-5 transition hover:border-amber-500/60"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-amber-400">
                    <Calendar className="h-3.5 w-3.5" />
                    {m.event_name} &bull; {formatDate(m.event_date)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-white">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {Number(m.rating).toFixed(1)}
                  </span>
                </div>
                <h3 className="mt-2 font-arena text-xl text-white">
                  {m.match_type}: {m.stipulation}
                </h3>
                {m.winner_name && (
                  <p className="mt-1 text-xs text-emerald-400">Winner: {m.winner_name}</p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
