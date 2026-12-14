import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Filter, RotateCcw, Trophy, Star, ArrowRight } from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import SeoMeta from '../components/common/SeoMeta';
import { LoadingState, ErrorState, EmptyState } from '../components/common/StatusStates';
import Pagination from '../components/common/Pagination';
import Badge from '../components/common/Badge';
import SuperstarCard from '../components/cards/SuperstarCard';
import { SuperstarCardArt } from '../components/graphics/ArenaGraphics';

export default function SuperstarsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [superstars, setSuperstars] = useState([]);
  const [featuredWrestlers, setFeaturedWrestlers] = useState([]);
  const [eras, setEras] = useState([]);
  const [divisionCounts, setDivisionCounts] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const gender = searchParams.get('gender') || 'all';
  const era = searchParams.get('era') || 'all';
  const achievements = searchParams.get('achievements') || 'all';
  const status = searchParams.get('status') || 'all';
  const page = Number(searchParams.get('page')) || 1;

  useEffect(() => {
    api
      .get('/eras')
      .then((res) => setEras(res.data.data || []))
      .catch(() => {});

    api
      .get('/superstars', { params: { featured: 'true', limit: 4 } })
      .then((res) => setFeaturedWrestlers(res.data.data || []))
      .catch(() => setFeaturedWrestlers([]))
      .finally(() => setFeaturedLoading(false));
  }, []);

  const fetchSuperstars = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/superstars', {
        params: {
          page,
          limit: 12,
          search: searchParams.get('search') || undefined,
          gender: gender !== 'all' ? gender : undefined,
          era: era !== 'all' ? era : undefined,
          achievements: achievements !== 'all' ? achievements : undefined,
          status: status !== 'all' ? status : undefined,
        },
      });
      setSuperstars(res.data.data || []);
      setDivisionCounts(res.data.counts || null);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load superstars roster.'));
    } finally {
      setLoading(false);
    }
  }, [page, gender, era, achievements, status, searchParams]);

  useEffect(() => {
    fetchSuperstars();
  }, [fetchSuperstars]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateFilter('search', searchInput.trim());
  };

  const handleReset = () => {
    setSearchInput('');
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
      <SeoMeta
        title="Superstars Roster Archive"
        description="Browse wrestling legends, Hall of Famers, and active superstars with full names, debut years, championship counts, and career profiles."
      />

      {/* Page Header */}
      <div className="border-b border-zinc-800 pb-8">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-red-500">
          PostgreSQL Competitor Directory
        </p>
        <h1 className="mt-1 font-arena text-5xl tracking-wider text-white sm:text-6xl">
          SUPERSTARS ARCHIVE
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-400">
          Explore every wrestler in the RAW IS WAR database. Filter by wrestling era,
          championship achievements, or active and retired career status.
        </p>
      </div>

      {/* Featured Wrestler Section */}
      {!featuredLoading && featuredWrestlers.length > 0 && (
        <section className="mt-8 rounded-3xl border border-zinc-800/90 bg-gradient-to-br from-red-950/35 via-arena-charcoal/90 to-arena-obsidian p-6 shadow-arena">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
              <h2 className="font-arena text-3xl tracking-wider text-white">
                FEATURED WRESTLERS
              </h2>
            </div>
            <Badge variant="gold">Main Event Spotlight</Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featuredWrestlers.map((w) => (
              <Link
                key={w.id}
                to={`/superstars/${w.slug}`}
                className="group flex items-center gap-3.5 rounded-2xl border border-zinc-800 bg-arena-black/75 p-3.5 transition hover:border-amber-500/60"
              >
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-zinc-700">
                  <SuperstarCardArt
                    name={w.name}
                    archetype={w.archetype}
                    accentColor={w.accent_color}
                    alignment={w.alignment}
                    imageUrl={w.image_url}
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[10px] font-bold uppercase tracking-widest text-red-400">
                    {w.moniker}
                  </p>
                  <h3 className="truncate font-arena text-xl text-white group-hover:text-amber-300">
                    {w.name}
                  </h3>
                  <p className="flex items-center gap-2 text-[11px] text-zinc-400">
                    <span>Debut {w.debut_year}</span>
                    <span>&bull;</span>
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Trophy className="h-3 w-3" /> {w.total_reigns || 0}
                    </span>
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:text-amber-300" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Search & Multi-Filter Toolbar */}
      <div className="mt-8 rounded-2xl border border-zinc-800 bg-arena-charcoal/80 p-4">
        {/* Male / Female Roster Division Tabs */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by superstar gender division">
            {[
              {
                value: 'all',
                label: 'All Superstars (Mixed)',
                count: divisionCounts?.all,
              },
              {
                value: 'Male',
                label: 'Male Superstars',
                count: divisionCounts?.male,
              },
              {
                value: 'Female',
                label: 'Female Superstars',
                count: divisionCounts?.female,
              },
            ].map((tab) => {
              const active = gender.toLowerCase() === tab.value.toLowerCase();
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => updateFilter('gender', tab.value)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                    active
                      ? tab.value === 'Female'
                        ? 'border-pink-500/80 bg-pink-600/25 text-pink-200'
                        : tab.value === 'Male'
                          ? 'border-sky-500/80 bg-sky-600/25 text-sky-200'
                          : 'border-red-600 bg-red-600 text-white shadow-crimson'
                      : 'border-zinc-700 bg-arena-black text-zinc-400 hover:border-zinc-500 hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span className="rounded-full bg-black/35 px-2 py-0.5 text-[10px]">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {pagination && (
            <p className="text-xs font-semibold text-zinc-400">
              Showing <span className="text-white">{superstars.length}</span> of{' '}
              <span className="text-amber-300">{pagination.total}</span> Superstars
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <form onSubmit={handleSearchSubmit} className="relative flex gap-2 md:col-span-4">
            <div className="relative flex-1">
              <input
                type="search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (e.target.value === '') updateFilter('search', '');
                }}
                placeholder="Search ring or full name..."
                aria-label="Search wrestlers by name"
                className="w-full rounded-xl border border-zinc-700 bg-arena-black py-2.5 pl-9 pr-3 text-sm text-white placeholder-zinc-500 focus:border-red-600 focus:outline-none"
              />
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-500" />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-red-600 px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-500"
            >
              Go
            </button>
          </form>

          {/* Filter by Wrestling Era */}
          <div className="md:col-span-3">
            <select
              value={era}
              onChange={(e) => updateFilter('era', e.target.value)}
              aria-label="Filter by wrestling era"
              className="w-full rounded-xl border border-zinc-700 bg-arena-black px-3 py-2.5 text-sm text-zinc-200 focus:border-red-600 focus:outline-none"
            >
              <option value="all">All Wrestling Eras</option>
              {eras.map((e) => (
                <option key={e.id} value={e.slug}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>

          {/* Filter by Championship Achievements */}
          <div className="md:col-span-2">
            <select
              value={achievements}
              onChange={(e) => updateFilter('achievements', e.target.value)}
              aria-label="Filter by championship achievements"
              className="w-full rounded-xl border border-zinc-700 bg-arena-black px-3 py-2.5 text-sm text-zinc-200 focus:border-red-600 focus:outline-none"
            >
              <option value="all">All Championships</option>
              <option value="world-champion">World Champions</option>
              <option value="multi-champion">Multi-Time Champs (2+)</option>
              <option value="champion">Any Title Reign (1+)</option>
              <option value="current-champion">Current Champions</option>
              <option value="challenger">No Title Reigns</option>
            </select>
          </div>

          {/* Filter by Active / Retired Status */}
          <div className="md:col-span-2">
            <select
              value={status}
              onChange={(e) => updateFilter('status', e.target.value)}
              aria-label="Filter by active or retired status"
              className="w-full rounded-xl border border-zinc-700 bg-arena-black px-3 py-2.5 text-sm text-zinc-200 focus:border-red-600 focus:outline-none"
            >
              <option value="all">Active &amp; Retired (All)</option>
              <option value="Active">Active</option>
              <option value="Retired">Retired</option>
              <option value="Hall of Fame">Hall of Fame</option>
              <option value="Legend">Legend</option>
              <option value="retired_all">All Retired &amp; Legends</option>
            </select>
          </div>

          <div className="md:col-span-1">
            <button
              type="button"
              onClick={handleReset}
              title="Reset Filters"
              className="flex h-full w-full items-center justify-center rounded-xl border border-zinc-700 bg-arena-black py-2.5 text-zinc-300 transition hover:border-red-600 hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <LoadingState label="Retrieving wrestler records from PostgreSQL..." rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchSuperstars} />
      ) : superstars.length === 0 ? (
        <EmptyState
          title="No Superstars Match Your Filters"
          message="No wrestlers matched your name query, era, championship achievement, or status filter."
          action={
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white"
            >
              <Filter className="h-3.5 w-3.5" /> Reset All Filters
            </button>
          }
        />
      ) : (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {superstars.map((s) => (
              <SuperstarCard key={s.id} superstar={s} />
            ))}
          </motion.div>

          <Pagination
            pagination={pagination}
            onPageChange={(nextPage) => {
              const next = new URLSearchParams(searchParams);
              next.set('page', String(nextPage));
              setSearchParams(next);
            }}
          />
        </>
      )}
    </div>
  );
}
