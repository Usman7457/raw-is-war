const matchesService = require('../services/matchesService');

function isAdminUser(req) {
  return Boolean(req.user && ['admin', 'editor'].includes(req.user.role));
}

async function listMatches(req, res, next) {
  try {
    const result = await matchesService.getMatches({
      ...req.query,
      includeUnverified: isAdminUser(req) && req.query.include_unverified === 'true',
    });
    return res.json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
}

async function getMatchById(req, res, next) {
  try {
    const data = await matchesService.getMatchById(req.params.id);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function createMatch(req, res, next) {
  try {
    const data = await matchesService.createMatchRecord(req.body.event_id, req.body);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Referenced event not found.' });
    }
    return res.status(201).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function updateMatch(req, res, next) {
  try {
    const data = await matchesService.updateMatchRecord(req.params.id, req.body);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function deleteMatch(req, res, next) {
  try {
    const deleted = await matchesService.deleteMatchRecord(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }
    return res.json({ success: true, message: 'Match deleted.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listMatches,
  getMatchById,
  createMatch,
  updateMatch,
  deleteMatch,
};
