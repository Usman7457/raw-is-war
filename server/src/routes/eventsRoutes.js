const express = require('express');
const eventsController = require('../controllers/eventsController');
const { authenticateToken, requireAdminRole, optionalAuthenticate } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { createEventValidation, updateEventValidation } = require('../validators/eventsValidator');
const { createMatchValidation } = require('../validators/matchesValidator');
const { idParamValidation } = require('../validators/superstarsValidator');
const { param } = require('express-validator');

const router = express.Router();

router.get('/', optionalAuthenticate, eventsController.listEvents);
router.get('/:slug', optionalAuthenticate, eventsController.getEventBySlug);
router.get('/:slug/matches', eventsController.getEventMatches);

router.post(
  '/',
  authenticateToken,
  requireAdminRole,
  createEventValidation,
  handleValidation,
  eventsController.createEvent
);

router.put(
  '/:id',
  authenticateToken,
  requireAdminRole,
  updateEventValidation,
  handleValidation,
  eventsController.updateEvent
);

router.delete(
  '/:id',
  authenticateToken,
  requireAdminRole,
  idParamValidation,
  handleValidation,
  eventsController.deleteEvent
);

router.post(
  '/:id/matches',
  authenticateToken,
  requireAdminRole,
  [param('id').isInt({ min: 1 }).withMessage('Invalid event ID.'), ...createMatchValidation],
  handleValidation,
  eventsController.addMatchToEvent
);

router.delete(
  '/matches/:id',
  authenticateToken,
  requireAdminRole,
  idParamValidation,
  handleValidation,
  eventsController.deleteMatch
);

module.exports = router;
