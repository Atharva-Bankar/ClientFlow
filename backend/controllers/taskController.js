const Task = require('../models/Task');
const User = require('../models/User');
const Team = require('../models/Team');
const Comment = require('../models/Comment');
const { createNotification } = require('./notificationController');

const ALLOWED_STATUSES = ['todo', 'inProgress', 'completed'];
const ALLOWED_PRIORITIES = ['low', 'medium', 'high'];

const isPrivileged = (role) => role === 'admin' || role === 'manager';

const canAccessTask = (task, user) => {
  if (isPrivileged(user.role)) return true;
  const assigneeId = task.assigneeId?._id ? task.assigneeId._id.toString() : task.assigneeId?.toString();
  const creatorId = task.creatorId?._id ? task.creatorId._id.toString() : task.creatorId?.toString();
  return assigneeId === user.id || creatorId === user.id;
};

// @desc    Get all tasks with filtering
// @route   GET /api/tasks
// @access  Private
exports.getTasks = async (req, res, next) => {
  try {
    const { status, priority, assignee, creator, team } = req.query;
    const filter = {};

    if (status && ALLOWED_STATUSES.includes(status)) filter.status = status;
    if (priority && ALLOWED_PRIORITIES.includes(priority)) filter.priority = priority;
    if (team) filter.teamId = team;

    if (isPrivileged(req.user.role)) {
      if (assignee) filter.assigneeId = assignee;
      if (creator) filter.creatorId = creator;
    } else {
      // Employees may only view tasks assigned to them or created by them
      filter.$or = [{ assigneeId: req.user.id }, { creatorId: req.user.id }];
    }

    const tasks = await Task.find(filter)
      .populate('assigneeId', 'name email')
      .populate('creatorId', 'name email')
      .populate('teamId', 'name')
      .sort('-createdAt');

    res.json(tasks);
  } catch (error) {
    next(error);
  }
};

// @desc    Get task by ID
// @route   GET /api/tasks/:id
// @access  Private
exports.getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assigneeId', 'name email')
      .populate('creatorId', 'name email')
      .populate('teamId', 'name');

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    if (!canAccessTask(task, req.user)) {
      return res.status(403).json({ message: 'Not authorized to view this task' });
    }

    res.json(task);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private (employees can create self-assigned personal tasks)
exports.createTask = async (req, res, next) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    if (!title) return res.status(400).json({ message: 'Task title is required' });

    const priority = req.body.priority || 'medium';
    if (!ALLOWED_PRIORITIES.includes(priority)) {
      return res.status(400).json({ message: 'Invalid priority' });
    }

    const status = req.body.status || 'todo';
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    let assigneeId = req.user.id;
    let teamId = null;

    if (isPrivileged(req.user.role)) {
      assigneeId = req.body.assigneeId || null;
      if (assigneeId) {
        const assignee = await User.findById(assigneeId);
        if (!assignee) return res.status(404).json({ message: 'Assignee not found' });
      }
      if (req.body.teamId) {
        const team = await Team.findById(req.body.teamId);
        if (!team) return res.status(404).json({ message: 'Team not found' });
        teamId = team._id;
      }
    } else if (req.body.assigneeId && req.body.assigneeId !== req.user.id) {
      return res.status(403).json({ message: 'Employees can only create tasks for themselves' });
    }

    const task = await Task.create({
      title,
      description: typeof req.body.description === 'string' ? req.body.description.trim() : '',
      priority,
      deadline: req.body.deadline || null,
      status,
      assigneeId,
      creatorId: req.user.id,
      teamId,
    });

    const populatedTask = await Task.findById(task._id)
      .populate('assigneeId', 'name email')
      .populate('creatorId', 'name email')
      .populate('teamId', 'name');

    if (assigneeId && assigneeId.toString() !== req.user.id) {
      await createNotification(assigneeId, `New task assigned: "${title}"`, task._id);
    }

    res.status(201).json(populatedTask);
  } catch (error) {
    next(error);
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private (Admin/Manager full edit; Creator own task; Assignee status only)
exports.updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const privileged = isPrivileged(req.user.role);
    const isCreator = task.creatorId?.toString() === req.user.id;
    const isAssignee = task.assigneeId?.toString() === req.user.id;

    if (!privileged && !isCreator && !isAssignee) {
      return res.status(403).json({ message: 'Not authorized to update this task' });
    }

    if (req.body.status !== undefined) {
      if (!ALLOWED_STATUSES.includes(req.body.status)) {
        return res.status(400).json({ message: 'Invalid status' });
      }
      task.status = req.body.status;
    }

    if (privileged || isCreator) {
      if (req.body.title !== undefined) {
        const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
        if (!title) return res.status(400).json({ message: 'Task title cannot be empty' });
        task.title = title;
      }
      if (req.body.description !== undefined) {
        task.description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
      }
      if (req.body.priority !== undefined) {
        if (!ALLOWED_PRIORITIES.includes(req.body.priority)) {
          return res.status(400).json({ message: 'Invalid priority' });
        }
        task.priority = req.body.priority;
      }
      if (req.body.deadline !== undefined) {
        task.deadline = req.body.deadline || null;
      }
    } else if (req.body.status === undefined) {
      return res.status(403).json({ message: 'Assignees may only update task status' });
    }

    const previousAssignee = task.assigneeId?.toString() || null;
    if (privileged) {
      if (req.body.assigneeId !== undefined) {
        if (req.body.assigneeId) {
          const assignee = await User.findById(req.body.assigneeId);
          if (!assignee) return res.status(404).json({ message: 'Assignee not found' });
          task.assigneeId = assignee._id;
        } else {
          task.assigneeId = null;
        }
      }
      if (req.body.teamId !== undefined) {
        if (req.body.teamId) {
          const team = await Team.findById(req.body.teamId);
          if (!team) return res.status(404).json({ message: 'Team not found' });
          task.teamId = team._id;
        } else {
          task.teamId = null;
        }
      }
    }

    task.updatedAt = Date.now();
    await task.save();

    const populatedTask = await Task.findById(task._id)
      .populate('assigneeId', 'name email')
      .populate('creatorId', 'name email')
      .populate('teamId', 'name');

    const nextAssignee = task.assigneeId?.toString() || null;
    if (nextAssignee && nextAssignee !== previousAssignee && nextAssignee !== req.user.id) {
      await createNotification(nextAssignee, `Task assigned to you: "${task.title}"`, task._id);
    }

    res.json(populatedTask);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private (Admin/Manager or Creator)
exports.deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const privileged = isPrivileged(req.user.role);
    const isCreator = task.creatorId?.toString() === req.user.id;
    if (!privileged && !isCreator) {
      return res.status(403).json({ message: 'Not authorized to delete this task' });
    }

    await Comment.deleteMany({ taskId: task._id });
    await task.deleteOne();
    res.json({ message: 'Task removed' });
  } catch (error) {
    next(error);
  }
};
