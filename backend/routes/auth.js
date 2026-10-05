const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
router.post('/register', authController.register);

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
router.post('/login', authController.login);

// @desc    Get user profile
// @route   GET /api/auth/me
// @access  Private
router.get('/me', protect, authController.getMe);

module.exports = router;