// components/forms/ReviewModal.jsx
// Teacher/admin reads a submission and gives a grade + feedback.

import { useEffect, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { submissionsApi } from '../../api/endpoints'
import { getErrorMessage } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import { formatDateTime } from '../../utils/format'
import Modal from '../ui/Modal'
import StatusChip from '../ui/StatusChip'
import { Alert } from '../ui/States'
import { Person } from '../ui/Avatar'

export default function ReviewModal({ open, onClose, submission, onSaved }) {
  const toast = useToast()
  const [grade, setGrade] = useState('')
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open || !submission) return
    setGrade(submission.grade ?? '')
    setFeedback(submission.feedback || '')
    setError('')
  }, [open, submission])

  if (!submission) return null
  const { assignment, student } = submission
  const max = assignment.totalMarks

  const onSubmit = async (e) => {
    e.preventDefault()
    const value = Number(grade)
    if (grade === '' || Number.isNaN(value) || value < 0 || value > max) {
      return setError(`Grade must be between 0 and ${max}.`)
    }
    setSaving(true)
    setError('')
    try {
      await submissionsApi.review(submission._id, { grade: value, feedback })
      toast.success(`Graded ${student.name}: ${value}/${max}`)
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
      title="Review submission"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button className="btn btn-primary" form="review-form" disabled={saving}>
            {saving ? 'Saving…' : submission.status === 'reviewed' ? 'Update grade' : 'Save grade'}
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <Person name={student.name} sub={student.email} src={student.avatar} size={40} />
        <div style={{ display: 'flex', gap: 8 }}>
          {submission.isLate && <StatusChip status="late" />}
          <StatusChip status={submission.status} />
        </div>
      </div>

      <div className="detail-grid">
        <div>
          <div className="label">Assignment</div>
          <div className="value">{assignment.title}</div>
        </div>
        <div>
          <div className="label">Subject</div>
          <div className="value">{assignment.subject}</div>
        </div>
        <div>
          <div className="label">Submitted</div>
          <div className="value">{formatDateTime(submission.submittedAt)}</div>
        </div>
        <div>
          <div className="label">Due</div>
          <div className="value">{formatDateTime(assignment.dueDate)}</div>
        </div>
      </div>

      <div className="field" style={{ marginBottom: 16 }}>
        <span className="field-label">Student&apos;s answer</span>
        <div className="content-box">{submission.content || <span className="muted">No written answer.</span>}</div>
        {submission.fileUrl && (
          <a href={submission.fileUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }}>
            <ExternalLink size={14} /> Open attached link
          </a>
        )}
      </div>

      <form id="review-form" className="form-grid" onSubmit={onSubmit} noValidate>
        {error && (
          <div className="span-2">
            <Alert>{error}</Alert>
          </div>
        )}
        <div className="field">
          <label htmlFor="r-grade">Grade (out of {max})</label>
          <input id="r-grade" type="number" min="0" max={max} className="input" value={grade} onChange={(e) => setGrade(e.target.value)} autoFocus />
        </div>
        <div className="field span-2">
          <label htmlFor="r-feedback">Feedback</label>
          <textarea id="r-feedback" className="textarea" value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="What went well, what to improve…" />
        </div>
      </form>
    </Modal>
  )
}
