import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const BarGroup = ({ title, items, total, colors }) => (
  <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-200">
    <h3 className="text-base font-semibold text-gray-900 mb-4">{title}</h3>
    {items.length === 0 ? (
      <p className="text-sm text-gray-500">No tasks recorded yet.</p>
    ) : (
      <div className="space-y-3">
        {items.map(({ key, label, count }) => {
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          return (
            <div key={key}>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-700 font-medium">{label}</span>
                <span className="text-gray-600">{count} ({pct}%)</span>
              </div>
              <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${colors[key] || 'bg-indigo-500'}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    )}
  </div>
);

const ManagementDashboard = ({ heading }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/dashboard/manager')
      .then(({ data }) => { if (active) setStats(data); })
      .catch(() => { if (active) setError('Failed to load dashboard data'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) return <div className="p-6 text-gray-500">Loading dashboard...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;
  if (!stats) return <div className="p-6 text-gray-500">No data available.</div>;

  const total = stats.stats.totalTasks || 0;
  const statusItems = [
    { key: 'todo', label: 'To Do' },
    { key: 'inProgress', label: 'In Progress' },
    { key: 'completed', label: 'Completed' },
  ].map((s) => ({ ...s, count: stats.charts.tasksByStatus?.find((x) => x._id === s.key)?.count || 0 }));

  const priorityItems = [
    { key: 'high', label: 'High Priority' },
    { key: 'medium', label: 'Medium Priority' },
    { key: 'low', label: 'Low Priority' },
  ].map((p) => ({ ...p, count: stats.charts.tasksByPriority?.find((x) => x._id === p.key)?.count || 0 }));

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{heading}</h1>
          <p className="text-sm text-gray-600">Live overview from MongoDB task records</p>
        </div>
        <div className="flex gap-2">
          <Link to="/planner" className="px-4 py-2 bg-white border border-gray-300 text-gray-700 text-sm rounded-md hover:bg-gray-50">
            Calendar Planner
          </Link>
          <Link to="/tasks/create" className="px-4 py-2 bg-indigo-600 text-white text-sm rounded-md hover:bg-indigo-700">
            New Task
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-sm font-medium text-gray-500">Total Tasks</h3>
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

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <BarGroup
          title="Tasks by Status"
          items={statusItems}
          total={total}
          colors={{ todo: 'bg-blue-500', inProgress: 'bg-amber-500', completed: 'bg-green-500' }}
        />
        <BarGroup
          title="Tasks by Priority"
          items={priorityItems}
          total={total}
          colors={{ high: 'bg-red-500', medium: 'bg-amber-500', low: 'bg-emerald-500' }}
        />
      </div>

      <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-200">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Team Completion Leaderboard</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Completed Tasks</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {stats.charts.employeePerformance?.length ? (
                stats.charts.employeePerformance.map((emp) => (
                  <tr key={emp.employeeId} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{emp.employeeName}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{emp.completedTasks}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="px-4 py-4 text-sm text-gray-500" colSpan="2">
                    No completed tasks assigned to team members yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const AdminDashboard = () => <ManagementDashboard heading="Admin Dashboard" />;

export { ManagementDashboard };
export default AdminDashboard;
