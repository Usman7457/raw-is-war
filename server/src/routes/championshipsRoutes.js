const express = require('express');
const championshipsController = require('../controllers/championshipsController');
const { authenticateToken, requireAdminRole, optionalAuthenticate } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const {
  createChampionshipValidation,
  updateChampionshipValidation,
  createReignValidation,
  updateReignValidation,
} = require('../validators/championshipsValidator');
const { idParamValidation } = require('../validators/superstarsValidator');

const router = express.Router();

router.get('/', optionalAuthenticate, championshipsController.listChampionships);
router.get('/:slug', optionalAuthenticate, championshipsController.getChampionshipBySlug);
router.get('/:slug/reigns', championshipsController.getChampionshipReigns);

router.post(
  '/',
  authenticateToken,
  requireAdminRole,
  createChampionshipValidation,
  handleValidation,
  championshipsController.createChampionship
);

router.put(
  '/:id',
  authenticateToken,
  requireAdminRole,
  updateChampionshipValidation,
  handleValidation,
  championshipsController.updateChampionship
);

router.delete(
  '/:id',
  authenticateToken,
  requireAdminRole,
  idParamValidation,
  handleValidation,
  championshipsController.deleteChampionship
);

router.post(
  '/:id/reigns',
  authenticateToken,
  requireAdminRole,
  createReignValidation,
  handleValidation,
  championshipsController.addReign
);

router.put(
  '/reigns/:id',
  authenticateToken,
  requireAdminRole,
  updateReignValidation,
  handleValidation,
  championshipsController.updateReign
);

router.delete(
  '/reigns/:id',
  authenticateToken,
  requireAdminRole,
  idParamValidation,
  handleValidation,
  championshipsController.deleteReign
);

module.exports = router;
