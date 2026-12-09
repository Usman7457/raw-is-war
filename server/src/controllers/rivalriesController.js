const rivalriesService = require('../services/rivalriesService');

function isAdminUser(req) {
  return Boolean(req.user && ['admin', 'editor'].includes(req.user.role));
}

async function listRivalries(req, res, next) {
  try {
    const result = await rivalriesService.getRivalries({
      ...req.query,
      includeUnverified: isAdminUser(req) && req.query.include_unverified === 'true',
    });
    return res.json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
}

async function getFeatured(req, res, next) {
  try {
    const data = await rivalriesService.getFeaturedRivalries(req.query.limit);
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getRivalryBySlug(req, res, next) {
  try {
    const data = await rivalriesService.getRivalryDetailBySlug(req.params.slug, isAdminUser(req));
    if (!data) {
      return res.status(404).json({ success: false, message: 'Rivalry not found.' });
    }
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getRivalryTimeline(req, res, next) {
  try {
    const rivalry = await rivalriesService.findRivalryBySlug(req.params.slug);
    if (!rivalry) {
      return res.status(404).json({ success: false, message: 'Rivalry not found.' });
    }
    const data = await rivalriesService.getRivalryTimelineById(rivalry.id);
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getRivalryMatches(req, res, next) {
  try {
    const rivalry = await rivalriesService.findRivalryBySlug(req.params.slug);
    if (!rivalry) {
      return res.status(404).json({ success: false, message: 'Rivalry not found.' });
    }
    const data = await rivalriesService.getRivalryMatchesById(rivalry.id);
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function createRivalry(req, res, next) {
  try {
    const data = await rivalriesService.createRivalryRecord(req.body);
    return res.status(201).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function updateRivalry(req, res, next) {
  try {
    const data = await rivalriesService.updateRivalryRecord(req.params.id, req.body);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Rivalry not found.' });
    }
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function deleteRivalry(req, res, next) {
  try {
    const deleted = await rivalriesService.deleteRivalryRecord(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Rivalry not found.' });
    }
    return res.json({ success: true, message: `Deleted rivalry ${deleted.title}.` });
  } catch (err) {
    return next(err);
  }
}

async function addTimelineMoment(req, res, next) {
  try {
    const data = await rivalriesService.addTimelineMoment(req.params.id, req.body);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Rivalry not found.' });
    }
    return res.status(201).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function updateTimelineMoment(req, res, next) {
  try {
    const data = await rivalriesService.updateTimelineMoment(req.params.id, req.body);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Timeline moment not found.' });
    }
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function deleteTimelineMoment(req, res, next) {
  try {
    const deleted = await rivalriesService.deleteTimelineMoment(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Timeline moment not found.' });
    }
    return res.json({ success: true, message: 'Timeline chapter deleted.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listRivalries,
  getFeatured,
  getRivalryBySlug,
  getRivalryTimeline,
  getRivalryMatches,
  createRivalry,
  updateRivalry,
  deleteRivalry,
  addTimelineMoment,
  updateTimelineMoment,
  deleteTimelineMoment,
};
