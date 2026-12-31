const Comment = require('../models/Comment');
const Task = require('../models/Task');
const { createNotification } = require('./notificationController');
const { getManagedTeamScope, canAccessTask } = require('../utils/teamScope');

// @desc    Get comments for a task
// @route   GET /api/tasks/:taskId/comments
// @access  Private
exports.getTaskComments = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.taskId);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    const scope = req.user.role === 'manager' ? await getManagedTeamScope(req.user.id) : null;
    if (!canAccessTask(task, req.user, scope)) {
      return res.status(403).json({ message: 'Not authorized to view comments on this task' });
    }

    const comments = await Comment.find({ taskId: task._id })
      .populate('userId', 'name email')
      .sort('-createdAt');

    res.json(comments);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a comment
// @route   POST /api/tasks/:taskId/comments
// @access  Private
exports.createComment = async (req, res, next) => {
  try {
    const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
    if (!content) return res.status(400).json({ message: 'Comment content is required' });

    const task = await Task.findById(req.params.taskId);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    const scope = req.user.role === 'manager' ? await getManagedTeamScope(req.user.id) : null;
    if (!canAccessTask(task, req.user, scope)) {
      return res.status(403).json({ message: 'Not authorized to comment on this task' });
    }

    const comment = await Comment.create({
      taskId: task._id,
      userId: req.user.id,
      content,
    });

    const populatedComment = await Comment.findById(comment._id)
      .populate('userId', 'name email');

    const recipients = new Set();
    if (task.assigneeId && task.assigneeId.toString() !== req.user.id) recipients.add(task.assigneeId.toString());
    if (task.creatorId && task.creatorId.toString() !== req.user.id) recipients.add(task.creatorId.toString());
    for (const userId of recipients) {
      await createNotification(userId, `New comment on "${task.title}"`, task._id);
    }

    res.status(201).json(populatedComment);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a comment
// @route   DELETE /api/tasks/comments/:id
// @access  Private (Admin, Manager of task's team, or Comment Author)
exports.deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ message: 'Comment not found' });

    const isAuthor = comment.userId?.toString() === req.user.id;
    let canModerate = req.user.role === 'admin';
    if (!canModerate && req.user.role === 'manager') {
      const task = await Task.findById(comment.taskId);
      if (task) {
        const scope = await getManagedTeamScope(req.user.id);
        canModerate = canAccessTask(task, req.user, scope);
      }
    }
    if (!isAuthor && !canModerate) {
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    await comment.deleteOne();
    res.json({ message: 'Comment removed' });
  } catch (error) {
    next(error);
  }
};
