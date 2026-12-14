import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Trophy,
  Swords,
  Calendar,
  MapPin,
  Zap,
  Globe,
  Shield,
  Clock,
  Award,
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import SeoMeta from '../components/common/SeoMeta';
import { LoadingState, ErrorState, EmptyState } from '../components/common/StatusStates';
import Badge from '../components/common/Badge';
import EntranceMusicPlayer from '../components/common/EntranceMusicPlayer';
import { SuperstarCardArt } from '../components/graphics/ArenaGraphics';
import { formatDate, getWinRate } from '../utils/formatters';

export default function SuperstarProfilePage() {
  const { slug } = useParams();
  const [superstar, setSuperstar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/superstars/${slug}`);
      setSuperstar(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Superstar profile not found.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        <LoadingState label="Loading competitor dossier from PostgreSQL..." rows={4} />
      </div>
    );
  }

  if (error || !superstar) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        <ErrorState message={error} onRetry={fetchProfile} />
      </div>
    );
  }

  const stats = superstar.career_stats || {};
  const biographySections = [
    { title: 'Early Career', body: superstar.early_career },
    { title: 'Professional Wrestling Debut', body: superstar.pro_debut },
    { title: 'Career Highlights', body: superstar.career_highlights },
    { title: 'Major Achievements', body: superstar.major_achievements },
    { title: 'Retirement / Latest Career Status', body: superstar.retirement_status },
  ].filter((sec) => Boolean(sec.body && sec.body.trim()));

  return (
    <div>
      <SeoMeta
        title={superstar.name}
        description={superstar.bio?.slice(0, 155)}
        canonicalPath={`/superstars/${superstar.slug}`}
        ogType="profile"
        ogImage={superstar.image_url || superstar.banner_image_url || '/images/arena-hero.svg'}
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'Person',
          name: superstar.name,
          alternateName: superstar.moniker || superstar.full_name || undefined,
          description: superstar.bio,
          nationality: superstar.nationality || undefined,
          url: `https://rawiswar.com/superstars/${superstar.slug}`,
          image: superstar.image_url ? `https://rawiswar.com${superstar.image_url}` : undefined,
        }}
      />

      {/* PROFILE HERO */}
      <section className="relative overflow-hidden border-b border-zinc-800 bg-arena-black">
        <img
          src={superstar.banner_image_url || '/images/arena-hero.svg'}
          alt={`${superstar.name} arena backdrop`}
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/75 to-arena-black" />

        <div className="relative z-10 mx-auto max-w-[1600px] px-4 pb-12 pt-8 sm:px-6 lg:px-8 xl:px-10">
          <Link
            to="/superstars"
            className="mb-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-300 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Superstars
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12"
          >
            {/* Wrestler Profile Portrait */}
            <div className="lg:col-span-4">
              <div className="overflow-hidden rounded-3xl border border-zinc-700/80 bg-arena-obsidian shadow-arena">
                <SuperstarCardArt
                  name={superstar.name}
                  archetype={superstar.archetype}
                  accentColor={superstar.accent_color}
                  alignment={superstar.alignment}
                  imageUrl={superstar.image_url}
                  className="h-80 w-full sm:h-96"
                />
              </div>
            </div>

            {/* Hero Metadata */}
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={
                    superstar.alignment === 'Face'
                      ? 'face'
                      : superstar.alignment === 'Heel'
                        ? 'heel'
                        : 'tweener'
                  }
                >
                  {superstar.alignment}
                </Badge>
                <Badge variant={superstar.gender === 'Female' || superstar.division === "Women's" ? 'female' : 'male'}>
                  {superstar.gender === 'Female' || superstar.division === "Women's" ? "Female • Women's Division" : "Male • Men's Division"}
                </Badge>
                <Badge variant="gold">{superstar.status}</Badge>
                <Badge>{superstar.division}</Badge>
                {superstar.era_name && <Badge variant="crimson">{superstar.era_name}</Badge>}
              </div>

              {superstar.moniker && (
                <p className="mt-4 text-xs font-bold uppercase tracking-[0.26em] text-red-400 sm:text-sm">
                  {superstar.moniker}
                </p>
              )}

              <h1 className="mt-1 font-arena text-5xl tracking-wider text-white sm:text-7xl">
                {superstar.name}
              </h1>

              {superstar.full_name && superstar.full_name !== superstar.name && (
                <p className="mt-1 text-sm font-medium text-zinc-300">
                  Real Name: <span className="font-semibold text-white">{superstar.full_name}</span>
                </p>
              )}

              <p className="mt-4 max-w-3xl text-base leading-relaxed text-zinc-200">
                {superstar.bio}
              </p>

              {/* Key Profile Grid */}
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <div className="rounded-xl border border-zinc-800 bg-black/65 p-3">
                  <p className="text-[10px] uppercase tracking-widest text-zinc-400">Style</p>
                  <p className="mt-1 text-xs font-semibold text-white">
                    {superstar.wrestling_style}
                  </p>
                </div>
                {superstar.nationality && (
                  <div className="rounded-xl border border-zinc-800 bg-black/65 p-3">
                    <p className="flex items-center gap-1 text-[10px] uppercase tracking-widest text-zinc-400">
                      <Globe className="h-3 w-3 text-amber-400" /> Nationality
                    </p>
                    <p className="mt-1 text-xs font-semibold text-white">{superstar.nationality}</p>
                  </div>
                )}
                <div className="rounded-xl border border-zinc-800 bg-black/65 p-3">
                  <p className="flex items-center gap-1 text-[10px] uppercase tracking-widest text-zinc-400">
                    <Shield className="h-3 w-3 text-red-400" /> Status
                  </p>
                  <p className="mt-1 text-xs font-semibold text-white">{superstar.status}</p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-black/65 p-3">
                  <p className="text-[10px] uppercase tracking-widest text-zinc-400">Debut Date</p>
                  <p className="mt-1 text-xs font-semibold text-white">
                    {formatDate(stats.debut_date)}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-black/65 p-3">
                  <p className="text-[10px] uppercase tracking-widest text-zinc-400">Last Match</p>
                  <p className="mt-1 text-xs font-semibold text-white">
                    {stats.last_match_date ? formatDate(stats.last_match_date) : 'N/A'}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-black/65 p-3">
                  <p className="flex items-center gap-1 text-[10px] uppercase tracking-widest text-zinc-400">
                    <Zap className="h-3 w-3 text-amber-400" /> Finisher
                  </p>
                  <p className="mt-1 text-xs font-semibold text-amber-300">{superstar.finisher}</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-5 text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-red-500" />
                  Billed from <strong className="text-zinc-200">{superstar.hometown}</strong>
                </span>
                <span>
                  Height/Weight:{' '}
                  <strong className="text-zinc-200">
                    {superstar.height} &bull; {superstar.weight_lbs} lbs
                  </strong>
                </span>
                <span>
                  {Number(superstar.wins) + Number(superstar.losses) + Number(superstar.draws) > 0 ? (
                    <>
                      Win Rate:{' '}
                      <strong className="text-amber-400">
                        {getWinRate(superstar.wins, superstar.losses, superstar.draws)}
                      </strong>{' '}
                      ({superstar.wins}-{superstar.losses}-{superstar.draws})
                    </>
                  ) : (
                    <>
                      Archive Status:{' '}
                      <strong className="text-amber-400">
                        {superstar.matches?.length || 0} Verified Classic Bouts Logged
                      </strong>
                    </>
                  )}
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="mx-auto max-w-[1600px] space-y-14 px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
        {/* ENTRANCE MUSIC PLAYER (auto-hidden if no authorized audio) */}
        <EntranceMusicPlayer
          title={superstar.entrance_theme_title}
          audioUrl={superstar.entrance_theme_url}
          badgeLabel={
            superstar.gender === 'Female' || superstar.division === "Women's"
              ? "Women's Division Entrance Theme"
              : "Men's Division Entrance Theme"
          }
          autoPlay
        />

        {/* CAREER STATISTICS */}
        <section>
          <h2 className="font-arena text-3xl tracking-wider text-white sm:text-4xl">
            CAREER STATISTICS
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { label: 'Total Championship Reigns', value: stats.total_reigns ?? 0, accent: 'text-amber-300' },
              { label: 'Championships Won', value: stats.championships_won ?? 0, accent: 'text-white' },
              { label: 'Total Recorded Rivalries', value: stats.total_rivalries ?? 0, accent: 'text-red-400' },
              { label: 'Career Debut', value: formatDate(stats.debut_date), accent: 'text-white' },
              {
                label: 'Last Recorded Match',
                value: stats.last_match_date ? formatDate(stats.last_match_date) : 'Active',
                accent: 'text-zinc-200',
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-zinc-800 bg-arena-charcoal/85 p-5"
              >
                <p className={`font-arena text-3xl tracking-wider ${item.accent}`}>
                  {item.value}
                </p>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* BIOGRAPHY */}
        <section>
          <h2 className="font-arena text-3xl tracking-wider text-white sm:text-4xl">
            COMPLETE BIOGRAPHY
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
            {biographySections.map((sec) => (
              <div
                key={sec.title}
                className="rounded-2xl border border-zinc-800 bg-arena-charcoal/80 p-6"
              >
                <h3 className="font-arena text-2xl tracking-wider text-amber-300">
                  {sec.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">{sec.body}</p>
              </div>
            ))}
          </div>

          {superstar.signature_moves?.length > 0 && (
            <div className="mt-5 rounded-2xl border border-zinc-800 bg-arena-obsidian/80 p-5">
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">
                Signature Arsenal
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-lg border border-red-600/60 bg-red-950/60 px-3 py-1.5 text-xs font-bold text-red-200">
                  Finisher: {superstar.finisher}
                </span>
                {superstar.signature_moves.map((move) => (
                  <span
                    key={move}
                    className="rounded-lg border border-zinc-700 bg-arena-charcoal px-3 py-1.5 text-xs text-zinc-200"
                  >
                    {move}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* CAREER RIVALRIES */}
        <section>
          <h2 className="flex items-center gap-2 font-arena text-3xl tracking-wider text-white sm:text-4xl">
            <Swords className="h-6 w-6 text-red-500" />
            CAREER RIVALRIES ({superstar.rivalries?.length || 0})
          </h2>

          {superstar.rivalries?.length ? (
            <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
              {superstar.rivalries.map((r) => (
                <article
                  key={r.id}
                  className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-arena-charcoal/90 p-6 transition hover:border-red-600/70"
                >
                  <div>
                    <div className="flex items-center gap-4">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-red-600/50 bg-arena-obsidian">
                        <SuperstarCardArt
                          name={r.opponent_name || 'Opponent'}
                          archetype={r.opponent_archetype || 'brawler'}
                          accentColor={r.opponent_accent_color || '#DC2626'}
                          imageUrl={r.opponent_image_url}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="min-w-0">
                        <Badge variant="gold">
                          {r.rivalry_period || `${r.start_year}–${r.end_year || 'Present'}`}
                        </Badge>
                        <p className="mt-1.5 text-xs text-zinc-400">
                          Opponent:{' '}
                          <Link
                            to={r.opponent_slug ? `/superstars/${r.opponent_slug}` : '#'}
                            className="font-bold text-white hover:text-amber-300"
                          >
                            {r.opponent_name || 'Rival'}
                          </Link>
                        </p>
                        <h3 className="mt-0.5 font-arena text-2xl tracking-wider text-white">
                          {r.title}
                        </h3>
                      </div>
                    </div>

                    <p className="mt-4 text-sm leading-relaxed text-zinc-400">{r.summary}</p>
                  </div>

                  <div className="mt-5">
                    <Link
                      to={`/rivalries/${r.slug}`}
                      className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-500"
                    >
                      Explore Rivalry <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No Recorded Rivalries"
              message="No rivalries are currently linked to this superstar."
            />
          )}
        </section>

        {/* CHAMPIONSHIP HISTORY */}
        <section>
          <h2 className="flex items-center gap-2 font-arena text-3xl tracking-wider text-white sm:text-4xl">
            <Trophy className="h-6 w-6 text-amber-400" />
            CHAMPIONSHIP HISTORY ({superstar.reigns?.length || 0})
          </h2>

          {superstar.reigns?.length ? (
            <div className="mt-5 overflow-x-auto rounded-2xl border border-zinc-800 bg-arena-charcoal/90">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-800 bg-arena-obsidian text-[11px] uppercase tracking-widest text-zinc-400">
                  <tr>
                    <th className="px-5 py-3.5">Championship</th>
                    <th className="px-5 py-3.5">Reign #</th>
                    <th className="px-5 py-3.5">Won</th>
                    <th className="px-5 py-3.5">Lost</th>
                    <th className="px-5 py-3.5">Days</th>
                    <th className="px-5 py-3.5">Event Won At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {superstar.reigns.map((reign) => (
                    <tr key={reign.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-4 font-semibold">
                        <Link
                          to={`/championships/${reign.championship_slug}`}
                          className="text-amber-300 hover:underline"
                        >
                          {reign.championship_name}
                        </Link>
                        {reign.is_current && (
                          <span className="ml-2 rounded bg-emerald-950/70 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300 border border-emerald-700/50">
                            Current
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-zinc-300">#{reign.reign_number}</td>
                      <td className="px-5 py-4 text-zinc-300">{formatDate(reign.won_date)}</td>
                      <td className="px-5 py-4 text-zinc-400">
                        {reign.lost_date ? formatDate(reign.lost_date) : 'Active Reign'}
                      </td>
                      <td className="px-5 py-4 font-bold text-amber-400">{reign.days_held}</td>
                      <td className="px-5 py-4 text-zinc-400">{reign.won_at_event_name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="No Championship Reigns"
              message="No championship title reigns have been logged for this competitor."
            />
          )}
        </section>

        {/* CAREER TIMELINE */}
        <section>
          <h2 className="flex items-center gap-2 font-arena text-3xl tracking-wider text-white sm:text-4xl">
            <Award className="h-6 w-6 text-amber-400" />
            CAREER TIMELINE
          </h2>

          {superstar.milestones?.length ? (
            <div className="mt-5 space-y-4 border-l-2 border-red-800/70 pl-6">
              {superstar.milestones.map((ms) => (
                <div
                  key={ms.id}
                  className="relative rounded-2xl border border-zinc-800 bg-arena-charcoal/85 p-5"
                >
                  <span className="absolute -left-[33px] top-6 h-4 w-4 rounded-full border-2 border-red-500 bg-arena-black" />
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="gold">{ms.year_label}</Badge>
                    <Badge variant="crimson">{ms.milestone_type}</Badge>
                    <span className="text-xs text-zinc-400">{formatDate(ms.milestone_date)}</span>
                  </div>
                  <h3 className="mt-2 font-arena text-2xl text-white">{ms.title}</h3>
                  <p className="mt-1 text-sm text-zinc-300">{ms.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-sm text-zinc-500">No career milestones recorded.</p>
          )}
        </section>

        {/* MATCH HISTORY */}
        <section>
          <h2 className="flex items-center gap-2 font-arena text-3xl tracking-wider text-white sm:text-4xl">
            <Calendar className="h-6 w-6 text-red-500" />
            RECORDED MATCH HISTORY ({superstar.matches?.length || 0})
          </h2>

          {superstar.matches?.length ? (
            <div className="mt-5 overflow-x-auto rounded-2xl border border-zinc-800 bg-arena-charcoal/90">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-800 bg-arena-obsidian text-[11px] uppercase tracking-widest text-zinc-400">
                  <tr>
                    <th className="px-5 py-3.5">Event</th>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Opponent</th>
                    <th className="px-5 py-3.5">Match Type</th>
                    <th className="px-5 py-3.5">Winner</th>
                    <th className="px-5 py-3.5">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {superstar.matches.map((m) => (
                    <tr key={m.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-4 font-semibold">
                        <Link
                          to={`/events/${m.event_slug}`}
                          className="text-white hover:text-amber-300"
                        >
                          {m.event_name}
                        </Link>
                      </td>
                      <td className="px-5 py-4 text-zinc-400">{formatDate(m.event_date)}</td>
                      <td className="px-5 py-4 text-zinc-200">
                        {m.opponents?.length ? (
                          m.opponents.map((opp, idx) => (
                            <span key={opp.id}>
                              {idx > 0 && ', '}
                              <Link
                                to={`/superstars/${opp.slug}`}
                                className="hover:text-amber-300 hover:underline"
                              >
                                {opp.name}
                              </Link>
                            </span>
                          ))
                        ) : (
                          'Multi-Competitor'
                        )}
                      </td>
                      <td className="px-5 py-4 text-zinc-300">
                        <span className="font-semibold">{m.match_type}</span>
                        <span className="block text-xs text-zinc-500">
                          <Clock className="mr-1 inline h-3 w-3" />
                          {m.duration_minutes}m &bull; {m.stipulation}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-zinc-200">{m.winner_name || 'N/A'}</td>
                      <td className="px-5 py-4">
                        <Badge variant={m.is_winner ? 'face' : 'heel'}>
                          {m.is_winner ? 'Win' : 'Loss'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="No Recorded Matches"
              message="No matches have been logged for this superstar yet."
            />
          )}
        </section>

        {superstar.source_references && (
          <section className="rounded-2xl border border-zinc-800 bg-arena-charcoal/80 p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
              Historical Sources &amp; Archival Verification
            </p>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">
              {superstar.source_references}
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
