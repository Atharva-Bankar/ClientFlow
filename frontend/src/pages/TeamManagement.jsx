import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const TeamManagement = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check if user is admin or manager
  if (user.role !== 'admin' && user.role !== 'manager') {
    return <div className="p-6">Access denied. Admin or Manager privileges required.</div>;
  }

  useEffect(() => {
    const fetchTeams = async () => {
      try {
        setLoading(true);
        const response = await api.get('/teams');
        setTeams(response.data);
      } catch (err) {
        setError('Failed to load teams');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchTeams();
  }, []);

  const handleDeleteTeam = async (id) => {
    if (window.confirm('Are you sure you want to delete this team? This action cannot be undone.')) {
      try {
        await api.delete(`/teams/${id}`);
        // Remove deleted team from local state
        setTeams(teams.filter(team => team._id !== id));
      } catch (err) {
        setError('Failed to delete team');
        console.error(err);
      }
    }
  };

  if (loading) {
    return <div className="p-6">Loading teams...</div>;
  }

  if (error) {
    return <div className="p-6 text-red-500">{error}</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Team Management</h1>
        <Link to="/teams/create" className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700">
          Add New Team
        </Link>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md text-sm text-red-800">
          {error}
        </div>
      )}

      {teams.length === 0 ? (
        <div className="p-8 text-center text-gray-500">
          <p>No teams found</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
            <div className="flex justify-between items-center w-full">
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-medium text-gray-900">Team Name</h3>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-medium text-gray-900">Manager</h3>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-medium text-gray-900">Members</h3>
              </div>
              <div className="w-24">
                <h3 className="text-sm font-medium text-gray-900">Actions</h3>
              </div>
            </div>
          </div>
          <div className="divide-y divide-gray-200">
            {teams.map((team) => (
              <div key={team._id} className="px-6 py-4 flex justify-between items-start">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-10 w-10">
                      <img
                        src="https://via.placeholder.com/40"
                        alt=""
                        className="rounded-full"
                      />
                    </div>
                    <div className="ml-3">
                      <div className="text-base font-medium text-gray-900">{team.name}</div>
                    </div>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-10 w-10">
                      <img
                        src="https://via.placeholder.com/40"
                        alt=""
                        className="rounded-full"
                      />
                    </div>
                    <div className="ml-3">
                      <div className="text-base font-medium text-gray-900">
                        {team.managerId?.name || 'No Manager Assigned'}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center">
                    <span className="text-sm text-gray-600">
                      {team.members?.length || 0} members
                    </span>
                  </div>
                </div>
                <div className="w-24 flex space-x-2">
                  <Link
                    to={`/teams/edit/${team._id}`}
                    className="px-3 py-1 text-sm font-medium text-indigo-600 hover:text-indigo-500"
                  >
                    Edit
                  </Link>
                  <button
                    onClick={() => handleDeleteTeam(team._id)}
                    className="px-3 py-1 text-sm font-medium text-red-600 hover:text-red-500"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default TeamManagement;