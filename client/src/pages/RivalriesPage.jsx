import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, RotateCcw } from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import SeoMeta from '../components/common/SeoMeta';
import { LoadingState, ErrorState, EmptyState } from '../components/common/StatusStates';
import Pagination from '../components/common/Pagination';
import RivalryCard from '../components/cards/RivalryCard';

export default function RivalriesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [rivalries, setRivalries] = useState([]);
  const [eras, setEras] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');

  const era = searchParams.get('era') || 'all';
  const status = searchParams.get('status') || 'all';
  const page = Number(searchParams.get('page')) || 1;

  useEffect(() => {
    api
      .get('/eras')
      .then((res) => setEras(res.data.data || []))
      .catch(() => {});
  }, []);

  const fetchRivalries = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/rivalries', {
        params: {
          page,
          limit: 6,
          search: searchParams.get('search') || undefined,
          era: era !== 'all' ? era : undefined,
          status: status !== 'all' ? status : undefined,
        },
      });
      setRivalries(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load rivalries archive.'));
    } finally {
      setLoading(false);
    }
  }, [page, era, status, searchParams]);

  useEffect(() => {
    fetchRivalries();
  }, [fetchRivalries]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    next.set('page', '1');
    setSearchParams(next);
  };

  const handleReset = () => {
    setSearchInput('');
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
      <SeoMeta
        title="Iconic Wrestling Rivalries"
        description="Relive wrestling's fiercest feuds with Tale of the Tape comparisons, chapter timelines, and steel cage showdowns."
      />

      <div className="border-b border-zinc-800 pb-8">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-red-500">
          Blood Feuds &amp; Championship Wars
        </p>
        <h1 className="mt-1 font-arena text-5xl tracking-wider text-white sm:text-6xl">
          RIVALRIES CHRONICLE
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-400">
          Every defining clash of ideologies, betrayals inside steel cages, and multi-year
          championship wars preserved chronologically.
        </p>
      </div>

      <div className="mt-6 rounded-2xl border border-zinc-800 bg-arena-charcoal/80 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateFilter('search', searchInput.trim());
            }}
            className="relative md:col-span-5"
          >
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search rivalries, feuds, keywords..."
              className="w-full rounded-xl border border-zinc-700 bg-arena-black py-2.5 pl-9 pr-3 text-sm text-white placeholder-zinc-500 focus:border-red-600 focus:outline-none"
            />
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-500" />
          </form>

          <div className="md:col-span-3">
            <select
              value={era}
              onChange={(e) => updateFilter('era', e.target.value)}
              aria-label="Filter rivalries by era"
              className="w-full rounded-xl border border-zinc-700 bg-arena-black px-3 py-2.5 text-sm text-zinc-200 focus:border-red-600 focus:outline-none"
            >
              <option value="all">All Eras</option>
              {eras.map((e) => (
                <option key={e.id} value={e.slug}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={status}
              onChange={(e) => updateFilter('status', e.target.value)}
              aria-label="Filter rivalries by status"
              className="w-full rounded-xl border border-zinc-700 bg-arena-black px-3 py-2.5 text-sm text-zinc-200 focus:border-red-600 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="Classic">Classic</option>
              <option value="Ongoing">Ongoing</option>
              <option value="Resolved">Resolved</option>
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

      {loading ? (
        <LoadingState label="Unsealing rivalry chronicles..." rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchRivalries} />
      ) : rivalries.length === 0 ? (
        <EmptyState
          title="No Rivalries Found"
          message="No archived rivalries matched your current filters."
          action={
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {rivalries.map((r) => (
              <RivalryCard key={r.id} rivalry={r} />
            ))}
          </div>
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
