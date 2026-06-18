import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Layers, AlertCircle, RefreshCw } from 'lucide-react';
import StatCards from '../components/StatCards';
import TaskTable from '../components/TaskTable';

export default function PublicDashboard() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: res } = await axios.get(`/api/dashboard/public/${token}`);
      setData(res);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [token]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-500">Loading dashboard...</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="card text-center max-w-md">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="text-red-500" size={28} />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Link Unavailable</h2>
        <p className="text-gray-500">{error}</p>
        <p className="text-sm text-gray-400 mt-3">This link may have expired or been revoked by the admin.</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="gradient-bg text-white">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-white/20 rounded-xl p-2">
                <Layers size={24} />
              </div>
              <div>
                <h1 className="text-xl font-bold">TaskFlow</h1>
                <p className="text-white/70 text-xs">Team Task Status Dashboard</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right text-xs">
                <div className="text-white/70">Last Updated</div>
                <div className="font-medium">{new Date(data.generatedAt).toLocaleString()}</div>
              </div>
              <button onClick={fetchData} className="bg-white/20 hover:bg-white/30 text-white text-sm px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors">
                <RefreshCw size={13} /> Refresh
              </button>
              <div className="bg-green-400/20 border border-green-400/30 text-green-200 text-xs px-3 py-1.5 rounded-full">
                🔴 Live View
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        <div>
          <h2 className="text-lg font-bold text-gray-900 mb-1">Task Overview</h2>
          <p className="text-sm text-gray-500">Real-time status of all team tasks</p>
        </div>

        <StatCards stats={data.stats} />

        <div className="card p-0 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-bold text-gray-900">All Tasks</h2>
            <span className="text-sm text-gray-400">{data.tasks.length} total</span>
          </div>
          <TaskTable tasks={data.tasks} showEmployee />
        </div>

        <div className="text-center text-xs text-gray-400 py-4 border-t border-gray-100">
          This is a read-only view shared by your organization. Powered by TaskFlow.
        </div>
      </div>
    </div>
  );
}
