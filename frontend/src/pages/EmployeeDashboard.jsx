import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Layers, LogOut, Plus, RefreshCw, Edit2, X, Save, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import TaskForm from '../components/TaskForm';
import RemarksModal from '../components/RemarksModal';
import StatCards from '../components/StatCards';

const priorityStyles = {
  Low: 'bg-gray-100 text-gray-600',
  Medium: 'bg-blue-100 text-blue-700',
  High: 'bg-orange-100 text-orange-700',
  Critical: 'bg-red-100 text-red-700',
};

const statusStyles = {
  'Not Started': 'bg-gray-100 text-gray-600',
  'In Progress': 'bg-blue-100 text-blue-700',
  'On Hold': 'bg-purple-100 text-purple-700',
  'Completed': 'bg-green-100 text-green-700',
  'Cancelled': 'bg-red-100 text-red-600',
};

const STATUSES = ['Not Started', 'In Progress', 'On Hold', 'Completed', 'Cancelled'];

function InlineStatusEdit({ task, onSave }) {
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState(task.status);
  const [remarkTask, setRemarkTask] = useState(null);

  const handleChange = (newStatus) => {
    setStatus(newStatus);
    // If changing FROM a non-"Not Started" status TO "Not Started", require remarks
    if (newStatus === 'Not Started' && task.status !== 'Not Started') {
      setRemarkTask({ ...task, pendingStatus: newStatus });
    } else {
      saveStatus(newStatus, task.remarks);
    }
  };

  const saveStatus = async (s, remarks) => {
    await onSave(task.id, { status: s, remarks });
    setEditing(false);
    setRemarkTask(null);
  };

  if (remarkTask) {
    return (
      <RemarksModal
        task={remarkTask}
        onConfirm={(remarks) => saveStatus('Not Started', remarks)}
        onCancel={() => { setRemarkTask(null); setStatus(task.status); setEditing(false); }}
      />
    );
  }

  if (!editing) {
    return (
      <button
        onClick={() => setEditing(true)}
        className={`badge ${statusStyles[task.status] || 'bg-gray-100 text-gray-600'} cursor-pointer hover:opacity-80 transition-opacity`}
      >
        {task.status}
      </button>
    );
  }

  return (
    <select
      autoFocus
      className="text-xs border border-blue-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-400"
      value={status}
      onChange={e => handleChange(e.target.value)}
      onBlur={() => setEditing(false)}
    >
      {STATUSES.map(s => <option key={s}>{s}</option>)}
    </select>
  );
}

export default function EmployeeDashboard() {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [taskForm, setTaskForm] = useState(null);
  const [filter, setFilter] = useState('');

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/tasks');
      setTasks(data);
    } catch {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTasks(); }, []);

  const handleStatusSave = async (taskId, updates) => {
    try {
      await axios.put(`/api/tasks/${taskId}`, updates);
      toast.success('Task updated');
      fetchTasks();
    } catch {
      toast.error('Failed to update task');
    }
  };

  const filteredTasks = filter ? tasks.filter(t => t.status === filter) : tasks;

  const stats = {
    total: tasks.length,
    completed: tasks.filter(t => t.status === 'Completed').length,
    inProgress: tasks.filter(t => t.status === 'In Progress').length,
    notStarted: tasks.filter(t => t.status === 'Not Started').length,
    onHold: tasks.filter(t => t.status === 'On Hold').length,
    overdue: tasks.filter(t => {
      const now = new Date().toISOString().split('T')[0];
      return t.target_date && t.target_date < now && t.status !== 'Completed' && t.status !== 'Cancelled';
    }).length,
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="gradient-bg rounded-xl p-1.5">
              <Layers size={20} className="text-white" />
            </div>
            <span className="text-lg font-bold gradient-text">TaskFlow</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5">
              <div className="w-7 h-7 rounded-full gradient-bg flex items-center justify-center text-white text-xs font-bold">
                {user?.name?.[0]?.toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-medium text-gray-800">{user?.name}</div>
                <div className="text-xs text-gray-400">{user?.department || 'Employee'}</div>
              </div>
            </div>
            <button onClick={logout} className="btn-secondary text-sm py-1.5 px-3">
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Tasks</h1>
            <p className="text-gray-500 text-sm mt-1">Welcome back, {user?.name}! Here's your work summary.</p>
          </div>
          <div className="flex gap-3">
            <button onClick={fetchTasks} className="btn-secondary text-sm"><RefreshCw size={14} /> Refresh</button>
            <button onClick={() => setTaskForm({})} className="btn-primary text-sm"><Plus size={16} /> New Task</button>
          </div>
        </div>

        {/* Stat cards */}
        <StatCards stats={stats} onFilter={(key) => {
          const map = { inProgress: 'In Progress', completed: 'Completed', notStarted: 'Not Started', onHold: 'On Hold', total: '' };
          setFilter(map[key] ?? '');
        }} />

        {/* Filter pills */}
        <div className="flex gap-2 flex-wrap">
          {['', 'Not Started', 'In Progress', 'On Hold', 'Completed', 'Cancelled'].map(s => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${filter === s ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
            >
              {s || 'All Tasks'}
            </button>
          ))}
        </div>

        {/* Tasks */}
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="card text-center py-16 text-gray-400">
            <div className="text-5xl mb-3">📋</div>
            <p className="font-medium text-gray-500">No tasks found</p>
            <p className="text-sm mt-1">Create a new task to get started</p>
            <button onClick={() => setTaskForm({})} className="btn-primary mt-4 mx-auto"><Plus size={16} /> Create Task</button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTasks.map(task => {
              const now = new Date().toISOString().split('T')[0];
              const overdue = task.target_date && task.target_date < now && task.status !== 'Completed' && task.status !== 'Cancelled';
              return (
                <div key={task.id} className={`card hover:shadow-md transition-shadow fade-in ${overdue ? 'border-red-200 bg-red-50/30' : ''}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-semibold text-gray-900">{task.title}</h3>
                        <span className={`badge text-xs ${priorityStyles[task.priority] || ''}`}>{task.priority}</span>
                        {task.category && <span className="badge bg-indigo-50 text-indigo-600 text-xs">{task.category}</span>}
                        {task.created_by_admin ? (
                          <span className="badge bg-purple-50 text-purple-600 text-xs">Assigned by Admin</span>
                        ) : null}
                        {overdue && <span className="badge bg-red-100 text-red-600 text-xs">⚠ Overdue</span>}
                      </div>
                      {task.description && <p className="text-sm text-gray-500 mb-2">{task.description}</p>}
                      <div className="flex items-center gap-4 text-xs text-gray-400 flex-wrap">
                        {task.target_date && (
                          <span className={`flex items-center gap-1 ${overdue ? 'text-red-600' : ''}`}>
                            📅 Target: {task.target_date}
                            {!task.target_date_approved && <span className="text-amber-600">(pending approval)</span>}
                          </span>
                        )}
                        {task.assigned_by && <span>Assigned by: {task.assigned_by}</span>}
                        <span>Created: {task.created_at?.split('T')[0]}</span>
                      </div>
                      {task.remarks && (
                        <div className="mt-2 text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2 border border-gray-100">
                          <span className="font-medium text-gray-600">Remarks:</span> {task.remarks}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <InlineStatusEdit task={task} onSave={handleStatusSave} />
                      <button onClick={() => setTaskForm(task)} className="text-gray-400 hover:text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition-colors">
                        <Edit2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {taskForm !== null && (
        <TaskForm
          task={taskForm?.id ? taskForm : null}
          onSave={() => { fetchTasks(); setTaskForm(null); }}
          onClose={() => setTaskForm(null)}
        />
      )}
    </div>
  );
}
