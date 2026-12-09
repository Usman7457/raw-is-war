import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Flame,
  Swords,
  Calendar,
  Star,
  Trophy,
  BookOpen,
  Clock,
  CheckCircle2,
  Bookmark,
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import SeoMeta from '../components/common/SeoMeta';
import { LoadingState, ErrorState, EmptyState } from '../components/common/StatusStates';
import Badge from '../components/common/Badge';
import { SuperstarCardArt } from '../components/graphics/ArenaGraphics';
import { formatDate, getWinRate } from '../utils/formatters';

export default function RivalryDetailsPage() {
  const { slug } = useParams();
  const [rivalry, setRivalry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchRivalry = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/rivalries/${slug}`);
      setRivalry(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Rivalry documentary not found.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRivalry();
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        <LoadingState label="Loading rivalry documentary..." rows={4} />
      </div>
    );
  }

  if (error || !rivalry) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        <ErrorState message={error} onRetry={fetchRivalry} />
      </div>
    );
  }

  const sideA = rivalry.participants?.find((p) => p.side === 'A') || rivalry.participants?.[0];
  const sideB = rivalry.participants?.find((p) => p.side === 'B') || rivalry.participants?.[1];

  const documentaryChapters = [
    { heading: 'Historical Background', body: rivalry.historical_background },
    { heading: 'How the Rivalry Started', body: rivalry.how_it_started },
    { heading: 'Reason Behind the Rivalry', body: rivalry.reason_behind_rivalry },
    { heading: 'Important Confrontations', body: rivalry.important_confrontations },
    { heading: 'Championship Implications', body: rivalry.championship_implications },
    { heading: 'Major Storyline Turning Points', body: rivalry.turning_points },
    { heading: 'How the Rivalry Ended', body: rivalry.how_it_ended },
  ].filter((c) => Boolean(c.body && c.body.trim()));

  return (
    <div>
      <SeoMeta
        title={rivalry.title}
        description={rivalry.summary?.slice(0, 155)}
        canonicalPath={`/rivalries/${rivalry.slug}`}
        ogType="article"
        ogImage={rivalry.banner_image_url || '/images/arena-hero.svg'}
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: rivalry.title,
          description: rivalry.summary,
          url: `https://rawiswar.com/rivalries/${rivalry.slug}`,
          publisher: { '@type': 'Organization', name: 'RAW IS WAR' },
        }}
      />

      {/* 1. RIVALRY HERO BANNER + 2. BOTH WRESTLERS' PHOTOGRAPHS + 3. TITLE + 4. START & END DATES */}
      <section className="relative overflow-hidden border-b border-zinc-800 bg-arena-black">
        <img
          src={rivalry.banner_image_url || '/images/arena-hero.svg'}
          alt={`${rivalry.title} arena backdrop`}
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/75 to-arena-black" />

        <div className="relative z-10 mx-auto max-w-[1600px] px-4 pb-14 pt-8 sm:px-6 lg:px-8 xl:px-10">
          <Link
            to="/rivalries"
            className="mb-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-300 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Rivalries
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12"
          >
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge variant={rivalry.status === 'Ongoing' ? 'crimson' : 'gold'}>
                  {rivalry.status}
                </Badge>
                {rivalry.era_name && <Badge>{rivalry.era_name}</Badge>}
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-600/50 bg-amber-950/50 px-3 py-0.5 text-xs font-bold text-amber-300">
                  <Flame className="h-3.5 w-3.5 text-red-500" />
                  Intensity {rivalry.intensity_rating}/10
                </span>
              </div>

              <h1 className="mt-4 font-arena text-5xl leading-[0.95] tracking-wider text-white sm:text-7xl">
                {rivalry.title}
              </h1>

              {rivalry.subtitle && (
                <p className="mt-2 text-sm font-bold uppercase tracking-[0.22em] text-amber-400">
                  {rivalry.subtitle}
                </p>
              )}

              {/* Start & End Dates */}
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-zinc-300">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-black/60 px-3 py-1.5">
                  <Calendar className="h-3.5 w-3.5 text-red-500" />
                  Start Date:{' '}
                  <strong className="text-white">
                    {rivalry.start_date ? formatDate(rivalry.start_date) : rivalry.start_year}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-black/60 px-3 py-1.5">
                  <Calendar className="h-3.5 w-3.5 text-amber-400" />
                  End Date:{' '}
                  <strong className="text-white">
                    {rivalry.end_date
                      ? formatDate(rivalry.end_date)
                      : rivalry.end_year || 'Present'}
                  </strong>
                </span>
              </div>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-200">
                {rivalry.summary}
              </p>
            </div>

            {/* Both Wrestlers' Photographs + Profile Links */}
            {sideA && sideB && (
              <div className="grid grid-cols-2 gap-4 lg:col-span-5">
                {[sideA, sideB].map((p) => (
                  <Link
                    key={p.id}
                    to={`/superstars/${p.slug}`}
                    className="group overflow-hidden rounded-2xl border border-zinc-700/80 bg-arena-charcoal/95 shadow-arena transition hover:border-red-600"
                  >
                    <SuperstarCardArt
                      name={p.name}
                      archetype={p.archetype}
                      accentColor={p.accent_color}
                      alignment={p.alignment}
                      imageUrl={p.image_url}
                      className="h-52 w-full"
                    />
                    <div className="p-4">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-red-400">
                        {p.role_label}
                      </p>
                      <h2 className="mt-0.5 truncate font-arena text-2xl text-white group-hover:text-amber-300">
                        {p.name}
                      </h2>
                      <p className="mt-1 text-[11px] text-zinc-400">
                        {Number(p.wins) + Number(p.losses) + Number(p.draws) > 0
                          ? `Win Rate ${getWinRate(p.wins, p.losses, p.draws)} • ${p.total_reigns} Titles`
                          : `${p.total_reigns} Verified Title Reigns`}
                      </p>
                      <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        View Profile <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </section>

      <div className="mx-auto max-w-[1600px] space-y-16 px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        {/* 5-8 & 14-16: DOCUMENTARY NARRATIVE CHAPTERS */}
        {documentaryChapters.length > 0 && (
          <section>
            <div className="mb-8 border-b border-zinc-800 pb-4">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-red-500">
                Sports Documentary Chronicle
              </p>
              <h2 className="mt-1 font-arena text-4xl tracking-wider text-white sm:text-5xl">
                THE STORY BEHIND THE WAR
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {documentaryChapters.map((ch, idx) => (
                <article
                  key={ch.heading}
                  className="rounded-2xl border border-zinc-800 bg-arena-charcoal/85 p-6"
                >
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
                    Part 0{idx + 1}
                  </p>
                  <h3 className="mt-1 font-arena text-3xl tracking-wider text-white">
                    {ch.heading}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-300">{ch.body}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 9. COMPLETE STORYLINE IN CHRONOLOGICAL ORDER */}
        <section>
          <h2 className="flex items-center gap-2 font-arena text-4xl tracking-wider text-white">
            <Bookmark className="h-6 w-6 text-amber-400" />
            CHRONOLOGICAL STORYLINE
          </h2>
          {rivalry.moments?.length ? (
            <div className="mt-6 space-y-5 border-l-2 border-red-800/70 pl-6">
              {rivalry.moments.map((m, idx) => (
                <div
                  key={m.id}
                  className="relative rounded-2xl border border-zinc-800 bg-arena-charcoal/85 p-6"
                >
                  <span className="absolute -left-[33px] top-6 h-4 w-4 rounded-full border-2 border-red-500 bg-arena-black" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
                      Chapter {idx + 1} &bull; {formatDate(m.moment_date)}
                    </span>
                    {m.event_slug && (
                      <Link
                        to={`/events/${m.event_slug}`}
                        className="text-xs font-semibold text-red-400 hover:underline"
                      >
                        {m.event_name} &rarr;
                      </Link>
                    )}
                  </div>
                  <h3 className="mt-1.5 font-arena text-2xl text-white">{m.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-300">{m.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No Storyline Chapters Logged"
              message="Storyline milestones will appear here once added."
            />
          )}
        </section>

        {/* 10-13 & MATCH TIMELINE: CHRONOLOGICAL RECORDED MATCHES */}
        <section>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-red-500">
                Verified Match Ledger
              </p>
              <h2 className="mt-1 flex items-center gap-2 font-arena text-4xl tracking-wider text-white">
                <Swords className="h-7 w-7 text-red-500" />
                CHRONOLOGICAL MATCH TIMELINE ({rivalry.matches?.length || 0})
              </h2>
            </div>
          </div>

          {rivalry.matches?.length ? (
            <div className="space-y-5">
              {rivalry.matches.map((m, idx) => (
                <article
                  key={m.id}
                  className="rounded-2xl border border-zinc-800 bg-arena-charcoal/90 p-6 transition hover:border-amber-500/60"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="crimson">Match #{idx + 1}</Badge>
                      <Badge variant="gold">{m.match_type}</Badge>
                      {m.championship_slug && (
                        <Link to={`/championships/${m.championship_slug}`}>
                          <Badge variant="face">
                            <Trophy className="h-3 w-3" /> {m.championship_name}
                          </Badge>
                        </Link>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-300">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-amber-400" />
                        {formatDate(m.event_date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-zinc-400" />
                        {m.duration_minutes} mins
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {Number(m.rating).toFixed(1)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-8">
                      <Link
                        to={`/events/${m.event_slug}`}
                        className="font-arena text-3xl tracking-wider text-white hover:text-amber-300"
                      >
                        {m.event_name}
                      </Link>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        {m.venue}, {m.city} &bull; Stipulation:{' '}
                        <strong className="text-zinc-200">{m.stipulation}</strong>
                      </p>

                      {/* Participants */}
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                          Participants:
                        </span>
                        {(m.participants || []).map((p, pIdx) => (
                          <span key={p.id} className="inline-flex items-center gap-2">
                            {pIdx > 0 && <span className="text-xs text-red-500 font-bold">vs.</span>}
                            <Link
                              to={`/superstars/${p.slug}`}
                              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                                p.is_winner
                                  ? 'border-emerald-600/60 bg-emerald-950/40 text-emerald-300'
                                  : 'border-zinc-700 bg-arena-obsidian text-zinc-200'
                              }`}
                            >
                              {p.name}
                            </Link>
                          </span>
                        ))}
                      </div>

                      {/* Result */}
                      <p className="mt-4 text-sm text-zinc-200">
                        <strong className="text-amber-400">Result:</strong>{' '}
                        {m.result_summary || m.summary}
                      </p>

                      {m.historical_significance && (
                        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                          <strong className="text-zinc-200">Historical Significance:</strong>{' '}
                          {m.historical_significance}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-arena-obsidian p-4 lg:col-span-4">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                          Official Match Winner
                        </p>
                        {m.winner_slug ? (
                          <Link
                            to={`/superstars/${m.winner_slug}`}
                            className="mt-1 block font-arena text-2xl text-emerald-400 hover:underline"
                          >
                            {m.winner_name}
                          </Link>
                        ) : (
                          <p className="mt-1 font-arena text-2xl text-zinc-300">Draw / No Contest</p>
                        )}
                      </div>

                      <Link
                        to={`/events/${m.event_slug}`}
                        className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300 hover:text-amber-200"
                      >
                        View Full Event Card <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No Recorded Matches"
              message="No matches have been linked to this rivalry yet."
            />
          )}
        </section>

        {/* 17. FINAL OUTCOME AND LEGACY */}
        <section className="rounded-3xl border border-amber-700/40 bg-gradient-to-br from-amber-950/30 via-arena-charcoal to-arena-obsidian p-8">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-amber-400" />
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-400">
                Final Outcome &amp; Historical Legacy
              </p>
              <h2 className="mt-1 font-arena text-4xl tracking-wider text-white">
                VERDICT &amp; IMPACT
              </h2>
              {rivalry.outcome && (
                <p className="mt-3 text-base leading-relaxed text-zinc-200">{rivalry.outcome}</p>
              )}
              {rivalry.legacy_impact && (
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                  {rivalry.legacy_impact}
                </p>
              )}
              {rivalry.source_references && (
                <p className="mt-4 border-t border-white/10 pt-3 text-xs text-zinc-400">
                  <strong className="uppercase tracking-wider text-amber-300">Sources: </strong>
                  {rivalry.source_references}
                </p>
              )}
            </div>
          </div>

          {/* 19. BOTH WRESTLERS' PROFILE LINKS */}
          {sideA && sideB && (
            <div className="mt-6 flex flex-wrap gap-3 border-t border-white/10 pt-5">
              <Link
                to={`/superstars/${sideA.slug}`}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-arena-black px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-amber-400"
              >
                {sideA.name} Full Profile <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to={`/superstars/${sideB.slug}`}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-arena-black px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-red-500"
              >
                {sideB.name} Full Profile <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </section>

        {/* 18. RELATED STORIES */}
        {rivalry.relatedStories?.length > 0 && (
          <section>
            <h2 className="flex items-center gap-2 font-arena text-4xl tracking-wider text-white">
              <BookOpen className="h-6 w-6 text-red-500" />
              RELATED EDITORIAL STORIES
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-3">
              {rivalry.relatedStories.map((st) => (
                <Link
                  key={st.id}
                  to={`/stories/${st.slug}`}
                  className="group overflow-hidden rounded-2xl border border-zinc-800 bg-arena-charcoal/90 transition hover:border-red-600/70"
                >
                  {st.cover_image && (
                    <div className="h-36 overflow-hidden bg-arena-obsidian">
                      <img
                        src={st.cover_image}
                        alt={st.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="p-5">
                    <Badge variant="crimson">{st.category}</Badge>
                    <h3 className="mt-2 font-arena text-2xl text-white group-hover:text-amber-300">
                      {st.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-xs text-zinc-400">{st.excerpt}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
