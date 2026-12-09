const { query } = require('../config/database');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { generateUniqueSlug } = require('../utils/slugify');

async function getStories(queryParams) {
  const { page, limit, offset } = parsePagination(queryParams, 9, 100);
  const { category, search, status, includeDrafts } = queryParams;
  const conditions = [];
  const params = [];

  if (status && ['draft', 'published'].includes(status)) {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  } else if (!includeDrafts) {
    conditions.push(`status = 'published' AND verification_status = 'verified'`);
  }

  if (category && category !== 'all') {
    params.push(category);
    conditions.push(`category = $${params.length}`);
  }
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    conditions.push(`(title ILIKE $${params.length} OR excerpt ILIKE $${params.length})`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRes = await query(`SELECT COUNT(*)::int AS total FROM stories ${whereClause}`, params);

  const dataParams = [...params, limit, offset];
  const { rows } = await query(
    `SELECT id, slug, title, category, excerpt, content, author, read_time_minutes,
            cover_image, published_at, featured, status, source_references, verification_status
     FROM stories ${whereClause}
     ORDER BY featured DESC, published_at DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return {
    data: rows,
    pagination: buildPaginationMeta(page, limit, countRes.rows[0].total),
  };
}

async function getStoryBySlug(slug, includeUnverified = false) {
  const verifiedClause = includeUnverified
    ? ''
    : `AND status = 'published' AND verification_status = 'verified'`;
  const { rows } = await query(`SELECT * FROM stories WHERE slug = $1 ${verifiedClause} LIMIT 1`, [slug]);
  return rows[0] || null;
}

async function createStoryRecord(payload) {
  const {
    title,
    category = 'Rivalry Feature',
    excerpt,
    content,
    author = 'RAW IS WAR Editorial',
    read_time_minutes = 5,
    cover_image = null,
    featured = true,
    status = 'published',
    source_references = '',
    verification_status = 'verified',
  } = payload;

  const normalizedVerStatus =
    verification_status === 'pending_verification' ? 'pending_verification' : 'verified';
  const normalizedStatus =
    normalizedVerStatus === 'pending_verification' || status === 'draft' ? 'draft' : 'published';

  const slug = await generateUniqueSlug('stories', title);
  const { rows } = await query(
    `INSERT INTO stories
      (slug, title, category, excerpt, content, author, read_time_minutes, cover_image, featured, status, source_references, verification_status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     RETURNING *`,
    [
      slug, title.trim(), category.trim(), excerpt.trim(), content.trim(),
      author.trim(), Number(read_time_minutes), cover_image || null, Boolean(featured),
      normalizedStatus, String(source_references || '').trim(), normalizedVerStatus,
    ]
  );
  return rows[0];
}

async function updateStoryRecord(id, body) {
  const existing = await query('SELECT * FROM stories WHERE id = $1', [id]);
  if (existing.rows.length === 0) return null;

  const cur = existing.rows[0];
  const nextTitle = body.title ? body.title.trim() : cur.title;
  const nextSlug =
    body.title && body.title.trim() !== cur.title
      ? await generateUniqueSlug('stories', nextTitle, cur.id)
      : cur.slug;

  const { rows } = await query(
    `UPDATE stories SET
      slug = $1, title = $2, category = $3, excerpt = $4, content = $5,
      author = $6, read_time_minutes = $7, cover_image = $8, featured = $9,
      status = $10, source_references = $11
     WHERE id = $12
     RETURNING *`,
    [
      nextSlug, nextTitle,
      body.category !== undefined ? body.category.trim() : cur.category,
      body.excerpt !== undefined ? body.excerpt.trim() : cur.excerpt,
      body.content !== undefined ? body.content.trim() : cur.content,
      body.author !== undefined ? body.author.trim() : cur.author,
      body.read_time_minutes !== undefined ? Number(body.read_time_minutes) : cur.read_time_minutes,
      body.cover_image !== undefined ? (body.cover_image || null) : cur.cover_image,
      body.featured !== undefined ? Boolean(body.featured) : cur.featured,
      body.status !== undefined ? (body.status === 'draft' ? 'draft' : 'published') : cur.status,
      body.source_references !== undefined ? String(body.source_references || '').trim() : cur.source_references,
      id,
    ]
  );
  return rows[0];
}

async function deleteStoryRecord(id) {
  const { rows } = await query('DELETE FROM stories WHERE id = $1 RETURNING id, title', [id]);
  return rows[0] || null;
}

module.exports = {
  getStories,
  getStoryBySlug,
  createStoryRecord,
  updateStoryRecord,
  deleteStoryRecord,
};
