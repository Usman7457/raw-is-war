const express = require('express');
const mediaController = require('../controllers/mediaController');
const { authenticateToken, requireAdminRole } = require('../middleware/auth');
const { submissionLimiter } = require('../middleware/rateLimiter');
const { uploadSingleMedia, verifyUploadedFile } = require('../middleware/upload');
const { handleValidation } = require('../middleware/validate');
const { createMediaValidation, updateMediaValidation } = require('../validators/mediaValidator');
const { idParamValidation } = require('../validators/superstarsValidator');

const router = express.Router();

router.get('/', mediaController.listMedia);
router.get('/:id', idParamValidation, handleValidation, mediaController.getMediaById);

router.post(
  '/',
  authenticateToken,
  requireAdminRole,
  submissionLimiter,
  uploadSingleMedia,
  verifyUploadedFile,
  createMediaValidation,
  handleValidation,
  mediaController.createMedia
);

router.put(
  '/:id',
  authenticateToken,
  requireAdminRole,
  updateMediaValidation,
  handleValidation,
  mediaController.updateMedia
);

router.delete(
  '/:id',
  authenticateToken,
  requireAdminRole,
  idParamValidation,
  handleValidation,
  mediaController.deleteMedia
);

module.exports = router;
