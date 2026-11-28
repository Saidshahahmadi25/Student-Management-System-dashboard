// components/dashboard/ActivityFeed.jsx
// "Recent activity" list from GET /api/dashboard/activity.

import { ClipboardList, FileCheck, Star, UserPlus } from 'lucide-react'
import { EmptyState, ErrorState } from '../ui/States'
import { timeAgo } from '../../utils/format'

const TYPES = {
  submission: { icon: FileCheck, bg: 'var(--info-soft)', color: 'var(--info)' },
  review: { icon: Star, bg: 'var(--success-soft)', color: 'var(--success)' },
  assignment: { icon: ClipboardList, bg: 'var(--warning-soft)', color: 'var(--warning)' },
  user: { icon: UserPlus, bg: 'var(--neutral-soft)', color: 'var(--text-2)' },
}

export function ActivityList({ items, loading, error, onRetry, compact = false }) {
  if (error && !items) return <ErrorState message={error} onRetry={onRetry} />
  if (loading && !items) {
    return (
      <ul className="activity">
        {[0, 1, 2, 3].map((i) => (
          <li key={i} className="activity-item">
            <span className="skeleton" style={{ width: 36, height: 36, borderRadius: 12 }} />
            <div style={{ flex: 1, display: 'grid', gap: 6 }}>
              <span className="skeleton" style={{ width: '60%' }} />
              <span className="skeleton" style={{ width: '40%' }} />
            </div>
          </li>
        ))}
      </ul>
    )
  }
  if (!items?.length) return <EmptyState title="No activity yet" text="New submissions, reviews and assignments will show up here." />

  return (
    <ul className="activity" style={compact ? { padding: '4px 8px' } : undefined}>
      {items.map((item) => {
        const type = TYPES[item.type] || TYPES.user
        return (
          <li key={item.id} className="activity-item">
            <span className="activity-icon" style={{ background: type.bg, color: type.color }}>
              <type.icon size={17} />
            </span>
            <div className="activity-text">
              <div className="activity-title">{item.title}</div>
              <div className="activity-desc truncate">{item.description}</div>
            </div>
            <span className="activity-time">{timeAgo(item.date)}</span>
          </li>
        )
      })}
    </ul>
  )
}

export default function ActivityFeed({ items, loading, error, onRetry, title = 'Recent activity' }) {
  return (
    <div className="card">
      <div className="card-header">
        <span className="card-label">{title}</span>
      </div>
      <ActivityList items={items} loading={loading} error={error} onRetry={onRetry} />
    </div>
  )
}
