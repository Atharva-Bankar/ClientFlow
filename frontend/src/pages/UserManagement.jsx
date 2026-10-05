import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const UserManagement = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check if user is admin
  if (user.role !== 'admin') {
    return <div className="p-6">Access denied. Admin privileges required.</div>;
  }

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        const response = await api.get('/users');
        setUsers(response.data);
      } catch (err) {
        setError('Failed to load users');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  const handleDeleteUser = async (id) => {
    if (window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      try {
        await api.delete(`/users/${id}`);
        // Remove deleted user from local state
        setUsers(users.filter(user => user._id !== id));
      } catch (err) {
        setError('Failed to delete user');
        console.error(err);
      }
    }
  };

  if (loading) {
    return <div className="p-6">Loading users...</div>;
  }

  if (error) {
    return <div className="p-6 text-red-500">{error}</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">User Management</h1>
        <Link to="/users/create" className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700">
          Add New User
        </Link>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md text-sm text-red-800">
          {error}
        </div>
      )}

      {users.length === 0 ? (
        <div className="p-8 text-center text-gray-500">
          <p>No users found</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
            <div className="flex justify-between items-center w-full">
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-medium text-gray-900">Name</h3>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-medium text-gray-900">Email</h3>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-medium text-gray-900">Role</h3>
              </div>
              <div className="w-24">
                <h3 className="text-sm font-medium text-gray-900">Actions</h3>
              </div>
            </div>
          </div>
          <div className="divide-y divide-gray-200">
            {users.map((user) => (
              <div key={user._id} className="px-6 py-4 flex justify-between items-start">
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
                      <div className="text-base font-medium text-gray-900">{user.name}</div>
                      <p className="mt-1 text-sm text-gray-500">{user.email}</p>
                    </div>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full
                    ${user.role === 'admin' ? 'bg-indigo-100 text-indigo-800' :
                      user.role === 'manager' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-green-100 text-green-800'}`}>
                    {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full
                    ${user.role === 'admin' ? 'bg-indigo-100 text-indigo-800' :
                      user.role === 'manager' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-green-100 text-green-800'}`}>
                    {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                  </span>
                </div>
                <div className="w-24 flex space-x-2">
                  <Link
                    to={`/users/edit/${user._id}`}
                    className="px-3 py-1 text-sm font-medium text-indigo-600 hover:text-indigo-500"
                  >
                    Edit
                  </Link>
                  <button
                    onClick={() => handleDeleteUser(user._id)}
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

export default UserManagement;