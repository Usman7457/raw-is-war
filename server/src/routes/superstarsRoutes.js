const express = require('express');
const superstarsController = require('../controllers/superstarsController');
const { authenticateToken, requireAdminRole, optionalAuthenticate } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const {
  createSuperstarValidation,
  updateSuperstarValidation,
  idParamValidation,
} = require('../validators/superstarsValidator');

const router = express.Router();

router.get('/', optionalAuthenticate, superstarsController.listSuperstars);
router.get('/featured', superstarsController.getFeatured);
router.get('/:slug', optionalAuthenticate, superstarsController.getSuperstarBySlug);
router.get('/:slug/rivalries', superstarsController.getSuperstarRivalries);
router.get('/:slug/matches', superstarsController.getSuperstarMatches);
router.get('/:slug/championships', superstarsController.getSuperstarChampionships);

router.post(
  '/',
  authenticateToken,
  requireAdminRole,
  createSuperstarValidation,
  handleValidation,
  superstarsController.createSuperstar
);

router.put(
  '/:id',
  authenticateToken,
  requireAdminRole,
  updateSuperstarValidation,
  handleValidation,
  superstarsController.updateSuperstar
);

router.delete(
  '/:id',
  authenticateToken,
  requireAdminRole,
  idParamValidation,
  handleValidation,
  superstarsController.deleteSuperstar
);

module.exports = router;
