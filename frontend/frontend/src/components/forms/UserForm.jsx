// components/forms/UserForm.jsx
// Add / edit a user in a modal (admin only). Used by Users, Students and Teachers pages.
//   fixedRole="student" hides the role picker (e.g. on the Students page).

import { useEffect, useState } from 'react'
import { teachersApi, usersApi } from '../../api/endpoints'
import { getErrorMessage } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import Modal from '../ui/Modal'
import { Alert } from '../ui/States'

const EMPTY = { name: '', email: '', password: '', role: 'student', teacher: '', phone: '', status: 'active' }

export default function UserForm({ open, onClose, user, fixedRole, onSaved }) {
  const toast = useToast()
  const isEdit = Boolean(user)
  const [form, setForm] = useState(EMPTY)
  const [teachers, setTeachers] = useState([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // Fill the form when it opens
  useEffect(() => {
    if (!open) return
    setError('')
    setForm(
      user
        ? {
            name: user.name,
            email: user.email,
            password: '',
            role: user.role,
            teacher: user.teacher?._id || user.teacher || '',
            phone: user.phone || '',
            status: user.status,
          }
        : { ...EMPTY, role: fixedRole || 'student' },
    )
  }, [open, user, fixedRole])

  // Teacher list for the "Teacher" dropdown (students only)
  useEffect(() => {
    if (!open || form.role !== 'student') return
    teachersApi
      .list({ limit: 100 })
      .then((res) => setTeachers(res.data))
      .catch(() => setTeachers([]))
  }, [open, form.role])

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.name.trim() || !form.email.trim()) return setError('Name and email are required.')
    if (!isEdit && form.password.length < 6) return setError('Password must be at least 6 characters.')
    if (isEdit && form.password && form.password.length < 6) return setError('New password must be at least 6 characters.')

    const payload = {
      name: form.name,
      email: form.email,
      role: form.role,
      phone: form.phone,
      status: form.status,
      teacher: form.role === 'student' ? form.teacher || null : null,
    }
    if (form.password) payload.password = form.password

    setSaving(true)
    try {
      if (isEdit) await usersApi.update(user._id, payload)
      else await usersApi.create(payload)
      toast.success(isEdit ? 'Changes saved' : `${form.role[0].toUpperCase() + form.role.slice(1)} added`)
      onSaved?.()
      onClose()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const roleLabel = fixedRole || 'user'

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${user?.name}` : `Add ${roleLabel}`}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button className="btn btn-primary" form="user-form" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : `Add ${roleLabel}`}
          </button>
        </>
      }
    >
      <form id="user-form" onSubmit={onSubmit} className="form-grid" noValidate>
        {error && (
          <div className="span-2">
            <Alert>{error}</Alert>
          </div>
        )}
        <div className="field">
          <label htmlFor="u-name">Full name</label>
          <input id="u-name" className="input" value={form.name} onChange={set('name')} autoFocus />
        </div>
        <div className="field">
          <label htmlFor="u-email">Email</label>
          <input id="u-email" type="email" className="input" value={form.email} onChange={set('email')} />
        </div>
        <div className="field">
          <label htmlFor="u-password">{isEdit ? 'New password' : 'Password'}</label>
          <input id="u-password" type="password" className="input" value={form.password} onChange={set('password')} autoComplete="new-password" placeholder={isEdit ? 'Leave blank to keep current' : 'At least 6 characters'} />
        </div>
        <div className="field">
          <label htmlFor="u-phone">Phone</label>
          <input id="u-phone" className="input" value={form.phone} onChange={set('phone')} placeholder="Optional" />
        </div>
        {!fixedRole && (
          <div className="field">
            <label htmlFor="u-role">Role</label>
            <select id="u-role" className="select" value={form.role} onChange={set('role')}>
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        )}
        <div className="field">
          <label htmlFor="u-status">Status</label>
          <select id="u-status" className="select" value={form.status} onChange={set('status')}>
            <option value="active">Active</option>
            <option value="inactive">Inactive (can&apos;t log in)</option>
          </select>
        </div>
        {form.role === 'student' && (
          <div className="field span-2">
            <label htmlFor="u-teacher">Teacher</label>
            <select id="u-teacher" className="select" value={form.teacher} onChange={set('teacher')}>
              <option value="">No teacher yet</option>
              {teachers.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name} ({t.email})
                </option>
              ))}
            </select>
            <span className="field-hint">The teacher sees this student under &ldquo;My Students&rdquo; and can give them work.</span>
          </div>
        )}
      </form>
    </Modal>
  )
}
