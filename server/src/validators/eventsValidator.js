const { body, param } = require('express-validator');
const { archiveMetadataValidation } = require('../middleware/validate');

const createEventValidation = [
  body('name').trim().isLength({ min: 3, max: 150 }).withMessage('Event name must be 3–150 characters.'),
  body('event_date').isISO8601().withMessage('Valid event date (YYYY-MM-DD) is required.'),
  body('venue').trim().notEmpty().withMessage('Venue is required.'),
  body('city').trim().notEmpty().withMessage('City is required.'),
  body('attendance').optional().isInt({ min: 0 }).withMessage('Attendance must be 0 or higher.'),
  body('summary').trim().isLength({ min: 10 }).withMessage('Summary must be at least 10 characters.'),
  ...archiveMetadataValidation,
];

const updateEventValidation = [
  param('id').isInt({ min: 1 }).withMessage('Invalid event ID.'),
  body('name').optional().trim().isLength({ min: 3, max: 150 }).withMessage('Invalid event name.'),
  body('event_date').optional().isISO8601().withMessage('Invalid event date.'),
  body('attendance').optional().isInt({ min: 0 }).withMessage('Attendance must be 0 or higher.'),
  ...archiveMetadataValidation,
];

module.exports = { createEventValidation, updateEventValidation };
