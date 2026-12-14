const fs = require('fs');
const path = require('path');
const { query, withTransaction } = require('../config/database');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { uploadsDir, resolveUploadSubdir } = require('../middleware/upload');

async function getMediaRecords(queryParams) {
  const { page, limit, offset } = parsePagination(queryParams, 20, 100);
  const { media_type, entity_type } = queryParams;

  const conditions = [];
  const params = [];

  if (media_type && media_type !== 'all') {
    params.push(media_type);
    conditions.push(`media_type = $${params.length}`);
  }
  if (entity_type && entity_type !== 'all') {
    params.push(entity_type);
    conditions.push(`entity_type = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRes = await query(`SELECT COUNT(*)::int AS total FROM media_records ${whereClause}`, params);

  const dataParams = [...params, limit, offset];
  const { rows } = await query(
    `SELECT * FROM media_records ${whereClause}
     ORDER BY created_at DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return {
    data: rows,
    pagination: buildPaginationMeta(page, limit, countRes.rows[0].total),
  };
}

async function getMediaById(id) {
  const { rows } = await query('SELECT * FROM media_records WHERE id = $1 LIMIT 1', [id]);
  return rows[0] || null;
}

async function createMediaRecord(payload, file, userId) {
  const {
    title,
    alt_text = '',
    media_type,
    entity_type = 'general',
    entity_id = null,
    public_url = '',
    is_licensed = true,
    license_notes = 'Original RAW IS WAR asset',
  } = payload;

  const resolvedMime = file ? file.mimetype : 'image/svg+xml';
  const resolvedType =
    media_type || (resolvedMime.startsWith('audio/') ? 'audio' : 'image');

  let relativeFileName = null;
  if (file) {
    let finalPath = file.path;
    const expectedSubdir = resolveUploadSubdir(payload);
    if (expectedSubdir) {
      const targetDir = path.join(uploadsDir, expectedSubdir);
      const currentDir = path.dirname(file.path);
      if (path.resolve(currentDir) !== path.resolve(targetDir)) {
        if (!fs.existsSync(targetDir)) {
          fs.mkdirSync(targetDir, { recursive: true });
        }
        const movedPath = path.join(targetDir, path.basename(file.path));
        fs.renameSync(file.path, movedPath);
        finalPath = movedPath;
      }
    }
    relativeFileName = path.relative(uploadsDir, finalPath).replace(/\\/g, '/');
  }

  const resolvedUrl = file ? `/uploads/${relativeFileName}` : public_url.trim();

  if (!resolvedUrl) {
    const err = new Error('Either an uploaded file or a valid public_url is required.');
    err.statusCode = 400;
    throw err;
  }

  const { rows } = await query(
    `INSERT INTO media_records
      (title, alt_text, media_type, entity_type, entity_id, file_name, mime_type, file_size, public_url, is_licensed, license_notes, uploaded_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     RETURNING *`,
    [
      title.trim(),
      alt_text.trim(),
      resolvedType,
      entity_type,
      entity_id ? Number(entity_id) : null,
      relativeFileName,
      resolvedMime,
      file ? file.size : 0,
      resolvedUrl,
      Boolean(is_licensed),
      license_notes.trim(),
      userId || null,
    ]
  );

  return rows[0];
}

async function updateMediaRecord(id, body) {
  const existing = await query('SELECT * FROM media_records WHERE id = $1', [id]);
  if (existing.rows.length === 0) return null;
  const cur = existing.rows[0];

  const { rows } = await query(
    `UPDATE media_records SET
      title = $1, alt_text = $2, entity_type = $3, entity_id = $4,
      is_licensed = $5, license_notes = $6, updated_at = CURRENT_TIMESTAMP
     WHERE id = $7
     RETURNING *`,
    [
      body.title !== undefined ? body.title.trim() : cur.title,
      body.alt_text !== undefined ? body.alt_text.trim() : cur.alt_text,
      body.entity_type !== undefined ? body.entity_type : cur.entity_type,
      body.entity_id !== undefined ? (body.entity_id ? Number(body.entity_id) : null) : cur.entity_id,
      body.is_licensed !== undefined ? Boolean(body.is_licensed) : cur.is_licensed,
      body.license_notes !== undefined ? body.license_notes.trim() : cur.license_notes,
      id,
    ]
  );
  return rows[0];
}

async function deleteMediaRecord(id) {
  return withTransaction(async (client) => {
    const { rows } = await client.query('DELETE FROM media_records WHERE id = $1 RETURNING *', [id]);
    if (rows.length === 0) return null;
    const removed = rows[0];

    if (removed.file_name) {
      const cleanRel = String(removed.file_name).replace(/^\/+/, '');
      const targetPath = path.resolve(uploadsDir, cleanRel);
      const rootPrefix = `${path.resolve(uploadsDir)}${path.sep}`;
      if (targetPath.startsWith(rootPrefix) && fs.existsSync(targetPath)) {
        fs.unlinkSync(targetPath);
      }
    }
    return removed;
  });
}

module.exports = {
  getMediaRecords,
  getMediaById,
  createMediaRecord,
  updateMediaRecord,
  deleteMediaRecord,
};
