const express = require('express');
const db = require('../db');
const { authMiddleware, adminOnly } = require('../middleware/auth');

const router = express.Router();

function computeStats(tasks) {
  const now = new Date().toISOString().split('T')[0];
  return {
    total: tasks.length,
    completed: tasks.filter(t => t.status === 'Completed').length,
    inProgress: tasks.filter(t => t.status === 'In Progress').length,
    notStarted: tasks.filter(t => t.status === 'Not Started').length,
    onHold: tasks.filter(t => t.status === 'On Hold').length,
    overdue: tasks.filter(t => t.target_date && t.target_date < now && t.status !== 'Completed' && t.status !== 'Cancelled').length,
  };
}

router.get('/public/:token', (req, res) => {
  const row = db.prepare('SELECT * FROM public_dashboard_tokens WHERE token = ? AND is_active = 1').get(req.params.token);
  if (!row) return res.status(404).json({ error: 'Invalid or expired dashboard link' });

  const tasks = db.prepare(`
    SELECT t.*, u.name as assigned_to_name, u.department
    FROM tasks t
    LEFT JOIN users u ON t.assigned_to = u.id
    ORDER BY t.created_at DESC
  `).all();

  res.json({ tasks, stats: computeStats(tasks), generatedAt: new Date().toISOString() });
});

router.get('/stats', authMiddleware, adminOnly, (req, res) => {
  const tasks = db.prepare(`
    SELECT t.*, u.name as assigned_to_name, u.department
    FROM tasks t
    LEFT JOIN users u ON t.assigned_to = u.id
    ORDER BY t.created_at DESC
  `).all();
  res.json({ tasks, stats: computeStats(tasks) });
});

module.exports = router;
