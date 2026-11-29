// utils/format.js — small helpers for showing dates, names and numbers

const DAY = 24 * 60 * 60 * 1000

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'

export const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '—'

export const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''

export const timeAgo = (value) => {
  if (!value) return ''
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days}d ago`
  return formatDate(value)
}

export const isPast = (value) => value && new Date(value).getTime() < Date.now()

// "Due in 3 days" / "Due today" / "Overdue by 2 days"
// Staff views pass staff=true so past work reads "Closed 2 days ago" instead.
export const dueLabel = (value, staff = false) => {
  if (!value) return ''
  const diff = new Date(value).getTime() - Date.now()
  const days = Math.round(Math.abs(diff) / DAY)
  if (diff < 0 && staff) return days === 0 ? 'Closed today' : `Closed ${days} day${days === 1 ? '' : 's'} ago`
  if (diff < 0) return days === 0 ? 'Due earlier today' : `Overdue by ${days} day${days === 1 ? '' : 's'}`
  if (days === 0) return 'Due today'
  return `Due in ${days} day${days === 1 ? '' : 's'}`
}

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || '?'

export const firstName = (name = '') => name.split(' ')[0] || name

export const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0)

export const formatNumber = (n) => (n == null ? '—' : Number(n).toLocaleString('en-US'))

// For <input type="datetime-local">: Date -> "2024-08-12T14:30" in local time
export const toInputDateTime = (value) => {
  if (!value) return ''
  const d = new Date(value)
  const offset = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - offset).toISOString().slice(0, 16)
}

// "2:45 PM"
export const formatTime = (value) =>
  value ? new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '—'

// 9 -> "9 AM", 13 -> "1 PM"  (an hour of the day, 0–23)
export const hourLabel = (hour) => `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`

// Minutes -> "45 min" / "2h 10m"
export const formatDuration = (minutes) => {
  if (minutes == null) return '—'
  const m = Math.max(0, Math.round(minutes))
  if (m < 60) return `${m} min`
  return `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}`
}

export const isSameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString()

export const greeting = () => {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

// Builds a CSV file from rows and makes the browser download it
export const downloadCsv = (filename, columns, rows) => {
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = [columns.map((c) => escape(c.header)), ...rows.map((r) => columns.map((c) => escape(c.value(r))))]
  const blob = new Blob([lines.map((l) => l.join(',')).join('\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
