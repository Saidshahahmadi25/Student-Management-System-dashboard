// App.jsx
// Every page of the app and who may open it.
// Each role has its own URL area: /admin/*, /teacher/*, /student/*.
// Shared pages (Students, Assignments, Submissions, Reports, Profile) are reused
// by more than one role; they change what they show based on the user's role.

import { Navigate, Route, Routes } from 'react-router-dom'
import { GuestRoute, HomeRedirect, ProtectedRoute } from './routes/ProtectedRoute'
import DashboardLayout from './layouts/DashboardLayout'

import Login from './pages/auth/Login'
import Register from './pages/auth/Register'

import AdminOverview from './pages/admin/AdminOverview'
import TeachersPage from './pages/admin/TeachersPage'
import UsersPage from './pages/admin/UsersPage'
import SettingsPage from './pages/admin/SettingsPage'
import VisitorsPage from './pages/admin/VisitorsPage'

import TeacherOverview from './pages/teacher/TeacherOverview'

import StudentOverview from './pages/student/StudentOverview'
import AvailableAssignments from './pages/student/AvailableAssignments'
import MySubmissions from './pages/student/MySubmissions'
import MyResults from './pages/student/MyResults'

import StudentsPage from './pages/shared/StudentsPage'
import AssignmentsPage from './pages/shared/AssignmentsPage'
import SubmissionsPage from './pages/shared/SubmissionsPage'
import ReportsPage from './pages/shared/ReportsPage'
import ProfilePage from './pages/shared/ProfilePage'
import NotFound from './pages/shared/NotFound'

// Wraps a role's pages in the login check + the dashboard frame
const area = (role) => (
  <ProtectedRoute roles={[role]}>
    <DashboardLayout />
  </ProtectedRoute>
)

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
      <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />

      <Route path="/admin" element={area('admin')}>
        <Route index element={<AdminOverview />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="teachers" element={<TeachersPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="assignments" element={<AssignmentsPage />} />
        <Route path="submissions" element={<SubmissionsPage />} />
        <Route path="visitors" element={<VisitorsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="/teacher" element={area('teacher')}>
        <Route index element={<TeacherOverview />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="assignments" element={<AssignmentsPage />} />
        <Route path="submissions" element={<SubmissionsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route path="/student" element={area('student')}>
        <Route index element={<StudentOverview />} />
        <Route path="assignments" element={<AvailableAssignments />} />
        <Route path="submissions" element={<MySubmissions />} />
        <Route path="results" element={<MyResults />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route path="/dashboard" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
