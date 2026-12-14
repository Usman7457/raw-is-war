const { body, param } = require('express-validator');
const { archiveMetadataValidation } = require('../middleware/validate');

const createSuperstarValidation = [
  body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Ring name must be 2–120 characters.'),
  body('full_name').optional().trim().isLength({ max: 140 }).withMessage('Full name max 140 characters.'),
  body('bio').trim().isLength({ min: 10 }).withMessage('Biography must be at least 10 characters.'),
  body('finisher').trim().isLength({ min: 2, max: 120 }).withMessage('Finisher is required.'),
  body('alignment')
    .optional()
    .isIn(['Face', 'Heel', 'Tweener'])
    .withMessage('Alignment must be Face, Heel, or Tweener.'),
  body('status')
    .optional()
    .isIn(['Active', 'Legend', 'Hall of Fame', 'Retired'])
    .withMessage('Invalid superstar status.'),
  body('gender')
    .optional()
    .isIn(['Male', 'Female'])
    .withMessage('Gender must be Male or Female.'),
  body('weight_lbs')
    .optional()
    .isInt({ min: 90, max: 650 })
    .withMessage('Weight must be between 90 and 650 lbs.'),
  body('wins').optional().isInt({ min: 0 }).withMessage('Wins must be 0 or greater.'),
  body('losses').optional().isInt({ min: 0 }).withMessage('Losses must be 0 or greater.'),
  body('draws').optional().isInt({ min: 0 }).withMessage('Draws must be 0 or greater.'),
  body('archetype')
    .optional()
    .isIn(['brawler', 'technician', 'highflyer', 'powerhouse', 'hardcore', 'showman'])
    .withMessage('Invalid archetype.'),
  ...archiveMetadataValidation,
];

const updateSuperstarValidation = [
  param('id').isInt({ min: 1 }).withMessage('Invalid superstar ID.'),
  body('name').optional().trim().isLength({ min: 2, max: 120 }).withMessage('Name must be 2–120 characters.'),
  body('bio').optional().trim().isLength({ min: 10 }).withMessage('Bio must be at least 10 characters.'),
  body('alignment').optional().isIn(['Face', 'Heel', 'Tweener']).withMessage('Invalid alignment.'),
  body('status').optional().isIn(['Active', 'Legend', 'Hall of Fame', 'Retired']).withMessage('Invalid status.'),
  body('gender').optional().isIn(['Male', 'Female']).withMessage('Gender must be Male or Female.'),
  ...archiveMetadataValidation,
];

const idParamValidation = [
  param('id').isInt({ min: 1 }).withMessage('Invalid ID parameter.'),
];

module.exports = {
  createSuperstarValidation,
  updateSuperstarValidation,
  idParamValidation,
};
