# Campusly — Student Management System

Express + MongoDB backend with JWT login and role checks, and a React (Vite) dashboard
with separate areas for **admins**, **teachers** and **students**.

## Run it

1. **MongoDB** must be running. If you installed it as a Windows service, open PowerShell
   *as administrator* once and run `Start-Service MongoDB`.
2. **Backend** (port 5000):
   ```
   cd backend
   npm install
   npm run seed:demo   # test accounts + demo assignments/submissions (local only)
   npm run dev
   ```
   Settings live in `backend/.env` (copy `.env.example` if it's missing).
3. **Frontend** (port 5173):
   ```
   cd frontend/frontend
   npm install
   npm run dev
   ```
   Open http://localhost:5173. Test logins are listed at the top of `backend/seed/seedUsers.js`.

`npm run seed` creates the accounts only. `npm run seed:demo` also replaces the demo teachers'
assignments and submissions with fresh sample data so the charts have something to show.

## Backend (`backend/`)

| File | Purpose |
|---|---|
| `app.js` | Starts the server, connects MongoDB, mounts every route |
| `config/db.js` | MongoDB connection |
| `models/User.js` | All accounts. `role` = admin / teacher / student; students link to a `teacher` |
| `models/Assignment.js` | Work set by a teacher (`createdBy`) for a list of `students` |
| `models/Submission.js` | One student's answer to one assignment, plus grade and feedback |
| `middleware/authMiddleware.js` | `protect` (valid JWT) and `authorize(...roles)` |
| `middleware/errorMiddleware.js` | Every error becomes `{ success: false, message }` |
| `controllers/*` | The logic for each resource; each one limits data to what the role may see |
| `routes/*` | URL → controller, with the role checks |
| `utils/query.js` | Search, pagination and id helpers shared by the list endpoints |
| `seed/seedUsers.js` | Test accounts and optional demo data |

### API

| Endpoint | Who |
|---|---|
| `POST /api/auth/register`, `POST /api/auth/login` | Public (register always creates a student) |
| `GET/PUT /api/auth/me`, `PUT /api/auth/password` | Logged in |
| `GET/POST /api/users`, `GET/PUT/DELETE /api/users/:id` | Admin |
| `GET /api/teachers` | Admin |
| `GET /api/students` | Admin (all), teacher (own students) |
| `GET/POST /api/assignments`, `GET/PUT/DELETE /api/assignments/:id`, `GET /api/assignments/subjects` | Read: everyone, scoped by role. Write: admin, owner teacher |
| `POST /api/submissions`, `GET /api/submissions/me` | Student |
| `GET /api/submissions`, `PUT /api/submissions/:id/review` | Admin, owner teacher |
| `GET /api/submissions/:id` | Owner student, owner teacher, admin |
| `GET /api/dashboard/stats`, `/trends?range=7\|30\|90`, `/activity` | Everyone, numbers scoped by role |
| `GET /api/reports` | Admin (all or `?teacher=`), teacher (own) |

List endpoints accept `?search=&page=&limit=` plus filters and return
`{ data, pagination: { page, limit, total, pages } }`.

## Frontend (`frontend/frontend/src/`)

| Folder / file | Purpose |
|---|---|
| `main.jsx` | Starts React with the router, theme, toast and auth providers |
| `App.jsx` | Every page and which role may open it (`/admin/*`, `/teacher/*`, `/student/*`) |
| `api/client.js` | Axios instance: adds the token, logs out on 401, turns errors into messages |
| `api/endpoints.js` | Every backend call, grouped by resource |
| `context/` | `AuthContext` (logged-in user), `ThemeContext` (light/dark), `ToastContext` (pop-up messages) |
| `hooks/useFetch.js` | Loads data and tracks loading / error / reload |
| `hooks/useTableQuery.js` | Keeps a table's search, filters and page in the URL |
| `config/navigation.js` | Sidebar menu for each role |
| `routes/ProtectedRoute.jsx` | Login and role guards, plus the redirect from `/` to the right dashboard |
| `layouts/DashboardLayout.jsx` | Sidebar + top bar + page; loads the sidebar badge counts |
| `components/ui/` | Reusable pieces: StatCard, DataTable, Pagination, Filters, Modal, Dropdown, StatusChip, Avatar, loading/empty/error states |
| `components/charts/` | TrendChart (area), DonutChart, BarChartCard (Recharts) |
| `components/forms/` | UserForm, AssignmentForm, ReviewModal, SubmitModal |
| `pages/` | `auth/`, `admin/`, `teacher/`, `student/`, and `shared/` pages used by more than one role |
| `styles/tokens.css` | All colours, radii and shadows, for light and dark themes |

The role checks in the browser are only for convenience. The backend checks the role again
on every request.
