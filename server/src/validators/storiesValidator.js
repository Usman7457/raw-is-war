const { body, param } = require('express-validator');

const createStoryValidation = [
  body('title').trim().isLength({ min: 4, max: 200 }).withMessage('Article title must be 4–200 characters.'),
  body('excerpt').trim().isLength({ min: 10 }).withMessage('Article excerpt is required.'),
  body('content').trim().isLength({ min: 20 }).withMessage('Article content must be at least 20 characters.'),
  body('read_time_minutes').optional().isInt({ min: 1, max: 60 }).withMessage('Read time must be 1–60 minutes.'),
  body('status').optional().isIn(['draft', 'published']).withMessage('Status must be draft or published.'),
];

const updateStoryValidation = [
  param('id').isInt({ min: 1 }).withMessage('Invalid article ID.'),
  body('title').optional().trim().isLength({ min: 4, max: 200 }).withMessage('Invalid title.'),
  body('excerpt').optional().trim().isLength({ min: 10 }).withMessage('Invalid excerpt.'),
  body('content').optional().trim().isLength({ min: 20 }).withMessage('Invalid content.'),
  body('status').optional().isIn(['draft', 'published']).withMessage('Status must be draft or published.'),
];

module.exports = { createStoryValidation, updateStoryValidation };
