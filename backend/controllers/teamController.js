const Team = require('../models/Team');
const User = require('../models/User');

const canManageTeam = (team, user) =>
  user.role === 'admin' || team.managerId?.toString() === user.id;

const populateTeam = (query) =>
  query
    .populate('managerId', 'name email')
    .populate('members', 'name email');

// @desc    Create a new team
// @route   POST /api/teams
// @access  Private/Admin or Manager
exports.createTeam = async (req, res, next) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const managerId = req.user.role === 'admin'
      ? (req.body.managerId || req.user.id)
      : req.user.id;
    if (!name) return res.status(400).json({ message: 'Team name is required' });

    const manager = await User.findById(managerId);
    if (!manager) return res.status(404).json({ message: 'Manager not found' });

    const team = await Team.create({
      name,
      managerId: manager._id,
      members: [manager._id],
    });

    const populated = await populateTeam(Team.findById(team._id));
    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
};

// @desc    Get teams (all for admin, managed teams only for manager)
// @route   GET /api/teams
// @access  Private/Admin or Manager
exports.getTeams = async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { managerId: req.user.id };
    const teams = await populateTeam(Team.find(filter));
    res.json(teams);
  } catch (error) {
    next(error);
  }
};

// @desc    Get team by ID
// @route   GET /api/teams/:id
// @access  Private/Admin or Manager (own team)
exports.getTeamById = async (req, res, next) => {
  try {
    const team = await populateTeam(Team.findById(req.params.id));
    if (!team) return res.status(404).json({ message: 'Team not found' });
    if (!canManageTeam(team, req.user)) {
      return res.status(403).json({ message: 'Not authorized to view this team' });
    }
    res.json(team);
  } catch (error) {
    next(error);
  }
};

// @desc    Update team
// @route   PUT /api/teams/:id
// @access  Private/Admin or Manager (own team)
exports.updateTeam = async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ message: 'Team not found' });
    if (!canManageTeam(team, req.user)) {
      return res.status(403).json({ message: 'Not authorized to update this team' });
    }

    if (typeof req.body.name === 'string' && req.body.name.trim()) {
      team.name = req.body.name.trim();
    }

    if (req.user.role === 'admin' && req.body.managerId) {
      const manager = await User.findById(req.body.managerId);
      if (!manager) return res.status(404).json({ message: 'Manager not found' });
      team.managerId = manager._id;
      if (!team.members.some((id) => id.equals(manager._id))) {
        team.members.push(manager._id);
      }
    }

    await team.save();
    const populated = await populateTeam(Team.findById(team._id));
    res.json(populated);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete team
// @route   DELETE /api/teams/:id
// @access  Private/Admin
exports.deleteTeam = async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ message: 'Team not found' });

    await team.deleteOne();
    res.json({ message: 'Team removed' });
  } catch (error) {
    next(error);
  }
};

// @desc    Add member to team
// @route   PUT /api/teams/:id/members
// @access  Private/Admin or Manager (own team)
exports.addMember = async (req, res, next) => {
  try {
    const { userId } = req.body;
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ message: 'Team not found' });
    if (!canManageTeam(team, req.user)) {
      return res.status(403).json({ message: 'Not authorized to manage members of this team' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (team.members.some((id) => id.equals(user._id))) {
      return res.status(400).json({ message: 'User is already a member of this team' });
    }

    team.members.push(user._id);
    await team.save();

    const populated = await populateTeam(Team.findById(team._id));
    res.json({ message: 'Member added to team', team: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove member from team
// @route   PUT /api/teams/:id/members/:userId
// @access  Private/Admin or Manager (own team)
exports.removeMember = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ message: 'Team not found' });
    if (!canManageTeam(team, req.user)) {
      return res.status(403).json({ message: 'Not authorized to manage members of this team' });
    }
    if (req.user.role !== 'admin' && team.managerId?.toString() === userId) {
      return res.status(400).json({ message: 'Managers cannot remove themselves as team manager' });
    }

    team.members = team.members.filter((id) => id.toString() !== userId);
    await team.save();

    const populated = await populateTeam(Team.findById(team._id));
    res.json({ message: 'Member removed from team', team: populated });
  } catch (error) {
    next(error);
  }
};
