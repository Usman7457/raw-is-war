const express = require('express');
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const { handleValidation } = require('../middleware/validate');
const { loginValidation } = require('../validators/authValidator');

const router = express.Router();

router.post('/login', authLimiter, loginValidation, handleValidation, authController.login);
router.post('/logout', authenticateToken, authController.logout);
router.get('/me', authenticateToken, authController.getCurrentUser);

module.exports = router;
