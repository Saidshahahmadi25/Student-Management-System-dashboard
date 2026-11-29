// config/visitors.js
// Everything the Visitors page needs to know about purposes and date ranges.

// Must match PURPOSES in backend/models/Visitor.js
export const PURPOSES = [
  { value: 'parent-meeting', label: 'Parent meeting', color: 'var(--chart-current)' },
  { value: 'admission', label: 'Admission inquiry', color: 'var(--info)' },
  { value: 'delivery', label: 'Delivery', color: 'var(--warning)' },
  { value: 'interview', label: 'Interview', color: 'var(--accent-strong)' },
  { value: 'official', label: 'Official visit', color: 'var(--danger)' },
  { value: 'other', label: 'Other', color: 'var(--chart-previous)' },
]

export const purposeLabel = (value) => PURPOSES.find((p) => p.value === value)?.label || value

// The browser's time zone, e.g. "Asia/Karachi". The backend uses it to group by day and hour.
export const TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone

export const RANGE_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
  { value: 'custom', label: 'Custom' },
]

// Local midnight of a date (new Date(y, m, d) handles daylight-saving changes for us)
const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n)

// "2026-11-29" -> local midnight of that day
const parseDay = (text) => {
  const [y, m, d] = String(text || '').split('-').map(Number)
  return y && m && d ? new Date(y, m - 1, d) : null
}

// Date -> "2026-11-29" in local time (for <input type="date">)
export const toDayText = (date) => {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// Turns the selected range into exact start/end moments.
// "end" is exclusive: Today = from today 00:00 up to (not including) tomorrow 00:00.
export function getRange(range, fromText, toText) {
  const today = startOfDay(new Date())
  const tomorrow = addDays(today, 1)

  if (range === 'yesterday') return { start: addDays(today, -1), end: today, label: 'yesterday', compare: 'the day before' }
  if (range === 'week') {
    const monday = addDays(today, -((today.getDay() + 6) % 7)) // week starts on Monday
    return { start: monday, end: tomorrow, label: 'this week', compare: 'the same days before' }
  }
  if (range === 'month') {
    return { start: new Date(today.getFullYear(), today.getMonth(), 1), end: tomorrow, label: 'this month', compare: 'the same days before' }
  }
  if (range === 'custom') {
    const from = parseDay(fromText) || today
    const to = parseDay(toText) || from
    const [a, b] = from <= to ? [from, to] : [to, from]
    const fmt = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    const label = a.getTime() === b.getTime() ? `on ${fmt(a)}` : `${fmt(a)} – ${fmt(b)}`
    return { start: a, end: addDays(b, 1), label, compare: 'the period before' }
  }
  return { start: today, end: tomorrow, label: 'today', compare: 'yesterday' }
}

export const startOfToday = () => startOfDay(new Date())
