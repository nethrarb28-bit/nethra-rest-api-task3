const express = require('express');
const router = express.Router();
const { getAll, getOne, runQuery } = require('../db/database');

const ALLOWED_STATUSES = ['pending', 'in_progress', 'completed'];
const ALLOWED_PRIORITIES = ['low', 'medium', 'high'];

function validateTaskPayload(body, isUpdate = false) {
  const errors = [];

  if (!isUpdate || body.title !== undefined) {
    if (!body.title || typeof body.title !== 'string' || !body.title.trim()) {
      errors.push('Title is required and must be a non-empty string.');
    }
  }

  if (body.description !== undefined && typeof body.description !== 'string') {
    errors.push('Description must be a string.');
  }

  if (body.status !== undefined && !ALLOWED_STATUSES.includes(body.status)) {
    errors.push(`Status must be one of: ${ALLOWED_STATUSES.join(', ')}.`);
  }

  if (body.priority !== undefined && !ALLOWED_PRIORITIES.includes(body.priority)) {
    errors.push(`Priority must be one of: ${ALLOWED_PRIORITIES.join(', ')}.`);
  }

  return errors;
}

// GET /api/tasks
router.get('/', (req, res, next) => {
  try {
    const { status, priority } = req.query;
    const conditions = [];
    const params = [];

    if (status) {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status filter. Allowed: ${ALLOWED_STATUSES.join(', ')}`
        });
      }
      conditions.push('status = ?');
      params.push(status);
    }

    if (priority) {
      if (!ALLOWED_PRIORITIES.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: `Invalid priority filter. Allowed: ${ALLOWED_PRIORITIES.join(', ')}`
        });
      }
      conditions.push('priority = ?');
      params.push(priority);
    }

    let sql = 'SELECT * FROM tasks';
    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }
    sql += ' ORDER BY id DESC';

    const tasks = getAll(sql, params);
    return res.status(200).json({
      success: true,
      count: tasks.length,
      data: tasks
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/tasks/:id
router.get('/:id', (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Task ID must be a positive integer.' });
    }

    const task = getOne('SELECT * FROM tasks WHERE id = ?', [id]);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    return res.status(200).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
});

// POST /api/tasks
router.post('/', (req, res, next) => {
  try {
    const errors = validateTaskPayload(req.body, false);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: 'Validation failed.', errors });
    }

    const title = req.body.title.trim();
    const description = (req.body.description || '').trim();
    const status = req.body.status || 'pending';
    const priority = req.body.priority || 'medium';

    const newId = runQuery(
      `INSERT INTO tasks (title, description, status, priority) VALUES (?, ?, ?, ?)`,
      [title, description, status, priority]
    );

    const created = getOne('SELECT * FROM tasks WHERE id = ?', [newId]);
    return res.status(201).json({
      success: true,
      message: 'Task created successfully.',
      data: created
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/tasks/:id
router.put('/:id', (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Task ID must be a positive integer.' });
    }

    const existing = getOne('SELECT * FROM tasks WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const errors = validateTaskPayload(req.body, true);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: 'Validation failed.', errors });
    }

    const title = req.body.title !== undefined ? req.body.title.trim() : existing.title;
    const description = req.body.description !== undefined ? req.body.description.trim() : existing.description;
    const status = req.body.status !== undefined ? req.body.status : existing.status;
    const priority = req.body.priority !== undefined ? req.body.priority : existing.priority;

    runQuery(
      `UPDATE tasks
       SET title = ?, description = ?, status = ?, priority = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [title, description, status, priority, id]
    );

    const updated = getOne('SELECT * FROM tasks WHERE id = ?', [id]);
    return res.status(200).json({
      success: true,
      message: 'Task updated successfully.',
      data: updated
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Task ID must be a positive integer.' });
    }

    const existing = getOne('SELECT * FROM tasks WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    runQuery('DELETE FROM tasks WHERE id = ?', [id]);
    return res.status(200).json({
      success: true,
      message: 'Task deleted successfully.',
      deletedId: id
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
