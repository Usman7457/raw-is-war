const { body, param } = require('express-validator');

const createMediaValidation = [
  body('title').trim().isLength({ min: 2, max: 180 }).withMessage('Media title is required (2–180 chars).'),
  body('media_type').optional().isIn(['image', 'audio']).withMessage('media_type must be image or audio.'),
  body('entity_type')
    .optional()
    .isIn(['general', 'superstar', 'rivalry', 'event', 'championship', 'story'])
    .withMessage('Invalid entity_type.'),
  body('entity_id').optional({ nullable: true }).isInt({ min: 1 }).withMessage('entity_id must be positive.'),
  body('is_licensed').optional().isBoolean().withMessage('is_licensed must be boolean.'),
];

const updateMediaValidation = [
  param('id').isInt({ min: 1 }).withMessage('Invalid media record ID.'),
  body('title').optional().trim().isLength({ min: 2, max: 180 }).withMessage('Invalid title.'),
  body('is_licensed').optional().isBoolean().withMessage('is_licensed must be boolean.'),
];

module.exports = { createMediaValidation, updateMediaValidation };
