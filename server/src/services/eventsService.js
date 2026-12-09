const { query } = require('../config/database');
const { generateUniqueSlug } = require('../utils/slugify');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

async function getEvents(queryParams) {
  const { page, limit, offset } = parsePagination(queryParams, 8, 50);
  const { search, era, event_type, year, includeUnverified } = queryParams;

  const conditions = [];
  if (!includeUnverified) {
    conditions.push(`ev.is_published = TRUE AND ev.verification_status = 'verified'`);
  }
  const params = [];

  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    conditions.push(
      `(ev.name ILIKE $${params.length} OR ev.tagline ILIKE $${params.length} OR ev.venue ILIKE $${params.length} OR ev.city ILIKE $${params.length})`
    );
  }
  if (era && era !== 'all') {
    params.push(era);
    conditions.push(`e.slug = $${params.length}`);
  }
  if (event_type && event_type !== 'all') {
    params.push(event_type);
    conditions.push(`ev.event_type = $${params.length}`);
  }
  if (year && year !== 'all') {
    params.push(Number(year));
    conditions.push(`EXTRACT(YEAR FROM ev.event_date) = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRes = await query(
    `SELECT COUNT(*)::int AS total FROM events ev LEFT JOIN eras e ON e.id = ev.era_id ${whereClause}`,
    params
  );

  const dataParams = [...params, limit, offset];
  const { rows } = await query(
    `SELECT ev.*, e.name AS era_name, e.slug AS era_slug, e.years_label AS era_years,
            (SELECT COUNT(*)::int FROM matches m WHERE m.event_id = ev.id) AS match_count,
            (SELECT MAX(m.rating) FROM matches m WHERE m.event_id = ev.id) AS top_match_rating,
            fm.match_type AS featured_match_type,
            fm.stipulation AS featured_match_stipulation,
            fm.rating AS featured_match_rating,
            fm.participants_label AS featured_match_participants
     FROM events ev
     LEFT JOIN eras e ON e.id = ev.era_id
     LEFT JOIN LATERAL (
       SELECT m.id, m.match_type, m.stipulation, m.rating,
              STRING_AGG(s.name, ' vs. ' ORDER BY mp.team_number ASC) AS participants_label
       FROM matches m
       LEFT JOIN match_participants mp ON mp.match_id = m.id
       LEFT JOIN superstars s ON s.id = mp.superstar_id
       WHERE m.event_id = ev.id
       GROUP BY m.id
       ORDER BY m.match_order DESC, m.id ASC
       LIMIT 1
     ) fm ON TRUE
     ${whereClause}
     ORDER BY ev.event_date DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return {
    data: rows,
    pagination: buildPaginationMeta(page, limit, countRes.rows[0].total),
  };
}

async function findEventBySlug(slug, includeUnverified = false) {
  const verifiedClause = includeUnverified
    ? ''
    : `AND ev.is_published = TRUE AND ev.verification_status = 'verified'`;
  const { rows } = await query(
    `SELECT ev.*, e.name AS era_name, e.slug AS era_slug, e.years_label AS era_years
     FROM events ev
     LEFT JOIN eras e ON e.id = ev.era_id
     WHERE ev.slug = $1 ${verifiedClause}
     LIMIT 1`,
    [slug]
  );
  return rows[0] || null;
}

async function getEventMatchesById(eventId) {
  const { rows } = await query(
    `SELECT m.*,
            c.name AS championship_name, c.slug AS championship_slug, c.short_name AS championship_short,
            r.slug AS rivalry_slug, r.title AS rivalry_title,
            w.id AS winner_id, w.slug AS winner_slug, w.name AS winner_name,
            COALESCE(
              json_agg(
                json_build_object(
                  'id', s.id, 'slug', s.slug, 'name', s.name, 'moniker', s.moniker,
                  'alignment', s.alignment, 'archetype', s.archetype, 'accent_color', s.accent_color,
                  'team_number', mp.team_number, 'is_winner', mp.is_winner
                ) ORDER BY mp.team_number ASC
              ) FILTER (WHERE s.id IS NOT NULL),
              '[]'
            ) AS participants
     FROM matches m
     LEFT JOIN championships c ON c.id = m.championship_id
     LEFT JOIN rivalries r ON r.id = m.rivalry_id
     LEFT JOIN superstars w ON w.id = m.winner_id
     LEFT JOIN match_participants mp ON mp.match_id = m.id
     LEFT JOIN superstars s ON s.id = mp.superstar_id
     WHERE m.event_id = $1
     GROUP BY m.id, c.name, c.slug, c.short_name, r.slug, r.title, w.id, w.slug, w.name
     ORDER BY m.match_order DESC, m.id ASC`,
    [eventId]
  );
  return rows;
}

async function getEventDetailBySlug(slug, includeUnverified = false) {
  const event = await findEventBySlug(slug, includeUnverified);
  if (!event) return null;

  const [matches, relatedRivalriesRes] = await Promise.all([
    getEventMatchesById(event.id),
    query(
      `SELECT DISTINCT r.id, r.slug, r.title, r.subtitle, r.rivalry_period, r.status, r.intensity_rating, r.summary
       FROM matches m
       JOIN rivalries r ON r.id = m.rivalry_id
       WHERE m.event_id = $1`,
      [event.id]
    ),
  ]);

  const championshipMatches = matches.filter((m) => Boolean(m.championship_id || m.title_on_line));

  return {
    ...event,
    matches,
    championshipMatches,
    relatedRivalries: relatedRivalriesRes.rows,
  };
}

async function createEventRecord(payload) {
  const {
    name,
    tagline = '',
    event_type = 'Pay-Per-View',
    event_date,
    venue,
    city,
    country = 'USA',
    attendance = 15000,
    era_id = null,
    summary,
    historical_significance = '',
    poster_theme = 'crimson',
    poster_url = null,
    featured = false,
    source_references = '',
    verification_status = 'verified',
    is_published,
  } = payload;

  const normalizedVerStatus =
    verification_status === 'pending_verification' ? 'pending_verification' : 'verified';
  const normalizedPublished =
    normalizedVerStatus === 'pending_verification'
      ? false
      : is_published !== undefined
      ? Boolean(is_published)
      : true;

  const slug = await generateUniqueSlug('events', name);
  const { rows } = await query(
    `INSERT INTO events
      (slug, name, tagline, event_type, event_date, venue, city, country, attendance, era_id, summary, historical_significance, poster_theme, poster_url, featured, source_references, verification_status, is_published)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
     RETURNING *`,
    [
      slug, name.trim(), tagline.trim(), event_type, event_date, venue.trim(), city.trim(),
      country.trim(), Number(attendance), era_id ? Number(era_id) : null, summary.trim(),
      historical_significance.trim(), poster_theme, poster_url, Boolean(featured),
      String(source_references || '').trim(), normalizedVerStatus, normalizedPublished,
    ]
  );
  return rows[0];
}

async function updateEventRecord(id, body) {
  const existing = await query('SELECT * FROM events WHERE id = $1', [id]);
  if (existing.rows.length === 0) return null;

  const current = existing.rows[0];
  const nextName = body.name ? body.name.trim() : current.name;
  const nextSlug =
    body.name && body.name.trim() !== current.name
      ? await generateUniqueSlug('events', nextName, current.id)
      : current.slug;

  const nextVerStatus =
    body.verification_status !== undefined
      ? body.verification_status === 'pending_verification'
        ? 'pending_verification'
        : 'verified'
      : current.verification_status;
  const nextPublished =
    nextVerStatus === 'pending_verification'
      ? false
      : body.is_published !== undefined
      ? Boolean(body.is_published)
      : current.is_published;

  const { rows } = await query(
    `UPDATE events SET
      slug = $1, name = $2, tagline = $3, event_type = $4, event_date = $5,
      venue = $6, city = $7, country = $8, attendance = $9, era_id = $10,
      summary = $11, historical_significance = $12, poster_theme = $13, poster_url = $14,
      featured = $15, source_references = $16, verification_status = $17, is_published = $18,
      updated_at = CURRENT_TIMESTAMP
     WHERE id = $19
     RETURNING *`,
    [
      nextSlug, nextName,
      body.tagline !== undefined ? body.tagline.trim() : current.tagline,
      body.event_type !== undefined ? body.event_type : current.event_type,
      body.event_date !== undefined ? body.event_date : current.event_date,
      body.venue !== undefined ? body.venue.trim() : current.venue,
      body.city !== undefined ? body.city.trim() : current.city,
      body.country !== undefined ? body.country.trim() : current.country,
      body.attendance !== undefined ? Number(body.attendance) : current.attendance,
      body.era_id !== undefined ? (body.era_id ? Number(body.era_id) : null) : current.era_id,
      body.summary !== undefined ? body.summary.trim() : current.summary,
      body.historical_significance !== undefined
        ? body.historical_significance.trim()
        : current.historical_significance,
      body.poster_theme !== undefined ? body.poster_theme : current.poster_theme,
      body.poster_url !== undefined ? body.poster_url : current.poster_url,
      body.featured !== undefined ? Boolean(body.featured) : current.featured,
      body.source_references !== undefined ? String(body.source_references || '').trim() : current.source_references,
      nextVerStatus,
      nextPublished,
      id,
    ]
  );
  return rows[0];
}

async function deleteEventRecord(id) {
  const { rows } = await query('DELETE FROM events WHERE id = $1 RETURNING id, name', [id]);
  return rows[0] || null;
}

module.exports = {
  getEvents,
  findEventBySlug,
  getEventMatchesById,
  getEventDetailBySlug,
  createEventRecord,
  updateEventRecord,
  deleteEventRecord,
};
