const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { authMiddleware, adminOnly } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware, adminOnly);

// Employees
router.get('/employees', (req, res) => {
  const employees = db.prepare('SELECT id, name, email, role, department, is_first_login, created_at FROM users WHERE role = ?').all('employee');
  res.json(employees);
});

router.post('/employees', (req, res) => {
  const { name, email, password, department } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password required' });

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.trim().toLowerCase());
  if (existing) return res.status(409).json({ error: 'Email already exists' });

  const hash = bcrypt.hashSync(password, 10);
  const result = db.prepare(`INSERT INTO users (name, email, password, role, department, is_first_login) VALUES (?, ?, ?, 'employee', ?, 1)`)
    .run(name, email.trim().toLowerCase(), hash, department || null);

  const user = db.prepare('SELECT id, name, email, role, department, is_first_login, created_at FROM users WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(user);
});

router.put('/employees/:id', (req, res) => {
  const { name, department } = req.body;
  db.prepare('UPDATE users SET name = ?, department = ? WHERE id = ? AND role = ?').run(name, department, req.params.id, 'employee');
  const user = db.prepare('SELECT id, name, email, role, department, is_first_login, created_at FROM users WHERE id = ?').get(req.params.id);
  res.json(user);
});

router.delete('/employees/:id', (req, res) => {
  const emp = db.prepare('SELECT id FROM users WHERE id = ? AND role = ?').get(req.params.id, 'employee');
  if (!emp) return res.status(404).json({ error: 'Not found' });
  db.prepare('UPDATE tasks SET assigned_to = NULL WHERE assigned_to = ?').run(req.params.id);
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

router.post('/employees/:id/reset-password', (req, res) => {
  const { newPassword } = req.body;
  if (!newPassword) return res.status(400).json({ error: 'Password required' });
  const hash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET password = ?, is_first_login = 1 WHERE id = ? AND role = ?').run(hash, req.params.id, 'employee');
  res.json({ message: 'Password reset. Employee must change on next login.' });
});

// Task target date approval
router.put('/tasks/:id/approve-date', (req, res) => {
  const task = db.prepare('SELECT id FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Not found' });
  db.prepare('UPDATE tasks SET target_date_approved = 1 WHERE id = ?').run(req.params.id);
  res.json({ message: 'Target date approved' });
});

// Dashboard token
router.get('/dashboard-token', (req, res) => {
  const token = db.prepare('SELECT * FROM public_dashboard_tokens WHERE created_by = ? AND is_active = 1 ORDER BY created_at DESC LIMIT 1').get(req.user.id);
  res.json(token || null);
});

router.post('/dashboard-token', (req, res) => {
  db.prepare('UPDATE public_dashboard_tokens SET is_active = 0 WHERE created_by = ?').run(req.user.id);
  const token = uuidv4();
  db.prepare('INSERT INTO public_dashboard_tokens (token, created_by) VALUES (?, ?)').run(token, req.user.id);
  res.json({ token });
});

router.delete('/dashboard-token', (req, res) => {
  db.prepare('UPDATE public_dashboard_tokens SET is_active = 0 WHERE created_by = ?').run(req.user.id);
  res.json({ message: 'Token revoked' });
});

module.exports = router;
