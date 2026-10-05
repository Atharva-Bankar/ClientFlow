import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = (e) => {
    e.preventDefault();
    logout();
    navigate('/login');
  };

  if (!user) {
    return null; // Don't show navbar if not logged in
  }

  // Determine which dashboard to show based on role
  const getDashboardPath = () => {
    switch (user.role) {
      case 'admin': return '/admin/dashboard';
      case 'manager': return '/manager/dashboard';
      case 'employee': return '/employee/dashboard';
      default: return '/dashboard';
    }
  };

  return (
    <nav className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-3">
              <span className="text-xl font-semibold text-gray-800">TaskFlow</span>
            </Link>
          </div>
          <div className="hidden md:flex md:items-center md:space-x-4">
            <Link to={getDashboardPath()} className="text-gray-700 hover:text-gray-900">
              Dashboard
            </Link>

            {/* Admin-only links */}
            {user.role === 'admin' && (
              <>
                <Link to="/users" className="text-gray-700 hover:text-gray-900">
                  Users
                </Link>
                <Link to="/teams" className="text-gray-700 hover:text-gray-900 ml-4">
                  Teams
                </Link>
              </>
            )}

            {/* Manager and Admin links */}
            {(user.role === 'admin' || user.role === 'manager') && (
              <Link to="/tasks" className="text-gray-700 hover:text-gray-900 ml-4">
                Tasks
              </Link>
            )}

            <Link to="/profile" className="text-gray-700 hover:text-gray-900 ml-4">
              Profile
            </Link>
          </div>
          <div className="flex items-center space-x-3">
            <span className="text-gray-600">
              Hello, {user.name.split(' ')[0]}!
            </span>
            <button
              onClick={handleLogout}
              className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;