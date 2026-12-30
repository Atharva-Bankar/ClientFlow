const mongoose = require('mongoose');
const Task = require('../models/Task');

// @desc    Get manager dashboard stats
// @route   GET /api/dashboard/manager
// @access  Private/Manager or Admin
exports.getManagerDashboard = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const [totalTasks, completedTasks, inProgressTasks, overdueTasks] = await Promise.all([
      Task.countDocuments(),
      Task.countDocuments({ status: 'completed' }),
      Task.countDocuments({ status: 'inProgress' }),
      Task.countDocuments({
        status: { $ne: 'completed' },
        deadline: { $lt: new Date() },
      }),
    ]);

    const [tasksByStatus, tasksByPriority, employeePerformance] = await Promise.all([
      Task.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Task.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
      Task.aggregate([
        { $match: { status: 'completed', assigneeId: { $ne: null } } },
        {
          $lookup: {
            from: 'users',
            localField: 'assigneeId',
            foreignField: '_id',
            as: 'assignee',
          },
        },
        { $unwind: '$assignee' },
        {
          $group: {
            _id: { id: '$assignee._id', name: '$assignee.name' },
            completedTasks: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            employeeId: '$_id.id',
            employeeName: '$_id.name',
            completedTasks: 1,
          },
        },
        { $sort: { completedTasks: -1 } },
      ]),
    ]);

    res.json({
      stats: { totalTasks, completedTasks, inProgressTasks, overdueTasks },
      charts: { tasksByStatus, tasksByPriority, employeePerformance },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get employee dashboard stats
// @route   GET /api/dashboard/employee
// @access  Private
exports.getEmployeeDashboard = async (req, res, next) => {
  try {
    const userObjectId = new mongoose.Types.ObjectId(req.user.id);
    const scope = { assigneeId: userObjectId };

    const [totalTasks, completedTasks, inProgressTasks, overdueTasks, tasksByStatus] = await Promise.all([
      Task.countDocuments(scope),
      Task.countDocuments({ ...scope, status: 'completed' }),
      Task.countDocuments({ ...scope, status: 'inProgress' }),
      Task.countDocuments({
        ...scope,
        status: { $ne: 'completed' },
        deadline: { $lt: new Date() },
      }),
      Task.aggregate([
        { $match: scope },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    res.json({
      stats: { totalTasks, completedTasks, inProgressTasks, overdueTasks },
      charts: { tasksByStatus },
    });
  } catch (error) {
    next(error);
  }
};
