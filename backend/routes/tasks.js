const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

function logHistory(taskId, userId, userName, field, oldVal, newVal) {
  db.prepare(`INSERT INTO task_history (task_id, changed_by, changer_name, field_changed, old_value, new_value) VALUES (?, ?, ?, ?, ?, ?)`)
    .run(taskId, userId, userName, field, String(oldVal ?? ''), String(newVal ?? ''));
}

router.get('/', (req, res) => {
  let tasks;
  if (req.user.role === 'admin') {
    tasks = db.prepare(`
      SELECT t.*, u.name as assigned_to_name, u.email as assigned_to_email, u.department
      FROM tasks t
      LEFT JOIN users u ON t.assigned_to = u.id
      ORDER BY t.created_at DESC
    `).all();
  } else {
    tasks = db.prepare(`
      SELECT t.*, u.name as assigned_to_name, u.email as assigned_to_email, u.department
      FROM tasks t
      LEFT JOIN users u ON t.assigned_to = u.id
      WHERE t.assigned_to = ?
      ORDER BY t.created_at DESC
    `).all(req.user.id);
  }
  res.json(tasks);
});

router.post('/', (req, res) => {
  const { title, description, target_date, priority, status, assigned_to, assigned_by, category, remarks } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  const isAdmin = req.user.role === 'admin';
  const assignedTo = isAdmin ? (assigned_to || req.user.id) : req.user.id;
  const dateApproved = isAdmin ? 1 : 0;

  const result = db.prepare(`
    INSERT INTO tasks (title, description, target_date, priority, status, assigned_to, assigned_by, created_by, created_by_admin, target_date_approved, category, remarks)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(title, description, target_date, priority || 'Medium', status || 'Not Started', assignedTo, assigned_by || req.user.name, req.user.id, isAdmin ? 1 : 0, dateApproved, category, remarks);

  logHistory(result.lastInsertRowid, req.user.id, req.user.name, 'created', null, title);
  const task = db.prepare('SELECT t.*, u.name as assigned_to_name FROM tasks t LEFT JOIN users u ON t.assigned_to = u.id WHERE t.id = ?').get(result.lastInsertRowid);
  res.status(201).json(task);
});

router.put('/:id', (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  if (req.user.role !== 'admin' && task.assigned_to !== req.user.id) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  const fields = ['title', 'description', 'target_date', 'priority', 'status', 'assigned_to', 'assigned_by', 'category', 'remarks'];
  const updates = [];
  const values = [];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      if (String(task[field]) !== String(req.body[field])) {
        logHistory(task.id, req.user.id, req.user.name, field, task[field], req.body[field]);
      }
      updates.push(`${field} = ?`);
      values.push(req.body[field]);
    }
  }

  if (updates.length === 0) return res.json(task);

  updates.push('updated_at = CURRENT_TIMESTAMP');
  values.push(task.id);
  db.prepare(`UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`).run(...values);

  const updated = db.prepare('SELECT t.*, u.name as assigned_to_name, u.email as assigned_to_email FROM tasks t LEFT JOIN users u ON t.assigned_to = u.id WHERE t.id = ?').get(task.id);
  res.json(updated);
});

router.delete('/:id', (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  const task = db.prepare('SELECT id FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM task_history WHERE task_id = ?').run(task.id);
  db.prepare('DELETE FROM tasks WHERE id = ?').run(task.id);
  res.json({ message: 'Deleted' });
});

router.get('/:id/history', (req, res) => {
  const history = db.prepare('SELECT * FROM task_history WHERE task_id = ? ORDER BY changed_at DESC').all(req.params.id);
  res.json(history);
});

module.exports = router;
