# ClientFlow — Task, Calendar & Team Management Platform

[![CI](https://github.com/Atharva-Bankar/ClientFlow/actions/workflows/ci.yml/badge.svg)](https://github.com/Atharva-Bankar/ClientFlow/actions/workflows/ci.yml)

**ClientFlow** is a full-stack task, calendar, and team management web application built with **React**, **Vite**, **Tailwind CSS**, **Node.js**, **Express 5**, and **MongoDB (Mongoose 8)**. It consolidates role-based dashboards (`admin`, `manager`, `employee`), task CRUD with comments, team management, user role administration, and a 14-day calendar planner with a built-in Focus Mode timer.

---

## Screenshots

| Admin Dashboard | Calendar & Focus Planner |
|---|---|
| ![Admin Dashboard](docs/admin-dashboard.png) | ![Calendar & Focus Planner](docs/planner-focus.png) |

| Tasks & Comments | Team Management |
|---|---|
| ![Tasks & Comments](docs/tasks-comments.png) | ![Team Management](docs/teams.png) |

---

## Key Features

- **Real JWT Authentication & RBAC**:
  - Public registration always assigns `role: 'employee'` (role escalation via request body is blocked on the backend).
  - Passwords hashed with `bcrypt`; password changes verified via `PUT /api/auth/change-password`.
  - No plaintext browser password storage or fallback guest logins.
- **Role-Based Dashboards (Live MongoDB Data)**:
  - **Admin Dashboard**: Organization task KPIs, status/priority distribution bars, employee completion leaderboard.
  - **Manager Dashboard**: Team task analytics and completion metrics.
  - **Employee Dashboard**: Personal task breakdown by status and overdue count.
- **Task Management & Comments**:
  - Create, filter (status, priority, search), edit, update status inline, and delete tasks.
  - Employees only see tasks assigned to or created by them and can manage personal tasks; managers/admins assign tasks and teams.
  - Authenticated comment thread per task (`GET`/`POST /api/tasks/:taskId/comments`, `DELETE /api/tasks/comments/:id`).
- **Calendar & Focus Planner (`/planner`)**:
  - 14-day interactive date strip synced directly with MongoDB task deadlines.
  - Quick task creation per date and a 25-minute Focus Mode timer.
- **Team & User Management**:
  - Create/delete teams and add/remove members (Admin/Manager).
  - Inline role management and self-delete protection (Admin).

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 5, React Router 7, Tailwind CSS 3, Axios |
| **Backend** | Node.js (v18+), Express 5, Mongoose 8, JWT, bcrypt, CORS |
| **Database** | MongoDB (Atlas or local MongoDB) |
| **Testing** | Node.js native test runner (`node:test`) with `TEST_MONGO_URI` or `mongodb-memory-server-core` |

---

## Project Structure

```text
ClientFlow/
├── backend/
│   ├── config/db.js          # Validates MONGO_URI & 32+ char JWT_SECRET
│   ├── controllers/          # auth, task, comment, team, user, dashboard, notification
│   ├── middleware/           # JWT protect & authorizeRole middleware
│   ├── models/               # User, Team, Task, Comment, Notification
│   ├── routes/               # Express 5 REST routes
│   ├── tests/api.test.js     # Automated API integration tests
│   ├── utils/jwt.js
│   ├── .env.example          # Safe placeholder template
│   ├── seed.js               # Safe, non-destructive fictional demo seed
│   └── server.js             # Express app (exports app for testing)
├── frontend/
│   ├── src/
│   │   ├── components/       # Responsive role-aware Navbar
│   │   ├── context/          # AuthContext (Axios + real /api/auth/*)
│   │   ├── pages/            # Login, Register, Dashboards, Planner, Tasks, Teams, Users, Profile
│   │   ├── services/api.js   # Axios instance configured via VITE_API_URL
│   │   ├── App.jsx           # Protected routing
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example          # Safe placeholder template
│   ├── index.html
│   └── vite.config.js        # Dev proxy /api -> http://localhost:5000
├── .gitignore
└── package.json              # Root scripts (dev, build, start, install-all)
```

---

## Setup & Running Locally

### 1. Install Dependencies
```bash
npm run install-all
```

### 2. Configure Environment Variables
Copy the safe templates (never commit real `.env` files):
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
Set `MONGO_URI`, a random 32+ character `JWT_SECRET`, `CLIENT_URL` (`http://localhost:5173`), and `VITE_API_URL` (`http://localhost:5000/api`).

### 3. Optional: Insert Fictional Demo Data (Non-Destructive)
`seed.js` never deletes or drops existing collections and requires explicit confirmation:

**Windows PowerShell:**
```powershell
cd backend
$env:SEED_DEMO="true"
$env:DEMO_PASSWORD="YourTempDemoPassword123!"
npm run seed
```

**macOS / Linux:**
```bash
cd backend
SEED_DEMO=true DEMO_PASSWORD="YourTempDemoPassword123!" npm run seed
```

Creates fictional accounts (using your `DEMO_PASSWORD`):
- Admin: `admin@clientflow.test`
- Manager: `manager@clientflow.test`
- Employee: `employee@clientflow.test`

### 4. Start Frontend & Backend
From the project root:
```bash
npm run dev
```
Or separately:
- Backend: `cd backend && npm run dev` (`http://localhost:5000`)
- Frontend: `cd frontend && npm run dev` (`http://localhost:5173`)

---

## Build & Testing

```bash
# Production frontend build
npm run build

# Backend integration tests (uses TEST_MONGO_URI or mongodb-memory-server-core)
cd backend
TEST_MONGO_URI="mongodb://127.0.0.1:27017" npm test
```

Verified test scenarios:
- Public registration forces `role: 'employee'`; duplicate email & wrong-password checks; `PUT /api/auth/change-password`.
- Task auth & role scoping (employees cannot view other users' tasks via `?assignee=`), self-assigned personal tasks, comment auth/deletion, Mongoose 8 `.deleteOne()`.
- Manager & employee dashboard MongoDB aggregations.
- Team membership add/remove, admin-only user endpoints, self-delete guard.

---

- **In-App Notifications**:
  - Automatic MongoDB notifications created when a task is assigned or commented on.
  - Responsive Navbar bell dropdown with unread badge, mark-as-read, and mark-all-read support.
- **Disposable Local Demo (`backend/local.cjs`)**:
  - Serves the built SPA and API against an in-memory MongoDB database without touching `.env` or live databases (when `mongodb-memory-server-core` is available).

## Known Limitations

- The legacy Prisma/PostgreSQL scaffold and duplicate `.tsx` frontend files were archived locally and excluded via `.gitignore` in favor of the unified MongoDB + React/Vite `.jsx` stack.
- Notifications refresh on navigation and dropdown interaction over REST (no WebSocket push yet).

---

## Deployment Overview

- **Frontend (`frontend/`):** Deploy to Vercel or Netlify with `VITE_API_URL=https://<your-api-domain>/api`.
- **Backend (`backend/`):** Deploy to Render or Railway with `MONGO_URI`, `DB_NAME`, `JWT_SECRET`, `CLIENT_URL=https://<your-frontend-domain>`, and `NODE_ENV=production`.

---

## Portfolio Summary

Built by **Atharva Bankar** (MCA, PIBM) — [GitHub](https://github.com/Atharva-Bankar)
