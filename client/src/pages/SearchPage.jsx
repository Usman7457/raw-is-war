import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Users, Swords, Calendar, Trophy } from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import SeoMeta from '../components/common/SeoMeta';
import { LoadingState, ErrorState, EmptyState } from '../components/common/StatusStates';
import Badge from '../components/common/Badge';
import { formatDate } from '../utils/formatters';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const initialType = searchParams.get('type') || 'all';

  const [queryInput, setQueryInput] = useState(initialQ);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runSearch = useCallback(async (q, type) => {
    if (!q.trim()) {
      setResults(null);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/search', { params: { q: q.trim(), type } });
      setResults(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Search failed.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const q = searchParams.get('q') || '';
    const type = searchParams.get('type') || 'all';
    setQueryInput(q);
    runSearch(q, type);
  }, [searchParams, runSearch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (queryInput.trim()) next.set('q', queryInput.trim());
    else next.delete('q');
    setSearchParams(next);
  };

  const setType = (type) => {
    const next = new URLSearchParams(searchParams);
    next.set('type', type);
    setSearchParams(next);
  };

  const activeType = searchParams.get('type') || 'all';

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
      <SeoMeta
        title={initialQ ? `Search: ${initialQ}` : 'Search Archive'}
        description="Search across superstars, rivalries, arena events, and championship lineages in RAW IS WAR."
      />

      <div className="border-b border-zinc-800 pb-8">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-red-500">
          Global Database Index
        </p>
        <h1 className="mt-1 font-arena text-5xl tracking-wider text-white sm:text-6xl">
          SEARCH THE ARCHIVE
        </h1>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search superstars, steel cage, championships, arenas..."
              className="w-full rounded-xl border border-zinc-700 bg-arena-charcoal py-3.5 pl-11 pr-4 text-sm text-white placeholder-zinc-500 focus:border-red-600 focus:outline-none"
            />
            <Search className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-zinc-500" />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-red-600 px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-white shadow-crimson transition hover:bg-red-500"
          >
            Search
          </button>
        </form>

        <div className="mt-4 flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All Records' },
            { id: 'superstars', label: 'Superstars' },
            { id: 'rivalries', label: 'Rivalries' },
            { id: 'events', label: 'Events' },
            { id: 'championships', label: 'Championships' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setType(tab.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                activeType === tab.id
                  ? 'bg-amber-500 text-black'
                  : 'border border-zinc-800 bg-arena-charcoal text-zinc-300 hover:border-zinc-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {!initialQ ? (
        <EmptyState
          title="Enter a Search Term"
          message="Search for a superstar like 'Vance', a stipulation like 'Steel Cage', or an arena like 'Chicago'."
        />
      ) : loading ? (
        <LoadingState label="Scanning PostgreSQL archive..." rows={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => runSearch(initialQ, activeType)} />
      ) : results && results.totalResults === 0 ? (
        <EmptyState
          title={`No Matches for "${results.query}"`}
          message="Try searching a different superstar name, city, championship, or stipulation."
        />
      ) : results ? (
        <div className="mt-8 space-y-10">
          {results.superstars.length > 0 && (
            <section>
              <h2 className="flex items-center gap-2 font-arena text-3xl text-white">
                <Users className="h-5 w-5 text-red-500" />
                Superstars ({results.superstars.length})
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {results.superstars.map((s) => (
                  <Link
                    key={s.id}
                    to={`/superstars/${s.slug}`}
                    className="rounded-xl border border-zinc-800 bg-arena-charcoal/80 p-4 transition hover:border-red-600/70"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Badge variant={s.gender === 'Female' || s.division === "Women's" ? 'female' : 'male'}>
                          {s.gender === 'Female' || s.division === "Women's" ? 'Female' : 'Male'}
                        </Badge>
                        <Badge variant="crimson">{s.alignment}</Badge>
                      </div>
                      <span className="text-xs text-zinc-400">{s.division}</span>
                    </div>
                    <h3 className="mt-2 font-arena text-2xl text-white">{s.name}</h3>
                    <p className="text-xs text-amber-400">{s.moniker}</p>
                    <p className="mt-1 text-xs text-zinc-400">Finisher: {s.finisher}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.rivalries.length > 0 && (
            <section>
              <h2 className="flex items-center gap-2 font-arena text-3xl text-white">
                <Swords className="h-5 w-5 text-red-500" />
                Rivalries ({results.rivalries.length})
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {results.rivalries.map((r) => (
                  <Link
                    key={r.id}
                    to={`/rivalries/${r.slug}`}
                    className="rounded-xl border border-zinc-800 bg-arena-charcoal/80 p-4 transition hover:border-red-600/70"
                  >
                    <div className="flex items-center justify-between">
                      <Badge variant="gold">{r.status}</Badge>
                      <span className="text-xs text-amber-400">
                        Heat {r.intensity_rating}/10
                      </span>
                    </div>
                    <h3 className="mt-2 font-arena text-2xl text-white">{r.title}</h3>
                    <p className="text-xs text-zinc-400">{r.subtitle}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.events.length > 0 && (
            <section>
              <h2 className="flex items-center gap-2 font-arena text-3xl text-white">
                <Calendar className="h-5 w-5 text-amber-400" />
                Arena Events ({results.events.length})
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {results.events.map((ev) => (
                  <Link
                    key={ev.id}
                    to={`/events/${ev.slug}`}
                    className="rounded-xl border border-zinc-800 bg-arena-charcoal/80 p-4 transition hover:border-amber-500/70"
                  >
                    <Badge variant="crimson">{ev.event_type}</Badge>
                    <h3 className="mt-2 font-arena text-2xl text-white">{ev.name}</h3>
                    <p className="text-xs text-zinc-400">
                      {formatDate(ev.event_date)} &bull; {ev.venue}, {ev.city}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.championships.length > 0 && (
            <section>
              <h2 className="flex items-center gap-2 font-arena text-3xl text-white">
                <Trophy className="h-5 w-5 text-amber-400" />
                Championships ({results.championships.length})
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {results.championships.map((c) => (
                  <Link
                    key={c.id}
                    to={`/championships/${c.slug}`}
                    className="rounded-xl border border-zinc-800 bg-arena-charcoal/80 p-4 transition hover:border-amber-500/70"
                  >
                    <Badge variant={c.status === 'Active' ? 'gold' : 'retired'}>
                      {c.status}
                    </Badge>
                    <h3 className="mt-2 font-arena text-2xl text-white">{c.name}</h3>
                    <p className="text-xs text-zinc-400">
                      {c.division} &bull; Prestige {c.prestige_score}/100
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : null}
    </div>
  );
}
