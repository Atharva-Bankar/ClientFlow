const mongoose = require('mongoose');
const Task = require('../models/Task');
const { getManagedTeamScope, buildManagerTaskFilter } = require('../utils/teamScope');

// @desc    Get manager dashboard stats (all tasks for admin, own teams for manager)
// @route   GET /api/dashboard/manager
// @access  Private/Manager or Admin
exports.getManagerDashboard = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    let baseMatch = {};
    if (req.user.role === 'manager') {
      const scope = await getManagedTeamScope(req.user.id);
      const userObjId = new mongoose.Types.ObjectId(req.user.id);
      const memberObjIds = scope.memberIds.map((id) => new mongoose.Types.ObjectId(id));
      baseMatch = buildManagerTaskFilter(userObjId, {
        teamIds: scope.teamIds,
        memberIds: memberObjIds,
      });
    }

    const withScope = (extra) =>
      Object.keys(baseMatch).length ? { $and: [baseMatch, extra] } : extra;

    const [totalTasks, completedTasks, inProgressTasks, overdueTasks] = await Promise.all([
      Task.countDocuments(baseMatch),
      Task.countDocuments(withScope({ status: 'completed' })),
      Task.countDocuments(withScope({ status: 'inProgress' })),
      Task.countDocuments(withScope({
        status: { $ne: 'completed' },
        deadline: { $lt: new Date() },
      })),
    ]);

    const matchStage = Object.keys(baseMatch).length ? [{ $match: baseMatch }] : [];
    const [tasksByStatus, tasksByPriority, employeePerformance] = await Promise.all([
      Task.aggregate([...matchStage, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Task.aggregate([...matchStage, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
      Task.aggregate([
        { $match: withScope({ status: 'completed', assigneeId: { $ne: null } }) },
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
