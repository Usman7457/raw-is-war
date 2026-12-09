const express = require('express');
const archiveController = require('../controllers/archiveController');
const { authenticateToken, requireAdminRole } = require('../middleware/auth');

const router = express.Router();

router.get('/home', archiveController.getHomeData);
router.get('/eras', archiveController.getEras);
router.get('/about', archiveController.getAboutData);
router.get('/search', archiveController.globalSearch);
router.get('/admin/stats', authenticateToken, requireAdminRole, archiveController.getAdminStats);

module.exports = router;
