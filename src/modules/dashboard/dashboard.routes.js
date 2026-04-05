const express = require('express');
const { authenticate, authorize } = require('../../middlewares/index');
const dashboardController = require('./dashboard.controller');

const router = express.Router();

// Viewers manage their own records only — dashboard is for analysts and admins
router.use(authenticate, authorize('admin', 'analyst'));

router.get('/summary',    dashboardController.summary);
router.get('/trends',     dashboardController.trends);
router.get('/categories', dashboardController.categories);

module.exports = router;