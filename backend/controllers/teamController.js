const Team = require('../models/Team');
const User = require('../models/User');

// @desc    Create a new team
// @route   POST /api/teams
// @access  Private/Admin or Manager
exports.createTeam = async (req, res) => {
  try {
    const { name, managerId } = req.body;

    // Check if manager exists
    const manager = await User.findById(managerId);
    if (!manager) {
      return res.status(404).json({ message: 'Manager not found' });
    }

    // Create team
    const team = await Team.create({
      name,
      managerId
    });

    // Add manager to team members
    team.members.push(managerId);
    await team.save();

    res.status(201).json(team);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all teams
// @route   GET /api/teams
// @access  Private/Admin or Manager
exports.getTeams = async (req, res) => {
  try {
    const teams = await Team.find().populate('managerId', 'name email').populate('members', 'name email');
    res.json(teams);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get team by ID
// @route   GET /api/teams/:id
// @access  Private/Admin or Manager
exports.getTeamById = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id)
      .populate('managerId', 'name email')
      .populate('members', 'name email');

    if (team) {
      res.json(team);
    } else {
      res.status(404).json({ message: 'Team not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update team
// @route   PUT /api/teams/:id
// @access  Private/Admin or Manager
exports.updateTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);

    if (team) {
      team.name = req.body.name || team.name;

      // Update manager if provided
      if (req.body.managerId) {
        const manager = await User.findById(req.body.managerId);
        if (manager) {
          team.managerId = req.body.managerId;

          // Add new manager to members if not already there
          if (!team.members.includes(req.body.managerId)) {
            team.members.push(req.body.managerId);
          }
        }
      }

      const updatedTeam = await team.save();
      res.json(updatedTeam);
    } else {
      res.status(404).json({ message: 'Team not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete team
// @route   DELETE /api/teams/:id
// @access  Private/Admin
exports.deleteTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);

    if (team) {
      await team.remove();
      res.json({ message: 'Team removed' });
    } else {
      res.status(404).json({ message: 'Team not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Add member to team
// @route   PUT /api/teams/:id/members
// @access  Private/Admin or Member Manager
exports.addMember = async (req, res) => {
  try {
    const { userId } = req.body;
    const team = await Team.findById(req.params.id);

    if (team) {
      // Check if user exists
      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Check if user is already a member
      if (team.members.includes(userId)) {
        return res.status(400).json({ message: 'User is already a member of this team' });
      }

      // Add member
      team.members.push(userId);
      await team.save();

      res.json({ message: 'Member added to team', team });
    } else {
      res.status(404).json({ message: 'Team not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Remove member from team
// @route   PUT /api/teams/:id/members/:userId
// @access  Private/Admin or Member Manager
exports.removeMember = async (req, res) => {
  try {
    const { userId } = req.params;
    const team = await Team.findById(req.params.id);

    if (team) {
      // Remove member
      team.members = team.members.filter(id => id.toString() !== userId);
      await team.save();

      res.json({ message: 'Member removed from team', team });
    } else {
      res.status(404).json({ message: 'Team not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};