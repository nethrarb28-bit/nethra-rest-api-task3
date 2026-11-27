# Task Management REST API (YR NOVATECH — Task 3)

A complete RESTful Task Management API built with **Node.js**, **Express**, and **SQLite (`sql.js`)**, featuring input validation, JSON error handling, interactive API documentation (`/api-docs`), and a browser UI dashboard at `/`.

## Data Model (`tasks`)
- `id`: Integer (Primary Key, Auto Increment)
- `title`: String (Required)
- `description`: String (Optional)
- `status`: String (`pending` | `in_progress` | `completed`, default `pending`)
- `priority`: String (`low` | `medium` | `high`, default `medium`)
- `created_at`: Timestamp
- `updated_at`: Timestamp

## CRUD Endpoints
- `GET /api/tasks` — List all tasks (supports optional `?status=` and `?priority=`)
- `GET /api/tasks/:id` — Get a single task by ID
- `POST /api/tasks` — Create a new task
- `PUT /api/tasks/:id` — Update an existing task
- `DELETE /api/tasks/:id` — Delete a task by ID
- `GET /api` — API metadata & route summary
- `GET /api-docs` — JSON API documentation
