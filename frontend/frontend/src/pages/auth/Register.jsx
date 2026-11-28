// pages/auth/Register.jsx
// Public sign-up. The backend always creates a STUDENT account here;
// teachers and admins are added by an admin from User Management.

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UserPlus } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage } from '../../api/client'
import { Alert, Spinner } from '../../components/ui/States'
import AuthLayout from './AuthLayout'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.name || !form.email || !form.password) return setError('Please fill in every field.')
    if (form.password.length < 6) return setError('Password must be at least 6 characters.')
    if (form.password !== form.confirm) return setError('The two passwords do not match.')

    setSubmitting(true)
    try {
      await register({ name: form.name, email: form.email, password: form.password })
      navigate('/student', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <form className="auth-form" onSubmit={onSubmit} noValidate>
        <div>
          <h1>Create a student account</h1>
          <p className="muted" style={{ marginTop: 6 }}>
            Teachers and admins get their accounts from a school administrator.
          </p>
        </div>

        <Alert>{error}</Alert>

        <div className="field">
          <label htmlFor="name">Full name</label>
          <input id="name" name="name" className="input" value={form.name} onChange={onChange} autoComplete="name" autoFocus />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" className="input" value={form.email} onChange={onChange} autoComplete="email" />
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" className="input" value={form.password} onChange={onChange} autoComplete="new-password" />
          </div>
          <div className="field">
            <label htmlFor="confirm">Confirm password</label>
            <input id="confirm" name="confirm" type="password" className="input" value={form.confirm} onChange={onChange} autoComplete="new-password" />
          </div>
        </div>

        <button className="btn btn-primary btn-block" style={{ height: 48 }} disabled={submitting}>
          {submitting ? <Spinner size={18} /> : <UserPlus size={18} />}
          {submitting ? 'Creating account…' : 'Create account'}
        </button>

        <p className="muted" style={{ textAlign: 'center' }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </AuthLayout>
  )
}
