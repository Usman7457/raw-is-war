const { body, validationResult } = require('express-validator');

const archiveMetadataValidation = [
  body('source_references')
    .optional({ nullable: true })
    .isString()
    .isLength({ max: 5000 })
    .withMessage('Source references must be text up to 5000 characters.'),
  body('verification_status')
    .optional()
    .isIn(['verified', 'pending_verification'])
    .withMessage('Verification status must be verified or pending_verification.'),
  body('is_published')
    .optional()
    .isBoolean()
    .withMessage('is_published must be a boolean.'),
];

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed. Please review the highlighted fields.',
      errors: errors.array().map((e) => ({
        field: e.path,
        message: e.msg,
      })),
    });
  }
  return next();
}

module.exports = { handleValidation, archiveMetadataValidation };
