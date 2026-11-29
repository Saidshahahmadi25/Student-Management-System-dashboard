// components/ui/StatCard.jsx
// The number cards at the top of each dashboard (style taken from the reference design).

import { ArrowRight, TrendingDown, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatNumber } from '../../utils/format'

export default function StatCard({ label, value, suffix = '', icon: Icon, tone = 'green', chip, footer, to, loading }) {
  return (
    <div className={`card stat-card tone-${tone}`}>
      <div className="stat-card-main">
        <div style={{ minWidth: 0 }}>
          <div className="card-label">{label}</div>
          <div className="stat-card-value">
            {loading ? (
              <span className="skeleton" style={{ width: 70, height: 26 }} />
            ) : (
              <span>
                {typeof value === 'string' ? value : formatNumber(value)}
                {value != null && suffix}
              </span>
            )}
            {!loading && chip && (
              <span className={`chip chip-${chip.direction || 'flat'}`}>
                {chip.direction === 'up' && <TrendingUp size={12} />}
                {chip.direction === 'down' && <TrendingDown size={12} />}
                {chip.text}
              </span>
            )}
          </div>
        </div>
        {Icon && (
          <span className="stat-icon">
            <Icon size={20} />
          </span>
        )}
      </div>
      <div className="stat-card-footer">
        <span className="truncate">{loading ? <span className="skeleton" style={{ width: 120 }} /> : footer}</span>
        {to && (
          <Link to={to} aria-label={`Open ${label}`}>
            <ArrowRight size={18} />
          </Link>
        )}
      </div>
    </div>
  )
}
