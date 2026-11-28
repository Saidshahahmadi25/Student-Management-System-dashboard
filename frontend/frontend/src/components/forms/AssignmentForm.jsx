// components/forms/AssignmentForm.jsx
// Create / edit an assignment (admin and teacher).
// - Teacher: picks from their own students (leave all unticked = every one of them).
// - Admin: can pick the owning teacher first; the student list follows that choice.

import { useEffect, useMemo, useState } from 'react'
import { assignmentsApi, studentsApi, teachersApi } from '../../api/endpoints'
import { getErrorMessage } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { toInputDateTime } from '../../utils/format'
import Modal from '../ui/Modal'
import { Alert, Spinner } from '../ui/States'

const EMPTY = { title: '', subject: '', description: '', dueDate: '', totalMarks: 100, teacher: '', students: [] }

export default function AssignmentForm({ open, onClose, assignment, onSaved }) {
  const { user } = useAuth()
  const toast = useToast()
  const isAdmin = user.role === 'admin'
  const isEdit = Boolean(assignment)

  const [form, setForm] = useState(EMPTY)
  const [teachers, setTeachers] = useState([])
  const [students, setStudents] = useState(null)
  const [subjects, setSubjects] = useState([])
  const [studentSearch, setStudentSearch] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // Fill the form. When editing we load the full assignment to get its student list.
  useEffect(() => {
    if (!open) return
    setError('')
    setStudentSearch('')
    assignmentsApi.subjects().then((r) => setSubjects(r.data)).catch(() => {})
    if (isAdmin) teachersApi.list({ limit: 100, status: 'active' }).then((r) => setTeachers(r.data)).catch(() => {})

    if (!assignment) {
      setForm(EMPTY)
      return
    }
    assignmentsApi
      .get(assignment._id)
      .then(({ data }) =>
        setForm({
          title: data.title,
          subject: data.subject,
          description: data.description,
          dueDate: toInputDateTime(data.dueDate),
          totalMarks: data.totalMarks,
          teacher: data.createdBy?.role === 'teacher' ? data.createdBy._id : '',
          students: data.students.map((s) => s._id),
        }),
      )
      .catch((err) => setError(getErrorMessage(err)))
  }, [open, assignment, isAdmin])

  // Which students can be picked? Depends on the owner teacher.
  const ownerTeacher = isAdmin ? form.teacher : user._id
  const ownerLocked = isEdit // the owner can't change after creation
  useEffect(() => {
    if (!open) return
    setStudents(null)
    const params = { limit: 100, status: 'active' }
    if (isAdmin && ownerTeacher) params.teacher = ownerTeacher
    studentsApi
      .list(params)
      .then((r) => setStudents(r.data))
      .catch(() => setStudents([]))
  }, [open, isAdmin, ownerTeacher])

  const visibleStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase()
    return (students || []).filter((s) => !q || s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q))
  }, [students, studentSearch])

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const toggleStudent = (id) =>
    setForm((f) => ({
      ...f,
      students: f.students.includes(id) ? f.students.filter((s) => s !== id) : [...f.students, id],
    }))

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.title.trim()) return setError('Please give the assignment a title.')
    if (!form.dueDate) return setError('Please choose a due date.')
    if (!(Number(form.totalMarks) >= 1)) return setError('Total marks must be at least 1.')

    const payload = {
      title: form.title,
      subject: form.subject || 'General',
      description: form.description,
      dueDate: new Date(form.dueDate).toISOString(),
      totalMarks: Number(form.totalMarks),
      students: form.students, // empty list = all students of the owner
    }
    if (isAdmin && !isEdit && form.teacher) payload.teacher = form.teacher

    setSaving(true)
    try {
      if (isEdit) await assignmentsApi.update(assignment._id, payload)
      else await assignmentsApi.create(payload)
      toast.success(isEdit ? 'Assignment updated' : 'Assignment created')
      onSaved?.()
      onClose()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={isEdit ? 'Edit assignment' : 'New assignment'}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button className="btn btn-primary" form="assignment-form" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create assignment'}
          </button>
        </>
      }
    >
      <form id="assignment-form" className="form-grid" onSubmit={onSubmit} noValidate>
        {error && (
          <div className="span-2">
            <Alert>{error}</Alert>
          </div>
        )}
        <div className="field span-2">
          <label htmlFor="a-title">Title</label>
          <input id="a-title" className="input" value={form.title} onChange={set('title')} placeholder="e.g. Algebra Worksheet 2" autoFocus />
        </div>
        <div className="field">
          <label htmlFor="a-subject">Subject</label>
          <input id="a-subject" className="input" list="subject-options" value={form.subject} onChange={set('subject')} placeholder="e.g. Mathematics" />
          <datalist id="subject-options">
            {subjects.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        <div className="field">
          <label htmlFor="a-marks">Total marks</label>
          <input id="a-marks" type="number" min="1" className="input" value={form.totalMarks} onChange={set('totalMarks')} />
        </div>
        <div className="field">
          <label htmlFor="a-due">Due date</label>
          <input id="a-due" type="datetime-local" className="input" value={form.dueDate} onChange={set('dueDate')} />
        </div>
        {isAdmin && (
          <div className="field">
            <label htmlFor="a-teacher">Owner teacher</label>
            <select
              id="a-teacher"
              className="select"
              value={form.teacher}
              disabled={ownerLocked}
              onChange={(e) => setForm({ ...form, teacher: e.target.value, students: [] })}
            >
              <option value="">Me (admin) — any student</option>
              {teachers.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="field span-2">
          <label htmlFor="a-desc">Instructions</label>
          <textarea id="a-desc" className="textarea" value={form.description} onChange={set('description')} placeholder="What should students do?" />
        </div>

        <div className="field span-2">
          <span className="field-label">
            Students{' '}
            <span className="muted" style={{ fontWeight: 500 }}>
              — {form.students.length ? `${form.students.length} selected` : 'none ticked = all students listed below'}
            </span>
          </span>
          <input className="input" style={{ height: 38 }} placeholder="Filter students…" value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} />
          <div className="check-list">
            {students === null ? (
              <div className="state" style={{ padding: 20 }}>
                <Spinner />
              </div>
            ) : visibleStudents.length === 0 ? (
              <div className="state" style={{ padding: 20 }}>
                <p>No students found{isAdmin && form.teacher ? ' for this teacher' : ''}.</p>
              </div>
            ) : (
              visibleStudents.map((s) => (
                <label key={s._id} className="check-row">
                  <input type="checkbox" checked={form.students.includes(s._id)} onChange={() => toggleStudent(s._id)} />
                  <span className="strong">{s.name}</span>
                  <span className="muted small truncate">{s.email}</span>
                </label>
              ))
            )}
          </div>
        </div>
      </form>
    </Modal>
  )
}
