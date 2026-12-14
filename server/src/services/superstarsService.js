const { query, withTransaction } = require('../config/database');
const { generateUniqueSlug } = require('../utils/slugify');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

async function getSuperstars(queryParams) {
  const { page, limit, offset } = parsePagination(queryParams, 9, 100);
  const { search, era, alignment, status, division, gender, achievements, featured, sort, includeUnverified } = queryParams;

  const conditions = [];
  if (!includeUnverified) {
    conditions.push(`s.is_published = TRUE AND s.verification_status = 'verified'`);
  }
  const params = [];

  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    conditions.push(
      `(s.name ILIKE $${params.length} OR s.full_name ILIKE $${params.length} OR s.moniker ILIKE $${params.length} OR s.finisher ILIKE $${params.length} OR s.hometown ILIKE $${params.length})`
    );
  }
  if (era && era !== 'all') {
    params.push(era);
    conditions.push(`e.slug = $${params.length}`);
  }
  if (alignment && alignment !== 'all') {
    params.push(alignment);
    conditions.push(`s.alignment = $${params.length}`);
  }
  if (status && status !== 'all') {
    if (status.toLowerCase() === 'retired_all') {
      conditions.push(`s.status IN ('Retired', 'Hall of Fame', 'Legend')`);
    } else {
      params.push(status);
      conditions.push(`LOWER(s.status) = LOWER($${params.length})`);
    }
  }
  if (division && division !== 'all') {
    params.push(division);
    conditions.push(`s.division = $${params.length}`);
  }
  if (gender && gender !== 'all') {
    params.push(gender);
    conditions.push(`LOWER(s.gender) = LOWER($${params.length})`);
  }
  if (featured === 'true') {
    conditions.push('s.featured = TRUE');
  } else if (featured === 'false') {
    conditions.push('s.featured = FALSE');
  }

  if (achievements && achievements !== 'all') {
    if (achievements === 'world-champion') {
      conditions.push(
        `EXISTS (SELECT 1 FROM championship_reigns cr JOIN championships c ON c.id = cr.championship_id WHERE cr.superstar_id = s.id AND c.belt_tier = 'world')`
      );
    } else if (achievements === 'multi-champion') {
      conditions.push(`(SELECT COUNT(*) FROM championship_reigns cr WHERE cr.superstar_id = s.id) >= 2`);
    } else if (achievements === 'champion') {
      conditions.push(`(SELECT COUNT(*) FROM championship_reigns cr WHERE cr.superstar_id = s.id) >= 1`);
    } else if (achievements === 'current-champion') {
      conditions.push(
        `EXISTS (SELECT 1 FROM championship_reigns cr WHERE cr.superstar_id = s.id AND cr.is_current = TRUE)`
      );
    } else if (achievements === 'challenger') {
      conditions.push(`(SELECT COUNT(*) FROM championship_reigns cr WHERE cr.superstar_id = s.id) = 0`);
    }
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const shouldInterleaveDivisions = !sort && (!gender || gender === 'all');
  let orderClause = 'ORDER BY s.featured DESC, s.wins DESC, s.name ASC';
  if (shouldInterleaveDivisions) {
    orderClause = `ORDER BY (
      CASE
        WHEN COALESCE(s.gender, 'Male') = 'Female'
          THEN (ROW_NUMBER() OVER (PARTITION BY COALESCE(s.gender, 'Male') ORDER BY s.featured DESC, s.wins DESC, s.name ASC)) * 4 - 2
        ELSE ROW_NUMBER() OVER (PARTITION BY COALESCE(s.gender, 'Male') ORDER BY s.featured DESC, s.wins DESC, s.name ASC)
      END
    ) ASC, s.featured DESC, s.wins DESC, s.name ASC`;
  } else if (sort === 'name') orderClause = 'ORDER BY s.name ASC';
  else if (sort === 'debut') orderClause = 'ORDER BY s.debut_year ASC, s.name ASC';
  else if (sort === 'wins') orderClause = 'ORDER BY s.wins DESC, s.name ASC';

  const countRes = await query(
    `SELECT COUNT(*)::int AS total FROM superstars s LEFT JOIN eras e ON e.id = s.era_id ${whereClause}`,
    params
  );

  const scopeWhere = includeUnverified
    ? ''
    : `WHERE is_published = TRUE AND verification_status = 'verified'`;
  const divisionCountsRes = await query(
    `SELECT
       COUNT(*)::int AS all_count,
       COUNT(*) FILTER (WHERE COALESCE(gender, 'Male') = 'Male')::int AS male_count,
       COUNT(*) FILTER (WHERE gender = 'Female')::int AS female_count
     FROM superstars ${scopeWhere}`
  );

  const dataParams = [...params, limit, offset];
  const { rows } = await query(
    `SELECT s.*, e.name AS era_name, e.slug AS era_slug, e.years_label AS era_years,
            (SELECT COUNT(*)::int FROM championship_reigns cr WHERE cr.superstar_id = s.id) AS total_reigns,
            (SELECT COUNT(*)::int FROM championship_reigns cr WHERE cr.superstar_id = s.id AND cr.is_current = TRUE) AS active_titles_count
     FROM superstars s
     LEFT JOIN eras e ON e.id = s.era_id
     ${whereClause}
     ${orderClause}
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  const divRow = divisionCountsRes.rows[0] || { all_count: 0, male_count: 0, female_count: 0 };

  return {
    data: rows,
    counts: {
      all: divRow.all_count,
      male: divRow.male_count,
      female: divRow.female_count,
    },
    pagination: buildPaginationMeta(page, limit, countRes.rows[0].total),
  };
}

async function getFeaturedSuperstars(limit = 8) {
  const safeLimit = Math.min(20, Math.max(1, Number(limit) || 8));
  const { rows } = await query(
    `SELECT s.*, e.name AS era_name, e.slug AS era_slug, e.years_label AS era_years,
            (SELECT COUNT(*)::int FROM championship_reigns cr WHERE cr.superstar_id = s.id) AS total_reigns,
            (SELECT COUNT(*)::int FROM championship_reigns cr WHERE cr.superstar_id = s.id AND cr.is_current = TRUE) AS active_titles_count
     FROM superstars s
     LEFT JOIN eras e ON e.id = s.era_id
     WHERE s.featured = TRUE AND s.is_published = TRUE AND s.verification_status = 'verified'
     ORDER BY s.wins DESC, s.id ASC
     LIMIT $1`,
    [safeLimit]
  );
  return rows;
}

async function findSuperstarRowBySlug(slug, includeUnverified = false) {
  const verifiedClause = includeUnverified
    ? ''
    : `AND s.is_published = TRUE AND s.verification_status = 'verified'`;
  const { rows } = await query(
    `SELECT s.*, e.name AS era_name, e.slug AS era_slug, e.years_label AS era_years,
            (SELECT COUNT(*)::int FROM championship_reigns cr WHERE cr.superstar_id = s.id) AS total_reigns
     FROM superstars s
     LEFT JOIN eras e ON e.id = s.era_id
     WHERE s.slug = $1 ${verifiedClause}
     LIMIT 1`,
    [slug]
  );
  return rows[0] || null;
}

async function getSuperstarChampionshipsById(superstarId) {
  const { rows } = await query(
    `SELECT cr.*, c.name AS championship_name, c.slug AS championship_slug,
            c.short_name, c.belt_tier, c.status AS championship_status
     FROM championship_reigns cr
     JOIN championships c ON c.id = cr.championship_id
     WHERE cr.superstar_id = $1
     ORDER BY cr.won_date DESC`,
    [superstarId]
  );
  return rows;
}

async function getSuperstarRivalriesById(superstarId) {
  const { rows } = await query(
    `SELECT r.id, r.slug, r.title, r.subtitle, r.rivalry_period, r.summary,
            r.status, r.intensity_rating, r.start_year, r.end_year,
            rp.role_label, rp.side, e.name AS era_name,
            opp.id AS opponent_id, opp.slug AS opponent_slug, opp.name AS opponent_name,
            opp.image_url AS opponent_image_url, opp.archetype AS opponent_archetype,
            opp.accent_color AS opponent_accent_color
     FROM rivalry_participants rp
     JOIN rivalries r ON r.id = rp.rivalry_id
     LEFT JOIN eras e ON e.id = r.era_id
     LEFT JOIN LATERAL (
       SELECT s2.id, s2.slug, s2.name, s2.image_url, s2.archetype, s2.accent_color
       FROM rivalry_participants rp2
       JOIN superstars s2 ON s2.id = rp2.superstar_id
       WHERE rp2.rivalry_id = r.id AND rp2.superstar_id <> $1
       ORDER BY rp2.side ASC
       LIMIT 1
     ) opp ON TRUE
     WHERE rp.superstar_id = $1
     ORDER BY r.intensity_rating DESC, r.start_year DESC`,
    [superstarId]
  );
  return rows;
}

async function getSuperstarMatchesById(superstarId, limit = 20) {
  const { rows } = await query(
    `SELECT m.id, m.match_type, m.stipulation, m.title_on_line, m.duration_minutes,
            m.rating, m.summary, m.result_summary, mp.is_winner,
            ev.slug AS event_slug, ev.name AS event_name, ev.event_date,
            c.name AS championship_name, c.slug AS championship_slug,
            r.slug AS rivalry_slug, r.title AS rivalry_title,
            w.name AS winner_name, w.slug AS winner_slug,
            COALESCE(
              (
                SELECT json_agg(json_build_object('id', s2.id, 'slug', s2.slug, 'name', s2.name))
                FROM match_participants mp2
                JOIN superstars s2 ON s2.id = mp2.superstar_id
                WHERE mp2.match_id = m.id AND mp2.superstar_id <> $1
              ),
              '[]'
            ) AS opponents
     FROM match_participants mp
     JOIN matches m ON m.id = mp.match_id
     JOIN events ev ON ev.id = m.event_id
     LEFT JOIN championships c ON c.id = m.championship_id
     LEFT JOIN rivalries r ON r.id = m.rivalry_id
     LEFT JOIN superstars w ON w.id = m.winner_id
     WHERE mp.superstar_id = $1
     ORDER BY ev.event_date DESC, m.match_order DESC
     LIMIT $2`,
    [superstarId, limit]
  );
  return rows;
}

async function getSuperstarMilestonesById(superstarId) {
  const { rows } = await query(
    `SELECT * FROM superstar_milestones
     WHERE superstar_id = $1
     ORDER BY milestone_date ASC, sort_order ASC`,
    [superstarId]
  );
  return rows;
}

async function getSuperstarDetailBySlug(slug, includeUnverified = false) {
  const superstar = await findSuperstarRowBySlug(slug, includeUnverified);
  if (!superstar) return null;

  const [reigns, rivalries, matches, milestones] = await Promise.all([
    getSuperstarChampionshipsById(superstar.id),
    getSuperstarRivalriesById(superstar.id),
    getSuperstarMatchesById(superstar.id),
    getSuperstarMilestonesById(superstar.id),
  ]);

  const distinctChampionshipsWon = new Set(reigns.map((r) => r.championship_id)).size;
  const latestMatchDate = superstar.last_match_date || (matches[0] ? matches[0].event_date : null);

  return {
    ...superstar,
    career_stats: {
      total_reigns: reigns.length,
      championships_won: distinctChampionshipsWon,
      total_rivalries: rivalries.length,
      debut_date: superstar.debut_date || `${superstar.debut_year}-01-01`,
      last_match_date: latestMatchDate,
    },
    reigns,
    rivalries,
    matches,
    milestones,
  };
}

async function createSuperstarRecord(payload) {
  const {
    name,
    full_name = '',
    moniker = '',
    height = '6\'2"',
    weight_lbs = 240,
    hometown = 'Unknown Parts',
    alignment = 'Face',
    status = 'Active',
    division = 'Heavyweight',
    gender = 'Male',
    era_id = null,
    debut_year = 2000,
    career_period = '',
    bio,
    finisher,
    signature_moves = [],
    wins = 0,
    losses = 0,
    draws = 0,
    accent_color = '#DC2626',
    archetype = 'brawler',
    image_url = null,
    featured = false,
    wrestling_style = 'All-Rounder',
    nationality = null,
    debut_date = null,
    last_match_date = null,
    early_career = '',
    pro_debut = '',
    career_highlights = '',
    major_achievements = '',
    retirement_status = '',
    entrance_theme_title = null,
    entrance_theme_url = null,
    banner_image_url = null,
    source_references = '',
    verification_status = 'verified',
    is_published,
    milestones = [],
  } = payload;

  const normalizedVerStatus =
    verification_status === 'pending_verification' ? 'pending_verification' : 'verified';
  const normalizedPublished =
    normalizedVerStatus === 'pending_verification'
      ? false
      : is_published !== undefined
      ? Boolean(is_published)
      : true;

  const slug = await generateUniqueSlug('superstars', name);
  const movesArray = Array.isArray(signature_moves)
    ? signature_moves.map((m) => String(m).trim()).filter(Boolean)
    : String(signature_moves || '').split(',').map((m) => m.trim()).filter(Boolean);

  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO superstars
        (slug, name, full_name, moniker, career_period, height, weight_lbs, hometown, alignment, status, division, gender,
         era_id, debut_year, debut_date, last_match_date, wrestling_style, nationality, banner_image_url,
         early_career, pro_debut, career_highlights, major_achievements, retirement_status,
         entrance_theme_title, entrance_theme_url,
         bio, finisher, signature_moves, wins, losses, draws, accent_color, archetype, image_url, featured,
         source_references, verification_status, is_published)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33,$34,$35,$36,$37,$38,$39)
       RETURNING *`,
      [
        slug, name.trim(), full_name.trim() || name.trim(), moniker.trim(),
        career_period.trim() || `${Number(debut_year)}–Present`, height.trim(), Number(weight_lbs),
        hometown.trim(), alignment, status, division.trim(), gender === 'Female' ? 'Female' : 'Male',
        era_id ? Number(era_id) : null,
        Number(debut_year), debut_date || `${Number(debut_year)}-01-01`, last_match_date || null,
        wrestling_style.trim(), nationality ? nationality.trim() : null, banner_image_url || null,
        early_career.trim(), pro_debut.trim(), career_highlights.trim(), major_achievements.trim(),
        retirement_status.trim(), entrance_theme_title, entrance_theme_url,
        bio.trim(), finisher.trim(), movesArray, Number(wins), Number(losses), Number(draws),
        accent_color, archetype, image_url ? image_url.trim() : null, Boolean(featured),
        String(source_references || '').trim(), normalizedVerStatus, normalizedPublished,
      ]
    );

    const created = rows[0];
    if (Array.isArray(milestones)) {
      for (let i = 0; i < milestones.length; i++) {
        const ms = milestones[i];
        if (ms?.title && ms?.milestone_date && ms?.description) {
          await client.query(
            `INSERT INTO superstar_milestones (superstar_id, milestone_date, year_label, title, description, milestone_type, sort_order)
             VALUES ($1,$2,$3,$4,$5,$6,$7)`,
            [
              created.id, ms.milestone_date, ms.year_label || String(ms.milestone_date).slice(0, 4),
              ms.title.trim(), ms.description.trim(), ms.milestone_type || 'Landmark', i + 1,
            ]
          );
        }
      }
    }
    return created;
  });
}

async function updateSuperstarRecord(id, body) {
  const existing = await query('SELECT * FROM superstars WHERE id = $1', [id]);
  if (existing.rows.length === 0) return null;

  const current = existing.rows[0];
  const nextName = body.name ? body.name.trim() : current.name;
  const nextSlug =
    body.name && body.name.trim() !== current.name
      ? await generateUniqueSlug('superstars', nextName, current.id)
      : current.slug;

  const movesArray =
    body.signature_moves !== undefined
      ? Array.isArray(body.signature_moves)
        ? body.signature_moves.map((m) => String(m).trim()).filter(Boolean)
        : String(body.signature_moves).split(',').map((m) => m.trim()).filter(Boolean)
      : current.signature_moves;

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

  const nextGender =
    body.gender !== undefined
      ? body.gender === 'Female'
        ? 'Female'
        : 'Male'
      : current.gender || 'Male';

  const { rows } = await query(
    `UPDATE superstars SET
      slug = $1, name = $2, full_name = $3, moniker = $4, height = $5, weight_lbs = $6,
      hometown = $7, alignment = $8, status = $9, division = $10, gender = $11, era_id = $12, debut_year = $13,
      bio = $14, finisher = $15, signature_moves = $16, wins = $17, losses = $18, draws = $19,
      accent_color = $20, archetype = $21, image_url = $22, featured = $23, career_period = $24,
      wrestling_style = $25, nationality = $26, debut_date = $27, last_match_date = $28,
      banner_image_url = $29, early_career = $30, pro_debut = $31, career_highlights = $32,
      major_achievements = $33, retirement_status = $34, entrance_theme_title = $35,
      entrance_theme_url = $36, source_references = $37, verification_status = $38, is_published = $39,
      updated_at = CURRENT_TIMESTAMP
     WHERE id = $40
     RETURNING *`,
    [
      nextSlug, nextName,
      body.full_name !== undefined ? body.full_name.trim() : current.full_name,
      body.moniker !== undefined ? body.moniker.trim() : current.moniker,
      body.height !== undefined ? body.height.trim() : current.height,
      body.weight_lbs !== undefined ? Number(body.weight_lbs) : current.weight_lbs,
      body.hometown !== undefined ? body.hometown.trim() : current.hometown,
      body.alignment !== undefined ? body.alignment : current.alignment,
      body.status !== undefined ? body.status : current.status,
      body.division !== undefined ? body.division.trim() : current.division,
      nextGender,
      body.era_id !== undefined ? (body.era_id ? Number(body.era_id) : null) : current.era_id,
      body.debut_year !== undefined ? Number(body.debut_year) : current.debut_year,
      body.bio !== undefined ? body.bio.trim() : current.bio,
      body.finisher !== undefined ? body.finisher.trim() : current.finisher,
      movesArray,
      body.wins !== undefined ? Number(body.wins) : current.wins,
      body.losses !== undefined ? Number(body.losses) : current.losses,
      body.draws !== undefined ? Number(body.draws) : current.draws,
      body.accent_color !== undefined ? body.accent_color : current.accent_color,
      body.archetype !== undefined ? body.archetype : current.archetype,
      body.image_url !== undefined ? (body.image_url ? body.image_url.trim() : null) : current.image_url,
      body.featured !== undefined ? Boolean(body.featured) : current.featured,
      body.career_period !== undefined ? body.career_period.trim() : current.career_period,
      body.wrestling_style !== undefined ? body.wrestling_style.trim() : current.wrestling_style,
      body.nationality !== undefined ? body.nationality : current.nationality,
      body.debut_date !== undefined ? (body.debut_date || null) : current.debut_date,
      body.last_match_date !== undefined ? (body.last_match_date || null) : current.last_match_date,
      body.banner_image_url !== undefined ? (body.banner_image_url || null) : current.banner_image_url,
      body.early_career !== undefined ? body.early_career.trim() : current.early_career,
      body.pro_debut !== undefined ? body.pro_debut.trim() : current.pro_debut,
      body.career_highlights !== undefined ? body.career_highlights.trim() : current.career_highlights,
      body.major_achievements !== undefined ? body.major_achievements.trim() : current.major_achievements,
      body.retirement_status !== undefined ? body.retirement_status.trim() : current.retirement_status,
      body.entrance_theme_title !== undefined ? body.entrance_theme_title : current.entrance_theme_title,
      body.entrance_theme_url !== undefined ? body.entrance_theme_url : current.entrance_theme_url,
      body.source_references !== undefined ? String(body.source_references || '').trim() : current.source_references,
      nextVerStatus,
      nextPublished,
      id,
    ]
  );
  return rows[0];
}

async function deleteSuperstarRecord(id) {
  const { rows } = await query('DELETE FROM superstars WHERE id = $1 RETURNING id, name', [id]);
  return rows[0] || null;
}

module.exports = {
  getSuperstars,
  getFeaturedSuperstars,
  findSuperstarRowBySlug,
  getSuperstarChampionshipsById,
  getSuperstarRivalriesById,
  getSuperstarMatchesById,
  getSuperstarDetailBySlug,
  createSuperstarRecord,
  updateSuperstarRecord,
  deleteSuperstarRecord,
};
