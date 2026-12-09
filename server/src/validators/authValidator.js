const { body } = require('express-validator');

const loginValidation = [
  body('email').trim().notEmpty().withMessage('Email or username is required.'),
  body('password').notEmpty().withMessage('Password is required.'),
];

module.exports = { loginValidation };
