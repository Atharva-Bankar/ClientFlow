import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const EmployeeDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Only employees can access this (though admins/managers could too if needed)
  // For simplicity, we'll allow all authenticated users to see their personal dashboard

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const response = await api.get('/dashboard/employee');
        setStats(response.data);
      } catch (err) {
        setError('Failed to load dashboard data');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [user.id]); // Refetch when user changes

  if (loading) {
    return <div className="p-6">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="p-6 text-red-500">{error}</div>;
  }

  if (!stats) {
    return <div className="p-6">No data available</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">My Dashboard</h1>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">My Tasks</h3>
          <p className="text-3xl font-bold text-indigo-600">{stats.stats.totalTasks}</p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Completed</h3>
          <p className="text-3xl font-bold text-green-600">{stats.stats.completedTasks}</p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">In Progress</h3>
          <p className="text-3xl font-bold text-yellow-600">{stats.stats.inProgressTasks}</p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Overdue</h3>
          <p className="text-3xl font-bold text-red-600">{stats.stats.overdueTasks}</p>
        </div>
      </div>

      {/* Tasks by status section */}
      <div className="mt-8">
        <h2 className="text-xl font-bold mb-4">My Tasks by Status</h2>
        <div className="space-y-4">
          {['todo', 'inProgress', 'completed'].map((status) => {
            const count = stats.charts.tasksByStatus?.find(item => item._id === status)?.count || 0;
            const label = status.charAt(0).toUpperCase() + status.slice(1).replace(/([A-Z])/g, ' $1');
            const bgColor = status === 'todo' ? 'bg-blue-50' : status === 'inProgress' ? 'bg-yellow-50' : 'bg-green-50';
            const textColor = status === 'todo' ? 'text-blue-600' : status === 'inProgress' ? 'text-yellow-600' : 'text-green-600';

            return (
              <div key={status} className={`${bgColor} p-4 rounded-lg flex justify-between items-center`}>
                <span className="font-medium">{label}</span>
                <span className={`font-bold text-2xl ${textColor}`}>{count}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;