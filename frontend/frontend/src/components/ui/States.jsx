// components/ui/States.jsx
// Loading, empty and error displays used everywhere data is fetched.

import { CircleAlert, Inbox, LoaderCircle, RefreshCw } from 'lucide-react'

export function Spinner({ size = 20 }) {
  return <LoaderCircle size={size} className="spin" aria-label="Loading" />
}

export function PageLoader({ full = false }) {
  return (
    <div className={`page-loader ${full ? 'full' : ''}`}>
      <Spinner size={32} />
    </div>
  )
}

export function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', text, action }) {
  return (
    <div className="state">
      <span className="state-icon">
        <Icon size={24} />
      </span>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  )
}

export function ErrorState({ message = 'Something went wrong', onRetry }) {
  return (
    <div className="state error" role="alert">
      <span className="state-icon">
        <CircleAlert size={24} />
      </span>
      <h3>Couldn&apos;t load this</h3>
      <p>{message}</p>
      {onRetry && (
        <button className="btn btn-secondary btn-sm" onClick={onRetry}>
          <RefreshCw size={14} /> Try again
        </button>
      )}
    </div>
  )
}

export function Alert({ type = 'error', children }) {
  if (!children) return null
  return (
    <div className={`alert alert-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <CircleAlert size={16} />
      <span>{children}</span>
    </div>
  )
}
