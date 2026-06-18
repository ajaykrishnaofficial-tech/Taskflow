import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Layers, LogOut, Users, LayoutDashboard, ListTodo,
  Plus, RefreshCw, Link2, Download, Trash2, Eye, EyeOff,
  Shield, X, Search, ChevronDown, UserPlus, KeyRound
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import StatCards from '../components/StatCards';
import TaskTable from '../components/TaskTable';
import TaskForm from '../components/TaskForm';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const TABS = ['dashboard', 'tasks', 'employees'];

function EmployeeForm({ emp, onSave, onClose }) {
  const [form, setForm] = useState({ name: emp?.name || '', email: emp?.email || '', password: '', department: emp?.department || '' });
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (emp?.id) {
        const { data } = await axios.put(`/api/admin/employees/${emp.id}`, form);
        toast.success('Employee updated');
        onSave(data);
      } else {
        if (!form.password) return toast.error('Password required');
        const { data } = await axios.post('/api/admin/employees', form);
        toast.success('Employee created');
        onSave(data);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 fade-in">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-lg font-bold">{emp?.id ? 'Edit Employee' : 'Add Employee'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name *</label>
            <input className="input" placeholder="John Doe" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
          </div>
          {!emp?.id && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email *</label>
              <input type="email" className="input" placeholder="john@company.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Department</label>
            <input className="input" placeholder="Engineering" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
          </div>
          {!emp?.id && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">One-Time Password *</label>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} className="input pr-10" placeholder="Temporary password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-2.5 text-gray-400">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-1">Employee will be asked to reset this on first login.</p>
            </div>
          )}
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
              {loading ? <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span> : <UserPlus size={16} />}
              {emp?.id ? 'Update' : 'Create Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ResetPasswordModal({ emp, onClose }) {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`/api/admin/employees/${emp.id}/reset-password`, { newPassword: password });
      toast.success('Password reset. Employee will need to change it on next login.');
      onClose();
    } catch (err) {
      toast.error('Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 fade-in">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-lg font-bold flex items-center gap-2"><KeyRound size={18} /> Reset Password</h2>
          <button onClick={onClose}><X size={20} className="text-gray-400" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-sm text-gray-600">Set a new temporary password for <strong>{emp.name}</strong>. They will be required to change it on next login.</p>
          <input type="text" className="input" placeholder="New temporary password" value={password} onChange={e => setPassword(e.target.value)} required />
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">Reset Password</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState('dashboard');
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [taskForm, setTaskForm] = useState(null);
  const [empForm, setEmpForm] = useState(null);
  const [resetEmp, setResetEmp] = useState(null);
  const [dashToken, setDashToken] = useState(null);
  const [filter, setFilter] = useState({ status: '', priority: '', employee: '', search: '' });
  const dashboardRef = useRef(null);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [tasksRes, empsRes, statsRes, tokenRes] = await Promise.all([
        axios.get('/api/tasks'),
        axios.get('/api/admin/employees'),
        axios.get('/api/dashboard/stats'),
        axios.get('/api/admin/dashboard-token'),
      ]);
      setTasks(tasksRes.data);
      setEmployees(empsRes.data);
      setStats(statsRes.data.stats);
      setDashToken(tokenRes.data);
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const filteredTasks = tasks.filter(t => {
    const now = new Date().toISOString().split('T')[0];
    let match = true;
    if (filter.status === 'overdue') match = t.target_date && t.target_date < now && t.status !== 'Completed' && t.status !== 'Cancelled';
    else if (filter.status === 'inProgress') match = t.status === 'In Progress';
    else if (filter.status === 'completed') match = t.status === 'Completed';
    else if (filter.status === 'notStarted') match = t.status === 'Not Started';
    else if (filter.status === 'onHold') match = t.status === 'On Hold';
    else if (filter.status) match = t.status === filter.status;
    if (filter.priority) match = match && t.priority === filter.priority;
    if (filter.employee) match = match && String(t.assigned_to) === String(filter.employee);
    if (filter.search) {
      const s = filter.search.toLowerCase();
      match = match && (t.title?.toLowerCase().includes(s) || t.assigned_to_name?.toLowerCase().includes(s) || t.category?.toLowerCase().includes(s));
    }
    return match;
  });

  const handleFilter = (key) => {
    setFilter(f => ({ ...f, status: f.status === key ? '' : key }));
    setTab('tasks');
  };

  const handleApproveDate = async (task) => {
    await axios.put(`/api/admin/tasks/${task.id}/approve-date`);
    toast.success('Target date approved');
    fetchAll();
  };

  const handleDeleteTask = async (task) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    await axios.delete(`/api/tasks/${task.id}`);
    toast.success('Task deleted');
    fetchAll();
  };

  const handleDeleteEmployee = async (emp) => {
    if (!window.confirm(`Delete employee ${emp.name}? Their tasks will be unassigned.`)) return;
    await axios.delete(`/api/admin/employees/${emp.id}`);
    toast.success('Employee removed');
    fetchAll();
  };

  const generateToken = async () => {
    const { data } = await axios.post('/api/admin/dashboard-token');
    setDashToken(data);
    toast.success('Shareable link generated!');
  };

  const revokeToken = async () => {
    if (!window.confirm('Revoke the current share link?')) return;
    await axios.delete('/api/admin/dashboard-token');
    setDashToken(null);
    toast.success('Link revoked');
  };

  const copyLink = () => {
    const url = `${window.location.origin}/public/${dashToken.token}`;
    navigator.clipboard.writeText(url);
    toast.success('Link copied to clipboard!');
  };

  const exportPDF = async () => {
    const el = dashboardRef.current;
    if (!el) return;
    toast('Generating PDF...', { icon: '📄' });
    try {
      const canvas = await html2canvas(el, { scale: 1.5, useCORS: true, backgroundColor: '#f9fafb' });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'px', format: [canvas.width / 1.5, canvas.height / 1.5] });
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width / 1.5, canvas.height / 1.5);
      pdf.save(`TaskFlow-Dashboard-${new Date().toISOString().split('T')[0]}.pdf`);
      toast.success('PDF exported!');
    } catch {
      toast.error('PDF export failed');
    }
  };

  const pendingApprovals = tasks.filter(t => !t.target_date_approved && t.target_date && !t.created_by_admin);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2.5">
              <div className="gradient-bg rounded-xl p-1.5">
                <Layers size={20} className="text-white" />
              </div>
              <span className="text-lg font-bold gradient-text">TaskFlow</span>
            </div>
            <div className="flex items-center gap-1">
              {[
                { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
                { id: 'tasks', icon: ListTodo, label: 'Tasks' },
                { id: 'employees', icon: Users, label: 'Employees' },
              ].map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === id ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}
                >
                  <Icon size={15} />
                  {label}
                  {id === 'tasks' && pendingApprovals.length > 0 && (
                    <span className="bg-amber-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">{pendingApprovals.length}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5">
              <div className="w-7 h-7 rounded-full gradient-bg flex items-center justify-center text-white text-xs font-bold">
                {user?.name?.[0]?.toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-medium text-gray-800">{user?.name}</div>
                <div className="text-xs text-gray-400 flex items-center gap-1"><Shield size={10} /> Admin</div>
              </div>
            </div>
            <button onClick={logout} className="btn-secondary text-sm py-1.5 px-3">
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {loading && (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        )}

        {!loading && tab === 'dashboard' && (
          <div className="space-y-6 fade-in" ref={dashboardRef}>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Overview Dashboard</h1>
                <p className="text-gray-500 text-sm mt-1">Real-time task status across all teams</p>
              </div>
              <div className="flex gap-3 no-print">
                <button onClick={fetchAll} className="btn-secondary text-sm"><RefreshCw size={14} /> Refresh</button>
                <button onClick={exportPDF} className="btn-secondary text-sm"><Download size={14} /> Export PDF</button>
                {dashToken ? (
                  <div className="flex gap-2">
                    <button onClick={copyLink} className="btn-primary text-sm"><Link2 size={14} /> Copy Share Link</button>
                    <button onClick={revokeToken} className="btn-secondary text-sm text-red-600"><Trash2 size={14} /></button>
                  </div>
                ) : (
                  <button onClick={generateToken} className="btn-primary text-sm"><Link2 size={14} /> Generate Share Link</button>
                )}
              </div>
            </div>

            {dashToken && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-800">Shareable Dashboard Link Active</p>
                  <p className="text-xs text-green-600 mt-0.5 font-mono">{window.location.origin}/public/{dashToken.token}</p>
                </div>
                <button onClick={copyLink} className="btn-secondary text-xs py-1.5"><Link2 size={12} /> Copy</button>
              </div>
            )}

            <StatCards stats={stats} onFilter={handleFilter} />

            {pendingApprovals.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <h3 className="font-semibold text-amber-800 mb-3 flex items-center gap-2">
                  <span className="bg-amber-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{pendingApprovals.length}</span>
                  Pending Target Date Approvals
                </h3>
                <div className="space-y-2">
                  {pendingApprovals.map(t => (
                    <div key={t.id} className="flex items-center justify-between bg-white rounded-lg px-4 py-2.5 border border-amber-100">
                      <div>
                        <span className="font-medium text-gray-800 text-sm">{t.title}</span>
                        <span className="text-xs text-gray-400 ml-2">by {t.assigned_to_name}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-gray-600">{t.target_date}</span>
                        <button onClick={() => handleApproveDate(t)} className="bg-green-500 hover:bg-green-600 text-white text-xs px-3 py-1 rounded-full transition-colors">Approve</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-gray-900">All Tasks</h2>
                <span className="text-sm text-gray-400">{tasks.length} total</span>
              </div>
              <TaskTable tasks={tasks} isAdmin showEmployee onEdit={t => setTaskForm(t)} onDelete={handleDeleteTask} onApproveDate={handleApproveDate} />
            </div>
          </div>
        )}

        {!loading && tab === 'tasks' && (
          <div className="space-y-6 fade-in">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Task Management</h1>
                <p className="text-gray-500 text-sm mt-1">Create, assign and track all tasks</p>
              </div>
              <button onClick={() => setTaskForm({})} className="btn-primary"><Plus size={16} /> New Task</button>
            </div>

            {/* Filters */}
            <div className="card p-4">
              <div className="flex flex-wrap gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                  <input className="input pl-9 py-2 text-sm" placeholder="Search tasks..." value={filter.search} onChange={e => setFilter(f => ({ ...f, search: e.target.value }))} />
                </div>
                <select className="input w-auto text-sm" value={filter.status} onChange={e => setFilter(f => ({ ...f, status: e.target.value }))}>
                  <option value="">All Status</option>
                  {['Not Started', 'In Progress', 'On Hold', 'Completed', 'Cancelled'].map(s => <option key={s}>{s}</option>)}
                </select>
                <select className="input w-auto text-sm" value={filter.priority} onChange={e => setFilter(f => ({ ...f, priority: e.target.value }))}>
                  <option value="">All Priority</option>
                  {['Low', 'Medium', 'High', 'Critical'].map(p => <option key={p}>{p}</option>)}
                </select>
                <select className="input w-auto text-sm" value={filter.employee} onChange={e => setFilter(f => ({ ...f, employee: e.target.value }))}>
                  <option value="">All Employees</option>
                  {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select>
                {(filter.status || filter.priority || filter.employee || filter.search) && (
                  <button onClick={() => setFilter({ status: '', priority: '', employee: '', search: '' })} className="btn-secondary text-sm text-red-600">
                    <X size={14} /> Clear
                  </button>
                )}
              </div>
            </div>

            <div className="card p-0 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-bold text-gray-900">{filteredTasks.length} Tasks</h2>
              </div>
              <TaskTable tasks={filteredTasks} isAdmin showEmployee onEdit={t => setTaskForm(t)} onDelete={handleDeleteTask} onApproveDate={handleApproveDate} />
            </div>
          </div>
        )}

        {!loading && tab === 'employees' && (
          <div className="space-y-6 fade-in">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Employee Management</h1>
                <p className="text-gray-500 text-sm mt-1">{employees.length} employees registered</p>
              </div>
              <button onClick={() => setEmpForm({})} className="btn-primary"><UserPlus size={16} /> Add Employee</button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {employees.map(emp => {
                const empTasks = tasks.filter(t => String(t.assigned_to) === String(emp.id));
                const completed = empTasks.filter(t => t.status === 'Completed').length;
                return (
                  <div key={emp.id} className="card hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full gradient-bg flex items-center justify-center text-white font-bold text-lg">
                          {emp.name[0].toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-gray-900">{emp.name}</div>
                          <div className="text-xs text-gray-500">{emp.email}</div>
                          <div className="text-xs text-gray-400 mt-0.5">{emp.department || 'No Department'}</div>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => setResetEmp(emp)} className="text-gray-400 hover:text-amber-600 hover:bg-amber-50 p-1.5 rounded-lg" title="Reset Password">
                          <KeyRound size={14} />
                        </button>
                        <button onClick={() => setEmpForm(emp)} className="text-gray-400 hover:text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg">
                          <Edit2 size={14} />
                        </button>
                        <button onClick={() => handleDeleteEmployee(emp)} className="text-gray-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="bg-gray-50 rounded-lg p-2">
                        <div className="font-bold text-gray-800">{empTasks.length}</div>
                        <div className="text-gray-500">Total</div>
                      </div>
                      <div className="bg-green-50 rounded-lg p-2">
                        <div className="font-bold text-green-700">{completed}</div>
                        <div className="text-green-600">Done</div>
                      </div>
                      <div className="bg-blue-50 rounded-lg p-2">
                        <div className="font-bold text-blue-700">{empTasks.filter(t => t.status === 'In Progress').length}</div>
                        <div className="text-blue-600">Active</div>
                      </div>
                    </div>
                    {emp.is_first_login === 1 && (
                      <div className="mt-3 text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-1.5 border border-amber-200">
                        ⚠ Awaiting first login & password setup
                      </div>
                    )}
                  </div>
                );
              })}
              {employees.length === 0 && (
                <div className="col-span-3 text-center py-16 text-gray-400">
                  <Users size={40} className="mx-auto mb-3 opacity-50" />
                  <p className="font-medium">No employees yet</p>
                  <p className="text-sm mt-1">Click "Add Employee" to get started</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {taskForm !== null && (
        <TaskForm
          task={taskForm?.id ? taskForm : null}
          employees={employees}
          onSave={() => { fetchAll(); setTaskForm(null); }}
          onClose={() => setTaskForm(null)}
        />
      )}
      {empForm !== null && (
        <EmployeeForm
          emp={empForm?.id ? empForm : null}
          onSave={() => { fetchAll(); setEmpForm(null); }}
          onClose={() => setEmpForm(null)}
        />
      )}
      {resetEmp && <ResetPasswordModal emp={resetEmp} onClose={() => { setResetEmp(null); fetchAll(); }} />}
    </div>
  );
}

