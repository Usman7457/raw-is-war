const { body, param } = require('express-validator');
const { archiveMetadataValidation } = require('../middleware/validate');

const createRivalryValidation = [
  body('title').trim().isLength({ min: 3, max: 180 }).withMessage('Title must be 3–180 characters.'),
  body('start_year').isInt({ min: 1950, max: 2100 }).withMessage('Valid start year is required.'),
  body('intensity_rating')
    .optional()
    .isInt({ min: 1, max: 10 })
    .withMessage('Intensity rating must be between 1 and 10.'),
  body('status')
    .optional()
    .isIn(['Classic', 'Ongoing', 'Resolved'])
    .withMessage('Status must be Classic, Ongoing, or Resolved.'),
  body('summary').trim().isLength({ min: 10 }).withMessage('Summary must be at least 10 characters.'),
  ...archiveMetadataValidation,
];

const updateRivalryValidation = [
  param('id').isInt({ min: 1 }).withMessage('Invalid rivalry ID.'),
  body('title').optional().trim().isLength({ min: 3, max: 180 }).withMessage('Title must be 3–180 characters.'),
  body('intensity_rating').optional().isInt({ min: 1, max: 10 }).withMessage('Intensity must be 1–10.'),
  body('status').optional().isIn(['Classic', 'Ongoing', 'Resolved']).withMessage('Invalid status.'),
  ...archiveMetadataValidation,
];

const createTimelineMomentValidation = [
  param('id').isInt({ min: 1 }).withMessage('Invalid rivalry ID.'),
  body('moment_date').isISO8601().withMessage('Valid moment date (YYYY-MM-DD) is required.'),
  body('title').trim().isLength({ min: 3, max: 180 }).withMessage('Timeline chapter title is required.'),
  body('description').trim().isLength({ min: 10 }).withMessage('Timeline chapter description is required.'),
  body('significance_order').optional().isInt({ min: 1 }).withMessage('Order must be positive.'),
];

const updateTimelineMomentValidation = [
  param('id').isInt({ min: 1 }).withMessage('Invalid timeline moment ID.'),
  body('moment_date').optional().isISO8601().withMessage('Valid moment date is required.'),
  body('title').optional().trim().isLength({ min: 3, max: 180 }).withMessage('Invalid title.'),
  body('description').optional().trim().isLength({ min: 5 }).withMessage('Invalid description.'),
];

module.exports = {
  createRivalryValidation,
  updateRivalryValidation,
  createTimelineMomentValidation,
  updateTimelineMomentValidation,
};
