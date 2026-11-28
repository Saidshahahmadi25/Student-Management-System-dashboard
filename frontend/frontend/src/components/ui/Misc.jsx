// components/ui/Misc.jsx
// Small pieces used on many pages.
//   <Progress value={3} max={5} />      thin bar with "3/5"
//   <AddButton onClick={…}>New</AddButton>   dark pill with a lime "+" bubble
//   <PageHeader title="…" description="…" actions={…} />

import { Plus } from 'lucide-react'
import { percent } from '../../utils/format'

export function Progress({ value, max, label }) {
  const pct = percent(value, max)
  return (
    <div className="progress" title={`${pct}%`}>
      <div className="progress-track">
        <div className="progress-bar" style={{ width: `${pct}%` }} />
      </div>
      <span className="progress-label">{label ?? `${value}/${max}`}</span>
    </div>
  )
}

export function AddButton({ children, onClick, small = false }) {
  return (
    <button className={`btn btn-primary btn-add ${small ? 'btn-sm' : ''}`} onClick={onClick}>
      <span className="btn-add-icon">
        <Plus size={small ? 14 : 18} />
      </span>
      {children}
    </button>
  )
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="page-head-actions">{actions}</div>}
    </div>
  )
}

// Score as a coloured percentage: green ≥ 75, amber ≥ 50, red below
export function ScoreText({ value }) {
  if (value == null) return <span className="muted">—</span>
  const color = value >= 75 ? 'var(--success)' : value >= 50 ? 'var(--warning)' : 'var(--danger)'
  return <strong style={{ color }}>{value}%</strong>
}
