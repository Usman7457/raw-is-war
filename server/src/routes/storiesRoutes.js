const express = require('express');
const storiesController = require('../controllers/storiesController');
const { authenticateToken, requireAdminRole, optionalAuthenticate } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { createStoryValidation, updateStoryValidation } = require('../validators/storiesValidator');
const { idParamValidation } = require('../validators/superstarsValidator');

const router = express.Router();

router.get('/', optionalAuthenticate, storiesController.listStories);
router.get('/:slug', optionalAuthenticate, storiesController.getStoryBySlug);

router.post(
  '/',
  authenticateToken,
  requireAdminRole,
  createStoryValidation,
  handleValidation,
  storiesController.createStory
);

router.put(
  '/:id',
  authenticateToken,
  requireAdminRole,
  updateStoryValidation,
  handleValidation,
  storiesController.updateStory
);

router.delete(
  '/:id',
  authenticateToken,
  requireAdminRole,
  idParamValidation,
  handleValidation,
  storiesController.deleteStory
);

module.exports = router;
