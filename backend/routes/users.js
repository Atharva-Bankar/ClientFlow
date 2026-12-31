const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect, authorizeRole } = require('../middleware/auth');

// @desc    Get lightweight directory for team/task assignment
// @route   GET /api/users/directory
// @access  Private/Admin or Manager
router.get('/directory', protect, authorizeRole('admin', 'manager'), userController.getUserDirectory);

// @desc    Get all users
// @route   GET /api/users
// @access  Private/Admin
router.get('/', protect, authorizeRole('admin'), userController.getUsers);

// @desc    Get user by ID
// @route   GET /api/users/:id
// @access  Private/Admin
router.get('/:id', protect, authorizeRole('admin'), userController.getUserById);

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private/Admin or Self
router.put('/:id', protect, userController.updateUser);

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private/Admin
router.delete('/:id', protect, authorizeRole('admin'), userController.deleteUser);

module.exports = router;
