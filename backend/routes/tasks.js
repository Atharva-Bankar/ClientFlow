const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskController');
const commentController = require('../controllers/commentController');
const { protect } = require('../middleware/auth');

// All task and comment routes require authentication
router.use(protect);

// Static comment deletion route before /:id
router.delete('/comments/:id', commentController.deleteComment);

// Task CRUD
router.get('/', taskController.getTasks);
router.post('/', taskController.createTask);
router.get('/:id', taskController.getTaskById);
router.put('/:id', taskController.updateTask);
router.delete('/:id', taskController.deleteTask);

// Task comments
router.get('/:taskId/comments', commentController.getTaskComments);
router.post('/:taskId/comments', commentController.createComment);

module.exports = router;
