// components/ui/StatusChip.jsx
// Coloured pill for a status. Pass a known status, or a custom label + tone.
//   <StatusChip status="reviewed" />    <StatusChip tone="danger" label="Overdue" />

const PRESETS = {
  pending: { label: 'Pending', tone: 'warning' },
  reviewed: { label: 'Reviewed', tone: 'success' },
  submitted: { label: 'Submitted', tone: 'info' },
  overdue: { label: 'Overdue', tone: 'danger' },
  late: { label: 'Late', tone: 'danger' },
  'not-submitted': { label: 'Not submitted', tone: 'neutral' },
  active: { label: 'Active', tone: 'success' },
  inactive: { label: 'Inactive', tone: 'neutral' },
  upcoming: { label: 'Upcoming', tone: 'info' },
  closed: { label: 'Closed', tone: 'neutral' },
  admin: { label: 'Admin', tone: 'danger' },
  teacher: { label: 'Teacher', tone: 'info' },
  student: { label: 'Student', tone: 'success' },
  inside: { label: 'Inside', tone: 'warning' },
  'checked-out': { label: 'Checked out', tone: 'success' },
}

export default function StatusChip({ status, label, tone, dot = true }) {
  const preset = PRESETS[status] || {}
  return (
    <span className={`status status-${tone || preset.tone || 'neutral'} ${dot ? 'status-dot' : ''}`}>
      {label || preset.label || status}
    </span>
  )
}
