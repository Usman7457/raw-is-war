const { query, withTransaction } = require('../config/database');
const { generateUniqueSlug } = require('../utils/slugify');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

async function getRivalries(queryParams) {
  const { page, limit, offset } = parsePagination(queryParams, 6, 50);
  const { search, era, status, includeUnverified } = queryParams;

  const conditions = [];
  if (!includeUnverified) {
    conditions.push(`r.is_published = TRUE AND r.verification_status = 'verified'`);
  }
  const params = [];

  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    conditions.push(
      `(r.title ILIKE $${params.length} OR r.subtitle ILIKE $${params.length} OR r.summary ILIKE $${params.length})`
    );
  }
  if (era && era !== 'all') {
    params.push(era);
    conditions.push(`e.slug = $${params.length}`);
  }
  if (status && status !== 'all') {
    params.push(status);
    conditions.push(`r.status = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRes = await query(
    `SELECT COUNT(*)::int AS total FROM rivalries r LEFT JOIN eras e ON e.id = r.era_id ${whereClause}`,
    params
  );

  const dataParams = [...params, limit, offset];
  const { rows } = await query(
    `SELECT r.*, e.name AS era_name, e.slug AS era_slug, e.years_label AS era_years,
      COALESCE(
        json_agg(
          json_build_object(
            'id', s.id, 'slug', s.slug, 'name', s.name, 'moniker', s.moniker,
            'alignment', s.alignment, 'archetype', s.archetype,
            'accent_color', s.accent_color, 'image_url', s.image_url,
            'side', rp.side, 'role_label', rp.role_label
          ) ORDER BY rp.side ASC
        ) FILTER (WHERE s.id IS NOT NULL),
        '[]'
      ) AS participants,
      (SELECT COUNT(*)::int FROM matches m WHERE m.rivalry_id = r.id) AS match_count,
      (SELECT COUNT(*)::int FROM rivalry_moments rm WHERE rm.rivalry_id = r.id) AS moment_count
     FROM rivalries r
     LEFT JOIN eras e ON e.id = r.era_id
     LEFT JOIN rivalry_participants rp ON rp.rivalry_id = r.id
     LEFT JOIN superstars s ON s.id = rp.superstar_id
     ${whereClause}
     GROUP BY r.id, e.name, e.slug, e.years_label
     ORDER BY r.featured DESC, r.intensity_rating DESC, r.start_year DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return {
    data: rows,
    pagination: buildPaginationMeta(page, limit, countRes.rows[0].total),
  };
}

async function getFeaturedRivalries(limit = 4) {
  const safeLimit = Math.min(12, Math.max(1, Number(limit) || 4));
  const { rows } = await query(
    `SELECT r.*, e.name AS era_name, e.years_label AS era_years,
      COALESCE(
        json_agg(
          json_build_object(
            'id', s.id, 'slug', s.slug, 'name', s.name, 'moniker', s.moniker,
            'alignment', s.alignment, 'archetype', s.archetype,
            'accent_color', s.accent_color, 'image_url', s.image_url,
            'side', rp.side, 'role_label', rp.role_label
          ) ORDER BY rp.side ASC
        ) FILTER (WHERE s.id IS NOT NULL),
        '[]'
      ) AS participants,
      (SELECT COUNT(*)::int FROM matches m WHERE m.rivalry_id = r.id) AS match_count
     FROM rivalries r
     LEFT JOIN eras e ON e.id = r.era_id
     LEFT JOIN rivalry_participants rp ON rp.rivalry_id = r.id
     LEFT JOIN superstars s ON s.id = rp.superstar_id
     WHERE r.featured = TRUE AND r.is_published = TRUE AND r.verification_status = 'verified'
     GROUP BY r.id, e.name, e.years_label
     ORDER BY r.intensity_rating DESC, r.id ASC
     LIMIT $1`,
    [safeLimit]
  );
  return rows;
}

async function findRivalryBySlug(slug, includeUnverified = false) {
  const verifiedClause = includeUnverified
    ? ''
    : `AND r.is_published = TRUE AND r.verification_status = 'verified'`;
  const { rows } = await query(
    `SELECT r.*, e.name AS era_name, e.slug AS era_slug, e.years_label AS era_years
     FROM rivalries r
     LEFT JOIN eras e ON e.id = r.era_id
     WHERE r.slug = $1 ${verifiedClause}
     LIMIT 1`,
    [slug]
  );
  return rows[0] || null;
}

async function getRivalryTimelineById(rivalryId) {
  const { rows } = await query(
    `SELECT rm.*, ev.slug AS event_slug, ev.name AS event_name
     FROM rivalry_moments rm
     LEFT JOIN events ev ON ev.id = rm.event_id
     WHERE rm.rivalry_id = $1
     ORDER BY rm.moment_date ASC, rm.significance_order ASC`,
    [rivalryId]
  );
  return rows;
}

async function getRivalryMatchesById(rivalryId) {
  const { rows } = await query(
    `SELECT m.*, ev.slug AS event_slug, ev.name AS event_name, ev.event_date, ev.venue, ev.city,
            c.name AS championship_name, c.slug AS championship_slug,
            w.name AS winner_name, w.slug AS winner_slug,
            COALESCE(
              json_agg(
                json_build_object(
                  'id', s.id, 'slug', s.slug, 'name', s.name, 'is_winner', mp.is_winner
                ) ORDER BY mp.team_number ASC
              ) FILTER (WHERE s.id IS NOT NULL),
              '[]'
            ) AS participants
     FROM matches m
     JOIN events ev ON ev.id = m.event_id
     LEFT JOIN championships c ON c.id = m.championship_id
     LEFT JOIN superstars w ON w.id = m.winner_id
     LEFT JOIN match_participants mp ON mp.match_id = m.id
     LEFT JOIN superstars s ON s.id = mp.superstar_id
     WHERE m.rivalry_id = $1
     GROUP BY m.id, ev.slug, ev.name, ev.event_date, ev.venue, ev.city, c.name, c.slug, w.name, w.slug
     ORDER BY ev.event_date ASC, m.match_order ASC`,
    [rivalryId]
  );
  return rows;
}

async function getRivalryDetailBySlug(slug, includeUnverified = false) {
  const rivalry = await findRivalryBySlug(slug, includeUnverified);
  if (!rivalry) return null;

  const [participantsRes, moments, matches, storiesRes] = await Promise.all([
    query(
      `SELECT s.*, rp.side, rp.role_label,
              (SELECT COUNT(*)::int FROM championship_reigns cr WHERE cr.superstar_id = s.id) AS total_reigns
       FROM rivalry_participants rp
       JOIN superstars s ON s.id = rp.superstar_id
       WHERE rp.rivalry_id = $1
       ORDER BY rp.side ASC`,
      [rivalry.id]
    ),
    getRivalryTimelineById(rivalry.id),
    getRivalryMatchesById(rivalry.id),
    query(
      `SELECT id, slug, title, category, excerpt, author, read_time_minutes, cover_image, published_at
       FROM stories ORDER BY featured DESC, published_at DESC LIMIT 4`
    ),
  ]);

  const participantNames = participantsRes.rows.map((p) => p.name.toLowerCase());
  const relatedStories = storiesRes.rows
    .map((st) => {
      const hay = `${st.title} ${st.excerpt}`.toLowerCase();
      const hits = participantNames.filter((n) =>
        n.split(' ').some((w) => w.length > 3 && hay.includes(w))
      ).length;
      return { ...st, _hits: hits };
    })
    .sort((a, b) => b._hits - a._hits)
    .slice(0, 3)
    .map(({ _hits, ...rest }) => rest);

  return {
    ...rivalry,
    participants: participantsRes.rows,
    moments,
    matches,
    relatedStories,
  };
}

async function createRivalryRecord(payload) {
  const {
    title,
    subtitle = '',
    rivalry_period = '',
    start_date = null,
    end_date = null,
    banner_image_url = null,
    era_id = null,
    start_year,
    end_year = null,
    status = 'Classic',
    intensity_rating = 9,
    summary,
    historical_background = '',
    how_it_started = '',
    reason_behind_rivalry = '',
    important_confrontations = '',
    championship_implications = '',
    turning_points = '',
    how_it_ended = '',
    outcome = '',
    legacy_impact = '',
    featured = false,
    source_references = '',
    verification_status = 'verified',
    is_published,
    participants = [],
    moments = [],
  } = payload;

  const normalizedVerStatus =
    verification_status === 'pending_verification' ? 'pending_verification' : 'verified';
  const normalizedPublished =
    normalizedVerStatus === 'pending_verification'
      ? false
      : is_published !== undefined
      ? Boolean(is_published)
      : true;

  const slug = await generateUniqueSlug('rivalries', title);

  return withTransaction(async (client) => {
    const rivRes = await client.query(
      `INSERT INTO rivalries
        (slug, title, subtitle, rivalry_period, start_date, end_date, banner_image_url,
         era_id, start_year, end_year, status, intensity_rating, summary,
         historical_background, how_it_started, reason_behind_rivalry, important_confrontations,
         championship_implications, turning_points, how_it_ended, outcome, legacy_impact, featured,
         source_references, verification_status, is_published)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26)
       RETURNING *`,
      [
        slug, title.trim(), subtitle.trim(),
        rivalry_period.trim() || `${Number(start_year)}–${end_year || 'Present'}`,
        start_date || null, end_date || null, banner_image_url || null,
        era_id ? Number(era_id) : null, Number(start_year), end_year ? Number(end_year) : null,
        status, Number(intensity_rating), summary.trim(),
        historical_background.trim(), how_it_started.trim(), reason_behind_rivalry.trim(),
        important_confrontations.trim(), championship_implications.trim(), turning_points.trim(),
        how_it_ended.trim(), outcome.trim(), legacy_impact.trim(), Boolean(featured),
        String(source_references || '').trim(), normalizedVerStatus, normalizedPublished,
      ]
    );
    const rivalry = rivRes.rows[0];

    for (const p of participants) {
      if (p?.superstar_id) {
        await client.query(
          `INSERT INTO rivalry_participants (rivalry_id, superstar_id, side, role_label)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (rivalry_id, superstar_id) DO NOTHING`,
          [rivalry.id, Number(p.superstar_id), p.side || 'A', p.role_label || 'Rival']
        );
      }
    }

    for (let idx = 0; idx < moments.length; idx++) {
      const m = moments[idx];
      if (m?.title && m?.moment_date && m?.description) {
        await client.query(
          `INSERT INTO rivalry_moments (rivalry_id, event_id, moment_date, title, description, significance_order)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            rivalry.id, m.event_id ? Number(m.event_id) : null, m.moment_date,
            m.title.trim(), m.description.trim(), m.significance_order ? Number(m.significance_order) : idx + 1,
          ]
        );
      }
    }
    return rivalry;
  });
}

async function updateRivalryRecord(id, body) {
  return withTransaction(async (client) => {
    const existing = await client.query('SELECT * FROM rivalries WHERE id = $1', [id]);
    if (existing.rows.length === 0) return null;

    const current = existing.rows[0];
    const nextTitle = body.title ? body.title.trim() : current.title;
    const nextSlug =
      body.title && body.title.trim() !== current.title
        ? await generateUniqueSlug('rivalries', nextTitle, current.id)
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

    const { rows } = await client.query(
      `UPDATE rivalries SET
        slug = $1, title = $2, subtitle = $3, rivalry_period = $4, start_date = $5, end_date = $6,
        banner_image_url = $7, era_id = $8, start_year = $9, end_year = $10, status = $11,
        intensity_rating = $12, summary = $13, historical_background = $14, how_it_started = $15,
        reason_behind_rivalry = $16, important_confrontations = $17, championship_implications = $18,
        turning_points = $19, how_it_ended = $20, outcome = $21, legacy_impact = $22, featured = $23,
        source_references = $24, verification_status = $25, is_published = $26,
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $27
       RETURNING *`,
      [
        nextSlug, nextTitle,
        body.subtitle !== undefined ? body.subtitle.trim() : current.subtitle,
        body.rivalry_period !== undefined ? body.rivalry_period.trim() : current.rivalry_period,
        body.start_date !== undefined ? (body.start_date || null) : current.start_date,
        body.end_date !== undefined ? (body.end_date || null) : current.end_date,
        body.banner_image_url !== undefined ? (body.banner_image_url || null) : current.banner_image_url,
        body.era_id !== undefined ? (body.era_id ? Number(body.era_id) : null) : current.era_id,
        body.start_year !== undefined ? Number(body.start_year) : current.start_year,
        body.end_year !== undefined ? (body.end_year ? Number(body.end_year) : null) : current.end_year,
        body.status !== undefined ? body.status : current.status,
        body.intensity_rating !== undefined ? Number(body.intensity_rating) : current.intensity_rating,
        body.summary !== undefined ? body.summary.trim() : current.summary,
        body.historical_background !== undefined ? body.historical_background.trim() : current.historical_background,
        body.how_it_started !== undefined ? body.how_it_started.trim() : current.how_it_started,
        body.reason_behind_rivalry !== undefined ? body.reason_behind_rivalry.trim() : current.reason_behind_rivalry,
        body.important_confrontations !== undefined ? body.important_confrontations.trim() : current.important_confrontations,
        body.championship_implications !== undefined ? body.championship_implications.trim() : current.championship_implications,
        body.turning_points !== undefined ? body.turning_points.trim() : current.turning_points,
        body.how_it_ended !== undefined ? body.how_it_ended.trim() : current.how_it_ended,
        body.outcome !== undefined ? body.outcome.trim() : current.outcome,
        body.legacy_impact !== undefined ? body.legacy_impact.trim() : current.legacy_impact,
        body.featured !== undefined ? Boolean(body.featured) : current.featured,
        body.source_references !== undefined ? String(body.source_references || '').trim() : current.source_references,
        nextVerStatus,
        nextPublished,
        id,
      ]
    );

    if (Array.isArray(body.participants)) {
      await client.query('DELETE FROM rivalry_participants WHERE rivalry_id = $1', [id]);
      for (const p of body.participants) {
        if (p?.superstar_id) {
          await client.query(
            `INSERT INTO rivalry_participants (rivalry_id, superstar_id, side, role_label)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (rivalry_id, superstar_id) DO NOTHING`,
            [id, Number(p.superstar_id), p.side || 'A', p.role_label || 'Rival']
          );
        }
      }
    }
    return rows[0];
  });
}

async function deleteRivalryRecord(id) {
  const { rows } = await query('DELETE FROM rivalries WHERE id = $1 RETURNING id, title', [id]);
  return rows[0] || null;
}

async function addTimelineMoment(rivalryId, payload) {
  const rivCheck = await query('SELECT id FROM rivalries WHERE id = $1', [rivalryId]);
  if (rivCheck.rows.length === 0) return null;

  const { event_id = null, moment_date, title, description, significance_order = 1 } = payload;
  const { rows } = await query(
    `INSERT INTO rivalry_moments (rivalry_id, event_id, moment_date, title, description, significance_order)
     VALUES ($1,$2,$3,$4,$5,$6)
     RETURNING *`,
    [
      rivalryId,
      event_id ? Number(event_id) : null,
      moment_date,
      title.trim(),
      description.trim(),
      Number(significance_order),
    ]
  );
  return rows[0];
}

async function updateTimelineMoment(momentId, payload) {
  const existing = await query('SELECT * FROM rivalry_moments WHERE id = $1', [momentId]);
  if (existing.rows.length === 0) return null;
  const cur = existing.rows[0];
  const { rows } = await query(
    `UPDATE rivalry_moments SET
      event_id = $1, moment_date = $2, title = $3, description = $4, significance_order = $5
     WHERE id = $6
     RETURNING *`,
    [
      payload.event_id !== undefined ? (payload.event_id ? Number(payload.event_id) : null) : cur.event_id,
      payload.moment_date !== undefined ? payload.moment_date : cur.moment_date,
      payload.title !== undefined ? payload.title.trim() : cur.title,
      payload.description !== undefined ? payload.description.trim() : cur.description,
      payload.significance_order !== undefined ? Number(payload.significance_order) : cur.significance_order,
      momentId,
    ]
  );
  return rows[0];
}

async function deleteTimelineMoment(momentId) {
  const { rows } = await query('DELETE FROM rivalry_moments WHERE id = $1 RETURNING id', [momentId]);
  return rows[0] || null;
}

module.exports = {
  getRivalries,
  getFeaturedRivalries,
  findRivalryBySlug,
  getRivalryTimelineById,
  getRivalryMatchesById,
  getRivalryDetailBySlug,
  createRivalryRecord,
  updateRivalryRecord,
  deleteRivalryRecord,
  addTimelineMoment,
  updateTimelineMoment,
  deleteTimelineMoment,
};
