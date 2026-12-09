const { body, param } = require('express-validator');
const { archiveMetadataValidation } = require('../middleware/validate');

const createMatchValidation = [
  body('match_type').trim().notEmpty().withMessage('Match type is required.'),
  body('stipulation').optional().trim().isLength({ max: 180 }).withMessage('Stipulation max 180 chars.'),
  body('duration_minutes').optional().isInt({ min: 1 }).withMessage('Duration must be at least 1 minute.'),
  body('rating').optional().isFloat({ min: 0, max: 5 }).withMessage('Rating must be between 0 and 5.'),
  body('participant_ids').optional().isArray().withMessage('participant_ids must be an array.'),
  ...archiveMetadataValidation,
];

const updateMatchValidation = [
  param('id').isInt({ min: 1 }).withMessage('Invalid match ID.'),
  body('match_type').optional().trim().notEmpty().withMessage('Match type cannot be empty.'),
  body('rating').optional().isFloat({ min: 0, max: 5 }).withMessage('Rating must be between 0 and 5.'),
  ...archiveMetadataValidation,
];

module.exports = { createMatchValidation, updateMatchValidation };
