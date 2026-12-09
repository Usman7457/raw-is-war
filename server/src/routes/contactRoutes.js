const express = require('express');
const contactController = require('../controllers/contactController');
const { authenticateToken, requireAdminRole } = require('../middleware/auth');
const { submissionLimiter } = require('../middleware/rateLimiter');
const { handleValidation } = require('../middleware/validate');
const {
  submitContactValidation,
  updateContactStatusValidation,
} = require('../validators/contactValidator');
const { idParamValidation } = require('../validators/superstarsValidator');

const router = express.Router();

router.post(
  '/',
  submissionLimiter,
  submitContactValidation,
  handleValidation,
  contactController.submitContact
);

router.get('/', authenticateToken, requireAdminRole, contactController.listMessages);

router.patch(
  '/:id',
  authenticateToken,
  requireAdminRole,
  updateContactStatusValidation,
  handleValidation,
  contactController.updateMessageStatus
);

router.delete(
  '/:id',
  authenticateToken,
  requireAdminRole,
  idParamValidation,
  handleValidation,
  contactController.deleteMessage
);

module.exports = router;
