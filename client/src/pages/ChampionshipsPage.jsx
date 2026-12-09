import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, ArrowRight, Search } from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import SeoMeta from '../components/common/SeoMeta';
import { LoadingState, ErrorState, EmptyState } from '../components/common/StatusStates';
import Badge from '../components/common/Badge';
import { ChampionshipBeltGraphic } from '../components/graphics/ArenaGraphics';
import { formatDate } from '../utils/formatters';

export default function ChampionshipsPage() {
  const [championships, setChampionships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const fetchChampionships = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/championships', {
        params: {
          status: statusFilter !== 'all' ? statusFilter : undefined,
          search: search.trim() || undefined,
        },
      });
      setChampionships(res.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load championships.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    fetchChampionships();
  }, [fetchChampionships]);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
      <SeoMeta
        title="Championship Titles & Lineages"
        description="Explore original editorial championship belt artwork, title histories, previous champions, and complete reign records."
      />

      <div className="border-b border-zinc-800 pb-8">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-400">
          Original Editorial Championship Archive
        </p>
        <h1 className="mt-1 font-arena text-5xl tracking-wider text-white sm:text-6xl">
          CHAMPIONSHIPS &amp; REIGNS
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-400">
          Every championship is illustrated with original editorial belt artwork and backed by
          complete historical reigns and titleholder links.
        </p>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-arena-charcoal/80 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {['all', 'Active', 'Retired'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                statusFilter === s
                  ? 'bg-red-600 text-white shadow-crimson'
                  : 'border border-zinc-700 bg-arena-black text-zinc-300 hover:border-zinc-500'
              }`}
            >
              {s === 'all' ? 'All Titles' : s}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter championships..."
            className="w-full rounded-xl border border-zinc-700 bg-arena-black py-2 pl-9 pr-3 text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
          />
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
        </div>
      </div>

      {loading ? (
        <LoadingState label="Polishing championship gold..." rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchChampionships} />
      ) : championships.length === 0 ? (
        <EmptyState
          title="No Championships Found"
          message="No titles matched your filter criteria."
        />
      ) : (
        <div className="mt-8 space-y-8">
          {championships.map((c) => {
            const reigns = Array.isArray(c.reigns) ? c.reigns : [];
            return (
              <article
                key={c.id}
                className="rounded-3xl border border-zinc-800 bg-arena-charcoal/90 p-6 shadow-arena sm:p-8"
              >
                <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                  {/* Original Editorial Artwork */}
                  <div className="rounded-2xl border border-zinc-800 bg-arena-obsidian p-6 lg:col-span-4">
                    <ChampionshipBeltGraphic tier={c.belt_tier} slug={c.slug} className="h-36 w-full" />
                    <div className="mt-4 flex items-center justify-between text-xs">
                      <Badge variant={c.status === 'Active' ? 'gold' : 'retired'}>
                        {c.status}
                      </Badge>
                      <span className="font-bold text-amber-300">
                        Prestige {c.prestige_score}/100
                      </span>
                    </div>
                  </div>

                  {/* Championship Name & History */}
                  <div className="lg:col-span-8">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
                      {c.division} &bull; {c.established_year}
                      {c.retired_year ? `–${c.retired_year}` : '–Present'}
                    </p>
                    <Link to={`/championships/${c.slug}`}>
                      <h2 className="mt-1 font-arena text-4xl tracking-wider text-white hover:text-amber-300">
                        {c.name}
                      </h2>
                    </Link>

                    <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                      {c.championship_history || c.description}
                    </p>

                    {c.current_champion_slug && (
                      <div className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-xl border border-amber-600/40 bg-amber-950/30 px-4 py-2 text-xs">
                        <Trophy className="h-4 w-4 text-amber-400" />
                        <span className="text-zinc-300">Current Champion:</span>
                        <Link
                          to={`/superstars/${c.current_champion_slug}`}
                          className="font-bold text-amber-300 hover:underline"
                        >
                          {c.current_champion_name}
                        </Link>
                        <span className="text-zinc-400">({c.current_days_held} days)</span>
                      </div>
                    )}

                    {/* Previous Champions & Reigns Preview with Wrestler Profile Links */}
                    <div className="mt-5">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                        Championship Reigns &amp; Previous Champions ({c.total_reigns})
                      </p>
                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {reigns.slice(0, 4).map((r) => (
                          <div
                            key={r.id}
                            className="flex items-center justify-between rounded-xl border border-zinc-800 bg-arena-obsidian/90 px-3.5 py-2.5 text-xs"
                          >
                            <div className="min-w-0">
                              <Link
                                to={`/superstars/${r.superstar_slug}`}
                                className="truncate font-bold text-white hover:text-amber-300 hover:underline"
                              >
                                {r.superstar_name}
                              </Link>
                              <p className="text-[11px] text-zinc-500">
                                Reign #{r.reign_number} &bull; {formatDate(r.won_date)}
                              </p>
                            </div>
                            <span className="shrink-0 font-bold text-amber-400">
                              {r.days_held}d
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5">
                      <Link
                        to={`/championships/${c.slug}`}
                        className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-500"
                      >
                        Full Championship Lineage <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
