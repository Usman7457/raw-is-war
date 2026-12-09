import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  MapPin,
  Users,
  Trophy,
  Star,
  Clock,
  Swords,
  Landmark,
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import SeoMeta from '../components/common/SeoMeta';
import { LoadingState, ErrorState, EmptyState } from '../components/common/StatusStates';
import Badge from '../components/common/Badge';
import EntranceMusicPlayer from '../components/common/EntranceMusicPlayer';
import { SteelCageGraphic, WrestlingRingGraphic } from '../components/graphics/ArenaGraphics';
import { formatDate, formatNumber } from '../utils/formatters';

function getEventTheme(event) {
  if (!event) return null;
  const posterTheme = String(event.poster_theme || '').toLowerCase();
  if (posterTheme === 'gold') {
    return {
      title: `${event.name} — Championship Gold Broadcast Theme`,
      audioUrl: '/audio/sovereign-anthem.wav',
    };
  }
  if (posterTheme === 'dark') {
    return {
      title: `${event.name} — Dark Arena Broadcast Theme`,
      audioUrl: '/audio/dark-gong-march.wav',
    };
  }
  if (posterTheme === 'crimson') {
    return {
      title: `${event.name} — Crimson Warfare Broadcast Theme`,
      audioUrl: '/audio/iron-ignition.wav',
    };
  }
  return {
    title: `${event.name} — Arena Showdown Broadcast Theme`,
    audioUrl: '/audio/showstopper-groove.wav',
  };
}

export default function EventDetailsPage() {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchEvent = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/events/${slug}`);
      setEvent(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Event record not found.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvent();
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        <LoadingState label="Loading event match card..." rows={3} />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        <ErrorState message={error} onRetry={fetchEvent} />
      </div>
    );
  }

  const hasCageMatch = event.matches?.some((m) =>
    m.match_type.toLowerCase().includes('cage')
  );
  const eventTheme = getEventTheme(event);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 sm:px-6 lg:px-8 xl:px-10">
      <SeoMeta
        title={event.name}
        description={event.summary?.slice(0, 155)}
        canonicalPath={`/events/${event.slug}`}
        ogImage={event.poster_url || '/images/events/grand-spectacle-17.svg'}
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'SportsEvent',
          name: event.name,
          startDate: event.event_date,
          location: {
            '@type': 'Place',
            name: event.venue,
            address: `${event.city}${event.country ? `, ${event.country}` : ''}`,
          },
          description: event.summary,
          url: `https://rawiswar.com/events/${event.slug}`,
        }}
      />

      <Link
        to="/events"
        className="mb-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Events
      </Link>

      {/* EVENT OVERVIEW HEADER */}
      <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-arena-charcoal/95 shadow-arena">
        <div className="relative h-56 w-full bg-arena-obsidian sm:h-72">
          <img
            src={event.poster_url || '/images/events/grand-spectacle-17.svg'}
            alt={event.name}
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-arena-charcoal via-black/45 to-transparent" />
          <div className="absolute bottom-5 left-6 flex flex-wrap gap-2">
            <Badge variant="crimson">{event.event_type}</Badge>
            {event.era_name && <Badge variant="gold">{event.era_name}</Badge>}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 p-6 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <h1 className="font-arena text-4xl tracking-wider text-white sm:text-6xl">
              {event.name}
            </h1>
            {event.tagline && (
              <p className="mt-1 text-sm font-bold uppercase tracking-[0.2em] text-amber-400">
                {event.tagline}
              </p>
            )}
            <p className="mt-4 text-base leading-relaxed text-zinc-300">{event.summary}</p>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-zinc-800 bg-arena-black/70 p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-zinc-400">
                  <Calendar className="h-3.5 w-3.5 text-red-500" /> Event Date
                </p>
                <p className="mt-1 font-semibold text-white">{formatDate(event.event_date)}</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-arena-black/70 p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-zinc-400">
                  <MapPin className="h-3.5 w-3.5 text-amber-400" /> Location
                </p>
                <p className="mt-1 font-semibold text-white">
                  {event.venue}, {event.city}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-arena-black/70 p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-zinc-400">
                  <Users className="h-3.5 w-3.5 text-emerald-400" /> Attendance
                </p>
                <p className="mt-1 font-semibold text-white">
                  {formatNumber(event.attendance)} Fans
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center rounded-2xl border border-zinc-800/80 bg-arena-black/70 p-4 lg:col-span-4">
            {hasCageMatch ? (
              <SteelCageGraphic className="h-48 w-full" />
            ) : (
              <WrestlingRingGraphic className="h-48 w-full" />
            )}
          </div>
        </div>
      </div>

      {/* EVENT DEFINED THEME PLAYER */}
      {eventTheme && (
        <div className="mt-8">
          <EntranceMusicPlayer
            title={eventTheme.title}
            audioUrl={eventTheme.audioUrl}
            badgeLabel="Main Event Broadcast Theme"
            autoPlay
          />
        </div>
      )}

      {/* HISTORICAL SIGNIFICANCE */}
      {event.historical_significance && (
        <section className="mt-8 rounded-2xl border border-amber-700/40 bg-gradient-to-r from-amber-950/25 via-arena-charcoal to-arena-obsidian p-6">
          <div className="flex items-start gap-3">
            <Landmark className="mt-1 h-6 w-6 shrink-0 text-amber-400" />
            <div>
              <h2 className="font-arena text-3xl tracking-wider text-white">
                HISTORICAL SIGNIFICANCE
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                {event.historical_significance}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* CHAMPIONSHIP MATCHES SUMMARY */}
      {event.championshipMatches?.length > 0 && (
        <section className="mt-10">
          <h2 className="flex items-center gap-2 font-arena text-3xl tracking-wider text-white">
            <Trophy className="h-6 w-6 text-amber-400" />
            CHAMPIONSHIP MATCHES ({event.championshipMatches.length})
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {event.championshipMatches.map((cm) => (
              <div
                key={`champ-${cm.id}`}
                className="rounded-2xl border border-amber-600/40 bg-arena-charcoal/90 p-5"
              >
                {cm.championship_slug && (
                  <Link
                    to={`/championships/${cm.championship_slug}`}
                    className="text-xs font-bold uppercase tracking-widest text-amber-400 hover:underline"
                  >
                    {cm.championship_name} &rarr;
                  </Link>
                )}
                <h3 className="mt-1 font-arena text-2xl text-white">
                  {cm.match_type}: {cm.stipulation}
                </h3>
                <p className="mt-1 text-xs text-zinc-300">
                  Winner:{' '}
                  <strong className="text-emerald-400">{cm.winner_name || 'N/A'}</strong>
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* COMPLETE RECORDED MATCH CARD */}
      <section className="mt-12">
        <h2 className="font-arena text-3xl tracking-wider text-white sm:text-4xl">
          COMPLETE RECORDED MATCH CARD ({event.matches?.length || 0})
        </h2>

        {event.matches?.length ? (
          <div className="mt-6 space-y-5">
            {event.matches.map((match, idx) => (
              <article
                key={match.id}
                className="rounded-2xl border border-zinc-800 bg-arena-charcoal/90 p-6 transition hover:border-red-700/60"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={idx === 0 ? 'crimson' : 'default'}>
                      {idx === 0 ? 'Main Event' : `Bout #${match.match_order}`}
                    </Badge>
                    <Badge>{match.match_type}</Badge>
                    {match.title_on_line && match.championship_slug && (
                      <Link to={`/championships/${match.championship_slug}`}>
                        <Badge variant="gold">
                          <Trophy className="h-3 w-3" />{' '}
                          {match.championship_short || match.championship_name}
                        </Badge>
                      </Link>
                    )}
                  </div>

                  <div className="flex items-center gap-4 text-xs text-zinc-300">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-zinc-500" />
                      {match.duration_minutes} min
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {Number(match.rating).toFixed(1)} / 5.0
                    </span>
                  </div>
                </div>

                <h3 className="mt-3 font-arena text-2xl tracking-wider text-white">
                  {match.stipulation}
                </h3>

                {/* Participants */}
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  {(match.participants || []).map((p, pIdx) => (
                    <div key={p.id} className="flex items-center gap-2">
                      {pIdx > 0 && (
                        <span className="text-xs font-bold uppercase text-red-500">vs.</span>
                      )}
                      <Link
                        to={`/superstars/${p.slug}`}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                          p.is_winner
                            ? 'border-emerald-600/60 bg-emerald-950/40 text-emerald-300 hover:border-emerald-400'
                            : 'border-zinc-700 bg-arena-obsidian text-zinc-200 hover:border-zinc-500'
                        }`}
                      >
                        {p.name} {p.is_winner ? '(Winner)' : ''}
                      </Link>
                    </div>
                  ))}
                </div>

                <p className="mt-4 text-sm leading-relaxed text-zinc-300">
                  {match.result_summary || match.summary}
                </p>
                {match.historical_significance && (
                  <p className="mt-2 text-xs text-zinc-400">{match.historical_significance}</p>
                )}

                {match.rivalry_slug && (
                  <div className="mt-4 border-t border-zinc-800 pt-3">
                    <Link
                      to={`/rivalries/${match.rivalry_slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-red-400 hover:text-red-300"
                    >
                      <Swords className="h-3.5 w-3.5" />
                      Connected Rivalry: {match.rivalry_title} &rarr;
                    </Link>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No Matches Recorded"
            message="No matches have been archived for this event yet."
          />
        )}
      </section>

      {/* RELATED RIVALRIES */}
      {event.relatedRivalries?.length > 0 && (
        <section className="mt-12">
          <h2 className="flex items-center gap-2 font-arena text-3xl tracking-wider text-white">
            <Swords className="h-6 w-6 text-red-500" />
            RELATED RIVALRIES
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
            {event.relatedRivalries.map((riv) => (
              <Link
                key={riv.id}
                to={`/rivalries/${riv.slug}`}
                className="group rounded-2xl border border-zinc-800 bg-arena-charcoal/90 p-5 transition hover:border-red-600/70"
              >
                <div className="flex items-center justify-between">
                  <Badge variant="gold">{riv.rivalry_period || riv.status}</Badge>
                  <span className="text-xs font-bold text-red-400">
                    Heat {riv.intensity_rating}/10
                  </span>
                </div>
                <h3 className="mt-2 font-arena text-2xl text-white group-hover:text-amber-300">
                  {riv.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-xs text-zinc-400">{riv.summary}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-red-400">
                  Explore Story <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
