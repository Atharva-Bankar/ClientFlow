import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const EmployeeDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/dashboard/employee')
      .then(({ data }) => { if (active) setStats(data); })
      .catch(() => { if (active) setError('Failed to load dashboard data'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user?._id]);

  if (loading) return <div className="p-6 text-gray-500">Loading dashboard...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;
  if (!stats) return <div className="p-6 text-gray-500">No data available.</div>;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Dashboard</h1>
          <p className="text-sm text-gray-600">Welcome back, {user?.name}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/planner" className="px-4 py-2 bg-white border border-gray-300 text-gray-700 text-sm rounded-md hover:bg-gray-50">
            Open Planner &amp; Focus
          </Link>
          <Link to="/tasks/create" className="px-4 py-2 bg-indigo-600 text-white text-sm rounded-md hover:bg-indigo-700">
            New Task
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-sm font-medium text-gray-500">My Tasks</h3>
          <p className="text-3xl font-bold text-indigo-600 mt-1">{stats.stats.totalTasks}</p>
        </div>
        <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-sm font-medium text-gray-500">Completed</h3>
          <p className="text-3xl font-bold text-green-600 mt-1">{stats.stats.completedTasks}</p>
        </div>
        <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-sm font-medium text-gray-500">In Progress</h3>
          <p className="text-3xl font-bold text-amber-600 mt-1">{stats.stats.inProgressTasks}</p>
        </div>
        <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-sm font-medium text-gray-500">Overdue</h3>
          <p className="text-3xl font-bold text-red-600 mt-1">{stats.stats.overdueTasks}</p>
        </div>
      </div>

      <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-200 space-y-3">
        <h2 className="text-base font-semibold text-gray-900">Tasks by Status</h2>
        {[
          { key: 'todo', label: 'To Do', bg: 'bg-blue-50', text: 'text-blue-700' },
          { key: 'inProgress', label: 'In Progress', bg: 'bg-amber-50', text: 'text-amber-700' },
          { key: 'completed', label: 'Completed', bg: 'bg-green-50', text: 'text-green-700' },
        ].map(({ key, label, bg, text }) => {
          const count = stats.charts.tasksByStatus?.find((item) => item._id === key)?.count || 0;
          return (
            <div key={key} className={`${bg} p-4 rounded-lg flex justify-between items-center`}>
              <span className="font-medium text-gray-800">{label}</span>
              <span className={`font-bold text-2xl ${text}`}>{count}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default EmployeeDashboard;
