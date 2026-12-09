const championshipsService = require('../services/championshipsService');

function isAdminUser(req) {
  return Boolean(req.user && ['admin', 'editor'].includes(req.user.role));
}

async function listChampionships(req, res, next) {
  try {
    const data = await championshipsService.getChampionships({
      ...req.query,
      includeUnverified: isAdminUser(req) && req.query.include_unverified === 'true',
    });
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getChampionshipBySlug(req, res, next) {
  try {
    const data = await championshipsService.getChampionshipDetailBySlug(req.params.slug, isAdminUser(req));
    if (!data) {
      return res.status(404).json({ success: false, message: 'Championship not found.' });
    }
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getChampionshipReigns(req, res, next) {
  try {
    const championship = await championshipsService.findChampionshipBySlug(req.params.slug);
    if (!championship) {
      return res.status(404).json({ success: false, message: 'Championship not found.' });
    }
    const data = await championshipsService.getChampionshipReignsById(championship.id);
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function createChampionship(req, res, next) {
  try {
    const data = await championshipsService.createChampionshipRecord(req.body);
    return res.status(201).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function updateChampionship(req, res, next) {
  try {
    const data = await championshipsService.updateChampionshipRecord(req.params.id, req.body);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Championship not found.' });
    }
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function deleteChampionship(req, res, next) {
  try {
    const deleted = await championshipsService.deleteChampionshipRecord(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Championship not found.' });
    }
    return res.json({ success: true, message: `Deleted championship ${deleted.name}.` });
  } catch (err) {
    return next(err);
  }
}

async function addReign(req, res, next) {
  try {
    const data = await championshipsService.addReignRecord(req.params.id, req.body);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Championship not found.' });
    }
    return res.status(201).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function updateReign(req, res, next) {
  try {
    const data = await championshipsService.updateReignRecord(req.params.id, req.body);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Reign record not found.' });
    }
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function deleteReign(req, res, next) {
  try {
    const deleted = await championshipsService.deleteReignRecord(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Reign record not found.' });
    }
    return res.json({ success: true, message: 'Reign record deleted.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listChampionships,
  getChampionshipBySlug,
  getChampionshipReigns,
  createChampionship,
  updateChampionship,
  deleteChampionship,
  addReign,
  updateReign,
  deleteReign,
};
