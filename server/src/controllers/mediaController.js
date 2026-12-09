const mediaService = require('../services/mediaService');

async function listMedia(req, res, next) {
  try {
    const result = await mediaService.getMediaRecords(req.query);
    return res.json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
}

async function getMediaById(req, res, next) {
  try {
    const data = await mediaService.getMediaById(req.params.id);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Media record not found.' });
    }
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function createMedia(req, res, next) {
  try {
    const data = await mediaService.createMediaRecord(req.body, req.file, req.user?.id);
    return res.status(201).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function updateMedia(req, res, next) {
  try {
    const data = await mediaService.updateMediaRecord(req.params.id, req.body);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Media record not found.' });
    }
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function deleteMedia(req, res, next) {
  try {
    const deleted = await mediaService.deleteMediaRecord(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Media record not found.' });
    }
    return res.json({ success: true, message: `Deleted media record ${deleted.title}.` });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listMedia,
  getMediaById,
  createMedia,
  updateMedia,
  deleteMedia,
};
