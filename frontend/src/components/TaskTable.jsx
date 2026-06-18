import React from 'react';
import { Edit2, Trash2, CheckCircle, Calendar, AlertTriangle } from 'lucide-react';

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

function isOverdue(task) {
  if (!task.target_date || task.status === 'Completed' || task.status === 'Cancelled') return false;
  return task.target_date < new Date().toISOString().split('T')[0];
}

export default function TaskTable({ tasks, isAdmin, onEdit, onDelete, onApproveDate, showEmployee }) {
  if (!tasks?.length) {
    return (
      <div className="text-center py-16 text-gray-400">
        <div className="text-5xl mb-3">📋</div>
        <p className="font-medium text-gray-500">No tasks found</p>
        <p className="text-sm mt-1">Tasks will appear here once created</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-100">
            <th className="text-left px-4 py-3 font-semibold text-gray-600 text-xs uppercase tracking-wide">Title</th>
            {showEmployee && <th className="text-left px-4 py-3 font-semibold text-gray-600 text-xs uppercase tracking-wide">Assigned To</th>}
            <th className="text-left px-4 py-3 font-semibold text-gray-600 text-xs uppercase tracking-wide">Priority</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600 text-xs uppercase tracking-wide">Status</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600 text-xs uppercase tracking-wide">Target Date</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600 text-xs uppercase tracking-wide">Category</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600 text-xs uppercase tracking-wide">Assigned By</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600 text-xs uppercase tracking-wide">Remarks</th>
            {(onEdit || onDelete) && <th className="text-center px-4 py-3 font-semibold text-gray-600 text-xs uppercase tracking-wide">Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {tasks.map(task => {
            const overdue = isOverdue(task);
            return (
              <tr key={task.id} className={`hover:bg-gray-50 transition-colors ${overdue ? 'bg-red-50/30' : ''}`}>
                <td className="px-4 py-3">
                  <div className="font-medium text-gray-900 max-w-[200px] truncate">{task.title}</div>
                  {task.description && <div className="text-xs text-gray-400 truncate max-w-[200px] mt-0.5">{task.description}</div>}
                  {overdue && <span className="text-xs text-red-600 font-medium flex items-center gap-1 mt-0.5"><AlertTriangle size={10} /> Overdue</span>}
                </td>
                {showEmployee && (
                  <td className="px-4 py-3">
                    <div className="text-gray-900">{task.assigned_to_name || '—'}</div>
                    {task.department && <div className="text-xs text-gray-400">{task.department}</div>}
                  </td>
                )}
                <td className="px-4 py-3">
                  <span className={`badge ${priorityStyles[task.priority] || 'bg-gray-100 text-gray-600'}`}>{task.priority}</span>
                </td>
                <td className="px-4 py-3">
                  <span className={`badge ${statusStyles[task.status] || 'bg-gray-100 text-gray-600'}`}>{task.status}</span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {task.target_date ? (
                      <>
                        <span className={`text-gray-700 ${overdue ? 'text-red-600 font-medium' : ''}`}>{task.target_date}</span>
                        {!task.target_date_approved && (
                          <span className="text-xs text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                            <Calendar size={10} /> Pending
                          </span>
                        )}
                        {task.target_date_approved && isAdmin && onApproveDate === null && (
                          <CheckCircle size={14} className="text-green-500" />
                        )}
                      </>
                    ) : '—'}
                    {isAdmin && !task.target_date_approved && task.target_date && onApproveDate && (
                      <button onClick={() => onApproveDate(task)} className="text-xs bg-green-500 text-white px-2 py-0.5 rounded-full hover:bg-green-600 transition-colors">
                        Approve
                      </button>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-600 text-xs">{task.category || '—'}</td>
                <td className="px-4 py-3 text-gray-600 text-xs">{task.assigned_by || '—'}</td>
                <td className="px-4 py-3">
                  <div className="max-w-[150px] truncate text-gray-600 text-xs" title={task.remarks}>{task.remarks || '—'}</div>
                </td>
                {(onEdit || onDelete) && (
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-2">
                      {onEdit && (
                        <button onClick={() => onEdit(task)} className="text-gray-400 hover:text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition-colors">
                          <Edit2 size={14} />
                        </button>
                      )}
                      {onDelete && isAdmin && (
                        <button onClick={() => onDelete(task)} className="text-gray-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-colors">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
