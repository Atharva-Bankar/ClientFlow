const Task = require('../models/Task');
const User = require('../models/User');

// @desc    Get all tasks with filtering
// @route   GET /api/tasks
// @access  Private
exports.getTasks = async (req, res) => {
  try {
    const { status, priority, assignee, creator, team } = req.query;

    // Build filter object
    const filter = {};

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assignee) filter.assigneeId = assignee;
    if (creator) filter.creatorId = creator;
    if (team) filter.teamId = team;

    // For regular employees, only show their assigned tasks unless they're admin/manager
    if (req.user.role === 'employee' && !assignee) {
      filter.assigneeId = req.user.id;
    }

    const tasks = await Task.find(filter)
      .populate('assigneeId', 'name email')
      .populate('creatorId', 'name email')
      .populate('teamId', 'name')
      .sort('-createdAt');

    res.json(tasks);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get task by ID
// @route   GET /api/tasks/:id
// @access  Private
exports.getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assigneeId', 'name email')
      .populate('creatorId', 'name email')
      .populate('teamId', 'name');

    if (task) {
      // Check if user has permission to view this task
      const hasPermission =
        req.user.role === 'admin' ||
        req.user.role === 'manager' ||
        task.assigneeId._id.toString() === req.user.id ||
        task.creatorId._id.toString() === req.user.id;

      if (hasPermission) {
        res.json(task);
      } else {
        res.status(403).json({ message: 'Not authorized to view this task' });
      }
    } else {
      res.status(404).json({ message: 'Task not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private/Admin or Manager
exports.createTask = async (req, res) => {
  try {
    const { title, description, priority, deadline, assigneeId } = req.body;

    // Validate assignee if provided
    if (assigneeId) {
      const assignee = await User.findById(assigneeId);
      if (!assignee) {
        return res.status(404).json({ message: 'Assignee not found' });
      }
    }

    const task = await Task.create({
      title,
      description,
      priority: priority || 'medium',
      deadline: deadline || null,
      status: 'todo',
      assigneeId: assigneeId || null,
      creatorId: req.user.id,
      teamId: req.body.teamId || null
    });

    // Populate for response
    const populatedTask = await Task.findById(task._id)
      .populate('assigneeId', 'name email')
      .populate('creatorId', 'name email')
      .populate('teamId', 'name');

    res.status(201).json(populatedTask);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private/Admin, Manager, or Assignee (for status update)
exports.updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Check permissions
    const isAdminOrManager = req.user.role === 'admin' || req.user.role === 'manager';
    const isAssignee = task.assigneeId && task.assigneeId.toString() === req.user.id;

    // Only assignee can update status, admin/manager can update everything
    if (!isAdminOrManager && !isAssignee) {
      return res.status(403).json({ message: 'Not authorized to update this task' });
    }

    // If not admin/manager, only allow status updates
    if (!isAdminOrManager && isAssignee) {
      if (req.body.status) {
        task.status = req.body.status;
      } else {
        // Only status updates allowed for assignee
        return res.status(403).json({ message: 'Only status updates allowed' });
      }
    } else {
      // Admin/manager can update all fields
      task.title = req.body.title || task.title;
      task.description = req.body.description || task.description;
      task.priority = req.body.priority || task.priority;
      task.deadline = req.body.deadline || task.deadline;
      if (req.body.assigneeId !== undefined) {
        task.assigneeId = req.body.assigneeId || null;
      }
    }

    task.updatedAt = Date.now();
    const updatedTask = await task.save();

    // Populate for response
    const populatedTask = await Task.findById(updatedTask._id)
      .populate('assigneeId', 'name email')
      .populate('creatorId', 'name email')
      .populate('teamId', 'name');

    res.json(populatedTask);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private/Admin or Manager
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Check if user is admin or manager
    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      return res.status(403).json({ message: 'Not authorized to delete this task' });
    }

    await task.remove();
    res.json({ message: 'Task removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get comments for a task
// @route   GET /api/tasks/:taskId/comments
// @access  Private
exports.getTaskComments = async (req, res) => {
  try {
    const comments = await Comment.find({ taskId: req.params.taskId })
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
    const { content } = req.body;

    const comment = await Comment.create({
      taskId: req.params.taskId,
      userId: req.user.id,
      content
    });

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
// @access  Private
exports.deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Check if user is the comment author or admin/manager
    if (comment.userId.toString() !== req.user.id &&
        req.user.role !== 'admin' &&
        req.user.role !== 'manager') {
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    await comment.remove();
    res.json({ message: 'Comment removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};