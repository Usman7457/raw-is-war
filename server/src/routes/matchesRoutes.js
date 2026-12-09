const express = require('express');
const { body } = require('express-validator');
const matchesController = require('../controllers/matchesController');
const { authenticateToken, requireAdminRole, optionalAuthenticate } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { createMatchValidation, updateMatchValidation } = require('../validators/matchesValidator');
const { idParamValidation } = require('../validators/superstarsValidator');

const router = express.Router();

router.get('/', optionalAuthenticate, matchesController.listMatches);
router.get('/:id', idParamValidation, handleValidation, matchesController.getMatchById);

router.post(
  '/',
  authenticateToken,
  requireAdminRole,
  [body('event_id').isInt({ min: 1 }).withMessage('Valid event_id is required.'), ...createMatchValidation],
  handleValidation,
  matchesController.createMatch
);

router.put(
  '/:id',
  authenticateToken,
  requireAdminRole,
  updateMatchValidation,
  handleValidation,
  matchesController.updateMatch
);

router.delete(
  '/:id',
  authenticateToken,
  requireAdminRole,
  idParamValidation,
  handleValidation,
  matchesController.deleteMatch
);

module.exports = router;
