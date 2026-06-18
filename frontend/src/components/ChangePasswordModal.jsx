import React, { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Lock, Eye, EyeOff, ShieldCheck } from 'lucide-react';

function getStrength(p) {
  let score = 0;
  if (p.length >= 8) score++;
  if (/[A-Z]/.test(p)) score++;
  if (/[0-9]/.test(p)) score++;
  if (/[^A-Za-z0-9]/.test(p)) score++;
  return score;
}

const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
const strengthColors = ['', 'bg-red-400', 'bg-yellow-400', 'bg-blue-400', 'bg-green-500'];

export default function ChangePasswordModal({ onSuccess }) {
  const [form, setForm] = useState({ newPassword: '', confirm: '' });
  const [show, setShow] = useState({ new: false, confirm: false });
  const [loading, setLoading] = useState(false);

  const strength = getStrength(form.newPassword);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirm) {
      toast.error('Passwords do not match');
      return;
    }
    if (form.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      await axios.post('/api/auth/change-password', { newPassword: form.newPassword });
      toast.success('Password updated successfully!');
      onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 fade-in">
        <div className="gradient-bg rounded-t-2xl p-6 text-center text-white">
          <div className="flex justify-center mb-3">
            <div className="bg-white/20 rounded-full p-3">
              <ShieldCheck size={28} />
            </div>
          </div>
          <h2 className="text-xl font-bold">Set Your Password</h2>
          <p className="text-white/80 text-sm mt-1">This is your first login. Please set a new secure password.</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">New Password</label>
            <div className="relative">
              <input
                type={show.new ? 'text' : 'password'}
                className="input pr-10"
                placeholder="Enter new password"
                value={form.newPassword}
                onChange={e => setForm(f => ({ ...f, newPassword: e.target.value }))}
                required
                autoFocus
              />
              <button type="button" onClick={() => setShow(s => ({ ...s, new: !s.new }))} className="absolute right-3 top-2.5 text-gray-400">
                {show.new ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {form.newPassword && (
              <div className="mt-2">
                <div className="flex gap-1 mb-1">
                  {[1,2,3,4].map(i => (
                    <div key={i} className={`h-1 flex-1 rounded-full transition-all ${i <= strength ? strengthColors[strength] : 'bg-gray-200'}`} />
                  ))}
                </div>
                <p className="text-xs text-gray-500">Strength: <span className="font-medium">{strengthLabels[strength] || 'Very Weak'}</span></p>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm Password</label>
            <div className="relative">
              <input
                type={show.confirm ? 'text' : 'password'}
                className="input pr-10"
                placeholder="Confirm new password"
                value={form.confirm}
                onChange={e => setForm(f => ({ ...f, confirm: e.target.value }))}
                required
              />
              <button type="button" onClick={() => setShow(s => ({ ...s, confirm: !s.confirm }))} className="absolute right-3 top-2.5 text-gray-400">
                {show.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {form.confirm && form.newPassword !== form.confirm && (
              <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
            )}
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-700">
            <Lock size={12} className="inline mr-1" />
            Use at least 8 characters with uppercase, numbers, and symbols for a strong password.
          </div>

          <button type="submit" disabled={loading || form.newPassword !== form.confirm || !form.newPassword} className="btn-primary w-full justify-center py-2.5 text-sm font-semibold">
            {loading ? <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span> : <ShieldCheck size={16} />}
            {loading ? 'Updating...' : 'Set New Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
