const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { protect, authorizeRole } = require('../middleware/auth');

// @desc    Get manager dashboard stats
// @route   GET /api/dashboard/manager
// @access  Private/Manager
router.get('/manager', protect, authorizeRole('admin', 'manager'), dashboardController.getManagerDashboard);

// @desc    Get employee dashboard stats
// @route   GET /api/dashboard/employee
// @access  Private
router.get('/employee', protect, dashboardController.getEmployeeDashboard);

module.exports = router;