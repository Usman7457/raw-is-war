const { body, param } = require('express-validator');
const { archiveMetadataValidation } = require('../middleware/validate');

const createChampionshipValidation = [
  body('name').trim().isLength({ min: 3, max: 150 }).withMessage('Championship name is required.'),
  body('established_year').isInt({ min: 1900, max: 2100 }).withMessage('Valid established year is required.'),
  body('description').trim().isLength({ min: 10 }).withMessage('Description must be at least 10 characters.'),
  body('status').optional().isIn(['Active', 'Retired']).withMessage('Status must be Active or Retired.'),
  body('belt_tier')
    .optional()
    .isIn(['world', 'secondary', 'tag', 'hardcore', 'womens'])
    .withMessage('Invalid belt tier.'),
  ...archiveMetadataValidation,
];

const updateChampionshipValidation = [
  param('id').isInt({ min: 1 }).withMessage('Invalid championship ID.'),
  body('name').optional().trim().isLength({ min: 3, max: 150 }).withMessage('Invalid championship name.'),
  body('status').optional().isIn(['Active', 'Retired']).withMessage('Invalid status.'),
  ...archiveMetadataValidation,
];

const createReignValidation = [
  param('id').isInt({ min: 1 }).withMessage('Invalid championship ID.'),
  body('superstar_id').isInt({ min: 1 }).withMessage('Champion superstar is required.'),
  body('won_date').isISO8601().withMessage('Valid won date is required.'),
  body('won_at_event_name').trim().notEmpty().withMessage('Event name where title was won is required.'),
];

const updateReignValidation = [
  param('id').isInt({ min: 1 }).withMessage('Invalid reign ID.'),
  body('won_date').optional().isISO8601().withMessage('Valid won date is required.'),
  body('lost_date').optional({ nullable: true }).isISO8601().withMessage('Valid lost date is required.'),
];

module.exports = {
  createChampionshipValidation,
  updateChampionshipValidation,
  createReignValidation,
  updateReignValidation,
};
