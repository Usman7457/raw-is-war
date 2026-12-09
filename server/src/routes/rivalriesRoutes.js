const express = require('express');
const rivalriesController = require('../controllers/rivalriesController');
const { authenticateToken, requireAdminRole, optionalAuthenticate } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const {
  createRivalryValidation,
  updateRivalryValidation,
  createTimelineMomentValidation,
  updateTimelineMomentValidation,
} = require('../validators/rivalriesValidator');
const { idParamValidation } = require('../validators/superstarsValidator');

const router = express.Router();

router.get('/', optionalAuthenticate, rivalriesController.listRivalries);
router.get('/featured', rivalriesController.getFeatured);
router.get('/:slug', optionalAuthenticate, rivalriesController.getRivalryBySlug);
router.get('/:slug/timeline', rivalriesController.getRivalryTimeline);
router.get('/:slug/matches', rivalriesController.getRivalryMatches);

router.post(
  '/',
  authenticateToken,
  requireAdminRole,
  createRivalryValidation,
  handleValidation,
  rivalriesController.createRivalry
);

router.put(
  '/:id',
  authenticateToken,
  requireAdminRole,
  updateRivalryValidation,
  handleValidation,
  rivalriesController.updateRivalry
);

router.delete(
  '/:id',
  authenticateToken,
  requireAdminRole,
  idParamValidation,
  handleValidation,
  rivalriesController.deleteRivalry
);

// Rivalry timeline chapters CRUD
router.post(
  '/:id/timeline',
  authenticateToken,
  requireAdminRole,
  createTimelineMomentValidation,
  handleValidation,
  rivalriesController.addTimelineMoment
);

router.put(
  '/timeline/:id',
  authenticateToken,
  requireAdminRole,
  updateTimelineMomentValidation,
  handleValidation,
  rivalriesController.updateTimelineMoment
);

router.delete(
  '/timeline/:id',
  authenticateToken,
  requireAdminRole,
  idParamValidation,
  handleValidation,
  rivalriesController.deleteTimelineMoment
);

module.exports = router;
