const { query, withTransaction } = require('../config/database');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

async function getMatches(queryParams) {
  const { page, limit, offset } = parsePagination(queryParams, 15, 100);
  const { event_id, rivalry_id, championship_id, includeUnverified } = queryParams;

  const conditions = [];
  if (!includeUnverified) {
    conditions.push(`m.is_published = TRUE AND m.verification_status = 'verified'`);
  }
  const params = [];

  if (event_id) {
    params.push(Number(event_id));
    conditions.push(`m.event_id = $${params.length}`);
  }
  if (rivalry_id) {
    params.push(Number(rivalry_id));
    conditions.push(`m.rivalry_id = $${params.length}`);
  }
  if (championship_id) {
    params.push(Number(championship_id));
    conditions.push(`m.championship_id = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRes = await query(`SELECT COUNT(*)::int AS total FROM matches m ${whereClause}`, params);

  const dataParams = [...params, limit, offset];
  const { rows } = await query(
    `SELECT m.*, COALESCE(m.match_date, ev.event_date) AS effective_match_date,
            ev.name AS event_name, ev.slug AS event_slug, ev.event_date,
            c.name AS championship_name, r.title AS rivalry_title, w.name AS winner_name,
            COALESCE(
              json_agg(
                json_build_object('id', s.id, 'slug', s.slug, 'name', s.name, 'is_winner', mp.is_winner)
                ORDER BY mp.team_number ASC
              ) FILTER (WHERE s.id IS NOT NULL),
              '[]'
            ) AS participants
     FROM matches m
     JOIN events ev ON ev.id = m.event_id
     LEFT JOIN championships c ON c.id = m.championship_id
     LEFT JOIN rivalries r ON r.id = m.rivalry_id
     LEFT JOIN superstars w ON w.id = m.winner_id
     LEFT JOIN match_participants mp ON mp.match_id = m.id
     LEFT JOIN superstars s ON s.id = mp.superstar_id
     ${whereClause}
     GROUP BY m.id, ev.name, ev.slug, ev.event_date, c.name, r.title, w.name
     ORDER BY COALESCE(m.match_date, ev.event_date) DESC, m.match_order DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return {
    data: rows,
    pagination: buildPaginationMeta(page, limit, countRes.rows[0].total),
  };
}

async function getMatchById(id) {
  const { rows } = await query(
    `SELECT m.*, ev.name AS event_name, ev.slug AS event_slug, ev.event_date,
            c.name AS championship_name, r.title AS rivalry_title, w.name AS winner_name,
            COALESCE(
              json_agg(
                json_build_object('id', s.id, 'slug', s.slug, 'name', s.name, 'is_winner', mp.is_winner)
                ORDER BY mp.team_number ASC
              ) FILTER (WHERE s.id IS NOT NULL),
              '[]'
            ) AS participants
     FROM matches m
     JOIN events ev ON ev.id = m.event_id
     LEFT JOIN championships c ON c.id = m.championship_id
     LEFT JOIN rivalries r ON r.id = m.rivalry_id
     LEFT JOIN superstars w ON w.id = m.winner_id
     LEFT JOIN match_participants mp ON mp.match_id = m.id
     LEFT JOIN superstars s ON s.id = mp.superstar_id
     WHERE m.id = $1
     GROUP BY m.id, ev.name, ev.slug, ev.event_date, c.name, r.title, w.name`,
    [id]
  );
  return rows[0] || null;
}

async function createMatchRecord(eventId, payload) {
  const targetEventId = Number(eventId || payload.event_id);
  const {
    rivalry_id = null,
    championship_id = null,
    match_order = 1,
    match_type = 'Singles',
    stipulation = 'Standard Rules',
    title_on_line = false,
    duration_minutes = 15,
    rating = 4.0,
    summary = '',
    result_summary = '',
    historical_significance = '',
    winner_id = null,
    match_date = null,
    participant_ids = [],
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

  return withTransaction(async (client) => {
    const evCheck = await client.query('SELECT id FROM events WHERE id = $1', [targetEventId]);
    if (evCheck.rows.length === 0) return null;

    const matchRes = await client.query(
      `INSERT INTO matches
        (event_id, rivalry_id, championship_id, match_order, match_type, stipulation, title_on_line,
         duration_minutes, rating, summary, result_summary, historical_significance, winner_id, match_date,
         source_references, verification_status, is_published)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
       RETURNING *`,
      [
        targetEventId,
        rivalry_id ? Number(rivalry_id) : null,
        championship_id ? Number(championship_id) : null,
        Number(match_order),
        match_type.trim(),
        stipulation.trim(),
        Boolean(title_on_line),
        Number(duration_minutes),
        Number(rating),
        summary.trim(),
        result_summary.trim() || summary.trim(),
        historical_significance.trim(),
        winner_id ? Number(winner_id) : null,
        match_date || null,
        String(source_references || '').trim(),
        normalizedVerStatus,
        normalizedPublished,
      ]
    );
    const match = matchRes.rows[0];

    const uniqueIds = [...new Set(participant_ids.map(Number).filter(Boolean))];
    if (winner_id && !uniqueIds.includes(Number(winner_id))) {
      uniqueIds.unshift(Number(winner_id));
    }

    for (let idx = 0; idx < uniqueIds.length; idx++) {
      const sId = uniqueIds[idx];
      await client.query(
        `INSERT INTO match_participants (match_id, superstar_id, team_number, is_winner)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (match_id, superstar_id) DO NOTHING`,
        [match.id, sId, idx + 1, winner_id ? Number(winner_id) === sId : false]
      );
    }

    return match;
  });
}

async function updateMatchRecord(id, body) {
  return withTransaction(async (client) => {
    const existing = await client.query('SELECT * FROM matches WHERE id = $1', [id]);
    if (existing.rows.length === 0) return null;
    const cur = existing.rows[0];

    const nextWinner = body.winner_id !== undefined ? (body.winner_id ? Number(body.winner_id) : null) : cur.winner_id;

    const nextVerStatus =
      body.verification_status !== undefined
        ? body.verification_status === 'pending_verification'
          ? 'pending_verification'
          : 'verified'
        : cur.verification_status;
    const nextPublished =
      nextVerStatus === 'pending_verification'
        ? false
        : body.is_published !== undefined
        ? Boolean(body.is_published)
        : cur.is_published;

    const { rows } = await client.query(
      `UPDATE matches SET
        event_id = $1, rivalry_id = $2, championship_id = $3, match_order = $4, match_type = $5,
        stipulation = $6, title_on_line = $7, duration_minutes = $8, rating = $9,
        summary = $10, result_summary = $11, historical_significance = $12, winner_id = $13,
        match_date = $14, source_references = $15, verification_status = $16, is_published = $17
       WHERE id = $18
       RETURNING *`,
      [
        body.event_id !== undefined ? Number(body.event_id) : cur.event_id,
        body.rivalry_id !== undefined ? (body.rivalry_id ? Number(body.rivalry_id) : null) : cur.rivalry_id,
        body.championship_id !== undefined ? (body.championship_id ? Number(body.championship_id) : null) : cur.championship_id,
        body.match_order !== undefined ? Number(body.match_order) : cur.match_order,
        body.match_type !== undefined ? body.match_type.trim() : cur.match_type,
        body.stipulation !== undefined ? body.stipulation.trim() : cur.stipulation,
        body.title_on_line !== undefined ? Boolean(body.title_on_line) : cur.title_on_line,
        body.duration_minutes !== undefined ? Number(body.duration_minutes) : cur.duration_minutes,
        body.rating !== undefined ? Number(body.rating) : cur.rating,
        body.summary !== undefined ? body.summary.trim() : cur.summary,
        body.result_summary !== undefined ? body.result_summary.trim() : cur.result_summary,
        body.historical_significance !== undefined ? body.historical_significance.trim() : cur.historical_significance,
        nextWinner,
        body.match_date !== undefined ? (body.match_date || null) : cur.match_date,
        body.source_references !== undefined ? String(body.source_references || '').trim() : cur.source_references,
        nextVerStatus,
        nextPublished,
        id,
      ]
    );

    if (Array.isArray(body.participant_ids)) {
      await client.query('DELETE FROM match_participants WHERE match_id = $1', [id]);
      const uniqueIds = [...new Set(body.participant_ids.map(Number).filter(Boolean))];
      for (let idx = 0; idx < uniqueIds.length; idx++) {
        const sId = uniqueIds[idx];
        await client.query(
          `INSERT INTO match_participants (match_id, superstar_id, team_number, is_winner)
           VALUES ($1, $2, $3, $4)`,
          [id, sId, idx + 1, nextWinner ? nextWinner === sId : false]
        );
      }
    }

    return rows[0];
  });
}

async function deleteMatchRecord(id) {
  const { rows } = await query('DELETE FROM matches WHERE id = $1 RETURNING id', [id]);
  return rows[0] || null;
}

module.exports = {
  getMatches,
  getMatchById,
  createMatchRecord,
  updateMatchRecord,
  deleteMatchRecord,
};
