const { query } = require('../config/database');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

async function getEras(req, res, next) {
  try {
    const { rows } = await query(
      `SELECT e.*,
              (SELECT COUNT(*)::int FROM superstars s WHERE s.era_id = e.id) AS superstar_count,
              (SELECT COUNT(*)::int FROM rivalries r WHERE r.era_id = e.id) AS rivalry_count,
              (SELECT COUNT(*)::int FROM events ev WHERE ev.era_id = e.id) AS event_count
       FROM eras e
       ORDER BY e.sort_order ASC, e.start_year ASC`
    );

    return res.json({ success: true, data: rows });
  } catch (err) {
    return next(err);
  }
}

async function getHomeData(req, res, next) {
  try {
    const [
      statsRes,
      featuredRivalriesRes,
      featuredSuperstarsRes,
      featuredEventsRes,
      championshipsRes,
      latestStoriesRes,
      erasRes,
    ] = await Promise.all([
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM superstars WHERE is_published = TRUE AND verification_status = 'verified') AS superstars_count,
          (SELECT COUNT(*)::int FROM superstars WHERE is_published = TRUE AND verification_status = 'verified' AND gender = 'Male') AS male_superstars_count,
          (SELECT COUNT(*)::int FROM superstars WHERE is_published = TRUE AND verification_status = 'verified' AND gender = 'Female') AS female_superstars_count,
          (SELECT COUNT(*)::int FROM rivalries WHERE is_published = TRUE AND verification_status = 'verified') AS rivalries_count,
          (SELECT COUNT(*)::int FROM events WHERE is_published = TRUE AND verification_status = 'verified') AS events_count,
          (SELECT COUNT(*)::int FROM championships WHERE is_published = TRUE AND verification_status = 'verified') AS championships_count,
          (SELECT COUNT(*)::int FROM matches WHERE is_published = TRUE AND verification_status = 'verified') AS matches_count,
          (SELECT COUNT(*)::int FROM stories WHERE status = 'published' AND verification_status = 'verified') AS stories_count,
          (SELECT COALESCE(SUM(attendance), 0)::bigint FROM events WHERE is_published = TRUE AND verification_status = 'verified') AS total_attendance
      `),
      query(`
        SELECT r.*, e.name AS era_name, e.years_label AS era_years,
          COALESCE(
            json_agg(
              json_build_object(
                'id', s.id,
                'slug', s.slug,
                'name', s.name,
                'moniker', s.moniker,
                'alignment', s.alignment,
                'archetype', s.archetype,
                'accent_color', s.accent_color,
                'image_url', s.image_url,
                'side', rp.side,
                'role_label', rp.role_label
              ) ORDER BY rp.side ASC
            ) FILTER (WHERE s.id IS NOT NULL),
            '[]'
          ) AS participants,
          (SELECT COUNT(*)::int FROM matches m WHERE m.rivalry_id = r.id AND m.is_published = TRUE) AS match_count
        FROM rivalries r
        LEFT JOIN eras e ON e.id = r.era_id
        LEFT JOIN rivalry_participants rp ON rp.rivalry_id = r.id
        LEFT JOIN superstars s ON s.id = rp.superstar_id
        WHERE r.is_published = TRUE AND r.verification_status = 'verified'
        GROUP BY r.id, e.name, e.years_label
        ORDER BY r.featured DESC, r.intensity_rating DESC, r.id ASC
        LIMIT 4
      `),
      query(`
        SELECT s.*, e.name AS era_name, e.years_label AS era_years,
          (SELECT COUNT(*)::int FROM championship_reigns cr WHERE cr.superstar_id = s.id AND cr.verification_status = 'verified') AS total_reigns,
          (SELECT COUNT(*)::int FROM championship_reigns cr WHERE cr.superstar_id = s.id AND cr.is_current = TRUE AND cr.verification_status = 'verified') AS active_titles_count
        FROM superstars s
        LEFT JOIN eras e ON e.id = s.era_id
        WHERE s.is_published = TRUE AND s.verification_status = 'verified'
        ORDER BY s.featured DESC, s.id ASC
        LIMIT 8
      `),
      query(`
        SELECT ev.*, e.name AS era_name,
          (SELECT COUNT(*)::int FROM matches m WHERE m.event_id = ev.id AND m.is_published = TRUE) AS match_count,
          COALESCE(
            (
              SELECT json_agg(
                json_build_object(
                  'id', m.id,
                  'match_type', m.match_type,
                  'stipulation', m.stipulation,
                  'rating', m.rating
                ) ORDER BY m.match_order DESC
              )
              FROM (
                SELECT id, match_type, stipulation, rating, match_order
                FROM matches
                WHERE event_id = ev.id AND is_published = TRUE AND verification_status = 'verified'
                ORDER BY match_order DESC
                LIMIT 3
              ) m
            ),
            '[]'
          ) AS featured_matches
        FROM events ev
        LEFT JOIN eras e ON e.id = ev.era_id
        WHERE ev.is_published = TRUE AND ev.verification_status = 'verified'
        ORDER BY ev.featured DESC, ev.event_date DESC
        LIMIT 4
      `),
      query(`
        SELECT c.*,
          cr.reign_number AS current_reign_number,
          cr.won_date AS current_won_date,
          cr.days_held AS current_days_held,
          s.id AS current_champion_id,
          s.slug AS current_champion_slug,
          s.name AS current_champion_name,
          s.moniker AS current_champion_moniker,
          (SELECT COUNT(*)::int FROM championship_reigns r2 WHERE r2.championship_id = c.id AND r2.verification_status = 'verified') AS total_reigns,
          (SELECT MAX(r3.days_held)::int FROM championship_reigns r3 WHERE r3.championship_id = c.id AND r3.verification_status = 'verified') AS longest_reign_days
        FROM championships c
        LEFT JOIN LATERAL (
          SELECT * FROM championship_reigns
          WHERE championship_id = c.id AND is_current = TRUE AND verification_status = 'verified'
          ORDER BY won_date DESC
          LIMIT 1
        ) cr ON TRUE
        LEFT JOIN superstars s ON s.id = cr.superstar_id
        WHERE c.is_published = TRUE AND c.verification_status = 'verified'
        ORDER BY c.prestige_score DESC, c.status ASC
        LIMIT 6
      `),
      query(`
        SELECT id, slug, title, category, excerpt, author, read_time_minutes, cover_image, published_at
        FROM stories
        WHERE status = 'published' AND verification_status = 'verified'
        ORDER BY featured DESC, published_at DESC
        LIMIT 4
      `),
      query('SELECT * FROM eras ORDER BY sort_order ASC'),
    ]);

    return res.json({
      success: true,
      data: {
        stats: statsRes.rows[0],
        featuredRivalries: featuredRivalriesRes.rows,
        featuredSuperstars: featuredSuperstarsRes.rows,
        featuredEvents: featuredEventsRes.rows,
        championships: championshipsRes.rows,
        latestStories: latestStoriesRes.rows,
        eras: erasRes.rows,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getAboutData(req, res, next) {
  try {
    const [statsRes, erasRes, topMatchRes] = await Promise.all([
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM superstars WHERE is_published = TRUE AND verification_status = 'verified') AS superstars_count,
          (SELECT COUNT(*)::int FROM superstars WHERE is_published = TRUE AND verification_status = 'verified' AND gender = 'Male') AS male_superstars_count,
          (SELECT COUNT(*)::int FROM superstars WHERE is_published = TRUE AND verification_status = 'verified' AND gender = 'Female') AS female_superstars_count,
          (SELECT COUNT(*)::int FROM rivalries WHERE is_published = TRUE AND verification_status = 'verified') AS rivalries_count,
          (SELECT COUNT(*)::int FROM events WHERE is_published = TRUE AND verification_status = 'verified') AS events_count,
          (SELECT COUNT(*)::int FROM championships WHERE is_published = TRUE AND verification_status = 'verified') AS championships_count,
          (SELECT COUNT(*)::int FROM matches WHERE is_published = TRUE AND verification_status = 'verified') AS matches_count,
          (SELECT COUNT(*)::int FROM championship_reigns WHERE verification_status = 'verified') AS reigns_count,
          (SELECT COALESCE(SUM(attendance), 0)::bigint FROM events WHERE is_published = TRUE AND verification_status = 'verified') AS total_attendance
      `),
      query(`
        SELECT e.*,
          (SELECT COUNT(*)::int FROM superstars s WHERE s.era_id = e.id AND s.is_published = TRUE AND s.verification_status = 'verified') AS superstar_count,
          (SELECT COUNT(*)::int FROM events ev WHERE ev.era_id = e.id AND ev.is_published = TRUE AND ev.verification_status = 'verified') AS event_count,
          (SELECT COUNT(*)::int FROM rivalries r WHERE r.era_id = e.id AND r.is_published = TRUE AND r.verification_status = 'verified') AS rivalry_count
        FROM eras e
        ORDER BY e.sort_order ASC
      `),
      query(`
        SELECT m.id, m.match_type, m.stipulation, m.rating, m.duration_minutes,
               ev.name AS event_name, ev.slug AS event_slug, ev.event_date
        FROM matches m
        JOIN events ev ON ev.id = m.event_id
        WHERE m.is_published = TRUE AND m.verification_status = 'verified' AND ev.is_published = TRUE
        ORDER BY m.rating DESC, ev.event_date DESC
        LIMIT 3
      `),
    ]);

    return res.json({
      success: true,
      data: {
        stats: statsRes.rows[0],
        eras: erasRes.rows,
        classicMatches: topMatchRes.rows,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function globalSearch(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();
    const type = String(req.query.type || 'all').toLowerCase();
    const { page, limit, offset } = parsePagination(req.query, 12, 50);

    if (!q) {
      return res.json({
        success: true,
        data: {
          query: '',
          superstars: [],
          rivalries: [],
          events: [],
          championships: [],
          totalResults: 0,
        },
        pagination: buildPaginationMeta(page, limit, 0),
      });
    }

    const pattern = `%${q}%`;

    const fetchSuperstars =
      type === 'all' || type === 'superstars'
        ? query(
            `SELECT s.id, s.slug, s.name, s.moniker, s.alignment, s.status, s.division, s.gender,
                    s.finisher, s.archetype, s.accent_color, s.image_url, s.career_period, e.name AS era_name
             FROM superstars s
             LEFT JOIN eras e ON e.id = s.era_id
             WHERE (s.is_published = TRUE AND s.verification_status = 'verified')
               AND (s.name ILIKE $1 OR s.moniker ILIKE $1 OR s.finisher ILIKE $1 OR s.hometown ILIKE $1 OR s.bio ILIKE $1)
             ORDER BY s.featured DESC, s.id ASC
             LIMIT $2 OFFSET $3`,
            [pattern, limit, type === 'superstars' ? offset : 0]
          )
        : Promise.resolve({ rows: [] });

    const fetchRivalries =
      type === 'all' || type === 'rivalries'
        ? query(
            `SELECT r.id, r.slug, r.title, r.subtitle, r.status, r.intensity_rating, r.start_year, r.end_year, r.rivalry_period,
                    e.name AS era_name
             FROM rivalries r
             LEFT JOIN eras e ON e.id = r.era_id
             WHERE (r.is_published = TRUE AND r.verification_status = 'verified')
               AND (r.title ILIKE $1 OR r.subtitle ILIKE $1 OR r.summary ILIKE $1)
             ORDER BY r.intensity_rating DESC, r.start_year DESC
             LIMIT $2 OFFSET $3`,
            [pattern, limit, type === 'rivalries' ? offset : 0]
          )
        : Promise.resolve({ rows: [] });

    const fetchEvents =
      type === 'all' || type === 'events'
        ? query(
            `SELECT ev.id, ev.slug, ev.name, ev.tagline, ev.event_type, ev.event_date,
                    ev.venue, ev.city, ev.attendance, ev.poster_theme, ev.poster_url, e.name AS era_name
             FROM events ev
             LEFT JOIN eras e ON e.id = ev.era_id
             WHERE (ev.is_published = TRUE AND ev.verification_status = 'verified')
               AND (ev.name ILIKE $1 OR ev.tagline ILIKE $1 OR ev.venue ILIKE $1 OR ev.city ILIKE $1 OR ev.summary ILIKE $1)
             ORDER BY ev.event_date DESC
             LIMIT $2 OFFSET $3`,
            [pattern, limit, type === 'events' ? offset : 0]
          )
        : Promise.resolve({ rows: [] });

    const fetchChampionships =
      type === 'all' || type === 'championships'
        ? query(
            `SELECT c.id, c.slug, c.name, c.short_name, c.division, c.status, c.belt_tier, c.prestige_score
             FROM championships c
             WHERE (c.is_published = TRUE AND c.verification_status = 'verified')
               AND (c.name ILIKE $1 OR c.division ILIKE $1 OR c.description ILIKE $1)
             ORDER BY c.prestige_score DESC
             LIMIT $2 OFFSET $3`,
            [pattern, limit, type === 'championships' ? offset : 0]
          )
        : Promise.resolve({ rows: [] });

    const [supRes, rivRes, evRes, chRes] = await Promise.all([
      fetchSuperstars,
      fetchRivalries,
      fetchEvents,
      fetchChampionships,
    ]);

    const totalResults =
      supRes.rows.length + rivRes.rows.length + evRes.rows.length + chRes.rows.length;

    return res.json({
      success: true,
      data: {
        query: q,
        superstars: supRes.rows,
        rivalries: rivRes.rows,
        events: evRes.rows,
        championships: chRes.rows,
        totalResults,
      },
      pagination: buildPaginationMeta(page, limit, totalResults),
    });
  } catch (err) {
    return next(err);
  }
}

async function getAdminStats(req, res, next) {
  try {
    const { rows } = await query(`
      SELECT
        (SELECT COUNT(*)::int FROM superstars) AS superstars,
        (SELECT COUNT(*)::int FROM superstars WHERE gender = 'Male') AS male_superstars,
        (SELECT COUNT(*)::int FROM superstars WHERE gender = 'Female') AS female_superstars,
        (SELECT COUNT(*)::int FROM rivalries) AS rivalries,
        (SELECT COUNT(*)::int FROM events) AS events,
        (SELECT COUNT(*)::int FROM matches) AS matches,
        (SELECT COUNT(*)::int FROM championships) AS championships,
        (SELECT COUNT(*)::int FROM championship_reigns) AS reigns,
        (SELECT COUNT(*)::int FROM stories) AS stories,
        (SELECT COUNT(*)::int FROM stories WHERE status = 'draft') AS draft_stories,
        (SELECT COUNT(*)::int FROM media_records) AS media,
        (SELECT COUNT(*)::int FROM contact_messages) AS total_messages,
        (SELECT COUNT(*)::int FROM contact_messages WHERE status = 'unread') AS unread_messages
    `);

    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    return next(err);
  }
}

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function getSitemapXml(req, res, next) {
  try {
    const siteUrl = (process.env.SITE_URL || 'https://rawiswar.com').replace(/\/+$/, '');
    const [supsRes, rivsRes, evsRes, champsRes, storiesRes] = await Promise.all([
      query(`SELECT slug, updated_at FROM superstars WHERE is_published = TRUE AND verification_status = 'verified' ORDER BY id ASC`),
      query(`SELECT slug, updated_at FROM rivalries WHERE is_published = TRUE AND verification_status = 'verified' ORDER BY id ASC`),
      query(`SELECT slug, updated_at FROM events WHERE is_published = TRUE AND verification_status = 'verified' ORDER BY event_date DESC`),
      query(`SELECT slug, updated_at FROM championships WHERE is_published = TRUE AND verification_status = 'verified' ORDER BY id ASC`),
      query(`SELECT slug, published_at FROM stories WHERE status = 'published' AND verification_status = 'verified' ORDER BY published_at DESC`),
    ]);

    const staticUrls = [
      { loc: '/', priority: '1.0', changefreq: 'daily' },
      { loc: '/superstars', priority: '0.9', changefreq: 'weekly' },
      { loc: '/rivalries', priority: '0.9', changefreq: 'weekly' },
      { loc: '/events', priority: '0.8', changefreq: 'weekly' },
      { loc: '/championships', priority: '0.8', changefreq: 'weekly' },
      { loc: '/stories', priority: '0.8', changefreq: 'weekly' },
      { loc: '/about', priority: '0.6', changefreq: 'monthly' },
      { loc: '/contact', priority: '0.5', changefreq: 'monthly' },
    ];

    const dynamicUrls = [
      ...supsRes.rows.map((r) => ({ loc: `/superstars/${r.slug}`, lastmod: r.updated_at, priority: '0.85', changefreq: 'monthly' })),
      ...rivsRes.rows.map((r) => ({ loc: `/rivalries/${r.slug}`, lastmod: r.updated_at, priority: '0.85', changefreq: 'monthly' })),
      ...evsRes.rows.map((r) => ({ loc: `/events/${r.slug}`, lastmod: r.updated_at, priority: '0.75', changefreq: 'monthly' })),
      ...champsRes.rows.map((r) => ({ loc: `/championships/${r.slug}`, lastmod: r.updated_at, priority: '0.75', changefreq: 'monthly' })),
      ...storiesRes.rows.map((r) => ({ loc: `/stories/${r.slug}`, lastmod: r.published_at, priority: '0.75', changefreq: 'monthly' })),
    ];

    const allEntries = [...staticUrls, ...dynamicUrls]
      .map((entry) => {
        const lastmodTag = entry.lastmod
          ? `<lastmod>${new Date(entry.lastmod).toISOString().slice(0, 10)}</lastmod>`
          : '';
        return `  <url><loc>${escapeXml(`${siteUrl}${entry.loc}`)}</loc>${lastmodTag}<changefreq>${entry.changefreq}</changefreq><priority>${entry.priority}</priority></url>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allEntries}\n</urlset>\n`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(200).send(xml);
  } catch (err) {
    return next(err);
  }
}

function getRobotsTxt(req, res) {
  const siteUrl = (process.env.SITE_URL || 'https://rawiswar.com').replace(/\/+$/, '');
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin/login',
    'Disallow: /api/',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    '',
  ].join('\n');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  return res.status(200).send(body);
}

module.exports = {
  getEras,
  getHomeData,
  getAboutData,
  globalSearch,
  getAdminStats,
  getSitemapXml,
  getRobotsTxt,
};
