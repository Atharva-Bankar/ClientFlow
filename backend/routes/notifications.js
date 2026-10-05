const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

// @desc    Get notifications for user
// @route   GET /api/notifications
// @access  Private
router.get('/', protect, notificationController.getNotifications);

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id
// @access  Private
router.put('/:id', protect, notificationController.markAsRead);

// @desc    Mark all notifications as read
// @route   PUT /api/notifications
// @access  Private
router.put('/', protect, notificationController.markAllAsRead);

// @desc    Delete notification
// @route   DELETE /api/notifications/:id
// @access  Private
router.delete('/:id', protect, notificationController.deleteNotification);

module.exports = router;