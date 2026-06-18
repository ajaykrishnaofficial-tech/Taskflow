import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function RemarksModal({ task, onConfirm, onCancel }) {
  const [remarks, setRemarks] = useState(task?.remarks || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!remarks.trim()) return;
    onConfirm(remarks.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 fade-in">
        <div className="flex items-start gap-4 p-6 border-b border-gray-100">
          <div className="bg-amber-100 rounded-full p-2 flex-shrink-0">
            <AlertTriangle className="text-amber-600" size={20} />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900">Remarks Required</h3>
            <p className="text-sm text-gray-500 mt-1">
              You are marking this task as <span className="font-semibold text-amber-600">"Not Started"</span>. Please provide a reason or remarks before saving.
            </p>
          </div>
          <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 flex-shrink-0">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
            <strong>Task:</strong> {task?.title}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Reason / Remarks <span className="text-red-500">*</span>
            </label>
            <textarea
              className="input resize-none h-28"
              placeholder="Explain why this task has not been started yet..."
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={onCancel} className="btn-secondary flex-1 justify-center">
              Cancel
            </button>
            <button type="submit" disabled={!remarks.trim()} className="btn-primary flex-1 justify-center bg-amber-500 hover:bg-amber-600">
              Save with Remarks
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
