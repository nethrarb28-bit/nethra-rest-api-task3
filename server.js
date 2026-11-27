const path = require('path');
const express = require('express');
const { initDb } = require('./db/database');
const tasksRouter = require('./routes/tasks');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Ensure database is ready before handling requests
app.use(async (req, res, next) => {
  try {
    await initDb();
    next();
  } catch (err) {
    next(err);
  }
});

// Serve visual dashboard UI at root /
app.use(express.static(path.join(__dirname, 'public')));

// API info & documentation endpoints
app.get('/api', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'Nethra R — Task Management REST API',
    internship: 'YR NOVATECH — Task 3: REST API & Backend Development',
    documentation: '/api-docs',
    endpoints: {
      listTasks: 'GET /api/tasks',
      getTask: 'GET /api/tasks/:id',
      createTask: 'POST /api/tasks',
      updateTask: 'PUT /api/tasks/:id',
      deleteTask: 'DELETE /api/tasks/:id'
    }
  });
});

app.get('/api-docs', (req, res) => {
  res.status(200).json({
    title: 'Task Management REST API Documentation',
    version: '1.0.0',
    database: 'SQLite (sql.js)',
    model: {
      id: 'integer (auto-increment)',
      title: 'string (required)',
      description: 'string (optional)',
      status: 'pending | in_progress | completed',
      priority: 'low | medium | high',
      created_at: 'timestamp',
      updated_at: 'timestamp'
    },
    routes: [
      { method: 'GET', path: '/api/tasks', description: 'List all tasks (optional ?status= & ?priority=)' },
      { method: 'GET', path: '/api/tasks/:id', description: 'Fetch single task by ID' },
      { method: 'POST', path: '/api/tasks', description: 'Create a new task' },
      { method: 'PUT', path: '/api/tasks/:id', description: 'Update an existing task' },
      { method: 'DELETE', path: '/api/tasks/:id', description: 'Delete a task by ID' }
    ]
  });
});

app.use('/api/tasks', tasksRouter);

// 404 handler for unknown API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ success: false, message: 'API endpoint not found.' });
});

// Centralized error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    status: err.status || 500,
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

if (require.main === module) {
  initDb()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}

module.exports = app;
