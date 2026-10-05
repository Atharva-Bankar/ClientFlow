const Task = require('../models/Task');
const User = require('../models/User');

// @desc    Get manager dashboard stats
// @route   GET /api/dashboard/manager
// @access  Private/Manager
exports.getManagerDashboard = async (req, res) => {
  try {
    // Only managers and admins can access this
    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Get task counts
    const [totalTasks, completedTasks, inProgressTasks, overdueTasks] = await Promise.all([
      Task.countDocuments(),
      Task.countDocuments({ status: 'completed' }),
      Task.countDocuments({ status: 'inProgress' }),
      Task.countDocuments({
        status: { $nin: ['completed'] },
        deadline: { $lt: new Date() }
      })
    ]);

    // Get tasks by status for chart
    const tasksByStatus = await Task.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get tasks by priority for chart
    const tasksByPriority = await Task.aggregate([
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get employee performance (completed tasks per employee)
    const employeePerformance = await Task.aggregate([
      {
        $match: { status: 'completed', assigneeId: { $ne: null } }
      },
      {
        $lookup: {
          from: 'users',
          localField: 'assigneeId',
          foreignField: '_id',
          as: 'assignee'
        }
      },
      {
        $unwind: '$assignee'
      },
      {
        $group: {
          _id: {
            id: '$assignee._id',
            name: '$assignee.name'
          },
          completedTasks: { $sum: 1 }
        }
      },
      {
        $project: {
          _id: 0,
          employeeId: '$_id.id',
          employeeName: '$_id.name',
          completedTasks: 1
        }
      },
      {
        $sort: { completedTasks: -1 }
      }
    ]);

    res.json({
      stats: {
        totalTasks,
        completedTasks,
        inProgressTasks,
        overdueTasks
      },
      charts: {
        tasksByStatus,
        tasksByPriority,
        employeePerformance
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get employee dashboard stats
// @route   GET /api/dashboard/employee
// @access  Private
exports.getEmployeeDashboard = async (req, res) => {
  try {
    // Get user's task counts
    const [totalTasks, completedTasks, inProgressTasks, overdueTasks] = await Promise.all([
      Task.countDocuments({ assigneeId: req.user.id }),
      Task.countDocuments({ assigneeId: req.user.id, status: 'completed' }),
      Task.countDocuments({ assigneeId: req.user.id, status: 'inProgress' }),
      Task.countDocuments({
        assigneeId: req.user.id,
        status: { $nin: ['completed'] },
        deadline: { $lt: new Date() }
      })
    ]);

    // Get tasks by status for the user
    const tasksByStatus = await Task.aggregate([
      {
        $match: { assigneeId: mongoose.Types.ObjectId(req.user.id) }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      stats: {
        totalTasks,
        completedTasks,
        inProgressTasks,
        overdueTasks
      },
      charts: {
        tasksByStatus
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};