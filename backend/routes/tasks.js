const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskController');
const { protect } = require('../middleware/auth');

// @desc    Get all tasks with filtering
// @route   GET /api/tasks
// @access  Private
router.get('/', protect, taskController.getTasks);

// @desc    Get task by ID
// @route   GET /api/tasks/:id
// @access  Private
router.get('/:id', protect, taskController.getTaskById);

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private/Admin or Manager
router.post('/', protect, taskController.createTask);

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private/Admin, Manager, or Assignee
router.put('/:id', protect, taskController.updateTask);

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private/Admin or Manager
router.delete('/:id', protect, taskController.deleteTask);

// @desc    Get comments for a task
// @route   GET /api/tasks/:taskId/comments
// @access  Private
router.get('/:taskId/comments', taskController.getTaskComments);

// @desc    Create a comment
// @route   POST /api/tasks/:taskId/comments
// @access  Private
router.post('/:taskId/comments', taskController.createComment);

// @desc    Delete a comment
// @route   DELETE /api/comments/:id
// @access  Private
router.delete('/comments/:id', taskController.deleteComment);

module.exports = router;