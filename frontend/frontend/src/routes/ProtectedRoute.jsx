// routes/ProtectedRoute.jsx
// Guards for the router:
//   <ProtectedRoute roles={['admin']}> -> must be logged in AND have one of these roles
//   <GuestRoute>                        -> only for logged-out users (login/register)
//   <HomeRedirect />                    -> sends "/" to the right dashboard
//
// This only controls what the browser shows. The backend checks the role again
// on every API call, so hiding a page is never the only protection.

import { Link, Navigate, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { PageLoader } from '../components/ui/States'

export const homePathFor = (role) => `/${role}`

export function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <PageLoader full />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="state" style={{ minHeight: '100vh' }}>
        <span className="state-icon" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
          <ShieldAlert size={24} />
        </span>
        <h2>Access denied</h2>
        <p>Your account ({user.role}) can&apos;t open this page.</p>
        <Link className="btn btn-primary" to={homePathFor(user.role)}>
          Go to my dashboard
        </Link>
      </div>
    )
  }

  return children
}

export function GuestRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <PageLoader full />
  if (user) return <Navigate to={homePathFor(user.role)} replace />
  return children
}

export function HomeRedirect() {
  const { user, loading } = useAuth()
  if (loading) return <PageLoader full />
  return <Navigate to={user ? homePathFor(user.role) : '/login'} replace />
}
