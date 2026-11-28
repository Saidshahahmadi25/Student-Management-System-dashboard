// pages/shared/ProfilePage.jsx
// Every role: see your account, edit name/phone/photo link, change your password.
// Email, role and status can only be changed by an admin.

import { useState } from 'react'
import { KeyRound, Save } from 'lucide-react'
import { authApi } from '../../api/endpoints'
import { getErrorMessage } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { formatDate, timeAgo } from '../../utils/format'
import Avatar from '../../components/ui/Avatar'
import StatusChip from '../../components/ui/StatusChip'
import { PageHeader } from '../../components/ui/Misc'
import { Alert } from '../../components/ui/States'

function ProfileForm() {
  const { user, setUser } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '', avatar: user.avatar || '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return setError('Name cannot be empty.')
    if (form.avatar && !/^https?:\/\//i.test(form.avatar)) return setError('Photo link must start with http:// or https://')
    setSaving(true)
    setError('')
    try {
      const res = await authApi.updateMe(form)
      setUser(res.user)
      toast.success('Profile updated')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="card" onSubmit={onSubmit} noValidate>
      <div className="card-header">
        <span className="card-label">Personal information</span>
      </div>
      <div className="card-body form-grid">
        {error && (
          <div className="span-2">
            <Alert>{error}</Alert>
          </div>
        )}
        <div className="field">
          <label htmlFor="p-name">Full name</label>
          <input id="p-name" className="input" value={form.name} onChange={set('name')} />
        </div>
        <div className="field">
          <label htmlFor="p-phone">Phone</label>
          <input id="p-phone" className="input" value={form.phone} onChange={set('phone')} placeholder="Optional" />
        </div>
        <div className="field span-2">
          <label htmlFor="p-email">Email</label>
          <input id="p-email" className="input" value={user.email} disabled />
          <span className="field-hint">Ask an administrator to change your email.</span>
        </div>
        <div className="field span-2">
          <label htmlFor="p-avatar">Photo link</label>
          <input id="p-avatar" className="input" value={form.avatar} onChange={set('avatar')} placeholder="https://… (leave empty to show your initials)" />
        </div>
        <div className="span-2" style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn btn-primary" disabled={saving}>
            <Save size={16} /> {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </form>
  )
}

export function PasswordForm() {
  const toast = useToast()
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.currentPassword || !form.newPassword) return setError('Fill in your current and new password.')
    if (form.newPassword.length < 6) return setError('New password must be at least 6 characters.')
    if (form.newPassword !== form.confirm) return setError('The new passwords do not match.')
    setSaving(true)
    try {
      await authApi.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword })
      toast.success('Password changed')
      setForm({ currentPassword: '', newPassword: '', confirm: '' })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="card" onSubmit={onSubmit} noValidate>
      <div className="card-header">
        <span className="card-label">Change password</span>
      </div>
      <div className="card-body form-grid">
        {error && (
          <div className="span-2">
            <Alert>{error}</Alert>
          </div>
        )}
        <div className="field span-2">
          <label htmlFor="pw-current">Current password</label>
          <input id="pw-current" type="password" className="input" value={form.currentPassword} onChange={set('currentPassword')} autoComplete="current-password" />
        </div>
        <div className="field">
          <label htmlFor="pw-new">New password</label>
          <input id="pw-new" type="password" className="input" value={form.newPassword} onChange={set('newPassword')} autoComplete="new-password" />
        </div>
        <div className="field">
          <label htmlFor="pw-confirm">Confirm new password</label>
          <input id="pw-confirm" type="password" className="input" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
        </div>
        <div className="span-2" style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" disabled={saving}>
            <KeyRound size={16} /> {saving ? 'Updating…' : 'Update password'}
          </button>
        </div>
      </div>
    </form>
  )
}

export default function ProfilePage() {
  const { user } = useAuth()

  return (
    <div className="stack">
      <PageHeader title="My Profile" description="Your account details and password." />

      <div className="grid-1-2">
        <div className="card" style={{ alignSelf: 'start' }}>
          <div className="profile-banner" />
          <div className="profile-card" style={{ marginTop: -60 }}>
            <span style={{ borderRadius: '50%', boxShadow: '0 0 0 4px var(--surface)' }}>
              <Avatar name={user.name} src={user.avatar} size={88} />
            </span>
            <h2>{user.name}</h2>
            <span className="muted">{user.email}</span>
            <StatusChip status={user.role} dot={false} />
          </div>
          <ul className="list profile-meta">
            {user.role === 'student' && (
              <li className="list-row">
                <span className="list-row-main muted">Teacher</span>
                <strong>{user.teacher?.name || 'Not assigned'}</strong>
              </li>
            )}
            <li className="list-row">
              <span className="list-row-main muted">Phone</span>
              <strong>{user.phone || '—'}</strong>
            </li>
            <li className="list-row">
              <span className="list-row-main muted">Member since</span>
              <strong>{formatDate(user.createdAt)}</strong>
            </li>
            <li className="list-row">
              <span className="list-row-main muted">Last login</span>
              <strong>{user.lastLogin ? timeAgo(user.lastLogin) : '—'}</strong>
            </li>
          </ul>
        </div>

        <div className="stack">
          <ProfileForm />
          <PasswordForm />
        </div>
      </div>
    </div>
  )
}
