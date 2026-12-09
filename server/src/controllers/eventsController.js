const eventsService = require('../services/eventsService');
const matchesService = require('../services/matchesService');

function isAdminUser(req) {
  return Boolean(req.user && ['admin', 'editor'].includes(req.user.role));
}

async function listEvents(req, res, next) {
  try {
    const result = await eventsService.getEvents({
      ...req.query,
      includeUnverified: isAdminUser(req) && req.query.include_unverified === 'true',
    });
    return res.json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
}

async function getEventBySlug(req, res, next) {
  try {
    const data = await eventsService.getEventDetailBySlug(req.params.slug, isAdminUser(req));
    if (!data) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getEventMatches(req, res, next) {
  try {
    const event = await eventsService.findEventBySlug(req.params.slug);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }
    const data = await eventsService.getEventMatchesById(event.id);
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function createEvent(req, res, next) {
  try {
    const data = await eventsService.createEventRecord(req.body);
    return res.status(201).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function updateEvent(req, res, next) {
  try {
    const data = await eventsService.updateEventRecord(req.params.id, req.body);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function deleteEvent(req, res, next) {
  try {
    const deleted = await eventsService.deleteEventRecord(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }
    return res.json({ success: true, message: `Deleted event ${deleted.name}.` });
  } catch (err) {
    return next(err);
  }
}

async function addMatchToEvent(req, res, next) {
  try {
    const data = await matchesService.createMatchRecord(req.params.id, req.body);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }
    return res.status(201).json({ success: true, data });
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
    return res.json({ success: true, message: 'Match removed from event card.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listEvents,
  getEventBySlug,
  getEventMatches,
  createEvent,
  updateEvent,
  deleteEvent,
  addMatchToEvent,
  deleteMatch,
};
