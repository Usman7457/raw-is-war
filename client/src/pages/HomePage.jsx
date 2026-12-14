import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Swords,
  Users,
  Calendar,
  Trophy,
  BookOpen,
  ArrowRight,
  Flame,
  Clock,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import SeoMeta from '../components/common/SeoMeta';
import { LoadingState, ErrorState, EmptyState } from '../components/common/StatusStates';
import Badge from '../components/common/Badge';
import {
  ChampionshipBeltGraphic,
  SuperstarCardArt,
} from '../components/graphics/ArenaGraphics';
import { arenaAudio, BACKGROUND_TRACK_TITLE } from '../utils/arenaAudio';
import { formatDate, formatNumber } from '../utils/formatters';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55 } },
};

export default function HomePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [audioPlaying, setAudioPlaying] = useState(arenaAudio.isPlaying);

  const fetchHome = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/home');
      setData(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load RAW IS WAR homepage archive.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHome();
    return arenaAudio.subscribe(({ isPlaying }) => {
      setAudioPlaying(isPlaying);
    });
  }, []);

  const handleAudioToggle = () => {
    setAudioPlaying(arenaAudio.toggle());
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        <LoadingState label="Illuminating the RAW IS WAR arena..." rows={6} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        <ErrorState message={error} onRetry={fetchHome} />
      </div>
    );
  }

  const {
    stats,
    featuredSuperstars = [],
    featuredRivalries = [],
    featuredEvents = [],
    championships = [],
    latestStories = [],
  } = data;

  return (
    <div>
      <SeoMeta
        title="The History of Wrestling"
        description="Relive the legendary rivalries, iconic matches, legendary superstars and unforgettable moments on RAW IS WAR."
        canonicalPath="/"
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'RAW IS WAR',
          url: 'https://rawiswar.com/',
          potentialAction: {
            '@type': 'SearchAction',
            target: 'https://rawiswar.com/search?q={search_term_string}',
            'query-input': 'required name=search_term_string',
          },
        }}
      />

      {/* SECTION 1: HERO BANNER */}
      <section className="relative flex min-h-[84vh] w-full items-center overflow-hidden border-b border-zinc-800/80 bg-arena-black">
        <img
          src="/images/arena-hero.svg"
          alt="Illuminated wrestling arena with spotlights and squared circle ring"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        {/* Dark cinematic overlay for text readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/60 to-arena-black" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-transparent" />

        <div className="relative z-10 mx-auto w-full max-w-[1600px] px-4 py-20 sm:px-6 lg:px-8 xl:px-10">
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65 }}
            className="max-w-3xl"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-red-600/60 bg-red-950/70 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.26em] text-red-300 backdrop-blur-sm">
              <Flame className="h-3.5 w-3.5 text-red-500" />
              rawiswar.com &bull; Digital Wrestling Chronicle
            </div>

            <h1 className="mt-5 font-arena text-6xl leading-[0.9] tracking-wider text-white drop-shadow-lg sm:text-8xl">
              RAW <span className="text-red-600">IS</span>{' '}
              <span className="gold-shimmer-text">WAR</span>
            </h1>

            <p className="mt-3 font-editorial text-xl font-bold uppercase tracking-[0.28em] text-amber-300 sm:text-2xl">
              THE HISTORY OF WRESTLING
            </p>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-200 sm:text-lg">
              Relive the legendary rivalries, iconic matches, legendary superstars and
              unforgettable moments.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                to="/rivalries"
                className="inline-flex items-center gap-2.5 rounded-xl bg-red-600 px-7 py-4 text-sm font-extrabold uppercase tracking-[0.14em] text-white shadow-crimson transition hover:-translate-y-0.5 hover:bg-red-500"
              >
                <Swords className="h-4 w-4" />
                EXPLORE RIVALRIES
              </Link>
              <Link
                to="/superstars"
                className="inline-flex items-center gap-2.5 rounded-xl border border-amber-500/70 bg-black/70 px-7 py-4 text-sm font-extrabold uppercase tracking-[0.14em] text-amber-300 backdrop-blur-sm transition hover:-translate-y-0.5 hover:bg-amber-950/50"
              >
                <Users className="h-4 w-4" />
                DISCOVER SUPERSTARS
              </Link>
              <button
                type="button"
                onClick={handleAudioToggle}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-black/60 px-4 py-4 text-xs font-bold uppercase tracking-wider text-zinc-300 backdrop-blur-sm transition hover:border-zinc-500 hover:text-white"
              >
                {audioPlaying ? (
                  <>
                    <Volume2 className="h-4 w-4 text-amber-400" /> Pause {BACKGROUND_TRACK_TITLE}
                  </>
                ) : (
                  <>
                    <VolumeX className="h-4 w-4" /> Play {BACKGROUND_TRACK_TITLE}
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 2: OUR HISTORY */}
      <section className="border-b border-zinc-800/80 bg-arena-obsidian/80 py-20">
        <div className="mx-auto grid max-w-[1600px] grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8 xl:px-10">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="lg:col-span-6"
          >
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-red-500">
              Our History &amp; Editorial Vision
            </p>
            <h2 className="mt-2 font-arena text-4xl tracking-wider text-white sm:text-5xl">
              PRESERVING THE GOLDEN &amp; MONDAY NIGHT ERAS
            </h2>
            <p className="mt-4 text-base leading-relaxed text-zinc-300">
              <strong>RAW IS WAR</strong> was built as an independent, deeply researched
              editorial archive dedicated to the storytelling, athleticism, and raw arena
              atmosphere that turned professional wrestling into a global cultural phenomenon.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              From packed territory civic centers to sixty-eight-thousand-seat stadium wars,
              every superstar profile, championship reign, and multi-chapter rivalry in our
              archive is preserved relationally with original, copyright-free arena visuals.
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Superstars', value: stats.superstars_count },
                { label: 'Rivalries', value: stats.rivalries_count },
                { label: 'Events', value: stats.events_count },
                { label: 'Fans', value: formatNumber(stats.total_attendance) },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-zinc-800 bg-arena-charcoal/80 p-3.5"
                >
                  <p className="font-arena text-3xl text-amber-300">{item.value}</p>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>

            <Link
              to="/about"
              className="mt-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-red-400 transition hover:text-amber-300"
            >
              Read Full Editorial Manifesto <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="lg:col-span-6"
          >
            <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-arena-black shadow-arena">
              <img
                src="/images/our-history-arena.svg"
                alt="Original wrestling ring turnbuckle and championship belt archive illustration"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 3: FEATURED SUPERSTARS (8 Featured Wrestlers) */}
      <section className="mx-auto max-w-[1600px] px-4 py-20 sm:px-6 lg:px-8 xl:px-10">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-amber-400">
              Icons of the Squared Circle
            </p>
            <h2 className="mt-1 font-arena text-4xl tracking-wider text-white sm:text-5xl">
              FEATURED SUPERSTARS
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/superstars?gender=Male"
              className="rounded-lg border border-sky-600/50 bg-sky-950/35 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-sky-300 transition hover:bg-sky-900/50"
            >
              Men&apos;s Roster{stats.male_superstars_count ? ` (${stats.male_superstars_count})` : ''}
            </Link>
            <Link
              to="/superstars?gender=Female"
              className="rounded-lg border border-pink-600/50 bg-pink-950/35 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-pink-300 transition hover:bg-pink-900/50"
            >
              Women&apos;s Roster{stats.female_superstars_count ? ` (${stats.female_superstars_count})` : ''}
            </Link>
            <Link
              to="/superstars"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-400 transition hover:text-red-300"
            >
              Browse Full Roster <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {featuredSuperstars.length === 0 ? (
          <EmptyState
            title="No Featured Superstars"
            message="Superstars added in the Admin Dashboard will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredSuperstars.map((wrestler, idx) => (
              <motion.article
                key={wrestler.id}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.1 }}
                transition={{ delay: idx * 0.04 }}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-800/90 bg-arena-charcoal/90 transition duration-300 hover:-translate-y-1 hover:border-red-600/70 hover:shadow-crimson"
              >
                <div>
                  <div className="relative h-56 overflow-hidden bg-arena-obsidian">
                    {wrestler.image_url ? (
                      <img
                        src={wrestler.image_url}
                        alt={wrestler.name}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <SuperstarCardArt
                        name={wrestler.name}
                        archetype={wrestler.archetype}
                        accentColor={wrestler.accent_color}
                        alignment={wrestler.alignment}
                        className="h-full w-full"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-arena-charcoal via-transparent to-transparent" />
                    <span
                      className={`absolute left-3 top-3 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        wrestler.gender === 'Female' || wrestler.division === "Women's"
                          ? 'border-pink-500/60 bg-pink-950/80 text-pink-200'
                          : 'border-sky-500/60 bg-sky-950/80 text-sky-200'
                      }`}
                    >
                      {wrestler.gender === 'Female' || wrestler.division === "Women's" ? 'Female' : 'Male'}
                    </span>
                    <span className="absolute right-3 top-3 rounded-full border border-zinc-700/80 bg-black/75 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      {wrestler.career_period || `${wrestler.debut_year}–Present`}
                    </span>
                  </div>

                  <div className="p-5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-red-400">
                      {wrestler.moniker}
                    </p>
                    <h3 className="mt-1 font-arena text-2xl tracking-wider text-white group-hover:text-amber-300">
                      {wrestler.name}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-zinc-400">
                      {wrestler.bio}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5">
                  <Link
                    to={`/superstars/${wrestler.slug}`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-arena-obsidian py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-red-600 hover:bg-red-600"
                  >
                    View Profile <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 4: ICONIC RIVALRIES */}
      <section className="border-y border-zinc-800/80 bg-arena-obsidian/70 py-20">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8 xl:px-10">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-red-500">
                Unforgettable Blood Feuds
              </p>
              <h2 className="mt-1 font-arena text-4xl tracking-wider text-white sm:text-5xl">
                ICONIC RIVALRIES
              </h2>
            </div>
            <Link
              to="/rivalries"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-400 transition hover:text-amber-300"
            >
              All Archived Rivalries <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {featuredRivalries.length === 0 ? (
            <EmptyState
              title="No Rivalries Found"
              message="Featured rivalries will display here once archived."
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {featuredRivalries.map((rivalry) => {
                const participants = Array.isArray(rivalry.participants)
                  ? rivalry.participants
                  : [];
                const sideA = participants.find((p) => p.side === 'A') || participants[0];
                const sideB = participants.find((p) => p.side === 'B') || participants[1];

                return (
                  <motion.article
                    key={rivalry.id}
                    variants={fadeUp}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.15 }}
                    className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-arena-charcoal/95 p-6 transition hover:border-red-600/70 hover:shadow-crimson"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge variant="gold">
                          {rivalry.rivalry_period ||
                            `${rivalry.start_year}–${rivalry.end_year || 'Present'}`}
                        </Badge>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-red-400">
                          <Flame className="h-3.5 w-3.5" />
                          Heat {rivalry.intensity_rating}/10
                        </span>
                      </div>

                      {/* Both Wrestler Photographs Side by Side */}
                      <div className="mt-5 grid grid-cols-11 items-center gap-2 rounded-2xl border border-zinc-800 bg-arena-black/80 p-3">
                        <div className="col-span-5 flex flex-col items-center text-center">
                          <div className="h-24 w-24 overflow-hidden rounded-xl border border-amber-500/40 bg-arena-obsidian sm:h-28 sm:w-28">
                            {sideA?.image_url ? (
                              <img
                                src={sideA.image_url}
                                alt={sideA.name}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <SuperstarCardArt
                                name={sideA?.name || 'Rival A'}
                                archetype={sideA?.archetype || 'brawler'}
                                accentColor={sideA?.accent_color || '#DC2626'}
                                className="h-full w-full"
                              />
                            )}
                          </div>
                          <p className="mt-2 truncate w-full text-xs font-bold text-white">
                            {sideA?.name || 'Rival A'}
                          </p>
                        </div>

                        <div className="col-span-1 flex justify-center">
                          <span className="font-arena text-2xl text-red-500">VS</span>
                        </div>

                        <div className="col-span-5 flex flex-col items-center text-center">
                          <div className="h-24 w-24 overflow-hidden rounded-xl border border-red-600/40 bg-arena-obsidian sm:h-28 sm:w-28">
                            {sideB?.image_url ? (
                              <img
                                src={sideB.image_url}
                                alt={sideB.name}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <SuperstarCardArt
                                name={sideB?.name || 'Rival B'}
                                archetype={sideB?.archetype || 'powerhouse'}
                                accentColor={sideB?.accent_color || '#991B1B'}
                                className="h-full w-full"
                              />
                            )}
                          </div>
                          <p className="mt-2 truncate w-full text-xs font-bold text-white">
                            {sideB?.name || 'Rival B'}
                          </p>
                        </div>
                      </div>

                      <h3 className="mt-5 font-arena text-3xl tracking-wider text-white">
                        {rivalry.title}
                      </h3>
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-zinc-400">
                        {rivalry.summary}
                      </p>
                    </div>

                    <div className="mt-5">
                      <Link
                        to={`/rivalries/${rivalry.slug}`}
                        className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-500"
                      >
                        Explore Story <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 5: LEGENDARY EVENTS */}
      <section className="mx-auto max-w-[1600px] px-4 py-20 sm:px-6 lg:px-8 xl:px-10">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-amber-400">
              Historic Arena Nights
            </p>
            <h2 className="mt-1 font-arena text-4xl tracking-wider text-white sm:text-5xl">
              LEGENDARY EVENTS
            </h2>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-400 transition hover:text-red-300"
          >
            All Events &amp; Match Cards <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {featuredEvents.length === 0 ? (
          <EmptyState
            title="No Events Archived"
            message="Events added in the Admin Dashboard will display here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {featuredEvents.map((ev) => (
              <motion.article
                key={ev.id}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.15 }}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-800 bg-arena-charcoal/90 transition hover:border-amber-500/70 hover:shadow-gold"
              >
                <div>
                  <div className="relative h-48 overflow-hidden bg-arena-obsidian">
                    <img
                      src={ev.poster_url || '/images/events/grand-spectacle-17.svg'}
                      alt={ev.name}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-arena-charcoal via-black/30 to-transparent" />
                    <div className="absolute left-4 top-4 flex items-center gap-2">
                      <Badge variant="crimson">{ev.event_type}</Badge>
                      <Badge variant="gold">{formatDate(ev.event_date)}</Badge>
                    </div>
                  </div>

                  <div className="p-6">
                    <h3 className="font-arena text-3xl tracking-wider text-white">
                      {ev.name}
                    </h3>
                    <p className="mt-1 text-xs text-zinc-400">
                      {ev.venue}, {ev.city} &bull; {formatNumber(ev.attendance)} Attendance
                    </p>

                    {/* Featured Matches */}
                    {Array.isArray(ev.featured_matches) && ev.featured_matches.length > 0 && (
                      <div className="mt-4 space-y-2 rounded-xl border border-zinc-800 bg-arena-obsidian/80 p-3.5">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">
                          Featured Matches
                        </p>
                        {ev.featured_matches.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center justify-between gap-2 text-xs text-zinc-200"
                          >
                            <span className="truncate">
                              <strong className="text-red-400">{m.match_type}:</strong>{' '}
                              {m.stipulation}
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-1 text-amber-300 font-bold">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                              {Number(m.rating).toFixed(1)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-6 pb-6">
                  <Link
                    to={`/events/${ev.slug}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-500/60 bg-amber-950/20 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-amber-300 transition hover:bg-amber-500 hover:text-black"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    View Event
                  </Link>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 6: CHAMPIONSHIP LEGENDS */}
      <section className="border-y border-zinc-800/80 bg-arena-obsidian/70 py-20">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8 xl:px-10">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-amber-400">
                24-Karat Heritage &amp; Records
              </p>
              <h2 className="mt-1 font-arena text-4xl tracking-wider text-white sm:text-5xl">
                CHAMPIONSHIP LEGENDS
              </h2>
            </div>
            <Link
              to="/championships"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-400 transition hover:text-amber-300"
            >
              Complete Title Lineages <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {championships.length === 0 ? (
            <EmptyState
              title="No Championships Logged"
              message="Championship records will appear here once created."
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {championships.map((champ) => (
                <Link
                  key={champ.id}
                  to={`/championships/${champ.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-zinc-800 bg-arena-charcoal/90 p-6 transition hover:-translate-y-1 hover:border-amber-500/70 hover:shadow-gold"
                >
                  <div>
                    <div className="rounded-xl border border-zinc-800 bg-arena-black/80 p-3">
                      <ChampionshipBeltGraphic tier={champ.belt_tier} slug={champ.slug} className="h-28 w-full" />
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <Badge variant={champ.status === 'Active' ? 'gold' : 'retired'}>
                        {champ.status}
                      </Badge>
                      <span className="text-xs font-semibold text-amber-300">
                        {champ.total_reigns} Reigns
                      </span>
                    </div>
                    <h3 className="mt-2 font-arena text-3xl tracking-wider text-white group-hover:text-amber-300">
                      {champ.name}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                      {champ.legend_story || champ.description}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-zinc-800 pt-3 text-xs">
                    {champ.record_holder_note && (
                      <p className="font-semibold text-amber-300">{champ.record_holder_note}</p>
                    )}
                    <p className="mt-1 flex items-center gap-1.5 text-zinc-400">
                      <Trophy className="h-3.5 w-3.5 text-amber-400" />
                      {champ.current_champion_name
                        ? `Current Holder: ${champ.current_champion_name}`
                        : `Established ${champ.established_year}`}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 7: LATEST STORIES */}
      <section className="mx-auto max-w-[1600px] px-4 py-20 sm:px-6 lg:px-8 xl:px-10">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-red-500">
              Editorial Dispatches
            </p>
            <h2 className="mt-1 font-arena text-4xl tracking-wider text-white sm:text-5xl">
              LATEST STORIES
            </h2>
          </div>
          <Link
            to="/stories"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-400 transition hover:text-red-300"
          >
            All Articles <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {latestStories.length === 0 ? (
          <EmptyState
            title="No Stories Published"
            message="Editorial articles will appear here once published."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {latestStories.map((story) => (
              <Link
                key={story.id}
                to={`/stories/${story.slug}`}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-800 bg-arena-charcoal/90 transition hover:-translate-y-1 hover:border-red-600/70 hover:shadow-crimson"
              >
                <div>
                  {story.cover_image && (
                    <div className="relative h-40 overflow-hidden bg-arena-obsidian">
                      <img
                        src={story.cover_image}
                        alt={story.title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <Badge variant="crimson">{story.category}</Badge>
                      <span className="inline-flex items-center gap-1 text-zinc-400">
                        <Clock className="h-3 w-3 text-amber-400" />
                        {story.read_time_minutes}m
                      </span>
                    </div>
                    <h3 className="mt-3 font-arena text-2xl tracking-wider text-white group-hover:text-amber-300">
                      {story.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-zinc-400">
                      {story.excerpt}
                    </p>
                  </div>
                </div>

                <div className="border-t border-zinc-800 px-5 py-3 text-xs font-bold uppercase tracking-wider text-red-400 group-hover:text-amber-300">
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5" /> Read Story
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
