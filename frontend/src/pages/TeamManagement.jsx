import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const TeamManagement = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const isPrivileged = user?.role === 'admin' || user?.role === 'manager';
  const [teams, setTeams] = useState([]);
  const [users, setUsers] = useState([]);
  const [teamName, setTeamName] = useState('');
  const [managerId, setManagerId] = useState('');
  const [memberPick, setMemberPick] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: teamData } = await api.get('/teams');
      setTeams(teamData);
      if (isPrivileged) {
        const { data: userData } = await api.get('/users/directory');
        setUsers(userData);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load teams');
    } finally {
      setLoading(false);
    }
  }, [isPrivileged]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    if (!teamName.trim()) return;
    setError('');
    try {
      const payload = { name: teamName.trim() };
      if (isAdmin && managerId) payload.managerId = managerId;
      const { data } = await api.post('/teams', payload);
      setTeams((prev) => [data, ...prev]);
      setTeamName('');
      setManagerId('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create team');
    }
  };

  const handleAddMember = async (teamId) => {
    const userId = memberPick[teamId];
    if (!userId) return;
    setError('');
    try {
      const { data } = await api.put(`/teams/${teamId}/members`, { userId });
      setTeams((prev) => prev.map((t) => (t._id === teamId ? data.team : t)));
      setMemberPick((prev) => ({ ...prev, [teamId]: '' }));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add member');
    }
  };

  const handleRemoveMember = async (teamId, userId) => {
    setError('');
    try {
      const { data } = await api.put(`/teams/${teamId}/members/${userId}`);
      setTeams((prev) => prev.map((t) => (t._id === teamId ? data.team : t)));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove member');
    }
  };

  const handleDeleteTeam = async (id) => {
    if (!window.confirm('Delete this team?')) return;
    try {
      await api.delete(`/teams/${id}`);
      setTeams((prev) => prev.filter((t) => t._id !== id));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete team');
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Team Management</h1>
        <p className="text-sm text-gray-600">
          {isAdmin ? 'Create teams and organize project members' : 'Manage members of your own teams'}
        </p>
      </div>

      {error && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleCreateTeam} className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-wrap gap-3">
        <input
          type="text"
          required
          placeholder="New team name"
          value={teamName}
          onChange={(e) => setTeamName(e.target.value)}
          className="flex-1 min-w-[200px] px-3 py-2 border border-gray-300 rounded-md text-sm"
        />
        {isAdmin && (
          <select
            value={managerId}
            onChange={(e) => setManagerId(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
          >
            <option value="">Assign manager (default: you)</option>
            {users.map((u) => (
              <option key={u._id} value={u._id}>{u.name} ({u.role})</option>
            ))}
          </select>
        )}
        <button type="submit" className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700">
          Create Team
        </button>
      </form>

      {loading ? (
        <div className="p-6 text-gray-500">Loading teams...</div>
      ) : teams.length === 0 ? (
        <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-200 text-center text-gray-500">
          No teams yet. Create your first team above.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {teams.map((team) => (
            <div key={team._id} className="bg-white p-5 rounded-lg shadow-sm border border-gray-200 space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">{team.name}</h2>
                  <p className="text-xs text-gray-500">Manager: {team.managerId?.name || 'Unassigned'}</p>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleDeleteTeam(team._id)}
                    className="text-xs text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Members ({team.members?.length || 0})
                </h3>
                {team.members?.map((m) => (
                  <div key={m._id} className="flex justify-between items-center text-sm bg-gray-50 px-3 py-1.5 rounded">
                    <span>{m.name} <span className="text-xs text-gray-500">({m.email})</span></span>
                    {(isAdmin || m._id !== team.managerId?._id) && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(team._id, m._id)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {isPrivileged && (
                <div className="flex gap-2">
                  <select
                    value={memberPick[team._id] || ''}
                    onChange={(e) => setMemberPick((prev) => ({ ...prev, [team._id]: e.target.value }))}
                    className="flex-1 px-2.5 py-1.5 text-sm border border-gray-300 rounded-md"
                  >
                    <option value="">Add member...</option>
                    {users
                      .filter((u) => !team.members?.some((m) => m._id === u._id))
                      .map((u) => (
                        <option key={u._id} value={u._id}>{u.name} ({u.role})</option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleAddMember(team._id)}
                    className="px-3 py-1.5 text-sm bg-indigo-50 text-indigo-700 rounded-md hover:bg-indigo-100"
                  >
                    Add
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TeamManagement;
