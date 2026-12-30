import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const STATUS_LABELS = { todo: 'To Do', inProgress: 'In Progress', completed: 'Completed' };

const TaskList = () => {
  const { user } = useAuth();
  const isPrivileged = user?.role === 'admin' || user?.role === 'manager';
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ status: '', priority: '', search: '' });
  const [activeCommentsTask, setActiveCommentsTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      const { data } = await api.get('/tasks', { params });
      setTasks(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [filters.status, filters.priority]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleStatusChange = async (taskId, status) => {
    try {
      const { data } = await api.put(`/tasks/${taskId}`, { status });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? data : t)));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDeleteTask = async (id) => {
    if (!window.confirm('Delete this task and its comments?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      setTasks((prev) => prev.filter((t) => t._id !== id));
      if (activeCommentsTask === id) {
        setActiveCommentsTask(null);
        setComments([]);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete task');
    }
  };

  const toggleComments = async (taskId) => {
    if (activeCommentsTask === taskId) {
      setActiveCommentsTask(null);
      setComments([]);
      return;
    }
    try {
      const { data } = await api.get(`/tasks/${taskId}/comments`);
      setComments(data);
      setActiveCommentsTask(taskId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load comments');
    }
  };

  const handleAddComment = async (e, taskId) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      const { data } = await api.post(`/tasks/${taskId}/comments`, { content: commentText.trim() });
      setComments((prev) => [data, ...prev]);
      setCommentText('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to post comment');
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await api.delete(`/tasks/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete comment');
    }
  };

  const visibleTasks = filters.search.trim()
    ? tasks.filter(
        (t) =>
          t.title.toLowerCase().includes(filters.search.toLowerCase()) ||
          (t.description || '').toLowerCase().includes(filters.search.toLowerCase())
      )
    : tasks;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
          <p className="text-sm text-gray-600">
            {isPrivileged ? 'Manage team tasks, assignments, and comments' : 'View your assigned and personal tasks'}
          </p>
        </div>
        <Link to="/tasks/create" className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700">
          + New Task
        </Link>
      </div>

      {error && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700 flex justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="font-semibold">Dismiss</button>
        </div>
      )}

      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 grid grid-cols-1 gap-3 md:grid-cols-4">
        <input
          type="text"
          placeholder="Search title or description..."
          value={filters.search}
          onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
          className="px-3 py-2 border border-gray-300 rounded-md text-sm"
        />
        <select
          value={filters.status}
          onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
          className="px-3 py-2 border border-gray-300 rounded-md text-sm"
        >
          <option value="">All Statuses</option>
          <option value="todo">To Do</option>
          <option value="inProgress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
        <select
          value={filters.priority}
          onChange={(e) => setFilters((p) => ({ ...p, priority: e.target.value }))}
          className="px-3 py-2 border border-gray-300 rounded-md text-sm"
        >
          <option value="">All Priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <button
          onClick={() => setFilters({ status: '', priority: '', search: '' })}
          className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm rounded-md"
        >
          Reset Filters
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-gray-500">Loading tasks...</div>
      ) : visibleTasks.length === 0 ? (
        <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-200 text-center text-gray-500">
          No tasks found. Create a new task to get started.
        </div>
      ) : (
        <div className="space-y-3">
          {visibleTasks.map((task) => {
            const isCreator = task.creatorId?._id === user?._id || task.creatorId === user?._id;
            const canEdit = isPrivileged || isCreator;
            const isOverdue = task.deadline && task.status !== 'completed' && new Date(task.deadline) < new Date();
            return (
              <div key={task._id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 space-y-3">
                <div className="flex flex-wrap justify-between items-start gap-3">
                  <div className="space-y-1 flex-1 min-w-[220px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className={`text-base font-semibold ${task.status === 'completed' ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                        {task.title}
                      </h3>
                      <span
                        className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                          task.priority === 'high'
                            ? 'bg-red-100 text-red-700'
                            : task.priority === 'medium'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {task.priority}
                      </span>
                      {task.deadline && (
                        <span className={`px-2 py-0.5 text-xs rounded-full ${isOverdue ? 'bg-red-50 text-red-700 font-medium' : 'bg-gray-100 text-gray-600'}`}>
                          Due {new Date(task.deadline).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    {task.description && <p className="text-sm text-gray-600">{task.description}</p>}
                    <p className="text-xs text-gray-500">
                      Assignee: {task.assigneeId?.name || 'Unassigned'} · Team: {task.teamId?.name || 'Personal'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Status for ${task.title}`}
                      value={task.status}
                      onChange={(e) => handleStatusChange(task._id, e.target.value)}
                      className="px-2.5 py-1.5 text-xs font-medium border border-gray-300 rounded-md"
                    >
                      {Object.entries(STATUS_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>{label}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => toggleComments(task._id)}
                      className="px-2.5 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md"
                    >
                      Comments
                    </button>
                    {canEdit && (
                      <>
                        <Link
                          to={`/tasks/edit/${task._id}`}
                          className="px-2.5 py-1.5 text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-md"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(task._id)}
                          className="px-2.5 py-1.5 text-xs bg-red-50 hover:bg-red-100 text-red-700 rounded-md"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {activeCommentsTask === task._id && (
                  <div className="border-t border-gray-100 pt-3 space-y-2">
                    <form onSubmit={(e) => handleAddComment(e, task._id)} className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Add a comment..."
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded-md"
                      />
                      <button type="submit" className="px-3 py-1.5 text-sm bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
                        Post
                      </button>
                    </form>
                    {comments.length === 0 ? (
                      <p className="text-xs text-gray-500">No comments yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {comments.map((c) => {
                          const canDel = isPrivileged || c.userId?._id === user?._id;
                          return (
                            <div key={c._id} className="flex justify-between items-start bg-gray-50 px-3 py-2 rounded text-sm">
                              <div>
                                <span className="font-medium text-gray-800">{c.userId?.name || 'User'}: </span>
                                <span className="text-gray-700">{c.content}</span>
                              </div>
                              {canDel && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteComment(c._id)}
                                  className="text-xs text-red-600 hover:underline ml-2"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TaskList;
