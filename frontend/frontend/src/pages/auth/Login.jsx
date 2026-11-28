// pages/auth/Login.jsx
// After a successful login the user is sent to their own dashboard
// (or back to the page they originally tried to open, if their role allows it).

import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage } from '../../api/client'
import { Alert, Spinner } from '../../components/ui/States'
import { homePathFor } from '../../routes/ProtectedRoute'
import AuthLayout from './AuthLayout'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.email || !form.password) {
      setError('Please enter your email and password.')
      return
    }

    setSubmitting(true)
    try {
      const user = await login(form.email, form.password)
      const home = homePathFor(user.role)
      const from = location.state?.from
      // Only go back to the old page if it belongs to this user's area
      navigate(from && from.startsWith(home) ? from : home, { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <form className="auth-form" onSubmit={onSubmit} noValidate>
        <div>
          <h1>Welcome back</h1>
          <p className="muted" style={{ marginTop: 6 }}>
            Sign in to your account. You&apos;ll land on the dashboard for your role.
          </p>
        </div>

        <Alert>{error}</Alert>

        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" className="input" autoComplete="email" value={form.email} onChange={onChange} placeholder="you@school.com" autoFocus />
        </div>

        <div className="field">
          <label htmlFor="password">Password</label>
          <div className="password-field">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              className="input"
              autoComplete="current-password"
              value={form.password}
              onChange={onChange}
              placeholder="Your password"
            />
            <button type="button" onClick={() => setShowPassword((s) => !s)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <button className="btn btn-primary btn-block" style={{ height: 48 }} disabled={submitting}>
          {submitting ? <Spinner size={18} /> : <LogIn size={18} />}
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>

        <p className="muted" style={{ textAlign: 'center' }}>
          New student? <Link to="/register">Create an account</Link>
        </p>

        {import.meta.env.DEV && (
          <div className="alert alert-info">
            <span>
              Development mode: test accounts for every role are listed at the top of{' '}
              <code>backend/seed/seedUsers.js</code> (run <code>npm run seed:demo</code>).
            </span>
          </div>
        )}
      </form>
    </AuthLayout>
  )
}
