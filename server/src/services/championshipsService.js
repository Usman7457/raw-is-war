const { query, withTransaction } = require('../config/database');
const { generateUniqueSlug } = require('../utils/slugify');

async function getChampionships(queryParams) {
  const { status, division, search, includeUnverified } = queryParams;
  const conditions = [];
  if (!includeUnverified) {
    conditions.push(`c.is_published = TRUE AND c.verification_status = 'verified'`);
  }
  const params = [];

  if (status && status !== 'all') {
    params.push(status);
    conditions.push(`c.status = $${params.length}`);
  }
  if (division && division !== 'all') {
    params.push(division);
    conditions.push(`c.division = $${params.length}`);
  }
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    conditions.push(
      `(c.name ILIKE $${params.length} OR c.division ILIKE $${params.length} OR c.description ILIKE $${params.length})`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await query(
    `SELECT c.*,
      cr.id AS current_reign_id, cr.reign_number AS current_reign_number,
      cr.won_date AS current_won_date, cr.days_held AS current_days_held,
      cr.won_at_event_name AS current_won_at,
      s.id AS current_champion_id, s.slug AS current_champion_slug,
      s.name AS current_champion_name, s.moniker AS current_champion_moniker,
      (SELECT COUNT(*)::int FROM championship_reigns r2 WHERE r2.championship_id = c.id) AS total_reigns,
      (SELECT MAX(r3.days_held)::int FROM championship_reigns r3 WHERE r3.championship_id = c.id) AS longest_reign_days,
      COALESCE(
        (
          SELECT json_agg(
            json_build_object(
              'id', cr2.id, 'reign_number', cr2.reign_number, 'won_date', cr2.won_date,
              'lost_date', cr2.lost_date, 'days_held', cr2.days_held,
              'won_at_event_name', cr2.won_at_event_name, 'is_current', cr2.is_current,
              'superstar_slug', s2.slug, 'superstar_name', s2.name
            ) ORDER BY cr2.won_date DESC, cr2.id DESC
          )
          FROM championship_reigns cr2
          JOIN superstars s2 ON s2.id = cr2.superstar_id
          WHERE cr2.championship_id = c.id
        ),
        '[]'
      ) AS reigns
     FROM championships c
     LEFT JOIN LATERAL (
       SELECT * FROM championship_reigns
       WHERE championship_id = c.id AND is_current = TRUE
       ORDER BY won_date DESC
       LIMIT 1
     ) cr ON TRUE
     LEFT JOIN superstars s ON s.id = cr.superstar_id
     ${whereClause}
     ORDER BY c.status ASC, c.prestige_score DESC, c.established_year ASC`,
    params
  );
  return rows;
}

async function findChampionshipBySlug(slug, includeUnverified = false) {
  const verifiedClause = includeUnverified
    ? ''
    : `AND is_published = TRUE AND verification_status = 'verified'`;
  const { rows } = await query(`SELECT * FROM championships WHERE slug = $1 ${verifiedClause} LIMIT 1`, [slug]);
  return rows[0] || null;
}

async function getChampionshipReignsById(championshipId) {
  const { rows } = await query(
    `SELECT cr.*, s.slug AS superstar_slug, s.name AS superstar_name,
            s.moniker AS superstar_moniker, s.alignment, s.archetype, s.accent_color
     FROM championship_reigns cr
     JOIN superstars s ON s.id = cr.superstar_id
     WHERE cr.championship_id = $1 AND cr.verification_status = 'verified'
     ORDER BY cr.won_date DESC, cr.id DESC`,
    [championshipId]
  );
  return rows;
}

async function getChampionshipDetailBySlug(slug, includeUnverified = false) {
  const championship = await findChampionshipBySlug(slug, includeUnverified);
  if (!championship) return null;

  const [reigns, matchesRes] = await Promise.all([
    getChampionshipReignsById(championship.id),
    query(
      `SELECT m.id, m.match_type, m.stipulation, m.rating, m.duration_minutes,
              ev.slug AS event_slug, ev.name AS event_name, ev.event_date,
              w.slug AS winner_slug, w.name AS winner_name
       FROM matches m
       JOIN events ev ON ev.id = m.event_id
       LEFT JOIN superstars w ON w.id = m.winner_id
       WHERE m.championship_id = $1
       ORDER BY ev.event_date DESC
       LIMIT 12`,
      [championship.id]
    ),
  ]);

  return {
    ...championship,
    reigns,
    titleMatches: matchesRes.rows,
  };
}

async function createChampionshipRecord(payload) {
  const {
    name, short_name, division = 'Heavyweight', status = 'Active', weight_class = 'Openweight',
    established_year = 2020, retired_year = null, belt_tier = 'world', prestige_score = 90,
    description, championship_history = '', legend_story = '', record_holder_note = '', image_url = null,
    source_references = '', verification_status = 'verified', is_published,
  } = payload;

  const normalizedVerStatus =
    verification_status === 'pending_verification' ? 'pending_verification' : 'verified';
  const normalizedPublished =
    normalizedVerStatus === 'pending_verification'
      ? false
      : is_published !== undefined
      ? Boolean(is_published)
      : true;

  const slug = await generateUniqueSlug('championships', name);
  const { rows } = await query(
    `INSERT INTO championships
      (slug, name, short_name, division, status, weight_class, established_year, retired_year,
       belt_tier, prestige_score, description, championship_history, legend_story, record_holder_note, image_url,
       source_references, verification_status, is_published)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
     RETURNING *`,
    [
      slug, name.trim(), (short_name || name).trim(), division.trim(), status, weight_class.trim(),
      Number(established_year), retired_year ? Number(retired_year) : null, belt_tier,
      Number(prestige_score), description.trim(), championship_history.trim(), legend_story.trim(),
      record_holder_note.trim(), image_url ? image_url.trim() : null,
      String(source_references || '').trim(), normalizedVerStatus, normalizedPublished,
    ]
  );
  return rows[0];
}

async function updateChampionshipRecord(id, body) {
  const existing = await query('SELECT * FROM championships WHERE id = $1', [id]);
  if (existing.rows.length === 0) return null;

  const current = existing.rows[0];
  const nextName = body.name ? body.name.trim() : current.name;
  const nextSlug =
    body.name && body.name.trim() !== current.name
      ? await generateUniqueSlug('championships', nextName, current.id)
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
    `UPDATE championships SET
      slug = $1, name = $2, short_name = $3, division = $4, status = $5, weight_class = $6,
      established_year = $7, retired_year = $8, belt_tier = $9, prestige_score = $10,
      description = $11, championship_history = $12, image_url = $13,
      source_references = $14, verification_status = $15, is_published = $16, updated_at = CURRENT_TIMESTAMP
     WHERE id = $17
     RETURNING *`,
    [
      nextSlug, nextName,
      body.short_name !== undefined ? body.short_name.trim() : current.short_name,
      body.division !== undefined ? body.division.trim() : current.division,
      body.status !== undefined ? body.status : current.status,
      body.weight_class !== undefined ? body.weight_class.trim() : current.weight_class,
      body.established_year !== undefined ? Number(body.established_year) : current.established_year,
      body.retired_year !== undefined ? (body.retired_year ? Number(body.retired_year) : null) : current.retired_year,
      body.belt_tier !== undefined ? body.belt_tier : current.belt_tier,
      body.prestige_score !== undefined ? Number(body.prestige_score) : current.prestige_score,
      body.description !== undefined ? body.description.trim() : current.description,
      body.championship_history !== undefined ? body.championship_history.trim() : current.championship_history,
      body.image_url !== undefined ? (body.image_url ? body.image_url.trim() : null) : current.image_url,
      body.source_references !== undefined ? String(body.source_references || '').trim() : current.source_references,
      nextVerStatus,
      nextPublished,
      id,
    ]
  );
  return rows[0];
}

async function deleteChampionshipRecord(id) {
  const { rows } = await query('DELETE FROM championships WHERE id = $1 RETURNING id, name', [id]);
  return rows[0] || null;
}

async function addReignRecord(championshipId, payload) {
  return withTransaction(async (client) => {
    const champCheck = await client.query('SELECT id FROM championships WHERE id = $1', [championshipId]);
    if (champCheck.rows.length === 0) return null;

    const {
      superstar_id, reign_number = 1, won_date, lost_date = null, days_held = 0,
      won_at_event_name, lost_at_event_name = null, notes = '', is_current = false,
    } = payload;

    if (is_current) {
      await client.query(
        'UPDATE championship_reigns SET is_current = FALSE WHERE championship_id = $1 AND is_current = TRUE',
        [championshipId]
      );
    }

    const computedDays =
      days_held > 0
        ? Number(days_held)
        : Math.max(
            0,
            Math.round(((lost_date ? new Date(lost_date) : new Date()) - new Date(won_date)) / 86400000)
          );

    const { rows } = await client.query(
      `INSERT INTO championship_reigns
        (championship_id, superstar_id, reign_number, won_date, lost_date, days_held, won_at_event_name, lost_at_event_name, notes, is_current)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [
        championshipId, Number(superstar_id), Number(reign_number), won_date, lost_date || null,
        computedDays, won_at_event_name.trim(), lost_at_event_name ? lost_at_event_name.trim() : null,
        notes.trim(), Boolean(is_current),
      ]
    );
    return rows[0];
  });
}

async function updateReignRecord(reignId, body) {
  return withTransaction(async (client) => {
    const existing = await client.query('SELECT * FROM championship_reigns WHERE id = $1', [reignId]);
    if (existing.rows.length === 0) return null;
    const cur = existing.rows[0];

    if (body.is_current) {
      await client.query(
        'UPDATE championship_reigns SET is_current = FALSE WHERE championship_id = $1 AND id <> $2',
        [cur.championship_id, reignId]
      );
    }

    const { rows } = await client.query(
      `UPDATE championship_reigns SET
        reign_number = $1, won_date = $2, lost_date = $3, days_held = $4,
        won_at_event_name = $5, lost_at_event_name = $6, notes = $7, is_current = $8
       WHERE id = $9
       RETURNING *`,
      [
        body.reign_number !== undefined ? Number(body.reign_number) : cur.reign_number,
        body.won_date !== undefined ? body.won_date : cur.won_date,
        body.lost_date !== undefined ? (body.lost_date || null) : cur.lost_date,
        body.days_held !== undefined ? Number(body.days_held) : cur.days_held,
        body.won_at_event_name !== undefined ? body.won_at_event_name.trim() : cur.won_at_event_name,
        body.lost_at_event_name !== undefined ? body.lost_at_event_name : cur.lost_at_event_name,
        body.notes !== undefined ? body.notes.trim() : cur.notes,
        body.is_current !== undefined ? Boolean(body.is_current) : cur.is_current,
        reignId,
      ]
    );
    return rows[0];
  });
}

async function deleteReignRecord(reignId) {
  const { rows } = await query('DELETE FROM championship_reigns WHERE id = $1 RETURNING id', [reignId]);
  return rows[0] || null;
}

module.exports = {
  getChampionships,
  findChampionshipBySlug,
  getChampionshipReignsById,
  getChampionshipDetailBySlug,
  createChampionshipRecord,
  updateChampionshipRecord,
  deleteChampionshipRecord,
  addReignRecord,
  updateReignRecord,
  deleteReignRecord,
};
