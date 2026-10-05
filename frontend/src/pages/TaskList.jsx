import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const TaskList = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    status: '',
    priority: '',
    assignee: '',
    creator: '',
    team: ''
  });
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        setLoading(true);
        const queryParams = new URLSearchParams();
        Object.keys(filters).forEach(key => {
          if (filters[key]) {
            queryParams.append(key, filters[key]);
          }
        });

        const response = await api.get(`/tasks?${queryParams.toString()}`);
        setTasks(response.data);
      } catch (err) {
        setError('Failed to load tasks');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, [filters, user.id]); // Refetch when filters or user changes

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleResetFilters = () => {
    setFilters({
      status: '',
      priority: '',
      assignee: '',
      creator: '',
      team: ''
    });
  };

  const handleDeleteTask = async (id) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await api.delete(`/tasks/${id}`);
        // Remove deleted task from local state
        setTasks(tasks.filter(task => task._id !== id));
      } catch (err) {
        setError('Failed to delete task');
        console.error(err);
      }
    }
  };

  if (loading) {
    return <div className="p-6">Loading tasks...</div>;
  }

  if (error) {
    return <div className="p-6 text-red-500">{error}</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Tasks</h1>
        <div className="flex space-x-3">
          <Link to="/tasks/create" className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700">
            New Task
          </Link>
          <button
            onClick={handleResetFilters}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 p-4 bg-white rounded-lg shadow">
        <h2 className="text-lg font-semibold mb-4">Filters</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              name="status"
              value={filters.status}
              onChange={handleFilterChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Statuses</option>
              <option value="todo">To Do</option>
              <option value="inProgress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
            <select
              name="priority"
              value={filters.priority}
              onChange={handleFilterChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Assignee</label>
            <select
              name="assignee"
              value={filters.assignee}
              onChange={handleFilterChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Assignees</option>
              {/* In a real app, this would be populated with user options */}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Creator</label>
            <select
              name="creator"
              value={filters.creator}
              onChange={handleFilterChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Creators</option>
              {/* In a real app, this would be populated with user options */}
            </select>
          </div>
        </div>
      </div>

      {/* Tasks List */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {tasks.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <p className="mb-2">No tasks found</p>
            {filters.status || filters.priority || filters.assignee || filters.creator || filters.team ? (
              <p>Try adjusting your filters</p>
            ) : (
              <p>Create your first task to get started!</p>
            )}
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {tasks.map((task) => (
              <div key={task._id} className="px-6 py-4 flex justify-between items-center sm:grid sm:grid-cols-4 sm:items-start">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-10 w-10">
                      {/* Status badge */}
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full
                        ${task.status === 'todo' ? 'bg-blue-100 text-blue-800' :
                          task.status === 'inProgress' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'}`}>
                        {task.status.charAt(0).toUpperCase() + task.status.slice(1).toLowerCase()}
                      </span>
                    </div>
                    <div className="ml-3">
                      <div className="text-base font-medium text-gray-900">{task.title}</div>
                      <p className="mt-1 text-sm text-gray-500 line-clamp-2">
                        {task.description || 'No description'}
                      </p>
                    </div>
                  </div>
                </div>
               <div className="mt-4 sm:mt-0 sm:col-span-2 text-sm flex gap-4">
  <div>
    <span
      className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
        task.priority === 'low'
          ? 'bg-green-100 text-green-800'
          : task.priority === 'medium'
          ? 'bg-yellow-100 text-yellow-800'
          : 'bg-red-100 text-red-800'
      }`}
    >
      {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
    </span>
  </div>

  {task.deadline && (
    <div>
      <span
        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
          new Date(task.deadline) < new Date()
            ? 'bg-red-100 text-red-800'
            : 'bg-gray-100 text-gray-800'
        }`}
      >
        {new Date(task.deadline).toLocaleDateString()}
      </span>
    </div>
  )}
</div>

<div className="mt-4 sm:mt-0 sm:col-span-2 flex">
  <Link
    to={`/tasks/edit/${task._id}`}
    className="px-3 py-1 text-sm font-medium text-indigo-600 hover:text-indigo-500"
  >
    Edit
  </Link>

  <button
    onClick={() => handleDeleteTask(task._id)}
    className="px-3 py-1 text-sm font-medium text-red-600 hover:text-red-500"
  >
    Delete
  </button>
</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TaskList;