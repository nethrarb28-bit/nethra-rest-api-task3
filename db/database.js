const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const isVercel = Boolean(process.env.VERCEL);
const dbDir = isVercel ? '/tmp' : __dirname;
const dbPath = path.join(dbDir, 'tasks.db');

let db = null;

function persistDb() {
  if (!db) return;
  try {
    const data = db.export();
    fs.writeFileSync(dbPath, Buffer.from(data));
  } catch (err) {
    console.error('Database persist warning:', err.message);
  }
}

function resolveWasmFile(file) {
  const candidates = [
    path.join(__dirname, '..', 'node_modules', 'sql.js', 'dist', file),
    path.join(process.cwd(), 'node_modules', 'sql.js', 'dist', file),
    path.join('/var/task/node_modules/sql.js/dist', file)
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  try {
    return require.resolve(`sql.js/dist/${file}`);
  } catch (_) {
    return candidates[2];
  }
}

async function initDb() {
  if (db) return db;

  const SQL = await initSqlJs({
    locateFile: (file) => resolveWasmFile(file)
  });

  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      priority TEXT NOT NULL DEFAULT 'medium',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const existing = getOne('SELECT COUNT(*) AS count FROM tasks');
  if (!existing || existing.count === 0) {
    runQuery(
      `INSERT INTO tasks (title, description, status, priority) VALUES (?, ?, ?, ?)`,
      ['Design REST API routes', 'Define CRUD endpoints and validation rules', 'completed', 'high']
    );
    runQuery(
      `INSERT INTO tasks (title, description, status, priority) VALUES (?, ?, ?, ?)`,
      ['Connect SQLite database', 'Persist task records with sql.js', 'in_progress', 'high']
    );
    runQuery(
      `INSERT INTO tasks (title, description, status, priority) VALUES (?, ?, ?, ?)`,
      ['Verify API docs & UI', 'Test endpoints in browser and submit Task 3', 'pending', 'medium']
    );
  }

  persistDb();
  return db;
}

function getAll(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function getOne(sql, params = []) {
  const rows = getAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function runQuery(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  stmt.step();
  stmt.free();
  const lastIdRow = getOne('SELECT last_insert_rowid() AS id');
  persistDb();
  return lastIdRow ? lastIdRow.id : null;
}

module.exports = {
  initDb,
  getAll,
  getOne,
  runQuery
};
