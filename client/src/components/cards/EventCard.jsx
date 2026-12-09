import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, ArrowRight, Star, Swords } from 'lucide-react';
import Badge from '../common/Badge';
import { formatDate, formatNumber } from '../../utils/formatters';

export default function EventCard({ event }) {
  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-800 bg-arena-charcoal/90 transition duration-300 hover:-translate-y-1 hover:border-amber-500/70 hover:shadow-gold">
      <div>
        {/* Licensed / Original Event Artwork */}
        <Link to={`/events/${event.slug}`} className="relative block h-48 overflow-hidden bg-arena-obsidian">
          <img
            src={event.poster_url || '/images/events/grand-spectacle-17.svg'}
            alt={event.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-arena-charcoal via-black/30 to-transparent" />
          <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
            <Badge variant="crimson">{event.event_type}</Badge>
            {event.top_match_rating && (
              <Badge variant="gold">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {Number(event.top_match_rating).toFixed(1)} Top Bout
              </Badge>
            )}
          </div>
        </Link>

        <div className="p-6">
          <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-300">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
              <Calendar className="h-3.5 w-3.5 text-red-500" />
              {formatDate(event.event_date)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-zinc-400">
              <Users className="h-3.5 w-3.5 text-amber-400" />
              {formatNumber(event.attendance)} Attendance
            </span>
          </div>

          <Link to={`/events/${event.slug}`}>
            <h3 className="mt-2 font-arena text-3xl tracking-wider text-white transition group-hover:text-amber-300">
              {event.name}
            </h3>
          </Link>

          <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-400">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-red-500" />
            <span>
              {event.venue}, {event.city}
              {event.country ? `, ${event.country}` : ''}
            </span>
          </p>

          <p className="mt-3 line-clamp-2 text-sm text-zinc-400">{event.summary}</p>

          {/* Featured Match */}
          {event.featured_match_stipulation && (
            <div className="mt-4 rounded-xl border border-zinc-800 bg-arena-obsidian/85 p-3.5">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">
                <Swords className="h-3 w-3 text-red-500" /> Featured Match
              </p>
              <p className="mt-1 text-xs font-bold text-white">
                {event.featured_match_participants || event.featured_match_stipulation}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-400">
                {event.featured_match_type} &bull; {event.featured_match_stipulation}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="px-6 pb-6">
        <Link
          to={`/events/${event.slug}`}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/60 bg-amber-950/20 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-amber-300 transition hover:bg-amber-500 hover:text-black"
        >
          View Details <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
