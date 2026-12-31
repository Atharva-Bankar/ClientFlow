import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const TaskForm = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const isAdmin = user?.role === 'admin';
  const isPrivileged = user?.role === 'admin' || user?.role === 'manager';

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    status: 'todo',
    deadline: '',
    assigneeId: '',
    teamId: '',
  });
  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        if (isPrivileged) {
          const [teamRes, userRes] = await Promise.all([
            api.get('/teams'),
            isAdmin ? api.get('/users/directory') : Promise.resolve({ data: [] }),
          ]);
          if (active) {
            setTeams(teamRes.data);
            setUsers(userRes.data);
          }
        }
        if (id) {
          const { data } = await api.get(`/tasks/${id}`);
          if (active) {
            setFormData({
              title: data.title || '',
              description: data.description || '',
              priority: data.priority || 'medium',
              status: data.status || 'todo',
              deadline: data.deadline ? new Date(data.deadline).toISOString().split('T')[0] : '',
              assigneeId: data.assigneeId?._id || data.assigneeId || '',
              teamId: data.teamId?._id || data.teamId || '',
            });
          }
        }
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load form data');
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [id, isAdmin, isPrivileged]);

  const assigneeOptions = useMemo(() => {
    if (isAdmin) return users;
    const map = new Map();
    if (user?._id) {
      map.set(user._id, { _id: user._id, name: `${user.name} (You)`, role: user.role });
    }
    const sourceTeams = formData.teamId
      ? teams.filter((t) => t._id === formData.teamId)
      : teams;
    for (const team of sourceTeams) {
      for (const member of team.members || []) {
        if (!map.has(member._id)) {
          map.set(member._id, { _id: member._id, name: member.name, email: member.email });
        }
      }
    }
    return Array.from(map.values());
  }, [isAdmin, users, teams, formData.teamId, user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        priority: formData.priority,
        status: formData.status,
        deadline: formData.deadline ? new Date(formData.deadline).toISOString() : null,
      };
      if (isPrivileged) {
        payload.assigneeId = formData.assigneeId || null;
        payload.teamId = formData.teamId || null;
      }
      if (id) {
        await api.put(`/tasks/${id}`, payload);
      } else {
        await api.post('/tasks', payload);
      }
      navigate('/tasks');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save task');
    } finally {
      setLoading(false);
    }
  };

  if (isLoading) return <div className="p-6 text-gray-500">Loading form...</div>;

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{id ? 'Edit Task' : 'Create New Task'}</h1>
        <p className="text-sm text-gray-600">
          {isPrivileged ? 'Assign work to your team and set deadlines' : 'Create or update a personal task'}
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
          {error}
        </div>
      )}

      <form className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 space-y-5" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">Title</label>
          <input
            id="title"
            name="title"
            type="text"
            required
            value={formData.title}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            placeholder="Enter task title"
          />
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            id="description"
            name="description"
            rows="4"
            value={formData.description}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
            placeholder="Enter task details..."
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
            <select id="priority" name="priority" value={formData.priority} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select id="status" name="status" value={formData.status} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
              <option value="todo">To Do</option>
              <option value="inProgress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div>
            <label htmlFor="deadline" className="block text-sm font-medium text-gray-700 mb-1">Deadline</label>
            <input id="deadline" name="deadline" type="date" value={formData.deadline} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
          </div>
        </div>

        {isPrivileged && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="teamId" className="block text-sm font-medium text-gray-700 mb-1">Team</label>
              <select id="teamId" name="teamId" value={formData.teamId} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
                <option value="">No team</option>
                {teams.map((t) => (
                  <option key={t._id} value={t._id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="assigneeId" className="block text-sm font-medium text-gray-700 mb-1">Assignee</label>
              <select id="assigneeId" name="assigneeId" value={formData.assigneeId} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
                <option value="">Unassigned</option>
                {assigneeOptions.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name}{u.role ? ` (${u.role})` : u.email ? ` (${u.email})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => navigate('/tasks')} className="px-4 py-2 bg-gray-100 text-gray-700 text-sm rounded-md hover:bg-gray-200">
            Cancel
          </button>
          <button type="submit" disabled={loading} className="px-4 py-2 bg-indigo-600 text-white text-sm rounded-md hover:bg-indigo-700 disabled:opacity-50">
            {loading ? 'Saving...' : id ? 'Update Task' : 'Create Task'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default TaskForm;
