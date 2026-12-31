const Team = require('../models/Team');

const toIdString = (value) => {
  if (!value) return null;
  if (typeof value === 'object' && value._id) return value._id.toString();
  return value.toString();
};

/**
 * Returns ObjectIds and string sets for all teams managed by the given user.
 */
async function getManagedTeamScope(managerUserId) {
  const teams = await Team.find({ managerId: managerUserId }).select('_id members').lean();
  const teamIds = teams.map((t) => t._id);
  const memberIdMap = new Map();
  memberIdMap.set(managerUserId.toString(), managerUserId);
  for (const team of teams) {
    for (const memberId of team.members || []) {
      const key = memberId.toString();
      if (!memberIdMap.has(key)) memberIdMap.set(key, memberId);
    }
  }
  return {
    teamIds,
    teamIdStrings: new Set(teamIds.map((id) => id.toString())),
    memberIds: Array.from(memberIdMap.values()),
    memberIdStrings: new Set(memberIdMap.keys()),
  };
}

function buildManagerTaskFilter(userId, scope) {
  return {
    $or: [
      { creatorId: userId },
      { assigneeId: userId },
      { teamId: { $in: scope.teamIds } },
      { assigneeId: { $in: scope.memberIds } },
    ],
  };
}

function canAccessTask(task, user, managerScope = null) {
  if (user.role === 'admin') return true;
  const assigneeId = toIdString(task.assigneeId);
  const creatorId = toIdString(task.creatorId);
  if (assigneeId === user.id || creatorId === user.id) return true;
  if (user.role === 'manager' && managerScope) {
    const teamId = toIdString(task.teamId);
    if (teamId && managerScope.teamIdStrings.has(teamId)) return true;
    if (assigneeId && managerScope.memberIdStrings.has(assigneeId)) return true;
  }
  return false;
}

module.exports = {
  getManagedTeamScope,
  buildManagerTaskFilter,
  canAccessTask,
  toIdString,
};
