// components/forms/VisitorForm.jsx
// Add / edit a visitor in a modal.
// - Adding: check-in time starts as "now"; change it if you are entering someone who arrived earlier.
// - Editing: you can also fix the check-out time, or clear it to mark them as still inside.

import { useEffect, useState } from 'react'
import { usersApi, visitorsApi } from '../../api/endpoints'
import { getErrorMessage } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import { PURPOSES } from '../../config/visitors'
import { toInputDateTime } from '../../utils/format'
import Modal from '../ui/Modal'
import { Alert } from '../ui/States'

const OTHER = '__other' // host dropdown value for "someone not in the list"

const EMPTY = {
  name: '',
  phone: '',
  idNumber: '',
  purpose: 'parent-meeting',
  host: '',
  hostName: '',
  visitorsCount: 1,
  checkIn: '',
  checkOut: '',
  notes: '',
}

export default function VisitorForm({ open, onClose, visitor, onSaved }) {
  const toast = useToast()
  const isEdit = Boolean(visitor)
  const [form, setForm] = useState(EMPTY)
  const [staff, setStaff] = useState([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // Fill the form when it opens
  useEffect(() => {
    if (!open) return
    setError('')
    setForm(
      visitor
        ? {
            name: visitor.name,
            phone: visitor.phone,
            idNumber: visitor.idNumber || '',
            purpose: visitor.purpose,
            host: visitor.host?._id || (visitor.hostName ? OTHER : ''),
            hostName: visitor.host ? '' : visitor.hostName || '',
            visitorsCount: visitor.visitorsCount,
            checkIn: toInputDateTime(visitor.checkIn),
            checkOut: toInputDateTime(visitor.checkOut),
            notes: visitor.notes || '',
          }
        : { ...EMPTY, checkIn: toInputDateTime(new Date()) },
    )
  }, [open, visitor])

  // Teachers and admins for the "Person to meet" dropdown
  useEffect(() => {
    if (!open) return
    usersApi
      .list({ status: 'active', limit: 100 })
      .then((res) => setStaff(res.data.filter((u) => u.role !== 'student')))
      .catch(() => setStaff([]))
  }, [open])

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.name.trim() || !form.phone.trim()) return setError('Name and phone number are required.')
    const count = Number(form.visitorsCount)
    if (!Number.isInteger(count) || count < 1 || count > 50) return setError('Number of people must be between 1 and 50.')
    if (!form.checkIn) return setError('Check-in time is required.')
    if (form.checkOut && new Date(form.checkOut) < new Date(form.checkIn)) {
      return setError("Check-out time can't be before check-in time.")
    }

    const payload = {
      name: form.name,
      phone: form.phone,
      idNumber: form.idNumber,
      purpose: form.purpose,
      host: form.host && form.host !== OTHER ? form.host : null,
      hostName: form.host === OTHER ? form.hostName : '',
      visitorsCount: count,
      checkIn: new Date(form.checkIn).toISOString(), // datetime-local is local time -> send as ISO
      notes: form.notes,
    }
    if (isEdit) payload.checkOut = form.checkOut ? new Date(form.checkOut).toISOString() : null

    setSaving(true)
    try {
      if (isEdit) await visitorsApi.update(visitor._id, payload)
      else await visitorsApi.create(payload)
      toast.success(isEdit ? 'Changes saved' : `${form.name} checked in`)
      onSaved?.()
      onClose()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const teachers = staff.filter((u) => u.role === 'teacher')
  const admins = staff.filter((u) => u.role === 'admin')

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${visitor?.name}` : 'Add visitor'}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button className="btn btn-primary" form="visitor-form" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Check in'}
          </button>
        </>
      }
    >
      <form id="visitor-form" onSubmit={onSubmit} className="form-grid" noValidate>
        {error && (
          <div className="span-2">
            <Alert>{error}</Alert>
          </div>
        )}
        <div className="field">
          <label htmlFor="v-name">Visitor name</label>
          <input id="v-name" className="input" value={form.name} onChange={set('name')} autoFocus />
        </div>
        <div className="field">
          <label htmlFor="v-phone">Phone</label>
          <input id="v-phone" className="input" value={form.phone} onChange={set('phone')} inputMode="tel" />
        </div>
        <div className="field">
          <label htmlFor="v-purpose">Purpose</label>
          <select id="v-purpose" className="select" value={form.purpose} onChange={set('purpose')}>
            {PURPOSES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="v-count">Number of people</label>
          <input id="v-count" type="number" min="1" max="50" className="input" value={form.visitorsCount} onChange={set('visitorsCount')} />
        </div>
        <div className="field">
          <label htmlFor="v-host">Person to meet</label>
          <select id="v-host" className="select" value={form.host} onChange={set('host')}>
            <option value="">Not specified</option>
            {teachers.length > 0 && (
              <optgroup label="Teachers">
                {teachers.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name}
                  </option>
                ))}
              </optgroup>
            )}
            {admins.length > 0 && (
              <optgroup label="Admins">
                {admins.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name}
                  </option>
                ))}
              </optgroup>
            )}
            <option value={OTHER}>Someone else (type it)</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="v-id">ID card number</label>
          <input id="v-id" className="input" value={form.idNumber} onChange={set('idNumber')} placeholder="Optional" />
        </div>
        {form.host === OTHER && (
          <div className="field span-2">
            <label htmlFor="v-hostname">Who / which office</label>
            <input id="v-hostname" className="input" value={form.hostName} onChange={set('hostName')} placeholder="e.g. Accounts office" />
          </div>
        )}
        <div className="field">
          <label htmlFor="v-in">Check-in time</label>
          <input id="v-in" type="datetime-local" className="input" value={form.checkIn} onChange={set('checkIn')} max={toInputDateTime(new Date())} />
          {!isEdit && <span className="field-hint">Set to now. Change it if they arrived earlier.</span>}
        </div>
        {isEdit ? (
          <div className="field">
            <label htmlFor="v-out">Check-out time</label>
            <input id="v-out" type="datetime-local" className="input" value={form.checkOut} onChange={set('checkOut')} />
            <span className="field-hint">Leave empty if they are still inside.</span>
          </div>
        ) : (
          <div />
        )}
        <div className="field span-2">
          <label htmlFor="v-notes">Notes</label>
          <textarea id="v-notes" className="textarea" rows={2} value={form.notes} onChange={set('notes')} placeholder="Optional" />
        </div>
      </form>
    </Modal>
  )
}
