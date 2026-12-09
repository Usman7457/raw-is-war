const storiesService = require('../services/storiesService');

function isAdminUser(req) {
  return Boolean(req.user && ['admin', 'editor'].includes(req.user.role));
}

async function listStories(req, res, next) {
  try {
    const admin = isAdminUser(req);
    const result = await storiesService.getStories({
      ...req.query,
      includeDrafts: admin && (req.query.include_drafts === 'true' || req.query.include_unverified === 'true'),
    });
    return res.json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
}

async function getStoryBySlug(req, res, next) {
  try {
    const data = await storiesService.getStoryBySlug(req.params.slug, isAdminUser(req));
    if (!data) {
      return res.status(404).json({ success: false, message: 'Article not found.' });
    }
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function createStory(req, res, next) {
  try {
    const data = await storiesService.createStoryRecord(req.body);
    return res.status(201).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function updateStory(req, res, next) {
  try {
    const data = await storiesService.updateStoryRecord(req.params.id, req.body);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Article not found.' });
    }
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function deleteStory(req, res, next) {
  try {
    const deleted = await storiesService.deleteStoryRecord(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Article not found.' });
    }
    return res.json({ success: true, message: `Deleted article ${deleted.title}.` });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listStories,
  getStoryBySlug,
  createStory,
  updateStory,
  deleteStory,
};
