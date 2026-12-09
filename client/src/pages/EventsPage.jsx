import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, RotateCcw } from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import SeoMeta from '../components/common/SeoMeta';
import { LoadingState, ErrorState, EmptyState } from '../components/common/StatusStates';
import Pagination from '../components/common/Pagination';
import EventCard from '../components/cards/EventCard';

export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [eras, setEras] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');

  const era = searchParams.get('era') || 'all';
  const eventType = searchParams.get('event_type') || 'all';
  const page = Number(searchParams.get('page')) || 1;

  useEffect(() => {
    api
      .get('/eras')
      .then((res) => setEras(res.data.data || []))
      .catch(() => {});
  }, []);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/events', {
        params: {
          page,
          limit: 6,
          search: searchParams.get('search') || undefined,
          era: era !== 'all' ? era : undefined,
          event_type: eventType !== 'all' ? eventType : undefined,
        },
      });
      setEvents(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load events archive.'));
    } finally {
      setLoading(false);
    }
  }, [page, era, eventType, searchParams]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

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
        title="Historic Arena Events & Supershows"
        description="Explore sold-out Pay-Per-Views, Steel Cage Infernos, Ladder Wars, and civic center classics with full match cards."
      />

      <div className="border-b border-zinc-800 pb-8">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-400">
          Venue Logs &amp; Match Cards
        </p>
        <h1 className="mt-1 font-arena text-5xl tracking-wider text-white sm:text-6xl">
          ARENA EVENTS ARCHIVE
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-400">
          Inspect historical supershows, documented attendance figures, and complete match-by-match
          cards across four decades.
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
              placeholder="Search event, venue, city..."
              className="w-full rounded-xl border border-zinc-700 bg-arena-black py-2.5 pl-9 pr-3 text-sm text-white placeholder-zinc-500 focus:border-red-600 focus:outline-none"
            />
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-500" />
          </form>

          <div className="md:col-span-3">
            <select
              value={era}
              onChange={(e) => updateFilter('era', e.target.value)}
              aria-label="Filter events by era"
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
              value={eventType}
              onChange={(e) => updateFilter('event_type', e.target.value)}
              aria-label="Filter events by type"
              className="w-full rounded-xl border border-zinc-700 bg-arena-black px-3 py-2.5 text-sm text-zinc-200 focus:border-red-600 focus:outline-none"
            >
              <option value="all">All Event Formats</option>
              <option value="Pay-Per-View">Pay-Per-View</option>
              <option value="Arena Special">Arena Special</option>
              <option value="Tournament">Tournament</option>
              <option value="Weekly Showdown">Weekly Showdown</option>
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
        <LoadingState label="Loading arena event cards..." rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchEvents} />
      ) : events.length === 0 ? (
        <EmptyState
          title="No Events Found"
          message="No arena events matched your filters."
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
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {events.map((ev) => (
              <EventCard key={ev.id} event={ev} />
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
