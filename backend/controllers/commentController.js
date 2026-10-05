const Comment = require('../models/Comment');
const Task = require('../models/Task');

// @desc    Get comments for a task
// @route   GET /api/tasks/:taskId/comments
// @access  Private
exports.getTaskComments = async (req, res) => {
  try {
    const { taskId } = req.params;

    // Check if task exists
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Check if user has permission to view this task
    const hasPermission =
      req.user.role === 'admin' ||
      req.user.role === 'manager' ||
      task.assigneeId.toString() === req.user.id ||
      task.creatorId.toString() === req.user.id;

    if (!hasPermission) {
      return res.status(403).json({ message: 'Not authorized to view this task' });
    }

    const comments = await Comment.find({ taskId })
      .populate('userId', 'name email')
      .sort('-createdAt');

    res.json(comments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Create a comment
// @route   POST /api/tasks/:taskId/comments
// @access  Private
exports.createComment = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { content } = req.body;

    // Check if task exists
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Check if user has permission to comment on this task
    const hasPermission =
      req.user.role === 'admin' ||
      req.user.role === 'manager' ||
      task.assigneeId.toString() === req.user.id ||
      task.creatorId.toString() === req.user.id;

    if (!hasPermission) {
      return res.status(403).json({ message: 'Not authorized to comment on this task' });
    }

    const comment = await Comment.create({
      taskId,
      userId: req.user.id,
      content
    });

    // Populate user info for response
    const populatedComment = await Comment.findById(comment._id)
      .populate('userId', 'name email');

    res.status(201).json(populatedComment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete a comment
// @route   DELETE /api/comments/:id
// @access  Private (Admin, Manager, or Comment Author)
exports.deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Check if user is admin, manager, or the comment author
    const isAuthor = comment.userId.toString() === req.user.id;
    const isAdminOrManager = req.user.role === 'admin' || req.user.role === 'manager';

    if (!isAuthor && !isAdminOrManager) {
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    await comment.remove();
    res.json({ message: 'Comment removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};