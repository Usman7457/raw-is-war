const { query } = require('../config/database');

function toSlug(input = '') {
  return String(input)
    .toLowerCase()
    .trim()
    .replace(/['"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 110);
}

async function generateUniqueSlug(table, baseText, excludeId = null) {
  const allowedTables = ['superstars', 'rivalries', 'events', 'championships', 'stories'];
  if (!allowedTables.includes(table)) {
    throw new Error(`Invalid table for slug generation: ${table}`);
  }

  const base = toSlug(baseText) || 'entry';
  let candidate = base;
  let counter = 2;

  while (true) {
    const params = excludeId ? [candidate, excludeId] : [candidate];
    const sql = excludeId
      ? `SELECT id FROM ${table} WHERE slug = $1 AND id <> $2 LIMIT 1`
      : `SELECT id FROM ${table} WHERE slug = $1 LIMIT 1`;

    const { rows } = await query(sql, params);
    if (rows.length === 0) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

module.exports = { toSlug, generateUniqueSlug };
