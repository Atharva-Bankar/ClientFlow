const Task = require('../models/Task');
const User = require('../models/User');
const Team = require('../models/Team');
const Comment = require('../models/Comment');
const { createNotification } = require('./notificationController');
const { getManagedTeamScope, buildManagerTaskFilter, canAccessTask } = require('../utils/teamScope');

const ALLOWED_STATUSES = ['todo', 'inProgress', 'completed'];
const ALLOWED_PRIORITIES = ['low', 'medium', 'high'];

const isPrivileged = (role) => role === 'admin' || role === 'manager';

// @desc    Get all tasks with filtering
// @route   GET /api/tasks
// @access  Private
exports.getTasks = async (req, res, next) => {
  try {
    const { status, priority, assignee, creator, team } = req.query;
    const clauses = [];

    if (status && ALLOWED_STATUSES.includes(status)) clauses.push({ status });
    if (priority && ALLOWED_PRIORITIES.includes(priority)) clauses.push({ priority });
    if (team) clauses.push({ teamId: team });

    if (req.user.role === 'admin') {
      if (assignee) clauses.push({ assigneeId: assignee });
      if (creator) clauses.push({ creatorId: creator });
    } else if (req.user.role === 'manager') {
      const scope = await getManagedTeamScope(req.user.id);
      clauses.push(buildManagerTaskFilter(req.user.id, scope));
      if (assignee) clauses.push({ assigneeId: assignee });
      if (creator) clauses.push({ creatorId: creator });
    } else {
      // Employees may only view tasks assigned to them or created by them
      clauses.push({ $or: [{ assigneeId: req.user.id }, { creatorId: req.user.id }] });
    }

    const filter = clauses.length === 0 ? {} : clauses.length === 1 ? clauses[0] : { $and: clauses };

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

    const scope = req.user.role === 'manager' ? await getManagedTeamScope(req.user.id) : null;
    if (!canAccessTask(task, req.user, scope)) {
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
      const scope = req.user.role === 'manager' ? await getManagedTeamScope(req.user.id) : null;

      if (req.body.teamId) {
        const team = await Team.findById(req.body.teamId);
        if (!team) return res.status(404).json({ message: 'Team not found' });
        if (scope && !scope.teamIdStrings.has(team._id.toString())) {
          return res.status(403).json({ message: 'Managers can only assign tasks to their own teams' });
        }
        teamId = team._id;
      }

      assigneeId = req.body.assigneeId || null;
      if (assigneeId) {
        const assignee = await User.findById(assigneeId);
        if (!assignee) return res.status(404).json({ message: 'Assignee not found' });
        if (scope && !scope.memberIdStrings.has(assignee._id.toString())) {
          return res.status(403).json({ message: 'Managers can only assign tasks to members of their own teams' });
        }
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
// @access  Private (Admin full edit; Manager own-team edit; Creator own task; Assignee status only)
exports.updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const scope = req.user.role === 'manager' ? await getManagedTeamScope(req.user.id) : null;
    const isAdmin = req.user.role === 'admin';
    const isManagerWithAccess = req.user.role === 'manager' && canAccessTask(task, req.user, scope);
    const privileged = isAdmin || isManagerWithAccess;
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
      if (req.body.teamId !== undefined) {
        if (req.body.teamId) {
          const team = await Team.findById(req.body.teamId);
          if (!team) return res.status(404).json({ message: 'Team not found' });
          if (scope && !scope.teamIdStrings.has(team._id.toString())) {
            return res.status(403).json({ message: 'Managers can only assign tasks to their own teams' });
          }
          task.teamId = team._id;
        } else {
          task.teamId = null;
        }
      }
      if (req.body.assigneeId !== undefined) {
        if (req.body.assigneeId) {
          const assignee = await User.findById(req.body.assigneeId);
          if (!assignee) return res.status(404).json({ message: 'Assignee not found' });
          if (scope && !scope.memberIdStrings.has(assignee._id.toString())) {
            return res.status(403).json({ message: 'Managers can only assign tasks to members of their own teams' });
          }
          task.assigneeId = assignee._id;
        } else {
          task.assigneeId = null;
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
// @access  Private (Admin, Manager of task's team, or Creator)
exports.deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const scope = req.user.role === 'manager' ? await getManagedTeamScope(req.user.id) : null;
    const isAdmin = req.user.role === 'admin';
    const isManagerWithAccess = req.user.role === 'manager' && canAccessTask(task, req.user, scope);
    const isCreator = task.creatorId?.toString() === req.user.id;
    if (!isAdmin && !isManagerWithAccess && !isCreator) {
      return res.status(403).json({ message: 'Not authorized to delete this task' });
    }

    await Comment.deleteMany({ taskId: task._id });
    await task.deleteOne();
    res.json({ message: 'Task removed' });
  } catch (error) {
    next(error);
  }
};
