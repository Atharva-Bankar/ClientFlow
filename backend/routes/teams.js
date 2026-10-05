const express = require('express');
const router = express.Router();
const teamController = require('../controllers/teamController');
const { protect, authorizeRole } = require('../middleware/auth');

// @desc    Create a new team
// @route   POST /api/teams
// @access  Private/Admin or Manager
router.post('/', protect, authorizeRole('admin', 'manager'), teamController.createTeam);

// @desc    Get all teams
// @route   GET /api/teams
// @access  Private/Admin or Manager
router.get('/', protect, authorizeRole('admin', 'manager'), teamController.getTeams);

// @desc    Get team by ID
// @route   GET /api/teams/:id
// @access  Private/Admin or Manager
router.get('/:id', protect, authorizeRole('admin', 'manager'), teamController.getTeamById);

// @desc    Update team
// @route   PUT /api/teams/:id
// @access  Private/Admin or Manager
router.put('/:id', protect, authorizeRole('admin', 'manager'), teamController.updateTeam);

// @desc    Delete team
// @route   DELETE /api/teams/:id
// @access  Private/Admin
router.delete('/:id', protect, authorizeRole('admin'), teamController.deleteTeam);

// @desc    Add member to team
// @route   PUT /api/teams/:id/members
// @access  Private/Admin or Manager
router.put('/:id/members', protect, authorizeRole('admin', 'manager'), teamController.addMember);

// @desc    Remove member from team
// @route   PUT /api/teams/:id/members/:userId
// @access  Private/Admin or Manager
router.put('/:id/members/:userId', protect, authorizeRole('admin', 'manager'), teamController.removeMember);

module.exports = router;