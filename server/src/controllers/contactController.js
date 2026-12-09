const { query } = require('../config/database');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

async function submitContact(req, res, next) {
  try {
    const { name, email, subject, category, message } = req.body;

    const { rows } = await query(
      `INSERT INTO contact_messages (name, email, subject, category, message)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, subject, category, status, created_at`,
      [
        name.trim(),
        email.trim().toLowerCase(),
        subject.trim(),
        category || 'General Inquiry',
        message.trim(),
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Your transmission has been logged into the RAW IS WAR archive.',
      data: rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

async function listMessages(req, res, next) {
  try {
    const { page, limit, offset } = parsePagination(req.query, 20, 100);
    const status = req.query.status;
    const conditions = [];
    const params = [];

    if (status && ['unread', 'read', 'archived'].includes(status)) {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await query(
      `SELECT COUNT(*)::int AS total FROM contact_messages ${whereClause}`,
      params
    );

    params.push(limit, offset);
    const { rows } = await query(
      `SELECT * FROM contact_messages ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    return res.json({
      success: true,
      data: rows,
      pagination: buildPaginationMeta(page, limit, countRes.rows[0].total),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateMessageStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const { rows } = await query(
      `UPDATE contact_messages SET status = $1 WHERE id = $2 RETURNING *`,
      [status, id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }

    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    return next(err);
  }
}

async function deleteMessage(req, res, next) {
  try {
    const { id } = req.params;
    const { rows } = await query(
      'DELETE FROM contact_messages WHERE id = $1 RETURNING id',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }

    return res.json({ success: true, message: 'Message deleted.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  submitContact,
  listMessages,
  updateMessageStatus,
  deleteMessage,
};
