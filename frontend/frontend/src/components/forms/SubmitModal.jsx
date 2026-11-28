// components/forms/SubmitModal.jsx
// Student view of one assignment: read the instructions, then submit (or update) an answer.
// Once the teacher has reviewed it, the modal shows the grade and feedback instead.

import { useEffect, useState } from 'react'
import { ExternalLink, Send } from 'lucide-react'
import { submissionsApi } from '../../api/endpoints'
import { getErrorMessage } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import { dueLabel, formatDateTime, isPast, percent } from '../../utils/format'
import Modal from '../ui/Modal'
import StatusChip from '../ui/StatusChip'
import { Alert } from '../ui/States'

export default function SubmitModal({ open, onClose, assignment, submission, onSaved }) {
  const toast = useToast()
  const [content, setContent] = useState('')
  const [fileUrl, setFileUrl] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setContent(submission?.content || '')
    setFileUrl(submission?.fileUrl || '')
    setError('')
  }, [open, submission])

  if (!assignment) return null
  const reviewed = submission?.status === 'reviewed'
  const overdue = isPast(assignment.dueDate)

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!content.trim() && !fileUrl.trim()) return setError('Write an answer or paste a link to your work.')
    if (fileUrl.trim() && !/^https?:\/\//i.test(fileUrl.trim())) return setError('The link must start with http:// or https://')
    setSaving(true)
    setError('')
    try {
      await submissionsApi.submit({ assignment: assignment._id, content, fileUrl: fileUrl.trim() })
      toast.success(submission ? 'Submission updated' : 'Assignment submitted')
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
      title={assignment.title}
      footer={
        reviewed ? (
          <button className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        ) : (
          <>
            <button className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button className="btn btn-primary" form="submit-form" disabled={saving}>
              <Send size={16} />
              {saving ? 'Sending…' : submission ? 'Update submission' : 'Submit'}
            </button>
          </>
        )
      }
    >
      <div className="detail-grid">
        <div>
          <div className="label">Subject</div>
          <div className="value">{assignment.subject}</div>
        </div>
        <div>
          <div className="label">Teacher</div>
          <div className="value">{assignment.createdBy?.name || '—'}</div>
        </div>
        <div>
          <div className="label">Due</div>
          <div className="value" style={{ color: overdue && !submission ? 'var(--danger)' : undefined }}>
            {formatDateTime(assignment.dueDate)}
          </div>
          <div className="small muted">{dueLabel(assignment.dueDate)}</div>
        </div>
        <div>
          <div className="label">Marks</div>
          <div className="value">{assignment.totalMarks}</div>
        </div>
      </div>

      {assignment.description && (
        <div className="field" style={{ marginBottom: 18 }}>
          <span className="field-label">Instructions</span>
          <div className="content-box">{assignment.description}</div>
        </div>
      )}

      {reviewed ? (
        <div className="stack" style={{ gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <span className="big-score">
              {submission.grade}/{assignment.totalMarks}
            </span>
            <StatusChip tone="success" label={`${percent(submission.grade, assignment.totalMarks)}%`} />
            {submission.isLate && <StatusChip status="late" />}
          </div>
          <div className="field">
            <span className="field-label">Teacher feedback</span>
            <div className="content-box">{submission.feedback || <span className="muted">No feedback given.</span>}</div>
          </div>
          <div className="field">
            <span className="field-label">Your answer</span>
            <div className="content-box">{submission.content || <span className="muted">No written answer.</span>}</div>
            {submission.fileUrl && (
              <a href={submission.fileUrl} target="_blank" rel="noopener noreferrer" className="small">
                <ExternalLink size={12} /> {submission.fileUrl}
              </a>
            )}
          </div>
        </div>
      ) : (
        <form id="submit-form" className="stack" style={{ gap: 14 }} onSubmit={onSubmit} noValidate>
          {submission && (
            <Alert type="info">
              You submitted this on {formatDateTime(submission.submittedAt)}. You can still change it until your teacher reviews it.
            </Alert>
          )}
          {overdue && !submission && <Alert>This assignment is past its due date. You can still submit, but it will be marked late.</Alert>}
          {error && <Alert>{error}</Alert>}
          <div className="field">
            <label htmlFor="s-content">Your answer</label>
            <textarea id="s-content" className="textarea" style={{ minHeight: 160 }} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Type your answer here…" autoFocus />
          </div>
          <div className="field">
            <label htmlFor="s-link">Link to your work (optional)</label>
            <input id="s-link" className="input" value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} placeholder="https://drive.google.com/…" />
            <span className="field-hint">Upload your file to Google Drive, OneDrive or GitHub and paste the share link.</span>
          </div>
        </form>
      )}
    </Modal>
  )
}
