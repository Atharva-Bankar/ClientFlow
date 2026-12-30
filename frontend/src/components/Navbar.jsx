import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  if (!user) return null;

  const dashboardPath =
    user.role === 'admin'
      ? '/admin/dashboard'
      : user.role === 'manager'
      ? '/manager/dashboard'
      : '/employee/dashboard';

  const links = [
    { to: dashboardPath, label: 'Dashboard' },
    { to: '/planner', label: 'Planner & Focus' },
    { to: '/tasks', label: 'Tasks' },
    ...(user.role === 'admin' || user.role === 'manager' ? [{ to: '/teams', label: 'Teams' }] : []),
    ...(user.role === 'admin' ? [{ to: '/users', label: 'Users' }] : []),
    { to: '/profile', label: 'Profile' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center space-x-6">
            <Link to={dashboardPath} className="flex items-center space-x-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold">
                C
              </span>
              <span className="text-lg font-bold text-gray-900">ClientFlow</span>
            </Link>
            <div className="hidden md:flex md:items-center md:space-x-1">
              {links.map((link) => {
                const active = location.pathname === link.to || location.pathname.startsWith(`${link.to}/`);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`px-3 py-2 rounded-md text-sm font-medium ${
                      active ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="hidden md:flex items-center space-x-3">
            <span className="text-xs uppercase tracking-wide px-2 py-1 rounded-full bg-gray-100 text-gray-600 font-semibold">
              {user.role}
            </span>
            <span className="text-sm text-gray-700">{user.name}</span>
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 text-sm bg-red-500 text-white rounded-md hover:bg-red-600"
            >
              Logout
            </button>
          </div>

          <button
            type="button"
            className="md:hidden px-2 py-1 rounded-md text-gray-600 hover:bg-gray-100"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden pb-4 space-y-1 border-t border-gray-100 pt-2">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMenuOpen(false)}
                className="block px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                {link.label}
              </Link>
            ))}
            <button
              onClick={handleLogout}
              className="w-full text-left px-3 py-2 rounded-md text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Logout ({user.name})
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
