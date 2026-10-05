import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const TaskForm = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    deadline: '',
    assigneeId: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [users, setUsers] = useState([]);

  // Fetch form data (users for assignee dropdown) when component mounts
  useEffect(() => {
    const fetchFormData = async () => {
      try {
        // Fetch users for assignee dropdown
        const usersResponse = await api.get('/users');
        setUsers(usersResponse.data);

        // If editing, fetch existing task data
        if (id) {
          const taskResponse = await api.get(`/tasks/${id}`);
          setFormData({
            title: taskResponse.data.title,
            description: taskResponse.data.description || '',
            priority: taskResponse.data.priority || 'medium',
            deadline: taskResponse.data.deadline
              ? new Date(taskResponse.data.deadline).toISOString().split('T')[0]
              : '',
            assigneeId: taskResponse.data.assigneeId
              ? taskResponse.data.assigneeId.toString()
              : ''
          });
        }
      } catch (err) {
        setError('Failed to load form data');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchFormData();
  }, [id]);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    let fieldValue = value;

    if (type === 'checkbox') {
      fieldValue = e.target.checked;
    } else if (name === 'deadline' && value) {
      // Format date for API
      fieldValue = value;
    }

    setFormData(prev => ({
      ...prev,
      [name]: fieldValue
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const taskData = {
        title: formData.title,
        description: formData.description,
        priority: formData.priority,
        deadline: formData.deadline ? new Date(formData.deadline) : null,
        assigneeId: formData.assigneeId || null
      };

      let response;
      if (id) {
        // Update existing task
        response = await api.put(`/tasks/${id}`, taskData);
      } else {
        // Create new task
        response = await api.post('/tasks', taskData);
      }

      navigate('/tasks');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save task');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (isLoading) {
    return <div className="p-6">Loading form...</div>;
  }

  const title = id ? 'Edit Task' : 'Create New Task';

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-gray-600">
          {id ? 'Modify an existing task' : 'Create a new task for your team'}
        </p>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md text-sm text-red-800">
          {error}
        </div>
      )}

      <form className="bg-white p-6 rounded-lg shadow" onSubmit={handleSubmit}>
        <div className="space-y-6">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              Title
            </label>
            <input
              id="title"
              name="title"
              type="text"
              required
              className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              placeholder="Enter task title"
              value={formData.title}
              onChange={handleChange}
            />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              rows="4"
              className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              placeholder="Enter task description"
              value={formData.description}
              onChange={handleChange}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-2">
                Priority
              </label>
              <select
                id="priority"
                name="priority"
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                value={formData.priority}
                onChange={handleChange}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div>
              <label htmlFor="deadline" className="block text-sm font-medium text-gray-700 mb-2">
                Deadline (optional)
              </label>
              <input
                id="deadline"
                name="deadline"
                type="date"
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                value={formData.deadline}
                onChange={handleChange}
              />
            </div>
          </div>

          <div>
            <label htmlFor="assigneeId" className="block text-sm font-medium text-gray-700 mb-2">
              Assignee (optional)
            </label>
            <select
              id="assigneeId"
              name="assigneeId"
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              value={formData.assigneeId}
              onChange={handleChange}
            >
              <option value="">Unassigned</option>
              {users.map(user => (
                <option key={user._id} value={user._id}>
                  {user.name} ({user.email})
                </option>
              ))}
            </select>
          </div>

          {(!id && user.role !== 'admin' && user.role !== 'manager') && (
            <div className="mt-4">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <input
                    id="assign-to-me"
                    name="assignToMe"
                    type="checkbox"
                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300"
                    checked={!formData.assigneeId}
                    onChange={(e) => {
                      setFormData(prev => ({
                        ...prev,
                        assigneeId: e.target.checked ? user._id : ''
                      }));
                    }}
                  />
                </div>
                <div className="ml-3 mt-0.5">
                  <label htmlFor="assign-to-me" className="block text-sm font-medium text-gray-900">
                    Assign task to me
                  </label>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between mt-6">
            <button
              type="button"
              onClick={() => navigate('/tasks')}
              className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? 'Saving...' : (id ? 'Update Task' : 'Create Task')}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default TaskForm;