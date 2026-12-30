import { useEffect, useMemo, useState, useCallback } from 'react';
import api from '../services/api';

const toIsoDate = (value) => new Date(value).toISOString().slice(0, 10);

const Planner = () => {
  const today = toIsoDate(new Date());
  const [tasks, setTasks] = useState([]);
  const [selectedDate, setSelectedDate] = useState(today);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('medium');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Focus Mode timer (25 min Pomodoro)
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/tasks');
      setTasks(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load planner tasks');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setError('');
    try {
      const { data } = await api.post('/tasks', {
        title: title.trim(),
        priority,
        deadline: new Date(`${selectedDate}T12:00:00Z`).toISOString(),
      });
      setTasks((prev) => [data, ...prev]);
      setTitle('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create task');
    }
  };

  const handleToggleDone = async (task) => {
    const nextStatus = task.status === 'completed' ? 'todo' : 'completed';
    try {
      const { data } = await api.put(`/tasks/${task._id}`, { status: nextStatus });
      setTasks((prev) => prev.map((t) => (t._id === task._id ? data : t)));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update task');
    }
  };

  // Build simple 14-day calendar strip centered on selected date
  const calendarDays = useMemo(() => {
    const start = new Date(`${selectedDate}T00:00:00Z`);
    start.setUTCDate(start.getUTCDate() - 3);
    return Array.from({ length: 14 }, (_, i) => {
      const d = new Date(start);
      d.setUTCDate(start.getUTCDate() + i);
      const iso = toIsoDate(d);
      const count = tasks.filter((t) => t.deadline && toIsoDate(t.deadline) === iso).length;
      return { iso, dayLabel: d.toLocaleDateString(undefined, { weekday: 'short', timeZone: 'UTC' }), dayNum: d.getUTCDate(), count };
    });
  }, [selectedDate, tasks]);

  const dayTasks = useMemo(
    () => tasks.filter((t) => t.deadline && toIsoDate(t.deadline) === selectedDate),
    [tasks, selectedDate]
  );

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Calendar &amp; Focus Planner</h1>
          <p className="text-sm text-gray-600">Synced directly with your MongoDB tasks</p>
        </div>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-md text-sm"
        />
      </div>

      {error && <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">{error}</div>}

      <div className="flex gap-2 overflow-x-auto pb-2">
        {calendarDays.map((day) => {
          const active = day.iso === selectedDate;
          return (
            <button
              key={day.iso}
              type="button"
              onClick={() => setSelectedDate(day.iso)}
              className={`min-w-[68px] p-2.5 rounded-lg border text-center transition ${
                active ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
            >
              <div className="text-xs opacity-80">{day.dayLabel}</div>
              <div className="text-lg font-bold">{day.dayNum}</div>
              {day.count > 0 && (
                <div className={`text-[11px] font-medium ${active ? 'text-indigo-100' : 'text-indigo-600'}`}>
                  {day.count} task{day.count > 1 ? 's' : ''}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 bg-white p-5 rounded-lg shadow-sm border border-gray-200 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Tasks for {selectedDate}</h2>
          <form onSubmit={handleAdd} className="flex flex-wrap gap-2">
            <input
              type="text"
              placeholder="Add a task for this date..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="flex-1 min-w-[180px] px-3 py-2 border border-gray-300 rounded-md text-sm"
            />
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-md text-sm">
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <button type="submit" className="px-4 py-2 bg-indigo-600 text-white text-sm rounded-md hover:bg-indigo-700">
              Add
            </button>
          </form>

          {loading ? (
            <p className="text-sm text-gray-500">Loading tasks...</p>
          ) : dayTasks.length === 0 ? (
            <p className="text-sm text-gray-500">No tasks scheduled for {selectedDate}.</p>
          ) : (
            <div className="space-y-2">
              {dayTasks.map((task) => (
                <label
                  key={task._id}
                  className="flex items-center justify-between p-3 rounded-md border border-gray-100 bg-gray-50 cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={task.status === 'completed'}
                      onChange={() => handleToggleDone(task)}
                      className="h-4 w-4 text-indigo-600 rounded"
                    />
                    <span className={`text-sm font-medium ${task.status === 'completed' ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                      {task.title}
                    </span>
                  </span>
                  <span className="text-xs uppercase px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-600">
                    {task.priority}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-200 text-center space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Focus Mode</h2>
          <p className="text-xs text-gray-500">25-minute deep work session</p>
          <div className="text-5xl font-mono font-bold text-indigo-600 py-4">{mins}:{secs}</div>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="px-4 py-2 bg-indigo-600 text-white text-sm rounded-md hover:bg-indigo-700"
            >
              {running ? 'Pause' : 'Start Focus'}
            </button>
            <button
              type="button"
              onClick={() => { setRunning(false); setSecondsLeft(25 * 60); }}
              className="px-4 py-2 bg-gray-100 text-gray-700 text-sm rounded-md hover:bg-gray-200"
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Planner;
