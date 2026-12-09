const { body, param } = require('express-validator');

const submitContactValidation = [
  body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Please enter your name (2–120 chars).'),
  body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
  body('subject').trim().isLength({ min: 3, max: 180 }).withMessage('Subject must be 3–180 characters.'),
  body('category')
    .optional()
    .isIn(['General Inquiry', 'Rivalry Submission', 'Archival Correction', 'Media & Licensing'])
    .withMessage('Invalid inquiry category.'),
  body('message').trim().isLength({ min: 10, max: 3000 }).withMessage('Message must be at least 10 characters.'),
];

const updateContactStatusValidation = [
  param('id').isInt({ min: 1 }).withMessage('Invalid message ID.'),
  body('status').isIn(['unread', 'read', 'archived']).withMessage('Invalid message status.'),
];

module.exports = { submitContactValidation, updateContactStatusValidation };
