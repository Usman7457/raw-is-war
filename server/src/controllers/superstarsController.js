const superstarsService = require('../services/superstarsService');

function isAdminUser(req) {
  return Boolean(req.user && ['admin', 'editor'].includes(req.user.role));
}

async function listSuperstars(req, res, next) {
  try {
    const result = await superstarsService.getSuperstars({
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
    const data = await superstarsService.getFeaturedSuperstars(req.query.limit);
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getSuperstarBySlug(req, res, next) {
  try {
    const data = await superstarsService.getSuperstarDetailBySlug(req.params.slug, isAdminUser(req));
    if (!data) {
      return res.status(404).json({ success: false, message: 'Superstar not found.' });
    }
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getSuperstarRivalries(req, res, next) {
  try {
    const superstar = await superstarsService.findSuperstarRowBySlug(req.params.slug);
    if (!superstar) {
      return res.status(404).json({ success: false, message: 'Superstar not found.' });
    }
    const data = await superstarsService.getSuperstarRivalriesById(superstar.id);
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getSuperstarMatches(req, res, next) {
  try {
    const superstar = await superstarsService.findSuperstarRowBySlug(req.params.slug);
    if (!superstar) {
      return res.status(404).json({ success: false, message: 'Superstar not found.' });
    }
    const data = await superstarsService.getSuperstarMatchesById(superstar.id, 50);
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getSuperstarChampionships(req, res, next) {
  try {
    const superstar = await superstarsService.findSuperstarRowBySlug(req.params.slug);
    if (!superstar) {
      return res.status(404).json({ success: false, message: 'Superstar not found.' });
    }
    const data = await superstarsService.getSuperstarChampionshipsById(superstar.id);
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function createSuperstar(req, res, next) {
  try {
    const data = await superstarsService.createSuperstarRecord(req.body);
    return res.status(201).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function updateSuperstar(req, res, next) {
  try {
    const data = await superstarsService.updateSuperstarRecord(req.params.id, req.body);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Superstar not found.' });
    }
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function deleteSuperstar(req, res, next) {
  try {
    const deleted = await superstarsService.deleteSuperstarRecord(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Superstar not found.' });
    }
    return res.json({ success: true, message: `Deleted superstar ${deleted.name}.` });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listSuperstars,
  getFeatured,
  getSuperstarBySlug,
  getSuperstarRivalries,
  getSuperstarMatches,
  getSuperstarChampionships,
  createSuperstar,
  updateSuperstar,
  deleteSuperstar,
};
