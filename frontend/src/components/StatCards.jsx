import React from 'react';
import { CheckCircle2, Clock, AlertCircle, Pause, XCircle, LayoutGrid } from 'lucide-react';

const cards = [
  { key: 'total', label: 'Total Tasks', icon: LayoutGrid, color: 'blue', bg: 'bg-blue-50', text: 'text-blue-700', icon_bg: 'bg-blue-100', border: 'border-blue-200' },
  { key: 'completed', label: 'Completed', icon: CheckCircle2, color: 'green', bg: 'bg-green-50', text: 'text-green-700', icon_bg: 'bg-green-100', border: 'border-green-200' },
  { key: 'inProgress', label: 'In Progress', icon: Clock, color: 'yellow', bg: 'bg-yellow-50', text: 'text-yellow-700', icon_bg: 'bg-yellow-100', border: 'border-yellow-200' },
  { key: 'notStarted', label: 'Not Started', icon: AlertCircle, color: 'gray', bg: 'bg-gray-50', text: 'text-gray-700', icon_bg: 'bg-gray-100', border: 'border-gray-200' },
  { key: 'onHold', label: 'On Hold', icon: Pause, color: 'purple', bg: 'bg-purple-50', text: 'text-purple-700', icon_bg: 'bg-purple-100', border: 'border-purple-200' },
  { key: 'overdue', label: 'Overdue', icon: XCircle, color: 'red', bg: 'bg-red-50', text: 'text-red-700', icon_bg: 'bg-red-100', border: 'border-red-200' },
];

export default function StatCards({ stats, onFilter }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {cards.map(({ key, label, icon: Icon, bg, text, icon_bg, border }) => (
        <button
          key={key}
          onClick={() => onFilter && onFilter(key)}
          className={`${bg} border ${border} rounded-xl p-4 text-left hover:shadow-md transition-all duration-200 hover:scale-105 group`}
        >
          <div className={`${icon_bg} w-10 h-10 rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
            <Icon size={20} className={text} />
          </div>
          <div className={`text-2xl font-bold ${text}`}>{stats?.[key] ?? 0}</div>
          <div className="text-xs text-gray-500 mt-1 font-medium">{label}</div>
        </button>
      ))}
    </div>
  );
}
